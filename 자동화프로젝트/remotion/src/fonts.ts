import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const FONT_FAMILY = "Pretendard";

// Pretendard (SIL OFL 1.1) — public/fonts 에 포함됨
export const fontsLoaded = Promise.all(
  (
    [
      ["Medium", "500"],
      ["Bold", "700"],
      ["Black", "900"],
    ] as const
  ).map(([name, weight]) =>
    loadFont({
      family: FONT_FAMILY,
      url: staticFile(`fonts/Pretendard-${name}.woff2`),
      weight,
    }),
  ),
);
