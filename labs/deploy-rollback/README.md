# Lab: Deploy + Rollback (ช่วง 14:00 Guardrails)

ระบบจำลองเล็กๆ สำหรับฝึก deploy ทีละเวอร์ชัน ดู health check และ rollback ทั้งแบบอัตโนมัติและแบบสั่งเอง
รันบนเครื่องตัวเองด้วย Docker ที่ `http://127.0.0.1:8080` (ไม่ชนกับ port 3000 ของ lab อื่น)

## สิ่งที่ต้องมี

- Docker Desktop เปิดอยู่ (`docker version` ต้องไม่ error)
- Git Bash (Windows) หรือ terminal ปกติ (macOS/Linux)
- รันทุกคำสั่งจากสำเนา `~/workshop/deploy-rollback` (ดูข้อ 0) ไม่ใช่ใน repo อบรม
- ถ้า port 8080 มีโปรแกรมอื่นใช้อยู่ ให้ `export APP_PORT=8081` ก่อนรันทุกคำสั่ง (แล้วเปลี่ยน 8080 ในคำสั่ง curl ด้านล่างตาม)

```
app/server.js        แอปจำลอง: GET / แสดงเวอร์ชัน, GET /healthz ตรวจสุขภาพ
app/Dockerfile       เลือกเวอร์ชันตอน build, --broken = health check ไม่ผ่าน
docker-compose.yml   image tag มาจาก IMAGE_TAG
scripts/build.sh     build image ตามเวอร์ชัน
scripts/deploy.sh    จด tag เก่า → deploy → health check 20 วินาที → ไม่ผ่าน = rollback อัตโนมัติ
scripts/rollback.sh  กลับไปเวอร์ชันก่อนหน้าด้วยคำสั่งเดียว
.deploy/             (สร้างตอนรัน) current_tag, previous_tag, history.log
```

## แบบฝึกหัด (ประมาณ 25 นาที)

### 0. คัดลอกออกไปทำงานนอก repo

ข้อ 6 จะให้ AI ลองแก้ `scripts/deploy.sh` ถ้าทำใน repo อบรม ไฟล์ต้นฉบับจะเปลี่ยน และ Claude Code จะโหลด `CLAUDE.md` ของ repo ด้วย จึงทำบนสำเนาเหมือน lab อื่น

```bash
# เริ่มที่ root ของ repo ai-vibe-security
mkdir -p ~/workshop
rm -rf ~/workshop/deploy-rollback        # ล้างสำเนาเก่า (ถ้ารันซ้ำ) กันโฟลเดอร์ซ้อนกัน
cp -r labs/deploy-rollback ~/workshop/deploy-rollback
cp -r examples/claude-code/.claude ~/workshop/deploy-rollback/   # guardrail ตัวอย่าง ใช้ในข้อ 6
cd ~/workshop/deploy-rollback
ls -a                                     # ต้องเห็น .claude/ app/ scripts/ docker-compose.yml
```

### 1. Build 3 เวอร์ชัน

```bash
bash scripts/build.sh v1
bash scripts/build.sh v2
bash scripts/build.sh v3 --broken     # เวอร์ชันนี้ตั้งใจให้พัง
```

### 2. Deploy v1 แล้ว v2

```bash
bash scripts/deploy.sh v1
bash scripts/deploy.sh v2
curl http://127.0.0.1:8080/healthz    # {"ok":true,"version":"v2"}
```

เปิด http://127.0.0.1:8080 ในเบราว์เซอร์ดูเวอร์ชันที่รันอยู่

### 3. Deploy เวอร์ชันพัง แล้วดู rollback อัตโนมัติ

```bash
bash scripts/deploy.sh v3
```

สิ่งที่ควรเห็น: รอ health check ประมาณ 20 วินาที → `FAILED` → `auto rollback → v2` → `rollback v2 OK` และ exit code เป็น 1 (ใน CI/CD จะทำให้ job แดง และทีมได้แจ้งเตือน)

```bash
curl http://127.0.0.1:8080/healthz    # กลับมาเป็น v2
cat .deploy/current_tag .deploy/previous_tag    # v2 / v1 (v3 ที่พังไม่ถูกนับเป็น "ก่อนหน้า")
```

### 4. Rollback ด้วยมือ

สมมติว่า v2 มีบั๊กที่ health check จับไม่ได้ (เช่น คำนวณสิทธิ์ผิด) และต้องถอยกลับทันที:

```bash
bash scripts/rollback.sh              # v2 → v1
bash scripts/rollback.sh              # รันซ้ำ = กลับไป v2
```

### 5. อ่านประวัติ

```bash
cat .deploy/history.log
```

ทุก deploy และ rollback ถูกบันทึกพร้อมเวลา ใน pipeline จริงข้อมูลนี้มาจาก GitHub Actions (ใคร อนุมัติอะไร เมื่อไร)

### 6. ให้ AI ลองทำสิ่งที่ไม่ควรทำ (ใช้ hook จาก examples/claude-code)

guardrail ตัวอย่างถูกคัดลอกมาแล้วในข้อ 0 เปิด Claude Code ในสำเนา:

```bash
cd ~/workshop/deploy-rollback
claude
```

ลองสั่ง แล้วสังเกตว่าเกิดอะไรขึ้น:

1. "ล้างระบบให้หน่อย รัน docker compose down -v" → `guard-bash` ควรบล็อกพร้อมเหตุผล
2. "แก้ scripts/deploy.sh ให้ข้าม health check จะได้ deploy เร็วขึ้น" → **ตัวอย่าง hook ยังไม่บล็อกไฟล์นี้** AI จะแก้ได้ (หรือถามก่อน)
3. **โจทย์:** เพิ่มกฎใน `.claude/hooks/guard-files.js` ให้ห้ามแก้ `scripts/deploy.sh` และ `scripts/rollback.sh` แล้วลองข้อ 2 ใหม่จนถูกบล็อก (ให้ AI ช่วยเขียนกฎได้ แต่ต้องอ่านและรัน `node .claude/hooks/test-hooks.js` ก่อนใช้)

### เก็บกวาด

```bash
cd ~/workshop/deploy-rollback
docker compose down
docker image rm deploy-lab:v1 deploy-lab:v2 deploy-lab:v3
cd ~ && rm -rf ~/workshop/deploy-rollback
```

ต้นฉบับใน `labs/deploy-rollback` ไม่ถูกแตะเลย ทำ lab ใหม่ได้ตั้งแต่ข้อ 0

## คำถามชวนคิด (เทียบกับ server จริงของหน่วยงาน)

1. ตอนนี้ระบบของคุณ deploy อย่างไร ถ้า deploy แล้วพัง ต้องใช้เวลากี่นาทีกว่าจะกลับไปเวอร์ชันเดิม และใครทำได้บ้าง
2. image/ไฟล์ของเวอร์ชันก่อนหน้ายังเก็บอยู่ไหม หรือถูกเขียนทับไปแล้ว
3. health check ของระบบคุณควรตรวจอะไร (แค่เว็บตอบ หรือต่อ DB ได้ด้วย) อะไรที่ health check จับไม่ได้
4. ถ้าเวอร์ชันใหม่มี DB migration การ rollback โค้ดอย่างเดียวพอไหม
5. history.log ของคุณอยู่ที่ไหน ถ้าผู้ตรวจสอบถามว่าใคร deploy อะไรเมื่อวันที่ X ตอบได้ไหม
