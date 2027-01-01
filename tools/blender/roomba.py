# Every object of Roomba Rush one can name: the vacuum cleaner, the cat, the furniture, the lamps, the plants, the toys, the garden. The house itself (floors, walls, ramps) is built by the scenery.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/roomba.py -- src/maps/roomba/shapes-roomba-blender.js
# Written in metres of the villa, origin at the foot, Z up, front towards -Y, inside the envelope the plan reserves (plan-roomba.js). Exported ten times larger: the kit rounds to the hundredth, a knob needs the millimetre.
# A zone is "material#colour": the colour goes to the vertices in the game, or is replaced there when it is a name (c1, c2). Shapes that hang carry their own height above zero, the assembly brings them down (LIFT).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils import Matrix
SETS = {}; CUR = []; LIFT = 6; pi = math.pi; cos, sin = math.cos, math.sin
orange, burnt, green, avocado, olive, mustard, walnut, dark, black, cream, ivory, burgundy, terracotta, amber, brass, white, warm, leafA, leafB, steel = 'e96a19 c4481a 78852e 8a9440 565c22 d8a523 7a4a2c 4a2a1a 1e1612 f3e9d1 fbf4e2 792d3c b8562e c8782a d0a048 ffffff ffe2a8 5c7a30 7c9a3c b8b4ac'.split()

def model(name): global CUR; CUR = SETS[name] = []
def mod(bm, *mods): o = bake(obj(bm), *mods); b = bmesh.new(); b.from_mesh(o.data); return b
def A(zone, col, bm, at=(0, 0, 0), rx=0, ry=0, rz=0, s=1): # adds a volume to the model in progress: scaled, turned, moved
    s = s if isinstance(s, tuple) else (s,) * 3; m = Matrix.Translation(at) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((*s, 1))
    for v in bm.verts: v.co = (m @ v.co) * 10
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); CUR.append((zone + '#' + col, obj(bm)))
def paint(zone, bm, tint, at=(0, 0, 0)): # one skin, a colour per face: tint(centre) -> colour
    bmesh.ops.triangulate(bm, faces=bm.faces); groups = {}
    for f in bm.faces: groups.setdefault(tint(f.calc_center_median()), []).append([tuple(v.co) for v in f.verts])
    for c, F in groups.items(): b = bmesh.new(); [b.faces.new([b.verts.new(p) for p in f]) for f in F]; bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); A(zone, c, b, at)
def soft(w, d, h, x=0, y=0, z=0, r=.015, seg=1): return mod(box(w, d, h, (x, y, z + h / 2)), ('BEVEL', dict(width=r, segments=seg, limit_method='ANGLE', angle_limit=.6))) # box with softened edges, z = its foot
def cush(w, d, h, x=0, y=0, z=0, n=4.5, cuts=3, crown=0): # a stuffed cushion: between the box and the ball; crown: how far its middle swells
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        p = v.co; k = sum(abs(q) ** n for q in p) ** (1 / n); p = p / k; c = crown * max(0, 1 - p.x ** 2) * max(0, 1 - p.y ** 2) if p.z > .3 else 0; v.co = Vector((x + p.x * w / 2, y + p.y * d / 2, z + h / 2 + p.z * h / 2 + c))
    return bm
def ov(w, d, n=28, e=2.3): return [(math.copysign(abs(cos(i / n * 2 * pi)) ** (2 / e), cos(i / n * 2 * pi)) * w / 2, math.copysign(abs(sin(i / n * 2 * pi)) ** (2 / e), sin(i / n * 2 * pi)) * d / 2) for i in range(n)] # outline between the oval and the rectangle
def rings(R, caps=3): # skin through outlines [[(x, y, z), ...], ...], closed at the bottom (1) and at the top (2)
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in R]; n = len(V[0])
    for a, b in zip(V, V[1:]): [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]
    if caps & 1: bm.faces.new(V[0][::-1])
    if caps & 2: bm.faces.new(V[-1])
    return bm
def slab(w, d, P, n=28, e=2.3, x=0, y=0, caps=3): return rings([[(x + a, y + b, z) for a, b in ov(w - 2 * i, d - 2 * i, n, e)] for i, z in P], caps) # an oval or squarish body from its profile [(inset, z), ...]
def pipe(P, r, n=6, smooth=0): # a round bar through points, its corners rounded off by `smooth` passes; r may be a list
    P = [Vector(p) for p in P]; r = r if isinstance(r, list) else [r] * len(P)
    for _ in range(smooth): Q, q = [P[0]], [r[0]]; [(Q.extend((a.lerp(b, .25), a.lerp(b, .75))), q.extend((s * .75 + t * .25, s * .25 + t * .75))) for a, b, s, t in zip(P, P[1:], r, r[1:])]; P, r = Q + [P[-1]], q + [r[-1]]
    R = []; u = None
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = (u - d * u.dot(d)).normalized() if u else d.orthogonal().normalized(); v = d.cross(u); R.append([tuple(p + (u * cos(k / n * 2 * pi) + v * sin(k / n * 2 * pi)) * r[i]) for k in range(n)])
    return rings(R)
def disc(r, x, y, z, t=.01, n=12, c=.25): bm = lathe([(r, 0), (r, t * (1 - c)), (r * .88, t), (0, t)], n); [setattr(v, 'co', Vector((v.co.x + x, y - v.co.z, v.co.y + z))) for v in bm.verts]; return bm # facing the front: a knob, a dial
def ring(r, w, x, y, z, t=.02, n=20): # a flat ring facing the front
    bm = lathe([(r, 0), (r, t * .7), (r - w * .25, t), (r - w * .75, t), (r - w, t * .5)], n); [setattr(v, 'co', Vector((v.co.x + x, y - v.co.z, v.co.y + z))) for v in bm.verts]; return bm
def orb(r, x, y, z, n=8, sz=1): return lathe([(0, -r * sz)] + [(r * cos(a), r * sz * sin(a)) for a in (-.95, -.32, .32, .95)] + [(0, r * sz)], n, (x, y, z))
def panel(w, h, x, y, z, t=.025, field=.045, depth=.012): # a moulded door: soft edges, a sunken field; back at y, foot at z
    bm = box(w, t, h, (x, y - t / 2, z + h / 2)); bm.faces.ensure_lookup_table(); f = min(bm.faces, key=lambda f: f.calc_center_median().y); g = bmesh.ops.bevel(bm, geom=list(f.edges), offset=.008, segments=1, affect='EDGES')
    f = min(bm.faces, key=lambda f: (round(f.calc_center_median().y, 4), -f.calc_area())); field = min(field, w * .28, h * .28); bmesh.ops.inset_region(bm, faces=[f], thickness=field, depth=0); bmesh.ops.inset_region(bm, faces=[f], thickness=.01, depth=-depth)
    bmesh.ops.delete(bm, geom=[q for q in bm.faces if q.calc_center_median().y > y - 1e-4], context='FACES'); return bm
def doors(n, w, h, z, y, cols, knob='disc', x=0, gap=.016, zone='matter'):
    l = w / n
    for i in range(n):
        cx = x - w / 2 + l * (i + .5); A(zone if cols[i % len(cols)] != walnut else 'wood', cols[i % len(cols)], panel(l - gap, h, cx, y, z))
        if knob == 'disc': A('chrome', white, disc(.036, cx + (-1 if i & 1 else 1) * l * .33, y - .02, z + h * .6, .03, 10))
        elif knob == 'bar': A('chrome', white, pipe([(cx - l * .27, y - .018, z + h - .07), (cx - l * .25, y - .05, z + h - .07), (cx + l * .25, y - .05, z + h - .07), (cx + l * .27, y - .018, z + h - .07)], .009, 5))
def mushroom(x, y, z, h, c=orange):
    s = lambda P: [(r * h, q * h) for r, q in P]; A('matter', c, lathe(s([(.3, 0), (.31, .03), (.25, .08), (.13, .2), (.09, .36), (.1, .52)]), 12, (x, y, z))); A('lit', warm, lathe(s([(.09, .5), (.38, .5), (.45, .58)]), 14, (x, y, z)))
    A('matter', c, lathe(s([(.45, .56), (.49, .6), (.47, .74), (.36, .89), (.2, .97), (0, 1)]), 14, (x, y, z)))
def vase(x, y, z, h, c, w=.3, n=11): A('matter', c, lathe([(r * w * h, q * h) for r, q in ((.55, 0), (.8, .06), (1, .24), (.96, .4), (.6, .58), (.36, .72), (.33, .88), (.5, 1), (.38, .98), (.2, .8), (0, .78))], n, (x, y, z)))
def glass(x, y, z, h=.15): A('glass', amber, lathe([(.032, 0), (.03, .006), (.007, .015), (.007, h * .4), (.034, h * .55), (.042, h * .78), (.036, h)], 9, (x, y, z)))
def books(x0, x1, y, z, h, d, seed): # books standing side by side, some lean; backs and undersides never seen
    rnd = random.Random(seed); x = x0
    while x < x1 - .05:
        w = rnd.uniform(.028, .06); t = h * rnd.uniform(.68, .98); q = rnd.uniform(.8, 1) * d; lean = .16 if rnd.random() < .12 else 0; bm = box(w - .003, q, t, (0, 0, t / 2)); bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.5 or f.normal.y > .5], context='FACES'); A('matter', rnd.choice([burgundy, mustard, cream, olive, terracotta, orange, dark, ivory, green]), bm, (x + w / 2 + lean * t * .5, y + (d - q) / 2, z), ry=lean); x += w + lean * t
def fused(bms, voxel, tris): o = fuse(bms, voxel, tris); b = bmesh.new(); b.from_mesh(o.data); return b
def feet(w, d, f, xs, c=dark): [A('wood', c, lathe([(.015, 0), (.02, .01), (.032, f)], 7, (x, y, 0))) for x in xs for y in (-d / 2 + .09, d / 2 - .09)]

# ---------- lounge ----------
def seat(): # one unit of the modular sofa, 0.95 wide: a plinth, two fat cushions, a back in three channels
    A('wood', dark, box(.9, .78, .07, (0, -.02, .035))); A('cloth', 'c1', cush(.945, .73, .17, 0, -.085, .055, 7, 2)); A('cloth', 'c1', cush(.935, .72, .19, 0, -.09, .2, 5, 3, .025))
    for j in (-1, 0, 1): A('cloth', 'c1', cush(.318, .25, .56, j * .3155, .325, .16, 4, 2))
model('seat'); seat()
model('seatFlat'); A('wood', dark, box(1.22, .78, .07, (0, 0, .035))); A('cloth', 'c1', cush(1.29, .88, .2, 0, 0, .055, 8, 2)); [A('cloth', 'c1', cush(.43, .87, .2, j * .43, 0, .24, 9, 2)) for j in (-1, 0, 1)]
model('cushion'); A('cloth', 'c1', cush(.4, .13, .34, 0, 0, 0, 3.2, 3))
model('coffeeTable'); A('matter', ivory, slab(.68, .54, [(0, 0), (.004, .012), (.05, .03), (.15, .075), (.185, .16), (.185, .24), (.14, .33), (.02, .4)], 18, 2, caps=0)); A('matter', orange, slab(1.6, 1, [(.05, .39), (.012, .4), (0, .425), (.012, .452), (.04, .46)], 30, 2.5, caps=1)); A('matter', ivory, slab(1.53, .93, [(0, .458), (.006, .474), (.02, .48)], 30, 2.5, caps=2))
model('tray'); A('matter', green, lathe([(.06, 0), (.07, .012), (.15, .05), (.21, .11), (.215, .12), (.19, .115), (.1, .055), (0, .045)], 14, (.1, -.05, 0)))
for x, y, z in ((.06, -.02, .105), (.15, -.07, .105), (.1, -.13, .1), (.09, -.06, .165)): A('matter', orange, orb(.048, x, y, z, 8, .92))
for i, c in enumerate((burgundy, mustard, cream)): A('matter', c, soft(.26, .34, .013, r=.003), (-.36, .05, i * .014), rz=.3 + i * .22)
vase(.5, .08, 0, .3, burgundy, .36)
def console(w, h, d):
    f = .16
    for s in (-1, 1): x = s * (w / 2 - .2); A('chrome', white, pipe([(x, d / 2 - .08, f + .02), (x, d / 2 - .08, .02), (x, -d / 2 + .08, .02), (x, -d / 2 + .08, f + .02)], .02, 6, 1))
    b = h - .3; A('wood', walnut, soft(w, d - .03, b - f, 0, .015, f, .03, 2)); doors(4, w - .1, b - f - .06, f + .03, -d / 2 + .03, [walnut, orange, orange, walnut]); A('matter', cream, soft(w, d, .03, 0, 0, b, .012, 2)); z = b + .03
    mushroom(-w * .34, 0, z, h - z); vase(w * .36, 0, z, h - z, green, .34); books(-.12, .3, .05, z, .25, .18, 4)
model('console24'); console(2.4, .84, .65)
model('console15'); console(1.5, .9, .6)
# ---------- dining room ----------
model('diningTable'); A('wood', walnut, slab(3.4, 1.75, [(.04, .69), (.01, .7), (0, .725), (0, .753)], 32, 6, caps=1)); A('matter', orange, slab(3.4, 1.75, [(.004, .753), (.008, .772), (.03, .78)], 32, 6))
for s in (-1, 1): A('wood', dark, box(2.4, .03, .05, (-.065, s * .7, .672)))
for x in (-1.38, 1.25):
    for y in (-.79, .79): A('chrome', white, lathe([(.036, 0), (.04, .01), (.036, .11), (.03, .12)], 9, (x, y, 0))); A('wood', walnut, lathe([(.024, .12), (.028, .3), (.039, .69)], 9, (x, y, 0)))
model('tableware')
for x in (-1.25, -.45, .35, 1.05):
    for s in (-1, 1):
        y = s * .56; A('matter', cream, lathe([(.09, 0), (.15, .012), (.16, .02), (.1, .012), (0, .012)], 14, (x, y, 0))); A('matter', green, lathe([(.06, .012), (.095, .026), (.09, .028), (0, .022)], 12, (x, y, 0))); glass(x + .2, s * .4, 0)
        A('chrome', white, box(.012, .17, .004, (x - .19, y, .003))); A('chrome', white, box(.016, .17, .004, (x + .19, y, .003)))
vase(0, 0, 0, .3, orange, .4); A('matter', walnut, lathe([(.08, 0), (.17, .03), (.26, .1), (.24, .1), (.15, .045), (0, .03)], 14, (-.75, 0, 0))); [A('matter', green if i & 1 else orange, orb(.06, -.75 + cos(i * 1.6) * .09, sin(i * 1.6) * .09, .11, 8)) for i in range(4)]
def shell(R, D, seatz, low, h, m=20, thick=.93, power=1.5): # a moulded seat: rim low in front, rising into the back (+Y)
    def rim(i): a = i / m * 2 * pi; b = max(0, sin(a)); return a, low + (h - low) * min(1, b * 1.2) ** power
    def r(k, f): return [(cos(rim(i)[0]) * R * k, sin(rim(i)[0]) * D * k, seatz + (rim(i)[1] - seatz) * f) for i in range(m)]
    return rings([r(.45, 0), r(.78, .06), r(.92, .3), r(.985, .7), r(1, 1), r(thick, 1), r(thick * .92, .66), r(thick * .84, .32), r(.6, .14), r(.2, .12)], 3)
model('tulip'); A('matter', ivory, lathe([(.265, 0), (.265, .01), (.2, .026), (.11, .055), (.05, .12), (.034, .22), (.04, .32), (.075, .39), (.16, .425)], 16)); A('matter', ivory, shell(.3, .3, .42, .55, .92)); A('cloth', 'c1', cush(.44, .43, .07, 0, -.01, .455, 2.4, 3, .01))
model('sideboard'); feet(3.6, .55, .15, (-1.64, -.54, .54, 1.64)); A('wood', walnut, soft(3.6, .52, .71, 0, .015, .15, .025, 2)); doors(6, 3.5, .6, .205, -.24, [walnut, mustard, orange])
model('onSideboard'); [mushroom(s * 1.35, 0, 0, .52, mustard) for s in (-1, 1)]; vase(.35, 0, 0, .42, burgundy); vase(.62, -.05, 0, .28, green, .4); A('chrome', white, slab(.62, .34, [(.01, 0), (0, .012), (.004, .02), (.02, .02), (.03, .012)], 24, 4, -.45)); [glass(-.64 + i * .12, .05 * (-1 if i & 1 else 1), .012, .14) for i in range(4)]
# ---------- kitchen ----------
model('island'); A('chrome', white, slab(1.99, .77, [(0, 0), (0, .09)], 28, 4.5, caps=0)); A('matter', avocado, slab(2.09, .87, [(.01, .09), (0, .1), (0, .84)], 32, 5, caps=0)); A('matter', ivory, slab(2.15, .93, [(.02, .84), (0, .855), (0, .885), (.012, .9)], 32, 5))
for t in (0, pi):
    k = len(CUR); doors(3, 1.5, .63, .14, -.432, [green], 'bar')
    if t: [setattr(v, 'co', Vector((-v.co.x, -v.co.y, v.co.z))) for _, o in CUR[k:] for v in o.data.vertices]
model('onIsland'); A('wood', walnut, soft(.5, .34, .03, -.55, -.1, 0, .01, 2)); [A('matter', orange if i else green, orb(.05, -.62 + i * .09, -.1, .078, 9)) for i in range(3)]
A('matter', orange, fused([ball(.1, (1, 1.7, .32), (.35, 0, .03)), ball(.075, (.95, .75, 1.6), (.35, .1, .16)), ball(.085, (.92, 2.1, .78), (.35, -.02, .335))], .014, 260)); A('chrome', white, lathe([(.045, .05), (.055, .055), (.095, .1), (.118, .19), (.123, .195), (.11, .19), (0, .1)], 14, (.35, -.09, 0))); A('chrome', white, lathe([(.02, .16), (.022, .28)], 7, (.35, -.09, 0))); A('chrome', white, disc(.03, .35, -.195, .335, .012, 10)); vase(.8, .1, 0, .34, cream, .34)
def counter(w, d, mode):
    h = .9; n = round(w / .56); b = d / 2; f = -d / 2; A('chrome', white, box(w - .04, d - .1, .09, (0, .04, .045))); A('matter', avocado, box(w, d - .05, h - .13, (0, .025, .09 + (h - .13) / 2)))
    doors(n, w - .02, h - .31, .11, f + .04, [green], 'bar'); doors(n, w - .02, .1, h - .165, f + .04, [cream], ''); A('matter', ivory, soft(w, d, .045, 0, 0, h - .045, .014, 2)); A('paperTiles', white, box(w, .02, .5, (0, b - .01, h + .25))); A('matter', avocado, soft(w, .3, .62, 0, b - .15, h + .5, .012)); doors(n, w - .02, .58, h + .52, b - .295, [green, green, orange])
    if mode == 'sink':
        A('chrome', white, soft(.9, d - .12, .012, -.2, 0, h, .004)); A('matter', '8a8880', slab(.4, d - .2, [(0, h + .013), (.02, h + .0135)], 20, 5, -.4, -.01)); [A('matter', '9a988f', box(.012, d - .22, .004, (x, -.01, h + .013))) for x in (-.1, -.02, .06, .14)]
        A('chrome', white, pipe([(-.35, b - .09, h), (-.35, b - .09, h + .3), (-.35, b - .2, h + .36), (-.35, b - .25, h + .24)], .016, 7, 2)); [A('chrome', white, lathe([(.02, 0), (.016, .03), (.032, .04), (.03, .055), (0, .06)], 8, (-.35 + s * .09, b - .09, h + .012))) for s in (-1, 1)]
        for x, y, q, c in ((1.3, 0, .24, orange), (1.08, .04, .2, mustard), (.9, .04, .16, burgundy)): A('matter', c, lathe([(q * .4, 0), (q * .44, q * .06), (q * .44, q * .78), (q * .4, q * .8)], 12, (x, y, h))); A('wood', walnut, lathe([(q * .42, q * .8), (q * .42, q * .88), (q * .1, q * .9), (q * .12, q), (0, q)], 12, (x, y, h)))
        A('matter', white, lathe([(.1, 0), (.12, .015), (.1, .02)], 12, (.35, 0, h))); [A('matter', c, lathe([(.12, .02 + i * .014), (.13, .028 + i * .014), (.1, .032 + i * .014), (0, .032 + i * .014)], 12, (.35, 0, h))) for i, c in enumerate((cream, orange, cream))]
    else:
        A('matter', orange, soft(.76, d - .01, h + .012, 0, -.003, 0, .015, 2)); y = f - .002; A('matter', black, soft(.58, .02, .36, 0, y, .23, .008)); A('lit', amber, soft(.42, .012, .2, 0, y - .012, .3, .005)); A('chrome', white, pipe([(-.3, y + .01, .65), (-.3, y - .035, .65), (.3, y - .035, .65), (.3, y + .01, .65)], .012, 6)); A('matter', cream, soft(.72, .012, .09, 0, y + .004, .735, .004))
        for i in range(5): A('chrome', white, disc(.032, -.26 + i * .13, y, .78, .026, 10))
        for x in (-.18, .18):
            for s in (-1, 1): A('matter', black, lathe([(.1, 0), (.1, .012), (.08, .018), (.045, .012), (0, .012)], 14, (x, s * .12, h + .012)))
        k = (.18, .1, h + .03); A('matter', mustard, lathe([(.11, 0), (.13, .02), (.125, .09), (.09, .15), (.05, .165), (0, .17)], 14, k)); A('matter', black, orb(.02, k[0], k[1], k[2] + .185, 7)); A('matter', mustard, pipe([(k[0] + .1, k[1], k[2] + .06), (k[0] + .16, k[1], k[2] + .1), (k[0] + .19, k[1], k[2] + .15)], [.026, .018, .013], 7, 1)); A('matter', black, pipe([(k[0] - .1, k[1], k[2] + .13), (k[0] - .07, k[1], k[2] + .24), (k[0] + .07, k[1], k[2] + .24), (k[0] + .1, k[1], k[2] + .13)], .011, 6, 1))
        A('chrome', white, rings([[(x * a, b - .001 - (1 - y) * q, z) for x, y in ((-.5, 0), (.5, 0), (.5, 1), (-.5, 1))] for a, q, z in ((.8, d * .95, h + .42), (.8, d * .95, h + .48), (.62, d * .8, h + .55), (.4, d * .6, h + .64), (.34, d * .55, h + 1.12))]))
model('counterSink'); counter(3.4, .5, 'sink')
model('counterHob'); counter(2.5, .66, 'hob')
model('fridge'); A('matter', black, box(.82, .65, .08, (0, .02, .04))); A('matter', avocado, soft(.9, .69, .62, 0, .02, 1.38, .06, 3)); A('matter', avocado, soft(.9, .69, 1.29, 0, .02, .07, .05, 3))
for z, l in ((1.45, .4), (.62, .62)): A('chrome', white, pipe([(-.35, -.32, z), (-.35, -.37, z + .03), (-.35, -.37, z + l - .03), (-.35, -.32, z + l)], .016, 6, 1))
A('chrome', white, soft(.3, .012, .05, .18, -.33, 1.78, .004)); [A('matter', c, disc(.05, x, -.325, z, .014, 10)) for x, z, c in ((.1, 1.1, orange), (.24, .96, mustard), (0, .9, burgundy))]; A('matter', cream, box(.15, .004, .2, (.2, -.328, 1.18)))
# ---------- rooms seen in passing ----------
def wardrobe(w, h, d, n):
    A('wood', walnut, soft(w, d - .03, h, 0, .015, 0, .012)); l = w / n
    for i in range(n):
        x = -w / 2 + l * (i + .5); y = -d / 2 + .03; A('wood', walnut, panel(l - .02, h - .14, x, y, .08, .025, .055, .02)); m = round((h - .3) / .075); bm = join([box(l - .15, .008, .06, (0, 0, 0)) for _ in range(m)]); bm.verts.ensure_lookup_table()
        for j in range(m):
            for v in bm.verts[j * 8:j * 8 + 8]: a = .5; yy, zz = v.co.y, v.co.z; v.co = Vector((x + v.co.x, y - .012 + yy * cos(a) - zz * sin(a) * .3, .165 + (j + .5) * (h - .31) / m + zz))
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > y - .011 and abs(f.normal.y) > .5 or abs(f.normal.x) > .9], context='FACES'); A('matter', 'c1', bm); A('chrome', white, disc(.03, x + (-1 if i & 1 else 1) * (l / 2 - .035), y - .02, h * .5, .02, 9))
model('wardrobe13'); wardrobe(1.3, 2, .55, 2)
model('wardrobe16'); wardrobe(1.6, 1.9, .55, 3)
model('desk'); A('wood', walnut, soft(2, 1, .05, 0, 0, .71, .018, 2))
for s in (-1, 1):
    x = s * .71; A('wood', walnut, soft(.46, .8, .59, x, 0, .12, .012)); A('chrome', white, box(.04, .7, .12, (x, 0, .06))); [(A('matter', orange, panel(.41, .17, x, -.4, .14 + i * .185, .02, .03, .008)), A('chrome', white, disc(.024, x, -.415, .225 + i * .185, .022, 8))) for i in range(3)]
mushroom(-.72, 0, .76, .4, green); A('matter', orange, rings([[(.15 + x * w, y * d - .05, z) for x, y in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))] for w, d, z in ((.4, .34, .76), (.4, .34, .8), (.36, .2, .87), (.34, .18, .87))])); A('matter', white, box(.26, .008, .2, (.15, .04, .95))); A('matter', black, pipe([(-.05, .02, .885), (.35, .02, .885)], .022, 8)); A('matter', cream, soft(.24, .3, .012, .58, .05, .76, .003))
for r in range(3): [A('matter', cream, box(.022, .022, .012, (.02 + i * .033, -.17 + r * .035, .815 + r * .014))) for i in range(9)]
def shelves(w, h, d, seed):
    n = max(1, round(w / 1.1)); l = w / n; s = (h - .5) / 4; A('wood', walnut, soft(w, d - .02, .46, 0, .01, 0, .01)); doors(n * 2, w - .04, .4, .03, -d / 2 + .03, [walnut, orange]); A('wood', dark, box(w, .02, h - .46, (0, d / 2 - .01, (h + .46) / 2)))
    for i in range(n + 1): A('wood', walnut, box(.05, d * .7, h - .46, (-w / 2 + .025 + i * (w - .05) / n, d * .15, (h + .46) / 2)))
    for j in range(4):
        z = .46 + j * s; A('wood', walnut, soft(w, d * .7, .035, 0, d * .15, z + s - .01, .006))
        for i in range(n):
            x0 = -w / 2 + l * i + .05; x1 = x0 + l - .08; D = min(.26, d * .5); q = z + .025
            if (i + j) % 3: books(x0, x1 - (.1 if j & 1 else 0), d * .15, q, s * .82, D, seed + i * 9 + j)
            else: vase(x0 + .14, d * .1, q, s * .7, (orange, mustard, green)[j % 3], .34); books(x0 + .32, x1, d * .15, q, s * .82, D, seed + i * 9 + j)
model('shelves34'); shelves(3.4, 2.1, .5, 3)
model('shelves85'); shelves(.85, 2, .9, 40)
model('washer')
for s, c in ((-1, ivory), (1, avocado)): x = s * .375; A('matter', c, soft(.73, .88, .92, x, .01, 0, .03, 2)); A('chrome', white, ring(.25, .08, x, -.43, .42, .04, 18)); A('matter', '5a4c40', lathe([(.18, 0), (.17, .012), (.1, .03), (0, .036)], 16), (x, -.435, .42), rx=pi / 2); A('chrome', white, soft(.6, .012, .1, x, -.434, .77, .004)); A('matter', orange, disc(.04, x + .2, -.44, .82, .025, 10)); [A('matter', black, box(.04, .012, .025, (x - .2 + i * .07, -.442, .82))) for i in range(3)]
model('toilet'); A('matter', avocado, slab(.4, .5, [(.03, 0), (.03, .03), (.075, .1), (.08, .2), (.03, .32), (0, .38), (0, .405)], 18, 2.2, 0, -.075)); A('matter', orange, slab(.42, .52, [(.01, .405), (0, .415), (.004, .435), (.05, .45)], 18, 2.2, 0, -.07)); A('matter', avocado, soft(.52, .19, .37, 0, .23, .4, .03, 2)); A('matter', avocado, soft(.55, .2, .035, 0, .225, .77, .012)); A('matter', avocado, box(.22, .2, .4, (0, .2, .2))); A('chrome', white, pipe([(-.16, .13, .7), (-.16, .105, .7), (-.09, .1, .69)], .012, 6))
# ---------- suite ----------
model('bed'); R = 1.275; A('carpet', burgundy, lathe([(1.2, 0), (1.2, .12)], 32)); A('matter', ivory, lathe([(1.23, .1), (1.26, .11), (1.268, .135), (1.25, .16)], 32))
bm = lathe([(1.225, .15), (1.25, .2), (1.262, .28), (1.24, .36)], 64); A('cloth', burnt, bm); [A('cloth', orange, cush(.13, .05, .2, 0, -1.247, .16, 3, 1), rz=(i + .5) / 32 * 2 * pi) for i in range(32)] # a skirt of stuffed channels
A('cloth', mustard, lathe([(1.225, .35), (1.262, .358), (1.272, .378), (1.255, .4), (1.2, .408)], 32))
bm = lathe([(1.21, .405), (1.14, .43), (1.02, .443), (.79, .446)], 32); A('cloth', orange, bm); A('cloth', burnt, lathe([(.79, .446), (.775, .441), (.76, .4465), (0, .447)], 32))
model('nightstand'); A('matter', orange, lathe([(.29, 0), (.32, .02), (.325, .06), (.325, .19), (.31, .215), (.3, .225), (.3, .24), (.31, .25), (.325, .275), (.325, .45), (.31, .485), (.28, .5), (0, .5)], 20)); A('chrome', white, pipe([(-.1, -.31, .34), (-.09, -.345, .34), (.09, -.345, .34), (.1, -.31, .34)], .012, 6)); mushroom(0, 0, .5, .55, burgundy)
model('armchair'); A('chrome', white, lathe([(.29, 0), (.29, .014), (.18, .03), (.05, .055), (.035, .1), (.035, .22)], 16)); A('matter', burgundy, shell(.4, .4, .2, .5, .9, 22, .9, 1.1)); A('cloth', orange, cush(.6, .56, .17, 0, -.03, .3, 2.6, 3, .02)); A('cloth', orange, cush(.5, .13, .36, 0, .2, .45, 3, 3))
# ---------- bathroom ----------
model('bath'); w, d = 2.55, .82; A('mosaic', avocado, rings([[(x * w / 2, y * d / 2, z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (0, .55)], 0))
def tub(q, e, z): return [(x, y, z) for x, y in ov(w * q, d * e, 32, 4)]
A('matter', avocado, rings([[(math.copysign(w / 2, x) if abs(x) > w * .36 else x * 1.2, max(-d / 2, min(d / 2, y * 1.6)), .55) for x, y in ov(w, d, 32, 9)]] + [[(x, y, .59) for x, y in ov(w, d, 32, 12)], tub(.9, .82, .6), tub(.86, .75, .59), tub(.83, .69, .5), tub(.78, .6, .42), tub(.6, .4, .4)], 2)); A('glass', '9fc4b0', rings([tub(.835, .7, .47), tub(.83, .695, .472)], 2))
A('chrome', white, pipe([(-1.175, 0, .6), (-1.175, 0, .82), (-1.05, 0, .84), (-1, 0, .72)], .022, 8, 2)); [A('chrome', white, lathe([(.03, 0), (.022, .05), (.045, .06), (.045, .08), (0, .09)], 8, (-1.175, s * .14, .6))) for s in (-1, 1)]; [A('cloth', c, cush(.2, .34, .07, 1.155, 0, .6 + i * .068, 5, 2)) for i, c in enumerate((orange, cream, terracotta))]
model('vanity'); A('matter', terracotta, slab(.65, .58, [(.02, 0), (0, .02), (0, .62), (.02, .66)], 24, 4, 0, .02, 0)); A('matter', avocado, slab(.72, .65, [(.05, .64), (.01, .67), (0, .72), (.004, .78), (.02, .8), (.1, .795), (.14, .77), (.2, .74)], 24, 3.6)); A('chrome', white, pipe([(0, .225, .79), (0, .225, .95), (0, .1, .98), (0, .07, .9)], .017, 7, 2)); A('chrome', brass, ring(.4, .09, 0, .315, 1.42, .04, 26)); A('chrome', 'dff0ee', disc(.32, 0, .305, 1.42, .006, 26)); [A('lit', warm, orb(.034, cos(i * pi / 6) * .362, .262, 1.42 + sin(i * pi / 6) * .362, 6)) for i in range(12)]; A('chrome', white, disc(.025, .12, -.268, .42, .025, 8)); A('matter', orange, lathe([(.03, 0), (.036, .09), (.03, .09), (.02, .01)], 9, (-.24, .12, .795)))
# ---------- games room ----------
model('billiard')
for x in (-.89, 0, .89):
    for y in (-.415, .415): A('wood', walnut, lathe([(.04, 0), (.066, .02), (.066, .05), (.045, .075), (.055, .13), (.085, .22), (.092, .32), (.08, .4), (.055, .44), (.075, .46), (.085, .5), (.1, .56)], 11, (x, y, 0)))
A('wood', walnut, soft(2.04, 1.09, .2, 0, 0, .52, .03, 2)); A('cloth', '5a7a2c', box(1.86, .91, .006, (0, 0, .777)))
for s in (-1, 1): # rails with their cushions between the pockets
    A('wood', dark, soft(2.1, .1, .09, 0, s * .525, .71, .018, 2)); A('wood', dark, soft(.1, 1.1, .09, s * 1, 0, .71, .018, 2)); [A('cloth', '4c6a24', prism([(-.36, 0), (.36, 0), (.33, 1), (-.33, 1)], 0, 1), (t * .45, s * .478, .765), s=(1, .03, .03)) for t in (-1, 1)]
for x in (-.96, 0, .96):
    for y in (-.495, .495): A('chrome', brass, lathe([(.066, .79), (.078, .8), (.078, .81), (.05, .814), (.046, .803)], 12, (x, y, 0))); A('matter', black, lathe([(.05, .804), (0, .804)], 12, (x, y, 0)))
hue = [orange, cream, burgundy, mustard, green, black]; i = 0
for r in range(4):
    for j in range(r + 1): A('matter', hue[i % 6], orb(.034, .42 + r * .064, (j - r / 2) * .074, .815, 8)); i += 1
A('matter', white, orb(.034, -.5, -.05, .815, 8)); A('wood', mustard, pipe([(-.95, -.28, .85), (.35, -.48, .83)], [.018, .008], 6))
model('hifi'); w, h, d, t = 1.95, .9, .65, .52; A('wood', walnut, soft(w, d, .05, 0, 0, t - .05, .01)); A('wood', walnut, soft(w, d, .05, 0, 0, .06, .01)); [A('wood', walnut, box(.05, d - .01, t - .15, (x * (w / 2 - .025), 0, .11 + (t - .15) / 2))) for x in (-1, -.34, .34, 1)]; A('wood', dark, box(w - .05, .03, t - .1, (0, d / 2 - .03, t / 2))); A('matter', black, box(w - .2, d - .2, .06, (0, 0, .03)))
def sleeves(x0, x1, y, z, h, d, seed): rnd = random.Random(seed); n = int((x1 - x0) / .024); [A('matter', rnd.choice([orange, cream, mustard, burgundy, avocado, terracotta, dark]), box(.017, d, h * (.93 + .07 * rnd.random()), (x0 + (i + .5) * (x1 - x0) / n, y, z + h * .48))) for i in range(n)]
sleeves(-.28, .28, -.05, .11, .33, .32, 3); sleeves(.38, .88, -.05, .11, .33, .32, 5); A('matter', steel, soft(.56, .45, .2, -.64, -.04, .11, .01)); y = -.265; A('lit', amber, box(.35, .01, .05, (-.66, y, .255))); [A('chrome', white, disc(.026, -.82 + i * .1, y, .165, .03, 10)) for i in range(4)]
for s in (-1, 1):
    x = s * .795; A('wood', walnut, soft(.34, .32, h - t, x, 0, t, .012)); A('grille', white, panel(.3, h - t - .04, x, -.158, t + .02, .014, .012, .006)); A('matter', orange, ring(.105, .03, x, -.168, t + .13, .016, 16)); A('matter', black, lathe([(.076, 0), (.03, -.012), (.024, .004), (0, .01)], 14), (x, -.17, t + .13), rx=pi / 2); A('matter', steel, disc(.036, x, -.168, t + .29, .014, 10))
A('matter', orange, soft(.56, .44, .1, 0, 0, t, .02, 2)); A('matter', black, lathe([(.17, .1), (.172, .115), (.165, .12), (.062, .119)], 20, (-.05, 0, t))); A('matter', mustard, lathe([(.062, .119), (.055, .122), (0, .122)], 12, (-.05, 0, t))); A('chrome', white, lathe([(.03, .1), (.03, .14), (0, .145)], 9, (.21, .14, t))); A('chrome', white, pipe([(.21, .17, t + .15), (.21, .0, t + .15), (.15, -.09, t + .14), (.08, -.1, t + .128)], .009, 5, 1))
model('bar'); w, h, d = 1.25, .9, .6; A('wood', walnut, box(w - .04, d - .12, h - .07, (0, .03, (h - .07) / 2))); l = (w - .08) / 5; [A('cloth', burgundy, cush(l - .006, .09, h - .22, -w / 2 + .04 + l * (i + .5), -d / 2 + .08, .1, 4, 2)) for i in range(5)]; [A('chrome', brass, orb(.014, -w / 2 + .04 + l * (i + .5), -.27, z, 6)) for i in range(5) for z in (.3, .55)]; A('wood', dark, soft(w, d, .07, 0, 0, h - .07, .025, 3)); A('chrome', brass, pipe([(-.595, -.24, .12), (-.595, -.28, .12), (.595, -.28, .12), (.595, -.24, .12)], .018, 7))
for x, c, q in ((-.45, green, .32), (-.34, amber, .28), (-.24, burgundy, .34), (-.13, brass, .26), (-.02, olive, .3)): A('matter', c, lathe([(.034, 0), (.042, .01), (.042, q * .5), (.03, q * .64), (.014, q * .74), (.013, q * .95), (.018, q * .96), (.018, q), (0, q)], 9, (x, .1, h))); A('matter', cream, lathe([(.0425, q * .16), (.0425, q * .4)], 9, (x, .1, h)))
A('chrome', white, lathe([(.05, 0), (.07, .02), (.09, .15), (.094, .165), (.084, .16), (.05, .03), (0, .03)], 12, (.32, 0, h))); [glass(x, -.12, h) for x in (.16, .48)]
model('bench'); A('wood', dark, soft(2.48, 1.18, .08, r=.01)); l = 2.6 / 6; [A('cloth', avocado if i & 1 else green, cush(l - .004, 1.3, .3, -1.3 + l * (i + .5), 0, .07, 9, 3)) for i in range(6)]
# ---------- lamps, pictures, curtains: what hangs is drawn LIFT metres up ----------
Z = LIFT; model('globe'); A('lit', warm, lathe([(0, -1)] + [(cos(a), sin(a)) for a in (-1.1, -.7, -.25, .2, .62)] + [(.62, .77)], 14, (0, 0, Z / .16)), s=.16); A('chrome', white, lathe([(.66, .7), (.68, .78), (.5, 1.0), (.2, 1.12), (.08, 1.2), (.05, 1.3)], 12, (0, 0, Z / .16)), s=.16)
model('rod'); A('chrome', white, lathe([(.007, -1), (.007, 0)], 5, (0, 0, Z))); model('rose'); A('chrome', white, lathe([(.012, -.045), (.05, -.03), (.07, -.01), (.07, 0)], 12, (0, 0, Z)))
model('shade'); r = .3; A('matter', 'c1', lathe([(r, 0), (r * 1.03, .012), (r * 1.02, .05), (r * .9, .12), (r * .66, .185), (r * .4, .225), (r * .22, .25), (r * .17, .3), (.012, .31)], 18, (0, 0, Z))); A('matter', cream, lathe([(r * .2, .22), (r * .62, .17), (r * .86, .1), (r * .97, .04), (r, 0)], 18, (0, 0, Z))); A('lit', warm, orb(.11, 0, 0, Z + .05, 10))
model('sconce'); A('matter', orange, soft(.2, .045, .62, 0, -.0225, Z - .31, .022, 2)); [(A('chrome', white, pipe([(0, -.04, Z + s * .16), (0, -.1, Z + s * .16)], [.034, .022], 9)), A('lit', warm, orb(.092, 0, -.178, Z + s * .16, 10))) for s in (-1, 1)]
model('frame'); A('wood', walnut, panel(1.3, 1.05, 0, 0, Z - .525, .05, .035, .014)); A('matter', 'c1', box(1.2, .004, .95, (0, -.038, Z))) # a picture: its frame, and the rounds and the waves the game composes in it
model('round'); A('matter', 'c1', disc(1, 0, 0, Z, .05, 20, .1))
model('wave'); Q = [(-.5 + k / 14, sin(k * .62) * .5) for k in range(15)]; bm = bmesh.new(); up, dn = [[bm.verts.new((x, 0, Z + z + s * .42)) for x, z in Q] for s in (1, -1)]; [bm.faces.new((dn[k], dn[k + 1], up[k + 1], up[k])) for k in range(14)]; A('matter', 'c1', bm)
model('clock') # a sunburst: long and short rays, each a tapering lozenge
for i in range(16): l = .5 if i % 2 == 0 else .38; A('wood' if i % 2 == 0 else 'chrome', walnut if i % 2 == 0 else brass, rings([[(-.012, -.02, .16), (0, -.034, .16), (.012, -.02, .16)], [(-.026, -.02, l * .72), (0, -.04, l * .72), (.026, -.02, l * .72)], [(-.003, -.02, l), (0, -.022, l), (.003, -.02, l)]]), (0, 0, Z), ry=i * pi / 8)
A('chrome', brass, ring(.2, .04, 0, -.02, Z, .045, 22)); A('matter', cream, disc(.175, 0, -.025, Z, .014, 22)); [A('matter', dark, box(.012, .006, .03, (0, 0, .145)), (0, -.042, Z), ry=i * pi / 6) for i in range(12)]; A('matter', black, box(.016, .006, .1, (0, 0, .045)), (0, -.047, Z), ry=.9); A('matter', black, box(.012, .006, .14, (0, 0, .06)), (0, -.052, Z), ry=-.75); A('matter', orange, disc(.02, 0, -.05, Z, .012, 9))
model('curtain'); n = 36; bm = bmesh.new() # deep folds, tighter at the top, that spread and drag a little on the floor
L = [[bm.verts.new(((k / n - .5) * (1 - .12 * q ** 2) * 1.0, sin(k / n * 2 * pi * 6) * (.035 + .03 * (1 - q)) + sin(k * .9) * .006 * (1 - q), q * 4.95)) for k in range(n + 1)] for q in (0, .06, .35, .7, 1)]
[bm.faces.new((a[k], a[k + 1], b[k + 1], b[k])) for a, b in zip(L, L[1:]) for k in range(n)]; A('cloth', 'c1', bm); A('chrome', white, pipe([(-.55, 0, 5), (.55, 0, 5)], .025, 7)); [A('chrome', white, orb(.045, s * .56, 0, 5, 8)) for s in (-1, 1)]; [A('chrome', brass, disc(.04, -.4 + i * .16, -.02, 4.98, .02, 8)) for i in range(6)]
# ---------- plants ----------
def split(l, w, drop, seed): # a leaf of monstera along +Y from its stalk: folded along the rib, cut into lobes, its tip hanging
    E = [(0, 0), (.3, -.05), (.46, .14), (.5, .3), (.3, .33), (.5, .47), (.47, .58), (.24, .56), (.42, .74), (.34, .83), (.16, .77), (.2, .98), (0, 1.12)]; rib = [0, .02, .1, .22, .32, .4, .5, .56, .66, .75, .78, .92, 1.12]
    f = lambda x, y: (x * w, y * l, abs(x) * w * .4 - drop * l * y * y - .1 * l * abs(x) * y); bm = bmesh.new(); m = [bm.verts.new(f(0, y)) for y in rib]
    for g in (-1, 1): e = [m[0]] + [bm.verts.new(f(g * x, y)) for x, y in E[1:-1]] + [m[-1]]; [bm.faces.new(q if g > 0 else q[::-1]) for q in ((dict.fromkeys((m[k], e[k], e[k + 1], m[k + 1]))) and tuple(dict.fromkeys((m[k], e[k], e[k + 1], m[k + 1]))) for k in range(12)) if len(q) > 2]
    return bm
def plant(w, h, seed):
    rnd = random.Random(seed); R = w / 2; p = h * .3; A('matter', ivory, lathe([(R * .5, 0), (R * .52, p * .04), (R * .34, p * .16), (R * .32, p * .26), (R * .5, p * .42), (R * .76, p * .62), (R * .85, p * .84), (R * .83, p * .96), (R * .78, p), (R * .7, p * .98), (R * .66, p * .88)], 16)); A('leaf', dark, lathe([(R * .68, p * .9), (0, p * .93)], 12))
    for i in range(14):
        a = i * 2.4 + rnd.random() * .6; hi = p + (h - p) * (.4 + .52 * rnd.random()); out = R * (.6 - .32 * (hi - p) / (h - p)); X, Y = cos(a), sin(a); l = w * (.32 + .1 * rnd.random()); A('leaf', leafA, pipe([(X * .03, Y * .03, p * .88), (X * out * .35, Y * out * .35, p + (hi - p) * .65), (X * out, Y * out, hi)], [.013, .01, .006], 4, 1)); A('leaf', leafA if i % 3 else leafB, split(l, l * 1.02, .3 + .2 * rnd.random(), i), (X * out, Y * out, hi), rz=a - pi / 2, rx=-.05 - .35 * rnd.random())
for i, (w, h, s) in enumerate(((.75, 1.3, 5), (.7, 1.2, 8))): model('plant%d' % i); plant(w, h, s)
def blade(l, w, lean, n=4): # an arching strap, folded along the middle
    bm = bmesh.new(); L = []
    for k in range(n + 1): t = k / n; q = w * (.55 + 1.5 * t - 2.05 * t * t) * .9 if k < n else 0; a = lean * (.35 + .9 * t); y, z = l * t * sin(a), l * t * cos(a) * (1 - .22 * t * lean); L.append([bm.verts.new((s * q, y - (0 if s else .25 * q), z + abs(s) * q * .35)) for s in ((-1, 0, 1) if k < n else (0,))])
    for a, b in zip(L, L[1:]): [bm.faces.new((a[0], a[1], b[1], b[0])), bm.faces.new((a[1], a[2], b[2], b[1]))] if len(b) == 3 else [bm.faces.new((a[0], a[1], b[0])), bm.faces.new((a[1], a[2], b[0]))]
    return bm
for m in range(3): # what grows in the planters, a tuft every 30 cm: straps, a fern, round leaves
    model('tuft%d' % m); rnd = random.Random(m + 2)
    for i in range((9, 10, 6)[m]):
        a = i * 2.4; c = leafB if i % 3 == 0 else leafA
        if m < 2: A('leaf', c, blade((.24, .22)[m] * rnd.uniform(.75, 1), (.026, .034)[m], (.35, .95)[m] * rnd.uniform(.6, 1.1), 3), (cos(a) * .035, sin(a) * .035, 0), rz=a - pi / 2)
        else: l = rnd.uniform(.12, .2); A('leaf', c, split(.13, .13, .5, i), (cos(a) * .05, sin(a) * .04, l), rz=a - pi / 2, rx=-.2); A('leaf', leafA, pipe([(0, 0, 0), (cos(a) * .05, sin(a) * .04, l)], .005, 3))
for l in (120, 240): model('trough%d' % l); w = l / 100; A('wood', dark, box(w - .06, .26, .05, (0, 0, .025))); A('wood', walnut, soft(w, .32, .21, 0, 0, .05, .014)); A('matter', orange, soft(w + .006, .326, .035, 0, 0, .13, .008)); A('matter', ivory, slab(w, .32, [(0, .255), (0, .28), (.008, .288), (.022, .288), (.028, .27)], 24, 14, caps=0)); A('leaf', olive, box(w - .05, .27, .01, (0, 0, .272)))
model('crate'); [A('matter', 'c1', soft(.33, .016, .085, 0, s * .162, z, .005)) for s in (-1, 1) for z in (.02, .13)]; [A('matter', 'c1', soft(.016, .34, .215, s * .157, 0, .01, .005)) for s in (-1, 1)]; A('matter', dark, box(.3, .31, .02, (0, 0, .02)))
rnd = random.Random(9); [A('matter', c, box(.017, .3, .3, (0, 0, .15)), (-.127 + i * .032, 0, .02 + .012 * (i * 5 % 3)), ry=rnd.uniform(-.05, .05)) for i, c in enumerate((orange, cream, burgundy, mustard, avocado, terracotta, cream, burnt, 'c1'))]
model('book') # a large one lying flat, 5 cm thick, its spine along the front: the ramps rest on piles of them
A('matter', 'c1', soft(.46, .34, .006, 0, 0, 0, .002)); A('matter', 'c1', soft(.46, .34, .006, 0, 0, .044, .002)); A('matter', 'c1', soft(.46, .012, .046, 0, -.166, .002, .005, 2)); A('matter', cream, box(.44, .32, .038, (0, .002, .025))); [A('matter', mustard, box(.03, .003, .036, (x, -.1725, .025))) for x in (-.15, .15)]
model('pouf'); bm = lathe([(0, .02), (.19, 0), (.235, .06), (.25, .14), (.238, .22), (.19, .275), (.1, .295), (.03, .285), (0, .28)], 24)
for v in bm.verts: # sixteen gores
    a = math.atan2(v.co.y, v.co.x); k = 1 - .035 * (round(a / (2 * pi) * 24) % 2); v.co.x *= k; v.co.y *= k
A('cloth', 'c1', bm); A('matter', burnt, orb(.02, 0, 0, .288, 7)); A('cloth', burnt, lathe([(.249, .128), (.256, .14), (.249, .152)], 24))
model('bin'); A('matter', black, lathe([(.16, 0), (.165, .008), (.16, .035)], 16)); A('matter', 'c1', lathe([(.158, .035), (.168, .06), (.17, .28), (.165, .49)], 16)); A('chrome', white, lathe([(.166, .485), (.174, .495), (.174, .51), (.15, .515), (.14, .5), (0, .5)], 16)); A('matter', 'c1', lathe([(.168, 0), (.172, .012), (.15, .055), (.09, .085), (0, .098)], 16, (0, -.165, 0)), (0, .165, .515), rx=-.3); A('chrome', white, soft(.09, .08, .014, 0, -.185, .02, .005)); A('chrome', white, pipe([(-.05, .16, .52), (0, .185, .54), (.05, .16, .52)], .012, 5))
model('skittle'); A('matter', cream, lathe([(.017, 0), (.021, .008), (.0215, .02), (.018, .037)], 10)); A('matter', orange, lathe([(.018, .037), (.0145, .048), (.0105, .057)], 10)); A('matter', cream, lathe([(.0105, .057), (.0098, .064), (.0135, .072), (.0152, .08), (.0125, .0885), (.006, .0925), (0, .093)], 10))
# ---------- doors, stairs ----------
model('door'); w, h = 1, 2.5 # one leaf 1 m wide and its frame, seen from the side its front looks to; the wall behind is the scenery's
for s in (-1, 1): A('wood', walnut, soft(.07, .1, h, s * .465, 0, 0, .012))
A('wood', walnut, soft(1, .1, .08, 0, 0, h - .08, .012)); [A('matter', burnt, panel(.86, q, 0, -.01, z, .035, .11, .02)) for z, q in ((.02, 1.12), (1.15, 1.26))]; A('chrome', brass, disc(.05, .34, -.045, 1.12, .01, 12)); A('chrome', brass, pipe([(.34, -.05, 1.12), (.34, -.09, 1.12), (.23, -.09, 1.12)], .014, 7, 1))
model('frontDoor'); [A('wood', walnut, soft(.09, .2, 2.3, s * .855, 0, 0, .015)) for s in (-1, 1)]; [A('matter', burnt, panel(.8, 2.2, s * .405, -.05, .02, .05, .1, .025)) for s in (-1, 1)]; [A('chrome', brass, ring(.24, .035, s * .405, -.075, 1.45, .03, 22)) for s in (-1, 1)]; [A('lit', warm, disc(.205, s * .405, -.075, 1.45, .008, 20)) for s in (-1, 1)]; [A('chrome', white, pipe([(s * .06, -.1, .75), (s * .06, -.16, .78), (s * .06, -.16, 1.12), (s * .06, -.1, 1.15)], .018, 7)) for s in (-1, 1)]
model('step'); r = 2.7 / 17; A('stone', cream, box(1.8, .27, r - .05, (0, 0, (r - .05) / 2))); A('wood', walnut, soft(1.8, .3, .05, 0, -.015, r - .05, .014)); A('carpet', 'c1', soft(1.2, .306, .054, 0, -.016, r - .05, .018, 2)); A('carpet', 'c1', box(1.2, .008, r - .05, (0, -.138, (r - .05) / 2))); A('chrome', brass, pipe([(-.63, -.15, .012), (.63, -.15, .012)], .007, 5))
# ---------- toys and small life ----------
model('loco'); A('matter', burgundy, soft(.17, .085, .03, 0, 0, .025, .006)); A('matter', green, pipe([(-.03, 0, .098), (.075, 0, .098), (.082, 0, .098)], [.036, .036, .028], 14)); A('chrome', brass, pipe([(.03, 0, .098), (.038, 0, .098)], .0375, 14)); A('matter', burgundy, soft(.058, .085, .085, -.055, 0, .05, .006)); A('matter', black, soft(.07, .1, .012, -.055, 0, .137, .005, 2)); A('chrome', brass, lathe([(.01, .128), (.011, .165), (.02, .182), (.02, .19), (.012, .186)], 9, (.058, 0, 0))); A('chrome', brass, lathe([(.014, .13), (.012, .145), (0, .152)], 8, (.018, 0, 0))); A('lit', warm, orb(.012, .088, 0, .1, 7)); [A('lit', amber, box(.03, .004, .03, (-.055, s * .0425, .108))) for s in (-1, 1)]; A('chrome', white, rings([[(.085, y, z) for y, z in ((-.045, .01), (.045, .01), (.03, .045), (-.03, .045))], [(.12, 0, z) for z in (.008, .009, .012, .011)]]))
def bogies(X, r):
    for x in X:
        for s in (-1, 1): A('matter', black, disc(r, 0, 0, 0, .012, 11), (x, s * .043, r + .006), rz=0 if s < 0 else pi); A('chrome', white, disc(r * .4, 0, 0, 0, .016, 7), (x, s * .043, r + .006), rz=0 if s < 0 else pi)
bogies((-.055, .005, .06), .022)
model('wagon'); A('matter', 'c1', soft(.17, .085, .07, 0, 0, .03, .008)); A('matter', cream, slab(.18, .096, [(0, .1), (0, .106), (.012, .118), (.03, .122)], 18, 5)); [A('lit', warm, box(.034, .004, .028, (x, s * .0425, .072))) for x in (-.05, 0, .05) for s in (-1, 1)]; bogies((-.052, .052), .018); A('chrome', white, pipe([(.08, 0, .035), (.1, 0, .035)], .005, 5))
model('toyTrack'); R, L = .27, .62; length = 4 * L + 2 * pi * R
def along(s):
    s %= length
    if s < 2 * L: return -L + s, R, 0
    s -= 2 * L
    if s < pi * R: q = s / R; return L + sin(q) * R, cos(q) * R, q
    s -= pi * R
    if s < 2 * L: return L - s, -R, pi
    q = (s - 2 * L) / R; return -L - sin(q) * R, -cos(q) * R, pi + q
for i in range(44): x, z, q = along((i + .5) / 44 * length); A('wood', dark, box(.024, .12, .008, (0, 0, .004)), (x, -z, 0), rz=-q)
for s in (-.036, .036): Q = [along(i / 44 * length) for i in range(45)]; A('chrome', white, pipe([(x + sin(q) * s, -(z + cos(q) * s), .014) for x, z, q in Q], .005, 4))
model('duck'); A('matter', mustard, fused([ball(.085, (1, 1.25, .68), (0, .01, .035)), ball(.05, (1, 1, 1), (0, -.045, .12)), ball(.035, (.8, 1.3, .8), (0, .1, .075))], .01, 220)); A('matter', orange, slab(.044, .05, [(.012, .1), (0, .107), (.01, .115)], 10, 2.2, 0, -.105)); [A('matter', black, orb(.009, s * .024, -.087, .138, 6)) for s in (-1, 1)]; [A('matter', 'c89018', ball(.05, (.3, 1, .5), (s * .078, .02, .05), sub=1)) for s in (-1, 1)]
model('toaster'); A('chrome', white, slab(.3, .17, [(.012, .015), (0, .03), (0, .16), (.012, .2), (.035, .215)], 24, 4.5)); A('matter', black, slab(.31, .18, [(.01, 0), (0, .006), (.004, .02)], 24, 4.5)); [A('matter', black, box(.2, .024, .003, (0, s * .035, .2165))) for s in (-1, 1)]; A('matter', black, soft(.02, .05, .022, .158, 0, .13, .006)); A('matter', orange, disc(.02, .0, -.084, .07, .01, 9)); [A('matter', orange, box(.18, .002, .008, (0, -.086, z))) for z in (.12, .14)]
model('toast'); T = [(-.075, 0), (.075, 0), (.078, .085), (.09, .11), (.08, .14), (.04, .155), (0, .148), (-.04, .155), (-.08, .14), (-.09, .11), (-.078, .085)]; A('matter', 'b87838', mod(prism(T, -.011, .011), ('BEVEL', dict(width=.004, segments=1, limit_method='ANGLE', angle_limit=.8)))); A('matter', 'ecc890', prism([(x * .82, .012 + z * .84) for x, z in T], -.0125, .0125))
model('mirrorBall'); B = .32; A('matter', dark, orb(B * .955, 0, 0, LIFT, 20)); rows_ = 13; tiles = {}
for j in range(rows_):
    n = max(6, round(28 * cos((j + .5) / rows_ * pi - pi / 2)))
    for i in range(n):
        p = lambda a, b, r=1: (cos(a / n * 2 * pi) * cos(b / rows_ * pi - pi / 2) * B * r, sin(a / n * 2 * pi) * cos(b / rows_ * pi - pi / 2) * B * r, sin(b / rows_ * pi - pi / 2) * B * r); g = .06; v = (i * 7 + j * 5) % 9; key = ('lit', (white, warm)[v]) if v < 2 else ('chrome', (white, 'b8c4cc', 'e8dcc8')[(i + j) % 3]); tiles.setdefault(key, []).append([p(i + g, j + g), p(i + 1 - g, j + g), p(i + 1 - g, j + 1 - g), p(i + g, j + 1 - g)])
for (z, c), F in tiles.items(): bm = bmesh.new(); [bm.faces.new([bm.verts.new(q) for q in f]) for f in F]; A(z, c, bm, (0, 0, LIFT))
A('chrome', white, lathe([(.055, B - .02), (.055, B + .025), (.03, B + .04), (0, B + .042)], 11, (0, 0, LIFT)))
# ---------- garden ----------
model('hedge'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).x) > 1], cuts=12, use_grid_fill=True); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).x) < .01], cuts=1, use_grid_fill=True)
for v in bm.verts: p = v.co; k = sum(abs(q) ** 8 for q in p) ** (1 / 8); q = p / k; q *= 1 + .07 * noise.noise(Vector((p.x * 9, p.y * 2, p.z * 2))); v.co = Vector((q.x * 3.2, q.y * .58, max(0, .65 + q.z * .64)))
A('leaf', leafA, bm)
for m in range(2): # umbrella pines, 10 m: a leaning trunk that forks under a flat crown of several masses
    model('pine%d' % m); rnd = random.Random(m * 5 + 3); b = rnd.uniform(-.7, .7); top = Vector((b, rnd.uniform(-.4, .4), 6.6)); limbs = [pipe([(0, 0, -.2), (b * .3, 0, 2.6), tuple(top * .72 + Vector((b * .1, 0, .2))), tuple(top)], [.26, .19, .16, .13], 8, 1)]; crowns = [(0, 0, 8.1, 1.9)]
    for i in range(5): a = i * 1.26 + rnd.random() * .5; q = rnd.uniform(1.7, 2.4); crowns.append((cos(a) * q, sin(a) * q, rnd.uniform(7.1, 7.9), rnd.uniform(1.25, 1.65)))
    for x, y, z, r in crowns: limbs.append(pipe([tuple(top * .9), (b * .7 + x * .45, top.y + y * .45, 6.9), (b + x, y, z)], [.11, .09, .05], 5, 1))
    A('wood', walnut, join(limbs)); [A('leaf', ('4e6c2c', leafA)[i & 1], mod(ball(r, (1.2, 1.2, .42), (b + x, y, z), .22, .9, m * 9 + i, 3), ('DECIMATE', dict(ratio=.085)))) for i, (x, y, z, r) in enumerate(crowns)]
# ---------- the vacuum cleaner the player drives, in metres of the game, front towards +X ----------
model('vacuum'); L, W = 3.12, 2.6
def hull(P, c, caps=0, n=28): A('robot', c, slab(L, W, P, n, 2.25, caps=caps))
hull([(.22, .2), (.09, .26), (.06, .33)], black, 1); hull([(.05, .32), (.01, .38), (0, .46), (.004, .62), (.04, .74), (.11, .83), (.2, .885)], orange); hull([(.005, .5), (-.022, .515), (-.022, .555), (.005, .57)], steel)
hull([(.2, .88), (.21, .92), (.235, .935), (.4, .935), (.43, .9)], cream); hull([(.43, .9), (.5, .955), (.66, .995), (.9, 1.02)], orange, 2)
arc = [((L / 2 + .02) * cos(a) * 1.02, (W / 2 + .02) * sin(a) * 1.02) for a in (-1.2, -.9, -.6, -.3, 0, .3, .6, .9, 1.2)]; A('robot', steel, pipe([(x, y, .43) for x, y in arc], [.03] + [.085] * 7 + [.03], 6)); A('robot', black, pipe([(x * 1.045, y * 1.045, .43) for x, y in arc[1:-1]], .032, 4)) # chrome bumper and its rubber
A('robot', steel, lathe([(.5, .97), (.5, 1.05), (.46, 1.09), (.41, 1.08)], 14, (.42, 0, 0))); A('robot', '6a3a1c', lathe([(.42, 1.06), (.4, 1.17), (.32, 1.27), (.18, 1.33), (0, 1.345)], 14, (.42, 0, 0))); A('robot', warm, pipe([(.8, -.24, 1.13), (.86, -.1, 1.14), (.86, .1, 1.14), (.8, .24, 1.13)], .045, 6)) # smoked dome, its eye
A('robot', cream, soft(.34, .62, .07, -.28, 0, .99, .025)); [A('robot', c, soft(.17, .13, .05, -.28, i * .18, 1.05, .015)) for i, c in ((-1, green), (0, mustard), (1, burgundy))]
B = [(.95, .5, .44), (1.02, .74, .66), (1.16, .86, .8), (1.24, .87, .81), (1.36, .87, .8), (1.48, .8, .73), (1.62, .6, .56), (1.71, .3, .28), (1.735, .1, .1)] # the dust bag: swollen, creased towards its neck
bagR = [[(x * (1 + c) - .88 - (z - .95) * .18, y * 1.5 * (1 + c), z) for i, (x, y) in enumerate(ov(l, w, 18, 2.4)) for c in [(.035 if i & 1 else -.02) * max(0, (z - 1.3) * 2.2)]] for z, l, w in B]
A('robot', burgundy, rings(bagR[:4], 1)); A('robot', cream, rings([[(x * 1.012 + .01, y * 1.015, z) for x, y, z in r] for r in bagR[3:5]], 0)); A('robot', burgundy, rings(bagR[4:], 2)); A('robot', dark, lathe([(.09, 0), (.1, .03), (.09, .06), (0, .07)], 8, (-1.02, 0, 1.715)))
A('robot', steel, pipe([(-.6, -.76, .9), (-.72, -.76, 1.4), (-.86, -.7, 1.84), (-.88, 0, 1.88), (-.86, .7, 1.84), (-.72, .76, 1.4), (-.6, .76, .9)], .042, 6, 1))
H = []; Pt = [Vector(p) for p in ((.86, .56, .98), (.95, .6, 1.2), (.62, .74, 1.42), (.1, .74, 1.42), (-.3, .52, 1.36), (-.56, .3, 1.3))] # the ribbed hose, from the deck into the bag
for k in range(27): t = k / 26 * 5; i = min(4, int(t)); f = t - i; a, b, c, d = Pt[max(0, i - 1)], Pt[i], Pt[i + 1], Pt[min(5, i + 2)]; H.append(tuple(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)))
A('robot', '3a322c', pipe(H, [.082 if k & 1 else .06 for k in range(27)], 6)); A('robot', steel, lathe([(.12, .95), (.12, 1.0), (.1, 1.03)], 10, (.86, .56, 0)))
A('robot', cream, soft(.1, 1.36, .37, -1.5, 0, .41, .035, 2)); [A('robot', dark, box(.04, .5, .034, (-1.555, 0, .48 + i * .056))) for i in range(5)]
for s in (-1, 1):
    A('robot', steel, lathe([(.175, 0), (.17, .04), (.13, .05)], 14), (-1.53, s * .49, .6), ry=-pi / 2); A('robot', 'c8281c', lathe([(.135, .02), (.12, .055), (.06, .075), (0, .08)], 12), (-1.53, s * .49, .6), ry=-pi / 2)
    A('robot', dark, lathe([(.2, 0), (.2, .05), (.16, .075), (0, .08)], 12), (.1, s * 1.27, .66), rx=-s * pi / 2); A('robot', steel, lathe([(.07, .07), (.06, .1), (0, .105)], 9), (.1, s * 1.27, .66), rx=-s * pi / 2) # side knobs
    for i in range(3): A('robot', dark, box(.3, .03, .05, (0, 0, 0)), (-.62 - i * .02, s * 1.262, .5 + i * .1 + .12))
    A('robot', black, lathe([(.12, .14), (.12, .2), (0, .21)], 9, (1.0, s * .98, 0))); [A('robot', cream, pipe([(1.0 + cos(a) * .1, s * .98 + sin(a) * .1, .17), (1.0 + cos(a) * .42, s * .98 + sin(a) * .42, .1)], [.035, .015], 4)) for a in (s * .1, s * .55, s * 1.0, s * 1.45)] # rotary brushes
# ---------- the cat: a Siamese, 26 cm at the shoulder, standing straight in one piece; its bones and its colours are in cat-roomba.js, at the same joints ----------
# Points are given as in the game: x to its left, y up, z forward. Exported 100 times larger: the smooth shading shows a tenth of a millimetre
def g3(p): return (p[0], -p[2], p[1])
def gball(r, at, k=1): return ball(1, (r[0] * k, r[2] * k, r[1] * k), g3(at)) # r = half-sizes along x, y, z
def gtube(a, b, r0, r1, n=14): return tube(g3(a), g3(b), r0, r1, n)
def limb(P): return [gtube(a, b, r, q) for (a, r), (b, q) in zip(P, P[1:])] + [gball((r, r, r), a) for a, r in P] # a chain of rounded cones
def C100(zone, bm): bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); [setattr(v, 'co', v.co * 100) for v in bm.verts]; CUR.append((zone + '#ffffff', obj(bm)))
HS = 1.25; HJ = (0, .328, .212) # the head is drawn round its own joint, then enlarged
def hd(p): return tuple(HJ[i] + p[i] * HS for i in range(3))
def hball(r, at): return gball(r, hd(at), HS)
def htube(a, b, r0, r1, n=14): return gtube(hd(a), hd(b), r0 * HS, r1 * HS, n)
def sleek(bms, voxel, passes, tris): o = bake(obj(join(bms)), ('REMESH', dict(mode='VOXEL', voxel_size=voxel))); o = bake(o, ('SMOOTH', dict(factor=.5, iterations=passes)), ('TRIANGULATE', {})); o = bake(o, ('DECIMATE', dict(ratio=min(1, tris / len(o.data.polygons))))); b = bmesh.new(); b.from_mesh(o.data); return b
model('cat')
body = [gball((.05, .066, .092), (0, .205, .085)), gball((.043, .052, .1), (0, .207, -.025)), gball((.048, .058, .07), (0, .213, -.125)), gball((.038, .052, .045), (0, .212, .155)), gball((.03, .03, .05), (0, .232, -.165))]
body += limb([((0, .243, -.16), .024), ((0, .246, -.05), .027), ((0, .244, .06), .028), ((0, .254, .14), .032)]) + limb([((0, .235, .15), .047), ((0, .28, .185), .039), ((0, .322, .207), .036)])
for s in (-1, 1):
    body += [gball((.022, .045, .036), (s * .036, .205, .125))] + limb([((s * .038, .2, .132), .026), ((s * .04, .135, .1), .0205), ((s * .04, .09, .106), .0165), ((s * .04, .045, .112), .0125), ((s * .04, .024, .118), .0125)])
    body += [gball((.0165, .0125, .024), (s * .04, .0125, .133))] + [gball((.0062, .0085, .0105), (s * .04 + t * .0095, .0095, .151 - abs(t) * .003)) for t in (-1.15, -.38, .38, 1.15)]
    body += [gball((.026, .056, .044), (s * .035, .19, -.108)), gball((.021, .04, .03), (s * .04, .155, -.085))] + limb([((s * .04, .165, -.09), .03), ((s * .044, .14, -.07), .0245), ((s * .043, .1, -.106), .0165), ((s * .042, .072, -.135), .0125), ((s * .042, .04, -.122), .0118), ((s * .042, .02, -.112), .012)])
    body += [gball((.0165, .0125, .026), (s * .042, .0125, -.098))] + [gball((.0062, .0085, .0105), (s * .042 + t * .0095, .0095, -.078 - abs(t) * .003)) for t in (-1.15, -.38, .38, 1.15)]
body += limb([((0, .25, -.18), .019), ((0, .25, -.25), .0145), ((0, .25, -.38), .0125), ((0, .25, -.525), .0105)])
C100('fur', sleek(body, .0036, 5, 4600))
face = [hball((.043, .038, .046), (0, .02, .014)), hball((.034, .024, .034), (0, .034, .02)), htube((0, .024, .046), (0, .0085, .0705), .0125, .0082), hball((.0085, .0068, .0065), (0, .0085, .0705)), hball((.02, .015, .022), (0, .0, .05))]
for s in (-1, 1): face += [hball((.02, .019, .024), (s * .024, .002, .026)), hball((.0122, .0098, .0125), (s * .0088, -.0022, .0625)), hball((.0135, .0075, .013), (s * .0205, .0335, .043)), hball((.009, .006, .009), (s * .0215, .0075, .0525))] # cheeks, whisker pads, brows, lower lids
C100('head', sleek(face, .0026, 4, 2600))
C100('jaw', sleek([hball((.0125, .0062, .0165), (0, -.0135, .0525)), hball((.008, .006, .0075), (0, -.0125, .0635)), hball((.017, .0085, .022), (0, -.0105, .036))], .0022, 3, 220)); C100('mouth', ball(1, (.0105 * HS, .015 * HS, .003 * HS), g3(hd((0, -.0088, .0525))), sub=2))
C100('nose', sleek([hball((.0052, .0034, .003), (0, .0108, .0765)), hball((.0024, .0036, .003), (0, .0074, .0768))], .0011, 2, 120))
C100('line', pipe([g3(hd(p)) for p in ((0, .0062, .0775), (0, -.001, .0752))], .0011, 5)); [C100('line', pipe([g3(hd(p)) for p in ((0, -.001, .0752), (s * .005, -.0052, .0745), (s * .0115, -.0068, .069), (s * .0165, -.0045, .0615))], .0011, 5, 1)) for s in (-1, 1)]
for s in (-1, 1): # eyes set deep between brow and cheek: a dark rim, two rings of blue, a slit; over each a lid that comes down
    e = (s * .0212, .0205, .0465); R = .0132; yaw = s * .3
    def cap(r, a0, a1, n=20, m=4, sx=1): # part of a sphere round the line of sight, between two angles from it
        bm = bmesh.new(); L = []
        for j in range(m + 1): t = a0 + (a1 - a0) * j / m; L.append([bm.verts.new((sin(t) * cos(i / n * 2 * pi) * r * sx, -cos(t) * r, sin(t) * sin(i / n * 2 * pi) * r)) for i in range(n)])
        for a, b in zip(L, L[1:]): [bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n])) for i in range(n)]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7); m4 = Matrix.Translation(g3(hd(e))) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(-.12, 4, 'X') @ Matrix.Scale(HS, 4)
        for v in bm.verts: v.co = m4 @ v.co
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if a1 >= pi else None; return bm
    C100('eye', cap(R, 0, pi, 18, 9)); C100('iris', cap(R * 1.012, .0, .72)); C100('ring', cap(R * 1.018, .52, .74, 20, 1)); C100('pupil', cap(R * 1.03, 0, .5, 16, 3, .42))
    C100('glint', ball(1, (.0024 * HS, .0014 * HS, .0024 * HS), g3(hd((e[0] + sin(yaw) * R - .003, e[1] + .0042, e[2] + R * .97))), sub=1))
    bm = cap(R * 1.09, 0, pi / 2 + .25, 20, 8); m4 = Matrix.Translation(g3(hd(e))) @ Matrix.Rotation(-2.25, 4, 'X') @ Matrix.Translation(-Vector(g3(hd(e)))) # drawn open: turned up under the brow
    for v in bm.verts: v.co = m4 @ v.co
    C100('lid', bm)
    # the ear: a cupped leaf with two skins, opening forwards and outwards
    for skin, off in (('earIn', 0), ('ear', -.0022)):
        bm = bmesh.new(); n = 10; L = []
        for j in range(n + 1):
            v = j / n; w = .0235 * (1 - v) ** .62 * (1 - .12 * v); L.append([bm.verts.new((u * w, (1 - u * u) * .0125 * (1 - .75 * v) - .003 * v + (-off if abs(u) < .99 else 0), .058 * v - .008 * u * u * (1 - v))) for u in [k / 4 - 1 for k in range(9)]])
        for a, b in zip(L, L[1:]): [bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]) if skin == 'earIn' else (b[i], b[i + 1], a[i + 1], a[i])) for i in range(8)]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); m4 = Matrix.Translation(g3(hd((s * .0265, .044, .006)))) @ Matrix.Rotation(s * .42, 4, 'Z') @ Matrix.Rotation(s * .3, 4, 'Y') @ Matrix.Rotation(.12, 4, 'X') @ Matrix.Scale(HS, 4)
        for q in bm.verts: q.co = m4 @ q.co
        C100(skin, bm)
    for k in range(5): a = -.32 + k * .16; C100('whisker', pipe([g3(hd(p)) for p in ((s * .013, -.001 + a * .012, .068), (s * .035, .001 + a * .035, .066), (s * .06, -.004 + a * .075, .052))], [.0008, .0006, .0002], 3, 1))
bm = lathe([(.0425, -.0065), (.0452, -.004), (.0452, .004), (.0425, .0065)], 24); m4 = Matrix.Translation(g3((0, .287, .188))) @ Matrix.Rotation(.5, 4, 'X')
for v in bm.verts: v.co = m4 @ v.co
C100('collar', bm); C100('bell', ball(.0105, (1, 1, 1), g3((0, .262, .2335)), sub=2))
# ---------- the fireside on the landing ----------
model('fireplace'); A('stone', cream, lathe([(.7, 0), (.7, .2), (.67, .23), (.5, .23)], 26)); A('matter', burnt, lathe([(.7, .07), (.71, .08), (.71, .13), (.7, .14)], 26)) # an enamelled hood hung over a round hearth, its flue up to the roof
A('matter', black, lathe([(.52, .22), (.52, .27), (.46, .27), (.38, .15), (0, .14)], 22)); A('lit', orange, lathe([(.32, .15), (.2, .185), (0, .2)], 12))
for i in range(5): a = i * 2 * pi / 5; A('wood', dark, pipe([(cos(a) * .29, sin(a) * .29, .18), (cos(a + 2.7) * .1, sin(a + 2.7) * .1, .36)], .042, 7))
A('matter', 'c1', lathe([(.53, .9), (.57, .9), (.585, .94), (.55, 1.03), (.33, 1.36), (.17, 1.58), (.12, 1.72)], 26)); A('matter', black, lathe([(0, 1.5), (.28, 1.32), (.53, .9)], 26)); A('chrome', brass, lathe([(.12, 1.7), (.135, 1.71), (.135, 1.76), (.1, 1.77)], 16)); A('matter', black, lathe([(.095, 1.75), (.095, 2.64)], 14))
model('flame'); A('lit', orange, lathe([(0, 0), (.1, .03), (.135, .12), (.09, .26), (.035, .38), (0, .46)], 7)); A('lit', mustard, lathe([(.07, .0), (.145, .1), (.09, .2), (0, .3)], 5))
model('piano'); A('wood', dark, box(1.5, .56, .1, (0, .02, .05))); A('wood', walnut, soft(1.5, .32, 1.04, 0, .14, .1, .02, 2)); A('wood', walnut, soft(1.5, .58, .1, 0, -.01, .58, .015, 2)); [A('wood', walnut, soft(.08, .36, .5, s * .71, -.1, .09, .01)) for s in (-1, 1)]
A('matter', ivory, box(1.32, .15, .02, (0, -.2, .69))); [A('matter', black, box(.019, .09, .022, (-.642 + i * .0367, -.165, .708))) for i in range(36) if i % 7 not in (2, 6)]; A('matter', burnt, box(1.34, .012, .12, (0, -.022, .76)))
A('wood', dark, panel(.62, .26, 0, -.03, .84, .03)); [A('matter', cream, box(.2, .006, .24, (s * .11, -.066, .97)), ry=s * .03) for s in (-1, 1)]; mushroom(-.52, .14, 1.14, .36, mustard); vase(.5, .14, 1.14, .3, burgundy); [A('matter', c, soft(.3, .22, .02, .08 + i * .01, .14, 1.14 + i * .02, .003), rz=i * .07) for i, c in enumerate((olive, orange, cream))]
# ---------- the suite ----------
model('ballChair'); A('matter', ivory, lathe([(.3, 0), (.3, .016), (.2, .04), (.06, .07), (.05, .2)], 18)); R = .5; T = [i / 9 * 2.2 for i in range(10)] # a globe to curl up in, cut open in front
A('matter', ivory, lathe([(sin(t) * R, -cos(t) * R) for t in T] + [(sin(2.2) * (R - .035), -cos(2.2) * (R - .035))], 24), (0, 0, .68), rx=1.1); A('cloth', 'c1', lathe([(sin(t) * (R - .035), -cos(t) * (R - .035)) for t in T[::-1]], 24), (0, 0, .68), rx=1.1)
A('cloth', 'c1', cush(.72, .62, .2, 0, -.02, .3, 2.8, 3, .03)); A('cloth', mustard, cush(.4, .14, .34, .08, .2, .46, 3, 3), rz=.1)
def lava(x, y, z, h, c): A('chrome', brass, lathe([(.2 * h, 0), (.2 * h, .02 * h), (.12 * h, .18 * h), (.17 * h, .34 * h)], 10, (x, y, z))); A('lit', c, lathe([(.17 * h, .33 * h), (.18 * h, .42 * h), (.1 * h, .86 * h)], 10, (x, y, z))); A('chrome', brass, lathe([(.11 * h, .85 * h), (.06 * h, h), (0, h)], 10, (x, y, z))); [A('lit', orange, orb(r * h, x + a * h, y - b * h, z + q * h, 7, 1.3)) for a, b, q, r in ((.03, .1, .5, .09), (-.04, .08, .66, .065), (.02, .06, .78, .05))]
def bulbs(r, x, y, z): A('chrome', brass, ring(r, r * .2, x, y, z, .04, 26)); A('chrome', 'dff0ee', disc(r * .82, x, y - .01, z, .006, 26)); [A('lit', warm, orb(.03, x + cos(i * pi / 6) * r * .9, y - .05, z + sin(i * pi / 6) * r * .9, 6)) for i in range(12)] # a round mirror in its ring of bulbs
model('dresser'); A('wood', dark, box(1.64, .44, .08, (0, .01, .04))); A('matter', ivory, soft(1.7, .46, .68, 0, .02, .08, .05, 3))
for j in range(3): doors(2, 1.56, .2, .11 + j * .21, -.21, [orange, burnt] if j & 1 else [burnt, orange], 'bar')
bulbs(.42, 0, .2, 1.2); A('chrome', brass, box(.06, .05, .12, (0, .17, .8))); lava(-.66, .02, .76, .46, mustard); [A('glass', amber, lathe([(.03, 0), (.045, .05), (.02, .1), (.02, .14), (0, .15)], 8, (x, -.05, .76))) for x in (.5, .6)]; vase(.7, .06, .76, .2, burgundy)
model('tv'); A('matter', ivory, lathe([(.26, 0), (.26, .012), (.16, .03), (.05, .08), (.035, .26), (.06, .4), (.16, .46)], 18)); A('matter', ivory, orb(.35, 0, .02, .76, 20)); A('matter', black, soft(.5, .2, .4, 0, -.24, .56, .06, 3)) # a globe on a tulip foot, a test card on its screen
for i, c in enumerate((cream, mustard, '6fb7a8', green, orange, burgundy)): A('lit', c, box(.07, .006, .22, (-.175 + i * .07, -.345, .81)))
A('lit', cream, box(.42, .006, .07, (0, -.345, .655))); [A('chrome', white, pipe([(s * .03, .05, 1.1), (s * .2, .1, 1.45)], .007, 5)) for s in (-1, 1)]
model('arcLamp'); A('stone', ivory, soft(.3, .4, .14, 0, 0, 0, .02)); P = [(0, .1, .13), (0, .1, .9), (0, .02, 1.45), (0, -.25, 1.8), (0, -.65, 1.95), (0, -1.05, 1.85), (0, -1.2, 1.62)]; A('chrome', white, pipe(P, .018, 6, 2)) # its steel bow leans 1.2 m out over what it lights
A('matter', orange, lathe([(.24, 1.42), (.25, 1.43), (.23, 1.55), (.14, 1.65), (.03, 1.68), (0, 1.68)], 18, (0, -1.2, 0))); A('lit', warm, lathe([(0, 1.46), (.23, 1.43)], 18, (0, -1.2, 0)))
# ---------- the bathroom ----------
model('tub'); R = .95; A('mosaic', 'c1', lathe([(R, 0), (R, .46)], 32)); A('matter', ivory, lathe([(R, .46), (R, .5), (R - .025, .53), (.76, .53), (.72, .5), (.66, .25), (0, .22)], 32)); A('matter', '8fd0c4', lathe([(.7, .44), (0, .44)], 30)); rnd = random.Random(4)
A('matter', ivory, fused([ball(rnd.uniform(.09, .17), (1, 1, .7), (cos(a) * r, sin(a) * r, .45)) for a, r in [(i * .33 + 1, rnd.uniform(.42, .56)) for i in range(11)]], .03, 700)); A('chrome', brass, pipe([(.5, .68, .52), (.5, .68, .74), (.42, .58, .8), (.34, .47, .72)], .024, 7, 2)); [A('chrome', brass, orb(.04, x, y, .57, 8)) for x, y in ((.35, .78), (.64, .58))]
for i, c in enumerate((orange, cream, burnt)): A('cloth', c, cush(.34, .24, .07, -.62, .56, .53 + i * .062, 6, 2), rz=0)
model('shower'); A('mosaic', 'c1', box(1, 1, .26, (0, 0, .13))); A('matter', ivory, slab(.86, .86, [(0, .26), (.03, .264)], 20, 6, caps=2)); [A('chrome', white, box(.035, .035, 1.94, (x, y, 1.23))) for x, y in ((-.48, -.48), (.48, -.48), (-.48, .48))]
for z in (.275, 2.18): A('chrome', white, box(.96, .03, .03, (0, -.48, z))); A('chrome', white, box(.03, .96, .03, (-.48, 0, z)))
A('glass', 'bfe3dc', box(.92, .012, 1.9, (0, -.48, 1.23))); A('glass', 'bfe3dc', box(.012, .92, 1.9, (-.48, 0, 1.23))); A('chrome', white, pipe([(.2, .46, .9), (.2, .46, 2), (.2, .36, 2.08), (.2, .15, 2.08)], .018, 6, 2)); A('chrome', white, lathe([(.14, 2.02), (.14, 2.035), (.03, 2.08)], 14, (.2, .15, 0))); A('chrome', brass, disc(.05, .2, .45, 1.1, .04, 10))
model('basins'); A('wood', dark, box(1.64, .5, .08, (0, .04, .04))); A('matter', ivory, soft(1.7, .56, .56, 0, .02, .08, .03, 2)); doors(4, 1.6, .46, .13, -.26, [orange, mustard], 'disc'); A('stone', cream, soft(1.7, .6, .06, 0, 0, .64, .015, 2))
for s in (-1, 1): A('matter', avocado, slab(.56, .4, [(.05, .69), (.005, .72), (0, .78), (.02, .79), (.05, .78), (.12, .72), (.18, .71)], 22, 2.4, s * .42, -.02)); A('chrome', white, pipe([(s * .42, .24, .69), (s * .42, .24, .92), (s * .42, .1, .94), (s * .42, .07, .87)], .016, 6, 2)); bulbs(.34, s * .42, .3, 1.42)
vase(0, .1, .7, .26, burnt); [A('glass', c, lathe([(.035, 0), (.035, .09), (.014, .11), (.014, .14), (0, .15)], 8, (x, -.12, .7))) for x, c in ((-.05, amber), (.05, '8fd0c4'))]
model('hamper'); A('cloth', mustard, lathe([(.25, 0), (.25, .05), (.27, .3), (.25, .52)], 18)); [A('wood', walnut, lathe([(.255 + .012 * (z == .28), z), (.268 + .012 * (z == .28), z + .012), (.255 + .012 * (z == .28), z + .024)], 18)) for z in (.03, .28, .5)]; A('cloth', orange, cush(.44, .44, .16, 0, 0, .46, 2.4, 3))
model('rug'); [A('carpet', c, lathe([(r, 0), (r * .985, .004 + i * .001), (0, .004 + i * .001)], 32)) for i, (c, r) in enumerate(((burnt, 1), (cream, .8), (mustard, .58), ('c1', .34)))]
# ---------- upstairs, on the walls and from the ceiling ----------
model('headboard') # a rising sun of padded velvet on the wall behind the round bed
for k in range(9): A('cloth', (orange, mustard, burnt)[k % 3], cush(.36, .12, .78, 0, -.065, .44, 4, 3), (0, 0, Z), ry=(k - 4) * pi / 9)
A('cloth', cream, mod(prism([(cos(i / 12 * pi) * .43, sin(i / 12 * pi) * .43) for i in range(13)], -.15, -.01), ('BEVEL', dict(width=.03, segments=2, limit_method='ANGLE', angle_limit=.6))), (0, 0, Z))
model('beads') # strings of wooden beads over a doorway 1.7 m wide, longer at the sides: one drives under them
for i in range(18):
    x = -.84 + i * 1.68 / 17; l = 1.15 + .55 * abs(x / .84) ** 1.6; n = int(l / .11); A('wood', dark, pipe([(x, 0, Z), (x, 0, Z - l)], .004, 3))
    for j in range(n): r = .03 if (i + j) % 3 else .042; A('matter', (orange, mustard, burgundy, cream, burnt)[(j + abs(i * 2 - 17) // 2) % 5], lathe([(0, -r), (r, -r * .4), (r, r * .4), (0, r)], 6), (x, 0, Z - (j + 1) * .11))
A('wood', walnut, soft(1.74, .05, .07, 0, 0, Z - .03, .01))
model('macrame'); rnd = random.Random(11); [A('cloth', cream, pipe([(0, 0, Z), (cos(a) * .02, sin(a) * .02, Z - .5), (cos(a) * .19, sin(a) * .19, Z - .84), (cos(a) * .1, sin(a) * .1, Z - 1.07), (0, 0, Z - 1.12)], .011, 4, 1)) for a in (.4, 1.97, 3.54, 5.11)] # a pot in a net of knotted cord, its plant hanging over
A('cloth', cream, lathe([(.045, -1.32), (.03, -1.14), (0, -1.1)], 7, (0, 0, Z))); A('matter', burnt, lathe([(.09, -1.08), (.16, -.98), (.185, -.82), (.17, -.8), (0, -.82)], 16, (0, 0, Z)))
for i in range(16): a = i * 2.4; A('leaf', leafB if i % 3 == 0 else leafA, blade(rnd.uniform(.3, .55), .045, rnd.uniform(1.1, 2), 5), (cos(a) * .08, sin(a) * .08, Z - .82), rz=a - pi / 2)
model('towels'); [A('chrome', white, pipe([(s * .28, -.06, Z - .55), (s * .28, -.06, Z + .55)], .014, 6)) for s in (-1, 1)]; [A('chrome', white, pipe([(-.28, -.06, Z + z), (.28, -.06, Z + z)], .011, 6)) for z in (-.45, -.15, .15, .45)] # a warm rail on the wall
for z, c, l, x, w in ((.45, orange, .5, -.02, .46), (-.15, cream, .42, .03, .4)): A('cloth', c, cush(w, .07, l, x, -.075, Z + z - l + .03, 8, 2)); A('cloth', burnt, box(w + .004, .075, .05, (x, -.075, Z + z - l + .12)))
# ---------- the hall at the foot of the stairs ----------
def arch(r, y, z=1): return [(-r, y, .42), (-r, y, z)] + [(-cos(i * pi / 12) * r, y, z + sin(i * pi / 12) * r) for i in range(1, 12)] + [(r, y, z), (r, y, .42)]
model('jukebox'); A('wood', dark, box(1, .6, .1, (0, 0, .05))); A('wood', walnut, prism([(-.5, .1), (.5, .1), (.5, 1)] + [(cos(i * pi / 14) * .5, 1 + sin(i * pi / 14) * .5) for i in range(1, 14)] + [(-.5, 1)], -.2, .3)) # an arched cabinet edged with tubes of light
for r, c in ((.455, mustard), (.385, orange), (.315, burgundy)): A('lit', c, pipe(arch(r, -.215), .03, 7))
A('matter', black, prism([(-.27, .8), (.27, .8), (.27, 1)] + [(cos(i * pi / 10) * .27, 1 + sin(i * pi / 10) * .27) for i in range(1, 10)] + [(-.27, 1)], -.215, -.2)); [A('matter', c, disc(.085, x, -.225, z, .012, 14)) for x, z, c in ((-.13, 1.08, orange), (.06, 1.12, mustard), (-.03, .96, green), (.15, .97, cream))]
A('chrome', white, soft(.72, .2, .05, 0, -.24, .7, .012)); [A('lit', cream if i % 2 else mustard, box(.085, .012, .07, (-.3 + i * .1, -.235, .795))) for i in range(7)]; [A('matter', burnt, box(.05, .05, .02, (-.27 + i * .09, -.29, .758))) for i in range(7)]
A('grille', orange, box(.56, .02, .44, (0, -.21, .42))); [A('chrome', white, pipe([(x, -.225, .18), (x * .4, -.235, .42), (x, -.225, .66)], .014, 6, 2)) for x in (-.24, -.12, .12, .24)]; [A('chrome', white, soft(.12, .12, .5, s * .43, -.19, .1, .03)) for s in (-1, 1)]
model('catTree'); A('carpet', burgundy, soft(1.1, .85, .08, 0, 0, 0, .015)) # posts bound in sisal, carpeted landings, a house with a round door: as high as a man
def post(x, y, z0, z1): A('cloth', cream, lathe([(.055, z0), (.055, z1)], 10, (x, y, 0))); [A('cloth', amber, lathe([(.055, z), (.062, z + .012), (.055, z + .024)], 10, (x, y, 0))) for z in [z0 + .05 + k * .085 for k in range(int((z1 - z0 - .06) / .085))]]
post(-.38, .22, .08, 1.18); post(.36, .2, .08, 1.72); post(.34, -.22, .08, .58); post(-.3, -.24, .08, .4)
A('carpet', cream, soft(.56, .5, .05, .28, -.06, .58, .012)); A('carpet', mustard, soft(.5, .46, .05, -.3, -.12, .4, .012)); A('carpet', cream, soft(.56, .46, .05, -.3, .12, 1.18, .012))
A('carpet', green, soft(.5, .46, .4, -.3, .1, .78, .03)); A('matter', black, disc(.145, -.3, -.13, .98, .008, 18)); A('carpet', mustard, ring(.175, .035, -.3, -.13, .98, .02, 18)); A('cloth', cream, lathe([(.055, .45), (.055, .78)], 10, (-.38, .22, 0)))
A('carpet', mustard, lathe([(.1, 1.7), (.26, 1.74), (.3, 1.84), (.27, 1.86), (.2, 1.79), (0, 1.77)], 18, (.34, .1, 0))); A('cloth', dark, pipe([(.5, -.28, .58), (.5, -.28, .3)], .006, 4)); A('matter', orange, orb(.05, .5, -.28, .26, 8)); A('cloth', burgundy, cush(.36, .3, .09, .28, -.06, .625, 2.6, 2))
model('catBasket'); A('cloth', amber, lathe([(.3, 0), (.34, .05), (.36, .16), (.33, .2), (.29, .17), (.26, .07), (0, .06)], 20)); A('cloth', burgundy, cush(.52, .52, .12, 0, 0, .06, 2.4, 3)); A('cloth', orange, orb(.06, .14, -.16, .22, 9))
export(SETS, 'roomba')
