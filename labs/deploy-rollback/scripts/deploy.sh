#!/usr/bin/env bash
# deploy.sh <version>
#  1) จด tag ที่รันอยู่ไว้เป็น previous_tag
#  2) docker compose up ด้วย tag ใหม่
#  3) health check ~20 วินาที — ไม่ผ่าน = rollback อัตโนมัติ แล้ว exit 1
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="${1:?usage: scripts/deploy.sh <version>}"
[[ "$VERSION" =~ ^[A-Za-z0-9._-]{1,32}$ ]] || { echo "version ไม่ถูกต้อง: $VERSION" >&2; exit 1; }
docker image inspect "deploy-lab:$VERSION" >/dev/null 2>&1 || { echo "ไม่มี image deploy-lab:$VERSION — รัน scripts/build.sh $VERSION ก่อน" >&2; exit 1; }

STATE=.deploy
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:${APP_PORT:-8080}/healthz}"
mkdir -p "$STATE"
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

CURRENT="$(cat "$STATE/current_tag" 2>/dev/null || true)"
OLD_PREV="$(cat "$STATE/previous_tag" 2>/dev/null || true)"
if [[ -n "$CURRENT" && "$CURRENT" != "$VERSION" ]]; then
  echo "$CURRENT" > "$STATE/previous_tag"
fi

log "deploy $VERSION (ก่อนหน้า: ${CURRENT:-ไม่มี})"
compose_up "$VERSION"

for i in $(seq 1 20); do
  if curl -fsS --max-time 2 "$HEALTH_URL" >/dev/null 2>&1; then
    echo "$VERSION" > "$STATE/current_tag"
    log "deploy $VERSION OK (health check ผ่านใน ${i}s)"
    exit 0
  fi
  sleep 1
done

log "deploy $VERSION FAILED: health check ไม่ผ่านใน 20s"
if [[ -n "$CURRENT" ]]; then
  log "auto rollback → $CURRENT"
  compose_up "$CURRENT"
  echo "$CURRENT" > "$STATE/current_tag"
  # เวอร์ชันที่พังไม่นับเป็น "ก่อนหน้า" — คืน previous_tag เดิม
  if [[ -n "$OLD_PREV" ]]; then echo "$OLD_PREV" > "$STATE/previous_tag"; else rm -f "$STATE/previous_tag"; fi
  for i in $(seq 1 20); do
    if curl -fsS --max-time 2 "$HEALTH_URL" >/dev/null 2>&1; then log "rollback $CURRENT OK"; exit 1; fi
    sleep 1
  done
  log "rollback $CURRENT ก็ไม่ผ่าน health check — ต้องให้คนเข้าไปดู"
else
  log "ไม่มีเวอร์ชันก่อนหน้าให้ rollback"
fi
exit 1
