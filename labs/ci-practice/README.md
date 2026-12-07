# Lab: CI/CD บน GitHub (ลงมือทำ ~20 นาที)

โปรเจกต์ตั้งต้นสำหรับฝึก CI/CD แต่ละคนนำไปสร้างเป็น repo ของตัวเองบน GitHub
โค้ดเป็นตัวอย่างงานสาธารณสุขขนาดเล็ก ใช้ข้อมูลสมมติทั้งหมด ไม่ต้องติดตั้ง package ใด ๆ

| ไฟล์ | คืออะไร |
|---|---|
| `src/thai-id.js` | ตรวจ checksum เลขบัตรประชาชน 13 หลัก + ปิดบังเลขก่อนแสดง |
| `src/access.js` | `canAccessPatient(user, patient)`: doctor = แพทย์เจ้าของไข้, nurse = ward เดียวกัน, admin = ไม่เห็นข้อมูลผู้ป่วย |
| `test/*.test.js` | test ด้วย `node:test` (`npm test`) |
| `scripts/lint.js` | lint แบบไม่ต้องติดตั้ง: `node --check` ทุกไฟล์ (`npm run lint`) |
| `.github/workflows/ci.yml` | ทุก push/PR: job **test** (lint + test) และ job **secrets** (gitleaks) |
| `.github/workflows/deploy-demo.yml` | push เข้า main: deploy จำลองไป **staging** แล้ว **production** (พิมพ์ SHA เท่านั้น ไม่มี server จริง) |

**ต้องมี:** บัญชี GitHub, Git, Node.js 22 ขึ้นไป (ไม่บังคับ: GitHub CLI `gh`)

> **ใช้ repo แบบ public สำหรับ lab นี้**
> บัญชี GitHub Free ใช้ Rulesets (C2) และ Required reviewers ของ Environment (C4) กับ repo private ไม่ได้ (Rulesets บน private ต้องใช้ Pro/Team ขึ้นไป ส่วน Required reviewers บน private ต้องใช้ Enterprise — [GitHub docs](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments))
> โปรเจกต์นี้ไม่มีความลับและไม่มีข้อมูลจริง จึงเป็น public ได้
> **งานจริงของหน่วยงานที่มีข้อมูลผู้ป่วยหรือข้อมูลภายใน ต้องเป็น private เสมอ**

---

## C1 · สร้าง repo ของตัวเองแล้ว push (5 นาที)

copy โฟลเดอร์นี้ออกมานอก repo อบรมก่อน แล้วเริ่ม Git ใหม่

```bash
cp -r labs/ci-practice ~/ci-practice
cd ~/ci-practice
npm test                 # ต้องผ่าน 11 test
git init -b main
git add .
git commit -m "start ci-practice"
```

**ทางที่ 1: GitHub CLI**

```bash
gh repo create ci-practice --public --source . --push
```

**ทางที่ 2: หน้าเว็บ GitHub**

1. github.com → ปุ่ม **+** มุมขวาบน → **New repository**
2. Repository name `ci-practice` · เลือก **Public** · **ไม่ต้อง** ติ๊ก Add README / .gitignore / license
3. **Create repository** แล้วรันคำสั่งที่หน้าเว็บแสดง:

```bash
git remote add origin https://github.com/<ชื่อบัญชี>/ci-practice.git
git push -u origin main
```

เปิดแท็บ **Actions** ใน repo

**ผลที่ควรเห็น:** workflow **ci** มีวงกลมเขียว ✓ ทั้ง job `test` และ `secrets` · workflow **deploy-demo** รันผ่านทั้ง `staging` และ `production` (ยังไม่มีใครต้องอนุมัติ เพราะยังไม่ได้ตั้ง)

**ถ้าไม่เป็นแบบนี้**
- ไม่มี workflow ขึ้นเลย: ตรวจว่าโฟลเดอร์ `.github/` ถูก copy มาด้วย (`ls -a`) และ push ขึ้น branch `main`
- job `test` แดงที่ `npm ci`: ต้องมีไฟล์ `package-lock.json` ใน commit
- job `secrets` แดงเรื่อง license: เกิดเฉพาะ repo ที่เป็นของ **organization** (บัญชีส่วนตัวไม่ต้องใช้) ให้ใช้ job สำรองในหัวข้อ [gitleaks แบบไม่ใช้ action](#gitleaks-แบบไม่ใช้-action)
- push แล้วถามรหัสผ่าน: GitHub ไม่รับรหัสผ่านบัญชีแล้ว ใช้ `gh auth login` หรือ Personal Access Token

---

## C2 · บังคับให้ทุกอย่างผ่าน PR และ test (6 นาที)

### ตั้ง Ruleset

1. ใน repo → **Settings** → เมนูซ้าย **Rules** → **Rulesets** → **New ruleset** → **New branch ruleset**
2. **Ruleset name:** `protect-main` · **Enforcement status:** `Active`
3. **Target branches** → **Add target** → **Include default branch**
4. ติ๊ก **Restrict deletions** และ **Block force pushes**
5. ติ๊ก **Require a pull request before merging** (Required approvals ปล่อย `0` ได้ เพราะทำคนเดียว ในงานจริงตั้ง 1 ขึ้นไป)
6. ติ๊ก **Require status checks to pass** → **Add checks** → พิมพ์ `test` เลือก, พิมพ์ `secrets` เลือก
7. **Create**

### ลองทำ PR ที่ทำให้ test พัง

แก้ `src/access.js` ให้พยาบาลเห็นผู้ป่วยทุก ward (บั๊กสิทธิ์แบบที่เจอบ่อย) โดยเปลี่ยนบรรทัดนี้

```js
      return Boolean(user.ward) && patient.ward === user.ward;
```

เป็น

```js
      return true;
```

```bash
git switch -c bug/nurse-all-wards
git commit -am "nurse can see all wards"
git push -u origin bug/nurse-all-wards
```

แล้วเปิด PR (หน้า repo จะมีปุ่ม **Compare & pull request** หรือใช้ `gh pr create --fill`)

**ผลที่ควรเห็น:** ใน PR job `test` แดง ✗ ที่ test "พยาบาลต่าง ward เข้าถึงไม่ได้" และปุ่ม **Merge pull request** กดไม่ได้ (ขึ้นว่า required status check ไม่ผ่าน) ลอง `git push` ตรงเข้า `main` ก็จะถูกปฏิเสธ

จบขั้นนี้: ปิด PR นี้ทิ้ง (**Close pull request**) แล้วกลับไป `git switch main`

**ถ้าไม่เป็นแบบนี้**
- ค้นหา check `test` ใน Ruleset ไม่เจอ: check ต้องเคยรันอย่างน้อย 1 ครั้งก่อน (ทำ C1 ให้เขียวก่อน) และต้องพิมพ์ชื่อ job ให้ตรง
- PR merge ได้ทั้งที่ test แดง: Enforcement status ยังเป็น `Disabled`/`Evaluate` หรือ target branch ไม่ใช่ `main`
- หน้า Rulesets บอกว่าต้อง upgrade: repo เป็น private บนบัญชี Free ให้เปลี่ยนเป็น public (Settings → General → Danger Zone → Change visibility)

---

## C3 · gitleaks จับ secret ที่หลุดเข้า commit (5 นาที)

สร้างไฟล์ที่มี AWS key **ปลอม** (ไม่ใช่ key จริง แต่รูปแบบตรงกับที่ gitleaks ตรวจ) คำสั่งนี้ต่อข้อความ 2 ท่อนเข้าด้วยกันตอนรัน เพื่อไม่ให้ key ปลอมนี้อยู่ใน repo อบรม

```bash
git switch -c feat/aws-upload
printf 'const AWS_ACCESS_KEY_ID = "%s%s";\nmodule.exports = { AWS_ACCESS_KEY_ID };\n' AKIA Z7FAKE2LAB4KKN6Q > src/config.js
git add src/config.js
git commit -m "add upload config"
git push -u origin feat/aws-upload
gh pr create --fill        # หรือเปิด PR ผ่านหน้าเว็บ
```

**ผลที่ควรเห็น:** job `secrets` แดง ✗ เปิด log จะเห็น `RuleID: aws-access-token` และไฟล์ `src/config.js` · PR merge ไม่ได้

ลอง "แก้" ด้วยการลบไฟล์แล้ว push อีก commit

```bash
git rm src/config.js && git commit -m "remove key" && git push
```

**ผลที่ควรเห็น:** `secrets` **ยังแดง** เพราะ gitleaks ตรวจทุก commit ใน PR และ key ยังอยู่ใน commit ก่อนหน้า

**บทเรียน (คุยกัน 2 นาที)**
1. ลบไฟล์ไม่ได้ทำให้ key หายจาก Git history ใครก็ checkout commit เก่าได้
2. ถ้าเป็น key จริง ขั้นแรกคือ **rotate (ยกเลิกแล้วออก key ใหม่) ทันที** ที่ผู้ให้บริการ ถือว่า key นั้นหลุดแล้ว
3. แล้วค่อยล้าง history (ปิด PR นี้, สร้าง branch ใหม่จาก `main` ที่ไม่มี commit นั้น หรือใช้ `git filter-repo` ถ้าหลุดเข้า main ไปแล้ว)
4. ป้องกันตั้งแต่ต้น: ใช้ env var + `.env` ที่อยู่ใน `.gitignore` และติดตั้ง gitleaks เป็น pre-commit

จบขั้นนี้: ปิด PR แล้ว `git switch main`

**ถ้าไม่เป็นแบบนี้**
- `git push` ถูก GitHub ปฏิเสธพร้อมข้อความ **push protection**: GitHub secret scanning จับได้ก่อนถึง CI ซึ่งเป็นอีกชั้นของการป้องกันเหมือนกัน (ไม่ต้องกด bypass) ดูผลของ gitleaks แทนด้วยการรันบนเครื่อง:
  `docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:v8.30.1 git /repo -v` (Git Bash บน Windows ใส่ `MSYS_NO_PATHCONV=1` ข้างหน้า และใช้ `"$(pwd -W):/repo"`)
- `secrets` เขียว: ตรวจว่า key พิมพ์ครบ 20 ตัวอักษร (`AKIA` + 16 ตัว) และเปิด PR แล้ว (ไม่ใช่แค่ push branch)

---

## C4 · ต้องมีคนกดอนุมัติก่อนขึ้น production (4 นาที)

1. **Settings** → **Environments** → คลิก **production** (ถูกสร้างอัตโนมัติตอน C1 ถ้าไม่มีให้กด **New environment** ตั้งชื่อ `production`)
2. ติ๊ก **Required reviewers** → ใส่ชื่อบัญชีของตัวเอง (งานจริงใส่หัวหน้าทีม/ผู้รับผิดชอบระบบ)
3. ตรวจว่า **Prevent self-review** ไม่ได้ติ๊ก (lab นี้เราอนุมัติงานตัวเอง งานจริงควรติ๊ก)
4. **Deployment branches and tags** → เลือก **Selected branches and tags** → **Add deployment branch or tag rule** → `main`
5. **Save protection rules**

ทำให้เกิด deploy ใหม่ด้วย PR เล็ก ๆ ที่ test ผ่าน:

```bash
git switch main && git pull
git switch -c chore/comment
echo "// deploy test" >> src/thai-id.js
git commit -am "trigger deploy" && git push -u origin chore/comment
gh pr create --fill
```

รอ `test` และ `secrets` เขียว → **Merge pull request** → ไปแท็บ **Actions** → workflow **deploy-demo**

**ผลที่ควรเห็น:** `staging` รันผ่านทันที · `production` ขึ้นสถานะ **Waiting** พร้อมปุ่ม **Review deployments** → ติ๊ก production → **Approve and deploy** → job รันและพิมพ์ SHA กับชื่อคนที่ทำให้ workflow รัน (ไม่ใช่ผู้อนุมัติเสมอไป) · ชื่อผู้อนุมัติและเวลาดูได้ที่หน้า run นั้น และหน้า **Environments** / **Deployments**

**ถ้าไม่เป็นแบบนี้**
- `production` รันเลยไม่รอ: ยังไม่ได้บันทึก Required reviewers หรือชื่อ environment ในไฟล์กับใน Settings ไม่ตรงกัน
- ไม่มีตัวเลือก Required reviewers: repo เป็น private บนบัญชี Free (ดูหมายเหตุด้านบน)
- ไม่มีปุ่ม Approve: บัญชีที่ login ไม่ได้อยู่ในรายชื่อ reviewer หรือติ๊ก Prevent self-review ไว้

---

## Bonus · ให้ Claude Code เขียน test เพิ่มแล้วเปิด PR

```bash
git switch main && git pull && git switch -c test/access-edge-cases
claude
```

prompt ตัวอย่าง:

```
อ่าน src/access.js และ test/access.test.js
เขียน test เพิ่มสำหรับกรณีขอบ เช่น user ไม่มี role, doctor ที่ไม่มี username,
nurse ที่ไม่มี ward, patient เป็น null, role ที่ไม่รู้จัก
ห้ามแก้ src/ ถ้าเจอ test ที่ไม่ผ่านให้บอกก่อนว่าเป็นบั๊กหรือ test ผิด
รัน npm test ให้ผ่าน แล้วสรุปว่าเพิ่ม test อะไรบ้าง
```

ตรวจ diff เอง แล้ว commit, push, เปิด PR และดูว่า CI เขียว

**ผลที่ควรเห็น:** test เพิ่มขึ้น, `src/` ไม่ถูกแก้, PR ผ่าน `test` และ `secrets`

---

## gitleaks แบบไม่ใช้ action

ถ้า repo เป็นของ organization แล้ว `gitleaks/gitleaks-action` ขอ license ให้แทน step `uses: gitleaks/gitleaks-action@...` (และ `env:` ของมัน) ใน `.github/workflows/ci.yml` ด้วย step นี้ ซึ่งรัน gitleaks CLI ตรวจทั้ง history ของ repo (repo เล็กใช้เวลาไม่กี่วินาที)

```yaml
      - name: gitleaks (CLI)
        run: docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:v8.30.1 git /repo --redact -v
```

## เคลียร์หลังจบ lab

repo นี้เป็นของคุณ เก็บไว้ฝึกต่อได้ หรือลบที่ **Settings** → **General** → **Danger Zone** → **Delete this repository**
