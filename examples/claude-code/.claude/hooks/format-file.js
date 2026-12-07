#!/usr/bin/env node
// PostToolUse hook (matcher: Edit|Write|MultiEdit)
// จัดรูปแบบเฉพาะไฟล์ที่เพิ่งแก้ด้วย prettier (ถ้าโปรเจกต์ติดตั้งไว้) — ไม่บล็อกอะไร (exit 0 เสมอ)
// เรียก prettier ด้วย node โดยตรง ไม่ผ่าน shell: path ที่มีช่องว่าง/อักขระพิเศษจึงไม่ถูกตีความเป็นคำสั่ง

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { readStdin } = require('./lib');

// หา prettier ที่ติดตั้งในโปรเจกต์ (ไม่ดาวน์โหลดเพิ่ม เหมือน npx --no-install)
function findPrettier(dir) {
  const candidates = [path.join(dir, 'node_modules', 'prettier', 'package.json')];
  try {
    candidates.push(require.resolve('prettier/package.json', { paths: [dir] }));
  } catch {}
  for (const pkgPath of candidates) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const rel = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin && pkg.bin.prettier;
      if (rel) return path.join(path.dirname(pkgPath), rel);
    } catch {}
  }
  return null;
}

readStdin().then((input) => {
  const file = input.tool_input && input.tool_input.file_path;
  const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  if (file && /\.(js|ts|svelte|json|css|md|ya?ml)$/i.test(file)) {
    const prettier = findPrettier(dir);
    if (prettier) {
      spawnSync(process.execPath, [prettier, '--write', '--log-level', 'silent', file], {
        cwd: dir,
        stdio: 'ignore',
        timeout: 20000
      });
    }
  }
  process.exit(0);
});
