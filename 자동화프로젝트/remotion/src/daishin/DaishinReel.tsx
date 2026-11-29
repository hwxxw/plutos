import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile } from "remotion";
import { DATA, MUSIC_START } from "./brand";
import { Grain, StripeWipe } from "./fx";
import { Criteria, DOT_HITS_END, DOT_HITS_START, Dots, Intro, Outro, Proxy, Question, Record } from "./scenes";
import { FONT_FAMILY } from "../fonts";

// 장면 타임라인 (30fps, 900프레임 = 30초). 음악 120BPM: 1박 = 15프레임, 시작 54프레임
export const SCENES = [
  { from: 0, dur: 54, C: Intro },
  { from: 54, dur: 120, C: Question },
  { from: 174, dur: 90, C: Proxy },
  { from: 264, dur: 120, C: Record },
  { from: 384, dur: 240, C: Dots },
  { from: 624, dur: 120, C: Criteria },
  { from: 744, dur: 156, C: Outro },
];
export const DAISHIN_DURATION = 900;

const Sfx: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 1 }) => (
  <Sequence from={at} durationInFrames={60} layout="none">
    <Audio src={staticFile(src)} volume={volume} />
  </Sequence>
);

export const DaishinReel: React.FC = () => {
  const hits = Array.from({ length: DATA.against }, (_, i) =>
    384 + DOT_HITS_START + Math.round((i / (DATA.against - 1)) ** 1.25 * (DOT_HITS_END - DOT_HITS_START)),
  );
  const wipes = SCENES.slice(1).map((s) => s.from);
  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, wordBreak: "keep-all", background: "#fff" }}>
      {SCENES.map(({ from, dur, C: Scene }, i) => (
        <Sequence key={i} from={from} durationInFrames={dur} name={`S${i}`}>
          <Scene />
        </Sequence>
      ))}
      {wipes.map((w, i) => (
        <StripeWipe key={w} at={w} reverse={i % 2 === 1} />
      ))}
      <Grain opacity={0.06} />

      {/* 사운드 */}
      <Sfx at={6} src="daishin/snap.wav" volume={1} />
      <Sequence from={MUSIC_START} layout="none">
        <Audio
          src={staticFile("daishin/bgm.wav")}
          volume={(f) => interpolate(f, [0, 6, 830, 846], [0, 0.55, 0.55, 0.0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      </Sequence>
      {wipes.map((w) => (
        <Sfx key={`w${w}`} at={w - 8} src="sfx/whoosh.wav" volume={0.5} />
      ))}
      <Sfx at={54 + 18} src="sfx/pop.wav" volume={0.7} />
      <Sfx at={54 + 70} src="sfx/swipe.wav" volume={0.5} />
      <Sfx at={264 + 30} src="daishin/stamp.wav" volume={0.9} />
      <Sfx at={384 + 4} src="sfx/sparkle.wav" volume={0.5} />
      {hits.slice(0, -1).map((h) => (
        <Sfx key={`h${h}`} at={h} src="sfx/tick.wav" volume={0.8} />
      ))}
      <Sfx at={hits[hits.length - 1]} src="daishin/stamp.wav" volume={0.9} />
      <Sfx at={624 + 22} src="sfx/pop.wav" volume={0.6} />
      <Sfx at={624 + 40} src="sfx/pop.wav" volume={0.6} />
      <Sfx at={744 + 60} src="daishin/snap.wav" volume={0.9} />
      <Sfx at={744 + 62} src="sfx/ding.wav" volume={0.5} />
    </AbsoluteFill>
  );
};
