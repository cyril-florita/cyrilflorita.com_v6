"""
Tessel's brand stills, from the same tiles, glazes and light as the film (brand_film.py).

  Blender -b -P scripts/tessel/brand_stills.py -- <icon|icon_night|glazes|month|edge> <out.png> [width] [samples]

and the landing page's: the month in a glass case (safety section; `_night` for dark mode), and the
mark turning over and back (beside the footer's call to action) on flat blue, or black at night, as frames into a folder.
`_tall` is for phones.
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

def crop(full, x0, y0, x1, y1):
    """keep this part of the camera's picture (in px of a picture `full` wide and high), in the same perspective; returns its aspect"""
    cd = sc.camera.data; W, Hh = full; cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36 * W / max(W, Hh) * (x1 - x0) / W
    cd.shift_x = (x0 + x1 - W) / 2 / (x1 - x0); cd.shift_y = (Hh - y0 - y1) / 2 / (x1 - x0); return (y1 - y0) / (x1 - x0)

def only(nm, obs, lights, state="INCLUDE"):
    """these lights reach just these objects (or all but them)"""
    c = bpy.data.collections.new(nm)
    for o in obs: c.objects.link(o)
    for lk in c.collection_objects: lk.light_linking.link_state = state
    for l_ in lights: l_.light_linking.receiver_collection = c

# the photos that stand alone on a pale ground: their middle and size (fractions of the photo). They fill their tile here, where no words need the room
STANDS = {"shopping": (.673, .41, .3, .5), "car": (.67, .41, .57, .5), "gas": (.65, .425, .34, .66), "bills": (.66, .415, .22, .62), "fitness": (.66, .43, .37, .56)}
def printed(m, what, colour, w, h, shine=.62):
    """a category's photo (tile_photos.mjs) in its tile's colour, under the glaze: sheet() in storyTiles.js, a little deeper for this lamp"""
    nt = m.node_tree; L = nt.links.new; uni = nt.nodes["UNI"]; plain = uni.inputs[6].links[0].from_socket
    if what in STANDS: cx, cy, ew, eh = STANDS[what]; k = max(ew * 1.5 / (0.8 * w), eh / (0.8 * h))
    else: cx, cy = (.55, .46) if what == "housing" else (.5, .5); k = min(1.5 / w, 1 / h) * 0.97                       # cropped to fill it
    im = bpy.data.images.load(os.path.join(F.ROOT, "public", "build", "tessel", "photos", f"{what}-1200.webp"))
    tc = F.N(nt, "ShaderNodeTexCoord"); mp = F.N(nt, "ShaderNodeMapping"); tx = F.N(nt, "ShaderNodeTexImage", image=im, extension="EXTEND"); L(tc.outputs["Object"], mp.inputs[0]); L(mp.outputs[0], tx.inputs[0])
    mp.inputs["Scale"].default_value = (k / 1.5, k, 1); mp.inputs["Location"].default_value = (cx, 1 - cy, 0)
    S_ = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]; hexed = lambda c: srgb("#" + "".join(f"{round(255 * min(1, v)):02X}" for v in c))
    if .2126 * S_[0] + .7152 * S_[1] + .0722 * S_[2] > .82: tones = [[v * f for v, f in zip(S_, (.2, .24, .36))], [v * f for v, f in zip(S_, (.62, .65, .72))], S_]      # a pale tile is its own highlight
    else: tones = [[v * f for v, f in zip(S_, (.16, .2, .3))], S_, [v + (t - v) * shine for v, t in zip(S_, (.9, .95, 1))]]
    rp = F.N(nt, "ShaderNodeValToRGB"); e = rp.color_ramp.elements; e[0].color, e[1].color = hexed(tones[0]), hexed(tones[2]); e.new(0.5).color = hexed(tones[1])
    bw = F.N(nt, "ShaderNodeRGBToBW"); g_ = F.N(nt, "ShaderNodeGamma"); g_.inputs[1].default_value = 1 / 2.2; L(tx.outputs[0], bw.inputs[0]); L(bw.outputs[0], g_.inputs[0]); L(g_.outputs[0], rp.inputs[0])
    # on the top only: the rounding and the sides stay plain
    geo = F.N(nt, "ShaderNodeNewGeometry"); nz = F.N(nt, "ShaderNodeSeparateXYZ"); up = F.N(nt, "ShaderNodeMapRange", interpolation_type="SMOOTHSTEP", inp={"From Min": 0.8, "From Max": 0.985}); L(geo.outputs["Normal"], nz.inputs[0]); L(nz.outputs["Z"], up.inputs["Value"])
    mx = F.N(nt, "ShaderNodeMix", data_type="RGBA"); L(up.outputs[0], mx.inputs[0]); L(plain, mx.inputs[6]); L(rp.outputs[0], mx.inputs[7]); L(mx.outputs[2], uni.inputs[6])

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
    # the story's November, in the glazes above: housing, shopping, groceries, eating out, bills, gas, car, fitness
    VAL = [("#1437EE", 1850), ("#A6C4F0", 506), ("#0A0B38", 505), ("#EDEFF3", 293), ("#AEB5C0", 227), ("#A8CBD8", 190), ("#A9BAFB", 155), ("#B7D3CC", 111)]
    W, Hh = 6.4, 4.6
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
    # the month under glass, as in a museum: everything can be seen, nothing reached. The case is cut out with its
    # shadow, to stand on the page itself: white by day, charcoal plaster at night
    night, tall = name.endswith("night"), "tall" in name; TW, TH, CW, CH, CZ, T = 8.6, 3.1, 9.7, 4.1, 1.35, 0.055
    base = srgb("#17181D") if night else srgb("#F3F5F8"); plinth = glaze("plinth", base, base, seed=3)
    if night: next(n for n in plinth.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Coat Roughness"].default_value = 0.16     # satin black
    tile("plinth", 0, 0, CW + 0.7, CH + 0.7, 0.22, plinth, 0, 0.3, 0.0)
    # the story's November: its amounts, its colours by day and at night (housing deeper there, or the lamp turns it violet) and its photos
    VAL = [("housing", "#0A2BD0", "#0A34CC", 1850), ("shopping", "#A6C4F0", "#A6C8F2", 506), ("groceries", "#0B0C40", "#E6E9F0", 505), ("dining", "#EDEFF3", "#86C3FF", 293),
           ("bills", "#BEC5D0", "#C2C8D4", 227), ("gas", "#9CC8D6", "#A2D3E2", 190), ("car", "#A3B5F6", "#B7C5FF", 155), ("fitness", "#B7D6C8", "#BDDFCE", 111)]
    for i, ((what, day_, night_, _), (px, py, pw, ph)) in enumerate(zip(VAL, squarify([v ** 0.8 for *_, v in VAL], TW, TH))):
        c = night_ if night else day_; gm = glaze(f"m{i}", srgb(c), srgb(c) if night else PORCELAIN, seed=i + 5.1); printed(gm, what, c, pw - 0.1, ph - 0.1, .62 if night else .3 if what == "groceries" else .42)
        tile(f"m{i}", -TW / 2 + px + pw / 2, TH / 2 - py - ph / 2, pw - 0.1, ph - 0.1, 0.16, gm, 0.3)
    m = bpy.data.materials.new("glass"); nt = F.nodes(m); L = nt.links.new
    out_ = F.N(nt, "ShaderNodeOutputMaterial"); g = F.N(nt, "ShaderNodeBsdfGlass"); g.inputs["Color"].default_value = (0.955, 0.975, 0.98, 1) if night else (0.988, 0.995, 0.998, 1)      # clearer by day: what it takes away shows grey on a white page
    g.inputs["Roughness"].default_value = 0.0; g.inputs["IOR"].default_value = 1.47 if night else 1.3                       # and mirrors less
    tr = F.N(nt, "ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (0.9, 0.93, 0.95, 1); lp = F.N(nt, "ShaderNodeLightPath"); mx = F.N(nt, "ShaderNodeMixShader")
    sh = F.N(nt, "ShaderNodeMath", operation="MAXIMUM"); L(lp.outputs["Is Shadow Ray"], sh.inputs[0]); L(lp.outputs["Is Diffuse Ray"], sh.inputs[1])   # light passes through, as if it weren't there
    L(sh.outputs[0], mx.inputs[0]); L(g.outputs[0], mx.inputs[1]); L(tr.outputs[0], mx.inputs[2]); L(mx.outputs[0], out_.inputs[0])
    # its cut edges: pale and a little lit, as thick glass gathers light along them
    em = bpy.data.materials.new("edge"); et = F.nodes(em); eo = F.N(et, "ShaderNodeOutputMaterial"); ep = F.N(et, "ShaderNodeBsdfPrincipled", inp={"Roughness": 0.15})
    ep.inputs["Base Color"].default_value = srgb("#CDD8DC" if night else "#9AB3BC"); ep.inputs["Emission Color"].default_value = srgb("#C6D3DA" if night else "#8CA9B3"); ep.inputs["Emission Strength"].default_value = 0.16
    ep.inputs["Transmission Weight"].default_value = 0.35; et.links.new(ep.outputs[0], eo.inputs[0])
    def pane(nm, x0, y0, z0, x1, y1, z1):
        me = bpy.data.meshes.new(nm); me.from_pydata([(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
        me.materials.append(m); me.materials.append(em); dims = (x1 - x0, y1 - y0, z1 - z0); thin = dims.index(min(dims))
        for p_ in me.polygons: p_.material_index = 0 if abs(p_.normal[thin]) > 0.5 else 1
        o = add(bpy.data.objects.new(nm, me)); b = o.modifiers.new("b", "BEVEL"); b.width = 0.012; b.segments = 3; return o
    X, Y, z0, z1, e = CW / 2, CH / 2, 0.302, 0.3 + CZ, 0.004
    pane("front", -X, -Y, z0, X, -Y + T, z1); pane("back", -X, Y - T, z0, X, Y, z1)
    pane("left", -X, -Y + T + e, z0, -X + T, Y - T - e, z1); pane("right", X - T, -Y + T + e, z0, X, Y - T - e, z1); pane("top", -X, -Y, z1 + e, X, Y, z1 + T)
    wall = ground(srgb("#1B1C22" if night else "#FFFFFF")); wall.is_shadow_catcher = True
    if night: sky(0.12, "#D5D9E2", "#2A2C33")
    else: sky(0.7, "#EEF2FA", "#1A2033")
    l = light("lamp", "AREA", (-8, 2, 11), (0, 0, 0), 700 if night else 600, (0.985, 0.985, 1.0) if night else (1.0, 0.99, 0.975), shape="DISK", size=2.0); l.data.spread = math.radians(70); l.visible_glossy = night
    so = light("soft", "AREA", (-3, 11, 6), (0, 0, 0), 420 if night else 260, (0.92, 0.94, 1.0), shape="RECTANGLE", size=11, size_y=1.6); so.visible_glossy = so.visible_transmission = False
    light("sheen", "AREA", (-5, 12, 6.4), (0, 0, 1), 11 if night else 14, (0.86, 0.9, 1.0), shape="RECTANGLE", size=7, size_y=1.6)      # all the glass mirrors: a dim window
    light("rim", "AREA", (11, 5, 3), (0, 0, 0.5), 260 if night else 120, (0.86, 0.9, 1.0), shape="RECTANGLE", size=6, size_y=2)
    # the wall has a wide lamp to itself, where the other hangs, so the one shadow is soft and stays by the case;
    # and at night a strip light picks out the plinth's front edge, or satin black is lost on charcoal
    only("the_wall", [wall], [light("wide", "AREA", (-8, 2, 11) if night else (-4.5, 3.5, 13), (0, 0, 0), 900, (1, 1, 1), shape="DISK", size=4 if night else 6)])
    only("not_the_wall", [wall], [bpy.data.objects[k] for k in ("lamp", "soft", "sheen", "rim")], "EXCLUDE")
    if night: only("the_plinth", [bpy.data.objects["plinth"]], [light("strip", "AREA", (-3, -14, 2), (0, -2.4, 0.3), 700, (0.95, 0.97, 1.0), shape="RECTANGLE", size=16, size_y=0.5)])
    if tall: aspect = 0.76; camera((0.47, 0.37, -0.11), 19.2, -38, 33, 62, 2.6, focus=(2.2, -1.6, 0.4))       # phones: along the case
    else: aspect = 0.465; camera((-0.18, -0.05, 0.42), 21, -76, 29, 62, 2.2, focus=(0, -1.6, 0.4))
elif name.startswith("band"):
    # the mark turning over, and over again, on a flat ground in the brand's blue: at first it's as blue as the ground, then porcelain,
    # with the big tile a step lighter than the ground. A sun and an even sky add up to 1 on that ground, so it comes out as
    # one flat colour, exactly WALL (the footer's, in tessel.css): the page carries it on, and there's no pool of light to cut off
    # At night (_night) the ground is plain black, as the page is, and the tiles start as satin black slabs.
    night, tall = name.endswith("night"), "tall" in name; K = 1.75; WALL = srgb("#000000" if night else "#2F55FF"); SUN, WARM = 0.62, (1.0, 0.985, 0.965); az, el = math.radians(138), math.radians(50)
    under = srgb("#24252B") if night else WALL
    ink = glaze("ink", srgb("#F1F4FA"), under, seed=0.4); blue = glaze("blue", srgb("#2F55FF" if night else "#4A80FF"), under, seed=0.7); blue.node_tree.nodes["UNI"].inputs[0].default_value = 0.9
    base = F.H * K; band_tiles = []
    for nm, x, y, w, h, b, _ in F.MARK:
        k = 0.1 * K; o = tile(nm, (x + w / 2 - 12) * k, (12 - y - h / 2) * k, w * k, h * k, 0.25 * K, blue if b else ink, 0, base); band_tiles.append((o, o.location.copy(), h * k / 2))
    # two turns, both the same way round: frames 0 to 66 to the mark, 67 to 133 on to where they began, so the clip can loop
    TURN = 67; END_ = 2 * TURN - 1
    for i, (o, at, hh) in enumerate(band_tiles):
        for f in range(0, END_ + 1):
            half, g = divmod(f, TURN); u = F.span(g, 2 + i * 7, 2 + i * 7 + 38); ang = math.pi * (half + F.smoother(F.clamp(u * 1.04)))
            o.location = at + Vector((0, 0, math.sin(math.pi * u) ** 0.9 * (hh * 1.05 + 0.3) if 0 < u < 1 else 0)); o.rotation_quaternion = Quaternion((1, 0, 0), math.pi - ang)
            F.key(o, "location", f); F.key(o, "rotation_quaternion", f)
    g = ground(); m = bpy.data.materials.new("flat"); nt = F.nodes(m); d = F.N(nt, "ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = WALL; nt.links.new(d.outputs[0], F.N(nt, "ShaderNodeOutputMaterial").inputs[0]); g.data.materials[0] = m
    if night:       # a lamp from the upper left that falls off across the tiles, and a rim on their far edges: nothing tints them
        for gm in (ink, blue): next(n for n in gm.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Coat Roughness"].default_value = 0.1
        s = light("lamp", "AREA", (-7, 6, 9), (0.3, -0.3, 0), 1280, (1.0, 0.99, 0.975), shape="DISK", size=2.4); s.visible_glossy = False; sky(0.2, "#E4E7EE", "#1C1D22")
        light("rim", "AREA", (9, 6, 3.2), (0, 0, 0.2), 420, (0.94, 0.96, 1.0), shape="RECTANGLE", size=6, size_y=2)
    way = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el))); s = night or light("sun", "SUN", way * 12, (0, 0, 0), SUN * math.pi / math.sin(el), WARM)
    if not night: s.data.angle = math.radians(7); s.visible_glossy = False; sky(1.0, glossy="#0A1F9A"); next(n for n in sc.world.node_tree.nodes if n.type == "MIX").inputs[6].default_value = tuple(1 - SUN * c for c in WARM) + (1,)
    # for the tiles alone: a front light, or their white sides go lavender off the blue, and a window for the glaze to mirror
    fill = light("fill", "AREA", (-7, -14, 5), (0, 0, 0.2), 1000 if night else 900, (1.0, 0.985, 0.95), shape="RECTANGLE", size=9, size_y=4); fill.visible_glossy = False; only("the_tiles", [o for o, _, _ in band_tiles], [fill])
    me = bpy.data.meshes.new("pane"); me.from_pydata([(-5, -3, 0), (5, -3, 0), (5, 3, 0), (-5, 3, 0)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new("pane"); nt = F.nodes(m); e = F.N(nt, "ShaderNodeEmission"); e.inputs[0].default_value = srgb("#A9D2FF" if night else "#C4DCFF"); e.inputs[1].default_value = 1.3 if night else 2.6
    nt.links.new(e.outputs[0], F.N(nt, "ShaderNodeOutputMaterial").inputs[0]); me.materials.append(m); o = add(bpy.data.objects.new("pane", me)); o.location = (-3, 9, 13); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (-o.location).to_track_quat("-Z", "Y")
    for k in ("visible_camera", "visible_diffuse", "visible_shadow"): setattr(o, k, False)
    # framed round the mark, with room for the turn and its shadows. The page lines the mark up with its text by where it
    # stands in these pictures (.o3-turn in landing3d.css), so change both together
    if tall: camera((0, -2.0, 0.1), 21, -90, 62, 62, 2.0, focus=(0, 0, 0.2)); aspect = crop((1080, 1350), 180, 140, 1000, 860)
    else: camera((-4.9, 0.05, 0.1), 23, -90, 62, 50, 2.0, focus=(0, 0, 0.2)); aspect = crop((1440, 576), 778, 0, 1538, 576)

F.setup(width, samples, round(width * aspect / 2) * 2); sc.render.use_motion_blur = name.startswith("band")
if name.startswith("band"): sc.render.use_persistent_data = False          # kept between frames, a tile that had just stopped moving came out black, or not at all
if name.startswith("band"): sc.view_settings.view_transform = "Standard"          # colours as given: the ground has to match the page's
if name.startswith("glass"): sc.cycles.max_bounces = 20; sc.cycles.transmission_bounces = 16; sc.cycles.transparent_max_bounces = 16
cut = name.startswith("glass")
if cut: sc.render.film_transparent = sc.cycles.film_transparent_glass = True; sc.cycles.film_transparent_roughness = 0.2; sc.render.image_settings.color_mode = "RGBA"
if name.startswith("band"):
    a, b = (int(F.argv[4]), int(F.argv[5])) if len(F.argv) > 5 else (0, END_)
    os.makedirs(out, exist_ok=True)
    for f in range(a, b + 1): sc.frame_set(f); sc.render.filepath = os.path.join(os.path.abspath(out), f"{f:04d}.png"); bpy.ops.render.render(write_still=True)
    print("BAND", name, a, b); sys.exit()
sc.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
if cut:                                   # nothing may show at the picture's edge: fade the last of the shadow, and drop stray specks
    import numpy as np
    im = bpy.data.images.load(sc.render.filepath); im.alpha_mode = "CHANNEL_PACKED"; W_, H_ = im.size; px = np.empty(W_ * H_ * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(H_, W_, 4)
    y, x = np.mgrid[0:H_, 0:W_]; near = np.minimum(np.minimum(x, W_ - 1 - x), np.minimum(y, H_ - 1 - y)) / ((0.02 if name.endswith("night") else 0.05) * W_); t = np.clip(near, 0, 1); a = px[..., 3] * t * t * (3 - 2 * t)
    px[..., 3] = np.where(a < 0.012, 0, a); im.pixels.foreach_set(px.ravel()); im.file_format = "PNG"; im.save()
print("STILL", name)
