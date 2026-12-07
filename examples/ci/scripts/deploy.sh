#!/usr/bin/env bash
# deploy.sh <tag> — รันบน server (เรียกจาก GitHub Actions ผ่าน ssh)
# - จำ tag ปัจจุบันไว้เป็น previous_tag (ใช้ rollback)
# - ดึง image ตาม tag (git SHA) แล้ว docker compose up
# - รอ health check ถ้าไม่ผ่าน → rollback อัตโนมัติ แล้ว exit 1
set -euo pipefail

TAG="${1:?usage: deploy.sh <image-tag>}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR/.."                     # /opt/app
STATE_DIR=".deploy"
HEALTH_URL="${HEALTH_URL:-http://localhost:3000/healthz}"
mkdir -p "$STATE_DIR"

# ป้องกัน tag แปลก ๆ (กัน command injection ผ่าน argument)
[[ "$TAG" =~ ^[0-9a-f]{7,40}$ ]] || { echo "tag ไม่ถูกต้อง: $TAG" >&2; exit 1; }

CURRENT="$(cat "$STATE_DIR/current_tag" 2>/dev/null || true)"
if [[ -n "$CURRENT" && "$CURRENT" != "$TAG" ]]; then
  echo "$CURRENT" > "$STATE_DIR/previous_tag"
fi

echo "▶ deploy $TAG (ก่อนหน้า: ${CURRENT:-ไม่มี})"
export IMAGE_TAG="$TAG"                     # docker-compose.yml ใช้ image: ghcr.io/org/app:${IMAGE_TAG}
docker compose pull app
docker compose up -d --no-deps app

for i in $(seq 1 30); do
  if curl -fsS --max-time 10 "$HEALTH_URL" >/dev/null; then
    echo "$TAG" > "$STATE_DIR/current_tag"
    echo "$(date -Iseconds) deploy $TAG ok" >> "$STATE_DIR/history.log"
    echo "✅ deploy $TAG สำเร็จ"
    exit 0
  fi
  sleep 3
done

echo "❌ health check ไม่ผ่าน — rollback" >&2
echo "$(date -Iseconds) deploy $TAG FAILED" >> "$STATE_DIR/history.log"
"$SCRIPT_DIR/rollback.sh" || true
exit 1
