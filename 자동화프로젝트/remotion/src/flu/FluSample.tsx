import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Mascot } from "../blue/Mascot";
import { Backdrop } from "../blue/Paper";
import { P, bob, pop, sway } from "../blue/theme";

// 스타일 비교용 한 장면: "유가가 오르면 생산비·운송비가 늘고 물건 가격까지 오른다" (빵집 앞의 플루)
// A = 기존 파란 종이 톤, C = 레퍼런스 일러스트풍(장면 색이 바뀌는 따뜻한 톤)
const F = FONT_FAMILY;

type Pal = {
  sky: string; far: string; far2: string; wall: string; wallDark: string; roof: string; win: string; winGlow: string;
  shelf: string; bread: string; bread2: string; tag: string; arrow: string; floor: string; floorHi: string; fg: string;
  pills: [string, string, string]; pillFg: string; title: string;
};
const PAL: Record<"A" | "C", Pal> = {
  A: {
    sky: P.paper, far: P.b100, far2: P.b200, wall: P.white, wallDark: P.b200, roof: P.b600, win: P.b100, winGlow: P.b100,
    shelf: P.b400, bread: P.b300, bread2: P.b400, tag: P.white, arrow: P.b600, floor: P.floor, floorHi: P.floorHi, fg: P.b800,
    pills: [P.b900, P.b900, P.b600], pillFg: P.white, title: P.ink,
  },
  C: {
    sky: "#24205E", far: "#3A3583", far2: "#4B4596", wall: "#F6E7C8", wallDark: "#E2C79A", roof: "#FF8A3D", win: "#FFE08A", winGlow: "#FFD35C",
    shelf: "#B9774A", bread: "#E8A65B", bread2: "#D98A43", tag: "#FFFFFF", arrow: "#FF5C8A", floor: "#1A1846", floorHi: "#2B2768", fg: "#141238",
    pills: ["#FF8A3D", "#35C48B", "#FF5C8A"], pillFg: "#FFFFFF", title: "#FFFFFF",
  },
};

const Tag: React.FC<{ x: number; y: number; text: string; bg: string; fg: string; s: number; f: number; size?: number; rot?: number }> = ({ x, y, text, bg, fg, s, f, size = 46, rot = 0 }) =>
  s > 0.01 ? (
    <div
      style={{
        position: "absolute", left: x, top: y + bob(f, x, 4, 60), transform: `translate(-50%,-50%) rotate(${rot + sway(f, x, 1.5, 70)}deg) scale(${s})`,
        background: bg, color: fg, borderRadius: 999, padding: "14px 36px 18px", fontFamily: F, fontWeight: 900, fontSize: size,
        letterSpacing: "-0.03em", whiteSpace: "nowrap", boxShadow: "0 10px 0 rgba(10,20,60,0.18)",
      }}
    >
      {text}
    </div>
  ) : null;

export const FluSample: React.FC<{ look: "A" | "C"; at?: number }> = ({ look, at = 0 }) => {
  const f = useCurrentFrame() + at;
  const c = PAL[look];
  const FL = 1340;
  const camX = Math.sin(f / 90) * 14;
  return (
    <AbsoluteFill style={{ background: c.sky, overflow: "hidden" }}>
      {look === "A" ? <Backdrop camX={camX} zoom={1} floorY={FL} /> : (
        <>
          <AbsoluteFill style={{ background: `linear-gradient(180deg, #1B1850 0%, ${c.sky} 45%, #3A2F7A 100%)` }} />
          {/* 별 */}
          {Array.from({ length: 26 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: (i * 397) % 1080, top: 60 + ((i * 211) % 520), width: 6, height: 6, borderRadius: 3, background: "#FFE9A8", opacity: 0.35 + 0.35 * Math.abs(Math.sin(f / 20 + i)) }} />
          ))}
          <div style={{ position: "absolute", left: 790 + camX * 0.1, top: 210, width: 130, height: 130, borderRadius: 65, background: "#FFE08A", boxShadow: "0 0 80px 20px rgba(255,224,138,0.35)" }} />
          <div style={{ position: "absolute", left: 0, top: FL, width: 1080, height: 580, background: `linear-gradient(180deg, ${c.floorHi} 0px, ${c.floor} 30px)` }} />
        </>
      )}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {/* 뒤층: 먼 마을 (옅게, 느리게) */}
        <g transform={`translate(${-camX * 0.2} 0)`}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const w = 150 + (i % 3) * 30;
            const h = 260 + ((i * 70) % 200);
            const x = -40 + i * 170;
            return (
              <g key={i}>
                <rect x={x} y={FL - 330 - h} width={w} height={h + 330} fill={i % 2 ? c.far : c.far2} rx={6} />
                {look === "C" ? [0, 1, 2].map((k) => <rect key={k} x={x + 30 + k * 40} y={FL - 290 - h + 40} width={18} height={26} fill="#FFE08A" opacity={(i + k) % 3 ? 0.55 : 0.15} />) : null}
              </g>
            );
          })}
        </g>
        {/* 중간층: 빵집 */}
        <g transform={`translate(${-camX * 0.5} 0)`}>
          <rect x={110} y={560} width={860} height={FL - 560} fill={c.wall} rx={10} />
          <rect x={110} y={560} width={860} height={36} fill={c.wallDark} />
          {/* 차양 */}
          <path d={`M90 520 H990 L1010 640 H70 Z`} fill={c.roof} />
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M${70 + i * 104.4} 640 a52 40 0 0 0 104.4 0`} fill={i % 2 ? c.roof : look === "A" ? P.b500 : "#FFB36B"} transform={`translate(0 ${Math.sin(f / 14 + i) * 2})`} />
          ))}
          <text x={540} y={605} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={60} fill={look === "A" ? P.white : "#3A1F0F"}>빵집</text>
          {/* 창문 + 진열대 */}
          <rect x={170} y={720} width={740} height={440} rx={18} fill={c.win} />
          {look === "C" ? <rect x={170} y={720} width={740} height={440} rx={18} fill="url(#glow)" /> : null}
          <defs>
            <radialGradient id="glow" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#FFF6C9" stopOpacity={0.9} />
              <stop offset="100%" stopColor={c.winGlow} stopOpacity={0} />
            </radialGradient>
          </defs>
          {[0, 1].map((r) => (
            <g key={r}>
              <rect x={190} y={880 + r * 210} width={700} height={18} rx={6} fill={c.shelf} />
              {[0, 1, 2].map((k) => {
                const x = 300 + k * 240;
                const y = 880 + r * 210;
                const tagS = pop(f, 40 + (r * 3 + k) * 4);
                return (
                  <g key={k} transform={`translate(${x} ${y + Math.sin(f / 16 + k + r) * 2})`}>
                    <ellipse cx={0} cy={-46} rx={86} ry={50} fill={(r + k) % 2 ? c.bread : c.bread2} />
                    {[-30, 0, 30].map((dx) => <path key={dx} d={`M${dx - 12} -70 q12 -10 24 0`} stroke={look === "A" ? P.b200 : "#F6D29A"} strokeWidth={6} fill="none" strokeLinecap="round" />)}
                    <g transform={`translate(0 34) rotate(${sway(f, k + r * 3, 4, 50)})`}>
                      <line x1={0} y1={-34} x2={0} y2={-14} stroke={c.shelf} strokeWidth={3} />
                      <rect x={-52} y={-14} width={104} height={56} rx={8} fill={c.tag} stroke={look === "A" ? P.b300 : "#E2C79A"} strokeWidth={3} />
                      <path d="M-16 24 L0 2 L16 24 Z" fill={c.arrow} transform={`translate(0 ${-tagS * 6}) scale(${tagS})`} />
                    </g>
                  </g>
                );
              })}
            </g>
          ))}
          {/* 창틀 */}
          <rect x={170} y={720} width={740} height={440} rx={18} fill="none" stroke={look === "A" ? P.b800 : "#6B3E22"} strokeWidth={16} />
          <line x1={540} y1={720} x2={540} y2={1160} stroke={look === "A" ? P.b800 : "#6B3E22"} strokeWidth={10} />
          {/* 문턱 */}
          <rect x={110} y={FL - 36} width={860} height={36} fill={c.wallDark} />
        </g>
      </svg>
      {/* 글: 위쪽 비어 있는 곳에 알약 태그, 가운데 굵은 결론 */}
      <Tag x={330 - camX * 0.6} y={230} text="생산비 ▲" bg={c.pills[0]} fg={c.pillFg} s={pop(f, 4)} f={f} rot={-3} />
      <Tag x={750 - camX * 0.6} y={330} text="운송비 ▲" bg={c.pills[1]} fg={c.pillFg} s={pop(f, 14)} f={f} rot={3} />
      <Tag x={540 - camX * 0.6} y={1470} text="물건 가격까지 ▲" bg={c.pills[2]} fg={c.pillFg} s={pop(f, 30)} f={f} size={62} />
      {/* 플루: 빵집 앞, 가격표를 보고 깜짝 */}
      <Mascot x={850 - camX * 0.8} y={1760} h={300} seed={3} color="blue" look={{ x: -0.8, y: -0.9 }} wide={1} armUp={0.8} emote="!!" emoteT={30} />
      {/* 앞층: 흐린 가로등과 화분 (가까울수록 빠르게) */}
      <div style={{ position: "absolute", left: -60 - camX * 1.4, top: 1080, width: 90, height: 900, background: c.fg, borderRadius: 40, filter: "blur(6px)", opacity: 0.85 }} />
      <div style={{ position: "absolute", left: -140 - camX * 1.4, top: 1620, width: 360, height: 360, borderRadius: 180, background: look === "A" ? P.b700 : "#1F5C4A", filter: "blur(10px)", opacity: 0.9 }} />
    </AbsoluteFill>
  );
};
