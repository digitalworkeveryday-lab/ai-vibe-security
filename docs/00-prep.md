# เตรียมเครื่องก่อนวันอบรม

ส่งเอกสารนี้ให้ผู้เรียนล่วงหน้า ทำให้เสร็จก่อนมาอบรม ใช้เวลาราว 30–45 นาที ส่วนใหญ่เป็นเวลาดาวน์โหลด

## ทุกคน (ช่วงเช้า)

| โปรแกรม | ใช้ทำอะไร | ตรวจว่าติดตั้งแล้ว |
|---|---|---|
| Git | clone repo | `git --version` |
| Node.js 22.5 ขึ้นไป (แนะนำ 24 LTS) | รันแอป lab | `node -v` |
| Docker Desktop | รัน OWASP ZAP, Trivy, Semgrep | `docker run --rm hello-world` |
| VS Code | แก้โค้ด | — |
| บัญชี Snyk (ฟรี) | สแกน dependency + โค้ด | `npm i -g snyk` แล้ว `snyk auth` |
| Claude Code (หรือผู้ช่วย AI ที่องค์กรอนุญาต) | ให้ AI อ่านผลสแกนและแก้ | `claude --version` |

ดึง image ไว้ก่อนเพื่อไม่ให้เน็ตในห้องอบรมช้า:

```bash
docker pull ghcr.io/zaproxy/zaproxy:stable
docker pull aquasec/trivy:latest
docker pull semgrep/semgrep:latest
docker pull zricethezav/gitleaks:latest
docker pull node:22-bullseye      # vuln-app แบบ Docker (ใช้ตอนสแกนด้วย ZAP)
docker pull node:22-alpine        # lab deploy + rollback ช่วงบ่าย
```

clone repo และทดลองรันแอป lab:

```bash
git clone https://github.com/nuttkku/ai-vibe-security.git
cd ai-vibe-security/labs/vuln-app
npm install
npm start          # เปิด http://127.0.0.1:3000 ต้องเห็นแบนเนอร์ "LAB ONLY"
```

## ผู้เข้าช่วงบ่าย (Advance) เพิ่มเติม

- ใช้ Claude Code มาแล้วอย่างน้อย 1 โปรเจกต์ รู้จัก `CLAUDE.md` และ `/` commands
- บัญชี GitHub (ใช้ Actions และ Environments)
- แอป Authenticator บนมือถือ (Google Authenticator / Microsoft Authenticator) ใช้ทดลอง 2FA

## ใช้ WSL (Ubuntu) แทน Docker Desktop

ใช้ได้ทุก lab ถ้าติดตั้ง Docker Engine และ Node.js **ใน Ubuntu เอง** (ไม่ใช่ docker ที่ Docker Desktop ฝากไว้ให้)

```bash
# ใน Ubuntu (WSL2) ที่เปิด systemd แล้ว (/etc/wsl.conf มี [boot] systemd=true)
curl -fsSL https://get.docker.com -o get-docker.sh && less get-docker.sh   # อ่านก่อนรัน
sudo sh get-docker.sh
sudo usermod -aG docker $USER        # แล้วปิด-เปิด terminal ใหม่
sudo systemctl enable --now docker
docker run --rm hello-world

# Node.js 24 ผ่าน nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc && nvm install 24
```

- ถ้าเคยลง Docker Desktop: ปิด Docker Desktop และปิด WSL integration ของ Ubuntu ก่อน (Settings → Resources → WSL integration) ไม่งั้นคำสั่ง `docker` จะชี้ไปที่ Docker Desktop
- clone repo ไว้ใน home ของ Ubuntu (`~/ai-vibe-security`) ไม่ใช่ใต้ `/mnt/c/...` จะเร็วกว่ามาก
- บน WSL ไม่ต้องใช้ `MSYS_NO_PATHCONV` และ `pwd -W` (คำสั่งในเอกสารใช้ได้ทั้งสองแบบ)
- ZAP ใน container ต้องเพิ่ม `--add-host=host.docker.internal:host-gateway` เพราะ Docker Engine บน Linux ไม่มีชื่อนี้ให้
- เปิดเว็บจาก browser บน Windows ที่ `http://localhost:<port>` ได้ตามปกติ (WSL2 forward ให้)

## Windows: กับดักที่เจอบ่อย

- ใช้ **Git Bash** รันคำสั่ง docker ที่มี `-v "$PWD:/src"` ถ้า path เพี้ยนให้ใส่ `MSYS_NO_PATHCONV=1` ข้างหน้าคำสั่ง
- ไฟล์ `.sh` ที่เป็น CRLF จะรันไม่ได้ (`$'\r': command not found`) ให้ตั้ง `.gitattributes` เป็น `*.sh text eol=lf`
- Docker Desktop ต้องเปิดค้างไว้ก่อนรันคำสั่ง docker

## ห้ามนำมา

- ข้อมูลผู้ป่วยจริง, dump ฐานข้อมูลจริง, รายงานสแกนของระบบจริง, password/key ของ server จริง
  ทุกอย่างใน workshop ใช้ข้อมูลสมมติ

---

[📚 สารบัญ](../README.md) · [09:00 ภัยไซเบอร์ →](01-threats-hospital.md)
