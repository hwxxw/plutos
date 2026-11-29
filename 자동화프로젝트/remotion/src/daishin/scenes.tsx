import React from "react";
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, DATA, STRIPES } from "./brand";
import { LogoMark, Wordmark } from "./Logo";
import { Camera, HandCheck, Kinetic } from "./fx";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// 상단 브랜드 바: 작은 심벌 + 사명 + 장면 번호 (모든 장면에서 로고 노출)
export const TopBar: React.FC<{ index: number; total: number; dark?: boolean; tint?: string }> = ({ index, total, dark, tint }) => {
  const fg = dark ? C.white : C.charcoal;
  return (
    <div style={{ position: "absolute", top: 96, left: 90, right: 90, display: "flex", alignItems: "center", gap: 18 }}>
      <LogoMark size={46} color={tint ?? fg} />
      <span style={{ fontSize: 30, fontWeight: 700, color: fg, letterSpacing: "-0.03em" }}>대신자산운용</span>
      <div style={{ flex: 1, height: 2, background: fg, opacity: 0.25, marginLeft: 12 }} />
      <span style={{ fontSize: 26, fontWeight: 500, color: fg, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>
        {String(index).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </span>
    </div>
  );
};

const Foot: React.FC<{ text: string; dark?: boolean }> = ({ text, dark }) => (
  <div style={{ position: "absolute", bottom: 330, left: 90, right: 90, fontSize: 24, fontWeight: 500, color: dark ? "#ffffff99" : "#00000080" }}>{text}</div>
);

// ── S0 인트로: 흰 배경, 딱! 소리와 함께 로고 두 조각이 튀어나와 맞물림 ──
export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 6, fps, config: { damping: 9, stiffness: 220, mass: 0.6 } });
  const lock = spring({ frame: frame - 11, fps, config: { damping: 12, stiffness: 180 } });
  const word = interpolate(frame, [22, 40], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.2, 1) });
  const slide = interpolate(frame, [20, 40], [0, -250], { ...clamp, easing: Easing.bezier(0.6, 0, 0.2, 1) });
  const ring = interpolate(frame, [6, 26], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: C.white, alignItems: "center", justifyContent: "center" }}>
      <Camera from={0} keys={[{ f: 0, z: 1.18 }, { f: 54, z: 1 }]} shake={0.6}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          {/* 딱 소리 파동 링 */}
          <div
            style={{
              position: "absolute",
              width: 700 * ring,
              height: 700 * ring,
              borderRadius: "50%",
              border: `${6 * (1 - ring)}px solid ${C.teal}`,
              opacity: 1 - ring,
            }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 36, transform: `translateX(${-slide * 0}px)` }}>
            <div style={{ transform: `translateX(${-slide * 0.0}px)`, width: Math.max(0, word * 560), overflow: "hidden" }}>
              <Wordmark reveal={word} />
            </div>
            <div style={{ transform: `scale(${pop}) rotate(${(1 - lock) * -90}deg)` }}>
              <LogoMark size={330} assemble={lock} spread={22} />
            </div>
          </div>
        </AbsoluteFill>
      </Camera>
    </AbsoluteFill>
  );
};

// ── S1 질문: 내 펀드의 주식, 누가 투표할까? + 투표용지가 로고 모양 투표함으로 ──
export const Question: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const check = interpolate(frame, [38, 56], [0, 1], clamp);
  const drop = spring({ frame: frame - 70, fps, config: { damping: 14, stiffness: 90 } });
  const paperIn = spring({ frame: frame - 18, fps, config: { damping: 11, stiffness: 120 } });
  const boxIn = spring({ frame: frame - 10, fps, config: { damping: 14 } });
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Camera
        from={0}
        keys={[
          { f: 0, z: 1.06, rx: 8, y: 40 },
          { f: 60, z: 1, rx: 0, y: 0 },
          { f: 120, z: 1.08, rx: -6, y: -30 },
        ]}
      >
        <div style={{ position: "absolute", top: 300, left: 90, right: 90 }}>
          <Kinetic text={"내 펀드의 주식,\n*누가* 투표할까?"} start={2} size={104} color={C.ink} accent={C.navy} />
        </div>
        {/* 투표함 = 대신 로고. 가운데 빈 사각형이 투표 구멍 */}
        <div style={{ position: "absolute", left: 540 - 300, top: 980, transform: `translateY(${(1 - boxIn) * 500}px) rotate(${(1 - boxIn) * 20}deg)` }}>
          <LogoMark size={600} assemble={boxIn} spread={18} />
        </div>
        {/* 투표용지: 남색, 체크가 손글씨로 그려진 뒤 로고 가운데로 빨려 들어감 */}
        <div
          style={{
            position: "absolute",
            left: 540 - 145,
            top: interpolate(drop, [0, 1], [640, 1195]),
            width: 290,
            height: 360,
            background: C.navy,
            borderRadius: 12,
            boxShadow: "0 30px 60px #0074BB40",
            transform: `rotate(${interpolate(paperIn, [0, 1], [-28, -6]) * (1 - drop)}deg) scale(${paperIn * interpolate(drop, [0, 1], [1, 0.28])}) rotateY(${(1 - paperIn) * 70}deg)`,
            opacity: interpolate(drop, [0.75, 1], [1, 0], clamp),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <HandCheck progress={check} size={180} color={C.white} width={13} />
        </div>
      </Camera>
      <TopBar index={1} total={6} tint={C.navy} />
      <Foot text="주주총회에서 생기는 일" />
    </AbsoluteFill>
  );
};

// ── S2 정의: 투자자를 위해 운용사가 표를 던져요 (파란 배경, 체크가 이어짐) ──
export const Proxy: React.FC = () => {
  const frame = useCurrentFrame();
  const line = interpolate(frame, [30, 60], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.2, 1) });
  return (
    <AbsoluteFill style={{ background: C.navy }}>
      {/* 배경에 큰 로고 조각이 천천히 회전 */}
      <div style={{ position: "absolute", right: -260, bottom: 120, opacity: 0.14, transform: `rotate(${frame * 0.15}deg)` }}>
        <LogoMark size={1100} color={C.white} />
      </div>
      <Camera from={0} keys={[{ f: 0, z: 1.12, ry: -14, x: 60 }, { f: 90, z: 1, ry: 4, x: -10 }]}>
        <div style={{ position: "absolute", top: 420, left: 90, right: 90 }}>
          <div style={{ fontSize: 40, fontWeight: 700, color: "#9FE6EC", marginBottom: 30 }}>펀드의 의결권</div>
          <Kinetic text={"투자자를 위해\n*운용사가*\n표를 던져요."} start={4} size={118} color={C.white} accent="#7FE3E8" />
          <div style={{ marginTop: 50, height: 8, width: 560 * line, background: `linear-gradient(90deg, ${C.teal}, ${C.green})`, borderRadius: 4 }} />
        </div>
      </Camera>
      <TopBar index={2} total={6} dark tint="#7FE3E8" />
      <Foot text={DATA.law} dark />
    </AbsoluteFill>
  );
};

// ── S3 실제 기록: 2017 SK하이닉스 사외이사 선임 — 찬성 도장 ──
export const Record: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stamp = spring({ frame: frame - 30, fps, config: { damping: 8, stiffness: 260, mass: 0.7 } });
  const shake = frame >= 30 && frame < 40 ? (random(`s${frame}`) - 0.5) * 18 : 0;
  const check = interpolate(frame, [26, 40], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: C.white }}>
      <Camera from={0} keys={[{ f: 0, z: 1.1, rz: -2 }, { f: 28, z: 1.02, rz: 0 }, { f: 34, z: 1.07 }, { f: 120, z: 1 }]}>
        <div style={{ position: "absolute", top: 480, left: 90, right: 90, transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
          <Kinetic text={DATA.caseDate} start={0} size={56} color={C.teal} weight={800} stagger={1} />
          <div style={{ height: 14 }} />
          <Kinetic text={DATA.caseCompany} start={6} size={120} color={C.ink} />
          <div style={{ fontSize: 46, fontWeight: 500, color: "#4d5358", marginTop: 12 }}>{DATA.caseAgenda}</div>
          <div style={{ height: 2, background: "#00000020", margin: "54px 0" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 36, transform: `scale(${interpolate(stamp, [0, 1], [2.2, 1])})`, opacity: Math.min(1, stamp * 2), transformOrigin: "left center" }}>
            <HandCheck progress={check} size={200} color={C.teal} width={15} />
            <span style={{ fontSize: 170, fontWeight: 900, color: C.teal, letterSpacing: "-0.05em" }}>{DATA.caseVote}</span>
          </div>
          <div style={{ fontSize: 34, fontWeight: 500, color: "#5d6368", marginTop: 40 }}>대신자산운용 의결권 행사 기록</div>
        </div>
      </Camera>
      <TopBar index={3} total={6} tint={C.teal} />
      <Foot text={DATA.sourceCase} />
    </AbsoluteFill>
  );
};

// 반대 안건 18개 위치 (고정 시드로 고르게 분산)
const pickAgainst = (total: number, n: number) => {
  const set = new Set<number>();
  let k = 0;
  while (set.size < n) {
    const slot = Math.floor(((set.size + random(`a${k}`) * 0.9) / n) * total);
    set.add(Math.min(total - 1, slot));
    k++;
  }
  return [...set].sort((a, b) => a - b);
};

// ── S4 핵심: 점 170개, 18개가 하나씩 반대로 ──
export const DOT_HITS_START = 50; // 장면 내 첫 반대 점 프레임
export const DOT_HITS_END = 210; // 마지막(18번째) 점 = 음악 드롭
export const Dots: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cols = 10;
  const total = DATA.total;
  const against = pickAgainst(total, DATA.against);
  const hitFrame = (i: number) => DOT_HITS_START + Math.round((i / (DATA.against - 1)) ** 1.25 * (DOT_HITS_END - DOT_HITS_START));
  const count = against.filter((_, i) => frame >= hitFrame(i)).length;
  const dropped = frame >= DOT_HITS_END;
  const punch = spring({ frame: frame - DOT_HITS_END, fps, config: { damping: 9, stiffness: 200 } });
  const pct = ((DATA.against / total) * 100).toFixed(1);
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <Camera
        from={0}
        keys={[
          { f: 0, z: 0.92, rx: 22, y: 80 },
          { f: 45, z: 1, rx: 10, y: 20 },
          { f: 180, z: 1.16, rx: 0, rz: -1.5, y: -20 },
          { f: 214, z: 1.02, rx: 0, rz: 0, y: 0 },
        ]}
        shake={0.8}
      >
        <div style={{ position: "absolute", top: 260, left: 90, right: 90 }}>
          <div style={{ fontSize: 50, fontWeight: 800, color: C.white }}>{DATA.quarter}</div>
          <div style={{ fontSize: 32, fontWeight: 500, color: "#ffffffaa", marginTop: 8 }}>대신자산운용 의결권 행사 집계 · 전체 {total}건</div>
          <div style={{ fontSize: 22, fontWeight: 500, color: "#ffffff66", marginTop: 10 }}>{DATA.sourceStats}</div>
        </div>
        <div style={{ position: "absolute", top: 500, left: 247, display: "grid", gridTemplateColumns: `repeat(${cols}, 46px)`, gap: 14 }}>
          {Array.from({ length: total }).map((_, i) => {
            const appear = interpolate(frame - (Math.floor(i / cols) + (i % cols)) * 1.1, [0, 8], [0, 1], clamp);
            const ai = against.indexOf(i);
            const hit = ai >= 0 ? spring({ frame: frame - hitFrame(ai), fps, config: { damping: 8, stiffness: 240 } }) : 0;
            const isHit = ai >= 0 && frame >= hitFrame(ai);
            return (
              <div
                key={i}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  background: isHit ? `linear-gradient(135deg, ${C.teal}, ${C.green})` : C.dot,
                  transform: `scale(${appear * (1 + hit * 0.35 - (isHit ? 0.35 * Math.min(1, (frame - hitFrame(ai)) / 12) : 0))})`,
                  boxShadow: isHit ? `0 0 ${24 * (1 - Math.min(1, (frame - hitFrame(ai)) / 20)) + 10}px ${C.teal}` : "none",
                  opacity: dropped && !isHit ? 0.55 : 1,
                }}
              />
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 247, top: 1565, display: "flex", alignItems: "baseline", gap: 24 }}>
          <span
            style={{
              fontSize: 170,
              fontWeight: 900,
              color: C.green,
              fontVariantNumeric: "tabular-nums",
              letterSpacing: "-0.05em",
              lineHeight: 1,
              transform: `scale(${1 + punch * 0.12 - (dropped ? 0.12 * Math.min(1, (frame - DOT_HITS_END) / 10) : 0)})`,
              display: "inline-block",
              transformOrigin: "left bottom",
            }}
          >
            {count}
          </span>
          <span style={{ fontSize: 64, fontWeight: 800, color: C.white }}>건 반대</span>
          <span style={{ fontSize: 40, fontWeight: 700, color: "#ffffff88", marginLeft: 16, opacity: dropped ? punch : 0 }}>· {pct}%</span>
        </div>
      </Camera>
      <TopBar index={4} total={6} dark tint={C.teal} />
    </AbsoluteFill>
  );
};

// ── S5 기준: 무엇을 보고 결정할까? 주주의 권리 / 기업가치 ──
export const Criteria: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = (delay: number) => spring({ frame: frame - delay, fps, config: { damping: 13, stiffness: 120 } });
  const items = [
    { t: "주주의 권리", s: "주주의 권익을 보호하는가", c: C.navy, d: 22 },
    { t: "기업가치", s: "기업의 내재가치를 높이는가", c: C.tealGreen, d: 40 },
  ];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${C.teal} 0%, ${C.green} 100%)` }}>
      <Camera from={0} keys={[{ f: 0, z: 1.05, rx: -10 }, { f: 120, z: 1, rx: 4, rz: 1 }]}>
        <div style={{ position: "absolute", top: 330, left: 90, right: 90 }}>
          <Kinetic text={"무엇을 보고\n*결정*할까?"} start={0} size={108} color={C.white} accent={C.night} />
          <div style={{ display: "flex", flexDirection: "column", gap: 34, marginTop: 70 }}>
            {items.map((it, i) => {
              const p = card(it.d);
              return (
                <div
                  key={i}
                  style={{
                    background: C.white,
                    borderRadius: 28,
                    padding: "44px 48px",
                    display: "flex",
                    alignItems: "center",
                    gap: 34,
                    transform: `perspective(1200px) rotateX(${(1 - p) * -80}deg) translateY(${(1 - p) * 120}px)`,
                    opacity: Math.min(1, p * 1.5),
                    boxShadow: "0 24px 60px #00000025",
                  }}
                >
                  <LogoMark size={84} color={it.c} assemble={p} spread={14} />
                  <div>
                    <div style={{ fontSize: 66, fontWeight: 900, color: it.c, letterSpacing: "-0.04em" }}>{it.t}</div>
                    <div style={{ fontSize: 36, fontWeight: 500, color: "#4d5358", marginTop: 6 }}>{it.s}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Camera>
      <TopBar index={5} total={6} dark tint={C.white} />
      <Foot text={DATA.sourceCriteria} dark />
    </AbsoluteFill>
  );
};

// ── S6 왜 대신인가 + 아웃트로: 띠가 모이고 로고가 다시 맞물림 ──
export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lockAt = 60;
  const lock = spring({ frame: frame - lockAt, fps, config: { damping: 11, stiffness: 160 } });
  const msgOut = interpolate(frame, [50, 60], [1, 0], clamp);
  const word = interpolate(frame, [lockAt + 8, lockAt + 26], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.2, 1) });
  const cta = interpolate(frame, [lockAt + 24, lockAt + 40], [0, 1], clamp);
    return (
    <AbsoluteFill style={{ background: C.white }}>
      {/* 우하단 브랜드 사선 띠 (레퍼런스 레이아웃: 굵은 45° 띠가 겹쳐 그라데이션) */}
      <AbsoluteFill style={{ overflow: "hidden" }}>
        {STRIPES.map((c, i) => {
          const p = interpolate(frame, [lockAt - 6 + i * 2, lockAt + 14 + i * 2], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 1.1, 0.3, 1) });
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 820 + i * 95,
                top: 1420 - i * 30,
                width: 230,
                height: 1500,
                background: c,
                opacity: 0.96,
                transform: `rotate(45deg) translateY(${(1 - p) * 1600}px)`,
                transformOrigin: "top left",
              }}
            />
          );
        })}
      </AbsoluteFill>
      <Camera from={0} keys={[{ f: 0, z: 1.1 }, { f: 60, z: 1 }, { f: 150, z: 1.04 }]} shake={0.5}>
        <div style={{ position: "absolute", top: 520, left: 90, right: 90, opacity: msgOut }}>
          <Kinetic text={"찬성도, 반대도\n*기준*대로."} start={2} size={112} color={C.ink} accent={C.navy} />
          <div style={{ fontSize: 46, fontWeight: 600, color: "#4d5358", marginTop: 40, lineHeight: 1.45 }}>
            투자자의 표, 기록으로 공개합니다.
          </div>
        </div>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - msgOut }}>
          <div style={{ display: "flex", alignItems: "center", gap: 34, marginTop: -120 }}>
            <div style={{ width: word * 560, overflow: "hidden" }}>
              <Wordmark reveal={word} />
            </div>
            <div style={{ transform: `rotate(${(1 - lock) * 180}deg) scale(${0.6 + 0.4 * lock})` }}>
              <LogoMark size={220} assemble={lock} spread={26} />
            </div>
          </div>
          <div style={{ position: "absolute", top: 1120, left: 90, right: 90, opacity: cta, transform: `translateY(${(1 - cta) * 30}px)` }}>
            <div style={{ fontSize: 38, fontWeight: 600, color: C.ink }}>의결권 행사 기준이 궁금하다면</div>
            <div style={{ height: 2, background: "#00000020", margin: "24px 0" }} />
            <div style={{ fontSize: 44, fontWeight: 800, color: C.navy }}>홈페이지 › 스튜어드십코드</div>
          </div>
        </AbsoluteFill>
      </Camera>
    </AbsoluteFill>
  );
};
