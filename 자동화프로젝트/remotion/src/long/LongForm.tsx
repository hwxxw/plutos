import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Mascot } from "../blue/Mascot";
import { P, bob, clamp, easeOut, lerp, pop, ramp, sway } from "../blue/theme";
import { buildTimeline, TScene } from "./script";

// ─────────────────────────────────────────────────────────────
// 유튜브 롱폼 (1920×1080) — 파란 한 톤 종이 스타일, 플루는 말없이 반응만.
// 위 0~900: 무대(그래프·카드·플루), 아래 900~1080: 남색 바닥 + 자막.
// 내용은 x 120~1560 안에, 진행자 플루는 오른쪽(x≈1730)에 — 서로 겹치지 않게.
// ─────────────────────────────────────────────────────────────
export const LW = 1920;
export const LH = 1080;
const FL = 900; // 바닥선
const TL = buildTimeline();
export const LONG_DURATION = TL.total;

const F = FONT_FAMILY;
const txt = (size: number, weight = 900, color: string = P.ink): React.CSSProperties => ({ fontFamily: F, fontSize: size, fontWeight: weight, color, letterSpacing: "-0.03em", whiteSpace: "nowrap" });
const mk = (m: number[], i: number, fallback: number) => (m[i] !== undefined ? m[i] : fallback);
type SP = { lf: number; dur: number; p: Record<string, unknown>; m: number[]; f: number };

// ── 공통 소품 ──
const Title: React.FC<{ text: string; lf: number; x?: number; y?: number }> = ({ text, lf, x = 120, y = 70 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: ramp(lf, 2, 10), transform: `translateY(${(1 - ramp(lf, 2, 14, easeOut)) * 20}px)` }}>
    <div style={{ ...txt(46, 900, P.ink) }}>{text}</div>
    <div style={{ height: 8, width: 120 * ramp(lf, 8, 16, easeOut), background: P.b600, borderRadius: 4, marginTop: 10 }} />
  </div>
);
const Pill: React.FC<{ x: number; y: number; text: string; s: number; dark?: boolean; size?: number; rot?: number; f: number }> = ({ x, y, text, s, dark, size = 40, rot = 0, f }) =>
  s > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y + bob(f, x, 3, 60), transform: `translate(-50%,-50%) rotate(${rot + sway(f, x, 1.5, 70)}deg) scale(${s})`, background: dark ? P.b900 : P.b600, color: P.white, borderRadius: 60, padding: "10px 30px 14px", ...txt(size, 900, P.white) }}>{text}</div>
  ) : null;
const Card: React.FC<{ x: number; y: number; w: number; h: number; s?: number; rot?: number; children?: React.ReactNode; dark?: boolean; f: number; seed?: number }> = ({ x, y, w, h, s = 1, rot = 0, children, dark, f, seed = 0 }) =>
  s > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y + bob(f, seed + x, 3, 70), width: w, height: h, transform: `rotate(${rot + sway(f, seed + y, 0.6, 90)}deg) scale(${s})`, transformOrigin: "50% 50%", background: dark ? P.b900 : P.white, borderRadius: 26, boxShadow: `0 10px 0 ${P.b900}1f`, boxSizing: "border-box" }}>{children}</div>
  ) : null;
const Coin: React.FC<{ x: number; y: number; r?: number; s?: number; rot?: number }> = ({ x, y, r = 22, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <ellipse rx={r} ry={r} fill={P.b300} stroke={P.b800} strokeWidth={4} />
    <text y={r * 0.38} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={r * 1.05} fill={P.b800}>$</text>
  </g>
);
// 실제 로고(위키미디어 공용, public/logos/CREDITS.md) — 글자 이름으로 찾는다
const LOGO: Record<string, string> = { 엔비디아: "nvidia", 안트로픽: "anthropic", SK하이닉스: "skhynix", 삼성전자: "samsung", 나스닥: "nasdaq", ChatGPT: "chatgpt" };
const logoOf = (name: string) => Object.keys(LOGO).find((k) => name.includes(k));
const Logo: React.FC<{ k: string; w: number; h: number; style?: React.CSSProperties }> = ({ k, w, h, style }) => (
  <Img src={staticFile(`logos/${LOGO[k] ?? k}.svg`)} style={{ width: w, height: h, objectFit: "contain", display: "block", ...style }} />
);
const LogoChip: React.FC<{ k: string; x: number; y: number; w: number; h: number; s: number; f: number; rot?: number }> = ({ k, x, y, w, h, s, f, rot = 0 }) =>
  s > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y + bob(f, x, 3, 60), transform: `translate(-50%,-50%) rotate(${rot + sway(f, x, 1.5, 70)}deg) scale(${s})`, background: P.white, borderRadius: 22, padding: "14px 26px", boxShadow: `0 8px 0 ${P.b900}22`, border: `4px solid ${P.b200}` }}>
      <Logo k={k} w={w} h={h} />
    </div>
  ) : null;
const fmt = (v: number) => (v >= 1000 ? Math.round(v).toLocaleString("en-US") : v % 1 ? v.toFixed(1) : String(Math.round(v)));

// 진행자 플루 반응
type Mood = "up" | "down" | "shock" | "think" | "happy" | "look";
// 리액션: 대사에 r(생각 풍선 글)이 붙은 문장에서 플루가 펄쩍/움찔하며 속마음을 띄운다
export const REACT_LEN = 78;
type React_ = { rlf: number; text: string; rm: string };
const Host: React.FC<{ f: number; lf: number; mood: Mood; x?: number; h?: number; react?: React_ }> = ({ f, lf, mood: baseMood, x = 1735, h = 230, react }) => {
  const enter = ramp(lf, 0, 14, easeOut);
  const r = react && react.rlf >= 0 && react.rlf < REACT_LEN ? react : undefined;
  const rm = r?.rm;
  const mood: Mood = rm === "shock" ? "shock" : rm === "sad" ? "down" : rm === "happy" ? "happy" : rm === "think" ? "think" : baseMood;
  const rl = r ? r.rlf : 999;
  // 리액션 몸짓: 놀람=펄쩍 뛰고 부르르, 기쁨=통통 두 번, 슬픔=찌그러짐, 생각=갸웃
  const jump = rm === "shock" ? Math.max(0, Math.sin(clamp(rl / 14) * Math.PI)) * 70 : rm === "happy" ? Math.abs(Math.sin(clamp(rl / 30) * Math.PI * 2)) * 40 : 0;
  const hp = !r && (mood === "up" || mood === "happy") ? Math.max(0, Math.sin((lf - 20) * 0.25)) * (lf > 20 && lf < 60 ? 30 : 0) : 0;
  const squash = rm === "sad" ? -0.12 * fadeWin(rl, 4, REACT_LEN - 6) : rm === "shock" && rl > 12 && rl < 20 ? 0.15 : 0;
  const ml = r ? rl : lf - 18;
  return (
    <>
      <Mascot
        x={x + (1 - enter) * 260}
        y={FL}
        h={h}
        seed={1}
        color="blue"
        look={mood === "look" || mood === "think" ? { x: -1, y: -0.4 } : mood === "down" ? { x: -1, y: 0.3 } : r && rm === "shock" ? { x: 0, y: 0 } : { x: -0.9, y: -0.6 }}
        lift={hp + jump}
        squash={squash}
        wide={mood === "shock" || mood === "down" ? fadeIn(r ? rl : lf, r ? 2 : 16) : 0}
        happy={mood === "happy" || (mood === "up" && lf > 30) ? 1 : 0}
        armUp={mood === "up" || mood === "happy" || (r && rm === "shock" && rl < 30) ? 0.8 : 0}
        armLUp={r && rm === "shock" && rl < 30 ? 0.8 : 0}
        tilt={mood === "think" ? 8 + (r ? Math.sin(rl * 0.15) * 4 : 0) : 0}
        shake={mood === "shock" ? fadeWin(ml, r ? 14 : 16, r ? 44 : 40) * (r ? 0.9 : 0.5) : 0}
        emote={r ? undefined : mood === "up" ? "spark" : mood === "down" ? "sweat" : mood === "shock" ? "!!" : mood === "think" ? "?" : mood === "happy" ? "heart" : undefined}
        emoteT={lf - 18}
        motion={(fr) => ({ x: x + (1 - ramp(fr - (f - lf), 0, 14, easeOut)) * 260, y: FL })}
      />
      {r ? <ThoughtBubble rlf={r.rlf} text={r.text} rm={r.rm} f={f} hx={x} headY={FL - h - jump} /> : null}
    </>
  );
};

// 생각 풍선: 화면 오른쪽 끝(1900)을 넘지 않게 x 1585~1895 안에
const ThoughtBubble: React.FC<{ rlf: number; text: string; rm: string; f: number; hx: number; headY: number }> = ({ rlf, text, rm, f, hx, headY }) => {
  const out = ramp(rlf, REACT_LEN - 10, 10);
  const s1 = pop(rlf, 2) * (1 - out);
  const s2 = pop(rlf, 5) * (1 - out);
  const s = pop(rlf, 8) * (1 - out);
  if (s1 < 0.01) return null;
  const lines = text.split("\n");
  const cx = 1738;
  const cy = 470 + bob(f, 7, 6, 50);
  const W = 256;
  const maxLen = Math.max(...lines.map((l) => [...l].length));
  const fs = Math.min(lines.length > 1 ? 40 : 46, 226 / (maxLen * 0.92));
  const H = lines.length > 1 ? 150 : 110;
  const rot = sway(f, 3, 2.5, 46) + (rm === "shock" ? Math.sin(rlf * 1.3) * 3 * clamp(1 - rlf / 25) : 0);
  // 뭉게구름 테두리: 타원 둘레에 동그라미를 둘러 붙인다
  const puffs = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return { x: Math.cos(a) * (W / 2 - 18), y: Math.sin(a) * (H / 2 - 14), r: 30 + ((i * 7) % 3) * 4 + Math.sin(f * 0.12 + i) * 2 };
  });
  return (
    <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <circle cx={hx - 18} cy={headY - 26} r={10 * s1} fill={P.white} stroke={P.b300} strokeWidth={4} />
      <circle cx={hx - 4} cy={headY - 62} r={17 * s2} fill={P.white} stroke={P.b300} strokeWidth={4} />
      <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${s})`}>
        {puffs.map((p, i) => (
          <circle key={`o${i}`} cx={p.x} cy={p.y} r={p.r} fill={P.white} stroke={P.b300} strokeWidth={5} />
        ))}
        {puffs.map((p, i) => (
          <circle key={`i${i}`} cx={p.x} cy={p.y} r={p.r - 5} fill={P.white} />
        ))}
        <ellipse rx={W / 2 - 10} ry={H / 2 - 6} fill={P.white} />
        {lines.map((l, i) => (
          <text
            key={i}
            x={0}
            y={(i - (lines.length - 1) / 2) * fs * 1.18 + fs * 0.34 + Math.sin(f * 0.2 + i) * 1.5}
            textAnchor="middle"
            fontFamily={F}
            fontWeight={900}
            fontSize={fs}
            fill={rm === "shock" ? P.b700 : P.ink}
            letterSpacing="-0.03em"
          >
            {l}
          </text>
        ))}
      </g>
    </svg>
  );
};
const fadeIn = (lf: number, at: number) => ramp(lf, at, 8);
const fadeWin = (f: number, a: number, b: number, k = 6) => clamp(Math.min((f - a) / k, (b - f) / k));

// ─────────────────────────────────────────────────────────────
// 장면들
// ─────────────────────────────────────────────────────────────
const LineScene: React.FC<SP> = ({ lf, dur, p, f }) => {
  const pts = p.pts as [string, number][];
  const min = p.min as number;
  const max = p.max as number;
  const mood = (p.mood as string) ?? "down";
  const hi = (p.hi as number[]) ?? [];
  const X0 = 200;
  const X1 = 1500;
  const Y0 = 210;
  const Y1 = 790;
  const px = (i: number) => lerp(X0, X1, i / (pts.length - 1));
  const py = (v: number) => lerp(Y1, Y0, (v - min) / (max - min));
  const prog = ramp(lf, 10, Math.min(dur * 0.55, 130), Easing.inOut(Easing.cubic)) * (pts.length - 1);
  const seg: string[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (i <= prog) seg.push(`${i ? "L" : "M"}${px(i)},${py(pts[i][1])}`);
    else {
      const k = prog - (i - 1);
      if (k > 0) seg.push(`L${lerp(px(i - 1), px(i), k)},${lerp(py(pts[i - 1][1]), py(pts[i][1]), k)}`);
      break;
    }
  }
  const head = Math.min(Math.floor(prog), pts.length - 1);
  const k = prog - head;
  const hx = head < pts.length - 1 ? lerp(px(head), px(head + 1), k) : px(head);
  const hy = head < pts.length - 1 ? lerp(py(pts[head][1]), py(pts[head + 1][1]), k) : py(pts[head][1]);
  const ref = p.ref as { v: number; label: string } | undefined;
  const badge = p.badge as string | undefined;
  const done = prog >= pts.length - 1.001;
  const badgeS = pop(lf, 10 + Math.min(dur * 0.55, 130) + 4);
  const up = mood === "up";
  return (
    <>
      <Title text={p.title as string} lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={X0 - 40} x2={X1 + 40} y1={lerp(Y0, Y1, i / 4)} y2={lerp(Y0, Y1, i / 4)} stroke={P.b100} strokeWidth={3} />
        ))}
        {ref ? (
          <g opacity={ramp(lf, 6, 10)}>
            <line x1={X0 - 40} x2={X1 + 40} y1={py(ref.v)} y2={py(ref.v)} stroke={P.b900} strokeWidth={4} strokeDasharray="14 10" />
            <text x={X0 - 50} y={py(ref.v) + 10} textAnchor="end" fontFamily={F} fontWeight={900} fontSize={30} fill={P.b900}>{ref.label}</text>
          </g>
        ) : null}
        <path d={`${seg.join("")} L${hx},${Y1 + 10} L${X0},${Y1 + 10} Z`} fill={P.b100} opacity={0.6} />
        <path d={seg.join("")} fill="none" stroke={mood === "down" ? P.b900 : P.b600} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={hx} cy={hy} r={14 + Math.sin(f * 0.3) * 3} fill={P.b600} stroke={P.white} strokeWidth={5} />
        {pts.map(([lab, v], i) => {
          const s = pop(lf, 10 + (i / (pts.length - 1)) * Math.min(dur * 0.55, 130));
          const showV = hi.includes(i);
          return (
            <g key={i} opacity={clamp(s)}>
              {lab ? <text x={px(i)} y={Y1 + 58} textAnchor="middle" fontFamily={F} fontWeight={700} fontSize={28} fill={P.b700}>{lab}</text> : null}
              {showV ? (
                <g transform={`translate(${px(i)} ${py(v) + (i === 0 && !up ? -54 : up && i === pts.length - 1 ? -54 : i === 0 ? 56 : 56)}) scale(${s})`}>
                  <rect x={-86} y={-30} width={172} height={56} rx={16} fill={P.white} stroke={P.b600} strokeWidth={4} />
                  <text y={12} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={34} fill={P.ink}>{fmt(v)}</text>
                </g>
              ) : null}
            </g>
          );
        })}
        {p.bracket && done ? (
          <g opacity={ramp(lf, 140, 12)}>
            <path d={`M${X1 + 70},${py(pts[0][1])} L${X1 + 90},${py(pts[0][1])} L${X1 + 90},${py(pts[pts.length - 1][1])} L${X1 + 70},${py(pts[pts.length - 1][1])}`} stroke={P.b600} strokeWidth={6} fill="none" />
          </g>
        ) : null}
      </svg>
      {badge ? <Pill x={up ? 520 : 1260} y={up ? 260 : 250} text={badge} s={badgeS} dark={!up} size={44} rot={up ? -3 : 3} f={f} /> : null}
    </>
  );
};

const BarsScene: React.FC<SP> = ({ lf, p, f }) => {
  const bars = p.bars as { label: string; v: number; show: string }[];
  const vmax = Math.max(...bars.map((b) => b.v)) * 1.08;
  const base = 800;
  const H = 470;
  const xs = bars.length === 2 ? [560, 1080] : bars.map((_, i) => 400 + i * 300);
  const mood = p.mood as string;
  return (
    <>
      <Title text={p.title as string} lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line x1={300} x2={1360} y1={base} y2={base} stroke={P.b800} strokeWidth={6} />
        {bars.map((b, i) => {
          const g = ramp(lf, 12 + i * 26, 30, easeOut);
          const h = (b.v / vmax) * H * g;
          const x = xs[i];
          return (
            <g key={i}>
              <rect x={x - 120} y={base - h} width={240} height={h} rx={18} fill={i === bars.length - 1 ? (mood === "down" ? P.b900 : P.b600) : P.b300} />
              <text x={x} y={base + 54} textAnchor="middle" fontFamily={F} fontWeight={700} fontSize={32} fill={P.b700}>{b.label}</text>
              <g opacity={clamp(g * 1.5 - 0.3)}>
                <text x={x} y={base - h - 24} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={54} fill={P.ink}>{b.show}</text>
              </g>
            </g>
          );
        })}
        {bars.length === 2 ? (
          <g opacity={ramp(lf, 70, 10)}>
            <path d={`M${xs[0] + 140},${base - (bars[0].v / vmax) * H - 90} Q${(xs[0] + xs[1]) / 2},${base - H - 60} ${xs[1] - 150},${base - (bars[1].v / vmax) * H - 90}`} fill="none" stroke={P.b500} strokeWidth={6} strokeDasharray="12 10" strokeDashoffset={-f * 1.5} />
          </g>
        ) : null}
        <text x={1360} y={base + 54} textAnchor="end" fontFamily={F} fontWeight={500} fontSize={26} fill={P.b400}>단위: {p.unit as string}</text>
      </svg>
      {p.delta ? <Pill x={820} y={200} text={p.delta as string} s={pop(lf, 78)} dark={mood === "down"} size={40} f={f} /> : null}
    </>
  );
};

const HeadlinesScene: React.FC<SP> = ({ lf, p, m, f }) => {
  const items = p.items as { tag: string; text: string }[];
  return (
    <>
      {items.map((it, i) => {
        const at = mk(m, i, i * 30) + 4;
        const s = pop(lf, at, 30, 12, 180);
        return (
          <Card key={i} x={200 + (i % 2) * 120} y={150 + i * 230} w={1160} h={180} s={s} rot={i % 2 ? 1.5 : -1.5} f={f} seed={i * 7}>
            <div style={{ position: "absolute", left: 34, top: 30, display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ background: P.b600, borderRadius: 14, padding: "6px 20px 10px", ...txt(30, 900, P.white) }}>{it.tag}</div>
              <div style={{ ...txt(24, 700, P.b400) }}>속보</div>
            </div>
            <div style={{ position: "absolute", left: 34, top: 96, ...txt(48, 900, P.ink) }}>{it.text}</div>
            {logoOf(it.tag) ? <Logo k={logoOf(it.tag) as string} w={260} h={44} style={{ position: "absolute", right: 34, top: 30, objectPosition: "right center" }} /> : null}
          </Card>
        );
      })}
    </>
  );
};

const VoicesScene: React.FC<SP> = ({ lf, m, f }) => {
  const a = mk(m, 1, 60);
  const b = mk(m, 2, 120);
  const sides = [
    { x: 560, c: "navy" as const, sign: "정점 → 정체", at: a, dark: true },
    { x: 1260, c: "blue" as const, sign: "진짜는 아직", at: b, dark: false },
  ];
  return (
    <>
      {sides.map((s, i) => {
        const on = lf >= s.at;
        const other = i === 0 ? lf >= b : false;
        const sS = pop(lf, s.at - 4);
        const hpLift = on && lf < s.at + 14 ? Math.sin(((lf - s.at) / 14) * Math.PI) * 40 : 0;
        return (
          <React.Fragment key={i}>
            {sS > 0.01 ? (
              <div style={{ position: "absolute", left: s.x, top: 300 - hpLift + bob(f, i, 4, 50), transform: `translate(-50%,-50%) rotate(${(i ? 4 : -4) + sway(f, i, 2, 60)}deg) scale(${sS * (other ? 0.92 : 1)})`, opacity: other ? 0.6 : 1 }}>
                <div style={{ background: s.dark ? P.b900 : P.b600, borderRadius: 20, padding: "22px 44px 28px", ...txt(64, 900, P.white) }}>{s.sign}</div>
                <div style={{ width: 16, height: 200, background: P.b800, margin: "0 auto" }} />
              </div>
            ) : null}
            <Mascot x={s.x} y={FL} h={300} seed={i * 5 + 2} color={s.c} lift={hpLift} armUp={on ? 0.9 : 0.2} armLUp={on ? 0.9 : 0.2} look={{ x: i ? -1 : 1, y: -0.3 }} wide={on && lf < s.at + 30 ? 1 : 0} />
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", left: 910, top: 520, transform: `translate(-50%,-50%) scale(${pop(lf, b + 10)}) rotate(${Math.sin(f * 0.2) * 6}deg)`, ...txt(120, 900, P.b300) }}>VS</div>
    </>
  );
};

const BigScene: React.FC<SP> = ({ lf, p, f }) => {
  const lines = (p.text as string).split("\n");
  return (
    <div style={{ position: "absolute", left: 860, top: 420, transform: `translate(-50%,-50%) scale(${1 + lf * 0.0004})`, textAlign: "center" }}>
      {lines.map((l, i) => {
        const a = ramp(lf, 6 + i * 12, 16, easeOut);
        return (
          <div key={i} style={{ ...txt(120, 900, i ? P.b600 : P.ink), opacity: a, transform: `translateY(${(1 - a) * 40}px)`, lineHeight: 1.18 }}>{l}</div>
        );
      })}
      <div style={{ height: 14, width: 900 * ramp(lf, 36, 24, easeOut), background: P.b600, borderRadius: 7, margin: "18px auto 0" }} />
      <div style={{ position: "absolute", left: "50%", top: -90, transform: `translateX(-50%) rotate(${Math.sin(f * 0.1) * 4}deg)`, opacity: ramp(lf, 40, 10) }}>
        <svg width={120} height={70} viewBox="-60 -35 120 70">
          <path d="M-50,20 L0,-25 L50,20" stroke={P.b300} strokeWidth={10} fill="none" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
};

const RoadmapScene: React.FC<SP> = ({ lf, dur, f }) => {
  const items = TL.chapters.filter((c) => c.n > 0);
  return (
    <>
      <Title text="오늘의 순서" lf={lf} />
      {items.map((c, i) => {
        const s = pop(lf, 8 + i * Math.min(16, dur / 9));
        const col = i % 2;
        const row = Math.floor(i / 2);
        return (
          <Card key={i} x={180 + col * 690} y={190 + row * 220} w={640} h={170} s={s} f={f} seed={i}>
            <div style={{ position: "absolute", left: 30, top: 36, width: 96, height: 96, borderRadius: 48, background: c.n === 6 ? P.b900 : P.b600, display: "flex", alignItems: "center", justifyContent: "center", ...txt(50, 900, P.white) }}>{c.n}</div>
            <div style={{ position: "absolute", left: 150, top: 56, ...txt(36, 900, P.ink) }}>{c.title.replace(/“|”/g, "")}</div>
          </Card>
        );
      })}
    </>
  );
};

const ChatScene: React.FC<SP> = ({ lf, m, f }) => {
  const q = "AI로 진짜 돈을 버는 회사는 어디일까?";
  const qa = mk(m, 2, 100);
  const n = Math.floor(clamp((lf - qa) / 40) * q.length);
  const dS = pop(lf, 6);
  return (
    <>
      <Card x={240} y={110} w={1160} h={700} s={pop(lf, 2, 30, 14, 160)} f={f}>
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 86, background: P.b100, borderRadius: "26px 26px 0 0" }} />
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: "absolute", left: 34 + i * 34, top: 32, width: 22, height: 22, borderRadius: 11, background: i ? P.b300 : P.b600 }} />
        ))}
        <Logo k="ChatGPT" w={44} h={44} style={{ position: "absolute", left: 150, top: 21, transform: `rotate(${f * 0.6}deg)` }} />
        <div style={{ position: "absolute", left: 210, top: 22, ...txt(34, 900, P.b800) }}>ChatGPT 공개</div>
        <div style={{ position: "absolute", right: 44, top: 140, maxWidth: 760, background: P.b600, borderRadius: "28px 28px 6px 28px", padding: "22px 30px 26px", ...txt(42, 700, P.white), opacity: lf >= qa ? 1 : 0, whiteSpace: "normal" }}>
          {q.slice(0, n)}
          <span style={{ opacity: Math.floor(f / 8) % 2 }}>|</span>
        </div>
        {lf > qa + 50 ? (
          <div style={{ position: "absolute", left: 44, top: 300, background: P.b100, borderRadius: "28px 28px 28px 6px", padding: "22px 30px", display: "flex", gap: 14 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 18, height: 18, borderRadius: 9, background: P.b400, transform: `translateY(${Math.floor(f / 6) % 3 === i ? -8 : 0}px)` }} />
            ))}
          </div>
        ) : null}
        <div style={{ position: "absolute", left: 44, bottom: 40, right: 44, height: 80, borderRadius: 40, border: `4px solid ${P.b200}` }} />
      </Card>
      <Pill x={1460} y={130} text="2022.11.30" s={dS} dark size={38} rot={6} f={f} />
    </>
  );
};

const GpuScene: React.FC<SP> = ({ lf, f }) => {
  const s = pop(lf, 4, 30, 12, 140);
  const buyers = [260, 470, 1250];
  return (
    <>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <g transform={`translate(860 430) scale(${s}) rotate(${sway(f, 1, 1.5, 80)})`}>
          {[0, 1, 2].map((k) => (
            <circle key={k} r={240 + k * 50 + ((f * 1.2) % 50)} fill="none" stroke={P.b200} strokeWidth={4} opacity={0.6 - k * 0.18} />
          ))}
          {Array.from({ length: 10 }).map((_, i) => (
            <g key={i}>
              <rect x={-170 + i * 36} y={-212} width={14} height={30} fill={P.b700} />
              <rect x={-170 + i * 36} y={182} width={14} height={30} fill={P.b700} />
              <rect y={-170 + i * 36} x={-212} height={14} width={30} fill={P.b700} />
              <rect y={-170 + i * 36} x={182} height={14} width={30} fill={P.b700} />
            </g>
          ))}
          <rect x={-185} y={-185} width={370} height={370} rx={30} fill={P.b900} />
          <rect x={-140} y={-140} width={280} height={280} rx={18} fill={P.b600} />
          <text y={30} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={96} fill={P.white}>GPU</text>
        </g>
        {buyers.map((x, i) => {
          const t = ((lf + i * 20) % 50) / 50;
          const tx = 860;
          const ty = 430;
          const sx = x;
          const sy = FL - 260;
          return lf > 20 ? <Coin key={i} x={lerp(sx, tx, t)} y={lerp(sy, ty, t) - Math.sin(t * Math.PI) * 120} r={20} s={1 - t * 0.5} rot={t * 360} /> : null;
        })}
      </svg>
      {buyers.map((x, i) => (
        <Mascot key={i} x={x} y={FL} h={190} seed={20 + i} color={i === 2 ? "steel" : i ? "sky" : "indigo"} look={{ x: x < 860 ? 1 : -1, y: -0.8 }} armUp={0.8} wide={0.4} />
      ))}
    </>
  );
};

const CrownScene: React.FC<SP> = ({ lf, p, f }) => {
  const s = pop(lf, 4, 30, 11, 150);
  const shield = p.icon === "shield";
  return (
    <>
      <Card x={300} y={230} w={1120} h={480} s={s} f={f}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 62, display: "flex", justifyContent: "center", alignItems: "center", gap: 24 }}>
          {logoOf(p.name as string) ? <Logo k={logoOf(p.name as string) as string} w={logoOf(p.name as string) === "SK하이닉스" ? 110 : 250} h={58} /> : null}
          <div style={{ ...txt(48, 700, P.b700) }}>{p.name as string}</div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", ...txt(110, 900, P.b600) }}>{p.v as string}</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", ...txt(38, 700, P.ink) }}>{p.sub as string}</div>
      </Card>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <g transform={`translate(860 165) scale(${pop(lf, 16)}) rotate(${Math.sin(f * 0.08) * 6})`}>
          {shield ? (
            <path d="M0,-70 L60,-48 L56,20 Q40,60 0,78 Q-40,60 -56,20 L-60,-48 Z" fill={P.b600} stroke={P.b900} strokeWidth={8} />
          ) : (
            <path d="M-80,40 L-90,-50 L-40,-10 L0,-70 L40,-10 L90,-50 L80,40 Z" fill={P.b300} stroke={P.b800} strokeWidth={8} strokeLinejoin="round" />
          )}
        </g>
      </svg>
    </>
  );
};

const TickerScene: React.FC<SP> = ({ lf, p, m, f }) => {
  const rows = p.rows as { k: string; v: string }[];
  return (
    <>
      <Card x={260} y={140} w={1180} h={660} dark s={pop(lf, 2, 30, 14, 160)} f={f}>
        <div style={{ position: "absolute", left: 50, top: 30, display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ background: P.white, borderRadius: 14, padding: "14px 20px" }}><Logo k="안트로픽" w={230} h={26} /></div>
          <div style={{ background: P.white, borderRadius: 14, padding: "8px 16px" }}><Logo k="나스닥" w={120} h={38} /></div>
          <div style={{ ...txt(44, 900, P.b200) }}>상장</div>
        </div>
        <div style={{ position: "absolute", right: 50, top: 46, display: "flex", alignItems: "center", gap: 12, ...txt(30, 900, P.b300) }}>
          <span style={{ width: 16, height: 16, borderRadius: 8, background: Math.floor(f / 10) % 2 ? P.b300 : P.b600, display: "inline-block" }} />LIVE
        </div>
        {rows.map((r, i) => {
          const at = i === 0 ? 10 : mk(m, i, 30 * i) + 6;
          const a = ramp(lf, at, 10, easeOut);
          return (
            <div key={i} style={{ position: "absolute", left: 50, right: 50, top: 160 + i * 150, height: 120, borderTop: `3px solid ${P.b800}`, opacity: a }}>
              <div style={{ position: "absolute", left: 0, top: 36, ...txt(42, 700, P.b300) }}>{r.k}</div>
              <div style={{ position: "absolute", right: 0, top: 18, ...txt(76, 900, P.white), transform: `translateY(${(1 - a) * 40}px)` }}>{r.v}</div>
            </div>
          );
        })}
      </Card>
      <Pill x={1380} y={140} text={p.badge as string} s={pop(lf, mk(m, 2, 90) + 10)} size={36} rot={5} f={f} />
    </>
  );
};

const StocksScene: React.FC<SP> = ({ lf, p, f }) => {
  const items = p.items as { name: string; chg: string; sub: string }[];
  const W1 = 520;
  const x0 = 860 - (items.length * W1 + (items.length - 1) * 60) / 2;
  return (
    <>
      {items.map((it, i) => (
        <Card key={i} x={x0 + i * (W1 + 60)} y={200} w={W1} h={500} s={pop(lf, 6 + i * 16, 30, 10, 200)} f={f} seed={i}>
          {logoOf(it.name) ? <Logo k={logoOf(it.name) as string} w={300} h={50} style={{ position: "absolute", left: 110, top: 30 }} /> : null}
          <div style={{ position: "absolute", left: 0, right: 0, top: logoOf(it.name) ? 92 : 60, textAlign: "center", ...txt(logoOf(it.name) ? 44 : 50, 900, P.ink) }}>{it.name}</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 160, textAlign: "center", ...txt(it.chg.length > 5 ? 92 : 120, 900, P.b900), transform: `translateX(${Math.sin(f * 1.4) * (lf < 40 ? 4 : 0)}px)` }}>▼{it.chg.replace("−", "")}</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", ...txt(34, 700, P.b500) }}>{it.sub}</div>
        </Card>
      ))}
    </>
  );
};

const GapScene: React.FC<SP> = ({ lf, f }) => {
  const g = ramp(lf, 10, 40, easeOut);
  return (
    <>
      <Title text="실적 vs 주가" lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={260 + i * 90} y={780 - (120 + i * 100) * g} width={64} height={(120 + i * 100) * g} rx={10} fill={i === 4 ? P.b600 : P.b300} />
        ))}
        <text x={440} y={850} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={40} fill={P.ink}>실적 · 사상 최대</text>
        <path d={Array.from({ length: 60 }).map((_, i) => `${i ? "L" : "M"}${900 + i * 10},${520 + Math.sin(i * 0.5 + f * 0.25) * 70 * Math.sin(i * 0.11) + (i > 40 ? (i - 40) * 3 : 0)}`).join("")} fill="none" stroke={P.b900} strokeWidth={9} strokeLinecap="round" opacity={ramp(lf, 20, 10)} />
        <text x={1200} y={850} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={40} fill={P.ink}>주가 · 흔들림</text>
      </svg>
      <Pill x={860} y={190} text="어긋남" s={pop(lf, 50)} dark size={48} f={f} />
    </>
  );
};

const HbmScene: React.FC<SP> = ({ lf, f }) => {
  const s = pop(lf, 4, 30, 12, 150);
  const stack = (x: number, y: number, k: number) => (
    <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${pop(lf, 14 + k * 6)})`}>
      {Array.from({ length: 6 }).map((_, i) => (
        <rect key={i} x={-70} y={40 - i * 22} width={140} height={18} rx={4} fill={i % 2 ? P.b400 : P.b600} />
      ))}
      <text y={90} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={26} fill={P.b800}>HBM</text>
    </g>
  );
  return (
    <>
      <Title text="AI 칩 옆의 고대역폭메모리, HBM" lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <g transform={`translate(860 460) scale(${s})`}>
          <rect x={-150} y={-150} width={300} height={300} rx={26} fill={P.b900} />
          <text y={20} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={56} fill={P.white}>AI 칩</text>
        </g>
        {[stack(500, 360, 0), stack(500, 560, 1), stack(1220, 360, 2), stack(1220, 560, 3)]}
        {[360, 560].map((y, i) => (
          <g key={i} opacity={ramp(lf, 30, 10)}>
            {[0, 1].map((side) => (
              <line key={side} x1={side ? 1150 : 570} x2={side ? 1010 : 710} y1={y + 10} y2={y + 10} stroke={P.b500} strokeWidth={6} strokeDasharray="10 10" strokeDashoffset={(side ? 1 : -1) * f * 2} />
            ))}
          </g>
        ))}
      </svg>
      <LogoChip k="SK하이닉스" x={500} y={775} w={120} h={64} s={pop(lf, 40)} f={f} />
      <LogoChip k="삼성전자" x={1220} y={775} w={250} h={40} s={pop(lf, 52)} f={f} rot={2} />
    </>
  );
};

const GaugeScene: React.FC<SP> = ({ lf, f }) => {
  const v = lerp(4000, 9800, ramp(lf, 8, 60, easeOut)) + Math.sin(f * 0.3) * (lf > 68 ? 60 : 0);
  const a = Math.PI + ((v - 4000) / 6000) * Math.PI;
  const cx = 980;
  const cy = 700;
  const R = 360;
  return (
    <>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={`M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy}`} fill="none" stroke={P.b100} strokeWidth={60} />
        <path d={`M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R * Math.cos(a)},${cy + R * Math.sin(a)}`} fill="none" stroke={P.b600} strokeWidth={60} />
        {[4000, 6000, 8000, 10000].map((t) => {
          const aa = Math.PI + ((t - 4000) / 6000) * Math.PI;
          return <text key={t} x={cx + (R + 70) * Math.cos(aa)} y={cy + (R + 70) * Math.sin(aa) + 12} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={32} fill={t === 10000 ? P.b600 : P.b400}>{t.toLocaleString("en-US")}</text>;
        })}
        <line x1={cx} y1={cy} x2={cx + (R - 60) * Math.cos(a)} y2={cy + (R - 60) * Math.sin(a)} stroke={P.ink} strokeWidth={12} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={26} fill={P.ink} />
        <text x={cx} y={cy - 110} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={84} fill={P.ink}>{Math.round(v).toLocaleString("en-US")}</text>
      </svg>
      <Pill x={1440} y={250} text="만스피?" s={pop(lf, 50)} size={52} rot={6} f={f} />
      {[180, 360].map((x, i) => (
        <Mascot key={i} x={x} y={FL} h={170} seed={30 + i} color={i ? "sky" : "steel"} happy={lf > 40 ? 1 : 0} armUp={0.9} armLUp={0.9} lift={Math.max(0, Math.sin((lf + i * 9) * 0.3)) * 26} look={{ x: 1, y: -0.8 }} />
      ))}
    </>
  );
};

const CircuitScene: React.FC<SP> = ({ lf, m, f }) => {
  const day2 = mk(m, 0, 0) + 40;
  const flash = Math.floor(f / 8) % 2;
  return (
    <>
      <Card x={240} y={110} w={1200} h={700} dark s={pop(lf, 2, 30, 14, 160)} f={f}>
        <div style={{ position: "absolute", left: 50, top: 40, ...txt(48, 900, P.b200) }}>KOSPI</div>
        {[
          { d: "7월 28일", at: 14 },
          { d: "7월 29일", at: day2 },
        ].map((r, i) => (
          <div key={i} style={{ position: "absolute", left: 50, right: 50, top: 140 + i * 140, height: 110, borderRadius: 18, background: lf >= r.at ? (flash ? P.b700 : P.b600) : P.b800, opacity: ramp(lf, r.at, 6), display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 34px", boxSizing: "border-box" }}>
            <span style={{ ...txt(40, 700, P.b100) }}>{r.d}</span>
            <span style={{ ...txt(52, 900, P.white) }}>서킷브레이커 발동</span>
          </div>
        ))}
        <div style={{ position: "absolute", left: 50, top: 450, opacity: ramp(lf, mk(m, 1, 90), 8), ...txt(40, 700, P.b300) }}>7월 29일 종가</div>
        <div style={{ position: "absolute", left: 50, top: 500, opacity: ramp(lf, mk(m, 1, 90), 8), ...txt(110, 900, P.white) }}>5,663</div>
        <div style={{ position: "absolute", right: 50, top: 450, opacity: ramp(lf, mk(m, 3, 150), 8), textAlign: "right" }}>
          <div style={{ ...txt(40, 700, P.b300) }}>SK하이닉스 장중</div>
          <div style={{ ...txt(110, 900, P.b300) }}>▼18%+</div>
        </div>
      </Card>
      <Pill x={1380} y={130} text="제도 도입 후 처음" s={pop(lf, day2 + 10)} size={34} rot={5} f={f} />
    </>
  );
};

const OutflowScene: React.FC<SP> = ({ lf, p, f }) => {
  const walkers = [0, 1, 2];
  return (
    <>
      <Card x={160} y={300} w={460} h={420} s={pop(lf, 2)} f={f}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", ...txt(72, 900, P.ink) }}>코스피</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", ...txt(40, 900, P.b900) }}>4,968</div>
      </Card>
      <Pill x={1060} y={190} text={`${p.label as string} ${p.v as string}`} s={pop(lf, 20)} dark size={44} f={f} />
      {walkers.map((i) => {
        const x = lerp(680 + i * 230, 1180 + i * 230, ramp(lf, 10 + i * 8, 120, Easing.inOut(Easing.sin)));
        const walking = lf > 10 + i * 8 && lf < 130 + i * 8;
        return (
          <React.Fragment key={i}>
            <svg width={1} height={1} style={{ position: "absolute", left: x + 80, top: FL - 110 + Math.abs(Math.sin(f * 0.42 + i)) * -10, overflow: "visible" }}>
              <path d="M-34,-10 Q-40,-56 0,-60 Q40,-56 34,-10 Q30,30 0,30 Q-30,30 -34,-10 Z" fill={P.b300} stroke={P.b800} strokeWidth={5} />
              <text y={6} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={30} fill={P.b800}>₩</text>
            </svg>
            <Mascot x={x} y={FL} h={170} seed={40 + i} color="sky" walk={walking ? 0.9 : 0} motion={(fr) => ({ x: lerp(680 + i * 230, 1180 + i * 230, ramp(fr - (f - lf), 10 + i * 8, 120, Easing.inOut(Easing.sin))), y: FL })} look={{ x: 1, y: 0 }} />
          </React.Fragment>
        );
      })}
    </>
  );
};

const RatesScene: React.FC<SP> = ({ lf, f }) => {
  const lvl = ramp(lf, 8, 50, easeOut);
  return (
    <>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <rect x={360} y={160} width={90} height={560} rx={45} fill={P.white} stroke={P.b800} strokeWidth={8} />
        <circle cx={405} cy={760} r={80} fill={P.b600} stroke={P.b800} strokeWidth={8} />
        <rect x={380} y={720 - 520 * lvl} width={50} height={520 * lvl + 20} rx={25} fill={P.b600} />
        <line x1={470} x2={520} y1={240} y2={240} stroke={P.b900} strokeWidth={6} />
        <text x={540} y={252} fontFamily={F} fontWeight={900} fontSize={44} fill={P.b900}>5%+</text>
        <text x={405} y={130} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={34} fill={P.ink}>미국 10년물 금리</text>
        <rect x={860} y={380} width={380} height={300} rx={26} fill={P.b100} stroke={P.b800} strokeWidth={6} />
        <text x={1050} y={545} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={52} fill={P.ink}>위험자산</text>
        {Array.from({ length: 6 }).map((_, i) => {
          const t = ((lf - 30 + i * 9) % 54) / 54;
          return lf > 30 ? <Coin key={i} x={lerp(1150, 1520, t)} y={lerp(420, 260, t) - Math.sin(t * Math.PI) * 60} r={22} rot={t * 300} s={1 - t * 0.3} /> : null;
        })}
      </svg>
      <Pill x={1050} y={260} text="12월 금리 인상?" s={pop(lf, 40)} dark size={36} rot={-4} f={f} />
    </>
  );
};

const CardScene: React.FC<SP> = ({ lf, p, m, f }) => {
  const stats = p.stats as { k: string; v: string }[];
  const fac = ramp(lf, mk(m, 3, 200), 20, easeOut);
  return (
    <>
      <Card x={140} y={140} w={600} h={660} dark s={pop(lf, 2)} f={f}>
        <div style={{ position: "absolute", left: 44, top: 50, ...txt(52, 900, P.white) }}>{p.name as string}</div>
        <div style={{ position: "absolute", left: 44, top: 130, ...txt(32, 700, P.b300) }}>{p.sub as string}</div>
        <svg width={600} height={420} style={{ position: "absolute", left: 0, top: 220 }}>
          <g transform={`translate(300 300) scale(${0.7 + fac * 0.45})`}>
            <path d="M-170,0 L-170,-90 L-100,-130 L-100,-90 L-30,-130 L-30,-90 L40,-130 L40,-180 L90,-180 L90,-90 L170,-90 L170,0 Z" fill={P.b600} />
            {[0, 1, 2].map((k) => (
              <circle key={k} cx={65 + Math.sin(f * 0.05 + k) * 8} cy={-200 - k * 34 - ((f * 0.8 + k * 20) % 34)} r={14 + k * 5} fill={P.b300} opacity={0.7 - k * 0.2} />
            ))}
          </g>
        </svg>
        <div style={{ position: "absolute", left: 44, bottom: 36, opacity: fac, ...txt(32, 900, P.b200) }}>→ 공장 증설</div>
      </Card>
      {stats.map((s, i) => {
        const at = i < 2 ? mk(m, 1, 60) + i * 10 : mk(m, 2, 140) + (i - 2) * 14;
        return (
          <Card key={i} x={800 + (i % 2) * 380} y={160 + Math.floor(i / 2) * 330} w={350} h={290} s={pop(lf, at, 30, 12, 200)} f={f} seed={i}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 54, textAlign: "center", ...txt(30, 700, P.b500) }}>{s.k}</div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 118, textAlign: "center", ...txt(s.v.length > 5 ? 62 : 84, 900, P.ink) }}>{s.v}</div>
          </Card>
        );
      })}
    </>
  );
};

const FlowScene: React.FC<SP> = ({ lf, dur, p, f }) => {
  const nodes = p.nodes as { t: string; s: string }[];
  const xs = [360, 860, 1360];
  return (
    <>
      <Title text={p.title as string} lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {nodes.slice(0, -1).map((_, i) => {
          const a = ramp(lf, 20 + (i + 1) * Math.min(40, dur / 5) - 10, 14);
          return (
            <g key={i} opacity={a}>
              <line x1={xs[i] + 170} x2={xs[i] + 170 + (xs[i + 1] - xs[i] - 340) * a} y1={470} y2={470} stroke={P.b500} strokeWidth={12} strokeLinecap="round" />
              <path d={`M${xs[i + 1] - 190},445 l26,25 l-26,25`} stroke={P.b500} strokeWidth={12} fill="none" strokeLinecap="round" />
            </g>
          );
        })}
        {nodes.map((n, i) => {
          const s = pop(lf, 10 + i * Math.min(40, dur / 5));
          return (
            <g key={i} transform={`translate(${xs[i]} ${470 + bob(f, i, 5, 60)}) scale(${s})`}>
              <circle r={160} fill={i === nodes.length - 1 ? P.b900 : P.b600} />
              <text y={18} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={66} fill={P.white}>{n.t}</text>
              <text y={250} textAnchor="middle" fontFamily={F} fontWeight={700} fontSize={36} fill={P.b700}>{n.s}</text>
            </g>
          );
        })}
      </svg>
    </>
  );
};

const MarginScene: React.FC<SP> = ({ lf, m, f }) => {
  const g = ramp(lf, 10, 30, easeOut);
  const base = 780;
  return (
    <>
      <Title text="신용융자 (조 원)" lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line x1={160} x2={820} y1={base} y2={base} stroke={P.b800} strokeWidth={6} />
        {[
          { l: "6월 최대", v: 38, x: 330 },
          { l: "지금", v: 26, x: 650 },
        ].map((b, i) => {
          const h = (b.v / 42) * 470 * ramp(lf, 10 + i * 20, 30, easeOut);
          return (
            <g key={i}>
              <rect x={b.x - 110} y={base - h} width={220} height={h} rx={16} fill={i ? P.b900 : P.b300} />
              <text x={b.x} y={base - h - 22} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={54} fill={P.ink} opacity={g}>{b.v}조대</text>
              <text x={b.x} y={base + 50} textAnchor="middle" fontFamily={F} fontWeight={700} fontSize={32} fill={P.b700}>{b.l}</text>
            </g>
          );
        })}
      </svg>
      <Card x={920} y={170} w={620} h={280} s={pop(lf, mk(m, 2, 90))} f={f} rot={2}>
        <div style={{ position: "absolute", left: 36, top: 30, background: P.b900, borderRadius: 12, padding: "6px 18px 10px", ...txt(30, 900, P.white) }}>반대매매 = 강제 청산</div>
        <div style={{ position: "absolute", left: 36, top: 110, ...txt(44, 900, P.ink) }}>6월 1조 1천억 원</div>
        <div style={{ position: "absolute", left: 36, top: 180, ...txt(44, 900, P.ink) }}>7월 1조 원 가까이</div>
      </Card>
      <Card x={920} y={500} w={620} h={230} s={pop(lf, mk(m, 3, 160))} f={f} rot={-2} seed={3}>
        <div style={{ position: "absolute", left: 36, top: 34, ...txt(32, 700, P.b500) }}>금융당국 한시 완화</div>
        <div style={{ position: "absolute", left: 36, top: 100, ...txt(42, 900, P.ink) }}>담보비율 140% 의무</div>
        <div style={{ position: "absolute", left: 36, top: 158, ...txt(32, 700, P.b700) }}>→ 내년 1월 말까지 유예</div>
      </Card>
    </>
  );
};

const OverhangScene: React.FC<SP> = ({ lf, f }) => {
  const levels = [
    { v: "9,000", y: 260, w: 520 },
    { v: "7,000", y: 480, w: 260 },
    { v: "5,000", y: 700, w: 620 },
  ];
  const cyc = (lf % 70) / 70;
  const arrowY = 820 - Math.sin(cyc * Math.PI) * 200;
  return (
    <>
      <Title text="오르면 판다" lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line x1={300} x2={300} y1={180} y2={840} stroke={P.b800} strokeWidth={6} />
        {levels.map((l, i) => (
          <g key={i} opacity={ramp(lf, 8 + i * 10, 10)}>
            <text x={280} y={l.y + 12} textAnchor="end" fontFamily={F} fontWeight={900} fontSize={34} fill={P.b700}>{l.v}</text>
            <rect x={320} y={l.y - 22} width={l.w * ramp(lf, 8 + i * 10, 24, easeOut)} height={44} rx={10} fill={i === 1 ? P.b200 : P.b300} />
          </g>
        ))}
        <g transform={`translate(1100 ${arrowY})`} opacity={ramp(lf, 30, 10)}>
          <rect x={-18} y={0} width={36} height={120} fill={P.b600} />
          <path d="M-50,10 L0,-50 L50,10 Z" fill={P.b600} />
        </g>
        <path d={`M1030,${640} L1170,${640}`} stroke={P.b900} strokeWidth={14} strokeLinecap="round" opacity={ramp(lf, 30, 10)} />
      </svg>
      {[
        { x: 520, y: 238, c: "steel" as const, s: "본전만 오면…" },
        { x: 760, y: 678, c: "sky" as const, s: "조금만 오르면…" },
      ].map((pp, i) => (
        <React.Fragment key={i}>
          <Mascot x={pp.x} y={pp.y} h={120} seed={50 + i} color={pp.c} look={{ x: 1, y: 0.3 }} armUp={0.7} shadow={false} />
          <Pill x={pp.x + 190} y={pp.y - 110} text={pp.s} s={pop(lf, 40 + i * 16)} size={28} dark={i === 0} f={f} />
        </React.Fragment>
      ))}
    </>
  );
};

const ListScene: React.FC<SP> = ({ lf, dur, p, m, f }) => {
  const items = p.items as string[];
  const side = p.side as string;
  const start = side === "check" ? mk(m, 1, 30) : 24;
  const gap = Math.min(26, (dur - start) / (items.length + 1));
  return (
    <>
      <div style={{ position: "absolute", left: 180, top: 110, opacity: ramp(lf, 2, 10), display: "flex", alignItems: "center", gap: 24 }}>
        <div style={{ background: side === "bear" ? P.b900 : P.b600, borderRadius: 18, padding: "10px 30px 16px", ...txt(64, 900, P.white) }}>{p.title as string}</div>
        {side !== "check" ? <div style={{ ...txt(40, 700, P.b500) }}>근거 {items.length}가지</div> : null}
      </div>
      {items.map((it, i) => {
        const s = pop(lf, start + i * gap);
        return (
          <div key={i} style={{ position: "absolute", left: 200, top: 270 + i * 140, opacity: clamp(s), transform: `translateX(${(1 - s) * -60}px)`, display: "flex", alignItems: "center", gap: 30 }}>
            <div style={{ width: 96, height: 96, borderRadius: 24, background: side === "bear" ? P.b900 : P.b600, display: "flex", alignItems: "center", justifyContent: "center", ...txt(50, 900, P.white) }}>{side === "check" ? "✓" : i + 1}</div>
            <div style={{ ...txt(56, 900, P.ink) }}>{it}</div>
          </div>
        );
      })}
    </>
  );
};

const GrowthScene: React.FC<SP> = ({ lf, p, f }) => {
  const mode = p.mode as string;
  const g = ramp(lf, 8, 70, Easing.inOut(Easing.cubic));
  const N = 8;
  const lvl = (i: number) => 760 - Math.pow(i / (N - 1), 1.25) * 460;
  const rate = (i: number) => 280 + Math.pow(i / (N - 1), 1.2) * 360;
  const path = (fn: (i: number) => number) => Array.from({ length: Math.max(2, Math.floor(g * (N - 1)) + 1) }).map((_, i) => `${i ? "L" : "M"}${260 + i * 170},${fn(i)}`).join("");
  return (
    <>
      <Title text={mode === "bear" ? "성장은 계속, 가속은 끝?" : mode === "bull" ? "느려지는 것 ≠ 멈추는 것" : "성장률 ↓ 이어도 실적 방향은 ↑"} lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line x1={220} x2={1520} y1={800} y2={800} stroke={P.b800} strokeWidth={5} />
        <path d={path(lvl)} fill="none" stroke={P.b600} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" opacity={mode === "bear" ? 0.45 : 1} />
        <path d={path(rate)} fill="none" stroke={P.b900} strokeWidth={10} strokeDasharray="22 14" strokeLinecap="round" opacity={mode === "bear" ? 1 : 0.6} />
        <g opacity={ramp(lf, 70, 10)}>
          <text x={1470} y={lvl(N - 1) - 30} textAnchor="end" fontFamily={F} fontWeight={900} fontSize={42} fill={P.b600}>매출·실적</text>
          <text x={1470} y={rate(N - 1) + 70} textAnchor="end" fontFamily={F} fontWeight={900} fontSize={42} fill={P.b900}>성장률</text>
        </g>
      </svg>
      {mode === "bear" ? <Pill x={1120} y={240} text="'빨라지는가'에 반응" s={pop(lf, 90)} dark size={36} f={f} /> : null}
    </>
  );
};

const LoopScene: React.FC<SP> = ({ lf, m, f }) => {
  const cx = 860;
  const cy = 470;
  const R = 270;
  const A = { x: cx, y: cy - R };
  const B = { x: cx + R * 0.87, y: cy + R * 0.5 };
  const C = { x: cx - R * 0.87, y: cy + R * 0.5 };
  const node = (pt: { x: number; y: number }, t: string, s: number, dark?: boolean) => (
    <g transform={`translate(${pt.x} ${pt.y}) scale(${s})`}>
      <rect x={-150} y={-56} width={300} height={112} rx={30} fill={dark ? P.b900 : P.b600} />
      <text y={16} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={42} fill={P.white}>{t}</text>
    </g>
  );
  const q = pop(lf, mk(m, 4, 200));
  return (
    <>
      <Title text="순환 금융 논란" lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={P.b200} strokeWidth={14} strokeDasharray="30 18" strokeDashoffset={-f * 2} opacity={ramp(lf, 10, 10)} />
        {Array.from({ length: 5 }).map((_, i) => {
          const a = -Math.PI / 2 + ((f * 0.02 + i / 5) % 1) * Math.PI * 2;
          return lf > mk(m, 1, 40) ? <Coin key={i} x={cx + R * Math.cos(a)} y={cy + R * Math.sin(a)} r={20} /> : null;
        })}
        <g transform={`translate(${A.x} ${A.y}) scale(${pop(lf, 6)})`}>
          <rect x={-150} y={-56} width={300} height={112} rx={30} fill={P.white} stroke={P.b900} strokeWidth={8} />
          <image href={staticFile("logos/nvidia.svg")} x={-120} y={-24} width={240} height={48} preserveAspectRatio="xMidYMid meet" />
        </g>
        {node(B, "안트로픽 등", pop(lf, mk(m, 1, 40)))}
        {node(C, "칩 구매", pop(lf, mk(m, 2, 80)))}
        <g transform={`translate(${cx} ${cy}) scale(${q})`}>
          <text y={20} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={54} fill={P.ink}>진짜 수요?</text>
        </g>
      </svg>
      <Pill x={1320} y={240} text="투자 200억 달러" s={pop(lf, mk(m, 1, 40) + 8)} size={34} rot={4} f={f} />
    </>
  );
};

const GlutScene: React.FC<SP> = ({ lf, f }) => {
  const n = Math.floor(clamp((lf - 6) / 90) * 24);
  const price = lerp(100, 35, ramp(lf, 30, 80, easeOut));
  return (
    <>
      <Title text="중국발 공급 과잉" lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {Array.from({ length: n }).map((_, i) => {
          const row = Math.floor(i / 6);
          const col = i % 6;
          return (
            <g key={i} transform={`translate(${260 + col * 110 + (row % 2) * 55} ${800 - row * 80}) rotate(${(i * 37) % 9 - 4})`}>
              <rect x={-48} y={-34} width={96} height={68} rx={8} fill={i % 3 ? P.b600 : P.b700} />
              {[0, 1, 2, 3].map((k) => <rect key={k} x={-40 + k * 22} y={-44} width={8} height={10} fill={P.b800} />)}
            </g>
          );
        })}
      </svg>
      <Card x={1080} y={260} w={420} h={360} s={pop(lf, 20)} f={f} rot={-3}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 50, textAlign: "center", ...txt(36, 700, P.b500) }}>범용 D램 마진</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", ...txt(110, 900, price < 60 ? P.b900 : P.ink) }}>{Math.round(price)}</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 270, textAlign: "center", ...txt(32, 900, P.b900), opacity: ramp(lf, 100, 10) }}>‘흔한 물건’</div>
      </Card>
    </>
  );
};

const TimelineScene: React.FC<SP> = ({ lf, dur, p, m, f }) => {
  const items = p.items as { d: string; t: string; fl?: string[]; lg?: string }[];
  const x0 = 220;
  const x1 = 1500;
  return (
    <>
      <Title text={p.title as string} lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line x1={x0 - 40} x2={x0 - 40 + (x1 - x0 + 80) * ramp(lf, 4, 30)} y1={500} y2={500} stroke={P.b800} strokeWidth={8} strokeLinecap="round" />
      </svg>
      {items.map((it, i) => {
        const x = lerp(x0, x1, i / (items.length - 1));
        const at = mk(m, i + 1, 20 + (i * (dur - 40)) / items.length);
        const s = pop(lf, at);
        const up = i % 2 === 0;
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: x, top: 500, width: 30, height: 30, marginLeft: -15, marginTop: -15, borderRadius: 15, background: s > 0.5 ? P.b600 : P.b200 }} />
            <div style={{ position: "absolute", left: x, top: up ? 330 : 560, transform: `translateX(-50%) scale(${s})`, transformOrigin: up ? "50% 100%" : "50% 0", opacity: clamp(s), width: 360, textAlign: "center" }}>
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 10 }}>
                <div style={{ background: i === items.length - 1 ? P.b900 : P.b600, borderRadius: 12, padding: "4px 18px 8px", ...txt(32, 900, P.white) }}>{it.d}</div>
                {(it.fl ?? []).map((c) => (
                  <Img key={c} src={staticFile(`logos/flag_${c}.svg`)} style={{ height: 36, width: 54, objectFit: "cover", borderRadius: 6, border: `3px solid ${P.white}`, boxShadow: `0 3px 0 ${P.b900}33`, transform: `rotate(${sway(f, i * 3 + c.length, 4, 40)}deg)` }} />
                ))}
                {it.lg ? <div style={{ background: P.white, borderRadius: 10, padding: "6px 10px", border: `3px solid ${P.b200}` }}><Logo k={it.lg} w={it.lg === "anthropic" ? 130 : 70} h={it.lg === "anthropic" ? 16 : 22} /></div> : null}
              </div>
              <div style={{ marginTop: 10, ...txt(30, 700, P.ink), whiteSpace: "normal", wordBreak: "keep-all", lineHeight: 1.3 }}>{it.t}</div>
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

const SpeedScene: React.FC<SP> = ({ lf, m, f }) => {
  const slow = ramp(lf, mk(m, 2, 100), 40);
  const carX = ((lf * lerp(14, 3, slow)) % 1800) - 200;
  return (
    <>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <g transform={`translate(420 330) scale(${pop(lf, 4)}) rotate(${sway(f, 1, 2, 70)})`}>
          <rect x={-10} y={120} width={20} height={300} fill={P.b800} />
          <circle r={150} fill={P.white} stroke={P.b900} strokeWidth={28} />
          <text y={-10} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={60} fill={P.ink}>AI</text>
          <text y={58} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={60} fill={P.ink}>규제</text>
        </g>
        <rect x={0} y={760} width={LW} height={120} fill={P.b200} />
        {Array.from({ length: 10 }).map((_, i) => <rect key={i} x={i * 200 - ((lf * lerp(14, 3, slow)) % 200)} y={814} width={100} height={12} rx={6} fill={P.white} />)}
        <g transform={`translate(${carX} 760)`}>
          <rect x={-90} y={-70} width={180} height={64} rx={20} fill={P.b600} />
          <rect x={-55} y={-112} width={100} height={52} rx={16} fill={P.b600} />
          <rect x={-42} y={-102} width={74} height={34} rx={10} fill={P.b100} />
          <circle cx={-52} cy={-6} r={24} fill={P.b900} />
          <circle cx={52} cy={-6} r={24} fill={P.b900} />
        </g>
      </svg>
      <Pill x={1150} y={220} text="규제 = 속도 제한" s={pop(lf, mk(m, 2, 100))} dark size={42} f={f} />
      <Pill x={1200} y={340} text="→ 수요 둔화 → 정체?" s={pop(lf, mk(m, 3, 150))} dark size={42} rot={2} f={f} />
    </>
  );
};

const YieldScene: React.FC<SP> = ({ lf, m, f }) => {
  const g = ramp(lf, mk(m, 1, 40), 30, easeOut);
  const steps = ["HBM3", "HBM3E", "HBM4", "HBM4E"];
  return (
    <>
      <Title text="기술 격차" lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <text x={200} y={250} fontFamily={F} fontWeight={700} fontSize={32} fill={P.b500}>HBM3E 수율 (추정)</text>
        {[
          { l: "CXMT", v: 0.25, show: "20~30%", c: P.b300 },
          { l: "SK하이닉스", v: 0.7, show: "70% 안팎", c: P.b600 },
        ].map((b, i) => (
          <g key={i}>
            <text x={200} y={340 + i * 170} fontFamily={F} fontWeight={900} fontSize={40} fill={P.ink}>{b.l}</text>
            <rect x={200} y={360 + i * 170} width={640} height={60} rx={14} fill={P.b100} />
            <rect x={200} y={360 + i * 170} width={640 * b.v * g} height={60} rx={14} fill={b.c} />
            <text x={210 + 640 * b.v * g + 16} y={404 + i * 170} fontFamily={F} fontWeight={900} fontSize={40} fill={P.ink} opacity={g}>{b.show}</text>
          </g>
        ))}
        {steps.map((s, i) => {
          const a = pop(lf, mk(m, 2, 120) + i * 6);
          return (
            <g key={i} transform={`translate(${1000 + i * 130} ${760 - i * 120}) scale(${a})`}>
              <rect x={-60} y={0} width={120} height={60 + i * 120} fill={i === 3 ? P.b600 : P.b200} />
              <text y={-16} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={30} fill={P.ink}>{s}</text>
            </g>
          );
        })}
        <g opacity={ramp(lf, mk(m, 2, 120) + 30, 10)}>
          <text x={1000} y={680} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={28} fill={P.b500}>중국</text>
          <text x={1390} y={320} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={28} fill={P.b600}>한국</text>
        </g>
      </svg>
      <Pill x={560} y={780} text="HBM4 물량 60% 안팎 → SK하이닉스" s={pop(lf, mk(m, 2, 120) + 40)} size={32} f={f} />
    </>
  );
};

const CrossScene: React.FC<SP> = ({ lf, p, m, f }) => {
  const choose = p.choose as boolean;
  const go = choose ? ramp(lf, mk(m, 1, 60), 80, Easing.inOut(Easing.sin)) : 0;
  const px = lerp(860, 1180, go);
  const py = lerp(FL, 520, go);
  const sc = lerp(1, 0.62, go);
  return (
    <>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d="M700,900 L1020,900 L900,560 L820,560 Z" fill={P.b200} />
        <path d="M820,560 L900,560 L620,160 L520,160 Z" fill={P.b100} />
        <path d="M820,560 L900,560 L1360,160 L1240,160 Z" fill={P.b200} />
        <g transform={`translate(520 150) rotate(${sway(f, 1, 2, 70)})`} opacity={choose ? 0.6 : 1}>
          <rect x={-8} y={0} width={16} height={110} fill={P.b800} />
          <rect x={-150} y={-70} width={300} height={90} rx={16} fill={P.b900} />
          <text y={-10} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={50} fill={P.white}>정체</text>
        </g>
        <g transform={`translate(1360 150) rotate(${sway(f, 2, 2, 70)})`}>
          {[0, 1].map((k) => <circle key={k} r={150 + k * 40 + ((f * 0.8) % 40)} cx={0} cy={-25} fill="none" stroke={P.b300} strokeWidth={4} opacity={(choose ? 0.6 : 0.3) - k * 0.2} />)}
          <rect x={-8} y={0} width={16} height={110} fill={P.b800} />
          <rect x={-190} y={-70} width={380} height={90} rx={16} fill={P.b600} />
          <text y={-10} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={50} fill={P.white}>다음 단계</text>
        </g>
      </svg>
      <Mascot x={px} y={py} h={230 * sc} seed={1} color="blue" walk={go > 0.01 && go < 0.99 ? 0.9 : 0} look={go > 0 ? { x: 0.8, y: -0.8 } : { x: Math.sin(f * 0.04) * 0.9, y: -0.7 }} tilt={!choose ? Math.sin(f * 0.05) * 6 : 0} emote={!choose ? "?" : go >= 1 ? "spark" : undefined} emoteT={!choose ? lf - 20 : lf - (mk(m, 1, 60) + 80)} motion={(fr) => { const g2 = choose ? ramp(fr - (f - lf), mk(m, 1, 60), 80, Easing.inOut(Easing.sin)) : 0; return { x: lerp(860, 1180, g2), y: lerp(FL, 520, g2) }; }} />
    </>
  );
};

const GateScene: React.FC<SP> = ({ lf, m, f }) => {
  const lift = ramp(lf, mk(m, 4, 200), 24, easeOut);
  const walk = ramp(lf, mk(m, 4, 200) + 20, 70, Easing.inOut(Easing.sin));
  return (
    <>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <rect x={0} y={760} width={LW} height={140} fill={P.b200} />
        <rect x={840} y={420} width={50} height={340} fill={P.b800} />
        <g transform={`rotate(${-80 * lift} 865 470)`}>
          <rect x={865} y={450} width={430} height={44} rx={12} fill={P.white} stroke={P.b900} strokeWidth={6} />
          {[0, 1, 2].map((k) => <rect key={k} x={900 + k * 130} y={453} width={60} height={38} fill={P.b900} />)}
        </g>
        <text x={815} y={620} textAnchor="end" fontFamily={F} fontWeight={900} fontSize={54} fill={P.ink}>규제</text>
        <g transform="translate(1470 520)" opacity={ramp(lf, mk(m, 3, 150), 12)}>
          <rect x={-8} y={0} width={16} height={240} fill={P.b800} />
          <rect x={-130} y={-80} width={260} height={90} rx={16} fill={P.b600} />
          <text y={-20} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={42} fill={P.white}>다음 단계</text>
        </g>
      </svg>
      <Pill x={500} y={220} text="‘다음 단계가 있느냐’" s={pop(lf, mk(m, 3, 150))} dark size={40} f={f} />
      <Pill x={500} y={330} text="존재한다" s={pop(lf, mk(m, 4, 200))} size={48} rot={-3} f={f} />
      <Mascot x={lerp(560, 1240, walk)} y={FL - 140} h={190} seed={1} color="blue" walk={walk > 0.01 && walk < 0.99 ? 0.9 : 0} look={{ x: 1, y: -0.3 }} happy={walk > 0.99 ? 1 : 0} motion={(fr) => ({ x: lerp(560, 1240, ramp(fr - (f - lf), mk(m, 4, 200) + 20, 70, Easing.inOut(Easing.sin))), y: FL - 140 })} />
    </>
  );
};

const CarsScene: React.FC<SP> = ({ lf, dur, f }) => {
  const n = 1 + Math.floor(clamp(lf / (dur * 0.8)) * 6);
  const light = Math.floor(lf / 60) % 2;
  return (
    <>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <rect x={0} y={640} width={LW} height={260} fill={P.b200} />
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={i * 180 - ((lf * 6) % 180)} y={762} width={90} height={12} rx={6} fill={P.white} />)}
        <g transform="translate(260 260)">
          <rect x={-8} y={120} width={16} height={260} fill={P.b800} />
          <rect x={-60} y={-60} width={120} height={200} rx={24} fill={P.b900} />
          <circle cy={-14} r={34} fill={light ? P.b300 : P.b800} />
          <circle cy={80} r={34} fill={light ? P.b800 : P.b300} />
        </g>
        {Array.from({ length: n }).map((_, i) => {
          const lane = i % 2;
          const x = ((lf * (5 + (i % 3)) + i * 330) % 2200) - 200;
          return (
            <g key={i} transform={`translate(${x} ${lane ? 860 : 720})`}>
              <rect x={-80} y={-60} width={160} height={56} rx={18} fill={i % 3 === 0 ? P.b600 : i % 3 === 1 ? P.b400 : P.b700} />
              <rect x={-46} y={-98} width={88} height={46} rx={14} fill={i % 3 === 0 ? P.b600 : i % 3 === 1 ? P.b400 : P.b700} />
              <rect x={-36} y={-90} width={66} height={30} rx={8} fill={P.b100} />
              <circle cx={-46} cy={-4} r={20} fill={P.b900} />
              <circle cx={46} cy={-4} r={20} fill={P.b900} />
            </g>
          );
        })}
      </svg>
      <Pill x={900} y={200} text="안전벨트 · 신호등 = 규칙" s={pop(lf, 10)} dark size={44} f={f} />
      <Pill x={900} y={330} text="규칙이 생기자 더 많이 달린다" s={pop(lf, Math.min(dur * 0.5, 150))} size={44} rot={-2} f={f} />
    </>
  );
};

const PyramidScene: React.FC<SP> = ({ lf, f }) => {
  const layers = ["서비스 · 앱", "AI 모델", "데이터센터", "반도체"];
  return (
    <>
      <Title text="수요의 맨 아래" lf={lf} />
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {layers.map((l, i) => {
          const y = 230 + i * 150;
          const w0 = 300 + i * 220;
          const w1 = w0 + 220;
          const s = pop(lf, 8 + i * 12);
          const base = i === 3;
          return (
            <g key={i} opacity={clamp(s)} transform={`translate(0 ${(1 - s) * -30})`}>
              <path d={`M${860 - w0 / 2},${y} L${860 + w0 / 2},${y} L${860 + w1 / 2},${y + 136} L${860 - w1 / 2},${y + 136} Z`} fill={base ? P.b600 : i % 2 ? P.b200 : P.b100} stroke={base ? P.b900 : P.b300} strokeWidth={base ? 8 : 4} />
              <text x={860} y={y + 84} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={base ? 58 : 46} fill={base ? P.white : P.ink}>{l}</text>
            </g>
          );
        })}
        <g transform={`translate(1420 ${560 - ((lf * 2) % 200)})`} opacity={ramp(lf, 60, 10)}>
          <path d="M-30,40 L0,-20 L30,40 Z" fill={P.b600} />
        </g>
      </svg>
      <Pill x={1420} y={260} text="수요 폭발" s={pop(lf, 60)} size={40} f={f} />
    </>
  );
};

const WavesScene: React.FC<SP> = ({ lf, m, f }) => {
  const wave = (yy: number, amp: number, k: number, sp: number) => `M0,${FL} ` + Array.from({ length: 41 }).map((_, i) => `L${i * 48},${yy + Math.sin(i * k + f * sp) * amp}`).join(" ") + ` L${LW},${FL} Z`;
  const surfY = 560 + Math.sin(20 * 0.35 + f * 0.08) * 46;
  return (
    <>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={wave(620, 44, 0.35, 0.08)} fill={P.b200} />
        <path d={wave(700, 30, 0.5, 0.11)} fill={P.b300} />
        <g transform={`translate(960 ${surfY + 18}) rotate(${Math.cos(20 * 0.35 + f * 0.08) * 12})`}>
          <ellipse rx={130} ry={18} fill={P.b800} />
        </g>
      </svg>
      <Mascot x={960} y={surfY + 8} h={190} seed={1} color="blue" tilt={Math.cos(20 * 0.35 + f * 0.08) * 12} armUp={0.8} armLUp={0.8} look={{ x: 0.6, y: -0.5 }} shadow={false} wide={lf < mk(m, 2, 200) ? 0.5 : 0} happy={lf >= mk(m, 2, 200) ? 1 : 0} motion={(fr) => ({ x: 960, y: 568 + Math.sin(20 * 0.35 + fr * 0.08) * 46 })} />
      <Pill x={420} y={230} text="규제 뉴스" s={pop(lf, mk(m, 1, 60))} dark size={40} rot={-5} f={f} />
      <Pill x={700} y={330} text="중국 뉴스" s={pop(lf, mk(m, 1, 60) + 14)} dark size={40} rot={4} f={f} />
      <Pill x={1330} y={240} text="버티면 → 큰 수익" s={pop(lf, mk(m, 2, 200))} size={44} rot={-2} f={f} />
    </>
  );
};

const NoDebtScene: React.FC<SP> = ({ lf, m, f }) => {
  const x = pop(lf, 16);
  return (
    <>
      <svg width={LW} height={LH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <g transform={`translate(420 470) rotate(${sway(f, 3, 3, 50)})`}>
          <path d="M-120,-20 Q-140,-150 0,-160 Q140,-150 120,-20 Q110,130 0,130 Q-110,130 -120,-20 Z" fill={P.b300} stroke={P.b800} strokeWidth={8} />
          <text y={30} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={84} fill={P.b900}>빚</text>
        </g>
        <g transform={`translate(420 470) scale(${x})`} opacity={clamp(x)}>
          <path d="M-170,-170 L170,170 M170,-170 L-170,170" stroke={P.b900} strokeWidth={34} strokeLinecap="round" />
        </g>
      </svg>
      <Card x={1000} y={260} w={560} h={400} s={pop(lf, mk(m, 1, 80))} f={f}>
        {["반대매매에 끌려 나가지 않을 만큼", "내 돈으로", "감당할 수 있는 만큼"].map((t, i) => (
          <div key={i} style={{ position: "absolute", left: 40, top: 50 + i * 110, display: "flex", alignItems: "center", gap: 18, opacity: ramp(lf, mk(m, 1, 80) + i * 14, 8) }}>
            <span style={{ width: 54, height: 54, borderRadius: 27, background: P.b600, display: "inline-flex", alignItems: "center", justifyContent: "center", ...txt(32, 900, P.white) }}>✓</span>
            <span style={{ ...txt(i ? 44 : 32, 900, P.ink) }}>{t}</span>
          </div>
        ))}
      </Card>
      <Mascot x={720} y={FL} h={210} seed={1} color="blue" look={{ x: -1, y: -0.2 }} wave={lf > 20 && lf < 60 ? 0.8 : 0} emote="sweat" emoteT={lf - 10} />
    </>
  );
};

const CommentScene: React.FC<SP> = ({ lf, m, f }) => {
  const typed = "아직 시작이라고 봅니다. 이유는…";
  const n = Math.floor(clamp((lf - mk(m, 1, 60)) / 60) * typed.length);
  return (
    <>
      <Pill x={560} y={220} text="AI의 종점이다" s={pop(lf, 8)} dark size={50} rot={-4} f={f} />
      <Pill x={1120} y={220} text="아직 시작이다" s={pop(lf, 20)} size={50} rot={4} f={f} />
      <Card x={260} y={360} w={1200} h={190} s={pop(lf, mk(m, 1, 60) - 6)} f={f}>
        <svg width={90} height={90} style={{ position: "absolute", left: 40, top: 50 }}>
          <path d="M45,8 C70,8 84,22 84,42 C84,62 70,76 45,76 C39,76 33,75 28,73 L12,84 L17,66 C10,59 6,51 6,42 C6,22 20,8 45,8 Z" fill={P.b600} />
        </svg>
        <div style={{ position: "absolute", left: 160, top: 62, ...txt(52, 900, P.ink) }}>
          {typed.slice(0, n)}
          <span style={{ opacity: Math.floor(f / 8) % 2, color: P.b600 }}>|</span>
        </div>
      </Card>
      <Pill x={860} y={660} text="반대 의견일수록 환영" s={pop(lf, mk(m, 2, 140))} size={40} f={f} />
    </>
  );
};

const OutroScene: React.FC<SP> = ({ lf, m, f }) => {
  const tapAt = mk(m, 1, 120) + 30;
  const tapped = lf >= tapAt;
  const like = lf >= tapAt + 24;
  return (
    <>
      <Card x={260} y={120} w={1200} h={170} s={pop(lf, 4)} f={f}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 36, textAlign: "center", ...txt(40, 900, P.ink) }}>이 영상은 투자 권유가 아닙니다</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 98, textAlign: "center", ...txt(30, 700, P.b500) }}>모든 투자 판단과 책임은 투자자 본인에게 있습니다</div>
      </Card>
      <div style={{ position: "absolute", left: 640, top: 420, transform: `translate(-50%,-50%) scale(${pop(lf, mk(m, 1, 120)) * (tapped && lf - tapAt < 6 ? 0.92 : 1)})`, background: tapped ? P.white : P.b600, border: `6px solid ${P.b600}`, borderRadius: 70, padding: "20px 60px 24px", ...txt(60, 900, tapped ? P.b700 : P.white) }}>{tapped ? "구독중 ✓" : "구독"}</div>
      <div style={{ position: "absolute", left: 1080, top: 420, transform: `translate(-50%,-50%) scale(${pop(lf, mk(m, 1, 120) + 8) * (like && lf - tapAt - 24 < 6 ? 0.9 : 1)})`, background: like ? P.b600 : P.white, border: `6px solid ${P.b600}`, borderRadius: 70, padding: "20px 50px 24px", ...txt(60, 900, like ? P.white : P.b700) }}>{like ? "좋아요 ♥" : "좋아요"}</div>
      {[560, 860, 1160].map((x, i) => (
        <Mascot key={i} x={x} y={FL} h={200} seed={60 + i} color={i === 1 ? "blue" : i ? "sky" : "steel"} wave={lf >= mk(m, 2, 200) ? 1 : 0} happy={lf >= tapAt ? 1 : 0} look={{ x: 0, y: -0.4 }} lift={like ? Math.max(0, Math.sin((lf - tapAt - 24 + i * 5) * 0.3)) * 20 : 0} />
      ))}
    </>
  );
};

const SCENES: Record<string, React.FC<SP>> = {
  line: LineScene,
  bars: BarsScene,
  headlines: HeadlinesScene,
  voices: VoicesScene,
  big: BigScene,
  roadmap: RoadmapScene,
  chat: ChatScene,
  gpu: GpuScene,
  crown: CrownScene,
  ticker: TickerScene,
  stocks: StocksScene,
  gap: GapScene,
  hbm: HbmScene,
  gauge: GaugeScene,
  circuit: CircuitScene,
  outflow: OutflowScene,
  rates: RatesScene,
  card: CardScene,
  flow: FlowScene,
  margin: MarginScene,
  overhang: OverhangScene,
  list: ListScene,
  growth: GrowthScene,
  loop: LoopScene,
  glut: GlutScene,
  timeline: TimelineScene,
  speed: SpeedScene,
  yield: YieldScene,
  cross: CrossScene,
  gate: GateScene,
  cars: CarsScene,
  pyramid: PyramidScene,
  waves: WavesScene,
  noDebt: NoDebtScene,
  comment: CommentScene,
  outro: OutroScene,
};
// 진행자 플루가 나오지 않는 장면(장면 안에 플루가 따로 있거나 오른쪽을 쓰는 장면)
const NO_HOST = new Set(["voices", "cross", "outflow", "outro", "noDebt", "waves", "gate", "gpu", "gauge", "cars", "speed"]);
const hostMood = (s: TScene): Mood => {
  const m = s.p.mood as string | undefined;
  if (m === "up") return "up";
  if (m === "down") return "down";
  if (m === "think") return "think";
  if (["stocks", "circuit", "headlines"].includes(s.kind)) return "shock";
  if (["glut", "loop", "margin", "rates", "overhang"].includes(s.kind)) return "down";
  if (["crown", "pyramid", "comment", "roadmap"].includes(s.kind)) return "happy";
  if (["growth", "gap", "list", "timeline", "flow", "card", "yield", "hbm", "big", "chat", "ticker"].includes(s.kind)) return s.kind === "big" ? "look" : "think";
  return "look";
};

const REACTS = TL.lines.filter((l) => l.r);
const reactAt = (s: TScene, f: number): React_ | undefined => {
  const l = REACTS.find((x) => x.from >= s.from && x.from < s.to && f >= x.from + 6 && f < Math.min(x.from + 6 + REACT_LEN, s.to - 8));
  return l ? { rlf: f - l.from - 6, text: l.r as string, rm: l.rm ?? "think" } : undefined;
};

const SceneHost: React.FC<{ s: TScene; f: number }> = ({ s, f }) => {
  const lf = f - s.from;
  const dur = s.to - s.from;
  if (lf < -2 || lf > dur + 2) return null;
  const C = SCENES[s.kind];
  const enter = ramp(lf, 0, 12, easeOut);
  const exit = ramp(lf, dur - 10, 10);
  return (
    <AbsoluteFill style={{ opacity: Math.min(enter, 1 - exit), transform: `translateX(${(1 - enter) * 60 - exit * 60}px)` }}>
      {C ? <C lf={lf} dur={dur} p={s.p} m={s.marks} f={f} /> : null}
      {!NO_HOST.has(s.kind) ? <Host f={f} lf={lf} mood={hostMood(s)} react={reactAt(s, f)} /> : null}
    </AbsoluteFill>
  );
};

// 장 제목 화면
const ChapterCard: React.FC<{ f: number }> = ({ f }) => {
  const c = TL.chapters.find((ch) => ch.card >= 0 && f >= ch.card && f < ch.card + 96);
  if (!c) return null;
  const lf = f - c.card;
  const a = Math.min(ramp(lf, 0, 10), 1 - ramp(lf, 84, 12));
  const walk = ramp(lf, 4, 90);
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <AbsoluteFill style={{ background: P.paper }} />
      <div style={{ position: "absolute", left: 160, top: 260, ...txt(120, 900, P.b600), transform: `translateX(${(1 - ramp(lf, 2, 16, easeOut)) * -80}px)` }}>{c.n}장</div>
      <div style={{ position: "absolute", left: 160, top: 420, ...txt(84, 900, P.ink), transform: `translateX(${(1 - ramp(lf, 8, 16, easeOut)) * -80}px)` }}>{c.title}</div>
      <div style={{ position: "absolute", left: 160, top: 560, height: 12, width: 600 * ramp(lf, 14, 20, easeOut), background: P.b600, borderRadius: 6 }} />
      <Mascot x={lerp(1300, 1700, walk)} y={FL} h={200} seed={1} color="blue" walk={0.9} look={{ x: 1, y: -0.2 }} motion={(fr) => ({ x: lerp(1300, 1700, ramp(fr - c.card, 4, 90)), y: FL })} />
    </AbsoluteFill>
  );
};

// 자막 (바닥 띠 위, 흰 글씨)
const Subtitle: React.FC<{ f: number }> = ({ f }) => {
  const ln = TL.lines.find((l) => f >= l.from - 3 && f < l.to + 8);
  if (!ln) return null;
  const a = Math.min(ramp(f, ln.from - 3, 5), 1 - ramp(f, ln.to + 2, 6));
  return (
    <div style={{ position: "absolute", left: 120, right: 120, top: FL + 20, height: 160, display: "flex", alignItems: "center", justifyContent: "center", opacity: a }}>
      <div style={{ fontFamily: F, fontSize: 44, fontWeight: 700, color: P.white, textAlign: "center", lineHeight: 1.35, letterSpacing: "-0.02em", maxWidth: 1600, wordBreak: "keep-all" }}>{ln.t}</div>
    </div>
  );
};

const Grain: React.FC<{ f: number }> = ({ f }) => {
  const step = Math.floor(f / 4);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Img src={staticFile("blue/paper.png")} style={{ position: "absolute", left: -2 + ((step * 7) % 3) - 1, top: -2 + ((step * 5) % 3) - 1, width: LW + 4, height: LH + 4, objectFit: "cover", mixBlendMode: "multiply", opacity: 0.8 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 95% 80% at 50% 45%, transparent 60%, rgba(10,20,60,0.10) 100%)" }} />
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={90} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);

export const LongForm: React.FC<{ vo?: string }> = ({ vo }) => {
  const f = useCurrentFrame();
  const base = vo ? 0.11 : 0.2;
  return (
    <AbsoluteFill style={{ background: P.paper, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 70% at 50% 40%, ${P.paperHi} 0%, ${P.paper} 65%, #E7E3D9 100%)` }} />
      <div style={{ position: "absolute", left: 0, top: FL, width: LW, height: LH - FL, background: `linear-gradient(180deg, ${P.floorHi} 0px, ${P.floor} 24px)` }} />
      {TL.scenes.map((s, i) => (
        <SceneHost key={i} s={s} f={f} />
      ))}
      <ChapterCard f={f} />
      <Subtitle f={f} />
      <Grain f={f} />
      {/* 배경음악: 장마다 분위기를 바꾸고 1초씩 겹쳐 넘긴다 */}
      {TL.chapters.map((c, i) => {
        const from = Math.max(0, c.from - 20);
        const len = c.to - from + 30;
        return (
          <Sequence key={i} from={from} durationInFrames={len} layout="none">
            <Audio src={staticFile(c.bgm)} loop volume={(fr) => interpolate(fr, [0, 30, len - 40, len], [0, base, base, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
          </Sequence>
        );
      })}
      {vo ? <Audio src={staticFile(vo)} /> : null}
      {TL.scenes.map((s, i) => (i ? <Sfx key={`s${i}`} at={s.from - 6} src="premium/swoosh.wav" v={0.18} /> : null))}
      {REACTS.map((l, i) => (
        <React.Fragment key={`r${i}`}>
          <Sfx at={l.from + 8} src="sfx/pop.wav" v={0.3} />
          {l.rm === "shock" ? <Sfx at={l.from + 6} src="premium/switch.wav" v={0.22} /> : null}
        </React.Fragment>
      ))}
      {TL.chapters.filter((c) => c.card >= 0).map((c, i) => (
        <React.Fragment key={`c${i}`}>
          <Sfx at={c.card} src="sfx/whoosh-low.wav" v={0.35} />
          <Sfx at={c.card + 6} src="sfx/impact.wav" v={0.25} />
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
};
