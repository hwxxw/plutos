import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { FONT_FAMILY } from "../fonts";
import { C, STRIPES } from "../daishin/brand";
import { BOTTOM_PIECE, TOP_PIECE, Wordmark } from "../daishin/Logo";
import { SERIF } from "../trust/TrustReel";

// ─── 최종본 v2 (30초) ───────────────────────────────────────────────
// 0~2초 정적 → 딱! 흰 로고 + 음악 드롭 → 1초 뒤 로고가 움직이며 시작
// 음악: 'Upbeat Inspiration' 33.0267s(드롭)부터, 120.06BPM → 1박 ≈ 15프레임. 모든 장면 경계는 박 위에.
export const SNAP = 60;
export const FINAL_DURATION = 900;
const BEAT = (60 / 120.06) * 30;

// 장면 경계 (박 단위, 길이는 일부러 제각각)
const S = {
  logo: SNAP,
  home: 90, // 3초
  morning: 180, // 2초
  tomorrow: 240, // 3.5초
  market: 345, // 1.5초
  growth: 390, // 3초
  risk: 480, // 2초
  entrust: 540, // 2.5초
  promise: 615, // 2.5초
  hanja: 690, // 2.5초
  finale: 765, // 4.5초 (여백)
};

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const D = { bg0: "#05070A", bg1: "#0A1520", ivory: "#EEF1F3", steel: "#8A97A3", dim: "#1A232C" };
const LINE_Y = 1080; // 도형이 서고 글자가 매달리는 기준선

const useSp = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // damping 낮을수록 통통 — 진중함을 위해 12~16
  return (at: number, damping = 14, stiffness = 170, mass = 0.8) => spring({ frame: f - at, fps, config: { damping, stiffness, mass } });
};
const out = (f: number, at: number, d = 10) => interpolate(f, [at, at + d], [0, 1], { ...cl, easing: Easing.bezier(0.6, 0, 0.8, 0.4) });
const live = (f: number, s: number, e: number) => f >= s - 1 && f < e + 14;

// ─── 글자: 단어마다 아래에서 튀어오르고, 끝날 때 위로 빠짐 ───
const Words: React.FC<{ text: string; start: number; end: number; accent?: string[]; size?: number; color?: string; accentColor?: string }> = ({
  text,
  start,
  end,
  accent = [],
  size = 68,
  color = D.ivory,
  accentColor = C.teal,
}) => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, start, end)) return null;
  let i = 0;
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: LINE_Y + 56, textAlign: "center" }}>
      {text.split("\n").map((line, li) => (
        <div key={li} style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", columnGap: size * 0.26, marginBottom: size * 0.18 }}>
          {line.split(" ").map((w, wi) => {
            const k = i++;
            const pin = sp(start + 2 + k * 2.4, 13, 190);
            const pout = out(f, end - 9 + k * 0.6, 9);
            const isAcc = accent.some((a) => w.includes(a));
            return (
              <span key={wi} style={{ display: "inline-block", overflow: "hidden", paddingBottom: 6 }}>
                <span
                  style={{
                    display: "inline-block",
                    fontSize: size,
                    fontWeight: isAcc ? 800 : 600,
                    letterSpacing: "-0.02em",
                    color: isAcc ? accentColor : color,
                    transform: `translateY(${(1 - pin) * 110 - pout * 110}%) rotate(${(1 - pin) * 6}deg)`,
                    textShadow: isAcc ? `0 0 24px ${accentColor}55` : undefined,
                  }}
                >
                  {w}
                </span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const Mark: React.FC<{ size: number; spread?: number; top?: string; bot?: string; glow?: number; topX?: number; botX?: number }> = ({
  size,
  spread = 0,
  top = D.ivory,
  bot = D.ivory,
  glow = 0,
  topX = 0,
  botX = 0,
}) => (
  <svg width={size} height={size} viewBox="-20 -20 80 80" style={{ overflow: "visible", filter: glow ? `drop-shadow(0 0 ${glow}px ${C.teal}88)` : undefined }}>
    <path d={TOP_PIECE} fill={top} transform={`translate(${-spread * 0.7 + topX} ${-spread})`} />
    <path d={BOTTOM_PIECE} fill={bot} transform={`translate(${spread * 0.7 + botX} ${spread})`} />
  </svg>
);

export const FinalReel: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  // 박마다 아주 살짝 숨쉬는 줌 (음악 시작 후)
  const sinceBeat = f >= SNAP ? (f - SNAP) % BEAT : 99;
  const nudge = f >= S.home && f < S.finale + 30 ? Math.exp(-sinceBeat / 5) * 0.006 : 0;
  const drift = { x: noise2D("ax", f / 150, 0) * 5, y: noise2D("ay", 0, f / 150) * 5 };

  // 기준선: 장면마다 길이·색이 바뀜
  const lineIn = sp(S.home + 4, 16, 140) * (1 - out(f, S.hanja - 8, 10));
  const lineW = interpolate(
    f,
    [S.home, S.morning, S.tomorrow, S.market, S.growth, S.risk, S.entrust, S.promise, S.hanja],
    [520, 760, 640, 820, 600, 700, 760, 560, 560],
    { ...cl, easing: Easing.bezier(0.3, 1.3, 0.5, 1) },
  );
  const lineColor =
    f < S.morning ? C.navy : f < S.tomorrow ? C.teal : f < S.market ? C.green : f < S.growth ? C.blue : f < S.risk ? C.teal : f < S.entrust ? C.navy : f < S.promise ? C.teal : C.green;

  return (
    <AbsoluteFill style={{ background: D.bg0, fontFamily: FONT_FAMILY, overflow: "hidden", wordBreak: "keep-all" }}>
      <AbsoluteFill style={{ background: `radial-gradient(110% 75% at 50% 45%, ${D.bg1} 0%, ${D.bg0} 72%)`, opacity: f < SNAP ? 0.6 : 1 }} />
      <AbsoluteFill style={{ transform: `translate(${drift.x}px, ${drift.y}px) scale(${1 + nudge})` }}>
        {/* 기준선 */}
        <div
          style={{
            position: "absolute",
            left: 540 - (lineW * lineIn) / 2,
            top: LINE_Y,
            width: lineW * lineIn,
            height: 3,
            background: lineColor,
            boxShadow: `0 0 14px ${lineColor}aa`,
          }}
        />
        <Logo />
        <Home />
        <Morning />
        <Tomorrow />
        <Market />
        <Growth />
        <Risk />
        <Entrust />
        <Hanja />
        <Finale />

        <Words start={S.home} end={S.morning} text="처음 내 집을 마련하는 날," accent={["집을"]} />
        <Words start={S.morning} end={S.tomorrow} text="은퇴 후 여유롭게 맞는 아침." accent={["아침."]} />
        <Words start={S.tomorrow} end={S.market} text={"오늘의 투자에는\n저마다 그리는 내일이 있습니다."} accent={["내일이"]} accentColor={C.green} />
        <Words start={S.market} end={S.growth} text="시장은 매일 달라집니다." accent={["달라집니다."]} accentColor={C.blue} />
        <Words start={S.growth} end={S.risk} text={"대신자산운용은 기업이\n오래 성장할 힘을 살피고,"} accent={["성장할"]} />
        <Words start={S.risk} end={S.entrust} text={"그 과정에서 마주할\n위험까지 함께 봅니다."} accent={["위험까지"]} accentColor="#6FB7E3" />
        <Words start={S.entrust} end={S.promise} text={"맡겨주신 자산에는\n한 사람의 미래가 담겨 있기에,"} accent={["미래가"]} />
        <Words start={S.promise} end={S.hanja} text={"정직하게 판단하고\n책임 있게 운용하겠습니다."} accent={["정직하게", "책임"]} accentColor={C.green} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(90% 70% at 50% 50%, transparent 55%, #000000cc 100%)", pointerEvents: "none" }} />
      <Grain f={f} />
      <Sounds />
    </AbsoluteFill>
  );
};

const Grain: React.FC<{ f: number }> = ({ f }) => {
  const seed = Math.floor(f / 2) % 40;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: 0.045 }}>
      <svg width="100%" height="100%">
        <filter id={`g2${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g2${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

// 기준선 위 무대 (도형의 바닥 = 기준선)
const Stage: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: LINE_Y - 560, height: 560, display: "flex", alignItems: "flex-end", justifyContent: "center", ...style }}>
    {children}
  </div>
);

// ── 오프닝: 딱! 흰 로고 → 1초 뒤 위로 올라가며 작아지고 두 조각이 벌어짐 ──
const Logo: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (f < SNAP || f > S.home + 20) return null;
  const pop = sp(SNAP, 10, 260, 0.6);
  const move = sp(S.home, 15, 150);
  const fade = out(f, S.home + 6, 12);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          transform: `translateY(${move * -260}px) scale(${pop * (1 - move * 0.55)}) rotate(${move * -45}deg)`,
          opacity: 1 - fade,
        }}
      >
        <Mark size={420} spread={move * 26} glow={10 + Math.exp(-(f - SNAP) / 8) * 30} />
      </div>
    </AbsoluteFill>
  );
};

// ── 1. 집: 기준선에서 정사각형이 솟아오르고 작은 창이 톡 ──
const Home: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.home, S.morning)) return null;
  const rise = sp(S.home + 8, 12, 160);
  const win = sp(S.home + 26, 10, 220);
  const squash = sp(S.morning - 2, 16, 200); // 다음 장면으로 눌려 들어감
  return (
    <Stage>
      <div
        style={{
          width: 320,
          height: 320,
          border: `4px solid ${D.ivory}`,
          transformOrigin: "50% 100%",
          transform: `scaleY(${rise * (1 - squash)})`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ width: 92, height: 92, background: C.navy, transform: `scale(${win})`, boxShadow: `0 0 30px ${C.navy}` }} />
      </div>
    </Stage>
  );
};

// ── 2. 아침: 기준선 아래에서 원이 통 하고 떠오름 ──
const Morning: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.morning, S.tomorrow)) return null;
  const up = sp(S.morning + 4, 11, 150);
  const burst = sp(S.tomorrow - 2, 18, 220);
  return (
    <Stage style={{ overflow: "hidden" }}>
      <div
        style={{
          width: 300,
          height: 300,
          borderRadius: "50%",
          background: `radial-gradient(circle at 40% 35%, ${C.teal}, ${C.navy})`,
          boxShadow: `0 0 80px ${C.teal}66`,
          transform: `translateY(${(1 - up) * 320 - 90}px) scale(${1 - burst * 0.9})`,
          opacity: 1 - burst,
        }}
      />
    </Stage>
  );
};

// ── 3. 내일: 원이 터지며 45° 대표색 띠 6개가 순서대로 솟음 ──
const Tomorrow: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.tomorrow, S.market)) return null;
  const leave = sp(S.market - 3, 18, 220);
  return (
    <Stage>
      <div style={{ position: "relative", width: 640, height: 560 }}>
        {STRIPES.map((c, i) => {
          const p = sp(S.tomorrow + 2 + i * 3, 12, 170);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: -60 + i * 82,
                bottom: 0,
                width: 34,
                height: 420 + i * 22,
                background: `linear-gradient(0deg, ${c}22, ${c})`,
                transformOrigin: "50% 100%",
                transform: `rotate(45deg) scaleY(${p * (1 - leave)})`,
                boxShadow: `0 0 20px ${c}55`,
              }}
            />
          );
        })}
      </div>
    </Stage>
  );
};

// ── 4. 시장: 꺾은선이 빠르게 출렁 (1.5초) ──
const Market: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.market, S.growth)) return null;
  const draw = sp(S.market + 1, 16, 220);
  const pts = Array.from({ length: 9 }).map((_, i) => {
    const x = 40 + i * 70;
    const y = 300 - (noise2D("mk", i * 0.7, f / 9) * 140 + 40);
    return `${x},${y}`;
  });
  const leave = sp(S.growth - 2, 18, 220);
  return (
    <Stage>
      <svg width={640} height={420} style={{ overflow: "visible", opacity: 1 - leave }}>
        <polyline points={pts.join(" ")} fill="none" stroke={C.blue} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} style={{ filter: `drop-shadow(0 0 10px ${C.blue})` }} />
        {pts.map((p, i) => {
          const [x, y] = p.split(",").map(Number);
          return <circle key={i} cx={x} cy={y} r={9} fill={D.ivory} opacity={draw > i / 9 ? 1 : 0} />;
        })}
      </svg>
    </Stage>
  );
};

// ── 5. 성장: 막대 6개가 차례로 통통 솟음 ──
const Growth: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.growth, S.risk)) return null;
  const hs = [0.3, 0.45, 0.58, 0.72, 0.86, 1];
  const drop = sp(S.risk - 3, 18, 220);
  return (
    <Stage>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 30, height: 480 }}>
        {hs.map((h, i) => {
          const p = sp(S.growth + 3 + i * 4, 11, 160);
          return (
            <div
              key={i}
              style={{
                width: 58,
                height: 480 * h,
                transformOrigin: "50% 100%",
                transform: `scaleY(${p * (1 - drop)})`,
                background: `linear-gradient(0deg, ${STRIPES[i]}22, ${STRIPES[i]})`,
                borderRadius: "4px 4px 0 0",
                boxShadow: i === 5 ? `0 0 26px ${C.green}66` : undefined,
              }}
            />
          );
        })}
      </div>
    </Stage>
  );
};

// ── 6. 위험: 두 사각형이 반대로 돌며 들어와 균형 ──
const Risk: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.risk, S.entrust)) return null;
  const a = sp(S.risk + 2, 12, 150);
  const b = sp(S.risk + 8, 12, 150);
  const leave = sp(S.entrust - 3, 18, 220);
  return (
    <Stage style={{ alignItems: "center" }}>
      <div style={{ position: "relative", width: 420, height: 420, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${1 - leave})` }}>
        <div style={{ position: "absolute", width: 300, height: 300, border: `4px solid ${C.green}`, transform: `rotate(${a * 45 - 90}deg) scale(${a})` }} />
        <div style={{ position: "absolute", width: 300, height: 300, border: `4px solid #6FB7E3`, transform: `rotate(${-b * 45 + 90}deg) scale(${b * 0.82})` }} />
        <div style={{ position: "absolute", width: 18, height: 18, borderRadius: 9, background: D.ivory, transform: `scale(${b})` }} />
      </div>
    </Stage>
  );
};

// ── 7~8. 맡김 → 책임: 로고 두 조각이 양옆에서 다가와(7) 맞물림(8) ──
const Entrust: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.entrust, S.hanja)) return null;
  const come = sp(S.entrust + 2, 13, 140);
  const lock = sp(S.promise + 4, 10, 200);
  const leave = sp(S.hanja - 2, 18, 220);
  const gap = interpolate(come, [0, 1], [380, 90]) * (1 - lock);
  return (
    <Stage style={{ alignItems: "center" }}>
      <div style={{ transform: `scale(${1 - leave * 0.6})`, opacity: 1 - leave }}>
        <Mark size={440} topX={-gap / 4.4} botX={gap / 4.4} top={lock > 0.6 ? D.ivory : C.teal} bot={D.ivory} glow={lock * 18 + Math.max(0, 1 - Math.abs(f - S.promise - 8) / 10) * 30} />
      </div>
    </Stage>
  );
};

// ── 9. 큰 대(大), 믿을 신(信) ──
const Hanja: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (!live(f, S.hanja, S.finale)) return null;
  const a = sp(S.hanja + 2, 12, 170);
  const b = sp(S.hanja + 17, 12, 170);
  const la = sp(S.hanja + 10, 14, 180);
  const lb = sp(S.hanja + 25, 14, 180);
  const leave = sp(S.finale - 3, 18, 220);
  const Char: React.FC<{ ch: string; label: string; p: number; lp: number; color: string }> = ({ ch, label, p, lp, color }) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 400 }}>
      <div style={{ fontFamily: SERIF, fontSize: 340, fontWeight: 700, lineHeight: 1, color: D.ivory, transform: `translateY(${(1 - p) * -80}px) scale(${interpolate(p, [0, 1], [1.25, 1])})`, opacity: Math.min(1, p * 1.5) }}>{ch}</div>
      <div style={{ marginTop: 34, height: 3, width: 170 * lp, background: color, boxShadow: `0 0 12px ${color}` }} />
      <div style={{ overflow: "hidden", marginTop: 20 }}>
        <div style={{ fontSize: 58, fontWeight: 700, color: "#C9D2DA", letterSpacing: "0.18em", transform: `translateY(${(1 - lp) * 110}%)` }}>{label}</div>
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - leave, transform: `scale(${1 - leave * 0.15})` }}>
      <div style={{ display: "flex", transform: `translateX(${interpolate(b, [0, 1], [200, 0])}px)` }}>
        <Char ch="大" label="큰 대" p={a} lp={la} color={C.navy} />
        <Char ch="信" label="믿을 신" p={b} lp={lb} color={C.teal} />
      </div>
    </AbsoluteFill>
  );
};

// ── 피날레: 로고 통 → 사명 → 선 → 모서리 띠, 3초 여백 ──
const Finale: React.FC = () => {
  const f = useCurrentFrame();
  const sp = useSp();
  if (f < S.finale - 2) return null;
  const pop = sp(S.finale + 2, 11, 200);
  const word = sp(S.finale + 14, 15, 160);
  const line = sp(S.finale + 26, 18, 120);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      {STRIPES.map((c, i) => {
        const p = sp(S.finale + 8 + i * 3, 14, 140);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 860 + i * 70,
              top: 1500 - i * 22,
              width: 46,
              height: 1000,
              background: c,
              opacity: 0.9,
              transform: `rotate(45deg) translateY(${(1 - p) * 1100}px)`,
              transformOrigin: "top left",
            }}
          />
        );
      })}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: -60 }}>
        <div style={{ transform: `scale(${pop}) rotate(${(1 - pop) * -45}deg)` }}>
          <Mark size={400} glow={8} />
        </div>
        <div style={{ overflow: "hidden", marginTop: 36 }}>
          <div style={{ transform: `translateY(${(1 - word) * 105}%)` }}>
            <Wordmark color={D.ivory} sub={D.steel} scale={1.3} />
          </div>
        </div>
        <div style={{ marginTop: 44, width: 480 * line, height: 2, background: `linear-gradient(90deg, ${C.navy}, ${C.teal}, ${C.green})` }} />
      </div>
    </AbsoluteFill>
  );
};

// ── 사운드 ──
const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={at} durationInFrames={60} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);
const Sounds: React.FC = () => (
  <>
    <Sfx at={SNAP} src="daishin/snap.wav" v={1} />
    <Sfx at={SNAP} src="premium/sub.wav" v={0.55} />
    <Sequence from={SNAP} layout="none">
      <Audio src={staticFile("trust/bgm_pulse.mp3")} volume={(fr) => interpolate(fr, [0, FINAL_DURATION - SNAP - 45, FINAL_DURATION - SNAP - 2], [0.75, 0.75, 0], cl)} />
    </Sequence>
    {/* 로고 이동 */}
    <Sfx at={S.home - 4} src="premium/swoosh.wav" v={0.55} />
    {/* 글자 등장 — 공기 스윽 */}
    {[S.home, S.morning, S.tomorrow, S.market, S.growth, S.risk, S.entrust, S.promise].map((t) => (
      <Sfx key={t} at={t + 1} src="premium/air.wav" v={0.5} />
    ))}
    {/* 도형 포인트 — 유리 틱 */}
    {[S.home + 26, S.morning + 10, S.tomorrow + 17, S.growth + 23, S.risk + 10, S.entrust + 12].map((t) => (
      <Sfx key={`g${t}`} at={t} src="premium/glass.wav" v={0.45} />
    ))}
    {/* 맞물림 — 낮은 울림 */}
    <Sfx at={S.promise + 4} src="premium/sub.wav" v={0.7} />
    <Sfx at={S.hanja + 2} src="premium/shimmer.wav" v={0.5} />
    <Sfx at={S.hanja + 17} src="premium/glass.wav" v={0.4} />
    <Sfx at={S.finale} src="premium/swoosh.wav" v={0.5} />
    <Sfx at={S.finale + 2} src="premium/sub.wav" v={0.75} />
    <Sfx at={S.finale + 14} src="premium/shimmer.wav" v={0.35} />
  </>
);
