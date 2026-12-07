import { analyze } from './claude.js';
import { saveTransaction } from './sheets.js';
import * as line from './line.js';
import { MESSAGES, textMessage, receiptMessage } from './messages.js';

const HELP_COMMANDS = ['ช่วยเหลือ', 'วิธีใช้', 'help'];
const defaultDeps = { analyze, saveTransaction, ...line };

async function buildReply(event, deps) {
  const { message, source } = event;
  let input;

  if (message.type === 'text') {
    if (HELP_COMMANDS.includes(message.text.trim().toLowerCase())) {
      return textMessage(MESSAGES.help);
    }
    input = { text: message.text };
  } else if (message.type !== 'image') {
    return textMessage(MESSAGES.unsupported);
  }

  // แอนิเมชันกำลังพิมพ์ ใช้ได้เฉพาะแชต 1:1 และพลาดได้โดยไม่กระทบงานหลัก
  if (source?.type === 'user') {
    await deps.showLoading(source.userId).catch((err) => console.warn('Loading:', err.message));
  }

  let result;
  try {
    if (message.type === 'image') {
      const { buffer, tooLarge } = await deps.downloadImage(message.id);
      if (tooLarge) return textMessage(MESSAGES.tooLarge);
      const mediaType = line.detectMediaType(buffer);
      if (!mediaType) return textMessage(MESSAGES.badImage);
      input = { image: { data: buffer.toString('base64'), mediaType } };
    }
    result = await deps.analyze(input);
  } catch (err) {
    console.error('Analyze failed:', err);
    return textMessage(MESSAGES.analyzeFailed);
  }

  if (result.status !== 'ok') return textMessage(MESSAGES[result.status]);

  try {
    await deps.saveTransaction({
      ...result.transaction,
      userId: source?.userId ?? '',
      messageId: message.id, // ใช้กันบันทึกซ้ำเมื่อ LINE ส่ง event เดิมอีกครั้ง
    });
  } catch (err) {
    console.error('Save failed:', err);
    return textMessage(MESSAGES.saveFailed);
  }
  return receiptMessage(result.transaction);
}

export async function handleEvent(event, deps = defaultDeps) {
  try {
    if (!event.replyToken) return;
    // ถ้าตั้ง ALLOWED_USER_IDS (คั่นด้วย ,) จะรับเฉพาะผู้ใช้ในรายการ
    const allowed = (process.env.ALLOWED_USER_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    if (allowed.length && !allowed.includes(event.source?.userId)) return;
    let message;
    if (event.type === 'follow') message = textMessage(MESSAGES.help);
    else if (event.type === 'message') message = await buildReply(event, deps);
    else return;
    await deps.reply(event.replyToken, message);
  } catch (err) {
    console.error('Event failed:', err);
  }
}
