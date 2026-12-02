import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { noise2D } from "@remotion/noise";
import { FONT_FAMILY } from "../fonts";
import { C, STRIPES } from "../daishin/brand";
import { BOTTOM_PIECE, TOP_PIECE, Wordmark } from "../daishin/Logo";
import { SERIF } from "../trust/TrustReel";

// ─── 박자 격자: 'Upbeat Inspiration' 드롭(33.0267s)부터, 120.06BPM → 1박 14.99프레임 ───
const BEAT = (60 / 120.06) * 30;
export const PULSE_DURATION = 900; // 15마디 = 30초
const b = (k: number) => Math.round(k * BEAT); // k번째 박의 프레임
const bar = (n: number) => b(n * 4);

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1); // 빠르게 터지고 길게 감속 (고급스러운 느낌)
const ramp = (f: number, a: number, d: number, from = 0, to = 1, e = ease) => interpolate(f, [a, a + d], [from, to], { ...cl, easing: e });
// 박마다 튀는 감쇠 엔벨로프
const hit = (f: number, at: number, decay = 7) => (f >= at ? Math.exp(-(f - at) / decay) : 0);
const lastBeat = (f: number) => Math.floor(f / BEAT);

// 어두운 팔레트 + 대신 대표색 포인트
const D = {
  bg0: "#05070A",
  bg1: "#0A1520",
  line: "#1C2630",
  steel: "#8A97A3",
  ivory: "#EEF1F3",
};

const Piece: React.FC<{ d: string; fill: string; glow?: number }> = ({ d, fill, glow = 0 }) => (
  <path d={d} fill={fill} style={{ filter: glow ? `drop-shadow(0 0 ${glow}px ${C.teal})` : undefined }} />
);

// 로고 심벌 (40x40 그리드) — 조각 분리/회전 제어
const Mark: React.FC<{
  size: number;
  topFill?: string;
  botFill?: string;
  spread?: number;
  rotTop?: number;
  rotBot?: number;
  glow?: number;
  style?: React.CSSProperties;
}> = ({ size, topFill = D.ivory, botFill = D.ivory, spread = 0, rotTop = 0, rotBot = 0, glow = 0, style }) => (
  <svg width={size} height={size} viewBox="-20 -20 80 80" style={{ overflow: "visible", ...style }}>
    <g transform={`translate(${-spread * 0.7} ${-spread}) rotate(${rotTop} 20 20)`}>
      <Piece d={TOP_PIECE} fill={topFill} glow={glow} />
    </g>
    <g transform={`translate(${spread * 0.7} ${spread}) rotate(${rotBot} 20 20)`}>
      <Piece d={BOTTOM_PIECE} fill={botFill} glow={glow} />
    </g>
  </svg>
);

export const PulseReel: React.FC = () => {
  const f = useCurrentFrame();
  const k = lastBeat(f);
  const kickAt = b(k);
  const kick = hit(f, kickAt, 6);
  const barNo = Math.floor(f / bar(1));

  // 화면 전체: 킥마다 미세한 줌 펌프 + 천천히 흐르는 카메라
  const pump = 1 + kick * 0.018;
  const driftX = noise2D("dx", f / 120, 0) * 10;
  const driftY = noise2D("dy", 0, f / 120) * 10;
  const tiltZ = noise2D("dz", f / 200, 3) * 0.6;

  // 배경: 마디마다 아주 어두운 남색 ↔ 먹색으로 숨쉬기
  const bgMix = 0.5 + 0.5 * Math.sin((f / bar(2)) * Math.PI * 2);
  const accentByBar = STRIPES[barNo % STRIPES.length];

  return (
    <AbsoluteFill style={{ background: D.bg0, fontFamily: FONT_FAMILY, overflow: "hidden" }}>
      {/* 배경 그라데이션 + 비네트 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 80% at 50% 45%, ${bgMix > 0.5 ? D.bg1 : "#0B0F14"} 0%, ${D.bg0} 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          transform: `translate(${driftX}px, ${driftY}px) scale(${pump}) rotate(${tiltZ}deg)`,
        }}
      >
        {/* 얇은 기준선 격자 (고급스러운 설계도 느낌) */}
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.55 }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={`v${i}`} x1={60 + i * 120} y1={0} x2={60 + i * 120} y2={1920} stroke={D.line} strokeWidth={1} />
          ))}
          {Array.from({ length: 16 }).map((_, i) => (
            <line key={`h${i}`} x1={0} y1={60 + i * 120} x2={1080} y2={60 + i * 120} stroke={D.line} strokeWidth={1} />
          ))}
        </svg>

        <Scene0 f={f} />
        <SceneStripes f={f} />
        <SceneGrid f={f} />
        <SceneRings f={f} />
        <SceneHanja f={f} />
        <SceneTrust f={f} />
        <SceneOrbit f={f} />
        <SceneFinale f={f} accent={accentByBar} />
      </AbsoluteFill>

      {/* 비네트 + 그레인 */}
      <AbsoluteFill style={{ background: "radial-gradient(90% 70% at 50% 50%, transparent 55%, #000000cc 100%)", pointerEvents: "none" }} />
      <Grain f={f} />

      <Audio
        src={staticFile("trust/bgm_pulse.mp3")}
        volume={(fr) => interpolate(fr, [0, PULSE_DURATION - 50, PULSE_DURATION - 2], [0.95, 0.95, 0], cl)}
      />
    </AbsoluteFill>
  );
};

const Grain: React.FC<{ f: number }> = ({ f }) => {
  const seed = Math.floor(f / 2) % 40;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: 0.05 }}>
      <svg width="100%" height="100%">
        <filter id={`pg${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#pg${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", ...style }}>{children}</AbsoluteFill>
);

// ── 마디 0: 첫 프레임 쾅 — 로고 두 조각이 멀리서 날아와 맞물림 + 충격파 ──
const Scene0: React.FC<{ f: number }> = ({ f }) => {
  if (f >= bar(1) + 10) return null;
  const lock = ramp(f, 0, 8);
  const ring = ramp(f, 0, 26, 0, 1, Easing.out(Easing.cubic));
  const out = ramp(f, bar(1) - 6, 14);
  const lines = [1, 2, 3].map((i) => ramp(f, b(i), 8));
  return (
    <Center style={{ opacity: 1 - out }}>
      <div
        style={{
          position: "absolute",
          width: 1400 * ring,
          height: 1400 * ring,
          borderRadius: "50%",
          border: `${3 + 10 * (1 - ring)}px solid ${C.teal}`,
          opacity: 1 - ring,
        }}
      />
      {/* 박 2·3·4: 45° 얇은 빛선 3개 */}
      {lines.map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 1700 * p,
            height: 4,
            background: [C.navy, C.teal, C.green][i],
            transform: `rotate(-45deg) translateY(${(i - 1) * 260}px)`,
            boxShadow: `0 0 18px ${[C.navy, C.teal, C.green][i]}`,
            opacity: 1 - out,
          }}
        />
      ))}
      <Mark size={520} spread={(1 - lock) * 70} rotTop={(1 - lock) * -45} rotBot={(1 - lock) * -45} glow={hit(f, 0, 10) * 30} style={{ transform: `scale(${1 - out * 0.7})` }} />
    </Center>
  );
};

// ── 마디 1~2: 브랜드 사선 띠가 박마다 한 줄씩 화면을 가름 → 빛기둥으로 접힘 ──
const SceneStripes: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(1);
  const e = bar(3);
  if (f < s - 2 || f > e + 12) return null;
  const fold = ramp(f, bar(2) + b(2), 20);
  const out = ramp(f, e - 4, 14);
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      {STRIPES.map((c, i) => {
        const at = s + b(i); // 박마다 하나씩 (6박)
        const p = ramp(f, at, 10);
        const w = interpolate(fold, [0, 1], [120, 34]);
        const x = interpolate(fold, [0, 1], [-330 + i * 132, -150 + i * 60]);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 540 + x - w / 2,
              top: -400,
              width: w,
              height: 2720,
              background: `linear-gradient(180deg, transparent, ${c} 35%, ${c} 65%, transparent)`,
              transform: `rotate(${interpolate(fold, [0, 1], [45, 0])}deg) scaleY(${p})`,
              transformOrigin: "50% 50%",
              opacity: 0.9,
              boxShadow: `0 0 ${30 + hit(f, at, 8) * 60}px ${c}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ── 마디 3~4: 사각 타일 격자가 박마다 사선 물결로 점등 → 로고 실루엣 ──
const SceneGrid: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(3);
  const e = bar(5);
  if (f < s - 2 || f > e + 12) return null;
  const cols = 9;
  const rows = 9;
  const cell = 92;
  const gap = 12;
  const total = cols * cell + (cols - 1) * gap;
  const formLogo = ramp(f, bar(4), 18);
  const out = ramp(f, e - 4, 14);
  // 로고 실루엣 판정 (40 그리드를 9칸으로 샘플)
  const inTop = (x: number, y: number) => (y < 13 && x + y > 13) || (x >= 27 && y < 25);
  const inBot = (x: number, y: number) => (x < 13 && y >= 15) || (y >= 27 && x + y < 67);
  return (
    <Center style={{ opacity: 1 - out }}>
      <div style={{ position: "relative", width: total, height: total, transform: `perspective(1600px) rotateX(${interpolate(formLogo, [0, 1], [18, 0])}deg)` }}>
        {Array.from({ length: cols * rows }).map((_, i) => {
          const cx = i % cols;
          const cy = Math.floor(i / cols);
          const gx = ((cx + 0.5) / cols) * 40;
          const gy = ((cy + 0.5) / rows) * 40;
          const diag = cx + cy; // 사선 물결
          const appear = ramp(f, s + diag * 1.4, 10);
          const beatIdx = Math.floor((f - s) / BEAT);
          const wave = beatIdx >= 0 && beatIdx < 4 ? hit(f, s + b(beatIdx) + Math.abs(diag - beatIdx * 4) * 1.2, 6) : 0;
          const top = inTop(gx, gy);
          const bot = inBot(gx, gy);
          const inLogo = top || bot;
          const col = inLogo ? (top ? C.teal : C.navy) : D.line;
          const lit = interpolate(formLogo, [0, 1], [wave, inLogo ? 1 : 0.08]);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: cx * (cell + gap),
                top: cy * (cell + gap),
                width: cell,
                height: cell,
                borderRadius: 6,
                background: lit > 0.05 ? col : "#10171E",
                opacity: appear * (0.25 + 0.75 * Math.max(lit, 0.15)),
                transform: `scale(${appear * (1 - 0.15 * (1 - Math.max(lit, formLogo)))}) rotate(${(1 - appear) * 45}deg)`,
                boxShadow: lit > 0.3 ? `0 0 ${24 * lit}px ${col}` : "none",
              }}
            />
          );
        })}
      </div>
    </Center>
  );
};

// ── 마디 5: 킥마다 동심원, 2·4박에 사각이 45° 회전 ──
const SceneRings: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(5);
  const e = bar(6);
  if (f < s - 2 || f > e + 12) return null;
  const out = ramp(f, e - 4, 14);
  const k = Math.max(0, Math.floor((f - s) / BEAT));
  const snaps = [1, 3].filter((x) => f >= s + b(x)).length;
  return (
    <Center style={{ opacity: 1 - out }}>
      {[0, 1, 2, 3].map((i) => {
        const at = s + b(i);
        const p = ramp(f, at, 26, 0, 1, Easing.out(Easing.quad));
        return f >= at ? (
          <div
            key={i}
            style={{
              position: "absolute",
              width: 200 + 1100 * p,
              height: 200 + 1100 * p,
              borderRadius: "50%",
              border: `2px solid ${STRIPES[i + 1]}`,
              opacity: (1 - p) * 0.9,
            }}
          />
        ) : null;
      })}
      <div
        style={{
          width: 360,
          height: 360,
          border: `3px solid ${D.ivory}`,
          transform: `rotate(${snaps * 45 + ramp(f, s + b(snaps === 2 ? 3 : 1), 10) * 0}deg) scale(${1 + hit(f, s + b(k), 6) * 0.08})`,
          transition: "none",
          boxShadow: `0 0 40px ${C.teal}55, inset 0 0 40px ${C.teal}33`,
        }}
      />
      <div style={{ position: "absolute", width: 90, height: 90, background: C.teal, transform: `rotate(45deg) scale(${0.6 + hit(f, s + b(k), 6) * 0.6})`, boxShadow: `0 0 60px ${C.teal}` }} />
    </Center>
  );
};

// ── 마디 6~7: 大 (강박) → 信 (다음 마디 강박) — 웅장한 명조 + 빛 스윕 ──
const SceneHanja: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(6);
  const e = bar(8);
  if (f < s - 2 || f > e + 12) return null;
  const a = ramp(f, s, 14);
  const bb = ramp(f, bar(7), 14);
  const out = ramp(f, e - 4, 14);
  const sweep = (at: number) => interpolate(f, [at, at + 30], [-600, 600], cl);
  const Char: React.FC<{ ch: string; p: number; at: number; label: string; color: string }> = ({ ch, p, at, label, color }) => (
    <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", width: 420, opacity: p }}>
      <div
        style={{
          fontFamily: SERIF,
          fontSize: 400,
          lineHeight: 1,
          fontWeight: 700,
          color: D.ivory,
          transform: `scale(${interpolate(p, [0, 1], [1.4, 1])})`,
          filter: `blur(${(1 - p) * 16}px)`,
          textShadow: `0 0 ${20 + hit(f, at, 10) * 60}px ${color}88`,
          WebkitMaskImage: `linear-gradient(100deg, #000 0%, #000 100%)`,
        }}
      >
        {ch}
      </div>
      {/* 빛 스윕 */}
      <div
        style={{
          position: "absolute",
          top: 0,
          width: 140,
          height: 420,
          background: "linear-gradient(90deg, transparent, #ffffff55, transparent)",
          transform: `translateX(${sweep(at)}px) skewX(-20deg)`,
          mixBlendMode: "screen",
        }}
      />
      <div style={{ marginTop: 34, height: 3, width: 220 * p, background: color, boxShadow: `0 0 16px ${color}` }} />
      <div style={{ marginTop: 26, fontSize: 52, fontWeight: 600, color: D.steel, letterSpacing: "0.3em", opacity: ramp(f, at + b(1), 12) }}>{label}</div>
    </div>
  );
  return (
    <Center style={{ opacity: 1 - out }}>
      <div style={{ display: "flex", gap: 0, transform: `translateX(${interpolate(bb, [0, 1], [210, 0])}px)` }}>
        <Char ch="大" p={a} at={s} label="큰 대" color={C.navy} />
        <Char ch="信" p={bb} at={bar(7)} label="믿을 신" color={C.teal} />
      </div>
    </Center>
  );
};

// ── 마디 8: 큰 믿음 — 박마다 가로선이 펼쳐짐 ──
const SceneTrust: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(8);
  const e = bar(9);
  if (f < s - 2 || f > e + 12) return null;
  const out = ramp(f, e - 4, 14);
  const word = ramp(f, s, 16);
  return (
    <Center style={{ opacity: 1 - out }}>
      {[0, 1, 2, 3].map((i) => {
        const p = ramp(f, s + b(i), 14);
        const y = (i < 2 ? -1 : 1) * (150 + (i % 2) * 70);
        return <div key={i} style={{ position: "absolute", top: 960 + y, width: 900 * p, height: 2, background: STRIPES[[0, 2, 3, 5][i]], boxShadow: `0 0 12px ${STRIPES[[0, 2, 3, 5][i]]}` }} />;
      })}
      <div
        style={{
          fontSize: 150,
          fontWeight: 800,
          color: D.ivory,
          letterSpacing: interpolate(word, [0, 1], [0.5, 0.06]) + "em",
          opacity: word,
          filter: `blur(${(1 - word) * 10}px)`,
          textShadow: `0 0 40px ${C.teal}55`,
        }}
      >
        큰 믿음
      </div>
    </Center>
  );
};

// ── 마디 9~11: 로고 두 조각이 박마다 90°씩 '딸깍' 회전하며 공전 → 사선 띠가 모서리에서 모임 ──
const SceneOrbit: React.FC<{ f: number }> = ({ f }) => {
  const s = bar(9);
  const e = bar(12);
  if (f < s - 2 || f > e + 12) return null;
  const k = Math.max(0, Math.floor((f - s) / BEAT));
  const step = (i: number) => {
    const at = s + b(i);
    return ramp(f, at, 9, 0, 1, Easing.bezier(0.2, 1.6, 0.4, 1));
  };
  let rot = 0;
  for (let i = 0; i <= k; i++) rot += 90 * step(i);
  const spread = interpolate(f, [s, bar(11)], [26, 10], cl) * (1 - ramp(f, bar(11) + b(2), 10));
  const out = ramp(f, e - 4, 10);
  const colors = [C.navy, C.teal, C.green, C.blue];
  const corner = ramp(f, bar(11), 30);
  return (
    <Center style={{ opacity: 1 - out }}>
      {/* 모서리에서 들어오는 사선 띠 */}
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 2600,
            height: 70,
            background: STRIPES[i + 1],
            opacity: 0.85 * corner,
            transform: `rotate(${i % 2 ? 45 : -45}deg) translateY(${(i < 2 ? -1 : 1) * interpolate(corner, [0, 1], [1400, 520])}px)`,
            boxShadow: `0 0 30px ${STRIPES[i + 1]}`,
          }}
        />
      ))}
      <div style={{ transform: `perspective(1400px) rotateX(${noise2D("ox", f / 60, 0) * 10}deg) rotateY(${noise2D("oy", 0, f / 60) * 14}deg) rotate(${rot}deg)` }}>
        <Mark
          size={560}
          spread={spread}
          topFill={colors[k % 4]}
          botFill={D.ivory}
          glow={hit(f, s + b(k), 8) * 26}
        />
      </div>
    </Center>
  );
};

// ── 마디 12~14: 피날레 — 빛 폭발 후 로고 + 사명, 여백 ──
const SceneFinale: React.FC<{ f: number; accent: string }> = ({ f }) => {
  const s = bar(12);
  if (f < s - 2) return null;
  const burst = ramp(f, s, 30, 0, 1, Easing.out(Easing.cubic));
  const lock = ramp(f, s, 10);
  const word = ramp(f, s + b(2), 22);
  const line = ramp(f, s + b(4), 24);
  const tag = ramp(f, s + b(6), 20);
  const shimmer = interpolate(f, [s + b(8), s + b(8) + 40], [-700, 700], cl);
  return (
    <Center>
      <div
        style={{
          position: "absolute",
          width: 1600 * burst,
          height: 1600 * burst,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${C.teal}55 0%, ${C.navy}22 40%, transparent 70%)`,
          opacity: 1 - burst * 0.7,
        }}
      />
      {/* 우하단 브랜드 띠 (모서리 포인트) */}
      {STRIPES.map((c, i) => {
        const p = ramp(f, s + b(1) + i * 2, 18);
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
              opacity: 0.92,
              transform: `rotate(45deg) translateY(${(1 - p) * 1100}px)`,
              transformOrigin: "top left",
              boxShadow: `0 0 20px ${c}88`,
            }}
          />
        );
      })}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: -80 }}>
        <div style={{ position: "relative" }}>
          <Mark size={420} spread={(1 - lock) * 40} glow={hit(f, s, 14) * 40} />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(100deg, transparent 40%, #ffffff66 50%, transparent 60%)",
              transform: `translateX(${shimmer}px)`,
              mixBlendMode: "screen",
            }}
          />
        </div>
        <div style={{ marginTop: 40, opacity: word, transform: `translateY(${(1 - word) * 20}px)` }}>
          <Wordmark color={D.ivory} sub={D.steel} scale={1.3} />
        </div>
        <div style={{ marginTop: 50, width: 520 * line, height: 2, background: `linear-gradient(90deg, ${C.navy}, ${C.teal}, ${C.green})` }} />
        <div style={{ marginTop: 34, fontSize: 40, fontWeight: 500, color: D.steel, letterSpacing: "0.35em", opacity: tag }}>
          <span style={{ fontFamily: SERIF }}>大信</span> · 큰 믿음
        </div>
      </div>
    </Center>
  );
};

