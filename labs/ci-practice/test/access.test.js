'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { canAccessPatient } = require('../src/access');

const patient = { hn: 'TEST-0001', ward: 'MED1', attending: 'doctor1' };

test('แพทย์เจ้าของไข้ เข้าถึงได้', () => {
  assert.equal(canAccessPatient({ username: 'doctor1', role: 'doctor' }, patient), true);
});

test('แพทย์คนอื่น เข้าถึงไม่ได้ (กัน IDOR)', () => {
  assert.equal(canAccessPatient({ username: 'doctor2', role: 'doctor' }, patient), false);
});

test('พยาบาล ward เดียวกัน เข้าถึงได้', () => {
  assert.equal(canAccessPatient({ username: 'nurse1', role: 'nurse', ward: 'MED1' }, patient), true);
});

test('พยาบาลต่าง ward เข้าถึงไม่ได้', () => {
  assert.equal(canAccessPatient({ username: 'nurse2', role: 'nurse', ward: 'SUR2' }, patient), false);
});

test('admin ไม่เห็นข้อมูลผู้ป่วย', () => {
  assert.equal(canAccessPatient({ username: 'admin1', role: 'admin' }, patient), false);
});

test('ไม่มี user ปฏิเสธ', () => {
  assert.equal(canAccessPatient(null, patient), false);
});
