"""Generate rigged, animated CC0 stickman GLB models headlessly in Blender.

Run:
  node tools/blender.mjs run tools/blender/make_stickman.py [out_dir]
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out_dir = argv[0] if argv else os.path.join(os.getcwd(), "library", "characters", "stickman")
os.makedirs(out_dir, exist_ok=True)


def make_mat(name, hex_rgb, roughness=0.55):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        r, g, b = [((c / 255.0) ** 2.2) for c in hex_rgb]
        bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.2
    return mat


def add_cylinder_between(bm, p0, p1, radius, segs=12):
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
        radius1=radius,
        radius2=radius,
        depth=length,
        matrix=mat,
    )


def add_sphere(bm, center, radius, u_segs=14, v_segs=10, scale=(1, 1, 1)):
    mat = Matrix.Translation(Vector(center)) @ Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=u_segs, v_segments=v_segs, radius=radius, matrix=mat)


def add_cone(bm, base_center, radius1, radius2, height, segs=14, rot_euler=(0, 0, 0)):
    from mathutils import Euler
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
    from mathutils import Euler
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
    arm_data = bpy.data.armatures.new("StickmanArmature")
    arm_obj = bpy.data.objects.new("StickmanArmature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    bones_def = [
        ("Hips", None, (0, 0, 0.90), (0, 0, 1.04)),
        ("Spine", "Hips", (0, 0, 1.04), (0, 0, 1.24)),
        ("Chest", "Spine", (0, 0, 1.24), (0, 0, 1.42)),
        ("Neck", "Chest", (0, 0, 1.42), (0, 0, 1.50)),
        ("Head", "Neck", (0, 0, 1.50), (0, 0, 1.98)),
        # Left arm (+X)
        ("LeftArm", "Chest", (0.18, 0, 1.40), (0.26, 0, 1.15)),
        ("LeftForeArm", "LeftArm", (0.26, 0, 1.15), (0.30, -0.04, 0.90)),
        ("LeftHand", "LeftForeArm", (0.30, -0.04, 0.90), (0.31, -0.05, 0.82)),
        # Right arm (-X)
        ("RightArm", "Chest", (-0.18, 0, 1.40), (-0.26, 0, 1.15)),
        ("RightForeArm", "RightArm", (-0.26, 0, 1.15), (-0.30, -0.04, 0.90)),
        ("RightHand", "RightForeArm", (-0.30, -0.04, 0.90), (-0.31, -0.05, 0.82)),
        # Left leg (+X)
        ("LeftUpLeg", "Hips", (0.14, 0, 0.90), (0.15, 0, 0.48)),
        ("LeftLeg", "LeftUpLeg", (0.15, 0, 0.48), (0.16, 0, 0.06)),
        ("LeftFoot", "LeftLeg", (0.16, 0, 0.06), (0.16, -0.14, 0.03)),
        # Right leg (-X)
        ("RightUpLeg", "Hips", (-0.14, 0, 0.90), (-0.15, 0, 0.48)),
        ("RightLeg", "RightUpLeg", (-0.15, 0, 0.48), (-0.16, 0, 0.06)),
        ("RightFoot", "RightLeg", (-0.16, 0, 0.06), (-0.16, -0.14, 0.03)),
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


def build_base_meshes(arm_obj, ink_mat):
    parts = [
        ("Torso_Hips", "Hips", lambda bm: (add_sphere(bm, (0, 0, 0.90), 0.056), add_cylinder_between(bm, (0, 0, 0.90), (0, 0, 1.05), 0.052), add_cylinder_between(bm, (-0.14, 0, 0.90), (0.14, 0, 0.90), 0.042))),
        ("Torso_Spine", "Spine", lambda bm: add_cylinder_between(bm, (0, 0, 1.04), (0, 0, 1.25), 0.052)),
        ("Torso_Chest", "Chest", lambda bm: (add_cylinder_between(bm, (0, 0, 1.24), (0, 0, 1.42), 0.054), add_cylinder_between(bm, (-0.18, 0, 1.40), (0.18, 0, 1.40), 0.044))),
        ("Torso_Neck", "Neck", lambda bm: add_cylinder_between(bm, (0, 0, 1.42), (0, 0, 1.54), 0.042)),
        ("Head_Sphere", "Head", lambda bm: add_sphere(bm, (0, 0, 1.76), 0.255, u_segs=22, v_segs=16)),
        # Left arm
        ("L_UpperArm", "LeftArm", lambda bm: (add_sphere(bm, (0.18, 0, 1.40), 0.044), add_cylinder_between(bm, (0.18, 0, 1.40), (0.26, 0, 1.15), 0.038))),
        ("L_ForeArm", "LeftForeArm", lambda bm: (add_sphere(bm, (0.26, 0, 1.15), 0.040), add_cylinder_between(bm, (0.26, 0, 1.15), (0.30, -0.04, 0.90), 0.036))),
        ("L_Hand", "LeftHand", lambda bm: add_sphere(bm, (0.30, -0.04, 0.89), 0.048)),
        # Right arm
        ("R_UpperArm", "RightArm", lambda bm: (add_sphere(bm, (-0.18, 0, 1.40), 0.044), add_cylinder_between(bm, (-0.18, 0, 1.40), (-0.26, 0, 1.15), 0.038))),
        ("R_ForeArm", "RightForeArm", lambda bm: (add_sphere(bm, (-0.26, 0, 1.15), 0.040), add_cylinder_between(bm, (-0.26, 0, 1.15), (-0.30, -0.04, 0.90), 0.036))),
        ("R_Hand", "RightHand", lambda bm: add_sphere(bm, (-0.30, -0.04, 0.89), 0.048)),
        # Left leg
        ("L_UpLeg", "LeftUpLeg", lambda bm: (add_sphere(bm, (0.14, 0, 0.90), 0.044), add_cylinder_between(bm, (0.14, 0, 0.90), (0.15, 0, 0.48), 0.040))),
        ("L_Leg", "LeftLeg", lambda bm: (add_sphere(bm, (0.15, 0, 0.48), 0.042), add_cylinder_between(bm, (0.15, 0, 0.48), (0.16, 0, 0.06), 0.038))),
        ("L_Foot", "LeftFoot", lambda bm: (add_sphere(bm, (0.16, 0, 0.05), 0.040), add_sphere(bm, (0.16, -0.08, 0.04), 0.044, scale=(0.95, 1.75, 0.72)))),
        # Right leg
        ("R_UpLeg", "RightUpLeg", lambda bm: (add_sphere(bm, (-0.14, 0, 0.90), 0.044), add_cylinder_between(bm, (-0.14, 0, 0.90), (-0.15, 0, 0.48), 0.040))),
        ("R_Leg", "RightLeg", lambda bm: (add_sphere(bm, (-0.15, 0, 0.48), 0.042), add_cylinder_between(bm, (-0.15, 0, 0.48), (-0.16, 0, 0.06), 0.038))),
        ("R_Foot", "RightFoot", lambda bm: (add_sphere(bm, (-0.16, 0, 0.05), 0.040), add_sphere(bm, (-0.16, -0.08, 0.04), 0.044, scale=(0.95, 1.75, 0.72)))),
    ]
    for pname, bname, fn in parts:
        bm = bmesh.new()
        fn(bm)
        create_part_mesh(pname, bm, ink_mat, arm_obj, bname)


def add_variant_accessories(variant, arm_obj, mats):
    if variant == "Stickman_Hero":
        # Red headband + trailing tails
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=False, segments=22, radius1=0.262, radius2=0.262, depth=0.075, matrix=Matrix.Translation((0, 0, 1.84)))
        add_box(bm, (0.16, 0.24, 1.80), (0.04, 0.28, 0.055), (0.35, 0, 0.45))
        add_box(bm, (0.06, 0.26, 1.76), (0.04, 0.24, 0.05), (0.55, 0, 0.2))
        create_part_mesh("Acc_Headband", bm, mats["red"], arm_obj, "Head")
    elif variant == "Stickman_Female":
        # Coral/pink bow on top-right of head
        bm = bmesh.new()
        add_sphere(bm, (-0.16, -0.02, 1.98), 0.055)
        add_cone(bm, (-0.23, -0.02, 2.00), 0.06, 0.01, 0.11, rot_euler=(0, math.pi / 2, 0.2))
        add_cone(bm, (-0.09, -0.02, 2.00), 0.06, 0.01, 0.11, rot_euler=(0, -math.pi / 2, -0.2))
        create_part_mesh("Acc_Bow", bm, mats["coral"], arm_obj, "Head")
    elif variant == "Stickman_King":
        # Golden crown
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.18, radius2=0.22, depth=0.12, matrix=Matrix.Translation((0, 0, 2.04)))
        for i in range(5):
            a = i * 2 * math.pi / 5
            add_cone(bm, (math.cos(a) * 0.19, math.sin(a) * 0.19, 2.13), 0.045, 0.008, 0.10)
        create_part_mesh("Acc_Crown", bm, mats["gold"], arm_obj, "Head")
    elif variant == "Stickman_Wizard":
        # Pointed blue/purple wizard hat
        bm = bmesh.new()
        add_cone(bm, (0, 0, 1.97), 0.36, 0.34, 0.03, segs=22)
        add_cone(bm, (0, 0.02, 2.18), 0.22, 0.01, 0.44, segs=20, rot_euler=(-0.15, 0, 0))
        create_part_mesh("Acc_WizardHat", bm, mats["blue"], arm_obj, "Head")
        bm2 = bmesh.new()
        add_cone(bm2, (0, 0, 2.00), 0.23, 0.21, 0.045, segs=20)
        create_part_mesh("Acc_HatBand", bm2, mats["gold"], arm_obj, "Head")
    elif variant == "Stickman_Suit":
        # Red necktie on chest
        bm = bmesh.new()
        add_box(bm, (0, -0.06, 1.37), (0.06, 0.03, 0.06))
        add_cone(bm, (0, -0.06, 1.21), 0.015, 0.048, 0.26, segs=4, rot_euler=(0, 0, math.pi / 4))
        create_part_mesh("Acc_Tie", bm, mats["red"], arm_obj, "Chest")
    elif variant == "Stickman_Knight":
        # Silver helmet visor + plume
        bm = bmesh.new()
        add_box(bm, (0, -0.22, 1.80), (0.28, 0.10, 0.12))
        add_cone(bm, (0, 0, 1.98), 0.26, 0.20, 0.12, segs=20)
        create_part_mesh("Acc_Helmet", bm, mats["silver"], arm_obj, "Head")
        bm2 = bmesh.new()
        add_box(bm2, (0, 0.03, 2.09), (0.05, 0.28, 0.11))
        create_part_mesh("Acc_Plume", bm2, mats["red"], arm_obj, "Head")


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
        # set smooth bezier interpolation
        for fc in getattr(act, "fcurves", []):
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
        reset_pose()
        return act

    def pose_bone(name, rot=(0, 0, 0), loc=(0, 0, 0)):
        pb = arm_obj.pose.bones[name]
        pb.rotation_euler = rot
        pb.location = loc

    # 1. Idle (loop 1..49, 24fps = 2.0s)
    def anim_idle(_):
        for f, s in [(1, 0), (13, 1), (25, 0), (37, -1), (49, 0)]:
            reset_pose()
            pose_bone("Hips", loc=(0, -0.015 * abs(s), 0))
            pose_bone("Spine", rot=(0.04 * s, 0, 0))
            pose_bone("Head", rot=(-0.03 * s, 0.03 * s, 0))
            pose_bone("LeftArm", rot=(0.05 * s, 0, 0.04))
            pose_bone("RightArm", rot=(-0.05 * s, 0, -0.04))
            pose_bone("LeftForeArm", rot=(-0.12, 0, 0))
            pose_bone("RightForeArm", rot=(-0.12, 0, 0))
            key_all(f)

    # 2. Walk (loop 1..25, 24fps = 1.0s)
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

    # 3. Run (loop 1..17, 24fps = 0.67s)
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

    # 4. Jump (1..25)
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

    # 5. Wave (1..33)
    def anim_wave(_):
        for f, w in [(1, 0.0), (7, 0.45), (13, -0.35), (19, 0.45), (25, -0.35), (33, 0.0)]:
            reset_pose()
            pose_bone("Head", rot=(0, 0, -0.12))
            pose_bone("RightArm", rot=(0.2, 0, -2.35))
            pose_bone("RightForeArm", rot=(0, 0, -0.45 + w))
            pose_bone("LeftArm", rot=(0, 0, 0.1))
            key_all(f)

    # 6. Point (1..25)
    def anim_point(_):
        for f, s in [(1, 0), (8, 1), (20, 1), (25, 0)]:
            reset_pose()
            pose_bone("Chest", rot=(0.06 * s, -0.25 * s, 0))
            pose_bone("RightArm", rot=(1.45 * s, 0, -0.1 * s))
            pose_bone("RightForeArm", rot=(0.1 * s, 0, 0))
            pose_bone("LeftArm", rot=(-0.15 * s, 0, 0.15))
            key_all(f)

    # 7. Death (1..25)
    def anim_death(_):
        for f, s in [(1, 0), (10, 0.5), (20, 1.0), (25, 1.0)]:
            reset_pose()
            pose_bone("Hips", rot=(-1.48 * s, 0, 0), loc=(0, -0.78 * s, 0.35 * s))
            pose_bone("Head", rot=(-0.2 * s, 0.3 * s, 0))
            pose_bone("LeftArm", rot=(0.3 * s, 0, 0.8 * s))
            pose_bone("RightArm", rot=(0.4 * s, 0, -0.9 * s))
            key_all(f)

    # 8. Hit / Shock (1..21)
    def anim_hit(_):
        for f, s in [(1, 0), (5, 1), (13, 0.6), (21, 0)]:
            reset_pose()
            pose_bone("Hips", rot=(-0.22 * s, 0, 0), loc=(0, 0, 0.12 * s))
            pose_bone("Chest", rot=(-0.28 * s, 0, 0))
            pose_bone("Head", rot=(-0.25 * s, 0, 0))
            pose_bone("LeftArm", rot=(0.7 * s, 0, 0.8 * s))
            pose_bone("RightArm", rot=(0.7 * s, 0, -0.8 * s))
            key_all(f)

    # 9. Sit (1..13)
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

    # 10. No / Shrug (1..25)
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


variants = [
    "Stickman",
    "Stickman_Hero",
    "Stickman_Female",
    "Stickman_King",
    "Stickman_Wizard",
    "Stickman_Suit",
    "Stickman_Knight",
]

for variant in variants:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ink_mat = make_mat("Ink", (20, 20, 24), roughness=0.75)
    mats = {
        "red": make_mat("Accent_Red", (225, 29, 72), roughness=0.5),
        "coral": make_mat("Accent_Coral", (244, 63, 94), roughness=0.5),
        "gold": make_mat("Accent_Gold", (250, 204, 21), roughness=0.35),
        "blue": make_mat("Accent_Blue", (37, 99, 235), roughness=0.55),
        "silver": make_mat("Accent_Silver", (180, 190, 205), roughness=0.35),
    }
    arm_obj = build_armature()
    build_base_meshes(arm_obj, ink_mat)
    add_variant_accessories(variant, arm_obj, mats)
    build_animations(arm_obj)

    dst = os.path.join(out_dir, f"{variant}.glb")
    kw = dict(filepath=dst, export_format="GLB", export_skins=True, export_animations=True, export_yup=True, export_image_format="AUTO")
    try:
        kw["export_animation_mode"] = "NLA_TRACKS"
        bpy.ops.export_scene.gltf(**kw)
    except TypeError:
        kw.pop("export_animation_mode", None)
        bpy.ops.export_scene.gltf(**kw)
    print(f"[stickman] wrote {dst}")
