---
name: deploy-checklist
description: เช็กลิสต์ก่อน deploy ขึ้น staging/production สำหรับระบบโรงพยาบาล — ตรวจ test, security, migration, แผน rollback แล้วสรุปว่า "พร้อม/ไม่พร้อม" ใช้เมื่อผู้ใช้พูดว่า "จะ deploy", "พร้อมขึ้น prod ไหม", "deploy checklist", "release"
---

# Deploy Checklist

> Claude **ไม่ deploy เอง** — หน้าที่คือตรวจความพร้อมและสรุป การ deploy จริงทำผ่าน CI/CD (GitHub Actions + environment approval)

## 1. โค้ดและการทดสอบ
- [ ] อยู่บน branch ที่ merge เข้า `main` ผ่าน PR แล้ว (`git log origin/main -1`)
- [ ] CI บน commit นั้นผ่าน: `gh run list --branch main --limit 3`
- [ ] `npm run lint` และ `npm test` ผ่านบนเครื่อง (แนบผลจริง)

## 2. ความปลอดภัย
- [ ] รัน `/security-review-th` แล้ว ไม่มี Critical/High ค้าง
- [ ] gitleaks ไม่พบ secret · dependency ไม่มี critical ที่แก้ได้
- [ ] ถ้ามีการเปลี่ยน auth/สิทธิ์ → มีคนรีวิวอย่างน้อย 1 คน

## 3. ฐานข้อมูล
- [ ] migration มีไฟล์ down/rollback และทดสอบบน staging แล้ว
- [ ] migration ไม่ล็อกตารางใหญ่นานในเวลาทำการ (ตารางผู้ป่วย/นัดหมาย)
- [ ] สำรองข้อมูล (backup) ล่าสุดก่อน deploy ตรวจสอบแล้วว่า restore ได้

## 4. Config และ secret
- [ ] ตัวแปร env ใหม่เพิ่มใน `.env.example` และตั้งใน GitHub Environment secrets ของ staging/prod แล้ว
- [ ] feature flag สำหรับฟีเจอร์ใหญ่ (ปิดได้โดยไม่ต้อง deploy ใหม่)

## 5. แผน rollback
- [ ] รู้ tag ของเวอร์ชันก่อนหน้า (`cat .deploy/previous_tag` บน server หรือดูจาก release)
- [ ] ขั้นตอน rollback: re-run workflow ด้วย tag เดิม หรือ `scripts/rollback.sh`
- [ ] ถ้า migration ย้อนไม่ได้ → ต้องมีแผนแยกและแจ้งทีม

## 6. การสื่อสาร
- [ ] เลือกช่วงเวลา deploy ที่ผู้ใช้น้อย / แจ้งหน่วยงานที่ใช้ระบบ
- [ ] มีคนเฝ้าดู health check / log หลัง deploy 30 นาที

## สรุปผล
ตอบเป็นตาราง: หัวข้อ | สถานะ (✅/❌/⚠️ ไม่ได้ตรวจ) | หลักฐาน
แล้วสรุปบรรทัดเดียว: **พร้อม deploy** หรือ **ยังไม่พร้อม เพราะ ...**
