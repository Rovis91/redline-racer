# The Iron Works of "steam" (Indian Steam), modelled by script: maintenance hall, coal stage, engine shed, water tower, store, rolling stock and tools.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/steam-works.py -- src/maps/steam/shapes-steam-works-blender.js
# Metres, z up, the front towards -Y (+Z in the game), origin at the foot in the middle. Hall: x across the road, y along it. Vehicles, people, tools: front towards +X. Zones = materials (skin-steam.js).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

TAU = math.tau
class Kit: # gathers volumes by zone; what lies flat on the ground is never seen
    def __init__(k): k.z = {}
    def __call__(k, zone, *L): # volumes, or lists of volumes
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b)
            else: k.z.setdefault(zone, []).append(b)
    def out(k):
        R = []
        for z, L in k.z.items():
            bm = join(L); bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.99 and all(v.co.z < .002 for v in f.verts)], context='FACES'); R.append((z, obj(bm)))
        return R
def bx(w, d, h, x=0, y=0, z=0, c=0, rz=0): # a box standing on z; c: its edges cut
    bm = box(w, d, h, (x, y, z + h / 2), rz)
    if c: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=c, segments=1, affect='EDGES')
    return bm
def foot(w, d, h, x, y, z=0, c=.15): # a plinth whose top is cut: 18 triangles
    return shift(poly8(w, d, w - 2 * c, d - 2 * c, h, c), x, y, z)
def poly8(w, d, w1, d1, h, c):
    bm = bmesh.new(); R = [[bm.verts.new((sx * a / 2, sy * b / 2, z)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for a, b, z in ((w, d, 0), (w, d, h - c), (w1, d1, h))]
    for p, q in zip(R, R[1:]): [bm.faces.new((p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i])) for i in range(4)]
    bm.faces.new(R[2]); return bm
def shift(bm, x=0, y=0, z=0, rz=0): # moves and turns a volume
    c, s = math.cos(rz), math.sin(rz)
    for v in bm.verts: a, b = v.co.x, v.co.y; v.co = Vector((a * c - b * s + x, a * s + b * c + y, v.co.z + z))
    return bm
def bar(a, b, w=.2, h=0): # a beam between two points, w wide, h high, open at both ends: 8 triangles
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.cross(Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((0, 1, 0))).normalized(); u = s.cross(d); h = h or w; bm = bmesh.new()
    R = [[bm.verts.new(p + s * i * w / 2 + u * j * h / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for p in (a, b)]
    [bm.faces.new((R[0][i], R[0][(i + 1) % 4], R[1][(i + 1) % 4], R[1][i])) for i in range(4)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    f = bm.faces[:][0]; bm.normal_update(); mid = (a + b) / 2
    if (f.calc_center_median() - mid).dot(f.normal) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm
def quad(*P): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in P]); bm.normal_update(); return bm # one sheet, seen from the side its corners turn anticlockwise (tin, glass: from both)
def sheet(P, y0, y1): return [quad((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])) for a, b in zip(P, P[1:])] # a bent sheet, outline (x, z) from left to right
def side(bm): return shift(bm, rz=math.pi / 2)
def arc(r, z, n, a0=math.pi, a1=0, x=0, k=1): return [(x + math.cos(a0 + (a1 - a0) * i / n) * r, z + math.sin(a0 + (a1 - a0) * i / n) * r * k) for i in range(n + 1)]
def arch(w, H, y0, y1, ow, sp, x=0, z=0, n=4): return prism([(x - w / 2, z), (x - ow / 2, z)] + arc(ow / 2, z + sp, n, x=x) + [(x + ow / 2, z), (x + w / 2, z), (x + w / 2, z + H), (x - w / 2, z + H)], y0, y1) # a wall pierced by an arch, sp = springing
def disc(x, y, z, r, w, n=10): return tube((x, y - w / 2, z), (x, y + w / 2, z), r, r, n) # axis along y
def pipe(x0, x1, y, z, r, n=10, r1=None): return tube((x0, y, z), (x1, y, z), r, r if r1 is None else r1, n) # axis along x
def win(K, w, sp, at, rz=0, glass='window', bars='cream', cols=3, rows=3, n=4, frame='stone'): # an arched window laid on a wall that faces -Y once turned by rz
    put = lambda b: shift(b, *at, rz); P = [(-w / 2, 0), (w / 2, 0)] + arc(w / 2, sp, n, 0, math.pi)
    if glass: K(glass, put(quad(*[(x, -.08, z) for x, z in P])))
    top = lambda x: sp + math.sqrt(max(0, w * w / 4 - x * x)) * .97; b = .05 * max(1, w / 2)
    q = lambda x0, x1, z0, z1: put(quad((x0, -.14, z0), (x1, -.14, z0), (x1, -.14, z1), (x0, -.14, z1)))
    K(bars, [q(x - b, x + b, 0, top(x)) for x in [(-.5 + i / cols) * w for i in range(1, cols)]], [q(-w / 2, w / 2, z - b, z + b) for z in [sp * i / (rows - 1) for i in range(1, rows)]])
    if frame: K(frame, put(bx(w + .5, .4, .25, 0, 0, -.25)), put(prism(arc(w / 2 + .32, sp, n) + arc(w / 2, sp, n, 0, math.pi), -.22, .05)))
def heap(w, d, h, nx, ny, seed, flat=.25): # a heap of coal: a rough slope, its foot on the ground
    rnd = random.Random(seed); bm = bmesh.new(); G = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx * 2 - 1, j / ny * 2 - 1; e = max(abs(u), abs(v)) > .99; r = max(abs(u) ** 1.5, abs(v) ** 1.3); k = min(1, (1 - r) / (1 - flat)); f = 1 - .16 * u * u * v * v # rounded corners
            G.append(bm.verts.new((u * f * w / 2 + (0 if e else rnd.uniform(-.25, .25) * w / nx), v * f * d / 2 + (0 if e else rnd.uniform(-.25, .25) * d / ny), 0 if e else h * k * rnd.uniform(.86, 1))))
    for j in range(ny):
        for i in range(nx): a, b, c, e = [G[(j + y) * (nx + 1) + i + x] for x, y in ((0, 0), (1, 0), (1, 1), (0, 1))]; [bm.faces.new(t) for t in (((a, b, c), (a, c, e)) if (i + j) % 2 else ((a, b, e), (b, c, e)))]
    return bm
def lumps(K, pts, seed=1): rnd = random.Random(seed); K('coal', [ball(r, (1, .9, .75), (x, y, z), .5, 2, rnd.random() * 9, 1) for x, y, z, r in pts])

# ---------- maintenance hall: 30.4 m clear between the posts, 10.5 m high ----------
def bay(far=0): # 12 m along y, posts at y = -3 and 3: the travelling crane (y = 0) runs between two trusses
    K = Kit(); R = lambda x: 17 - abs(x) * 4.5 / 16 # the roof
    for s in (-1, 1):
        K('brickDark', bx(1, 12, 2.2, s * 22.4, 0)) # outer wall: a sill, then two tall arches; no pane, the daylight comes through the bars
        for y in (-3, 3):
            if far: K('brickDark', [bx(1, 1.4, 5.4, s * 22.4, y + e * 2.3, 2.2) for e in (-1, 1)], bx(1, 6, 1.4, s * 22.4, y, 7.6))
            else:
                K('brickDark', shift(side(arch(6, 6.8, -.5, .5, 3.2, 4, z=2.2)), s * 22.4, y)); win(K, 3.2, 4, (s * 22.4, y, 2.2), -s * math.pi / 2, None, 'iron', 4, 4, 4, None)
            if y < 0: # brick pier behind an iron column
                K('stone', bx(1.9, 1.7, 1.7, s * 16.25, y) if far else foot(1.9, 1.7, 1.7, s * 16.25, y)); K('brick', bx(1.15, 1.2, 9.2, s * 16.42, y, 1.6)); K('iron', bx(.5, .6, 9.4, s * 15.6, y, 1.6))
            else: K('stone', bx(1.3, 1.3, 1.1, s * 15.95, y) if far else foot(1.3, 1.3, 1.1, s * 15.95, y)); K('iron', bx(.7, .6, 10, s * 15.8, y, 1))
            if not far: K('iron', [bar((s * 15.72, y + e * .2, 7.6), (s * 15.72, y + e * 2, 9.8), .3, .3) for e in (-1, 1)])
        K('iron', bx(.45, 12, .8, s * 15.65, 0, 9.7)) # the beam that carries the crane
        K('tin', quad(*[(s * x, y, z) for x, y, z in ((15.7, -6, 11.5), (23, -6, 8.9), (23, 6, 8.9), (15.7, 6, 11.5))][::s]), [quad(*[(s * x, y, R(x)) for x, y in ((a, -6), (b, -6), (b, 6), (a, 6))][::s]) for a, b in ((11.6, 16.8), (1.9, 4.6))])
        K('glass', [quad(*[(s * x, y, R(x)) for x, y in ((4.6, c), (11.6, c), (11.6, c + 2), (4.6, c + 2))][::s]) for c in ((-6, 2) if s > 0 else (-2, 4))]) # a third of the lights still has its panes
        K('iron', [bar((s * 4.6, y, R(4.6)), (s * 11.6, y, R(11.6)), .1, .14) for y in ((-4, 4) if not far else ())])
        K('tin', quad(*[(s * x, y, z) for x, y, z in ((0, -6, 18), (2.7, -6, 17.2), (2.7, 6, 17.2), (0, 6, 18))][::s])) # ridge lantern
    for y in ((-3,) if far else (-3, 3)):
        K('iron', bar((-16, y, 10.85), (16, y, 10.85), .3, .4), [bar((s * 16.6, y, R(16.6) - .2), (0, y, 16.8), .25, .4) for s in (-1, 1)])
        K('iron', [bar((s * 16, y, 10.7), (s * 16, y, 12.4), .4) for s in (-1, 1)])
        if not far: K('iron', [bar(a, b, .16) for s in (-1, 1) for a, b in (((s * 10.7, y, 10.9), (s * 10.7, y, R(10.7))), ((0, y, 10.9), (s * 5.3, y, R(5.3))), ((s * 5.3, y, 10.9), (s * 10.7, y, R(10.7))))])
    return K.out()
def gable(): # the end wall, 46 x 1.4 m, 20 m high: one great arch over the road (28.4 m), its stepped top, a round window
    K = Kit(); O = [(14.2, 0), (14.2, 7.2)] + [(14.2 * math.cos(a), 7.2 + 4.7 * math.sin(a)) for a in (.3, .6, .95, 1.27)]; O += [(0, 11.9)]; O = O + [(-x, z) for x, z in O[-2::-1]]
    T = [(23, 0), (23, 10), (17.4, 10), (17.4, 13.4), (10.4, 15.4), (10.4, 16.6), (4.6, 18.2), (4.6, 19.2), (0, 20.2)]; T += [(-x, z) for x, z in T[-2::-1]] # from right to left, over the top, as O
    K('brick', prism(O[::-1] + T, -.6, .6))
    V = [(x * (1 + 1.1 / 14.2), z + (0 if z < 7 else (z - 7.2) / 4.7 * 1.1)) for x, z in O]; K('stone', prism(O + V[::-1], -.85, .85), [foot(1.7, 2, 2, s * 15.4, 0) for s in (-1, 1)], bx(1.5, 2, 1.7, 0, 0, 11.7)) # voussoirs and keystone, outside the opening
    K('stone', [prism([(s * x, z) for x, z in P], -.9, .9) for s in (-1, 1) for P in (((23, 10), (17.3, 10), (17.3, 10.5), (23, 10.5)), ((17.5, 13.3), (10.3, 15.35), (10.3, 15.9), (17.5, 13.9)), ((10.5, 16.5), (4.5, 18.15), (4.5, 18.7), (10.5, 17.1)), ((4.7, 19.1), (0, 20.15), (0, 20.75), (4.7, 19.7)))])
    K('brickDark', [bx(1.3, 1.8, 10, s * x, 0) for s in (-1, 1) for x in (17.4, 22.4)])
    for rz in (0, math.pi): # both faces are seen
        at = lambda x, z: (x * math.cos(rz), -.62 * math.cos(rz), z); [win(K, 2.4, 3.6, at(x, 2.6), rz, 'window', 'cream') for x in (-19.9, 19.9)]
        put = lambda b: shift(b, *at(0, 15.6), rz); K('window', put(quad(*[(math.cos(i / 10 * TAU) * 1.5, -.08, math.sin(i / 10 * TAU) * 1.5) for i in range(10)]))); K('stone', put(prism(arc(1.95, 0, 5) + arc(1.5, 0, 5, 0, math.pi), -.25, .05)), put(prism(arc(1.95, 0, 5, math.pi, TAU) + arc(1.5, 0, 5, TAU, math.pi), -.25, .05)))
        K('cream', [put(bar((math.cos(a) * -1.5, -.12, math.sin(a) * -1.5), (math.cos(a) * 1.5, -.12, math.sin(a) * 1.5), .1)) for a in (0, TAU / 6, TAU / 3)])
    return K.out()
def crane(): # travelling crane of the hall, its wheels on the beams (10.5 m), hook at 9.7 m
    K = Kit(); K('ochre', [bx(31, .4, .95, 0, y, 10.75) for y in (-.95, .95)], [bx(.7, 4, .55, s * 15.55, 0, 10.6) for s in (-1, 1)], bx(2.6, 2.6, .5, -4, 0, 11.7), bx(1.2, 1, .8, -4.5, 0, 12.2))
    K('ochre', bx(.8, .5, .6, -4, 0, 9.95), [bx(.35, .5, .16, x, y, 11.7) for x in (-10, 6) for y in (-.95, .95)]); K('iron', [disc(s * 15.65, y, 10.7, .24, .3, 8) for s in (-1, 1) for y in (-1.5, 1.5)], disc(-3.4, 0, 12.4, .45, 1.6, 8), [bar((-4 + x, 0, 11.7), (-4 + x, 0, 10.3), .08) for x in (-.18, .18)], bar((-4, 0, 10), (-4, 0, 9.85), .1), bx(.42, .12, .12, -3.92, 0, 9.72), bx(.12, .12, .26, -3.72, 0, 9.76))
    K('iron', [bar((-15, 1.2, z), (15, 1.2, z), .06) for z in (12.2, 12.7)], [bar((x, 1.2, 11.6), (x, 1.2, 12.7), .07) for x in range(-15, 16, 5)]); return K.out()

# ---------- coal stage, engine shed, water tower, store, chimney ----------
def coal_stage(far=0): # 48 x 22 x 12 m: the heap between its walls, and the loading platform with its shelter
    K = Kit(); K('coal', shift(heap(29, 18, 6.6, 6 if far else 11, 4 if far else 7, 5), -8.5, .2))
    K('brickDark', bx(33, 1, 4.2, -7.5, 10.4), [bx(1, 21, 3.4, x, .2) for x in (-23.4, 7.6)]); K('stone', bx(33.6, 1.3, .35, -7.5, 10.4, 4.2)); X = [-23.4 + i * 6.2 for i in range(6)]
    K('brick', [foot(1.2, 1.2, 3, x, -10.2) for x in X]); K('woodDark', [bx(5, .3, .62, (a + b) / 2, -10.2, .06 + i * .66) for a, b in list(zip(X, X[1:]))[:5] if a != X[2] for i in range(3 if not far else 1)]) # planks across, one bay open for the carts
    P = [(x, y) for x in (9.6, 14, 18.4, 22.8) for y in (-6, 3)] # trestle, deck at 5 m
    K('woodDark', [bar((x, y, 0), (x, y, 5), .45) for x, y in P], [bar((x, -6.4, 4.8), (x, 3.4, 4.8), .35, .5) for x, y in P[::2]]); K('plank', bx(15.4, 11, .4, 16.2, -1.5, 5))
    if not far: K('wood', [bar((a, y, .3), (a + 4.4, y, 4.6), .22) for a in (9.6, 14, 18.4) for y in (-6, 3)], [bar((a + 4.4, y, .3), (a, y, 4.6), .22) for a in (9.6, 18.4) for y in (-6,)], [bar((9, y, 6.4), (23.6, y, 6.4), .14) for y in (-6.7, 3.7)], [bar((x, -6.7, 5.4), (x, -6.7, 6.4), .16) for x in (9, 12.6, 16.2, 19.9, 23.6)])
    K('woodDark', [bar((x, y, 5.4), (x, y, 10), .3) for x in (12, 21.6) for y in (-4.6, 2)]); K('tin', quad((10.4, -6.2, 9.5), (23.4, -6.2, 9.5), (23.4, -1.3, 12), (10.4, -1.3, 12)), quad((23.4, 3.6, 9.5), (10.4, 3.6, 9.5), (10.4, -1.3, 12), (23.4, -1.3, 12)))
    K('plank', [side(prism([(-5.4, 9.8), (2.8, 9.8), (-1.3, 11.8)], a, a + .2)) for a in (-11.2, -22.8)])
    K('coal', shift(heap(7, 5, 1.8, 4, 3, 8), 17.5, -2, 5.4)); K('iron', prism([(6.4, 3.4), (9.2, 5.3), (9.2, 5.6), (6.4, 3.7)], -3.6, -1.6)) # the chute over the heap
    if not far: K('iron', bx(2, 1.3, 1, 12.2, -5, 5.9, .12)); K('paintBlack', [disc(12.2 + x, -5, 5.7, .3, 1.4, 8) for x in (-.6, .6)]); lumps(K, [(-11, -11.2, .3, .5), (-9.6, -10.7, .25, .4), (-8.6, -11.4, .2, .3)]); K('wood', [bar((23.8, y, 0), (23.8 - 1.2, y, 5.3), .16) for y in (5, 6)], [bar((23.8 - i * .23, 5, i + .3), (23.8 - i * .23, 6, i + .3), .12) for i in range(5)])
    return K.out()
def coal_crane(): # small steam crane, jib to +X, 9 m high
    K = Kit(); K('iron', bx(4.4, 2.2, .45, 0, 0, .75, .08), tube((0, 0, 1.2), (0, 0, 1.55), .8, .8, 8)); K('paintBlack', [disc(x, y, .45, .45, .16, 8) for x in (-1.3, 1.3) for y in (-.75, .75)])
    K('paintGreen', bx(2.9, 2.1, 1.6, -.6, 0, 1.55, .1)); K('tin', sheet([(-2.4, 4.1), (-1, 4.5), (.7, 4.1)], -1.25, 1.25)); K('iron', [bar((x, y, 3.1), (x, y, 4.2), .12) for x in (-2, .4) for y in (-.95, .95)], tube((-1.4, 0, 3.1), (-1.4, 0, 5), .5, .5, 8), tube((-1.4, 0, 5), (-1.4, 0, 6), .17, .24, 6))
    J = [((.8, y, 1.8), (5, y * .35, 8.9)) for y in (-.7, .7)]; K('iron', [bar(a, b, .2) for a, b in J]); L = lambda k, t: Vector(J[k][0]).lerp(Vector(J[k][1]), t); K('iron', [bar(L(i % 2, i / 5), L(1 - i % 2, (i + 1) / 5), .1) for i in range(5)], bar((-1.6, 0, 4.4), (5, 0, 8.8), .07), bar((5.15, 0, 8.8), (5.15, 0, 4.3), .07), disc(5, 0, 8.8, .32, .3, 8)); K('rust', lathe([(.25, 3.1), (.6, 3.5), (.65, 4.1), (0, 4.1)], 7, (5.15, 0, 0))); return K.out()
def engine_shed(far=0): # 62 x 18 x 12 m, three pairs of great doors at +X
    K = Kit(); K('stoneGrey', bx(61, 17, 1, 0, 0)); K('brick', bx(60.4, 16.4, 6.6, 0, 0, 1)); K('brick', side(prism([(-8.2, 7.6), (8.2, 7.6), (0, 10.4)], -30.2, 30.2)))
    r = [(-9, 7.5), (0, 10.5), (9, 7.5), (9, 7.2), (0, 10.1), (-9, 7.2)]; K('slate', side(prism(r, -30.6, 30.6))); K('stone', [side(prism([(-9.1, 7.3), (0, 10.4), (9.1, 7.3), (9.1, 7.9), (0, 11), (-9.1, 7.9)], a, a + .8)) for a in (-31, 30.2)])
    X = [-26.2 + i * 6.55 for i in range(9)]
    for x in X: win(K, 2.6, 2.8, (x, -8.2, 2), 0, 'window', 'cream', 3, 3, 4, None if far else 'stone') if not far else K('window', quad(*[(x + a, -8.3, z) for a, z in ((-1.3, 2), (1.3, 2), (1.3, 5), (0, 6), (-1.3, 5))]))
    if not far: K('brickDark', [bx(.9, .5, 6.6, x + 3.27, s * 8.4, 1) for x in X[:-1] for s in (-1, 1)]); [K('window', quad(*[(x + a, 8.28, z) for a, z in ((1.3, 2), (-1.3, 2), (-1.3, 5), (0, 6), (1.3, 5))])) for x in X[::2]]
    if not far: K('brickDark', bx(61.2, 17, .4, 0, 0, 6.7))
    for x in (-22, -11, 0, 11, 22): # smoke vents astride the ridge
        K('woodDark', bx(4, 1.5, 1.2, x, 0, 10)); K('tin', side(prism([(-1.3, 11.1), (0, 11.9), (1.3, 11.1)], -x - 2.3, -x + 2.3)) if far else [quad((x - 2.4, -1.4, 11), (x + 2.4, -1.4, 11), (x + 2.4, 0, 12), (x - 2.4, 0, 12)), quad((x + 2.4, 1.4, 11), (x - 2.4, 1.4, 11), (x - 2.4, 0, 12), (x + 2.4, 0, 12))])
    for i, y in enumerate((-5.3, 0, 5.3)): # doors: two shut, the middle one open on the dark
        put = lambda b: shift(b, 30.2, y, 0, math.pi / 2); w, sp = 4.1, 4; P = [(-w / 2, 0), (w / 2, 0)] + arc(w / 2, sp, 4, 0, math.pi); K('dark' if i == 1 else 'bottle', put(quad(*[(a, -.36, z) for a, z in P])))
        if far: continue
        K('stone', put(prism(arc(w / 2 + .45, sp, 4) + arc(w / 2, sp, 4, 0, math.pi), -.6, .05)), [put(bx(.45, .6, sp, s * (w / 2 + .22), -.27)) for s in (-1, 1)])
        if i == 1: K('bottle', [shift(bx(.16, 2.05, 5.4, 0, 0, .1), 31.6 - .1, y + s * 2.4, 0, s * -1.2) for s in (-1, 1)])
        else: K('iron', put(bx(.1, .1, 5.9, 0, -.4, .1)), [put(bx(w, .1, .16, 0, -.4, z)) for z in (1, 3.6)]); K('brass', put(bx(.3, .16, .3, .3, -.45, 2)))
    win(K, 1.7, .9, (30.2, 0, 7.4), math.pi / 2, 'window', 'cream', 3, 2, 4, None if far else 'stone'); return K.out()
def water_tower(far=0): # 12 x 12 x 20 m: iron lattice, riveted tank under a cone
    K = Kit(); L = lambda z: 5.1 - z * .115; Q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; at = lambda i, z: (Q[i % 4][0] * L(z), Q[i % 4][1] * L(z), z); H = [.8, 6.2, 11.6]
    K('stone', [foot(1.8, 1.8, 1, x * 5, y * 5) for x, y in Q]); K('iron', [bar(at(i, .8), at(i, 11.8), .5) for i in range(4)], [bar(at(i, z), at(i + 1, z), .3) for z in H[1:] for i in range(4)])
    for a, b in ([(H[0], H[2])] if far else zip(H, H[1:])): K('iron', [bar(at(i + p, a), at(i + 1 - p, b), .2) for i in range(4) for p in (0, 1)])
    n = 8 if far else 16; K('woodDark', bx(9.4, 9.4, .4, 0, 0, 11.7)); K('rust', lathe([(4.6, 12.1), (4.6, 17.4)], n)); K('tin', lathe([(5.1, 17.3), (.5, 19.4), (0, 19.4)], n))
    K('iron', [lathe([(4.6, z), (4.78, z), (4.78, z + .28), (4.6, z + .28)], n) for z in (() if far else (12.1, 13.8, 15.5, 17.1))], tube((0, 0, .5), (0, 0, 12), .45, .45, 4 if far else 8)); K('brass', lathe([(.35, 19.3), (.4, 19.6), (0, 20)], 4 if far else 6))
    if not far:
        K('iron', [bar((5.5 * math.cos(i / 8 * TAU), 5.5 * math.sin(i / 8 * TAU), 13.2), (5.5 * math.cos((i + 1) / 8 * TAU), 5.5 * math.sin((i + 1) / 8 * TAU), 13.2), .1) for i in range(8)], [bar((5.5 * math.cos(i / 8 * TAU), 5.5 * math.sin(i / 8 * TAU), 12.1), (5.5 * math.cos(i / 8 * TAU), 5.5 * math.sin(i / 8 * TAU), 13.2), .1) for i in range(8)]); K('woodDark', lathe([(4.6, 11.95), (5.6, 11.95), (5.6, 12.15), (4.6, 12.15)], 8, turn=0))
        K('iron', [bar((x, -5.35, .2), (x, -4.7, 12.2), .1) for x in (1.6, 2.2)], [bar((1.6, -5.35 + z * .054, z), (2.2, -5.35 + z * .054, z), .08) for z in range(1, 12)], lathe([(1, 0), (1, .5), (0, .5)], 8), bar((0, -1, 11), (0, -5.2, 10.4), .4), bar((0, -5.1, 10.5), (0, -5.1, 8), .3)) # ladder, filling arm
    return K.out()
def store(far=0): # 44 x 16 x 10 m: tin on timber, open at the front
    K = Kit(); K('stoneGrey', bx(44, 15.6, .5)); X = [-21 + i * 7 for i in range(7)]; P = [(-8, 7), (1, 9.9), (8, 5.6)]
    K('tin', quad((-22, -8, 7), (22, -8, 7), (22, 1, 9.9), (-22, 1, 9.9)), quad((22, 8, 5.6), (-22, 8, 5.6), (-22, 1, 9.9), (22, 1, 9.9)), quad((21.4, 7.3, .5), (-21.4, 7.3, .5), (-21.4, 7.3, 6), (21.4, 7.3, 6)), [quad(*[(s * 21.4, y, z) for y, z in ((-7, .5), (7.3, .5), (7.3, 6), (1, 9.8), (-7, 7.2))][::s]) for s in (-1, 1)]); K('woodDark', bx(44, .3, .5, 0, -7.9, 6.65))
    K('woodDark', [bar((x, -7, .5), (x, -7, 7.1), .4) for x in X]); K('stone', [foot(.9, .9, .9, x, -7, .3) for x in X] if not far else [])
    if not far: K('wood', [bar((x + s * .1, -7, 5), (x + s * 1.7, -7, 6.7), .22) for x in X for s in (-1, 1) if abs(x + s) < 21.5], [bar((x, -7, 6.8), (x, 7.2, 6), .25, .35) for x in X], [bar((x, 1, 6.5), (x, 1, 9.7), .25) for x in X]); K('sign', bx(9, .15, 1, 0, -8.05, 6.9))
    K('wood', [bx(2, 2, 1.8, x, y, z, 0, r) for x, y, z, r in ((-18, 1, .5, .1), (-15.6, 2, .5, -.1), (-17, 1.4, 2.3, .3), (9, 1, .5, 0), (11.4, 1.4, .5, .15))]); K('plank', [bx(6, .5, .4, -7, -1 + i * .7, .5 + j * .45) for j in range(1 if far else 3) for i in range(4 - j)]); K('jute', [bx(1.4, 1, .6, 16.5 + (i % 2) * 1.5, i // 2 * 1.2 - 1, .5 + (i % 3) * .3, 0 if far else .1) for i in range(2 if far else 4)])
    if not far: K('rust', [disc(1.5 + i * 1.1, -.5, 1.1, .6, 1.8, 8) for i in range(3)], disc(2.6, -.5, 2.05, .6, 1.8, 8))
    return K.out()
def chimney(): # 26 m, brick
    K = Kit(); K('stone', foot(5, 5, 1, 0, 0)); K('brick', bx(4, 4, 5, 0, 0, .9)); K('stone', foot(4.6, 4.6, .6, 0, 0, 5.8)); P = lambda z: 1.7 - (z - 6) * .035; t = math.pi / 8
    K('brick', lathe([(P(6.3), 6.3), (P(15), 15), (P(23.4), 23.4)], 8, turn=t)); K('brickDark', lathe([(1.1, 23.3), (1.5, 24), (1.65, 24.6), (1.65, 25.2), (1.3, 26), (.95, 26), (.95, 24.8), (0, 24.8)], 8, turn=t)); K('iron', [lathe([(P(z) + .02, z), (P(z) + .1, z), (P(z) + .1, z + .3), (P(z) + .02, z + .3)], 8, turn=t) for z in (9.5, 13.5, 17.5, 21.5)]); K('dark', quad((-.8, -2.06, .9), (.8, -2.06, .9), (.8, -2.06, 2.8), (0, -2.06, 3.5), (-.8, -2.06, 2.8)))
    K('iron', [bar((1.62 - (z - 7) * .035, 0, z), (1.95 - (z - 7) * .035, 0, z), .1, .1) for z in range(7, 24, 2)]); return K.out()

# ---------- rolling stock, front towards +X ----------
def wheels(K, xs, y, r, rim='paintBlack', face='iron', n=10): [(K(rim, disc(x, s * y, r, r, .16, n)), K(face, disc(x, s * (y + .06), r, r * .78, .1, max(6, n - 2)))) for x in xs for s in (-1, 1)]
def buffers(K, x, y=.62, z=.85): K('iron', [pipe(a * x, a * (x + .22), s * y, z, .09, 5) for a in (-1, 1) for s in (-1, 1)], [pipe(a * (x + .2), a * (x + .28), s * y, z, .2, 7) for a in (-1, 1) for s in (-1, 1)])
def engine(col, beam, far=0): # parked tank engine, 6 x 2.4 x 3.6 m
    K = Kit(); n = 6 if far else 10; K('iron', bx(5.3, 1.3, .35, 0, 0, .75), bx(5.4, 2.3, .12, 0, 0, 1.08)); K(beam, [bx(.16, 2.3, .5, s * 2.62, 0, .65) for s in (-1, 1)])
    K('paintBlack', pipe(-.9, 1.6, 0, 1.95, .66, n), pipe(1.55, 2.45, 0, 1.95, .74, n), lathe([(.3, 2.5), (.22, 2.75), (.24, 3.2), (.38, 3.35), (.36, 3.6), (.22, 3.6)], 5 if far else 9, (2, 0, 0))); K(col, side(prism([(-1.02, 1.2), (1.02, 1.2), (1.02, 2.15), (.6, 2.72), (-.6, 2.72), (-1.02, 2.15)], -1.15, .85))) # saddle tank
    K(col, bx(1.35, 2.16, 1.2, -1.55, 0, 1.2), bx(.75, 2.16, 1.15, -2.55, 0, 1.2), [bx(.18, .18, 1.1, -2.1, s * .99, 2.35) for s in (-1, 1)], bx(.12, 2.16, 1.05, -.95, 0, 2.35)); K('paintBlack', side(prism([(-1.2, 3.35), (-.7, 3.56), (.7, 3.56), (1.2, 3.35), (1.2, 3.27), (-1.2, 3.27)], .75, 2.35)))
    K('coal', shift(heap(.75, 1.9, .3, 3, 4, 3), -2.55, 0, 2.33)); K('brass', lathe([(.27, 2.65), (.27, 2.9), (.15, 3.1), (0, 3.13)], 5 if far else 8, (.4, 0, 0)))
    if far: K('paintBlack', [disc(x, s * .8, .55, .55, .16, 6) for x in (-1.1, .7) for s in (-1, 1)]); return K.out()
    wheels(K, (-1.1, .7), .78, .55, 'paintBlack', 'paintRed' if col == 'paintBlack' else 'iron', 8); K('steel', [bar((-1.1, s * .96, .42), (.7, s * .96, .42), .07, .12) for s in (-1, 1)], [bar((.7, s * 1.02, .42), (1.8, s * 1.02, .72), .07, .1) for s in (-1, 1)], pipe(2.45, 2.5, 0, 1.95, .5, 8)); K('iron', [pipe(1.5, 2.35, s * .95, .75, .24, 7) for s in (-1, 1)]); buffers(K, 2.7)
    K('brass', [pipe(2.42, 2.62, s * .5, 2.75, .13, 6) for s in (-1, 1)], [bar((-.88, s * 1.0, 2.2), (1.5, s * .78, 2.35), .05) for s in (-1, 1)]); K('window', [quad(*[(-.87, s * .55 + a, z) for a, z in ((-.2, 2.75), (.2, 2.75), (.2, 3.15), (-.2, 3.15))]) for s in (-1, 1)]); return K.out()
def goods_van(): # covered van for the tea chests, 6 x 2.2 x 3.2 m
    K = Kit(); K('iron', bx(5.5, 1.9, .28, 0, 0, .75)); K('plank', bx(5.4, 2, 1.75, 0, 0, 1.03)); K('woodDark', [bx(.14, 2.12, 1.75, x, 0, 1.03) for x in (-2.66, -.85, .85, 2.66)], [bx(5.44, 2.1, .14, 0, 0, z) for z in (1.03, 2.64)], [bar((s * .95, e * 1.03, 1.15), (s * 2.55, e * 1.03, 2.6), .1) for s in (-1, 1) for e in (-1, 1)])
    K('bottle', bx(1.5, 2.16, 1.45, 0, 0, 1.15)); K('sign', [bx(.8, 2.2, .4, 0, 0, 1.75)]); K('tin', side(prism([(-1.15, 2.76), (-1.15, 2.84), (-.6, 3.12), (.6, 3.12), (1.15, 2.84), (1.15, 2.76)], -2.85, 2.85))); wheels(K, (-1.7, 1.7), .72, .45, n=9); buffers(K, 2.74, .6); return K.out()
def coal_wagon(): # open, 5 x 2 x 2.1 m
    K = Kit(); K('iron', bx(4.5, 1.7, .28, 0, 0, .75), [bx(.12, 2.1, .95, x, 0, 1.03) for x in (-2.2, -.75, .75, 2.2)]); K('rust', bx(4.4, 1.96, .9, 0, 0, 1.03)); K('iron', bx(4.6, 2.08, .1, 0, 0, 1.9)); K('coal', shift(heap(4.3, 1.86, .5, 6, 4, 4), 0, 0, 1.98)); wheels(K, (-1.3, 1.3), .72, .45, n=9); buffers(K, 2.24, .6); return K.out()
def coach(far=0): # 9 x 2.3 x 3.4 m, open balconies at both ends
    K = Kit(); K('iron', bx(8.6, 1.9, .28, 0, 0, .72)); K('woodDark', bx(8.7, 2.2, .1, 0, 0, 1)); K('bottle', bx(6.8, 2.1, .85, 0, 0, 1.1)); K('cream', bx(6.76, 2.06, 1, 0, 0, 1.95)); K('tin', side(prism([(-1.25, 2.9), (-1.2, 3.02), (-.65, 3.32), (.65, 3.32), (1.2, 3.02), (1.25, 2.9)], -4.5, 4.5))); X = [-2.75 + i * 1.1 for i in range(6)]
    K('window', [quad(*[(a, s * 1.07, z) for a, z in ((x - .36, 2.02), (x + .36, 2.02), (x + .36, 2.72), (x - .36, 2.72))][::-s]) for x in X for s in (-1, 1)], [quad(*[(s * 3.42, y, z) for y, z in ((-.4, 1.15), (.4, 1.15), (.4, 2.75), (-.4, 2.75))][::s]) for s in (-1, 1)])
    K('iron', [bar((s * 4.25, e * 1, 1.1), (s * 4.25, e * 1, 2.95), .1) for s in (-1, 1) for e in (-1, 1)])
    if far: K('paintBlack', [disc(x, s * .72, .42, .42, .14, 6) for x in (-2.7, 2.7) for s in (-1, 1)]); return K.out()
    K('brass', bx(6.84, 2.14, .07, 0, 0, 1.92), [bar((s * 4.25, -1, 1.85), (s * 4.25, 1, 1.85), .08) for s in (-1, 1)]); K('iron', [bar((s * 4.25, y, 1.1), (s * 4.25, y, 1.85), .07) for s in (-1, 1) for y in (-.5, 0, .5)], [bx(.5, .3, .55, s * 3.9, e * 1.02, .5) for s in (-1, 1) for e in (-1, 1)])
    wheels(K, (-3.1, -2.1, 2.1, 3.1), .72, .4, n=8); buffers(K, 4.3, .6); return K.out()

# ---------- machines, tools, stores ----------
def wheelsets(): # four axles with their wheels, one on top
    K = Kit(); S = [(-1.05, .5, 0), (0, .5, .1), (1.05, .5, -.08), (-.52, 1.36, .1)]
    K('rust', [disc(x, y + s * .55, z, .5, .13, 8) for x, z, y in S for s in (-1, 1)]); K('steel', [bar((x, y - .85, z), (x, y + .85, z), .18) for x, z, y in S]); K('woodDark', [bx(.25, 1.9, .2, x) for x in (-1.65, 1.65)]); return K.out()
def boiler(): # an old boiler laid on timber, 5 m along X
    K = Kit(); K('woodDark', [bx(.45, 2, .55, x, 0) for x in (-1.6, 1.3)], [bx(.45, .35, .4, x, s * .8, .55) for x in (-1.6, 1.3) for s in (-1, 1)]); K('rust', pipe(-2.4, 1.7, 0, 1.45, .95, 10)); K('iron', [pipe(x, x + .14, 0, 1.45, .99, 10) for x in (-2.44, -1, .4, 1.62)], bx(.9, 1.7, 1.75, 2.1, 0, .75, .1), lathe([(.34, 2.3), (.34, 2.7), (.42, 2.75), (.42, 2.85), (0, 2.85)], 8, (-.9, 0, 0))); K('dark', quad((2.57, -.4, 1.1), (2.57, .4, 1.1), (2.57, .4, 1.8), (2.57, -.4, 1.8))); return K.out()
def forge(): # brick hearth, iron hood and flue, bellows, anvil: 3 x 2 x 4 m
    K = Kit(); K('brick', bx(1.7, 1.9, .95, -.6, 0), bx(.35, 1.9, .9, -1.27, 0, .95)); K('stone', bx(1.8, 2, .12, -.6, 0, .93)); K('coal', shift(heap(1.1, 1.3, .22, 3, 3, 2), -.45, 0, 1.05)); K('clothOchre', shift(heap(.8, .9, .45, 2, 2, 6), -.45, 0, 1.06)) # the fire
    K('iron', shift(poly8(1.8, 1.9, .5, .5, 1, .8), -.6, 0, 1.9), bx(.5, .5, 1.2, -.6, 0, 2.8), [bar((.2, s * .85, 1), (.2, s * .85, 2), .08) for s in (-1, 1)]); K('woodDark', tube((1.05, .1, 0), (1.05, .1, .5), .3, .27, 7)); K('steel', bx(.5, .2, .2, 1.05, .1, .62), bx(.2, .16, .14, 1.05, .1, .5), pipe(1.3, 1.6, .1, .75, .09, 5, .01)); return K.out()
def lathe_machine(): # lathe driven by a belt from a shaft overhead, 3.4 m along X
    K = Kit(); K('paintGreen', bx(3.2, .55, .22, 0, 0, .75), [foot(.45, .7, .75, x, 0, 0, .1) for x in (-1.3, 1.2)], bx(.8, .6, .6, -1.2, 0, .97, .06), bx(.4, .45, .5, 1.3, 0, .97)); K('steel', pipe(-.8, 1.15, 0, 1.3, .13, 8), pipe(-.82, -.7, 0, 1.3, .28, 8), bx(.35, .8, .16, .2, -.05, .97)); K('iron', pipe(-1.75, -1.6, 0, 1.27, .3, 9), pipe(-1.75, -1.6, 0, 3.1, .24, 9), pipe(-1.9, 1.6, 0, 3.1, .05, 5), [bx(.14, .2, 3.3, x, .45) for x in (-1.3, 1.5)], [bx(.14, .6, .12, x, .2, 3.2) for x in (-1.3, 1.5)])
    K('woodDark', [bar((-1.67, s * .27, 1.27), (-1.67, s * .22, 3.1), .12, .04) for s in (-1, 1)]); K('brass', shift(disc(0, 0, 0, .15, .06, 7), .2, -.48, 1.02)); return K.out()
def bench(): # workbench, 3 m along X
    K = Kit(); K('wood', bx(3, .95, .14, 0, 0, .8)); K('woodDark', [bx(.16, .16, .8, x, y) for x in (-1.3, 1.3) for y in (-.35, .35)], bx(2.7, .7, .08, 0, 0, .28), bx(3, .1, .5, 0, .42, .94)); K('iron', bx(.28, .3, .16, -1, -.3, .94), bx(.12, .3, .16, -1.12, -.3, 1.1), bx(.12, .3, .16, -.86, -.3, 1.1), pipe(-.8, -.45, -.3, 1.15, .035, 4)); K('steel', bx(.7, .1, .06, .1, -.1, .94, 0, .3), bx(.3, .12, .1, .75, -.2, .94, 0, -.5), pipe(.4, 1.2, .2, 1, .06, 5)); K('rust', bx(.6, .5, .35, .6, 0, .36), tube((-.5, 0, .36), (-.5, 0, .75), .2, .2, 7)); K('brass', lathe([(.1, .94), (.12, 1.12), (.03, 1.25), (0, 1.25)], 6, (1.25, .1, 0))); return K.out()
def crates(): # crates and iron bars, 3.6 x 2 m
    K = Kit(); C = [(-1.2, .3, 0, 1, .1), (0, .45, 0, .95, -.12), (-.7, .4, 1, .8, .35)]; K('plank', [bx(s, s, s, x, y, z, 0, r) for x, y, z, s, r in C]); K('woodDark', [shift(bx(s + .08, s + .08, .12, 0, 0, z + h * (s - .12)), x, y, 0, r) for x, y, z, s, r in C for h in (0, 1)]); K('rust', [bar((-1.7, -.75 + i * .17, .14 + j * .13), (1.8, -.7 + i * .17, .14 + j * .13), .12) for j in range(2) for i in range(4 - j)]); K('wood', [bx(.14, .9, .08, x, -.5) for x in (-1.1, 1.2)]); K('iron', tube((1.2, .5, 0), (1.2, .5, .95), .36, .36, 8), tube((1.2, .5, .45), (1.2, .5, .53), .4, .4, 8)); return K.out()
def coal_heap(): K = Kit(); K('coal', heap(5, 4, 1.7, 7, 6, 11, .15)); lumps(K, [(2.5, -1.2, .12, .25), (-2.2, -1.9, .1, .2)]); return K.out()
def buffer_stop(): # it stops what comes from +X
    K = Kit(); K('woodDark', bx(.35, 2.6, .5, .2, 0, .95)); K('paintRed', bx(.12, 2.6, .3, .42, 0, 1.05)); K('iron', [bar((.1, s * .75, 0), (.1, s * .75, 1.45), .2) for s in (-1, 1)], [bar((-1.5, s * .75, .05), (.05, s * .75, 1.15), .18) for s in (-1, 1)], [bar((-1.8, s * .75, .08), (1.4, s * .75, .08), .12, .16) for s in (-1, 1)], [pipe(.45, .75, s * .62, 1.2, .2, 7) for s in (-1, 1)]); K('wood', [bx(.3, 2.2, .1, x) for x in (-1.4, -.5, 1.1)]); return K.out()
def point_lever(): # 1.5 m
    K = Kit(); K('wood', bx(.7, 1.6, .16)); K('iron', bx(.4, .5, .35, 0, 0, .16, .05), bar((0, 0, .4), (.35, 0, 1.4), .07)); K('paintRed', lathe([(.02, 1.32), (.13, 1.42), (.13, 1.52), (0, 1.62)], 6, (.38, 0, 0))); K('cream', bx(.12, .5, .3, -.15, 0, .85)); K('iron', bx(.08, .08, .5, -.15, 0, .45), bar((.1, -.7, .2), (.1, -1.6, .1), .07)); return K.out()
def tank(): # riveted, upright, 4 m
    K = Kit(); K('stone', foot(2.6, 2.6, .35, 0, 0)); K('rust', lathe([(1.05, .35), (1.05, 3.1), (.75, 3.5), (0, 3.65)], 9)); K('iron', [lathe([(1.05, z), (1.11, z), (1.11, z + .14), (1.05, z + .14)], 9) for z in (.4, 1.7, 2.98)], lathe([(.28, 3.5), (.28, 3.85), (.34, 3.9), (.34, 4), (0, 4)], 7), bar((.9, -.5, .7), (1.5, -.8, .7), .14)); K('brass', disc(1.5, -.85, .7, .18, .08, 7), pipe(.9, 1.14, .3, 2.2, .16, 7)); return K.out()
def lamp(): # enamel shade; built between 3 and 5 m high so that no ground darkens it, brought down by the shapes file
    K = Kit(); K('iron', bar((0, 0, 3.75), (0, 0, 5), .05), lathe([(.09, 3.5), (.13, 3.55), (.13, 3.75), (0, 3.8)], 6)); K('bottle', lathe([(.13, 3.52), (.22, 3.42), (.5, 3.16), (.5, 3.12)], 10), lathe([(0, 5), (.15, 5), (.15, 4.94), (0, 4.94)][::-1], 6)); K('white', lathe([(.5, 3.12), (.2, 3.38), (0, 3.4)], 10)); K('clothOchre', ball(.13, (1, 1, 1.15), (0, 0, 3.15), sub=1)); return K.out()
def railing(): # 6 m along X, 1.1 m high; two lengths share their end post
    K = Kit(); X = (-3, -1, 1, 3); K('iron', [lathe([(.11, 0), (.11, .1), (.045, .16), (.045, 1)], 4, (x, 0, 0)) for x in X]); K('brass', [bar((-3, 0, z), (3, 0, z), .06) for z in (.55, .98)], [ball(.085, (1, 1, 1), (x, 0, 1.03), sub=1) for x in X]); return K.out()
def bm_of(o): bm = bmesh.new(); bm.from_mesh(o.data); return bm
def worker(k): # 1.72 m: 0 smith, hammer raised over the anvil hand; 1 fireman, shovel held low; 2 fitter with a spanner on the shoulder
    K = Kit(); st = .16 if k < 2 else .1; legs = [t for s, d in ((-1, -st), (1, st)) for t in (tube((0, s * .1, .92), (d * .7 + .04, s * .14, .5), .11, .09, 7), tube((d * .7 + .04, s * .14, .52), (d, s * .15, .06), .09, .065, 7))] + [ball(.17, (.85, 1.05, .8), (0, 0, .95), sub=2)]
    lean = (.06, .13, .02)[k]; top = [ball(.2, (.8, 1.08, 1.2), (lean * .6, 0, 1.25), sub=2), ball(.13, (.85, 1.75, .7), (lean, 0, 1.42), sub=2)]
    A = [[((lean, -.24, 1.42), (.12, -.42, 1.62), (.2, -.3, 1.9)), ((lean, .24, 1.42), (.12, .34, 1.15), (.38, .2, 1.1))], [((lean, -.24, 1.4), (.2, -.36, 1.14), (.46, -.12, 1.08)), ((lean, .24, 1.4), (0, .38, 1.12), (.08, .16, .95))], [((lean, -.24, 1.42), (.12, -.34, 1.2), (.26, -.26, 1.42)), ((lean, .24, 1.42), (-.02, .33, 1.13), (.06, .3, .86))]][k]
    skin = [ball(.12, (1, .9, 1.18), (lean + .04, 0, 1.6), sub=2), tube((lean, 0, 1.44), (lean + .02, 0, 1.55), .06, .06, 6)]
    for a, b, c in A: top.append(tube(a, b, .072, .06, 6)); skin += [tube(b, c, .052, .042, 6), ball(.06, (1, 1, 1), c, sub=1)]
    cloth = ('clothWhite', 'clothBlue', 'clothOchre')[k]; K(('jute', 'dark', 'clothBlue')[k], bm_of(fuse(legs, .035, 74))); K(cloth, bm_of(fuse(top, .035, 96))); K('skinTone', bm_of(fuse(skin, .028, 84))); K('woodDark', [bx(.26, .11, .08, d + .05, s * .15) for s, d in ((-1, -st), (1, st))]); h = (lean + .03, 0, 0)
    if k < 2: K(('clothRed', 'clothOchre')[k], lathe([(.13, 1.62), (.175, 1.69), (.14, 1.79), (0, 1.82)], 7, h)) # turban
    else: K('dark', lathe([(.13, 1.64), (.15, 1.72), (0, 1.77)], 7, h), bx(.12, .2, .03, lean + .19, 0, 1.65)) # cap
    if k == 0: K('woodDark', bar((.2, -.3, 1.72), (.18, -.3, 2.2), .045), bx(.05, .32, .66, .19, 0, .62)); K('steel', bx(.3, .13, .13, .18, -.3, 2.16)) # hammer, leather apron
    if k == 1: K('wood', bar((-.12, .22, .98), (1.05, -.42, .62), .045)); K('steel', bar((1, -.4, .63), (1.38, -.6, .54), .3, .05), quad((1.38, -.6, .56), (1, -.4, .66), (1.1, -.2, .66), (1.45, -.45, .56))); K('coal', ball(.12, (1.2, 1, .5), (1.2, -.5, .66), sub=1))
    if k == 2: K('steel', bar((.36, -.26, 1.38), (-.3, -.26, 1.62), .07), bx(.2, .06, .2, -.36, -.26, 1.54)); K('woodDark', bx(.22, .12, .16, .06, .34, .66))
    return K.out()

def clear(name, parts, free): # nothing of the hall enters the clear way over the road (self-check)
    for z, o in parts:
        o.data.calc_loop_triangles(); V = o.data.vertices
        for t in o.data.loop_triangles:
            a, b, c = [V[i].co for i in t.vertices]
            for i in range(25):
                for j in range(25 - i): p = a + (b - a) * (i / 24) + (c - a) * (j / 24); assert not free(p.x, p.z), (name, z, tuple(p))
    return parts
B = lambda x, z: abs(x) < 15.19 and z < 10.5
export({'bay': clear('bay', bay(), B), 'bayFar': clear('bayFar', bay(1), B), 'gable': clear('gable', gable(), lambda x, z: abs(x) < 14.19 and z < (9 if abs(x) < 12.4 else 7) or abs(x) < 4 and z < 10.5), 'crane': clear('crane', crane(), lambda x, z: z < 9.6),
    'coalStage': coal_stage(), 'coalStageFar': coal_stage(1), 'coalCrane': coal_crane(), 'shed': engine_shed(), 'shedFar': engine_shed(1), 'tower': water_tower(), 'towerFar': water_tower(1), 'store': store(), 'storeFar': store(1), 'chimney': chimney(),
    'engine0': engine('paintBlack', 'paintRed'), 'engine1': engine('paintRed', 'paintBlack'), 'engineFar0': engine('paintBlack', 'paintRed', 1), 'engineFar1': engine('paintRed', 'paintBlack', 1), 'van': goods_van(), 'coalWagon': coal_wagon(), 'coach': coach(), 'coachFar': coach(1),
    'wheelsets': wheelsets(), 'boiler': boiler(), 'forge': forge(), 'lathe': lathe_machine(), 'bench': bench(), 'crates': crates(), 'coalHeap': coal_heap(), 'bufferStop': buffer_stop(), 'pointLever': point_lever(), 'tank': tank(), 'lamp': lamp(), 'railing': railing(), 'worker0': worker(0), 'worker1': worker(1), 'worker2': worker(2)}, 'steam_works')
