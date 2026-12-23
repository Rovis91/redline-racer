# The organic shapes of "egee", modelled by script: rocks, olive trees, cypress, bush, fishing boat, statue, islanders.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/egee.py -- src/maps/egee/shapes-egee-blender.js
# Output: a generated .js (never edited by hand). Per shape: u = units per metre, then per zone z: vertices (Y up), shade per vertex in percent (contact shadow, ground included), triangles.
# The texture coordinates and the flat normals are made in the game (SHAPES.sculpt). Rules: docs/ART-STYLE.md "Common construction rules".
import bpy, bmesh, sys, json, random, math
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
out = sys.argv[sys.argv.index('--') + 1]; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); C = bpy.context

def obj(bm):
    me = bpy.data.meshes.new('o'); o = bpy.data.objects.new('o', me); C.collection.objects.link(o); bm.to_mesh(me); bm.free(); return o
def bake(o, *mods):
    for kind, k in mods:
        m = o.modifiers.new(kind, kind); [setattr(m, a, b) for a, b in k.items()]
    me = bpy.data.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; return o
def join(bms):
    bm = bmesh.new()
    for x in bms: me = bpy.data.meshes.new('t'); x.to_mesh(me); x.free(); bm.from_mesh(me)
    return bm
def fuse(bms, voxel, tris): # one skin over several volumes, brought down to `tris` triangles
    o = bake(obj(join(bms)), ('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('TRIANGULATE', {})); return bake(o, ('DECIMATE', dict(ratio=min(1, tris / len(o.data.polygons)))))
def ball(r, scale, at, amp=0, freq=1, seed=0, sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:
        v.co *= 1 + amp * noise.noise(v.co * freq + Vector((seed, 0, 0))); v.co = Vector(v.co[i] * scale[i] + at[i] for i in range(3))
    return bm
def tube(a, b, r0, r1, n=10):
    a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r0, radius2=r1, depth=(b - a).length)
    q = Vector((0, 0, 1)).rotation_difference(b - a); [setattr(v, 'co', q @ v.co + (a + b) / 2) for v in bm.verts]; return bm
def box(w, d, h, at, rz=0): # w along x, d along y, h up, `at` = centre
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); c, s = math.cos(rz), math.sin(rz)
    for v in bm.verts: x, y, z = v.co.x * w, v.co.y * d, v.co.z * h; v.co = Vector((x * c - y * s + at[0], x * s + y * c + at[1], z + at[2]))
    return bm
def bevel(bm, w=.04): return bake(obj(bm), ('BEVEL', dict(width=w, segments=1, limit_method='ANGLE', angle_limit=.6)), ('TRIANGULATE', {}))

def outcrop(seed, blocks): # a rock split along big planes: one main block and fallen ones, beds nearly horizontal. Then fitted into 1 x 1 x 1: the placement gives the real size
    rnd = random.Random(seed); bms = []
    for r, s, at, n in blocks:
        bm = ball(r, (1, 1, 1), (0, 0, 0), sub=2)
        for _ in range(n):
            d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.15, .55))).normalized() if rnd.random() < .75 else Vector((rnd.uniform(-.25, .25), rnd.uniform(-.25, .25), 1)).normalized()
            g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=d * r * rnd.uniform(.55, .82), plane_no=d, clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
        bmesh.ops.dissolve_limit(bm, angle_limit=.16, verts=bm.verts, edges=bm.edges)
        for v in bm.verts: v.co = Vector((v.co.x * s[0] + at[0], v.co.y * s[1] + at[1], max(-.1, v.co.z * s[2] + at[2])))
        bms.append(bm)
    bm = join(bms); lo = [min(v.co[i] for v in bm.verts) for i in range(3)]; hi = [max(v.co[i] for v in bm.verts) for i in range(3)]
    for v in bm.verts: v.co = Vector(((v.co.x - lo[0]) / (hi[0] - lo[0]) - .5, (v.co.y - lo[1]) / (hi[1] - lo[1]) - .5, -.05 if v.co.z < -.09 else max(0, v.co.z) / hi[2]))
    return bake(obj(bm), ('TRIANGULATE', {}))
def olive(seed, lobes, fine, bark=84): # a twisted trunk, one branch under each leaf mass
    rnd = random.Random(seed); k = (rnd.uniform(-.3, .3), rnd.uniform(-.25, .25)); fork = (k[0], k[1], 1.35)
    wood = [tube((0, 0, -.5), (k[0] * .2, k[1] * .2, .7), .44, .3), tube((k[0] * .2, k[1] * .2, .6), fork, .3, .26)]
    for r, at in lobes: mid = Vector(fork).lerp(Vector(at), .5) + Vector((rnd.uniform(-.15, .15), rnd.uniform(-.15, .15), -.12)); wood += [tube(fork, mid, .19, .13, 8), tube(mid, at, .13, .08, 6)]
    leaf = [bake(obj(ball(r, (1.15, 1.08, .72), at, .4, 1.1, seed + i * 7)), ('DECIMATE', dict(ratio=fine))) for i, (r, at) in enumerate(lobes)]
    return [('tronc', fuse(wood, .08, bark))] + [('leaf', l) for l in leaf]
def cypress(): # a flame of upright tufts
    rnd = random.Random(4); tufts = [ball(1, (.7, .7, 1.5), (0, 0, 2.3), .3, 1.3, 9), ball(1, (.95, .95, 3.4), (0, 0, 4.2), .3, 1.3, 2), ball(1, (.62, .62, 2.6), (.1, 0, 8.3), .3, 1.3, 5), ball(1, (.3, .3, 1.5), (0, .05, 11.1), .2, 1, 8)]
    for i in range(6): a = i * 1.05 + rnd.uniform(-.3, .3); tufts.append(ball(1, (.42, .42, 2), (math.cos(a) * .7, math.sin(a) * .7, 2.9 + i * .75), .2, 1.2, i))
    return [('leaf', fuse(tufts, .16, 130)), ('tronc', obj(tube((0, 0, -.8), (0, 0, 1.6), .3, .24, 6)))]
def bush(): return [('leaf', fuse([ball(.72, (1, 1, .75), (0, 0, .34), .35, 1.6, 1), ball(.5, (1, 1, .8), (.55, .2, .24), .35, 1.6, 2), ball(.46, (1, 1, .85), (-.4, -.45, .24), .35, 1.6, 3)], .09, 60))]
def boat(): # kaiki, 9 m, bow towards +X, origin at the waterline: hull drawn section by section, sheer rising to the stem, deck set below the gunwale
    ST = [(-4.4, .95, 1.05, -.35), (-3.3, 1.35, .92, -.55), (-1.4, 1.55, .85, -.6), (.8, 1.5, .92, -.6), (2.6, 1.1, 1.15, -.55), (3.9, .5, 1.5, -.35), (4.7, .06, 1.95, .5)] # x, half-width, gunwale, keel
    def shell(f0, f1, inner=0):
        bm = bmesh.new(); L = []
        for x, w, g, k in ST:
            pts = [(-w, g), (-w * .92, g * .55 + k * .1), (-w * .6, k * .7), (0, k), (w * .6, k * .7), (w * .92, g * .55 + k * .1), (w, g)]; L.append([bm.verts.new((x + (0 if x < 4 else (z - k) * .22), y, z)) for y, z in pts])
        for a, b in zip(L, L[1:]):
            for i in range(6): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        bm.faces.new(L[0]); bm.faces.new([v for v in reversed(L[-1])]); return bm
    hull = bake(obj(shell(0, 1)), ('SOLIDIFY', dict(thickness=.09)), ('TRIANGULATE', {}))
    deck = bmesh.new(); D = [[deck.verts.new((x, s * w * .94, g - .28)) for s in (-1, 1)] for x, w, g, k in ST[:-1]]
    for a, b in zip(D, D[1:]): deck.faces.new((a[0], b[0], b[1], a[1]))
    rail = [tube((a[0], s * (a[1] + .03), a[2]), (b[0] + (0 if b[0] < 4 else .3), s * (b[1] + .03), b[2]), .085, .085, 5) for a, b in zip(ST, ST[1:]) for s in (-1, 1)]
    cabin = bevel(join([box(2.1, 1.7, 1.55, (-1.9, 0, 1.35))]), .1); roof = bevel(join([box(2.6, 2.1, .16, (-1.85, 0, 2.2)), box(.5, .1, .5, (-.83, 0, 1.6))]), .05)
    gear = [tube((1, 0, .5), (.9, 0, 5.4), .1, .06, 6), tube((.95, 0, 1.9), (-1.2, 0, 3.9), .06, .05, 5), box(.2, 2.4, .12, (.2, 0, .72)), box(.2, 2, .12, (2.1, 0, .92))]
    lines = [tube((.9, 0, 5.3), (4.9, 0, 1.95), .025, .025, 3), tube((.9, 0, 5.3), (-4.4, 0, 1.05), .025, .025, 3)]
    glass = join([box(.05, 1.3, .5, (-.84, 0, 1.65)), box(1.3, 1.74, .45, (-1.9, 0, 1.65))])
    net = [ball(.5, (1.2, .9, .45), (-3.4, .1, .85), .3, 2, 3, 2)]
    return [('coque', hull), ('bois', obj(deck)), ('blanc', obj(join(rail))), ('blanc', cabin), ('bleu', roof), ('tronc', obj(join(gear + lines))), ('verre', obj(glass)), ('filet', bake(obj(join(net)), ('DECIMATE', dict(ratio=.2))))]
def statue(): # a draped kore, weight on one leg, one arm raised with a cup; 1.9 m, on a stepped plinth 1.5 m high
    P = [ball(.17, (1, .95, 1.2), (.03, .02, 2.02)), tube((.02, 0, 1.6), (.03, .01, 1.9), .085, .08), ball(.25, (1.25, .8, 1.1), (0, 0, 1.42)), ball(.2, (1.2, .85, 1), (.02, 0, 1.1)), ball(.23, (1.15, .9, .9), (.05, 0, .9)),
         tube((.3, 0, 1.55), (.47, .06, 1.22), .085, .07), tube((.47, .06, 1.22), (.33, .3, 1.02), .07, .055), tube((-.29, 0, 1.58), (-.52, .1, 1.72), .085, .07), tube((-.52, .1, 1.72), (-.5, .2, 2.08), .065, .05), tube((-.5, .2, 2.06), (-.5, .2, 2.2), .05, .13),
         tube((.12, 0, .9), (.13, .02, 0), .16, .14), tube((-.08, .04, .9), (-.17, .14, 0), .15, .13), ball(.19, (1.05, 1.1, .75), (.03, -.05, 2.1))]
    for i in range(9): a = -2.4 + i * .6; P.append(tube((.02 + math.cos(a) * .25, math.sin(a) * .2, 1.0), (math.cos(a) * .34, math.sin(a) * .28, -.02), .05, .075, 6))
    P.append(tube((-.27, -.12, 1.62), (.27, .16, .98), .085, .1, 8)); s = fuse(P, .03, 640)
    for v in s.data.vertices: v.co = Vector((-v.co.y, v.co.x, v.co.z + 1.5)) # its front towards +X
    return [('marbre', s), ('pierre', bevel(join([box(1.7, 1.7, .9, (0, 0, .05)), box(1.15, 1.15, .85, (0, 0, .85)), box(1.35, 1.35, .22, (0, 0, 1.39))]), .05))]
def person(pose): # 1.75 m, front towards +X. Head, shoulders and arms apart at 20 m; pose: 0 standing, hand on the hip; 1 seated on a 0.46 m chair; 2 waving
    sit = pose == 1; z = -.36 if sit else 0; hip = .9 + z # everything above the hip comes down on the chair
    legs = [t for s in (-1, 1) for t in ([tube((0, s * .1, hip), (.42, s * .13, .5), .095, .08), tube((.42, s * .13, .52), (.4, s * .14, .06), .075, .055)] if sit else [tube((0, s * .1, hip + .02), (.02, s * .13, .5), .1, .08), tube((.02, s * .13, .52), (0, s * .15, .06), .08, .06)])]
    top = [ball(.2, (.8, 1.05, 1.1), (0, 0, 1.3 + z)), ball(.17, (.85, 1.05, .9), (0, 0, 1.03 + z)), ball(.13, (.8, 1.7, .7), (0, 0, 1.43 + z))]; skin = [ball(.125, (1, .92, 1.15), (.02, 0, 1.63 + z)), tube((0, 0, 1.45 + z), (.01, 0, 1.56 + z), .055, .055)]
    A = {0: [((0, .25, 1.42), (-.05, .46, 1.16), (.08, .2, 1.0)), ((0, -.25, 1.42), (.02, -.34, 1.13), (.06, -.33, .86))], 1: [((0, .25, 1.42), (.12, .36, 1.17), (.36, .22, 1.1)), ((0, -.25, 1.42), (.1, -.34, 1.16), (.34, -.16, 1.08))], 2: [((0, .25, 1.43), (.05, .5, 1.6), (.08, .44, 1.92)), ((0, -.25, 1.42), (.02, -.34, 1.13), (.06, -.33, .86))]}[pose]
    for a, b, c in A: a, b, c = [(x, y, h + z) for x, y, h in (a, b, c)]; top.append(tube(a, b, .07, .055, 7)); skin += [tube(b, c, .05, .04, 7), ball(.055, (1, 1, 1), c)]
    shoes = [box(.27, .11, .09, ((.44 if sit else .04), s * .145, .045)) for s in (-1, 1)]
    hat = [tube((.02, 0, 1.69 + z), (.02, 0, 1.71 + z), .21, .21, 9), tube((.02, 0, 1.7 + z), (.01, 0, 1.82 + z), .13, .11, 9)]
    return [('pantalon', fuse(legs, .03, 90)), ('chemise', fuse(top, .03, 130)), ('peau', fuse(skin, .026, 120)), ('noir', obj(join(shoes))), ('chaume', obj(join(hat)))]

def goat(): # 1.2 m, head towards +X, horns swept back, beard
    body = [ball(.27, (1.55, .8, .95), (0, 0, .72), .12, 3, 1, 2), ball(.2, (1, .85, 1.1), (.34, 0, .78), 0, 1, 0, 2), tube((.4, 0, .82), (.6, 0, 1.12), .13, .085, 7), tube((.55, 0, 1.17), (.82, 0, 1.04), .1, .055, 7), tube((-.38, 0, .85), (-.52, 0, .98), .05, .03, 5)]
    body += [t for x in (-.3, .32) for s in (-1, 1) for t in (tube((x, s * .12, .65), (x - .02, s * .13, .34), .085, .05, 6), tube((x - .02, s * .13, .36), (x + .01, s * .13, 0), .045, .04, 6))] + [tube((.56, s * .07, 1.18), (.5, s * .24, 1.13), .045, .025, 5) for s in (-1, 1)]
    horn = [t for s in (-1, 1) for t in (tube((.58, s * .045, 1.22), (.48, s * .07, 1.42), .035, .028, 5), tube((.48, s * .07, 1.42), (.32, s * .1, 1.46), .028, .008, 5))] + [tube((.76, 0, 1.02), (.74, 0, .88), .035, .01, 5)]
    return [('poil', fuse(body, .035, 230)), ('tronc', obj(join(horn)))]
def wheel(x, y, z, r, w, n=12): return tube((x, y - w / 2, z), (x, y + w / 2, z), r, r, n)
def scooter(): # 1.75 m, nose towards +X
    shell = [ball(.3, (1.35, .62, .85), (-.48, 0, .58), 0, 1, 0, 2), tube((-.2, 0, .3), (.42, 0, .3), .1, .1, 6), box(.62, .34, .07, (.1, 0, .27)), tube((.4, 0, .3), (.55, 0, .98), .13, .08, 8), box(.07, .44, .55, (.43, 0, .58)), ball(.17, (1.2, .55, .7), (.66, 0, .48), 0, 1, 0, 2)]
    dark = [wheel(.68, 0, .23, .23, .1), wheel(-.6, 0, .23, .23, .11), box(.62, .28, .1, (-.42, 0, .87)), tube((.52, -.33, 1.05), (.52, .33, 1.05), .028, .028, 5), box(.03, .16, .1, (.42, .32, 1.17))]
    return [('coque', fuse(shell, .035, 200)), ('noir', obj(join(dark))), ('blanc', obj(join([ball(.09, (.7, 1, 1), (.6, 0, 1.0), 0, 1, 0, 1), wheel(.68, 0, .23, .11, .13, 8), wheel(-.6, 0, .23, .11, .14, 8)])))]
def pickup(): # 4.6 m, nose towards +Y before the export (+Z of the game is -Y here)
    def prof(P, w0, w1): # an extruded side profile: points (along, up), half-widths at the sill and at the roof
        bm = bmesh.new(); hi = max(p[1] for p in P); lo = min(p[1] for p in P); S = [[bm.verts.new((s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), -y, z)) for y, z in P] for s in (-1, 1)]
        for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
        bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
    body = bevel(join([prof([(-2.3, .42), (2.22, .42), (2.3, .62), (2.24, .92), (1.35, 1.06), (-.35, 1.06), (-.35, .8), (-2.3, .8)], .9, .86), box(.09, 1.95, .42, (.84, 1.32, .98)), box(.09, 1.95, .42, (-.84, 1.32, .98)), box(1.76, .09, .42, (0, 2.26, .98))]), .05)
    cab = bevel(prof([(-.38, 1.0), (1.3, 1.02), (.82, 1.72), (-.28, 1.74)], .84, .68), .06)
    glass = [prof([(-.2, 1.12), (.42, 1.12), (.42, 1.62), (-.14, 1.62)], .845, .725), prof([(.5, 1.12), (1.02, 1.12), (.72, 1.62), (.5, 1.62)], .845, .725)]
    front = bmesh.new(); front.faces.new([front.verts.new(v) for v in ((-.68, -1.21, 1.18), (.68, -1.21, 1.18), (.6, -.915, 1.62), (-.6, -.915, 1.62))]); back = bmesh.new(); back.faces.new([back.verts.new(v) for v in ((.66, .372, 1.2), (-.66, .372, 1.2), (-.6, .31, 1.6), (.6, .31, 1.6))]) # panes, just out of the cab
    tyre = lambda y, s: tube((s * .74, y, .36), (s * .96, y, .36), .36, .36, 12)
    dark = [tyre(y, s) for y in (-1.45, 1.4) for s in (-1, 1)] + [box(1.8, .12, .16, (0, -2.32, .52)), box(1.3, .05, .2, (0, -2.29, .76))]; pale = [tube((s * .955, y, .36), (s * .985, y, .36), .19, .19, 8) for y in (-1.45, 1.4) for s in (-1, 1)] + [tube((s * .68, -2.27, .78), (s * .68, -2.33, .78), .11, .11, 8) for s in (-1, 1)]
    return [('coque', body), ('coque', cab), ('verre', obj(join(glass + [front, back]))), ('noir', obj(join(dark))), ('blanc', obj(join(pale))), ('bois', bevel(join([box(.8, .8, .5, (.3, .9, 1.1)), box(.7, .6, .42, (-.4, 1.65, 1.05))]), .04))]
def dinghy(): # turned over on the quay, 3.6 m along Z of the game: keel, ribs of the hull, a stern bench showing
    bm = bmesh.new(); L = []
    for y, w, h in [(-1.8, .55, .5), (-1.2, .72, .6), (0, .8, .64), (1, .62, .6), (1.6, .3, .48), (1.85, .04, .3)]: L.append([bm.verts.new((x * w, y, z * h + .02)) for x, z in ((-1, 0), (-.93, .45), (-.6, .85), (0, 1), (.6, .85), (.93, .45), (1, 0))])
    for a, b in zip(L, L[1:]):
        for i in range(6): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bm.faces.new(L[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return [('coque', bake(obj(bm), ('TRIANGULATE', {}))), ('blanc', obj(join([tube((0, -1.8, .54), (0, 1.1, .64), .05, .05, 5), tube((0, 1.1, .64), (0, 1.85, .33), .05, .04, 5)] + [tube((s * .57, -1.78, .06), (s * .82, 0, .06), .05, .05, 5) for s in (-1, 1)] + [tube((s * .82, 0, .06), (s * .3, 1.6, .06), .05, .05, 5) for s in (-1, 1)])))]

MAIN = [(1, (1.3, 1, 1), (0, 0, .45), 14), (.55, (1.2, 1, .9), (1.2, -.5, .2), 9), (.42, (1, 1.2, .8), (-1.1, -.6, .14), 8)]; LONG = [(1, (1.1, 1.5, .8), (0, .5, .3), 13), (.8, (1, 1.2, 1.15), (.2, -1, .4), 12), (.45, (1.1, 1, .8), (-1, .1, .14), 8)]
TALL = [(1, (.9, 1, 1.5), (0, 0, .7), 14), (.75, (1, .9, 1), (.75, .5, .3), 10), (.5, (1, 1, .8), (-.7, -.6, .15), 8)]; FLAT = [(1, (1.4, 1.2, .6), (0, 0, .2), 12), (.7, (1.2, 1, .7), (.3, .2, .6), 10)]
L0 = [(1.7, (0, 0, 4.1)), (1.25, (1.55, .2, 3.35)), (1.3, (-1.45, .4, 3.4)), (1.1, (.1, -1.45, 3.2))]; L1 = [(1.5, (.5, .1, 4.0)), (1.45, (-1.3, -.3, 3.3)), (1.15, (1.75, -.5, 3.1)), (1.1, (.2, 1.5, 3.3))]
SETS = {'rock0': [('roche', outcrop(3, MAIN))], 'rock1': [('roche', outcrop(11, LONG))], 'rock2': [('roche', outcrop(5, TALL))], 'rock3': [('roche', outcrop(8, FLAT))], 'stone': [('roche', outcrop(2, MAIN[:1]))],
    'olive0': olive(1, L0, .12), 'olive1': olive(5, L1, .12), 'olive2': olive(1, L0, .035, 16), 'cypress': cypress(), 'bush': bush(), 'boat': boat(), 'statue': statue(), 'person0': person(0), 'person1': person(1), 'person2': person(2), 'goat': goat(), 'scooter': scooter(), 'pickup': pickup(), 'dinghy': dinghy()}
js = {}; total = 0
for name, parts in SETS.items():
    V, F = [], []
    for _, o in parts: k = len(V); o.data.calc_loop_triangles(); V += [v.co.copy() for v in o.data.vertices]; F += [[k + i for i in t.vertices] for t in o.data.loop_triangles]
    bvh = BVHTree.FromPolygons(V, F); Z = {}; size = max(max(v[i] for v in V) - min(v[i] for v in V) for i in range(3)); reach = size * .3; unit = 1000 if name.startswith('rock') or name == 'stone' else 100
    for z, o in parts:
        q = Z.setdefault(z, {'v': [], 's': [], 'f': []}); base = len(q['s'])
        for v in o.data.vertices:
            hit = 0
            for _ in range(48):
                d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(); d = d if d.dot(v.normal) > 0 else -d
                if bvh.ray_cast(v.co + v.normal * size * .008, d, reach)[0] or (d.z < 0 and v.co.z / -d.z < reach): hit += 1
            q['s'].append(round(115 - 60 * hit / 48)); q['v'] += [round(a * unit) for a in (v.co.x, v.co.z, -v.co.y)]
        for t in o.data.loop_triangles: q['f'] += [base + i for i in t.vertices]
    js[name] = {'u': unit, 'z': Z}; n = {z: len(q['f']) // 3 for z, q in Z.items()}; total += sum(n.values()); print(name, sum(n.values()), n)
open(out, 'w', newline='\n').write('// Generated by tools/blender/egee.py (Blender ' + bpy.app.version_string + '): do not edit. The shapes that use it are in shapes-egee-sculpt.js\nwindow.EGEE_MODELS = ' + json.dumps(js, separators=(',', ':')) + ';\n')
print('TOTAL', total)
