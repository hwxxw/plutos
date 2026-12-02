import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { CastColor, Mascot } from "../blue/Mascot";
import { P, easeOut, pop, ramp, sway } from "../blue/theme";
import SHOTS_JSON from "./shots.json";

// ─────────────────────────────────────────────────────────────
// 플루 마을 홍보 (블렌더 배경판 버전). 매뉴얼: 해설 3인칭, 플루는 말없이 표정·몸짓만,
// 모든 요소는 움직이고 꼭지는 늘 흔들린다, 요소끼리 겹치지 않는다, 구도는 장면마다 바꾼다.
// 배경: blender/vil_promo.py 가 구도마다 뒤층(하늘)·본층을 렌더 + 플루 설 자리 좌표(shots.json).
// ─────────────────────────────────────────────────────────────
const FPS = 30;
const s = (t: number) => Math.round(t * FPS);
type Anchor = { x: number; y: number; h: number };
type ShotMeta = { w: number; h: number; anchors: Record<string, Anchor>; topdown: boolean };
const META = SHOTS_JSON as unknown as Record<string, ShotMeta>;
const F = FONT_FAMILY;

// 나레이션 단어 시각(초, STT)
const W = {
  look: 0.92, drop: 3.24, eye: 5.74, tell1: 8.34, tell2: 10.5, all: 12.56, plu: 14.36, welcome: 15.48, quiet: 18.48, cant: 20.52,
  excited: 23.1, roof: 26.12, bounce: 28.06, news: 31.56, bakery: 35.56, coins: 36.64, screen: 41.38, story: 47.24, enter: 50.22, path: 53.92,
};
export const V3_TOTAL = s(59.5);

type Cast = { spot: string; color: CastColor; seed: number; pose?: (f: number, lf: number) => Partial<React.ComponentProps<typeof Mascot>> & { dx?: number; pip?: Pip } };
type Pip = { kind: "!" | "dots" | "note" | "?"; at: number };
type Shot = { id: string; from: number; to: number; z0: number; z1: number; px?: [number, number]; py?: [number, number]; focus?: string; cast: Cast[]; extra?: (f: number, lf: number, toScr: (a: Anchor) => { x: number; y: number; k: number }) => React.ReactNode };

const lookUp = { x: 0, y: -1.1 };
const idleLook = (seed: number, f: number) => ({ x: Math.sin(f / 70 + seed) * 0.6, y: -0.3 + Math.sin(f / 90 + seed * 2) * 0.3 });
const ripple = (spot: string) => s(W.all) + ((spot.charCodeAt(spot.length - 1) * 7) % 13) * 2;
const VILLAGERS: [string, CastColor][] = [["p1", "sky"], ["p2", "steel"], ["p3", "indigo"], ["p4", "sky"], ["p5", "navy"], ["p6", "steel"], ["p7", "blue"], ["p8", "sky"], ["p9", "indigo"], ["p10", "steel"]];
const crowd = (opts: (sp: string, f: number) => Partial<React.ComponentProps<typeof Mascot>> & { pip?: Pip }): Cast[] =>
  VILLAGERS.map(([sp, c], i): Cast => ({ spot: sp, color: c, seed: 30 + i * 3, pose: (f: number) => opts(sp, f) }));
const trio = (f: number): Cast[] => [
  { spot: "hero", color: "blue", seed: 1, pose: () => ({ look: lookUp, wide: f > s(W.eye) ? 1 : 0 }) },
  { spot: "f1", color: "sky", seed: 4, pose: () => ({ look: idleLook(4, f) }) },
  { spot: "f2", color: "steel", seed: 7, pose: () => ({ look: idleLook(7, f) }) },
];

const SHOTS: Shot[] = [
  // 1. 하늘을 정면으로 (아래 보기 전)
  { id: "S1", from: 0, to: s(2.43), z0: 1.0, z1: 1.06, cast: [] },
  // 2. 위에서 본 지도 → 파란 물방울 하나로 다가감
  { id: "S2", from: s(2.43), to: s(5.03), z0: 1.0, z1: 1.55, focus: "hero", cast: [...trio(0), ...crowd(() => ({}))] },
  // 3. 눈 마주침: 위에서 내려다본 클로즈업
  { id: "S3", from: s(5.03), to: s(7.18), z0: 1.08, z1: 1.0, focus: "hero", cast: [{ spot: "hero", color: "blue", seed: 1, pose: (f) => ({ look: lookUp, wide: f > s(W.eye) - 4 ? 1 : 0, lift: f > s(W.eye) && f < s(W.eye) + 10 ? Math.sin(((f - s(W.eye)) / 10) * Math.PI) * 40 : 0, pip: { kind: "!", at: s(W.eye) } }) }] },
  // 4. 친구들 눈높이: 툭 → 툭
  {
    id: "S4", from: s(7.18), to: s(11.67), z0: 1.0, z1: 1.08, focus: "hero",
    cast: [
      { spot: "hero", color: "blue", seed: 1, pose: (f) => {
        const t1 = ramp(f, s(W.tell1) - 8, 10);
        return { turn: 0.75 * t1 * (1 - ramp(f, s(W.tell1) + 30, 10)), handR: t1 > 0 && f < s(W.tell1) + 30 ? { x: 0.85, y: 0.15 + Math.sin(f * 0.5) * 0.08 } : undefined, look: t1 > 0.5 && f < s(W.tell1) + 30 ? { x: 1, y: 0 } : lookUp };
      } },
      { spot: "f1", color: "sky", seed: 4, pose: (f) => {
        const hit = s(W.tell1) + 4;
        const t2 = ramp(f, s(W.tell2) - 6, 10);
        return { wide: f > hit ? 1 : 0, lift: f > hit && f < hit + 10 ? Math.sin(((f - hit) / 10) * Math.PI) * 30 : 0, turn: f < hit + 14 ? -0.6 * ramp(f, hit, 6) : -0.6 + 0.6 * ramp(f, hit + 14, 8) - 0.0 * t2, look: f > hit + 20 ? lookUp : { x: -1, y: 0 }, handR: t2 > 0 && f < s(W.tell2) + 30 ? { x: 0.85, y: 0.2 } : undefined, pip: { kind: "!", at: hit } };
      } },
      { spot: "f2", color: "steel", seed: 7, pose: (f) => {
        const hit = s(W.tell2) + 6;
        return { wide: f > hit ? 1 : 0, lift: f > hit && f < hit + 10 ? Math.sin(((f - hit) / 10) * Math.PI) * 30 : 0, look: f > hit + 10 ? lookUp : idleLook(7, f), pip: { kind: "!", at: hit } };
      } },
    ],
  },
  // 5. 전경: 온 동네가 차례로 올려다봄
  { id: "S5", from: s(11.67), to: s(14.12), z0: 1.06, z1: 1.0, cast: [...trio(s(W.eye) + 1).map((c): Cast => ({ ...c, pose: () => ({ look: lookUp, wide: 1 }) })), ...crowd((sp, f) => ({ look: f > ripple(sp) ? lookUp : idleLook(sp.length, f), wide: f > ripple(sp) ? 1 : 0, pip: { kind: "!" as const, at: ripple(sp) } }))] },
  // 6. 아이소메트릭: 환영 타이틀
  { id: "S6", from: s(14.12), to: s(16.55), z0: 1.0, z1: 1.07, cast: [...trio(s(W.eye) + 1).map((c): Cast => ({ ...c, pose: () => ({ look: lookUp, happy: 1, wave: c.spot === "hero" ? 1 : 0 }) })), ...crowd(() => ({ look: lookUp, happy: 1 }))],
    extra: (f) => (
      <>
        <Tag x={540} y={300} text="플루 마을" s={pop(f, s(W.plu))} f={f} dark size={92} />
        <Tag x={540} y={440} text="오신 걸 환영해요" s={pop(f, s(W.welcome))} f={f} size={60} />
      </>
    ) },
  // 7. 광장 눈높이: 조용하죠? 말을 못 하거든요
  { id: "S7", from: s(16.55), to: s(22.06), z0: 1.0, z1: 1.06, px: [-30, 30], cast: [...trio(0).map((c): Cast => ({ ...c, pose: (f: number) => ({ look: idleLook(c.seed, f), pip: { kind: "dots" as const, at: s(W.cant) + c.seed } }) })), ...crowd((sp, f) => ({ look: idleLook(sp.length + 2, f), pip: { kind: "dots" as const, at: s(W.quiet) + sp.length * 6 } }))] },
  // 8. 로우 앵글: 지붕 위 방방
  { id: "S8", from: s(22.06), to: s(29.67), z0: 1.15, z1: 1.6, focus: "roof",
    cast: [{ spot: "roof", color: "sky", seed: 12, pose: (f) => ({ lift: Math.abs(Math.sin(f * 0.22)) * 110, squash: Math.max(0, -Math.cos(f * 0.44)) * 0.25 * 0, armUp: 1, armLUp: 1, happy: 1, pip: { kind: "note", at: s(W.excited) } }) }] },
  // 9. 게시판: 오늘의 뉴스
  { id: "S9", from: s(29.67), to: s(33.05), z0: 1.0, z1: 1.08,
    cast: [
      { spot: "board1", color: "indigo", seed: 15, pose: (f) => ({ turn: 0.7, look: { x: 1, y: -0.4 }, handR: { x: 0.6, y: 0.55 }, pip: { kind: "?", at: s(W.news) } }) },
      { spot: "board2", color: "sky", seed: 18, pose: (f) => ({ turn: -0.7, look: { x: -1, y: -0.4 }, wide: f > s(W.news) + 8 ? 1 : 0, pip: { kind: "!", at: s(W.news) + 8 } }) },
    ],
    extra: (f) => <Tag x={540} y={380} text="오늘의 뉴스" s={pop(f, s(W.news) - 4)} f={f} dark size={60} /> },
  // 10. 빵집: 동전 세기
  { id: "S10", from: s(33.05), to: s(38.39), z0: 1.0, z1: 1.07, focus: "baker",
    cast: [{ spot: "baker", color: "steel", seed: 21, pose: (f) => ({ turn: 0.5, look: { x: 0.6, y: 0.8 }, handR: { x: 0.25, y: -0.05 + Math.abs(Math.sin(f * 0.35)) * 0.12 }, handL: { x: 0.2, y: -0.1 }, sly: 0.35, pip: { kind: "dots", at: s(W.coins) } }) }],
    extra: (f, lf, toScr) => {
      const b = META.S10.anchors.baker;
      if (!b) return null;
      const p = toScr(b);
      const n = Math.min(6, Math.floor(Math.max(0, f - s(W.coins)) / 9));
      return (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          {Array.from({ length: n }).map((_, i) => (
            <ellipse key={i} cx={p.x + b.h * p.k * 0.62} cy={p.y - 8 - i * 12} rx={30 * p.k * (b.h / 300)} ry={11 * p.k * (b.h / 300)} fill={i % 2 ? P.b300 : P.b200} stroke={P.b700} strokeWidth={3} />
          ))}
        </svg>
      );
    } },
  // 11. 하이 앵글: 작은 화면을 둘러싼 플루들
  { id: "S11", from: s(38.39), to: s(43.72), z0: 1.0, z1: 1.1, focus: "phone",
    cast: ["ring0", "ring1", "ring2", "ring3", "ring4"].map((sp, i) => ({ spot: sp, color: (["sky", "steel", "indigo", "blue", "navy"] as CastColor[])[i], seed: 40 + i, pose: (f: number) => ({ look: { x: [0, -0.8, -0.6, 0.6, 0.8][i], y: [1, 0.5, -0.5, -0.5, 0.5][i] }, wide: f > s(W.screen) ? 1 : 0, pip: { kind: "!", at: s(W.screen) + i * 3 } }) })),
    extra: (f, lf, toScr) => {
      const a = META.S11.anchors.phone;
      if (!a) return null;
      const p = toScr(a);
      const k = pop(f, s(W.screen) - 6);
      const w = a.h * p.k * 0.42;
      return k > 0.01 ? (
        <div style={{ position: "absolute", left: p.x - w / 2, top: p.y - w * 0.8, width: w, height: w * 1.6, borderRadius: w * 0.16, background: P.b900, transform: `scale(${k}) rotate(${sway(f, 3, 3, 40)}deg)`, boxShadow: `0 0 ${w * 0.8}px ${w * 0.3}px rgba(163,193,250,0.9)` }}>
          <div style={{ position: "absolute", inset: w * 0.08, borderRadius: w * 0.1, background: P.b300, opacity: 0.75 + 0.25 * Math.sin(f * 0.3) }} />
        </div>
      ) : null;
    } },
  // 12. 언덕에서 본 원경: 세상의 이야기가 플루들의 이야기로
  { id: "S12", from: s(43.72), to: s(48.57), z0: 1.0, z1: 1.12, px: [20, -20], cast: [...trio(0).map((c): Cast => ({ ...c, pose: () => ({ happy: 1 }) })), ...crowd(() => ({ happy: 1 }))],
    extra: (f) => <Tag x={540} y={330} text="플루들의 이야기" s={pop(f, s(W.story))} f={f} dark size={64} /> },
  // 13. 마을로 들어가는 길
  { id: "S13", from: s(48.57), to: s(51.61), z0: 1.0, z1: 1.25, focus: "road1", cast: [] },
  // 14. 길 터주기 + 팔로우
  { id: "S14", from: s(51.61), to: V3_TOTAL, z0: 1.0, z1: 1.08, focus: "road1",
    cast: ["road0", "road1", "road2", "road3", "road4"].map((sp, i) => ({ spot: sp, color: (["blue", "sky", "steel", "indigo", "sky"] as CastColor[])[i], seed: 60 + i, pose: (f: number) => {
      const side = [-1, -1, 1, -1, 1][i] * (i === 1 ? 1 : 1);
      const t = ramp(f, s(W.path) + i * 3, 22, easeOut);
      return { dx: side * t * 2.2, turn: side * 0.8 * (t > 0 && t < 1 ? 1 : 0), walk: t > 0 && t < 1 ? 1 : 0, look: t >= 1 ? lookUp : { x: side, y: 0 }, happy: t >= 1 ? 1 : 0, wave: t >= 1 && i === 1 ? 1 : 0 };
    } })),
    extra: (f) => <Tag x={540} y={360} text="+ 팔로우하고 들어오세요" s={pop(f, s(55.2))} f={f} size={58} /> },
];

const Tag: React.FC<{ x: number; y: number; text: string; s: number; f: number; dark?: boolean; size?: number }> = ({ x, y, text, s: k, f, dark, size = 50 }) =>
  k > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y + Math.sin(f / 10 + x) * 4, transform: `translate(-50%,-50%) rotate(${sway(f, x, 1.5, 70)}deg) scale(${k})`, background: dark ? P.b900 : P.b600, color: P.white, borderRadius: 999, padding: `${size * 0.28}px ${size * 0.72}px ${size * 0.36}px`, fontFamily: F, fontWeight: 900, fontSize: size, letterSpacing: "-0.035em", whiteSpace: "nowrap", boxShadow: `0 ${size * 0.18}px 0 rgba(11,34,104,0.25)` }}>
      {text}
    </div>
  ) : null;

const PipG: React.FC<{ kind: Pip["kind"]; t: number; size: number; f: number }> = ({ kind, t, size, f }) => {
  const k = pop(t, 0);
  if (k < 0.01 || t > 70) return null;
  const out = 1 - ramp(t, 58, 12);
  return (
    <div style={{ position: "absolute", left: -size / 2, top: -size, width: size, height: size, borderRadius: size / 2, background: P.white, border: `${Math.max(2, size * 0.07)}px solid ${P.b600}`, transform: `scale(${k * out}) rotate(${sway(f, size, 6, 30)}deg)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F, fontWeight: 900, fontSize: size * 0.62, color: P.b600, boxSizing: "border-box" }}>
      {kind === "dots" ? "…" : kind === "note" ? "♪" : kind}
    </div>
  );
};

const ShotView: React.FC<{ sh: Shot; f: number }> = ({ sh, f }) => {
  const meta = META[sh.id];
  const lf = f - sh.from;
  const dur = sh.to - sh.from;
  const t = ramp(lf, 0, dur, (x) => x);
  const z = sh.z0 + (sh.z1 - sh.z0) * t;
  const px = sh.px ? sh.px[0] + (sh.px[1] - sh.px[0]) * t : 0;
  const py = sh.py ? sh.py[0] + (sh.py[1] - sh.py[0]) * t : 0;
  const k0 = 1080 / meta.w;
  const fa = sh.focus ? meta.anchors[sh.focus] : undefined;
  const cx = fa ? fa.x * k0 : 540;
  const cy = fa ? (fa.y - fa.h * 0.5) * k0 : 960;
  // 초점이 화면 가운데 쪽으로 오도록 줌에 맞춰 살짝 끌어온다
  const pull = fa ? Math.min(1, (z - 1) / 0.5) : 0;
  const ox = (540 - cx) * pull;
  const oy = (960 - cy) * pull;
  const tr = (par: number) => {
    const zz = 1 + (z - 1) * par;
    return { zz, tx: (x: number) => (x * k0 - cx) * zz + cx + (ox + px) * par, ty: (y: number) => (y * k0 - cy) * zz + cy + (oy + py) * par };
  };
  const main = tr(1);
  const back = tr(0.4);
  const toScr = (a: Anchor) => ({ x: main.tx(a.x), y: main.ty(a.y), k: k0 * main.zz });
  const enter = 1.04 - 0.04 * ramp(lf, 0, 8, easeOut);
  const imgStyle = (T: ReturnType<typeof tr>): React.CSSProperties => ({ position: "absolute", left: T.tx(0), top: T.ty(0), width: meta.w * k0 * T.zz, height: meta.h * k0 * T.zz });
  const people = sh.cast
    .map((c) => ({ c, a: meta.anchors[c.spot] }))
    .filter((p) => p.a)
    .sort((p, q) => p.a.y - q.a.y);
  return (
    <AbsoluteFill style={{ transform: `scale(${enter})` }}>
      <Img src={staticFile(`vil3/${sh.id}_back.png`)} style={imgStyle(back)} />
      <Img src={staticFile(`vil3/${sh.id}_main.png`)} style={imgStyle(main)} />
      {people.map(({ c, a }, i) => {
        const pz = c.pose ? c.pose(f, lf) : {};
        const { dx = 0, pip, ...pose } = pz as ReturnType<NonNullable<Cast["pose"]>>;
        const p = toScr(a);
        const hpx = a.h * p.k;
        const mh = hpx * 0.875;
        const x = p.x + dx * hpx;
        return (
          <React.Fragment key={c.spot}>
            <div style={{ position: "absolute", left: x - mh * 0.32, top: p.y - mh * 0.06, width: mh * 0.64, height: mh * 0.12, borderRadius: "50%", background: "rgba(11,34,104,0.16)" }} />
            <Mascot x={x} y={p.y} h={mh} seed={c.seed} color={c.color} shadow={false} {...pose} />
            {pip && f >= pip.at ? (
              <div style={{ position: "absolute", left: x + mh * 0.3, top: p.y - mh * 1.08 }}>
                <PipG kind={pip.kind} t={f - pip.at} size={Math.max(26, mh * 0.32)} f={f + i} />
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
      {sh.extra ? sh.extra(f, lf, toScr) : null}
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{ at: number; src: string; v?: number }> = ({ at, src, v = 1 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(src)} volume={v} />
  </Sequence>
);

export const Village3: React.FC<{ vo?: string; bgm?: string; silent?: boolean }> = ({ vo = "vo/vil3_vo.wav", bgm = "trust/bgm_village.mp3", silent }) => {
  const f = useCurrentFrame();
  const i = SHOTS.findIndex((x) => f >= x.from && f < x.to);
  const sh = SHOTS[Math.max(0, i)];
  // 1→2: 시선을 아래로 내리는 느낌 (위로 밀려 올라감)
  const tilt = sh.id === "S2" ? 1 - ramp(f - sh.from, 0, 10, easeOut) : 0;
  return (
    <AbsoluteFill style={{ background: P.paper, overflow: "hidden" }}>
      {tilt > 0 ? (
        <AbsoluteFill style={{ transform: `translateY(${-(1 - tilt) * 1920}px)` }}>
          <ShotView sh={SHOTS[0]} f={sh.from - 1} />
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{ transform: `translateY(${tilt * 1920}px)` }}>
        <ShotView sh={sh} f={f} />
      </AbsoluteFill>
      {silent ? null : (
        <>
          <Audio src={staticFile(vo)} />
          <Audio src={staticFile(bgm)} volume={(fr) => interpolate(fr, [0, 15, V3_TOTAL - 45, V3_TOTAL], [0, 0.12, 0.12, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
          {SHOTS.slice(1).map((x) => <Sfx key={x.id} at={x.from - 4} src="premium/swoosh.wav" v={0.28} />)}
          {[W.eye, W.tell1, W.tell2, W.plu, W.welcome, W.news, W.screen, W.story, 55.2].map((t, k) => <Sfx key={`p${k}`} at={s(t)} src="sfx/pop.wav" v={0.3} />)}
          {Array.from({ length: 6 }).map((_, k) => <Sfx key={`c${k}`} at={s(W.coins) + k * 9} src="sfx/tick.wav" v={0.35} />)}
          {Array.from({ length: 8 }).map((_, k) => <Sfx key={`b${k}`} at={s(W.excited) + k * 14} src="sfx/click.wav" v={0.18} />)}
          <Sfx at={s(W.all)} src="sfx/sparkle.wav" v={0.3} />
        </>
      )}
    </AbsoluteFill>
  );
};
