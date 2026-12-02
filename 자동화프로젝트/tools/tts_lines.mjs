// 원고(script.json)를 한 문장씩 ElevenLabs로 합성해 NN.mp3 + 글자 타이밍 NN.json 으로 저장한다.
// 사용: NODE_USE_ENV_PROXY=1 ELEVENLABS_API_KEY=proxy-injected node tools/tts_lines.mjs remotion/public/vo/<편> [줄번호,...]
// 규칙(.claude/skills/elevenlabs): 한 문장씩, previous_text 만 넘긴다(next_text 는 다음 문장이 새어 들어옴).
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
const only = process.argv[3]?.split(',').map(Number);
const key = process.env.ELEVENLABS_API_KEY ?? 'proxy-injected';
const s = JSON.parse(fs.readFileSync(path.join(dir, 'script.json'), 'utf8'));

for (const [i, text] of s.lines.entries()) {
  if (only && !only.includes(i)) continue;
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${s.voice_id}/with-timestamps?output_format=mp3_44100_192`,
    {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: s.model_id, previous_text: s.lines[i - 1], voice_settings: s.voice_settings }),
    },
  );
  if (!res.ok) throw new Error(`line ${i}: HTTP ${res.status} ${await res.text()}`);
  const data = await res.json();
  const id = String(i).padStart(2, '0');
  fs.writeFileSync(path.join(dir, `${id}.mp3`), Buffer.from(data.audio_base64, 'base64'));
  fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify({ text, alignment: data.alignment }));
  console.log(id, text);
}
