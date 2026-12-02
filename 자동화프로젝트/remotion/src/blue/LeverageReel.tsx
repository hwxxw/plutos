import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Beat, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { Label, Pill, Prism, TONES } from "./shapes";
import { FLOOR, P, bob, clamp, easeOut, lerp, pop, ramp, sway } from "./theme";

// ─────────────────────────────────────────────────────────────
// 하이닉스 2배 ETF 편 — 돈은 물탱크의 물로 보여 준다. 해설 3인칭, 물방울은 말없이 반응.
// 장면 길이는 녹음(public/vo/leverage_vo.wav)의 문장 시작 시각에 맞춘 값.
// 주인공(파랑), SK하이닉스 주가(하늘), 2배 ETF(남보라), 개인투자자들(하늘)
// ─────────────────────────────────────────────────────────────
export const LV_BEATS: Beat[] = [
  { id: "k1", dur: 134, speak: 0.84, lines: [{ t: "내 주식이", k: "l" }, { t: "90% 떨어졌다가", k: "h" }, { t: "다시 90% 오르면,", k: "l" }] },
  { id: "k2", dur: 69, speak: 0.67, lines: [{ t: "거의 *본전일* 것 같잖아요?", k: "h" }] },
  { id: "k3", dur: 102, speak: 0.86, lines: [{ t: "천만 원을 넣었다면", k: "l" }, { t: "남는 건 *190만 원이에요.*", k: "h" }] },
  { id: "k4", dur: 111, speak: 0.95, lines: [{ t: "처음 떨어질 땐", k: "l" }, { t: "천만 원에서 90%가", k: "h" }, { t: "빠지는데,", k: "l" }] },
  { id: "k5", dur: 117, speak: 0.95, lines: [{ t: "다시 오를 땐", k: "l" }, { t: "남은 *백만 원에서*", k: "h" }, { t: "90%가 붙거든요.", k: "l" }] },
  { id: "k6", dur: 99, speak: 0.94, lines: [{ t: "실제로 SK하이닉스 주가의", k: "l" }, { t: "하루 움직임을", k: "h" }] },
  { id: "k7", dur: 87, speak: 0.88, lines: [{ t: "*두 배로* 따라가는", k: "h" }, { t: "ETF가 있어요.", k: "l" }] },
  { id: "k8", dur: 111, speak: 0.95, lines: [{ t: "지난 6월 고점에", k: "l" }, { t: "천만 원어치를 샀다면,", k: "h" }] },
  { id: "k9", dur: 100, speak: 0.75, lines: [{ t: "11월 25일엔", k: "l" }, { t: "*백만 원도* 안 남았어요.", k: "h" }] },
  { id: "k10", dur: 115, speak: 0.94, lines: [{ t: "그런데 상장 첫날", k: "l" }, { t: "개인투자자 순매수", k: "h" }, { t: "1, 2위가", k: "l" }] },
  { id: "k11", dur: 77, speak: 0.84, lines: [{ t: "둘 다", k: "l" }, { t: "*하이닉스 2배 ETF였어요.*", k: "h" }] },
  { id: "k12", dur: 137, speak: 0.89, lines: [{ t: "여러분이라면 남은 백만 원,", k: "l" }, { t: "조금 더", k: "h" }, { t: "기다리실 것 같아요?", k: "l" }] },
  { id: "k13", dur: 69, speak: 0.78, lines: [{ t: "아니면", k: "l" }, { t: "*지금이라도 빼실* 것 같아요?", k: "h" }] },
  { id: "k14", dur: 48, speak: 0.86, lines: [{ t: "댓글로", k: "h" }, { t: "생각 들려주세요.", k: "l" }] },
  { id: "k15", dur: 112, speak: 0.53, lines: [{ t: "팔로우하고", k: "h" }, { t: "다음 경제 이야기도 같이 봐요.", k: "l" }] },
];
const STARTS: Record<string, number> = {};
{
  let acc = 0;
  for (const b of LV_BEATS) {
    STARTS[b.id] = acc;
    acc += b.dur;
  }
}
export const LV_DURATION = LV_BEATS.reduce((a, b) => a + b.dur, 0);
type KId = "k1" | "k2" | "k3" | "k4" | "k5" | "k6" | "k7" | "k8" | "k9" | "k10" | "k11" | "k12" | "k13" | "k14" | "k15";
const T = STARTS as Record<KId, number>;

// 확인한 수치
const ETF = { peak: 44385, nov25: 3175 }; // KODEX SK하이닉스단일종목레버리지: 6월 고점, 11/25 장중

// ── 보조 ──
const hop = (f: number, start: number, height = 60, dur = 16) => {
  const t = (f - start) / dur;
  if (t < 0 || t > 1) return { lift: 0, squash: t > 1 && t < 1.6 ? Math.sin(((t - 1) / 0.6) * Math.PI) * 0.6 : 0 };
  return { lift: Math.sin(t * Math.PI) * height, squash: t < 0.15 ? -0.4 : -0.15 };
};
const between = (f: number, a: number, b: number) => f >= a && f < b;
const fadeWin = (f: number, a: number, b: number, k = 6) => clamp(Math.min((f - a) / k, (b - f) / k));
const sumHops = (fr: number, hs: [number, number, number?][]) =>
  hs.reduce(
    (acc, [st, ht, du]) => {
      const h = hop(fr, st, ht, du ?? 16);
      return { lift: acc.lift + h.lift, squash: acc.squash + h.squash };
    },
    { lift: 0, squash: 0 },
  );
const man = (v: number) => `${Math.round(v).toLocaleString("ko-KR")}만 원`;

// ── 카메라 ──
const X = { s0: 540, s1: 1900, s2: 3300, s3: 4700, s4: 6100, s5: 7500 };
const CAM: [number, number, number][] = [
  [0, X.s0, 1.08],
  [T.k2, X.s0, 1.0],
  [T.k3, X.s0, 1.0],
  [T.k3 + 26, X.s1, 1],
  [T.k5 + 60, X.s1, 1],
  [T.k5 + 80, X.s1 + 60, 1],
  [T.k6, X.s1 + 60, 1],
  [T.k6 + 24, X.s2, 1],
  [T.k7, X.s2, 1.08],
  [T.k8, X.s2, 1.08],
  [T.k8 + 26, X.s3, 1],
  [T.k10, X.s3, 1],
  [T.k10 + 26, X.s4, 1],
  [T.k12, X.s4, 1],
  [T.k12 + 26, X.s5, 1],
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
// 물탱크 — 돈 = 물. level 0..1 (1 = 천만 원)
// ─────────────────────────────────────────────────────────────
const Tank: React.FC<{
  x: number;
  f: number;
  level: number;
  w?: number;
  h?: number;
  drain?: number; // 0..1 수도꼭지 물줄기 세기
  fill?: number; // 0..1 위에서 붓는 물줄기 세기
  ticks?: { v: number; label: string }[];
  amount?: string;
  scale?: number;
  jitter?: number;
}> = ({ x, f, level, w = 300, h = 520, drain = 0, fill = 0, ticks = [], amount, scale = 1, jitter = 0 }) => {
  const top = FLOOR - h - 30;
  const inner = { l: x - w / 2 + 14, r: x + w / 2 - 14, t: top + 14, b: FLOOR - 44 };
  const ih = inner.b - inner.t;
  const wy = inner.b - ih * clamp(level, 0, 1.05);
  const amp = 5 + (drain + fill) * 7;
  const pts: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const px = lerp(inner.l, inner.r, i / 24);
    pts.push(`${px},${wy + Math.sin(i * 0.9 + f * 0.25) * amp * 0.5 + Math.sin(i * 0.4 - f * 0.17) * amp * 0.5}`);
  }
  const id = `tank${Math.round(x)}`;
  const jx = jitter ? Math.sin(f * 2.7) * jitter : 0;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${x}px ${FLOOR}px`, transform: `translateX(${jx}px) scale(${scale})` }}>
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        <defs>
          <clipPath id={id}>
            <rect x={inner.l} y={inner.t - 40} width={inner.r - inner.l} height={inner.b - inner.t + 40} rx={18} />
          </clipPath>
        </defs>
        {/* 받침 */}
        <rect x={x - w / 2 - 10} y={FLOOR - 36} width={w + 20} height={36} rx={10} fill={P.b900} />
        {/* 유리 뒤판 */}
        <rect x={x - w / 2} y={top} width={w} height={h} rx={28} fill={P.b100} opacity={0.55} />
        <g clipPath={`url(#${id})`}>
          <path d={`M${inner.l},${inner.b + 2} L${pts.join(" L")} L${inner.r},${inner.b + 2} Z`} fill={P.b600} opacity={0.92} />
          <path d={`M${pts.join(" L")}`} fill="none" stroke={P.b300} strokeWidth={6} opacity={0.8} />
          {/* 물속 기포 */}
          {[0, 1, 2, 3].map((i) => {
            const ph = ((f * 0.012 + i * 0.27) % 1 + 1) % 1;
            const by = lerp(inner.b - 10, wy + 10, ph);
            return by > wy + 8 ? <circle key={i} cx={inner.l + 30 + i * ((inner.r - inner.l - 60) / 3) + Math.sin(f * 0.1 + i) * 6} cy={by} r={5 + i} fill={P.b300} opacity={0.5} /> : null;
          })}
        </g>
        {/* 눈금 */}
        {ticks.map((tk, i) => {
          const ty = inner.b - ih * tk.v;
          return (
            <g key={i}>
              <line x1={x - w / 2 - 6} y1={ty} x2={x - w / 2 + 34} y2={ty} stroke={P.ink} strokeWidth={5} />
              <text x={x - w / 2 - 16} y={ty} textAnchor="end" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={800} fontSize={28} fill={P.ink}>
                {tk.label}
              </text>
            </g>
          );
        })}
        {/* 유리 테두리 + 반사 */}
        <rect x={x - w / 2} y={top} width={w} height={h} rx={28} fill="none" stroke={P.ink} strokeWidth={8} />
        <path d={`M${x - w / 2 + 34},${top + 60} L${x - w / 2 + 34},${top + 200}`} stroke={P.white} strokeWidth={12} strokeLinecap="round" opacity={0.6} />
        {/* 수도꼭지 */}
        <rect x={x + w / 2 - 4} y={FLOOR - 92} width={60} height={30} rx={8} fill={P.b800} />
        <rect x={x + w / 2 + 40} y={FLOOR - 92} width={22} height={44} rx={6} fill={P.b800} />
        {drain > 0.02 ? (
          <g>
            <rect x={x + w / 2 + 44} y={FLOOR - 48} width={14 * drain + 2} height={48} fill={P.b500} opacity={0.9} />
            {[0, 1, 2].map((i) => {
              const ph = ((f * 0.08 + i / 3) % 1 + 1) % 1;
              return <circle key={i} cx={x + w / 2 + 52 + Math.cos(i * 2.1) * 30 * ph} cy={FLOOR - 4 - Math.sin(ph * Math.PI) * 20} r={6 * drain} fill={P.b400} opacity={1 - ph} />;
            })}
          </g>
        ) : null}
        {/* 위에서 붓는 물줄기 */}
        {fill > 0.02 ? <rect x={x - 6 - 4 * fill} y={top - 140} width={12 + 8 * fill} height={wy - top + 140} fill={P.b500} opacity={0.85} /> : null}
      </svg>
      {amount ? (
        <div
          style={{
            position: "absolute",
            left: x,
            top: top - 70 + bob(f, x, 3, 70),
            transform: "translate(-50%,-50%)",
            fontFamily: FONT_FAMILY,
            fontWeight: 900,
            fontSize: 56,
            color: P.ink,
            letterSpacing: "-0.04em",
            whiteSpace: "nowrap",
          }}
        >
          {amount}
        </div>
      ) : null}
    </div>
  );
};

// 붓는 주전자(물병)
const Pitcher: React.FC<{ x: number; y: number; tilt: number; s: number; f: number }> = ({ x, y, tilt, s, f }) =>
  s > 0.01 ? (
    <svg width={1} height={1} style={{ position: "absolute", left: x, top: y + bob(f, 90, 3, 40), overflow: "visible" }}>
      <g transform={`scale(${s}) rotate(${tilt})`}>
        <path d="M-50,-60 L50,-60 L58,40 Q0,62 -58,40 Z" fill={P.white} stroke={P.ink} strokeWidth={6} />
        <path d="M50,-50 L88,-70 L72,-38 Z" fill={P.white} stroke={P.ink} strokeWidth={6} />
        <path d="M-50,-40 Q-96,-10 -54,24" fill="none" stroke={P.ink} strokeWidth={10} />
        <rect x={-44} y={-6} width={96} height={42} rx={6} fill={P.b500} opacity={0.85} />
        <text x={2} y={-28} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={30} fill={P.b700}>
          +90%
        </text>
      </g>
    </svg>
  ) : null;

// 큰 화살표 (−90% / +90%)
const BigArrow: React.FC<{ x: number; y: number; up: boolean; s: number; label: string; f: number }> = ({ x, y, up, s, label, f }) =>
  s > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y + bob(f, up ? 1 : 2, 6, 40), transform: `translate(-50%,-50%) scale(${s})` }}>
      <svg width={200} height={260} viewBox="-100 -130 200 260" style={{ overflow: "visible" }}>
        <g transform={up ? "" : "rotate(180)"}>
          <path d="M0,-120 L90,-20 L36,-20 L36,120 L-36,120 L-36,-20 L-90,-20 Z" fill={up ? P.b600 : P.b900} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: "50%", top: up ? 150 : -40, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 54, color: up ? P.b600 : P.b900, whiteSpace: "nowrap" }}>
        {label}
      </div>
    </div>
  ) : null;

// ─────────────────────────────────────────────────────────────
// 장면 0 — −90%, +90% → "본전이겠지?"
// ─────────────────────────────────────────────────────────────
const Station0: React.FC<{ f: number }> = ({ f }) => {
  const a1 = pop(f, 30, 30, 11, 160);
  const a2 = pop(f, 78, 30, 11, 160);
  const out = 1 - ramp(f, T.k2 + 2, 10);
  const think = (
    <g>
      <g transform={`translate(-80 0) scale(${pop(f, T.k2 + 6)})`}>
        <path d="M-40,-30 L-10,30 L20,-30" fill="none" stroke={P.b600} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <text x={20} y={4} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={56} fill={P.b700} opacity={clamp((f - T.k2 - 14) / 6)}>
        ≈
      </text>
      <text x={100} y={4} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={40} fill={P.ink} opacity={clamp((f - T.k2 - 20) / 6)}>
        본전
      </text>
    </g>
  );
  const hp = sumHops(f, [[T.k2 + 30, 44, 14]]);
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, opacity: out }}>
        <BigArrow x={300} y={920} up={false} s={a1} label="−90%" f={f} />
        <BigArrow x={800} y={900} up s={a2} label="+90%" f={f} />
      </div>
      <Mascot
        x={540}
        y={FLOOR}
        h={300}
        seed={1}
        motion={(fr) => ({ x: 540, y: FLOOR - sumHops(fr, [[T.k2 + 30, 44, 14]]).lift })}
        look={f < 70 ? { x: -0.8, y: 0.2 } : f < T.k2 ? { x: 0.8, y: -0.4 } : { x: 0.2, y: -1 }}
        wide={fadeWin(f, 30, 60, 4)}
        lift={hp.lift}
        squash={hp.squash}
        happy={between(f, T.k2 + 26, T.k3) ? 1 : 0}
        nod={fadeWin(f, T.k2 + 36, T.k3, 4)}
        think={think}
        thinkT={f - (T.k2 + 2)}
        thinkOut={ramp(f, T.k3 - 4, 8)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 1 — 물탱크로 보는 −90% / +90%
// ─────────────────────────────────────────────────────────────
const tankLevel = (f: number) => {
  // k3: 빠르게 1 → 0.1 → 0.19
  const a = T.k3 + 30;
  let lv = 1;
  lv = lerp(lv, 0.1, ramp(f, a, 22, Easing.bezier(0.5, 0, 0.3, 1)));
  lv = lerp(lv, 0.19, ramp(f, a + 30, 18, easeOut));
  // k4: 되감기 → 천천히 빠짐
  const rw = ramp(f, T.k4 + 4, 18, Easing.bezier(0.4, 0, 0.2, 1));
  lv = lerp(lv, 1, rw);
  lv = lerp(lv, 0.1, ramp(f, T.k4 + 40, 50, Easing.bezier(0.45, 0, 0.3, 1)));
  // k5: 붓기
  lv = lerp(lv, 0.19, ramp(f, T.k5 + 34, 44, Easing.bezier(0.4, 0, 0.3, 1)));
  return lv;
};
const Station1: React.FC<{ f: number }> = ({ f }) => {
  const tx = X.s1 + 60;
  const lv = tankLevel(f);
  const lvPrev = tankLevel(f - 1);
  const drain = clamp((lvPrev - lv) * 60);
  const fillK = clamp((lv - lvPrev) * 80) * (f > T.k4 + 30 ? 1 : 0);
  const rewinding = between(f, T.k4 + 2, T.k4 + 24);
  const ticks = [
    { v: 1, label: "1,000만" },
    ...(f > T.k3 + 40 ? [{ v: 0.1, label: "100만" }] : []),
    ...(f > T.k3 + 58 ? [{ v: 0.19, label: "190만" }] : []),
  ];
  // 계산 칩
  const c1 = pop(f, T.k4 + 30) * (1 - ramp(f, T.k5 + 74, 8));
  const c2 = pop(f, T.k5 + 22) * (1 - ramp(f, T.k5 + 74, 8));
  const cmp = pop(f, T.k5 + 84, 30, 12, 160);
  const pitcherS = pop(f, T.k5 + 16) * (1 - ramp(f, T.k5 + 84, 10));
  const pitcherTilt = -60 * ramp(f, T.k5 + 26, 10) * (1 - ramp(f, T.k5 + 76, 8));
  const hx = X.s1 - 340;
  const hops = (fr: number) => sumHops(fr, [[T.k3 + 30, 30, 12], [T.k3 + 62, 60, 16]]);
  const hp = hops(f);
  return (
    <>
      <Tank
        x={tx}
        f={f}
        level={lv}
        drain={rewinding ? 0 : drain}
        fill={fillK}
        ticks={ticks}
        amount={man(lv * 1000)}
        jitter={rewinding ? 4 : 0}
      />
      {rewinding ? (
        <div style={{ position: "absolute", left: tx, top: FLOOR - 320, transform: "translate(-50%,-50%)", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 120, color: P.white, textShadow: `0 0 0 ${P.ink}`, opacity: 0.9 * (Math.floor(f / 4) % 2 ? 1 : 0.6) }}>
          ◀◀
        </div>
      ) : null}
      <Pitcher x={tx - 60} y={FLOOR - 720} tilt={pitcherTilt} s={pitcherS} f={f} />
      {c1 > 0.01 ? (
        <div style={{ position: "absolute", left: tx + 280, top: FLOOR - 470 + bob(f, 91, 4, 50), transform: `translate(-50%,-50%) rotate(4deg) scale(${c1})`, background: P.ink, color: P.white, borderRadius: 16, padding: "10px 18px 12px", fontFamily: FONT_FAMILY, textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontWeight: 600, fontSize: 24, opacity: 0.8 }}>1,000만 × 90%</div>
          <div style={{ fontWeight: 900, fontSize: 44 }}>−900만</div>
        </div>
      ) : null}
      {c2 > 0.01 ? (
        <div style={{ position: "absolute", left: tx - 330, top: FLOOR - 380 + bob(f, 92, 4, 50), transform: `translate(-50%,-50%) rotate(-4deg) scale(${c2})`, background: P.b600, color: P.white, borderRadius: 16, padding: "10px 18px 12px", fontFamily: FONT_FAMILY, textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontWeight: 600, fontSize: 24, opacity: 0.85 }}>100만 × 90%</div>
          <div style={{ fontWeight: 900, fontSize: 44 }}>+90만</div>
        </div>
      ) : null}
      {/* 비교 막대: −900만 vs +90만 */}
      {cmp > 0.01 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${tx + 330}px ${FLOOR}px`, transform: `scale(${cmp})` }}>
          <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
            <rect x={tx + 250} y={FLOOR - 450 + Math.sin(f * 0.1) * 2} width={70} height={450 - Math.sin(f * 0.1) * 2} rx={10} fill={P.b900} />
            <rect x={tx + 340} y={FLOOR - 45 + Math.sin(f * 0.1 + 1) * 2} width={70} height={45 - Math.sin(f * 0.1 + 1) * 2} rx={8} fill={P.b600} />
          </svg>
          <div style={{ position: "absolute", left: tx + 285, top: FLOOR - 500, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 30, color: P.ink, whiteSpace: "nowrap" }}>−900만</div>
          <div style={{ position: "absolute", left: tx + 375, top: FLOOR - 95, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 30, color: P.b600, whiteSpace: "nowrap" }}>+90만</div>
        </div>
      ) : null}
      <Mascot
        x={hx}
        y={FLOOR}
        h={250}
        seed={1}
        motion={(fr) => ({ x: hx, y: FLOOR - hops(fr).lift })}
        lift={hp.lift}
        squash={hp.squash}
        look={{ x: 1, y: f < T.k4 ? -0.3 : lerp(-0.6, 0.5, clamp((f - T.k4 - 40) / 50)) }}
        wide={Math.max(fadeWin(f, T.k3 + 60, T.k4 + 4, 4), fadeWin(f, T.k5 + 84, T.k6, 6))}
        shake={fadeWin(f, T.k3 + 78, T.k4, 4) * 0.6}
        emote={f < T.k4 ? "!!" : f < T.k5 + 80 ? undefined : "sweat"}
        emoteT={f < T.k4 ? f - (T.k3 + 62) : f - (T.k5 + 88)}
        armLUp={fadeWin(f, T.k4 + 30, T.k4 + 100, 8) * 0.5}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 2 — 하이닉스(하늘)와, 하루 움직임을 두 배로 따라 하는 2배 ETF(남보라)
// ─────────────────────────────────────────────────────────────
const DAYS = [3, -4, 5, -3, 4, -5];
const DAY_LEN = 30;
const Station2: React.FC<{ f: number }> = ({ f }) => {
  const st = T.k6 + 22;
  const day = Math.floor((f - st) / DAY_LEN);
  const ph = (f - st) / DAY_LEN - day;
  const mv = day >= 0 && day < DAYS.length ? DAYS[day] : 0;
  const move = (k: number) => {
    // k: 배율. 오르는 날은 점프, 내리는 날은 납작 웅크림
    if (mv > 0) return { lift: Math.sin(clamp(ph / 0.6) * Math.PI) * mv * 14 * k, squash: ph > 0.6 && ph < 0.85 ? 0.3 : 0 };
    if (mv < 0) return { lift: 0, squash: Math.sin(clamp(ph / 0.7) * Math.PI) * Math.min(1, (-mv * 0.09) * k) };
    return { lift: 0, squash: 0 };
  };
  const a = move(1);
  const b = move(2);
  const motion = (k: number, x: number) => (fr: number) => {
    const d = Math.floor((fr - st) / DAY_LEN);
    const p = (fr - st) / DAY_LEN - d;
    const m = d >= 0 && d < DAYS.length ? DAYS[d] : 0;
    return { x, y: FLOOR - (m > 0 ? Math.sin(clamp(p / 0.6) * Math.PI) * m * 14 * k : 0) };
  };
  const tagS = pop(f, T.k6 + 8);
  const tag2 = pop(f, T.k6 + 16);
  const showPct = day >= 0 && day < DAYS.length && ph < 0.8;
  const x1 = X.s2 - 200;
  const x2 = X.s2 + 200;
  const x2Label = pop(f, T.k7 + 4, 30, 9, 220);
  return (
    <>
      {/* 무대 */}
      <Prism x={X.s2} y={FLOOR} w={760} h={26} d={90} tone={TONES.pale} radius={6} />
      {/* 날짜 칩 */}
      {day >= 0 && day < DAYS.length ? (
        <div style={{ position: "absolute", left: X.s2, top: 700, transform: "translate(-50%,-50%)", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 30, color: P.b700, background: P.white, padding: "6px 18px 8px", borderRadius: 30, whiteSpace: "nowrap" }}>
          {day + 1}일째
        </div>
      ) : null}
      {[
        { x: x1, k: 1, s: tagS, name: "SK하이닉스 주가", color: "sky" as const, mv: a, seed: 61 },
        { x: x2, k: 2, s: tag2, name: "2배 ETF", color: "indigo" as const, mv: b, seed: 62 },
      ].map((c, i) => (
        <React.Fragment key={i}>
          {c.s > 0.01 ? (
            <div style={{ position: "absolute", left: c.x, top: FLOOR - 400 - c.mv.lift + bob(f, c.seed, 3, 40), transform: `translate(-50%,-50%) scale(${c.s})`, background: i ? P.ink : P.white, color: i ? P.white : P.ink, borderRadius: 14, padding: "8px 18px 10px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 32, whiteSpace: "nowrap" }}>
              {c.name}
            </div>
          ) : null}
          {showPct ? (
            <div
              style={{
                position: "absolute",
                left: c.x + 150,
                top: FLOOR - 260 - c.mv.lift * 0.5,
                transform: `translate(-50%,-50%) scale(${Math.min(1, ph * 6)})`,
                fontFamily: FONT_FAMILY,
                fontWeight: 900,
                fontSize: 44,
                color: mv > 0 ? P.b600 : P.b900,
                whiteSpace: "nowrap",
              }}
            >
              {mv > 0 ? "▲" : "▼"} {Math.abs(mv * c.k)}%
            </div>
          ) : null}
          <Mascot
            x={c.x}
            y={FLOOR - 26}
            h={240}
            seed={c.seed}
            color={c.color}
            motion={motion(c.k, c.x)}
            lift={c.mv.lift}
            squash={c.mv.squash}
            look={i ? { x: -0.9, y: -0.3 } : { x: 0.6, y: -0.6 }}
            happy={mv > 0 && ph > 0.2 && ph < 0.7 ? 1 : 0}
            wide={mv < 0 && ph < 0.7 ? 1 : 0}
            armUp={mv > 0 ? 1 : 0}
            armLUp={i && mv > 0 ? 1 : 0}
          />
        </React.Fragment>
      ))}
      {x2Label > 0.01 ? (
        <div style={{ position: "absolute", left: x2, top: FLOOR - 520 + bob(f, 63, 5, 40), transform: `translate(-50%,-50%) rotate(8deg) scale(${x2Label})`, background: P.b600, color: P.white, borderRadius: 40, padding: "6px 22px 10px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 48 }}>
          ×2
        </div>
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 3 — 6월 고점에 산 천만 원, 11월 25일엔
// ─────────────────────────────────────────────────────────────
// 대략의 모양(정규화 가격). 정확히 표시하는 값은 고점과 11/25 두 점뿐.
const CURVE = [0.32, 0.55, 0.78, 1.0, 0.86, 0.7, 0.52, 0.6, 0.42, 0.3, 0.36, 0.22, 0.17, 0.14, 0.09, 0.0715];
const Station3: React.FC<{ f: number }> = ({ f }) => {
  const bx = X.s3;
  const board = { l: bx - 440, r: bx + 420, t: 620, b: 1040 };
  const draw = ramp(f, T.k8 + 4, 26) * 0.2 + ramp(f, T.k9 + 4, 60, Easing.bezier(0.4, 0, 0.3, 1)) * 0.8;
  const pts = CURVE.map((v, i) => ({ x: lerp(board.l + 40, board.r - 40, i / (CURVE.length - 1)), y: lerp(board.b - 40, board.t + 130, v) }));
  const nVis = draw * (CURVE.length - 1);
  const shown: { x: number; y: number }[] = [];
  for (let i = 0; i < CURVE.length; i++) {
    if (i <= nVis) shown.push(pts[i]);
    else {
      const k = nVis - (i - 1);
      if (k > 0) shown.push({ x: lerp(pts[i - 1].x, pts[i].x, k), y: lerp(pts[i - 1].y, pts[i].y, k) });
      break;
    }
  }
  const tip = shown[shown.length - 1];
  const peakS = pop(f, T.k8 + 26);
  const endS = pop(f, T.k9 + 64);
  const ratio = clamp((nVis - 3) / (CURVE.length - 1 - 3));
  const price = nVis < 3 ? null : lerp(ETF.peak, ETF.nov25, ratio);
  const value = f < T.k8 + 30 ? 1000 : price === null ? 1000 : (1000 * (price ?? ETF.peak)) / ETF.peak;
  const level = value / 1000;
  const hx = bx - 300;
  const cmpS = pop(f, T.k9 + 76);
  const buyHop = sumHops(f, [[T.k8 + 28, 40, 14]]);
  return (
    <>
      {/* 차트 판 */}
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        <rect x={board.l} y={board.t} width={board.r - board.l} height={board.b - board.t} rx={22} fill={P.white} />
        {[0.25, 0.5, 0.75].map((k) => (
          <line key={k} x1={board.l + 30} y1={lerp(board.b - 40, board.t + 70, k)} x2={board.r - 30} y2={lerp(board.b - 40, board.t + 70, k)} stroke={P.b100} strokeWidth={4} />
        ))}
        <polyline points={shown.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={P.b600} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
        {tip ? <circle cx={tip.x} cy={tip.y} r={12 + Math.sin(f * 0.4) * 2} fill={P.b600} /> : null}
        <text x={board.l + 34} y={board.t + 36} fontFamily={FONT_FAMILY} fontWeight={800} fontSize={28} fill={P.b700}>
          SK하이닉스 2배 ETF (KODEX)
        </text>
        <text x={board.l + 40} y={board.b - 12} fontFamily={FONT_FAMILY} fontWeight={600} fontSize={22} fill={P.b400}>
          5월 상장
        </text>
        <text x={board.r - 40} y={board.b - 12} textAnchor="end" fontFamily={FONT_FAMILY} fontWeight={600} fontSize={22} fill={P.b400}>
          11월 25일
        </text>
      </svg>
      {peakS > 0.01 ? (
        <div style={{ position: "absolute", left: pts[3].x, top: pts[3].y - 50 + bob(f, 94, 3, 50), transform: `translate(-50%,-50%) scale(${peakS})`, background: P.ink, color: P.white, borderRadius: 12, padding: "6px 14px 8px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 28, whiteSpace: "nowrap" }}>
          6월 고점 44,385원
        </div>
      ) : null}
      {endS > 0.01 ? (
        <div style={{ position: "absolute", left: pts[CURVE.length - 1].x - 40, top: pts[CURVE.length - 1].y - 54 + bob(f, 95, 3, 50), transform: `translate(-50%,-50%) scale(${endS})`, background: P.b600, color: P.white, borderRadius: 12, padding: "6px 14px 8px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 28, whiteSpace: "nowrap" }}>
          3,175원 (장중)
        </div>
      ) : null}
      {/* 주인공의 물탱크 */}
      <Tank x={bx + 140} f={f} level={level} w={200} h={230} amount={f >= T.k8 + 20 ? man(value) : undefined} scale={pop(f, T.k8 + 18)} drain={clamp((nVis - 3) > 0 && draw < 1 ? 0.6 : 0)} />
      {cmpS > 0.01 ? (
        <div style={{ position: "absolute", left: bx - 70, top: FLOOR - 150 + bob(f, 96, 3, 60), transform: `translate(-50%,-50%) scale(${cmpS})`, fontFamily: FONT_FAMILY, color: P.ink, textAlign: "left", background: P.white, borderRadius: 14, padding: "8px 14px 10px", whiteSpace: "nowrap" }}>
          <div style={{ fontWeight: 700, fontSize: 22 }}>고점 대비</div>
          <div style={{ fontWeight: 900, fontSize: 26 }}>주가 −64.7%</div>
          <div style={{ fontWeight: 900, fontSize: 26, color: P.b600 }}>2배 ETF −92.8%</div>
        </div>
      ) : null}
      <Mascot
        x={hx}
        y={FLOOR}
        h={260}
        seed={1}
        motion={(fr) => ({ x: hx, y: FLOOR - sumHops(fr, [[T.k8 + 28, 40, 14]]).lift })}
        lift={buyHop.lift}
        squash={buyHop.squash}
        happy={between(f, T.k8 + 30, T.k9) ? 1 : 0}
        look={f < T.k9 ? { x: 0.8, y: -1 } : { x: 1, y: lerp(-1, 0.3, clamp((f - T.k9) / 60)) }}
        wide={fadeWin(f, T.k9 + 30, T.k10, 6)}
        shake={fadeWin(f, T.k9 + 64, T.k10, 4) * 0.5}
        tilt={f > T.k9 + 40 ? -6 : 0}
        emote={f < T.k9 ? "spark" : "sweat"}
        emoteT={f < T.k9 ? f - (T.k8 + 30) : f - (T.k9 + 40)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 4 — 상장 첫날 개인 순매수 1, 2위 시상대
// ─────────────────────────────────────────────────────────────
const Station4: React.FC<{ f: number }> = ({ f }) => {
  const px = X.s4;
  const steps = [
    { x: px - 210, h: 170, rank: "2위", name: "KODEX", amt: "6,673억", at: T.k11 + 6 },
    { x: px, h: 250, rank: "1위", name: "TIGER", amt: "6,908억", at: T.k11 + 18 },
    { x: px + 210, h: 110, rank: "3위", name: "", amt: "", at: T.k11 + 30 },
  ];
  const podS = pop(f, T.k10 + 10, 30, 12, 150);
  const crowd = [px - 420, px - 330, px + 330, px + 420];
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${px}px ${FLOOR}px`, transform: `scale(${podS})` }}>
        {steps.map((s, i) => (
          <Prism key={i} x={s.x} y={FLOOR} w={200} h={s.h} d={70} tone={i === 2 ? TONES.pale : TONES.mid}>
            <Label x={100} y={40} text={s.rank} size={40} color={i === 2 ? P.b400 : P.white} weight={900} />
          </Prism>
        ))}
      </div>
      <div style={{ position: "absolute", left: px, top: 690 + bob(f, 97, 3, 60), transform: `translate(-50%,-50%) scale(${pop(f, T.k10 + 24)})`, background: P.ink, color: P.white, borderRadius: 14, padding: "8px 20px 10px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 32, whiteSpace: "nowrap" }}>
        5월 27일 상장 첫날 · 개인 순매수
      </div>
      {steps.slice(0, 2).map((s, i) => {
        const k = pop(f, s.at, 30, 10, 190);
        return k > 0.01 ? (
          <React.Fragment key={i}>
            {/* 시상대 위 2배 ETF(남보라) 물방울 */}
            <Mascot x={s.x} y={FLOOR - s.h} h={170} seed={70 + i} color="indigo" shadow={false} happy={1} armUp={1} armLUp={1} squash={Math.max(0, 1 - (f - s.at) / 8) * 0.6} opacity={clamp(k)} />
            <div style={{ position: "absolute", left: s.x, top: FLOOR - s.h - 230 + bob(f, 98 + i, 4, 40), transform: `translate(-50%,-50%) scale(${k})`, background: P.white, borderRadius: 12, padding: "6px 14px 8px", fontFamily: FONT_FAMILY, textAlign: "center", whiteSpace: "nowrap", boxShadow: `0 6px 0 ${P.b900}22` }}>
              <div style={{ fontWeight: 900, fontSize: 26, color: P.ink }}>하이닉스 2배</div>
              <div style={{ fontWeight: 700, fontSize: 20, color: P.b600 }}>
                {s.name} · {s.amt}
              </div>
            </div>
          </React.Fragment>
        ) : null;
      })}
      {/* 사려고 몰려드는 개인투자자들(하늘) */}
      {crowd.map((x0, i) => {
        if (f < T.k10 - 2) return null;
        const inT = ramp(f, T.k10 + 6 + i * 6, 30, easeOut);
        const x = lerp(x0 + (i < 2 ? -700 : 700), x0, inT);
        const motion = (fr: number) => ({ x: lerp(x0 + (i < 2 ? -700 : 700), x0, ramp(fr, T.k10 + 6 + i * 6, 30, easeOut)), y: FLOOR - sumHops(fr, [[T.k11 + 24 + i * 4, 40, 14]]).lift });
        const hp = sumHops(f, [[T.k11 + 24 + i * 4, 40, 14]]);
        return (
          <Mascot
            key={i}
            x={x}
            y={FLOOR}
            h={190}
            seed={80 + i}
            color="sky"
            flip={i >= 2}
            motion={motion}
            walk={inT < 1 && inT > 0 ? 1 : 0}
            lift={hp.lift}
            squash={hp.squash}
            happy={f > T.k11 + 20 ? 1 : 0}
            armUp={f > T.k11 + 20 ? 1 : 0}
            look={{ x: i < 2 ? 1 : -1, y: -0.6 }}
            emote={f > T.k11 + 20 ? "heart" : undefined}
            emoteT={f - (T.k11 + 26 + i * 5)}
          />
        );
      })}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 5 — 남은 돈, 기다릴까 뺄까 / 댓글 / 팔로우
// ─────────────────────────────────────────────────────────────
const Station5: React.FC<{ f: number }> = ({ f }) => {
  const x = X.s5;
  const pL = pop(f, T.k12 + 40) * (1 + 0.12 * Math.exp(-(((f - (T.k12 + 70)) / 5) ** 2)));
  const pR = pop(f, T.k13 + 10) * (1 + 0.12 * Math.exp(-(((f - (T.k13 + 40)) / 5) ** 2)));
  const lookPh = f - (T.k12 + 50);
  const look =
    f < T.k12 + 50 ? { x: 0, y: 1 } : f < T.k13 ? { x: -1, y: 0.2 } : f < T.k14 ? { x: 1, y: 0.2 } : { x: 0, y: 0 };
  const cS = pop(f, T.k14 + 4) * (1 - ramp(f, T.k15, 10));
  const typed = "나라면…";
  const nType = Math.floor(clamp((f - (T.k14 + 14)) / 24) * typed.length);
  const fS = pop(f, T.k15 + 8);
  const tapAt = T.k15 + 40;
  const tapped = f >= tapAt;
  const ripple = clamp((f - tapAt) / 16);
  const hp = sumHops(f, [[tapAt + 4, 70, 18]]);
  return (
    <>
      <Tank x={x + 230} f={f} level={0.1} w={170} h={200} amount="100만 원" scale={pop(f, T.k12 + 20)} />
      <Pill x={x - 250} y={1010 + bob(f, 100, 5, 54)} text="기다린다" w={250} h={92} bg={P.white} fg={P.b700} border={P.b600} scale={pL} rot={-4 + sway(f, 101, 2, 50)} size={40} />
      <Pill x={x + 250} y={870 + bob(f, 102, 5, 58)} text="지금 뺀다" w={260} h={92} bg={P.b600} fg={P.white} scale={pR} rot={4 + sway(f, 103, 2, 50)} size={40} />
      {cS > 0.01 ? (
        <div style={{ position: "absolute", left: x, top: 740 + bob(f, 104, 4, 60), transform: `translate(-50%,-50%) scale(${cS})`, display: "flex", alignItems: "center", gap: 18, background: P.white, borderRadius: 28, padding: "18px 30px 18px 20px", boxShadow: `0 8px 0 ${P.b900}22`, fontFamily: FONT_FAMILY, whiteSpace: "nowrap" }}>
          <svg width={62} height={62}>
            <path d="M31,8 C47,8 56,17 56,29 C56,41 47,50 31,50 C27,50 23,49 20,48 L10,55 L13,44 C8,40 6,35 6,29 C6,17 15,8 31,8 Z" fill={P.b600} />
            {[20, 31, 42].map((cx, i) => (
              <circle key={i} cx={cx} cy={29} r={4} fill={P.white} opacity={0.5 + 0.5 * Math.sin(f * 0.3 + i)} />
            ))}
          </svg>
          <span style={{ fontWeight: 900, fontSize: 46, color: P.ink, letterSpacing: "-0.03em", minWidth: 190 }}>
            {typed.slice(0, nType)}
            <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0, color: P.b600 }}>|</span>
          </span>
        </div>
      ) : null}
      {fS > 0.01 ? (
        <div style={{ position: "absolute", left: x, top: 740 + bob(f, 105, 4, 60), transform: `translate(-50%,-50%) scale(${fS * (tapped && f - tapAt < 6 ? 0.92 : 1)})` }}>
          <div style={{ background: tapped ? P.white : P.b600, color: tapped ? P.b700 : P.white, border: `5px solid ${P.b600}`, borderRadius: 60, padding: "16px 48px 18px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 54, letterSpacing: "-0.03em", whiteSpace: "nowrap" }}>
            {tapped ? "팔로잉 ✓" : "+ 팔로우"}
          </div>
          {f >= tapAt && ripple < 1 ? (
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 200, height: 200, marginLeft: -100, marginTop: -100, borderRadius: "50%", border: `6px solid ${P.b400}`, transform: `scale(${0.3 + ripple * 1.6})`, opacity: 1 - ripple }} />
          ) : null}
          {between(f, tapAt - 16, tapAt + 14) ? (
            <div style={{ position: "absolute", left: "62%", top: lerp(160, 40, ramp(f, tapAt - 16, 14, easeOut)), width: 54, height: 54, borderRadius: "50%", background: P.ink, opacity: 0.85 * fadeWin(f, tapAt - 16, tapAt + 14, 4) }} />
          ) : null}
        </div>
      ) : null}
      <Mascot
        x={x - 20}
        y={FLOOR}
        h={320}
        seed={1}
        motion={(fr) => ({ x: x - 20, y: FLOOR - sumHops(fr, [[tapAt + 4, 70, 18]]).lift })}
        look={look}
        lift={hp.lift}
        squash={hp.squash}
        tilt={between(f, T.k12 + 50, T.k14) ? Math.sin(lookPh * 0.08) * 6 : 0}
        wave={f >= T.k15 + 16 ? 1 : 0}
        happy={f >= tapAt + 2 ? 1 : 0}
        emote={f < T.k14 ? "?" : f >= tapAt ? "heart" : undefined}
        emoteT={f < T.k14 ? f - (T.k12 + 56) : f - (tapAt + 4)}
      />
    </>
  );
};

const Notes: React.FC<{ f: number }> = ({ f }) => {
  const style: React.CSSProperties = { position: "absolute", left: 60, top: FLOOR + 40, fontFamily: FONT_FAMILY, fontWeight: 500, fontSize: 22, color: P.b300, whiteSpace: "nowrap" };
  return (
    <>
      <div style={{ ...style, opacity: fadeWin(f, T.k8 + 6, T.k10, 10) * 0.9 }}>KODEX SK하이닉스단일종목레버리지 · 11/25 가격은 장중 기준 · 언론 보도 종합</div>
      <div style={{ ...style, opacity: fadeWin(f, T.k10 + 6, T.k12, 10) * 0.9 }}>2026년 5월 27일 상장 첫날 코스피 개인 순매수 집계 (헤럴드경제 보도)</div>
      <div style={{ ...style, opacity: fadeWin(f, T.k12 + 6, LV_DURATION + 20, 10) * 0.9 }}>특정 상품의 투자 권유가 아닙니다</div>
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
  const base = vo ? 0.2 : 0.36;
  return (
    <>
      {bgm ? <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 4, LV_DURATION - 36, LV_DURATION - 1], [0, base, base, 0], cl)} /> : null}
      {vo ? <Audio src={staticFile(vo)} /> : null}
      <Sfx at={30} src="sfx/bass-drop.wav" v={0.4} />
      <Sfx at={78} src="sfx/riser.wav" v={0.3} />
      <Sfx at={92} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.k2 + 6} src="premium/air.wav" v={0.4} />
      <Sfx at={T.k2 + 30} src="sfx/sparkle.wav" v={0.3} />
      {/* 물탱크 */}
      <Sfx at={T.k3} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.k3 + 30} src="sfx/whoosh-low.wav" v={0.5} />
      <Sfx at={T.k3 + 60} src="sfx/impact.wav" v={0.35} />
      <Sfx at={T.k3 + 62} src="sfx/ding.wav" v={0.3} />
      <Sfx at={T.k4 + 2} src="sfx/glitch.wav" v={0.35} />
      <Sfx at={T.k4 + 30} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.k4 + 40} src="sfx/whoosh-low.wav" v={0.45} />
      <Sfx at={T.k5 + 16} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.k5 + 26} src="premium/shimmer.wav" v={0.35} />
      <Sfx at={T.k5 + 84} src="trust/thud.wav" v={0.45} />
      {/* 두 배로 따라 하기 */}
      <Sfx at={T.k6} src="premium/swoosh.wav" v={0.45} />
      {DAYS.map((m, i) => (
        <Sfx key={`d${i}`} at={T.k6 + 22 + i * DAY_LEN} src={m > 0 ? "trust/tok.wav" : "trust/thud.wav"} v={m > 0 ? 0.5 : 0.35} />
      ))}
      <Sfx at={T.k7 + 4} src="sfx/pop.wav" v={0.4} />
      {/* 차트 */}
      <Sfx at={T.k8} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.k8 + 26} src="sfx/ding.wav" v={0.35} />
      <Sfx at={T.k9 + 4} src="sfx/riser.wav" v={0.25} />
      <Sfx at={T.k9 + 40} src="sfx/whoosh-low.wav" v={0.4} />
      <Sfx at={T.k9 + 64} src="sfx/impact.wav" v={0.45} />
      {/* 시상대 */}
      <Sfx at={T.k10} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.k10 + 10} src="trust/thud.wav" v={0.4} />
      <Sfx at={T.k11 + 6} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.k11 + 18} src="sfx/pop.wav" v={0.45} />
      <Sfx at={T.k11 + 22} src="premium/shimmer.wav" v={0.35} />
      {/* 마무리 */}
      <Sfx at={T.k12} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.k12 + 40} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.k13 + 10} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.k14 + 4} src="trust/notify.wav" v={0.45} />
      {[0, 1, 2, 3].map((i) => (
        <Sfx key={`ty${i}`} at={T.k14 + 14 + i * 6} src="trust/keys.wav" v={0.1} />
      ))}
      <Sfx at={T.k15 + 8} src="sfx/pop.wav" v={0.45} />
      <Sfx at={T.k15 + 40} src="sfx/click.wav" v={0.6} />
      <Sfx at={T.k15 + 42} src="premium/shimmer.wav" v={0.45} />
      <Sfx at={T.k15 + 44} src="sfx/sparkle.wav" v={0.35} />
    </>
  );
};

export const LeverageReel: React.FC<{ vo?: string; bgm?: string }> = ({ vo, bgm = "trust/bgm_leverage.mp3" }) => {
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
          <filter id="mblur3" x="-10%" y="0%" width="120%" height="100%">
            <feGaussianBlur stdDeviation={`${blurX} 0`} />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: blurX > 0.5 ? "url(#mblur3)" : undefined }}>
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(540px, ${FLOOR}px) scale(${z}) translate(${-cx}px, ${-FLOOR}px)` }}>
          {vis(-200, 1300) ? <Station0 f={f} /> : null}
          {vis(1300, 2600) ? <Station1 f={f} /> : null}
          {vis(2800, 3800) ? <Station2 f={f} /> : null}
          {vis(4200, 5200) ? <Station3 f={f} /> : null}
          {vis(5600, 6600) ? <Station4 f={f} /> : null}
          {vis(7000, 8000) ? <Station5 f={f} /> : null}
        </div>
      </AbsoluteFill>
      <Notes f={f} />
      {LV_BEATS.map((b) => (
        <Kinetic key={b.id} beat={b} start={STARTS[b.id]} speak={b.speak ?? 0.72} />
      ))}
      <PaperGrain />
      <Sounds vo={vo} bgm={bgm} />
    </AbsoluteFill>
  );
};

