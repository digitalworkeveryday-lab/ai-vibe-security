#!/usr/bin/env node
// UserPromptSubmit hook: บล็อก prompt ที่มีเลขบัตรประชาชนไทย (checksum ถูกต้อง) ก่อนส่งให้ AI
// - Claude Code ส่ง JSON ทาง stdin มี field "prompt"
// - exit 2 = บล็อก prompt นี้ ข้อความใน stderr แสดงให้ผู้ใช้เห็น
// - exit 0 = ผ่าน
//
// TODO (แบบฝึกหัด L2):
//   1. เพิ่มการตรวจ HN รูปแบบของ รพ. คุณ (เช่น 7 หลักขึ้นไปหลังคำว่า "HN")
//   2. เพิ่มการตรวจเบอร์มือถือไทย (0[689] ตามด้วย 8 หลัก)
//   3. ลองเปลี่ยนจาก "บล็อก" เป็น "เตือนแต่ให้ผ่าน" แล้วถกกันว่าแบบไหนเหมาะกับหน่วยงาน

function isThaiNationalId(d) {
  if (!/^\d{13}$/.test(d)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(d[i]) * (13 - i);
  return (11 - (sum % 11)) % 10 === Number(d[12]);
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let prompt = '';
  try {
    prompt = JSON.parse(raw || '{}').prompt || '';
  } catch {
    process.exit(0); // อ่าน input ไม่ได้ ไม่บล็อก (ลองคิดดูว่าควร fail open หรือ fail closed)
  }

  // จับเลข 13 หลักตามรูปแบบเลขบัตร ทั้งแบบติดกันและแบบมีขีด/เว้นวรรค เช่น 1-1017-00230-70-8
  // (?<!\d) และ (?!\d) กันไม่ให้ไปกินตัวเลขอื่นที่อยู่ติดกัน เช่น "1101700230708 0812345678"
  const candidates = prompt.match(/(?<!\d)\d[- ]?\d{4}[- ]?\d{5}[- ]?\d{2}[- ]?\d(?!\d)/g) || [];
  const found = candidates.map((s) => s.replace(/\D/g, '')).some(isThaiNationalId);

  if (found) {
    process.stderr.write(
      '⛔ prompt นี้มีเลขบัตรประชาชน ซึ่งเป็นข้อมูลส่วนบุคคล (PDPA)\n' +
        '   ลบหรือแทนด้วยข้อมูลสมมติก่อนส่งให้ AI\n'
    );
    process.exit(2);
  }
  process.exit(0);
});
