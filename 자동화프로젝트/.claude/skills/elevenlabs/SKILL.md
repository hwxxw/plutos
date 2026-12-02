---
name: elevenlabs
description: ElevenLabs 한국어 내레이션 생성 규칙 — 모델·보이스 세팅·문장 단위 생성·쉼표 호흡·출력 음질·보이스 라이브러리 검색·STT 검수. 릴스 내레이션을 만들거나 목소리를 바꿀 때 사용.
---

# ElevenLabs 내레이션 규칙

## 인증
- 키는 채팅에 받지 않는다. 환경 네트워크 시크릿으로 프록시가 넣어 준다 → 요청 헤더 `xi-api-key: proxy-injected`.

## 생성 (안정성 우선)
- 모델 `eleven_multilingual_v2` (한국어는 v2가 v1보다 확실히 낫다).
- voice_settings: stability 0.78(More stable 쪽), style 0.0(과장 없음 — 올리면 외국인 억양처럼 됨), similarity_boost 0.8, speaker_boost on, speed 1.0~1.1.
- **한 문장씩** 생성한다. 여러 문장을 한 번에 넣으면 불안정해진다.
- `previous_text` 만 넘긴다. `next_text` 는 다음 문장 앞부분이 새어 들어오므로 쓰지 않는다.
- **쉼표로 호흡을 준다** (사용자 확인: 쉼표 넣은 쪽이 낫다). 긴 문장은 주어·연결어미 뒤에 쉼표(예: "어느 날, 모든 플루의 통장에, …", "중요한 건, 숫자뿐만 아니라, …").
- 숫자·약어는 kor.py `speakable()` 로 한글로 풀어서 넣는다.
- 고유명사("플루")가 "블루"로 들리면 seed 를 바꿔 그 문장만 다시 만든다.

## 음질
- 이 계정은 Creator 요금제 → `output_format=mp3_44100_192` 사용(128 대신). `pcm_44100` 은 Pro 이상만 가능(403).

## 검수
- STT `/v1/speech-to-text` (scribe_v1, language_code=kor, word 타임스탬프)로 문장마다 원문과 대조, 단어 경계로 앞뒤 잘라냄.

## 목소리 고르기 (Voice Library)
- 공유 목소리는 라이브러리에 추가하지 않아도 voice_id 로 바로 TTS 가능.
- 검색: `GET /v1/shared-voices?language=ko&gender=male&sort=usage_character_count_1y&page_size=40`
- 현재 기본: Chris `PDoCXqBQFGsvfO0hNkEs`. 후보(차분 내레이션): Hyuk `ZJCNdZEjYwkOElxugmW2`, Taehyung `m3gJBS8OofDJfycyA2Ip`, Krys `1W00IGEmNmwmsDeYy7ag`, Jason `YBRudLRm83BV5Mazcr42`, Min-joon `nbrxrAz3eYm9NgojrmFK`, Jin Geon Song `BbsagRO6ohd8MKPS2Ob0`, David `v1jVu1Ky28piIPEJqRrm`.

## 쓰지 않는 것
- 다른 사람 목소리 복제(Instant/Professional Voice Cloning)는 당사자 허락 없이 금지. 본인 목소리 PVC는 30분~3시간 녹음 필요.
