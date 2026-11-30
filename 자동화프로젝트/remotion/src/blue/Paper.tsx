import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { FLOOR, H, P, W } from "./theme";

// 캔버스 종이 배경 + 바닥 띠. camX 로 뒤 벽 줄무늬가 느리게 따라온다(시차).
export const Backdrop: React.FC<{ camX: number; zoom: number; floorY?: number; dim?: number }> = ({ camX, zoom, floorY = FLOOR, dim = 0 }) => {
  const f = useCurrentFrame();
  const par = camX * 0.18 * zoom;
  const stripe = 180 * Math.max(0.6, zoom);
  return (
    <AbsoluteFill style={{ background: P.paper }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 80% 55% at 50% 38%, ${P.paperHi} 0%, ${P.paper} 60%, #E7E3D9 100%)`,
        }}
      />
      {/* 뒤 벽의 아주 옅은 세로 줄 — 카메라 이동 때 깊이감 */}
      <AbsoluteFill
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, transparent 0px, transparent ${stripe - 3}px, rgba(12,27,76,0.035) ${stripe - 3}px, rgba(12,27,76,0.035) ${stripe}px)`,
          backgroundPosition: `${-par + Math.sin(f / 120) * 2}px 0px`,
          height: floorY,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: floorY,
          width: W,
          height: Math.max(0, H - floorY),
          background: `linear-gradient(180deg, ${P.floorHi} 0px, ${P.floor} 26px, ${P.floor} 100%)`,
        }}
      />
      {dim > 0 ? (
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 50% at 50% 55%, rgba(12,27,76,${0.05 * dim}) 0%, rgba(12,27,76,${0.32 * dim}) 100%)` }} />
      ) : null}
    </AbsoluteFill>
  );
};

// 맨 위에 덮는 캔버스 질감 + 모서리 어둡게. 질감은 4프레임마다 1px씩 살짝 흔들려 '인쇄된 종이' 느낌.
export const PaperGrain: React.FC = () => {
  const f = useCurrentFrame();
  const step = Math.floor(f / 4);
  const ox = ((step * 7) % 3) - 1;
  const oy = ((step * 5) % 3) - 1;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Img
        src={staticFile("blue/paper.png")}
        style={{
          position: "absolute",
          left: -2 + ox,
          top: -2 + oy,
          width: W + 4,
          height: H + 4,
          mixBlendMode: "multiply",
          opacity: 0.85,
        }}
      />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse 95% 70% at 50% 45%, transparent 55%, rgba(10,20,60,0.10) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
