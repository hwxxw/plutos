"""플루 2D 벡터 모션그래픽 엔진 (Blender 5.3, Python).
- 화면: 1080x1920 세로, 정사영 카메라가 위(-Z)를 내려다봄. 좌표는 화면 px (x 오른쪽, y 아래) → 블렌더 단위 = px/100.
- 렌더: Workbench 평면(FLAT) + 재질색 → 외곽선 없는 단색 벡터 그림(2D). 빠르다.
- 도형: 커브(2D, 채움) / 선(커브 bevel) / 글자(Pretendard).
- 움직임: 키프레임 보간 BACK(오버슈트)·ELASTIC(탄성)·BEZIER(가감속).
- 캐릭터 Plu: 기존 플루 몸 윤곽 그대로, 눈·깜빡임·입·고무호스 팔(늘어남 없음, 손가락 없음, 기본은 두 팔 쭉 내림)·꼭지 흔들림·걷기·몸 돌리기.
"""
import math
import os

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "assets", "fonts", "Pretendard-Black.otf")
U = 0.01  # px → 블렌더 단위

P = {
    "paper": "#F3F0E8", "paperHi": "#FAF8F3", "cream": "#FDF8EE", "ink": "#0A1A4A", "floor": "#0C1B4C",
    "b900": "#0B2268", "b800": "#0F3290", "b700": "#1446BE", "b600": "#0860F4", "b500": "#3B7DF6",
    "b400": "#6E9EF7", "b300": "#A3C1FA", "b200": "#CCDCFC", "b100": "#E6EEFE", "white": "#FFFFFF",
}
CAST = {
    "blue": {"body": "#0860F4", "dark": "#0645B5"},
    "sky": {"body": "#62A4FF", "dark": "#3A82EE"},
    "indigo": {"body": "#243496", "dark": "#15206A"},
    "steel": {"body": "#5E78C4", "dark": "#3F5AA6"},
    "navy": {"body": "#18225E", "dark": "#0A1035"},
}


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


def W(x, y, z=0.0):
    return Vector((x * U, -y * U, z))


# ── 장면 ──────────────────────────────────────────────────
def setup(frames, fps=30, bg="#F3F0E8", width=1080, height=1920, aa="16"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "FLAT"
    sc.display.shading.color_type = "MATERIAL"
    sc.display.shading.show_object_outline = False
    sc.display.render_aa = aa
    sc.render.resolution_x, sc.render.resolution_y = width, height
    sc.render.fps = fps
    sc.frame_start, sc.frame_end = 0, frames - 1
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    w = bpy.data.worlds.new("w")
    w.color = lin(bg)[:3]
    sc.world = w
    cd = bpy.data.cameras.new("cam")
    cd.type = "ORTHO"
    cd.sensor_fit = "VERTICAL"
    cd.ortho_scale = height * U
    cd.clip_start, cd.clip_end = 0.01, 100
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    cam.location = (width / 2 * U, -height / 2 * U, 50)
    sc.camera = cam
    return sc, cam


_mats = {}


def mat(color):
    if color in _mats:
        return _mats[color]
    m = bpy.data.materials.new(color)
    m.diffuse_color = lin(color)
    _mats[color] = m
    return m


def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent:
        o.parent = parent
    return o


def empty(name, x=0, y=0, z=0, parent=None):
    o = bpy.data.objects.new(name, None)
    link(o, parent)
    o.location = W(x, y, z) if parent is None else Vector((x, y, z))
    return o


def _curve(name, pts, color, closed=True, fill=True, width=0.0):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH" if fill else "NONE"
    if width:
        cu.bevel_depth = width / 2
        cu.bevel_resolution = 3
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, (x, y) in zip(sp.points, pts):
        p.co = (x, y, 0, 1)
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu)
    o.data.materials.append(mat(color))
    return o


def shape(name, pts_px, color, z=0.0, parent=None, local=False, closed=True, fill=True, width=0.0):
    """pts_px: 화면 px (local=True 면 부모 좌표계 그대로)."""
    pts = pts_px if local else [(x * U, -y * U) for x, y in pts_px]
    o = _curve(name, pts, color, closed, fill, width * (1 if local else U))
    link(o, parent)
    o.location.z = z
    return o


def ellipse_pts(cx, cy, rx, ry, n=48):
    return [(cx + rx * math.cos(2 * math.pi * i / n), cy + ry * math.sin(2 * math.pi * i / n)) for i in range(n)]


def rrect_pts(x, y, w, h, r, n=8):
    r = min(r, w / 2, h / 2)
    pts = []
    for cx, cy, a0 in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def rect(name, x, y, w, h, color, z=0.0, r=0.0, parent=None):
    """x,y = 왼쪽 위 (화면 px). 원점은 상자 가운데."""
    o = shape(name, [(px - w / 2, py - h / 2) for px, py in (rrect_pts(0, 0, w, h, r) if r else [(0, 0), (w, 0), (w, h), (0, h)])], color, z, parent=None)
    o.location = W(x + w / 2, y + h / 2, z)
    if parent:
        o.parent = parent
    return o


def circle(name, cx, cy, r, color, z=0.0, ry=None):
    o = shape(name, ellipse_pts(0, 0, r, ry or r), color, z)
    o.location = W(cx, cy, z)
    return o


def text(name, body, size, x, y, color, z=0.5, align="CENTER"):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    cu.size = size * U
    cu.align_x = align
    cu.align_y = "CENTER"
    o = bpy.data.objects.new(name, cu)
    o.data.materials.append(mat(color))
    link(o)
    o.location = W(x, y, z)
    return o


def pill(name, body, size, x, y, bg, fg, z=0.6):
    """알약 태그. 반환: 루트 empty(가운데)."""
    root = empty(name, x, y, z)
    t = text(name + "_t", body, size, 0, 0, fg, 0)
    t.parent = root
    t.location = (0, -size * 0.05 * U, 0.02)
    bpy.context.view_layer.update()
    w = t.dimensions.x / U + size * 1.3
    h = size * 1.5
    b = shape(name + "_b", rrect_pts(-w / 2, -h / 2, w, h, h / 2), bg, 0)
    b.parent = root
    b.location = (0, 0, 0)
    return root


# ── 키프레임 ────────────────────────────────────────────────
def fcurves(idb):
    ad = idb.animation_data
    if not ad or not ad.action:
        return []
    act = ad.action
    if hasattr(act, "fcurves") and len(getattr(act, "fcurves", [])):
        return list(act.fcurves)
    out = []
    for layer in getattr(act, "layers", []):
        for strip in layer.strips:
            for bag in strip.channelbags:
                out.extend(bag.fcurves)
    return out


def key(obj, f, interp="BEZIER", easing="AUTO", **vals):
    """key(obj, 30, 'BACK', 'EASE_OUT', location=(...), scale=(...))"""
    for k, v in vals.items():
        if k in ("x", "y"):
            loc = obj.location.copy()
            if k == "x":
                loc.x = v * U
            else:
                loc.y = -v * U
            obj.location = loc
            obj.keyframe_insert("location", frame=f)
            continue
        if k == "s":
            obj.scale = (v, v, v) if not isinstance(v, (tuple, list)) else v
            obj.keyframe_insert("scale", frame=f)
            continue
        if k == "rot":
            obj.rotation_euler = (0, 0, math.radians(v))
            obj.keyframe_insert("rotation_euler", frame=f)
            continue
        setattr(obj, k, v)
        obj.keyframe_insert(k, frame=f)
    for fc in fcurves(obj):
        for kp in fc.keyframe_points:
            if abs(kp.co.x - f) < 0.01:
                kp.interpolation = interp
                kp.easing = easing


def pop_in(obj, f, dur=12, s=1.0, interp="BACK"):
    """크기 0 → s (오버슈트)."""
    key(obj, f, "BEZIER", s=0.001)
    key(obj, f + 1, interp, "EASE_OUT", s=0.001)
    key(obj, f + dur, "BEZIER", s=s)


def pop_out(obj, f, dur=8):
    key(obj, f, "BEZIER", s=obj.scale.x if obj.scale.x > 0.01 else 1.0)
    key(obj, f + dur, "BEZIER", s=0.001)


def hide_until(obj, f):
    key(obj, 0, "CONSTANT", s=0.001)
    key(obj, f, "CONSTANT", s=1.0)


# ── 플루 (2D 벡터) ──────────────────────────────────────────
BODY_PTS = [[788, 24], [795, 48], [790, 72], [783, 96], [777, 120], [772, 144], [768, 168], [766, 192], [766, 216], [768, 240], [772, 264], [778, 288], [786, 312], [797, 336], [809, 360], [822, 384], [835, 408], [847, 432], [859, 456], [868, 480], [876, 504], [883, 528], [887, 552], [891, 576], [892, 600], [892, 624], [892, 648], [892, 672], [892, 696], [892, 720], [889, 744], [884, 768], [877, 792], [869, 816], [858, 840], [846, 864], [831, 888], [815, 912], [797, 936], [774, 960], [748, 984], [716, 1008], [672, 1032], [551, 1050], [481, 1050], [345, 1032], [301, 1008], [266, 984], [239, 960], [217, 936], [199, 912], [184, 888], [171, 864], [160, 840], [152, 816], [144, 792], [144, 768], [144, 744], [144, 720], [140, 696], [138, 672], [138, 648], [142, 624], [147, 600], [154, 576], [163, 552], [174, 528], [186, 504], [200, 480], [216, 456], [234, 432], [254, 408], [276, 384], [301, 360], [329, 336], [359, 312], [393, 288], [430, 264], [470, 240], [512, 216], [555, 192], [598, 168], [638, 144], [674, 120], [705, 96], [730, 72], [750, 48], [774, 24]]
AX, AY = 527, 1148  # 발 기준점(캔버스)
EYES = [(370, 557, 106, 108, 40), (687, 515, 102, 104, 39)]
SHOULDER = {"R": (808, 690), "L": (248, 760)}
ARM_L = 210  # 팔 길이(캔버스) — 늘어나지 않음


def body_span(cy):
    """캔버스 y 에서 몸 윤곽의 (왼쪽x, 오른쪽x), 캔버스 좌표."""
    xs = []
    for (x1, y1), (x2, y2) in zip(BODY_PTS, BODY_PTS[1:] + BODY_PTS[:1]):
        if (y1 - cy) * (y2 - cy) <= 0 and y1 != y2:
            t = (cy - y1) / (y2 - y1)
            xs.append(x1 + t * (x2 - x1))
    return (min(xs), max(xs)) if xs else (AX - 300, AX + 300)


def C(x, y):
    """캔버스 → 플루 로컬(위가 +y)."""
    return (x - AX, AY - y)


class Plu:
    def __init__(self, name, x, y, h, color="blue", z=1.0, seed=0):
        self.name, self.h, self.seed = name, h, seed
        self.col = CAST[color]
        k = h / 1125 * U
        self.root = empty(name, x, y, z)
        self.root.scale = (k, k, 1)
        self.base = (x, y)
        # 그림자
        self.shadow = shape(name + "_sh", ellipse_pts(0, 0, 330, 40), "#D9D6CC", -0.05, parent=self.root, local=True)
        self.shadow.location = (0, -8, -0.05)
        # 다리(발)
        self.feet = []
        for sx in (-1, 1):
            f_ = shape(name + f"_foot{sx}", ellipse_pts(0, 0, 105, 46), self.col["body"], 0.0, parent=self.root, local=True)
            f_.location = (sx * 112, 40, -0.01)
            self.feet.append(f_)
            leg = shape(name + f"_leg{sx}", [(sx * 96, 130), (sx * 110, 40)], self.col["body"], -0.01, parent=self.root, local=True, closed=False, fill=False, width=95)
            leg.location = (0, 0, -0.01)
        # 몸 (꼭지 흔들림 셰이프키)
        pts = [C(x_, y_) for x_, y_ in BODY_PTS]
        self.body = shape(name + "_body", pts, self.col["body"], 0.0, parent=self.root, local=True)
        self.body.location = (0, 0, 0)
        self.body.shape_key_add(name="Basis")
        for nm, sx in (("L", -1), ("R", 1)):
            kb = self.body.shape_key_add(name=nm)
            for i, (bx, by) in enumerate(BODY_PTS):
                t = max(0.0, (300 - by) / 300) ** 1.6
                kb.data[i].co = Vector((bx - AX + sx * 70 * t, AY - by, 0))
        # 얼굴
        self.face = empty(name + "_face", 0, 0, 0.03, parent=self.root)
        self.eyes, self.pupils = [], []
        for i, (cx, cy, rx, ry, pr) in enumerate(EYES):
            e = empty(name + f"_eye{i}", *C(cx, cy), 0, parent=self.face)
            w = shape(name + f"_ew{i}", ellipse_pts(0, 0, rx, ry), P["cream"], 0, parent=e, local=True)
            p = shape(name + f"_ep{i}", ellipse_pts(0, 0, pr, pr), self.col["body"], 0.01, parent=e, local=True)
            w.location = (0, 0, 0)
            p.location = (0, 0, 0.01)
            self.eyes.append(e)
            self.pupils.append(p)
        mx, my = C(530, 735)
        self.mouth = empty(name + "_mouth", mx, my, 0.01, parent=self.face)
        arc = [(-120 + 240 * i / 24, -40 + 72 * ((-120 + 240 * i / 24) / 120) ** 2) for i in range(25)]
        self.smile = shape(name + "_smile", arc, P["cream"], 0, parent=self.mouth, local=True, closed=False, fill=False, width=58)
        self.smile.location = (0, 0, 0)
        # 기준 디자인: 입이 살짝 기울어 오른쪽 끝이 위로 올라감 (비대칭)
        self.smile.rotation_euler = (0, 0, math.radians(6))
        # 입 끝을 둥글게: 굵기 반지름의 원을 양 끝에 얹는다 (플루 기준 디자인은 둥근 끝)
        for ex in (-120, 120):
            cap = shape(name + f"_cap{ex}", ellipse_pts(0, 0, 29, 29, 32), P["cream"], 0.0, parent=self.smile, local=True)
            cap.location = (ex, 32, 0)
        self.omouth = shape(name + "_o", ellipse_pts(0, 0, 50, 64), P["ink"], 0.01, parent=self.mouth, local=True)
        self.omouth.location = (0, -20, 0.01)
        # 팔(고무호스): 점 8개 폴리 커브 + 둥근 손
        self.arms, self.hands = {}, {}
        for sd in ("L", "R"):
            sx, sy = C(*SHOULDER[sd])
            pts = [(sx, sy - i * 25) for i in range(8)]
            a = shape(name + f"_arm{sd}", pts, self.col["body"], -0.02, parent=self.root, local=True, closed=False, fill=False, width=100)
            a.location = (0, 0, -0.02)
            hnd = shape(name + f"_hand{sd}", ellipse_pts(0, 0, 62, 56), self.col["body"], -0.02, parent=self.root, local=True)
            self.arms[sd], self.hands[sd] = a, hnd

    # 손 목표 → 팔 곡선(2관절 IK, 늘어남 없음)
    def _arm(self, sd, tx, ty, f, front):
        sx, sy = C(*SHOULDER[sd])
        out = 1 if sd == "R" else -1
        hx, hy = sx + out * tx * ARM_L, sy + ty * ARM_L
        dx, dy = hx - sx, hy - sy
        d = math.hypot(dx, dy) or 1
        if d > ARM_L * 0.98:
            dx, dy = dx * ARM_L * 0.98 / d, dy * ARM_L * 0.98 / d
            d = ARM_L * 0.98
        hx, hy = sx + dx, sy + dy
        a = ARM_L / 2
        hgt = math.sqrt(max(0, a * a - (d / 2) ** 2)) * 0.85
        px, py = -dy / d, dx / d
        if px * out - py * 0.6 < 0:
            px, py = -px, -py
        mx, my = (sx + hx) / 2, (sy + hy) / 2
        ex, ey = mx + px * hgt, my + py * hgt
        cx, cy = 2 * ex - mx, 2 * ey - my
        arm = self.arms[sd]
        for i, p in enumerate(arm.data.splines[0].points):
            t = i / 7
            x = (1 - t) ** 2 * sx + 2 * (1 - t) * t * cx + t * t * hx
            y = (1 - t) ** 2 * sy + 2 * (1 - t) * t * cy + t * t * hy
            p.co = (x, y, 0, 1)
            p.keyframe_insert("co", frame=f)
        self.hands[sd].location = (hx, hy, 0.02 if front else -0.02)
        self.hands[sd].keyframe_insert("location", frame=f)
        arm.location.z = 0.02 if front else -0.02
        arm.keyframe_insert("location", index=2, frame=f)

    def pose(self, f, x=None, y=None, look=(0.0, -0.2), mood="smile", hop=0.0, walk=0.0, turn=0.0,
             handR=None, handL=None, armsUp=0.0, wave=0.0, tilt=0.0, squash=0.0, wide=0.0, blink=True):
        t = f / 30 + self.seed * 1.7
        bx, by = (self.base[0] if x is None else x), (self.base[1] if y is None else y)
        wp = f * 0.42 + self.seed
        bob = abs(math.sin(wp)) * 18 * walk
        breathe = 1 + math.sin(t * 2.4) * 0.015
        self.root.location = W(bx, by - hop - bob * (self.h / 1125), self.root.location.z)
        self.root.keyframe_insert("location", frame=f)
        self.root.rotation_euler = (0, 0, math.radians(-tilt + math.sin(t * 1.3) * 1.5 + walk * math.sin(wp) * 2.5))
        self.root.keyframe_insert("rotation_euler", frame=f)
        k = self.h / 1125 * U
        sq = (1 + squash) * breathe
        self.root.scale = (k * (1 - 0.06 * abs(turn)), k * sq, 1)
        self.root.keyframe_insert("scale", frame=f)
        sw = math.sin(t * 2.6) * 0.8 + math.sin(t * 4.1) * 0.25 - turn * 0.6 - walk * math.sin(wp - 0.8) * 0.4
        kb = self.body.data.shape_keys.key_blocks
        kb["L"].value, kb["R"].value = max(0.0, -sw), max(0.0, sw)
        kb["L"].keyframe_insert("value", frame=f)
        kb["R"].keyframe_insert("value", frame=f)
        # 걷기: 발
        for i, ft in enumerate(self.feet):
            ph = math.sin(wp) * (1 if i else -1)
            ft.location = ((-1 if i == 0 else 1) * 112 + turn * 60, 40 + max(0.0, ph) * 40 * walk, -0.01)
            ft.keyframe_insert("location", frame=f)
        # 얼굴: 몸 돌리기 = 눈·입이 옆으로 미끄러지고 먼 쪽 눈은 줄어듦
        self.face.location = (0, 0, 0.03)
        self.face.keyframe_insert("location", frame=f)
        # 마스킹: 눈은 몸 윤곽 안에만 머문다 (옆모습에서 몸 밖으로 튀어나가지 않게 클램프)
        for i, e in enumerate(self.eyes):
            cx, cy, rx, ry, pr = EYES[i]
            L_, R_ = body_span(cy)
            base = C(cx, cy)[0]
            lo, hi = (L_ - AX) + rx * 0.8, (R_ - AX) - rx * 0.8
            e.location = (min(max(base + turn * 95, lo), hi), C(cx, cy)[1], 0)
            e.keyframe_insert("location", frame=f)
        bl = 1.0
        if blink and ((t * 30) % 97) < 4:
            bl = 0.1
        for i, e in enumerate(self.eyes):
            far = (i == 0 and turn > 0) or (i == 1 and turn < 0)
            if far:
                # 먼 쪽 눈: 납작해지다가 실선처럼 남기 전에 깔끔하게 사라진다 (깨짐 방지)
                sxk = max(0.0, 1 - abs(turn) * 1.6)
                sxk = sxk if sxk >= 0.35 else 0.0
            else:
                sxk = max(0.0, 1 - abs(turn) * 0.3)
            e.scale = (sxk * (1 + wide * 0.12), bl * (1 + wide * 0.12), 1)
            e.keyframe_insert("scale", frame=f)
            rx, ry = EYES[i][2], EYES[i][3]
            pr = EYES[i][4]
            self.pupils[i].location = (look[0] * (rx - pr - 12) * 0.8, -look[1] * (ry - pr - 12) * 0.8, 0.01)
            self.pupils[i].keyframe_insert("location", frame=f)
            s_ = 1 - wide * 0.3
            # 눈을 감을 때(깜빡임)는 눈동자를 숨긴다. 남는 흰 선만 보이게 해서 파란 점이 흰 띠 위에 떠서 깨져 보이는 것을 막는다.
            s_y = s_ if bl > 0.5 else 0.001
            self.pupils[i].scale = (s_, s_y, 1)
            self.pupils[i].keyframe_insert("scale", frame=f)
        sm = 1.0 if mood in ("smile", "frown") else 0.001
        self.smile.scale = (sm, sm if mood == "smile" else -sm, 1)
        self.smile.location = (0, 0 if mood == "smile" else -60, 0)
        self.smile.keyframe_insert("scale", frame=f)
        self.smile.keyframe_insert("location", frame=f)
        o = 1.0 if mood == "o" else 0.001
        self.omouth.scale = (o, o, 1)
        self.omouth.keyframe_insert("scale", frame=f)
        # 입: 몸을 돌리면 옆으로 좁아지고, 몸 윤곽 안에서만 움직인다 (깨짐 방지)
        msx = 1 - 0.35 * abs(turn)
        L_, R_ = body_span(735)
        half = 150 * msx
        mx = min(max(C(530, 735)[0] + turn * 40, (L_ - AX) + half + 20), (R_ - AX) - half - 20)
        self.mouth.location = (mx, C(530, 735)[1], 0.01)
        self.mouth.keyframe_insert("location", frame=f)
        self.mouth.scale = (msx, 1, 1)
        self.mouth.keyframe_insert("scale", frame=f)
        # 팔: 기본은 두 팔 쭉 내림
        R = handR or (0.42 + math.sin(t * 0.9) * 0.02, -0.8)
        L = handL or (0.42 + math.sin(t * 0.8 + 1) * 0.02, -0.8)
        if armsUp:
            R = (R[0] + (0.25 - R[0]) * armsUp, R[1] + (0.95 - R[1]) * armsUp)
            L = (L[0] + (0.25 - L[0]) * armsUp, L[1] + (0.95 - L[1]) * armsUp)
        if wave:
            R = (0.35 + math.sin(f * 0.35) * 0.22 * wave, 0.9)
        if walk and not handR:
            R = (R[0], R[1] + math.sin(wp) * 0.15 * walk)
        if walk and not handL:
            L = (L[0], L[1] - math.sin(wp) * 0.15 * walk)
        far = "L" if turn > 0.3 else "R" if turn < -0.3 else ""
        front_ok = lambda sd: (handR if sd == "R" else handL) is not None or armsUp > 0.3 or wave > 0
        self._arm("R", R[0], R[1], f, front=(far != "R") and front_ok("R"))
        self._arm("L", L[0], L[1], f, front=(far != "L") and front_ok("L"))


def animate(plu, f0, f1, fn, step=2):
    """f0..f1 구간을 step 프레임마다 fn(f) → pose 인자 로 굽는다."""
    for f in range(f0, f1 + 1, step):
        plu.pose(f, **fn(f))


def render(out_dir, frames=None, step=1):
    sc = bpy.context.scene
    os.makedirs(out_dir, exist_ok=True)
    rng = frames if frames is not None else range(sc.frame_start, sc.frame_end + 1, step)
    import time
    for f in rng:
        sc.frame_set(f)
        sc.render.filepath = os.path.join(out_dir, f"{f:04d}.png")
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"frame {f} {time.time() - t0:.2f}s", flush=True)
