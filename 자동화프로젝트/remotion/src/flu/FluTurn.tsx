import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Mascot } from "../blue/Mascot";
import { Backdrop } from "../blue/Paper";
import { FLOOR, ramp } from "../blue/theme";

// 몸 돌리기 데모: 정면 → 오른쪽 옆 → 정면 → 왼쪽 옆 → 정면, 그다음 옆모습으로 걷기
export const FluTurn: React.FC<{ fixed?: number }> = ({ fixed }) => {
  const f = useCurrentFrame();
  const seq = [0, 1, 0, -1, 0];
  const k = Math.min(seq.length - 2, Math.floor(f / 30));
  const turn = fixed ?? (f < 120 ? seq[k] + (seq[k + 1] - seq[k]) * ramp(f - k * 30, 6, 18) : 1);
  const walkX = f < 120 ? 540 : 540 + (f - 120) * 6 - 180;
  return (
    <AbsoluteFill>
      <Backdrop camX={0} zoom={1} />
      <Mascot x={fixed !== undefined ? 540 : walkX} y={FLOOR} h={620} seed={3} turn={turn} walk={f >= 120 && fixed === undefined ? 1 : 0} look={{ x: turn * 0.9, y: -0.3 }} />
    </AbsoluteFill>
  );
};
