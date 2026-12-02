import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, interpolateColors, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { interpolate as flubber } from "flubber";
import { FONT_FAMILY } from "../fonts";
import { C, STRIPES } from "../daishin/brand";
import { BOTTOM_PIECE, TOP_PIECE, Wordmark } from "../daishin/Logo";
import { serifFor } from "../trust/TrustReel";

// ─── 최종본 v2 (30초) ───────────────────────────────────────────────
// 0~2초 정적 → 딱! 흰 로고 + 음악 드롭 → 1초 뒤 로고가 움직이며 시작
// 음악: 'Upbeat Inspiration' 33.0267s(드롭)부터, 120.06BPM → 1박 ≈ 15프레임. 모든 장면 경계는 박 위에.
export const SNAP = 60;
export const FINAL_DURATION = 900;
const BEAT = (60 / 120.06) * 30;

// 장면 경계 (박 단위, 길이는 일부러 제각각)
const S = {
  logo: SNAP,
  home: 90, // 3초
  morning: 180, // 2초
  tomorrow: 240, // 3.5초
  market: 345, // 1.5초
  growth: 390, // 3초
  risk: 480, // 2초
  entrust: 540, // 2.5초
  promise: 615, // 2.5초
  hanja: 690, // 2.5초
  finale: 765, // 4.5초 (여백)
};

// 장면마다 다른 구도: 기준선 위치(lineY)·도형 중심(cx)·선 길이(w)·글자 위치/정렬
type Align = "left" | "center" | "right";
const L: Record<string, { lineY: number; cx: number; w: number; textTop: number; align: Align; size?: number }> = {
  home: { lineY: 980, cx: 540, w: 520, textTop: 1050, align: "left" },
  morning: { lineY: 980, cx: 540, w: 760, textTop: 1050, align: "left" },
  tomorrow: { lineY: 930, cx: 430, w: 560, textTop: 1010, align: "right" },
  market: { lineY: 1000, cx: 540, w: 820, textTop: 1080, align: "center", size: 84 },
  growth: { lineY: 1260, cx: 650, w: 560, textTop: 420, align: "left" },
  risk: { lineY: 1120, cx: 540, w: 640, textTop: 1190, align: "center" },
  entrust: { lineY: 960, cx: 540, w: 700, textTop: 1030, align: "right" },
  promise: { lineY: 1280, cx: 540, w: 560, textTop: 430, align: "left" },
};
const ORDER = ["home", "morning", "tomorrow", "market", "growth", "risk", "entrust", "promise"] as const;

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const D = { bg0: "#05070A", bg1: "#0A1520", ivory: "#EEF1F3", steel: "#8A97A3", dim: "#1A232C" };

const useSp = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // damping 낮을수록 통통 — 진중함을 위해 12~16
  return (at: number, damping = 14, stiffness = 170, mass = 0.8) => spring({ frame: f - at, fps, config: { damping, stiffness, mass } });
};
const ramp = (f: number, a: number, d: number, from = 0, to = 1, e = Easing.bezier(0.4, 0, 0.2, 1)) => interpolate(f, [a, a + d], [from, to], { ...cl, easing: e });
const out = (f: number, at: number, d = 10) => interpolate(f, [at, at + d], [0, 1], { ...cl, easing: Easing.bezier(0.6, 0, 0.8, 0.4) });
const live = (f: number, s: number, e: number) => f >= s - 1 && f < e + 14;

// ─── 글자: 단어마다 아래에서 튀어오르고, 끝날 때 위로 빠짐 ───
const Words: React.FC<{
  k: (typeof ORDER)[number];
  text: string;
  start: number;
  end: number;
  accent?: string[];
  color?: string;
  accentColor?: string;
  enter?: "rise" | "fade";
  exit?: "rise" | "fade";
}> = ({ k: key, text, start, end, accent = [], color = D.ivory, accentColor = C.teal, enter = "rise", exit = "rise" }) => {
  const lay = L[key];
  const size = lay.size ?? 68;
  const justify = lay.align === "left" ? "flex-start" : lay.align === "right" ? "flex-end" : "center";
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, start, end)) return null;
  let i = 0;
  return (
    <div style={{ position: "absolute", left: 110, right: 110, top: lay.textTop, textAlign: lay.align }}>
      {text.split("\n").map((line, li) => (
        <div key={li} style={{ display: "flex", justifyContent: justify, flexWrap: "wrap", columnGap: size * 0.26, marginBottom: size * 0.18 }}>
          {line.split(" ").map((w, wi) => {
            const k = i++;
            const pin = sp(start + 2 + k * 2.4, 13, 190);
            const pout = out(f, end - 9 + k * 0.6, 9);
            const isAcc = accent.some((a) => w.includes(a));
            return (
              <span key={wi} style={{ display: "inline-block", overflow: "hidden", paddingBottom: 6 }}>
                <span
                  style={{
                    display: "inline-block",
                    fontSize: size,
                    fontWeight: isAcc ? 800 : 600,
                    letterSpacing: "-0.02em",
                    color: isAcc ? accentColor : color,
                    transform: `translateY(${(enter === "fade" ? 0 : (1 - pin) * 110) - (exit === "fade" ? 0 : pout * 110)}%) rotate(${enter === "fade" ? 0 : (1 - pin) * 6}deg)`,
                    opacity: (enter === "fade" ? pin : 1) * (exit === "fade" ? 1 - pout : 1),
                    textShadow: isAcc ? `0 0 24px ${accentColor}55` : undefined,
                  }}
                >
                  {w}
                </span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const Mark: React.FC<{ size: number; spread?: number; top?: string; bot?: string; glow?: number; topX?: number; botX?: number }> = ({
  size,
  spread = 0,
  top = D.ivory,
  bot = D.ivory,
  glow = 0,
  topX = 0,
  botX = 0,
}) => (
  <svg width={size} height={size} viewBox="-20 -20 80 80" style={{ overflow: "visible", filter: glow ? `drop-shadow(0 0 ${glow}px ${C.teal}88)` : undefined }}>
    <path d={TOP_PIECE} fill={top} transform={`translate(${-spread * 0.7 + topX} ${-spread})`} />
    <path d={BOTTOM_PIECE} fill={bot} transform={`translate(${spread * 0.7 + botX} ${spread})`} />
  </svg>
);

export const FinalReel: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  // 박마다 아주 살짝 숨쉬는 줌 (음악 시작 후)
  const sinceBeat = f >= SNAP ? (f - SNAP) % BEAT : 99;
  const nudge = f >= S.home && f < S.finale + 30 ? Math.exp(-sinceBeat / 5) * 0.006 : 0;
  const drift = { x: noise2D("ax", f / 150, 0) * 5, y: noise2D("ay", 0, f / 150) * 5 };

  // 기준선: 장면마다 길이·색이 바뀜
  const lineIn = sp(S.home + 4, 16, 140) * (1 - out(f, S.hanja - 8, 10));
  // 장면 경계마다 선이 새 자리로 탄성 있게 이동
  const seg = (vals: number[]) => {
    let v = vals[0];
    ORDER.forEach((key, i) => {
      if (i === 0) return;
      const at = S[key];
      const p = sp(at - 4, 15, 170);
      v = v + (vals[i] - vals[i - 1]) * p;
    });
    return v;
  };
  const lineW = seg(ORDER.map((k) => L[k].w));
  const lineY = seg(ORDER.map((k) => L[k].lineY));
  const lineX = seg(ORDER.map((k) => L[k].cx));
  const lineColor =
    f < S.morning ? C.navy : f < S.tomorrow ? C.teal : f < S.market ? C.green : f < S.growth ? C.blue : f < S.risk ? C.teal : f < S.entrust ? C.navy : f < S.promise ? C.teal : C.green;

  return (
    <AbsoluteFill style={{ background: D.bg0, fontFamily: FONT_FAMILY, overflow: "hidden", wordBreak: "keep-all" }}>
      <AbsoluteFill style={{ background: `radial-gradient(110% 75% at 50% 45%, ${D.bg1} 0%, ${D.bg0} 72%)`, opacity: f < SNAP ? 0.6 : 1 }} />
      <AbsoluteFill style={{ transform: `translate(${drift.x}px, ${drift.y}px) scale(${1 + nudge})` }}>
        {/* 기준선 */}
        <div
          style={{
            position: "absolute",
            left: lineX - (lineW * lineIn) / 2,
            top: lineY,
            width: lineW * lineIn,
            height: 3,
            background: lineColor,
            boxShadow: `0 0 14px ${lineColor}aa`,
          }}
        />
        <Morph />
        <Home />
        <Tomorrow />
        <Market />
        <Growth />
        <MorphStarLogo />
        <Hanja />
        <Finale />

        <Words k="home" start={S.home + 22} end={S.morning} text="처음 내 집을 마련하는 날," accent={["집을"]} exit="fade" />
        <Words k="morning" start={S.morning + 8} end={S.tomorrow} text="은퇴 후 여유롭게 맞는 아침." accent={["아침."]} enter="fade" />
        <Words k="tomorrow" start={S.tomorrow + 8} end={S.market} text={"오늘의 투자에는\n저마다 그리는 내일이 있습니다."} accent={["내일이"]} accentColor={C.green} />
        <Words k="market" start={S.market + 8} end={S.growth} text="시장은 매일 달라집니다." accent={["달라집니다."]} accentColor={C.blue} />
        <Words k="growth" start={S.growth + 8} end={S.risk} text={"대신자산운용은 기업이\n오래 성장할 힘을 살피고,"} accent={["성장할"]} />
        <Words k="risk" start={S.risk + 8} end={S.entrust} text={"그 과정에서 마주할\n위험까지 함께 봅니다."} accent={["위험까지"]} accentColor="#6FB7E3" />
        <Words k="entrust" start={S.entrust + 8} end={S.promise} text={"맡겨주신 자산에는\n한 사람의 미래가 담겨 있기에,"} accent={["미래가"]} />
        <Words k="promise" start={S.promise + 8} end={S.hanja} text={"정직하게 판단하고\n책임 있게 운용하겠습니다."} accent={["정직하게", "책임"]} accentColor={C.green} enter="fade" />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(90% 70% at 50% 50%, transparent 55%, #000000cc 100%)", pointerEvents: "none" }} />
      <Grain f={f} />
      <Sounds />
    </AbsoluteFill>
  );
};

const Grain: React.FC<{ f: number }> = ({ f }) => {
  const seed = Math.floor(f / 2) % 40;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: 0.045 }}>
      <svg width="100%" height="100%">
        <filter id={`g2${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g2${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

// 기준선 위 무대 (도형의 바닥 = 기준선)
const Stage: React.FC<{ k: (typeof ORDER)[number]; children: React.ReactNode; style?: React.CSSProperties }> = ({ k, children, style }) => (
  <div style={{ position: "absolute", left: L[k].cx - 540, width: 1080, top: L[k].lineY - 560, height: 560, display: "flex", alignItems: "flex-end", justifyContent: "center", ...style }}>
    {children}
  </div>
);

// ── 오프닝: 딱! 흰 로고 → 1초 뒤 위로 올라가며 작아지고 두 조각이 벌어짐 ──
type Pt = [number, number];
// 로고 두 조각 (40단위 좌표, TOP_PIECE/BOTTOM_PIECE와 같은 모양)
const TOP_PTS: Pt[] = [[13, 0], [40, 0], [40, 25], [27, 25], [27, 13], [0, 13]];
const BOT_PTS: Pt[] = [[0, 15], [13, 15], [13, 27], [40, 27], [27, 40], [0, 40]];
// 흰 사각 틀 두 조각 (두께 0.5단위 = 4px @320px), 합치면 정사각 테두리
const FRAME_A: Pt[] = [[0, 0], [40, 0], [40, 0.5], [0.5, 0.5], [0.5, 40], [0, 40]];
const FRAME_B: Pt[] = [[40, 40], [0, 40], [0, 39.5], [39.5, 39.5], [39.5, 0], [40, 0]];

const pathOf = (pts: Pt[]) => "M" + pts.map((p) => p[0] + "," + p[1]).join(" L") + " Z";

// 로고 두 조각이 흰 사각 틀의 두 조각으로 실제 모양이 변형됨 (flubber, MIT)
const MORPH_A = flubber(pathOf(TOP_PTS), pathOf(FRAME_A), { maxSegmentLength: 0.35 });
const MORPH_B = flubber(pathOf(BOT_PTS), pathOf(FRAME_B), { maxSegmentLength: 0.35 });

const Morph: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (f < SNAP || f > S.home + 26) return null;
  const pop = sp(SNAP, 10, 260, 0.6);
  const m = ramp(f, S.home, 24, 0, 1, Easing.bezier(0.65, 0, 0.35, 1));
  const size = interpolate(m, [0, 1], [210, 320]) * pop;
  const bottom = interpolate(m, [0, 1], [1065, 980]);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      style={{ position: "absolute", left: 540 - size / 2, top: bottom - size, overflow: "visible", filter: `drop-shadow(0 0 ${14 * (1 - m)}px ${C.teal}88)` }}
    >
      <path d={MORPH_A(m)} fill={D.ivory} />
      <path d={MORPH_B(m)} fill={D.ivory} />
    </svg>
  );
};

// ── 1~2. 집 → 아침: 로고가 흰 틀로 변형된 뒤, 틀이 걷히며 안의 네모가 청록 해로 떠오름 ──
// 바닥선은 기준선으로 남아 다음 장면의 수평선이 됨
const Home: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (f < S.home + 20 || f > S.tomorrow + 16) return null;
  const framed = f >= S.home + 24 ? 1 : 0;
  const W = 320;
  const topCut = ramp(f, S.morning - 6, 9);
  const leftCut = ramp(f, S.morning + 2, 9);
  const rightCut = ramp(f, S.morning + 6, 9);
  const square = sp(S.home + 24, 10, 220);
  const sunT = ramp(f, S.morning + 4, 28, 0, 1, Easing.out(Easing.cubic));
  const burst = sp(S.tomorrow - 2, 18, 220);
  const size = interpolate(sunT, [0, 1], [92, 250]) * (1 - burst * 0.9);
  const radius = interpolate(sunT, [0, 1], [0, 125]);
  const lift = interpolate(sunT, [0, 1], [0, -36]);
  const wall: React.CSSProperties = { position: "absolute", background: D.ivory };
  return (
    <Stage k="home">
      <div style={{ position: "relative", width: W, height: W }}>
        <div style={{ position: "absolute", inset: 0, opacity: framed }}>
          <div style={{ ...wall, left: 0, top: 0, width: W, height: 4, transform: `scaleX(${1 - topCut})` }} />
          <div style={{ ...wall, left: 0, top: 0, width: 4, height: W, transform: `translateY(${-leftCut * W}px)`, opacity: 1 - leftCut }} />
          <div style={{ ...wall, right: 0, top: 0, width: 4, height: W, transform: `translateY(${-rightCut * W}px)`, opacity: 1 - rightCut }} />
        </div>
        <div
          style={{
            position: "absolute",
            left: W / 2 - size / 2,
            top: W / 2 - size / 2 + lift,
            width: size,
            height: size,
            borderRadius: radius,
            background: C.navy,
            boxShadow: `0 0 ${30 + 50 * sunT}px ${C.teal}${Math.round(60 * sunT).toString(16).padStart(2, "0")}`,
            opacity: (f >= S.home + 24 ? 1 : 0) * (1 - burst),
            transform: `scale(${square})`,
          }}
        >
          <div style={{ position: "absolute", inset: 0, borderRadius: radius, background: C.teal, opacity: sunT }} />
        </div>
      </div>
    </Stage>
  );
};

// ── 3. 내일: 같은 중심에서 반원 호 5개가 가운데에서 양쪽으로 펼쳐짐 (끝점이 튀지 않음) ──
const Tomorrow: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.tomorrow, S.market)) return null;
  const leave = sp(S.market - 3, 18, 220);
  return (
    <Stage k="tomorrow">
      <svg width={640} height={420} viewBox="0 0 640 420" style={{ overflow: "visible", opacity: 1 - leave }}>
        <defs>
          {[0, 1, 2, 3, 4].map((i) => {
            const w = 640 * ramp(f, S.tomorrow + 2 + i * 5, 26);
            return (
              <clipPath key={i} id={`tmr${i}`}>
                <rect x={320 - w / 2} y={0} width={w} height={420} />
              </clipPath>
            );
          })}
        </defs>
        {[0, 1, 2, 3, 4].map((i) => {
          const r = 90 + i * 45;
          return (
            <path
              key={i}
              d={`M${320 - r},420 A${r},${r} 0 0 1 ${320 + r},420`}
              fill="none"
              stroke={STRIPES[i + 1]}
              strokeWidth={6}
              strokeLinecap="round"
              clipPath={`url(#tmr${i})`}
              style={{ filter: `drop-shadow(0 0 8px ${STRIPES[i + 1]})` }}
            />
          );
        })}
      </svg>
    </Stage>
  );
};

// ── 4. 시장: 꺾은선이 왼쪽에서 오른쪽으로 천천히 펼쳐지며 출렁 (1.5초) ──
const Market: React.FC = () => {
  const f = useCurrentFrame();
  if (!live(f, S.market, S.growth)) return null;
  const draw = ramp(f, S.market + 1, 30);
  const pts = Array.from({ length: 9 }).map((_, i) => {
    const x = 40 + i * 70;
    const y = 300 - (noise2D("mk", i * 0.5, f / 45) * 110 + 40);
    return `${x},${y}`;
  });
  const leave = ramp(f, S.growth - 14, 12);
  return (
    <Stage k="market">
      <svg width={640} height={420} viewBox="0 0 640 420" style={{ overflow: "visible", opacity: 1 - leave }}>
        <defs>
          <clipPath id="mktClip">
            <rect x={0} y={-40} width={640 * draw} height={500} />
          </clipPath>
        </defs>
        <g clipPath="url(#mktClip)">
          <polyline points={pts.join(" ")} fill="none" stroke={C.blue} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${C.blue})` }} />
          {pts.map((p, i) => {
            const [x, y] = p.split(",").map(Number);
            return <circle key={i} cx={x} cy={y} r={9} fill={D.ivory} />;
          })}
        </g>
      </svg>
    </Stage>
  );
};

// ── 5. 성장: 막대 6개가 차례로 통통 솟음 ──
const Growth: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.growth, S.risk)) return null;
  const hs = [0.3, 0.45, 0.58, 0.72, 0.86, 1];
  const drop = ramp(f, S.risk - 14, 10);
  return (
    <Stage k="growth">
      <div style={{ display: "flex", alignItems: "flex-end", gap: 30, height: 480 }}>
        {hs.map((h, i) => {
          const p = sp(S.growth + 3 + i * 4, 11, 160);
          return (
            <div
              key={i}
              style={{
                width: 58,
                height: 480 * h,
                transformOrigin: "50% 100%",
                transform: `scaleY(${p * (1 - drop)})`,
                background: `linear-gradient(0deg, ${STRIPES[i]}22, ${STRIPES[i]})`,
                borderRadius: "4px 4px 0 0",
                boxShadow: i === 5 ? `0 0 26px ${C.green}66` : undefined,
              }}
            />
          );
        })}
      </div>
    </Stage>
  );
};

// ── 6~8. 뾰족한 별 → 대신 로고: 위험 장면의 별이 '미래가' 장면 동안 로고 두 조각으로 변형 (flubber)
// 정직하게 장면에서 네온 빛이 서서히 켜짐 ──
const starPath = (cx: number, cy: number, rO: number, rI: number, n: number) => {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const r = i % 2 ? rI : rO;
    d += (i ? " L" : "M") + (cx + r * Math.cos(a)).toFixed(2) + "," + (cy + r * Math.sin(a)).toFixed(2);
  }
  return d + " Z";
};
// 40단위 로고 점 → 300px 상자(중심 150,150, 1단위 6px)
const toBox = (pts: Pt[]): Pt[] => pts.map(([u, v]) => [150 + (u - 20) * 6, 150 + (v - 20) * 6]);
const STAR_TO_TOP = flubber(starPath(150, 150, 130, 52, 7), pathOf(toBox(TOP_PTS)), { maxSegmentLength: 2.5 });
const STAR_TO_BOT = flubber(starPath(150, 150, 96, 36, 5), pathOf(toBox(BOT_PTS)), { maxSegmentLength: 2.5 });

const MorphStarLogo: React.FC = () => {
  const f = useCurrentFrame();
  if (f < S.risk + 2 || f > S.hanja - 2) return null;
  const appear = ramp(f, S.risk + 2, 24);
  const m = ramp(f, S.entrust - 4, S.promise - 2 - (S.entrust - 4), 0, 1, Easing.bezier(0.45, 0, 0.2, 1));
  // 위협적 박동: 매 박마다 통 튀어오르며 가시가 뾰족하게 늘어남 (로고 변형 직전 원래 모양으로 수렴)
  const env = 1 - ramp(f, S.entrust - 30, 26);
  const ph = ((f - S.risk) % BEAT) / BEAT;
  const spike = Math.exp(-ph * 5) * env;
  const rO = 1 + 0.32 * spike;
  const rI = 1 + 0.6 * spike;
  const wob = Math.sin(f / 9) * 3 * env;
  const jump = -38 * spike;
  const neon = ramp(f, S.promise - 2, 40, 0, 1, Easing.bezier(0.3, 0, 0.2, 1));
  const leave = ramp(f, S.hanja - 14, 12);
  const color = interpolateColors(m, [0, 1], [C.teal, D.ivory]);
  const glowA = Math.round(40 + neon * 160 + spike * 60).toString(16).padStart(2, "0");
  // 충격파: 매 박 시작에서 두 겹이 퍼져 나감 (모핑 직전까지)
  const beatIdx = Math.floor((f - S.risk) / BEAT);
  const beatT = f - (S.risk + beatIdx * BEAT);
  const shockOn = f < S.entrust - 4;
  const shock = shockOn ? [beatT, beatT - 5] : [];
  const shockR = (t: number) => 118 + 130 * Math.min(1, Math.max(0, t) / 14) ** 0.6;
  const shockW = (t: number) => 2 + 6 * (1 - Math.min(1, Math.max(0, t) / 14));
  const shockO = (t: number) => (t < 0 ? 0 : Math.max(0, 1 - t / 14) * 0.85);
  const topD = m > 0 ? STAR_TO_TOP(m) : starPath(150, 150, 130 * rO, 52 * rI, 7);
  const botD = m > 0 ? STAR_TO_BOT(m) : starPath(150, 150, 96 * rO, 36 * rI, 5);
  return (
    <div
      style={{
        position: "absolute",
        left: 390,
        top: 680,
        width: 300,
        height: 300,
        opacity: appear * (1 - leave),
        transform: `translate(0px, ${jump}px) rotate(${wob}deg)`,
      }}
    >
      <svg width={300} height={300} viewBox="0 0 300 300" style={{ overflow: "visible", filter: `drop-shadow(0 0 ${4 + neon * 22 + spike * 10}px ${C.teal}${glowA})` }}>
        {shock.map((k, i) => (
          <circle key={i} cx={150} cy={150} r={shockR(k)} fill="none" stroke="#FFFFFF" strokeWidth={shockW(k)} opacity={shockO(k)} />
        ))}
        <path d={topD} fill={color} />
        <path d={botD} fill={color} />
      </svg>
    </div>
  );
};

// ── 9. 큰 대(大), 믿을 신(信) ──
const Hanja: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.hanja, S.finale)) return null;
  const a = sp(S.hanja + 2, 12, 170);
  const b = sp(S.hanja + 17, 12, 170);
  const la = sp(S.hanja + 10, 14, 180);
  const lb = sp(S.hanja + 25, 14, 180);
  const leave = sp(S.finale - 3, 18, 220);
  const Char: React.FC<{ ch: string; label: string; p: number; lp: number; color: string }> = ({ ch, label, p, lp, color }) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 400 }}>
      <div style={{ fontFamily: serifFor(ch), fontSize: 340, fontWeight: 700, lineHeight: 1, color: D.ivory, transform: `translateY(${(1 - p) * -80}px) scale(${interpolate(p, [0, 1], [1.25, 1])})`, opacity: Math.min(1, p * 1.5) }}>{ch}</div>
      <div style={{ marginTop: 34, height: 3, width: 170 * lp, background: color, boxShadow: `0 0 12px ${color}` }} />
      <div style={{ overflow: "hidden", marginTop: 20 }}>
        <div style={{ fontSize: 58, fontWeight: 700, color: "#C9D2DA", letterSpacing: "0.18em", transform: `translateY(${(1 - lp) * 110}%)` }}>{label}</div>
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - leave, transform: `scale(${1 - leave * 0.15})` }}>
      <div style={{ display: "flex", transform: `translateX(${interpolate(b, [0, 1], [200, 0])}px)` }}>
        <Char ch="大" label="큰 대" p={a} lp={la} color={C.navy} />
        <Char ch="信" label="믿을 신" p={b} lp={lb} color={C.teal} />
      </div>
    </AbsoluteFill>
  );
};

// ── 피날레: 로고 통 → 사명 → 선 → 모서리 띠, 3초 여백 ──
const Finale: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (f < S.finale - 2) return null;
  const pop = sp(S.finale + 2, 11, 200);
  const word = sp(S.finale + 14, 15, 160);
  const line = sp(S.finale + 26, 18, 120);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      {STRIPES.map((c, i) => {
        const p = sp(S.finale + 8 + i * 3, 14, 140);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 860 + i * 70,
              top: 1500 - i * 22,
              width: 46,
              height: 1000,
              background: c,
              opacity: 0.9,
              transform: `rotate(45deg) translateY(${(1 - p) * 1100}px)`,
              transformOrigin: "top left",
            }}
          />
        );
      })}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: -60 }}>
        <div style={{ transform: `scale(${pop}) rotate(${(1 - pop) * -45}deg)` }}>
          <Mark size={400} glow={8} />
        </div>
        <div style={{ overflow: "hidden", marginTop: 36 }}>
          <div style={{ transform: `translateY(${(1 - word) * 105}%)` }}>
            <Wordmark color={D.ivory} sub={D.steel} scale={1.3} />
          </div>
        </div>
        <div style={{ marginTop: 44, width: 480 * line, height: 2, background: `linear-gradient(90deg, ${C.navy}, ${C.teal}, ${C.green})` }} />
      </div>
    </AbsoluteFill>
  );
};

// ── 사운드 ──
const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={at} durationInFrames={60} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);
const Sounds: React.FC = () => (
  <>
    <Sfx at={SNAP} src="daishin/snap.wav" v={0.7} />
    <Sfx at={SNAP} src="premium/sub.wav" v={0.35} />
    <Sequence from={SNAP} layout="none">
      <Audio src={staticFile("trust/bgm_pulse.mp3")} volume={(fr) => interpolate(fr, [0, FINAL_DURATION - SNAP - 45, FINAL_DURATION - SNAP - 2], [0.6, 0.6, 0], cl)} />
    </Sequence>
    {/* 로고 이동 */}
    <Sfx at={S.home - 4} src="premium/swoosh.wav" v={0.55} />
    {/* 글자 등장 — 공기 스윽 */}
    {[S.home, S.morning, S.tomorrow, S.market, S.growth, S.risk, S.entrust, S.promise].map((t) => (
      <Sfx key={t} at={t + 1} src="premium/air.wav" v={0.5} />
    ))}
    {/* 도형 포인트 — 유리 틱 */}
    {[S.home + 26, S.morning + 10, S.tomorrow + 17, S.growth + 23, S.risk + 10, S.entrust + 12].map((t) => (
      <Sfx key={`g${t}`} at={t} src="premium/glass.wav" v={0.45} />
    ))}
    {/* 맞물림 — 낮은 울림 */}
    <Sfx at={S.promise + 4} src="premium/sub.wav" v={0.5} />
    <Sfx at={S.hanja + 2} src="premium/shimmer.wav" v={0.5} />
    <Sfx at={S.promise + 8} src="premium/switch.wav" v={0.7} />
    <Sfx at={S.hanja + 17} src="premium/glass.wav" v={0.4} />
    <Sfx at={S.finale} src="premium/swoosh.wav" v={0.5} />
    <Sfx at={S.finale + 2} src="premium/sub.wav" v={0.5} />
    <Sfx at={S.finale + 14} src="premium/shimmer.wav" v={0.35} />
  </>
);
