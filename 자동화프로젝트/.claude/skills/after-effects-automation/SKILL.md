---
name: after-effects-automation
description: After Effects 자동화 — ExtendScript(.jsx)로 텍스트 레이어 일괄 교체·렌더 큐 추가, nexrender 로 aerender 기반 데이터 주도 렌더, MOGRT 내보내기. .aep 템플릿 대량 렌더나 에펙 스크립트 작성 요청 시 사용.
---

# After Effects 자동화

실행 환경: Windows/Mac + After Effects 설치 필요. 클라우드 세션에서는 코드 작성·JSON 검증까지만 가능.

## 1. ExtendScript (AE 안에서 실행)
- 파일: `after-effects/scripts/batch-text-replace.jsx` — CSV 각 행마다 `TEMPLATE` 컴프 복제 → 같은 이름 텍스트 레이어의 Source Text 교체 → 렌더 큐 추가.
- 실행: File > Scripts > Run Script File. 명령줄: `AfterFX.exe -r path\to\script.jsx` (Windows).
- 언어는 ES3 수준: `let/const`, 화살표 함수, 템플릿 문자열 금지. `var` 와 `function` 만.
- 텍스트 줄바꿈은 `\r`.
- 핵심 객체: `app.project`, `CompItem`, `comp.layer(name)`, `layer.property("Source Text")` → `TextDocument`(값 수정 후 `setValue`), `app.project.renderQueue.items.add(comp)`, `outputModule(1).applyTemplate(name)`, `.file = new File(path)`.
- 변경은 `app.beginUndoGroup()/endUndoGroup()` 로 감싼다.
- 상세 API: https://ae-scripting.docsforadobe.dev/ (커뮤니티 문서, 교육 목적 — 로컬 사본은 `scripts/fetch-references.sh` 로 받음)

## 2. nexrender (AE 밖에서 job JSON 으로 렌더)
- MIT, https://github.com/inlife/nexrender (확인 시점 v1.63.x). 바이너리 `nexrender-cli` 다운로드 후 `nexrender-cli --file job.json`.
- 예시: `after-effects/nexrender/job.example.json`
- Remotion props → job 변환: `node after-effects/nexrender/make-jobs.mjs remotion/props/x.json C:/templates/reel.aep`
  - 이 변환기는 AE 템플릿 레이어 이름이 `Headline 1..N`, `Sub 1..N`, `CTA`, `Accent`(Fill 효과) 라고 가정한다. 템플릿에 맞게 수정.
- asset type: `data`(layerName/layerIndex + property + value 또는 expression), `image`/`video`/`audio`(src + layerName — 레이어 이름이 파일명과 같아야 함), `script`.
- property 경로 예: `"Source Text"`, `"Source Text.font"`, `"Position"`, `"Effects.Fill.Color"` (색은 0~1 배열).
- AE 2023+ 는 `outputModule`, `outputExt: "mp4"` 를 지정해야 렌더가 안정적.
- postrender: `@nexrender/action-copy`(output 경로), `@nexrender/action-encode`(ffmpeg 인코딩), `action-upload`, `action-webhook` 등.
- 서버/워커 구성: `@nexrender/server` + `@nexrender/worker` 로 여러 PC 에 분산 렌더 가능.

## 3. MOGRT (AE → Premiere 연결)
- AE: Essential Graphics 패널에서 텍스트/색 속성을 노출 → Export Motion Graphics Template (.mogrt).
- Premiere 에서 `premiere-automation` 스킬의 `insertMogrtFromPath` 로 자동 삽입.

## 주의
- 레이어 이름은 템플릿 제작자와 반드시 합의. 이름이 다르면 nexrender 는 에러, jsx 는 조용히 건너뛴다.
- 폰트는 렌더 PC 에 설치되어 있어야 한다 (`@nexrender/action-fonts` 로 설치 자동화 가능).
