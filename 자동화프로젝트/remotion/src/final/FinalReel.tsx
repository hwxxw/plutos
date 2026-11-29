import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { noise2D } from "@remotion/noise";
import { FONT_FAMILY } from "../fonts";
import { C, STRIPES } from "../daishin/brand";
import { BOTTOM_PIECE, TOP_PIECE, Wordmark } from "../daishin/Logo";
import { SERIF } from "../trust/TrustReel";

// 최종본: 카피 중심, 진중한 다크 모션그래픽
// 음악: 'Upbeat Inspiration' 드롭(33.0267s)부터, 120.06BPM → 1마디 ≈ 59.96프레임. 모든 전환은 마디 첫 박(강박)에 맞춤
const BAR = (60 / 120.06) * 30 * 4;
const bar = (n: number) => Math.round(n * BAR);
export const FINAL_DURATION = bar(22); // ≈ 44초

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const calm = Easing.bezier(0.4, 0, 0.2, 1); // 오버슈트 없는 부드러운 감속
const ramp = (f: number, a: number, d: number, from = 0, to = 1) => interpolate(f, [a, a + d], [from, to], { ...cl, easing: calm });
// 구간 안에서 들어오고 나가는 불투명도
const window_ = (f: number, s: number, e: number, fadeIn = 24, fadeOut = 20) => ramp(f, s, fadeIn) * (1 - ramp(f, e - fadeOut, fadeOut));

const D = { bg0: "#05070A", bg1: "#0A1520", ivory: "#EEF1F3", steel: "#8A97A3", dim: "#1A232C" };

// ─── 카피 (마디 단위 배치) ───
const COPY: { s: number; e: number; text: string }[] = [
  { s: 1, e: 3, text: "처음 내 집을 마련하는 날," },
  { s: 3, e: 5, text: "은퇴 후 여유롭게 맞는 아침." },
  { s: 5, e: 7.5, text: "오늘의 투자에는\n저마다 그리는 내일이 있습니다." },
  { s: 7.5, e: 9, text: "시장은 매일 달라집니다." },
  { s: 9, e: 11, text: "대신자산운용은 기업이\n오래 성장할 힘을 살피고," },
  { s: 11, e: 13, text: "그 과정에서 마주할\n위험까지 함께 봅니다." },
  { s: 13, e: 15, text: "맡겨주신 자산에는\n한 사람의 미래가 담겨 있기에," },
  { s: 15, e: 17, text: "정직하게 판단하고\n책임 있게 운용하겠습니다." },
];

const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", ...style }}>{children}</AbsoluteFill>
);

// 도형 영역: 화면 위쪽 가운데 (y ≈ 760), 카피: 아래쪽 가운데 (y ≈ 1240)
const Stage: React.FC<{ children: React.ReactNode; o: number }> = ({ children, o }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 360, height: 800, display: "flex", alignItems: "center", justifyContent: "center", opacity: o }}>
    {children}
  </div>
);

const Mark: React.FC<{ size: number; spread?: number; top?: string; bot?: string; glow?: number }> = ({ size, spread = 0, top = D.ivory, bot = D.ivory, glow = 0 }) => (
  <svg width={size} height={size} viewBox="-20 -20 80 80" style={{ overflow: "visible", filter: glow ? `drop-shadow(0 0 ${glow}px ${C.teal}66)` : undefined }}>
    <path d={TOP_PIECE} fill={top} transform={`translate(${-spread * 0.7} ${-spread})`} />
    <path d={BOTTOM_PIECE} fill={bot} transform={`translate(${spread * 0.7} ${spread})`} />
  </svg>
);

export const FinalReel: React.FC = () => {
  const f = useCurrentFrame();
  const driftX = noise2D("fx", f / 160, 0) * 6;
  const driftY = noise2D("fy", 0, f / 160) * 6;
  const breathe = 1 + Math.sin((f / BAR) * Math.PI) * 0.004; // 아주 느린 호흡

  return (
    <AbsoluteFill style={{ background: D.bg0, fontFamily: FONT_FAMILY, overflow: "hidden", wordBreak: "keep-all" }}>
      <AbsoluteFill style={{ background: `radial-gradient(110% 75% at 50% 42%, ${D.bg1} 0%, ${D.bg0} 72%)` }} />
      <AbsoluteFill style={{ transform: `translate(${driftX}px, ${driftY}px) scale(${breathe})` }}>
        <Opening f={f} />
        <HomeAndMorning f={f} />
        <Tomorrow f={f} />
        <Market f={f} />
        <Growth f={f} />
        <Risk f={f} />
        <Entrust f={f} />
        <Hanja f={f} />
        <Finale f={f} />
        <CopyLayer f={f} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(90% 70% at 50% 50%, transparent 55%, #000000cc 100%)", pointerEvents: "none" }} />
      <Grain f={f} />
      <Audio
        src={staticFile("trust/bgm_pulse.mp3")}
        volume={(fr) => interpolate(fr, [0, FINAL_DURATION - 70, FINAL_DURATION - 2], [0.8, 0.8, 0], cl)}
      />
    </AbsoluteFill>
  );
};

const Grain: React.FC<{ f: number }> = ({ f }) => {
  const seed = Math.floor(f / 2) % 40;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: 0.045 }}>
      <svg width="100%" height="100%">
        <filter id={`fg${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#fg${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

// ── 카피: 마디 강박에 천천히 떠오름 ──
const CopyLayer: React.FC<{ f: number }> = ({ f }) => (
  <>
    {COPY.map((c, i) => {
      const s = bar(c.s);
      const e = bar(c.e);
      if (f < s - 2 || f > e + 2) return null;
      const o = window_(f, s, e, 26, 22);
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 90,
            right: 90,
            top: 1180,
            textAlign: "center",
            fontSize: 66,
            fontWeight: 600,
            lineHeight: 1.5,
            letterSpacing: "-0.02em",
            color: D.ivory,
            whiteSpace: "pre-line",
            opacity: o,
            transform: `translateY(${(1 - ramp(f, s, 30)) * 24}px)`,
          }}
        >
          {c.text}
        </div>
      );
    })}
  </>
);

// ── 마디 0: 로고가 천천히 모여 맞물림 ──
const Opening: React.FC<{ f: number }> = ({ f }) => {
  const e = bar(1);
  if (f > e + 4) return null;
  const lock = ramp(f, 0, 34);
  const o = ramp(f, 0, 10) * (1 - ramp(f, e - 14, 14));
  return (
    <Center style={{ opacity: o }}>
      <Mark size={460} spread={(1 - lock) * 22} glow={10} />
    </Center>
  );
};

// ── 마디 1~5: 정사각 프레임(집) → 떠오르는 원(아침) ──
const HomeAndMorning: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(1);
  const e = bar(5);
  if (f < s - 2 || f > e + 2) return null;
  const sq = ramp(f, s, 40);
  const sun = ramp(f, bar(3), 50);
  const o = window_(f, s, e, 20, 20);
  const per = 4 * 360;
  return (
    <Stage o={o}>
      <svg width={600} height={600} viewBox="-300 -300 600 600" style={{ overflow: "visible" }}>
        {/* 지평선 */}
        <line x1={-260 * sun} y1={110} x2={260 * sun} y2={110} stroke={C.teal} strokeWidth={3} opacity={0.8} />
        {/* 떠오르는 원 */}
        <clipPath id="above">
          <rect x={-300} y={-300} width={600} height={410} />
        </clipPath>
        <circle cx={0} cy={interpolate(sun, [0, 1], [260, 40])} r={110} fill={C.navy} opacity={sun * 0.9} clipPath="url(#above)" />
        {/* 정사각 프레임: 선이 그려짐 */}
        <rect
          x={-180}
          y={-180}
          width={360}
          height={360}
          fill="none"
          stroke={D.ivory}
          strokeWidth={4}
          strokeDasharray={per}
          strokeDashoffset={per * (1 - sq)}
          opacity={1 - sun * 0.55}
        />
      </svg>
    </Stage>
  );
};

// ── 마디 5~7.5: 45° 브랜드 띠가 마디마다 한 줄씩 앞으로 ──
const Tomorrow: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(5);
  const e = bar(7.5);
  if (f < s - 2 || f > e + 2) return null;
  const o = window_(f, s, e, 20, 20);
  return (
    <Stage o={o}>
      <div style={{ position: "relative", width: 700, height: 700 }}>
        {STRIPES.map((c, i) => {
          const p = ramp(f, s + i * 14, 40);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 350 - 18 + (i - 2.5) * 70,
                top: 0,
                width: 36,
                height: 700,
                background: `linear-gradient(180deg, transparent, ${c} 30%, ${c} 70%, transparent)`,
                transform: `rotate(45deg) scaleY(${p})`,
                opacity: 0.85,
              }}
            />
          );
        })}
      </div>
    </Stage>
  );
};

// ── 마디 7.5~9: 타일 격자가 천천히 물결처럼 밝기만 변함 (시장은 매일 달라진다) ──
const Market: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(7.5);
  const e = bar(9);
  if (f < s - 2 || f > e + 2) return null;
  const o = window_(f, s, e, 20, 20);
  const n = 7;
  const cell = 70;
  const gap = 12;
  return (
    <Stage o={o}>
      <div style={{ position: "relative", width: n * cell + (n - 1) * gap, height: n * cell + (n - 1) * gap }}>
        {Array.from({ length: n * n }).map((_, i) => {
          const x = i % n;
          const y = Math.floor(i / n);
          const wave = 0.5 + 0.5 * Math.sin((f - s) / 18 - (x + y) * 0.55);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x * (cell + gap),
                top: y * (cell + gap),
                width: cell,
                height: cell,
                borderRadius: 4,
                background: wave > 0.6 ? C.teal : D.dim,
                opacity: 0.25 + wave * 0.6,
              }}
            />
          );
        })}
      </div>
    </Stage>
  );
};

// ── 마디 9~11: 세로 막대가 천천히 자람 (오래 성장할 힘) ──
const Growth: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(9);
  const e = bar(11);
  if (f < s - 2 || f > e + 2) return null;
  const o = window_(f, s, e, 20, 20);
  const hs = [0.35, 0.5, 0.62, 0.78, 0.9, 1];
  return (
    <Stage o={o}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 28, height: 520 }}>
        {hs.map((h, i) => {
          const p = ramp(f, s + i * 10, 70);
          return <div key={i} style={{ width: 54, height: 520 * h * p, background: `linear-gradient(0deg, ${STRIPES[i]}33, ${STRIPES[i]})`, borderRadius: "4px 4px 0 0" }} />;
        })}
      </div>
    </Stage>
  );
};

// ── 마디 11~13: 위험까지 함께 — 사각형 두 개가 천천히 45° 기울어 균형을 이룸 ──
const Risk: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(11);
  const e = bar(13);
  if (f < s - 2 || f > e + 2) return null;
  const o = window_(f, s, e, 20, 20);
  const r = ramp(f, s + 10, 60);
  return (
    <Stage o={o}>
      <div style={{ position: "relative", width: 600, height: 600, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", width: 380, height: 380, border: `3px solid ${C.green}`, transform: `rotate(${r * 45}deg)` }} />
        <div style={{ position: "absolute", width: 380, height: 380, border: `3px solid ${C.navy}`, transform: `rotate(${-r * 45 + 90}deg) scale(${0.82 + 0.18 * r})` }} />
        <div style={{ position: "absolute", width: 14, height: 14, borderRadius: 7, background: D.ivory, opacity: r }} />
      </div>
    </Stage>
  );
};

// ── 마디 13~17: 로고 두 조각이 천천히 다가와 맞물림 (맡김 → 책임) ──
const Entrust: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(13);
  const e = bar(17);
  if (f < s - 2 || f > e + 2) return null;
  const o = window_(f, s, e, 24, 20);
  const near = ramp(f, s, bar(2) + 20);
  const lock = ramp(f, bar(15), 40);
  return (
    <Stage o={o}>
      <Mark size={460} spread={interpolate(near, [0, 1], [46, 14]) * (1 - lock)} top={lock > 0.5 ? D.ivory : C.teal} bot={D.ivory} glow={lock * 14} />
    </Stage>
  );
};

// ── 마디 17~19: 큰 대(大), 믿을 신(信) — 빛 효과 없이 담백하게 ──
const Hanja: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(17);
  const e = bar(19);
  if (f < s - 2 || f > e + 2) return null;
  const o = window_(f, s, e, 24, 20);
  const a = ramp(f, s, 30);
  const b2 = ramp(f, s + Math.round(BAR), 30);
  const Char: React.FC<{ ch: string; label: string; p: number; color: string }> = ({ ch, label, p, color }) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 400, opacity: p }}>
      <div style={{ fontFamily: SERIF, fontSize: 340, fontWeight: 700, lineHeight: 1, color: D.ivory }}>{ch}</div>
      <div style={{ marginTop: 34, height: 2, width: 160, background: color }} />
      <div style={{ marginTop: 24, fontSize: 56, fontWeight: 600, color: "#C9D2DA", letterSpacing: "0.2em" }}>{label}</div>
    </div>
  );
  return (
    <Center style={{ opacity: o }}>
      <div style={{ display: "flex", transform: `translateX(${interpolate(b2, [0, 1], [200, 0])}px)` }}>
        <Char ch="大" label="큰 대" p={a} color={C.navy} />
        <Char ch="信" label="믿을 신" p={b2} color={C.teal} />
      </div>
    </Center>
  );
};

// ── 마디 19~22: 로고 + 대신자산운용, 여백 ──
const Finale: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(19);
  if (f < s - 2) return null;
  const o = ramp(f, s, 30);
  const word = ramp(f, s + 30, 36);
  const line = ramp(f, s + 60, 40);
  return (
    <Center style={{ opacity: o }}>
      {STRIPES.map((c, i) => {
        const p = ramp(f, s + 20 + i * 4, 50);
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
        <Mark size={400} glow={8} />
        <div style={{ marginTop: 36, opacity: word, transform: `translateY(${(1 - word) * 16}px)` }}>
          <Wordmark color={D.ivory} sub={D.steel} scale={1.3} />
        </div>
        <div style={{ marginTop: 48, width: 480 * line, height: 2, background: `linear-gradient(90deg, ${C.navy}, ${C.teal}, ${C.green})` }} />
      </div>
    </Center>
  );
};
