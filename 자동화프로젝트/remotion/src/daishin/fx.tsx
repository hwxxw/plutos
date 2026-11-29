import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, Easing } from "remotion";
import { noise2D } from "@remotion/noise";
import { STRIPES } from "./brand";

// 브랜드 사선 띠가 화면을 쓸고 지나가는 전환 (45°, 로고의 깎인 모서리 각도)
export const StripeWipe: React.FC<{ at: number; dur?: number; reverse?: boolean; colors?: string[] }> = ({
  at,
  dur = 16,
  reverse = false,
  colors = STRIPES,
}) => {
  const frame = useCurrentFrame();
  const local = frame - (at - dur / 2);
  if (local < 0 || local > dur + 2) return null;
  return (
    <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
      {colors.map((c, i) => {
        const p = interpolate(local, [i * 1.1, dur - (colors.length - 1 - i) * 1.1], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.7, 0, 0.3, 1),
        });
        const travel = interpolate(p, [0, 1], [-3200, 3200]) * (reverse ? -1 : 1);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: 4200,
              height: 520 + i * 40,
              marginLeft: -2100,
              marginTop: -260 + (i - colors.length / 2) * 300,
              background: c,
              transform: `rotate(-45deg) translateY(${travel}px)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// 손으로 든 카메라 같은 미세 흔들림 + 장면별 카메라 무빙(줌·틸트·팬)
export const Camera: React.FC<{
  children: React.ReactNode;
  from: number;
  keys: { f: number; z?: number; rx?: number; ry?: number; rz?: number; x?: number; y?: number }[];
  shake?: number;
}> = ({ children, from, keys, shake = 1 }) => {
  const frame = useCurrentFrame();
  const t = frame - from;
  const fs = keys.map((k) => k.f);
  const get = (k: "z" | "rx" | "ry" | "rz" | "x" | "y", def: number) =>
    keys.length > 1
      ? interpolate(t, fs, keys.map((kk) => kk[k] ?? def), {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.45, 0, 0.2, 1),
        })
      : keys[0][k] ?? def;
  const hx = noise2D("cx", frame / 40, 0) * 6 * shake;
  const hy = noise2D("cy", 0, frame / 40) * 6 * shake;
  const hr = noise2D("cr", frame / 60, 1) * 0.35 * shake;
  return (
    <AbsoluteFill style={{ perspective: 1800, perspectiveOrigin: "50% 45%" }}>
      <AbsoluteFill
        style={{
          transformStyle: "preserve-3d",
          transform: `translate(${get("x", 0) + hx}px, ${get("y", 0) + hy}px) scale(${get("z", 1)}) rotateX(${get("rx", 0)}deg) rotateY(${get("ry", 0)}deg) rotateZ(${get("rz", 0) + hr}deg)`,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// 필름 그레인 (2프레임마다 바뀌는 노이즈) — 손맛/질감
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.07 }) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2) % 50;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "multiply", opacity }}>
      <svg width="100%" height="100%">
        <filter id={`g${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

// 손글씨처럼 그려지는 체크 표시 (끝이 살짝 흔들림)
export const HandCheck: React.FC<{ progress: number; size: number; color: string; width?: number }> = ({
  progress,
  size,
  color,
  width = 14,
}) => {
  const len = 150;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
      <path
        d="M14,54 C22,60 30,68 38,78 C52,56 68,36 90,16"
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - progress)}
      />
    </svg>
  );
};

// 글자 단위로 살짝 비틀려 들어오는 텍스트 (각 글자 회전·지연이 조금씩 달라 사람 손맛)
export const Kinetic: React.FC<{
  text: string;
  start: number;
  size: number;
  color: string;
  accent?: string;
  weight?: number;
  stagger?: number;
}> = ({ text, start, size, color, accent, weight = 800, stagger = 1.6 }) => {
  const frame = useCurrentFrame();
  let idx = 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: size * 0.05 }}>
      {text.split("\n").map((line, li) => (
        <div key={li} style={{ display: "flex", flexWrap: "wrap" }}>
          {line.split(/(\*[^*]+\*)/).filter(Boolean).flatMap((seg, si) => {
            const hi = seg.startsWith("*") && seg.endsWith("*");
            const chars = Array.from(hi ? seg.slice(1, -1) : seg);
            return chars.map((ch, ci) => {
              const i = idx++;
              const jitter = random(`d${text}${i}`) * 3;
              const p = interpolate(frame - start - i * stagger - jitter, [0, 9], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.2, 1.4, 0.4, 1),
              });
              const rot = (random(`r${text}${i}`) - 0.5) * 18;
              return (
                <span
                  key={`${si}-${ci}`}
                  style={{
                    display: "inline-block",
                    whiteSpace: "pre",
                    fontSize: size,
                    fontWeight: weight,
                    letterSpacing: "-0.045em",
                    lineHeight: 1.18,
                    color: hi && accent ? accent : color,
                    opacity: Math.min(1, p * 1.6),
                    transform: `translateY(${(1 - p) * size * 0.6}px) rotate(${(1 - p) * rot}deg) scale(${0.7 + 0.3 * p})`,
                  }}
                >
                  {ch}
                </span>
              );
            });
          })}
        </div>
      ))}
    </div>
  );
};
