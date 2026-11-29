---
name: video-automation
description: 자동화프로젝트의 진입점. 텍스트로 마케팅 영상·모션그래픽 릴스를 만들거나, Premiere Pro / After Effects 작업을 자동화할 때 어떤 도구를 쓸지 고르고 이 프로젝트의 파일 위치를 알려준다. 영상 제작·릴스·숏폼·광고 영상·프리미어·에펙 관련 요청이면 먼저 읽는다.
---

# 영상 자동화 라우터

## 도구 선택 (기본값: Remotion)

| 상황 | 쓸 것 | 위치 |
| --- | --- | --- |
| 텍스트/JSON → 모션그래픽 릴스·광고 영상, 대량 생산, 서버/클라우드 렌더 | **Remotion** (React) | `remotion/`, 스킬 `remotion-*` |
| 이미 가진 .aep 템플릿에 텍스트·이미지 바꿔 대량 렌더 | **After Effects + nexrender** | `after-effects/`, 스킬 `after-effects-automation` |
| 촬영 원본 컷편집·시퀀스 생성·내보내기 자동화 | **Premiere Pro UXP 플러그인** (25.6+) | `premiere/`, 스킬 `premiere-automation` |
| 세로 변환, 배경음악, 자막 굽기, 이어붙이기, 압축 | **ffmpeg** | `tools/reel.sh`, 스킬 `ffmpeg-reels` |
| 대본·문구·구성 짜기 | 마케팅 공식 | 스킬 `marketing-reels` |
| 효과음·배경음악·내레이션(TTS)·자막 | 합성 효과음 + 무료 출처 | `tools/sfx.sh`, 스킬 `free-audio` |
| 도형·로티·3D·차트·희귀 전환(339종)·모션블러 | Remotion 패키지 + gl-transitions | 스킬 `motion-effects`, `gl-transitions` |
| 에펙/프리미어 무료 스크립트·플러그인 | 포함된 MIT 스크립트 42개 + 카탈로그 | `after-effects/vendor/`, 스킬 `adobe-free-tools` |

판단 근거:
- Remotion 은 Adobe 앱/구독 없이 Linux 클라우드에서도 렌더된다. 이 세션 환경에서 실제 렌더 검증 완료.
- Adobe 앱(Premiere/AE)은 Windows/Mac 에서만 돈다. 클라우드 세션에서는 코드 작성까지만 가능하고 실행 검증은 사용자 PC 에서 해야 한다.
- AE 에서 만든 모션은 MOGRT(.mogrt)로 내보내 Premiere 에 `insertMogrtFromPath` 로 넣을 수 있다 (두 앱 연결 고리).

## 표준 파이프라인 (텍스트 → 릴스)

1. `marketing-reels` 스킬로 훅/문제/해결/CTA 구조의 문구 작성
2. 문구를 `remotion/props/<이름>.json` 으로 저장 (스키마: `remotion/src/reel/schema.ts`, `*단어*` = 강조색)
3. 렌더: `cd remotion && node scripts/render-batch.mjs props/<이름>.json`
   - 클라우드 컨테이너에서는 `REMOTION_BROWSER=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell` 를 앞에 붙인다 (경로는 `ls /opt/pw-browsers` 로 확인)
4. 후처리: `tools/reel.sh bgm|subs|compress ...`
5. 결과 프레임을 ffmpeg 로 뽑아 눈으로 확인 후 전달

## 라이선스 메모 (사업용이므로 중요)
- Remotion: 개인/직원 3명 이하 영리회사는 무료, 4명 이상은 회사 라이선스 필요 (`remotion-license` 스킬).
- Pretendard 폰트: SIL OFL 1.1 — 상업 사용 가능.
- nexrender: MIT. pymiere: GPL-3.0 (배포하는 제품에 넣으면 GPL 의무 발생, 내부 사용은 무관).
- Premiere UXP API 문서 사본: Apache-2.0.
- 배경음악·이미지·영상 소스는 별도로 상업 라이선스를 확인해야 한다. 출처 불명 음원 사용 금지.

## 참고 원본 다시 받기
`scripts/fetch-references.sh` 가 참고 저장소들을 `references/`(git 제외)에 clone 한다.
