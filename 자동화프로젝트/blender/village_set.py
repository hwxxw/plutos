"""플루 마을 세트(외곽선 없는 단색 2D). plu_village.py, vil_promo.py 가 함께 쓴다.
뒤층(하늘·언덕·구름·해·먼 나무) 물체 이름은 BACK_PREFIX 로 시작한다."""
import math

BACK_PREFIX = ("hill", "fartree", "cloud", "sun")


def build(N, FONT, B):
    T = N.toon
    # ── 땅: 광장(타일) + 마을 밖으로 나가는 길 + 잔디 ─────────────────
    N.ground(200, T("#DCE7FB"))
    N.box("plaza", (20, 19, 0.06), (0, -0.5, 0.03), T(B["100"]))
    for r in range(18):
        for k in range(18):
            x = -9.5 + k * 1.1 + (r % 2) * 0.55
            y = -9.4 + r * 1.0
            if abs(x) < 9.6 and -9.6 < y < 8.6:
                N.box(f"tile{r}_{k}", (0.92, 0.82, 0.02), (x, y, 0.07), T(B["200"]))
    N.box("road", (3.2, 40, 0.05), (0, 28, 0.025), T(B["w"]))
    for k in range(10):
        N.box(f"roadline{k}", (0.16, 1.2, 0.02), (0, 10.5 + k * 3, 0.06), T(B["300"]))


    # ── 집 ─────────────────────────────────────────────────────
    def window(name, x, y, z, rot):
        o = N.box(name, (0.9, 0.08, 1.05), (x, y, z), T(B["200"]), rot=(0, 0, rot))
        return o


    def house(name, x, y, w, d, h, roof="gable", rot=0.0, wall=B["w"], roof_c=B["700"], rows=2, door=True, chimney=False):
        N.box(name, (w, d, h), (x, y, h / 2), T(wall), rot=(0, 0, rot))
        c, s = math.cos(rot), math.sin(rot)
        fx, fy = -s * (d / 2 + 0.04), -c * (d / 2 + 0.04)  # 앞면(카메라 쪽 -y) 방향 오프셋
        if roof == "gable":
            N.gable(name + "_roof", w + 0.5, d + 0.5, h * 0.42, (x, y, h), T(roof_c), rot_z=rot)
        else:
            N.box(name + "_roof", (w + 0.4, d + 0.4, 0.35), (x, y, h + 0.17), T(roof_c), rot=(0, 0, rot))
        cols = max(2, int(w // 1.6))
        for r in range(rows):
            for k in range(cols):
                off = -w / 2 + (k + 0.5) * w / cols
                if door and r == 0 and k == cols // 2:
                    continue
                window(f"{name}_w{r}{k}", x + c * off + fx, y - s * off + fy, 1.6 + r * 1.6, rot)
        if door:
            off = -w / 2 + (cols // 2 + 0.5) * w / cols
            N.box(name + "_door", (0.95, 0.1, 1.5), (x + c * off + fx, y - s * off + fy, 0.75), T(B["700"]), rot=(0, 0, rot))
            N.cyl(name + "_doortop", 0.475, 0.1, (x + c * off + fx, y - s * off + fy, 1.5), T(B["700"]), rot=(math.pi / 2, 0, rot), seg=24)
        if chimney:
            N.box(name + "_chim", (0.5, 0.5, 1.4), (x + c * w * 0.28, y - s * w * 0.28, h + h * 0.3), T(B["800"]), rot=(0, 0, rot))
            for k in range(3):
                N.ball(name + f"_smoke{k}", 0.28 + k * 0.1, (x + c * w * 0.28 + k * 0.25, y - s * w * 0.28, h + h * 0.3 + 1.0 + k * 0.6), N.flat(B["w"]))


    # 뒷줄 (가운데는 길)
    house("hB1", -7.2, 9.6, 4.2, 3.2, 5.0, "flat", rows=3)
    house("hB2", -3.2, 9.6, 3.2, 3.0, 3.6, "gable", roof_c=B["600"], chimney=True)
    house("hB3", 3.4, 9.6, 3.4, 3.0, 4.4, "flat", wall=B["100"], roof_c=B["800"], rows=2)
    house("hB4", 7.4, 9.6, 4.0, 3.2, 3.8, "gable", roof_c=B["700"], chimney=True)
    # 왼쪽 줄 (광장 쪽을 봄)
    house("hL1", -11.4, 4.5, 3.6, 3.0, 4.2, "gable", rot=-math.pi / 2, roof_c=B["500"])
    house("hL2", -11.4, -0.5, 3.6, 3.0, 3.4, "flat", rot=-math.pi / 2, wall=B["100"], roof_c=B["700"])
    # 오른쪽: 빵집 (광장 쪽을 봄)
    house("bakery", 11.4, 3.0, 5.0, 3.2, 4.0, "gable", rot=math.pi / 2, roof_c=B["800"], rows=1, door=False)
    house("hR2", 11.4, -2.8, 3.6, 3.0, 3.2, "flat", rot=math.pi / 2, wall=B["100"], roof_c=B["600"])
    # 빵집 꾸밈: 줄무늬 차양, 간판, 진열창, 빵, 가격표
    for k in range(7):
        N.box(f"awn{k}", (1.1, 0.72, 0.1), (9.55, 0.9 + k * 0.72, 2.75), T(B["w"] if k % 2 else B["600"]), rot=(0, math.radians(-22), 0))
    N.box("bk_sign", (0.12, 2.6, 0.8), (9.82, 3.0, 3.55), N.flat(B["800"]))
    N.text3d("bk_sign_t", "빵집", 0.55, (9.74, 3.0, 3.52), B["w"], FONT, rot=(math.pi / 2, 0, -math.pi / 2))
    N.box("bk_window", (0.1, 2.8, 1.4), (9.85, 3.2, 1.25), N.flat(B["100"]))
    for k in range(3):
        N.ball(f"bk_bread{k}", 0.3, (9.7, 2.3 + k * 0.85, 0.95), T(B["400"]), scale=(0.7, 1.3, 0.75))
    N.box("bk_tag", (0.06, 0.8, 0.36), (9.62, 3.2, 1.65), N.flat(B["w"]))
    N.text3d("bk_tag_t", "1,800원", 0.18, (9.58, 3.2, 1.63), B["600"], FONT, rot=(math.pi / 2, 0, -math.pi / 2))
    # 게시판 '오늘의 뉴스' (왼쪽 앞 집 벽)
    N.box("board", (0.12, 2.0, 1.3), (-9.78, -0.5, 1.7), N.flat(B["800"]))
    N.box("board_in", (0.08, 1.8, 1.05), (-9.72, -0.5, 1.65), N.flat(B["100"]))
    N.box("board_paper", (0.05, 0.9, 0.6), (-9.68, -0.5, 1.6), N.flat(B["w"]))
    N.text3d("board_t", "오늘의 뉴스", 0.2, (-9.66, -0.5, 2.46), B["w"], FONT, rot=(math.pi / 2, 0, math.pi / 2))


    # ── 광장 소품: 물방울 분수, 벤치, 가로등, 화분, 나무, 노점 ──────────
    N.cyl("ft_basin", 2.0, 0.6, (0, 2.0, 0.3), T(B["300"]), seg=40)
    N.cyl("ft_water", 1.75, 0.05, (0, 2.0, 0.6), N.flat(B["200"]), seg=40)
    N.cyl("ft_pillar", 0.35, 1.4, (0, 2.0, 1.0), T(B["400"]), seg=24)
    N.ball("ft_drop", 0.55, (0, 2.0, 2.1), T(B["600"]))
    N.cyl("ft_tip", 0.5, 0.8, (0, 2.0, 2.75), T(B["600"]), seg=24, r2=0.0)
    for k in range(8):
        ang = k * math.pi / 4
        N.ball(f"ft_spray{k}", 0.13, (math.cos(ang) * 1.0, 2.0 + math.sin(ang) * 1.0, 1.3), N.flat(B["w"]))
    for i, (x, y, r) in enumerate([(-5, -2.5, 0), (5, -2.5, 0), (-5.5, 5.5, 0.3), (5.5, 5.5, -0.3)]):
        N.box(f"bench{i}", (1.8, 0.55, 0.12), (x, y, 0.5), T(B["700"]), rot=(0, 0, r))
        N.box(f"benchback{i}", (1.8, 0.1, 0.5), (x, y + 0.25, 0.8), T(B["700"]), rot=(0, 0, r))
        for sx in (-0.75, 0.75):
            N.box(f"benchleg{i}{sx}", (0.1, 0.45, 0.45), (x + sx, y, 0.22), T(B["900"]), rot=(0, 0, r))
    for i, (x, y) in enumerate([(-8.6, -4.8), (8.6, -4.8), (-8.6, 7.5), (8.6, 7.5)]):
        N.cyl(f"lamp{i}", 0.08, 3.2, (x, y, 1.6), T(B["900"]))
        N.ball(f"lamphead{i}", 0.3, (x, y, 3.3), N.flat(B["w"]))
    for i, (x, y) in enumerate([(-2.6, -4.6), (2.6, -4.6), (-1.8, 8.2), (1.8, 8.2)]):
        N.cyl(f"pot{i}", 0.35, 0.5, (x, y, 0.25), T(B["800"]), r2=0.42)
        for k in range(3):
            N.ball(f"flower{i}{k}", 0.16, (x - 0.15 + k * 0.15, y, 0.6 + (k % 2) * 0.1), T(B["w"] if k % 2 else B["300"]))
    for i, (x, y, s) in enumerate([(-9.5, 8.8, 1.2), (9.5, 8.8, 1.0), (-9.2, -6.0, 1.1), (9.4, -6.2, 0.9), (-13.5, 12, 1.4), (13.5, 11, 1.3)]):
        N.cyl(f"trunk{i}", 0.16 * s, 1.6 * s, (x, y, 0.8 * s), T(B["800"]))
        N.ball(f"crown{i}", 1.0 * s, (x, y, 2.2 * s), T(B["500"]))
        N.ball(f"crown2{i}", 0.7 * s, (x + 0.5 * s, y - 0.2, 2.7 * s), T(B["400"]))
    # 노점 (왼쪽 앞)
    N.box("stall_table", (2.4, 1.1, 0.9), (-5.6, -0.2, 0.45), T(B["w"]))
    for sx in (-1.1, 1.1):
        N.cyl(f"stall_pole{sx}", 0.06, 2.4, (-5.6 + sx, 0.25, 1.2), T(B["800"]))
    for k in range(4):
        N.box(f"stall_top{k}", (0.62, 1.4, 0.08), (-6.5 + k * 0.6, -0.05, 2.45), T(B["600"] if k % 2 else B["w"]), rot=(math.radians(12), 0, 0))
    for k in range(5):
        N.ball(f"stall_fruit{k}", 0.17, (-6.4 + k * 0.4, -0.3, 1.02), T(B["400"] if k % 2 else B["500"]))


    # ── 뒤층: 먼 언덕·나무·구름·해 (옅게) ───────────────────────────
    for i, (x, r, h) in enumerate([(-30, 16, 0.35), (-6, 20, 0.28), (22, 18, 0.33), (45, 15, 0.3)]):
        N.ball(f"hill{i}", r, (x, 48 + i * 3, -r * 0.55), T(N.layer_tint(B["200"], 0.6)), scale=(1.4, 1.0, 1.0))
    for i in range(9):
        x = -26 + i * 6.5
        N.ball(f"fartree{i}", 1.2, (x, 40, 2.0 + (i % 3) * 0.6), T(N.layer_tint(B["300"], 0.8)))
    for i, (x, z, s) in enumerate([(-14, 16, 1.4), (4, 19, 1.1), (18, 15, 1.3), (-4, 13, 0.9)]):
        for k, (dx, dz, r) in enumerate([(0, 0, 1.6), (1.6, 0.3, 1.2), (-1.5, 0.1, 1.1)]):
            N.ball(f"cloud{i}{k}", r * s, (x + dx * s, 60, z + dz * s), N.flat(B["w"]), scale=(1.3, 0.6, 0.8))
    N.ball("sun", 3.0, (16, 62, 24), N.flat(B["200"]))



