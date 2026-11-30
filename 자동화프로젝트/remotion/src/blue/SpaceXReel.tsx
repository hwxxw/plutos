import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Beat, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { CoinG, Label, Prism, TONES } from "./shapes";
import { FLOOR, P, bob, clamp, easeOut, lerp, pop, ramp, sway } from "./theme";

// ─────────────────────────────────────────────────────────────
// 스페이스X 편 — "매출은 161% 늘었는데 왜 내 주식은 공모가 아래일까?"
// 해설은 3인칭, 등장인물은 모두 플루(말없이 반응만).
// 파랑 = 주주인 '나', 하늘 = 먼저 산 사람들·인터넷 이용자·주주들
// 녹음: public/vo/spacex_vo.wav (문장 시작·끝 시각 = VO 표, 초)
// ─────────────────────────────────────────────────────────────
type Raw = { id: string; at: number; end: number; lines: Beat["lines"] };
const RAW: Raw[] = [
  { id: "x1", at: 0.52, end: 4.04, lines: [{ t: "여러분,", k: "l" }, { t: "스페이스X 주식을", k: "h" }, { t: "한 주 샀다고 상상해 보세요.", k: "l" }] },
  { id: "x2", at: 4.88, end: 6.6, lines: [{ t: "로켓은", k: "l" }, { t: "*성공적으로* 날아갔고,", k: "h" }] },
  { id: "x3", at: 6.93, end: 12.28, lines: [{ t: "회사가 발표한 3분기 매출은", k: "l" }, { t: "작년 같은 기간보다", k: "l" }, { t: "*161%나* 늘었어요.", k: "h" }] },
  { id: "x4", at: 13.0, end: 15.39, lines: [{ t: "이 정도면", k: "l" }, { t: "내 계좌도 꽤", k: "h" }, { t: "올랐겠다 싶으시죠?", k: "l" }] },
  { id: "x5", at: 16.01, end: 17.45, lines: [{ t: "얼마쯤", k: "l" }, { t: "*벌었을* 것 같으세요?", k: "h" }] },
  { id: "x6", at: 18.35, end: 22.26, lines: [{ t: "그런데 6월에", k: "l" }, { t: "공모가 *135달러에*", k: "h" }, { t: "한 주를 샀다면,", k: "l" }] },
  { id: "x7", at: 22.83, end: 25.6, lines: [{ t: "11월 마지막 주에도", k: "l" }, { t: "계좌에는 *마이너스가*", k: "h" }, { t: "찍혀 있었어요.", k: "l" }] },
  { id: "x8", at: 26.6, end: 28.97, lines: [{ t: "회사는 작년보다", k: "l" }, { t: "두 배 넘게 팔았는데,", k: "h" }] },
  { id: "x9", at: 29.6, end: 32.82, lines: [{ t: "내 주식은 왜", k: "l" }, { t: "*산 가격보다* 쌌을까요?", k: "h" }] },
  { id: "x10", at: 33.96, end: 37.6, lines: [{ t: "여러분, 시험에서", k: "l" }, { t: "*95점을* 받으면", k: "h" }, { t: "어떤 기분이세요?", k: "l" }] },
  { id: "x11", at: 38.43, end: 42.4, lines: [{ t: "지난번에 70점을 받았다면", k: "l" }, { t: "제일 먼저 몇 점이나", k: "l" }, { t: "*올랐는지* 계산해 보겠죠.", k: "h" }] },
  { id: "x12", at: 43.51, end: 46.18, lines: [{ t: "그런데 가채점했을 때", k: "l" }, { t: "분명히 *100점*이었다면요?", k: "h" }] },
  { id: "x13", at: 46.78, end: 52.22, lines: [{ t: "똑같은 95점인데, 이번엔", k: "l" }, { t: "시험지를 뒤집어 가며", k: "l" }, { t: "어디서 *5점이* 깎였는지부터", k: "h" }, { t: "찾게 돼요.", k: "l" }] },
  { id: "x14", at: 53.31, end: 55.01, lines: [{ t: "주식에도", k: "l" }, { t: "이런 *기대가* 들어가요.", k: "h" }] },
  { id: "x15", at: 55.62, end: 59.97, lines: [{ t: "내가 오늘 135달러를 낸 건,", k: "l" }, { t: "앞으로 회사가 *더 벌 거라고*", k: "h" }, { t: "생각해서잖아요.", k: "l" }] },
  { id: "x16", at: 60.82, end: 64.95, lines: [{ t: "그런데 다른 사람들도", k: "l" }, { t: "*몇 달 전부터*", k: "h" }, { t: "똑같이 생각하고 샀다면요?", k: "l" }] },
  { id: "x17", at: 65.81, end: 70.9, lines: [{ t: "우리가 실적 발표를 보고", k: "l" }, { t: "놀란 만큼의 성장을,", k: "l" }, { t: "그 사람들은 *이미 예상하고*", k: "h" }, { t: "돈을 냈을 수 있어요.", k: "l" }] },
  { id: "x18", at: 71.84, end: 75.43, lines: [{ t: "스페이스X를 볼 때도 여기서", k: "l" }, { t: "질문이 *하나 더* 생겨요.", k: "h" }] },
  { id: "x19", at: 76.28, end: 80.6, lines: [{ t: "로켓으로 위성을 더 올리면,", k: "l" }, { t: "그 위성으로 인터넷을", k: "l" }, { t: "쓸 수 있는 사람이 *늘어요.*", k: "h" }] },
  { id: "x20", at: 81.35, end: 83.62, lines: [{ t: "그중 몇 명이 실제로", k: "l" }, { t: "*매달 요금을* 낼까요?", k: "h" }] },
  { id: "x21", at: 84.49, end: 88.66, lines: [{ t: "그리고 위성을 만들고 쏘는 데", k: "l" }, { t: "든 비용을 빼면", k: "l" }, { t: "회사에는 *얼마가* 남을까요?", k: "h" }] },
  { id: "x22", at: 89.38, end: 93.86, lines: [{ t: "로켓 발사 생중계가 끝난 뒤에도", k: "l" }, { t: "주주들이 지켜볼 이야기는", k: "h" }, { t: "계속되는 거죠.", k: "l" }] },
  { id: "x23", at: 94.79, end: 99.57, lines: [{ t: "여러분이 스페이스X 주주라면", k: "l" }, { t: "다음 실적 발표에서", k: "l" }, { t: "어느 숫자를 *먼저* 찾아보실래요?", k: "h" }] },
  { id: "x24", at: 100.29, end: 104.0, lines: [{ t: "로켓을 몇 번 쐈는지,", k: "l" }, { t: "아니면 *스타링크에 돈을 내는*", k: "h" }, { t: "사람이 얼마나 늘었는지.", k: "l" }] },
  { id: "x25", at: 104.86, end: 106.75, lines: [{ t: "여러분의 선택을", k: "h" }, { t: "댓글로 남겨주세요.", k: "l" }] },
  { id: "x26", at: 107.48, end: 110.58, lines: [{ t: "다음 경제 이야기도", k: "l" }, { t: "*플루들과* 함께 보려면", k: "h" }, { t: "팔로우해 주세요.", k: "l" }] },
];
const END_SEC = 112.8;
const startF = (i: number) => (i === 0 ? 0 : Math.round(RAW[i].at * 30) - 4);
export const SX_BEATS: Beat[] = RAW.map((r, i) => {
  const s = startF(i);
  const e = i + 1 < RAW.length ? startF(i + 1) : Math.round(END_SEC * 30);
  const dur = e - s;
  return { id: r.id, dur, lines: r.lines, speak: clamp((r.end * 30 - s) / dur, 0.35, 0.95) };
});
const STARTS: Record<string, number> = {};
{
  let acc = 0;
  for (const b of SX_BEATS) {
    STARTS[b.id] = acc;
    acc += b.dur;
  }
}
export const SX_DURATION = SX_BEATS.reduce((a, b) => a + b.dur, 0);
const T = STARTS as Record<`x${number}`, number>;

// 확인한 수치
const DATA = { ipo: 135, nov24: 125.81, revPrev: 5.6, revNow: 14.6 };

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

// ── 카메라 [프레임, x, 확대] ──
const X = { a: 540, b: 2000, c: 3500, d: 5000, e: 6600, live: 8000, f: 9400 };
const CAM: [number, number, number][] = [
  [0, X.a, 1.08],
  [T.x2, X.a, 1.0],
  [T.x6, X.a, 1.0],
  [T.x6 + 26, X.b, 1],
  [T.x10, X.b, 1],
  [T.x10 + 26, X.c, 1],
  [T.x14, X.c, 1],
  [T.x14 + 26, X.d, 1],
  [T.x16, X.d, 1],
  [T.x16 + 24, X.d + 440, 1],
  [T.x17, X.d + 440, 1],
  [T.x17 + 24, X.d + 160, 0.9],
  [T.x18, X.d + 160, 0.9],
  [T.x18 + 28, X.e, 1],
  [T.x21, X.e, 1],
  [T.x21 + 24, X.e + 470, 1],
  [T.x22, X.e + 470, 1],
  [T.x22 + 26, X.live, 1],
  [T.x23, X.live, 1],
  [T.x23 + 28, X.f, 1],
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
const Rocket: React.FC<{ x: number; y: number; s?: number; f: number; flame: number; rot?: number }> = ({ x, y, s = 1, f, flame, rot = 0 }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <g transform={`rotate(${rot}) scale(${s})`}>
      {flame > 0.01 ? (
        <g opacity={flame}>
          <path d={`M-30,150 Q0,${250 + Math.sin(f * 1.3) * 24} 30,150 Z`} fill={P.b300} />
          <path d={`M-16,150 Q0,${205 + Math.sin(f * 1.9) * 14} 16,150 Z`} fill={P.white} />
        </g>
      ) : null}
      <path d="M-46,140 L-86,170 L-80,92 L-46,64 Z" fill={P.b700} />
      <path d="M46,140 L86,170 L80,92 L46,64 Z" fill={P.b700} />
      <path d="M-46,150 L-46,-60 Q-46,-160 0,-210 Q46,-160 46,-60 L46,150 Z" fill={P.white} stroke={P.b200} strokeWidth={4} />
      <path d="M-46,-60 Q-46,-160 0,-210 Q46,-160 46,-60 Q0,-80 -46,-60 Z" fill={P.b600} />
      <rect x={-46} y={96} width={92} height={22} fill={P.b600} />
      <rect x={-34} y={150} width={68} height={16} rx={4} fill={P.b800} />
      {/* 창문 속 작은 플루 */}
      <circle cx={0} cy={0} r={30} fill={P.b100} stroke={P.b700} strokeWidth={8} />
      <path d="M0,-20 C6,-12 14,-4 14,5 C14,14 8,19 0,19 C-8,19 -14,14 -14,5 C-14,-4 -6,-12 0,-20 Z" fill={P.b600} />
      <circle cx={-5} cy={3} r={3.6} fill={P.cream} />
      <circle cx={5} cy={2} r={3.6} fill={P.cream} />
      <text x={0} y={70} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={22} fill={P.b700} letterSpacing="0.05em">
        SPCX
      </text>
    </g>
  </svg>
);

const Smoke: React.FC<{ x: number; f: number; start: number; n?: number; spread?: number }> = ({ x, f, start, n = 9, spread = 1 }) => {
  if (f < start) return null;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const t = (f - start - i * 2) / 70;
        if (t < 0 || t > 1) return null;
        const side = i % 2 ? 1 : -1;
        const r = 30 + 60 * t + (i % 3) * 10;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + side * (20 + i * 22) * t * spread - r,
              top: FLOOR - 20 - r * 0.8 - t * 30,
              width: r * 2,
              height: r * 1.6,
              borderRadius: "50%",
              background: i % 3 ? P.white : P.b100,
              opacity: (1 - t) * 0.95,
            }}
          />
        );
      })}
    </>
  );
};

const Satellite: React.FC<{ x: number; y: number; s?: number; f: number; seed: number }> = ({ x, y, s = 1, f, seed }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: y + bob(f, seed, 6, 70), overflow: "visible" }}>
    <g transform={`rotate(${sway(f, seed, 8, 90)}) scale(${s})`}>
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <rect x={sd > 0 ? 26 : -86} y={-16} width={60} height={32} rx={3} fill={P.b700} />
          {[0, 1, 2].map((k) => (
            <line key={k} x1={(sd > 0 ? 26 : -86) + 15 + k * 15} y1={-16} x2={(sd > 0 ? 26 : -86) + 15 + k * 15} y2={16} stroke={P.b400} strokeWidth={2} />
          ))}
        </g>
      ))}
      <rect x={-22} y={-22} width={44} height={44} rx={8} fill={P.white} stroke={P.b300} strokeWidth={4} />
      <circle cx={0} cy={0} r={9} fill={Math.floor(f / 8 + seed) % 2 ? P.b600 : P.b300} />
    </g>
  </svg>
);

const House: React.FC<{ x: number; f: number; lit: number; seed: number }> = ({ x, f, lit, seed }) => (
  <>
    <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
      <path d={`M${x - 66},${FLOOR - 98} L${x},${FLOOR - 150} L${x + 66},${FLOOR - 98} Z`} fill={P.b800} />
    </svg>
    <Prism x={x} y={FLOOR} w={110} h={100} d={34} tone={TONES.light}>
      <rect x={18} y={22} width={34} height={30} rx={4} fill={lit > 0.5 ? P.white : P.b500} />
      <rect x={62} y={46} width={30} height={54} rx={4} fill={P.b800} />
    </Prism>
    {lit > 0.01 ? (
      <svg width={1} height={1} style={{ position: "absolute", left: x, top: FLOOR - 186 + bob(f, seed, 3, 40), overflow: "visible" }}>
        <g transform={`scale(${lit})`}>
          {[0, 1, 2].map((r) => (
            <path key={r} d={`M${-10 - r * 11},${-r * 9} A${14 + r * 15},${14 + r * 15} 0 0 1 ${10 + r * 11},${-r * 9}`} fill="none" stroke={P.b600} strokeWidth={6} strokeLinecap="round" opacity={(Math.floor(f / 6) + r) % 3 === 0 ? 1 : 0.45} />
          ))}
          <circle cx={0} cy={6} r={6} fill={P.b600} />
        </g>
      </svg>
    ) : null}
  </>
);

const Paper: React.FC<{ x: number; y: number; w: number; h: number; score: string; f: number; s?: number; rot?: number; flip?: number; dim?: boolean }> = ({ x, y, w, h, score, f, s = 1, rot = 0, flip = 1, dim }) => {
  const front = flip >= 0;
  return (
    <div style={{ position: "absolute", left: x, top: y + bob(f, x, 4, 70), transform: `translate(-50%,-50%) rotate(${rot + sway(f, x, 1.5, 80)}deg) scale(${s * Math.max(0.02, Math.abs(flip))}, ${s})`, width: w, height: h, background: P.white, borderRadius: 16, boxShadow: `0 10px 0 ${P.b900}22`, opacity: dim ? 0.7 : 1, overflow: "hidden" }}>
      {front ? (
        <>
          <div style={{ position: "absolute", left: 28, top: 26, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: w * 0.075, color: P.ink }}>수학 영역</div>
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: 28, top: h * 0.26 + i * h * 0.095, width: w * 0.6, height: 10, borderRadius: 5, background: P.b100 }} />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <svg key={i} width={30} height={30} style={{ position: "absolute", left: w * 0.72, top: h * 0.24 + i * h * 0.095 }}>
              {score !== "95" || i !== 3 ? <path d="M5,16 L12,23 L25,7" stroke={P.b600} strokeWidth={5} fill="none" strokeLinecap="round" /> : <path d="M6,6 L24,24 M24,6 L6,24" stroke={P.b900} strokeWidth={5} strokeLinecap="round" />}
            </svg>
          ))}
          <div style={{ position: "absolute", right: 18, top: 14, width: w * 0.36, height: w * 0.36, borderRadius: "50%", border: `8px solid ${P.b600}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: w * 0.15, color: P.b600, transform: "rotate(-10deg)" }}>{score}</div>
        </>
      ) : (
        <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(0deg, ${P.white} 0px, ${P.white} 26px, ${P.b100} 26px, ${P.b100} 30px)` }} />
      )}
    </div>
  );
};

const Magnifier: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <g transform={`rotate(${-20 + sway(f, 3, 8, 30)}) scale(${s})`}>
      <circle r={48} fill={P.b100} opacity={0.5} stroke={P.ink} strokeWidth={12} />
      <rect x={36} y={30} width={22} height={74} rx={10} fill={P.ink} transform="rotate(-40 36 30)" />
      <path d="M-26,-18 A30,30 0 0 1 -6,-32" stroke={P.white} strokeWidth={8} fill="none" strokeLinecap="round" />
    </g>
  </svg>
);

const Tag: React.FC<{ x: number; y: number; text: string; s?: number; f: number; dark?: boolean; rot?: number; size?: number }> = ({ x, y, text, s = 1, f, dark, rot = 0, size = 38 }) =>
  s > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y + bob(f, x + y, 4, 50), transform: `translate(-50%,-50%) rotate(${rot + sway(f, x, 2, 60)}deg) scale(${s})`, background: dark ? P.ink : P.white, color: dark ? P.white : P.ink, border: dark ? undefined : `5px solid ${P.ink}`, borderRadius: 18, padding: "8px 20px 10px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: size, whiteSpace: "nowrap", letterSpacing: "-0.03em" }}>
      {text}
    </div>
  ) : null;

const Coin: React.FC<{ x: number; y: number; r?: number; rot?: number; s?: number }> = ({ x, y, r = 24, rot = 0, s = 1 }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <g transform={`rotate(${rot}) scale(${s})`}>
      <CoinG r={r} sym="$" tone="usd" />
    </g>
  </svg>
);

// ─────────────────────────────────────────────────────────────
// 장면 A — 한 주, 발사, 매출 161%, 기대
// ─────────────────────────────────────────────────────────────
const StationA: React.FC<{ f: number }> = ({ f }) => {
  const hx = 300;
  const launch = T.x2 + 4;
  const rt = Math.max(0, f - launch);
  const ry = FLOOR - 190 - Math.pow(rt, 2) * 0.55;
  const shake = f >= launch - 14 && f < launch + 8 ? Math.sin(f * 2.6) * 4 : 0;
  const barsS = pop(f, T.x3 + 20, 30, 12, 150);
  const prevH = 150;
  const nowH = (prevH * DATA.revNow) / DATA.revPrev;
  const grow = ramp(f, T.x3 + 30, 30, easeOut);
  const pct = pop(f, T.x3 + 66, 30, 8, 230);
  const ticketS = pop(f, 20) * (1 - ramp(f, T.x3 + 10, 8));
  const hp = sumHops(f, [[launch + 6, 50, 16], [T.x3 + 70, 40, 14]]);
  const look = f < T.x2 ? { x: 0.2, y: -0.6 } : f < T.x3 + 10 ? { x: 0.7, y: -1 } : f < T.x4 ? { x: 1, y: -0.4 } : f < T.x5 ? { x: 0.3, y: -1 } : { x: -0.2, y: -0.8 };
  const think = (
    <g>
      <polyline points="-120,40 -70,20 -30,26 10,-6 50,-2 100,-44" fill="none" stroke={P.b600} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="400" strokeDashoffset={400 * (1 - ramp(f, T.x4 + 14, 30))} />
      <path d="M100,-44 l-26,4 l14,22 z" fill={P.b600} opacity={ramp(f, T.x4 + 40, 6)} />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${-90 + i * 70} ${60 + Math.sin((f + i * 10) * 0.2) * 5}) scale(${pop(f, T.x4 + 24 + i * 6) * 0.8})`}>
          <CoinG r={20} sym="$" tone="usd" />
        </g>
      ))}
    </g>
  );
  return (
    <>
      {/* 발사대 */}
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        <rect x={870} y={FLOOR - 520} width={22} height={520} fill={P.b800} />
        {Array.from({ length: 7 }).map((_, i) => (
          <line key={i} x1={870} y1={FLOOR - 40 - i * 70} x2={892} y2={FLOOR - 75 - i * 70} stroke={P.b500} strokeWidth={5} />
        ))}
        <rect x={812} y={FLOOR - 330 + (f > launch ? -ramp(f, launch, 10) * 0 : 0)} width={60} height={12} fill={P.b800} transform={`rotate(${f > launch ? -ramp(f, launch, 12) * 30 : 0} 870 ${FLOOR - 324})`} />
        <rect x={640} y={FLOOR - 24} width={240} height={24} rx={6} fill={P.b900} />
      </svg>
      {f < launch + 70 ? <Rocket x={760 + shake} y={ry} f={f} flame={f >= launch - 10 ? 1 : 0.0} s={1} /> : null}
      <Smoke x={760} f={f} start={launch - 10} n={12} />
      {/* 매출 막대 */}
      {barsS > 0.01 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `760px ${FLOOR}px`, transform: `scale(${barsS})` }}>
          <Prism x={660} y={FLOOR} w={120} h={prevH} d={40} tone={TONES.pale} />
          <Prism x={840} y={FLOOR} w={120} h={Math.max(prevH, lerp(prevH, nowH, grow))} d={40} tone={TONES.mid} />
          <div style={{ position: "absolute", left: 660, top: FLOOR - prevH - 70, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 32, color: P.ink, whiteSpace: "nowrap" }}>56억$</div>
          <div style={{ position: "absolute", left: 840, top: FLOOR - lerp(prevH, nowH, grow) - 74, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 36, color: P.b600, whiteSpace: "nowrap" }}>146억$</div>
          <div style={{ position: "absolute", left: 660, top: FLOOR + 14, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 24, color: P.b200, whiteSpace: "nowrap" }}>작년 3분기</div>
          <div style={{ position: "absolute", left: 840, top: FLOOR + 14, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 24, color: P.b200, whiteSpace: "nowrap" }}>올해 3분기</div>
        </div>
      ) : null}
      <Tag x={720} y={FLOOR - 640} text="+161%" s={pct * (1 - ramp(f, T.x6 + 4, 8))} f={f} dark rot={-6} size={54} />
      {/* 주식 한 주 */}
      {ticketS > 0.01 ? (
        <div style={{ position: "absolute", left: hx + 40, top: FLOOR - 470 + bob(f, 2, 5, 50), transform: `translate(-50%,-50%) rotate(${-8 + sway(f, 3, 3, 60)}deg) scale(${ticketS})`, background: P.white, border: `5px dashed ${P.b600}`, borderRadius: 16, padding: "10px 22px 12px", fontFamily: FONT_FAMILY, textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontWeight: 900, fontSize: 40, color: P.b600, letterSpacing: "0.04em" }}>SPCX</div>
          <div style={{ fontWeight: 800, fontSize: 26, color: P.ink }}>주식 1주</div>
        </div>
      ) : null}
      <Mascot
        x={hx}
        y={FLOOR}
        h={290}
        seed={1}
        motion={(fr) => ({ x: hx, y: FLOOR - sumHops(fr, [[launch + 6, 50, 16], [T.x3 + 70, 40, 14]]).lift })}
        lift={hp.lift}
        squash={hp.squash}
        look={look}
        armUp={Math.max(fadeWin(f, 20, T.x2, 6), fadeWin(f, launch + 4, T.x3 + 10, 6))}
        armLUp={fadeWin(f, launch + 4, T.x3 + 10, 6)}
        wide={fadeWin(f, launch - 6, launch + 30, 4)}
        happy={Math.max(fadeWin(f, launch + 30, T.x3 + 20, 3), fadeWin(f, T.x4 + 10, T.x5, 3))}
        tilt={between(f, T.x5, T.x6) ? 8 : 0}
        emote={f < T.x3 ? "spark" : f < T.x5 ? "!" : "?"}
        emoteT={f < T.x3 ? f - (launch + 8) : f < T.x5 ? f - (T.x3 + 68) : f - (T.x5 + 6)}
        think={think}
        thinkT={f - (T.x4 + 8)}
        thinkOut={ramp(f, T.x5 + 30, 8)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 B — 계좌 앱: 공모가 135달러 아래
// ─────────────────────────────────────────────────────────────
const PRICES = [135, 161, 172, 188, 176, 150, 133, 146, 170, 196, 208, 192, 178, 166, 158, 149, 141, 134.7, 143, 137, 129, 125.81];
const StationB: React.FC<{ f: number }> = ({ f }) => {
  const hx = 1720;
  const px = 2150;
  const top = FLOOR - 30 - 700;
  const ch = { l: px - 190, r: px + 190, t: top + 170, b: top + 470 };
  const yOf = (v: number) => lerp(ch.b, ch.t, (v - 115) / (215 - 115));
  const draw = ramp(f, T.x6 + 30, 40) * 0.5 + ramp(f, T.x7, 40, Easing.bezier(0.4, 0, 0.3, 1)) * 0.5;
  const n = draw * (PRICES.length - 1);
  const pts: [number, number][] = [];
  for (let i = 0; i < PRICES.length; i++) {
    const x = lerp(ch.l, ch.r, i / (PRICES.length - 1));
    if (i <= n) pts.push([x, yOf(PRICES[i])]);
    else {
      const k = n - (i - 1);
      if (k > 0) pts.push([lerp(pts[pts.length - 1][0], x, k), lerp(yOf(PRICES[i - 1]), yOf(PRICES[i]), k)]);
      break;
    }
  }
  const tip = pts[pts.length - 1];
  const phoneS = pop(f, T.x6 + 18, 30, 12, 150);
  const minusS = pop(f, T.x7 + 34, 30, 9, 220);
  const ipoS = pop(f, T.x6 + 40);
  const cmpA = pop(f, T.x8 + 10);
  const cmpB = pop(f, T.x8 + 30);
  const hp = sumHops(f, [[T.x7 + 34, 50, 16]]);
  const look = f < T.x7 ? { x: 1, y: -0.2 } : f < T.x8 ? { x: 1, y: 0.3 } : f < T.x9 ? { x: Math.sin((f - T.x8) * 0.12) > 0 ? -0.6 : 0.6, y: -1 } : { x: 0, y: -0.4 };
  return (
    <>
      {phoneS > 0.01 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${px}px ${FLOOR}px`, transform: `scale(${phoneS}) rotate(${sway(f, 9, 0.8, 90)}deg)` }}>
          <div style={{ position: "absolute", left: px - 240, top, width: 480, height: 700, borderRadius: 56, background: P.ink, boxShadow: `0 14px 0 ${P.b900}33` }} />
          <div style={{ position: "absolute", left: px - 222, top: top + 18, width: 444, height: 664, borderRadius: 42, background: P.white, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 150, top: 12, width: 144, height: 26, borderRadius: 13, background: P.ink }} />
            <div style={{ position: "absolute", left: 30, top: 58, fontFamily: FONT_FAMILY }}>
              <div style={{ fontWeight: 900, fontSize: 40, color: P.ink }}>SPCX</div>
              <div style={{ fontWeight: 600, fontSize: 22, color: P.b400 }}>스페이스X · 나스닥</div>
            </div>
          </div>
          <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
            {[0.25, 0.5, 0.75].map((k) => (
              <line key={k} x1={ch.l} y1={lerp(ch.b, ch.t, k)} x2={ch.r} y2={lerp(ch.b, ch.t, k)} stroke={P.b100} strokeWidth={3} />
            ))}
            {ipoS > 0.01 ? <line x1={ch.l - 10} y1={yOf(DATA.ipo)} x2={ch.r + 10} y2={yOf(DATA.ipo)} stroke={P.ink} strokeWidth={4} strokeDasharray="12 9" opacity={ipoS} /> : null}
            {pts.length > 1 ? <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={P.b600} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" /> : null}
            {tip ? <circle cx={tip[0]} cy={tip[1]} r={11 + Math.sin(f * 0.4) * 2} fill={P.b600} /> : null}
          </svg>
          {ipoS > 0.01 ? (
            <div style={{ position: "absolute", left: ch.l, top: yOf(DATA.ipo) - 40, fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 22, color: P.ink, opacity: ipoS, whiteSpace: "nowrap" }}>
              공모가 135달러
            </div>
          ) : null}
          <div style={{ position: "absolute", left: ch.l, top: ch.b + 12, fontFamily: FONT_FAMILY, fontWeight: 600, fontSize: 20, color: P.b400 }}>6월 12일 상장</div>
          <div style={{ position: "absolute", left: ch.r - 120, top: ch.b + 12, width: 120, textAlign: "right", fontFamily: FONT_FAMILY, fontWeight: 600, fontSize: 20, color: P.b400 }}>11월 24일</div>
          {/* 내 계좌 */}
          <div style={{ position: "absolute", left: px - 196, top: top + 540, width: 392, height: 126, borderRadius: 24, background: P.b100, fontFamily: FONT_FAMILY, padding: "14px 22px", boxSizing: "border-box" }}>
            <div style={{ fontWeight: 700, fontSize: 22, color: P.b700 }}>내 계좌 · SPCX 1주</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 4, transform: `scale(${0.6 + 0.4 * minusS})`, transformOrigin: "0% 50%", opacity: clamp(minusS * 1.5) }}>
              <span style={{ fontWeight: 900, fontSize: 48, color: P.ink }}>▼ 9.19달러</span>
              <span style={{ fontWeight: 800, fontSize: 28, color: P.b600 }}>−6.8%</span>
            </div>
          </div>
        </div>
      ) : null}
      <Tag x={hx - 130} y={FLOOR - 580} text="매출 ▲161%" s={cmpA * (1 - ramp(f, T.x10 + 4, 8))} f={f} rot={-5} />
      <Tag x={hx + 40} y={FLOOR - 470} text="주가 ▼6.8%" s={cmpB * (1 - ramp(f, T.x10 + 4, 8))} f={f} dark rot={5} />
      <Mascot
        x={hx}
        y={FLOOR}
        h={270}
        seed={1}
        motion={(fr) => ({ x: hx, y: FLOOR - sumHops(fr, [[T.x7 + 34, 50, 16]]).lift })}
        lift={hp.lift}
        squash={hp.squash}
        look={look}
        wide={fadeWin(f, T.x7 + 30, T.x8 + 6, 4)}
        shake={fadeWin(f, T.x7 + 44, T.x8, 4) * 0.6}
        tilt={between(f, T.x9, T.x10) ? 10 : 0}
        emote={f < T.x8 ? "!!" : f < T.x9 ? "sweat" : "?"}
        emoteT={f < T.x8 ? f - (T.x7 + 36) : f < T.x9 ? f - (T.x8 + 4) : f - (T.x9 + 4)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 C — 시험 95점: 70점 다음이면 기쁘고, 가채점 100점이면 아쉽다
// ─────────────────────────────────────────────────────────────
const StationC: React.FC<{ f: number }> = ({ f }) => {
  const hx = 3270;
  const paperIn = fly(f, T.x10 + 14, 22, [4300, 600], [3720, 960], 120);
  const prevS = pop(f, T.x11 + 6) * (1 - ramp(f, T.x12, 10));
  const plus = pop(f, T.x11 + 50, 30, 8, 220) * (1 - ramp(f, T.x12, 10));
  const flipT = f - (T.x13 + 30);
  const flip = flipT > 0 && flipT < 110 ? Math.cos(flipT * 0.14) : 1;
  const minus = pop(f, T.x13 + 96, 30, 8, 220);
  const magT = clamp((f - (T.x13 + 40)) / 90);
  const hp = sumHops(f, [[T.x11 + 52, 60, 16]]);
  const think = (
    <g>
      <g transform={`translate(-60 0) rotate(-6) scale(${pop(f, T.x12 + 14) * 0.9})`}>
        <rect x={-62} y={-74} width={124} height={150} rx={10} fill={P.white} stroke={P.b200} strokeWidth={4} />
        <circle cx={28} cy={-38} r={30} fill="none" stroke={P.b600} strokeWidth={6} />
        <text x={28} y={-36} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={26} fill={P.b600}>
          100
        </text>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={-44} y={2 + i * 22} width={70} height={8} rx={4} fill={P.b100} />
        ))}
      </g>
      <text x={90} y={6} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={800} fontSize={28} fill={P.b700} opacity={ramp(f, T.x12 + 24, 8)}>
        가채점
      </text>
    </g>
  );
  return (
    <>
      {prevS > 0.01 ? <Paper x={3500} y={790} w={220} h={290} score="70" f={f} s={prevS} rot={-12} dim /> : null}
      {paperIn.t > 0 ? <Paper x={paperIn.x} y={paperIn.y} w={380} h={500} score="95" f={f} rot={lerp(30, -4, paperIn.t)} flip={flip} /> : null}
      <Tag x={3560} y={640} text="+25점" s={plus} f={f} dark rot={-8} size={44} />
      <Tag x={3900} y={680} text="−5점" s={minus} f={f} rot={8} size={48} />
      {magT > 0 && magT < 1 ? <Magnifier x={3600 + Math.sin(magT * Math.PI * 3) * 140} y={880 + Math.cos(magT * Math.PI * 2) * 120} f={f} s={1.1} /> : null}
      <Mascot
        x={hx}
        y={FLOOR}
        h={280}
        seed={1}
        motion={(fr) => ({ x: hx, y: FLOOR - sumHops(fr, [[T.x11 + 52, 60, 16]]).lift })}
        lift={hp.lift}
        squash={hp.squash}
        look={f < T.x13 + 30 ? { x: 1, y: -0.4 } : { x: 1, y: Math.sin(f * 0.15) * 0.5 }}
        happy={Math.max(fadeWin(f, T.x10 + 40, T.x11, 3), fadeWin(f, T.x11 + 48, T.x12 + 4, 3))}
        armUp={Math.max(fadeWin(f, T.x11 + 48, T.x12, 6), fadeWin(f, T.x13 + 26, T.x14, 6) * 0.7)}
        wide={fadeWin(f, T.x13 + 90, T.x14 + 4, 4)}
        tilt={fadeWin(f, T.x13, T.x13 + 40, 8) * -6}
        emote={f < T.x12 ? "spark" : f < T.x13 ? undefined : "sweat"}
        emoteT={f < T.x12 ? f - (T.x11 + 54) : f - (T.x13 + 60)}
        think={think}
        thinkT={f - (T.x12 + 8)}
        thinkOut={ramp(f, T.x13 + 14, 8)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 D — 주가 = 지금 + 기대, 먼저 산 사람들
// ─────────────────────────────────────────────────────────────
const CROWD = [5380, 5510, 5640];
const StationD: React.FC<{ f: number }> = ({ f }) => {
  const hx = 4760;
  const tx = 5080;
  const tagS = pop(f, T.x14 + 14, 30, 12, 150);
  const nowH = 150;
  const expH = 270;
  const expPulse = 1 + 0.04 * Math.sin(f * 0.15);
  const eqS = pop(f, T.x14 + 30);
  const futureS = pop(f, T.x15 + 70);
  const crowdS = (i: number) => pop(f, T.x16 + 10 + i * 6, 30, 10, 180);
  const calS = pop(f, T.x16 + 6) * (1 - ramp(f, T.x17, 10));
  const boardS = pop(f, T.x17 + 10, 30, 9, 200);
  const hp = sumHops(f, [[T.x17 + 40, 70, 18]]);
  const bubble = (i: number) => (
    <g>
      <rect x={-70} y={10} width={36} height={30} rx={4} fill={P.b300} />
      <rect x={-20} y={-40 - 10 * Math.sin(f * 0.1 + i)} width={36} height={80 + 10 * Math.sin(f * 0.1 + i)} rx={4} fill={P.b600} />
      <text x={60} y={0} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={34} fill={P.b700}>
        ▲
      </text>
    </g>
  );
  return (
    <>
      {/* 가격표 = 지금 + 기대 */}
      {tagS > 0.01 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${tx}px ${FLOOR}px`, transform: `scale(${tagS})` }}>
          <Prism x={tx} y={FLOOR} w={170} h={nowH} d={50} tone={TONES.deep}>
            <Label x={85} y={nowH / 2} text="지금 실적" size={28} color={P.b200} weight={900} />
          </Prism>
          <div style={{ position: "absolute", left: tx - 100, top: FLOOR - nowH - 26 - expH * expPulse, width: 200, height: expH * expPulse, borderRadius: "48% 48% 30% 30%", border: `6px dashed ${P.b600}`, background: `${P.b100}cc`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 46, color: P.b600, boxSizing: "border-box" }}>
            기대
          </div>
          <div style={{ position: "absolute", left: tx, top: FLOOR - nowH - expH - 90, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 44, color: P.ink, whiteSpace: "nowrap" }}>135달러</div>
        </div>
      ) : null}
      <Tag x={tx} y={640} text="주가 = 지금 + 기대" s={eqS * (1 - ramp(f, T.x16, 8))} f={f} dark size={36} />
      {/* 내가 낸 135달러 */}
      {Array.from({ length: 6 }).map((_, i) => {
        const c = fly(f, T.x15 + 10 + i * 5, 22, [hx + 60, FLOOR - 230], [tx - 40 + (i % 3) * 30, FLOOR - nowH - 60], 140);
        return c.t > 0 && c.t < 1 ? <Coin key={i} x={c.x} y={c.y} rot={c.t * 360} /> : null;
      })}
      {futureS > 0.01 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: tx + 110, top: FLOOR - nowH - expH + 10, overflow: "visible" }}>
          <g transform={`scale(${futureS})`} opacity={1 - ramp(f, T.x16 + 10, 10)}>
            <path d={`M0,40 Q60,30 ${110 + Math.sin(f * 0.2) * 4},-60`} fill="none" stroke={P.b600} strokeWidth={9} strokeLinecap="round" strokeDasharray="14 10" strokeDashoffset={-f * 2} />
            <path d="M110,-60 l-30,6 l18,24 z" fill={P.b600} />
            <text x={90} y={-96} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={30} fill={P.ink}>
              앞으로 더 벌 것
            </text>
          </g>
        </svg>
      ) : null}
      {/* 몇 달 전 달력 */}
      {calS > 0.01 ? (
        <div style={{ position: "absolute", left: 5510, top: 690 + bob(f, 5, 3, 60), transform: `translate(-50%,-50%) scale(${calS})`, width: 230, borderRadius: 18, overflow: "hidden", background: P.white, boxShadow: `0 8px 0 ${P.b900}22`, fontFamily: FONT_FAMILY, textAlign: "center" }}>
          <div style={{ background: P.b600, color: P.white, fontWeight: 900, fontSize: 28, padding: "6px 0" }}>몇 달 전</div>
          <div style={{ fontWeight: 900, fontSize: 64, color: P.ink, padding: "4px 0 8px", transform: `rotateX(${(f % 24) < 6 ? (f % 24) * 15 : 0}deg)` }}>{["7월", "8월", "9월"][Math.floor(f / 24) % 3]}</div>
        </div>
      ) : null}
      {/* 실적 발표판 */}
      {boardS > 0.01 ? (
        <div style={{ position: "absolute", left: 5480, top: 690 + bob(f, 6, 3, 60), transform: `translate(-50%,-50%) scale(${boardS})`, background: P.ink, color: P.white, borderRadius: 18, padding: "10px 24px 14px", fontFamily: FONT_FAMILY, textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontWeight: 700, fontSize: 24, opacity: 0.8 }}>3분기 실적 발표</div>
          <div style={{ fontWeight: 900, fontSize: 54 }}>매출 +161%</div>
        </div>
      ) : null}
      {CROWD.map((x, i) => {
        const s = crowdS(i);
        if (s <= 0.01) return null;
        const pay = fly(f, T.x16 + 70 + i * 8, 22, [x - 40, FLOOR - 200], [tx + 40, FLOOR - nowH - 60], 160);
        return (
          <React.Fragment key={i}>
            <Mascot
              x={x}
              y={FLOOR}
              h={190}
              seed={20 + i}
              color="sky"
              flip
              squash={Math.max(0, 1 - (f - (T.x16 + 10 + i * 6)) / 8) * 0.6}
              look={f < T.x17 ? { x: 1, y: -0.4 } : { x: 1, y: -0.8 }}
              nod={fadeWin(f, T.x17 + 30, T.x18, 6) * 0.8}
              think={i === 1 ? bubble(i) : undefined}
              thinkT={f - (T.x16 + 26)}
              thinkOut={ramp(f, T.x17 + 6, 8)}
              emote={i !== 1 && f < T.x17 ? "spark" : undefined}
              emoteT={f - (T.x16 + 30 + i * 6)}
              armUp={between(f, T.x16 + 66 + i * 8, T.x16 + 90 + i * 8) ? 1 : 0}
            />
            {pay.t > 0 && pay.t < 1 ? <Coin x={pay.x} y={pay.y} rot={pay.t * 360} /> : null}
            {f > T.x17 + 34 ? (
              <svg width={1} height={1} style={{ position: "absolute", left: x - 30, top: FLOOR - 300 + bob(f, 30 + i, 3, 40), overflow: "visible" }}>
                <g transform={`scale(${pop(f, T.x17 + 34 + i * 5)})`}>
                  <circle r={26} fill={P.white} stroke={P.b600} strokeWidth={5} />
                  <path d="M-12,1 L-3,10 L13,-9" stroke={P.b600} strokeWidth={6} fill="none" strokeLinecap="round" />
                </g>
              </svg>
            ) : null}
          </React.Fragment>
        );
      })}
      <Mascot
        x={hx}
        y={FLOOR}
        h={270}
        seed={1}
        motion={(fr) => ({ x: hx, y: FLOOR - sumHops(fr, [[T.x17 + 40, 70, 18]]).lift })}
        lift={hp.lift}
        squash={hp.squash}
        look={f < T.x16 ? { x: 1, y: -0.6 } : { x: 1, y: -0.3 }}
        armUp={fadeWin(f, T.x15 + 6, T.x15 + 46, 6)}
        happy={fadeWin(f, T.x15 + 50, T.x16, 3)}
        wide={fadeWin(f, T.x17 + 30, T.x18, 4)}
        emote={f < T.x17 ? "?" : "!!"}
        emoteT={f < T.x17 ? f - (T.x16 + 30) : f - (T.x17 + 38)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 E — 위성 → 인터넷 쓸 수 있는 사람 → 요금 내는 사람 → 비용 빼고 남는 돈
// ─────────────────────────────────────────────────────────────
const HOUSES = [6420, 6545, 6670, 6795, 6920];
const PAYING = [0, 2, 3];
const StationE: React.FC<{ f: number }> = ({ f }) => {
  const hx = 6200;
  const launch = T.x19 + 6;
  const r = fly(f, launch, 50, [6300, FLOOR - 120], [6950, 560], -60);
  const satAt = (i: number) => launch + 14 + i * 9;
  const sats = [6460, 6620, 6780, 6940];
  const litAt = (i: number) => T.x19 + 60 + i * 12;
  const jx = 7130;
  const jarS = pop(f, T.x21 + 20, 30, 12, 150);
  const coinsN = 14;
  const takeA = T.x21 + 54;
  const remS = pop(f, T.x21 + 110);
  return (
    <>
      {/* 하늘 궤도선 */}
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }} opacity={ramp(f, T.x18 + 20, 20)}>
        <path d={`M6150,760 Q6700,520 7250,760`} fill="none" stroke={P.b300} strokeWidth={4} strokeDasharray="10 12" strokeDashoffset={-f} />
      </svg>
      {r.t > 0 && r.t < 1 ? <Rocket x={r.x} y={r.y} s={0.42} f={f} flame={1} rot={lerp(10, 60, r.t)} /> : null}
      {sats.map((x, i) => {
        const s = pop(f, satAt(i));
        if (s <= 0.01) return null;
        const y = 640 + Math.sin(i * 1.7) * 30;
        const beam = ramp(f, litAt(i) - 8, 10) * (1 - ramp(f, T.x21 + 10, 12));
        return (
          <React.Fragment key={i}>
            {beam > 0.01 ? (
              <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
                <path d={`M${x - 10},${y + 20} L${x - 110},${FLOOR - 150} L${x + 90},${FLOOR - 150} L${x + 10},${y + 20} Z`} fill={P.b200} opacity={0.35 * beam * (0.8 + 0.2 * Math.sin(f * 0.3 + i))} />
              </svg>
            ) : null}
            <Satellite x={x} y={y} s={0.8 * s} f={f} seed={i} />
          </React.Fragment>
        );
      })}
      {HOUSES.map((x, i) => {
        const lit = clamp((f - litAt(Math.min(3, i))) / 8) * (1 - ramp(f, T.x21 + 10, 12) * 0.6);
        const pays = PAYING.includes(i);
        const payS = pop(f, T.x20 + 16 + i * 6) * (1 - ramp(f, T.x21 + 6, 8));
        return (
          <React.Fragment key={i}>
            <House x={x} f={f} lit={lit} seed={i} />
            {payS > 0.01 ? (
              <div style={{ position: "absolute", left: x, top: FLOOR - 290 + bob(f, i, 4, 40), transform: `translate(-50%,-50%) scale(${payS})`, display: "flex", flexDirection: "column", alignItems: "center", fontFamily: FONT_FAMILY }}>
                {pays ? (
                  <>
                    <svg width={52} height={52} viewBox="-26 -26 52 52">
                      <CoinG r={20} sym="$" tone="usd" />
                    </svg>
                    <div style={{ background: P.b600, color: P.white, borderRadius: 10, padding: "2px 10px 4px", fontWeight: 900, fontSize: 20 }}>매달</div>
                  </>
                ) : (
                  <div style={{ width: 52, height: 52, borderRadius: 26, background: P.white, border: `4px solid ${P.b300}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 30, color: P.b400 }}>?</div>
                )}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
      {/* 매출 항아리 - 비용 = 남는 돈 */}
      {jarS > 0.01 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${jx}px ${FLOOR}px`, transform: `scale(${jarS})` }}>
          <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
            <path d={`M${jx - 110},${FLOOR - 300} Q${jx - 130},${FLOOR - 20} ${jx - 80},${FLOOR - 4} L${jx + 80},${FLOOR - 4} Q${jx + 130},${FLOOR - 20} ${jx + 110},${FLOOR - 300} Z`} fill={P.b100} stroke={P.ink} strokeWidth={8} opacity={0.95} />
            <rect x={jx - 120} y={FLOOR - 318} width={240} height={24} rx={10} fill={P.ink} />
          </svg>
          <div style={{ position: "absolute", left: jx, top: FLOOR - 380, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 34, color: P.ink, whiteSpace: "nowrap" }}>매출</div>
          {Array.from({ length: coinsN }).map((_, i) => {
            const cx = jx - 70 + (i % 4) * 46 + (Math.floor(i / 4) % 2) * 20;
            const cy = FLOOR - 40 - Math.floor(i / 4) * 44;
            const out = i >= 6 ? fly(f, takeA + (i - 6) * 5, 22, [cx, cy], [i % 2 ? jx + 300 : jx - 300, FLOOR - 160], 180) : null;
            if (out && out.t >= 1) return null;
            return <Coin key={i} x={out && out.t > 0 ? out.x : cx} y={out && out.t > 0 ? out.y : cy + Math.sin(f * 0.1 + i) * 1.5} r={22} rot={out ? out.t * 300 : 0} />;
          })}
        </div>
      ) : null}
      <Tag x={jx - 300} y={FLOOR - 120} text="위성 제작비" s={pop(f, takeA - 4) * jarS} f={f} dark size={28} />
      <Tag x={jx + 300} y={FLOOR - 120} text="발사 비용" s={pop(f, takeA + 4) * jarS} f={f} dark size={28} />
      <Tag x={jx} y={FLOOR - 460} text="남는 돈 = ?" s={remS} f={f} size={40} rot={-4} />
      <Mascot
        x={hx}
        y={FLOOR}
        h={260}
        seed={1}
        look={f < T.x19 ? { x: 0.4, y: -0.6 } : f < T.x20 ? { x: 1, y: -1 } : f < T.x21 ? { x: 1, y: 0.2 } : { x: 1, y: -0.2 }}
        tilt={between(f, T.x18, T.x19) ? 9 : 0}
        armUp={fadeWin(f, T.x19, T.x20, 6) * 0.8}
        wide={fadeWin(f, T.x21 + 50, T.x22, 6)}
        emote={f < T.x19 ? "?" : f < T.x21 ? "spark" : "sweat"}
        emoteT={f < T.x19 ? f - (T.x18 + 10) : f < T.x21 ? f - (T.x19 + 20) : f - (T.x21 + 60)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 LIVE — 생중계는 끝나도 주주들은 숫자를 본다
// ─────────────────────────────────────────────────────────────
const StationLive: React.FC<{ f: number }> = ({ f }) => {
  const tvx = 7880;
  const off = ramp(f, T.x22 + 72, 10);
  const dashS = pop(f, T.x22 + 86, 30, 12, 160);
  const watchers = [7690, 7830, 7970];
  return (
    <>
      <div style={{ position: "absolute", left: tvx - 230, top: 640, width: 460, height: 300, borderRadius: 26, background: P.ink, transform: `rotate(${sway(f, 4, 0.6, 90)}deg)` }}>
        <div style={{ position: "absolute", left: 18, top: 18, width: 424, height: 264, borderRadius: 14, overflow: "hidden", background: lerp(0, 1, off) > 0.5 ? "#101a3c" : P.b100 }}>
          {off < 0.5 ? (
            <>
              <div style={{ position: "absolute", left: 0, top: 0, width: 424, height: 264 }}>
                <svg width={424} height={264}>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <circle key={i} cx={40 + i * 90} cy={((f * 3 + i * 60) % 300) - 20} r={3} fill={P.b300} />
                  ))}
                </svg>
                <div style={{ position: "absolute", left: 0, top: 0 }}>
                  <Rocket x={212} y={200 - ((f - T.x22) * 1.5) % 120} s={0.42} f={f} flame={1} />
                </div>
              </div>
              <div style={{ position: "absolute", left: 14, top: 12, display: "flex", alignItems: "center", gap: 8, background: P.b600, color: P.white, borderRadius: 10, padding: "4px 12px 6px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 24 }}>
                <span style={{ width: 12, height: 12, borderRadius: 6, background: Math.floor(f / 12) % 2 ? P.white : P.b300, display: "inline-block" }} />
                LIVE 발사 생중계
              </div>
            </>
          ) : (
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 34, color: P.b300, opacity: 0.6 + 0.4 * Math.sin(f * 0.1) }}>방송 종료</div>
          )}
        </div>
      </div>
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        <rect x={tvx - 16} y={940} width={32} height={FLOOR - 940} fill={P.b800} />
      </svg>
      {/* 주주들이 보는 숫자판 */}
      {dashS > 0.01 ? (
        <div style={{ position: "absolute", left: 8250, top: 880 + bob(f, 8, 4, 60), transform: `translate(-50%,-50%) scale(${dashS}) rotate(${sway(f, 7, 1.2, 70)}deg)`, width: 330, background: P.white, borderRadius: 24, padding: "18px 22px", boxSizing: "border-box", boxShadow: `0 10px 0 ${P.b900}22`, fontFamily: FONT_FAMILY }}>
          <div style={{ fontWeight: 900, fontSize: 28, color: P.ink, marginBottom: 10 }}>주주가 보는 숫자</div>
          {[
            { k: "유료 가입자", v: 0.62 + 0.08 * Math.sin(f * 0.07) },
            { k: "위성·발사 비용", v: 0.78 + 0.06 * Math.sin(f * 0.09 + 1) },
            { k: "남는 돈", v: 0.35 + 0.1 * Math.sin(f * 0.08 + 2) },
          ].map((r, i) => (
            <div key={i} style={{ marginTop: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 22, color: P.b700 }}>{r.k}</div>
              <div style={{ height: 18, borderRadius: 9, background: P.b100, marginTop: 4 }}>
                <div style={{ width: `${r.v * 100}%`, height: 18, borderRadius: 9, background: i === 1 ? P.b900 : P.b600 }} />
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {watchers.map((x, i) => (
        <Mascot
          key={i}
          x={x}
          y={FLOOR}
          h={170}
          seed={40 + i}
          color="sky"
          look={off < 0.5 ? { x: 0.2 + i * 0.1, y: -1 } : { x: 1, y: -0.5 }}
          wide={fadeWin(f, T.x22 + 72, T.x22 + 92, 4)}
          nod={fadeWin(f, T.x22 + 70, T.x23, 6) * 0.6}
          emote={i === 1 && off > 0.5 ? "!" : undefined}
          emoteT={f - (T.x22 + 88)}
        />
      ))}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 F — 어느 숫자를 먼저? / 댓글 / 팔로우
// ─────────────────────────────────────────────────────────────
const StationF: React.FC<{ f: number }> = ({ f }) => {
  const x = X.f;
  const repS = pop(f, T.x23 + 30) * (1 - ramp(f, T.x24 + 30, 10));
  const pL = pop(f, T.x24 + 6) * (1 + 0.12 * Math.exp(-(((f - (T.x24 + 40)) / 5) ** 2))) * (1 - ramp(f, T.x25 - 4, 8));
  const pR = pop(f, T.x24 + 40) * (1 + 0.12 * Math.exp(-(((f - (T.x24 + 80)) / 5) ** 2))) * (1 - ramp(f, T.x25 - 4, 8));
  const cS = pop(f, T.x25 + 4) * (1 - ramp(f, T.x26, 10));
  const typed = "나라면…";
  const nType = Math.floor(clamp((f - (T.x25 + 12)) / 26) * typed.length);
  const fS = pop(f, T.x26 + 6);
  const tapAt = T.x26 + 50;
  const tapped = f >= tapAt;
  const ripple = clamp((f - tapAt) / 16);
  const hp = sumHops(f, [[tapAt + 4, 70, 18]]);
  const look = f < T.x24 ? { x: 0.5, y: 0.6 } : f < T.x24 + 40 ? { x: -1, y: -0.2 } : f < T.x25 ? { x: 1, y: -0.6 } : { x: 0, y: -0.2 };
  return (
    <>
      {repS > 0.01 ? (
        <div style={{ position: "absolute", left: x + 210, top: FLOOR - 300 + bob(f, 3, 4, 50), transform: `translate(-50%,-50%) rotate(${6 + sway(f, 4, 2, 60)}deg) scale(${repS})`, width: 220, height: 280, borderRadius: 16, background: P.white, boxShadow: `0 8px 0 ${P.b900}22`, fontFamily: FONT_FAMILY, padding: 18, boxSizing: "border-box" }}>
          <div style={{ fontWeight: 900, fontSize: 26, color: P.ink }}>다음 실적 발표</div>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ height: 12, borderRadius: 6, background: i === 2 ? P.b300 : P.b100, marginTop: 18, width: `${90 - i * 12}%` }} />
          ))}
          <div style={{ position: "absolute", right: 16, bottom: 14, fontWeight: 900, fontSize: 40, color: P.b600 }}>?</div>
        </div>
      ) : null}
      {pL > 0.01 ? (
        <div style={{ position: "absolute", left: x - 230, top: FLOOR - 640 + bob(f, 5, 5, 54), transform: `translate(-50%,-50%) rotate(${-4 + sway(f, 6, 2, 50)}deg) scale(${pL})`, display: "flex", alignItems: "center", gap: 10, background: P.white, color: P.b700, border: `5px solid ${P.b600}`, borderRadius: 60, padding: "12px 26px 14px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 36, whiteSpace: "nowrap" }}>
          <svg width={40} height={52} viewBox="-60 -120 120 160">
            <path d="M-26,40 L-26,-30 Q-26,-90 0,-110 Q26,-90 26,-30 L26,40 Z" fill={P.b600} />
            <path d="M-26,30 L-48,48 L-26,10 Z M26,30 L48,48 L26,10 Z" fill={P.b800} />
          </svg>
          로켓 발사 횟수
        </div>
      ) : null}
      {pR > 0.01 ? (
        <div style={{ position: "absolute", left: x + 210, top: FLOOR - 520 + bob(f, 7, 5, 58), transform: `translate(-50%,-50%) rotate(${4 + sway(f, 8, 2, 50)}deg) scale(${pR})`, display: "flex", alignItems: "center", gap: 10, background: P.b600, color: P.white, borderRadius: 60, padding: "12px 26px 14px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 36, whiteSpace: "nowrap" }}>
          <svg width={46} height={46} viewBox="-30 -30 60 60">
            {[0, 1, 2].map((r) => (
              <path key={r} d={`M${-8 - r * 8},${4 - r * 6} A${10 + r * 11},${10 + r * 11} 0 0 1 ${8 + r * 8},${4 - r * 6}`} fill="none" stroke={P.white} strokeWidth={5} strokeLinecap="round" />
            ))}
            <circle cx={0} cy={10} r={5} fill={P.white} />
          </svg>
          스타링크 유료 가입자
        </div>
      ) : null}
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
        x={x - 20}
        y={FLOOR}
        h={320}
        seed={1}
        motion={(fr) => ({ x: x - 20, y: FLOOR - sumHops(fr, [[tapAt + 4, 70, 18]]).lift })}
        lift={hp.lift}
        squash={hp.squash}
        look={look}
        armUp={fadeWin(f, T.x23 + 24, T.x25, 6) * 0.6}
        tilt={between(f, T.x24, T.x25) ? Math.sin((f - T.x24) * 0.08) * 7 : 0}
        wave={f >= T.x26 + 24 ? 1 : 0}
        happy={f >= tapAt + 2 ? 1 : 0}
        emote={f < T.x25 ? "?" : f >= tapAt ? "heart" : undefined}
        emoteT={f < T.x25 ? f - (T.x23 + 40) : f - (tapAt + 4)}
      />
    </>
  );
};

const Notes: React.FC<{ f: number }> = ({ f }) => {
  const style: React.CSSProperties = { position: "absolute", left: 60, top: FLOOR + 40, fontFamily: FONT_FAMILY, fontWeight: 500, fontSize: 22, color: P.b300, whiteSpace: "nowrap" };
  return (
    <>
      <div style={{ ...style, opacity: fadeWin(f, T.x3 + 20, T.x6, 10) * 0.9 }}>스페이스X 3분기 매출 146억 달러(전년 동기 56억 달러) · 언론 보도 종합</div>
      <div style={{ ...style, opacity: fadeWin(f, T.x6 + 20, T.x10, 10) * 0.9 }}>공모가 135달러(6/11 확정) · 11월 24일 종가 125.81달러 · 차트 모양은 개략</div>
      <div style={{ ...style, opacity: fadeWin(f, T.x23, SX_DURATION + 30, 10) * 0.9 }}>특정 종목의 투자 권유가 아닙니다</div>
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
  return (
    <>
      {bgm ? <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 6, SX_DURATION - 40, SX_DURATION - 1], [0, base, base, 0], cl)} /> : null}
      {vo ? <Audio src={staticFile(vo)} /> : null}
      <Sfx at={20} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.x2 - 10} src="sfx/riser.wav" v={0.35} />
      <Sfx at={T.x2 + 4} src="sfx/bass-drop.wav" v={0.45} />
      <Sfx at={T.x2 + 6} src="sfx/whoosh-low.wav" v={0.5} />
      <Sfx at={T.x3 + 20} src="trust/thud.wav" v={0.4} />
      <Sfx at={T.x3 + 30} src="sfx/riser.wav" v={0.2} />
      <Sfx at={T.x3 + 66} src="sfx/ding.wav" v={0.4} />
      <Sfx at={T.x4 + 14} src="premium/air.wav" v={0.4} />
      {[0, 6, 12].map((d) => (
        <Sfx key={`c${d}`} at={T.x4 + 24 + d} src="trust/tok.wav" v={0.3} />
      ))}
      <Sfx at={T.x5 + 6} src="sfx/pop.wav" v={0.3} />
      <Sfx at={T.x6} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.x6 + 18} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.x7 + 10} src="sfx/whoosh-low.wav" v={0.35} />
      <Sfx at={T.x7 + 34} src="sfx/impact.wav" v={0.45} />
      <Sfx at={T.x8 + 10} src="sfx/pop.wav" v={0.3} />
      <Sfx at={T.x8 + 30} src="sfx/pop.wav" v={0.3} />
      <Sfx at={T.x9 + 4} src="premium/glass.wav" v={0.35} />
      <Sfx at={T.x10} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.x10 + 14} src="sfx/swipe.wav" v={0.4} />
      <Sfx at={T.x10 + 36} src="trust/thud.wav" v={0.35} />
      <Sfx at={T.x11 + 6} src="sfx/swipe.wav" v={0.3} />
      <Sfx at={T.x11 + 50} src="sfx/ding.wav" v={0.4} />
      <Sfx at={T.x12 + 8} src="premium/air.wav" v={0.4} />
      {[30, 52, 74, 96].map((d) => (
        <Sfx key={`fl${d}`} at={T.x13 + d} src="sfx/swipe.wav" v={0.22} />
      ))}
      <Sfx at={T.x13 + 96} src="trust/thud.wav" v={0.45} />
      <Sfx at={T.x14} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.x14 + 14} src="trust/thud.wav" v={0.35} />
      {[0, 5, 10, 15, 20, 25].map((d) => (
        <Sfx key={`p${d}`} at={T.x15 + 30 + d} src="trust/tok.wav" v={0.3} />
      ))}
      <Sfx at={T.x15 + 70} src="sfx/sparkle.wav" v={0.3} />
      <Sfx at={T.x16} src="premium/swoosh.wav" v={0.35} />
      {[0, 1, 2].map((i) => (
        <Sfx key={`cr${i}`} at={T.x16 + 10 + i * 6} src="sfx/pop.wav" v={0.25} />
      ))}
      <Sfx at={T.x17 + 10} src="sfx/ding.wav" v={0.35} />
      <Sfx at={T.x17 + 40} src="sfx/impact.wav" v={0.35} />
      <Sfx at={T.x18} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.x19 + 6} src="sfx/riser.wav" v={0.25} />
      {[0, 1, 2, 3].map((i) => (
        <Sfx key={`s${i}`} at={T.x19 + 20 + i * 9} src="premium/glass.wav" v={0.25} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Sfx key={`h${i}`} at={T.x19 + 60 + i * 12} src="sfx/tick.wav" v={0.3} />
      ))}
      {[0, 2, 3].map((i) => (
        <Sfx key={`m${i}`} at={T.x20 + 16 + i * 6} src="trust/tok.wav" v={0.35} />
      ))}
      <Sfx at={T.x21} src="premium/swoosh.wav" v={0.35} />
      <Sfx at={T.x21 + 20} src="trust/thud.wav" v={0.35} />
      {Array.from({ length: 8 }).map((_, i) => (
        <Sfx key={`o${i}`} at={T.x21 + 54 + i * 5} src="trust/tok.wav" v={0.2} />
      ))}
      <Sfx at={T.x21 + 110} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.x22} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.x22 + 72} src="premium/switch.wav" v={0.55} />
      <Sfx at={T.x22 + 86} src="sfx/pop.wav" v={0.3} />
      <Sfx at={T.x23} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.x23 + 30} src="sfx/pop.wav" v={0.3} />
      <Sfx at={T.x24 + 6} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.x24 + 40} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.x25 + 4} src="trust/notify.wav" v={0.45} />
      {[0, 1, 2, 3].map((i) => (
        <Sfx key={`ty${i}`} at={T.x25 + 12 + i * 6} src="trust/keys.wav" v={0.1} />
      ))}
      <Sfx at={T.x26 + 6} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.x26 + 50} src="sfx/click.wav" v={0.6} />
      <Sfx at={T.x26 + 52} src="premium/shimmer.wav" v={0.45} />
      <Sfx at={T.x26 + 54} src="sfx/sparkle.wav" v={0.35} />
    </>
  );
};

export const SpaceXReel: React.FC<{ vo?: string; bgm?: string }> = ({ vo, bgm = "trust/bgm_spacex.mp3" }) => {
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
          <filter id="mblur5" x="-10%" y="0%" width="120%" height="100%">
            <feGaussianBlur stdDeviation={`${blurX} 0`} />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: blurX > 0.5 ? "url(#mblur5)" : undefined }}>
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(540px, ${FLOOR}px) scale(${z}) translate(${-cx}px, ${-FLOOR}px)` }}>
          {vis(-200, 1300) ? <StationA f={f} /> : null}
          {vis(1300, 2700) ? <StationB f={f} /> : null}
          {vis(2900, 4300) ? <StationC f={f} /> : null}
          {vis(4400, 5900) ? <StationD f={f} /> : null}
          {vis(5900, 7500) ? <StationE f={f} /> : null}
          {vis(7400, 8600) ? <StationLive f={f} /> : null}
          {vis(8700, 10100) ? <StationF f={f} /> : null}
        </div>
      </AbsoluteFill>
      <Notes f={f} />
      {SX_BEATS.map((b) => (
        <Kinetic key={b.id} beat={b} start={STARTS[b.id]} speak={b.speak ?? 0.72} />
      ))}
      <PaperGrain />
      <Sounds vo={vo} bgm={bgm} />
    </AbsoluteFill>
  );
};

