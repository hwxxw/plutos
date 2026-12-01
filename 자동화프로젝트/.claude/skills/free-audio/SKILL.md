---
name: free-audio
description: 영상용 무료 음향 — 저작권 없는 합성 효과음 생성(tools/sfx.sh), 상업용 무료 효과음/음악 출처와 라이선스 등급, 무료 한국어 TTS(MeloTTS), 자막용 음성인식(whisper.cpp), Remotion 오디오 배치. 효과음·배경음악·내레이션·자막 요청 시 사용.
---

# 무료 음향 스킬

## 배경음악 규칙 (사용자 지정, 모든 릴스·롱폼)
- 긴장감 있고 리듬감 있는 곡 — 잔잔한 곡 금지.
- **소름 돋는 곡 금지**: 호러풍 드론, 불협화음 현악, 낮게 웅웅대는 서스펜스 패드, 비명·심장박동 같은 공포 효과음이 깔린 곡은 쓰지 않는다. 긴장감은 '빠른 비트·경쾌한 드럼·밝은 신스'로 낸다.
- 고르기 전 확인: 단조 드론으로 시작하거나 고음 현악 트레몰로가 길게 이어지는 곡은 제외.

## 1순위: 직접 합성 (라이선스 걱정 0)
`tools/sfx.sh [출력폴더]` → 기본 `remotion/public/sfx/` 에 12종 생성 (ffmpeg 만 필요, 검증됨)
whoosh, whoosh-low, pop, click, ding, riser, impact, glitch, swipe, sparkle, bass-drop, tick
- 새 효과음이 필요하면 같은 방식(aevalsrc 수식, anoisesrc + 필터, afade/aecho)으로 추가.
- Remotion 에서: `<Sequence from={프레임}><Audio src={staticFile("sfx/pop.wav")} /></Sequence>`
- TextReel 은 `"sfx": true` 로 장면 전환 whoosh + CTA pop 자동 배치.
- 타이밍 공식: 전환 시작보다 tf/2 프레임 앞에서 whoosh, 텍스트 등장(스프링 시작) 프레임에 pop/click, 숫자 강조에 ding/sparkle, 클라이맥스 직전 riser → impact.

## 배경음악: 사용자 지정 출처 (항상 여기서 먼저 찾는다)
1. **Pixabay 음악** — https://pixabay.com/ko/music/search/상업용%20배경%20음악/
   - Pixabay Content License: 상업 이용 무료, 출처 표기 불필요, 음원 파일 자체 판매·재배포 금지.
   - 사이트가 Cloudflare 봇 차단("Just a moment...")이라 **자동으로 검색·다운로드할 수 없다. 차단을 우회하지 않는다.**
     → 분위기·길이·박자 조건을 정리해 사용자에게 곡을 골라 mp3 를 올려 달라고 하거나, Mixkit 으로 진행한다.
     올려 준 mp3 는 ffmpeg 로 잘라 `remotion/public/trust/bgm_<이름>.mp3` 로 두고 `tools/bgm_sources.md` 에 출처를 적는다.
2. **Mixkit 무료 음악** — https://mixkit.co/free-stock-music/ (자동 검색·다운로드 가능)
   - Mixkit Stock Music Free License: 상업 이용 무료, 출처 표기 불필요(여러 출처 보도 기준), 음원 단독 재배포 금지.
   - `python3 tools/mixkit.py moods` → `list tension` / `search action` → `analyze <id>…`(템포·박자감·음량) → `get <id> <시작초> <길이초> <이름>`
   - `get` 은 `remotion/public/trust/bgm_<이름>.mp3` 로 저장하고 `tools/bgm_sources.md` 에 출처를 자동 기록한다.
- 사용자 취향: **평온한 곡 금지.** 긴박감·리듬감 있는 곡(박자감 0.7 이상 권장). 해설이 많은 정보 릴스는 음악 0.2 내외로 깔기.
- 이 환경 네트워크 허용 목록에 pixabay.com, cdn.pixabay.com, mixkit.co, assets.mixkit.co 가 추가돼 있다.
- 예전에 쓰던 no-copyright-music.com(Liborio Conti)은 위 두 곳에 맞는 곡이 없을 때만 쓴다.

## 2순위: 외부 무료 음원 (라이선스 등급별)
| 출처 | 라이선스 | 상업 사용 | 출처표기 |
| --- | --- | --- | --- |
| Freesound — CC0 필터만 | CC0 | O | 불필요 |
| Freesound — CC BY | CC BY | O | 필요 |
| Freesound — CC BY-NC | NC | **X** | — |
| Pixabay 음악/효과음 | Pixabay Content License (CC0 아님) | 대체로 O | 불필요, 단독 재배포 금지 |
| Sonniss GDC 번들 | 자체 번들 라이선스 | O(번들 약관) | 불필요(약관 확인) |
| Mixkit 효과음/음악 | Mixkit 자체 라이선스 | 대체로 O | 약관 확인 |
| DailySounds | 자체 (상업용 명시) | O(사이트 설명) | 약관 확인 |
규칙: 다운로드한 파일마다 출처 URL·라이선스를 `remotion/public/music/CREDITS.md` 에 기록. 확인 안 된 음원은 쓰지 않는다. 플랫폼(인스타/틱톡) 앱 내 음원은 앱 안에서만 쓰고 외부 렌더에 넣지 않는다.

## 내레이션 (TTS, 무료·로컬)
- **MeloTTS** (MIT, https://github.com/myshell-ai/MeloTTS) — 한국어(KR) 지원 명시. Python. CPU 로도 동작한다고 소개됨.
  `pip install` 후 `from melo.api import TTS; TTS(language='KR').tts_to_file(text, spk_id, "vo.wav")` 형태 (설치 시 README 로 최신 사용법 확인).
- **Piper** (MIT, rhasspy/piper) — 가볍고 빠른 로컬 TTS. 한국어 음성 제공 여부는 확인 안 됨.
- 생성한 vo.wav 를 `remotion/public/` 에 두고 `<Audio>` 로 배치, 길이는 `@remotion/media-utils` 의 getAudioDurationInSeconds 로 장면 길이에 반영.

## 자막 (음성 → 단어 타임스탬프)
- **whisper.cpp** (MIT) — Remotion 의 `@remotion/install-whisper-cpp` 로 설치/실행. 자세한 흐름은 `remotion-captions` 스킬.
- 결과 SRT 는 `tools/reel.sh subs` 로 굽거나, Remotion 에서 단어 단위 애니메이션 자막으로.

## 믹싱 기본값
배경음악 0.15~0.3, 효과음 0.6~0.9, 내레이션 1.0. 내레이션이 있으면 음악을 더 낮춘다. 최종 mp4 는 `tools/reel.sh compress` (AAC 48k).
