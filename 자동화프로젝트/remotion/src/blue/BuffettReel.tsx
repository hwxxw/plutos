import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import VO from "./buffett_vo.json";
import { KLine, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { P, clamp, pop, ramp } from "./theme";

// 버핏 뉴스 약 63초. 바닥 띠 없이 종이 위에서 사진이 나오고, 쪼개지고, 확대·축소되며 장면이 바뀐다.
const L = VO.lines;
const LEAD = 12;
export const BUFFETT_DURATION = VO.duration;
const from = (i: number) => (i === 0 ? 0 : L[i].from - LEAD);
const to = (i: number) => (i === L.length - 1 ? VO.duration : L[i + 1].from - LEAD);

// 내레이션과 같은 문장을 큰 글자로 띄운다(화면 글자 = 내레이션).
const txt = (i: number, lines: KLine[], top = 230) => {
  const l = L[i];
  const S = l.speak - from(i);
  const D = to(i) - from(i) - S - 10;
  const sp = clamp(((l.end - l.speak) / D) * 0.85, 0.3, 0.9);
  return <Kinetic beat={{ id: `s${i}`, dur: D, lines }} start={S} top={top} speak={sp} />;
};

const SHADOW = "drop-shadow(0 14px 18px rgba(12,27,76,0.28)) drop-shadow(0 2px 3px rgba(12,27,76,0.2))";

// 사진 카드: 종이 테두리 + 그림자. zoom 으로 카메라가 들어가고 나온다.
const Card: React.FC<{ src: string; x: number; y: number; w: number; h: number; rot?: number; s?: number; o?: number; zoom?: number; ox?: number; oy?: number }> = ({
  src,
  x,
  y,
  w,
  h,
  rot = 0,
  s = 1,
  o = 1,
  zoom = 1,
  ox = 50,
  oy = 50,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      transform: `rotate(${rot}deg) scale(${s})`,
      opacity: o,
      background: P.paperHi,
      padding: 12,
      boxSizing: "border-box",
      filter: SHADOW,
    }}
  >
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
      <Img
        src={staticFile(src)}
        style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})`, transformOrigin: `${ox}% ${oy}%` }}
      />
    </div>
  </div>
);

// 사진이 네 조각으로 쪼개져 엇갈려 들어온다.
const Split: React.FC<{ src: string; x: number; y: number; w: number; h: number; start: number }> = ({ src, x, y, w, h, start }) => {
  const f = useCurrentFrame();
  return (
    <>
      {[0, 1, 2, 3].map((i) => {
        const k = ramp(f, start + i * 4, 22);
        const dy = (1 - k) * (i % 2 ? -160 : 160);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + (i * w) / 4,
              top: y + dy,
              width: w / 4,
              height: h,
              overflow: "hidden",
              opacity: k,
              background: P.paperHi,
              padding: "12px 0",
              boxSizing: "border-box",
              filter: SHADOW,
            }}
          >
            <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
              <Img src={staticFile(src)} style={{ position: "absolute", left: -(i * w) / 4, top: 0, width: w, height: h - 24, objectFit: "cover" }} />
            </div>
          </div>
        );
      })}
    </>
  );
};

// 장면 전환: 파랑 띠가 가로로 지나간다.
const Sweep: React.FC = () => {
  const f = useCurrentFrame();
  if (f > 12) return null;
  return <div style={{ position: "absolute", left: -1100 + 2200 * ramp(f, 0, 12), top: 0, width: 1100, height: 1920, background: P.b600, opacity: 0.9 }} />;
};

const Tile: React.FC<{ left: number; top: number; w: number; h: number; s?: number; bg: string; color: string; text: string; size?: number }> = ({ left, top, w, h, s = 1, bg, color, text, size = 46 }) => (
  <div
    style={{
      position: "absolute",
      left,
      top,
      width: w,
      height: h,
      background: bg,
      color,
      borderRadius: 24,
      transform: `scale(${s})`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: FONT_FAMILY,
      fontWeight: 900,
      fontSize: size,
      boxShadow: "0 12px 24px rgba(12,27,76,0.22)",
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

const S0: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {txt(0, [
        { t: "주식시장에서", k: "l" },
        { t: "가장 유명했던 투자자가", k: "l" },
        { t: "세상을 떠났습니다.", k: "h" },
      ])}
      <Split src="blue/photos/buffett_full.png" x={60} y={740} w={960} h={600} start={16} />
      <Card src="blue/photos/buffett_full.png" x={60} y={740} w={960} h={600} o={0} zoom={1 + 0.06 * (f / 150)} />
    </>
  );
};

const S1: React.FC = () => {
  const f = useCurrentFrame();
  const s = pop(f, 10);
  return (
    <>
      {txt(1, [
        { t: "12월 1일,", k: "l" },
        { t: "투자의 전설 워런 버핏이", k: "l" },
        { t: "96세의 나이로 별세했습니다.", k: "h" },
      ])}
      <Card src="blue/photos/buffett_full.png" x={70} y={760} w={940} h={580} rot={-2} s={0.85 + 0.15 * s} zoom={1.25} ox={48} oy={30} />
    </>
  );
};

const S2: React.FC = () => {
  const f = useCurrentFrame();
  const hA = 60 * ramp(f, 20, 30);
  const hB = 380 * ramp(f, 30, 40);
  return (
    <>
      {txt(2, [
        { t: "그는 1965년,", k: "l" },
        { t: "경영난에 빠진 섬유회사", k: "l" },
        { t: "버크셔 해서웨이를 인수해", k: "l" },
        { t: "1조 달러가 넘는 거대 기업으로", k: "h" },
        { t: "성장시켰습니다.", k: "l" },
      ])}
      <div style={{ position: "absolute", left: 200, top: 1300, width: 700, height: 6, background: P.ink }} />
      <div style={{ position: "absolute", left: 240, top: 1300 - hA, width: 170, height: hA, background: P.b300 }} />
      <div style={{ position: "absolute", left: 600, top: 1300 - hB, width: 240, height: hB, background: P.b600 }} />
      <div style={{ position: "absolute", left: 240, top: 1300 - hA - 70, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 44, color: P.b700, opacity: ramp(f, 40, 12) }}>1965</div>
      <div style={{ position: "absolute", left: 600, top: 1300 - hB - 80, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 56, color: P.b600, opacity: ramp(f, 60, 12), whiteSpace: "nowrap" }}>1조 달러+</div>
    </>
  );
};

const S3: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {txt(3, [
        { t: "그런데 그의 투자 방식은", k: "l" },
        { t: "의외로 단순했습니다.", k: "h" },
      ])}
      <Mascot x={540} y={1560} h={420} seed={2} emote="?" emoteT={f - 40} look={{ x: 0, y: -0.9 }} armRFree={0.8} armLFree={0.8} />
    </>
  );
};

const S4: React.FC = () => {
  const f = useCurrentFrame();
  const g = ramp(f, 20, 40);
  const bars = [80, 140, 200, 280];
  return (
    <>
      {txt(4, [
        { t: "사람들이 주가가 얼마나 오를지 고민할 때,", k: "l" },
        { t: "버핏은 그 기업이 앞으로", k: "l" },
        { t: "얼마나 많은 돈을 벌 수 있을지 고민했습니다.", k: "h" },
      ])}
      <svg style={{ position: "absolute", left: 76, top: 960, width: 440, height: 300, overflow: "visible" }} viewBox="0 0 440 300">
        <path
          d="M0 240 L80 160 L150 210 L230 90 L310 150 L440 40"
          fill="none"
          stroke={P.ink}
          strokeWidth={14}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={100 * (1 - g)}
        />
      </svg>
      {bars.map((h, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 600 + i * 98,
            top: 1260 - h * ramp(f, 24 + i * 6, 20),
            width: 72,
            height: h * ramp(f, 24 + i * 6, 20),
            background: P.b600,
          }}
        />
      ))}
      <div style={{ position: "absolute", left: 76, top: 1290, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 44, color: P.ink }}>주가</div>
      <div style={{ position: "absolute", left: 600, top: 1290, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 40, color: P.ink, whiteSpace: "nowrap" }}>기업이 버는 돈</div>
    </>
  );
};

const S5: React.FC = () => {
  const f = useCurrentFrame();
  const s = pop(f, 12);
  const pills = ["이해할 수 있는 기업", "적정한 가격", "오래 기다림"];
  return (
    <>
      {txt(5, [
        { t: "자신이 이해할 수 있는 기업에 투자하고,", k: "l" },
        { t: "적정한 가격에 매수한 뒤", k: "l" },
        { t: "오랜 시간 기다렸죠.", k: "h" },
      ])}
      <Card src="blue/photos/buffett_full.png" x={60} y={900} w={460} h={300} rot={-3} s={0.8 + 0.2 * s} zoom={1.9} ox={48} oy={28} />
      {pills.map((t, i) => (
        <Tile key={i} left={580} top={920 + i * 120} w={420} h={96} s={pop(f, 20 + i * 14)} bg={i === 1 ? P.b600 : P.paperHi} color={i === 1 ? P.white : P.ink} text={t} size={38} />
      ))}
    </>
  );
};

const S6: React.FC = () => {
  const f = useCurrentFrame();
  const g = ramp(f, 30, 20);
  return (
    <>
      {txt(6, [
        { t: "수많은 투자자가", k: "l" },
        { t: "시장을 예측하려 했지만,", k: "l" },
        { t: "버핏은 기업의 가치에 집중했습니다.", k: "h" },
      ])}
      <Tile left={76} top={920} w={420} h={200} s={pop(f, 12)} bg={P.paperHi} color={P.ink} text="시장 예측" size={50} />
      <svg style={{ position: "absolute", left: 76, top: 920, width: 420, height: 200, overflow: "visible" }} viewBox="0 0 420 200">
        <line x1={30} y1={170} x2={390} y2={30} stroke={P.b600} strokeWidth={12} strokeLinecap="round" pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - g)} />
      </svg>
      <Tile left={560} top={920} w={420} h={200} s={pop(f, 26)} bg={P.b600} color={P.white} text="기업 가치" size={56} />
    </>
  );
};

const S7: React.FC = () => {
  const f = useCurrentFrame();
  const z = 1 + 1.4 * ramp(f, 14, 90);
  return (
    <>
      {txt(7, [
        { t: "그는 세상을 떠났지만,", k: "l" },
        { t: "그가 남긴 투자 철학은", k: "l" },
        { t: "여전히 살아 있습니다.", k: "h" },
      ])}
      <Card src="blue/photos/buffett_full.png" x={60} y={740} w={960} h={600} zoom={z} ox={48} oy={30} />
    </>
  );
};

const S8: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {txt(8, [
        { t: "여러분은 어떤 투자 원칙을", k: "l" },
        { t: "가지고 계신가요?", k: "h" },
      ])}
      <Mascot x={540} y={1560} h={460} seed={7} emote="?" emoteT={f - 20} look={{ x: 0, y: -0.9 }} lift={Math.max(0, Math.sin(f / 5)) * 40} armRFree={0.8} armLFree={0.8} />
    </>
  );
};

const S9: React.FC = () => {
  const f = useCurrentFrame();
  const after = f > 60;
  return (
    <>
      {txt(9, [
        { t: "더 깊고 쉬운 경제 이야기,", k: "l" },
        { t: "플루를 팔로우해 주세요.", k: "h" },
      ])}
      <Mascot x={300} y={1560} h={400} seed={9} happy={1} emote="heart" emoteT={f - 30} lift={Math.max(0, Math.sin(f / 6)) * 30} armRFree={0.8} armLFree={0.8} />
      <Tile left={560} top={1300} w={400} h={130} s={pop(f, 40)} bg={after ? P.ink : P.b600} color={P.white} text={after ? "팔로잉 ✓" : "팔로우"} size={60} />
    </>
  );
};

const SCENES = [S0, S1, S2, S3, S4, S5, S6, S7, S8, S9];

export const BuffettReel: React.FC<{ bgm?: string }> = ({ bgm = "trust/bgm_cpi.mp3" }) => {
  return (
    <AbsoluteFill>
      <Backdrop camX={0} zoom={1} floorY={1920} />
      {SCENES.map((C, i) => (
        <Sequence key={i} from={from(i)} durationInFrames={to(i) - from(i)}>
          <C />
          <Sweep />
        </Sequence>
      ))}
      {L.map((l, i) => (
        <Sequence key={`vo${i}`} from={l.from} durationInFrames={l.cut}>
          <Audio src={staticFile(l.src)} />
        </Sequence>
      ))}
      <Audio src={staticFile(bgm)} volume={0.08} loop />
      <PaperGrain />
    </AbsoluteFill>
  );
};
