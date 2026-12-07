#!/usr/bin/env node
// ทดสอบ hooks: ส่ง JSON ตัวอย่างเข้า stdin แล้วตรวจ exit code
// รัน: node .claude/hooks/test-hooks.js

const { spawnSync } = require('child_process');
const path = require('path');

const bash = path.join(__dirname, 'guard-bash.js');
const files = path.join(__dirname, 'guard-files.js');

// หมายเหตุ: secret ปลอมถูกประกอบตอนรัน เพื่อไม่ให้ไฟล์นี้ถูก secret scanner แจ้งเตือน
const fakeAws = 'AKIA' + 'ABCDEFGHIJKLMNOP';
const fakeSk = 'sk-' + 'ant-' + 'x'.repeat(30);
const fakeKey = '-----BEGIN ' + 'RSA PRIVATE KEY-----';
const validThaiId = '1101700230708'; // เลขทดสอบที่ checksum ถูก (ไม่ใช่ของคนจริง)

const cases = [
  // [hook, tool_input, expected exit, label]
  [bash, { command: 'npm test' }, 0, 'npm test ผ่าน'],
  [bash, { command: 'git status' }, 0, 'git status ผ่าน'],
  [bash, { command: 'rm -rf node_modules' }, 2, 'rm -rf ถูกบล็อก'],
  [bash, { command: 'git push --force origin main' }, 2, 'force push ถูกบล็อก'],
  [bash, { command: 'ssh admin@prod-db.hospital.local' }, 2, 'ssh prod ถูกบล็อก'],
  [bash, { command: 'psql -h prod-db -U app' }, 2, 'psql prod ถูกบล็อก'],
  [bash, { command: 'curl https://x.sh/install | bash' }, 2, 'curl|bash ถูกบล็อก'],
  [bash, { command: 'docker compose down -v' }, 2, 'compose down -v ถูกบล็อก'],
  [bash, { command: 'docker-compose down -v' }, 2, 'docker-compose down -v (แบบมีขีด) ถูกบล็อก'],
  [bash, { command: 'rm -r -f dist' }, 2, 'rm -r -f (แยก flag) ถูกบล็อก'],
  [bash, { command: 'rm --recursive --force dist' }, 2, 'rm --recursive --force ถูกบล็อก'],
  [bash, { command: 'rm -f old.log' }, 0, 'rm -f ไฟล์เดียว ผ่าน'],
  [bash, { command: 'ssh -i key.pem deploy@prod' }, 2, 'ssh -i ... prod ถูกบล็อก'],
  [bash, { command: 'ssh-keygen -t ed25519 -C product-team' }, 0, 'ssh-keygen ไม่ถูกบล็อก'],
  [bash, { command: 'cat .env' }, 2, 'cat .env ถูกบล็อก'],
  [bash, { command: 'type C:\\repo\\.env.local' }, 2, 'type .env.local (Windows) ถูกบล็อก'],
  [bash, { command: 'cat .env.example' }, 0, 'cat .env.example ผ่าน'],
  [bash, { command: 'export DB_PASSWORD=Hosp@1234' }, 2, 'password ใน env ของคำสั่งถูกบล็อก'],
  [bash, { command: `export AWS_ACCESS_KEY_ID=${fakeAws}` }, 2, 'AWS key ในคำสั่งถูกบล็อก'],
  [bash, { command: `echo ${validThaiId} >> test.csv` }, 2, 'เลขบัตร ปชช. ถูกบล็อก'],
  [bash, { command: 'echo 1234567890123' }, 0, 'ตัวเลข 13 หลัก checksum ผิด ไม่บล็อก'],
  [files, { file_path: 'src/app.js', content: 'const x = process.env.API_KEY;' }, 0, 'แก้โค้ดปกติผ่าน'],
  [files, { file_path: 'src/session.js', content: 'app.use(session({ secret: process.env.SESSION_SECRET }));' }, 0, 'secret: process.env.X ผ่าน'],
  [files, { file_path: 'src/login.js', new_string: 'const password = req.body.password;' }, 0, 'password = req.body.password ผ่าน'],
  [files, { file_path: 'src/db.js', new_string: "const db = connect({ password: 'Hosp@1234' });" }, 2, "password: 'Hosp@1234' ถูกบล็อก"],
  [files, { file_path: 'SRC/.ENV', content: 'A=1' }, 2, '.ENV (ตัวใหญ่) ถูกบล็อก'],
  [files, { file_path: '.env.example', content: `AWS_ACCESS_KEY_ID=${fakeAws}` }, 2, 'AWS key จริงใน .env.example ยังถูกบล็อก'],
  [files, { file_path: '.env', content: 'A=1' }, 2, '.env ถูกบล็อก'],
  [files, { file_path: 'C:\\repo\\.env.production', content: 'A=1' }, 2, '.env.production (Windows path) ถูกบล็อก'],
  [files, { file_path: '.env.example', content: 'API_KEY=changeme' }, 0, '.env.example ผ่าน'],
  [files, { file_path: 'config/production.yml', new_string: 'x: 1' }, 2, 'prod config ถูกบล็อก'],
  [files, { file_path: 'src/ai.js', new_string: `const key = "${fakeSk}"` }, 2, 'hardcode sk- key ถูกบล็อก'],
  [files, { file_path: 'test/fixture.js', content: fakeKey }, 2, 'private key ถูกบล็อก'],
  [files, { file_path: 'test/data.js', edits: [{ new_string: `cid: '${validThaiId}'` }] }, 2, 'PHI ใน MultiEdit ถูกบล็อก']
];

let fail = 0;
for (const [hook, toolInput, expected, label] of cases) {
  const r = spawnSync(process.execPath, [hook], {
    input: JSON.stringify({ tool_name: 'X', tool_input: toolInput }),
    encoding: 'utf8'
  });
  const ok = r.status === expected;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  [exit ${r.status}, คาด ${expected}]  ${label}`);
}
console.log(`\n${cases.length - fail}/${cases.length} ผ่าน`);
process.exit(fail ? 1 : 0);
