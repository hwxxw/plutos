"""플루 마을 홍보 영상용 배경 판 렌더 (구도 14개).
구도마다 두 장: back(하늘·언덕·구름·해) / main(나머지, 투명 배경) + 플루가 설 자리의 화면 좌표(JSON).
캐릭터는 Remotion 에서 애니메이션한다(표정·몸 돌리기·팔).
xvfb-run -a -s "-screen 0 1280x1024x24" python vil_promo.py -- --out <폴더> [--shots S1,S2] [--scale 1.15]"""
import argparse
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from mathutils import Vector  # noqa: E402
import npr2d as N  # noqa: E402
import village_set  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--shots", default="")
ap.add_argument("--scale", type=float, default=1.15)  # 화면보다 조금 크게 → Remotion 에서 밀고 당길 여유
a = ap.parse_args(argv)

FONT = os.path.join(HERE, "assets", "fonts", "Pretendard-Black.otf")
B = {"100": "#E6EEFE", "200": "#CCDCFC", "300": "#A3C1FA", "400": "#6E9EF7", "500": "#3B7DF6", "600": "#0860F4", "700": "#1446BE", "800": "#0F3290", "900": "#0B2268", "w": "#FFFFFF", "paper": "#F3F0E8"}
W, H = int(1080 * a.scale), int(1920 * a.scale)
sc = N.setup(width=W, height=H, frames=1, world=B["paper"], samples=16)
village_set.build(N, FONT, B)

# 플루가 설 자리 (월드 좌표, 발 위치)
HERO = (0.0, -2.6, 0.0)
SPOT = {
    "hero": HERO, "f1": (1.4, -2.2, 0.0), "f2": (-1.6, -1.9, 0.0),
    "p1": (-5.6, -1.1, 0.0), "p2": (4.6, 0.2, 0.0), "p3": (-3.0, 4.6, 0.0), "p4": (2.8, 5.4, 0.0), "p5": (-8.2, 1.6, 0.0),
    "p6": (6.0, -4.2, 0.0), "p7": (-4.6, -5.4, 0.0), "p8": (4.2, -6.4, 0.0), "p9": (-6.8, 6.2, 0.0), "p10": (6.6, 6.6, 0.0),
    "roof": (-3.2, 9.6, 5.05),  # 박공지붕 위(hB2)
    "baker": (8.4, 4.15, 0.0),
    "board1": (-8.5, -2.0, 0.0), "board2": (-8.5, 1.0, 0.0),
    "phone": (3.0, -0.9, 0.0),
    "ring0": (3.0, 0.25, 0.0), "ring1": (4.1, -0.5, 0.0), "ring2": (3.9, -1.75, 0.0), "ring3": (2.1, -1.75, 0.0), "ring4": (1.9, -0.5, 0.0),
    "road0": (-1.0, 9.2, 0.0), "road1": (0.0, 9.4, 0.0), "road2": (1.0, 9.2, 0.0), "road3": (-0.5, 10.6, 0.0), "road4": (0.6, 10.8, 0.0),
}
PLU_H = 1.25

# 구도: (카메라, 바라볼 점, 렌즈 또는 None, 정사영 크기 또는 None)
SHOTS = {
    "S1": ((0, -46, 9), (0, 40, 13), 30, None),  # 하늘을 정면으로(아래 보기 전)
    "S2": ((0, -0.5, 45), (0, -0.49, 0), None, 30),  # 위에서 본 지도
    "S3": ((0.2, -4.6, 3.4), (0, -2.45, 0.7), 30, None),  # 눈 마주침: 위에서 내려다본 플루 클로즈업
    "S4": ((0.1, -8.6, 1.0), (0, -2.2, 0.75), 30, None),  # 친구들 눈높이
    "S5": ((0, -21, 23), (0, 1.5, 0), 34, None),  # 전경 (온 동네)
    "S6": ((-24, -26, 22), (0, 0.5, 0), None, 25),  # 아이소메트릭 (환영 타이틀)
    "S7": ((1.0, -11.0, 0.95), (0, 3, 1.5), 26, None),  # 광장 눈높이 (조용하죠?)
    "S8": ((-2.4, 3.0, 0.5), (-3.2, 9.6, 4.6), 26, None),  # 지붕을 올려다보는 로우 앵글
    "S9": ((-3.0, -0.5, 1.6), (-9.7, -0.5, 1.6), 26, None),  # 게시판 '오늘의 뉴스'
    "S10": ((4.0, 3.2, 1.6), (11, 3.0, 1.9), 30, None),  # 빵집 정면 (동전 세기)
    "S11": ((3.0, -4.4, 5.0), (3.0, -0.8, 0.2), 32, None),  # 작은 화면을 둘러싼 하이 앵글
    "S12": ((-20, -34, 9), (0, 2, 1.5), 52, None),  # 언덕에서 본 원경
    "S13": ((0.5, 26, 2.2), (0, 2, 2.0), 32, None),  # 마을로 들어가는 길
    "S14": ((0.0, 15.5, 1.15), (0, 4, 0.9), 30, None),  # 길 터주기 + 팔로우
}

HIDE = {"S9": ("stall",)}
cam = N.camera((0, -20, 10), (60, 0, 0), lens=35)
back = [o for o in sc.objects if o.name.startswith(village_set.BACK_PREFIX)]
main = [o for o in sc.objects if o.type in ("MESH", "FONT") and o not in back]
os.makedirs(a.out, exist_ok=True)
meta_path = os.path.join(a.out, "shots.json")
meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}


def project(p):
    v = world_to_camera_view(sc, cam, Vector(p))
    return (v.x * W, (1 - v.y) * H, v.z)


names = [s for s in (a.shots.split(",") if a.shots else SHOTS.keys())]
for name in names:
    loc, tgt, lens, ortho = SHOTS[name]
    cam.location = loc
    if ortho:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = ortho
    else:
        cam.data.type = "PERSP"
        cam.data.lens = lens
    N.look_at(cam, tgt)
    bpy.context.view_layer.update()
    anchors = {}
    for k, p in SPOT.items():
        x, y, z = project(p)
        top = p if ortho and cam.rotation_euler.x < 0.05 else (p[0], p[1], p[2] + PLU_H)
        x2, y2, _ = project(top)
        hpx = abs(y - y2) if not (ortho and cam.rotation_euler.x < 0.05) else PLU_H / ortho * H
        if z > 0 and -0.2 * W < x < 1.2 * W and -0.2 * H < y < 1.2 * H:
            anchors[k] = {"x": round(x, 1), "y": round(y, 1), "h": round(hpx, 1)}
    meta[name] = {"w": W, "h": H, "anchors": anchors, "topdown": bool(ortho and cam.rotation_euler.x < 0.05)}
    # 구도마다 카메라 앞을 막는 소품은 숨긴다
    hide = HIDE.get(name, ())
    # 1) 뒤층
    for o in main:
        o.hide_render = True
    for o in back:
        o.hide_render = False
    sc.render.film_transparent = False
    sc.render.image_settings.color_mode = "RGB"
    sc.render.filepath = os.path.join(a.out, f"{name}_back.png")
    t = time.time()
    bpy.ops.render.render(write_still=True)
    # 2) 본층 (투명 배경)
    for o in main:
        o.hide_render = o.name.startswith(hide) if hide else False
    for o in back:
        o.hide_render = True
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.filepath = os.path.join(a.out, f"{name}_main.png")
    bpy.ops.render.render(write_still=True)
    print(f"shot {name} {time.time() - t:.1f}s anchors={len(anchors)}", flush=True)
    json.dump(meta, open(meta_path, "w"), ensure_ascii=False, indent=1)
