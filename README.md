# 🐶 Puppy — LINE Bot บันทึกรายรับ-รายจ่าย

ส่งข้อความ (เช่น `ข้าวมันไก่ 50`) หรือรูปสลิป/ใบเสร็จใน LINE แล้ว Puppy จะให้ Claude แยกข้อมูล บันทึกลง Google Sheets และตอบกลับเป็นการ์ดสรุป

```
LINE → Vercel (api/webhook.js) → Claude API → Google Apps Script → Google Sheets
```

## สิ่งที่ต้องมี
- บัญชี [LINE Developers](https://developers.line.biz/console/)
- Anthropic API Key จาก [Claude Console](https://platform.claude.com/) (มีค่าใช้จ่ายตามการใช้งาน)
- บัญชี Google, [Vercel](https://vercel.com/) และ Node.js 22 ขึ้นไป

## ขั้นที่ 1: เตรียม Google Sheets
1. สร้าง Google Sheet ใหม่ แล้วเปิด **Extensions → Apps Script**
2. ลบโค้ดเดิม วางโค้ดจาก `google-apps-script/Code.gs` แล้วกด Save
3. กด **Deploy → New deployment → Web app** ตั้งค่า
   - Execute as: **Me**
   - Who has access: **Anyone**
4. กด Deploy อนุญาตสิทธิ์ แล้วคัดลอก URL ที่ลงท้ายด้วย `/exec` → นี่คือ `GOOGLE_SCRIPT_URL`

> ใครที่รู้ URL นี้จะเขียนข้อมูลลงชีตได้ จึงควรเก็บเป็นความลับ
> ถ้าแก้โค้ดภายหลัง ให้ **Deploy → Manage deployments → Edit → New version** (URL เดิมจะอัปเดต)

แท็บ `Transactions` จะถูกสร้างให้อัตโนมัติเมื่อบันทึกรายการแรก

## ขั้นที่ 2: สร้าง LINE Channel
1. สร้าง [LINE Official Account](https://manager.line.biz/) ชื่อ Puppy แล้วเปิดใช้ **Messaging API** ในเมนู Settings
2. เข้า LINE Developers Console เลือก channel นั้น
   - แท็บ **Basic settings** → คัดลอก **Channel secret**
   - แท็บ **Messaging API** → กด Issue ที่ **Channel access token (long-lived)**

## ขั้นที่ 3: นำขึ้น Vercel
ตัวแปรที่ต้องตั้ง (ดูตัวอย่างใน `.env.example`):

| ชื่อ | ค่า |
|---|---|
| `LINE_CHANNEL_SECRET` | Channel secret |
| `LINE_CHANNEL_ACCESS_TOKEN` | Channel access token |
| `ANTHROPIC_API_KEY` | API Key ของ Anthropic |
| `GOOGLE_SCRIPT_URL` | URL ของ Apps Script |

**วิธี A: ผ่าน GitHub (ง่ายที่สุด)**
1. สร้าง repo บน GitHub แล้ว push โค้ดขึ้นไป (`.env` ถูกกันไว้ใน `.gitignore` แล้ว)
2. ที่ Vercel กด **Add New → Project** แล้วเลือก repo
3. เปิดหัวข้อ **Environment Variables** ใส่ทั้ง 4 ค่า แล้วกด **Deploy**

**วิธี B: ผ่าน Terminal**
```bash
npm i -g vercel
vercel                      # ทำตามคำถามเพื่อสร้างโปรเจกต์
vercel env add LINE_CHANNEL_SECRET production
vercel env add LINE_CHANNEL_ACCESS_TOKEN production
vercel env add ANTHROPIC_API_KEY production
vercel env add GOOGLE_SCRIPT_URL production
vercel --prod
```

เปิด `https://ชื่อโปรเจกต์.vercel.app/api/webhook` ในเบราว์เซอร์ ถ้าเห็น `{"ok":true,"name":"Puppy"}` แปลว่าตั้งค่าตัวแปรครบ (ถ้าขาดจะบอกชื่อตัวที่ขาด)

> ถ้าแก้ Environment Variables ต้อง **Redeploy** ใหม่จึงจะมีผล

## ขั้นที่ 4: ตั้งค่า Webhook ใน LINE Developers
1. แท็บ **Messaging API** → **Webhook URL** ใส่ `https://ชื่อโปรเจกต์.vercel.app/api/webhook`
2. กด **Update** แล้วกด **Verify** ต้องขึ้น Success
3. เปิด **Use webhook**
4. ใน LINE Official Account Manager → **Response settings** ปิด **Auto-reply messages** และ **Greeting message** (ไม่งั้นจะตอบซ้อนกัน)
5. สแกน QR code เพิ่มเพื่อน แล้วลองพิมพ์ `กาแฟ 65` 🎉

## รันในเครื่อง
```bash
npm install
cp .env.example .env        # แล้วใส่ค่าจริง
npm run dev
npm test
```
LINE ต้องการ HTTPS สาธารณะ ถ้าจะทดสอบกับ LINE จากเครื่องตัวเองต้องใช้ tunnel เช่น `ngrok http 3000`

## แก้ปัญหา
ดู log ที่ Vercel → โปรเจกต์ → **Logs**

| อาการ | ตรวจสอบ |
|---|---|
| Verify ไม่ผ่าน (401) | `LINE_CHANNEL_SECRET` ไม่ตรงกับ channel |
| Verify ไม่ผ่าน (500) | ตัวแปรไม่ครบ หรือยังไม่ Redeploy |
| Verify ได้ HTTP 401 จากหน้า Vercel | ปิด Deployment Protection หรือใช้ URL ของ Production |
| บอทไม่ตอบ | เปิด Use webhook แล้วหรือยัง / access token ถูกต้องไหม |
| "วิเคราะห์ไม่สำเร็จ" | `ANTHROPIC_API_KEY` และยอดเครดิต |
| "ยืนยันการบันทึกลงชีตไม่ได้" | URL ต้องลงท้าย `/exec` และสิทธิ์เป็น **Anyone** |

## ข้อควรรู้
- **โหมดฟรี:** ถ้าบัญชี Claude API ไม่มีเครดิต บอทยังจดข้อความแบบง่ายได้ (ตัวเลขเดียว เช่น `กาแฟ 65`) ด้วยกฎใน `lib/simple.js` แต่อ่านรูปสลิปไม่ได้
- ตั้งตัวแปร `ALLOWED_USER_IDS` (ไม่บังคับ) เพื่อจำกัดว่าใครใช้บอทได้
- **ทุกคนที่เพิ่มบอทเป็นเพื่อนใช้งานได้** รายการจะลงชีตเดียวกัน (แยกได้ด้วยคอลัมน์ `userId`) และใช้เครดิต API ของคุณ
- สลิปโอนเงินจะถือเป็น **รายจ่าย** โดยปริยาย ถ้าเป็นเงินเข้าให้พิมพ์บอกแทน เช่น `ได้รับเงิน 500`
- บันทึกได้ครั้งละ 1 รายการ และยังไม่มีคำสั่งแก้ไข/ลบ (ทำในชีตโดยตรง)
- รูปและข้อความถูกส่งไปประมวลผลที่ Claude API
- เปลี่ยนโมเดลหรือหมวดหมู่ได้ที่ `lib/claude.js`
