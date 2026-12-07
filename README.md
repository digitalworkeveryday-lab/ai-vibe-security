# 🛡️ AI Cyber Security + 🤖 AI Vibe Coding

> **Workshop 1 วัน** · สำนักงานสาธารณสุขจังหวัดขอนแก่น (สสจ.ขอนแก่น) และหน่วยบริการในจังหวัด
>
> ลงมือใช้ AI **หาและแก้ช่องโหว่** และ **เขียนโค้ดด้วย AI ให้ปลอดภัย** พอที่จะขึ้นระบบจริงของหน่วยบริการสุขภาพได้

🔐 **ช่วงเช้า: พื้นฐาน** ทุกคนเข้าได้ &nbsp;·&nbsp; 🚀 **ช่วงบ่าย: Advance** สำหรับคนที่ใช้ Claude Code มาแล้ว (ยังไม่พร้อมเข้าเฉพาะช่วงเช้าได้)

🧑‍💻 **workshop เป็นหลัก:** ทุกช่วงบรรยายสั้นแล้วลงมือทำทันที ทำงานเป็นคู่ คู่ละ 1 เครื่อง

---

## 🔗 ลิงก์สำคัญ

| | ลิงก์ |
|---|---|
| 🎞️ สไลด์ประกอบการสอน (47 หน้า) | [เปิดสไลด์](https://claude.ai/artifact/5QgdKRVwTEW2Wxxtj7tnL8) |
| ✅ เตรียมเครื่องก่อนวันอบรม | [docs/00-prep.md](docs/00-prep.md) |
| 📏 มาตรฐาน CI/CD + security scan | [nuttkku/ci-standards](https://github.com/nuttkku/ci-standards) |
| 🔐 ตัวอย่างระบบ Login บังคับ 2FA เต็มรูปแบบ | [nuttkku/MFA-example-coding](https://github.com/nuttkku/MFA-example-coding) |

---

## 🎯 จบวันนี้แล้วทำอะไรได้

- 🔎 สแกนเว็บแอปด้วย **Snyk, OWASP ZAP, Trivy, Semgrep** และอ่านผลจาก **Nessus** เป็น
- 🤖 ให้ AI ช่วย **คัดกรองผลสแกน แก้ช่องโหว่ทีละจุด พร้อม test** แล้วสแกนซ้ำยืนยัน
- 🧠 รู้ทัน **prompt injection** และกติกาใช้ AI กับข้อมูลสุขภาพตาม **PDPA**
- 🚧 ใส่ **guardrail** ให้ Claude Code ด้วย permissions + hooks เขียน hook / skill / subagent ของตัวเองได้
- 🚀 ตั้ง **CI/CD** ที่บังคับ test, จับ secret, รอคนอนุมัติก่อนขึ้น production และ **rollback** ได้
- 🔑 เข้าใจ **2FA (TOTP / Passkey), RBAC และ audit log** ที่กันการแอบดูเวชระเบียน (IDOR)

---

## 🗓️ กำหนดการ

| เวลา | หัวข้อ | ลงมือทำ |
|---|---|---|
| **🔐 ช่วงเช้า** | **AI Cyber Security (พื้นฐาน)** | |
| 09:00–09:30 | 🏥 เปิดอบรม + ภัยไซเบอร์ที่เจอจริงในหน่วยบริการสุขภาพ | ตรวจความพร้อมเครื่อง |
| 09:30–10:30 | 📚 OWASP Top 10 · prompt injection · PHI/PDPA กับ AI · password/secret | 🧪 ลอง prompt injection 10 นาที |
| 10:30–10:45 | ☕ พัก | |
| 10:45–12:00 | 🔎 **Workshop:** สแกนช่องโหว่ แล้วให้ AI อ่านผลและแก้ | 🧪 75 นาที |
| 12:00–13:00 | 🍚 พักกลางวัน | |
| **🚀 ช่วงบ่าย** | **AI Vibe Coding (Advance)** | |
| 13:00–14:00 | 🤖 Claude Code: Skills · Hooks · Subagents · MCP · Memory | 🧪 Lab 45 นาที |
| 14:00–15:00 | 🚧 Guardrails: แยก dev/prod · security review · test ก่อน deploy · rollback | 🧪 Lab 45 นาที |
| 15:00–15:15 | ☕ พัก | |
| 15:15–16:00 | ⚙️ CI/CD pipeline + 🔑 Login 2FA/RBAC | 🧪 Lab 35 นาที |
| 16:00–16:30 | 💬 Q&A + แชร์ประสบการณ์ | |

---

## 📚 เนื้อหาแต่ละช่วง

### 🏥 09:00 · ภัยไซเบอร์ที่เจอจริง

ทำไมหน่วยบริการสุขภาพตกเป็นเป้า · เหตุ ransomware และข้อมูลผู้ป่วยรั่ว · AI อยู่ทั้งฝั่งผู้โจมตีและฝั่งเรา

📄 [docs/01-threats-hospital.md](docs/01-threats-hospital.md)

### 📚 09:30 · AI Cyber Security พื้นฐาน

- 🔟 OWASP Top 10:2025 และ OWASP Top 10 for LLM พร้อมตัวอย่างในระบบสาธารณสุข
- 💉 Prompt injection แบบ direct / indirect และวิธีป้องกันหลายชั้น
- ⚖️ PHI / PDPA กับ AI: ข้อมูลสุขภาพเป็นข้อมูลอ่อนไหว, กติกาทำได้ / ห้ามทำ
- 🗝️ เก็บ password / secret ให้ถูกวิธี, gitleaks, หลุดแล้วต้อง rotate

📄 [docs/02-ai-security-basics.md](docs/02-ai-security-basics.md) · 🧪 [labs/prompt-injection](labs/prompt-injection/)

### 🔎 10:45 · Workshop สแกนช่องโหว่ + ให้ AI อ่านผลและแก้

สแกนแอปจำลอง "ระบบค้นหาผู้ป่วย" ที่มีช่องโหว่โดยเจตนา

```
รันแอป → Snyk (SCA + SAST) → OWASP ZAP (DAST) → ดูเดโม Nessus → AI สรุปและจัดลำดับ → แก้ทีละจุด + test → สแกนซ้ำ
```

📄 [docs/03-workshop-scanning.md](docs/03-workshop-scanning.md) · 🧪 [labs/vuln-app](labs/vuln-app/) · 💬 [prompt ที่ใช้ได้จริง](labs/vuln-app/PROMPTS.md)

### 🤖 13:00 · Advanced Claude Code

| กลไก | คืออะไร |
|---|---|
| 🧠 Memory | `CLAUDE.md` กติกาที่ AI รู้ทุก session |
| 🧰 Skills | ชุดขั้นตอนที่ AI หยิบใช้เมื่อถึงเวลา |
| 🪝 Hooks | สคริปต์ที่ **ระบบบังคับ** AI ข้ามไม่ได้ |
| 👥 Subagents | AI ตัวย่อย สิทธิ์จำกัด เช่น reviewer อ่านอย่างเดียว |
| 🔌 MCP | ต่อ AI กับระบบภายนอก (ต้องระวังเป็นพิเศษ) |

🧪 **Lab:** ทดสอบ guardrail 6 กรณี · เขียน hook กันเลขบัตรประชาชนเข้า prompt · สร้าง skill `/scan-th` · ใช้ subagent หาสิ่งที่ scanner ไม่เจอ

📄 [docs/04-claude-code-advanced.md](docs/04-claude-code-advanced.md) · 🧪 [labs/claude-code-lab](labs/claude-code-lab/) · 📦 [examples/claude-code](examples/claude-code/)

### 🚧 14:00 · Guardrails: ให้ AI ทำงานกับ server จริงอย่างปลอดภัย

> **AI ทำงานที่ dev · คนอนุมัติ · pipeline เป็นคน deploy** · AI ไม่มี credential ของ production

🧪 **Lab:** ให้ AI แก้ช่องโหว่แบบมี plan + test + reviewer · จำลอง deploy แล้ว **rollback อัตโนมัติ** เมื่อ health check ไม่ผ่าน

📄 [docs/05-guardrails.md](docs/05-guardrails.md) · 🧪 [labs/deploy-rollback](labs/deploy-rollback/)

### ⚙️ 15:15 · CI/CD pipeline + 🔑 Login 2FA/RBAC

- ⚙️ แบ่งหน้าที่ตาม [ci-standards v2](https://github.com/nuttkku/ci-standards): Actions = lint/test/gitleaks · สแกนหนักบนเครื่องด้วย `security-scan.sh` · Dependabot · deploy มี approval
- 🔑 2FA (TOTP / Passkey), RBAC + ownership check, audit log สาธิตด้วย [MFA-example-coding](https://github.com/nuttkku/MFA-example-coding)

🧪 **Lab:** push repo ของตัวเอง → Ruleset บล็อก PR ที่ test พัง → gitleaks จับ secret → รอคนอนุมัติ deploy · สแกน QR ด้วยมือถือ แล้วทดสอบว่า RBAC กันได้จริง

📄 [docs/06-cicd-2fa-rbac.md](docs/06-cicd-2fa-rbac.md) · 🧪 [labs/ci-practice](labs/ci-practice/) · 📦 [examples/ci](examples/ci/) · 📦 [examples/auth-2fa-rbac](examples/auth-2fa-rbac/)

### 💬 16:00 · Q&A + แชร์ประสบการณ์

สรุปทั้งวัน · 6 อย่างที่ควรเริ่มทำพรุ่งนี้ · คำถามที่พบบ่อย

📄 [docs/07-qa-wrapup.md](docs/07-qa-wrapup.md)

---

## ⚡ เริ่มต้นเร็ว

```bash
git clone https://github.com/nuttkku/ai-vibe-security.git
cd ai-vibe-security/labs/vuln-app
npm install
npm test
npm start          # เปิด http://127.0.0.1:3000 ต้องเห็นแบนเนอร์ "LAB ONLY"
```

ต้องมี 🟢 Node.js 22.5+ · 🐳 Docker Desktop · 🔧 Git (Windows ใช้ Git Bash) · 🔑 บัญชี Snyk และ GitHub · 🤖 Claude Code · 📱 แอป Authenticator บนมือถือ
รายละเอียดทั้งหมดอยู่ใน [docs/00-prep.md](docs/00-prep.md)

---

## 📁 โครงสร้าง repo

```
📂 docs/                   เนื้อหาแต่ละช่วง 00–07 (มีโน้ตผู้สอนท้ายไฟล์) + references.md แหล่งอ้างอิงและเครดิต
📂 labs/
   ├── vuln-app/           🐞 แอปค้นหาผู้ป่วยจำลอง มีช่องโหว่โดยเจตนา (workshop สแกน + lab บ่าย)
   ├── prompt-injection/   💉 ลอง indirect prompt injection แบบปลอดภัย
   ├── claude-code-lab/    🤖 lab 13:00 guardrail + เขียน hook / skill เอง
   ├── deploy-rollback/    🔁 lab 14:00 จำลอง deploy + rollback อัตโนมัติ
   └── ci-practice/        ⚙️ lab 15:15 โปรเจกต์ตั้งต้นฝึก GitHub Actions
📂 examples/
   ├── claude-code/        🧰 CLAUDE.md, settings.json (permissions + hooks), skills, subagents, .mcp.json
   ├── ci/                 📏 CI, deploy staging → prod + rollback, security-scan.sh (ci-standards v2)
   └── auth-2fa-rbac/      🔑 login + TOTP 2FA + RBAC + audit log ไฟล์เดียว รันได้ทันที
```

---

## ⚠️ กติกาของ workshop

- 🚫 **ห้ามใช้ข้อมูลผู้ป่วยจริง** ทุกอย่างใน repo นี้เป็นข้อมูลสมมติ
- 🐞 `labs/vuln-app` มีช่องโหว่โดยเจตนา รันที่ `127.0.0.1` เท่านั้น **ห้าม deploy ขึ้น server**
- 🎯 สแกนเฉพาะแอป lab ห้ามสแกนระบบจริงของหน่วยงานโดยไม่มีหนังสืออนุญาต
- 🗝️ secret ใน `labs/` เป็นค่าปลอมทั้งหมด ห้ามใส่ secret จริงลงใน repo ใด ๆ
- 📄 รายงานสแกนมีรายละเอียดช่องโหว่ ห้าม commit และห้ามวางลง AI ที่หน่วยงานไม่ได้อนุมัติ

---

## 📜 License

เนื้อหาเอกสาร [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · โค้ด MIT · รายละเอียดใน [LICENSE](LICENSE) นำไปใช้อบรมในหน่วยงานได้ โดยให้เครดิตและแชร์ต่อด้วย license เดียวกัน

---

## 📖 ศึกษาต่อ

📚 **แหล่งอ้างอิงและเครดิตทั้งหมด** (ข่าว, กฎหมาย, มาตรฐาน, แนวคิด, เครื่องมือ, library): [docs/references.md](docs/references.md)

- 🔟 [OWASP Top 10:2025](https://owasp.org/Top10/) · 🤖 [OWASP Top 10 for LLM](https://genai.owasp.org/) · 📋 [OWASP Cheat Sheets](https://cheatsheetseries.owasp.org/)
- 🤖 [Claude Code docs](https://code.claude.com/docs)
- ⚖️ [สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.)](https://www.pdpc.or.th/) · 🚨 [ThaiCERT](https://www.thaicert.or.th/)
- 📏 [ci-standards](https://github.com/nuttkku/ci-standards) · 🔐 [MFA-example-coding](https://github.com/nuttkku/MFA-example-coding)
