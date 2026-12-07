'use strict';
// lint แบบไม่ต้องติดตั้งอะไร: ตรวจ syntax ทุกไฟล์ .js ด้วย `node --check`
const { readdirSync, statSync } = require('node:fs');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');

const files = [];
for (const dir of ['src', 'test', 'scripts']) {
  (function walk(d) {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.js')) files.push(p);
    }
  })(dir);
}

let failed = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) {
    failed++;
    process.stderr.write(r.stderr);
  }
}
console.log(`lint: ตรวจ ${files.length} ไฟล์, ผิด ${failed} ไฟล์`);
process.exit(failed ? 1 : 0);
