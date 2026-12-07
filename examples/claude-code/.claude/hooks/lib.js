// ฟังก์ชันใช้ร่วมกันของ hooks — ไม่มี dependency

function readStdin() {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (data += c));
    process.stdin.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'));
      } catch {
        resolve({});
      }
    });
  });
}

// ตรวจเลขบัตรประชาชนไทยด้วย checksum (ลดการแจ้งเตือนผิดจากตัวเลข 13 หลักทั่วไป)
function isThaiNationalId(digits) {
  if (!/^\d{13}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(digits[i]) * (13 - i);
  return (11 - (sum % 11)) % 10 === Number(digits[12]);
}

const SECRET_PATTERNS = [
  [/\bAKIA[0-9A-Z]{16}\b/, 'AWS Access Key'],
  [/-----BEGIN (RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/, 'Private key'],
  [/\bsk-(ant-|proj-)?[A-Za-z0-9_-]{20,}/, 'API key (sk-...)'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}\b/, 'GitHub token'],
  [/\bxox[abpr]-[A-Za-z0-9-]{10,}/, 'Slack token'],
  // ค่าในเครื่องหมายคำพูด เช่น password: 'Hosp@1234', "api_key": "abcd1234..."
  [/(?<![A-Za-z0-9])(password|passwd|pwd|secret|api[_-]?key|token)\w*['"]?\s*[:=]\s*['"][^'"\s]{8,}['"]/i, 'password/secret แบบ hardcode'],
  // แบบ env/shell เช่น DB_PASSWORD=Hosp@1234 — ไม่นับค่าที่เป็นชื่อตัวแปร/property/การเรียกฟังก์ชัน (req.body.password, process.env.X)
  [/(?<![A-Za-z0-9])(password|passwd|pwd|secret|api[_-]?key|token)\w*=(?![A-Za-z_$][\w$]*[.(])[^\s'"$;,)]{8,}/i, 'password/secret แบบ hardcode']
];

// ชื่อ finding ที่เป็น "รูปแบบทั่วไป" (ไฟล์ .env.example ใช้ค่าตัวอย่างแบบนี้ได้)
const GENERIC_SECRET = 'password/secret แบบ hardcode';

function findSecrets(text) {
  const found = [];
  for (const [re, name] of SECRET_PATTERNS) if (re.test(text) && !found.includes(name)) found.push(name);
  // PHI hint: เลขบัตรประชาชนไทย 13 หลัก (มีหรือไม่มีขีด)
  const ids = text.match(/\b\d[- ]?\d{4}[- ]?\d{5}[- ]?\d{2}[- ]?\d\b/g) || [];
  if (ids.some((m) => isThaiNationalId(m.replace(/\D/g, '')))) {
    found.push('เลขบัตรประชาชนไทย (PHI/PDPA)');
  }
  return found;
}

module.exports = { readStdin, findSecrets, isThaiNationalId, GENERIC_SECRET };
