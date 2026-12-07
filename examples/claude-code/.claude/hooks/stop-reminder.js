#!/usr/bin/env node
// Stop hook — ทำงานตอน Claude จะจบงาน
// ถ้ามีไฟล์โค้ดถูกแก้ แต่ `npm test` ไม่ผ่าน → exit 2 เพื่อบอก Claude ว่า "ยังไม่เสร็จ ไปแก้ test ก่อน"
// กันวนลูป: ถ้า stop_hook_active = true (Claude กำลังทำต่อเพราะ hook นี้แล้ว) จะปล่อยผ่าน

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { readStdin } = require('./lib');

readStdin().then((input) => {
  if (input.stop_hook_active) process.exit(0);
  const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  if (!fs.existsSync(path.join(dir, 'package.json'))) process.exit(0);

  const status = spawnSync('git', ['status', '--porcelain'], { cwd: dir, encoding: 'utf8' });
  const changedCode = (status.stdout || '').split('\n').some((l) => /\.(js|ts|svelte)$/.test(l.trim()));
  if (!changedCode) process.exit(0);

  const test = spawnSync('npm', ['test', '--silent'], {
    cwd: dir,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    timeout: 300000
  });
  if (test.status !== 0) {
    const tail = ((test.stdout || '') + (test.stderr || '')).split('\n').slice(-30).join('\n');
    process.stderr.write(`❌ มีการแก้โค้ดแต่ npm test ไม่ผ่าน — แก้ให้ผ่านก่อนสรุปว่าเสร็จ\n${tail}\n`);
    process.exit(2);
  }
  process.exit(0);
});
