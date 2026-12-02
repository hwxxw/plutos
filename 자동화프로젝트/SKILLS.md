# 스킬 목록

이 폴더(`자동화프로젝트/`)에서 Claude Code로 작업하면 아래 스킬이 자동으로 로드됩니다. 어디서 시작할지 모르겠으면 `video-automation`부터 보면 됩니다.

## 직접 작성한 스킬 (8개)
| 스킬 | 언제 쓰나 |
| --- | --- |
| `video-automation` | 진입점입니다. 어떤 도구를 쓸지 고르고, 텍스트에서 릴스까지 가는 기본 흐름을 안내합니다 |
| `marketing-reels` | 업종 정보로 훅/문제/해결/CTA 문구를 쓰고 props JSON을 만들 때 |
| `motion-effects` | 도형, 로티, 3D, 차트, 지도, 모션블러, 희귀 전환 같은 화면 요소와 움직임을 넣을 때 |
| `free-audio` | 효과음 합성, 무료 음원 라이선스 확인, 한국어 TTS, 자막 생성이 필요할 때 |
| `ffmpeg-reels` | 세로 변환, 배경음악, 자막 굽기, 이어붙이기, 압축, 프레임 검수를 할 때 |
| `after-effects-automation` | ExtendScript, nexrender, MOGRT로 에펙을 자동화할 때 |
| `premiere-automation` | 프리미어 UXP 플러그인이나 pymiere를 쓸 때 (공식 API 레퍼런스 포함) |
| `adobe-free-tools` | 에펙/프리미어 무료 스크립트와 플러그인을 찾을 때 (포함된 스크립트 42개 안내) |

## 공식 스킬
| 스킬 | 출처 |
| --- | --- |
| `gl-transitions` | gl-transitions (MIT), 전환효과 339종 카탈로그 |
| `remotion-*` 14개 | Remotion 공식 Agent Skills (best-practices, create, markup, render, captions, elements, maps, studio 등) |

## 함께 쓰는 도구
| 경로 | 내용 |
| --- | --- |
| `remotion/` | TextReel 템플릿, props 예시, 배치 렌더 |
| `tools/reel.sh` | ffmpeg 후처리 |
| `tools/sfx.sh` | 효과음 12종 합성 |
| `after-effects/vendor/` | 무료 에펙 스크립트 42개 (MIT) |
| `premiere/uxp-plugin/` | 프리미어 UXP 플러그인 예제 |
