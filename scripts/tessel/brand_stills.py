"""
Tessel's brand stills, from the same tiles, glazes and light as the film (brand_film.py).

  Blender -b -P scripts/tessel/brand_stills.py -- <icon|icon_night|glazes|month|edge> <out.png> [width] [samples]

and the landing page's: the month in a glass case (safety section), and the mark turning over once
(closing band), as frames into a folder. `_night` for dark mode, `_tall` for phones.
  ... -- <glass|glass_night|glass_tall|glass_tall_night> <out.png> [width] [samples]
  ... -- <band|band_night|band_tall|band_tall_night> <out_dir> [width] [samples] [from] [to]
"""
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import brand_film as F
from brand_film import srgb, glaze, tile_mesh, tile_verts, insets, profile, edge_distance, squarify, H
from mathutils import Vector, Quaternion

name, out = F.argv[0], F.argv[1]
width = int(F.argv[2]) if len(F.argv) > 2 else 1280
samples = int(F.argv[3]) if len(F.argv) > 3 else 64

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; coll = sc.collection
F.NC = 33            # smoother corners than the film needs: these are seen close
PORCELAIN = srgb("#EDEFF3")

def add(ob): coll.objects.link(ob); return ob
def tile(nm, cx, cy, w, h, r, mat, z=0.0, th=H, crown=0.016):
    rect = (-w / 2, -h / 2, w / 2, h / 2); half = min(w, h) / 2
    ht = lambda x, y, d: th / 2 - profile(d, x / (w / 2), y / (h / 2), crown)
    me = tile_mesh(nm, tile_verts(rect, (r,) * 4, insets(half), ht)); me.materials.append(mat)
    ob = add(bpy.data.objects.new(nm, me)); ob.location = (cx, cy, z + th / 2); ob.rotation_mode = "QUATERNION"; return ob
def light(nm, kind, loc, target, energy, color, **kw):
    ld = bpy.data.lights.new(nm, kind); ld.energy = energy; ld.color = color
    lo = add(bpy.data.objects.new(nm, ld)); lo.location = loc; lo.rotation_mode = "QUATERNION"
    lo.rotation_quaternion = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y")
    for k, v in kw.items(): setattr(ld, k, v)
    return lo
def ground(color=None):
    me = bpy.data.meshes.new("ground"); me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
    m = F.plaster(); me.materials.append(m)
    if color: m.node_tree.nodes["GROUND"].inputs[6].default_value = color
    return add(bpy.data.objects.new("ground", me))
def sky(strength, diffuse="#C9D6EA", glossy="#39415A"):
    w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes["Background"]
    lp = nt.nodes.new("ShaderNodeLightPath"); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"
    mx.inputs[6].default_value = srgb(diffuse); mx.inputs[7].default_value = srgb(glossy)
    nt.links.new(lp.outputs["Is Glossy Ray"], mx.inputs[0]); nt.links.new(mx.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = strength
def daylight(az=132, el=36, soft=220, target=(0, 0, 0), energy=4.0):
    a, e = math.radians(az), math.radians(el); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
    s = light("sun", "SUN", d * 10, (0, 0, 0), energy, (1.0, 0.95, 0.88)); s.data.angle = math.radians(1.3)
    t = Vector(target); light("soft", "AREA", t + Vector((-5, 9, 5.4)), t + Vector((1, 0, 0)), soft, (0.93, 0.96, 1.0), shape="RECTANGLE", size=11, size_y=2.2)
    sky(0.5); return d
def window(d, bars, at=(0, 0)):
    """bars: (x0, y0, x1, y1) as their shadows fall on the ground"""
    vs = [v for x0, y0, x1, y1 in bars for v in ((x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0))]
    me = bpy.data.meshes.new("window"); me.from_pydata(vs, [], [tuple(range(k * 4, k * 4 + 4)) for k in range(len(bars))])
    o = add(bpy.data.objects.new("window", me)); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Quaternion((1, 0, 0), math.pi / 2)
    el = math.asin(d.z); az = math.atan2(d.y, d.x); o.scale = (1, math.tan(el) / math.sin(az), 1); o.location = Vector((at[0], at[1], 0)) + d * 14
    for k in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission"): setattr(o, k, False)
def camera(target, dist, az, el, lens, fstop, focus=None):
    cd = bpy.data.cameras.new("cam"); c = add(bpy.data.objects.new("cam", cd)); sc.camera = c; a, e = math.radians(az), math.radians(el)
    t = Vector(target); c.location = t + Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * dist
    c.rotation_mode = "QUATERNION"; c.rotation_quaternion = (t - c.location).to_track_quat("-Z", "Y"); cd.lens = lens
    cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.focus_distance = (Vector(focus) - c.location).length if focus else dist

NAVY, BLUE = srgb("#0A0B38"), srgb("#1437EE")
aspect = 9 / 16

def mark(scale, z, ink, blue, th):
    for nm, x, y, w, h, b, _ in F.MARK:
        k = 0.1 * scale; tile(nm, (x + w / 2 - 12) * k, (12 - y - h / 2) * k, w * k, h * k, 0.25 * scale, blue if b else ink, z, th)

if name in ("icon", "icon_night"):
    aspect = 1; night = name == "icon_night"
    base = glaze("base", srgb("#0A0B38") if night else srgb("#F3F5F8"), srgb("#0A0B38") if night else srgb("#F3F5F8"), seed=3)
    tile("plate", 0, 0, 3.7, 3.7, 0.84, base, 0, 0.34, 0.03)
    mark(1.12, 0.325, glaze("ink", PORCELAIN if night else NAVY, PORCELAIN, seed=0.4), glaze("blue", BLUE, PORCELAIN, seed=0.7), 0.17)
    if night:
        ground(srgb("#07080F")); sky(0.05)
        l = light("lamp", "AREA", (-9, 3, 9), (0, 0, 0), 330, (0.96, 0.975, 1.0), shape="DISK", size=2.0); l.data.spread = math.radians(60)
        light("soft", "AREA", (-3, 9, 5), (0, 0, 0), 300, (0.93, 0.96, 1.0), shape="RECTANGLE", size=9, size_y=2)
        light("rim", "AREA", (8, 5, 3), (0, 0, 0), 260, (0.45, 0.58, 1.0), shape="RECTANGLE", size=5, size_y=2)
    else:
        ground(); d = daylight(); window(d, [(-40, 2.75, 40, 3.0), (-3.6, -40, -3.35, 40)])
    camera((0, -0.05, 0.1), 11.6, -90, 58, 72, 1.6)
elif name == "glazes":
    # the palette as ceramic samples: brand blue, navy, porcelain, and the category tints
    ground(); d = daylight(az=138, el=33); window(d, [(-40, 2.35, 40, 2.6), (-5.4, -40, -5.15, 40), (6.2, -40, 6.45, 40)])
    COLS = [("#1437EE", 2.5), ("#0A0B38", 1.7), ("#EDEFF3", 1.35), ("#A9BAFB", 1.05), ("#A6C4F0", 0.95), ("#A8CBD8", 0.85), ("#B7D3CC", 0.75), ("#AEB5C0", 0.65)]
    x = -(sum(w for _, w in COLS) + 0.2 * (len(COLS) - 1)) / 2; rnd = random.Random(4)
    for i, (c, w) in enumerate(COLS):
        t = tile(f"g{i}", x + w / 2, 0, w, 2.5, 0.2, glaze(f"g{i}", srgb(c), PORCELAIN, seed=i + 2.2)); t.rotation_quaternion = Quaternion((0, 0, 1), rnd.uniform(-0.012, 0.012)); x += w + 0.2
    camera((0, -0.05, 0.05), 22.5, -90, 56, 60, 1.6)
elif name == "month":
    # a month of spending set as one panel, seen low: tile area is what each category cost
    ground(); d = daylight(az=146, el=27, soft=120); window(d, [(-40, 1.0, 40, 1.3), (-2.9, -40, -2.6, 40), (3.4, -40, 3.7, 40)])
    VAL = [("#1437EE", 1850), ("#0A0B38", 506), ("#A9BAFB", 412), ("#EDEFF3", 304), ("#1C44F2", 293), ("#A8CBD8", 214), ("#0D1046", 150), ("#B7D3CC", 118), ("#AEB5C0", 82)]
    VAL.sort(key=lambda v: -v[1]); W, Hh = 6.4, 4.6
    for i, ((c, _), (px, py, pw, ph)) in enumerate(zip(VAL, squarify([v ** 0.86 for _, v in VAL], W, Hh))):
        tile(f"m{i}", -W / 2 + px + pw / 2, Hh / 2 - py - ph / 2, pw - 0.1, ph - 0.1, 0.16, glaze(f"m{i}", srgb(c), PORCELAIN, seed=i + 5.1))
    camera((0.1, -0.35, 0.05), 10.6, -66, 36, 58, 0.7, focus=(-0.2, -0.9, 0.2))
elif name == "edge":
    # the glaze line: colour over porcelain, close
    ground(); d = daylight(az=150, el=30, soft=200)
    tile("a", 0, 0, 2.6, 2.6, 0.5, glaze("blue", BLUE, PORCELAIN, seed=0.7), 0, 0.4)
    tile("b", 2.35, 0.2, 1.7, 2.6, 0.5, glaze("ink", NAVY, PORCELAIN, seed=0.4), 0, 0.4)
    p = tile("c", -1.9, 1.15, 0.8, 0.8, 0.15, glaze("w", BLUE, PORCELAIN, seed=2), 0, 0.4); p.rotation_quaternion = Quaternion((1, 0, 0), math.pi)
    camera((0.55, -0.75, 0.2), 6.4, -70, 21, 75, 0.5, focus=(0.75, -1.25, 0.25))

elif name.startswith("glass"):
    # the month under glass, as in a museum: everything can be seen, nothing reached
    night = name.endswith("night"); aspect = 9 / 21; TW, TH, CW, CH, CZ, T = 8.6, 3.1, 9.7, 4.1, 1.35, 0.055
    base = srgb("#0B0D2E") if night else srgb("#F3F5F8")
    tile("plinth", 0, 0, CW + 0.7, CH + 0.7, 0.22, glaze("plinth", base, base, seed=3), 0, 0.3, 0.0)
    VAL = [("#1437EE", 1850), ("#A6C4F0", 506), ("#EDEFF3" if night else "#0A0B38", 505), ("#1A2070" if night else "#EDEFF3", 293), ("#AEB5C0", 191), ("#A9BAFB", 144), ("#A8CBD8", 75), ("#B7D3CC", 50)]
    for i, ((c, _), (px, py, pw, ph)) in enumerate(zip(VAL, squarify([v ** 0.8 for _, v in VAL], TW, TH))):
        tile(f"m{i}", -TW / 2 + px + pw / 2, TH / 2 - py - ph / 2, pw - 0.1, ph - 0.1, 0.16, glaze(f"m{i}", srgb(c), PORCELAIN, seed=i + 5.1), 0.3)
    m = bpy.data.materials.new("glass"); nt = F.nodes(m); L = nt.links.new
    out_ = F.N(nt, "ShaderNodeOutputMaterial"); g = F.N(nt, "ShaderNodeBsdfGlass"); g.inputs["Color"].default_value = (0.94, 0.975, 0.985, 1); g.inputs["Roughness"].default_value = 0.0; g.inputs["IOR"].default_value = 1.47
    tr = F.N(nt, "ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (0.9, 0.93, 0.95, 1); lp = F.N(nt, "ShaderNodeLightPath"); mx = F.N(nt, "ShaderNodeMixShader")
    sh = F.N(nt, "ShaderNodeMath", operation="MAXIMUM"); L(lp.outputs["Is Shadow Ray"], sh.inputs[0]); L(lp.outputs["Is Diffuse Ray"], sh.inputs[1])   # light passes through, as if it weren't there
    L(sh.outputs[0], mx.inputs[0]); L(g.outputs[0], mx.inputs[1]); L(tr.outputs[0], mx.inputs[2]); L(mx.outputs[0], out_.inputs[0])
    # its cut edges: pale and a little lit, as thick glass gathers light along them
    em = bpy.data.materials.new("edge"); et = F.nodes(em); eo = F.N(et, "ShaderNodeOutputMaterial"); ep = F.N(et, "ShaderNodeBsdfPrincipled", inp={"Roughness": 0.15})
    ep.inputs["Base Color"].default_value = srgb("#BFDDE2"); ep.inputs["Emission Color"].default_value = srgb("#A9D3DC"); ep.inputs["Emission Strength"].default_value = 0.16 if night else 0.3
    ep.inputs["Transmission Weight"].default_value = 0.35; et.links.new(ep.outputs[0], eo.inputs[0])
    def pane(nm, x0, y0, z0, x1, y1, z1):
        me = bpy.data.meshes.new(nm); me.from_pydata([(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
        me.materials.append(m); me.materials.append(em); dims = (x1 - x0, y1 - y0, z1 - z0); thin = dims.index(min(dims))
        for p_ in me.polygons: p_.material_index = 0 if abs(p_.normal[thin]) > 0.5 else 1
        o = add(bpy.data.objects.new(nm, me)); b = o.modifiers.new("b", "BEVEL"); b.width = 0.012; b.segments = 3; return o
    X, Y, z0, z1, e = CW / 2, CH / 2, 0.302, 0.3 + CZ, 0.004
    pane("front", -X, -Y, z0, X, -Y + T, z1); pane("back", -X, Y - T, z0, X, Y, z1)
    pane("left", -X, -Y + T + e, z0, -X + T, Y - T - e, z1); pane("right", X - T, -Y + T + e, z0, X, Y - T - e, z1); pane("top", -X, -Y, z1 + e, X, Y, z1 + T)
    if night:
        ground(srgb("#0A0C1C")); sky(0.06)
        l = light("lamp", "AREA", (-8, 2, 11), (0, 0, 0), 900, (0.96, 0.975, 1.0), shape="DISK", size=2.0); l.data.spread = math.radians(70)
        so = light("soft", "AREA", (-3, 11, 6), (0, 0, 0), 420, (0.8, 0.87, 1.0), shape="RECTANGLE", size=11, size_y=1.6); so.visible_glossy = so.visible_transmission = False
        light("sheen", "AREA", (-5, 12, 6.4), (0, 0, 1), 11, (0.6, 0.72, 1.0), shape="RECTANGLE", size=7, size_y=1.6)      # all the glass mirrors: a dim window
        light("rim", "AREA", (11, 5, 3), (0, 0, 0.5), 420, (0.45, 0.58, 1.0), shape="RECTANGLE", size=6, size_y=2)
    else:
        ground(); d = daylight(az=104 if "tall" in name else 140, el=34, soft=260); window(d, [(-40, 2.9, 40, 3.2), (-6.4, -40, -6.1, 40), (4.6, -40, 4.9, 40)])
    if "tall" in name: aspect = 0.86; camera((0.1, -0.1, 0.35), 21.5, -38, 33, 62, 2.6, focus=(2.2, -1.6, 0.4))      # phones: along the case
    else: camera((0, -0.05, 0.6), 25.5, -76, 29, 62, 2.2, focus=(0, -1.6, 0.4))
elif name.startswith("band"):
    # the mark turning over once: navy to porcelain at night, porcelain to navy by day; the light stays
    night, tall = name.endswith("night"), "tall" in name; aspect = 1.25 if tall else 0.4; K = 1.75
    ink = glaze("ink", PORCELAIN if night else NAVY, NAVY if night else PORCELAIN, seed=0.4); blue = glaze("blue", BLUE, BLUE, seed=0.7)
    base = F.H * K; band_tiles = []
    for nm, x, y, w, h, b, _ in F.MARK:
        k = 0.1 * K; o = tile(nm, (x + w / 2 - 12) * k, (12 - y - h / 2) * k, w * k, h * k, 0.25 * K, blue if b else ink, 0, base); band_tiles.append((o, o.location.copy(), h * k / 2))
    END_ = 66
    for i, (o, at, hh) in enumerate(band_tiles):
        for f in range(0, END_ + 1):
            u = F.span(f, 2 + i * 7, 2 + i * 7 + 38); ang = math.pi * F.smoother(F.clamp(u * 1.04))
            o.location = at + Vector((0, 0, math.sin(math.pi * u) ** 0.9 * (hh * 1.05 + 0.3) if 0 < u < 1 else 0)); o.rotation_quaternion = Quaternion((1, 0, 0), math.pi - ang)
            F.key(o, "location", f); F.key(o, "rotation_quaternion", f)
    if night:
        ground(srgb("#07080F")); sky(0.05)
        l = light("lamp", "AREA", (-9, 3, 10), (-1, 0, 0), 620, (0.96, 0.975, 1.0), shape="DISK", size=2.0); l.data.spread = math.radians(75)
        light("soft", "AREA", (-3, 9, 5), (0, 0, 0), 320, (0.93, 0.96, 1.0), shape="RECTANGLE", size=9, size_y=2)
        light("rim", "AREA", (9, 5, 3), (0, 0, 0), 380, (0.45, 0.58, 1.0), shape="RECTANGLE", size=5, size_y=2)
    else:
        ground(); d = daylight(); window(d, [(-40, 3.0, 40, 3.3), (-3.9, -40, -3.6, 40), (5.0, -40, 5.3, 40)])
    if tall: camera((0, -2.0, 0.1), 21, -90, 62, 62, 2.0, focus=(0, 0, 0.2))
    else: camera((-4.9, 0.05, 0.1), 23, -90, 62, 50, 2.0, focus=(0, 0, 0.2))

F.setup(width, samples, round(width * aspect)); sc.render.use_motion_blur = name.startswith("band")
if name.startswith("glass"): sc.cycles.max_bounces = 20; sc.cycles.transmission_bounces = 16; sc.cycles.transparent_max_bounces = 16
if name.startswith("band"):
    a, b = (int(F.argv[4]), int(F.argv[5])) if len(F.argv) > 5 else (0, END_)
    os.makedirs(out, exist_ok=True)
    for f in range(a, b + 1): sc.frame_set(f); sc.render.filepath = os.path.join(os.path.abspath(out), f"{f:04d}.png"); bpy.ops.render.render(write_still=True)
    print("BAND", name, a, b); sys.exit()
sc.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); print("STILL", name)
