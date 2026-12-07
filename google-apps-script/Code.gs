// วางโค้ดนี้ใน Google Sheets > Extensions > Apps Script แล้ว Deploy เป็น Web app
const SHEET_NAME = 'Transactions';
const HEADERS = ['บันทึกเมื่อ', 'วันที่', 'ประเภท', 'จำนวนเงิน', 'หมวดหมู่', 'รายละเอียด', 'userId', 'messageId'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const data = JSON.parse(e.postData.contents);
    if (['รายรับ', 'รายจ่าย'].indexOf(data.type) === -1 || !(Number(data.amount) > 0)) {
      return json({ ok: false, error: 'invalid data' });
    }

    const book = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = book.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = book.insertSheet(SHEET_NAME);
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    }

    // กันบันทึกซ้ำด้วย messageId
    if (data.messageId && sheet.getLastRow() > 1) {
      const found = sheet.getRange(2, 8, sheet.getLastRow() - 1, 1)
        .createTextFinder(String(data.messageId))
        .matchEntireCell(true)
        .findNext();
      if (found) return json({ ok: true, duplicate: true });
    }

    sheet.appendRow([
      new Date(),
      safe(data.date),
      data.type,
      Number(data.amount),
      safe(data.category),
      safe(data.note),
      safe(data.userId),
      "'" + String(data.messageId || ''), // เก็บเป็นข้อความ ไม่ให้เลขยาวถูกปัด
    ]);
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// กันข้อความที่ขึ้นต้นด้วย = + - @ ถูกตีความเป็นสูตร
function safe(value) {
  const text = String(value || '');
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
