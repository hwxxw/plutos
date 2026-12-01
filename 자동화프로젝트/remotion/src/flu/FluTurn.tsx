import React from "react";
import { AbsoluteFill, spring, useCurrentFrame } from "remotion";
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

// 블렌더에 얹을 2D 플루 스프라이트(투명 배경): 0~59 옆모습으로 걷기, 60~89 정면으로 돌아서기, 90~119 놀람
export const FluSprite: React.FC = () => {
  const f = useCurrentFrame();
  const turn = f < 60 ? 1 : 1 - ramp(f, 60, 14);
  return (
    <AbsoluteFill>
      <Mascot x={400} y={780} h={700} seed={3} turn={turn} walk={f < 60 ? 1 : 0} look={{ x: turn * 0.9, y: -0.3 }} wide={f >= 90 ? 1 : 0} emote={f >= 92 ? "!!" : undefined} emoteT={f - 92} shadow={false} />
    </AbsoluteFill>
  );
};

// 팔 동작 시험: pose 번호로 고정 (0 기본 1 번쩍 2 손흔들기 3 가리키기 4 허리에손 5 으쓱 6 돌아서 가리키기)
export const FluArms: React.FC<{ pose?: number }> = ({ pose }) => {
  const f = useCurrentFrame();
  const p = pose ?? Math.floor(f / 45) % 7;
  const props: Record<number, Partial<React.ComponentProps<typeof Mascot>>> = {
    0: {},
    1: { armUp: 1, armLUp: 1, wide: 1 },
    2: { wave: 1, happy: 1 },
    3: { handR: { x: 0.95, y: 0.35 }, look: { x: 1, y: -0.2 } },
    4: { handR: { x: 0.12, y: -0.3 }, handL: { x: 0.12, y: -0.3 }, tilt: 6 },
    5: { handR: { x: 0.7, y: 0.6 }, handL: { x: 0.7, y: 0.6 }, sly: 0.4 },
    6: { turn: 0.7, handR: { x: 0.95, y: 0.2 }, look: { x: 1, y: 0 } },
  };
  return (
    <AbsoluteFill>
      <Backdrop camX={0} zoom={1} />
      <Mascot x={540} y={FLOOR} h={620} seed={3} {...props[p]} />
    </AbsoluteFill>
  );
};

// 팔 동작 이어 붙이기: 손이 다음 목표로 스프링(가속→살짝 지나침→안착)으로 이동
const ARM_POSES = [
  { R: { x: 0.55, y: 0.28 }, L: { x: 0.46, y: -0.32 }, turn: 0, label: "기본" },
  { R: { x: 0.3, y: 0.95 }, L: { x: 0.3, y: 0.95 }, turn: 0, label: "번쩍", wide: 1 },
  { R: { x: 0.95, y: 0.35 }, L: { x: 0.46, y: -0.32 }, turn: 0, label: "저기!" },
  { R: { x: 0.12, y: -0.3 }, L: { x: 0.12, y: -0.3 }, turn: 0, label: "허리에 손" },
  { R: { x: 0.7, y: 0.6 }, L: { x: 0.7, y: 0.6 }, turn: 0, label: "으쓱" },
  { R: { x: 0.95, y: 0.2 }, L: { x: 0.3, y: -0.4 }, turn: 0.7, label: "돌아서 저기!" },
  { R: { x: 0.35, y: 0.9 }, L: { x: 0.46, y: -0.32 }, turn: 0, label: "인사", wave: 1 },
];
export const FluArmsAnim: React.FC = () => {
  const f = useCurrentFrame();
  const seg = 40;
  const k = Math.min(ARM_POSES.length - 1, Math.floor(f / seg));
  const a = ARM_POSES[Math.max(0, k - 1)];
  const b = ARM_POSES[k];
  const t = spring({ frame: f - k * seg, fps: 30, config: { damping: 11, stiffness: 120, mass: 0.8 } });
  const mix = (p: { x: number; y: number }, q: { x: number; y: number }) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  let R = mix(a.R, b.R);
  if (b.wave) R = { x: R.x + Math.sin(f * 0.3) * 0.22 * t, y: R.y };
  return (
    <AbsoluteFill>
      <Backdrop camX={0} zoom={1} />
      <Mascot x={540} y={FLOOR} h={620} seed={3} handR={R} handL={mix(a.L, b.L)} turn={a.turn + (b.turn - a.turn) * Math.min(1, t)} wide={b.wide ? t : 0} happy={b.wave ? 1 : 0} look={{ x: b.R.x > 0.9 ? 1 : 0, y: -0.3 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", fontFamily: "Pretendard", fontWeight: 900, fontSize: 70, color: "#0A1A4A" }}>{b.label}</div>
    </AbsoluteFill>
  );
};

// 블렌더 세트에 세울 마을 플루 한 장(투명 배경)
export const FluPose: React.FC<{ color?: "blue" | "sky" | "steel" | "indigo" | "navy"; pose?: number; turn?: number }> = ({ color = "blue", pose = 0, turn = 0 }) => {
  const P2: Record<number, Partial<React.ComponentProps<typeof Mascot>>> = {
    0: {},
    1: { wave: 1, happy: 1 },
    2: { armUp: 1, armLUp: 1, wide: 1 },
    3: { handR: { x: 0.12, y: -0.3 }, handL: { x: 0.12, y: -0.3 } },
    4: { handR: { x: 0.95, y: 0.3 }, look: { x: 1, y: -0.2 } },
    5: { happy: 1, handR: { x: 0.5, y: 0.6 }, handL: { x: 0.5, y: 0.6 } },
  };
  return (
    <AbsoluteFill>
      <Mascot x={400} y={780} h={700} seed={pose + 3} color={color} turn={turn} shadow={false} {...P2[pose]} />
    </AbsoluteFill>
  );
};
