# The places of "extravaganza" (The Last Extravaganza 1929): the revolving floors, the landmarks of the six zones, the modules of its rows of buildings, its edges and lamps.
# Frame of the game, as in london.py whose kit it uses: metres, x along the length of the volume, y up, the front towards +z, origin at the foot in the middle. Bridge tower, deck and railway: x along their line.
# Facade zones (f...) take a drawing of 4 x 4 bays of 4 m (textures-extravaganza-places.js): walls end on multiples of 4 m, piers stand on them. "pier" and "flood" are lit from their foot: shapes-extravaganza-places.js puts the gradient in.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/extravaganza-places.py -- src/maps/extravaganza/shapes-extravaganza-places-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import london; from london import *
from math import ceil, floor
PARTS = {}; FAR = {}; AIR = set() # FAR: { part: detail its light version may lose, metres }
def part(far=0, air=0):
    def reg(f): PARTS[f.__name__] = f; far and FAR.update({f.__name__: far}); air and AIR.add(f.__name__); return f
    return reg

# ---------- pieces shared by the buildings ----------
def text(K, zone, s, h, x, y, z, deep=0): # letters h m high, centred on x, their foot at y, facing +z
    if london.LOW: return K.box(zone, x - len(s) * h * .3, x + len(s) * h * .3, y + h * .2, y + h * .8, z, z + .05, drop='lrbk')
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = h * 1.37; c.align_x = 'CENTER'; c.resolution_u = 1; c.extrude = deep; o = bpy.data.objects.new('t', c); C.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces)
    if not deep: bm.normal_update(); bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.z < 0])
    for v in bm.verts: v.co += Vector((x, y, z + deep))
    K(zone, bm)
def lines(a, b, step, gap=1.2): return [k * step for k in range(ceil((a + gap) / step), floor((b - gap) / step) + 1)]
def mass(K, f, w, d, y0, y1, x=0, z=0, ribs='pier', rb=4, rw=.9, rd=.45, cap='stone', ph=.9, faces='fkrl', roof='roofFlat', base=0): # a block of building: drawn walls, piers on the bay lines and at the corners, a parapet round a flat roof
    a, b, c, e = x - w / 2, x + w / 2, z - d / 2, z + d / 2; K.box(f, a, b, y0, y1, c, e, drop='bt'); K.sheet(roof, [(a, y1, e), (b, y1, e), (b, y1, c), (a, y1, c)]); t = y1 - .4 if cap else y1
    if cap: K.box(cap, a - .3, b + .3, y1 - .5, y1 + ph, e - .4, e + .3); K.box(cap, a - .3, b + .3, y1 - .5, y1 + ph, c - .3, c + .4); [K.box(cap, *((b - .4, b + .3) if s > 0 else (a - .3, a + .4)), y1 - .5, y1 + ph, c + .4, e - .4, drop='kf') for s in PM]
    if base: [K.box('stoneDark', a - .5, b + .5, y0, y0 + base, *q, drop='bk' if q[1] > z else 'bf') for q in ((e - .1, e + .5), (c - .5, c + .1))]; [K.box('stoneDark', *q, y0, y0 + base, c - .5, e + .5, drop='b') for q in ((b - .1, b + .5), (a - .5, a + .1))]
    if ribs:
        for p in lines(a, b, rb): 'f' in faces and K.box(ribs, p - rw / 2, p + rw / 2, y0, t, e, e + rd, drop='kbt'); 'k' in faces and K.box(ribs, p - rw / 2, p + rw / 2, y0, t, c - rd, c, drop='fbt')
        for p in lines(c, e, rb): 'r' in faces and K.box(ribs, b, b + rd, y0, t, p - rw / 2, p + rw / 2, drop='lbt'); 'l' in faces and K.box(ribs, a - rd, a, y0, t, p - rw / 2, p + rw / 2, drop='rbt')
        for s in PM: [K.box(ribs, *((b - .7, b + rd) if s > 0 else (a - rd, a + .7)), y0, t, *((e - .7, e + rd) if q > 0 else (c - rd, c + .7)), drop='bt') for q in PM]
def fins(K, w, d, y, h, x=0, z=0, step=4, zone='flood', low=.45, cap='gold', faces='fkrl', t=.55): # a crown of blades standing on the parapet, tallest in the middle of each face
    for f in faces:
        L, D = (w, d) if f in 'fk' else (d, w); n = max(1, round(L / step))
        for i in range(n + 1):
            p = -L / 2 + i * L / n; q = h * (1 - (1 - low) * round(abs(p) / (L / 2) * 3) / 3); u, v, o = p, D / 2, t
            A = dict(f=(x + u - t, x + u + t, z + v - .1, z + v + .5), k=(x + u - t, x + u + t, z - v - .5, z - v + .1), r=(x + v - .1, x + v + .5, z + u - t, z + u + t), l=(x - v - .5, x - v + .1, z + u - t, z + u + t))[f]
            K.box(zone, A[0], A[1], y, y + q, A[2], A[3], drop='bt'); cap and K.box(cap, A[0] - .1, A[1] + .1, y + q, y + q + .45, A[2] - .1, A[3] + .1, drop='b')
def fan(K, r, x, y, z, n=9, r0=.22, deep=.35, a0=pi, a1=0, zones=('gold', 'flood'), step=.24): # a sunburst: rays in two matters, stepped lengths, the longest in the middle
    for i in range(n):
        a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; m = abs(i - (n - 1) / 2) / ((n - 1) / 2); R = r * (1 - step * round(m * 2.4) / 2.4 - (.08 if i % 2 else 0)); dz = deep * (1 if i % 2 == 0 else .6)
        K.prism(zones[i % 2], 'z', [(x + cos(q) * l, y + sin(q) * l) for q, l in ((a, r * r0), (a, R), (b, R), (b, r * r0))], z, z + dz, caps=2)
    K.prism(zones[0], 'z', [(x + cos(a0 + (a1 - a0) * i / 8) * r * r0, y + sin(a0 + (a1 - a0) * i / 8) * r * r0) for i in range(9)], z, z + deep * 1.4, caps=2)
def arched(K, x, y, z, w, h, glass='glass', trim='stone', bars='gold', n=8, out=.35, key=1): # a round-headed bay, lit behind its bars; h to the top of the arch
    r = w / 2; S = y + h - r; P = arc(r, x, S, n); O = [(x - r, y)] + P + [(x + r, y)]; K.sheet(glass, [(u, v, z + .06) for u, v in O[::-1]]); K.prism(trim, 'z', P + arc(r + w * .11, x, S, n)[::-1], z, z + out, caps=2)
    for s in PM: K.box(trim, x + s * (r + w * .055) - w * .055, x + s * (r + w * .055) + w * .055, y, S, z, z + out, drop='kbt')
    if bars: [K.box(bars, x + k * r * .5 - .09, x + k * r * .5 + .09, y, S + (r * .84 if k else r), z + .06, z + .2, drop='kbt') for k in (-1, 0, 1)]; [K.box(bars, x - r, x + r, v - .1, v + .1, z + .06, z + .2, drop='klr') for v in ((S, y + (S - y) / 2) if S - y > 4 else (S,))]
    if key: K.prism(trim, 'z', [(x - w * .06, y + h - .1), (x + w * .06, y + h - .1), (x + w * .1, y + h + w * .17), (x - w * .1, y + h + w * .17)], z, z + out + .2, caps=2)
def doors(K, w, h, x, y, z, frame_='bronze', n=3): # lit doors between metal posts, a transom over them
    K.sheet('glow', [(x - w / 2, y, z + .05), (x + w / 2, y, z + .05), (x + w / 2, y + h, z + .05), (x - w / 2, y + h, z + .05)])
    for i in range(n + 1): p = x - w / 2 + i * w / n; K.box(frame_, p - .16, p + .16, y, y + h, z, z + .25, drop='kb')
    for q in (y + .5, y + h * .72, y + h): K.box(frame_, x - w / 2, x + w / 2, q - .16, q + .16, z, z + .22, drop='klr')
def canopy(K, w, d, y, x, z, t=.7, zone='gold', stays=1): # a flat canopy with its band of bulbs, lit underneath, held by rods
    K.box(zone, x - w / 2, x + w / 2, y, y + .16, z, z + d, drop='k'); K.box('bulbs', x - w / 2, x + w / 2, y + .16, y + t, z, z + d, drop='ktb'); K.box(zone, x - w / 2 - .1, x + w / 2 + .1, y + t, y + t + .16, z, z + d + .1, drop='k'); K.sheet('glow', [(x - w / 2 + .4, y - .02, z + .3), (x + w / 2 - .4, y - .02, z + .3), (x + w / 2 - .4, y - .02, z + d - .4), (x - w / 2 + .4, y - .02, z + d - .4)][::-1])
    if stays: [K.beam('gold', (x + s * w * .4, y + t, z + d * .8), (x + s * w * .4, y + t + d * .55, z), .1) for s in PM]
def steps(K, w, x, y, z, n, h=.3, t=.4, zone='stone', fan_=0): # n steps going down from height y towards +z
    for i in range(n): K.box(zone, x - w / 2 - i * fan_, x + w / 2 + i * fan_, y - (i + 1) * h - (.4 if i == n - 1 else 0), y - i * h, z, z + (i + 1) * t, drop='kb')
def rail(K, a, b, y, h=1, zone='balus', top='stone', post=0, w=.3): # a pierced rail between two points (x, z)
    (x0, z0), (x1, z1) = a, b; K.sheet(zone, [(x0, y, z0), (x1, y, z1), (x1, y + h, z1), (x0, y + h, z0)], 0 if zone in ('balus', 'rail') else 1); K.beam(top, (x0, y + h, z0), (x1, y + h, z1), w, .18, 3); zone == 'balus' and K.beam(top, (x0, y + .08, z0), (x1, y + .08, z1), w, .16)
    if post: n = max(1, round(hypot(x1 - x0, z1 - z0) / post)); [K.box(top, x - w * .8, x + w * .8, y, y + h + .22, q - w * .8, q + w * .8, drop='b') for x, q in ((x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) for i in range(n + 1))]
def fence(K, x0, x1, z0, z1, y, h=1, zone='balus', top='stone', post=8, sides='fklr', w=.3):
    for s, a, b in (('f', (x0, z1), (x1, z1)), ('k', (x0, z0), (x1, z0)), ('l', (x0, z0), (x0, z1)), ('r', (x1, z0), (x1, z1))): s in sides and rail(K, a, b, y, h, zone, top, post, w)
def cols(K, pts, y, h, r, zone='stone', n=8): # columns with a base and a flared capital
    for x, z in pts: K.turn(zone, [(r * 1.5, 0), (r * 1.5, h * .05), (r, h * .08), (r * .86, h * .88), (r * 1.5, h * .96), (r * 1.5, h)], n, x, y, z)
def hip(K, zone, x0, x1, z0, z1, y, h, inx, inz, over=.5, lip=.25): # roof with four slopes up to a ridge or a small flat
    R = lambda q, a, b: [(x0 - a, q, z1 + b), (x1 + a, q, z1 + b), (x1 + a, q, z0 - b), (x0 - a, q, z0 - b)]; K(zone, solid([R(y - lip, over, over), R(y, over, over), R(y + h, -inx, -inz)]))
def gable(K, zone, x0, x1, z0, z1, y, h, over=.5, end=None): # ridge along x; end: the zone of its end walls
    m = (z0 + z1) / 2; k = h / ((z1 - z0) / 2); t = .25
    for s in PM: e = (z1 - m + over) * s; K.prism(zone, 'x', [(m + e, y - over * k - t), (m + e, y - over * k), (m, y + h), (m, y + h - t)], x0 - over, x1 + over)
    if end: [K.sheet(end, [(x, y, z1), (x, y, z0), (x, y + h - .05, m)][::-1 if x == x0 else 1]) for x in (x0, x1)]
def dome(K, zone, r, x, y, z, h=0, n=12, ribs=None, lantern=1, m=5): # h: its height, r when absent
    h = h or r; K.turn(zone, [(r * 1.04, 0), (r * 1.04, .3)] + [(r * cos(i / m * pi / 2), .3 + h * sin(i / m * pi / 2)) for i in range(m)] + [(0, h + .3)], n, x, y, z)
    if ribs: [K(ribs, hose([(x + cos(a) * (r + .06) * cos(i / 4 * 1.45), y + .3 + sin(i / 4 * 1.45) * (h + .06), z + sin(a) * (r + .06) * cos(i / 4 * 1.45)) for i in range(5)], r * .035, 4)) for a in (k / 8 * TAU for k in range(8))]
    if lantern: q = max(.35, r * .12); K.turn('flood', [(q, 0), (q, q * 1.3)], 8, x, y + h + .1, z); K.turn('gold', [(q * 1.35, 0), (q * 1.35, .2), (q * .9, q * .6), (.08, q), (.05, q * 1.9), (0, q * 2)], 8, x, y + h + .1 + q * 1.3, z)
def urn(K, x, y, z, s=1, zone='stone', flowers=1):
    K.turn(zone, [(.34 * s, 0), (.34 * s, .12 * s), (.14 * s, .3 * s), (.42 * s, .62 * s), (.5 * s, .95 * s), (.44 * s, .98 * s)], 8, x, y, z); flowers and K('flowers', blob(.55 * s, (1, .7, 1), (x, y + 1.15 * s, z), .25, 3, x + z, 1))
def lantern(K, x, y, z, s=1): K.turn('flood', [(.2 * s, 0), (.26 * s, .7 * s)], 6, x, y + .12 * s, z); K.turn('gold', [(.3 * s, 0), (.3 * s, .12 * s)], 6, x, y, z); K.turn('gold', [(.36 * s, .8 * s), (.36 * s, .9 * s), (.08 * s, 1.1 * s), (0, 1.35 * s)], 6, x, y, z)
def globe(K, x, y, z, r=.3): K('lamp', blob(r, (1, 1, 1), (x, y + r, z), sub=1)); K.turn('gold', [(r * .7, -.12), (r * .7, .06), (r * .3, .1)], 6, x, y, z)
def dormer(K, x, y, z, w=1.8, h=2.2, d=2.4, roof='slate', wall='stone', lit=1): K.box(wall, x - w / 2, x + w / 2, y, y + h, z - d, z, drop='kb'); K.box('glow' if lit else 'pane', x - w * .28, x + w * .28, y + h * .2, y + h * .85, z, z + .04, drop='klrbt'); K.prism(roof, 'z', [(x - w * .65, y + h), (x + w * .65, y + h), (x, y + h + w * .5)], z - d - .4, z + .25)
def chimney(K, x, y, z, h=4, w=1.4, d=.9, zone='stone'): K.box(zone, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, drop='b'); K.box(zone, x - w / 2 - .15, x + w / 2 + .15, y + h - .7, y + h - .35, z - d / 2 - .15, z + d / 2 + .15); [K.turn('clay', [(.18, 0), (.15, .6), (0, .6)], 5, x + s * w * .25, y + h, z) for s in PM]
def flag(K, x, y, z, h, zone='burgundy', w=2.4): K.rod('gold', (x, y, z), (x, y + h, z), .09, .05, 5); K.turn('gold', [(.16, 0), (0, .3)], 5, x, y + h, z); K.sheet(zone, [(x, y + h - 1.6, z), (x + w * .5, y + h - 1.8, z + .25), (x + w * .5, y + h - .3, z + .25), (x, y + h - .1, z)], 1); K.sheet(zone, [(x + w * .5, y + h - 1.8, z + .25), (x + w, y + h - 1.55, z), (x + w, y + h - .2, z), (x + w * .5, y + h - .3, z + .25)], 1)
def banner(K, x, y, z, w, h, zone='burgundy'): K.prism(zone, 'z', [(x - w / 2, y), (x - w / 2, y - h), (x, y - h - w * .5), (x + w / 2, y - h), (x + w / 2, y)], z, z + .08, caps=2); K.box('gold', x - w / 2 - .2, x + w / 2 + .2, y, y + .16, z - .1, z + .2); K.prism('gold', 'z', [(x - w * .3, y - h * .55), (x, y - h * .85), (x + w * .3, y - h * .55), (x, y - h * .7)], z + .08, z + .12, caps=2)
def cone(K, x, y, z, h, r, zone='hedge'): K.turn(zone, [(r * .8, 0), (r, h * .12), (r * .55, h * .6), (0, h)], 7, x, y, z, x)
def bushes(K, pts, r, zone='flowers', y=0): [K(zone, blob(r, (1.2, .75, 1.1), (x, y + r * .45, z), .25, 2.2, x * 3 + z, 1)) for x, z in pts]
def parasol(K, x, y, z, r=1.5, zone='awning'): K.rod('gold', (x, y, z), (x, y + 2.3, z), .05, n=4); K.turn(zone, [(r, 2.0), (r * .5, 2.4), (0, 2.65)], 8, x, y, z); K.turn('white', [(.5, .7), (.5, .76), (0, .78)], 8, x, y, z); [K.box('woodDark', x + cos(a) * .95 - .22, x + cos(a) * .95 + .22, y, y + .46, z + sin(a) * .95 - .22, z + sin(a) * .95 + .22, drop='b') for a in (.5, 2.6, 4.7)]
def pylon(K, x, y, z, h, w=1.4, zone='stone'): K.box(zone, x - w / 2, x + w / 2, y, y + h * .55, z - w / 2, z + w / 2, drop='b'); K.box('flood', x - w * .34, x + w * .34, y + h * .55, y + h * .92, z - w * .34, z + w * .34, drop='bt'); [K.box('gold', x + s * w * .36 - .06, x + s * w * .36 + .06, y + h * .55, y + h * .94, z + q * w * .36 - .06, z + q * w * .36 + .06, drop='b') for s in PM for q in PM]; K.turn('gold', [(w * .62, 0), (w * .62, h * .03), (w * .3, h * .07), (0, h * .08)], 4, x, y + h * .92, z, pi / 4)
def figure(K, x, y, z, h, zone='gold', arm=1, sweep=1, wings=0): # a draped standing figure, h m high, facing +z; arm: one arm raised
    s = h / 2; L = [turned([(0, 0), (.34, 0), (.3, .5), (.21, 1.0), (.17, 1.1), (0, 1.1)], 8, sz=.85), blob(.2, (1, 1.25, .8), (0, 1.28, 0)), blob(.12, (1, .55, .8), (.17, 1.46, 0)), blob(.12, (1, .55, .8), (-.17, 1.46, 0)), blob(.11, (.92, 1.2, 1), (0, 1.72, .02)), rod((0, 1.45, 0), (0, 1.66, 0), .05)]
    if arm: L += [rod((.2, 1.46, 0), (.34, 1.74, .04), .055, .05), rod((.34, 1.74, .04), (.28, 2.0, .06), .05, .04)]
    else: L += [rod((.2, 1.46, 0), (.33, 1.2, .05), .055, .05), rod((.33, 1.2, .05), (.16, 1.08, .16), .05, .04)]
    L += [rod((-.2, 1.46, 0), (-.36, 1.22, .02), .055, .05), rod((-.36, 1.22, .02), (-.3, .98, .1), .05, .04)]
    if sweep: L += [solid([[(-.2, 1.1, -.1), (-.1, 1.15, -.16), (.1, 1.1, -.16), (0, 1.0, -.1)], [(-.5, .1, -.35), (-.2, .15, -.42), (.1, .1, -.4), (-.2, 0, -.3)]])]
    for b in L:
        for v in b.verts: v.co = Vector((x + v.co.x * s, y + v.co.y * s, z + v.co.z * s))
    K.skin(zone, L, .05 * s, 420)
    if wings: [K.prism(zone, 'z', [(x + q * s * u, y + s * v) for u, v in ((.1, 1.45), (.45, 1.75), (1.0, 2.05), (.95, 1.5), (.75, .95), (.5, .6), (.3, .75), (.14, 1.1))], z - .22 * s, z - .12 * s) for q in PM]
def eagle(K, x, y, z, h, side=1): # an art deco eagle on a wall, h m high, head turned to `side`
    s = h; K('gold', solid([[(x + a * s, y + b * s, z + c * s) for a, b, c in R] for R in ([(-.1, 0, .02), (.1, 0, .02), (.1, 0, .2), (-.1, 0, .2)], [(-.17, .35, .02), (.17, .35, .02), (.17, .35, .3), (-.17, .35, .3)], [(-.14, .62, .04), (.14, .62, .04), (.14, .62, .26), (-.14, .62, .26)], [(-.07, .74, .08), (.07, .74, .08), (.07, .74, .24), (-.07, .74, .24)])]))
    K('gold', blob(.1 * s, (1, 1, 1.1), (x, y + .82 * s, z + .18 * s), sub=1)); K.prism('gold', 'z', [(x + side * .06 * s, y + .88 * s), (x + side * .22 * s, y + .8 * s), (x + side * .18 * s, y + .74 * s), (x + side * .06 * s, y + .78 * s)], z + .14 * s, z + .22 * s)
    for q in PM: [K.prism('gold', 'z', [(x + q * (.12 + .07 * i) * s, y + (.66 + .07 * i) * s), (x + q * (.2 + .075 * i) * s, y + (.72 + .08 * i) * s), (x + q * (.2 + .05 * i) * s, y + (.1 + .1 * i) * s), (x + q * (.13 + .05 * i) * s, y + (.06 + .1 * i) * s)], z, z + (.14 - .02 * i) * s, caps=2) for i in range(5)]
def ring_(K, zone, r0, r1, y, n=48, a0=0, a1=TAU, up=1): # a flat ring
    for i in range(n): a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; P = [(cos(q) * r, y, sin(q) * r) for q, r in ((a, r0), (b, r0), (b, r1), (a, r1)) if r > 0 or q == a]; K.sheet(zone, P if up else P[::-1])
def curb(K, zone, r0, r1, y0, y1, n=32, x=0, z=0): K.turn(zone, [(r1, y0), (r1, y1), (r0, y1), (r0, y0)], n, x, 0, z)
def water(K, zone, r, y, n=24, x=0, z=0): K.sheet(zone, [(x + cos(-i / n * TAU) * r, y, z + sin(-i / n * TAU) * r) for i in range(n)])
def pool(K, x0, x1, z0, z1, y, rim=.6, h=.5): K.sheet('water', [(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)]); [K.box('stone', x0 - rim, x1 + rim, y - .4, y + h, *q, drop='b') for q in ((z1, z1 + rim), (z0 - rim, z0))]; [K.box('stone', *q, y - .4, y + h, z0, z1, drop='bkf') for q in ((x1, x1 + rim), (x0 - rim, x0))]
def slab(K, zone, w, d, y, x=0, z=0, foot=3, side='stone'): a, b, c, e = x - w / 2, x + w / 2, z - d / 2, z + d / 2; K.sheet(zone, [(a, y, e), (b, y, e), (b, y, c), (a, y, c)]); K.box(side, a, b, -foot, y, c, e, drop='bt')

# ---------- the revolving floors: [inner radius, outer radius, sense seen from above (+ clockwise), against the bend] ----------
FLOORS = [(32, 60, 1, 0), (32, 60, 1, 0), (24, 46, 1, 1), (26, 48, 1, 1), (34, 62, 1, 0), (27, 53, -1, 0), (27, 53, 1, 0), (27, 53, -1, 0), (0, 32, 1, 0), (34, 62, -1, 0)]
def plate(K, r0, r1, sense, red): # what turns, flat at y = 0: twelve broad rays bent like a pinwheel, brass joints let into the wood, never laid over it
    A, B = ('floorRed', 'floorBlack') if red else ('floorPale', 'floorGold'); hub = r0 or 4.6; m = 5; lean = -.5 * sense; R = [hub + (r1 - hub) * i / m for i in range(m + 1)]; ang = lambda r: lean * ((r - hub) / (r1 - hub)) ** 1.3; J = .14
    for s in range(24):
        for i in range(m):
            p, q = R[i], R[i + 1]; E = []
            for r, k in ((p, s), (q, s), (q, s + 1), (p, s + 1)): E.append((r, k / 24 * TAU + ang(r)))
            jp, jq = J / p, J / q; (r, a), (_, b), (_, c), (_, d) = E; P = lambda r, a: (cos(a) * r, 0, sin(a) * r); U = lambda a, b, t: a + (b - a) * t / 3
            for t in range(3): K.sheet((A, B)[s % 2], [P(p, U(a + jp, d - jp, t)), P(p, U(a + jp, d - jp, t + 1)), P(q, U(b + jq, c - jq, t + 1)), P(q, U(b + jq, c - jq, t))]) # three chords to a ray: the edge stays within the slot while it turns
            K.sheet('brassFlat', [P(p, a - jp), P(p, a + jp), P(q, b + jq), P(q, b - jq)])
    if not r0: water(K, 'brassFlat', hub, 0, 24)
def rimOf(K, r0, r1): # what does not turn: the flat brass rim 0.3 m wide, the slot and its brush on the side of the floor, 4 cm lower and reaching under its edge
    ring_(K, 'slot', r1 - .2, r1 + .1, -.04, 72); ring_(K, 'brassFlat', r1 + .1, r1 + .4, 0, 72)
    if r0: ring_(K, 'slot', r0 - .1, r0 + .2, -.04, 72); ring_(K, 'brassFlat', r0 - .4, r0 - .1, 0, 72)
for i, (a, b, s, r) in enumerate(FLOORS):
    if i != 1: PARTS['floor%d' % (i + 1)] = (lambda a, b, s, r: lambda K: plate(K, a, b, s, r))(a, b, s, r)
    if i not in (1, 6, 7, 9): PARTS['rim%d' % (i + 1)] = (lambda a, b: lambda K: rimOf(K, a, b))(a, b)
@part()
def floorKerb(K): # 4 m of kerb beside the floor along x, its four bulbs in brass cups; the road at -z
    K.prism('stone', 'x', [(0, -.5), (0, .22), (.08, .3), (.6, .3), (.6, -.5)], -2, 2, caps=0); [K.turn('gold', [(.2, 0), (.2, .07), (.13, .1)], 8, x, .3, .3) for x in (-1.5, -.5, .5, 1.5)]
@part()
def floorBulbs(K): [K('lamp', blob(.13, (1, 1.1, 1), (x, .46, .3), sub=1)) for x in (-1.5, -.5, .5, 1.5)]
@part()
def floorBeam(K): # 4 m of the fixed beam that spans the moving floor along x, its brush 2 cm clear of it, the balustrade on top; the road at -z
    K.box('slot', -2, 2, .02, .12, -.22, .22, drop='lrt'); K.box('gold', -2, 2, .12, .34, -.34, .34, drop='lr'); K.box('bulbs', -2, 2, .34, .62, -.28, .28, drop='lrbt'); K.box('stone', -2, 2, .62, .76, -.36, .36, drop='lr'); K.box('stone', -2, 2, 1.55, 1.75, -.28, .28, drop='lr')
    for i in range(5): K.turn('stone', [(.1, 0), (.15, .24), (.07, .5), (.11, .79)], 6, -1.6 + i * .8, .76, 0)
@part()
def floorPost(K): # the post between two lengths of it
    K.box('stone', -.4, .4, .02, 1.95, -.42, .42, drop='b', bev=.05); K.box('gold', -.46, .46, 1.95, 2.05, -.48, .48); globe(K, 0, 2.15, 0, .3); [K.prism('gold', 'z', [(-.24, .9), (.24, .9), (0, 1.6)], s * .42, s * .46, caps=3) for s in PM]

# ---------- S01, the estate of Bellecour ----------
@part()
def gate(K): # 34 x 8 x 14
    for s in PM:
        x = s * 13; K.box('stone', x - 4, x + 4, -2, 8, -4, 4, drop='b'); K.box('stoneDark', x - 4.15, x + 4.15, -2, .8, -4.15, 4.15, drop='b'); K.box('stone', x - 4.25, x + 4.25, 7.6, 8.4, -4.25, 4.25); hip(K, 'slate', x - 4, x + 4, -4, 4, 8.4, 3.6, 2.8, 2.8, .1); K.turn('gold', [(.5, 0), (.2, .5), (.3, .9), (0, 2)], 6, x, 12, 0)
        for f in (0, pi): K.at(x, 0, 0, f, lambda: arched(K, 0, .8, 4, 2.4, 5, bars='gold', n=6))
        K.box('stone', s * 8.2 - .9, s * 8.2 + .9, -2, 9, -1.1, 1.1, drop='b'); K.box('gold', s * 8.2 - 1.05, s * 8.2 + 1.05, 9, 9.3, -1.25, 1.25); lantern(K, s * 8.2, 9.3, 0, 2)
        for k in range(9): px = s * (.5 + k * .83); h = 6 + 2.2 * (1 - k / 8) ** 1.5; K.box('gold', px - .07, px + .07, .2, h, -.07, .07, drop='b'); K.turn('gold', [(.16, 0), (0, .5)], 4, px, h, 0)
        for y in (.3, 2.4, 5.4): K.box('gold', min(s * .2, s * 7.3), max(s * .2, s * 7.3), y, y + .2, -.1, .1)
        fan(K, 2.2, s * 3.9, 2.6, -.06, 7, deep=.12, zones=('gold', 'gold')); K.beam('gold', (s * .3, 8.4, 0), (s * 7.3, 6.2, 0), .2)
    fan(K, 4.4, 0, 9.2, -.15, 9, deep=.3); K.box('gold', -7.4, 7.4, 8.9, 9.2, -.2, .2)
@part()
def portico(K): # 30 x 6 x 13, the start: two lit pylons beside the road, a beam 9 m above it
    for s in PM:
        x = s * 13.3; K.box('stoneDark', x - 1.7, x + 1.7, -1, 1.2, -3, 3, drop='b'); K.box('pier', x - 1.4, x + 1.4, 1.2, 9, -2.4, 2.4, drop='bt'); [K.box('gold', x - s * 1.4 - .12, x - s * 1.4 + .12, 1.2, 9, z - .2, z + .2, drop='b') for z in (-1.5, 0, 1.5)]
        for f in PM: [K.box('flood', x - .28 + k * .8, x + .28 + k * .8, 1.6, 7.6 - abs(k) * 1.6, f * 2.4 - (.25 if f < 0 else 0), f * 2.4 + (.25 if f > 0 else 0)) for k in (-1, 0, 1)]
        K.box('stone', x - 1.7, x + 1.7, 11.4, 12, -2.7, 2.7); lantern(K, x, 12, 0, .75)
    K.box('stone', -15, 15, 9, 11.4, -2.2, 2.2); [K.box('gold', -15.1, 15.1, y, y + .22, -2.35, 2.35) for y in (9.0, 11.2)]; K.box('bulbs', -11.6, 11.6, 8.7, 9, -2, 2, drop='t')
    for f in (0, pi): K.at(0, 0, 0, f, lambda: (text(K, 'lamp', 'BELLAMY', 1.3, 0, 9.5, 2.28), fan(K, 1.9, 0, 11.3, 1.8, 9), fan(K, 1.2, -8.4, 9.6, 2.2, 5, deep=.12), fan(K, 1.2, 8.4, 9.6, 2.2, 5, deep=.12)))
@part(1)
def palace(K): # Chateau Bellecour, 150 x 62 x 38: centre, two wings, two corner pavilions, a raised terrace with its great stair
    slab(K, 'floorStone', 148, 60, 2.4, 0, 0, 4); fence(K, -74, 74, 12, 29.6, 2.4, 1, sides='lr', post=6); [rail(K, (s * 74, 29.6), (s * 9, 29.6), 2.4, 1, post=8) for s in PM]; steps(K, 18, 0, 2.4, 29.6, 8, .3, .17, 'stone'); K.box('burgundy', -2, 2, 2.4, 2.44, 14, 29.8, drop='bk')
    for s in PM:
        x = s * 40; K.box('fChateau', x - 20, x + 20, 2.4, 16, -18, 8, drop='bt'); K.box('stone', x - 20, x + 20, 15.6, 16.8, -18.6, 8.7, drop='lr'); hip(K, 'slate', x - 20, x + 20, -18, 8, 16.8, 7.6, -.5, 9, .5); K.box('gold', x - 20, x + 20, 24.3, 24.9, -9.3, -8.7, drop='kbt' if london.LOW else 'b'); K.box('stone', x - 20, x + 20, 8, 8.5, 8, 8.4, drop='klr')
        for i in range(5): arched(K, x - 16 + i * 8, 2.5, 8, 3.4, 5.2, n=6, bars='gold', key=0)
        for i in range(6): px = x - 20 + i * 8; K.box('pier', px - .6, px + .6, 2.4, 15.6, 8, 8.55, drop='kbt'); K.box('pier', px - .6, px + .6, 2.4, 15.6, -18.5, -18, drop='fbt')
        for i in range(5): dormer(K, x - 16 + i * 8, 17, 7.2, 2, 2.6, 4)
        for i in (-1, 1): chimney(K, x + i * 9, 21, -5, 6.5, 2.2, 1.2)
        x = s * 65; K.box('fChateau', x - 9, x + 9, 2.4, 20, -20, 12, drop='bt'); K.box('stone', x - 9.7, x + 9.7, 19.6, 21, -20.7, 12.7); hip(K, 'slate', x - 9, x + 9, -20, 12, 21, 10.5, 6, 9.5, .4); K.box('gold', x - 3.2, x + 3.2, 31.5, 32.1, -10.8, 2.8, drop='b'); [K.turn('gold', [(.3, 0), (.12, .6), (.25, 1), (0, 2.6)], 6, x, 32, z) for z in (-10.4, 2.4)]
        [K.box('pier', x + a * 8.6 - .8, x + a * 8.6 + .8, 2.4, 19.6, z - .5, z + .5, drop='bt') for a in PM for z in (12.1, -20.1)]; arched(K, x, 2.5, 12, 6, 8.2); arched(K, x, 12, 12, 4, 6, n=6); K.prism('stone', 'z', [(x - 5, 21), (x + 5, 21), (x + 3.4, 23.4), (x, 25.4), (x - 3.4, 23.4)], 11.4, 12.9, caps=3); fan(K, 2, x, 21.6, 12.9, 7, deep=.15); K.box('balus', x - 4, x + 4, 11, 12, 13.1, 13.16, drop='lrtb'); K.box('stone', x - 4.4, x + 4.4, 10.6, 11, 12, 13.5); [chimney(K, x + a * 6, 24, -12, 7, 2.2, 1.2) for a in PM]
    K.box('fChateau', -20, 20, 2.4, 20, -22, 12, drop='bt'); K.box('stone', -21, 21, 19.5, 21.3, -22.8, 13); K.box('stone', -20.4, 20.4, 21.3, 22.6, -22, 12.4, drop='b')
    for x in (-16, -10, 10, 16): K.box('pier', x - .9, x + .9, 2.4, 19.5, 12, 13, drop='kbt'); [K.box('flood', x - .22, x + .22, 9, 17 - abs(x) * .1, 13, 13.15, drop='kb')]; urn(K, x, 22.6, 12, 1.3, flowers=0)
    for x in (-13, 13): arched(K, x, 2.5, 12, 4, 7); arched(K, x, 11.2, 12, 3.2, 6, n=6)
    K.box('stone', -8.4, 8.4, 2.4, 27, 12, 14.5, drop='kb'); arched(K, 0, 10.4, 14.5, 10, 11.6, n=10, out=.6); doors(K, 7, 5.4, 0, 2.4, 14.5, n=4); K.box('stone', -6.5, 6.5, 8.6, 9.2, 14.5, 18); rail(K, (-6.3, 17.8), (6.3, 17.8), 9.2, 1, post=4); cols(K, [(x, 17.2) for x in (-5.6, -2.6, 2.6, 5.6)], 2.4, 6.2, .42)
    K.prism('stone', 'z', [(-9.4, 27), (9.4, 27), (6.2, 29.4), (3, 32), (-3, 32), (-6.2, 29.4)], 12, 15.2); fan(K, 6.5, 0, 24.6, 15.2, 11, r0=.2); hip(K, 'slate', -20, 20, -22, 12, 22.4, 11, 9, 9, .2); K.box('stone', -11.4, 11.4, 33.2, 33.8, -13.4, 3.4); fence(K, -11, 11, -13, 3, 33.8, 1.2, 'rail', 'gold', 0, w=.16); K.box('glass', -5, 5, 33.6, 35.4, -9, -1, drop='bt'); dome(K, 'copper', 4.4, 0, 35.2, -5, 1.2, 10, lantern=0); flag(K, 0, 35, -5, 3, 'burgundy', 2)
    for s in PM: lantern(K, s * 9.6, 3.6, 29.6, 2); [chimney(K, s * 15, 26, z, 8, 2.4, 1.3) for z in (-16, 2)]; [dormer(K, s * x, 22.8, 11, 2.2, 3, 4) for x in (13, 17.4)]
@part()
def fountain(K): # basin of the hundred jets, 48 across, 16 m high: the group is a sheaf of stepped blades
    curb(K, 'stone', 22.6, 24, -2, 1.1, 32); curb(K, 'gold', 22.9, 23.7, 1.1, 1.25, 32); water(K, 'water', 22.8, .7, 32); curb(K, 'stone', 13.6, 14.6, 0, 1.9, 24); water(K, 'water', 13.8, 1.55, 24)
    K.turn('stone', [(6.4, .5), (6.4, 2.6), (5, 3), (3, 3.3), (2.6, 4.2), (6.6, 5.2), (6.8, 5.7), (6, 5.7)], 16); water(K, 'water', 6.2, 5.55, 16); K.turn('gold', [(1.9, 5.4), (1.7, 7.4), (3.9, 8.1), (4, 8.5), (3.5, 8.5)], 14); water(K, 'water', 3.7, 8.4, 14)
    for i in range(8): a = i / 8 * TAU; h = 5.2 if i % 2 else 6.4; K.at(cos(a) * 1.25, 8.3, sin(a) * 1.25, -a + pi / 2, lambda: (K.prism('flood', 'z', [(-.5, 0), (.5, 0), (.5, h), (0, h + .7), (-.5, h)], -.16, .16), K.box('gold', -.62, -.46, 0, h + .1, -.22, .22), K.box('gold', .46, .62, 0, h + .1, -.22, .22)))
    K.turn('flood', [(.75, 8.3), (.6, 15), (0, 16)], 6)
    for i in range(12): a = i / 12 * TAU; K.turn('gold', [(.35, 0), (.2, .5), (.28, .9), (.1, 1.1)], 6, cos(a) * 19, .7, sin(a) * 19); K.turn('lamp', [(.3, .72), (0, .74)], 6, cos(a) * 17.2, 0, sin(a) * 17.2)
    for i in range(4): a = (i + .5) / 4 * TAU; K.at(cos(a) * 14.1, 1.9, sin(a) * 14.1, -a + pi / 2, lambda: fan(K, 2.2, 0, 0, -.1, 7, deep=.25))
@part()
def jet(K): # one jet, 1 m high and 1 m across at the crown: stretched
    K.turn('spray', [(.05, 0), (.07, .5), (.13, .86), (.2, .97), (0, 1)], 6); [K(('spray'), hose([(cos(a) * .1, .9, sin(a) * .1), (cos(a) * .3, .95, sin(a) * .3), (cos(a) * .46, .7, sin(a) * .46), (cos(a) * .52, .35, sin(a) * .52)], [.05, .05, .04, .015], 4)) for a in (i / 6 * TAU for i in range(6))]
@part()
def stables(K): # carriage house and garages, 62 x 26 x 10: a clock arch, eight garage doors, cobbled apron
    K.box('fStucco', -30, 30, 0, 5.6, -12, 6, drop='bt'); K.box('stoneDark', -30.2, 30.2, -3, .6, -12.2, 6.2, drop='bt'); hip(K, 'slate', -30, 30, -12, 6, 5.6, 3.8, 6, 8, .7); K.sheet('pave', [(-30, .05, 12), (30, .05, 12), (30, .05, 6), (-30, .05, 6)])
    for s in PM:
        for i in range(4):
            x = s * (8 + i * 6); lit = i in (1, 2); K.box('stone', x - 2.2, x + 2.2, 0, 4.4, 6, 6.15, drop='kb'); K.box('glow' if lit else 'bottle', x - 1.7, x + 1.7, 0, 3.9, 6.15, 6.2, drop='kb'); K.box('bottle', x - 1.75, x + 1.75, 2.9 if lit else 0, 3.9, 6.2, 6.3, drop='kb'); lantern(K, x + 3, 3.4, 6.5, .7); dormer(K, x, 5.8, 5.4, 1.6, 1.7, 3, lit=lit)
    K.box('stone', -4.4, 4.4, -1, 7.4, 5, 8, drop='kb'); K.prism('stone', 'z', [(-4.9, 7.4), (4.9, 7.4), (0, 9.4)], 4, 8.4); arched(K, 0, .2, 8, 4.6, 5.4, 'dark', bars=None); K.prism('clock', 'z', disc(.9, 0, 7.5, 12), 8.4, 8.46, caps=2); K.box('fStucco', -2, 2, 7.5, 8.6, 0, 4, drop='b'); K.turn('copper', [(1.5, 0), (1.3, .8), (0, 1.5)], 8, 0, 8.5, 2)
@part()
def lodge(K): # porter's house and dovecote, 40 x 18 x 11
    K.at(-8, 0, 0, 0, lambda: (K.box('fStucco', -12, 12, 0, 5.4, -8, 6, drop='bt'), K.box('stoneDark', -12.2, 12.2, -3, .7, -8.2, 6.2, drop='bt'), hip(K, 'slate', -12, 12, -8, 6, 5.4, 4.2, 5.5, 6.4, .7), [dormer(K, x, 5.6, 5.4, 1.6, 1.8, 3) for x in (-6, 0, 6)], chimney(K, -9, 6, -3, 5), chimney(K, 9, 6, -3, 5), K.box('stone', -2, 2, 0, 3.6, 6, 7.6, drop='kb'), doors(K, 2, 2.6, 0, .1, 7.6, n=2), K.prism('stone', 'z', [(-2.4, 3.6), (2.4, 3.6), (0, 4.8)], 5.8, 8), [lantern(K, s * 2.9, 2.2, 6.4, .8) for s in PM]))
    K.turn('stone', [(3.4, -3), (3.4, .5), (3, .7), (3, 6.6), (3.5, 6.9), (3.5, 7.2)], 12, 14); K.turn('slate', [(3.9, 7.1), (2, 9.2), (.7, 9.9), (.7, 10.2)], 12, 14); K.turn('white', [(.6, 10), (.6, 10.6), (.9, 10.6), (0, 11)], 8, 14); [K.box('dark', 14 + cos(a) * 3 - .25, 14 + cos(a) * 3 + .25, y, y + .5, sin(a) * 3 - .25, sin(a) * 3 + .25) for a in (i / 6 * TAU + .3 for i in range(6)) for y in (4.6, 5.6)]; K.box('bottle', 13.5, 14.5, 0, 2.1, 2.9, 3.1)
    [K.box('hedge', x0, x1, 0, 1.2, 7.4, 8.6, drop='b') for x0, x1 in ((-20, -11), (-5, 10))]
@part()
def parterre(K): # clipped hedges and long pool, 72 x 44 x 4
    slab(K, 'gravel', 72, 44, .1, foot=2); pool(K, -26, 26, -3.2, 3.2, .45, .7, .35); [K.turn('gold', [(.3, 0), (.15, .5), (0, .8)], 6, x, .5, 0) for x in (-18, -6, 6, 18)]
    for s in PM:
        for q in PM:
            K.at(s * 17.5, 0, q * 12.8, 0, lambda: ([K.box('hedge', *b, drop='b') for b in ((-15.5, 15.5, 0, 1.1, 7.2, 8.2), (-15.5, 15.5, 0, 1.1, -8.2, -7.2), (-15.5, -14.5, 0, 1.1, -7.2, 7.2), (14.5, 15.5, 0, 1.1, -7.2, 7.2))],
                [K.beam('hedge', (cos(a) * 3.2, .45, sin(a) * 2.6), (cos(a) * 13.4 * min(1, .55 / max(.01, abs(sin(a)))), .45, sin(a) * 13.4 * min(1, .55 / max(.01, abs(sin(a))))), .9, .9) for a in (i / 8 * TAU for i in range(8))], K.sheet('flowerBed', [(-14.4, .2, 7.1), (14.4, .2, 7.1), (14.4, .2, -7.1), (-14.4, .2, -7.1)]), K.turn('hedge', [(2.4, 0), (2.5, .9), (1.6, 1.2)], 10), cone(K, 0, 1, 0, 3, 1.3), [cone(K, a * 15, 0, b * 7.7, 3.4, .9) for a in PM for b in PM]))
    for s in PM: urn(K, s * 31, .1, 0, 1.6)
@part()
def terrace(K): # middle terrace, 78 x 38 x 5: pergola, swimming pool, dance floor
    slab(K, 'floorStone', 78, 38, .3, foot=6); fence(K, -38.6, 38.6, -18.6, 18.6, .3, 1, sides='flr', post=7.7); pool(K, -30, -6, -7, 6, .36, .6, .2)
    K.turn('wood', [(9.2, .3), (9.2, .5), (0, .52)], 24, 14, 0, 0); curb(K, 'gold', 9.1, 9.5, .3, .54, 24, 14)
    for i in range(8): a = i / 8 * TAU; K.rod('gold', (14 + cos(a) * 10.4, .3, sin(a) * 10.4), (14 + cos(a) * 10.4, 4.4, sin(a) * 10.4), .09, n=5); globe(K, 14 + cos(a) * 10.4, 4.4, sin(a) * 10.4, .28); b = (i + 1) / 8 * TAU; K('lampString', hose([(14 + cos(a) * 10.4, 4.3, sin(a) * 10.4), (14 + (cos(a) + cos(b)) * 5.1, 3.6, (sin(a) + sin(b)) * 5.1), (14 + cos(b) * 10.4, 4.3, sin(b) * 10.4)], .05, 3))
    for i in range(9): x = -32 + i * 8; [K.box('stone', x - .35, x + .35, .3, 3.8, z - .35, z + .35, drop='b') for z in (-16.6, -12)]; [K.beam('white', (x + k, 4.25, -17.4), (x + k, 4.25, -11.2), .2, .28, 3) for k in (-2.6, 0, 2.6)]
    [K.beam('white', (-33, 4, z), (33, 4, z), .3, .36, 3) for z in (-16.6, -12)]; bushes(K, [(-32 + i * 8, -16.8) for i in range(9)], 1, 'flowers', 3.6); [parasol(K, x, .3, z) for x, z in ((-33, 12), (-25, 12), (-17, 12), (-9, 12), (28, -7), (30, 2), (29, 11))]
    [(K.box('white', x - .35, x + .35, .6, .75, -9.9, -8.2), K.prism('white', 'x', [(-9.9, .7), (-10.5, 1.5), (-10.4, 1.55), (-9.7, .75)], x - .35, x + .35)) for x in (-27, -24, -21, -18, -15, -12, -9)]; [lantern(K, x, 1.55, 18.6, .9) for x in (-38.6, -23.1, -7.7, 7.7, 23.1, 38.6)]
    K.box('stone', -4.6, -4.2, .3, 3, -1.6, 1.6); K.box('white', -6.4, -4.3, 2.6, 2.75, -.4, .4); K.box('white', -8.6, -6.2, 2.7, 2.78, -.3, .3)
@part()
def terrace2(K): # rose terrace, 70 x 38 x 5: lanterns, supper tables, marquee
    slab(K, 'lawn', 70, 38, .25, foot=6); fence(K, -34.6, 34.6, -18.6, 18.6, .25, 1, sides='flr', post=8.6); K.sheet('floorStone', [(-34, .3, 2.5), (34, .3, 2.5), (34, .3, -2.5), (-34, .3, -2.5)])
    K.box('floorWood', 8, 32, .2, .5, -16, -4, drop='b'); [K.rod('gold', (x, .5, z), (x, 3.2, z), .08, n=5) for x in (8.4, 16.1, 23.9, 31.6) for z in (-15.6, -4.4)]; K.box('awning', 8, 32, 2.8, 3.3, -16, -4, drop='tb'); hip(K, 'awning', 8, 32, -16, -4, 3.3, 1.7, 8, 5.6, .2, .05); [K.at(x, .5, -10, 0, lambda: (K.turn('white', [(.9, .3), (.95, .76), (0, .78)], 10), K.turn('lamp', [(.12, .8), (.08, 1.15), (0, 1.2)], 5))) for x in (12, 16, 20, 24, 28)]
    for x in range(-30, 6, 8): [parasol(K, x + (2 if z > 9 else 0), .25, z) for z in (7, 13)]
    for x in range(-28, 6, 9): K.turn('hedge', [(2.6, 0), (2.6, .5), (2.2, .6)], 9, x, .25, -11); bushes(K, [(x + a, -11 + b) for a, b in ((-1, .8), (1, .9), (0, -1))], .9, 'roses', .7); K.turn('gold', [(.5, 0), (.2, .3), (.1, 2), (.3, 2.1)], 6, x, .6, -11); globe(K, x, 2.7, -11, .3)
    for x in (-34.6, -17.3, 0, 17.3, 34.6): lantern(K, x, 1.5, 18.6, .9); [K('lampString', hose([(x, 3.9, 16), (x + 8.6, 2.9, 16), (x + 17.2, 3.9, 16)], .05, 3)) for _ in (0,) if x < 30]; K.rod('gold', (x, .25, 16), (x, 4, 16), .07, n=4)
    bushes(K, [(14 + i * 3.6, 10 + (i % 2) * 3.4) for i in range(5)], 1.1, 'roses', .2)
@part()
def belvedere(K): # 20 x 20 x 15, round
    K.turn('stone', [(9.8, -5), (9.8, .8), (8.6, .8), (8.6, 1.3), (0, 1.3)], 16); cols(K, [(cos(a) * 6.6, sin(a) * 6.6) for a in (i / 8 * TAU for i in range(8))], 1.3, 6.4, .48); curb(K, 'stone', 5.8, 7.4, 7.7, 9, 16); dome(K, 'copper', 7.1, 0, 9, 0, 3.6, 16, 'gold'); K.turn('glow', [(5.8, 7.9), (0, 8.1)], 16)
    for i in range(8): a = (i + .5) / 8 * TAU; b = a + TAU / 16; c = a - TAU / 16; i != 1 and rail(K, (cos(c) * 8.2, sin(c) * 8.2), (cos(b) * 8.2, sin(b) * 8.2), 1.3, 1, post=7); i == 1 and K.at(cos(a) * 8.6, 0, sin(a) * 8.6, -a + pi / 2, lambda: steps(K, 4.5, 0, 1.3, -.2, 4, .33, .4))
    figure(K, 0, 1.3, 0, 3.4, 'stone', 0)
@part(.8)
def orangery(K): # orangery and winter garden, 92 x 26 x 13
    for s in PM:
        x = s * 29; K.box('stone', x - 17, x + 17, -3, 7.2, -9, 7, drop='b'); K.box('stone', x - 17.4, x + 17.4, 6.9, 7.6, -9.5, 7.5); fence(K, x - 17, x + 17, -9, 7, 7.6, .9, sides='fk', post=5.6)
        for i in range(6): arched(K, x - 14 + i * 5.6, .3, 7, 3.8, 5.8, n=6, key=0); K.box('pier', x - 16.8 + i * 5.6 - .4, x - 16.8 + i * 5.6 + .4, 0, 6.9, 7, 7.5, drop='kbt'); i % 2 or urn(K, x - 14 + i * 5.6, 8.6, 7, .9)
        K.turn('white', [(.7, 0), (.9, .9)], 4, s * 20, .2, 9.6, pi / 4); K('hedge', blob(1, (1, 1, 1), (s * 20, 2.5, 9.6), sub=1))
    P = [(-9, .6), (-9, 7.4), (-7.6, 10.2), (-4.4, 12), (0, 12.6), (4.4, 12), (7.6, 10.2), (9, 7.4), (9, .6)]; K.box('stone', -12.2, 12.2, -3, .8, -10.6, 12.2, drop='b')
    for (a, b), (c, d) in zip(P, P[1:]): K.sheet('glass', [(-11.5, b, a), (-11.5, d, c), (11.5, d, c), (11.5, b, a)])
    for e in PM: K.sheet('glass', [(e * 11.5, b, a) for a, b in (P if e < 0 else P[::-1])])
    for x in (-11.5, -5.75, 0, 5.75, 11.5): K('white', hose([(x, b, a * 1.01) for a, b in P], .22, 4))
    K.box('white', -11.8, 11.8, 7.2, 7.6, 8.8, 9.2); doors(K, 4, 4, 0, .8, 9, 'white', 4); K.box('white', -6, 6, 12.5, 12.8, -.3, .3); [cone(K, x, .2, 11, 2.6, .7) for x in (-10, -6, 6, 10)]; steps(K, 6, 0, .8, 12.2, 2, .4, .4)
@part(.8)
def palmhouse(K): # palm house, 54 x 20 x 10
    K.box('stone', -27, 27, -3, 1, -8, 8, drop='b')
    def vault(x0, x1, r, h, n, bars):
        P = arc(r, 0, 1, 8, pi, 0, h)
        for (a, b), (c, d) in zip(P, P[1:]): K.sheet('glass', [(x0, b, a), (x0, d, c), (x1, d, c), (x1, b, a)])
        for e, x in ((-1, x0), (1, x1)): K.sheet('glass', [(x, b, a) for a, b in (P if e < 0 else P[::-1])])
        for i in range(bars + 1): x = x0 + (x1 - x0) * i / bars; K('white', hose([(x, b, a * 1.01) for a, b in P], .16, 4))
        K.beam('white', (x0, 1 + h, 0), (x1, 1 + h, 0), .5, .5, 3)
    vault(-27, -8, 7, 5.6, 8, 4); vault(8, 27, 7, 5.6, 8, 4); vault(-8, 8, 9, 7.8, 8, 4); K.turn('glass', [(2.2, 8.2), (2.2, 9.2)], 10); K.turn('white', [(2.5, 9.1), (2.3, 9.3), (.2, 10)], 10)
    K.box('white', -3, 3, 1, 5, 6.6, 9.6, drop='kb'); doors(K, 4, 3.2, 0, 1, 9.6, 'white', 4); fan(K, 1.8, 0, 4.9, 9.3, 7, deep=.3); steps(K, 5, 0, 1, 9.6, 1, 1, .4)
@part()
def tennis(K): # tennis court and clubhouse, 50 x 26 x 4
    slab(K, 'courtClay', 36, 24, .06, -6, 0, 3); L = lambda x0, x1, z0, z1: K.box('white', -6 + x0, -6 + x1, .06, .11, z0, z1, drop='b'); [L(-12, 12, z - .05, z + .05) for z in (-5.5, -4.1, 4.1, 5.5)]; [L(x - .05, x + .05, -5.5, 5.5) for x in (-12, 12, -6.4, 6.4)]; L(-6.4, 6.4, -.05, .05)
    K.box('rail', -6.02, -5.98, .1, 1.05, -6.4, 6.4, drop='tb'); K.box('white', -6.06, -5.94, 1, 1.1, -6.4, 6.4); [K.rod('ironDark', (x, 0, z), (x, 4, z), .06, n=4) for x in (-24, -15, -6, 3, 12) for z in (-12, 12)]; [K.beam('ironDark', (-24, 3.9, z), (12, 3.9, z), .06) for z in (-12, 12)]; [(K.rod('gold', (x, 0, z), (x, 3.9, z), .05, n=4), globe(K, x, 3.4, z, .25)) for x in (-18, 6) for z in (-8.5, 8.5)]
    K.box('white', 14, 24, 0, 2.9, -10, 10, drop='bt'); K.box('stoneDark', 13.8, 24.2, -3, .3, -10.2, 10.2, drop='bt'); hip(K, 'clay', 14, 24, -10, 10, 2.9, 1.1, 4.4, 5, 1); [K.box('glow', 13.94, 14, .9, 2.4, z - 1, z + 1, drop='r') for z in (-7, -3.5, 3.5, 7)]; K.box('glow', 13.94, 14, .1, 2.4, -.9, .9, drop='r'); [K.box('woodDark', 12.6, 13.2, .4, .5, z - 1.3, z + 1.3) for z in (-5, 5)]
@part(.8)
def villa1(K): # guest house, 36 x 22 x 12: a low H of stone under steep tiles
    for s in PM: x = s * 13; K.box('fStucco', x - 5, x + 5, 0, 6, -11, 11, drop='bt'); K.box('stoneDark', x - 5.2, x + 5.2, -4, .6, -11.2, 11.2, drop='bt'); hip(K, 'clay', x - 5, x + 5, -11, 11, 6, 4.4, 4.6, 4, .6); arched(K, x, .6, 11, 3, 4, n=6)
    K.box('fStucco', -8, 8, 0, 6, -7, 6, drop='bt'); hip(K, 'clay', -8, 8, -7, 6, 6, 4, 0, 6, .5); [dormer(K, x, 6.2, 5.4, 1.7, 1.9, 3, 'clay') for x in (-4.6, 0, 4.6)]; cols(K, [(x, 9.6) for x in (-6.5, -2.2, 2.2, 6.5)], .4, 3.2, .3); K.box('stone', -8, 8, 3.6, 4.2, 6, 10.2); rail(K, (-8, 10), (8, 10), 4.2, .9, post=4); K.box('floorStone', -8, 8, -3, .4, 6, 10.6, drop='bk'); doors(K, 3, 2.9, 0, .4, 6, n=3); [K.box('glow', x - .9, x + .9, .8, 3, 6, 6.06, drop='kb') for x in (-5, 5)]; [chimney(K, s * 8, 8, -3, 4) for s in PM]
@part(.6)
def chapel(K): # 26 x 16 x 20, porch at -x, spire over it
    K.box('stone', -8, 9, -3, 6, -4.5, 4.5, drop='b'); gable(K, 'slate', -8, 9, -4.5, 4.5, 6, 4.6, .5, 'stone'); K.turn('stone', [(4.4, -3), (4.4, 5.4)], 8, 9); K.turn('slate', [(4.9, 5.2), (4.9, 5.4), (0, 8.8)], 8, 9)
    for z, f in ((4.5, 0), (-4.5, pi)):
        for x in (-5, -.8, 3.4): K.at(x, 0, 0, f, lambda: (K.prism('glass', 'z', [(-.6, 1.8), (.6, 1.8), (.6, 4), (0, 5.1), (-.6, 4)], 4.5, 4.54, caps=2), K.box('stone', 1.6, 2.4, 0, 4.6, 4.5, 5.6, drop='kb')))
    K.box('stone', -12.6, -8, -3, 11, -2.4, 2.4, drop='b'); K.box('stone', -12.9, -7.7, 10.6, 11.2, -2.7, 2.7); K.turn('slate', [(3.5, 11.2), (1.1, 15.4), (0, 19)], 4, -10.3, 0, 0, pi / 4); K.beam('gold', (-10.3, 18.7, 0), (-10.3, 20, 0), .14); K.beam('gold', (-10.3, 19.4, -.4), (-10.3, 19.4, .4), .14); [K.at(-10.3, 0, 0, f * pi / 2, lambda: K.prism('dark', 'z', [(-.7, 7.6), (.7, 7.6), (.7, 9.2), (0, 10.2), (-.7, 9.2)], 2.4, 2.42, caps=2)) for f in range(4)]
    K.at(-10.3, 0, 0, -pi / 2, lambda: (K.prism('glow', 'z', [(-.9, 0), (.9, 0), (.9, 2.4), (0, 3.4), (-.9, 2.4)], 2.4, 2.46, caps=2), K.prism('glass', 'z', disc(.9, 0, 5.4, 10), 2.4, 2.46, caps=2))); K.box('stone', -13, -12.4, 0, 1, -8, 8, drop='b'); [K.box('stone', -12.4, 13, 0, 1, z - .3, z + .3, drop='b') for z in (-7.7, 7.7)]
@part(.8)
def watertower(K): # 14 x 14 x 30: the tower that feeds the jets
    K.turn('stone', [(6.8, -4), (6.8, 1), (5, 1.6), (4.6, 16), (6.6, 19), (6.8, 19.4)], 12); K.turn('fStucco', [(6.4, 19.4), (6.4, 24)], 12); K.turn('copper', [(7, 23.8), (7, 24.3), (4, 27.2), (1.2, 28.4), (1, 29), (0, 30)], 12); [K.at(0, 0, 0, i * TAU / 12 + TAU / 24, lambda: K.box('stone', -.35, .35, 19.4, 24, 6.1, 6.7, drop='kbt')) for i in range(12)]; [K.at(0, 0, 0, i * pi / 2, lambda: (arched(K, 0, 1.6, 4.72, 2, 4, 'glow', bars=None, n=5), K.box('glow', -.3, .3, 9, 11, 4.6, 4.8, drop='kb'), K.box('glow', -.3, .3, 13, 15, 4.5, 4.75, drop='kb'))) for i in range(4)]
@part()
def cascade(K): # 10 m of water staircase going down 4 m towards +z, 9 m wide: laid end to end; origin at its top
    for i in range(5):
        y, z = -i * .8, i * 2; K.box('stone', -3, 3, y - 1.3, y - .25, z, z + 2, drop='kb'); K.sheet('water', [(-3, y - .2, z + 2.04), (3, y - .2, z + 2.04), (3, y - .2, z), (-3, y - .2, z)]); K.sheet('spray', [(-3, y - 1, z + 2.06), (3, y - 1, z + 2.06), (3, y - .2, z + 2.06), (-3, y - .2, z + 2.06)])
        for s in PM: K.box('stone', *sorted((s * 3, s * 3.7)), y - 2.2, y + .5, z, z + 2, drop='b'); K.box('floorStone', *sorted((s * 3.7, s * 4.5)), y - 2.2, y - .1, z, z + 2, drop='b')
    for s in PM: lantern(K, s * 3.35, .5, .6, 1); urn(K, s * 3.35, -1.1, 4.8, .8)
@part()
def culvert(K): # the visible arch where it passes under the road, 11 m wide, facing +z
    P = arc(2.9, 0, 0, 8); K.prism('stone', 'z', [(-5.5, -4), (-2.9, -4)] + P + [(2.9, -4), (5.5, -4), (5.5, 4.2), (-5.5, 4.2)], -1, 0); K.prism('stoneDark', 'z', P + arc(3.5, 0, 0, 8)[::-1], 0, .25, caps=2); K.prism('dark', 'z', [(-2.9, -4)] + P + [(2.9, -4)], -1.02, -1, caps=2); K.box('stone', -5.7, 5.7, 4.2, 4.6, -1.2, .3); K.prism('stone', 'z', [(-.4, 2.7), (.4, 2.7), (.6, 3.9), (-.6, 3.9)], 0, .5, caps=2)

# ---------- S02, the promenade ----------
@part(1)
def grandhotel(K): # Grand Hotel Riviera, 124 x 50 x 40: seven floors, two domes on the corners, a lit canopy in the middle
    K.box('stone', -60, 60, -4, 5, -20, 18, drop='bt'); mass(K, 'fHotel', 104, 36, 5, 29, 0, 0, rw=.7, ph=1.1); mass(K, 'fHotel', 32, 40, 5, 29, 0, 2, rw=.7); K.box('fHotel', -16, 16, 29, 33, -14, 20, drop='bt'); hip(K, 'slate', -52, 52, -18, 16, 30, 3.6, 4, 7, -.6); hip(K, 'slate', -16, 16, -14, 20, 33, 4.5, 5, 8, .5)
    for y in (9, 13, 17, 21, 25): [(K.box('stone', x - 1.7, x + 1.7, y - .25, y, 18, 19.3, drop='k'), K.sheet('rail', [(x - 1.7, y, 19.25), (x + 1.7, y, 19.25), (x + 1.7, y + 1, 19.25), (x - 1.7, y + 1, 19.25)])) for s in PM for x in (s * 22, s * 30, s * 38)]
    for s in PM:
        x = s * 52; K.turn('fHotel', [(8, 5), (8, 29)], 12, x, 0, 11); [K.turn('stone', [(8, y), (8.7, y + .1), (8.7, y + .6), (8, y + .7)], 12, x, 0, 11) for y in (4.6, 8.8, 16.8, 24.8)]; K.turn('stone', [(8.9, 29), (8.9, 30), (7.2, 30), (7.2, 31.4)], 12, x, 0, 11); dome(K, 'copper', 7.2, x, 31, 11, 5.4, 12, 'gold'); [K.at(x, 0, 11, i * pi / 3 + .26, lambda: dormer(K, 0, 31.2, 7.3, 1.2, 1.5, 1.4, 'copper')) for i in range(-1, 3)]
        for i in range(4): arched(K, s * (20 + i * 7), .3, 18, 4, 4.3, 'glow', n=6, key=0); K.box('awning', s * (20 + i * 7) - 2.3, s * (20 + i * 7) + 2.3, 3.4, 3.5, 18, 20.4, drop='k')
        for z in (-13, -5, 3): K.box('glow', *sorted((s * 60, s * 60.06)), 1, 4, z - 1.4, z + 1.4)
    for i in range(3): arched(K, -8 + i * 8, 5.2, 22, 4.4, 8.4, n=8); K.box('pier', -12.4 + i * 8, -11.6 + i * 8, 5, 29, 22, 22.8, drop='kbt')
    K.box('stone', -16, 16, -4, 5, 16, 22, drop='bt'); doors(K, 9, 4.2, 0, .3, 22, n=5); canopy(K, 16, 3, 4.6, 0, 22, .8); steps(K, 12, 0, .3, 22, 2, .15, .5); fan(K, 5.2, 0, 33.4, 20.2, 11); text(K, 'lamp', 'RIVIERA', 2.6, 0, 29.8, 20.4, .1); [flag(K, s * 12, 34, 16, 6, z) for s, z in ((-1, 'bottle'), (1, 'burgundy'))]
@part(.9)
def casino(K): # bathing pavilion and winter garden, 72 x 36 x 26
    mass(K, 'fDeco', 72, 24, 0, 9, 0, -5, rb=8, ph=1); K.box('stoneDark', -36.4, 36.4, -4, .6, -17.4, 7.4, drop='bt'); K.turn('fDeco', [(13, -4), (13, 11)], 16, 0, 0, 4); K.turn('stone', [(13.6, 10.6), (13.6, 12), (11, 12), (11, 12.4)], 16, 0, 0, 4); K.turn('glass', [(10.6, 12), (10.6, 15.4)], 16, 0, 0, 4); dome(K, 'copper', 11, 0, 15.2, 4, 5.6, 16, 'gold')
    for s in PM:
        for i in range(3): arched(K, s * (18 + i * 6.6), .4, 7, 4.6, 7.2, n=7, key=0)
        K.box('stone', s * 33 - 3, s * 33 + 3, 9, 15, -6, 4, drop='b'); fins(K, 6, 10, 15, 4, s * 33, -1, 2); K.box('glass', s * 33 - 1.2, s * 33 + 1.2, 10, 14, 4, 4.06, drop='k')
    for i in range(7): a = pi / 2 + (i - 3) * .42; K.at(cos(a) * 13, 0, 4 + sin(a) * 13, -a + pi / 2, lambda: (K.box('flood', -.45, .45, 5, 10.4, -.1, .5, drop='kb')))
    K.turn('gold', [(15.6, 4.3), (15.6, 4.5)], 16, 0, 0, 4); K.turn('bulbs', [(15.4, 4.5), (15.4, 5.1)], 16, 0, 0, 4); K.turn('gold', [(15.6, 5.1), (15.6, 5.25), (12.9, 5.3)], 16, 0, 0, 4); K.turn('glow', [(15.4, 4.35), (12.9, 4.4)][::-1], 16, 0, 0, 4); K.at(0, 0, 0, 0, lambda: doors(K, 8, 3.8, 0, .2, 17.02, n=4)); text(K, 'lamp', 'PAVILLON', 1.2, 0, 5.5, 17.5, .1)
@part(.8)
def stuccoVillas(K): # three villas on one terrace, 64 x 34 x 22
    slab(K, 'floorStone', 64, 34, 2, foot=4); fence(K, -31.6, 31.6, -16.6, 16.6, 2, 1, sides='flr', post=7); steps(K, 6, 0, 2, 17, 5, .4, .35)
    for x, zone, h, r in ((-21, 'fStuccoRose', 10, 'clay'), (0, 'fStucco', 14, 'slate'), (21, 'fStuccoOchre', 10, 'clay')):
        w = 14; K.box(zone, x - w / 2, x + w / 2, 2, 2 + h, -12, 4, drop='bt'); K.box('white', x - w / 2 - .4, x + w / 2 + .4, 1.6 + h, 2.3 + h, -12.4, 4.4); hip(K, r, x - w / 2, x + w / 2, -12, 4, 2.3 + h, 4, 4.4, 5, .8); K.box('white', x - 4, x + 4, 5.8, 6.3, 4, 8); cols(K, [(x + a, 7.5) for a in (-3.6, -1.2, 1.2, 3.6)], 2, 3.8, .28, 'white'); rail(K, (x - 4, 7.8), (x + 4, 7.8), 6.3, .9, post=4, top='white'); doors(K, 2.4, 2.8, x, 2, 4, n=2); arched(K, x, 6.4, 4, 2.4, 3.4, n=5, trim='white', key=0)
        K.box('white', x + 4.4, x + 6.8, 2, 4 + h + 2, 2.5, 5.1, drop='b'); hip(K, r, x + 4.4, x + 6.8, 2.5, 5.1, 6 + h, 1.6, 1.1, 1.1, .5); [K.box('glow', x + 5, x + 6.2, 2.6 + q, 4.2 + q, 5.1, 5.16, drop='kb') for q in (1, 5, h)]
    [cone(K, x, 2, 12, 4, .9) for x in (-28, -13, 13, 28)]; [urn(K, x, 3, 16.6, .9) for x in (-4, 4)]
def piles(K, x0, x1, z0, z1, y, step=6, r=.3, zone='woodDark', braces=1):
    X = [x0 + (x1 - x0) * i / max(1, round((x1 - x0) / step)) for i in range(max(1, round((x1 - x0) / step)) + 1)]; Z = [z0 + (z1 - z0) * i / max(1, round((z1 - z0) / step)) for i in range(max(1, round((z1 - z0) / step)) + 1)]
    for x in X: [K.rod(zone, (x, -8, z), (x, y, z), r, n=5) for z in Z]; braces and [K.beam(zone, (x, .5, a), (x, y - .4, b), r, r) for a, b in zip(Z, Z[1:])]
    [K.beam(zone, (X[0], y - .2, z), (X[-1], y - .2, z), r * 1.6, r * 1.8, 3) for z in Z]
def deckOf(K, x0, x1, z0, z1, y, zone='plank', t=.35): K.box(zone, x0, x1, y - t, y, z0, z1)
@part(.6)
def yachtclub(K): # Yacht Club Aurora on piles, 40 x 20 x 16
    piles(K, -19, 19, -9, 9, 2.6, 6.5); deckOf(K, -20, 20, -10, 10, 3); fence(K, -19.7, 19.7, -9.7, 9.7, 3, 1, 'rail', 'white', 6.5, w=.14); K.box('white', -14, 14, 3, 6.8, -6, 5, drop='bt'); K.box('white', -14.5, 14.5, 6.7, 7.1, -6.5, 7.5); fence(K, -14.2, 14.2, -6.2, 7.2, 7.1, .9, 'rail', 'white', 0, 'flr', .12); K.box('white', -7, 7, 7.1, 10.6, -5, 3.4, drop='b'); hip(K, 'bottle', -7, 7, -5, 3.4, 10.6, 2, 4, 3.4, .9); cols(K, [(x, 7) for x in (-14, -7, 0, 7, 14)], 3, 3.7, .16, 'white', 6)
    for z, f in ((5, 0), (-6, pi)): K.at(0, 0, 0, f, lambda: [K.box('glow', x - 1.5, x + 1.5, 3.7, 6, abs(z), abs(z) + .05, drop='kb') for x in (-11.4, -7.6, -3.8, 3.8, 7.6, 11.4)]); K.at(0, 0, 0, f, lambda: [K.box('glow', x - 1, x + 1, 8, 9.8, 3.4 if z > 0 else 5, 3.45 if z > 0 else 5.05, drop='kb') for x in (-4.6, 0, 4.6)])
    K.turn('white', [(2, 7), (2, 12), (2.5, 12.2)], 8, 10.6); K.turn('glow', [(1.8, 12.2), (1.8, 13.6)], 8, 10.6); K.turn('bottle', [(2.4, 13.6), (0, 15.2)], 8, 10.6); flag(K, -10.5, 7, 0, 8.6, 'navy', 2.2); K.beam('white', (-12.3, 13, 0), (-8.7, 13, 0), .1); text(K, 'gold', 'AURORA', .9, 0, 5.9, 7.56) ; doors(K, 2.4, 2.7, 0, 3, 5, 'white', 2)
@part(.5)
def pierBay(K): # one of the twenty lengths of the pleasure pier, 13.7 x 16, its floor 5 m above the water
    for x in (-4.6, 4.6): [K.rod('ironDark', (x, -9, z), (x, 4.5, z), .32, n=6) for z in (-6.6, -2.2, 2.2, 6.6)]; [K.beam('ironDark', (x, .8, a), (x, 4, b), .16) for a, b in ((-6.6, -2.2), (2.2, -2.2), (2.2, 6.6))]; K.box('ironDark', x - .2, x + .2, 4, 4.6, -7.4, 7.4, drop='t')
    [K.box('ironDark', -6.85, 6.85, 4.1, 4.65, z - .15, z + .15, drop='tlr') for z in (-6.6, 0, 6.6)]; K.box('plank', -6.85, 6.85, 4.65, 5, -8, 8, drop='lr'); [K.box('bulbs', -6.85, 6.85, 4.5, 4.98, z, z + .04, drop='lrtb') for z in (-8.04, 8)]
    for s in PM: rail(K, (-6.85, s * 7.8), (6.85, s * 7.8), 5, 1, 'rail', 'white', w=.14); K.box('white', -.12, .12, 5, 6.2, s * 7.8 - .12, s * 7.8 + .12, drop='b'); K.rod('ironGreen', (0, 5, s * 7.2), (0, 8.6, s * 7.2), .12, .08, 6); globe(K, 0, 8.7, s * 7.2, .34); K('lampString', hose([(-6.85, 8.5, s * 7.2), (-3.4, 7.6, s * 7.2), (0, 8.5, s * 7.2)], .05, 3)); K('lampString', hose([(0, 8.5, s * 7.2), (3.4, 7.6, s * 7.2), (6.85, 8.5, s * 7.2)], .05, 3))
@part()
def pierBench(K): # double bench under a windbreak, 4 m, for the middle of the pier
    K.box('white', -2, 2, 0, 2, -.05, .05, drop='b'); [K.box('plank', -2, 2, .42, .5, *sorted((s * .1, s * .6))) for s in PM]; K.box('bottle', -2.2, 2.2, 2, 2.12, -.9, .9); [K.box('white', x - .05, x + .05, 0, .42, -.55, .55, drop='b') for x in (-1.8, 1.8)]
@part(1)
def pierhead(K): # the theatre at the end of the pier, 44 x 40 x 24
    piles(K, -20, 20, -18, 18, 4.6, 10, .4, 'ironDark'); deckOf(K, -22, 22, -20, 20, 5, t=.5); fence(K, -21.7, 21.7, -19.7, 19.7, 5, 1, 'rail', 'white', 11, w=.14); K.box('bulbs', -22, 22, 4.55, 4.95, 20, 20.05, drop='k'); K.box('bulbs', -22, 22, 4.55, 4.95, -20.05, -20, drop='f'); [K.box('bulbs', *sorted((s * 22, s * 22.05)), 4.55, 4.95, -20, 20) for s in PM]
    K.turn('fDeco', [(12, 5), (12, 13)], 16); K.turn('white', [(12.6, 12.6), (12.6, 13.6), (11, 13.8)], 16); K.turn('glass', [(10.4, 13.6), (10.4, 15.4)], 16); dome(K, 'copper', 10.8, 0, 15.2, 0, 5, 16, 'gold'); K.turn('bulbs', [(12.7, 12.9), (12.7, 13.4)], 16)
    for i in range(4):
        a = i * pi / 2 + pi / 4; x, z = cos(a) * 15.5, sin(a) * 15.5; K.turn('white', [(2.6, 5), (2.6, 13), (3, 13.2)], 8, x, 0, z); K.turn('glow', [(2.3, 13.2), (2.3, 14.6)], 8, x, 0, z); dome(K, 'copper', 2.7, x, 14.6, z, 2.8, 8)
        K.at(0, 0, 0, i * pi / 2, lambda: (K.box('white', -6, 6, 5, 11, 10, 15, drop='kb'), arched(K, 0, 5.2, 15, 5, 5.4, 'glow', 'white', n=7, key=0), K.prism('white', 'z', [(-6.4, 11), (6.4, 11), (0, 13.6)], 10, 15.4), [K.box('glow', s * 4.4 - .8, s * 4.4 + .8, 6.2, 9.4, 15, 15.05, drop='kb') for s in PM]))
@part(.5)
def baths(K): # sea baths on piles, 46 x 20 x 12: two rows of cabins, a round saloon
    piles(K, -22, 22, -9, 9, 2.6, 9); deckOf(K, -23, 23, -10, 10, 3); fence(K, -22.7, 22.7, -9.7, 9.7, 3, 1, 'rail', 'white', 7.5, w=.14); K.turn('fDeco', [(6.4, 3), (6.4, 7)], 12); K.turn('white', [(7.4, 6.8), (7.4, 7.3), (5, 7.5)], 12); K.turn('glow', [(4.6, 7.4), (4.6, 8.6)], 12); dome(K, 'copper', 5, 0, 8.4, 0, 2, 12)
    for s in PM:
        K.box('white', *sorted((s * 8, s * 20)), 3, 5.8, -3, 3, drop='b'); gable(K, 'awning', *sorted((s * 8, s * 20)), -3, 3, 5.8, 1.5, .6, 'white')
        for i in range(6): [K.box(('navy', 'burgundy')[i % 2], s * (9 + i * 2) - .6, s * (9 + i * 2) + .6, 3.1, 5.1, *sorted((z, z + z * .02)), drop='b') for z in PM for z in (z * 3,)]
        steps(K, 3, s * 20, 3, 10, 7, .5, .3, 'plank'); globe(K, s * 22.7, 4.4, 9.7, .3)
@part()
def gangway(K): # 4 m of a footbridge on piles, 4 m wide, floor at 2 m: repeated along x
    [K.rod('woodDark', (0, -7, z), (0, 1.9, z), .22, n=5) for z in (-1.6, 1.6)]; K.beam('woodDark', (0, 1.55, -2), (0, 1.55, 2), .25, .3, 3); K.box('plank', -2, 2, 1.75, 2, -2, 2, drop='lr'); [(rail(K, (-2, z), (2, z), 2, 1, 'rail', 'white', w=.12), K.box('white', -.08, .08, 2, 3.1, z - .08, z + .08, drop='b')) for z in (-1.9, 1.9)]; globe(K, 0, 3.15, 1.9, .2)
@part(.6)
def bandstand(K): # 28 x 28 x 15, dome of glass
    K.turn('stone', [(13.6, -2), (13.6, .5), (12.9, .5), (12.9, 1), (12.2, 1), (12.2, 1.5), (0, 1.5)], 16); cols(K, [(cos(a) * 9.6, sin(a) * 9.6) for a in ((i + .5) / 8 * TAU for i in range(8))], 1.5, 5.6, .36, 'gold'); curb(K, 'white', 8.8, 10.6, 7.1, 8.1, 16); K.turn('bulbs', [(10.65, 7.3), (10.65, 7.8)], 16); dome(K, 'glass', 9.6, 0, 8, 0, 4.6, 16, 'gold'); K.turn('glow', [(9, 7.2), (0, 7.3)], 16)
    for i in range(8):
        a, b = (i + .5) / 8 * TAU, (i + 1.5) / 8 * TAU; c = (a + b) / 2; i % 4 and rail(K, (cos(a) * 11.6, sin(a) * 11.6), (cos(b) * 11.6, sin(b) * 11.6), 1.5, .95, 'rail', 'gold', w=.14); K.at(cos(c) * 9.3, 8.1, sin(c) * 9.3, -c + pi / 2, lambda: fan(K, 1.8, 0, 0, .9, 5, deep=.15))
    for i in range(7): a = pi + (i - 3) * .42; K.box('woodDark', cos(a) * 5 - .25, cos(a) * 5 + .25, 1.5, 1.95, sin(a) * 5 - .25, sin(a) * 5 + .25, drop='b'); K.beam('black', (cos(a) * 4, 1.5, sin(a) * 4), (cos(a) * 4, 2.5, sin(a) * 4), .05); K.box('white', cos(a) * 4 - .25, cos(a) * 4 + .25, 2.4, 2.8, sin(a) * 4 - .03, sin(a) * 4 + .03)
@part()
def lighthouse(K): # on its rock, 16 x 16 x 34
    K('rock', outcropped()); K.turn('stone', [(5, 2), (5, 5), (4, 5.2)], 12); K.turn('white', [(3.4, 5), (2.9, 10.6)], 12); K.turn('burgundy', [(2.9, 10.6), (2.5, 15.6)], 12); K.turn('white', [(2.5, 15.6), (2.15, 20.6)], 12); K.turn('burgundy', [(2.15, 20.6), (1.9, 25)], 12); K.turn('white', [(1.9, 25), (3.1, 26), (3.1, 26.5), (1.4, 26.5)], 12); K.turn('rail', [(3, 26.5), (3, 27.5)], 12); K.turn('lamp', [(1.5, 26.6), (1.5, 29.8)], 8); [K.beam('ironDark', (cos(a) * 1.55, 26.5, sin(a) * 1.55), (cos(a) * 1.55, 29.9, sin(a) * 1.55), .1) for a in (i / 8 * TAU for i in range(8))]; dome(K, 'copper', 1.9, 0, 29.7, 0, 1.8, 8); K.box('white', 2, 7, 5, 8, -2.5, 2.5, drop='b'); gable(K, 'slate', 2, 7, -2.5, 2.5, 8, 1.8, .3, 'white'); [K.box('glow', 3.3 + i * 2, 4.1 + i * 2, 6, 7.2, 2.5, 2.55) for i in (0, 1)]; [K.box('glow', -.3, .3, y, y + .9, r, r + .1) for y, r in ((9, 2.95), (14, 2.55), (19, 2.2))]
def outcropped():
    bm = blob(8, (1, .62, .95), (0, .4, 0), .5, .25, 4, 2)
    for v in bm.verts: v.co.y = max(-6, min(5.1, v.co.y))
    return bm
def hull(K, zone, L, B, D, draft=1.5, sheer=1, low=None, n=9, stern=.55, deck='plank', rise=0, flare=.82, rim=None, bow=1.0): # a hull along x, the bow at +x: D = height of the deck amidships over the water, rise = more at the bow
    R = []; X = []
    for i in range(n + 1):
        t = i / n; x = -L / 2 + t * L; w = B / 2 * (1 - max(0, (t - .62) / .38) ** 2.1 * .985) * (1 - max(0, (.16 - t) / .16) ** 2 * (1 - stern)); y = D + sheer * (max(0, t - .5) * 2) ** 2 + rise * (t > .8) + sheer * .4 * max(0, .25 - t) * 4; X.append((x, w, y))
        R.append([(x + o * (t ** 6) * bow, h, z) for h, z, o in ((y, w, 0), (0, w * flare, -L * .03), (-draft, w * .5, -L * .06), (-draft, -w * .5, -L * .06), (0, -w * flare, -L * .03), (y, -w, 0))])
    if low: # the underwater colour, up to 0.5 m over the line
        cut = lambda r, k: [(r[1][0] + (r[0][0] - r[1][0]) * k, r[1][1] + (r[0][1] - r[1][1]) * k, r[1][2] + (r[0][2] - r[1][2]) * k), (r[4][0] + (r[5][0] - r[4][0]) * k, r[4][1] + (r[5][1] - r[4][1]) * k, r[4][2] + (r[5][2] - r[4][2]) * k)]
        Q = [(r, cut(r, .5 / max(.6, r[0][1]))) for r in R]; K(low, solid([[c[0], r[1], r[2], r[3], r[4], c[1]] for r, c in Q], 3))
        for (r, c), (s, e) in zip(Q, Q[1:]): K.sheet(zone, [c[0], e[0], s[0], r[0]]); K.sheet(zone, [r[5], s[5], e[1], c[1]])
        K.sheet(zone, [Q[0][1][1], Q[0][1][0], R[0][0], R[0][5]])
    else: K(zone, solid(R, 3))
    for a, b in zip(X, X[1:]): K.sheet(deck, [(a[0], a[2] + .02, a[1] * .985), (b[0], b[2] + .02, b[1] * .985), (b[0], b[2] + .02, -b[1] * .985), (a[0], a[2] + .02, -a[1] * .985)])
    if rim: [K(rim, hose([(x, y + .12, s * w) for x, w, y in X], .12, 4)) for s in PM]
    return X
@part(.5)
def ferry(K): # lit paddle ferry, 48 x 12 x 14
    hull(K, 'white', 48, 8, 2.2, 1.4, .8, 'hullRed'); K.box('white', -17, 13, 2.2, 4.6, -3.6, 3.6, drop='b'); K.box('plank', -19, 15, 4.6, 4.85, -4.3, 4.3); K.box('white', -12, 8, 4.85, 7.1, -2.8, 2.8, drop='b'); K.box('plank', -14, 11, 7.1, 7.3, -3.8, 3.8); [fence(K, -19, 15, -4.2, 4.2, 4.85, .9, 'rail', 'white', 0, w=.1), fence(K, -14, 11, -3.7, 3.7, 7.3, .9, 'rail', 'white', 0, w=.1)]
    for s in PM: K.prism('white', 'z', arc(4.2, -2, 1.2, 8, pi, 0), *sorted((s * 3.6, s * 6))); K.prism('gold', 'z', arc(4.3, -2, 1.2, 8, pi, 0) + arc(3.9, -2, 1.2, 8, 0, pi), *sorted((s * 5.9, s * 6.1))); K.at(-2, 1.4, s * 6.02, 0 if s > 0 else pi, lambda: fan(K, 3, 0, 0, 0, 9, deep=.06)); [K.box('glow', x - .7, x + .7, 3, 4.1, *sorted((s * 3.6, s * 3.65))) for x in (-15, -12.6, -10.2, 4, 6.4, 8.8, 11.2)]; [K.box('glow', x - .6, x + .6, 5.5, 6.6, *sorted((s * 2.8, s * 2.85))) for x in range(-11, 9, 2)]
    K.turn('black', [(1, 7.3), (1, 12.6)], 10, -2, sx=1.2); K.turn('burgundy', [(1.03, 9.4), (1.03, 11.4)], 10, -2, sx=1.2); K.box('white', 4.5, 8, 7.3, 9.3, -1.8, 1.8, drop='b'); K.box('glow', 8, 8.05, 8.1, 9, -1.5, 1.5); [K.rod('woodDark', (x, 2, 0), (x, 13.6, 0), .12, .07, 5) for x in (-19, 15)]; [K('lampString', hose([(a, 13.4, 0), ((a + b) / 2, h, 0), (b, 13.4, 0)], .07, 3)) for a, b, h in ((-19, 15, 12.9),)]; [K('lampString', hose([(x, 13.4, 0), (q, 4, 0)], .07, 3)) for x, q in ((-19, -23.4), (15, 22))]
def schooner(K, sails): # 34 x 8 x 26, two masts; the three yachts are this one stretched
    hull(K, 'white', 30, 6.6, 1.8, 1.2, 1.1, 'hullRed', stern=.4, rim='mahogany', bow=1.6); K.rod('wood', (13, 2.9, 0), (18.6, 4, 0), .2, .1, 5); [K.box('mahogany', a, b, 1.8, 2.7, -1.4, 1.4, drop='b') for a, b in ((-7, -2.5), (1, 5.5))]; [K.box('glow', a + .4 + i * 1.3, a + 1.1 + i * 1.3, 2.05, 2.5, s * 1.4 - .03, s * 1.4 + .03) for a in (-7, 1) for i in range(3) for s in PM]
    for x, h in ((-4.6, 25.5), (6, 22)): K.rod('wood', (x, 1.5, 0), (x - .6, h, 0), .24, .1, 6); K.beam('wood', (x, 3.6, 0), (x - (8.4 if x < 0 else 8.6), 3.9, 0), .2); K.beam('wood', (x - .4, h * .66, 0), (x - 5.4, h * .82, 0), .16); [K.rod('ironDark', (x - .5, h * .84, 0), (x - .8, 2, s * 3), .035, n=3) for s in PM]
    K.rod('ironDark', (5.5, 21.6, 0), (18.4, 4, 0), .035, n=3); K.rod('ironDark', (-5.1, 25.2, 0), (5.5, 21.8, 0), .035, n=3); K('lampString', hose([(-15, 3, 0), (-5.2, 25, 0), (5.4, 21.9, 0), (18.4, 4.1, 0)], .07, 3))
    if sails:
        for x, h in ((-4.6, 25.5), (6, 22)): K.sheet('sail', [(x - .2, 4, .1), (x - 8.2, 4.2, .1), (x - 6.6, h * .5, .8), (x - 5.3, h * .82, .1), (x - .4, h * .66, .1)], 1)
        K.sheet('sail', [(17.6, 4.6, 0), (7.2, 5, .5), (5.9, 19, 0)], 1)
    else:
        for x in (-4.6, 6): K('sail', blob(.5, (8, .7, .8), (x - 4.3, 4.3, 0), .2, 1, x, 1))
@part(.5)
def yacht(K): schooner(K, 0)
@part(.5)
def yachtSails(K): schooner(K, 1)
@part()
def launch(K): # mahogany launch, 8 m
    hull(K, 'mahogany', 8, 2.3, .8, .5, .35, None, 7, .75, 'mahogany', rim='gold'); K.box('cream', -2.6, .6, .8, 1.1, -.8, .8, drop='b'); [K.box('cognac', x, x + .5, 1.0, 1.5, -.75, .75, drop='b') for x in (-2.6, -.9)]; K.sheet('pane', [(.8, .95, .9), (.8, .95, -.9), (.45, 1.6, -.8), (.45, 1.6, .8)], 1); K.beam('gold', (.45, 1.6, -.85), (.45, 1.6, .85), .07); K.turn('lampRed', [(.07, 0), (0, .12)], 5, 3.4, 1.15, 0); K.turn('ironDark', [(.12, -.2), (.12, 0)], 5, 2, 1, 0)
@part()
def launchMooring(K): # their landing stage, 40 x 14: a spine and three fingers, six posts
    K.box('plank', -20, 20, .5, .8, -1, 1); [K.box('plank', x - .6, x + .6, .5, .78, -7, 7) for x in (-13, 0, 13)]; [K.rod('woodDark', (x, -6, z), (x, 2.2, z), .2, n=6) for x in (-13, 0, 13) for z in (-6.8, 6.8)]; [K.turn('white', [(.24, 2.2), (0, 2.5)], 6, x, 0, z) for x in (-13, 0, 13) for z in (-6.8, 6.8)]; [lantern(K, x, .8, 0, 1) for x in (-19, -6.5, 6.5, 19)]
@part()
def floatstage(K): # barge of the fireworks, 34 x 18 x 10
    K.box('hull', -17, 17, -1.2, 1.6, -9, 9, drop='b'); K.box('plank', -16.6, 16.6, 1.6, 1.75, -8.6, 8.6, drop='b'); K.box('bulbs', -17, 17, .7, 1.3, 9, 9.05, drop='k'); K.box('bulbs', -17, 17, .7, 1.3, -9.05, -9, drop='f'); fence(K, -16.6, 16.6, -8.6, 8.6, 1.75, .9, 'rail', 'gold', 0, 'kf', .1)
    for s in PM: K.box('burgundy', s * 11 - 3.4, s * 11 + 3.4, 1.75, 2.6, -4, 4, drop='b'); [K.rod('ironDark', (s * 11 + a * 1.5, 2.6, b * 1.6), (s * 11 + a * 1.8, 4.4, b * 1.9), .28, n=7, caps=2) for a in (-1.5, -.5, .5, 1.5) for b in (-1.5, -.5, .5, 1.5)]
    fan(K, 5.6, 0, 2.6, -.4, 13, deep=.8); K.box('gold', -5.8, 5.8, 1.75, 2.6, -1, 1, drop='b'); [pylon(K, x, 1.75, z, 5, .8) for x in (-15.8, 15.8) for z in (-7.8, 7.8)]
@part()
def kioskA(K): # 8 x 4 x 5, octagonal tea kiosk under a copper cap, its shutter open on +z
    K.turn('bottle', [(1.9, -1), (1.9, 1.1)], 8, ph=pi / 8, sx=1.8); K.turn('glow', [(1.75, 1.1), (1.75, 2.7)], 8, ph=pi / 8, sx=1.8); [K.box('gold', x - .07, x + .07, 1.1, 2.8, z - .07, z + .07) for x, z in ((s * 1.9 * cos(a) * 1.8, 1.9 * sin(a)) for s in PM for a in (pi / 8, 3 * pi / 8, -pi / 8, -3 * pi / 8))]; K.turn('gold', [(2.3, 2.7), (2.3, 2.9)], 8, ph=pi / 8, sx=1.75); K.turn('copper', [(2.2, 2.9), (1.4, 3.6), (.5, 4), (0, 4.9)], 8, ph=pi / 8, sx=1.7); K.box('stone', -2, 2, 1.05, 1.2, 1.6, 2.3); K.box('bulbs', -3.2, 3.2, 2.72, 2.9, 2.14, 2.2)
@part()
def kioskB(K): # 8 x 4 x 5, streamlined newsstand with rounded ends and a striped awning
    K.box('cream', -2.6, 2.6, -1, 1.1, -1.5, 1.3, drop='b'); [K.turn('cream', [(1.4, -1), (1.4, 1.1)], 8, s * 2.6, 0, -.1) for s in PM]; K.box('shopB', -2.6, 2.6, 1.1, 2.7, -1.4, 1.2, drop='bt'); [K.turn('glow', [(1.3, 1.1), (1.3, 2.7)], 8, s * 2.6, 0, -.1) for s in PM]; K.box('cream', -2.6, 2.6, 2.7, 3.4, -1.7, 1.5); [K.turn('cream', [(1.6, 2.7), (1.6, 3.4), (0, 3.5)], 8, s * 2.6, 0, -.1) for s in PM]; K.box('gold', -2.6, 2.6, 3.0, 3.1, 1.5, 1.56, drop='k'); K.prism('awning', 'x', [(1.5, 2.9), (1.5, 2.8), (2.4, 2.3), (2.4, 2.4)], -2.5, 2.5); fan(K, 1.4, 0, 3.4, -.2, 7, deep=.2)
    for i in range(5): K.box(('burgundy', 'navy', 'white', 'bottle', 'gold')[i], -2.2 + i * .95, -1.5 + i * .95, .3, 1, 1.3, 1.36, drop='k')

# ---------- S03, the ocean terminal, the harbour, the bridge ----------
def nave(K, x0, x1, z0, z1, y, h, zone, n=8, ribs='gold', m=5, w=.32): # a glass vault along x
    c, r = (z0 + z1) / 2, (z1 - z0) / 2; P = arc(r, c, y, n, pi, 0, h)
    for (a, b), (d, e) in zip(P, P[1:]): K.sheet(zone, [(x0, b, a), (x0, e, d), (x1, e, d), (x1, b, a)])
    for i in range(m + 1): x = x0 + (x1 - x0) * i / m; K(ribs, hose([(x, y + (b - y) * 1.015, c + (a - c) * 1.01) for a, b in P], w, 4))
@part(1)
def terminal(K): # ocean terminal, 168 x 50 x 34: a nave behind a great lit arch, two stepped towers, long wings, the canopy of the cabs
    for s in PM:
        mass(K, 'fDeco', 56, 36, 0, 12, s * 56, -3, rb=8, rw=1.4, rd=.7, ph=1.2); K.box('stoneDark', *sorted((s * 28, s * 84.3)), -3, 1, -21.4, 15.5, drop='bt'); [K.box('glass', s * (36 + i * 8) - 2.4, s * (36 + i * 8) + 2.4, 1.4, 4.6, 15, 15.06, drop='kb') for i in range(6)]; K.box('bulbs', *sorted((s * 28, s * 84)), 11.6, 12.3, 15.3, 15.35, drop='kb')
        x = s * 23; K.box('stoneDark', x - 5.4, x + 5.4, -3, 2, 6, 19.4, drop='b'); [K.box('pier', x - w, x + w, a, b, 12.6 - d, 12.6 + d, drop='b' if a else 'bt') for w, d, a, b in ((4.8, 6.2, 2, 22), (3.7, 5, 22, 27.5), (2.5, 3.6, 27.5, 31))]; [K.box('flood', x + k * 2 - .5, x + k * 2 + .5, 5, 25 - abs(k) * 2.5, 18.8, 19.4, drop='kb') for k in (-1, 0, 1)]; [K.box('gold', x + k * 2 - .65, x + k * 2 + .65, 25 - abs(k) * 2.5, 25.7 - abs(k) * 2.5, 18.7, 19.5) for k in (-1, 0, 1)]; K.turn('flood', [(2, 31), (1.3, 33.2)], 8, x, 0, 12.6); K.turn('gold', [(1.5, 33.2), (0, 34)], 8, x, 0, 12.6)
        figure(K, s * 15.8, 7.4, 17.6, 9.5, 'gold', 0, 0, 1); K.box('stone', s * 15.8 - 1.3, s * 15.8 + 1.3, 0, 7.4, 16, 19, drop='kb')
    K.box('stone', -18.2, 18.2, -3, 24, -21, 16, drop='bt'); K.sheet('roofFlat', [(-18.2, 20, 16), (18.2, 20, 16), (18.2, 20, -21), (-18.2, 20, -21)]); arched(K, 0, 6.4, 16, 25, 15.6, n=12, out=1, key=0); fan(K, 8.6, 0, 20.4, 16.2, 13, deep=.7, r0=.15); [K.box('stone', -18.2 + i, 18.2 - i, 24 + i * .55, 24.6 + i * .55, 8, 16.5 - i * .3, drop='b') for i in range(0, 9, 3)]
    nave(K, -28, 28, -20, 8, 12, 12, 'glassRoof', 8, 'copper', 7); [K.sheet('glass', [(s * 28, b, a) for a, b in arc(14, -6, 12, 8, pi, 0, 12)][::s]) for s in PM]
    canopy(K, 30, 7.6, 5, 0, 16, 1); [K.turn('gold', [(3.8, 5.1), (3.8, 6.2), (0, 6.3)], 12, s * 15, 0, 19.8) for s in PM]; doors(K, 22, 4.6, 0, .2, 16, n=8); text(K, 'lamp', 'BELLAMY LINE', 1.5, 0, 6.3, 23.5, .1); K.box('floorStone', -20, 20, -2, .2, 15.5, 24.6, drop='bk'); [flag(K, s * x, 13, 13, 7, z) for s in PM for x, z in ((40, 'navy'), (64, 'burgundy'))]
@part()
def bridgePassenger(K): # the covered gangway from the terminal to the ship, 4 m long along x, its floor at 0
    K.box('ironGreen', -2, 2, -.4, 0, -1.7, 1.7, drop='lr'); [K.box('glass', -2, 2, .9, 2.4, *sorted((s * 1.6, s * 1.64)), drop='lrtb') for s in PM]; [K.box('ironGreen', -2, 2, a, b, s * 1.6 - .1, s * 1.6 + .1, drop='lr') for s in PM for a, b in ((0, .9), (2.4, 2.7))]; [K.box('ironGreen', x - .1, x + .1, 0, 2.7, s * 1.7 - .1, s * 1.7 + .1, drop='b') for s in PM for x in (-1.9,)]; K.prism('copper', 'x', [(-2, 2.7), (2, 2.7), (0, 3.4)], -2, 2, caps=0)
@part(1)
def liner(K): # SS Etoile d'Orno: hull 205 x 28 x 36 to the top deck, bow at +x; three raked funnels to 52 m, masts to 60 m
    hull(K, 'hull', 198, 28, 14, 3, 3.4, 'hullRed', 14, .5, 'plank', 0, .94, None, 4)
    for i in range(44): # portholes, two rows
        x = -84 + i * 3.7; t = (x + 99) / 198; w = 14 * (1 - max(0, (t - .62) / .38) ** 2.1 * .985) * (1 - max(0, (.16 - t) / .16) ** 2 * .5)
        for y, k in ((6.4, .967), (10.2, .985)): [K.sheet('lamp', [(x - .42, y - .42, s * (w * k + .12)), (x + .42, y - .42, s * (w * k + .12)), (x + .42, y + .42, s * (w * k + .12)), (x - .42, y + .42, s * (w * k + .12))][::s]) for s in PM] if x < 62 and not london.LOW else None
    [K.box('lampString', -84, 60, y - .25, y + .25, s * 13.8 - .05, s * 13.8 + .05) for y in (6.4, 10.2) for s in PM] if london.LOW else None
    D = [(-78, 62, 13.4, 14.6, 17.4), (-72, 56, 13, 17.7, 20.6), (-64, 52, 12.2, 20.9, 23.8), (-54, 47, 10.6, 24.1, 27)] # a deck: from, to, half width, foot, top
    for a, b, w, y0, y1 in D:
        K.box('white', a, b, y0 - .5, y1, -w + 1.8, w - 1.8, drop='b'); K.turn('white', [(w - 1.8, y0 - .5), (w - 1.8, y1)], 10, b - .2, 0, 0, sx=.55); K.box('plank', a - 1, b + 1, y1, y1 + .3, -w, w); K.turn('plank', [(w, y1), (w, y1 + .3), (0, y1 + .31)], 12, b, 0, 0, sx=.55)
        for s in PM: K.box('deckLights', a + 1, b - 1, y0 + .5, y1 - .3, *sorted((s * (w - 1.8), s * (w - 1.74))), drop='lrtb'); rail(K, (a, s * (w - .1)), (b, s * (w - .1)), y0 - .2 if y0 > 15 else y0 + .3, 1, 'rail', 'white', w=.12); [K.box('white', x - .1, x + .1, y0 - .2, y1, s * w - .1 - .1, s * w - .1 + .1, drop='tb') for x in range(a + 2, b, 8)] if not london.LOW else None
    K.box('white', 38, 46, 27.2, 30.6, -9, 9, drop='b'); K.box('glow', 46, 46.1, 28.6, 29.8, -8.6, 8.6, drop='l'); K.box('white', 39, 43, 27.4, 29.2, -14.6, 14.6); K.box('plank', 37, 46.6, 30.6, 30.8, -9.4, 9.4); K.box('white', -50, 36, 27, 29.4, -6.5, 6.5, drop='b')
    for i, x in enumerate((22, -6, -34)): L = lambda y: x - (y - 29) * .13; K(('funnel'), solid([[(L(y) + cos(a) * r * 1.25, y, sin(a) * r) for a in (j / 14 * TAU for j in range(14))] for y, r in ((29, 4), (46, 3.9))], 0)); K('black', solid([[(L(y) + cos(a) * r * 1.25, y, sin(a) * r) for a in (j / 14 * TAU for j in range(14))] for y, r in ((46, 3.95), (52, 3.9))], 0)); K.turn('dark', [(3.8, 51.4), (0, 51.5)], 14, L(51.5), sx=1.25); K.turn('white', [(4.5, 29), (4.5, 30.4), (4, 30.6)], 12, x, sx=1.25); [K.rod('ironDark', (L(50), 50, s * 3.8), (x - 9, 29, s * 7), .06, n=3) for s in PM]; K.rod('gold', (L(44) + 5, 42, 0), (L(44) + 5, 47, 0), .18, n=5)
    for s in PM: [(K('white', blob(1, (4.2, 1, 1.25), (x, 29.4, s * 11.2), sub=1)), K.box('woodDark', x - 3.6, x + 3.6, 29.7, 30.3, s * 11.2 - .9, s * 11.2 + .9), [K.beam('white', (x + q * 3, 27.3, s * 9.8), (x + q * 3, 31, s * 11.8), .22) for q in PM]) for x in range(-48, 34, 11)]
    for x, h in ((74, 60), (-82, 54)): K.rod('wood', (x, 14, 0), (x - 3, h, 0), .55, .2, 6); [K.rod('ironDark', (x - 2.8, h - 6, 0), (x - 8, 15, s * 9), .07, n=3) for s in PM]; x > 0 and K.turn('white', [(1, 0), (1, 1.6)], 6, x - 1.4, 38, 0)
    K('lampString', hose([(100, 18.4, 0), (71, 59.6, 0), (19, 53.4, 0), (-37, 53.4, 0), (-85, 53.6, 0), (-98, 16, 0)], .14, 3)); K.beam('woodDark', (66, 15, 0), (58, 30, 5), .3); K.beam('woodDark', (-74, 15, 0), (-66, 27, 5), .3); [K.box('white', x - 3, x + 3, 15, 16.6, -2.6, 2.6, drop='b') for x in (82, -86)]
    for s in PM: K.at(88.5, 11.5, s * 7.2, (0 if s > 0 else pi) + s * .47, lambda: text(K, 'gold', "ÉTOILE D'ORNO", 1.5, 0, 0, 0, .05))
@part()
def cabrank(K): # clock kiosk of the cab rank, 22 x 22 x 12
    K.turn('stone', [(11, -2), (11, .25), (0, .26)], 24); K.turn('bottle', [(2.6, .25), (2.6, 3.6)], 8, ph=pi / 8); [K.at(0, 0, 0, i * pi / 2, lambda: (K.box('glow', -.9, .9, .6, 3, 2.4, 2.46, drop='kb'), K.prism('dial', 'z', disc(1.25, 0, 8.3, 14), 1.35, 1.42, caps=2), K.prism('gold', 'z', disc(1.5, 0, 8.3, 14), 1.2, 1.34, caps=2), K.beam('black', (0, 8.3, 1.46), (.1, 9.2, 1.46), .1), K.beam('black', (0, 8.3, 1.46), (.7, 8.1, 1.46), .12), fan(K, 2, 0, 9.6, .8, 7, deep=.2), K.sheet('glow', [(-1.4, 4.1, 0), (1.4, 4.1, 0), (4, 3.9, 6.4), (-4, 3.9, 6.4)][::-1]))) for i in range(4)]
    K.turn('gold', [(7, 3.8), (7, 4)], 16); K.turn('bulbs', [(6.9, 4), (6.9, 4.6)], 16); K.turn('gold', [(7.1, 4.6), (7.1, 4.8), (2, 5.2), (1.5, 6.6), (1.2, 7), (1.2, 9.8), (.5, 10.6), (.1, 11.4), (0, 12)], 16); [K.rod('gold', (cos(a) * 6.2, .25, sin(a) * 6.2), (cos(a) * 6.2, 3.9, sin(a) * 6.2), .12, n=6) for a in (i / 8 * TAU for i in range(8))]
    for i in range(6): a = i / 6 * TAU + .3; K.rod('ironGreen', (cos(a) * 10, .2, sin(a) * 10), (cos(a) * 10, 4.2, sin(a) * 10), .12, .08, 6); globe(K, cos(a) * 10, 4.3, sin(a) * 10, .34); K.turn('stone', [(.9, .2), (1.1, .9), (.9, .9)], 8, cos(a + .5) * 9.4, 0, sin(a + .5) * 9.4); K('hedge', blob(.9, (1, .9, 1), (cos(a + .5) * 9.4, 1.4, sin(a + .5) * 9.4), .2, 2, i, 1))
def saw(K, x0, x1, z0, z1, y, h, n, wall, roof='slate', lit='glass'): # sawtooth roof, its glass towards -x
    s = (x1 - x0) / n
    for i in range(n): a = x0 + i * s; K.prism(wall, 'z', [(a, y), (a + s, y), (a + s * .16, y + h), (a, y + h)], z0, z1); K.sheet(lit, [(a - .03, y + .5, z0 + .6), (a - .03, y + .5, z1 - .6), (a - .03, y + h - .3, z1 - .6), (a - .03, y + h - .3, z0 + .6)]); K.sheet(roof, [(a + s * .16, y + h + .05, z1 + .3), (a + s, y + .1, z1 + .3), (a + s, y + .1, z0 - .3), (a + s * .16, y + h + .05, z0 - .3)]); K.box('iron', a - .1, a + s * .18, y + h, y + h + .2, z0 - .3, z1 + .3)
@part(.8)
def warehouse(K): # baggage hall, 100 x 36 x 14, its name painted on the front
    K.box('fShed', -48, 48, 0, 9.2, -16, 14, drop='bt'); K.box('stoneDark', -48.3, 48.3, -3, 1.1, -16.3, 14.3, drop='bt'); saw(K, -48, 48, -16, 14, 9.2, 4.4, 8, 'brick'); [K.box('brickDark', x - .7, x + .7, 0, 10, 14, 14.6, drop='kb') for x in range(-48, 49, 12)]; K.box('plank', -49, 49, .8, 1.2, 14, 18); [K.box('woodDark', x - .3, x + .3, -3, .8, 17, 17.6) for x in range(-48, 49, 12)]
    K.box('cream', -23, 23, 9.6, 12.8, 14.3, 14.7, drop='k'); text(K, 'burgundy', 'BAGAGES', 2.2, 0, 10.1, 14.72); K.prism('ironGreen', 'x', [(14, 6.6), (14, 6.3), (18, 5.5), (18, 5.8)], -48, 48); [K.beam('ironDark', (x, 7.6, 14.5), (x, 5.8, 17.8), .12) for x in range(-48, 49, 12)]
    for i in range(8): x = -42 + i * 12; K.box('glass' if i % 3 else 'bottle', x - 2.2, x + 2.2, 1.2, 5.2, 14, 14.05, drop='kb'); i % 3 and K.box('bottle', x + 2.2, x + 4.6, 1.2, 5.2, 14.05, 14.3); K.turn('lamp', [(.3, 0), (0, .2)], 6, x, 5.3, 16.6); K.turn('ironGreen', [(.6, .1), (.12, .5)], 6, x, 5.3, 16.6)
@part(.8)
def coldstore(K): # cold store, 46 x 24 x 12: nearly blind, piers, a lift head, an ammonia plant on the roof
    K.box('brick', -23, 23, -3, 9.4, -11, 10, drop='bt'); K.sheet('roofFlat', [(-23, 9, 10), (23, 9, 10), (23, 9, -11), (-23, 9, -11)]); [K.box('brickDark', x - .6, x + .6, -3, 9, 10, 10.6, drop='kb') for x in range(-22, 23, 11)]; K.box('stone', -23.3, 23.3, 8.9, 9.8, -11.3, 10.4, drop='b'); K.box('brickDark', -6, 0, 9.4, 12, -6, 0, drop='b'); [K.turn('iron', [(1.5, 9.8), (1.5, 11.6), (0, 11.9)], 10, x, 0, -5) for x in (6, 10)]; K.box('plank', -23, 23, 0, 1.2, 10, 12, drop='k')
    for x in (-16.5, -5.5, 5.5, 16.5): K.box('wood', x - 1.6, x + 1.6, 1.2, 4, 10, 10.15, drop='kb'); K.box('iron', x - 1.7, x + 1.7, 2.4, 2.6, 10.1, 10.25); K.box('glow', x - .7, x + .7, 6, 7, 10, 10.05, drop='kb'); K.turn('lamp', [(.25, 0), (0, .2)], 6, x, 4.6, 10.9)
    text(K, 'white', 'GLACE', 1.6, 0, 7.1, 10.66)
@part(.8)
def customs(K): # customs house, 56 x 26 x 17
    mass(K, 'fIvory', 48, 20, 1, 13, 0, -2, ph=1); K.box('stoneDark', -24.4, 24.4, -4, 1, -12.4, 8.5, drop='bt'); K.box('stone', -10, 10, -4, 13, 8, 11, drop='kb'); cols(K, [(x, 12.2) for x in (-9, -5.4, -1.8, 1.8, 5.4, 9)], 1, 9.6, .62); K.box('stone', -10.6, 10.6, 10.6, 12.6, 8, 13.1); K.prism('stone', 'z', [(-10.9, 12.6), (10.9, 12.6), (0, 16)], 8, 13.1); K.prism('clock', 'z', disc(1.1, 0, 13.9, 12), 13.1, 13.16, caps=2); text(K, 'lamp', 'DOUANES', 1.1, 0, 11, 13.14); doors(K, 4, 5, 0, 1, 11, n=3); [K.box('glass', x - 1, x + 1, 2, 5, 11, 11.05, drop='kb') for x in (-7, 7)]; steps(K, 22, 0, 1, 13, 4, .3, .45)
    hip(K, 'copper', -24, 24, -12, 8, 14, 2.6, 7, 8, -1.2); [lantern(K, s * 11.4, 1, 12.6, 1.4) for s in PM]
@part(.5)
def crane(K): # quay crane, 12 x 12 x 34, its jib over +x
    for x in (-5, 5): [K.beam('iron', (x, 0, z), (x * .5, 11, z * .5), .6) for z in (-5, 5)]; K.beam('iron', (x, .6, -5.4), (x, .6, 5.4), .8, .9, 3); [K.turn('ironDark', [(.5, 0), (.5, .5)], 8, x, .1, z) for z in (-4, 4)]; K.beam('iron', (x * .8, 4.5, -4), (x * .8, 4.5, 4), .3)
    [K.beam('iron', (-4, 4.5, z), (4, 4.5, z), .3) for z in (-4, 4)]; K.turn('ironDark', [(3.2, 11), (3.2, 11.7)], 12); K.box('iron', -5, 2.4, 11.7, 15.4, -2, 2, drop='b'); K.box('glow', 2.4, 2.45, 13, 14.8, -1.6, 1.6, drop='l'); [K.box('glow', .4, 2, 13, 14.8, s * 2 - .04, s * 2 + .04) for s in PM]; K.prism('ironDark', 'x', [(-2.3, 15.4), (2.3, 15.4), (0, 16.6)], -5.2, 2.6); K.box('ironDark', -6.6, -5, 11.9, 14.6, -1.8, 1.8)
    A, B = (1.6, 12.6), (11.6, 33)
    for s in PM: K.beam('iron', (A[0], A[1], s * 1.3), (B[0], B[1], s * .35), .36); K.beam('iron', (A[0] - 1.2, A[1] + 4.4, s * 1), (B[0] - .9, B[1] + .4, s * .3), .28)
    for i in range(7):
        t, u = i / 7, (i + 1) / 7; P = lambda t, lo, s: ((A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, s * (1.3 - .95 * t)) if lo else (A[0] - 1.2 + (B[0] - A[0] + .3) * t, A[1] + 4.4 + (B[1] - A[1] - 4) * t, s * (1 - .7 * t))); [K.beam('iron', P(t, i % 2, s), P(u, 1 - i % 2, s), .18) for s in PM]; K.beam('iron', P(t, 1, 1), P(t, 1, -1), .18)
    K.rod('ironDark', (-4, 15.6, 0), (-3, 20, 0), .2, n=4); K.rod('ironDark', (-3, 20, 0), (10.8, 33.2, 0), .06, n=3); K.rod('ironDark', (11.4, 32.8, 0), (11.4, 10.6, 0), .05, n=3); K.box('wood', 10.3, 12.5, 8, 9.6, -1.1, 1.1); [K.beam('rope', (11.4, 10.6, 0), (11.4 + s, 9.6, q), .05) for s in PM for q in PM]; K('lampRed', blob(.25, (1, 1, 1), (11.6, 33.5, 0), sub=1))
@part(1)
def grain(K): # grain elevator, 90 x 30 x 30
    for i in range(9): [K.turn('concrete', [(4.6, -3), (4.6, 20), (4.2, 20.3)], 10, -30 + i * 9, 0, z) for z in (-4.8, 4.8)]
    K.box('concrete', -36, 48, 20, 24, -6, 6, drop='b'); [K.box('glow', x - .9, x + .9, 21.2, 22.8, 6, 6.05, drop='kb') for x in range(-32, 48, 4)]; K.box('fShed', -45, -34, 0, 27, -8, 8, drop='bt'); K.box('concrete', -45.4, -33.6, 26.6, 27.4, -8.4, 8.4); K.box('concrete', -42, -37, 27.4, 30, -3, 3, drop='b'); K.box('brick', -30, 40, -3, 5, 9, 14, drop='b'); K.prism('iron', 'x', [(8.6, 5.8), (8.6, 5.5), (14.6, 4.8), (14.6, 5.1)], -30.5, 40.5); [K.box('woodDark', x - 1.5, x + 1.5, .6, 3.8, 14, 14.06, drop='kb') for x in range(-26, 40, 9)]; text(K, 'white', 'GRAINS BELLAMY', 3.2, 6, 12, 9.46); K.beam('iron', (-34, 22, 7.6), (-20, 6, 12), 1.4, 1.2, 3)
@part(.7)
def tracks(K): # 20 m of the freight yard along x, four tracks 8 m apart, 34 m wide, ties and ballast
    K.sheet('ballast', [(-10, .05, 17), (10, .05, 17), (10, .05, -17), (-10, .05, -17)])
    for z in (-12, -4, 4, 12): [K.box('ironDark', -10, 10, .22, .38, z + s * .75 - .06, z + s * .75 + .06, drop='lrb') for s in PM]; [K.box('woodDark', -9.5 + i * 1.25, -9 + i * 1.25, .05, .22, z - 1.3, z + 1.3, drop='b') for i in range(16)]
def bogie(K, x): K.box('ironDark', x - 1.5, x + 1.5, .45, .95, -.95, .95); [K(('ironDark'), rod((x + a, .48, s * .7), (x + a, .48, s * .86), .48, n=8, caps=3)) for a in (-.95, .95) for s in PM]
@part(.4)
def boatTrain(K): # a carriage of the boat train, 20 m, its wheels on y = 0
    bogie(K, -6.8); bogie(K, 6.8); K.box('navy', -9.8, 9.8, 1, 2.3, -1.45, 1.45); K.box('carWindows', -9.8, 9.8, 2.3, 3.2, -1.44, 1.44, drop='tb'); K.box('cream', -9.8, 9.8, 3.2, 3.5, -1.47, 1.47); K.prism('ironDark', 'x', arc(1.5, 0, 3.5, 6, pi, 0, .65), -9.9, 9.9); [K.box('gold', -9.8, 9.8, 2.2, 2.28, *sorted((s * 1.45, s * 1.48)), drop='lrtb') for s in PM]; [K.box('black', s * 9.8 - .15, s * 9.8 + .15, 1, 3.6, -.7, .7) for s in PM]
@part(.4)
def locomotive(K): # the engine of the boat train and its tender, 20 m, the smokebox at +x
    K('bottle', rod((-1.6, 2.6, 0), (7.4, 2.6, 0), .95, n=12)); K('black', rod((7.4, 2.6, 0), (9.2, 2.6, 0), 1, n=12, caps=3)); K.box('black', -4.2, 9.4, 1.15, 1.45, -1.3, 1.3); K.box('bottle', -4.4, -1.6, 1.4, 4, -1.4, 1.4, drop='l'); K.prism('black', 'x', arc(1.6, 0, 4, 5, pi, 0, .45), -5, -1.4); [K.box('glow', -3.6, -2.4, 2.7, 3.5, *sorted((s * 1.4, s * 1.43))) for s in PM]; K.turn('black', [(.36, 0), (.3, .8), (.42, 1)], 8, 8.4, 3.4, 0); K.turn('gold', [(.42, 0), (.42, .5), (0, .8)], 8, 4.4, 3.4, 0); K.turn('black', [(.35, 0), (.35, .4), (0, .6)], 8, 1.6, 3.4, 0)
    for s in PM: [K('ironRed', rod((x, .92, s * .72), (x, .92, s * .92), .92, n=12, caps=3)) for x in (-1.2, 1, 3.2)]; [K('ironRed', rod((x, .45, s * .72), (x, .45, s * .9), .45, n=8, caps=3)) for x in (5.8, 7.6)]; K.beam('iron', (-1.2, .75, s * 1), (5.6, .9, s * 1), .1, .18); K.box('black', 5, 7.2, .7, 1.4, *sorted((s * .95, s * 1.45)))
    K('lamp', rod((9.2, 3.5, 0), (9.4, 3.5, 0), .26, n=8, caps=3)); K.box('ironRed', 9.3, 9.5, .7, 1.2, -1.3, 1.3); K.box('bottle', -10.4, -4.9, 1.1, 3, -1.4, 1.4); K.box('coal', -9, -5, 3, 3.4, -1.1, 1.1, drop='b'); [K('ironRed', rod((x, .48, s * .7), (x, .48, s * .86), .48, n=8, caps=3)) for x in (-9.2, -7.6, -6) for s in PM]
@part(.4)
def freightWagon(K): # covered van, 9 m
    K.box('woodRed', -4.4, 4.4, 1, 3.4, -1.35, 1.35); K.prism('iron', 'x', arc(1.45, 0, 3.4, 5, pi, 0, .45), -4.5, 4.5); [K.box('ironDark', -4.4, 4.4, .8, 1, s * 1.1 - .1, s * 1.1 + .1) for s in PM]; [K('ironDark', rod((x, .48, s * .7), (x, .48, s * .86), .48, n=8, caps=3)) for x in (-2.6, 2.6) for s in PM]; [K.box('woodDark', -1, 1, 1.1, 3.2, *sorted((s * 1.35, s * 1.42))) for s in PM]; [K.box('ironDark', x - .05, x + .05, 1, 3.4, s * 1.35 - .05, s * 1.35 + .05) for x in (-4.2, -2.6, 2.6, 4.2) for s in PM]
@part()
def yardLamp(K): # mast of the yard, 14 m, four reflectors
    [K.beam('iron', (a * .7, 0, b * .7), (a * .2, 13, b * .2), .12) for a in PM for b in PM]; [K.beam('iron', (a * (.7 - y * .038), y, .6 - y * .035), (-a * (.66 - y * .038), y + 2, .55 - y * .035), .07) for a in PM for y in (1, 4, 7, 10)]; K.box('iron', -1.4, 1.4, 13, 13.15, -.5, .5); [(K.turn('iron', [(.45, 0), (.15, .5)], 7, x, 12.5, .5), K.turn('lamp', [(.42, 0), (0, .05)][::-1], 7, x, 12.45, .5)) for x in (-1, 1)]
@part(.5)
def toll(K): # one toll house, 20 x 10 x 16: front to the road, its canopy and its raised barrier towards it
    K.box('stone', -6, 6, -6, 5.4, -5, 2.6, drop='b'); [K.box('stone', -6.3, 6.3, y, y + .5, -5.3, 2.9) for y in (4.9, 7.9)]; K.box('pier', -3, 3, 5.4, 12, -4, 2, drop='bt'); K.box('stone', -3.3, 3.3, 11.6, 12.4, -4.3, 2.3); fins(K, 4.4, 4.4, 12.4, 3, 0, -1, 2.2); [K.box('glow', x - .9, x + .9, 1.2, 3.6, 2.6, 2.66, drop='kb') for x in (-4.4, 4.4)]; doors(K, 2, 2.8, 0, .1, 2.6, n=2); canopy(K, 13, 2.2, 3.9, 0, 2.6, .5, stays=0); [K.box('flood', x - .4, x + .4, 5.8, 10.6, 2, 2.3, drop='kb') for x in (-1.5, 0, 1.5)]
    [K.box('stone', x - 2, x + 2, -6, 2.6, -2.5, 2.5, drop='b') for x in (-8, 8)]; [lantern(K, x, 2.6, 0, 1.8) for x in (-8, 8)]; K.box('ironDark', 6.6, 7.2, 0, 1.3, 3.4, 4, drop='b'); [K.beam(('white', 'lampRed')[i % 2], (6.9, 1.2 + i * 1.6, 3.7), (6.9, 1.2 + (i + 1) * 1.6, 3.7), .16) for i in range(5)]
@part(1)
def bridgeTower(K): # bridge tower, 12 x 40 x 74 over the road, x along it: a portal 27 x 12 m, granite down to the water 30 m below
    for s in PM:
        z = s * 16.75; K.box('stoneDark', -8, 8, -32, -12, z - 5.4, z + 5.4, drop='b'); K.box('stone', -6.4, 6.4, -12, .4, z - 3.6, z + 3.6, drop='b')
        for x0, w, a, b in ((6, 3.25, .4, 30), (5, 2.7, 30, 48), (4, 2.1, 48, 62), (2.8, 1.5, 62, 69)): K.box('pier', -x0, x0, a, b, z - w, z + w, drop='b'); K.box('stone', -x0 - .2, x0 + .2, b - .5, b + .3, z - w - .2, z + w + .2)
        for f in PM: [K.box('flood', f * 6 - (.3 if f < 0 else 0), f * 6 + (.3 if f > 0 else 0), 3, 26 - abs(k) * 4, z + k * 2 - .45, z + k * 2 + .45) for k in (-1, 0, 1)]; [K.box('flood', f * 5 - (.3 if f < 0 else 0), f * 5 + (.3 if f > 0 else 0), 31, 45 - abs(k) * 3, z + k * 1.6 - .4, z + k * 1.6 + .4) for k in (-1, 0, 1)]
        K.turn('flood', [(1.6, 69.3), (1.1, 72.4)], 8, 0, 0, z); K.turn('gold', [(1.3, 72.4), (.2, 73.4), (0, 74)], 8, 0, 0, z)
    for a, b, d in ((12, 17, 5), (40, 45, 4), (57, 60.5, 3)): K.box('stone', -d, d, a, b, -13.6, 13.6); [K.box('gold', f * d - .1, f * d + .1, a + .4, a + .8, -13.5, 13.5) for f in PM]
    K.box('bulbs', -5.05, 5.05, 12.1, 12.8, -13.5, 13.5, drop='tb'); K.box('stone', -4, 4, -3, -.6, -13.6, 13.6)
    for f in PM: K.at(0, 0, 0, f * pi / 2, lambda: (fan(K, 8, 0, 17, 4.1, 13, deep=.5), [K.beam('gold', (s * 1, 45, 3.4), (s * 11, 57, 2.6), .5) for s in PM], [K.prism('gold', 'z', [(s * 1.6 - 1.2, 13.6), (s * 1.6, 13.1), (s * 1.6 + 1.2, 13.6), (s * 1.6 + 1.2, 15.6), (s * 1.6 + .5, 15), (s * 1.6, 15.9), (s * 1.6 - .5, 15), (s * 1.6 - 1.2, 15.6)], 5, 5.3, caps=2) for s in PM]))
@part(.6)
def bridgeDeck(K): # 15 m of the deck, 30 m wide, its top 0.3 m under the road; footways at the edges, trusses below
    K.box('concrete', -7.5, 7.5, -.9, -.3, -13, 13, drop='lr')
    for s in PM:
        K.box('concrete', -7.5, 7.5, -.7, .05, *sorted((s * 13, s * 15)), drop='lr'); K.box('ironGreen', -7.5, 7.5, -1.5, -.7, s * 14.4 - .3, s * 14.4 + .3, drop='lr'); K.box('ironGreen', -7.5, 7.5, -4.6, -4, s * 14.4 - .3, s * 14.4 + .3, drop='lr'); [K.beam('ironGreen', (a, -1.4, s * 14.4), (b, -4.2, s * 14.4), .35) for a, b in ((-7.5, -3.75), (0, -3.75), (0, 3.75), (7.5, 3.75))]; [K.box('ironGreen', x - .2, x + .2, -4.2, -1.4, s * 14.4 - .2, s * 14.4 + .2, drop='tb') for x in (-7.3, 0)]
    for x in (-7.3, 0): K.box('ironGreen', x - .2, x + .2, -2.4, -.9, -14.4, 14.4, drop='t'); K.beam('ironGreen', (x, -4.3, -14.4), (x, -4.3, 14.4), .4)
@part()
def bridgePier(K): # granite pier under the deck, 1 m to stretch below y = 0, cutwaters at both ends; the head above it
    K.prism('stoneDark', 'y', [(-3, -13), (0, -17), (3, -13), (3, 13), (0, 17), (-3, 13)], -1, 0, caps=0)
@part()
def bridgePierHead(K): K.prism('stone', 'y', [(-3.6, -13.4), (0, -17.8), (3.6, -13.4), (3.6, 13.4), (0, 17.8), (-3.6, 13.4)], 0, 1.4); K.box('stone', -2.6, 2.6, 1.4, 2.4, -15, 15)
@part()
def hanger(K): # one hanger, 1 m high to stretch, its clamp drawn apart
    K.beam('ironGreen', (0, 0, 0), (0, 1, 0), .16)
@part()
def cableClamp(K): K.box('ironGreen', -.7, .7, -.5, .5, -.5, .5); K('lamp', blob(.32, (1, 1, 1), (0, .8, 0), sub=1))
@part(.5)
def schoolship(K): # three-masted training ship, 60 x 11 x 18 to the lower yards, masts to 42 m
    hull(K, 'white', 52, 9.4, 3.6, 2.4, 1.6, 'hullRed', 10, .6, rim='gold', bow=2.4); K.rod('wood', (24, 5, 0), (33, 8, 0), .35, .15, 6); K.box('mahogany', -20, -12, 3.6, 5.6, -2.6, 2.6, drop='b'); K.box('mahogany', 4, 10, 3.6, 5.2, -2, 2, drop='b'); [K.sheet('lamp', [(x - .3, 2, s * 4.68), (x + .3, 2, s * 4.68), (x + .3, 2.6, s * 4.72), (x - .3, 2.6, s * 4.72)][::s]) for x in range(-18, 8, 3) for s in PM]
    for x, h in ((-15, 32), (-1, 40), (13, 37)):
        K.rod('wood', (x, 3, 0), (x - .8, h, 0), .36, .12, 6); [K.beam('wood', (x - .3, h * q, -w), (x - .3, h * q, w), .24) for q, w in ((.4, 8.4), (.6, 7), (.78, 5.4))]; [K('sail', blob(.42, (.9, .8, w * 2), (x, h * q + .45, 0), .15, 1, x, 1)) for q, w in ((.4, 8), (.6, 6.6), (.78, 5))]; [K.rod('ironDark', (x - .5, h * .7, 0), (x + q, 4, s * 4.5), .05, n=3) for s in PM for q in (-1.6, 1.2)]
    K('lampString', hose([(33, 8.2, 0), (12.3, 37, 0), (-1.8, 40, 0), (-15.8, 32, 0), (-25, 6, 0)], .09, 3))
@part(.4)
def tug(K): # 22 x 7 x 10
    hull(K, 'hull', 21, 6.6, 1.5, 1.4, 1.1, 'hullRed', 9, .7, rim='rope'); K.box('woodRed', -3, 6, 1.5, 4, -2, 2, drop='b'); K.box('white', 2, 5.4, 4, 6.4, -1.7, 1.7, drop='b'); K.box('glow', 5.4, 5.45, 4.9, 5.9, -1.4, 1.4); [K.box('glow', 2.4, 4.8, 4.9, 5.9, *sorted((s * 1.7, s * 1.74))) for s in PM]; K.box('bottle', 1.7, 5.9, 6.4, 6.6, -2, 2); K.turn('black', [(.95, 4), (.9, 8.6)], 10, -.6); K.turn('burgundy', [(.98, 5.8), (.96, 7.4)], 10, -.6); K.rod('wood', (3.6, 6.5, 0), (3.4, 10, 0), .1, .05, 5); K('lamp', blob(.2, (1, 1, 1), (3.4, 9.4, .2), sub=1)); [K.turn('black', [(.45, -.15), (.5, 0), (.45, .15), (.2, .15), (.2, -.15)], 8, x, 1.4, s * 3.35) for x in (-6, -1, 4) for s in PM]; K.box('woodDark', -7.4, -6.6, 1.5, 2.5, -.9, .9)
@part(.7)
def freighter(K): # 90 x 16 x 24
    hull(K, 'hull', 88, 15, 6, 3, 2.6, 'hullRed', 11, .55, 'iron', bow=1.6); K.box('white', -10, 8, 6, 12.4, -6, 6, drop='b'); K.box('white', 2, 8, 12.4, 15.4, -7, 7, drop='b'); K.box('glow', 8, 8.05, 13.6, 14.8, -6.5, 6.5); K.turn('black', [(2.1, 12), (2, 22)], 10, -4); K.turn('burgundy', [(2.14, 16), (2.1, 19)], 10, -4); K.box('white', -42, -32, 6.4, 9.4, -5, 5, drop='b'); [K.box('glow', x - .5, x + .5, y, y + .9, *sorted((s * 6, s * 6.05))) for x in range(-8, 7, 3) for y in (7.4, 10.2) for s in PM]
    for x in (-22, 22): K.rod('woodRed', (x, 6, 0), (x, 24, 0), .45, .25, 6); [K.beam('woodRed', (x, 8.5, 0), (x + s * 9, 17, q * 2), .28) for s in PM for q in PM]; [K.box('woodDark', x + s * 8 - 3.4, x + s * 8 + 3.4, 6, 7.3, -3.6, 3.6, drop='b') for s in PM]; [K.rod('ironDark', (x, 23, 0), (x + s * 9, 17, q * 2), .05, n=3) for s in PM for q in PM]; K('lamp', blob(.35, (1, 1, 1), (x, 22, 0), sub=1))
@part(.4)
def trawler(K): # fishing boat, 20 m; three make the group of the contract
    hull(K, 'bottle', 19, 5.6, 1.5, 1.2, 1.3, 'hullRed', 8, .6, rim='white'); K.box('white', -6.4, -3, 1.5, 4, -1.4, 1.4, drop='b'); K.box('glow', -3, -2.95, 2.7, 3.5, -1.1, 1.1); K.box('woodRed', -6.7, -2.7, 4, 4.2, -1.7, 1.7); K.rod('wood', (-1.6, 1.5, 0), (-1.8, 11.6, 0), .16, .08, 5); K.rod('wood', (5, 1.8, 0), (4.8, 9, 0), .14, .07, 5); K.beam('wood', (-1.7, 3, 0), (4, 7, 0), .14); [K.rod('ironDark', (-1.8, 11, 0), (x, 2, s * q), .035, n=3) for x, q in ((-4, 2.4), (8.6, .2)) for s in PM]; K('rope', blob(1, (1.5, .5, 1.2), (1.6, 1.8, 0), .4, 2, 3, 1)); [K.box('wood', 3 + i * .9, 3.7 + i * .9, 1.6, 2.1, -.5, .5) for i in range(2)]; K('lamp', blob(.2, (1, 1, 1), (-1.8, 8, 0), sub=1))

# ---------- S04, the exchange district ----------
@part(.5)
def plaza(K): # bridgehead square, 30 x 24 x 14: the column of the Two Crowns
    slab(K, 'floorStone', 30, 24, .2, foot=3); K.turn('stone', [(5.4, .2), (5.4, .7), (4.6, .7), (4.6, 1.2), (3.8, 1.2)], 8, ph=pi / 8); K.box('stone', -1.7, 1.7, 1.2, 3.8, -1.7, 1.7, drop='b'); K.box('gold', -1.9, 1.9, 3.7, 4, -1.9, 1.9); K.turn('pier', [(1.1, 4), (1, 4.6), (.8, 10)], 12); K.turn('gold', [(.9, 9.9), (1.4, 10.8), (1.4, 11)], 12); K.rod('gold', (0, 11, 0), (0, 13.4, 0), .22)
    for y, r in ((11.2, 1.1), (12.7, .75)): K.turn('gold', [(r, y), (r * 1.1, y + .35), (r, y + .4)], 12); [K.turn('gold', [(.13, .3), (0, 1.1)], 4, cos(a) * r, y, sin(a) * r) for a in (i / 8 * TAU for i in range(8))]
    K('lamp', blob(.34, (1, 1, 1), (0, 13.6, 0), sub=1))
    for s in PM:
        for q in PM: K.box('stone', *sorted((s * 8, s * 13.6)), .2, .9, *sorted((q * 6, q * 10.6)), drop='b'); K.box('hedge', *sorted((s * 8.4, s * 13.2)), .9, 1.5, *sorted((q * 6.4, q * 10.2)), drop='b'); bushes(K, [(s * (9 + i * 1.8), q * 8.3) for i in range(3)], .8, 'roses', 1.3)
        lantern(K, s * 6.6, 1.5, 0, 1.3); K.box('stone', s * 6.6 - .5, s * 6.6 + .5, .2, 1.5, -.5, .5, drop='b')
def tiers(K, zone, T, crown=1, x=0, z=0, rw=1, rd=.55, hs=4, y0=0, step=8): # blocks standing on each other [(width, depth, top)], blades on each step
    for i, (w, d, t) in enumerate(T): mass(K, zone, w, d, y0, t, x, z, rw=rw, rd=rd, ph=1); i < len(T) - 1 and crown and fins(K, w, d, t + .6, hs, x, z, step, t=.5); y0 = t
@part(1.6)
def crownTower(K): # Crown Tower, 72 x 60 x 172
    K.box('marble', -35.4, 35.4, -3, 7, -29.4, 29.4, drop='bt'); tiers(K, 'fTower', [(64, 52, 35), (48, 44, 67), (40, 36, 99), (32, 28, 123), (24, 20, 139)], y0=7, hs=5, rw=1.1); K.box('stone', -35.9, 35.9, 6.6, 7.8, -29.9, 29.9)
    for f in range(4): # each face: its tall lit groove between two buttresses
        d = (26, 32, 26, 32)[f]; K.at(0, 0, 0, f * pi / 2, lambda: ([K.box('pier', s * 9 - 1.6, s * 9 + 1.6, 7, 74, d - 4, d + 1.6, drop='b') for s in PM], [K.box('flood', x - .6, x + .6, 9, 58 - abs(x) * 1.6, d + .4, d + 1, drop='kb') for x in (-4, 0, 4)]))
    for y, r, h in ((139, 9.4, 9), (147, 7, 8.5), (154.5, 4.8, 8)): K.turn('pier', [(r, y), (r, y + h * .75), (r * .9, y + h * .8)], 8, ph=pi / 8); K.turn('gold', [(r * 1.06, y + h * .7), (r * 1.06, y + h * .78), (r * .8, y + h * .9)], 8, ph=pi / 8); [K.at(0, 0, 0, i * pi / 4, lambda: K.box('flood', -.9, .9, y, y + h * 1.15, r * .9, r + .5, drop='kb')) for i in range(8)]
    K.turn('flood', [(3, 161), (2.2, 165)], 8); K.turn('gold', [(2.6, 165), (.8, 167), (.25, 168), (.1, 172), (0, 172)], 8)
    doors(K, 14, 8.6, 0, 0, 29.5, n=6); K.box('stone', -9.4, 9.4, 8.6, 13, 28, 31.5, drop='k'); fan(K, 7.6, 0, 12.6, 30.4, 13, deep=.7); canopy(K, 18, 4, 5.2, 0, 29.6, .9); [K.box('glow', s * x - 2.6, s * x + 2.6, 1, 5.4, 29.4, 29.5, drop='kb') for s in PM for x in (15, 22.4, 30)]; [figure(K, s * 9, 9, 31.6, 7, 'gold', 0, 0, 1) for s in PM]
@part(1.2)
def bank(K): # Imperial Bank, 92 x 50 x 55: black marble, twin gilded eagles, a clock over the doors (11:08, like every clock of the night)
    tiers(K, 'fBlack', [(88, 44, 23), (64, 36, 39), (40, 28, 51)], y0=3, hs=3, rw=1.3, z=-2); K.box('marble', -45, 45, -4, 3, -25, 21, drop='bt'); fins(K, 40, 28, 51.6, 3.4, 0, -2, 4)
    K.box('marble', -16, 16, 0, 30, 20, 23.4, drop='kb'); [K.box('marble', s * 11.6 - 3, s * 11.6 + 3, 0, 8, 21, 25, drop='kb') for s in PM]; [K.box('gold', s * 11.6 - 3.2, s * 11.6 + 3.2, 8, 8.5, 21, 25.2) for s in PM]; [eagle(K, s * 11.6, 8.5, 23.4, 11, -s) for s in PM]; [K.box('flood', s * 7.6 - .35, s * 7.6 + .35, 1, 18, 23.4, 23.8, drop='kb') for s in PM]
    doors(K, 12, 10, 0, .9, 23.4, 'gold', 5); K.prism('gold', 'z', disc(5, 0, 18.4, 20), 23.4, 24, caps=2); K.prism('dial', 'z', disc(4.4, 0, 18.4, 20), 24, 24.1, caps=2); K.beam('black', (0, 18.4, 24.3), (2.4, 20.56, 24.3), .35); K.beam('black', (0, 18.4, 24.3), (-1.03, 20.5, 24.3), .4); fan(K, 7, 0, 23.6, 23.4, 11, r0=.5); [K.box('gold', cos(a) * 3.9 - .14, cos(a) * 3.9 + .14, 18.4 + sin(a) * 3.9 - .14, 18.4 + sin(a) * 3.9 + .14, 24.1, 24.2, drop='k') for a in (i / 12 * TAU for i in range(12))]; steps(K, 26, 0, .9, 23.4, 3, .3, .5, 'stoneDark')
@part(.6)
def elBay(K): # one bay of the elevated railway, 18 m along x, 9 m wide, rails at 12 m, 9 m clear: lattice girders on a bent of two columns at x = 0
    for s in PM:
        z = s * 3.9; K.box('ironGreen', -.35, .35, 0, 9.2, z - .35, z + .35, drop='bt'); K.box('stoneDark', -.7, .7, -1.5, .8, z - .7, z + .7, drop='b'); K.box('ironGreen', -9, 9, 9.1, 9.4, z - .35, z + .35, drop='lr'); K.box('ironGreen', -9, 9, 10.9, 11.2, z - .35, z + .35, drop='lr'); K.sheet('lattice', [(-9, 9.3, z), (9, 9.3, z), (9, 11, z), (-9, 11, z)]); [K.prism('ironGreen', 'z', [(a * .35, 7), (a * 2.6, 9.15), (a * .35, 9.15)], z - .15, z + .15) for a in PM]; rail(K, (-9, s * 4.4), (9, s * 4.4), 11.3, 1, 'rail', 'ironGreen', w=.1)
    K.box('ironGreen', -.5, .5, 9.2, 10.9, -3.9, 3.9, drop='t'); K.prism('ironGreen', 'x', [(-3.6, 9.2), (-3.6, 7.4), (-1.6, 9.2)], -.2, .2); K.prism('ironGreen', 'x', [(3.6, 9.2), (3.6, 7.4), (1.6, 9.2)], -.2, .2); K.box('woodDark', -9, 9, 11.2, 11.4, -4.4, 4.4, drop='lr'); [K.box('iron', -9, 9, 11.4, 11.6, z + s * .75 - .05, z + s * .75 + .05, drop='lrb') for z in (-2, 2) for s in PM]; K.turn('ironGreen', [(.5, .1), (.1, .45)], 7, 0, 8.3, 0); K.turn('lamp', [(.45, 0), (0, .05)][::-1], 7, 0, 8.35, 0)
@part(.6)
def elPortal(K): # where it crosses the avenue: 36 m along x without a column, 9 m clear at the sides, arched lattice, two portals on the pavements
    for s in PM:
        z = s * 3.9; A = arc(17, 0, 7.6, 10, pi, 0, 2.2); K.prism('ironGreen', 'z', [(-18, 7.2)] + A + [(18, 7.2), (18, 7.8)] + arc(17, 0, 8.1, 10, 0, pi, 2.2) + [(-18, 7.8)], z - .3, z + .3); K.box('ironGreen', -18, 18, 10.9, 11.2, z - .35, z + .35, drop='lr'); K.sheet('lattice', [(-18, 7.8, z)] + [(x, y + .5, z) for x, y in A] + [(18, 7.8, z), (18, 11, z), (-18, 11, z)]); rail(K, (-18, s * 4.4), (18, s * 4.4), 11.3, 1, 'rail', 'ironGreen', w=.1); K.box('bulbs', -17, 17, 11, 11.3, s * 4.45 - .03, s * 4.45 + .03, drop='lrtb')
        for e in PM: K.box('ironGreen', e * 17.6 - .5, e * 17.6 + .5, 0, 9.4, z - .5, z + .5, drop='b'); K.box('stoneDark', e * 17.6 - .95, e * 17.6 + .95, -1.5, 1, z - .95, z + .95, drop='b')
    for e in PM: K.box('ironGreen', e * 17.6 - .4, e * 17.6 + .4, 9.2, 10.9, -3.9, 3.9, drop='t'); K.at(e * 17.6, 0, 0, pi / 2, lambda: (K.prism('ironGreen', 'z', [(-3.6, 9.2), (-3.6, 6.6)] + arc(3.2, 0, 7, 6, pi, 0, 1.8) + [(3.6, 6.6), (3.6, 9.2)], -.2, .2)))
    K.box('woodDark', -18, 18, 11.2, 11.4, -4.4, 4.4, drop='lr'); [K.box('iron', -18, 18, 11.4, 11.6, z + s * .75 - .05, z + s * .75 + .05, drop='lrb') for z in (-2, 2) for s in PM]
@part(.5)
def elSignal(K): # signal beside the track, its foot on the deck
    K.box('ironDark', -.1, .1, 0, 4.4, -.1, .1, drop='b'); K.box('black', -.35, .35, 3.2, 5, -.16, .16); K.prism('lampRed', 'z', disc(.2, 0, 4.5, 8), .16, .2, caps=2); K.prism('lampGreen', 'z', disc(.2, 0, 3.75, 8), .16, .2, caps=2); K.beam('gold', (-.5, 2.6, 0), (.5, 2.6, 0), .08)
@part(.5)
def elStairs(K): # covered stairs up to the platform, 14 m along x, 11.4 m up towards +x
    N = 19; [K.box('ironGreen', -7 + i * 14 / N, -7 + (i + 1) * 14 / N + .1, i * .6, i * .6 + .22, -1.5, 1.5) for i in range(N)]
    for s in PM: K.beam('ironGreen', (-7.2, -.2, s * 1.6), (7.1, 11.2, s * 1.6), .14, .55, 3); K.beam('ironGreen', (-7.2, 1, s * 1.6), (7.1, 12.4, s * 1.6), .12, .12, 3); [K.beam('ironGreen', (x, (x + 7) * .8 - .1, s * 1.6), (x, (x + 7) * .8 + 3.1, s * 1.6), .14) for x in (-7, -2.3, 2.3, 7)]; K.beam('ironGreen', (2.3, 0, s * 1.6), (2.3, 7.4, s * 1.6), .3)
    K(('copper'), solid([[(x, (x + 7) * .8 + 3 + dy, z) for z, dy in ((-2, 0), (0, .7), (2, 0), (2, -.12), (0, .58), (-2, -.12))] for x in (-7.8, 7.4)])); K.box('gold', -8, -7.7, 2.4, 3.1, -1.5, 1.5); K('lamp', blob(.25, (1, 1, 1), (-7.6, 2, 0), sub=1))
@part(.8)
def elStation(K): # elevated station, 120 x 34 x 30 for the Exchange, 90 x 24 x 20 for the Champagne terminus by scaling: platforms at 12.4 m under a glass vault
    for x in range(-54, 55, 12): [K.box('ironGreen', x - .45, x + .45, 0, 11, z - .45, z + .45, drop='bt') for z in (-15, -4.4, 4.4, 15)]; K.box('ironGreen', x - .4, x + .4, 9.6, 11, -16, 16, drop='t')
    K.box('ironGreen', -60, 60, 11, 11.3, -17, 17); [K.box('concrete', -60, 60, 11.3, 12.4, *sorted((s * 4.2, s * 16.6)), drop='b') for s in PM]; [K.box('iron', -60, 60, 11.4, 11.6, z + s * .75 - .05, z + s * .75 + .05, drop='lrb') for z in (-2, 2) for s in PM]; K.box('ballast', -60, 60, 11.3, 11.38, -4.2, 4.2, drop='b')
    nave(K, -44, 44, -14, 14, 17, 9, 'glassRoof', 8, 'copper', 8); [K.sheet('glass', [(s * 44, b, a) for a, b in arc(14, 0, 17, 8, pi, 0, 9)][::s]) for s in PM]
    for s in PM:
        K.box('fDeco', -44, 44, 12.4, 17, *sorted((s * 14, s * 16)), drop='b'); K.box('ironGreen', -45, 45, 16.6, 17.6, *sorted((s * 13.6, s * 16.6))); K.box('bulbs', -45, 45, 11.4, 12, s * 17 - .03, s * 17 + .03, drop='lrtb'); rail(K, (-60, s * 16.5), (60, s * 16.5), 12.4, 1.1, 'rail', 'ironGreen', w=.12)
        K.box('stone', *sorted((s * 48, s * 58)), 0, 21, -16, 16, drop='b'); K.box('stone', *sorted((s * 47.6, s * 58.4)), 20.6, 21.8, -16.4, 16.4); hip(K, 'copper', *sorted((s * 48, s * 58)), -16, 16, 21.8, 5, 3.6, 12, .2); K.at(s * 53, 0, 0, 0, lambda: [arched(K, 0, 1, f * 16, 5, 9, 'glow', n=6) if f > 0 else K.at(0, 0, 0, pi, lambda: arched(K, 0, 1, 16, 5, 9, 'glow', n=6)) for f in PM]); K.at(s * 58, 0, 0, s * pi / 2, lambda: (K.box('dark', -4, 4, 11.5, 16.8, 0, .05, drop='kb'), fan(K, 3.4, 0, 17, 0, 9), K.prism('clock', 'z', disc(1.5, 0, 23.4, 12), .3, .4, caps=2)))
        K.turn('flood', [(1.5, 26), (1, 29)], 6, s * 53); K.turn('gold', [(1.2, 29), (0, 30)], 6, s * 53)
@part(.4)
def elTrain(K): # one car of the elevated, 15 m, its wheels on y = 0
    bogie(K, -4.8); bogie(K, 4.8); K.box('burgundy', -7.4, 7.4, 1, 2.1, -1.4, 1.4); K.box('carWindows', -7.4, 7.4, 2.1, 3.1, -1.38, 1.38, drop='tb'); K.box('cream', -7.4, 7.4, 3.1, 3.35, -1.42, 1.42); K.prism('ironDark', 'x', arc(1.46, 0, 3.35, 5, pi, 0, .5), -7.6, 7.6); [K.box('gold', s * 7.75 - .35, s * 7.75 + .35, .9, 1.05, -1.4, 1.4) for s in PM]; [(K.box('woodDark', s * 7.4 - .03, s * 7.4 + .03, 1.1, 3, -.45, .45), rail(K, (s * 8, -1.3), (s * 8, 1.3), 1.05, .9, 'rail', 'gold', w=.06)) for s in PM]; [K.turn('lamp', [(.14, 0), (.14, .2)], 6, s * 7.5, 3.5, 0) for s in PM]
@part(.5)
def fortune(K): # statue of Fortune on her globe in the middle of floor 4, 16 x 16 x 20
    K.turn('stone', [(8, -2), (8, .6), (7, .6), (7, 1), (5.8, 1)], 24); water(K, 'water', 6.9, .95, 24); K.turn('marble', [(3.6, .6), (3.6, 3.4), (3, 3.8), (2.6, 6.4), (3, 6.8), (3, 7)], 8, ph=pi / 8); K('gold', blob(2.2, (1, 1, 1), (0, 9, 0), sub=2)); K('bronze', ring_torus(2.4, .2, 9)); figure(K, 0, 11, 0, 7.6, 'gold', 1); [K.at(0, 0, 0, i * pi / 2, lambda: fan(K, 2.3, 0, 3.8, 3, 7, deep=.3)) for i in range(4)]; K.turn('gold', [(.1, 0), (.9, .6), (1.1, 1)], 8, 1.1, 18.3, .2)
    for i in range(8): a = i / 8 * TAU; K.turn('lamp', [(.26, 1), (0, 1.02)], 6, cos(a) * 6, 0, sin(a) * 6); pylon(K, cos(a + .39) * 7.5, .6, sin(a + .39) * 7.5, 2, .5)
def ring_torus(r, t, y, n=16): return solid([[(cos(a) * (r + t * u), y + t * v, sin(a) * (r + t * u)) for a in (i / n * TAU for i in range(n))] for u, v in ((-.4, 1), (1, .6), (1, -.6), (-.4, -1))], 0)
@part(1.2)
def exchange(K): # Stock Exchange, 84 x 46 x 74: a temple front, then a stepped tower under a pyramid
    mass(K, 'fIvory', 80, 40, 1, 21, 0, -3, rw=1.1, ph=1.4); K.box('stoneDark', -41, 41, -4, 1, -23, 18, drop='bt'); tiers(K, 'fTower', [(48, 32, 37), (32, 24, 53), (20, 16, 61)], y0=21, hs=4, rw=1.1, z=-3); K(('copper'), solid([[(x * a, y, -3 + z * b) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))] for y, a, b in ((62, 9.6, 7.6), (69, 2.4, 1.9))])); figure(K, 0, 69, -3, 5, 'gold')
    K.box('stone', -22, 22, 1, 17, 17, 18, drop='kb'); cols(K, [(-19 + i * 5.43, 20.4) for i in range(8)], 1, 14.4, .95); K.box('stone', -22.4, 22.4, 15.4, 18, 17, 22.4); K.prism('stone', 'z', [(-22.8, 18), (22.8, 18), (0, 24.4)], 17, 22.4); fan(K, 4.4, 0, 18.3, 22.4, 11, deep=.2); text(K, 'gold', 'BOURSE', 1.7, 0, 15.9, 22.46); steps(K, 44, 0, 1, 20, 4, .3, .6); [doors(K, 4, 8, x, 1, 18, n=3) for x in (-10.9, 0, 10.9)]
    [K.at(0, 0, -3, f * pi / 2, lambda: (K.prism('clock', 'z', disc(2.6, 0, 46, 14), (12.6, 16.6)[f % 2], (12.7, 16.7)[f % 2], caps=2), K.prism('gold', 'z', disc(3, 0, 46, 14), (12, 16)[f % 2], (12.5, 16.5)[f % 2], caps=2))) for f in range(4)]
@part(1)
def clockTower(K): # Tower of Time in the middle of floor 5, 30 x 30 x 113: four lit dials 15 m across, the hands drawn apart
    K.box('marble', -15, 15, -1, 5, -15, 15, drop='b'); K.box('stone', -13.6, 13.6, 5, 6, -13.6, 13.6, drop='b'); mass(K, 'fTower', 24, 24, 6, 54, rw=1.2, rd=.7); fins(K, 24, 24, 54.6, 4); mass(K, 'fTower', 16, 16, 79, 91, rw=1, rd=.5); fins(K, 16, 16, 91.6, 4, step=4)
    K.box('pier', -10.4, 10.4, 54, 78, -10.4, 10.4, drop='b'); K.box('stone', -11, 11, 77.6, 79, -11, 11)
    for f in range(4): K.at(0, 0, 0, f * pi / 2, lambda: (K.prism('gold', 'z', disc(8.3, 0, 66.4, 28), 10.4, 11.3, caps=2), K.prism('dial', 'z', disc(7.5, 0, 66.4, 28), 11.3, 11.4, caps=2), [K.at(0, 0, 0, 0, lambda: K.beam('black', (cos(a) * 5.9, 66.4 + sin(a) * 5.9, 11.42), (cos(a) * 7, 66.4 + sin(a) * 7, 11.42), .55 if i % 3 == 0 else .3, .1)) for i, a in enumerate(i / 12 * TAU for i in range(12))], [K.box('flood', x - .8, x + .8, 7, 50 - abs(x) * .8, 12.4, 13.2, drop='kb') for x in (-8, 0, 8)], fan(K, 6, 0, 74.4, 10.6, 11, deep=.6), arched(K, 0, 0, 15, 6, 4.8, 'glow', 'gold', n=8), K.box('gold', -6, 6, 52.6, 53.4, 12.2, 13.6)))
    for y, r, h in ((91, 5.4, 8), (98, 3.6, 7)): K.turn('pier', [(r, y), (r, y + h)], 8, ph=pi / 8); [K.at(0, 0, 0, i * pi / 4, lambda: K.box('flood', -.6, .6, y, y + h * 1.15, r * .9, r + .4, drop='kb')) for i in range(8)]; K.turn('gold', [(r * 1.1, y + h * .95), (r * 1.1, y + h), (r * .5, y + h + 1)], 8, ph=pi / 8)
    K.turn('gold', [(1.5, 105), (1.1, 107), (.3, 109), (.1, 113), (0, 113)], 8)
@part()
def handHour(K): # the two hands of one dial apart, pointing up, turning about the origin: z = 11.6 from the axis of the tower, y = 66.4
    K.prism('black', 'z', [(-.5, -1.2), (.5, -1.2), (.7, 2.6), (0, 4.4), (-.7, 2.6)], 0, .15); K.prism('gold', 'z', disc(.7, 0, 0, 10), .15, .3, caps=2)
@part()
def handMinute(K): K.prism('black', 'z', [(-.35, -1.6), (.35, -1.6), (.45, 4.6), (0, 6.6), (-.45, 4.6)], .2, .32)
@part(.5)
def newsKiosk(K): # 12 x 8 x 7: news kiosk, tram shelter, the founder's statue
    K.turn('bottle', [(1.5, 0), (1.5, 2.6)], 8, -4, ph=pi / 8); K.turn('glow', [(1.52, 1.1), (1.52, 2.3)], 8, -4, ph=pi / 8); K.turn('copper', [(1.9, 2.6), (1.9, 2.8), (1, 3.3), (.3, 4.3), (0, 4.8)], 8, -4, ph=pi / 8); [K.at(-4, 0, 0, i * pi / 4, lambda: K.box(('burgundy', 'navy', 'cream', 'gold')[i % 4], -.45, .45, .2, 1, 1.42, 1.5, drop='kb')) for i in range(8)]
    [K.rod('ironGreen', (x, 0, z), (x, 2.8, z), .08, n=6) for x in (0, 3.2) for z in (-2.6, -.6)]; K.prism('copper', 'x', [(-3, 2.8), (-.1, 2.8), (-.1, 2.95), (-1.6, 3.4), (-3, 2.95)], -.4, 3.6); K.box('glass', 0, 3.2, .4, 2.5, -2.62, -2.58); K.box('plank', .3, 2.9, .42, .5, -2.3, -1.8); K.box('stone', 3.6, 5.6, 0, 3.2, .6, 2.6, drop='b'); K.box('stone', 3.4, 5.8, 3.2, 3.5, .4, 2.8); figure(K, 4.6, 3.5, 1.6, 3.4, 'bronze', 0, 0); K.box('gold', 4, 5.2, 1.4, 2.2, 2.6, 2.64)
@part(1.2)
def insurance(K): # insurance building, 72 x 52 x 97: the lit hall at the corner of B20
    K.box('marble', -35.6, 35.6, -3, 9, -25.6, 25.6, drop='bt'); K.box('stone', -36, 36, 8.6, 9.6, -26, 26); tiers(K, 'fBrickTower', [(64, 48, 33), (48, 36, 61), (32, 24, 81)], y0=9, hs=4, rw=1); K(('copper'), solid([[(x * a, y, z * b) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))] for y, a, b in ((82, 15.6, 11.6), (91, 7, 5))])); K.turn('flood', [(3, 91), (2.4, 94.4)], 8); K.turn('gold', [(2.8, 94.4), (.3, 95.6), (0, 97)], 8)
    for i in range(5): x = -24 + i * 12; arched(K, x, .6, 25.6, 7, 7.6, n=8, trim='gold', key=0); K.box('flood', x + 5.7, x + 6.3, 1, 8, 25.6, 26, drop='kb') if i < 4 else None
    K.box('stone', -9, 9, 9, 17, 24, 26.8, drop='k'); fan(K, 6, 0, 10, 26.8, 11, deep=.5); figure(K, 0, 17, 25.4, 9, 'gold', 1)
@part(.4)
def tram(K): # 12 x 2.5 x 3.5, its pole up
    bogie(K, -2.6); bogie(K, 2.6); K.box('bottle', -5.9, 5.9, .7, 1.55, -1.2, 1.2); K.box('carWindows', -5.5, 5.5, 1.55, 2.5, -1.18, 1.18, drop='tb'); K.box('cream', -5.9, 5.9, 2.5, 2.75, -1.22, 1.22); K.prism('cream', 'x', arc(1.24, 0, 2.75, 5, pi, 0, .35), -6, 6); K.box('cream', -4, 4, 3, 3.4, -.6, .6, drop='b'); [K.box('carWindows', *sorted((s * 5.5, s * 5.9)), 1.55, 2.5, -1, 1, drop='tb') for s in PM]; [K.box('gold', -5.9, 5.9, 1.5, 1.57, s * 1.21 - .02, s * 1.21 + .02) for s in PM]; [K.prism('lamp', 'x', disc(.17, 0, 1.2, 8), *sorted((s * 5.9, s * 5.97))) for s in PM]; K.rod('ironDark', (0, 3.4, 0), (-4.6, 5.6, 0), .04, n=4); K.box('ironDark', -5.95, 5.95, .45, .7, -1, 1)

# ---------- S05, Champagne Avenue ----------
def drum(K, f, r, y, n=24): K.turn('marble', [(r + .3, -2), (r + .3, .8)], n); K.turn(f, [(r, .8), (r, y)], n)
def roundMarquee(K, r, y, a0=-pi, a1=pi, t=1.1, n=24, zone='gold'): # a canopy all round a theatre
    K.turn(zone, [(r, y), (r + .1, y + .12)], n); K.turn('bulbs', [(r, y + .12), (r, y + t)], n); K.turn(zone, [(r + .1, y + t), (r + .1, y + t + .2), (r - 4, y + t + .5)], n); K.turn('glow', [(r - .3, y), (r - 4.4, y)][::-1], n)
def ticketDoors(K, r, n, a0=0): [K.at(0, 0, 0, a0 + i * TAU / n, lambda: doors(K, 3.4, 3.4, 0, .2, r * cos(pi / 24) + .08, 'gold', 2)) for i in range(n)]
@part(.9)
def solstice(K): # Solstice Theatre, round, 38 x 38 x 32: a crown of sun rays
    drum(K, 'fGala', 14, 15); roundMarquee(K, 18.8, 5); ticketDoors(K, 14, 8); K.turn('stone', [(14.6, 14.6), (14.6, 16), (12, 16)], 24); K.turn('burgundy', [(11.6, 16), (11.6, 19)], 24); K.turn('bulbs', [(14.65, 14.9), (14.65, 15.7)], 24); K.turn('copper', [(12, 19), (11, 19.6), (0, 21)], 24)
    for i in range(16): a = i / 16 * TAU; h = (11, 7.4, 9, 7.4)[i % 4]; K.at(0, 0, 0, a, lambda: (K.prism('flood' if i % 2 == 0 else 'gold', 'z', [(-1.5, 0 + 16), (1.5, 16), (2.3, 16 + h), (0, 16 + h + 1.6), (-2.3, 16 + h)], 11.8, 12.4), K.box('pier', -.7, .7, .8, 14.6, 13.8, 14.6, drop='kb')))
    K.turn('flood', [(5, 20), (3.6, 27)], 12); K.turn('gold', [(4, 27), (2, 29), (.4, 30), (0, 32)], 12)
    for i in range(4): K.at(0, 0, 0, i * pi / 2, lambda: (text(K, 'lamp', 'SOLSTICE', 1.25, 0, 6.5, 18.2, .12), K.box('gold', -5, 5, 6.2, 6.45, 17.6, 18.5)))
@part(.9)
def cabaret(K): # Cabaret Rouge, round, 38 x 38 x 26: velvet, a wheel of light whose sails are drawn apart
    drum(K, 'fGala', 14, 11); roundMarquee(K, 18.8, 4.6, zone='burgundy'); ticketDoors(K, 14, 8); K.turn('gold', [(14.5, 10.6), (14.5, 11.6), (13, 11.8)], 24); [K.at(0, 0, 0, i / 12 * TAU, lambda: (K.box('burgundy', -1.3, 1.3, 6, 10.6, 13.7, 14.2, drop='kb'), K.box('flood', 1.8, 2.2, 6, 10.4, 13.6, 14.3, drop='kb'))) for i in range(12)]
    K.turn('roofFlat', [(13.4, 11.7), (7, 11.75)], 24); K.turn('burgundy', [(7.4, 11.6), (5.4, 19)], 12); K.turn('gold', [(6.2, 19), (6.2, 19.5), (4.9, 19.5)], 12); K.turn('burgundy', [(5, 19.5), (4, 22.6), (0, 24.2)], 12); K.turn('gold', [(.3, 24), (.1, 26), (0, 26)], 6); [K.at(0, 0, 0, i * TAU / 6, lambda: [K.box('glow', -.5, .5, y, y + 1.3, r - .4, r + .05, drop='kb') for y, r in ((13, 7), (16.4, 6.1))]) for i in range(6)]; K('gold', rod((0, 18.6, 4.6), (0, 18.6, 7), .5, n=8, caps=2))
    for i in range(4): K.at(0, 0, 0, i * pi / 2, lambda: (text(K, 'lampRed', 'ROUGE', 1.5, 0, 6.1, 18.2, .12), K.box('gold', -3.6, 3.6, 5.8, 6.05, 17.6, 18.5)))
@part(.5)
def windmill(K): # its four sails, 15 m across, turning about z; at (0, 18.6, 7.2) on the cabaret
    for i in range(4): a = i * pi / 2 + .3; c, s = cos(a), sin(a); P = lambda u, v: (c * u - s * v, s * u + c * v, 0); K.beam('gold', (0, 0, .1), (*P(7.5, 0)[:2], .1), .3, .2); [K.beam('bulbs', (*P(u, 0)[:2], .1), (*P(u, 2)[:2], .1), .16, .12) for u in (2, 3.8, 5.6, 7.4)]; K.beam('bulbs', (*P(1.8, 2)[:2], .1), (*P(7.5, 2)[:2], .1), .34, .2)
    K.prism('gold', 'z', disc(.8, 0, 0, 10), -.1, .5, caps=3)
@part(.9)
def moonlight(K): # Moonlight Club, round, 38 x 38 x 22: a crescent, a balcony for the band all round
    drum(K, 'fGalaBlue', 13, 12); roundMarquee(K, 18.4, 4.4, t=.8, zone='stone'); ticketDoors(K, 13, 8); K.turn('stone', [(16, 5.2), (17.4, 5.6), (17.4, 6)], 24); K.turn('rail', [(17.2, 6), (17.2, 7)], 24); K.turn('gold', [(17.3, 7), (17.3, 7.15), (17.05, 7.15)], 24); K.turn('floorWood', [(17.2, 6), (13, 6.02)], 24); K.turn('stone', [(13.6, 11.6), (13.6, 12.6), (11, 12.8)], 24); K.turn('bulbs', [(13.65, 11.8), (13.65, 12.4)], 24); dome(K, 'navy', 11, 0, 12.6, 0, 3, 24, 'gold', 0)
    for f in PM: K.prism('flood', 'z', moon(3.3, 2.45, 1.15, 18.7), f * .5 - .25, f * .5 + .25, caps=3)
    K.prism('gold', 'z', moon(3.5, 2.3, 1, 18.7), -.2, .2); K.turn('gold', [(1.1, 15.3), (.5, 15.9), (.5, 16.3)], 8); [K.at(0, 0, 0, i * pi / 2, lambda: text(K, 'lamp', 'MOONLIGHT', 1.1, 0, 7.9, 13.3, .1)) for i in range(4)]; [K.at(0, 0, 0, i * pi / 2 + pi / 4, lambda: (K.box('navy', -2.6, 2.6, 6, 11.4, 12.8, 13.2, drop='kb'), fan(K, 2.4, 0, 6.6, 13.2, 9, deep=.15))) for i in range(4)]
def moon(r, q, d, y, n=12): return [(cos(a) * r, y + sin(a) * r) for a in (pi * .2 + i / n * pi * 1.6 for i in range(n + 1))] + [(d + cos(a) * q, y + sin(a) * q) for a in (pi * 1.72 - i / n * pi * 1.44 for i in range(n + 1))]
@part(1)
def cinema(K): # Palace cinema, 74 x 36 x 36: a great sunburst over the marquee, seen from the end of the avenue
    mass(K, 'fGala', 72, 28, 0, 20, 0, -4, rw=1.3, ph=1.4); K.box('marble', -36.5, 36.5, -3, 1, -18.3, 10.6, drop='bt'); K.box('stone', -18, 18, 0, 28, 8, 13, drop='kb'); [K.box('stone', -18 + i * 3, 18 - i * 3, 28 + i * 1.6, 29.6 + i * 1.6, 8, 13 - i * .4, drop='b') for i in range(4)]; fan(K, 15.4, 0, 12.4, 13, 17, deep=.9, r0=.16, step=.2); [K.box('bulbs', s * 17 - .35, s * 17 + .35, 8, 28, 13, 13.2, drop='k') for s in PM]
    for s in PM: [K.box('flood', s * x - .6, s * x + .6, 8, 26 - i * 3, 10, 10.9, drop='kb') for i, x in enumerate((21, 24.5, 28, 31.5))]; K.turn('pier', [(3, 20), (3, 28)], 8, s * 33, 0, 4); K.turn('flood', [(2, 28), (1.5, 31)], 8, s * 33, 0, 4); K.turn('gold', [(2.2, 31), (0, 33)], 8, s * 33, 0, 4); banner(K, s * 20.6, 18, 10.6, 2, 9)
    K.box('gold', -17, 17, 5, 5.2, 13, 18, drop='k'); K.box('cream', -17, 17, 5.2, 8, 13, 17.8, drop='kt'); K.box('bulbs', -17.1, 17.1, 5.2, 5.8, 13, 17.95, drop='ktb'); K.box('bulbs', -17.1, 17.1, 7.6, 8.2, 13, 17.95, drop='ktb'); K.box('gold', -17.2, 17.2, 8.2, 8.4, 13, 18, drop='k'); text(K, 'burgundy', 'PALACE', 1.5, 0, 5.95, 17.86); K.sheet('glow', [(-16.6, 4.98, 13.2), (16.6, 4.98, 13.2), (16.6, 4.98, 17.6), (-16.6, 4.98, 17.6)]); doors(K, 20, 4, 0, .2, 13, 'gold', 8); [K.box('gold', s * 15 - 1.2, s * 15 + 1.2, 1, 4.4, 13, 13.15, drop='k') for s in PM]; [K.box('posterA', s * 15 - 1, s * 15 + 1, 1.2, 4.2, 13.15, 13.2, drop='klrtb') for s in PM]; K.turn('flood', [(2, 34.4), (1.2, 35.4), (0, 36)], 8, 0, 0, 10.5)
@part(1)
def midnight(K): # Hotel Midnight, 86 x 44 x 47
    mass(K, 'fBlue', 80, 36, 5, 29, 0, -3, rw=.9); K.box('marble', -40.6, 40.6, -3, 5, -21.6, 15.8, drop='bt'); mass(K, 'fBlue', 56, 28, 29, 37, 0, -3, rw=.9); fins(K, 80, 36, 29.6, 2.6, 0, -3, 8); K.box('fBlue', -12, 12, 5, 41, 15, 19, drop='kb'); K.box('stone', -12.5, 12.5, 40.6, 42, 12, 19.5); fins(K, 23, 6.6, 42, 4.6, 0, 15.6, 3); [K.box('flood', x - .5, x + .5, 9, 36 - abs(x) * .8, 19, 19.6, drop='kb') for x in (-8, 8)]
    for y in (9, 13, 17, 21, 25): [(K.box('stone', s * x - 1.7, s * x + 1.7, y - .2, y, 15, 16.2, drop='k'), K.sheet('rail', [(s * x - 1.7, y, 16.15), (s * x + 1.7, y, 16.15), (s * x + 1.7, y + 1, 16.15), (s * x - 1.7, y + 1, 16.15)])) for s in PM for x in (18, 26, 34)]
    doors(K, 10, 4, 0, .2, 19, 'gold', 5); K.box('marble', -12, 12, -3, 5, 15, 19, drop='kbt'); canopy(K, 18, 3, 4.4, 0, 19, .8); [arched(K, s * (17 + i * 6.4), .4, 15.8, 4, 4, 'glow', 'gold', n=6, key=0) for s in PM for i in range(4)]; text(K, 'lamp', 'MIDNIGHT', 2.4, 0, 38, 11.5 + 7.6, .1); K.prism('lamp', 'z', moon(1.7, 1.25, .6, 45.2), 15.6, 15.9)
# marquees, 10 m wide, 4 to 5 m above the pavement, against a wall at z = 0
@part(.3)
def marqueeA(K): # box with a lettered band between two rows of bulbs
    K.box('gold', -5, 5, 4, 4.14, 0, 3.2, drop='k'); K.box('bulbs', -5, 5, 4.14, 4.6, 0, 3.2, drop='ktb'); K.box('cream', -4.95, 4.95, 4.6, 5.9, 0, 3.15, drop='ktb'); K.box('bulbs', -5, 5, 5.9, 6.36, 0, 3.2, drop='ktb'); K.box('gold', -5.1, 5.1, 6.36, 6.5, 0, 3.3, drop='k'); K.sheet('glow', [(-4.7, 3.98, .2), (4.7, 3.98, .2), (4.7, 3.98, 3), (-4.7, 3.98, 3)]); [K.box('signA', -4.4, 4.4, 4.7, 5.8, 3.15, 3.2, drop='klrtb')]
@part(.3)
def marqueeB(K): # half round, a fan standing on it
    P = [(cos(a) * 5, sin(a) * 3.4) for a in (pi - i / 10 * pi for i in range(11))]; K.prism('gold', 'y', P, 4, 4.14); K.prism('bulbs', 'y', P, 4.14, 5, caps=0); K.prism('gold', 'y', [(x * 1.02, z * 1.02) for x, z in P], 5, 5.16); K.sheet('glow', [(x * .93, 3.98, z * .93) for x, z in P]); fan(K, 4.2, 0, 5.1, .1, 11, deep=.4)
@part(.3)
def marqueeC(K): # glass and metal shell of a cafe, lit from behind
    for i in range(6): a, b = -5 + i * 10 / 6, -5 + (i + 1) * 10 / 6; K.sheet('glass', [(a, 3.5, 2.8), (b, 3.5, 2.8), (b, 4.9, 0), (a, 4.9, 0)], 1); K.beam('gold', (a, 3.5, 2.8), (a, 4.92, 0), .12)
    K.beam('gold', (5, 3.5, 2.8), (5, 4.92, 0), .12); K.box('gold', -5.1, 5.1, 3.3, 3.55, 2.7, 2.95); K.box('bulbs', -5, 5, 3.05, 3.3, 2.8, 2.86, drop='ktb'); [K.beam('gold', (s * 4.6, 2.3, .05), (s * 4.6, 3.4, 2.7), .12) for s in PM]
@part(.3)
def marqueeD(K): # wedge turned to the street, letters on both sides
    for s in PM: K.at(0, 0, 0, 0, lambda: (K.sheet('bulbs', [(s * 5, 4, .4), (0, 4, 4), (0, 4.5, 4), (s * 5, 4.5, .4)][::-s]), K.sheet('signB', [(s * 5, 4.5, .4), (0, 4.5, 4), (0, 6, 4), (s * 5, 6, .4)][::-s]), K.sheet('bulbs', [(s * 5, 6, .4), (0, 6, 4), (0, 6.5, 4), (s * 5, 6.5, .4)][::-s])))
    T = [(-5, 0), (5, 0), (5, .4), (0, 4), (-5, .4)]; K.prism('gold', 'y', T, 3.86, 4); K.prism('gold', 'y', T, 6.5, 6.64); K.sheet('glow', [(x * .9, 3.84, z * .9 + .1) for x, z in T[::-1]]); K.box('gold', -.2, .2, 4, 8.6, 3.5, 3.9); fan(K, 1.2, 0, 8.2, 3.6, 5, deep=.2)
@part(.3)
def blade(K): # vertical sign, 9 m high, square to the wall at z = 0: a running border, a fan at its head
    K.box('burgundy', -.3, .3, 0, 8.4, .5, 2.1); [K.box('bulbs', -.34, .34, a, b, c, d) for a, b, c, d in ((0, 8.4, .4, .6), (0, 8.4, 2, 2.2), (-.1, .2, .4, 2.2))]; K.at(0, 8.4, 1.3, pi / 2, lambda: fan(K, 1.6, 0, 0, -.3, 7, deep=.6)); [K.beam('gold', (0, y, 0), (0, y, .5), .14) for y in (1, 7.4)]; [K.box('lamp', -.33, .33, 1.2 + i * 1.4, 2 + i * 1.4, .95, 1.65, drop='tbkf') for i in range(5)]
@part()
def booth(K): # ticket booth, 2 x 2 x 3.4
    K.turn('burgundy', [(1, 0), (1, 1)], 8, ph=pi / 8); K.turn('glow', [(.9, 1), (.9, 2.3)], 8, ph=pi / 8); [K.box('gold', cos(a) * .95 - .05, cos(a) * .95 + .05, 1, 2.4, sin(a) * .95 - .05, sin(a) * .95 + .05, drop='tb') for a in ((i + .5) / 8 * TAU for i in range(8))]; K.turn('gold', [(1.2, 2.3), (1.2, 2.45)], 8, ph=pi / 8); K.turn('bulbs', [(1.15, 2.45), (1.15, 2.8)], 8, ph=pi / 8); K.turn('gold', [(1.2, 2.8), (.5, 3.1), (0, 3.4)], 8, ph=pi / 8)
@part()
def poster(K): # lit poster frame, 1.5 x 2.4, against a wall
    K.box('gold', -.75, .75, 0, 2.4, 0, .12, drop='k'); K.box('posterA', -.62, .62, .14, 2.1, .12, .14, drop='klrtb'); K.box('bulbs', -.7, .7, 2.14, 2.36, .12, .16, drop='klrtb')
@part(.3)
def spotlight(K): # roof searchlight, 2 m, its drum tilted 50 degrees towards +z
    K.box('ironDark', -.6, .6, 0, .3, -.6, .6, drop='b'); [K.box('ironDark', s * .7 - .08, s * .7 + .08, .2, 1.3, -.2, .2) for s in PM]; K('iron', rod((0, .9, -.4), (0, 1.6, .44), .55, .6, 10, 1)); K('lamp', rod((0, 1.6, .44), (0, 1.62, .46), .55, .55, 10, 2))

# ---------- S06, the Diamond Exhibition ----------
@part(1)
def gatehouse(K): # reception pavilion, 60 x 34 x 26
    mass(K, 'fDeco', 56, 24, 0, 8, 0, -4, rb=8, rw=1.2, rd=.6, ph=1.2); K.box('stoneDark', -28.4, 28.4, -4, .8, -16.4, 8.6, drop='bt'); K.turn('pier', [(10, -4), (10, 13)], 16, 0, 0, 4); K.turn('stone', [(10.5, 12.5), (10.5, 14), (8, 14)], 16, 0, 0, 4); K.turn('glass', [(7.6, 14), (7.6, 18)], 12, 0, 0, 4); dome(K, 'copper', 8, 0, 17.8, 4, 2.6, 12, 'gold'); K.turn('flood', [(1.2, 21), (.8, 24)], 8, 0, 0, 4); K.turn('gold', [(1, 24), (0, 26)], 8, 0, 0, 4); arched(K, 0, .2, 14, 8, 10.6, trim='gold', n=8); canopy(K, 12, 3, 4.4, 0, 13.8, .8)
    for s in PM: [pylon(K, s * x, 0, 10.4, 12, 1.6) for x in (14, 26)]; [K.box('glass', s * x - 1.6, s * x + 1.6, 1, 6, 8, 8.06, drop='kb') for x in (16, 20, 24)]; flag(K, s * 20, 8, -4, 9, ('burgundy', 'navy')[s > 0])
@part(1)
def diamondPalace(K): # Diamond Palace, the road goes through along x: 90 x 74 x 34, clear 48 m wide, a glass nave on gilded arches, public galleries behind balustrades 1.5 m up
    P = arc(25.5, 0, 9, 10, pi, 0, 19)
    for (a, b), (c, d) in zip(P, P[1:]): K.sheet('glassRoof', [(-44, b, a), (-44, d, c), (44, d, c), (44, b, a)]); K.sheet('glassIn', [(-44, b - .25, a * .985), (44, b - .25, a * .985), (44, d - .25, c * .985), (-44, d - .25, c * .985)])
    for i in range(9):
        x = -44 + i * 11; K('gold', hose([(x, b, a) for a, b in P], .7 if i in (0, 8) else .5, 4))
        for s in PM: K.box('pier', x - .8, x + .8, 1.5, 9, *sorted((s * 24.6, s * 26.4)), drop='b'); K(('gold'), solid([[(x - w, y, s * 24.4), (x + w, y, s * 24.4), (x + w, y, s * 24.4 - s * d), (x - w, y, s * 24.4 - s * d)] for y, w, d in ((6, .8, .1), (9.6, 2, 1.4))])); K('lamp', blob(.5, (1, 1.3, 1), (x, 5.2, s * 24.2), sub=1))
    for s in PM:
        K.box('floorStone', -44, 44, -3, 1.5, *sorted((s * 24.4, s * 36)), drop='b'); rail(K, (-44, s * 24.7), (44, s * 24.7), 1.5, 1, post=5.5); K.box('fExpo', -44, 44, 1.5, 13.5, *sorted((s * 36, s * 37)), drop='b'); K.box('wallRose', -44, 44, 1.5, 13.5, s * 35.9 - .05, s * 35.9 + .05, drop='lrtb'); K.sheet('roofFlat', [(-44, 11.5, s * 36.5), (44, 11.5, s * 36.5), (44, 9.4, s * 25.5), (-44, 9.4, s * 25.5)][::s]); K.sheet('cream', [(-44, 11.2, s * 36), (44, 11.2, s * 36), (44, 9.1, s * 25.5), (-44, 9.1, s * 25.5)][::-s]); K.box('stone', -44.6, 44.6, 13.2, 14.2, *sorted((s * 35.4, s * 37)))
        for i in range(4): x = -33 + i * 22; K.at(x, 1.5, s * 35.8, pi if s > 0 else 0, lambda: (fan(K, 4.6, 0, 1, .1, 11, deep=.3), banner(K, -6, 8.4, .2, 1.8, 5), banner(K, 6, 8.4, .2, 1.8, 5))); K.turn('gold', [(4, 1.5), (4, 1.9), (3.7, 2)], 16, x, 0, s * 30.5); K.turn('burgundy', [(3.7, 2), (0, 2.01)], 16, x, 0, s * 30.5)
    for s in PM: # the two gables, each a great lit fan over the mouth
        x = s * 44; K.at(x, 0, 0, s * pi / 2, lambda: (K.prism('stone', 'z', [(-26, 9)] + arc(26.6, 0, 9, 10, pi, 0, 20.2) + [(26, 9), (24.6, 11.4)] + [(a * .94, b) for a, b in arc(24, 0, 11.4, 8, 0, pi, 4)] + [(-24.6, 11.4)], -.4, 1), fan(K, 10.6, 0, 16, 1, 15, deep=.7, r0=.16), text(K, 'lamp', 'DIAMANT', 2, 0, 30.2, .5, .15), K.box('gold', -7, 7, 29.6, 30, -.6, 1), [(K.box('pier', q * 30.7 - 6.2, q * 30.7 + 6.2, -3, 20, -5, 1, drop='b'), K.box('pier', q * 30.7 - 4.6, q * 30.7 + 4.6, 20, 25, -4.4, .4, drop='b'), [K.box('flood', q * 30.7 + k * 2.6 - .6, q * 30.7 + k * 2.6 + .6, 2, 18 - abs(k) * 3, 1, 1.6, drop='kb') for k in (-1, 0, 1)], K.turn('flood', [(2.2, 25), (1.6, 28)], 8, q * 30.7, 0, -2), K.turn('gold', [(2.4, 28), (0, 31)], 8, q * 30.7, 0, -2)) for q in PM], [K.box('gold', q * 24.3 - .25, q * 24.3 + .25, 0, 11, .2, 1.1, drop='b') for q in PM]))
    for r, y, t in ((8, 23.5, 1.5), (5.6, 21.6, 1.8), (3.2, 19.5, 2)): K.turn('gold', [(r, y), (r, y + .2)], 16); K.turn('glow', [(r * .96, y + .2), (r, y + t)], 16); K.turn('gold', [(r * 1.04, y + t), (r * 1.04, y + t + .2), (r * .6, y + t + .2)], 16)
    K.turn('lamp', [(0, 18), (2.4, 19.2), (3, 19.6)], 12); K.rod('gold', (0, 25, 0), (0, 28, 0), .3); K.box('gold', -44, 44, 27.9, 28.6, -.5, .5); [K.turn('gold', [(.5, 0), (.2, .8), (0, 2.6)], 6, x, 28.5, 0) for x in range(-40, 41, 16)]
def gem(K, zone, x, y, z, r, n=8): K.turn(zone, [(0, -r * 1.1), (r, 0), (r * .62, r * .42), (0, r * .44)], n, x, y, z)
@part(.3)
def diamondCar(K): # the diamond motor car on its stand, 8 x 8 x 9: all facets, tail down, nose to the sky; nose at +x
    K.turn('marble', [(4, 0), (4, .9), (3.6, 1.1)], 16); K.turn('gold', [(3.7, 1.1), (3.7, 1.4), (3, 1.5)], 16); K.turn('bulbs', [(4.02, .2), (4.02, .7)], 16); K.turn('glow', [(3, 1.5), (0, 1.52)], 16); K.turn('gold', [(1, 1.5), (.5, 2.4), (.5, 4.6), (.8, 5.9)], 8); q = .24
    R = lambda L: [(x * cos(q) - y * sin(q), 5.9 + x * sin(q) + y * cos(q), z) for x, y, z in L]; S = lambda Y, c=3: solid([R([(x, y0, w), (x, y1, w * .72), (x, y1, -w * .72), (x, y0, -w)]) for x, w, y0, y1 in Y], c)
    K('diamond', S([(-3.9, .25, .1, .5), (-2.8, .75, -.1, .95), (-.9, .85, -.15, 1.05), (.3, .7, -.1, 1.0), (3.2, .5, 0, .95), (3.5, .42, .05, .8)])); K('diamond', S([(-1.6, .6, 1.0, 1.15), (-.5, .6, 1.0, 1.15)])); K.sheet('glow', R([(.2, 1.0, .6), (.2, 1.0, -.6), (-.1, 1.55, -.5), (-.1, 1.55, .5)])); [K('gold', rod(R([(3.5, .15 + i * .17, -.34)])[0], R([(3.5, .15 + i * .17, .34)])[0], .045, n=4)) for i in range(4)]
    for x in (-2.5, 2.5):
        for s in PM: c, d = R([(x, -.1, s * .8), (x, -.1, s * 1.12)]); K('gold', rod(c, d, .62, n=14, caps=3)); K('diamond', rod(d, R([(x, -.1, s * 1.16)])[0], .46, n=8, caps=2)); K('diamond', solid([R([(x + cos(a) * r, -.1 + sin(a) * r, s * .7), (x + cos(a) * r, -.1 + sin(a) * r, s * 1.25), (x + cos(a) * (r + .1), -.1 + sin(a) * (r + .1), s * 1.2), (x + cos(a) * (r + .1), -.1 + sin(a) * (r + .1), s * .74)]) for r in (.74,) for a in (pi * .95 - i * pi * .17 for i in range(6))]))
    [K('lamp', blob(.2, (1, 1, 1), R([(3.3, .85, s * .62)])[0], sub=1)) for s in PM]; gem(K, 'diamond', *R([(3.5, 1.5, 0)])[0], .5); [gem(K, 'diamond', cos(a) * 3.3, 2.1, sin(a) * 3.3, .36, 6) for a in ((i + .5) / 8 * TAU for i in range(8))]
    K.turn('diamond', [(.5, 0), (.05, 2.6), (0, 2.6)], 4, *R([(-2.9, .9, 0)])[0])
@part(1)
def gallery(K): # gallery of coachbuilders, 92 x 34 x 24: a long lit nave, seven show windows
    mass(K, 'fDeco', 88, 30, 0, 11, 0, -2, rb=12, rw=1.6, rd=.9, ph=1.3); K.box('stoneDark', -44.4, 44.4, -4, .6, -17.4, 13.6, drop='bt'); nave(K, -40, 40, -12, 8, 12, 7, 'glassRoof', 8, 'copper', 10); [K.sheet('glass', [(s * 40, b, a) for a, b in arc(10, -2, 12, 8, pi, 0, 7)][::s]) for s in PM]
    for i in range(7): x = -36 + i * 12; K.box('glass', x - 4.4, x + 4.4, .8, 7.4, 13, 13.06, drop='kb'); [K.box('gold', x + k * 2.2 - .1, x + k * 2.2 + .1, .8, 7.4, 13.06, 13.2, drop='kb') for k in (-1, 0, 1)]; K.box('gold', x - 4.6, x + 4.6, 7.4, 7.8, 13, 13.4, drop='k'); i % 2 or fan(K, 2, x, 7.9, 13, 7, deep=.25); K.box('dark', x - 2.2, x + 2.2, .8, 1.5, 13.07, 13.1, drop='klrtb'); K.prism('dark', 'z', [(x - 1.1, 1.5), (x + .9, 1.5), (x + .4, 2.2), (x - .8, 2.2)], 13.07, 13.1, caps=2)
    K.box('stone', -7, 7, 0, 18, 12, 15, drop='kb'); [K.box('stone', -7 + i * 1.6, 7 - i * 1.6, 18 + i * 1.3, 19.3 + i * 1.3, 11, 15 - i * .3, drop='b') for i in range(3)]; fan(K, 5.4, 0, 11.4, 15, 11, deep=.5); doors(K, 7, 5, 0, .2, 15, 'gold', 4); canopy(K, 12, 2.4, 5.4, 0, 14.6, .8, stays=0); text(K, 'lamp', 'CARROSSIERS', 1.1, 0, 7.2, 15.05, .1); K.turn('flood', [(1.6, 21.8), (1, 23.2), (0, 24)], 8, 0, 0, 13)
@part(.8)
def diamondFountain(K): # Diamond Fountain, 50 x 50 x 24, in the middle of floor 10
    curb(K, 'stone', 23.4, 25, -2, 1, 32); curb(K, 'gold', 23.8, 24.6, 1, 1.15, 32); water(K, 'water', 23.6, .65, 32); [curb(K, 'stone', r - 1, r, a, b, 20) for r, a, b in ((15, 0, 2.2), (9, 1, 4))]; water(K, 'water', 14.2, 1.9, 20); water(K, 'water', 8.2, 3.7, 20); K.turn('marble', [(4, 3), (3.4, 6), (4.4, 7), (4.4, 7.4)], 8, ph=pi / 8)
    for i in range(8): a = i / 8 * TAU; K.at(cos(a) * 3, 7.4, sin(a) * 3, -a + pi / 2, lambda: (K.prism('flood', 'z', [(-.8, 0), (.8, 0), (1.15, 5.4 if i % 2 else 7), (0, 6.6 if i % 2 else 8.4), (-1.15, 5.4 if i % 2 else 7)], -.2, .2), K.beam('gold', (-.9, 0, 0), (-1.25, 5.4 if i % 2 else 7, 0), .2, .5), K.beam('gold', (.9, 0, 0), (1.25, 5.4 if i % 2 else 7, 0), .2, .5)))
    gem(K, 'diamond', 0, 19.4, 0, 4.9, 12); K.turn('gold', [(1.2, 13), (.7, 15)], 8); K.turn('diamond', [(.5, 21.4), (0, 24)], 6)
    for i in range(8): a = (i + .5) / 8 * TAU; K.turn('stone', [(1, .4), (.9, 2)], 8, cos(a) * 19, 0, sin(a) * 19); gem(K, 'diamond', cos(a) * 19, 3.4, sin(a) * 19, 1.1, 6); K.turn('lamp', [(.35, .68), (0, .7)], 6, cos(a + .39) * 20, 0, sin(a + .39) * 20)
@part(.8)
def grandstand(K): # finish grandstand, 84 x 22 x 16, the road at +z
    [K.box('stone', -42, 42, -2, 1.2 + i * .75, 9 - i * 1.5 - 1.5, 9 - i * 1.5, drop='bk') for i in range(9)]; [K.box('burgundy', -41.6, 41.6, 1.24 + i * .75, 1.62 + i * .75, 7.7 - i * 1.5, 8.2 - i * 1.5, drop='b') for i in range(9)]; K.box('fIvory', -42, 42, -2, 8.5, -11, -4.5, drop='bt'); rail(K, (-42, 9.4), (42, 9.4), 1.2, 1, post=7); K.box('stone', -42, 42, -2, 1.2, 9, 11, drop='bk'); [K.box('bulbs', -42, 42, .3, .9, 11, 11.04, drop='klrtb')]
    K(('copper'), solid([[(-43, y, z) for z, y in ((-10, 13), (9.6, 15), (9.6, 15.4), (-10, 13.5))], [(43, y, z) for z, y in ((-10, 13), (9.6, 15), (9.6, 15.4), (-10, 13.5))]])); K.box('bulbs', -43, 43, 14.7, 15.4, 9.6, 9.7, drop='k'); [(K.rod('gold', (x, 7, -4.8), (x, 13.5, -4.8), .2, n=6), K.beam('gold', (x, 11, -4.8), (x, 14.6, 5), .2)) for x in range(-42, 43, 14)]; [flag(K, s * 41, 13.6, -8, 2.3, 'burgundy', 1.4) for s in PM]
@part(.5)
def finish(K): # finish portico, 32 x 5 x 14, x across the road, 9.4 m clear between pylons 26 m apart
    for s in PM:
        x = s * 14.5; K.box('stoneDark', x - 1.5, x + 1.5, -1, 1, -2.5, 2.5, drop='b'); K.box('pier', x - 1.2, x + 1.2, 1, 9.4, -2, 2, drop='bt'); [K.box('flood', x - .3, x + .3, 1.4, 8.6, f * 2 - .2, f * 2 + .2) for f in PM]; K.box('stone', x - 1.5, x + 1.5, 11.6, 12.1, -2.4, 2.4); gem(K, 'diamond', x, 13, 0, .9, 8)
    K.box('stone', -16, 16, 9.4, 11.6, -1.7, 1.7); K.box('bulbs', -13, 13, 9.1, 9.4, -1.5, 1.5, drop='t'); [K.box('gold', -16.05, 16.05, y, y + .2, -1.85, 1.85) for y in (9.4, 11.4)]
    for f in (0, pi): K.at(0, 0, 0, f, lambda: (text(K, 'lamp', 'ARRIVÉE', 1.35, 0, 9.85, 1.76), fan(K, 2, 0, 11.6, 1, 11, deep=.4), [K.box('checker', s * 9 - 3, s * 9 + 3, 9.7, 11.3, 1.7, 1.75, drop='klrtb') for s in PM]))
@part(.6)
def bayTerrace(K): # the end of the run-out, 50 x 18 x 12: terrace, orchestra shell; the road arrives at +z
    slab(K, 'floorStone', 50, 18, .8, foot=6); fence(K, -24.6, 24.6, -8.6, 8.6, .8, 1, sides='klr', post=7); K.box('stone', -9, 9, .8, 1.7, -6, 4, drop='b')
    for i in range(5): r = 8.4 - i * 1.15; A = arc(r, 0, 1.7, 10, pi, 0, r * 1.1); B = arc(r - 1.15, 0, 1.7, 10, pi, 0, (r - 1.15) * 1.1); K.prism('gold' if i % 2 else 'cream', 'z', A + B[::-1], -i * .9 - .6, -i * .9 + .5)
    K.prism('burgundy', 'z', arc(2.9, 0, 1.7, 8, pi, 0, 3.1), -4.9, -4.6, caps=2); fan(K, 2.4, 0, 10.6, .4, 9, deep=.3); K.prism('bulbs', 'z', arc(8.6, 0, 1.7, 10, pi, 0, 9.4) + arc(8.35, 0, 1.7, 10, 0, pi, 9.1), .45, .6); [K.box('woodDark', x - .25, x + .25, 1.7, 2.15, z - .25, z + .25, drop='b') for x, z in ((-5, 1.6), (-3, 0), (-1, 1.4), (1, 1.4), (3, 0), (5, 1.6), (0, -1))]; [pylon(K, s * x, .8, -7, 6.4, 1) for s in PM for x in (12, 23)]; [urn(K, s * x, .8, 7, 1.3) for s in PM for x in (11, 17, 23)]
@part(.8)
def mast(K): # mooring mast, 14 x 14 x 60: an eight-sided lattice tower, a gallery, the turning cone
    r = lambda y: 6.6 - (y / 50) * 4.2; Y = (0, 10, 19, 27, 34.5, 41, 47)
    for i in range(8):
        a, b = (i + .5) / 8 * TAU, (i + 1.5) / 8 * TAU; K.beam('iron', (cos(a) * r(0), -2, sin(a) * r(0)), (cos(a) * r(47), 47, sin(a) * r(47)), .42)
        for p, q in zip(Y, Y[1:]): K.beam('iron', (cos(a) * r(q), q, sin(a) * r(q)), (cos(b) * r(q), q, sin(b) * r(q)), .24); K.beam('iron', (cos(a) * r(p), p, sin(a) * r(p)), (cos(b) * r(q), q, sin(b) * r(q)), .18)
    K.turn('iron', [(1.1, 0), (1.1, 47)], 8); K.turn('stoneDark', [(7, -3), (7, .6), (0, .7)], 8, ph=pi / 8); K.turn('cream', [(3.2, 46.6), (4.4, 47.4), (4.4, 48), (3, 48)], 12); K.turn('rail', [(4.3, 48), (4.3, 49)], 12); K.turn('glow', [(3, 48), (3, 50.4)], 12); K.turn('copper', [(3.6, 50.4), (3.6, 50.8), (1.4, 53)], 12); K.turn('iron', [(1.3, 53), (1, 57)], 10); K.turn('gold', [(1.4, 57), (.5, 59)], 10); K('lampRed', blob(.5, (1, 1, 1), (0, 59.5, 0), sub=1)); [K.turn('bulbs', [(r(y) * .95, y), (r(y) * .95, y + .4)], 8, ph=pi / 8) for y in (19, 34.5)]
@part(1)
def airship(K): # airship Bellamy, 120 x 26 x 26 with its fins, its nose at +x, its axis 13 m above the origin
    X = [(-60, .2), (-56, 2.4), (-46, 5.4), (-30, 8.4), (-10, 10), (12, 10.2), (32, 9), (46, 6.6), (55, 3.6), (59.4, 1), (60, .1)]; K('silver', solid([[(x, 13.4 + cos(a) * r, sin(a) * r) for a in (i / 14 * TAU for i in range(14))] for x, r in X])); K('gold', blob(.8, (1.4, 1, 1), (59.8, 13.4, 0), sub=1))
    for i in range(4): a = i * pi / 2; c, s = cos(a), sin(a); K('burgundy', solid([[(x, 13.4 + c * r + s * t, s * r - c * t) for x, r in ((-58, 1), (-42, 6), (-46, 12.4), (-57, 12))] for t in (-.25, .25)]))
    K.box('cream', 14, 30, 1, 3.6, -1.9, 1.9, drop='t'); K.prism('cream', 'z', [(30, 1.6), (33, 3.2), (33, 4.6), (30, 4)], -1.6, 1.6); [K.box('lampString', 15, 29.4, 2, 2.9, s * 1.9 - .05, s * 1.9 + .05, drop='lrtb') for s in PM]; K.box('cream', 12, 32, 3.4, 4.4, -2.2, 2.2, drop='b')
    for x, s in ((-6, 1), (-6, -1), (-22, 1), (-22, -1)): y, z = 6, s * 9.4; K('silver', blob(1, (2.4, .9, .9), (x, y, z), sub=1)); K.beam('iron', (x, y + .7, z - s * .3), (x, 8.4, s * 7.6), .25); K.box('woodDark', x - 2.6, x - 2.5, y - 2, y + 2, z - .16, z + .16)
    for s in PM: K.at(6, 13.9, 0, 0 if s > 0 else pi, lambda: text(K, 'lamp', 'BELLAMY', 5, 0, -2.4, 10.3, .08))

# ---------- the edges of the road, in modules along x, the road at -z; their lamps ----------
@part(.25)
def edgeStone(K): # 4 m of stone balustrade (estate, exhibition)
    K.box('stone', -2, 2, -1, .26, -.26, .3, drop='blr'); K.box('stone', -2, 2, .9, 1.1, -.25, .28, drop='lr'); [K.turn('stone', [(.1, 0), (.15, .2), (.07, .44), (.11, .64)], 6, -1.6 + i * .8, .26, .02) for i in range(5)]
@part(.25)
def edgePost(K): K.box('stone', -.42, .42, -1, 1.28, -.4, .44, drop='b', bev=.05); K.prism('gold', 'z', [(-.2, .4), (.2, .4), (0, 1)], -.44, -.4, caps=1); K.box('stone', -.5, .5, 1.28, 1.42, -.48, .52) # the post between two lengths, its top at 1.42 m
@part(.2)
def edgeUrn(K): urn(K, 0, 1.42, .02, .9)
@part(.25)
def edgePromenade(K): # 4 m of the promenade balustrade: pale stone, a gilded fan let into the middle
    K.box('stone', -2, 2, -1, .3, -.24, .3, drop='blr'); K.box('stone', -2, 2, .88, 1.08, -.24, .28, drop='lr'); [K.box('stone', s * .95 - .1, s * .95 + .1, .3, .88, -.14, .18, drop='tb') for s in PM]; fan(K, .8, 0, .32, -.02, 7, deep=.06, zones=('gold', 'gold'), step=.3); K.box('flood', -.7, .7, .3, .36, .08, .16); [K.turn('stone', [(.09, 0), (.13, .2), (.06, .42), (.1, .6)], 6, x, .3, .02) for x in (-1.7, -1.3, 1.3, 1.7)]
@part(.25)
def edgeGranite(K): # 4 m of granite kerb, a bollard at each joint, its chain
    K.box('stoneDark', -2, 2, -1, .3, -.3, .5, drop='blr'); K.turn('ironDark', [(.26, .3), (.2, .45), (.17, .95), (.27, 1.05), (.25, 1.25), (0, 1.36)], 8, -2, 0, .12); K('ironDark', hose([(-2, .95, .12), (-1, .68, .12), (0, .6, .12), (1, .68, .12), (2, .95, .12)], .05, 4))
@part(.25)
def edgeBridge(K): # 4 m of riveted railing
    K.box('concrete', -2, 2, -.4, .3, -.3, .35, drop='blr'); K.box('ironGreen', -2, 2, .36, .5, -.1, .14, drop='lr'); K.box('ironGreen', -2, 2, 1.1, 1.26, -.14, .18, drop='lr'); K.box('ironGreen', -2.14, -1.86, .3, 1.36, -.2, .24, drop='b'); K.sheet('lattice', [(-1.86, .5, .02), (1.86, .5, .02), (1.86, 1.1, .02), (-1.86, 1.1, .02)]); [K.box('ironGreen', x - .05, x + .05, .5, 1.1, -.05, .09, drop='tb') for x in (-.95, 0, .95)]
@part(.25)
def edgeKerb(K): # 4 m of high kerb and the first metre of pavement (avenues), a brass line on it
    K.prism('stone', 'x', [(-.3, -.6), (-.3, .3), (-.22, .36), (.3, .36), (.3, -.6)], -2, 2, caps=0); K.box('pavement', -2, 2, -.2, .36, .3, 1.8, drop='blr'); K.box('gold', -2, 2, .36, .39, .42, .54, drop='blr')
@part(.25)
def edgeRopes(K): # 2.4 m of velvet rope between brass posts, for a shut street
    [(K.turn('gold', [(.2, 0), (.2, .05), (.05, .1), (.045, .9), (.1, .98), (0, 1.1)], 8, x)) for x in (-1.2,)]; K('burgundy', hose([(-1.2, .9, 0), (-.6, .66, 0), (0, .58, 0), (.6, .66, 0), (1.2, .9, 0)], .06, 5))
@part(.15)
def lampGlobe(K): # globe lamp, 5.4 m, on its own post
    K.turn('stoneDark', [(.42, -.5), (.42, .5), (.3, .6)], 8); K.turn('ironGreen', [(.22, .6), (.12, 1), (.09, 4.4), (.2, 4.6), (.2, 4.75)], 8); K.turn('gold', [(.26, 4.7), (.3, 4.82)], 8); K('lamp', blob(.42, (1, 1, 1), (0, 5.18, 0), sub=2)); K.turn('gold', [(.14, 5.56), (0, 5.8)], 6)
@part(.15)
def lampAvenue(K): # avenue lamp with five lanterns, 7.4 m, the boulevard and the exhibition
    K.turn('stoneDark', [(.5, -.5), (.5, .6), (.34, .8)], 8); K.turn('ironDark', [(.3, .8), (.16, 1.5), (.11, 5.6), (.2, 5.8), (.08, 6.4)], 8); [K('ironDark', hose([(0, 5.2, 0), (cos(a) * .7, 5.15, sin(a) * .7), (cos(a) * 1, 5.6, sin(a) * 1)], .06, 4)) for a in (i * pi / 2 for i in range(4))]; [lantern(K, cos(a) * 1, 5.6, sin(a) * 1, .7) for a in (i * pi / 2 for i in range(4))]; lantern(K, 0, 6.3, 0, .8)
@part(.15)
def lampTerrace(K): K.box('stone', -.4, .4, -1, 1.3, -.4, .4, drop='b', bev=.05); K.box('stone', -.5, .5, 1.3, 1.42, -.5, .5); lantern(K, 0, 1.42, 0, 1) # terrace lantern on its post, 2.8 m
@part(.15)
def lampPort(K): # port lamp, 7 m, one reflector over the road at -z
    K.turn('ironDark', [(.26, -.5), (.26, .8), (.13, 1), (.1, 6.4)], 8); K('ironDark', hose([(0, 6.2, 0), (0, 6.9, -.3), (0, 6.95, -1.2), (0, 6.6, -1.6)], .06, 4)); K.turn('ironGreen', [(.55, 6.2), (.4, 6.45), (.1, 6.65)], 8, 0, 0, -1.6); K.turn('lamp', [(.5, 6.2), (0, 6.22)][::-1], 8, 0, 0, -1.6)

# ---------- modules of the rows of buildings, laid on a wall at z = 0 facing +z, x centred, 4 m to a bay: shapes-extravaganza-places.js assembles them at any size ----------
@part(.1)
def mRib(K): K.box('pier', -.45, .45, 0, 1, 0, .45, drop='kbt') # 1 m of pier, stretched
@part()
def mRibCap(K): K.box('gold', -.55, .55, 0, .35, 0, .6, drop='k'); K.prism('flood', 'z', [(-.45, .35), (.45, .35), (.3, 1.5), (-.3, 1.5)], .05, .5)
@part(.35)
def mCap(K): K.box('stone', -2, 2, -.5, .9, -.4, .35, drop='lrb'); K.box('stone', -2, 2, -.15, .1, .35, .6, drop='lrk') # 4 m of parapet
@part(.35)
def mCornice(K): K.prism('stone', 'x', [(0, -.9), (.25, -.9), (.3, -.5), (.75, -.2), (.8, .15), (-.4, .3), (-.4, -.9)], -2, 2, caps=0); [K.box('stone', x - .14, x + .14, -.55, -.2, .25, .65, drop='kt') for x in (-1, 1)]
@part(.3)
def mCourse(K): K.box('stone', -2, 2, -.16, .16, 0, .3, drop='lrk')
def front4(K, w, h, sill, zone, metal='bronze', mull=3): # a show window w wide, its foot and its frame
    K.box('marble', -w / 2, w / 2, 0, sill, 0, .22, drop='kb'); K.sheet(zone, [(-w / 2, sill, .06), (w / 2, sill, .06), (w / 2, h, .06), (-w / 2, h, .06)]); [K.box(metal, x - .06, x + .06, sill, h, .06, .2, drop='ktb') for x in ([-w / 2 + .06, w / 2 - .06] + [-w / 2 + w * i / mull for i in range(1, mull)])]; [K.box(metal, -w / 2, w / 2, y - .06, y + .06, .06, .2, drop='klr') for y in (h * .74, h)]
@part(.3)
def mShopA(K): # shop, 4 x 4.4: lit window between marble piers, a gilt band, a small canopy
    front4(K, 3.3, 3.1, .5, 'shopA'); [K.box('marble', s * 1.65, s * 2, 0, 3.5, 0, .3, drop='kb') if s > 0 else K.box('marble', -2, -1.65, 0, 3.5, 0, .3, drop='kb') for s in PM]; K.box('signA', -1.9, 1.9, 3.5, 4.2, .0, .34, drop='k'); K.box('gold', -2, 2, 3.3, 3.5, 0, 1.1, drop='k'); K.box('bulbs', -1.9, 1.9, 3.16, 3.3, .3, 1.06, drop='ktb')
@part(.3)
def mShopB(K): # cafe, 4 x 4.4: folding glass, a striped awning, its band of light
    front4(K, 3.7, 3.2, .3, 'shopB', 'gold', 4); K.prism('awning', 'x', [(0, 3.4), (.1, 3.5), (1.9, 2.6), (1.9, 2.3), (1.8, 2.5)], -1.95, 1.95, caps=3); K.box('burgundy', -2, 2, 3.5, 4.2, 0, .25, drop='k'); K.box('signB', -1.5, 1.5, 3.55, 4.15, .25, .28, drop='klrtb')
@part(.3)
def mShopC(K): # jeweller, 4 x 4.4: black marble, one round-headed window, a fan over it
    K.box('marble', -2, 2, 0, 4.2, 0, .25, drop='kb'); arched(K, 0, .7, .22, 2.5, 2.5, 'shopA', 'gold', None, 6, .2, 0); fan(K, .9, 0, 3.3, .3, 7, deep=.12); [K.box('glow', s * 1.6 - .16, s * 1.6 + .16, 1.2, 2.8, .25, .36, drop='k') for s in PM]
@part(.3)
def mEntry(K): # entrance, 4 x 5: two doors under a flat canopy with bulbs
    K.box('stone', -2, 2, 0, 5, 0, .5, drop='kb'); doors(K, 2.6, 3.2, 0, .1, .5, 'gold', 2); canopy(K, 3.6, 2, 3.5, 0, .5, .45, stays=0); fan(K, 1.1, 0, 4.2, .5, 7, deep=.15)
@part(.3)
def mArcade(K): # 4 x 4.6, a round-headed arcade bay
    K.box('stone', -2, -1.45, 0, 4.4, 0, .6, drop='kb'); K.box('stone', 1.45, 2, 0, 4.4, 0, .6, drop='kb'); arched(K, 0, 0, .1, 2.9, 3.9, 'shopB', 'stone', 'bronze', 8, .5, 0); K.box('stone', -2, 2, 4.1, 4.6, 0, .75, drop='klr')
@part(.3)
def mLobby(K): # foot of a tower, 8 x 8: a tall lit door between two gilded figures
    K.box('marble', -4, 4, 0, 8, 0, .5, drop='kb'); doors(K, 4, 5.4, 0, .1, .5, 'gold', 4); fan(K, 2.6, 0, 5.4, .5, 9, deep=.3); [K.box('flood', s * 3.2 - .25, s * 3.2 + .25, .6, 6.6, .5, .8, drop='kb') for s in PM]; canopy(K, 5, 1.8, 3.9, 0, .5, .5, stays=0)
@part(.3)
def mBalcony(K): K.box('stone', -1.6, 1.6, -.2, 0, 0, 1, drop='k'); K.sheet('rail', [(-1.55, 0, .95), (1.55, 0, .95), (1.55, 1, .95), (-1.55, 1, .95)]); [K.sheet('rail', [(s * 1.55, 0, 0), (s * 1.55, 0, .95), (s * 1.55, 1, .95), (s * 1.55, 1, 0)][::-s]) for s in PM]; K.beam('gold', (-1.55, 1, .95), (1.55, 1, .95), .08); [K.prism('stone', 'x', [(0, -.9), (0, -.2), (.7, -.2)], s * 1.2 - .1, s * 1.2 + .1) for s in PM]
@part(.3)
def mBalconyRound(K): # streamlined, 3.4 m, a solid parapet with rounded ends
    P = [(-1.7, 0), (-1.7, .5)] + [(-1 + cos(a) * .7, .5 + sin(a) * .7) for a in (pi - i / 2 * pi / 2 for i in range(1, 3))] + [(1 + cos(a) * .7, .5 + sin(a) * .7) for a in (pi / 2 - i / 2 * pi / 2 for i in range(2))] + [(1.7, .5), (1.7, 0)]; K.prism('stone', 'y', P, -.2, .75); K.prism('gold', 'y', [(x * 1.01, z * 1.01) for x, z in P], .9, .98); [K.box('gold', x - .04, x + .04, .75, .9, 1.1, 1.18) for x in (-.9, 0, .9)]
@part(.3)
def mBow(K): # bow window, one storey of 4 m, 3.2 wide, stacked
    P = [(-1.6, 0), (-1.15, .9), (1.15, .9), (1.6, 0)]; K.prism('stone', 'y', P, 0, 1.1, caps=0); K.prism('pane2', 'y', [(x * .96, z * .96) for x, z in P], 1.1, 3.2, caps=0); K.prism('stone', 'y', P, 3.2, 4, caps=0); [K.beam('stone', (x, 1, z), (x, 3.3, z), .16) for x, z in P[1:3] + [(0, .88)]]
@part()
def mBowCap(K): P = [(-1.75, 0), (-1.25, 1.05), (1.25, 1.05), (1.75, 0)]; K.prism('stone', 'y', P, 0, .3); K('copper', solid([[(x * k, y, z * k) for x, z in P] for k, y in ((.95, .3), (.3, 1.3))]))
@part(.3)
def mFins(K): [K.prism('flood', 'z', [(x - .5, 0), (x + .5, 0), (x + .5, h - .4), (x, h), (x - .5, h - .4)], -.25, .25) for x, h in ((-3, 2.2), (-1.5, 3.2), (0, 4.2), (1.5, 3.2), (3, 2.2))]; [K.box('gold', x - .6, x + .6, 0, .35, -.35, .35, drop='b') for x in (-3, -1.5, 0, 1.5, 3)] # crest of blades, 8 wide, 4.2 high
@part(.3)
def mSun(K): [K.box('stone', -4 + i, 4 - i, i * 1.3, i * 1.3 + 1.3, -.5, .5, drop='b') for i in range(4)]; fan(K, 3, 0, .5, .5, 9, deep=.3) # stepped gable with its sunburst, 8 x 5.2
@part()
def mTiers(K): # crown of a tower in a 1 x 1 x 1 box: three drums of light
    for i, (w, a, b) in enumerate(((.5, 0, .34), (.36, .34, .64), (.22, .64, .86))): K.box('pier', -w, w, a, b, -w, w, drop='b'); K.box('gold', -w * 1.04, w * 1.04, b - .03, b, -w * 1.04, w * 1.04, drop='b'); [K.at(0, 0, 0, f * pi / 2, lambda: [K.box('flood', x * w - .035, x * w + .035, a, b + .05, w, w + .03, drop='kb') for x in (-.5, 0, .5)]) for f in range(4)]
    K.turn('gold', [(.1, .86), (.03, .93), (0, 1)], 6)
@part()
def mPyramid(K): K('copper', solid([[(x * k, y, z * k) for x, z in ((-.5, .5), (.5, .5), (.5, -.5), (-.5, -.5))] for k, y in ((1, 0), (1, .04), (.16, .74))])); K.turn('flood', [(.07, .74), (.055, .88)], 6); K.turn('gold', [(.08, .88), (.015, .94), (0, 1)], 6) # a 1 x 1 x 1 box
@part()
def mDrum(K): K.turn('pier', [(.5, 0), (.5, .5)], 12); K.turn('gold', [(.53, .46), (.53, .52), (.45, .52)], 12); [K.box('flood', cos(a) * .5 - .03, cos(a) * .5 + .03, .04, .46, sin(a) * .5 - .03, sin(a) * .5 + .03, drop='b') for a in (i / 8 * TAU for i in range(8))]; K.turn('copper', [(.46, .5), (.4, .68), (.25, .82), (.06, .9)], 12); K.turn('gold', [(.06, .88), (.02, .95), (0, 1)], 6) # a round crown with its dome, 1 x 1 x 1
@part(.3)
def mTank(K): [K.beam('ironDark', (x * 1.3, 0, z * 1.3), (x * 1.1, 2.8, z * 1.1), .18) for x in PM for z in PM]; K.turn('woodDark', [(1.9, 2.8), (1.8, 6)], 10); K.turn('slate', [(2.1, 6), (0, 7.4)], 10); [K.turn('ironDark', [(1.93, y), (1.93, y + .1)], 10) for y in (3.4, 5)] # water tank, 7.4 m
@part(.3)
def mPent(K): K.box('stone', -3, 3, 0, 3, -2, 2, drop='b'); K.box('stone', -3.3, 3.3, 3, 3.3, -2.3, 2.3); [K.box('glow', x - .6, x + .6, .6, 2.4, 2, 2.05, drop='kb') for x in (-1.8, 0, 1.8)]; K.rod('gold', (2, 3.3, 0), (2, 7, 0), .07, n=5) # lift house and its mast
@part(.3)
def mVent(K): K.box('iron', -1, 1, 0, 1.4, -.8, .8, drop='b'); K.turn('iron', [(.3, 1.4), (.3, 2.2), (.5, 2.3), (0, 2.6)], 7, .4); K.turn('iron', [(.25, 0), (.25, 1.9), (.4, 2), (0, 2.3)], 7, -1.6, 0, .6)
@part(.3)
def mSpot(K): spotlight(K)
@part(.3)
def mDormer(K): dormer(K, 0, 0, 0, 1.8, 2.2, 2.6)
@part(.3)
def mChimney(K): chimney(K, 0, 0, 0, 3.4, 1.5, .9)
@part(.3)
def mLoggia(K): # 8 x 4: three arches on columns, a tiled lean-to
    [arched(K, x, 0, 0, 2.2, 3.2, 'glow', 'white', None, 6, .3, 0) for x in (-2.6, 0, 2.6)]; cols(K, [(x, 1.9) for x in (-3.9, -1.3, 1.3, 3.9)], 0, 2.9, .2, 'white', 6); K.box('white', -4.1, 4.1, 2.9, 3.3, 1.6, 2.2); K.prism('clay', 'x', [(0, 4.2), (0, 4), (2.5, 3.2), (2.5, 3.4)], -4.3, 4.3)
@part(.15)
def mPorch(K): cols(K, [(x, 1.6) for x in (-1.5, 1.5)], .3, 2.9, .2, 'white', 6); K.box('white', -2, 2, 3.2, 3.6, 0, 2); rail(K, (-1.9, 1.9), (1.9, 1.9), 3.6, .9, 'rail', 'white', w=.1); doors(K, 1.8, 2.6, 0, .3, 0, 'white', 2); K.box('stone', -2.2, 2.2, -1, .3, 0, 2.2, drop='kb'); steps(K, 2.6, 0, .3, 2.2, 2, .15, .3)
@part()
def mTurret(K): # corner turret of a villa, 3.6 across, 1 m of wall to stretch under its belvedere
    K.box('stucco', -1.8, 1.8, 0, 1, -1.8, 1.8, drop='bt')
@part(.3)
def mTurretTop(K): K.box('white', -2.1, 2.1, -.1, .2, -2.1, 2.1); [K.box('white', s * 1.55 - .25, s * 1.55 + .25, .2, 2.2, q * 1.55 - .25, q * 1.55 + .25, drop='tb') for s in PM for q in PM]; K.box('glow', -1.4, 1.4, .2, 2.2, -1.4, 1.4, drop='tb'); K.box('white', -2.1, 2.1, 2.2, 2.5, -2.1, 2.1); hip(K, 'clay', -1.8, 1.8, -1.8, 1.8, 2.5, 1.5, 1.7, 1.7, .6)
@part(.15)
def mVeranda(K): K.box('white', -4, 4, 2.9, 3.1, 0, 2.6); K.box('floorStone', -4, 4, -1, .3, 0, 2.6, drop='kb'); [K.box('white', x - .08, x + .08, .3, 2.9, 2.35, 2.51, drop='tb') for x in (-3.9, -1.3, 1.3, 3.9)]; rail(K, (-3.9, 2.45), (3.9, 2.45), .3, .9, 'rail', 'white', w=.1); [K.box('glow', x - .9, x + .9, .4, 2.6, 0, .05, drop='kb') for x in (-2.4, 2.4)]; [K('lampString', hose([(-3.9, 2.8, 2.5), (0, 2.45, 2.5), (3.9, 2.8, 2.5)], .05, 3))]
@part(.15)
def mLoad(K): K.box('glow', -1.6, 1.6, .9, 4, 0, .05, drop='kb'); K.box('bottle', 1.6, 3.4, .9, 4, .06, .2, drop='k'); K.box('brickDark', -1.9, 3.7, 4, 4.5, 0, .3, drop='k'); K.box('plank', -2.4, 4, .5, .9, 0, 2, drop='k'); K.prism('iron', 'x', [(0, 5.3), (0, 5.1), (2.2, 4.5), (2.2, 4.7)], -2.6, 4.2); K.turn('ironGreen', [(.45, 4.1), (.1, 4.45)], 6, 0, 0, 1.2); K.turn('lamp', [(.4, 4.12), (0, 4.15)][::-1], 6, 0, 0, 1.2) # loading door of a shed
@part(.3)
def mHoist(K): K.beam('iron', (0, 0, -.5), (0, 0, 2.2), .25, .35, 3); K.beam('iron', (0, -1.6, 0), (0, -.1, 1.6), .15); K.rod('rope', (0, 0, 1.9), (0, -3.4, 1.9), .04, n=3); K.box('wood', -.6, .6, -4.5, -3.4, 1.3, 2.5)
@part(.3)
def mSkylight(K): K.prism('iron', 'x', [(-.9, 0), (.9, 0), (0, .9)], -2, 2); [K.sheet('glow', [(-1.8, .12, s * .84), (1.8, .12, s * .84), (1.8, .86, s * .1), (-1.8, .86, s * .1)][::s]) for s in PM]
@part()
def mVault(K): nave(K, -.5, .5, -.5, .5, 0, 1, 'glassRoof', 8, 'copper', 4, .014); [K.sheet('glass', [(s * .5, b, a) for a, b in arc(.5, 0, 0, 8, pi, 0, 1)][::s]) for s in PM] # glass vault in a 1 x 1 x 1 box
@part(.3)
def mPortal(K): # front of an exhibition pavilion, 8 x 11: two pylons, a great fan, lit doors
    K.box('stone', -4, 4, 0, 9, 0, 1, drop='kb'); doors(K, 4.4, 3.6, 0, .1, 1, 'gold', 4); fan(K, 2.9, 0, 4.4, 1, 11, deep=.35); [K.box('pier', s * 4.4 - .8, s * 4.4 + .8, 0, 10, 0, 1.8, drop='kb') for s in PM]; [K.box('flood', s * 4.4 - .25, s * 4.4 + .25, .6, 9, 1.8, 2, drop='kb') for s in PM]; [K.box('gold', s * 4.4 - .95, s * 4.4 + .95, 10, 10.35, -.1, 1.95) for s in PM]; canopy(K, 6.4, 2, 3.8, 0, 1, .5, stays=0)
def sign(s): return lambda K: (text(K, 'lamp', s, 1.7, 0, .7, .1, .1), K.box('ironDark', -len(s) * .62, len(s) * .62, .4, .6, -.1, .1), [K.beam('ironDark', (x, 0, 0), (x, 2.4, 0), .1) for x in (-len(s) * .5, 0, len(s) * .5)])
for n, s in (('Hotel', 'HÔTEL'), ('Bar', 'DANCING'), ('Casino', 'CASINO')): PARTS['mSign' + n] = sign(s); FAR['mSign' + n] = .3
@part(.3)
def mStreet(K): # wrought columns and a flagged balcony for a club front, 8 x 5
    K.box('marble', -4, 4, 0, 4.8, 0, .4, drop='kb'); doors(K, 3.4, 3.3, 0, .1, .4, 'gold', 3); [K.box('posterA', s * 2.9 - .6, s * 2.9 + .6, .8, 2.9, .4, .46, drop='ktb') for s in PM]; [K.box('gold', s * 2.9 - .72, s * 2.9 + .72, .68, 3.02, .4, .44, drop='k') for s in PM]; K.box('stone', -4.1, 4.1, 4.6, 5, 0, .8, drop='k')

SETS = {n: model(f) for n, f in PARTS.items()}; SETS.update(lights(PARTS, **FAR)); export(SETS, 'extravaganza_places', AIR)
