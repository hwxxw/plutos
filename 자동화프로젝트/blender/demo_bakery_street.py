"""데모 샷: 3D 레이아웃 + 2D 그림체 + 2D 플루.
xvfb-run -a -s "-screen 0 1280x1024x24" python demo_bakery_street.py -- --sprite <첫PNG> --out <폴더> [--frames 1,60] [--scale 1]"""
import argparse
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import npr2d as N  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--sprite", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--frames", default="")
ap.add_argument("--scale", type=float, default=1.0)
a = ap.parse_args(argv)

FR = 120
sc = N.setup(width=int(1080 * a.scale), height=int(1920 * a.scale), frames=FR, world="#EEF3FC")

# 땅: 차도(뒤) + 인도(앞)
N.ground(80, N.toon("#CCDCFC"))
N.box("road", (60, 4, 0.04), (0, 7.5, 0.02), N.toon("#A3C1FA"))
for i in range(12):
    N.box(f"lane{i}", (1.2, 0.18, 0.02), (-14 + i * 2.6, 7.5, 0.05), N.flat("#FFFFFF"), lineart=False)
N.box("curb", (60, 0.35, 0.18), (0, 5.3, 0.09), N.toon("#E6EEFE"))
# 인도 보도블록 줄 (바닥 깊이감)
for i in range(9):
    N.box(f"tile{i}", (24, 0.04, 0.012), (0, -4.2 + i * 0.9, 0.006), N.flat("#B8CCF6"), lineart=False)
for i in range(16):
    N.box(f"tilev{i}", (0.04, 9, 0.012), (-8 + i * 1.1, 0.0, 0.007), N.flat("#B8CCF6"), lineart=False)

# 뒤층: 먼 마을 (옅게 = 대기 원근)
for i in range(10):
    h = 3 + (i * 7 % 4) * 1.1
    col = N.layer_tint("#6E9EF7" if i % 2 else "#A3C1FA", 1.0)
    N.box(f"far{i}", (2.6, 2.2, h), (-12 + i * 2.8, 17, h / 2), N.toon(col))

# 중간층: 빵집과 이웃 가게 (인도 뒤쪽 y=3)
N.box("shopL", (3.2, 2.4, 3.6), (-3.8, 3.4, 1.8), N.toon("#CCDCFC"))
N.box("shopR", (3.0, 2.4, 4.2), (4.0, 3.4, 2.1), N.toon("#A3C1FA"))
N.box("bakery", (4.2, 2.4, 3.4), (0.2, 3.4, 1.7), N.toon("#FFFFFF"), bevel=0.04)
N.box("awning", (4.6, 1.2, 0.18), (0.2, 1.9, 2.75), N.toon("#0860F4"), rot=(math.radians(-18), 0, 0))
for k in range(8):
    N.cyl(f"scal{k}", 0.29, 0.14, (-1.9 + k * 0.58, 1.33, 2.47), N.toon("#3B7DF6" if k % 2 else "#0860F4"), rot=(math.radians(90), 0, 0), seg=16)
N.box("window", (2.6, 0.06, 1.3), (0.6, 2.17, 1.25), N.flat("#E6EEFE"))
for k in range(3):
    N.ball(f"bread{k}", 0.32, (-0.15 + k * 0.75, 2.12, 0.95), N.toon("#6E9EF7"), scale=(1.3, 0.6, 0.75))
N.box("door", (0.9, 0.08, 1.9), (-1.2, 2.17, 0.95), N.toon("#1446BE"))
N.box("sign", (1.8, 0.12, 0.5), (0.2, 2.1, 3.25), N.toon("#0B2268"))

# 앞층: 가로등과 덤불 (가까울수록 진하게, 카메라 쪽)
N.cyl("lamp", 0.07, 4.6, (-2.6, -1.6, 2.3), N.toon("#0F3290"))
N.ball("lampHead", 0.24, (-2.6, -1.6, 4.7), N.toon("#FFFFFF"))
for k, (x, r) in enumerate(((1.6, 0.42), (2.05, 0.34), (1.25, 0.3))):
    N.ball(f"bush{k}", r, (x, -1.9 - k * 0.15, r * 0.7), N.toon("#1446BE"))

cam = N.camera((-1.2, -6.2, 1.25), (84, 0, 0), lens=30)

# 2D 플루: 옆모습으로 걸어와(1~60) 가게 앞에서 정면으로 돌아섬(61~)
plu, shadow = N.sprite("plu", a.sprite, 120, 1.55, (-2.6, 0.2, 0), cam)


def plu_x(f):
    return -2.6 + 3.0 * min(1.0, (f - 1) / 59)


N.key_path(plu, FR, lambda f: (plu_x(f), 0.2, 0))
N.key_path(shadow, FR, lambda f: (plu_x(f), 0.2, 0.012))
# 카메라: 플루를 따라 오른쪽으로, 2프레임마다 끊어서
N.stepped_camera(cam, lambda f: (-1.2 + 1.6 * min(1.0, (f - 1) / 70), -6.2 + 0.5 * (f / FR), 1.25), FR, step=2)

line = N.lineart(color="#0A1A4A", radius=0.011)

frames = [int(x) for x in a.frames.split(",")] if a.frames else list(range(1, FR + 1))
N.render_passes(frames, a.out, [plu], line)
