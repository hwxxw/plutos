import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/fonts";
import { noise2D } from "@remotion/noise";
import { FONT_FAMILY } from "../fonts";
import { C } from "../daishin/brand";
import { LogoMark, Wordmark } from "../daishin/Logo";

// 한자 大信 전용 고딕 (Noto Sans SC, OFL) — 大·信이 들어 있는 서브셋
// 한자 大·信 전용 나눔명조 (OFL) — 글자마다 다른 파일에 있어 글꼴 이름을 나눠 로드
export const SERIF_DA = "NanumMyeongjoDa";
export const SERIF_SIN = "NanumMyeongjoSin";
export const SERIF = SERIF_DA;
export const serifFor = (ch: string) => (ch === "信" ? SERIF_SIN : SERIF_DA);
export const serifLoaded = Promise.all([
  loadFont({ family: SERIF_DA, url: staticFile("fonts/nanum-myeongjo-108-700-normal.woff2"), weight: "700" }),
  loadFont({ family: SERIF_SIN, url: staticFile("fonts/nanum-myeongjo-100-700-normal.woff2"), weight: "700" }),
]);

// ─── 타임라인 (30fps) ─────────────────────────────────────────────
export const T = {
  snap: 8, // 딱! 로고 + 음악 시작
  shopDraw: 56,
  shopUp: 122,
  phoneUp: 142,
  bubble: 168,
  phoneOut: 205,
  hands: 222,
  keyFly: 240,
  keyLand: 268,
  letters: 290,
  daeshinCenter: 306,
  s2: 332,
  shutterUp: 360,
  light: 395,
  musicPause: 424,
  hanja: 430,
  kunDae: 458,
  midSin: 484,
  musicResume: 522,
  bigTrust: 524,
  s3: 622,
  morph: 646,
  lensMove: 684,
  q1: 714,
  q2: 818,
  balance: 900,
  s4: 960,
  customer: 1000,
  keyHang: 1052,
  logo: 1086,
  copy: 1108,
  end: 1250,
};
export const TRUST_DURATION = T.end;

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const ramp = (f: number, a: number, b: number, from = 0, to = 1) => interpolate(f, [a, b], [from, to], { ...cl, easing: ease });

const W = 1080;
const H = 1920;
const LINE = C.charcoal;

// Trim Paths 처럼 선이 그려지는 path
const Draw: React.FC<{ d: string; p: number; w?: number; color?: string; fill?: string; cap?: "round" | "butt" }> = ({
  d,
  p,
  w = 8,
  color = LINE,
  fill = "none",
  cap = "round",
}) => (
  <path
    d={d}
    pathLength={1}
    fill={fill}
    stroke={color}
    strokeWidth={w}
    strokeLinecap={cap}
    strokeLinejoin="round"
    strokeDasharray="1 1"
    strokeDashoffset={1 - Math.max(0, Math.min(1, p))}
  />
);

// 손맛용 아주 작은 흔들림 (전체 화면에만 1~2px)
const useBreath = () => {
  const f = useCurrentFrame();
  return { x: noise2D("bx", f / 50, 0) * 2.2, y: noise2D("by", 0, f / 50) * 2.2 };
};

// ─── 가게 (닫힘/열림) ─────────────────────────────────────────────
// 기준 좌표: 가게 중심 (540, 840), 폭 520
const Shop: React.FC<{ draw: number; open?: number; light?: number; showDoor?: boolean }> = ({ draw, open = 0, light = 0, showDoor = false }) => {
  const x0 = 280;
  const x1 = 800;
  const awningY = 560;
  const bodyTop = 640;
  const bottom = 1120;
  const shutterTop = 690;
  const scallop = Array.from({ length: 8 })
    .map((_, i) => {
      const a = x0 + (i * (x1 - x0)) / 8;
      const b = a + (x1 - x0) / 8;
      return `${i === 0 ? `M${a},${bodyTop - 20}` : ""} Q${(a + b) / 2},${bodyTop + 22} ${b},${bodyTop - 20}`;
    })
    .join(" ");
  const stripes = Array.from({ length: 13 }).map((_, i) => shutterTop + 30 + i * 32);
  const rolled = open * (bottom - shutterTop);
  return (
    <g>
      {/* 간판 */}
      <Draw d={`M380,470 H700 V530 H380 Z`} p={draw * 1.4} w={7} />
      {/* 차양: 45° 모서리 */}
      <Draw d={`M${x0 - 20},${bodyTop - 20} L${x0 + 40},${awningY} H${x1 - 40} L${x1 + 20},${bodyTop - 20} Z`} p={draw * 1.2} w={8} />
      <Draw d={scallop} p={draw * 1.1 - 0.1} w={6} />
      {/* 몸체 */}
      <Draw d={`M${x0},${bodyTop} V${bottom} M${x1},${bodyTop} V${bottom} M${x0 - 60},${bottom} H${x1 + 60}`} p={draw} w={8} />
      {/* 창 + 문 (열린 가게에서만) */}
      {showDoor ? (
        <g opacity={Math.min(1, open * 1.5)}>
          <rect x={330} y={760} width={220} height={190} rx={6} fill={`rgba(255, 214, 120, ${0.15 + 0.6 * light})`} stroke={LINE} strokeWidth={7} />
          <line x1={440} y1={760} x2={440} y2={950} stroke={LINE} strokeWidth={5} />
          <rect x={600} y={760} width={150} height={360} rx={6} fill={`rgba(34, 180, 139, ${0.12 + 0.3 * light})`} stroke={LINE} strokeWidth={7} />
          <circle cx={725} cy={950} r={8} fill={LINE} />
          {/* 문 옆 열쇠 고리 */}
          <circle cx={775} cy={800} r={6} fill={LINE} />
        </g>
      ) : null}
      {/* 셔터: 올라가며 말림 */}
      <clipPath id="shutterClip">
        <rect x={x0 + 30} y={shutterTop} width={x1 - x0 - 60} height={bottom - shutterTop - rolled} />
      </clipPath>
      <g clipPath="url(#shutterClip)" opacity={showDoor ? 1 - open : 1}>
        <Draw d={`M${x0 + 30},${shutterTop} H${x1 - 30} V${bottom} H${x0 + 30} Z`} p={draw * 1.3 - 0.3} w={7} />
        {stripes.map((y, i) => (
          <Draw key={i} d={`M${x0 + 30},${y} H${x1 - 30}`} p={draw * 1.6 - 0.6 - i * 0.02} w={4} />
        ))}
      </g>
      {open > 0 && !showDoor ? <rect x={x0 + 30} y={shutterTop - 12} width={x1 - x0 - 60} height={24} rx={12} fill={LINE} /> : null}
    </g>
  );
};

// ─── 열쇠 / 돋보기 (같은 도형이 변형) ───────────────────────────────
// m: 0 = 열쇠, 1 = 돋보기. 기준점 = 고리 중심
const KeyLens: React.FC<{ m: number; cx: number; cy: number; s?: number; color?: string; lensFill?: React.ReactNode }> = ({
  m,
  cx,
  cy,
  s = 1,
  color = C.navy,
  lensFill,
}) => {
  const r = interpolate(m, [0, 1], [34, 190]);
  const ring = interpolate(m, [0, 1], [12, 18]);
  const shaft = interpolate(m, [0, 1], [110, 200]);
  const angle = interpolate(m, [0, 1], [0, -45]); // 0 = 아래로, -45 = 오른쪽 아래 사선
  const teeth = 1 - m;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      {lensFill ? (
        <>
          <clipPath id="lensClip">
            <circle r={r - ring / 2} />
          </clipPath>
          <g clipPath="url(#lensClip)">{lensFill}</g>
        </>
      ) : null}
      <circle r={r} fill="none" stroke={color} strokeWidth={ring} />
      <g transform={`rotate(${angle})`}>
        <rect x={-ring / 2 - m * 6} y={r - 2} width={ring + m * 12} height={shaft} rx={ring / 2 + m * 6} fill={color} />
        <g opacity={teeth}>
          <rect x={ring / 2} y={r + shaft - 34} width={26} height={12} fill={color} />
          <rect x={ring / 2} y={r + shaft - 66} width={18} height={12} fill={color} />
        </g>
      </g>
    </g>
  );
};

const Hand: React.FC<{ x: number; y: number; flip?: boolean; o: number }> = ({ x, y, flip, o }) => (
  // 아래에서 올라온 팔 + 손바닥(위로 펼침). 화면 하단 안쪽에서 끝남
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} opacity={o}>
    <path d="M-40,200 L-10,40" stroke={LINE} strokeWidth={70} strokeLinecap="round" />
    <path d="M-40,200 L-10,40" stroke="#fff" strokeWidth={56} strokeLinecap="round" />
    <path d="M-70,10 Q-70,-30 -30,-30 H40 Q70,-30 70,0 Q70,30 40,30 H-40 Q-70,30 -70,10 Z" fill="#fff" stroke={LINE} strokeWidth={7} />
    <path d="M-60,-20 Q-80,-60 -50,-70" fill="none" stroke={LINE} strokeWidth={7} strokeLinecap="round" />
  </g>
);

const Person: React.FC<{ x: number; y: number; s?: number; color?: string; o?: number }> = ({ x, y, s = 1, color = C.green, o = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <circle cx={0} cy={-58} r={20} fill={color} />
    <path d="M-30,0 Q-30,-34 0,-34 Q30,-34 30,0 Z" fill={color} />
  </g>
);

const Bottle: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = LINE }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-12,-130 H12 V-100 Q40,-88 40,-60 V0 H-40 V-60 Q-40,-88 -12,-100 Z" fill="#fff" stroke={color} strokeWidth={7} strokeLinejoin="round" />
    <rect x={-28} y={-56} width={56} height={34} rx={4} fill={C.teal} opacity={0.85} />
  </g>
);

// 저울: tilt -1(왼쪽 아래) ~ 1(오른쪽 아래)
const Scale: React.FC<{ tilt: number; o: number; leftLabel: string; rightLabel: string; labelO: number }> = ({ tilt, o, leftLabel, rightLabel, labelO }) => {
  const a = tilt * 12;
  const half = 230;
  const dy = Math.sin((a * Math.PI) / 180) * half;
  const pan = (x: number, y: number, col: string, label: string) => (
    <g transform={`translate(${x} ${y})`}>
      <line x1={0} y1={0} x2={-60} y2={70} stroke={LINE} strokeWidth={5} />
      <line x1={0} y1={0} x2={60} y2={70} stroke={LINE} strokeWidth={5} />
      <path d="M-80,70 H80 Q60,110 0,110 Q-60,110 -80,70 Z" fill={col} />
      <text x={0} y={162} textAnchor="middle" fontSize={44} fontWeight={800} fill={col} opacity={labelO} style={{ fontFamily: FONT_FAMILY }}>
        {label}
      </text>
    </g>
  );
  return (
    <g opacity={o} transform="translate(540 1430)">
      <line x1={0} y1={0} x2={0} y2={230} stroke={LINE} strokeWidth={9} />
      <path d="M-70,250 H70 L50,230 H-50 Z" fill={LINE} />
      <g transform={`rotate(${a})`}>
        <line x1={-half} y1={0} x2={half} y2={0} stroke={LINE} strokeWidth={9} strokeLinecap="round" />
      </g>
      <circle r={14} fill={LINE} />
      {pan(-half * Math.cos((a * Math.PI) / 180), -dy, C.green, leftLabel)}
      {pan(half * Math.cos((a * Math.PI) / 180), dy, C.navy, rightLabel)}
    </g>
  );
};

// 큰 글자 — 가운데 정렬
const Big: React.FC<{ children: React.ReactNode; y: number; size: number; o?: number; color?: string; weight?: number; serif?: boolean; dy?: number; blur?: number }> = ({
  children,
  y,
  size,
  o = 1,
  color = C.ink,
  weight = 800,
  serif,
  dy = 0,
  blur = 0,
}) => (
  <div
    style={{
      position: "absolute",
      left: 80,
      right: 80,
      top: y,
      textAlign: "center",
      fontSize: size,
      fontWeight: weight,
      color,
      opacity: o,
      letterSpacing: serif ? "0.02em" : "-0.04em",
      lineHeight: 1.25,
      fontFamily: serif ? SERIF : FONT_FAMILY,
      transform: `translateY(${dy}px)`,
      filter: blur ? `blur(${blur}px)` : undefined,
      whiteSpace: "pre-line",
    }}
  >
    {children}
  </div>
);

// ─── 메인 ────────────────────────────────────────────────────────
export const TrustReel: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const br = useBreath();
  const sp = (at: number, damping = 13, stiffness = 140) => spring({ frame: f - at, fps, config: { damping, stiffness } });

  // 배경색: 흰색 → 아침 크림 → 옅은 청록 → 흰색
  const warm = ramp(f, T.light, T.light + 40) * (1 - ramp(f, T.s3 - 10, T.s3 + 10));
  const tealBg = ramp(f, T.s3 - 10, T.s3 + 10) * (1 - ramp(f, T.s4 - 10, T.s4 + 10));
  const bg = `rgb(${255 - warm * 2 - tealBg * 16}, ${255 - warm * 9 - tealBg * 8}, ${255 - warm * 28 - tealBg * 8})`;

  // ── 오프닝: 로고만, 딱! ──
  const logoPop = sp(T.snap, 9, 230);
  const logoLock = sp(T.snap + 3, 12, 200);
  const logoOut = ramp(f, 44, 58);

  // ── S1 ──
  const shopDraw = ramp(f, T.shopDraw, T.shopDraw + 50);
  const shopUp = ramp(f, T.shopUp, T.shopUp + 20);
  const s1Out = ramp(f, T.letters - 4, T.letters + 12);
  const phoneIn = sp(T.phoneUp, 14, 120);
  const phoneOut = ramp(f, T.phoneOut, T.phoneOut + 14);
  const bubbleIn = sp(T.bubble, 10, 200);
  const handsO = ramp(f, T.hands, T.hands + 12) * (1 - s1Out);
  const keyT = ramp(f, T.keyFly, T.keyLand);
  const lettersOut = ramp(f, T.letters, T.letters + 14);
  const toCenter = ramp(f, T.daeshinCenter, T.daeshinCenter + 22);

  // 말풍선 위치 (휴대폰 화면 안)
  const bubbleTop = 1150;
  const daeshinX = interpolate(toCenter, [0, 1], [0, 0]);
  const daeshinY = interpolate(toCenter, [0, 1], [bubbleTop + 92, 860]);
  const daeshinSize = interpolate(toCenter, [0, 1], [56, 230]);

  // ── S2 ──
  const shutterDraw = ramp(f, T.s2, T.s2 + 26);
  const shutterOpen = ramp(f, T.shutterUp, T.shutterUp + 36);
  const lightO = ramp(f, T.light, T.light + 34) * (1 - ramp(f, T.s3 - 6, T.s3 + 8));
  const toHanja = ramp(f, T.hanja, T.hanja + 18);
  const kun = sp(T.kunDae);
  const mid = sp(T.midSin);
  const bigTrust = sp(T.bigTrust, 12, 160);
  const s2Out = ramp(f, T.s3 - 8, T.s3 + 8);

  // ── S3 ──
  const keyIn = sp(T.s3 + 6, 11, 160) * (1 - ramp(f, T.s4 - 4, T.s4 + 14));
  const morph = ramp(f, T.morph, T.morph + 30);
  const lensMove = ramp(f, T.lensMove, T.lensMove + 26);
  const shelfIn = ramp(f, T.lensMove - 14, T.lensMove + 6) * (1 - ramp(f, T.s4 - 4, T.s4 + 10));
  const q1 = sp(T.q1, 14, 150) * (1 - ramp(f, T.q2 - 12, T.q2 - 2));
  const q2 = sp(T.q2, 14, 150) * (1 - ramp(f, T.balance - 10, T.balance));
  const q3 = sp(T.balance + 2, 14, 150) * (1 - ramp(f, T.s4 - 4, T.s4 + 8));
  const ppl = [0, 1, 2].map((i) => sp(T.q1 + 20 + i * 20, 9, 220));
  const cost = ramp(f, T.q2 + 22, T.q2 + 52);
  const tilt =
    ramp(f, T.q1 + 60, T.q1 + 80, 0, -1) + ramp(f, T.q2 + 50, T.q2 + 66, 0, 2) + ramp(f, T.balance, T.balance + 24, 0, -1);
  const scaleO = ramp(f, T.q1 - 4, T.q1 + 12) * (1 - ramp(f, T.s4 - 4, T.s4 + 10));

  // 렌즈 위치: 화면 가운데 → 가운데 제품 위
  const lensCx = 540;
  const lensCy = interpolate(lensMove, [0, 1], [880, 860]);
  const lensS = interpolate(keyIn, [0, 1], [0.6, 1]);

  // ── S4 ──
  const zoomOut = ramp(f, T.s4, T.s4 + 40);
  const shopOpenO = ramp(f, T.s4, T.s4 + 20) * (1 - ramp(f, T.logo - 8, T.logo + 8));
  const walk = ramp(f, T.customer, T.customer + 44);
  const hang = sp(T.keyHang - 14, 12, 180);
  const logoIn = sp(T.logo, 11, 170);
  const copyIn = sp(T.copy, 14, 140);
  const wordIn = ramp(f, T.copy + 16, T.copy + 40);

  return (
    <AbsoluteFill style={{ background: bg, fontFamily: FONT_FAMILY, wordBreak: "keep-all" }}>
      <AbsoluteFill style={{ transform: `translate(${br.x}px, ${br.y}px)` }}>
        {/* ── 오프닝 로고 ── */}
        {f < 60 ? (
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <div style={{ transform: `scale(${logoPop * (1 - logoOut)})`, opacity: f < T.snap ? 0 : 1 }}>
              <LogoMark size={420} assemble={logoLock} spread={20} />
            </div>
          </AbsoluteFill>
        ) : null}

        {/* ── S1 + S4: 가게 / 휴대폰 / 손 / 열쇠 (SVG) ── */}
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
          {f >= T.shopDraw && f < T.s2 ? (
            <g
              opacity={1 - s1Out}
              transform={`translate(540 ${840 + interpolate(shopUp, [0, 1], [165, -334])}) scale(${interpolate(shopUp, [0, 1], [1, 0.72])}) translate(-540 -840)`}
            >
              <Shop draw={shopDraw} />
            </g>
          ) : null}

          {/* 휴대폰 */}
          {f >= T.phoneUp && f < T.hands + 10 ? (
            <g opacity={1 - phoneOut} transform={`translate(0 ${(1 - phoneIn) * 700})`}>
              <rect x={300} y={1000} width={480} height={640} rx={56} fill="#fff" stroke={LINE} strokeWidth={9} />
              <rect x={490} y={1026} width={100} height={14} rx={7} fill={LINE} />
            </g>
          ) : null}

          {/* 손 + 열쇠 */}
          {f >= T.hands && f < T.s2 ? (
            <>
              <Hand x={290} y={1540} o={handsO} />
              <Hand x={790} y={1540} flip o={handsO} />
              {f < T.letters + 14 ? (
                <KeyLens
                  m={0}
                  cx={interpolate(keyT, [0, 1], [300, 780])}
                  cy={1475 - Math.sin(keyT * Math.PI) * 105}
                  s={0.9}
                  color={C.navy}
                />
              ) : null}
            </>
          ) : null}

          {/* ── S2: 셔터 + 아침빛 ── */}
          {f >= T.s2 && f < T.s3 + 10 ? (
            <g opacity={1 - s2Out}>
              {/* 빛줄기: 셔터 틈에서 45°로 */}
              <g opacity={lightO}>
                {[-2, -1, 0, 1, 2].map((i) => (
                  <polygon
                    key={i}
                    points={`${470 + i * 120},1240 ${610 + i * 120},1240 ${910 + i * 120 - 300},540 ${770 + i * 120 - 300},540`}
                    fill={i % 2 ? "#FFD98A" : "#FFE7B3"}
                    opacity={0.55 - Math.abs(i) * 0.08}
                  />
                ))}
                <ellipse cx={540} cy={880} rx={420} ry={420} fill="url(#glow)" />
                <defs>
                  <radialGradient id="glow">
                    <stop offset="0%" stopColor="#FFF4D6" stopOpacity={0.95} />
                    <stop offset="60%" stopColor="#FFE2A0" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#FFE2A0" stopOpacity={0} />
                  </radialGradient>
                </defs>
              </g>
              {/* 셔터 프레임 */}
              <Draw d="M230,560 H850" p={shutterDraw} w={10} />
              <Draw d="M250,560 V1240 M830,560 V1240 M180,1240 H900" p={shutterDraw} w={8} />
              <clipPath id="s2shutter">
                <rect x={256} y={570} width={568} height={Math.max(0, 670 * (1 - shutterOpen))} />
              </clipPath>
              <g clipPath="url(#s2shutter)">
                {Array.from({ length: 21 }).map((_, i) => (
                  <Draw key={i} d={`M256,${590 + i * 32} H824`} p={shutterDraw * 1.4 - 0.4 - i * 0.015} w={4} />
                ))}
              </g>
              <rect x={256} y={556 + 670 * (1 - shutterOpen) - 14} width={568} height={22} rx={11} fill={LINE} opacity={shutterDraw > 0.9 ? 1 : 0} />
            </g>
          ) : null}

          {/* ── S3: 진열대 + 제품 + 저울 + 열쇠→돋보기 ── */}
          {f >= T.s3 && f < T.s4 + 20 ? (
            <>
              <g opacity={shelfIn}>
                <line x1={250} y1={1130} x2={830} y2={1130} stroke={LINE} strokeWidth={9} strokeLinecap="round" />
                <Bottle x={330} y={1122} s={0.8} />
                <Bottle x={540} y={1122} s={0.8} />
                <Bottle x={750} y={1122} s={0.8} />
              </g>
              <Scale
                tilt={tilt}
                o={scaleO}
                leftLabel="기회"
                rightLabel="위험"
                labelO={ramp(f, T.balance, T.balance + 16)}
              />
              <KeyLens
                m={morph}
                cx={lensCx}
                cy={lensCy}
                s={lensS * keyIn}
                color={C.teal}
                lensFill={
                  lensMove > 0.5 ? (
                    <g opacity={ramp(f, T.lensMove + 14, T.lensMove + 26)}>
                      <rect x={-200} y={-200} width={400} height={400} fill="#ffffff" />
                      <Bottle x={0} y={120} s={1.5} />
                      {/* 질문1: 내년에도 찾을까 → 손님이 하나씩 */}
                      {ppl.map((p, i) => (
                        <Person key={i} x={[-120, 120, -150][i]} y={[80, 80, -10][i]} s={0.9 * p} o={1 - cost * 0.6} />
                      ))}
                      {/* 질문2: 재료값 → 막대가 오름 */}
                      <g opacity={ramp(f, T.q2 + 10, T.q2 + 22)}>
                        <rect x={95} y={120 - 190 * cost} width={44} height={190 * cost} rx={6} fill={C.navy} />
                        <path d={`M117,${96 - 190 * cost} l-20,22 h40 z`} fill={C.navy} opacity={cost} />
                      </g>
                    </g>
                  ) : undefined
                }
              />
            </>
          ) : null}

          {/* ── S4: 문 연 가게 ── */}
          {f >= T.s4 - 4 && f < T.logo + 10 ? (
            <g
              opacity={shopOpenO}
              transform={`translate(540 840) scale(${interpolate(zoomOut, [0, 1], [1.6, 1])}) translate(-540 -840)`}
            >
              <Shop draw={1} open={1} light={ramp(f, T.s4 + 20, T.s4 + 40)} showDoor />
              <Person x={interpolate(walk, [0, 1], [180, 675])} y={1110} s={1.1} color={C.green} o={1 - ramp(f, T.customer + 38, T.customer + 48)} />
              {/* 열쇠가 문 옆 고리에 걸림 */}
              <g opacity={ramp(f, T.keyHang - 14, T.keyHang - 8)} transform={`translate(775 ${interpolate(hang, [0, 1], [700, 834])}) rotate(${(1 - hang) * 30})`}>
                <KeyLens m={0} cx={0} cy={0} s={0.55} color={C.navy} />
              </g>
            </g>
          ) : null}
        </svg>

        {/* ── S1 글자: 말풍선 → '대신'만 남음 ── */}
        {f >= T.bubble && f < T.s3 ? (
          <>
            {f < T.daeshinCenter + 2 ? (
              <div
                style={{
                  position: "absolute",
                  left: 340,
                  width: 400,
                  top: bubbleTop,
                  padding: "26px 30px",
                  background: `rgba(0,116,187,${(1 - lettersOut) * 1})`,
                  borderRadius: "34px 34px 34px 8px",
                  transform: `scale(${bubbleIn})`,
                  transformOrigin: "left bottom",
                  fontSize: 56,
                  fontWeight: 800,
                  lineHeight: 1.3,
                  letterSpacing: "-0.04em",
                  color: `rgba(255,255,255,${1 - lettersOut})`,
                }}
              >
                내일 가게 문 좀
                <br />
                <span style={{ opacity: 0 }}>대신</span> 열어줄래?
              </div>
            ) : null}
            {/* '대신' — 말풍선 속 위치에서 가운데로 */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: daeshinY,
                textAlign: toCenter > 0 ? "center" : "left",
                paddingLeft: toCenter > 0 ? 0 : 370 + daeshinX,
                fontSize: daeshinSize,
                fontWeight: 900,
                letterSpacing: "-0.05em",
                lineHeight: 1.3,
                color: interpolate(lettersOut, [0, 1], [0, 1]) > 0.5 ? C.ink : "#fff",
                opacity: (f < T.bubble + 3 ? 0 : bubbleIn) * (1 - toHanja),
                transform: `scale(${toCenter > 0 ? 1 : bubbleIn})`,
                transformOrigin: "left bottom",
                filter: toHanja > 0 ? `blur(${toHanja * 14}px)` : undefined,
              }}
            >
              대신
            </div>
          </>
        ) : null}

        {/* ── S2 글자: 大信 / 큰 대 · 믿을 신 / 큰 믿음 ── */}
        {f >= T.hanja && f < T.s3 + 10 ? (
          <>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: 820,
                display: "flex",
                justifyContent: "center",
                gap: 40,
                opacity: toHanja * (1 - s2Out),
                filter: `blur(${(1 - toHanja) * 14}px)`,
              }}
            >
              {[
                { h: "大", m: "큰 대", p: kun },
                { h: "信", m: "믿을 신", p: mid },
              ].map((c, i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 300 }}>
                  <div style={{ fontFamily: serifFor(c.h), fontSize: 280, fontWeight: 700, color: C.ink, lineHeight: 1 }}>{c.h}</div>
                  <div
                    style={{
                      marginTop: 36,
                      fontSize: 64,
                      fontWeight: 800,
                      color: i === 0 ? C.navy : C.teal,
                      opacity: c.p,
                      transform: `translateY(${(1 - c.p) * 30}px)`,
                      letterSpacing: "-0.03em",
                    }}
                  >
                    {c.m}
                  </div>
                </div>
              ))}
            </div>
            <Big y={1300} size={96} o={bigTrust * (1 - s2Out)} dy={(1 - bigTrust) * 40} color={C.ink}>
              큰 믿음
            </Big>
          </>
        ) : null}

        {/* ── S3 질문 ── */}
        {f >= T.q1 && f < T.s4 + 10 ? (
          <>
            <Big y={300} size={76} o={q1} dy={(1 - q1) * 30}>
              {"이 제품을 사람들은\n내년에도 찾을까?"}
            </Big>
            <Big y={300} size={76} o={q2} dy={(1 - q2) * 30}>
              {"재료값이 오르면\n무엇이 달라질까?"}
            </Big>
            <Big y={330} size={82} o={q3} dy={(1 - q3) * 30} color={C.ink}>
              {"기회와 위험을,\n함께."}
            </Big>
          </>
        ) : null}

        {/* ── S4 엔딩: 카피 + 로고 ── */}
        {f >= T.logo - 2 ? (
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <div
              style={{
                position: "absolute",
                top: 520,
                left: 80,
                right: 80,
                textAlign: "center",
                fontSize: 82,
                fontWeight: 800,
                letterSpacing: "-0.04em",
                lineHeight: 1.3,
                color: C.ink,
                opacity: copyIn,
                transform: `translateY(${(1 - copyIn) * 30}px)`,
              }}
            >
              맡긴다는 건,
              <br />
              <span style={{ color: C.teal }}>믿는다는 것.</span>
            </div>
            <div style={{ transform: `scale(${logoIn})`, marginTop: 120 }}>
              <LogoMark size={470} assemble={logoIn} spread={18} />
            </div>
            <div style={{ position: "absolute", top: 1300, opacity: wordIn, transform: `translateY(${(1 - wordIn) * 20}px)` }}>
              <Wordmark scale={1.25} />
            </div>
          </AbsoluteFill>
        ) : null}
      </AbsoluteFill>

      {/* ── 사운드 ── */}
      <Sequence from={T.snap} layout="none">
        <Audio src={staticFile("daishin/snap.wav")} volume={1} />
      </Sequence>
      {/* 음악: 딱 소리와 동시에 바로 시작 → 한자 장면에서 일시정지 → 같은 지점부터 재개 */}
      <Sequence from={T.snap} durationInFrames={T.musicPause - T.snap} layout="none">
        <Audio src={staticFile("trust/bgm.mp3")} volume={(fr) => interpolate(fr, [T.musicPause - T.snap - 8, T.musicPause - T.snap], [0.85, 0], cl)} />
      </Sequence>
      <Sequence from={T.musicResume} layout="none">
        <Audio
          src={staticFile("trust/bgm.mp3")}
          startFrom={T.musicPause - T.snap}
          volume={(fr) => interpolate(fr, [0, 4, T.end - T.musicResume - 50, T.end - T.musicResume], [0, 0.85, 0.85, 0], cl)}
        />
      </Sequence>
      <Sequence from={T.musicPause} durationInFrames={T.musicResume - T.musicPause + 10} layout="none">
        <Audio src={staticFile("trust/roomtone.wav")} volume={0.05} />
      </Sequence>
      <Sequence from={T.bubble} layout="none">
        <Audio src={staticFile("trust/notify.wav")} volume={0.7} />
      </Sequence>
      <Sequence from={T.keyLand - 2} layout="none">
        <Audio src={staticFile("trust/keys.wav")} volume={0.9} />
      </Sequence>
      <Sequence from={T.shutterUp} layout="none">
        <Audio src={staticFile("trust/shutter.wav")} volume={0.6} />
      </Sequence>
      <Sequence from={T.lensMove + 24} layout="none">
        <Audio src={staticFile("trust/tick.wav")} volume={0.7} />
      </Sequence>
      {[0, 1, 2].map((i) => (
        <Sequence key={i} from={T.q1 + 20 + i * 20} layout="none">
          <Audio src={staticFile("trust/tok.wav")} volume={0.6} />
        </Sequence>
      ))}
      <Sequence from={T.q2 + 60} layout="none">
        <Audio src={staticFile("trust/thud.wav")} volume={0.7} />
      </Sequence>
      {/* 처음과 같은 열쇠 소리 */}
      <Sequence from={T.keyHang} layout="none">
        <Audio src={staticFile("trust/keys.wav")} volume={0.9} />
      </Sequence>
    </AbsoluteFill>
  );
};
