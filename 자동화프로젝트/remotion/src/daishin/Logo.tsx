import React from "react";
import { C } from "./brand";

// 대신자산운용 심벌 재구성: 40x40 그리드, 180° 대칭인 ㄱ·ㄴ 두 조각 + 가운데 빈 사각형
export const TOP_PIECE = "M13,0 H40 V25 H27 V13 H0 Z";
export const BOTTOM_PIECE = "M0,15 H13 V27 H40 L27,40 H0 Z";

export const LogoMark: React.FC<{
  size: number;
  color?: string;
  colorBottom?: string;
  // 0 = 완전히 분리, 1 = 결합
  assemble?: number;
  spread?: number; // 분리 거리(그리드 단위)
  rotate?: number;
  style?: React.CSSProperties;
  fill?: React.ReactNode; // 조각 내부를 영상/그라데이션 등으로 채울 때
}> = ({ size, color = C.charcoal, colorBottom, assemble = 1, spread = 30, rotate = 0, style }) => {
  const d = (1 - assemble) * spread;
  return (
    <svg width={size} height={size} viewBox="-30 -30 100 100" style={{ overflow: "visible", ...style }}>
      <g transform={`rotate(${rotate} 20 20)`}>
        <path d={TOP_PIECE} fill={color} transform={`translate(${-d * 0.7} ${-d})`} />
        <path d={BOTTOM_PIECE} fill={colorBottom ?? color} transform={`translate(${d * 0.7} ${d})`} />
      </g>
    </svg>
  );
};

export const Wordmark: React.FC<{ color?: string; sub?: string; scale?: number; reveal?: number }> = ({
  color = C.charcoal,
  sub = "#8A8C8E",
  scale = 1,
  reveal = 1,
}) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 6 * scale, clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)` }}>
    <div style={{ fontSize: 76 * scale, fontWeight: 700, color, letterSpacing: "-0.04em", lineHeight: 1 }}>대신자산운용</div>
    <div style={{ fontSize: 27 * scale, fontWeight: 500, color: sub, letterSpacing: "0.01em" }}>Daishin Asset Management</div>
  </div>
);
