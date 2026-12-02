"""플루의 경제 실험실 EP.01 — 모든 사람이 부자가 되면 정말 행복해질까?
블렌더 2D 벡터 모션그래픽 (flu_engine). 장면마다 따로 빌드·렌더 → 전역 프레임 번호로 PNG 저장.
xvfb-run -a python ep01.py -- --scene S1 --out <frames 폴더> [--frames 10,40]
타이밍은 내레이션 단어 시각(ep1v4_words.json)에 맞춘다 (30fps)."""
import argparse
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import flu_engine as E  # noqa: E402

P = E.P
FPS = 30


def F(t):
    return int(round(t * FPS))


# 장면 구간 (내레이션 기준, 전역 프레임)
CUT = {
    "S1": (0, F(4.83)), "S2": (F(4.83), F(7.92)), "S3": (F(7.92), F(12.31)), "S4": (F(12.31), F(14.98)),
    "S5": (F(14.98), F(20.25)), "S6": (F(20.25), F(26.92)), "S7": (F(26.92), F(32.05)), "S8": (F(32.05), F(36.96)),
    "S9": (F(36.96), F(43.63)), "S10": (F(43.63), F(53.15)),
}


# ── 이징 ───────────────────────────────────────────────
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def back(x, s=1.70158):
    """0→1, 살짝 지나쳤다가 안착 (오버슈트)."""
    x = clamp(x) - 1
    return x * x * ((s + 1) * x + s) + 1


def env(f, a, d):
    return smooth((f - a) / d)


def benv(f, a, d):
    return back((f - a) / d) if f >= a else 0.0


def bump(f, a, d):
    x = (f - a) / d
    return math.sin(math.pi * x) if 0 <= x <= 1 else 0.0


def lerp(a, b, t):
    return a + (b - a) * t


# ── 그룹 / 소품 ─────────────────────────────────────────
def grp(name, x, y, z):
    return E.empty(name, x, y, z)


def part(root, name, pts, color, dz=0.0, closed=True, fill=True, width=0.0):
    o = E.shape(name, pts, color, 0, closed=closed, fill=fill, width=width)
    o.parent = root
    o.location = (0, 0, dz)
    return o


def ptext(root, name, body, size, dx, dy, color, dz=0.02):
    t = E.text(name, body, size, 0, 0, color, 0)
    t.parent = root
    t.location = (dx * E.U, -dy * E.U, dz)
    return t


def house(name, x, y, w, wall=None, roof=None, z=0.2):
    wall = wall or P["b200"]
    roof = roof or P["b700"]
    g = grp(name, x, y, z)
    part(g, name + "_w", [(-w / 2, -0.7 * w), (w / 2, -0.7 * w), (w / 2, 0), (-w / 2, 0)], wall, 0)
    part(g, name + "_r", [(-0.62 * w, -0.68 * w), (0, -1.15 * w), (0.62 * w, -0.68 * w)], roof, 0.01)
    part(g, name + "_d", E.rrect_pts(-0.12 * w, -0.38 * w, 0.24 * w, 0.38 * w, 0.05 * w), P["b800"], 0.01)
    part(g, name + "_win", E.rrect_pts(0.2 * w, -0.56 * w, 0.2 * w, 0.18 * w, 0.03 * w), P["b100"], 0.01)
    part(g, name + "_win2", E.rrect_pts(-0.4 * w, -0.56 * w, 0.2 * w, 0.18 * w, 0.03 * w), P["b100"], 0.01)
    return g


def car(name, x, y, w, body=None, z=0.3):
    body = body or P["b600"]
    g = grp(name, x, y, z)
    part(g, name + "_c", E.rrect_pts(-0.3 * w, -0.62 * w, 0.56 * w, 0.3 * w, 0.1 * w), P["b500"], 0)
    part(g, name + "_wi", E.rrect_pts(-0.25 * w, -0.57 * w, 0.21 * w, 0.18 * w, 0.04 * w), P["b100"], 0.005)
    part(g, name + "_wi2", E.rrect_pts(0.0 * w, -0.57 * w, 0.21 * w, 0.18 * w, 0.04 * w), P["b100"], 0.005)
    part(g, name + "_b", E.rrect_pts(-0.5 * w, -0.4 * w, w, 0.28 * w, 0.1 * w), body, 0.01)
    part(g, name + "_l", E.rrect_pts(0.4 * w, -0.33 * w, 0.08 * w, 0.06 * w, 0.02 * w), P["cream"], 0.02)
    for k, sx in enumerate((-0.28, 0.28)):
        part(g, name + f"_wh{k}", E.ellipse_pts(sx * w, -0.12 * w, 0.11 * w, 0.11 * w), P["ink"], 0.02)
        part(g, name + f"_hb{k}", E.ellipse_pts(sx * w, -0.12 * w, 0.045 * w, 0.045 * w), P["b300"], 0.03)
    return g


def bill_pts(w):
    return E.rrect_pts(-w / 2, -0.26 * w, w, 0.52 * w, 0.06 * w)


def bill(name, x, y, w, z=0.5, rot=0.0):
    g = grp(name, x, y, z)
    part(g, name + "_p", bill_pts(w), P["b300"], 0)
    part(g, name + "_band", [(-0.07 * w, -0.26 * w), (0.07 * w, -0.26 * w), (0.07 * w, 0.26 * w), (-0.07 * w, 0.26 * w)], P["b600"], 0.005)
    part(g, name + "_o", E.ellipse_pts(0, 0, 0.13 * w, 0.13 * w), P["b100"], 0.01)
    g.rotation_euler = (0, 0, math.radians(rot))
    return g


def hand_bundle(plu, side="R", w=230):
    """플루 손에 든 돈다발 (손 좌표계, 위가 +y)."""
    hnd = plu.hands[side]
    objs = []
    for k in range(3):
        o = E.shape(f"{plu.name}_bd{side}{k}", [(x, -y + k * 26 + 40) for x, y in bill_pts(w)], P["b300"] if k % 2 == 0 else P["b400"], 0.03 + k * 0.002, parent=hnd, local=True)
        o.location = (0, 0, 0.03 + k * 0.002)
        objs.append(o)
    band = E.shape(f"{plu.name}_bdb{side}", [(-0.08 * w, 10), (0.08 * w, 10), (0.08 * w, 160), (-0.08 * w, 160)], P["b600"], 0.04, parent=hnd, local=True)
    band.location = (0, 0, 0.04)
    objs.append(band)
    return objs


def show_from(objs, f, dur=8):
    for o in objs:
        E.pop_in(o, f, dur)


def visible(obj, a, b, dur=8):
    """a 에서 튀어나와 b 에서 사라짐."""
    E.pop_in(obj, a, dur)
    if b is not None:
        E.key(obj, b - 1, "CONSTANT", s=1.0)
        E.key(obj, b, "CONSTANT", s=0.001)


def cam_move(cam, keys):
    """keys: [(f, x, y, ortho_scale_px)] 부드럽게(베지어)."""
    for f, x, y, sc in keys:
        E.key(cam, f, "BEZIER", "AUTO", x=x, y=y)
        E.key(cam.data, f, "BEZIER", "AUTO", ortho_scale=sc * E.U)


def tag(name, body, size, x, y, bg, fg, f, z=2.0, until=None):
    t = E.pill(name, body, size, x, y, bg, fg, z)
    visible(t, f, until, 9)
    return t


def ground(y, color, z=0.05, name="ground"):
    return E.rect(name, -400, y, 1880, 2400, color, z=z)


def bubble_q(name, x, y, f, size=80, z=2.2):
    t = E.text(name, "?", size, x, y, P["b600"], z)
    E.pop_in(t, f, 8)
    return t


def confetti(name, cx, cy, f, n=16, seed=3, z=2.5):
    rnd = random.Random(seed)
    cols = [P["b300"], P["b400"], P["b600"], P["white"], P["b200"]]
    for i in range(n):
        if i % 2:
            o = E.rect(f"{name}{i}", -9, -9, 18, 30, cols[i % len(cols)], z=z, r=4)
        else:
            o = E.circle(f"{name}{i}", 0, 0, 11, cols[i % len(cols)], z=z)
        a = rnd.uniform(-2.6, -0.5)
        sp = rnd.uniform(14, 26)
        vx, vy = math.cos(a) * sp, math.sin(a) * sp
        E.key(o, 0, "CONSTANT", s=0.001)
        for k in range(0, 34, 2):
            x = cx + vx * k
            y = cy + vy * k + 0.9 * k * k
            E.key(o, f + k, "LINEAR", x=x, y=y, s=1.0 if k < 30 else 0.001, rot=k * 14 * (1 if i % 3 else -1))


# ── 장면 ────────────────────────────────────────────────
def S1(f0, f1):
    """훅: 마을 전체에 동시에 입금 알림."""
    sc, cam = E.setup(f1 + 1, bg=P["paper"])
    E.circle("sun", 900, 250, 90, P["b200"], z=0.02)
    E.circle("hillL", 180, 1230, 420, P["b200"], z=0.02)
    E.circle("hillR", 940, 1200, 460, P["b100"], z=0.03)
    ground(1200, P["b100"])
    E.rect("road", -400, 1700, 1880, 110, P["b200"], z=0.06)
    for i, (x, w, wall, roof) in enumerate([(150, 220, "b300", "b700"), (420, 260, "b200", "b600"), (690, 200, "b300", "b800"), (950, 240, "b200", "b700")]):
        house(f"h{i}", x, 1220, w, P[wall], P[roof], z=0.1 + i * 0.001)
    cast = ["sky", "blue", "indigo", "steel", "navy"]
    plus = []
    for i, x in enumerate([120, 330, 540, 750, 960]):
        h = 238 + (i % 2) * 14
        plus.append((E.Plu(f"p{i}", x, 1640, h, cast[i], z=1.0 + i * 0.01, seed=i), x, h))
    title_sub = E.text("sub", "모든 플루의 통장에", 64, 540, 380, P["ink"], 2.0)
    E.pop_in(title_sub, F(1.34), 9)
    title = E.text("title", "+10억 원", 170, 540, 540, P["b600"], 2.0)
    E.pop_in(title, F(3.08), 12)
    for i, (p, x, h) in enumerate(plus):
        fb = F(1.74) + i * 3  # 딩동 알림 (왼쪽부터 차례로)
        fm = F(3.08) + i * 2  # 10억 → 환호
        tg = tag(f"ding{i}", "딩동!", 46, min(x + 0.2 * h, 960), 1640 - h - 56, P["b600"], P["white"], fb, until=fm + 10)

        def fn(f, fb=fb, fm=fm, i=i):
            up = env(f, fm, 8)
            return dict(look=(0.25 * (1 - env(f, fb, 6)), -0.9 * env(f, fb, 6)), mood="o" if fb <= f < fm + 4 else "smile",
                        wide=env(f, fb, 5) * (1 - env(f, fm + 12, 10)), hop=bump(f, fm + 2, 14) * 70 + bump(f, fb, 8) * 18,
                        armsUp=up, squash=-0.12 * bump(f, fm, 6) + 0.08 * bump(f, fm + 6, 10), turn=0.15 * math.sin(i))
        E.animate(p, f0, f1, fn)
    cam_move(cam, [(f0, 540, 960, 2080), (f1, 540, 1000, 1880)])
    return sc


def S2(f0, f1):
    """기대: 잔액 확인 → 환호 (클로즈업)."""
    sc, cam = E.setup(f1 + 1, bg=P["b100"])
    card = grp("card", 540, 560, 1.5)
    part(card, "card_bg", E.rrect_pts(-440, -200, 880, 400, 56), P["white"], 0)
    part(card, "card_bar", E.rrect_pts(-380, -150, 120, 16, 8), P["b200"], 0.01)
    ptext(card, "card_l", "잔액", 50, 0, -96, P["b700"])
    E.pop_in(card, f0 + 1, 10)
    seq = ["0원", "12,480원", "3,906,000원", "87,200,000원", "512,000,000원", "1,000,000,000원"]
    ts = [f0 + 4 + k * 4 for k in range(len(seq))]
    for k, (s, t) in enumerate(zip(seq, ts)):
        o = E.text(f"num{k}", s, 92, 0, 0, P["b600"], 0)
        o.parent = card
        o.location = (0, -40 * E.U, 0.03)
        E.key(o, 0, "CONSTANT", s=0.001)
        E.key(o, t, "CONSTANT", s=1.0)
        if k < len(seq) - 1:
            E.key(o, ts[k + 1], "CONSTANT", s=0.001)
        else:
            E.key(o, t + 1, "BACK", "EASE_OUT", s=1.0)
            E.key(o, t + 2, "BACK", "EASE_OUT", s=1.12)
            E.key(o, t + 10, "BEZIER", s=1.0)
    hero = E.Plu("hero", 540, 2080, 1250, "blue", z=1.0, seed=2)
    fc = F(6.8)

    def fn(f):
        return dict(look=(0.15, -0.95 + 0.6 * env(f, fc - 6, 8)), mood="o" if f < F(6.3) else "smile", wide=1 - env(f, F(6.3), 8),
                    armsUp=env(f, fc, 7), hop=bump(f, fc, 16) * 90, squash=-0.1 * bump(f, fc - 4, 6) + 0.06 * bump(f, fc + 4, 10), turn=0.1)
    E.animate(hero, f0, f1, fn)
    confetti("cf", 540, 1250, fc + 2, n=18)
    cam_move(cam, [(f0, 540, 960, 1920), (f1, 540, 930, 1760)])
    return sc


def S3(f0, f1):
    """행동: 자동차 가게와 부동산으로 달려감 (옆에서 본 구도, 카메라가 따라감)."""
    sc, cam = E.setup(f1 + 1, bg=P["paper"])
    ground(1300, P["b100"])
    E.rect("road", -400, 1560, 2000, 120, P["b200"], z=0.06)
    # 자동차 가게
    E.rect("dealer", 640, 760, 440, 540, P["b200"], z=0.1, r=18)
    E.rect("dealer_roof", 620, 720, 480, 70, P["b700"], z=0.11, r=16)
    E.rect("dealer_glass", 690, 880, 340, 300, P["b100"], z=0.11, r=14)
    car("dcar", 860, 1160, 260, z=0.12)
    tag("sign_car", "자동차", 54, 860, 640, P["b600"], P["white"], F(9.66))
    # 부동산
    E.rect("realty", 1120, 840, 300, 460, P["b300"], z=0.1, r=18)
    E.rect("realty_roof", 1100, 800, 340, 64, P["b800"], z=0.11, r=16)
    house("rhouse", 1270, 1190, 150, P["b100"], P["b600"], z=0.12)
    tag("sign_home", "부동산", 54, 1270, 720, P["ink"], P["white"], F(10.42))
    cast = ["blue", "sky", "steel", "indigo", "navy", "sky"]
    walkers = [(-200, 1660, 260, 0), (40, 1660, 260, 0), (280, 1660, 260, 0), (520, 1660, 260, 0)]
    for i, (x0, y, h, d) in enumerate(walkers):
        p = E.Plu(f"w{i}", x0, y, h, cast[i], z=1.0 + y / 2000, seed=i + 3)
        x1 = x0 + 400

        def fn(f, x0=x0, x1=x1, d=d, i=i):
            t = env(f, f0 + d, (f1 - f0) * 0.95)
            return dict(x=lerp(x0, x1, t), walk=1.0 * (1 - env(f, f1 - 12, 10)), turn=0.8, look=(0.9, -0.1), mood="smile",
                        hop=bump(f, F(8.72) + i * 2, 12) * 40, wide=0.4 * bump(f, F(9.66), 20))
        E.animate(p, f0, f1, fn)
    cam_move(cam, [(f0, 560, 1080, 2000), (f1, 680, 1100, 2000)])
    return sc


def S4(f0, f1):
    """갈등 1: 자동차 한 대에 몰려든 플루들 (차에서 줌아웃)."""
    sc, cam = E.setup(f1 + 1, bg=P["paper"])
    ground(880, P["b100"])
    car("car", 540, 1300, 540, z=0.8)
    E.circle("carsh", 540, 1305, 280, P["b200"], z=0.7, ry=26)
    ring = [(230, 930, 230, 0.6), (420, 905, 220, 0.5), (660, 905, 220, 0.5), (850, 930, 230, 0.6),
            (80, 1360, 260, 1.0), (1000, 1360, 260, 1.0), (150, 1700, 280, 1.5), (410, 1720, 300, 1.6), (670, 1720, 300, 1.6), (930, 1700, 280, 1.5)]
    cast = ["blue", "sky", "indigo", "steel", "navy"]
    for i, (x, y, h, z) in enumerate(ring):
        p = E.Plu(f"c{i}", x, y, h, cast[i % 5], z=z + i * 0.001, seed=i + 7)
        toward = 1 if x < 540 else -1
        sx = x - toward * 90

        def fn(f, x=x, sx=sx, toward=toward, i=i):
            t = env(f, f0, 26 + i * 2)
            jost = math.sin(f * 0.5 + i) * 4
            return dict(x=lerp(sx, x, t) + jost, turn=0.55 * toward, look=(0.7 * toward, -0.2), mood="o" if f >= F(13.42) else "smile",
                        wide=env(f, F(13.42), 6), walk=0.6 * (1 - t), hop=bump(f, F(13.42) + (i % 4) * 2, 10) * 22)
        E.animate(p, f0, f1, fn)
        if i in (1, 3, 7):
            bubble_q(f"q{i}", x + 0.23 * h * (1 if i != 7 else -1), y - h - 40, F(13.42) + i, size=90)
    cam_move(cam, [(f0, 540, 1230, 1100), (F(13.2), 540, 1240, 1960), (f1, 540, 1240, 2000)])
    return sc


def S5(f0, f1):
    """갈등 2: 돈은 쌓이는데 자동차와 집은 그대로 (좌우 분할)."""
    sc, cam = E.setup(f1 + 1, bg=P["paper"])
    E.rect("leftbg", -200, -200, 740, 2400, P["b100"], z=0.01)
    E.rect("div", 536, -200, 8, 2400, P["b300"], z=0.02)
    lt = E.text("lab_l", "돈", 120, 270, 330, P["b700"], 2.0)
    E.pop_in(lt, f0 + 2, 9)
    rt = E.text("lab_r", "자동차 · 집", 84, 810, 330, P["b700"], 2.0)
    E.pop_in(rt, F(17.34) - 6, 9)
    n = 22
    for k in range(n):
        y = 1500 - k * 36
        b = grp(f"bl{k}", 270 + (k % 3 - 1) * 8, y, 0.3 + k * 0.01)
        part(b, f"bl{k}_p", E.rrect_pts(-150, -17, 300, 34, 7), P["b300"] if k % 2 else P["b400"], 0)
        part(b, f"bl{k}_b", [(-22, -17), (22, -17), (22, 17), (-22, 17)], P["b600"], 0.005)
        fa = F(15.42) + k * 3
        E.key(b, 0, "CONSTANT", s=0.001)
        E.key(b, fa, "BEZIER", s=0.001, y=y - 90)
        E.key(b, fa + 1, "BACK", "EASE_OUT", s=0.6, y=y - 90)
        E.key(b, fa + 7, "BEZIER", s=1.0, y=y)
    hs = house("hs", 810, 900, 300, P["b200"], P["b700"], z=0.3)
    cr = car("cr", 810, 1380, 380, z=0.3)
    E.pop_in(hs, F(17.34) - 4, 10)
    E.pop_in(cr, F(17.34) - 1, 10)
    tag("t_h", "1채", 50, 810, 980, P["ink"], P["white"], F(18.14))
    tag("t_c", "1대", 50, 810, 1460, P["ink"], P["white"], F(18.14) + 3)
    big = E.text("same", "그대로", 104, 810, 1660, P["b600"], 2.0)
    E.pop_in(big, F(18.76), 10)
    p = E.Plu("watch", 270, 1890, 280, "blue", z=1.5, seed=4)
    E.animate(p, f0, f1, lambda f: dict(look=(0.0, -0.9), mood="o" if f > F(16.0) else "smile", wide=env(f, F(16.0), 8),
                                        hop=bump(f, F(16.0), 10) * 20, turn=0.15))
    cam_move(cam, [(f0, 540, 960, 1920), (f1, 540, 960, 1860)])
    return sc


def S6(f0, f1):
    """고조: 서로 더 내겠다며 돈다발 경쟁, 가격표는 계속 오름."""
    sc, cam = E.setup(f1 + 1, bg=P["paper"])
    E.circle("hill", 540, 1080, 560, P["b200"], z=0.04, ry=180)
    ground(1250, P["b100"])
    house("ah", 540, 1020, 380, P["b300"], P["b700"], z=0.2)
    prices = [("1억", f0 + 3), ("3억", F(21.0)), ("5억", F(22.4)), ("8억", F(24.16)), ("12억", F(25.24)), ("15억", F(25.64)), ("20억", F(26.2))]
    for k, (s, t) in enumerate(prices):
        until = prices[k + 1][1] if k + 1 < len(prices) else None
        tag(f"pr{k}", s, 104, 540, 400, P["ink"], P["white"], t, z=2.0 + k * 0.01, until=until)
        if k:
            ar = grp(f"ar{k}", 830, 400, 2.1)
            part(ar, f"ar{k}_t", [(-40, 0), (40, 0), (0, -56)], P["b600"], 0)
            part(ar, f"ar{k}_s", [(-14, 0), (14, 0), (14, 40), (-14, 40)], P["b600"], 0)
            visible(ar, t, until, 7)
    cast = ["blue", "steel", "sky", "indigo", "navy"]
    crowd = [(170, 1430, 270, 1.3), (540, 1430, 270, 1.31), (910, 1430, 270, 1.32), (330, 1840, 340, 1.6), (750, 1840, 340, 1.61)]
    for i, (x, y, h, z) in enumerate(crowd):
        p = E.Plu(f"b{i}", x, y, h, cast[i], z=z, seed=i + 11)
        side = "R" if x < 540 else "L"
        objs = hand_bundle(p, side, 340)
        fr = F(21.34) + i * 7
        show_from(objs, fr, 8)
        tn = 0.35 if x < 540 else -0.35

        def fn(f, fr=fr, side=side, tn=tn, i=i):
            up = env(f, fr, 8)
            shake = math.sin(f * 0.9 + i) * 0.05 * up
            hr = (0.42 + 0.58 * up, -0.85 + 0.95 * up + shake) if side == "R" else None
            hl = (0.42 + 0.58 * up, -0.85 + 0.95 * up - shake) if side == "L" else None
            return dict(handR=hr, handL=hl, turn=tn, look=(0.2 * (1 if tn < 0 else -1) * -1, -0.9), mood="o" if f > F(24.16) else "smile",
                        wide=env(f, F(24.16), 6), hop=bump(f, fr, 12) * 30 + bump(f, F(25.24) + i * 2, 10) * 26)
        E.animate(p, f0, f1, fn)
    cam_move(cam, [(f0, 540, 1000, 1980), (F(24.0), 540, 980, 1900), (f1, 540, 960, 1840)])
    return sc


def S7(f0, f1):
    """반전: 10억을 들고도 집을 못 사서 주저앉은 플루 (클로즈업 → 줌아웃)."""
    sc, cam = E.setup(f1 + 1, bg=P["b100"])
    ground(1300, P["b200"])
    house("far", 860, 1240, 170, P["b300"], P["b700"], z=0.2)
    tag("farp", "20억", 40, 860, 1000, P["ink"], P["white"], f0 + 2)
    hero = E.Plu("sad", 330, 1640, 420, "blue", z=1.2, seed=5)
    bag = grp("bag", 590, 1600, 1.1)
    part(bag, "bag_b", E.ellipse_pts(0, 0, 92, 100), P["b300"], 0)
    part(bag, "bag_k", E.ellipse_pts(0, -104, 34, 20), P["b400"], 0.01)
    ptext(bag, "bag_t", "10억", 46, 0, 8, P["b800"])
    E.animate(hero, f0, f1, lambda f: dict(squash=-0.22 - 0.03 * math.sin(f / 18), mood="frown", look=(0.15, 0.75), tilt=4 + 2 * math.sin(f / 22),
                                           turn=0.2, handR=(0.55, -0.75), handL=(0.5, -0.8), wide=0.0))
    dots = E.text("dots", "…", 90, 360, 1100, P["b700"], 2.2)
    E.pop_in(dots, F(28.3), 10)
    others = [(110, 1300, 200, "sky"), (720, 1430, 200, "indigo"), (990, 1500, 220, "steel")]
    for i, (x, y, h, c) in enumerate(others):
        p = E.Plu(f"o{i}", x, y, h, c, z=0.9 + i * 0.01, seed=20 + i)
        E.animate(p, f0, f1, lambda f, i=i: dict(squash=-0.2, mood="frown", look=(0.0, 0.8), tilt=-3 + i * 3, wide=0.0))
    cam_move(cam, [(f0, 420, 1450, 900), (F(29.0), 420, 1450, 980), (F(30.9), 540, 1150, 1920), (f1, 540, 1120, 1960)])
    return sc


def S8(f0, f1):
    """설명 1: 돈은 늘었지만 물건은 그대로 → 돈이 많아짐 ≠ 부유해짐."""
    sc, cam = E.setup(f1 + 1, bg=P["paper"])
    E.rect("base", 80, 1460, 920, 10, P["b300"], z=0.05)
    la = E.text("la", "돈", 80, 330, 1550, P["b700"], 1.5)
    lb = E.text("lb", "물건", 80, 750, 1550, P["b700"], 1.5)
    E.pop_in(la, f0 + 1, 8)
    E.pop_in(lb, f0 + 3, 8)
    ts = [f0 + 4, F(32.58), F(33.1), F(33.5), F(33.94), F(34.34)]
    for k, t in enumerate(ts):
        blk = E.rect(f"m{k}", 220, 1450 - (k + 1) * 104, 220, 94, P["b600"], z=0.3, r=14)
        E.pop_in(blk, t, 8)
    gb = E.rect("g0", 640, 1450 - 104, 220, 94, P["b300"], z=0.3, r=14)
    E.pop_in(gb, f0 + 6, 8)
    gc = car("gcar", 750, 1340, 170, z=0.35)
    E.pop_in(gc, f0 + 9, 8)
    t1 = E.text("t1", "돈이 많아짐", 72, 540, 300, P["ink"], 2.0)
    neq = grp("neq", 540, 420, 2.0)
    part(neq, "n1", E.rrect_pts(-60, -26, 120, 18, 9), P["b600"], 0)
    part(neq, "n2", E.rrect_pts(-60, 8, 120, 18, 9), P["b600"], 0)
    part(neq, "n3", [(18, -62), (34, -56), (-18, 62), (-34, 56)], P["b600"], 0.01)
    t2 = E.text("t2", "부유해짐", 72, 540, 540, P["b600"], 2.0)
    E.pop_in(t1, F(32.26), 9)
    E.pop_in(neq, F(35.62), 10)
    E.pop_in(t2, F(34.34), 9)
    p = E.Plu("think", 930, 1860, 250, "blue", z=1.5, seed=6)
    E.animate(p, f0, f1, lambda f: dict(turn=-0.5, look=(-0.8, -0.6), mood="o" if f < F(35.62) else "smile", wide=0.5 * bump(f, F(33.94), 20),
                                        hop=bump(f, F(35.62), 12) * 24))
    cam_move(cam, [(f0, 540, 960, 1920), (f1, 540, 940, 1840)])
    return sc


def S9(f0, f1):
    """설명 2: 돈의 숫자보다, 그 돈으로 무엇을 살 수 있느냐."""
    sc, cam = E.setup(f1 + 1, bg=P["b100"])
    num = E.text("num", "1,000,000,000원", 110, 540, 430, P["b700"], 2.0)
    E.key(num, 0, "CONSTANT", s=0.001)
    E.key(num, F(38.82), "BEZIER", s=0.001, y=430)
    E.key(num, F(38.82) + 1, "BACK", "EASE_OUT", s=0.001, y=430)
    E.key(num, F(38.82) + 10, "BEZIER", s=1.0, y=430)
    E.key(num, F(39.66), "BEZIER", s=1.0, y=430)
    E.key(num, F(39.66) + 14, "BEZIER", s=0.62, y=290)
    cart = grp("cart", 540, 1120, 1.0)
    part(cart, "cb", [(-270, -270), (270, -270), (205, 0), (-205, 0)], P["b600"], 0)
    for k in range(3):
        part(cart, f"cl{k}", E.rrect_pts(-220 + k * 10, -205 + k * 66, 440 - k * 20, 12, 6), P["b500"], 0.01)
    part(cart, "ch", [(-270, -270), (-350, -340)], P["b700"], 0.01, closed=False, fill=False, width=22)
    for k, sx in enumerate((-140, 140)):
        part(cart, f"cw{k}", E.ellipse_pts(sx, 52, 40, 40), P["ink"], 0.01)
    E.pop_in(cart, F(40.88), 12)
    hs = house("ch_h", 455, 850, 150, P["b200"], P["b700"], z=0.95)
    cr = car("ch_c", 650, 850, 180, z=0.96)
    for o, t in ((hs, F(41.42)), (cr, F(41.94))):
        E.key(o, 0, "CONSTANT", s=0.001)
        E.key(o, t, "BEZIER", s=0.001, y=700)
        E.key(o, t + 1, "BACK", "EASE_OUT", s=0.8, y=700)
        E.key(o, t + 9, "BEZIER", s=1.0, y=850)
    tag("q", "무엇을 살 수 있나?", 62, 540, 620, P["b600"], P["white"], F(42.22))
    hero = E.Plu("pt", 230, 1780, 430, "blue", z=1.6, seed=8)
    E.animate(hero, f0, f1, lambda f: dict(turn=0.4, look=(0.8, -0.6 + 0.4 * env(f, F(40.88), 10)), mood="smile",
                                           handR=(0.2 + 0.75 * env(f, F(40.6), 10), -0.8 + 1.05 * env(f, F(40.6), 10)) if f >= F(40.6) else None,
                                           hop=bump(f, F(41.94), 12) * 22, wide=0.4 * bump(f, F(38.82), 16)))
    cam_move(cam, [(f0, 540, 900, 1860), (f1, 540, 960, 1920)])
    return sc


def S10(f0, f1):
    """CTA: 돈다발 든 플루가 카메라를 본다 → 댓글 / 팔로우."""
    sc, cam = E.setup(f1 + 1, bg=P["paper"])
    ground(1620, P["b100"])
    hero = E.Plu("cta", 540, 1680, 800, "blue", z=1.0, seed=9)
    objs = hand_bundle(hero, "L", 300)
    show_from(objs, f0 + 2, 8)
    fq, fw = F(47.34), F(51.16)
    E.animate(hero, f0, f1, lambda f: dict(look=(0.0, 0.0) if f < fq else (0.5, -0.5) if f < F(48.4) else (0.0, 0.0), mood="smile",
                                           handL=(0.45, -0.35), wave=env(f, fw, 6), tilt=-6 * bump(f, fq, 30),
                                           hop=bump(f, F(48.44), 12) * 30 + bump(f, fw, 12) * 20, wide=0.5 * bump(f, fq, 26)))
    bubble = E.pill("qb", "?", 80, 860, 760, P["b600"], P["white"], 2.0)
    visible(bubble, fq, F(48.4), 8)
    tag("cmt", "댓글로 알려주세요", 58, 540, 330, P["ink"], P["white"], F(43.74))
    tag("flw", "플루 팔로우 +", 70, 540, 480, P["b600"], P["white"], F(50.58))
    cam_move(cam, [(f0, 540, 1000, 1920), (f1, 540, 1040, 1780)])
    return sc


SCENES = {k: globals()[k] for k in CUT}

if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--scene", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--frames", default="")
    a = ap.parse_args(argv)
    f0, f1 = CUT[a.scene]
    sc = SCENES[a.scene](f0, f1 - 1)
    sc.frame_start, sc.frame_end = f0, f1 - 1
    frames = [int(x) for x in a.frames.split(",")] if a.frames else range(f0, f1)
    E.render(a.out, frames=frames)
