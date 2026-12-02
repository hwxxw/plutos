import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Beat, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { Bill, Chip, ChipG, CoinG, CrateFace, DropG, Label, Pill, Prism, TONES } from "./shapes";
import { FLOOR, P, bob, clamp, easeIn, easeOut, lerp, pop, ramp, sway, won } from "./theme";

// ─────────────────────────────────────────────────────────────
// 원고(3인칭 해설) — 화면 글자는 해설과 같은 말. dur 은 프레임(30fps).
// 녹음 파일이 오면 dur 만 실제 길이에 맞춰 바꾸면 장면이 따라 움직인다.
// ─────────────────────────────────────────────────────────────
export const FX_BEATS: Beat[] = [
  { id: "b1", dur: 102, lines: [{ t: "한국이 한 달에", k: "l" }, { t: "*500억 달러*", k: "h" }, { t: "가까이 흑자를 냈는데,", k: "l" }] },
  { id: "b2", dur: 100, lines: [{ t: "왜 내 100달러는", k: "l" }, { t: "*4천 원이나*", k: "h" }, { t: "비싸졌을까요?", k: "l" }] },
  { id: "b3", dur: 80, lines: [{ t: "올해 6월에", k: "l" }, { t: "실제로 벌어진", k: "h" }, { t: "일입니다.", k: "l" }] },
  { id: "b4", dur: 118, lines: [{ t: "여러분이 반도체를 팔아서", k: "l" }, { t: "*100달러를*", k: "h" }, { t: "벌었다고 해볼게요.", k: "l" }] },
  { id: "b5", dur: 72, lines: [{ t: "다음 달 장비값이", k: "l" }, { t: "*60달러예요.*", k: "h" }] },
  { id: "b6", dur: 112, lines: [{ t: "그걸 오늘 원화로 바꿨다가", k: "l" }, { t: "다음 달에 또", k: "l" }, { t: "달러로 살까요?", k: "h" }] },
  { id: "b7", dur: 70, lines: [{ t: "그냥 60달러는", k: "l" }, { t: "*남겨두겠죠.*", k: "h" }] },
  { id: "b8", dur: 48, lines: [{ t: "반대편에선요?", k: "h" }] },
  { id: "b9", dur: 98, lines: [{ t: "같은 달 외국인들은", k: "l" }, { t: "한국 주식을", k: "h" }, { t: "대거 팔았어요.", k: "l" }] },
  { id: "b10", dur: 112, lines: [{ t: "그 돈을 해외로 가져가려면", k: "l" }, { t: "원화를 팔고", k: "h" }, { t: "*달러를 사야죠.*", k: "h" }] },
  { id: "b11", dur: 54, lines: [{ t: "이제 보이죠?", k: "h" }] },
  { id: "b12", dur: 110, lines: [{ t: "한국이 달러를 많이 벌어도,", k: "l" }, { t: "지금 시장에 나온", k: "l" }, { t: "달러보다", k: "h" }] },
  { id: "b13", dur: 100, lines: [{ t: "사려는 수요가 더 크면", k: "l" }, { t: "달러값은", k: "h" }, { t: "*올라갑니다.*", k: "h" }] },
  { id: "b14", dur: 100, lines: [{ t: "여러분이라면", k: "l" }, { t: "남은 *40달러,*", k: "h" }, { t: "지금 바꿀 건가요?", k: "l" }] },
  { id: "b15", dur: 80, lines: [{ t: "댓글에", k: "l" }, { t: "'환전' 또는 '보관'", k: "h" }, { t: "남겨주세요.", k: "l" }] },
  { id: "b16", dur: 100, lines: [{ t: "다음 이야기도 궁금하다면", k: "l" }, { t: "*팔로우해* 주세요.", k: "h" }] },
];

const STARTS: Record<string, number> = {};
{
  let acc = 0;
  for (const b of FX_BEATS) {
    STARTS[b.id] = acc;
    acc += b.dur;
  }
}
export const FX_DURATION = FX_BEATS.reduce((a, b) => a + b.dur, 0);
const T = STARTS as Record<"b1" | "b2" | "b3" | "b4" | "b5" | "b6" | "b7" | "b8" | "b9" | "b10" | "b11" | "b12" | "b13" | "b14" | "b15" | "b16", number>;

// 확인한 수치 (출처: 한국은행 2026년 6월 국제수지(잠정), 서울외환시장 주간 종가)
const DATA = {
  surplus: "497.3억 달러",
  krwFrom: 1502.8, // 5월 29일 종가
  krwTo: 1549.4, // 6월 30일 종가
};

// ─────────────────────────────────────────────────────────────
// 카메라: [프레임, 중심 x(월드), 확대]
// ─────────────────────────────────────────────────────────────
const X = { s0: 540, s1: 1740, s2: 2940, s3: 4450, s4: 5700 };
const CAM: [number, number, number][] = [
  [0, X.s0, 1.12],
  [96, X.s0, 1.0],
  [T.b4, X.s0, 1],
  [T.b4 + 36, X.s1, 1],
  [T.b5, X.s1, 1],
  [T.b5 + 22, X.s1 + 120, 1],
  [T.b6, X.s1 + 120, 1],
  [T.b6 + 20, X.s1 + 20, 1],
  [T.b7, X.s1 + 20, 1],
  [T.b7 + 18, X.s1 + 80, 1],
  [T.b8, X.s1 + 80, 1],
  [T.b8 + 16, X.s2, 1],
  [T.b10, X.s2, 1],
  [T.b10 + 24, X.s2 + 340, 1],
  [T.b11, X.s2 + 340, 1],
  [T.b11 + 26, 2520, 0.42],
  [T.b12, 2520, 0.42],
  [T.b12 + 30, X.s3, 1],
  [T.b13, X.s3, 1],
  [T.b14, X.s3, 1],
  [T.b14 + 30, X.s4, 1],
];
const camEase = Easing.bezier(0.65, 0, 0.25, 1);
const camAt = (f: number) => {
  for (let i = 0; i < CAM.length - 1; i++) {
    const [f0, x0, z0] = CAM[i];
    const [f1, x1, z1] = CAM[i + 1];
    if (f <= f1) {
      const t = camEase(clamp((f - f0) / Math.max(1, f1 - f0)));
      // 줌은 화면 비율로 보간해야 자연스럽다
      return { x: lerp(x0, x1, t), z: Math.exp(lerp(Math.log(z0), Math.log(z1), t)) };
    }
  }
  const last = CAM[CAM.length - 1];
  return { x: last[1], z: last[2] };
};

// 포물선 비행
const fly = (f: number, start: number, dur: number, from: [number, number], to: [number, number], arc = 160) => {
  const t = clamp((f - start) / dur);
  const e = Easing.bezier(0.3, 0, 0.4, 1)(t);
  return { x: lerp(from[0], to[0], e), y: lerp(from[1], to[1], e) - Math.sin(t * Math.PI) * arc, t };
};
// 착지 찌그러짐(점프 후)
const hop = (f: number, start: number, height = 60, dur = 16) => {
  const t = (f - start) / dur;
  if (t < 0 || t > 1) return { lift: 0, squash: t > 1 && t < 1.6 ? Math.sin(((t - 1) / 0.6) * Math.PI) * 0.6 : 0 };
  return { lift: Math.sin(t * Math.PI) * height, squash: t < 0.15 ? -0.4 : -0.15 };
};
const between = (f: number, a: number, b: number) => f >= a && f < b;
const fadeWin = (f: number, a: number, b: number, k = 6) => clamp(Math.min((f - a) / k, (b - f) / k));

// ─────────────────────────────────────────────────────────────
// 장면 0 — 흑자 탑, 비싸진 100달러, 2026년 6월 상자
// ─────────────────────────────────────────────────────────────
const HERO1 = 1560;
const SLABS = 20;
const SLAB_H = 17;
const Station0: React.FC<{ f: number }> = ({ f }) => {
  const tx = lerp(430, 250, ramp(f, T.b2 + 2, 26));
  const sink = ramp(f, T.b3 + 2, 24, easeIn) * 460;
  const tagS = pop(f, 66) * (1 - ramp(f, T.b3, 8));
  const topY = FLOOR - SLABS * SLAB_H;

  // 100달러 + 원화 가격표
  const billS = pop(f, T.b2 + 6) * (1 - ramp(f, T.b3 + 4, 9));
  const priceT = ramp(f, T.b2 + 40, 16, easeOut);
  const price = lerp(DATA.krwFrom * 100, DATA.krwTo * 100, priceT);
  const plusS = pop(f, T.b2 + 58, 30, 9, 220) * (1 - ramp(f, T.b3 + 4, 9));

  // 6월 상자
  const crateLand = T.b3 + 26;
  const crateT = f - crateLand;
  const crateY = crateT < 0 ? -Math.min(900, crateT * crateT * 2.4) : -Math.abs(Math.sin(crateT * 0.45)) * 26 * Math.exp(-crateT / 7);
  const crateSq = crateT >= 0 && crateT < 10 ? Math.sin((crateT / 10) * Math.PI) * 0.08 : 0;

  // 주인공(파랑)
  const lifts = (fr: number) => {
    const a = hop(fr, 58, 50);
    const b = hop(fr, T.b2 + 58, 70, 18);
    const c = hop(fr, crateLand + 1, 55);
    return { lift: a.lift + b.lift + c.lift, squash: a.squash + b.squash + c.squash };
  };
  const heroXAt = (fr: number) => lerp(780, HERO1, ramp(fr, T.b4 + 2, 44, Easing.bezier(0.45, 0, 0.55, 1)));
  const heroMotion = (fr: number) => ({ x: heroXAt(fr), y: FLOOR - lifts(fr).lift });
  const hl = lifts(f);
  const walking = between(f, T.b4 + 2, T.b4 + 46);
  const heroX = heroXAt(f);
  const heroLook =
    f < T.b2
      ? { x: -0.7, y: -1.0 + 0.3 * ramp(f, 0, 60) }
      : f < T.b3
        ? { x: -0.2, y: -1 }
        : f < T.b4
          ? { x: -1, y: 0.1 }
          : walking
            ? { x: 1, y: 0 }
            : undefined;

  return (
    <>
      {/* 바닥 아래로 가라앉는 탑 — 바닥선에서 잘림 */}
      <div style={{ position: "absolute", left: -2000, top: -3000, width: 6000, height: 3000 + FLOOR, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 2000, top: 3000 + sink }}>
          {Array.from({ length: SLABS }).map((_, i) => {
            const land = 4 + i * 3;
            const t = f - land;
            if (t < -14) return null;
            const dy = t < 0 ? -t * t * 1.9 : -Math.abs(Math.sin(t * 0.5)) * 10 * Math.exp(-t / 5);
            const wob = Math.sin(f * 0.07 + i * 0.38) * (i / SLABS) * 5;
            return (
              <Prism key={i} x={tx + wob} y={FLOOR - i * SLAB_H + dy} w={300} h={SLAB_H} d={70} tone={TONES.pale} radius={3}>
                <rect x={130} y={0} width={40} height={SLAB_H} fill={P.b600} opacity={0.8} />
                <rect x={0} y={SLAB_H - 3} width={300} height={3} fill={P.b400} opacity={0.6} />
              </Prism>
            );
          })}
        </div>
      </div>
      {tagS > 0.01 ? (
        <Chip x={tx + 18} y={topY - 92 + bob(f, 1, 5, 60) + sink} text={`+${DATA.surplus}`} sub="2026년 6월 경상수지 흑자" scale={tagS} rot={sway(f, 2, 2.5, 80)} />
      ) : null}

      {/* 100달러 지폐와 가격표 */}
      {billS > 0.01 ? (
        <>
          <Bill x={760} y={880 + bob(f, 4, 6, 64)} amount="100" w={300} h={140} scale={billS} rot={sway(f, 5, 4, 70)} />
          <Chip
            x={760}
            y={735 + bob(f, 6, 4, 64)}
            text={`${won(Math.round(price))}원`}
            sub={priceT < 0.5 ? "100달러 · 5월 29일" : "100달러 · 6월 30일"}
            scale={billS}
            dark={false}
            rot={sway(f, 7, 2, 70)}
          />
          {plusS > 0.01 ? (
            <div
              style={{
                position: "absolute",
                left: 905,
                top: 642 + bob(f, 8, 5, 50),
                transform: `translate(-50%,-50%) rotate(${8 + sway(f, 9, 3, 40)}deg) scale(${plusS})`,
                background: P.b600,
                color: P.white,
                fontFamily: FONT_FAMILY,
                fontWeight: 900,
                fontSize: 42,
                padding: "8px 20px 10px",
                borderRadius: 40,
                letterSpacing: "-0.03em",
                whiteSpace: "nowrap",
              }}
            >
              +4,660원
            </div>
          ) : null}
        </>
      ) : null}

      {/* 2026년 6월 상자 */}
      {crateT > -24 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `450px ${FLOOR}px`, transform: `scale(${1 + crateSq}, ${1 - crateSq}) translateY(${bob(f, 12, 2, 90) * clamp(crateT / 20)}px)` }}>
          <Prism x={450} y={FLOOR + crateY} w={250} h={210} d={80} tone={TONES.light}>
            <CrateFace w={250} h={210} />
            <Label x={125} y={78} text="2026" size={60} color={P.b900} weight={900} />
            <Label x={125} y={140} text="6월" size={52} color={P.b900} weight={900} />
          </Prism>
        </div>
      ) : null}

      {f < T.b4 + 46 ? (
      <Mascot
        x={heroX}
        y={FLOOR}
        h={300}
        seed={1}
        motion={heroMotion}
        look={heroLook}
        walk={walking ? 1 : 0}
        lift={hl.lift}
        squash={hl.squash}
        wide={Math.max(fadeWin(f, 58, 96), fadeWin(f, T.b2 + 58, T.b3 + 10), fadeWin(f, crateLand, crateLand + 30))}
        armUp={fadeWin(f, T.b2 + 6, T.b3 + 4, 8) * 0.8}
        emote={f < T.b2 ? "!" : f < T.b3 ? "!!" : "!"}
        emoteT={f < T.b2 ? f - 60 : f < T.b3 ? f - (T.b2 + 60) : f - (crateLand + 2)}
        shake={fadeWin(f, T.b2 + 74, T.b2 + 96, 4) * 0.6}
      />
      ) : null}
      {/* 땀 한 방울 */}
      {between(f, T.b2 + 66, T.b3 + 4) ? (
        <svg width={1} height={1} style={{ position: "absolute", left: 700, top: 1060, overflow: "visible" }}>
          <g transform={`translate(0 ${clamp((f - T.b2 - 66) / 26) * 30}) scale(${clamp((f - T.b2 - 66) / 6)})`}>
            <path d="M0,-26 C7,-14 16,-3 16,7 C16,18 9,24 0,24 C-9,24 -16,18 -16,7 C-16,-3 -7,-14 0,-26 Z" fill={P.b200} stroke={P.b600} strokeWidth={4} />
          </g>
        </svg>
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 1 — 반도체 팔고 100달러, 장비값 60달러, 금고에 보관
// ─────────────────────────────────────────────────────────────
const Factory: React.FC<{ f: number; x: number }> = ({ f, x }) => {
  const sinkK = ramp(f, T.b5 + 2, 20, easeIn);
  if (sinkK >= 1) return null;
  const shake = between(f, T.b4 + 52, T.b4 + 64) ? Math.sin(f * 2.4) * 4 : 0;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${x}px ${FLOOR}px`, transform: `scaleY(${1 - sinkK}) translateX(${shake}px)`, opacity: 1 - sinkK * 0.6 }}>
      {/* 굴뚝 연기 (항상) */}
      {[0, 1, 2].map((i) => {
        const ph = ((f + i * 22) % 66) / 66;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + 90 + ph * 30 - 20 * (0.6 + ph),
              top: FLOOR - 400 - ph * 150,
              width: 40 * (0.6 + ph),
              height: 40 * (0.6 + ph),
              borderRadius: "50%",
              background: P.b200,
              opacity: (1 - ph) * 0.9,
            }}
          />
        );
      })}
      <Prism x={x + 100} y={FLOOR - 268} w={56} h={100} d={30} tone={TONES.deep} radius={4} />
      <Prism x={x} y={FLOOR} w={320} h={270} d={90} tone={TONES.deep}>
        <rect x={26} y={26} width={268} height={70} rx={10} fill={P.b900} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={44 + i * 50} y={48} width={30} height={26} rx={5} fill={(Math.floor(f / 7) + i) % 3 === 0 ? P.b300 : P.b600} />
        ))}
        <g transform="translate(160 178)">
          <ChipG s={72} />
        </g>
        <Label x={160} y={244} text="반도체" size={30} color={P.b200} weight={800} />
      </Prism>
    </div>
  );
};

const Equipment: React.FC<{ f: number }> = ({ f }) => {
  const inK = ramp(f, T.b5 + 14, 30, easeOut);
  const outK = ramp(f, T.b7, 26);
  const x = lerp(2700, 2130, inK) + outK * 760;
  if (inK <= 0 || outK >= 1) return null;
  const roll = (x - 2700) / 30; // 바퀴 회전(rad)
  const a1 = -32 + Math.sin(f * 0.05) * 8;
  const a2 = 58 + Math.sin(f * 0.07 + 1) * 10;
  const baseY = FLOOR - 40;
  const j1 = { x: x - 40, y: baseY - 90 };
  const j2 = { x: j1.x + Math.sin((a1 * Math.PI) / 180) * 170, y: j1.y - Math.cos((a1 * Math.PI) / 180) * 170 };
  const j3 = { x: j2.x + Math.sin(((a1 + a2) * Math.PI) / 180) * 140, y: j2.y - Math.cos(((a1 + a2) * Math.PI) / 180) * 140 };
  const tagS = pop(f, T.b5 + 38);
  const swing = Math.sin(f * 0.12) * 7 + Math.sin(f * 0.05) * 3;
  return (
    <>
      <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {[j1, j2].map((j, i) => {
          const k = i === 0 ? j2 : j3;
          return <line key={i} x1={j.x} y1={j.y} x2={k.x} y2={k.y} stroke={P.b700} strokeWidth={34} strokeLinecap="round" />;
        })}
        <path d={`M${j3.x - 26},${j3.y + 10} l0,34 M${j3.x + 26},${j3.y + 10} l0,34`} stroke={P.b800} strokeWidth={14} strokeLinecap="round" />
        {[j1, j2, j3].map((j, i) => (
          <g key={i}>
            <circle cx={j.x} cy={j.y} r={24} fill={P.white} />
            <circle cx={j.x} cy={j.y} r={13} fill="none" stroke={P.b300} strokeWidth={5} />
          </g>
        ))}
      </svg>
      <Prism x={x} y={baseY} w={260} h={92} d={70} tone={TONES.ink}>
        <rect x={20} y={22} width={110} height={16} rx={8} fill={P.b700} />
        <circle cx={210} cy={46} r={12} fill={Math.floor(f / 10) % 2 ? P.b300 : P.b600} />
      </Prism>
      {[-80, 80].map((dx) => (
        <svg key={dx} width={1} height={1} style={{ position: "absolute", left: x + dx, top: FLOOR - 26, overflow: "visible" }}>
          <circle r={26} fill={P.b900} />
          <line x1={0} y1={0} x2={Math.cos(roll) * 18} y2={Math.sin(roll) * 18} stroke={P.b300} strokeWidth={6} strokeLinecap="round" />
          <circle r={6} fill={P.b300} />
        </svg>
      ))}
      {/* 가격표: 팔 끝에 매달려 흔들림 */}
      {tagS > 0.01 ? (
        <div style={{ position: "absolute", left: j3.x, top: j3.y + 40, transformOrigin: "0 0", transform: `rotate(${swing}deg)` }}>
          <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
            <line x1={0} y1={0} x2={0} y2={60 * tagS} stroke={P.b900} strokeWidth={4} />
          </svg>
          <Chip x={0} y={110} text="$60" sub="다음 달 장비값" scale={tagS} />
        </div>
      ) : null}
    </>
  );
};

const Safe: React.FC<{ f: number; x: number }> = ({ f, x }) => {
  const s = pop(f, T.b7 + 4, 30, 10, 160);
  if (s <= 0.01) return null;
  const lockS = pop(f, T.b7 + 40);
  const dial = (f - T.b7) * (between(f, T.b7 + 34, T.b7 + 52) ? 22 : 1.2);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${x}px ${FLOOR}px`, transform: `scale(${0.4 + 0.6 * s}, ${s})` }}>
      <Prism x={x} y={FLOOR} w={240} h={250} d={90} tone={TONES.mid}>
        <rect x={70} y={-6} width={100} height={12} rx={6} fill={P.b900} />
        <rect x={18} y={36} width={204} height={196} rx={14} fill={P.b700} />
        <rect x={68} y={14} width={104} height={34} rx={8} fill={P.white} />
        <Label x={120} y={32} text="USD" size={26} color={P.b700} weight={900} />
        <g transform={`translate(120 140) rotate(${dial})`}>
          <circle r={50} fill={P.b200} />
          <circle r={36} fill={P.b500} />
          {Array.from({ length: 12 }).map((_, i) => (
            <rect key={i} x={-2} y={-48} width={4} height={10} fill={P.b800} transform={`rotate(${i * 30})`} />
          ))}
          <rect x={-5} y={-34} width={10} height={24} rx={4} fill={P.white} />
        </g>
        <rect x={196} y={110} width={14} height={60} rx={7} fill={P.b300} />
      </Prism>
      {lockS > 0.01 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: x + 150, top: FLOOR - 300 + bob(f, 20, 4, 50), overflow: "visible" }}>
          <g transform={`scale(${lockS})`}>
            <path d="M-20,-6 v-16 a20,20 0 0 1 40,0 v16" fill="none" stroke={P.b900} strokeWidth={9} />
            <rect x={-30} y={-8} width={60} height={50} rx={10} fill={P.b900} />
            <circle cx={0} cy={14} r={7} fill={P.b300} />
          </g>
        </svg>
      ) : null}
    </div>
  );
};

const Station1: React.FC<{ f: number }> = ({ f }) => {
  // 칩 판매 → 100달러 도착
  const chipFly = fly(f, T.b4 + 56, 26, [1980, FLOOR - 320], [2560, 620], 220);
  const billBack = fly(f, T.b4 + 80, 24, [2560, 620], [HERO1, 950], 140);
  const billHere = f >= T.b4 + 80 && f < T.b6 + 8;
  const split = ramp(f, T.b6 + 8, 18, easeOut);
  const sixtyIn = fly(f, T.b7 + 18, 18, [1820, 1150], [2010, FLOOR - 340], 120);
  const sixtyGone = f >= T.b7 + 36;

  // 생각 풍선: $ → ₩ → $
  const thinkT = f - (T.b6 + 18);
  const thinkOut = ramp(f, T.b6 + 82, 10);
  const think = (
    <g>
      {[
        { x: -120, sym: "$", tone: "usd" as const, at: 6 },
        { x: 0, sym: "₩", tone: "won" as const, at: 18 },
        { x: 120, sym: "$", tone: "usd" as const, at: 30 },
      ].map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${-6 + Math.sin((f + i * 9) * 0.15) * 4}) scale(${pop(f, T.b6 + 18 + c.at)})`}>
          <CoinG r={34} sym={c.sym} tone={c.tone} />
        </g>
      ))}
      {[0, 1].map((i) => {
        const k = ramp(f, T.b6 + 30 + i * 12, 10);
        return (
          <path
            key={i}
            d={`M${-78 + i * 120},${-6} l${36 * k},0`}
            stroke={P.b600}
            strokeWidth={8}
            strokeLinecap="round"
            markerEnd={k > 0.9 ? "url(#arrowB)" : undefined}
          />
        );
      })}
      <text x={0} y={64} textAnchor="middle" fontFamily={FONT_FAMILY} fontWeight={800} fontSize={26} fill={P.b400}>
        오늘 → 다음 달
      </text>
      {/* 고개 저을 때 크게 X */}
      {f > T.b6 + 66 ? (
        <g transform={`scale(${pop(f, T.b6 + 66)})`} opacity={0.9}>
          <path d="M-150,-70 L150,70 M150,-70 L-150,70" stroke={P.b600} strokeWidth={16} strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );

  const lifts1 = (fr: number) => {
    const a = hop(fr, T.b4 + 48, 30, 12);
    const b = hop(fr, T.b4 + 104, 70, 18);
    const c = hop(fr, T.b7 + 40, 50, 16);
    return { lift: a.lift + b.lift + c.lift, squash: a.squash + b.squash + c.squash };
  };
  const l1 = lifts1(f);
  const motion1 = (fr: number) => ({ x: fr < T.b4 + 46 ? lerp(780, HERO1, ramp(fr, T.b4 + 2, 44, Easing.bezier(0.45, 0, 0.55, 1))) : HERO1, y: FLOOR - lifts1(fr).lift });
  const heroLook =
    f < T.b4 + 56
      ? { x: 1, y: 0.1 }
      : f < T.b4 + 80
        ? { x: 1, y: -1 }
        : f < T.b4 + 104
          ? { x: 0.3, y: -1 }
          : between(f, T.b5, T.b6)
            ? { x: 1, y: -0.4 }
            : between(f, T.b6, T.b6 + 66)
              ? { x: 0.6, y: -1 }
              : between(f, T.b7 + 10, T.b7 + 40)
                ? { x: 1, y: -0.6 }
                : undefined;

  return (
    <>
      <Factory f={f} x={1980} />
      <Equipment f={f} />
      <Safe f={f} x={2010} />

      {chipFly.t > 0 && chipFly.t < 1 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: chipFly.x, top: chipFly.y, overflow: "visible" }}>
          <g transform={`rotate(${chipFly.t * 360}) scale(${pop(f, T.b4 + 56)})`}>
            <ChipG s={64} />
          </g>
        </svg>
      ) : null}
      {billBack.t > 0 && billBack.t < 1 ? <Bill x={billBack.x} y={billBack.y} amount="100" rot={(1 - billBack.t) * 540} scale={0.6 + 0.4 * billBack.t} /> : null}
      {billHere && billBack.t >= 1 ? (
        <Bill x={HERO1} y={950 + bob(f, 30, 6, 60)} amount="100" rot={sway(f, 31, 4, 70)} scale={1 - split} />
      ) : null}
      {/* 쪼개진 60달러, 40달러 */}
      {split > 0 && !sixtyGone ? (
        <Bill
          x={sixtyIn.t > 0 ? sixtyIn.x : lerp(HERO1, 1820, split)}
          y={sixtyIn.t > 0 ? sixtyIn.y : lerp(950, 1150, split) + bob(f, 32, 5, 60)}
          amount="60"
          w={230}
          h={110}
          rot={sway(f, 33, 5, 66) + sixtyIn.t * 200}
          scale={sixtyIn.t > 0 ? 1 - sixtyIn.t * 0.8 : split}
          tone="mid"
        />
      ) : null}
      {split > 0 ? (
        <Bill x={lerp(HERO1, 1430, split)} y={lerp(950, 1150, split) + bob(f, 34, 5, 58)} amount="40" w={190} h={92} rot={sway(f, 35, 6, 62) - 8} scale={split} />
      ) : null}

      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <marker id="arrowB" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill={P.b600} />
          </marker>
        </defs>
      </svg>

      {f >= T.b4 + 46 ? (
      <Mascot
        x={HERO1}
        y={FLOOR}
        h={300}
        seed={1}
        motion={motion1}
        look={heroLook}
        lift={l1.lift}
        squash={l1.squash}
        armUp={Math.max(fadeWin(f, T.b4 + 44, T.b4 + 60, 4), fadeWin(f, T.b4 + 96, T.b6 + 8, 6) * 0.7)}
        happy={Math.max(fadeWin(f, T.b4 + 102, T.b5 + 4, 3), fadeWin(f, T.b7 + 40, T.b8 + 6, 3))}
        tilt={fadeWin(f, T.b6 + 18, T.b6 + 62, 10) * 9}
        shake={fadeWin(f, T.b6 + 64, T.b6 + 88, 4)}
        nod={Math.max(fadeWin(f, T.b5 + 44, T.b5 + 68, 6), fadeWin(f, T.b7 + 46, T.b7 + 66, 6))}
        emote={f < T.b5 ? "spark" : f < T.b7 ? "?" : "heart"}
        emoteT={f < T.b5 ? f - (T.b4 + 104) : f < T.b7 ? -1 : f - (T.b7 + 42)}
        think={think}
        thinkT={thinkT}
        thinkOut={thinkOut}
      />
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 2 — 외국인(하늘색)들이 주식을 팔고, 원화를 달러로 바꿔 간다
// ─────────────────────────────────────────────────────────────
const FOREIGN = [3010, 3140, 3270];
const FOREIGN_TO = [3150, 3270, 3390];
const DISP = 3640;
const Building: React.FC<{ f: number; x: number }> = ({ f, x }) => {
  const drop = (i: number) => ramp(f, T.b9 + 22 + i * 12, 10, easeOut);
  const level = 1 - (drop(0) + drop(1) + drop(2)) / 3;
  const pts = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const base = 60 + Math.sin(i * 1.7) * 14 + i * -4;
    const fall = i >= 4 ? (1 - level) * (i - 3) * 26 : 0;
    return `${30 + i * 36},${base + fall + Math.sin(f * 0.2 + i) * 2}`;
  });
  return (
    <Prism x={x} y={FLOOR} w={320} h={560} d={90} tone={TONES.light}>
      {Array.from({ length: 11 }).map((_, r) => (
        <g key={r}>
          {[0, 1, 2].map((c) => (
            <rect
              key={c}
              x={28 + c * 92}
              y={176 + r * 30}
              width={80}
              height={14}
              rx={3}
              fill={(r * 3 + c + Math.floor(f / 18)) % 9 === 0 ? P.b100 : P.b300}
              opacity={0.85}
            />
          ))}
        </g>
      ))}
      <rect x={20} y={20} width={280} height={140} rx={12} fill={P.b900} />
      <polyline points={pts.join(" ")} transform="translate(22 12)" fill="none" stroke={P.b300} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
      <Label x={160} y={46} text="한국 주식" size={28} color={P.b200} weight={900} />
      {level < 0.95 ? <Label x={262} y={132} text="▼" size={34} color={P.b400} weight={900} /> : null}
      <rect x={120} y={480} width={80} height={80} rx={8} fill={P.b800} />
    </Prism>
  );
};

const Dispenser: React.FC<{ f: number; x: number }> = ({ f, x }) => {
  const busy = between(f, T.b10 + 48, T.b10 + 100);
  return (
    <>
      <Prism x={x} y={FLOOR} w={300} h={400} d={100} tone={TONES.mid}>
        <rect x={40} y={-20} width={220} height={24} rx={8} fill={P.b900} />
        <rect x={24} y={30} width={252} height={86} rx={12} fill={P.white} />
        <Label x={150} y={60} text="₩  →  $" size={40} color={P.b700} weight={900} />
        <Label x={150} y={98} text="환전" size={24} color={P.b400} weight={800} />
        <rect x={30} y={150} width={240} height={210} rx={14} fill={P.b800} />
        {[90, 210].map((sx, i) => (
          <g key={i}>
            <rect x={sx - 22} y={150} width={44} height={40} rx={6} fill={P.white} />
            <circle cx={sx} cy={140} r={7} fill={busy && Math.floor(f / 4 + i) % 2 ? P.b200 : P.b500} />
            {/* 컵 */}
            <path d={`M${sx - 36},${282} L${sx + 36},${282} L${sx + 28},${350} L${sx - 28},${350} Z`} fill={P.white} />
            <rect x={sx - 38} y={276} width={76} height={10} rx={4} fill={P.b100} />
            <Label x={sx} y={318} text="$" size={30} color={P.b300} weight={900} />
          </g>
        ))}
      </Prism>
      {/* 떨어지는 달러 물방울 */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const st = T.b10 + 56 + i * 7;
        const t = (f - st) / 14;
        if (t < 0 || t > 1) return null;
        const sx = x - 150 + (i % 2 ? 210 : 90);
        return (
          <svg key={i} width={1} height={1} style={{ position: "absolute", left: sx, top: FLOOR - 400 + 190 + t * t * 80, overflow: "visible" }}>
            <DropG s={0.8} />
          </svg>
        );
      })}
    </>
  );
};

const Station2: React.FC<{ f: number }> = ({ f }) => {
  const walkT = ramp(f, T.b10 + 4, 40, Easing.bezier(0.45, 0, 0.55, 1));
  const walking = between(f, T.b10 + 4, T.b10 + 44);
  return (
    <>
      <Building f={f} x={2760} />
      <Dispenser f={f} x={DISP} />
      {FOREIGN.map((x0, i) => {
        const x = lerp(x0, FOREIGN_TO[i], walkT);
        const seed = 4 + i * 3;
        const tossAt = T.b9 + 16 + i * 12;
        const crate = fly(f, tossAt, 16, [x, FLOOR - 250], [2790, FLOOR - 470], 150);
        const coinAt = T.b9 + 46 + i * 8;
        const coinIn = fly(f, T.b10 + 46 + i * 9, 14, [x, FLOOR - 250], [DISP - 20, FLOOR - 430], 140);
        const dropAt = T.b10 + 70 + i * 8;
        const carryingCrate = f < tossAt;
        const holdingCoin = f >= coinAt && f < T.b10 + 46 + i * 9;
        const holdingDrop = f >= dropAt;
        const liftsF = (fr: number) => {
          const a = hop(fr, dropAt, 46, 14);
          const b = hop(fr, coinAt - 2, 30, 12);
          const c = hop(fr, T.b11 + 10 + i * 6, 40, 14);
          return { lift: a.lift + b.lift + c.lift, squash: a.squash + b.squash + c.squash };
        };
        const lf = liftsF(f);
        const hp = lf;
        const motionF = (fr: number) => ({
          x: lerp(x0, FOREIGN_TO[i], ramp(fr, T.b10 + 4, 40, Easing.bezier(0.45, 0, 0.55, 1))),
          y: FLOOR - liftsF(fr).lift,
        });
        return (
          <React.Fragment key={i}>
            <Mascot
              x={x}
              y={FLOOR}
              h={200}
              seed={seed}
              color="sky"
              motion={motionF}
              walk={walking ? 1 : 0}
              armUp={carryingCrate || holdingCoin || holdingDrop ? 1 : 0}
              armLUp={carryingCrate ? 1 : 0}
              lift={lf.lift}
              squash={lf.squash}
              look={carryingCrate ? { x: -0.6, y: -0.8 } : walking ? { x: 1, y: 0 } : holdingDrop ? { x: 0.2, y: -1 } : undefined}
              happy={holdingDrop && f > dropAt + 6 ? 1 : 0}
              wide={fadeWin(f, coinAt - 4, coinAt + 16, 4)}
              emote={i === 1 && f < T.b9 ? "?" : holdingDrop ? "note" : undefined}
              emoteT={i === 1 && f < T.b9 ? f - (T.b8 + 22) : f - (dropAt + 4 + i * 4)}
            />
            {/* 머리 위 상자(주식) */}
            {carryingCrate || crate.t < 1 ? (
              <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${crate.t > 0 ? crate.x - x : 0}px, ${crate.t > 0 ? crate.y - (FLOOR - 250) : bob(f, seed, 3, 30)}px)` }}>
                <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${x}px ${FLOOR - 250}px`, transform: `scale(${1 - crate.t * 0.7}) rotate(${crate.t * 200 + sway(f, seed, 3, 40)}deg)` }}>
                  <Prism x={x} y={FLOOR - 205} w={120} h={92} d={40} tone={TONES.pale}>
                    <CrateFace w={120} h={92} />
                    <Label x={60} y={46} text="주식" size={28} color={P.b800} weight={900} />
                  </Prism>
                </div>
              </div>
            ) : null}
            {/* 원화 동전 → 기계로 */}
            {holdingCoin || (coinIn.t > 0 && coinIn.t < 1) ? (
              <svg width={1} height={1} style={{ position: "absolute", left: coinIn.t > 0 ? coinIn.x : x + 10, top: coinIn.t > 0 ? coinIn.y : FLOOR - 250 + bob(f, seed, 4, 28), overflow: "visible" }}>
                <g transform={`scale(${pop(f, coinAt) * (1 - coinIn.t * 0.5)}) rotate(${coinIn.t * 300})`}>
                  <CoinG r={36} sym="₩" />
                </g>
              </svg>
            ) : null}
            {/* 받은 달러 물방울 */}
            {holdingDrop ? (
              <svg width={1} height={1} style={{ position: "absolute", left: x + 14, top: FLOOR - 255 - hp.lift + bob(f, seed + 1, 4, 34), overflow: "visible" }}>
                <g transform={`scale(${pop(f, dropAt) * 1.3})`}>
                  <DropG />
                </g>
              </svg>
            ) : null}
          </React.Fragment>
        );
      })}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 3 — 저울(공급 vs 수요)과 환율 눈금
// ─────────────────────────────────────────────────────────────
const BAL = { x: X.s3 - 60, y: FLOOR - 430, arm: 210 };
const Station3: React.FC<{ f: number }> = ({ f }) => {
  const billAt = [T.b12 + 34, T.b12 + 46];
  const charAt = [T.b12 + 58, T.b12 + 72, T.b12 + 86];
  const landed = (at: number) => clamp((f - at) / 6);
  const target = -5 * (landed(billAt[0]) + landed(billAt[1])) / 2 + 6 * (landed(charAt[0]) + landed(charAt[1]) + landed(charAt[2]));
  // 저울은 목표 각도로 출렁이며 다가간다
  const ang = target + Math.sin(f * 0.18) * 1.2 * Math.exp(-(((f - charAt[2]) / 30) ** 2)) + sway(f, 40, 0.8, 70);
  const rad = (ang * Math.PI) / 180;
  const endL = { x: BAL.x - Math.cos(rad) * BAL.arm, y: BAL.y - Math.sin(rad) * BAL.arm };
  const endR = { x: BAL.x + Math.cos(rad) * BAL.arm, y: BAL.y + Math.sin(rad) * BAL.arm };
  const panDrop = 120;
  const balS = pop(f, T.b12 + 8, 30, 12, 150);

  // 환율 눈금
  const gx = X.s3 + 320;
  const gS = pop(f, T.b13 + 6, 30, 12, 140);
  const gT = ramp(f, T.b13 + 22, 48, Easing.bezier(0.3, 0, 0.2, 1));
  const val = lerp(DATA.krwFrom, DATA.krwTo, gT);
  const fill = 0.3 + 0.55 * gT;
  const upS = pop(f, T.b13 + 72, 30, 9, 220);

  const heroHop = hop(f, T.b13 + 72, 40, 14);
  const heroX3 = X.s3 - 425;
  const motion3 = (fr: number) => ({ x: heroX3, y: FLOOR - hop(fr, T.b13 + 72, 40, 14).lift });
  return (
    <>
      {balS > 0.01 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${BAL.x}px ${FLOOR}px`, transform: `scale(${balS})` }}>
          <Prism x={BAL.x} y={FLOOR} w={200} h={50} d={60} tone={TONES.ink} />
          <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <rect x={BAL.x - 14} y={BAL.y} width={28} height={FLOOR - 50 - BAL.y} fill={P.b800} />
            {[endL, endR].map((e, i) => (
              <g key={i}>
                <line x1={e.x} y1={e.y} x2={e.x - 70} y2={e.y + panDrop} stroke={P.b700} strokeWidth={4} />
                <line x1={e.x} y1={e.y} x2={e.x + 70} y2={e.y + panDrop} stroke={P.b700} strokeWidth={4} />
                <path d={`M${e.x - 96},${e.y + panDrop} L${e.x + 96},${e.y + panDrop} Q${e.x},${e.y + panDrop + 56} ${e.x - 96},${e.y + panDrop} Z`} fill={i === 0 ? P.b300 : P.b500} />
              </g>
            ))}
            <line x1={endL.x} y1={endL.y} x2={endR.x} y2={endR.y} stroke={P.b900} strokeWidth={22} strokeLinecap="round" />
            <circle cx={BAL.x} cy={BAL.y} r={22} fill={P.white} />
            <circle cx={BAL.x} cy={BAL.y} r={11} fill="none" stroke={P.b300} strokeWidth={5} />
          </svg>
          {/* 접시 이름표 */}
          <div style={{ position: "absolute", left: endL.x - 120, top: endL.y + panDrop + 34, width: 240, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 26, color: P.ink }}>
            시장에 나온 달러
          </div>
          <div style={{ position: "absolute", left: endR.x - 120, top: endR.y + panDrop + 34, width: 240, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 26, color: P.ink }}>
            사려는 수요
          </div>
        </div>
      ) : null}
      {/* 공급 접시: 달러 두 장 */}
      {billAt.map((at, i) => {
        const t = f - at;
        if (t < -14) return null;
        const y = t < 0 ? -t * t * 2.2 : -Math.abs(Math.sin(t * 0.5)) * 8 * Math.exp(-t / 5);
        return <Bill key={i} x={endL.x + (i ? 14 : -12)} y={endL.y + panDrop - 30 - i * 20 + y + bob(f, 70 + i, 2, 50)} amount="100" w={150} h={72} rot={(i ? 6 : -5) + sway(f, 72 + i, 2, 60)} />;
      })}
      {/* 수요 접시: 하늘색 인물들이 뛰어오른다 */}
      {charAt.map((at, i) => {
        const from: [number, number] = [X.s3 + 600 + i * 70, FLOOR];
        const panOff = -55 + i * 55;
        const to: [number, number] = [endR.x + panOff, endR.y + panDrop - 4];
        const j = fly(f, at - 18, 18, from, to, 160);
        const onPan = f >= at;
        const px = onPan ? to[0] : j.x;
        const py = onPan ? to[1] : j.y;
        // 저울 각도는 장면 안에서만 알 수 있으므로, 이동 반응은 점프 궤적 기준으로 근사
        const motionJ = (fr: number) => {
          const jj = fly(fr, at - 18, 18, from, [BAL.x + BAL.arm + panOff, BAL.y + panDrop - 4], 160);
          return fr >= at ? { x: BAL.x + BAL.arm + panOff, y: BAL.y + panDrop - 4 } : { x: jj.x, y: jj.y };
        };
        const sq = onPan && f - at < 10 ? Math.sin(((f - at) / 10) * Math.PI) * 0.6 : 0;
        return (
          <React.Fragment key={i}>
            {f >= at - 18 ? (
              <Mascot
                x={px}
                y={py}
                h={110}
                seed={10 + i}
                color="sky"
                motion={motionJ}
                shadow={false}
                squash={sq}
                armUp={1}
                happy={f > T.b13 + 40 ? 1 : 0}
                look={{ x: -0.5, y: -0.4 }}
                emote={f > T.b13 + 40 ? "note" : undefined}
                emoteT={f - (T.b13 + 44 + i * 6)}
              />
            ) : null}
            {f >= at - 18 ? (
              <svg width={1} height={1} style={{ position: "absolute", left: px + 6, top: py - 140 + bob(f, 12 + i, 3, 30), overflow: "visible" }}>
                <g transform="scale(0.62)">
                  <CoinG r={32} sym="₩" />
                </g>
              </svg>
            ) : null}
          </React.Fragment>
        );
      })}

      {/* 원/달러 눈금 */}
      {gS > 0.01 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${gx}px ${FLOOR}px`, transform: `scale(${gS})` }}>
          <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <rect x={gx - 56} y={FLOOR - 480} width={112} height={470} rx={30} fill={P.b100} stroke={P.ink} strokeWidth={8} />
            <rect
              x={gx - 40}
              y={FLOOR - 26 - 440 * fill + Math.sin(f * 0.3) * 2}
              width={80}
              height={440 * fill - Math.sin(f * 0.3) * 2}
              rx={18}
              fill={P.b600}
            />
            {Array.from({ length: 8 }).map((_, i) => (
              <rect key={i} x={gx + 22} y={FLOOR - 70 - i * 52} width={20} height={5} rx={2} fill={P.ink} opacity={0.5} />
            ))}
          </svg>
          <div
            style={{
              position: "absolute",
              left: gx - 150,
              top: FLOOR - 640 + bob(f, 43, 3, 70),
              width: 280,
              textAlign: "center",
              fontFamily: FONT_FAMILY,
              color: P.ink,
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 26 }}>원/달러 환율</div>
            <div style={{ fontWeight: 900, fontSize: 50, letterSpacing: "-0.04em" }}>{won(val, 1)}원</div>
            <div
              style={{
                display: "inline-block",
                marginTop: 4,
                transform: `rotate(${-4 + sway(f, 42, 3, 40)}deg) scale(${upS})`,
                background: P.b600,
                color: P.white,
                fontWeight: 900,
                fontSize: 32,
                padding: "6px 16px 8px",
                borderRadius: 40,
                whiteSpace: "nowrap",
              }}
            >
              ▲ 46.6원
            </div>
          </div>
        </div>
      ) : null}

      <Mascot
        x={heroX3}
        y={FLOOR}
        h={220}
        seed={1}
        motion={motion3}
        look={f < T.b13 ? { x: 0.8, y: -1 } : { x: 1, y: -0.7 }}
        lift={heroHop.lift}
        squash={heroHop.squash}
        wide={fadeWin(f, T.b13 + 70, T.b14 + 4, 4)}
        shake={fadeWin(f, T.b13 + 78, T.b14, 4) * 0.5}
        emote={f < T.b13 + 70 ? "sweat" : "!!"}
        emoteT={f < T.b13 + 70 ? f - (T.b12 + 70) : f - (T.b13 + 72)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 4 — 남은 40달러: 환전? 보관? / 댓글 / 팔로우
// ─────────────────────────────────────────────────────────────
const Station4: React.FC<{ f: number }> = ({ f }) => {
  const x = X.s4;
  // 하늘에서 톡 떨어져 착지
  const fallLift = (fr: number) => (fr < T.b14 + 34 ? Math.min(900, (T.b14 + 34 - fr) ** 2 * 0.9) : 0);
  const landSq = between(f, T.b14 + 34, T.b14 + 44) ? Math.sin(((f - T.b14 - 34) / 10) * Math.PI) * 0.7 : 0;
  const billS = pop(f, T.b14 + 30);
  const pL = pop(f, T.b14 + 44) * (1 + 0.12 * Math.exp(-(((f - (T.b15 + 22)) / 5) ** 2)));
  const pR = pop(f, T.b14 + 54) * (1 + 0.12 * Math.exp(-(((f - (T.b15 + 44)) / 5) ** 2)));
  const lookPh = f - (T.b14 + 56);
  const look =
    f < T.b14 + 56
      ? { x: 0, y: -1 }
      : f < T.b15
        ? { x: Math.sin(lookPh * 0.14) > 0 ? -1 : 1, y: 0.2 }
        : f < T.b16
          ? { x: 0, y: -1 }
          : { x: 0, y: 0.1 };

  // 댓글 카드
  const cS = pop(f, T.b15 + 4) * (1 - ramp(f, T.b16, 10));
  const typed = "환전 또는 보관";
  const nType = Math.floor(clamp((f - (T.b15 + 14)) / 40) * typed.length);
  // 팔로우 버튼
  const fS = pop(f, T.b16 + 8);
  const tapAt = T.b16 + 36;
  const tapped = f >= tapAt;
  const ripple = clamp((f - tapAt) / 16);
  const happyHop = hop(f, tapAt + 4, 70, 18);
  const motion4 = (fr: number) => ({ x, y: FLOOR - fallLift(fr) - hop(fr, tapAt + 4, 70, 18).lift });

  return (
    <>
      {billS > 0.01 ? <Bill x={x - 130} y={880 + bob(f, 50, 7, 60)} amount="40" w={240} h={114} scale={billS} rot={-6 + sway(f, 51, 5, 66)} /> : null}
      <Pill x={x - 260} y={1150 + bob(f, 52, 5, 54)} text="환전" w={220} h={96} bg={P.white} fg={P.b700} border={P.b600} scale={pL} rot={-4 + sway(f, 53, 2, 50)} />
      <Pill x={x + 260} y={1150 + bob(f, 54, 5, 58)} text="보관" w={220} h={96} bg={P.b600} fg={P.white} scale={pR} rot={4 + sway(f, 55, 2, 50)} />

      {cS > 0.01 ? (
        <div
          style={{
            position: "absolute",
            left: x,
            top: 720 + bob(f, 56, 4, 60),
            transform: `translate(-50%,-50%) scale(${cS})`,
            display: "flex",
            alignItems: "center",
            gap: 18,
            background: P.white,
            borderRadius: 28,
            padding: "18px 30px 18px 20px",
            boxShadow: `0 8px 0 ${P.b900}22`,
            fontFamily: FONT_FAMILY,
            whiteSpace: "nowrap",
          }}
        >
          <svg width={62} height={62}>
            <path d="M31,8 C47,8 56,17 56,29 C56,41 47,50 31,50 C27,50 23,49 20,48 L10,55 L13,44 C8,40 6,35 6,29 C6,17 15,8 31,8 Z" fill={P.b600} />
            {[20, 31, 42].map((cx, i) => (
              <circle key={i} cx={cx} cy={29} r={4} fill={P.white} opacity={0.5 + 0.5 * Math.sin(f * 0.3 + i)} />
            ))}
          </svg>
          <span style={{ fontWeight: 900, fontSize: 46, color: P.ink, letterSpacing: "-0.03em", minWidth: 330 }}>
            {typed.slice(0, nType)}
            <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0, color: P.b600 }}>|</span>
          </span>
        </div>
      ) : null}

      {fS > 0.01 ? (
        <div style={{ position: "absolute", left: x, top: 720 + bob(f, 57, 4, 60), transform: `translate(-50%,-50%) scale(${fS * (tapped && f - tapAt < 6 ? 0.92 : 1)})` }}>
          <div
            style={{
              background: tapped ? P.white : P.b600,
              color: tapped ? P.b700 : P.white,
              border: `5px solid ${P.b600}`,
              borderRadius: 60,
              padding: "16px 48px 18px",
              fontFamily: FONT_FAMILY,
              fontWeight: 900,
              fontSize: 54,
              letterSpacing: "-0.03em",
              whiteSpace: "nowrap",
            }}
          >
            {tapped ? "팔로잉 ✓" : "+ 팔로우"}
          </div>
          {f >= tapAt && ripple < 1 ? (
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 200,
                height: 200,
                marginLeft: -100,
                marginTop: -100,
                borderRadius: "50%",
                border: `6px solid ${P.b400}`,
                transform: `scale(${0.3 + ripple * 1.6})`,
                opacity: 1 - ripple,
              }}
            />
          ) : null}
          {/* 누르는 손가락 대신 동그란 커서 */}
          {between(f, tapAt - 16, tapAt + 14) ? (
            <div
              style={{
                position: "absolute",
                left: "62%",
                top: lerp(160, 40, ramp(f, tapAt - 16, 14, easeOut)),
                width: 54,
                height: 54,
                borderRadius: "50%",
                background: P.ink,
                opacity: 0.85 * fadeWin(f, tapAt - 16, tapAt + 14, 4),
              }}
            />
          ) : null}
        </div>
      ) : null}

      <Mascot
        x={x}
        y={FLOOR}
        h={330}
        seed={1}
        look={look}
        motion={motion4}
        lift={fallLift(f) + happyHop.lift}
        squash={landSq + happyHop.squash}
        tilt={between(f, T.b14 + 56, T.b15) ? Math.sin(lookPh * 0.14) * 6 : 0}
        wave={f >= T.b16 + 14 ? 1 : 0}
        happy={f >= tapAt + 2 ? 1 : 0}
        nod={fadeWin(f, T.b15 + 16, T.b15 + 60, 6)}
        armLUp={fadeWin(f, T.b14 + 30, T.b15, 6) * 0.6}
        emote={f < T.b15 ? "?" : f >= tapAt ? "heart" : undefined}
        emoteT={f < T.b15 ? f - (T.b14 + 60) : f - (tapAt + 4)}
      />
    </>
  );
};

// 화면 고정 안내(확대 축소 때 두 진영 표시, 출처)
const ScreenNotes: React.FC<{ f: number }> = ({ f }) => {
  const a = pop(f, T.b11 + 16) * (1 - ramp(f, T.b12 + 2, 8));
  const b = pop(f, T.b11 + 24) * (1 - ramp(f, T.b12 + 2, 8));
  const src1 = fadeWin(f, 12, T.b3 + 60, 10);
  const src2 = fadeWin(f, T.b13 + 20, T.b14 - 4, 10);
  const note = (o: number, text: string) => (
    <div
      style={{
        position: "absolute",
        left: 60,
        top: FLOOR + 40,
        fontFamily: FONT_FAMILY,
        fontWeight: 500,
        fontSize: 22,
        color: P.b300,
        opacity: o * 0.9,
      }}
    >
      {text}
    </div>
  );
  return (
    <>
      {a > 0.01 ? <Chip x={250} y={1010 + bob(f, 60, 4, 50)} text="달러 공급 ↓" sub="수출 기업이 쥐고 있음" scale={a} rot={-3} /> : null}
      {b > 0.01 ? <Chip x={800} y={1010 + bob(f, 61, 4, 54)} text="달러 수요 ↑" sub="외국인 주식 매도 후 환전" scale={b} rot={3} dark={false} /> : null}
      {note(src1, "자료: 한국은행 2026년 6월 국제수지(잠정) · 서울외환시장 종가(5/29, 6/30)")}
      {note(src2, "원/달러 주간 종가 5월 29일 1,502.8원 → 6월 30일 1,549.4원")}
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
  const bgVol = vo ? 0.07 : 0.16;
  return (
    <>
      {bgm ? <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 10, FX_DURATION - 40, FX_DURATION - 2], [0, bgVol, bgVol, 0], cl)} /> : null}
      {vo ? <Audio src={staticFile(vo)} /> : null}
      {/* 흑자 탑 */}
      <Sfx at={2} src="sfx/riser.wav" v={0.25} />
      {[4, 16, 28, 40, 52, 61].map((t) => (
        <Sfx key={t} at={t} src="trust/tok.wav" v={0.45} />
      ))}
      <Sfx at={60} src="sfx/pop.wav" v={0.5} />
      <Sfx at={66} src="premium/glass.wav" v={0.4} />
      {/* 100달러, 가격 상승 */}
      <Sfx at={T.b2 + 6} src="sfx/swipe.wav" v={0.4} />
      <Sfx at={T.b2 + 40} src="sfx/tick.wav" v={0.35} />
      <Sfx at={T.b2 + 58} src="sfx/ding.wav" v={0.5} />
      <Sfx at={T.b2 + 60} src="sfx/pop.wav" v={0.45} />
      {/* 상자 쿵 */}
      <Sfx at={T.b3 + 2} src="sfx/whoosh-low.wav" v={0.35} />
      <Sfx at={T.b3 + 26} src="trust/thud.wav" v={0.8} />
      {/* 이동 */}
      <Sfx at={T.b4} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.b4 + 48} src="sfx/click.wav" v={0.5} />
      <Sfx at={T.b4 + 56} src="sfx/pop.wav" v={0.45} />
      <Sfx at={T.b4 + 60} src="sfx/whoosh.wav" v={0.3} />
      <Sfx at={T.b4 + 100} src="sfx/sparkle.wav" v={0.4} />
      {/* 장비 */}
      <Sfx at={T.b5 + 14} src="sfx/whoosh-low.wav" v={0.35} />
      <Sfx at={T.b5 + 38} src="sfx/pop.wav" v={0.4} />
      {/* 생각 */}
      <Sfx at={T.b6 + 8} src="sfx/swipe.wav" v={0.35} />
      <Sfx at={T.b6 + 18} src="premium/air.wav" v={0.45} />
      {[24, 36, 48].map((t) => (
        <Sfx key={t} at={T.b6 + t} src="trust/tick.wav" v={0.4} />
      ))}
      <Sfx at={T.b6 + 66} src="sfx/glitch.wav" v={0.18} />
      {/* 금고 */}
      <Sfx at={T.b7 + 4} src="sfx/whoosh-low.wav" v={0.3} />
      <Sfx at={T.b7 + 30} src="sfx/swipe.wav" v={0.35} />
      <Sfx at={T.b7 + 36} src="trust/keys.wav" v={0.45} />
      <Sfx at={T.b7 + 40} src="premium/switch.wav" v={0.55} />
      {/* 반대편으로 휙 */}
      <Sfx at={T.b8 - 2} src="premium/swoosh.wav" v={0.6} />
      <Sfx at={T.b8 + 22} src="sfx/pop.wav" v={0.35} />
      {/* 주식 매도 */}
      {[0, 1, 2].map((i) => (
        <Sfx key={`c${i}`} at={T.b9 + 30 + i * 12} src="trust/thud.wav" v={0.35} />
      ))}
      <Sfx at={T.b9 + 34} src="sfx/bass-drop.wav" v={0.22} />
      {[0, 1, 2].map((i) => (
        <Sfx key={`w${i}`} at={T.b9 + 46 + i * 8} src="sfx/ding.wav" v={0.22} />
      ))}
      {/* 환전 기계 */}
      <Sfx at={T.b10} src="sfx/whoosh.wav" v={0.3} />
      {[0, 1, 2].map((i) => (
        <Sfx key={`k${i}`} at={T.b10 + 58 + i * 9} src="sfx/click.wav" v={0.35} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Sfx key={`d${i}`} at={T.b10 + 68 + i * 7} src="trust/tok.wav" v={0.4} />
      ))}
      {/* 한눈에 */}
      <Sfx at={T.b11} src="premium/air.wav" v={0.6} />
      <Sfx at={T.b11 + 16} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.b11 + 24} src="sfx/pop.wav" v={0.35} />
      {/* 저울 */}
      <Sfx at={T.b12} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.b12 + 34} src="trust/tok.wav" v={0.45} />
      <Sfx at={T.b12 + 46} src="trust/tok.wav" v={0.45} />
      {[58, 72, 86].map((t) => (
        <Sfx key={t} at={T.b12 + t} src="trust/thud.wav" v={0.45} />
      ))}
      {/* 환율 상승 */}
      <Sfx at={T.b13 + 20} src="sfx/riser.wav" v={0.35} />
      <Sfx at={T.b13 + 72} src="sfx/impact.wav" v={0.35} />
      <Sfx at={T.b13 + 74} src="sfx/ding.wav" v={0.4} />
      {/* 마무리 */}
      <Sfx at={T.b14} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.b14 + 34} src="trust/thud.wav" v={0.4} />
      <Sfx at={T.b14 + 44} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.b14 + 54} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.b15 + 4} src="trust/notify.wav" v={0.45} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Sfx key={`t${i}`} at={T.b15 + 16 + i * 5.5} src="trust/keys.wav" v={0.12} />
      ))}
      <Sfx at={T.b16 + 8} src="sfx/pop.wav" v={0.45} />
      <Sfx at={T.b16 + 36} src="sfx/click.wav" v={0.6} />
      <Sfx at={T.b16 + 38} src="premium/shimmer.wav" v={0.45} />
      <Sfx at={T.b16 + 40} src="sfx/sparkle.wav" v={0.35} />
    </>
  );
};

export const FxReel: React.FC<{ vo?: string; bgm?: string }> = ({ vo, bgm = "trust/bgm_pulse.mp3" }) => {
  const f = useCurrentFrame();
  const c = camAt(f);
  const prev = camAt(f - 1);
  // 카메라도 미세하게 숨쉰다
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
          <filter id="mblur" x="-10%" y="0%" width="120%" height="100%">
            <feGaussianBlur stdDeviation={`${blurX} 0`} />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: blurX > 0.5 ? "url(#mblur)" : undefined }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transformOrigin: "0 0",
            transform: `translate(540px, ${FLOOR}px) scale(${z}) translate(${-cx}px, ${-FLOOR}px)`,
          }}
        >
          {vis(-200, 1300) ? <Station0 f={f} /> : null}
          {vis(1200, 2900) ? <Station1 f={f} /> : null}
          {vis(2500, 3900) ? <Station2 f={f} /> : null}
          {vis(3900, 5300) ? <Station3 f={f} /> : null}
          {vis(5200, 6300) ? <Station4 f={f} /> : null}
        </div>
      </AbsoluteFill>
      <ScreenNotes f={f} />
      {FX_BEATS.map((b) => (
        <Kinetic key={b.id} beat={b} start={STARTS[b.id]} />
      ))}
      <PaperGrain />
      <Sounds vo={vo} bgm={bgm} />
    </AbsoluteFill>
  );
};

