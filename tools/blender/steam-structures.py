# The engineering works of "steam" (Indian Steam), modelled by script: viaduct, bridge of the spiral, rock cutting, portal, footbridge, retaining walls, lodge, culvert, bollard, milestone.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/steam-structures.py -- src/maps/steam/shapes-steam-structures-blender.js
# Metres. What carries or spans the road: x across it, y along it (y = -Z of the game), the road at z = 0; exported raised by UP so that the contact shadow is that of the foot, lowered again in shapes-steam-structures.js. Zones = SKIN_STEAM.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

class Kit: # gathers volumes by zone
    def __init__(k): k.z = {}
    def __call__(k, zone, *L): # volumes, or lists of volumes
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b)
            else: k.z.setdefault(zone, []).append(b)
    def out(k, up=0): return [(z, obj(shift(join(L), z=up))) for z, L in k.z.items()]
def shift(bm, x=0, y=0, z=0, rz=0): # moves and turns a volume
    c, s = math.cos(rz), math.sin(rz)
    for v in bm.verts: a, b = v.co.x, v.co.y; v.co = Vector((a * c - b * s + x, a * s + b * c + y, v.co.z + z))
    return bm
def turn(bm): return shift(bm, rz=math.pi) # the other side of the road
def drop(bm, f): bmesh.ops.delete(bm, geom=[q for q in bm.faces if f(q.calc_center_median(), q.normal)], context='FACES'); return bm # faces nobody can see: f(centre, normal)
def hexa(P): # a box from its eight corners, the four of the bottom then the four of the top, both turning the same way
    bm = bmesh.new(); V = [bm.verts.new(p) for p in P]; [bm.faces.new([V[i] for i in q]) for q in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def slab(x0, x1, y0, y1, z0, z1): return hexa([(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])
def taper(A, z0, B, z1): return hexa([(x, y, z) for (x0, x1, y0, y1), z in ((A, z0), (B, z1)) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]) # A, B = (x0, x1, y0, y1) at the bottom, at the top
def cap(x0, x1, y0, y1, z, h, o=.12, t=.2): return [slab(x0 - o, x1 + o, y0 - o, y1 + o, z, z + t), drop(taper((x0 - o, x1 + o, y0 - o, y1 + o), z + t, ((x0 + x1) / 2 - .06, (x0 + x1) / 2 + .06, (y0 + y1) / 2 - .06, (y0 + y1) / 2 + .06), z + t + h), lambda c, n: n.z < -.9)] # a pier's cap stone
def hull(P): bm = bmesh.new(); [bm.verts.new(p) for p in P]; r = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def beam(a, b, w): return tube(a, b, w * .707, w * .707, 4) # a square timber or iron bar between two points
def across(P, x0, x1): return shift(prism(P, -x1, -x0), rz=math.pi / 2) # an outline (y, z) given a thickness along x
def arc(r, cz, a0, a1, n, c=0): return [(c + math.cos(a0 + (a1 - a0) * i / n) * r, cz + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)]
def stones(cy, cz, r, a0, a1, n, x0, x1, t=(.75, 1.05)): # the voussoirs of an arch seen in the plane (y, z), long and short by turns, standing out from x0 (in the wall) to x1; the short ones without the sides the long ones hide
    L = []; d = 1 if x1 > x0 else -1
    for i in range(n):
        a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; m = (a + b) / 2; T = Vector((0, -math.sin(m), math.cos(m))); k = x1 + d * .05 * (i % 2)
        L.append(drop(hexa([(x, cy + math.cos(q) * rr, cz + math.sin(q) * rr) for x in (x0, k) for rr, q in ((r - .02, a), (r + t[i % 2], a), (r + t[i % 2], b), (r - .02, b))]), lambda c, n, T=T, i=i: n.x * d < -.9 or i % 2 == 0 and abs(n.dot(T)) > .9))
    return L
def leaves(r, at, seed, s=(1, 1, .8), n=40): # a mass of leaves, a few broad facets
    o = bake(obj(ball(r, s, at, .7, 1.1 / r, seed, 2)), ('DECIMATE', dict(ratio=n / 80))); bm = bmesh.new(); bm.from_mesh(o.data); return bm
def fern(x, y, z, r, seed, n=6, d=(0, 0)): # fronds that rise and fall back, folded along their middle; d: they lean that way
    rnd = random.Random(seed); bm = bmesh.new()
    for i in range(n):
        a = i / n * math.tau + rnd.uniform(-.3, .3); l = r * rnd.uniform(.8, 1.15); c, s = math.cos(a), math.sin(a); w = l * .2
        A, M, L, R, T = [bm.verts.new((x + c * u - s * v + d[0] * u, y + s * u + c * v + d[1] * u, z + h)) for u, v, h in ((0, 0, 0), (l * .55, 0, l * .62), (l * .5, w, l * .42), (l * .5, -w, l * .42), (l, 0, l * .3))]
        for t in ((A, R, M), (A, M, L), (M, R, T), (M, T, L), (A, L, R), (L, T, R)): bm.faces.new(t)
    return bm

# ---------- the viaduct over the gorge ----------
UP = 34; HALF = math.pi / 2; SP = -10.6 # SP = springing of the arches
def edge(K, y0, y1, posts, step=2.2, far=0, skip=lambda y: False): # what runs along both sides of a deck: string course on corbels, parapet and its coping, posts
    ys = sorted({y0, y1, *[p for p in posts if y0 < p < y1]}); ys = ys if len(ys) > 2 or far else [y0, (y0 + y1) / 2, y1]
    for t in (lambda b: b, turn):
        f = (lambda y: y) if t is not turn else (lambda y: -y) # a half-turn swaps the two ends
        for a, b in zip(ys, ys[1:]):
            a, b = sorted((f(a), f(b))); no = lambda c, n: abs(n.y) > .9 or n.z < -.9
            K('stoneGrey', t(drop(slab(12.05, 13, a, b, -.75, -.3), lambda c, n: abs(n.y) > .9 or n.x < -.9)), t(drop(slab(12.5, 12.9, a, b, -.3, .86), no)))
            K('stone', t(drop(taper((12.42, 12.98, a, b), .86, (12.5, 12.9, a, b), 1.1), lambda c, n: abs(n.y) > .9)))
        if far: continue
        n = round((y1 - y0) / step)
        for i in range(n):
            y = y0 + (i + .5) * (y1 - y0) / n
            if not skip(y): y = f(y); K('stoneGrey', t(drop(taper((12.3, 12.55, y - .22, y + .22), -1.15, (12.3, 12.88, y - .22, y + .22), -.75), lambda c, n: n.x < -.9 or n.z > .9)))
def post(K, y, w=1.1, h=1.35): # the thicker pier of a parapet
    for t, q in ((lambda b: b, y), (turn, -y)): K('stoneGrey', t(slab(12.42, 13.2, q - w, q + w, -.75, h))); K('stone', [t(c) for c in cap(12.54, 13.12, q - w, q + w, h, .3)])
def shaft(K, y0, y1, far, yb0, yb1, bot=-UP): # a pier under its springing: impost, tapered shaft, plinth; a buttress on both faces
    no = lambda c, n: abs(n.z) > .9; m = (y0 + y1) / 2; b = min(1.3, (y1 - y0) / 2 - .2)
    K('stone', drop(taper((-13.2, 13.2, yb0, yb1), bot + 2, (-12.3, 12.3, y0, y1), SP - .7), no)); K('stoneGrey', drop(slab(-13.8, 13.8, yb0 - .5, yb1 + .5, bot, bot + 2), lambda c, n: n.z < -.9), slab(-12.7, 12.7, y0 - .3, y1 + .3, SP - .7, SP + .08))
    if not far: K('stoneGrey', drop(taper((-14.1, 14.1, m - b - .4, m + b + .4), bot + 2, (-12.95, 12.95, m - b, m + b), SP - .7), no), [t(drop(slab(12.3, 12.95, (m if t is not turn else -m) - b, (m if t is not turn else -m) + b, SP + .08, -.75), no)) for t in (lambda q: q, turn)])
def bay(far=0):
    K = Kit(); n = 3 if far else 7
    P = [(-11, -.32), (-11, -1.6)] + arc(9, SP, HALF, 0, n, -11)[1:] + arc(9, SP, math.pi, HALF, n, 11) + [(11, -.32), (0, -.32)]
    K('stone', drop(across(P, -12.3, 12.3), lambda c, q: abs(c.y) > 10.99 or c.z < SP + .01)); shaft(K, -2, 2, far, -3, 3); edge(K, -11, 11, [0], 2.2, far, lambda y: abs(y) < 1.6 or abs(y) > 8)
    if far: return K.out(UP)
    for x0, x1 in ((12.3, 12.45), (-12.3, -12.45)): K('stoneGrey', stones(-11, SP, 9, HALF, 0, 7, x0, x1), stones(11, SP, 9, HALF, math.pi, 7, x0, x1))
    post(K, 0); K('stone', slab(-12.26, 12.26, 10.9, 11.3, -1.55, -.36)); K('stoneGrey', slab(12.54, 12.86, 10.9, 11.3, -.4, 1.04), slab(-12.86, -12.54, 10.9, 11.3, -.4, 1.04)) # a tongue, a hand narrower, goes into the next bay
    return K.out(UP)
def abutment(): # the gorge at y = -6: the last half arch, a pier that rises over the parapet, the wing walls that hold the bank
    K = Kit(); P = [(-6, -.32), (-6, -1.6)] + arc(9, SP, HALF, 0, 7, -6)[1:] + [(6, SP), (6, -.32), (3, -.32)]
    K('stone', drop(across(P, -12.3, 12.3), lambda c, q: c.y < -5.99 or c.z < SP + .01)); shaft(K, 3, 6, 0, 2.4, 6.2); edge(K, -6, 6, [3], 2.2, 0, lambda y: y > 2 or y < -3)
    for x0, x1 in ((12.3, 12.45), (-12.3, -12.45)): K('stoneGrey', stones(-6, SP, 9, HALF, 0, 7, x0, x1))
    for t, q in ((lambda b: b, 1), (turn, -1)): # tall end piers, then the wing walls
        a, b = sorted((3.1 * q, 5.9 * q)); K('stoneGrey', t(slab(12.42, 13.9, a, b, SP, 2.1)), t(slab(12.4, 14.1, a - .12, b + .12, -.75, -.3))); K('stone', [t(c) for c in cap(12.62, 13.82, a + .08, b - .08, 2.1, .6, .2, .28)])
        def wing(z, bm): K(z, t(shift(shift(bm, rz=.75 * q), 13.2, 4.6 * q)))
        wing('stone', prism([(0, -UP + 2), (9, -UP + 2), (9, -8.2), (6, -8.2), (6, -5.6), (3, -5.6), (3, -3), (0, -3)], -.6, .6)); [wing('stoneGrey', slab(3 * i - .05, 3 * i + 3.15, -.75, .75, z, z + .35)) for i, z in enumerate((-3, -5.6, -8.2))]; wing('stoneGrey', slab(8.4, 9.8, -.95, .95, -UP + 2, -7.4)); [wing('stone', c) for c in cap(8.5, 9.7, -.85, .85, -7.4, .4)]
    return K.out(UP)

# ---------- the bridge of the spiral ----------
DEEP = 28.5
def bridge(far=0): # 40 m, one segmental arch of 31 m: the lower road crosses at 80 degrees, its corners need more than its width
    K = Kit(); r = (15.5 ** 2 + 8.5 ** 2) / 17; cz = -3.5 - r; a = math.asin((-12 - cz) / r); n = 8 if far else 14; no = lambda c, q: abs(q.z) > .9
    P = [(-20, -.32), (-20, -12), (-15.5, -12)] + arc(r, cz, math.pi - a, a, n)[1:-1] + [(15.5, -12), (20, -12), (20, -.32)]
    K('stone', drop(across(P, -12.3, 12.3), lambda c, q: abs(c.y) > 19.99 or c.z < -11.99 and q.z < -.9)); edge(K, -20, 20, [] if far else [-15, -10, -5, 0, 5, 10, 15], 2, far, lambda y: abs(y) > 15.4)
    for s in (-1, 1):
        q = lambda a, b: tuple(sorted((s * a, s * b)))
        K('stone', drop(taper((-13, 13, *q(15.5, 20)), -DEEP, (-12.3, 12.3, *q(15.5, 20)), -12.6), no)); K('stoneGrey', slab(-12.65, 12.65, *q(15.25, 20), -12.7, -11.95), slab(-13.5, 13.5, *q(15.25, 20), -DEEP, -24.2))
        for t in (lambda b: b, turn): # battered buttresses, their set-off and the tall pier over them
            y0, y1 = q(15.9, 19.4); y0, y1 = (y0, y1) if t is not turn else (-y1, -y0)
            K('stoneGrey', t(drop(taper((12, 15, y0 - .25, y1 + .25), -DEEP, (12, 13.5, y0, y1), -1.5), no)), t(taper((12.2, 13.8, y0 - .2, y1 + .2), -1.5, (12.2, 13.6, y0, y1), -.75)), t(slab(12.42, 13.5, y0 + .3, y1 - .3, -.75, 1.6))); K('stone', [t(c) for c in cap(12.54, 13.4, y0 + .4, y1 - .4, 1.6, .45, .12, .25)])
    if far: return K.out(DEEP)
    for x0, x1 in ((12.3, 12.55), (-12.3, -12.55)): K('stoneGrey', stones(0, cz, r, math.pi - a, a, 23, x0, x1, (1.15, 1.5)))
    for t in (lambda b: b, turn):
        K('stone', t(taper((12.3, 12.95, -.55, .55), -3.7, (12.3, 13.05, -.8, .8), -.75))) # keystone
        for y in (-10, -5, 5, 10): K('stoneGrey', t(slab(12.44, 13.02, y - .4, y + .4, -.3, 1.2))); K('stone', [t(c) for c in cap(12.54, 12.92, y - .3, y + .3, 1.2, .2, .1, .14)])
        for y in (-12.7, 12.7): K('rust', t(shift(tube((12.25, y, -4.6), (12.48, y, -4.6), .62, .5, 8)))) # tie plates
    return K.out(DEEP)
def approach(): # solid block, 10 m: two tiers of blind arches on both faces
    K = Kit(); K('stone', drop(slab(-12.1, 12.1, -5, 5, -26, -.32), lambda c, n: n.z < -.9)); edge(K, -5, 5, [], 3.3)
    for t in (lambda b: b, turn):
        for z0, z1, w, sp in ((-26, -13.2, 6.4, -18.6), (-13.2, -.75, 6.4, -6)):
            P = [(-5, z0), (-w / 2, z0)] + arc(w / 2, sp, math.pi, 0, 8) + [(w / 2, z0), (5, z0), (5, z1), (-5, z1)]; K('stone', t(drop(across(P, 12.1, 12.8), lambda c, n: n.x < -.9 or abs(n.z) > .95 and abs(c.z - sp) > w / 2 + .1 or abs(c.y) > 4.99))); K('stoneGrey', [t(q) for q in stones(0, sp, w / 2, math.pi, 0, 7, 12.7, 12.95, (.6, .85))])
        K('stoneGrey', t(slab(12, 13.05, -5, 5, -13.6, -13.05)), t(slab(12, 13.25, -5, 5, -26, -24.4)), t(slab(12.42, 13.1, -.7, .7, -.75, 1.35)), [t(taper((12, 13.3, y - .8, y + .8), -24.4, (12, 13, y - .8, y + .8), -1.6)) for y in (-4.2, 4.2)]); K('stone', [t(c) for c in cap(12.56, 13, -.6, .6, 1.35, .3)])
    return K.out(26)

# ---------- the rock cutting ----------
BEDS = (3.5, 1.3, 3.9, 1.5, 3.0, 2.6); DIP = .14 # the strata lean along the road; a step between two lengths is a fault
def cutting(k, wall=0): # 9 m along y, the face at x = 0, the body behind
    K = Kit(); rnd = random.Random(40 + k + 9 * wall); top = (13.4, 15.2, 12.3)[k]; lean = lambda h: .1 + h * .17 + (1.5 if wall else 0); u = rnd.uniform; z = 4.6 if wall else 0
    K('rock', hexa([(1.8, -4.7, -2), (9, -4.7, -2), (9, 4.7, -2), (1.8, 4.7, -2), (lean(top) + 1.6, -4.7, top - .6), (9.4, -4.7, top - .6), (9.4, 4.7, top - .6), (lean(top) + 1.6, 4.7, top - .6)]))
    for i, h in enumerate(BEDS):
        z1 = z + h; cuts = [-4.8, *([u(-2.6, 2.6)] if h < 2 else sorted((u(-3, -.8), u(.6, 3.2)))), 4.8]
        for a, b in zip(cuts, cuts[1:]):
            x = lean(z) + (u(.5, .9) if h < 2 else u(0, 1.1)); s = u(-.55, .55); F = lambda e: max(0, x + e); lo = lambda y: -2 if i == 0 and not wall else max(z + DIP * y, 4.6 if wall else -2) - .15; hi = lambda y: z1 + DIP * y + .1
            q = u(.15, .4) * (b - a); e = u(.6, 1.3) # q, e: the corner split off, on one side or the other
            P = [(x + 3.8, y, f(y)) for y in (a, b) for f in (lo, hi)] + [(F(-s), a, lo(a)), (F(s), b, lo(b)), (F(u(.1, .5) - s), a, hi(a) - .1), (F(u(.1, .5) + s), b, hi(b) - .1)]
            c = 5 if rnd.random() < .5 else 7; X, Y, Z = P[c]; P[c:c + 1] = [(X + e, Y, Z), (X, Y - q, Z)]; X, Y, Z = P[4]; P[4:5] = [(X + e * .7, Y, Z), (X, Y + q * .7, Z)]
            K('stoneGrey' if h < 2 else 'rock', drop(hull(P), lambda c, n: n.x > .8 or c.z > top + 2))
        z = z1
        if z > top - 1.2: break
    top = z
    if not wall: # fallen blocks and the wet foot
        for y, r in ((-2.9, .55), (2.2, .75)): K('rock', hull([(1.0 + math.cos(q * 1.26 + y) * r * rnd.uniform(.6, 1), y + math.sin(q * 1.26 + y) * r * 1.3, -.3 + h * r) for q in range(5) for h in (0, rnd.uniform(.8, 1.4))]))
    x = lean(top); g = [(x + .5 + u(0, .5), y, top - .2 + DIP * y) for y in (-4.8, -1.6, 1.6, 4.8)]; K('grass', hull([p for q in g for p in (q, (q[0] + .8, q[1], q[2] + .7 + u(0, .4)))] + [(9.6, y, top + e + DIP * y) for y in (-4.8, 4.8) for e in (-1, 1.3)]))
    K('leafDark', leaves(1.3, (x + 2.2, -2.6 + k, top + 1.2), k), leaves(1.0, (x + 1.5, 2.8 - k * .6, top + .9), k + 5)); K('leaf', leaves(.9, (x + .9, .6 - k, top + .5), k + 9), leaves(.8, (lean(8.7) + .9, 3 - 2.6 * k, 8.9), k + 3, (.7, 1.3, .7)))
    zs = [q for q in (4.8, 8.7, 10.2)] if not wall else [8.1, 9.4, 5.1]
    for i, h in enumerate(zs): K('leaf', fern(lean(h) + .7, (-3.2, 1.2, 3.4)[(i + k) % 3], h, 1.35, 20 * k + i, 6, (-.35, 0)))
    if wall: # a battered masonry wall at the foot, its pilasters, coping and weep holes
        K('stone', drop(hexa([(0, -4.65, -2), (3.4, -4.65, -2), (3.4, 4.65, -2), (0, 4.65, -2), (.55, -4.65, 4.7), (3.4, -4.65, 4.7), (3.4, 4.65, 4.7), (.55, 4.65, 4.7)]), lambda c, n: n.z < -.9 or n.x > .9)); K('stone', slab(.3, 1.5, -4.62, 4.62, 4.7, 5)); K('stoneGrey', [taper((-.02, 1.5, y - .6, y + .6), -2, (.3, 1.5, y - .5, y + .5), 4.7) for y in (-2.25, 2.25)], slab(.02, 1.5, -4.6, 4.6, -.6, .5)); K('dark', [slab(.2, .9, y - .14, y + .14, 1.3, 1.65) for y in (-3.6, 0, 3.6)])
    return K.out(2)
def portal(): # the mouth of the cutting: two battered towers, a flat arch between them, thin at its crown
    K = Kit(); r = (13 ** 2 + 2.6 ** 2) / 5.2; cz = 12.8 - r; a = math.asin((10.2 - cz) / r); n = 12; P = [(-13, 10.2)] + arc(r, cz, math.pi - a, a, n)[1:-1] + [(13, 10.2), (13.4, 14.6), (4, 14.6), (3, 15.4), (-3, 15.4), (-4, 14.6), (-13.4, 14.6)]
    K('stone', prism(P, -1.1, 1.1)); K('stoneGrey', slab(-3.3, 3.3, -1.35, 1.35, 15.4, 15.75), [slab(*sorted((s * 3.9, s * 13.4)), -1.35, 1.35, 14.6, 14.95) for s in (-1, 1)])
    for s in (-1, 1): K('stoneGrey', [shift(q, rz=s * math.pi / 2) for q in stones(0, cz, r, math.pi - a, a, 19, 1.0, 1.3, (.85, 1.1))]) # the two faces
    for s in (-1, 1):
        X = lambda a, b: tuple(sorted((s * a, s * b)))
        K('stone', taper((*X(13, 19.4), -2.3, 2.3), -2, (*X(13, 18.4), -1.8, 1.8), 15)); K('stoneGrey', slab(*X(13, 19.8), -2.7, 2.7, -2, 1.2), slab(*X(13, 18.9), -2.15, 2.15, 9.5, 10.1), slab(*X(12.8, 18.8), -2.2, 2.2, 15, 15.6), taper((*X(13.5, 18), -1.5, 1.5), 15.6, (*X(13.9, 17.6), -1.1, 1.1), 17)); K('stone', cap(*X(14, 17.5), -1, 1, 17, .9, .35, .3))
        for y in (-1, 1): # a slit in a frame on each face, and corner stones
            f = lambda d, e: tuple(sorted((y * d, y * e))); m = s * 15.8; K('stoneGrey', slab(m - .95, m + .95, *f(1.7, 2.16), 11, 14.2), [slab(*X(13, 14.1 if i % 2 else 13.8), *f(1.6, 2.32 - .034 * h), h, h + .75) for i, h in enumerate((1.9, 3.4, 4.9, 6.4, 7.9))]); K('dark', slab(m - .4, m + .4, *f(1.7, 2.22), 11.4, 13.8))
        K('stoneGrey', [slab(*X(18.6, 21.5 + 1.2 * i), -.9, .9, -2, h) for i, h in enumerate((9.5, 6.4, 3.6))]); K('leaf', leaves(1.1, (s * 20.2, .1, 9.8), 3 + s), leaves(.9, (s * 22.2, 0, 6.6), 8 + s)) # stepped side walls into the rock
    K('stone', taper((-.6, .6, -1.5, 1.5), 12.5, (-.95, .95, -1.6, 1.6), 15.3))
    return K.out(2)

# ---------- the footbridge of the bazaar ----------
def footbridge():
    K = Kit(); Z = 9.1; no = lambda c, n: False
    K('iron', [drop(slab(-13.8, 13.8, y - .09, y + .09, Z, Z + .3), no) for y in (-1.8, 1.8)], [slab(-13.8, 13.8, y - .09, y + .09, Z + 1.75, Z + 1.93) for y in (-1.8, 1.8)])
    K('plank', slab(-17.8, 17.8, -1.7, 1.7, Z + .25, Z + .42)); w = 27.6 / 12
    for y in (-1.8, 1.8):
        for i in range(12): a, b = -13.8 + i * w, -13.8 + (i + 1) * w; K('iron', beam((a, y, Z + (.2 if i % 2 else 1.8)), (b, y, Z + (1.8 if i % 2 else .2)), .13))
        K('woodDark', [drop(slab(-13.8 + i * w - .07, -13.8 + i * w + .07, y - .07, y + .07, Z + .2, Z + 1.8), lambda c, n: abs(n.z) > .9) for i in range(1, 12)])
    for s in (-1, 1):
        X = lambda a, b: tuple(sorted((s * a, s * b)))
        for x in (14, 17.4):
            for y in (-1.75, 1.75): K('wood', drop(slab(s * x - .19, s * x + .19, y - .19, y + .19, .9, 12.3), lambda c, n: abs(n.z) > .9)); K('stone', taper((s * x - .5, s * x + .5, y - .5, y + .5), -1.5, (s * x - .36, s * x + .36, y - .36, y + .36), 1.1))
        K('woodDark', [slab(*X(13.75, 17.65), y - .12, y + .12, z, z + .3) for y in (-1.75, 1.75) for z in (4.6, Z - .25, 12.1)], [slab(s * x - .12, s * x + .12, -1.8, 1.8, z, z + .3) for x in (14, 17.4) for z in (4.6, 12.1)], [beam((s * 14, y, a), (s * 17.4, y, b), .2) for y in (-1.75, 1.75) for a, b in ((1.2, 4.6), (Z - .2, 4.9))])
        K('cream', [slab(*X(13.2, 18.2), y - .05, y + .05, 11.85, 12.35) for y in (-2.45, 2.45)], [slab(s * x - .05, s * x + .05, -2.45, 2.45, 11.85, 12.35) for x in (13.2, 18.2)]) # fascia of the roof
        K('tin', hexa([(s * 12.95, -2.7, 12.3), (s * 18.45, -2.7, 12.3), (s * 18.45, 2.7, 12.3), (s * 12.95, 2.7, 12.3), (s * 14.9, -.08, 14.1), (s * 16.5, -.08, 14.1), (s * 16.5, .08, 14.1), (s * 14.9, .08, 14.1)])); K('iron', [lathe([(.05, 0), (.16, .25), (0, .8)], 5, (s * x, 0, 14.05)) for x in (14.9, 16.5)])
        # the stairs: outwards to a landing, then back to the ground
        for x0, z0, x1, z1, y0, y1 in ((17.8, Z + .4, 22.6, 4.75, -1.8, -.1), (22.6, 4.75, 17.9, 0, .1, 1.8)):
            K('wood', [beam((s * x0, y, z0 - .15), (s * x1, y, z1 - .15), .26) for y in (y0, y1)]); K('plank', [slab(s * (x0 + (x1 - x0) * (i + .5) / 8) - .33, s * (x0 + (x1 - x0) * (i + .5) / 8) + .33, y0, y1, z0 + (z1 - z0) * (i + .5) / 8 - .06, z0 + (z1 - z0) * (i + .5) / 8 + .06) for i in range(8)])
            y = y0 if y0 < -1 else y1; K('woodDark', beam((s * x0, y, z0 + 1), (s * x1, y, z1 + 1), .12), [slab(s * x - .06, s * x + .06, y - .06, y + .06, z - .1, z + 1) for x, z in (((x0 + x1) / 2, (z0 + z1) / 2), (x1, z1))])
        K('plank', slab(*X(22.4, 24.2), -1.9, 1.9, 4.6, 4.78)); K('wood', [slab(s * x - .14, s * x + .14, y - .14, y + .14, -1, 5.8 if x > 23 else 4.6) for x in (22.7, 24.05) for y in (-1.75, 1.75)]); K('woodDark', slab(*X(24, 24.12), -1.8, 1.8, 5.6, 5.75), slab(*X(24, 24.12), -1.8, 1.8, 5.15, 5.25))
    return K.out()

# ---------- walls and small works ----------
def retaining(): # 12 m along x, 8 m high, the front towards -y; half a buttress at each end: lengths join
    K = Kit(); K('stone', drop(slab(-6, 6, -.9, 1.9, -2, 7.5), lambda c, n: n.z < -.9))
    for x in (-3, 3):
        P = [(x - 3, 0), (x - 1.95, 0)] + arc(1.95, 3.7, math.pi, 0, 7, x) + [(x + 1.95, 0), (x + 3, 0), (x + 3, 6.9), (x - 3, 6.9)]; K('stone', drop(prism(P, -1.45, -.9), lambda c, n: n.y > .9)); K('stoneGrey', [shift(q, rz=math.pi / 2) for q in stones(-x, 3.7, 1.95, math.pi, 0, 9, -1.4, -1.57, (.5, .7))])
        K('dark', [slab(x + d - .13, x + d + .13, -1.0, -.86, z, z + .3) for d, z in ((-1, 1.6), (.9, 1.6), (0, 3.6))])
    for a, b in ((-6, -5.45), (-.55, .55), (5.45, 6)): K('stoneGrey', taper((a, b, -2.2, -.9), -2, (a, b, -1.6, -.9), 6.9))
    K('stoneGrey', slab(-6, 6, -1.7, -.9, -2, .5), slab(-6, 6, -1.7, 1.95, 7.5, 7.85), slab(-6, 6, -1.6, -.9, 6.9, 7.5)); K('grass', hull([(x, y, z) for x in (-5.95, 5.95) for y, z in ((-1, 7.8), (-.4, 8.15), (1.9, 8.3), (1.9, 7.8))]))
    K('leaf', [leaves(r, (x, y, z), i, (1.3, .9, .8)) for i, (r, x, y, z) in enumerate(((.8, -4.2, -.5, 8.2), (.9, 4.4, .2, 8.4)))], fern(-1.6, -1.1, 7.8, 1.2, 4, 6, (0, -.3)), fern(3, -1.2, 7.8, 1, 5, 6, (0, -.3))); K('leafDark', leaves(1.1, (-1.2, .8, 8.6), 7), leaves(.9, (-3.6, -1.5, 7.6), 8, (1.3, .5, 1)), leaves(.7, (3.4, -1.55, 7.5), 9, (1.3, .5, .9))); K('flower', leaves(.55, (2.6, -.2, 8.5), 11))
    return K.out(2)
def drystone(): # 6 m, rough stones round a core, a row of stones on edge as coping
    K = Kit(); rnd = random.Random(5); K('rock', drop(taper((-3, 3, -.36, .36), -.3, (-3, 3, -.24, .24), .85), lambda c, n: n.z < -.9)); x = -3
    while x < 2.95: w = min(rnd.uniform(.42, .75), 3 - x); w = 3 - x if 3 - x - w < .3 else w; h = rnd.uniform(1.0, 1.14); K('stoneGrey', drop(taper((x + .01, x + w - .01, -.33, .33), .8, (x + .06, x + w - .06, -.24, .24), h), lambda c, n: n.z < -.9)); x += w
    for i in range(7):
        x = -2.6 + i * .86; z = (.1, .42, .22)[i % 3]; w = rnd.uniform(.28, .42)
        for s in (-1, 1): y = s * (.34 - z * .1); K('stone' if i % 2 else 'stoneGrey', drop(taper((x - w, x + w, min(y, y + s * .1), max(y, y + s * .1)), z - .14, (x - w + .08, x + w - .05, min(y, y + s * .05), max(y, y + s * .05)), z + .2), lambda c, n: n.y * s < -.5 or n.z < -.9))
    return K.out()
def lodge(): # 18 x 12 x 9 m: the engineers' house, its workshop lower on the right, a porch between, the front towards -y
    K = Kit(); no = lambda c, n: n.z < -.9
    def roof(x0, x1, y0, y1, z, h, o=.6): K('slate', hexa([(x0 - o, y0 - o, z), (x1 + o, y0 - o, z), (x1 + o, y1 + o, z), (x0 - o, y1 + o, z), (x0 + 2, (y0 + y1) / 2 - .1, z + h), (x1 - 2, (y0 + y1) / 2 - .1, z + h), (x1 - 2, (y0 + y1) / 2 + .1, z + h), (x0 + 2, (y0 + y1) / 2 + .1, z + h)])); K('cream', slab(x0 - o + .1, x1 + o - .1, y0 - o + .1, y1 + o - .1, z - .25, z))
    def opening(x, y, w, h, z, d=0, arch=1): K('stoneGrey', slab(x - w / 2 - .25, x + w / 2 + .25, y - .16, y + .1, z - .25, z + h + .3), slab(x - .22, x + .22, y - .26, y, z + h, z + h + .5)); K('bottle' if d else 'window', slab(x - w / 2, x + w / 2, y - .22, y, z, z + h)); (None if d else K('cream', slab(x - .05, x + .05, y - .27, y, z, z + h), slab(x - w / 2, x + w / 2, y - .27, y, z + h * .55, z + h * .55 + .1)))
    K('stoneGrey', slab(-8.9, 8.9, -3.6, 5.9, -2.5, .5), slab(-8.9, 2.9, -5.8, -3.6, -2.5, .4)); K('stone', slab(-8.5, 1.5, -3.2, 5.5, .5, 6)); roof(-8.5, 1.5, -3.2, 5.5, 6.2, 2.7); K('stone', slab(1.5, 8.5, -2, 5, .5, 4.2)); K('slate', prism([(1.5, 5.8), (9, 4.1), (9, 4.35), (1.5, 6.1)], -2.6, 5.6)); K('stone', prism([(1.5, 4.2), (8.5, 4.2), (1.5, 5.75)], -2, 5))
    K('stoneGrey', slab(-8.6, 1.6, -3.32, 5.6, 3.25, 3.5), [slab(*q, .5, 6) for q in ((-8.68, -7.9, -3.38, -2.6), (.9, 1.68, -3.38, -2.6), (-8.68, -7.9, 4.9, 5.68), (.9, 1.68, 4.9, 5.68), (7.8, 8.66, -2.16, -1.3))][:4], slab(7.8, 8.66, -2.16, -1.3, .5, 4.1))
    for x in (-6.4, -.6): opening(x, -3.2, 1.2, 1.7, 1.2)
    for x in (-6.4, -3.5, -.6): opening(x, -3.2, 1.1, 1.35, 4.15)
    opening(-3.5, -3.2, 1.4, 2.4, .55, 1); opening(4.8, -2, 3, 3, .5, 1)
    K('dark', [slab(*sorted((s, s * 1.0 - .1 if s < 0 else s + .1)), y - .6, y + .6, z, z + 1.5) for s, y, z in ((-8.52, -.8, 1.2), (-8.52, 3, 1.2), (-8.52, -.8, 4.1), (-8.52, 3, 4.1), (8.48, 1.5, 1.6))]); K('stoneGrey', [slab(*sorted((s, s + .16 * (1 if s > 0 else -1))), y - .85, y + .85, z - .25, z) for s, y, z in ((-8.5, -.8, 1.2), (-8.5, 3, 1.2), (-8.5, -.8, 4.1), (-8.5, 3, 4.1), (8.5, 1.5, 1.6))])
    K('tin', hexa([(-8.8, -5.9, 3.0), (2.4, -5.9, 3.0), (2.4, -3.2, 3.75), (-8.8, -3.2, 3.75), (-8.8, -5.9, 3.12), (2.4, -5.9, 3.12), (2.4, -3.2, 3.87), (-8.8, -3.2, 3.87)])); K('bottle', [drop(slab(x - .1, x + .1, -5.65, -5.45, .4, 3.05), lambda c, n: abs(n.z) > .9) for x in (-8.5, -5.9, -4.6, -2.4, -.4, 2.1)], slab(-8.6, 2.2, -5.68, -5.42, 2.8, 3.05))
    K('stoneGrey', slab(-4.6, -2.4, -6, -5.75, -2.5, .15), slab(-7.4, -6.2, 1, 2, 6.5, 9.0), slab(-7.55, -6.05, .85, 2.15, 8.7, 9), slab(5.6, 6.5, 2.5, 3.4, 4.2, 6.6)); K('brick', [lathe([(.22, 0), (.17, .6)], 6, (x, 1.5, 9)) for x in (-7.1, -6.5)])
    K('jute', leaves(.45, (6.9, -2.7, .8), 2, (1, .8, .8))); K('wood', slab(7.1, 8.3, -3.3, -2.3, .5, 1.4)); K('iron', beam((8.2, -3.1, 0), (8.2, -3.1, 5.4), .16), slab(7.55, 8.3, -3.18, -3.02, 5.2, 5.32)); K('brass', lathe([(.12, 0), (.2, .1), (.16, .45), (0, .62)], 6, (7.6, -3.1, 4.55)))
    return K.out()
def culvert(): # 6 x 4 x 3 m, the stream along y
    K = Kit(); P = [(-3, -1.5), (-1.25, -1.5)] + arc(1.25, 1, math.pi, 0, 8) + [(1.25, -1.5), (3, -1.5), (3, 2.6), (-3, 2.6)]; K('stone', drop(prism(P, -1.7, 1.7), lambda c, n: n.z < -.9)); K('stoneGrey', slab(-3.15, 3.15, -2, 2, 2.6, 3))
    for s in (-1, 1): K('stoneGrey', [shift(q, rz=s * math.pi / 2) for q in stones(0, 1, 1.25, math.pi, 0, 9, 1.65, 1.85, (.4, .56))], taper((s * 2.3 - .45, s * 2.3 + .45, -2, 2), -1.5, (s * 2.3 - .35, s * 2.3 + .35, -1.85, 1.85), 2.6))
    K('leaf', leaves(.45, (2.7, -1.9, .1), 3), leaves(.4, (-2.8, 1.9, .1), 4)); return K.out(1.5)
def bollard(): K = Kit(); K('white', lathe([(.27, .1), (.24, .62), (.2, .8), (.13, .9), (0, .93)], 8)); K('stoneGrey', lathe([(.36, -.4), (.34, .12), (.27, .16)], 8)); return K.out(.4)
def milestone(): # faces +X
    K = Kit(); P = [(-.26, .2), (-.26, .82)] + arc(.26, .82, math.pi, 0, 6)[1:-1] + [(.26, .82), (.26, .2)]; K('white', across(P, -.11, .11)); K('stoneGrey', taper((-.26, .26, -.4, .4), -.4, (-.2, .2, -.34, .34), .22)); K('paintBlack', slab(.1, .125, -.19, .19, .72, .78), slab(.1, .125, -.12, -.05, .34, .64), slab(.1, .125, .03, .1, .34, .64)); return K.out(.4)

export({'bay': bay(), 'bayFar': bay(1), 'abutment': abutment(), 'bridge': bridge(), 'bridgeFar': bridge(1), 'approach': approach(), 'cutting0': cutting(0), 'cutting1': cutting(1), 'cutting2': cutting(2), 'cuttingWall': cutting(1, 1), 'portal': portal(), 'footbridge': footbridge(),
    'retaining': retaining(), 'drystone': drystone(), 'lodge': lodge(), 'culvert': culvert(), 'bollard': bollard(), 'milestone': milestone()}, 'steam_structures')
