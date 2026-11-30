#!/usr/bin/env bash
# 경제 동화(늑대와 벽돌) 배경음악 — Liborio Conti "Classical Suspense I + II" 를 이어 붙인다.
# 라이선스: 상업 이용 무료, 음원 재배포 금지 → 저장소에 넣지 않고 이 스크립트로 받는다.
set -euo pipefail
OUT="$(cd "$(dirname "$0")/.." && pwd)/remotion/public/trust"
TMP="$(mktemp -d)"
B=https://www.no-copyright-music.com/wp-content/uploads/2021/09
curl -sSL -o "$TMP/a.mp3" "$B/01-Classical-Suspense-I.mp3"
curl -sSL -o "$TMP/b.mp3" "$B/02-Classical-Suspense-II.mp3"
ffmpeg -loglevel error -y -ss 1.0 -to 35.5 -i "$TMP/a.mp3" -ss 2.0 -to 37.5 -i "$TMP/b.mp3" -ss 5.0 -to 16.5 -i "$TMP/a.mp3" \
  -filter_complex "[0:a][1:a]acrossfade=d=1.5:c1=tri:c2=tri[ab];[ab][2:a]acrossfade=d=1.5:c1=tri:c2=tri,afade=t=out:st=75.0:d=3[o]" -map "[o]" -b:a 192k "$OUT/bgm_fable.mp3"
rm -rf "$TMP"
echo "ok: $OUT/bgm_fable.mp3"
