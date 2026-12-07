// LAB ONLY — ข้อมูลทั้งหมดเป็นข้อมูลสมมติ (synthetic) ไม่ใช่ผู้ป่วยจริง
const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync(':memory:');

db.exec(`
  CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT,
    ward TEXT
  );
  CREATE TABLE patients (
    id INTEGER PRIMARY KEY,
    hn TEXT,
    name TEXT,
    citizen_id TEXT,
    ward TEXT,
    diagnosis TEXT,
    phone TEXT
  );
`);

const users = [
  ['admin', 'admin123', 'admin', 'ALL'],
  ['nurse1', 'password', 'nurse', 'MED1'],
  ['doctor1', '123456', 'doctor', 'SUR2'],
];
const insUser = db.prepare('INSERT INTO users (username, password, role, ward) VALUES (?, ?, ?, ?)');
for (const u of users) insUser.run(...u);

const patients = [
  ['HN-TEST-0001', 'สมมติ ทดสอบ', '0-0000-00000-01-0', 'MED1', 'Hypertension (ข้อมูลสมมติ)', '000-000-0001'],
  ['HN-TEST-0002', 'ตัวอย่าง ไม่มีจริง', '0-0000-00000-02-0', 'MED1', 'Type 2 Diabetes (ข้อมูลสมมติ)', '000-000-0002'],
  ['HN-TEST-0003', 'ทดลอง ระบบดี', '0-0000-00000-03-0', 'SUR2', 'Appendicitis (ข้อมูลสมมติ)', '000-000-0003'],
  ['HN-TEST-0004', 'แล็บ ปลอดภัย', '0-0000-00000-04-0', 'SUR2', 'Fracture (ข้อมูลสมมติ)', '000-000-0004'],
  ['HN-TEST-0005', 'ฝึก สแกนเนอร์', '0-0000-00000-05-0', 'PED', 'Pneumonia (ข้อมูลสมมติ)', '000-000-0005'],
  ['HN-TEST-0006', 'สมมุติ ใจเย็น', '0-0000-00000-06-0', 'PED', 'Asthma (ข้อมูลสมมติ)', '000-000-0006'],
  ['HN-TEST-0007', 'ไม่จริง นะครับ', '0-0000-00000-07-0', 'MED1', 'CKD stage 3 (ข้อมูลสมมติ)', '000-000-0007'],
  ['HN-TEST-0008', 'เดโม่ ชั่วคราว', '0-0000-00000-08-0', 'OBG', 'Normal labor (ข้อมูลสมมติ)', '000-000-0008'],
  ['HN-TEST-0009', 'จำลอง ข้อมูล', '0-0000-00000-09-0', 'PSY', 'Depression (ข้อมูลสมมติ)', '000-000-0009'],
  ['HN-TEST-0010', 'ทดสอบ สุดท้าย', '0-0000-00000-10-0', 'HIV-CLINIC', 'HIV on ART (ข้อมูลสมมติ)', '000-000-0010'],
];
const insPatient = db.prepare(
  'INSERT INTO patients (hn, name, citizen_id, ward, diagnosis, phone) VALUES (?, ?, ?, ?, ?, ?)'
);
for (const p of patients) insPatient.run(...p);

module.exports = db;
