# LAB ONLY — ใช้ base image เก่าโดยเจตนา เพื่อให้ Trivy เจอช่องโหว่ระดับ OS
# (ของจริงควรใช้ node:22-alpine / distroless + pin digest + non-root user)
FROM node:22-bullseye

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

# ตั้งใจรันเป็น root (ไม่มี USER node) — Trivy config scan จะเตือน
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
