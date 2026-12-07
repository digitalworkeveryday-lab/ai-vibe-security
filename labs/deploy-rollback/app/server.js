// แอปจำลองสำหรับฝึก deploy + rollback — ไม่มี dependency
const http = require('node:http');

const VERSION = process.env.APP_VERSION || 'dev';
const BROKEN = process.env.BROKEN === '1';
const PORT = Number(process.env.PORT || 8080);

http
  .createServer((req, res) => {
    if (req.url === '/healthz') {
      // เวอร์ชัน "พัง": health check ไม่ผ่าน (เช่น ต่อ DB ไม่ได้หลัง deploy)
      res.writeHead(BROKEN ? 503 : 200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ok: !BROKEN, version: VERSION }));
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><meta charset="utf-8"><title>${VERSION}</title>
<body style="font-family:sans-serif;padding:40px">
<h1>ระบบจำลอง · เวอร์ชัน ${VERSION}</h1>
<p>${BROKEN ? '⚠️ เวอร์ชันนี้ตั้งใจให้ health check ไม่ผ่าน' : 'ทำงานปกติ'}</p>
</body>`);
  })
  .listen(PORT, '0.0.0.0', () => console.log(`app ${VERSION} on :${PORT}${BROKEN ? ' (BROKEN)' : ''}`));
