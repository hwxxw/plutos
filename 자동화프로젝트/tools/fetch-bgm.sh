#!/usr/bin/env bash
# 대신 릴스 배경음악 받기 — Liborio Conti (no-copyright-music.com)
# 라이선스: 개인·상업·클라이언트 프로젝트 사용 무료, 출처 표기 의무 없음, 음원 재배포·Content ID 등록 금지
# → 음원 파일은 저장소에 넣지 않고 이 스크립트로 받는다. https://www.no-copyright-music.com/license/
set -euo pipefail
OUT="$(cd "$(dirname "$0")/.." && pwd)/remotion/public/trust"
mkdir -p "$OUT"
B=https://www.no-copyright-music.com/wp-content/uploads/2021/09
TRACK=${1:-This-Is-My-Time-No-Copyright-Music.com-01-This-Is-My-Time}
START=${2:-97.21}   # 곡에서 쓸 시작 지점(초) — 힘 있는 구간부터 바로 시작
NAME=${3:-bgm}      # 출력 파일 이름 (public/trust/<NAME>.mp3)
DUR=${4:-60}        # 자를 길이(초)
curl -sSL -o "$OUT/bgm_full.mp3" "$B/$TRACK.mp3"
ffmpeg -loglevel error -y -ss "$START" -t "$DUR" -i "$OUT/bgm_full.mp3" -af "afade=t=in:d=0.02" -b:a 192k "$OUT/$NAME.mp3"
rm -f "$OUT/bgm_full.mp3"
echo "ok: $OUT/$NAME.mp3 ($TRACK from ${START}s)"
# 사용 예: tools/fetch-bgm.sh UpbeatInspiration 33.0267 bgm_pulse   (DaishinPulse 용, 120.06BPM 드롭 지점)
# 스페이스X 편: tools/fetch-bgm.sh On-The-Edge-No-Copyright-Music.com-01-On-The-Edge 6 bgm_spacex 122
