import React from "react";
import { C } from "./palette";

// EP.01 배경·사물 에셋 (SVG). 모든 함수는 (x, y) = 바닥 가운데 기준 좌표를 받는다.
// 색은 palette.ts 의 뉴트럴 + 필요한 곳만 강조 노랑.

// 집: 벽·지붕(기와 줄)·굴뚝·창문(창틀+십자)·문·계단
export const House: React.FC<{ x: number; base: number; w: number; h: number; wall?: string; roof?: string; lit?: boolean; chimney?: boolean; door?: boolean }> = ({
  x,
  base,
  w,
  h,
  wall = C.wall,
  roof = C.roof,
  lit = false,
  chimney = true,
  door = true,
}) => {
  const rh = h * 0.5;
  const left = x - w / 2;
  const top = base - h - rh - 4;
  const bw = w + 36;
  const W = bw;
  const H = h + rh + 40;
  const ox = 18;
  return (
    <div style={{ position: "absolute", left: left - ox, top, width: W, height: H }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} overflow="visible">
        {/* 그림자 */}
        <ellipse cx={W / 2} cy={H - 6} rx={w * 0.62} ry={8} fill="rgba(10,26,74,0.10)" />
        {/* 굴뚝 */}
        {chimney ? <rect x={W / 2 + w * 0.2} y={H - h - rh * 0.9 - 10} width={w * 0.13} height={rh * 0.55} fill={C.roofDark} /> : null}
        {/* 지붕 */}
        <polygon points={`${ox - 8},${H - h - 22} ${W / 2},${H - h - rh - 22} ${W - ox + 8},${H - h - 22}`} fill={roof} />
        {/* 기와 줄 */}
        {[0.25, 0.5, 0.75].map((k, i) => {
          const yy = H - h - 22 - rh * k;
          const half = (bw / 2 + 0) * (1 - k) + 8 * k;
          return <rect key={i} x={W / 2 - half} y={yy} width={half * 2} height={3} fill={C.roofDark} opacity={0.5} />;
        })}
        {/* 벽 */}
        <rect x={ox} y={H - h - 22} width={W - ox * 2} height={h + 22} fill={wall} />
        <rect x={ox} y={H - 36} width={W - ox * 2} height={14} fill={C.wallShade} />
        {/* 창문 2개 */}
        {[0.27, 0.73].map((p, i) => (
          <g key={i}>
            <rect x={ox + (W - ox * 2) * p - 36} y={H - h + 40} width={72} height={70} fill={C.frame} rx={4} />
            <rect x={ox + (W - ox * 2) * p - 30} y={H - h + 46} width={60} height={58} fill={lit && i === 0 ? "#F7E6B0" : C.glass} rx={2} />
            <rect x={ox + (W - ox * 2) * p - 1.5} y={H - h + 46} width={3} height={58} fill={C.frame} />
            <rect x={ox + (W - ox * 2) * p - 30} y={H - h + 73} width={60} height={3} fill={C.frame} />
          </g>
        ))}
        {/* 문 */}
        {door ? (
          <g>
            <rect x={W / 2 - 26} y={H - 130} width={52} height={96} fill={C.door} rx={24} />
            <circle cx={W / 2 + 14} cy={H - 80} r={3.5} fill={C.accent} />
          </g>
        ) : null}
      </svg>
    </div>
  );
};

// 상점: 차양(줄무늬) + 간판 + 쇼윈도 + 문
export const Shop: React.FC<{ x: number; base: number; w: number; h: number; wall?: string; awn?: string }> = ({ x, base, w, h, wall = C.wall, awn = "#D7CFBF" }) => {
  const left = x - w / 2;
  const top = base - h - 30;
  const W = w + 20;
  const H = h + 40;
  return (
    <div style={{ position: "absolute", left: left - 10, top, width: W, height: H }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} overflow="visible">
        <ellipse cx={W / 2} cy={H - 4} rx={w * 0.55} ry={7} fill="rgba(10,26,74,0.10)" />
        <rect x={10} y={30} width={W - 20} height={H - 34} fill={wall} />
        {/* 간판 */}
        <rect x={W * 0.18} y={6} width={W * 0.64} height={34} fill={C.roofDark} rx={6} />
        {/* 차양 줄무늬 */}
        {Array.from({ length: 6 }).map((_, i) => {
          const sw = (W - 20) / 6;
          return <rect key={i} x={10 + i * sw} y={44} width={sw} height={34} fill={i % 2 ? C.frame : awn} />;
        })}
        {/* 쇼윈도 */}
        <rect x={W * 0.16} y={H * 0.45} width={W * 0.68} height={H * 0.34} fill={C.glass} rx={4} />
        <rect x={W * 0.16} y={H * 0.45} width={W * 0.68} height={4} fill={C.frame} />
        {/* 문 */}
        <rect x={W / 2 - 22} y={H - 110} width={44} height={96} fill={C.door} rx={20} />
      </svg>
    </div>
  );
};

// 나무: 기둥 + 겹친 구 3~4개 (살짝 흔들림은 호출하는 쪽에서 rotate)
export const Tree: React.FC<{ x: number; base: number; r: number }> = ({ x, base, r }) => {
  const W = r * 3;
  const H = r * 3.2;
  return (
    <div style={{ position: "absolute", left: x - W / 2, top: base - H + 10, width: W, height: H }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} overflow="visible">
        <ellipse cx={W / 2} cy={H - 6} rx={r * 0.8} ry={6} fill="rgba(10,26,74,0.10)" />
        <rect x={W / 2 - r * 0.1} y={H - r * 1.3} width={r * 0.2} height={r * 1.3} fill={C.trunk} />
        <circle cx={W / 2 - r * 0.45} cy={H - r * 1.7} r={r * 0.62} fill={C.treeDark} />
        <circle cx={W / 2 + r * 0.45} cy={H - r * 1.7} r={r * 0.62} fill={C.treeDark} />
        <circle cx={W / 2} cy={H - r * 2.2} r={r * 0.78} fill={C.tree} />
        <circle cx={W / 2 - r * 0.2} cy={H - r * 2.4} r={r * 0.22} fill="#C7D3BF" />
      </svg>
    </div>
  );
};

// 자동차 (측면): 본체 + 창 + 바퀴. 강조가 필요할 때 색 prop 으로 노랑 지정
export const Car: React.FC<{ x: number; base: number; w: number; body?: string }> = ({ x, base, w, body = "#8FA0B3" }) => {
  const h = w * 0.42;
  const W = w * 1.1;
  const H = h + 40;
  return (
    <div style={{ position: "absolute", left: x - W / 2, top: base - H + 16, width: W, height: H }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} overflow="visible">
        <ellipse cx={W / 2} cy={H - 8} rx={w * 0.52} ry={8} fill="rgba(10,26,74,0.12)" />
        <path d={`M ${W * 0.06} ${H - 30} L ${W * 0.1} ${H - 30 - h * 0.44} Q ${W * 0.2} ${H - 30 - h * 0.7} ${W * 0.38} ${H - 30 - h * 0.74} L ${W * 0.66} ${H - 30 - h * 0.74} Q ${W * 0.82} ${H - 30 - h * 0.7} ${W * 0.92} ${H - 30 - h * 0.44} L ${W * 0.96} ${H - 30} Z`} fill={body} />
        <path d={`M ${W * 0.27} ${H - 30 - h * 0.46} L ${W * 0.36} ${H - 30 - h * 0.66} L ${W * 0.5} ${H - 30 - h * 0.66} L ${W * 0.5} ${H - 30 - h * 0.46} Z`} fill={C.glass} />
        <path d={`M ${W * 0.53} ${H - 30 - h * 0.46} L ${W * 0.53} ${H - 30 - h * 0.66} L ${W * 0.66} ${H - 30 - h * 0.66} L ${W * 0.8} ${H - 30 - h * 0.46} Z`} fill={C.glass} />
        <circle cx={W * 0.25} cy={H - 30} r={h * 0.24} fill={C.ink} />
        <circle cx={W * 0.75} cy={H - 30} r={h * 0.24} fill={C.ink} />
        <circle cx={W * 0.25} cy={H - 30} r={h * 0.1} fill={C.glass} />
        <circle cx={W * 0.75} cy={H - 30} r={h * 0.1} fill={C.glass} />
      </svg>
    </div>
  );
};

// 구름: 겹친 원 (떠다님은 호출하는 쪽에서)
export const Cloud: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <div style={{ position: "absolute", left: x - 110 * s, top: y - 50 * s, width: 220 * s, height: 100 * s }}>
    <svg width={220 * s} height={100 * s} viewBox="0 0 220 100" overflow="visible">
      <circle cx={70} cy={60} r={38} fill={C.frame} />
      <circle cx={112} cy={44} r={50} fill={C.frame} />
      <circle cx={160} cy={62} r={34} fill={C.frame} />
      <rect x={38} y={60} width={146} height={38} rx={19} fill={C.frame} />
    </svg>
  </div>
);

// 언덕: 큰 타원 (아래는 땅 색과 이어짐)
export const Hill: React.FC<{ cx: number; base: number; rx: number; ry: number; color?: string }> = ({ cx, base, rx, ry, color = C.hillFar }) => (
  <div style={{ position: "absolute", left: cx - rx, top: base - ry, width: rx * 2, height: ry * 2 + 400, background: color, borderRadius: "50% 50% 0 0 / 100% 100% 0 0" }} />
);

// 가로등
export const Lamp: React.FC<{ x: number; base: number; h?: number }> = ({ x, base, h = 230 }) => (
  <div style={{ position: "absolute", left: x - 30, top: base - h - 30, width: 60, height: h + 30 }}>
    <svg width={60} height={h + 30} viewBox={`0 0 60 ${h + 30}`} overflow="visible">
      <ellipse cx={30} cy={h + 22} rx={14} ry={4} fill="rgba(10,26,74,0.12)" />
      <rect x={27} y={30} width={6} height={h} fill={C.roofDark} />
      <circle cx={30} cy={24} r={16} fill={C.frame} />
    </svg>
  </div>
);

// 꽃밭: 줄기 없는 동그란 꽃 여러 개 (색은 뉴트럴 대비용 흰·연회색, 노랑 없음)
export const FlowerBed: React.FC<{ x: number; base: number; w: number }> = ({ x, base, w }) => {
  const n = Math.round(w / 40);
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: base - 34, width: w, height: 40 }}>
      <svg width={w} height={40} viewBox={`0 0 ${w} 40`} overflow="visible">
        <rect x={0} y={24} width={w} height={16} rx={8} fill={C.tree} />
        {Array.from({ length: n }).map((_, i) => (
          <circle key={i} cx={10 + (i * (w - 20)) / Math.max(1, n - 1)} cy={18} r={7} fill={i % 2 ? C.frame : C.wallShade} />
        ))}
      </svg>
    </div>
  );
};

// 지폐 (노랑 강조 전용)
export const Bill: React.FC<{ x: number; y: number; w: number; rot?: number; label?: string }> = ({ x, y, w, rot = 0, label }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.28, width: w, height: w * 0.56, transform: `rotate(${rot}deg)` }}>
    <svg width={w} height={w * 0.56} viewBox={`0 0 ${w} ${w * 0.56}`} overflow="visible">
      <rect x={0} y={0} width={w} height={w * 0.56} rx={w * 0.05} fill={C.accent} />
      <circle cx={w / 2} cy={w * 0.28} r={w * 0.16} fill="#FBE19A" />
      {label ? null : null}
    </svg>
  </div>
);

// 가격표 (노랑 강조): 숫자 텍스트 포함
export const PriceTag: React.FC<{ x: number; y: number; text: string; size?: number; strong?: boolean }> = ({ x, y, text, size = 56, strong = true }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translate(-50%, -50%)",
      background: strong ? C.accent : C.frame,
      color: C.ink,
      fontFamily: "Pretendard",
      fontWeight: 900,
      fontSize: size,
      padding: `${size * 0.22}px ${size * 0.5}px`,
      borderRadius: size,
      whiteSpace: "nowrap",
      letterSpacing: "-0.03em",
      boxShadow: "0 6px 0 rgba(10,26,74,0.12)",
    }}
  >
    {text}
  </div>
);
