import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Mascot } from "../blue/Mascot";
import { Beat, Kinetic } from "../blue/Kinetic";
import { bob } from "../blue/theme";
import { C } from "./palette";
import { Car, Cloud, House, Shop } from "./assets";

// ─────────────────────────────────────────────────────────────
// EP.01 Ep04: 카메라 기법(푸시인·풀아웃·트래킹·whip·돌리) + 모션그래픽 + 파랑 단색
// 노랑 없음. 배경은 하늘색. 대사·시간은 Ep01과 동일.
// ─────────────────────────────────────────────────────────────

const FPS = 30;
const F = (t: number) => Math.round(t * FPS);
const ease = Easing.bezier(0.45, 0, 0.15, 1);
const spring = Easing.bezier(0.3, 1.4, 0.5, 1);
type P = React.ComponentProps<typeof Mascot>;
const Plu = (p: P) => <Mascot armRFree={0.8} armLFree={0.8} {...p} />;
const rnd = (s: number) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// 파랑 팔레트 (노랑 없음)
const SKY = "#DCEBFA";
const SKY2 = "#C2DBF6";
const SKY3 = "#A9CCF2";
const BLUE = C.blue;
const BLUE2 = "#5B9BF5";
const BLUE3 = C.blueSoft;
const INK = C.ink;
const WHITE = "#FFFFFF";
const ROAD = "#9DB7D6";

export const SCENES = {
  S1: [F(0), F(4.83)], S2: [F(4.83), F(7.92)], S3: [F(7.92), F(12.31)], S4: [F(12.31), F(14.98)],
  S5: [F(14.98), F(20.25)], S6: [F(20.25), F(26.92)], S7: [F(26.92), F(32.05)], S8: [F(32.05), F(36.96)],
  S9: [F(36.96), F(43.63)], S10a: [F(43.63), F(48.35)], S10b: [F(48.35), F(53.15)],
} as const;
export const EP04_DURATION = F(53.15);

// ── 카메라: 키프레임 보간 + 월드 변환 ──
type Cam = { x: number; y: number; z: number; blur?: number };
const camAt = (keys: [number, Cam][], f: number): Cam => {
  const fr = keys.map((k) => k[0]);
  const pick = (g: (c: Cam) => number, t: number) => interpolate(t, fr, keys.map((k) => g(k[1])), { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const at = (t: number) => ({ x: pick((c) => c.x, t), y: pick((c) => c.y, t), z: pick((c) => c.z, t) });
  const c = at(f);
  const p = at(Math.max(0, f - 1));
  // 카메라가 움직이면 초점이 흔들림 (속도에 비례), 장면 시작 시 흐림에서 초점 맞춤
  const speed = Math.abs(c.x - p.x) + Math.abs(c.y - p.y) + Math.abs(c.z - p.z) * 400;
  const rack = Math.max(0, 1 - f / 14) * 6;
  const sh = Math.sin(f * 0.9) * 0.6; // 손떨림
  return { x: c.x + sh, y: c.y + Math.cos(f * 0.7) * 0.4, z: c.z, blur: Math.min(5, speed * 0.25) + rack };
};
const World: React.FC<{ cam: Cam; bg?: string; children: React.ReactNode }> = ({ cam, bg = SKY, children }) => (
  <AbsoluteFill style={{ overflow: "hidden", background: bg }}>
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1080,
        height: 1920,
        transformOrigin: "540px 960px",
        transform: `translate(${cam.z * (540 - cam.x)}px, ${cam.z * (960 - cam.y)}px) scale(${cam.z})`,
        filter: cam.blur && cam.blur > 0.05 ? `blur(${cam.blur.toFixed(2)}px)` : undefined,
      }}
    >
      {children}
    </div>
  </AbsoluteFill>
);

// ── 모션그래픽 부품 ──
const Dots: React.FC = () => (
  <div style={{ position: "absolute", left: -400, top: -400, width: 1880, height: 2720, background: `radial-gradient(${SKY3} 3px, transparent 3px) 0 0 / 56px 56px` }} />
);
const Pill: React.FC<{ x: number; y: number; text: string; size?: number }> = ({ x, y, text, size = 84 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", background: BLUE, color: WHITE, borderRadius: 999, padding: `${size * 0.22}px ${size * 0.6}px`, fontFamily: "Pretendard", fontWeight: 900, fontSize: size, whiteSpace: "nowrap", boxShadow: "0 14px 0 rgba(6,69,181,0.25)" }}>
    {text}
  </div>
);
const Coin: React.FC<{ x: number; y: number; r?: number; o?: number }> = ({ x, y, r = 30, o = 1 }) => (
  <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: BLUE, border: `${r * 0.18}px solid ${WHITE}`, boxSizing: "border-box", opacity: o, boxShadow: `inset 0 ${r * -0.12}px 0 ${BLUE2}` }} />
);
const Ring: React.FC<{ x: number; y: number; r: number; color?: string; dashed?: boolean; w?: number }> = ({ x, y, r, color = BLUE2, dashed = false, w = 6 }) => (
  <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", border: `${w}px ${dashed ? "dashed" : "solid"} ${color}`, boxSizing: "border-box" }} />
);
const Card: React.FC<{ x: number; y: number; w: number; h: number; rot?: number; children?: React.ReactNode }> = ({ x, y, w, h, rot = 0, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: WHITE, borderRadius: 40, borderTop: `22px solid ${BLUE}`, boxSizing: "border-box", transform: `rotate(${rot}deg)`, boxShadow: "0 18px 0 rgba(6,69,181,0.12)" }}>
    {children}
  </div>
);
// 픽토그램 (CSS, 파랑)
const HouseIcon: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 200 * s, height: 200 * s }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, borderLeft: `${100 * s}px solid transparent`, borderRight: `${100 * s}px solid transparent`, borderBottom: `${90 * s}px solid ${BLUE}` }} />
    <div style={{ position: "absolute", left: 30 * s, top: 90 * s, width: 140 * s, height: 110 * s, background: BLUE2, borderRadius: 8 }} />
  </div>
);
const CarIcon: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 240 * s, height: 120 * s }}>
    <div style={{ position: "absolute", left: 0, top: 40 * s, width: 240 * s, height: 60 * s, borderRadius: 24 * s, background: BLUE }} />
    <div style={{ position: "absolute", left: 50 * s, top: 0, width: 120 * s, height: 50 * s, borderRadius: 20 * s, background: BLUE2 }} />
    <div style={{ position: "absolute", left: 30 * s, top: 84 * s, width: 36 * s, height: 36 * s, borderRadius: "50%", background: INK }} />
    <div style={{ position: "absolute", left: 174 * s, top: 84 * s, width: 36 * s, height: 36 * s, borderRadius: "50%", background: INK }} />
  </div>
);
const CupIcon: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 120, height: 150 }}>
    <div style={{ position: "absolute", left: 0, top: 30, width: 120, height: 120, borderRadius: "0 0 50px 50px", background: BLUE }} />
    <div style={{ position: "absolute", left: 110, top: 60, width: 36, height: 50, borderRadius: "50%", border: `10px solid ${BLUE}`, boxSizing: "border-box" }} />
  </div>
);

// 배경 장식: 옅은 파랑 숫자 텍스처 + 떠다니는 구름 (빈 면을 채움)
const Backdrop: React.FC<{ f: number; seed: number }> = ({ f, seed }) => (
  <>
    {[["10억", 80, 180], ["20억", 520, 640], ["1억", 40, 1180], ["30억", 560, 1560]].map(([t, x, y], i) => (
      <div key={i} style={{ position: "absolute", left: (x as number) + Math.sin(f / 90 + i + seed) * 40, top: (y as number) + bob(f, i + seed, 14, 160), fontFamily: "Pretendard", fontWeight: 900, fontSize: 260, color: BLUE, opacity: 0.07, whiteSpace: "nowrap", transform: `rotate(${-8 + i * 4}deg)` }}>
        {t as string}
      </div>
    ))}
    <Cloud x={120} y={300 + bob(f, seed + 1, 8, 120)} s={0.9} />
    <Cloud x={760} y={1480 + bob(f, seed + 2, 8, 140)} s={0.8} />
  </>
);

// ── S1 입금 알림: 카드 낙하 → 코인 폭발 → "+10억 원", 카메라 푸시인 ──
const S1: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S1[1] - SCENES.S1[0];
  const cam = camAt([[0, { x: 540, y: 900, z: 0.85 }], [L, { x: 540, y: 880, z: 1.12 }]], f);
  const drop = interpolate(f, [4, 20], [-700, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
  const coins = Array.from({ length: 14 }).map((_, i) => {
    const a = (i / 14) * Math.PI * 2 + rnd(i) * 0.3;
    const R = 300 + rnd(i + 3) * 200;
    const t = interpolate(f, [22 + i * 0.5, 42 + i * 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
    return { x: 540 + Math.cos(a) * R * t, y: 980 + Math.sin(a) * R * t, o: t };
  });
  return (
    <World cam={cam}>
      <Dots />
      <Backdrop f={f} seed={7} />
      {[0, 1, 2].map((i) => {
        const p = ((f + i * 14) % 42) / 42;
        return <Ring key={i} x={540} y={980} r={120 + p * 520} color={BLUE2} w={6} />;
      })}
      <Card x={160} y={560 + drop} w={760} h={300} rot={-3}>
        <div style={{ position: "absolute", left: 50, top: 60, fontFamily: "Pretendard", fontWeight: 700, fontSize: 38, color: BLUE2 }}>입금 알림</div>
        <div style={{ position: "absolute", left: 50, top: 120, fontFamily: "Pretendard", fontWeight: 900, fontSize: 110, color: INK, whiteSpace: "nowrap" }}>+10억 원</div>
      </Card>
      {coins.map((c, i) => <Coin key={i} x={c.x} y={c.y} r={34} o={c.o} />)}
      {[120, 330, 540, 750, 960].map((x, i) => (
        <Plu key={i} x={x + (rnd(i + 1) - 0.5) * 50} y={1700 + rnd(i + 9) * 40} h={230 + rnd(i + 3) * 60} seed={i + 1} color={(["sky", "blue", "indigo", "steel", "navy"] as const)[i]} lift={f > 14 + i * 4 && f < 60 ? Math.max(0, Math.sin((f - (14 + i * 4)) / 5)) * 40 : 0} happy={f > 60 ? 1 : 0} armUp={interpolate(f, [60 + i * 3, 74 + i * 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} emote={f > 14 + i * 4 && f < 70 ? "!" : undefined} emoteT={f - (14 + i * 4)} look={{ x: 0, y: -0.9 }} />
      ))}
    </World>
  );
};

// ── S2 잔액 카드: 풀아웃, 숫자 상승, 궤도 점 ──
const S2: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S2[1] - SCENES.S2[0];
  const cam = camAt([[0, { x: 540, y: 960, z: 1.25 }], [L, { x: 540, y: 960, z: 0.9 }]], f);
  const cnt = interpolate(f, [4, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const shown = Math.round(cnt * 1000000000);
  return (
    <World cam={cam} bg={SKY2}>
      <Dots />
      <Backdrop f={f} seed={7} />
      <Ring x={540} y={900} r={440} color={BLUE2} dashed />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + f * 0.03;
        return <Coin key={i} x={540 + Math.cos(a) * 440} y={900 + Math.sin(a) * 440} r={22} />;
      })}
      <Card x={100} y={700} w={880} h={420}>
        <div style={{ position: "absolute", left: 60, top: 50, fontFamily: "Pretendard", fontWeight: 700, fontSize: 48, color: BLUE2 }}>플루 통장</div>
        <div style={{ position: "absolute", left: 60, top: 140, fontFamily: "Pretendard", fontWeight: 900, fontSize: 80, color: INK, whiteSpace: "nowrap" }}>{shown.toLocaleString("ko-KR")}원</div>
        <div style={{ position: "absolute", left: 60, top: 300, width: 760, height: 26, borderRadius: 13, background: SKY }}>
          <div style={{ width: `${cnt * 100}%`, height: "100%", borderRadius: 13, background: BLUE }} />
        </div>
      </Card>
      {[[190, 1620, "sky", 330], [540, 1660, "blue", 380], [890, 1620, "steel", 330]].map(([x, y, c, h], i) => (
        <Plu key={i} x={x as number} y={y as number} h={h as number} seed={20 + i} color={c as P["color"]} happy={1} armUp={interpolate(f, [20 + i * 4, 36 + i * 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} lift={Math.max(0, Math.sin(f / 6 + i)) * 26} />
      ))}
    </World>
  );
};

// ── S3 상점가 달리기: 트래킹 카메라(주인공을 따라감), 지나가는 차 ──
const S3: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S3[1] - SCENES.S3[0];
  const lead = interpolate(f, [0, L], [160, 900], { extrapolateRight: "clamp" });
  const cam: Cam = { x: lead + 100, y: 1200, z: 0.95, blur: Math.max(0, 1.2 - f / 14) * 4 + 1.2 };
  const carA = ((f * 14) % 1500) - 200;
  const carB = 1300 - ((f * 18) % 1500);
  return (
    <World cam={cam} bg={SKY2}>
      <Dots />
      <Backdrop f={f} seed={7} />
      {[[140, WHITE, BLUE], [470, BLUE3, BLUE], [800, WHITE, BLUE2], [1130, BLUE3, BLUE2]].map(([x, wall, awn], i) => (
        <Shop key={i} x={x as number} base={1040} w={300} h={300} wall={wall as string} awn={awn as string} />
      ))}
      <div style={{ position: "absolute", left: 1400, top: 640, width: 220, height: 400, borderRadius: 30, background: WHITE }} />
      <div style={{ position: "absolute", left: 1420, top: 680, width: 180, height: 80, borderRadius: 12, background: BLUE2 }} />
      <div style={{ position: "absolute", left: -20, top: 1200, width: 1600, height: 720, background: ROAD }} />
      <div style={{ position: "absolute", left: -20, top: 1480, width: 1600, height: 6, background: WHITE, opacity: 0.8 }} />
      <div style={{ position: "absolute", left: -20, top: 1700, width: 1600, height: 6, background: WHITE, opacity: 0.8 }} />
      <Car x={carA} base={1600} w={260} body={BLUE} />
      <Car x={carB} base={1820} w={260} body={BLUE2} />
      {[lead, lead - 200, lead - 380, lead - 560].map((x, i) => (
        <Plu key={i} x={x} y={1560 + (i % 2) * 90} h={230 + (i === 0 ? 30 : 0)} seed={10 + i} color={(["blue", "sky", "steel", "indigo"] as const)[i]} walk={1} look={{ x: 1, y: -0.2 }} happy={1} tilt={-4} emote={i === 0 ? "!" : undefined} emoteT={f - 10} />
      ))}
    </World>
  );
};

// ── S4 문제 발생: 크레인 다운, 원형 궤도를 도는 차, 가운데 "?" ──
const S4: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S4[1] - SCENES.S4[0];
  const cam = camAt([[0, { x: 540, y: 620, z: 0.9 }], [L, { x: 540, y: 980, z: 1.14 }]], f);
  const th = f * 0.035;
  return (
    <World cam={cam} bg={SKY}>
      <Dots />
      <Backdrop f={f} seed={7} />
      <Ring x={540} y={1000} r={380} color={BLUE2} dashed w={8} />
      <Ring x={540} y={1000} r={260} color={BLUE3} w={4} />
      <div style={{ position: "absolute", left: 540 - 110, top: 1000 - 110, width: 220, height: 220, borderRadius: "50%", background: BLUE, color: WHITE, fontFamily: "Pretendard", fontWeight: 900, fontSize: 150, display: "flex", alignItems: "center", justifyContent: "center" }}>?</div>
      <Car x={540 + Math.cos(th) * 380 - 130} base={1000 + Math.sin(th) * 380 + 60} w={260} body={BLUE} />
      {[[170, 1450, "sky"], [920, 1450, "steel"], [340, 1720, "blue"], [740, 1720, "indigo"], [540, 1800, "navy"]].map(([x, y, c], i) => (
        <Plu key={i} x={(x as number) + (rnd(i + 30) - 0.5) * 60} y={(y as number) + Math.sin(f / 16 + i) * 4} h={190 + rnd(i + 40) * 60} seed={30 + i} color={c as P["color"]} look={{ x: 0, y: -0.2 }} tilt={Math.sin(f / 20 + i) * 4} emote={i === 3 ? "?" : undefined} emoteT={f - 20} />
      ))}
    </World>
  );
};

// ── S5 분할 whip: 왼쪽 돈 쌓임 ↔ 오른쪽 집·차(그대로) ──
const S5: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S5[1] - SCENES.S5[0];
  const cam = camAt([[0, { x: 540, y: 960, z: 1.0 }], [L * 0.3, { x: 540, y: 960, z: 1.0 }], [L * 0.45, { x: 1620, y: 960, z: 1.0 }], [L, { x: 1620, y: 960, z: 1.06 }]], f);
  const coinCount = Math.min(22, Math.floor(f / 9) + 3);
  return (
    <World cam={cam} bg={SKY2}>
      <Dots />
      <Backdrop f={f} seed={7} />
      <div style={{ position: "absolute", left: 540, top: 0, width: 4, height: 1920, background: BLUE3 }} />
      {Array.from({ length: coinCount }).map((_, i) => {
        const t = f - i * 9;
        const y = interpolate(t, [0, 12], [-200, 1700 - i * 44], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
        return <Coin key={i} x={270 + ((i * 37) % 180) - 90} y={y} r={44} />;
      })}
      <div style={{ position: "absolute", left: 1080 + 150, top: 1420, width: 780, height: 40, borderRadius: 20, background: BLUE3 }} />
      <House x={1080 + 540} base={1420} w={320} h={320} wall={WHITE} roof={BLUE} lit />
      <Car x={1080 + 860} base={1640} w={260} body={BLUE2} />
      <Cloud x={1080 + 300} y={460 + bob(f, 3, 8, 90)} s={1} />
      <Cloud x={1080 + 820} y={300 + bob(f, 5, 6, 80)} s={0.8} />
    </World>
  );
};

// ── S6 물건값 상승: 돌리(막대 따라감) + 가격 막대 상승 ──
const S6: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S6[1] - SCENES.S6[0];
  const cam = camAt([[0, { x: 300, y: 1000, z: 0.95 }], [L, { x: 760, y: 900, z: 1.16 }]], f);
  const labels = ["1억", "3억", "5억", "8억", "12억", "15억", "20억"];
  const bars = labels.map((_, i) => ({ h: interpolate(f, [i * 12, i * 12 + 40], [40, 160 + i * 92], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring }) }));
  return (
    <World cam={cam} bg={SKY}>
      <Dots />
      <Backdrop f={f} seed={7} />
      <div style={{ position: "absolute", left: 80, top: 1480, width: 920, height: 6, background: INK, opacity: 0.8 }} />
      {bars.map((b, i) => (
        <div key={i} style={{ position: "absolute", left: 130 + i * 120, top: 1480 - b.h, width: 80, height: b.h, borderRadius: 18, background: i === 6 ? BLUE : BLUE3 }}>
          <div style={{ position: "absolute", left: -30, top: -66, width: 140, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 36, color: INK }}>{labels[i]}</div>
        </div>
      ))}
      <Plu x={260} y={1820} h={240} seed={41} color="blue" armUp={0.9} look={{ x: 0.5, y: -1 }} lift={Math.max(0, Math.sin(f / 7)) * 24} happy={1} emote="!" emoteT={f % 26} />
      <Plu x={820} y={1820} h={240} seed={42} color="sky" armUp={0.8} look={{ x: -0.5, y: -1 }} lift={Math.max(0, Math.sin(f / 7 + 1.5)) * 24} happy={1} />
    </World>
  );
};

// ── S7 집을 못 삼: 줌아웃, 10억 지갑 vs 30억 가격표, 주저앉은 플루 ──
const S7: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S7[1] - SCENES.S7[0];
  const cam = camAt([[0, { x: 300, y: 1000, z: 1.5 }], [L, { x: 540, y: 960, z: 0.95 }]], f);
  const xIn = interpolate(f, [24, 42], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
  return (
    <World cam={cam} bg={SKY2}>
      <Dots />
      <Backdrop f={f} seed={7} />
      <Card x={140} y={560} w={380} h={300}>
        <div style={{ position: "absolute", left: 50, top: 70, fontFamily: "Pretendard", fontWeight: 900, fontSize: 96, color: INK }}>10억</div>
        <div style={{ position: "absolute", left: 50, top: 190, fontFamily: "Pretendard", fontWeight: 700, fontSize: 36, color: BLUE2 }}>내 통장</div>
      </Card>
      <Pill x={700} y={690} text="30억" size={110} />
      <div style={{ position: "absolute", left: 580, top: 800, width: 240, height: 20, borderRadius: 10, background: BLUE, transform: "rotate(-18deg)", transformOrigin: "left center", opacity: xIn }} />
      <div style={{ position: "absolute", left: 540, top: 1000, width: 360, height: 360, borderRadius: "50%", background: "transparent", border: `6px dashed ${BLUE2}`, boxSizing: "border-box", opacity: 0.5 }} />
      <Coin x={260} y={1000} r={46} />
      <Coin x={320} y={960} r={46} />
      <Coin x={290} y={900} r={46} />
      {/* 가격 상승 화살표 */}
      <div style={{ position: "absolute", left: 880, top: 900 - ((f * 3) % 240), width: 14, height: 360, background: BLUE2 }} />
      <div style={{ position: "absolute", left: 866, top: 880 - ((f * 3) % 240), width: 0, height: 0, borderLeft: "21px solid transparent", borderRight: "21px solid transparent", borderBottom: `30px solid ${BLUE2}` }} />
      {/* 생각 풍선: 집 픽토그램 + X */}
      <div style={{ position: "absolute", left: 620, top: 1000, width: 22, height: 22, borderRadius: "50%", background: WHITE, border: `4px solid ${BLUE2}`, boxSizing: "border-box" }} />
      <div style={{ position: "absolute", left: 650, top: 960, width: 36, height: 36, borderRadius: "50%", background: WHITE, border: `4px solid ${BLUE2}`, boxSizing: "border-box" }} />
      <div style={{ position: "absolute", left: 660, top: 740, width: 300, height: 200, borderRadius: 100, background: WHITE, border: `6px solid ${BLUE2}`, boxSizing: "border-box" }}>
        <HouseIcon x={100} y={40} s={0.5} />
        <div style={{ position: "absolute", left: 80, top: 80, width: 140, height: 12, borderRadius: 6, background: BLUE, transform: "rotate(45deg)" }} />
        <div style={{ position: "absolute", left: 80, top: 80, width: 140, height: 12, borderRadius: 6, background: BLUE, transform: "rotate(-45deg)" }} />
      </div>
      {/* 잔고 vs 집값 막대 */}
      <div style={{ position: "absolute", left: 60, top: 1240, fontFamily: "Pretendard", fontWeight: 700, fontSize: 32, color: INK }}>내 잔고</div>
      <div style={{ position: "absolute", left: 60, top: 1284, width: 120, height: 36, borderRadius: 12, background: BLUE3 }} />
      <div style={{ position: "absolute", left: 60, top: 1346, fontFamily: "Pretendard", fontWeight: 700, fontSize: 32, color: INK }}>집값</div>
      <div style={{ position: "absolute", left: 60, top: 1390, width: 420, height: 36, borderRadius: 12, background: BLUE }} />
      <Plu x={540} y={1560} h={420} seed={53} color="blue" squash={-0.22 - 0.03 * Math.sin(f / 18)} tilt={3 + 2 * Math.sin(f / 22)} look={{ x: 0.3, y: 0.8 }} emote="sweat" emoteT={f - 12} />
      <Plu x={180} y={1700} h={220} seed={51} color="sky" squash={-0.15} tilt={-6} look={{ x: 0.8, y: 0.3 }} />
      <Plu x={900} y={1700} h={220} seed={52} color="steel" squash={-0.2} tilt={6} look={{ x: -0.8, y: 0.3 }} />
    </World>
  );
};

// ── S8 인포그래픽: 가로 쓸어넘김, 막대 상승 ──
const S8: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S8[1] - SCENES.S8[0];
  const cam = camAt([[0, { x: 250, y: 960, z: 1.05 }], [L, { x: 830, y: 960, z: 1.05 }]], f);
  const moneyH = interpolate(f, [10, 90], [120, 560], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const goodsH = interpolate(f, [40, 110], [60, 200], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  return (
    <World cam={cam} bg={SKY}>
      <Dots />
      <Backdrop f={f} seed={7} />
      <Card x={90} y={560} w={900} h={820}>
        <div style={{ position: "absolute", left: 160, top: 640 - moneyH + 80, width: 220, height: moneyH, background: BLUE, borderRadius: 26 }} />
        <div style={{ position: "absolute", left: 540, top: 640 - goodsH + 80, width: 220, height: goodsH, background: BLUE3, borderRadius: 26 }} />
        <div style={{ position: "absolute", left: 60, top: 720, width: 780, height: 6, background: INK, opacity: 0.8 }} />
        <div style={{ position: "absolute", left: 160, top: 745, width: 220, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 56, color: INK }}>돈</div>
        <div style={{ position: "absolute", left: 540, top: 745, width: 220, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 56, color: INK }}>물건</div>
      </Card>
      {[0, 1, 2].map((i) => <Coin key={i} x={1180 + i * 60} y={600 + bob(f, i, 14, 70 + i * 10)} r={24} />)}
      <Plu x={120} y={1640} h={260} seed={81} color="sky" look={{ x: 0.8, y: -0.4 }} tilt={-4} emote="?" emoteT={f - 40} />
      <Plu x={960} y={1640} h={260} seed={82} color="steel" look={{ x: -0.8, y: -0.4 }} tilt={4} />
    </World>
  );
};

// ── S9 장바구니: 카트가 굴러오며 물건이 담김, 카메라 트래킹 ──
const S9: React.FC = () => {
  const f = useCurrentFrame();
  const cartX = interpolate(f, [0, 60], [-300, 540], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const cam: Cam = { x: cartX, y: 1200, z: 1.0, blur: 1.5 + Math.max(0, 1 - f / 14) * 5 };
  const drop = (t0: number, dy: number) => interpolate(f, [t0, t0 + 16], [-500, dy], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
  const wheelRot = (cartX * 0.8) % 360;
  return (
    <World cam={cam} bg={SKY2}>
      <Dots />
      <Backdrop f={f} seed={7} />
      <div style={{ position: "absolute", left: cartX - 220, top: 1100 + drop(30, 0), width: 440, height: 300, zIndex: 2 }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 440, height: 220, borderRadius: 24, border: `14px solid ${BLUE}`, boxSizing: "border-box", background: WHITE }} />
        <div style={{ position: "absolute", left: 40, top: 240, width: 60, height: 60, borderRadius: "50%", background: BLUE, transform: `rotate(${wheelRot}deg)` }} />
        <div style={{ position: "absolute", left: 340, top: 240, width: 60, height: 60, borderRadius: "50%", background: BLUE, transform: `rotate(${wheelRot}deg)` }} />
        <div style={{ position: "absolute", left: 60, top: 40 + drop(40, 0) * 0, width: 0, height: 0 }}>
          <div style={{ position: "absolute", left: 0, top: drop(40, 0), width: 0, height: 0 }}>
            <CupIcon x={40} y={-70} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 220, top: drop(52, 0) - 60, zIndex: 3 }}>
          <CarIcon x={0} y={0} s={0.7} />
        </div>
      </div>
      {/* 저울: 왼쪽 코인, 오른쪽 상품 */}
      <div style={{ position: "absolute", left: 300, top: 640, width: 480, height: 12, borderRadius: 6, background: BLUE }} />
      <div style={{ position: "absolute", left: 532, top: 652, width: 16, height: 240, background: BLUE2 }} />
      <div style={{ position: "absolute", left: 470, top: 880, width: 140, height: 16, borderRadius: 8, background: BLUE2 }} />
      <div style={{ position: "absolute", left: 220, top: 700, width: 200, height: 14, borderRadius: 7, background: BLUE3 }} />
      <Coin x={260} y={680} r={24} /><Coin x={300} y={680} r={24} /><Coin x={340} y={680} r={24} /><Coin x={320} y={640} r={24} />
      <div style={{ position: "absolute", left: 680, top: 700, width: 200, height: 14, borderRadius: 7, background: BLUE3 }} />
      <CupIcon x={720} y={520} />
      <div style={{ position: "absolute", left: 830, top: 560, width: 90, height: 120, borderRadius: 14, background: BLUE2 }} />
      <div style={{ position: "absolute", left: 90, top: 1290, width: 0, height: 0 }} />
      {/* 영수증 카드 */}
      <div style={{ position: "absolute", left: 40, top: 1180, width: 240, height: 300, background: WHITE, borderRadius: 24, borderTop: `18px solid ${BLUE}`, boxSizing: "border-box" }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: "absolute", left: 30, top: 60 + i * 52, width: 180 - (i % 2) * 40, height: 14, borderRadius: 7, background: BLUE3 }} />
        ))}
      </div>
      {/* 구매 경로 점선 */}
      <div style={{ position: "absolute", left: 0, top: 1660, width: 1080, height: 0, borderTop: `6px dashed ${BLUE3}` }} />
      <Plu x={cartX + 320} y={1880} h={400} seed={61} color="blue" look={{ x: -0.6, y: -0.9 }} happy={0.4} emote="?" emoteT={f - 30} />
      <Plu x={cartX - 400} y={1700} h={240} seed={62} color="sky" look={{ x: 0.6, y: -0.9 }} happy={0.6} />
    </World>
  );
};

// ── S10a 선택지 카드: 천천히 다가감, 세 장의 카드(집·차·카페) ──
const S10a: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S10a[1] - SCENES.S10a[0];
  const cam = camAt([[0, { x: 540, y: 1000, z: 0.9 }], [L, { x: 540, y: 1000, z: 1.12 }]], f);
  const pop = (i: number) => interpolate(f, [6 + i * 8, 22 + i * 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
  return (
    <World cam={cam} bg={SKY}>
      <Dots />
      <Backdrop f={f} seed={7} />
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ position: "absolute", left: 60 + i * 330, top: 760, width: 300, height: 420, background: WHITE, borderRadius: 36, borderTop: `20px solid ${BLUE}`, boxSizing: "border-box", transform: `scale(${pop(i)}) rotate(${(i - 1) * 2}deg)`, boxShadow: "0 16px 0 rgba(6,69,181,0.12)" }}>
          <div style={{ position: "absolute", left: 50, top: 110 }}>
            {i === 0 && <HouseIcon x={0} y={0} s={0.8} />}
            {i === 1 && <CarIcon x={0} y={20} s={0.8} />}
            {i === 2 && <CupIcon x={20} y={0} />}
          </div>
          <div style={{ position: "absolute", left: 0, top: 320, width: 300, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 48, color: INK }}>{["집", "자동차", "카페"][i]}</div>
        </div>
      ))}
      <Plu x={540} y={1640} h={340} seed={71} color="blue" look={{ x: 0, y: -1 }} happy={0.3} emote="?" emoteT={f - 12} />
    </World>
  );
};

// ── S10b 팔로우: 줌아웃으로 버튼 공개, 버튼 누름, 하트·알림 떠오름 ──
const S10b: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S10b[1] - SCENES.S10b[0];
  const cam = camAt([[0, { x: 540, y: 960, z: 1.45 }], [L, { x: 540, y: 960, z: 0.95 }]], f);
  const press = interpolate(f, [18, 24, 32], [1, 0.9, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <World cam={cam} bg={SKY2}>
      <Dots />
      <Backdrop f={f} seed={7} />
      <Card x={140} y={560} w={800} h={560}>
        <div style={{ position: "absolute", left: 60, top: 60, fontFamily: "Pretendard", fontWeight: 900, fontSize: 60, color: INK }}>경제 이야기</div>
        <div style={{ position: "absolute", left: 60, top: 150, width: 680, height: 260, borderRadius: 30, background: BLUE3 }} />
      </Card>
      <div style={{ position: "absolute", left: 540, top: 1170, transform: `translate(-50%, -50%) scale(${press})`, background: BLUE, color: WHITE, borderRadius: 999, padding: "34px 90px", fontFamily: "Pretendard", fontWeight: 900, fontSize: 84, whiteSpace: "nowrap", boxShadow: "0 14px 0 rgba(6,69,181,0.3)" }}>
        팔로우 +
      </div>
      {[0, 1, 2, 3].map((i) => {
        const t = (f - i * 14) % 56;
        return <div key={i} style={{ position: "absolute", left: 300 + i * 160, top: 1170 - t * 8, width: 60, height: 60, borderRadius: "50%", background: BLUE2, opacity: 1 - t / 56 }} />;
      })}
      <Plu x={180} y={1680} h={260} seed={91} color="blue" wave={1} look={{ x: 0.7, y: -0.9 }} happy={1} />
      <Plu x={420} y={1720} h={240} seed={92} color="sky" armUp={0.8} look={{ x: 0, y: -0.9 }} happy={1} lift={Math.max(0, Math.sin(f / 8)) * 18} />
      <Plu x={660} y={1720} h={240} seed={93} color="steel" armUp={0.7} look={{ x: -0.3, y: -0.9 }} happy={1} lift={Math.max(0, Math.sin(f / 8 + 2)) * 18} />
      <Plu x={900} y={1680} h={260} seed={94} color="indigo" armUp={0.6} look={{ x: -0.6, y: -0.9 }} happy={1} wave={0.6} />
    </World>
  );
};

// ── 자막 (Ep01과 동일한 대사) ──
const SUB: Record<string, Beat> = {
  S1: { id: "s1", dur: SCENES.S1[1] - SCENES.S1[0], speak: 0.7, lines: [{ t: "어느 날, 모든 플루의 통장에,", k: "l" }, { t: "*10억 원*이 들어왔습니다.", k: "h" }] },
  S2: { id: "s2", dur: SCENES.S2[1] - SCENES.S2[0], speak: 0.7, lines: [{ t: "이제 아무도,", k: "l" }, { t: "가난하지 않겠죠?", k: "h" }] },
  S3: { id: "s3", dur: SCENES.S3[1] - SCENES.S3[0], speak: 0.7, lines: [{ t: "플루들은 신이 나서,", k: "l" }, { t: "*자동차와 집*을 사러 달려갔습니다.", k: "h" }] },
  S4: { id: "s4", dur: SCENES.S4[1] - SCENES.S4[0], speak: 0.7, lines: [{ t: "그런데,", k: "l" }, { t: "문제가 생겼습니다.", k: "h" }] },
  S5: { id: "s5", dur: SCENES.S5[1] - SCENES.S5[0], speak: 0.7, lines: [{ t: "돈은 엄청나게 많아졌는데,", k: "l" }, { t: "*자동차와 집*은, 그대로였거든요.", k: "h" }] },
  S6: { id: "s6", dur: SCENES.S6[1] - SCENES.S6[0], speak: 0.7, lines: [{ t: "서로 더 많은 돈을 내겠다며,", k: "l" }, { t: "*물건값*은 점점 올라갔습니다.", k: "h" }] },
  S7: { id: "s7", dur: SCENES.S7[1] - SCENES.S7[0], speak: 0.7, lines: [{ t: "결국, 10억을 가지고도,", k: "l" }, { t: "원하는 집을 사기 어려워진 플루들.", k: "h" }] },
  S8: { id: "s8", dur: SCENES.S8[1] - SCENES.S8[0], speak: 0.7, lines: [{ t: "돈이 많아지는 것과,", k: "l" }, { t: "*부유해지는 것*은 다르기 때문입니다.", k: "h" }] },
  S9: { id: "s9", dur: SCENES.S9[1] - SCENES.S9[0], speak: 0.7, lines: [{ t: "경제에서 중요한 건,", k: "l" }, { t: "*무엇을 살 수 있느냐는* 거죠.", k: "h" }] },
  S10a: { id: "s10a", dur: SCENES.S10a[1] - SCENES.S10a[0], speak: 0.7, lines: [{ t: "여러분이라면,", k: "l" }, { t: "*무엇부터* 사실 건가요?", k: "h" }] },
  S10b: { id: "s10b", dur: SCENES.S10b[1] - SCENES.S10b[0], speak: 0.7, lines: [{ t: "더 재미있는 경제 이야기,", k: "l" }, { t: "플루를 팔로우해 주세요!", k: "h" }] },
};

// 장면 전환: 원형 아이리스
const Iris: React.FC = () => {
  const f = useCurrentFrame();
  const bounds = [SCENES.S2[0], SCENES.S3[0], SCENES.S4[0], SCENES.S5[0], SCENES.S6[0], SCENES.S7[0], SCENES.S8[0], SCENES.S9[0], SCENES.S10a[0], SCENES.S10b[0]];
  const D = 12;
  const MAX = 1500;
  let r = -1;
  for (const b of bounds) {
    if (f >= b - D && f < b) r = interpolate(f, [b - D, b], [MAX, 0], { easing: Easing.in(Easing.cubic) });
    else if (f >= b && f < b + D) r = interpolate(f, [b, b + D], [0, MAX], { easing: Easing.out(Easing.cubic) });
  }
  if (r < 0) return null;
  const mask = `radial-gradient(circle ${r}px at 540px 960px, transparent ${r}px, #000 ${r + 1}px)`;
  return <AbsoluteFill style={{ background: INK, WebkitMaskImage: mask, maskImage: mask }} />;
};

const Scene: React.FC<{ k: keyof typeof SCENES; children: React.ReactNode }> = ({ k, children }) => (
  <Sequence from={SCENES[k][0]} durationInFrames={SCENES[k][1] - SCENES[k][0]}>
    {children}
    <Kinetic beat={SUB[k]} start={0} speak={0.7} />
  </Sequence>
);

export const Ep04: React.FC = () => (
  <AbsoluteFill style={{ background: SKY }}>
    <Scene k="S1"><S1 /></Scene>
    <Scene k="S2"><S2 /></Scene>
    <Scene k="S3"><S3 /></Scene>
    <Scene k="S4"><S4 /></Scene>
    <Scene k="S5"><S5 /></Scene>
    <Scene k="S6"><S6 /></Scene>
    <Scene k="S7"><S7 /></Scene>
    <Scene k="S8"><S8 /></Scene>
    <Scene k="S9"><S9 /></Scene>
    <Scene k="S10a"><S10a /></Scene>
    <Scene k="S10b"><S10b /></Scene>
    <Iris />
  </AbsoluteFill>
);
