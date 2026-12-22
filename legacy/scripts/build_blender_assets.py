"""
Blender 5.3.0 Procedural 3D Asset Builder for Pratyush Nandan's Portfolio.
Builds and exports:
  1. public/models/neural_astrolabe.glb  — Multi-ring precision hero astrolabe with named animated parts
  2. public/models/vault_artifacts.glb   — 6 domain-specific 3D sculptures for the interactive project stage
  3. public/evidence/astrolabe_og.png    — High-res EEVEE Next studio poster for OpenGraph & fallback
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_MODELS = os.path.join(REPO_ROOT, "public", "models")
OUT_EVIDENCE = os.path.join(REPO_ROOT, "public", "evidence")
os.makedirs(OUT_MODELS, exist_ok=True)
os.makedirs(OUT_EVIDENCE, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_homefile(use_empty=True)
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh, do_unlink=True)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat, do_unlink=True)


def make_pbr_mat(name, base_color, metallic=0.85, roughness=0.22, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def create_materials():
    return {
        "titanium": make_pbr_mat("TitaniumDark", (0.09, 0.11, 0.15), metallic=0.92, roughness=0.26),
        "graphite": make_pbr_mat("GraphiteMachined", (0.04, 0.05, 0.08), metallic=0.80, roughness=0.36),
        "gold": make_pbr_mat("ChampagneGold", (0.94, 0.68, 0.24), metallic=0.96, roughness=0.18),
        "silver": make_pbr_mat("BrushedSilver", (0.76, 0.80, 0.86), metallic=0.94, roughness=0.20),
        "cyan_glow": make_pbr_mat(
            "CyanTelemetry", (0.15, 0.88, 1.0), metallic=0.2, roughness=0.12,
            emission=(0.22, 0.91, 1.0), emission_strength=4.5
        ),
        "gold_glow": make_pbr_mat(
            "AmberTelemetry", (1.0, 0.68, 0.18), metallic=0.2, roughness=0.12,
            emission=(1.0, 0.65, 0.14), emission_strength=4.0
        ),
        "mint_glow": make_pbr_mat(
            "MintTelemetry", (0.18, 0.96, 0.66), metallic=0.2, roughness=0.12,
            emission=(0.20, 0.96, 0.66), emission_strength=4.0
        ),
        "coral_glow": make_pbr_mat(
            "CoralTelemetry", (1.0, 0.36, 0.45), metallic=0.2, roughness=0.14,
            emission=(1.0, 0.36, 0.45), emission_strength=3.8
        ),
        "solar_blue": make_pbr_mat("SolarArrayBlue", (0.05, 0.14, 0.32), metallic=0.75, roughness=0.15),
    }


def add_mesh_from_bmesh(name, bm, mat, parent=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_beveled_ring_bmesh(bm, radius, width, thickness, segments=96, bevel_w=0.012):
    """Build a precision machined rectangular-cross-section ring with beveled edges."""
    r_in = radius - width * 0.5
    r_out = radius + width * 0.5
    hz = thickness * 0.5
    b = min(bevel_w, width * 0.25, thickness * 0.25)

    # 8-point chamfered rectangle profile in (r, z)
    profile = [
        (r_in + b, -hz),
        (r_out - b, -hz),
        (r_out, -hz + b),
        (r_out, hz - b),
        (r_out - b, hz),
        (r_in + b, hz),
        (r_in, hz - b),
        (r_in, -hz + b),
    ]
    n_p = len(profile)
    rings = []
    for i in range(segments):
        ang = (2.0 * math.pi * i) / segments
        ca, sa = math.cos(ang), math.sin(ang)
        ring_verts = []
        for r, z in profile:
            ring_verts.append(bm.verts.new((r * ca, r * sa, z)))
        rings.append(ring_verts)

    for i in range(segments):
        r0 = rings[i]
        r1 = rings[(i + 1) % segments]
        for j in range(n_p):
            jn = (j + 1) % n_p
            bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))


def add_box_to_bmesh(bm, center, size, rot_z=0.0, rot_x=0.0, rot_y=0.0):
    mat_rot = Euler((rot_x, rot_y, rot_z), 'XYZ').to_matrix().to_4x4()
    mat_scale = Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    mat_trans = Matrix.Translation(Vector(center))
    xform = mat_trans @ mat_rot @ mat_scale
    bmesh.ops.create_cube(bm, size=1.0, matrix=xform)


def add_cylinder_to_bmesh(bm, radius, depth, segments=24, center=(0, 0, 0), rot=(0, 0, 0)):
    mat_rot = Euler(rot, 'XYZ').to_matrix().to_4x4()
    mat_trans = Matrix.Translation(Vector(center))
    xform = mat_trans @ mat_rot
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segments,
        radius1=radius, radius2=radius, depth=depth, matrix=xform
    )


def add_tube_between(bm, p0, p1, radius=0.02, segments=10):
    v0 = Vector(p0)
    v1 = Vector(p1)
    diff = v1 - v0
    length = diff.length
    if length < 1e-5:
        return
    mid = (v0 + v1) * 0.5
    quat = Vector((0, 0, 1)).rotation_difference(diff.normalized())
    xform = Matrix.Translation(mid) @ quat.to_matrix().to_4x4()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segments,
        radius1=radius, radius2=radius, depth=length, matrix=xform
    )


def build_neural_astrolabe():
    clear_scene()
    mats = create_materials()

    root = bpy.data.objects.new("AstrolabeRoot", None)
    bpy.context.collection.objects.link(root)

    # 1. Outer Meridian Ring (Dark Titanium + 72 degree notches + 4 clamps)
    outer_parent = bpy.data.objects.new("OuterRing", None)
    bpy.context.collection.objects.link(outer_parent)
    outer_parent.parent = root

    bm = bmesh.new()
    add_beveled_ring_bmesh(bm, radius=2.35, width=0.16, thickness=0.085, segments=120, bevel_w=0.015)
    # 72 precision ticks around inner edge
    for i in range(72):
        ang = (2.0 * math.pi * i) / 72
        major = (i % 6 == 0)
        tick_len = 0.11 if major else 0.055
        tick_w = 0.022 if major else 0.012
        r_mid = 2.35 - 0.08 - tick_len * 0.45
        add_box_to_bmesh(
            bm,
            center=(r_mid * math.cos(ang), r_mid * math.sin(ang), 0.0),
            size=(tick_len, tick_w, 0.055 if major else 0.032),
            rot_z=ang,
        )
    # 4 cardinal instrument clamp brackets
    for k in range(4):
        ang = k * (math.pi * 0.5)
        r_clamp = 2.43
        add_box_to_bmesh(
            bm,
            center=(r_clamp * math.cos(ang), r_clamp * math.sin(ang), 0.0),
            size=(0.14, 0.24, 0.14),
            rot_z=ang,
        )
    add_mesh_from_bmesh("OuterRing_Titanium", bm, mats["titanium"], parent=outer_parent, smooth=True)

    # Subtle glowing trim accents on the 4 cardinal clamps
    bm_glow = bmesh.new()
    for k in range(4):
        ang = k * (math.pi * 0.5)
        r_glow = 2.505
        add_box_to_bmesh(
            bm_glow,
            center=(r_glow * math.cos(ang), r_glow * math.sin(ang), 0.0),
            size=(0.03, 0.14, 0.04),
            rot_z=ang,
        )
    add_mesh_from_bmesh("OuterRing_Accents", bm_glow, mats["cyan_glow"], parent=outer_parent, smooth=False)

    # 2. Golden Ecliptic Gimbal Ring (Tilted, brushed gold + 24 rivets + glowing channel)
    gold_parent = bpy.data.objects.new("GoldGimbal", None)
    bpy.context.collection.objects.link(gold_parent)
    gold_parent.parent = root

    bm_g = bmesh.new()
    add_beveled_ring_bmesh(bm_g, radius=1.86, width=0.115, thickness=0.075, segments=108, bevel_w=0.014)
    for i in range(24):
        ang = (2.0 * math.pi * i) / 24
        for side in (-1, 1):
            add_cylinder_to_bmesh(
                bm_g, radius=0.016, depth=0.022, segments=12,
                center=(1.86 * math.cos(ang), 1.86 * math.sin(ang), side * 0.042),
            )
    # Two gimbal axle pins connecting towards outer ring
    for side in (-1, 1):
        add_cylinder_to_bmesh(
            bm_g, radius=0.035, depth=0.40, segments=16,
            center=(side * 2.08, 0.0, 0.0), rot=(0, math.pi * 0.5, 0)
        )
    add_mesh_from_bmesh("GoldGimbal_Body", bm_g, mats["gold"], parent=gold_parent, smooth=True)

    bm_gg = bmesh.new()
    add_beveled_ring_bmesh(bm_gg, radius=1.86, width=0.022, thickness=0.082, segments=96, bevel_w=0.004)
    add_mesh_from_bmesh("GoldGimbal_LightChannel", bm_gg, mats["gold_glow"], parent=gold_parent, smooth=True)

    # 3. Inner Orbital Sensor Ring (Counter-rotating silver ring + 3 satellite pods)
    sensor_parent = bpy.data.objects.new("SensorRing", None)
    bpy.context.collection.objects.link(sensor_parent)
    sensor_parent.parent = root

    bm_s = bmesh.new()
    add_beveled_ring_bmesh(bm_s, radius=1.38, width=0.075, thickness=0.055, segments=96, bevel_w=0.010)
    # 3 precision sensor pods at 120 deg intervals
    bm_pod_glow = bmesh.new()
    for i in range(3):
        ang = (2.0 * math.pi * i) / 3.0 + 0.35
        cx, cy = 1.38 * math.cos(ang), 1.38 * math.sin(ang)
        add_box_to_bmesh(bm_s, center=(cx, cy, 0.0), size=(0.18, 0.24, 0.14), rot_z=ang)
        # Dual mini fins on each pod
        for fz in (-0.11, 0.11):
            add_box_to_bmesh(bm_s, center=(cx, cy, fz), size=(0.06, 0.36, 0.018), rot_z=ang)
        # Glowing optical lens facing inward
        lx, ly = 1.27 * math.cos(ang), 1.27 * math.sin(ang)
        add_cylinder_to_bmesh(
            bm_pod_glow, radius=0.036, depth=0.04, segments=16,
            center=(lx, ly, 0.0), rot=(0, math.pi * 0.5, ang)
        )
    add_mesh_from_bmesh("SensorRing_Metal", bm_s, mats["silver"], parent=sensor_parent, smooth=False)
    add_mesh_from_bmesh("SensorRing_Optics", bm_pod_glow, mats["cyan_glow"], parent=sensor_parent, smooth=True)

    # 4. Central Geodesic Lattice Cage (Icosahedron wireframe struts + corner vertices)
    lattice_parent = bpy.data.objects.new("CoreLattice", None)
    bpy.context.collection.objects.link(lattice_parent)
    lattice_parent.parent = root

    bm_ico = bmesh.new()
    bmesh.ops.create_icosphere(bm_ico, subdivisions=1, radius=0.82)
    edges = [(e.verts[0].co.copy(), e.verts[1].co.copy()) for e in bm_ico.edges]
    verts = [v.co.copy() for v in bm_ico.verts]
    bm_ico.free()

    bm_lat = bmesh.new()
    for p0, p1 in edges:
        add_tube_between(bm_lat, p0, p1, radius=0.016, segments=8)
    for v in verts:
        bmesh.ops.create_icosphere(bm_lat, subdivisions=2, radius=0.036, matrix=Matrix.Translation(v))
    add_mesh_from_bmesh("CoreLattice_Struts", bm_lat, mats["titanium"], parent=lattice_parent, smooth=True)

    # Glowing synaptic nodes at vertices
    bm_nodes = bmesh.new()
    for idx, v in enumerate(verts):
        if idx % 2 == 0:
            bmesh.ops.create_icosphere(bm_nodes, subdivisions=2, radius=0.042, matrix=Matrix.Translation(v * 1.03))
    add_mesh_from_bmesh("CoreLattice_Nodes", bm_nodes, mats["gold_glow"], parent=lattice_parent, smooth=True)

    # 5. Inner Faceted Crystal Core (Luminous cyan-gold wireframe jewel)
    core_parent = bpy.data.objects.new("CoreCrystal", None)
    bpy.context.collection.objects.link(core_parent)
    core_parent.parent = root

    bm_c = bmesh.new()
    bmesh.ops.create_icosphere(bm_c, subdivisions=1, radius=0.45)
    c_edges = [(e.verts[0].co.copy(), e.verts[1].co.copy()) for e in bm_c.edges]
    bm_c.free()
    bm_c_wire = bmesh.new()
    for p0, p1 in c_edges:
        add_tube_between(bm_c_wire, p0, p1, radius=0.022, segments=8)
    add_mesh_from_bmesh("CoreCrystal_Shell", bm_c_wire, mats["gold"], parent=core_parent, smooth=True)

    bm_ci = bmesh.new()
    bmesh.ops.create_icosphere(bm_ci, subdivisions=2, radius=0.35)
    add_mesh_from_bmesh("CoreCrystal_Energy", bm_ci, mats["cyan_glow"], parent=core_parent, smooth=True)

    # Set aesthetically pleasing resting tilts for poster render & initial pose
    gold_parent.rotation_euler = (math.radians(32), math.radians(18), 0)
    sensor_parent.rotation_euler = (math.radians(-48), math.radians(26), 0)

    # Export GLB
    glb_path = os.path.join(OUT_MODELS, "neural_astrolabe.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        export_materials='EXPORT',
        export_yup=True,
    )
    print(f"Exported {glb_path} ({os.path.getsize(glb_path)/1024:.1f} KB)")

    # Render crisp EEVEE Next Studio Poster for OpenGraph & non-WebGL fallback
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 630
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.eevee.shadow_pool_size = '1024'
    scene.eevee.shadow_resolution_scale = 0.5

    # World dark obsidian studio background
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.012, 0.016, 0.026, 1.0)
    bg.inputs["Strength"].default_value = 0.8

    # 3-point dramatic studio lighting
    def add_light(name, ltype, loc, rot, energy, color, size=2.0):
        ldata = bpy.data.lights.new(name=name, type=ltype)
        ldata.energy = energy
        ldata.color = color
        if ltype == 'AREA':
            ldata.size = size
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = loc
        lobj.rotation_euler = rot
        bpy.context.collection.objects.link(lobj)
        return lobj

    add_light("KeyGold", 'AREA', (4.5, -4.5, 4.0), (math.radians(55), 0, math.radians(45)), 420, (1.0, 0.82, 0.56), 3.0)
    add_light("RimCyan", 'AREA', (-5.0, 3.2, 2.5), (math.radians(70), 0, math.radians(-125)), 520, (0.28, 0.86, 1.0), 2.8)
    add_light("FillMint", 'AREA', (0.0, -5.5, -2.5), (math.radians(115), 0, 0), 180, (0.25, 0.95, 0.72), 4.0)

    cam_data = bpy.data.cameras.new("PosterCam")
    cam_data.lens = 52
    cam_obj = bpy.data.objects.new("PosterCam", cam_data)
    cam_obj.location = (0.0, -8.5, 2.05)
    direction = Vector((0, 0, 0)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    poster_path = os.path.join(OUT_EVIDENCE, "astrolabe_og.png")
    scene.render.filepath = poster_path
    bpy.ops.render.render(write_still=True)
    print(f"Rendered studio poster: {poster_path}")


def build_vault_artifacts():
    """Build 6 individual domain-specific precision 3D sculptures in one compact GLB."""
    clear_scene()
    mats = create_materials()

    # 1. ClauseSentinel — Hexagonal Legal Verification Prism & Shield Rings
    p1 = bpy.data.objects.new("Artifact_LegalShield", None)
    bpy.context.collection.objects.link(p1)
    bm = bmesh.new()
    add_beveled_ring_bmesh(bm, radius=1.28, width=0.12, thickness=0.10, segments=6, bevel_w=0.02)
    add_beveled_ring_bmesh(bm, radius=0.92, width=0.09, thickness=0.16, segments=6, bevel_w=0.015)
    for k in range(6):
        ang = k * (math.pi / 3.0)
        add_box_to_bmesh(bm, center=(1.1 * math.cos(ang), 1.1 * math.sin(ang), 0), size=(0.24, 0.06, 0.14), rot_z=ang)
    add_mesh_from_bmesh("LegalShield_Frame", bm, mats["titanium"], parent=p1, smooth=False)

    bm_g = bmesh.new()
    add_beveled_ring_bmesh(bm_g, radius=0.60, width=0.07, thickness=0.22, segments=6, bevel_w=0.01)
    add_mesh_from_bmesh("LegalShield_GoldCore", bm_g, mats["gold"], parent=p1, smooth=False)

    bm_e = bmesh.new()
    bmesh.ops.create_cone(bm_e, cap_ends=True, segments=6, radius1=0.35, radius2=0.0, depth=0.45, matrix=Matrix.Translation((0, 0, 0.225)))
    bmesh.ops.create_cone(bm_e, cap_ends=True, segments=6, radius1=0.0, radius2=0.35, depth=0.45, matrix=Matrix.Translation((0, 0, -0.225)))
    add_mesh_from_bmesh("LegalShield_Beacon", bm_e, mats["mint_glow"], parent=p1, smooth=False)

    # 2. DriftShield — Conformal 3-Way Decision Torus Manifold
    p2 = bpy.data.objects.new("Artifact_DriftManifold", None)
    bpy.context.collection.objects.link(p2)
    bm2 = bmesh.new()
    # Twisted trefoil-like ribbon tube
    steps = 120
    pts = []
    for i in range(steps):
        t = (2.0 * math.pi * i) / steps
        x = (math.sin(t) + 2.0 * math.sin(2.0 * t)) * 0.42
        y = (math.cos(t) - 2.0 * math.cos(2.0 * t)) * 0.42
        z = (-math.sin(3.0 * t)) * 0.42
        pts.append(Vector((x, y, z)))
    for i in range(steps):
        add_tube_between(bm2, pts[i], pts[(i + 1) % steps], radius=0.085, segments=10)
    add_mesh_from_bmesh("DriftManifold_Knot", bm2, mats["silver"], parent=p2, smooth=True)

    bm2_g = bmesh.new()
    add_beveled_ring_bmesh(bm2_g, radius=1.35, width=0.055, thickness=0.055, segments=72, bevel_w=0.008)
    add_mesh_from_bmesh("DriftManifold_Ring", bm2_g, mats["gold"], parent=p2, smooth=True)

    bm2_n = bmesh.new()
    for i in range(3):
        ang = i * (2.0 * math.pi / 3.0)
        bmesh.ops.create_icosphere(bm2_n, subdivisions=2, radius=0.11, matrix=Matrix.Translation((1.35 * math.cos(ang), 1.35 * math.sin(ang), 0)))
    add_mesh_from_bmesh("DriftManifold_Nodes", bm2_n, mats["cyan_glow"], parent=p2, smooth=True)

    # 3. IISc / KSRSAC Geospatial AI — Earth-Observation SAR Satellite
    p3 = bpy.data.objects.new("Artifact_OrbitalSat", None)
    bpy.context.collection.objects.link(p3)
    bm3 = bmesh.new()
    # Hexagonal satellite bus
    add_cylinder_to_bmesh(bm3, radius=0.42, depth=0.82, segments=6)
    # Boom arm + radar dish rim
    add_cylinder_to_bmesh(bm3, radius=0.04, depth=0.55, segments=12, center=(0, 0, -0.62))
    # Parabolic SAR dish approximated by shallow bevel ring + cone dish
    bmesh.ops.create_cone(
        bm3, cap_ends=True, segments=24, radius1=0.62, radius2=0.10, depth=0.22,
        matrix=Matrix.Translation((0, 0, -0.82))
    )
    # Solar wing trusses
    add_box_to_bmesh(bm3, center=(0, 0, 0), size=(3.1, 0.06, 0.06))
    add_mesh_from_bmesh("OrbitalSat_Bus", bm3, mats["gold"], parent=p3, smooth=False)

    bm3_sol = bmesh.new()
    for sx in (-1.05, 1.05):
        for panel_i in (-0.32, 0.32):
            add_box_to_bmesh(bm3_sol, center=(sx + (0.28 if sx > 0 else -0.28) * 0.0, panel_i * 0.0, 0.0), size=(0.95, 0.62, 0.03))
    # Clean segmented solar panels on left & right wings
    bm3_sol.clear()
    for side in (-1, 1):
        for seg in range(3):
            cx = side * (0.68 + seg * 0.34)
            add_box_to_bmesh(bm3_sol, center=(cx, 0.0, 0.0), size=(0.30, 0.68, 0.025))
    add_mesh_from_bmesh("OrbitalSat_Panels", bm3_sol, mats["solar_blue"], parent=p3, smooth=False)

    bm3_e = bmesh.new()
    add_cylinder_to_bmesh(bm3_e, radius=0.14, depth=0.14, segments=16, center=(0, 0, -0.96))
    add_mesh_from_bmesh("OrbitalSat_RadarFeed", bm3_e, mats["cyan_glow"], parent=p3, smooth=True)

    # 4. NeuroFly — Drosophila Connectome Double-Helix Spiking Bridge
    p4 = bpy.data.objects.new("Artifact_Connectome", None)
    bpy.context.collection.objects.link(p4)
    bm4 = bmesh.new()
    bm4_glow = bmesh.new()
    h_steps = 36
    strand_a, strand_b = [], []
    for i in range(h_steps):
        t = (i / (h_steps - 1)) * 2.0 * math.pi * 1.5
        y = (i / (h_steps - 1) - 0.5) * 2.4
        r = 0.56
        pa = Vector((r * math.cos(t), y, r * math.sin(t)))
        pb = Vector((r * math.cos(t + math.pi), y, r * math.sin(t + math.pi)))
        strand_a.append(pa)
        strand_b.append(pb)
        if i % 3 == 0:
            add_tube_between(bm4, pa, pb, radius=0.02, segments=8)
            bmesh.ops.create_icosphere(bm4_glow, subdivisions=2, radius=0.065, matrix=Matrix.Translation(pa))
            bmesh.ops.create_icosphere(bm4_glow, subdivisions=2, radius=0.065, matrix=Matrix.Translation(pb))
    for i in range(h_steps - 1):
        add_tube_between(bm4, strand_a[i], strand_a[i + 1], radius=0.036, segments=8)
        add_tube_between(bm4, strand_b[i], strand_b[i + 1], radius=0.036, segments=8)
    add_mesh_from_bmesh("Connectome_Axons", bm4, mats["titanium"], parent=p4, smooth=True)
    add_mesh_from_bmesh("Connectome_Synapses", bm4_glow, mats["coral_glow"], parent=p4, smooth=True)

    # 5. RAGForge — Knowledge-Graph Crystal Cluster
    p5 = bpy.data.objects.new("Artifact_GraphCrystal", None)
    bpy.context.collection.objects.link(p5)
    bm5_ico = bmesh.new()
    bmesh.ops.create_icosphere(bm5_ico, subdivisions=1, radius=1.08)
    g_edges = [(e.verts[0].co.copy(), e.verts[1].co.copy()) for e in bm5_ico.edges]
    g_verts = [v.co.copy() for v in bm5_ico.verts]
    bm5_ico.free()

    bm5 = bmesh.new()
    for a, b in g_edges:
        add_tube_between(bm5, a, b, radius=0.024, segments=8)
    # Internal cross-links to center hub
    for v in g_verts[::2]:
        add_tube_between(bm5, Vector((0, 0, 0)), v, radius=0.018, segments=8)
    add_mesh_from_bmesh("GraphCrystal_Edges", bm5, mats["silver"], parent=p5, smooth=True)

    bm5_n = bmesh.new()
    bmesh.ops.create_icosphere(bm5_n, subdivisions=2, radius=0.26)
    for v in g_verts:
        bmesh.ops.create_icosphere(bm5_n, subdivisions=2, radius=0.10, matrix=Matrix.Translation(v))
    add_mesh_from_bmesh("GraphCrystal_Nodes", bm5_n, mats["gold_glow"], parent=p5, smooth=True)

    # 6. Education Should Be Free — Mathematical Armillary Observatory
    p6 = bpy.data.objects.new("Artifact_Observatory", None)
    bpy.context.collection.objects.link(p6)
    bm6 = bmesh.new()
    add_beveled_ring_bmesh(bm6, radius=1.22, width=0.075, thickness=0.055, segments=84, bevel_w=0.01)
    # Perpendicular meridian rings
    bm6_b = bmesh.new()
    add_beveled_ring_bmesh(bm6_b, radius=1.02, width=0.065, thickness=0.05, segments=72, bevel_w=0.01)
    bmesh.ops.rotate(bm6_b, verts=bm6_b.verts, matrix=Euler((math.pi * 0.5, 0.35, 0)).to_matrix())
    bm6_c = bmesh.new()
    add_beveled_ring_bmesh(bm6_c, radius=0.82, width=0.055, thickness=0.045, segments=64, bevel_w=0.008)
    bmesh.ops.rotate(bm6_c, verts=bm6_c.verts, matrix=Euler((0.45, math.pi * 0.5, 0.3)).to_matrix())

    add_mesh_from_bmesh("Observatory_RingOuter", bm6, mats["gold"], parent=p6, smooth=True)
    add_mesh_from_bmesh("Observatory_RingMid", bm6_b, mats["titanium"], parent=p6, smooth=True)
    add_mesh_from_bmesh("Observatory_RingInner", bm6_c, mats["silver"], parent=p6, smooth=True)

    bm6_sun = bmesh.new()
    bmesh.ops.create_icosphere(bm6_sun, subdivisions=3, radius=0.30)
    add_mesh_from_bmesh("Observatory_Core", bm6_sun, mats["cyan_glow"], parent=p6, smooth=True)

    glb_path = os.path.join(OUT_MODELS, "vault_artifacts.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        export_materials='EXPORT',
        export_yup=True,
    )
    print(f"Exported {glb_path} ({os.path.getsize(glb_path)/1024:.1f} KB)")


if __name__ == "__main__":
    build_neural_astrolabe()
    build_vault_artifacts()
    print("ALL BLENDER ASSETS BUILT SUCCESSFULLY.")
