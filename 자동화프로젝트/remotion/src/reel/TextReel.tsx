import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { fade } from "@remotion/transitions/fade";
import { glTransition, type TransitionName } from "@gl-transitions/remotion";
import type { TransitionPresentation } from "@remotion/transitions";
import { FONT_FAMILY } from "../fonts";
import { CtaCard } from "./CtaCard";
import { SceneCard } from "./SceneCard";
import type { TextReelProps } from "./schema";

export const TRANSITION_FRAMES = 12;
export const CTA_SECONDS = 3;

const Backdrop: React.FC<{ background: string; accent: string }> = ({ background, accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = frame / durationInFrames;
  return (
    <AbsoluteFill style={{ background }}>
      <div
        style={{
          position: "absolute",
          width: 1400,
          height: 1400,
          borderRadius: "50%",
          left: interpolate(t, [0, 1], [-700, 200]),
          top: interpolate(t, [0, 1], [-500, 900]),
          background: `radial-gradient(circle, ${accent}55 0%, transparent 62%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const ProgressBar: React.FC<{ accent: string }> = ({ accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <div style={{ position: "absolute", top: 0, left: 0, height: 12, width: `${(frame / durationInFrames) * 100}%`, background: accent }} />
  );
};

export const TextReel: React.FC<TextReelProps> = (props) => {
  const { fps } = useVideoConfig();
  const sceneFrames = Math.round(props.sceneSeconds * fps);
  const tf = props.transitionFrames ?? TRANSITION_FRAMES;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const transitions: TransitionPresentation<any>[] = props.glTransitions?.length
    ? props.glTransitions.map((name) => glTransition({ name: name as TransitionName }))
    : [slide({ direction: "from-bottom" }), fade(), slide({ direction: "from-right" })];
  const sceneStarts = props.scenes.map((_, i) => i * (sceneFrames - tf));
  const ctaStart = props.scenes.length * (sceneFrames - tf);

  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, wordBreak: "keep-all" }}>
      <Backdrop background={props.background} accent={props.accent} />
      <TransitionSeries>
        {props.scenes.flatMap((scene, i) => [
          <TransitionSeries.Sequence key={`s${i}`} name={`Scene ${i + 1}`} durationInFrames={sceneFrames}>
            <SceneCard scene={scene} index={i} total={props.scenes.length} accent={props.accent} foreground={props.foreground} />
          </TransitionSeries.Sequence>,
          <TransitionSeries.Transition
            key={`t${i}`}
            presentation={transitions[i % transitions.length]}
            timing={springTiming({ config: { damping: 200 }, durationInFrames: tf })}
          />,
        ])}
        <TransitionSeries.Sequence name="CTA" durationInFrames={CTA_SECONDS * fps}>
          <CtaCard {...props.cta} brand={props.brand} accent={props.accent} background={props.background} foreground={props.foreground} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <ProgressBar accent={props.accent} />
      {props.music ? <Audio src={staticFile(props.music)} volume={0.6} /> : null}
      {props.sfx ? (
        <>
          {sceneStarts.slice(1).map((f) => (
            <Sequence key={f} from={f - Math.round(tf / 2)} durationInFrames={fps * 2} layout="none">
              <Audio src={staticFile("sfx/whoosh.wav")} volume={0.7} />
            </Sequence>
          ))}
          <Sequence from={ctaStart - Math.round(tf / 2)} durationInFrames={fps * 2} layout="none">
            <Audio src={staticFile("sfx/whoosh.wav")} volume={0.7} />
          </Sequence>
          <Sequence from={ctaStart + 20} durationInFrames={fps * 2} layout="none">
            <Audio src={staticFile("sfx/pop.wav")} volume={0.9} />
          </Sequence>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
