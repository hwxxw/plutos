import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Cam, Card, FX, Sfx } from "./BuffettReel";
import { KLine, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { Calendar, Col, Envelope, Label, Note, PH, SHADOW, Stamp, Step } from "./StalkStills";
import VO from "./stalk_vo.json";
import { P, clamp, pop, ramp } from "./theme";

// 세종 중학교 흉기 사건 숏폼 약 63초. 정지 이미지 10장(StalkStills)을 내레이션 한 줄씩에 맞춰 움직인다.
// 무거운 소식이라 전환은 종이색으로 잠깐 가라앉는 페이드, 효과음은 최소한으로.
const L = VO.lines;
const LEAD = 10;
export const STALK_DURATION = VO.duration;
const from = (i: number) => (i === 0 ? 0 : L[i].from - LEAD);
const to = (i: number) => (i === L.length - 1 ? VO.duration : L[i + 1].from - LEAD);

const cue = (i: number, phrase: string) => {
  const s = L[i].chars.map((c) => c[0]).join("");
  const k = s.indexOf(phrase);
  if (k < 0) throw new Error(`cue not found: ${i} ${phrase}`);
  return (L[i].chars[k][1] as number) - from(i);
};

const txt = (i: number, lines: KLine[], top = 230) => {
  const l = L[i];
  const S = l.speak - from(i);
  const D = to(i) - from(i) - S - 8;
  const sp = clamp(((l.end - l.speak) / D) * 0.85, 0.3, 0.9);
  return <Kinetic beat={{ id: `s${i}`, dur: D, lines }} start={S} top={top} speak={sp} />;
};

// 아래에서 살며시 올라오며 나타난다.
const Rise: React.FC<{ at: number; dist?: number; children: React.ReactNode }> = ({ at, dist = 70, children }) => {
  const f = useCurrentFrame();
  const k = ramp(f, at, 16);
  return <AbsoluteFill style={{ opacity: k, transform: `translateY(${(1 - k) * dist}px)` }}>{children}</AbsoluteFill>;
};

// 장면 사이: 종이색으로 잠깐 가라앉았다 떠오른다.
const FadeIn: React.FC = () => {
  const f = useCurrentFrame();
  if (f > 10) return null;
  return <AbsoluteFill style={{ background: P.paper, opacity: 1 - ramp(f, 0, 10) }} />;
};

const S0: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Cam z={[1, 1.06]} dur={to(0) - from(0)}>
        <Rise at={0}>
          <Card src={PH("hallway")} x={150} y={1010} w={860} h={640} rot={4} o={0.9} seed={2} />
        </Rise>
        <Rise at={6}>
          <Card src={PH("crime_tape")} x={60} y={820} w={820} h={560} rot={-3} seed={0} />
        </Rise>
      </Cam>
      <div style={{ position: "absolute", left: 76, top: 220, opacity: ramp(f, 0, 8) }}>
        <Label x={0} y={0} text="세종 중학교 흉기 사건" size={40} />
      </div>
      <div style={{ position: "absolute", left: 76, top: 330, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 150, letterSpacing: -5, lineHeight: 1.05, color: P.ink, whiteSpace: "nowrap" }}>
        <span style={{ display: "inline-block", opacity: ramp(f, 4, 10), transform: `translateY(${(1 - ramp(f, 4, 10)) * 30}px)` }}>파면</span>
        <br />
        <span style={{ display: "inline-block", color: P.b600, opacity: ramp(f, 14, 10), transform: `translateY(${(1 - ramp(f, 14, 10)) * 30}px)` }}>일주일 만에</span>
      </div>
      <div style={{ position: "absolute", left: 80, top: 670, fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: 46, color: P.b800, whiteSpace: "nowrap", opacity: ramp(f, 34, 12) }}>
        교직원 1명 사망 · 보건교사 중상
      </div>
    </>
  );
};

const S1: React.FC = () => {
  const f = useCurrentFrame();
  const c = cue(1, "일주일");
  return (
    <>
      <Cam z={[1.04, 1]} dur={to(1) - from(1)}>
        <Rise at={0}>
          <Card src={PH("crime_tape")} x={330} y={1200} w={700} h={470} rot={6} o={0.8} seed={1} />
        </Rise>
        <Rise at={4}>
          <Calendar k={ramp(f, c, 40, (t) => t)} />
        </Rise>
      </Cam>
      {txt(1, [
        { t: "*일주일 만에*", k: "h" },
        { t: "안타까운 사건이", k: "h" },
        { t: "발생했습니다.", k: "l" },
      ])}
    </>
  );
};

const S2: React.FC = () => {
  const f = useCurrentFrame();
  const cD = cue(2, "숨지고");
  const cN = cue(2, "보건교사");
  const D = to(2) - from(2);
  return (
    <>
      <Cam z={[1, 1.1]} dur={D}>
        <Rise at={0}>
          <Card src={PH("hallway")} x={80} y={880} w={920} h={700} rot={1.5} seed={3} />
        </Rise>
        <div style={{ opacity: pop(f, cD - 4) }}>
          <Label x={120} y={920} text="교직원 1명 사망" />
        </div>
        <div style={{ opacity: pop(f, cN) }}>
          <Label x={120} y={1020} text="보건교사 중상" dark={false} />
        </div>
      </Cam>
      <Note y={1640} text="삼가 고인의 명복을 빕니다." color={P.b800} o={ramp(f, D - 80, 30)} />
      {txt(2, [
        { t: "11월 30일, 세종의 한 중학교", k: "l" },
        { t: "교직원 한 명이 *숨지고*", k: "h" },
        { t: "보건교사가 중상을 입었습니다.", k: "h" },
      ])}
    </>
  );
};

const S3: React.FC = () => {
  const f = useCurrentFrame();
  const c9 = cue(3, "9월");
  const cS = cue(3, "스토킹");
  const c23 = cue(3, "23일");
  const cEnd = cue(3, "23일") + 18;
  return (
    <>
      <div style={{ position: "absolute", left: 146, top: 960, width: 8, height: 470 * ramp(f, c9 - 6, Math.max(20, cEnd - c9)), background: P.b300, borderRadius: 4 }} />
      <Step y={900} date="9월" text="스토킹 혐의 약식기소" k={ramp(f, c9 - 4, 14)} />
      <Step y={1110} date="11.23" text="교육청 파면" k={ramp(f, c23 - 4, 14)} />
      <Step y={1320} date="11.30" text="학교에서 흉기 범행" hot k={ramp(f, cEnd, 14)} />
      <Envelope x={760} y={760} rot={10 + Math.sin(f / 30) * 2} s={0.95} o={ramp(f, cS, 12)} />
      <Envelope x={820} y={830} rot={-6 + Math.sin(f / 26 + 1) * 2} s={0.8} o={ramp(f, cS + 6, 12)} />
      <Note y={1520} text="스토킹 혐의: 원치 않는 편지 등 연락 (보도 기준)" o={ramp(f, cS + 10, 16)} />
      <Sfx at={c9 - 4} src={FX.select} v={0.12} />
      <Sfx at={c23 - 4} src={FX.select} v={0.12} />
      <Sfx at={cEnd} src={FX.click} v={0.16} />
      {txt(3, [
        { t: "피의자는 전직 세종시교육청 공무원", k: "l" },
        { t: "9월 스토킹 혐의 *약식기소*,", k: "h" },
        { t: "11월 23일 *파면*", k: "h" },
      ])}
    </>
  );
};

const S4: React.FC = () => {
  const f = useCurrentFrame();
  const c = cue(4, "구속영장");
  const k = ramp(f, c - 4, 8);
  return (
    <>
      <Cam z={[1, 1.07]} x={[0, -20]} dur={to(4) - from(4)}>
        <Rise at={0}>
          <Card src={PH("gavel")} x={80} y={880} w={920} h={690} rot={-1.5} seed={6} />
        </Rise>
        <Stamp x={120} y={930} s={1.5 - 0.5 * k} o={k} />
      </Cam>
      <Sfx at={c + 3} src="trust/thud.wav" v={0.35} />
      {txt(4, [
        { t: "그리고 오늘 12월 2일,", k: "l" },
        { t: "법원은 *구속영장*을", k: "h" },
        { t: "발부했습니다.", k: "h" },
      ])}
    </>
  );
};

const S5: React.FC = () => {
  const f = useCurrentFrame();
  const c = cue(5, "질문");
  return (
    <>
      <Cam z={[1, 1.12]} dur={to(5) - from(5)}>
        <Rise at={0}>
          <Card src={PH("classroom")} x={70} y={860} w={940} h={720} rot={1} seed={4} />
        </Rise>
        <div
          style={{
            position: "absolute",
            left: 640,
            top: 900,
            fontFamily: FONT_FAMILY,
            fontWeight: 900,
            fontSize: 420,
            lineHeight: 1,
            color: P.paperHi,
            opacity: 0.92 * clamp(pop(f, c - 4)),
            transform: `scale(${pop(f, c - 4)}) rotate(${Math.sin(f / 22) * 3}deg)`,
            textShadow: "0 16px 30px rgba(12,27,76,0.45)",
          }}
        >
          ?
        </div>
      </Cam>
      <Sfx at={c - 4} src={FX.pop} v={0.14} />
      {txt(5, [
        { t: "이번 사건은", k: "l" },
        { t: "우리 사회에", k: "h" },
        { t: "*중요한 질문*을 던집니다.", k: "h" },
      ])}
    </>
  );
};

const S6: React.FC = () => {
  const f = useCurrentFrame();
  const cV = cue(6, "피해자");
  const cA = cue(6, "주변");
  const cQ = cue(6, "보장");
  const flu = cue(6, "안전") - 10;
  const rings = [
    { r: 330, c: P.b100, o: 0.9, at: cA + 6 },
    { r: 210, c: P.b300, o: 0.95, at: cA },
    { r: 110, c: P.b600, o: 1, at: cV - 4 },
  ];
  const fx = 1200 - 285 * ramp(f, flu, 18);
  return (
    <>
      <Rise at={0}>
        <Card src={PH("classroom_side")} x={80} y={860} w={920} h={720} rot={-1} o={0.55} seed={7} />
      </Rise>
      {rings.map((ring, i) => {
        const s = pop(f, ring.at);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 540 - ring.r,
              top: 1220 - ring.r,
              width: ring.r * 2,
              height: ring.r * 2,
              borderRadius: ring.r,
              background: ring.c,
              opacity: ring.o * clamp(s),
              transform: `scale(${s})`,
              boxShadow: "0 10px 24px rgba(12,27,76,0.18)",
            }}
          />
        );
      })}
      <div style={{ position: "absolute", left: 340, top: 1190, width: 400, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 48, color: P.white, opacity: ramp(f, cV, 10) }}>피해자</div>
      <div style={{ position: "absolute", left: 240, top: 1050, width: 600, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 38, color: P.ink, opacity: ramp(f, cA + 4, 10) }}>동료</div>
      <div style={{ position: "absolute", left: 240, top: 922, width: 600, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 38, color: P.b800, opacity: ramp(f, cA + 10, 10) }}>주변 사람들</div>
      <div style={{ opacity: pop(f, cQ) }}>
        <Label x={300} y={1580} text="처벌만으로 충분할까?" />
      </div>
      {/* 중간에 한 번, 오른쪽 아래에서 도식을 올려다보며 고민하는 반응 */}
      <Mascot x={fx} y={1690} h={270} seed={5} turn={-0.35} look={{ x: -0.8, y: -0.6 }} wide={0.5} emote="?" emoteT={f - (flu + 22)} />
      <Sfx at={flu + 22} src={FX.pop} v={0.14} />
      {txt(6, [
        { t: "가해자를 처벌하는 것만으로", k: "l" },
        { t: "피해자와 주변 사람들의", k: "h" },
        { t: "*안전*을 보장할 수 있을까요?", k: "h" },
      ])}
    </>
  );
};

const S7: React.FC = () => {
  const f = useCurrentFrame();
  const cP = cue(7, "처벌");
  const cB = cue(7, "사전에");
  const cS = cue(7, "제도");
  const eq = pop(f, cue(7, "만큼") - 2);
  return (
    <>
      <Col x={70} head="처벌" items={["수사", "기소", "재판"]} k={ramp(f, cP - 6, 16)} />
      <Col x={570} head="예방" items={["위험 파악", "피해자 보호", "접근 차단"]} hot k={ramp(f, cB - 4, 16)} />
      <div
        style={{
          position: "absolute",
          left: 478,
          top: 1130,
          width: 124,
          height: 124,
          borderRadius: 62,
          background: P.ink,
          color: P.white,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: FONT_FAMILY,
          fontWeight: 900,
          fontSize: 56,
          boxShadow: "0 10px 20px rgba(12,27,76,0.3)",
          opacity: clamp(eq),
          transform: `scale(${eq})`,
        }}
      >
        =
      </div>
      <Note y={1550} text="예) 접근금지 · 위치추적 전자장치 같은 잠정조치" color={P.b800} o={ramp(f, cS, 14)} />
      <Sfx at={cB - 4} src={FX.select} v={0.12} />
      {txt(7, [
        { t: "범죄가 발생한 뒤의 처벌만큼", k: "l" },
        { t: "*사전에* 위험을 파악하고", k: "h" },
        { t: "피해자를 보호하는 제도", k: "h" },
      ])}
    </>
  );
};

const S8: React.FC = () => {
  const f = useCurrentFrame();
  const c = cue(8, "생각");
  const b = pop(f, c - 6);
  return (
    <>
      <Cam z={[1, 1.08]} x={[0, 20]} dur={to(8) - from(8)}>
        <Rise at={0}>
          <Card src={PH("corridor_doors")} x={110} y={860} w={720} h={720} rot={-2} seed={5} />
        </Rise>
      </Cam>
      <div style={{ position: "absolute", left: 600, top: 1300, width: 400, height: 190, filter: SHADOW, opacity: clamp(b), transform: `scale(${b})`, transformOrigin: "20% 100%" }}>
        <svg viewBox="0 0 400 190" style={{ width: "100%", height: "100%" }}>
          <path d="M30 0 H370 Q400 0 400 30 V130 Q400 160 370 160 H120 L70 190 L80 160 H30 Q0 160 0 130 V30 Q0 0 30 0 Z" fill={P.b600} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={150 + i * 50} cy={80 - Math.max(0, Math.sin((f - c) / 5 - i * 0.9)) * 12} r={16} fill={P.white} />
          ))}
        </svg>
      </div>
      <Note y={1640} text="댓글로 의견을 남겨 주세요" color={P.b800} o={ramp(f, c + 10, 14)} />
      <Sfx at={c - 6} src={FX.select} v={0.12} />
      {txt(8, [
        { t: "여러분은 스토킹 범죄를 예방하기 위해", k: "l" },
        { t: "어떤 *제도적 변화*가", k: "h" },
        { t: "필요하다고 생각하시나요?", k: "h" },
      ])}
    </>
  );
};

const S9: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {txt(9, [
        { t: "우리 사회의 이야기를 전하는", k: "l" },
        { t: "*플루토스*였습니다.", k: "h" },
      ], 520)}
      <div style={{ position: "absolute", inset: 0, opacity: ramp(f, 4, 14), transform: `translateY(${(1 - ramp(f, 4, 14)) * 40}px)` }}>
        <Mascot x={540} y={1480} h={420} seed={4} turn={0.3} look={{ x: 0.2, y: -0.3 }} />
      </div>
      <Note y={1640} text="사진: Wikimedia Commons (퍼블릭 도메인 · CC0)" o={ramp(f, 20, 14)} />
    </>
  );
};

const SCENES = [S0, S1, S2, S3, S4, S5, S6, S7, S8, S9];
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const D = VO.duration;

export const StalkReel: React.FC<{ bgm?: string }> = ({ bgm = "trust/bgm_stalk.mp3" }) => (
  <AbsoluteFill>
    <Backdrop camX={0} zoom={1} floorY={1920} dim={0.6} />
    {SCENES.map((C, i) => (
      <Sequence key={i} from={from(i)} durationInFrames={to(i) - from(i)}>
        <C />
        {i > 0 ? <FadeIn /> : null}
      </Sequence>
    ))}
    {L.map((l, i) => (
      <Sequence key={`vo${i}`} from={l.from} durationInFrames={l.cut}>
        <Audio src={staticFile(l.src)} />
      </Sequence>
    ))}
    <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 24, D - 70, D - 2], [0, 0.3, 0.3, 0], cl)} />
    <PaperGrain />
  </AbsoluteFill>
);
