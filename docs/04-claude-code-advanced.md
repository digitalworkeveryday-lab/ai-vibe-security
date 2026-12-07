# 13:00 Advanced Claude Code: Skills, Hooks, Subagents, MCP, Memory

**เวลา:** 60 นาที = สาธิต 15 นาที + **Lab 45 นาที** · **ผู้เรียน:** ใช้ Claude Code เป็นแล้ว · **ไฟล์ตัวอย่าง:** [examples/claude-code/](../examples/claude-code/)

> **รูปแบบ:** ผู้สอนสาธิตภาพรวม 5 กลไก (ตารางแรก) และ hook 1 ตัว แล้วให้ผู้เรียนลงมือทำ [Lab 13:00](../labs/claude-code-lab/README.md) ทันที เนื้อหาที่เหลือในไฟล์นี้ใช้เป็นเอกสารอ้างอิงระหว่างทำ lab

## ภาพรวม: 5 กลไก ใช้ทำอะไร

| กลไก | คืออะไร | ใครเป็นคนสั่งให้ทำงาน | ใช้เมื่อ |
|---|---|---|---|
| **Memory** (`CLAUDE.md`) | คำสั่ง/บริบทที่โหลดทุก session | อัตโนมัติ ทุกครั้ง | กติกาของโปรเจกต์ที่ต้องรู้เสมอ |
| **Skills** | ชุดคำสั่ง + สคริปต์ สำหรับงานเฉพาะ | AI เลือกใช้เองตาม description หรือพิมพ์ `/ชื่อ` | งานที่ทำซ้ำเป็นขั้นตอน (review, deploy) |
| **Hooks** | สคริปต์ที่ harness รันเองเมื่อเกิด event | **ระบบ** ไม่ใช่ AI → บังคับได้จริง | กฎที่ห้ามพลาด (ห้ามแตะ prod, ห้ามอ่าน .env) |
| **Subagents** | AI ตัวย่อยที่มี context และสิทธิ์ของตัวเอง | AI หลักส่งงานให้ | งานที่ต้องการมุมมองแยก หรือจำกัดสิทธิ์ (reviewer อ่านอย่างเดียว) |
| **MCP** | ต่อ AI เข้ากับระบบภายนอก (DB, GitHub, Jira) | AI เรียกเป็น tool | ให้ AI เห็นข้อมูลจริงนอก repo |

> **หลักสำคัญ:** `CLAUDE.md` และ Skill เป็น "คำแนะนำ" AI อาจพลาดได้ ส่วน **Hook และ Permission เป็น "การบังคับ"** กฎด้านความปลอดภัยต้องอยู่ในชั้นบังคับ

---

## 1. Memory: CLAUDE.md

### ลำดับชั้น (โหลดทั้งหมดรวมกัน)

| ระดับ | ที่อยู่ | ใช้กับ |
|---|---|---|
| องค์กร | managed policy (IT ตั้งให้ทั้งเครื่อง) | นโยบายบังคับทั้ง รพ. |
| ผู้ใช้ | `~/.claude/CLAUDE.md` | ความชอบส่วนตัว ทุกโปรเจกต์ |
| โปรเจกต์ | `./CLAUDE.md` (commit เข้า Git) | กติกาของทีม |
| โฟลเดอร์ย่อย | `./backend/CLAUDE.md` | โหลดเมื่อทำงานในโฟลเดอร์นั้น |

- `/init` สร้าง CLAUDE.md จากโค้ดที่มีอยู่, `/memory` เปิดแก้
- import ไฟล์อื่นได้ด้วย `@docs/security-rules.md`
- **Auto memory**: Claude Code จดสิ่งที่เรียนรู้ระหว่างทำงาน (เช่น คำสั่ง build ที่ถูกต้อง) ไว้ใช้ session ถัดไป

### เขียน CLAUDE.md ให้ดี

- สั้น ชัด เป็นคำสั่ง: "รัน `npm test` ก่อนบอกว่าเสร็จ" ดีกว่า "ควรทดสอบโค้ด"
- ใส่สิ่งที่ AI เดาเองไม่ได้: คำสั่ง build/test, โครงสร้างที่ไม่ปกติ, กติกาความปลอดภัย
- ไม่ใส่ secret, ไม่ใส่ข้อมูลผู้ป่วย

ดูตัวอย่างสำหรับเว็บแอป รพ.: [examples/claude-code/CLAUDE.md](../examples/claude-code/CLAUDE.md)

---

## 2. Skills

โครงสร้าง:

```
.claude/skills/security-review-th/
├── SKILL.md          ← frontmatter: name, description + ขั้นตอน
└── scripts/...       ← (ไม่บังคับ) สคริปต์ที่ skill เรียกใช้
```

```markdown
---
name: security-review-th
description: ตรวจความปลอดภัยของโค้ดที่เปลี่ยนตาม OWASP Top 10:2025 และ PDPA ใช้เมื่อผู้ใช้ขอ security review หรือก่อนเปิด PR
---
1. ดู diff ...
2. ...
```

- **description สำคัญที่สุด** AI ใช้ตัดสินใจว่าจะโหลด skill นี้เมื่อไร เขียนให้บอกว่า "ทำอะไร + ใช้เมื่อไร"
- เนื้อหา skill ถูกโหลดเฉพาะตอนใช้ ไม่กิน context ตลอดเวลาเหมือน CLAUDE.md
- แชร์ในทีมโดย commit `.claude/skills/` เข้า repo หรือทำเป็น plugin

**เดโม:** พิมพ์ `/security-review-th` ใน `~/workshop/vuln-app` (สำเนาที่ติดตั้ง `.claude` ตัวอย่างแล้วตาม L0) แล้วดูผล

ตัวอย่าง: [security-review-th](../examples/claude-code/.claude/skills/security-review-th/SKILL.md) · [deploy-checklist](../examples/claude-code/.claude/skills/deploy-checklist/SKILL.md)

---

## 3. Hooks ← หัวใจของ guardrail

Hook คือคำสั่งที่ Claude Code รัน **ก่อน/หลัง** เหตุการณ์ต่างๆ AI ข้ามไม่ได้

| Event | เกิดเมื่อ | ใช้ทำ |
|---|---|---|
| `PreToolUse` | ก่อน AI ใช้ tool (Bash, Edit, Write, ...) | **บล็อก** คำสั่งอันตราย |
| `PostToolUse` | หลังใช้ tool | รัน formatter/lint หลังแก้ไฟล์ |
| `UserPromptSubmit` | ผู้ใช้ส่ง prompt | เตือนถ้า prompt มีเลขบัตรประชาชน |
| `SessionStart` | เริ่ม session | โหลด context เช่น branch ปัจจุบัน |
| `Stop` | AI ตอบเสร็จ | บังคับรัน test ก่อนจบ |

ตั้งใน `.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard-bash.js\"" }
        ]
      }
    ]
  }
}
```

สคริปต์ hook ได้ JSON ทาง stdin (เช่น `tool_input.command`) แล้ว:

- `exit 0` = ผ่าน
- `exit 2` = **บล็อก** ข้อความใน stderr ถูกส่งกลับให้ AI รู้ว่าทำไมโดนบล็อก

ตัวอย่างจริงที่รันได้: [guard-bash.js](../examples/claude-code/.claude/hooks/guard-bash.js) (บล็อก `rm -rf`, `ssh prod`, `git push --force`, คำสั่งที่มี secret) · [guard-files.js](../examples/claude-code/.claude/hooks/guard-files.js) (ห้ามแก้ `.env` และ config prod)

### Permissions คู่กับ hooks

```json
{
  "permissions": {
    "allow": ["Bash(npm test *)", "Bash(git status *)", "Bash(git diff *)"],
    "ask":   ["Bash(git push *)", "Bash(git commit *)"],
    "deny":  ["Read(./.env)", "Read(./.env.prod*)", "Read(./secrets/**)", "Edit(./.env)", "Bash(ssh *prod*)"]
  }
}
```

- `deny` ชนะ `allow` เสมอ
- อย่า deny `./.env.*` ทั้งหมด เพราะจะกัน `.env.example` ที่ AI ต้องใช้เป็นแม่แบบด้วย ให้ระบุเป็นรายไฟล์ (`.env.local`, `.env.prod*`, ...) ดูชุดเต็มใน [settings.json](../examples/claude-code/.claude/settings.json)
- กฎ `Edit(...)` ครอบคลุมทุก tool ที่แก้ไฟล์ (รวม Write) แต่ `Read(...)` ไม่กัน `cat .env` ผ่าน Bash จึงต้องมี hook `guard-bash.js` อีกชั้น
- `settings.json` commit เข้า repo (ทั้งทีมใช้), `settings.local.json` ของส่วนตัว (ไม่ commit)

**เดโม:** ใน `~/workshop/prompt-injection` (สำเนาจาก [labs/prompt-injection/](../labs/prompt-injection/)) เปิด hook แล้วให้ AI อ่านไฟล์ที่มีคำสั่งแฝงอีกครั้ง ดูว่าถูกบล็อก

---

## 4. Subagents

ไฟล์ `.claude/agents/security-reviewer.md`:

```markdown
---
name: security-reviewer
description: ตรวจโค้ดหาช่องโหว่แบบอ่านอย่างเดียว ใช้หลังเขียนโค้ดเสร็จก่อนเปิด PR
tools: Read, Grep, Glob, Bash
model: sonnet
---
คุณคือผู้ตรวจความปลอดภัย ... ห้ามแก้ไฟล์ ...
```

ประโยชน์:

- **Context แยก**: reviewer ไม่ถูกชี้นำด้วยเหตุผลที่ AI หลักใช้ตอนเขียนโค้ด ได้มุมมองใหม่
- **จำกัดสิทธิ์**: reviewer ไม่มี Edit/Write แก้โค้ดไม่ได้
- **ทำงานขนาน**: ส่งหลายตัวไปตรวจคนละส่วนพร้อมกัน
- จัดการด้วยคำสั่ง `/agents`

ตัวอย่าง: [security-reviewer.md](../examples/claude-code/.claude/agents/security-reviewer.md) · [test-writer.md](../examples/claude-code/.claude/agents/test-writer.md)

---

## 5. MCP

MCP (Model Context Protocol) ให้ AI เรียกใช้ระบบภายนอกเป็น tool

```bash
claude mcp add --transport http github https://api.githubcopilot.com/mcp/
claude mcp list
```

หรือ `.mcp.json` ในโปรเจกต์ (แชร์ทั้งทีม): [examples/claude-code/.mcp.json](../examples/claude-code/.mcp.json)

### ความเสี่ยงของ MCP ใน รพ.

| ความเสี่ยง | ป้องกัน |
|---|---|
| MCP server จากแหล่งไม่รู้จัก (supply chain, LLM03) | ใช้เฉพาะของผู้ผลิตที่เชื่อถือได้ อ่านโค้ด/ปักเวอร์ชัน |
| ต่อ DB ที่มี PHI → ข้อมูลผู้ป่วยไหลเข้า context ของ AI | ต่อเฉพาะ DB dev ที่เป็นข้อมูลสมมติ ห้ามต่อ prod |
| user DB มีสิทธิ์เขียน → AI ลบ/แก้ข้อมูลได้ | สร้าง user read-only แยกให้ MCP |
| ผลลัพธ์จาก MCP มีคำสั่งแฝง (indirect prompt injection) | hooks + permission + ให้คนอนุมัติ action สำคัญ |
| token ของ MCP มีสิทธิ์กว้าง | token แยก, สิทธิ์น้อยสุด, มีวันหมดอายุ |

---

## Lab 13:00 (45 นาที)

ทำตาม [labs/claude-code-lab/README.md](../labs/claude-code-lab/README.md)

| ข้อ | ทำอะไร | เวลา |
|---|---|---|
| L0 | สร้างสำเนา `~/workshop/vuln-app` + ติดตั้ง `.claude` ตัวอย่าง | 5 นาที |
| L1 | ทดสอบ guardrail 6 กรณี (อ่าน .env, rm -rf, ssh prod, allow/ask) | 10 นาที |
| L2 | เขียน hook `UserPromptSubmit` กันเลขบัตรประชาชนเข้า prompt | 15 นาที |
| L3 | สร้าง skill `/scan-th` สรุปผลสแกนเป็นภาษาไทย | 10 นาที |
| L4 | ใช้ subagent `security-reviewer` หาสิ่งที่ scanner ไม่เจอ | 5 นาที |
| ★ | Memory, PostToolUse hook, MCP | คนที่เสร็จเร็ว |

## โน้ตผู้สอน

- สาธิตไม่เกิน 15 นาที: ตารางแรก (5 กลไก) + เปิด settings.json + สั่งให้ Claude อ่าน .env ให้ดูว่าโดน deny แล้วปล่อยทำ lab
- เดินดูทุกคู่ตอน L0 จุดที่ติดบ่อยคือ `npm install` และการเปิด Claude Code ผิดโฟลเดอร์
- ประโยคที่ต้องย้ำ: "อยากให้ AI *ไม่* ทำอะไร อย่าเขียนแค่ใน CLAUDE.md ให้ทำเป็น hook หรือ deny"
- ก่อนสอนให้รัน `node examples/claude-code/.claude/hooks/test-hooks.js` เช็กว่า hook ทำงานบนเครื่องผู้สอน
- ชื่อคำสั่งและ schema ของ Claude Code เปลี่ยนเร็ว ตรวจกับ docs ล่าสุด (code.claude.com/docs) ก่อนสอน

---

[← 10:45 Workshop สแกน](03-workshop-scanning.md) · [📚 สารบัญ](../README.md) · [14:00 Guardrails →](05-guardrails.md)
