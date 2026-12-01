"""블렌더(5.3)에서 '3D로 잡고 2D처럼 보이게' 만드는 도구 모음.

흐름 (레퍼런스 영상 + Blender Studio 사례):
  1) 블록아웃: 기본 도형으로 공간(바닥·벽·건물)을 세운다           → box(), cyl(), ground()
  2) 카메라: 샷 앵글과 움직임을 먼저 확정, 2프레임마다 끊어 움직여 2D 느낌 → stepped_camera()
  3) 셰이딩: 조명 효과는 최소, Shader to RGB → 단계 색(2~3단)         → toon()
  4) 선화: 그리스 펜슬 Line Art 로 윤곽선                              → lineart()
  5) 캐릭터: 2D 로 그린(렌더한) 그림 시퀀스를 3D 동선 위 판에 붙인다     → sprite()
  6) 질감: 종이 질감은 렌더 뒤 곱하기(multiply)로 덮는다 (ffmpeg)       → paper_overlay_cmd()
  7) 깊이: 먼 층일수록 옅고 채도 낮게(대기 원근)                         → layer_tint()

렌더: EEVEE 는 OpenGL 이 필요하다. GPU 가 없는 서버에서는
  xvfb-run -a -s "-screen 0 1280x1024x24" python 스크립트.py
로 가상 디스플레이 + Mesa(llvmpipe) 소프트웨어 렌더로 돌린다 (느리지만 동작).
"""
import math
import bmesh
import bpy
from mathutils import Vector


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


def hexmix(a, b, t):
    """두 hex 색을 섞는다 (대기 원근용)."""
    a, b = a.lstrip("#"), b.lstrip("#")
    ca = [int(a[i:i + 2], 16) for i in (0, 2, 4)]
    cb = [int(b[i:i + 2], 16) for i in (0, 2, 4)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(ca, cb))


# ── 장면 설정 ────────────────────────────────────────────────
def setup(width=1080, height=1920, fps=30, frames=120, world="#F3F0E8", samples=8):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.eevee.taa_render_samples = samples
    sc.render.resolution_x, sc.render.resolution_y = width, height
    sc.render.fps = fps
    sc.frame_start, sc.frame_end = 1, frames
    # 색이 그대로 나오게 (2D 그림체)
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = srgb(world)
    bg.inputs[1].default_value = 1.0
    sc.world = w
    # 빛은 하나만: 장면 전체 같은 방향(왼쪽 위 앞) → 명암 방향이 일정
    sun = bpy.data.lights.new("key", "SUN")
    sun.energy = 3.0
    so = bpy.data.objects.new("key", sun)
    sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(55), math.radians(-25), math.radians(-35))
    return sc


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


# ── 툰 재질: Shader to RGB → 단계 색 → Emission ─────────────────
_mats = {}


def toon(base, shade=None, light=None, split=0.42, hi=0.85):
    """base 색 하나로 2~3단 명암. shade/light 를 안 주면 base 에서 자동으로 만든다."""
    key = (base, shade, light, split, hi)
    if key in _mats:
        return _mats[key]
    shade = shade or hexmix(base, "#0A1A4A", 0.28)
    light = light or hexmix(base, "#FFFFFF", 0.12)
    m = bpy.data.materials.new(f"toon_{base}")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    d = nt.nodes.new("ShaderNodeBsdfDiffuse")
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    cr = nt.nodes.new("ShaderNodeValToRGB")
    ramp = cr.color_ramp
    ramp.interpolation = "CONSTANT"
    ramp.elements[0].color = srgb(shade)
    ramp.elements[1].position = split
    ramp.elements[1].color = srgb(base)
    e3 = ramp.elements.new(hi)
    e3.color = srgb(light)
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(d.outputs[0], s2r.inputs[0])
    nt.links.new(s2r.outputs[0], cr.inputs[0])
    nt.links.new(cr.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0])
    _mats[key] = m
    return m


def flat(color, strength=1.0):
    """명암 없는 단색 (하늘·먼 배경·그림자 원판)."""
    key = ("flat", color, strength)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(f"flat_{color}")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = srgb(color)
    em.inputs[1].default_value = strength
    nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0])
    _mats[key] = m
    return m


def layer_tint(color, depth):
    """대기 원근: depth 0(앞)~1(가장 뒤) 만큼 종이색 쪽으로 옅게."""
    return hexmix(color, "#E8EEF8", 0.62 * depth)


# ── 블록아웃 도형 ────────────────────────────────────────────
def _obj(name, bm, m, smooth=False, bevel=0.0, lineart=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new("bv", "BEVEL")
        md.width = bevel
        md.segments = 2
    if not lineart:
        o.lineart.usage = "EXCLUDE"
    return o


def box(name, size, loc, m, bevel=0.0, rot=(0, 0, 0), lineart=True):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = _obj(name, bm, m, bevel=bevel, lineart=lineart)
    o.location = loc
    o.rotation_euler = rot
    return o


def cyl(name, r, depth, loc, m, rot=(0, 0, 0), seg=24, r2=None, lineart=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    o = _obj(name, bm, m, lineart=lineart)
    o.location = loc
    o.rotation_euler = rot
    return o


def ball(name, r, loc, m, scale=(1, 1, 1), lineart=True):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=r)
    o = _obj(name, bm, m, smooth=True, lineart=lineart)
    o.location = loc
    o.scale = scale
    return o


def ground(size, m, z=0.0):
    return box("ground", (size, size, 0.1), (0, 0, z - 0.05), m)


# ── 카메라: 2프레임마다 끊어서 움직이기 ────────────────────────
def camera(loc, rot_deg, lens=35, ortho=None):
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    if ortho:
        cd.type = "ORTHO"
        cd.ortho_scale = ortho
    o = link(bpy.data.objects.new("cam", cd))
    o.location = loc
    o.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    bpy.context.scene.camera = o
    return o


def stepped_camera(cam, path, frames, step=2):
    """path(f) -> (x,y,z) 를 step 프레임마다 한 번씩만 갱신 (on twos). 3D 시차가 덜 매끄러워 2D 처럼 보인다."""
    for f in range(1, frames + 1):
        g = ((f - 1) // step) * step + 1
        cam.location = path(g)
        cam.keyframe_insert("location", frame=f)
    for fc in _fcurves(cam):
        for k in fc.keyframe_points:
            k.interpolation = "CONSTANT"


def _fcurves(obj):
    ad = obj.animation_data
    if not ad or not ad.action:
        return []
    act = ad.action
    if hasattr(act, "fcurves"):
        return list(act.fcurves)
    # Blender 4.4+ 레이어드 액션
    out = []
    for layer in act.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                out.extend(bag.fcurves)
    return out


# ── 선화: 그리스 펜슬 Line Art ───────────────────────────────
def lineart(color="#0A1A4A", radius=0.012, crease=140):
    bpy.ops.object.grease_pencil_add(type="LINEART_SCENE")
    o = bpy.context.object
    o.lineart.usage = "EXCLUDE"
    md = o.modifiers[0]
    md.radius = radius
    md.crease_threshold = math.radians(crease)
    md.use_intersection = True
    md.use_crease = True
    mt = o.data.materials[0]
    mt.grease_pencil.color = srgb(color)
    return o


# ── 2D 캐릭터: 그림 시퀀스를 3D 동선 위 판에 ────────────────────
def sprite(name, first_png, nframes, height, loc, cam, start=1):
    """투명 PNG 시퀀스를 판에 붙이고 항상 카메라를 보게 한다. 판의 아래 가운데가 발 위치."""
    img = bpy.data.images.load(first_png)
    img.source = "SEQUENCE"
    w = height * img.size[0] / img.size[1]
    bm = bmesh.new()
    for x, z in ((-w / 2, 0), (w / 2, 0), (w / 2, height), (-w / 2, height)):
        bm.verts.new((x, 0, z))
    f = bm.faces.new(bm.verts)
    uv = bm.loops.layers.uv.new()
    for lp, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        lp[uv].uv = (u, v)
    m = bpy.data.materials.new(name + "_m")
    m.use_nodes = True
    # DITHERED: 깊이를 써서 뒤의 선화·물체가 비쳐 보이지 않는다
    m.surface_render_method = "DITHERED"
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    tx = nt.nodes.new("ShaderNodeTexImage")
    tx.image = img
    tx.image_user.frame_duration = nframes
    tx.image_user.frame_start = start
    tx.image_user.use_auto_refresh = True
    tx.interpolation = "Closest" if height < 0 else "Linear"
    em = nt.nodes.new("ShaderNodeEmission")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(tx.outputs["Color"], em.inputs[0])
    cut = nt.nodes.new("ShaderNodeMath")
    cut.operation = "GREATER_THAN"
    cut.inputs[1].default_value = 0.5
    nt.links.new(tx.outputs["Alpha"], cut.inputs[0])
    nt.links.new(cut.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], nt.nodes["Material Output"].inputs[0])
    o = _obj(name, bm, m, lineart=False)
    o.location = loc
    c = o.constraints.new("LOCKED_TRACK")
    c.target = cam
    c.lock_axis = "LOCK_Z"
    c.track_axis = "TRACK_NEGATIVE_Y"
    # 접지 그림자 (발밑 납작한 원판)
    sh = cyl(name + "_shadow", w * 0.32, 0.01, (0, 0, 0.012), flat("#C9D3E6"), seg=32, lineart=False)
    sh.scale = (1, 0.45, 1)
    return o, sh


def key_path(obj, frames, path, attr="location"):
    for f in range(1, frames + 1):
        setattr(obj, attr, path(f))
        obj.keyframe_insert(attr, frame=f)


# ── 렌더 후 종이 질감 (ffmpeg multiply) ───────────────────────
def paper_overlay_cmd(frames_glob, paper_png, out_mp4, fps=30, strength=0.85):
    return [
        "ffmpeg", "-y", "-framerate", str(fps), "-pattern_type", "glob", "-i", frames_glob, "-loop", "1", "-i", paper_png,
        "-filter_complex",
        f"[1:v][0:v]scale2ref[p][v];[v][p]blend=all_mode=multiply:all_opacity={strength},format=yuv420p",
        "-shortest", "-c:v", "libx264", "-crf", "16", out_mp4,
    ]


# ── 2패스 렌더: 배경(3D+선화) / 캐릭터(2D 판, 나머지는 가림막) ──────────
# 그리스 펜슬 선화가 있으면 EEVEE 가 반투명·디더 재질의 깊이를 무시해 선과 뒤 물체가 캐릭터 위로 그려진다.
# 그래서 실제 제작처럼 배경과 캐릭터를 따로 뽑아 합친다. 앞에 있는 물체는 가림막(holdout)이라 캐릭터를 제대로 가린다.
def render_passes(frames, out_dir, sprites, line_obj):
    import os
    import time
    sc = bpy.context.scene
    os.makedirs(os.path.join(out_dir, "bg"), exist_ok=True)
    os.makedirs(os.path.join(out_dir, "fg"), exist_ok=True)
    others = [o for o in sc.objects if o.type == "MESH" and o not in sprites]
    # 1) 배경
    for s in sprites:
        s.hide_render = True
    line_obj.hide_render = False
    sc.render.film_transparent = False
    for f in frames:
        sc.frame_set(f)
        sc.render.filepath = os.path.join(out_dir, "bg", f"{f:04d}.png")
        t = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"bg {f} {time.time() - t:.1f}s", flush=True)
    # 2) 캐릭터
    for s in sprites:
        s.hide_render = False
    line_obj.hide_render = True
    for o in others:
        o.is_holdout = True
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    for f in frames:
        sc.frame_set(f)
        sc.render.filepath = os.path.join(out_dir, "fg", f"{f:04d}.png")
        t = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"fg {f} {time.time() - t:.1f}s", flush=True)


def composite_cmd(out_dir, paper_png, out_mp4, fps=30, size=(1080, 1920), paper=0.9):
    """배경 위에 캐릭터를 얹고 종이 질감을 곱한 뒤 최종 크기로."""
    import os
    w, h = size
    return [
        "ffmpeg", "-y", "-framerate", str(fps), "-pattern_type", "glob", "-i", os.path.join(out_dir, "bg", "*.png"),
        "-framerate", str(fps), "-pattern_type", "glob", "-i", os.path.join(out_dir, "fg", "*.png"),
        "-loop", "1", "-i", paper_png,
        "-filter_complex",
        f"[0:v][1:v]overlay=format=auto[c];[c]scale={w}:{h}:flags=lanczos[s];[2:v]scale={w}:{h}[p];"
        f"[s][p]blend=all_mode=multiply:all_opacity={paper},format=yuv420p",
        "-shortest", "-c:v", "libx264", "-crf", "16", "-r", str(fps), out_mp4,
    ]


# ── 마을 세트용 추가 도구 ────────────────────────────────────
def look_at(cam, target):
    d = Vector(target) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def text3d(name, body, size, loc, color, font_path, rot=(math.pi / 2, 0, 0), depth=0.02):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.font = bpy.data.fonts.load(font_path, check_existing=True)
    cu.size = size
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = depth
    o = link(bpy.data.objects.new(name, cu))
    o.data.materials.append(flat(color))
    o.location = loc
    o.rotation_euler = rot
    o.lineart.usage = "EXCLUDE"
    return o


def gable(name, w, d, h, loc, m, rot_z=0.0):
    """박공지붕(삼각 기둥): 폭 w(x), 깊이 d(y), 높이 h. loc = 지붕 밑면 가운데."""
    bm = bmesh.new()
    pts = [(-w / 2, 0), (w / 2, 0), (0, h)]
    front = [bm.verts.new((x, -d / 2, z)) for x, z in pts]
    back = [bm.verts.new((x, d / 2, z)) for x, z in pts]
    bm.faces.new(front[::-1])
    bm.faces.new(back)
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = _obj(name, bm, m)
    o.location = loc
    o.rotation_euler = (0, 0, rot_z)
    return o


def cutout(name, png, height, loc, cam, full_track=True):
    """한 장짜리 2D 그림(투명 PNG)을 세운다. full_track=True 면 어느 각도에서도 카메라를 정면으로 본다."""
    img = bpy.data.images.load(png, check_existing=True)
    w = height * img.size[0] / img.size[1]
    bm = bmesh.new()
    for x, z in ((-w / 2, 0), (w / 2, 0), (w / 2, height), (-w / 2, height)):
        bm.verts.new((x, 0, z))
    f = bm.faces.new(bm.verts)
    uv = bm.loops.layers.uv.new()
    for lp, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        lp[uv].uv = (u, v)
    m = bpy.data.materials.new(name + "_m")
    m.use_nodes = True
    m.surface_render_method = "DITHERED"
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    tx = nt.nodes.new("ShaderNodeTexImage")
    tx.image = img
    em = nt.nodes.new("ShaderNodeEmission")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    cut = nt.nodes.new("ShaderNodeMath")
    cut.operation = "GREATER_THAN"
    cut.inputs[1].default_value = 0.5
    nt.links.new(tx.outputs["Color"], em.inputs[0])
    nt.links.new(tx.outputs["Alpha"], cut.inputs[0])
    nt.links.new(cut.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], nt.nodes["Material Output"].inputs[0])
    o = _obj(name, bm, m, lineart=False)
    o.location = loc
    c = o.constraints.new("DAMPED_TRACK" if full_track else "LOCKED_TRACK")
    c.target = cam
    c.track_axis = "TRACK_NEGATIVE_Y"
    if not full_track:
        c.lock_axis = "LOCK_Z"
    return o
