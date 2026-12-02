import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Mascot } from "../blue/Mascot";
import { Beat, Kinetic } from "../blue/Kinetic";
import { bob } from "../blue/theme";
import { C } from "./palette";
import { Bill, Car, Cloud, FlowerBed, House, Lamp, PriceTag, Shop, Tree } from "./assets";

// ─────────────────────────────────────────────────────────────
// EP.01 장소 여러 곳 버전 (대사·타이밍은 Ep01과 동일, 장소는 장면마다 다름)
// ─────────────────────────────────────────────────────────────

const FPS = 30;
const F = (t: number) => Math.round(t * FPS);
const ease = Easing.bezier(0.45, 0, 0.15, 1);
type P = React.ComponentProps<typeof Mascot>;
const Plu = (p: P) => <Mascot armRFree={0.8} armLFree={0.8} {...p} />;
const rnd = (s: number) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export const SCENES = {
  S1: [F(0), F(4.83)], S2: [F(4.83), F(7.92)], S3: [F(7.92), F(12.31)], S4: [F(12.31), F(14.98)],
  S5: [F(14.98), F(20.25)], S6: [F(20.25), F(26.92)], S7: [F(26.92), F(32.05)], S8: [F(32.05), F(36.96)],
  S9: [F(36.96), F(43.63)], S10a: [F(43.63), F(48.35)], S10b: [F(48.35), F(53.15)],
} as const;
export const EP02_DURATION = F(53.15);

// 장면 안 천천히 줌인 + 미세 떨림 (화면이 멈추지 않도록)
const Shot: React.FC<{ len: number; z0?: number; z1?: number; children: React.ReactNode }> = ({ len, z0 = 1.0, z1 = 1.06, children }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, len], [z0, z1], { extrapolateRight: "clamp", easing: ease });
  const dx = Math.sin(f * 0.07) * 3;
  const dy = Math.cos(f * 0.05) * 2;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.paper }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "540px 960px", transform: `translate(${dx}px, ${dy}px) scale(${z})` }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

const Floor: React.FC<{ y: number; color?: string }> = ({ y, color = C.stone }) => (
  <div style={{ position: "absolute", left: -100, top: y, width: 1300, height: 1920 - y + 200, background: color }} />
);

// ── S1 은행 로비: 기둥, 전광판, 플루 다섯 명 ──
const S1: React.FC = () => {
  const f = useCurrentFrame();
  const xs = [120, 330, 540, 750, 960];
  return (
    <Shot len={SCENES.S1[1] - SCENES.S1[0]} z0={1.0} z1={1.05}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1200, background: C.wall }} />
      <Floor y={1200} />
      {[60, 380, 700].map((x) => (
        <div key={x} style={{ position: "absolute", left: x, top: 180, width: 120, height: 1020, background: C.wallShade, borderRadius: 8 }} />
      ))}
      <div style={{ position: "absolute", left: 200, top: 300, width: 680, height: 330, borderRadius: 28, background: C.frame, boxShadow: "0 12px 0 rgba(10,26,74,0.08)" }} />
      <div style={{ position: "absolute", left: 240, top: 350, fontFamily: "Pretendard", fontWeight: 700, fontSize: 48, color: C.roofDark }}>플루 은행 전광판</div>
      <FlowerBed x={160} base={1700} w={300} /><Tree x={80} base={1560} r={52} /><Tree x={1010} base={1520} r={56} /><Cloud x={860} y={560} s={0.8} /><Cloud x={180} y={820} s={0.7} /><Lamp x={900} base={1300} />
      {xs.map((x, i) => (
        <Plu
          key={i}
          x={x + (rnd(i + 1) - 0.5) * 80}
          y={1540 + rnd(i + 9) * 60}
          h={180 + rnd(i + 3) * 60}
          seed={i + 1}
          color={(["sky", "blue", "indigo", "steel", "navy"] as const)[i]}
          lift={f > 14 + i * 4 && f < 60 ? Math.max(0, Math.sin((f - (14 + i * 4)) / 5)) * 40 : 0}
          happy={f > 60 ? 1 : 0}
          armUp={interpolate(f, [60 + i * 3, 74 + i * 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
          emote={f > 14 + i * 4 && f < 70 ? "!" : undefined}
          emoteT={f - (14 + i * 4)}
          look={{ x: 0, y: -0.9 }}
        />
      ))}
      <div style={{ position: "absolute", left: 0, top: 700, width: 1080, display: "flex", justifyContent: "center" }}>
        <PriceTag x={540} y={0} text="+10억 원" size={120} />
      </div>
    </Shot>
  );
};

// ── S2 은행 창구: 카운터, 통장 카드, 환호하는 주인공 ──
const S2: React.FC = () => {
  const f = useCurrentFrame();
  const cnt = interpolate(f, [4, 40], [0, 1], { extrapolateRight: "clamp", easing: ease });
  const shown = Math.round(cnt * 1000000000);
  return (
    <Shot len={SCENES.S2[1] - SCENES.S2[0]} z0={1.02} z1={1.1}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1300, background: C.wallBlue }} />
      <Floor y={1300} />
      <div style={{ position: "absolute", left: 0, top: 1280, width: 1080, height: 180, background: C.wallShade }} />
      <div style={{ position: "absolute", left: 90, top: 760 + bob(f, 1, 6, 90), width: 900, height: 360, background: C.frame, borderRadius: 48, boxShadow: "0 16px 0 rgba(10,26,74,0.08)" }}>
        <div style={{ position: "absolute", left: 70, top: 60, fontFamily: "Pretendard", fontWeight: 700, fontSize: 54, color: C.roofDark }}>플루 통장</div>
        <div style={{ position: "absolute", left: 70, top: 150, fontFamily: "Pretendard", fontWeight: 900, fontSize: 78, color: C.ink, whiteSpace: "nowrap" }}>
          {shown.toLocaleString("ko-KR")}원
        </div>
        <div style={{ position: "absolute", left: 70, top: 290, width: 760, height: 22, borderRadius: 11, background: C.wallShade }}>
          <div style={{ width: `${cnt * 100}%`, height: "100%", borderRadius: 11, background: C.accent }} />
        </div>
      </div>
      <Plu x={330} y={1580} h={400} seed={2} color="blue" look={{ x: 0.3, y: -1 }} happy={interpolate(f, [30, 46], [0, 1], { extrapolateRight: "clamp" })} armUp={interpolate(f, [28, 44], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} emote={f > 36 ? "spark" : undefined} emoteT={f - 36} />
      <Plu x={760} y={1600} h={300} seed={3} color="sky" look={{ x: -0.4, y: -1 }} happy={1} />
    </Shot>
  );
};

// ── S3 상점가: 상점 3채, 달리는 플루 4명 ──
const S3: React.FC = () => {
  const f = useCurrentFrame();
  const L = SCENES.S3[1] - SCENES.S3[0];
  const pan = interpolate(f, [0, L], [60, -60], { extrapolateRight: "clamp" });
  return (
    <Shot len={L} z0={1.0} z1={1.04}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: C.skyLow }} />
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
      <FlowerBed x={260} base={1880} w={380} /><FlowerBed x={800} base={1880} w={380} /><Tree x={540} base={1780} r={60} /><Lamp x={60} base={1700} />{[190, 410, 630, 850].map((x, i) => (
        <Plu key={i} x={x + Math.sin(f / 6 + i) * 6 + (rnd(i + 11) - 0.5) * 50} y={1540 + rnd(i + 20) * 110} h={210 + rnd(i + 5) * 60} seed={10 + i} color={(["blue", "sky", "steel", "indigo"] as const)[i]} walk={1} look={{ x: 1, y: -0.2 }} happy={1} tilt={-4} emote={i === 0 ? "!" : undefined} emoteT={f - 10} />
      ))}
    </Shot>
  );
};

// ── S4 광장: 가운데 자동차, 둘러싼 플루 다섯 명 (버드아이 느낌으로 위에서 조금 내려다봄) ──
const S4: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Shot len={SCENES.S4[1] - SCENES.S4[0]} z0={0.95} z1={1.0}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: C.stone }} />
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <div key={r} style={{ position: "absolute", left: 40 + r * 60, top: 620 + r * 60, width: 1000 - r * 120, height: 1000 - r * 120, borderRadius: "50%", border: `4px solid ${C.stoneDark}`, boxSizing: "border-box" }} />
      ))}
      <Tree x={100} base={520} r={60} />
      <Tree x={980} base={540} r={56} />
      <FlowerBed x={100} base={1880} w={260} /><FlowerBed x={980} base={1880} w={260} /><Tree x={60} base={1180} r={54} /><Tree x={1020} base={1200} r={54} /><Car x={540} base={1080} w={320} body={C.accent} />
      {[[170, 1400, "sky"], [920, 1400, "steel"], [360, 1700, "blue"], [720, 1700, "indigo"], [540, 1790, "navy"]].map(([x, y, c], i) => (
        <Plu key={i} x={(x as number) + (rnd(i + 30) - 0.5) * 60} y={(y as number) + Math.sin(f / 16 + i) * 4} h={170 + rnd(i + 40) * 70} seed={30 + i} color={c as P["color"]} look={{ x: 0, y: -0.2 }} tilt={Math.sin(f / 20 + i) * 4} emote={i === 3 ? "?" : undefined} emoteT={f - 20} />
      ))}
    </Shot>
  );
};

// ── S5 분할: 왼쪽 금고(돈 쌓임), 오른쪽 자동차 전시장(그대로) ──
const S5: React.FC = () => {
  const f = useCurrentFrame();
  const bills = Array.from({ length: 8 }).map((_, i) => {
    const t = f - (10 + i * 8);
    const y = interpolate(t, [0, 12], [-120, 1520 - i * 56], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.3, 1.4, 0.5, 1) });
    return { y, rot: (i % 2 ? 1 : -1) * (4 + i) };
  });
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 540, height: 1920, background: C.wall }} />
      <div style={{ position: "absolute", left: 540, top: 0, width: 4, height: 1920, background: C.wallShade }} />
      {bills.map((b, i) => (
        <Bill key={i} x={270 + ((i * 53) % 120) - 60} y={b.y} w={300} rot={b.rot} />
      ))}
      <div style={{ position: "absolute", left: 540, top: 0, width: 540, height: 1920, background: C.skyLow }} />
      <div style={{ position: "absolute", left: 540, top: 1400, width: 540, height: 520, background: C.stone }} />
      <Tree x={980} base={1500} r={50} /><FlowerBed x={800} base={1800} w={360} /><Cloud x={260} y={760} s={0.9} /><Cloud x={560} y={300} s={0.8} /><Car x={800} base={1560} w={300} body="#94A3B4" />
      <Lamp x={990} base={1400} />
      <Cloud x={800} y={420 + bob(f, 3, 6, 90)} s={0.9} />
    </AbsoluteFill>
  );
};

// ── S6 분양 사무소: 모형 집, 가격표 팝, 플루 세 명 ──
const S6: React.FC = () => {
  const f = useCurrentFrame();
  const prices = ["1억", "3억", "5억", "8억", "12억", "15억", "20억"];
  const idx = Math.min(prices.length - 1, Math.floor(f / 26));
  return (
    <Shot len={SCENES.S6[1] - SCENES.S6[0]} z0={1.0} z1={1.12}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1200, background: C.wallMint }} />
      <Floor y={1200} color={C.stoneDark} />
      <House x={540} base={1260} w={380} h={320} wall={C.wall} roof={C.roof} lit />
      <FlowerBed x={540} base={1860} w={700} /><Tree x={90} base={1450} r={60} /><Tree x={990} base={1440} r={58} /><PriceTag x={540} y={560} text={prices[idx]} size={100} />
      {[[200, 1600, "sky"], [540, 1640, "blue"], [880, 1600, "steel"]].map(([x, y, c], i) => (
        <Plu
          key={i}
          x={x as number}
          y={(y as number) + rnd(i + 60) * 40}
          h={230 + rnd(i + 50) * 60}
          seed={40 + i}
          color={c as P["color"]}
          armUp={0.9}
          look={{ x: i === 0 ? 0.6 : i === 2 ? -0.6 : 0, y: -1 }}
          lift={Math.max(0, Math.sin(f / 8 + i)) * 20}
          happy={1}
          wide={i === 1 ? 1 : 0}
          emote={i === 1 ? "!!" : undefined}
          emoteT={f % 26}
        />
      ))}
    </Shot>
  );
};

// ── S7 공원 벤치: 주저앉은 플루 (클로즈업), 흐린 먼 집 ──
const S7: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Shot len={SCENES.S7[1] - SCENES.S7[0]} z0={1.3} z1={1.0}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1200, background: C.skyLow }} />
      <div style={{ position: "absolute", left: 700, top: 700, filter: "blur(3px)" }}>
        <House x={160} base={380} w={220} h={220} wall={C.wallSand} roof={C.roof} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 1200, width: 1080, height: 720, background: C.hillFar }} />
      <div style={{ position: "absolute", left: 300, top: 1420, width: 480, height: 40, borderRadius: 14, background: C.wallShade }} />
      <div style={{ position: "absolute", left: 300, top: 1460, width: 40, height: 120, background: C.wallShade }} />
      <div style={{ position: "absolute", left: 740, top: 1460, width: 40, height: 120, background: C.wallShade }} />
      <Tree x={150} base={1500} r={70} />
      <Plu x={540} y={1470} h={400} seed={53} color="blue" squash={-0.22 - 0.03 * Math.sin(f / 18)} tilt={3 + 2 * Math.sin(f / 22)} look={{ x: 0.3, y: 0.8 }} emote="sweat" emoteT={f - 12} />
      <FlowerBed x={540} base={1880} w={700} /><Tree x={920} base={1500} r={60} /><Lamp x={150} base={1500} /><PriceTag x={540} y={880} text="10억" size={80} />
    </Shot>
  );
};

// ── S8 옥상 전망대: 인포그래픽 카드(돈 막대 vs 물건 막대), 옆 플루 둘 ──
const S8: React.FC = () => {
  const f = useCurrentFrame();
  const moneyH = interpolate(f, [10, 90], [120, 560], { extrapolateRight: "clamp", easing: ease });
  const goodsH = interpolate(f, [40, 110], [60, 200], { extrapolateRight: "clamp", easing: ease });
  return (
    <Shot len={SCENES.S8[1] - SCENES.S8[0]} z0={1.0} z1={1.04}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: C.skyLow }} />
      <Shop x={80} base={1500} w={260} h={260} wall={C.wallBlue} awn="#C4D3E6" />
      <House x={900} base={1500} w={300} h={300} wall={C.wall} roof={C.roofDark} lit />
      <Floor y={1500} color={C.stoneDark} />
      <div style={{ position: "absolute", left: 90, top: 560, width: 900, height: 820, background: C.frame, borderRadius: 48, boxShadow: "0 16px 0 rgba(10,26,74,0.08)" }}>
        <div style={{ position: "absolute", left: 160, top: 640 - moneyH + 40, width: 220, height: moneyH, background: C.accent, borderRadius: 26 }} />
        <div style={{ position: "absolute", left: 540, top: 640 - goodsH + 40, width: 220, height: goodsH, background: C.blueSoft, borderRadius: 26 }} />
        <div style={{ position: "absolute", left: 60, top: 690, width: 780, height: 6, background: C.ink, opacity: 0.8 }} />
        <div style={{ position: "absolute", left: 160, top: 715, width: 220, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 56, color: C.ink }}>돈</div>
        <div style={{ position: "absolute", left: 540, top: 715, width: 220, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 56, color: C.ink }}>물건</div>
      </div>
      <FlowerBed x={540} base={1880} w={800} /><Lamp x={80} base={1560} /><Plu x={120} y={1620} h={260} seed={81} color="sky" look={{ x: 0.8, y: -0.4 }} tilt={-4} emote="?" emoteT={f - 40} />
      <Plu x={960} y={1620} h={260} seed={82} color="steel" look={{ x: -0.8, y: -0.4 }} tilt={4} />
    </Shot>
  );
};

// ── S9 시장 노점: 오버더숄더(플루 뒤에서 장바구니), 집·차가 떨어짐 ──
const S9: React.FC = () => {
  const f = useCurrentFrame();
  const drop = (t0: number) => interpolate(f, [t0, t0 + 18], [-600, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.3, 0, 0.6, 1.25) });
  return (
    <Shot len={SCENES.S9[1] - SCENES.S9[0]} z0={1.05} z1={1.0}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: C.wall }} />
      <div style={{ position: "absolute", left: 0, top: 260, width: 1080, height: 120, background: C.wallMint }} />
      <Shop x={200} base={900} w={300} h={300} wall={C.wallMint} awn="#B9CDBF" />
      <Shop x={880} base={900} w={300} h={300} wall={C.wallBlue} awn="#C4D3E6" />
      <div style={{ position: "absolute", left: 300, top: 0, width: 480, height: 1920, background: C.wallShade, opacity: 0.2 }} />
      <div style={{ position: "absolute", left: 300, top: 1000 + drop(40), width: 300, height: 260, zIndex: 3 }}>
        <House x={150} base={250} w={170} h={150} wall={C.wall} roof={C.roof} />
      </div>
      <div style={{ position: "absolute", left: 460, top: 1080 + drop(70), width: 300, height: 200, zIndex: 3 }}>
        <Car x={150} base={180} w={220} body={C.accent} />
      </div>
      <div style={{ position: "absolute", left: 120, top: 1300, width: 840, height: 330, borderRadius: 36, background: "#D0D8DF", border: "10px solid #B5C0CB", boxSizing: "border-box", zIndex: 2 }} />
      <FlowerBed x={120} base={1900} w={260} /><FlowerBed x={960} base={1900} w={260} /><Tree x={60} base={1260} r={56} /><Tree x={1020} base={1240} r={56} />
      <div style={{ position: "absolute", left: 0, top: 0, zIndex: 5 }}><Plu x={540} y={1800} h={420} seed={61} color="blue" look={{ x: 0, y: -0.9 }} happy={0.3} emote="?" emoteT={f - 30} /></div>
    </Shot>
  );
};

// ── S10 기차역 앞 광장: 플루 넷이 손 흔들기 ──
const S10: React.FC<{ len: number; z0: number; z1: number }> = ({ len, z0, z1 }) => {
  const f = useCurrentFrame();
  return (
    <Shot len={len} z0={z0} z1={z1}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: C.skyLow }} />
      <div style={{ position: "absolute", left: 0, top: 360, width: 1080, height: 160, background: C.hillNear }} />
      <div style={{ position: "absolute", left: 0, top: 1120, width: 1080, height: 800, background: C.stone }} />
      <Lamp x={80} base={1200} />
      <Lamp x={1000} base={1200} />
      <Tree x={520} base={1120} r={60} />
      <Tree x={150} base={1140} r={60} /><Tree x={920} base={1140} r={60} /><FlowerBed x={540} base={1780} w={860} /><Cloud x={260} y={180} s={1.2} /><Cloud x={820} y={120} s={1} /><Plu x={110} y={1600} h={200 + rnd(1) * 70} seed={71} color="blue" wave={1} look={{ x: 0.7, y: -0.9 }} happy={1} />
      <Plu x={360} y={1640} h={200 + rnd(2) * 70} seed={72} color="sky" armUp={0.8} look={{ x: 0, y: -0.9 }} happy={1} lift={Math.max(0, Math.sin(f / 8)) * 18} />
      <Plu x={610} y={1640} h={200 + rnd(3) * 70} seed={73} color="steel" armUp={0.7} look={{ x: -0.3, y: -0.9 }} happy={1} lift={Math.max(0, Math.sin(f / 8 + 2)) * 18} />
      <Plu x={860} y={1600} h={200 + rnd(4) * 70} seed={74} color="indigo" armUp={0.6} look={{ x: -0.6, y: -0.9 }} happy={1} wave={0.6} />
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

export const Ep02: React.FC = () => (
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
    <Scene k="S10b"><S10 len={SCENES.S10b[1] - SCENES.S10b[0]} z0={1.0} z1={1.06} /></Scene>
    <Iris />
  </AbsoluteFill>
);
