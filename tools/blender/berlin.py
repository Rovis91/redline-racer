# The models of "berlin" (Road to Berlin), made by script: the Sherman in pieces, then the scenery in the order of the road (landing craft, bocage, Caen, Ardennes, Rhine, Berlin). What is in ruins comes from one generator: a skyline bitten by the bombs, that every wall of the house follows.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/berlin.py -- src/maps/berlin/shapes-berlin-blender.js
# Metres, origin at the foot in the middle, x along the front, the front towards -Y (+Z in the game); the Sherman and its pieces look towards +X. What is under z = 0 is the foot, stretched by the placement. Zones = materials (shapes-berlin-sculpt.js).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils.geometry import tessellate_polygon

TAU = math.tau
class Kit: # gathers volumes by zone
    def __init__(k): k.z = {}
    def __call__(k, zone, *L): # volumes, or lists of volumes
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b)
            else: k.z.setdefault(zone, []).append(b)
    def out(k): return [(z, obj(join(L))) for z, L in k.z.items()]
def bx(w, d, h, x=0, y=0, z=0, c=0, rz=0): # a box standing on z; c: its edges cut
    bm = box(w, d, h, (x, y, z + h / 2), rz)
    if c: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=c, segments=1, affect='EDGES')
    return bm
def shift(bm, x=0, y=0, z=0, rz=0, k=1): # sizes, turns, then moves a volume
    c, s = math.cos(rz), math.sin(rz)
    for v in bm.verts: a, b = v.co.x * k, v.co.y * k; v.co = Vector((a * c - b * s + x, a * s + b * c + y, v.co.z * k + z))
    return bm
def tilt(bm, rx, ry, at): # a volume built round 0, tipped over and put at `at`
    from mathutils import Euler
    m = Euler((rx, ry, 0)).to_matrix()
    for v in bm.verts: v.co = m @ v.co + Vector(at)
    return bm
def bm_of(o): bm = bmesh.new(); bm.from_mesh(o.data); return bm
def beam(a, b, w, h=None): # a square bar from a to b
    a, b = Vector(a), Vector(b); bm = box((b - a).length, w, h or w, (0, 0, 0)); q = (b - a).to_track_quat('X', 'Z')
    for v in bm.verts: v.co = q @ v.co + (a + b) / 2
    return bm
def lump(bm, tris): # a volume brought down to `tris` triangles
    o = bake(obj(bm), ('TRIANGULATE', {})); return bm_of(bake(o, ('DECIMATE', dict(ratio=min(1, tris / len(o.data.polygons))))))
def arc(r, z, n, x=0, a0=0, a1=math.pi): return [(x + math.cos(a0 + (a1 - a0) * i / n) * r, z + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)]
def opening(x, z, w, h, top=0, n=5): # the outline of a hole, clockwise: top = 0 flat, 1 round, 2 pointed
    r = w / 2
    if not top: return [(x - r, z), (x - r, z + h), (x + r, z + h), (x + r, z)]
    if top == 1: return [(x - r, z)] + arc(r, z + h - r, n, x)[::-1] + [(x + r, z)]
    return [(x - r, z), (x - r, z + h - w), (x - r * .72, z + h - w * .42), (x, z + h), (x + r * .72, z + h - w * .42), (x + r, z + h - w), (x + r, z)]
def wall(P, H, t): # a wall t m thick, its face at y = 0 looking to -Y: P its outline in (x, z), counterclockwise, H its holes, clockwise. Three volumes: the face, the edges and reveals, the back
    L = [P] + H; pts = [p for l in L for p in l]; T = tessellate_polygon([[Vector((x, z, 0)) for x, z in l] for l in L]); out = []
    for y, sign in ((0, 1), (t, -1)):
        bm = bmesh.new(); V = [bm.verts.new((x, y, z)) for x, z in pts]
        for a, b, c in T:
            (ax, az), (bx_, bz), (cx, cz) = pts[a], pts[b], pts[c]; s = (bx_ - ax) * (cz - az) - (bz - az) * (cx - ax)
            if abs(s) > 1e-6: bm.faces.new((V[a], V[b], V[c]) if s * sign > 0 else (V[a], V[c], V[b]))
        out.append(bm)
    e = bmesh.new()
    for l in L:
        for (ax, az), (bx_, bz) in zip(l, l[1:] + l[:1]): e.faces.new([e.verts.new(p) for p in ((ax, 0, az), (ax, t, az), (bx_, t, bz), (bx_, 0, bz))])
    return out[0], e, out[1]

# ---------- ruins ----------
def ground(x, y): return noise.noise(Vector((x * .9, y * .9, 3.7))) # -1 to 1, the same for two walls that meet
def skyline(base, bites, low=.8): # height of the walls at (x, y): base(x, y), less the bites (x, y, radius, depth); broken courses half a metre high
    def f(x, y):
        h = base(x, y); loss = max([dep * max(0, min(1, 1.35 * (1 - math.hypot(x - a, y - b) / r))) for a, b, r, dep in bites] or [0])
        return h if loss < .4 else max(low, round((h - loss + ground(x, y) * 1.6) * 2) / 2)
    return f
def facade(K, L, sky, rows, bay, at, out, edge, inn='inside', t=.55, sill='trim', blank=0, rnd=random, far=0, step=.5): # one wall of a ruin, L m long, its middle at `at` = (x, y, turn). rows: [(sill, height, width, top)] of the windows, storey by storey; a window the sky cuts stays open at the top
    X, Y, rz = at; c, s = math.cos(rz), math.sin(rz); S = lambda x: sky(X + c * x, Y + s * x); n = max(1, round(L / bay)); bw = L / n; T = [(-L / 2, S(-L / 2))]; holes, sills, dark = [], [], []
    for i in range(n):
        m = -L / 2 + (i + .5) * bw; shut = rnd.random() < blank; W = max(r[2] for r in rows) if rows else bw * .4; a, b = m - W / 2, m + W / 2; h = [S(a), S(m), S(b)]; broken = None
        for z, wh, ww, top in ([] if shut else rows):
            ww = min(ww, bw - .7)
            if z + wh + .4 < min(h): (dark if far else holes).append((m, z, ww, wh, top)); sills.append((m, z, ww))
            elif z + .3 < min(h) and max(h) < z + wh + 3 and broken is None: broken = (z, ww)
        if broken: z, ww = broken; T += [(m - ww / 2, max(h[0], z + .3)), (m - ww / 2, z), (m + ww / 2, z), (m + ww / 2, max(h[2], z + .3))]
        elif max(h) - min(h) > .05 or abs(h[1] - T[-1][1]) > .05: T += list(zip((a, m, b), h))
        if i < n - 1: T.append((m + bw / 2, S(m + bw / 2)))
    T.append((L / 2, S(L / 2))); Q = [T[0]] # no point in the middle of a straight line
    for p, q in zip(T[1:], T[2:] + [None]):
        o = Q[-1]
        if q and abs((p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0])) < 1e-4: continue
        if abs(p[0] - o[0]) + abs(p[1] - o[1]) > .02: Q.append(p)
    P = [(-L / 2, -.5), (L / 2, -.5)] + Q[::-1]; f, e, k = wall(P, [opening(*h) for h in holes], t); put = lambda z, b: K(z, shift(b, X, Y, 0, rz)); put(out, f); put(edge, e); put(inn, k)
    for m, z, ww, wh, top in dark: g = bmesh.new(); g.faces.new([g.verts.new((x, -.12, q)) for x, q in opening(m, z, ww, wh, top, 3)[::-1]]); put('dark', g)
    if sill and not far:
        for m, z, ww in sills:
            if z > .6: put(sill, bx(ww + .5, .4, .25, m, -.05, z - .25))
    return sills
def band(K, zone, L, sky, z, h, out, at, n=8): # a string course, only where the wall behind it still stands
    X, Y, rz = at; c, s = math.cos(rz), math.sin(rz); run = None
    for i in range(n + 1):
        a, b = -L / 2 + L * i / n, -L / 2 + L * (i + 1) / n; ok = i < n and all(sky(X + c * x, Y + s * x) > z + h - .05 for x in (a, (a + b) / 2, b))
        if ok and run is None: run = a
        if not ok and run is not None: K(zone, shift(bx(a - run + (out if a > L / 2 - .1 else 0) + (out if run < -L / 2 + .1 else 0), out + .3, h, (a + run) / 2, .15 - out / 2, z), X, Y, 0, rz)); run = None
def heap(w, d, h, x=0, y=0, seed=0, n=10, z=0): # a heap of rubble in large facets
    rnd = random.Random(seed); bm = bmesh.new(); R = []
    for r, q in ((1, -.5), (.93, .1), (.62, .55), (.28, .92)): R.append([bm.verts.new((x + math.cos(i / n * TAU) * w / 2 * r * rnd.uniform(.8, 1), y + math.sin(i / n * TAU) * d / 2 * r * rnd.uniform(.8, 1), z + (q if q < 0 else q * h * rnd.uniform(.7, 1.05)))) for i in range(n)])
    top = bm.verts.new((x, y, z + h))
    for a, b in zip(R, R[1:]): [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]
    [bm.faces.new((R[-1][i], R[-1][(i + 1) % n], top)) for i in range(n)]; return bm
def debris(K, w, d, h, x, y, seed, blocks=6, beams=4, m='brick'): # what sticks out of a heap: broken blocks of wall and burnt beams
    rnd = random.Random(seed + 90)
    for _ in range(blocks): a, q = rnd.uniform(0, TAU), rnd.uniform(.2, .85); s = rnd.uniform(.6, 1.5); K(m, tilt(box(s * 1.5, s, s * .7, (0, 0, 0)), rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), (x + math.cos(a) * w / 2 * q, y + math.sin(a) * d / 2 * q, h * (1 - q) + .25)))
    for _ in range(beams): a = rnd.uniform(0, TAU); p = Vector((x + math.cos(a) * w * .3, y + math.sin(a) * d * .3, h * .2)); K('char', beam(p, p + Vector((rnd.uniform(-1.6, 1.6), rnd.uniform(-1.6, 1.6), rnd.uniform(1.6, 3.4))), .26))
def roofing(K, x0, x1, d, z, h, zone, over=.5, t=.3, y=0): # a roof along x, from the eaves z to the ridge z + h
    e = d / 2 + over; k = h / (d / 2); lo = z - over * k; P = [(-e, lo), (0, z + h), (e, lo), (e, lo + t), (0, z + h + t * 1.3), (-e, lo + t)]; r = shift(prism(P, -x1, -x0), rz=math.pi / 2); [setattr(v.co, 'y', v.co.y + y) for v in r.verts]; K(zone, r)
def rafters(K, xs, d, z, h, y=0, m='char'): K(m, [beam((x, y + s * d / 2, z), (x, y, z + h), .2, .26) for x in xs for s in (-1, 1)])
def floorslab(K, x0, x1, y0, y1, z, seed): # what is left of a floor: a slab with a torn edge towards -Y, the ends of its joists
    rnd = random.Random(seed); n = 5; P = [(x1, y1), (x0, y1)] + [(x0 + (x1 - x0) * i / n, y0 + rnd.uniform(-.2, 1) * (y1 - y0) * .5) for i in range(n + 1)]; bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z)) for x, y in P]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); [setattr(v.co, 'z', z + .35) for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); K('floor', bm)
    K('char', [bx(.22, rnd.uniform(.8, 1.8), .24, x0 + (x1 - x0) * (i + .5) / 4, y0 + (y1 - y0) * .1, z - .22) for i in range(4)])
def shell(K, w, d, sky, front, sides, bay, out, edge, side=None, rnd=random, far=0, back=None, **o): # the four walls of a ruin; side: the matter of the gables
    y, x = d / 2, w / 2; A = [(w, (0, -y, 0), front, out), (d - 1.1, (x, 0, math.pi / 2), sides, side or out), (w, (0, y, math.pi), front if back is None else back, out), (d - 1.1, (-x, 0, -math.pi / 2), sides, side or out)]
    for i, (L, at, rows, m) in enumerate(A): facade(K, L, sky, rows, bay, at, m, edge, rnd=rnd, far=far, **({**o, 'sill': 0} if i else o))
    return A

HOUSES = [ # Caen: footprint, eaves, ridge above them, storeys, bites (x, y, radius, depth), roof left standing (x0, x1)
    dict(w=20, d=16, e=7.8, r=4.2, n=2, bites=[(9, -8, 13, 9)], roof=(-9, -3), bay=3.4), # the corner blown out, a chimney gable on the left
    dict(w=28, d=16, e=9.6, r=4.4, n=3, bites=[(2, -9, 11, 7), (13, 8, 9, 6)], roof=None, bay=3.5), # a long gutted front between two gables
    dict(w=16, d=24, e=7.4, r=3.6, n=2, bites=[(-7, -4, 12, 7), (3, 12, 9, 4)], roof=None, bay=3.3), # the narrow house, open on its left side
    dict(w=24, d=22, e=10.4, r=4.6, n=3, bites=[(-12, -11, 14, 11), (-5, 12, 8, 5)], roof=(3, 11), bay=3.6)] # the big corner house, half of its roof left
def house(v, far=0): # a town house of Caen in pale limestone: gables with their chimneys, shutters, floors open to the sky
    K = Kit(); o = HOUSES[v]; w, d, e, r, n = o['w'] - 2, o['d'] - 2, o['e'], o['r'], o['n']; rnd = random.Random(40 + v); st = (e - .6) / n; y = d / 2
    sky = skyline(lambda a, b: e + (r * max(0, 1 - abs(b) / y) if abs(a) > w / 2 - .6 else 0), o['bites']); up = [(st * i + 1.15, st - 1.75, 1.35, 0) for i in range(1, n)]; front = [(.15, 2.75, 2.1, 1 if v % 2 else 0)] + up; sides = [(1.2, 1.6, 1.2, 0)] + up
    A = shell(K, w, d, sky, front, sides, o['bay'], 'stone', 'stone', rnd=rnd, far=far, blank=.12, sill='trim')
    for L, at, rows, m in (A[:1] if far else A[::2]): [band(K, 'trim', L, sky, z, .3, .22, at) for z in ((e - .3,) if far else (st - .05, e - .3))]
    for s in (-1, 1): # chimneys on the gables that hold
        if sky(s * w / 2, 0) > e + r - .1: K('brick', bx(1.1, 2.4, 2.1, s * (w / 2 - .5), 0, e + r - .9)); K('trim', bx(1.4, 2.7, .3, s * (w / 2 - .5), 0, e + r + 1.1)) if not far else 0
    if o['roof']: a, b = o['roof']; roofing(K, a, b, d, e - .1, r, 'slate'); rafters(K, [b + 1.3 + i * 1.5 for i in range(3)] if a < 0 else [a - 1.3 - i * 1.5 for i in range(3)], d, e, r) if not far else 0
    bx0, by0 = o['bites'][0][:2]; K('rubble', heap(w * .95, d * .9, 2.6 + .3 * v, bx0 * .22, by0 * .25, v, 10 if far else 12))
    if far: return K.out()
    K('rubble', heap(min(9, w * .55), 6, 1.7, max(-w / 2 + 3.6, min(w / 2 - 3.6, bx0 * .72)), -y + 1.9, v + 20, 8)); debris(K, w * .8, d * .8, 2.4, bx0 * .3, by0 * .3, v, 7, 5, 'stone')
    for i in range(1, n): floorslab(K, -w / 2 + .5, w / 2 - .5, y - 5.5, y - .5, st * i, v * 5 + i) if v != 2 else floorslab(K, 0, w / 2 - .5, -y + 6, y - 6, st * i, i)
    for i in range(1, n): # shutters, some hanging askew
        for k in range(round(w / o['bay'])):
            c = -w / 2 + (k + .5) * w / round(w / o['bay']); z = st * i + 1.15
            if min(sky(c - 1.4, -y), sky(c, -y), sky(c + 1.4, -y)) > z + st - 1.3 and rnd.random() < .7:
                for s in (-1, 1):
                    if rnd.random() < .8: K('shutter', tilt(box(.62, .12, st - 1.8, (0, 0, 0)), 0, rnd.choice((0, 0, 0, .22 * s)), (c + s * 1.02, -y - .1, z + (st - 1.8) / 2)))
    return K.out()

BLOCKS = [ # Berlin: footprint, height, storeys, bites
    dict(w=24, d=20, H=20, n=5, bites=[(4, -10, 11, 14), (-9, 10, 9, 8)], bay=3.3), # the middle of the front fallen in
    dict(w=30, d=18, H=24, n=6, bites=[(15, 9, 17, 17), (-3, 12, 10, 14), (-11, -9, 6, 6)], bay=3.4), # a front standing with nothing behind it
    dict(w=18, d=24, H=16, n=4, bites=[(9, -12, 15, 12)], bay=3.4), # the corner gone
    dict(w=26, d=24, H=22, n=5, bites=[(-13, -4, 13, 16), (13, 12, 10, 9)], bay=3.6)] # split by a bomb from the left
def tenement(v, far=0): # a Berlin apartment block: grey plaster over brick, a rusticated ground floor with its shops, cornices, blind fire walls on the sides
    K = Kit(); o = BLOCKS[v]; w, d, H, n = o['w'] - 2, o['d'] - 2, o['H'], o['n']; rnd = random.Random(60 + v); g = 4.4; st = (H - 1.3 - g) / (n - 1); y = d / 2; x = w / 2
    sky = skyline(lambda a, b: H, o['bites'], 1.5); up = [(g + st * i + .95, st - 1.5, 1.45, 1 if i == n - 2 and v == 2 else 0) for i in range(n - 1)]
    A = shell(K, w, d, sky, [(.15, 3.3, 2.3, v % 2)] + up, [], o['bay'], 'render', 'brick', 'brick', rnd=rnd, far=far, blank=.06, back=[(1.2, 2, 1.4, 0)] + up)
    for L, at, rows, m in A[:1] + ([] if far else A[2:3]): band(K, 'trim', L, sky, g - .25, .5, .4, at, 12); band(K, 'trim', L, sky, H - 1, .9, .75, at, 12); [band(K, 'trim', L, sky, g + st * i - .1, .28, .22, at, 10) for i in range(2, n - 1, 2)] if not far else 0
    bx0, by0 = o['bites'][0][:2]; K('rubble', heap(w * .96, d * .92, 4 + .4 * v, bx0 * .3, by0 * .3, v + 7, 10 if far else 13))
    if sky(-x * .45, 0) and not far: # a party wall inside, one flat deep, with the marks of the floors
        for a in ((-x * .38, x * .42) if v != 2 else (-x * .2,)): facade(K, d - 1.2, lambda p, q: max(3, sky(p, q) - 1.5 + ground(p + 9, q) * 2), [(g + st * i + .3, 2.1, 1.1, 0) for i in range(n - 2)], 6, (a, 0, math.pi / 2), 'inside', 'brick', rnd=rnd, sill=0, t=.4, blank=.3)
    if far: return K.out()
    for i, (s, q) in enumerate(((-1, .35), (1, .3))): # chimney stacks on the fire walls
        if sky(s * x, y * q) > H - .1: K('brick', bx(1.2, 2.6, 2, s * (x - .6), y * q, H - .3)); K('trim', bx(1.5, 2.9, .3, s * (x - .6), y * q, H + 1.7))
    K('rubble', heap(min(11, w * .5), 6.4, 2.5, max(-x + 4.5, min(x - 4.5, bx0 * .7)), max(-y + 1.9, min(y - 2, by0)) if v != 1 else -y + 2.2, v + 30, 9)); debris(K, w * .85, d * .85, 3.4, bx0 * .35, by0 * .35, v + 10, 9, 6)
    for i in range(0, n - 1): a, b = (-x + .6, x - .6) if v != 3 else (0, x - .6); floorslab(K, a, b, -y + 3.4, -y + .6, g + st * i, v * 9 + i) if v == 1 else floorslab(K, a, b if v != 2 else 0, y - 6, y - .6, g + st * i, v * 9 + i)
    for k in range(round(w / o['bay'])): # balconies of iron and stone, window heads on the first floor
        c = -x + (k + .5) * w / round(w / o['bay'])
        if min(sky(c - 1.3, -y), sky(c, -y), sky(c + 1.3, -y)) > g + st + 1:
            K('trim', bx(2.1, .4, .3, c, -y - .1, g + st - .5))
            if k % 3 == 1: K('trim', bx(2.6, 1, .3, c, -y - .45, g - .05)); K('iron', bx(2.6, .1, .95, c, -y - .9, g + .25), bx(.1, .9, .95, c - 1.25, -y - .45, g + .25), bx(.1, .9, .95, c + 1.25, -y - .45, g + .25))
    return K.out()

def church(): # ruined church, 16 x 34 x 28 m: the tower at the front keeps two thirds of its spire, the nave has lost its roof; two of its stone arches still cross the sky
    K = Kit(); rnd = random.Random(5); T = 9.4; ty = -8.6 # the tower, 9.4 m square, its middle at ty
    st = skyline(lambda a, b: 21.5, [(5, -4, 5, 3.4)])
    for i, at in enumerate(((0, ty - T / 2, 0), (T / 2, ty, math.pi / 2), (0, ty + T / 2, math.pi), (-T / 2, ty, -math.pi / 2))):
        L = T if i % 2 == 0 else T - 1.6; X, Y, rz = at; c, s = math.cos(rz), math.sin(rz); S = lambda x: st(X + c * x, Y + s * x)
        H = [opening(x, 14.6, 1.7, 5, 2) for x in (-1.7, 1.7)] + ([opening(0, .1, 3, 5.4, 2), opening(0, 8, 2.6, 3.8, 2)] if i == 0 else [opening(0, 8.4, 1.2, 3.4, 2)])
        for z, b in zip(('stone', 'stone', 'inside'), wall([(-L / 2, -.5), (L / 2, -.5)] + [(x * L / 2, S(x * L / 2)) for x in (1, .55, .1, -.4, -1)], H, .8)): K(z, shift(b, X, Y, 0, rz))
        [band(K, 'trim', T, st, z, .45, .3, at, 5) for z in (7, 13.4, 21)]
    for sx in (-1, 1):
        for sy in (-1, 1): X, Y = sx * T / 2, ty + sy * T / 2; K('stone', bx(1.7, 1.7, 7.4, X, Y, -.5), bx(1.35, 1.35, 7, X, Y, 6.9), bx(1.05, 1.05, 7.4, X, Y, 13.9)); K('trim', lathe([(.85, 0), (.7, .3), (0, 2.6)], 4, (X, Y, 21.3), math.pi / 4)) if (sx, sy) != (1, 1) else 0
    # the spire: eight sides from 21.5 to 34 m, slates torn off on the right, its frame showing
    n = 8; p = lambda i, k: (math.cos((i + .5) / n * TAU) * 4.5 * (1 - k), ty + math.sin((i + .5) / n * TAU) * 4.5 * (1 - k), 21.4 + 12.4 * k); s = bmesh.new()
    for i in range(n):
        for a, b, keep in ((0, .33, i not in (0, 7)), (.33, .66, i not in (0, 1, 7)), (.66, 1, i != 0)):
            if keep: q = [p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)] if b < 1 else [p(i, a), p(i + 1, a), p(i, 1)]; s.faces.new([s.verts.new(v) for v in q]); s.faces.new([s.verts.new((v[0] * .96, ty + (v[1] - ty) * .96, v[2] - .05)) for v in q[::-1]])
    K('slate', s); K('char', [beam(p(i, 0), p(i, 1), .26) for i in (0, 1, 2, 7)], [beam(p(i, k), p(i + 1, k), .22) for i in (0, 1, 7) for k in (.33, .66)]); K('iron', beam((0, ty, 33.6), (0, ty, 34.7), .14), beam((-.45, ty, 34.3), (.45, ty, 34.3), .14))
    # the nave, 14 m wide, from the tower to the apse
    y0, y1 = -5.4, 13; L = y1 - y0; ym = (y0 + y1) / 2; sn = skyline(lambda a, b: 10.4 if abs(a) > 5 else 10.4 + 6 * (1 - abs(a) / 7), [(8, 7, 9, 7), (-8, 12, 5, 4)])
    for sx in (-1, 1): facade(K, L, sn, [(3, 5.4, 1.9, 2)], 4.6, (sx * 7, ym, sx * math.pi / 2), 'stone', 'stone', t=.8, sill='trim'); K('stone', [b for i in range(5) for yb in [y0 + i * L / 4] for h in [min(8, sn(sx * 7, yb) - .5)] for b in (bx(1.1, 1.2, h + .5, sx * 7.45, yb, -.5),)])
    G = [(-6.2, -.5), (6.2, -.5), (6.2, 9), (4.4, 12.4), (2.4, 13.4), (.6, 16), (-1.6, 15.2), (-6.2, 10.9)]; [K(z, shift(b, 0, y1, 0, math.pi)) for z, b in zip(('stone', 'stone', 'inside'), wall(G, [opening(0, 3, 3.6, 8.4, 2)], .8))]; K('trim', shift(bx(.35, .5, 7.6, 0, .4, 3), 0, y1, 0, math.pi), shift(bx(3.4, .5, .35, 0, .4, 7), 0, y1, 0, math.pi))
    F = [(-7, -.5), (-4.5, -.5), (-4.5, 13.6), (-7, 10.6)]; [K('stone', shift(prism(F if s > 0 else [(-a, z) for a, z in F][::-1], 0, .8), 0, y0 - .4)) for s in (1, -1)] # the shoulders on each side of the tower
    for yb in (y0 + 5, y0 + 9.6): K('trim', shift(prism([(-6.4, 0), (-5.6, 0), (-5.6, 7), (-4.2, 11), (0, 14.2), (4.2, 11), (5.6, 7), (5.6, 0), (6.4, 0), (6.4, 8), (4.7, 12.2), (0, 15.6), (-4.7, 12.2), (-6.4, 8)], -.45, .45), 0, yb))
    K('rubble', heap(13, 16, 2.6, .6, 5, 3, 12), heap(6, 6, 2, 5, 9.5, 4, 8), heap(5, 4, 1.4, 4.6, -11.6, 5, 7)); debris(K, 12, 13, 2.2, 1, 6, 3, 8, 6, 'stone'); return K.out()

# ---------- the Sherman, 4.6 x 2.1 x 2 m, its gun included; forward = +X. Each piece stands where it is on the tank, but the turret (round its ring), the gun (at its trunnions) and the wheels (at their hub) ----------
def sherman_hull():
    K = Kit(); up = [(1.02, .82), (1.5, .84), (1.02, 1.3), (-1.3, 1.3), (-2.02, 1.14), (-2.12, .82)]; K('olive', bevel_bm(prism(up, -.98, .98), .035)); K('olive', bevel_bm(prism([(1.45, .34), (1.7, .5), (1.72, .78), (1.4, .9), (-2.05, .9), (-2.12, .5), (-1.9, .3)], -.6, .6), .03))
    K('olive', tube((1.5, -.6, .62), (1.5, .6, .62), .31, .31, 10), [tube((1.5, a - .035, .62), (1.5, a + .035, .62), .345, .345, 10) for a in (-.21, .21)]) # the cast nose and its two bolted joints
    K('olive', [bx(.34, .5, .07, .93, s * .42, 1.29, .02) for s in (-1, 1)], [bx(.2, .42, .2, 1.13, s * .42, 1.1, .03) for s in (-1, 1)], [prism([(1.86, .8), (1.92, .84), (1.4, .92), (1.4, .87)], min(a, b), max(a, b)) for a, b in ((.62, 1.04), (-1.04, -.62))]) # hatches of the driver and his mate, their hoods, the mudguards
    K('steel', tube((1.28, -.42, 1.06), (1.62, -.42, 1.08), .035, .025, 6), ball(.1, (1, 1, 1), (1.27, -.42, 1.05), 0, 1, 0, 1), [bx(.12, .1, .16, 1.8, s * .4, .5) for s in (-1, 1)], [bx(.1, .1, .16, -2.16, s * .4, .5) for s in (-1, 1)]) # hull machine gun, tow shackles
    K('lens', [tube((1.4, s * .76, 1.0), (1.47, s * .76, 1.0), .085, .085, 8) for s in (-1, 1)]); K('olive', [beam((1.33, s * .76, 1.13), (1.53, s * .76, 1.13), .03, .24) for s in (-1, 1)]); K('stop', [bx(.05, .14, .09, -2.13, s * .8, .98) for s in (-1, 1)])
    K('steel', [bx(.5, .5, .03, -1.05, s * .32, 1.295) for s in (-1, 1)]); K('dark', bx(.04, .9, .2, -2.12, 0, .62)); K('steel', [tube((-2.1, s * .5, .6), (-2.24, s * .5, .54), .06, .06, 6) for s in (-1, 1)])
    K('link', [tilt(box(.09, .2, .3, (0, 0, 0)), 0, -.82, (1.27 + k * .0, y, 1.13)) for k, y in ((0, -.12), (0, .12), (0, .0))][:2], [bx(.16, .05, .3, -.62 + i * .19, -1.0, .92) for i in range(4)]) # spare track links as extra armour
    K('canvas', tube((-1.66, -.72, 1.33), (-1.66, .3, 1.33), .13, .13, 7), bx(.36, .5, .2, -1.68, .62, 1.2, .04), tube((-1.36, .42, 1.36), (-1.36, .86, 1.36), .085, .085, 6)); K('wood', bx(.62, .16, .24, -.62, .97, .96), beam((-.2, 1.0, 1.0), (.75, 1.0, 1.0), .04), beam((.3, -1.0, 1.02), (.95, -1.0, 1.02), .04)); K('steel', bx(.2, .06, .12, .78, 1.0, .94)) # rolled tarpaulins, crate, tools
    for s in (-1, 1): # three bogies on each side: the cast bracket, its springs, the return roller
        for x in (-1.32, -.25, .82): K('steel', prism([(x - .15, .74), (x + .15, .74), (x + .12, .36), (x - .12, .36)], s * .84 - .13, s * .84 + .13), prism([(x - .4, .24), (x - .3, .18), (x + .3, .18), (x + .4, .24), (x + .1, .42), (x - .1, .42)], s * .84 - .1, s * .84 + .1), tube((x - .2, s * .84 - .15, .74), (x - .2, s * .84 + .15, .74), .075, .075, 6))
    return K.out()
def bevel_bm(bm, w): return bm_of(bevel(bm, w))
def sherman_turret(): # cast, round, with its bustle: 0 = the middle of the ring, on the deck
    K = Kit(); K('olive', bm_of(fuse([ball(.56, (1.05, .98, .62), (.02, 0, .22)), ball(.42, (1, 1, .66), (-.48, 0, .27)), tube((0, 0, -.02), (0, 0, .2), .6, .6, 14), box(.5, .74, .34, (.42, 0, .22)), box(.5, .62, .24, (-.64, 0, .28))], .05, 300))); K('olive', tube((0, 0, -.03), (0, 0, .05), .66, .64, 14))
    K('olive', tube((-.14, .24, .44), (-.14, .24, .58), .25, .22, 10), tube((-.12, -.26, .44), (-.12, -.26, .53), .2, .18, 8), tilt(box(.36, .05, .34, (0, 0, 0)), 0, -.35, (-.36, .24, .68)), bx(.14, .12, .1, .2, -.28, .5)) # cupola, loader's hatch, an open lid, the periscope
    K('steel', tube((-.24, -.02, .5), (-.24, -.02, .72), .03, .03, 5), bx(.36, .09, .11, -.2, -.02, .7), tube((-.02, -.02, .76), (.42, -.02, .78), .024, .016, 5)); K('canvas', bx(.3, .72, .2, -.92, 0, .2, .05)); K('steel', tube((-.6, -.3, .45), (-.72, -.32, 1.35), .012, .008, 3)); return K.out()
def sherman_gun(): # 0 = the trunnions; the muzzle is 1.62 m ahead
    K = Kit(); K('olive', bevel_bm(box(.2, .66, .36, (.06, 0, 0)), .06), tube((.12, 0, 0), (.36, 0, 0), .15, .1, 9), tube((.34, 0, 0), (1.62, 0, 0), .07, .05, 8)); K('steel', tube((1.5, 0, 0), (1.63, 0, 0), .066, .066, 8)); K('dark', tube((1.6, 0, 0), (1.637, 0, 0), .034, .034, 6)); return K.out()
def across(P, n): bm = lathe(P, n); [setattr(v, 'co', Vector((v.co.x, v.co.z, v.co.y))) for v in bm.verts]; bmesh.ops.reverse_faces(bm, faces=bm.faces); return bm # a turned piece, its axle along y
def road_wheel(): # r = 0.2: a rubber tyre, a dished steel disc on both faces
    return [('rubber', obj(join([across([(.2, -.12), (.2, .12)], 9)] + [across([(.2, y), (.14, y)][::k], 9) for y, k in ((.12, 1), (-.12, -1))]))), ('olive', obj(join([across([(.14, y), (0, y * 1.3)][::k], 9) for y, k in ((.12, 1), (-.12, -1))])))]
def toothed(r, n, k): # sprocket (n teeth) or idler, and its hub
    return [('steel', obj(prism([(math.cos(i / (2 * n) * TAU) * r * (1 if i % 2 else k), math.sin(i / (2 * n) * TAU) * r * (1 if i % 2 else k)) for i in range(2 * n)], -.15, .15))), ('olive', obj(tube((0, -.2, 0), (0, .2, 0), .15, .15, 8)))]

# ---------- D-Day ----------
def craft_side(sd): # one side of the landing craft, 110 x 5 x 4 m, the bow to +X; sd = 1: the deck is towards -Y, -1: towards +Y. Hull, inner wall with its uneven frames, gangway, rail
    K = Kit(); rnd = random.Random(3); L = 110; x0, x1 = -55, 55; bow = 43; o = lambda y: y * sd
    def strip(P, a, b, zone): K(zone, shift(prism([(o(y), z) for y, z in P], -b, -a), rz=math.pi / 2)) # a section (depth, height) drawn along x, from a to b
    strip([(-1.5, -.5), (1.6, -.5), (2, 1.4), (2, 4.1), (-1.5, 4.1)], x0, bow, 'ship'); strip([(1.55, 4.1), (2, 4.1), (2, 5), (1.8, 5)], x0, bow, 'ship'); strip([(1.62, -.52), (2.03, .95), (2.03, 1.3), (1.55, -.52)], x0, bow, 'boot'); strip([(-1.75, 4.05), (-1.3, 4.05), (-1.3, 4.3), (-1.75, 4.3)], x0, x1 - 6, 'trim')
    n = 5 # the bow: the outer skin comes in to the ramp
    bm = bmesh.new(); R = [[bm.verts.new((bow + (x1 - bow) * i / n, o(y * (1 - k) + (-1.0 if y > 0 else y) * k), z + (.0 if z < 3 else .55 * i / n))) for y, z in ((-1.5, -.5), (1.6, -.5), (2, 1.4), (2, 5), (1.6, 5), (1.5, 4.1), (-1.5, 4.1))] for i in range(n + 1) for k in [(i / n) ** 2]]
    for a, b in zip(R, R[1:]): [bm.faces.new((a[j], a[(j + 1) % 7], b[(j + 1) % 7], b[j])) for j in range(7)]
    bm.faces.new(R[0]); bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); K('ship', bm)
    x = x0 + 1.5; k = 0
    while x < x1 - 9: # frames of uneven spacing; between them lockers, doors, life rafts, coils
        K('ship', bx(.4, .55, 4.1, x, o(-1.72), 0)); g = rnd.uniform(4.6, 7.4); m = x + g / 2; k += 1
        if k % 5 == 1: K('dark', bx(1.5, .1, 2.2, m, o(-1.52), .5)); K('rust', bx(1.8, .16, .2, m, o(-1.56), 2.75))
        elif k % 5 == 3: K('raft', bx(2.6, .5, 1.5, m, o(-1.75), 1.6, .15)); K('dark', bx(1.7, .54, .7, m, o(-1.75), 2.0))
        elif k % 5 == 4: K('rust', bx(1.7, .3, .7, m, o(-1.62), 1.1, .06))
        else: K('ship', bx(g * .7, .16, .3, m, o(-1.56), 2.3))
        x += g
    P = [x0 + 1 + i * 6.5 for i in range(15)]; K('iron', [bx(.12, .12, 1, x, o(-1.5), 4.2) for x in P], [bx(P[-1] - P[0], .09, .09, (P[0] + P[-1]) / 2, o(-1.5), z) for z in (4.65, 5.12)]) # the rail
    K('ship', [tube((x, o(.2), 4.1), (x, o(.2), 4.95), .4, .28, 7) for x in (-46, -21, 4, 29)], [bx(1.6, .8, .5, x, o(.7), 4.1, .08) for x in (-36, -9, 17)]); K('rubber', [across([(.38, -.17), (.66, -.17), (.66, .17), (.38, .17), (.38, -.17)], 8) for _ in range(6)]); T = K.z['rubber']; [shift(t, -42 + i * 15.5, o(2.0), 2.7) for i, t in enumerate(T)] # ventilators, bollards, tyres as fenders
    return K.out()
def craft_stern(): # closes the landing craft behind the start: 26 x 13 x 10 m, the wheelhouse over the deck, the funnel, the mast; the front (towards the deck) is -Y
    K = Kit(); K('ship', bevel_bm(box(25.6, 6, 5.5, (0, 1.6, 2.25)), .3), bx(20, .3, .5, 0, -1.4, 5), bx(9, 5, 3, 0, 1.6, 5, .1), bx(6.6, 4, 2.6, 0, 1.4, 8, .1), bx(7.4, 4.8, .25, 0, 1.4, 10.6)); K('dark', [bx(1.1, .1, .9, -2.4 + i * 1.6, -.64, 9.1) for i in range(4)], [bx(1, .1, 2, x, -.96, 5.2) for x in (-3, 3)], [bx(1.7, .1, 2.6, x, -1.46, .4) for x in (-7, 0, 7)]); K('boot', bx(25.7, 6.1, 1.3, 0, 1.6, -.5))
    K('ship', tube((-7.6, 2, 5), (-7.6, 2.4, 8.6), 1.1, .9, 9), [tube((x, 1.4, 5), (x, 1.4, 6.6), 1.4, 1.4, 9) for x in (8.6,)]); K('dark', tube((-7.6, 2.3, 8.3), (-7.6, 2.42, 8.75), .92, .92, 9)); K('steel', tube((8.6, 1.2, 6.6), (8.6, -1.4, 8.4), .12, .08, 5), tube((2.4, 2.6, 10.6), (2.4, 2.6, 13), .12, .08, 5), beam((1, 2.6, 12), (3.8, 2.6, 12), .09)); K('raft', [bx(2.4, .5, 1.3, x, -1.65, 3.3, .15) for x in (-10, 10)]); return K.out()
def headland(): # the coast above the beach, 44 x 16 x 30 m: beds of rock split by gullies, turf on top, a broken concrete post on its edge
    nx, ny = 24, 17; bm, top = bmesh.new(), bmesh.new(); V = []
    for i in range(nx + 1):
        for j in range(ny + 1):
            a, b = i / nx * 2 - 1, j / ny * 2 - 1; x, y = a * 22, b * 15; edge = (1 - max(abs(a) ** 2.6, abs(b) ** 2.6)) if max(abs(a), abs(b)) < 1 else 0; g = .5 + .5 * math.sin(a * 11 + 2 * noise.noise(Vector((x * .1, y * .1, 1)))); q = max(0, edge * 2.1 - .42 * g * (1 - edge) - .05); q = min(1, q)
            z = 13.2 * (math.floor(q * 4) / 4 * .62 + q * .38) if q < .98 else 13.2; z *= .66 + .36 * (.5 + .5 * a) * (1 - .3 * b); z += noise.noise(Vector((x * .16, y * .16, 0))) * (1.0 if q > .9 else 1.6) if q > .02 else 0
            on = max(abs(a), abs(b)) == 1; jit = 0 if on else 1; V.append((x + jit * 1.1 * noise.noise(Vector((x * .5, y * .5, 5))), y + jit * 1.1 * noise.noise(Vector((x * .5, y * .5, 9))), -.5 if on else max(-.3, z), q))
    tris = [t for i in range(nx) for j in range(ny) for a in [i * (ny + 1) + j] for t in ((a, a + ny + 1, a + ny + 2), (a, a + ny + 2, a + 1))]; K = Kit(); M = {'rock': bm, 'turf': top}; W = {k: {} for k in M}
    for t in tris:
        p = [Vector(V[i][:3]) for i in t]; nz = (p[1] - p[0]).cross(p[2] - p[0]).normalized().z; k = 'turf' if nz > .55 and sum(V[i][3] for i in t) / 3 > .72 else 'rock'; f = []
        for i in t:
            if i not in W[k]: W[k][i] = M[k].verts.new(V[i][:3])
            f.append(W[k][i])
        M[k].faces.new(f)
    K('rock', bm); K('turf', top); z = 12.4; K('concrete', shift(bevel_bm(prism([(-4, 0), (4, 0), (4, 2.6), (3.2, 3.6), (-3.2, 3.6), (-4, 2.6)], -3, 3), .15), 6, -6, z - 1.6, .25)); K('dark', shift(bx(5.2, .2, .7, 0, -3.02, 1.7), 6, -6, z - 1.6, .25)); K('concrete', tilt(box(4, 2.6, .8, (0, 0, 0)), .35, .5, (12.5, -8.6, z - .6)), tilt(box(2, 1.6, .8, (0, 0, 0)), -.5, .3, (-1, -9.4, z - 2)))
    K('rock', [bm_of(o) for o in [outcrop(31, [(1, (1.3, 1, 1), (0, 0, .4), 7)])]]); r = K.z['rock'].pop(); [setattr(v, 'co', Vector((v.co.x * 9 - 14, v.co.y * 7 - 11, v.co.z * 5.5))) for v in r.verts]; K('rock', r); return K.out()

# ---------- bocage, Ardennes ----------
def hedge(L, seed, far=0): # an earth bank, old trunks, a thick mass of leaves with its humps: L x 5 x 6 m
    K = Kit(); rnd = random.Random(seed); n = max(3, round(L / 3.4)); bank = shift(prism([(-3, -.5), (3, -.5), (2.7, .3), (1.7, 1.05), (-1.6, 1.15), (-2.7, .35)], -L / 2, L / 2), rz=math.pi / 2)
    if not far: bmesh.ops.subdivide_edges(bank, edges=[e for e in bank.edges if e.calc_length() > L * .9], cuts=round(L / 4)); [setattr(v, 'co', v.co + Vector((0, 1, .6)) * .35 * noise.noise(v.co * .4)) for v in bank.verts if v.co.z > 0]
    K('bank', bank); B = []
    for i in range(n): x = -L / 2 + (i + .5) * L / n + rnd.uniform(-.5, .5); x = max(-L / 2 + 1.7, min(L / 2 - 1.7, x)); r = rnd.uniform(1.9, 2.5); top = rnd.uniform(3.6, 5.0); B.append(ball(1, (r * 1.2, rnd.uniform(2.3, 2.8), (top - .5) / 2), (x, rnd.uniform(-.3, .3), (top + .5) / 2), .7, 1.7, seed + i, 2 if not far else 1))
    B.append(ball(1, (2, 2.2, 1.8), (L * (.22 if seed % 2 else -.2), 0, 3.2), .3, 1.2, seed + 50, 2 if not far else 1)); K('leaf', bm_of(fuse(B, .32 if not far else .5, round(L * (15 if not far else 3.2)))))
    if not far: K('leaf2', [lump(ball(1, (1.1, .8, .7), (rnd.uniform(-L / 2 + 2, L / 2 - 2), s * rnd.uniform(1.9, 2.3), rnd.uniform(1.1, 3.1)), .5, 1.5, seed + i + 70, 1), 26) for i in range(round(L / 4)) for s in (-1, 1)]); K('bark', [tube((x, s * 2.35, .2), (x + rnd.uniform(-.7, .7), s * 1.7, 3), .26, .16, 5) for i in range(round(L / 6)) for s in (-1, 1) for x in [rnd.uniform(-L / 2 + 1.5, L / 2 - 1.5)]])
    return K.out()
def fir(v, far=0): # snowy fir, 14 m, 9 m across at the foot: tiers of drooping points, each under its own load of snow
    K = Kit(); rnd = random.Random(v + 3); T = [(1.6, 4.5, 4.6), (4.6, 3.6, 4.2), (7.4, 2.7, 3.7), (10, 1.7, 4)] if v == 0 else [(2.2, 4.3, 3.6), (4.4, 3.8, 3.4), (6.6, 3.0, 3.2), (8.8, 2.2, 2.9), (11, 1.35, 3)]
    if far: T = [(1.4, 4.4, 7), (7, 2.7, 7)]
    K('bark', tube((0, 0, -.5), (0, 0, 5), .42, .3, 4 if far else 6)); n = 5 if far else 7
    for k, (z, r, h) in enumerate(T):
        a0 = k * .9; q = 2 * n if not far else n; P = [(r * (1 if far or i % 2 else .66) * rnd.uniform(.9, 1.06), z + (0 if far else (-.35 if i % 2 else .4)), a0 + i / q * TAU) for i in range(q)]
        for zone, lift in (('needle', 0), ('snow', .3)): # the snow covers the tier down to an uneven edge, the points stay green
            bm = bmesh.new(); top = z + h + lift * .6; c = bm.verts.new((0, 0, top)); R = []
            for i, (m, g, a) in enumerate(P): f = 1 if zone == 'needle' else .72 if far else (.66 if i % 2 else .9) + .1 * math.sin(i * 2.3 + k); R.append(bm.verts.new((math.cos(a) * m * f, math.sin(a) * m * f, z + h + (g - z - h) * f + lift)))
            [bm.faces.new((R[i], R[(i + 1) % q], c)) for i in range(q)]
            if zone == 'needle' and not far: u = bm.verts.new((0, 0, z + h * .3)); [bm.faces.new((R[(i + 1) % q], R[i], u)) for i in range(q)]
            K(zone, bm)
    return K.out()
def snowroof(K, w, d, z, h, x, y, rnd, over=.8, m='wood'): # a roof along x under half a metre of snow, thicker at the eaves
    e = d / 2 + over; k = h / (d / 2); lo = z - over * k
    for zone, P, a in ((m, [(-e, lo), (0, z + h), (e, lo), (e, lo + .25), (0, z + h + .3), (-e, lo + .25)], w / 2 + over), ('snow', [(-e - .15, lo + .2), (0, z + h + .25), (e + .15, lo + .2), (e + .2, lo + .75), (e * .6, lo + (z + h - lo) * .4 + .85), (0, z + h + .85), (-e * .6, lo + (z + h - lo) * .4 + .85), (-e - .2, lo + .75)], w / 2 + over + .15)): K(zone, shift(prism(P, -a, a), x, y, 0, math.pi / 2))
def cottage(K, w, d, h, r, x, y, rnd, m='plaster', beams=1, snow=1, roof='wood'): # a small house along x: stone foot, half-timbered walls, gables, lit or dark windows
    K('stone', bx(w + .16, d + .16, 1.5, x, y, -.5)); K(m, bx(w, d, h, x, y, 0), shift(prism([(-d / 2, h), (d / 2, h), (0, h + r)], -w / 2, w / 2), x, y, 0, math.pi / 2))
    snowroof(K, w, d, h, r, x, y, rnd) if snow else roofing_at(K, w, d, h, r, x, y, roof); n = max(2, round(w / 2.9))
    for s in (-1, 1):
        f = y + s * (d / 2 + .04)
        if beams: K('timber', bx(w + .1, .16, .26, x, f, h - .3), bx(w + .1, .16, .22, x, f, 1), [bx(.24, .16, h - 1.2, x - w / 2 + i * w / n, f, 1) for i in range(n + 1)], [beam((x - w / 2 + (i + .15) * w / n, f, 1.1), (x - w / 2 + (i + .85) * w / n, f, h - .4), .2, .14) for i in ((0, n - 1) if n > 2 else ())])
        for i in range(n):
            c = x - w / 2 + (i + .5) * w / n
            if i == n // 2: K('door', bx(1.15, .16, 2.2, c, f, 0)); K('trim', bx(1.6, .2, .2, c, f, 2.2))
            elif not (beams and i in (0, n - 1) and n > 3): K('glow' if snow and (i + (s > 0)) % 2 else 'dark', bx(1, .12, 1.15, c, f, 1.35)); K('shutter', [bx(.5, .16, 1.25, c + q * .8, f, 1.3) for q in (-1, 1)])
        g = x + s * (w / 2 + .04); K('dark', bx(.12, .9, 1.1, g, y, h + .1)); K('timber', bx(.16, d, .24, g, y, h - .3), beam((g, y - d / 2, h), (g, y, h + r), .16, .26), beam((g, y + d / 2, h), (g, y, h + r), .16, .26)) if beams else 0
def roofing_at(K, w, d, h, r, x, y, zone): n = len(K.z.get(zone, [])); roofing(K, -w / 2 - .6, w / 2 + .6, d, h, r, zone, .7, .35 if zone != 'thatch' else .75); shift(K.z[zone][n], x, y)
def chimney(K, x, y, z, h, m='brick', snow=0): K(m, bx(.95, 1.2, h, x, y, z)); K('snow' if snow else 'trim', bx(1.2, 1.45, .25, x, y, z + h))
def hamlet(): # 34 x 9 x 20 m under the snow: three houses round a yard, a woodpile, a sledge path, drifts against the walls
    K = Kit(); rnd = random.Random(8); cottage(K, 12, 7.4, 4, 3.8, -9.8, 3.6, rnd); cottage(K, 9.5, 7, 3.2, 3.4, 3, -4.4, rnd, 'timber', 0); cottage(K, 8, 7, 3.4, 3.5, 11.6, 4.4, rnd, 'stone', 0); [chimney(K, x, y, z, 2.6, 'stone', 1) for x, y, z in ((-12.4, 4.6, 6), (5.4, -3.6, 5), (9.6, 5.2, 5.2))]
    K('snow', heap(16, 4, .9, -9, -1.6, 1, 9), heap(11, 3.4, .8, 3.4, -8.3, 2, 8), heap(5, 8, 1, 15.6, -2.5, 3, 8), heap(4.6, 5, 1.1, 5, 4.6, 4, 8)); K('wood', [tube((-2.2 + (i % 2) * .22 * 0 + .36 * (i % 5) + .18 * (i // 5 % 2), 6.6, .2 + .33 * (i // 5)), (-2.2 + .36 * (i % 5) + .18 * (i // 5 % 2), 8.4, .2 + .33 * (i // 5)), .19, .19, 5) for i in range(15)]); K('snow', bx(2.3, 2, .25, -1.4, 7.5, 1.15, .08))
    K('timber', [bx(.16, .16, 1.5, -15.4 + i * 2, -7.4, -.3) for i in range(7)], [bx(12.2, .1, .16, -9.4, -7.4, z) for z in (.5, .95)]); return K.out()
def farm(v, far=0): # farm buildings of the bocage, 19 x 8 x 13 m: 0 a stone barn under slate with its cart door, 1 a half-timbered stable under thatch
    K = Kit(); rnd = random.Random(v); w, d, h, r = (17, 11, 4.1, 4) if v == 0 else (17, 10.6, 3.4, 4.4)
    if v and not far: cottage(K, w, d, h, r, 0, 0, rnd, 'plaster', 1, 0, 'thatch'); chimney(K, 4.6, 0, h + r - .8, 1.8); K('straw', heap(4.4, 2, 1.3, -6.2, -5.4, 3, 7)); K('wood', tube((2.6, -6, 0), (2.6, -6, .9), .42, .38, 8)); return K.out()
    m = 'plaster' if v else 'stone'; K(m, bx(w, d, h + .5, 0, 0, -.5), shift(prism([(-d / 2, h), (d / 2, h), (0, h + r)], -w / 2, w / 2), rz=math.pi / 2)); roofing(K, -w / 2 - .5, w / 2 + .5, d, h, r, 'thatch' if v else 'slate', .7, .7 if v else .3)
    K('dark', [bx(3.4 if not v else 1.2, d + .16, 3.3 if not v else 2.1, x, 0, 0) for x in ((-2,) if not v else (0,))], [bx(1, d + .16, 1, x, 0, 1.5) for x in ((3.4, 6.4) if not v else (-5, 5))])
    if far: return K.out()
    K('door', bx(1.75, .14, 3.2, -4.7, -d / 2 - .12, .05), bx(1.75, .14, 3.2, .75, -d / 2 - .12, .05)); K('trim', bx(4.4, .3, .45, -2, -d / 2 - .02, 3.3), [bx(1.5, .3, .28, x, -d / 2 - .02, 2.5) for x in (3.4, 6.4)], [bx(.7, .7, h, sx * w / 2, sy * d / 2, 0) for sx in (-1, 1) for sy in (-1, 1)]); K('dark', [bx(w + .14, 1.3, 1.6, 0, 0, h + .6)])
    K('stone', prism([(0, -.5), (2.2, -.5), (0, 3)], -.5, .5)); q = K.z['stone'].pop(); K('stone', shift(q, w / 2, -2.4)); K('wood', bx(3.4, 1.7, .16, 5.2, -6.0, .75), [across([(0, -.06), (.62, -.06), (.62, .06), (0, .06)], 9) for _ in range(2)]); [shift(t, 5.2, -6 + s, .62) for t, s in zip(K.z['wood'][-2:], (-.9 + .4, .9))]; K('straw', heap(3.6, 1.8, 1.1, -7, -6, 3, 7)); return K.out()
def norman_farm(): # the landmark farm, 26 x 10 x 12 m: a long half-timbered house under a high thatch with irises on its ridge, dormers, a stair tower under a pointed roof
    K = Kit(); rnd = random.Random(2); cottage(K, 23.4, 9, 3.9, 5, -.6, .6, rnd, 'plaster', 1, 0, 'thatch'); K('leaf', [lump(ball(.5, (3.2, .8, .7), (-9.6 + i * 3.7, .6, 9.65), .3, 2, i, 1), 30) for i in range(6)])
    for x in (-8, 4.2): K('plaster', bx(1.9, 3, 1.7, x, -3, 4.2)); K('dark', bx(1.1, .1, 1, x, -4.54, 4.6)); K('timber', [bx(.16, .14, 1.7, x + s * .9, -4.55, 4.2) for s in (-1, 1)]); K('thatch', prism([(x - 1.6, 5.6), (x, 7.2), (x + 1.6, 5.6), (x + 1.6, 6.0), (x, 7.8), (x - 1.6, 6.0)], -5, .2))
    K('plaster', lathe([(1.9, -.5), (1.9, 6)], 8, (9.4, -4, 0))); K('stone', lathe([(2.02, -.5), (2.02, 1.4), (1.9, 1.5)], 8, (9.4, -4, 0))); K('timber', lathe([(1.98, 3.3), (1.98, 3.6)], 8, (9.4, -4, 0)), [bx(.2, .2, 4.6, 9.4 + math.cos(i / 8 * TAU) * 1.88, -4 + math.sin(i / 8 * TAU) * 1.88, 1.4) for i in range(8)]); K('slate', lathe([(2.5, 5.8), (1.2, 8), (0, 10.9)], 8, (9.4, -4, 0))); K('dark', bx(.8, .2, 1.1, 9.4, -5.78, 4.2)); [chimney(K, x, .6, 7.8, 2.2) for x in (-10.6, 7)]
    K('straw', heap(4, 2, 1.3, -11, -5, 3, 7)); K('wood', bx(2.6, .7, .6, -2.4, -5.2, 0)); return K.out()

# ---------- Rhine ----------
def shed(v, far=0): # sheds of the bank, 21 x 7 x 11 m: 0 boards under a rusty tin roof with its lean-to, 1 an open hall on posts over barrels and crates
    K = Kit(); w, d = 19.4, 8.6 if v == 0 else 9.4; h, r = (4.6, 2.3) if v == 0 else (4.4, 2.4)
    roofing(K, -w / 2 - .6, w / 2 + .6, d, h, r, 'tin', .7, .18)
    if v == 0:
        K('wood', bx(w, d, h + .5, 0, 0, -.5), shift(prism([(-d / 2, h), (d / 2, h), (0, h + r)], -w / 2, w / 2), rz=math.pi / 2)); K('dark', bx(4.6, d + .1, 3.7, -2, 0, 0), [bx(1.5, d + .1, 1, x, 0, 2.1) for x in (4.4, 7.4)]); K('tin', shift(prism([(-1.4, 2.6), (1.5, 3.7), (1.5, 3.85), (-1.4, 2.75)], -4.4, 4.4), 4.6, 5.2, 0, -math.pi / 2)) if not far else 0
        if not far: K('door', bx(2.5, .16, 3.8, 1.7, -d / 2 - .16, .1)); K('iron', bx(8.4, .14, .18, -.4, -d / 2 - .2, 3.95)); K('timber', [bx(.24, .2, h, x, s * (d / 2 + .04), 0) for x in (-w / 2, -5.4, 9.6, 5.9) for s in (-1, 1)], [beam((x, -d / 2 - .06, .3), (x + 3.6, -d / 2 - .06, h - .4), .2, .14) for x in (-9.4,)], bx(.18, .18, 2.7, 8.8, 5.2 + .9, 0), bx(.18, .18, 2.7, .4, 5.2 + .9, 0)); K('rust', [tube((8.6, -5 + i * .02, 0), (8.6, -5, .95), .32, .32, 8) for i in (0,)], tube((7.8, -5.1, 0), (7.8, -5.1, .95), .32, .32, 8)); K('wood', bx(1.4, 1, .9, -7.6, -5, 0, 0, .3))
    else:
        K('timber', [bx(.34, .34, h + .6, x, s * (d / 2 - .3), -.5) for x in (-9.4, -4.7, 0, 4.7, 9.4) for s in (-1, 1)], [beam((x, -d / 2, h), (x, d / 2, h), .24, .3) for x in (-9.4, -4.7, 0, 4.7, 9.4)]); K('wood', bx(w, .16, h + .5, 0, d / 2 - .3, -.5), bx(.16, d - .6, h + .5, -w / 2, 0, -.5), shift(prism([(-d / 2, h), (d / 2, h), (0, h + r)], -w / 2 + .1, -w / 2 + .3), rz=math.pi / 2), shift(prism([(-d / 2, h), (d / 2, h), (0, h + r)], w / 2 - .3, w / 2 - .1), rz=math.pi / 2))
        if not far: K('timber', [beam((x, s * (d / 2 - .3), h - 1.2), (x + 1.2, s * (d / 2 - .3), h), .16) for x in (-9.2, -4.6, .1, 4.8) for s in (-1,)]); K('wood', [bx(1.7, 1.5, 1.2, x, y, z, 0, a) for x, y, z, a in ((-7, 1, 0, .1), (-5, 1.6, 0, -.1), (-6.2, 1.3, 1.2, .3), (-7.2, -1.8, 0, .2))]); K('rust', [tube((x, y, z), (x, y, z + .95), .33, .33, 8) for x, y, z in ((2, 1, 0), (2.8, 1.5, 0), (2.4, .3, 0), (2.5, 1, .95), (6.6, -2.6, 0))]); K('canvas', heap(4, 3, 1.7, 6.6, 1.4, 4, 8))
    return K.out()
def truss_bay(): # one bay of the bridge, 10 m along the road (y), its deck at z = 0, the beams outside a road 16 m wide, 8.7 m clear under the cross beams; repeats along y. Its upper beam is at 9 m: the placement raises it into an arch
    K = Kit()
    for s in (-1, 1):
        x = s * 8.95; K('girder', bx(.7, 10, 1.3, x, 0, -.65), bx(.7, 10, .7, x, 0, 8.65), bx(.55, .6, 8.4, x, 0, .5), beam((x, -5, 8.9), (x, 0, .4), .5, .42), beam((x, 5, 8.9), (x, 0, .4), .5, .42), bx(.55, .5, 8.4, x, -4.75, .5)); K('girder', bx(.86, 1.9, 1.3, x, 0, .3), bx(.86, 1.8, 1.1, x, -4.1, 8.1)) # gusset plates
        K('iron', [bx(.1, 10, .1, s * 8.45, 0, z) for z in (.75, 1.25)]); K('wood', bx(1.1, 10, .16, s * 10, 0, -.1)); K('iron', bx(.1, 10, .1, s * 10.5, 0, .95), bx(.1, .1, 1, s * 10.5, 0, 0), bx(.1, .1, 1, s * 10.5, -4.9, 0)) # guard rail, the footway outside
    K('girder', bx(18, .55, .8, 0, 0, 8.75), beam((-8.9, -5, 9.1), (0, 0, 9.1), .34), beam((8.9, -5, 9.1), (0, 0, 9.1), .34), beam((-8.9, 5, 9.1), (0, 0, 9.1), .34), beam((8.9, 5, 9.1), (0, 0, 9.1), .34), [beam((s * 8.8, 0, 7.3), (s * 6.6, 0, 8.8), .3) for s in (-1, 1)])
    K('wood', bx(17.4, 10, .35, 0, 0, -.45)); K('girder', [bx(21, .5, 1, 0, y, -1.5) for y in (-2.5, 2.5)], [bx(.45, 10, .8, x, 0, -1.25) for x in (-4.5, 0, 4.5)]); return K.out()
def bridge_pier(): # a pier in the river, 24 m across the road, 12 m high, 9 m along it: battered courses, a cutwater at each end, a corbelled cap
    K = Kit(); P = lambda k, e: [(-e, -4.1 * k), (e, -4.1 * k), (e + 3.3 * k, 0), (e, 4.1 * k), (-e, 4.1 * k), (-e - 3.3 * k, 0)]; bm = bmesh.new(); R = [[bm.verts.new((x, y, z)) for x, y in P(k, 8.2)] for k, z in ((1.06, -.5), (1.06, 1.2), (.98, 1.4), (.86, 9.6))]
    for a, b in zip(R, R[1:]): [bm.faces.new((a[i], a[(i + 1) % 6], b[(i + 1) % 6], b[i])) for i in range(6)]
    bm.faces.new(R[-1]); K('basalt', bm); K('trim', bx(23, 7.8, .7, 0, 0, 9.5, .15), bx(23.8, 8.8, .6, 0, 0, 10.2, .15)); K('basalt', bx(22, 7.4, 1.2, 0, 0, 10.8)); K('trim', [bx(3, 2.4, .5, s * 8.9, 0, 11.6) for s in (-1, 1)]); return K.out()
def bridge_tower(): # tower at the ends of the bridge, 12 x 24 x 12 m: black basalt, a round stair turret on one corner, loopholes, a corbelled crown of merlons
    K = Kit(); H = [opening(0, .1, 2.8, 4.4, 1)] + [opening(x, z, .95, 2.2, 1, 3) for z in (7.4, 12.4) for x in (-2.2, 2.2)] + [opening(0, 17, 1.6, 2.4, 1, 4)]; w = 10
    for i, a in enumerate((0, math.pi / 2, math.pi, -math.pi / 2)):
        L = w if i % 2 == 0 else w - 1.4; x, y = math.sin(a) * w / 2, -math.cos(a) * w / 2; f, e, b = wall([(-L / 2, -.5), (L / 2, -.5), (L / 2, 20), (-L / 2, 20)], H if i % 2 == 0 else H[1:], .7); [K(z, shift(q, x, y, 0, a)) for z, q in (('basalt', f), ('basalt', e), ('dark', b))]
    K('dark', bx(7.4, 7.4, 19.6, 0, 0, -.2)); K('trim', [bx(10.4, 10.4, .4, 0, 0, z) for z in (5.6, 15.4)], bx(11.2, 11.2, .7, 0, 0, 19.6, .1)); K('basalt', bx(11.6, 11.6, .9, 0, 0, 20.3)); K('dark', bx(9.6, 9.6, .1, 0, 0, 21.2)); K('basalt', [shift(bx(1.9, .8, 1.5, x, -5.4, 21.2), rz=a) for a in (0, math.pi / 2, math.pi, -math.pi / 2) for x in (-5.05 + .8, 0, 3.1)], [bx(.9, .9, 19.8, sx * 5, sy * 5, -.5) for sx, sy in ((-1, -1), (1, 1), (-1, 1))])
    K('basalt', lathe([(1.9, -.5), (1.9, 21.6), (2.25, 22), (2.25, 23)], 10, (4.2, -4.2, 0))); K('slate', lathe([(2.3, 22.9), (0, 24.3)], 10, (4.2, -4.2, 0))); K('dark', [shift(bx(.4, .2, 1.4, 0, -1.88, z), 4.2, -4.2, 0, .7) for z in (3, 8.6, 13.8, 18.4)]); return K.out()
def depot(): # railway depot, 44 x 11 x 22 m: a brick hall with five arched doors, one half of its roof left, the bare trusses of the other; two tracks and a goods wagon in front
    K = Kit(); w, d, y0 = 42, 14, -3; sky = skyline(lambda a, b: 7.2 if abs(a) < 20 else 7.2 + 3.6 * max(0, 1 - abs(b - y0 - d / 2) / 7), [(20, 11, 11, 5), (14, -3, 5, 2.5)])
    facade(K, w, sky, [(.05, 5.6, 5.2, 1)], 8.4, (0, y0, 0), 'brick', 'brick', t=.7, sill=0); facade(K, w, sky, [(2, 3.4, 3, 1)], 6, (0, y0 + d, math.pi), 'brick', 'brick', t=.7); [facade(K, d - 1.4, sky, [(2, 3.4, 2.4, 1)], 6, (s * w / 2, y0 + d / 2, s * math.pi / 2), 'brick', 'brick', t=.7) for s in (-1, 1)]
    K('trim', [bx(1.3, .5, 7.4, -21 + i * 8.4, y0 - .1, -.5) for i in range(5)], bx(29, .6, .4, -6.6, y0 - .1, 6.9)); roofing(K, -21.6, -2, d, 7.1, 3.6, 'tin', .6, .25, y0 + d / 2); K('tin', shift(bx(17, 3, .9, 0, 0, 0), -11.6, y0 + d / 2, 10.4)); K('dark', shift(bx(16, 3.1, .5, 0, 0, 0), -11.6, y0 + d / 2, 10.55))
    for x in (0, 4.4, 8.8, 13.2, 17.6): K('rust', beam((x, y0 + .4, 7), (x, y0 + d / 2, 10.7), .3), beam((x, y0 + d - .4, 7), (x, y0 + d / 2, 10.7), .3), beam((x, y0 + .4, 7), (x, y0 + d - .4, 7), .24), bx(.2, .2, 3.6, x, y0 + d / 2, 7))
    K('rust', bx(19, .26, .26, 9, y0 + d / 2, 10.6)); K('rubble', heap(15, 9, 2, 12, y0 + 7.4, 3, 11), heap(6, 4, 1.4, 17.4, y0 - 1.8, 4, 8)); debris(K, 14, 9, 1.8, 12, y0 + 7, 6, 6, 3)
    K('iron', [bx(.14, 8, .16, x + s * .72, -7, .1) for x in (-16.8, -8.4) for s in (-1, 1)], [bx(40, .14, .16, -1, -8.4 + s * .72, .12) for s in (-1, 1)]); K('timber', [bx(.3, 2.5, .14, -20 + i * 1.9, -8.4, -.02) for i in range(20)])
    K('wood', bx(8.4, 2.6, 2.5, 6, -8.4, 1.15)); K('tin', shift(prism([(-1.45, 3.6), (1.45, 3.6), (.8, 4.05), (-.8, 4.05)], -4.4, 4.4), 6, -8.4, 0, math.pi / 2)); K('iron', bx(8.6, 2.2, .3, 6, -8.4, .85), [shift(across([(0, -.07), (.48, -.07), (.48, .07), (0, .07)], 9), 6 + a, -8.4 + b, .62) for a in (-2.8, 2.8) for b in (-.75, .75)]); K('door', bx(1.9, .12, 2.2, 6, -9.74, 1.3)); K('timber', [bx(.16, .12, 2.5, 6 + x, -9.72, 1.15) for x in (-4.1, -2.1, 2.1, 4.1)]); return K.out()

# ---------- Berlin ----------
def horse(): # 3 m at the ears, a foreleg raised, towards -Y
    B = [ball(.62, (.72, 1.35, .82), (0, .1, 1.72)), ball(.55, (.78, .9, 1.05), (0, -.6, 1.8)), ball(.55, (.8, .9, 1), (0, .75, 1.78)), tube((0, -.85, 1.95), (0, -1.4, 2.8), .38, .23, 7), tube((0, -1.32, 2.86), (0, -1.86, 2.42), .24, .14, 6), tube((0, 1.2, 1.95), (0, 1.55, .9), .17, .09, 5)] + [tube(a, b, .17, .1, 5) for a, b in (((.26, -.8, 1.4), (.26, -1.3, 1.15)), ((.26, -1.3, 1.2), (.26, -1.15, .55)), ((-.26, -.75, 1.4), (-.26, -.85, 0)), ((.26, .95, 1.5), (.26, 1.2, .8)), ((.26, 1.2, .85), (.26, 1.0, 0)), ((-.26, .8, 1.5), (-.26, .85, .75)), ((-.26, .85, .8), (-.26, .6, 0)))]
    return fuse(B, .1, 190)
def team(z): # the quadriga of the gate, 9 x 5 x 6 m, towards -Y: four horses abreast, a chariot, a winged figure with a wreath on her staff
    H = horse(); L = [shift(bm_of(H), -3 + i * 2, -1 - (.25 if i in (1, 2) else 0), z, (-.1, 0, 0, .1)[i]) for i in range(4)]; y = 1.5
    L += [lathe([(1.25, .9), (1.35, 1.2), (1.3, 2.1), (1.45, 2.2), (1.3, 2.15), (1.1, .9)], 10, (0, y, z)), bx(1.9, 1.9, .2, 0, y, z + .8)] + [shift(tilt(tube((0, 0, -.08), (0, 0, .08), .95, .95, 12), 0, math.pi / 2, (s * 1.5, y + .2, .95)), 0, 0, z) for s in (-1, 1)] + [lathe([(.62, 1), (.42, 1.9), (.5, 2.7), (.2, 3.3), (.16, 3.5)], 8, (0, y, z)), ball(.27, (.9, 1, 1.2), (0, y - .03, z + 3.75), 0, 1, 0, 1), tube((.4, y, z + 3), (.95, y - .6, z + 3.3), .13, .1, 5), tube((-.4, y, z + 3), (-.7, y - .7, z + 2.5), .13, .1, 5), tube((.95, y - .6, z + 1.4), (.95, y - .6, z + 4.6), .07, .07, 5)]
    w = [(.15, 2.6), (1.0, 3.1), (1.75, 4.5), (1.5, 3.2), (1.05, 2.0), (.3, 1.7)]; L += [prism([(s * a, z + b) for a, b in w][::s], y + .35, y + .55) for s in (-1, 1)]; ringy = across([(.3, -.06), (.44, -.06), (.44, .06), (.3, .06), (.3, -.06)], 9); L.append(shift(ringy, .95, y - .6, z + 4.9)); return L
def gate(): # over the road: opening 27 m wide and 16 m clear, 62 m wide in all, 12 m deep, 23.7 m high, then the quadriga. Three pillars on each side, each a pair of fluted columns before and behind a wall; the arrival is in front (-Y)
    K = Kit(); H = 16.2; X = (15.15, 22.6, 30)
    for s in (-1, 1):
        for i, x in enumerate(X):
            K('sand', bx(1.7, 7.4, H, s * x, 0, -.0), bx(3.1, 11.4, .55, s * x, 0, -.5), bx(1.9, 7.6, 1.6, s * x, 0, 0, .06))
            for y in (-4.1, 4.1): K('flute', lathe([(1.36, .5), (1.33, 5), (1.12, 14.4)], 12, (s * x, y, 0))); K('sand', lathe([(1.55, .02), (1.55, .42), (1.4, .6)], 12, (s * x, y, 0)), lathe([(1.12, 14.4), (1.3, 14.5), (1.18, 14.7), (1.62, 15.3)], 12, (s * x, y, 0)), bx(3.3, 3.3, .9, s * x, y, 15.3))
            if i: K('dark', bx(.06, 2.2, 3.4, s * (x - .88), 0, 1.6)); K('trim', bx(.3, 2.9, .4, s * (x - .92), 0, 5.1), bx(.16, 3.4, 2.2, s * (x - .88), 0, 9.2)) # doors and reliefs of the side passages
        K('sand', bx(18, 6, .5, s * 22.6, 0, H - .5))
    K('sand', bx(62.2, 11, 1.5, 0, 0, H), bx(61.6, 10.6, 1.5, 0, 0, H + 1.5)) # architrave, frieze; then the cornice, a corner of it shot away
    n = 26; K('trim', [bx(1, .3, 1.35, -30 + i * 60 / n, s * 5.4, H + 1.55) for i in range(n + 1) for s in (-1, 1) if i % 9 != 7], [bx(59.4 if y < 0 else 62.6, 6.3, .7, 1.6 if y < 0 else 0, y, H + 3) for y in (-3.05, 3.05)], bx(42, 9, .5, 0, 0, H + 5.6)); K('sand', bx(41, 8, 2, 0, 0, H + 3.7)); K('frieze', bx(24, 8.5, 1.7, 0, 0, H + 3.8)); K('trim', bx(30, 7.6, .5, 0, 0, H + 6)); K('sand', bx(11, 7, 1.1, 0, 0, H + 6.4, .1))
    K('sand', [bx(16.5 - 4 * k, 7.6 - k, .75, s * (22.4 - k * 1.2), 0, H + 3.7 + k * .7) for s in (-1, 1) for k in (0, 1)]); K('copper', [shift(b, k=1.2) for b in team((H + 7.4) / 1.2)]); K('rubble', heap(5, 3.4, 1.1, -27.4, -5, 2, 7), heap(4, 3, .9, 19, 4.6, 3, 7)); debris(K, 4.5, 3, .8, -27.4, -5, 4, 3, 0, 'sand'); return K.out()
def column(): # monument, 6 x 42 x 6 m: a stepped base, a ring of small columns, a fluted shaft in four drums ringed with gold, a winged figure in gold
    K = Kit(); K('basalt', bx(6, 6, 1.1, 0, 0, -.5, .06), bx(5.4, 5.4, .5, 0, 0, .6)); K('granite', bx(4.9, 4.9, 4.6, 0, 0, 1.1, .1)); K('trim', bx(5.4, 5.4, .5, 0, 0, 5.7, .1)); K('copper', [shift(bx(3.6, .16, 2.4, 0, -2.5, 2.2), rz=i * math.pi / 2) for i in range(4)])
    K('sand', lathe([(1.5, 6.2), (1.5, 10.6)], 10)); K('granite', [tube((math.cos(i / 10 * TAU) * 2.2, math.sin(i / 10 * TAU) * 2.2, 6.2), (math.cos(i / 10 * TAU) * 2.2, math.sin(i / 10 * TAU) * 2.2, 10.2), .24, .2, 6) for i in range(10)]); K('trim', lathe([(2.0, 10.2), (2.6, 10.2), (2.75, 10.9), (2.75, 11.2), (1.4, 11.4)], 14)); z = 11.3
    for k, (r, h) in enumerate(((1.72, 6.6), (1.58, 6.2), (1.44, 5.8), (1.3, 3.6))): K('flute', lathe([(r, z), (r * .95, z + h)], 14)); K('gold', lathe([(r * .97, z + h - .1), (r * 1.13, z + h + .05), (r * 1.13, z + h + .4), (r * .9, z + h + .5)], 14), [bx(.22, .22, 2.4, math.cos(i / 7 * TAU) * r * 1.0, math.sin(i / 7 * TAU) * r * 1.0, z + 1.4 + k * .1) for i in range(7)] if k < 3 else []); z += h + .3
    K('trim', lathe([(1.2, z), (2.0, z + .7), (2.0, z + 1.1), (0, z + 1.1)], 12)); z += 1.1; F = 7 / 4.4 # the figure, 7 m
    K('gold', lathe([(1.0, 0), (.62, 1.6), (.78, 3), (.6, 4), (.25, 4.7), (.2, 5)], 8, (0, 0, z)), ball(.42, (.9, 1, 1.2), (0, 0, z + 5.35), 0, 1, 0, 1), tube((.55, 0, z + 4.3), (1.5, -.7, z + 6.2), .19, .13, 5), across([(.34, -.08), (.52, -.08), (.52, .08), (.34, .08), (.34, -.08)], 8), tube((-.55, 0, z + 4.3), (-1.2, -.6, z + 3.2), .19, .13, 5), tube((-1.2, -.6, z + .6), (-1.2, -.6, z + 6), .08, .08, 5)); shift(K.z['gold'][-3], 1.5, -.7, z + 6.6)
    K('gold', [prism([(s * a, z + b) for a, b in ((.2, 3.4), (1.3, 4.6), (2.7, 6.9), (2.5, 4.6), (1.6, 2.6), (.4, 2.2))][::s], .45, .7) for s in (-1, 1)]); return K.out()

SETS = {'shermanHull': sherman_hull(), 'shermanTurret': sherman_turret(), 'shermanGun': sherman_gun(), 'roadWheel': road_wheel(), 'sprocket': toothed(.32, 11, .86), 'idler': toothed(.26, 5, .97),
    'craftLeft': craft_side(1), 'craftRight': craft_side(-1), 'craftStern': craft_stern(), 'headland': headland(),
    'rock0': [('rock', outcrop(14, [(1, (1.5, 1.2, 1), (0, 0, .4), 8), (.5, (1.2, 1, .8), (1.35, -.6, .2), 5), (.35, (1, 1, .8), (-1.3, .7, .1), 4)]))], 'rock1': [('rock', outcrop(27, [(1, (1.2, 1.3, 1.25), (0, 0, .5), 9), (.45, (1.1, 1, .8), (-1.2, -.6, .2), 5)]))], 'rock2': [('rock', outcrop(38, [(.9, (1.1, 1.2, 1), (-.5, 0, .4), 7), (.75, (1.2, 1.1, .9), (.9, .3, .3), 7)]))],
    'church': church(), 'normanFarm': norman_farm(), 'hamlet': hamlet(), 'truss': truss_bay(), 'pier': bridge_pier(), 'tower': bridge_tower(), 'depot': depot(), 'column': column(), 'gate': gate()}
for f in (0, 1):
    F = 'Far' if f else ''
    for i, L in enumerate((18, 26, 36)): SETS['hedge%d%s' % (i, F)] = hedge(L, 11 + i * 7, f)
    for i in range(2): SETS['farm%d%s' % (i, F)] = farm(i, f); SETS['shed%d%s' % (i, F)] = shed(i, f)
    for i in range(4): SETS['house%d%s' % (i, F)] = house(i, f); SETS['block%d%s' % (i, F)] = tenement(i, f)
    for i in range(1 if f else 2): SETS['fir%d%s' % (i, F)] = fir(i, f)
export(SETS, 'berlin')
