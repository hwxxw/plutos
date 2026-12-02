import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Beat, Kinetic } from "./Kinetic";
import { CAST, CastColor, Mascot } from "./Mascot";
import { PaperGrain } from "./Paper";
import { P, bob, clamp, lerp, pop, ramp, sway, wig } from "./theme";

// ─────────────────────────────────────────────────────────────
// 플루 마을 홍보 릴스 — "플루 마을에 오신 걸 환영해요"
// 시청자는 하늘에서 마을을 내려다본다. 플루 하나와 눈이 마주치고, 툭툭 알려
// 온 마을이 올려다본다. 해설은 3인칭, 플루는 말없이 반응만.
// 녹음: public/vo/village_vo.wav (문장 시작·끝 = 녹음 단어 시각, 초)
// ─────────────────────────────────────────────────────────────
type Raw = { id: string; at: number; end: number; lines: Beat["lines"] };
const RAW: Raw[] = [
  { id: "n0", at: 0, end: 0, lines: [] },
  { id: "n1", at: 0.6, end: 2.7, lines: [{ t: "잠깐,", k: "l" }, { t: "*아래* 좀 보실래요?", k: "h" }] },
  { id: "n2", at: 3.65, end: 5.45, lines: [{ t: "저기 파란 물방울", k: "l" }, { t: "*하나* 보이세요?", k: "h" }] },
  { id: "n3", at: 6.5, end: 7.72, lines: [{ t: "어,", k: "l" }, { t: "*눈 마주쳤네요.*", k: "h" }] },
  { id: "n4", at: 8.75, end: 10.05, lines: [{ t: "옆 친구한테", k: "l" }, { t: "*알려주나* 봐요.", k: "h" }] },
  { id: "n5", at: 10.9, end: 12.33, lines: [{ t: "그 옆에 있는", k: "l" }, { t: "*친구한테도…*", k: "h" }] },
  { id: "n6", at: 13.45, end: 15.03, lines: [{ t: "아, 이제", k: "l" }, { t: "*온 동네가* 다 아네요.", k: "h" }] },
  { id: "n7", at: 16.38, end: 17.8, lines: [{ t: "플루 마을에", k: "l" }, { t: "*오신 걸 환영해요.*", k: "h" }] },
  { id: "n8", at: 18.62, end: 20.92, lines: [{ t: "이렇게 많이 모여 사는데", k: "l" }, { t: "꽤 *조용하죠?*", k: "h" }] },
  { id: "n9", at: 21.8, end: 23.18, lines: [{ t: "플루들은", k: "l" }, { t: "*말을 못* 하거든요.", k: "h" }] },
  { id: "n10", at: 24.2, end: 27.3, lines: [{ t: "그래도 누가 제일", k: "l" }, { t: "*신났는지는*", k: "h" }, { t: "딱 보이실 거예요.", k: "l" }] },
  { id: "n11", at: 28.1, end: 31.05, lines: [{ t: "저기 지붕 위에서", k: "l" }, { t: "아까부터 혼자", k: "l" }, { t: "*방방 뛰는* 친구요.", k: "h" }] },
  { id: "n12", at: 32.2, end: 35.1, lines: [{ t: "이 마을엔 우리가", k: "l" }, { t: "오늘 본", k: "l" }, { t: "*뉴스도* 찾아와요.", k: "h" }] },
  { id: "n13", at: 35.88, end: 39.8, lines: [{ t: "물가가 오른 날엔", k: "l" }, { t: "플루 하나가 빵집 앞에서", k: "l" }, { t: "*동전을* 한참 세고요.", k: "h" }] },
  { id: "n14", at: 40.6, end: 45.32, lines: [{ t: "새로운 AI가 나온 날엔", k: "l" }, { t: "온 동네 플루들이", k: "l" }, { t: "*작은 화면 하나를*", k: "h" }, { t: "들여다봐요.", k: "l" }] },
  { id: "n15", at: 46.5, end: 51.28, lines: [{ t: "그렇게 세상의 경제와", k: "l" }, { t: "시사 이슈가 여기선", k: "l" }, { t: "*플루들의 이야기가* 돼요.", k: "h" }] },
  { id: "n16", at: 52.55, end: 54.84, lines: [{ t: "자, 이제 마을 안으로", k: "l" }, { t: "*들어가* 보실래요?", k: "h" }] },
  { id: "n17", at: 55.78, end: 58.3, lines: [{ t: "저기, 여러분 지나가라고", k: "l" }, { t: "*길도* 터주네요.", k: "h" }] },
];
const END_SEC = 60.0;
const startF = (i: number) => (i === 0 ? 0 : Math.round(RAW[i].at * 30) - 4);
export const VILLAGE_BEATS: Beat[] = RAW.map((r, i) => {
  const s = startF(i);
  const e = i + 1 < RAW.length ? startF(i + 1) : Math.round(END_SEC * 30);
  const dur = e - s;
  return { id: r.id, dur, lines: r.lines, speak: clamp((r.end * 30 - s) / Math.max(1, dur), 0.35, 0.95) };
});
const STARTS: Record<string, number> = {};
{
  let acc = 0;
  for (const b of VILLAGE_BEATS) {
    STARTS[b.id] = acc;
    acc += b.dur;
  }
}
export const VILLAGE_DURATION = VILLAGE_BEATS.reduce((a, b) => a + b.dur, 0);
const T = STARTS as Record<`n${number}`, number>;

// ── 보조 ──
const hop = (f: number, start: number, height = 30, dur = 14) => {
  const t = (f - start) / dur;
  if (t < 0 || t > 1) return { lift: 0, squash: t > 1 && t < 1.6 ? Math.sin(((t - 1) / 0.6) * Math.PI) * 0.5 : 0 };
  return { lift: Math.sin(t * Math.PI) * height, squash: t < 0.15 ? -0.35 : -0.12 };
};
const between = (f: number, a: number, b: number) => f >= a && f < b;
const fadeWin = (f: number, a: number, b: number, k = 6) => clamp(Math.min((f - a) / k, (b - f) / k));
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ── 무대 배치 (월드 좌표: 넓게 봤을 때 화면과 같음) ──
const GROUND = 1440; // 건물 바닥 = 광장 뒤쪽 끝
const HERO = { x: 540, y: 1840, h: 110 };
const N1 = { x: 680, y: 1840, h: 108 };
const N2 = { x: 820, y: 1840, h: 106 };
const PHONE = { x: 540, y: 1690, h: 88 }; // 작은 화면을 든 플루
const BAKER = { x: 990, y: 1560, h: 80 }; // 빵집 앞 동전 세는 플루
const JUMPER = { x: 690, y: 766, h: 76 }; // 지붕 위 방방
const PHONE_SCREEN = { x: 586, y: 1560 };

type Spot = { x: number; y: number; h: number; c: CastColor; seed: number; kind: "plaza" | "window" | "roof" | "alley"; win?: { x: number; y: number; w: number; h: number } };
const COLORS: CastColor[] = ["sky", "steel", "blue", "indigo", "sky", "navy", "steel", "blue"];
const spots: Spot[] = [];
{
  let sd = 10;
  const add = (x: number, y: number, h: number, kind: Spot["kind"], win?: Spot["win"]) => {
    spots.push({ x, y, h, c: COLORS[sd % COLORS.length], seed: sd, kind, win });
    sd += 3;
  };
  // 광장 앞줄 (주인공·친구 둘은 따로)
  for (const x of [-20, 120, 260, 400, 960, 1100]) add(x, 1840, 104, "plaza");
  // 가운데 줄
  for (const x of [50, 170, 290, 410, 670, 790, 910, 1030]) add(x, 1690, 84, "plaza");
  // 뒷줄 (가운데는 길)
  for (const x of [40, 140, 240, 340, 430, 650, 750, 850]) add(x, 1560, 70, "plaza");
  // 골목
  add(230, GROUND, 66, "alley");
  add(835, GROUND, 62, "alley");
  // 지붕
  add(10, 766, 70, "roof");
  add(125, 766, 66, "roof");
}
// 건물
type Bld = { x0: number; x1: number; top: number; roof: "flat" | "gable"; apex?: number; wins: { x: number; y: number }[]; door?: number };
const BLDS: Bld[] = [
  { x0: -80, x1: 190, top: 780, roof: "flat", wins: [0, 1, 2].flatMap((r) => [{ x: 10, y: 860 + r * 140 }, { x: 120, y: 860 + r * 140 }]), door: 55 },
  { x0: 270, x1: 500, top: 860, roof: "gable", apex: 720, wins: [0, 1].flatMap((r) => [{ x: 330, y: 930 + r * 140 }, { x: 440, y: 930 + r * 140 }]) },
  { x0: 580, x1: 800, top: 780, roof: "flat", wins: [0, 1, 2].flatMap((r) => [{ x: 640, y: 860 + r * 140 }, { x: 740, y: 860 + r * 140 }]).slice(0, 4), door: 690 },
  { x0: 870, x1: 1160, top: 880, roof: "gable", apex: 740, wins: [0, 1].flatMap((r) => [{ x: 940, y: 950 + r * 130 }, { x: 1060, y: 950 + r * 130 }]).slice(0, 2) },
];
const WIN = { w: 84, h: 100 };
for (const b of BLDS)
  for (const w of b.wins) {
    const s = { x: w.x, y: w.y - WIN.h / 2, w: WIN.w, h: WIN.h };
    spots.push({ x: w.x, y: w.y + WIN.h / 2 + 34, h: 90, c: COLORS[(spots.length * 5) % COLORS.length], seed: 200 + spots.length, kind: "window", win: { x: s.x - s.w / 2, y: s.y, w: s.w, h: s.h } });
  }

// 알게 되는 순간: 주인공 → 친구1(툭) → 친구2(툭) → 거리 순으로 온 동네
const NUDGE1 = T.n4 + 18;
const NUDGE2 = T.n5 + 14;
const informAt = (x: number, y: number, seed: number) => T.n6 + 2 + Math.hypot(x - N2.x, (y - N2.y) * 1.2) * 0.03 + hash(seed) * 8;
const lookUp = (x: number) => ({ x: clamp((540 - x) / 900, -0.6, 0.6), y: -1.15 });
const lookTo = (x: number, y: number, tx: number, ty: number) => {
  const dx = tx - x;
  const dy = ty - y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: (dx / d) * 1.1, y: (dy / d) * 1.1 };
};
const PART = T.n17 + 6; // 길 터주기 시작
const partShift = (f: number, x: number) => (x === 540 ? -1 : Math.sign(x - 540)) * 100 * ramp(f, PART + Math.abs(x - 540) * 0.04, 26);

// ── 카메라 [프레임, 월드 x, 월드 y, 확대] — 월드 점 (x,y)가 화면 (540,1270)에 온다 ──
const CAM: [number, number, number, number][] = [
  [0, 540, 1752, 5.4],
  [T.n3, 540, 1748, 5.0],
  [T.n4 - 6, 540, 1748, 5.0],
  [T.n4 + 14, 600, 1772, 3.4],
  [T.n5 - 4, 610, 1772, 3.3],
  [T.n5 + 14, 690, 1776, 2.7],
  [T.n6 - 2, 700, 1776, 2.6],
  [T.n7 + 6, 540, 1290, 1.0],
  [T.n9 + 10, 540, 1280, 1.03],
  [T.n10 + 30, 620, 1050, 1.5],
  [T.n11 + 4, 690, 860, 2.5],
  [T.n12 - 4, 690, 860, 2.6],
  [T.n12 + 18, 420, 1215, 1.28],
  [T.n13 - 4, 430, 1220, 1.3],
  [T.n13 + 18, 980, 1235, 1.32],
  [T.n14 - 4, 980, 1240, 1.36],
  [T.n14 + 20, 560, 1290, 1.14],
  [T.n15 - 4, 560, 1295, 1.17],
  [T.n15 + 24, 540, 1280, 1.0],
  [T.n16, 540, 1280, 1.0],
  [T.n17 + 4, 540, 1580, 1.3],
  [VILLAGE_DURATION, 540, 1500, 2.0],
];
const camEase = Easing.bezier(0.6, 0, 0.3, 1);
const camAt = (f: number) => {
  for (let i = 0; i < CAM.length - 1; i++) {
    const [f0, x0, y0, z0] = CAM[i];
    const [f1, x1, y1, z1] = CAM[i + 1];
    if (f <= f1) {
      const t = camEase(clamp((f - f0) / Math.max(1, f1 - f0)));
      return { x: lerp(x0, x1, t), y: lerp(y0, y1, t), z: Math.exp(lerp(Math.log(z0), Math.log(z1), t)) };
    }
  }
  const l = CAM[CAM.length - 1];
  return { x: l[1], y: l[2], z: l[3] };
};

// ─────────────────────────────────────────────────────────────
// 작은 플루 (멀리 있는 마을 플루들 — 같은 몸 윤곽을 SVG 로)
// ─────────────────────────────────────────────────────────────
const BODY_PTS: [number, number][] = [[788,24],[795,48],[790,72],[783,96],[777,120],[772,144],[768,168],[766,192],[766,216],[768,240],[772,264],[778,288],[786,312],[797,336],[809,360],[822,384],[835,408],[847,432],[859,456],[868,480],[876,504],[883,528],[887,552],[891,576],[892,600],[892,624],[892,648],[892,672],[892,696],[892,720],[889,744],[884,768],[877,792],[869,816],[858,840],[846,864],[831,888],[815,912],[797,936],[774,960],[748,984],[716,1008],[672,1032],[551,1050],[481,1050],[345,1032],[301,1008],[266,984],[239,960],[217,936],[199,912],[184,888],[171,864],[160,840],[152,816],[144,792],[144,768],[144,744],[144,720],[140,696],[138,672],[138,648],[142,624],[147,600],[154,576],[163,552],[174,528],[186,504],[200,480],[216,456],[234,432],[254,408],[276,384],[301,360],[329,336],[359,312],[393,288],[430,264],[470,240],[512,216],[555,192],[598,168],[638,144],[674,120],[705,96],[730,72],[750,48],[774,24]];
const tw = (y: number) => Math.pow(clamp((300 - y) / 300), 1.6);
const bodyPath = (tail: number) => BODY_PTS.map(([x, y], i) => `${i ? "L" : "M"}${(x + tail * tw(y)).toFixed(1)},${y}`).join("") + "Z";
const EYES = [
  { cx: 370, cy: 557, rx: 116, ry: 118, pr: 44 },
  { cx: 687, cy: 515, rx: 112, ry: 114, pr: 43 },
];
const blinkAmount = (f: number, seed: number) => {
  const period = 92;
  const k = Math.floor((f + seed * 41) / period);
  const ph = (((f + seed * 41) % period) + period) % period;
  const one = (p: number) => (p >= 0 && p < 7 ? 1 - Math.abs(p - 3.5) / 3.5 : 0);
  return Math.max(one(ph - 20), k % 3 === 1 ? one(ph - 30) : 0);
};

type MiniProps = {
  x: number;
  y: number;
  h: number;
  color: CastColor;
  seed: number;
  f: number;
  look: { x: number; y: number };
  lift?: number;
  squash?: number;
  happy?: boolean;
  wide?: number;
  armUp?: number;
  tilt?: number;
  tail?: number;
};
const Mini: React.FC<MiniProps> = ({ x, y, h, color, seed, f, look, lift = 0, squash = 0, happy = false, wide = 0, armUp = 0, tilt = 0, tail = 0 }) => {
  const cast = CAST[color];
  const s = h / 1125;
  const br = Math.sin((f / 78) * Math.PI * 2 + seed);
  const sy = (1 + br * 0.02) * (1 - squash * 0.14);
  const sx = (1 - br * 0.01) * (1 + squash * 0.12);
  const tl = tail + Math.sin(f * 0.085 + seed * 1.3) * 14 + wig(f, seed + 51, 0.03) * 10;
  const blink = happy ? 0 : blinkAmount(f, seed);
  const lx = look.x + wig(f, seed + 31, 0.06) * 0.08;
  const ly = look.y + wig(f, seed + 37, 0.06) * 0.08;
  const armR = wig(f, seed + 3, 0.02) * 6 - armUp * 50 - Math.sin(f * 0.4 + seed) * 6 * armUp;
  const armL = wig(f, seed + 7, 0.02) * 6;
  const rot = tilt + wig(f, seed + 5, 0.015) * 2;
  return (
    <g transform={`translate(${x} ${y - lift}) rotate(${rot}) scale(${s * sx} ${s * sy}) translate(-527 -1148)`}>
      <ellipse cx={355} cy={1086} rx={98} ry={62} fill={cast.body} />
      <ellipse cx={660} cy={1086} rx={98} ry={62} fill={cast.body} />
      <g transform={`rotate(${armL} 156 762)`}>
        <ellipse cx={92} cy={790} rx={86} ry={50} transform="rotate(28 92 790)" fill={cast.body} />
      </g>
      <g transform={`rotate(${armR} 885 685)`}>
        <ellipse cx={940} cy={650} rx={90} ry={52} transform="rotate(-30 940 650)" fill={cast.body} />
      </g>
      <path d={bodyPath(tl)} fill={cast.body} stroke={cast.body} strokeWidth={14} strokeLinejoin="round" />
      {EYES.map((e, i) => {
        if (happy)
          return <path key={i} d={`M${e.cx - e.rx * 0.75},${e.cy + 20} Q${e.cx},${e.cy - e.ry * 0.95} ${e.cx + e.rx * 0.75},${e.cy + 20}`} stroke={P.cream} strokeWidth={40} strokeLinecap="round" fill="none" />;
        const maxX = e.rx - e.pr - 10;
        const maxY = e.ry - e.pr - 10;
        const px = e.cx + clamp(lx * 0.75, -1, 1) * maxX;
        const py = e.cy + clamp(ly * 0.75, -1, 1) * maxY;
        const k = (1 - blink * 0.93) * (1 + wide * 0.1);
        return (
          <g key={i} transform={`translate(${e.cx} ${e.cy}) scale(${1 + wide * 0.1} ${k}) translate(${-e.cx} ${-e.cy})`}>
            <ellipse cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} fill={P.cream} />
            <circle cx={px} cy={py} r={e.pr * (1 - wide * 0.3)} fill={cast.pupil} />
          </g>
        );
      })}
      <path d={wide > 0.5 ? "M480,720 Q530,800 580,720 Q530,690 480,720 Z" : "M405,690 Q530,815 655,680"} stroke={P.cream} strokeWidth={wide > 0.5 ? 20 : 40} strokeLinecap="round" fill={wide > 0.5 ? P.cream : "none"} />
    </g>
  );
};

// 머리 위 작은 기호(월드 좌표)
const Pip: React.FC<{ x: number; y: number; t: number; kind: "!" | "dots" | "note" | "sweat"; f: number; scale?: number }> = ({ x, y, t, kind, f, scale = 1 }) => {
  if (t < 0) return null;
  const s = pop(t, 0, 30, 9, 220) * scale;
  if (s < 0.02) return null;
  return (
    <g transform={`translate(${x} ${y + bob(f, x, 2, 30)}) scale(${s})`}>
      {kind === "!" ? (
        <g>
          <rect x={-5} y={-34} width={10} height={24} rx={5} fill={P.b600} />
          <circle cx={0} cy={-2} r={5.5} fill={P.b600} />
        </g>
      ) : kind === "sweat" ? (
        <path d={`M14,${-34 + (t % 30) * 0.6} Q22,-18 14,-12 Q6,-18 14,${-34 + (t % 30) * 0.6} Z`} fill={P.b400} />
      ) : kind === "note" ? (
        <g transform={`rotate(${Math.sin(f * 0.2) * 12})`}>
          <path d="M-2,-30 L-2,-4 M-2,-30 L14,-34 L14,-10" stroke={P.b600} strokeWidth={5} fill="none" strokeLinecap="round" />
          <circle cx={-7} cy={-4} r={6} fill={P.b600} />
          <circle cx={9} cy={-9} r={6} fill={P.b600} />
        </g>
      ) : (
        <g>
          <path d="M-30,-44 L30,-44 Q40,-44 40,-34 L40,-16 Q40,-6 30,-6 L6,-6 L0,4 L-6,-6 L-30,-6 Q-40,-6 -40,-16 L-40,-34 Q-40,-44 -30,-44 Z" fill={P.white} stroke={P.b300} strokeWidth={3} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={-16 + i * 16} cy={-25 + (Math.floor(f / 8) % 3 === i ? -3 : 0)} r={4.5} fill={P.b400} />
          ))}
        </g>
      )}
    </g>
  );
};

// ─────────────────────────────────────────────────────────────
// 마을 배경: 먼 언덕, 건물, 광장
// ─────────────────────────────────────────────────────────────
const Buildings: React.FC<{ f: number; priceUp: number; boardS: number; paperIn: number }> = ({ f, priceUp, boardS, paperIn }) => (
  <g>
    {/* 하늘: 구름·새 (지붕 위) */}
    {[
      { x: 120, y: 420, k: 1.1 },
      { x: 520, y: 300, k: 0.8 },
      { x: 900, y: 470, k: 1.0 },
      { x: 300, y: 600, k: 0.7 },
    ].map((c, i) => (
      <g key={`cl${i}`} transform={`translate(${((c.x + f * (0.4 + i * 0.15)) % 1500) - 210} ${c.y + Math.sin(f / 50 + i) * 3}) scale(${c.k})`}>
        <ellipse rx={110} ry={32} fill={P.white} opacity={0.9} />
        <circle cx={-34} cy={-18} r={36} fill={P.white} opacity={0.9} />
        <circle cx={28} cy={-24} r={44} fill={P.white} opacity={0.9} />
      </g>
    ))}
    {[0, 1].map((i) => {
      const bx = ((200 + i * 60 + f * 1.3) % 1400) - 160;
      const by = 520 - i * 26 + Math.sin(f / 14 + i) * 8;
      const w = Math.sin(f * 0.5 + i) * 9;
      return <path key={`bd${i}`} d={`M${bx - 16},${by - w} Q${bx - 7},${by - 5} ${bx},${by} Q${bx + 7},${by - 5} ${bx + 16},${by - w}`} stroke={P.b500} strokeWidth={4} fill="none" strokeLinecap="round" />;
    })}
    {/* 먼 언덕·나무 */}
    <path d={`M-300,${GROUND} L-300,1060 Q0,${960 + Math.sin(f / 90) * 3} 300,1030 Q600,1090 840,1000 Q1080,930 1400,1040 L1400,${GROUND} Z`} fill={P.b100} />
    {[60, 230, 520, 820, 1010].map((x, i) => (
      <g key={i} transform={`translate(${x} ${1010 + (i % 2) * 30}) rotate(${sway(f, i + 2, 2, 80)})`}>
        <rect x={-4} y={0} width={8} height={40} fill={P.b200} />
        <circle cx={0} cy={-6} r={24} fill={P.b200} />
      </g>
    ))}
    {BLDS.map((b, i) => {
      const w = b.x1 - b.x0;
      return (
        <g key={i}>
          <rect x={b.x0} y={b.top} width={w} height={GROUND - b.top} fill={P.white} stroke={P.b800} strokeWidth={6} />
          <rect x={b.x1 - 26} y={b.top + 3} width={23} height={GROUND - b.top - 6} fill={P.b100} />
          {b.roof === "flat" ? (
            <rect x={b.x0 - 12} y={b.top - 16} width={w + 24} height={22} rx={6} fill={P.b700} />
          ) : (
            <g>
              <rect x={b.x1 - 80} y={(b.apex ?? b.top) + 30} width={34} height={70} fill={P.b800} />
              <path d={`M${b.x0 - 24},${b.top + 6} L${(b.x0 + b.x1) / 2},${b.apex} L${b.x1 + 24},${b.top + 6} Z`} fill={P.b700} stroke={P.b800} strokeWidth={6} strokeLinejoin="round" />
              {[0, 1, 2].map((k) => (
                <circle key={k} cx={b.x1 - 63 + Math.sin(f * 0.05 + k) * 6 + k * 6} cy={(b.apex ?? b.top) + 14 - k * 26 - ((f * 0.6 + k * 20) % 26)} r={10 + k * 3} fill={P.b200} opacity={0.6 - k * 0.15} />
              ))}
            </g>
          )}
          {b.wins.map((wn, k) => (
            <rect key={k} x={wn.x - WIN.w / 2} y={wn.y - WIN.h / 2} width={WIN.w} height={WIN.h} rx={8} fill={P.b200} />
          ))}
          {b.door !== undefined ? (
            <g>
              <rect x={b.door - 40} y={GROUND - 120} width={80} height={120} rx={40} fill={P.b700} />
              <circle cx={b.door + 22} cy={GROUND - 56} r={6} fill={P.b200} />
            </g>
          ) : null}
        </g>
      );
    })}
    {/* 빵집 (오른쪽 건물 1층) */}
    <g>
      <rect x={900} y={1150} width={220} height={52} rx={10} fill={P.b800} />
      <text x={1010} y={1188} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={34} fill={P.white}>
        빵집
      </text>
      <g transform={`translate(0 ${Math.sin(f * 0.08) * 1.5})`}>
        {Array.from({ length: 7 }).map((_, k) => (
          <path key={k} d={`M${884 + k * 40},1222 L${924 + k * 40},1222 L${918 + k * 40},1262 Q${904 + k * 40},1276 ${890 + k * 40},1262 Z`} fill={k % 2 ? P.white : P.b600} stroke={P.b800} strokeWidth={4} />
        ))}
      </g>
      <rect x={905} y={1300} width={150} height={110} rx={10} fill={P.b100} stroke={P.b800} strokeWidth={5} />
      {[0, 1, 2].map((k) => (
        <ellipse key={k} cx={940 + k * 40} cy={1385} rx={17} ry={11} fill={P.b400} />
      ))}
      <g transform={`translate(980 1332) rotate(${-4 + Math.sin(f * 0.1) * 3})`}>
        <rect x={-58} y={-22} width={116} height={42} rx={8} fill={P.white} stroke={P.b800} strokeWidth={4} />
        <text x={0} y={10} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={26} fill={priceUp > 0.5 ? P.b600 : P.ink}>
          {priceUp > 0.5 ? "1,800원" : "1,500원"}
        </text>
        {priceUp > 0.5 ? <path d={`M66,${6 - priceUp * 10} l10,-14 l10,14 z`} fill={P.b600} /> : null}
      </g>
      <rect x={1075} y={1300} width={60} height={140} rx={6} fill={P.b700} />
    </g>
    {/* 게시판 (가운데 건물 1층 벽) */}
    {boardS > 0.01 ? (
      <g transform={`translate(385 1340) scale(${boardS})`}>
        <rect x={-92} y={-58} width={184} height={124} rx={10} fill={P.b800} />
        <rect x={-82} y={-48} width={164} height={104} rx={6} fill={P.b100} />
        <text x={0} y={-62 - 8} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={24} fill={P.b800}>
          오늘의 뉴스
        </text>
        {paperIn >= 1 ? (
          <g transform={`rotate(${-3 + Math.sin(f * 0.12) * 1.5})`}>
            <rect x={-60} y={-38} width={120} height={84} rx={4} fill={P.white} stroke={P.b300} strokeWidth={3} />
            <rect x={-48} y={-28} width={96} height={12} rx={3} fill={P.b700} />
            {[0, 1, 2].map((k) => (
              <rect key={k} x={-48} y={-8 + k * 14} width={k === 2 ? 50 : 96} height={6} rx={3} fill={P.b200} />
            ))}
            <path d="M18,34 L30,22 L40,28 L52,10" stroke={P.b600} strokeWidth={4} fill="none" />
            <circle cx={0} cy={-38} r={6} fill={P.b600} />
          </g>
        ) : null}
      </g>
    ) : null}
  </g>
);

const Plaza: React.FC<{ f: number; path: number }> = ({ f, path }) => (
  <g>
    <rect x={-400} y={GROUND} width={1880} height={900} fill={P.b100} />
    {Array.from({ length: 9 }).map((_, r) => {
      const y = GROUND + 30 + r * 58;
      return Array.from({ length: 16 }).map((__, k) => (
        <rect key={`${r}_${k}`} x={-200 + k * 100 + (r % 2) * 50} y={y} width={86} height={40} rx={14} fill="none" stroke={P.b200} strokeWidth={4} />
      ));
    })}
    {/* 마을 안쪽으로 가는 길 */}
    <path d={`M500,${GROUND} L580,${GROUND} L${640 + path * 30},2000 L${440 - path * 30},2000 Z`} fill={P.white} opacity={0.55 + 0.45 * path} />
    {Array.from({ length: 7 }).map((_, k) => (
      <rect key={k} x={536} y={GROUND + 20 + k * 80 + ((f * 0.5) % 80) * path} width={8} height={40} rx={4} fill={P.b300} opacity={path} />
    ))}
  </g>
);


// 정면 풍경(시선을 내리기 전): 하늘, 해, 구름, 새, 먼 산 — 글자 자리(위 640px) 아래에만 둔다
const TILT_PX = 1940;
const TILT_START = Math.round(1.75 * 30); // "아래" 직전
const tiltAt = (f: number) => ramp(f, TILT_START, 28, Easing.bezier(0.55, 0, 0.25, 1));
const SkyAhead: React.FC<{ f: number }> = ({ f }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    <rect x={0} y={0} width={1080} height={1920} fill={P.paperHi} />
    <circle cx={800} cy={860 + Math.sin(f / 50) * 4} r={90} fill={P.b100} />
    <circle cx={800} cy={860 + Math.sin(f / 50) * 4} r={62} fill={P.b200} />
    {[
      { x: 180, y: 820, s: 1.2 },
      { x: 560, y: 1000, s: 0.9 },
      { x: 960, y: 1120, s: 1.1 },
      { x: 300, y: 1200, s: 0.8 },
    ].map((c, i) => (
      <g key={i} transform={`translate(${((c.x + f * (0.6 + i * 0.25)) % 1400) - 160} ${c.y + Math.sin(f / 45 + i) * 3}) scale(${c.s})`}>
        <ellipse cx={0} cy={0} rx={110} ry={34} fill={P.white} />
        <circle cx={-36} cy={-18} r={38} fill={P.white} />
        <circle cx={26} cy={-26} r={46} fill={P.white} />
      </g>
    ))}
    {[0, 1, 2].map((i) => {
      const bx = 160 + i * 70 + f * 1.6;
      const by = 980 - i * 30 + Math.sin(f / 12 + i) * 8;
      const w = Math.sin(f * 0.5 + i * 1.3) * 10;
      return <path key={i} d={`M${bx - 18},${by - w} Q${bx - 8},${by - 6} ${bx},${by} Q${bx + 8},${by - 6} ${bx + 18},${by - w}`} stroke={P.b600} strokeWidth={5} fill="none" strokeLinecap="round" />;
    })}
    <path d={`M-40,1920 L-40,1480 Q180,${1380 + Math.sin(f / 80) * 4} 420,1450 Q700,1330 1120,1440 L1120,1920 Z`} fill={P.b200} />
    <path d="M-40,1920 L-40,1600 Q260,1530 560,1590 Q840,1520 1120,1580 L1120,1920 Z" fill={P.b100} />
    {/* 멀리 보이는 마을 지붕 — 저 아래가 플루 마을 */}
    {[380, 450, 520, 600, 670].map((x, i) => (
      <path key={i} d={`M${x - 26},1600 L${x},${1572 - (i % 2) * 10} L${x + 26},1600 Z`} fill={P.b600} opacity={0.7} />
    ))}
  </svg>
);

// ─────────────────────────────────────────────────────────────
// 소품: 동전, 신문, 작은 화면
// ─────────────────────────────────────────────────────────────
const CoinS: React.FC<{ x: number; y: number; r?: number; s?: number }> = ({ x, y, r = 12, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse rx={r} ry={r * 0.5} cy={3} fill={P.b800} />
    <ellipse rx={r} ry={r * 0.5} fill={P.b300} stroke={P.b800} strokeWidth={2.5} />
  </g>
);

export const VillageReel: React.FC<{ vo?: string; bgm?: string }> = ({ vo, bgm = "trust/bgm_village.mp3" }) => {
  const f = useCurrentFrame();
  const tilt = tiltAt(f);
  const tiltBlur = Math.abs(tiltAt(f + 1) - tiltAt(f - 1)) * TILT_PX * 0.12;
  const cam = camAt(f);
  const z = cam.z * (1 + Math.sin(f / 131) * 0.005);
  const cx = cam.x + Math.sin(f / 97) * 1.5;
  const cy = cam.y;
  // 가까이 볼 땐 주변을 흐리게(초점) — 넓어지면 또렷
  const dof = clamp((z - 2.2) / 2.8) * 12;

  // 주인공 동작
  const eye = T.n3 - 4; // 눈 마주침
  const heroNudge = Math.exp(-(((f - NUDGE1) / 5) ** 2));
  const n1Nudge = Math.exp(-(((f - NUDGE2) / 5) ** 2));
  const heroX = HERO.x + heroNudge * 16 + partShift(f, HERO.x);
  const n1X = N1.x + heroNudge * 10 + n1Nudge * 16 + partShift(f, N1.x);
  const n2X = N2.x + n1Nudge * 12 + partShift(f, N2.x);
  const phoneX = PHONE.x + partShift(f, PHONE.x);
  const heroLook = f < T.n2 ? { x: -0.9 + Math.sin(f * 0.05) * 0.3, y: 0.5 } : f < eye ? { x: 0.9, y: 0.4 + Math.sin(f * 0.08) * 0.2 } : f < T.n4 + 6 ? { x: 0, y: -1.2 } : f < NUDGE1 + 14 ? { x: 1, y: -0.2 } : f < T.n14 ? lookUp(HERO.x) : f < T.n15 + 10 ? lookTo(HERO.x, HERO.y - 90, PHONE_SCREEN.x, PHONE_SCREEN.y) : lookUp(HERO.x);
  const happyAt = (seed: number) => between(f, T.n15 + 10 + (seed % 7) * 3, T.n16) || f >= PART + 30;
  const phoneOn = fadeWin(f, T.n14 + 6, T.n15 + 14, 8);
  const priceUp = ramp(f, T.n13 + 20, 6);
  const boardS = pop(f, T.n12 + 4);
  // 신문이 하늘에서 내려와 게시판에 붙는다
  const paperT = clamp((f - (T.n12 + 14)) / 44);
  const paperX = lerp(150, 385, paperT) + Math.sin(paperT * 9) * 50 * (1 - paperT);
  const paperY = lerp(760, 1340, Math.pow(paperT, 1.2));

  const view = { l: cx - 540 / z - 120, r: cx + 540 / z + 120, t: cy - 1270 / z - 160, b: cy + 650 / z + 160 };
  const vis = (x: number, y: number) => x > view.l && x < view.r && y > view.t && y < view.b + 200;

  const miniState = (sp: Spot) => {
    const inf = informAt(sp.x, sp.y, sp.seed);
    const known = f >= inf;
    const h1 = hop(f, inf, sp.h * 0.35, 12);
    const jumps = between(f, T.n15 + 10, T.n16) ? hop(f, T.n15 + 10 + (sp.x * 0.05 + sp.y * 0.02) % 20, sp.h * 0.25, 12) : { lift: 0, squash: 0 };
    let look = { x: Math.sin(sp.seed + f * 0.02) * 0.8, y: Math.cos(sp.seed * 1.7) * 0.5 + 0.2 };
    if (known) look = lookUp(sp.x);
    if (between(f, T.n14 + 6, T.n15 + 10)) look = lookTo(sp.x, sp.y - sp.h * 0.6, PHONE_SCREEN.x, PHONE_SCREEN.y);
    return { inf, known, lift: h1.lift + jumps.lift, squash: h1.squash + jumps.squash, look };
  };

  // "…" 말풍선(말을 못 한다)
  const dotsFor = [1, 7, 15, 21, 27];

  return (
    <AbsoluteFill style={{ background: P.paper, overflow: "hidden" }}>
      {/* 시선 내리기: 정면(하늘·지평선)을 보다가 "아래 좀 보실래요?"에 아래로 고개를 숙인다 */}
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <filter id="tiltBlur" x="0%" y="-10%" width="100%" height="120%">
            <feGaussianBlur stdDeviation={`0 ${tiltBlur}`} />
          </filter>
        </defs>
      </svg>
      {tilt < 1 ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${-tilt * TILT_PX}px) scale(${1 + 0.03 * (1 - tilt)})`, filter: tiltBlur > 0.5 ? "url(#tiltBlur)" : undefined }}>
          <SkyAhead f={f} />
        </div>
      ) : null}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, overflow: "hidden", transform: `translateY(${(1 - tilt) * TILT_PX}px)`, filter: tiltBlur > 0.5 ? "url(#tiltBlur)" : undefined }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(540px, 1270px) scale(${z}) translate(${-cx}px, ${-cy}px)` }}>
        <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: dof > 0.3 ? `blur(${dof / z}px)` : undefined }}>
          <Buildings f={f} priceUp={priceUp} boardS={boardS} paperIn={paperT} />
          <Plaza f={f} path={ramp(f, PART, 30)} />
          {spots.map((sp, i) => {
            if (!vis(sp.x, sp.y)) return null;
            const st = miniState(sp);
            const sx = sp.kind === "plaza" ? sp.x + partShift(f, sp.x) : sp.x;
            if (sp.kind === "window" && sp.win) {
              const rise = ramp(f, st.inf, 12);
              const y = sp.y + (1 - rise) * 110 - st.lift * 0.3;
              return (
                <g key={i}>
                  <clipPath id={`w${i}`}>
                    <rect x={sp.win.x} y={sp.win.y} width={sp.win.w} height={sp.win.h} rx={8} />
                  </clipPath>
                  <g clipPath={`url(#w${i})`}>{rise > 0.01 ? <Mini x={sx} y={y} h={sp.h} color={sp.c} seed={sp.seed} f={f} look={st.look} happy={happyAt(sp.seed)} /> : null}</g>
                  <rect x={sp.win.x} y={sp.win.y} width={sp.win.w} height={sp.win.h} rx={8} fill="none" stroke={P.b800} strokeWidth={6} />
                  <rect x={sp.win.x - 8} y={sp.win.y + sp.win.h - 4} width={sp.win.w + 16} height={12} rx={4} fill={P.b800} />
                </g>
              );
            }
            const appear = sp.kind === "roof" || sp.kind === "alley" ? pop(f, st.inf - 6, 30, 10, 200) : 1;
            if (appear < 0.02) return null;
            return (
              <g key={i}>
                <g transform={`translate(${sx} ${sp.y}) scale(${appear}) translate(${-sx} ${-sp.y})`}>
                  <ellipse cx={sx} cy={sp.y} rx={sp.h * 0.3} ry={5} fill={P.b900} opacity={0.12} />
                  <Mini x={sx} y={sp.y} h={sp.h} color={sp.c} seed={sp.seed} f={f} look={st.look} lift={st.lift} squash={st.squash} happy={happyAt(sp.seed)} wide={fadeWin(f, st.inf, st.inf + 30, 5)} armUp={f >= PART + 30 ? 0.8 : 0} />
                </g>
                <Pip x={sx + sp.h * 0.2} y={sp.y - sp.h * 1.12 - st.lift} t={between(f, st.inf, st.inf + 36) ? f - st.inf : -1} kind="!" f={f} scale={sp.h / 90} />
                {dotsFor.includes(i) ? <Pip x={sx + sp.h * 0.25} y={sp.y - sp.h * 1.1} t={between(f, T.n8 + 10 + (i % 5) * 6, T.n10 - 4) ? f - (T.n8 + 10 + (i % 5) * 6) : -1} kind="dots" f={f} scale={sp.h / 80} /> : null}
              </g>
            );
          })}
          {/* 빵집 앞 동전 */}
          {f >= T.n13 + 10 && f < T.n14 + 30
            ? Array.from({ length: Math.min(7, Math.floor((f - (T.n13 + 10)) / 9)) }).map((_, k) => <CoinS key={k} x={BAKER.x + 62} y={1550 - k * 7} s={k === Math.floor((f - (T.n13 + 10)) / 9) - 1 ? pop(f, T.n13 + 10 + k * 9 + 9) : 1} />)
            : null}
          {/* 내려오는 신문 */}
          {f >= T.n12 + 14 && paperT < 1 ? (
            <g transform={`translate(${paperX} ${paperY}) rotate(${Math.sin(paperT * 9) * 25})`}>
              <rect x={-60} y={-40} width={120} height={84} rx={4} fill={P.white} stroke={P.b300} strokeWidth={3} />
              <rect x={-48} y={-30} width={96} height={12} rx={3} fill={P.b700} />
              <rect x={-48} y={-10} width={96} height={6} rx={3} fill={P.b200} />
              <rect x={-48} y={4} width={70} height={6} rx={3} fill={P.b200} />
            </g>
          ) : null}
        </svg>

        {/* 가까이 나오는 플루들(정식 리그) */}
        <div style={{ position: "absolute", left: 0, top: 0, filter: dof > 0.3 && f < T.n4 + 10 ? `blur(${dof / z}px)` : undefined }}>
          {vis(N1.x, N1.y) ? (
            <Mascot x={n1X} y={N1.y} h={N1.h} seed={4} color="sky" look={f < NUDGE1 + 2 ? { x: -0.6, y: 0.5 } : f < NUDGE1 + 12 ? { x: -1, y: 0 } : f < NUDGE2 - 8 ? lookUp(N1.x) : f < NUDGE2 + 12 ? { x: 1, y: -0.1 } : between(f, T.n14 + 6, T.n15 + 10) ? lookTo(N1.x, N1.y - 90, PHONE_SCREEN.x, PHONE_SCREEN.y) : lookUp(N1.x)} shake={fadeWin(f, NUDGE1, NUDGE1 + 14, 4) * 0.4} wide={fadeWin(f, NUDGE1 + 2, NUDGE1 + 30, 4)} tilt={n1Nudge * 10} lift={hop(f, NUDGE1 + 4, 24, 12).lift} squash={hop(f, NUDGE1 + 4, 24, 12).squash} happy={(happyAt(4)) ? 1 : 0} />
          ) : null}
          {vis(N2.x, N2.y) ? (
            <Mascot x={n2X} y={N2.y} h={N2.h} seed={9} color="steel" look={f < NUDGE2 + 2 ? { x: 0.7, y: 0.4 } : f < NUDGE2 + 12 ? { x: -1, y: 0 } : between(f, T.n14 + 6, T.n15 + 10) ? lookTo(N2.x, N2.y - 90, PHONE_SCREEN.x, PHONE_SCREEN.y) : lookUp(N2.x)} shake={fadeWin(f, NUDGE2, NUDGE2 + 14, 4) * 0.4} wide={fadeWin(f, NUDGE2 + 2, NUDGE2 + 30, 4)} lift={hop(f, NUDGE2 + 4, 24, 12).lift} squash={hop(f, NUDGE2 + 4, 24, 12).squash} happy={(happyAt(9)) ? 1 : 0} />
          ) : null}
        </div>
        <div style={{ position: "absolute", left: 0, top: 0, filter: dof > 0.3 ? `blur(${dof / z}px)` : undefined }}>
          {vis(PHONE.x, PHONE.y) ? (
            <Mascot x={phoneX} y={PHONE.y} h={PHONE.h} seed={12} color="indigo" look={between(f, T.n14 + 6, T.n15 + 10) ? { x: 0.6, y: -1 } : f >= informAt(PHONE.x, PHONE.y, 12) ? lookUp(PHONE.x) : { x: -0.5, y: 0.3 }} armUp={phoneOn} happy={(happyAt(12)) ? 1 : 0} />
          ) : null}
          {vis(BAKER.x, BAKER.y) ? (
            <Mascot x={BAKER.x} y={BAKER.y} h={BAKER.h} seed={17} color="sky" look={between(f, T.n13 + 6, T.n14 + 20) ? { x: 1, y: 0.6 } : between(f, T.n14 + 6, T.n15 + 10) ? lookTo(BAKER.x, BAKER.y - 60, PHONE_SCREEN.x, PHONE_SCREEN.y) : f >= informAt(BAKER.x, BAKER.y, 17) ? lookUp(BAKER.x) : { x: -0.4, y: 0.2 }} nod={fadeWin(f, T.n13 + 10, T.n14 + 10, 6) * 0.8} happy={(happyAt(17)) ? 1 : 0} />
          ) : null}
          {vis(JUMPER.x, JUMPER.y) ? (() => {
            const ph = Math.max(0, f - (T.n6 + 10));
            const cyc = 18;
            const tt = (ph % cyc) / cyc;
            const on = f >= T.n6 + 10;
            const lift = on ? Math.sin(tt * Math.PI) * (f > T.n10 ? 70 : 46) : 0;
            const sq = on && tt > 0.9 ? -0.3 : 0;
            return (
              <Mascot
                x={JUMPER.x}
                y={JUMPER.y}
                h={JUMPER.h}
                seed={21}
                color="blue"
                lift={lift}
                squash={sq}
                motion={(fr) => {
                  const p2 = Math.max(0, fr - (T.n6 + 10));
                  const t2 = (p2 % cyc) / cyc;
                  return { x: JUMPER.x, y: JUMPER.y - (fr >= T.n6 + 10 ? Math.sin(t2 * Math.PI) * (fr > T.n10 ? 70 : 46) : 0) };
                }}
                look={between(f, T.n14 + 6, T.n15 + 10) ? lookTo(JUMPER.x, JUMPER.y, PHONE_SCREEN.x, PHONE_SCREEN.y) : lookUp(JUMPER.x)}
                happy={(f >= T.n6 + 10) ? 1 : 0}
                armUp={on ? 0.9 : 0}
                armLUp={on ? 0.9 : 0}
                opacity={pop(f, T.n6 - 6)}
              />
            );
          })() : null}
        </div>
        <Mascot x={heroX} y={HERO.y} h={HERO.h} seed={1} color="blue" look={heroLook} wide={fadeWin(f, eye, eye + 26, 3)} lift={hop(f, eye + 2, 18, 10).lift} squash={hop(f, eye + 2, 18, 10).squash} tilt={heroNudge * 12} armUp={heroNudge} happy={(between(f, eye + 30, T.n4 + 4) || happyAt(1)) ? 1 : 0} />
        {/* 주인공 무리 머리 위 기호 (키에 맞춘 크기) */}
        <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <Pip x={heroX + 34} y={HERO.y - 128} t={between(f, eye + 2, T.n4) ? f - (eye + 2) : -1} kind="!" f={f} scale={0.9} />
          <Pip x={n1X + 34} y={N1.y - 126} t={between(f, NUDGE1 + 4, NUDGE1 + 50) ? f - (NUDGE1 + 4) : -1} kind="!" f={f} scale={0.9} />
          <Pip x={n2X + 34} y={N2.y - 124} t={between(f, NUDGE2 + 4, NUDGE2 + 50) ? f - (NUDGE2 + 4) : -1} kind="!" f={f} scale={0.9} />
          <Pip x={BAKER.x + 26} y={BAKER.y - 96} t={between(f, T.n13 + 30, T.n14 + 20) ? f - (T.n13 + 30) : -1} kind="sweat" f={f} scale={0.8} />
          <Pip x={JUMPER.x + 40} y={JUMPER.y - 110} t={between(f, T.n11, T.n12 + 10) ? f - T.n11 : -1} kind="note" f={f} scale={1} />
        </svg>
        {/* 작은 화면 (새 AI) */}
        {phoneOn > 0.01 ? (
          <svg width={1} height={1} style={{ position: "absolute", left: phoneX + 46, top: PHONE_SCREEN.y, overflow: "visible" }}>
            <g transform={`scale(${phoneOn}) rotate(${sway(f, 3, 3, 40)})`}>
              {[0, 1, 2].map((k) => (
                <circle key={k} r={40 + k * 22 + ((f * 0.8) % 22)} fill="none" stroke={P.b300} strokeWidth={3} opacity={0.5 - k * 0.15} />
              ))}
              <rect x={-24} y={-38} width={48} height={76} rx={9} fill={P.ink} />
              <rect x={-19} y={-31} width={38} height={60} rx={5} fill={P.b600} />
              <text x={0} y={4} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={20} fill={P.white}>
                AI
              </text>
              <path d={`M0,${-22 + Math.sin(f * 0.3) * 2} l3,6 l6,3 l-6,3 l-3,6 l-3,-6 l-6,-3 l6,-3 z`} fill={P.white} transform="translate(10 0) scale(0.6)" />
            </g>
          </svg>
        ) : null}
      </div>
      </div>
      {/* 글자 뒤만 살짝 밝게 — 화면은 끝까지 보인다 */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 760, pointerEvents: "none", background: `linear-gradient(180deg, rgba(250,248,243,0.62) 0%, rgba(250,248,243,0.45) 45%, rgba(250,248,243,0) 100%)` }} />
      {VILLAGE_BEATS.filter((b) => b.lines.length).map((b) => (
        <Kinetic key={b.id} beat={b} start={STARTS[b.id]} speak={b.speak ?? 0.72} halo />
      ))}
      <PaperGrain />
      <Sounds vo={vo} bgm={bgm} />
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={90} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);

const Sounds: React.FC<{ vo?: string; bgm?: string }> = ({ vo, bgm }) => {
  const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const base = vo ? 0.13 : 0.34;
  // 온 동네가 알아채는 톡톡 소리 (거리 순)
  const wave = spots
    .map((s) => informAt(s.x, s.y, s.seed))
    .sort((a, b) => a - b)
    .filter((_, i) => i % 3 === 0);
  return (
    <>
      {bgm ? <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 10, VILLAGE_DURATION - 45, VILLAGE_DURATION - 1], [0, base, base, 0], cl)} /> : null}
      {vo ? <Audio src={staticFile(vo)} /> : null}
      <Sfx at={TILT_START - 2} src="sfx/whoosh-low.wav" v={0.4} />
      <Sfx at={T.n3 - 4} src="sfx/pop.wav" v={0.45} />
      <Sfx at={T.n3 - 2} src="sfx/sparkle.wav" v={0.3} />
      <Sfx at={T.n4 - 6} src="sfx/whoosh-low.wav" v={0.3} />
      <Sfx at={NUDGE1} src="trust/tok.wav" v={0.5} />
      <Sfx at={NUDGE1 + 4} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.n5 - 4} src="sfx/whoosh-low.wav" v={0.3} />
      <Sfx at={NUDGE2} src="trust/tok.wav" v={0.5} />
      <Sfx at={NUDGE2 + 4} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.n6 - 4} src="sfx/riser.wav" v={0.25} />
      {wave.map((a, i) => (
        <Sfx key={`w${i}`} at={a} src={i % 2 ? "sfx/pop.wav" : "trust/tok.wav"} v={0.16} />
      ))}
      <Sfx at={T.n7} src="premium/shimmer.wav" v={0.45} />
      <Sfx at={T.n7 + 4} src="sfx/ding.wav" v={0.3} />
      <Sfx at={T.n8 + 10} src="sfx/pop.wav" v={0.2} />
      <Sfx at={T.n8 + 22} src="sfx/pop.wav" v={0.2} />
      <Sfx at={T.n10 + 30} src="premium/swoosh.wav" v={0.35} />
      {[0, 18, 36, 54, 72].map((d) => (
        <Sfx key={`j${d}`} at={T.n11 + d} src="sfx/click.wav" v={0.18} />
      ))}
      <Sfx at={T.n12 - 4} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.n12 + 14} src="premium/air.wav" v={0.35} />
      <Sfx at={T.n12 + 58} src="trust/tok.wav" v={0.4} />
      <Sfx at={T.n13 - 4} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.n13 + 20} src="sfx/ding.wav" v={0.3} />
      {Array.from({ length: 7 }).map((_, k) => (
        <Sfx key={`c${k}`} at={T.n13 + 19 + k * 9} src="premium/glass.wav" v={0.18} />
      ))}
      <Sfx at={T.n14 - 4} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.n14 + 6} src="premium/switch.wav" v={0.4} />
      <Sfx at={T.n14 + 10} src="sfx/sparkle.wav" v={0.35} />
      <Sfx at={T.n15 - 4} src="sfx/whoosh-low.wav" v={0.35} />
      <Sfx at={T.n15 + 10} src="premium/shimmer.wav" v={0.35} />
      <Sfx at={T.n16} src="sfx/riser.wav" v={0.2} />
      <Sfx at={PART} src="premium/swoosh.wav" v={0.35} />
      {[0, 6, 12, 18].map((d) => (
        <Sfx key={`p${d}`} at={PART + 4 + d} src="trust/tok.wav" v={0.2} />
      ))}
      <Sfx at={PART + 30} src="sfx/sparkle.wav" v={0.35} />
    </>
  );
};
