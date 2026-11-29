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
});

export type TextReelProps = z.infer<typeof textReelSchema>;
export type Scene = z.infer<typeof sceneSchema>;
