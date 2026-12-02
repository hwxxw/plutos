import { z } from "zod";
import { zColor } from "@remotion/zod-types";

export const sceneSchema = z.object({
  kicker: z.string().optional(), // 작은 윗줄 (예: "PROBLEM")
  headline: z.string(), // 큰 문구. 줄바꿈은 \n
  sub: z.string().optional(), // 보조 문구
});

export const textReelSchema = z.object({
  brand: z.string(),
  accent: zColor(),
  background: zColor(),
  foreground: zColor(),
  sceneSeconds: z.number().min(1).max(10),
  scenes: z.array(sceneSchema).min(1),
  cta: z.object({
    headline: z.string(),
    sub: z.string().optional(),
  }),
  music: z.string().optional(), // public/ 기준 경로 (예: "music/bgm.mp3")
  // GL 전환효과 이름 목록 (gl-transitions, 예: ["Shatter","InkBleed"]). 장면 사이마다 순서대로 사용.
  // 비우면 기본 slide/fade. 렌더 시 --gl=swangle(GPU 없음) 또는 --gl=angle 필요.
  glTransitions: z.array(z.string()).optional(),
  transitionFrames: z.number().min(4).max(60).optional(), // 전환 길이(프레임), 기본 12
  sfx: z.boolean().optional(), // 장면 전환마다 whoosh, CTA 에 pop 효과음 (public/sfx/*.wav)
});

export type TextReelProps = z.infer<typeof textReelSchema>;
export type Scene = z.infer<typeof sceneSchema>;
