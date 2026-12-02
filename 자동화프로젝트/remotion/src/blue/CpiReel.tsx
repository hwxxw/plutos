import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import VO from "./cpi_vo.json";
import { Beat, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { FLOOR, P, bob, clamp, easeOut, lerp, pop, ramp, sway } from "./theme";

// ─────────────────────────────────────────────────────────────
// 11월 물가 편 — "물가 상승률이 떨어졌는데 왜 여전히 비쌀까?"
// 레퍼런스: 크림 캔버스 + 바닥 띠, 장면마다 은유 사물 하나, 실사 사진은 파랑 한 톤·종이 질감으로 오려 붙임.
// 내레이션: ElevenLabs eleven_v4 (public/vo/cpi, 타이밍은 cpi_vo.json — tools/vo_timeline.mjs 로 생성)
// 수치 출처: 국가데이터처 2026년 11월 소비자물가동향(2026-12-02 발표)
// ─────────────────────────────────────────────────────────────

type VoLine = { i: number; text: string; src: string; from: number; cut: number; speak: number; end: number; chars: [string, number][] };
const LINES = VO.lines as VoLine[];
export const CPI_DURATION = VO.duration;

// 대사 안 특정 구절이 들리기 시작하는 프레임
const cue = (li: number, phrase: string, nth = 0) => {
  const l = LINES[li];
  const s = l.chars.map((c) => c[0]).join("");
  let k = -1;
  for (let n = 0; n <= nth; n++) k = s.indexOf(phrase, k + 1);
  if (k < 0) throw new Error(`cue not found: ${li} ${phrase}`);
  return l.chars[k][1];
};
const S = LINES.map((l) => l.speak); // 문장 시작
const E = LINES.map((l) => l.end); // 문장 끝

// 화면 글자 = 해설을 줄인 말. l 가볍게, h 굵게, *강조*
const TEXT: Beat["lines"][] = [
  [{ t: "물가 상승률이 떨어졌다는 뉴스!", k: "l" }, { t: "*신이 난* 플루", k: "h" }],
  [{ t: "그런데 식당에 가보니", k: "l" }, { t: "*여전히 비싸다*", k: "h" }],
  [{ t: "11월 물가 상승률", k: "l" }, { t: "*2.7%*", k: "h" }, { t: "7개월 만에 가장 낮았다", k: "l" }],
  [{ t: "그런데 여기에는", k: "l" }, { t: "*함정*이 있다", k: "h" }],
  [{ t: "작년 만 원짜리 음식이", k: "l" }, { t: "*만 천오백 원*이 된다면?", k: "h" }],
  [{ t: "오르는 속도는 느려졌지만", k: "l" }, { t: "가격은 *계속 오른다*", k: "h" }],
  [{ t: "식료품·에너지를 빼면", k: "l" }, { t: "근원물가 *2.9%*", k: "h" }, { t: "오히려 높아졌다", k: "l" }],
  [{ t: "상승률이 낮아졌다고", k: "l" }, { t: "생활비가 *싸지진 않는다*", k: "h" }],
  [{ t: "요즘 가장", k: "l" }, { t: "*비싸진 물건*은?", k: "h" }],
  [{ t: "더 쉬운 경제 이야기", k: "l" }, { t: "*플루*를 팔로우!", k: "h" }],
];
const BEATS: { beat: Beat; start: number; speak: number }[] = LINES.map((l, i) => {
  const start = l.speak - 4;
  const next = i + 1 < LINES.length ? LINES[i + 1].speak - 4 : CPI_DURATION;
  const dur = next - start;
  return { beat: { id: `c${i}`, dur, lines: TEXT[i] }, start, speak: clamp(((l.end - l.speak) / dur) * 0.85, 0.3, 0.9) };
});

// ─────────────────────────────────────────────────────────────
// 공통 부품
// ─────────────────────────────────────────────────────────────
const spring = Easing.bezier(0.3, 1.4, 0.5, 1); // 오버슈트가 있는 튀는 곡선
const sp = (f: number, start: number, dur = 15) =>
  interpolate(f, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
const win = (f: number, a: number, b: number, k = 6) => clamp(Math.min((f - a) / k, (b - f) / k));
// 사인 절댓값 바운스 (start~end 사이)
const bounce = (f: number, start: number, end: number, h = 40, period = 5) =>
  f < start || f > end ? 0 : Math.max(0, Math.sin((f - start) / period)) * h * clamp((end - f) / 8);
const fly = (f: number, start: number, dur: number, from: [number, number], to: [number, number], arc = 140) => {
  const t = clamp((f - start) / dur);
  const e = Easing.bezier(0.3, 0, 0.4, 1)(t);
  return { x: lerp(from[0], to[0], e), y: lerp(from[1], to[1], e) - Math.sin(t * Math.PI) * arc, t };
};
const Plu = (p: React.ComponentProps<typeof Mascot>) => <Mascot armRFree={0.8} armLFree={0.8} {...p} />;

const PHOTO = {
  tv: [855, 800],
  kimchi: [838, 788],
  trap: [1000, 625],
  snail: [691, 607],
  nozzle: [656, 800],
  cabbage: [800, 740],
} as const;
const FILE: Record<keyof typeof PHOTO, string> = {
  tv: "tv.png",
  kimchi: "kimchi-jjigae.png",
  trap: "mousetrap.png",
  snail: "snail.png",
  nozzle: "fuel-nozzle.png",
  cabbage: "napa-cabbage.png",
};
// 오려 붙인 사진. (x, y) = 아래 가운데
const Photo: React.FC<{ k: keyof typeof PHOTO; x: number; y: number; w: number; rot?: number; s?: number; o?: number; origin?: string }> = ({
  k,
  x,
  y,
  w,
  rot = 0,
  s = 1,
  o = 1,
  origin = "50% 100%",
}) => {
  const h = (w * PHOTO[k][1]) / PHOTO[k][0];
  if (s <= 0.001 || o <= 0.001) return null;
  return (
    <Img
      src={staticFile(`blue/photos/${FILE[k]}`)}
      style={{
        position: "absolute",
        left: x - w / 2,
        top: y - h,
        width: w,
        height: h,
        opacity: o,
        transformOrigin: origin,
        transform: `rotate(${rot}deg) scale(${s})`,
        filter: "drop-shadow(0 8px 0 rgba(10,26,74,0.13))",
      }}
    />
  );
};
const photoH = (k: keyof typeof PHOTO, w: number) => (w * PHOTO[k][1]) / PHOTO[k][0];

const FloorShadow: React.FC<{ x: number; w: number; o?: number }> = ({ x, w, o = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x - w / 2,
      top: FLOOR - 14,
      width: w,
      height: 28,
      borderRadius: "50%",
      background: "radial-gradient(ellipse at center, rgba(10,26,74,0.22) 0%, rgba(10,26,74,0) 70%)",
      opacity: o,
    }}
  />
);

// 종이 꼬리표(가격 등)
const Tag: React.FC<{ x: number; y: number; text: string; sub?: string; s?: number; rot?: number; size?: number; solid?: boolean }> = ({
  x,
  y,
  text,
  sub,
  s = 1,
  rot = 0,
  size = 50,
  solid = false,
}) =>
  s <= 0.001 ? null : (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${s})`,
        background: solid ? P.b600 : P.paperHi,
        color: solid ? P.white : P.ink,
        border: `5px solid ${P.b600}`,
        borderRadius: 18,
        padding: "8px 24px 10px",
        fontFamily: FONT_FAMILY,
        textAlign: "center",
        whiteSpace: "nowrap",
        boxShadow: `0 7px 0 ${P.b900}22`,
      }}
    >
      <div style={{ fontWeight: 900, fontSize: size, letterSpacing: "-0.04em", lineHeight: 1.15 }}>{text}</div>
      {sub ? <div style={{ fontWeight: 700, fontSize: size * 0.42, color: solid ? P.b100 : P.b700, marginTop: 2 }}>{sub}</div> : null}
    </div>
  );

// 바닥 띠 위 작은 글자(월·연도 등)
const FloorText: React.FC<{ x: number; text: string; o?: number; size?: number; y?: number }> = ({ x, text, o = 1, size = 40, y = FLOOR + 52 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translate(-50%, -50%)",
      color: P.b200,
      fontFamily: FONT_FAMILY,
      fontWeight: 800,
      fontSize: size,
      letterSpacing: "-0.03em",
      opacity: o,
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

// 납작한 사선 블록(정면 + 윗면 + 옆면). (x, y) = 정면 아래 가운데
const Block: React.FC<{ x: number; y: number; w: number; h: number; front?: string; top?: string; side?: string; dashed?: boolean; children?: React.ReactNode }> = ({
  x,
  y,
  w,
  h,
  front = P.b300,
  top = P.b200,
  side = P.b500,
  dashed = false,
  children,
}) => {
  const d = 34;
  if (h <= 0.5) return null;
  return (
    <svg width={w + d + 4} height={h + d + 4} style={{ position: "absolute", left: x - w / 2, top: y - h - d, overflow: "visible" }}>
      {dashed ? (
        <rect x={2} y={d} width={w - 4} height={h - 2} rx={10} fill="none" stroke={P.b500} strokeWidth={5} strokeDasharray="16 12" />
      ) : (
        <>
          <polygon points={`0,${d} ${d},0 ${w + d},0 ${w},${d}`} fill={top} />
          <polygon points={`${w},${d} ${w + d},0 ${w + d},${h} ${w},${h + d}`} fill={side} />
          <rect x={0} y={d} width={w} height={h} rx={6} fill={front} />
        </>
      )}
      <g transform={`translate(0 ${d})`}>{children}</g>
    </svg>
  );
};

// 충격선(탁!)
const Burst: React.FC<{ x: number; y: number; t: number; r?: number; n?: number }> = ({ x, y, t, r = 120, n = 9 }) => {
  if (t < 0 || t > 1) return null;
  const e = easeOut(t);
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      {Array.from({ length: n }).map((_, i) => {
        const a = -Math.PI + (i / (n - 1)) * Math.PI;
        const r0 = r * (0.55 + e * 0.5);
        const r1 = r0 + 70 * (1 - t);
        return (
          <line
            key={i}
            x1={Math.cos(a) * r0}
            y1={Math.sin(a) * r0}
            x2={Math.cos(a) * r1}
            y2={Math.sin(a) * r1}
            stroke={P.b600}
            strokeWidth={14}
            strokeLinecap="round"
            opacity={1 - t * 0.6}
          />
        );
      })}
    </svg>
  );
};

// 반짝이(기쁨)
const Sparkles: React.FC<{ x: number; y: number; f: number; start: number; end: number }> = ({ x, y, f, start, end }) => {
  const o = win(f, start, end, 6);
  if (o <= 0) return null;
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible", opacity: o }}>
      {[
        [-170, -60, 1],
        [150, -120, 0.8],
        [190, 40, 0.6],
        [-120, -200, 0.7],
      ].map(([dx, dy, k], i) => {
        const s = (0.6 + 0.4 * Math.sin((f - start) / 4 + i * 1.7)) * k * 28;
        return (
          <path
            key={i}
            transform={`translate(${dx} ${dy + bob(f, i, 6, 40)}) rotate(${(f - start) * 3})`}
            d={`M0,${-s} Q${s * 0.18},${-s * 0.18} ${s},0 Q${s * 0.18},${s * 0.18} 0,${s} Q${-s * 0.18},${s * 0.18} ${-s},0 Q${-s * 0.18},${-s * 0.18} 0,${-s} Z`}
            fill={P.b600}
          />
        );
      })}
    </svg>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 배치(월드 x) — 장면마다 화면 좌표(0~1080)로 그리고 X 만큼 옮긴다
// ─────────────────────────────────────────────────────────────
const X = [540, 1740, 2940, 4140, 5340, 6540, 7740, 8940, 10140, 11340];
const Station: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => (
  <div style={{ position: "absolute", left: X[i] - 540, top: 0, width: 1080, height: 1920 }}>{children}</div>
);

// 카메라: 문장이 바뀔 때 다음 장면으로 수평 이동(24프레임)
const PAN = 24;
const camKeys: [number, number, number][] = (() => {
  const k: [number, number, number][] = [
    [0, X[0], 1.1],
    [60, X[0], 1.0],
  ];
  for (let i = 1; i < X.length; i++) {
    const t0 = S[i] - 14;
    k.push([t0, X[i - 1], 1.0], [t0 + PAN, X[i], 1.0]);
    if (i === 2) k.push([cue(2, "2.7"), X[2], 1.0], [cue(2, "2.7") + 20, X[2] + 30, 1.06], [E[2], X[2] + 30, 1.06]);
    if (i === 2) k.push([S[3] - 14, X[2] + 30, 1.0]);
  }
  return k.sort((a, b) => a[0] - b[0]);
})();
const camEase = Easing.bezier(0.65, 0, 0.25, 1);
const camAt = (f: number) => {
  for (let i = 0; i < camKeys.length - 1; i++) {
    const [f0, x0, z0] = camKeys[i];
    const [f1, x1, z1] = camKeys[i + 1];
    if (f <= f1) {
      const t = camEase(clamp((f - f0) / Math.max(1, f1 - f0)));
      return { x: lerp(x0, x1, t), z: Math.exp(lerp(Math.log(z0), Math.log(z1), t)) };
    }
  }
  const last = camKeys[camKeys.length - 1];
  return { x: last[1], z: last[2] };
};

// ─────────────────────────────────────────────────────────────
// 플루(주인공) — 장면 0~2 를 걸어서 따라온다
// ─────────────────────────────────────────────────────────────
const JOY = cue(0, "신이");
const PRICEY = cue(1, "여전히");
const pluTrack: [number, number][] = [
  [0, 800],
  [S[1] - 14, 800],
  [S[1] - 14 + 40, X[1] - 540 + 830],
  [S[2] - 14, X[1] - 540 + 830],
  [S[2] - 14 + 44, X[2] - 540 + 150],
];
const pluX = (f: number) => {
  for (let i = 0; i < pluTrack.length - 1; i++) {
    const [f0, x0] = pluTrack[i];
    const [f1, x1] = pluTrack[i + 1];
    if (f <= f1) return lerp(x0, x1, Easing.bezier(0.45, 0, 0.55, 1)(clamp((f - f0) / Math.max(1, f1 - f0))));
  }
  return pluTrack[pluTrack.length - 1][1];
};
const pluMoving = (f: number) => Math.abs(pluX(f + 1) - pluX(f)) > 0.6;

const HeroPlu: React.FC<{ f: number }> = ({ f }) => {
  if (f > S[3] + 10) return null;
  const x = pluX(f);
  const joyLift = bounce(f, JOY, JOY + 34, 46, 4.2);
  const shockHop = bounce(f, PRICEY + 2, PRICEY + 18, 34, 5);
  const twoPt7 = cue(2, "2.7");
  const happyBars = bounce(f, twoPt7 + 6, twoPt7 + 30, 22, 4);
  const walking = pluMoving(f);
  const look =
    f < JOY
      ? { x: -1, y: -0.2 }
      : f < S[1] - 14
        ? { x: -0.3, y: -0.9 }
        : walking
          ? { x: 1, y: 0 }
          : f < S[2]
            ? { x: -0.9, y: -0.6 }
            : { x: 1, y: -0.8 };
  return (
    <Plu
      x={x}
      y={FLOOR}
      h={f < S[2] ? 330 : 280}
      seed={1}
      motion={(fr) => ({ x: pluX(fr), y: FLOOR })}
      walk={walking ? 1 : 0}
      flip={walking ? false : f >= S[1] && f < S[2] + 10}
      turn={walking ? 0.6 : f < JOY ? -0.35 : 0}
      lift={joyLift + shockHop + happyBars}
      squash={f >= JOY && f < JOY + 34 ? -0.15 : 0}
      happy={win(f, JOY - 4, S[1] - 14, 4) + win(f, twoPt7 + 4, S[3], 6)}
      wide={win(f, PRICEY, S[2] - 10, 4)}
      armUp={sp(f, JOY - 2) * (1 - ramp(f, S[1] - 20, 10))}
      armLUp={sp(f, JOY + 2) * (1 - ramp(f, S[1] - 20, 10)) * 0.9}
      shake={win(f, PRICEY + 18, PRICEY + 44, 4) * 0.5}
      emote={f < S[1] ? "spark" : f < S[2] ? "sweat" : "!"}
      emoteT={f < S[1] ? f - JOY : f < S[2] ? f - (PRICEY + 6) : f - (twoPt7 + 4)}
      look={look}
    />
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 0 — 뉴스: TV 화면 속 물가 그래프가 뚝
// ─────────────────────────────────────────────────────────────
const TV_W = 600;
const Scene0: React.FC<{ f: number }> = ({ f }) => {
  const h = photoH("tv", TV_W);
  const left = 360 - TV_W / 2;
  const top = FLOOR + 6 - h;
  const sc = TV_W / PHOTO.tv[0];
  // 화면 유리(가공 사진 좌표 기준)
  const scr = { x: left + 142 * sc, y: top + 110 * sc, w: 188 * sc, h: 318 * sc };
  const draw = ramp(f, 22, 50, Easing.bezier(0.5, 0, 0.3, 1));
  const pts: [number, number][] = [
    [0.12, 0.42],
    [0.32, 0.36],
    [0.52, 0.55],
    [0.7, 0.5],
    [0.88, 0.8],
  ];
  const path = pts.map(([px, py], i) => `${i ? "L" : "M"}${px * scr.w},${py * scr.h}`).join(" ");
  const flick = 0.92 + 0.08 * Math.sin(f * 1.3) * Math.sin(f * 0.37);
  const arrowS = sp(f, 66, 14);
  return (
    <>
      <FloorShadow x={360} w={560} />
      <Photo k="tv" x={360} y={FLOOR + 6} w={TV_W} rot={sway(f, 3, 0.6, 90)} />
      <svg
        width={scr.w}
        height={scr.h}
        style={{ position: "absolute", left: scr.x, top: scr.y, overflow: "visible", opacity: flick, transform: `rotate(${sway(f, 3, 0.6, 90)}deg)` }}
      >
        <rect x={0} y={0} width={scr.w} height={scr.h} rx={34} fill={P.b100} />
        <rect x={14} y={14} width={58} height={24} rx={7} fill={P.b600} />
        <text x={43} y={26.5} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={16} fill={P.white} textAnchor="middle" dominantBaseline="central">
          속보
        </text>
        <text x={scr.w / 2} y={66} fontFamily={FONT_FAMILY} fontWeight={900} fontSize={21} fill={P.ink} textAnchor="middle">
          물가 상승률
        </text>
        <path d={path} fill="none" stroke={P.b600} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
        <g transform={`translate(${0.88 * scr.w} ${0.8 * scr.h}) scale(${arrowS}) rotate(60)`}>
          <polygon points="-20,-14 20,0 -20,14" fill={P.b600} />
        </g>
      </svg>
      <Sparkles x={800} y={FLOOR - 260} f={f} start={JOY} end={S[1] - 10} />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 1 — 식당 메뉴판: 김치찌개 11,000원
// ─────────────────────────────────────────────────────────────
const Scene1: React.FC<{ f: number }> = ({ f }) => {
  const bx = 420;
  const bw = 470;
  const bTop = FLOOR - 720;
  const bh = 580;
  const priceS = 1 + sp(f, PRICEY, 12) * 0.22 - ramp(f, PRICEY + 30, 14) * 0.12;
  const wob = win(f, PRICEY, PRICEY + 40, 4) * Math.sin((f - PRICEY) * 0.9) * 4;
  const rock = sway(f, 11, 0.8, 80);
  return (
    <>
      <FloorShadow x={bx} w={520} />
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${bx}px ${FLOOR}px`, transform: `rotate(${rock}deg)` }}>
        {/* 다리 */}
        <div style={{ position: "absolute", left: bx - 170, top: bTop + bh - 20, width: 22, height: FLOOR - (bTop + bh) + 24, background: P.b800, borderRadius: 8, transform: "rotate(6deg)" }} />
        <div style={{ position: "absolute", left: bx + 150, top: bTop + bh - 20, width: 22, height: FLOOR - (bTop + bh) + 24, background: P.b800, borderRadius: 8, transform: "rotate(-6deg)" }} />
        {/* 판 */}
        <div
          style={{
            position: "absolute",
            left: bx - bw / 2,
            top: bTop,
            width: bw,
            height: bh,
            background: P.paperHi,
            border: `10px solid ${P.b800}`,
            borderRadius: 28,
            boxSizing: "border-box",
            boxShadow: `14px 14px 0 ${P.b900}26`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: 84,
              background: P.b600,
              color: P.white,
              fontFamily: FONT_FAMILY,
              fontWeight: 900,
              fontSize: 44,
              letterSpacing: "-0.03em",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            오늘의 메뉴
          </div>
        </div>
        <Photo k="kimchi" x={bx} y={bTop + 84 + 300} w={300} rot={-4 + sway(f, 4, 1.5, 70)} />
        <div
          style={{
            position: "absolute",
            left: bx,
            top: bTop + 84 + 336,
            transform: "translate(-50%, -50%)",
            fontFamily: FONT_FAMILY,
            fontWeight: 800,
            fontSize: 42,
            color: P.ink,
            letterSpacing: "-0.03em",
            whiteSpace: "nowrap",
          }}
        >
          김치찌개
        </div>
        <div
          style={{
            position: "absolute",
            left: bx,
            top: bTop + 84 + 418,
            transform: `translate(-50%, -50%) scale(${priceS}) rotate(${wob}deg)`,
            fontFamily: FONT_FAMILY,
            fontWeight: 900,
            fontSize: 86,
            color: P.b600,
            letterSpacing: "-0.05em",
            whiteSpace: "nowrap",
          }}
        >
          11,000원
        </div>
      </div>
      <Burst x={bx} y={bTop + 84 + 380} t={(f - PRICEY - 2) / 14} r={210} />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 2 — 상자 막대: 8~11월 물가 상승률, 11월 2.7%
// ─────────────────────────────────────────────────────────────
const MONTHS = [
  { m: "8월", v: 3.1 },
  { m: "9월", v: 2.9 },
  { m: "10월", v: 2.8 },
  { m: "11월", v: 2.7 },
];
const barH = (v: number) => (v - 2.0) * 420;
const Scene2: React.FC<{ f: number }> = ({ f }) => {
  const t11 = cue(2, "11월");
  const t27 = cue(2, "2.7");
  const t7 = cue(2, "7개월");
  const lands = [S[2] - 8, S[2] + 2, S[2] + 12, t11];
  const bw = 136;
  const xs = [400, 570, 740, 910];
  return (
    <>
      {MONTHS.map((mo, i) => {
        const g = sp(f, lands[i], 16);
        const h = barH(mo.v) * g;
        const hi = i === 3 && f >= t27;
        const lab = pop(f, lands[i] + 8);
        return (
          <React.Fragment key={mo.m}>
            <FloorShadow x={xs[i] + 14} w={bw + 40} o={g} />
            <Block
              x={xs[i]}
              y={FLOOR + 2}
              w={bw}
              h={h}
              front={hi ? P.b600 : i === 3 ? P.b400 : P.b200}
              top={hi ? P.b500 : i === 3 ? P.b300 : P.b100}
              side={hi ? P.b800 : i === 3 ? P.b600 : P.b400}
            />
            <div
              style={{
                position: "absolute",
                left: xs[i],
                top: FLOOR - h - 70,
                transform: `translate(-50%, -50%) scale(${lab * (hi ? 1 + sp(f, t27, 12) * 0.35 : 1)})`,
                fontFamily: FONT_FAMILY,
                fontWeight: 900,
                fontSize: 46,
                color: hi ? P.b600 : P.ink,
                letterSpacing: "-0.04em",
              }}
            >
              {mo.v.toFixed(1)}%
            </div>
            <FloorText x={xs[i]} text={mo.m} o={lab} />
          </React.Fragment>
        );
      })}
      <Tag x={800} y={FLOOR - barH(3.1) - 150 + bob(f, 5, 4, 60)} text="7개월 만에 최저" size={38} s={pop(f, t7)} rot={-4 + sway(f, 6, 2, 70)} solid />
      <FloorText x={540} y={FLOOR + 130} size={26} text="자료: 국가데이터처 소비자물가동향 (2026.12.2)" o={ramp(f, S[2] + 20, 12) * 0.8} />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 3 — 쥐덫: 미끼는 '2.7%'
// ─────────────────────────────────────────────────────────────
const TRAP_W = 720;
const Scene3: React.FC<{ f: number }> = ({ f }) => {
  const snap = cue(3, "함정");
  const th = photoH("trap", TRAP_W);
  const sc = TRAP_W / PHOTO.trap[0];
  const left = 420 - TRAP_W / 2;
  const top = FLOOR + 14 - th;
  const punch = 1 - win(f, snap, snap + 8, 3) * 0.05;
  const pulse = 1 + (f < snap ? Math.max(0, Math.sin((f - S[3]) / 6)) * 0.05 : 0);
  // 플루: 미끼 쪽으로 살금살금 → 탁! → 뒤로 펄쩍
  const walkIn = ramp(f, S[3] - 10, snap - S[3] + 4, Easing.bezier(0.4, 0, 0.6, 1));
  const back = ramp(f, snap + 1, 12, easeOut);
  const px = lerp(lerp(1080, 820, walkIn), 940, back);
  const pxAt = (fr: number) => lerp(lerp(1080, 820, ramp(fr, S[3] - 10, snap - S[3] + 4)), 940, ramp(fr, snap + 1, 12, easeOut));
  return (
    <>
      <FloorShadow x={420} w={640} />
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `420px ${FLOOR}px`, transform: `scale(1, ${punch})` }}>
        <Photo k="trap" x={420} y={FLOOR + 14} w={TRAP_W} />
        {/* 상표 자리를 덮는 미끼 스티커 */}
        <div
          style={{
            position: "absolute",
            left: left + 400 * sc,
            top: top + 352 * sc,
            transform: `translate(-50%, -50%) rotate(-14deg) scale(${pulse})`,
            background: P.paperHi,
            border: `6px solid ${P.b600}`,
            borderRadius: 22,
            padding: "6px 26px 10px",
            fontFamily: FONT_FAMILY,
            textAlign: "center",
            boxShadow: `0 6px 0 ${P.b900}26`,
            whiteSpace: "nowrap",
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 26, color: P.b700 }}>물가 상승률</div>
          <div style={{ fontWeight: 900, fontSize: 84, color: P.ink, letterSpacing: "-0.05em", lineHeight: 1 }}>2.7%</div>
        </div>
      </div>
      <Burst x={420} y={FLOOR - th * 0.55} t={(f - snap) / 14} r={240} n={11} />
      {f > S[3] - 12 && f < S[4] ? (
        <Plu
          x={px}
          y={FLOOR}
          h={280}
          seed={1}
          motion={(fr) => ({ x: pxAt(fr), y: FLOOR })}
          walk={f < snap ? 0.6 : 0}
          flip
          turn={f < snap ? 0.5 : 0.2}
          happy={f < snap ? 1 : 0}
          wide={win(f, snap, S[4], 3)}
          lift={bounce(f, snap + 1, snap + 16, 60, 4.5)}
          shake={win(f, snap + 14, snap + 40, 4) * 0.6}
          armLUp={f < snap ? sp(f, S[3] + 20, 18) * 0.5 : 0}
          emote={f < snap ? "heart" : "!!"}
          emoteT={f < snap ? f - (S[3] + 8) : f - snap}
          look={f < snap ? { x: -1, y: 0.4 } : { x: -1, y: -0.2 }}
        />
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 4 — 계단: 작년 10,000원 → 올해 11,000원 → 내년 11,500원
// ─────────────────────────────────────────────────────────────
const STEPS = [
  { yr: "작년", p: "10,000원", h: 260, x: 230 },
  { yr: "올해", p: "11,000원", h: 400, x: 540 },
  { yr: "내년", p: "11,500원", h: 470, x: 850 },
];
const Scene4: React.FC<{ f: number }> = ({ f }) => {
  const c = [cue(4, "만 원이었던"), cue(4, "만 천 원"), cue(4, "만 천오백")];
  const BW = 250;
  // 김치찌개 사진이 계단을 한 칸씩 오른다
  const pos = (fr: number) => {
    let p = { x: STEPS[0].x, y: FLOOR - STEPS[0].h - 34 - (1 - sp(fr, c[0] - 10, 14)) * 500 };
    for (let i = 1; i < 3; i++) {
      if (fr >= c[i] - 12) {
        const a = fly(fr, c[i] - 12, 16, [STEPS[i - 1].x, FLOOR - STEPS[i - 1].h - 34], [STEPS[i].x, FLOOR - STEPS[i].h - 34], 120);
        p = { x: a.x, y: a.y };
      }
    }
    return p;
  };
  const bowl = pos(f);
  const land = Math.max(...c.map((t) => win(f, t + 4 - 12, t + 12 - 12, 3)));
  return (
    <>
      {STEPS.map((st, i) => {
        const g = sp(f, S[4] - 8 + i * 6, 16);
        const future = i === 2 && f < c[2];
        return (
          <React.Fragment key={st.yr}>
            <FloorShadow x={st.x + 14} w={BW + 40} o={g} />
            <Block x={st.x} y={FLOOR + 2} w={BW} h={st.h * g} dashed={future} front={i === 2 ? P.b400 : P.b200} top={i === 2 ? P.b300 : P.b100} side={i === 2 ? P.b600 : P.b400} />
            <FloorText x={st.x} text={st.yr} o={g} />
            <Tag x={st.x} y={FLOOR - st.h - 34 - 300 + bob(f, i + 3, 4, 60)} text={st.p} size={44} s={pop(f, c[i])} rot={sway(f, i + 7, 2.5, 70)} solid={i === 2} />
          </React.Fragment>
        );
      })}
      {/* 오른 폭 — 블록 정면에 */}
      {[
        { x: STEPS[1].x, y: FLOOR - STEPS[1].h + 70, t: "+1,000원", at: c[1] + 10 },
        { x: STEPS[2].x, y: FLOOR - STEPS[2].h + 70, t: "+500원", at: c[2] + 10 },
      ].map((d, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: d.x,
            top: d.y,
            transform: `translate(-50%, -50%) scale(${pop(f, d.at)})`,
            fontFamily: FONT_FAMILY,
            fontWeight: 900,
            fontSize: 44,
            color: i === 1 ? P.white : P.b800,
            letterSpacing: "-0.03em",
            whiteSpace: "nowrap",
          }}
        >
          ▲ {d.t}
        </div>
      ))}
      <Photo k="kimchi" x={bowl.x} y={bowl.y + 34} w={200} rot={sway(f, 9, 3, 50)} s={sp(f, c[0] - 12, 12)} origin="50% 100%" />
      <div style={{ position: "absolute", left: bowl.x - 60, top: bowl.y + 26, width: 120, height: 14, borderRadius: "50%", background: "rgba(10,26,74,0.18)", opacity: land }} />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 5 — 달팽이: 느려졌지만 계속 오르는 가격선
// ─────────────────────────────────────────────────────────────
const CURVE = { p0: [90, FLOOR - 40], p1: [380, 760], p2: [960, 640] } as const;
const qb = (t: number) => {
  const { p0, p1, p2 } = CURVE;
  const u = 1 - t;
  const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
  const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
  const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  return { x, y, a: (Math.atan2(dy, dx) * 180) / Math.PI };
};
const Scene5: React.FC<{ f: number }> = ({ f }) => {
  const slow = cue(5, "느려졌지만");
  const still = cue(5, "여전히");
  const draw = ramp(f, S[5] - 12, 30, Easing.bezier(0.5, 0, 0.3, 1));
  // 처음엔 빨리, 점점 느리게 — 그래도 멈추지 않는다
  const prog = 0.08 + 0.62 * Easing.bezier(0.2, 0.7, 0.4, 1)(clamp((f - S[5] + 6) / (E[5] - S[5] + 30)));
  const sn = qb(prog);
  const { p0, p1, p2 } = CURVE;
  const crawl = 1 + Math.sin(f * 0.35) * 0.03;
  const end = qb(1);
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {[0.25, 0.55, 0.85].map((t, i) => {
          const q = qb(t);
          return <line key={i} x1={q.x} y1={q.y} x2={q.x} y2={FLOOR} stroke={P.b300} strokeWidth={4} strokeDasharray="10 12" opacity={draw} />;
        })}
        <path
          d={`M${p0[0]},${p0[1]} Q${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`}
          fill="none"
          stroke={P.b600}
          strokeWidth={30}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - draw}
        />
        <g transform={`translate(${end.x} ${end.y}) rotate(${end.a}) scale(${pop(f, still)})`}>
          <polygon points="-6,-34 46,0 -6,34" fill={P.b600} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: sn.x, top: sn.y, transform: `rotate(${sn.a}deg)` }}>
        <div style={{ position: "absolute", left: 0, top: 0, transform: `scale(${crawl}, ${2 - crawl})`, transformOrigin: "0 0" }}>
          <Photo k="snail" x={0} y={-6} w={250} s={sp(f, S[5] - 4, 14)} />
        </div>
      </div>
      <Tag x={sn.x - 40} y={sn.y + 120} text="오르는 속도 ▼" size={36} s={pop(f, slow)} rot={-3} />
      <Tag x={end.x - 70} y={end.y - 110 + bob(f, 4, 4, 60)} text="가격 ▲" size={44} s={pop(f, still)} rot={4} solid />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 6 — 장바구니: 식료품·에너지를 빼면 근원물가 2.8% → 2.9%
// ─────────────────────────────────────────────────────────────
const Cart: React.FC<{ x: number; f: number }> = ({ x, f }) => {
  const y = FLOOR;
  const holes = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) holes.push([60 + c * 62 + (r % 2) * 20, 70 + r * 62]);
  return (
    <svg width={620} height={460} style={{ position: "absolute", left: x - 300, top: y - 440, overflow: "visible", transform: `rotate(${sway(f, 12, 0.6, 70)}deg)`, transformOrigin: "50% 100%" }}>
      {/* 손잡이 */}
      <path d="M560,40 L612,10" stroke={P.b800} strokeWidth={22} strokeLinecap="round" />
      {/* 바구니 */}
      <path d="M20,40 L560,40 L510,280 L80,280 Z" fill={P.b600} />
      {holes.map(([hx, hy], i) => (
        <rect key={i} x={hx} y={hy} width={36} height={36} rx={9} fill={P.b500} />
      ))}
      <rect x={10} y={28} width={560} height={26} rx={13} fill={P.b800} />
      {/* 받침 */}
      <path d="M90,280 L120,370 L470,370" stroke={P.b800} strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={150} cy={410} r={30} fill={P.ink} />
      <circle cx={440} cy={410} r={30} fill={P.ink} />
      <circle cx={150} cy={410} r={10} fill={P.b300} />
      <circle cx={440} cy={410} r={10} fill={P.b300} />
    </svg>
  );
};
const Stamp: React.FC<{ x: number; y: number; s: number; rot?: number }> = ({ x, y, s, rot = -12 }) =>
  s <= 0.001 ? null : (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${s})`,
        border: `7px solid ${P.b800}`,
        color: P.b800,
        borderRadius: 16,
        padding: "2px 18px 6px",
        fontFamily: FONT_FAMILY,
        fontWeight: 900,
        fontSize: 54,
        letterSpacing: "-0.02em",
        background: "rgba(250,248,243,0.85)",
      }}
    >
      제외
    </div>
  );
const Scene6: React.FC<{ f: number }> = ({ f }) => {
  const food = cue(6, "식료품");
  const energy = cue(6, "에너지");
  const core = cue(6, "근원물가");
  const up = cue(6, "높아졌");
  const cx = 470;
  const cab = fly(f, food + 4, 20, [cx - 110, FLOOR - 400], [130, FLOOR + 10], 260);
  const noz = fly(f, energy + 4, 20, [cx + 120, FLOOR - 400], [900, FLOOR + 10], 260);
  const rate = f < core + 8 ? 2.8 : lerp(2.8, 2.9, ramp(f, core + 8, 18));
  const cardS = pop(f, core - 4);
  return (
    <>
      <FloorShadow x={cx} w={560} />
      {/* 바구니 뒤에 담긴 물건들 */}
      <Photo k="cabbage" x={cab.x} y={cab.y} w={250} rot={f > food + 4 ? -40 * cab.t : -8} />
      <Photo k="nozzle" x={noz.x} y={noz.y} w={210} rot={f > energy + 4 ? 50 * noz.t : 10} />
      {/* 휴대폰, 옷, 상자 (그림) */}
      <svg width={1} height={1} style={{ position: "absolute", left: cx, top: FLOOR - 400, overflow: "visible" }}>
        <g transform={`translate(-10 ${-40 + bob(f, 31, 3, 50)}) rotate(6)`}>
          <rect x={-46} y={-90} width={92} height={160} rx={18} fill={P.b800} />
          <rect x={-36} y={-76} width={72} height={124} rx={8} fill={P.b300} />
        </g>
        <g transform={`translate(80 ${-10 + bob(f, 32, 3, 55)}) rotate(-8)`}>
          <path d="M-60,-50 L-25,-70 Q0,-55 25,-70 L60,-50 L48,-18 L30,-26 L30,50 L-30,50 L-30,-26 L-48,-18 Z" fill={P.b400} />
        </g>
        <g transform={`translate(-120 ${10 + bob(f, 33, 3, 60)})`}>
          <rect x={-60} y={-60} width={120} height={90} rx={8} fill={P.b200} />
          <rect x={-60} y={-60} width={120} height={22} rx={6} fill={P.b300} />
        </g>
      </svg>
      <Cart x={cx} f={f} />
      <Stamp x={150} y={FLOOR - 250} s={pop(f, food + 22, 30, 10, 220)} rot={-14} />
      <Stamp x={880} y={FLOOR - 250} s={pop(f, energy + 22, 30, 10, 220)} rot={10} />
      {/* 근원물가 카드 */}
      {cardS > 0.01 ? (
        <div
          style={{
            position: "absolute",
            left: cx,
            top: FLOOR - 640 + bob(f, 40, 5, 70),
            transform: `translate(-50%, -50%) scale(${cardS}) rotate(${sway(f, 41, 1.5, 80)}deg)`,
            background: P.paperHi,
            border: `6px solid ${P.b600}`,
            borderRadius: 26,
            padding: "14px 34px 18px",
            fontFamily: FONT_FAMILY,
            textAlign: "center",
            boxShadow: `0 10px 0 ${P.b900}22`,
            whiteSpace: "nowrap",
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 34, color: P.b700 }}>근원물가</div>
          <div style={{ fontWeight: 900, fontSize: 96, color: P.ink, letterSpacing: "-0.05em", lineHeight: 1.05 }}>
            {rate.toFixed(1)}%
            <span style={{ display: "inline-block", marginLeft: 10, color: P.b600, fontSize: 70, transform: `translateY(${-8 * sp(f, up, 12)}px) scale(${sp(f, up, 12)})` }}>▲</span>
          </div>
          <div style={{ fontWeight: 700, fontSize: 24, color: P.inkSoft }}>10월 2.8% → 11월 2.9%</div>
        </div>
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 7 — 끝없이 길어지는 영수증
// ─────────────────────────────────────────────────────────────
const RECEIPT = ["김치찌개", "배추 한 포기", "휘발유", "휴대전화", "교통비", "관리비", "전기요금", "장보기"];
const Scene7: React.FC<{ f: number }> = ({ f }) => {
  const rx = 590;
  const topY = 640;
  const len = lerp(0, FLOOR - topY + 10, ramp(f, S[7] - 10, 70, Easing.bezier(0.3, 0, 0.3, 1)));
  const pool = ramp(f, S[7] + 50, 60) * 300; // 바닥에 쌓이는 길이
  const living = cue(7, "생활비");
  const totalS = pop(f, living);
  return (
    <>
      {/* 출력구 */}
      <div style={{ position: "absolute", left: rx - 170, top: topY - 40, width: 340, height: 54, borderRadius: 20, background: P.b800 }} />
      <div style={{ position: "absolute", left: rx - 140, top: topY - 6, width: 280, height: 12, borderRadius: 6, background: P.ink }} />
      {/* 세로로 내려오는 영수증 */}
      <div style={{ position: "absolute", left: rx - 130, top: topY, width: 260, height: len, overflow: "hidden", background: P.paperHi, boxShadow: `10px 0 0 ${P.b900}14` }}>
        <div style={{ position: "absolute", left: 0, bottom: 0, width: 260, padding: "0 22px", boxSizing: "border-box", fontFamily: FONT_FAMILY }}>
          {RECEIPT.map((r, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 74, borderBottom: `3px dashed ${P.b200}` }}>
              <span style={{ fontWeight: 700, fontSize: 30, color: P.ink }}>{r}</span>
              <span style={{ width: 60, height: 12, borderRadius: 6, background: P.b300 }} />
            </div>
          ))}
        </div>
      </div>
      {/* 바닥에 쌓이는 부분 */}
      <div style={{ position: "absolute", left: rx - 130, top: FLOOR - 26, width: 260 + pool, height: 30, background: P.paperHi, borderRadius: "0 14px 14px 0", boxShadow: `0 6px 0 ${P.b900}1c` }} />
      <Tag x={rx + 280} y={FLOOR - 220 + bob(f, 50, 5, 60)} text="생활비 합계" sub="계속 늘어나는 중" size={40} s={totalS} rot={5 + sway(f, 51, 2, 70)} solid />
      <Plu
        x={220}
        y={FLOOR}
        h={300}
        seed={4}
        turn={0.45}
        look={{ x: 1, y: lerp(-1, 0.6, ramp(f, S[7], 60)) }}
        wide={win(f, S[7] + 10, living, 6)}
        squash={ramp(f, living, 20) * 0.12}
        tilt={-6 * ramp(f, living, 20)}
        emote={f < living ? "!" : "sweat"}
        emoteT={f < living ? f - (S[7] + 14) : f - living}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 8 — 질문: 요즘 뭐가 제일 비싸졌나요?
// ─────────────────────────────────────────────────────────────
const Scene8: React.FC<{ f: number }> = ({ f }) => {
  const items: { k: keyof typeof PHOTO; x: number; y: number; w: number }[] = [
    { k: "kimchi", x: 190, y: 900, w: 210 },
    { k: "cabbage", x: 860, y: 880, w: 210 },
    { k: "nozzle", x: 210, y: 1190, w: 170 },
  ];
  const ask = cue(8, "어떤");
  const cmt = pop(f, E[8] - 20);
  return (
    <>
      {items.map((it, i) => (
        <React.Fragment key={it.k}>
          <Photo k={it.k} x={it.x} y={it.y + bob(f, i + 60, 10, 70)} w={it.w} rot={sway(f, i + 61, 6, 80)} s={pop(f, S[8] - 6 + i * 6)} />
          <div
            style={{
              position: "absolute",
              left: it.x + it.w * 0.42,
              top: it.y - photoH(it.k, it.w) + bob(f, i + 62, 8, 50),
              transform: `translate(-50%, -50%) scale(${pop(f, ask + i * 6)}) rotate(${sway(f, i + 63, 10, 40)}deg)`,
              width: 70,
              height: 70,
              borderRadius: 35,
              background: P.b600,
              color: P.white,
              fontFamily: FONT_FAMILY,
              fontWeight: 900,
              fontSize: 48,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ?
          </div>
        </React.Fragment>
      ))}
      <Plu
        x={540}
        y={FLOOR}
        h={360}
        seed={7}
        tilt={sway(f, 70, 7, 60)}
        look={{ x: Math.sin(f / 22) * 0.9, y: -0.6 }}
        emote="?"
        emoteT={f - (S[8] + 6)}
      />
      {/* 댓글 안내 — 바닥 띠 위 */}
      {cmt > 0.01 ? (
        <div
          style={{
            position: "absolute",
            left: 540,
            top: FLOOR + 110,
            transform: `translate(-50%, -50%) scale(${cmt})`,
            display: "flex",
            alignItems: "center",
            gap: 16,
            background: P.paperHi,
            borderRadius: 60,
            padding: "14px 34px 16px 26px",
            fontFamily: FONT_FAMILY,
            fontWeight: 900,
            fontSize: 40,
            color: P.ink,
            whiteSpace: "nowrap",
          }}
        >
          <svg width={50} height={46} viewBox="0 0 50 46">
            <path d="M6,4 H44 Q48,4 48,8 V30 Q48,34 44,34 H22 L10,44 V34 H6 Q2,34 2,30 V8 Q2,4 6,4 Z" fill={P.b600} />
          </svg>
          댓글로 알려주세요
        </div>
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 9 — 팔로우
// ─────────────────────────────────────────────────────────────
const Scene9: React.FC<{ f: number }> = ({ f }) => {
  const tap = cue(9, "팔로우") + 6;
  const done = f >= tap + 3;
  const btnS = pop(f, S[9] + 4) * (1 - win(f, tap, tap + 6, 3) * 0.08);
  const hand = fly(f, tap - 22, 22, [900, FLOOR + 300], [610, FLOOR + 130], 40);
  return (
    <>
      <Sparkles x={540} y={FLOOR - 230} f={f} start={tap + 2} end={CPI_DURATION} />
      <Plu
        x={540}
        y={FLOOR}
        h={380}
        seed={9}
        happy={1}
        wave={sp(f, S[9] - 6, 18)}
        lift={bounce(f, tap + 2, tap + 30, 30, 4)}
        look={{ x: 0, y: -0.2 }}
        emote={done ? "heart" : undefined}
        emoteT={f - (tap + 4)}
      />
      {btnS > 0.01 ? (
        <div
          style={{
            position: "absolute",
            left: 540,
            top: FLOOR + 110,
            transform: `translate(-50%, -50%) scale(${btnS})`,
            width: 380,
            height: 104,
            borderRadius: 52,
            background: done ? P.paperHi : P.b600,
            color: done ? P.b600 : P.white,
            fontFamily: FONT_FAMILY,
            fontWeight: 900,
            fontSize: 50,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            letterSpacing: "-0.03em",
          }}
        >
          {done ? "팔로잉 ✓" : "팔로우"}
        </div>
      ) : null}
      {f > tap - 24 && f < tap + 30 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: hand.x, top: hand.y, overflow: "visible", opacity: 1 - ramp(f, tap + 16, 12) }}>
          <circle r={34 + win(f, tap, tap + 8, 3) * 16} fill="none" stroke={P.paperHi} strokeWidth={6} opacity={win(f, tap, tap + 12, 3)} />
          <circle r={26} fill={P.paperHi} />
          <circle r={14} fill={P.b600} />
        </svg>
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 소리: 문장별 내레이션(글자 타이밍 끝에서 자름) + 배경음 + 효과음
// ─────────────────────────────────────────────────────────────
const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={90} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);
const Sounds: React.FC<{ bgm?: string }> = ({ bgm }) => {
  const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  return (
    <>
      {bgm ? <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 12, CPI_DURATION - 45, CPI_DURATION - 2], [0, 0.08, 0.08, 0], cl)} /> : null}
      {LINES.map((l) => (
        <Sequence key={l.i} from={l.from} durationInFrames={l.cut} layout="none">
          <Audio src={staticFile(l.src)} />
        </Sequence>
      ))}
      {/* 장면 이동 */}
      {S.slice(1).map((s, i) => (
        <Sfx key={`w${i}`} at={s - 14} src="sfx/whoosh.wav" v={0.18} />
      ))}
      {/* 0 뉴스 */}
      <Sfx at={22} src="sfx/tick.wav" v={0.3} />
      <Sfx at={66} src="sfx/pop.wav" v={0.4} />
      <Sfx at={JOY} src="sfx/freesound_community-cartoon_wink_magic_sparkle-6896.mp3" v={0.35} />
      {/* 1 비싼 메뉴 */}
      <Sfx at={PRICEY} src="sfx/impact.wav" v={0.35} />
      {/* 2 막대 */}
      {[S[2] - 8, S[2] + 2, S[2] + 12, cue(2, "11월")].map((t, i) => (
        <Sfx key={`b${i}`} at={t + 4} src="trust/tok.wav" v={0.4} />
      ))}
      <Sfx at={cue(2, "2.7")} src="sfx/ding.wav" v={0.4} />
      <Sfx at={cue(2, "7개월")} src="sfx/pop.wav" v={0.35} />
      {/* 3 쥐덫 */}
      <Sfx at={cue(3, "함정")} src="trust/thud.wav" v={0.7} />
      <Sfx at={cue(3, "함정")} src="sfx/impact.wav" v={0.45} />
      {/* 4 계단 */}
      {[cue(4, "만 원이었던"), cue(4, "만 천 원"), cue(4, "만 천오백")].map((t, i) => (
        <Sfx key={`s${i}`} at={t} src="sfx/pop.wav" v={0.4} />
      ))}
      {/* 5 달팽이 */}
      <Sfx at={S[5] - 12} src="sfx/swipe.wav" v={0.25} />
      <Sfx at={cue(5, "여전히")} src="sfx/tick.wav" v={0.35} />
      {/* 6 장바구니 */}
      <Sfx at={cue(6, "식료품") + 4} src="sfx/whoosh-low.wav" v={0.35} />
      <Sfx at={cue(6, "식료품") + 22} src="premium/switch.wav" v={0.4} />
      <Sfx at={cue(6, "에너지") + 4} src="sfx/whoosh-low.wav" v={0.35} />
      <Sfx at={cue(6, "에너지") + 22} src="premium/switch.wav" v={0.4} />
      <Sfx at={cue(6, "높아졌")} src="sfx/ding.wav" v={0.35} />
      {/* 7 영수증 */}
      <Sfx at={S[7] - 8} src="trust/shutter.wav" v={0.25} />
      {/* 8 질문 */}
      <Sfx at={cue(8, "어떤")} src="sfx/pop.wav" v={0.35} />
      <Sfx at={E[8] - 20} src="trust/notify.wav" v={0.35} />
      {/* 9 팔로우 */}
      <Sfx at={cue(9, "팔로우") + 6} src="sfx/click.wav" v={0.5} />
      <Sfx at={cue(9, "팔로우") + 8} src="sfx/sparkle.wav" v={0.35} />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
export const CpiReel: React.FC<{ bgm?: string }> = ({ bgm = "trust/bgm_cpi.mp3" }) => {
  const f = useCurrentFrame();
  const c = camAt(f);
  const prev = camAt(f - 1);
  const snap = cue(3, "함정");
  const shake = win(f, snap, snap + 10, 2) * Math.sin(f * 2.1) * 12;
  const cx = c.x + Math.sin(f / 97) * 6 + shake;
  const z = c.z * (1 + Math.sin(f / 131) * 0.006);
  const vel = Math.abs(c.x - prev.x) * c.z;
  const blurX = vel > 40 ? Math.min(18, (vel - 40) * 0.22) : 0;
  const view = { l: cx - 540 / z - 400, r: cx + 540 / z + 400 };
  const vis = (i: number) => X[i] + 540 > view.l && X[i] - 540 < view.r;
  const scenes = [Scene0, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8, Scene9];

  return (
    <AbsoluteFill style={{ background: P.paper, overflow: "hidden" }}>
      <Backdrop camX={cx} zoom={z} />
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <filter id="cpiblur" x="-10%" y="0%" width="120%" height="100%">
            <feGaussianBlur stdDeviation={`${blurX} 0`} />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: blurX > 0.5 ? "url(#cpiblur)" : undefined }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transformOrigin: "0 0",
            transform: `translate(540px, ${FLOOR + win(f, snap, snap + 10, 2) * Math.cos(f * 2.7) * 6}px) scale(${z}) translate(${-cx}px, ${-FLOOR}px)`,
          }}
        >
          {scenes.map((Sc, i) =>
            vis(i) ? (
              <Station key={i} i={i}>
                <Sc f={f} />
              </Station>
            ) : null,
          )}
          <HeroPlu f={f} />
        </div>
      </AbsoluteFill>
      {BEATS.map((b) => (
        <Kinetic key={b.beat.id} beat={b.beat} start={b.start} speak={b.speak} />
      ))}
      <PaperGrain />
      <Sounds bgm={bgm} />
    </AbsoluteFill>
  );
};
