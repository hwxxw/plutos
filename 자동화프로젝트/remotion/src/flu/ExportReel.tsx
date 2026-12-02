import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Mascot } from "../blue/Mascot";
import { Backdrop } from "../blue/Paper";
import { ChipG } from "../blue/shapes";
import { FLOOR, P, bob, easeOut, lerp, pop, ramp, sway } from "../blue/theme";

// ─────────────────────────────────────────────────────────────
// 플루 숏폼 "한국은 역대급으로 버는데, 왜 우리 지갑은 그대로?" (크리스, 차분한 톤, 46초)
// 사실: 산업통상부 12/1 발표 — 11월 수출 1,216억 달러(월간 최대), 반도체 629.8억 달러 51.8%(첫 절반 돌파),
//       1~11월 누적 1조 518억 달러(11/19 연간 1조 달러 돌파).
// 콘티(사용자): 1 훅(돈다발→텅 빈 지갑) · 2 수출 신기록(컨테이너가 쌓이며 1조 달러) ·
//              3 반도체 호황(세계 AI 데이터센터로 반도체 공급) · 4 온도차(바쁜 반도체 공장 vs 한산한 플루 마을 상점) · 5 CTA(지갑 든 플루)
// ─────────────────────────────────────────────────────────────
const F = FONT_FAMILY;
const FPS = 30;
const s = (sec: number) => Math.round(sec * FPS);
const CUE = {
  rich: s(1.06), why: s(3.18), wallet: s(3.56),
  yday: s(5.38), first: s(9.06), tril: s(10.74), broke: s(11.76),
  nov: s(13.56), half: s(14.82), chip: s(15.72),
  ai: s(18.16), kchip: s(20.86), boom: s(22.8),
  firm: s(25.54), money: s(26.46), all: s(28.2), pay: s(30.12), notsame: s(32.18),
  index: s(33.66), feel: s(34.64), differ: s(35.52),
  you: s(37.3), better: s(38.7), ask: s(39.46),
  easy: s(41.0), plu: s(43.44), follow: s(44.14),
};
export const EXPORT_TOTAL = s(46.5);
// 장면 경계 = 해당 문장 시작 0.12초 전 (문장 1 / 2 / 3–4 / 5–6 / 7–8)
const B = [0, s(5.276 - 0.12), s(12.85 - 0.12), s(24.739 - 0.12), s(37.213 - 0.12), EXPORT_TOTAL];

const txt = (size: number, color: string = P.ink, weight = 900): React.CSSProperties => ({
  fontFamily: F, fontSize: size, fontWeight: weight, color, letterSpacing: "-0.035em", whiteSpace: "nowrap", lineHeight: 1.1,
});
const Tag: React.FC<{ x: number; y: number; text: string; s: number; f: number; dark?: boolean; light?: boolean; size?: number; rot?: number }> = ({ x, y, text, s: k, f, dark, light, size = 50, rot = 0 }) =>
  k > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y + bob(f, x + y, 4, 62), transform: `translate(-50%,-50%) rotate(${rot + sway(f, x, 1.6, 74)}deg) scale(${k})`, background: light ? P.white : dark ? P.b900 : P.b600, borderRadius: 999, padding: `${size * 0.28}px ${size * 0.7}px ${size * 0.36}px`, ...txt(size, light ? P.b900 : P.white), boxShadow: `0 ${size * 0.18}px 0 ${P.b900}30` }}>
      {text}
    </div>
  ) : null;
const punch = (lf: number) => 1.05 - 0.05 * ramp(lf, 0, 10, easeOut);

// 플루 손 위치(화면 좌표): Mascot 캔버스 어깨 + 손 목표(팔 길이 210 단위, 어깨 808,722)
const handAt = (x: number, y: number, h: number, hand: { x: number; y: number }) => {
  const k = h / 1125;
  const cx = 808 + hand.x * 210;
  const cy = 722 - hand.y * 210;
  return { x: x + (cx - 527) * k, y: y + (cy - 1148) * k };
};

// 지갑 (열림 0..1, 비었으면 먼지)
const Wallet: React.FC<{ x: number; y: number; open: number; f: number; scale?: number }> = ({ x, y, open, f, scale = 1 }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <g transform={`scale(${scale}) rotate(${sway(f, 9, 4, 40)})`}>
      <rect x={-90} y={-50} width={180} height={110} rx={20} fill={P.b800} />
      <g transform={`translate(-90 -50) rotate(${-open * 42})`}>
        <rect x={0} y={0} width={180} height={50} rx={18} fill={P.b700} />
      </g>
      <rect x={40} y={0} width={60} height={34} rx={14} fill={P.b500} />
      <circle cx={82} cy={17} r={7} fill={P.b200} />
      {open > 0.4
        ? [0, 1, 2].map((k) => {
            const t = (f / 22 + k / 3) % 1;
            return <circle key={k} cx={-24 + k * 24 + Math.sin(f / 6 + k) * 8} cy={-70 - t * 100} r={6 + t * 9} fill={P.b300} opacity={(1 - t) * 0.8} />;
          })
        : null}
    </g>
  </svg>
);

// 지폐 다발
const Bills: React.FC<{ x: number; y: number; w?: number; f: number; seed: number }> = ({ x, y, w = 130, f, seed }) => (
  <g transform={`translate(${x} ${y + Math.sin(f / 30 + seed) * 2})`}>
    <rect x={-w / 2} y={-34} width={w} height={34} rx={6} fill={P.b200} stroke={P.b600} strokeWidth={4} />
    <rect x={-w / 2 + 10} y={-28} width={w - 20} height={22} rx={4} fill="none" stroke={P.b400} strokeWidth={3} />
    <circle cx={0} cy={-17} r={9} fill={P.b400} />
    <rect x={-8} y={-36} width={16} height={38} fill={P.b600} />
  </g>
);

// ── 1. 훅: 돈다발을 바라보다 텅 빈 지갑 ──────────────────────
const S1: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const look = f < CUE.why;
  const turnBack = ramp(f, CUE.why - 6, 10, easeOut);
  const lift = ramp(f, CUE.why, 12, easeOut);
  const open = ramp(f, CUE.wallet + 6, 10);
  const hx = 680;
  const hy = FLOOR + 40;
  const H = 480;
  const hand = { x: lerp(0.44, 0.55, lift), y: lerp(-0.88, 0.25, lift) };
  const hp = handAt(hx, hy, H, hand);
  const glow = 0.6 + 0.4 * Math.sin(f / 8);
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `scale(${punch(lf) + lf * 0.0006})` }}>
      <Backdrop camX={Math.sin(lf / 40) * 8} zoom={1} floorY={FLOOR + 40} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <circle cx={290} cy={1010} r={380} fill={P.b100} opacity={glow} />
        {Array.from({ length: 9 }).flatMap((_, row) =>
          Array.from({ length: 9 - row }).map((__, col) => (
            <Bills key={`${row}_${col}`} x={60 + col * 58 + row * 29} y={FLOOR + 40 - row * 44} w={110} f={f} seed={row * 9 + col} />
          )),
        )}
        {Array.from({ length: 6 }).map((_, i) => {
          const t = (f / 50 + i / 6) % 1;
          return <path key={`sp${i}`} d="M0,-14 L4,-4 L14,0 L4,4 L0,14 L-4,4 L-14,0 L-4,-4 Z" fill={P.white} transform={`translate(${150 + i * 60} ${1180 - t * 160}) scale(${Math.sin(t * Math.PI)})`} />;
        })}
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", transform: `scale(${pop(f, 4)})`, ...txt(76, P.ink) }}>
        한국은 <span style={{ color: P.b600 }}>역대급</span>으로 버는데,
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 420, textAlign: "center", transform: `scale(${pop(f, CUE.why)})`, ...txt(100, P.ink) }}>
        왜 우리 <span style={{ color: P.b600 }}>지갑은</span> 그대로?
      </div>
      <Mascot x={hx} y={hy} h={H} seed={2} turn={-0.7 * (1 - turnBack)} look={look ? { x: -1, y: 0.2 } : { x: 0.6, y: 0.5 }} wide={f > CUE.wallet + 10 ? 1 : 0} happy={look && f > CUE.rich ? 1 : 0} handR={hand} shake={f > CUE.wallet + 14 ? 0.2 : 0} emote={f > CUE.wallet + 16 ? "sweat" : undefined} emoteT={f - CUE.wallet - 16} />
      {lift > 0.05 ? <Wallet x={hp.x + 40} y={hp.y - 40} open={open} f={f} scale={0.9 * lift} /> : null}
    </AbsoluteFill>
  );
};

// ── 2. 수출 신기록: 컨테이너가 쌓이며 1조 달러 ────────────────
const S2: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const COLS = 5;
  const ROWS = 6;
  const W = 150;
  const Hc = 74;
  const x0 = 540 - (COLS * W) / 2;
  const base = FLOOR + 100;
  const tril = ramp(f, CUE.tril - 8, 18, easeOut);
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `scale(${punch(lf) + lf * 0.0004})` }}>
      <Backdrop camX={Math.sin(lf / 50) * 10} zoom={1} floorY={base} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[0, 1].map((k) => (
          <g key={k} transform={`translate(${70 + k * 940} ${base})`}>
            <rect x={-12} y={-560} width={24} height={560} fill={P.b300} />
            <rect x={k ? -260 : -40} y={-570} width={300} height={22} fill={P.b300} />
          </g>
        ))}
        {Array.from({ length: COLS * ROWS }).map((_, i) => {
          const r = Math.floor(i / COLS);
          const c = r % 2 ? COLS - 1 - (i % COLS) : i % COLS;
          const at = B[1] + 4 + i * 5.4;
          const t = ramp(f, at, 10, easeOut);
          if (t <= 0) return null;
          const y = base - (r + 1) * Hc;
          const col = [P.b600, P.b300, P.white, P.b400, P.b700][(i * 7) % 5];
          return (
            <g key={i} transform={`translate(${x0 + c * W + 4} ${y - (1 - t) * 500})`}>
              <rect width={W - 8} height={Hc - 6} rx={6} fill={col} stroke={P.b800} strokeWidth={4} />
              {[1, 2, 3, 4].map((k) => <line key={k} x1={(k * (W - 8)) / 5} x2={(k * (W - 8)) / 5} y1={8} y2={Hc - 14} stroke={P.b800} strokeOpacity={0.35} strokeWidth={4} />)}
            </g>
          );
        })}
      </svg>
      <Tag x={540} y={220} text="어제 발표 · 수출 실적" s={pop(f, CUE.yday)} f={f} light size={42} />
      <Tag x={540} y={340} text="사상 처음" s={pop(f, CUE.first)} f={f} dark size={52} rot={-2} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 410, textAlign: "center", transform: `scale(${pop(f, CUE.tril - 6, FPS, 9, 200)})`, ...txt(200, P.b600) }}>
        {tril < 1 ? `${Math.round(tril * 10000).toLocaleString("ko-KR")}억` : "1조"}
        <span style={{ fontSize: 80, color: P.b800 }}> 달러</span>
      </div>
      <Tag x={540} y={680} text="연간 수출 돌파!" s={pop(f, CUE.broke)} f={f} size={54} rot={2} />
      <Mascot x={960} y={base} h={200} seed={4} turn={-0.6} look={{ x: -0.6, y: -1 }} wide={f > CUE.tril ? 1 : 0} armUp={f > CUE.broke ? 1 : 0} armLUp={f > CUE.broke ? 1 : 0} />
    </AbsoluteFill>
  );
};

// ── 3. 반도체 호황: 세계 AI 데이터센터로 ─────────────────────
const DC: React.FC<{ x: number; y: number; f: number; on: number; seed: number }> = ({ x, y, f, on, seed }) => (
  <g transform={`translate(${x} ${y}) scale(${on})`}>
    <rect x={-60} y={-70} width={120} height={80} rx={10} fill={P.b800} />
    {[0, 1, 2, 3].map((k) => <rect key={k} x={-48 + k * 26} y={-58} width={18} height={56} rx={3} fill={Math.floor(f / (5 + k) + seed) % 2 ? P.b300 : P.b500} />)}
    <text y={36} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={22} fill={P.b800}>AI</text>
  </g>
);
const S3: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const KR = { x: 760, y: 780 };
  const centers = [
    { x: 200, y: 640, at: CUE.ai },
    { x: 440, y: 560, at: CUE.ai + 8 },
    { x: 320, y: 960, at: CUE.ai + 16 },
    { x: 900, y: 1060, at: CUE.ai + 24 },
    { x: 600, y: 1120, at: CUE.ai + 32 },
  ];
  const boom = ramp(f, CUE.boom - 4, 16, easeOut);
  const speed = 0.018 * (1 + boom * 1.6);
  const share = 0.518 * ramp(f, CUE.half - 4, 24, easeOut);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: P.b100, transform: `scale(${punch(lf) + lf * 0.0004})` }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[
          "M80,520 Q160,430 300,470 Q360,560 300,640 Q220,720 140,680 Q60,620 80,520 Z",
          "M360,470 Q460,420 560,470 Q600,560 520,620 Q420,640 370,580 Z",
          "M260,820 Q340,780 400,860 Q420,980 360,1080 Q280,1100 250,980 Q230,880 260,820 Z",
          "M560,640 Q700,600 820,660 Q860,760 800,840 Q700,860 620,800 Q560,740 560,640 Z",
          "M820,980 Q920,960 980,1030 Q960,1110 880,1110 Q820,1080 820,980 Z",
          "M520,1060 Q600,1040 660,1100 Q640,1170 570,1170 Q510,1130 520,1060 Z",
        ].map((d, i) => <path key={i} d={d} fill={P.b200} transform={`translate(0 ${Math.sin(f / 60 + i) * 2})`} />)}
        <circle cx={KR.x} cy={KR.y} r={30 + Math.sin(f / 6) * 4} fill={P.b600} opacity={0.25} />
        <circle cx={KR.x} cy={KR.y} r={16} fill={P.b600} />
        <text x={KR.x + 26} y={KR.y - 22} fontFamily={F} fontWeight={900} fontSize={34} fill={P.b800}>한국</text>
        {centers.map((c, i) => {
          const on = pop(f, c.at);
          const mx = (KR.x + c.x) / 2;
          const my = Math.min(KR.y, c.y) - 160;
          const path = `M${KR.x},${KR.y} Q${mx},${my} ${c.x},${c.y}`;
          return (
            <g key={i}>
              {on > 0.05 ? <path d={path} fill="none" stroke={P.b400} strokeWidth={5} strokeDasharray="12 12" strokeDashoffset={-f * 2} opacity={0.8} /> : null}
              {on > 0.5
                ? [0, 1, 2].map((k) => {
                    const t = (lf * speed + k / 3 + i * 0.13) % 1;
                    const x = (1 - t) * (1 - t) * KR.x + 2 * (1 - t) * t * mx + t * t * c.x;
                    const y = (1 - t) * (1 - t) * KR.y + 2 * (1 - t) * t * my + t * t * c.y;
                    return <g key={k} transform={`translate(${x} ${y}) scale(0.32)`}><ChipG s={70} /></g>;
                  })
                : null}
              <DC x={c.x} y={c.y} f={f} on={on} seed={i} />
            </g>
          );
        })}
      </svg>
      <div style={{ position: "absolute", left: 140, top: 230, width: 800, transform: `scale(${pop(f, CUE.nov)})` }}>
        <div style={{ ...txt(44, P.ink), textAlign: "center" }}>11월 수출 1,216억 달러</div>
        <div style={{ marginTop: 18, height: 64, borderRadius: 32, background: P.white, border: `5px solid ${P.b800}`, overflow: "hidden", position: "relative" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${share * 100}%`, background: P.b600 }} />
          <div style={{ position: "absolute", left: 24, top: 8, ...txt(40, P.white) }}>반도체 {(share * 100).toFixed(1)}%</div>
        </div>
      </div>
      <Tag x={540} y={1330} text="AI 데이터센터 투자 ↑" s={pop(f, CUE.ai)} f={f} dark size={50} />
      <Tag x={540} y={1460} text="한국 반도체 수요 폭발" s={pop(f, CUE.boom, FPS, 9, 200)} f={f} size={56} />
      <Mascot x={900} y={1010} h={180} seed={5} turn={-0.5} look={{ x: -1, y: -0.4 }} wide={boom} />
    </AbsoluteFill>
  );
};

// ── 4. 온도차: 위 = 바쁜 반도체 공장 / 아래 = 한산한 플루 마을 상점 ──────
const S4: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const split = 900;
  const coinOn = f > CUE.money;
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `scale(${punch(lf)})` }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: split, background: P.b700, overflow: "hidden" }}>
        <svg width={1080} height={split} style={{ position: "absolute" }}>
          {[0, 1, 2].map((k) => {
            const ph = (f / 40 + k / 3) % 1;
            return <circle key={k} cx={300 + k * 40 + ph * 40} cy={240 - ph * 200} r={30 + ph * 40} fill={P.b400} opacity={0.7 - ph * 0.6} />;
          })}
          <rect x={250} y={230} width={60} height={200} fill={P.b900} />
          <rect x={140} y={400} width={800} height={360} rx={16} fill={P.b600} />
          {Array.from({ length: 10 }).map((_, i) => <rect key={i} x={180 + i * 74} y={450} width={52} height={70} rx={6} fill={Math.floor(f / 5 + i) % 3 ? P.b200 : P.white} />)}
          <rect x={0} y={780} width={1080} height={40} fill={P.b900} />
          {Array.from({ length: 8 }).map((_, i) => <g key={i} transform={`translate(${((f * 9 + i * 140) % 1200) - 60} 770) scale(0.4)`}><ChipG s={70} /></g>)}
          {coinOn ? Array.from({ length: 8 }).map((_, i) => { const t = ((f - CUE.money) / 35 + i / 8) % 1; return <circle key={`c${i}`} cx={180 + ((i * 113) % 720)} cy={60 + t * 300} r={20} fill={P.b300} stroke={P.b900} strokeWidth={4} />; }) : null}
        </svg>
        <Tag x={540} y={120} text="반도체 기업 ↑" s={pop(f, CUE.firm)} f={f} light size={52} />
      </div>
      <div style={{ position: "absolute", left: 0, top: split, width: 1080, height: 1920 - split, overflow: "hidden" }}>
        <Backdrop camX={0} zoom={1} floorY={760} />
        <svg width={1080} height={1020} style={{ position: "absolute" }}>
          {[{ x: 230, name: "빵집" }, { x: 850, name: "옷가게" }].map((sh, i) => (
            <g key={i} transform={`translate(${sh.x} 760)`}>
              <rect x={-170} y={-360} width={340} height={360} rx={12} fill={P.white} />
              <rect x={-190} y={-400} width={380} height={56} rx={10} fill={P.b300} />
              <text x={0} y={-362} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={34} fill={P.b900}>{sh.name}</text>
              <rect x={-130} y={-300} width={150} height={150} rx={10} fill={P.b100} />
              <rect x={50} y={-210} width={90} height={210} rx={8} fill={P.b200} />
              <g transform={`translate(95 -250) rotate(${Math.sin(f / 14 + i) * 8})`}>
                <line x1={0} y1={-20} x2={0} y2={0} stroke={P.b800} strokeWidth={3} />
                <rect x={-46} y={0} width={92} height={36} rx={8} fill={P.b600} />
                <text x={0} y={26} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={20} fill={P.white}>영업중</text>
              </g>
            </g>
          ))}
          <g transform={`translate(${((f * 3) % 1300) - 100} 740) rotate(${f * 6})`}>
            <path d="M0,-14 Q14,0 0,14 Q-14,0 0,-14 Z" fill={P.b300} />
          </g>
        </svg>
        <Mascot x={540} y={760} h={280} seed={7} color="steel" turn={f < CUE.pay ? 0.6 : 0} look={f < CUE.pay ? { x: 1, y: -0.2 } : { x: 0, y: 0.5 }} sly={f > CUE.notsame ? 0.45 : 0} emote={f > CUE.pay + 10 ? "sweat" : undefined} emoteT={f - CUE.pay - 10} />
        <Tag x={540} y={130} text="다른 산업 매출 · 우리 월급" s={pop(f, CUE.all)} f={f} dark size={44} />
        <Tag x={540} y={230} text="= 그대로" s={pop(f, CUE.notsame - 4)} f={f} size={48} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: split - 6, height: 12, background: P.white }} />
      <Tag x={540} y={split} text="경제지표 ≠ 체감 경기" s={pop(f, CUE.index)} f={f} light size={52} />
    </AbsoluteFill>
  );
};

// ── 5. CTA: 지갑을 든 플루 ───────────────────────────────────
const S5: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const cam = Math.sin(lf / 30) * 10;
  const press = f > CUE.follow + 10 && f < CUE.follow + 22 ? 0.9 : 1;
  const H = 520;
  const px = 500 + cam * 0.6;
  const py = FLOOR + 160;
  const hand = { x: 0.6, y: 0.45 };
  const hp = handAt(px, py, H, hand);
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `scale(${punch(lf)})` }}>
      <Backdrop camX={cam} zoom={1} floorY={FLOOR + 160} />
      <Tag x={540} y={260} text="요즘 경기, 좋아졌나요?" s={pop(f, CUE.you)} f={f} dark size={60} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 400, textAlign: "center", transform: `scale(${pop(f, CUE.easy)})`, ...txt(64, P.ink) }}>
        더 쉬운 <span style={{ color: P.b600 }}>경제 이야기</span>
      </div>
      <Tag x={540} y={540} text="플루" s={pop(f, CUE.plu)} f={f} light size={56} />
      <Mascot x={px} y={py} h={H} seed={9} turn={f < CUE.ask ? 0.35 : 0} look={{ x: 0, y: -0.1 }} tilt={f < CUE.ask ? sway(f, 2, 6, 40) : 0} happy={f > CUE.easy ? 1 : 0} handR={hand} armLUp={f > CUE.plu ? 0.9 : 0} />
      <Wallet x={hp.x + 40} y={hp.y - 30} open={f > CUE.ask && f < CUE.easy ? 1 : 0.15} f={f} scale={0.95} />
      <div style={{ position: "absolute", left: 540, top: 1680, transform: `translate(-50%,-50%) scale(${pop(f, CUE.follow, FPS, 9, 200) * press})`, background: P.b600, borderRadius: 999, padding: "26px 80px 32px", boxShadow: `0 14px 0 ${P.b900}`, ...txt(72, P.white) }}>+ 팔로우</div>
    </AbsoluteFill>
  );
};

const SCENES = [S1, S2, S3, S4, S5];
const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);

export const ExportReel: React.FC<{ vo?: string; bgm?: string; silent?: boolean }> = ({ vo = "vo/flu_export_vo.wav", bgm = "trust/bgm_lf_bull.mp3", silent }) => {
  const f = useCurrentFrame();
  const i = Math.max(0, B.findIndex((b, k) => f >= b && f < B[k + 1]));
  const C = SCENES[Math.min(i, 4)];
  const lf = f - B[Math.min(i, 4)];
  const pops = [CUE.why, CUE.yday, CUE.first, CUE.broke, CUE.nov, CUE.ai, CUE.firm, CUE.all, CUE.index, CUE.you, CUE.easy, CUE.plu];
  return (
    <AbsoluteFill style={{ background: P.paper }}>
      <C f={f} lf={lf} />
      {silent ? null : (
        <>
          <Audio src={staticFile(vo)} />
          <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 10, EXPORT_TOTAL - 30, EXPORT_TOTAL], [0, 0.11, 0.11, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
          {B.slice(1, 5).map((b, k) => <Sfx key={`w${k}`} at={b - 4} src="premium/swoosh.wav" v={0.26} />)}
          {pops.map((p, k) => <Sfx key={`p${k}`} at={p} src="sfx/pop.wav" v={0.26} />)}
          {Array.from({ length: 10 }).map((_, k) => <Sfx key={`ct${k}`} at={B[1] + 14 + k * 16} src="sfx/click.wav" v={0.14} />)}
          <Sfx at={CUE.tril} src="sfx/impact.wav" v={0.4} />
          <Sfx at={CUE.wallet + 10} src="sfx/whoosh-low.wav" v={0.2} />
          <Sfx at={CUE.boom} src="sfx/riser.wav" v={0.18} />
          {Array.from({ length: 5 }).map((_, k) => <Sfx key={`c${k}`} at={CUE.money + k * 8} src="sfx/tick.wav" v={0.22} />)}
          <Sfx at={CUE.follow + 10} src="sfx/click.wav" v={0.5} />
          <Sfx at={CUE.follow} src="sfx/sparkle.wav" v={0.3} />
        </>
      )}
    </AbsoluteFill>
  );
};
