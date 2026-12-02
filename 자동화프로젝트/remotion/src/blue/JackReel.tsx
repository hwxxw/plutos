import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Beat, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { FLOOR, P, bob, clamp, easeOut, lerp, pop, ramp, sway } from "./theme";

// ─────────────────────────────────────────────────────────────
// 플루 경제 동화 — 잭과 콩나무: 희소성 효과
// 해설은 3인칭, 등장인물은 모두 플루(말없이 반응만).
// 파랑+후드 = 잭, 남색+뾰족 모자+허리 주머니 = 상인, 회청색+뿔·코·방울 = 소
// 녹음: public/vo/jack_vo.wav (문장 시작·끝 = VO 구간, 초)
// ─────────────────────────────────────────────────────────────
type Raw = { id: string; at: number; end: number; lines: Beat["lines"] };
const RAW: Raw[] = [
  { id: "j0", at: 0, end: 0, lines: [] },
  { id: "j1", at: 1.74, end: 5.51, lines: [{ t: "잭은 왜 소 한 마리를 주고", k: "l" }, { t: "*콩 한 알을*", k: "h" }, { t: "살 수밖에 없었을까요?", k: "l" }] },
  { id: "j2", at: 6.07, end: 7.9, lines: [{ t: "“얘야,", k: "l" }, { t: "*마법의 콩* 하나 살래?”", k: "h" }] },
  { id: "j3", at: 8.57, end: 10.36, lines: [{ t: "잭은 피식 웃고", k: "l" }, { t: "*지나가려* 했어요.", k: "h" }] },
  { id: "j4", at: 11.06, end: 14.0, lines: [{ t: "그때 상인이 콩을", k: "l" }, { t: "*주머니에 쏙*", k: "h" }, { t: "넣으며 말했죠.", k: "l" }] },
  { id: "j5", at: 14.88, end: 18.34, lines: [{ t: "“세상에", k: "l" }, { t: "*딱 한 알인데.*", k: "h" }, { t: "뭐, 싫으면 됐다.”", k: "l" }] },
  { id: "j6", at: 18.83, end: 20.3, lines: [{ t: "잭이 걸음을", k: "l" }, { t: "*뚝* 멈췄어요.", k: "h" }] },
  { id: "j7", at: 21.0, end: 23.02, lines: [{ t: "그러더니 덥석", k: "l" }, { t: "*소 고삐를* 내밀었죠.", k: "h" }] },
  { id: "j8", at: 23.82, end: 25.93, lines: [{ t: "그 콩에서 뭐가", k: "l" }, { t: "*자랄지도* 모르면서요.", k: "h" }] },
  { id: "j9", at: 26.63, end: 28.74, lines: [{ t: "‘지금 놓치면", k: "l" }, { t: "*평생* 못 보잖아.’", k: "h" }] },
  { id: "j10", at: 29.66, end: 32.45, lines: [{ t: "희귀하다는 말에", k: "l" }, { t: "콩 한 알이", k: "l" }, { t: "*더 값져* 보인 거죠.", k: "h" }] },
  { id: "j11", at: 33.16, end: 34.83, lines: [{ t: "이게 바로", k: "l" }, { t: "*희소성 효과예요.*", k: "h" }] },
  { id: "j12", at: 35.74, end: 37.34, lines: [{ t: "여러분도", k: "l" }, { t: "*소를* 내줬을까요?", k: "h" }] },
  { id: "j13", at: 37.79, end: 40.27, lines: [{ t: "댓글에 소나 콩으로", k: "l" }, { t: "*선택을* 남겨 주세요.", k: "h" }] },
  { id: "j14", at: 40.73, end: 45.2, lines: [{ t: "다음 플루 경제 동화도", k: "l" }, { t: "궁금하다면", k: "l" }, { t: "*팔로우해* 주세요!", k: "h" }] },
];
const END_SEC = 47.2;
const startF = (i: number) => (i === 0 ? 0 : Math.round(RAW[i].at * 30) - 4);
export const JACK_BEATS: Beat[] = RAW.map((r, i) => {
  const s = startF(i);
  const e = i + 1 < RAW.length ? startF(i + 1) : Math.round(END_SEC * 30);
  const dur = e - s;
  return { id: r.id, dur, lines: r.lines, speak: clamp((r.end * 30 - s) / dur, 0.35, 0.95) };
});
const STARTS: Record<string, number> = {};
{
  let acc = 0;
  for (const b of JACK_BEATS) {
    STARTS[b.id] = acc;
    acc += b.dur;
  }
}
export const JACK_DURATION = JACK_BEATS.reduce((a, b) => a + b.dur, 0);
const T = STARTS as Record<`j${number}`, number>;

// ── 보조 ──
const hop = (f: number, start: number, height = 60, dur = 16) => {
  const t = (f - start) / dur;
  if (t < 0 || t > 1) return { lift: 0, squash: t > 1 && t < 1.6 ? Math.sin(((t - 1) / 0.6) * Math.PI) * 0.6 : 0 };
  return { lift: Math.sin(t * Math.PI) * height, squash: t < 0.15 ? -0.4 : -0.15 };
};
const between = (f: number, a: number, b: number) => f >= a && f < b;
const fadeWin = (f: number, a: number, b: number, k = 6) => clamp(Math.min((f - a) / k, (b - f) / k));
const fly = (f: number, start: number, dur: number, from: [number, number], to: [number, number], arc = 160) => {
  const t = clamp((f - start) / dur);
  const e = Easing.bezier(0.3, 0, 0.4, 1)(t);
  return { x: lerp(from[0], to[0], e), y: lerp(from[1], to[1], e) - Math.sin(t * Math.PI) * arc, t };
};
// 구간 이동: a~b 프레임 동안 x0→x1, 걷는 중이면 walk=1
const move = (f: number, a: number, b: number, x0: number, x1: number) => {
  const t = clamp((f - a) / (b - a));
  return { x: lerp(x0, x1, Easing.inOut(Easing.sin)(t)), walking: f >= a && f < b };
};

// ── 카메라 [프레임, x, 확대] ──
const X = { a: 540, b: 1940, c: 3460, d: 5000, f: 6500 };
const CAM: [number, number, number][] = [
  [0, X.a, 1.07],
  [T.j1, X.a, 1.0],
  [T.j2 - 14, X.a, 1.0],
  [T.j2 + 16, X.b, 0.92],
  [T.j6, X.b + 40, 0.94],
  [T.j6 + 14, X.b + 120, 1.0],
  [T.j7, X.b + 120, 1.0],
  [T.j7 + 18, X.b, 0.92],
  [T.j9 - 12, X.b + 40, 0.92],
  [T.j9 + 16, X.c, 1.0],
  [T.j10 - 12, X.c, 1.04],
  [T.j10 + 16, X.d, 0.98],
  [T.j11, X.d, 0.98],
  [T.j11 + 20, X.d, 0.94],
  [T.j12 - 12, X.d, 0.94],
  [T.j12 + 16, X.f, 1.0],
];
const camEase = Easing.bezier(0.65, 0, 0.25, 1);
const camAt = (f: number) => {
  for (let i = 0; i < CAM.length - 1; i++) {
    const [f0, x0, z0] = CAM[i];
    const [f1, x1, z1] = CAM[i + 1];
    if (f <= f1) {
      const t = camEase(clamp((f - f0) / Math.max(1, f1 - f0)));
      return { x: lerp(x0, x1, t), z: Math.exp(lerp(Math.log(z0), Math.log(z1), t)) };
    }
  }
  const l = CAM[CAM.length - 1];
  return { x: l[1], z: l[2] };
};

// ─────────────────────────────────────────────────────────────
// 소품
// ─────────────────────────────────────────────────────────────
const BeanG: React.FC<{ r?: number; f: number; glow?: number; seed?: number }> = ({ r = 26, f, glow = 1, seed = 0 }) => (
  <g>
    {glow > 0.01 ? (
      <g opacity={glow}>
        <circle r={r * (2.3 + 0.25 * Math.sin(f * 0.18 + seed))} fill={P.b300} opacity={0.22} />
        <circle r={r * (1.6 + 0.15 * Math.sin(f * 0.23 + seed))} fill={P.b200} opacity={0.5} />
        {[0, 1, 2, 3].map((i) => {
          const a = f * 0.05 + seed + (i * Math.PI) / 2;
          const d = r * (2 + 0.3 * Math.sin(f * 0.2 + i));
          const k = 0.6 + 0.4 * Math.sin(f * 0.3 + i * 1.7);
          return <path key={i} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d}) scale(${k * r * 0.022})`} d="M0,-14 L4,-4 L14,0 L4,4 L0,14 L-4,4 L-14,0 L-4,-4 Z" fill={P.b600} />;
        })}
      </g>
    ) : null}
    <g transform={`rotate(${-20 + Math.sin(f * 0.09 + seed) * 6}) scale(${r / 26})`}>
      <path d="M-30,-6 Q-30,-22 -12,-22 Q0,-22 4,-14 Q8,-8 16,-12 Q30,-16 30,2 Q30,22 0,22 Q-30,22 -30,-6 Z" fill={P.b600} stroke={P.b900} strokeWidth={4} />
      <path d="M-18,-10 Q-10,-16 -2,-12" stroke={P.white} strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.8} />
    </g>
  </g>
);
const Bean: React.FC<{ x: number; y: number; r?: number; f: number; glow?: number; s?: number; seed?: number }> = ({ x, y, r, f, glow, s = 1, seed }) =>
  s > 0.01 ? (
    <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      <g transform={`scale(${s})`}>
        <BeanG r={r} f={f} glow={glow} seed={seed} />
      </g>
    </svg>
  ) : null;

const Tag: React.FC<{ x: number; y: number; text: string; s?: number; f: number; dark?: boolean; rot?: number; size?: number }> = ({ x, y, text, s = 1, f, dark, rot = 0, size = 38 }) =>
  s > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y + bob(f, x + y, 4, 50), transform: `translate(-50%,-50%) rotate(${rot + sway(f, x, 2, 60)}deg) scale(${s})`, background: dark ? P.ink : P.white, color: dark ? P.white : P.ink, border: dark ? undefined : `5px solid ${P.ink}`, borderRadius: 18, padding: "8px 20px 10px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: size, whiteSpace: "nowrap", letterSpacing: "-0.03em" }}>
      {text}
    </div>
  ) : null;

// 고삐: a(소 목) → b(쥔 손), 처짐 있는 줄
const Rope: React.FC<{ a: [number, number]; b: [number, number]; f: number; slack?: number }> = ({ a, b, f, slack = 50 }) => {
  const mx = (a[0] + b[0]) / 2;
  const my = Math.max(a[1], b[1]) + slack + Math.sin(f * 0.15) * 6;
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <path d={`M${a[0]},${a[1]} Q${mx},${my} ${b[0]},${b[1]}`} fill="none" stroke={P.b900} strokeWidth={9} strokeLinecap="round" />
      <circle cx={b[0]} cy={b[1]} r={11} fill={P.b900} />
    </svg>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 A — 소 한 마리 ⇄ 콩 한 알
// ─────────────────────────────────────────────────────────────
const StationA: React.FC<{ f: number }> = ({ f }) => {
  const cowAt = T.j1 + 20;
  const beanAt = T.j1 + 52;
  const hpC = hop(f, cowAt, 50, 16);
  const arrS = pop(f, T.j1 + 36);
  const beanS = pop(f, beanAt, 30, 9, 160);
  return (
    <>
      {/* 방석 */}
      <svg width={1} height={1} style={{ position: "absolute", left: 800, top: FLOOR - 40, overflow: "visible" }}>
        <g transform={`rotate(${sway(f, 3, 1.5, 70)})`}>
          <ellipse cx={0} cy={0} rx={140} ry={44} fill={P.white} stroke={P.b300} strokeWidth={6} />
          <ellipse cx={0} cy={-8} rx={110} ry={26} fill={P.b100} />
          {[-1, 1].map((d) => (
            <g key={d} transform={`translate(${d * 136} 6) rotate(${d * 18 + Math.sin(f * 0.13 + d) * 10})`}>
              <line x1={0} y1={0} x2={0} y2={34} stroke={P.b600} strokeWidth={6} strokeLinecap="round" />
              <circle cx={0} cy={38} r={9} fill={P.b600} />
            </g>
          ))}
        </g>
      </svg>
      <Bean x={800} y={FLOOR - 150 + bob(f, 1, 10, 56)} r={34} f={f} s={beanS} glow={beanS} />
      {/* 맞바꾸기 화살표 */}
      {arrS > 0.01 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: 540, top: FLOOR - 200 + bob(f, 5, 6, 64), overflow: "visible" }}>
          <g transform={`scale(${arrS}) rotate(${sway(f, 2, 4, 80)})`}>
            <path d="M-80,-24 Q0,-70 70,-24" fill="none" stroke={P.b600} strokeWidth={14} strokeLinecap="round" />
            <path d="M52,-50 L80,-18 L42,-10 Z" fill={P.b600} />
            <path d="M80,24 Q0,70 -70,24" fill="none" stroke={P.ink} strokeWidth={14} strokeLinecap="round" />
            <path d="M-52,50 L-80,18 L-42,10 Z" fill={P.ink} />
            <text x={0} y={12} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={56} fill={P.b700} opacity={0.6 + 0.4 * Math.sin(f * 0.2)}>
              ?
            </text>
          </g>
        </svg>
      ) : null}
      <Mascot
        x={270}
        y={FLOOR}
        h={250}
        seed={7}
        color="steel"
        costume="cow"
        lift={hpC.lift}
        squash={hpC.squash}
        motion={(fr) => ({ x: 270, y: FLOOR - hop(fr, cowAt, 50, 16).lift })}
        look={f < beanAt ? { x: 0.3, y: 0.2 } : { x: 1, y: 0.3 }}
        wide={fadeWin(f, beanAt + 6, T.j2, 6)}
        emote={f >= beanAt + 10 ? "sweat" : undefined}
        emoteT={f - (beanAt + 10)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 B — 길가의 상인, 지나가는 잭, 주머니 속 한 알, 고삐
// ─────────────────────────────────────────────────────────────
const JH = 260; // 잭
const MH = 290; // 상인
const CH_ = 220; // 소
const stopAt = T.j6 + 8;
const thrust = T.j7 + 20;
const ropeFly = { a: thrust + 4, d: 20 };
const beanFly = { a: T.j7 + 62, d: 26 };
const leaveA = T.j8 + 18;
const leaveB = T.j8 + 150;

const jackX = (f: number) => {
  if (f < T.j3 + 30) return move(f, T.j2 - 20, T.j2 + 16, 2070, 2090);
  return move(f, T.j3 + 30, stopAt, 2090, 2330);
};
const cowXB = (f: number) => {
  if (f < leaveA) {
    const j = jackX(f);
    return { x: j.x - 280, walking: j.walking };
  }
  return move(f, leaveA + 14, leaveB, 2050, 1480);
};
const merX = (f: number) => move(f, leaveA, leaveB - 10, 1520, 1120);

const StationB: React.FC<{ f: number }> = ({ f }) => {
  const j = jackX(f);
  const c = cowXB(f);
  const m = merX(f);
  const jFlip = f >= T.j7 + 8;
  const mFlip = between(f, T.j5 + 30, T.j6 + 24) || f >= leaveA;
  const stopHp = hop(f, stopAt - 2, 0, 1);
  const jackSquash = f >= stopAt && f < stopAt + 14 ? Math.sin(((f - stopAt) / 14) * Math.PI) * 0.6 : stopHp.squash;
  const merHand: [number, number] = [m.x + MH * 0.6, FLOOR - MH * 0.5];
  const pouch: [number, number] = [m.x + (mFlip ? -1 : 1) * MH * 0.06, FLOOR - MH * 0.2 + bob(f, 3, 2, 40)];
  const jackHand: [number, number] = [j.x + (jFlip ? -1 : -1) * JH * 0.4, FLOOR - (f >= thrust && f < thrust + 30 ? JH * 0.46 : JH * 0.24)];
  // 콩 위치
  const offerA = T.j2 + 4;
  const intoPocket = { a: T.j4 + 26, d: 16 };
  let bean: { x: number; y: number; show: boolean; glow: number } = { x: merHand[0], y: merHand[1] - 30, show: false, glow: 1 };
  if (f >= offerA && f < intoPocket.a + intoPocket.d) {
    const p = fly(f, intoPocket.a, intoPocket.d, [merHand[0], merHand[1] - 30], [pouch[0], pouch[1] - 4], 90);
    bean = { x: p.x, y: p.y, show: true, glow: 1 - p.t * 0.6 };
  } else if (f >= beanFly.a) {
    const holdX = j.x - JH * 0.56;
    const holdY = FLOOR - 120;
    const p = fly(f, beanFly.a, beanFly.d, pouch, [holdX, holdY], 260);
    bean = { x: p.x, y: p.y + (p.t >= 1 ? bob(f, 2, 5, 40) : 0), show: true, glow: 0.5 + 0.3 * p.t };
  }
  const beanS = f < offerA + 1 ? 0 : pop(f, offerA, 30, 9, 180);
  const pocketGlow = between(f, intoPocket.a + intoPocket.d, beanFly.a) ? 0.6 + 0.4 * Math.sin(f * 0.3) : 0;
  const oneS = pop(f, T.j5 + 4) * (1 - ramp(f, T.j6 - 6, 8));
  // 고삐 끝
  const cowNeck: [number, number] = [c.x + (f >= leaveA ? -1 : 1) * CH_ * 0.12, FLOOR - CH_ * 0.3];
  let ropeEnd: [number, number] = jackHand;
  if (f >= ropeFly.a) {
    const grab: [number, number] = [m.x + MH * 0.42, FLOOR - MH * 0.38];
    const p = fly(f, ropeFly.a, ropeFly.d, [j.x - JH * 0.42, FLOOR - JH * 0.46], grab, 120);
    ropeEnd = p.t >= 1 ? (f >= leaveA ? [m.x + MH * 0.34, FLOOR - MH * 0.3] : grab) : [p.x, p.y];
  }
  const thinkT = f - (T.j8 + 10);
  return (
    <>
      <Rope a={cowNeck} b={ropeEnd} f={f} slack={f >= ropeFly.a && f < ropeFly.a + ropeFly.d ? 10 : 40} />
      <Mascot
        x={c.x}
        y={FLOOR}
        h={CH_}
        seed={7}
        color="steel"
        costume="cow"
        flip={f >= leaveA}
        walk={c.walking ? 0.8 : 0}
        motion={(fr) => ({ x: cowXB(fr).x, y: FLOOR })}
        look={f < T.j7 ? { x: 0.6, y: 0.1 } : f < leaveA ? { x: -0.8, y: -0.2 } : { x: -0.9, y: 0.2 }}
        wide={fadeWin(f, ropeFly.a + ropeFly.d, leaveA + 30, 6)}
        emote={f >= T.j6 + 10 && f < T.j7 ? "?" : f >= ropeFly.a + ropeFly.d ? "sweat" : undefined}
        emoteT={f < T.j7 ? f - (T.j6 + 10) : f - (ropeFly.a + ropeFly.d)}
      />
      <Mascot
        x={m.x}
        y={FLOOR}
        h={MH}
        seed={3}
        color="indigo"
        hat
        sly={f >= T.j4 ? 1 : 0.5}
        flip={mFlip}
        walk={m.walking ? 0.9 : 0}
        motion={(fr) => ({ x: merX(fr).x, y: FLOOR })}
        armUp={fadeWin(f, offerA - 4, intoPocket.a + 4, 6) * 0.75 + fadeWin(f, ropeFly.a + ropeFly.d - 6, leaveA, 6) * 0.5}
        wave={between(f, offerA, offerA + 40) ? 0.6 : 0}
        nod={fadeWin(f, T.j5 + 40, T.j6, 6) * 0.7}
        happy={between(f, ropeFly.a + ropeFly.d, leaveA + 60) ? 1 : 0}
        look={mFlip ? { x: -0.4, y: -0.3 } : { x: 1, y: -0.1 }}
        emote={f >= leaveA + 10 ? "note" : undefined}
        emoteT={f - (leaveA + 10)}
      />
      {/* 허리 주머니 */}
      <svg width={1} height={1} style={{ position: "absolute", left: pouch[0], top: pouch[1], overflow: "visible" }}>
        <g transform={`rotate(${sway(f, 4, 4, 40)})`}>
          {pocketGlow > 0 ? <circle cx={0} cy={-26} r={26 + 6 * Math.sin(f * 0.3)} fill={P.b300} opacity={0.45 * pocketGlow} /> : null}
          <path d="M-46,-22 L46,-22 L40,26 Q0,40 -40,26 Z" fill={P.b300} stroke={P.b900} strokeWidth={6} strokeLinejoin="round" />
          <path d="M-46,-22 Q0,4 46,-22" fill="none" stroke={P.b900} strokeWidth={6} />
          <circle cx={0} cy={-6} r={7} fill={P.b900} />
        </g>
      </svg>
      <Tag x={m.x} y={900} text="세상에 딱 1알" s={oneS} f={f} dark size={34} rot={-4} />
      <Mascot
        x={j.x}
        y={FLOOR}
        h={JH}
        seed={1}
        color="blue"
        outfit="hoodie"
        flip={jFlip}
        walk={j.walking ? 0.85 : 0}
        motion={(fr) => ({ x: jackX(fr).x, y: FLOOR })}
        squash={jackSquash}
        look={
          f < T.j2 + 6 ? { x: 0.8, y: 0 } : f < T.j3 + 30 ? { x: -1, y: -0.1 } : f < T.j6 ? { x: 0.8, y: 0.1 } : f < T.j7 ? { x: -1, y: -0.2 } : f < T.j8 ? { x: 0.9, y: -0.1 } : { x: 0.6, y: 0.6 }
        }
        happy={between(f, T.j3 + 4, T.j3 + 34) || between(f, beanFly.a + beanFly.d, T.j8 + 30) ? 1 : 0}
        shake={between(f, T.j3 + 6, T.j3 + 26) ? 0.25 : 0}
        wide={fadeWin(f, stopAt, T.j7 + 6, 4)}
        armUp={fadeWin(f, thrust - 4, thrust + 30, 5) * 0.9 + fadeWin(f, beanFly.a + beanFly.d - 4, T.j9, 6) * 0.35}
        emote={between(f, stopAt, T.j7 + 10) ? "!!" : undefined}
        emoteT={f - stopAt}
        think={
          <g>
            <path d={`M-40,60 Q${-60 + Math.sin(f * 0.1) * 6},20 -30,-10 Q0,-40 -20,-70`} fill="none" stroke={P.b600} strokeWidth={8} strokeLinecap="round" />
            <path d="M-34,10 Q-70,0 -80,-20 Q-50,-24 -34,10 Z" fill={P.b400} />
            <path d="M-22,-30 Q14,-40 24,-60 Q-8,-62 -22,-30 Z" fill={P.b400} />
            <g transform="translate(-40 62) scale(0.6)">
              <BeanG f={f} glow={0} />
            </g>
            <text x={70} y={26} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={90} fill={P.b600} transform={`rotate(${Math.sin(f * 0.15) * 8} 70 0)`}>
              ?
            </text>
          </g>
        }
        thinkT={thinkT}
        thinkOut={ramp(f, T.j9 - 10, 8)}
      />
      {bean.show ? <Bean x={bean.x} y={bean.y} r={22} f={f} glow={bean.glow} s={beanS} seed={2} /> : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 C — '지금 놓치면 평생 못 본다': 내려오는 셔터
// ─────────────────────────────────────────────────────────────
const StationC: React.FC<{ f: number }> = ({ f }) => {
  const sx = 3700;
  const top = FLOOR - 400;
  const close = ramp(f, T.j9 + 10, 60, easeOut) * 0.62 + Math.max(0, Math.sin((f - T.j9) * 0.5)) * 0.012;
  const shutY = top + 40 + close * 340;
  const tagS = pop(f, T.j9 + 30);
  return (
    <>
      <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <rect x={sx - 190} y={top} width={380} height={400} rx={18} fill={P.b100} stroke={P.b800} strokeWidth={10} />
        <rect x={sx - 200} y={top - 24} width={400} height={48} rx={12} fill={P.b800} />
        {/* 받침대 */}
        <path d={`M${sx - 70},${FLOOR} L${sx - 50},${FLOOR - 120} L${sx + 50},${FLOOR - 120} L${sx + 70},${FLOOR} Z`} fill={P.white} stroke={P.b300} strokeWidth={6} />
      </svg>
      <Bean x={sx} y={FLOOR - 170 + bob(f, 4, 6, 40)} r={30} f={f} glow={1} seed={5} />
      {/* 셔터 */}
      <div style={{ position: "absolute", left: sx - 180, top: top + 30, width: 360, height: shutY - top - 30, overflow: "hidden" }}>
        <svg width={360} height={400}>
          {Array.from({ length: 14 }).map((_, i) => (
            <rect key={i} x={0} y={shutY - top - 30 - (i + 1) * 30} width={360} height={26} fill={i % 2 ? P.b700 : P.b800} />
          ))}
        </svg>
      </div>
      <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <rect x={sx - 186} y={shutY - 10} width={372} height={20} rx={8} fill={P.ink} />
      </svg>
      <Tag x={sx} y={top - 90} text="곧 마감" s={tagS} f={f} size={36} rot={5} />
      <Mascot
        x={3260}
        y={FLOOR}
        h={280}
        seed={1}
        color="blue"
        outfit="hoodie"
        look={{ x: 1, y: 0.1 }}
        tilt={8 + Math.sin(f * 0.6) * 1.5}
        wide={1}
        armUp={0.85}
        shake={0.15}
        emote="sweat"
        emoteT={f - (T.j9 + 14)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 D — 저울: '딱 한 알' 딱지가 붙자 콩 쪽으로 기운다
// ─────────────────────────────────────────────────────────────
const StationD: React.FC<{ f: number }> = ({ f }) => {
  const px = X.d;
  const py = 760;
  const L = 330;
  const hang = 390;
  const tagAt = T.j10 + 24;
  const tipAt = T.j10 + 52;
  const tip = f < tipAt ? 0 : 1 - Math.exp(-(f - tipAt) / 9) * Math.cos((f - tipAt) * 0.32);
  const ang = lerp(-9, 13, tip) + Math.sin(f * 0.07) * 0.8; // 양수 = 오른쪽(콩) 아래
  const rad = (ang * Math.PI) / 180;
  const endL: [number, number] = [px - L * Math.cos(rad), py - L * Math.sin(rad)];
  const endR: [number, number] = [px + L * Math.cos(rad), py + L * Math.sin(rad)];
  const panL: [number, number] = [endL[0], endL[1] + hang];
  const panR: [number, number] = [endR[0], endR[1] + hang];
  const tagS = pop(f, tagAt, 30, 10, 200);
  const glow = 0.5 + 0.5 * ramp(f, tagAt, 30);
  const badge = pop(f, T.j11 + 8);
  return (
    <>
      <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {/* 기둥 */}
        <path d={`M${px - 110},${FLOOR} L${px - 40},${FLOOR - 40} L${px + 40},${FLOOR - 40} L${px + 110},${FLOOR} Z`} fill={P.b800} />
        <rect x={px - 14} y={py} width={28} height={FLOOR - 40 - py} fill={P.b800} />
        {/* 줄 */}
        {[panL, panR].map((p, i) => (
          <g key={i}>
            <line x1={i ? endR[0] : endL[0]} y1={i ? endR[1] : endL[1]} x2={p[0] - 125} y2={p[1]} stroke={P.b700} strokeWidth={5} />
            <line x1={i ? endR[0] : endL[0]} y1={i ? endR[1] : endL[1]} x2={p[0] + 125} y2={p[1]} stroke={P.b700} strokeWidth={5} />
          </g>
        ))}
        {/* 막대 */}
        <g transform={`rotate(${ang} ${px} ${py})`}>
          <rect x={px - L - 16} y={py - 12} width={L * 2 + 32} height={24} rx={12} fill={P.ink} />
        </g>
        <circle cx={px} cy={py} r={24} fill={P.b600} stroke={P.ink} strokeWidth={8} />
        {/* 접시 */}
        {[panL, panR].map((p, i) => (
          <path key={i} d={`M${p[0] - 135},${p[1]} L${p[0] + 135},${p[1]} Q${p[0] + 110},${p[1] + 44} ${p[0]},${p[1] + 46} Q${p[0] - 110},${p[1] + 44} ${p[0] - 135},${p[1]} Z`} fill={P.white} stroke={P.b800} strokeWidth={7} />
        ))}
      </svg>
      <Bean x={panR[0]} y={panR[1] - 34} r={30} f={f} glow={glow} seed={8} />
      {/* 접시 아래 매달린 딱지 */}
      {tagS > 0.01 ? (
        <div style={{ position: "absolute", left: panR[0], top: panR[1] + 46, transformOrigin: "50% 0", transform: `translateX(-50%) rotate(${Math.sin(f * 0.12) * 6}deg) scale(${tagS})` }}>
          <div style={{ width: 4, height: 26, background: P.b700, margin: "0 auto" }} />
          <div style={{ background: P.b600, color: P.white, borderRadius: 14, padding: "6px 18px 8px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 32, whiteSpace: "nowrap" }}>딱 한 알</div>
        </div>
      ) : null}
      <Mascot
        x={panL[0]}
        y={panL[1]}
        h={190}
        seed={7}
        color="steel"
        costume="cow"
        shadow={false}
        motion={(fr) => {
          const t2 = fr < tipAt ? 0 : 1 - Math.exp(-(fr - tipAt) / 9) * Math.cos((fr - tipAt) * 0.32);
          const a2 = (lerp(-9, 13, t2) * Math.PI) / 180;
          return { x: px - L * Math.cos(a2), y: py - L * Math.sin(a2) + hang };
        }}
        look={f < tipAt ? { x: 0.9, y: 0.2 } : { x: 1, y: 0.8 }}
        wide={f >= tipAt ? 1 : 0}
        emote={f >= tipAt + 6 ? "!" : undefined}
        emoteT={f - (tipAt + 6)}
      />
      {/* 바닥 위 개념 배지 */}
      {badge > 0.01 ? (
        <div style={{ position: "absolute", left: px, top: FLOOR + 150 + bob(f, 6, 4, 60), transform: `translate(-50%,-50%) scale(${badge})`, textAlign: "center", fontFamily: FONT_FAMILY, whiteSpace: "nowrap" }}>
          <div style={{ display: "inline-block", background: P.white, color: P.b700, borderRadius: 22, padding: "10px 34px 14px", fontWeight: 900, fontSize: 58, letterSpacing: "-0.03em" }}>희소성 효과</div>
          <div style={{ marginTop: 16, color: P.b200, fontWeight: 700, fontSize: 34 }}>구하기 어려울수록 더 귀해 보이는 마음</div>
        </div>
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 F — 소 vs 콩 / 댓글 / 팔로우
// ─────────────────────────────────────────────────────────────
const CowIcon: React.FC = () => (
  <svg width={48} height={48} viewBox="-60 -60 120 120">
    <path d="M-34,-30 Q-50,-60 -30,-58 M34,-30 Q50,-60 30,-58" stroke={P.b700} strokeWidth={10} strokeLinecap="round" fill="none" />
    <circle cx={0} cy={0} r={42} fill={P.b600} />
    <ellipse cx={0} cy={22} rx={32} ry={20} fill={P.b200} />
    <circle cx={-12} cy={22} r={5} fill={P.b800} />
    <circle cx={12} cy={22} r={5} fill={P.b800} />
    <circle cx={-15} cy={-10} r={7} fill={P.white} />
    <circle cx={15} cy={-10} r={7} fill={P.white} />
  </svg>
);
const BeanIcon: React.FC<{ f: number }> = ({ f }) => (
  <svg width={52} height={48} viewBox="-40 -36 80 72">
    <BeanG r={24} f={f} glow={0} />
  </svg>
);

const StationF: React.FC<{ f: number }> = ({ f }) => {
  const x = X.f;
  const pL = pop(f, T.j12 + 14) * (1 + 0.12 * Math.exp(-(((f - (T.j13 + 20)) / 5) ** 2))) * (1 - ramp(f, T.j13 + 40, 8));
  const pR = pop(f, T.j12 + 26) * (1 + 0.12 * Math.exp(-(((f - (T.j13 + 34)) / 5) ** 2))) * (1 - ramp(f, T.j13 + 40, 8));
  const cS = pop(f, T.j13 + 46) * (1 - ramp(f, T.j14, 10));
  const typed = "나라면 콩!";
  const nType = Math.floor(clamp((f - (T.j13 + 54)) / 22) * typed.length);
  const fS = pop(f, T.j14 + 6);
  const tapAt = T.j14 + 70;
  const tapped = f >= tapAt;
  const ripple = clamp((f - tapAt) / 16);
  const hp = hop(f, tapAt + 4, 70, 18);
  const look = f < T.j13 ? { x: 0.2, y: 0.6 } : f < T.j13 + 28 ? { x: -1, y: -0.6 } : f < T.j14 ? { x: 1, y: -0.6 } : { x: 0, y: -0.3 };
  const pill = (bg: string, fg: string): React.CSSProperties => ({ display: "flex", alignItems: "center", gap: 12, background: bg, color: fg, border: `5px solid ${P.b600}`, borderRadius: 60, padding: "10px 28px 12px 18px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 38, whiteSpace: "nowrap" });
  return (
    <>
      {pL > 0.01 ? (
        <div style={{ position: "absolute", left: x - 240, top: 720 + bob(f, 5, 5, 54), transform: `translate(-50%,-50%) rotate(${-4 + sway(f, 6, 2, 50)}deg) scale(${pL})`, ...pill(P.white, P.b700) }}>
          <CowIcon />
          소를 지킨다
        </div>
      ) : null}
      {pR > 0.01 ? (
        <div style={{ position: "absolute", left: x + 230, top: 840 + bob(f, 7, 5, 58), transform: `translate(-50%,-50%) rotate(${4 + sway(f, 8, 2, 50)}deg) scale(${pR})`, ...pill(P.b600, P.white) }}>
          <BeanIcon f={f} />
          콩을 산다
        </div>
      ) : null}
      {cS > 0.01 ? (
        <div style={{ position: "absolute", left: x, top: 780 + bob(f, 104, 4, 60), transform: `translate(-50%,-50%) scale(${cS})`, display: "flex", alignItems: "center", gap: 18, background: P.white, borderRadius: 28, padding: "18px 30px 18px 20px", boxShadow: `0 8px 0 ${P.b900}22`, fontFamily: FONT_FAMILY, whiteSpace: "nowrap" }}>
          <svg width={62} height={62}>
            <path d="M31,8 C47,8 56,17 56,29 C56,41 47,50 31,50 C27,50 23,49 20,48 L10,55 L13,44 C8,40 6,35 6,29 C6,17 15,8 31,8 Z" fill={P.b600} />
          </svg>
          <span style={{ fontWeight: 900, fontSize: 46, color: P.ink, minWidth: 240 }}>
            {typed.slice(0, nType)}
            <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0, color: P.b600 }}>|</span>
          </span>
        </div>
      ) : null}
      {fS > 0.01 ? (
        <div style={{ position: "absolute", left: x, top: 780 + bob(f, 105, 4, 60), transform: `translate(-50%,-50%) scale(${fS * (tapped && f - tapAt < 6 ? 0.92 : 1)})` }}>
          <div style={{ background: tapped ? P.white : P.b600, color: tapped ? P.b700 : P.white, border: `5px solid ${P.b600}`, borderRadius: 60, padding: "16px 48px 18px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 54, whiteSpace: "nowrap" }}>{tapped ? "팔로잉 ✓" : "+ 팔로우"}</div>
          {f >= tapAt && ripple < 1 ? <div style={{ position: "absolute", left: "50%", top: "50%", width: 200, height: 200, marginLeft: -100, marginTop: -100, borderRadius: "50%", border: `6px solid ${P.b400}`, transform: `scale(${0.3 + ripple * 1.6})`, opacity: 1 - ripple }} /> : null}
          {between(f, tapAt - 16, tapAt + 14) ? <div style={{ position: "absolute", left: "62%", top: lerp(160, 40, ramp(f, tapAt - 16, 14, easeOut)), width: 54, height: 54, borderRadius: "50%", background: P.ink, opacity: 0.85 * fadeWin(f, tapAt - 16, tapAt + 14, 4) }} /> : null}
        </div>
      ) : null}
      <Bean x={x - 250} y={FLOOR - 150 + bob(f, 9, 6, 44)} r={22} f={f} glow={0.8} seed={4} />
      <Mascot
        x={x - 20}
        y={FLOOR}
        h={300}
        seed={1}
        color="blue"
        outfit="hoodie"
        motion={(fr) => ({ x: x - 20, y: FLOOR - hop(fr, tapAt + 4, 70, 18).lift })}
        lift={hp.lift}
        squash={hp.squash}
        look={look}
        armLUp={fadeWin(f, T.j12, T.j14, 6) * 0.5}
        tilt={between(f, T.j12, T.j13) ? Math.sin((f - T.j12) * 0.08) * 7 : 0}
        wave={f >= T.j14 + 30 ? 1 : 0}
        happy={f >= tapAt + 2 ? 1 : 0}
        emote={f < T.j13 ? "?" : f >= tapAt ? "heart" : undefined}
        emoteT={f < T.j13 ? f - (T.j12 + 20) : f - (tapAt + 4)}
      />
      <Mascot
        x={x + 340}
        y={FLOOR}
        h={200}
        seed={7}
        color="steel"
        costume="cow"
        flip
        look={f < T.j14 ? { x: 1, y: -0.1 } : { x: 0.3, y: 0.5 }}
        wide={fadeWin(f, T.j12 + 10, T.j13 + 40, 6)}
        happy={f >= tapAt + 6 ? 1 : 0}
        emote={f < T.j14 ? "sweat" : f >= tapAt + 6 ? "heart" : undefined}
        emoteT={f < T.j14 ? f - (T.j12 + 24) : f - (tapAt + 10)}
      />
    </>
  );
};

const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={90} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);

const Sounds: React.FC<{ vo?: string; bgm?: string }> = ({ vo, bgm }) => {
  const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const base = vo ? 0.2 : 0.38;
  const stepsJ = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 14)) }).map((_, i) => a + i * 14);
  return (
    <>
      {bgm ? <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 6, JACK_DURATION - 40, JACK_DURATION - 1], [0, base, base, 0], cl)} /> : null}
      {vo ? <Audio src={staticFile(vo)} /> : null}
      <Sfx at={T.j1 + 20} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.j1 + 36} src="sfx/swipe.wav" v={0.3} />
      <Sfx at={T.j1 + 52} src="sfx/sparkle.wav" v={0.4} />
      <Sfx at={T.j2 - 16} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.j2 + 4} src="sfx/sparkle.wav" v={0.35} />
      <Sfx at={T.j3 + 6} src="premium/air.wav" v={0.3} />
      {stepsJ(T.j3 + 30, stopAt).map((s) => (
        <Sfx key={`st${s}`} at={s} src="trust/tok.wav" v={0.14} />
      ))}
      <Sfx at={T.j4 + 26} src="sfx/whoosh.wav" v={0.3} />
      <Sfx at={T.j4 + 42} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.j5 + 4} src="sfx/ding.wav" v={0.35} />
      <Sfx at={T.j5 + 30} src="sfx/swipe.wav" v={0.3} />
      <Sfx at={stopAt - 2} src="trust/thud.wav" v={0.55} />
      <Sfx at={stopAt} src="sfx/impact.wav" v={0.35} />
      <Sfx at={T.j7 + 8} src="sfx/swipe.wav" v={0.3} />
      <Sfx at={ropeFly.a} src="sfx/whoosh.wav" v={0.4} />
      <Sfx at={ropeFly.a + ropeFly.d} src="trust/tok.wav" v={0.4} />
      <Sfx at={beanFly.a} src="sfx/whoosh.wav" v={0.3} />
      <Sfx at={beanFly.a + beanFly.d} src="sfx/sparkle.wav" v={0.4} />
      <Sfx at={T.j8 + 10} src="sfx/pop.wav" v={0.3} />
      <Sfx at={T.j9 - 12} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.j9 + 10} src="trust/shutter.wav" v={0.4} />
      <Sfx at={T.j9 + 30} src="sfx/pop.wav" v={0.3} />
      {[0, 10, 20, 30].map((d) => (
        <Sfx key={`tk${d}`} at={T.j9 + 40 + d} src="sfx/tick.wav" v={0.3} />
      ))}
      <Sfx at={T.j10 - 12} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.j10 + 24} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.j10 + 40} src="sfx/riser.wav" v={0.25} />
      <Sfx at={T.j10 + 52} src="sfx/impact.wav" v={0.45} />
      <Sfx at={T.j10 + 54} src="trust/thud.wav" v={0.4} />
      <Sfx at={T.j11 + 8} src="sfx/ding.wav" v={0.45} />
      <Sfx at={T.j12 - 12} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.j12 + 14} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.j12 + 26} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.j13 + 46} src="trust/notify.wav" v={0.45} />
      {[0, 1, 2, 3].map((i) => (
        <Sfx key={`ty${i}`} at={T.j13 + 54 + i * 6} src="trust/keys.wav" v={0.1} />
      ))}
      <Sfx at={T.j14 + 6} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.j14 + 70} src="sfx/click.wav" v={0.6} />
      <Sfx at={T.j14 + 72} src="premium/shimmer.wav" v={0.45} />
      <Sfx at={T.j14 + 74} src="sfx/sparkle.wav" v={0.35} />
    </>
  );
};

export const JackReel: React.FC<{ vo?: string; bgm?: string }> = ({ vo, bgm = "trust/bgm_jack.mp3" }) => {
  const f = useCurrentFrame();
  const c = camAt(f);
  const prev = camAt(f - 1);
  const cx = c.x + Math.sin(f / 97) * 6;
  const z = c.z * (1 + Math.sin(f / 131) * 0.006);
  const vel = Math.abs(c.x - prev.x) * c.z;
  const blurX = vel > 48 ? Math.min(18, (vel - 48) * 0.22) : 0;
  const view = { l: cx - 540 / z - 700, r: cx + 540 / z + 700 };
  const vis = (a: number, b: number) => b > view.l && a < view.r;
  return (
    <AbsoluteFill style={{ background: P.paper, overflow: "hidden" }}>
      <Backdrop camX={cx} zoom={z} />
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <filter id="mblurJ" x="-10%" y="0%" width="120%" height="100%">
            <feGaussianBlur stdDeviation={`${blurX} 0`} />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: blurX > 0.5 ? "url(#mblurJ)" : undefined }}>
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(540px, ${FLOOR}px) scale(${z}) translate(${-cx}px, ${-FLOOR}px)` }}>
          {vis(-200, 1100) && f < T.j2 + 40 ? <StationA f={f} /> : null}
          {vis(1000, 2700) && f > T.j2 - 30 ? <StationB f={f} /> : null}
          {vis(2900, 4000) ? <StationC f={f} /> : null}
          {vis(4500, 5500) ? <StationD f={f} /> : null}
          {vis(6000, 7000) ? <StationF f={f} /> : null}
        </div>
      </AbsoluteFill>
      {JACK_BEATS.filter((b) => b.lines.length).map((b) => (
        <Kinetic key={b.id} beat={b} start={STARTS[b.id]} speak={b.speak ?? 0.72} />
      ))}
      <PaperGrain />
      <Sounds vo={vo} bgm={bgm} />
    </AbsoluteFill>
  );
};
