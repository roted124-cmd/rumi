"""Convert an FBX character to GLB while reporting rig and facial shape keys."""

import bpy
import sys
from pathlib import Path

args = sys.argv[sys.argv.index("--") + 1:]
if len(args) != 3:
    raise SystemExit("Expected: input.fbx output.glb report.txt")

fbx_path = Path(args[0]).resolve()
glb_path = Path(args[1]).resolve()
report_path = Path(args[2]).resolve()
glb_path.parent.mkdir(parents=True, exist_ok=True)
report_path.parent.mkdir(parents=True, exist_ok=True)

if not fbx_path.is_file():
    raise SystemExit(f"FBX not found: {fbx_path}")

# Search beside the FBX and in nearby texture folders so Blender can resolve
# external image files without flattening or renaming the source archive.
search_dirs = [fbx_path.parent]
for p in fbx_path.parent.rglob("*"):
    if p.is_dir() and ("texture" in p.name.lower() or "material" in p.name.lower()):
        search_dirs.append(p)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.fbx(filepath=str(fbx_path))

# Resolve external textures AFTER FBX import (the importer creates bpy.data.images).
resolved_images = []
missing_images = []
for image in bpy.data.images:
    if image.source == "FILE" and image.filepath:
        raw = Path(bpy.path.abspath(image.filepath))
        candidates = [raw, fbx_path.parent / raw.name]
        candidates.extend(d / raw.name for d in search_dirs)
        match = next((candidate for candidate in candidates if candidate.is_file()), None)
        if match:
            image.filepath = str(match)
            resolved_images.append(match.name)
        else:
            missing_images.append(f"{image.name}: {image.filepath}")

# Downscale oversized textures for a mobile-friendly GLB, preserving aspect ratio.
# 1024 px is a practical balance for a character shown in a phone-sized viewport.
MAX_TEXTURE_SIZE = 1024
optimized_images = []
for image in bpy.data.images:
    if image.source != "FILE" or image.type == "RENDER_RESULT":
        continue
    try:
        image.reload()
        width, height = image.size[:]
        if width > MAX_TEXTURE_SIZE or height > MAX_TEXTURE_SIZE:
            scale = min(MAX_TEXTURE_SIZE / width, MAX_TEXTURE_SIZE / height)
            new_width = max(1, round(width * scale))
            new_height = max(1, round(height * scale))
            image.scale(new_width, new_height)
            optimized_images.append(f"{image.name}: {width}x{height} -> {new_width}x{new_height}")
        image.pack()
    except Exception as exc:
        print(f"WARNING: could not optimize/pack {image.name}: {exc}")
try:
    bpy.ops.file.pack_all()
except Exception as exc:
    print(f"WARNING: could not pack all images: {exc}")

meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
armatures = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
shape_keys = []
for obj in meshes:
    if obj.data.shape_keys:
        shape_keys.extend([key.name for key in obj.data.shape_keys.key_blocks if key.name != "Basis"])

actions = list(bpy.data.actions)
report = [
    f"FBX: {fbx_path.name}",
    f"Mesh objects: {len(meshes)}",
    f"Armatures: {len(armatures)}",
    f"Animation actions: {len(actions)}",
    f"Shape keys (excluding Basis, counted across meshes): {len(shape_keys)}",
    f"Unique shape key names: {len(set(shape_keys))}",
    f"Optimized textures: {len(optimized_images)}",
    "Texture optimization details: " + ("; ".join(optimized_images) or "none"),
    "Armature names: " + (", ".join(o.name for o in armatures) or "NONE"),
    "Shape key names: " + (", ".join(shape_keys[:100]) or "NONE"),
    "Action names: " + (", ".join(a.name for a in actions) or "NONE"),
]
report_path.write_text("\n".join(report) + "\n", encoding="utf-8")

if not meshes:
    raise SystemExit("No mesh objects were imported; refusing to export an empty GLB.")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=str(glb_path),
    export_format="GLB",
    export_animations=True,
    export_skins=True,
    export_morph=True,
    export_morph_normal=True,
    export_materials="EXPORT",
    export_image_format="AUTO",
)
if not glb_path.is_file() or glb_path.stat().st_size < 1024:
    raise SystemExit("GLB export failed or produced an unexpectedly small file.")
print("\n".join(report))
print(f"GLB exported: {glb_path} ({glb_path.stat().st_size} bytes)")
