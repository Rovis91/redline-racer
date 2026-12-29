# The jungle gorge and the fires of the works of "steam" (Indian Steam), modelled by script: banyan over the road, giant trees, ruined gateway, cliff bays, rope bridge; stacks, blast furnace, coal tipple, gantry crane, casting bed.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/steam-gorge.py -- src/maps/steam/shapes-steam-gorge-blender.js
# Metres, z up, y = -Z of the game: a front looks towards -Y. What spans the road: x across it, nothing under 9.5 m for |x| < 13.6. A name in ...Far = the same silhouette with few faces.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

TAU = math.tau
class Kit: # gathers volumes by zone; what lies flat on the ground is never seen
    def __init__(k): k.z = {}
    def __call__(k, zone, *L): # volumes (bmesh or object), or lists of volumes
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b); continue
            if isinstance(b, bpy.types.Object): bm = bmesh.new(); bm.from_mesh(b.data); b = bm
            k.z.setdefault(zone, []).append(b)
    def add(k, parts): [k(z, b) for z, b in parts]
    def move(k, f): [f(b) for L in k.z.values() for b in L]; return k # f changes the volumes in place
    def take(k, o): [k.z.setdefault(z, []).extend(L) for z, L in o.z.items()]
    def out(k):
        R = []
        for z, L in k.z.items(): bm = join(L); bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.99 and all(v.co.z < .002 for v in f.verts)], context='FACES'); R.append((z, obj(bm)))
        return R
def shift(bm, x=0, y=0, z=0, rz=0):
    c, s = math.cos(rz), math.sin(rz)
    for v in bm.verts: a, b = v.co.x, v.co.y; v.co = Vector((a * c - b * s + x, a * s + b * c + y, v.co.z + z))
    return bm
def lean(bm, ax=0, ay=0): # tilts about the foot: ax towards +x, ay towards +y
    for v in bm.verts: x, y, z = v.co; x, z = x * math.cos(ax) + z * math.sin(ax), z * math.cos(ax) - x * math.sin(ax); v.co = Vector((x, y * math.cos(ay) + z * math.sin(ay), z * math.cos(ay) - y * math.sin(ay)))
    return bm
def bx(w, d, h, x=0, y=0, z=0, c=0, rz=0): # a box standing on z; c: its edges cut
    bm = box(w, d, h, (x, y, z + h / 2), rz)
    if c: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=c, segments=1, affect='EDGES')
    return bm
def taper(w, d, w1, d1, h, x=0, y=0, z=0): # a box whose top has another size, its bottom open: it stands on something
    bm = bmesh.new(); R = [[bm.verts.new((x + sx * a / 2, y + sy * b / 2, q)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for a, b, q in ((w, d, z), (w1, d1, z + h))]
    [bm.faces.new((R[0][i], R[0][(i + 1) % 4], R[1][(i + 1) % 4], R[1][i])) for i in range(4)]; bm.faces.new(R[1]); return bm
def bar(a, b, w=.2, h=0): # a beam between two points, open at both ends: 8 triangles
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.cross(Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((0, 1, 0))).normalized(); u = s.cross(d); h = h or w; bm = bmesh.new()
    R = [[bm.verts.new(p + s * i * w / 2 + u * j * h / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for p in (a, b)]
    [bm.faces.new((R[0][i], R[0][(i + 1) % 4], R[1][(i + 1) % 4], R[1][i])) for i in range(4)]; bm.normal_update(); f = bm.faces[:][0]
    if (f.calc_center_median() - (a + b) / 2).dot(f.normal) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm
def quad(*P): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in P]); bm.normal_update(); return bm # one sheet, seen from the side where its corners turn anticlockwise
def arc(r, z, n, a0=math.pi, a1=0, x=0): return [(x + math.cos(a0 + (a1 - a0) * i / n) * r, z + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)]
def pane(w, sp, n=4, y=-.06, k=1): return quad(*[(x, y, z) for x, z in [(-w / 2, 0), (w / 2, 0)] + [(x, sp + (z - sp) * k) for x, z in arc(w / 2, sp, n, 0, math.pi)]]) # an arched opening laid on a wall that faces -y
def trim(w, sp, t=.35, n=3, y=-.12): I, O = [[(-a, 0)] + arc(a, sp, n) + [(a, 0)] for a in (w / 2, w / 2 + t)]; return [quad(*[(x, y, z) for x, z in (O[i], I[i], I[i + 1], O[i + 1])]) for i in range(len(I) - 1)] # the band round an opening, drawn flat
def frame(w, sp, t=.35, n=4, y0=-.3, y1=.05): return prism([(-w / 2 - t, 0), (-w / 2, 0)] + arc(w / 2, sp, n) + [(w / 2, 0), (w / 2 + t, 0)] + arc(w / 2 + t, sp, n, 0, math.pi), y0, y1)
def disc(x, y, z, r, w, n=8): return tube((x, y - w / 2, z), (x, y + w / 2, z), r, r, n) # axis along y
def hexa(x, y, z, r, s): return quad(*[(x + math.cos(i / 6 * TAU) * r, y, z - s * math.sin(i / 6 * TAU) * r) for i in range(6)]) # the outer face of a small wheel, seen from the side s
def tri(*bms): return bake(obj(join(list(bms))), ('TRIANGULATE', {}))
def thin(o, n): o = bake(o, ('TRIANGULATE', {})); return bake(o, ('DECIMATE', dict(ratio=min(1, n / len(o.data.polygons)))), ('TRIANGULATE', {}))
def stem(P, n=5, tip=False, star=0): # one skin along [(x, y, z, radius), ...], open at the ends; tip: closed in a point; star: how deep every other side is cut at each ring (buttresses)
    bm = bmesh.new(); R = []
    for i, p in enumerate(P):
        d = (Vector(P[min(i + 1, len(P) - 1)][:3]) - Vector(P[max(i - 1, 0)][:3])).normalized(); q = Vector((0, 0, 1)).rotation_difference(d) if d.z > -.98 else Vector((0, 0, 1)).rotation_difference(-d); e = 1 if d.z > -.98 else -1
        k = lambda j: p[3] * (star[i] if star and j % 2 else 1)
        R.append([bm.verts.new(Vector(p[:3]))] * n if tip and i == len(P) - 1 else [bm.verts.new(Vector(p[:3]) + q @ Vector((math.cos(j / n * TAU) * k(j), e * math.sin(j / n * TAU) * k(j), 0))) for j in range(n)])
    for a, b in zip(R, R[1:]):
        for k in range(n): j = (k + 1) % n; bm.faces.new([a[k], a[j], b[j], b[k]] if b[k] is not b[j] else [a[k], a[j], b[k]])
    return bm
def mass(r, at, s, seed, n=40, amp=.45): # a faceted leaf mass: lumpy above, flatter below
    bm = ball(r, (1, 1, 1), (0, 0, 0), amp * (1 if n <= 20 else 1.15), 1.35 / r, seed * 3.7, 0 if n <= 20 else 2)
    for v in bm.verts: z = v.co.z; v.co = Vector((v.co.x * s[0] + at[0], v.co.y * s[1] + at[1], (z if z > -.35 * r else -.35 * r + (z + .35 * r) * .3) * s[2] + at[2]))
    return tri(bm) if n <= 20 else thin(obj(bm), n)
def blossom(at, r, turn): # a truss of flowers: an octahedron on its side
    bm = bmesh.new(); V = [bm.verts.new((at[0] + math.cos(turn + k * TAU / 4) * r, at[1] + math.sin(turn + k * TAU / 4) * r, at[2])) for k in range(4)]; a, b = [bm.verts.new((at[0], at[1], at[2] + s * r * .85)) for s in (1, -1)]
    for k in range(4): bm.faces.new((V[k], V[(k + 1) % 4], a)); bm.faces.new((V[(k + 1) % 4], V[k], b))
    return bm
def fern(x, y, z, r, seed, n=5, d=(0, 0)): # fronds that rise and fall back, folded along their middle; d: they lean that way
    rnd = random.Random(seed); bm = bmesh.new()
    for i in range(n):
        a = i / n * TAU + rnd.uniform(-.3, .3); l = r * rnd.uniform(.8, 1.15); c, s = math.cos(a), math.sin(a); w = l * .22
        A, M, L, R, T = [bm.verts.new((x + c * u - s * v + d[0] * u, y + s * u + c * v + d[1] * u, z + h)) for u, v, h in ((0, 0, 0), (l * .55, 0, l * .62), (l * .5, w, l * .42), (l * .5, -w, l * .42), (l, 0, l * .15))]
        for t in ((A, R, M), (A, M, L), (M, R, T), (M, T, L), (A, L, R), (L, T, R)): bm.faces.new(t)
    return bm
def crag(seed, w, d, h, at, cuts=7, tilt=0): # a block standing at `at`, split along big near-vertical planes, its top broken
    rnd = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    for i in range(cuts):
        a = rnd.uniform(0, TAU); n = Vector((math.cos(a), math.sin(a), rnd.uniform(.05, .45) if i % 3 else rnd.uniform(.9, 1.8))).normalized(); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * rnd.uniform(.66, .98), plane_no=n, clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
    hi = max(v.co.z for v in bm.verts)
    for v in bm.verts: z = (v.co.z + 1) / (hi + 1); v.co = Vector((v.co.x * w / 2 + at[0] + tilt * z * h, v.co.y * d / 2 + at[1], at[2] + z * h))
    bmesh.ops.dissolve_limit(bm, angle_limit=.05, verts=bm.verts, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def split(o, zone): # the faces of an object shared out between zones: zone(normal, centre)
    Z = {}
    for p in o.data.polygons: Z.setdefault(zone(p.normal, p.center), []).append(p.index)
    out = []
    for z, keep in sorted(Z.items()): bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); k = set(keep); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in k], context='FACES'); out.append((z, bm))
    return out

# ---------- the jungle ----------
def banyan(far=0): # 56 x 26 x 24 m, over the road: two bundles of stems on stone platforms, pillar roots, limbs that meet at 14 m
    K = Kit(); rnd = random.Random(11)
    for s in (-1, 1):
        n = 4 if far else 7
        for i in range(n): # the bundle twists as it rises
            a = i / n * TAU + (s > 0) * .4; p = lambda z, d, t: (s * 18.8 + math.cos(a + t) * d, math.sin(a + t) * d * 1.25, z)
            K('bark', stem([(*p(-.5, 2.7, 0), .95), (*p(3.6, 1.35, .5), .72), (*p(10.5, 2.3, 1.1), .62)] if far else [(*p(-.5, 2.8, 0), .95), (*p(2.6, 1.6, .35), .75), (*p(6.5, 1.35, .8), .7), (*p(11.5, 2.7, 1.3), .5)], 4 if far else 5))
        for y in ((-7.5, 7.5) if far else (-8.5, -.6, 7.8)): # over the road, past the middle
            b = y + s * 1.3; K('bark', stem([(s * 18, y * .2, 7, 1.25), (s * 14.4, y * .55, 11, 1.05), (s * 9, b * .85, 12.9, .85), (s * 3.5, b, 13.8, .62), (-s * 4, b + s, 17.8, .3)], 4 if far else 6))
        for y in (() if far else (-6, 6)): K('bark', stem([(s * 19, y * .2, 8, .9), (s * 22, y * .7, 12, .7), (s * 25, y, 15.5, .35)], 5))
        for i, (x, y, r) in enumerate(((15.1, -11, .5), (14.9, -6.3, .42), (15, 5.6, .46), (15.3, 10.6, .55), (22.6, -8, .5), (23.6, 1.5, .42), (22.4, 8.4, .48))[:4 if far else 7]): # pillar roots
            j = rnd.uniform(-.4, .4); K('bark', stem([(s * x, y, -.5, r * 1.8), (s * (x + .1), y + j, 2.2, r * .9), (s * x, y + j, 10, r * .75), (s * (x + .1), y * .75, 16.6, r * 1.6)][::3 if far else 1], 4 if far else 5))
        for i in range(8 if far else 24): # curtain between the pillars; some stop in the air
            x, y = rnd.uniform(14.35, 16.3), -11.5 + 23 * (i + rnd.random()) / (8 if far else 24); z = rnd.uniform(1.8, 5) if i % 4 == 3 else -.3; K('bark', stem([(s * x, y, z, .09), (s * (x + .2), y * .78, 16.8, rnd.uniform(.15, .24))], 3))
        if not far:
            K('stone', lathe([(4, 0), (3.9, 1), (4.1, 1), (4.1, 1.35), (2.4, 1.35)], 8, (s * 18.8, 0, 0))) # the platform where people sit
            K('clothRed', lathe([(2.2, 3.4), (2.34, 4.5)], 8, (s * 18.8, 0, 0))); K('marigold', lathe([(2.3, 4.5), (2.55, 4.72), (2.3, 4.95)], 8, (s * 18.8, 0, 0))) # the wound cloth of a venerated tree
    for i in range(22 if far else 76): # hanging over the road, in tufts under the limbs
        x = rnd.uniform(-13, 13); y = rnd.choice((-7.4, -6.6, 0, .8, 6.6, 7.4)) + rnd.uniform(-1.2, 1.2); z = 9.7 + 3.2 * rnd.random() ** 1.6; K('bark', stem([(x + rnd.uniform(-.2, .2), y, 19.2, .34 if far else .3), (x, y, z, 0)], 3, True))
    X = (-22, -11.5, 0, 11.5, 22) if far else (-22.4, -14.8, -7.4, 0, 7.4, 14.8, 22.4)
    for i, x in enumerate(X):
        for j, y in enumerate((-6.6, 6.6)): z = 18.4 - 2.4 * (x / 22) ** 2 + (i + j) % 2 * .8; K('leaf' if (i * 2 + j) % 5 == 1 else 'leafDark', mass(6.6 if far else 5.4, (x, y, z), (1.12, 1.1, .74), i * 7 + j, 20 if far else 54))
    for i, x in enumerate((-12, 0, 12) if far else (-16, -8, 0, 8, 16)): K('leafDark' if i % 2 else 'leaf', mass(5.6, (x, .5, 20.6 - .008 * x * x), (1.15, 1.15, .68), i * 5 + 3, 20 if far else 54))
    return K.out()
def giant(k, far): # rainforest tree: fins of the buttresses, a long bare pale trunk, an umbrella of flat masses with its vines
    K = Kit(); rnd = random.Random(60 + k); H, r, tx, L = [(29, .95, .9, [(.3, 5, -3.6, 3.6), (2.4, 5.4, -2.6, 3.9), (4.3, 5.2, -3.2, 3.7), (5.4, 3, -.9, 3.6), (1.4, 2, 0, 3.9)]), (32, 1.05, -1.1, [(.9, 4.4, -5, 3.2), (3.3, 5.6, -3.4, 3.8), (5.1, 5.2, -2.4, 3.9), (2, 3.8, -1, 3.8), (0, .8, 0, 3.7)]), (26, .9, 1.6, [(1.6, 5.4, -2.6, 3.7), (3.7, 5, -3.6, 3.5), (5.8, 5.6, -2, 4), (4.6, 1.6, 0, 3.8)])][k]
    top = H - 8.5; n = 6 if far else 10; H -= 1.6
    K('bark', stem([(0, 0, -.6, r * 3), (0, 0, 1.6, r * 2.1), (tx * .1, 0, 5.2, r * 1.05), (tx, tx * .4, top, r * .62)] if not far else [(0, 0, -.6, r * 2.8), (0, 0, 4, r * 1.05), (tx, tx * .4, top + 3, r * .55)], n, star=(.38, .42, .8, .95) if not far else (.45, .8, 1)))
    for i, (a, d, z, R) in enumerate(L if not far else L[1:]):
        x, y, h = tx + math.cos(a) * d, tx * .4 + math.sin(a) * d, H + z
        if not far: K('bark', stem([(tx * .97, tx * .38, top - .7, r * .5), (tx + (x - tx) * .5, tx * .4 + (y - tx * .4) * .5, (top + h) / 2 + .3, r * .34), (x, y, h, r * .15)], 4))
        K('leaf' if z > -1.5 else 'leafDark', mass(R * (1.15 if far else 1), (x, y, h), (1.3, 1.3, .52), 7 * i + k * 3, 20 if far else 38, .5))
        for j in range(1 if far else 2 if i < 4 else 1): b = a + rnd.uniform(-.6, .6); e = d + rnd.uniform(0, 2.4); vx, vy = tx + math.cos(b) * e, tx * .4 + math.sin(b) * e; K('leafDark', stem([(vx, vy, h - .4, .3 if far else .24), (vx + .3, vy, h - rnd.uniform(5, 10), 0)], 3, True))
    if not far: K('leaf', fern(tx * .5 + r * .5, .5, top * .52, 1.7, k, 5)); K('bark', stem([(-r * 1.6, -r * 1.5, .3, .12), (-r * .9, -r * .7, 7, .14), (tx - 1.4, -1.6, top + 2, .12)], 3)) # a nest of ferns, a liana along the trunk
    return K.out()

def tower(broken, road): # 6.6 m square at the foot, 18.7 m: a plinth, a shaft with its niches, a stepped spire under a ribbed stone
    K = Kit(); K('stoneGrey', bx(6.6, 6.6, 1.1, c=.2), taper(6.1, 6.1, 5.5, 5.5, .8, z=1.1)); K('stone', bx(4.8, 4.8, 8.2, z=1.9)); K('stoneGrey', [bar((x, y, 1.8), (x, y, 9.6), 1.1) for x in (-2.25, 2.25) for y in (-2.25, 2.25)])
    for rz in (0, math.pi / 2, -math.pi / 2, math.pi): # niches, empty: only a lotus above each
        at = lambda b: shift(shift(b, 0, -2.4, 0), rz=rz)
        if abs(rz) != math.pi / 2 or rz == road: K('dark', at(shift(pane(1.7, 2.7, 3, -.08), z=3))); K('stone', [at(shift(b, z=3)) for b in trim(1.7, 2.7, .5, 3, -.2)], at(quad(*[(math.cos(i / 8 * TAU) * .85, -.12, 8.1 + math.sin(i / 8 * TAU) * .85) for i in range(8)]))); K('stoneGrey', at(bx(2.8, .8, .45, 0, -.2, 2.55)), at(bx(3.2, .6, .4, 0, -.1, 6.75)))
    K('stoneGrey', bx(5.7, 5.7, .4, z=9.5), taper(5.4, 5.4, 6.4, 6.4, .7, z=9.9), bx(6.4, 6.4, .35, z=10.6)); z = 10.95
    for i, (w, h) in enumerate(((5.2, 1.7), (4.6, 1.55), (3.9, 1.4), (3.1, 1.25), (2.3, 1.05))[:2 if broken else 5]): # each storey in a cross, its cornice darker
        K('stone', taper(w * .86, w * .86, w * .78, w * .78, h, z=z), taper(w, w * .5, w * .92, w * .46, h * .94, z=z), taper(w * .5, w, w * .46, w * .92, h * .94, z=z)); K('stoneGrey', bx(w * .96, w * .96, .26, z=z + h - .26)); z += h
    if broken: K('stone', crag(5, 3.4, 3.2, 2.3, (.5, .2, z - .1), 7))
    else:
        R = [(.8, 0), (1.55, .35), (1.55, .75), (.7, 1.15), (0, 1.9)]; b = lathe(R, 10, (0, 0, z))
        for i, v in enumerate(b.verts): a = round(math.atan2(v.co.y, v.co.x) / TAU * 10) % 2; v.co.x *= 1 - .14 * a; v.co.y *= 1 - .14 * a
        K('stone', b)
    return K
def gate(): # ruined gateway of a temple taken by the forest
    K = Kit(); rnd = random.Random(4); L = tower(0, math.pi / 2); D = 2.62
    # roots of the fig that sits on the first tower: they pour over the cornice and down the faces, and part at the foot
    for x, y, u, v, r in ((-1.7, -D, -.6, 1, .4), (.3, -D, .7, -.4, .5), (2, -D, -.5, .8, .34), (D, -1.5, .3, .6, .42), (D, 1.2, -.4, .3, .36), (-1.2, D, .8, -.6, .42), (1.5, D, -.6, .5, .46)):
        f = abs(y) == D; p = lambda t, z, e, q: (x + t, y * e, z, q) if f else (x * e, y + t, z, q); g = 1 if r > .4 else -1
        L('bark', stem([p(-u, 13.4, .62, r * .9), p(-u * .6, 11.2, 1.3, r), p(u, 7.4, 1.06, r * .85), p(v, 4, 1.06, r * .75), p(v + g * .7, 1.2, 1.25, r * .7), p(v + g * 1.3, -.4, 1.42, r * .5)], 4))
    L('bark', stem([(-.4, .2, 13, 1.3), (-.9, 0, 16.5, .75), (-2.2, .3, 20, .4)], 5), stem([(-.8, 0, 16, .5), (1.6, -.8, 19.6, .2)], 4))
    for i, (r, at) in enumerate(((2.9, (-2.6, .4, 21)), (2.4, (2, -.8, 20.6)), (2, (-.4, 1.8, 22.3)))): L('leafDark' if i != 1 else 'leaf', mass(r, at, (1.25, 1.2, .72), 80 + i, 30))
    K.take(L.move(lambda b: shift(lean(b, .055, -.02), -18.1)))
    R = tower(1, -math.pi / 2); D = 2.62; [R('bark', stem([(x - .5, -D * .7, 12.6, r), (x, -D * 1.3, 10.9, r), (x + u, -D * 1.05, 6, r * .8), (x + u * .3, -D * 1.3, .8, r * .7)], 4)) for x, u, r in ((-1.5, .7, .34), (1.4, -.8, .4))]
    K.take(R.move(lambda b: shift(lean(b, .05, .06), 17.7)))
    # the corbelled vault: courses that reach out from both sides and no longer meet
    for s, E in ((-1, (11.6, 9, 6.2, 3.4, 1.2)), (1, (11.8, 9.6, 7.6, 6.3))):
        for i, e in enumerate(E): w = 16.2 - e; K('stone' if i % 2 else 'stoneGrey', bx(w, 4.4 - (i % 2) * .4, .84, s * (e + w / 2), .1 * (i % 3), 10.1 + i * .84))
    K('stoneGrey', shift(lean(bx(2, 2.6, .8), .16), 8.4, 0, 13.6), shift(lean(bx(1.7, 2.8, .7), -.12), -3.6, .2, 14.35))
    K('bark', stem([(-16, -.6, 14.8, .55), (-10, -1.2, 14.6, .5), (-4, -1.3, 15.1, .45), (1.5, -.6, 14.2, .36), (6, .2, 13.9, .36), (10, 1.2, 13.7, .3), (15, 1.6, 12.6, .25)], 5)) # the roots hold what is left of it
    K('bark', [stem([(x, y, 14.4, .13), (x + .2, y, z, 0)], 3, True) for x, y, z in ((-6, -2, 10.6), (-3.2, -1.9, 11.3), (-1, -1, 10.4), (.6, -.6, 11.2), (3.4, .1, 10.8), (-8.7, -2, 11), (7.6, -1.9, 11.4), (5.2, .2, 11.6))])
    [K('leaf' if i % 2 else 'leafDark', fern(x, y, z, r, i, 5)) for i, (x, y, z, r) in enumerate(((-7, -1.5, 14.2, 1.7), (-2.4, -1.5, 14.9, 1.5), (6.9, -.9, 13.4, 1.6), (10.6, -1.5, 13.4, 1.8)))]
    x0, x1 = -1.6, 6.6; P = [(x0 + (x1 - x0) * i / 8, -2.2 + .3 * i / 8, 12.9 - 1.9 * math.sin(i / 8 * math.pi)) for i in range(9)]; K('marigold', stem([(*p, .17 + .17 * (i % 2)) for i, p in enumerate(P)], 3)) # somebody still brings garlands
    K('stoneGrey', [crag(30 + i, w, w * .8, w * .7, (x, y, -.1), 3) for i, (x, y, w) in enumerate(((16, -5.2, 1.9), (-16.2, 5.4, 1.7)))])
    return K.out()

# ---------- the gorge ----------
PROF = [(0, -2), (.1, 2.5), (.9, 6.1), (2.4, 6.8), (2.8, 11.7), (4.3, 12.5), (4.8, 17.3), (6.6, 20), (8.8, 19.3), (12, 7)] # section shared by both ends of every bay, foot to top to back
def wall(cols, f): # a sheet of rock over the section, seen from -x and from above: cols = its stations along y, f(j, y, i, x, z) = the point
    bm = bmesh.new(); V = [[bm.verts.new(f(j, y, i, x, z)) for j, y in enumerate(cols)] for i, (x, z) in enumerate(PROF)]
    for a, b in zip(V, V[1:]):
        for j in range(len(cols) - 1): q = (a[j + 1], a[j], b[j], b[j + 1]); [bm.faces.new(t) for t in (((q[0], q[1], q[2]), (q[0], q[2], q[3])) if (V.index(a) + j) % 2 else ((q[0], q[1], q[3]), (q[1], q[2], q[3])))]
    return obj(bm)
def dress(o, K, seed): K.add(split(o, lambda n, c: 'grass' if n.z > .62 - .2 * noise.noise(c * .2 + Vector((seed, 0, 0))) and c.z > 2 else 'rock')) # turf on the ledges
def ends(y): return [quad(*[(x, s * y, z) for x, z in (PROF + [(12, -2)])[::s]]) for s in (-1, 1)] # closes both ends: the first bay of a cliff is seen from the side
def flora(K, o, pts, seed, few=0): # plants set down on the rock: (kind, x, y, size)
    bvh = BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [list(p.vertices) for p in o.data.polygons])
    for i, (t, x, y, r) in enumerate(pts):
        h = bvh.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))[0]; z = h.z
        if t == 'f': K('leaf' if i % 2 else 'leafDark', fern(x, y, z - .1, r, seed + i, 5, (-.25, 0)))
        elif t == 'v': K('leaf' if i % 2 else 'leafDark', mass(r, (x - .1, y, z - r * 1.1), (.55, 1, 1.9), seed + i, 20)) # creepers pouring over the edge
        else:
            m = mass(r, (x, y, z + r * .45), (1.1, 1.2, .85), seed + i, 20); K('leafDark', m); rnd = random.Random(seed + i)
            if t == 'r': K('flower', [blossom(p.center + p.normal * .08, r * .4 * rnd.uniform(.85, 1.2), rnd.uniform(0, 2)) for p in sorted((p for p in m.data.polygons if p.normal.x < .1 and p.normal.z > -.3), key=lambda p: rnd.random())[:few or 4]])
def bay(k, far): # 16 m of cliff: big slanting slabs in front of a stepped face; its height changes from one to the next
    K = Kit(); rnd = random.Random(20 + k); top = (3.5, -1.8, 5.6)[k]; Y = [-8, -3, 3.4, 8] if far else [-8, -5.2, -2.1, 1.2, 4.6, 8]; out = [0] + [rnd.uniform(-.9, 1.7) for _ in Y[2:]] + [0]; n = len(Y) - 1
    def f(j, y, i, x, z):
        if j in (0, n): return x, y, z
        q = random.Random(k * 97 + j * 13 + i); u = max(0, x + out[j] * min(1, i / 2) + q.uniform(-.5, .5)) if i else 0; return min(12, u) if i < 9 else 12, y + q.uniform(-.7, .7), z + (0 if i == 0 else q.uniform(-1, 1) + top * (z / 20) ** 1.4 * (1 - abs(y) / 12))
    o = wall(Y, f); B = [[(4.4, 6, 13.5, 2.6, -2.6, 9), (3.6, 4.4, 7.6, 1.9, 3.8, 8), (3.4, 4, 5, 6.6, 2.4, 7)], [(3.8, 5.4, 9.6, 2, 2.4, 8), (3.4, 4, 6, 1.8, -4.6, 8), (4, 5, 9, 4.6, -1.4, 8)], [(4.6, 5, 17.5, 3, 1.6, 9), (3.4, 4.6, 8.5, 1.8, -4, 8), (2.6, 3, 4.6, 1.4, 5.6, 7)]][k]
    rocks = tri(*[crag(200 + k * 10 + i, w, d, h, (x, y, 17 + k if i == 2 and x > 5 else 6 if x > 4 else -1), c - 4 * far, .02) for i, (w, d, h, x, y, c) in enumerate(B[:1] if far else B)]); allr = bake(obj(join([bm_of(o), bm_of(rocks)])), ('TRIANGULATE', {})); dress(allr, K, k * 5)
    F = [[('r', 3.4, 4.6, 1.5), ('v', 3.1, 6, 1.1), ('v', 5, -5.8, 1.3), ('f', 2, 5.4, 1.5), ('f', 4.4, 1.4, 1.6), ('b', 7, -3, 1.9), ('f', 2.4, -7, 1.4)], [('r', 2.4, -1.6, 1.4), ('v', 4.5, 5, 1.4), ('v', 2.9, -6.2, 1), ('f', 2, 5.6, 1.6), ('r', 6.2, 3.2, 1.6), ('f', 3.6, -4.6, 1.5), ('f', 1.7, 2.6, 1.4)], [('r', 2.2, -4.2, 1.5), ('v', 4.6, -2, 1.5), ('v', 3, 5.8, 1.2), ('f', 3, 1.6, 1.8), ('b', 7.4, -1, 2.1), ('f', 4.5, 5, 1.5), ('f', 2.3, -7, 1.4)]][k]
    flora(K, allr, F[:3] if far else F, 300 + k * 20, far); K('rock', ends(8) if not far else ()); return K.out()
def bm_of(o): bm = bmesh.new(); bm.from_mesh(o.data); return bm
def falls(): # 32 m of the same cliff, 30 m high: a chute cut in the middle, two leaps, a pool behind its rim of boulders
    K = Kit(); rnd = random.Random(8); CEN = [(6.4, -2), (6.4, 2.5), (5.8, 7), (4.8, 12), (4.9, 13.6), (8.2, 14), (8.9, 21), (9.2, 28.4), (10.6, 29), (12, 12)]; Y = [-16, -12.4, -9, -6.2, -4.8, 0, 4.8, 6.4, 9.6, 12.8, 16]
    def f(j, y, i, x, z):
        if j in (0, 10): return x, y, z
        if abs(y) < 5: return CEN[i][0] + (.3 if y else 0), y, CEN[i][1] + (1.2 if y and i > 6 else 0)
        q = random.Random(j * 13 + i); e = (1 - abs(abs(y) - 7) / 9); u = max(0, x + q.uniform(-.8, 1.1) + 3.4 * max(0, 1 - abs(abs(y) - 6.5) / 5) * min(1, i / 2)) if i else 0; # the shoulders stand back: the water must be seen from the road, far ahead
        return min(12, u) if i < 9 else 12, y + q.uniform(-.6, .6), z + (0 if i == 0 else q.uniform(-.8, .8) + 10.4 * (z / 20) ** 1.5 * e)
    o = wall(Y, f); rocks = tri(*[crag(400 + i, w, d, h, at, c, .02) for i, (w, d, h, at, c) in enumerate(((4.2, 4, 15, (6.2, -7.6, -1), 9), (4.2, 4, 12.6, (6, 7.8, -1), 9), (3.6, 4.6, 7, (1.9, 12, -1), 6), (4.6, 4, 9.6, (7.6, 6.6, 20), 7), (4.2, 3.6, 10, (7.6, -6.5, 18.6), 7)))]); allr = bake(obj(join([bm_of(o), bm_of(rocks)])), ('TRIANGULATE', {})); dress(allr, K, 3)
    # the path of the water, from the lip to the pool: (x, z, half-width)
    W = [(9.4, 28.9, 3.6), (8.2, 28.7, 3.7), (7.3, 27, 3.9), (6.4, 21, 4.2), (5.8, 14.6, 4.6), (4.5, 14.1, 4.8), (3.7, 12.8, 5), (3.1, 7, 5.2), (2.8, .7, 5.4)]; n = 8
    P = [[(x + (.22 if i % 2 else -.18) + rnd.uniform(-.08, .08), w * (i / n * 2 - 1) * (1 if i in (0, n) else rnd.uniform(.82, 1.18)), z) for i in range(n + 1)] for x, z, w in W]
    for r, q in zip(P, P[1:]):
        up = P.index(r) < 4
        for i in range(n): K('foam' if i in ((1, 3, 4, 6) if up else (0, 2, 3, 5, 7)) else 'water', quad(r[i], r[i + 1], q[i + 1], q[i]))
    for (x, z, w), m, s in ((W[4], 4, 1.15), (W[8], 5, 1.4)): K('foam', [ball(s * rnd.uniform(.85, 1.25), (.8, 1.5, .8), (x - .5 + rnd.uniform(-.3, .3), w * .95 * (i / (m - 1) * 2 - 1), z), .3, 1, i, 0) for i in range(m)])
    K('water', quad(*[(x, y, .55) for x, y in ((1.2, -3), (2.6, -5.4), (6.6, -5.4), (6.6, 5.4), (2.6, 5.4), (1.2, 3))]))
    K('rock', [crag(430 + i, w, w * 1.25, h, (x, y, -.4), 4) for i, (x, y, w, h) in enumerate(((1.1, -4.4, 2, 2.3), (.8, -2.1, 1.5, 1.4), (.75, 0, 1.4, 1.1), (.8, 2, 1.5, 1.5), (1.2, 4.4, 2.1, 2.1)))])
    flora(K, allr, [('r', 3, 7.8, 1.7), ('r', 3.2, -8, 1.6), ('v', 5, 10.6, 1.4), ('v', 5, -11, 1.5), ('f', 2.4, -12.6, 1.8), ('b', 8.2, 6.8, 2.2), ('b', 8.2, -7, 2.1), ('f', 7.4, 4.9, 1.6), ('f', 7.2, -5, 1.7), ('f', 4.2, 14, 1.6)], 440, 3); K('rock', ends(16)); return K.out()
FLAGS = ('clothBlue', 'clothWhite', 'clothRed', 'clothGreen', 'clothOchre') # the order of prayer flags
def ropes(): # rope bridge, 60 m from tower to tower, its deck down to 14 m in the middle
    K = Kit(); Z = lambda x: 14 + 4.2 * (x / 30) ** 2; hand = lambda x: 15.5 + 7.6 * (x / 30) ** 2; n = 18
    for s in (-1, 1):
        K.add(split(tri(crag(521, 14, 12, 23.4, (33.2, 0, -6), 9) if s > 0 else shift(crag(521, 14, 12, 23.4, (33.2, 0, -6), 9), rz=math.pi)), lambda n, c: 'grass' if n.z > .6 else 'rock')); K('leafDark', mass(2.6, (s * 35.4, -s * 2, 17), (1.2, 1.3, .8), 9 + s, 20)); K('leaf', mass(1.7, (s * 29, s * 4, 11), (.9, 1.2, 1.3), 4 + s, 20)); K('stone', bx(5.4, 5, 3.4, s * 31.4, 0, 14.8))
        K('woodDark', [bar((s * 30.4, y * 1.25, 17), (s * 30.2, y, 25.4), .55) for y in (-1.7, 1.7)], bar((s * 30.2, -2.8, 24), (s * 30.2, 2.8, 24), .5), [bar((s * 34, y, 18), (s * 30.2, y, 23.4), .3) for y in (-1.8, 1.8)])
        K('tin', quad(*[(s * x, y, z) for x, y, z in ((28.6, -3.2, 25.2), (31.8, -3.2, 25.2), (31.8, 0, 26.8), (28.6, 0, 26.8))]), quad(*[(s * x, y, z) for x, y, z in ((28.6, 0, 26.8), (31.8, 0, 26.8), (31.8, 3.2, 25.2), (28.6, 3.2, 25.2))]))
    for i in range(n): # uneven boards, one missing
        if i == 11: continue
        x0, x1 = -30 + 60 * i / n, -30 + 60 * (i + .84) / n; K('plank' if i % 3 else 'wood', bar((x0, 0, Z(x0)), (x1, 0, Z(x1)), 2.6, .2))
    X = [-30 + 60 * i / 10 for i in range(11)]
    for y in (-1.45, 1.45): K('jute', stem([(x, y, hand(x), .09) for x in X], 3), [stem([(x, y, Z(x), .07), (x, y, hand(x), .07)], 3) for x in X[1:-1:2]])
    for q, y in ((0, -2.2), (1, 2.2)): # two lines of flags, from the head of one tower to the other
        T = lambda x: 17.4 + 7 * (abs(x) / 30) ** 1.7; m = 25
        for i in range(m): x = -28.5 + 57 * (i + .5) / m; w = .78; K(FLAGS[(i + q * 2) % 5], quad((x - w, y, T(x - w) - 1.5), (x + w, y + .25 * (-1) ** i, T(x + w) - 1.6), (x + w, y, T(x + w)), (x - w, y, T(x - w))))
    return K.out()

# ---------- the fires of the works ----------
STACKS = [(-6.4, .8, 30), (.2, .8, 36), (6.6, .8, 26)] # x, y, height; the tops are repeated in shapes-steam-gorge.js
def stacks(): # three stacks on a boiler house, 20 x 10 m; its fire doors at the front
    K = Kit(); K('stoneGrey', bx(20, 10, .9)); K('brick', bx(19.4, 9.4, 6.6, z=.9)); K('cream', bx(19.9, 9.9, .45, z=7.4)); K('slate', taper(20.2, 10.2, 17, 4.4, 2.2, z=7.85)); K('brickDark', [bx(.9, .6, 6.4, x, -4.75, .9) for x in (-9.3, -5.6, -1.85, 1.85, 5.6, 9.3)])
    for x in (-7.45, -3.7, 0, 3.7, 7.45):
        hot = x in (-3.7, 0, 3.7); K('fire' if hot else 'window', shift(pane(1.9, 1.5 if hot else 2.6, 3), x, -4.72, 1 if hot else 2.4)); K('cream', [shift(b, x, -4.72, 1 if hot else 2.4) for b in trim(1.9, 1.5 if hot else 2.6, .38)])
    for i, (x, y, H) in enumerate(STACKS):
        r = 1.75 if i != 1 else 1.95; q = 1.12; R = lambda z: r + (q - r) * (z - 11) / (H - 11); K('brickDark', bx(4.3, 4.3, 3.6, x, y, 7.4)); K('cream', taper(4.6, 4.6, 3.9, 3.9, .55, x, y, 11)); L = lambda P, n=8: lathe(P, n, (x, y, 0), .3927)
        K('brick', L([(R(11.5), 11.5), (R(H - 3), H - 3)])); K('iron', [L([(R(z) + .18, z), (R(z) + .15, z + .6)]) for z in [12 + (H - 17) * t for t in (.22, .5, .78)]])
        K('cream', L([(R(H - 3), H - 3.1), (R(H) + .5, H - 2.3), (R(H) + .5, H - 1.7)]), L([(q + .1, H - .55), (q + .55, H - .3), (q + .5, H), (q - .3, H)])); K('brickDark', L([(q + .5, H - 1.7), (q + .12, H - 1.6), (q + .12, H - .5)])); K('dark', L([(q - .3, H), (q - .35, H - .5), (0, H - .5)]))
    return K.out()
def furnace(): # blast furnace 27 m high behind its casting floor, front -y; skip hoist on the right, dust catcher on the left
    K = Kit(); fx, fy = -1.5, 3.2; L = lambda P, n=12, x=fx, y=fy: lathe(P, n, (x, y, 0))
    K('brickDark', L([(4.4, 0), (4.2, 4.3), (3.2, 4.3)])); K('iron', L([(3.5, 4.2), (4.5, 8.2), (4.5, 9.4), (3, 20.4)])); K('rust', [L([(r, z), (r + .22, z), (r + .2, z + .55)]) for r, z in ((4.12, 6.4), (4.5, 8.8), (4.1, 12.2), (3.62, 15.6), (3.18, 18.8))])
    K('iron', L([(3, 20.2), (4.7, 20.4), (4.7, 20.8), (2.1, 20.8), (2.3, 22.4), (1.9, 22.4)])); K('fire', [stem([(fx + x, fy + y, 22, r), (fx + x * 1.5, fy + y * 1.4, 22 + h * .45, r * .85), (fx + x + .7, fy + y, 22 + h, 0)], 5, True) for x, y, r, h in ((-.7, -.3, 1, 3.6), (.5, .5, 1.1, 5), (.8, -.8, .8, 3))]) # the flame at the throat
    K('iron', [bar((fx + math.cos(a) * 4.5, fy + math.sin(a) * 4.5, 20.8), (fx + math.cos(a) * 4.5, fy + math.sin(a) * 4.5, 22), .14) for a in [i / 8 * TAU for i in range(8)]], [bar((fx + math.cos(a) * 4.5, fy + math.sin(a) * 4.5, 22), (fx + math.cos(a + TAU / 8) * 4.5, fy + math.sin(a + TAU / 8) * 4.5, 22), .14) for a in [i / 8 * TAU for i in range(8)]])
    ring = [(fx + math.cos(i / 10 * TAU) * 5.3, fy + math.sin(i / 10 * TAU) * 5.3, 6.3) for i in range(10)]; K('rust', [tube(ring[i], ring[(i + 1) % 10], .5, .5, 6) for i in range(10)]) # the ring of hot wind and its nozzles
    K('rust', [bar(ring[i], (fx + (ring[i][0] - fx) * .8, fy + (ring[i][1] - fy) * .8, 3.6), .4) for i in (5, 6, 7, 8, 9, 0)])
    dx, dy = -8.6, 4.6; K('iron', L([(.5, 4), (2.2, 6.6), (2.2, 13.6), (.8, 15.8)], 10, dx, dy)); K('rust', L([(2.2, 9.6), (2.4, 9.6), (2.38, 10.2)], 10, dx, dy)); K('iron', [bar((dx + sx * 1.6, dy + sy * 1.6, 0), (dx + sx * 1.5, dy + sy * 1.5, 7.5), .4) for sx in (-1, 1) for sy in (-1, 1)])
    K('rust', stem([(fx - 1.6, fy + .6, 20.6, .75), (fx - 2, fy + .8, 26.2, .75), (fx - 3.4, fy + 1, 27, .75), (dx + .8, dy, 20.6, .8), (dx, dy, 15.4, .8)], 7)) # downcomer
    # the skip hoist: two lattice girders climbing from the right
    a, b = Vector((10.6, 6, .4)), Vector((fx + 1.5, 4, 23.6)); at = lambda t, y, h: a.lerp(b, t) + Vector((0, y, h))
    for y in (-.8, .8): K('iron', bar(at(0, y, 0), at(1, y, 0), .42), bar(at(.02, y, 1.7), at(1, y, 1.7), .34), [bar(at(i / 9, y, 0 if i % 2 else 1.7), at((i + 1) / 9, y, 1.7 if i % 2 else 0), .24) for i in range(9)])
    K('iron', [bar(at(t, y, 0), (at(t, y, 0).x, at(t, y, 0).y, 0), .32) for t in (.38, .66) for y in (-.8, .8)], [disc(b.x, b.y, b.z + 1.9, .9, .4)]); K('paintRed', shift(lean(taper(1.5, 1.4, 2.1, 1.9, 1.5), -.35), *at(.52, 0, 1.8))); K('coal', shift(lean(taper(1.9, 1.7, .6, .5, .6), -.35), *at(.5, 0, 3.1)))
    # casting floor, roof on iron posts, open to the front
    K('brickDark', bx(22, 9.4, .9, 0, -4.3)); X = (-10.4, -3.5, 3.5, 10.4); K('iron', [bar((x, y, .9), (x, y, 7.4), .45) for x in X for y in (-8.4,)], [bar((x, -1, .9), (x, -1, 9.6), .4) for x in (-10.4, 10.4)], bar((-10.8, -8.4, 7.5), (10.8, -8.4, 7.5), .4, .6), [bar((x, -8.4, 7.4), (x, -1, 9.9), .3) for x in X])
    K('iron', [bar((x, -8.4, 5.8), (x + s * 1.7, -8.4, 7.3), .25) for x in X for s in (-1, 1) if abs(x + s) < 11]); K('tin', [quad((x0, -9, 7.7), (x1, -9, 7.7), (x1, -1.4, 10.3), (x0, -1.4, 10.3)) for x0, x1 in ((-11, -4.6), (1.6, 11))], quad((-4.6, -9, 7.7), (1.6, -9, 7.7), (1.6, -5.6, 8.86), (-4.6, -5.6, 8.86))) # the roof is cut back before the stack
    y0 = fy - 4.36; K('fire', shift(pane(2.7, 1.9, 5), fx, y0, .95)); K('brick', shift(frame(2.7, 1.9, .55, 5, -.5, .5), fx, y0, .95)) # the mouth
    up = lambda x0, x1, y0, y1, z=1.02: quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)); K('fire', up(fx - .55, fx + .55, -8.99, y0), up(-9.6, 9, -4.4, -3.5), [up(x - .45, x + .45, -8.99, -4.4) for x in (-9.1, -6.6, -4.2, 2, 5.2, 8.5)])
    K('fire', [quad((x - w, -9.02, .1), (x + w, -9.02, .1), (x + w, -9.02, 1.02), (x - w, -9.02, 1.02)) for x, w in ((fx, .55), (-9.1, .45), (-6.6, .45), (-4.2, .45), (2, .45), (5.2, .45), (8.5, .45))]); K('earth', [bx(w, 3.6, .3, x, -6.8, .9) for x, w in ((-7.85, 1.3), (-5.4, 1.2), (.4, 2), (3.6, 2), (6.85, 2))])
    K('brickDark', [bx(1.1, 1.1, 1.6, x, -8.4, 0) for x in X]); K('rust', L([(.8, 1), (1.05, 2.5), (1.05, 2.7), (.85, 2.6)], 8, 8.6, -2.2)); K('fire', L([(.95, 2.55), (0, 2.6)], 8, 8.6, -2.2))
    return K.out()
def tipple(): # coal wagons pushed over the road, 18 m high, clear under 10 m
    K = Kit(); PX = [-13.6 + 27.2 * i / 8 for i in range(9)]
    for s in (-1, 1):
        K('stoneGrey', bx(4.2, 7.4, 1.5, s * 16.8, 0, c=.2)); K('brick', taper(3.6, 6.6, 3.1, 5.6, 9, s * 16.7, 0, 1.5)); K('stone', bx(3.9, 6.4, .7, s * 16.7, 0, 10.5), bx(3.7, 6.7, .4, s * 16.7, 0, 5.4)); K('brickDark', [shift(pane(1.9, 2.4, 3, 0), s * 16.7, y, 1.5) if y < 0 else shift(shift(pane(1.9, 2.4, 3, 0), rz=math.pi), s * 16.7, y, 1.5) for y in (-3.36, 3.36)])
        K('iron', [bar((s * 19.3, y, 12), (s * 19.3, y, 0), .4) for y in (-1.9, 1.9)], bar((s * 19.3, -1.9, 1), (s * 19.3, 1.9, 6), .2), bar((s * 19.3, 1.9, 6), (s * 19.3, -1.9, 11), .2))
    for y in (-2, 2): # riveted girders: crosses between the posts
        K('iron', bx(40, .5, .55, 0, y, 11.2), bx(40, .5, .5, 0, y, 14.2), [bar((x, y, 11.5), (x, y, 14.4), .34) for x in PX], [bar((a, y, 11.6), (b, y, 14.3), .24) if i % 2 else bar((a, y, 14.3), (b, y, 11.6), .24) for i, (a, b) in enumerate(zip(PX, PX[1:]))], [bx(.9, .7, 3.5, s * 15.2, y, 11.2) for s in (-1, 1)])
        K('iron', [bar((x, y * 1.12, 14.7), (x, y * 1.12, 15.8), .12) for x in range(-18, 19, 6)], bar((-19.8, y * 1.12, 15.8), (19.8, y * 1.12, 15.8), .12)); K('steel', bx(40, .16, .18, 0, y * .38, 14.95))
    K('woodDark', bx(40, 4.4, .28, 0, 0, 14.68)); K('rust', [b for x in (-6.8, 0, 6.8) for b in (taper(1.3, 1.2, 3.4, 3.2, 2.2, x, 0, 10.6), bx(1.1, 1, .5, x, 0, 10.15))], [bx(3.4, 3.2, 1.9, x, 0, 12.8) for x in (-6.8, 0, 6.8)]); K('paintRed', [bx(3.5, .1, .5, x, y, 13.9) for x in (-6.8, 0, 6.8) for y in (-1.65, 1.65)])
    for i, x in enumerate((-13.4, -9.4, -5.4, -1.4, 2.6)): # the string of wagons
        K(('paintRed', 'ochre', 'paintGreen')[i % 3], taper(2.3, 1.7, 3.3, 2.5, 1.55, x, 0, 15.65)); K('iron', bx(3, 1, .25, x, 0, 15.45)); K('coal', taper(3, 2.2, 1, .7, .75, x, 0, 17.2)); K('paintBlack', [hexa(x + e, y, 15.45, .42, y) for e in (-.95, .95) for y in (-.86, .86)])
    K('paintGreen', bx(3.6, 3.4, 2.4, 9.6, 0, 14.96)); K('window', quad((8.4, -1.72, 15.8), (10.8, -1.72, 15.8), (10.8, -1.72, 16.9), (8.4, -1.72, 16.9)), quad((10.8, 1.72, 15.8), (8.4, 1.72, 15.8), (8.4, 1.72, 16.9), (10.8, 1.72, 16.9))); K('tin', quad((7.4, -2.2, 17.2), (11.8, -2.2, 17.2), (11.8, 0, 18.3), (7.4, 0, 18.3)), quad((11.8, 2.2, 17.2), (7.4, 2.2, 17.2), (7.4, 0, 18.3), (11.8, 0, 18.3))) # winding cabin
    return K.out()
def gantry(): # travelling crane over the road, its slings ready for a coach, broadside to the race
    K = Kit(); red = lambda i: 'paintRed' if i % 2 else 'white'; N = 11
    for y in (-1.9, 1.9): [K(red(i), bar((-17.5 + 35 * i / N, y, 17.1), (-17.5 + 35 * (i + 1) / N, y, 17.1), .75, 1.7)) for i in range(N)]
    K('iron', [bx(.5, 4.6, 1.5, s * 17.3, 0, 16.3) for s in (-1, 1)])
    for s in (-1, 1):
        K('iron', bx(1.7, 11, 1, s * 15.6, 0, .5, .12)); K('paintBlack', [shift(disc(0, 0, 0, .6, .5, 5), s * 15.6 - s * .72, y, .6, math.pi / 2) for y in (-4.4, -3, 3, 4.4)])
        for y in (-1, 1):
            A, B = Vector((s * 15.6, y * 4.5, 1.4)), Vector((s * 15.6, y * 1.9, 16.3)); [K(red(i), bar(A.lerp(B, i * .1), A.lerp(B, (i + 1) * .1), .85)) for i in range(4)]; K('iron', bar(A.lerp(B, .4), B, .8)); K('iron', bar((s * 15.6, y * 2, 14), (s * 12.6, y * 1.9, 16.3), .4))
        K('iron', bar((s * 15.6, -3.4, 7.4), (s * 15.6, 3.4, 7.4), .5), bar((s * 15.6, -4.2, 2.6), (s * 15.6, 3.4, 7.4), .28), bar((s * 15.6, 3.4, 7.4), (s * 15.6, -2.2, 14.4), .28))
    # crab, winch and chains
    K('iron', bx(9, 4.6, .4, 0, 0, 17.95), [tube((x, -1.2, 18.9), (x, 1.2, 18.9), .8, .8, 6) for x in (-3.6, 3.6)]); K('paintGreen', bx(2.4, 2.6, 1.5, 0, 0, 18.35)); K('tin', quad((-1.6, -1.8, 19.8), (1.6, -1.8, 19.8), (1.6, 0, 20.6), (-1.6, 0, 20.6)), quad((1.6, 1.8, 19.8), (-1.6, 1.8, 19.8), (-1.6, 0, 20.6), (1.6, 0, 20.6)))
    K('dark', [bar((x, y, 17.9), (x, y * 6, 10.1), .2) for x in (-3.4, 3.4) for y in (-.3, .3)]); K('iron', [bar((x, -1.9, 10.05), (x, 1.9, 10.05), .3) for x in (-3.4, 3.4)]) # slings under the coach, which scenery-steam-soul.js hangs there
    return K.out()
def casting(): # 12 x 4.6 m, beside the road: the iron runs from the ladle to the moulds
    K = Kit(); K('brickDark', bx(12, 4.6, .55)); K('earth', [bx(8.6, .5, .3, -1.5, y, .55) for y in (-.15, 1.05)]); up = lambda x0, x1, y0, y1, z: quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))
    K('fire', up(-5.8, 3.6, .1, .8, .72)); X = [-5.2 + i * 1.5 for i in range(6)]
    for x in X: K('iron', taper(1.15, 1.7, 1, 1.5, .55, x, -1.4, .55)); K('fire', up(x - .36, x + .36, -2, -.7, 1.12), up(x - .17, x + .17, -.8, .1, .74))
    K('brickDark', bx(1.9, 2.4, 1.4, 4.7, .4, .55)); K('iron', [bar((4.7, .4 + s * 1.5, .5), (4.7, .4 + s * 1.5, 4.1), .32) for s in (-1, 1)])
    T = lambda b: shift(lean(b, -.38), 4.95, .4, 2.05); L = lambda P: T(lathe(P, 9)); K('iron', L([(0, 0), (.95, 0), (1.25, 1.9), (1.25, 2.2), (1.05, 2.2), (1, 1.95)])); K('rust', L([(1.15, .9), (1.24, .9), (1.3, 1.3)])); K('fire', L([(1.06, 2.02), (0, 2.06)])); K('fire', stem([(3.75, .4, 4.1, .26), (3.3, .4, 3.4, .2), (3.15, .4, .7, .26)], 4)) # tilted: the iron pours
    return K.out()

SETS = {}
for f, e in ((0, ''), (1, 'Far')):
    SETS['banyan' + e] = banyan(f)
    for k in range(3): SETS['giant%d%s' % (k, e)] = giant(k, f); SETS['bay%d%s' % (k, e)] = bay(k, f)
SETS |= {'gate': gate(), 'falls': falls(), 'ropes': ropes(), 'stacks': stacks(), 'furnace': furnace(), 'tipple': tipple(), 'gantry': gantry(), 'casting': casting()}
export(SETS, 'steam_gorge')
