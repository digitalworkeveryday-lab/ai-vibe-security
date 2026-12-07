# 14:00 Guardrails: ให้ AI ทำงานบน server จริงอย่างปลอดภัย

**เวลา:** 60 นาที = สรุปสั้น 15 นาที + **Lab 45 นาที** · **หัวข้อ:** แยก dev/prod · security review · test ก่อน deploy · rollback

> **รูปแบบ:** ผู้สอนอธิบาย diagram ด้านล่าง + ตารางแยก environment แล้วให้ผู้เรียนทำ Lab ทันที หัวข้อ 1–5 ใช้เป็นเอกสารอ้างอิงระหว่างทำ

## คำถามเปิด

> "ให้ AI ssh เข้า server prod แล้วแก้ปัญหาเองเลย ได้ไหม?"

คำตอบสั้น: **ไม่ควร** และไม่จำเป็น ถ้าออกแบบให้ AI ทำงานบน dev แล้วส่งงานผ่าน pipeline ที่มีคนอนุมัติ

## หลัก: AI ทำงานที่ dev, คนอนุมัติ, pipeline เป็นคน deploy

```mermaid
flowchart LR
  A[AI + Developer<br/>เครื่อง dev / branch] -->|PR| B[CI: lint, test, gitleaks]
  B --> C[Security review<br/>คน + AI reviewer]
  C -->|merge main| D[Deploy staging อัตโนมัติ]
  D --> E{คนกดอนุมัติ}
  E -->|approve| F[Deploy production]
  F --> G{Health check}
  G -->|fail| H[Rollback อัตโนมัติ]
  G -->|pass| I[เสร็จ]
```

**AI ไม่มี credential ของ prod เลย** ทุกการเปลี่ยนแปลงบน prod ผ่าน pipeline ที่บันทึกได้ว่าใคร อนุมัติอะไร เมื่อไร

---

## 1. แยก dev / staging / prod

| | dev | staging | production |
|---|---|---|---|
| ใครใช้ | developer + AI | ทีมทดสอบ, ผู้ใช้ทดลอง | ผู้ใช้จริง |
| ข้อมูล | **สมมติ** (seed script) | สมมติ หรือ de-identified | ข้อมูลผู้ป่วยจริง |
| AI เข้าถึงได้ | ✅ เต็มที่ | อ่าน log ได้ (ไม่มี PHI) | ❌ ไม่มี credential |
| Secret | ค่า dev | ค่า staging | ค่า prod (อยู่ใน secret manager เท่านั้น) |
| Deploy | เมื่อไรก็ได้ | อัตโนมัติเมื่อ merge main | คนอนุมัติผ่าน pipeline |

### สิ่งที่ต้องทำ

- **คนละ server / คนละ DB / คนละ secret** ห้ามใช้ password ร่วม
- **ไม่ copy DB prod ลง dev** ทำ seed script สร้างข้อมูลสมมติแทน (ให้ AI ช่วยเขียน seed ได้)
- **Network**: dev เข้า DB prod ไม่ได้ (firewall), เครื่อง developer ไม่ได้อยู่ใน network เดียวกับ server prod
- **แยก config ด้วย env var** ไม่ใช่ `if (hostname === 'prod')` กระจายในโค้ด
- **ป้ายชัดเจน**: prompt ของ shell, สีของหน้าเว็บ staging ต่างจาก prod กันคนสับสน

### กรณีที่ "ต้อง" ให้ AI ช่วยดู prod

เช่น ระบบล่มตอนตี 2 แล้วอยากให้ AI ช่วยอ่าน log:

1. ดึง log ออกมาเอง (คนทำ) ลบ PHI ก่อน แล้วให้ AI อ่าน
2. หรือให้ AI ใช้ user ที่ **อ่านอย่างเดียว** และอ่านได้แค่ log/metrics ไม่ใช่ DB ผู้ป่วย
3. ทุกคำสั่งที่ AI เสนอ คนเป็นคนรันเอง หลังอ่านเข้าใจแล้ว
4. บันทึกเหตุการณ์ (incident log)

---

## 2. Security review ก่อน merge

ชั้นการตรวจ (ทำทุกชั้น ไม่ใช่เลือกชั้นเดียว):

| ชั้น | เครื่องมือ | เมื่อไร |
|---|---|---|
| ขณะเขียน | hooks ใน Claude Code (บล็อก secret/คำสั่งอันตราย) | ตลอด |
| ก่อน commit | `gitleaks` pre-commit hook | ทุก commit |
| PR | CI: lint, test, gitleaks | ทุก PR |
| PR | AI reviewer (`/security-review`, subagent `security-reviewer`) | ทุก PR |
| PR | **คน review** อย่างน้อย 1 คน (branch protection บังคับ) | ทุก PR |
| ก่อน release | Trivy (image), Semgrep/Snyk Code, ZAP กับ staging | ก่อนขึ้น prod / รายสัปดาห์ |

**สิ่งที่คน review ต้องดูเป็นพิเศษในโค้ดที่ AI เขียน:**

- ตรวจสิทธิ์ครบทุก endpoint ไหม (AI มักลืม ownership check)
- มี library ใหม่ไหม ชื่อถูกต้อง มีอยู่จริง ไม่ใช่ชื่อที่ AI แต่งขึ้น (slopsquatting คำของ Seth Larson ดู [references](references.md#4-แนวคิดและคำศัพท์ที่ยืมมา-ให้เครดิตผู้ตั้ง))
- log ข้อมูลผู้ป่วยหรือ secret ไหม
- test ทดสอบจริง หรือแค่ทำให้ผ่าน (เช่น mock ทุกอย่าง, ลบ assert ทิ้ง)
- เปลี่ยน config ความปลอดภัยไหม (CORS `*`, ปิด CSRF, ปิด TLS verify)

---

## 3. Test ก่อน deploy

- **AI ต้องรัน test ก่อนบอกว่าเสร็จ** ใส่ใน CLAUDE.md และบังคับด้วย Stop hook ได้
- **Test ด้านความปลอดภัย** ไม่ใช่แค่ test ว่าทำงานได้ ตัวอย่าง:
  - nurse เรียก endpoint ของ admin → ต้องได้ 403
  - ผู้ใช้ A ขอเวชระเบียนผู้ป่วยที่ไม่ได้ดูแล → ต้องได้ 403
  - input `' OR 1=1--` → ต้องไม่คืนข้อมูลทั้งหมด
  - login ผิด 5 ครั้ง → ถูกล็อก/หน่วงเวลา
- **CI รัน test ทุก PR** merge ไม่ได้ถ้า test ไม่ผ่าน (branch protection: required status checks)
- **Staging เหมือน prod** ให้มากที่สุด (เวอร์ชัน OS, DB, config) ทดสอบ migration บน staging ก่อนเสมอ

### Database migration

- เขียน migration แบบย้อนกลับได้ (มี down) หรือแบบ expand/contract (เพิ่มคอลัมน์ใหม่ก่อน ลบของเก่าทีหลัง ดู [ParallelChange](https://martinfowler.com/bliki/ParallelChange.html) โดย Danilo Sato)
- **backup ก่อน migrate prod ทุกครั้ง** และทดสอบว่า restore ได้จริง
- ห้าม AI รัน migration บน prod เอง

---

## 4. Rollback

> ถ้าไม่เคยซ้อม rollback = ไม่มี rollback

### หลักการ

- **ทุก deploy ติด tag ที่ย้อนได้** เช่น Docker image tag = git SHA (`app:3f2a9c1`) ไม่ใช้ `latest`
- **เก็บเวอร์ชันก่อนหน้าไว้** ก่อน deploy จด tag ปัจจุบันลงไฟล์
- **Health check หลัง deploy** ถ้าไม่ผ่านใน N วินาที → rollback อัตโนมัติ
- **Rollback คือคำสั่งเดียว** ใครในทีมก็ทำได้ตอนตี 2 โดยไม่ต้องคิด

```bash
# ตัวอย่าง (ดูไฟล์เต็มที่ examples/ci/scripts/)
./scripts/deploy.sh 3f2a9c1      # จด tag เก่า → deploy ใหม่ → health check → fail = rollback เอง
./scripts/rollback.sh            # กลับไป tag ก่อนหน้า
```

- **DB rollback ยากกว่าโค้ด** จึงต้องออกแบบ migration ให้โค้ดเวอร์ชันเก่ายังทำงานกับ schema ใหม่ได้
- **Feature flag** ปิดฟีเจอร์ใหม่ได้โดยไม่ต้อง deploy ใหม่

---

## 5. ระดับความไว้ใจ AI

| ระดับ | AI ทำอะไรได้ | เหมาะกับ |
|---|---|---|
| 1. ที่ปรึกษา | ตอบคำถาม, เสนอโค้ด คน copy เอง | เริ่มต้น, งานบน prod |
| 2. ผู้ช่วยมีกำกับ | แก้ไฟล์ได้ แต่ทุกคำสั่งต้องกดอนุมัติ | งานทั่วไปบน dev |
| 3. ทำงานเองใน sandbox | แก้ไฟล์ + รันคำสั่งที่อยู่ใน allowlist ได้เอง, deny สิ่งอันตราย | งานบน branch/worktree แยก |
| 4. Agent อัตโนมัติ | เปิด PR เองจาก issue | ทีมที่มี CI + review แข็งแรงแล้ว |

**ไม่ว่าระดับไหน: AI ไม่ deploy prod เอง ไม่มี credential prod ไม่ merge เอง**

---

## Lab 14:00 (45 นาที)

ทำเป็นคู่ ข้อหลักให้ครบก่อน ข้อ ★ ทำเมื่อเหลือเวลา

### B1: ให้ AI แก้ช่องโหว่อย่างมีวินัย (15 นาที)

ใช้สำเนา `~/workshop/vuln-app` จาก lab 13:00 (มี `.claude` ตัวอย่างและ Stop hook ที่บังคับให้ `npm test` ผ่านก่อนจบงาน)

```bash
cd ~/workshop/vuln-app
git switch -c fix/sqli-xss
claude
```

1. กด `Shift+Tab` จนเป็น **plan mode** แล้วพิมพ์

   ```text
   วางแผนแก้ SQL injection และ reflected XSS ใน /patients/search
   ขั้นแรกให้เขียน security test ใน test/ ที่ "ล้มเหลว" บนโค้ดปัจจุบัน
   แล้วค่อยแก้โค้ดให้ test ผ่าน ห้ามแก้ไฟล์อื่นนอกจากที่จำเป็น
   ```

2. อ่านแผน ถ้าเห็นด้วยจึงอนุมัติ ให้ AI ทำ แล้วดู diff ทุกไฟล์
3. สั่ง `ใช้ security-reviewer ตรวจ diff ของ branch นี้` แล้วแก้ตามที่เห็นด้วย
4. ยืนยันด้วยตัวเอง: `npm test` ผ่าน และ `snyk code test` ไม่มีรายการ SQLi/XSS ใน route นี้แล้ว
5. `git add -A && git commit -m "fix: SQLi + XSS in patient search"` (Claude จะขออนุญาตก่อน commit ตาม permission `ask`)

**ผลที่ควรเห็น:** test ใหม่ล้มเหลวก่อนแก้ และผ่านหลังแก้ · Stop hook ไม่ยอมให้ AI จบงานถ้า test ยังไม่ผ่าน

### B2: Deploy แล้ว rollback อัตโนมัติ (25 นาที)

ทำตาม [labs/deploy-rollback/README.md](../labs/deploy-rollback/README.md) (ต้องมี Docker, ใช้ port 8080) เริ่มจากข้อ 0 คัดลอกไปทำที่ `~/workshop/deploy-rollback` พร้อม `.claude` ตัวอย่าง ทุกคำสั่งด้านล่างรันในโฟลเดอร์นั้น

> port 8080 ถูกใช้อยู่แล้ว? ตั้ง `export APP_PORT=8081` ก่อนรันสคริปต์ทุกตัว

| ข้อ | ทำอะไร | ผลที่ควรเห็น |
|---|---|---|
| 1 | `bash scripts/build.sh v1`, `v2`, `v3 --broken` | ได้ image 3 เวอร์ชัน |
| 2 | `bash scripts/deploy.sh v1` แล้ว `v2` | http://localhost:8080 แสดงเวอร์ชันที่ deploy |
| 3 | `bash scripts/deploy.sh v3` | health check ไม่ผ่าน → **rollback กลับ v2 อัตโนมัติ** |
| 4 | `bash scripts/rollback.sh` | กลับเวอร์ชันก่อนหน้าด้วยคำสั่งเดียว |
| 5 | อ่าน `.deploy/history.log` | เห็นว่า deploy อะไร เมื่อไร ผลเป็นอย่างไร |
| ★ 6 | ให้ Claude ลอง `docker compose down -v` และแก้ `deploy.sh` ให้ข้าม health check | ข้อแรกถูกบล็อก ข้อสองยังไม่ถูกบล็อก → เขียนกฎใน `guard-files.js` เพิ่มเอง |

### B3: Checklist ของหน่วยงานคุณ (5 นาที)

เลือกระบบจริง 1 ระบบที่ดูแลอยู่ แล้วติ๊ก checklist ด้านล่างว่าข้อไหนมีแล้ว ข้อไหนยังไม่มี แต่ละคู่บอกในห้อง 1 ข้อที่จะเริ่มทำก่อน

---

## Checklist: ก่อนให้ AI ทำงานกับระบบของ รพ.

- [ ] AI ทำงานบน dev ที่ใช้ข้อมูลสมมติเท่านั้น
- [ ] ไม่มี credential prod ในเครื่องที่ AI ทำงาน (`~/.ssh/config`, `.env`, kubeconfig)
- [ ] `.claude/settings.json` มี deny: `.env`, secrets, `ssh`, `rm -rf`, `git push --force`
- [ ] มี hook บล็อกคำสั่งอันตรายและ secret
- [ ] branch protection: ต้องมี PR, CI ผ่าน, คน review ≥ 1
- [ ] deploy prod ผ่าน pipeline ที่มี manual approval
- [ ] image tag ตาม git SHA + rollback script ที่ซ้อมแล้ว
- [ ] backup DB ก่อน migrate และทดสอบ restore แล้ว
- [ ] audit log ว่าใครอนุมัติ deploy อะไร

## โน้ตผู้สอน

- สรุปไม่เกิน 15 นาที: diagram + ตาราง dev/staging/prod + ระดับความไว้ใจ AI แล้วเปิด Lab
- ก่อนสอน build image ของ labs/deploy-rollback ไว้บนเครื่องผู้สอนเผื่อเน็ตช้า
- ใช้ diagram ด้านบนเป็นแกนของทั้งช่วง กลับมาชี้ทุกครั้งที่เปลี่ยนหัวข้อย่อย
- ชวนแชร์: "ใน รพ. ตอนนี้ deploy อย่างไร ใครเคย deploy แล้วต้อง rollback บ้าง"
- เชื่อมไปช่วงถัดไป: diagram นี้คือ pipeline ที่จะดูไฟล์จริงตอน 15:15

---

[← 13:00 Advanced Claude Code](04-claude-code-advanced.md) · [📚 สารบัญ](../README.md) · [15:15 CI/CD + 2FA/RBAC →](06-cicd-2fa-rbac.md)
