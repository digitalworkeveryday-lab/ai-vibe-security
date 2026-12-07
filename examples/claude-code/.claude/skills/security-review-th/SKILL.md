---
name: security-review-th
description: ตรวจความปลอดภัยของโค้ดที่เปลี่ยน (หรือทั้ง repo) ก่อนเปิด PR / ก่อน deploy สำหรับระบบโรงพยาบาล — รันเครื่องมือสแกน, ไล่ OWASP Top 10:2025, ตรวจ PHI/PDPA แล้วสรุปเป็นตาราง ใช้เมื่อผู้ใช้พูดว่า "ตรวจความปลอดภัย", "security review", "รีวิวก่อน PR", "เช็กช่องโหว่"
---

# Security Review (ภาษาไทย) — ระบบโรงพยาบาล

## ขั้นที่ 1 — กำหนดขอบเขต
- ค่าเริ่มต้น: เฉพาะสิ่งที่เปลี่ยน → `git diff --merge-base origin/main` และ `git status`
- ถ้าผู้ใช้สั่ง "ทั้ง repo" ค่อยตรวจทั้งหมด
- จดว่าไฟล์ไหนแตะ: auth, route ข้อมูลผู้ป่วย, SQL, upload, การเรียก LLM, config

## ขั้นที่ 2 — รันเครื่องมือ (ถ้ามี — ไม่มีให้ข้ามและบอกผู้ใช้)
| เครื่องมือ | คำสั่ง | ตรวจอะไร |
|---|---|---|
| gitleaks | `gitleaks detect --no-banner -v` | secret ใน repo/commit |
| Semgrep | `semgrep scan --config auto --error` | SAST |
| Snyk | `snyk code test` / `snyk test` | SAST + dependency |
| Trivy | `trivy image <image>` | ช่องโหว่ใน container image |
| npm | `npm audit --omit=dev` | dependency (เฉพาะดูเร็ว ๆ บนเครื่อง) |

ถ้า repo มี `scripts/security-scan.sh` (มาตรฐาน ci-standards) ให้ใช้ `bash scripts/security-scan.sh` แทน
**ห้าม commit โฟลเดอร์รายงาน (`security-reports/`) และห้ามวางรายงานในที่สาธารณะ**

## ขั้นที่ 3 — ไล่ OWASP Top 10:2025 ด้วยตา
| # | หมวด | จุดที่ต้องดูในโค้ด |
|---|---|---|
| A01 | Broken Access Control | ทุก route มี `requireAuth` + `requireRole` ไหม, ตรวจ ownership ราย record (IDOR: `/patients/:id`), SSRF |
| A02 | Security Misconfiguration | debug mode, CORS `*`, header ความปลอดภัย, default password, stack trace ใน response |
| A03 | Software Supply Chain Failures | dependency ใหม่น่าเชื่อถือไหม, lockfile, ชื่อแพ็กเกจสะกดผิด (typosquat/slopsquat จาก AI) |
| A04 | Cryptographic Failures | password ต้อง bcrypt/argon2, ห้าม MD5/SHA1, TLS, เก็บ secret ใน env |
| A05 | Injection | SQL ต่อ string, command injection (`exec`), XSS (`innerHTML`, `{@html}`), prompt injection |
| A06 | Insecure Design | rate limit, business logic, ขั้นตอนอนุมัติ |
| A07 | Authentication Failures | 2FA, lockout, session fixation, cookie flags |
| A08 | Software or Data Integrity Failures | deserialization, CI/CD ใช้ action ที่ปัก SHA, ตรวจ signature |
| A09 | Security Logging and Alerting Failures | มี audit log การเข้าถึงข้อมูลผู้ป่วยไหม, log ไม่มี PHI/token |
| A10 | Mishandling of Exceptional Conditions | error handling fail-open, catch แล้วเงียบ, ส่ง error ภายในออกไป |

## ขั้นที่ 4 — PHI / PDPA
- [ ] ไม่มีข้อมูลผู้ป่วยจริงใน test, fixture, seed, log, comment
- [ ] log ไม่พิมพ์ HN / เลขบัตร / ชื่อ / ผลตรวจ / token / password
- [ ] การเรียก LLM ภายนอก: ไม่ส่ง PHI หรือมีการ de-identify ก่อน + มีข้อตกลงกับผู้ให้บริการ
- [ ] ข้อมูลอ่อนไหวเข้ารหัสขณะเก็บ (at rest) และขณะส่ง (TLS)
- [ ] มี audit log ว่าใครเปิดดูข้อมูลผู้ป่วยรายใด เมื่อไร
- [ ] เก็บข้อมูลเท่าที่จำเป็น (data minimization)

## ขั้นที่ 5 — รายงาน
ตอบเป็นตารางนี้ เรียงจากร้ายแรงสุด และ **ยืนยันทุก finding จากโค้ดจริง** (ระบุไฟล์:บรรทัด) ห้ามเดา

| ระดับ | หมวด | ไฟล์:บรรทัด | ปัญหา | วิธีแก้ |
|---|---|---|---|---|
| 🔴 Critical / 🟠 High / 🟡 Medium / 🔵 Low | A01… / PHI | `src/x.js:42` | … | … |

ปิดท้ายด้วย: เครื่องมือที่รันได้/รันไม่ได้, สิ่งที่ไม่ได้ตรวจ, และคำแนะนำว่า "พร้อมเปิด PR หรือยัง"
**ห้ามแก้โค้ดเองในขั้นนี้** — เสนอวิธีแก้ แล้วรอผู้ใช้สั่ง
