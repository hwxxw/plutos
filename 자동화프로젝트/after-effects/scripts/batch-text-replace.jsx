// After Effects ExtendScript — CSV 한 줄당 컴포지션 1개를 복제해 텍스트를 바꾸고 렌더 큐에 추가
// 사용: AE 메뉴 File > Scripts > Run Script File... 에서 이 파일 실행
// CSV 형식(UTF-8, 첫 줄은 헤더 = 텍스트 레이어 이름): output,Headline,Sub
//   예) reel_01,영상 하나 3시간?,자동화로 해결
// 전제: 프로젝트에 TEMPLATE_COMP_NAME 이름의 컴포지션이 있고, 헤더와 같은 이름의 텍스트 레이어가 있음
(function () {
  var TEMPLATE_COMP_NAME = "TEMPLATE";
  var OUTPUT_MODULE_TEMPLATE = "H.264 - Match Render Settings - 15 Mbps"; // AE 2023+ 기본 제공 템플릿 이름 (버전마다 다를 수 있음)

  var csvFile = File.openDialog("CSV 파일 선택", "*.csv");
  if (!csvFile) return;
  var outFolder = Folder.selectDialog("렌더 출력 폴더 선택");
  if (!outFolder) return;

  csvFile.encoding = "UTF-8";
  csvFile.open("r");
  var lines = [];
  while (!csvFile.eof) {
    var l = csvFile.readln();
    if (l.replace(/\s/g, "") !== "") lines.push(l);
  }
  csvFile.close();

  var header = lines[0].split(",");
  var template = null;
  for (var i = 1; i <= app.project.numItems; i++) {
    var it = app.project.item(i);
    if (it instanceof CompItem && it.name === TEMPLATE_COMP_NAME) { template = it; break; }
  }
  if (!template) { alert("'" + TEMPLATE_COMP_NAME + "' 컴포지션이 없습니다."); return; }

  app.beginUndoGroup("CSV 배치 텍스트 교체");
  for (var r = 1; r < lines.length; r++) {
    var cols = lines[r].split(","); // 쉼표가 들어간 문구는 지원 안 함 (필요하면 탭 구분으로 변경)
    var comp = template.duplicate();
    comp.name = cols[0];
    for (var c = 1; c < header.length; c++) {
      var layer = comp.layer(header[c]);
      if (!layer) continue;
      var prop = layer.property("Source Text");
      var doc = prop.value;
      doc.text = (cols[c] || "").replace(/\\n/g, "\r");
      prop.setValue(doc);
    }
    var rqItem = app.project.renderQueue.items.add(comp);
    var om = rqItem.outputModule(1);
    try { om.applyTemplate(OUTPUT_MODULE_TEMPLATE); } catch (e) {}
    om.file = new File(outFolder.fsName + "/" + cols[0]);
  }
  app.endUndoGroup();
  alert((lines.length - 1) + "개를 렌더 큐에 추가했습니다. 렌더 큐에서 Render 를 누르세요.");
})();
