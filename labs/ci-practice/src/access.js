'use strict';
// นโยบายสิทธิ์เข้าถึงเวชระเบียน: RBAC + ownership check (กัน IDOR)
// - doctor: เฉพาะผู้ป่วยที่ตนเป็นแพทย์เจ้าของไข้ (attending)
// - nurse : เฉพาะผู้ป่วยใน ward เดียวกัน
// - admin : ดูแลระบบ แต่ "ไม่" เห็นข้อมูลผู้ป่วย (แยกหน้าที่)
// - อื่น ๆ / ข้อมูลไม่ครบ: ปฏิเสธ (deny by default)

function canAccessPatient(user, patient) {
  if (!user || !patient) return false;
  switch (user.role) {
    case 'doctor':
      return Boolean(user.username) && patient.attending === user.username;
    case 'nurse':
      return Boolean(user.ward) && patient.ward === user.ward;
    default:
      return false;
  }
}

module.exports = { canAccessPatient };
