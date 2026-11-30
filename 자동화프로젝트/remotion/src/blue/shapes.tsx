import React from "react";
import { FONT_FAMILY } from "../fonts";
import { P } from "./theme";

type Tone = { front: string; side: string; top: string; line?: string };
export const TONES: Record<string, Tone> = {
  deep: { front: P.b800, side: P.b900, top: P.b700, line: P.b700 },
  mid: { front: P.b600, side: P.b800, top: P.b500, line: P.b500 },
  light: { front: P.b400, side: P.b700, top: P.b300, line: P.b300 },
  pale: { front: P.b200, side: P.b400, top: P.b100, line: P.white },
  ink: { front: P.b900, side: P.floor, top: P.b800, line: P.b800 },
};

// 정면 + 오른쪽 옆면 + 윗면이 보이는 사선 입체. (x, y) = 정면 아래 가운데.
export const Prism: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  d?: number;
  tone?: Tone;
  radius?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  noTop?: boolean;
}> = ({ x, y, w, h, d = 60, tone = TONES.mid, radius = 6, style, children, noTop }) => {
  const dx = d * 0.55;
  const dy = d * 0.42;
  return (
    <svg
      width={w + dx + 2}
      height={h + dy + 2}
      style={{ position: "absolute", left: x - w / 2, top: y - h - dy, overflow: "visible", ...style }}
    >
      <polygon points={`${w - 1},${dy} ${w + dx},0 ${w + dx},${h} ${w - 1},${h + dy}`} fill={tone.side} />
      {noTop ? null : <polygon points={`1,${dy + 1} ${dx},0 ${w + dx},0 ${w - 1},${dy + 1}`} fill={tone.top} />}
      <rect x={0} y={dy} width={w} height={h} rx={radius} fill={tone.front} />
      <g transform={`translate(0 ${dy})`}>{children}</g>
    </svg>
  );
};

export const Label: React.FC<{
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  weight?: number;
  anchor?: "start" | "middle" | "end";
  spacing?: string;
}> = ({ x, y, text, size = 30, color = P.white, weight = 800, anchor = "middle", spacing = "-0.02em" }) => (
  <text
    x={x}
    y={y}
    fontFamily={FONT_FAMILY}
    fontWeight={weight}
    fontSize={size}
    fill={color}
    textAnchor={anchor}
    dominantBaseline="central"
    letterSpacing={spacing}
  >
    {text}
  </text>
);

// 달러 지폐(파란 한 톤). 가운데 (0,0) 기준 SVG 그룹.
export const BillG: React.FC<{ w?: number; h?: number; amount?: string; tone?: "pale" | "mid" }> = ({
  w = 260,
  h = 124,
  amount = "100",
  tone = "pale",
}) => {
  const bg = tone === "pale" ? P.b200 : P.b500;
  const ink = tone === "pale" ? P.b700 : P.white;
  const mid = tone === "pale" ? P.b100 : P.b400;
  return (
    <g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={bg} />
      <rect x={-w / 2 + 9} y={-h / 2 + 9} width={w - 18} height={h - 18} rx={6} fill="none" stroke={ink} strokeWidth={3} opacity={0.55} />
      <ellipse cx={0} cy={0} rx={h * 0.36} ry={h * 0.36} fill={mid} />
      <Label x={0} y={2} text="$" size={h * 0.46} color={ink} weight={900} />
      <Label x={-w / 2 + 34} y={-h / 2 + 28} text={amount} size={h * 0.2} color={ink} weight={900} />
      <Label x={w / 2 - 34} y={h / 2 - 28} text={amount} size={h * 0.2} color={ink} weight={900} />
      <rect x={w * 0.22} y={-h / 2 + 22} width={w * 0.16} height={8} rx={4} fill={ink} opacity={0.35} />
      <rect x={-w * 0.38} y={h / 2 - 30} width={w * 0.16} height={8} rx={4} fill={ink} opacity={0.35} />
    </g>
  );
};

export const Bill: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  amount?: string;
  rot?: number;
  scale?: number;
  tone?: "pale" | "mid";
  opacity?: number;
}> = ({ x, y, w = 260, h = 124, amount, rot = 0, scale = 1, tone, opacity = 1 }) => (
  <svg
    width={w + 40}
    height={h + 40}
    style={{
      position: "absolute",
      left: x - (w + 40) / 2,
      top: y - (h + 40) / 2,
      overflow: "visible",
      transform: `rotate(${rot}deg) scale(${scale})`,
      opacity,
    }}
  >
    <g transform={`translate(${(w + 40) / 2} ${(h + 40) / 2})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 10} width={w} height={h} rx={10} fill={P.b900} opacity={0.18} />
      <BillG w={w} h={h} amount={amount} tone={tone} />
    </g>
  </svg>
);

export const CoinG: React.FC<{ r?: number; sym?: string; tone?: "won" | "usd" }> = ({ r = 40, sym = "₩", tone = "won" }) => {
  const face = tone === "won" ? P.b300 : P.b200;
  const rim = tone === "won" ? P.b700 : P.b600;
  return (
    <g>
      <ellipse cx={r * 0.12} cy={r * 0.14} rx={r} ry={r} fill={rim} />
      <circle cx={0} cy={0} r={r} fill={face} />
      <circle cx={0} cy={0} r={r * 0.74} fill="none" stroke={rim} strokeWidth={r * 0.07} opacity={0.6} />
      <Label x={0} y={1} text={sym} size={r * 0.95} color={rim} weight={900} />
    </g>
  );
};

// 캐릭터를 닮은 물방울 (달러가 '똑' 떨어지는 장면용)
export const DropG: React.FC<{ s?: number; sym?: string }> = ({ s = 1, sym = "$" }) => (
  <g transform={`scale(${s})`}>
    <path d="M0,-34 C10,-20 22,-6 22,8 C22,22 12,30 0,30 C-12,30 -22,22 -22,8 C-22,-6 -10,-20 0,-34 Z" fill={P.b600} />
    <Label x={0} y={10} text={sym} size={24} color={P.cream} weight={900} />
  </g>
);

export const ChipG: React.FC<{ s?: number }> = ({ s = 70 }) => (
  <g>
    {[-0.3, -0.1, 0.1, 0.3].map((k) => (
      <g key={k}>
        <rect x={k * s - 4} y={-s / 2 - 12} width={8} height={14} rx={2} fill={P.b300} />
        <rect x={k * s - 4} y={s / 2 - 2} width={8} height={14} rx={2} fill={P.b300} />
        <rect x={-s / 2 - 12} y={k * s - 4} width={14} height={8} rx={2} fill={P.b300} />
        <rect x={s / 2 - 2} y={k * s - 4} width={14} height={8} rx={2} fill={P.b300} />
      </g>
    ))}
    <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={8} fill={P.b900} />
    <rect x={-s * 0.28} y={-s * 0.28} width={s * 0.56} height={s * 0.56} rx={4} fill={P.b600} />
    <rect x={-s * 0.14} y={-s * 0.14} width={s * 0.28} height={s * 0.28} rx={2} fill={P.b300} />
  </g>
);

// 나무 상자(판자 줄 + 볼트) — 정면 콘텐츠
export const CrateFace: React.FC<{ w: number; h: number; label?: string; size?: number }> = ({ w, h, label, size = 40 }) => (
  <g>
    {[0.25, 0.5, 0.75].map((k) => (
      <rect key={k} x={10} y={h * k - 3} width={w - 20} height={6} rx={3} fill={P.b800} opacity={0.35} />
    ))}
    <rect x={8} y={8} width={w - 16} height={h - 16} rx={6} fill="none" stroke={P.b800} strokeWidth={10} opacity={0.55} />
    {[
      [18, 18],
      [w - 18, 18],
      [18, h - 18],
      [w - 18, h - 18],
    ].map(([cx, cy], i) => (
      <circle key={i} cx={cx} cy={cy} r={5} fill={P.b900} opacity={0.7} />
    ))}
    {label ? <Label x={w / 2} y={h / 2} text={label} size={size} color={P.b900} weight={900} /> : null}
  </g>
);

export const Pill: React.FC<{
  x: number;
  y: number;
  text: string;
  w?: number;
  h?: number;
  bg?: string;
  fg?: string;
  size?: number;
  scale?: number;
  rot?: number;
  border?: string;
}> = ({ x, y, text, w = 260, h = 92, bg = P.b600, fg = P.white, size = 44, scale = 1, rot = 0, border }) => (
  <div
    style={{
      position: "absolute",
      left: x - w / 2,
      top: y - h / 2,
      width: w,
      height: h,
      borderRadius: h / 2,
      background: bg,
      color: fg,
      fontFamily: FONT_FAMILY,
      fontWeight: 900,
      fontSize: size,
      letterSpacing: "-0.03em",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transform: `rotate(${rot}deg) scale(${scale})`,
      boxShadow: `0 8px 0 ${P.b900}33`,
      border: border ? `5px solid ${border}` : undefined,
      boxSizing: "border-box",
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

// 작은 메모 칩(데이터 라벨)
export const Chip: React.FC<{ x: number; y: number; text: string; sub?: string; scale?: number; dark?: boolean; rot?: number }> = ({
  x,
  y,
  text,
  sub,
  scale = 1,
  dark = true,
  rot = 0,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${scale})`,
      background: dark ? P.ink : P.white,
      color: dark ? P.white : P.ink,
      fontFamily: FONT_FAMILY,
      padding: "12px 22px 14px",
      borderRadius: 14,
      textAlign: "center",
      whiteSpace: "nowrap",
      boxShadow: `0 6px 0 ${P.b900}26`,
    }}
  >
    <div style={{ fontWeight: 900, fontSize: 40, letterSpacing: "-0.03em" }}>{text}</div>
    {sub ? <div style={{ fontWeight: 500, fontSize: 22, opacity: 0.75, marginTop: 2 }}>{sub}</div> : null}
  </div>
);
