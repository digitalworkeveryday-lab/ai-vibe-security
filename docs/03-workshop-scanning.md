# 10:45 Workshop: สแกนช่องโหว่ แล้วให้ AI ช่วยอ่านผลและแก้

**เวลา:** 75 นาที · **ทำงาน:** คู่ละ 1 เครื่อง · **เป้าหมาย:** สแกนแอปที่มีช่องโหว่ → ให้ AI ช่วยคัดกรอง → แก้ 2–3 ช่องโหว่ → สแกนซ้ำยืนยันว่าหาย

แอปที่ใช้: [labs/vuln-app/](../labs/vuln-app/) ระบบค้นหาผู้ป่วยจำลอง (ข้อมูลสมมติ, มีช่องโหว่โดยเจตนา)

## เครื่องมือแต่ละตัวหาอะไร

| เครื่องมือ | ประเภท | สแกนอะไร | ใช้ในห้องอบรม |
|---|---|---|---|
| **Snyk Open Source** (`snyk test`) | SCA | library ที่มี CVE ใน `package-lock.json` | ผู้เรียนทุกคน |
| **Snyk Code** (`snyk code test`) | SAST | อ่านซอร์สโค้ดหา pattern อันตราย (SQLi, XSS, secret) | ผู้เรียนทุกคน |
| **OWASP ZAP** (baseline) | DAST | ยิง request ไปที่แอปที่รันอยู่ ดู security header, cookie, CSRF token (baseline เป็น passive จึงไม่เจอ XSS/SQLi ต้องใช้ full scan) | ผู้เรียนทุกคน (Docker) |
| **Nessus** | Vulnerability scanner (infra) | port, service, OS, แพตช์ที่ขาด ของ server ทั้งเครื่อง | ผู้สอนเดโม (ต้องลงทะเบียน Nessus Essentials) |
| Trivy / Semgrep / gitleaks | container / SAST / secret | ทางเลือกฟรีไม่ต้องมีบัญชี | ตัวเสริม สำหรับคนที่ทำเสร็จเร็ว |

> **ไม่มีเครื่องมือตัวไหนหาเจอทุกอย่าง** SAST ไม่รู้ว่าแอป deploy อย่างไร, DAST ไม่เห็นโค้ด, ทั้งคู่มักไม่เจอปัญหาสิทธิ์ (IDOR) ต้องใช้คนหรือ AI review เพิ่ม

## ขั้นตอน

### Step 0: สร้างสำเนาแล้วรันแอป (5 นาที)

ทำงานบนสำเนานอก repo อบรม เพราะช่วงนี้จะให้ AI แก้โค้ด และช่วงบ่ายต้องใช้ `labs/vuln-app` ต้นฉบับที่ยังมีช่องโหว่ครบ

```bash
# เริ่มที่ root ของ repo ai-vibe-security
mkdir -p ~/workshop
rm -rf ~/workshop/morning                 # ล้างสำเนาเก่า (ถ้ารันซ้ำ) กันโฟลเดอร์ซ้อนกัน ⚠️ งานเดิมในนี้จะหาย
cp -r labs/vuln-app ~/workshop/morning
cd ~/workshop/morning
rm -rf node_modules *.db && npm install   # ไม่ใช้ node_modules ที่ติดมาจากตอนเตรียมเครื่อง
git init -q && git add -A && git commit -qm "start"    # ไว้ดู diff หลัง AI แก้
npm start
# เปิด http://127.0.0.1:3000
```

หรือ `docker compose up --build` ดูรายละเอียดใน [labs/vuln-app/README.md](../labs/vuln-app/README.md)

**ผลที่ควรเห็น:** หน้าเว็บมีแบนเนอร์ "LAB ONLY" และค้นหาผู้ป่วยได้

**ถ้าไม่เป็นแบบนี้**
- `git commit` ขอชื่อ/อีเมล: `git config --global user.name "ชื่อ"` และ `git config --global user.email "you@example.com"` แล้วรันใหม่
- `Error: listen EADDRINUSE :3000`: มีแอปอื่นใช้ port 3000 อยู่ ปิดก่อน (เช่น ตัวอย่าง 2FA หรือ `npm start` อีกหน้าต่าง)
- `node:sqlite` ไม่เจอ: Node ต่ำกว่า 22.5 ให้อัปเกรด (`node -v`)

### Step 1: SCA + SAST ด้วย Snyk (15 นาที)

```bash
snyk test                 # dependency ที่มีช่องโหว่
snyk code test            # ช่องโหว่ในโค้ด
mkdir -p security-reports                            # อยู่ใน .gitignore แล้ว ห้าม commit รายงาน
snyk code test --sarif-file-output=security-reports/snyk-code.sarif   # เก็บผลไว้ให้ AI อ่าน
```

บันทึก: เจอกี่รายการ, severity อะไรบ้าง, อยู่ไฟล์ไหน

### Step 2: DAST ด้วย OWASP ZAP (15 นาที)

แอปต้องรันอยู่ และ **ZAP ที่อยู่ใน container ต้องเข้าถึงแอปได้**: แอปที่รันด้วย `npm start` ผูกกับ `127.0.0.1` ซึ่ง container มองไม่เห็น ให้รันแอปด้วย `docker compose up --build` แทน (หรือ `HOST=0.0.0.0 npm start` ชั่วคราว ห้ามทำบน Wi-Fi สาธารณะ)

แล้วเปิดอีก terminal (Git Bash บน Windows)

```bash
mkdir -p security-reports
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W 2>/dev/null || pwd)/security-reports:/zap/wrk:rw" -t \
  ghcr.io/zaproxy/zaproxy:stable zap-baseline.py \
  -t http://host.docker.internal:3000 -r zap-report.html
```

เปิด `security-reports/zap-report.html` ดู alert ที่ได้ (ทดสอบจริงได้ราว 10 WARN เรื่อง header/cookie/CSRF) baseline scan เป็นแบบ passive (ไม่โจมตีจริง) ปลอดภัยพอจะใช้กับระบบ staging แต่จึงไม่เจอ XSS หรือ SQLi ครั้งแรกใช้เวลาหลายนาทีถ้ายังไม่ได้ pull image

> ⚠️ ห้ามสแกนระบบที่ไม่ได้รับอนุญาตเป็นลายลักษณ์อักษร การสแกนระบบจริงของ รพ. ต้องขออนุมัติและนัดเวลาก่อน

### Step 3: ผู้สอนเดโม Nessus (10 นาที, ทำพร้อมกับ Step 2)

- เปิด Nessus Essentials ที่ลงไว้ในเครื่องผู้สอน → New Scan → Basic Network Scan → target = VM ทดลอง
- ชี้ให้ดูความต่าง: Nessus มองระดับเครื่อง (port เปิด, OpenSSH เวอร์ชันเก่า, TLS อ่อน) ส่วน ZAP มองระดับเว็บแอป
- Export รายงานเป็น CSV/HTML แล้วให้ AI สรุปเป็นภาษาไทย (ใช้รายงานของ VM ทดลองเท่านั้น)

### Step 4: ให้ AI ช่วยอ่านผลและจัดลำดับ (15 นาที)

เปิด Claude Code ในโฟลเดอร์ `~/workshop/morning` (`cd ~/workshop/morning && claude`) แล้วใช้ prompt จาก [labs/vuln-app/PROMPTS.md](../labs/vuln-app/PROMPTS.md) ตัวอย่าง

```
อ่าน security-reports/snyk-code.sarif และ security-reports/zap-report.html
สรุปเป็นตารางภาษาไทย: ช่องโหว่, ไฟล์:บรรทัด, OWASP Top 10:2025 หมวดไหน, ความรุนแรงจริงสำหรับระบบใน รพ.,
เป็น false positive หรือไม่ พร้อมเหตุผล
แล้วเรียงลำดับว่าควรแก้อะไรก่อน ยังไม่ต้องแก้โค้ด
```

สิ่งที่ต้องสังเกต:

- AI อธิบายถูกไหม? ลองเปิดโค้ดจริงดูอย่างน้อย 1 รายการ
- AI บอก false positive ตัวไหน เห็นด้วยไหม
- ถามต่อ: "มีช่องโหว่อะไรที่ scanner ไม่เจอแต่เห็นจากโค้ดบ้าง" (คาดว่า AI จะชี้เรื่อง IDOR)

### Step 5: ให้ AI แก้ทีละเรื่อง แล้วสแกนซ้ำ (15 นาที)

```
แก้ SQL injection ใน /patients/search ให้ใช้ parameterized query
เขียน test ที่พิสูจน์ว่า input ' OR 1=1-- ไม่คืนผู้ป่วยทุกคน
แสดง diff ให้ดูก่อน ห้ามแก้ไฟล์อื่น
```

แล้วยืนยันว่าแก้จริงด้วย **test ที่เขียนไว้** (`npm test`) และ `snyk code test` ซ้ำ (Semgrep และ ZAP baseline ไม่เจอ SQLi ตั้งแต่แรก จึงใช้ยืนยันเรื่องนี้ไม่ได้)

**กติกาการให้ AI แก้:**

1. ทีละเรื่อง ดู diff ทุกครั้ง
2. ต้องมี test หรือวิธีพิสูจน์ว่าแก้แล้วจริง
3. สแกนซ้ำ อย่าเชื่อแค่ AI บอกว่า "แก้แล้ว"
4. อัปเดต dependency แล้วต้องรัน test ว่าแอปยังทำงาน (major version อาจ break)

## ก่อนพักกลางวัน: ปิดแอปคืน port 3000

ช่วงบ่ายใช้ port 3000 อีก (`~/workshop/vuln-app` ตอน 13:00 และ `examples/auth-2fa-rbac` ตอน 15:15) ต้องปิดแอปของช่วงเช้าก่อน

```bash
# ถ้ารันด้วย npm start: กด Ctrl+C ในหน้าต่างนั้น
# ถ้ารันด้วย Docker:
cd ~/workshop/morning && docker compose down
```

**ผลที่ควรเห็น:** เปิด http://127.0.0.1:3000 แล้วเข้าไม่ได้ (connection refused)

**ถ้าไม่เป็นแบบนี้:** ยังมีโปรเซสค้าง ดูว่าใครใช้ port อยู่ (Windows: `netstat -ano | findstr :3000` · macOS/Linux: `lsof -i :3000`) แล้วปิดหน้าต่าง terminal นั้น หรือ `docker ps` แล้ว `docker stop <id>`

## สำหรับคนที่ทำเสร็จเร็ว

```bash
# สแกน container image
docker compose build                     # ได้ image vuln-hospital-lab:latest
MSYS_NO_PATHCONV=1 docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest image --severity HIGH,CRITICAL vuln-hospital-lab:latest
# ดูเฉพาะ library ของแอป (ไม่รวม package ของ OS ซึ่งมีหลายพันรายการบน base image เก่า)
MSYS_NO_PATHCONV=1 docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest image --pkg-types library vuln-hospital-lab:latest

# SAST อีกตัว เทียบกับ Snyk Code (Semgrep เจอ XSS, secret, command injection แต่ไม่เจอ SQLi/SSRF ในแอปนี้)
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W 2>/dev/null || pwd):/src" semgrep/semgrep semgrep scan --config auto

# หา secret
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W 2>/dev/null || pwd):/repo" zricethezav/gitleaks:latest dir /repo -v
```

## โน้ตผู้สอน

- เฉลยเก็บแยกไว้บนเครื่องผู้สอน ไม่อยู่ใน repo และไม่แจกผู้เรียน
- ย้ำให้ทุกคู่ทำงานใน `~/workshop/morning` ไม่ใช่ `labs/vuln-app` ถ้าเปิด Claude Code ใน repo อบรม จะโหลด `CLAUDE.md` ของ repo ซึ่งสั่ง AI ว่าห้ามแก้ช่องโหว่ใน `labs/vuln-app` และถ้าแก้ต้นฉบับไปแล้ว lab บ่าย (B1) จะไม่มี SQLi ให้เขียน test ที่ fail ก่อนแก้ ถ้าใครเผลอแก้ ให้ `git checkout -- labs/vuln-app && git clean -fd labs/vuln-app` ก่อนเริ่ม lab 13:00
- ปัญหาที่น่าจะเจอ: `snyk auth` ต้องเปิดเบราว์เซอร์ (ให้ทำก่อนวันอบรม), Docker Desktop ไม่ได้เปิด, `host.docker.internal` ใช้ไม่ได้บน Linux (ใส่ `--add-host=host.docker.internal:host-gateway`)
- ถ้าเน็ตช้า ให้ใช้ image ที่ pull ไว้ในเครื่องผู้สอน แล้วแชร์รายงานให้ทุกคนอ่านแทน (ให้ผู้เรียน pull image ตาม docs/00-prep ก่อนวันอบรม ZAP ครั้งแรกใช้เวลากว่า 6 นาที)
- ชวนสังเกต: เครื่องมือแต่ละตัวเจอไม่เหมือนกัน เช่น Semgrep ไม่เจอ SQLi, ZAP baseline ไม่เจอ XSS นี่คือเหตุผลที่ต้องใช้หลายเครื่องมือ + test + คน review
- ช่วงสรุป 5 นาที: ถามว่าใครเจอ IDOR บ้าง แล้วชี้ว่าทำไม scanner ไม่เจอ → ปูไปหัวข้อ RBAC ช่วงบ่าย

---

[← 09:30 AI Security พื้นฐาน](02-ai-security-basics.md) · [📚 สารบัญ](../README.md) · [13:00 Advanced Claude Code →](04-claude-code-advanced.md)
