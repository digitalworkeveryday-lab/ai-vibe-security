// =====================================================================
//  LAB ONLY — แอปนี้มีช่องโหว่โดยเจตนา เพื่อใช้ฝึกสแกน ห้าม deploy จริง
//  DELIBERATELY VULNERABLE. DO NOT DEPLOY. DO NOT EXPOSE TO A NETWORK.
// =====================================================================
const express = require('express');
const _ = require('lodash');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const { exec } = require('child_process');
const db = require('./db');

// config (ค่าปลอมทั้งหมด ใช้ใน lab เท่านั้น)
const JWT_SECRET = 'supersecret-hospital-2024';
const DB_PASSWORD = 'P@ssw0rd-FAKE-lab-only';
const AI_API_KEY = 'q7Vx2Lr9ZtB4n8Kw3Mf6Pd1Hs5Jc0GaYe'; // ค่าสุ่มปลอม ไม่ใช่ key จริง
const config = { dbHost: 'db.internal.example', dbUser: 'his', dbPassword: DB_PASSWORD, aiKey: AI_API_KEY };

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const BANNER =
  '<div style="background:#b00020;color:#fff;padding:8px;font-weight:bold;text-align:center">' +
  'LAB ONLY — มีช่องโหว่โดยเจตนา ห้าม deploy</div>';

function page(title, body) {
  return `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:sans-serif;margin:0}main{padding:16px}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 8px}</style>
</head><body>${BANNER}<main>${body}</main></body></html>`;
}

// ---------- หน้าแรก ----------
app.get('/', (req, res) => {
  res.send(
    page(
      'ระบบค้นหาผู้ป่วย (LAB)',
      `<h1>ระบบค้นหาผู้ป่วย (LAB)</h1>
<form action="/patients/search" method="get">
  <input name="q" placeholder="ชื่อ หรือ HN"><button>ค้นหา</button>
</form>
<h2>เข้าสู่ระบบ</h2>
<form action="/login" method="post">
  <input name="username" placeholder="username"> <input name="password" type="password" placeholder="password">
  <button>Login</button>
</form>
<h2>เครื่องมือ</h2>
<ul>
  <li><a href="/tools/ping?host=127.0.0.1">Ping server</a></li>
  <li><a href="/tools/fetch?url=http://example.com">ดึงข้อมูลจาก URL</a></li>
</ul>`
    )
  );
});

// ---------- ค้นหาผู้ป่วย ----------
app.get('/patients/search', (req, res) => {
  const q = req.query.q || '';
  const sql = "SELECT id, hn, name, ward, diagnosis FROM patients WHERE name LIKE '%" + q + "%' OR hn = '" + q + "'";
  const rows = db.prepare(sql).all();
  const tr = rows
    .map((r) => `<tr><td>${r.id}</td><td>${r.hn}</td><td>${r.name}</td><td>${r.ward}</td><td>${r.diagnosis}</td></tr>`)
    .join('');
  res.send(
    page(
      'ผลการค้นหา',
      `<p>ผลการค้นหาสำหรับ: <b>${q}</b> (${rows.length} รายการ)</p>
<table><tr><th>ID</th><th>HN</th><th>ชื่อ</th><th>หอผู้ป่วย</th><th>วินิจฉัย</th></tr>${tr}</table>
<p><a href="/">กลับ</a></p>`
    )
  );
});

// ---------- login ----------
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = db
    .prepare("SELECT * FROM users WHERE username = '" + username + "' AND password = '" + password + "'")
    .get();
  if (!user) {
    const exists = db.prepare('SELECT 1 FROM users WHERE username = ?').get(username || '');
    return res.status(401).json({ error: exists ? 'รหัสผ่านผิด' : 'ไม่พบผู้ใช้นี้' });
  }
  const token = jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      password: user.password,
      ...(user.role === 'admin' ? { isAdmin: true } : {}),
    },
    JWT_SECRET,
    { expiresIn: '365d' }
  );
  res.json({ token });
});

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, JWT_SECRET);
  } catch (e) {
    req.user = jwt.decode(token);
  }
  if (!req.user) return res.status(401).json({ error: 'unauthorized' });
  next();
}

// ---------- ข้อมูลผู้ป่วยรายคน ----------
app.get('/api/patients/:id', auth, (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  res.json(p);
});

// ---------- ตั้งค่าผู้ใช้ ----------
const userSettings = {};
app.post('/api/settings', auth, (req, res) => {
  if (req.body.path) _.set(userSettings, req.body.path, req.body.value);
  else _.merge(userSettings, req.body);
  res.json({ ok: true, settings: userSettings });
});

app.get('/api/admin/export', auth, (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ error: 'admin only' });
  res.json(db.prepare('SELECT * FROM patients').all());
});

// ---------- เครื่องมือ: ping ----------
app.get('/tools/ping', (req, res) => {
  const host = req.query.host || '127.0.0.1';
  const countFlag = process.platform === 'win32' ? '-n' : '-c';
  exec(`ping ${countFlag} 1 ${host}`, (err, stdout, stderr) => {
    res.type('text/plain').send(stdout + stderr);
  });
});

// ---------- เครื่องมือ: ดึงข้อมูลจาก URL ----------
app.get('/tools/fetch', async (req, res, next) => {
  try {
    const r = await axios.get(req.query.url, { timeout: 5000 });
    res.type('text/plain').send(typeof r.data === 'string' ? r.data.slice(0, 5000) : JSON.stringify(r.data));
  } catch (e) {
    next(e);
  }
});

// ---------- debug endpoint ----------
app.get('/debug/config', (req, res) => {
  res.json(config);
});

// ---------- error handler ----------
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  res.status(500).send(page('Error', `<h1>Error</h1><pre>${err.stack}</pre>`));
});

// export app ให้ test เรียกใช้ได้ — listen เฉพาะตอนรัน `node server.js` ตรง ๆ
module.exports = app;

if (require.main === module) {
  const HOST = process.env.HOST || '127.0.0.1';
  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, HOST, () => {
    console.log(`[LAB ONLY] vulnerable app listening on http://${HOST}:${PORT}  — DO NOT DEPLOY`);
  });
}
