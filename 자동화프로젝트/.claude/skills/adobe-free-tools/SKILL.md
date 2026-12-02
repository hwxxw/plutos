---
name: adobe-free-tools
description: After Effects / Premiere Pro 용 무료 스크립트·확장·플러그인·프리셋 카탈로그와 이 프로젝트에 포함된 무료 에펙 스크립트 42개 사용법. 에펙/프리미어에서 특정 효과나 작업을 무료 도구로 하고 싶을 때 사용.
---

# Adobe 무료 도구 카탈로그

검증 표기: [포함] 이 저장소에 소스 포함·라이선스 확인 / [확인] 저장소 LICENSE 직접 확인 / [목록] 큐레이션 목록(awesome-ae, CC0) 기준 — 무료 여부는 사이트에서 재확인

## After Effects — 이 저장소에 포함된 스크립트 [포함] (MIT)
위치 `after-effects/vendor/`. AE: File > Scripts > Run Script File 로 실행, 또는 ScriptUI Panels 폴더에 복사.
- **ivg-design-AE/** (38개)
  - animation: 2-3_IK_Rigger, PathMaster(경로 따라 이동·루프), Linearizer, Limb-a-tron
  - composition: Guiderator, Slidotron_16x9 / **Slidotron_9x16**(세로 슬라이드 리빌), **Verticalizer**(가로→세로 분할 컴프)
  - effects: ChromaBlenderizer(색 램프), **sfxMaster**(VO/SFX/음악 3채널 믹스), **BurstMate**(방사형 스트로크 버스트), **Sync-o-tron**(아무 속성이나 오디오 반응)
  - keyframes: **Elast-o-matic**(탄성/바운스), KeyBot, KeyCloneMatic, Valuatron
  - layers: Controllerizer, Opac-o-bot, Reseterator, NullBot, Parent-o-bot, Rectangulator, OrderMaster, **SubtitleForge**(자막 박스 리그), **TextMate**(단어 강조 애니메이터), TimeWarp-a-tron
  - paths: Centralizer, VertexMaster, **Distributron**(경로 위 배치), Originator, Trace-o-matic
  - utilities: Iteratron, **RandoMatic**, **Triminator**(Trim Paths 드로잉)
  - 원문 설명: `README.upstream.md`
- **syria-scripts/** (4개): SY_TextSplitter(줄/단어/글자 분리), SY_Proximity(근접 반응 애니메이션), SY_Highlight(텍스트 하이라이트 자동), SY_Sequence

## After Effects — 외부 무료 도구 [목록]
- 리깅: **Duik Angela** (무료, 캐릭터 IK/워크사이클)
- 패널: Code Runner(스크립트 원클릭), Command Frame(1,300+ 명령 팔레트), FX Console(Video Copilot, 효과 검색)
- 텍스트: Textue(무료 텍스트 프리셋 48종)
- 플러그인: Saber(빛 효과), ORB(3D 구체), Thicc Stroke(가변 굵기 스트로크), KIRI Gaussian Splatting(오픈소스, 3D 스캔)
- 프리셋 브라우저: Motion Bro(무료 패널, 팩은 유/무료 혼재), AEJuice(무료+유료)
- 템플릿: Mixkit 무료 AE 템플릿(출처표기·가입 불필요라고 소개됨)
- 독립 앱: Cavalry(개인 무료, 절차적 2D 애니메이션)
- 전체 목록: https://github.com/inlife/awesome-ae (CC0)

## Premiere Pro — 무료/오픈소스 [확인]
- **OpenCut** (MIT, github.com/SysAdminDoc/OpenCut) — 무음/필러워드 컷, 55종 애니메이션 자막, SRT→네이티브 자막, 화자분리, 번역, 스템 분리, 로컬 TTS, 소셜 업로드. UXP 패널(25.6+). 소스 설치 방식(코드서명 없는 설치 파일).
- **jumpcut** (GPL-3.0) — 오디오 임계값 기반 무음 자동 컷. CEP(구형) 알파 버전, 최신 버전 호환 불확실.
- **Premiere Companion** (GPL-3.0, Windows 전용) — 키보드 검색으로 효과/전환/프리셋 적용 (Excalibur 대체).
- 이 저장소 예제: `premiere/uxp-plugin/` (가져오기→시퀀스→MOGRT→내보내기)
- AE → Premiere: Essential Graphics 로 .mogrt 를 만들어 프리미어에서 재사용.

## 주의
- GitHub 토픽 페이지에 "crack", "serial" 등 불법/악성 저장소가 섞여 있다. 절대 설치 권유 금지.
- CEP 확장은 Premiere 에서 단계적으로 종료 중(UXP 로 전환) — 새 도구는 UXP 기반 우선.
- GPL 도구는 내부 사용은 자유, 수정본을 배포할 때 소스 공개 의무.
