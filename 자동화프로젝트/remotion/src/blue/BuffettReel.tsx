import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import VO from "./buffett_vo.json";
import { KLine, Kinetic } from "./Kinetic";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { P, bob, clamp, pop, ramp, sway } from "./theme";

// 버핏 뉴스 약 63초. 종이 위에 실사 사진이 쌓이고, 쪼개지고, 카메라가 밀고 당기며 장면이 바뀐다.
// 사진은 모두 퍼블릭 도메인 또는 CC0 (public/blue/photos/CREDITS.md).
const L = VO.lines;
const LEAD = 12;
export const BUFFETT_DURATION = VO.duration;
const from = (i: number) => (i === 0 ? 0 : L[i].from - LEAD);
const to = (i: number) => (i === L.length - 1 ? VO.duration : L[i + 1].from - LEAD);

// 내레이션에서 phrase 가 발음되는 프레임(장면 안 로컬 프레임).
const cue = (i: number, phrase: string) => {
  const s = L[i].chars.map((c) => c[0]).join("");
  const k = s.indexOf(phrase);
  if (k < 0) throw new Error(`cue not found: ${i} ${phrase}`);
  return (L[i].chars[k][1] as number) - from(i);
};

// 내레이션과 같은 문장을 큰 글자로 띄운다(화면 글자 = 내레이션).
const txt = (i: number, lines: KLine[], top = 230) => {
  const l = L[i];
  const S = l.speak - from(i);
  const D = to(i) - from(i) - S - 10;
  const sp = clamp(((l.end - l.speak) / D) * 0.85, 0.3, 0.9);
  return <Kinetic beat={{ id: `s${i}`, dur: D, lines }} start={S} top={top} speak={sp} />;
};

const SHADOW = "drop-shadow(0 16px 20px rgba(12,27,76,0.30)) drop-shadow(0 2px 3px rgba(12,27,76,0.2))";
const PH = (n: string) => `blue/photos/${n}.png`;

// 카메라: 사진 층만 밀고 당긴다(글자는 고정).
export const Cam: React.FC<{ z?: [number, number]; x?: [number, number]; start?: number; dur: number; children: React.ReactNode }> = ({ z = [1, 1], x = [0, 0], start = 0, dur, children }) => {
  const f = useCurrentFrame();
  const t = ramp(f, start, dur);
  const zz = z[0] + (z[1] - z[0]) * t;
  const xx = x[0] + (x[1] - x[0]) * t;
  return <AbsoluteFill style={{ transform: `translateX(${xx}px) scale(${zz})`, transformOrigin: "540px 1180px" }}>{children}</AbsoluteFill>;
};

// 켄 번즈: 사진 속을 천천히 밀고 들어가며 한쪽으로 흐른다(멈춘 사진이 없도록).
const KB_DIRS: [number, number][] = [
  [1, 0.5],
  [-1, 0.35],
  [0.6, -0.8],
  [-0.7, -0.5],
];
export const kb = (f: number, seed: number) => {
  const t = clamp(f / 360);
  const [dx, dy] = KB_DIRS[Math.abs(Math.round(seed)) % 4];
  return { z: 1.06 + 0.14 * t, px: dx * 3.2 * t, py: dy * 3.2 * t };
};

// 사진 카드: 종이 테두리 + 그림자. 안쪽 사진은 켄 번즈, 카드 자체는 아주 느리게 떠다닌다.
export const Card: React.FC<{ src: string; x: number; y: number; w: number; h: number; rot?: number; s?: number; o?: number; seed?: number }> = ({
  src,
  x,
  y,
  w,
  h,
  rot = 0,
  s = 1,
  o = 1,
  seed,
}) => {
  const f = useCurrentFrame();
  const sd = seed ?? Math.round(x / 37 + y / 53);
  const k = kb(f, sd);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        transform: `translateY(${bob(f, sd, 5, 96)}px) rotate(${rot + sway(f, sd, 0.5, 120)}deg) scale(${s})`,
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
          style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", transform: `translate(${k.px}%, ${k.py}%) scale(${k.z})` }}
        />
      </div>
    </div>
  );
};

// 오려낸 사진(배경 투명): 숨 쉬듯 아주 천천히 커지고 흔들린다.
const Cut: React.FC<{ src: string; x: number; y: number; w: number; rot?: number; s?: number; o?: number; seed?: number }> = ({ src, x, y, w, rot = 0, s = 1, o = 1, seed = 1 }) => {
  const f = useCurrentFrame();
  const grow = 1 + 0.05 * clamp(f / 300);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        transform: `translateY(${bob(f, seed, 4, 100)}px) rotate(${rot + sway(f, seed, 0.6, 130)}deg) scale(${s * grow})`,
        transformOrigin: "50% 100%",
        opacity: o,
        filter: SHADOW,
      }}
    >
      <Img src={staticFile(src)} style={{ width: "100%", height: "auto", display: "block" }} />
    </div>
  );
};

// 사진이 네 조각으로 쪼개져 들어오고(inK), 흩어져 나간다(outK). 조각 속 사진도 함께 켄 번즈.
const Strips: React.FC<{ src: string; x: number; y: number; w: number; h: number; start: number; out?: number; seed?: number }> = ({ src, x, y, w, h, start, out, seed = 0 }) => {
  const f = useCurrentFrame();
  const k = kb(f - start, seed);
  const ih = h - 24;
  return (
    <>
      {[0, 1, 2, 3].map((i) => {
        const inK = ramp(f, start + i * 4, 22);
        const outK = out === undefined ? 0 : ramp(f, out + i * 3, 26);
        const dir = i % 2 ? -1 : 1;
        const dy = (1 - inK) * dir * 170 + outK * dir * 320 + bob(f, i + seed, 4, 84);
        const dx = outK * (i - 1.5) * 90;
        const rot = outK * (i - 1.5) * 9 + sway(f, i + seed, 0.4, 110);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + (i * w) / 4 + dx,
              top: y + dy,
              width: w / 4,
              height: h,
              overflow: "hidden",
              opacity: inK * (1 - 0.75 * outK),
              transform: `rotate(${rot}deg)`,
              background: P.paperHi,
              padding: "12px 0",
              boxSizing: "border-box",
              filter: SHADOW,
            }}
          >
            <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
              <Img
                src={staticFile(src)}
                style={{
                  position: "absolute",
                  left: -(i * w) / 4,
                  top: 0,
                  width: w,
                  height: ih,
                  objectFit: "cover",
                  transform: `translate(${(k.px * w) / 100}px, ${(k.py * ih) / 100}px) scale(${k.z})`,
                  transformOrigin: `${w / 2}px ${ih / 2}px`,
                }}
              />
            </div>
          </div>
        );
      })}
    </>
  );
};

// 효과음 한 번(장면 안 로컬 프레임).
export const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={120} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);
export const FX = {
  click: "sfx/u_8g40a9z0la-click-234708.mp3",
  mouse: "sfx/matthewvakaliuk73627-mouse-click-290204.mp3",
  pop: "sfx/slodkabonanza-pop-sound-effect-197846.mp3",
  select: "sfx/u_2fbuaev0zn-select-sound-121244.mp3",
  spell: "sfx/universfield-magic-spell-02-250240.mp3",
  wink: "sfx/freesound_community-cartoon_wink_magic_sparkle-6896.mp3",
  swipe: "sfx/swipe.wav",
  whoosh: "sfx/whoosh-low.wav",
};

// 사진 위에 붙는 라벨.
const Label: React.FC<{ x: number; y: number; text: string; s?: number; dark?: boolean; size?: number }> = ({ x, y, text, s = 1, dark = true, size = 40 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      padding: "10px 22px",
      borderRadius: 14,
      background: dark ? P.b600 : P.paperHi,
      color: dark ? P.white : P.ink,
      fontFamily: FONT_FAMILY,
      fontWeight: 900,
      fontSize: size,
      whiteSpace: "nowrap",
      transform: `scale(${s})`,
      transformOrigin: "0% 50%",
      boxShadow: "0 10px 20px rgba(12,27,76,0.25)",
    }}
  >
    {text}
  </div>
);

// 장면 전환: 파랑 띠가 가로로 지나간다.
const Sweep: React.FC = () => {
  const f = useCurrentFrame();
  if (f > 12) return null;
  return <div style={{ position: "absolute", left: -1100 + 2200 * ramp(f, 0, 12), top: 0, width: 1100, height: 1920, background: P.b600, opacity: 0.9 }} />;
};

const Halo: React.FC<{ x: number; y: number; r: number; o: number }> = ({ x, y, r, o }) => (
  <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, background: P.b200, opacity: o }} />
);

// ── 장면 ──
const S0: React.FC = () => {
  const f = useCurrentFrame();
  const c = cue(0, "투자자");
  return (
    <>
      <Cam z={[1, 1.12]} dur={to(0) - from(0)}>
        <Card src={PH("nyse_floor")} x={80} y={860} w={920} h={660} rot={-2} s={0.85 + 0.15 * pop(f, 6)} o={clamp(f / 6)} />
        <Card src={PH("nyse_ticker")} x={560} y={1150} w={440} h={344} rot={6} s={pop(f, c)} />
      </Cam>
      <Sfx at={2} src={FX.mouse} v={0.3} />
      <Sfx at={c - 2} src={FX.click} v={0.22} />
      {txt(0, [
        { t: "주식시장에서", k: "l" },
        { t: "가장 *유명했던* 투자자가", k: "h" },
        { t: "세상을 떠났습니다.", k: "h" },
      ])}
    </>
  );
};

const S1: React.FC = () => {
  const f = useCurrentFrame();
  const c = cue(1, "워런");
  const s = pop(f, c - 4);
  return (
    <>
      <Cam z={[1, 1.06]} dur={to(1) - from(1)}>
        <Halo x={540} y={1180} r={340} o={0.55 * ramp(f, c - 8, 16)} />
        <Cut src={PH("buffett_cut")} x={170} y={880} w={740} s={0.6 + 0.4 * s} o={clamp((f - c + 6) / 6)} seed={3} />
      </Cam>
      <Sfx at={c - 10} src={FX.whoosh} v={0.18} />
      {txt(1, [
        { t: "12월 1일,", k: "l" },
        { t: "투자의 전설 *워런 버핏*이", k: "h" },
        { t: "96세의 나이로 별세했습니다.", k: "h" },
      ])}
    </>
  );
};

const S2: React.FC = () => {
  const f = useCurrentFrame();
  const cMill = cue(2, "1965");
  const cBig = cue(2, "1조");
  return (
    <>
      <Cam x={[0, -60]} z={[1, 1.05]} start={cBig - 6} dur={40}>
        <Strips src={PH("hathaway_mill")} x={70} y={880} w={640} h={520} start={cMill - 6} seed={2} />
        <Label x={100} y={900} text="1965 · 섬유회사" s={pop(f, cMill + 10)} />
        <Card src={PH("berkshire_meeting")} x={290} y={1120} w={720} h={430} rot={3} s={pop(f, cBig - 4)} />
        <Label x={330} y={1140} text="1조 달러+" s={pop(f, cBig + 8)} />
      </Cam>
      <Sfx at={cMill - 8} src={FX.swipe} v={0.16} />
      <Sfx at={cMill + 10} src={FX.pop} v={0.22} />
      <Sfx at={cBig - 6} src={FX.click} v={0.22} />
      <Sfx at={cBig + 8} src={FX.pop} v={0.22} />
      {txt(2, [
        { t: "그는 1965년,", k: "l" },
        { t: "경영난에 빠진 섬유회사", k: "l" },
        { t: "*버크셔 해서웨이*를 인수해", k: "h" },
        { t: "1조 달러가 넘는 거대 기업으로", k: "h" },
        { t: "성장시켰습니다.", k: "l" },
      ])}
    </>
  );
};

const S3: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {txt(3, [
        { t: "그런데 그의 투자 방식은", k: "l" },
        { t: "의외로 *단순*했습니다.", k: "h" },
      ])}
      <Mascot x={540} y={1520} h={440} seed={2} emote="?" emoteT={f - cue(3, "의외로")} look={{ x: 0, y: -0.9 }} armRFree={0.8} armLFree={0.8} />
      <Sfx at={cue(3, "의외로")} src={FX.pop} v={0.25} />
    </>
  );
};

const S4: React.FC = () => {
  const f = useCurrentFrame();
  const cP = cue(4, "주가");
  const cB = cue(4, "버핏은");
  const g = ramp(f, cP + 6, 36);
  const bars = [70, 120, 170, 230];
  return (
    <>
      <Cam x={[0, -560]} start={cB - 8} dur={28}>
        <Card src={PH("nyse_ticker")} x={80} y={940} w={600} h={470} rot={-2} s={pop(f, cP - 6)} />
        <svg style={{ position: "absolute", left: 120, top: 1000, width: 520, height: 340, overflow: "visible" }} viewBox="0 0 520 340">
          <path
            d="M0 280 L90 180 L170 240 L260 100 L350 170 L520 40"
            fill="none"
            stroke={P.white}
            strokeWidth={16}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={100 * (1 - g)}
          />
        </svg>
        <Label x={110} y={960} text="주가" s={pop(f, cP + 4)} />
        <Card src={PH("coin_set")} x={760} y={940} w={600} h={470} rot={2} s={pop(f, cB)} />
        {bars.map((h, i) => {
          const k = ramp(f, cB + 14 + i * 5, 18);
          return <div key={i} style={{ position: "absolute", left: 860 + i * 110, top: 1380 - h * k, width: 80, height: h * k, background: P.b600, boxShadow: "0 6px 12px rgba(12,27,76,0.3)" }} />;
        })}
        <Label x={790} y={960} text="기업이 버는 돈" s={pop(f, cB + 10)} />
      </Cam>
      <Sfx at={cP - 8} src={FX.click} v={0.22} />
      <Sfx at={cP + 4} src={FX.pop} v={0.2} />
      <Sfx at={cB - 8} src={FX.swipe} v={0.14} />
      <Sfx at={cB + 10} src={FX.pop} v={0.2} />
      {txt(4, [
        { t: "사람들이 주가가", k: "l" },
        { t: "얼마나 오를지 고민할 때,", k: "l" },
        { t: "버핏은 그 기업이 앞으로", k: "h" },
        { t: "얼마나 많은 *돈을 벌 수 있을지*", k: "h" },
        { t: "고민했습니다.", k: "l" },
      ])}
    </>
  );
};

const S5: React.FC = () => {
  const f = useCurrentFrame();
  const cues = [cue(5, "이해할"), cue(5, "적정한"), cue(5, "오랜")];
  const pills = ["이해할 수 있는 기업", "적정한 가격", "오래 기다림"];
  return (
    <>
      <Cam z={[1.04, 1]} dur={to(5) - from(5)}>
        <Cut src={PH("buffett_cut")} x={50} y={930} w={470} s={0.8 + 0.2 * pop(f, 4)} seed={5} />
        <Card src={PH("dollar_bill")} x={300} y={1380} w={520} h={240} rot={-4} s={pop(f, cues[1] + 4)} />
        {pills.map((t, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 560,
              top: 950 + i * 130,
              width: 440,
              height: 100,
              borderRadius: 50,
              background: i === 1 ? P.b600 : P.paperHi,
              color: i === 1 ? P.white : P.ink,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: FONT_FAMILY,
              fontWeight: 900,
              fontSize: 38,
              transform: `scale(${pop(f, cues[i])})`,
              boxShadow: "0 12px 24px rgba(12,27,76,0.22)",
            }}
          >
            {t}
          </div>
        ))}
      </Cam>
      {cues.map((c, i) => (
        <Sfx key={i} at={c - 1} src={FX.select} v={0.28} />
      ))}
      <Sfx at={cues[1] + 2} src={FX.mouse} v={0.2} />
      {txt(5, [
        { t: "자신이 이해할 수 있는", k: "l" },
        { t: "기업에 투자하고,", k: "l" },
        { t: "*적정한 가격*에 매수한 뒤", k: "h" },
        { t: "오랜 시간 기다렸죠.", k: "h" },
      ])}
    </>
  );
};

const S6: React.FC = () => {
  const f = useCurrentFrame();
  const cPred = cue(6, "예측");
  const cVal = cue(6, "가치");
  return (
    <>
      <Cam z={[1, 1.06]} dur={to(6) - from(6)}>
        <Strips src={PH("nyse_floor")} x={80} y={900} w={920} h={600} start={0} out={cPred + 18} seed={1} />
        <Label x={110} y={920} text="시장 예측" s={pop(f, cPred) * (1 - ramp(f, cPred + 18, 12))} dark={false} />
        <div
          style={{
            position: "absolute",
            left: 240,
            top: 1080,
            width: 600,
            height: 220,
            borderRadius: 28,
            background: P.b600,
            color: P.white,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONT_FAMILY,
            fontWeight: 900,
            fontSize: 76,
            transform: `scale(${pop(f, cVal - 2)})`,
            boxShadow: "0 16px 30px rgba(12,27,76,0.3)",
          }}
        >
          기업 가치
        </div>
      </Cam>
      <Sfx at={0} src={FX.swipe} v={0.14} />
      <Sfx at={cPred + 16} src={FX.whoosh} v={0.2} />
      <Sfx at={cVal - 3} src={FX.click} v={0.26} />
      {txt(6, [
        { t: "수많은 투자자가", k: "l" },
        { t: "시장을 *예측*하려 했지만,", k: "l" },
        { t: "버핏은 *기업의 가치*에", k: "h" },
        { t: "집중했습니다.", k: "h" },
      ])}
    </>
  );
};

const S7: React.FC = () => {
  const f = useCurrentFrame();
  const s = pop(f, 6);
  return (
    <>
      <Cam z={[1.18, 1]} dur={to(7) - from(7)}>
        <Card src={PH("berkshire_meeting")} x={60} y={880} w={960} h={560} o={0.55} />
        <Halo x={540} y={1200} r={300} o={0.6 * ramp(f, 0, 16)} />
        <Cut src={PH("buffett_cut")} x={240} y={940} w={600} s={0.7 + 0.3 * s} seed={7} />
      </Cam>
      <Sfx at={cue(7, "투자 철학") - 6} src={FX.spell} v={0.22} />
      {txt(7, [
        { t: "그는 세상을 떠났지만,", k: "l" },
        { t: "그가 남긴 *투자 철학*은", k: "h" },
        { t: "여전히 살아 있습니다.", k: "h" },
      ])}
    </>
  );
};

const S8: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {txt(8, [
        { t: "여러분은 어떤 *투자 원칙*을", k: "h" },
        { t: "가지고 계신가요?", k: "h" },
      ])}
      <Mascot x={540} y={1520} h={460} seed={7} emote="?" emoteT={f - 20} look={{ x: 0, y: -0.9 }} lift={Math.max(0, Math.sin(f / 5)) * 40} armRFree={0.8} armLFree={0.8} />
      <Sfx at={20} src={FX.pop} v={0.25} />
    </>
  );
};

const S9: React.FC = () => {
  const f = useCurrentFrame();
  const tap = cue(9, "팔로우") + 6;
  const after = f > tap;
  return (
    <>
      {txt(9, [
        { t: "더 깊고 쉬운 경제 이야기,", k: "l" },
        { t: "*플루*를 팔로우해 주세요.", k: "h" },
      ])}
      <Mascot x={300} y={1520} h={400} seed={9} happy={1} emote="heart" emoteT={f - tap} lift={Math.max(0, Math.sin(f / 6)) * 30} armRFree={0.8} armLFree={0.8} />
      <div
        style={{
          position: "absolute",
          left: 560,
          top: 1240,
          width: 400,
          height: 130,
          borderRadius: 65,
          background: after ? P.ink : P.b600,
          color: P.white,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: FONT_FAMILY,
          fontWeight: 900,
          fontSize: 58,
          transform: `scale(${pop(f, 20) * (after ? 1 : 1 - 0.08 * ramp(f, tap - 4, 4))})`,
          boxShadow: "0 14px 26px rgba(12,27,76,0.3)",
        }}
      >
        {after ? "팔로잉 ✓" : "팔로우"}
      </div>
      <Sfx at={20} src={FX.pop} v={0.22} />
      <Sfx at={tap - 3} src={FX.mouse} v={0.4} />
      <Sfx at={tap + 2} src={FX.wink} v={0.9} />
    </>
  );
};

const SCENES = [S0, S1, S2, S3, S4, S5, S6, S7, S8, S9];

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const D = VO.duration;

export const BuffettReel: React.FC<{ bgm?: string }> = ({ bgm = "trust/bgm_buffett.mp3" }) => {
  return (
    <AbsoluteFill>
      <Backdrop camX={0} zoom={1} floorY={1920} />
      {SCENES.map((C, i) => (
        <Sequence key={i} from={from(i)} durationInFrames={to(i) - from(i)}>
          <C />
          <Sweep />
          {i > 0 ? <Sfx at={0} src={FX.whoosh} v={0.1} /> : null}
        </Sequence>
      ))}
      {L.map((l, i) => (
        <Sequence key={`vo${i}`} from={l.from} durationInFrames={l.cut}>
          <Audio src={staticFile(l.src)} />
        </Sequence>
      ))}
      <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 20, D - 60, D - 2], [0, 0.13, 0.13, 0], cl)} />
      <PaperGrain />
    </AbsoluteFill>
  );
};
