import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { FONT_FAMILY } from "../fonts";
import { Mascot } from "./Mascot";
import { Backdrop, PaperGrain } from "./Paper";
import { FLOOR, P } from "./theme";

// 정지 이미지 1장: 실사 컷아웃 + 종이 질감 + 파란 톤. 플루는 한 번만 등장.
const Cut: React.FC<{ src: string; left: number; top: number; w: number; rot?: number; h?: number }> = ({ src, left, top, w, rot = 0, h }) => (
  <div
    style={{
      position: "absolute",
      left,
      top,
      width: w,
      height: h,
      transform: `rotate(${rot}deg)`,
      filter: "drop-shadow(0 14px 18px rgba(12,27,76,0.28)) drop-shadow(0 2px 3px rgba(12,27,76,0.2))",
    }}
  >
    <Img src={staticFile(src)} style={{ width: "100%", height: "auto", display: "block" }} />
  </div>
);

export const BuffettStill: React.FC = () => {
  return (
    <AbsoluteFill>
      <Backdrop camX={0} zoom={1} />

      <div style={{ position: "absolute", left: 76, top: 230, fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 46, color: P.b600 }}>
        투자의 전설
      </div>
      <div
        style={{
          position: "absolute",
          left: 76,
          top: 290,
          fontFamily: FONT_FAMILY,
          fontWeight: 900,
          fontSize: 168,
          letterSpacing: -4,
          lineHeight: 1,
          color: P.ink,
          whiteSpace: "nowrap",
        }}
      >
        워런 버핏
      </div>
      <div style={{ position: "absolute", left: 76, top: 500, fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: 52, color: P.b700, whiteSpace: "nowrap" }}>
        96세의 나이로 별세했습니다
      </div>

      <Cut src="blue/photos/buffett_cut.png" left={540} top={600} w={470} rot={-2} />

      <div style={{ position: "absolute", left: 370, top: 1030, fontFamily: FONT_FAMILY, fontWeight: 900, fontSize: 120, color: P.b600, lineHeight: 1 }}>
        1965
      </div>
      <div style={{ position: "absolute", left: 370, top: 1160, fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: 36, color: P.ink, whiteSpace: "nowrap", lineHeight: 1.35 }}>
        경영난의 섬유회사
        <br />
        버크셔 해서웨이 인수
      </div>

      <Cut src="blue/photos/kiewit_plaza.png" left={90} top={1000} w={240} rot={3} />

      <div style={{ position: "absolute", left: 76, top: 660, fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 46, color: P.ink, lineHeight: 1.35, whiteSpace: "nowrap" }}>
        주가가 아니라
        <br />
        <span style={{ color: P.b600 }}>기업이 벌 돈</span>을 봤다
      </div>

      <div
        style={{
          position: "absolute",
          left: 76,
          top: FLOOR + 60,
          fontFamily: FONT_FAMILY,
          fontWeight: 800,
          fontSize: 52,
          lineHeight: 1.25,
          color: P.cream,
          whiteSpace: "nowrap",
        }}
      >
        여러분은 어떤 투자 원칙을
        <br />
        가지고 계신가요?
      </div>

      <Mascot x={900} y={FLOOR} h={230} seed={6} emote="?" emoteT={20} look={{ x: 0, y: -0.9 }} armRFree={0.8} armLFree={0.8} />

      <div style={{ position: "absolute", left: 76, top: 150, width: 930, fontFamily: FONT_FAMILY, fontWeight: 500, fontSize: 20, color: P.inkSoft, whiteSpace: "nowrap" }}>
        사진: White House (퍼블릭 도메인) · Kiewit Plaza: JonClee86, CC BY-SA 3.0 (Wikimedia Commons)
      </div>
      <div style={{ position: "absolute", left: 76, top: 1550, fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: 30, color: P.b300, whiteSpace: "nowrap" }}>
        더 깊고 쉬운 경제 이야기, 플루를 팔로우해 주세요
      </div>

      <PaperGrain />
    </AbsoluteFill>
  );
};
