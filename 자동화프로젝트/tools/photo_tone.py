"""실사 사진 → '종이에 인쇄해 오려 붙인' 단색(기본 파랑) 톤 컷아웃 PNG.

처리 순서: (배경 제거) → 다각형/사각형 크롭 → 알파 정리 → 색 그라데이션 맵 → 종이 질감 → 흰 종이 테두리.

사용:
  python3 tools/photo_tone.py IN OUT [--rembg] [--poly "x,y x,y ..."] [--crop x0,y0,x1,y1]
                       [--border 12] [--max 1000] [--gamma 1.0] [--palette blue|purple|green]
배경 제거(--rembg)는 `pip install rembg` 가 필요하다(isnet-general-use 모델).
"""
import argparse

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PALETTES = {
    # 어두운 곳 → 밝은 곳. 레퍼런스처럼 단일 색상의 명도 단계만 사용한다.
    # remotion/src/blue/theme.ts 의 P 팔레트(ink → b800 → b600 → b300 → paperHi)
    "blue": [(0.00, "#0A1A4A"), (0.30, "#0F3290"), (0.56, "#3B7DF6"), (0.80, "#A3C1FA"), (1.00, "#FAF8F3")],
    "purple": [(0.00, "#1a0d2e"), (0.28, "#40216a"), (0.52, "#7348ad"), (0.76, "#b597e0"), (1.00, "#f6f1fb")],
    # 돈/가격 강조용 보조 팔레트
    "green": [(0.00, "#123016"), (0.35, "#2f6b2a"), (0.65, "#6fb84f"), (0.85, "#b6e58f"), (1.00, "#f3fbe9")],
}


def hex2rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)


def gradient_map(lum, stops):
    pos = np.array([p for p, _ in stops], dtype=np.float32)
    cols = np.stack([hex2rgb(c) for _, c in stops])
    out = np.zeros(lum.shape + (3,), dtype=np.float32)
    for ch in range(3):
        out[..., ch] = np.interp(lum, pos, cols[:, ch])
    return out


def paper_noise(h, w, seed=7):
    rng = np.random.default_rng(seed)
    fine = rng.normal(0, 1, (h, w)).astype(np.float32)
    fine = np.array(Image.fromarray(((fine * 18) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)),
                    dtype=np.float32) / 255 - 0.5
    # 종이 섬유: 길쭉하게 흐린 노이즈
    fib = rng.normal(0, 1, (h // 4 + 1, w // 4 + 1)).astype(np.float32)
    fib = Image.fromarray(((fib * 40) + 128).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    fib = np.array(fib.filter(ImageFilter.GaussianBlur(2)), dtype=np.float32) / 255 - 0.5
    return fine * 0.9 + fib * 0.6


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inp")
    ap.add_argument("out")
    ap.add_argument("--rembg", action="store_true")
    ap.add_argument("--poly")
    ap.add_argument("--crop")
    ap.add_argument("--border", type=int, default=12)
    ap.add_argument("--max", type=int, default=1000)
    ap.add_argument("--gamma", type=float, default=1.0)
    ap.add_argument("--palette", default="blue")
    a = ap.parse_args()

    im = Image.open(a.inp).convert("RGBA")
    if a.rembg:
        from rembg import new_session, remove
        im = remove(im.convert("RGB"), session=new_session("isnet-general-use"))

    if a.poly:
        pts = [tuple(map(float, p.split(","))) for p in a.poly.split()]
        mask = Image.new("L", im.size, 0)
        ImageDraw.Draw(mask).polygon(pts, fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(1.2))
        alpha = np.minimum(np.array(im.getchannel("A")), np.array(mask))
        im.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    if a.crop:
        im = im.crop(tuple(map(int, a.crop.split(","))))

    # 알파 정리: 반투명 잔상 제거 후 가장자리를 살짝 부드럽게
    al = np.array(im.getchannel("A"), dtype=np.float32) / 255
    al = np.clip((al - 0.35) / 0.3, 0, 1)
    im.putalpha(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7)))
    bbox = im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
    im = im.crop(bbox)

    pad = a.border + 4
    W, H = im.size
    scale = min(1.0, (a.max - 2 * pad) / max(W, H))
    if scale < 1:
        im = im.resize((round(W * scale), round(H * scale)), Image.LANCZOS)
    canvas = Image.new("RGBA", (im.size[0] + 2 * pad, im.size[1] + 2 * pad), (0, 0, 0, 0))
    canvas.paste(im, (pad, pad))
    arr = np.array(canvas, dtype=np.float32)
    rgb, al = arr[..., :3], arr[..., 3] / 255
    h, w = al.shape

    lum = (0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]) / 255
    sel = lum[al > 0.5]
    lo, hi = np.percentile(sel, 1.5), np.percentile(sel, 98.5)
    lum = np.clip((lum - lo) / max(hi - lo, 1e-3), 0, 1) ** a.gamma
    col = gradient_map(lum, PALETTES[a.palette])

    noise = paper_noise(h, w)
    col = col * (1 + noise[..., None] * 0.16)

    # 흰 종이 테두리(가위로 오린 느낌): 알파를 팽창시켜 크림색 종이를 깐다
    big = Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(a.border * 2 + 1 if a.border else 1))
    big = np.array(big.filter(ImageFilter.GaussianBlur(1.0)), dtype=np.float32) / 255
    paper = hex2rgb("#FAF8F3")[None, None, :] * (1 + noise[..., None] * 0.10)
    out_rgb = paper * (1 - al[..., None]) + col * al[..., None]
    out_a = np.maximum(big, al)
    out = np.dstack([out_rgb.clip(0, 255), out_a * 255]).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(a.out, optimize=True)
    print(a.out, out.shape[1], "x", out.shape[0])


if __name__ == "__main__":
    main()
