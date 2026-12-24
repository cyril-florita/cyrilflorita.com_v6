"""
Tessel's brand film: the mark as four glazed ceramic tiles, in Blender (Cycles, Metal GPU).

  loose tiles fall on plaster -> lift, sort and set into four blocks -> the seams close: the mark
  -> the wordmark rises -> the tiles turn over (colour glaze one side, porcelain the other) as day
  becomes night: Tessel's light and dark modes as one gesture.

Build the scene:   Blender -b -P scripts/tessel/brand_film.py -- build
Render frames:     Blender -b new-work/tessel-brand/film.blend -P scripts/tessel/brand_film.py -- render <out_dir> <from> <to> [step] [width] [samples]
Needs new-work/tessel-brand/fonts/Geist-600.ttf (Geist's latin variable font, instanced at 600).
"""
import bpy, sys, os, math, random
from mathutils import Vector, Quaternion, Euler, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
WORK = os.path.join(ROOT, "new-work", "tessel-brand")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["build"]

FPS = 30
# ---- the timeline (frames)
SETTLED = 62           # the fallen tiles are at rest
LIFT = 58              # the first tile leaves the ground
LAND = 158             # the last one is set
JOIN = (164, 184)      # the seams close
WORD = (196, 236)      # the wordmark rises
FLIP = 292             # the first tile turns over
NIGHT = (290, 350)     # day becomes night
END = 405

S = 0.1                # one unit of the logo's 24-unit grid, in scene units
H = 0.2                # tile thickness
# the mark (LogoMark in components/tessel/ui.js): x, y, w, h, blue?, pieces
MARK = [
    ("top_l", 1, 1, 9, 7, False, [9, 6, 5, 4]),
    ("top_r", 12, 1, 11, 7, False, [10, 8, 5, 4.4, 4]),
    ("blue", 1, 10, 13, 13, True, [34, 17, 13, 11, 9, 8, 7, 6, 5, 4.6, 4.2, 4]),
    ("stem", 16, 10, 7, 13, False, [13, 9, 7, 6, 5, 4.4]),
]
CX, CY = 12, 12        # the mark's centre in its own grid -> the scene's origin

def srgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (a,)

clamp = lambda v, a=0.0, b=1.0: max(a, min(b, v))
def smooth(t): t = clamp(t); return t * t * (3 - 2 * t)
def smoother(t): t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10)
def out_cubic(t): return 1 - (1 - clamp(t)) ** 3
def out_expo(t): t = clamp(t); return 1 if t >= 1 else 1 - 2 ** (-10 * t)
def span(f, a, b): return clamp((f - a) / (b - a))
lerp = lambda a, b, t: a + (b - a) * t

# ------------------------------------------------------------------ squarified treemap (as squarify.js)
def squarify(values, w, h):
    tot = sum(values); areas = [v / tot * w * h for v in values]
    out, x, y, W, Hh, row = [], 0, 0, w, h, []
    def worst(r, side):
        s = sum(r); return max(side * side * max(r) / s ** 2, s ** 2 / (side * side * min(r)))
    def place():
        nonlocal x, y, W, Hh, row
        s = sum(row)
        if W >= Hh:
            cw, yy = s / Hh, y
            for a in row: out.append((x, yy, cw, a / cw)); yy += a / cw
            x += cw; W -= cw
        else:
            rh, xx = s / W, x
            for a in row: out.append((xx, y, a / rh, rh)); xx += a / rh
            y += rh; Hh -= rh
        row = []
    i = 0
    while i < len(areas):
        side = min(W, Hh)
        if not row or worst(row + [areas[i]], side) <= worst(row, side): row.append(areas[i]); i += 1
        else: place()
    if row: place()
    return out

# ------------------------------------------------------------------ the tile: rings of a rounded rectangle
BEV, CROWN, NC, NB, NS = 0.03, 0.02, 9, 7, 10   # NC points per corner, NS along each side

def profile(d, u, v, crown=CROWN):
    """height below the top: a round arris at distance d from the edge, and a slight crown over the
    whole face (u, v from -1 to 1 across it; smooth, so there's no crease along the diagonals)"""
    b = BEV - math.sqrt(max(0.0, BEV ** 2 - (BEV - max(d, 0)) ** 2)) if d < BEV else 0.0
    return b + crown * (1 - (1 - min(1, abs(u)) ** 3) * (1 - min(1, abs(v)) ** 3))

def ring(x0, y0, x1, y1, radii, d):
    """a rounded rectangle inset by d; radii per corner (bl, br, tr, tl)"""
    pts = []
    x0 += d; y0 += d; x1 -= d; y1 -= d
    cs = [(x0, y0, 1, 1, math.pi), (x1, y0, -1, 1, 1.5 * math.pi), (x1, y1, -1, -1, 0), (x0, y1, 1, -1, 0.5 * math.pi)]
    for (cx, cy, sx, sy, a0), r in zip(cs, radii):
        if d > BEV: r = max(r, d + 0.15 * min(x1 - x0, y1 - y0))         # past the arris only the height matters: keep the corners open for the grid
        r = max(min(r - d, 0.94 * min(x1 - x0, y1 - y0)), 0.0004)     # never folds over a narrow piece
        for k in range(NC):
            a = a0 + (math.pi / 2) * k / (NC - 1)
            pts.append((cx + sx * r + r * math.cos(a), cy + sy * r + r * math.sin(a)))
    full = []                                                      # points along the sides too, so the crown is smooth
    for k in range(4):
        c = pts[k * NC:(k + 1) * NC]; a, b = c[-1], pts[((k + 1) % 4) * NC]; full += c
        full += [(lerp(a[0], b[0], t / (NS + 1)), lerp(a[1], b[1], t / (NS + 1))) for t in range(1, NS + 1)]
    return full

def insets(half):
    return [BEV * (1 - math.cos(math.pi / 2 * k / NB)) for k in range(NB + 1)] + [min(BEV * 1.6, half * 0.6)]

def patch(rg):
    """the inside of a ring as a K x K grid (a Coons patch), so the crowned top has no folds"""
    K = NC + NS; o = NC // 2; P = lambda i: rg[(o + i) % (4 * K)]
    out = []
    for b in range(1, K):
        for a in range(1, K):
            u, v = a / K, b / K; B_, T_, L_, R_ = P(a), P(3 * K - a), P(4 * K - b), P(K + b)
            c = [P(0), P(K), P(2 * K), P(3 * K)]
            out.append(tuple((1 - v) * B_[k] + v * T_[k] + (1 - u) * L_[k] + u * R_[k]
                             - ((1 - u) * (1 - v) * c[0][k] + u * (1 - v) * c[1][k] + u * v * c[2][k] + (1 - u) * v * c[3][k]) for k in (0, 1)))
    return out

def edge_distance(x, y, rect, r):
    """distance inside a rounded rectangle"""
    x0, y0, x1, y1 = rect
    px, py = abs(x - (x0 + x1) / 2) - ((x1 - x0) / 2 - r), abs(y - (y0 + y1) / 2) - ((y1 - y0) / 2 - r)
    return -(math.hypot(max(px, 0), max(py, 0)) + min(max(px, py), 0) - r)

def tile_verts(rect, radii, ds, height):
    """bottom rings (inside out), top rings (outside in), then both faces' grids: symmetric, both sides are finished"""
    rings = [ring(*rect, radii, d) for d in ds]; inner = patch(rings[-1])
    vs = [(x, y, -height(x, y, d)) for d, rg in zip(reversed(ds), reversed(rings)) for x, y in rg]
    vs += [(x, y, height(x, y, d)) for d, rg in zip(ds, rings) for x, y in rg]
    return vs + [(x, y, height(x, y, 1)) for x, y in inner] + [(x, y, -height(x, y, 1)) for x, y in inner]

def tile_mesh(name, verts):
    K = NC + NS; n = K * 4; I = (K - 1) ** 2; R = (len(verts) - 2 * I) // n; o = NC // 2
    faces = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(R - 1) for i in range(n)]
    def at(a, b, base, first):
        if b == 0: k = a
        elif a == K: k = K + b
        elif b == K: k = 3 * K - a
        elif a == 0: k = 4 * K - b
        else: return first + (b - 1) * (K - 1) + a - 1
        return base + (o + k) % n
    for base, first, up in (((R - 1) * n, R * n, True), (0, R * n + I, False)):
        for b in range(K):
            for a in range(K):
                q = (at(a, b, base, first), at(a + 1, b, base, first), at(a + 1, b + 1, base, first), at(a, b + 1, base, first))
                faces.append(q if up else q[::-1])
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return me

# ------------------------------------------------------------------ materials
def nodes(mat):
    mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); return nt
def N(nt, kind, **kw):
    n = nt.nodes.new(kind)
    for k, v in kw.items():
        if k == "inp":
            for a, b in v.items(): n.inputs[a].default_value = b
        else: setattr(n, k, v)
    return n

def glaze(name, top, bottom, unify=None, seed=0.0):
    """glaze over porcelain: `top` colour on the upper half, `bottom` on the lower, meeting in a
    slightly uneven line round the side; thinner (lighter) where it breaks over the arris"""
    m = bpy.data.materials.new(name); nt = nodes(m); L = nt.links.new
    out = N(nt, "ShaderNodeOutputMaterial"); p = N(nt, "ShaderNodeBsdfPrincipled")
    p.inputs["Roughness"].default_value = 0.38; p.inputs["IOR"].default_value = 1.5
    p.inputs["Coat Weight"].default_value = 1.0; p.inputs["Coat Roughness"].default_value = 0.045; p.inputs["Coat IOR"].default_value = 1.52
    tc = N(nt, "ShaderNodeTexCoord"); sep = N(nt, "ShaderNodeSeparateXYZ"); L(tc.outputs["Object"], sep.inputs[0])
    off = N(nt, "ShaderNodeVectorMath", operation="ADD"); off.inputs[1].default_value = (seed * 7.3, seed * 3.1, seed); L(tc.outputs["Object"], off.inputs[0])
    wob = N(nt, "ShaderNodeTexNoise", inp={"Scale": 4.0, "Detail": 0.6}); L(off.outputs[0], wob.inputs["Vector"])
    add = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD"); add.inputs[1].default_value = 0.045; L(wob.outputs["Fac"], add.inputs[0]); L(sep.outputs["Z"], add.inputs[2])
    line = N(nt, "ShaderNodeMapRange", inp={"From Min": 0.0, "From Max": 0.006}); L(add.outputs[0], line.inputs["Value"])
    # glaze pooling: broad, soft changes in depth
    pool = N(nt, "ShaderNodeTexNoise", inp={"Scale": 1.6, "Detail": 3.0, "Roughness": 0.55}); L(off.outputs[0], pool.inputs["Vector"])
    def coat(col, amt, light):
        hsv = N(nt, "ShaderNodeHueSaturation"); hsv.inputs["Color"].default_value = col
        mr = N(nt, "ShaderNodeMapRange", inp={"From Min": 0.3, "From Max": 0.7, "To Min": 1 - amt, "To Max": 1 + amt}); L(pool.outputs["Fac"], mr.inputs["Value"]); L(mr.outputs[0], hsv.inputs["Value"])
        mix = N(nt, "ShaderNodeMix", data_type="RGBA"); mix.inputs["B"].default_value = light if hasattr(mix.inputs["B"], "default_value") else light
        L(hsv.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = light
        return mix
    geo = N(nt, "ShaderNodeNewGeometry"); tf = N(nt, "ShaderNodeVectorTransform", vector_type="NORMAL", convert_from="WORLD", convert_to="OBJECT"); L(geo.outputs["Normal"], tf.inputs[0])
    nz = N(nt, "ShaderNodeSeparateXYZ"); L(tf.outputs[0], nz.inputs[0]); ab = N(nt, "ShaderNodeMath", operation="ABSOLUTE"); L(nz.outputs["Z"], ab.inputs[0])
    ramp = N(nt, "ShaderNodeValToRGB"); e = ramp.color_ramp.elements   # strongest on the arris itself
    e[0].position = 0.25; e[0].color = (0, 0, 0, 1); e[1].position = 0.99; e[1].color = (0, 0, 0, 1)
    k = e.new(0.75); k.color = (0.55, 0.55, 0.55, 1); L(ab.outputs[0], ramp.inputs[0])
    pale = max(top[:3]) > 0.2 and min(top[:3]) > 0.1          # mottling reads as dirt on a pale glaze
    a = coat(top, 0.03 if pale else 0.14, tuple(min(1, c * 1.9 + 0.012) for c in top[:3]) + (1,)); b = coat(bottom, 0.012, bottom)
    L(ramp.outputs[0], a.inputs[0]); L(ramp.outputs[0], b.inputs[0])
    mix = N(nt, "ShaderNodeMix", data_type="RGBA"); L(line.outputs[0], mix.inputs[0]); L(b.outputs[2], mix.inputs[6]); L(a.outputs[2], mix.inputs[7])
    L(mix.outputs[2], p.inputs["Base Color"])
    # UNI: 1 = the plain brand colour, no variation (the loose pieces reach it as their seams close)
    uni = N(nt, "ShaderNodeMix", data_type="RGBA"); uni.name = "UNI"; uni.inputs[0].default_value = 0; uni.inputs[7].default_value = unify or top
    L(a.outputs[2], uni.inputs[6]); L(uni.outputs[2], mix.inputs[7])
    # the hand in it: long soft waves in the glaze, and a few pinholes
    wave = N(nt, "ShaderNodeTexNoise", inp={"Scale": 1.9, "Detail": 0.0}); L(off.outputs[0], wave.inputs["Vector"])
    bump = N(nt, "ShaderNodeBump", inp={"Strength": 0.16, "Distance": 0.05}); L(wave.outputs["Fac"], bump.inputs["Height"])
    L(bump.outputs[0], p.inputs["Coat Normal"]); L(p.outputs[0], out.inputs[0])
    return m

DAY_GROUND, NIGHT_GROUND = srgb("#D5DAE1"), srgb("#05060C")
def plaster():
    m = bpy.data.materials.new("plaster"); nt = nodes(m); L = nt.links.new
    out = N(nt, "ShaderNodeOutputMaterial"); p = N(nt, "ShaderNodeBsdfPrincipled", inp={"Roughness": 0.85})
    tc = N(nt, "ShaderNodeTexCoord")
    rgb = N(nt, "ShaderNodeMix", data_type="RGBA"); rgb.name = "GROUND"; rgb.inputs[6].default_value = DAY_GROUND; rgb.inputs[7].default_value = NIGHT_GROUND; rgb.inputs[0].default_value = 0
    n1 = N(nt, "ShaderNodeTexNoise", inp={"Scale": 0.7, "Detail": 5.0, "Roughness": 0.6}); L(tc.outputs["Object"], n1.inputs["Vector"])
    mr = N(nt, "ShaderNodeMapRange", inp={"From Min": 0.3, "From Max": 0.7, "To Min": 0.95, "To Max": 1.04}); L(n1.outputs["Fac"], mr.inputs["Value"])
    hsv = N(nt, "ShaderNodeHueSaturation"); L(rgb.outputs[2], hsv.inputs["Color"]); L(mr.outputs[0], hsv.inputs["Value"]); L(hsv.outputs[0], p.inputs["Base Color"])
    trowel = N(nt, "ShaderNodeTexNoise", inp={"Scale": 1.3, "Detail": 6.0, "Roughness": 0.62, "Distortion": 0.8}); L(tc.outputs["Object"], trowel.inputs["Vector"])
    fine = N(nt, "ShaderNodeTexNoise", inp={"Scale": 60.0, "Detail": 3.0}); L(tc.outputs["Object"], fine.inputs["Vector"])
    b1 = N(nt, "ShaderNodeBump", inp={"Strength": 0.25, "Distance": 0.08}); L(trowel.outputs["Fac"], b1.inputs["Height"])
    b2 = N(nt, "ShaderNodeBump", inp={"Strength": 0.12, "Distance": 0.01}); L(fine.outputs["Fac"], b2.inputs["Height"]); L(b1.outputs[0], b2.inputs["Normal"])
    L(b2.outputs[0], p.inputs["Normal"]); L(p.outputs[0], out.inputs[0])
    return m

# ------------------------------------------------------------------ build
def key(ob, path, f, index=-1): ob.keyframe_insert(path, frame=f, index=index)

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = END
    coll = sc.collection
    rnd = random.Random(11)

    ground_me = bpy.data.meshes.new("ground"); ground_me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
    ground = bpy.data.objects.new("ground", ground_me); coll.objects.link(ground); ground_me.materials.append(plaster())

    PORCELAIN, NAVY, BLUE = srgb("#EDEFF3"), srgb("#0A0B38"), srgb("#1437EE")
    INKS = [srgb(c) for c in ("#0A0B38", "#0D1046", "#080930", "#111653")]
    BLUES = [srgb(c) for c in ("#1437EE", "#1C44F2", "#0F2FDB", "#2A52F5")]
    ink_m = [glaze(f"ink{i}", c, PORCELAIN, NAVY, seed=i + 1) for i, c in enumerate(INKS)]
    blue_m = [glaze(f"blue{i}", c, PORCELAIN, BLUE, seed=i + 11) for i, c in enumerate(BLUES)]
    MAIN_INK = glaze("ink", NAVY, PORCELAIN, seed=0.4); MAIN_BLUE = glaze("blue", BLUE, BLUE, seed=0.7)
    white = glaze("white", PORCELAIN, PORCELAIN, seed=0.2)

    # ---- the four tiles, and the loose pieces each is made of
    tiles, pieces = [], []
    GAP = 0.045
    for name, x, y, w, h, blue, parts in MARK:
        rect = ((x - CX) * S, (CY - y - h) * S, (x + w - CX) * S, (CY - y) * S)
        cx, cy = (rect[0] + rect[2]) / 2, (rect[1] + rect[3]) / 2
        loc = tuple(v - (cx if i % 2 == 0 else cy) for i, v in enumerate(rect))
        R = 0.25; half = min(w, h) * S / 2
        Htile = lambda px, py, d=None, loc=loc: H / 2 - profile(max(0, edge_distance(px, py, loc, R)), px / loc[2], py / loc[3])
        me = tile_mesh(name, tile_verts(loc, (R,) * 4, insets(half), Htile))
        me.materials.append(MAIN_BLUE if blue else MAIN_INK)
        ob = bpy.data.objects.new(name, me); coll.objects.link(ob); ob.location = (cx, cy, H / 2); ob.rotation_mode = "QUATERNION"
        tiles.append(ob)
        rnd.shuffle(parts) if False else None
        for i, (px, py, pw, ph) in enumerate(squarify(parts, w * S, h * S)):
            # joined: the piece's share of the tile, abutting its neighbours; loose: inset by the gap, all corners round
            jr = (loc[0] + px, loc[3] - py - ph, loc[0] + px + pw, loc[3] - py)
            pcx, pcy = (jr[0] + jr[2]) / 2, (jr[1] + jr[3]) / 2
            eps = 1e-4
            L_, B_, Rr, T_ = jr[0] - loc[0] < eps, jr[1] - loc[1] < eps, loc[2] - jr[2] < eps, loc[3] - jr[3] < eps
            fr = tuple(v + (GAP / 2 if k < 2 else -GAP / 2) - (pcx if k % 2 == 0 else pcy) for k, v in enumerate(jr))
            ph2 = min(fr[2] - fr[0], fr[3] - fr[1]) / 2
            ds = insets(ph2); rr = min(0.06, ph2 * 0.5)
            loose = tile_verts(fr, (rr,) * 4, ds, lambda a, b, d, fr=fr: H / 2 - profile(d, a / fr[2], b / fr[3], 0.012))
            jl = tuple(v - (pcx if k % 2 == 0 else pcy) for k, v in enumerate(jr))
            radii = tuple(R if a and b else 0.0004 for a, b in ((L_, B_), (Rr, B_), (Rr, T_), (L_, T_)))
            joined = tile_verts(jl, radii, ds, lambda a, b, d: Htile(a + pcx, b + pcy))
            pm = tile_mesh(f"p_{name}_{i}", loose); pm.materials.append((blue_m if blue else ink_m)[(i * 7 + len(parts)) % 4])
            po = bpy.data.objects.new(pm.name, pm); coll.objects.link(po); po.rotation_mode = "QUATERNION"
            po.shape_key_add(name="Basis"); sk = po.shape_key_add(name="join")
            sk.data.foreach_set("co", [c for v in joined for c in v])
            pieces.append({"ob": po, "home": Vector((cx + pcx, cy + pcy, H / 2)), "size": (fr[2] - fr[0], fr[3] - fr[1]), "blue": blue})

    # ---- the fall: a real rigid body drop, recorded frame by frame
    bpy.ops.rigidbody.world_add(); rw = sc.rigidbody_world; rw.substeps_per_frame = 30; rw.solver_iterations = 40
    rw.point_cache.frame_start = 0; rw.point_cache.frame_end = 130
    def rb(ob, kind, shape):
        bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.rigidbody.object_add(type=kind); ob.select_set(False)
        b = ob.rigid_body; b.collision_shape = shape; b.friction = 0.75; b.restitution = 0.12; b.use_margin = True; b.collision_margin = 0.002
        return b
    rb(ground, "PASSIVE", "BOX") if False else None
    slab = bpy.data.objects.new("slab", bpy.data.meshes.new("slab")); coll.objects.link(slab)
    slab.data.from_pydata([(x, y, z) for x in (-20, 20) for y in (-20, 20) for z in (-1, 1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    slab.location.z = -1; rb(slab, "PASSIVE", "BOX")
    order = pieces[:]; rnd.shuffle(order)
    for i, p in enumerate(order):
        a = i * 2.39996; r = 0.42 * math.sqrt(i + 0.6)            # a loose spiral, so they don't pile up
        z = 1.1 + i * 0.115 + rnd.random() * 0.5
        o = p["ob"]; o.location = (math.cos(a) * r * 1.35, math.sin(a) * r * 0.85, z)
        o.rotation_quaternion = Euler((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(-0.9, 0.9))).to_quaternion()
        b = rb(o, "ACTIVE", "CONVEX_HULL"); b.mass = 0.4 + p["size"][0] * p["size"][1] * 4; b.linear_damping = 0.05; b.angular_damping = 0.25
    dg = bpy.context.evaluated_depsgraph_get(); rec = {p["ob"].name: [] for p in pieces}
    T0 = 14                                                        # start the film mid-fall
    for f in range(0, 110):
        sc.frame_set(f); dg.update()
        for p in pieces:
            mw = p["ob"].evaluated_get(dg).matrix_world; rec[p["ob"].name].append((mw.to_translation(), mw.to_quaternion()))
    bpy.ops.object.select_all(action="DESELECT")
    for p in pieces: p["ob"].select_set(True)
    slab.select_set(True); bpy.context.view_layer.objects.active = slab
    bpy.ops.rigidbody.objects_remove(); bpy.ops.rigidbody.world_remove(); bpy.data.objects.remove(slab)
    down = sum(1 for p in pieces if (rec[p["ob"].name][T0 + SETTLED][1] @ Vector((0, 0, 1))).z < 0)
    moving = max((rec[p["ob"].name][T0 + SETTLED][0] - rec[p["ob"].name][T0 + SETTLED - 3][0]).length for p in pieces)
    print(f"PIECES {len(pieces)}  face down {down}  still moving at rest {moving:.4f}  widest {max(rec[p['ob'].name][T0+SETTLED][0].length for p in pieces):.2f}")

    # ---- lift, sort, set, join
    ident = Quaternion((1, 0, 0, 0))
    pieces.sort(key=lambda p: (p["home"].x * 0.6 - p["home"].y))      # set from the top left down
    n = len(pieces)
    for i, p in enumerate(pieces):
        o = p["ob"]; tr = rec[o.name]
        t0 = LIFT + rnd.random() * 20; t1 = LAND - (n - 1 - i) * 1.05
        hold = 0.65 + rnd.random() * 0.75; ax = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.4, .4))).normalized(); sp = rnd.uniform(0.25, 0.6)
        prev = None
        for f in range(0, JOIN[1] + 2):
            pos, q = tr[min(T0 + f, len(tr) - 1)] if f < t0 else (tr[int(T0 + t0)])
            pos, q = pos.copy(), q.copy()
            if f >= t0:
                u = span(f, t0, t1)
                k = smoother(clamp((u - 0.12) / 0.7))                    # across: starts once it is up, done before it lands
                up = math.sin(math.pi * clamp(u) ** 0.8)                  # up and down
                g = u ** 0.8
                z = lerp(pos.z, p["home"].z, smooth(u)) + hold * (math.sin(math.pi * g) ** 1.3 if 0 < g < 1 else 0)
                pos = Vector((lerp(pos.x, p["home"].x, k), lerp(pos.y, p["home"].y, k), z))
                drift = Quaternion(ax, sp * math.sin(math.pi * clamp(u / 0.8)) if u < 0.8 else 0)
                q = drift @ q.slerp(ident, smoother(clamp((u - 0.08) / 0.68)))
                if f >= t1: pos, q = p["home"].copy(), ident.copy()
            # the whole block is pressed as the seams close
            j = span(f, *JOIN); pos.z -= 0.0
            if prev and prev.dot(q) < 0: q.negate()
            prev = q.copy()
            o.location, o.rotation_quaternion = pos, q
            key(o, "location", f); key(o, "rotation_quaternion", f)
        sk = o.data.shape_keys.key_blocks["join"]
        for f in range(JOIN[0], JOIN[1] + 1):
            sk.value = smoother(span(f, *JOIN)); sk.keyframe_insert("value", frame=f)
        o.hide_render = False; key(o, "hide_render", 0); o.hide_render = True; key(o, "hide_render", JOIN[1])
        o.hide_viewport = False; key(o, "hide_viewport", 0); o.hide_viewport = True; key(o, "hide_viewport", JOIN[1])

    for ms, a, b, v0, v1 in ((ink_m + blue_m, JOIN[0] + 3, JOIN[1] - 1, 0, 1), ([MAIN_INK, MAIN_BLUE], JOIN[1], JOIN[1] + 34, 1, 0)):
        for m in ms:
            inp = m.node_tree.nodes["UNI"].inputs[0]
            for f in range(a, b + 1): inp.default_value = lerp(v0, v1, smooth(span(f, a, b))); inp.keyframe_insert("default_value", frame=f)

    # ---- the four tiles: appear as the seams close, then turn over one after another
    for i, name in enumerate(("top_l", "top_r", "blue", "stem")):
        o = bpy.data.objects[name]; base = o.location.copy()
        o.hide_render = True; key(o, "hide_render", 0); o.hide_render = False; key(o, "hide_render", JOIN[1])
        o.hide_viewport = True; key(o, "hide_viewport", 0); o.hide_viewport = False; key(o, "hide_viewport", JOIN[1])
        a = FLIP + i * 7; dur = 34; hh = (MARK[i][4] * S) / 2
        for f in range(JOIN[1], END + 1):
            u = span(f, a, a + dur); ang = math.pi * smoother(clamp(u * 1.04))
            lift = math.sin(math.pi * clamp(u)) ** 0.9 * (hh * 1.05 + 0.22)
            o.location = base + Vector((0, 0, lift)); o.rotation_quaternion = Quaternion((1, 0, 0), -ang)
            key(o, "location", f); key(o, "rotation_quaternion", f)

    # ---- the wordmark: navy letters by day, porcelain ones by night. Set as the page's logo is (.tl-logo
    # in tessel.css): 22px type, 10px to the right of a 24px mark, both centred on one line
    font = bpy.data.fonts.load(os.path.join(WORK, "fonts", "Geist-600.ttf"))
    EM = 22 * S
    TALL = 1.18                                                        # Blender's size is the font's whole box (yMax - yMin in its head table), not its em
    from fontTools_metrics import advances                             # written by the caller (see below)
    x = (24 + 10 - CX) * S
    for i, (ch, adv) in enumerate(advances):
        for night in (0, 1):
            cu = bpy.data.curves.new(f"L{i}{ch}{night}", "FONT"); cu.body = ch; cu.font = font; cu.size = EM * TALL
            cu.extrude = H / 2 - 0.02; cu.bevel_depth = 0.02; cu.bevel_resolution = 5; cu.offset = -0.014; cu.resolution_u = 24
            tmp = bpy.data.objects.new(cu.name, cu); coll.objects.link(tmp)
            me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(tmp)
            me.shade_smooth_by_angle(angle=math.radians(50)) if hasattr(me, "shade_smooth_by_angle") else me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
            me.materials.clear(); me.materials.append(white if night else glaze("ink_w", NAVY, NAVY, seed=0.9) if "ink_w" not in bpy.data.materials else bpy.data.materials["ink_w"])
            lo = bpy.data.objects.new(f"word_{i}_{night}", me); coll.objects.link(lo)
            yb = (CY - 19.8) * S                                         # the baseline
            up, dn = H / 2, -H / 2 - 0.03
            t0, t1 = WORD[0] + i * 3.2, WORD[0] + i * 3.2 + 24
            s0 = FLIP + 14 + i * 3.2
            for f in range(0, END + 1):
                if night: z = lerp(dn, up, out_cubic(span(f, s0 + 13, s0 + 37)))
                else: z = lerp(dn, up, out_cubic(span(f, t0, t1))) if f < s0 else lerp(up, dn, smooth(span(f, s0, s0 + 14)))
                lo.location = (x, yb, z)
                if f == 0 or f == END or (WORD[0] <= f): key(lo, "location", f)
        word_end = x + max(v.co.x for v in me.vertices); x += adv * EM

    # ---- light: a low window sun, the sky, and a softbox for the glaze to reflect
    def light(name, kind, loc, target, energy, color, **kw):
        ld = bpy.data.lights.new(name, kind); ld.energy = energy; ld.color = color
        for k, v in kw.items(): setattr(ld, k, v)
        lo = bpy.data.objects.new(name, ld); coll.objects.link(lo); lo.location = loc
        lo.rotation_mode = "QUATERNION"; lo.rotation_quaternion = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y"); return lo
    sun = light("sun", "SUN", (0, 0, 10), (0, 0, 0), 4.0, (1.0, 0.95, 0.88), angle=math.radians(1.3))
    soft = light("soft", "AREA", (-5.0, 9.0, 5.4), (2.0, 0, 0), 300, (0.93, 0.96, 1.0), shape="RECTANGLE", size=11, size_y=2.2)
    lamp = light("lamp", "AREA", (-12.0, 1.5, 11.5), (2.4, 0, 0), 0, (0.96, 0.975, 1.0), shape="DISK", size=2.0); lamp.data.spread = math.radians(50)
    rim = light("rim", "AREA", (12.5, 6.5, 3.4), (3.5, 0, 0), 0, (0.45, 0.58, 1.0), shape="RECTANGLE", size=6, size_y=2)
    # the window: a frame with one mullion and one transom between the sun and the wall, unseen itself
    bars = []
    def bar(x0, y0, x1, y1): b = len(bars) * 4; bars.append([(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)]); return b
    WL, WR, WB, WT, OUT, T = -8.6, 9.6, -3.9, 5.2, 40, 0.13        # the opening, seen in the shadow's own x and y
    for q in ((-OUT, WT, OUT, OUT), (-OUT, -OUT, OUT, WB), (-OUT, WB, WL, WT), (WR, WB, OUT, WT), (WL, -1.95 - T, WR, -1.95 + T), (-5.6 - T, WB, -5.6 + T, WT), (6.4 - T, WB, 6.4 + T, WT)): bar(*q)
    wm = bpy.data.meshes.new("window"); wm.from_pydata([v for q in bars for v in q], [], [tuple(range(k * 4, k * 4 + 4)) for k in range(len(bars))])
    win = bpy.data.objects.new("window", wm); coll.objects.link(win); win.rotation_mode = "QUATERNION"
    for at in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission"): setattr(win, at, False)
    w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = srgb("#C9D6EA")
    wn = w.node_tree; lp = wn.nodes.new("ShaderNodeLightPath"); wm_ = wn.nodes.new("ShaderNodeMix"); wm_.data_type = "RGBA"   # the glaze mirrors a darker room than the one lighting it
    wm_.inputs[6].default_value = srgb("#C9D6EA"); wm_.inputs[7].default_value = srgb("#39415A"); wn.links.new(lp.outputs["Is Glossy Ray"], wm_.inputs[0]); wn.links.new(wm_.outputs[2], bg.inputs[0])
    gmix = bpy.data.materials["plaster"].node_tree.nodes["GROUND"]
    for f in range(0, END + 1):
        nt_ = smoother(span(f, *NIGHT)); day = 1 - nt_
        # the sun crosses slowly through the film, then sets
        az = math.radians(lerp(142, 118, f / 300)) ; el = math.radians(lerp(lerp(24, 40, smooth(f / 230)), 8, smooth(span(f, NIGHT[0], NIGHT[1]))))
        d = Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
        sun.rotation_quaternion = (-d).to_track_quat("-Z", "Y"); key(sun, "rotation_quaternion", f)
        c = Vector((lerp(0.0, 3.4, smooth(span(f, 170, 235))) + lerp(-0.4, 0.4, f / END), lerp(0.25, -0.15, f / END), 0)); win.location = c + d * 14
        win.rotation_quaternion = Quaternion((1, 0, 0), math.pi / 2); win.scale = (1, math.tan(el) / math.sin(az), 1); key(win, "scale", f)
        key(win, "location", f); key(win, "rotation_quaternion", f)
        sun.data.energy = 4.0 * day ** 1.5; sun.data.keyframe_insert("energy", frame=f)
        soft.data.energy = lerp(lerp(300, 190, smooth(span(f, 180, 240))), 420, nt_); soft.data.keyframe_insert("energy", frame=f)
        lamp.data.energy = 500 * smooth(span(f, NIGHT[0] + 26, NIGHT[1] + 6)); lamp.data.keyframe_insert("energy", frame=f); rim.data.energy = 420 * nt_; rim.data.keyframe_insert("energy", frame=f)
        bg.inputs[1].default_value = lerp(0.5, 0.03, nt_); bg.inputs[1].keyframe_insert("default_value", frame=f)
        gmix.inputs[0].default_value = nt_; gmix.inputs[0].keyframe_insert("default_value", frame=f)

    # ---- camera: down among the tiles, then up and back to the lockup
    cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); coll.objects.link(cam); sc.camera = cam
    cam.rotation_mode = "QUATERNION"; cd.sensor_width = 36; cd.dof.use_dof = True; cd.clip_end = 200
    mid = ((1 - CX) * S + word_end) / 2
    print("LOCKUP", (1 - CX) * S, word_end, "mid", mid)
    #        frame  target               dist  az   elev  lens  fstop
    CAM = [(0,   (0.1, -0.2, 0.15), 4.6, -100, 17, 55, 0.35),
           (62,  (0.0, 0.0, 0.12),  5.0, -96, 24, 55, 0.4),
           (112, (0.0, 0.05, 0.6),  6.9, -92, 42, 55, 0.7),
           (170, (0.0, 0.0, 0.1),   6.6, -90, 62, 55, 1.2),
           (232, (mid, 0.02, 0.05), 21.2, -90, 66, 62, 2.0),
           (END, (mid, 0.02, 0.05), 20.2, -90, 66, 62, 2.0)]
    def cat(vals, ts, t):
        """monotone-ish hermite through the keys, flat at both ends"""
        for a in range(len(ts) - 1):
            if t <= ts[a + 1]: break
        def m(i):
            if i <= 0 or i >= len(ts) - 1: return 0
            s0 = (vals[i] - vals[i - 1]) / (ts[i] - ts[i - 1]); s1 = (vals[i + 1] - vals[i]) / (ts[i + 1] - ts[i])
            return 0 if s0 * s1 <= 0 else 2 * s0 * s1 / (s0 + s1)
        h_ = ts[a + 1] - ts[a]; u = (t - ts[a]) / h_; u2, u3 = u * u, u ** 3
        return (2 * u3 - 3 * u2 + 1) * vals[a] + (u3 - 2 * u2 + u) * h_ * m(a) + (-2 * u3 + 3 * u2) * vals[a + 1] + (u3 - u2) * h_ * m(a + 1)
    ts = [c[0] for c in CAM]
    for f in range(0, END + 1):
        g = lambda pick: cat([pick(c) for c in CAM], ts, f)
        tgt = Vector([g(lambda c, k=k: c[1][k]) for k in range(3)]); dist, az, el = g(lambda c: c[2]), math.radians(g(lambda c: c[3])), math.radians(g(lambda c: c[4]))
        pos = tgt + Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el))) * dist
        cam.location = pos; cam.rotation_quaternion = (tgt - pos).to_track_quat("-Z", "Y")
        key(cam, "location", f); key(cam, "rotation_quaternion", f)
        cd.lens = g(lambda c: c[5]); cd.keyframe_insert("lens", frame=f)
        cd.dof.focus_distance = dist; cd.dof.keyframe_insert("focus_distance", frame=f)
        cd.dof.aperture_fstop = g(lambda c: c[6]); cd.dof.keyframe_insert("aperture_fstop", frame=f)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, "film.blend"))
    print("SAVED")

def setup(width, samples, height=None):
    sc = bpy.context.scene; r = sc.render; r.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
    for d in pr.devices: d.use = d.type == "METAL"
    c = sc.cycles; c.device = "GPU"; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.02
    c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_use_gpu = True; c.denoising_prefilter = "ACCURATE"; c.max_bounces = 6; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6
    r.use_persistent_data = True; r.use_motion_blur = True; r.motion_blur_shutter = 0.45
    r.resolution_x = width; r.resolution_y = height or round(width * 9 / 16); r.resolution_percentage = 100
    r.image_settings.file_format = "PNG"; r.film_transparent = False
    sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.exposure = 0

def render(out, a, b, step=1, width=1920, samples=96):
    setup(width, samples); sc = bpy.context.scene; os.makedirs(out, exist_ok=True)
    import time
    for f in range(a, b + 1, step):
        path = os.path.join(out, f"{f:04d}.png")
        if os.path.exists(path): continue
        t = time.time(); sc.frame_set(f); r = sc.render; r.filepath = path; bpy.ops.render.render(write_still=True); print(f"FRAME {f} {time.time()-t:.1f}s", flush=True)

if __name__ != "__main__": pass          # brand_stills.py imports the parts above
elif argv[0] == "build":
    # how far each letter moves the next, in ems: Geist's advance and kerning, and the logo's -0.045em tracking
    import json, types
    mod = types.ModuleType("fontTools_metrics"); mod.advances = json.load(open(os.path.join(ROOT, "scripts", "tessel", "advances.json"))); sys.modules["fontTools_metrics"] = mod
    build()
elif argv[0] == "render":
    render(argv[1], int(argv[2]), int(argv[3]), *(int(v) for v in argv[4:]))
