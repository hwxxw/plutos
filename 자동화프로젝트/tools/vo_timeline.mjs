// 문장별 내레이션(NN.mp3 + NN.json 글자 타이밍)을 이어 붙일 시각을 정해 Remotion용 JSON을 만든다.
// 사용: node tools/vo_timeline.mjs remotion/public/vo/<편> remotion/src/<폴더>/<편>_vo.json [--fps 30] [--lead 0.6] [--gap 0.32] [--gaps 0:0.4,2:0.45] [--tail 1.8]
// 각 문장은 글자 타이밍의 마지막 글자 끝에서 자른다(뒤 무음·다음 문장 새어듦 제거). 시각은 모두 프레임.
import fs from 'node:fs';
import path from 'node:path';

const [dir, out, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.join(' ').split('--').filter(Boolean).map((kv) => kv.trim().split(/\s+/)));
const fps = +(opt.fps ?? 30), lead = +(opt.lead ?? 0.6), gap = +(opt.gap ?? 0.32), tail = +(opt.tail ?? 1.8);
const gaps = Object.fromEntries((opt.gaps ?? '').split(',').filter(Boolean).map((p) => p.split(':').map(Number)));
const s = JSON.parse(fs.readFileSync(path.join(dir, 'script.json'), 'utf8'));
const rel = path.relative(path.join(dir, '..', '..'), dir); // public 기준 경로

let cursor = lead;
const lines = s.lines.map((text, i) => {
  const id = String(i).padStart(2, '0');
  const al = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8')).alignment;
  const k0 = al.characters.findIndex((c) => c.trim());
  const first = al.character_start_times_seconds[k0];
  const end = al.character_end_times_seconds.at(-1);
  const start = cursor - first;
  cursor = start + end + (gaps[i] ?? gap);
  const F = (sec) => Math.round(sec * fps);
  return {
    i, text, src: `${rel}/${id}.mp3`,
    from: F(start), cut: F(end + 0.12), speak: F(start + first), end: F(start + end),
    chars: al.characters.map((c, k) => [c, F(start + al.character_start_times_seconds[k])]),
  };
});
const duration = Math.round((lines.at(-1).end / fps + tail) * fps);
fs.writeFileSync(out, JSON.stringify({ fps, duration, lines }));
console.log(`${out}: ${duration} frames (${(duration / fps).toFixed(2)}s)`);
for (const l of lines) console.log(String(l.i).padStart(2), l.speak, '→', l.end, l.text);
