#!/usr/bin/env bash
# ffmpeg 기반 릴스 후처리 도구 모음. ffmpeg 필요 (Windows: winget install ffmpeg / Mac: brew install ffmpeg)
# 사용법:
#   tools/reel.sh vertical  입력.mp4 출력.mp4            # 가로영상 → 1080x1920 (흐린 배경 채움)
#   tools/reel.sh bgm       입력.mp4 음악.mp3 출력.mp4 [볼륨=0.25]   # 배경음악 깔기 (원본 오디오 유지, 영상 길이에 맞춤)
#   tools/reel.sh subs      입력.mp4 자막.srt 출력.mp4  [폰트파일]    # 자막 영상에 굽기
#   tools/reel.sh concat    출력.mp4 a.mp4 b.mp4 ...     # 여러 영상 이어붙이기 (같은 해상도/코덱 전제)
#   tools/reel.sh thumb     입력.mp4 출력.jpg [초=1]     # 썸네일 추출
#   tools/reel.sh compress  입력.mp4 출력.mp4            # 인스타/틱톡 업로드용 H.264 재인코딩
set -euo pipefail
cmd=${1:-}; shift || true
DIR="$(cd "$(dirname "$0")" && pwd)"
DEFAULT_FONT="$DIR/../remotion/public/fonts/Pretendard-Bold.woff2"

case "$cmd" in
  vertical)
    ffmpeg -y -i "$1" -filter_complex \
      "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:5[bg];[0:v]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuv420p" \
      -c:a copy "$2" ;;
  bgm)
    vol=${4:-0.25}
    if ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$1" | grep -q .; then
      ffmpeg -y -i "$1" -stream_loop -1 -i "$2" -filter_complex \
        "[1:a]volume=$vol[m];[0:a][m]amix=inputs=2:duration=first:dropout_transition=0[a]" \
        -map 0:v -map "[a]" -c:v copy -c:a aac -shortest "$3"
    else
      ffmpeg -y -i "$1" -stream_loop -1 -i "$2" -filter_complex "[1:a]volume=$vol[a]" \
        -map 0:v -map "[a]" -c:v copy -c:a aac -shortest "$3"
    fi ;;
  subs)
    font=${4:-$DEFAULT_FONT}
    fontdir=$(dirname "$font")
    ffmpeg -y -i "$1" -vf "subtitles='$2':fontsdir='$fontdir':force_style='FontName=Pretendard,FontSize=14,Bold=1,Outline=2,Alignment=2,MarginV=60'" -c:a copy "$3" ;;
  concat)
    out=$1; shift
    list=$(mktemp); for f in "$@"; do echo "file '$(realpath "$f")'" >> "$list"; done
    ffmpeg -y -f concat -safe 0 -i "$list" -c copy "$out"; rm -f "$list" ;;
  thumb)
    ffmpeg -y -ss "${3:-1}" -i "$1" -frames:v 1 -q:v 2 "$2" ;;
  compress)
    ffmpeg -y -i "$1" -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -profile:v high -r 30 -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$2" ;;
  *)
    sed -n 2,10p "$0"; exit 1 ;;
esac
