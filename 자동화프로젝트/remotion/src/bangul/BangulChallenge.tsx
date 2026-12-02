import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FONT_FAMILY } from "../fonts";

// ─────────────────────────────────────────────────────────────
// 3D 방울이(플루) 챌린지 — Blender 리그(GLB)를 three.js 로 그려 박자에 맞춰 춤추게 한다.
// 기본 동작은 GLB 안의 "Side Step | 120 BPM" 클립, 그 위에 뼈 회전을 코드로 얹어 새 동작을 만든다.
// 음악: trust/bgm_pulse.mp3 (120.06 BPM, 첫 박 = 0초)
// ─────────────────────────────────────────────────────────────
export const BG_FPS = 30;
const BEAT = (60 / 120.06) * BG_FPS; // ≈ 14.99 프레임
const INTRO = Math.round(BEAT * 4); // 2마디 전주 → 4박
const MOVE_BEATS = 8;
export const MOVES = [
  { id: "step", name: "사이드 스텝", tip: "옆으로 톡, 톡" },
  { id: "clap", name: "두 팔 번쩍!", tip: "박자마다 들썩들썩" },
  { id: "sway", name: "꼬리 흔들기", tip: "엉덩이 좌우로" },
  { id: "spin", name: "점프 & 빙글", tip: "1·3 점프, 5부터 한 바퀴" },
] as const;
const moveStart = (i: number) => INTRO + Math.round(i * MOVE_BEATS * BEAT);
const OUTRO = moveStart(MOVES.length);
export const BG_DURATION = OUTRO + Math.round(BEAT * 6);

const P = { ink: "#0A1A4A", blue: "#0860F4", soft: "#8C9AC4", paper: "#EFEBE4" };
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// 세계 축 기준으로 뼈를 돌린다 (부모 회전을 고려)
const _pq = new THREE.Quaternion();
const _r = new THREE.Quaternion();
const rotW = (bone: THREE.Object3D | undefined, axis: THREE.Vector3, ang: number) => {
  if (!bone || !bone.parent || Math.abs(ang) < 1e-5) return;
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_pq);
  _r.setFromAxisAngle(axis, ang);
  const t = _pq.clone().invert().multiply(_r).multiply(_pq);
  bone.quaternion.premultiply(t);
  bone.updateMatrixWorld(true);
};
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const deg = (d: number) => (d * Math.PI) / 180;

// 박 안에서의 펄스(박 시작에 1, 빠르게 감소)
const pulse = (beatPos: number, every: number[] = [0, 1, 2, 3, 4, 5, 6, 7]) => {
  const b = Math.floor(beatPos);
  const ph = beatPos - b;
  return every.includes(((b % 8) + 8) % 8) ? Math.exp(-ph * 5) : 0;
};

const Dancer: React.FC<{ gltf: GLTF }> = ({ gltf }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { gl, scene: rootScene } = useThree();
  const model = gltf.scene;

  // 환경광(방 반사) — 비닐 재질이 부드럽게 반짝이도록
  useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    rootScene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    rootScene.environmentIntensity = 0.55;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = false;
        m.frustumCulled = false;
      }
    });
  }, [gl, rootScene, model]);

  // 클립을 매 프레임 직접 샘플링한다(믹서는 값이 같으면 다시 쓰지 않아 덧붙인 동작이 누적되므로 쓰지 않음)
  const clip = useMemo(() => {
    const c = gltf.animations[0];
    const tracks = c.tracks.map((tr) => {
      const dot = tr.name.lastIndexOf(".");
      return { obj: model.getObjectByName(tr.name.slice(0, dot)), prop: tr.name.slice(dot + 1), interp: (tr as unknown as { createInterpolant: () => THREE.Interpolant }).createInterpolant() };
    });
    return { tracks, dur: c.duration };
  }, [gltf, model]);

  const bone = useMemo(() => {
    const g = (n: string) => model.getObjectByName(n);
    return {
      root: g("Root"),
      hips: g("Hips"),
      chest: g("Chest"),
      crown: g("Crown"),
      tip: g("Tip"),
      uaL: g("UpperArmL") ?? g("UpperArm.L"),
      faL: g("ForearmL") ?? g("Forearm.L"),
      uaR: g("UpperArmR") ?? g("UpperArm.R"),
      faR: g("ForearmR") ?? g("Forearm.R"),
    };
  }, [model]);

  // ── 이번 프레임 자세 계산 ──
  const t = frame / fps;
  const beatPos = (frame - INTRO) / BEAT; // 첫 동작 시작이 0박
  const idx = Math.floor((frame - INTRO) / (MOVE_BEATS * BEAT));
  const inMove = (frame - INTRO - idx * MOVE_BEATS * BEAT) / (MOVE_BEATS * BEAT); // 0..1
  const blendIn = clamp(inMove * 8); // 동작 시작 1박 동안 섞기
  const blendOut = clamp((1 - inMove) * 8);
  const k = Math.min(blendIn, blendOut);

  const ct = ((t % clip.dur) + clip.dur) % clip.dur;
  for (const tr of clip.tracks) {
    if (!tr.obj) continue;
    const v = tr.interp.evaluate(ct) as ArrayLike<number>;
    if (tr.prop === "position") tr.obj.position.fromArray(v as number[]);
    else if (tr.prop === "quaternion") tr.obj.quaternion.fromArray(v as number[]);
    else if (tr.prop === "scale") tr.obj.scale.fromArray(v as number[]);
  }
  model.updateMatrixWorld(true);

  // 등장: 통 튀어 나오기
  const popIn = spring({ frame, fps, config: { damping: 9, stiffness: 140, mass: 0.7 } });
  if (bone.root) {
    bone.root.scale.multiplyScalar(Math.max(0.001, popIn));
  }

  const intro = frame < INTRO;
  const outro = frame >= OUTRO;
  const wave = Math.sin(t * Math.PI * 4);

  if (intro || outro) {
    // 오른손 흔들며 인사 / 마지막은 양팔 V
    rotW(bone.uaL, AX.z, deg(25 + wave * 18));
    rotW(bone.faL, AX.z, deg(wave * 22));
    if (outro) {
      const o = clamp((frame - OUTRO) / 10);
      rotW(bone.uaR, AX.z, deg(-72 * ease(o)));
      rotW(bone.uaL, AX.z, deg(24 * ease(o)));
      if (bone.root) bone.root.position.y += Math.abs(Math.sin(t * Math.PI * 2)) * 0.12 * o;
    }
  } else if (idx >= 0 && idx < MOVES.length) {
    const id = MOVES[idx].id;
    if (id === "clap") {
      // 짧은 팔은 위로 들면 몸에 가려지므로 바깥 대각선으로 번쩍, 박마다 들썩
      const pump = pulse(beatPos);
      rotW(bone.uaR, AX.z, deg((-66 - 22 * pump) * k));
      rotW(bone.uaL, AX.z, deg((18 + 22 * pump) * k));
      rotW(bone.faR, AX.z, deg(-18 * pump * k));
      rotW(bone.faL, AX.z, deg(18 * pump * k));
      rotW(bone.crown, AX.z, deg(Math.sin(beatPos * Math.PI) * 6 * k));
      if (bone.root) bone.root.position.y += -0.04 * pump * k;
    } else if (id === "sway") {
      const s = Math.sin(beatPos * Math.PI);
      rotW(bone.hips, AX.z, deg(14 * s * k));
      rotW(bone.chest, AX.z, deg(-7 * s * k));
      rotW(bone.tip, AX.z, deg(28 * Math.sin(beatPos * Math.PI * 2) * k));
      rotW(bone.crown, AX.z, deg(-8 * s * k));
      rotW(bone.uaL, AX.z, deg(-62 * k));
      rotW(bone.uaR, AX.z, deg(18 * k));
    } else if (id === "spin") {
      const b = beatPos - idx * MOVE_BEATS;
      // 1·3박 점프
      const j = (bb: number) => (b >= bb && b < bb + 1 ? Math.sin((b - bb) * Math.PI) : 0);
      const jump = j(0) + j(2) + j(4) * 0.6 + j(6) * 0.6;
      if (bone.root) bone.root.position.y += jump * 0.42 * k;
      // 5박부터 한 바퀴
      const spinT = clamp((b - 4) / 3);
      if (bone.root) bone.root.rotation.y += ease(spinT) * Math.PI * 2;
      rotW(bone.uaR, AX.z, deg(-62 * jump * k));
      rotW(bone.uaL, AX.z, deg(26 * jump * k));
      rotW(bone.tip, AX.z, deg(-25 * jump));
    }
    // 모든 동작: 박마다 살짝 튀는 꼬리
    rotW(bone.tip, AX.z, deg(10 * pulse(beatPos) * (bone.tip ? 1 : 0)));
  }

  // 카메라도 숨쉬듯 아주 조금 돈다
  const cam = useThree((s) => s.camera);
  const ang = Math.sin(t * 0.6) * deg(6);
  cam.position.set(Math.sin(ang) * 10.2, 1.5 + Math.sin(t * 0.9) * 0.05, Math.cos(ang) * 10.2);
  cam.lookAt(0, 1.22, 0);

  return (
    <>
      <hemisphereLight args={["#FFF6EA", "#C9C1B5", 0.9]} />
      <directionalLight
        position={[-3.2, 5.5, 4.2]}
        intensity={2.4}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-radius={8}
        shadow-bias={-0.0004}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={4}
        shadow-camera-bottom={-1}
      />
      <directionalLight position={[4, 2.5, 3]} intensity={0.7} color="#DDE6FF" />
      <directionalLight position={[0, 3, -5]} intensity={1.1} color="#FFFFFF" />
      <primitive object={model} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <shadowMaterial opacity={0.22} />
      </mesh>
    </>
  );
};

const useGltf = (url: string) => {
  const [g, setG] = useState<GLTF | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading GLB"));
  useEffect(() => {
    new GLTFLoader()
      .loadAsync(url)
      .then((res) => {
        setG(res);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [url, handle, continueRender, cancelRender]);
  return g;
};

// 화면 글자: 동작 이름, 8박 카운트, 다음 동작
const Hud: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = Math.floor((frame - INTRO) / (MOVE_BEATS * BEAT));
  const beatPos = (frame - INTRO) / BEAT;
  const b = Math.floor(beatPos) - idx * MOVE_BEATS;
  const intro = frame < INTRO;
  const outro = frame >= OUTRO;
  const mv = !intro && !outro ? MOVES[idx] : null;
  const next = !outro ? MOVES[intro ? 0 : idx + 1] : null;
  const local = intro ? frame : outro ? frame - OUTRO : frame - Math.round(INTRO + idx * MOVE_BEATS * BEAT);
  const inS = spring({ frame: local, fps, config: { damping: 12, stiffness: 180 } });
  const titleTop = 230;
  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 76, top: titleTop, transform: `translateY(${(1 - inS) * 30}px)`, opacity: inS }}>
        {intro ? (
          <>
            <div style={{ fontSize: 60, fontWeight: 500, color: P.ink, transform: "skewX(-9deg)" }}>방울이랑 같이</div>
            <div style={{ fontSize: 118, fontWeight: 900, color: P.blue, letterSpacing: "-0.045em", lineHeight: 1.05 }}>따라 해 봐요!</div>
          </>
        ) : outro ? (
          <>
            <div style={{ fontSize: 60, fontWeight: 500, color: P.ink, transform: "skewX(-9deg)" }}>성공했다면</div>
            <div style={{ fontSize: 104, fontWeight: 900, color: P.blue, letterSpacing: "-0.045em", lineHeight: 1.05 }}>#방울이챌린지</div>
            <div style={{ fontSize: 52, fontWeight: 700, color: P.ink, marginTop: 8 }}>영상으로 보여 주세요</div>
          </>
        ) : mv ? (
          <>
            <div style={{ fontSize: 56, fontWeight: 700, color: P.soft }}>STEP {idx + 1}</div>
            <div style={{ fontSize: 112, fontWeight: 900, color: P.ink, letterSpacing: "-0.045em", lineHeight: 1.05 }}>{mv.name}</div>
            <div style={{ fontSize: 50, fontWeight: 500, color: P.blue, transform: "skewX(-9deg)", marginTop: 6 }}>{mv.tip}</div>
          </>
        ) : null}
      </div>
      {/* 8박 카운트 점 */}
      {mv ? (
        <div style={{ position: "absolute", left: 0, top: 1478, width: 1080, display: "flex", justifyContent: "center", gap: 22 }}>
          {Array.from({ length: 8 }).map((_, i) => {
            const on = i === b;
            const done = i < b;
            const k = on ? Math.exp(-(beatPos - Math.floor(beatPos)) * 3) : 0;
            return (
              <div
                key={i}
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: 37,
                  background: on ? P.blue : done ? "#BFD2F7" : "#FFFFFF",
                  color: on ? "#FFFFFF" : P.ink,
                  border: `4px solid ${on ? P.blue : "#C9D3EA"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 900,
                  fontSize: 34,
                  transform: `scale(${1 + k * 0.28})`,
                }}
              >
                {i + 1}
              </div>
            );
          })}
        </div>
      ) : null}
      {next && !outro ? (
        <div style={{ position: "absolute", left: 0, top: 1576, width: 1080, textAlign: "center", fontSize: 34, fontWeight: 700, color: "#6B7AA8", opacity: interpolate(frame % Math.round(MOVE_BEATS * BEAT), [0, 20], [0, 1], { extrapolateRight: "clamp" }) }}>
          다음 동작 · {next.name}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// model: 동글동글하게 다듬은 3D 방울이(3d/tools/roundify.py 로 생성). 원본은 "bangul/bangul.glb".
export const BangulChallenge: React.FC<{ bgm?: string; model?: string }> = ({ bgm = "trust/bgm_pulse.mp3", model = "bangul/bangul_round.glb" }) => {
  const { width, height } = useVideoConfig();
  const gltf = useGltf(staticFile(model));
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 60% at 50% 42%, #F7F4EF 0%, ${P.paper} 55%, #DDD7CD 100%)` }}>
      {/* 바닥 그러데이션 */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 62%, rgba(120,108,92,0.10) 100%)" }} />
      {/* 떠다니는 빛 알갱이(정지 화면 방지) */}
      {Array.from({ length: 14 }).map((_, i) => {
        const x = (i * 137) % 1080;
        const y = 600 + ((i * 263 + frame * (0.6 + (i % 3) * 0.3)) % 900);
        return <div key={i} style={{ position: "absolute", left: x, top: 1500 - (y - 600), width: 8 + (i % 3) * 4, height: 8 + (i % 3) * 4, borderRadius: "50%", background: "#FFFFFF", opacity: 0.35 }} />;
      })}
      {gltf ? (
        <ThreeCanvas width={width} height={height} camera={{ fov: 30, position: [0, 1.5, 10.2], near: 0.1, far: 100 }} gl={{ antialias: true, alpha: true }} shadows>
          <Dancer gltf={gltf} />
        </ThreeCanvas>
      ) : null}
      <Hud />
      {bgm ? <Audio src={staticFile(bgm)} volume={(f) => interpolate(f, [0, 6, BG_DURATION - 30, BG_DURATION - 1], [0, 0.55, 0.55, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} /> : null}
    </AbsoluteFill>
  );
};
