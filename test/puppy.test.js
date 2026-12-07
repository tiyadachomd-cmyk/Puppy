import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import app from '../api/webhook.js';
import { toResult, todayInBangkok } from '../lib/claude.js';
import { handleEvent } from '../lib/handler.js';
import { parseSimple } from '../lib/simple.js';
import { detectMediaType } from '../lib/line.js';
import { MESSAGES } from '../lib/messages.js';

const TX = { status: 'ok', type: 'รายจ่าย', amount: 50, category: 'อาหาร', note: 'ข้าว', date: '2026-12-07' };

test('toResult: แปลงปี พ.ศ. แก้วันที่ผิด และไม่รับยอด 0', () => {
  assert.equal(toResult({ ...TX, date: '2569-12-01' }, '2026-12-07').transaction.date, '2026-12-01');
  assert.equal(toResult({ ...TX, date: '2026-02-31' }, '2026-12-07').transaction.date, '2026-12-07');
  assert.equal(toResult({ ...TX, amount: 0 }, '2026-12-07').status, 'unreadable');
  assert.equal(toResult(null, '2026-12-07').status, 'unreadable');
  assert.equal(todayInBangkok(new Date('2026-12-06T18:00:00Z')), '2026-12-07');
});

test('โหมดฟรี: แยกข้อความง่ายๆ และไม่เดาเมื่อกำกวม', () => {
  const coffee = parseSimple('กาแฟ 65', '2026-12-07').transaction;
  assert.deepEqual([coffee.type, coffee.amount, coffee.category, coffee.note], ['รายจ่าย', 65, 'อาหาร', 'กาแฟ']);
  const salary = parseSimple('เงินเดือนเข้า 25,000 บาท', '2026-12-07').transaction;
  assert.deepEqual([salary.type, salary.amount], ['รายรับ', 25000]);
  assert.equal(parseSimple('แท็กซี่ 120 เมื่อวาน', '2026-12-01').transaction.date, '2026-11-30');
  assert.equal(parseSimple('ข้าว 50 กาแฟ 40', '2026-12-07').status, 'multiple');
  assert.equal(parseSimple('ได้เงิน 2 หมื่น', '2026-12-07').status, 'not_transaction');
  assert.equal(parseSimple('สวัสดี', '2026-12-07').status, 'not_transaction');
});

test('detectMediaType', () => {
  assert.equal(detectMediaType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(detectMediaType(Buffer.from('hello')), null);
});

function fakeDeps(overrides = {}) {
  const calls = { saved: [], replies: [] };
  const deps = {
    analyze: async () => toResult(TX, '2026-12-07'),
    saveTransaction: async (record) => calls.saved.push(record),
    reply: async (token, message) => calls.replies.push(message),
    showLoading: async () => {},
    downloadImage: async () => ({ buffer: Buffer.from([0xff, 0xd8, 0xff]) }),
    ...overrides,
  };
  return { deps, calls };
}

const event = (message) => ({
  type: 'message', replyToken: 't', source: { type: 'user', userId: 'U1' }, message,
});

test('ข้อความและรูป: บันทึกแล้วตอบ Flex', async () => {
  for (const message of [{ type: 'text', id: '1', text: 'ข้าว 50' }, { type: 'image', id: '2' }]) {
    const { deps, calls } = fakeDeps();
    await handleEvent(event(message), deps);
    assert.equal(calls.saved[0].amount, 50);
    assert.equal(calls.saved[0].messageId, message.id);
    assert.equal(calls.replies[0].type, 'flex');
  }
});

test('อ่านไม่ออก / Claude ล่ม / ชีตล่ม: แจ้งผู้ใช้', async () => {
  const fail = async () => { throw new Error('boom'); };
  const cases = [
    [{ analyze: async () => ({ status: 'unreadable' }) }, MESSAGES.unreadable],
    [{ analyze: fail }, MESSAGES.analyzeFailed],
    [{ downloadImage: fail }, MESSAGES.analyzeFailed],
    [{ saveTransaction: fail }, MESSAGES.saveFailed],
  ];
  const original = console.error;
  console.error = () => {};
  try {
    for (const [overrides, expected] of cases) {
      const { deps, calls } = fakeDeps(overrides);
      await handleEvent(event({ type: 'image', id: '3' }), deps);
      assert.equal(calls.replies[0].text, expected);
      assert.equal(calls.saved.length, 0);
    }
  } finally {
    console.error = original;
  }
});

test('webhook: ตรวจลายเซ็น', async (t) => {
  Object.assign(process.env, {
    LINE_CHANNEL_SECRET: 'secret',
    LINE_CHANNEL_ACCESS_TOKEN: 'x',
    ANTHROPIC_API_KEY: 'x',
    GOOGLE_SCRIPT_URL: 'https://example.invalid',
  });
  const server = app.listen(0);
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api/webhook`;
  const body = JSON.stringify({ events: [] });
  const signature = crypto.createHmac('sha256', 'secret').update(body).digest('base64');
  const post = (sig) =>
    fetch(url, { method: 'POST', body, headers: { 'content-type': 'application/json', 'x-line-signature': sig } });

  assert.equal((await post(signature)).status, 200);
  assert.equal((await post('wrong')).status, 401);
  assert.equal((await fetch(url)).status, 200);
});
