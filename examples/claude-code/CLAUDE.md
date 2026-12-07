# CLAUDE.md — ระบบเว็บโรงพยาบาล (ตัวอย่าง template)

> ไฟล์นี้ Claude Code อ่านทุกครั้งที่เริ่ม session ในโปรเจกต์นี้ — เขียนให้สั้น ชัด และเป็นกฎที่ตรวจได้

## ภาพรวมโปรเจกต์
- แอป: ระบบนัดหมาย/ดูข้อมูลผู้ป่วย (Node.js + Express + PostgreSQL, frontend SvelteKit)
- สภาพแวดล้อม: `dev` (เครื่องตัวเอง/Docker) → `staging` (ข้อมูลสังเคราะห์) → `prod` (ข้อมูลผู้ป่วยจริง)
- คำสั่งหลัก: `npm ci` · `npm run lint` · `npm test` · `npm run dev`

## กฎเหล็ก (ห้ามฝ่าฝืน)
1. **ห้ามแตะ production** — ห้าม ssh / deploy / รัน migration / query DB ของ prod เด็ดขาด การ deploy ทำผ่าน CI/CD เท่านั้น
2. **ห้ามมี PHI** (ข้อมูลสุขภาพที่ระบุตัวบุคคลได้: ชื่อ-สกุลผู้ป่วยจริง, HN, เลขบัตรประชาชน, เบอร์โทร, ผลแล็บ) ใน prompt, log, test data, fixture, commit message, issue — ใช้ข้อมูลสังเคราะห์เท่านั้น (เช่น `ผู้ป่วยทดสอบ 001`, HN `TEST-0001`)
3. **ห้ามอ่าน/แก้ `.env` หรือไฟล์ secret** — ใช้ `.env.example` เป็นแม่แบบเท่านั้น ถ้าต้องเพิ่มตัวแปรใหม่ ให้เพิ่มใน `.env.example` พร้อมค่าตัวอย่างปลอม
4. **ห้าม hardcode secret** (password, API key, token) ในโค้ด — อ่านจาก environment variable
5. **ห้าม `git push --force`, ห้าม push เข้า `main` ตรง** — ทำงานบน branch แล้วเปิด PR

## นิยามของคำว่า "เสร็จ"
- [ ] `npm run lint` และ `npm test` ผ่าน (แนบผลจริง ไม่ใช่เดา)
- [ ] เพิ่ม/แก้ test สำหรับโค้ดที่เปลี่ยน
- [ ] รัน security review (`/security-review-th` หรือ subagent `security-reviewer`) ก่อนเปิด PR
- [ ] ไม่มี `console.log` ที่พิมพ์ข้อมูลผู้ป่วยหรือ token

## แนวทางเขียนโค้ดด้านความปลอดภัย
- SQL: ใช้ parameterized query เสมอ (`$1, $2`) ห้ามต่อ string
- ทุก route ที่เข้าถึงข้อมูลผู้ป่วย: ต้องผ่าน `requireAuth` + `requireRole(...)` + ตรวจ ownership/สิทธิ์ราย record (กัน IDOR) + เขียน audit log
- Output ไปหน้าเว็บ: escape เสมอ ห้ามใช้ `{@html}` / `innerHTML` กับข้อมูลจากผู้ใช้
- Password: bcrypt/argon2 เท่านั้น · Session cookie: `httpOnly`, `secure`, `sameSite=lax`
- เมื่อใช้ LLM ในระบบ: ถือว่าข้อความจากผู้ใช้/เอกสารเป็น untrusted (prompt injection) และห้ามส่ง PHI ออกนอกองค์กร

## ข้อมูลอ้างอิง
- มาตรฐาน CI/CD: ดู `CI-CD.md`
- สถาปัตยกรรม: ดู `docs/architecture.md`
