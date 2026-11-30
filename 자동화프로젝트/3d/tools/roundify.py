"""방울이 3D 모델을 동글동글하게 다듬는다 (Blender 5.x bpy, 헤드리스).

사용:
  python roundify.py -- <입력.blend> <출력.blend> <출력.glb> [몸통깊이배율=1.2]

순서
1) 몸통 앞뒤(Y) 두께를 키워 옆에서 봐도 동그랗게. 눈·눈동자·입도 같은 비율로 옮긴다.
2) 원래 가느다란 팔다리는 뼈 쪽으로 오므려 숨기고,
   메타볼(서로 녹아 붙는 공)로 통통한 팔 + 공 손, 정강이, 콩 모양 발을 새로 만든다.
3) 몸통과 새 팔다리를 복셀 리메시로 한 덩어리로 합치고, 이음새를 부드럽게 다듬는다.
4) 원본 몸에서 뼈 가중치를 가까운 표면 기준으로 옮겨 오고, 살짝 번지게 한다.
뼈대·애니메이션·재질은 원본 그대로다. 2D 릴스용 플루와는 무관하다.
"""
import bpy, bmesh, sys, numpy as np
from mathutils import Vector, Quaternion

args = sys.argv[sys.argv.index("--") + 1:]
src, out_blend, out_glb = args[0], args[1], args[2]
DEPTH = float(args[3]) if len(args) > 3 else 1.2
VOXEL = 0.011

bpy.ops.wm.open_mainfile(filepath=src)
scene = bpy.context.scene
arm = bpy.data.objects["Bangul  |  Dance Rig"]
body = bpy.data.objects["Body"]
FACE = ["Eye.L", "Eye.R", "Pupil.L", "Pupil.R", "Smile"]
bones = {b.name: (np.array(b.head_local[:]), np.array(b.tail_local[:])) for b in arm.data.bones}
smooth = lambda x: x * x * (3 - 2 * x)


def select_only(*objs):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


# ── 원본 몸 복사본: 가중치 옮겨 올 기준 ──
ref = body.copy()
ref.data = body.data.copy()
ref.name = "BodyRef"
scene.collection.objects.link(ref)
ref.modifiers.clear()

# ── 1) 몸통 두께 + 원래 팔다리 오므리기 ──
me = body.data
co = np.array([v.co[:] for v in me.vertices], dtype=np.float64)
names = [g.name for g in body.vertex_groups]
gi = {n: i for i, n in enumerate(names)}
W = np.zeros((len(co), len(names)))
for v in me.vertices:
    for g in v.groups:
        W[v.index, g.group] = g.weight
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
torso = sum(W[:, gi[n]] for n in ["Hips", "Chest", "Crown", "Tip"])
new = co.copy()
new[:, 1] *= 1 + (DEPTH - 1) * smooth(np.clip(torso, 0, 1))
# 팔다리 정점은 뼈 축 쪽으로 오므려 새 팔다리 속에 숨긴다
for n in ["UpperArm", "Forearm", "Hand", "Shin", "Foot", "Thigh"]:
    for side in "LR":
        name = f"{n}.{side}"
        w = W[:, gi[name]]
        m = w > 1e-3
        h, t = bones[name]
        d = t - h
        tt = np.clip(((new[m] - h) @ d) / (d @ d), 0, 1)
        c = h + tt[:, None] * d
        k = 0.45 if n in ("UpperArm", "Forearm", "Hand") else 0.6
        new[m] = c + (new[m] - c) * (1 - (1 - k) * w[m, None])
for v, c in zip(me.vertices, new):
    v.co = c
me.update()
for n in FACE:
    o = bpy.data.objects[n]
    for v in o.data.vertices:
        v.co.y *= DEPTH
    o.data.update()

# ── 2) 메타볼 팔다리 ──
mb = bpy.data.metaballs.new("LimbsMB")
mb.resolution = mb.render_resolution = 0.009
mb.threshold = 0.6
mbo = bpy.data.objects.new("Limbs", mb)
scene.collection.objects.link(mbo)
K = 1 / 0.575  # 강도 2: 표면 반지름 ≈ 0.575 × 요소 반지름


def ball(p, R, stiff=2.0):
    e = mb.elements.new()
    e.type = "BALL"
    e.co = Vector(p)
    e.radius = R * K
    e.stiffness = stiff


def ellipsoid(p, size, quat):
    e = mb.elements.new()
    e.type = "ELLIPSOID"
    e.co = Vector(p)
    e.radius = 1.0 * K
    e.size_x, e.size_y, e.size_z = size
    e.rotation = quat
    e.stiffness = 2.0


def chain(points, radii, step=0.022):
    pts = [np.array(p) for p in points]
    seg = [(a, b) for a, b in zip(pts[:-1], pts[1:])]
    L = [np.linalg.norm(b - a) for a, b in seg]
    tot = sum(L)
    s = 0.0
    while s <= tot + 1e-9:
        acc = 0.0
        for (a, b), l in zip(seg, L):
            if s <= acc + l or (a is seg[-1][0]):
                t = min(1.0, (s - acc) / l)
                p = a + (b - a) * t
                break
            acc += l
        u = s / tot
        R = np.interp(u, np.linspace(0, 1, len(radii)), radii)
        ball(p, R)
        s += step


for side in "LR":
    ua_h, ua_t = bones[f"UpperArm.{side}"]
    fa_t = bones[f"Forearm.{side}"][1]
    hd_t = bones[f"Hand.{side}"][1]
    out = (ua_t - ua_h)
    out = out / np.linalg.norm(out)
    start = ua_h - out * 0.03  # 몸 속에서 시작해 이음새가 묻히게
    hdir = (hd_t - fa_t) / np.linalg.norm(hd_t - fa_t)
    hand_c = hd_t - hdir * 0.005
    # 팔: 어깨 쪽 살짝 굵게 → 팔꿈치 가늘게 → 손목 → 공 손
    chain([start, ua_t, fa_t, hand_c], [0.097, 0.09, 0.083, 0.088], step=0.018)
    ball(hand_c, 0.128)  # 공 손
    # 정강이
    sh_h, sh_t = bones[f"Shin.{side}"]
    chain([bones[f"Thigh.{side}"][0] + np.array([0, 0, -0.04]), sh_h, sh_t], [0.084, 0.088, 0.084], step=0.02)
    # 콩 모양 발
    fh, ft = bones[f"Foot.{side}"]
    fwd = np.array([ft[0] - fh[0], ft[1] - fh[1], 0.0])
    fwd /= np.linalg.norm(fwd)
    ang = np.arctan2(fwd[1], fwd[0])
    q = Quaternion((0, 0, 1), ang)
    ctr = np.array([(fh[0] + ft[0]) / 2 + fwd[0] * 0.025, (fh[1] + ft[1]) / 2 + fwd[1] * 0.025, 0.085])
    ellipsoid(ctr, (0.21, 0.142, 0.096), q)

bpy.context.view_layer.update()
select_only(mbo)
bpy.ops.object.convert(target="MESH")
limbs = bpy.context.view_layer.objects.active
# 발바닥 평평하게
for v in limbs.data.vertices:
    if v.co.z < 0.006:
        v.co.z = 0.006
limbs.data.update()

# ── 3) 합치고 리메시 ──
# 몸 메시에 직접 합친다(오브젝트·이름·모디파이어 유지)
arm_mod = body.modifiers.get("Dance skeleton")
select_only(body, limbs)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
rm = body.modifiers.new("Remesh", "REMESH")
rm.mode = "VOXEL"
rm.voxel_size = VOXEL
rm.adaptivity = 0.0
rm.use_smooth_shade = True
bpy.ops.object.modifier_move_to_index(modifier="Remesh", index=0)
bpy.ops.object.modifier_apply(modifier="Remesh")
ls = body.modifiers.new("Soften", "LAPLACIANSMOOTH")
ls.iterations = 6
ls.lambda_factor = 0.6
ls.lambda_border = 0.0
ls.use_volume_preserve = True
ls.use_normalized = True
bpy.ops.object.modifier_move_to_index(modifier="Soften", index=0)
bpy.ops.object.modifier_apply(modifier="Soften")
dc = body.modifiers.new("Lighten", "DECIMATE")
dc.ratio = 0.42
bpy.ops.object.modifier_move_to_index(modifier="Lighten", index=0)
bpy.ops.object.modifier_apply(modifier="Lighten")
for p in body.data.polygons:
    p.use_smooth = True

# ── 4) 가중치 옮기기 ──
body.vertex_groups.clear()
for n in names:
    body.vertex_groups.new(name=n)
dt = body.modifiers.new("Weights", "DATA_TRANSFER")
dt.object = ref
dt.use_vert_data = True
dt.data_types_verts = {"VGROUP_WEIGHTS"}
dt.vert_mapping = "POLYINTERP_NEAREST"
dt.layers_vgroup_select_src = "ALL"
dt.layers_vgroup_select_dst = "NAME"
bpy.ops.object.modifier_move_to_index(modifier="Weights", index=0)
bpy.ops.object.modifier_apply(modifier="Weights")
select_only(body)
bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.5, repeat=3, expand=0.0)
bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
bpy.ops.object.mode_set(mode="OBJECT")
bpy.data.objects.remove(ref)
if arm_mod:
    arm_mod.object = arm

bpy.ops.wm.save_as_mainfile(filepath=out_blend)

# ── GLB 내보내기 (바닥·카메라·조명 제외) ──
select_only(arm, body, *[bpy.data.objects[n] for n in FACE])
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True, export_animations=True, export_skins=True, export_apply=False)
print("done verts", len(body.data.vertices), "faces", len(body.data.polygons), "depth", DEPTH)
