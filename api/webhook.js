import express from 'express';
import { validateSignature } from '@line/bot-sdk';
import { waitUntil } from '@vercel/functions';
import { missingEnv } from '../lib/config.js';
import { handleEvent } from '../lib/handler.js';

const app = express();
const paths = ['/', '/api/webhook'];

app.get(paths, (req, res) => {
  const missing = missingEnv();
  res.status(missing.length ? 500 : 200).json({
    ok: missing.length === 0,
    name: 'Puppy',
    ...(missing.length && { missingEnv: missing }),
  });
});

// ต้องใช้ body ดิบ (raw) เพื่อตรวจลายเซ็นของ LINE
app.post(paths, express.raw({ type: '*/*', limit: '1mb' }), (req, res) => {
  const missing = missingEnv();
  if (missing.length) {
    console.error('Missing environment variables:', missing.join(', '));
    return res.status(500).send('Server is not configured');
  }

  const signature = req.get('x-line-signature');
  if (!signature || !Buffer.isBuffer(req.body) ||
      !validateSignature(req.body, process.env.LINE_CHANNEL_SECRET, signature)) {
    return res.status(401).send('Invalid signature');
  }

  let events;
  try {
    events = JSON.parse(req.body.toString('utf8')).events ?? [];
  } catch {
    return res.status(400).send('Invalid JSON');
  }

  // ตอบ LINE ทันที แล้วให้ Vercel ทำงานต่อเบื้องหลังจนเสร็จ
  waitUntil(Promise.allSettled(events.map((event) => handleEvent(event))));
  res.status(200).send('OK');
});

app.use((err, req, res, next) => {
  console.error('Request error:', err);
  res.status(err.status || 500).send('Error');
});

export default app;
