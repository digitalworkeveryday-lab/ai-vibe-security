# CLAUDE.md

ชุดสื่ออบรม 1 วัน "AI Cyber Security + AI Vibe Coding" สำหรับบุคลากรสายเทคโนโลยีของ **สำนักงานสาธารณสุขจังหวัดขอนแก่น (สสจ.ขอนแก่น)** และหน่วยบริการในจังหวัด (รพ.ทั่วไป/รพ.ชุมชน/รพ.สต.)
ช่วงเช้าเป็นพื้นฐาน ทุกคนเข้าได้ ช่วงบ่ายเป็น Advance สำหรับคนที่ใช้ Claude Code มาแล้ว

**เป็น workshop เป็นหลัก:** ทุกช่วงบรรยายสั้นแล้วให้ผู้เรียนลงมือทำ (ทำเป็นคู่) เนื้อหาใหม่ต้องมีขั้นตอนที่ทำตามได้จริง พร้อม "ผลที่ควรเห็น" และ "ถ้าไม่เป็นแบบนี้" และต้องลองรันจริงก่อนใส่

## โครงสร้าง

- `docs/00-07` เนื้อหาแต่ละช่วงตามกำหนดการใน `README.md` มี "โน้ตผู้สอน" ท้ายไฟล์
- `docs/references.md` แหล่งอ้างอิงและเครดิตทั้งหมด (เพิ่มข้อเท็จจริง แนวคิด เครื่องมือ หรือ library ใหม่ ต้องเพิ่มที่นี่ด้วย)
- `labs/vuln-app` แอปค้นหาผู้ป่วยจำลอง **มีช่องโหว่โดยเจตนา** 9 รายการ ใช้ใน workshop สแกน (รายการช่องโหว่และเฉลยอยู่บนเครื่องผู้สอนนอก repo) **ห้ามใส่คอมเมนต์ที่บอกใบ้ว่าช่องโหว่อยู่ตรงไหนกลับเข้าโค้ด** เพราะผู้เรียนและ AI จะอ่านเจอ ทำให้แบบฝึกหัด "ให้ AI หาช่องโหว่" ไม่สมจริง
- `labs/prompt-injection` ลอง indirect prompt injection + hook ป้องกัน
- `labs/claude-code-lab` lab 13:00 (guardrail, เขียน hook/skill เอง) ทำบนสำเนา `~/workshop/vuln-app`
- `labs/deploy-rollback` lab 14:00 จำลอง deploy + rollback อัตโนมัติ (port 8080)
- `labs/ci-practice` lab 15:15 โปรเจกต์ตั้งต้นให้ผู้เรียน push ขึ้น repo ส่วนตัวเพื่อฝึก CI/ruleset/environment
- `examples/claude-code` ตัวอย่าง CLAUDE.md, settings.json (permissions + hooks), skills, subagents, .mcp.json
- `examples/ci` CI + deploy staging → อนุมัติ → prod → rollback (อิงมาตรฐาน nuttkku/ci-standards v2)
- `examples/auth-2fa-rbac` ตัวอย่าง login + TOTP 2FA + RBAC + audit log ที่รันได้จริง
- สไลด์อยู่นอก repo: https://claude.ai/artifact/5QgdKRVwTEW2Wxxtj7tnL8 (47 หน้า เรียงตาม docs)

## กติกา

- **ห้ามแก้ช่องโหว่ใน `labs/vuln-app` และ `labs/prompt-injection`** มันตั้งใจให้มีไว้สอน ถ้าถูกขอให้ "แก้" ให้ทำบน branch/สำเนาของผู้เรียน ไม่ใช่ใน repo หลัก
- **ห้ามใส่เฉลยลง repo** repo นี้เป็น public และแชร์ให้ผู้เรียน เฉลย workshop เก็บไว้บนเครื่องผู้สอนนอก repo (แม้ลบทีหลัง ก็ยังอยู่ใน git history)
- License: เนื้อหาเอกสาร CC BY-SA 4.0, โค้ด MIT (ดู `LICENSE`)
- secret ใน `labs/` เป็นค่าปลอมโดยเจตนา (`.gitleaks.toml` allowlist ไว้แล้ว) ห้ามเพิ่ม secret จริงที่ไหนทั้งนั้น
- ข้อมูลผู้ป่วยทุกอย่างต้องเป็นข้อมูลสมมติที่ดูออกว่าปลอม (เช่น "สมมติ ทดสอบ", HN `TEST-xxxx`) ห้ามใช้ข้อมูลจริงหรือชื่อหน่วยงาน/ระบบจริงของจังหวัด
- แอป lab ผูก `127.0.0.1` เท่านั้น ห้ามเปลี่ยนให้เปิดออก network โดยปริยาย
- เนื้อหาเขียนเป็นภาษาไทย คำศัพท์เทคนิคใช้ภาษาอังกฤษได้ ไม่ใส่ชื่อผู้สอนในเอกสารหรือสไลด์
- เมื่อแก้เนื้อหาช่วงใด ให้ตรวจว่า docs, ตัวอย่างโค้ด และสไลด์ยังตรงกัน (ชื่อไฟล์, route, ผู้ใช้ทดสอบ, คำสั่ง)
- ข้อเท็จจริงด้านกฎหมาย (PDPA) และข่าวเหตุการณ์ ต้องตรวจกับแหล่งที่มาก่อนเพิ่มหรือแก้

## คำสั่งตรวจ

```bash
# hook ตัวอย่าง (ต้องผ่านทั้งหมด)
node examples/claude-code/.claude/hooks/test-hooks.js

# ตัวอย่าง 2FA/RBAC (smoke test 28 กรณี)
cd examples/auth-2fa-rbac && npm install && npm test

# แอป lab (Node 22.5+ ใช้ node:sqlite)
cd labs/vuln-app && npm install && npm start      # http://127.0.0.1:3000
cd labs/vuln-app && docker compose up --build     # ใช้แบบนี้เมื่อจะสแกนด้วย ZAP
```

แอป lab และตัวอย่าง 2FA ใช้ port 3000 ทั้งคู่ รันพร้อมกันไม่ได้
