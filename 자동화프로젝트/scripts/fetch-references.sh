#!/usr/bin/env bash
# 참고 원본 저장소를 references/ 에 받는다 (git 에는 올리지 않음)
set -euo pipefail
cd "$(dirname "$0")/.." && mkdir -p references && cd references
for r in remotion-dev/skills remotion-dev/remotion inlife/nexrender qmasingarbe/pymiere \
         motion-canvas/motion-canvas docsforadobe/after-effects-scripting-guide \
         docsforadobe/premiere-scripting-guide AdobeDocs/uxp-premiere-pro; do
  d=${r//\//_}
  if [ -d "$d" ]; then git -C "$d" pull -q --depth 1; else git clone -q --depth 1 "https://github.com/$r.git" "$d"; fi
  echo "✓ $r"
done
