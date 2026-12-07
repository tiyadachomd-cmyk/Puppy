export const textMessage = (text) => ({ type: 'text', text });

export const MESSAGES = {
  help: `โฮ่งๆ! 🐶 Puppy ช่วยจดรายรับ-รายจ่ายให้นะ

✏️ พิมพ์บอกได้เลย เช่น
• ข้าวมันไก่ 50
• ค่าแท็กซี่ 120 เมื่อวาน
• เงินเดือนเข้า 25000

📸 หรือส่งรูปสลิป/ใบเสร็จมาก็ได้
(ครั้งละ 1 รายการนะฮะ)`,
  unreadable: 'หงิง... 🥺 Puppy อ่านยอดเงินไม่ออกเลย\nช่วยส่งรูปที่ชัดและเห็นครบทั้งใบอีกครั้ง หรือพิมพ์บอก เช่น "ค่าอาหาร 120" ได้ไหมฮะ',
  not_transaction: 'โฮ่ง? 🐶 Puppy ยังไม่เจอรายการเงินเลย\nลองพิมพ์ เช่น "กาแฟ 65" หรือส่งรูปสลิปมานะ (พิมพ์ "ช่วยเหลือ" เพื่อดูวิธีใช้)',
  multiple: 'โฮ่ง! 🐾 Puppy เจอหลายรายการเลย ยังไม่ได้บันทึกนะ\nช่วยส่งทีละรายการ เช่น "ข้าว 50" แล้วค่อยส่ง "กาแฟ 40" ฮะ',
  no_credit_image: 'ตอนนี้ Puppy อยู่ในโหมดฟรี ยังอ่านรูปสลิปไม่ได้ 🥺\nพิมพ์บอกแทนได้นะ เช่น "ค่าอาหาร 120"',
  tooLarge: 'โอ๊ะ รูปใหญ่เกินไปสำหรับ Puppy 🐶 ช่วยแคปหน้าจอหรือย่อรูปแล้วส่งใหม่นะ',
  badImage: 'หงิง... Puppy เปิดรูปนี้ไม่ได้ 🥺 ลองส่งเป็นรูป JPG หรือ PNG นะฮะ',
  unsupported: 'Puppy อ่านได้แค่ข้อความกับรูปภาพนะฮะ 🐶',
  analyzeFailed: 'โอ๊ย Puppy มึนหัวนิดหน่อย 😵 วิเคราะห์ไม่สำเร็จ ยังไม่ได้บันทึกนะ ลองส่งใหม่อีกครั้งฮะ',
  saveFailed: 'หงิง... 🥺 Puppy ยืนยันการบันทึกลงชีตไม่ได้\nช่วยเช็กใน Google Sheets ก่อน ถ้ายังไม่มีรายการค่อยส่งใหม่นะฮะ',
};

const baht = (n) =>
  n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const thaiDate = (iso) =>
  new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeZone: 'UTC' })
    .format(new Date(`${iso}T00:00:00Z`));

const row = (label, value) => ({
  type: 'box',
  layout: 'baseline',
  spacing: 'sm',
  contents: [
    { type: 'text', text: label, size: 'sm', color: '#999999', flex: 2 },
    { type: 'text', text: value, size: 'sm', color: '#333333', flex: 5, wrap: true },
  ],
});

export function receiptMessage({ type, amount, category, note, date }) {
  const income = type === 'รายรับ';
  const color = income ? '#2E9E5B' : '#E8663D';
  const money = `${income ? '+' : '-'}฿${baht(amount)}`;

  return {
    type: 'flex',
    altText: `🐶 บันทึก${type} ${money} (${category}) เรียบร้อย`,
    contents: {
      type: 'bubble',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: color,
        contents: [
          { type: 'text', text: '🐶 Puppy จดให้แล้ว!', color: '#FFFFFF', weight: 'bold', size: 'md' },
        ],
      },
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'md',
        contents: [
          { type: 'text', text: type, size: 'sm', color, weight: 'bold' },
          { type: 'text', text: money, size: 'xxl', weight: 'bold', color, wrap: true },
          { type: 'separator' },
          row('หมวด', category),
          row('รายการ', note || '-'),
          row('วันที่', thaiDate(date)),
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'text',
            text: income ? 'เย้! มีเงินเข้า กระดิกหางเลย 🐾' : 'บันทึกเรียบร้อย โฮ่ง! 🦴',
            size: 'xs',
            color: '#999999',
            align: 'center',
            wrap: true,
          },
        ],
      },
    },
  };
}
