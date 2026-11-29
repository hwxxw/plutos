# 자동화프로젝트

텍스트로 마케팅 영상과 모션그래픽 릴스를 만들고, Premiere Pro와 After Effects 작업을 자동화하는 작업 폴더입니다.
Claude Code로 이 폴더에서 작업하면 `.claude/skills/` 안의 스킬이 자동으로 로드됩니다. 전체 목록은 [SKILLS.md](SKILLS.md)에 있습니다.

## 구성
| 폴더 | 내용 | 검증 |
| --- | --- | --- |
| `remotion/` | 텍스트(JSON) → 1080x1920 모션그래픽 릴스 템플릿 `TextReel` | Linux에서 렌더 확인 |
| `after-effects/` | CSV 일괄 텍스트 교체 jsx, nexrender job 예시와 변환기 | JSON 생성만 확인 (AE 실행은 PC 필요) |
| `premiere/` | UXP 플러그인 예제(25.6+), pymiere 파이썬 예제 | 공식 API 문서와 대조 (실행은 PC 필요) |
| `tools/reel.sh` | ffmpeg 후처리: 세로 변환, BGM, 자막, 이어붙이기, 썸네일, 압축 | 6개 명령 실행 확인 |
| `tools/sfx.sh` | 효과음 12종을 직접 합성 (외부 음원 없음, 저작권 문제 없음) | 생성·음량 확인 |
| `after-effects/vendor/` | 무료 에펙 스크립트 42개 (ivg-design 38, Syria-Scripts 4, MIT) | 라이선스 확인 |
| GL 전환효과 | `@gl-transitions/remotion` 339종, props의 `glTransitions`에 이름 지정 | 타입검사 |
| `.claude/skills/` | 직접 작성한 스킬 8개, Remotion 공식 스킬 14개, gl-transitions 공식 스킬 | |
| `scripts/fetch-references.sh` | 참고 원본 저장소를 `references/`에 clone | |

## 빠른 시작 (릴스 만들기)
```bash
cd remotion
npm install
npm run dev                                # 브라우저 미리보기 (Remotion Studio)
node scripts/render-batch.mjs              # props/*.json 전부 → out/*.mp4
```
문구는 `remotion/props/*.json`에서 수정합니다. `*단어*`로 감싼 단어는 강조색으로 표시되고, `\n`은 줄바꿈입니다.

## 라이선스
Remotion은 개인 또는 직원 3명 이하 회사면 무료이고, 그 이상은 유료입니다.
Pretendard 폰트는 OFL이라 상업용으로 쓸 수 있습니다. nexrender는 MIT, pymiere는 GPL-3.0, Premiere UXP 문서 사본은 Apache-2.0입니다.
음원과 이미지는 별도로 상업용 라이선스를 확인해야 합니다.
