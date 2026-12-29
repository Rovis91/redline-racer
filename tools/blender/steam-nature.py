# The nature of "steam" (Indian Steam): trees of the plantations and of the humid hill forest, bamboo, ferns, bushes, rocks, the gorge outcrop, the waterfall, the forested hills and the snowy range. The tea (bush, rows, terraces) is in code: shapes-steam-nature.js.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/steam-nature.py -- src/maps/steam/shapes-steam-nature-blender.js
# Blender axes: Z up, the front of a shape towards -Y (+Z of the game). A name in ...Far = the same silhouette with few faces.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

TAU = math.tau
def tri(*bms): return bake(obj(join(list(bms))), ('TRIANGULATE', {}))
def thin(o, n): o = bake(o, ('TRIANGULATE', {})); return bake(o, ('DECIMATE', dict(ratio=min(1, n / len(o.data.polygons)))), ('TRIANGULATE', {}))
def stem(P, n=5, tip=False): # one skin along [(x, y, z, radius), ...], open at the foot; tip: closed in a point
    bm = bmesh.new(); R = []
    for i, p in enumerate(P):
        d = (Vector(P[min(i + 1, len(P) - 1)][:3]) - Vector(P[max(i - 1, 0)][:3])).normalized(); q = Vector((0, 0, 1)).rotation_difference(d)
        R.append([bm.verts.new(Vector(p[:3]))] * n if tip and i == len(P) - 1 else [bm.verts.new(Vector(p[:3]) + q @ Vector((math.cos(k / n * TAU) * p[3], math.sin(k / n * TAU) * p[3], 0))) for k in range(n)])
    for a, b in zip(R, R[1:]):
        for k in range(n): j = (k + 1) % n; bm.faces.new([a[k], a[j], b[j], b[k]] if b[k] is not b[j] else [a[k], a[j], b[k]])
    return bm
def mass(r, at, s, seed, n=40, amp=.45): # a faceted leaf mass: lumpy above, flatter below
    if n <= 20: bm = ball(r, (1, 1, 1), (0, 0, 0), amp, 1.4 / r, seed * 3.7, 0)
    else: bm = ball(r, (1, 1, 1), (0, 0, 0), amp * 1.15, 1.3 / r, seed * 3.7, 2)
    for v in bm.verts: z = v.co.z; v.co = Vector((v.co.x * s[0] + at[0], v.co.y * s[1] + at[1], (z if z > -.35 * r else -.35 * r + (z + .35 * r) * .3) * s[2] + at[2]))
    return tri(bm) if n <= 20 else thin(obj(bm), n)
def bent(o, s=1, at=(0, 0, 0), turn=0): # a copy of the parts [(zone, object)], scaled, turned and moved
    out = []; c, q = math.cos(turn), math.sin(turn)
    for z, a in o:
        me = a.data.copy(); b = bpy.data.objects.new('c', me); C.collection.objects.link(b); out.append((z, b))
        for v in me.vertices: x, y, h = v.co * s; v.co = Vector((x * c - y * q + at[0], x * q + y * c + at[1], h + at[2]))
        me.update()
    return out
def split(o, zone): # the faces of an object shared out between zones: zone(normal, centre)
    Z = {}
    for p in o.data.polygons: Z.setdefault(zone(p.normal, p.center), []).append(p.index)
    out = []
    for z, keep in sorted(Z.items()): bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); k = set(keep); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in k], context='FACES'); out.append((z, obj(bm)))
    return out

# ---------- trees ----------
def broad(seed, H, fork, r0, lobes, far, s=(1.1, 1.1, .72), n=34): # trunk forked at `fork`, one branch under each mass; lobes: (angle, distance, height, radius), dark ones first
    rnd = random.Random(seed); k = (rnd.uniform(-.06, .06) * H, rnd.uniform(-.06, .06) * H); top = (k[0], k[1], fork)
    if far: wood = [stem([(0, 0, -.6, r0 * 1.1), (*top, r0 * .6), (k[0], k[1], H * .8, r0 * .3)], 4)]
    else: wood = [stem([(0, 0, -.6, r0 * 1.7), (0, 0, r0 * 1.6, r0), (k[0] * .7, k[1] * .4, fork * .6, r0 * .8), (*top, r0 * .72)], 6)]
    out = []; L = lobes if not far else [(a, d * .92, h, r * 1.22) for a, d, h, r in (lobes[:1] + lobes[2::2])]
    for i, (a, d, h, r) in enumerate(L):
        x, y = k[0] + math.cos(a) * d, k[1] + math.sin(a) * d
        if not far: wood.append(stem([(k[0], k[1], fork - r0 * .8, r0 * .5), (k[0] + (x - k[0]) * .55, k[1] + (y - k[1]) * .55, fork + (h - fork) * .5, r0 * .36), (x, y, h, r0 * .14)], 4))
        out.append(('leaf' if h > sum(q[2] for q in L) / len(L) - .02 * H and (far or s[2] < .9 or i % 4 != 3) else 'leafDark', mass(r, (x, y, h), s, seed + i * 5, 20 if far else n)))
    return [('bark', tri(*wood))] + out
def shade(k, far): # light tree over the tea: a bare slim trunk, open flat storeys
    H, fork, r0, L = [(9.2, 4.6, .24, [(.4, 2.5, 6.3, 1.5), (2.5, 2.7, 6.9, 1.7), (4.4, 2.6, 6.6, 1.55), (5.6, 1.7, 8.0, 1.6), (1.6, 1.1, 8.3, 1.75)]),
        (7.4, 3.2, .2, [(3.4, 2.4, 4.9, 1.4), (.2, 2.5, 5.5, 1.6), (1.7, 1.9, 6.1, 1.4), (4.9, 1.2, 6.5, 1.5)]),
        (10.2, 5.6, .27, [(1.2, 2.2, 6.7, 1.25), (3.3, 3.2, 7.6, 1.75), (5.3, 2.6, 7.9, 1.6), (.2, 2.3, 8.7, 1.7), (2.4, .7, 9.3, 1.6)])][k]
    return broad(31 + k * 11, H, fork, r0, L, far, (1.25, 1.2, .74), 34)
def chestnut(k, far): # a dense dome of masses down to a third of its height
    H, fork, r0, L = [(14, 4.2, .5, [(.3, 3.4, 5.9, 2.5), (2.2, 3.5, 6.4, 2.7), (4.3, 3.4, 6.1, 2.6), (1.2, 2.9, 8.6, 2.8), (3.3, 2.8, 9.2, 2.8), (5.4, 2.7, 8.8, 2.8), (0, .4, 11.5, 2.7)]),
        (12.2, 3.2, .46, [(1.0, 3.6, 5.0, 2.6), (3.1, 3.8, 5.3, 2.7), (5.2, 3.6, 5.2, 2.6), (2.0, 2.4, 7.5, 2.8), (4.2, 2.5, 7.8, 2.8), (0, 2.2, 8.4, 2.7), (2, .3, 10.2, 2.3)]),
        (16, 6.0, .55, [(2.7, 3.2, 7.4, 2.4), (.2, 3.6, 8.2, 2.7), (4.5, 3.2, 8.7, 2.5), (1.5, 2.6, 10.4, 2.9), (3.6, 2.6, 11.0, 2.8), (5.6, 2.2, 11.1, 2.7), (.8, .5, 13.5, 2.6)])][k]
    return broad(71 + k * 13, H, fork, r0, L, far, (1.15, 1.15, .95), 28)
def cedar(far): # tall Darjeeling cedar, 20 m: a narrow cone of ragged tiers
    rnd = random.Random(5); H = 20.5; n, T = (6, 5) if far else (9, 10); L, D = [], []
    for i in range(T):
        t = i / (T - 1); z0 = 2.6 + (H - 5.4) * t ** .92; hgt = (6.2 if far else 3.9) * (1 - .32 * t); r = (3.3 if far else 3.15) * (1 - t) ** .8 + .72; a0 = rnd.uniform(0, TAU); bm = bmesh.new(); cx, cy = rnd.uniform(-.2, .2), rnd.uniform(-.2, .2)
        top = bm.verts.new((cx * .3, cy * .3, min(H, z0 + hgt))); R = []
        for k in range(n): a = a0 + k / n * TAU; q = r * (1.12 if k % 2 else .78 if not far else .92) * rnd.uniform(.92, 1.08); R.append(bm.verts.new((cx + math.cos(a) * q, cy + math.sin(a) * q, z0 - (.5 if k % 2 else 0) + rnd.uniform(-.25, .25))))
        low = bm.verts.new((0, 0, z0 + hgt * .28))
        for k in range(n): j = (k + 1) % n; bm.faces.new((R[k], R[j], top)); bm.faces.new((R[j], R[k], low))
        (L if i % 4 == 2 else D).append(bm)
    return [('bark', tri(stem([(0, 0, -.6, .62), (0, 0, 1, .42), (0, 0, 6, .3)], 4 if far else 6))), ('leafDark', tri(*D)), ('leaf', tri(*L))]
def rhododendron(far): # several leaning stems, dark leaves, heavy red-pink trusses on the outer faces
    rnd = random.Random(9); L = [(.2, 1.35, 2.5, 1.15), (2.3, 1.4, 2.7, 1.2), (4.3, 1.35, 2.4, 1.15), (1.2, .8, 3.8, 1.15), (3.8, .6, 4.1, 1.05)]; L = [(a, d, h, r * 1.2) for a, d, h, r in (L[0], L[1], L[4], L[2])] if far else L; wood, out, fl = [], [], []
    for i, (a, d, h, r) in enumerate(L):
        x, y = math.cos(a) * d, math.sin(a) * d; m = mass(r, (x, y, h), (1.1, 1.1, .85), 40 + i, 20); out.append(('leafDark', m))
        if not far or i < 2: wood.append(stem([(x * .12, y * .12, -.4, .16), (x * .5, y * .5 + .1, h * .5, .1), (x, y, h, .05)], 4 if not far else 3))
        P = sorted((p for p in m.data.polygons if p.normal.z > -.15 and p.center.x * x + p.center.y * y + p.normal.z > 0), key=lambda p: rnd.random())[:3 if far else 4]
        for p in P: fl.append(blossom(p.center + p.normal * .06, (.52 if far else .4) * rnd.uniform(.85, 1.25), rnd.uniform(0, 2)))
    return [('bark', tri(*wood))] + out + [('flower', tri(*fl))]
def blossom(at, r, turn): # a truss of flowers: an octahedron on its side
    bm = bmesh.new(); V = [bm.verts.new((at[0] + math.cos(turn + k * TAU / 4) * r, at[1] + math.sin(turn + k * TAU / 4) * r, at[2])) for k in range(4)]; a, b = [bm.verts.new((at[0], at[1], at[2] + s * r * .85)) for s in (1, -1)]
    for k in range(4): bm.faces.new((V[k], V[(k + 1) % 4], a)); bm.faces.new((V[(k + 1) % 4], V[k], b))
    return bm
def bamboo(far): # 9 m clump: canes that lean out and bow over, plumes of leaves along their upper half
    rnd = random.Random(3); n = 4 if far else 9; canes, L, D = [], [], []
    for i in range(n):
        a = i / n * TAU + rnd.uniform(-.25, .25); d = rnd.uniform(.25, .9); H = 9 if i == 1 else rnd.uniform(6.8, 8.8); out = rnd.uniform(.8, 1.9); c, s = math.cos(a), math.sin(a)
        P = lambda t: (c * (d + out * t ** 2.4 * 1.5), s * (d + out * t ** 2.4 * 1.5), H * (t - .12 * t ** 4) / .88)
        canes.append(stem([(*P(0), .13), (*P(.55), .1), (*P(1), .03)] if not far else [(*P(0), .16), (*P(.8), .06)], 3))
        for j, t in enumerate((.62, .8, .96) if not far else (.6, .92)):
            x, y, z = P(t); w = (1.7 if far else 1.1) * rnd.uniform(.85, 1.2) * (1.05 - .3 * abs(t - .75)); b = a + (j - 1) * .9; q = (x + math.cos(b) * w * 1.5, y + math.sin(b) * w * 1.5, z - w * rnd.uniform(.7, 1.1)); e = (-math.sin(b) * w * .62, math.cos(b) * w * .62)
            bm = bmesh.new(); mid = ((x * .55 + q[0] * .45), (y * .55 + q[1] * .45), (z * .55 + q[2] * .45)); T, B, U, l, r = [bm.verts.new(p) for p in ((x - math.cos(b) * w * .35, y - math.sin(b) * w * .35, z + w * .15), q, (mid[0], mid[1], mid[2] + w * .6), (mid[0] - e[0], mid[1] - e[1], mid[2] - w * .1), (mid[0] + e[0], mid[1] + e[1], mid[2] - w * .1))]
            for f in ((T, l, U), (U, l, B), (U, B, r), (T, U, r), (T, r, l), (l, r, B)): bm.faces.new(f)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); (L if (i + j) % 3 else D).append(bm)
    return [('grass', tri(*canes)), ('leaf', tri(*L)), ('leafDark', tri(*D))]
def frond(at, a, ln, up, droop, w, seg, teeth=0): # an arched leaf with a folded back, closed underneath; teeth: its edge goes in and out
    c, s = math.cos(a), math.sin(a); bm = bmesh.new(); R = []
    for i in range(seg + 1):
        t = i / seg; r = ln * t * (1 - .12 * t); z = at[2] + ln * (up * t - droop * t * t); e = w * math.sin(math.pi * min(1, .12 + .8 * t)) * ((.62 if i % 2 == 0 else 1.15) if teeth else 1)
        x, y = at[0] + c * r, at[1] + s * r
        R.append([bm.verts.new((x, y, z))] * 3 if i == seg else [bm.verts.new(p) for p in ((x - s * -e, y + c * -e, z - e * .45), (x - s * e, y + c * e, z - e * .45), (x, y, z + .02 + e * .1))])
    for p, q in zip(R, R[1:]):
        for k in range(3): j = (k + 1) % 3; bm.faces.new((p[k], p[j], q[j], q[k]) if q[k] is not q[j] else (p[k], p[j], q[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def treefern(far): # 4 m: a dark fibrous trunk, a wide umbrella of arched fronds
    rnd = random.Random(4); n = 6 if far else 10; top = (.12, .05, 3.45)
    F = [frond(top, i / n * TAU + rnd.uniform(-.15, .15), rnd.uniform(2.1, 2.5), .95 if i % 2 else .62, .98, .44 if not far else .55, 5 if not far else 2, not far) for i in range(n)]
    return [('bark', tri(stem([(0, 0, -.4, .28), (.02, 0, .9, .14), (*top, .16)], 3 if far else 6))), ('leaf', tri(*F[::2])), ('leafDark' if far else 'tea', tri(*F[1::2]))]
def fern(): rnd = random.Random(6); return [('leaf', tri(*[frond((0, 0, .04), i / 6 * TAU + rnd.uniform(-.2, .2), rnd.uniform(.72, .95), 1.75 if i % 2 else 1.3, 1.42, .17, 2) for i in range(6)]))]
def bush(k): # 1.6 to 2 m wide; 1 = dark, with a few flowers
    if k == 0: return [('leaf', mass(.75, (.15, .1, .46), (1.1, 1, .85), 3, 20)), ('leafDark', mass(.55, (-.55, -.25, .28), (1.1, 1, .85), 8, 20)), ('leafDark', mass(.45, (.35, -.62, .2), (1.1, 1, .8), 5, 20))]
    return [('leafDark', mass(.85, (0, .1, .5), (1.05, .95, .95), 12, 20)), ('leaf', mass(.5, (.6, -.35, .26), (1.1, 1, .85), 14, 20))] + [('flower', tri(*[blossom(p, r, r * 9) for p, r in (((-.35, -.5, .8), .17), ((.3, -.3, 1.05), .15))]))]
def tuft(): # four three-sided blades
    return [('grass', tri(*[stem([(c * .08, s * .08, -.05, .07), (c * o, s * o, h, 0)], 3, True) for c, s, o, h in ((1, .2, .34, .62), (-.5, .9, .3, .74), (-.7, -.7, .36, .55), (.4, -.9, .22, .68))]))]
def grove(far): # 20 x 14 x 12 m, ready for the middle distance: a dark mass with trunks at its edge, tops of unequal height
    if far: T = [(chestnut(0, 1), .82, (-5, .6, 0), 0), (chestnut(2, 1), .74, (4.6, 1, 0), 1.9), (cedar(1), .56, (0, 2.8, 0), 0), (shade(0, 1), .9, (.2, -2.8, 0), 2)]
    else: T = [(chestnut(0, 0), .82, (-5, 1, 0), 0), (chestnut(1, 1), .82, (.3, -1.6, 0), 2), (chestnut(2, 0), .74, (5, .8, 0), 1), (cedar(1), .57, (-.8, 3.6, 0), 0), (cedar(1), .47, (7.3, 3.7, 0), 2), (shade(1, 1), .95, (-7.2, -3, 0), 1), (rhododendron(1), .9, (3.7, -4.6, 0), 0)] + [(bush(i % 2), 1.6, (x, y, 0), i) for i, (x, y) in enumerate(((-3.6, -4.8), (7.4, -3.9), (.2, -5.2)))]
    return [p for t in T for p in bent(*t)]

# ---------- rocks ----------
def crag(seed, w, d, h, at, cuts=7, lean=0): # a block of w x d x h standing at `at`, split along big near-vertical planes, its top broken
    rnd = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    for i in range(cuts):
        a = rnd.uniform(0, TAU); n = Vector((math.cos(a), math.sin(a), rnd.uniform(.05, .45) if i % 3 else rnd.uniform(.9, 1.8))).normalized(); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * rnd.uniform(.66, .98), plane_no=n, clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
    hi = max(v.co.z for v in bm.verts)
    for v in bm.verts: z = (v.co.z + 1) / (hi + 1); v.co = Vector((v.co.x * w / 2 + at[0] + lean * z * h, v.co.y * d / 2 + at[1], at[2] + z * h))
    bmesh.ops.dissolve_limit(bm, angle_limit=.05, verts=bm.verts, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def tooth(cuts): return tri(crag(5, .82, .95, 1.05, (-.1, .05, -.05), cuts), crag(16, .5, .48, .5, (.26, -.3, -.05), cuts - 2)) # a standing slab in 1 x 1 x 1, a piece fallen at its foot
def mossy(o, low=2.5): return split(o, lambda n, c: 'grass' if n.z > .8 and c.z > low else 'stoneGrey' if n.x < -.55 else 'rock')
def cliff(far): # outcrop of the gorge, 45 x 24 x 18 m: slabs stepping up from both ends, turf on the ledges, bushes in the joints
    B = [(1, 17, 15, 19, (-2, 2.5, -1), 9, .02), (2, 15, 14, 15.5, (9.5, 3, -1), 8, 0), (3, 14, 13, 14.5, (-13, 3, -1), 8, .03), (4, 11, 11, 10, (17, 1, -1), 7, 0), (5, 10, 10, 8.5, (-17.6, -1, -1), 7, 0), (6, 11, 9, 11.5, (4, -5.5, -1), 7, .02), (7, 9, 8, 8, (-7, -6.4, -1), 7, 0), (8, 7, 6, 4.5, (13, -7, -1), 6, 0), (9, 5, 5, 3.6, (-1.6, -9.4, -1), 6, 0)]
    out = mossy(tri(*[crag(20 + s, w, d, h, at, c + 5 if not far else 5, l) for s, w, d, h, at, c, l in (B[:7] if far else B)]))
    V = [(2.1, (-4, 1, 17), 1), (1.7, (3.5, -5.6, 10.9), 2), (1.9, (10.5, 3, 14.6), 3), (1.6, (-13, 3, 13.6), 4), (1.4, (-7.4, -6.6, 7.2), 5), (1.5, (17.4, .6, 9.2), 6), (1.3, (-18, -1.6, 7.8), 7)]
    out += [('leafDark' if i % 2 else 'leaf', mass(r, at, (1.4, 1.2, .8), s + 50, 20)) for r, at, s in (V[:3] if far else V) for i in (s,)]
    if not far: out += bent(shade(1, 1), .8, (-10, 4.5, 12.3), 1) + bent(chestnut(1, 1), .5, (6, 5, 13), 1)
    return out
def scree(): rnd = random.Random(8); return [('rock' if i % 3 else 'stoneGrey', tri(crag(60 + i, w, w * .8, w * .6, (math.cos(i * 2.4) * d, math.sin(i * 2.4) * d, -.08), 3))) for i in range(9) for w, d in [(rnd.uniform(.35, .75) if i else 1.0, .42 * math.sqrt(i))]]
def quad_grid(P): # a sheet from rows of points, its front towards -Y; returns one bmesh
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in P]
    for a, b in zip(V, V[1:]): [bm.faces.new((b[i], b[i + 1], a[i + 1], a[i])) for i in range(len(a) - 1)]
    return bm
def waterfall(): # 24 x 20 x 25 m: a horseshoe of rock, three falls from ledge to ledge, a pool that runs out in front
    B = [(1, 11, 8, 26, (-6.6, 6, -1), 8), (2, 10.5, 8, 24.5, (6.8, 6, -1), 8), (3, 9, 6, 22.6, (0, 7, -1), 4), (4, 8, 8.5, 17, (-8, .4, -1), 10), (5, 7.5, 8, 14, (8.3, .6, -1), 10), (6, 6, 6, 8, (-9, -5.4, -1), 8), (7, 5.6, 6, 6, (9.2, -5.2, -1), 8)]
    out = mossy(tri(*[crag(100 + s, w, d, h, at, c) for s, w, d, h, at, c in B], bevel_box(9.5, 4.6, 14.3, (.2, 3.6, 6.1)), bevel_box(10.5, 4.6, 6.6, (-.2, .6, 2.3))), 4)
    # the path of the water, from the lip to the pool: (y, z, half-width, middle)
    F = [(6.2, 22.1, 2.1, .2), (3.7, 21.9, 2.2, .2), (3.0, 20.6, 2.3, .1), (2.6, 17, 2.5, .1), (2.2, 13.6, 2.9, 0), (.6, 13.5, 3.1, 0), (.1, 12.2, 3.2, .1), (-.4, 9, 3.4, .2), (-.8, 5.9, 3.8, .2), (-2.3, 5.8, 4, .1), (-2.9, 4.6, 4.1, 0), (-3.4, 2, 4.3, 0), (-3.7, .3, 4.6, 0)]
    rnd = random.Random(12); n = 8; u = (0, .1, .2, .4, .5, .57, .78, .88, 1); P = [[(m + w * (u[i] * 2 - 1) + (rnd.uniform(-.16, .16) if 0 < i < n else 0), y + (.28 if i % 2 else -.12), z - (0 if i % 2 else .1)) for i in range(n + 1)] for y, z, w, m in F]
    for (a, b), white in (((0, 5), (1, 4, 6)), ((4, 9), (0, 3, 4, 6)), ((8, 12), (1, 2, 5, 7))): # one length of water per fall, its white threads elsewhere each time
        for c in range(n): out.append(('foam' if c in white else 'water', tri(quad_grid([r[c:c + 2] for r in P[a:b + 1]]))))
    lip = lambda y, z, w, r: [ball(r * rnd.uniform(.8, 1.2), (1.7, .9, .75), (w * (i / 4 * 2 - 1) + rnd.uniform(-.4, .4), y + rnd.uniform(-.3, .2), z), .3, 1, i, 0) for i in range(5)]
    out.append(('foam', tri(*lip(.2, 13.6, 2.8, .62), *lip(-2.6, 5.9, 3.6, .72), *lip(-4.3, .4, 4.5, .95))))
    E = [(-6.5, -3), (-7.4, -6), (-5.8, -8.6), (-3, -10), (2.6, -10), (5.6, -8.8), (7.2, -6), (6.4, -3)]; pool = bmesh.new(); pool.faces.new([pool.verts.new((x, y, .35)) for x, y in E]); out.append(('water', tri(pool)))
    out += [('rock', tri(*[crag(130 + i, w, w * .85, w * .7, (x, y, -.3), 4) for i, (x, y, w) in enumerate(((-6.2, -8.6, 2.6), (6.3, -8.3, 2.3), (-3.6, -7.2, 1.7), (3.2, -8.4, 1.5), (7.6, -3.4, 2.4)))]))]
    out += [('leafDark' if i % 2 else 'leaf', mass(r, at, (1.3, 1.1, .8), 70 + i, 20)) for i, (r, at) in enumerate(((1.8, (-8, 5.5, 24)), (1.7, (8, 6, 22.6)), (1.6, (-8.4, .3, 16)), (1.5, (8.9, .4, 12.9)), (1.3, (-9.6, -5.3, 7)), (1.2, (9.6, -5.2, 5.1))))]
    return out
def bevel_box(w, d, h, at): bm = box(w, d, h, at); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.5, segments=1, affect='EDGES'); return bm
def riverrocks(): # wet boulders, round shouldered, in 6 m of white water
    L = [(1.5, (1.3, 1, .8), (-.9, .3, .35)), (1.05, (1, 1.2, .8), (1.7, -.5, .25)), (.7, (1.2, 1, .7), (.5, -1.7, .1)), (.55, (1, 1.2, .8), (-2.5, -1.2, .1))]; rock = [thin(obj(ball(r, s, at, .5, .9, 5 + i, 2)), (44, 32, 20, 16)[i]) for i, (r, s, at) in enumerate(L)]; ring = []
    for i, (r, s, at) in enumerate(L[:3]):
        bm = bmesh.new(); V = [[bm.verts.new((at[0] + math.cos(a) * r * s[0] * q, at[1] + math.sin(a) * r * s[1] * q, .06)) for q in (.7, 1.25 + .22 * (k % 2))] for k in range(8) for a in [k / 8 * TAU + i]]
        for k in range(8): a, b = V[k], V[(k + 1) % 8]; bm.faces.new((a[0], a[1], b[1], b[0]))
        ring.append(bm)
    return [('rock' if i % 2 else 'stoneGrey', o) for i, o in enumerate(rock)] + [('foam', tri(*ring))]

# ---------- what closes the view ----------
def hill(k): # forested hill 260 x 180 x 90 m: a facet is the crown of a big tree; pointed tops along the crest
    rnd = random.Random(40 + k); nx, ny = 18, 11; bm = bmesh.new(); V = {}
    P = [[(-.25, .05, .98, .62), (.45, -.1, .74, .5)], [(.3, .1, .98, .55), (-.4, .0, .82, .52), (0, -.35, .55, .45)]][k]
    def H(x, y): e = 1 - (x / 130) ** 2 - (y / 90) ** 2; return 0 if e <= 0 else 88 * min(1, e * 1.5) * max(.16, max(h * math.exp(-((x / 130 - a) ** 2 + ((y / 90 - b) * .8) ** 2) / (w * w)) for a, b, h, w in P))
    for i in range(nx + 1):
        for j in range(ny + 1):
            x, y = ((i + (j % 2) * .5 - .25) / nx * 2 - 1) * 130, (j / ny * 2 - 1) * 90; q = math.hypot(x / 130, y / 90)
            if q > .93: x, y = x / q, y / q; q = 1
            else: x += rnd.uniform(-4, 4); y += rnd.uniform(-4, 4)
            V[i, j] = bm.verts.new((x, y, -6 if q == 1 else H(x, y) + rnd.uniform(-6, 7)))
    for i in range(nx):
        for j in range(ny):
            a, b, c, d = V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]
            for f in (((a, b, d), (b, c, d)) if j % 2 == 0 else ((a, b, c), (a, c, d))): bm.faces.new(f)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.6); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.05); bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z <= -5.9 for v in f.verts)], context='FACES'); ground = tri(bm)
    out = split(ground, lambda n, c: 'leaf' if noise.noise(Vector((c.x * .03, c.y * .03, k * 9))) + .25 * n.z > .38 else 'leafDark'); T = []
    for i in range(22):
        x = rnd.uniform(-105, 105); y = max(range(-60, 61, 4), key=lambda q: H(x, q)) + rnd.uniform(-9, 5); z = H(x, y) - 3; T.append(stem([(x, y, z, rnd.uniform(4, 6)), (x, y, z + rnd.uniform(13, 19), 0)], 4, True))
    return out + [('leafDark', tri(*T))]
import numpy as np
def range_(k): # snowy range: height = the highest of a net of ridges, each falling away on both sides: sharp crests, V gullies. Seen from the front only: its back is a short slope
    rnd = random.Random(90 + k); peaks = [[(-560, 150), (-455, 238), (-372, 205), (-268, 322), (-196, 288), (-92, 372), (-46, 352), (22, 420), (74, 372), (138, 392), (214, 292), (305, 326), (392, 218), (470, 246), (560, 150)], [(-560, 140), (-470, 262), (-395, 218), (-318, 300), (-215, 236), (-140, 268), (-62, 318), (30, 262), (118, 330), (196, 398), (262, 312), (330, 338), (420, 214), (492, 240), (560, 140)]][k]
    crest = [(x, rnd.uniform(-26, 26), h) for x, h in peaks]; S = list(zip(crest, crest[1:]))
    def spur(p, ang, ln, drop, sub): # a ridge that leaves p towards the front, in bends
        q = p
        for i in range(4):
            a = ang + rnd.uniform(-.32, .32); l = ln / 4; n = (q[0] + math.sin(a) * l, q[1] - math.cos(a) * l, q[2] * (1 - drop * (.75 + .5 * (i == 0))) - 6); S.append((q, n)); n = (n[0], n[1], max(n[2], 8))
            if sub and i in (0, 1, 2): spur(n, ang + (1 if i % 2 else -1) * rnd.uniform(.75, 1.1), ln * .42, .2, 0)
            q = n
    for i, (x, y, h) in enumerate(crest): spur((x, y, h), rnd.uniform(-.35, .35), h * 1.02, .27 if h > 280 else .23, h > 280)
    X, Y = np.meshgrid(np.arange(-560, 561, 10.), np.arange(-400, 71, 10.)); Z = np.full(X.shape, -1e3)
    for (ax, ay, ah), (bx, by, bh) in S:
        dx, dy = bx - ax, by - ay; t = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy), 0, 1); d = np.hypot(X - ax - dx * t, Y - ay - dy * t); Z = np.maximum(Z, ah + (bh - ah) * t - 1.25 * d ** .97)
    Z = Z * np.clip((Y + 400) / 170, 0, 1) ** .8; Z = np.maximum(Z, -12)
    bm = bmesh.new(); V = [[bm.verts.new((X[j, i], Y[j, i], Z[j, i])) for i in range(X.shape[1])] for j in range(X.shape[0])]
    for a, b in zip(V, V[1:]): [bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])) for i in range(len(a) - 1)]
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z <= -11 for v in f.verts)], context='FACES'); o = thin(obj(bm), 485); line = lambda c: 62 * noise.noise(Vector((c.x * .019, c.y * .019, 5 + k))) # the snow line wanders: the mesh is cut along it, a level once the height is shifted
    bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts: v.co.z += line(v.co)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 212), plane_no=(0, 0, 1), dist=4)
    for v in bm.verts: v.co.z -= line(v.co)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=2); o = tri(bm)
    return split(o, lambda n, c: 'snow' if c.z + line(c) > 212 and not (n.z < .62 and c.z < 330 and noise.noise(Vector((c.x * .03, c.y * .03, k))) > .22) else 'hill')

MAIN = [(1, (1.3, 1, 1), (0, 0, .45), 12), (.6, (1.2, 1, .9), (1.25, -.5, .2), 7), (.42, (1, 1.2, .8), (-1.15, -.6, .14), 6)]; TALL = [(1, (.95, 1, 1.4), (0, 0, .7), 12), (.62, (1, .9, 1), (.85, -.45, .25), 8)]; FLAT = [(1, (1.4, 1.1, .7), (0, 0, .25), 11), (.7, (1.2, 1, .7), (.35, .2, .62), 8), (.4, (1, 1, .8), (-1.3, -.55, .1), 6)]
SETS = {**{'rock%d' % i: [('rock', thin(outcrop(s, b), 110) if i != 1 else tooth(9))] for i, (s, b) in enumerate(((13, MAIN), (6, TALL), (21, FLAT)))}, **{'rock%dFar' % i: [('rock', thin(outcrop(s, b), 30) if i != 1 else tooth(3))] for i, (s, b) in enumerate(((13, MAIN), (6, TALL), (21, FLAT)))}}
for f, e in ((0, ''), (1, 'Far')):
    for k in range(3): SETS['shade%d%s' % (k, e)] = shade(k, f); SETS['chestnut%d%s' % (k, e)] = chestnut(k, f)
    for n, m in (('cedar', cedar), ('rhododendron', rhododendron), ('bamboo', bamboo), ('treefern', treefern), ('grove', grove), ('cliff', cliff)): SETS[n + e] = m(f)
SETS |= {'fern': fern(), 'bush0': bush(0), 'bush1': bush(1), 'tuft': tuft(), 'scree': scree(), 'waterfall': waterfall(), 'riverrocks': riverrocks(), 'hill0': hill(0), 'hill1': hill(1), 'range0': range_(0), 'range1': range_(1)}
export(SETS, 'steam_nature')
