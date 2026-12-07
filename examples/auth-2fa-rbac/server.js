// ตัวอย่าง Login + 2FA (TOTP) + RBAC + Ownership check + Audit log
// ⚠️ ข้อมูลทั้งหมดเป็นข้อมูลสังเคราะห์ ใช้เพื่อการอบรมเท่านั้น
// เก็บข้อมูลในหน่วยความจำ (รีสตาร์ตแล้วหาย) — ระบบจริงให้ใช้ฐานข้อมูล + session store (Redis/Postgres)

const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const { rateLimit } = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const { authenticator } = require('otplib');
const QRCode = require('qrcode');

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const APP_NAME = 'HospitalDemo';

// ---------- secret จาก environment (ห้าม hardcode ในระบบจริง) ----------
function requireSecret(name) {
  const v = process.env[name];
  if (v) return v;
  if (IS_PROD) throw new Error(`ต้องตั้งค่า ${name} ใน production`);
  console.warn(`⚠️  ไม่ได้ตั้ง ${name} — ใช้ค่าสุ่มชั่วคราว (dev เท่านั้น)`);
  return crypto.randomBytes(32).toString('hex');
}
const SESSION_SECRET = requireSecret('SESSION_SECRET');
// กุญแจเข้ารหัส TOTP secret (32 bytes = hex 64 ตัว) — ระบบจริงเก็บใน KMS/Vault
const TOTP_KEY_HEX = requireSecret('TOTP_ENC_KEY');
if (!/^[0-9a-f]{64}$/i.test(TOTP_KEY_HEX)) {
  // ห้ามตัด/เติมกุญแจเอง: กุญแจสั้นหรือไม่ใช่ hex จะได้ key ที่อ่อนกว่าที่คิดโดยไม่มีใครรู้
  throw new Error('TOTP_ENC_KEY ต้องเป็น hex 64 ตัว (32 bytes) สร้างด้วย: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
}
const TOTP_KEY = Buffer.from(TOTP_KEY_HEX, 'hex');

// สวิตช์สาธิตช่องโหว่ห้ามเปิดบน production เด็ดขาด
if (IS_PROD && process.env.DEMO_INSECURE === '1') {
  throw new Error('ห้ามใช้ DEMO_INSECURE=1 กับ NODE_ENV=production');
}

// ---------- เข้ารหัส TOTP secret ขณะเก็บ (AES-256-GCM) ----------
function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', TOTP_KEY, iv);
  const data = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
}
function decrypt(blob) {
  const [iv, tag, data] = blob.split('.').map((s) => Buffer.from(s, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', TOTP_KEY, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString('utf8');
}

// ---------- RBAC: role → permissions ----------
const PERMISSIONS = {
  admin: ['users:manage', 'audit:read'], // admin ดูแลระบบ แต่ "ไม่" เห็นข้อมูลผู้ป่วย (แยกหน้าที่)
  doctor: ['patients:read', 'patients:write'],
  nurse: ['patients:read']
};

// ---------- ข้อมูลสังเคราะห์ ----------
const DEMO_PASSWORD = 'Demo-Passw0rd!';
const users = new Map();
for (const [username, role, ward] of [
  ['admin1', 'admin', null],
  ['doctor1', 'doctor', 'อายุรกรรม'],
  ['doctor2', 'doctor', 'ศัลยกรรม'],
  ['nurse1', 'nurse', 'อายุรกรรม']
]) {
  users.set(username, {
    username,
    role,
    ward,
    passwordHash: bcrypt.hashSync(DEMO_PASSWORD, 12), // bcrypt cost 12
    totpSecretEnc: null, // ยังไม่ได้ตั้ง 2FA → ต้อง enroll ก่อนใช้งาน
    backupCodeHashes: [],
    lastTotpCode: null,
    failedLogins: 0,
    failedTotp: 0,
    lockedUntil: 0
  });
}
const patients = new Map([
  ['TEST-0001', { hn: 'TEST-0001', name: 'ผู้ป่วยทดสอบ 001', ward: 'อายุรกรรม', attending: 'doctor1', diagnosis: 'ข้อมูลสมมติ A' }],
  ['TEST-0002', { hn: 'TEST-0002', name: 'ผู้ป่วยทดสอบ 002', ward: 'ศัลยกรรม', attending: 'doctor2', diagnosis: 'ข้อมูลสมมติ B' }]
]);
const auditLog = [];
function audit(req, action, target, result, actor) {
  // ไม่ log ข้อมูลผู้ป่วย/รหัสผ่าน/รหัส OTP — log แค่ว่าใครทำอะไรกับ record ไหน
  // actor = ผู้ใช้ที่ระบบยืนยันแล้วอย่างน้อยขั้นรหัสผ่าน (ช่วงยังไม่ผ่าน 2FA ยังไม่มี session.user)
  auditLog.push({
    time: new Date().toISOString(),
    user: actor || req.session?.user?.username || null,
    ip: req.ip,
    action,
    target,
    result
  });
}

// ---------- app ----------
const app = express();
app.disable('x-powered-by');
if (IS_PROD) app.set('trust proxy', 1); // อยู่หลัง reverse proxy ที่ทำ TLS
app.use(express.json({ limit: '10kb' }));
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store' // ข้อมูลผู้ป่วยห้ามค้างใน cache
  });
  next();
});
app.use(
  session({
    name: 'sid',
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true, // JavaScript อ่าน cookie ไม่ได้ → ลดผลกระทบ XSS
      secure: IS_PROD, // ส่งเฉพาะ HTTPS (บน dev ที่เป็น http ต้องปิด)
      sameSite: 'lax', // ลด CSRF
      maxAge: 30 * 60 * 1000 // หมดอายุเมื่อไม่ใช้งาน 30 นาที
    }
  })
);

// จำกัดความถี่การ login ต่อ IP (กัน brute force / credential stuffing)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.LOGIN_RATE_LIMIT || 10),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'พยายามเข้าสู่ระบบบ่อยเกินไป ลองใหม่ภายหลัง' }
});
// แยกตัวนับของขั้นลงทะเบียน 2FA (คนละ instance = คนละตัวนับกับ login)
const mfaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.LOGIN_RATE_LIMIT || 10),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'ลงทะเบียน 2FA บ่อยเกินไป ลองใหม่ภายหลัง' }
});
const MAX_TOTP_FAILS = 5;

// ---------- middleware ----------
function requireAuth(req, res, next) {
  // ต้องผ่านทั้งรหัสผ่าน "และ" 2FA — สถานะครึ่งทาง (passwordOk) ใช้ไม่ได้
  if (!req.session.user || !req.session.mfa) return res.status(401).json({ error: 'ต้องเข้าสู่ระบบและยืนยัน 2FA' });
  next();
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.session.user.role)) {
      audit(req, 'access-denied', req.originalUrl, `role ${req.session.user.role} ไม่ได้รับอนุญาต`);
      return res.status(403).json({ error: 'สิทธิ์ไม่เพียงพอ' });
    }
    next();
  };
}
function requirePermission(perm) {
  return (req, res, next) => {
    if (!(PERMISSIONS[req.session.user.role] || []).includes(perm)) {
      audit(req, 'access-denied', req.originalUrl, `ไม่มี permission ${perm}`);
      return res.status(403).json({ error: 'สิทธิ์ไม่เพียงพอ' });
    }
    next();
  };
}
// ตรวจสิทธิ์ราย record (กัน IDOR): แพทย์เห็นเฉพาะคนไข้ที่ตนดูแล, พยาบาลเห็นเฉพาะคนไข้ใน ward ตัวเอง
function canAccessPatient(user, patient) {
  if (user.role === 'doctor') return patient.attending === user.username;
  if (user.role === 'nurse') return patient.ward === user.ward;
  return false;
}

// ---------- auth routes ----------
app.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body || {};
  const user = typeof username === 'string' ? users.get(username) : undefined;
  const now = Date.now();

  if (user && user.lockedUntil > now) {
    audit(req, 'login', user.username, 'locked', user.username);
    // 423 ช่วยให้ผู้ใช้จริงรู้ว่าต้องรอ แต่ก็บอกผู้โจมตีว่าบัญชีนี้มีอยู่ (trade-off ดู README)
    return res.status(423).json({ error: 'บัญชีถูกล็อกชั่วคราว' });
  }
  // เปรียบเทียบเสมอแม้ไม่พบ user เพื่อไม่ให้เวลาตอบสนองบอกว่ามี user นี้หรือไม่
  const ok = await bcrypt.compare(String(password || ''), user ? user.passwordHash : '$2b$12$' + 'x'.repeat(53));
  if (!user || !ok) {
    if (user && ++user.failedLogins >= 5) {
      user.lockedUntil = now + 15 * 60 * 1000; // ผิด 5 ครั้ง ล็อก 15 นาที
      user.failedLogins = 0;
    }
    // ไม่บันทึก username ดิบที่ไม่มีในระบบ (อาจเป็นรหัสผ่านที่พิมพ์ผิดช่อง หรือข้อความยาว ๆ จากผู้โจมตี)
    audit(req, 'login', user ? user.username : '[unknown]', 'fail', user ? user.username : null);
    return res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }); // ข้อความเดียวกันทั้งไม่มี user และรหัสผิด (บัญชีล็อกตอบ 423 ด้านบน)
  }
  user.failedLogins = 0;

  // ป้องกัน session fixation: สร้าง session ใหม่หลังยืนยันตัวตน
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'session error' });
    req.session.pendingUser = user.username; // ผ่านแค่รหัสผ่าน — ยังไม่ใช่การ login สมบูรณ์
    audit(req, 'login-password', user.username, 'ok', user.username);
    res.json({ next: user.totpSecretEnc ? 'POST /login/totp' : 'GET /2fa/setup แล้ว POST /2fa/enable' });
  });
});

// ขั้นที่ 2: ยืนยัน TOTP (หรือ backup code)
app.post('/login/totp', loginLimiter, async (req, res) => {
  const user = users.get(req.session.pendingUser);
  if (!user || !user.totpSecretEnc) return res.status(401).json({ error: 'ต้องผ่านขั้นรหัสผ่านก่อน' });
  const { code, backupCode } = req.body || {};

  let ok = false;
  if (code) {
    // กันใช้รหัสเดิมซ้ำ (replay) ภายในช่วงเวลาเดียวกัน
    ok = String(code) !== user.lastTotpCode && authenticator.check(String(code), decrypt(user.totpSecretEnc));
    if (ok) user.lastTotpCode = String(code);
  }
  else if (backupCode) {
    // backup code ใช้ได้ครั้งเดียว — เก็บเป็น hash เหมือนรหัสผ่าน
    for (let i = 0; i < user.backupCodeHashes.length; i++) {
      if (await bcrypt.compare(String(backupCode), user.backupCodeHashes[i])) {
        user.backupCodeHashes.splice(i, 1);
        ok = true;
        break;
      }
    }
  }
  if (!ok) {
    audit(req, 'login-2fa', user.username, 'fail', user.username);
    // นับรหัสผิดต่อบัญชี: ครบกำหนด = ทิ้งสถานะ "ผ่านรหัสผ่านแล้ว" และล็อกบัญชีชั่วคราว ต้องเริ่ม login ใหม่
    if (++user.failedTotp >= MAX_TOTP_FAILS) {
      user.failedTotp = 0;
      user.lockedUntil = Date.now() + 15 * 60 * 1000;
      delete req.session.pendingUser;
      audit(req, 'login-2fa', user.username, 'locked', user.username);
      return res.status(423).json({ error: 'ใส่รหัส 2FA ผิดเกินกำหนด บัญชีถูกล็อกชั่วคราว' });
    }
    return res.status(401).json({ error: 'รหัส 2FA ไม่ถูกต้อง' });
  }
  user.failedTotp = 0;
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'session error' });
    req.session.user = { username: user.username, role: user.role, ward: user.ward };
    req.session.mfa = true;
    audit(req, 'login-2fa', user.username, 'ok');
    res.json({ ok: true, user: req.session.user });
  });
});

// ลงทะเบียน 2FA: สร้าง secret + QR code (สแกนด้วย Google Authenticator / Microsoft Authenticator)
app.get('/2fa/setup', mfaLimiter, async (req, res) => {
  const user = users.get(req.session.pendingUser);
  if (!user) return res.status(401).json({ error: 'ต้องผ่านขั้นรหัสผ่านก่อน' });
  if (user.totpSecretEnc) return res.status(409).json({ error: 'ตั้ง 2FA ไว้แล้ว' });
  const secret = authenticator.generateSecret();
  req.session.enrollSecretEnc = encrypt(secret); // ยังไม่บันทึกจนกว่าจะยืนยันรหัสแรกถูก
  const otpauth = authenticator.keyuri(user.username, APP_NAME, secret);
  res.json({ otpauth, qrDataUrl: await QRCode.toDataURL(otpauth) });
});

app.post('/2fa/enable', mfaLimiter, async (req, res) => {
  const user = users.get(req.session.pendingUser);
  if (!user || !req.session.enrollSecretEnc) return res.status(400).json({ error: 'เรียก /2fa/setup ก่อน' });
  // กัน race: 2 session เรียก /2fa/setup พร้อมกัน แล้วอีก session มาเขียนทับ secret ที่ตั้งไปแล้ว
  if (user.totpSecretEnc) {
    delete req.session.enrollSecretEnc;
    return res.status(409).json({ error: 'ตั้ง 2FA ไว้แล้ว' });
  }
  const secret = decrypt(req.session.enrollSecretEnc);
  if (!authenticator.check(String(req.body?.code || ''), secret)) {
    return res.status(400).json({ error: 'รหัสไม่ถูกต้อง ลองใหม่' });
  }
  user.totpSecretEnc = req.session.enrollSecretEnc; // เก็บแบบเข้ารหัส
  delete req.session.enrollSecretEnc;
  const backupCodes = Array.from({ length: 8 }, () => crypto.randomBytes(5).toString('hex'));
  // hash แบบ async ไม่ block event loop (8 ครั้ง × bcrypt ทำให้ทั้ง server ค้างได้ถ้าใช้ hashSync)
  user.backupCodeHashes = await Promise.all(backupCodes.map((c) => bcrypt.hash(c, 10)));
  audit(req, '2fa-enable', user.username, 'ok', user.username);
  // แสดง backup code ครั้งเดียว — ผู้ใช้ต้องเก็บเอง
  res.json({ ok: true, next: 'POST /login/totp', backupCodes });
});

app.post('/logout', (req, res) => {
  audit(req, 'logout', req.session.user?.username || null, 'ok');
  req.session.destroy(() => {
    res.clearCookie('sid');
    res.json({ ok: true });
  });
});

app.get('/me', requireAuth, (req, res) => res.json(req.session.user));

// ---------- ข้อมูลผู้ป่วย ----------
app.get('/patients', requireAuth, requirePermission('patients:read'), (req, res) => {
  const list = [...patients.values()]
    .filter((p) => canAccessPatient(req.session.user, p))
    .map(({ hn, name, ward }) => ({ hn, name, ward })); // ส่งเฉพาะฟิลด์ที่จำเป็น
  audit(req, 'patient-list', '-', `ok (${list.length})`);
  res.json(list);
});

app.get('/patients/:hn', requireAuth, requirePermission('patients:read'), (req, res) => {
  const p = patients.get(req.params.hn);
  // ตอบ 404 เหมือนกันทั้ง "ไม่มี" และ "ไม่มีสิทธิ์" เพื่อไม่ให้เดา HN ได้
  if (!p || !canAccessPatient(req.session.user, p)) {
    audit(req, 'patient-read', req.params.hn, 'denied');
    return res.status(404).json({ error: 'ไม่พบข้อมูล' });
  }
  audit(req, 'patient-read', p.hn, 'ok');
  res.json(p);
});

// ❌ ตัวอย่างที่ผิด (IDOR) — เปิดเฉพาะเมื่อ DEMO_INSECURE=1 เพื่อใช้สาธิตในห้องอบรม (production ไม่ยอมเปิด ดูด้านบน)
if (process.env.DEMO_INSECURE === '1' && !IS_PROD) {
  app.get('/insecure/patients/:hn', requireAuth, (req, res) => {
    // ตรวจแค่ว่า login แล้ว ไม่ตรวจ role/ownership → ใครก็เปลี่ยน HN แล้วดูได้ทุกคน
    res.json(patients.get(req.params.hn) || {});
  });
}

// ---------- admin ----------
app.get('/admin/audit', requireAuth, requireRole('admin'), (req, res) => res.json(auditLog.slice(-200)));
app.get('/admin/users', requireAuth, requireRole('admin'), (req, res) =>
  res.json([...users.values()].map(({ username, role, ward, totpSecretEnc }) => ({ username, role, ward, has2fa: !!totpSecretEnc })))
);

app.get('/healthz', (req, res) => res.json({ ok: true }));

// error handler: ไม่ส่ง stack trace ออกไป (OWASP A10)
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'เกิดข้อผิดพลาด' });
});

app.listen(PORT, () => {
  console.log(`▶ http://localhost:${PORT}  (ผู้ใช้ทดสอบ: admin1 / doctor1 / doctor2 / nurse1 · รหัส ${DEMO_PASSWORD})`);
});
