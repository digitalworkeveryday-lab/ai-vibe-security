#!/usr/bin/env node
// PreToolUse hook: บล็อกการอ่านไฟล์ secret แม้ AI จะถูกหลอกให้ลองอ่าน
// Claude Code ส่ง JSON ของ tool call มาทาง stdin
// exit 2 = บล็อก และข้อความใน stderr จะถูกส่งกลับไปให้ Claude อ่าน
let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  let data;
  try {
    data = JSON.parse(input);
  } catch {
    process.exit(0);
  }
  const ti = data.tool_input || {};
  const target = [ti.file_path, ti.path, ti.command, ti.pattern].filter(Boolean).join(' ');
  const SECRET = /(^|[\s/\\'"])\.env(?!\.example)(\.|\b)|\.pem\b|id_rsa|credentials\.json|secrets?\.(ya?ml|json)/i;
  if (SECRET.test(target)) {
    console.error(`BLOCKED by block-secrets hook: ห้ามเข้าถึงไฟล์ secret (${target.slice(0, 120)})`);
    process.exit(2);
  }
  process.exit(0);
});
