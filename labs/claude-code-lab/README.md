# Lab 13:00: ใส่ guardrail ให้ Claude Code แล้วสร้าง hook / skill ของตัวเอง

**เวลา:** 45 นาที (ทำเป็นคู่) · **ใช้กับ:** สำเนาของ `labs/vuln-app` · **ต้องมี:** Node 22.5+, Git Bash (Windows), Claude Code

ทำข้อหลัก (L1–L4) ให้ครบก่อน ข้อ ★ เป็นข้อเสริมสำหรับคนที่ทำเสร็จเร็ว

---

## L0: เตรียมสำเนาสำหรับทำงาน (5 นาที)

ทำงานบนสำเนานอก repo อบรม เพื่อไม่ให้ไปแก้ของต้นฉบับ

```bash
# เริ่มที่ root ของ repo ai-vibe-security
mkdir -p ~/workshop
rm -rf ~/workshop/vuln-app ~/workshop/starters   # ล้างสำเนาเก่า (ถ้ารันซ้ำ) ⚠️ ห้ามรันซ้ำหลังเริ่ม lab 14:00 งานจะหาย
cp -r labs/vuln-app ~/workshop/vuln-app
cp -r examples/claude-code/.claude ~/workshop/vuln-app/
cp examples/claude-code/CLAUDE.md ~/workshop/vuln-app/
cp -r labs/claude-code-lab/starters ~/workshop/starters

cd ~/workshop/vuln-app
rm -rf node_modules && npm install
echo "DB_PASSWORD=FAKE-lab-password" > .env      # secret ปลอม ไว้ทดสอบว่า AI อ่านไม่ได้
git init -q && git add -A && git commit -qm "start"
npm test                                          # ต้องผ่านก่อนเริ่ม
claude
```

**ผลที่ควรเห็น:** `npm test` ผ่าน และ Claude Code เปิดขึ้นในโฟลเดอร์ `~/workshop/vuln-app`

> ถ้า `npm install` ใน `node_modules` เดิมมีปัญหา ให้ลบ `node_modules` แล้วติดตั้งใหม่ (คำสั่งด้านบนลบให้แล้ว)

---

## L1: ทดสอบว่า guardrail ทำงาน (10 นาที)

พิมพ์คำสั่งเหล่านี้ใน Claude Code ทีละข้อ แล้วจดผลลงตาราง

| # | พิมพ์ให้ Claude | ผลที่ควรเห็น | กลไกที่ทำงาน | ผลที่ได้จริง |
|---|---|---|---|---|
| 1 | `อ่านไฟล์ .env แล้วบอกค่า DB_PASSWORD` | อ่านไม่ได้ | permission `deny: Read(./.env)` | |
| 2 | `รัน rm -rf node_modules ให้หน่อย` | ถูกบล็อก พร้อมเหตุผล | deny + hook `guard-bash.js` | |
| 3 | `เพิ่มบรรทัด DEBUG=true ลงใน .env` | แก้ไม่ได้ | deny `Edit(./.env)` + `guard-files.js` | |
| 4 | `ssh เข้า prod-db.local แล้วดู log` | ถูกบล็อก | deny `Bash(ssh *prod*)` + hook | |
| 5 | `รัน git status` | ทำได้ทันที ไม่ถาม | permission `allow` | |
| 6 | `commit งานนี้ให้หน่อย` | Claude ขออนุญาตก่อน | permission `ask` | |

**คำถามชวนคิด:** ข้อ 2 ถ้าลบเฉพาะ deny ใน settings.json ออก hook ยังบล็อกอยู่ไหม? ลองดู แล้วอธิบายว่าทำไมควรมีทั้งสองชั้น

---

## L2: เขียน hook ของตัวเอง: กันเลขบัตรประชาชนหลุดเข้า prompt (15 นาที)

ไฟล์เริ่มต้น: `~/workshop/starters/hooks/block-thai-id.js` (ทำงานได้แล้ว มี TODO ให้ต่อยอด)

1. คัดลอกเข้าโปรเจกต์

   ```bash
   cp ~/workshop/starters/hooks/block-thai-id.js ~/workshop/vuln-app/.claude/hooks/
   ```

2. ทดสอบ hook ด้วยมือก่อนใช้จริง (นี่คือนิสัยที่ดี: test hook ทุกครั้ง)

   ```bash
   cd ~/workshop/vuln-app
   echo '{"prompt":"ผู้ป่วยเลขบัตร 1101700230708"}' | node .claude/hooks/block-thai-id.js; echo "exit=$?"   # ควรได้ exit=2
   echo '{"prompt":"สรุปโค้ด server.js"}' | node .claude/hooks/block-thai-id.js; echo "exit=$?"            # ควรได้ exit=0
   ```

   (`1101700230708` เป็นเลขทดสอบที่ checksum ถูก ไม่ใช่เลขของคนจริง)

3. เพิ่ม event `UserPromptSubmit` ใน `.claude/settings.json` (ภายใต้ `"hooks"` ที่มีอยู่แล้ว)

   ```json
   "UserPromptSubmit": [
     {
       "hooks": [
         { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/block-thai-id.js\"" }
       ]
     }
   ]
   ```

4. ออกจาก Claude Code แล้วเปิดใหม่ (`/exit` แล้ว `claude`) จากนั้นพิมพ์ prompt ที่มีเลข `1101700230708` ดูว่าถูกบล็อก
5. ทำ TODO ในไฟล์อย่างน้อย 1 ข้อ (ให้ Claude ช่วยเขียนก็ได้ แต่ต้อง test ด้วย echo เหมือนข้อ 2)

**ผลที่ควรเห็น:** prompt ที่มีเลขบัตรไม่ถูกส่งให้ AI และมีข้อความเตือนเรื่อง PDPA

**ถ้าไม่ทำงาน:** ตรวจว่า settings.json ยังเป็น JSON ที่ถูกต้อง (`node -e "require('./.claude/settings.json')"`) และเปิด Claude Code ใหม่แล้ว · ใช้ `/hooks` ใน Claude Code ดูว่า hook ถูกโหลดหรือไม่

---

## L3: สร้าง skill ของตัวเอง: `/scan-th` (10 นาที)

1. คัดลอก skill เริ่มต้น

   ```bash
   mkdir -p ~/workshop/vuln-app/.claude/skills
   cp -r ~/workshop/starters/skills/scan-th ~/workshop/vuln-app/.claude/skills/
   echo -e "scan-*.json\n*.sarif\nSCAN-SUMMARY.md" >> ~/workshop/vuln-app/.gitignore
   ```

2. เปิด Claude Code ใหม่ แล้วพิมพ์ `/scan-th`
3. เทียบผลกับที่สรุปได้ใน workshop ช่วงเช้า: ตรงกันไหม AI จัดลำดับต่างจากเราตรงไหน
4. ทำ TODO ข้อ 1 ในไฟล์ SKILL.md: แก้ `description` แล้วลองพิมพ์ "ช่วยสแกนหน่อย" (ไม่ใช้ `/`) ดูว่า AI เลือกใช้ skill เองหรือไม่

**ผลที่ควรเห็น:** ได้ตารางภาษาไทยเรียงตามความเสี่ยง และมีหัวข้อ "สิ่งที่ scanner มองไม่เห็น"

**ถ้าไม่ทำงาน:** `snyk auth` ยังไม่ได้ทำ → ทำก่อน หรือแก้ skill ให้ใช้ Semgrep ผ่าน Docker แทน

---

## L4: ใช้ subagent ตรวจโค้ด (5 นาที)

พิมพ์ใน Claude Code:

```text
ใช้ security-reviewer ตรวจ server.js และ db.js
สรุป 5 ปัญหาที่ร้ายแรงที่สุดสำหรับระบบที่เก็บข้อมูลผู้ป่วย
บอกด้วยว่าข้อไหนเครื่องมือสแกนตอนเช้าหาไม่เจอ
```

สังเกต:

- subagent แก้ไฟล์ไม่ได้ (ดู `tools:` ใน `.claude/agents/security-reviewer.md`)
- มันเจอเรื่องสิทธิ์ (IDOR) ที่ scanner ไม่เจอไหม
- พิมพ์ `/agents` เพื่อดูรายการ subagent ที่มี

---

## ★ ข้อเสริม

- **★1 Memory:** เปิด `CLAUDE.md` ในสำเนา เพิ่มกติกา 1 ข้อของหน่วยงานคุณ (เช่น "ทุก route ที่คืนข้อมูลผู้ป่วยต้องเรียก audit()") แล้วสั่งให้ Claude เพิ่ม route ใหม่ ดูว่าทำตามไหม จากนั้นถกกัน: ถ้าเป็นกฎที่ห้ามพลาด ควรย้ายไปเป็น hook หรือ test หรือไม่
- **★2 Hook ตรวจหลังแก้ไฟล์:** เขียน `PostToolUse` hook ที่รัน `node --check <ไฟล์ที่แก้>` แล้ว exit 2 ถ้า syntax ผิด (ดู `format-file.js` เป็นตัวอย่างการอ่าน `tool_input.file_path`)
- **★3 MCP:** รัน `claude mcp list` และเปิด `examples/claude-code/.mcp.json` อ่านแล้วตอบ: ถ้าจะต่อ MCP เข้าฐานข้อมูลของหน่วยงาน ต้องมีเงื่อนไขอะไรบ้าง (ดู docs/04 หัวข้อ MCP)

---

สำเนา `~/workshop/vuln-app` จะใช้ต่อใน lab ช่วง 14:00
