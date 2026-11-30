"""Generate rigged, animated CC0 folk-puppet (Kathputli-style) GLB models headlessly in Blender.

Run:
  node tools/blender.mjs run tools/blender/make_folk_puppet.py [out_dir]
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out_dir = argv[0] if argv else os.path.join(os.getcwd(), "library", "characters", "folk-puppet")
os.makedirs(out_dir, exist_ok=True)


def make_mat(name, hex_rgb, roughness=0.6):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        r, g, b = [((c / 255.0) ** 2.2) for c in hex_rgb]
        bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.25
    return mat


def add_cylinder_between(bm, p0, p1, r1, r2=None, segs=14):
    if r2 is None:
        r2 = r1
    v0, v1 = Vector(p0), Vector(p1)
    diff = v1 - v0
    length = diff.length
    if length < 1e-4:
        return
    mid = (v0 + v1) * 0.5
    rot = diff.normalized().to_track_quat("Z", "Y").to_matrix().to_4x4()
    mat = Matrix.Translation(mid) @ rot
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=length,
        matrix=mat,
    )


def add_sphere(bm, center, radius, u_segs=16, v_segs=12, scale=(1, 1, 1)):
    mat = Matrix.Translation(Vector(center)) @ Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=u_segs, v_segments=v_segs, radius=radius, matrix=mat)


def add_cone(bm, base_center, radius1, radius2, height, segs=16, rot_euler=(0, 0, 0)):
    mat = Matrix.Translation(Vector(base_center)) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=radius1,
        radius2=radius2,
        depth=height,
        matrix=mat,
    )


def add_box(bm, center, size, rot_euler=(0, 0, 0)):
    mat = (
        Matrix.Translation(Vector(center))
        @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
        @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    )
    bmesh.ops.create_cube(bm, size=1.0, matrix=mat)


def create_part_mesh(name, bm, mat, arm_obj, bone_name):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    vg = obj.vertex_groups.new(name=bone_name)
    vg.add(list(range(len(mesh.vertices))), 1.0, "REPLACE")
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    return obj


def build_armature():
    arm_data = bpy.data.armatures.new("FolkPuppetArmature")
    arm_obj = bpy.data.objects.new("FolkPuppetArmature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    bones_def = [
        ("Hips", None, (0, 0, 0.90), (0, 0, 1.04)),
        ("Spine", "Hips", (0, 0, 1.04), (0, 0, 1.24)),
        ("Chest", "Spine", (0, 0, 1.24), (0, 0, 1.44)),
        ("Neck", "Chest", (0, 0, 1.44), (0, 0, 1.52)),
        ("Head", "Neck", (0, 0, 1.52), (0, 0, 2.02)),
        # Left arm (+X)
        ("LeftArm", "Chest", (0.21, 0, 1.41), (0.29, 0, 1.15)),
        ("LeftForeArm", "LeftArm", (0.29, 0, 1.15), (0.33, -0.04, 0.90)),
        ("LeftHand", "LeftForeArm", (0.33, -0.04, 0.90), (0.34, -0.05, 0.82)),
        # Right arm (-X)
        ("RightArm", "Chest", (-0.21, 0, 1.41), (-0.29, 0, 1.15)),
        ("RightForeArm", "RightArm", (-0.29, 0, 1.15), (-0.33, -0.04, 0.90)),
        ("RightHand", "RightForeArm", (-0.33, -0.04, 0.90), (-0.34, -0.05, 0.82)),
        # Left leg (+X)
        ("LeftUpLeg", "Hips", (0.14, 0, 0.90), (0.15, 0, 0.48)),
        ("LeftLeg", "LeftUpLeg", (0.15, 0, 0.48), (0.16, 0, 0.06)),
        ("LeftFoot", "LeftLeg", (0.16, 0, 0.06), (0.16, -0.15, 0.03)),
        # Right leg (-X)
        ("RightUpLeg", "Hips", (-0.14, 0, 0.90), (-0.15, 0, 0.48)),
        ("RightLeg", "RightUpLeg", (-0.15, 0, 0.48), (-0.16, 0, 0.06)),
        ("RightFoot", "RightLeg", (-0.16, 0, 0.06), (-0.16, -0.15, 0.03)),
    ]

    created = {}
    for name, parent, head, tail in bones_def:
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = created[parent]
        b.align_roll(Vector((0, -1, 0)))
        created[name] = b

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def build_puppet_meshes(arm_obj, palette, is_female=False):
    skin = palette["skin"]
    tunic = palette["tunic"]
    lower = palette["lower"]
    trim = palette["trim"]
    brass = palette["brass"]
    ink = palette["ink"]
    hair = palette["hair"]
    shoe = palette["shoe"]

    # Torso & skirt/dhoti
    parts = [
        ("Torso_Hips", "Hips", lower, lambda bm: (
            add_cone(bm, (0, 0, 0.92), 0.24 if is_female else 0.20, 0.16, 0.24, segs=16),
        )),
        ("Torso_Sash", "Hips", trim, lambda bm: (
            add_cone(bm, (0, 0, 1.02), 0.18, 0.17, 0.06, segs=16),
        )),
        ("Torso_Spine", "Spine", tunic, lambda bm: (
            add_cone(bm, (0, 0, 1.13), 0.17, 0.15, 0.24, segs=16),
        )),
        ("Torso_Chest", "Chest", tunic, lambda bm: (
            add_cone(bm, (0, 0, 1.34), 0.15, 0.21, 0.22, segs=16),
            add_sphere(bm, (0, 0, 1.42), 0.13, scale=(1.55, 0.85, 0.65)),
        )),
        ("Torso_Neck", "Neck", skin, lambda bm: (
            add_cylinder_between(bm, (0, 0, 1.43), (0, 0, 1.56), 0.055),
        )),
        # Carved wooden puppet head + hair cap + eyes
        ("Head_Wood", "Head", skin, lambda bm: (
            add_sphere(bm, (0, 0, 1.77), 0.24, u_segs=22, v_segs=16, scale=(0.94, 0.92, 1.06)),
            add_sphere(bm, (0, -0.22, 1.75), 0.036, scale=(0.8, 1.1, 1.0)),  # nose
        )),
        ("Head_Hair", "Head", hair, lambda bm: (
            add_sphere(bm, (0, 0.03, 1.84), 0.235, u_segs=20, v_segs=14, scale=(0.96, 0.95, 0.92)),
        )),
        ("Head_Eyes", "Head", ink, lambda bm: (
            add_sphere(bm, (0.085, -0.205, 1.80), 0.026, scale=(1.1, 0.55, 1.0)),
            add_sphere(bm, (-0.085, -0.205, 1.80), 0.026, scale=(1.1, 0.55, 1.0)),
            add_box(bm, (0.085, -0.21, 1.85), (0.07, 0.02, 0.018), (0, 0, -0.1)),
            add_box(bm, (-0.085, -0.21, 1.85), (0.07, 0.02, 0.018), (0, 0, 0.1)),
        )),
        # Arms (sleeved upper + wooden forearm + brass joint pins + wooden hand)
        ("L_UpperArm", "LeftArm", tunic, lambda bm: (
            add_cylinder_between(bm, (0.21, 0, 1.41), (0.29, 0, 1.15), 0.062, 0.052),
        )),
        ("L_ShoulderPin", "LeftArm", brass, lambda bm: (
            add_sphere(bm, (0.21, 0, 1.41), 0.056),
        )),
        ("L_ForeArm", "LeftForeArm", skin, lambda bm: (
            add_sphere(bm, (0.29, 0, 1.15), 0.044),
            add_cylinder_between(bm, (0.29, 0, 1.15), (0.33, -0.04, 0.90), 0.042, 0.036),
        )),
        ("L_Hand", "LeftHand", skin, lambda bm: (
            add_sphere(bm, (0.33, -0.04, 0.87), 0.052, scale=(0.9, 0.75, 1.2)),
        )),
        ("R_UpperArm", "RightArm", tunic, lambda bm: (
            add_cylinder_between(bm, (-0.21, 0, 1.41), (-0.29, 0, 1.15), 0.062, 0.052),
        )),
        ("R_ShoulderPin", "RightArm", brass, lambda bm: (
            add_sphere(bm, (-0.21, 0, 1.41), 0.056),
        )),
        ("R_ForeArm", "RightForeArm", skin, lambda bm: (
            add_sphere(bm, (-0.29, 0, 1.15), 0.044),
            add_cylinder_between(bm, (-0.29, 0, 1.15), (-0.33, -0.04, 0.90), 0.042, 0.036),
        )),
        ("R_Hand", "RightHand", skin, lambda bm: (
            add_sphere(bm, (-0.33, -0.04, 0.87), 0.052, scale=(0.9, 0.75, 1.2)),
        )),
        # Legs (dhoti/ghagra upper + wooden calf + brass knee pin + mojari foot)
        ("L_UpLeg", "LeftUpLeg", lower, lambda bm: (
            add_cylinder_between(bm, (0.14, 0, 0.90), (0.15, 0, 0.48), 0.082, 0.062),
        )),
        ("L_KneePin", "LeftLeg", brass, lambda bm: (
            add_sphere(bm, (0.15, 0, 0.48), 0.048),
        )),
        ("L_Leg", "LeftLeg", lower if is_female else skin, lambda bm: (
            add_cylinder_between(bm, (0.15, 0, 0.48), (0.16, 0, 0.06), 0.065 if is_female else 0.046, 0.055 if is_female else 0.040),
        )),
        ("L_Foot", "LeftFoot", shoe, lambda bm: (
            add_sphere(bm, (0.16, -0.07, 0.045), 0.052, scale=(0.95, 1.85, 0.72)),
        )),
        ("R_UpLeg", "RightUpLeg", lower, lambda bm: (
            add_cylinder_between(bm, (-0.14, 0, 0.90), (-0.15, 0, 0.48), 0.082, 0.062),
        )),
        ("R_KneePin", "RightLeg", brass, lambda bm: (
            add_sphere(bm, (-0.15, 0, 0.48), 0.048),
        )),
        ("R_Leg", "RightLeg", lower if is_female else skin, lambda bm: (
            add_cylinder_between(bm, (-0.15, 0, 0.48), (-0.16, 0, 0.06), 0.065 if is_female else 0.046, 0.055 if is_female else 0.040),
        )),
        ("R_Foot", "RightFoot", shoe, lambda bm: (
            add_sphere(bm, (-0.16, -0.07, 0.045), 0.052, scale=(0.95, 1.85, 0.72)),
        )),
    ]
    for pname, bname, mat, fn in parts:
        bm = bmesh.new()
        fn(bm)
        create_part_mesh(pname, bm, mat, arm_obj, bname)


def add_variant_accessories(variant, arm_obj, palette):
    brass = palette["brass"]
    trim = palette["trim"]
    accent = palette["accent"]
    ink = palette["ink"]
    white = palette["white"]

    if variant == "FolkPuppet":
        # Mustache + small folk cap
        bm = bmesh.new()
        add_box(bm, (0.05, -0.21, 1.69), (0.09, 0.025, 0.024), (0, 0, -0.18))
        add_box(bm, (-0.05, -0.21, 1.69), (0.09, 0.025, 0.024), (0, 0, 0.18))
        create_part_mesh("Acc_Mustache", bm, ink, arm_obj, "Head")
    elif variant == "FolkPuppet_Warrior":
        # Rajasthani pagri (turban) + crest + chest sash
        bm = bmesh.new()
        add_sphere(bm, (0, 0.02, 1.94), 0.25, u_segs=20, v_segs=14, scale=(1.05, 1.05, 0.65))
        add_cone(bm, (0, -0.16, 2.02), 0.05, 0.015, 0.16, rot_euler=(0.3, 0, 0))
        create_part_mesh("Acc_Turban", bm, accent, arm_obj, "Head")
        bm2 = bmesh.new()
        add_box(bm2, (0, -0.05, 1.32), (0.36, 0.24, 0.07), (0, 0.35, 0))
        create_part_mesh("Acc_Sash", bm2, trim, arm_obj, "Chest")
    elif variant == "FolkPuppet_Female":
        # Bindi + floral bun + dupatta drape
        bm = bmesh.new()
        add_sphere(bm, (0, -0.225, 1.855), 0.020)
        create_part_mesh("Acc_Bindi", bm, accent, arm_obj, "Head")
        bm2 = bmesh.new()
        add_sphere(bm2, (0, 0.23, 1.80), 0.11)
        create_part_mesh("Acc_HairBun", bm2, palette["hair"], arm_obj, "Head")
        bm3 = bmesh.new()
        add_box(bm3, (0.12, -0.04, 1.34), (0.12, 0.26, 0.30), (0, 0.22, 0))
        create_part_mesh("Acc_Dupatta", bm3, trim, arm_obj, "Chest")
    elif variant == "FolkPuppet_King":
        # Royal mukut (golden crown) + mustache
        bm = bmesh.new()
        add_cone(bm, (0, 0, 1.97), 0.22, 0.25, 0.14, segs=18)
        for i in range(6):
            a = i * 2 * math.pi / 6
            add_cone(bm, (math.cos(a) * 0.20, math.sin(a) * 0.20, 2.08), 0.045, 0.008, 0.12)
        create_part_mesh("Acc_Crown", bm, brass, arm_obj, "Head")
        bm2 = bmesh.new()
        add_box(bm2, (0.06, -0.21, 1.69), (0.10, 0.025, 0.026), (0, 0, -0.22))
        add_box(bm2, (-0.06, -0.21, 1.69), (0.10, 0.025, 0.026), (0, 0, 0.22))
        create_part_mesh("Acc_Mustache", bm2, ink, arm_obj, "Head")
    elif variant == "FolkPuppet_Sage":
        # Topknot (jata) + white beard + tilak
        bm = bmesh.new()
        add_sphere(bm, (0, 0.02, 2.02), 0.10)
        create_part_mesh("Acc_Jata", bm, white, arm_obj, "Head")
        bm2 = bmesh.new()
        add_cone(bm2, (0, -0.17, 1.56), 0.02, 0.12, 0.24, segs=14)
        create_part_mesh("Acc_Beard", bm2, white, arm_obj, "Head")
        bm3 = bmesh.new()
        add_box(bm3, (0, -0.225, 1.86), (0.022, 0.015, 0.075))
        create_part_mesh("Acc_Tilak", bm3, trim, arm_obj, "Head")
    elif variant == "FolkPuppet_Scholar":
        # Indigo/white Nehru cap + spectacles
        bm = bmesh.new()
        add_box(bm, (0, 0, 1.98), (0.26, 0.34, 0.12))
        create_part_mesh("Acc_Cap", bm, white, arm_obj, "Head")
        bm2 = bmesh.new()
        add_cone(bm2, (0.085, -0.225, 1.80), 0.052, 0.052, 0.018, segs=16, rot_euler=(math.pi / 2, 0, 0))
        add_cone(bm2, (-0.085, -0.225, 1.80), 0.052, 0.052, 0.018, segs=16, rot_euler=(math.pi / 2, 0, 0))
        create_part_mesh("Acc_Specs", bm2, brass, arm_obj, "Head")
    elif variant == "FolkPuppet_Soldier":
        # Brass helmet + plume + chestplate
        bm = bmesh.new()
        add_sphere(bm, (0, 0, 1.88), 0.25, u_segs=20, v_segs=14, scale=(1.02, 1.02, 0.78))
        create_part_mesh("Acc_Helmet", bm, brass, arm_obj, "Head")
        bm2 = bmesh.new()
        add_box(bm2, (0, 0.02, 2.09), (0.05, 0.28, 0.12))
        create_part_mesh("Acc_Plume", bm2, accent, arm_obj, "Head")


def build_animations(arm_obj):
    if not arm_obj.animation_data:
        arm_obj.animation_data_create()
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"

    def reset_pose():
        for pb in arm_obj.pose.bones:
            pb.location = (0, 0, 0)
            pb.rotation_euler = (0, 0, 0)
            pb.scale = (1, 1, 1)

    def key_all(frame):
        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="location", frame=frame)
            pb.keyframe_insert(data_path="rotation_euler", frame=frame)

    def make_action(name, frames_fn):
        act = bpy.data.actions.new(name=name)
        act.use_fake_user = True
        arm_obj.animation_data.action = act
        frames_fn(act)
        for fc in getattr(act, "fcurves", []):
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
        reset_pose()
        return act

    def pose_bone(name, rot=(0, 0, 0), loc=(0, 0, 0)):
        pb = arm_obj.pose.bones[name]
        pb.rotation_euler = rot
        pb.location = loc

    def anim_idle(_):
        for f, s in [(1, 0), (13, 1), (25, 0), (37, -1), (49, 0)]:
            reset_pose()
            pose_bone("Hips", loc=(0, -0.015 * abs(s), 0))
            pose_bone("Spine", rot=(0.04 * s, 0, 0))
            pose_bone("Head", rot=(-0.03 * s, 0.03 * s, 0))
            pose_bone("LeftArm", rot=(0.05 * s, 0, 0.05))
            pose_bone("RightArm", rot=(-0.05 * s, 0, -0.05))
            pose_bone("LeftForeArm", rot=(-0.14, 0, 0))
            pose_bone("RightForeArm", rot=(-0.14, 0, 0))
            key_all(f)

    def anim_walk(_):
        steps = [
            (1, 0.55, -0.55, 0.15, 0.55, 0.06, 0.0),
            (7, 0.0, 0.0, 0.55, 0.15, 0.0, 0.04),
            (13, -0.55, 0.55, 0.55, 0.15, -0.06, 0.0),
            (19, 0.0, 0.0, 0.15, 0.55, 0.0, 0.04),
            (25, 0.55, -0.55, 0.15, 0.55, 0.06, 0.0),
        ]
        for f, ll, rl, lk, rk, tw, bob in steps:
            reset_pose()
            pose_bone("Hips", rot=(0.06, tw, 0), loc=(0, bob, 0))
            pose_bone("Chest", rot=(0.04, -tw * 1.4, 0))
            pose_bone("LeftUpLeg", rot=(ll, 0, 0))
            pose_bone("RightUpLeg", rot=(rl, 0, 0))
            pose_bone("LeftLeg", rot=(-lk, 0, 0))
            pose_bone("RightLeg", rot=(-rk, 0, 0))
            pose_bone("LeftArm", rot=(-ll * 0.8, 0, 0.06))
            pose_bone("RightArm", rot=(-rl * 0.8, 0, -0.06))
            pose_bone("LeftForeArm", rot=(-0.35, 0, 0))
            pose_bone("RightForeArm", rot=(-0.35, 0, 0))
            key_all(f)

    def anim_run(_):
        steps = [
            (1, 0.85, -0.75, 0.25, 1.0, 0.1, 0.0),
            (5, 0.0, 0.0, 1.0, 0.25, 0.0, 0.08),
            (9, -0.75, 0.85, 1.0, 0.25, -0.1, 0.0),
            (13, 0.0, 0.0, 0.25, 1.0, 0.0, 0.08),
            (17, 0.85, -0.75, 0.25, 1.0, 0.1, 0.0),
        ]
        for f, ll, rl, lk, rk, tw, bob in steps:
            reset_pose()
            pose_bone("Hips", rot=(0.18, tw, 0), loc=(0, bob, 0))
            pose_bone("Chest", rot=(0.12, -tw * 1.5, 0))
            pose_bone("Head", rot=(-0.15, 0, 0))
            pose_bone("LeftUpLeg", rot=(ll, 0, 0))
            pose_bone("RightUpLeg", rot=(rl, 0, 0))
            pose_bone("LeftLeg", rot=(-lk, 0, 0))
            pose_bone("RightLeg", rot=(-rk, 0, 0))
            pose_bone("LeftArm", rot=(-ll * 1.0, 0, 0.08))
            pose_bone("RightArm", rot=(-rl * 1.0, 0, -0.08))
            pose_bone("LeftForeArm", rot=(-1.1, 0, 0))
            pose_bone("RightForeArm", rot=(-1.1, 0, 0))
            key_all(f)

    def anim_jump(_):
        for f, hy, leg, arm in [(1, 0, 0.0, 0.0), (5, -0.14, 0.55, -0.4), (13, 0.35, 0.35, 2.2), (21, -0.10, 0.45, 0.4), (25, 0, 0.0, 0.0)]:
            reset_pose()
            pose_bone("Hips", loc=(0, hy, 0))
            pose_bone("LeftUpLeg", rot=(leg, 0, 0))
            pose_bone("RightUpLeg", rot=(leg, 0, 0))
            pose_bone("LeftLeg", rot=(-leg * 1.5, 0, 0))
            pose_bone("RightLeg", rot=(-leg * 1.5, 0, 0))
            pose_bone("LeftArm", rot=(arm, 0, 0.3))
            pose_bone("RightArm", rot=(arm, 0, -0.3))
            key_all(f)

    def anim_wave(_):
        for f, w in [(1, 0.0), (7, 0.45), (13, -0.35), (19, 0.45), (25, -0.35), (33, 0.0)]:
            reset_pose()
            pose_bone("Head", rot=(0, 0, -0.12))
            pose_bone("RightArm", rot=(0.2, 0, -2.35))
            pose_bone("RightForeArm", rot=(0, 0, -0.45 + w))
            pose_bone("LeftArm", rot=(0, 0, 0.1))
            key_all(f)

    def anim_point(_):
        for f, s in [(1, 0), (8, 1), (20, 1), (25, 0)]:
            reset_pose()
            pose_bone("Chest", rot=(0.06 * s, -0.25 * s, 0))
            pose_bone("RightArm", rot=(1.45 * s, 0, -0.1 * s))
            pose_bone("RightForeArm", rot=(0.1 * s, 0, 0))
            pose_bone("LeftArm", rot=(-0.15 * s, 0, 0.15))
            key_all(f)

    def anim_death(_):
        for f, s in [(1, 0), (10, 0.5), (20, 1.0), (25, 1.0)]:
            reset_pose()
            pose_bone("Hips", rot=(-1.48 * s, 0, 0), loc=(0, -0.78 * s, 0.35 * s))
            pose_bone("Head", rot=(-0.2 * s, 0.3 * s, 0))
            pose_bone("LeftArm", rot=(0.3 * s, 0, 0.8 * s))
            pose_bone("RightArm", rot=(0.4 * s, 0, -0.9 * s))
            key_all(f)

    def anim_hit(_):
        for f, s in [(1, 0), (5, 1), (13, 0.6), (21, 0)]:
            reset_pose()
            pose_bone("Hips", rot=(-0.22 * s, 0, 0), loc=(0, 0, 0.12 * s))
            pose_bone("Chest", rot=(-0.28 * s, 0, 0))
            pose_bone("Head", rot=(-0.25 * s, 0, 0))
            pose_bone("LeftArm", rot=(0.7 * s, 0, 0.8 * s))
            pose_bone("RightArm", rot=(0.7 * s, 0, -0.8 * s))
            key_all(f)

    def anim_sit(_):
        for f in (1, 13):
            reset_pose()
            pose_bone("Hips", loc=(0, -0.42, 0))
            pose_bone("LeftUpLeg", rot=(1.45, 0, 0.08))
            pose_bone("RightUpLeg", rot=(1.45, 0, -0.08))
            pose_bone("LeftLeg", rot=(-1.45, 0, 0))
            pose_bone("RightLeg", rot=(-1.45, 0, 0))
            pose_bone("LeftArm", rot=(0.35, 0, 0.1))
            pose_bone("RightArm", rot=(0.35, 0, -0.1))
            pose_bone("LeftForeArm", rot=(-0.6, 0, 0))
            pose_bone("RightForeArm", rot=(-0.6, 0, 0))
            key_all(f)

    def anim_no(_):
        for f, s in [(1, 0), (7, 1), (13, -1), (19, 1), (25, 0)]:
            reset_pose()
            pose_bone("Head", rot=(0, 0.4 * s, 0))
            pose_bone("LeftArm", rot=(0.3, 0, 0.45))
            pose_bone("RightArm", rot=(0.3, 0, -0.45))
            pose_bone("LeftForeArm", rot=(-1.1, 0, 0))
            pose_bone("RightForeArm", rot=(-1.1, 0, 0))
            key_all(f)

    acts = [
        make_action("Idle", anim_idle),
        make_action("Walk", anim_walk),
        make_action("Run", anim_run),
        make_action("Jump", anim_jump),
        make_action("Wave", anim_wave),
        make_action("Point", anim_point),
        make_action("Death", anim_death),
        make_action("Hit", anim_hit),
        make_action("Sit", anim_sit),
        make_action("No", anim_no),
    ]
    ad = arm_obj.animation_data
    ad.action = None
    for t in list(ad.nla_tracks):
        ad.nla_tracks.remove(t)
    for act in acts:
        tr = ad.nla_tracks.new()
        tr.name = act.name
        tr.strips.new(act.name, int(act.frame_range[0]), act)


VARIANT_SPECS = {
    "FolkPuppet":          {"tunic": (224, 169, 56),  "lower": (31, 110, 88),  "accent": (184, 40, 28),  "female": False},
    "FolkPuppet_Warrior":  {"tunic": (196, 68, 36),   "lower": (46, 84, 112),  "accent": (184, 40, 28),  "female": False},
    "FolkPuppet_Female":   {"tunic": (184, 40, 28),   "lower": (31, 110, 88),  "accent": (214, 48, 48),  "female": True},
    "FolkPuppet_King":     {"tunic": (162, 34, 34),   "lower": (212, 162, 48), "accent": (242, 196, 77), "female": False},
    "FolkPuppet_Sage":     {"tunic": (217, 130, 54),  "lower": (200, 108, 38), "accent": (245, 224, 178),"female": False},
    "FolkPuppet_Scholar":  {"tunic": (240, 232, 214), "lower": (48, 72, 128),  "accent": (242, 196, 77), "female": False},
    "FolkPuppet_Soldier":  {"tunic": (92, 104, 118),  "lower": (64, 52, 44),   "accent": (184, 40, 28),  "female": False},
}

for variant, spec in VARIANT_SPECS.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    palette = {
        "skin": make_mat("Wood_Skin", (217, 158, 115), roughness=0.65),
        "tunic": make_mat("Cloth_Tunic", spec["tunic"], roughness=0.72),
        "lower": make_mat("Cloth_Lower", spec["lower"], roughness=0.72),
        "trim": make_mat("Gold_Trim", (242, 196, 77), roughness=0.45),
        "brass": make_mat("Brass_Pin", (230, 184, 76), roughness=0.35),
        "accent": make_mat("Accent", spec["accent"], roughness=0.60),
        "ink": make_mat("Ink_Brown", (36, 20, 9), roughness=0.80),
        "hair": make_mat("Hair_Brown", (30, 22, 18), roughness=0.80),
        "shoe": make_mat("Leather_Shoe", (140, 74, 28), roughness=0.70),
        "white": make_mat("Cloth_White", (242, 236, 224), roughness=0.75),
    }
    arm_obj = build_armature()
    build_puppet_meshes(arm_obj, palette, is_female=spec["female"])
    add_variant_accessories(variant, arm_obj, palette)
    build_animations(arm_obj)

    dst = os.path.join(out_dir, f"{variant}.glb")
    kw = dict(filepath=dst, export_format="GLB", export_skins=True, export_animations=True, export_yup=True, export_image_format="AUTO")
    try:
        kw["export_animation_mode"] = "NLA_TRACKS"
        bpy.ops.export_scene.gltf(**kw)
    except TypeError:
        kw.pop("export_animation_mode", None)
        bpy.ops.export_scene.gltf(**kw)
    print(f"[folk-puppet] wrote {dst}")
