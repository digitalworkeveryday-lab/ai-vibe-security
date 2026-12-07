#!/usr/bin/env bash
# rollback.sh — กลับไปเวอร์ชันก่อนหน้า (previous_tag) ด้วยคำสั่งเดียว
set -euo pipefail
cd "$(dirname "$0")/.."

STATE=.deploy
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:${APP_PORT:-8080}/healthz}"
PREV="$(cat "$STATE/previous_tag" 2>/dev/null || true)"
CURRENT="$(cat "$STATE/current_tag" 2>/dev/null || true)"
[[ -n "$PREV" ]] || { echo "ไม่มี previous_tag — ยัง rollback ไม่ได้" >&2; exit 1; }
log() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" | tee -a "$STATE/history.log"; }

# รัน docker compose up แบบเงียบ แต่ถ้าพังให้แสดงข้อความ error (ไม่งั้น set -e จะหยุดโดยไม่บอกสาเหตุ)
compose_up() {
  local out
  if ! out="$(IMAGE_TAG="$1" docker compose up -d --quiet-pull 2>&1)"; then
    echo "$out" >&2
    echo "❌ docker compose up ไม่สำเร็จ (ดูข้อความด้านบน) — Docker Desktop เปิดอยู่ไหม / port ${APP_PORT:-8080} ว่างไหม" >&2
    return 1
  fi
}

log "manual rollback $CURRENT → $PREV"
compose_up "$PREV"
for i in $(seq 1 20); do
  if curl -fsS --max-time 2 "$HEALTH_URL" >/dev/null 2>&1; then
    echo "$PREV" > "$STATE/current_tag"
    echo "$CURRENT" > "$STATE/previous_tag"   # สลับกัน: rollback ซ้ำ = กลับไปเวอร์ชันเดิม
    log "rollback $PREV OK"
    exit 0
  fi
  sleep 1
done
log "rollback $PREV FAILED: health check ไม่ผ่าน"
exit 1
