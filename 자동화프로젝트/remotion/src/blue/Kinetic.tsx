import React from "react";
import { interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { P, bob, clamp, easeOut, ramp } from "./theme";

// 줄 종류: l = 가볍게(기울인 Medium), h = 굵게(Black). *단어* 는 캐릭터 파랑 강조.
export type KLine = { t: string; k: "l" | "h"; indent?: number };
export type Beat = { id: string; dur: number; lines: KLine[]; speak?: number }; // speak: 말하는 구간 비율(녹음 기준)

const MAX_W = 900;
const L_SIZE = 62;
const H_MAX = 112;

// 한글 Black 글자 폭 ≈ 0.95em, 공백 ≈ 0.28em (자간 -0.04em 반영)
const estWidth = (t: string, size: number) =>
  [...t.replace(/\*/g, "")].reduce((w, ch) => w + (ch === " " ? 0.28 : /[0-9.,'?!·%]/.test(ch) ? 0.58 : /[A-Za-z$₩]/.test(ch) ? 0.62 : 0.93), 0) * size;

const tokenize = (t: string) => {
  // 단어 단위로 나누되 *강조* 구간 표시 유지
  const out: { w: string; acc: boolean }[] = [];
  let acc = false;
  for (const raw of t.split(" ")) {
    let w = raw;
    const startAcc = w.startsWith("*");
    if (startAcc) acc = true;
    const endAcc = w.endsWith("*") && (w.length > 1 || !startAcc);
    w = w.replace(/\*/g, "");
    out.push({ w, acc });
    if (endAcc) acc = false;
  }
  return out;
};

export const Kinetic: React.FC<{ beat: Beat; start: number; top?: number; left?: number; speak?: number; halo?: boolean }> = ({
  beat,
  start,
  top = 230,
  left = 76,
  speak = 0.72,
  halo = false,
}) => {
  const f = useCurrentFrame();
  const t = f - start;
  if (t < -2 || t > beat.dur + 2) return null;

  const words = beat.lines.flatMap((ln, li) => tokenize(ln.t).map((w) => ({ ...w, li })));
  const n = words.length;
  const span = beat.dur * speak; // 말하는 구간 동안 단어를 차례로
  const exitT = beat.dur - 7;
  const out = ramp(t, exitT, 7);

  let wi = 0;
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width: MAX_W,
        fontFamily: FONT_FAMILY,
        transform: `translateY(${bob(f, 3, 3, 110) - out * 26}px)`,
        opacity: 1 - out,
      }}
    >
      {beat.lines.map((ln, li) => {
        const heavy = ln.k === "h";
        const size = heavy ? Math.min(H_MAX, MAX_W / (estWidth(ln.t, 1) * 1.02)) : L_SIZE;
        const toks = tokenize(ln.t);
        return (
          <div
            key={li}
            style={{
              whiteSpace: "nowrap",
              marginLeft: ln.indent ?? 0,
              fontSize: size,
              lineHeight: heavy ? 1.08 : 1.25,
              fontWeight: heavy ? 900 : 500,
              letterSpacing: heavy ? "-0.045em" : "-0.02em",
              textShadow: halo ? `0 0 22px ${P.paperHi}, 0 0 10px ${P.paperHi}, 0 0 3px ${P.paperHi}` : undefined,
              marginTop: li === 0 ? 0 : heavy ? 4 : 10,
            }}
          >
            {toks.map((tk, j) => {
              const idx = wi++;
              const at = (idx / Math.max(1, n)) * span;
              const a = ramp(t, at, 8, easeOut);
              const dark = ramp(t, at + 3, 14);
              const base = tk.acc ? P.b600 : P.ink;
              const color = interpolateColors(dark, [0, 1], [P.inkSoft, base]);
              const y = interpolate(a, [0, 1], [heavy ? 34 : 22, 0]);
              const blur = (1 - a) * 6;
              return (
                <span
                  key={j}
                  style={{
                    display: "inline-block",
                    marginRight: j < toks.length - 1 ? "0.26em" : 0,
                    color,
                    opacity: clamp(a * 1.4),
                    transform: `translateY(${y}px) ${heavy ? "" : "skewX(-9deg)"}`,
                    filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
                  }}
                >
                  {tk.w}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
