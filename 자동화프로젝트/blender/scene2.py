"""EP.01 v2 장면 라이브러리: 카메라(트래킹·돌리·버드아이·POV), 패럴랙스 배경,
디테일 있는 마을 에셋, 모핑·마스크(아이리스/와이프), 상시 움직임(호흡·흔들림·떠다님).
기반: flu_engine (Blender 2D 벡터, 외곽선 없음, 단색 면). 좌표는 캔버스 px (1080x1920, y 아래).

모션 원칙(모든 요소에 적용):
- 오버슈트: ease_out_back 로 튀어나와 살짝 지나쳤다 안착
- 시간차: 같은 동작을 요소마다 2~4프레임씩 늦춰 시작
- 후행 동작: 꼭지·깃발·간판·소품이 본체 뒤에서 한 박자 늦게 따라옴
- 상시 움직임: 구름·나무·깃발·연기·플루가 항상 조금씩 움직여 화면이 정지하지 않음
"""
import math

import bpy

import flu_engine as E

U = E.U
W_, H_ = 1080, 1920
CX, CY = 540, 960  # 카메라 기본 중심

PAL = {
    "sky1": "#BFE4FF", "sky2": "#D5EEFF", "sky3": "#EAF7FF", "sun": "#FFD56B", "sunRay": "#FFE9A8",
    "cloud": "#FFFFFF", "hillFar": "#A7DDC0", "hillMid": "#76C698", "hillNear": "#4FAE7A",
    "wallCream": "#F7E7CB", "wallSand": "#EDCB9C", "wallTerra": "#E3906F", "wallMint": "#A2D9C4",
    "wallBlue": "#9CBDF7", "wallLilac": "#CDBDF2", "wallYellow": "#F6D789",
    "roofRed": "#B9553E", "roofNavy": "#34507E", "roofGreen": "#2F7A66", "roofBrown": "#8A5A3C",
    "glass": "#5C80B8", "glassLit": "#FFE49B", "white": "#FFFFFF", "door": "#6B4A3A", "knob": "#FFD56B",
    "tree1": "#63C08F", "tree2": "#3C9A6E", "trunk": "#8A5A3C", "bush": "#4DAA7C",
    "ground": "#EEE2C9", "tile1": "#F5EBD8", "tile2": "#E2D3B6", "road": "#CDBFA6", "roadLine": "#FFFFFF",
    "grass": "#7CC88F", "flR": "#FF7A6B", "flY": "#FFD56B", "flP": "#B98BF2", "flW": "#FFFFFF",
    "awnR": "#E8604C", "awnW": "#FFFFFF", "awnB": "#4C86E8", "signD": "#2D3F7A", "shopWin": "#BFE2FF",
    "blue": "#0860F4", "blueHi": "#A3C1FA", "ink": "#0A1A4A", "paper": "#F3F0E8",
}
PAL.update({k: v for k, v in E.P.items() if k not in PAL})


# ── 이징 ───────────────────────────────────────────────
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease_out_back(x, s=1.7):
    x = clamp(x) - 1
    return x * x * ((s + 1) * x + s) + 1


def ease_io(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def pop(f, a, d=10, s=1.0):
    """a 에서 0 → s 로 오버슈트(튀어나옴). 이후 값 유지."""
    if f < a:
        return 0.0
    return ease_out_back((f - a) / d) * s


def ease_at(f, a, d=10, v0=0.0, v1=1.0):
    return v0 + (v1 - v0) * ease_io((f - a) / d)


def wob(f, period, amp, phase=0.0):
    """상시 흔들림(사인). 화면이 멈추지 않게 항상 0이 아닌 값."""
    return math.sin(2 * math.pi * f / period + phase) * amp


def follow(f, a, d, lag=3):
    """후행: 시간차 적용된 오버슈트."""
    return pop(f, a + lag, d)


# ── 키프레임 ──────────────────────────────────────────
def _linear(obj):
    for fc in E.fcurves(obj):
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


def put(obj, f, x=None, y=None, s=None, sx=None, sy=None, rot=None, z=None, mode=None):
    """프레임 f 의 값을 찍는다 (위치 px, 배율, 회전 도). 나머지는 이전 값 유지."""
    if x is not None or y is not None:
        loc = obj.location.copy()
        if x is not None:
            loc.x = x * U
        if y is not None:
            loc.y = -y * U
        obj.location = loc
        obj.keyframe_insert("location", frame=f)
    if z is not None:
        obj.location.z = z
        obj.keyframe_insert("location", index=2, frame=f)
    if s is not None or sx is not None or sy is not None:
        ss = obj.scale.copy()
        if s is not None:
            ss = (s, s, s)
        if sx is not None:
            ss.x = sx
        if sy is not None:
            ss.y = sy
        obj.scale = (max(ss.x, 0.0005), max(ss.y, 0.0005), 1)
        obj.keyframe_insert("scale", frame=f)
    if rot is not None:
        obj.rotation_euler = (0, 0, math.radians(rot))
        obj.keyframe_insert("rotation_euler", frame=f)


def bake(obj, frames, fn):
    """frames 전부에 fn(f) -> dict(put 인자) 를 찍고 선형 보간으로 굳힌다."""
    for f in frames:
        put(obj, f, **fn(f))
    _linear(obj)


# ── 카메라 ───────────────────────────────────────────
class Cam:
    """카메라 키: (프레임, x, y, 화면 높이 px). 높이가 작을수록 확대(돌리인)."""

    def __init__(self, cam, keys):
        self.cam = cam
        self.keys = sorted(keys)

    def at(self, f):
        ks = self.keys
        if f <= ks[0][0]:
            return ks[0][1:]
        if f >= ks[-1][0]:
            return ks[-1][1:]
        for (fa, *va), (fb, *vb) in zip(ks, ks[1:]):
            if fa <= f <= fb:
                t = ease_io((f - fa) / max(fb - fa, 1))
                return tuple(a + (b - a) * t for a, b in zip(va, vb))
        return ks[-1][1:]

    def bake(self, frames):
        for f in frames:
            x, y, zh = self.at(f)
            self.cam.location = (x * U, -y * U, 50)
            self.cam.keyframe_insert("location", frame=f)
            self.cam.data.ortho_scale = zh * U
            self.cam.data.keyframe_insert("ortho_scale", frame=f)
        _linear(self.cam)
        _linear_data(self.cam)

    def camx(self, f):
        return self.at(f)[0]

    def camy(self, f):
        return self.at(f)[1]


def _linear_data(cam):
    ad = cam.data.animation_data
    if ad and ad.action:
        for fc in E.fcurves(cam.data):
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"


def layer_off(cam, f, k):
    """패럴랙스: 카메라가 움직이면 깊이 k(0=무한 먼 곳, 1=카메라와 함께 움직임)만큼 밀린다."""
    x, y, _ = cam.at(f)
    return (x - CX) * (1 - k), (y - CY) * (1 - k)


# ── 기본 도형 (절대 px, 그룹 루트에 붙임) ───────────────────
def root(name, x=0, y=0, z=0.0):
    return E.empty(name, x, y, z)


def add(parent, o):
    o.parent = parent
    return o


def poly(parent, name, pts, color, z=0.0):
    return add(parent, E.shape(name, pts, color, z))


def rectp(parent, name, x, y, w, h, color, z=0.0, r=0.0):
    return add(parent, E.rect(name, x, y, w, h, color, z=z, r=r))


def circ(parent, name, cx, cy, r, color, z=0.0, ry=None):
    o = E.shape(name, E.ellipse_pts(0, 0, r, ry or r), color, z)
    o.location = E.W(cx, cy, z)
    return add(parent, o)


def tri(parent, name, pts, color, z=0.0):
    return poly(parent, name, pts, color, z)


# ── 배경 에셋 ──────────────────────────────────────────
def sky(parent, z=0.0):
    rectp(parent, "sky_a", -400, -200, 1880, 1100, PAL["sky1"], z)
    rectp(parent, "sky_b", -400, 300, 1880, 500, PAL["sky2"], z + 0.001)
    rectp(parent, "sky_c", -400, 650, 1880, 560, PAL["sky3"], z + 0.002)


def sun(parent, cx, cy, r, z=0.02):
    """해 + 회전하는 광선 (항상 움직임)."""
    g = root("sun_g", cx, cy, z)
    add(parent, g)
    for i in range(12):
        a = i * 30
        pts = [(0, 0), (-18, -r * 1.7), (18, -r * 1.7)]
        pts = [(x, y) for x, y in pts]
        o = E.shape(f"ray{i}", [(px, py) for px, py in pts], PAL["sunRay"], z)
        o.location = E.W(cx, cy, z)
        o.rotation_euler = (0, 0, math.radians(a))
        o.parent = g
        g.location = E.W(cx, cy, z)
    circ(g, "sun_c", 0, 0, r, PAL["sun"], z + 0.005)
    return g


def cloud(parent, name, cx, cy, s=1.0, z=0.03):
    g = root(name, cx, cy, z)
    add(parent, g)
    for i, (dx, dy, r) in enumerate([(-70, 10, 48), (-20, -22, 66), (40, -6, 56), (88, 14, 40), (0, 22, 60)]):
        circ(g, f"{name}_{i}", dx * s, dy * s, r * s, PAL["cloud"], z)
    return g


def hill(parent, name, cx, base, rx, ry, color, z=0.04):
    pts = E.ellipse_pts(cx, base, rx, ry, 64)
    return poly(parent, name, [(x, min(y, base)) for x, y in pts], color, z)


def tree(parent, name, x, base, r, z=0.3, tint=0):
    g = root(name, x, base, z)
    add(parent, g)
    rectp(g, name + "_t", -r * 0.12, -r * 0.2, r * 0.24, r * 0.9, PAL["trunk"], z)
    c1, c2 = (PAL["tree1"], PAL["tree2"]) if tint == 0 else (PAL["bush"], PAL["tree2"])
    circ(g, name + "_a", -r * 0.42, -r * 1.25, r * 0.55, c2, z + 0.001)
    circ(g, name + "_b", r * 0.42, -r * 1.25, r * 0.55, c2, z + 0.001)
    circ(g, name + "_c", 0, -r * 1.55, r * 0.7, c1, z + 0.002)
    circ(g, name + "_d", -r * 0.15, -r * 1.85, r * 0.35, PAL["tree1"], z + 0.003)
    return g


def house(parent, name, x, base, w, h, wall, roof, z=0.3, lit=True, chimney=True, door=True, win_cols=2, win_rows=2):
    """x = 가운데, base = 바닥 y. 창문·문·굴뚝·처마·지붕 줄무늬까지 그린다."""
    g = root(name, x, base, z)
    add(parent, g)
    rectp(g, name + "_w", -w / 2, -h, w, h, wall, z)
    rh = h * 0.55
    tri(g, name + "_r", [(-w / 2 - 16, -h), (0, -h - rh), (w / 2 + 16, -h)], roof, z + 0.001)
    # 지붕 기와 줄무늬
    for k in range(1, 4):
        yk = -h - rh * k / 4.0
        half = (w / 2 + 16) * (1 - k / 4.0 * 0.0) * (1 - (-(yk + h) / rh)) if False else (w / 2 + 16) * (1 - (-(yk + h)) / rh)
        rectp(g, name + f"_tile{k}", -half, yk, 2 * half, 4, PAL["tile1"] if k % 2 else PAL["wallCream"], z + 0.002)
    if chimney:
        rectp(g, name + "_ch", w * 0.18, -h - rh * 0.75, w * 0.14, rh * 0.5, PAL["roofBrown"], z + 0.003)
    # 창문
    cw, chh = w * 0.2, h * 0.17
    for r_ in range(win_rows):
        for c_ in range(win_cols):
            wx = -w / 2 + (c_ + 0.5) * w / win_cols - cw / 2
            wy = -h + (r_ * 0.42 + 0.14) * h
            rectp(g, name + f"_wf{r_}{c_}", wx - 6, wy - 6, cw + 12, chh + 12, PAL["white"], z + 0.004, r=6)
            rectp(g, name + f"_wg{r_}{c_}", wx, wy, cw, chh, PAL["glassLit"] if (lit and (r_ + c_) % 2 == 0) else PAL["glass"], z + 0.005, r=4)
            rectp(g, name + f"_wm{r_}{c_}", wx + cw / 2 - 2, wy, 4, chh, PAL["white"], z + 0.006)
            rectp(g, name + f"_wn{r_}{c_}", wx, wy + chh / 2 - 2, cw, 4, PAL["white"], z + 0.006)
    if door:
        dw, dh = w * 0.22, h * 0.36
        rectp(g, name + "_d", -dw / 2, -dh, dw, dh, PAL["door"], z + 0.005, r=dw * 0.45)
        circ(g, name + "_k", dw * 0.22, -dh * 0.45, dw * 0.07, PAL["knob"], z + 0.006)
        rectp(g, name + "_st", -dw * 0.8, -4, dw * 1.6, 8, PAL["wallSand"], z + 0.005)
    return g


def shop(parent, name, x, base, w, h, wall, awn, z=0.3, sign=None):
    """상점: 줄무늬 차양 + 쇼윈도 + 간판 판."""
    g = root(name, x, base, z)
    add(parent, g)
    rectp(g, name + "_w", -w / 2, -h, w, h, wall, z)
    # 차양(줄무늬 사다리꼴)
    n = 6
    for i in range(n):
        x0 = -w / 2 - 10 + i * (w + 20) / n
        x1 = x0 + (w + 20) / n
        col = awn if i % 2 == 0 else PAL["awnW"]
        tri(g, name + f"_aw{i}", [(x0, -h * 0.66), (x1, -h * 0.66), (x1 + 6, -h * 0.82), (x0 + 6, -h * 0.82)], col, z + 0.002)
    if sign:
        rectp(g, name + "_sg", -w * 0.38, -h * 0.98, w * 0.76, h * 0.16, PAL["signD"], z + 0.003, r=10)
    rectp(g, name + "_win", -w * 0.38, -h * 0.5, w * 0.76, h * 0.3, PAL["shopWin"], z + 0.004, r=8)
    rectp(g, name + "_door", -w * 0.1, -h * 0.2 - 0.0, w * 0.2, h * 0.2, PAL["door"], z + 0.004, r=8)
    return g


def lamp(parent, name, x, base, h=220, z=0.4):
    g = root(name, x, base, z)
    add(parent, g)
    rectp(g, name + "_p", -6, -h, 12, h, PAL["signD"], z)
    circ(g, name + "_h", 0, -h - 16, 22, PAL["glassLit"], z + 0.001)
    return g


def bench(parent, name, x, base, w=150, z=0.4):
    g = root(name, x, base, z)
    add(parent, g)
    rectp(g, name + "_s", -w / 2, -34, w, 14, PAL["roofBrown"], z + 0.001, r=6)
    rectp(g, name + "_l1", -w / 2 + 12, -22, 10, 22, PAL["signD"], z)
    rectp(g, name + "_l2", w / 2 - 22, -22, 10, 22, PAL["signD"], z)
    return g


def flowers(parent, name, x, y, w, z=0.9, n=9, seed=1):
    import random

    rnd = random.Random(seed)
    g = root(name, 0, 0, z)
    add(parent, g)
    rectp(g, name + "_bed", x - w / 2, y - 24, w, 48, PAL["grass"], z, r=24)
    cols = [PAL["flR"], PAL["flY"], PAL["flP"], PAL["flW"]]
    for i in range(n):
        fx = x - w / 2 + 14 + i * (w - 28) / max(n - 1, 1) + rnd.uniform(-6, 6)
        circ(g, f"{name}_f{i}", fx, y - 12 + rnd.uniform(-6, 6), 9 + rnd.uniform(0, 4), cols[i % len(cols)], z + 0.001)
    return g


def plaza_tiles(parent, name, y0, y1, z=0.05):
    """광장 타일: 행마다 엇갈린 두 톤 (빈 바닥 없음)."""
    rows = int((y1 - y0) / 62) + 1
    for r_ in range(rows):
        y = y0 + r_ * 62
        for c_ in range(-1, 10):
            x = c_ * 118 + (r_ % 2) * 59
            rectp(parent, f"{name}_t{r_}_{c_}", x + 3, y + 3, 112, 56, PAL["tile1"] if (r_ + c_) % 2 else PAL["tile2"], z, r=12)


def road(parent, name, y0, y1, z=0.06):
    rectp(parent, name, -400, y0, 1880, y1 - y0, PAL["road"], z)
    for k in range(-2, 12):
        rectp(parent, f"{name}_l{k}", k * 170 + 30, (y0 + y1) / 2 - 8, 96, 16, PAL["roadLine"], z + 0.001, r=8)


def confetti(parent, name, cx, cy, f, n=18, seed=3, z=2.5):
    """축하 색종이: 포물선 + 회전 + 시간차 (후행 낙하)."""
    import random

    rnd = random.Random(seed)
    cols = [PAL["blueHi"], "#6E9EF7", PAL["blue"], PAL["white"], PAL["sun"], PAL["flP"]]
    for i in range(n):
        if i % 2:
            o = E.rect(f"{name}{i}", -9, -9, 18, 30, cols[i % len(cols)], z=z, r=4)
        else:
            o = E.circle(f"{name}{i}", 0, 0, 11, cols[i % len(cols)], z=z)
        o.parent = parent
        a = rnd.uniform(-2.7, -0.45)
        sp = rnd.uniform(12, 24)
        vx, vy = math.cos(a) * sp, math.sin(a) * sp
        st = f + i % 5 * 2
        E.key(o, 0, "CONSTANT", s=0.001)
        for k in range(0, 40, 2):
            x = cx + vx * k
            y = cy + vy * k + 0.7 * k * k
            put(o, st + k, x=x, y=y, s=1.0 if k < 34 else 0.001, rot=k * 13 * (1 if i % 3 else -1))
        _linear(o)


# ── 마스크 전환 (아이리스 닫힘/열림) ────────────────────
def iris(name, cx, cy, f0, f1, mode="close", z=5.0, color=None):
    """검은(잉크) 면에 원형 구멍. close: 반지름 → 0, open: 0 → 대각선."""
    col = color or PAL["ink"]
    diag = math.hypot(W_, H_)
    o = E.shape(name, [], col, z)
    cu = o.data
    cu.splines.clear()
    outer = [(-W_, -H_), (W_ * 2, -H_), (W_ * 2, H_ * 2), (-W_, H_ * 2)]
    sp = cu.splines.new("POLY")
    sp.points.add(len(outer) - 1)
    for p, (x, y) in zip(sp.points, outer):
        p.co = (x * U, -y * U, 0, 1)
    sp.use_cyclic_u = True
    n = 48
    inner = E.ellipse_pts(0, 0, 1, 1, n)
    sp2 = cu.splines.new("POLY")
    sp2.points.add(n - 1)
    sp2.use_cyclic_u = True
    o.location = (cx * U, -cy * U, z)
    for i, p in enumerate(sp2.points):
        p.co = (inner[i][0] * 1, inner[i][1] * 1, 0, 1)
    def r_at(f):
        t = (f - f0) / max(f1 - f0, 1)
        t = ease_io(t)
        if mode == "close":
            return diag * 0.6 * (1 - t)
        return diag * 0.6 * t

    for f in range(f0, f1 + 1):
        r = r_at(f)
        for i, p in enumerate(sp2.points):
            p.co = (inner[i][0] * r * U * 1.0, -inner[i][1] * r * U, 0, 1)
            p.keyframe_insert("co", frame=f)
    return o
