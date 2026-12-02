import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Mascot } from "../blue/Mascot";
import { Beat, Kinetic } from "../blue/Kinetic";
import { bob } from "../blue/theme";
import { C } from "./palette";
import { Bill, Car, Cloud, FlowerBed, House, Lamp, PriceTag, Shop, Tree } from "./assets";

// ─────────────────────────────────────────────────────────────
// EP.01 Ep03: 모션그래픽 중심 + 플루 한두 명. 배경이 어색한 장면은 환경 대신 그래픽으로 구성.
// 환경이 살아 있는 장면은 S3(상점가 달리기) 하나.
// 대사·시간은 Ep01과 동일.
// ─────────────────────────────────────────────────────────────

const FPS = 30;
const F = (t: number) => Math.round(t * FPS);
const ease = Easing.bezier(0.45, 0, 0.15, 1);
const spring = Easing.bezier(0.3, 1.4, 0.5, 1);
type P = React.ComponentProps<typeof Mascot>;
const Plu = (p: P) => <Mascot armRFree={0.8} armLFree={0.8} {...p} />;
const rnd = (s: number) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export const SCENES = {
  S1: [F(0), F(4.83)], S2: [F(4.83), F(7.92)], S3: [F(7.92), F(12.31)], S4: [F(12.31), F(14.98)],
  S5: [F(14.98), F(20.25)], S6: [F(20.25), F(26.92)], S7: [F(26.92), F(32.05)], S8: [F(32.05), F(36.96)],
  S9: [F(36.96), F(43.63)], S10a: [F(43.63), F(48.35)], S10b: [F(48.35), F(53.15)],
} as const;
export const EP03_DURATION = F(53.15);

// 장면 안 천천히 줌인 + 미세 떨림
const Shot: React.FC<{ len: number; z0?: number; z1?: number; bg?: string; children: React.ReactNode }> = ({ len, z0 = 1.0, z1 = 1.05, bg = C.paper, children }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, len], [z0, z1], { extrapolateRight: "clamp", easing: ease });
  const dx = Math.sin(f * 0.07) * 3;
  const dy = Math.cos(f * 0.05) * 2;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: bg }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "540px 960px", transform: `translate(${dx}px, ${dy}px) scale(${z})` }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

// 점 패턴 배경 (환경 대신 그래픽 질감)
const DotBg: React.FC<{ base?: string; dot?: string }> = ({ base = C.paper, dot = C.wallShade }) => (
  <div style={{ position: "absolute", left: -40, top: -40, width: 1160, height: 2000, background: `radial-gradient(${dot} 3px, transparent 3px) 0 0 / 56px 56px, ${base}` }} />
);

// 큰 원 장식 (천천히 떠다님)
const Orbs: React.FC<{ f: number }> = ({ f }) => (
  <>
    <div style={{ position: "absolute", left: 620, top: 180 + bob(f, 1, 10, 150), width: 520, height: 520, borderRadius: "50%", background: C.skyLow }} />
    <div style={{ position: "absolute", left: -160, top: 1150 + bob(f, 2, 12, 170), width: 420, height: 420, borderRadius: "50%", background: C.wallBlue }} />
  </>
);

// 바닥선
const Floor: React.FC<{ y: number }> = ({ y }) => (
  <div style={{ position: "absolute", left: -100, top: y, width: 1300, height: 6, background: C.wallShade }} />
);

// ── S1 통장 알림: 카드가 떨어지고 코인이 터지며 "+10억 원" ──
const S1: React.FC = () => {
  const f = useCurrentFrame();
  const coins = Array.from({ length: 12 }).map((_, i) => {
    const a = (i / 12) * Math.PI * 2 + rnd(i) * 0.4;
    const R = 380 + rnd(i + 3) * 160;
    const t = interpolate(f, [24 + i * 0.6, 44 + i * 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
    return { x: 540 + Math.cos(a) * R * t, y: 960 + Math.sin(a) * R * t, o: t };
  });
  return (
    <Shot len={SCENES.S1[1] - SCENES.S1[0]} z0={1.0} z1={1.04} bg={C.paper}>
      <DotBg />
      {[0, 1, 2].map((i) => {
        const t = f - (4 + i * 6);
        const y = interpolate(t, [0, 16], [-500, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
        return (
          <div key={i} style={{ position: "absolute", left: 220 + i * 18, top: 360 + i * 46 + y, width: 640, height: 300, borderRadius: 40, background: i === 2 ? C.blue : C.blueSoft, transform: `rotate(${(i - 1) * 4}deg)`, boxShadow: "0 18px 0 rgba(10,26,74,0.08)" }} />
        );
      })}
      {coins.map((c, i) => (
        <div key={i} style={{ position: "absolute", left: c.x - 26, top: c.y - 26, width: 52, height: 52, borderRadius: "50%", background: C.accent, opacity: c.o, border: `5px solid ${C.accentDeep}`, boxSizing: "border-box" }} />
      ))}
      <div style={{ position: "absolute", left: 0, top: 1040, width: 1080, display: "flex", justifyContent: "center" }}>
        <PriceTag x={540} y={0} text="+10억 원" size={120} />
      </div>
      <Plu x={300} y={1680} h={300} seed={1} color="blue" armUp={interpolate(f, [30, 46], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} happy={f > 50 ? 1 : 0} emote={f > 22 && f < 70 ? "!" : undefined} emoteT={f - 22} look={{ x: 0.5, y: -0.9 }} />
    </Shot>
  );
};

// ── S2 잔액 카드: 숫자가 올라가고 막대가 찬다 ──
const S2: React.FC = () => {
  const f = useCurrentFrame();
  const cnt = interpolate(f, [4, 40], [0, 1], { extrapolateRight: "clamp", easing: ease });
  const shown = Math.round(cnt * 1000000000);
  return (
    <Shot len={SCENES.S2[1] - SCENES.S2[0]} z0={1.02} z1={1.1} bg={C.sky}>
      <Orbs f={f} />
      <div style={{ position: "absolute", left: 80, top: 760 + bob(f, 1, 6, 90), width: 920, height: 380, background: C.frame, borderRadius: 48, boxShadow: "0 16px 0 rgba(10,26,74,0.08)" }}>
        <div style={{ position: "absolute", left: 70, top: 60, fontFamily: "Pretendard", fontWeight: 700, fontSize: 54, color: C.roofDark }}>플루 통장</div>
        <div style={{ position: "absolute", left: 70, top: 150, fontFamily: "Pretendard", fontWeight: 900, fontSize: 78, color: C.ink, whiteSpace: "nowrap" }}>
          {shown.toLocaleString("ko-KR")}원
        </div>
        <div style={{ position: "absolute", left: 70, top: 300, width: 780, height: 24, borderRadius: 12, background: C.wallShade }}>
          <div style={{ width: `${cnt * 100}%`, height: "100%", borderRadius: 12, background: C.accent }} />
        </div>
      </div>
      <Plu x={800} y={1640} h={340} seed={2} color="blue" look={{ x: -0.3, y: -1 }} happy={interpolate(f, [30, 46], [0, 1], { extrapolateRight: "clamp" })} armUp={interpolate(f, [28, 44], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} emote={f > 36 ? "spark" : undefined} emoteT={f - 36} />
    </Shot>
  );
};

// ── S3 상점가 달리기 (환경 유지: 자연스럽다고 확인된 장면) ──
const S3: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S3[1] - SCENES.S3[0];
  const pan = interpolate(f, [0, L], [60, -60], { extrapolateRight: "clamp" });
  return (
    <Shot len={L} z0={1.0} z1={1.04} bg={C.skyLow}>
      <div style={{ position: "absolute", left: pan, top: 0 }}>
        <Shop x={140} base={1020} w={300} h={300} wall={C.wallMint} awn="#B9CDBF" />
        <Shop x={470} base={1020} w={300} h={280} wall={C.wallBlue} awn="#C4D3E6" />
        <Shop x={800} base={1020} w={300} h={300} wall={C.wallSand} awn="#D5C3A3" />
        <Shop x={1130} base={1020} w={300} h={280} wall={C.wall} awn="#D7CFBF" />
        <Tree x={60} base={1140} r={58} />
        <Tree x={600} base={1140} r={54} />
        <Lamp x={330} base={1240} />
        <Lamp x={930} base={1240} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 1200, width: 1080, height: 720, background: C.road }} />
      <div style={{ position: "absolute", left: 0, top: 1480, width: 1080, height: 6, background: C.line }} />
      <div style={{ position: "absolute", left: 0, top: 1700, width: 1080, height: 6, background: C.line }} />
      <FlowerBed x={260} base={1880} w={380} />
      <FlowerBed x={800} base={1880} w={380} />
      {[190, 410, 630, 850].map((x, i) => (
        <Plu key={i} x={x + (rnd(i + 11) - 0.5) * 50} y={1540 + rnd(i + 20) * 110} h={210 + rnd(i + 5) * 60} seed={10 + i} color={(["blue", "sky", "steel", "indigo"] as const)[i]} walk={1} look={{ x: 1, y: -0.2 }} happy={1} tilt={-4} emote={i === 0 ? "!" : undefined} emoteT={f - 10} />
      ))}
    </Shot>
  );
};

// ── S4 문제 발생: 가운데 자동차(노랑), 원형 궤도에 플루 다섯 ──
const S4: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Shot len={SCENES.S4[1] - SCENES.S4[0]} z0={0.96} z1={1.0} bg={C.paper}>
      <DotBg />
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <div key={r} style={{ position: "absolute", left: 40 + r * 60, top: 620 + r * 60, width: 1000 - r * 120, height: 1000 - r * 120, borderRadius: "50%", border: `4px dashed ${C.stoneDark}`, boxSizing: "border-box" }} />
      ))}
      <Car x={540} base={1080} w={320} body={C.accent} />
      {[[170, 1400, "sky"], [920, 1400, "steel"], [360, 1700, "blue"], [720, 1700, "indigo"], [540, 1790, "navy"]].map(([x, y, c], i) => (
        <Plu key={i} x={(x as number) + (rnd(i + 30) - 0.5) * 60} y={(y as number) + Math.sin(f / 16 + i) * 4} h={170 + rnd(i + 40) * 70} seed={30 + i} color={c as P["color"]} look={{ x: 0, y: -0.2 }} tilt={Math.sin(f / 20 + i) * 4} emote={i === 3 ? "?" : undefined} emoteT={f - 20} />
      ))}
    </Shot>
  );
};

// ── S5 분할: 왼쪽 돈 더미(노랑), 오른쪽 집·차(그대로, 뉴트럴) ──
const S5: React.FC = () => {
  const f = useCurrentFrame();
  const bills = Array.from({ length: 8 }).map((_, i) => {
    const t = f - (10 + i * 8);
    const y = interpolate(t, [0, 12], [-120, 1520 - i * 56], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
    return { y, rot: (i % 2 ? 1 : -1) * (4 + i) };
  });
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 540, height: 1920, background: C.wallSand }} />
      <div style={{ position: "absolute", left: 540, top: 0, width: 540, height: 1920, background: C.wallBlue }} />
      {bills.map((b, i) => (
        <Bill key={i} x={270 + ((i * 53) % 120) - 60} y={b.y} w={300} rot={b.rot} />
      ))}
      <div style={{ position: "absolute", left: 540, top: 1400, width: 540, height: 520, background: C.wallShade, opacity: 0.6 }} />
      <House x={800} base={1360} w={300} h={300} wall={C.frame} roof={C.roofDark} lit />
      <Car x={800} base={1620} w={260} body="#94A3B4" />
      <Cloud x={800} y={420 + bob(f, 3, 6, 90)} s={0.9} />
    </AbsoluteFill>
  );
};

// ── S6 물건값 상승: 막대가 점점 올라가고, 맨 위에 20억 (노랑) ──
const S6: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S6[1] - SCENES.S6[0];
  const bars = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const target = 160 + i * 88;
    const h = interpolate(f, [i * 12, i * 12 + 40], [40, target], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
    return { h, target };
  });
  const prices = ["1억", "3억", "5억", "8억", "12억", "15억", "20억"];
  const cur = Math.min(6, Math.floor(f / 26));
  return (
    <Shot len={L} z0={1.0} z1={1.06} bg={C.paper}>
      <DotBg />
      {bars.map((b, i) => (
        <div key={i} style={{ position: "absolute", left: 120 + i * 120, top: 1300 - b.h, width: 80, height: b.h, borderRadius: 18, background: i === 6 ? C.accent : C.blueSoft }}>
          <div style={{ position: "absolute", left: -20, top: -64, width: 120, textAlign: "center", fontFamily: "Pretendard", fontWeight: 800, fontSize: 34, color: C.ink, opacity: i <= cur ? 1 : 0.2 }}>{prices[i]}</div>
        </div>
      ))}
      <div style={{ position: "absolute", left: 80, top: 1300, width: 920, height: 6, background: C.ink, opacity: 0.8 }} />
      <Plu x={300} y={1780} h={260} seed={41} color="blue" armUp={0.9} look={{ x: 0.5, y: -1 }} lift={Math.max(0, Math.sin(f / 7)) * 24} happy={1} emote="!" emoteT={f % 26} />
    </Shot>
  );
};

// ── S7 집을 못 삼: 10억 코인, 집 아이콘에 X, 주저앉은 플루 ──
const S7: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S7[1] - SCENES.S7[0];
  const xIn = interpolate(f, [20, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: spring });
  return (
    <Shot len={L} z0={1.1} z1={1.0} bg={C.skyLow}>
      <Orbs f={f} />
      <div style={{ position: "absolute", left: 0, top: 1300, width: 1080, height: 620, background: C.wallShade, opacity: 0.5 }} />
      <Floor y={1300} />
      <div style={{ position: "absolute", left: 620, top: 1000 }}>
        <House x={130} base={300} w={220} h={220} wall={C.frame} roof={C.roof} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 260, height: 260, transform: `scale(${xIn})`, opacity: xIn }}>
          <div style={{ position: "absolute", left: 20, top: 120, width: 230, height: 12, borderRadius: 6, background: C.blue, transform: "rotate(45deg)" }} />
          <div style={{ position: "absolute", left: 20, top: 120, width: 230, height: 12, borderRadius: 6, background: C.blue, transform: "rotate(-45deg)" }} />
        </div>
      </div>
      <PriceTag x={380} y={560} text="10억" size={110} />
      <Plu x={380} y={1500} h={400} seed={53} color="blue" squash={-0.22 - 0.03 * Math.sin(f / 18)} tilt={3 + 2 * Math.sin(f / 22)} look={{ x: 0.3, y: 0.8 }} emote="sweat" emoteT={f - 12} />
    </Shot>
  );
};

// ── S8 인포그래픽: 돈 막대 vs 물건 막대 ──
const S8: React.FC = () => {
  const f = useCurrentFrame();
  const moneyH = interpolate(f, [10, 90], [120, 560], { extrapolateRight: "clamp", easing: ease });
  const goodsH = interpolate(f, [40, 110], [60, 200], { extrapolateRight: "clamp", easing: ease });
  return (
    <Shot len={SCENES.S8[1] - SCENES.S8[0]} z0={1.0} z1={1.04} bg={C.sky}>
      <Orbs f={f} />
      <div style={{ position: "absolute", left: 90, top: 560, width: 900, height: 820, background: C.frame, borderRadius: 48, boxShadow: "0 16px 0 rgba(10,26,74,0.08)" }}>
        <div style={{ position: "absolute", left: 160, top: 640 - moneyH + 40, width: 220, height: moneyH, background: C.accent, borderRadius: 26 }} />
        <div style={{ position: "absolute", left: 540, top: 640 - goodsH + 40, width: 220, height: goodsH, background: C.blueSoft, borderRadius: 26 }} />
        <div style={{ position: "absolute", left: 60, top: 690, width: 780, height: 6, background: C.ink, opacity: 0.8 }} />
        <div style={{ position: "absolute", left: 160, top: 715, width: 220, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 56, color: C.ink }}>돈</div>
        <div style={{ position: "absolute", left: 540, top: 715, width: 220, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 56, color: C.ink }}>물건</div>
      </div>
      <Plu x={120} y={1640} h={260} seed={81} color="sky" look={{ x: 0.8, y: -0.4 }} tilt={-4} emote="?" emoteT={f - 40} />
      <Plu x={960} y={1640} h={260} seed={82} color="steel" look={{ x: -0.8, y: -0.4 }} tilt={4} />
    </Shot>
  );
};

// ── S9 장바구니: 집·차가 바구니에 떨어짐, 플루가 뒤에서 바라봄 ──
const S9: React.FC = () => {
  const f = useCurrentFrame();
  const drop = (t0: number) => interpolate(f, [t0, t0 + 18], [-600, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.3, 0, 0.6, 1.25) });
  return (
    <Shot len={SCENES.S9[1] - SCENES.S9[0]} z0={1.05} z1={1.0} bg={C.paper}>
      <DotBg />
      <div style={{ position: "absolute", left: 300, top: 1000 + drop(40), width: 300, height: 260, zIndex: 3 }}>
        <House x={150} base={250} w={170} h={150} wall={C.frame} roof={C.roof} />
      </div>
      <div style={{ position: "absolute", left: 460, top: 1080 + drop(70), width: 300, height: 200, zIndex: 3 }}>
        <Car x={150} base={180} w={220} body={C.accent} />
      </div>
      <div style={{ position: "absolute", left: 360, top: 1120, width: 360, height: 40, borderRadius: 20, border: `12px solid ${C.roofDark}`, boxSizing: "border-box", zIndex: 2 }} />
      <div style={{ position: "absolute", left: 220, top: 1300, width: 640, height: 330, borderRadius: 36, background: C.frame, border: `10px solid ${C.wallShade}`, boxSizing: "border-box", zIndex: 2 }} />
      <div style={{ position: "absolute", left: 0, top: 0, zIndex: 5 }}>
        <Plu x={540} y={1800} h={420} seed={61} color="blue" look={{ x: 0, y: -0.9 }} happy={0.3} emote="?" emoteT={f - 30} />
      </div>
    </Shot>
  );
};

// ── S10 마무리: 플루 넷이 손 흔들기 ──
const S10: React.FC<{ len: number; z0: number; z1: number; cta?: boolean }> = ({ len, z0, z1, cta = false }) => {
  const f = useCurrentFrame();
  return (
    <Shot len={len} z0={z0} z1={z1} bg={C.skyLow}>
      <Orbs f={f} />
      <Floor y={1640} />
      {cta && <div style={{ position: "absolute", left: 0, top: 560, width: 1080, display: "flex", justifyContent: "center" }}><PriceTag x={540} y={0} text="플루 팔로우 +" size={80} /></div>}
      <Plu x={110} y={1620} h={230} seed={71} color="blue" wave={1} look={{ x: 0.7, y: -0.9 }} happy={1} />
      <Plu x={360} y={1640} h={230} seed={72} color="sky" armUp={0.8} look={{ x: 0, y: -0.9 }} happy={1} lift={Math.max(0, Math.sin(f / 8)) * 18} />
      <Plu x={610} y={1640} h={230} seed={73} color="steel" armUp={0.7} look={{ x: -0.3, y: -0.9 }} happy={1} lift={Math.max(0, Math.sin(f / 8 + 2)) * 18} />
      <Plu x={860} y={1620} h={230} seed={74} color="indigo" armUp={0.6} look={{ x: -0.6, y: -0.9 }} happy={1} wave={0.6} />
    </Shot>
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

// 장면 전환: 원형 아이리스 (닫힘 → 열림)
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
  return <AbsoluteFill style={{ background: C.ink, WebkitMaskImage: mask, maskImage: mask }} />;
};

const Scene: React.FC<{ k: keyof typeof SCENES; children: React.ReactNode }> = ({ k, children }) => (
  <Sequence from={SCENES[k][0]} durationInFrames={SCENES[k][1] - SCENES[k][0]}>
    {children}
    <Kinetic beat={SUB[k]} start={0} speak={0.7} />
  </Sequence>
);

export const Ep03: React.FC = () => (
  <AbsoluteFill style={{ background: C.paper }}>
    <Scene k="S1"><S1 /></Scene>
    <Scene k="S2"><S2 /></Scene>
    <Scene k="S3"><S3 /></Scene>
    <Scene k="S4"><S4 /></Scene>
    <Scene k="S5"><S5 /></Scene>
    <Scene k="S6"><S6 /></Scene>
    <Scene k="S7"><S7 /></Scene>
    <Scene k="S8"><S8 /></Scene>
    <Scene k="S9"><S9 /></Scene>
    <Scene k="S10a"><S10 len={SCENES.S10a[1] - SCENES.S10a[0]} z0={1.0} z1={1.05} /></Scene>
    <Scene k="S10b"><S10 len={SCENES.S10b[1] - SCENES.S10b[0]} z0={1.0} z1={1.06} cta /></Scene>
    <Iris />
  </AbsoluteFill>
);
