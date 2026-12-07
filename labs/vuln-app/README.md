# Lab: ระบบค้นหาผู้ป่วย (Vulnerable by design)

> ⚠️ **LAB ONLY — มีช่องโหว่โดยเจตนา ห้าม deploy**
> รันบนเครื่องตัวเองเท่านั้น (ผูกกับ `127.0.0.1`) ข้อมูลผู้ป่วยทั้งหมดเป็นข้อมูลสมมติ
> ห้ามนำเครื่องมือสแกนไปยิงระบบจริงของโรงพยาบาลโดยไม่ได้รับอนุญาตเป็นลายลักษณ์อักษร

เป้าหมาย: ใช้เครื่องมือสแกนหลายตัวหาช่องโหว่ในแอปนี้ แล้วให้ Claude Code ช่วยอ่านผล คัดกรอง และแก้ทีละจุด
(prompt ที่ใช้ได้ทันทีอยู่ใน [PROMPTS.md](PROMPTS.md))

> ใน workshop ให้คัดลอกโฟลเดอร์นี้ออกไปทำงานนอก repo ก่อน (ตอนเช้า `~/workshop/morning` ดู [docs/03](../../docs/03-workshop-scanning.md) · ตอนบ่าย `~/workshop/vuln-app` ดู [Lab 13:00](../claude-code-lab/README.md)) ต้นฉบับในนี้ต้องคงช่องโหว่ไว้ให้ lab ถัดไป

## 1. รันแอป

### แบบ Node (แนะนำ เร็วสุด)
ต้องใช้ **Node.js 22.5 ขึ้นไป** (ใช้ `node:sqlite` ที่มากับ Node ไม่ต้องติดตั้ง DB)

```bash
cd labs/vuln-app
npm install
npm start
# เปิด http://127.0.0.1:3000
```

### แบบ Docker
```bash
cd labs/vuln-app
docker compose up --build
# เปิด http://127.0.0.1:3000
```

บัญชีทดสอบ: `nurse1` / `password`

### การรัน test

```bash
npm test
```

ตอนนี้มีแต่ functional test ใน `test/functional.test.js` (ค้นหา, login, ดูรายละเอียดผู้ป่วย) ซึ่งผ่านแม้แอปยังมีช่องโหว่
ส่วน **security test** (เช่น `' OR 1=1--` ต้องไม่คืนผู้ป่วยทุกคน, nurse ต้องดูผู้ป่วยต่าง ward ไม่ได้) ผู้เรียนจะให้ AI เขียนเพิ่มใน lab ช่วงบ่าย โดย test ต้อง fail ก่อนแก้ และผ่านหลังแก้ ส่วน functional test ต้องผ่านตลอด

## 2. Endpoints

| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/` | หน้าแรก (ค้นหา, login, เครื่องมือ) |
| GET | `/patients/search?q=` | ค้นหาผู้ป่วยด้วยชื่อหรือ HN |
| POST | `/login` | รับ `username`, `password` (form หรือ JSON) คืน JWT |
| GET | `/api/patients/:id` | ข้อมูลผู้ป่วยรายคน (ต้องมี `Authorization: Bearer <token>`) |
| POST | `/api/settings` | บันทึกการตั้งค่าผู้ใช้ (ต้อง login) |
| GET | `/api/admin/export` | export ผู้ป่วยทั้งหมด (admin เท่านั้น) |
| GET | `/tools/ping?host=` | ping เครื่องปลายทาง |
| GET | `/tools/fetch?url=` | ดึงเนื้อหาจาก URL |
| GET | `/debug/config` | ดู config (debug) |

ตัวอย่าง login ด้วย curl:
```bash
curl -s -X POST http://127.0.0.1:3000/login -H "Content-Type: application/json" \
  -d '{"username":"nurse1","password":"password"}'
```

## 3. สแกน

> เก็บรายงานไว้ในโฟลเดอร์ `security-reports/` (อยู่ใน `.gitignore` แล้ว) — **ห้าม commit รายงานสแกน** ของระบบจริง

### 3.1 Snyk (SCA + SAST)
```bash
npm install -g snyk
snyk auth                 # login ครั้งแรก (บัญชีฟรีได้)
snyk test                 # Open Source: ช่องโหว่ใน dependency
snyk code test            # Snyk Code: ช่องโหว่ในโค้ดเรา (SAST)
snyk code test --sarif-file-output=security-reports/snyk-code.sarif
```

### 3.2 Semgrep (SAST ฟรี ไม่ต้อง login)
```bash
docker run --rm -v "$PWD:/src" semgrep/semgrep semgrep scan --config auto
# Git Bash บน Windows:
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/src" semgrep/semgrep semgrep scan --config auto
```

### 3.3 gitleaks (หา secret ในโค้ด)
```bash
docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:latest dir /repo -v
# Git Bash บน Windows:
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/repo" zricethezav/gitleaks:latest dir /repo -v
```

### 3.4 Trivy (image + filesystem)
```bash
docker compose build
# สแกน image (OS packages + npm)
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest \
  image --severity HIGH,CRITICAL vuln-hospital-lab:latest
# Git Bash บน Windows:
MSYS_NO_PATHCONV=1 docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest \
  image --severity HIGH,CRITICAL vuln-hospital-lab:latest
# สแกน filesystem (lockfile + Dockerfile misconfig + secret)
docker run --rm -v "$PWD:/src" aquasec/trivy:latest fs --scanners vuln,misconfig,secret /src
# Git Bash บน Windows:
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/src" aquasec/trivy:latest fs --scanners vuln,misconfig,secret /src
```

### 3.5 OWASP ZAP (DAST — ยิงแอปที่กำลังรันอยู่)
เปิดแอปไว้ก่อน (ข้อ 1) แล้ว:
```bash
mkdir -p security-reports
docker run --rm -t -v "$PWD/security-reports:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://host.docker.internal:3000 -r zap-report.html
# Git Bash บน Windows:
MSYS_NO_PATHCONV=1 docker run --rm -t -v "$(pwd -W)/security-reports:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://host.docker.internal:3000 -r zap-report.html
```
- ถ้ารันแอปด้วย `npm start` (ผูก 127.0.0.1) แล้ว container เข้าไม่ถึง ให้รันแอปแบบ Docker หรือ `HOST=0.0.0.0 npm start` **ชั่วคราว** (ถ้า Windows Firewall ถาม อย่าอนุญาต Public network และห้ามทำบน Wi-Fi สาธารณะ)
- บน Linux เพิ่ม `--add-host=host.docker.internal:host-gateway`
- baseline = passive scan (ปลอดภัย ไม่ยิง payload) ถ้าอยากลอง active scan ใช้ `zap-full-scan.py` **กับแอป lab นี้เท่านั้น**
- ZAP exit code 1/2 = เจอ warning/fail ไม่ใช่เครื่องมือพัง

### 3.6 Nessus (วิทยากรสาธิต)
Nessus Essentials ต้องลงทะเบียนรับ activation code และติดตั้งตัว scanner — วิทยากรจะสาธิตการสแกน host/network ให้ดูบนจอ
ผู้เข้าอบรมไม่ต้องติดตั้ง (Nessus เน้นสแกน server/OS/service มากกว่าช่องโหว่ในโค้ดเว็บ)

## 4. โจทย์

1. รันเครื่องมืออย่างน้อย 3 ตัว (SCA, SAST, DAST อย่างละตัว)
2. รวบรวม finding แล้วให้ Claude Code ช่วยจัดกลุ่ม: ซ้ำกัน / false positive / ต้องแก้ด่วน
3. **มีช่องโหว่บางข้อที่ scanner ไม่เจอเลย** — ลองอ่านโค้ดเอง หรือให้ AI ช่วย review ดูว่าคืออะไร
4. แก้ทีละข้อ → รันสแกนซ้ำ → ยืนยันว่าหายจริงและแอปยังทำงาน
5. แชร์: เครื่องมือไหนเจออะไร / ไม่เจออะไร
