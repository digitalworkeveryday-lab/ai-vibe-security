#!/usr/bin/env bash
# build.sh <version> [--broken] — สร้าง image deploy-lab:<version>
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="${1:?usage: scripts/build.sh <version> [--broken]}"
[[ "$VERSION" =~ ^[A-Za-z0-9._-]{1,32}$ ]] || { echo "version ไม่ถูกต้อง: $VERSION" >&2; exit 1; }
BROKEN=0
[[ "${2:-}" == "--broken" ]] && BROKEN=1

docker build -q -t "deploy-lab:$VERSION" \
  --build-arg APP_VERSION="$VERSION" --build-arg BROKEN="$BROKEN" app >/dev/null
echo "✔ build deploy-lab:$VERSION$([[ $BROKEN == 1 ]] && echo ' (BROKEN)')"
