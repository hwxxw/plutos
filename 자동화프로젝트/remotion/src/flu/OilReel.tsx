import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Mascot } from "../blue/Mascot";
import { Backdrop } from "../blue/Paper";
import { DropG } from "../blue/shapes";
import { FLOOR, P, bob, clamp, easeOut, lerp, pop, ramp, sway } from "../blue/theme";

// ─────────────────────────────────────────────────────────────
// 플루 숏폼 "기름값이 오르는데, 왜 빵값까지?" (30초, 크리스 나레이션)
// 그림체: 기존 파란 한 톤 종이. 레퍼런스에서 가져온 것은 '구도' —
// 장면마다 구도를 바꾼다: 글자 훅 → 넓은 풍경 → 얼굴 클로즈업 → 아이소메트릭 →
// 창문 프레임 → 점 격자 데이터 → 위에서 본 지도 → 미디엄 샷.
// 모든 장면은 앞/중간/뒤 3층, 가까운 층일수록 카메라를 더 빨리 따라 움직인다.
// 자막 없음. 숫자·핵심어만 알약 태그로.
// ─────────────────────────────────────────────────────────────
const F = FONT_FAMILY;
const FPS = 30;
// 나레이션 단어 시각(초, STT) → 프레임
const s = (sec: number) => Math.round(sec * FPS);
const CUE = {
  gas: s(0.28), why: s(1.48), bread: s(1.7), worry: s(2.16),
  dec: s(3.02), mideast: s(4.12), supply: s(4.76), intl: s(5.74), pct: s(6.78), rose: s(7.36),
  but: s(8.02), car: s(8.6), nocar: s(8.98), worry2: s(9.58),
  bread2: s(10.52), flour: s(11.5), haul: s(12.02), factory: s(12.88), energy: s(13.7),
  oil: s(14.78), prod: s(16.12), ship: s(16.64), grow: s(17.1), goods: s(17.92), rise: s(18.72),
  raw: s(19.82), problem: s(20.54), prices: s(21.4), shock: s(22.88),
  you: s(24.02), again: s(24.88), ask: s(25.56),
  easy: s(26.1), econ: s(26.56), plu: s(27.88), follow: s(28.34),
};
// 장면 경계 = 각 문장 시작 0.12초 전
const LINE_START = [0.221, 2.961, 7.981, 10.417, 14.71, 19.473, 23.96, 26.041];
export const OIL_TOTAL = s(29.6);
const B = [...LINE_START.map((t, i) => (i === 0 ? 0 : s(t - 0.12))), OIL_TOTAL];

const txt = (size: number, color: string = P.ink, weight = 900): React.CSSProperties => ({
  fontFamily: F, fontSize: size, fontWeight: weight, color, letterSpacing: "-0.035em", whiteSpace: "nowrap", lineHeight: 1.1,
});

const Tag: React.FC<{ x: number; y: number; text: string; s: number; f: number; dark?: boolean; light?: boolean; size?: number; rot?: number }> = ({ x, y, text, s, f, dark, light, size = 50, rot = 0 }) =>
  s > 0.01 ? (
    <div
      style={{
        position: "absolute", left: x, top: y + bob(f, x + y, 4, 62), transform: `translate(-50%,-50%) rotate(${rot + sway(f, x, 1.6, 74)}deg) scale(${s})`,
        background: light ? P.white : dark ? P.b900 : P.b600, color: light ? P.b900 : P.white, borderRadius: 999, padding: `${size * 0.28}px ${size * 0.7}px ${size * 0.36}px`,
        ...txt(size, light ? P.b900 : P.white), boxShadow: `0 ${size * 0.18}px 0 ${P.b900}30`,
      }}
    >
      {text}
    </div>
  ) : null;

// 장면 시작 때 살짝 밀고 들어오는 카메라
const punch = (lf: number) => 1.06 - 0.06 * ramp(lf, 0, 10, easeOut);

// ── 1. 글자 훅 (클로즈업 타이포) ────────────────────────────
const S1: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const z = 1 + lf * 0.0009;
  const line = (at: number) => ({ s: pop(f, at), y: (1 - ramp(f, at, 10, easeOut)) * 60 });
  const l1 = line(CUE.gas);
  const l2 = line(CUE.why);
  const l3 = line(CUE.worry);
  const peek = ramp(f, CUE.worry + 6, 14, easeOut);
  return (
    <AbsoluteFill style={{ background: P.floor, overflow: "hidden" }}>
      {/* 뒤층: 천천히 떠다니는 기름방울·빵 실루엣 */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 12 }).map((_, i) => {
          const x = (i * 173) % 1080;
          const y = ((i * 311 + f * (0.6 + (i % 3) * 0.25)) % 2100) - 100;
          return i % 3 ? (
            <g key={i} transform={`translate(${x} ${1920 - y}) rotate(${sway(f, i, 12, 90)}) scale(${1.4 + (i % 2)})`} opacity={0.18}>
              <path d="M0,-34 C10,-20 22,-6 22,8 C22,22 12,30 0,30 C-12,30 -22,22 -22,8 C-22,-6 -10,-20 0,-34 Z" fill={P.b500} />
            </g>
          ) : (
            <ellipse key={i} cx={x} cy={1920 - y} rx={70} ry={38} fill={P.b700} opacity={0.35} />
          );
        })}
      </svg>
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 560 + l1.y, textAlign: "center", transform: `scale(${l1.s})`, ...txt(96, P.b200) }}>기름값이 오르는데,</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 720 + l2.y, display: "flex", justifyContent: "center", gap: 26, transform: `scale(${l2.s})`, ...txt(138, P.white) }}>
          <span>왜</span>
          <span style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: -8, right: -8, bottom: 6, height: 40 * ramp(f, CUE.bread, 8), background: P.b600, borderRadius: 10, zIndex: 0 }} />
            <span style={{ position: "relative", color: P.b300, display: "inline-block", transform: `rotate(${f >= CUE.bread ? Math.sin(f * 0.5) * 3 * (1 - ramp(f, CUE.bread, 30)) : 0}deg)` }}>빵값</span>
          </span>
          <span>까지</span>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 900 + l3.y, textAlign: "center", transform: `scale(${l3.s})`, ...txt(138, P.white) }}>걱정해야 할까?</div>
      </AbsoluteFill>
      {/* 앞층: 아래에서 빼꼼 올라오는 플루 */}
      <Mascot x={540 + sway(f, 2, 10, 60)} y={2080 - peek * 330} h={560} seed={2} look={{ x: 0, y: -1 }} wide={peek} shadow={false} emote={peek > 0.8 ? "?" : undefined} emoteT={f - CUE.worry - 18} />
      {/* 앞층 보케 */}
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ position: "absolute", left: 80 + i * 400 - lf * (1.5 + i * 0.4), top: 300 + i * 420 + bob(f, i, 20, 80), width: 120, height: 120, borderRadius: 60, background: P.b700, filter: "blur(14px)", opacity: 0.5 }} />
      ))}
    </AbsoluteFill>
  );
};

// ── 2. 넓은 풍경: 바다 위 유조선 ───────────────────────────
const S2: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const cam = lf * 0.9; // 오른쪽으로 천천히 팬
  const shipX = 300 + lf * 1.1 - cam * 0.6;
  const n = Math.min(4, Math.round(4 * ramp(f, CUE.pct, 12, easeOut)));
  const wave = (k: number, amp: number, speed: number) => Array.from({ length: 30 }).map((_, i) => `${i ? "L" : "M"}${i * 40 - 40},${Math.sin(i * 0.7 + f * speed + k) * amp}`).join("");
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `scale(${punch(lf)})` }}>
      <Backdrop camX={cam} zoom={1} floorY={2000} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {/* 뒤층: 해와 먼 산 */}
        <circle cx={760 - cam * 0.1} cy={1010 + Math.sin(f / 60) * 4} r={110} fill={P.b200} />
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse key={i} cx={i * 300 - cam * 0.2 + 40} cy={1120} rx={260} ry={110 + (i % 2) * 40} fill={i % 2 ? P.b100 : P.b200} opacity={0.9} />
        ))}
        {/* 바다 */}
        <rect x={0} y={1110} width={1080} height={810} fill={P.b500} />
        <rect x={0} y={1110} width={1080} height={20} fill={P.b400} />
        {/* 중간층: 유조선 */}
        <g transform={`translate(${shipX} ${1135 + Math.sin(f / 18) * 5}) rotate(${Math.sin(f / 22) * 1.2})`}>
          <path d="M-260 -20 H260 L220 60 H-230 Z" fill={P.b900} />
          <rect x={-240} y={-36} width={480} height={18} fill={P.b800} />
          {[0, 1, 2, 3].map((k) => <rect key={k} x={-120 + k * 82} y={-70} width={60} height={36} rx={10} fill={P.b300} />)}
          <rect x={-230} y={-140} width={90} height={104} rx={8} fill={P.white} />
          {[0, 1].map((k) => <rect key={k} x={-218 + k * 40} y={-124} width={26} height={18} rx={4} fill={P.b300} />)}
          <rect x={-210} y={-200} width={26} height={62} fill={P.b800} />
          {[0, 1, 2, 3].map((k) => {
            const ph = ((f / 40 + k / 4) % 1);
            return <circle key={k} cx={-197 - ph * 90} cy={-210 - ph * 130} r={14 + ph * 26} fill={P.b100} opacity={0.9 - ph * 0.7} />;
          })}
        </g>
        {/* 앞층: 파도 두 줄 + 떠다니는 드럼통 (빨리 움직임) */}
        <g transform={`translate(${-cam * 1.3 % 40} 1320)`}><path d={wave(0, 14, 0.12)} stroke={P.b300} strokeWidth={10} fill="none" strokeLinecap="round" /></g>
        <g transform={`translate(${-cam * 1.8 % 40} 1560)`}><path d={wave(2, 20, 0.1)} stroke={P.b200} strokeWidth={14} fill="none" strokeLinecap="round" /></g>
        <g transform={`translate(${880 - cam * 1.6} ${1700 + Math.sin(f / 12) * 10}) rotate(${Math.sin(f / 16) * 10})`}>
          <rect x={-55} y={-70} width={110} height={140} rx={18} fill={P.b700} />
          {[-30, 30].map((y) => <rect key={y} x={-55} y={y - 5} width={110} height={10} fill={P.b900} />)}
          <path d="M0,-34 C10,-20 22,-6 22,8 C22,22 12,30 0,30 C-12,30 -22,22 -22,8 C-22,-6 -10,-20 0,-34 Z" fill={P.b200} transform="scale(0.9)" />
        </g>
      </svg>
      {/* 글: 위쪽 하늘 */}
      <Tag x={540} y={230} text="12월 1일" s={pop(f, CUE.dec)} f={f} light size={44} />
      <Tag x={540} y={360} text="중동 원유 공급 불안" s={pop(f, CUE.mideast)} f={f} dark size={44} rot={-2} />
      <Tag x={540} y={520} text="국제유가" s={pop(f, CUE.intl)} f={f} size={56} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 590, textAlign: "center", transform: `scale(${pop(f, CUE.pct, FPS, 9, 200)}) rotate(${sway(f, 4, 2, 50)}deg)`, ...txt(250, P.b600) }}>
        +{n}%<span style={{ fontSize: 90, color: P.b800, marginLeft: 12 }}>↑</span>
      </div>
    </AbsoluteFill>
  );
};

// ── 3. 얼굴 클로즈업: 자동차도 없는데 걱정 ───────────────────
const S3: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const cam = Math.sin(lf / 40) * 12;
  const bub = pop(f, B[2] + 6);
  const x = pop(f, CUE.nocar, FPS, 10, 220);
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `scale(${punch(lf) + lf * 0.0008})` }}>
      <Backdrop camX={cam} zoom={1.3} floorY={1700} />
      {/* 뒤층: 흐린 골목 집들 */}
      <div style={{ position: "absolute", inset: 0, filter: "blur(9px)", transform: `translateX(${-cam * 0.3}px)` }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: "absolute", left: -60 + i * 300, top: 900 - (i % 2) * 140, width: 240, height: 800, background: i % 2 ? P.b100 : P.b200, borderRadius: 12 }}>
            <div style={{ position: "absolute", left: -10, right: -10, top: -40, height: 60, background: P.b300, borderRadius: 10 }} />
            {[0, 1].map((k) => <div key={k} style={{ position: "absolute", left: 40 + k * 100, top: 80, width: 60, height: 80, background: P.white, borderRadius: 8 }} />)}
          </div>
        ))}
      </div>
      {/* 생각 풍선: 자동차에 X */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform={`translate(${560 - cam * 0.6} ${430 + bob(f, 3, 8, 50)}) scale(${bub})`}>
          {[[-170, 10, 120], [-40, -50, 150], [120, -10, 130], [190, 70, 100], [-120, 110, 110], [40, 110, 130]].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={P.white} stroke={P.b200} strokeWidth={8} />
          ))}
          {[[-170, 10, 112], [-40, -50, 142], [120, -10, 122], [190, 70, 92], [-120, 110, 102], [40, 110, 122]].map(([cx, cy, r], i) => (
            <circle key={`i${i}`} cx={cx} cy={cy} r={r} fill={P.white} />
          ))}
          <g transform={`translate(${Math.sin(f / 6) * 4} 40)`}>
            <rect x={-130} y={-30} width={260} height={80} rx={26} fill={P.b600} />
            <path d="M-80 -30 L-50 -90 H50 L80 -30 Z" fill={P.b600} />
            <path d="M-56 -36 L-38 -76 H-6 V-36 Z M6 -36 V-76 H38 L56 -36 Z" fill={P.b100} />
            {[-75, 75].map((cx) => <circle key={cx} cx={cx} cy={52} r={30} fill={P.b900} />)}
          </g>
          <g transform={`translate(0 20) scale(${x}) rotate(${(1 - x) * 30})`}>
            <rect x={-200} y={-22} width={400} height={44} rx={22} fill={P.b900} transform="rotate(35)" />
            <rect x={-200} y={-22} width={400} height={44} rx={22} fill={P.b900} transform="rotate(-35)" />
          </g>
        </g>
        {[[600, 760, 22], [580, 850, 32]].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx - cam * 0.6} cy={cy} r={r * pop(f, B[2] + 2 + i * 2)} fill={P.white} stroke={P.b200} strokeWidth={6} />
        ))}
      </svg>
      {/* 앞층: 아주 크게 잡은 플루 얼굴 */}
      <Mascot x={540 - cam} y={2260} h={1320} seed={4} turn={0.28 * ramp(f, B[2] + 4, 16) - 0.28 * ramp(f, CUE.worry2, 12)} look={{ x: 0.35, y: -1 }} wide={f > CUE.nocar ? 1 : 0.4} shake={f > CUE.worry2 ? 0.25 : 0} emote={f > CUE.worry2 ? "sweat" : undefined} emoteT={f - CUE.worry2} shadow={false} />
    </AbsoluteFill>
  );
};

// ── 4. 아이소메트릭: 밀밭 → 공장 → 트럭 → 빵집 ───────────────
const IS = 1; // 아이소 축척
const iso = (x: number, y: number, z = 0): [number, number] => [540 + (x - y) * 0.866 * IS, 1000 + (x + y) * 0.5 * IS - z * IS];
const IsoBox: React.FC<{ x: number; y: number; w: number; d: number; h: number; top: string; left: string; right: string; z?: number }> = ({ x, y, w, d, h, top, left, right, z = 0 }) => {
  const p = (a: number, b: number, c: number) => iso(a, b, c).join(",");
  return (
    <g>
      <polygon points={`${p(x, y + d, z)} ${p(x + w, y + d, z)} ${p(x + w, y + d, z + h)} ${p(x, y + d, z + h)}`} fill={left} />
      <polygon points={`${p(x + w, y, z)} ${p(x + w, y + d, z)} ${p(x + w, y + d, z + h)} ${p(x + w, y, z + h)}`} fill={right} />
      <polygon points={`${p(x, y, z + h)} ${p(x + w, y, z + h)} ${p(x + w, y + d, z + h)} ${p(x, y + d, z + h)}`} fill={top} />
    </g>
  );
};
const ZS = 1.7;
const toScr = ([x, y]: [number, number], camY: number): [number, number] => [(x - 585) * ZS + 540, (y - 960) * ZS + 1030 + camY];
const S4: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const camY = -lf * 0.6;
  const truckT = clamp((f - CUE.haul + 10) / 90);
  // 도로: 공장(-60,-120) 앞에서 빵집(260,200) 쪽으로 사선
  const tx = lerp(-190, 80, truckT);
  const ty = lerp(-40, 95, truckT);
  const [tsx, tsy] = iso(tx, ty, 0);
  const pts = (a: [number, number][]) => a.map(([x, y]) => iso(x, y).join(",")).join(" ");
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: P.paper, transform: `scale(${punch(lf) + lf * 0.0006})` }}>
      <Backdrop camX={0} zoom={1} floorY={2000} />
      <svg width={1080} height={1920} style={{ position: "absolute", transform: `translateY(${camY}px)` }}>
        <g transform={`translate(540 1030) scale(${ZS}) translate(-585 -960)`}>
        {/* 땅 */}
        <polygon points={pts([[-520, -520], [520, -520], [520, 520], [-520, 520]])} fill={P.b100} />
        {/* 도로 */}
        <polygon points={pts([[-260, -90], [230, 140], [230, 200], [-260, -30]].map(([x, y]) => [x, y] as [number, number]))} fill={P.b300} />
        {Array.from({ length: 7 }).map((_, i) => {
          const a = iso(-230 + i * 68, -60 + i * 34, 0);
          const b = iso(-200 + i * 68, -45 + i * 34, 0);
          return <line key={i} x1={a[0]} y1={a[1] + 28} x2={b[0]} y2={b[1] + 28} stroke={P.white} strokeWidth={6} strokeLinecap="round" />;
        })}
        {/* 뒤: 밀밭 */}
        {Array.from({ length: 30 }).map((_, i) => {
          const [x, y] = iso(-480 + (i % 6) * 34, -470 + Math.floor(i / 6) * 34, 0);
          const sw = Math.sin(f / 10 + i) * 4;
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${pop(f, B[3] + 4 + i)})`}>
              <path d={`M0 0 Q${sw} -30 ${sw * 1.5} -56`} stroke={P.b600} strokeWidth={5} fill="none" />
              <ellipse cx={sw * 1.5} cy={-62} rx={8} ry={16} fill={P.b400} />
            </g>
          );
        })}
        {/* 중간: 공장 + 굴뚝 연기 */}
        <IsoBox x={-200} y={-330} w={150} d={120} h={120} top={P.b500} left={P.b600} right={P.b800} />
        <IsoBox x={-100} y={-310} w={26} d={26} h={230} top={P.b800} left={P.b700} right={P.b900} />
        {[0, 1, 2, 3].map((k) => {
          const ph = (f / 45 + k / 4) % 1;
          const [cx, cy] = iso(-87, -297, 240 + ph * 160);
          return <circle key={k} cx={cx + ph * 40} cy={cy} r={16 + ph * 30} fill={P.white} opacity={0.95 - ph * 0.7} />;
        })}
        {/* 앞: 빵집 */}
        <IsoBox x={250} y={120} w={150} d={130} h={110} top={P.b200} left={P.white} right={P.b200} />
        <IsoBox x={244} y={114} w={162} d={142} h={14} z={110} top={P.b600} left={P.b700} right={P.b800} />
        {(() => {
          const [bx, by] = iso(325, 250, 60);
          return <ellipse cx={bx} cy={by} rx={40} ry={24} fill={P.b300} />;
        })()}
        {/* 트럭 + 밀가루 포대 */}
        <g transform={`translate(${tsx} ${tsy + Math.sin(f) * 1.5})`}>
          <polygon points="-70,-20 30,30 30,-30 -70,-80" fill={P.b700} />
          <polygon points="30,30 70,10 70,-50 30,-30" fill={P.b900} />
          <polygon points="-70,-80 30,-30 70,-50 -30,-100" fill={P.b500} />
          {[[-40, -95], [-10, -80], [-25, -112]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={24} ry={16} fill={P.white} />)}
          <polygon points="30,30 66,12 66,-34 30,-16" fill={P.b600} transform="translate(26 -2)" />
          {[[-50, -10], [10, 20], [70, 0]].map(([x, y], i) => <ellipse key={`w${i}`} cx={x} cy={y + 8} rx={13} ry={15} fill={P.b900} />)}
        </g>
        {/* 에너지 방울: 공장·트럭·빵집 위로 톡톡 */}
        {[iso(-130, -270, 190), [tsx + 70, tsy - 150] as [number, number], iso(325, 185, 200)].map(([x, y], i) => {
          const k = pop(f, CUE.energy + i * 5);
          return k > 0.01 ? (
            <g key={i} transform={`translate(${x} ${y - Math.abs(Math.sin((f - CUE.energy) / 6 + i)) * 18}) scale(${k * 1.4})`}>
              <DropG sym="⚡" />
            </g>
          ) : null;
        })}
        </g>
      </svg>
      {(() => {
        const [mx, my] = toScr([tsx + 5, tsy - 70], camY);
        return <Mascot x={mx} y={my} h={200} seed={5} turn={f < CUE.energy ? 0.85 : 0.85 - 0.85 * ramp(f, CUE.energy, 10)} look={{ x: 1, y: 0.2 }} happy={f < CUE.energy ? 1 : 0} wide={f >= CUE.energy ? 1 : 0} shadow={false} />;
      })()}
      {(() => {
        const [wx, wy] = toScr(iso(-400, -400, 110), camY);
        const [fx, fy] = toScr(iso(-200, -210, 60), camY);
        return (
          <>
            <Tag x={wx} y={wy} text="밀가루" s={pop(f, CUE.flour)} f={f} light size={46} />
            <Tag x={fx - 120} y={fy} text="공장 가동" s={pop(f, CUE.factory)} f={f} light size={46} />
          </>
        );
      })()}
      <Tag x={540} y={1790} text="모두 에너지가 든다" s={pop(f, CUE.energy + 8)} f={f} size={56} />
    </AbsoluteFill>
  );
};

// ── 5. 창문 프레임: 창틀 너머 빵 진열대 ───────────────────────
const S5: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const cam = Math.sin(lf / 50) * 10;
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `scale(${punch(lf) + lf * 0.0005})` }}>
      {/* 뒤층: 가게 안 벽과 오븐 */}
      <AbsoluteFill style={{ background: P.b100, transform: `translateX(${-cam * 0.2}px)` }}>
        <div style={{ position: "absolute", left: 640, top: 300, width: 300, height: 260, background: P.b200, borderRadius: 24 }}>
          <div style={{ position: "absolute", left: 40, right: 40, top: 70, height: 110, borderRadius: 18, background: P.b300, opacity: 0.6 + 0.3 * Math.sin(f / 6) }} />
        </div>
      </AbsoluteFill>
      {/* 중간층: 진열대 두 줄 + 가격표 */}
      <svg width={1080} height={1920} style={{ position: "absolute", transform: `translateX(${-cam * 0.6}px)` }}>
        {[0, 1].map((r) => (
          <g key={r}>
            <rect x={80} y={860 + r * 330} width={920} height={26} rx={8} fill={P.b400} />
            {[0, 1, 2].map((k) => {
              const x = 230 + k * 310;
              const y = 860 + r * 330;
              const up = pop(f, CUE.goods + (r * 3 + k) * 3);
              return (
                <g key={k} transform={`translate(${x} ${y + Math.sin(f / 15 + k + r) * 2})`}>
                  <ellipse cx={0} cy={-62} rx={115} ry={66} fill={(r + k) % 2 ? P.b300 : P.b400} />
                  {[-40, 0, 40].map((dx) => <path key={dx} d={`M${dx - 16} -96 q16 -14 32 0`} stroke={P.b100} strokeWidth={8} fill="none" strokeLinecap="round" />)}
                  <g transform={`translate(0 50) rotate(${sway(f, k + r * 3, 5, 46)})`}>
                    <rect x={-70} y={-16} width={140} height={74} rx={10} fill={P.white} stroke={P.b300} strokeWidth={4} />
                    <path d="M-22 40 L0 8 L22 40 Z" fill={P.b600} transform={`translate(0 ${-up * 10}) scale(${up})`} />
                  </g>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      {/* 유리 반사 */}
      <div style={{ position: "absolute", left: 250 + ((lf * 3) % 1400) - 500, top: -200, width: 70, height: 2400, background: "rgba(255,255,255,0.22)", transform: "rotate(22deg)" }} />
      {/* 앞층: 창틀 (화면 가장자리를 감싸는 프레임) */}
      <div style={{ position: "absolute", inset: 0, border: `70px solid ${P.b900}`, borderTopWidth: 150, borderBottomWidth: 0, transform: `translateX(${-cam * 1.2}px)` }} />
      <div style={{ position: "absolute", left: -40 - cam * 1.2, right: -40, top: 1440, height: 520, background: P.b900 }}>
        <div style={{ height: 34, background: P.b800 }} />
      </div>
      {/* 글 */}
      <Tag x={300} y={330} text="생산비 ▲" s={pop(f, CUE.prod)} f={f} dark size={50} rot={-3} />
      <Tag x={780} y={330} text="운송비 ▲" s={pop(f, CUE.ship)} f={f} dark size={50} rot={3} />
      <Tag x={640} y={1640} text="물건 가격까지 ▲" s={pop(f, CUE.goods, FPS, 9, 200)} f={f} size={58} />
      {/* 창턱 앞 플루 (창에 코 박고 구경) */}
      <Mascot x={190 - cam * 1.2} y={1830} h={330} seed={6} turn={0.7 - 0.7 * ramp(f, CUE.goods, 8)} look={{ x: 0.6, y: -1 }} wide={f > CUE.goods ? 1 : 0.3} armUp={f > CUE.goods ? 0.9 : 0} emote={f > CUE.goods ? "!!" : undefined} emoteT={f - CUE.goods} shadow={false} />
    </AbsoluteFill>
  );
};

// ── 6. 점 격자 데이터: 공급이 빠지면 물가가 솟는다 ─────────────
const S6: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const cols = 7;
  const rows = 9;
  const rise = ramp(f, CUE.prices, 40, easeOut);
  return (
    <AbsoluteFill style={{ background: P.floor, overflow: "hidden", transform: `scale(${punch(lf) + lf * 0.0006})` }}>
      {/* 뒤층: 아주 옅은 격자선 */}
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: 0.12, transform: `translateY(${-lf * 0.3}px)` }}>
        {Array.from({ length: 30 }).map((_, i) => <line key={i} x1={0} x2={1080} y1={i * 80} y2={i * 80} stroke={P.b300} strokeWidth={2} />)}
      </svg>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: cols * rows }).map((_, i) => {
          const c = i % cols;
          const r = Math.floor(i / cols);
          const lost = (r * 5 + c * 3) % 4 === 0 || (r < 3 && c % 2 === 1);
          const t = lost ? ramp(f, CUE.problem + (i % 9) * 2, 16) : 0;
          const x = 150 + c * 82;
          const y = 760 + r * 82 + t * 120;
          const k = pop(f, B[5] + 2 + (r + c));
          return (
            <g key={i} opacity={1 - t}>
              <circle cx={x} cy={y + Math.sin(f / 14 + i) * 2} r={28 * k} fill={P.b300} />
            </g>
          );
        })}
        {/* 빠진 자리 표시 링 */}
        {Array.from({ length: cols * rows }).map((_, i) => {
          const c = i % cols;
          const r = Math.floor(i / cols);
          const lost = (r * 5 + c * 3) % 4 === 0 || (r < 3 && c % 2 === 1);
          return lost ? <circle key={`r${i}`} cx={150 + c * 82} cy={760 + r * 82} r={26} fill="none" stroke={P.b500} strokeWidth={4} strokeDasharray="6 8" opacity={ramp(f, CUE.problem + 10, 10)} /> : null;
        })}
        {/* 물가 막대 */}
        <rect x={830} y={1500 - 40 - rise * 620} width={130} height={40 + rise * 620} rx={18} fill={P.b600} />
        <path d="M895 0 l-50 60 h100 Z" fill={P.b600} transform={`translate(0 ${1500 - 40 - rise * 620 - 80 + Math.sin(f / 5) * 6})`} opacity={rise} />
        <text x={430} y={1560} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={46} fill={P.b200}>원자재 공급</text>
        <text x={895} y={1560} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={46} fill={P.b200}>물가</text>
      </svg>
      <Tag x={540} y={420} text="공급 충격" s={pop(f, CUE.shock, FPS, 8, 220)} f={f} light size={110} />
      <Mascot x={540} y={1840} h={210} seed={7} turn={0.6 * ramp(f, CUE.prices, 12) - 0.6 * ramp(f, CUE.shock, 6)} look={{ x: 0.5, y: -1 }} wide={f > CUE.shock ? 1 : 0.4} lift={f > CUE.shock ? Math.max(0, Math.sin((f - CUE.shock) / 4)) * 30 * (f < CUE.shock + 12 ? 1 : 0) : 0} armUp={f > CUE.shock ? 1 : 0} armLUp={f > CUE.shock ? 1 : 0} shadow={false} />
    </AbsoluteFill>
  );
};

// ── 7. 위에서 본 마을 지도 + 질문 ─────────────────────────────
const S7: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const rot = -6 + lf * 0.05;
  const zoom = 1.15 - lf * 0.0015;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: P.b100 }}>
      <AbsoluteFill style={{ transform: `rotate(${rot}deg) scale(${zoom})` }}>
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }} viewBox="0 0 1080 1920">
          {/* 길 */}
          {[300, 760, 1220, 1680].map((y) => <rect key={y} x={-300} y={y} width={1700} height={70} fill={P.b200} />)}
          {[220, 640, 1060].map((x) => <rect key={x} x={x - 35} y={-300} width={70} height={2500} fill={P.b200} />)}
          {/* 블록(지붕) */}
          {Array.from({ length: 16 }).map((_, i) => {
            const cx = (i % 4) * 420 - 110;
            const cy = Math.floor(i / 4) * 460 + 70;
            return (
              <g key={i}>
                <rect x={cx + 50} y={cy + 20} width={250} height={170} rx={16} fill={i % 3 ? P.b300 : P.b400} />
                <rect x={cx + 70} y={cy + 30} width={210} height={14} rx={7} fill={P.b200} />
                <circle cx={cx + 340} cy={cy + 210} r={34} fill={P.b500} />
              </g>
            );
          })}
          {/* 움직이는 차들 */}
          {[0, 1, 2, 3].map((i) => {
            const x = ((lf * (6 + i * 2) + i * 300) % 1600) - 300;
            const y = [318, 778, 1238, 1698][i];
            return <rect key={i} x={i % 2 ? 1300 - x : x} y={y} width={60} height={34} rx={10} fill={P.b700} />;
          })}
        </svg>
      </AbsoluteFill>
      {/* 가운데 둥근 빈터 + 플루 (위를 올려다봄) */}
      <div style={{ position: "absolute", left: 300, top: 1080, width: 480, height: 300, borderRadius: "50%", background: P.paper, boxShadow: `0 10px 0 ${P.b200}` }} />
      <Mascot x={540} y={1250} h={340} seed={8} turn={f < CUE.again ? Math.sin((f - B[6]) / 7) * 0.7 : 0} look={{ x: 0, y: -1 }} tilt={sway(f, 8, 10, 40)} wide={f < CUE.again ? 1 : 0} happy={f >= CUE.again ? 1 : 0} shadow />
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", transform: `scale(${pop(f, CUE.you)}) rotate(${sway(f, 3, 8, 30)}deg)`, ...txt(300, P.b600) }}>?</div>
      <Tag x={540} y={420} text="물가, 다시 오를까?" s={pop(f, s(24.36))} f={f} dark size={62} />
    </AbsoluteFill>
  );
};

// ── 8. 미디엄 샷: 손 흔드는 플루 + 팔로우 ─────────────────────
const S8: React.FC<{ f: number; lf: number }> = ({ f, lf }) => {
  const cam = Math.sin(lf / 30) * 10;
  const press = f > CUE.follow + 10 && f < CUE.follow + 22 ? 0.9 : 1;
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `scale(${punch(lf)})` }}>
      <Backdrop camX={cam} zoom={1} floorY={FLOOR + 160} />
      {/* 뒤층: 둥실 떠다니는 친구 물방울 */}
      {[[170, 760, 120, "sky"], [900, 640, 100, "steel"], [860, 1180, 130, "sky"], [140, 1220, 110, "steel"]].map(([x, y, h, c], i) => (
        <Mascot key={i} x={(x as number) - cam * 0.3} y={(y as number) + bob(f, i, 14, 60)} h={h as number} seed={20 + i} color={c as "sky"} happy={1} wave={i % 2 ? 0.6 : 0} shadow={false} opacity={0.55} />
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 280, textAlign: "center", transform: `scale(${pop(f, CUE.easy)})`, ...txt(72, P.ink) }}>
        더 쉬운 <span style={{ color: P.b600 }}>경제 이야기</span>
      </div>
      <Mascot x={540 + cam * 0.6} y={FLOOR + 160} h={520} seed={9} turn={-0.9 + 0.9 * ramp(f, B[7] + 4, 14)} look={{ x: 0, y: -0.2 }} happy={1} wave={f > CUE.easy ? 1 : 0} armUp={f > CUE.plu ? 0.6 : 0} />
      <Tag x={540} y={520} text="플루" s={pop(f, CUE.plu)} f={f} dark size={64} />
      <div style={{ position: "absolute", left: 540, top: 1640, transform: `translate(-50%,-50%) scale(${pop(f, CUE.follow, FPS, 9, 200) * press})`, background: P.b600, borderRadius: 999, padding: "26px 80px 32px", boxShadow: `0 14px 0 ${P.b900}`, ...txt(72, P.white) }}>
        + 팔로우
      </div>
      {/* 앞층: 반짝이 조각 (빨리) */}
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: (i * 113 + f * 1.5) % 1080, top: ((i * 227 + f * (4 + (i % 3))) % 2000) - 80, width: 22, height: 22, background: i % 2 ? P.b300 : P.b600, borderRadius: 4, transform: `rotate(${f * 6 + i * 40}deg)`, opacity: ramp(f, CUE.follow, 6) }} />
      ))}
    </AbsoluteFill>
  );
};

const SCENES = [S1, S2, S3, S4, S5, S6, S7, S8];

const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);

export const OilReel: React.FC<{ vo?: string; bgm?: string; silent?: boolean }> = ({ vo = "vo/flu_oil_vo.wav", bgm = "trust/bgm_lf_ai.mp3", silent }) => {
  const f = useCurrentFrame();
  const i = Math.max(0, B.findIndex((b, k) => f >= b && f < B[k + 1]));
  const C = SCENES[Math.min(i, 7)];
  const lf = f - B[Math.min(i, 7)];
  const pops = [CUE.gas, CUE.why, CUE.worry, CUE.dec, CUE.mideast, CUE.intl, B[2] + 6, CUE.nocar, CUE.flour, CUE.factory, CUE.energy, CUE.prod, CUE.ship, CUE.goods, CUE.you, s(24.36), CUE.easy, CUE.plu];
  return (
    <AbsoluteFill style={{ background: P.paper }}>
      <C f={f} lf={lf} />
      {/* 장면 바뀔 때 짧은 흰 번쩍 */}
      <AbsoluteFill style={{ background: P.white, opacity: B.slice(1, 8).some((b) => f >= b && f < b + 3) ? 0.35 * (1 - (f - (B.slice(1, 8).find((b) => f >= b && f < b + 3) as number)) / 3) : 0, pointerEvents: "none" }} />
      {silent ? null : (
        <>
          <Audio src={staticFile(vo)} />
          <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 8, OIL_TOTAL - 30, OIL_TOTAL], [0, 0.13, 0.13, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
          {B.slice(1, 8).map((b, k) => <Sfx key={`w${k}`} at={b - 4} src="premium/swoosh.wav" v={0.3} />)}
          {pops.map((p, k) => <Sfx key={`p${k}`} at={p} src="sfx/pop.wav" v={0.28} />)}
          <Sfx at={CUE.pct} src="sfx/impact.wav" v={0.45} />
          <Sfx at={CUE.shock} src="sfx/impact.wav" v={0.5} />
          <Sfx at={CUE.nocar} src="sfx/glitch.wav" v={0.2} />
          <Sfx at={CUE.follow + 10} src="sfx/click.wav" v={0.5} />
          <Sfx at={CUE.follow} src="sfx/sparkle.wav" v={0.3} />
        </>
      )}
    </AbsoluteFill>
  );
};
