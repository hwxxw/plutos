# 파란 한 톤 정보 릴스 (BlueFx)

컴포지션 `BlueFx` — 1080×1920, 30fps. 렌더:

```
npx remotion render BlueFx out/blue-fx.mp4 \
  --browser-executable /opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
```

## 연출 원칙

- 해설은 3인칭 전지적 시점(사람 목소리 녹음). 화면 위 큰 글자 = 해설 문장.
- 물방울 캐릭터는 말하지 않는 등장인물. 표정·몸짓·기호(? ! 땀 반짝 하트 ♪ 생각풍선)로만 반응한다.
- 인물이 여러 명이면 같은 캐릭터를 색만 바꾼다: `blue`(주인공), `sky`(상대편), `indigo`(제3자).
- 색은 파랑 한 톤(theme.ts `P`) + 종이색. 돈도 파랑으로 그린다.
- 화면에 멈춘 요소가 없어야 한다: 캐릭터 숨쉬기·깜빡임·두리번, 물방울 꼭지 살랑임(이동 방향 반응),
  물체는 둥실·흔들림, 기계 불빛 깜빡임, 카메라도 미세하게 흔들림, 종이 질감 4프레임마다 1px.
- 인스타 안전 영역: 글자는 위 230~560px, 왼쪽 76px. 오른쪽 990px 너머와 아래 1600px 아래는 UI에 가린다.

## 파일

- `theme.ts` 팔레트·바닥선(FLOOR=1340)·움직임 함수(bob, sway, wig, pop, ramp)
- `Mascot.tsx` 캐릭터 리그 — 팔다리 회전, 꼭지 휘어짐(`motion` 함수로 위치 이력 전달), 반응 기호
- `Kinetic.tsx` 해설 글자 — `l`(기울인 보통) / `h`(굵게), `*단어*`는 파랑 강조
- `shapes.tsx` 사선 입체(Prism), 지폐, 동전, 칩, 상자, 알약 버튼
- `Paper.tsx` 종이 배경·바닥 띠·질감
- `FxReel.tsx` 환율 편(원고 `FX_BEATS`, 카메라 `CAM`, 장면 0~4, 효과음)

## 녹음을 받으면

1. `public/vo/` 에 넣고 `defaultProps` 의 `vo` 에 경로를 준다(배경음은 자동으로 작아짐).
2. 문장별 시작 시각에 맞춰 `FX_BEATS[].dur` 만 고치면 글자·장면·카메라·효과음이 함께 움직인다.

## 캐릭터 리그 다시 만들기

`python3 tools/mascot_rig.py` — `public/character/mascot.png` 를 팔·다리·몸통·입 레이어로 나누고
색별(blue/sky/indigo) 폴더에 저장한다. 색을 더하려면 스크립트의 `VARIANTS` 와 `Mascot.tsx` 의 `CAST` 에 추가.
