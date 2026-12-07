import { messagingApi } from '@line/bot-sdk';

export const MAX_IMAGE_BYTES = 7 * 1024 * 1024; // เผื่อขนาดที่เพิ่มขึ้นตอนแปลงเป็น base64

let api;
let blobApi;
const options = () => ({ channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN });
const client = () => (api ??= new messagingApi.MessagingApiClient(options()));
const blobClient = () => (blobApi ??= new messagingApi.MessagingApiBlobClient(options()));

export const reply = (replyToken, message) =>
  client().replyMessage({ replyToken, messages: [message] });

export async function showLoading(chatId) {
  await client().showLoadingAnimation({ chatId, loadingSeconds: 30 });
}

export async function downloadImage(messageId) {
  const stream = await blobClient().getMessageContent(messageId);
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > MAX_IMAGE_BYTES) return { tooLarge: true };
    chunks.push(chunk);
  }
  return { buffer: Buffer.concat(chunks) };
}

// ดูชนิดรูปจาก byte แรกของไฟล์
export function detectMediaType(buf) {
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'image/png';
  if (buf.subarray(0, 4).toString('latin1') === 'GIF8') return 'image/gif';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' &&
      buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}
