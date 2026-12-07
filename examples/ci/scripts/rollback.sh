#!/usr/bin/env bash
# rollback.sh [tag] — ย้อนกลับไปเวอร์ชันก่อนหน้า (หรือ tag ที่ระบุ)
# หมายเหตุ: ย้อนได้เฉพาะ "โค้ด/image" — ถ้า migration ฐานข้อมูลย้อนไม่ได้ ต้องมีแผนแยก
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR/.."
STATE_DIR=".deploy"
HEALTH_URL="${HEALTH_URL:-http://localhost:3000/healthz}"

TARGET="${1:-$(cat "$STATE_DIR/previous_tag" 2>/dev/null || true)}"
[[ -n "$TARGET" ]] || { echo "ไม่มี previous_tag — ย้อนกลับไม่ได้" >&2; exit 1; }
[[ "$TARGET" =~ ^[0-9a-f]{7,40}$ ]] || { echo "tag ไม่ถูกต้อง: $TARGET" >&2; exit 1; }

echo "↩ rollback ไป $TARGET"
export IMAGE_TAG="$TARGET"
docker compose up -d --no-deps app          # image เดิมยังอยู่ในเครื่อง ไม่ต้อง pull

for i in $(seq 1 30); do
  if curl -fsS --max-time 10 "$HEALTH_URL" >/dev/null; then
    echo "$TARGET" > "$STATE_DIR/current_tag"
    echo "$(date -Iseconds) rollback $TARGET ok" >> "$STATE_DIR/history.log"
    echo "✅ rollback สำเร็จ ($TARGET)"
    exit 0
  fi
  sleep 3
done
echo "❌ rollback แล้วยัง health check ไม่ผ่าน — แจ้งผู้ดูแลระบบทันที" >&2
exit 1
