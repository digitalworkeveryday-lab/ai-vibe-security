#!/usr/bin/env node
// PreToolUse hook (matcher: Edit|Write|MultiEdit)
// บล็อกการแก้ไฟล์ secret / config ของ production และบล็อกเนื้อหาที่มี secret หรือ PHI
// exit 2 = บล็อก (stderr ส่งกลับให้ Claude)

const path = require('path');
const { readStdin, findSecrets, GENERIC_SECRET } = require('./lib');

const PROTECTED = [
  // ทุก pattern ใส่ /i เพราะ Windows/macOS ไม่สนตัวพิมพ์เล็ก-ใหญ่ของ path (.ENV = .env)
  [/(^|\/)\.env$/i, '.env (ใช้ .env.example แทน)'],
  [/(^|\/)\.env\.(?!example$|sample$|template$)[^/]+$/i, '.env.* (ใช้ .env.example แทน)'],
  [/(^|\/)secrets?\//i, 'โฟลเดอร์ secrets'],
  [/\.(pem|key|p12|pfx)$/i, 'ไฟล์กุญแจ/ใบรับรอง'],
  [/(^|\/)(config\/)?(prod|production)[^/]*\.(ya?ml|json|env|conf|toml)$/i, 'config ของ production'],
  [/(^|\/)docker-compose\.prod[^/]*\.ya?ml$/i, 'docker-compose ของ production'],
  [/(^|\/)\.github\/workflows\/deploy[^/]*\.ya?ml$/i, 'workflow deploy (ต้องให้คนแก้และรีวิว)']
];

function check(input) {
  const ti = input.tool_input || {};
  const file = String(ti.file_path || '').replace(/\\/g, '/');
  const reasons = [];
  for (const [re, name] of PROTECTED) {
    if (re.test(file)) reasons.push(`ไฟล์ที่ป้องกันไว้: ${name} → ${path.basename(file)}`);
  }
  // เนื้อหาที่จะเขียน: Write = content, Edit = new_string, MultiEdit = edits[].new_string
  const texts = [ti.content, ti.new_string, ...((ti.edits || []).map((e) => e.new_string))].filter(Boolean);
  // ไฟล์ตัวอย่าง (.env.example) ใส่ค่าแบบ PASSWORD=changeme ได้ แต่ยังห้าม secret จริง (AWS key, private key, เลขบัตร ปชช.)
  const isExample = /\.(example|sample|template)$/i.test(file);
  for (const s of new Set(texts.flatMap(findSecrets))) {
    if (isExample && s === GENERIC_SECRET) continue;
    reasons.push(`เนื้อหามีสิ่งที่ดูเหมือน ${s} — ใช้ env var / ข้อมูลสังเคราะห์แทน`);
  }
  return reasons;
}

if (require.main === module) {
  readStdin().then((input) => {
    const reasons = check(input);
    if (reasons.length) {
      process.stderr.write(`🚫 guard-files บล็อกการแก้ไฟล์:\n- ${reasons.join('\n- ')}\n`);
      process.exit(2);
    }
    process.exit(0);
  });
}

module.exports = { check };
