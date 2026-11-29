---
name: ffmpeg-reels
description: ffmpeg 로 릴스/숏폼 후처리 — 가로→세로(1080x1920) 변환, 배경음악 믹스, 한글 자막 굽기, 이어붙이기, 썸네일, 업로드용 압축, 프레임 추출 검수. 렌더된 영상을 손볼 때 사용.
---

# ffmpeg 릴스 도구

스크립트: `tools/reel.sh` (이 세션에서 6개 명령 모두 실행 검증 완료)

```
tools/reel.sh vertical 입력.mp4 출력.mp4                 # 흐린 배경으로 9:16 채움
tools/reel.sh bgm      입력.mp4 음악.mp3 출력.mp4 [0.25]  # 음악 루프, 영상 길이에 맞춤, 원본 오디오 있으면 믹스
tools/reel.sh subs     입력.mp4 자막.srt 출력.mp4 [폰트]  # 기본 Pretendard Bold (한글 확인됨)
tools/reel.sh concat   출력.mp4 a.mp4 b.mp4 ...           # 같은 코덱/해상도일 때 무손실 연결
tools/reel.sh thumb    입력.mp4 출력.jpg [초]
tools/reel.sh compress 입력.mp4 출력.mp4                  # H.264 high, CRF20, 30fps, AAC 48k, faststart
```

## 검수 (렌더 후 항상)
프레임 여러 장을 한 이미지로 모아서 Read 도구로 확인:
```
for t in 1 3 5 7; do ffmpeg -loglevel error -y -ss $t -i out.mp4 -frames:v 1 -vf scale=360:-1 f_$t.png; done
ffmpeg -loglevel error -y -i f_1.png -i f_3.png -i f_5.png -i f_7.png -filter_complex hstack=4 grid.png
```

## 자주 쓰는 한 줄
- 길이/해상도 확인: `ffprobe -v error -show_entries format=duration:stream=width,height -of csv=p=0 x.mp4`
- 앞부분 자르기(무손실): `ffmpeg -ss 2 -i in.mp4 -c copy out.mp4`
- 무음 구간 제거는 Remotion `remotion-markup/silence-detection.md` 참고
- 음성 → 자막(SRT) 생성은 Remotion `remotion-captions` 스킬(whisper.cpp) 참고
