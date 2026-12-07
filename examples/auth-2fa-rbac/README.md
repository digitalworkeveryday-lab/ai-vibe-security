# ตัวอย่าง Login + 2FA (TOTP) + RBAC + Audit log

ตัวอย่างประกอบช่วง **CI/CD pipeline + Login 2FA/RBAC** — Node.js + Express รันได้ในไฟล์เดียว ([server.js](server.js))
⚠️ ข้อมูลทั้งหมดเป็นข้อมูลสังเคราะห์ เก็บในหน่วยความจำ ใช้เพื่อการเรียนรู้เท่านั้น

## วิธีรัน

```bash
cd examples/auth-2fa-rbac
npm install
npm test          # smoke test 28 กรณี (เปิด/ปิด server ให้เอง)
npm start         # http://localhost:3000
```
ต้องใช้ Node.js 22+ · ผู้ใช้ทดสอบ: `admin1`, `doctor1`, `doctor2`, `nurse1` รหัส `Demo-Passw0rd!`

ตั้งค่า secret (ถ้าไม่ตั้ง จะสุ่มให้ตอน dev และ **ไม่ยอมรัน** ถ้า `NODE_ENV=production`):
```bash
export SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
export TOTP_ENC_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
```

## ลองด้วย curl

```bash
J=cookies.txt
# 1) ขั้นรหัสผ่าน — ยังไม่ใช่การ login สมบูรณ์
curl -c $J -b $J -H 'content-type: application/json' \
  -d '{"username":"nurse1","password":"Demo-Passw0rd!"}' localhost:3000/login
curl -b $J localhost:3000/me                       # → 401 ต้องยืนยัน 2FA

# 2) ลงทะเบียน 2FA: ได้ otpauth:// + QR (เปิด qrDataUrl ในเบราว์เซอร์แล้วสแกนด้วยแอป Authenticator)
curl -c $J -b $J localhost:3000/2fa/setup
curl -c $J -b $J -H 'content-type: application/json' -d '{"code":"123456"}' localhost:3000/2fa/enable
#    → ได้ backupCodes 8 ชุด (แสดงครั้งเดียว)

# 3) ขั้น 2FA
curl -c $J -b $J -H 'content-type: application/json' -d '{"code":"<รหัสจากแอป>"}' localhost:3000/login/totp

# 4) ทดสอบสิทธิ์
curl -b $J localhost:3000/patients/TEST-0001       # 200 (ward เดียวกัน)
curl -b $J localhost:3000/patients/TEST-0002       # 404 (ต่าง ward — กัน IDOR)
curl -b $J localhost:3000/admin/audit              # 403 (nurse ไม่ใช่ admin)
```

สาธิต IDOR: รันด้วย `DEMO_INSECURE=1 npm start` แล้วเรียก `/insecure/patients/TEST-0002` — login แล้วเปลี่ยน HN ดูได้ทุกคน เทียบกับ `/patients/:hn`

## Endpoint

| Method | Path | สิทธิ์ |
|---|---|---|
| POST | `/login` | สาธารณะ (rate limited) — ขั้นรหัสผ่าน |
| GET | `/2fa/setup` · POST `/2fa/enable` | ผ่านขั้นรหัสผ่านแล้ว |
| POST | `/login/totp` | ผ่านขั้นรหัสผ่านแล้ว — รับ `code` หรือ `backupCode` |
| GET | `/me` · POST `/logout` | login ครบ |
| GET | `/patients`, `/patients/:hn` | permission `patients:read` + ตรวจราย record |
| GET | `/admin/audit`, `/admin/users` | role `admin` |

## มาตรการความปลอดภัยในโค้ด (ไล่ทีละจุด)

| # | มาตรการ | อยู่ตรงไหน | ป้องกันอะไร (OWASP 2025) |
|---|---|---|---|
| 1 | **bcrypt** cost 12 เก็บรหัสผ่าน | `passwordHash` | รหัสรั่วแล้วถอดไม่ได้ง่าย (A04) |
| 2 | ข้อความ error เดียวกันทั้งกรณีไม่มี user และรหัสผิด (401) + compare แม้ไม่มี user · ยกเว้นบัญชีที่ถูกล็อกตอบ 423 (ดู Account lockout ด้านล่าง) | `POST /login` | เดาชื่อผู้ใช้ (user enumeration) (A07) |
| 3 | **Rate limit** 10 ครั้ง/15 นาที/IP | `loginLimiter` | brute force, credential stuffing (A07) |
| 4 | **Account lockout** รหัสผ่านผิด 5 ครั้ง หรือ TOTP ผิด 5 ครั้ง → ล็อก 15 นาที ตอบ 423 | `failedLogins` / `failedTotp` / `lockedUntil` | เดารหัสผ่านเจาะจงบัญชี (A07) |
| 5 | **2FA (TOTP)** แยก 2 ขั้น — ผ่านรหัสผ่านอย่างเดียวได้แค่ `pendingUser` | `requireAuth` ตรวจ `session.mfa` | รหัสผ่านรั่ว/phishing (A07) |
| 6 | ยืนยันรหัสแรกก่อนบันทึก secret | `/2fa/enable` | ผู้ใช้ตั้งแอปผิดแล้วล็อกตัวเอง |
| 7 | กัน **replay** รหัส TOTP เดิม | `lastTotpCode` | ดักรหัสแล้วใช้ซ้ำ |
| 7.1 | TOTP ผิด 5 ครั้ง → ทิ้งสถานะขั้นรหัสผ่าน + ล็อก 15 นาที · rate limit ขั้นลงทะเบียน 2FA · enable ซ้ำได้ 409 | `failedTotp`, `mfaLimiter`, `/2fa/enable` | เดารหัส 6 หลัก, เขียนทับ 2FA ที่ตั้งแล้ว (A07) |
| 8 | **Session**: `httpOnly`, `secure`, `sameSite=lax`, หมดอายุ 30 นาที, `regenerate()` หลัง login | `session({...})` | ขโมย cookie ผ่าน XSS, CSRF, session fixation (A07) |
| 9 | **RBAC**: role → permission map | `PERMISSIONS`, `requireRole`, `requirePermission` | เข้าถึงฟังก์ชันเกินสิทธิ์ (A01) |
| 10 | **Ownership check** ราย record + ตอบ 404 แทน 403 | `canAccessPatient` | **IDOR** เปลี่ยน HN แล้วดูของคนอื่น (A01) |
| 11 | แยกหน้าที่: admin ไม่เห็นข้อมูลผู้ป่วย | `PERMISSIONS.admin` | least privilege / PDPA |
| 12 | **Audit log** ใคร-ทำอะไร-record ไหน-ผลอะไร (ไม่ log PHI/รหัส) | `audit()` | ตรวจสอบย้อนหลัง, PDPA (A09) |
| 13 | ส่งเฉพาะฟิลด์ที่จำเป็นในรายการ | `GET /patients` | data minimization |
| 14 | Security headers + `Cache-Control: no-store` + ปิด `x-powered-by` | middleware | clickjacking, MIME sniffing, ข้อมูลค้าง cache (A02) |
| 15 | Error handler ไม่ส่ง stack trace | ท้ายไฟล์ | ข้อมูลภายในรั่ว (A10) |
| 16 | Secret จาก env, production ไม่ตั้ง = ไม่รัน · `TOTP_ENC_KEY` ต้องเป็น hex 64 ตัว · `DEMO_INSECURE=1` บน production = ไม่รัน | `requireSecret` และส่วนต้นไฟล์ | hardcoded secret, กุญแจอ่อน, เปิดโหมดสาธิตบน prod (A02/A04) |

## เรื่องที่ต้องรู้เพิ่มเมื่อทำระบบจริง

**การเก็บ TOTP secret** — secret นี้คือ "กุญแจ" ของ 2FA ถ้า DB รั่วแล้ว secret เป็น plaintext ผู้โจมตีสร้างรหัสได้ทันที
- ตัวอย่างนี้เข้ารหัสด้วย **AES-256-GCM** ก่อนเก็บ (`encrypt()`/`decrypt()`) โดยกุญแจอยู่ใน env `TOTP_ENC_KEY` แยกจาก DB
- ระบบจริง: เก็บกุญแจใน KMS / HashiCorp Vault / HSM, รองรับการหมุนกุญแจ (เก็บ key id คู่กับ ciphertext)
- ห้าม log secret หรือ otpauth URL และแสดง QR ครั้งเดียวตอนลงทะเบียน

**Backup codes** — สำหรับกรณีมือถือหาย
- สุ่มด้วย `crypto.randomBytes` 8 ชุด แสดงครั้งเดียว เก็บเป็น **bcrypt hash** และใช้ได้ครั้งเดียว (ลบทิ้งเมื่อใช้)
- ควรมีปุ่ม "สร้างชุดใหม่" (ยกเลิกชุดเก่า) และแจ้งเตือนเมื่อเหลือน้อย
- การ reset 2FA โดย helpdesk ต้องยืนยันตัวตนจริง (เช่น แสดงบัตรพนักงาน) และบันทึก audit — นี่คือช่องที่ social engineering ชอบใช้

**Account lockout** — ระวัง DoS: ผู้ไม่หวังดีพิมพ์ผิดรัว ๆ ให้บัญชีหมอถูกล็อกได้
- ตัวอย่างนี้ตอบ `423` เมื่อบัญชีถูกล็อก ผู้ใช้จริงจะรู้ว่าต้องรอ แต่ก็บอกผู้โจมตีว่าบัญชีนี้มีอยู่ (user enumeration) ถ้าต้องการปิดช่องนี้ ให้ตอบ `401` ข้อความเดิม แล้วแจ้งเจ้าของบัญชีทางช่องทางอื่นแทน (ต้องแก้ `smoke-test.js` ให้คาด 401 ด้วย)
- ใช้คู่กับ rate limit ต่อ IP, ล็อกแบบชั่วคราวและเพิ่มเวลาแบบทวีคูณ, แจ้งเตือนเจ้าของบัญชี
- ตัวนับต้องเก็บใน DB/Redis (ตัวอย่างนี้อยู่ในหน่วยความจำ รีสตาร์ตแล้วหาย และไม่แชร์ข้าม instance)

**อื่น ๆ**
- session store ต้องเป็น Redis/Postgres (MemoryStore ของ express-session ไม่เหมาะกับ production)
- endpoint ที่เปลี่ยนข้อมูลควรมี CSRF token เพิ่มถ้าใช้ form/cookie ข้ามโดเมน
- พิจารณา SSO ขององค์กร (OIDC/SAML, Google Workspace, Microsoft Entra) แทนการเก็บรหัสผ่านเอง — 2FA และ lockout จะได้จากผู้ให้บริการ
- `otplib` v12 ที่ใช้ในตัวอย่างมีคำเตือน deprecated (แนะนำให้ย้ายไป v13 ซึ่ง API เปลี่ยน) — ระบบใหม่ให้ใช้เวอร์ชันล่าสุด
