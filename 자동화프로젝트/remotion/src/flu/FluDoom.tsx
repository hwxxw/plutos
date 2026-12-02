import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { noise2D } from "@remotion/noise";
import meta from "./fludoom_meta.json";

// ─────────────────────────────────────────────────────────────
// 3D 플루 '허스허스허스' 챌린지 — 한강공원에서 춤추다가 뒤에서 세계가 멸망해도 계속 춘다.
// 춤: Higgsfield Kling 3.0 모션 컨트롤(초록 배경) → 키잉한 PNG 시퀀스(public/fludoom/flu).
// 배경: 한강공원 이미지에서 플루를 지운 판(ground/calm_full) + 코드로 그린 멸망 효과.
// 좌표계: 원본 이미지 768×1376 을 1080 폭으로 키워 쓴다.
// ─────────────────────────────────────────────────────────────
export const FD_FPS = 30;
export const FD_LOOP: number = meta.loop; // 춤 한 바퀴(프레임)
export const FD_DURATION = FD_LOOP * 3;
const DOOM = FD_LOOP; // 두 번째 바퀴 시작 = 운석 충돌
const S = 1080 / 768;
const OY = -8;
const WW = 768;
const WH = 1376;
const A = (p: string) => staticFile(`fludoom/${p}`);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ramp = (f: number, at: number, d: number, ease = Easing.out(Easing.cubic)) =>
  interpolate(f, [at, at + d], [0, 1], { ...cl, easing: ease });
const decay = (f: number, at: number, len: number) => (f < at ? 0 : Math.exp(-(f - at) / len));

// 운석: [출발 프레임, 길이, x0, y0, x1(충돌 x), 굵기]
const HORIZON = 572;
const METEORS: [number, number, number, number, number, number][] = [
  [104, 12, 820, -60, 520, 5],
  [118, 14, -40, 40, 150, 4],
  [131, 10, 700, -80, 610, 6],
  [146, 13, 300, -90, 60, 4],
  [163, 11, 860, 60, 450, 5],
  [181, 12, 120, -70, 250, 6],
  [196, 10, 760, -40, 700, 4],
  [208, 12, 500, -100, 380, 7],
  [224, 11, -60, 120, 90, 5],
  [238, 12, 820, -20, 560, 6],
];
const BIG = { at: DOOM, x: 300, from: [900, -220] as const, len: 16 };
const TOWER_FALL = 150;
const END_FLASH = FD_DURATION - 9;

const shakeAmp = (f: number) => {
  let a = 26 * decay(f, DOOM, 14);
  for (const [at, d, , , , w] of METEORS) a += w * 1.1 * decay(f, at + d, 6);
  if (f > TOWER_FALL) a += 3.5 * clamp((f - TOWER_FALL) / 20) * (1 - clamp((f - TOWER_FALL - 70) / 20));
  a += 18 * decay(f, END_FLASH, 6);
  if (f > DOOM) a += 1.6;
  return a;
};

const Meteor: React.FC<{ at: number; dur: number; x0: number; y0: number; x1: number; y1: number; w: number }> = ({ at, dur, x0, y0, x1, y1, w }) => {
  const f = useCurrentFrame();
  const t = (f - at) / dur;
  if (t < 0 || t > 1) return null;
  const e = Easing.in(Easing.quad)(t);
  const x = lerp(x0, x1, e);
  const y = lerp(y0, y1, e);
  const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  const len = w * 26 * (0.5 + t);
  return (
    <div
      style={{
        position: "absolute", left: x - len, top: y - w / 2, width: len, height: w, borderRadius: w,
        transformOrigin: "100% 50%", transform: `rotate(${ang}deg)`,
        background: "linear-gradient(90deg, rgba(255,90,20,0) 0%, rgba(255,120,30,0.55) 55%, #ffe7a8 92%, #ffffff 100%)",
        boxShadow: `0 0 ${w * 3}px ${w}px rgba(255,140,40,0.75)`,
      }}
    />
  );
};

// 지평선 너머 충돌 섬광 + 남는 불빛 (지면 레이어 뒤에 그려서 빌딩 실루엣이 가린다)
const Impact: React.FC<{ at: number; x: number; size: number; seed: number }> = ({ at, x, size, seed }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const g = f - at;
  const bloom = ramp(g, 0, 6) * Math.exp(-g / 10);
  const fl = 0.75 + 0.25 * noise2D(`fire${seed}`, g * 0.25, 0);
  const fire = ramp(g, 2, 14) * fl;
  const r = size * (0.6 + 0.6 * ramp(g, 0, 10));
  return (
    <>
      <div style={{ position: "absolute", left: x - r * 2, top: HORIZON - r * 2, width: r * 4, height: r * 4, borderRadius: "50%", opacity: bloom,
        background: "radial-gradient(circle, rgba(255,255,235,1) 0%, rgba(255,200,90,0.8) 22%, rgba(255,90,20,0.35) 45%, rgba(255,60,10,0) 70%)" }} />
      <div style={{ position: "absolute", left: x - size * 1.3, top: HORIZON - size * 1.5, width: size * 2.6, height: size * 2, borderRadius: "50%", opacity: fire,
        background: "radial-gradient(ellipse at 50% 80%, rgba(255,170,60,0.95) 0%, rgba(255,80,20,0.6) 35%, rgba(120,20,10,0) 70%)" }} />
    </>
  );
};

// 큰 충돌: 솟아오르는 불기둥과 연기 (흐리게 겹친 덩어리들)
const Plume: React.FC<{ at: number; x: number }> = ({ at, x }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const g = f - at;
  const rise = Easing.out(Easing.cubic)(clamp(g / 80));
  const puffs = [];
  for (let i = 0; i < 48; i++) {
    const cap = i >= 18;
    const u = random(`pu${i}`), v = random(`pv${i}`);
    const topY = HORIZON - 60 - 330 * rise;
    const ang = u * Math.PI * 2;
    const px = cap ? x + Math.cos(ang) * (60 + 110 * v) * rise : x + (u - 0.5) * (50 + 40 * (i / 18));
    const py = cap ? topY + Math.sin(ang) * (30 + 45 * v) * rise : lerp(HORIZON + 10, topY + 40, i / 18);
    const r = (cap ? 55 + 45 * v : 38 + 26 * v) * (0.45 + 0.75 * rise);
    const heat = Math.exp(-g / (cap ? 30 + 30 * v : 45 + 30 * v));
    const drift = noise2D(`pd${i}`, g * 0.02, 0) * 14;
    const a = ramp(g, i * 0.35, 10);
    puffs.push(
      <div key={i} style={{ position: "absolute", left: px - r + drift, top: py - r, width: r * 2, height: r * 2, borderRadius: "50%", opacity: a,
        background: `radial-gradient(circle at 45% 60%, rgba(255,${Math.round(110 + 130 * heat)},${Math.round(30 + 110 * heat)},${0.45 + 0.5 * heat}) 0%, rgba(${Math.round(70 + 160 * heat)},${Math.round(22 + 50 * heat)},14,0.8) 42%, rgba(20,8,8,0) 72%)` }} />,
    );
  }
  return <div style={{ position: "absolute", inset: 0, filter: "blur(9px)" }}>{puffs}</div>;
};

const Embers: React.FC = () => {
  const f = useCurrentFrame();
  if (f < DOOM) return null;
  const g = f - DOOM;
  const out = [];
  for (let i = 0; i < 80; i++) {
    const life = 50 + 60 * random(`el${i}`);
    const born = random(`eb${i}`) * 180;
    const t = (g - born) / life;
    if (t < 0 || t > 1) continue;
    const x = random(`ex${i}`) * WW + 60 * noise2D(`es${i}`, g * 0.03, 0);
    const y = WH * (0.55 + 0.5 * random(`ey${i}`)) - t * 700 * (0.6 + random(`ev${i}`));
    const s = 2 + 4 * random(`ez${i}`);
    out.push(<div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%",
      background: "#ffd27a", opacity: Math.sin(t * Math.PI) * 0.95, boxShadow: `0 0 ${s * 3}px ${s}px rgba(255,110,30,0.7)` }} />);
  }
  for (let i = 0; i < 40; i++) {
    const t = ((g * (0.6 + random(`av${i}`) * 0.6)) / 150 + random(`ab${i}`)) % 1;
    const x = random(`ax${i}`) * WW + 40 * Math.sin(g * 0.05 + i);
    const y = t * WH;
    const s = 3 + 4 * random(`as${i}`);
    out.push(<div key={`a${i}`} style={{ position: "absolute", left: x, top: y, width: s, height: s * 0.6, borderRadius: 2,
      background: "#6b6060", opacity: 0.55 * clamp(g / 30), transform: `rotate(${g * 4 + i * 40}deg)` }} />);
  }
  return <>{out}</>;
};

const SkylineFires: React.FC = () => {
  const f = useCurrentFrame();
  const spots: [number, number, number][] = [[40, 120, 90], [165, 150, 70], [255, 98, 110], [395, 130, 60], [470, 108, 85], [600, 140, 95], [735, 125, 80]];
  return (
    <>
      {spots.map(([x, at, s], i) => {
        if (f < at) return null;
        const fl = 0.7 + 0.3 * noise2D(`sf${i}`, f * 0.3, 0);
        const a = ramp(f, at, 18) * fl;
        return <div key={i} style={{ position: "absolute", left: x - s, top: HORIZON - s * 1.4, width: s * 2, height: s * 1.7, borderRadius: "50%", opacity: a,
          background: "radial-gradient(ellipse at 50% 85%, rgba(255,190,80,0.9) 0%, rgba(255,90,20,0.55) 40%, rgba(150,20,10,0) 72%)" }} />;
      })}
    </>
  );
};

const Tower: React.FC<{ doom: number }> = ({ doom }) => {
  const f = useCurrentFrame();
  const t = clamp((f - TOWER_FALL) / 55);
  const e = Easing.in(Easing.cubic)(t);
  const dust = ramp(f, TOWER_FALL + 10, 40);
  const tw = <Img src={A("tower.png")} style={{ position: "absolute", left: 0, top: 0, width: 64, height: 176 }} />;
  return (
    <>
      <div style={{ position: "absolute", left: 560, top: 0, width: 260, height: 553, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 93, top: 377, width: 64, height: 176, transformOrigin: "50% 100%",
          transform: `translateY(${190 * e}px) rotate(${-13 * e}deg)` }}>
          {tw}
          <Img src={A("tower_doom.png")} style={{ position: "absolute", left: 0, top: 0, width: 64, height: 176, opacity: doom }} />
        </div>
      </div>
      {f > TOWER_FALL + 6 && (
        <div style={{ position: "absolute", left: 685 - 140 * (0.5 + dust), top: 553 - 90 * (0.4 + dust), width: 280 * (0.5 + dust), height: 150 * (0.4 + dust),
          borderRadius: "50%", opacity: 0.85 * (1 - 0.4 * dust), filter: "blur(6px)",
          background: "radial-gradient(ellipse at 50% 70%, rgba(120,90,80,0.95) 0%, rgba(70,40,35,0.7) 45%, rgba(40,20,20,0) 72%)" }} />
      )}
    </>
  );
};

const pad = (n: number) => String(n).padStart(4, "0");

export const FluDoom: React.FC = () => {
  const f = useCurrentFrame();
  const doom = ramp(f, DOOM, 6);
  const df = f % FD_LOOP;
  const idx = Math.min(meta.n - 1, Math.floor((df * meta.n) / FD_LOOP));
  const sh = meta.shadow[idx];
  // Kling 이 따라 한 카메라 줌(처음 1초 당겼다 빠짐)에 배경도 맞춘다: 발밑 지점을 기준으로 확대
  const z = meta.z[idx];
  const cam = `translate(${meta.ax[idx] - z * meta.ref[0]}px, ${meta.ay[idx] - z * meta.ref[1]}px) scale(${z})`;
  const amp = shakeAmp(f);
  const sx = amp * noise2D("sx", f * 0.7, 0);
  const sy = amp * noise2D("sy", 0, f * 0.7);
  const over = 1 + (amp * 2.4) / 1000;
  const flash = Math.max(ramp(f, DOOM - 2, 2) * Math.exp(-Math.max(0, f - DOOM) / 4.5), ramp(f, END_FLASH, 6, Easing.in(Easing.quad)));
  const bigT = clamp((f - (BIG.at - BIG.len)) / BIG.len);
  const glowPre = f < BIG.at ? Easing.in(Easing.quad)(bigT) : 0;
  const skyDrift = (f * 0.25) % WW;

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
     <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${over})` }}>
      <AbsoluteFill style={{ transformOrigin: "0 0", transform: cam }}>
      <div style={{ position: "absolute", left: 0, top: OY, width: WW, height: WH, transformOrigin: "0 0", transform: `scale(${S})` }}>
        {/* 평화로운 한강 */}
        <Img src={A("calm_full.png")} style={{ position: "absolute", left: 0, top: 0, width: WW, height: WH }} />
        {/* 멸망 하늘 */}
        <div style={{ position: "absolute", left: 0, top: 0, width: WW, height: 680, opacity: doom, overflow: "hidden" }}>
          <Img src={A("doom_sky.png")} style={{ position: "absolute", left: 0, top: 0, width: WW, height: 680, transform: `scale(${1.05 + 0.0004 * f})` }} />
          <Img src={A("doom_smoke.png")} style={{ position: "absolute", left: -skyDrift, top: 0, width: WW * 2, height: 680, opacity: 0.8 }} />
        </div>
        {/* 지평선 너머: 큰 충돌 + 운석 충돌 + 불빛 */}
        <Impact at={BIG.at} x={BIG.x} size={260} seed={0} />
        <Plume at={BIG.at + 2} x={BIG.x} />
        <SkylineFires />
        {METEORS.map(([at, d, x0, y0, x1], i) => <Impact key={i} at={at + d} x={x1} size={70 + 10 * (i % 3)} seed={i + 1} />)}
        {METEORS.map(([at, d, x0, y0, x1, w], i) => <Meteor key={`m${i}`} at={at} dur={d} x0={x0} y0={y0} x1={x1} y1={HORIZON} w={w} />)}
        <Meteor at={BIG.at - BIG.len} dur={BIG.len} x0={BIG.from[0]} y0={BIG.from[1]} x1={BIG.x} y1={HORIZON} w={16} />
        {/* 땅(하늘·빌딩 제외) */}
        <Img src={A("ground.png")} style={{ position: "absolute", left: 0, top: 0, width: WW, height: WH }} />
        <Img src={A("ground_doom.png")} style={{ position: "absolute", left: 0, top: 0, width: WW, height: WH, opacity: doom }} />
        <Tower doom={doom} />
        {/* 지평선 충격파 */}
        {f >= DOOM && (
          <div style={{ position: "absolute", left: BIG.x - 1400 * ramp(f, DOOM, 26), top: HORIZON - 4 - 70 * ramp(f, DOOM, 26), width: 2800 * ramp(f, DOOM, 26),
            height: 140 * ramp(f, DOOM, 26), borderRadius: "50%", border: "5px solid rgba(255,230,170,0.9)", opacity: 1 - ramp(f, DOOM, 26, Easing.linear),
            filter: "blur(2px)" }} />
        )}
        {/* 강물에 비친 불빛 */}
        <div style={{ position: "absolute", left: 0, top: HORIZON + 10, width: WW, height: 260, opacity: doom * (0.55 + 0.15 * noise2D("rv", f * 0.2, 0)),
          background: "linear-gradient(180deg, rgba(255,110,30,0.55), rgba(255,80,20,0.15) 60%, rgba(0,0,0,0))", mixBlendMode: "screen" }} />
      </div>
      </AbsoluteFill>
      {/* 플루 그림자 + 플루 (Kling 화면 좌표 그대로) */}
      <div style={{ position: "absolute", left: sh[0] - sh[2] * 0.7, top: sh[1] - sh[2] * 0.09, width: sh[2] * 1.4, height: sh[2] * 0.2, borderRadius: "50%",
        background: `radial-gradient(ellipse, rgba(0,0,0,${0.55 + 0.15 * doom}) 0%, rgba(0,0,0,0.25) 50%, rgba(0,0,0,0) 72%)` }} />
      <Img src={A(`flu/f${pad(idx)}.png`)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920,
        filter: `drop-shadow(0 0 ${12 + 8 * doom}px rgba(255,90,20,${0.75 * doom})) brightness(${1 - 0.12 * doom})` }} />
      <div style={{ position: "absolute", left: 0, top: OY, width: WW, height: WH, transformOrigin: "0 0", transform: `scale(${S})` }}>
        <Embers />
      </div>
     </AbsoluteFill>
      {/* 화면 색감 */}
      <AbsoluteFill style={{ opacity: doom, mixBlendMode: "multiply", background: "linear-gradient(180deg, rgba(120,30,20,0.55) 0%, rgba(200,80,40,0.25) 45%, rgba(90,20,15,0.5) 100%)" }} />
      <AbsoluteFill style={{ opacity: glowPre * 0.6, background: "radial-gradient(70% 50% at 70% 20%, rgba(255,170,80,0.6), rgba(255,120,40,0) 70%)", mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: `radial-gradient(95% 75% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,${0.25 + 0.4 * doom}) 100%)` }} />
      <AbsoluteFill style={{ background: "#fff8e8", opacity: flash }} />

      <Audio src={A("song.m4a")} volume={(fr) => interpolate(fr, [0, 3, FD_DURATION - 14, FD_DURATION], [0, 1, 1, 0], cl)} />
      <Sequence from={BIG.at - BIG.len - 2} layout="none"><Audio src={staticFile("sfx/whoosh-low.wav")} volume={0.7} /></Sequence>
      <Sequence from={DOOM} layout="none"><Audio src={staticFile("sfx/impact.wav")} volume={0.95} /></Sequence>
      <Sequence from={DOOM} layout="none"><Audio src={staticFile("sfx/bass-drop.wav")} volume={0.7} /></Sequence>
      <Sequence from={DOOM + 2} layout="none"><Audio src={A("rumble.wav")} volume={(fr) => interpolate(fr, [0, 10, FD_DURATION - DOOM - 16, FD_DURATION - DOOM - 2], [0, 0.45, 0.45, 0], cl)} /></Sequence>
      {METEORS.map(([at, d], i) => (
        <Sequence key={i} from={at + d} layout="none"><Audio src={staticFile("trust/thud.wav")} volume={0.22 + 0.08 * (i % 2)} /></Sequence>
      ))}
      <Sequence from={TOWER_FALL + 4} layout="none"><Audio src={A("rumble.wav")} volume={0.5} /></Sequence>
      <Sequence from={END_FLASH - 24} layout="none"><Audio src={staticFile("sfx/riser.wav")} volume={0.4} /></Sequence>
    </AbsoluteFill>
  );
};
