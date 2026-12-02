import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
import { fontsLoaded } from "./fonts";
import { textReelSchema, type TextReelProps } from "./reel/schema";
import { CTA_SECONDS, TextReel, TRANSITION_FRAMES } from "./reel/TextReel";
import sample from "../props/sample.json";
import { DaishinReel, DAISHIN_DURATION } from "./daishin/DaishinReel";
import { TrustReel, TRUST_DURATION, serifLoaded } from "./trust/TrustReel";
import { PulseReel, PULSE_DURATION } from "./pulse/PulseReel";
import { FinalReel, FINAL_DURATION } from "./final/FinalReel";
import { FxReel, FX_DURATION } from "./blue/FxReel";
import { CpiReel, CPI_DURATION } from "./blue/CpiReel";
import { BuffettStill } from "./blue/BuffettStill";
import { BuffettReel, BUFFETT_DURATION } from "./blue/BuffettReel";
import { StalkStills, STALK_COUNT } from "./blue/StalkStills";
import { StalkReel, STALK_DURATION } from "./blue/StalkReel";
import { SuneungReel, SN_DURATION } from "./blue/SuneungReel";
import { LeverageReel, LV_DURATION } from "./blue/LeverageReel";
import { CastSheet } from "./blue/CastSheet";
import { SpaceXReel, SX_DURATION } from "./blue/SpaceXReel";
import { JackReel, JACK_DURATION } from "./blue/JackReel";
import { VillageReel, VILLAGE_DURATION } from "./blue/VillageReel";
import { LongForm, LONG_DURATION } from "./long/LongForm";
import { FluSample } from "./flu/FluSample";
import { FluDoom, FD_DURATION, FD_FPS } from "./flu/FluDoom";
import { OilReel, OIL_TOTAL } from "./flu/OilReel";
import { ExportReel, EXPORT_TOTAL } from "./flu/ExportReel";
import { Village3, V3_TOTAL } from "./village3/Village3";
import { FluArms, FluArmsAnim, FluPose, FluSprite, FluTurn } from "./flu/FluTurn";
import { FableReel, FB_DURATION } from "./blue/FableReel";
import { BangulChallenge, BG_DURATION, BG_FPS } from "./bangul/BangulChallenge";
import { Ep01, EP01_DURATION } from "./ep01/Ep01";
import { Ep02, EP02_DURATION } from "./ep01/Ep02";
import { Ep03, EP03_DURATION } from "./ep01/Ep03";
import { Ep04, EP04_DURATION } from "./ep01/Ep04";

const FPS = 30;

// 장면 수에 따라 길이 자동 계산 (전환 구간만큼 겹침)
const calculateMetadata: CalculateMetadataFunction<TextReelProps> = async ({ props }) => {
  await fontsLoaded;
  const n = props.scenes.length;
  return {
    durationInFrames: n * Math.round(props.sceneSeconds * FPS) + CTA_SECONDS * FPS - n * (props.transitionFrames ?? TRANSITION_FRAMES),
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
    <Composition
      id="TextReel"
      component={TextReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={300}
      schema={textReelSchema}
      defaultProps={sample as TextReelProps}
      calculateMetadata={calculateMetadata}
    />
    <Composition
      id="DaishinVoting"
      component={DaishinReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={DAISHIN_DURATION}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="DaishinTrust"
      component={TrustReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={TRUST_DURATION}
      calculateMetadata={async () => {
        await Promise.all([fontsLoaded, serifLoaded]);
        return {};
      }}
    />
    <Composition
      id="DaishinPulse"
      component={PulseReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={PULSE_DURATION}
      calculateMetadata={async () => {
        await Promise.all([fontsLoaded, serifLoaded]);
        return {};
      }}
    />
    <Composition
      id="DaishinFinal"
      component={FinalReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={FINAL_DURATION}
      calculateMetadata={async () => {
        await Promise.all([fontsLoaded, serifLoaded]);
        return {};
      }}
    />
    <Composition
      id="BlueBuffett"
      component={BuffettReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={BUFFETT_DURATION}
      defaultProps={{ bgm: "trust/bgm_buffett.mp3" } as { bgm?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueStalk"
      component={StalkReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={STALK_DURATION}
      defaultProps={{ bgm: "trust/bgm_stalk.mp3" } as { bgm?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueStalkStills"
      component={StalkStills}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={STALK_COUNT}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueBuffettStill"
      component={BuffettStill}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={1}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueCpi"
      component={CpiReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={CPI_DURATION}
      defaultProps={{ bgm: "trust/bgm_cpi.mp3" } as { bgm?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueFx"
      component={FxReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={FX_DURATION}
      defaultProps={{ bgm: "trust/bgm_pulse.mp3" } as { vo?: string; bgm?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueSuneung"
      component={SuneungReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={SN_DURATION}
      defaultProps={{ vo: "vo/suneung_vo.wav", bgm: "trust/bgm_suneung.mp3", bgmLp: "trust/bgm_suneung_lp.mp3" } as { vo?: string; bgm?: string; bgmLp?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueLeverage"
      component={LeverageReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={LV_DURATION}
      defaultProps={{ vo: "vo/leverage_vo.wav", bgm: "trust/bgm_leverage.mp3" } as { vo?: string; bgm?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="PluCast"
      component={CastSheet}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={90}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="Ep04"
      component={Ep04}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={EP04_DURATION}
    />
    <Composition
      id="Ep03"
      component={Ep03}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={EP03_DURATION}
    />
    <Composition
      id="Ep02"
      component={Ep02}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={EP02_DURATION}
    />
    <Composition
      id="Ep01"
      component={Ep01}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={EP01_DURATION}
    />
    <Composition
      id="BlueFable"
      component={FableReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={FB_DURATION}
      defaultProps={{ vo: "vo/fable_vo.wav", bgm: "trust/bgm_fable.mp3" } as { vo?: string; bgm?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BangulChallenge"
      component={BangulChallenge}
      fps={BG_FPS}
      width={1080}
      height={1920}
      durationInFrames={BG_DURATION}
      defaultProps={{ bgm: "trust/bgm_pulse.mp3", model: "bangul/bangul_round.glb" } as { bgm?: string; model?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueSpaceX"
      component={SpaceXReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={SX_DURATION}
      defaultProps={{ vo: "vo/spacex_vo.wav", bgm: "trust/bgm_spacex.mp3" } as { vo?: string; bgm?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueJack"
      component={JackReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={JACK_DURATION}
      defaultProps={{ vo: "vo/jack_vo.wav", bgm: "trust/bgm_jack.mp3" } as { vo?: string; bgm?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="BlueVillage"
      component={VillageReel}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={VILLAGE_DURATION}
      defaultProps={{ vo: "vo/village_vo.wav", bgm: "trust/bgm_village.mp3" } as { vo?: string; bgm?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition
      id="LongAI"
      component={LongForm}
      fps={FPS}
      width={1920}
      height={1080}
      durationInFrames={LONG_DURATION}
      defaultProps={{} as { vo?: string }}
      calculateMetadata={async () => {
        await fontsLoaded;
        return {};
      }}
    />
    <Composition id="FluDoom" component={FluDoom} fps={FD_FPS} width={1080} height={1920} durationInFrames={FD_DURATION} />
    <Composition id="FluSampleA" component={FluSample} fps={FPS} width={1080} height={1920} durationInFrames={120} defaultProps={{ look: "A" as const }} />
    <Composition id="FluSampleC" component={FluSample} fps={FPS} width={1080} height={1920} durationInFrames={120} defaultProps={{ look: "C" as const }} />
    <Composition id="FluOil" component={OilReel} fps={FPS} width={1080} height={1920} durationInFrames={OIL_TOTAL} defaultProps={{}} />
    <Composition id="FluTurn" component={FluTurn} fps={FPS} width={1080} height={1920} durationInFrames={180} defaultProps={{}} />
    <Composition id="FluSprite" component={FluSprite} fps={FPS} width={800} height={800} durationInFrames={120} defaultProps={{}} />
    <Composition id="FluArms" component={FluArms} fps={FPS} width={1080} height={1920} durationInFrames={315} defaultProps={{}} />
    <Composition id="FluArmsAnim" component={FluArmsAnim} fps={FPS} width={1080} height={1920} durationInFrames={280} defaultProps={{}} />
    <Composition id="FluPose" component={FluPose} fps={FPS} width={800} height={800} durationInFrames={60} defaultProps={{}} />
    <Composition id="Village3" component={Village3} fps={FPS} width={1080} height={1920} durationInFrames={V3_TOTAL} defaultProps={{}} />
    <Composition id="FluExport" component={ExportReel} fps={FPS} width={1080} height={1920} durationInFrames={EXPORT_TOTAL} defaultProps={{}} />
    </>
  );
};
