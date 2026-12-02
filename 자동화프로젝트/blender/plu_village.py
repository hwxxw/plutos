"""플루 마을 세트 (외곽선 없음, 면마다 단색 = 2D 그림체). 여러 구도에서 사진을 찍는다.
xvfb-run -a -s "-screen 0 1280x1024x24" python plu_village.py -- --out <폴더> [--shots A,B,C] [--scale 1]"""
import argparse
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402
import npr2d as N  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--shots", default="A,B,C,D,E,F")
ap.add_argument("--scale", type=float, default=1.0)
a = ap.parse_args(argv)

FONT = os.path.join(HERE, "assets", "fonts", "Pretendard-Black.otf")
PLU = os.path.join(HERE, "assets", "plu")
B = {"100": "#E6EEFE", "200": "#CCDCFC", "300": "#A3C1FA", "400": "#6E9EF7", "500": "#3B7DF6", "600": "#0860F4", "700": "#1446BE", "800": "#0F3290", "900": "#0B2268", "w": "#FFFFFF", "paper": "#F3F0E8"}

sc = N.setup(width=int(1080 * a.scale), height=int(1920 * a.scale), frames=1, world=B["paper"], samples=16)
T = N.toon


import village_set  # noqa: E402

village_set.build(N, FONT, B)


# ── 카메라 + 마을 플루들 (2D 그림을 세움) ───────────────────────
cam = N.camera((0, -26, 16), (60, 0, 0), lens=40)
SPR = []
SPOTS = [
    (0.0, -2.6, 0), (1.4, -2.2, 1), (-1.6, -1.9, 2), (-5.6, -1.1, 3), (4.6, 0.2, 4),
    (8.4, 3.0, 5), (-3.0, 4.6, 6), (2.8, 5.4, 7), (-8.2, 1.6, 8), (6.0, -4.2, 9),
    (0.7, -7.0, 0), (-2.3, -6.2, 4),
]
# 앞쪽 소품 (눈높이 샷의 앞 층)
N.cyl("potF", 0.4, 0.55, (-1.6, -8.2, 0.28), T(B["800"]), r2=0.48)
for k in range(4):
    N.ball(f"flowerF{k}", 0.18, (-1.85 + k * 0.17, -8.2, 0.66 + (k % 2) * 0.1), T(B["w"] if k % 2 else B["300"]))
N.box("benchF", (1.8, 0.55, 0.12), (2.6, -8.0, 0.5), T(B["700"]))
N.box("benchFb", (1.8, 0.1, 0.5), (2.6, -7.75, 0.8), T(B["700"]))
for i, (x, y, k) in enumerate(SPOTS):
    SPR.append(N.cutout(f"plu{i}", os.path.join(PLU, f"plu_{k}.png"), 1.25, (x, y, 0.0), cam))
    sh = N.cyl(f"plush{i}", 0.38, 0.01, (x, y, 0.09), N.flat("#BCCDEC"), seg=24)
    sh.scale = (1, 0.55, 1)

SHOTS = {
    # 이름: (카메라 위치, 바라볼 점, 렌즈, 정사영 크기)
    "A": ((0, -21, 23), (0, 1.5, 0), 34, None),  # 하늘에서 본 전경
    "B": ((-24, -26, 22), (0, 0.5, 0), None, 25),  # 아이소메트릭(정사영)
    "C": ((1.0, -11.0, 0.95), (0, 3, 1.5), 26, None),  # 광장 눈높이
    "D": ((0, 0.5, 45), (0, 0.51, 0), None, 30),  # 위에서 본 지도
    "E": ((4.0, 3.2, 1.6), (11, 3.0, 2.0), 30, None),  # 빵집 정면
    "F": ((0.5, 24, 2.2), (0, 2, 2.2), 32, None),  # 마을 밖 길에서 돌아봄
}
os.makedirs(a.out, exist_ok=True)
for name in a.shots.split(","):
    loc, tgt, lens, ortho = SHOTS[name]
    cam.location = loc
    if ortho:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = ortho
    else:
        cam.data.type = "PERSP"
        cam.data.lens = lens
    N.look_at(cam, tgt)
    # 위에서 본 지도: 플루를 바닥에 눕혀 위를 보게 (머리는 화면 위쪽)
    for o in SPR:
        o.constraints[0].mute = name == "D"
        o.rotation_euler = (-math.pi / 2, 0, 0) if name == "D" else (0, 0, 0)
        o.location.z = 0.2 if name == "D" else 0.0
    bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(a.out, f"village_{name}.png")
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"shot {name} {time.time() - t:.1f}s", flush=True)
