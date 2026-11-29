import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AnimatedWords } from "./AnimatedWords";
import type { Scene } from "./schema";

export const SceneCard: React.FC<{
  scene: Scene;
  index: number;
  total: number;
  accent: string;
  foreground: string;
}> = ({ scene, index, total, accent, foreground }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bar = spring({ frame, fps, config: { damping: 20 } });
  const subIn = spring({ frame: frame - 18, fps, config: { damping: 18 } });

  return (
    <AbsoluteFill style={{ padding: "0 90px", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 36 }}>
        <div style={{ width: 120 * bar, height: 10, background: accent, borderRadius: 5 }} />
        <span style={{ fontSize: 40, fontWeight: 700, color: accent, opacity: bar, letterSpacing: "0.08em" }}>
          {scene.kicker ?? `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`}
        </span>
      </div>
      <AnimatedWords text={scene.headline} fontSize={104} weight={900} color={foreground} accent={accent} delay={4} />
      {scene.sub ? (
        <div
          style={{
            marginTop: 44,
            fontSize: 48,
            fontWeight: 500,
            lineHeight: 1.4,
            color: foreground,
            opacity: interpolate(subIn, [0, 1], [0, 0.8]),
            transform: `translateY(${interpolate(subIn, [0, 1], [30, 0])}px)`,
            whiteSpace: "pre-line",
          }}
        >
          {scene.sub}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
