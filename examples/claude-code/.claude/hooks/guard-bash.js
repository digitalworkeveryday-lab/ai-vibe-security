#!/usr/bin/env node
// PreToolUse hook (matcher: Bash)
// อ่าน JSON จาก stdin → ตรวจ tool_input.command
// exit 0 = อนุญาต · exit 2 = บล็อก (ข้อความใน stderr จะถูกส่งกลับไปให้ Claude อ่าน)
// ไม่มี dependency — ใช้ได้ทั้ง Windows / macOS / Linux

const { readStdin, findSecrets } = require('./lib');

// ชื่อเครื่อง/ทรัพยากร production — ปรับให้ตรงกับองค์กร
const PROD_PATTERNS = [
  /\bprod(uction)?[-.\w]*\.(hospital|local|internal|go\.th|ac\.th)\b/i, // เช่น prod-db.hospital.local
  /\bssh(?![-\w])[^|;&\n]*\bprod(uction)?(?![a-z])/i, // ssh ไปเครื่อง prod (รวม ssh -i key.pem prod)
  /\b(psql|mysql|mongosh|redis-cli)\b.*prod/i, // ต่อ DB prod
  /--context[= ]\S*prod/i,                   // kubectl context prod
  /\bdocker\s+(-H|--host)\s+\S*prod/i,       // docker remote prod
  /\.env\.prod(uction)?\b/i                  // อ่าน/ใช้ไฟล์ env ของ prod
];

const DESTRUCTIVE_PATTERNS = [
  // rm ที่มีทั้ง recursive และ force ไม่ว่าจะเขียนติดกัน (-rf) แยกกัน (-r -f) หรือแบบยาว (--recursive --force)
  [/\brm\b(?=[^|;&\n]*\s(-[a-z]*r[a-z]*|--recursive)(?![\w-]))(?=[^|;&\n]*\s(-[a-z]*f[a-z]*|--force)(?![\w-]))/i, 'rm -rf'],
  [/\bgit\s+push\b.*(--force\b|-f\b|--force-with-lease)/i, 'git push --force'],
  [/\bgit\s+reset\s+--hard\b/i, 'git reset --hard'],
  [/\bgit\s+clean\s+-[a-z]*f/i, 'git clean -f'],
  [/\b(DROP|TRUNCATE)\s+(TABLE|DATABASE|SCHEMA)\b/i, 'DROP/TRUNCATE'],
  [/\bDELETE\s+FROM\s+\w+\s*;?\s*$/im, 'DELETE ที่ไม่มี WHERE'],
  [/\b(curl|wget)\b[^|]*\|\s*(sudo\s+)?(ba|z)?sh\b/i, 'curl | sh (รันสคริปต์จากเน็ตโดยไม่ตรวจ)'],
  [/\bchmod\s+(-R\s+)?777\b/, 'chmod 777'],
  [/\bmkfs\b|\bdd\s+if=.*of=\/dev\//i, 'format disk'],
  [/\bdocker\s+system\s+prune\b.*-a/i, 'docker system prune -a'],
  [/\bdocker[\s-]+compose\b.*\bdown\b.*(-v\b|--volumes)/i, 'docker compose down -v (ลบ volume ข้อมูล)']
];

// ไฟล์ secret ที่ห้ามแตะผ่าน shell (deny Read(./.env) กันแค่ tool Read แต่ไม่กัน cat/type/source .env)
const SECRET_FILE_PATTERNS = [
  [/(^|[\s'"=<>:/\\])\.env(?!\.(example|sample|template)(?![\w.-]))(\.[\w.-]+)?(?=$|[\s'";|&)<>])/i, '.env'],
  [/\.(pem|key|p12|pfx)(?=$|[\s'";|&)<>])/i, 'ไฟล์กุญแจ/ใบรับรอง'],
  [/\bid_(rsa|ecdsa|ed25519)\b/i, 'SSH private key'],
  [/(^|[\s'"=<>:/\\])secrets?\//i, 'โฟลเดอร์ secrets']
];

function check(command) {
  const reasons = [];
  for (const re of PROD_PATTERNS) {
    if (re.test(command)) {
      reasons.push('คำสั่งนี้เกี่ยวข้องกับ production — ห้ามทำจาก AI ให้ deploy ผ่าน CI/CD เท่านั้น');
      break;
    }
  }
  for (const [re, name] of DESTRUCTIVE_PATTERNS) {
    if (re.test(command)) reasons.push(`คำสั่งอันตราย: ${name}`);
  }
  for (const [re, name] of SECRET_FILE_PATTERNS) {
    if (re.test(command)) reasons.push(`คำสั่งนี้แตะไฟล์ secret (${name}) — ใช้ .env.example หรือให้ผู้ใช้ทำเอง`);
  }
  for (const s of findSecrets(command)) {
    reasons.push(`พบสิ่งที่ดูเหมือน ${s} ในคำสั่ง — ห้ามใส่ secret/PHI ในคำสั่งโดยตรง ให้อ่านจาก env`);
  }
  return reasons;
}

if (require.main === module) {
  readStdin().then((input) => {
    const command = (input.tool_input && input.tool_input.command) || '';
    const reasons = check(command);
    if (reasons.length) {
      process.stderr.write(
        `🚫 guard-bash บล็อกคำสั่ง:\n- ${reasons.join('\n- ')}\n` +
          'ถ้าจำเป็นจริง ให้แจ้งผู้ใช้และให้ผู้ใช้รันเอง\n'
      );
      process.exit(2);
    }
    process.exit(0);
  });
}

module.exports = { check };
