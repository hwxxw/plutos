import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { KLine, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { P } from "./theme";

// 세종 중학교 흉기 사건 — 정지 이미지 10장(프레임 0 = 표지, 1~9 = 대본 문장).
// 실제 인물·학교 사진은 쓰지 않는다. 사진은 모두 퍼블릭 도메인 또는 CC0 (public/blue/photos/CREDITS.md).
export const STALK_COUNT = 10;

export const SHADOW = "drop-shadow(0 16px 20px rgba(12,27,76,0.30)) drop-shadow(0 2px 3px rgba(12,27,76,0.2))";
export const PH = (n: string) => `blue/photos/stalk/${n}.png`;

// 대본 문장을 다 나온 상태로 고정한다.
const K = (lines: KLine[], top = 230) => <Kinetic beat={{ id: "k", dur: 1000, lines }} start={-200} top={top} speak={0.05} />;

const Card: React.FC<{ src: string; x: number; y: number; w: number; h: number; rot?: number; o?: number; pos?: string }> = ({ src, x, y, w, h, rot = 0, o = 1, pos = "50% 50%" }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)`, opacity: o, background: P.paperHi, padding: 12, boxSizing: "border-box", filter: SHADOW }}>
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
      <Img src={staticFile(src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: pos, transform: "scale(1.06)" }} />
    </div>
  </div>
);

export const Label: React.FC<{ x: number; y: number; text: string; dark?: boolean; size?: number; rot?: number }> = ({ x, y, text, dark = true, size = 42, rot = 0 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      padding: "12px 24px",
      borderRadius: 14,
      background: dark ? P.ink : P.paperHi,
      color: dark ? P.white : P.ink,
      fontFamily: FONT_FAMILY,
      fontWeight: 900,
      fontSize: size,
      whiteSpace: "nowrap",
      transform: `rotate(${rot}deg)`,
      boxShadow: "0 10px 20px rgba(12,27,76,0.25)",
    }}
  >
    {text}
  </div>
);

export const Note: React.FC<{ y: number; text: string; color?: string; o?: number }> = ({ y, text, color = P.inkSoft, o = 1 }) => (
  <div style={{ position: "absolute", left: 0, width: 1080, top: y, opacity: o, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 600, fontSize: 30, color }}>{text}</div>
);

// ── 0. 표지 ──
const Cover: React.FC = () => (
  <>
    <Card src={PH("hallway")} x={150} y={1010} w={860} h={640} rot={4} o={0.9} />
    <Card src={PH("crime_tape")} x={60} y={820} w={820} h={560} rot={-3} />
    <div style={{ position: "absolute", left: 76, top: 220 }}>
      <Label x={0} y={0} text="세종 중학교 흉기 사건" size={40} />
    </div>
    <div style={{ position: "absolute", left: 76, top: 330, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 150, letterSpacing: -5, lineHeight: 1.05, color: P.ink, whiteSpace: "nowrap" }}>
      파면
      <br />
      <span style={{ color: P.b600 }}>일주일 만에</span>
    </div>
    <div style={{ position: "absolute", left: 80, top: 670, fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: 46, color: P.b800, whiteSpace: "nowrap" }}>
      교직원 1명 사망 · 보건교사 중상
    </div>
  </>
);

// ── 1 ──
const S1: React.FC = () => (
  <>
    {K([
      { t: "스토킹 혐의로 파면된 공무원,", k: "l" },
      { t: "*일주일 만에*", k: "h" },
      { t: "안타까운 사건이 발생했습니다.", k: "h" },
    ])}
    <Card src={PH("crime_tape")} x={330} y={1200} w={700} h={470} rot={6} o={0.8} />
    <Calendar />
  </>
);

// 2026년 11월 달력(일요일 시작): 23일 파면, 30일 사건 — 같은 열, 정확히 일주일.
export const Calendar: React.FC<{ k?: number }> = ({ k = 1 }) => {
  const X = 90, Y = 840, W = 820, CW = (W - 60) / 7, CH = 112, TOP = 150;
  const GRID = TOP + 60 + 5 * CH;
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const cell = (d: number) => {
    const i = d - 1; // 11월 1일 = 일요일
    return { cx: X + 30 + (i % 7) * CW + CW / 2, cy: Y + TOP + 60 + Math.floor(i / 7) * CH + CH / 2 };
  };
  const a = cell(23), b = cell(30);
  const bx = a.cx - 64;
  const k1 = Math.min(1, Math.max(0, k * 3)), k2 = Math.min(1, Math.max(0, k * 3 - 1)), k3 = Math.min(1, Math.max(0, k * 3 - 2));
  return (
    <>
      <div style={{ position: "absolute", left: X, top: Y, width: W, height: GRID + 110, background: P.paperHi, borderRadius: 24, filter: SHADOW }} />
      <div style={{ position: "absolute", left: X + 40, top: Y + 40, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 60, color: P.ink }}>
        11월 <span style={{ fontWeight: 600, fontSize: 40, color: P.inkSoft }}>2026</span>
      </div>
      {days.map((d, i) => (
        <div key={d} style={{ position: "absolute", left: X + 30 + i * CW, top: Y + TOP, width: CW, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: 30, color: P.inkSoft }}>
          {d}
        </div>
      ))}
      {Array.from({ length: 30 }, (_, k) => {
        const d = k + 1;
        const c = cell(d);
        const hot = d === 30;
        const mark = d === 23;
        return (
          <React.Fragment key={d}>
            {hot || mark ? (
              <div style={{ position: "absolute", left: c.cx - 44, top: c.cy - 44, width: 88, height: 88, borderRadius: 44, background: hot ? P.ink : "transparent", border: hot ? "none" : `7px solid ${P.b600}`, boxSizing: "border-box", opacity: hot ? k3 : k1, transform: `scale(${hot ? 0.6 + 0.4 * k3 : 0.6 + 0.4 * k1})` }} />
            ) : null}
            <div style={{ position: "absolute", left: c.cx - 50, top: c.cy - 24, width: 100, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: hot || mark ? 900 : 600, fontSize: 40, lineHeight: "48px", color: hot && k3 > 0.5 ? P.white : mark && k1 > 0.5 ? P.b600 : P.ink }}>
              {d}
            </div>
          </React.Fragment>
        );
      })}
      <svg style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, overflow: "visible", opacity: k2 > 0 ? 1 : 0 }}>
        <path pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - k2)} d={`M${a.cx - 46} ${a.cy + 14} Q ${bx - 8} ${(a.cy + b.cy) / 2} ${b.cx - 50} ${b.cy - 12}`} fill="none" stroke={P.b600} strokeWidth={7} strokeLinecap="round" />
        <path d={`M${b.cx - 72} ${b.cy - 22} L${b.cx - 50} ${b.cy - 12} L${b.cx - 62} ${b.cy + 8}`} fill="none" stroke={P.b600} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={k2 > 0.95 ? 1 : 0} />
      </svg>
      <div style={{ opacity: k3, transform: `translateX(${(1 - k3) * 30}px)` }}>
        <Label x={b.cx + 90} y={b.cy - 36} text="파면 7일 만에" size={38} />
      </div>
      <div style={{ position: "absolute", left: X + 40, top: Y + GRID + 24, display: "flex", gap: 40, alignItems: "center", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 32, color: P.ink }}>
        <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ width: 30, height: 30, borderRadius: 15, border: `6px solid ${P.b600}`, boxSizing: "border-box" }} />
          파면
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ width: 30, height: 30, borderRadius: 15, background: P.ink }} />
          사건 발생
        </span>
      </div>
    </>
  );
};

// ── 2 ──
const S2: React.FC = () => (
  <>
    {K([
      { t: "11월 30일, 세종의 한 중학교", k: "l" },
      { t: "교직원 한 명이 *숨지고*", k: "h" },
      { t: "보건교사가 중상을 입었습니다.", k: "h" },
    ])}
    <Card src={PH("hallway")} x={80} y={880} w={920} h={700} rot={1.5} />
    <Label x={120} y={920} text="교직원 1명 사망" />
    <Label x={120} y={1020} text="보건교사 중상" dark={false} />
    <Note y={1640} text="삼가 고인의 명복을 빕니다." color={P.b800} />
  </>
);

// ── 3: 타임라인 ──
export const Step: React.FC<{ y: number; date: string; text: string; hot?: boolean; k?: number }> = ({ y, date, text, hot, k = 1 }) => (
  <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, k * 1.5), transform: `translateX(${(1 - k) * -60}px)` }}>
    <div style={{ position: "absolute", left: 128, top: y + 38, width: 44, height: 44, borderRadius: 22, background: hot ? P.b600 : P.paperHi, border: `8px solid ${hot ? P.b600 : P.b400}`, boxSizing: "border-box" }} />
    <div
      style={{
        position: "absolute",
        left: 210,
        top: y,
        width: 640,
        height: 120,
        borderRadius: 20,
        background: hot ? P.ink : P.paperHi,
        boxShadow: "0 12px 24px rgba(12,27,76,0.2)",
        display: "flex",
        alignItems: "center",
        gap: 28,
        padding: "0 32px",
        boxSizing: "border-box",
        fontFamily: FONT_FAMILY,
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ fontWeight: 900, fontSize: 44, color: hot ? P.b300 : P.b600 }}>{date}</span>
      <span style={{ fontWeight: 800, fontSize: 42, color: hot ? P.white : P.ink }}>{text}</span>
    </div>
  </div>
);

export const Envelope: React.FC<{ x: number; y: number; rot: number; s?: number; o?: number }> = ({ x, y, rot, s = 1, o = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 230 * s, height: 150 * s, transform: `rotate(${rot}deg)`, opacity: o, filter: SHADOW }}>
    <svg viewBox="0 0 230 150" style={{ width: "100%", height: "100%" }}>
      <rect x={0} y={0} width={230} height={150} rx={8} fill={P.paperHi} />
      <path d="M0 6 L115 88 L230 6" fill="none" stroke={P.b400} strokeWidth={6} strokeLinejoin="round" />
      <path d="M0 150 L88 70 M230 150 L142 70" fill="none" stroke={P.b200} strokeWidth={5} />
    </svg>
  </div>
);

const S3: React.FC = () => (
  <>
    {K([
      { t: "피의자는 전직 세종시교육청 공무원", k: "l" },
      { t: "9월 스토킹 혐의 *약식기소*,", k: "h" },
      { t: "11월 23일 *파면*", k: "h" },
    ])}
    <div style={{ position: "absolute", left: 146, top: 960, width: 8, height: 470, background: P.b300, borderRadius: 4 }} />
    <Step y={900} date="9월" text="스토킹 혐의 약식기소" />
    <Step y={1110} date="11.23" text="교육청 파면" />
    <Step y={1320} date="11.30" text="학교에서 흉기 범행" hot />
    <Envelope x={760} y={760} rot={10} s={0.95} />
    <Envelope x={820} y={830} rot={-6} s={0.8} />
    <Note y={1520} text="스토킹 혐의: 원치 않는 편지 등 연락 (보도 기준)" />
  </>
);

export const Stamp: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: 380,
      height: 380,
      borderRadius: 190,
      border: `14px solid ${P.b600}`,
      boxSizing: "border-box",
      transform: `rotate(-12deg) scale(${s})`,
      opacity: o,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      background: "rgba(250,248,243,0.88)",
      fontFamily: FONT_FAMILY,
      color: P.b600,
      boxShadow: "0 10px 24px rgba(12,27,76,0.25)",
    }}
  >
    <div style={{ fontWeight: 900, fontSize: 96, lineHeight: 1 }}>구속</div>
    <div style={{ fontWeight: 800, fontSize: 40, marginTop: 12 }}>사유: 도주 우려</div>
  </div>
);

// ── 4 ──
const S4: React.FC = () => (
  <>
    {K([
      { t: "그리고 오늘 12월 2일,", k: "l" },
      { t: "법원은 *구속영장*을", k: "h" },
      { t: "발부했습니다.", k: "h" },
    ])}
    <Card src={PH("gavel")} x={80} y={880} w={920} h={690} rot={-1.5} pos="50% 60%" />
    <Stamp x={120} y={930} />
  </>
);

// ── 5 ──
const S5: React.FC = () => (
  <>
    {K([
      { t: "이번 사건은", k: "l" },
      { t: "우리 사회에", k: "h" },
      { t: "*중요한 질문*을 던집니다.", k: "h" },
    ])}
    <Card src={PH("classroom")} x={70} y={860} w={940} h={720} rot={1} />
    <div style={{ position: "absolute", left: 640, top: 900, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 420, lineHeight: 1, color: P.paperHi, opacity: 0.92, textShadow: "0 16px 30px rgba(12,27,76,0.45)" }}>?</div>
  </>
);

// ── 6: 피해자와 주변 사람들 ──
const S6: React.FC = () => (
  <>
    {K([
      { t: "가해자를 처벌하는 것만으로", k: "l" },
      { t: "피해자와 주변 사람들의", k: "h" },
      { t: "*안전*을 보장할 수 있을까요?", k: "h" },
    ])}
    <Card src={PH("classroom_side")} x={80} y={860} w={920} h={720} rot={-1} o={0.55} />
    {[
      { r: 330, c: P.b100, o: 0.9 },
      { r: 210, c: P.b300, o: 0.95 },
      { r: 110, c: P.b600, o: 1 },
    ].map((ring, i) => (
      <div key={i} style={{ position: "absolute", left: 540 - ring.r, top: 1220 - ring.r, width: ring.r * 2, height: ring.r * 2, borderRadius: ring.r, background: ring.c, opacity: ring.o, boxShadow: "0 10px 24px rgba(12,27,76,0.18)" }} />
    ))}
    <div style={{ position: "absolute", left: 340, top: 1190, width: 400, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 48, color: P.white }}>피해자</div>
    <div style={{ position: "absolute", left: 240, top: 1050, width: 600, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 38, color: P.ink }}>동료</div>
    <div style={{ position: "absolute", left: 240, top: 922, width: 600, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 38, color: P.b800 }}>주변 사람들</div>
    <Label x={300} y={1580} text="처벌만으로 충분할까?" />
    {/* 중간에 한 번, 오른쪽 아래에서 도식을 올려다보며 고민하는 반응 */}
    <Mascot x={915} y={1690} h={270} seed={5} turn={-0.35} look={{ x: -0.8, y: -0.6 }} wide={0.5} emote="?" emoteT={30} />
  </>
);

// ── 7: 사후 처벌 vs 사전 보호 ──
export const Col: React.FC<{ x: number; head: string; items: string[]; hot?: boolean; k?: number }> = ({ x, head, items, hot, k = 1 }) => (
  <div
    style={{
      opacity: Math.min(1, k * 1.5),
      transform: `translateY(${(1 - k) * 80}px) scale(${0.92 + 0.08 * k})`,
      position: "absolute",
      left: x,
      top: 880,
      width: 440,
      height: 620,
      borderRadius: 28,
      background: hot ? P.b600 : P.paperHi,
      boxShadow: "0 16px 30px rgba(12,27,76,0.22)",
      padding: "44px 36px",
      boxSizing: "border-box",
      fontFamily: FONT_FAMILY,
      color: hot ? P.white : P.ink,
    }}
  >
    <div style={{ fontWeight: 700, fontSize: 36, color: hot ? P.b200 : P.inkSoft }}>{hot ? "범죄 전" : "범죄 후"}</div>
    <div style={{ fontWeight: 900, fontSize: 76, marginTop: 8, letterSpacing: -2 }}>{head}</div>
    <div style={{ height: 4, background: hot ? P.b400 : P.b200, margin: "28px 0" }} />
    {items.map((t) => (
      <div key={t} style={{ fontWeight: 800, fontSize: 40, marginBottom: 22, whiteSpace: "nowrap" }}>
        · {t}
      </div>
    ))}
  </div>
);

const S7: React.FC = () => (
  <>
    {K([
      { t: "범죄가 발생한 뒤의 처벌만큼", k: "l" },
      { t: "*사전에* 위험을 파악하고", k: "h" },
      { t: "피해자를 보호하는 제도", k: "h" },
    ])}
    <Col x={70} head="처벌" items={["수사", "기소", "재판"]} />
    <Col x={570} head="예방" items={["위험 파악", "피해자 보호", "접근 차단"]} hot />
    <div style={{ position: "absolute", left: 478, top: 1130, width: 124, height: 124, borderRadius: 62, background: P.ink, color: P.white, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 56, boxShadow: "0 10px 20px rgba(12,27,76,0.3)" }}>=</div>
    <Note y={1550} text="예) 접근금지 · 위치추적 전자장치 같은 잠정조치" color={P.b800} />
  </>
);

// ── 8 ──
const S8: React.FC = () => (
  <>
    {K([
      { t: "여러분은 스토킹 범죄를 예방하기 위해", k: "l" },
      { t: "어떤 *제도적 변화*가", k: "h" },
      { t: "필요하다고 생각하시나요?", k: "h" },
    ])}
    <Card src={PH("corridor_doors")} x={110} y={860} w={720} h={720} rot={-2} />
    <div style={{ position: "absolute", left: 600, top: 1300, width: 400, height: 190, filter: SHADOW }}>
      <svg viewBox="0 0 400 190" style={{ width: "100%", height: "100%" }}>
        <path d="M30 0 H370 Q400 0 400 30 V130 Q400 160 370 160 H120 L70 190 L80 160 H30 Q0 160 0 130 V30 Q0 0 30 0 Z" fill={P.b600} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={150 + i * 50} cy={80} r={16} fill={P.white} />
        ))}
      </svg>
    </div>
    <Note y={1640} text="댓글로 의견을 남겨 주세요" color={P.b800} />
  </>
);

// ── 9: 마무리 ──
const S9: React.FC = () => (
  <>
    {K(
      [
        { t: "우리 사회의 이야기를 전하는", k: "l" },
        { t: "*플루토스*였습니다.", k: "h" },
      ],
      520,
    )}
    <Mascot x={540} y={1480} h={420} seed={4} turn={0.3} look={{ x: 0.2, y: -0.3 }} />
    <Note y={1640} text="사진: Wikimedia Commons (퍼블릭 도메인 · CC0)" />
  </>
);

const SCENES = [Cover, S1, S2, S3, S4, S5, S6, S7, S8, S9];

export const StalkStills: React.FC = () => {
  const f = useCurrentFrame();
  const C = SCENES[Math.min(SCENES.length - 1, Math.max(0, f))];
  return (
    <AbsoluteFill>
      <Backdrop camX={0} zoom={1} floorY={1920} dim={0.6} />
      <C />
      <PaperGrain />
    </AbsoluteFill>
  );
};
