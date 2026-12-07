# 15:15 CI/CD pipeline + Login 2FA/RBAC

**เวลา:** 45 นาที = สรุปสั้น 10 นาที + **Lab 35 นาที** · **ไฟล์ตัวอย่าง:** [examples/ci/](../examples/ci/) · [examples/auth-2fa-rbac/](../examples/auth-2fa-rbac/)

**อ้างอิงหลักของช่วงนี้**

- 📏 มาตรฐาน CI/CD: [nuttkku/ci-standards](https://github.com/nuttkku/ci-standards) (v2) · `examples/ci` ใช้ `ci.yml`, `dependabot.yml`, `security-scan.sh` จาก template ของมาตรฐานนี้
- 🔐 ระบบ login เต็มรูปแบบ: [nuttkku/MFA-example-coding](https://github.com/nuttkku/MFA-example-coding) · บังคับ TOTP 2FA ทุกบัญชี, Passkey (WebAuthn), RBAC, SSO (Keycloak/LINE/Facebook/OIDC), CSRF และ CI ตามมาตรฐาน

> **รูปแบบ:** ผู้สอนสรุปภาพรวม 10 นาที (ตารางแบ่งหน้าที่ CI/CD + สาธิต MFA-example-coding) แล้วให้ผู้เรียนทำ Lab ทันที

---

## ส่วนที่ 1: CI/CD pipeline (เนื้อหาอ้างอิง)

### แบ่งหน้าที่ให้ชัด

| ที่ไหน | ทำอะไร | เหตุผล |
|---|---|---|
| **GitHub Actions (CI)** | lint, typecheck, test, gitleaks เฉพาะ commit ใหม่ | เร็ว ทุก PR ได้ผลภายในไม่กี่นาที |
| **เครื่อง local / runner ภายใน (Docker)** | Trivy, Semgrep/Snyk Code, ZAP, gitleaks ทั้ง history | สแกนหนัก ใช้เวลานาน และรายงานมีรายละเอียดช่องโหว่ที่ไม่ควรเก็บไว้ในที่สาธารณะ |
| **Dependabot** | แจ้งและเปิด PR อัปเดต library ที่มีช่องโหว่ | อัตโนมัติ ไม่ต้องจำ |
| **CD (deploy workflow)** | build image → staging → **อนุมัติ** → prod → health check → rollback | ทุก deploy ตรวจสอบย้อนหลังได้ |

### ไฟล์ตัวอย่าง

| ไฟล์ | ทำอะไร |
|---|---|
| [ci.yml](../examples/ci/.github/workflows/ci.yml) | ทุก PR: `npm ci` → lint → test → gitleaks |
| [deploy.yml](../examples/ci/.github/workflows/deploy.yml) | merge main → build image (tag = SHA) → staging → รออนุมัติ → prod → health check → rollback |
| [dependabot.yml](../examples/ci/.github/dependabot.yml) | อัปเดต npm + GitHub Actions |
| [scripts/deploy.sh](../examples/ci/scripts/deploy.sh) · [rollback.sh](../examples/ci/scripts/rollback.sh) | deploy แบบจด tag เก่า + health check |
| [scripts/security-scan.sh](../examples/ci/scripts/security-scan.sh) + [.security-scan.conf](../examples/ci/.security-scan.conf) | สแกนหนักบนเครื่องด้วย Docker: gitleaks ทั้ง history, Semgrep/Snyk Code, Trivy, ZAP (จาก ci-standards ห้ามแก้) |

### ตั้งค่าใน GitHub ที่ต้องทำ (เดโมบนหน้าจอ)

1. **Branch protection** ของ `main` (Settings → Rules → Rulesets)
   - Require a pull request, ≥ 1 approval
   - Require status checks: `test` และ `secrets` (ชื่อ job ใน ci.yml)
   - Block force pushes
2. **Environments** (Settings → Environments)
   - `staging`: ไม่ต้องอนุมัติ
   - `production`: **Required reviewers** = หัวหน้าทีม/ผู้รับผิดชอบระบบ, จำกัดให้ deploy ได้จาก `main` เท่านั้น
3. **Secrets** แยกตาม environment: `DEPLOY_SSH_KEY` ของ prod อยู่ใน environment `production` เท่านั้น (ชื่อเดียวกับใน staging แต่คนละค่า) job อื่นมองไม่เห็น
4. **Workflow permissions** ตั้ง default เป็น read-only แล้วให้สิทธิ์เพิ่มเฉพาะ job ที่ต้องใช้

### ความปลอดภัยของ pipeline เอง

- ปัก version ของ action ด้วย commit SHA (กัน action ถูกแก้ไขย้อนหลัง, A08)
- `permissions:` น้อยที่สุดในทุก workflow
- อย่า `echo` secret ใน log, อย่ารัน workflow ที่มี secret กับ PR จาก fork
- `timeout-minutes` ทุก job, `concurrency` กัน deploy ซ้อนกัน

---

## ส่วนที่ 2: Login 2FA + RBAC (เนื้อหาอ้างอิง)

มีตัวอย่าง 2 ระดับ:

| | [examples/auth-2fa-rbac](../examples/auth-2fa-rbac/) | [MFA-example-coding](https://github.com/nuttkku/MFA-example-coding) |
|---|---|---|
| ใช้ทำอะไรในวันนี้ | **ผู้เรียนลงมือทำใน lab** (สแกน QR ด้วยมือถือ, ทดสอบ RBAC) | **ผู้สอนสาธิต** และให้ผู้เรียนนำกลับไปศึกษาต่อ |
| ขนาด | ไฟล์เดียว รันด้วย `npm start` ไม่ต้องมี DB | Express 5 + Svelte 5 + PostgreSQL ผ่าน Docker Compose |
| ฟีเจอร์ | TOTP, backup codes, RBAC + ownership check, audit log | บังคับ 2FA ทุกบัญชี, Passkey, SSO (Keycloak/LINE/Facebook), RBAC, หน้า admin, CSRF, smoke/e2e test, CI ตามมาตรฐาน |

**สาธิต MFA-example-coding (ผู้สอนเตรียมไว้ก่อน)**

```bash
git clone https://github.com/nuttkku/MFA-example-coding.git
cd MFA-example-coding
bash scripts/generate-secrets.sh
docker compose -f docker-compose.yml -f docker-compose.keycloak.yml up -d --build
# เปิด http://localhost:5173  (user@example.com / UserTest123 → ถูกบังคับตั้ง 2FA ทันที)
```

ชี้ให้ดู 3 จุด: (1) บัญชีใหม่ถูกบังคับตั้ง 2FA ก่อนเข้าระบบได้ (2) login ผ่าน SSO แล้วก็ยังต้องผ่าน 2FA (3) Passkey ใช้ได้ทั้งแบบไม่ใช้รหัสผ่านและเป็น 2FA

ตัวอย่างไฟล์เดียวสำหรับ lab: [examples/auth-2fa-rbac/](../examples/auth-2fa-rbac/)

```bash
cd examples/auth-2fa-rbac
npm install
npm start
```

### 2FA ด้วย TOTP (แอป Authenticator)

```mermaid
sequenceDiagram
  participant U as ผู้ใช้
  participant S as Server
  U->>S: username + password
  S->>S: bcrypt.compare()
  S-->>U: ผ่านขั้นแรก (session = "รอ 2FA")
  U->>S: รหัส 6 หลักจาก Authenticator
  S->>S: ตรวจ TOTP (secret ของผู้ใช้ + เวลา)
  S-->>U: login สำเร็จ (session ใหม่)
```

| ประเด็น | ทำอย่างไร |
|---|---|
| เก็บ password | bcrypt/argon2 เท่านั้น |
| เก็บ TOTP secret | เข้ารหัสก่อนเก็บลง DB (key อยู่ใน secret manager) |
| ระหว่างรอ 2FA | session ยังเข้าหน้าอื่นไม่ได้ |
| หลัง login สำเร็จ | สร้าง session ใหม่ (กัน session fixation) |
| ลองรหัสผิด | rate limit + ล็อกชั่วคราว ทั้งขั้น password และขั้น TOTP |
| ทำมือถือหาย | backup codes ใช้ครั้งเดียว เก็บเป็น hash |
| cookie | `HttpOnly`, `Secure`, `SameSite=Lax`, หมดอายุเมื่อไม่ใช้งาน |

> ระบบใน รพ. ที่มีอยู่แล้วอาจใช้ SSO ขององค์กร (Microsoft Entra ID, Google Workspace, Keycloak) ซึ่งเปิด MFA ได้จากที่เดียว ดีกว่าทำ 2FA เองทุกระบบ

### RBAC: Role-Based Access Control

```js
// แบบย่อจาก examples/auth-2fa-rbac/server.js
app.get('/patients/:hn',
  requireAuth,                          // login ครบทั้งรหัสผ่านและ 2FA
  requirePermission('patients:read'),   // role นี้มีสิทธิ์อ่านเวชระเบียนไหม
  (req, res) => {
    const p = patients.get(req.params.hn);
    if (!p || !canAccessPatient(req.session.user, p)) {   // ← ดูแลผู้ป่วยรายนี้จริงไหม (กัน IDOR)
      audit(req, 'patient-read', req.params.hn, 'denied');
      return res.status(404).json({ error: 'not found' });
    }
    audit(req, 'patient-read', p.hn, 'ok');
    res.json(p);
  });
```

**RBAC อย่างเดียวไม่พอ** หมอทุกคนมี role `doctor` แต่ไม่ควรเปิดดูเวชระเบียนผู้ป่วยทุกคนในโรงพยาบาลได้ ต้องมี **ownership/relationship check** ด้วย (ผู้ป่วยในความดูแล, แผนกเดียวกัน) และกรณีฉุกเฉินใช้ "break-glass" ที่บันทึกเหตุผลและแจ้งเตือน

### Audit log

- บันทึก: ใคร, ทำอะไร, กับผู้ป่วยรายไหน (ID), เมื่อไร, จาก IP ไหน, ผลลัพธ์ (อนุญาต/ปฏิเสธ)
- **ไม่บันทึกเนื้อหาเวชระเบียน** ลงใน log
- log แก้ไขไม่ได้ (append-only, ส่งไปเก็บอีกที่) และมีคนดู/แจ้งเตือน (A09)
- audit trail การเข้าถึง แก้ไข และลบข้อมูล, การควบคุมการเข้าถึงแบบ least privilege และการทบทวนสิทธิ์ผู้ใช้ เป็นมาตรการขั้นต่ำตามประกาศ คกก.คุ้มครองข้อมูลส่วนบุคคล เรื่อง มาตรการรักษาความมั่นคงปลอดภัยฯ พ.ศ. 2565 ข้อ 4(6) ดู [references](references.md#2-กฎหมาย)

---

## Lab 15:15 (35 นาที)

ทำเป็นคู่ **ข้อหลัก** ให้ครบก่อน ข้อ ★ ทำเมื่อเหลือเวลา

### ส่วน C: CI/CD บน GitHub (20 นาที)

ทำตาม [labs/ci-practice/README.md](../labs/ci-practice/README.md) ใช้บัญชี GitHub ส่วนตัว

| ข้อ | ทำอะไร | ผลที่ควรเห็น |
|---|---|---|
| C1 | คัดลอก `labs/ci-practice` ไปสร้าง repo ของตัวเองแล้ว push | CI (`test`, `secrets`) เขียวใน Actions |
| C2 | ตั้ง Ruleset บน `main` แล้วเปิด PR ที่ทำให้ test พัง | PR ถูกบล็อก merge ไม่ได้ |
| C3 | commit secret ปลอม | job `secrets` (gitleaks) แดง → ถกเรื่อง rotate |
| ★ C4 | สร้าง environment `production` + Required reviewers | deploy หยุดรอคนกดอนุมัติ |

> repo ฝึกต้องเป็น **public** เพราะบัญชี GitHub ฟรีใช้ Ruleset และ Required reviewers กับ repo private ไม่ได้ (Ruleset บน private ต้องใช้ Pro/Team ขึ้นไป ส่วน Required reviewers บน private ต้องใช้ Enterprise ดู [GitHub docs](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)) งานจริงให้เก็บเป็น private ในโค้ดฝึกไม่มีข้อมูลจริงใดๆ

### ส่วน D: 2FA + RBAC (15 นาที)

ผู้ใช้ทดสอบ `admin1`, `doctor1`, `doctor2`, `nurse1` รหัส `Demo-Passw0rd!` (ปิดแอป lab ช่วงเช้าก่อน เพราะใช้ port 3000 เหมือนกัน) คำสั่ง curl ครบอยู่ใน [README ของตัวอย่าง](../examples/auth-2fa-rbac/README.md)

| ข้อ | ทำอะไร | ผลที่ควรเห็น |
|---|---|---|
| D1 | `cd examples/auth-2fa-rbac && npm install && npm start` แล้ว login `nurse1` ด้วยรหัสผ่าน → เรียก `/me` | 401 ยังไม่ผ่าน 2FA |
| D2 | `/2fa/setup` → เปิด `qrDataUrl` ในเบราว์เซอร์ → **สแกนด้วยแอป Authenticator บนมือถือ** → `/2fa/enable` → `/login/totp` | login สำเร็จ ได้ backup codes |
| D3 | `nurse1` เรียก `/admin/audit` และ `/patients/TEST-0002` (ต่าง ward) | 403 และ 404 |
| ★ D4 | รันใหม่ด้วย `DEMO_INSECURE=1 npm start` เรียก `/insecure/patients/TEST-0002` | เห็นข้อมูล = IDOR แบบเดียวกับ lab ช่วงเช้า |
| ★ D5 | ใน `~/workshop/vuln-app` สั่ง Claude: "แก้ IDOR ใน /api/patients/:id ให้ตรวจสิทธิ์แบบ canAccessPatient ใน examples/auth-2fa-rbac เขียน security test ก่อน แล้วค่อยแก้" | test ใหม่ผ่าน และ nurse ดูผู้ป่วยต่าง ward ไม่ได้ |

## โน้ตผู้สอน

- เตรียม MFA-example-coding ให้รันอยู่ก่อนเริ่มช่วง (build ครั้งแรกใช้เวลาหลายนาที)
- ช่วงนี้แน่นที่สุดของวัน ถ้าช้ากว่าแผน ให้ทุกคู่ทำ C1–C3 และ D1–D3 ก่อน ข้อ ★ ให้ทำต่อที่บ้าน
- Actions รันแต่ละรอบใช้เวลา 1–2 นาที ระหว่างรอให้ทำส่วน D ไปพร้อมกัน
- โยงกลับไปที่ IDOR ใน workshop ช่วงเช้า: "นี่คือวิธีแก้ที่ถูกต้อง"

---

[← 14:00 Guardrails](05-guardrails.md) · [📚 สารบัญ](../README.md) · [16:00 Q&A + สรุป →](07-qa-wrapup.md)
