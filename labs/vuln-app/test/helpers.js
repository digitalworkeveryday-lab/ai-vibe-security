// เปิดแอปบน port สุ่มที่ 127.0.0.1 สำหรับแต่ละไฟล์ test
// node --test รันแต่ละไฟล์ในโปรเซสแยก → ฐานข้อมูล in-memory ใหม่ทุกไฟล์
const app = require('../server');

async function startServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ base: `http://127.0.0.1:${port}`, close: () => new Promise((r) => server.close(r)) });
    });
  });
}

async function login(base, username, password) {
  const res = await fetch(`${base}/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return { status: res.status, body: await res.json() };
}

module.exports = { startServer, login };
