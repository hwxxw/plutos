// props/*.json 각각을 릴스 mp4 로 렌더 → out/<파일명>.mp4
// 사용: node scripts/render-batch.mjs            (props 폴더 전체)
//       node scripts/render-batch.mjs props/a.json props/b.json
// 리눅스 클라우드처럼 브라우저 다운로드가 막힌 환경: REMOTION_BROWSER=/path/to/chrome-headless-shell node scripts/render-batch.mjs
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { basename, join } from "node:path";

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync("props").filter((f) => f.endsWith(".json")).map((f) => join("props", f));

for (const file of files) {
  const out = join("out", basename(file, ".json") + ".mp4");
  const args = ["remotion", "render", "TextReel", out, `--props=${file}`];
  args.push(`--gl=${process.env.REMOTION_GL ?? "swangle"}`);
  if (process.env.REMOTION_BROWSER) args.push(`--browser-executable=${process.env.REMOTION_BROWSER}`);
  console.log(`▶ ${file} → ${out}`);
  execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
}
