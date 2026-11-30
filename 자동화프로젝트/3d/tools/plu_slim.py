"""살 뺀 플루(사람형) 3D 모델 만들기 — Blender 5.x bpy, 헤드리스.

사용:
  python plu_slim.py -- <원본 Bangul_Dance.blend> <출력 폴더>

결과 (출력 폴더)
  Plu_Slim.blend                     편집용 원본
  Plu_Slim.glb                       리그 포함 (three.js / Remotion 용)
  Plu_Slim.fbx                       리그 포함, Mixamo 뼈 이름 (Mixamo·Unity·Unreal 리타깃용)
  Plu_Slim_mesh_for_mixamo.fbx       뼈 없는 메시만 (Mixamo 자동 리깅에 올릴 때)

설계
- 머리: 원래 플루 물방울(얼굴·꼭지 그대로). 원래 짧은 팔다리는 몸 속으로 접어 넣고 지운다.
- 몸: 메타볼로 목·몸통·어깨·팔·벙어리장갑 손(엄지)·다리·발을 만들고, 머리와 함께 복셀 리메시로 한 덩어리로.
- 뼈대: Mixamo 표준 이름(mixamorig:Hips …), T자세, 사람 비율의 관절 위치 → 사람 춤 데이터를 그대로 입힐 수 있다.
  물방울 꼭지는 Head 아래 'Plu_Tip' 뼈로 따로 흔들 수 있다.
- 피부 가중치: 자동(열 확산) 가중치. 눈·눈동자·입은 Head 뼈에 100%.
"""
import bpy, sys, os, numpy as np
from mathutils import Vector, Quaternion

args = sys.argv[sys.argv.index("--") + 1:]
src, outdir = args[0], args[1]
os.makedirs(outdir, exist_ok=True)

bpy.ops.wm.open_mainfile(filepath=src)
scene = bpy.context.scene
old_arm = bpy.data.objects["Bangul  |  Dance Rig"]
body = bpy.data.objects["Body"]
FACE = [bpy.data.objects[n] for n in ["Eye.L", "Eye.R", "Pupil.L", "Pupil.R", "Smile"]]
old_bones = {b.name: (np.array(b.head_local[:]), np.array(b.tail_local[:])) for b in old_arm.data.bones}


def select_only(*objs):
    for o in bpy.context.view_layer.objects:
        if o is not None:
            o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


# ── 0) 원래 리그에서 떼어 내기 ──
for o in [body] + FACE:
    o.modifiers.clear()
    o.parent = None
    o.vertex_groups.clear() if o is not body else None

# ── 1) 원래 몸 = 머리. 짧은 팔다리는 몸 속으로 접는다 ──
me = body.data
co = np.array([v.co[:] for v in me.vertices], dtype=np.float64)
names = [g.name for g in body.vertex_groups]
gi = {n: i for i, n in enumerate(names)}
W = np.zeros((len(co), len(names)))
for v in me.vertices:
    for g in v.groups:
        W[v.index, g.group] = g.weight
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
# 팔다리 정점은 가장 가까운 '몸통 표면' 정점으로 눌러 붙여 납작하게 없앤다(움푹 패지 않게)
from mathutils.kdtree import KDTree
torso_w = W[:, [gi[n] for n in ["Hips", "Chest", "Crown", "Tip"]]].sum(1)
limb_w = 1 - torso_w
surf = np.where(torso_w > 0.97)[0]
kd = KDTree(len(surf))
for i, idx in enumerate(surf):
    kd.insert(co[idx], i)
kd.balance()
# 팔 자리 주변 몸통 표면에 축 정렬 타원체를 최소제곱으로 맞춘다: A x² + B y² + C z² + D z + E = 1
band = surf[(co[surf, 2] > 0.35) & (co[surf, 2] < 1.45)]
x, y, z = co[band, 0], co[band, 1], co[band, 2]
best = None
for z0 in np.linspace(0.8, 1.1, 31):
    M = np.stack([x * x, y * y, (z - z0) ** 2], 1)
    sol, res, *_ = np.linalg.lstsq(M, np.ones_like(z), rcond=None)
    if (sol > 0).all():
        err = float(((M @ sol - 1) ** 2).mean())
        if best is None or err < best[0]:
            best = (err, z0, sol)
_, z0, (A, B, C) = best
EC = np.array([0.0, 0.0, z0])
ER = 1 / np.sqrt(np.array([A, B, C]))
print("fitted ellipsoid center", np.round(EC, 3), "radii", np.round(ER, 3))
def on_ellipsoid(p):
    q = (p - EC) / ER
    return EC + ER * q / max(np.linalg.norm(q), 1e-6)
new = co.copy()
for i in np.where(limb_w > 0.02)[0]:
    _, j, _ = kd.find(on_ellipsoid(co[i]))
    t = min(1.0, limb_w[i] * 1.5)
    # 팔 쪽일수록 타원 곡면, 테두리일수록 바로 옆 실제 표면 → 튀어나온 테두리 없이 이어진다
    new[i] = on_ellipsoid(co[i]) * t + co[surf[j]] * (1 - t)
body.vertex_groups.clear()

# 머리 크기·위치: 폭 ~0.9, 아래쪽이 목(z≈1.60)에 닿게. 앞뒤는 10% 더 둥글게.
S = 0.68
DEPTH = 1.1
core = (W[:, [gi[n] for n in ["Hips", "Chest", "Crown", "Tip"]]].sum(1) > 0.9)
zmin = new[core, 2].min()
NECK_Z = 1.60
def head_xf(p):
    q = p.copy()
    q[:, 1] *= DEPTH
    q *= S
    q[:, 2] += NECK_Z - zmin * S
    return q
new = head_xf(new)
for v, c in zip(me.vertices, new):
    v.co = c
me.update()
for o in FACE:
    c = np.array([v.co[:] for v in o.data.vertices])
    c = head_xf(c)
    for v, p in zip(o.data.vertices, c):
        v.co = p
    o.data.update()
tip_old_h, tip_old_t = old_bones["Tip"]
crown_h = old_bones["Crown"][0]
TIP_H = head_xf(np.array([crown_h + (tip_old_h - crown_h) * 0.55]))[0]
TIP_T = head_xf(np.array([tip_old_t]))[0]
HEAD_TOP = new[:, 2].max()

# 팔 구멍을 덮은 평평한 판이 원래 곡면처럼 볼록하도록, 물방울 아랫부분 모양의 타원체를 머리 속에 채운다
bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1.0)
fill = bpy.context.view_layer.objects.active
fill.name = "HeadFill"
c0 = head_xf(np.array([[0.0, 0.0, 0.95]]))[0]
fill.location = Vector(c0)
fill.scale = Vector((0.715 * S * 0.985, 0.583 * DEPTH * S * 0.985, 0.86 * S * 0.985))
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# ── 2) 메타볼 몸 ──
mb = bpy.data.metaballs.new("BodyMB")
mb.resolution = mb.render_resolution = 0.008
mb.threshold = 0.6
mbo = bpy.data.objects.new("BodyMB", mb)
scene.collection.objects.link(mbo)
K = 1 / 0.575


def ball(p, R):
    e = mb.elements.new()
    e.type = "BALL"
    e.co = Vector(p)
    e.radius = R * K
    e.stiffness = 2.0


def ellipsoid(p, size, quat=Quaternion()):
    e = mb.elements.new()
    e.type = "ELLIPSOID"
    e.co = Vector(p)
    e.radius = 1.0 * K
    e.size_x, e.size_y, e.size_z = size
    e.rotation = quat
    e.stiffness = 2.0


def chain(points, radii, step=0.014):
    pts = [np.array(p, float) for p in points]
    L = [np.linalg.norm(b - a) for a, b in zip(pts[:-1], pts[1:])]
    tot = sum(L)
    s = 0.0
    while s <= tot + 1e-9:
        acc = 0.0
        for (a, b), l in zip(zip(pts[:-1], pts[1:]), L):
            if s <= acc + l + 1e-9:
                p = a + (b - a) * min(1.0, (s - acc) / l)
                break
            acc += l
        ball(p, float(np.interp(s / tot, np.linspace(0, 1, len(radii)), radii)))
        s += step


# 관절 위치 (Z 위, 얼굴은 -Y 쪽을 본다, 캐릭터의 왼쪽 = +X)
J = {
    "hips": (0, 0, 0.98), "spine": (0, 0, 1.10), "spine1": (0, 0, 1.25), "spine2": (0, 0, 1.40), "neck": (0, 0, 1.55), "head": (0, 0, 1.68),
    "sh": (0.06, 0, 1.49), "arm": (0.24, 0, 1.50), "elbow": (0.64, 0, 1.50), "wrist": (1.00, 0, 1.50), "hand_end": (1.17, 0, 1.50),
    "hip": (0.12, 0, 0.98), "knee": (0.13, -0.01, 0.53), "ankle": (0.13, 0.01, 0.11), "toe": (0.14, -0.13, 0.035), "toe_end": (0.14, -0.23, 0.035),
}
# 목·몸통 (머리 아래에서 자연스럽게 가늘어지는 몸)
chain([(0, 0, 1.90), (0, 0, 1.74), (0, 0, 1.60), (0, 0, 1.46), (0, 0, 1.30), (0, 0, 1.12), (0, 0, 0.96)], [0.24, 0.19, 0.16, 0.17, 0.158, 0.15, 0.165], step=0.012)
ellipsoid((0, 0.01, 1.30), (0.17, 0.12, 0.22))
ellipsoid((0, 0.0, 1.66), (0.25, 0.21, 0.15))  # 물방울 아래 → 몸통 이음 살
ellipsoid((0, 0.015, 1.00), (0.17, 0.125, 0.10))
for sx in (1, -1):
    X = lambda p: (sx * p[0], p[1], p[2])
    # 어깨 → 팔 → 손목
    chain([X((0.10, 0, 1.47)), X(J["arm"]), X(J["elbow"]), X(J["wrist"])], [0.085, 0.072, 0.062, 0.056], step=0.012)
    # 벙어리장갑 손 + 엄지 (손바닥이 아래, 엄지는 앞쪽)
    ellipsoid(X((1.085, 0.0, 1.50)), (0.095, 0.075, 0.05))
    chain([X((1.04, -0.03, 1.50)), X((1.07, -0.085, 1.505)), X((1.10, -0.115, 1.51))], [0.034, 0.03, 0.028], step=0.01)
    # 다리
    chain([X((0.11, 0, 1.00)), X(J["hip"]), X(J["knee"]), X(J["ankle"])], [0.10, 0.098, 0.078, 0.064], step=0.012)
    # 발 (앞으로 둥근 신발 모양, 바닥 평평)
    ellipsoid(X((0.135, -0.07, 0.065)), (0.085, 0.165, 0.07))

bpy.context.view_layer.update()
select_only(mbo)
bpy.ops.object.convert(target="MESH")
limbs = bpy.context.view_layer.objects.active
for v in limbs.data.vertices:
    if v.co.z < 0.004:
        v.co.z = 0.004
limbs.data.update()

# ── 3) 머리 + 몸 합치기 ──
select_only(body, limbs, fill)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
rm = body.modifiers.new("Remesh", "REMESH")
rm.mode = "VOXEL"
rm.voxel_size = 0.0075
rm.use_smooth_shade = True
bpy.ops.object.modifier_apply(modifier="Remesh")
# 옛 팔 자리(옆머리)만 집중적으로 매끈하게: Taubin 스무딩(부피 유지)
bm_co = np.array([v.co[:] for v in body.data.vertices])
edges = np.array([e.vertices[:] for e in body.data.edges])
deg = np.bincount(edges.ravel(), minlength=len(bm_co)).astype(float)
def lap(p):
    acc = np.zeros_like(p)
    np.add.at(acc, edges[:, 0], p[edges[:, 1]])
    np.add.at(acc, edges[:, 1], p[edges[:, 0]])
    return acc / np.maximum(deg, 1)[:, None] - p
mask = np.zeros(len(bm_co))
# 1) 팔 자리에서 타원 곡면보다 안쪽으로 들어간 점은 곡면까지 밀어낸다
EC_w = head_xf(np.array([EC]))[0]
ER_w = ER * np.array([S, S * DEPTH, S])
for sx in (1, -1):
    pc = head_xf(np.array([[sx * 0.70, 0.0, 0.95]]))[0]
    d = np.linalg.norm(bm_co - pc, axis=1)
    w = np.clip((0.26 - d) / 0.10, 0, 1)
    sel = w > 0
    q = (bm_co[sel] - EC_w) / ER_w
    r = np.linalg.norm(q, axis=1)
    push = np.where(r < 1, 1 / np.maximum(r, 1e-6), 1.0)
    target = EC_w + (bm_co[sel] - EC_w) * push[:, None]
    bm_co[sel] = bm_co[sel] + (target - bm_co[sel]) * w[sel, None]
for sx in (1, -1):
    pc = head_xf(np.array([[sx * 0.70, 0.0, 0.95]]))[0]
    d = np.linalg.norm(bm_co - pc, axis=1)
    mask = np.maximum(mask, np.clip((0.30 - d) / 0.12, 0, 1))
mask = (mask * mask * (3 - 2 * mask))[:, None]
for _ in range(25):
    bm_co += 0.6 * mask * lap(bm_co)
    bm_co -= 0.63 * mask * lap(bm_co)
for v, c in zip(body.data.vertices, bm_co):
    v.co = c
body.data.update()
ls = body.modifiers.new("Soften", "LAPLACIANSMOOTH")
ls.iterations = 5
ls.lambda_factor = 0.55
ls.use_volume_preserve = True
ls.use_normalized = True
bpy.ops.object.modifier_apply(modifier="Soften")
dc = body.modifiers.new("Lighten", "DECIMATE")
dc.ratio = 0.35
bpy.ops.object.modifier_apply(modifier="Lighten")
for p in body.data.polygons:
    p.use_smooth = True
body.name = "Plu_Body"

# ── 4) 원래 리그·애니메이션 지우기 ──
bpy.data.objects.remove(old_arm)
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)
bpy.context.view_layer.update()

# ── 5) Mixamo 표준 뼈대 (T자세) ──
arm_data = bpy.data.armatures.new("Plu_Slim_Rig")
rig = bpy.data.objects.new("Plu_Slim_Rig", arm_data)
scene.collection.objects.link(rig)
select_only(rig)
bpy.ops.object.mode_set(mode="EDIT")
eb = arm_data.edit_bones
P = "mixamorig:"


def bone(name, h, t, parent=None, connect=False):
    b = eb.new(P + name if not name.startswith("Plu_") else name)
    b.head = Vector(h)
    b.tail = Vector(t)
    if parent:
        b.parent = eb[P + parent if not parent.startswith("Plu_") else parent]
        b.use_connect = connect
    return b


bone("Hips", J["hips"], J["spine"])
bone("Spine", J["spine"], J["spine1"], "Hips", True)
bone("Spine1", J["spine1"], J["spine2"], "Spine", True)
bone("Spine2", J["spine2"], J["neck"], "Spine1", True)
bone("Neck", J["neck"], J["head"], "Spine2", True)
bone("Head", J["head"], (0, 0, J["head"][2] + 0.55), "Neck", True)
bone("HeadTop_End", (0, 0, J["head"][2] + 0.55), (0, 0, HEAD_TOP), "Head", True)
bone("Plu_Tip", tuple(TIP_H), tuple(TIP_T), "Head", False)
for side, sx in (("Left", 1), ("Right", -1)):
    X = lambda p: (sx * p[0], p[1], p[2])
    bone(f"{side}Shoulder", X(J["sh"]), X(J["arm"]), "Spine2")
    bone(f"{side}Arm", X(J["arm"]), X(J["elbow"]), f"{side}Shoulder", True)
    bone(f"{side}ForeArm", X(J["elbow"]), X(J["wrist"]), f"{side}Arm", True)
    bone(f"{side}Hand", X(J["wrist"]), X(J["hand_end"]), f"{side}ForeArm", True)
    bone(f"{side}HandThumb1", X((1.03, -0.02, 1.50)), X((1.07, -0.085, 1.505)), f"{side}Hand")
    bone(f"{side}HandThumb2", X((1.07, -0.085, 1.505)), X((1.11, -0.13, 1.51)), f"{side}HandThumb1", True)
    bone(f"{side}UpLeg", X(J["hip"]), X(J["knee"]), "Hips")
    bone(f"{side}Leg", X(J["knee"]), X(J["ankle"]), f"{side}UpLeg", True)
    bone(f"{side}Foot", X(J["ankle"]), X(J["toe"]), f"{side}Leg", True)
    bone(f"{side}ToeBase", X(J["toe"]), X(J["toe_end"]), f"{side}Foot", True)
# 뼈 roll 을 Mixamo 와 비슷하게: 팔은 손등이 위(-Z roll 0), 나머지 기본
bpy.ops.armature.select_all(action="SELECT")
bpy.ops.armature.calculate_roll(type="GLOBAL_POS_Z")
for side in ("Left", "Right"):
    for n in ("Arm", "ForeArm", "Hand", "HandThumb1", "HandThumb2", "Shoulder"):
        eb[f"{P}{side}{n}"].select = False
bpy.ops.object.mode_set(mode="OBJECT")

# ── 6) 피부 입히기 ──
select_only(body, rig)
body.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
groups = [g.name for g in body.vertex_groups]
print("weighted groups:", len(groups))
for o in FACE:
    o.parent = rig
    vg = o.vertex_groups.new(name=P + "Head")
    vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    md = o.modifiers.new("Armature", "ARMATURE")
    md.object = rig

# 바닥·카메라·조명은 그대로 두고 저장
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(outdir, "Plu_Slim.blend"))

# ── 7) 내보내기 ──
char = [rig, body] + FACE
select_only(*char)
bpy.context.view_layer.objects.active = rig
bpy.ops.export_scene.gltf(filepath=os.path.join(outdir, "Plu_Slim.glb"), export_format="GLB", use_selection=True, export_skins=True, export_animations=False)
bpy.ops.export_scene.fbx(filepath=os.path.join(outdir, "Plu_Slim.fbx"), use_selection=True, object_types={"ARMATURE", "MESH"}, add_leaf_bones=False, bake_anim=False, armature_nodetype="NULL", apply_unit_scale=True)
select_only(body, *FACE)
bpy.ops.export_scene.fbx(filepath=os.path.join(outdir, "Plu_Slim_mesh_for_mixamo.fbx"), use_selection=True, object_types={"MESH"}, use_armature_deform_only=False, bake_anim=False)
print("done", len(body.data.vertices), "verts", len(body.data.polygons), "faces; height", round(HEAD_TOP, 3))
