"""Restyle a glTF character headlessly in Blender (CPU only, no GPU, no rendering): make theme variants of a rigged model.

  blender --background --factory-startup --python tools/blender/restyle.py -- <in.glb> <out.glb> --mode lowpoly [--ratio 0.5]
  blender --background --factory-startup --python tools/blender/restyle.py -- <in.glb> <out.glb> --mode chibi [--head 1.5] [--legs 0.65]
  blender --background --factory-startup --python tools/blender/restyle.py -- <in.glb> --info

Modes
  lowpoly  Decimate (collapse) every mesh to --ratio of its triangles; UVs, skin weights and animations are kept. Meant for DENSE models
           (e.g. MakeHuman/MPFB humans, 10k+ triangles). Already-low-poly packs such as KayKit lose their faces and helmets: do not use it on them.
  chibi    Scale the head bone up and the leg bones down, bake that shape into the meshes, make it the new rest pose and re-bind
           (skin weights and animations are kept).
  --info   Print meshes, bones, animations and triangle counts.
Run from tools/blender.mjs (finds Blender, cross-platform) or call blender yourself. Output goes to library/characters/<pack>/ and is then listed in
template/characters/families.json so a theme can use it. Only restyle models whose licence allows modification (CC0 packs do).
"""
import sys
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not argv:
    raise SystemExit(__doc__)
src = argv[0]
dst = argv[1] if len(argv) > 1 and not argv[1].startswith("--") else None


def opt(name, default):
    return type(default)(argv[argv.index("--" + name) + 1]) if ("--" + name) in argv else default


mode = opt("mode", "")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
meshes = [o for o in bpy.data.objects if o.type == "MESH"]


def tris(o):
    me = o.data
    me.calc_loop_triangles()
    return len(me.loop_triangles)


def report(tag):
    print(f"[restyle] {tag}: {len(meshes)} meshes, {sum(tris(m) for m in meshes)} triangles, {sum(len(a.data.bones) for a in arms)} bones, {len(bpy.data.actions)} actions")


report("input")
if "--info" in argv:
    for m in meshes:
        print("  mesh", m.name, tris(m), "tris")
    for a in arms:
        print("  bones:", ", ".join(b.name for b in a.data.bones))
    print("  actions:", ", ".join(a.name for a in bpy.data.actions))
    raise SystemExit(0)

if mode == "lowpoly":
    ratio = opt("ratio", 0.5)  # below ~0.3 the faces and helmets of small meshes fall apart: check the result in a preview
    for m in meshes:
        if tris(m) < 40:
            continue
        bpy.context.view_layer.objects.active = m
        mod = m.modifiers.new("restyle_decimate", "DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        # a modifier can only be applied from the top of the stack (the armature modifier would deform it first)
        bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)
        bpy.ops.object.modifier_apply(modifier=mod.name)
elif mode == "chibi":
    head_s, legs_s = opt("head", 1.5), opt("legs", 0.65)
    arm = arms[0]
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    for pb in arm.pose.bones:
        n = pb.name.lower()
        if n == "head":
            pb.scale = (head_s, head_s, head_s)
        elif any(k in n for k in ("upperleg", "lowerleg", "thigh", "shin", "calf")) and "ik" not in n:
            pb.scale = (1.0, legs_s, 1.0)
    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")
    # 1) bake the deformed (scaled-bone) shape into every skinned mesh and drop its armature modifier
    for m in meshes:
        bpy.context.view_layer.objects.active = m
        for mod in [x for x in m.modifiers if x.type == "ARMATURE"]:
            bpy.ops.object.modifier_apply(modifier=mod.name)
    # 2) make the posed skeleton the new rest pose, 3) re-bind the meshes (vertex groups are untouched)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.pose.select_all(action="SELECT")
    bpy.ops.pose.armature_apply(selected=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    for m in meshes:
        mod = m.modifiers.new("Armature", "ARMATURE")
        mod.object = arm
else:
    raise SystemExit("choose --mode lowpoly | chibi (or --info)")

report("output")
if not dst:
    raise SystemExit("missing output path")
bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_skins=True, export_animations=True, export_yup=True, export_apply=False)
print("[restyle] wrote", dst)
