// props/*.json (Remotion 과 같은 형식) → nexrender job JSON 으로 변환
// 사용: node make-jobs.mjs ../../remotion/props/sample.json C:/templates/reel.aep > job.json
//       nexrender-cli --file job.json
import { readFileSync } from "node:fs";

const [, , propsPath, aepPath = "C:/templates/reel.aep"] = process.argv;
const p = JSON.parse(readFileSync(propsPath, "utf8"));
const hex = (h) => [1, 3, 5].map((i) => Math.round((parseInt(h.slice(i, i + 2), 16) / 255) * 1000) / 1000);
const text = (layerName, value) => ({ type: "data", layerName, property: "Source Text", value: value.replaceAll("*", "").replaceAll("\n", "\r") });

const assets = [
  ...p.scenes.flatMap((s, i) => [text(`Headline ${i + 1}`, s.headline), ...(s.sub ? [text(`Sub ${i + 1}`, s.sub)] : [])]),
  text("CTA", p.cta.headline),
  { type: "data", layerName: "Accent", property: "Effects.Fill.Color", value: hex(p.accent) },
];

console.log(JSON.stringify({
  template: { src: `file:///${aepPath.replace(/^\//, "")}`, composition: "TEMPLATE", outputModule: "H.264 - Match Render Settings - 15 Mbps", outputExt: "mp4", settingsTemplate: "Best Settings" },
  assets,
}, null, 2));
