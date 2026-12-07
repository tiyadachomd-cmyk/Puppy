// สำหรับรันทดสอบในเครื่อง: npm run dev
import app from './api/webhook.js';

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`🐶 Puppy พร้อมที่ http://localhost:${port}/api/webhook`));
