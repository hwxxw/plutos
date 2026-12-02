import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Beat, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { Label, Prism, TONES } from "./shapes";
import { FLOOR, P, bob, clamp, easeOut, lerp, pop, ramp, sway } from "./theme";

// ─────────────────────────────────────────────────────────────
// 경제 동화 〈늑대는 왜 벽돌값이 오르길 기다렸을까?〉
// 장면 길이는 녹음(public/vo/fable_vo.wav)의 문장 시작 시각에 맞춘 값. 마지막 두 장면은 화면 자막만.
// 등장인물은 모두 플루: 돼지(하늘+돼지 분장), 늑대(남색+늑대 분장), 가게 주인(앞치마), 앵커(넥타이), 시장(어깨띠)
// ─────────────────────────────────────────────────────────────
export const FB_BEATS: Beat[] = [
  { id: "f1", dur: 89, speak: 0.84, lines: [{ t: "아기 돼지 삼 형제는", k: "l" }, { t: "전부 *살아남았습니다.*", k: "h" }] },
  { id: "f2", dur: 137, speak: 0.87, lines: [{ t: "그런데 그날부터 늑대들은", k: "l" }, { t: "사냥을 나가기 전에", k: "l" }, { t: "꼭 하나를 확인했어요.", k: "h" }] },
  { id: "f3", dur: 54, speak: 0.77, lines: [{ t: "오늘 *벽돌값이*", k: "h" }, { t: "얼마인지.", k: "l" }] },
  { id: "f4", dur: 90, speak: 0.8, lines: [{ t: "시작은", k: "l" }, { t: "돼지 나라 저녁 뉴스였습니다.", k: "h" }] },
  { id: "f5", dur: 89, speak: 0.88, lines: [{ t: "늑대가 지푸라기집과 나무집을", k: "l" }, { t: "차례로 무너뜨렸지만,", k: "h" }] },
  { id: "f6", dur: 80, speak: 0.83, lines: [{ t: "벽돌집으로 피한 삼 형제는", k: "l" }, { t: "*모두 무사했습니다.*", k: "h" }] },
  { id: "f7", dur: 141, speak: 0.89, lines: [{ t: "다음 날 아침, 벽돌 가게 앞에", k: "l" }, { t: "나라에서 제일 긴 줄이", k: "h" }, { t: "생겼어요.", k: "l" }] },
  { id: "f8", dur: 159, speak: 0.88, lines: [{ t: "평소엔 벽돌을 쳐다도 안 보던", k: "l" }, { t: "돼지들까지 전부 집을", k: "l" }, { t: "다시 짓겠다고 나온 거죠.", k: "h" }] },
  { id: "f9", dur: 119, speak: 0.83, lines: [{ t: "그런데 가마에서", k: "l" }, { t: "오늘 구워낸 벽돌은", k: "l" }, { t: "딱 *백 장이었어요.*", k: "h" }] },
  { id: "f10", dur: 69, speak: 0.89, lines: [{ t: '"원래 한 장에 한 닢이죠?', k: "l" }, { t: '열 장 주세요."', k: "h" }] },
  { id: "f11", dur: 76, speak: 0.85, lines: [{ t: '"잠깐,', k: "l" }, { t: '전 한 장에 *두 닢* 낼게요!"', k: "h" }] },
  { id: "f12", dur: 76, speak: 0.93, lines: [{ t: "그러자 줄 맨 뒤에서", k: "l" }, { t: "한 돼지가 소리쳤습니다.", k: "h" }] },
  { id: "f13", dur: 96, speak: 0.81, lines: [{ t: '"한 장에 *다섯 닢!*', k: "h" }, { t: '남은 거 전부 주세요."', k: "l" }] },
  { id: "f14", dur: 103, speak: 0.89, lines: [{ t: "어제랑 똑같은 벽돌인데", k: "l" }, { t: "가격은 *다섯 배가* 됐어요.", k: "h" }] },
  { id: "f15", dur: 81, speak: 0.89, lines: [{ t: "벽돌을 사려는 돼지는", k: "l" }, { t: "하룻밤 새 늘었는데,", k: "h" }] },
  { id: "f16", dur: 78, speak: 0.74, lines: [{ t: "벽돌을 굽는 데는", k: "l" }, { t: "*시간이 걸리거든요.*", k: "h" }] },
  { id: "f17", dur: 138, speak: 0.87, lines: [{ t: "그날 저녁, 늑대는", k: "l" }, { t: "벽돌 가게 맞은편에", k: "h" }, { t: "가만히 앉아 있었습니다.", k: "l" }] },
  { id: "f18", dur: 126, speak: 0.84, lines: [{ t: "돈이 모자라 빈 수레를 끌고", k: "l" }, { t: "돌아가는 돼지만", k: "h" }, { t: "따라가면 됐으니까요.", k: "l" }] },
  { id: "f19", dur: 133, speak: 0.87, lines: [{ t: "그리고 다음 날 아침,", k: "l" }, { t: "돼지 나라 뉴스는", k: "h" }, { t: "이렇게 시작했습니다.", k: "l" }] },
  { id: "f20", dur: 136, speak: 0.85, lines: [{ t: '"어젯밤에도 벽돌집에서는', k: "l" }, { t: "단 한 마리의 희생자도", k: "h" }, { t: '나오지 않았습니다."', k: "l" }] },
  { id: "f21", dur: 100, speak: 0.6, lines: [{ t: "여러분이 돼지 나라", k: "l" }, { t: "*시장이라면*", k: "h" }, { t: "제일 먼저 뭘 하시겠어요?", k: "l" }] },
  { id: "f22", dur: 120, speak: 0.6, lines: [{ t: "댓글로 남겨주세요.", k: "h" }, { t: "다음 경제 동화는", k: "l" }, { t: "팔로우하고 만나보세요.", k: "l" }] },
];
const STARTS: Record<string, number> = {};
{
  let acc = 0;
  for (const b of FB_BEATS) {
    STARTS[b.id] = acc;
    acc += b.dur;
  }
}
export const FB_DURATION = FB_BEATS.reduce((a, b) => a + b.dur, 0);
type FId = `f${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22}`;
const T = STARTS as Record<FId, number>;

// ── 보조 ──
const hop = (f: number, start: number, height = 60, dur = 16) => {
  const t = (f - start) / dur;
  if (t < 0 || t > 1) return { lift: 0, squash: t > 1 && t < 1.6 ? Math.sin(((t - 1) / 0.6) * Math.PI) * 0.6 : 0 };
  return { lift: Math.sin(t * Math.PI) * height, squash: t < 0.15 ? -0.4 : -0.15 };
};
const sumHops = (fr: number, hs: [number, number, number?][]) =>
  hs.reduce(
    (acc, [st, ht, du]) => {
      const h = hop(fr, st, ht, du ?? 16);
      return { lift: acc.lift + h.lift, squash: acc.squash + h.squash };
    },
    { lift: 0, squash: 0 },
  );
const between = (f: number, a: number, b: number) => f >= a && f < b;
const fadeWin = (f: number, a: number, b: number, k = 6) => clamp(Math.min((f - a) / k, (b - f) / k));
const fly = (f: number, start: number, dur: number, from: [number, number], to: [number, number], arc = 160) => {
  const t = clamp((f - start) / dur);
  const e = Easing.bezier(0.3, 0, 0.4, 1)(t);
  return { x: lerp(from[0], to[0], e), y: lerp(from[1], to[1], e) - Math.sin(t * Math.PI) * arc, t };
};

// ── 카메라 [프레임, x, 확대, 바닥선에 오는 월드 y] ──
const X = { s0: 540, s1: 2200, s2: 3900, s4: 6400, s5: 8000, s6: 9800, s7: 11600 };
const CAM: [number, number, number, number][] = [
  [0, X.s0, 1.1, FLOOR],
  [T.f1 + 70, X.s0, 1.0, FLOOR],
  [T.f2 + 10, X.s0, 1.0, FLOOR],
  [T.f2 + 44, 780, 1.0, FLOOR],
  [T.f3, 780, 1.0, FLOOR],
  [T.f3 + 20, 900, 1.3, FLOOR - 140],
  [T.f4, 900, 1.3, FLOOR - 140],
  [T.f4 + 28, X.s1, 1, FLOOR],
  [T.f6 + 40, X.s1, 1, FLOOR],
  [T.f7, X.s1, 1.04, FLOOR],
  [T.f7 + 28, 3800, 1, FLOOR],
  [T.f7 + 40, 3800, 1, FLOOR],
  [T.f7 + 96, 4520, 1, FLOOR],
  [T.f8 + 8, 4520, 1, FLOOR],
  [T.f8 + 40, 4420, 0.56, FLOOR],
  [T.f9, 4420, 0.56, FLOOR],
  [T.f9 + 26, 3560, 1, FLOOR],
  [T.f10, 3560, 1, FLOOR],
  [T.f10 + 18, 3800, 1, FLOOR],
  [T.f12 + 4, 3800, 1, FLOOR],
  [T.f12 + 34, 4900, 1, FLOOR],
  [T.f14, 4900, 1, FLOOR],
  [T.f14 + 24, 3740, 1.08, FLOOR],
  [T.f15, 3740, 1.08, FLOOR],
  [T.f15 + 26, X.s4, 1, FLOOR],
  [T.f17, X.s4, 1, FLOOR],
  [T.f17 + 28, X.s5, 1, FLOOR],
  [T.f18 + 30, X.s5, 1, FLOOR],
  [T.f18 + 128, 8720, 1, FLOOR],
  [T.f19, 8720, 1, FLOOR],
  [T.f19 + 28, X.s6, 1, FLOOR],
  [T.f20 + 40, X.s6, 1, FLOOR],
  [T.f20 + 120, 10240, 1.12, FLOOR],
  [T.f21, 10240, 1.12, FLOOR],
  [T.f21 + 26, X.s7, 1, FLOOR],
];
const camEase = Easing.bezier(0.65, 0, 0.25, 1);
const camAt = (f: number) => {
  for (let i = 0; i < CAM.length - 1; i++) {
    const [f0, x0, z0, y0] = CAM[i];
    const [f1, x1, z1, y1] = CAM[i + 1];
    if (f <= f1) {
      const t = camEase(clamp((f - f0) / Math.max(1, f1 - f0)));
      return { x: lerp(x0, x1, t), z: Math.exp(lerp(Math.log(z0), Math.log(z1), t)), y: lerp(y0, y1, t) };
    }
  }
  const l = CAM[CAM.length - 1];
  return { x: l[1], z: l[2], y: l[3] };
};

// ─────────────────────────────────────────────────────────────
// 소품
// ─────────────────────────────────────────────────────────────
const BrickRows: React.FC<{ w: number; h: number; top?: number; c1?: string; c2?: string }> = ({ w, h, top = 0, c1 = P.b500, c2 = P.b700 }) => (
  <g>
    {Array.from({ length: Math.floor((h - top) / 34) }).map((_, r) =>
      Array.from({ length: Math.ceil(w / 70) + 1 }).map((__, c) => {
        const x = c * 70 - (r % 2 ? 35 : 0) + 6;
        const ww = Math.min(62, w - 6 - x);
        if (x > w - 10 || ww < 8 || x < 0) return null;
        return <rect key={`${r}${c}`} x={x} y={top + 6 + r * 34} width={ww} height={26} rx={4} fill={(r + c) % 3 ? c1 : c2} />;
      }),
    )}
  </g>
);

const BrickHouse: React.FC<{ x: number; f: number; w?: number; h?: number; s?: number; base?: number }> = ({ x, f, w = 330, h = 280, s = 1, base = FLOOR }) => (
  <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${x}px ${base}px`, transform: `scale(${s})` }}>
    {[0, 1, 2].map((i) => {
      const ph = ((f + i * 20) % 60) / 60;
      return <div key={i} style={{ position: "absolute", left: x + w * 0.28 + ph * 24 - 16, top: base - h - 190 - ph * 120, width: 32 * (0.6 + ph), height: 32 * (0.6 + ph), borderRadius: "50%", background: P.b200, opacity: (1 - ph) * 0.9 }} />;
    })}
    <Prism x={x + w * 0.28} y={base - h - 40} w={46} h={90} d={26} tone={TONES.deep} radius={4} />
    <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
      <path d={`M${x - w / 2 - 26},${base - h + 4} L${x},${base - h - 150} L${x + w / 2 + 26},${base - h + 4} Z`} fill={P.b900} />
    </svg>
    <Prism x={x} y={base} w={w} h={h} d={60} tone={{ front: P.b600, side: P.b800, top: P.b500 }}>
      <BrickRows w={w} h={h} />
      <rect x={w / 2 - 40} y={h - 120} width={80} height={120} rx={10} fill={P.b900} />
      <rect x={30} y={60} width={70} height={62} rx={8} fill={Math.floor(f / 40) % 3 ? P.b100 : P.white} />
    </Prism>
  </div>
);

const Board: React.FC<{ x: number; y: number; w: number; title: string; value: string; f: number; s?: number; accent?: boolean }> = ({ x, y, w, title, value, f, s = 1, accent }) => (
  <div style={{ position: "absolute", left: x, top: y + bob(f, x, 2, 70), transform: `translate(-50%,-50%) rotate(${sway(f, x, 1.2, 80)}deg) scale(${s})`, width: w, background: P.white, border: `6px solid ${P.ink}`, borderRadius: 18, fontFamily: FONT_FAMILY, textAlign: "center", padding: "8px 0 12px" }}>
    <div style={{ fontWeight: 700, fontSize: 26, color: P.b700 }}>{title}</div>
    <div style={{ fontWeight: 900, fontSize: 52, color: accent ? P.b600 : P.ink, letterSpacing: "-0.03em" }}>{value}</div>
  </div>
);

const Paddle: React.FC<{ x: number; y: number; text: string; s: number; f: number; big?: boolean; rot?: number }> = ({ x, y, text, s, f, big, rot = 0 }) =>
  s > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-100%) rotate(${rot + sway(f, x, 4, 30)}deg) scale(${s})`, transformOrigin: "50% 100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ background: big ? P.b600 : P.white, color: big ? P.white : P.ink, border: `6px solid ${P.ink}`, borderRadius: 999, minWidth: big ? 190 : 140, padding: big ? "18px 22px 20px" : "12px 18px 14px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: big ? 50 : 36, textAlign: "center", whiteSpace: "nowrap", letterSpacing: "-0.03em" }}>{text}</div>
      <div style={{ width: 14, height: big ? 90 : 70, background: P.ink, borderRadius: 6 }} />
    </div>
  ) : null;

const Coin: React.FC<{ x: number; y: number; r?: number; rot?: number; s?: number }> = ({ x, y, r = 22, rot = 0, s = 1 }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <g transform={`rotate(${rot}) scale(${s})`}>
      <ellipse cx={3} cy={3} rx={r} ry={r} fill={P.b800} />
      <circle r={r} fill={P.b300} />
      <circle r={r * 0.7} fill="none" stroke={P.b700} strokeWidth={4} />
      <text textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={r} fill={P.b800}>
        닢
      </text>
    </g>
  </svg>
);

const Hammer: React.FC<{ x: number; y: number; f: number; seed: number }> = ({ x, y, f, seed }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: y + bob(f, seed, 3, 20), overflow: "visible" }}>
    <g transform={`rotate(${-30 + Math.sin(f * 0.4 + seed) * 18})`}>
      <rect x={-6} y={-10} width={12} height={70} rx={5} fill={P.b900} />
      <rect x={-26} y={-26} width={52} height={24} rx={6} fill={P.b500} />
    </g>
  </svg>
);

const Cart: React.FC<{ x: number; tilt?: number; roll?: number }> = ({ x, tilt = 0, roll = 0 }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: FLOOR, overflow: "visible" }}>
    <g transform={`rotate(${tilt})`}>
      <path d="M-90,-96 L90,-96 L76,-34 L-76,-34 Z" fill={P.b400} stroke={P.ink} strokeWidth={6} />
      <line x1={-80} y1={-74} x2={80} y2={-74} stroke={P.ink} strokeWidth={4} opacity={0.4} />
      <line x1={90} y1={-96} x2={150} y2={-130} stroke={P.ink} strokeWidth={10} strokeLinecap="round" />
      {[-52, 52].map((wx) => (
        <g key={wx} transform={`translate(${wx} -22)`}>
          <circle r={22} fill={P.ink} />
          <line x1={0} y1={0} x2={Math.cos(roll) * 16} y2={Math.sin(roll) * 16} stroke={P.b300} strokeWidth={5} />
        </g>
      ))}
    </g>
  </svg>
);

const NewsSet: React.FC<{ x: number; f: number; title: string; morning?: boolean; children?: React.ReactNode; anchorPose?: Partial<React.ComponentProps<typeof Mascot>> }> = ({ x, f, title, children, anchorPose }) => {
  const sx = x + 230;
  return (
    <>
      <div style={{ position: "absolute", left: x + 60, top: 640 + bob(f, x, 2, 90), transform: "translate(-50%,-50%)", display: "flex", alignItems: "center", gap: 12, background: P.ink, color: P.white, borderRadius: 14, padding: "10px 22px 12px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 34, whiteSpace: "nowrap" }}>
        <span style={{ width: 16, height: 16, borderRadius: 8, background: Math.floor(f / 15) % 2 ? P.b400 : P.white, display: "inline-block" }} />
        {title}
      </div>
      {/* 화면 */}
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        <rect x={sx - 220} y={FLOOR - 600} width={440} height={330} rx={18} fill={P.b900} />
        <rect x={sx - 18} y={FLOOR - 270} width={36} height={270} fill={P.b800} />
      </svg>
      <div style={{ position: "absolute", left: sx - 204, top: FLOOR - 584, width: 408, height: 298, borderRadius: 10, overflow: "hidden", background: P.b100 }}>
        <div style={{ position: "absolute", left: -(sx - 204), top: -(FLOOR - 584) }}>{children}</div>
      </div>
      <Mascot x={x - 150} y={FLOOR - 105} h={250} seed={90} color="steel" costume="pig" tie shadow={false} {...anchorPose} />
      <Prism x={x - 150} y={FLOOR} w={360} h={150} d={70} tone={TONES.deep}>
        <rect x={20} y={20} width={320} height={22} rx={10} fill={P.b600} />
        <Label x={180} y={95} text="NEWS" size={40} color={P.b300} weight={900} />
      </Prism>
    </>
  );
};

// 화면 속 작은 집들
const StrawHut: React.FC<{ x: number; f: number; fall: number }> = ({ x, f, fall }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: FLOOR - 410, overflow: "visible" }}>
    <g transform={`translate(0 ${fall * 40}) rotate(${fall * -24}) scale(1 ${1 - fall * 0.7})`} opacity={1 - fall * 0.8}>
      <path d="M-70,0 L0,-90 L70,0 Z" fill={P.b300} />
      <rect x={-56} y={0} width={112} height={80} fill={P.b200} />
      {[-40, -20, 0, 20, 40].map((lx) => (
        <line key={lx} x1={lx} y1={4} x2={lx + Math.sin(f * 0.2 + lx) * 2} y2={78} stroke={P.b300} strokeWidth={5} />
      ))}
    </g>
    {fall > 0.1
      ? [0, 1, 2, 3].map((i) => <rect key={i} x={-50 + i * 30} y={70 + fall * 10} width={30} height={6} rx={3} fill={P.b300} transform={`rotate(${i * 25 - 30})`} />)
      : null}
  </svg>
);
const WoodHut: React.FC<{ x: number; fall: number }> = ({ x, fall }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: FLOOR - 410, overflow: "visible" }}>
    <g transform={`translate(0 ${fall * 40}) rotate(${fall * 22}) scale(1 ${1 - fall * 0.7})`} opacity={1 - fall * 0.8}>
      <path d="M-70,0 L0,-80 L70,0 Z" fill={P.b700} />
      <rect x={-56} y={0} width={112} height={80} fill={P.b400} />
      {[16, 36, 56].map((ly) => (
        <line key={ly} x1={-56} y1={ly} x2={56} y2={ly} stroke={P.b700} strokeWidth={5} />
      ))}
    </g>
  </svg>
);

// ─────────────────────────────────────────────────────────────
// 장면 0 — 살아남은 삼 형제 / 벽돌값을 확인하는 늑대들
// ─────────────────────────────────────────────────────────────
const Station0: React.FC<{ f: number }> = ({ f }) => {
  const pigs = [
    { x: 520, h: 200, seed: 11 },
    { x: 650, h: 180, seed: 12 },
    { x: 770, h: 160, seed: 13 },
  ];
  const wolfIn = ramp(f, T.f2 + 18, 34, easeOut);
  const wolves = [
    { x0: 1500, x: 1060, seed: 21, h: 250 },
    { x0: 1650, x: 1200, seed: 22, h: 230 },
  ];
  const signS = pop(f, T.f2 + 40);
  const qS = pop(f, T.f3 + 12, 30, 10, 200);
  return (
    <>
      <BrickHouse x={300} f={f} />
      {pigs.map((p, i) => {
        const hp = sumHops(f, [[10 + i * 8, 50, 16], [44 + i * 8, 40, 14]]);
        return (
          <Mascot
            key={i}
            x={p.x}
            y={FLOOR}
            h={p.h}
            seed={p.seed}
            color="sky"
            costume="pig"
            lift={hp.lift}
            squash={hp.squash}
            motion={(fr) => ({ x: p.x, y: FLOOR - sumHops(fr, [[10 + i * 8, 50, 16], [44 + i * 8, 40, 14]]).lift })}
            happy={f < T.f2 + 30 ? 1 : 0}
            armUp={f < T.f2 ? 1 : 0}
            look={f >= T.f2 + 30 ? { x: 1, y: 0 } : undefined}
            wide={fadeWin(f, T.f2 + 34, T.f4, 6)}
            emote={f < T.f2 ? "spark" : "sweat"}
            emoteT={f < T.f2 ? f - (14 + i * 8) : f - (T.f2 + 40 + i * 6)}
          />
        );
      })}
      {/* 벽돌값 알림판 */}
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        <rect x={927} y={FLOOR - 300} width={14} height={300} fill={P.b900} />
      </svg>
      <Board x={934} y={FLOOR - 370} w={240} title="오늘 벽돌값" value="1장 = 1닢" f={f} s={signS} />
      {qS > 0.01 ? (
        <div style={{ position: "absolute", left: 1060, top: FLOOR - 470 + bob(f, 7, 4, 30), transform: `translate(-50%,-50%) scale(${qS})`, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 90, color: P.b600 }}>?</div>
      ) : null}
      {wolves.map((w, i) => {
        const x = lerp(w.x0, w.x, wolfIn);
        return (
          <Mascot
            key={i}
            x={x}
            y={FLOOR}
            h={w.h}
            seed={w.seed}
            color="navy"
            costume="wolf"
            flip
            sly={0.55 + 0.2 * Math.sin(f * 0.05 + i)}
            walk={wolfIn > 0 && wolfIn < 1 ? 1 : 0}
            motion={(fr) => ({ x: lerp(w.x0, w.x, ramp(fr, T.f2 + 18, 34, easeOut)), y: FLOOR })}
            look={f < T.f3 ? { x: 0.8, y: -0.4 } : { x: 0.6, y: -0.9 }}
            nod={fadeWin(f, T.f3 + 20, T.f4 + 10, 6) * 0.8}
          />
        );
      })}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 1 — 돼지 나라 저녁 뉴스
// ─────────────────────────────────────────────────────────────
const Station1: React.FC<{ f: number }> = ({ f }) => {
  const x = X.s1;
  const sx = x + 230;
  const fall1 = ramp(f, T.f5 + 34, 14, Easing.bezier(0.5, 0, 0.8, 0.6));
  const fall2 = ramp(f, T.f5 + 66, 14, Easing.bezier(0.5, 0, 0.8, 0.6));
  const brickS = pop(f, T.f6 + 4, 30, 11, 170);
  const blow = between(f, T.f5 + 14, T.f5 + 84);
  const okS = pop(f, T.f6 + 40);
  return (
    <NewsSet
      x={x}
      f={f}
      title="돼지 나라 저녁 뉴스"
      anchorPose={{ look: f < T.f5 ? { x: 0.2, y: -0.2 } : { x: 1, y: -0.4 }, wide: Math.max(fadeWin(f, T.f5 + 34, T.f5 + 60, 4), fadeWin(f, T.f5 + 66, T.f6, 4)), happy: f > T.f6 + 30 ? 1 : 0, nod: fadeWin(f, T.f4 + 10, T.f4 + 60, 6) * 0.6 }}
    >
      {/* 화면 속 */}
      {f < T.f6 + 4 ? (
        <>
          <StrawHut x={sx - 110} f={f} fall={fall1} />
          <WoodHut x={sx + 30} fall={fall2} />
          {f >= T.f5 ? (
            <Mascot x={sx + 150} y={FLOOR - 330} h={110} seed={23} color="navy" costume="wolf" flip sly={0.4} shadow={false} squash={blow ? -0.25 - 0.15 * Math.sin(f * 0.6) : 0} look={{ x: 1, y: 0 }} />
          ) : null}
          {blow ? (
            <svg width={1} height={1} style={{ position: "absolute", left: sx + 90, top: FLOOR - 390, overflow: "visible" }}>
              {[0, 1, 2].map((i) => {
                const ph = ((f * 0.06 + i / 3) % 1 + 1) % 1;
                return <path key={i} d={`M${-ph * 160},${-20 + i * 22} q-20,-12 -40,0`} stroke={P.b500} strokeWidth={6} fill="none" strokeLinecap="round" opacity={1 - ph} />;
              })}
            </svg>
          ) : null}
        </>
      ) : (
        <>
          <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${sx}px ${FLOOR - 310}px`, transform: `scale(${brickS})` }}>
            <BrickHouse x={sx} f={f} w={170} h={110} base={FLOOR - 310} />
          </div>
          {[0, 1, 2].map((i) => (
            <Mascot key={i} x={sx - 150 + i * 60 + (i === 2 ? 180 : 0)} y={FLOOR - 310} h={70} seed={31 + i} color="sky" costume="pig" shadow={false} happy={1} lift={hop(f, T.f6 + 20 + i * 6, 16, 12).lift} />
          ))}
        </>
      )}
      {okS > 0.01 ? (
        <div style={{ position: "absolute", left: sx, top: FLOOR - 250, transform: `translate(-50%,-50%) scale(${okS})`, background: P.b600, color: P.white, borderRadius: 30, padding: "4px 16px 6px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 30, whiteSpace: "nowrap" }}>
          삼 형제 모두 무사
        </div>
      ) : null}
    </NewsSet>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 2·3 — 벽돌 가게의 긴 줄, 가마, 값 부르기
// ─────────────────────────────────────────────────────────────
const SHOP = 3700;
const KILN = 3400;
const QUEUE = Array.from({ length: 9 }).map((_, i) => ({ x: 3920 + i * 118, h: 170 + ((i * 37) % 3) * 14, seed: 40 + i }));
const LATE = [5060, 5180, 5300];
const priceAt = (f: number) => (f < T.f11 + 46 ? 1 : f < T.f13 + 20 ? 2 : 5);

const Kiln: React.FC<{ x: number; f: number; open: number }> = ({ x, f, open }) => (
  <>
    {[0, 1, 2].map((i) => {
      const ph = ((f + i * 18) % 54) / 54;
      return <div key={i} style={{ position: "absolute", left: x + 60 + ph * 20 - 18, top: FLOOR - 430 - ph * 140, width: 36 * (0.6 + ph), height: 36 * (0.6 + ph), borderRadius: "50%", background: P.b200, opacity: (1 - ph) * 0.9 }} />;
    })}
    <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
      <rect x={x + 44} y={FLOOR - 420} width={40} height={120} fill={P.b900} />
      <path d={`M${x - 150},${FLOOR} L${x - 150},${FLOOR - 160} Q${x - 150},${FLOOR - 330} ${x},${FLOOR - 330} Q${x + 150},${FLOOR - 330} ${x + 150},${FLOOR - 160} L${x + 150},${FLOOR} Z`} fill={P.b800} />
      <BrickArch x={x} />
      <path d={`M${x - 70},${FLOOR} L${x - 70},${FLOOR - 90} Q${x},${FLOOR - 170} ${x + 70},${FLOOR - 90} L${x + 70},${FLOOR} Z`} fill={P.b900} />
      {/* 불꽃 */}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${x - 40 + i * 40},${FLOOR - 10} q${-14},-40 0,-${60 + 20 * Math.sin(f * 0.4 + i)} q14,40 0,${60 + 20 * Math.sin(f * 0.4 + i)}`}
          fill={i === 1 ? P.b300 : P.b500}
          opacity={0.6 + 0.4 * open}
        />
      ))}
    </svg>
    <div style={{ position: "absolute", left: x, top: FLOOR - 372, transform: "translate(-50%,-50%)", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 30, color: P.b200 }}>가마</div>
  </>
);
const BrickArch: React.FC<{ x: number }> = ({ x }) => (
  <g>
    {Array.from({ length: 4 }).map((_, r) =>
      Array.from({ length: 5 }).map((__, c) => (
        <rect key={`${r}${c}`} x={x - 140 + c * 58 + (r % 2 ? 29 : 0)} y={FLOOR - 150 + r * 34} width={50} height={26} rx={4} fill={P.b700} opacity={0.6} />
      )),
    )}
  </g>
);

const Station2: React.FC<{ f: number }> = ({ f }) => {
  const price = priceAt(f);
  const flip = (at: number) => (f >= at && f < at + 10 ? Math.abs(Math.cos(((f - at) / 10) * Math.PI)) : 1);
  const priceFlip = Math.min(flip(T.f11 + 46), flip(T.f13 + 20));
  const kilnOpen = ramp(f, T.f9 + 30, 16);
  const nBricks = Math.floor(clamp((f - (T.f9 + 40)) / 46) * 10);
  const countS = pop(f, T.f9 + 70);
  // 값 부르기 팻말
  const p1 = pop(f, T.f10 + 8) * (1 - ramp(f, T.f12 + 30, 10));
  const p2 = pop(f, T.f11 + 20) * (1 - ramp(f, T.f12 + 30, 10));
  const p5 = pop(f, T.f13 + 4, 30, 8, 220);
  const lastIdx = QUEUE.length - 1;
  const stampS = pop(f, T.f14 + 56, 30, 8, 220);
  return (
    <>
      <Kiln x={KILN} f={f} open={kilnOpen} />
      {/* 가게 */}
      <Prism x={SHOP} y={FLOOR} w={300} h={300} d={80} tone={TONES.light}>
        <BrickRows w={300} h={300} top={70} c1={P.b300} c2={P.b400} />
        <rect x={0} y={0} width={300} height={60} fill={P.white} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M${i * 50},0 L${i * 50 + 50},0 L${i * 50 + 50},50 Q${i * 50 + 25},${66 + Math.sin(f * 0.15 + i) * 3} ${i * 50},50 Z`} fill={i % 2 ? P.white : P.b600} />
        ))}
        <rect x={100} y={170} width={100} height={130} rx={8} fill={P.b900} />
      </Prism>
      <Board x={SHOP + 10} y={FLOOR - 450} w={250} title="벽돌 1장" value={`${price}닢`} f={f} s={priceFlip} accent={price > 1} />
      <div style={{ position: "absolute", left: SHOP + 10, top: FLOOR - 560, transform: "translate(-50%,-50%)", background: P.ink, color: P.white, borderRadius: 12, padding: "6px 18px 8px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 30, whiteSpace: "nowrap" }}>벽돌 가게</div>
      {stampS > 0.01 ? (
        <div style={{ position: "absolute", left: SHOP + 170, top: FLOOR - 500, transform: `translate(-50%,-50%) rotate(-12deg) scale(${stampS})`, border: `8px solid ${P.b600}`, color: P.b600, background: "rgba(255,255,255,0.85)", borderRadius: 14, padding: "2px 18px 6px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 64 }}>×5</div>
      ) : null}
      {stampS > 0.01 ? (
        <div style={{ position: "absolute", left: SHOP + 10, top: FLOOR - 640, transform: `translate(-50%,-50%) scale(${stampS})`, fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 30, color: P.ink, whiteSpace: "nowrap" }}>
          어제 <span style={{ textDecoration: "line-through" }}>1닢</span> → 오늘 <span style={{ color: P.b600, fontWeight: 900 }}>5닢</span>
        </div>
      ) : null}
      {/* 가게 주인 */}
      <Mascot x={SHOP} y={FLOOR} h={200} seed={39} color="steel" costume="pig" apron look={f < T.f10 ? { x: 1, y: 0 } : { x: 1, y: -0.3 }} wide={fadeWin(f, T.f13 + 6, T.f15, 6)} happy={between(f, T.f11 + 46, T.f13) ? 1 : 0} />
      {/* 갓 구운 벽돌 더미 */}
      {Array.from({ length: nBricks }).map((_, i) => (
        <svg key={i} width={1} height={1} style={{ position: "absolute", left: SHOP - 230 + (i % 2) * 34, top: FLOOR - 26 - Math.floor(i / 2) * 24, overflow: "visible" }}>
          <rect x={-30} y={-10} width={60} height={22} rx={4} fill={P.b600} stroke={P.b800} strokeWidth={3} />
        </svg>
      ))}
      {countS > 0.01 ? (
        <div style={{ position: "absolute", left: SHOP - 210, top: FLOOR - 220 + bob(f, 5, 4, 40), transform: `translate(-50%,-50%) scale(${countS})`, background: P.ink, color: P.white, borderRadius: 14, padding: "8px 16px 10px", fontFamily: FONT_FAMILY, textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontWeight: 600, fontSize: 22, opacity: 0.8 }}>오늘 구운 벽돌</div>
          <div style={{ fontWeight: 900, fontSize: 40 }}>100장</div>
        </div>
      ) : null}
      {/* 줄 선 돼지들 */}
      {QUEUE.map((q, i) => {
        const hp = sumHops(f, i === 0 ? [[T.f10 + 6, 30, 12]] : i === 1 ? [[T.f11 + 18, 40, 12]] : i === lastIdx ? [[T.f13 + 2, 90, 18]] : [[T.f14 + 30 + (i % 3) * 4, 20, 10]]);
        const motion = (fr: number) => ({ x: q.x, y: FLOOR - sumHops(fr, i === lastIdx ? [[T.f13 + 2, 90, 18]] : [[T.f10 + 6, 30, 12]]).lift });
        return (
          <Mascot
            key={i}
            x={q.x}
            y={FLOOR}
            h={q.h}
            seed={q.seed}
            color="sky"
            costume="pig"
            flip
            motion={motion}
            lift={hp.lift}
            squash={hp.squash}
            look={between(f, T.f12, T.f14) && i < lastIdx ? { x: 1, y: -0.2 } : undefined}
            armUp={(i === 0 && p1 > 0.5) || (i === 1 && p2 > 0.5) || (i === lastIdx && p5 > 0.5) ? 1 : 0}
            wide={Math.max(fadeWin(f, T.f13 + 4, T.f15, 6) * (i === lastIdx ? 0 : 1), fadeWin(f, T.f9 + 70, T.f10, 6))}
            happy={i === lastIdx && f > T.f13 + 20 ? 1 : 0}
            emote={i === 3 && f > T.f14 ? "sweat" : i === 5 && between(f, T.f7 + 40, T.f8) ? "?" : undefined}
            emoteT={i === 3 ? f - (T.f14 + 30) : f - (T.f7 + 46)}
          />
        );
      })}
      {/* 늦게 달려오는 돼지들(망치를 들고) */}
      {LATE.map((x, i) => {
        const inT = ramp(f, T.f8 + 30 + i * 12, 40, easeOut);
        if (inT <= 0) return null;
        const px = lerp(x + 900, x, inT);
        return (
          <React.Fragment key={i}>
            <Mascot x={px} y={FLOOR} h={170} seed={60 + i} color="sky" costume="pig" flip walk={inT < 1 ? 1 : 0} motion={(fr) => ({ x: lerp(x + 900, x, ramp(fr, T.f8 + 30 + i * 12, 40, easeOut)), y: FLOOR })} armUp={1} look={{ x: 1, y: 0 }} />
            <Hammer x={px - 60} y={FLOOR - 230} f={f} seed={i} />
          </React.Fragment>
        );
      })}
      <Paddle x={QUEUE[0].x - 50} y={FLOOR - 170} text="1닢 × 10장" s={p1} f={f} />
      <Paddle x={QUEUE[1].x - 50} y={FLOOR - 190} text="2닢!" s={p2} f={f} rot={-6} />
      <Paddle x={QUEUE[lastIdx].x - 70} y={FLOOR - 250 - hop(f, T.f13 + 2, 90, 18).lift} text="5닢! 전부!" s={p5} f={f} big rot={-10} />
      {p5 > 0.3
        ? Array.from({ length: 8 }).map((_, i) => {
            const c = fly(f, T.f13 + 10 + i * 2, 24, [QUEUE[lastIdx].x - 70, FLOOR - 380], [QUEUE[lastIdx].x - 260 + i * 70, FLOOR - 20], 220 + i * 10);
            return c.t > 0 && c.t < 1 ? <Coin key={i} x={c.x} y={c.y} rot={c.t * 400} /> : null;
          })
        : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 4 — 수요는 하룻밤에, 공급은 시간이 걸린다
// ─────────────────────────────────────────────────────────────
const Station4: React.FC<{ f: number }> = ({ f }) => {
  const x = X.s4;
  const n = Math.min(16, 2 + Math.floor(clamp((f - (T.f15 + 6)) / 50) * 14));
  const lS = pop(f, T.f15 + 4);
  const rS = pop(f, T.f16 + 2);
  const sand = ramp(f, T.f16 + 6, 120);
  const bricks = Math.floor(clamp((f - (T.f16 + 20)) / 100) * 3);
  return (
    <>
      <div style={{ position: "absolute", left: x - 220, top: 690, transform: `translate(-50%,-50%) scale(${lS})`, background: P.ink, color: P.white, borderRadius: 14, padding: "8px 18px 10px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 32, whiteSpace: "nowrap" }}>사려는 돼지 ▲</div>
      {Array.from({ length: n }).map((_, i) => {
        const c = i % 4;
        const r = Math.floor(i / 4);
        const born = T.f15 + 6 + (i < 2 ? -10 : (i - 2) * 3.5);
        return (
          <Mascot key={i} x={x - 370 + c * 100} y={FLOOR - r * 120} h={100} seed={70 + i} color="sky" costume="pig" shadow={r === 0} squash={Math.max(0, 1 - (f - born) / 8) * 0.8} look={{ x: 0.8, y: -0.2 }} happy={i % 3 === 0 ? 1 : 0} />
        );
      })}
      {rS > 0.01 ? (
        <>
          <div style={{ position: "absolute", left: x + 280, top: 690, transform: `translate(-50%,-50%) scale(${rS})`, background: P.white, color: P.ink, border: `5px solid ${P.ink}`, borderRadius: 14, padding: "6px 18px 8px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 32, whiteSpace: "nowrap" }}>굽는 데 시간 ⏳</div>
          <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${x + 280}px ${FLOOR}px`, transform: `scale(${rS * 0.8})` }}>
            <Kiln x={x + 220} f={f} open={0.5} />
          </div>
          {/* 모래시계 */}
          <svg width={1} height={1} style={{ position: "absolute", left: x + 430, top: FLOOR - 420 + bob(f, 9, 3, 60), overflow: "visible" }}>
            <g transform={`scale(${rS})`}>
              <rect x={-60} y={-104} width={120} height={14} rx={6} fill={P.ink} />
              <rect x={-60} y={90} width={120} height={14} rx={6} fill={P.ink} />
              <path d="M-46,-90 L46,-90 L6,0 L46,90 L-46,90 L-6,0 Z" fill={P.b100} stroke={P.ink} strokeWidth={6} />
              <path d={`M${-40 * (1 - sand)},${-84 + 76 * sand} L${40 * (1 - sand)},${-84 + 76 * sand} L4,-4 L-4,-4 Z`} fill={P.b600} />
              <path d={`M-40,84 L40,84 L${40 - 30 * sand},${84 - 70 * sand} L${-40 + 30 * sand},${84 - 70 * sand} Z`} fill={P.b600} />
              <line x1={0} y1={-4} x2={0} y2={84 - 70 * sand} stroke={P.b600} strokeWidth={4} strokeDasharray="6 6" strokeDashoffset={-f * 2} />
            </g>
          </svg>
          {Array.from({ length: bricks }).map((_, i) => (
            <svg key={i} width={1} height={1} style={{ position: "absolute", left: x + 80, top: FLOOR - 16 - i * 24, overflow: "visible" }}>
              <rect x={-30} y={-10} width={60} height={22} rx={4} fill={P.b600} stroke={P.b800} strokeWidth={3} />
            </svg>
          ))}
        </>
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 5 — 저녁, 가게 맞은편의 늑대 / 빈 수레를 끄는 돼지
// ─────────────────────────────────────────────────────────────
const Station5: React.FC<{ f: number }> = ({ f }) => {
  const shop = X.s5 - 280;
  const benchX = X.s5 + 300;
  const cartT = ramp(f, T.f18 + 20, 130, Easing.bezier(0.35, 0, 0.65, 1));
  const pigX = lerp(shop + 60, shop + 1300, cartT);
  const wolfGo = ramp(f, T.f18 + 56, 110, Easing.bezier(0.45, 0, 0.6, 1));
  const wolfX = lerp(benchX, benchX + 900, wolfGo);
  const pigMotion = (fr: number) => ({ x: lerp(shop + 60, shop + 1300, ramp(fr, T.f18 + 20, 130, Easing.bezier(0.35, 0, 0.65, 1))), y: FLOOR });
  const wolfMotion = (fr: number) => ({ x: lerp(benchX, benchX + 900, ramp(fr, T.f18 + 56, 110, Easing.bezier(0.45, 0, 0.6, 1))), y: fr < T.f18 + 56 ? FLOOR - 60 : FLOOR });
  const onBench = f < T.f18 + 56;
  return (
    <>
      {/* 달 */}
      <svg width={1} height={1} style={{ position: "absolute", left: X.s5 + 330, top: 700 + bob(f, 3, 4, 120), overflow: "visible" }}>
        <circle r={60} fill={P.white} opacity={0.9} />
        <circle cx={22} cy={-12} r={52} fill={P.paper} opacity={0.9} />
      </svg>
      <Prism x={shop} y={FLOOR} w={300} h={300} d={80} tone={TONES.light}>
        <BrickRows w={300} h={300} top={70} c1={P.b300} c2={P.b400} />
        <rect x={0} y={0} width={300} height={60} fill={P.b700} />
        <rect x={100} y={170} width={100} height={130} rx={8} fill={Math.floor(f / 30) % 4 ? P.b100 : P.white} />
      </Prism>
      <Board x={shop + 10} y={FLOOR - 450} w={250} title="벽돌 1장" value="5닢" f={f} accent />
      {/* 벤치 */}
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        <rect x={benchX - 120} y={FLOOR - 70} width={240} height={22} rx={8} fill={P.b800} />
        <rect x={benchX - 100} y={FLOOR - 50} width={16} height={50} fill={P.b900} />
        <rect x={benchX + 84} y={FLOOR - 50} width={16} height={50} fill={P.b900} />
      </svg>
      {/* 빈 수레를 끄는 돼지 */}
      {f >= T.f18 + 10 ? (
        <>
          <Cart x={pigX + 170} roll={(pigX - shop) / 22} tilt={Math.sin(f * 0.5) * 1.2 * (cartT > 0 && cartT < 1 ? 1 : 0)} />
          <Mascot x={pigX} y={FLOOR} h={180} seed={80} color="sky" costume="pig" motion={pigMotion} walk={cartT > 0 && cartT < 1 ? 0.8 : 0} tilt={-6} look={{ x: 0.4, y: 0.8 }} armUp={0.4} emote="sweat" emoteT={f - (T.f18 + 24)} />
        </>
      ) : null}
      <Mascot
        x={wolfX}
        y={onBench ? FLOOR - 60 : FLOOR}
        h={240}
        seed={21}
        color="navy"
        costume="wolf"
        flip={onBench}
        sly={0.65}
        motion={wolfMotion}
        walk={wolfGo > 0 && wolfGo < 1 ? 0.6 : 0}
        shadow={!onBench}
        look={onBench ? (f < T.f18 + 20 ? { x: 1, y: 0 } : { x: -1, y: 0.2 }) : { x: 1, y: 0.1 }}
        tilt={onBench ? 0 : 6}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 6 — 다음 날 아침 뉴스, 그리고 길 위의 빈 수레
// ─────────────────────────────────────────────────────────────
const Station6: React.FC<{ f: number }> = ({ f }) => {
  const x = X.s6;
  const sx = x + 230;
  const zeroS = pop(f, T.f20 + 20);
  return (
    <>
      <NewsSet x={x} f={f} title="돼지 나라 아침 뉴스" anchorPose={{ happy: between(f, T.f20, T.f20 + 70) ? 1 : 0, nod: fadeWin(f, T.f20 + 6, T.f20 + 60, 6) * 0.6, look: { x: 0.2, y: -0.2 } }}>
        {[-120, 0, 120].map((dx, i) => (
          <BrickHouse key={i} x={sx + dx} f={f + i * 13} w={96} h={70} base={FLOOR - 320} />
        ))}
      </NewsSet>
      {zeroS > 0.01 ? (
        <div style={{ position: "absolute", left: sx, top: FLOOR - 640, transform: `translate(-50%,-50%) scale(${zeroS})`, background: P.white, color: P.ink, border: `5px solid ${P.ink}`, borderRadius: 30, padding: "4px 18px 6px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 30, whiteSpace: "nowrap" }}>
          벽돌집 희생자 0
        </div>
      ) : null}
      {/* 길 위에 남은 빈 수레 (암시) */}
      <Cart x={10300} tilt={-14 + Math.sin(f * 0.05) * 1.5} roll={f * 0.01} />
      <svg width={1} height={1} style={{ position: "absolute", left: 10300, top: FLOOR - 200, overflow: "visible" }}>
        {[0, 1].map((i) => {
          const ph = ((f * 0.012 + i * 0.5) % 1 + 1) % 1;
          return <path key={i} d={`M${-260 + ph * 520},${-40 + i * 40} q30,-14 60,0 q30,14 60,0`} stroke={P.b300} strokeWidth={5} fill="none" strokeLinecap="round" opacity={Math.sin(ph * Math.PI) * 0.8} />;
        })}
        <path d={`M${-100 + ((f * 1.5) % 300)},${60 + Math.sin(f * 0.1) * 20} q10,-10 20,0 q-10,10 -20,0`} fill={P.b500} opacity={0.8} />
      </svg>
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 7 — 여러분이 돼지 나라 시장이라면? / 댓글 / 팔로우
// ─────────────────────────────────────────────────────────────
const Station7: React.FC<{ f: number }> = ({ f }) => {
  const x = X.s7;
  const think = (
    <g>
      {[
        { dx: -110, at: 10, el: <path d="M-30,24 L-30,-8 Q0,-40 30,-8 L30,24 Z" fill={P.b800} /> },
        { dx: 0, at: 20, el: <g><rect x={-30} y={-26} width={60} height={46} rx={8} fill={P.b600} /><path d="M-14,-26 v-12 a14,14 0 0 1 28,0 v12" fill="none" stroke={P.b600} strokeWidth={8} /></g> },
        { dx: 110, at: 30, el: <g>{[0, 1, 2].map((i) => <circle key={i} cx={-24 + i * 24} cy={0} r={11} fill={P.b400} />)}<path d="M-36,22 L36,22" stroke={P.b700} strokeWidth={6} /></g> },
      ].map((ic, i) => (
        <g key={i} transform={`translate(${ic.dx} ${Math.sin((f + i * 9) * 0.15) * 4}) scale(${pop(f, T.f21 + 30 + ic.at)})`}>{ic.el}</g>
      ))}
    </g>
  );
  const cS = pop(f, T.f22 + 4) * (1 - ramp(f, T.f22 + 52, 8));
  const typed = "나라면…";
  const nType = Math.floor(clamp((f - (T.f22 + 12)) / 24) * typed.length);
  const fS = pop(f, T.f22 + 56);
  const tapAt = T.f22 + 80;
  const tapped = f >= tapAt;
  const ripple = clamp((f - tapAt) / 16);
  const hp = sumHops(f, [[tapAt + 4, 70, 18]]);
  return (
    <>
      {cS > 0.01 ? (
        <div style={{ position: "absolute", left: x, top: 760 + bob(f, 104, 4, 60), transform: `translate(-50%,-50%) scale(${cS})`, display: "flex", alignItems: "center", gap: 18, background: P.white, borderRadius: 28, padding: "18px 30px 18px 20px", boxShadow: `0 8px 0 ${P.b900}22`, fontFamily: FONT_FAMILY, whiteSpace: "nowrap" }}>
          <svg width={62} height={62}>
            <path d="M31,8 C47,8 56,17 56,29 C56,41 47,50 31,50 C27,50 23,49 20,48 L10,55 L13,44 C8,40 6,35 6,29 C6,17 15,8 31,8 Z" fill={P.b600} />
          </svg>
          <span style={{ fontWeight: 900, fontSize: 46, color: P.ink, minWidth: 190 }}>
            {typed.slice(0, nType)}
            <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0, color: P.b600 }}>|</span>
          </span>
        </div>
      ) : null}
      {fS > 0.01 ? (
        <div style={{ position: "absolute", left: x, top: 760 + bob(f, 105, 4, 60), transform: `translate(-50%,-50%) scale(${fS * (tapped && f - tapAt < 6 ? 0.92 : 1)})` }}>
          <div style={{ background: tapped ? P.white : P.b600, color: tapped ? P.b700 : P.white, border: `5px solid ${P.b600}`, borderRadius: 60, padding: "16px 48px 18px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 54, whiteSpace: "nowrap" }}>{tapped ? "팔로잉 ✓" : "+ 팔로우"}</div>
          {f >= tapAt && ripple < 1 ? <div style={{ position: "absolute", left: "50%", top: "50%", width: 200, height: 200, marginLeft: -100, marginTop: -100, borderRadius: "50%", border: `6px solid ${P.b400}`, transform: `scale(${0.3 + ripple * 1.6})`, opacity: 1 - ripple }} /> : null}
          {between(f, tapAt - 16, tapAt + 14) ? <div style={{ position: "absolute", left: "62%", top: lerp(160, 40, ramp(f, tapAt - 16, 14, easeOut)), width: 54, height: 54, borderRadius: "50%", background: P.ink, opacity: 0.85 * fadeWin(f, tapAt - 16, tapAt + 14, 4) }} /> : null}
        </div>
      ) : null}
      <Mascot
        x={x}
        y={FLOOR}
        h={340}
        seed={1}
        color="blue"
        costume="pig"
        sash="시장"
        motion={(fr) => ({ x, y: FLOOR - sumHops(fr, [[tapAt + 4, 70, 18]]).lift })}
        lift={hp.lift}
        squash={hp.squash}
        look={f < T.f22 ? { x: 0.3, y: -1 } : { x: 0, y: 0 }}
        tilt={between(f, T.f21 + 20, T.f22) ? 7 : 0}
        think={think}
        thinkT={f - (T.f21 + 24)}
        thinkOut={ramp(f, T.f22, 8)}
        wave={f >= T.f22 + 60 ? 1 : 0}
        happy={f >= tapAt + 2 ? 1 : 0}
        emote={f >= tapAt ? "heart" : undefined}
        emoteT={f - (tapAt + 4)}
      />
    </>
  );
};

const Notes: React.FC<{ f: number; floorY: number }> = ({ f, floorY }) => (
  <div style={{ position: "absolute", left: 60, top: floorY + 40, fontFamily: FONT_FAMILY, fontWeight: 600, fontSize: 24, color: P.b300, opacity: fadeWin(f, 6, T.f4, 10) * 0.95, whiteSpace: "nowrap" }}>
    경제 동화 · 늑대는 왜 벽돌값이 오르길 기다렸을까?
  </div>
);

const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={90} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);

const Sounds: React.FC<{ vo?: string; bgm?: string }> = ({ vo, bgm }) => {
  const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const base = vo ? 0.2 : 0.4;
  const dA = T.f20 + 30;
  const dB = T.f21;
  return (
    <>
      {bgm ? (
        <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 4, dA, dA + 20, dB - 6, dB + 10, FB_DURATION - 30, FB_DURATION - 1], [0, base, base, base * 0.15, base * 0.15, base, base, 0], cl)} />
      ) : null}
      {vo ? <Audio src={staticFile(vo)} /> : null}
      <Sfx at={10} src="sfx/pop.wav" v={0.35} />
      <Sfx at={14} src="sfx/sparkle.wav" v={0.35} />
      <Sfx at={T.f2 + 18} src="sfx/whoosh-low.wav" v={0.35} />
      {[0, 8, 16, 24].map((d) => (
        <Sfx key={`st${d}`} at={T.f2 + 20 + d} src="trust/tok.wav" v={0.18} />
      ))}
      <Sfx at={T.f2 + 40} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.f3 + 12} src="premium/glass.wav" v={0.45} />
      <Sfx at={T.f4} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.f4 + 10} src="trust/notify.wav" v={0.4} />
      <Sfx at={T.f5 + 14} src="premium/air.wav" v={0.55} />
      <Sfx at={T.f5 + 34} src="sfx/impact.wav" v={0.4} />
      <Sfx at={T.f5 + 66} src="sfx/impact.wav" v={0.45} />
      <Sfx at={T.f6 + 4} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.f6 + 20} src="sfx/sparkle.wav" v={0.35} />
      <Sfx at={T.f7} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.f7 + 40} src="sfx/whoosh.wav" v={0.25} />
      <Sfx at={T.f8 + 10} src="premium/air.wav" v={0.4} />
      {[0, 1, 2].map((i) => (
        <Sfx key={`r${i}`} at={T.f8 + 34 + i * 12} src="sfx/pop.wav" v={0.3} />
      ))}
      <Sfx at={T.f9} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.f9 + 30} src="sfx/riser.wav" v={0.3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Sfx key={`b${i}`} at={T.f9 + 44 + i * 9} src="trust/tok.wav" v={0.4} />
      ))}
      <Sfx at={T.f9 + 70} src="sfx/ding.wav" v={0.35} />
      <Sfx at={T.f10 + 8} src="sfx/click.wav" v={0.5} />
      <Sfx at={T.f11 + 20} src="sfx/click.wav" v={0.55} />
      <Sfx at={T.f11 + 46} src="sfx/tick.wav" v={0.4} />
      <Sfx at={T.f12 + 4} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.f13 + 2} src="sfx/impact.wav" v={0.5} />
      <Sfx at={T.f13 + 6} src="sfx/click.wav" v={0.6} />
      {[0, 3, 6, 9].map((d) => (
        <Sfx key={`c${d}`} at={T.f13 + 30 + d} src="sfx/ding.wav" v={0.18} />
      ))}
      <Sfx at={T.f14} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.f14 + 56} src="trust/thud.wav" v={0.6} />
      <Sfx at={T.f15} src="premium/swoosh.wav" v={0.4} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Sfx key={`m${i}`} at={T.f15 + 10 + i * 8} src="sfx/pop.wav" v={0.22} />
      ))}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Sfx key={`k${i}`} at={T.f16 + 6 + i * 9} src="trust/tick.wav" v={0.35} />
      ))}
      <Sfx at={T.f17} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.f17 + 26} src="premium/sub.wav" v={0.5} />
      <Sfx at={T.f17 + 30} src="trust/roomtone.wav" v={0.3} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Sfx key={`w${i}`} at={T.f18 + 24 + i * 14} src="trust/tick.wav" v={0.16} />
      ))}
      <Sfx at={T.f18 + 56} src="sfx/whoosh-low.wav" v={0.35} />
      <Sfx at={T.f19} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.f19 + 26} src="trust/notify.wav" v={0.4} />
      <Sfx at={T.f20 + 20} src="sfx/pop.wav" v={0.3} />
      <Sfx at={T.f20 + 40} src="premium/air.wav" v={0.5} />
      <Sfx at={T.f20 + 110} src="premium/sub.wav" v={0.5} />
      <Sfx at={T.f21} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.f21 + 30} src="sfx/pop.wav" v={0.3} />
      <Sfx at={T.f22 + 4} src="trust/notify.wav" v={0.45} />
      {[0, 1, 2, 3].map((i) => (
        <Sfx key={`ty${i}`} at={T.f22 + 12 + i * 6} src="trust/keys.wav" v={0.1} />
      ))}
      <Sfx at={T.f22 + 56} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.f22 + 80} src="sfx/click.wav" v={0.6} />
      <Sfx at={T.f22 + 82} src="premium/shimmer.wav" v={0.45} />
      <Sfx at={T.f22 + 84} src="sfx/sparkle.wav" v={0.35} />
    </>
  );
};

export const FableReel: React.FC<{ vo?: string; bgm?: string }> = ({ vo, bgm = "trust/bgm_fable.mp3" }) => {
  const f = useCurrentFrame();
  const c = camAt(f);
  const prev = camAt(f - 1);
  const cx = c.x + Math.sin(f / 97) * 6;
  const z = c.z * (1 + Math.sin(f / 131) * 0.006);
  const fy = c.y;
  const floorY = (FLOOR - fy) * z + FLOOR;
  const vel = Math.abs(c.x - prev.x) * c.z;
  const blurX = vel > 48 ? Math.min(18, (vel - 48) * 0.22) : 0;
  const view = { l: cx - 540 / z - 700, r: cx + 540 / z + 700 };
  const vis = (a: number, b: number) => b > view.l && a < view.r;
  const dim = ramp(f, T.f17 - 4, 24) * (1 - ramp(f, T.f19 + 4, 20)) + ramp(f, T.f20 + 60, 40) * 0.5 * (1 - ramp(f, T.f21, 16));
  return (
    <AbsoluteFill style={{ background: P.paper, overflow: "hidden" }}>
      <Backdrop camX={cx} zoom={z} floorY={floorY} dim={dim} />
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <filter id="mblur4" x="-10%" y="0%" width="120%" height="100%">
            <feGaussianBlur stdDeviation={`${blurX} 0`} />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: blurX > 0.5 ? "url(#mblur4)" : undefined }}>
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(540px, ${FLOOR}px) scale(${z}) translate(${-cx}px, ${-fy}px)` }}>
          {vis(-100, 1800) ? <Station0 f={f} /> : null}
          {vis(1700, 2800) ? <Station1 f={f} /> : null}
          {vis(3100, 6300) ? <Station2 f={f} /> : null}
          {vis(5900, 6900) ? <Station4 f={f} /> : null}
          {vis(7500, 9400) ? <Station5 f={f} /> : null}
          {vis(9300, 10700) ? <Station6 f={f} /> : null}
          {vis(11100, 12100) ? <Station7 f={f} /> : null}
        </div>
      </AbsoluteFill>
      <Notes f={f} floorY={floorY} />
      {FB_BEATS.map((b) => (
        <Kinetic key={b.id} beat={b} start={STARTS[b.id]} speak={b.speak ?? 0.72} />
      ))}
      <PaperGrain />
      <Sounds vo={vo} bgm={bgm} />
    </AbsoluteFill>
  );
};
