// โหมดฟรี: แยกข้อความแบบง่ายด้วยกฎ ใช้เมื่อบัญชี Claude API ไม่มีเครดิต
const INCOME = /เงินเดือน|ได้รับ|ได้เงิน|รายรับ|เงินเข้า|โบนัส|ขายได้|ขายของ/;
const CATEGORY_KEYWORDS = [
  ['เงินเดือน', /เงินเดือน|โบนัส/],
  ['อาหาร', /ข้าว|กาแฟ|ชา|น้ำ|ก๋วยเตี๋ยว|ขนม|อาหาร|หมูกระทะ|ชาบู|ส้มตำ|นม/],
  ['เดินทาง', /แท็กซี่|รถ|bts|mrt|วิน|น้ำมัน|ทางด่วน|แกร็บ|grab|bolt/i],
  ['บิล/ค่าใช้จ่ายประจำ', /ค่าไฟ|ค่าน้ำประปา|เน็ต|ค่าโทร|มือถือ|netflix|spotify/i],
  ['ที่อยู่อาศัย', /ค่าเช่า|ค่าหอ|ค่าห้อง|คอนโด/],
  ['สุขภาพ', /ยา|หมอ|โรงพยาบาล|คลินิก|ฟิตเนส/],
  ['บันเทิง', /หนัง|เกม|คอนเสิร์ต|เที่ยว/],
  ['การศึกษา', /หนังสือ|คอร์ส|ค่าเทอม|เรียน/],
  ['ช้อปปิ้ง', /เสื้อ|กางเกง|รองเท้า|กระเป๋า|ช้อป|shopee|lazada/i],
];

const shiftDays = (iso, days) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export function parseSimple(text, today) {
  const amounts = text.match(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g) ?? [];
  // ไม่เดา: หลายตัวเลข หรือมีหน่วยอย่าง "พัน/k" ให้ผู้ใช้พิมพ์ใหม่
  if (amounts.length > 1) return { status: 'multiple' };
  if (!amounts.length || /\d\s*(?:k\b|พัน|หมื่น|แสน|ล้าน)/i.test(text)) {
    return { status: 'not_transaction' };
  }
  const amount = Number(amounts[0].replaceAll(',', ''));
  if (!(amount > 0)) return { status: 'not_transaction' };

  const income = INCOME.test(text) && !/^\s*จ่าย/.test(text);
  let category = CATEGORY_KEYWORDS.find(([, pattern]) => pattern.test(text))?.[0];
  if (income && category !== 'เงินเดือน') category = 'รายได้เสริม';

  const daysAgo = /เมื่อวานซืน/.test(text) ? 2 : /เมื่อวาน/.test(text) ? 1 : 0;
  const note = text.replace(amounts[0], '').replace(/บาท|฿|เมื่อวานซืน|เมื่อวาน|วันนี้/g, '')
    .replace(/\s+/g, ' ').trim().slice(0, 200);

  return {
    status: 'ok',
    transaction: {
      type: income ? 'รายรับ' : 'รายจ่าย',
      amount,
      category: category ?? 'อื่นๆ',
      note,
      date: shiftDays(today, -daysAgo),
    },
  };
}
