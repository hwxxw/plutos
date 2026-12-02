import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Mascot } from "../blue/Mascot";
import { Beat, Kinetic } from "../blue/Kinetic";
import { bob } from "../blue/theme";
import { C } from "./palette";
import { Bill, Car, Cloud, FlowerBed, Hill, House, Lamp, PriceTag, Shop, Tree } from "./assets";

// ─────────────────────────────────────────────────────────────
// 플루의 경제 실험실 EP.01 — 모든 사람이 부자가 되면 정말 행복해질까?
// Remotion(SVG+React) 버전. 해설 3인칭 · 플루는 말없이 표정·몸짓 · 자막은 Kinetic(전 릴스와 동일).
// 원칙: 빈 공간 없음 · 정지 화면 없음 · 플루끼리 겹침 없음 · 색은 파랑 + 뉴트럴 + 강조 노랑(사물만).
// 구도는 장면마다 다르게: 트래킹·돌리인·버드아이·POV·분할·클로즈업·풀아웃·오버더숄더.
// 장면 시작 시각은 내레이션 문장 시작(ep1v4_times.json)에 맞춘 값.
// ─────────────────────────────────────────────────────────────

const FPS = 30;
const F = (t: number) => Math.round(t * FPS);
const ease = Easing.bezier(0.25, 0.9, 0.25, 1);

type Cam = { x: number; y: number; z: number; rx?: number; rz?: number };
const camAt = (keys: [number, Cam][], f: number): Cam => {
  const fr = keys.map((k) => k[0]);
  const pick = (g: (c: Cam) => number) =>
    interpolate(f, fr, keys.map((k) => g(k[1])), { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const shake = Math.sin(f * 0.9) * 0.6; // 아주 작은 떨림: 카메라도 멈추지 않는다
  return { x: pick((c) => c.x) + shake, y: pick((c) => c.y), z: pick((c) => c.z), rx: pick((c) => c.rx ?? 0), rz: pick((c) => c.rz ?? 0) + shake * 0.05 };
};

// 세계(카메라 적용). 깊이 d: 1 = 카메라와 함께 움직임(가까움), 0 = 아주 먼 곳(거의 안 움직임)
const World: React.FC<{ cam: Cam; children: React.ReactNode; persp?: number }> = ({ cam, children, persp = 1500 }) => (
  <AbsoluteFill style={{ perspective: persp, overflow: "hidden", background: C.paper }}>
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1080,
        height: 1920,
        transformOrigin: "540px 960px",
        transform: `translate(${cam.z * (540 - cam.x)}px, ${cam.z * (960 - cam.y)}px) scale(${cam.z}) rotateX(${cam.rx ?? 0}deg) rotateZ(${cam.rz ?? 0}deg)`,
      }}
    >
      {children}
    </div>
  </AbsoluteFill>
);

const Layer: React.FC<{ cam: Cam; d: number; z?: number; blur?: number; children: React.ReactNode }> = ({ cam, d, z, blur, children }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: 1080,
      height: 1920,
      transform: `translate(${cam.x * (1 - d)}px, ${cam.y * (1 - d)}px)`,
      zIndex: z,
      filter: blur ? `blur(${blur}px)` : undefined,
    }}
  >
    {children}
  </div>
);

// 환경 공통: 하늘 + 먼 언덕 + 떠다니는 구름 + 회전하는 해(반짝임)
const Sky: React.FC<{ cam: Cam; f: number; sunX?: number; sunY?: number }> = ({ cam, f, sunX = 820, sunY = 300 }) => (
  <>
    <Layer cam={cam} d={0}>
      <div style={{ position: "absolute", left: -600, top: -900, width: 2280, height: 1700, background: `linear-gradient(180deg, ${C.sky} 0%, ${C.skyLow} 100%)` }} />
      <div style={{ position: "absolute", left: sunX - 70, top: sunY - 70, width: 140, height: 140, borderRadius: 70, background: "#F7E7B5", transform: `rotate(${f * 0.4}deg)` }} />
    </Layer>
    <Layer cam={cam} d={0.12}>
      <Cloud x={200 + Math.sin(f / 80) * 30 + (f * 0.3) % 800} y={330} s={1.1} />
      <Cloud x={820 + Math.sin(f / 95 + 2) * 36} y={520} s={0.85} />
    </Layer>
    <Layer cam={cam} d={0.2}>
      <Hill cx={180} base={1260} rx={520} ry={260} color={C.hillFar} />
      <Hill cx={900} base={1250} rx={600} ry={300} color={C.hillNear} />
    </Layer>
  </>
);

// 집·나무·가로등이 있는 중경 줄 (깊이 d)
const Town: React.FC<{ cam: Cam; f: number; d: number; base: number; spots: number[]; sway?: number }> = ({ cam, f, d, base, spots, sway: sw = 0.6 }) => (
  <Layer cam={cam} d={d}>
    {spots.map((x, i) => {
      const w = 210 + (i % 3) * 30;
      const h = 220 + ((i * 37) % 3) * 30;
      const walls = [C.wall, "#E9DFCB", "#E2D8C4", "#EEE7D9"];
      const roofs = [C.roof, C.roofDark, "#858E99"];
      return (
        <React.Fragment key={i}>
          <House x={x} base={base} w={w} h={h} wall={walls[i % walls.length]} roof={roofs[i % roofs.length]} lit={i % 2 === 0} />
          <div style={{ transform: `rotate(${Math.sin(f / 60 + i) * sw}deg)`, transformOrigin: `${x + w / 2 + 40}px ${base}px`, position: "absolute", left: 0, top: 0 }}>
            <Tree x={x + w / 2 + 60} base={base + 6} r={46} />
          </div>
        </React.Fragment>
      );
    })}
  </Layer>
);

// 바닥(광장 돌길 + 길) — 화면 아래 끝까지 깔려 빈 공간이 없다
const Ground: React.FC<{ cam: Cam; top: number; roadTop?: number }> = ({ cam, top, roadTop }) => (
  <Layer cam={cam} d={1}>
    <div style={{ position: "absolute", left: -600, top, width: 2280, height: 1920 - top + 800, background: C.stone }} />
    {Array.from({ length: 18 }).map((_, r) =>
      Array.from({ length: 14 }).map((__, c) => (
        <div
          key={`${r}-${c}`}
          style={{
            position: "absolute",
            left: -300 + c * 124 + (r % 2) * 62,
            top: top + r * 70,
            width: 118,
            height: 64,
            borderRadius: 14,
            background: (r + c) % 2 ? C.stone : C.stoneDark,
          }}
        />
      )),
    )}
    {roadTop !== undefined ? (
      <div style={{ position: "absolute", left: -600, top: roadTop, width: 2280, height: 200, background: C.road }}>
        {Array.from({ length: 14 }).map((_, k) => (
          <div key={k} style={{ position: "absolute", left: k * 170 - 40, top: 92, width: 96, height: 16, borderRadius: 8, background: C.line }} />
        ))}
      </div>
    ) : null}
  </Layer>
);

// 플루 한 명 (기본 자세: 두 팔 쭉 내림. 손가락 없음.)
type P = React.ComponentProps<typeof Mascot>;
const Plu: React.FC<P> = (p) => <Mascot {...p} />;

// 장면 시작은 내레이션 문장 시작. 길이는 다음 장면 시작까지.
const SCENES = {
  S1: [F(0), F(4.83)],
  S2: [F(4.83), F(7.92)],
  S3: [F(7.92), F(12.31)],
  S4: [F(12.31), F(14.98)],
  S5: [F(14.98), F(20.25)],
  S6: [F(20.25), F(26.92)],
  S7: [F(26.92), F(32.05)],
  S8: [F(32.05), F(36.96)],
  S9: [F(36.96), F(43.63)],
  S10a: [F(43.63), F(48.35)],
  S10b: [F(48.35), F(53.15)],
} as const;
export const EP01_DURATION = F(53.15);

const lineBeat = (id: string, dur: number, lines: Beat["lines"]): Beat => ({ id, dur, lines, speak: 0.7 });

// ── S1 훅: 마을 전체에 입금 알림 (트래킹 → 크레인 다운) ─────────────
const S1: React.FC = () => {
  const f = useCurrentFrame();
  const [s0, s1] = SCENES.S1;
  const L = s1 - s0;
  const cam = camAt([[0, { x: 740, y: 980, z: 1.0, rz: -2 }], [L * 0.55, { x: 470, y: 930, z: 1.12, rz: 0 }], [L, { x: 330, y: 900, z: 1.18, rz: 1.5 }]], f);
  const hop = (i: number) => {
    const t = f - (16 + i * 4);
    return t > 0 && t < 22 ? Math.sin((t / 22) * Math.PI) * 60 : 0;
  };
  const xs = [120, 330, 540, 750, 960];
  return (
    <>
      <World cam={cam}>
        <Sky cam={cam} f={f} />
        <Town cam={cam} f={f} d={0.45} base={1270} spots={[60, 300, 560, 820, 1040]} />
        <Ground cam={cam} top={1300} roadTop={1690} />
        <Layer cam={cam} d={1}>
          <Lamp x={70} base={1560} />
          <Lamp x={1010} base={1560} />
          <FlowerBed x={540} base={1880} w={920} />
        </Layer>
        <Layer cam={cam} d={1}>
          {xs.map((x, i) => (
            <Plu
              key={i}
              x={x}
              y={1640}
              h={260}
              seed={i + 1}
              color={(["sky", "blue", "indigo", "steel", "navy"] as const)[i]}
              lift={hop(i)}
              walk={0}
              happy={f > 60 ? 1 : 0}
              armUp={interpolate(f, [60 + i * 3, 74 + i * 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
              emote={f > 14 + i * 4 && f < 70 ? "!" : undefined}
              emoteT={f - (14 + i * 4)}
              look={{ x: 0, y: -0.9 }}
            />
          ))}
        </Layer>
      </World>
      <div style={{ position: "absolute", left: 0, top: 650, width: 1080, display: "flex", justifyContent: "center" }}>
        <PriceTag x={540} y={0} text="+10억 원" size={120} />
      </div>
    </>
  );
};

// ── S2 클로즈업: 잔액 카드 푸시인 ─────────────────────────────
const S2: React.FC = () => {
  const f = useCurrentFrame();
  const [s0, s1] = SCENES.S2;
  const L = s1 - s0;
  const cam = camAt([[0, { x: 540, y: 1000, z: 0.82 }], [L, { x: 540, y: 880, z: 1.22 }]], f);
  const cnt = interpolate(f, [4, 40], [0, 1000000000], { extrapolateRight: "clamp", easing: ease });
  const shown = Math.round(cnt / 1e7) * 1e7;
  return (
    <World cam={cam}>
      <Layer cam={cam} d={0}>
        <div style={{ position: "absolute", left: -600, top: -600, width: 2280, height: 3200, background: C.skyLow }} />
      </Layer>
      <Layer cam={cam} d={0.9}>
        <div style={{ position: "absolute", left: 60 + Math.sin(f / 50) * 6, top: 560 + bob(f, 1, 6, 90), width: 960, height: 520, background: C.frame, borderRadius: 48, boxShadow: "0 16px 0 rgba(10,26,74,0.08)" }}>
          <div style={{ position: "absolute", left: 70, top: 70, fontFamily: "Pretendard", fontWeight: 700, fontSize: 54, color: C.roofDark }}>플루 통장</div>
          <div style={{ position: "absolute", left: 70, top: 200, fontFamily: "Pretendard", fontWeight: 900, fontSize: 78, color: C.ink, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>
            {shown.toLocaleString("ko-KR")}원
          </div>
          <div style={{ position: "absolute", left: 70, top: 380, width: 820, height: 22, borderRadius: 11, background: C.wallShade }}>
            <div style={{ width: `${Math.min(100, (cnt / 1e9) * 100)}%`, height: "100%", borderRadius: 11, background: C.accent }} />
          </div>
        </div>
      </Layer>
      <Layer cam={cam} d={1}>
        <Plu x={300} y={1640} h={430} seed={2} color="blue" look={{ x: 0.3, y: -1 }} happy={interpolate(f, [30, 46], [0, 1], { extrapolateRight: "clamp" })} lift={Math.abs(Math.sin(f / 9)) * 0 + Math.max(0, Math.sin((f - 30) / 6)) * (f > 30 && f < 60 ? 46 : 0)} armUp={interpolate(f, [28, 44], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} squash={f > 26 && f < 36 ? -0.1 : 0} emote={f > 36 ? "spark" : undefined} emoteT={f - 36} />
        <Plu x={820} y={1660} h={330} seed={5} color="sky" look={{ x: -0.3, y: -0.8 }} happy={1} armUp={0} tilt={-4} />
      </Layer>
    </World>
  );
};

// ── S3 트래킹샷: 군중을 옆에서 따라감 (왼쪽→오른쪽) ─────────────
const S3: React.FC = () => {
  const f = useCurrentFrame();
  const [s0, s1] = SCENES.S3;
  const L = s1 - s0;
  const heroX = interpolate(f, [0, L], [180, 900], { easing: ease });
  const cam = camAt([[0, { x: heroX, y: 1020, z: 1.05 }], [L, { x: heroX, y: 980, z: 1.1 }]], f);
  const crowd: [number, string, number][] = [
    [0, "blue", 240],
    [-260, "sky", 230],
    [-520, "steel", 236],
    [-760, "indigo", 232],
  ];
  return (
    <World cam={cam}>
      <Sky cam={cam} f={f} sunX={200} sunY={320} />
      <Town cam={cam} f={f} d={0.45} base={1290} spots={[40, 290, 540, 790, 1040, 1290]} />
      <Ground cam={cam} top={1330} roadTop={1600} />
      <Layer cam={cam} d={1}>
        <Shop x={180} base={1480} w={250} h={230} wall={C.wallSand} awn="#D5C3A3" />
        <Shop x={560} base={1490} w={260} h={250} wall={C.wallMint} awn="#B9CDBF" />
        <Shop x={940} base={1480} w={250} h={230} wall={C.wallBlue} awn="#C4D3E6" />
      </Layer>
      <Layer cam={cam} d={1}>
        {crowd.map(([dx, col, h], i) => {
          const x = heroX + dx + (i === 0 ? 0 : 0);
          return (
            <Plu
              key={i}
              x={x + (i === 0 ? 0 : 0)}
              y={1650}
              h={h}
              seed={10 + i}
              color={col as P["color"]}
              walk={1}
              look={{ x: 1, y: -0.2 }}
              happy={1}
              tilt={-4}
              lift={0}
              emote={i === 0 ? "!" : undefined}
              emoteT={f - 10}
            />
          );
        })}
      </Layer>
    </World>
  );
};

// ── S4 버드아이: 위에서 내려다본 광장, 자동차 주위로 몰린 플루 ──
const S4: React.FC = () => {
  const f = useCurrentFrame();
  const [s0, s1] = SCENES.S4;
  const L = s1 - s0;
  const cam = camAt([[0, { x: 540, y: 960, z: 0.9, rx: 52, rz: 0 }], [L, { x: 540, y: 960, z: 1.0, rx: 58, rz: 6 }]], f);
  const ring = [0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const r = 420;
    return { x: 540 + Math.cos(a) * r, y: 960 + Math.sin(a) * r * 0.6 + 500, s: ["sky", "steel", "indigo", "blue", "navy", "sky", "steel", "blue"][i] as P["color"] };
  });
  return (
    <World cam={cam} persp={1200}>
      <Layer cam={cam} d={0}>
        <div style={{ position: "absolute", left: -600, top: -600, width: 2280, height: 3200, background: C.paper }} />
      </Layer>
      <Layer cam={cam} d={1}>
        <div style={{ position: "absolute", left: -300, top: 280, width: 1680, height: 1400, background: C.stone, borderRadius: 40 }} />
        {Array.from({ length: 6 }).map((_, k) => (
          <div key={k} style={{ position: "absolute", left: 540 - 300 + k * 10, top: 920 + k * 6, width: 480 - k * 20, height: 110, borderRadius: 60, background: "rgba(10,26,74,0.05)" }} />
        ))}
        <Car x={540} base={1000} w={300} body={C.accent} />
      </Layer>
      <Layer cam={cam} d={1}>
        {ring.map((p, i) => (
          <Plu
            key={i}
            x={p.x + Math.sin(f / 16 + i) * 10}
            y={p.y}
            h={170}
            seed={30 + i}
            color={p.s}
            look={{ x: 0, y: -0.2 }}
            tilt={Math.sin(f / 20 + i) * 4}
            walk={0}
            armUp={i % 3 === 0 ? 0.6 : 0}
            emote={i === 3 ? "?" : undefined}
            emoteT={f - 20}
          />
        ))}
      </Layer>
    </World>
  );
};

// ── S5 분할 화면: 왼쪽은 돈이 쌓이고, 오른쪽은 집·차가 그대로 ──
const S5: React.FC = () => {
  const f = useCurrentFrame();
  const bills = Array.from({ length: 8 }).map((_, i) => {
    const t = f - (10 + i * 8);
    const y = interpolate(t, [0, 12], [-120, 1520 - i * 56], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.3, 1.4, 0.5, 1) });
    return { y, rot: (i % 2 ? 1 : -1) * (4 + i) };
  });
  const cam = camAt([[0, { x: 540, y: 960, z: 1 }], [F(5.25), { x: 540, y: 960, z: 1.03 }]], f);
  return (
    <>
      <World cam={cam}>
        <Layer cam={cam} d={0}>
          <div style={{ position: "absolute", left: -600, top: -600, width: 2280, height: 3200, background: C.paper }} />
          <div style={{ position: "absolute", left: 540, top: 0, width: 4, height: 1920, background: C.wallShade }} />
        </Layer>
        <Layer cam={cam} d={1}>
          {bills.map((b, i) => (
            <Bill key={i} x={270 + ((i * 53) % 120) - 60} y={b.y} w={300} rot={b.rot} />
          ))}
        </Layer>
        <Layer cam={cam} d={1}>
          <House x={800} base={1360} w={300} h={300} wall={C.wall} roof={C.roofDark} lit />
          <Car x={800} base={1620} w={240} body="#94A3B4" />
          <Tree x={960} base={1370} r={48} />
        </Layer>
      </World>
      <div style={{ position: "absolute", left: 0, top: 1420, width: 1080, height: 4, background: C.wallShade }} />
    </>
  );
};

// ── S6 돌리인: 언덕 위 집을 두고 가격이 올라간다 ───────────────
const S6: React.FC = () => {
  const f = useCurrentFrame();
  const [s0, s1] = SCENES.S6;
  const L = s1 - s0;
  const cam = camAt([[0, { x: 540, y: 1000, z: 1.0, rz: -1.5 }], [L * 0.6, { x: 540, y: 900, z: 1.18, rz: 1 }], [L, { x: 540, y: 860, z: 1.25, rz: -0.5 }]], f);
  const prices = ["1억", "3억", "5억", "8억", "12억", "15억", "20억"];
  const idx = Math.min(prices.length - 1, Math.floor(f / 26));
  return (
    <World cam={cam}>
      <Sky cam={cam} f={f} sunX={900} sunY={260} />
      <Layer cam={cam} d={0.25}>
        <Hill cx={540} base={1380} rx={760} ry={300} color={C.hillNear} />
      </Layer>
      <Ground cam={cam} top={1380} />
      <Layer cam={cam} d={1}>
        <House x={540} base={1400} w={380} h={330} wall={C.wall} roof={C.roofDark} lit chimney />
        <Tree x={170} base={1420} r={70} />
        <Tree x={920} base={1420} r={60} />
      </Layer>
      <Layer cam={cam} d={1}>
        <PriceTag x={540} y={1000} text={prices[idx]} size={100} />
        <Plu x={170} y={1660} h={250} seed={41} color="sky" armUp={0.9} wave={0} look={{ x: 0.6, y: -1 }} lift={Math.max(0, Math.sin(f / 9)) * 16} happy={1} emote="!" emoteT={f % 26} />
        <Plu x={560} y={1700} h={300} seed={42} color="blue" armUp={0.8} look={{ x: 0, y: -1 }} lift={Math.max(0, Math.sin(f / 7)) * 24} wide={1} emote="!!" emoteT={f % 26} />
        <Plu x={930} y={1660} h={250} seed={43} color="steel" armUp={0.9} look={{ x: -0.6, y: -1 }} lift={Math.max(0, Math.sin(f / 9 + 1.5)) * 16} happy={1} />
      </Layer>
    </World>
  );
};

// ── S7 반전: 10억을 들고도 집을 못 사서 주저앉음 (클로즈업 → 풀아웃) ──
const S7: React.FC = () => {
  const f = useCurrentFrame();
  const [s0, s1] = SCENES.S7;
  const L = s1 - s0;
  const cam = camAt([[0, { x: 420, y: 1400, z: 1.5 }], [L, { x: 520, y: 1100, z: 1.0 }]], f);
  return (
    <World cam={cam}>
      <Sky cam={cam} f={f} sunX={860} sunY={260} />
      <Layer cam={cam} d={0.5} blur={3}>
        <House x={860} base={1260} w={170} h={180} wall={C.wallSand} roof={C.roof} />
        <PriceTag x={860} y={1080} text="20억" size={64} />
      </Layer>
      <Ground cam={cam} top={1320} />
      <Layer cam={cam} d={1}>
        <Plu x={160} y={1420} h={250} seed={51} color="sky" squash={-0.15} tilt={-6} look={{ x: 0.8, y: 0.3 }} happy={0} wide={0} />
        <Plu x={880} y={1500} h={260} seed={52} color="steel" squash={-0.2} tilt={6} look={{ x: -0.8, y: 0.3 }} />
        <Bill x={560} y={1500} w={220} rot={-6} />
        <Bill x={600} y={1480} w={220} rot={4} />
        <Plu x={420} y={1640} h={440} seed={53} color="blue" squash={-0.22 - 0.03 * Math.sin(f / 18)} tilt={3 + 2 * Math.sin(f / 22)} look={{ x: 0.3, y: 0.8 }} wide={0} emote="sweat" emoteT={f - 12} />
        <PriceTag x={420} y={1090} text="10억" size={70} strong={false} />
      </Layer>
    </World>
  );
};

// ── S8 설명: 돈 막대 vs 물건 막대 (모핑 + 쓸어넘김) ─────────────
const S8: React.FC = () => {
  const f = useCurrentFrame();
  const [s0, s1] = SCENES.S8;
  const L = s1 - s0;
  const cam = camAt([[0, { x: 300, y: 960, z: 1.0 }], [L, { x: 780, y: 960, z: 1.0 }]], f);
  const moneyH = interpolate(f, [10, 90], [120, 1000], { extrapolateRight: "clamp", easing: ease });
  const goodsH = interpolate(f, [40, 110], [120, 300], { extrapolateRight: "clamp", easing: ease });
  return (
    <World cam={cam}>
      <Layer cam={cam} d={0}>
        <div style={{ position: "absolute", left: -600, top: -600, width: 2280, height: 3200, background: C.paper }} />
      </Layer>
      <Layer cam={cam} d={1}>
        <div style={{ position: "absolute", left: 180, top: 1420 - moneyH, width: 300, height: moneyH, background: C.accent, borderRadius: 26 }} />
        <div style={{ position: "absolute", left: 600, top: 1420 - goodsH, width: 300, height: goodsH, background: C.blueSoft, borderRadius: 26 }} />
        <div style={{ position: "absolute", left: 0, top: 1420, width: 1080, height: 6, background: C.ink, opacity: 0.8 }} />
        <div style={{ position: "absolute", left: 180, top: 1450, width: 300, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 60, color: C.ink }}>돈</div>
        <div style={{ position: "absolute", left: 600, top: 1450, width: 300, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 60, color: C.ink }}>물건</div>
      </Layer>
    </World>
  );
};

// ── S9 오버더숄더: 장바구니에 집·차가 떨어짐 ─────────────────
const S9: React.FC = () => {
  const f = useCurrentFrame();
  const [s0, s1] = SCENES.S9;
  const L = s1 - s0;
  const cam = camAt([[0, { x: 540, y: 1000, z: 1.25 }], [L, { x: 540, y: 960, z: 1.0 }]], f);
  const drop = (t0: number) => interpolate(f, [t0, t0 + 18], [-600, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.3, 0, 0.6, 1.25) });
  return (
    <World cam={cam}>
      <Sky cam={cam} f={f} sunX={200} sunY={260} />
      <Layer cam={cam} d={0.5}>
        <Shop x={260} base={1300} w={300} h={260} wall={C.wallMint} awn="#B9CDBF" />
        <Shop x={820} base={1300} w={300} h={260} wall={C.wallBlue} awn="#C4D3E6" />
      </Layer>
      <Ground cam={cam} top={1380} />
      <Layer cam={cam} d={1}>
        <div style={{ position: "absolute", left: 120, top: 1220, width: 840, height: 330, borderRadius: 36, background: "#D0D8DF", border: "10px solid #B5C0CB", boxSizing: "border-box", zIndex: 2 }} />
        <div style={{ position: "absolute", left: 250, top: 1080 + drop(40), width: 300, height: 260, transform: `translateY(${bob(f, 2, 3, 70)}px)`, zIndex: 3 }}>
          <House x={150} base={250} w={170} h={150} wall={C.wall} roof={C.roof} />
        </div>
        <div style={{ position: "absolute", left: 560, top: 1150 + drop(70), width: 300, height: 200, zIndex: 3 }}>
          <Car x={150} base={180} w={220} body={C.accent} />
        </div>
        <Plu x={540} y={1810} h={520} seed={61} color="blue" look={{ x: 0, y: -0.9 }} happy={0.3} armUp={0} lift={0} emote="?" emoteT={f - 30} />
      </Layer>
    </World>
  );
};

// ── S10 엔딩: 트래킹 와이드, 플루들이 손 흔들며 퇴장 ──────────
const S10: React.FC<{ start: number; end: number }> = ({ start, end }) => {
  const f = useCurrentFrame();
  const L = end - start;
  const cam = camAt([[0, { x: 200, y: 980, z: 1.0 }], [L, { x: 560, y: 960, z: 1.06 }]], f);
  return (
    <World cam={cam}>
      <Sky cam={cam} f={f} sunX={900} sunY={300} />
      <Town cam={cam} f={f} d={0.45} base={1270} spots={[80, 330, 580, 830, 1060]} />
      <Ground cam={cam} top={1300} roadTop={1690} />
      <Layer cam={cam} d={1}>
        <FlowerBed x={540} base={1880} w={920} />
        <Plu x={170} y={1640} h={300} seed={71} color="blue" wave={1} armUp={0} look={{ x: 0.7, y: -0.9 }} happy={1} />
        <Plu x={420} y={1650} h={260} seed={72} color="sky" armUp={0.8} look={{ x: 0, y: -0.9 }} happy={1} lift={Math.max(0, Math.sin(f / 8)) * 18} />
        <Plu x={690} y={1640} h={260} seed={73} color="steel" armUp={0.7} look={{ x: -0.3, y: -0.9 }} happy={1} lift={Math.max(0, Math.sin(f / 8 + 2)) * 18} />
        <Plu x={930} y={1640} h={300} seed={74} color="indigo" armUp={0.6} look={{ x: -0.6, y: -0.9 }} happy={1} wave={0.6} />
      </Layer>
      <div style={{ position: "absolute", left: 0, top: 1330 + Math.sin(f / 9) * 4, width: 1080, display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: "Pretendard", fontWeight: 900, fontSize: 60, background: C.blue, color: C.frame, padding: "20px 46px", borderRadius: 60, opacity: interpolate(f, [30, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          플루 팔로우 +
        </div>
      </div>
    </World>
  );
};

// 자막 (Kinetic, 전 릴스와 동일 방식): 문장별 시작 프레임에 맞춘 글자 등장
const SUB: Record<string, Beat> = {
  S1: lineBeat("s1", SCENES.S1[1] - SCENES.S1[0], [{ t: "어느 날, 모든 플루의 통장에,", k: "l" }, { t: "*10억 원*이 들어왔습니다.", k: "h" }]),
  S2: lineBeat("s2", SCENES.S2[1] - SCENES.S2[0], [{ t: "이제 아무도,", k: "l" }, { t: "가난하지 않겠죠?", k: "h" }]),
  S3: lineBeat("s3", SCENES.S3[1] - SCENES.S3[0], [{ t: "플루들은 신이 나서,", k: "l" }, { t: "*자동차와 집*을 사러 달려갔습니다.", k: "h" }]),
  S4: lineBeat("s4", SCENES.S4[1] - SCENES.S4[0], [{ t: "그런데,", k: "l" }, { t: "문제가 생겼습니다.", k: "h" }]),
  S5: lineBeat("s5", SCENES.S5[1] - SCENES.S5[0], [{ t: "돈은 엄청나게 많아졌는데,", k: "l" }, { t: "*자동차와 집*은, 그대로였거든요.", k: "h" }]),
  S6: lineBeat("s6", SCENES.S6[1] - SCENES.S6[0], [{ t: "서로 더 많은 돈을 내겠다며,", k: "l" }, { t: "*물건값*은 점점 올라갔습니다.", k: "h" }]),
  S7: lineBeat("s7", SCENES.S7[1] - SCENES.S7[0], [{ t: "결국, 10억을 가지고도,", k: "l" }, { t: "원하는 집을 사기 어려워진 플루들.", k: "h" }]),
  S8: lineBeat("s8", SCENES.S8[1] - SCENES.S8[0], [{ t: "돈이 많아지는 것과,", k: "l" }, { t: "*부유해지는 것*은 다르기 때문입니다.", k: "h" }]),
  S9: lineBeat("s9", SCENES.S9[1] - SCENES.S9[0], [{ t: "경제에서 중요한 건,", k: "l" }, { t: "*무엇을 살 수 있느냐*는 거죠.", k: "h" }]),
  S10a: lineBeat("s10a", SCENES.S10a[1] - SCENES.S10a[0], [{ t: "여러분이라면,", k: "l" }, { t: "*무엇부터* 사실 건가요?", k: "h" }]),
  S10b: lineBeat("s10b", SCENES.S10b[1] - SCENES.S10b[0], [{ t: "더 재미있는 경제 이야기,", k: "l" }, { t: "플루를 팔로우해 주세요!", k: "h" }]),
};

// 장면 경계: 마스크(원형 아이리스) 닫힘 → 열림
const Iris: React.FC = () => {
  const f = useCurrentFrame();
  const bounds = [SCENES.S2[0], SCENES.S3[0], SCENES.S4[0], SCENES.S5[0], SCENES.S6[0], SCENES.S7[0], SCENES.S8[0], SCENES.S9[0], SCENES.S10a[0], SCENES.S10b[0]];
  const D = 12;
  const MAX = 1500;
  let r = MAX; // 반지름: 크면 전부 가림(잉크), 0이면 안 가림
  let shown = false;
  for (const b of bounds) {
    if (f >= b - D && f < b) {
      r = interpolate(f, [b - D, b], [MAX, 0], { easing: Easing.in(Easing.cubic) });
      shown = true;
    } else if (f >= b && f < b + D) {
      r = interpolate(f, [b, b + D], [0, MAX], { easing: Easing.out(Easing.cubic) });
      shown = true;
    }
  }
  if (!shown) return null;
  return (
    <AbsoluteFill
      style={{
        background: C.ink,
        WebkitMaskImage: `radial-gradient(circle ${r}px at 540px 960px, transparent ${r}px, #000 ${r + 1}px)`,
        maskImage: `radial-gradient(circle ${r}px at 540px 960px, transparent ${r}px, #000 ${r + 1}px)`,
      }}
    />
  );
};

export const Ep01: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Sequence from={SCENES.S1[0]} durationInFrames={SCENES.S1[1] - SCENES.S1[0]}>
        <S1 />
        <Kinetic beat={SUB.S1} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S2[0]} durationInFrames={SCENES.S2[1] - SCENES.S2[0]}>
        <S2 />
        <Kinetic beat={SUB.S2} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S3[0]} durationInFrames={SCENES.S3[1] - SCENES.S3[0]}>
        <S3 />
        <Kinetic beat={SUB.S3} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S4[0]} durationInFrames={SCENES.S4[1] - SCENES.S4[0]}>
        <S4 />
        <Kinetic beat={SUB.S4} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S5[0]} durationInFrames={SCENES.S5[1] - SCENES.S5[0]}>
        <S5 />
        <Kinetic beat={SUB.S5} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S6[0]} durationInFrames={SCENES.S6[1] - SCENES.S6[0]}>
        <S6 />
        <Kinetic beat={SUB.S6} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S7[0]} durationInFrames={SCENES.S7[1] - SCENES.S7[0]}>
        <S7 />
        <Kinetic beat={SUB.S7} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S8[0]} durationInFrames={SCENES.S8[1] - SCENES.S8[0]}>
        <S8 />
        <Kinetic beat={SUB.S8} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S9[0]} durationInFrames={SCENES.S9[1] - SCENES.S9[0]}>
        <S9 />
        <Kinetic beat={SUB.S9} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S10a[0]} durationInFrames={SCENES.S10a[1] - SCENES.S10a[0]}>
        <S10 start={SCENES.S10a[0]} end={SCENES.S10a[1]} />
        <Kinetic beat={SUB.S10a} start={0} speak={0.7} />
      </Sequence>
      <Sequence from={SCENES.S10b[0]} durationInFrames={SCENES.S10b[1] - SCENES.S10b[0]}>
        <S10 start={SCENES.S10b[0]} end={SCENES.S10b[1]} />
        <Kinetic beat={SUB.S10b} start={0} speak={0.7} />
      </Sequence>
      <Iris />
    </AbsoluteFill>
  );
};
