// smoke test: เปิด server บนพอร์ตสุ่ม แล้วทดสอบ flow login + 2FA + RBAC + IDOR + lockout
// รัน: npm test
const { spawn, spawnSync } = require('child_process');
const { authenticator } = require('otplib');

const PORT = 3100 + Math.floor(Math.random() * 500);
const BASE = `http://localhost:${PORT}`;
const PW = 'Demo-Passw0rd!';

function client() {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(BASE + path, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie && { cookie }) },
      body: body ? JSON.stringify(body) : undefined
    });
    const sc = r.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0];
    return { status: r.status, body: await r.json().catch(() => null) };
  };
}

let pass = 0, fail = 0;
function expect(label, actual, expected) {
  const ok = actual === expected;
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  (ได้ ${actual}, คาด ${expected})`);
}

// login ครบ 2 ขั้น (enroll 2FA ถ้ายังไม่มี) คืน client ที่ login แล้ว
async function fullLogin(username) {
  const c = client();
  await c('POST', '/login', { username, password: PW });
  const setup = await c('GET', '/2fa/setup');
  const secret = new URL(setup.body.otpauth).searchParams.get('secret');
  await c('POST', '/2fa/enable', { code: authenticator.generate(secret) });
  const code = authenticator.generate(secret);
  const r = await c('POST', '/login/totp', { code });
  return { c, ok: r.status, code };
}

// เปิด server ด้วย env ที่ผิด ต้องไม่ยอมเริ่มทำงาน (exit เองภายในไม่กี่วินาที ไม่ใช่ค้างจน timeout)
function refusesToStart(extraEnv) {
  const r = spawnSync(process.execPath, ['server.js'], {
    cwd: __dirname,
    env: { ...process.env, PORT: String(PORT + 1), ...extraEnv },
    timeout: 8000,
    encoding: 'utf8'
  });
  return r.signal === null && r.status !== 0;
}

async function main() {
  // 0) config ที่ไม่ปลอดภัย → server ไม่ยอมเริ่ม
  expect('TOTP_ENC_KEY ไม่ใช่ hex 64 ตัว → ไม่ยอมเริ่ม', refusesToStart({ TOTP_ENC_KEY: 'short-key' }), true);
  expect('DEMO_INSECURE=1 บน production → ไม่ยอมเริ่ม', refusesToStart({
    NODE_ENV: 'production', DEMO_INSECURE: '1', SESSION_SECRET: 'x'.repeat(64), TOTP_ENC_KEY: 'a'.repeat(64)
  }), true);

  // 1) ผ่านแค่รหัสผ่าน = login ไม่สมบูรณ์
  const half = client();
  expect('รหัสผ่านถูก → 200', (await half('POST', '/login', { username: 'nurse1', password: PW })).status, 200);
  expect('ยังไม่ยืนยัน 2FA → /me 401', (await half('GET', '/me')).status, 401);
  expect('ยังไม่ยืนยัน 2FA → /patients 401', (await half('GET', '/patients')).status, 401);
  expect('TOTP ผิด → 401', (await half('POST', '/login/totp', { code: '000000' })).status, 401);

  // 2) nurse login ครบ
  const nurse = await fullLogin('nurse1');
  expect('nurse login + TOTP → 200', nurse.ok, 200);
  expect('nurse /me → 200', (await nurse.c('GET', '/me')).status, 200);
  const replay = client();
  await replay('POST', '/login', { username: 'nurse1', password: PW });
  expect('ใช้ TOTP เดิมซ้ำ (replay) → 401', (await replay('POST', '/login/totp', { code: nurse.code })).status, 401);
  expect('RBAC: nurse → /admin/audit 403', (await nurse.c('GET', '/admin/audit')).status, 403);
  expect('RBAC: nurse → /admin/users 403', (await nurse.c('GET', '/admin/users')).status, 403);
  expect('ward เดียวกัน: nurse → TEST-0001 200', (await nurse.c('GET', '/patients/TEST-0001')).status, 200);
  expect('IDOR: nurse → TEST-0002 (ต่าง ward) 404', (await nurse.c('GET', '/patients/TEST-0002')).status, 404);

  // 3) doctor2 ดูคนไข้ของ doctor1 ไม่ได้
  const doc2 = await fullLogin('doctor2');
  expect('IDOR: doctor2 → TEST-0001 404', (await doc2.c('GET', '/patients/TEST-0001')).status, 404);
  expect('doctor2 → TEST-0002 (คนไข้ตัวเอง) 200', (await doc2.c('GET', '/patients/TEST-0002')).status, 200);

  // 3b) race ลงทะเบียน 2FA: 2 session เรียก setup พร้อมกัน → อันที่ enable ทีหลังต้องไม่เขียนทับ
  const r1 = client(), r2 = client();
  await r1('POST', '/login', { username: 'doctor1', password: PW });
  await r2('POST', '/login', { username: 'doctor1', password: PW });
  const s1 = new URL((await r1('GET', '/2fa/setup')).body.otpauth).searchParams.get('secret');
  const s2 = new URL((await r2('GET', '/2fa/setup')).body.otpauth).searchParams.get('secret');
  expect('enable ครั้งแรก → 200', (await r1('POST', '/2fa/enable', { code: authenticator.generate(s1) })).status, 200);
  expect('enable ซ้ำจากอีก session → 409', (await r2('POST', '/2fa/enable', { code: authenticator.generate(s2) })).status, 409);

  // 4) admin ดู audit ได้ แต่ดูข้อมูลผู้ป่วยไม่ได้
  const admin = await fullLogin('admin1');
  expect('admin → /patients 403', (await admin.c('GET', '/patients')).status, 403);
  const audit = await admin.c('GET', '/admin/audit');
  expect('admin → /admin/audit 200', audit.status, 200);
  expect('audit log บันทึกการถูกปฏิเสธ', audit.body.some((e) => e.action === 'patient-read' && e.result === 'denied'), true);
  expect('audit log ไม่มีรหัสผ่าน', JSON.stringify(audit.body).includes(PW), false);
  expect('audit ขั้นรหัสผ่านระบุผู้ใช้', audit.body.some((e) => e.action === 'login-password' && e.user === 'nurse1'), true);
  const ghost = client();
  await ghost('POST', '/login', { username: 'no-such-user-Secret123', password: 'x' });
  const audit2 = await admin.c('GET', '/admin/audit');
  expect('audit ไม่เก็บ username ที่ไม่มีในระบบ', JSON.stringify(audit2.body).includes('no-such-user'), false);

  // 5) lockout: รหัสผิด 5 ครั้ง → ล็อก
  const bad = client();
  for (let i = 0; i < 5; i++) await bad('POST', '/login', { username: 'doctor1', password: 'wrong' });
  expect('ผิด 5 ครั้ง → แม้รหัสถูกก็ 423', (await bad('POST', '/login', { username: 'doctor1', password: PW })).status, 423);

  // 5b) TOTP ผิด 5 ครั้ง → ล็อก และต้องเริ่ม login ใหม่
  const totpBad = client();
  await totpBad('POST', '/login', { username: 'doctor2', password: PW });
  for (let i = 0; i < 4; i++) await totpBad('POST', '/login/totp', { code: '000000' });
  expect('TOTP ผิดครั้งที่ 5 → 423', (await totpBad('POST', '/login/totp', { code: '000000' })).status, 423);
  expect('หลังล็อก session ขั้นรหัสผ่านถูกทิ้ง → 401', (await totpBad('POST', '/login/totp', { code: '000000' })).status, 401);
  expect('หลังล็อก login ใหม่ด้วยรหัสถูก → 423', (await client()('POST', '/login', { username: 'doctor2', password: PW })).status, 423);

  // 6) logout
  await nurse.c('POST', '/logout');
  expect('logout แล้ว → /me 401', (await nurse.c('GET', '/me')).status, 401);
}

const srv = spawn(process.execPath, ['server.js'], {
  cwd: __dirname,
  env: { ...process.env, PORT: String(PORT), LOGIN_RATE_LIMIT: '100' },
  stdio: ['ignore', 'pipe', 'inherit']
});
srv.stdout.once('data', () =>
  main()
    .catch((e) => { console.error(e); fail++; })
    .finally(() => {
      srv.kill();
      console.log(`\n${pass}/${pass + fail} ผ่าน`);
      process.exit(fail ? 1 : 0);
    })
);
