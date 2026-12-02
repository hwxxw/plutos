---
name: premiere-automation
description: Premiere Pro 자동화 — UXP 플러그인(25.6+, premierepro 모듈)으로 미디어 가져오기·시퀀스 생성·MOGRT 삽입·내보내기, 레거시 ExtendScript/pymiere(파이썬) 경로. 프리미어 스크립트·플러그인·일괄 편집/내보내기 요청 시 사용.
---

# Premiere Pro 자동화

실행 환경: Windows/Mac + Premiere Pro. 클라우드 세션에서는 실행 검증 불가 → 코드는 공식 레퍼런스와 대조해서 작성.

## 어떤 방식?
- **UXP (기본, 권장)**: Premiere 25.6 부터 공식. `const ppro = require("premierepro")`. 예제 `premiere/uxp-plugin/` (manifest + index.html + index.js).
  - 로드: Adobe UXP Developer Tool(UDT) > Add Plugin > manifest.json > Load. Premiere 설정에서 개발자 모드 필요.
- **ExtendScript/CEP (레거시)**: 구버전 Premiere. 파이썬 제어는 pymiere (`premiere/pymiere/batch_export.py`, GPL-3.0, Pymiere Link CEP 확장 필요). 최신 버전 호환은 보장 못 함.

## UXP API 레퍼런스 (로컬 사본)
`references/ppro-reference/` — Adobe 공식 문서 사본 (Apache-2.0, SOURCE.txt 에 커밋/날짜).
- 클래스: `references/ppro-reference/classes/<이름>.md` (project, sequence, sequenceeditor, encodermanager, clipprojectitem, folderitem, ticktime, videocliptrackitem, marker, transcript, captiontrack ...)
- 상수: `references/ppro-reference/constants/index.md` (ExportType 등)
- 코드 작성 전 반드시 해당 클래스 파일에서 메서드 시그니처와 `Since` 버전을 grep 으로 확인할 것. 기억으로 쓰지 말 것.

## 자주 쓰는 패턴 (문서 확인 완료)
- `await ppro.Project.getActiveProject()`
- `await project.importFiles(paths, suppressUI, targetBin?, asNumberedStills?)`
- `await project.getRootItem()` → `await folder.getItems()` → `ppro.ClipProjectItem.cast(item)`
- `await project.createSequenceFromMedia(name, clipProjectItems, targetBin?)`
- 편집은 action 을 만들어 트랜잭션으로 실행:
  `project.lockedAccess(() => project.executeTransaction((compound) => { compound.addAction(...) }, "undo 이름"))`
  `ppro.SequenceEditor.getEditor(seq).createInsertProjectItemAction(...)`, `createOverwriteItemAction(...)`
- MOGRT: `editor.insertMogrtFromPath(path, ppro.TickTime.createWithSeconds(s), videoTrackIdx, audioTrackIdx)`
- 내보내기: `ppro.EncoderManager.getManager().exportSequence(seq, ppro.Constants.ExportType.IMMEDIATELY | QUEUE_TO_AME, outPath, presetPath?, exportFull?)`
- 파일 선택: `require("uxp").storage.localFileSystem.getFileForOpening({ allowMultiple: true })` → `.nativePath`

## 참고
- 공식 문서: https://developer.adobe.com/premiere-pro/uxp/
- 원본 저장소: https://github.com/AdobeDocs/uxp-premiere-pro
- ExtendScript 레거시 문서: https://ppro-scripting.docsforadobe.dev/
