import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AnimatedWords } from "./AnimatedWords";

export const CtaCard: React.FC<{
  headline: string;
  sub?: string;
  brand: string;
  accent: string;
  background: string;
  foreground: string;
}> = ({ headline, sub, brand, accent, background, foreground }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 20, fps, config: { damping: 10, stiffness: 120 } });
  const pulse = 1 + Math.sin(frame / 6) * 0.03 * Math.min(1, Math.max(0, (frame - 35) / 10));

  return (
    <AbsoluteFill style={{ padding: "0 90px", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
      <div style={{ fontSize: 44, fontWeight: 700, color: accent, marginBottom: 40, letterSpacing: "0.1em" }}>{brand}</div>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <AnimatedWords text={headline} fontSize={110} weight={900} color={foreground} accent={accent} delay={2} />
      </div>
      {sub ? (
        <div
          style={{
            marginTop: 70,
            padding: "30px 64px",
            borderRadius: 999,
            background: accent,
            color: background,
            fontSize: 52,
            fontWeight: 900,
            transform: `scale(${interpolate(pop, [0, 1], [0.6, 1]) * pulse})`,
            opacity: pop,
          }}
        >
          {sub}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
