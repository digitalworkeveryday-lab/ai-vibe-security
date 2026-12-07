// Functional tests — ตรวจว่าแอปทำงานตามปกติ (ผ่านทั้งก่อนและหลังแก้ช่องโหว่)
// Security tests ให้ผู้เรียนเขียนเพิ่มเองใน lab ช่วงบ่าย (ควร fail จนกว่าจะแก้ช่องโหว่)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, login } = require('./helpers');

let srv;
before(async () => { srv = await startServer(); });
after(async () => { await srv.close(); });

test('หน้าแรกเปิดได้และมีแบนเนอร์ LAB ONLY', async () => {
  const res = await fetch(`${srv.base}/`);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /LAB ONLY/);
});

test('ค้นหาด้วยชื่อปกติ เจอผู้ป่วยที่ตรงกัน', async () => {
  const res = await fetch(`${srv.base}/patients/search?q=${encodeURIComponent('สมมติ ทดสอบ')}`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /HN-TEST-0001/);
  assert.doesNotMatch(html, /HN-TEST-0010/);
});

test('ค้นหาด้วย HN เจอผู้ป่วย 1 ราย', async () => {
  const res = await fetch(`${srv.base}/patients/search?q=HN-TEST-0003`);
  const html = await res.text();
  assert.match(html, /HN-TEST-0003/);
  assert.match(html, /\(1 รายการ\)/);
});

test('login ด้วยผู้ใช้ที่ถูกต้องได้ token', async () => {
  const { status, body } = await login(srv.base, 'nurse1', 'password');
  assert.equal(status, 200);
  assert.equal(typeof body.token, 'string');
});

test('login รหัสผิดได้ 401', async () => {
  const { status } = await login(srv.base, 'nurse1', 'wrong-password');
  assert.equal(status, 401);
});

test('ผู้ใช้ที่ login แล้วดูรายละเอียดผู้ป่วยใน ward ตัวเองได้', async () => {
  const { body } = await login(srv.base, 'nurse1', 'password');
  const res = await fetch(`${srv.base}/api/patients/1`, { headers: { authorization: `Bearer ${body.token}` } });
  assert.equal(res.status, 200);
  const p = await res.json();
  assert.equal(p.hn, 'HN-TEST-0001');
  assert.equal(p.ward, 'MED1');
});

test('ไม่มี token ดูรายละเอียดผู้ป่วยไม่ได้', async () => {
  const res = await fetch(`${srv.base}/api/patients/1`);
  assert.equal(res.status, 401);
});

test('admin export ผู้ป่วยทั้งหมดได้', async () => {
  const { body } = await login(srv.base, 'admin', 'admin123');
  const res = await fetch(`${srv.base}/api/admin/export`, { headers: { authorization: `Bearer ${body.token}` } });
  assert.equal(res.status, 200);
  assert.ok((await res.json()).length > 1);
});

test('nurse เรียก admin export ไม่ได้ (403)', async () => {
  const { body } = await login(srv.base, 'nurse1', 'password');
  const res = await fetch(`${srv.base}/api/admin/export`, { headers: { authorization: `Bearer ${body.token}` } });
  assert.equal(res.status, 403);
});
