import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Beat, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { Label, Prism, TONES } from "./shapes";
import { FLOOR, P, bob, clamp, easeOut, lerp, pop, ramp, sway } from "./theme";

// ─────────────────────────────────────────────────────────────
// 수능 초소형 카메라 편 — 해설은 3인칭, 물방울들은 말없이 반응만.
// 장면 길이는 녹음(public/vo/suneung_vo.wav)의 문장 시작 시각에 맞춘 값. 마지막 문장(s17)은 아직 녹음 없음.
// 주인공(파랑), 다른 수험생(하늘), 부정행위자·공범(남보라), 감독관(회청+명찰), 경찰(남색+모자)
// ─────────────────────────────────────────────────────────────
export const SN_BEATS: Beat[] = [
  { id: "s1", dur: 94, speak: 0.86, lines: [{ t: "수능 등급컷까지", k: "l" }, { t: "딱 *1점*", k: "h" }, { t: "모자랍니다.", k: "l" }] },
  { id: "s2", dur: 68, speak: 0.9, lines: [{ t: "그런데 나보다", k: "l" }, { t: "한 문제 더", k: "h" }, { t: "맞힌 사람이", k: "l" }] },
  { id: "s3", dur: 78, speak: 0.92, lines: [{ t: "시험장 밖에서", k: "l" }, { t: "*답을 받아 적었다면요?*", k: "h" }] },
  { id: "s4", dur: 145, speak: 0.86, lines: [{ t: "올해 수능장에선", k: "l" }, { t: "수험생들 옷 단추에", k: "l" }, { t: "*스티커까지* 붙였어요.", k: "h" }] },
  { id: "s5", dur: 86, speak: 0.75, lines: [{ t: "초소형 카메라를", k: "l" }, { t: "가리기 위해서였죠.", k: "h" }] },
  { id: "s6", dur: 64, speak: 0.92, lines: [{ t: "한 수험생은", k: "l" }, { t: "괜한 오해를", k: "h" }, { t: "받을까 봐", k: "l" }] },
  { id: "s7", dur: 108, speak: 0.8, lines: [{ t: "입으려던 셔츠를 놔두고", k: "l" }, { t: "*후드티를*", k: "h" }, { t: "골랐대요.", k: "l" }] },
  { id: "s8", dur: 77, speak: 0.88, lines: [{ t: "실제로", k: "l" }, { t: "경기 용인의", k: "h" }, { t: "한 시험장에선", k: "l" }] },
  { id: "s9", dur: 113, speak: 0.76, lines: [{ t: "카메라와 이어폰을 지닌", k: "l" }, { t: "수험생이", k: "h" }, { t: "*적발됐습니다.*", k: "h" }] },
  { id: "s10", dur: 145, speak: 0.8, lines: [{ t: "경찰은 그 장비로 시험 문제를", k: "l" }, { t: "찍거나 전송했는지", k: "h" }, { t: "수사에 나섰어요.", k: "l" }] },
  { id: "s11", dur: 82, speak: 0.75, lines: [{ t: "전", k: "l" }, { t: "그 *후드티가*", k: "h" }, { t: "자꾸 생각납니다.", k: "l" }] },
  { id: "s12", dur: 63, speak: 0.85, lines: [{ t: "누군가", k: "l" }, { t: "카메라를 가져올까 봐,", k: "h" }] },
  { id: "s13", dur: 147, speak: 0.85, lines: [{ t: "정직하게 시험 보러 가는 학생이", k: "l" }, { t: "자기 셔츠 단추부터", k: "h" }, { t: "걱정한 거잖아요.", k: "l" }] },
  { id: "s14", dur: 73, speak: 0.88, lines: [{ t: "여러분이", k: "l" }, { t: "그날 수험생이었다면,", k: "h" }] },
  { id: "s15", dur: 108, speak: 0.84, lines: [{ t: "단추에 스티커를 붙이고 나서", k: "l" }, { t: "*안심이 됐을까요?*", k: "h" }] },
  { id: "s16", dur: 55, speak: 0.8, lines: [{ t: "댓글로", k: "h" }, { t: "생각을 들려주세요.", k: "l" }] },
  { id: "s17", dur: 132, speak: 0.6, lines: [{ t: "이런 사회 이슈를", k: "l" }, { t: "같이 들여다보고 싶다면", k: "l" }, { t: "*팔로우해* 주세요.", k: "h" }] },
];
const STARTS: Record<string, number> = {};
{
  let acc = 0;
  for (const b of SN_BEATS) {
    STARTS[b.id] = acc;
    acc += b.dur;
  }
}
export const SN_DURATION = SN_BEATS.reduce((a, b) => a + b.dur, 0);
type SId = "s1" | "s2" | "s3" | "s4" | "s5" | "s6" | "s7" | "s8" | "s9" | "s10" | "s11" | "s12" | "s13" | "s14" | "s15" | "s16" | "s17";
const T = STARTS as Record<SId, number>;

// ── 보조 ──
const fly = (f: number, start: number, dur: number, from: [number, number], to: [number, number], arc = 160) => {
  const t = clamp((f - start) / dur);
  const e = Easing.bezier(0.3, 0, 0.4, 1)(t);
  return { x: lerp(from[0], to[0], e), y: lerp(from[1], to[1], e) - Math.sin(t * Math.PI) * arc, t };
};
const hop = (f: number, start: number, height = 60, dur = 16) => {
  const t = (f - start) / dur;
  if (t < 0 || t > 1) return { lift: 0, squash: t > 1 && t < 1.6 ? Math.sin(((t - 1) / 0.6) * Math.PI) * 0.6 : 0 };
  return { lift: Math.sin(t * Math.PI) * height, squash: t < 0.15 ? -0.4 : -0.15 };
};
const between = (f: number, a: number, b: number) => f >= a && f < b;
const fadeWin = (f: number, a: number, b: number, k = 6) => clamp(Math.min((f - a) / k, (b - f) / k));
const sumHops = (fr: number, hs: [number, number, number?][]) =>
  hs.reduce(
    (acc, [st, ht, du]) => {
      const h = hop(fr, st, ht, du ?? 16);
      return { lift: acc.lift + h.lift, squash: acc.squash + h.squash };
    },
    { lift: 0, squash: 0 },
  );

// ── 카메라: [프레임, 중심 x, 확대, 화면 바닥선에 올 월드 y] ──
const X = { s0: 540, s1: 1900, s2: 3300, s3a: 4600, s3b: 5300, s4: 6700, s5: 8100 };
const CAM: [number, number, number, number][] = [
  [0, X.s0, 1.1, FLOOR],
  [80, X.s0, 1.0, FLOOR],
  [T.s3, X.s0, 1.0, FLOOR],
  [T.s3 + 26, 760, 1.32, FLOOR - 120],
  [T.s4, 760, 1.32, FLOOR - 120],
  [T.s4 + 30, X.s1, 1, FLOOR],
  [T.s5, X.s1, 1, FLOOR],
  [T.s5 + 24, X.s1, 1.18, FLOOR - 60],
  [T.s6, X.s1, 1.18, FLOOR - 60],
  [T.s6 + 28, X.s2, 1, FLOOR],
  [T.s7 + 60, X.s2, 1, FLOOR],
  [T.s8, X.s2 + 30, 1.04, FLOOR],
  [T.s8 + 26, X.s3a, 1, FLOOR],
  [T.s9 - 10, X.s3a + 40, 1.12, FLOOR],
  [T.s9 + 14, X.s3b, 1, FLOOR],
  [T.s10, X.s3b, 1, FLOOR],
  [T.s10 + 22, X.s3b + 160, 1, FLOOR],
  [T.s11, X.s3b + 160, 1, FLOOR],
  [T.s11 + 30, X.s4, 1, FLOOR],
  [T.s12, X.s4, 1.12, FLOOR - 40],
  [T.s13, X.s4, 1.12, FLOOR - 40],
  [T.s13 + 26, X.s4 + 120, 1, FLOOR],
  [T.s14, X.s4 + 120, 1, FLOOR],
  [T.s14 + 28, X.s5, 1, FLOOR],
];
const camEase = Easing.bezier(0.65, 0, 0.25, 1);
const camAt = (f: number) => {
  for (let i = 0; i < CAM.length - 1; i++) {
    const [f0, x0, z0, y0] = CAM[i];
    const [f1, x1, z1, y1] = CAM[i + 1];
    if (f <= f1) {
      const t = camEase(clamp((f - f0) / Math.max(1, f1 - f0)));
      return { x: lerp(x0, x1, t), z: Math.exp(lerp(Math.log(z0), Math.log(z1), t)), y: lerp(y0, y1, t) };
    }
  }
  const l = CAM[CAM.length - 1];
  return { x: l[1], z: l[2], y: l[3] };
};

// 작은 소품
const Tube: React.FC<{ x: number; f: number; s: number; fill: number; label: string }> = ({ x, f, s, fill, label }) => (
  <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${x}px ${FLOOR}px`, transform: `scale(${s})` }}>
    <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
      <rect x={x - 58} y={FLOOR - 530} width={116} height={520} rx={30} fill={P.b100} stroke={P.ink} strokeWidth={8} />
      <rect x={x - 42} y={FLOOR - 26 - 480 * fill + Math.sin(f * 0.28 + x) * 2} width={84} height={480 * fill - Math.sin(f * 0.28 + x) * 2} rx={18} fill={P.b600} />
      {Array.from({ length: 9 }).map((_, i) => (
        <rect key={i} x={x + 24} y={FLOOR - 70 - i * 50} width={18} height={5} rx={2} fill={P.ink} opacity={0.45} />
      ))}
    </svg>
    <div style={{ position: "absolute", left: x - 100, top: FLOOR + 14, width: 200, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 28, color: P.b200 }}>
      {label}
    </div>
  </div>
);

const Stamp: React.FC<{ x: number; y: number; t: number; text: string }> = ({ x, y, t, text }) => {
  if (t < 0) return null;
  const k = t < 6 ? 2.2 - 1.2 * (t / 6) : 1 + 0.06 * Math.exp(-(t - 6) / 4) * Math.sin((t - 6) * 1.4);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%,-50%) rotate(-12deg) scale(${k})`,
        opacity: clamp(t / 3),
        border: `10px solid ${P.b600}`,
        color: P.b600,
        borderRadius: 18,
        padding: "6px 30px 10px",
        fontFamily: FONT_FAMILY,
        fontWeight: 900,
        fontSize: 92,
        letterSpacing: "0.04em",
        background: "rgba(255,255,255,0.75)",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

const WallClock: React.FC<{ x: number; y: number; f: number; r?: number }> = ({ x, y, f, r = 62 }) => {
  const sec = Math.floor(f / 6) * 6; // 째깍째깍 끊어 가는 초침
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: x, top: y + bob(f, x, 2, 90), overflow: "visible" }}>
      <circle r={r + 10} fill={P.b800} />
      <circle r={r} fill={P.white} />
      {Array.from({ length: 12 }).map((_, i) => (
        <rect key={i} x={-2} y={-r + 6} width={4} height={10} fill={P.b700} transform={`rotate(${i * 30})`} />
      ))}
      <line x1={0} y1={0} x2={0} y2={-r * 0.5} stroke={P.ink} strokeWidth={7} strokeLinecap="round" transform={`rotate(${f * 0.05 + 300})`} />
      <line x1={0} y1={0} x2={0} y2={-r * 0.75} stroke={P.ink} strokeWidth={5} strokeLinecap="round" transform={`rotate(${f * 0.6})`} />
      <line x1={0} y1={8} x2={0} y2={-r * 0.85} stroke={P.b600} strokeWidth={3} strokeLinecap="round" transform={`rotate(${sec * 6})`} />
      <circle r={6} fill={P.b600} />
    </svg>
  );
};

// 신호(전파) 줄기
const Signal: React.FC<{ from: [number, number]; to: [number, number]; f: number; on: number }> = ({ from, to, f, on }) => {
  if (on <= 0) return null;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const len = Math.hypot(dx, dy);
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: from[0], top: from[1], overflow: "visible" }} opacity={on}>
      <g transform={`rotate(${ang})`}>
        <line x1={0} y1={0} x2={len} y2={0} stroke={P.b400} strokeWidth={5} strokeDasharray="14 14" strokeDashoffset={-f * 4} />
        {[0, 1, 2].map((i) => {
          const ph = ((f * 0.025 + i / 3) % 1 + 1) % 1;
          return <path key={i} d={`M${ph * len},-26 Q${ph * len + 18},0 ${ph * len},26`} fill="none" stroke={P.b600} strokeWidth={6} strokeLinecap="round" opacity={Math.sin(ph * Math.PI)} />;
        })}
      </g>
    </svg>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 0 — 1점 모자란 나, 한 문제 더 맞힌 남보라, 창밖 공범
// ─────────────────────────────────────────────────────────────
const CUT_Y = FLOOR - 400;
const Station0: React.FC<{ f: number }> = ({ f }) => {
  const t1 = pop(f, 4, 30, 12, 150);
  const t2 = pop(f, T.s2 + 4, 30, 12, 150);
  const fill1 = 0.08 + ramp(f, 12, 46, Easing.bezier(0.3, 0, 0.2, 1)) * (400 - 22 - 26 + 4) / 480;
  const fill2 = 0.08 + ramp(f, T.s2 + 14, 24, Easing.bezier(0.3, 0, 0.2, 1)) * (400 + 30 - 26 + 4) / 480;
  const lineK = ramp(f, 8, 22, easeOut);
  const minus = pop(f, 60, 30, 9, 220);
  const plus = pop(f, T.s2 + 38, 30, 9, 220);

  const heroL = sumHops(f, [[T.s3 + 50, 40, 14]]);
  const rivalIn = fly(f, T.s2 + 10, 20, [1150, FLOOR], [880, FLOOR], 140);
  const rivalL = f < T.s2 + 30 ? { lift: FLOOR - rivalIn.y, squash: 0 } : sumHops(f, [[T.s2 + 38, 36, 14]]);
  const rivalMotion = (fr: number) => {
    const j = fly(fr, T.s2 + 10, 20, [1150, FLOOR], [880, FLOOR], 140);
    return fr < T.s2 + 30 ? { x: j.x, y: j.y } : { x: 880, y: FLOOR - sumHops(fr, [[T.s2 + 38, 36, 14]]).lift };
  };
  const heroMotion = (fr: number) => ({ x: 190, y: FLOOR - sumHops(fr, [[T.s3 + 50, 40, 14]]).lift });

  // 창밖 공범 + 신호
  const winS = pop(f, T.s3 + 10, 30, 12, 160);
  const sigOn = ramp(f, T.s3 + 24, 10);
  const earS = f >= T.s3 + 18;
  // 답안지 칸이 하나씩 칠해짐
  const marks = Math.floor(clamp((f - (T.s3 + 34)) / 50) * 6);

  return (
    <>
      <Tube x={410} f={f} s={t1} fill={fill1} label="나" />
      {t2 > 0.01 ? <Tube x={650} f={f} s={t2} fill={fill2} label="그 사람" /> : null}
      {/* 등급컷 선 */}
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        <line x1={320} y1={CUT_Y} x2={320 + 420 * lineK} y2={CUT_Y + Math.sin(f * 0.1) * 1.5} stroke={P.ink} strokeWidth={8} strokeDasharray="22 12" strokeLinecap="round" />
      </svg>
      {lineK > 0.5 ? (
        <div style={{ position: "absolute", left: 296, top: CUT_Y - 26, transform: `translate(-100%, -50%) scale(${pop(f, 20)})`, transformOrigin: "100% 50%", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 32, color: P.ink, whiteSpace: "nowrap" }}>
          등급컷
        </div>
      ) : null}
      {minus > 0.01 ? (
        <div style={{ position: "absolute", left: 410, top: CUT_Y - 4 + bob(f, 3, 3, 40), transform: `translate(-50%,-50%) scale(${minus})`, background: P.white, border: `5px solid ${P.ink}`, borderRadius: 30, padding: "2px 14px 4px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 30, color: P.ink, whiteSpace: "nowrap" }}>
          −1점
        </div>
      ) : null}
      {plus > 0.01 ? (
        <div style={{ position: "absolute", left: 650, top: CUT_Y - 70 + bob(f, 4, 3, 44), transform: `translate(-50%,-50%) rotate(6deg) scale(${plus})`, background: P.b600, borderRadius: 30, padding: "4px 16px 6px", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 30, color: P.white, whiteSpace: "nowrap" }}>
          +1문제
        </div>
      ) : null}

      {/* 창문(밖) — 남보라 공범이 휴대폰으로 답을 보냄 */}
      {winS > 0.01 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "1010px 860px", transform: `scale(${winS})` }}>
          <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
            <rect x={900} y={740} width={230} height={210} rx={10} fill={P.b900} />
            <rect x={914} y={754} width={202} height={182} rx={6} fill="#1C2A66" />
            {/* 밤하늘 별 */}
            {[0, 1, 2, 3].map((i) => (
              <circle key={i} cx={930 + i * 50} cy={770 + (i % 2) * 18} r={2.5} fill={P.b300} opacity={0.5 + 0.5 * Math.sin(f * 0.2 + i)} />
            ))}
          </svg>
          <div style={{ position: "absolute", left: 914, top: 754, width: 202, height: 182, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: -914, top: -754 }}>
              <Mascot x={1030} y={980} h={190} seed={21} color="indigo" look={{ x: -1, y: 0.3 }} armUp={1} shadow={false} />
              {/* 휴대폰 */}
              <svg width={1} height={1} style={{ position: "absolute", left: 1086, top: 838 + bob(f, 22, 2, 20), overflow: "visible" }}>
                <rect x={-14} y={-24} width={28} height={48} rx={6} fill={P.ink} />
                <rect x={-10} y={-19} width={20} height={34} rx={3} fill={Math.floor(f / 5) % 2 ? P.b300 : P.b500} />
              </svg>
            </div>
          </div>
          <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
            <line x1={1015} y1={754} x2={1015} y2={936} stroke={P.b900} strokeWidth={10} />
            <line x1={914} y1={845} x2={1116} y2={845} stroke={P.b900} strokeWidth={10} />
          </svg>
        </div>
      ) : null}
      <Signal from={[960, 860]} to={[838, FLOOR - 165]} f={f} on={sigOn * (1 - ramp(f, T.s4 + 10, 10))} />

      {/* 답안지(OMR) */}
      {f >= T.s3 + 28 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: 1010, top: FLOOR - 220 + bob(f, 23, 3, 36), overflow: "visible" }}>
          <g transform={`rotate(${8 + sway(f, 24, 3, 50)}) scale(${pop(f, T.s3 + 28)})`}>
            <rect x={-60} y={-82} width={120} height={164} rx={8} fill={P.white} />
            <rect x={-60} y={-82} width={120} height={26} rx={8} fill={P.b600} />
            {Array.from({ length: 6 }).map((_, i) => (
              <g key={i}>
                {[0, 1, 2, 3].map((c) => (
                  <ellipse key={c} cx={-36 + c * 24} cy={-38 + i * 20} rx={8} ry={6} fill={i < marks && c === (i * 7) % 4 ? P.ink : "none"} stroke={P.b300} strokeWidth={2} />
                ))}
              </g>
            ))}
          </g>
        </svg>
      ) : null}

      <Mascot
        x={190}
        y={FLOOR}
        h={290}
        seed={1}
        motion={heroMotion}
        look={f < T.s2 ? { x: 0.9, y: -0.8 } : f < T.s3 + 40 ? { x: 1, y: -0.2 } : { x: 1, y: -0.5 }}
        lift={heroL.lift}
        squash={heroL.squash}
        tilt={fadeWin(f, 62, T.s2 + 10, 10) * -8}
        wide={fadeWin(f, T.s3 + 46, T.s4 + 10, 4)}
        emote={f < T.s3 + 46 ? "sweat" : "!!"}
        emoteT={f < T.s3 + 46 ? f - 66 : f - (T.s3 + 48)}
      />
      {f >= T.s2 + 10 ? (
        <Mascot
          x={rivalMotion(f).x}
          y={FLOOR}
          h={250}
          seed={7}
          color="indigo"
          motion={rivalMotion}
          lift={rivalL.lift}
          squash={rivalL.squash}
          happy={between(f, T.s2 + 36, T.s3 + 20) ? 1 : 0}
          look={f >= T.s3 + 20 ? { x: 0.9, y: -0.6 } : { x: -0.8, y: -0.3 }}
          earbud={earS}
          armUp={f >= T.s3 + 28 ? 1 : 0}
          emote={f < T.s3 ? "note" : undefined}
          emoteT={f - (T.s2 + 40)}
        />
      ) : null}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 1 — 시험장: 감독관이 스티커를 나눠 주고, 단추마다 붙인다 / 단추 속 카메라 그림
// ─────────────────────────────────────────────────────────────
const STU = [1640, 1900, 2160];
const Station1: React.FC<{ f: number }> = ({ f }) => {
  const procX = lerp(1380, 2380, ramp(f, T.s4 + 8, 96, Easing.bezier(0.4, 0, 0.6, 1)));
  const procWalk = between(f, T.s4 + 8, T.s4 + 104);
  const procMotion = (fr: number) => ({ x: lerp(1380, 2380, ramp(fr, T.s4 + 8, 96, Easing.bezier(0.4, 0, 0.6, 1))), y: FLOOR });
  return (
    <>
      {/* 칠판 */}
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        <rect x={1650} y={700} width={500} height={250} rx={14} fill={P.b800} />
        <rect x={1666} y={716} width={468} height={218} rx={8} fill="#123A8C" />
        <rect x={1700} y={940} width={400} height={14} rx={6} fill={P.b900} />
      </svg>
      <div style={{ position: "absolute", left: 1666, top: 760, width: 468, textAlign: "center", fontFamily: FONT_FAMILY, color: P.b100 }}>
        <div style={{ fontWeight: 600, fontSize: 30, opacity: 0.8 }}>2027학년도</div>
        <div style={{ fontWeight: 900, fontSize: 44 }}>대학수학능력시험</div>
      </div>
      <WallClock x={1450} y={760} f={f} />
      {STU.map((x, i) => {
        const st = ramp(f, T.s4 + 22 + i * 30, 24) * 3;
        const look = f >= T.s5 + 4 && f < T.s6 ? { x: i === 0 ? 0.7 : i === 2 ? -0.7 : 0, y: -1 } : st > 0 && st < 3 ? { x: 0, y: 1 } : undefined;
        const hp = sumHops(f, [[T.s4 + 22 + i * 30 + 24, 24, 12]]);
        return (
          <Mascot
            key={i}
            x={x}
            y={FLOOR}
            h={230}
            seed={30 + i}
            color="sky"
            outfit="shirt"
            stickers={st}
            look={look}
            lift={hp.lift}
            squash={hp.squash}
            wide={fadeWin(f, T.s5 + 30, T.s6, 6)}
          />
        );
      })}
      <Mascot
        x={procX}
        y={FLOOR}
        h={250}
        seed={40}
        color="steel"
        lanyard
        walk={procWalk ? 0.8 : 0}
        motion={procMotion}
        armUp={procWalk ? 0.6 : 0}
        look={procWalk ? { x: 0.6, y: 0.2 } : { x: -0.6, y: -0.3 }}
      />
      {/* 감독관이 든 스티커 묶음 */}
      {procWalk ? (
        <svg width={1} height={1} style={{ position: "absolute", left: procX + 70, top: FLOOR - 240 + bob(f, 41, 3, 18), overflow: "visible" }}>
          <rect x={-26} y={-34} width={52} height={68} rx={8} fill={P.white} />
          {[0, 1, 2].map((r) =>
            [0, 1].map((c) => <circle key={`${r}${c}`} cx={-10 + c * 20} cy={-18 + r * 18} r={7} fill={P.b600} />),
          )}
        </svg>
      ) : null}
    </>
  );
};

// 단추 속 초소형 카메라 설명(화면 고정 동그란 창)
const ButtonInset: React.FC<{ f: number }> = ({ f }) => {
  const s = pop(f, T.s5 + 6, 30, 12, 150) * (1 - ramp(f, T.s6 - 6, 8));
  if (s <= 0.01) return null;
  const lens = ramp(f, T.s5 + 18, 14, easeOut);
  const stickT = f - (T.s5 + 48);
  const stick = stickT < 0 ? 0 : stickT < 6 ? 1.8 - 0.8 * (stickT / 6) : 1;
  const cx = 540;
  const cy = 900;
  return (
    <div style={{ position: "absolute", left: cx, top: cy + bob(f, 50, 4, 60), transform: `translate(-50%,-50%) scale(${s})` }}>
      <svg width={400} height={400} viewBox="-200 -200 400 400" style={{ overflow: "visible" }}>
        <circle r={190} fill={P.white} stroke={P.ink} strokeWidth={10} />
        {/* 셔츠 천 결 */}
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={i} x1={-180} y1={-160 + i * 40} x2={180} y2={-160 + i * 40} stroke={P.b100} strokeWidth={10} />
        ))}
        <line x1={0} y1={-190} x2={0} y2={190} stroke="#D5E0F6" strokeWidth={22} />
        {/* 단추 → 반쪽이 갈라지며 렌즈 */}
        <g transform={`translate(${-lens * 70} 0)`}>
          <path d="M0,-80 A80,80 0 0 0 0,80 Z" fill={P.b300} />
          <circle cx={-26} cy={-22} r={11} fill={P.b600} opacity={1 - lens} />
          <circle cx={-26} cy={22} r={11} fill={P.b600} opacity={1 - lens} />
        </g>
        <g transform={`translate(${lens * 70} 0)`}>
          <path d="M0,-80 A80,80 0 0 1 0,80 Z" fill={P.b300} />
          <circle cx={26} cy={-22} r={11} fill={P.b600} opacity={1 - lens} />
          <circle cx={26} cy={22} r={11} fill={P.b600} opacity={1 - lens} />
        </g>
        {lens > 0.05 ? (
          <g transform={`scale(${lens})`}>
            <circle r={56} fill={P.ink} />
            <circle r={40} fill="#1E2D6B" stroke={P.b400} strokeWidth={4} />
            {Array.from({ length: 6 }).map((_, i) => (
              <path key={i} d="M0,0 L38,-8 L30,20 Z" fill="#14205A" transform={`rotate(${i * 60 + f * 2})`} opacity={0.7} />
            ))}
            <circle r={14} fill="#0A1030" />
            <circle cx={-12} cy={-14} r={7} fill={P.white} opacity={0.9} />
            <circle cx={46} cy={-46} r={9} fill={Math.floor(f / 5) % 2 ? P.b300 : P.b600} />
          </g>
        ) : null}
        {stick > 0 ? (
          <g transform={`rotate(-14) scale(${stick})`} opacity={clamp(stickT / 3)}>
            <circle r={98} fill={P.b600} />
            <circle r={98} fill="none" stroke={P.white} strokeWidth={6} strokeDasharray="12 12" opacity={0.7} />
            <circle cx={-30} cy={-30} r={22} fill={P.white} opacity={0.3} />
          </g>
        ) : null}
      </svg>
      <div style={{ position: "absolute", left: "50%", top: -52, transform: "translateX(-50%)", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 30, color: P.ink, background: P.white, borderRadius: 20, padding: "4px 16px 6px", whiteSpace: "nowrap", opacity: clamp((f - T.s5 - 20) / 8) }}>
        {stickT >= 0 ? "단추 스티커로 가리기" : "단추처럼 보이는 초소형 카메라"}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 2 — 거울 앞: 셔츠를 입었다가 후드티로 갈아입는 주인공
// ─────────────────────────────────────────────────────────────
const Mirror: React.FC<{ x: number; f: number; s?: number; children?: React.ReactNode }> = ({ x, f, s = 1, children }) => (
  <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${x}px ${FLOOR}px`, transform: `scale(${s})` }}>
    <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
      <rect x={x - 150} y={FLOOR - 520} width={300} height={500} rx={150} fill={P.b800} />
      <rect x={x - 130} y={FLOOR - 500} width={260} height={470} rx={130} fill={P.b100} />
      <path d={`M${x - 40},${FLOOR - 70} L${x - 90},${FLOOR} M${x + 40},${FLOOR - 70} L${x + 90},${FLOOR}`} stroke={P.b900} strokeWidth={14} strokeLinecap="round" />
    </svg>
    <div style={{ position: "absolute", left: x - 130, top: FLOOR - 500, width: 260, height: 470, borderRadius: 130, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -(x - 130), top: -(FLOOR - 500) }}>{children}</div>
    </div>
    <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
      <path d={`M${x - 80},${FLOOR - 420 + bob(f, 60, 3, 90)} l40,-40 M${x - 80},${FLOOR - 360} l70,-70`} stroke={P.white} strokeWidth={10} strokeLinecap="round" opacity={0.55} />
    </svg>
  </div>
);

const Station2: React.FC<{ f: number }> = ({ f }) => {
  const hx = X.s2 - 150;
  const mx = X.s2 + 210;
  const puff = (f - (T.s7 + 30)) / 22;
  const outfit: "shirt" | "hoodie" = f < T.s7 + 40 ? "shirt" : "hoodie";
  const relief = sumHops(f, [[T.s7 + 58, 50, 16]]);
  const motion = (fr: number) => ({ x: hx, y: FLOOR - sumHops(fr, [[T.s7 + 58, 50, 16]]).lift });
  const look = f < T.s6 + 20 ? { x: 1, y: -0.2 } : f < T.s7 ? { x: 0.2, y: 1 } : f < T.s7 + 54 ? { x: 0, y: -0.4 } : { x: 1, y: -0.3 };
  const think = (
    <g>
      {/* 의심하는 눈 + 돋보기 */}
      <g transform={`translate(-70 -4) scale(${pop(f, T.s6 + 30)})`}>
        <path d="M-70,0 Q0,-56 70,0 Q0,56 -70,0 Z" fill={P.b100} stroke={P.b700} strokeWidth={6} />
        <circle cx={Math.sin(f * 0.15) * 18} cy={0} r={24} fill={P.b700} />
        <circle cx={Math.sin(f * 0.15) * 18 - 7} cy={-7} r={6} fill={P.white} />
      </g>
      <g transform={`translate(96 4) rotate(${sway(f, 61, 10, 40)}) scale(${pop(f, T.s6 + 40)})`}>
        <circle r={34} fill="none" stroke={P.b700} strokeWidth={10} />
        <line x1={24} y1={24} x2={58} y2={58} stroke={P.b700} strokeWidth={14} strokeLinecap="round" />
        <circle r={10} fill={P.b600} />
      </g>
    </g>
  );
  const pose = {
    look,
    outfit,
    lift: relief.lift,
    squash: relief.squash,
    happy: between(f, T.s7 + 54, T.s7 + 94) ? 1 : 0,
    nod: fadeWin(f, T.s7 + 76, T.s8 + 4, 6),
  };
  return (
    <>
      <WallClock x={X.s2 - 330} y={760} f={f} r={50} />
      <Mirror x={mx} f={f}>
        <Mascot x={mx + 20} y={FLOOR - 20} h={260} seed={1} flip shadow={false} {...pose} look={{ x: -pose.look.x, y: pose.look.y }} opacity={0.85} />
      </Mirror>
      <Mascot
        x={hx}
        y={FLOOR}
        h={300}
        seed={1}
        motion={motion}
        {...pose}
        tilt={fadeWin(f, T.s6 + 20, T.s7 + 10, 8) * -7}
        emote={f < T.s7 ? "sweat" : "spark"}
        emoteT={f < T.s7 ? f - (T.s6 + 26) : f - (T.s7 + 56)}
        think={think}
        thinkT={f - (T.s6 + 24)}
        thinkOut={ramp(f, T.s7 + 20, 8)}
        outfitPuff={puff}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 3 — 경기 용인 시험장: 적발 → 경찰 수사
// ─────────────────────────────────────────────────────────────
const Station3: React.FC<{ f: number }> = ({ f }) => {
  const bx = X.s3a;
  const pin = f - (T.s8 + 6);
  const pinY = pin < 0 ? -600 : pin < 12 ? -600 + (pin / 12) ** 2 * 600 : -Math.abs(Math.sin((pin - 12) * 0.45)) * 30 * Math.exp(-(pin - 12) / 7);
  // 교실
  const cx = X.s3b + 120; // 부정행위 수험생
  const procX = lerp(X.s3b - 330, X.s3b - 180, ramp(f, T.s9 + 6, 30));
  const beamK = ramp(f, T.s9 + 22, 16);
  const caught = T.s9 + 64;
  const policeX = lerp(X.s3b + 760, X.s3b + 420, ramp(f, T.s10 + 4, 36, easeOut));
  const policeWalk = between(f, T.s10 + 4, T.s10 + 40);
  const policeMotion = (fr: number) => ({ x: lerp(X.s3b + 760, X.s3b + 420, ramp(fr, T.s10 + 4, 36, easeOut)), y: FLOOR });
  const evid = fly(f, T.s10 + 44, 22, [cx + 4, FLOOR - 120], [X.s3b + 300, FLOOR - 330], 120);
  const q1 = pop(f, T.s10 + 58);
  const q2 = pop(f, T.s10 + 74);
  const cheatHop = sumHops(f, [[caught, 46, 12]]);
  return (
    <>
      {/* 시험장 건물 + 위치 핀 */}
      <Prism x={bx} y={FLOOR} w={560} h={430} d={110} tone={TONES.light}>
        {Array.from({ length: 3 }).map((_, r) =>
          Array.from({ length: 5 }).map((__, c) => (
            <rect key={`${r}${c}`} x={36 + c * 100} y={120 + r * 86} width={70} height={52} rx={6} fill={(r * 5 + c + Math.floor(f / 14)) % 7 === 0 ? P.b100 : P.b300} />
          )),
        )}
        <rect x={190} y={22} width={180} height={64} rx={10} fill={P.white} />
        <Label x={280} y={54} text="시험장" size={36} color={P.b700} weight={900} />
        <rect x={230} y={350} width={100} height={80} rx={8} fill={P.b800} />
      </Prism>
      {f >= T.s8 ? (
        <div style={{ position: "absolute", left: bx, top: FLOOR - 560 + pinY + bob(f, 70, 4, 50), transform: "translate(-50%,-100%)" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ background: P.ink, color: P.white, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 40, padding: "8px 22px 10px", borderRadius: 16, whiteSpace: "nowrap" }}>경기 용인</div>
            <svg width={80} height={100} viewBox="-40 -10 80 100">
              <path d="M0,86 C-10,60 -34,40 -34,18 A34,34 0 1 1 34,18 C34,40 10,60 0,86 Z" fill={P.b600} />
              <circle cx={0} cy={18} r={13} fill={P.white} />
            </svg>
          </div>
        </div>
      ) : null}

      {/* 교실 */}
      <WallClock x={X.s3b - 60} y={740} f={f} r={52} />
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }}>
        {/* 손전등 빛 */}
        {beamK > 0 ? (
          <path
            d={`M${procX + 70},${FLOOR - 190} L${cx - 40},${FLOOR - 250 + Math.sin(f * 0.2) * 20} L${cx - 40},${FLOOR - 40 + Math.sin(f * 0.2) * 20} Z`}
            fill={P.b200}
            opacity={0.55 * beamK * (1 - ramp(f, T.s10 + 40, 10))}
          />
        ) : null}
      </svg>
      {f >= T.s9 - 12 ? (
      <Mascot
        x={cx}
        y={FLOOR}
        h={240}
        seed={7}
        color="indigo"
        outfit="shirt"
        camBtn={ramp(f, T.s9 + 30, 10) * (f < T.s10 + 44 ? 1 : 0)}
        earbud={f < T.s10 + 50}
        lift={cheatHop.lift}
        squash={cheatHop.squash}
        wide={fadeWin(f, caught - 4, T.s10 + 30, 4)}
        shake={fadeWin(f, caught + 10, caught + 40, 4) * 0.7}
        tilt={f > T.s10 + 50 ? -10 : 0}
        look={f < caught ? { x: 0.8, y: 0.5 } : f < T.s10 ? { x: -1, y: 0 } : { x: 1, y: 0.2 }}
        emote={f < T.s10 ? "!!" : "sweat"}
        emoteT={f < T.s10 ? f - caught : f - (T.s10 + 56)}
      />
      ) : null}
      {f >= T.s9 - 12 ? (
      <Mascot
        x={procX}
        y={FLOOR}
        h={250}
        seed={40}
        color="steel"
        lanyard
        walk={between(f, T.s9 + 6, T.s9 + 36) ? 0.8 : 0}
        motion={(fr) => ({ x: lerp(X.s3b - 330, X.s3b - 180, ramp(fr, T.s9 + 6, 30)), y: FLOOR })}
        armUp={f >= T.s9 + 20 ? 1 : 0}
        look={{ x: 1, y: 0.1 }}
        wide={fadeWin(f, caught - 2, caught + 30, 4)}
        emote="!"
        emoteT={f - (caught - 2)}
      />
      ) : null}
      {/* 손전등 */}
      {f >= T.s9 + 20 && f < T.s10 + 50 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: procX + 70, top: FLOOR - 190, overflow: "visible" }}>
          <g transform="rotate(8)">
            <rect x={-40} y={-12} width={52} height={24} rx={8} fill={P.ink} />
            <rect x={10} y={-17} width={18} height={34} rx={5} fill={P.b700} />
          </g>
        </svg>
      ) : null}
      <div style={{ position: "absolute", left: 0, top: 0, opacity: 1 - ramp(f, T.s10 + 14, 10) }}>
        <Stamp x={cx - 30} y={FLOOR - 440} t={f - (caught + 4)} text="적발" />
      </div>

      {/* 경찰 */}
      {f >= T.s10 ? (
        <Mascot
          x={policeX}
          y={FLOOR}
          h={270}
          seed={50}
          color="navy"
          cap
          motion={policeMotion}
          walk={policeWalk ? 1 : 0}
          armUp={f >= T.s10 + 40 ? 1 : 0}
          look={f < T.s10 + 44 ? { x: -1, y: 0 } : { x: -0.6, y: -0.8 }}
          nod={fadeWin(f, T.s10 + 96, T.s11, 6)}
          tilt={fadeWin(f, T.s10 + 70, T.s10 + 96, 6) * 8}
        />
      ) : null}
      {/* 증거물: 카메라가 봉투로 */}
      {evid.t > 0 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: evid.x, top: evid.y + (evid.t >= 1 ? bob(f, 71, 4, 40) : 0), overflow: "visible" }}>
          <g transform={`rotate(${(1 - evid.t) * 200 + sway(f, 72, 4, 50)}) scale(${0.6 + 0.4 * evid.t})`}>
            {evid.t >= 1 ? <rect x={-58} y={-60} width={116} height={124} rx={10} fill={P.white} opacity={0.65} stroke={P.b300} strokeWidth={4} /> : null}
            <rect x={-34} y={-22} width={68} height={44} rx={10} fill={P.ink} />
            <circle r={15} fill="#1E2D6B" stroke={P.b400} strokeWidth={4} />
            <circle cx={24} cy={-14} r={5} fill={Math.floor(f / 6) % 2 ? P.b300 : P.b600} />
            {evid.t >= 1 ? <rect x={-58} y={-60} width={116} height={14} rx={6} fill={P.b600} /> : null}
          </g>
        </svg>
      ) : null}
      {/* 찍었나? 보냈나? */}
      {[
        { k: q1, x: X.s3b + 180, icon: "cam" },
        { k: q2, x: X.s3b + 420, icon: "send" },
      ].map((q, i) =>
        q.k > 0.01 ? (
          <svg key={i} width={1} height={1} style={{ position: "absolute", left: q.x, top: FLOOR - 560 + bob(f, 73 + i, 5, 50), overflow: "visible" }}>
            <g transform={`scale(${q.k})`}>
              <circle r={66} fill={P.white} stroke={P.ink} strokeWidth={6} />
              {q.icon === "cam" ? (
                <g>
                  <rect x={-34} y={-20} width={68} height={46} rx={8} fill={P.b600} />
                  <rect x={-14} y={-30} width={28} height={12} rx={4} fill={P.b600} />
                  <circle cy={3} r={14} fill={P.white} />
                  <circle cy={3} r={7} fill={P.b800} />
                </g>
              ) : (
                <g>
                  {[0, 1, 2].map((r) => (
                    <path key={r} d={`M${-14 - r * 12},${10 - r * 12} A${20 + r * 17},${20 + r * 17} 0 0 1 ${14 + r * 12},${10 - r * 12}`} fill="none" stroke={P.b600} strokeWidth={8} strokeLinecap="round" opacity={0.4 + 0.6 * ((Math.floor(f / 6) + r) % 3 === 0 ? 1 : 0.4)} transform="translate(0 14)" />
                  ))}
                  <circle cy={26} r={8} fill={P.b600} />
                </g>
              )}
              <circle cx={48} cy={-48} r={24} fill={P.ink} />
              <text x={48} y={-46} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={34} fill={P.white}>
                ?
              </text>
            </g>
          </svg>
        ) : null,
      )}
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 4 — 후드티를 입은 주인공의 고요한 순간, 벽의 그림자, 거울 속 셔츠
// ─────────────────────────────────────────────────────────────
const Station4: React.FC<{ f: number }> = ({ f }) => {
  const hx = X.s4 - 40;
  const shadowK = ramp(f, T.s12 + 2, 20) * (1 - ramp(f, T.s13 + 10, 16));
  const mirS = pop(f, T.s13 + 20, 30, 12, 150);
  const worry = f - (T.s13 + 50);
  const look = f < T.s12 + 14 ? { x: 0.1, y: 0.8 } : f < T.s13 + 10 ? { x: -1, y: -0.2 } : f < T.s13 + 70 ? { x: 1, y: -0.2 } : { x: 0.2, y: 1 };
  return (
    <>
      {/* 위에서 떨어지는 조명 */}
      <svg width={1} height={1} style={{ position: "absolute", overflow: "visible" }} opacity={ramp(f, T.s11, 20) * (0.9 + 0.1 * Math.sin(f * 0.07))}>
        <path d={`M${hx - 60},560 L${hx + 60},560 L${hx + 260},${FLOOR} L${hx - 260},${FLOOR} Z`} fill={P.white} opacity={0.5} />
        <ellipse cx={hx} cy={FLOOR + 4} rx={260} ry={22} fill={P.white} opacity={0.35} />
      </svg>
      {/* 벽에 드리운 남보라 그림자 (카메라 렌즈만 반짝) */}
      {shadowK > 0.01 ? (
        <div style={{ position: "absolute", left: 0, top: 0, opacity: shadowK * 0.42, filter: "brightness(0.25) blur(3px)" }}>
          <Mascot x={hx - 270 + (1 - shadowK) * -120} y={FLOOR - 60} h={560} seed={77} color="indigo" shadow={false} outfit="shirt" camBtn={1} look={{ x: 1, y: 0 }} />
        </div>
      ) : null}
      {mirS > 0.01 ? (
        <Mirror x={X.s4 + 280} f={f} s={mirS}>
          <Mascot x={X.s4 + 300} y={FLOOR - 20} h={260} seed={1} flip shadow={false} outfit="shirt" stickers={0} look={{ x: -1, y: 0.4 }} opacity={0.85} />
          {/* 거울 속 단추가 불안하게 깜빡 */}
          {worry > 0 ? (
            <svg width={1} height={1} style={{ position: "absolute", left: X.s4 + 300, top: FLOOR - 20 - (1148 - 948) * (260 / 1125), overflow: "visible" }}>
              <circle r={22 + (worry % 20)} fill="none" stroke={P.b600} strokeWidth={4} opacity={1 - (worry % 20) / 20} />
            </svg>
          ) : null}
        </Mirror>
      ) : null}
      <Mascot
        x={hx}
        y={FLOOR}
        h={330}
        seed={1}
        outfit="hoodie"
        look={look}
        tilt={-6 * ramp(f, T.s11, 20) + (f > T.s13 + 70 ? -4 : 0)}
        wide={fadeWin(f, T.s12 + 14, T.s13 + 10, 4)}
        armLUp={fadeWin(f, T.s13 + 76, T.s14, 8) * 0.7}
        emote={f < T.s13 ? "sweat" : undefined}
        emoteT={f - (T.s12 + 18)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// 장면 5 — 여러분이라면? 스티커를 붙이고 / 댓글 / 팔로우
// ─────────────────────────────────────────────────────────────
const Station5: React.FC<{ f: number }> = ({ f }) => {
  const x = X.s5;
  const puff = (f - (T.s14 + 30)) / 22;
  const outfit: "hoodie" | "shirt" = f < T.s14 + 40 ? "hoodie" : "shirt";
  const st = ramp(f, T.s15 + 6, 8) + ramp(f, T.s15 + 22, 8) + ramp(f, T.s15 + 38, 8);
  const shieldS = pop(f, T.s15 + 60);
  const cS = pop(f, T.s16 + 4) * (1 - ramp(f, T.s17, 10));
  const typed = "내 생각은…";
  const nType = Math.floor(clamp((f - (T.s16 + 14)) / 30) * typed.length);
  const fS = pop(f, T.s17 + 8);
  const tapAt = T.s17 + 46;
  const tapped = f >= tapAt;
  const ripple = clamp((f - tapAt) / 16);
  const hp = sumHops(f, [[tapAt + 4, 70, 18]]);
  const motion = (fr: number) => ({ x, y: FLOOR - sumHops(fr, [[tapAt + 4, 70, 18]]).lift });
  return (
    <>
      {shieldS > 0.01 && f < T.s17 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: x + 220, top: 960 + bob(f, 80, 5, 50), overflow: "visible" }}>
          <g transform={`scale(${shieldS * (1 - ramp(f, T.s16, 8))}) rotate(${sway(f, 81, 4, 60)})`}>
            <path d="M0,-80 L64,-56 L64,6 C64,48 32,72 0,86 C-32,72 -64,48 -64,6 L-64,-56 Z" fill={P.b600} />
            <text y={6} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={78} fill={P.white}>
              ?
            </text>
          </g>
        </svg>
      ) : null}
      {cS > 0.01 ? (
        <div
          style={{
            position: "absolute",
            left: x,
            top: 740 + bob(f, 82, 4, 60),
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
          <span style={{ fontWeight: 900, fontSize: 46, color: P.ink, letterSpacing: "-0.03em", minWidth: 250 }}>
            {typed.slice(0, nType)}
            <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0, color: P.b600 }}>|</span>
          </span>
        </div>
      ) : null}
      {fS > 0.01 ? (
        <div style={{ position: "absolute", left: x, top: 740 + bob(f, 83, 4, 60), transform: `translate(-50%,-50%) scale(${fS * (tapped && f - tapAt < 6 ? 0.92 : 1)})` }}>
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
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 200, height: 200, marginLeft: -100, marginTop: -100, borderRadius: "50%", border: `6px solid ${P.b400}`, transform: `scale(${0.3 + ripple * 1.6})`, opacity: 1 - ripple }} />
          ) : null}
          {between(f, tapAt - 16, tapAt + 14) ? (
            <div style={{ position: "absolute", left: "62%", top: lerp(160, 40, ramp(f, tapAt - 16, 14, easeOut)), width: 54, height: 54, borderRadius: "50%", background: P.ink, opacity: 0.85 * fadeWin(f, tapAt - 16, tapAt + 14, 4) }} />
          ) : null}
        </div>
      ) : null}
      <Mascot
        x={x}
        y={FLOOR}
        h={340}
        seed={1}
        motion={motion}
        outfit={outfit}
        outfitPuff={puff}
        stickers={st}
        lift={hp.lift}
        squash={hp.squash}
        look={f < T.s15 + 4 ? { x: 0, y: -0.2 } : f < T.s15 + 50 ? { x: 0, y: 1 } : { x: 0, y: -0.1 }}
        armUp={f >= T.s15 + 2 && f < T.s15 + 50 ? 0.6 : 0}
        tilt={between(f, T.s15 + 52, T.s16 + 10) ? 8 : 0}
        wave={f >= T.s17 + 18 ? 1 : 0}
        happy={f >= tapAt + 2 ? 1 : 0}
        emote={f < T.s17 ? "?" : f >= tapAt ? "heart" : undefined}
        emoteT={f < T.s17 ? f - (T.s15 + 56) : f - (tapAt + 4)}
      />
    </>
  );
};

// 출처 (바닥 띠 위 작은 글씨)
const Notes: React.FC<{ f: number; floorY: number }> = ({ f, floorY }) => {
  const a = fadeWin(f, T.s4 + 6, T.s6, 10);
  const b = fadeWin(f, T.s8 + 6, T.s11, 10);
  const style: React.CSSProperties = { position: "absolute", left: 60, top: floorY + 40, fontFamily: FONT_FAMILY, fontWeight: 500, fontSize: 22, color: P.b300 };
  return (
    <>
      <div style={{ ...style, opacity: a * 0.9 }}>2027학년도 수능(2026.11.19) 단추 스티커 시행 — 언론 보도 종합</div>
      <div style={{ ...style, opacity: b * 0.9 }}>경기 용인 시험장 카메라·이어폰 소지 수험생 적발, 경찰 수사 중 (2026.11 보도)</div>
    </>
  );
};

const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={90} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);

const Sounds: React.FC<{ vo?: string; bgm?: string; bgmLp?: string }> = ({ vo, bgm, bgmLp }) => {
  const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const base = vo ? 0.22 : 0.42;
  const quietA = T.s11 - 6;
  const quietB = T.s14 - 4;
  return (
    <>
      {bgm ? (
        <Audio
          src={staticFile(bgm)}
          volume={(fr) =>
            interpolate(fr, [0, 6, quietA, quietA + 24, quietB, quietB + 20, SN_DURATION - 36, SN_DURATION - 1], [0, base, base, 0.02, 0.02, base, base, 0], cl)
          }
        />
      ) : null}
      {bgmLp ? (
        <Audio src={staticFile(bgmLp)} volume={(fr) => interpolate(fr, [quietA, quietA + 24, quietB, quietB + 20], [0, base * 0.85, base * 0.85, 0], cl)} />
      ) : null}
      {vo ? <Audio src={staticFile(vo)} /> : null}
      {/* 장면 0 */}
      <Sfx at={4} src="premium/sub.wav" v={0.45} />
      <Sfx at={10} src="sfx/riser.wav" v={0.25} />
      <Sfx at={30} src="sfx/whoosh.wav" v={0.2} />
      <Sfx at={60} src="sfx/impact.wav" v={0.3} />
      <Sfx at={66} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.s2 + 10} src="sfx/swipe.wav" v={0.35} />
      <Sfx at={T.s2 + 30} src="trust/thud.wav" v={0.4} />
      <Sfx at={T.s2 + 38} src="sfx/ding.wav" v={0.35} />
      <Sfx at={T.s3} src="premium/air.wav" v={0.45} />
      <Sfx at={T.s3 + 12} src="sfx/pop.wav" v={0.35} />
      <Sfx at={T.s3 + 24} src="sfx/glitch.wav" v={0.3} />
      {[36, 44, 52, 60, 68, 76].map((t) => (
        <Sfx key={`m${t}`} at={T.s3 + t} src="trust/tick.wav" v={0.3} />
      ))}
      <Sfx at={T.s3 + 48} src="sfx/bass-drop.wav" v={0.3} />
      {/* 장면 1 */}
      <Sfx at={T.s4} src="premium/swoosh.wav" v={0.45} />
      {[0, 1, 2].flatMap((i) => [0, 8, 16].map((d) => <Sfx key={`st${i}${d}`} at={T.s4 + 22 + i * 30 + d} src="trust/tok.wav" v={0.45} />))}
      <Sfx at={T.s5 + 6} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.s5 + 18} src="trust/shutter.wav" v={0.6} />
      <Sfx at={T.s5 + 48} src="trust/thud.wav" v={0.5} />
      {/* 장면 2 */}
      <Sfx at={T.s6} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.s6 + 24} src="premium/air.wav" v={0.4} />
      <Sfx at={T.s7 + 30} src="premium/shimmer.wav" v={0.45} />
      <Sfx at={T.s7 + 32} src="sfx/whoosh.wav" v={0.3} />
      <Sfx at={T.s7 + 56} src="sfx/sparkle.wav" v={0.35} />
      {/* 장면 3 */}
      <Sfx at={T.s8} src="premium/swoosh.wav" v={0.45} />
      <Sfx at={T.s8 + 18} src="trust/thud.wav" v={0.55} />
      <Sfx at={T.s9} src="sfx/whoosh-low.wav" v={0.35} />
      <Sfx at={T.s9 + 22} src="premium/switch.wav" v={0.5} />
      <Sfx at={T.s9 + 30} src="trust/shutter.wav" v={0.45} />
      <Sfx at={T.s9 + 64} src="sfx/impact.wav" v={0.55} />
      <Sfx at={T.s9 + 68} src="trust/thud.wav" v={0.6} />
      <Sfx at={T.s10 + 4} src="sfx/whoosh-low.wav" v={0.3} />
      <Sfx at={T.s10 + 44} src="sfx/swipe.wav" v={0.35} />
      <Sfx at={T.s10 + 58} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.s10 + 74} src="sfx/pop.wav" v={0.4} />
      {/* 장면 4: 조용히 */}
      <Sfx at={T.s11} src="trust/roomtone.wav" v={0.35} />
      <Sfx at={T.s12 + 2} src="premium/sub.wav" v={0.55} />
      <Sfx at={T.s12 + 4} src="sfx/whoosh-low.wav" v={0.3} />
      <Sfx at={T.s13 + 20} src="premium/glass.wav" v={0.35} />
      {/* 장면 5 */}
      <Sfx at={T.s14} src="premium/swoosh.wav" v={0.4} />
      <Sfx at={T.s14 + 30} src="premium/shimmer.wav" v={0.4} />
      {[6, 22, 38].map((t) => (
        <Sfx key={`ss${t}`} at={T.s15 + t + 6} src="trust/tok.wav" v={0.5} />
      ))}
      <Sfx at={T.s15 + 60} src="sfx/pop.wav" v={0.4} />
      <Sfx at={T.s16 + 4} src="trust/notify.wav" v={0.45} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Sfx key={`ty${i}`} at={T.s16 + 14 + i * 5} src="trust/keys.wav" v={0.1} />
      ))}
      <Sfx at={T.s17 + 8} src="sfx/pop.wav" v={0.45} />
      <Sfx at={T.s17 + 46} src="sfx/click.wav" v={0.6} />
      <Sfx at={T.s17 + 48} src="premium/shimmer.wav" v={0.45} />
      <Sfx at={T.s17 + 50} src="sfx/sparkle.wav" v={0.35} />
    </>
  );
};

export const SuneungReel: React.FC<{ vo?: string; bgm?: string; bgmLp?: string }> = ({ vo, bgm = "trust/bgm_suneung.mp3", bgmLp = "trust/bgm_suneung_lp.mp3" }) => {
  const f = useCurrentFrame();
  const c = camAt(f);
  const prev = camAt(f - 1);
  const cx = c.x + Math.sin(f / 97) * 6;
  const z = c.z * (1 + Math.sin(f / 131) * 0.006);
  const fy = c.y;
  const floorY = (FLOOR - fy) * z + FLOOR;
  const vel = Math.abs(c.x - prev.x) * c.z;
  const blurX = vel > 48 ? Math.min(18, (vel - 48) * 0.22) : 0;
  const view = { l: cx - 540 / z - 700, r: cx + 540 / z + 700 };
  const vis = (a: number, b: number) => b > view.l && a < view.r;
  const dim = ramp(f, T.s11 - 6, 24) * (1 - ramp(f, T.s14 - 4, 20));

  return (
    <AbsoluteFill style={{ background: P.paper, overflow: "hidden" }}>
      <Backdrop camX={cx} zoom={z} floorY={floorY} dim={dim} />
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <filter id="mblur2" x="-10%" y="0%" width="120%" height="100%">
            <feGaussianBlur stdDeviation={`${blurX} 0`} />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: blurX > 0.5 ? "url(#mblur2)" : undefined }}>
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(540px, ${FLOOR}px) scale(${z}) translate(${-cx}px, ${-fy}px)` }}>
          {vis(-200, 1300) ? <Station0 f={f} /> : null}
          {vis(1200, 2700) ? <Station1 f={f} /> : null}
          {vis(2700, 3900) ? <Station2 f={f} /> : null}
          {vis(4000, 6300) ? <Station3 f={f} /> : null}
          {vis(6100, 7300) ? <Station4 f={f} /> : null}
          {vis(7500, 8700) ? <Station5 f={f} /> : null}
        </div>
      </AbsoluteFill>
      <ButtonInset f={f} />
      <Notes f={f} floorY={floorY} />
      {SN_BEATS.map((b) => (
        <Kinetic key={b.id} beat={b} start={STARTS[b.id]} speak={b.speak ?? 0.72} />
      ))}
      <PaperGrain />
      <Sounds vo={vo} bgm={bgm} bgmLp={bgmLp} />
    </AbsoluteFill>
  );
};

