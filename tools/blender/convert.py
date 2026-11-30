"""Convert a character file to a single GLB with every animation clip, headlessly in Blender (CPU only, no GPU, no rendering).

  blender --background --factory-startup --python tools/blender/convert.py -- <in.fbx|obj|blend|glb|gltf> <out.glb> [--anim clip.fbx ...] [--textures dir]

  <in>       the model (FBX is the usual case: Quaternius, Kenney animated packs, Mixamo downloads).
  --anim     extra files that only carry animation (same skeleton as <in>): each one's action is added to the model as a clip named
             after the file (idle.fbx -> "idle"). Kenney "Animated Characters" ship the model and each clip as separate FBX files.
  --textures a folder searched (recursively) for the texture PNGs the FBX refers to (they are embedded into the GLB).
  --skin     a PNG that replaces the base-colour texture of every material (Kenney ships one model plus several skin PNGs).
Clip names lose Blender/FBX prefixes ("CharacterArmature|Idle" -> "Idle"). Run through `node tools/blender.mjs convert ...`.
"""
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(argv) < 2:
    raise SystemExit(__doc__)
src, dst = argv[0], argv[1]
anims = [argv[i + 1] for i, a in enumerate(argv) if a == "--anim"]
tex_dir = argv[argv.index("--textures") + 1] if "--textures" in argv else None
skin = argv[argv.index("--skin") + 1] if "--skin" in argv else None


def clean(name):
    return name.split("|")[-1]


def import_file(path):
    ext = os.path.splitext(path)[1].lower()
    if ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=path)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=path)
    elif ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=path)
    else:
        raise SystemExit("unsupported input: " + ext)


bpy.ops.wm.read_factory_settings(use_empty=True)
if os.path.splitext(src)[1].lower() == ".blend":
    bpy.ops.wm.open_mainfile(filepath=src)
else:
    import_file(src)

arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
model_arm = arms[0] if arms else None

# extra animation-only files: import, steal the action, delete what came with it
for path in anims:
    before = set(bpy.data.objects)
    import_file(path)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.type == "ARMATURE" and o.animation_data and o.animation_data.action and model_arm:
            act = o.animation_data.action
            act.name = os.path.splitext(os.path.basename(path))[0]
            act.use_fake_user = True
            o.animation_data.action = None
    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)

# embed textures the FBX refers to but Blender could not find: search the whole --textures tree for the file name
if tex_dir:
    found = {}
    for root, _dirs, files in os.walk(tex_dir):
        for f in files:
            found.setdefault(f.lower(), os.path.join(root, f))
    for img in bpy.data.images:
        if img.filepath and not os.path.exists(bpy.path.abspath(img.filepath)):
            cand = found.get(os.path.basename(img.filepath.replace("\\", "/")).lower())
            if cand:
                img.filepath = cand
                img.reload()
    # some FBX files name a material after its texture without linking it (Quaternius RPG: material "Cleric_Texture" + Textures/Cleric_Texture.png)
    for mat in bpy.data.materials:
        cand = found.get(mat.name.lower() + ".png")
        if not cand:
            continue
        mat.use_nodes = True
        nt = mat.node_tree
        if any(n.type == "TEX_IMAGE" and n.image for n in nt.nodes):
            continue
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf:
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = bpy.data.images.load(cand)
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

# skin: swap the colour texture of every material
if skin:
    img = bpy.data.images.load(skin)
    for mat in bpy.data.materials:
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE"), None) or nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        if bsdf:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

# FBX materials sometimes arrive with alpha 0 (the model then renders invisible): make every material opaque unless a texture really drives its alpha
for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf and not bsdf.inputs["Alpha"].is_linked:
        bsdf.inputs["Alpha"].default_value = 1.0

# every action becomes an NLA strip on the armature so the exporter writes it as a clip
if model_arm:
    if not model_arm.animation_data:
        model_arm.animation_data_create()
    ad = model_arm.animation_data
    if ad.action:
        ad.action.use_fake_user = True
        ad.action = None
    for t in list(ad.nla_tracks):
        ad.nla_tracks.remove(t)
    seen = set()
    for act in sorted(bpy.data.actions, key=lambda a: a.name):
        name = clean(act.name)
        if name in seen:
            continue
        seen.add(name)
        act.name = name
        tr = ad.nla_tracks.new()
        tr.name = name
        tr.strips.new(name, int(act.frame_range[0]), act)
else:
    seen = set()

kw = dict(filepath=dst, export_format="GLB", export_skins=True, export_animations=True, export_yup=True, export_image_format="AUTO")
for mode in ("NLA_TRACKS", None):
    try:
        if mode:
            kw["export_animation_mode"] = mode
        bpy.ops.export_scene.gltf(**kw)
        break
    except TypeError:  # older Blender without export_animation_mode
        kw.pop("export_animation_mode", None)
        bpy.ops.export_scene.gltf(**kw)
        break
print(f"[convert] wrote {dst}: {len([o for o in bpy.data.objects if o.type == 'MESH'])} meshes, {len(seen)} clips")
