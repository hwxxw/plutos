import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { P, bob, clamp, wig } from "./theme";

// 캐릭터 리그: tools/mascot_rig.py 로 분리한 레이어(1060x1170 캔버스, 원본 좌표 -100,-50)
// 말은 하지 않는다. 표정·몸짓·작은 기호(?, !, 땀, 반짝임, 하트, 생각 풍선)로만 반응한다.
const CW = 1060;
const CH = 1170;
const ANCHOR = { x: 527, y: 1148 };
const BODY_H = 1125;
const PIV = {
  armR: { x: 885, y: 685 },
  armL: { x: 156, y: 762 },
  legL: { x: 398, y: 1030 },
  legR: { x: 622, y: 1030 },
};
const EYES = [
  { cx: 370, cy: 557, rx: 116, ry: 118, pr: 44 },
  { cx: 687, cy: 515, rx: 112, ry: 114, pr: 43 },
];
const DEFAULT_LOOK = { x: 0.85, y: -1.05 };

// 등장인물 색 (같은 캐릭터, 색만 다르게)
export const CAST = {
  blue: { body: "#0860F4", pupil: "#0860F4", emote: "#0860F4", dark: "#0645B5", light: "#A7C8FF" },
  sky: { body: "#62A4FF", pupil: "#1446BE", emote: "#3B7DF6", dark: "#3A82EE", light: "#CFE2FF" },
  indigo: { body: "#243496", pupil: "#243496", emote: "#243496", dark: "#15206A", light: "#6474D0" },
  steel: { body: "#5E78C4", pupil: "#243496", emote: "#3E5BAA", dark: "#3F5AA6", light: "#B6C4EC" },
  navy: { body: "#18225E", pupil: "#18225E", emote: "#18225E", dark: "#0A1035", light: "#46559F" },
} as const;
export type CastColor = keyof typeof CAST;

export type Emote = "?" | "!" | "!!" | "sweat" | "spark" | "heart" | "note";

export type MascotPose = {
  x: number;
  y: number;
  h?: number;
  seed?: number;
  color?: CastColor;
  look?: { x: number; y: number };
  wave?: number;
  walk?: number;
  lift?: number;
  squash?: number;
  shake?: number;
  nod?: number;
  tilt?: number;
  flip?: boolean;
  opacity?: number;
  shadow?: boolean;
  happy?: number; // 0..1 눈웃음(^ ^)
  wide?: number; // 0..1 놀란 눈
  armUp?: number; // 0..1 오른팔 번쩍
  armLUp?: number; // 0..1 왼팔 번쩍
  armRFree?: number; // 0..1 오른팔 자유 스윙
  armLFree?: number; // 0..1 왼팔 자유 스윙
  emote?: Emote;
  emoteT?: number; // 기호가 나타난 뒤 지난 프레임 (음수면 안 보임)
  think?: React.ReactNode; // 생각 풍선 안 그림 (220x150 영역, 가운데 0,0)
  thinkT?: number;
  thinkOut?: number; // 0..1 풍선 사라짐
  // 프레임별 위치(바닥 기준 y 에서 점프 높이를 뺀 값). 주면 물방울 꼭지가 움직임 방향에 따라 휘고 출렁인다.
  motion?: (fr: number) => { x: number; y: number };
  // ── 의상·소품: 옷과 물건은 물방울이 직접 입고 지닌다 ──
  outfit?: "hoodie" | "shirt";
  stickers?: number; // 셔츠 단추 3개 중 스티커 붙은 개수(소수면 붙는 중)
  camBtn?: number; // 0..1 가운데 단추가 초소형 카메라로 드러남
  earbud?: boolean; // 왼쪽 이어폰(불빛 깜빡)
  cap?: boolean; // 경찰 모자
  lanyard?: boolean; // 감독관 목걸이 명찰
  outfitPuff?: number; // 옷 갈아입을 때 연기 (0..1 진행)
  // 역할 분장(기본 형태는 언제나 플루): 돼지 코·귀 / 늑대 귀·코
  costume?: "pig" | "wolf" | "cow";
  hat?: boolean; // 챙 넓은 뾰족 모자 (떠돌이 상인)
  sly?: number; // 0..1 실눈(눈꺼풀 내려옴)
  tie?: boolean; // 넥타이 (앵커)
  apron?: boolean; // 앞치마 (가게 주인)
  sash?: string; // 어깨띠 글자 (예: 시장)
  // 몸 돌리기(2D): -1 왼쪽 옆모습 … 0 정면 … 1 오른쪽 옆모습. 눈·입이 몸 둘레를 따라 돌아가고 먼 쪽은 몸 뒤로 숨는다.
  turn?: number;
  // 팔 직접 조종(고무호스 팔): 어깨 기준, 팔 길이 단위. x = 바깥쪽(+), y = 위(+). 예) {x:0.3,y:0.9} 번쩍
  handR?: { x: number; y: number };
  handL?: { x: number; y: number };
  rigArms?: boolean; // 예전 통짜 팔 그림 사용
};

// 귀 위치(캔버스 좌표, 각도)
const EARS = [
  { x: 245, y: 425, r: -42 },
  { x: 795, y: 330, r: 30 },
];

// 셔츠 단추 위치(캔버스 좌표)
const BTN = [
  { x: 527, y: 878 },
  { x: 527, y: 948 },
  { x: 527, y: 1012 },
];

const ShirtDetail: React.FC<{ stickers: number; camBtn: number; f: number }> = ({ stickers, camBtn, f }) => (
  <g>
    {/* 깃 */}
    <path d="M527,846 L430,812 L470,905 Z" fill={P.white} stroke="#C9D6F2" strokeWidth={6} strokeLinejoin="round" />
    <path d="M527,846 L624,812 L584,905 Z" fill={P.white} stroke="#C9D6F2" strokeWidth={6} strokeLinejoin="round" />
    <line x1={527} y1={850} x2={527} y2={1048} stroke="#D5E0F6" strokeWidth={8} />
    {BTN.map((b, i) => {
      const st = clamp(stickers - i);
      const isCam = i === 1 && camBtn > 0;
      return (
        <g key={i}>
          {isCam ? (
            <g transform={`translate(${b.x} ${b.y})`}>
              <circle r={22 + camBtn * 8} fill={P.ink} />
              <circle r={(14 + camBtn * 6) * (0.75 + 0.25 * Math.sin(f * 0.4))} fill="#1E2D6B" stroke={P.b400} strokeWidth={3} />
              <circle cx={-6} cy={-7} r={5} fill={P.white} opacity={0.9} />
              {camBtn > 0.6 ? <circle cx={20} cy={-20} r={5} fill={Math.floor(f / 6) % 2 ? P.b300 : P.b600} /> : null}
            </g>
          ) : (
            <g>
              <circle cx={b.x} cy={b.y} r={16} fill={P.b300} />
              <circle cx={b.x - 5} cy={b.y} r={3} fill={P.b600} />
              <circle cx={b.x + 5} cy={b.y} r={3} fill={P.b600} />
            </g>
          )}
          {st > 0 ? (
            <g transform={`translate(${b.x} ${b.y}) rotate(${-12 + i * 9}) scale(${st < 1 ? 1.5 - 0.5 * st : 1})`} opacity={Math.min(1, st * 2)}>
              <circle r={34} fill={P.b600} />
              <circle r={34} fill="none" stroke={P.white} strokeWidth={4} strokeDasharray="6 6" opacity={0.7} />
              <circle r={10} fill={P.white} opacity={0.35} transform="translate(-10 -10)" />
            </g>
          ) : null}
        </g>
      );
    })}
  </g>
);

// ── 물방울 꼭지(머리 위 뾰족한 끝) ──
// 캔버스 위쪽 TAIL_CUT px 을 가는 띠로 나눠 위로 갈수록 더 크게 옆으로 밀어 '휘어짐'을 만든다.
const TAIL_CUT = 300;
const TAIL_SLICES = 30;
const tailWeight = (y: number) => Math.pow(clamp((TAIL_CUT - y) / TAIL_CUT), 1.6);

// 이동 속도를 목표로 하는 감쇠 스프링(과거 프레임을 다시 계산해 결정적으로 구한다)
// ── 고무호스 팔: 어깨 → (팔꿈치) → 손을 한 곡선으로. 손 목표만 주면 2관절 IK 로 팔꿈치가 알아서 굽는다 ──
type V2 = { x: number; y: number };
const HOSE_L = 210; // 원래 팔 길이 수준. 절대 늘어나지 않는다 // 팔 길이(캔버스 px)
// 어깨는 몸 윤곽 안쪽에 둔다(팔 뿌리가 몸에 묻혀 어깨가 튀어나와 보이지 않게)
const SHOULDER = { R: { x: 808, y: 722 }, L: { x: 248, y: 792 } };
const HoseArm: React.FC<{ S: V2; H: V2; out: number; color: string }> = ({ S, H, out, color }) => {
  let dx = H.x - S.x;
  let dy = H.y - S.y;
  let d = Math.hypot(dx, dy) || 1;
  const maxD = HOSE_L * 0.98; // 닿지 않으면 곧게 편 채 멈춘다(늘어남 없음)
  if (d > maxD) {
    dx *= maxD / d;
    dy *= maxD / d;
    d = maxD;
  }
  const Hx = S.x + dx;
  const Hy = S.y + dy;
  const ux = dx / d;
  const uy = dy / d;
  // 팔꿈치: 두 마디(각 L/2) IK. 바깥·아래쪽으로 굽는다
  const a = HOSE_L / 2;
  const hgt = d < HOSE_L ? Math.sqrt(Math.max(0, a * a - (d / 2) * (d / 2))) : 0;
  let px = -uy;
  let py = ux;
  if (px * out + py * 0.6 < 0) {
    px = -px;
    py = -py;
  }
  const mx = (S.x + Hx) / 2;
  const my = (S.y + Hy) / 2;
  const Ex = mx + px * hgt * 0.85;
  const Ey = my + py * hgt * 0.85;
  const Cx = 2 * Ex - mx;
  const Cy = 2 * Ey - my;
  // 굵기가 줄어드는 관(어깨 66 → 손목 48)
  const N = 18;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const bx = (1 - t) * (1 - t) * S.x + 2 * (1 - t) * t * Cx + t * t * Hx;
    const by = (1 - t) * (1 - t) * S.y + 2 * (1 - t) * t * Cy + t * t * Hy;
    const tx = 2 * (1 - t) * (Cx - S.x) + 2 * t * (Hx - Cx);
    const ty = 2 * (1 - t) * (Cy - S.y) + 2 * t * (Hy - Cy);
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const w = (118 + (88 - 118) * t) / 2;
    left.push(`${bx + nx * w},${by + ny * w}`);
    right.unshift(`${bx - nx * w},${by - ny * w}`);
  }
  // 손: 손가락 없는 둥근 손 (팔 방향으로 살짝 길쭉)
  const ex = Hx - Cx;
  const ey = Hy - Cy;
  const el = Math.hypot(ex, ey) || 1;
  const fx = ex / el;
  const fy = ey / el;
  return (
    <g>
      <polygon points={[...left, ...right].join(" ")} fill={color} />
      <ellipse cx={0} cy={0} rx={66} ry={58} fill={color} transform={`translate(${Hx + fx * 18} ${Hy + fy * 18}) rotate(${(Math.atan2(fy, fx) * 180) / Math.PI})`} />
    </g>
  );
};

const tailSpring = (f: number, motion: (fr: number) => { x: number; y: number }, s: number) => {
  const N = 70;
  const w = 0.3;
  const z = 0.24;
  let th = 0;
  let vel = 0;
  let prev = motion(f - N - 1);
  for (let k = f - N; k <= f; k++) {
    const p = motion(k);
    const vx = (p.x - prev.x) / s; // 캔버스 px/프레임
    const rise = -(p.y - prev.y) / s;
    prev = p;
    const target = Math.max(-95, Math.min(95, -vx * 2.6 + rise * 0.9));
    const acc = w * w * (target - th) - 2 * z * w * vel;
    vel += acc;
    th += vel;
  }
  return th;
};

const blinkAmount = (f: number, seed: number) => {
  const period = 92;
  const k = Math.floor((f + seed * 41) / period);
  const ph = (((f + seed * 41) % period) + period) % period;
  const one = (p: number) => (p >= 0 && p < 7 ? 1 - Math.abs(p - 3.5) / 3.5 : 0);
  return Math.max(one(ph - 20), k % 3 === 1 ? one(ph - 30) : 0);
};

const popScale = (t: number) => {
  if (t < 0) return 0;
  // 빠르게 튀어나와 살짝 넘쳤다가 자리 잡기
  const x = Math.min(1, t / 9);
  return x < 1 ? 1.18 * Math.sin((x * Math.PI) / 2) : 1 + 0.18 * Math.exp(-(t - 9) / 4) * Math.cos((t - 9) * 0.7);
};

const EmoteG: React.FC<{ type: Emote; t: number; color: string; f: number }> = ({ type, t, color, f }) => {
  const s = popScale(t);
  const fade = clamp(1 - (t - 34) / 8);
  if (s <= 0 || fade <= 0) return null;
  const font = { fontFamily: FONT_FAMILY, fontWeight: 900 } as const;
  if (type === "?" || type === "!" || type === "!!") {
    return (
      <g transform={`scale(${s}) rotate(${type === "?" ? -8 + Math.sin(f * 0.15) * 6 : 10 + Math.sin(f * 0.3) * 4})`} opacity={fade}>
        <circle r={46} fill={P.cream} stroke={color} strokeWidth={6} />
        <text textAnchor="middle" dominantBaseline="central" y={3} fontSize={type === "!!" ? 50 : 60} fill={color} {...font} letterSpacing="-0.08em">
          {type}
        </text>
      </g>
    );
  }
  if (type === "sweat") {
    const dy = Math.min(1, t / 26) * 34;
    return (
      <g transform={`translate(0 ${dy}) scale(${Math.min(1, s)})`} opacity={fade}>
        <path d="M0,-30 C8,-16 18,-4 18,8 C18,20 10,27 0,27 C-10,27 -18,20 -18,8 C-18,-4 -8,-16 0,-30 Z" fill={P.b300} stroke={color} strokeWidth={4} />
      </g>
    );
  }
  if (type === "spark") {
    return (
      <g opacity={fade}>
        {[0, 1, 2].map((i) => {
          const a = -0.9 + i * 0.9;
          const r = 30 + Math.min(1, t / 10) * 40;
          const sc = popScale(t - i * 3) * 0.9;
          return (
            <path
              key={i}
              transform={`translate(${Math.cos(a) * r} ${Math.sin(a) * r - 10}) scale(${sc}) rotate(${f * 3 + i * 30})`}
              d="M0,-20 L5,-5 L20,0 L5,5 L0,20 L-5,5 L-20,0 L-5,-5 Z"
              fill={i === 1 ? color : P.b300}
            />
          );
        })}
      </g>
    );
  }
  if (type === "heart") {
    return (
      <g opacity={fade}>
        {[0, 1].map((i) => {
          const tt = t - i * 8;
          if (tt < 0) return null;
          const up = tt * 2.2;
          return (
            <path
              key={i}
              transform={`translate(${(i ? 34 : -20) + Math.sin(tt * 0.2) * 8} ${-up}) scale(${Math.min(1, popScale(tt)) * (i ? 0.7 : 1)})`}
              d="M0,14 C-26,-4 -18,-26 0,-14 C18,-26 26,-4 0,14 Z"
              fill={i ? P.b400 : color}
            />
          );
        })}
      </g>
    );
  }
  // note ♪
  return (
    <g transform={`translate(${Math.sin(t * 0.2) * 6} ${-t * 1.2}) scale(${Math.min(1, s)})`} opacity={fade}>
      <text textAnchor="middle" dominantBaseline="central" fontSize={64} fill={color} {...font}>
        ♪
      </text>
    </g>
  );
};

export const Mascot: React.FC<MascotPose> = ({
  x,
  y,
  h = 380,
  seed = 1,
  color = "blue",
  look,
  wave = 0,
  walk = 0,
  lift = 0,
  squash = 0,
  shake = 0,
  nod = 0,
  tilt = 0,
  flip = false,
  opacity = 1,
  shadow = true,
  happy = 0,
  wide = 0,
  armUp = 0,
  armLUp = 0,
  armRFree = 0,
  armLFree = 0,
  emote,
  emoteT = -1,
  think,
  thinkT = -1,
  thinkOut = 0,
  motion,
  outfit,
  stickers = 0,
  camBtn = 0,
  earbud = false,
  cap = false,
  lanyard = false,
  outfitPuff = -1,
  costume,
  sly = 0,
  tie = false,
  apron = false,
  sash,
  hat = false,
  turn = 0,
  handR,
  handL,
  rigArms = false,
}) => {
  const f = useCurrentFrame();
  const s = h / BODY_H;
  const cast = CAST[color];

  // 꼭지 흔들림 = 이동 반응(스프링) + 걸음 + 가만히 있을 때의 살랑임
  const walkPh0 = f * 0.42 + seed;
  const tailWorld =
    (motion ? tailSpring(f, motion, s) : 0) +
    walk * Math.sin(walkPh0 - 0.8) * 16 +
    Math.sin(f * 0.085 + seed * 1.3) * 9 +
    wig(f, seed + 51, 0.03) * 7 +
    shake * Math.sin(f * 0.9 - 0.9) * 30;
  const tail = (flip ? -1 : 1) * tailWorld - turn * 22;
  const tn = Math.max(-1, Math.min(1, turn));
  const at = Math.abs(tn);
  // 둥근 몸 위의 점이 돌아갈 때: x = R·sin(θ0+θ), 폭 = cos(θ0+θ)
  const TH = tn * 1.15;
  const around = (cx: number, rad = 300) => {
    const th0 = Math.asin(Math.max(-1, Math.min(1, (cx - 527) / rad)));
    const a = th0 + TH;
    const c = Math.cos(a);
    return { dx: 527 + rad * Math.sin(a) - cx, k: Math.max(0, c), vis: c > 0.2 ? Math.min(1, (c - 0.2) / 0.12) : 0 };
  };
  const bodyMask = staticFile(`character/rig/${color}/${!rigArms && outfit !== "hoodie" ? "body_s" : "body"}.png`);
  const masked: React.CSSProperties = {
    position: "absolute", left: 0, top: 0, width: CW, height: CH,
    WebkitMaskImage: `url(${bodyMask})`, maskImage: `url(${bodyMask})`,
    WebkitMaskSize: `${CW}px ${CH}px`, maskSize: `${CW}px ${CH}px`, WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat",
  };
  const armLdx = tn > 0 ? tn * 170 : tn * 40;
  const armRdx = tn < 0 ? tn * 170 : tn * 40;
  const legLdx = tn * 30 + (tn > 0 ? tn * 70 : 0);
  const legRdx = tn * 30 + (tn < 0 ? tn * 70 : 0);

  // 숨쉬기 + 미세한 몸 흔들림 (항상)
  const br = Math.sin((f / 78) * Math.PI * 2 + seed);
  const nodK = nod * Math.max(0, Math.sin(f * 0.55));
  const sy = (1 + br * 0.018) * (1 - squash * 0.14) * (1 - nodK * 0.07);
  const sx = (1 - br * 0.01) * (1 + squash * 0.12) * (1 - 0.07 * Math.min(1, Math.abs(turn)));
  const walkPh = f * 0.42 + seed;
  const walkBob = walk * Math.abs(Math.sin(walkPh)) * 22;
  const rot = tilt + wig(f, seed + 5, 0.015) * 1.6 + shake * Math.sin(f * 0.9) * 7 + walk * Math.sin(walkPh) * 2.5;

  // 눈: 깜빡임 + 두리번 + 놀람/웃음
  const blink = happy > 0.5 ? 0 : blinkAmount(f, seed);
  const idleLook = {
    x: DEFAULT_LOOK.x * 0.6 + wig(f, seed + 11, 0.018) * 0.55,
    y: DEFAULT_LOOK.y * 0.6 + wig(f, seed + 23, 0.018) * 0.45,
  };
  const lk = look ?? idleLook;
  const jitter = { x: wig(f, seed + 31, 0.08) * 0.06, y: wig(f, seed + 37, 0.08) * 0.06 };

  const armRrot = wig(f, seed + 3, 0.02) * 5 + wave * (Math.sin(f * 0.5) * 20 - 4) - armUp * (38 + Math.sin(f * 0.4) * 6) + armRFree * Math.sin(f * 0.37 + seed) * 24;
  const armLrot = wig(f, seed + 7, 0.02) * 5 + walk * Math.sin(walkPh) * 10 + armLUp * (48 + Math.sin(f * 0.4 + 1) * 6) + armLFree * Math.sin(f * 0.33 + seed * 2) * 24;
  const legLlift = walk * Math.max(0, Math.sin(walkPh)) * 26;
  // ── 고무호스 팔 목표 ──
  const useHose = !rigArms && outfit !== "hoodie";
  const mixP = (p: V2, q: V2, k: number) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
  // 기본 자세: 두 팔 모두 아래로 쭉 편 상태 (아주 느린 호흡 정도만 흔들림)
  const idleR = { x: 0.44 + Math.sin(f / 47 + seed) * 0.02, y: -0.88 + Math.sin(f / 61 + seed * 2) * 0.015 };
  const idleL = { x: 0.44 + Math.sin(f / 53 + seed * 3) * 0.02, y: -0.88 + Math.sin(f / 58 + seed) * 0.015 };
  let tgR = mixP(idleR, { x: 0.3, y: 0.95 }, Math.max(armUp, wave));
  if (wave > 0) tgR = { x: tgR.x + Math.sin(f * 0.3 + seed) * 0.24 * wave, y: tgR.y - Math.abs(Math.cos(f * 0.3 + seed)) * 0.08 * wave };
  tgR = { x: tgR.x + Math.sin(f * 0.37 + seed) * 0.14 * armRFree, y: tgR.y + Math.cos(f * 0.29 + seed) * 0.1 * armRFree };
  let tgL = mixP(idleL, { x: 0.3, y: 0.95 }, armLUp);
  tgL = { x: tgL.x + Math.sin(f * 0.33 + seed * 2) * 0.14 * armLFree, y: tgL.y + Math.cos(f * 0.27 + seed) * 0.1 * armLFree };
  if (walk > 0) {
    tgR = { x: tgR.x + Math.sin(walkPh) * 0.1 * walk, y: tgR.y - Math.sin(walkPh) * 0.16 * walk };
    tgL = { x: tgL.x - Math.sin(walkPh) * 0.1 * walk, y: tgL.y + Math.sin(walkPh) * 0.16 * walk };
  }
  if (handR) tgR = handR;
  if (handL) tgL = handL;
  // 몸이 움직이면 손이 살짝 늦게 따라온다(반동)
  let lagX = 0;
  let lagY = 0;
  if (motion) {
    const a0 = motion(f);
    const a1 = motion(f - 6);
    lagX = Math.max(-70, Math.min(70, (-(a0.x - a1.x) / s / 6) * 5));
    lagY = Math.max(-70, Math.min(70, (-(a0.y - a1.y) / s / 6) * 5));
  }
  const SR = { x: SHOULDER.R.x + armRdx, y: SHOULDER.R.y };
  const SL = { x: SHOULDER.L.x + armLdx, y: SHOULDER.L.y };
  const HR = { x: SR.x + tgR.x * HOSE_L + lagX, y: SR.y - tgR.y * HOSE_L + lagY };
  const HL = { x: SL.x - tgL.x * HOSE_L + lagX, y: SL.y - tgL.y * HOSE_L + lagY };
  const farArm = tn > 0.3 ? "L" : tn < -0.3 ? "R" : "";
  const hose = (side: "L" | "R") =>
    side === "R" ? <HoseArm key="R" S={SR} H={HR} out={1} color={cast.body} /> : <HoseArm key="L" S={SL} H={HL} out={-1} color={cast.body} />;
  const legRlift = walk * Math.max(0, -Math.sin(walkPh)) * 26;

  const layer = (name: string, extra?: React.CSSProperties) => (
    <Img
      src={staticFile(name === "smile" ? "character/rig/smile.png" : `character/rig/${color}/${name}.png`)}
      style={{ position: "absolute", left: 0, top: 0, width: CW, height: CH, ...extra }}
    />
  );
  const sliceLayer = (name: string, extra?: React.CSSProperties) =>
    name === "body" ? (
      layer(useHose ? "body_s" : "body", extra)
    ) : (
      <Img src={staticFile(`character/rig/${name}.png`)} style={{ position: "absolute", left: 0, top: 0, width: CW, height: CH, ...extra }} />
    );
  const rotAt = (p: { x: number; y: number }, deg: number, ty = 0, tx = 0): React.CSSProperties => ({
    transformOrigin: `${p.x}px ${p.y}px`,
    transform: `translate(${tx}px, ${-ty}px) rotate(${deg}deg)`,
  });

  const shW = h * 0.62 * (1 - Math.min(0.5, (lift + walkBob * s) / 400));
  const eyeK = 1 + wide * 0.1;
  const pupK = 1 - wide * 0.3;
  const headX = (flip ? -1 : 1) * h * 0.22;
  const headY = -h * 1.08 - lift;
  const thinkS = popScale(thinkT) * (1 - thinkOut);

  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity }}>
      {shadow ? (
        <div
          style={{
            position: "absolute",
            left: -shW / 2,
            top: -8,
            width: shW,
            height: 18,
            borderRadius: "50%",
            background: P.floor,
            opacity: 0.22,
            filter: "blur(3px)",
          }}
        />
      ) : null}
      <div
        style={{
          position: "absolute",
          left: -ANCHOR.x,
          top: -ANCHOR.y,
          width: CW,
          height: CH,
          transformOrigin: `${ANCHOR.x}px ${ANCHOR.y}px`,
          transform: `translateY(${-lift - walkBob * s}px) scale(${s * (flip ? -1 : 1)}, ${s}) rotate(${rot}deg) scale(${sx}, ${sy})`,
        }}
      >
        {layer("legL", rotAt(PIV.legL, -walk * Math.sin(walkPh) * 5, legLlift, legLdx))}
        {layer("legR", rotAt(PIV.legR, walk * Math.sin(walkPh) * 5, legRlift, legRdx))}
        {outfit === "hoodie" ? (
          <>
            <Img src={staticFile("character/rig/outfit/hoodie_armL.png")} style={{ position: "absolute", left: 0, top: 0, width: CW, height: CH, ...rotAt(PIV.armL, armLrot) }} />
            <Img src={staticFile("character/rig/outfit/hoodie_armR.png")} style={{ position: "absolute", left: 0, top: 0, width: CW, height: CH, ...rotAt(PIV.armR, armRrot) }} />
          </>
        ) : (
          useHose ? (
            // 정면: 두 팔 모두 몸 뒤(뿌리가 몸에 가려 자연스럽게 이어짐) / 돌았을 때: 먼 쪽 팔만 몸 뒤
            <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>{farArm ? hose(farArm) : (["L", "R"] as const).map((sd) => hose(sd))}</svg>
          ) : (
            <>
              {layer("armL", rotAt(PIV.armL, armLrot, 0, armLdx))}
              {layer("armR", rotAt(PIV.armR, armRrot, 0, armRdx))}
            </>
          )
        )}
        {layer(useHose ? "joints_legs" : "joints")}
        {costume ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            {EARS.map((e, i) => (
              <g key={i} transform={`translate(${e.x} ${e.y}) rotate(${e.r + Math.sin(f * 0.09 + seed + i * 1.7) * 5 + (i ? 1 : -1) * wide * 8})`}>
                {costume === "pig" ? (
                  <>
                    <path d="M-70,30 Q-62,-80 0,-128 Q62,-80 70,30 Z" fill={cast.dark} />
                    <path d="M-40,10 Q-34,-56 0,-86 Q34,-56 40,10 Z" fill={cast.light} />
                  </>
                ) : costume === "cow" ? (
                  <>
                    {/* 뿔 */}
                    <path transform={`translate(${i ? 30 : -30} -70)`} d={i ? "M-46,40 Q-56,-100 64,-230 Q30,-210 18,-120 Q10,-40 46,40 Z" : "M46,40 Q56,-100 -64,-230 Q-30,-210 -18,-120 Q-10,-40 -46,40 Z"} fill={P.cream} stroke={cast.dark} strokeWidth={8} strokeLinejoin="round" />
                    {/* 옆으로 처진 귀 */}
                    <g transform={`translate(${i ? 96 : -96} 70) rotate(${(i ? 1 : -1) * (70 + Math.sin(f * 0.12 + seed + i) * 8)})`}>
                      <ellipse rx={46} ry={100} fill={cast.dark} />
                      <ellipse rx={24} ry={66} fill={cast.light} />
                    </g>
                  </>
                ) : (
                  <>
                    <path d="M-66,40 L-8,-190 Q0,-200 8,-190 L66,40 Z" fill={cast.dark} />
                    <path d="M-34,20 L0,-120 L34,20 Z" fill={cast.light} />
                  </>
                )}
              </g>
            ))}
          </svg>
        ) : null}
        {outfit === "hoodie" ? <Img src={staticFile("character/rig/outfit/hoodie_joints.png")} style={{ position: "absolute", left: 0, top: 0, width: CW, height: CH }} /> : null}
        {(outfit === "hoodie" ? ["body", "outfit/hoodie"] : ["body"]).map((nm) => (
          <React.Fragment key={nm}>
            {sliceLayer(nm, { clipPath: `inset(${TAIL_CUT - 4}px 0px 0px 0px)` })}
            {Array.from({ length: TAIL_SLICES }).map((_, i) => {
              const sh = TAIL_CUT / TAIL_SLICES;
              const top = i * sh;
              const dx = tail * tailWeight(top + sh / 2);
              return (
                <div key={i} style={{ position: "absolute", left: 0, top: 0, width: CW, height: CH, transform: `translateX(${dx}px)` }}>
                  {sliceLayer(nm, { clipPath: `inset(${Math.max(0, top - 4)}px 0px ${CH - (top + sh + 4)}px 0px)` })}
                </div>
              );
            })}
          </React.Fragment>
        ))}
        {outfit === "shirt" ? (
          <>
            <Img src={staticFile("character/rig/outfit/shirt.png")} style={{ position: "absolute", left: 0, top: 0, width: CW, height: CH }} />
            <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
              <ShirtDetail stickers={stickers} camBtn={camBtn} f={f} />
            </svg>
          </>
        ) : null}
        {apron ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <path d="M432,840 L420,745 M622,840 L634,745" stroke={P.white} strokeWidth={16} strokeLinecap="round" />
            <rect x={398} y={834} width={258} height={214} rx={30} fill={P.white} stroke="#C9D6F2" strokeWidth={6} />
            <rect x={470} y={930} width={114} height={64} rx={12} fill={P.b100} />
            {[0, 1].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={486 + c * 28 + (r ? 14 : 0)} y={944 + r * 20} width={24} height={14} rx={2} fill={P.b400} />))}
          </svg>
        ) : null}
        {tie ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <path d="M440,800 L527,842 L614,800 L600,830 L527,866 L454,830 Z" fill={P.white} />
            <path d="M500,836 L554,836 L544,872 L510,872 Z" fill={P.b900} />
            <g transform={`rotate(${Math.sin(f * 0.1 + seed) * 3} 527 872)`}>
              <path d="M510,870 L544,870 L566,1000 L527,1046 L488,1000 Z" fill={P.b900} />
              <path d="M516,910 L552,930 M512,960 L558,984" stroke={P.b600} strokeWidth={10} />
            </g>
          </svg>
        ) : null}
        {sash ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <path d="M236,700 L318,680 L872,1002 L806,1056 Z" fill={P.white} stroke="#C9D6F2" strokeWidth={6} />
            <text x={0} y={0} transform="translate(560 870) rotate(30)" textAnchor="middle" dominantBaseline="central" fontFamily={FONT_FAMILY} fontWeight={900} fontSize={60} fill={P.b700}>
              {sash}
            </text>
          </svg>
        ) : null}
        {lanyard ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <path d="M330,790 L500,905 M724,760 L554,905" stroke={P.b800} strokeWidth={14} strokeLinecap="round" />
            <g transform={`rotate(${Math.sin(f * 0.11 + seed) * 4} 527 905)`}>
              <rect x={462} y={905} width={130} height={150} rx={14} fill={P.white} />
              <rect x={462} y={905} width={130} height={36} rx={10} fill={P.b600} />
              <circle cx={527} cy={985} r={24} fill={P.b200} />
              <rect x={487} y={1020} width={80} height={10} rx={5} fill={P.b300} />
            </g>
          </svg>
        ) : null}
        {useHose ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            {farArm ? (["L", "R"] as const).filter((sd) => sd !== farArm).map((sd) => hose(sd)) : null}
          </svg>
        ) : null}
        <div style={masked}>
        {at > 0.01 ? (
          <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, at * 1.3), background: `linear-gradient(${tn > 0 ? 90 : 270}deg, ${cast.dark}cc 0%, ${cast.dark}55 30%, transparent 58%)` }} />
        ) : null}
        <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {EYES.map((e0, i) => {
            const ar = around(e0.cx);
            if (!ar.vis) return null;
            const e = { ...e0 };
            const wrapT = `translate(${e.cx + ar.dx} ${e.cy}) scale(${0.25 + 0.75 * ar.k} 1) translate(${-e.cx} ${-e.cy})`;
            return <g key={i} transform={wrapT} opacity={ar.vis}>{(() => {
            if (happy > 0.5) {
              // 눈웃음: 위로 볼록한 굵은 선
              return (
                <path
                  key={i}
                  d={`M${e.cx - e.rx * 0.75},${e.cy + 20} Q${e.cx},${e.cy - e.ry * 0.95} ${e.cx + e.rx * 0.75},${e.cy + 20}`}
                  stroke={P.cream}
                  strokeWidth={40}
                  strokeLinecap="round"
                  fill="none"
                />
              );
            }
            const maxX = e.rx - e.pr - 10;
            const maxY = e.ry - e.pr - 10;
            const px = e.cx + Math.max(-1, Math.min(1, (lk.x + jitter.x) * 0.75)) * maxX;
            const py = e.cy + Math.max(-1, Math.min(1, (lk.y + jitter.y) * 0.75)) * maxY;
            const k = 1 - blink * 0.93;
            return (
              <g key={i} transform={`translate(${e.cx} ${e.cy}) scale(${eyeK} ${k * eyeK}) translate(${-e.cx} ${-e.cy})`}>
                <ellipse cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} fill={P.cream} />
                <circle cx={px} cy={py} r={e.pr * pupK} fill={cast.pupil} />
                {sly > 0 ? (
                  <g>
                    <clipPath id={`lid${seed}_${i}`}>
                      <ellipse cx={e.cx} cy={e.cy} rx={e.rx + 2} ry={e.ry + 2} />
                    </clipPath>
                    <rect x={e.cx - e.rx - 4} y={e.cy - e.ry - 4} width={e.rx * 2 + 8} height={(e.ry + 4) * (0.15 + 0.95 * sly)} fill={cast.body} clipPath={`url(#lid${seed}_${i})`} />
                    <line x1={e.cx - e.rx} y1={e.cy - e.ry - 4 + (e.ry + 4) * (0.15 + 0.95 * sly)} x2={e.cx + e.rx} y2={e.cy - e.ry - 4 + (e.ry + 4) * (0.15 + 0.95 * sly) + (i ? -14 : 14)} stroke={cast.dark} strokeWidth={14} strokeLinecap="round" clipPath={`url(#lid${seed}_${i})`} />
                  </g>
                ) : null}
              </g>
            );
            })()}</g>;
          })}
        </svg>
        {costume === "pig" || costume === "cow" ? null : (() => {
          const ar = around(530, 320);
          return ar.vis ? (
            <div style={{ position: "absolute", inset: 0, opacity: ar.vis, transformOrigin: "530px 730px", transform: `translateX(${ar.dx}px) scaleX(${0.35 + 0.65 * ar.k})` }}>
              {layer("smile", {
                transformOrigin: "530px 730px",
                transform: `scale(${(1 + bob(f, seed, 0.025, 60)) * (1 - wide * 0.35)}, ${(1 + bob(f, seed, 0.025, 60)) * (1 + wide * 0.6)})`,
              })}
            </div>
          ) : null;
        })()}
        </div>
        {costume ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            {costume === "cow" ? (
              <g>
                <g transform={`translate(530 742) scale(${1 + bob(f, seed + 4, 0.025, 54)})`}>
                  <ellipse rx={132} ry={84} fill={cast.light} stroke={cast.dark} strokeWidth={9} />
                  <ellipse cx={-46} cy={-4} rx={16} ry={24} fill={cast.dark} />
                  <ellipse cx={46} cy={-4} rx={16} ry={24} fill={cast.dark} />
                  <path d={`M-40,${44 - wide * 4} Q0,${62 + happy * 12 + wide * 14} 40,${44 - wide * 4}`} fill="none" stroke={cast.dark} strokeWidth={12} strokeLinecap="round" />
                </g>
                {/* 목방울 */}
                <path d="M420,856 Q527,900 634,856" fill="none" stroke={P.b800} strokeWidth={20} strokeLinecap="round" />
                <g transform={`rotate(${Math.sin(f * 0.22 + seed) * 12} 527 890)`}>
                  <path d="M490,890 Q490,860 527,860 Q564,860 564,890 L578,960 L476,960 Z" fill={P.b300} stroke={P.b800} strokeWidth={8} strokeLinejoin="round" />
                  <circle cx={527} cy={968} r={13} fill={P.b800} />
                </g>
              </g>
            ) : costume === "pig" ? (
              <g transform={`translate(530 708) scale(${1 + bob(f, seed + 4, 0.03, 50)})`}>
                <ellipse rx={88} ry={62} fill={cast.light} stroke={cast.dark} strokeWidth={9} />
                <ellipse cx={-30} cy={2} rx={14} ry={22} fill={cast.dark} />
                <ellipse cx={30} cy={2} rx={14} ry={22} fill={cast.dark} />
                <path d={`M-42,${92 - wide * 6} Q0,${118 + happy * 14 + wide * 18} 42,${92 - wide * 6}`} fill="none" stroke={P.cream} strokeWidth={16} strokeLinecap="round" />
              </g>
            ) : (
              <g transform="translate(528 650)">
                <path d="M-46,-14 Q0,-34 46,-14 Q26,34 0,40 Q-26,34 -46,-14 Z" fill={P.ink} />
                <ellipse cx={-12} cy={-10} rx={12} ry={7} fill={P.white} opacity={0.5} />
              </g>
            )}
          </svg>
        ) : null}
        {earbud ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <g transform="translate(150 600) rotate(-18)">
              <rect x={-34} y={-46} width={62} height={84} rx={30} fill={P.white} stroke={P.b900} strokeWidth={6} />
              <rect x={-12} y={30} width={22} height={56} rx={11} fill={P.white} stroke={P.b900} strokeWidth={6} />
              <circle cx={-4} cy={-8} r={9} fill={Math.floor(f / 5) % 2 ? P.b300 : P.b600} />
            </g>
          </svg>
        ) : null}
        {cap ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <g transform={`translate(${480 + tail * tailWeight(230)} 240) rotate(-33) scale(1.3)`}>
              <path d="M-150,40 Q-140,-90 0,-110 Q150,-90 160,40 Z" fill={P.b600} />
              <path d="M-150,40 Q-140,-90 0,-110 Q150,-90 160,40 Z" fill="none" stroke={P.white} strokeWidth={8} opacity={0.5} />
              <rect x={-165} y={22} width={335} height={40} rx={12} fill={P.white} />
              {Array.from({ length: 8 }).map((_, i) => (
                <rect key={i} x={-160 + i * 42} y={i % 2 ? 42 : 24} width={21} height={18} fill={P.b700} />
              ))}
              <path d="M-170,58 Q0,120 175,58 L175,74 Q0,140 -170,74 Z" fill={P.b900} />
              <path d="M0,-62 L12,-30 L46,-30 L19,-10 L29,22 L0,3 L-29,22 L-19,-10 L-46,-30 L-12,-30 Z" fill={P.cream} />
            </g>
          </svg>
        ) : null}
        {hat ? (
          <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <g transform={`translate(${505 + tail * tailWeight(200)} 250) rotate(${-14 + Math.sin(f * 0.07 + seed) * 2})`}>
              <ellipse cx={0} cy={40} rx={300} ry={58} fill={P.b900} />
              <path d={`M-150,40 Q-120,-120 ${40 + tail * 0.5},-250 Q90,-120 150,40 Z`} fill={P.b900} />
              <path d="M-146,20 Q0,52 146,20 L150,44 Q0,78 -150,44 Z" fill={P.b300} />
              <path d={`M${40 + tail * 0.5},-250 l10,-10`} stroke={P.b900} strokeWidth={10} strokeLinecap="round" />
            </g>
          </svg>
        ) : null}
      </div>
      {outfitPuff >= 0 && outfitPuff < 1 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: 0, top: -h * 0.45, overflow: "visible" }}>
          {Array.from({ length: 9 }).map((_, i) => {
            const a = (i / 9) * Math.PI * 2 + 0.3;
            const r = h * (0.18 + outfitPuff * 0.38);
            const k = Math.sin(outfitPuff * Math.PI);
            return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r * 0.9} r={h * 0.2 * k + 4} fill={P.white} opacity={0.95 * k} />;
          })}
          <circle r={h * 0.42 * Math.sin(Math.min(1, outfitPuff * 1.6) * Math.PI)} fill={P.white} opacity={0.9} />
        </svg>
      ) : null}
      {/* 머리 위 반응 기호 (말 대신) */}
      {emote && emoteT >= 0 ? (
        <svg width={1} height={1} style={{ position: "absolute", left: headX, top: headY + bob(f, seed + 2, 4, 40), overflow: "visible" }}>
          <EmoteG type={emote} t={emoteT} color={cast.emote} f={f} />
        </svg>
      ) : null}
      {think && thinkT >= 0 && thinkS > 0.01 ? (
        <svg
          width={1}
          height={1}
          style={{ position: "absolute", left: (flip ? -1 : 1) * h * 0.2, top: -h * 1.38 - lift + bob(f, seed + 9, 5, 80), overflow: "visible" }}
        >
          <g transform={`scale(${thinkS})`}>
            <circle cx={-90} cy={150} r={12} fill={P.white} stroke={P.b300} strokeWidth={4} />
            <circle cx={-60} cy={112} r={20} fill={P.white} stroke={P.b300} strokeWidth={4} />
            <ellipse cx={0} cy={0} rx={190} ry={112} fill={P.white} stroke={P.b300} strokeWidth={5} />
            {think}
          </g>
        </svg>
      ) : null}
    </div>
  );
};
