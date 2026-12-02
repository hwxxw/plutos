import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// 단어 단위로 아래에서 튀어오르는 텍스트. *단어* 로 감싸면 강조색 적용
export const AnimatedWords: React.FC<{
  text: string;
  fontSize: number;
  weight: number;
  color: string;
  accent: string;
  delay?: number;
  stagger?: number;
}> = ({ text, fontSize, weight, color, accent, delay = 0, stagger = 3 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let index = 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: fontSize * 0.08 }}>
      {text.split("\n").map((line, li) => (
        <div key={li} style={{ display: "flex", flexWrap: "wrap", columnGap: fontSize * 0.28 }}>
          {line.split(" ").filter(Boolean).map((raw, wi) => {
            const i = index++;
            // *강조* 는 단어 일부에도 적용 가능 (예: "*무료*로")
            const parts = raw.split(/(\*[^*]+\*)/).filter(Boolean);
            const progress = spring({
              frame: frame - delay - i * stagger,
              fps,
              config: { damping: 14, stiffness: 160, mass: 0.6 },
            });
            return (
              <span key={wi} style={{ display: "inline-block", overflow: "hidden", lineHeight: 1.18 }}>
                <span
                  style={{
                    display: "inline-block",
                    fontSize,
                    fontWeight: weight,
                    color,
                    letterSpacing: "-0.03em",
                    transform: `translateY(${interpolate(progress, [0, 1], [110, 0])}%)`,
                    opacity: interpolate(progress, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
                  }}
                >
                  {parts.map((part, pi) =>
                    part.startsWith("*") && part.endsWith("*") ? (
                      <span key={pi} style={{ color: accent }}>
                        {part.slice(1, -1)}
                      </span>
                    ) : (
                      <React.Fragment key={pi}>{part}</React.Fragment>
                    ),
                  )}
                </span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};
