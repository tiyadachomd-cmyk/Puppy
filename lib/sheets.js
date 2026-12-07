/** ส่งรายการไปบันทึกที่ Google Sheets ผ่าน Apps Script Web App */
export async function saveTransaction(record) {
  const response = await fetch(process.env.GOOGLE_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
  });

  const body = await response.text();
  let result;
  try {
    result = JSON.parse(body);
  } catch {
    // มักเกิดจากตั้งสิทธิ์ Web App ไม่เป็น "Anyone" จึงได้หน้า HTML กลับมา
    throw new Error(`Apps Script did not return JSON (HTTP ${response.status})`);
  }
  if (!response.ok || result.ok !== true) {
    throw new Error(`Apps Script error: ${result.error ?? `HTTP ${response.status}`}`);
  }
  return result;
}
