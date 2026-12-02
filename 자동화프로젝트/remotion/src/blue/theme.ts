import { noise2D } from "@remotion/noise";
import { Easing, interpolate, spring } from "remotion";

// 파란 한 톤 팔레트 — 캐릭터 파랑(#0860F4)을 기준으로 명도만 바꾼다.
export const P = {
  paper: "#F3F0E8",
  paperHi: "#FAF8F3",
  cream: "#FDF8EE", // 캐릭터 눈·입 색
  ink: "#0A1A4A",
  inkSoft: "#8C9AC4",
  floor: "#0C1B4C",
  floorHi: "#16296A",
  b900: "#0B2268",
  b800: "#0F3290",
  b700: "#1446BE",
  b600: "#0860F4",
  b500: "#3B7DF6",
  b400: "#6E9EF7",
  b300: "#A3C1FA",
  b200: "#CCDCFC",
  b100: "#E6EEFE",
  white: "#FFFFFF",
};

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const FLOOR = 1340; // 바닥선(화면 좌표)

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// t: 시작 프레임부터 지난 프레임. d: 길이.
export const ramp = (f: number, start: number, dur: number, ease: (t: number) => number = Easing.bezier(0.45, 0, 0.2, 1)) =>
  interpolate(f, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeIn = Easing.bezier(0.6, 0, 0.9, 0.4);

export const pop = (f: number, start: number, fps = FPS, damping = 11, stiffness = 170) =>
  f < start ? 0 : spring({ frame: f - start, fps, config: { damping, stiffness, mass: 0.7 } });

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---- 생동감: 모든 요소는 멈춰 있지 않는다 ----
// 느린 둥실거림(px)
export const bob = (f: number, seed: number, amp = 4, period = 70) =>
  Math.sin((f / period) * Math.PI * 2 + seed * 1.7) * amp;
// 아주 작은 흔들림(도)
export const sway = (f: number, seed: number, amp = 1.2, period = 95) =>
  Math.sin((f / period) * Math.PI * 2 + seed * 2.3) * amp;
// 유기적인 노이즈(-1..1)
export const wig = (f: number, seed: number, speed = 0.02) => noise2D(`w${seed}`, f * speed, seed * 3.1);
// 숨쉬기 비율
export const breathe = (f: number, seed: number, amp = 0.012, period = 84) =>
  1 + Math.sin((f / period) * Math.PI * 2 + seed) * amp;

export const won = (n: number, digits = 0) =>
  n.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
