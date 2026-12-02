// Premiere Pro UXP (25.6+) 예제 — 공식 API 문서(premiere skill references/ppro-reference) 기준으로 작성
// 로드 방법: Adobe UXP Developer Tool(UDT) > Add Plugin > 이 폴더의 manifest.json 선택 > Load
const ppro = require("premierepro");
const { storage } = require("uxp");

const log = (m) => (document.getElementById("log").textContent += m + "\n");

async function run() {
  const project = await ppro.Project.getActiveProject();
  if (!project) return log("열린 프로젝트가 없습니다.");

  // 1) 파일 선택 & 가져오기
  const files = await storage.localFileSystem.getFileForOpening({ allowMultiple: true });
  if (!files || files.length === 0) return;
  const paths = files.map((f) => f.nativePath);
  await project.importFiles(paths, true);
  log(`가져오기 완료: ${paths.length}개`);

  // 2) 방금 가져온 항목 찾기 → 시퀀스 생성
  const root = await project.getRootItem();
  const items = await root.getItems();
  const names = new Set(files.map((f) => f.name));
  const clips = items
    .filter((it) => names.has(it.name))
    .map((it) => ppro.ClipProjectItem.cast(it))
    .filter(Boolean);
  const sequence = await project.createSequenceFromMedia("Reel_" + Date.now(), clips);
  log("시퀀스 생성: " + sequence.name);

  // 3) (선택) MOGRT(After Effects 에서 내보낸 모션그래픽 템플릿) 삽입 — V2 트랙, 0초
  const mogrt = document.getElementById("mogrt").value.trim();
  if (mogrt) {
    const editor = ppro.SequenceEditor.getEditor(sequence);
    // insertMogrtFromPath 는 action 이 아니라 트랙 아이템을 바로 반환한다 (레퍼런스 sequenceeditor.md).
    // 트랜잭션/locked access 필요 여부는 문서에 명시가 없어 실제 Premiere 에서 확인 필요.
    editor.insertMogrtFromPath(mogrt, ppro.TickTime.createWithSeconds(0), 1, 1);
    log("MOGRT 삽입 완료");
  }

  // 4) 내보내기 (Media Encoder 없이 즉시)
  const out = document.getElementById("out").value.trim();
  const preset = document.getElementById("preset").value.trim();
  if (out) {
    const manager = ppro.EncoderManager.getManager();
    const ok = await manager.exportSequence(sequence, ppro.Constants.ExportType.IMMEDIATELY, out, preset || undefined);
    log(ok ? "내보내기 시작: " + out : "내보내기 실패");
  }
}

document.getElementById("run").addEventListener("click", () => run().catch((e) => log("오류: " + e.message)));
