import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { FLOOR, P } from "./theme";

// 플루 캐스팅 시트 — 기본 형태는 모두 플루, 색과 분장만 다르다.
const ROW: { x: number; label: string; el: React.ReactNode }[] = [
  { x: 150, label: "돼지", el: <Mascot x={150} y={FLOOR - 560} h={230} seed={3} color="sky" costume="pig" /> },
  { x: 410, label: "늑대", el: <Mascot x={410} y={FLOOR - 560} h={250} seed={5} color="navy" costume="wolf" sly={0.55} /> },
  { x: 670, label: "가게 주인", el: <Mascot x={670} y={FLOOR - 560} h={230} seed={6} color="steel" costume="pig" apron /> },
  { x: 930, label: "앵커", el: <Mascot x={930} y={FLOOR - 560} h={230} seed={7} color="steel" costume="pig" tie /> },
];
export const CastSheet: React.FC = () => (
  <AbsoluteFill>
    <Backdrop camX={0} zoom={1} />
    {ROW.map((r) => (
      <React.Fragment key={r.label}>
        {r.el}
        <div style={{ position: "absolute", left: r.x - 100, top: FLOOR - 540, width: 200, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 32, color: P.ink }}>{r.label}</div>
      </React.Fragment>
    ))}
    <Mascot x={540} y={FLOOR} h={360} seed={1} color="blue" costume="pig" sash="시장" happy={1} />
    <div style={{ position: "absolute", left: 0, top: 230, width: 1080, textAlign: "center", fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 64, color: P.ink }}>플루 캐스팅</div>
    <PaperGrain />
  </AbsoluteFill>
);
