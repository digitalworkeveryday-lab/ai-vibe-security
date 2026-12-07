'use strict';
// ตรวจเลขบัตรประชาชนไทย 13 หลักด้วย checksum (หลักที่ 13)
// หมายเหตุ: ผ่าน checksum ไม่ได้แปลว่าเป็นเลขของคนจริง — ใช้กรองการพิมพ์ผิดเท่านั้น

function isValidThaiId(input) {
  if (typeof input !== 'string') return false;
  const id = input.replace(/[\s-]/g, '');
  if (!/^\d{13}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(id[i]) * (13 - i);
  const check = (11 - (sum % 11)) % 10;
  return check === Number(id[12]);
}

// ปิดบังเลขก่อนแสดงผลหรือเขียน log เช่น 1-1037-xxxxx-xx-6
function maskThaiId(input) {
  const id = String(input).replace(/[\s-]/g, '');
  if (id.length !== 13) return 'invalid';
  return `${id[0]}-${id.slice(1, 5)}-xxxxx-xx-${id[12]}`;
}

module.exports = { isValidThaiId, maskThaiId };
