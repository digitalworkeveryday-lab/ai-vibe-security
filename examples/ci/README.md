# ตัวอย่าง CI/CD: dev → staging → production พร้อม approval และ rollback

ใช้ประกอบช่วง **Guardrails** และ **CI/CD pipeline** ช่วงบ่าย — สอดคล้องกับมาตรฐานองค์กร [ci-standards v2](https://github.com/nuttkku/ci-standards)

```
examples/ci/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml        ← lint / typecheck / test + gitleaks (ทุก PR และ push main)
│   │   └── deploy.yml    ← build → staging → (อนุมัติ) → production → health check → rollback
│   └── dependabot.yml    ← PR ความปลอดภัยของ dependency แบบรวมกลุ่ม
└── scripts/
    ├── deploy.sh         ← รันบน server: จำ tag เดิม, compose up, health check, rollback อัตโนมัติ
    └── rollback.sh       ← ย้อนไป previous_tag (หรือ tag ที่ระบุ)
```

## ภาพรวม pipeline

```mermaid
flowchart LR
  dev["💻 Dev<br/>เครื่องตัวเอง + Claude Code<br/>(hooks กันแตะ prod)"] -->|git push branch| pr["Pull Request"]
  pr --> ci{"ci.yml<br/>lint · test · gitleaks"}
  ci -->|ไม่ผ่าน| dev
  ci -->|ผ่าน + รีวิวโดยคน| main["merge เข้า main"]
  main --> ci2{"ci.yml บน main"}
  ci2 -->|ผ่าน| build["build image<br/>tag = git SHA"]
  build --> stg["🧪 Staging<br/>deploy อัตโนมัติ<br/>ข้อมูลสังเคราะห์"]
  stg --> smoke{"smoke test"}
  smoke -->|ผ่าน| approve["👤 รออนุมัติ<br/>(Required reviewers)"]
  approve --> prod["🏥 Production"]
  prod --> hc{"health check"}
  hc -->|ไม่ผ่าน| rb["↩ rollback<br/>previous_tag"]
  hc -->|ผ่าน| done["✅ เสร็จ"]
  local["🔍 สแกนหนักบนเครื่อง<br/>security-scan.sh<br/>Trivy · Semgrep · ZAP"] -.ก่อน deploy.-> approve
```

## หลักการสำคัญ

| หลัก | ทำอย่างไรใน pipeline นี้ |
|---|---|
| **แยก dev / staging / prod** | dev = เครื่องตัวเอง (ไม่มี credential ของ prod เลย) · staging/prod = GitHub Environment แยก secrets กัน · staging ใช้ข้อมูลสังเคราะห์เท่านั้น |
| **AI ไม่ deploy เอง** | การ deploy เกิดจาก CI เท่านั้น — Claude Code ถูกบล็อกด้วย hooks/permissions ไม่ให้ ssh/psql เข้า prod |
| **ทุกอย่างผ่าน PR** | branch protection บน `main` บังคับ PR + CI ผ่าน + รีวิว |
| **มีคนอนุมัติก่อนขึ้น prod** | `environment: production` + Required reviewers |
| **ย้อนกลับได้เสมอ** | image tag = git SHA (ไม่ใช้ `latest`) · server จำ `previous_tag` · health check พัง → rollback อัตโนมัติ |
| **สแกนก่อน deploy** | งานเร็วใน Actions (test + gitleaks) · งานหนัก (Trivy/Semgrep/ZAP) รัน `bash scripts/security-scan.sh` บนเครื่องก่อนอนุมัติ |
| **Least privilege** | `permissions: contents: read` เป็นค่าเริ่มต้น ให้ `packages: write` เฉพาะ job build · deploy user บน server ไม่ใช่ root |

## ตั้งค่าบน GitHub (ทำครั้งเดียว)

### 1. Branch protection / Ruleset ของ `main`
Settings → Rules → Rulesets → New branch ruleset → target `main`
- ✅ Require a pull request before merging — Required approvals ≥ 1, Dismiss stale approvals
- ✅ Require status checks to pass — เลือก `test` และ `secrets`
- ✅ Block force pushes · ✅ Restrict deletions
- ✅ (ถ้ามี) Require review from Code Owners สำหรับ `.github/workflows/**` และโค้ด auth

### 2. Environments
Settings → Environments
| Environment | Secrets | Variables | Protection |
|---|---|---|---|
| `staging` | `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` | `APP_URL` | Deployment branches: `main` |
| `production` | ชุดเดียวกันแต่เป็นค่าของ prod | `APP_URL` | **Required reviewers** (หัวหน้าทีม/ผู้ดูแลระบบ), Prevent self-review, Deployment branches: `main` |

`DEPLOY_KNOWN_HOSTS` ได้จาก `ssh-keyscan -t ed25519 <host>` (ตรวจลายนิ้วมือกับผู้ดูแล server ก่อน) — ห้ามใช้ `StrictHostKeyChecking=no`

### 3. Dependabot
Settings → Code security → เปิด **Dependabot alerts** + **Dependabot security updates** (ไฟล์ `dependabot.yml` อย่างเดียวไม่พอ)

## การจัดการ secret
- secret อยู่ใน **GitHub Environment secrets** เท่านั้น — ไม่อยู่ในโค้ด, ไม่อยู่ใน `.env` ที่ commit
- ส่งเข้า step ผ่าน `env:` แล้วอ้างเป็น `"$VAR"` — ห้ามเขียน `${{ secrets.X }}` หรือ `${{ github.event.* }}` ตรง ๆ ใน `run:` (เสี่ยง script injection)
- SSH key สำหรับ deploy: สร้างใหม่เฉพาะงานนี้ (`ssh-keygen -t ed25519`), จำกัดบน server ให้ user `deploy` รันได้แค่ `/opt/app/scripts/*` และลบ key ออกจาก runner เมื่อจบ job
- รายงานสแกน (`security-reports/`) มีรายละเอียดช่องโหว่ — ใส่ `.gitignore` ห้าม commit
- ทางที่ดีกว่า SSH key ระยะยาว: self-hosted runner ในเครือข่ายโรงพยาบาล หรือ OIDC กับ cloud

## ฝั่ง server
```
/opt/app/
├── docker-compose.yml     # services.app.image: ghcr.io/<org>/<repo>:${IMAGE_TAG}
├── .env                   # secret ของแอป (สิทธิ์ 600, เจ้าของ deploy user)
├── scripts/deploy.sh
├── scripts/rollback.sh
└── .deploy/               # current_tag, previous_tag, history.log
```
แอปต้องมี endpoint `GET /healthz` ที่ตรวจการเชื่อมต่อ DB ด้วย (ไม่ใช่ตอบ 200 เฉย ๆ)

## Rollback 3 แบบ
1. **อัตโนมัติ** — health check หลัง deploy ไม่ผ่าน → `deploy.sh` และ workflow เรียก `rollback.sh`
2. **ผ่าน GitHub** — Actions → deploy → Run workflow → ใส่ `tag` = SHA ของเวอร์ชันที่ดี (ผ่าน staging + การอนุมัติเหมือนเดิม)
3. **ฉุกเฉินบน server** — `./scripts/rollback.sh` หรือ `./scripts/rollback.sh <sha>`

> ⚠️ rollback ย้อนได้แค่โค้ด — migration ฐานข้อมูลต้องออกแบบให้ backward-compatible (expand → migrate → contract) และ backup ก่อน deploy เสมอ

## ตรวจ workflow ก่อน push
```bash
# Git Bash บน Windows
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/repo" -w /repo rhysd/actionlint:1.7.7
```

## 🔍 สแกนหนักบนเครื่องตามมาตรฐาน ci-standards v2

ไฟล์ [scripts/security-scan.sh](scripts/security-scan.sh) และ [.security-scan.conf](.security-scan.conf) คัดลอกจาก
[nuttkku/ci-standards](https://github.com/nuttkku/ci-standards) โดยไม่แก้ (ถ้าจะแก้ ให้แก้ที่ต้นฉบับก่อน)

```bash
bash scripts/security-scan.sh                 # secrets + sast + container
bash scripts/security-scan.sh secrets sast    # เลือกเฉพาะบางขั้น
ZAP_TARGET=http://localhost:8080 bash scripts/security-scan.sh dast   # ต้องเปิดสแต็กไว้ก่อน
```

- ต้องมีแค่ Docker ใช้ได้บน Windows ผ่าน Git Bash
- ผลอยู่ใน `security-reports/` ซึ่งต้องอยู่ใน `.gitignore` **ห้าม commit และห้ามวางรายงานในที่สาธารณะ**
- ปรับ `IMAGES` ใน `.security-scan.conf` ให้ตรงกับ Dockerfile ที่ ship จริงของโปรเจกต์
