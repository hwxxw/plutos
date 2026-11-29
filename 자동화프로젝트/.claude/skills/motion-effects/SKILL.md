---
name: motion-effects
description: 텍스트 외 화면 요소(도형, 아이콘/로티, 차트, 3D, 파티클, 지도, 이미지/영상)와 움직임 효과(희귀 전환 339종, 모션블러, 라이트릭, 노이즈 흔들림, 경로 그리기, 글리치 등)를 Remotion 에서 무료로 쓰는 법. 모션그래픽을 풍부하게 만들거나 특이한 효과를 원할 때 사용.
---

# 모션 요소 & 효과 카탈로그 (Remotion, 모두 무료)

설치는 `cd remotion && npx remotion add <패키지>` (Remotion 버전에 맞춰 설치됨). 각 상세 사용법은 괄호 안 스킬 파일.

## 화면 요소
| 요소 | 패키지/방법 | 참고 |
| --- | --- | --- |
| 도형(원/별/다각형/하트/파이) | `@remotion/shapes` | remotion-markup |
| SVG 경로 그리기·모핑·경로 따라 이동 | `@remotion/paths` (evolvePath, interpolatePath, getPointAtLength) | remotion-markup |
| 로티 애니메이션(아이콘·캐릭터) | `@remotion/lottie` + lottie-web(MIT) | remotion-markup/lottie.md |
| 3D 오브젝트·카메라 | `@remotion/three` (three.js, MIT) | remotion-markup/3d.md |
| 차트(막대·원형·라인 성장) | 순수 SVG + interpolate/spring | remotion-markup |
| 지도·3D 지구 비행 | remotion-maps 스킬 (MapLibre 무료, Mapbox/MapTiler 는 키 필요) | remotion-maps |
| 오디오 시각화(이퀄라이저 바, 파형) | `@remotion/media-utils` visualizeAudio | remotion-markup/audio-visualization.md |
| GIF | `@remotion/gif` | remotion-markup/gifs.md |
| 텍스트 형광펜/마커 강조 | text-highlights | remotion-markup/text-highlights.md |
| 텍스트 크기 맞춤 | `@remotion/layout-utils` fitText | remotion-markup/measuring-text.md |
| 재사용 컴포넌트(타이틀·배경·차트·자막 스타일) | Remotion Elements | remotion-elements |

## 움직임/효과
| 효과 | 방법 |
| --- | --- |
| **희귀 GL 전환 339종** (유리 깨짐 Shatter, 잉크 번짐 InkBleed, 종이 찢기 PaperTear, 홀로그램, 글리치, 3D 큐브, 필름 번, 스플릿 플랩, 연기, 액체 채움…) | `@gl-transitions/remotion` 설치됨. TextReel 의 `"glTransitions": ["Shatter", ...]`. 목록 `gl-transitions/references/catalog.md`. 렌더 시 `--gl=swangle`(GPU 없음) |
| 기본 전환(slide/fade/wipe/flip/clockWipe/iris) | `@remotion/transitions` |
| 모션 블러(잔상) | `@remotion/motion-blur` (CameraMotionBlur, Trail) — remotion-markup/motion-blur.md |
| 빛샘(라이트 릭) | remotion-markup/light-leaks.md |
| 유기적 흔들림·떠다님·지글거림 | `@remotion/noise` noise2D/3D 를 위치·회전에 |
| 탄성/바운스 | `spring({ config: { damping 낮게 } })`, Easing.bezier |
| 색보정·필터 | remotion-markup/color-correction.md, CSS filter |
| 크롭/줌인 켄번스 | remotion-markup/cropping.md + interpolate scale |
| 배경 제거된 인물 합성 | remotion-markup/video-matting.md |
| HTML 을 캔버스로 그려 셰이더 적용 | remotion-markup/html-in-canvas.md |

## 희귀 효과 아이디어 (조합)
- 키네틱 타이포: 단어별 스프링 + noise 흔들림 + 강조 단어 motion-blur Trail
- 숫자 카운트업 + tick 효과음 + 끝에서 sparkle
- 로티 아이콘 + 경로 따라 이동(getPointAtLength) + 도착 시 impact
- 장면 전환마다 다른 GL 전환 + whoosh (TextReel sfx)
- 상품 사진 3장 → Cube/BookFlip/Shatter 로 넘기기

## 검증 상태
- GL 전환: 패키지 설치·타입검사 완료, 데모 `props/gl-effects-demo.json`.
- 나머지 패키지는 Remotion 공식 패키지/스킬 문서 기준 (이 프로젝트에선 아직 미설치 — 쓸 때 `npx remotion add`).
