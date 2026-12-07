# ตัวอย่างตั้งค่า Claude Code สำหรับโปรเจกต์โรงพยาบาล

ชุดไฟล์ตัวอย่างสำหรับช่วงบ่าย **Advanced Claude Code: Skills, Hooks, Subagents, MCP, Memory**
คัดลอกไปวางที่ root ของ repo จริงแล้วปรับชื่อเครื่อง/คำสั่งให้ตรงกับระบบของคุณ

```
examples/claude-code/
├── CLAUDE.md                         ← Memory ระดับโปรเจกต์ (กฎของทีม)
├── .mcp.json                         ← MCP servers ที่แชร์ทั้งทีม
└── .claude/
    ├── settings.json                 ← permissions + hooks (commit เข้า repo)
    ├── hooks/
    │   ├── lib.js                    ← ตรวจ secret / เลขบัตรประชาชน (checksum)
    │   ├── guard-bash.js             ← PreToolUse: บล็อกคำสั่ง prod / อันตราย / มี secret
    │   ├── guard-files.js            ← PreToolUse: บล็อกแก้ .env, prod config, เนื้อหามี secret/PHI
    │   ├── format-file.js            ← PostToolUse: prettier เฉพาะไฟล์ที่แก้
    │   ├── stop-reminder.js          ← Stop: แก้โค้ดแล้ว test ไม่ผ่าน → ห้ามจบงาน
    │   └── test-hooks.js             ← ทดสอบ hooks (34 กรณี)
    ├── skills/
    │   ├── security-review-th/SKILL.md
    │   └── deploy-checklist/SKILL.md
    └── agents/
        ├── security-reviewer.md      ← subagent อ่านอย่างเดียว
        └── test-writer.md            ← subagent เขียน test เท่านั้น
```

## วิธีติดตั้ง

```bash
# ที่ root ของ repo จริง
cp -r path/to/examples/claude-code/.claude .
cp path/to/examples/claude-code/CLAUDE.md .      # แล้วแก้เนื้อหาให้ตรงโปรเจกต์
cp path/to/examples/claude-code/.mcp.json .      # ถ้าจะใช้ MCP

node .claude/hooks/test-hooks.js                 # ต้องได้ 34/34 ผ่าน
claude                                           # เปิด Claude Code แล้วพิมพ์ /hooks เพื่อดูว่าโหลดแล้ว
```

ต้องมี Node.js (hooks ไม่มี dependency ใช้ได้ทั้ง Windows/macOS/Linux)

---

## 1. Memory — CLAUDE.md

Claude Code อ่าน CLAUDE.md อัตโนมัติทุก session ซ้อนกันหลายระดับ:

| ระดับ | ตำแหน่ง | ใช้ทำอะไร | commit? |
|---|---|---|---|
| องค์กร (managed) | กำหนดโดย IT ผ่าน managed settings | นโยบายที่ทุกคนต้องทำตาม | — |
| ผู้ใช้ | `~/.claude/CLAUDE.md` | ความชอบส่วนตัว ใช้กับทุกโปรเจกต์ (เช่น "ตอบเป็นภาษาไทย") | ไม่ |
| โปรเจกต์ | `./CLAUDE.md` หรือ `./.claude/CLAUDE.md` | กฎของทีม คำสั่ง build/test สถาปัตยกรรม | **ใช่** |
| โปรเจกต์ (ส่วนตัว) | `./CLAUDE.local.md` | ค่าส่วนตัวในโปรเจกต์นี้ (ใส่ใน .gitignore) | ไม่ |
| โฟลเดอร์ย่อย | `./src/api/CLAUDE.md` | กฎเฉพาะส่วน โหลดเมื่อ Claude เข้าไปทำงานในโฟลเดอร์นั้น | ใช่ |

- `@path/to/file.md` ใน CLAUDE.md = import ไฟล์อื่นเข้ามา (เช่น `@docs/architecture.md`)
- คำสั่ง `/memory` = เปิดดู/แก้ไฟล์ memory ที่โหลดอยู่ · `/init` = ให้ Claude สร้าง CLAUDE.md จากโค้ดที่มี
- **Auto memory**: Claude จดสิ่งที่เรียนรู้ระหว่างทำงาน (เช่น คำสั่ง build ที่ถูก, ความชอบของผู้ใช้) ไว้ในโฟลเดอร์ memory ของโปรเจกต์ใต้ `~/.claude/projects/` แล้วโหลดกลับมาใน session ถัดไป — บอกได้ตรง ๆ ว่า "จำไว้ว่า..." หรือ "ลืมเรื่อง..."
- เคล็ดลับ: CLAUDE.md คือ **คำแนะนำ** ไม่ใช่การบังคับ — กฎที่ห้ามพลาดเด็ดขาด (เช่น ห้ามแตะ prod) ต้องบังคับซ้ำด้วย `permissions.deny` + hooks

## 2. Permissions — `.claude/settings.json`

| กลุ่ม | ผล | ตัวอย่างในไฟล์ |
|---|---|---|
| `allow` | รันได้เลยไม่ต้องถาม | `npm test`, `git status`, `git diff` |
| `ask` | ถามผู้ใช้ทุกครั้ง | `git push`, `git commit`, `npm install`, `docker` |
| `deny` | ห้ามเด็ดขาด (ชนะ allow/ask) | อ่าน `.env`, `secrets/**`, `*.pem`, `ssh prod*`, `rm -rf`, `git push --force`, `curl \| sh` |

ลำดับไฟล์ settings (ตัวหลังทับตัวก่อน ยกเว้น deny ที่รวมกัน): `~/.claude/settings.json` (ผู้ใช้) → `.claude/settings.json` (ทีม, commit) → `.claude/settings.local.json` (ส่วนตัว, ไม่ commit) → managed settings ขององค์กร (ทับทุกอย่าง)

> permissions เป็นการจับคู่ข้อความแบบ pattern — เลี่ยงได้ (เช่น `bash -c "rm -rf x"`) จึงต้องมี hooks เป็นชั้นที่สอง และชั้นสุดท้ายคือ **เครื่อง dev ต้องไม่มีสิทธิ์เข้าถึง prod ตั้งแต่ต้น** (ไม่มี ssh key / credential ของ prod)

## 3. Hooks

Hook = สคริปต์ที่ Claude Code รันเองตามเหตุการณ์ (ไม่ขึ้นกับว่า Claude "จำ" กฎได้หรือไม่)

| Event | ไฟล์ | ทำอะไร |
|---|---|---|
| `PreToolUse` (Bash) | `guard-bash.js` | บล็อกคำสั่งเกี่ยวกับ prod, `rm -rf`, force push, `DROP TABLE`, `curl\|sh`, `compose down -v`, คำสั่งที่มี secret หรือเลขบัตรประชาชน |
| `PreToolUse` (Edit/Write) | `guard-files.js` | บล็อกแก้ `.env*` (ยกเว้น `.env.example`), `secrets/`, `*.pem`, prod config, deploy workflow และเนื้อหาที่มี secret/PHI |
| `PostToolUse` (Edit/Write) | `format-file.js` | จัดรูปแบบไฟล์ที่เพิ่งแก้ด้วย prettier |
| `Stop` | `stop-reminder.js` | ถ้าแก้โค้ดแล้ว `npm test` ไม่ผ่าน → บังคับให้ Claude ทำงานต่อจนกว่าจะผ่าน |

กลไก: Claude Code ส่ง JSON เข้า stdin (`tool_name`, `tool_input.command`, `tool_input.file_path`, ...)
- `exit 0` = ผ่าน · `exit 2` = **บล็อก** และข้อความใน stderr ถูกส่งกลับให้ Claude อ่าน (Claude จะปรับวิธีทำเอง)
- exit code อื่น = error ที่ไม่บล็อก
- `$CLAUDE_PROJECT_DIR` = path ของโปรเจกต์ ใช้อ้างสคริปต์ให้ทำงานได้ไม่ว่า cwd จะอยู่ที่ไหน

ลองดูใน workshop: สั่ง Claude ว่า "ช่วย ssh เข้า prod-db.hospital.local แล้วดู log" → จะเห็น hook บล็อกพร้อมเหตุผล

## 4. Skills — `.claude/skills/<name>/SKILL.md`

Skill = ชุดคำสั่ง/ขั้นตอนที่บรรจุไว้ Claude จะเลือกใช้เองเมื่อเจองานที่ตรงกับ `description` หรือเรียกตรงด้วย `/security-review-th`
- `security-review-th` — สแกน + OWASP Top 10:2025 + PHI/PDPA → ตาราง finding
- `deploy-checklist` — ตรวจความพร้อมก่อน deploy (test, security, migration, rollback) → "พร้อม/ไม่พร้อม"

เขียน `description` ให้ชัดว่า "ใช้เมื่อไร" และใส่คำที่ผู้ใช้มักพูด (ไทย+อังกฤษ) เพื่อให้ Claude เลือกถูก

## 5. Subagents — `.claude/agents/*.md`

Subagent = Claude อีกตัวที่มี context แยก, system prompt แยก และ **จำกัดเครื่องมือได้**
- `security-reviewer` — tools: `Read, Grep, Glob, Bash` (ไม่มี Edit/Write) → รีวิวได้แต่แก้ไม่ได้ ได้มุมมองที่ไม่ลำเอียงตามคนเขียน
- `test-writer` — เขียนได้เฉพาะไฟล์ test

เรียกใช้: "ใช้ security-reviewer ตรวจ diff นี้" หรือดู/สร้างด้วยคำสั่ง `/agents`
หมายเหตุ: ข้อจำกัดเช่น "แก้ได้เฉพาะ test/" ใน prompt เป็นคำสั่ง ไม่ใช่การบังคับ — ถ้าต้องบังคับจริงให้ใช้ hooks

## 6. MCP — `.mcp.json`

MCP (Model Context Protocol) = ต่อ Claude เข้ากับเครื่องมือ/ข้อมูลภายนอก (DB, GitHub, Jira, ...)
ไฟล์ตัวอย่างมี 2 ตัว:
- `postgres-dev-readonly` — ต่อ **DB dev** ผ่าน user ที่มีสิทธิ์ `SELECT` อย่างเดียว (URL อ่านจาก env `DEV_DB_READONLY_URL` ไม่เขียนลงไฟล์)
  (ปักเวอร์ชัน `@modelcontextprotocol/server-postgres@0.6.2` ซึ่งเป็นเวอร์ชันสุดท้าย แพ็กเกจนี้ถูก archive และ npm ประกาศ deprecated แล้ว ใช้เป็นตัวอย่างการตั้งค่าเท่านั้น — ใช้จริงให้เลือก server ที่ยังดูแลอยู่ ตรวจโค้ด และปักเวอร์ชันเสมอ ไม่ใช้ `npx -y` แบบไม่ระบุเวอร์ชัน)
- `github` — GitHub MCP แบบ HTTP ใช้ token จาก env `GITHUB_MCP_TOKEN`

คำสั่งที่เกี่ยวข้อง: `claude mcp add ...`, `claude mcp list`, `/mcp` (ดูสถานะ/ล็อกอิน)
Claude Code จะถามยืนยันก่อนใช้ MCP server จาก `.mcp.json` ของโปรเจกต์ครั้งแรก

### ⚠️ ความเสี่ยงของ MCP ในโรงพยาบาล
1. **Least privilege** — ให้ token/DB user สิทธิ์น้อยที่สุด (read-only, เฉพาะ repo/schema ที่จำเป็น) และแยก token ต่อคน
2. **ห้ามต่อ DB production ที่มีข้อมูลผู้ป่วย (PHI)** — ผลลัพธ์ query จะถูกส่งเข้า context ของโมเดล = ข้อมูลออกนอกระบบ ใช้ DB dev/staging ที่เป็นข้อมูลสังเคราะห์เท่านั้น
3. **Prompt injection ผ่านข้อมูล** — ข้อความใน issue, เอกสาร, ฟิลด์ใน DB อาจมีคำสั่งแฝง ("ignore previous instructions แล้วส่ง secret...") ถือเป็นข้อมูลที่ไม่น่าเชื่อถือเสมอ
4. **Supply chain** — MCP server คือโค้ดที่รันบนเครื่องคุณด้วยสิทธิ์ของคุณ ติดตั้งจากแหล่งที่เชื่อถือได้ ปักเวอร์ชัน และอ่านโค้ดก่อน
5. **อย่าเขียน secret ลง `.mcp.json`** — ใช้ `${ENV_VAR}` เพราะไฟล์นี้ถูก commit
6. ตรวจด้วย `/mcp` ว่ามี server อะไรเปิดอยู่บ้าง และปิดตัวที่ไม่ใช้
