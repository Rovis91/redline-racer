# The places of "speedland" (Speedland 1975): the gates, landmarks and machines of the six zones, what carries the road and the stunts, the modules of its stands, and the models of its rows of pavilions, halls, kiosks, motels and houses.
# Frame of the game, as in london.py whose kit it uses: metres, x along the length of the volume, y up, the front towards +z, origin at the foot in the middle. What crosses the road (gates, arches, viaduct): x along the travel, its words towards -x. What moves: origin on its axle, its hook or its track.
# "accent", "accent2", "paint", "seat": dressed in another colour by shapes-speedland-places.js. Zones f...: drawn walls, fitted in whole bays of 4 m by the same file. "print:..." the cells of its printed sheet.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/speedland-places.py -- src/maps/speedland/shapes-speedland-places-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import london; from london import *
PARTS = {}; FAR = {}; AIR = set() # FAR: { part: detail its light version may lose, metres }
def part(far=0, air=0):
    def reg(f): PARTS[f.__name__] = f; far and FAR.update({f.__name__: far}); air and AIR.add(f.__name__); return f
    return reg
mix = lambda a, b, t: a + (b - a) * t
def smooth(t): t = max(0, min(1, t)); return t * t * (3 - 2 * t)

# ---------- shared pieces ----------
def words(K, zone, s, h, x, y, z, deep=.3, fat=.02, wide=0): # fat raised letters h m high, centred on x, their foot at y, their back on z, facing +z; wide: the most they may measure; from afar, their faces alone
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = h * 1.37; c.align_x = 'CENTER'; c.resolution_u = 1; c.extrude = 0 if london.LOW else deep / 2; c.offset = fat * h; o = bpy.data.objects.new('t', c); C.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.004 * h); bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.9], context='FACES'); w = max(v.co.x for v in bm.verts) - min(v.co.x for v in bm.verts); k = min(1, wide / w) if wide else 1
    for v in bm.verts: v.co = Vector((v.co.x * k + x, v.co.y + y, v.co.z + z + deep * (1 if london.LOW else .5)))
    K(zone, bm)
def patch(f, nu, nv, t=.3, close=0): # a curved slab: its top goes through f(u, v), u and v from 0 to 1, t thick downwards; close: u turns all the way round
    if london.LOW: nu, nv = max(3, round(nu * .6)), max(2, round(nv * .6))
    bm = bmesh.new(); m = nu if close else nu + 1; A = [[bm.verts.new(f(i / nu, j / nv)) for j in range(nv + 1)] for i in range(m)]; B = [[bm.verts.new((v.co.x, v.co.y - t, v.co.z)) for v in r] for r in A]
    for i in range(nu):
        k = (i + 1) % m
        for j in range(nv): bm.faces.new((A[i][j], A[i][j + 1], A[k][j + 1], A[k][j])); bm.faces.new((B[i][j], B[k][j], B[k][j + 1], B[i][j + 1]))
        for j, s in ((0, 1), (nv, -1)): bm.faces.new([A[i][j], A[k][j], B[k][j], B[i][j]][::s])
    if not close:
        for i, s in ((0, -1), (nu, 1)): [bm.faces.new([A[i][j], A[i][j + 1], B[i][j + 1], B[i][j]][::s]) for j in range(nv)]
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def truss(K, zone, a, b, w0, w1=0, n=6, t=.3, d=0, faces=4): # a square girder between two points: four chords, crossed bars; w0, w1: its width at each end; d: its depth against its width
    w1 = w1 or w0; d = d or 1; n = max(2, round(n * .6)) if london.LOW else n; s, u = frame(a, b); A, B = Vector(a), Vector(b); P = lambda k, i, j: tuple(A.lerp(B, k) + (s * i + u * j * d) * mix(w0, w1, k) / 2); Q = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    for q in Q: K.beam(zone, P(0, *q), P(1, *q), t)
    for f in range(faces):
        p, q = Q[f], Q[(f + 1) % 4]
        for i in range(n): c, e = (p, q) if (i + f) % 2 else (q, p); K.beam(zone, P(i / n, *c), P((i + 1) / n, *e), t * .6); i and not london.LOW and K.beam(zone, P(i / n, *p), P(i / n, *q), t * .5)
def holed(K, zone, axis, u0, u1, v0, v1, r, a, b, n=8): # a plate u0..u1 x v0..v1 with a round hole in its middle, in two halves
    c, d = (u0 + u1) / 2, (v0 + v1) / 2; H = [(c + cos(-pi / 2 + i / n * pi) * r, d + sin(-pi / 2 + i / n * pi) * r) for i in range(n + 1)]
    K.prism(zone, axis, [(c, v0), (u1, v0), (u1, v1), (c, v1)] + H[::-1], a, b); K.prism(zone, axis, [(c, v1), (u0, v1), (u0, v0), (c, v0)] + [(2 * c - x, y) for x, y in H], a, b)
def bulbs(K, P, step=1.2, r=.17, zone='bulb'): # round bulbs along a line of points
    if london.LOW: return K(zone, hose(P, r * .5, 3))
    L = [Vector(p) for p in P]; d = 0
    for a, b in zip(L, L[1:]):
        l = (b - a).length
        while d < l: p = a.lerp(b, d / l); K(zone, ball(r, (1, 1, 1), tuple(p), sub=1)); d += step
        d -= l
def dots(K, zone, pts, r): [K(zone, ball(r, (1, 1, 1), p, sub=1)) for p in pts]
def star(K, zone, r, x, y, z, n=8, core=.16, flat=.5, ph=pi / 2, short=.55): # a star of n spikes standing across z, one long one short
    for i in range(n):
        a = ph + i / n * TAU; l = r * (1 if i % 2 == 0 else short); K.rod(zone, (x, y, z), (x + cos(a) * l, y + sin(a) * l, z), r * core * flat, .02, 4)
    K(zone, ball(r * core, (1, 1, 1), (x, y, z), sub=2))
def lathe3(K, zone, P, n, x=0, y=0, z=0, **o): K.turn(zone, P, n, x, y, z, **o)
def disc3(K, zone, r, y, h, n=24, x=0, z=0, lip=0): K.turn(zone, [(0, 0), (r - lip, 0), (r, h * .35), (r, h * .65), (r - lip, h), (0, h)] if lip else [(0, 0), (r, 0), (r, h), (0, h)], n, x, y, z)
def mushroom(K, zone, r0, r1, h, x=0, y=0, z=0, n=12, rim=.35, foot=3): # a concrete column that opens into a round roof
    K.turn(zone, [(r0 * 1.15, -foot), (r0, .5), (r0 * .92, h * .45), (r0 * 1.15, h * .66), (mix(r0, r1, .25), h * .82), (mix(r0, r1, .6), h * .93), (r1, h - rim * .6), (r1, h), (0, h + rim * .5)], n, x, y, z)
def arcade(K, zone, x0, x1, y0, y1, z0, z1, n, gap=.62, rise=.5): # a wall pierced by n round arches
    w = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * w; r = w * gap / 2; c = a + w / 2; s = y1 - (y1 - y0) * .12 - r * (1 if rise else .5); K.prism(zone, 'z', [(a, y0), (c - r, y0)] + arc(r, c, s, 6) + [(c + r, y0), (a + w, y0), (a + w, y1), (a, y1)], z0, z1)
def stairs(K, zone, w, h, x, y, z, n, run=.32, ry=0): # from height y + h down to y, going down towards +z
    def go():
        for i in range(n): K.box(zone, -w / 2, w / 2, -.4 if i == n - 1 else 0, h - i * h / n, i * run, (i + 1) * run, drop='kb')
    K.at(x, y, z, ry, go)
def fence(K, a, b, y, h=1.05, post=2.5, zone='chrome', r=.05, bars=2): # a tubular rail between two points (x, z)
    L = hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(L / post)); p = lambda k, q: (mix(a[0], b[0], k), y + q, mix(a[1], b[1], k))
    for i in range(bars): K.beam(zone, p(0, h * (1 - i * .45)), p(1, h * (1 - i * .45)), r * 2)
    if not london.LOW: [K.beam(zone, p(i / n, 0), p(i / n, h), r * 1.6) for i in range(n + 1)]
def strips(K, zone, pts, z=0, t=.5): # a bent band of plate along a line of (x, y), t thick
    for a, b in zip(pts, pts[1:]): K.beam(zone, (*a, z), (*b, z), t, caps=3)
def boomerang(w, h, lean=.18, n=3): # the outline of the signs of the park: a rounded kite, wider on one side
    P = [(-w / 2, h * .2), (w * .42, -h * .5), (w / 2, h * .32), (-w * .4, h * .5)]; out = []
    for i, p in enumerate(P): a, b = P[i - 1], P[(i + 1) % 4]; out += [(mix(p[0], a[0], lean * .5), mix(p[1], a[1], lean * .5)), (mix(p[0], b[0], lean * .5), mix(p[1], b[1], lean * .5))]
    return out
def sign(K, w, h, x, y, z, s='', zone='teal', ink='cream', rim='cream', lh=0, both=0, d=.5): # such a sign, its border and its raised words
    P = boomerang(w, h); K.prism(rim, 'z', [(x + a, y + b) for a, b in P], z - d / 2, z + d / 2); k = lambda f: [(x + a * (1 - 1.1 / w), y + b * (1 - 1.1 / h)) for a, b in P][::f]
    K.sheet(zone, [(a, b, z + d / 2 + .06) for a, b in k(1)]); K.sheet(zone, [(a, b, z - d / 2 - .06) for a, b in k(-1)])
    if s: words(K, ink, s, lh or h * .34, x, y - (lh or h * .34) * .5 - h * .02, z + d / 2 + .05, .22, wide=w * .78); both and K.at(x, y, z, pi, lambda: words(K, ink, s, lh or h * .34, 0, -(lh or h * .34) * .5 - h * .02, d / 2 + .05, .22, wide=w * .78))
def globe(K, x, y, z, r=.45, drop=0): K('lampOn', ball(r, (1, 1, 1), (x, y, z), sub=2)); drop and K.beam('dark', (x, y + r, z), (x, y + r + drop, z), .06)
def flag(K, zone, x, y, z, l=2.2, h=1.3, tri=1): # a pennant that flies towards +x (one wind for the whole map), seen from both sides
    w = lambda k: sin(k * 5) * .22 * k; P = [(x, y, z), (x, y - h, z), (x + l * .5, y - h * (.78 if tri else 1.04), z + w(.5)), (x + l * .5, y - h * (.24 if tri else .04), z + w(.5))]; E = [(x + l, y - h * .5, z + w(1))] if tri else [(x + l, y - h, z + w(1)), (x + l, y, z + w(1))]
    K.sheet(zone, P, 1); K.sheet(zone, [P[3], P[2]] + E, 1)

# ---------- cars without drivers: parked, skewered, shown. x forward, 4.7 m, "paint" is dressed ----------
def auto(K, kind=0):
    L = 2.35; top = [[(-.95, .84), (-.62, 1.33), (.25, 1.36), (.72, .9)], [(-1.55, .86), (-.55, 1.24), (.1, 1.26), (.62, .84)], [(-.1, .86), (.0, 1.5), (.75, 1.5), (1.1, .9)], [(-2.1, 1.0), (-2.05, 1.72), (1.1, 1.74), (1.7, 1.05)]][kind]; W = .88; hi = [.86, .82, .88, 1.0][kind]
    side = [(-L, .42), (-L - .05, .7), (-L + .12, hi + (.16 if kind == 0 else 0)), (-.95, hi), (.9, hi), (L - .15, hi - .1), (L + .05, .62), (L, .36), (1.9, .25), (-1.9, .25)]
    K.prism('paint', 'z', side, -W, W, bev=.07); K.prism('paneDark', 'z', [(x, y - .01) for x, y in top], -W * .82, W * .82); K.prism('paint', 'z', [(top[1][0] - .08, top[1][1] - .03), (top[2][0] + .08, top[2][1] - .03), (top[2][0], top[2][1] + .05), (top[1][0], top[1][1] + .05)], -W * .8, W * .8)
    if kind == 2: K.box('dark', -2.2, -.15, hi, hi + .02, -.72, .72, drop='b')
    for s in (-L - .04, L + .02): K.box('chrome', s - .07, s + .07, .38, .52, -W - .02, W + .02)
    for x in (-1.4, 1.4):
        for s in PM: K.rod('rubber', (x, .33, s * (W - .16)), (x, .33, s * (W + .03)), .33, n=10, caps=3); K.rod('chrome', (x, .33, s * (W + .03)), (x, .33, s * (W + .05)), .17, n=6, caps=3)
    for s in PM: K.box('lampRed', -L - .12, -L - .04, .56, .7, min(s * .45, s * .8), max(s * .45, s * .8), drop='r'); K.box('lampOn', L, L + .08, .56, .7, min(s * .48, s * .78), max(s * .48, s * .78), drop='l')
@part(.12)
def autoA(K): auto(K, 0)
@part(.12)
def autoB(K): auto(K, 1)
@part(.12)
def autoC(K): auto(K, 2)
@part(.12)
def autoD(K): auto(K, 3)
@part()
def parked(K): # seen only from far away: two volumes and a shadow
    K.box('paint', -2.3, 2.3, .22, .84, -.88, .88, drop='b'); K.box('paneDark', -1.2, .7, .84, 1.3, -.72, .72, drop='b'); K.sheet('dark', [(-2.3, .03, .95), (2.3, .03, .95), (2.3, .03, -.95), (-2.3, .03, -.95)])
@part(.3)
def dreamcar(K): # the car of tomorrow: a long wedge under a bubble, one fin
    K.prism('paint', 'z', [(-2.9, .5), (-2.95, .95), (-1.2, .98), (1.0, .78), (3.1, .42), (3.1, .3), (-2.6, .24)], -1.05, 1.05, bev=.16); K.prism('paint', 'z', [(-2.9, .9), (-3.2, 1.75), (-2.7, 1.72), (-1.2, .96)], -.07, .07); K('paneDark', ball(.95, (1.5, .62, .8), (-.2, .86, 0), sub=2))
    for x in (-1.9, 1.9):
        for s in PM: K.rod('rubber', (x, .36, s * .8), (x, .36, s * 1.1), .36, n=12, caps=3); K.rod('chrome', (x, .36, s * 1.1), (x, .36, s * 1.13), .22, n=8, caps=3)
    K.box('chrome', -3.05, -2.9, .5, .62, -.9, .9); [K.rod('lampRed', (-3.02, .76, s * .6), (-3.1, .76, s * .6), .14, n=8, caps=3) for s in PM]

# ---------- Z01, the boulevard ----------
def facing(K, fn): K.at(0, 0, 0, -pi / 2, fn) # what is written here towards +z, x to its right, is read by those who come along +x: local x becomes the z of the gate
@part(.3)
def gate(K): # 9 x 42 x 17: two towers of chrome drums, a cream bridge 12 m clear
    def front():
        for s in PM:
            x = s * 17.6
            K.box('concrete', x - 3.4, x + 3.4, -3, .5, -4.5, 4.5, bev=.15)
            for q in PM: # side frames, pierced, and the four chrome legs outside them
                K.prism('blue', 'x', [(-3.5, .5), (3.5, .5), (2.5, 12.8), (-2.5, 12.8)], x + q * 2.35 - .2, x + q * 2.35 + .2, bev=.1)
                for y, r in ((2, .8), (5.2, .72), (8.6, .62), (11.4, .5)): K.rod('dark', (x + q * 2.35 - .23, y, 2.25 - y * .07), (x + q * 2.35 + .23, y, 2.25 - y * .07), r, n=10, caps=3); K.rod('dark', (x + q * 2.35 - .23, y, -2.25 + y * .07), (x + q * 2.35 + .23, y, -2.25 + y * .07), r, n=10, caps=3)
                for z in PM: K.beam('chrome', (x + q * 2.9, .4, z * 4.1), (x + q * 2.6, 12.9, z * 2.7), .55, caps=3)
            for i, y in enumerate((3.1, 6.7, 10.3)):
                K.rod('chrome', (x - 2, y, 0), (x + 2, y, 0), 1.6, n=18, caps=3); [K('steel', extrude('x', [(a, b + y) for a, b in disc(1.72, n=18)], *sorted((x + q * 1.75, x + q * 2.02)))) for q in PM]; K.rod('red', (x - 2.9, y, 0), (x + 2.9, y, 0), .42, n=8, caps=3)
            K.prism('ochre', 'x', [(1.2, 2.6), (2.6, 1.7), (4.4, .55), (4.4, .3), (1.2, .3)], x - 1.5, x + 1.5) # the chute under the last drum
            H = arc(3.1, 0, 12.9, 8, ry=3.2); K.prism('cream', 'x', [(3.25, 12.6)] + H[::-1] + [(-3.25, 12.6)], x - 2.95, x + 2.95, bev=.12)
            for q in PM: K('blue', solid([[(x + q * .75 + w, y, z) for z, y in H] + [(x + q * .75 + w, (y - 12.9) * 1.03 + 12.9, z * 1.03) for z, y in H[::-1]] for w in (-.42, .42)]))
            K.rod('chrome', (x, 16, 0), (x, 21.6, 0), .12, .04, n=6); K('chrome', ball(.85, (1, 1, 1), (x, 17.3, 0), sub=2)); K.turn('red', [(.5, 0), (.7, .15), (.3, .4)], 8, x, 16, 0)
        n = 8
        for i in range(n): w = 29.2 / n; a = -14.6 + i * w; holed(K, 'cream', 'z', a, a + w, 12.2, 15, .92, -.7, .7)
        K.box('ochre', -14.6, 14.6, 15, 15.25, -.85, .85); bulbs(K, [(-14, 12.25, .78), (14, 12.25, .78)], 1)
        for s in PM: K.prism('cream', 'z', [(s * 13.7, 12.25), (s * 14.7, 12.25), (s * 14.7, 9.6), (s * 14.5, 11)], -.7, .7)
        words(K, 'red', 'SPEEDLAND', 2.5, 0, 15.25, -.35, .7, .04)
    facing(K, front)
@part(.35)
def expo(K): # Hall 75, 104 x 58 x 27: one shell on four feet, its glass drawn back under the edges
    H = lambda a, b: 23.5 * (1 - a * a) * (1 - b * b) + 13.5 * ((1 - a * a) * b * b + a * a * (1 - b * b))
    K('shell', patch(lambda u, v: ((u * 2 - 1) * 52, 1.1 + H(u * 2 - 1, v * 2 - 1) + .9 * (max(abs(u * 2 - 1), abs(v * 2 - 1)) > .99), (v * 2 - 1) * 29), 20, 14, .8))
    for s in PM:
        K('white', hose([(a * 52, 1.5 + H(a, a * s), a * s * 29) for a in [i / 7 - 1 for i in range(15)]], .55, 5)) # the two seams of the shell
        for q in PM: K.prism('concrete', 'y', [(s * 52.5, q * 29.3), (s * 45.5, q * 29.3), (s * 50, q * 25), (s * 52.5, q * 24)], -3, 2.1)
    glass = lambda P, n: [K.sheet('glaze', [(mix(a[0], b[0], i / n), .9, mix(a[1], b[1], i / n)), (mix(a[0], b[0], (i + 1) / n), .9, mix(a[1], b[1], (i + 1) / n)), (mix(a[0], b[0], (i + 1) / n), h(i + 1), mix(a[1], b[1], (i + 1) / n)), (mix(a[0], b[0], i / n), h(i), mix(a[1], b[1], i / n))], 1) for a, b in P for h in [lambda k, a=a, b=b: .7 + H(mix(a[0], b[0], k / n) / 52, mix(a[1], b[1], k / n) / 29)] for i in range(n)]
    glass([((-40, 24), (40, 24)), ((40, -24), (-40, -24))], 16); glass([((45, 20), (45, -20)), ((-45, -20), (-45, 20))], 8)
    for i in range(1, 8): x = -40 + i * 10; [K.beam('white', (x, .8, q * 24.1), (x, 1 + H(x / 52, 24 / 29), q * 24.1), .4, .7) for q in PM]
    K.box('terrazzo', -46, 46, -3, .9, -25, 25, bev=.2); K.box('concrete', -48, 48, -3, .5, 25, 27.6, drop='k'); K('ceil', cube(-44, 44, .92, .96, -23.5, 23.5, drop='bkflr'))
    K.turn('shellShade', [(5.5, 0), (4.4, 1.4), (4.4, 9), (7, 12)], 16, 0, .9, -8); K.turn('ochre', [(4.45, 3), (4.45, 4.2)], 16, 0, .9, -8) # the core of the hall, with its stairs
    for x in (-30, -15, 15, 30): globe(K, x, 9.5, 14, .9, 6); globe(K, x * .8, 11, 2, .9, 7)
    for i, (x, z) in enumerate(((-31, 13), (-13, 16), (13, 16), (31, 13), (-28, -8), (28, -8))): K.turn('white', [(4.4, 0), (4.4, .7), (4, .9), (0, .9)], 20, x, .9, z); K.turn('bulb', [(4.43, .25), (4.43, .5)], 20, x, .9, z)
    K.box('blue', -11, 11, 5.2, 6.2, 24, 28.6, bev=.1); words(K, 'red', 'HALL 75', 3.4, 0, 6.2, 27.6, .7, .04); [K.rod('chrome', (s * 9.5, .5, 28), (s * 9.5, 5.2, 28), .16) for s in PM]; K.box('glow', -6, 6, .9, 5, 24.05, 24.15, drop='k'); [K.box('chrome', x - .08, x + .08, .9, 5, 24.1, 24.3, drop='kb') for x in (-6, -3, 0, 3, 6)]
@part(.25)
def turntable(K): # 30 x 30 x 15, the glass rotunda; the disc that turns is apart
    K.turn('terrazzo', [(14.9, -3), (14.9, .3), (14.3, .3), (14.3, .6), (13.7, .6), (13.7, .9), (0, .9)], 32)
    for i in range(12):
        a = (i + .5) / 12 * TAU; c, s = cos(a), sin(a); K('shell', solid([[(c * r + -s * w, y, s * r + c * w) for r, w in ((r0, -w0), (r0 + d, -w0), (r0 + d, w0), (r0, w0))] for r0, d, w0, y in ((12.4, .6, .28, .9), (12.3, .6, .25, 7.4), (11.6, 1.8, .7, 9.4), (10.4, 3.6, 1.7, 10.35))]))
    K.turn('glaze', [(11.5, .9), (11.5, 10.2)], 24)
    K.turn('shell', [(9, 10.2), (13.6, 10.3), (15, 10.9), (15, 11.3), (13, 11.9), (7.2, 12.5)], 32); K.turn('glass', [(7.2, 12.5), (5.4, 13.6), (2.8, 14.3), (0, 14.6)], 16); K.turn('red', [(15.03, 10.95), (15.03, 11.25)], 32); K.turn('shellShade', [(0, 10.05), (9, 10.2)], 24)
    star(K, 'chrome', 2.4, 0, 17, 0, 8); K.rod('chrome', (0, 14.4, 0), (0, 16.8, 0), .12)
    for i in range(24): a = i / 24 * TAU; globe(K, cos(a) * 13.9, 10.35, sin(a) * 13.9, .17)
@part(.2, 1)
def turntableDisc(K): # the mirror disc and its gold car, on the floor of the rotunda (y 0.9)
    K.turn('chrome', [(6.6, 0), (6.6, .5), (6.1, .7), (0, .7)], 32); K.turn('bulb', [(6.63, .12), (6.63, .36)], 32); K.turn('pane', [(0, .72), (5.9, .72)][::-1], 32)
    K.prism('goldPaint', 'z', [(-2.9, 1.25), (-2.95, 1.7), (-1.2, 1.73), (1.0, 1.53), (3.1, 1.17), (3.1, 1.05), (-2.6, .99)], -1.05, 1.05, bev=.16); K('paneDark', ball(.95, (1.5, .62, .8), (-.2, 1.6, 0), sub=2)); [K.prism('goldPaint', 'z', [(-2.9, 1.6), (-3.3, 2.5), (-2.7, 2.45), (-1.3, 1.7)], s * .8 - .06, s * .8 + .06) for s in PM]
    for x in (-1.9, 1.9):
        for s in PM: K.rod('rubber', (x, 1.1, s * .8), (x, 1.1, s * 1.1), .38, n=12, caps=3); K.rod('chrome', (x, 1.1, s * 1.1), (x, 1.1, s * 1.13), .24, n=8, caps=3)
@part(.25)
def fountain(K): # 76 x 40 x 16: the basin, its bowls, the steel star; the seven jets are apart
    K.turn('terrazzo', [(38, -3), (38, .9), (37.4, 1.05), (36.2, 1.05), (36, .9), (36, .1)], 40, sz=20 / 38); K.turn('poolTiles', [(36, .12), (0, .12)], 40, sz=20 / 38); K.turn('poolWater', [(36, .72), (0, .72)], 40, sz=20 / 38)
    for i in range(7): x = (i - 3) * 9.6; z = (6.5 - abs(i - 3) * 1.2) * (1 if i % 2 else -1) * (i != 3); K.turn('concrete', [(1.7, .1), (1, .9), (2.1, 1.5), (2.3, 1.75), (1.9, 1.7), (0, 1.55)], 12, x, 0, z); K.turn('chrome', [(.28, 0), (.16, .7)], 8, x, 1.5, z)
    K.turn('concrete', [(5, .1), (4.6, 1.5), (3, 1.9), (1, 2.2), (.55, 4), (.35, 8)], 16); K.rod('chrome', (0, 7, 0), (0, 10.5, 0), .2)
    star(K, 'chrome', 4.9, 0, 11.2, 0, 16, .12, .6)
    for s in PM: K.rod('chrome', (0, 11.2, 0), (0, 11.2, s * 3.4), .3, .02, 4)
    for i in range(20): a = i / 20 * TAU; K.box('blue' if i % 2 else 'ochre', cos(a) * 37.2 - .5, cos(a) * 37.2 + .5, 1.05, 1.2, sin(a) * 19.3 - .35, sin(a) * 19.3 + .35)
@part(.25)
def monostation(K): # 86 x 20 x 15: platform at 8.1, the track along x at z = 5 (top of the beam at 9), a folded roof
    K.box('terrazzo', -43, 43, 7.4, 8.1, -9.5, 3.1, bev=.1); K.box('blue', -43, 43, 7.5, 8, 3.1, 3.3, drop='k'); K.box('beamCream', -43, 43, 7.6, 9, 4.5, 5.5)
    for i in range(7):
        x = -36 + i * 12; K('shell', solid([[(x - w, y, z - d), (x + w, y, z - d), (x + w, y, z + d), (x - w, y, z + d)] for w, y, z, d in ((.9, -3, -3, 1.5), (.7, 3, -3, 1.2), (.8, 5.6, -3.2, 3.2), (.5, 7.4, -3.2, 5.8))])); K.prism('shell', 'x', [(1.5, 4.6), (4.4, 7.1), (5.6, 7.1), (5.6, 7.6), (1.6, 7.6)], x - .5, x + .5)
        K.prism('shell', 'x', [(-7.6, 8.1), (-6.4, 8.1), (-5.6, 12.2), (-1, 13.3), (-9.4, 13.3), (-9.4, 12.6), (-7.2, 11.8)], x - .35, x + .35)
    for i in range(12): # the folds of the roof
        a = -43 + i * 86 / 12; b = a + 86 / 24; c = a + 86 / 12
        for p, q, r in ((a, b, 0), (b, c, 1)): y0, y1 = (12.7, 14.9)[::1 if r == 0 else -1]; K('white' if r else 'shell', solid([[(p, y0, z), (q, y1, z), (q, y1 - .3, z), (p, y0 - .3, z)] for z in (-10, 9.6)]))
        K.sheet('accent', [(a + .25, 12.72, 9.63), (c - .25, 12.72, 9.63), (b, 14.75, 9.63)])
    fence(K, (-42.5, -9.2), (42.5, -9.2), 8.1); K.box('fGlass', -24, 24, 0, 4, -8, -.6, drop='tb'); K.box('terrazzo', -26, 26, 0, .25, -9.5, 1.5); K.box('white', -25, 25, 4, 4.5, -8.6, .6); K.box('terrazzo', -43, 43, -3, .05, -9.5, 9.5)
    for s in PM: K.at(s * 30, 0, -5, s * pi / 2, lambda: stairs(K, 'concrete', 3.2, 8.1, 0, 0, 0, 20, .55))
    for i in range(6): x = -30 + i * 12; globe(K, x, 11.3, -2, .4, 1.4); K.box('accent', x - 1.4, x + 1.4, 8.5, 8.65, -6.9, -6.2); K.box('accent', x - 1.4, x + 1.4, 8.65, 9.2, -7, -6.9); K.box('chrome', x - 1.1, x - 1, 8.1, 8.5, -6.8, -6.3); K.box('chrome', x + 1, x + 1.1, 8.1, 8.5, -6.8, -6.3)
    words(K, 'red', 'MONORAIL', 2, 0, 10.2, 8.6, .4, .03); K.box('chrome', -9, 9, 9.95, 10.2, 8.6, 9); [K.rod('chrome', (x, 10.1, 8.8), (x, 13.2, 8.8), .08, n=5) for x in (-8.5, 0, 8.5)]
@part(.2, 1)
def monobeam(K): # 1 m of track, to be laid along a line: top at y 0, its two faces striped blue
    K.box('beamCream', 0, 1, -1.5, 0, -.5, .5, drop='lr'); [K.box('blue', 0, 1, -.95, -.55, min(s * .5, s * .56), max(s * .5, s * .56), drop='lr' + ('k' if s > 0 else 'f')) for s in PM]; K.box('dark', 0, 1, 0, .06, -.12, .12, drop='lrb')
@part(.3)
def monopost(K): K.turn('concrete', [(1.6, -3), (1.6, .2), (1, .6)], 12); K('shell', solid([[(-d, y, -w), (d, y, -w), (d, y, w), (-d, y, w)] for w, d, y in ((.75, .6, .4), (.5, .42, 10))])) # the stalk of a post, 10 m, to be stretched; its head above
@part(.3, 1)
def monofork(K): # the head of a post, a tuning fork: the underside of the beam rests at y 2.2
    for s in PM: K('shell', solid([[(-.42, a[1], s * a[0]), (.42, a[1], s * a[0]), (.42, a[1] + .05, s * b[0]), (-.42, a[1] + .05, s * b[0])] for a, b in (((0, -.02), (.5, 0)), ((.45, .5), (1.05, .4)), ((.8, 1.3), (1.3, 1.3)), ((.85, 3.3), (1.2, 3.3)))]))
    K.box('shell', -.42, .42, 1.6, 2.2, -.9, .9); K('red', ball(.28, (1, 1, 1), (0, 3.5, 1.02), sub=1), ball(.28, (1, 1, 1), (0, 3.5, -1.02), sub=1))
def coach(K, x0, x1, nose=0): # a car of the train, x forward, sitting on the beam (y 0)
    P = [(-1.45, .5), (-1.5, 1.4), (-1.25, 2.7), (-.7, 3.1), (.7, 3.1), (1.25, 2.7), (1.5, 1.4), (1.45, .5)]; R = lambda x, k=1, d=0: [(x, (y - 1.2) * k + 1.2 - d, z * k) for z, y in P]; st = [R(x0), R(x1)]
    if nose: st += [R(x1 + 1.6, .96), R(x1 + 3.2, .82, .15), R(x1 + 4.5, .55, .4), R(x1 + 5, .25, .6)]
    K('cream', solid(st)); [K.box('red', x0, x1, .55, 1.15, min(s * 1.5, s * 1.56), max(s * 1.5, s * 1.56)) for s in PM]; [K('paneDark', solid([[(x0 + .4, 1.5, s * 1.53), (x0 + .4, 2.55, s * 1.34), (x0 + .4, 2.55, s * 1.2), (x0 + .4, 1.5, s * 1.3)], [(x1 - .3, 1.5, s * 1.53), (x1 - .3, 2.55, s * 1.34), (x1 - .3, 2.55, s * 1.2), (x1 - .3, 1.5, s * 1.3)]])) for s in PM]
    for s in PM: [K.beam('cream', (x, 1.45, s * 1.56), (x, 2.6, s * 1.36), .16) for x in [x0 + (x1 - x0) * i / 5 for i in range(1, 5)]]; K.box('dark', x0 + .3, x1 - .3, -1.1, .5, min(s * .62, s * 1.2), max(s * .62, s * 1.2))
    if nose: K('paneDark', solid([[(x1 + a, y, -w), (x1 + a, y, w), (x1 + a - .5, y + .35, w * .9), (x1 + a - .5, y + .35, -w * .9)] for a, y, w in ((1.9, 2.55, 1.0), (4.1, 1.72, .72))])); [K.rod('lampOn', (x1 + 4.1, 1.05, s * .62), (x1 + 4.5, 1.02, s * .6), .2, n=8, caps=3) for s in PM]; K.box('chrome', x1 + 4.2, x1 + 4.75, .6, .75, -.75, .75)
@part(.2, 1)
def trainHead(K): coach(K, -5, 3, 1)
@part(.2, 1)
def trainCar(K): coach(K, -5, 5); K.box('dark', -5.5, -5, .7, 2.4, -.9, .9)
@part(.3)
def viaduct(K): # 11 x 74 x 9: underside at y 0 over the dip (the road is 9 m lower), two tracks (top of the beams at 6.5) along z, a promenade under them
    K('shell', patch(lambda u, v: (mix(-5.5, 5.5, u), 1.5, mix(-37, 37, v)), 1, 1, .5)); K.box('shell', -3.6, 3.6, .1, 1, -37, 37, bev=.3)
    for s in PM:
        for z in (17.5, 33): K('shell', solid([[(-w, y, s * z - d), (w, y, s * z - d), (w, y, s * z + d), (-w, y, s * z + d)] for w, d, y in ((3, 1.4, -13), (1.9, .8, -4), (2.2, 1, -1.6), (4.2, 3.4, .12))]))
        K.box('blue', *sorted((s * 5.5, s * 5.75)), .9, 1.7, -37, 37); fence(K, (s * 5.4, -37), (s * 5.4, 37), 1.5, 1.1, 3); K.box('beamCream', *sorted((s * 2.2, s * 3.2)), 5, 6.5, -37, 37); K.box('blue', *sorted((s * 3.2, s * 3.26)), 5.55, 5.95, -37, 37)
        for z in range(-32, 33, 16): K.beam('steel', (s * 4.2, 1.5, z), (s * 3, 5.1, z), .4, .6)
        bulbs(K, [(s * 5.8, .95, -36), (s * 5.8, .95, 36)], 2)
    for z in range(-32, 33, 16): K.box('steel', -3.1, 3.1, 4.5, 5, z - .3, z + .3); globe(K, 0, 4, z, .35, .4)
@part(.3)
def pylon(K): # 20 x 14 x 44, the sign of the park: three blades, the star of sixteen points (POINTS.star), a board, the arrow that bends to the right
    K.turn('concrete', [(8, -3), (8, .6), (7.4, .9), (0, .9)], 20, sz=.8); K.turn('flowers', [(7.2, .9), (5, 1.5), (0, 1.6)], 16, sz=.8)
    for x, z, h, w, zone, l in ((-3.6, -.9, 36, 2.6, 'cream', -1.1), (-.4, -1.6, 40, 2.2, 'blue', -.4), (2.7, -.8, 33, 2.4, 'red', .6)): K.prism(zone, 'z', [(x - w / 2, 0), (x + w / 2, 0), (x + w * .3 + l, h), (x - w * .2 + l, h - 1.6)], z - .5, z + .5, bev=.1); K.beam('chrome', (x + w / 2 + .1, .8, z), (x + w * .3 + l + .1, h, z), .2, 1.1)
    star(K, 'chrome', 4.6, -.8, 39.4, .6, 16, .13, .7, short=.7); K('bulb', ball(.9, (1, 1, 1), (-.8, 39.4, .8), sub=2))
    sign(K, 19, 7.4, .2, 16.5, 1.2, 'SPEEDLAND', 'teal', 'cream', 'cream', 2.6, d=1.1); K.rod('ochre', (-6.4, 24.6, .8), (-6.4, 24.6, 1.5), 2.3, n=20, caps=3); words(K, 'red', '1966', 1.5, -6.4, 23.9, 1.5, .2); K.beam('chrome', (-6.4, 22.3, .8), (-4.4, 20, .6), .3)
    P = [(-8.6, 9.6), (-7.6, 11.6), (-4.8, 12.4), (-1.5, 11.9), (1.8, 10.4), (4.4, 8.3)]
    K.prism('ochre', 'z', [(x - .2, y + .95) for x, y in P] + [(6.2, 10), (9.6, 4.6), (3.4, 5.2), (3.7, 7.4)] + [(x + .1, y - .95) for x, y in P[4::-1]], .9, 1.5); bulbs(K, [(x, y, 1.62) for x, y in P] + [(7.9, 6.2, 1.62)], .8, .24); K.beam('steel', (-3, 1, -.6), (-3.4, 12, .9), .3); K.beam('steel', (4, 1, -.5), (4, 7.6, .9), .3)
@part(.3)
def chrono(K): # 16 x 16 x 38: the dials at y 27, their faces 6.6 from the axis; the hand is apart
    K.turn('concrete', [(8, -3), (8, .5), (7.2, .8), (0, .8)], 8, ph=pi / 8)
    for i in range(4): a = i * pi / 2 + pi / 4; c, s = cos(a), sin(a); K('blue', solid([[(c * r - s * w, y, s * r + c * w), (c * r + s * w, y, s * r - c * w), (c * .8, y, s * .8)] for r, w, y in ((7.2, .35, .5), (4, .3, 9), (3, .3, 18), (5.6, .5, 21.4))]))
    K('shell', solid([[(-w, y, -w), (w, y, -w), (w, y, w), (-w, y, w)] for w, y in ((3, .8), (2, 9), (1.9, 17), (3.6, 21))])); K.box('shell', -6, 6, 20.8, 33.2, -6, 6, bev=.5)
    for i in range(4):
        def face():
            K.rod('red', (0, 27, 5.9), (0, 27, 6.3), 5.9, n=28, caps=3); K.prism('print:dial', 'z', disc(5.4, 0, 27, 28), 6.3, 6.35, caps=2); K.rod('chrome', (0, 27, 6.3), (0, 27, 6.9), .5, n=10, caps=3); bulbs(K, [(cos(k / 24 * TAU) * 5.65, 27 + sin(k / 24 * TAU) * 5.65, 6.35) for k in range(25)], 1.45, .16)
            words(K, 'blue', 'CHRONO', 1.1, 0, 10.2, 2.05, .2)
        K.at(0, 0, 0, i * pi / 2, face)
    K.box('ochre', -6.3, 6.3, 33.2, 33.9, -6.3, 6.3, bev=.15); K.turn('chrome', [(2.6, 33.9), (1.4, 34.6), (.3, 35.2), (.16, 41)], 12); K('red', ball(.9, (1, 1, 1), (0, 37, 0), sub=2)); [K.turn('chrome', [(.2, 0), (.9, .9)], 10, s * 4.4, 33.9, 4.4) for s in PM]
@part(0, 1)
def chronoHand(K): K.prism('red', 'z', [(-.28, -1.4), (.28, -1.4), (.16, 4.3), (.5, 4.3), (0, 5.2), (-.5, 4.3), (-.16, 4.3)], 0, .14) # pivot at its origin, pointing up, facing +z
@part(.25)
def carhop(K): # 36 x 22 x 9: a round roof on one mast, the kitchen of glass, ten berths each with its post; the cars and waitresses are apart
    K.box('asphaltPark', -18, 18, -3, .06, -11, 11); K.turn('terrazzo', [(7.5, 0), (7.5, .3), (0, .3)], 24); K.turn('fGlassR', [(5, .3), (5, 3.9)], 20); K.turn('red', [(5.15, .3), (5.15, 1.1), (5, 1.1)], 20); K.turn('chrome', [(5.5, 1.1), (5.5, 1.22), (5, 1.22)], 20)
    K.turn('shell', [(5, 3.9), (10.6, 4.3), (11, 4.5), (11, 4.9), (9, 5.2), (3, 5.9), (1.2, 7)], 32); K.turn('mint', [(5, 3.88), (10.5, 4.27)], 32); bulbs(K, [(cos(k / 36 * TAU) * 11.05, 4.7, sin(k / 36 * TAU) * 11.05) for k in range(37)], 1.1, .17)
    K.rod('chrome', (0, 6, 0), (0, 12.4, 0), .22, .1); sign(K, 11, 3.6, 0, 9.3, .2, 'DRIVE-IN', 'red', 'cream', 'cream', 1.8, both=1); star(K, 'chrome', 1.6, 0, 13, 0, 8)
    for s in PM:
        K.at(s * 14.6, 0, 0, 0, lambda: (K('shell', patch(lambda u, v: (mix(-3.2, 3.2, u), 3 + .9 * abs(u * 2 - 1) ** 1.5, mix(-10.6, 10.6, v)), 6, 1, .18)), [K.rod('chrome', (0, 0, z), (0, 3.1, z), .1, n=6) for z in (-8, 0, 8)], [(K.box('chrome', -.28, .28, 0, 1.15, z - .1, z + .1), K.box('print:menu', -.45, .45, 1.15, 2, z - .08, z + .08), K('lampOn', ball(.14, (1, 1, 1), (0, 2.15, z), sub=1))) for z in (-9.4, -5.6, -1.9, 1.9, 5.6, 9.4)]))

# ---------- the stands: modules 1 m long (x from 0 to 1) laid along an arc by shapes-speedland-places.js; z = 0 the front of a row, going back towards -z ----------
@part(0, 1)
def standRow(K): K.box('concrete', 0, 1, -.1, .42, -.82, 0, drop='lrbk'); K.box('seat', 0, 1, .42, .5, -.56, -.2, drop='lrb'); K.prism('seat', 'x', [(-.56, .46), (-.52, .46), (-.64, .92), (-.68, .92)], 0, 1, caps=0) # one row, 0.82 deep, 0.42 high; its floor is at y 0.42, whoever sits is at z -0.4
@part(0, 1)
def standFront(K): # the wall before the first row: 1.5 m, a blue band, a rail
    K.box('shell', 0, 1, -3, 1.5, 0, .35, drop='lrbk'); K.box('blue', 0, 1, .5, 1.1, .35, .4, drop='lrk'); K.box('white', 0, 1, 1.5, 1.66, -.06, .45, drop='lrb'); K.beam('chrome', (0, 2.35, .2), (1, 2.35, .2), .1); K.beam('chrome', (0, 2, .2), (1, 2, .2), .06)
@part(0, 1)
def standPost(K): K.beam('chrome', (0, 1.6, .2), (0, 2.35, .2), .09)
@part(0, 1)
def standFrame(K): # what carries it, 1 x 1 x 1: foot at z 0 to -1, top of the last row at y 1; to be stretched to its depth and its height
    K('shell', solid([[(-.35, a, z), (.35, a, z), (.35, b, z), (-.35, b, z)] for z, a, b in ((-.12, -.3, .1), (-.55, .28, .52), (-.97, .62, .93))])); K('shell', solid([[(-w, y, -.9 - d), (w, y, -.9 - d), (w, y, -.9 + d), (-w, y, -.9 + d)] for y, w, d in ((-.4, .42, .07), (.45, .34, .045), (.9, .5, .09))]))
@part(0, 1)
def standBack(K): # the wall behind, 1 m long and 1 m high, and its rail
    K.box('shell', 0, 1, 0, 1, -.25, 0, drop='lrbf')
@part(.3, 1)
def standWing(K): # 8 m of roof, 10 m deep: a beam from the column at the back (z 0), a shell with a round skylight, rising towards the front (z 10), y 0 its foot on the last row
    K('shell', solid([[(-w, y, z - d), (w, y, z - d), (w, y, z + d), (-w, y, z + d)] for y, w, d, z in ((-.4, .4, .7, 0), (2.4, .3, .5, .2), (3.6, .5, 1.1, .9), (4.2, .7, 2.4, 1.7))]))
    K('shell', solid([[(-.3, y - h, z), (.3, y - h, z), (.3, y, z), (-.3, y, z)] for z, y, h in ((-1.6, 4.3, .3), (1.4, 4.35, .9), (6, 4.95, .5), (9.6, 5.7, .2))]))
    f = lambda z: 4.32 + .15 * max(0, z) * .8 + .0016 * max(0, z) ** 2; n = 10; c = (0, 5.2)
    for s in PM: # a roof in two halves round its skylight
        H = [(s * sin(i / n * pi) * 1.35, c[1] - cos(i / n * pi) * 1.5) for i in range(n + 1)]; P = [(0, -2), (s * 4, -2), (s * 4, 10), (0, 10.4)] + H[::-1]; a = [(x, f(z) + .32, z) for x, z in P]; b = [(x, f(z), z) for x, z in P]; K('white', solid([b, a]))
    K.box('blue', -4, 4, f(10) - .08, f(10) + .42, 10, 10.14, drop='lrb'); K.rod('lampOn', (-1.6, 4.45, 7.6), (1.6, 4.45, 7.6), .09, n=5)
@part(.5, 1)
def standGreat(K): # 10 m of the cantilever roof of the great stand, 20 m deep: a folded beam, its tie, its lamps; origin at the foot of the column, at the back
    K('steel', solid([[(-w, y, z - d), (w, y, z - d), (w, y, z + d), (-w, y, z + d)] for y, w, d, z in ((-14, .5, 1.1, 0), (0, .42, .9, -.3), (7.4, .3, .5, -.6))])); K.beam('chrome', (0, 7.2, -.6), (0, 3.4, 14), .22); K.beam('chrome', (0, 7.2, -.6), (0, -6, -4), .22)
    K('shell', solid([[(-.4, y - h, z), (.4, y - h, z), (.4, y, z), (-.4, y, z)] for z, y, h in ((-2.4, 2.1, .6), (0, 2.1, 1.7), (8, 2.8, 1), (18.6, 3.9, .3))]))
    K('white', solid([[(-5, 2.1, -3), (0, 2.5, -3), (5, 2.1, -3), (5, 2.35, -3), (0, 2.75, -3), (-5, 2.35, -3)], [(-5, 3.95, 19), (0, 4.4, 19), (5, 3.95, 19), (5, 4.2, 19), (0, 4.65, 19), (-5, 4.2, 19)]])); K.box('red', -5, 5, 3.9, 4.75, 19, 19.2); [K.box('lampOn', x - .5, x + .5, 3.5, 3.9, 17.6, 18.2) for x in (-2.5, 2.5)]
@part(.15, 1)
def parasol(K, a='accent', b='white', r=1.5): # 2.6 high, eight sections in two colours
    K.rod('white', (0, 0, 0), (0, 2.6, 0), .04, n=5)
    for i in range(8): p, q = i / 8 * TAU, (i + 1) / 8 * TAU; P = [(0, 2.62, 0), (cos(q) * r, 2.1, sin(q) * r), (cos(p) * r, 2.1, sin(p) * r)]; K.sheet((a, b)[i % 2], P); K.sheet((a, b)[i % 2], [(x, y - .03, z) for x, y, z in P[::-1]])

# ---------- Z02, the bowl ----------
@part(.3)
def saturn(K): # 28 x 28 x 52: a concrete fin, the chrome ball in its ring, a pavilion of glass round the foot
    K.turn('concrete', [(14, -3), (14, .8), (13.4, 1.1), (0, 1.1)], 32); K.turn('fGlassR', [(10.5, 1.1), (10.5, 5.1)], 24); K.turn('shell', [(10.4, 5.1), (13.8, 5.3), (14, 5.6), (14, 6), (11, 6.5), (0, 7)], 32); K.turn('chrome', [(14.05, 5.4), (14.05, 5.9)], 32)
    for a in (0, TAU / 3, TAU * 2 / 3): c, s = cos(a + pi / 2), sin(a + pi / 2); K('shell', solid([[(c * r0 - s * w, y, s * r0 + c * w), (c * r1 - s * w * .3, y, s * r1 + c * w * .3), (c * r1 + s * w * .3, y, s * r1 - c * w * .3), (c * r0 + s * w, y, s * r0 - c * w)] for y, r0, r1, w in ((6, 0, 9, 1.5), (9, 0, 5, 1.2), (15, 0, 2.7, .95), (26, 0, 1.6, .75), (38, 0, 1.1, .5), (51, 0, .25, .12))]))
    K('chrome', ball(4.6, (1, 1, 1), (0, 38, 0), sub=3)); t = .3
    for r0, r1, z, h in ((6.6, 9.4, 'chrome', .4), (9.5, 10.6, 'ochre', .3)): bm = bmesh.new(); R = [[bm.verts.new((cos(i / 32 * TAU) * r, y, sin(i / 32 * TAU) * r)) for i in range(32)] for r, y in ((r0, -h), (r1, -h), (r1, h), (r0, h))]; [bm.faces.new((R[a][i], R[(a + 1) % 4][i], R[(a + 1) % 4][(i + 1) % 32], R[a][(i + 1) % 32])) for a in range(4) for i in range(32)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); [setattr(v, 'co', Vector((v.co.x * cos(t) - v.co.y * sin(t), 38 + v.co.x * sin(t) + v.co.y * cos(t), v.co.z))) for v in bm.verts]; K(z, bm)
    for s in PM: K.rod('chrome', (s * 4 * cos(t), 38 + s * 4 * sin(t), 0), (s * 7 * cos(t), 38 + s * 7 * sin(t), 0), .3, n=6)
    bulbs(K, [(cos(k / 24 * TAU) * 13.9, 5.15, sin(k / 24 * TAU) * 13.9) for k in range(25)], 1.8, .18)
def zigzag(K, x0, x1, z0, z1, y, h, n, zone='white', end='accent', t=.25): # a folded roof, its ridges along z, the triangles of its front in another colour
    w = (x1 - x0) / n
    for i in range(n):
        a = x0 + i * w; b = a + w / 2; c = a + w
        for p, q, u, v in ((a, b, y, y + h), (b, c, y + h, y)): K(zone, solid([[(p, u, z), (q, v, z), (q, v + t, z), (p, u + t, z)] for z in (z0, z1)]))
        K.sheet(end, [(a + .1, y, z1 - .9), (c - .1, y, z1 - .9), (b, y + h - .1, z1 - .9)]); K.sheet(end, [(c - .1, y, z0 + .4), (a + .1, y, z0 + .4), (b, y + h - .1, z0 + .4)])
@part(.25)
def paddock(K): # 60 x 30 x 8: ten workshops under a folded roof, the yard before them with its pumps and its tools
    K.box('asphaltPark', -30, 30, -3, .08, -15, 15); K.box('fBlock', -30, 30, 0, 5, -14.4, -4.2, drop='bt'); zigzag(K, -30, 30, -15, -1.6, 5, 2.8, 10)
    for i in range(10):
        x = -27 + i * 6; K.box('dark' if i % 3 == 1 else 'warm', x - 2.2, x + 2.2, .1, 4.2, -4.2, -4.1, drop='kb'); K.box('shell', x - 3.2, x - 2.8, 0, 5, -4.2, -1.9); K.box('accent2', x - 2.3, x + 2.3, 4.2, 4.5, -4.2, -2.4, drop='k')
        if i % 3 != 1: K.box('steelGrey', x - 1.8, x - .4, .1, 1, -4.05, -3.5); K.box('red', x + .8, x + 1.7, .1, 1.5, -4.05, -3.4); K.rod('rubber', (x + .2, .4, -3.9), (x + .2, .4, -3.6), .36, n=8, caps=3)
    K.box('shell', 29.7, 30, 0, 5, -4.2, -1.9)
    for x in (-20, -6, 9, 21):
        for k in range(4): K.turn('rubber', [(.42, k * .3), (.42, k * .3 + .26)], 9, x, .08, 11.5 + (k % 2) * .05); K.turn('rubber', [(.42, k * .3), (.42, k * .3 + .26)], 9, x + 1, .08, 11.3)
    for x in (-2, 2): K.box('concrete', x - .9, x + .9, 0, .25, 3.3, 4.7); K.box('red', x - .4, x + .4, .25, 1.7, 3.7, 4.3, bev=.06); K.rod('cream', (x, 2.05, 3.8), (x, 2.05, 4.2), .42, n=12, caps=3)
    K.rod('chrome', (-3.4, 0, 4), (-3.4, 4.6, 4), .12); K.rod('chrome', (3.4, 0, 4), (3.4, 4.6, 4), .12); K('shell', patch(lambda u, v: (mix(-4.6, 4.6, u), 4.5 + .9 * (u * 2 - 1) ** 2, mix(1.8, 6.2, v)), 8, 1, .22)); [K.box('cream', x - .07, x + .07, .1, .75, 13.9, 14.1) for x in range(-28, 29, 4)]; K.beam('red', (-28, .6, 14), (28, .6, 14), .09)
@part(.3)
def board(K): # 44 x 6 x 24, the scoreboard: names and times in bulbs, under them the arrow to the left
    for x in (-17, -5.7, 5.7, 17): K.box('concrete', x - 1.2, x + 1.2, -3, .6, -2, 2); truss(K, 'steel', (x, .5, 0), (x, 23, -.8), 2, 1.2, 7, .28); K.beam('steel', (x, .6, -2.4), (x, 14, -.9), .3)
    K.box('blue', -22, 22, 11.2, 23.4, 0, 1, bev=.15); K.box('print:score', -20.8, 20.8, 12.4, 22.2, 1, 1.08, drop='k'); K.box('cream', -22.3, 22.3, 23.4, 24, -.3, 1.4, bev=.1); K.box('cream', -22.3, 22.3, 10.6, 11.2, -.3, 1.4, bev=.1); [bulbs(K, [(-21.4, y, 1.15), (21.4, y, 1.15)], 1.1, .22) for y in (11.8, 22.8)]
    K.prism('ochre', 'z', [(-20, 6), (-12, 9.8), (-12, 7.6), (17, 7.6), (17, 4.4), (-12, 4.4), (-12, 2.2)], 1, 1.7, bev=.12); bulbs(K, [(-18, 6, 1.85), (16, 6, 1.85)], 1.2, .28); bulbs(K, [(-12.9, 8.4, 1.85), (-17.6, 6.2, 1.85), (-12.9, 3.6, 1.85)], 1.1, .24); [K.beam('steel', (x, 6, .4), (x, 6, 1.1), .5) for x in (-5.7, 5.7)]
    K.rod('red', (18, 24, 0), (18, 30, 0), .1); [K.turn('chrome', [(.25, 0), (1, 1)], 10, x, 24, .4) for x in (-9, 9)]
@part(.3)
def tvmast(K): # 14 x 14 x 62: the mast in red and white lengths, its dishes, its stays, two vans at the foot
    K.box('concrete', -2.6, 2.6, -3, .5, -2.6, 2.6)
    for i in range(7): truss(K, 'red' if i % 2 == 0 else 'white', (0, .5 + i * 8, 0), (0, 8.5 + i * 8, 0), 3 - i * .32, 3 - (i + 1) * .32, 3, .2)
    K.rod('red', (0, 56.5, 0), (0, 62, 0), .12, .04)
    for y, a, r in ((20, .4, 1.5), (27, 2.2, 1.2), (34, 4, 1.5), (43, 1.2, 1.1), (49, 5, 1)): c, s = cos(a), sin(a); K('white', solid([[(c * (1.5 + d) - s * cos(t) * q, y + sin(t) * q, s * (1.5 + d) + c * cos(t) * q) for t in [k / 10 * TAU for k in range(10)]] for d, q in ((.1, r * .2), (.35, r * .75), (.8, r), (.9, r * .9), (.5, r * .5))]))
    for a in (pi / 4, pi * 3 / 4, pi * 5 / 4, pi * 7 / 4): K.beam('dark', (cos(a) * 8.6, 0, sin(a) * 8.6), (0, 40, 0), .07); K.box('concrete', cos(a) * 8.6 - .4, cos(a) * 8.6 + .4, -2, .5, sin(a) * 8.6 - .4, sin(a) * 8.6 + .4)
    for x, z, q in ((-4.6, 4.2, 'cream'), (4.6, 3.4, 'blue')):
        K.box(q, x - 1.1, x + 1.1, .5, 2.9, z - 2.9, z + 2, bev=.14); K.box('paneDark', x - .9, x + .9, 1.7, 2.6, z + 2, z + 2.1); K.box(q, x - 1.1, x + 1.1, .5, 1.6, z + 1.9, z + 2.9, bev=.1); K.box('red', x - 1.13, x + 1.13, 1.3, 1.6, z - 2.8, z + 1.9)
        for s in PM: [K.rod('rubber', (x + s * .85, .42, z + a), (x + s * 1.14, .42, z + a), .42, n=9, caps=3) for a in (-1.8, 1.8)]
        K('white', ball(.7, (1, .5, 1), (x, 3.2, z - 1), sub=1))
    K.box('steel', -2.2, 2.2, 8, 8.2, -2.2, 2.2); fence(K, (-2.1, 2.1), (2.1, 2.1), 8.2); K.box('dark', -.4, .4, 9, 9.7, 1.5, 2.6); K.rod('dark', (0, 9.35, 2.6), (0, 9.35, 3.2), .18)
@part(.3)
def entry1(K): # 5 x 34 x 13, the arch of the Baby Loop: 9.5 m clear, a height gauge with its car
    def front():
        for s in PM:
            K('blue', solid([[(s * x - w, y, -d), (s * x + w, y, -d), (s * x + w, y, d), (s * x - w, y, d)] for x, w, d, y in ((15.1, 1.7, 1.9, -3), (15.3, 1.3, 1.5, 4), (15.2, 1.7, 1.2, 9.5), (14.6, 2.2, 1, 13))])); K.box('concrete', *sorted((s * 13, s * 17)), -3, .7, -2.4, 2.4, bev=.15)
        K.prism('ochre', 'z', [(-14, 9.6), (-8, 9.9), (8, 9.9), (14, 9.6), (15.8, 13.2), (9, 14.3), (-9, 14.3), (-15.8, 13.2)], -.8, .8, bev=.15); words(K, 'red', 'BABY LOOP', 2.4, -1.6, 10.9, .8, .5, .04); words(K, 'blue', '1966', 1.5, 10.6, 11.3, .8, .4, .03); bulbs(K, [(-14.4, 9.9, .95), (-8, 10.25, .95), (8, 10.25, .95), (14.4, 9.9, .95)], 1, .2); bulbs(K, [(-15, 13, .95), (-9, 13.95, .95), (9, 13.95, .95), (15, 13, .95)], 1, .2)
        K.prism('cream', 'z', [(-16.2, 1), (-13.9, 1), (-13.9, 8.6), (-16.2, 8.6)], 1.9, 2.1); [K.box('red' if i % 2 else 'blue', -16, -15.2, 1.4 + i * .9, 2.3 + i * .9, 2.1, 2.15) for i in range(7)] # the gauge, and the smiling car that holds out its hand
        K.prism('red', 'z', [(-15, 3.4), (-14.9, 5), (-14.2, 6.3), (-12.2, 6.3), (-11.5, 5), (-11.4, 3.4)], 2.1, 2.5, bev=.1); [K.rod('white', (x, 5.3, 2.5), (x, 5.3, 2.6), .5, n=12, caps=3) for x in (-13.9, -12.5)]; [K.rod('dark', (x, 5.3, 2.6), (x, 5.3, 2.66), .22, n=8, caps=3) for x in (-13.75, -12.35)]; K.prism('cream', 'z', [(-14.4, 4.3), (-13.9, 3.9), (-12.5, 3.9), (-12, 4.3), (-12.7, 4.1), (-13.7, 4.1)], 2.5, 2.6)
        star(K, 'chrome', 1.6, 0, 15.6, 0, 8)
    facing(K, front)
# the two loops: two arches outside each ring, their feet in concrete, arms to the back of the track, nothing inside. RING: centre of the road, x, y, z, and the normal (x, y) of its surface, measured on the layout
RING = {1: [(14.2, 10.4, -12.9, -.63, .77), (24.9, 30.7, -9.1, -1, .06), (21.4, 45.8, -5.9, -.86, -.51), (-5.3, 57.6, 1.2, .22, -.98), (-22.7, 43.2, 6.5, .91, -.4), (-24.6, 27.8, 9.6, .99, .17), (-17.8, 13.8, 12.2, .75, .66)],
    2: [(-26.7, 17.2, 14.5, .67, .74), (-40.4, 38.8, 11.8, .96, .28), (-40.4, 64.2, 8.4, .96, -.29), (-26.3, 85.2, 4.5, .63, -.78), (21.8, 88.4, -3.7, -.52, -.85), (38.4, 69.3, -7.6, -.91, -.41), (41.5, 44.1, -11.2, -.99, .16), (30.5, 21.1, -14.1, -.75, .66)]}
def loopFrame(K, L, W, H, n, over, lattice, zone): # over: how far the two legs of an arch meet from the middle, share of L; under 0 they cross
    o = W / 2 - 2.2; leg = lambda y, e, x0=.48: e * L * mix(x0, over, y / (H - 1))
    for sd in PM:
        z = sd * o
        for e in PM:
            x = e * L * .48; K('concrete', solid([[(x - w, y, z - w), (x + w, y, z - w), (x + w, y, z + w), (x - w, y, z + w)] for w, y in ((3.2, -5), (3, 1.5), (2.3, 3.2))])); [K.rod('chrome', (x + a, 3.1, z + b), (x + a, 3.7, z + b), .22, n=6, caps=3) for a in (-1.7, 1.7) for b in (-1.7, 1.7)]
            if lattice: truss(K, zone, (x, 2.6, z), (leg(H - 1, e), H - 1, z), 2.9, 1.9, round(H / 5), .42)
            else: K.rod(zone, (x, 2.6, z), (leg(H - 1, e), H - 1, z), 1.5, .75, 10, 3); y0, y1, y2 = H * .16, H * .36, H * .6; K(zone, hose([(leg(y0, e), y0, z), (leg(y1, e) * 1.02 - e * 5.5, y1 * .93, z), (leg(y2, e) - e * 3.2, y2, z), (leg(H * .78, e), H * .78, z)], [.95, .7, .6, .5], 8))
        for k in (.36, .68): y = H * k; K.beam(zone, (leg(y, -1), y, z), (leg(y, 1), y, z), .7 if k > .5 else .9, 0, 3)
        if not lattice: K.turn('chrome', [(0, -2), (1.9, -1), (2.2, 0), (1.9, 1), (0, 2)], 10, 0, H * .86, z)
    for x in (-L * .06, L * .06): K.beam(zone, (x, H - 1.2, -o), (x, H - 1.2, o), .9, 1.2, 3) # over the top, behind the track
    for i in range(6): a = -o + i * o / 3; K.beam(zone, (L * .06 * (-1) ** i, H - 1.2, a), (-L * .06 * (-1) ** i, H - 1.2, a + o / 3), .45)
    for x, y, z, nx, ny in RING[n]: # from the nearest leg round the back of the track to its two edges
        for s in PM: b = (x - nx * 2.1, y - ny * 2.1, z + s * 9.4); e = 1 if x > 0 else -1; a = (leg(y, e), y, s * o); K.beam(zone, a, b, .9, .6, 3, .5); K.box(zone, b[0] - .7, b[0] + .7, b[1] - .7, b[1] + .7, b[2] - .5, b[2] + .5)
        K.beam(zone, (x - nx * 2.3, y - ny * 2.3, z - 9.4), (x - nx * 2.3, y - ny * 2.3, z + 9.4), .8, .9, 3)
@part(.5, 1)
def loop1(K): loopFrame(K, 62, 64, 62, 1, .06, 1, 'steel')
@part(.5, 1)
def loop2(K): loopFrame(K, 96, 80, 99, 2, -.08, 0, 'chrome')
@part(.25)
def garages(K): # 84 x 14 x 8: eleven garages, their doors up, a number on each; the cars are apart
    w = 84 / 11; K.box('fBlock', -42, 42, 0, 5.4, -7, -6.6, drop='bt'); [K.box('shell', *sorted((s * 41.7, s * 42)), 0, 5.4, -7, 4.6) for s in PM]; K.box('terrazzo', -42, 42, -3, .12, -7, 6.8)
    for i in range(11):
        x = -42 + (i + .5) * w; q = ('blue', 'ochre', 'teal', 'red', 'mint')[i % 5]; K.box('warm', x - w / 2 + .2, x + w / 2 - .2, .15, 4.6, -6.6, -6.5, drop='kb'); i and K.box('shell', x - w / 2 - .2, x - w / 2 + .2, 0, 5.4, -6.6, 4.8)
        K.prism(q, 'x', [(4.9, 4.35), (4.9, 4.5), (.6, 4.9), (.6, 4.75)], x - w / 2 + .35, x + w / 2 - .35); K.prism('white', 'z', [(x - w / 2, 5.4), (x + w / 2, 5.4), (x + w / 2, 6.6), (x, 5.9), (x - w / 2, 6.6)], -7, 6.4); K.prism(q, 'z', [(x - w / 2 + .1, 5.45), (x + w / 2 - .1, 5.45), (x + w / 2 - .1, 6.5), (x, 5.8), (x - w / 2 + .1, 6.5)], 6.4, 6.5)
        K.rod('white', (x, 7, 5.6), (x, 7, 5.9), .95, n=16, caps=3); words(K, 'dark', str(i + 1), 1.1, x, 6.45, 5.9, .12); K.beam('chrome', (x, 5.9, 5.7), (x, 6.2, 5.7), .15)
        K.box('steelGrey', x - w / 2 + .5, x - w / 2 + 1.3, .1, 1.6, -6.4, -3); K.box('red', x + w / 2 - 1.4, x + w / 2 - .5, .1, 1.1, -6.3, -5.2); K.rod('lampOn', (x - 2, 5.1, -2), (x + 2, 5.1, -2), .08, n=5); K.rod('rubber', (x + w / 2 - .9, .5, -4.6), (x + w / 2 - .9, .5, -3.4), .4, n=9, caps=3)
    K.box('ceil', -42, 42, 5.3, 5.38, -6.6, 6.3, drop='lrfkt')

# ---------- Z03, the Spiral Tower ----------
@part(.5)
def towerCore(K): # the shaft, 44 m across, 96 high, in arcades; the restaurant and the lifts are apart
    K.turn('concrete', [(25.5, -3), (25.5, .8), (24.5, 1.2), (22, 1.2)], 48); K.turn('shellShade', [(20.8, 1), (20.8, 95)], 24); n = 24
    for y0, y1, r in ((1.2, 15, 22.6), (19, 34, 22.2), (38, 53, 22.2), (57, 71, 22.2), (75, 92, 22.2)):
        for i in range(n):
            def bay():
                h = y1 - y0; w = 2 * r * sin(pi / n) + .05; z = r * cos(pi / n); g = w * .31; c = y1 - 2 - g; K.prism('shell', 'z', [(-w / 2, y0), (-g, y0)] + arc(g, 0, c, 6) + [(g, y0), (w / 2, y0), (w / 2, y1), (-w / 2, y1)], z - 1.1, z, caps=3)
                if y0 < 2: K.sheet('warm' if i % 3 else 'accent2', [(-g, 1.2, z - 1), (g, 1.2, z - 1), (g, c + g, z - 1), (-g, c + g, z - 1)])
            K.at(0, 0, 0, (i + .5) / n * TAU, bay)
        K.turn('white', [(r + .1, y1), (r + .75, y1 + .25), (r + .75, y1 + 1), (r + .2, y1 + 1.3)], 48)
    for y0, y1 in ((16.3, 19), (35.3, 38), (54.3, 57), (72.3, 75)): K.turn('shell', [(22.1, y0), (22.1, y1)], 48); K.turn('blue' if y0 in (16.3, 54.3) else 'ochre', [(22.2, y0 + .8), (22.2, y1 - .7)], 48)
    K.turn('shell', [(22.3, 93.3), (17, 96), (12, 97), (12, 97.5)], 32)
    for i in range(3): # the lifts in their tubes of glass (POINTS.lifts)
        a = (i / 3 + .08) * TAU; K.at(sin(a) * 23.9, 0, cos(a) * 23.9, a, lambda: (K.turn('glaze', [(1.7, 1.2), (1.7, 96)], 10), [K.box('chrome', x - .1, x + .1, 1.2, 96, z - .1, z + .1, drop='bt') for x, z in ((-1.7, 0), (1.7, 0), (0, 1.7))], [K.turn('chrome', [(1.8, y), (1.8, y + .4)], 10) for y in range(8, 96, 9)]))
@part(.4, 1)
def towerRestaurant(K): # it turns on the shaft: 58 m across, its foot at y 96 of the tower, its windows 6 to 10 m higher, the crown and the needle above
    K.turn('shell', [(12, 0), (20, 3.4), (28.4, 5.6), (29, 6)], 48); K.turn('red', [(29, 6), (29, 6.7)], 48); K.turn('warm', [(27.4, 6.7), (28.4, 9.8)], 48); K.turn('white', [(28.4, 9.8), (29, 10), (29, 10.9), (26, 11.8), (16, 13.2), (11, 13.6)], 48); K.turn('blue', [(29.05, 10.2), (29.05, 10.7)], 48)
    for i in range(36): a = i / 36 * TAU; K.beam('chrome', (cos(a) * 27.45, 6.7, sin(a) * 27.45), (cos(a) * 28.45, 9.8, sin(a) * 28.45), .22)
    for i in range(24): a = (i + .5) / 24 * TAU; c, s = cos(a), sin(a); K('ochre' if i % 2 else 'white', solid([[(c * r - s * w, y - d, s * r + c * w), (c * r + s * w, y - d, s * r - c * w), (c * r + s * w, y, s * r - c * w), (c * r - s * w, y, s * r + c * w)] for r, w, y, d in ((13, .5, .5, .15), (20, .9, 3.45, .2), (27.8, 1.4, 5.5, .2))]))
    K.turn('glass', [(11, 13.6), (10, 15.6), (6, 17.2), (2, 17.6)], 24); K.turn('red', [(2, 17.4), (1.5, 19), (2.6, 19.3), (2.6, 19.7), (1, 20)], 12); K.rod('chrome', (0, 19.8, 0), (0, 22.4, 0), .5, .1)
    bulbs(K, [(cos(k / 48 * TAU) * 29.1, 6.35, sin(k / 48 * TAU) * 29.1) for k in range(49)], 1.9, .24)
    for i in range(12): a = i / 12 * TAU; globe(K, cos(a) * 29, 11.2, sin(a) * 29, .4)
@part(0, 1)
def towerLift(K): K.turn('warm', [(1.35, .2), (1.35, 2.6)], 8); K.turn('chrome', [(1.45, 0), (1.45, .2), (0, .2)], 8); K.turn('red', [(1.45, 2.6), (1.2, 3), (0, 3.1)], 8)
@part(.3)
def towerGate(K): # 76 x 24 x 18: seven shells opening like a fan over the queue
    K.box('terrazzo', -38, 38, -3, .3, -12, 12)
    for k in range(7):
        x = (k - 3) * 10.6; h = 17.6 - abs(k - 3) * 1.9; lean = (k - 3) * .9
        K('shell' if k % 2 else 'white', patch(lambda u, v: (x + lean * v + (u - .5) * mix(1.8, 11.4, v ** .8), .3 + h * sin(v * 1.42) + .9 * v * (abs(u - .5) * 2) ** 2 * 1.6, -7 + 15.5 * (1 - cos(v * 1.45)) + 1.2 * v * (1 - (u * 2 - 1) ** 2)), 8, 9, .35)); K.turn('concrete', [(1.7, -3), (1.7, 1), (1.3, 1.6), (0, 1.6)], 10, x, 0, -6.8)
    for k in (-2, -1, 1, 2): K.box('fGlass', k * 10.6 - 3, k * 10.6 + 3, .3, 4.3, -10.5, -5.5, drop='bt'); K.box('accent', k * 10.6 - 3.5, k * 10.6 + 3.5, 4.3, 4.9, -11, -4.6, bev=.1)
    for i in range(8): x = -24.5 + i * 7; K.box('red' if i % 2 else 'teal', x - .9, x + .9, .3, 1.5, 2.4, 3.6, bev=.08); K.prism('white', 'z', [(x - 1.3, 2.7), (x + 1.3, 2.7), (x + 1.3, 3.1), (x, 3.5), (x - 1.3, 3.1)], 2, 4); [K.beam('chrome', (x + q, 1.5, 3), (x + q, 2.7, 3), .08) for q in (-.8, .8)]; fence(K, (x + 1.6, 3), (x + 5.3, 3), .3, 1, 1.9)
    K.box('blue', -15, 15, 6.6, 7.8, 9.6, 10.4, bev=.12); [K.rod('chrome', (x, .3, 10), (x, 6.6, 10), .2) for x in (-13, 13)]; words(K, 'red', 'LA TOUR SPIRALE', 2.5, 0, 7.8, 9.7, .6, .035); bulbs(K, [(-14.5, 7.2, 10.5), (14.5, 7.2, 10.5)], 1.1, .2); K.box('print:tour', -36, -31.6, 1.2, 7.4, 7, 7.3, drop='k'); K.box('print:prices', 31.6, 36, 1.2, 7.4, 7, 7.3, drop='k'); [K.box('chrome', x - .1, x + .1, .3, 1.2, 7, 7.2) for x in (-35.6, -32, 32, 35.6)]
@part(.2)
def floats(K): # the saucer ride, its deck and its booth; what turns is apart, on the axle (POINTS.floats)
    K.turn('concrete', [(13, -3), (13, .5), (12.6, .7), (0, .7)], 28, -6); K.turn('blue', [(13.05, .1), (13.05, .4)], 28, -6); K.turn('ochre', [(3, .7), (2.4, 2), (1.3, 2.6), (1.1, 4.2)], 14, -6)
    for i in range(14): a, b = i / 14 * TAU, (i + 1) / 14 * TAU; i != 0 and fence(K, (-6 + cos(a) * 12.5, sin(a) * 12.5), (-6 + cos(b) * 12.5, sin(b) * 12.5), .7, 1, 3)
    K.box('terrazzo', 6.5, 20, -3, .2, -7, 7); K.turn('accent', [(2.2, .2), (2.2, 1.3)], 10, 13, 0, 0); K.turn('paneDark', [(2, 1.3), (2, 2.8)], 10, 13, 0, 0); K.turn('white', [(3.2, 2.8), (3.3, 3), (1, 3.7), (0, 3.8)], 14, 13, 0, 0); words(K, 'red', 'SOUCOUPES', 1.1, 13, 3.9, 1.2, .25); K.beam('chrome', (10, 3.9, 1.3), (16, 3.9, 1.3), .16)
@part(.2, 1)
def floatsSpin(K): # eight arms and their saucers, turning; origin at the foot of the axle, the saucers 7 m high
    K.turn('chrome', [(.9, 4), (.9, 8.4), (1.9, 8.8), (1.9, 9.4), (.4, 10.2), (.2, 12)], 14); K('red', ball(.55, (1, 1, 1), (0, 12.2, 0), sub=2))
    for i in range(8):
        a = i / 8 * TAU; c, s = cos(a), sin(a); y = 5.4 + (i % 2) * 1.1; x, z = c * 10.2, s * 10.2; K.beam('steel', (c * 1.4, 7.6, s * 1.4), (x, y + .3, z), .42, .5); K.beam('chrome', (c * 1.7, 9.1, s * 1.7), (c * 7, y + 1.6, s * 7), .12)
        K.turn(('red', 'ochre', 'teal', 'cream')[i % 4], [(.3, -.5), (1.3, -.2), (1.95, .1), (1.95, .28), (1.3, .6)], 14, x, y, z); K.turn('dark', [(1.28, .58), (0, .5)], 10, x, y, z); K.turn('pane', [(.9, .6), (.75, 1.1), (.3, 1.35), (0, 1.4)], 8, x, y, z); K.turn('bulb', [(1.97, .12), (1.97, .24)], 14, x, y, z)
@part(.4)
def skyPylon(K): # 16 x 16 x 102, a girder that narrows; its head is apart, to be turned along the cable
    for s in PM: [K('concrete', solid([[(s * 6.4 - w, y, q * 6.4 - w), (s * 6.4 + w, y, q * 6.4 - w), (s * 6.4 + w, y, q * 6.4 + w), (s * 6.4 - w, y, q * 6.4 + w)] for w, y in ((1.6, -4), (1.5, 1), (1, 2))])) for q in PM]
    truss(K, 'steel', (0, 1.5, 0), (0, 34, 0), 12.8, 7.4, 4, .62); truss(K, 'steel', (0, 34, 0), (0, 72, 0), 7.4, 4.4, 6, .5); truss(K, 'steel', (0, 72, 0), (0, 97, 0), 4.4, 3.6, 6, .4)
    for y, w in ((34, 4.4), (72, 2.9)): K.box('steel', -w, w, y - .2, y + .15, -w, w); [fence(K, a, b, y + .15, 1.1, 3) for a, b in (((-w, w), (w, w)), ((-w, -w), (w, -w)), ((-w, -w), (-w, w)), ((w, -w), (w, w)))]
    for y in range(4, 96, 2): london.LOW or K.beam('steelGrey', (1.2, y, -mix(6.4, 1.8, y / 97) - .1), (1.9, y, -mix(6.4, 1.8, y / 97) - .1), .07)
@part(.25, 1)
def skyHead(K): # the head of the pylon, foot at y 97 of the pylon: the cables run along x at y 3.1, z -3.2 and 3.2
    K.box('steel', -2.2, 2.2, -.2, .3, -2.2, 2.2); K.box('steel', -.8, .8, .3, 2.6, -4.2, 4.2, bev=.1)
    for s in PM:
        K.box('steel', -4, 4, 2.2, 2.55, s * 3.2 - .6, s * 3.2 + .6); [K.rod('chrome', (x, 2.9 - abs(x) * .05, s * 3.2 - .18), (x, 2.9 - abs(x) * .05, s * 3.2 + .18), .52, n=12, caps=3) for x in (-3.3, -1.1, 1.1, 3.3)]; K.box('grate', -4, 4, 1.2, 1.3, s * 4.2 - .5, s * 4.2 + .5); fence(K, (-4, s * 4.7), (4, s * 4.7), 1.3, 1.05, 2)
    K.turn('red', [(1.5, 2.6), (1.3, 3.8), (0, 4.4)], 8); K.rod('red', (0, 4, 0), (0, 7.4, 0), .08); K('lampRed', ball(.22, (1, 1, 1), (0, 7.5, 0), sub=1))
@part(.2, 1)
def skyCabin(K): # hangs from the cable at its origin, 4.4 m high, x along the cable
    K.box('dark', -.7, .7, -.2, .1, -.1, .1); K.beam('chrome', (0, 0, 0), (0, -1.4, .0), .14); K.turn('accent', [(0, -1.3), (1.1, -1.5), (1.35, -1.8)][::-1], 12); K.turn('paneDark', [(1.3, -3.1), (1.25, -1.8)], 12); K.turn('accent', [(0, -4.3), (.9, -4.2), (1.35, -3.6), (1.35, -3.1)], 12); K.turn('chrome', [(1.4, -3.3), (1.4, -3.12)], 12); [K.beam('accent', (cos(a) * 1.3, -3.1, sin(a) * 1.3), (cos(a) * 1.28, -1.8, sin(a) * 1.28), .1) for a in [i / 6 * TAU for i in range(6)]]
@part(.35)
def rocket(K): # 32 x 32 x 112: the moon rocket at x 4, its gantry at x -8; the lift is apart (POINTS.gantry)
    K.box('concrete', -15, 15, -3, 1.2, -13, 13, bev=.3); K.turn('dark', [(6.5, 1.25), (0, 1.25)], 16, 4)
    P = [(3.2, 9), (4.6, 13), (5.5, 20), (5.5, 52), (5.1, 53), (5.1, 78), (4.7, 80), (4.2, 88), (2.9, 97), (1.4, 104), (0, 108)]; cut = lambda a, b: [(r, y) for r, y in P if a <= y <= b]
    K.turn('white', cut(9, 53), 20, 4); K.turn('white', cut(53, 88), 20, 4); K.turn('red', cut(88, 108), 20, 4); K.rod('chrome', (4, 107, 0), (4, 112, 0), .22, .04); K.turn('dark', [(2.6, 6), (1.7, 8.6), (3, 9.2)][::1], 14, 4)
    for y0, y1, r, z in ((20, 22.5, 5.56, 'red'), (50, 52, 5.56, 'blue'), (54.5, 57, 5.16, 'blue'), (78.2, 79.6, 5.05, 'ochre'), (60, 60.7, 5.16, 'red')): K.turn(z, [(r, y0), (r, y1)], 20, 4)
    for i in range(4):
        def fin(): K.prism('red', 'x', [(4.6, 12), (5.4, 24), (7, 19), (11.5, 7), (11.5, 1.4), (9.6, 1.4), (7.4, 7)], -.32, .32, bev=.12); K.rod('chrome', (0, 1.2, 10.5), (0, 2.2, 10.5), .7, n=8, caps=3)
        K.at(4, 0, 0, i * pi / 2 + pi / 4, fin)
    for i in range(5): K.at(4, 0, 0, (i - 2) * .5, lambda: (K.rod('chrome', (0, 72, 4.9), (0, 72, 5.3), .95, n=14, caps=3), K.rod('paneDark', (0, 72, 5.3), (0, 72, 5.35), .7, n=12, caps=3)))
    for i, c in enumerate('SPEEDLAND'): words(K, 'blue', c, 2.5, 4, 46.6 - i * 2.8, 5.3, .35, .04)
    truss(K, 'steelRed', (-8.5, 1.2, 0), (-8.5, 92, 0), 7, 7, 13, .45)
    for i in range(8):
        y = 12 + i * 11.4; K.box('grate', -12.2, -4.8, y - .12, y + .12, -3.7, 3.7); fence(K, (-12, 3.6), (-5, 3.6), y + .12, 1.05, 2.4); i % 2 and truss(K, 'steelRed', (-5, y + 1, 0), (-1, y + .6, 0), 1.6, 1.2, 3, .2); i % 2 and K.box('cream', -1.6, -.9 + (i == 7) * .8, y - .6, y + 2, -1.3, 1.3)
    K.box('steelRed', -12.4, -4.6, 92, 93, -3.9, 3.9); K.beam('steelRed', (-8.5, 93, 0), (-8.5, 101, 0), .8); truss(K, 'steelRed', (-12, 97, 0), (7, 98, 0), 1.3, .8, 8, .18); K.beam('chrome', (-8.5, 101, 0), (4, 98.2, 0), .1); K('lampRed', ball(.35, (1, 1, 1), (-8.5, 101.4, 0), sub=1))
    [K.box('chrome', -12.3 - .1, -12.1, 1.2, 92, z - .1, z + .1) for z in (-1.3, 1.3)]; K.box('fBlock', -14.5, -3, 1.2, 5.2, 6, 11.5, drop='b'); K.box('blue', -15, -2.6, 5.2, 5.7, 5.6, 12); words(K, 'red', 'LUNE 1969', 1.6, 5, 2.7, 12, .5, .03); K.rod('cream', (10.5, 2.6, -6), (10.5, 2.6, -11), 1.4, n=12, caps=3); [K.box('concrete', 9.4, 11.6, 1.2, 1.8, z - .3, z + .3) for z in (-7, -10)]
    for a, b in (((-15, 13), (15, 13)), ((15, 13), (15, -13)), ((-15, -13), (15, -13)), ((-15, 13), (-15, -13))): fence(K, a, b, 1.2, 1.1, 3)
@part(.2, 1)
def gantryLift(K): K.box('ochre', -.9, 0, 0, 2.7, -1.25, 1.25, bev=.1); K.box('paneDark', -.95, -.9, 1.1, 2.1, -.9, .9); K.box('dark', -.8, -.1, 2.7, 3, -.9, .9)
@part(.35)
def wheel(K): # 72 x 22 x 80: the legs of the great wheel, its station; the rim and the cabins are apart, axle at y 43
    for s in PM:
        for e in PM: K('concrete', solid([[(e * 15 - w, y, s * 9 - w), (e * 15 + w, y, s * 9 - w), (e * 15 + w, y, s * 9 + w), (e * 15 - w, y, s * 9 + w)] for w, y in ((1.9, -4), (1.8, 1), (1.2, 2.2))])); truss(K, 'steel', (e * 15, 1.8, s * 8.8), (e * .9, 42.5, s * 3.9), 2, 1.3, 8, .34)
        K.rod('steel', (0, 43, s * 2.7), (0, 43, s * 4.8), 1.6, n=14, caps=3); K.beam('steel', (-8.8, 20.5, s * 6.7), (8.8, 20.5, s * 6.7), .7); K.rod('red', (0, 43, s * 4.8), (0, 43, s * 5.1), 2.2, n=16, caps=3)
    K.box('terrazzo', -20, 20, -3, .3, -10.5, 10.5); K.box('concrete', -8, 8, .3, 3.2, -4, 4); stairs(K, 'concrete', 4, 2.9, 0, .3, 4, 9, .4); K.box('accent', -8.3, 8.3, 3.2, 3.5, -4.3, 4.3); fence(K, (-8, 4.1), (-2.2, 4.1), 3.5); fence(K, (2.2, 4.1), (8, 4.1), 3.5)
    words(K, 'red', 'GRANDE ROUE', 1.5, 0, 4.9, 4.1, .35); K.beam('chrome', (-8, 4.8, 4.2), (8, 4.8, 4.2), .2); K.turn('accent', [(1.8, .3), (1.8, 2.9)], 10, 15, 0, 1); K.turn('white', [(2.8, 2.9), (.6, 3.8), (0, 3.9)], 12, 15, 0, 1)
@part(.35, 1)
def wheelRim(K): # turns about z on the axle at its origin: 35 m in radius, sixteen spokes; the hooks of the cabins are at POINTS.cabins
    n = 32
    for s in PM:
        z = s * 2.1
        for r, t in ((34.4, .5), (30.6, .3)): P = [(cos(i / n * TAU) * r, sin(i / n * TAU) * r, z) for i in range(n + 1)]; [K.beam('white' if r > 32 else 'steel', a, b, t) for a, b in zip(P, P[1:])]
        for i in range(n): a = i / n * TAU; b = (i + .5) / n * TAU; K.beam('steel', (cos(a) * 30.6, sin(a) * 30.6, z), (cos(b) * 34.4, sin(b) * 34.4, z), .2); K.beam('steel', (cos(b) * 34.4, sin(b) * 34.4, z), (cos(a + TAU / n) * 30.6, sin(a + TAU / n) * 30.6, z), .2)
        for i in range(16): a = i / 16 * TAU; K.beam('ochre' if i % 2 else 'white', (cos(a) * 2, sin(a) * 2, s * 2.5), (cos(a) * 30.6, sin(a) * 30.6, z), .36, .2)
        K.prism('red', 'z', [(cos(i / 32 * TAU) * (6.4 if i % 2 else 9.5), sin(i / 32 * TAU) * (6.4 if i % 2 else 9.5)) for i in range(32)], *sorted((s * 2.5, s * 2.75))); K.prism('ochre', 'z', disc(4.4, n=20), *sorted((s * 2.75, s * 2.95))); bulbs(K, [(cos(i / 64 * TAU) * 34.4, sin(i / 64 * TAU) * 34.4, s * 2.45) for i in range(65)], 3.37, .3)
    for i in range(16): a = (i + .5) / 16 * TAU; K.beam('chrome', (cos(a) * 34.4, sin(a) * 34.4, -2.2), (cos(a) * 34.4, sin(a) * 34.4, 2.2), .26); K.beam('steel', (cos(a) * 30.6, sin(a) * 30.6, -2.1), (cos(a) * 30.6, sin(a) * 30.6, 2.1), .2)
    K.rod('steel', (0, 0, -2.7), (0, 0, 2.7), 1.9, n=14, caps=3)
@part(.2, 1)
def wheelCabin(K): # hangs from its origin, 3.4 m
    K.beam('chrome', (-1.1, -1, 0), (0, 0, 0), .12); K.beam('chrome', (1.1, -1, 0), (0, 0, 0), .12); K.prism('accent', 'z', [(-1.7, -1.3), (1.7, -1.3), (1.2, -.9), (-1.2, -.9)], -1.35, 1.35); K.box('paneDark', -1.25, 1.25, -2.3, -1.3, -1.05, 1.05, drop='bt'); K.prism('accent', 'z', [(-1.35, -2.3), (1.35, -2.3), (1.35, -2.8), (.9, -3.4), (-.9, -3.4), (-1.35, -2.8)], -1.15, 1.15); K.box('white', -1.4, 1.4, -2.4, -2.25, -1.2, 1.2); [K.beam('accent', (x, -2.3, z), (x, -1.3, z), .1) for x in (-1.25, 1.25) for z in (-1.05, 1.05)]

# ---------- Z04, the two Dares ----------
@part(.35)
def hoarding(K): # 54 x 8 x 74: the giant board on its trestles, a car diving out of its picture
    for x in (-20, 0, 20):
        K('concrete', solid([[(x - w, y, -z), (x + w, y, -z), (x + w, y, z), (x - w, y, z)] for w, z, y in ((1.9, 3.9, -4), (1.7, 3.8, 1.5))])); truss(K, 'steel', (x, 1.3, 1.5), (x, 71, 1.1), 2, 1.6, 15, .36); truss(K, 'steel', (x, 1.3, -2.6), (x, 64, -.6), 1.6, 1.2, 12, .3)
        for y in (16, 30, 44, 58): K.beam('steel', (x, y, 1.3), (x, y, -2.2 + y * .025), .4)
    for y in (18, 30.5): [K.beam('steel', (a, y - 9, -.2), (a + 20, y, -.2), .45) for a in (-20, 0)]; [K.beam('steel', (a, y, -.2), (a + 20, y - 9, -.2), .45) for a in (-20, 0)]
    K.box('white', -27, 27, 33.5, 70.5, 1.8, 2.6, bev=.2); K.sheet('sky', [(-26.2, 34.3, 2.64), (26.2, 34.3, 2.64), (26.2, 69.7, 2.64), (-26.2, 69.7, 2.64)])
    for i in range(18): # rays round a low sun
        a = i / 18 * TAU; c = (11, 47); R = 46; P = [c, (c[0] + cos(a) * R, c[1] + sin(a) * R), (c[0] + cos(a + .17) * R, c[1] + sin(a + .17) * R)]
        def clip(P):
            for k, m, s in ((0, 26.1, 1), (0, -26.1, -1), (1, 69.6, 1), (1, 34.4, -1)):
                Q = []
                for p, q in zip(P, P[1:] + P[:1]):
                    A, B = s * (m - p[k]), s * (m - q[k]); A >= 0 and Q.append(p)
                    if A * B < 0: t = A / (A - B); Q.append((mix(p[0], q[0], t), mix(p[1], q[1], t)))
                P = Q
            return P
        P = clip(P); len(P) > 2 and K.sheet('cream' if i % 2 else 'ochre', [(x, y, 2.68) for x, y in P])
    K.prism('ochre', 'z', disc(6.4, 11, 47, 24), 2.68, 2.9, caps=2); K.prism('red', 'z', [(-26, 34.5), (26, 34.5), (26, 37.2), (19, 40), (13, 37.6), (5, 42), (-3, 38), (-12, 43), (-19, 38.6), (-26, 40.5)], 2.7, 3, caps=2) # the hills
    def car(): # its nose down to the right of who looks, its tail over the edge of the board
        K.prism('teal', 'z', [(-15, -1), (-15.6, 1.6), (-14.6, 3.1), (-9, 3.3), (-4.6, 6.6), (2, 6.7), (6.4, 3.4), (14, 2.7), (15.4, 1), (15, -1.3), (11.6, -1.5), (-12, -1.5)], 0, 2.6, bev=.35); K.prism('paneDark', 'z', [(-8, 3.4), (-4.4, 5.9), (-1.6, 5.9), (-1.6, 3.4)], 2.6, 2.75, caps=2); K.prism('paneDark', 'z', [(-.9, 3.4), (-.9, 5.9), (1.7, 5.9), (5, 3.4)], 2.6, 2.75, caps=2); K.prism('cream', 'z', [(-15.2, 1.2), (14.6, 1.2), (14.4, 2), (-15.1, 2)], 2.6, 2.74, caps=2)
        for x in (-9.4, 9.2): K.rod('rubber', (x, -1.5, .4), (x, -1.5, 3.1), 2.7, n=20, caps=3); K.rod('chrome', (x, -1.5, 3.1), (x, -1.5, 3.3), 1.7, n=14, caps=3); K.rod('red', (x, -1.5, 3.3), (x, -1.5, 3.45), .6, n=8, caps=3)
        K.box('chrome', 14.9, 16, -1.1, .2, .1, 2.8); K.box('chrome', -16.2, -15.2, -1.1, .2, .1, 2.8); K.rod('lampOn', (14.6, 1.1, 2.6), (14.6, 1.1, 2.9), .8, n=10, caps=3); [K.beam('cream', (-17 - i * 1.5, 1.5 + i * 1.6, .3), (-24 - i * 3, 1.5 + i * 1.6, .3), .5) for i in range(3)]
    M = {z: list(L) for z, L in K.z.items()}; K.z = {}; car(); a = -.62
    for z, L in K.z.items():
        for bm in L:
            for v in bm.verts: x, y = v.co.x, v.co.z; v.co.x, v.co.z = x * cos(a) - y * sin(a) - 3, x * sin(a) + y * cos(a) + 56; v.co.y -= 2.9
        M.setdefault(z, []).extend(L)
    K.z = M
    K.box('blue', -25, 25, 22.6, 23.4, 1, 2.6); words(K, 'red', 'LE GRAND PLONGEON', 5, 0, 23.6, 1.2, .9, .035, 49); K.box('blue', -25, 25, 29.6, 30.2, 1, 2); bulbs(K, [(-26.6, 34, 2.8), (26.6, 34, 2.8), (26.6, 70, 2.8), (-26.6, 70, 2.8), (-26.6, 34, 2.8)], 1.7, .3); K.box('grate', -26, 26, 31.8, 32, 1.4, 3.4); fence(K, (-26, 3.4), (26, 3.4), 32, 1.1, 4)
CHUTE = [(33, 40), (27, 39.2), (20, 33), (6, 20.5), (-8, 9), (-16, 4.6), (-24, 3.1), (-34, 3)] # the fall of the flume, its water, x and y, at z 5
@part(.3)
def chute(K): # 78 x 22 x 46: the climb on a belt (z -5), the turn at the top, the fall (z 5) into the pool; the boat is apart (POINTS.chute)
    K.turn('concrete', [(13, -3), (13, 1.6), (12, 1.6), (12, .6)], 24, -25.5, sz=.82); K.turn('poolWater', [(12, 1.15), (0, 1.15)], 24, -25.5, sz=.82); K.turn('blue', [(13.05, 1), (13.05, 1.5)], 24, -25.5, sz=.82)
    def trough(P, z): # a trough of moulded resin, blue outside, its water; P from top to bottom
        for (x0, y0), (x1, y1) in zip(P, P[1:]):
            for a, b, h0, h1, q in ((-1.9, -1.55, -.5, 1, 'teal'), (1.55, 1.9, -.5, 1, 'teal'), (-1.55, 1.55, -.5, -.15, 'blue')): K(q, solid([[(x, y + h0, z + a), (x, y + h0, z + b), (x, y + h1, z + b), (x, y + h1, z + a)] for x, y in ((x0, y0), (x1, y1))]))
            K.sheet('poolWater', [(x0, y0 + .12, z + 1.55), (x1, y1 + .12, z + 1.55), (x1, y1 + .12, z - 1.55), (x0, y0 + .12, z - 1.55)][::-1] if x0 < x1 else [(x1, y1 + .12, z + 1.55), (x0, y0 + .12, z + 1.55), (x0, y0 + .12, z - 1.55), (x1, y1 + .12, z - 1.55)])
    up = [(33, 40), (-4, 8), (-16, 4.6)]; trough(CHUTE, 5); trough(up, -5); trough([(33, 40), (35.4, 40)], 5); trough([(33, 40), (35.4, 40)], -5); K.box('teal', 35.2, 37.6, 39.5, 41, -6.9, 6.9); K.box('teal', 33, 35.4, 39.5, 39.9, -3.2, 3.2)
    for x in (30, 20, 9, -2, -12):
        y = [mix(b[1], a[1], (x - b[0]) / (a[0] - b[0])) for a, b in zip(CHUTE, CHUTE[1:]) if b[0] <= x <= a[0]][0]; yb = [mix(b[1], a[1], (x - b[0]) / (a[0] - b[0])) for a, b in zip(up, up[1:]) if b[0] <= x <= a[0]][0]
        for z, h in ((5, y), (-5, yb)): truss(K, 'steel', (x, -1, z), (x, h - .5, z), 3.4, 2.4, max(2, round(h / 5)), .32); K.box('concrete', x - 2.4, x + 2.4, -3, .5, z - 2.4, z + 2.4)
        K.beam('steel', (x, min(y, yb) * .8, 4), (x, min(y, yb) * .8, -4), .4)
    truss(K, 'steel', (35.5, -1, 0), (35.5, 39.4, 0), 5, 3.6, 8, .4)
    K.prism('accent', 'x', [(-7.6, 43.2), (0, 45.8), (7.6, 43.2), (7.6, 43.6), (0, 46.2), (-7.6, 43.6)], 31.5, 38.5); [K.beam('white', (x, 40.5, z), (x, 43.6, z), .3) for x in (32.4, 37.6) for z in (-6.9, 6.9)]
    K.turn('accent', [(2, 0), (2, 2.8)], 10, -35.6, 0, -8.4); K.turn('white', [(2.9, 2.8), (.5, 3.9), (0, 4)], 12, -35.6, 0, -8.4); K.box('concrete', -20, -8, -2, 1.4, -10.8, -7.2); fence(K, (-20, -10.7), (-8, -10.7), 1.4)
    K.at(-9, 0, 10.2, 0, lambda: (sign(K, 9, 3.4, 0, 4.4, 0, 'LA RIVIÈRE', 'blue', 'cream', lh=1.3), [K.beam('white', (x, 0, 0), (x * .8, 3.4, 0), .2) for x in (-2, 2)]))
@part(.2, 1)
def flumeBoat(K): # 5 m long, x forward, floating at y 0
    K('ochre', solid([[(x, y, -w), (x, y + h, -w * 1.1), (x, y + h, w * 1.1), (x, y, w)] for x, w, y, h in ((-2.5, .9, -.1, .9), (1.4, 1, -.1, .9), (2.3, .7, .15, .95), (2.8, .25, .5, .8))])); K.box('dark', -2.2, 1.3, .78, .84, -.8, .8); K.prism('red', 'z', [(1.4, .8), (2.8, 1.3), (2.6, 1.9), (2.1, 1.5)], -.2, .2); [K.box('seat', x, x + .25, .8, 1.3, -.75, .75) for x in (-2, -.9, .2)]
def dareArch(K, name, under, ink, z0, half, clear): # 5 x 34 x 15: two chrome legs leaning over the road, a board, a fan of blades (`half` to the edge of the road, `clear` over it)
    def front():
        for s in PM:
            K.box('concrete', *sorted((s * (half + 1.6), s * 17)), -3, .8, -2.4, 2.4, bev=.15); K.rod('chrome', (s * (half + 3.4), .8, -1), (s * (half + 1.9), 15.4, -.3), 1.1, .7, 12, 3); K.rod(z0, (s * (half + 4.7), .8, 1.1), (s * (half + 2.9), 13, .4), .7, .5, 10, 3)
            for i in range(4): K.prism(z0 if i % 2 else 'ochre', 'z', [(s * (half + .8), clear + .9 + i * .75), (s * (half + 4.9 - i * .5), clear + 1.7 + i * .95), (s * (half + 4.7 - i * .5), clear + 2.3 + i * .95), (s * (half + .8), clear + 1.45 + i * .75)][::s], -.5 - i * .1, .5 + i * .1)
        w = half + 1.2; K.prism('cream', 'z', [(-w, clear + .2), (w, clear + .2), (w + .5, clear + 3.5), (-w - .5, clear + 3.5)], -.8, .8, bev=.15); words(K, ink, name, 1.9, 0, clear + 1.35, .8, .5, .03, 2 * w - 2); words(K, z0, under, .7, 0, clear + .42, .8, .2, .02)
        bulbs(K, [(-w, clear + .28, .95), (w, clear + .28, .95)], 1, .2); bulbs(K, [(-w - .4, clear + 3.4, .95), (w + .4, clear + 3.4, .95)], 1, .2); star(K, 'chrome', 1.4, 0, clear + 4.5, 0, 8)
    facing(K, front)
@part(.3)
def entry2(K): dareArch(K, 'SANS ÉLAN, ON TOMBE', '1974', 'red', 'blue', 10.9, 11)
@part(.35)
def giant(K): # 18 x 14 x 34: the fibreglass mechanic, his right arm pointing to the left of who looks, a spanner in the other hand
    K.turn('concrete', [(9, -3), (9, 1), (8.4, 1.4), (0, 1.4)], 20, sz=.78); [K.rod('bulb', (cos(a) * 9.05, .9, sin(a) * 7.05), (cos(a) * 9.2, .9, sin(a) * 7.2), .25, n=6, caps=3) for a in [i / 14 * TAU for i in range(14)]]
    for s in PM: K('brown', blob(2.3, (.95, .62, 1.45), (s * 3, 2.5, 1.3), sub=2)); K('red', hose([(s * 2.9, 2.6, 0), (s * 2.9, 9, .2), (s * 2.1, 15.6, 0)], [2.1, 2.2, 2.7], 10, 3)); K.turn('white', [(2.3, 3.6), (2.45, 3.6), (2.45, 4.6), (2.3, 4.6)], 10, s * 2.9, 0, 0)
    K.turn('red', [(3.9, 13.4), (4.9, 15.4), (4.9, 17), (4.5, 19.6)], 14, sz=.78); K.turn('cream', [(4.5, 19.4), (4.9, 22.4), (4.6, 24.6), (3, 26), (1.5, 26.5)], 14, sz=.78); K.turn('dark', [(4.95, 16.6), (4.95, 17.4)], 14, sz=.79); K.box('chrome', -.8, .8, 16.4, 17.6, 3.7, 4.05)
    K.prism('red', 'z', [(-2.7, 17.3), (2.7, 17.3), (2.3, 23.2), (-2.3, 23.2)], 3.2, 4.2, bev=.2); K.box('cream', -1.7, 1.7, 20.3, 22.2, 4.2, 4.3); words(K, 'blue', 'MAX', 1.3, 0, 20.6, 4.3, .12); [K('red', hose([(s * 2, 23, 3.9), (s * 2.6, 25.3, 2.4), (s * 2.3, 26, 0), (s * 1.6, 23, -3.5)], .5, 5)) for s in PM]; [K.rod('ochre', (s * 1.9, 22.6, 4.1), (s * 1.9, 22.6, 4.5), .4, n=8, caps=3) for s in PM]
    K('cream', hose([(-4, 24.4, 0), (-6.4, 24.6, .6), (-8.4, 25, 1)], [1.9, 1.7, 1.8], 9, 3)); K('skin', hose([(-8.2, 25, 1), (-11, 25.7, 1.4)], [1.15, 1], 8, 3), blob(1.35, (1, .9, .8), (-11.9, 25.9, 1.5), sub=2), hose([(-12.6, 26.3, 1.6), (-15.2, 26.8, 1.8)], [.48, .4], 6, 3), hose([(-11.8, 26.8, 1.9), (-11.5, 28.1, 2)], [.42, .34], 6, 3))
    K('cream', hose([(4, 24.4, 0), (6.4, 22.6, .2), (7.1, 20, .6)], [1.9, 1.75, 1.8], 9, 3)); K('skin', hose([(7.1, 20.2, .6), (6.9, 17.6, 2.4), (6.6, 16.6, 4)], [1.15, 1.05, .95], 8, 3), blob(1.35, (.9, 1, .9), (6.5, 16.6, 4.9), sub=2))
    K.prism('chrome', 'z', [(6, 9.5), (7, 9.5), (7, 23.4), (8.3, 24.6), (8.5, 26.6), (7.5, 27.6), (7.4, 25.8), (6.5, 25.2), (5.6, 25.8), (5.5, 27.6), (4.5, 26.6), (4.7, 24.6), (6, 23.4)], 5.1, 5.9, bev=.15); K.rod('chrome', (6.5, 9, 5.1), (6.5, 9, 5.9), 1.5, n=14, caps=3); K.rod('dark', (6.5, 9, 5.05), (6.5, 9, 5.95), .75, n=6, caps=3)
    K.rod('skin', (0, 26, 0), (0, 27.6, .1), 1.5, n=10); K('skin', blob(2.75, (.95, 1.05, .95), (0, 29, .2), sub=2), blob(.75, (1, .9, 1.1), (0, 28.9, 2.9), sub=2), *[blob(.65, (.5, 1, .8), (s * 2.6, 28.9, .1), sub=1) for s in PM]); K('white', hose([(-1.5, 28.1, 2.25), (-.8, 27.55, 2.6), (0, 27.4, 2.7), (.8, 27.55, 2.6), (1.5, 28.1, 2.25)], [.12, .3, .34, .3, .12], 6, 3)) # a wide grin
    for s in PM: K('white', blob(.62, (.9, 1.1, .5), (s * 1.05, 30, 2.3), sub=1)); K('dark', blob(.3, (1, 1.2, .6), (s * 1, 30, 2.66), sub=1), bar((s * .5, 31, 2.5), (s * 1.7, 31, 2.1), .3)); K('brown', blob(1, (.6, 1.1, 1.2), (s * 2.35, 29.8, -.5), sub=1))
    K.turn('blue', [(2.85, 30.6), (2.95, 31.4), (2.5, 32.8), (1.3, 33.6), (0, 33.8)], 14, 0, 0, .1); K.prism('ochre', 'y', [(-2.5, 1.6), (-1.9, 4.2), (0, 4.9), (1.9, 4.2), (2.5, 1.6)], 30.9, 31.25); K.turn('ochre', [(2.97, 31), (2.97, 31.5)], 14, 0, 0, .1)
@part(.3)
def spike(K): # the spindle without its nine cars (the assembly puts them on)
    K.turn('concrete', [(9, -3), (9, .7), (8.4, 1), (0, 1)], 20); K.turn('flowers', [(8.3, 1), (7, 1.6), (4, 1.7), (3.6, 1)], 20); K.turn('shell', [(3.4, 1), (1.6, 2.4), (.9, 4.4)], 14); K.rod('chrome', (0, 3, 0), (0, 39, 0), .62, .42, 10); K.rod('chrome', (0, 39, 0), (0, 42.4, 0), .42, .02, 10); bulbs(K, [(cos(i / 20 * TAU) * 8.9, .85, sin(i / 20 * TAU) * 8.9) for i in range(21)], 1.4, .18)
    for i in range(5): a = i / 5 * TAU; K.at(cos(a) * 6.2, 1, sin(a) * 6.2, -a + pi / 2, lambda: K.box('lampOn', -.35, .35, .2, .7, -.3, .3))
@part(.3)
def ringShow(K): # 66 x 24 x 24: two ramps and a sun of sheet metal standing across x, its hole 5 m in radius at y 12; fire and car are apart
    def sun():
        n = 28; out = [(sin(i / n * TAU) * (11.3 if i % 2 else 7.9), 12 + cos(i / n * TAU) * (11.3 if i % 2 else 7.9)) for i in range(n)]
        for i in range(n):
            a, b = i / n * TAU, (i + 1) / n * TAU; P = [(sin(a) * 5.2, 12 + cos(a) * 5.2), (sin(b) * 5.2, 12 + cos(b) * 5.2), out[(i + 1) % n], out[i]]; K.prism('ochre', 'z', P, -.25, .25)
            q = lambda t, r: (sin(t) * r, 12 + cos(t) * r); [K.prism('red', 'z', [q(a, 5.2), q(b, 5.2), q(b, 6.7), q(a, 6.7)], *sorted((s * .25, s * .45))) for s in PM]
        [bulbs(K, [(sin(i / 30 * TAU) * 5.9, 12 + cos(i / 30 * TAU) * 5.9, s * .6) for i in range(31)], 1.2, .2) for s in PM]
        for s in PM: truss(K, 'steel', (s * 9.6, .2, 0), (s * 7.4, 8, 0), 1.6, 1.2, 3, .26); K.beam('steel', (s * 9.6, .5, 0), (s * 4, .5, 0), .4)
    K.at(0, 0, 0, pi / 2, sun); K.box('asphaltPark', -33, 33, -3, .1, -12, 12)
    for s in PM:
        P = [(s * (32 - i * 2.05), .1 + 6.4 * (i / 9) ** 2.1) for i in range(10)]; out = lambda z0, z1, zone, d=0: K(zone, solid([[(x, y + d, z0), (x, y + d, z1), (x, y + d - .25 - .3 * (d == 0), z1), (x, y + d - .25 - .3 * (d == 0), z0)] for x, y in P])); out(-4, 4, 'cream')
        [out(a, b, z, .05) for a, b, z in ((-3.4, -2, 'blue'), (-1.8, -.4, 'red'), (.4, 1.8, 'ochre'), (2, 3.4, 'blue'))]
        for i in (4, 6, 8, 9): x, y = P[i]; [K.beam('steel', (x, 0, z), (x, y - .4, z), .3) for z in (-3.7, 0, 3.7)]; i > 4 and K.beam('steel', (x, .3, -3.7), (x, y - .5, 3.7), .18)
        fence(K, (s * 32, 11.6), (s * 12, 11.6), .1, 1.05, 2.5); fence(K, (s * 32, -11.6), (s * 12, -11.6), .1, 1.05, 2.5); K.at(s * 24, 0, 8.6, 0, lambda: (K.box('print:fire', -2, 2, 1, 6, -.1, .1), K.box('chrome', -1.7, -1.5, 0, 1, -.08, .08), K.box('chrome', 1.5, 1.7, 0, 1, -.08, .08)))
@part(.35)
def launcher(K): # 36 x 32 x 26, its mouth up to 31: what stands round the spring that fires the cars, x along the flight; the ramp climbs from y 2 to 10 between z -10 and 10, the spring (13.7 in radius) and its plungers are apart
    def front(): # read by those who drive in
        z = 17; [(K.box('concrete', *sorted((s * 13.6, s * 16.4)), -3, 1, z - 1.6, z + 1.6, bev=.15), truss(K, 'steel', (s * 15, 1, z), (s * 15, 25.6, z), 1.8, 1.8, 7, .32)) for s in PM]; truss(K, 'steel', (-15, 24.2, z), (15, 24.2, z), 2.2, 2.2, 10, .32)
        P = boomerang(25, 4.6, .12); K.prism('cream', 'z', [(a, 24.3 + b) for a, b in P], z + 1.2, z + 1.7); words(K, 'red', 'LE GRAND LANCEUR', 2, 0, 23.3, z + 1.7, .5, .04, 20.5); bulbs(K, [(a, 24.3 + b, z + 1.85) for a, b in P + P[:1]], 1.1, .2); star(K, 'chrome', 1.9, 0, 28, z, 8)
        for s, n in ((-1, 2.2), (1, 1.1)): # two dials of the pressure, their needles at the end of the red
            K.at(s * 15, 17, z + 1.1, 0, lambda: (K.rod('chrome', (0, 0, 0), (0, 0, .5), 2, n=20, caps=3), K.rod('cream', (0, 0, .5), (0, 0, .6), 1.75, n=20, caps=3), [K.box('red' if i > 6 else 'dark', cos(a) * 1.4 - .09, cos(a) * 1.4 + .09, sin(a) * 1.4 - .09, sin(a) * 1.4 + .09, .6, .66) for i, a in enumerate(pi * (1.2 - 1.4 * i / 9) for i in range(10))], K.prism('red', 'z', [(sin(n) * .1, -cos(n) * .1), (cos(n) * -1.3, sin(n) * 1.3 * (1 if s < 0 else .9)), (-sin(n) * .1, cos(n) * .1)], .66, .72), K.rod('dark', (0, 0, .6), (0, 0, .8), .2, n=8, caps=3)))
            [K.rod(c, (s * 15, 12.6 - i * 1.7, z + 1), (s * 15, 12.6 - i * 1.7, z + 1.4), .65, n=12, caps=3) for i, c in enumerate(('lampRed', 'lampRed', 'glow'))]
    facing(K, front)
    for s in PM:
        o = s * 15
        for x, h in ((-6, 15.4), (5, 18.2)): K.box('concrete', x - 1.3, x + 1.3, -3, 1, *sorted((s * 13.7, s * 16.3)), bev=.15); truss(K, 'steel', (x, 1, o), (x, h, o), 1.7, 1.4, 5, .28)
        K.box('concrete', 11.4, 15, -3, 1, *sorted((s * 13.6, s * 16.4)), bev=.15); truss(K, 'steel', (13.2, 1, o), (13.2, 21.5, o), 1.8, 1.4, 7, .32)
        truss(K, 'ochre', (-17, 12.4, o), (13.2, 19.8, o), 1.5, 1.5, 11, .3); truss(K, 'steel', (-17, 5, o), (13.2, 9.4, o), 1.2, 1.2, 11, .22); K.beam('steel', (13.2, 21.5, o), (15.4, 16.2, s * 14.6), .6)
        K.rod('red', (-12.6, 2.9, o), (2.4, 2.9, o), 1.35, n=12); [K('red', ball(1.35, (1, 1, 1), (x, 2.9, o), sub=2)) for x in (-12.6, 2.4)]; [K.rod('cream', (x, 2.9, o), (x + .6, 2.9, o), 1.42, n=12, caps=3) for x in (-11, -5.4, .2)]; [K.box('concrete', x - .4, x + .4, 0, 1.9, o - .9, o + .9) for x in (-10, 0)] # the air it drinks
        K('chrome', hose([(-3, 4.2, o), (-3, 5.6, o), (-1, 6.4, o), (8, 7.6, o), (10, 9, o), (10, 12, o)], .24, 7)); bulbs(K, [(-15.8, 13.6, s * 15.9), (12.4, 20.5, s * 15.9)], 1.3, .18)
    f = (.9, .436); R = lambda a, r, d: (15.6 + d * f[0] - f[1] * sin(a) * r, 15.7 + d * f[1] + f[0] * sin(a) * r, cos(a) * r); ringOf(K, R, 13.3, 14.7, 1.1, 'ochre', 32)
def ringOf(K, R, r0, r1, t, zone, n): # a ring of blocks the cars fly through, two and two of a colour, a tube round it and bulbs on both its faces; R(angle, radius, how far along the flight)
    for i in range(n):
        a, b = i / n * TAU, (i + 1) / n * TAU; k = i % 4 < 2; K(zone if k else 'cream', solid([[R(g, r0, -t), R(g, r1, -t), R(g, r1, t), R(g, r0, t)] for g in (a, b)], 3 if k else 0))
        k or K(zone, solid([[R(g, r1, -t * .35), R(g, r1 + .35, -t * .35), R(g, r1 + .35, t * .35), R(g, r1, t * .35)] for g in (a, b)]))
    for d in PM:
        m = (r0 + r1) / 2; bulbs(K, [R(i / n * TAU, m, d * (t + .05)) for i in range(n + 1)], 1.35, .24)
@part(.35, 1)
def hoop(K): # a ring of the flight, 13 m in radius on its middle, standing across x; its bearings at z -15 and 15
    R = lambda a, r, d: (d, sin(a) * r, cos(a) * r); ringOf(K, R, 12.2, 13.7, .9, 'accent', 32)
    for s in PM: K.rod('chrome', (0, 0, s * 13.7), (0, 0, s * 15.2), .9, n=10, caps=3); K.turn('steel', [(0, -1.7), (1.5, -1.7), (1.5, 1.3), (0, 1.3)], 8, 0, 0, s * 15.7)
    for i in range(5): a = pi * (.3 + .1 * i); p, q = R(a, 13.9, 0), R(a, 15 if i % 2 else 16, 0); K.rod('chrome', p, q, .3, .03, 5); i % 2 or dots(K, 'bulb', [q], .3)
@part(.35)
def orangeTower(K): # 32 x 32 x 46: the water tower painted as an orange, its leaf a shelter
    K.turn('terrazzo', [(16, -3), (16, .3), (0, .3)], 28); bm = ball(14, (1, .97, 1), (0, 26.6, 0), .012, 3, 2, 4 if not london.LOW else 3); K('orangePeel', bm); K.turn('leaf', [(1.6, 40.1), (.8, 40.4), (.55, 43)], 8); K('leaf', hose([(0, 42, 0), (.5, 44.2, 0), (1.6, 45.8, .4)], [.6, .5, .55], 6, 3))
    for t, l in ((.5, 13), (-2.3, 9)): # the leaf, folded along its rib, over the lookout
        f = lambda u, v, t=t, l=l: (lambda d, w: (cos(t) * d - sin(t) * w, 43 + 2.1 * sin(u * 2.6) - u * 2 + abs(v - .5) * 1.6, sin(t) * d + cos(t) * w))(u * l, (v - .5) * l * .62 * sin(pi * min(1, u * .93 + .07)) ** .8); K('leaf', patch(f, 9, 4, .22))
    for i in range(8): a = (i + .5) / 8 * TAU; c, s = cos(a), sin(a); K.rod('white', (c * 12.6, 0, s * 12.6), (c * 11.2, 18.4, s * 11.2), .62, .5, 8); K.turn('concrete', [(1.3, -2), (1.3, .9), (.8, 1.2)], 8, c * 12.6, 0, s * 12.6); b = a + TAU / 8; K.beam('white', (c * 12, 8, s * 12), (cos(b) * 12, 8, sin(b) * 12), .3); K.beam('chrome', (c * 12.5, 1, s * 12.5), (cos(b) * 11.5, 15, sin(b) * 11.5), .1); K.beam('chrome', (cos(b) * 12.5, 1, sin(b) * 12.5), (c * 11.5, 15, s * 11.5), .1)
    K.turn('white', [(13, 18.2), (14.6, 18.5), (14.6, 18.8), (12, 19)], 32); [fence(K, (cos(i / 16 * TAU) * 14.4, sin(i / 16 * TAU) * 14.4), (cos((i + 1) / 16 * TAU) * 14.4, sin((i + 1) / 16 * TAU) * 14.4), 18.8, 1.1, 3) for i in range(16)]; K.turn('shell', [(2, 0), (2, 13.6)], 14)
    for i in range(44): a = i * .36; K.at(0, 0, 0, a, lambda: K.box('steelGrey', -.35, .35, .5 + i * .41, .6 + i * .41, 2, 3.3))
    K('steelGrey', hose([(sin(i * .36) * 3.3, 1.6 + i * .41, cos(i * .36) * 3.3) for i in range(0, 44, 2)], .05, 4)); K.turn('fGlassR', [(5.4, .3), (5.4, 4.3)], 20); K.turn('leaf', [(5.3, 4.3), (7.4, 4.5), (7.4, 4.8), (2, 6)], 24); words(K, 'red', 'JUS FRAIS', 1.5, 0, 4.9, 6.9, .4, .03)

# ---------- Z05, the Skyway ----------
@part(.35)
def restaurant(K): # 44 x 44 x 62: the saucer on three legs, its windows from y 31 to 34.5, level with the road
    K.turn('terrazzo', [(21, -3), (21, .3), (0, .3)], 32); K.turn('glaze', [(3.2, .3), (3.2, 27)], 12); [K.box('chrome', cos(a) * 3.2 - .15, cos(a) * 3.2 + .15, .3, 27, sin(a) * 3.2 - .15, sin(a) * 3.2 + .15, drop='bt') for a in [i / 6 * TAU for i in range(6)]]; K.turn('shellShade', [(1.6, .3), (1.6, 27)], 8); K.turn('ochre', [(3.3, 8), (3.3, 8.5)], 12); K.turn('ochre', [(3.3, 17), (3.3, 17.5)], 12)
    for i in range(3):
        a = i / 3 * TAU + pi / 2; c, s = cos(a), sin(a); K('shell', solid([[(c * r - s * w, y, s * r + c * w), (c * (r - d) - s * w, y, s * (r - d) + c * w), (c * (r - d) + s * w, y, s * (r - d) - c * w), (c * r + s * w, y, s * r - c * w)] for r, d, w, y in ((19, 5, 2.4, -3), (18, 4, 2, 1), (12.5, 3, 1.5, 10), (9.6, 2.6, 1.4, 18), (10.4, 4, 2, 24), (15, 8, 3.4, 28.6))]))
        K.at(0, 0, 0, -a + pi / 2 + pi / 3, lambda: K('shell', patch(lambda u, v: (mix(-7, 7, u), .3 + 6 * sin(pi * u) * (1 - .25 * v), mix(3, 15, v)), 10, 4, .35))) # the vaults of the entrance
    K.turn('red', [(3, 26.6), (11, 27.6), (18.4, 29.4)], 36); [K('ochre', solid([[(cos(a) * r - sin(a) * .25, y - .06, sin(a) * r + cos(a) * .25), (cos(a) * r + sin(a) * .25, y - .06, sin(a) * r - cos(a) * .25), (cos(a) * r + sin(a) * .25, y + .1, sin(a) * r - cos(a) * .25), (cos(a) * r - sin(a) * .25, y + .1, sin(a) * r + cos(a) * .25)] for r, y in ((4, 26.6), (11, 27.5), (18, 29.2))])) for a in [i / 18 * TAU for i in range(18)]]
    K.turn('white', [(18.4, 29.4), (21.6, 30.2), (22, 30.7), (21.6, 31)], 48); K.turn('warm', [(19.8, 31), (20.6, 34.4)], 36); K.turn('white', [(20.6, 34.4), (22, 34.8), (22, 35.6), (19, 36.4)], 48); [K.beam('chrome', (cos(a) * 19.85, 31, sin(a) * 19.85), (cos(a) * 20.65, 34.4, sin(a) * 20.65), .2) for a in [i / 24 * TAU for i in range(24)]]
    K.turn('roofTeal', [(19, 36.4), (16, 38.3), (10, 40), (4, 40.8)], 36); [K('white', hose([(cos(a) * r, y + .06, sin(a) * r) for r, y in ((19, 36.4), (16, 38.3), (10, 40), (4, 40.8))], .16, 4)) for a in [i / 18 * TAU for i in range(18)]]
    K.turn('red', [(3.4, 40.6), (2, 46), (1.5, 52)], 12); K.turn('ochre', [(1.6, 44.4), (6.4, 45), (6.4, 45.6), (1.6, 46.4)], 28); K.turn('ochre', [(1.4, 49), (4.4, 49.5), (4.4, 50), (1.4, 50.6)], 24); K.turn('chrome', [(1.5, 52), (.6, 54), (.06, 62)], 10); bulbs(K, [(cos(i / 40 * TAU) * 22.05, 30.72, sin(i / 40 * TAU) * 22.05) for i in range(41)], 1.73, .2); bulbs(K, [(cos(i / 16 * TAU) * 6.5, 45.3, sin(i / 16 * TAU) * 6.5) for i in range(17)], 1.6, .18)
    for i in range(3): a = i / 3 * TAU + pi / 2 + pi / 3; globe(K, cos(a) * 9, 3.6, sin(a) * 9, .5, 1.4)
@part(.4, 1)
def rollFrame(K): # one square frame of the Corkscrew, 48 m across inside; its middle at the origin (16 m above the road axis of the roll), x along the travel. Its legs go on below: rollLeg
    r = 25.2
    for s in PM: truss(K, 'steel', (0, -r, s * r), (0, r + 1, s * r), 2.3, 2.3, 9, .36); truss(K, 'steel', (0, s * r, -r), (0, s * r, r), 2.3, 2.3, 9, .36)
    for s in PM:
        for q in PM:
            K.box('steel', -1.3, 1.3, s * r - 1.3, s * r + 1.3, q * r - 1.3, q * r + 1.3, bev=.1); truss(K, 'steel', (0, s * (r - 6.5), q * (r - .8)), (0, s * (r - .8), q * (r - 6.5)), 1, 1, 3, .24); london.LOW or dots(K, 'chrome', [(x * 1.3, s * r + y, q * r + z) for x in PM for y in (-.8, .8) for z in (-.8, .8)], .17)
    bulbs(K, [(0, r - 1.3, -22), (0, r - 1.3, 22)], 2.2, .28)
@part(.4, 1)
def rollLeg(K): truss(K, 'steel', (0, 0, 0), (0, 6, 0), 2.3, 2.3, 2, .36) # 6 m of leg, to be stacked from the foot to y -26.5 of its frame
@part(0, 1)
def trussFoot(K): K('concrete', solid([[(-w, y, -w), (w, y, -w), (w, y, w), (-w, y, w)] for w, y in ((2.8, -4), (2.6, 1.4), (1.9, 2.6))])); K.box('steel', -1.5, 1.5, 2.6, 2.9, -1.5, 1.5); dots(K, 'chrome', [(x * 1.2, 3, z * 1.2) for x in PM for z in PM], .2) # the concrete foot of a leg, its top at y 2.6
@part(.4)
def dome(K): # 64 x 64 x 40: geodesic, half glass and half white panels, a garden inside
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4 if not london.LOW else 3, radius=32); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1.5], context='VERTS')
    for v in bm.verts: v.co = Vector((v.co.x, v.co.z * 1.1 + 2.4, v.co.y))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); g = [f for f in bm.faces]; r = bmesh.ops.inset_individual(bm, faces=g, thickness=.24, depth=-.25); inner = set(g); pan = bmesh.new(); gl = bmesh.new(); tl = bmesh.new()
    for f in inner:
        c = f.calc_center_median(); k = noise.noise(c * .055 + Vector((3, 1, 2))) + .25 * hsh(round(c.x, 1), round(c.z, 1)) - .1; out = pan if k > .09 and c.y > 6 else gl if c.y < 15 or k > -.35 else tl; P = [v.co.copy() for v in f.verts]; P = P if (P[1] - P[0]).cross(P[2] - P[0]).dot(c - Vector((0, 2, 0))) > 0 else P[::-1]; out.faces.new([out.verts.new(p) for p in P])
    bmesh.ops.delete(bm, geom=list(inner), context='FACES_ONLY'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); K('white', bm); K('shell', pan); K('facet', gl); K('roofTeal', tl)
    K.turn('concrete', [(32, -3), (32, 1), (31, 1.4), (29, 1.4), (29, 0)], 40); K.turn('lawn', [(29, .6), (0, .6)], 24)
    K('shell', patch(lambda u, v: (mix(-7, 7, u), .4 + 7.4 * sin(pi * u) ** .7, mix(25, 32, v)), 12, 1, .4)); K.sheet('warm', [(5.6, .4, 30)] + [(x, y, 30) for x, y in arc(5.6, 0, 2.2, 8, ry=4.4)[::-1]] + [(-5.6, .4, 30)]); words(K, 'blue', "JARDIN D'HIVER", 1.5, 0, 8.2, 31, .5, .03)
    for i, (x, z, h, r) in enumerate(((-12, 12, 9, 4), (9, 15, 7, 3.4), (16, -4, 11, 4.6), (-4, -10, 14, 5), (-19, -4, 8, 4), (2, 4, 6, 3))): K.rod('brown', (x, .5, z), (x, h, z), .35, n=6); K('leaf', ball(r, (1, .7, 1), (x, h + 1, z), .3, .5, i, 2))
@part(.3)
def beacon(K): # 18 x 18 x 50: three chrome rings on a cream stalk
    K.turn('concrete', [(9, -3), (9, .6), (8.4, .9), (0, .9)], 24); K.turn('flowers', [(8.2, .9), (6, 1.5), (3.6, 1.5)], 20); K.turn('shell', [(4, .9), (2.2, 4), (1.3, 10), (1, 24), (.8, 44)], 16)
    for y, r in ((25, 8.2), (33, 6.8), (40.5, 5.4)):
        K.turn('chrome', [(r - 1, y), (r - .5, y - .5), (r, y), (r - .5, y + .5), (r - 1, y)], 32); [K.beam('chrome', (0, y - 1.8, 0), (cos(a) * (r - .8), y, sin(a) * (r - .8)), .26) for a in [(i / 6) * TAU for i in range(6)]]; K.turn('ochre', [(1.5, y - 2.2), (1.5, y - 1.3)], 14); bulbs(K, [(cos(i / 24 * TAU) * (r + .1), y, sin(i / 24 * TAU) * (r + .1)) for i in range(25)], TAU * r / 20, .24)
    K.turn('ochre', [(.8, 44), (1.7, 44.6), (.6, 45.4)], 12); K('red', ball(1.7, (1, 1, 1), (0, 46.6, 0), sub=2)); K.rod('chrome', (0, 48, 0), (0, 51, 0), .12, .03)
@part(.3)
def lip(K): # 6 x 40 x 22, the arch of the take-off: 16 m clear
    def front():
        for s in PM:
            K('cream', solid([[(s * x - w, y, -d), (s * x + w, y, -d), (s * x + w, y, d), (s * x - w, y, d)] for x, w, d, y in ((17.6, 2.4, 2.8, -12), (17.4, 1.9, 2.4, 2), (17, 1.7, 2, 11), (16.2, 2.6, 2, 16.2))])); K.box('blue', *sorted((s * 15.5, s * 19.5)), 3, 4, -2.5, 2.5)
            K.rod('red', (s * 17.2, 18.6, -2.7), (s * 17.2, 18.6, 2.7), 2.7, n=20, caps=3); [K.rod('chrome', (s * 17.2, 18.6, q * 2.7), (s * 17.2, 18.6, q * 2.95), 1.9, n=16, caps=3) for q in PM]; [K.rod('ochre', (s * 17.2, 18.6, q * 2.95), (s * 17.2, 18.6, q * 3.15), .8, n=10, caps=3) for q in PM]; flag(K, 'ochre' if s > 0 else 'teal', s * 17.2, 27, 0, 3.4, 2); K.rod('chrome', (s * 17.2, 21.2, 0), (s * 17.2, 27.2, 0), .12)
        P = [(x, 16 + 1.4 * (1 - (x / 15) ** 2)) for x in [i * 2.5 - 15 for i in range(13)]]; K.prism('cream', 'z', P + [(x, y + 3.1 + .9 * (1 - (x / 15) ** 2)) for x, y in P[::-1]], -1.5, 1.5, bev=.12); words(K, 'red', 'LE GRAND SAUT', 2.2, 0, 17.75, 1.5, .6, .04, 25); [bulbs(K, [(x, y + .35, s * 1.65) for x, y in P], 1.15, .22) for s in PM]; star(K, 'chrome', 2.1, 0, 23.6, 0, 8)
    facing(K, front)
@part(.3)
def landing(K): # 6 x 42 x 19, the arch to aim at: 14.5 m clear, a target over it
    def front():
        for s in PM: K('blue', solid([[(s * x - w, y, -d), (s * x + w, y, -d), (s * x + w, y, d), (s * x - w, y, d)] for x, w, d, y in ((18, 3, 3, -3), (18, 2.2, 2.4, 3), (18.4, 1.5, 1.9, 10), (17.4, 2.5, 1.7, 15), (14, 3, 1.5, 18.4))])); [K.box('cream', *sorted((s * 15.4, s * 20.9)), y, y + .8, -2.6, 2.6, bev=.1) for y in (1.4, 4.4, 7.4)]
        K.prism('cream', 'z', [(-16, 14.6), (16, 14.6), (13.5, 18.8), (-13.5, 18.8)], -1.4, 1.4, bev=.15); [K.prism('blue', 'z', [(x, 14.7), (x + 1.8, 14.7), (x + 2.9 * (1 if x > 0 else .6), 18.7), (x + 1.1 * (1 if x > 0 else .6), 18.7)], 1.4, 1.5) for x in (-13, -9.4, 6.4, 10)]
        for r, z, c in ((4.4, 1.9, 'red'), (3.3, 2.05, 'cream'), (2.2, 2.2, 'red'), (1, 2.35, 'ochre')): K.rod(c, (0, 17.4, -1.6), (0, 17.4, z), r, n=24, caps=3)
        bulbs(K, [(cos(i / 24 * TAU) * 4.5, 17.4 + sin(i / 24 * TAU) * 4.5, 1.75) for i in range(25)], 1.18, .22); bulbs(K, [(-15.4, 14.9, 1.55), (-5, 14.9, 1.55)], 1.2, .2); bulbs(K, [(5, 14.9, 1.55), (15.4, 14.9, 1.55)], 1.2, .2)
    facing(K, front)
@part(.3)
def basinEdge(K): # 12 m of the side of the basin, its back towards -z, the water towards +z: coping at y 0.9, three nozzles (POINTS.basin), steps down to the water
    K.box('shell', -6, 6, -3, .9, -1.1, 0); K.box('blue', -6, 6, .2, .65, 0, .06, drop='k'); K.box('white', -6, 6, .9, 1.1, -1.25, .12, bev=.05); K.box('poolTiles', -6, 6, -3, -.7, 0, .6, drop='kb')
    for x in (-4, 0, 4): K.turn('chrome', [(.45, 1.1), (.3, 1.5), (.22, 2)], 10, x, 0, -.6); K.rod('ochre', (x, 1.1, -.6), (x, 1.3, -.6), .62, n=12, caps=3)
@part(0, 1)
def jet(K): # a plume of water 10 m high, to be stretched: three leaves that taper, seen from both sides
    for i in range(3): a = i / 3 * pi; c, s = cos(a), sin(a); [K.sheet('spray', [(c * -w0, y0, s * -w0), (c * w0, y0, s * w0), (c * w1, y1, s * w1), (c * -w1, y1, s * -w1)], 1) for (w0, y0), (w1, y1) in zip([(.16, 0), (.4, 5), (.75, 8.4)], [(.4, 5), (.75, 8.4), (.25, 10)])]

# ---------- Z06, the victory ----------
@part(.3)
def victoryTower(K): # 22 x 22 x 46: five chrome columns held by rings, a ball on top
    K.turn('concrete', [(11, -3), (11, 1.2), (10.4, 1.6), (6, 1.6), (5.6, 4.4), (0, 4.4)], 24); K.turn('flowers', [(10.2, 1.6), (8.4, 2.3), (6, 2.2)], 24)
    for i in range(5): a = i / 5 * TAU; K.rod('chrome', (cos(a) * 3.1, 4.4, sin(a) * 3.1), (cos(a) * 3.1, 37, sin(a) * 3.1), 1.15, n=12)
    K.rod('steelDark', (0, 4.4, 0), (0, 37, 0), 1.6, n=8)
    for y, r, h, z in ((4.4, 5.2, 1, 'chrome'), (19, 6.4, 3, 'ochre'), (35, 8, 3.4, 'chrome')): K.turn(z, [(r - 1, y), (r, y + h * .2), (r, y + h * .8), (r - 1, y + h), (0, y + h)], 28); K.turn(z, [(0, y), (r - 1, y)], 28); K.turn('red' if z == 'chrome' else 'cream', [(r + .05, y + h * .4), (r + .05, y + h * .6)], 28)
    bulbs(K, [(cos(i / 30 * TAU) * 8.1, 35.9, sin(i / 30 * TAU) * 8.1) for i in range(31)], 1.65, .22); K.turn('chrome', [(1.6, 38.4), (.9, 40)], 12); K('chrome', ball(3, (1, 1, 1), (0, 42.6, 0), sub=3)); K.rod('chrome', (0, 45.4, 0), (0, 48, 0), .12, .03)
@part(.25)
def workshops(K): # 76 x 14 x 9: six custom workshops, the spray booth lit from the inside
    w = 76 / 6; K.box('fBlock', -38, 38, 0, 5.6, -7, -6.6, drop='bt'); K.box('terrazzo', -38, 38, -3, .12, -7, 7); [K.box('shell', *sorted((s * 37.6, s * 38)), 0, 5.6, -7, 3) for s in PM]
    for i in range(6):
        x = -38 + (i + .5) * w; q = ('red', 'teal', 'mint', 'ochre', 'rose', 'blue')[i]; booth = i == 2; K.box('pane' if booth else 'warm', x - w / 2 + .2, x + w / 2 - .2, .15, 4.8, -6.6, -6.5, drop='kb'); i and K.box('shell', x - w / 2 - .2, x - w / 2 + .2, 0, 5.6, -6.6, 3)
        K('white', patch(lambda u, v: (x + (u - .5) * w, 5.8 + 2.7 * abs(u * 2 - 1) ** 1.6, mix(-7, 6, v)), 10, 1, .3)); K.sheet(q, [(x - w / 2 + .3, 5.5, 2.9), (x + w / 2 - .3, 5.5, 2.9)] + [(x + (u - .5) * w * .96, 5.6 + 2.6 * abs(u * 2 - 1) ** 1.6, 2.9) for u in (1, .85, .7, .5, .3, .15, 0)]); K.beam('chrome', (x - w / 2, .1, 5.6), (x - w / 2, 8.2, 5.6), .2)
        if booth: [K.rod('lampOn', (x + a, .6, -6.3), (x + a, 4.6, -6.3), .12, n=5) for a in (-5, -3, -1, 1, 3, 5)]; [K.box('chrome', x + a - .06, x + a + .06, .1, 4.8, 2.8, 2.95) for a in (-6, -2, 2, 6)]; K.box('lampOn', x - 5, x + 5, 4.9, 5, -5, 1.4)
        else:
            K.box('red' if i % 2 else 'steelGrey', x - w / 2 + .6, x - w / 2 + 1.6, .12, 1.5, -6.3, -3.4); K.box('wood', x + 1.5, x + 5, .9, 1, -6.3, -5.2); [K.box('steelGrey', a, a + .1, .1, .9, -6.2, -5.3) for a in (x + 1.6, x + 4.8)]; [K.turn('rubber', [(.42, k * .3 + .1), (.42, k * .3 + .36)], 9, x + 5, 0, -2) for k in range(4)]
            [K.prism(c, 'z', [(x - 3.6 + k * 2.4, 2.9), (x - 1.8 + k * 2.4, 2.7), (x - 1.8 + k * 2.4, 3.9), (x - 3.6 + k * 2.4, 4.1)], -6.45, -6.3) for k, c in enumerate(('rose', 'ochre', 'teal'))] # candy panels drying on the wall
    words(K, 'red', 'CHROME & FILS', 1.7, -12.5, 8.6, 5.2, .35, .03); words(K, 'blue', 'PEINTURE CANDY', 1.7, 13.5, 8.6, 5.2, .35, .03); K.beam('chrome', (-24, 8.5, 5.4), (25, 8.5, 5.4), .18); K.rod('red', (37, .1, 6), (37, 1.6, 6), .3, n=8, caps=3)
@part(.2)
def bandstand(K): # 28 x 28 x 11: the stage (y 1.2, 6.5 m in radius) under a scalloped umbrella, in a round flower bed; the band is apart
    K.turn('lawn', [(14, .25), (7.4, .5)], 28); K.turn('shell', [(14, -3), (14, .4), (13.5, .4), (13.5, .2)], 28); K.turn('flowers', [(13.4, .3), (12.3, .9), (11, .5)], 28); K.turn('flowersRed', [(10.4, .4), (9.4, 1), (8.3, .5)], 24); K.turn('concrete', [(7.2, -2), (7.2, 1), (7, 1.2)], 20); K.turn('wood', [(7, 1.2), (0, 1.2)], 20); K.box('concrete', -2, 2, -1, .8, 6.8, 14); stairs(K, 'concrete', 3.6, .8, 0, .4, 7, 3, .4)
    n = 16; f = lambda a, r: (cos(a) * r, 9.6 - .038 * r * r + .5 * abs(cos(a * n / 4)) ** 2 * (r / 9) ** 2, sin(a) * r)
    for i in range(n):
        for a, b in ((i, i + .5), (i + .5, i + 1)): a, b = a / n * TAU, b / n * TAU; z = 'red' if i % 2 else 'white'; [K(z, solid([[tuple(Vector(p) - Vector((0, t, 0))) for p in (f(a, r0), f(b, r0), f(b, r1), f(a, r1))] for t in (.2, 0)])) for r0, r1 in ((.5, 5), (5, 8.6))]
    for i in range(8): a = (i + .5) / 8 * TAU; c, s = cos(a), sin(a); K.rod('chrome', (c * 6.5, 1.2, s * 6.5), (c * 6.5, 7.8, s * 6.5), .12, n=6); K.beam('chrome', (c * 6.5, 6.2, s * 6.5), (c * 8, 7.4, s * 8), .12); b = a + TAU / 8; (i + 1) % 8 != 2 and fence(K, (c * 6.6, s * 6.6), (cos(b) * 6.6, sin(b) * 6.6), 1.2, .95, 1.7, 'white')
    bulbs(K, [f(i / 32 * TAU, 8.7) for i in range(33)], 1.35, .17); K.rod('chrome', (0, 9.4, 0), (0, 11.6, 0), .12); K('red', ball(.5, (1, 1, 1), (0, 11, 0), sub=2)); K.rod('lampOn', (-2, 8.4, 0), (2, 8.4, 0), .1, n=5); [K.box('dark', s * 5.2 - .4, s * 5.2 + .4, 3.2, 4.6, 3.3, 3.8) for s in PM]
@part(.2)
def podium(K): # 30 x 20 x 9: the three steps, a fan of fins behind them, the cup
    K.box('terrazzo', -15, 15, -3, .3, -10, 10, bev=.1)
    for x, h, z, n in ((0, 1.9, 'ochre', '1'), (-4.2, 1.4, 'cream', '2'), (4.2, 1, 'red', '3')): K.box(z, x - 2.05, x + 2.05, .3, .3 + h, -2, 2, bev=.08); words(K, 'blue' if z != 'blue' else 'cream', n, h * .78, x, .3 + h * .1, 2, .14)
    for i in range(9): a = pi * (.14 + .72 * i / 8); L = 7.6 - abs(i - 4) * .45; K.prism('cream' if i % 2 else 'teal', 'z', [(cos(a - .09) * 3, .3 + sin(a - .09) * 2.4), (cos(a + .09) * 3, .3 + sin(a + .09) * 2.4), (cos(a + .12) * L * 1.5, .3 + sin(a + .12) * L * 1.1), (cos(a - .12) * L * 1.5, .3 + sin(a - .12) * L * 1.1)], -6.2 - (i % 2) * .3, -5.9 - (i % 2) * .3)
    K.turn('concrete', [(1.9, .3), (1.9, 1.6), (1.6, 1.9), (0, 1.9)], 12, 11, 0, 1); K.turn('goldPaint', [(1.2, 1.9), (1.2, 2.3), (.4, 2.8), (.3, 3.8), (1, 4.6), (1.55, 5.8), (1.7, 7.2), (1.5, 7.2), (1.2, 5.9), (0, 5.2)], 16, 11, 0, 1); [K('goldPaint', hose([(11 + s * 1.6, 6.9, 1), (11 + s * 2.5, 6.6, 1), (11 + s * 2.3, 5.5, 1), (11 + s * 1.2, 5, 1)], .14, 6)) for s in PM]; words(K, 'red', '75', .8, 11, 5.8, 2.6, .12)
    bulbs(K, [(-14.8, .45, 9.9), (14.8, .45, 9.9)], 1.1, .15); [fence(K, (s * 14.5, -9.5), (s * 14.5, 9.5), .3) for s in PM]
@part(.3)
def crown(K): # 94 x 16 x 22: eleven cream fins fanned out behind a hedge
    K.box('shell', -47, 47, -3, .9, 5, 7.8, bev=.08); K.box('hedge', -46.6, 46.6, .9, 2.3, 5.3, 7.5, bev=.25); K.box('lawn', -47, 47, -3, .3, -8, 5)
    for i in range(11):
        t = (i - 5) / 5; x = t * 33; lean = t * .62; h = 21.5 - 5.5 * t * t; d = (sin(lean), cos(lean)); w0, w1 = 2.1, 5.2; p = lambda l, q, x=x, d=d: (x + d[0] * l + d[1] * q, d[1] * l - d[0] * q)
        K('cream', solid([[(*p(l, -w), z - e), (*p(l, w), z - e), (*p(l, w), z + e), (*p(l, -w), z + e)] for l, w, e, z in ((-1, w0 / 2, 1.1, -1), (h * .5, 1.9, .8, -2), (h * .94, w1 / 2, .45, -3.4), (h, w1 / 2 - 1.1, .3, -3.6))])); K(('blue', 'ochre', 'red')[i % 3], solid([[(*p(l, -w), z), (*p(l, w), z), (*p(l, w), z + .14), (*p(l, -w), z + .14)] for l, w, z in ((1.5, .35, -.1), (h * .5, .75, -1.25), (h * .88, 1.3, -2.8))])); bulbs(K, [(*p(1.5, 1.15), .15), (*p(h * .5, 1.98), -1.15), (*p(h * .93, w1 / 2 + .05), -2.9)], 1.5, .2); i < 10 and K.box('concrete', x + 2, x + 4.6, 0, .9, -3, -1, bev=.1)
    star(K, 'chrome', 4.2, 0, 15.4, .4, 16, .13, .7, short=.66)

# ---------- what carries the road: modules laid along it by PLACES_SPEEDLAND.sweep (x from 0 to 1 along the road, z outwards from the limit, y up from the road) ----------
LIP = [(0, -.35), (0, .12), (.05, .2), (.02, .55), (.1, .66), (.07, .84), (.14, .92), (.5, .92), (.56, .84), (.56, -.35)] # the moulded lip, its two ribs
@part(0, 1)
def lipPlain(K): K.prism('paint', 'x', LIP, 0, 1, caps=0)
@part(0, 1)
def lipTube(K): K.prism('paint', 'x', LIP, 0, 1, caps=0); K.beam('blue', (0, 2, .32), (1, 2, .32), .15); K.beam('blue', (0, 1.5, .32), (1, 1.5, .32), .08)
@part(0, 1)
def lipPost(K): K.beam('blue', (0, .9, .32), (0, 2, .32), .11) # a post of the tube, one every 2 m
@part(0, 1)
def lipCurl(K): K.prism('paint', 'x', [(.1, -.35), (.12, .2), (.04, .6), (-.12, .95), (-.34, 1.2), (-.3, 1.3), (0, 1.26), (.3, 1.02), (.5, .6), (.56, -.35)], 0, 1, caps=0) # the lip of the stunts: it turns in over the road
@part(0, 1)
def lipBulb(K): K.rod('chrome', (0, 1.16, .1), (0, 1.3, .05), .16, n=6); K('bulb', ball(.17, (1, 1, 1), (0, 1.38, 0), sub=1)) # one bulb on that lip
@part(0, 1)
def lipHedge(K): K.prism('cream', 'x', [(0, -.35), (.04, .62), (-.04, .66), (-.04, .8), (.16, .8), (.16, .7), (1.24, .7), (1.24, .8), (1.44, .8), (1.44, -.35)], 0, 1, caps=0); K.prism('hedge', 'x', [(.14, .68), (.1, 1.05), (.3, 1.32), (1.05, 1.3), (1.28, 1), (1.26, .68)], 0, 1, caps=0)
@part(0, 1)
def ribPanel(K): K.box('shell', 0, 1, 0, 1, 0, .16, drop='lrbk'); K.box('blue', 0, 1, .94, 1, .16, .3, drop='lrk') # under the raised edge of a bank, from the ground (y 0) to the lip (y 1)
@part(0, 1)
def ribPost(K): K('steel', solid([[(-.17, y, 0), (.17, y, 0), (.17, y, d), (-.17, y, d)] for y, d in ((0, 1.5), (.5, .8), (1, .45))])) # one every 4 m
@part(0, 1)
def deckBox(K): # the three sections of the decks, 1 m along, z from -1 to 1 across the road, y 0 its surface
    K.prism('steel', 'x', [(-1, -.1), (1, -.1), (.97, -1), (.6, -1.7), (-.6, -1.7), (-.97, -1)], 0, 1, caps=0); [K.box('blue', 0, 1, -.62, -.34, min(s * .985, s * .995), max(s * .985, s * .995), drop='lr') for s in PM]
@part(0, 1)
def deckGirder(K): # two girders under a plate
    K.box('steel', 0, 1, -.5, -.1, -1, 1, drop='lr'); [(K.box('steel', 0, 1, -1.7, -.5, s * .62 - .03, s * .62 + .03, drop='lrt'), K.box('steelDark', 0, 1, -1.85, -1.7, s * .62 - .06, s * .62 + .06, drop='lr')) for s in PM]
@part(0, 1)
def deckRib(K): [K.prism('steel', 'z', [(-.15, -.1), (.15, -.1), (.15, -.5), (-.15, -.5)], *sorted((s * .6, s * .98))) for s in PM]; K.box('steelDark', -.15, .15, -1.5, -.5, -.6, .6) # a cross rib, one every 4 m
@part(0, 1)
def deckOpen(K): # the open steel of the Skyway: two shallow trusses, the plate over them
    K.box('steel', 0, 1, -.4, -.1, -1, 1, drop='lr'); [K.beam('steel', (0, -1.75, s * .8), (1, -1.75, s * .8), .32, .32) for s in PM]
@part(0, 1)
def deckWeb(K): [K.beam('steel', p, q, .2) for s in PM for p, q in (((0, -.4, s * .8), (2, -1.75, s * .8)), ((2, -1.75, s * .8), (4, -.4, s * .8)))] # their bars, 4 m along
@part(0, 1)
def roller(K): q = lambda i, z: (cos(i / 12 * TAU) * .29, sin(i / 12 * TAU) * .29, z); [K.sheet('steelGrey' if i % 4 == 3 else 'chrome', [q(i, 1), q(i + 1, 1), q(i + 1, -1), q(i, -1)][::-1]) for i in range(12)]; [K.rod('red', (0, 0, s * .985), (0, 0, s), .31, n=12, caps=3) for s in PM] # a roller of the beds: axle at its origin, z from -1 to 1 across the road, turning about z
@part(0, 1)
def rollerSill(K): K.prism('cream', 'z', [(-.45, 0), (.45, 0), (.4, .05), (-.4, .05)], -1, 1); K.box('dark', -.45, .45, -.7, 0, -1, 1) # the sill at each end of a bed
@part(.3)
def portal(K): # a light frame over the road, 30 m wide, 9 m clear: a zone begins
    def front():
        for s in PM: K.box('concrete', s * 14.2 - .8, s * 14.2 + .8, -3, .9, -.9, .9, bev=.1); K('steel', solid([[(s * x - w, y, -d), (s * x + w, y, -d), (s * x + w, y, d), (s * x - w, y, d)] for x, w, d, y in ((14.2, .45, .5, .9), (14.5, .35, .4, 7), (13.6, .7, .5, 10.4))])); flag(K, 'ochre' if s > 0 else 'red', s * 13.9, 13.4, 0, 2.2, 1.3); K.rod('chrome', (s * 13.9, 10, 0), (s * 13.9, 13.5, 0), .07)
        truss(K, 'steel', (-14, 10, 0), (14, 10, 0), 1, 1, 14, .2); sign(K, 12, 3, 0, 10.9, .9, '', 'accent', 'cream', 'cream'); star(K, 'chrome', 1, 0, 11, 1.4, 8)
    facing(K, front)
@part(.3)
def hallSign(K): # 33 x 5, hung in the mouth of the Hall of Champions: y 0 its foot, its rods reach the vault 3 m over it, a gold cup at each end
    def front():
        K.prism('cream', 'z', [(-15.6, .2), (15.6, .2), (16.4, 3.5), (-16.4, 3.5)], -.5, .5, bev=.12); K.prism('blue', 'z', [(-16.2, 3.5), (16.2, 3.5), (15.4, 4), (-15.4, 4)], -.35, .35); K.prism('red', 'z', [(-15.2, .2), (15.2, .2), (14.6, -.25), (-14.6, -.25)], -.35, .35)
        words(K, 'red', 'HALL DES CHAMPIONS', 1.75, 0, 1, .5, .45, .03, 24); [bulbs(K, [(-15.4, y, .65), (15.4, y, .65)], .95, .17) for y in (.5, 3.2)]; [K.rod('chrome', (x, 3.9, 0), (x, 7.2, 0), .12, n=6) for x in (-6, 0, 6)]; star(K, 'chrome', 1.5, 0, 5.1, .2, 8)
        for s in PM: K.turn('goldPaint', [(.55, 0), (.5, .15), (.14, .3), (.14, .75), (.6, 1.05), (.8, 1.7), (.86, 1.75), (.7, 1.72), (.5, 1.2), (0, 1.1)], 12, s * 13.9, .9, .95); [K.beam('goldPaint', (s * 13.9 + q * .7, 2.45, .95), (s * 13.9 + q * 1.15, 2.25, .95), .1) or K.beam('goldPaint', (s * 13.9 + q * 1.15, 2.25, .95), (s * 13.9 + q * .55, 1.95, .95), .1) for q in PM]
    facing(K, front)
@part(.3, 1)
def pylonHead(K): # three arms that open under a deck; its top at y 0, its stalk 9 m lower; z across the road
    for a, b in ((-9.4, .55), (0, .8), (9.4, .55)): K('steel', solid([[(-d, y, z - w), (d, y, z - w), (d, y, z + w), (-d, y, z + w)] for d, w, z, y in ((1.4, 1.4 if a == 0 else .95, a * .07, -9.2), (1.1, 1 if a == 0 else .8, a * .34, -5.4), (.95, .85, a * .76, -2.3), (1.3, 1.25 if a else 1.6, a * 1.0, 0))]))
    K.box('steelDark', -1.5, 1.5, -.25, 0, -10.6, 10.6); [dots(K, 'chrome', [(x, -8.4, z * 1.45) for z in PM], .2) for x in (-.8, .8)]
@part(.3, 1)
def pylonStalk(K): K('steel', solid([[(-w, y, -w), (w, y, -w), (w, y, w), (-w, y, w)] for w, y in ((1.75, 0), (1.45, 10))])); [K.box('steelDark', -1.62, 1.62, y, y + .35, -1.62, 1.62) for y in (.0,)] # 10 m of stalk, to be stretched
@part(0, 1)
def pylonFoot(K): K('concrete', solid([[(-w, y, -w), (w, y, -w), (w, y, w), (-w, y, w)] for w, y in ((2.7, -5), (2.6, .8), (2.1, 1.6))])); dots(K, 'chrome', [(x * 1.9, 1.75, z * 1.9) for x in PM for z in PM], .2)
@part(.3, 1)
def towerArm(K): # from the shaft of the Spiral Tower (x 0, y -9) out to the inner edge of the road (x 63, y 0)
    K('steel', solid([[(x, y - h, -w), (x, y - h, w), (x, y, w * 1.15), (x, y, -w * 1.15)] for x, y, h, w in ((0, -5, 9, 1.3), (6, -6.2, 5, 1.05), (20, -6.4, 2.9, .9), (42, -3.6, 2, .8), (57, -.8, 1.6, .9), (63, 0, 1.4, 2.4))])); [K.beam('steel', (x, -6.6 + (x > 30) * 2.2, 0), (x + 9, -14 + x * .25, 0), .5) for x in (4,)]
@part(.3, 1)
def archBay(K): truss(K, 'steel', (0, 0, 0), (0, 6, 0), 2.6, 2.6, 2, .4) # 6 m of lattice
@part(0, 1)
def crossBar(K): K.box('steel', -.5, .5, -.5, .5, -.35, .35) # a bar 1 m long, to be stretched
@part(.25, 1)
def hallRib(K): # a rib of the Hall of Champions, z from -1 to 1 across it (its two feet), y from 0 to 1; 0.9 m wide along the road
    P = [(-1, 0), (-1, .37)] + [(-cos(i / 10 * pi), .37 + .63 * sin(i / 10 * pi)) for i in range(1, 10)] + [(1, .37), (1, 0)]; k = lambda d: [(z * (1 - d / 28), y - d / 19 * (y > .3)) for z, y in P]; K('shell', solid([[(-.45, a[1], a[0]), (.45, a[1], a[0]), (.3, b[1], b[0]), (-.3, b[1], b[0])] for a, b in zip(P, k(1.1))]))
    [K.beam('lampOn', (0, a[1], a[0]), (0, b[1], b[0]), .2, .006) for a, b in zip(k(1.35)[2:-2], k(1.35)[3:-2])]

# ---------- the rows. Each model has one size, given here; shapes-speedland-places.js fits it to its volume (under 4 m the heights are kept: a door stays a door) ----------
def counter(K, w, d, h, goods, zone='accent', y=0): # a booth open to the front: its floor, its back, its counter, what it sells
    K.box('terrazzo', -w / 2 - .4, w / 2 + .4, -2, .15, -d / 2 - .3, d / 2 + .6, drop='b'); K.box(zone, -w / 2, w / 2, .15, h, -d / 2, -d / 2 + .15, drop='b'); [K.box(zone, *sorted((s * w / 2, s * (w / 2 - .15))), .15, h, -d / 2, d / 2, drop='b') for s in PM]; K.box(goods, -w / 2 + .2, w / 2 - .2, 1.15, h - .15, -d / 2 + .9, -d / 2 + .95, drop='kb')
    K.box(zone, -w / 2, w / 2, .15, 1.15, d / 2 - .55, d / 2 - .05, drop='b'); K.box('white', -w / 2 - .15, w / 2 + .15, 1.15, 1.28, d / 2 - .8, d / 2 + .15); K.box('accent2', -w / 2 + .1, w / 2 - .1, .35, .55, d / 2 - .05, d / 2); K.rod('lampOn', (-w * .35, h - .2, 0), (w * .35, h - .2, 0), .07, n=4)
def awning(K, w, y, z, d=1.3, zone='awning'): K.sheet(zone, [(-w / 2, y - .55, z + d), (w / 2, y - .55, z + d), (w / 2, y, z), (-w / 2, y, z)], 1); K.sheet(zone, [(-w / 2, y - .85, z + d), (w / 2, y - .85, z + d), (w / 2, y - .55, z + d), (-w / 2, y - .55, z + d)], 1)
# nine kiosks, 9 x 6 x 6
@part(.25)
def kioskIce(K): counter(K, 5.6, 4.4, 3, 'print:g0'); awning(K, 6, 3.3, 2); K.turn('white', [(3.6, 3), (3.7, 3.25), (1.5, 3.6), (0, 3.7)], 14); K.turn('wood', [(.15, 3.5), (1.15, 5.2), (1.25, 5.35)], 10); K('rose', blob(1.2, (1, .95, 1), (-.35, 5.9, 0))); K('cream', blob(1.1, (1, .95, 1), (.5, 6.2, .1))); K('brown', blob(.95, (1, .9, 1), (.05, 7.1, 0))); K('red', blob(.25, (1, 1, 1), (.05, 8, 0), sub=1)); K.box('print:s0', -2.8, 2.8, 2.3, 2.95, 3.72, 3.8, drop='k')
@part(.25)
def kioskOrange(K): # half an orange on a round counter
    K.turn('terrazzo', [(4, -2), (4, .15), (0, .15)], 18); K.turn('leaf', [(2.9, .15), (2.9, 1.1), (3.1, 1.15), (3.1, 1.28), (2.4, 1.28)], 18); K.turn('print:g1', [(2, 1.3), (2, 2.7)], 14); K.turn('orangePeel', [(3.4, 2.7), (3.9, 3.4), (3.9, 4.3), (3.2, 5.7), (1.8, 6.7), (.3, 7), (0, 6.95)], 18); K.turn('white', [(0, 2.68), (3.4, 2.7)], 18); K.turn('leaf', [(.25, 6.9), (.15, 7.5)], 6); K('leaf', patch(lambda u, v: (u * 1.9, 7.4 + .5 * sin(u * 3) + .3 * abs(v * 2 - 1), (v - .5) * 1.1 * sin(pi * (u * .94 + .03))), 5, 2, .08)); [K.rod('white', (cos(a) * 2.7, 1.2, sin(a) * 2.7), (cos(a) * 2.9, 2.8, sin(a) * 2.9), .08, n=5) for a in [i / 6 * TAU + .5 for i in range(6)]]; K.box('print:s1', -2.2, 2.2, 3, 3.7, 3.75, 3.85)
@part(.25)
def kioskHat(K): counter(K, 6, 4, 2.9, 'print:g2', 'accent2'); K.turn('straw', [(0, 2.9), (4.2, 3.15), (4.9, 3.5), (4.8, 3.65), (4.1, 3.4), (2.3, 3.5), (2.2, 4.6), (1.7, 5.6), (.5, 5.9), (0, 5.8)], 18, sz=.72); K.turn('red', [(2.36, 3.5), (2.3, 4.3)], 18, sz=.72); K.box('print:s2', -2.6, 2.6, 2.35, 2.95, 2.1, 2.2, drop='k')
@part(.25)
def kioskPhoto(K): K.box('terrazzo', -4, 4, -2, .15, -2.8, 3); K.box('dark', -3.6, 3.6, .15, 4.6, -2.3, 1.9, bev=.2); K.box('chrome', -3.65, 3.65, 3.5, 4.65, -2.35, 1.95, bev=.15); K.rod('chrome', (0, 2.3, 1.9), (0, 2.3, 2.7), 1.45, n=20, caps=3); K.rod('blue', (0, 2.3, 2.7), (0, 2.3, 2.9), 1.15, 1, 18, 3); K.rod('pane', (0, 2.3, 2.9), (0, 2.3, 2.96), .8, n=14, caps=3); K.box('chrome', -1, 1, 4.6, 5.5, -.9, .7, bev=.1); K.box('lampOn', -2.9, -1.5, 3.7, 4.4, 1.95, 2.02); K.turn('red', [(.45, 4.6), (.45, 5), (0, 5)], 10, 2.6, 0, 0); K.sheet('warm', [(1.9, .2, 1.93), (3.1, .2, 1.93), (3.1, 2.5, 1.93), (1.9, 2.5, 1.93)]); K.box('print:s3', -3.4, -1.6, .5, 1.1, 1.9, 1.98, drop='k'); K.box('print:g3', -3.3, -1.7, 1.3, 3.2, 1.9, 1.97, drop='k')
@part(.25)
def kioskCard(K): counter(K, 6.6, 4, 2.9, 'print:g4'); zigzag(K, -3.8, 3.8, -2.6, 3, 3, 1.1, 4, 'white', 'accent2', .12); K.box('print:s4', -2.8, 2.8, 2.45, 3.05, 3, 3.1, drop='k'); [(K.rod('chrome', (s * 4.2, .1, 2), (s * 4.2, 2.1, 2), .05, n=4), K.turn('print:g4', [(.42, .7), (.42, 1.95)], 6, s * 4.2, 0, 2)) for s in PM]
@part(.25)
def kioskBalloon(K):
    K.turn('terrazzo', [(3, -2), (3, .15), (0, .15)], 14); K.turn('accent', [(1.9, .15), (1.9, 1.15)], 12); K.turn('white', [(2.1, 1.15), (2.1, 1.3), (0, 1.3)], 12); K.rod('white', (0, 1.3, 0), (0, 3.1, 0), .08); K.turn('accent2', [(0, 3.4), (2.6, 2.8)][::-1], 12); K.turn('white', [(2.6, 2.75), (2.6, 2.55)][::-1], 12); K.turn('accent2', [(2.6, 2.8), (0, 2.9)], 12)
    for i in range(17): a = i * 2.4; r = .35 + .36 * sqrt(i) * .9; y = 5.6 - r * .55 + (i % 3) * .5; x, z = cos(a) * r, sin(a) * r; K(('red', 'ochre', 'teal', 'rose', 'cream', 'blue')[i % 6], ball(.46, (1, 1.15, 1), (x, y, z), sub=2 if not london.LOW else 1)); i % 2 or K.beam('white', (x * .9, y - .5, z * .9), (0, 3.3, 0), .02)
    K.box('print:s5', -1.6, 1.6, 1.9, 2.4, 1.9, 2)
@part(.25)
def kioskFilm(K):
    counter(K, 6, 4, 3, 'print:g6', 'blue'); K.box('white', -3.5, 3.5, 3, 3.25, -2.5, 2.9); K.box('print:s6', -2.8, 2.8, 2.9, 3.55, 2.9, 3, drop='k')
    for x, r in ((-1.5, 1.5), (1.6, 1.1)):
        K.rod('accent', (x, 3.3 + r, -.25), (x, 3.3 + r, .25), r, n=20, caps=3); [K.rod('dark', (x + cos(a) * r * .55, 3.3 + r + sin(a) * r * .55, -.3), (x + cos(a) * r * .55, 3.3 + r + sin(a) * r * .55, .3), r * .24, n=8, caps=3) for a in [i / 5 * TAU for i in range(5)]]
@part(.25)
def kioskCorn(K): # a striped box of corn
    K.box('terrazzo', -3.2, 3.2, -2, .15, -2.6, 2.6)
    for i in range(8):
        for f in range(4): K.at(0, 0, 0, f * pi / 2, lambda: K.sheet('red' if i % 2 else 'white', [(-2 + i * .5, .15, 2), (-1.5 + i * .5, .15, 2), ((-1.5 + i * .5) * 1.2, 4, 2.4), ((-2 + i * .5) * 1.2, 4, 2.4)]))
    K.box('dark', -1.5, 1.5, 1.2, 2.7, 2, 2.14, drop='k'); K.box('print:g7', -1.4, 1.4, 1.3, 2.6, 2.14, 2.18, drop='k'); K.box('white', -1.7, 1.7, 1.05, 1.2, 1.9, 2.7); K('straw', *[ball(.42 + .16 * hsh(i, 3), (1, .9, 1), ((hsh(i, 1) * 2 - 1) * (2 - k * .6), 4.1 + k * .5 + hsh(i, 5) * .25, (hsh(i, 2) * 2 - 1) * (2 - k * .6)), sub=1) for k, n in enumerate((16, 9, 4)) for i in range(k * 20, k * 20 + n)]); K.box('print:s7', -2, 2, 2.95, 3.55, 2.25, 2.36)
@part(.25)
def kioskCup(K): # a paper cup and its straw
    K.turn('terrazzo', [(3.6, -2), (3.6, .15), (0, .15)], 16); K.turn('accent', [(2.1, .15), (2.45, 2)], 18); K.turn('white', [(2.45, 2), (2.75, 3.6)], 18); K.turn('accent', [(2.75, 3.6), (2.95, 4.6)], 18); K.turn('white', [(3.15, 4.6), (3.15, 4.95), (2.9, 5.1), (0, 5.2)], 18); K('red', hose([(.8, 5, 0), (1.1, 6.6, 0), (2.1, 7.3, 0)], .2, 7, 3)); K.box('dark', -1.4, 1.4, 1.2, 2.7, 1.9, 2.55, drop='k'); K.box('print:g8', -1.3, 1.3, 1.3, 2.6, 2.55, 2.6, drop='k'); K.box('white', -1.6, 1.6, 1.05, 1.2, 1.9, 3); K.box('print:s8', -1.9, 1.9, 3.1, 3.7, 2.7, 2.8)
def frontDoor(K, x, z, w=4, h=3, n=3): K.box('warm', x - w / 2, x + w / 2, .2, h, z, z + .06, drop='k'); [K.box('chrome', x - w / 2 + i * w / n - .06, x - w / 2 + i * w / n + .06, .2, h, z + .05, z + .18, drop='kb') for i in range(n + 1)]; K.box('accent', x - w / 2 - .5, x + w / 2 + .5, h, h + .35, z, z + 1.8, bev=.06)
def plinth(K, w, d, h=.25, zone='terrazzo'): K.box(zone, -w / 2, w / 2, -3, h, -d / 2, d / 2)
# eight pavilions, 32 x 20 x 13
@part(.35)
def pavFold(K): plinth(K, 32, 20); K.box('fGlass', -14.5, 14.5, .2, 7.6, -8, 6.5, drop='bt'); zigzag(K, -16, 16, -10, 10, 7.6, 4.6, 6, 'white', 'accent', .3); [K('shell', solid([[(x - w, y, z - w), (x + w, y, z - w), (x + w, y, z + w), (x - w, y, z + w)] for w, y in ((.45, 0), (.2, 7.7))])) for x in (-16 + i * 32 / 6 for i in range(1, 6)) for z in (8.6,)]; frontDoor(K, 0, 6.5); K.box('print:sign', -6, 6, 5.4, 6.9, 9, 9.25, drop='k')
@part(.35)
def pavUmbrella(K): # three square shells, each on its column
    plinth(K, 32, 20); K.box('fGlass', -14.8, 14.8, .2, 6.4, -8, 5.5, drop='bt'); K.box('white', -15, 15, 6.4, 6.9, -8.2, 5.7)
    for i in range(3):
        x = (i - 1) * 10.7; top = lambda u, v: (x + (u * 2 - 1) * 5.2, 10 + 2.6 * max(abs(u * 2 - 1), abs(v * 2 - 1)) ** 1.3 - .7 * abs(u * 2 - 1) * abs(v * 2 - 1) + (.5 if i == 1 else 0), (v * 2 - 1) * 9.6); K('white' if i != 1 else 'accent', patch(top, 8, 8, .25)); K('shell', solid([[(x + cos(a) * r, y, sin(a) * r) for a in [k / 8 * TAU for k in range(8)]] for r, y in ((.7, 0), (.5, 7.2), (2.1, 10.3 + (i == 1) * .5))]))
    frontDoor(K, 0, 5.5); K.box('print:sign', -6, 6, 4.4, 5.8, 5.55, 5.8, drop='k')
@part(.35)
def pavButterfly(K): plinth(K, 32, 20); [K.box('shellSand', s * 12.5 - .5, s * 12.5 + .5, 0, 9, -9.4, 9.4) for s in PM]; K.box('fSlab', -12, 12, .2, 7, -8.4, 7, drop='bt'); K('white', patch(lambda u, v: (mix(-16, 16, u), 7.4 + 5.2 * abs(u * 2 - 1) ** 1.25, mix(-10, 10, v)), 10, 1, .45)); [K.sheet('accent', [(s * .5, 7.1, 7.05), (s * 12, 7.1, 7.05), (s * 12, 10.6, 7.05), (s * 6, 8.7, 7.05)][::s]) for s in PM]; frontDoor(K, 0, 7); K.box('print:sign', -11, -3, 4.4, 5.6, 7.05, 7.3, drop='k')
@part(.35)
def pavDrum(K): plinth(K, 32, 20); K.turn('fScreenR', [(9, .2), (9, 9)], 28, sx=1.25, sz=.88); K.turn('white', [(9, 9), (12.4, 9.4), (12.8, 9.8), (12.8, 10.3), (11, 10.8), (4, 11.4), (3.6, 13), (0, 13)], 32, sx=1.25, sz=.78); K.turn('accent', [(12.85, 9.85), (12.85, 10.2)], 32, sx=1.25, sz=.78); K.turn('accent2', [(3.7, 11.6), (3.7, 12.7)], 16, sx=1.25, sz=.78); [K.rod('chrome', (cos(a) * 14, .2, sin(a) * 8.9), (cos(a) * 14, 9.4, sin(a) * 8.9), .16, n=6) for a in [(i + .5) / 12 * TAU for i in range(12)]]; frontDoor(K, 0, 7.9); K.box('print:sign', -4.5, 4.5, 4.3, 5.5, 8, 8.25)
@part(.35)
def pavVault(K): # four shells side by side, their ends of glass
    plinth(K, 32, 20); K.box('fGlass', -16, 16, .2, 6.4, -8, 7, drop='bt'); K.box('shell', -16.2, 16.2, 6.4, 7, -9.6, 9.6)
    for i in range(4):
        x = -12 + i * 8; P = arc(3.9, x, 7, 8, ry=5.4); K('white' if i % 2 else 'accent', solid([[(a, b, z) for a, b in P] + [(x + (a - x) * .94, b - .3 * (b > 7.1), z) for a, b in P[::-1]] for z in (-10, 10)])); [K.sheet('glass', ([(a, b, z) for a, b in P][::-1]) if z > 0 else [(a, b, z) for a, b in P]) for z in (-8.6, 8.6)]
    [K.rod('shell', (x, 0, 9), (x, 6.5, 9), .28, n=8) for x in (-16, -8, 0, 8, 16)]; frontDoor(K, 0, 7); K.box('print:sign', -7, 7, 6.35, 7.35, 9.6, 9.8)
@part(.35)
def pavBox(K): # a glass box in a white grid, coloured panels, a roof that floats over it
    plinth(K, 32, 20); K.box('fPanel', -13, 13, .2, 8.2, -8, 7, drop='bt'); K.box('white', -16, 16, 9.4, 10.1, -10, 10, bev=.12); K.box('ceil', -15.8, 15.8, 9.34, 9.4, -9.8, 9.8, drop='tlrfk'); K.sheet('roofFlat', [(-13, 8.2, 7), (13, 8.2, 7), (13, 8.2, -8), (-13, 8.2, -8)]); [K.box('white', x - .2, x + .2, .2, 9.4, z - .2, z + .2, drop='bt') for x in (-15, -5, 5, 15) for z in (-9, 9)]; frontDoor(K, -6, 7); K.box('accent', 7, 9, 3.6, 13, 7.4, 8, bev=.1); K.box('print:sign', -13, -1, 10.3, 11.8, 9, 9.3); [K.beam('white', (x, 10, 9.1), (x, 10.4, 9.1), .15) for x in (-12, -2)]; [K.box('roofGrey', x - 1.3, x + 1.3, 10.1, 11, -5, -2) for x in (3, 8)]
@part(.35)
def pavTent(K): # two masts under a striped cloth
    plinth(K, 32, 20, .2, 'paveZone'); n = 20; g = lambda a, t: (cos(a) * mix(15.6, 0, t) * (1 - .06 * abs(sin(a * 5))) + (7 if cos(a) > 0 else -7) * t * min(1, abs(cos(a)) * 3), 4 + 8.6 * t ** 1.9, sin(a) * mix(9.8, .3, t) * (1 - .06 * abs(sin(a * 5))))
    for i in range(n): a, b = i / n * TAU, (i + 1) / n * TAU; z = 'accent' if i % 2 else 'white'; [K.sheet(z, [g(b, t0), g(a, t0), g(a, t1), g(b, t1)], 1) for t0, t1 in ((0, .35), (.35, .7), (.7, 1))]; p, q = g(a, 0), g(b, 0); K.sheet(z, [(p[0], 3.3, p[2]), (q[0], 3.3, q[2]), q, p], 1); i % 2 and (K.beam('white', (p[0], 0, p[2]), p, .14), K.beam('dark', (p[0] * 1.03, .1, p[2] * 1.03), p, .04))
    for s in PM: K.rod('red', (s * 7, 0, 0), (s * 7, 13.4, 0), .2, n=6); flag(K, 'accent2', s * 7, 13.3, 0, 1.8, 1)
    K.box('terrazzo', -6, 6, .2, .9, -6.5, -3); [K.box('wood', x - .9, x + .9, .75, .85, z - .5, z + .5) for x in (-9, -4, 4, 9) for z in (0, 3.6)]; K.box('print:sign', -5, 5, 2.6, 3.8, 9.3, 9.5)
@part(.35)
def pavDisc(K): # a disc on a stalk, a low ring of glass at its foot
    plinth(K, 32, 20); K.turn('fGlassR', [(8, .2), (8, 4.2)], 24, sx=1.5, sz=.95); K.turn('white', [(8, 4.2), (9.6, 4.4), (9.6, 4.9), (2, 5.4)], 28, sx=1.5, sz=.95); K.turn('shell', [(1.9, .2), (1.3, 5), (1.4, 8.6), (3, 9.4)], 14); K.turn('accent', [(3, 9.4), (8.6, 10.2), (9, 10.4)], 28); K.turn('warm', [(8.4, 10.4), (8.7, 12)], 24); K.turn('white', [(8.7, 12), (9.2, 12.2), (9.2, 12.5), (0, 13.3)], 28); K.turn('chrome', [(.5, 13.2), (.1, 15)], 8); [K.beam('white', (cos(a) * 8.45, 10.4, sin(a) * 8.45), (cos(a) * 8.75, 12, sin(a) * 8.75), .16) for a in [i / 18 * TAU for i in range(18)]]; frontDoor(K, 0, 7.5); K.box('print:sign', -5, 5, 4.9, 6.1, 8, 8.25)
# six halls and theatres, 52 x 34 x 22
@part(.45)
def hallSaddle(K): # a saddle of concrete between two high points, tall glass at both ends
    plinth(K, 52, 34, .4); f = lambda u, v: (mix(-26, 26, u), 8 + 12.5 * (u * 2 - 1) ** 2 - 2.4 * (v * 2 - 1) ** 2 + 1.5, mix(-17, 17, v)); K('white', patch(f, 16, 10, .6)); [K('accent', hose([tuple(Vector(f(u, v)) + Vector((0, .1, 0))) for u in [i / 12 for i in range(13)]], .4, 5)) for v in (0, 1)]
    for z in (13.5, -13.5): [K.sheet('glass', [(a, .4, z), (b, .4, z), (b, f(b / 52 + .5, z / 34 + .5)[1] - .5, z), (a, f(a / 52 + .5, z / 34 + .5)[1] - .5, z)][::1 if z > 0 else -1]) for a, b in [(-22 + i * 5.5, -16.5 + i * 5.5) for i in range(8)]]
    for x in (22, -22): [K.sheet('glass', [(x, .4, a), (x, .4, b), (x, f(x / 52 + .5, b / 34 + .5)[1] - .5, b), (x, f(x / 52 + .5, a / 34 + .5)[1] - .5, a)][::-1 if x > 0 else 1]) for a, b in ((-13.5, -4.5), (-4.5, 4.5), (4.5, 13.5))]
    [K('shell', solid([[(s * x - 1, y, q * 15.6 - w), (s * x + 1, y, q * 15.6 - w), (s * x + 1, y, q * 15.6 + w), (s * x - 1, y, q * 15.6 + w)] for x, w, y in ((20, 1.6, -3), (22.5, .8, 12))])) for s in PM for q in PM]; frontDoor(K, 0, 13.5, 8, 3.4, 5); K.box('print:hall', -8, 8, 4.1, 6.1, 13.6, 14)
@part(.45)
def hallTheatre(K): # the front of a theatre: a tall fan, a marquee with its bulbs, a blind drum behind
    plinth(K, 52, 34, .4); K.box('fBlock', -24, 24, .4, 12.4, -16, 9, drop='bt'); K.box('white', -24.4, 24.4, 12.4, 13.2, -16.4, 9.4); K.turn('shellSand', [(13, 13.2), (13, 19), (12.4, 19.5), (0, 20)], 28, 0, 0, -4); K.turn('accent', [(13.05, 16.6), (13.05, 18.2)], 28, 0, 0, -4)
    for i in range(9): a = pi * (.14 + .72 * i / 8); L = 20.5 - abs(i - 4) * 1.5; K.prism('accent' if i % 2 else 'cream', 'z', [(cos(a - .075) * 7, 5 + sin(a - .075) * 2), (cos(a + .075) * 7, 5 + sin(a + .075) * 2), (cos(a + .085) * L, 5 + sin(a + .085) * (L - 4.4)), (cos(a - .085) * L, 5 + sin(a - .085) * (L - 4.4))], 9 + (i % 2) * .4, 10 + (i % 2) * .4)
    K.prism('red', 'y', [(-13, 9), (13, 9), (10.5, 16), (-10.5, 16)], 4.2, 6.6); K.prism('bulbsBand', 'y', [(-13.1, 9), (13.1, 9), (10.6, 16.1), (-10.6, 16.1)], 6.6, 7.1); K.prism('bulbsBand', 'y', [(-13.1, 9), (13.1, 9), (10.6, 16.1), (-10.6, 16.1)], 3.8, 4.2); K.box('print:bill', -10, 10, 4.35, 6.5, 16, 16.1, drop='k'); frontDoor(K, 0, 9, 12, 3.2, 6); [K.box('print:poster', s * 17 - 1.6, s * 17 + 1.6, .9, 5.3, 9, 9.2, drop='k') for s in PM]
@part(.45)
def hallArch(K): # a long vault on its ribs, its end a great glass arch
    plinth(K, 52, 34, .4); R = lambda d: [(a, b) for a, b in arc(23.5 - d, 0, .4, 14, ry=20.4 - d)]; K('white', solid([[(x, y, z) for x, y in R(.4)] + [(x, y, z) for x, y in R(.9)[::-1]] for z in (-15, 12)]))
    for z in (-15, -8.25, -1.5, 5.25, 12): K('shell', solid([[(x, y, q) for x, y in R(0)] + [(x, y, q) for x, y in R(1.6)[::-1]] for q in (z - .6, z + .6)]))
    K.prism('glass', 'z', R(1), 10.4, 10.6, caps=2); K.prism('glass', 'z', R(1), -13.6, -13.4, caps=1); K.box('shell', -21, 21, 6.6, 7.6, 10.6, 12.6); K.box('accent', -21, 21, 6.8, 7.4, 12.6, 12.7); [K.box('white', x - .35, x + .35, .4, (1 - (x / 23) ** 2) ** .5 * 18.6, 10.6, 11.3) for x in (-16, -10, 10, 16)]; frontDoor(K, 0, 10.7, 10, 3.4, 5); K.box('print:hall', -9, 9, 7.9, 10.1, 12, 12.4); [flag(K, ('red', 'ochre', 'teal', 'cream')[i], -13 + i * 8, 26 - abs(i - 1.5) * 1.3, -1.5, 3, 1.7) or K.rod('chrome', (-13 + i * 8, 15, -1.5), (-13 + i * 8, 26.1 - abs(i - 1.5) * 1.3, -1.5), .1, n=5) for i in range(4)]
@part(.45)
def hallPlanet(K): # a planetarium: a teal dome on a ring of arches
    plinth(K, 52, 34, .4); n = 20
    for i in range(n): a = (i + .5) / n * TAU; w = 2 * 16 * sin(pi / n) + .05; K.at(sin(a) * 15.6, 0, cos(a) * 15.6, a, lambda: (K.prism('shell', 'z', [(-w / 2, .4), (-w * .34, .4)] + arc(w * .34, 0, 5.4, 6) + [(w * .34, .4), (w / 2, .4), (w / 2, 8.4), (-w / 2, 8.4)], -.5, .3), K.sheet('glass' if i % 4 else 'warm', [(-w * .34, .4, -.6), (w * .34, .4, -.6), (w * .34, 7.2, -.6), (-w * .34, 7.2, -.6)])))
    K.turn('white', [(14.5, 8.4), (17, 8.6), (17, 9.3), (14, 9.8)], 40); K.turn('roofTeal', [(14, 9.8)] + [(14 * cos(i / 6 * pi / 2), 9.8 + 11.2 * sin(i / 6 * pi / 2)) for i in range(1, 7)], 32); [K('white', hose([(cos(a) * 14.1 * cos(t), 9.8 + 11.3 * sin(t), sin(a) * 14.1 * cos(t)) for t in [k / 5 * 1.5 for k in range(6)]], .16, 4)) for a in [i / 16 * TAU for i in range(16)]]; star(K, 'chrome', 2, 0, 23, 0, 8)
    for s in PM: K.box('fScreen', s * 20.5 - 5, s * 20.5 + 5, .4, 6, -10, 6, drop='bt'); K.box('white', s * 20.5 - 5.5, s * 20.5 + 5.5, 6, 6.6, -10.5, 6.5)
    K.box('accent', -7, 7, 3.8, 4.4, 15, 19.6, bev=.1); [K.rod('chrome', (s * 6, .4, 19), (s * 6, 3.8, 19), .14, n=6) for s in PM]; K.box('print:hall', -7, 7, 4.4, 6.4, 18.8, 19.2)
@part(.45)
def hallRide(K): # a ride under a round roof, open all round: the floor of the bumper cars
    plinth(K, 52, 34, .3); K.turn('steelGrey', [(16, .3), (16, .8), (0, .8)], 32, sx=1.35); K.turn('red', [(16.1, .5), (16.1, 1.1), (15.6, 1.1)], 32, sx=1.35)
    for i in range(16): a = (i + .5) / 16 * TAU; K.rod('white', (cos(a) * 20.5, .8, sin(a) * 15.2), (cos(a) * 20.5, 7.4, sin(a) * 15.2), .24, n=7); globe(K, cos(a) * 18.5, 6.4, sin(a) * 13.7, .3, .9)
    for i in range(24): a, b = i / 24 * TAU, (i + 1) / 24 * TAU; z = 'accent' if i % 2 else 'white'; P = [(1, 7.3), (1.02, 8.5), (.55, 12.5), (.16, 17), (.0, 18)]; [K.sheet(z, [(cos(b) * r0 * 22.5, y0, sin(b) * r0 * 16.8), (cos(a) * r0 * 22.5, y0, sin(a) * r0 * 16.8), (cos(a) * r1 * 22.5, y1, sin(a) * r1 * 16.8), (cos(b) * r1 * 22.5, y1, sin(b) * r1 * 16.8)]) for (r0, y0), (r1, y1) in zip(P, P[1:])]
    K.turn('ceil', [(0, 9), (22.4, 7.35)], 24, sz=16.8 / 22.4); bulbs(K, [(cos(i / 60 * TAU) * 22.8, 7.9, sin(i / 60 * TAU) * 17.1) for i in range(61)], 2.1, .2)
    for i in range(9): a = i * 2.3; x, z = cos(a) * (5 + i % 3 * 4.6), sin(a) * (3 + i % 3 * 3.4); K.at(x, .8, z, a * 1.7, lambda: (K.box(('red', 'ochre', 'teal', 'blue', 'mint')[i % 5], -1.1, 1.1, .1, .75, -.65, .65, bev=.15), K.box('dark', -1.2, 1.2, .05, .28, -.75, .75), K.beam('chrome', (-.8, .7, 0), (-.9, 7.2, 0), .05)))
    K.rod('chrome', (0, 17.6, 0), (0, 21, 0), .14); flag(K, 'red', 0, 21, 0, 3, 1.7); K.box('print:hall', -8, 8, 8.2, 10.4, 16.6, 17)
@part(.45)
def hallSteps(K): # boxes of pierced wall, tall coloured fins, a parabola over the doors
    plinth(K, 52, 34, .4); K.box('fScreen', -25, 25, .4, 8.4, -16, 11, drop='bt'); K.box('white', -25.5, 25.5, 8.4, 9.2, -16.5, 11.5); K.box('fSlab', -19, 19, 9.2, 16.6, -14, 6, drop='bt'); K.box('white', -19.5, 19.5, 16.6, 17.4, -14.5, 6.5); [K.prism(('red', 'ochre', 'teal', 'cream', 'blue')[i % 5], 'z', [(-16.6 + i * 3.1, .4), (-15.9 + i * 3.1, .4), (-15.3 + i * 3.1, 22 - abs(i - 3) * 1.2), (-16.4 + i * 3.1, 21 - abs(i - 3) * 1.2)], 11.2, 13.6) for i in range(7)]
    K('shell', solid([[(x + 14, y, z) for x, y in arc(7, 0, .4, 10, ry=10.6)] + [(x + 14, y, z) for x, y in arc(6.2, 0, .4, 10, ry=9.7)[::-1]] for z in (9, 16.4)])); K.prism('glass', 'z', arc(6.3, 14, .4, 10, ry=9.8), 11, 11.1, caps=2); frontDoor(K, 14, 11.1, 7, 3.2, 4); K.box('print:hall', 8.5, 19.5, 11.6, 13.4, 14.4, 14.8); [K.box('roofGrey', x - 1.6, x + 1.6, 17.4, 18.8, -8, -4) for x in (-10, 2, 11)]
# masts with pennants and lamps, 11 m
def mast(K, h=11, r=.11, zone='white'): K.turn('concrete', [(.45, -1.5), (.45, .35), (.2, .5)], 8); K.rod(zone, (0, .3, 0), (0, h, 0), r, r * .6, 6); K('ochre', ball(r * 1.9, (1, 1, 1), (0, h, 0), sub=1))
@part(.1)
def pennantA(K): mast(K); [flag(K, z, .1, y, 0, 2.1, 1.25) for z, y in (('accent', 10.8), ('accent2', 9.1), ('white', 7.4))]
@part(.1)
def pennantB(K): mast(K, 9.4, .13, 'dark'); [(K.beam('dark', (0, 8.2 + k * .5, 0), (cos(a) * .85, 8.6 + k * .5, sin(a) * .85), .08), globe(K, cos(a) * .9, 9 + k * .5, sin(a) * .9, .36)) for k, a in ((0, 0), (0, TAU / 3), (0, TAU * 2 / 3))]; globe(K, 0, 10, 0, .45)
@part(.1)
def pennantC(K): mast(K); [(K.beam('white', (0, 10.3, 0), (s * 1.05, 10.3, 0), .07), K.sheet('accent' if s > 0 else 'accent2', [(s * .15, 10.25, 0), (s * .15, 6.6, .12), (s * .6, 6.1, .16), (s * 1.05, 6.6, .12), (s * 1.05, 10.25, 0)], 1), K.sheet('cream', [(s * .6, 9.5, s * .02 + .06), (s * .9, 8.9, s * .02 + .08), (s * .6, 8.3, .1), (s * .3, 8.9, .08)], 1)) for s in PM]
@part(.1)
def pennantD(K): mast(K, 9.6); star(K, 'chrome', .85, 0, 10.2, 0, 8); flag(K, 'accent', .1, 9, 0, 2.3, 1.4, 0); globe(K, .75, 6.6, 0, .3); globe(K, -.75, 6.6, 0, .3); K.beam('white', (-.75, 6.2, 0), (.75, 6.2, 0), .07)
# on the decks: lamp masts 11 m, brackets 8 x 3.4 x 3.4 and terraces 16 x 8 x 6, their back (-z) against the beam, y 0 the deck
@part(.12, 1)
def deckMastA(K): K.box('steel', -.4, .4, -1.2, .25, -.4, .4); K.rod('white', (0, .2, 0), (0, 9.6, 0), .15, .09, 7); K('white', hose([(0, 9.4, 0), (0, 10.6, -.5), (0, 10.7, -1.6)], .08, 5)); K('chrome', blob(.42, (.8, .45, 1.4), (0, 10.65, -2), sub=1)); K.box('lampOn', -.22, .22, 10.42, 10.5, -2.4, -1.6); K.rod('red', (0, 3.2, 0), (0, 3.5, 0), .2, n=7)
@part(.12, 1)
def deckMastB(K): K.box('steel', -.4, .4, -1.2, .25, -.4, .4); K.rod('white', (0, .2, 0), (0, 10.4, 0), .15, .09, 7); [globe(K, x, 9.3 - abs(x) * .4, 0, .38) for x in (-.8, .8)]; globe(K, 0, 10.7, 0, .42); K.beam('white', (-.8, 8.5, 0), (.8, 8.5, 0), .09); flag(K, 'accent', .1, 7.9, 0, 1.9, 1.2)
def arm(K): K('steel', solid([[(-w, y - h, z), (w, y - h, z), (w, y, z), (-w, y, z)] for z, y, h, w in ((-1.7, 0, 1.6, .28), (1.2, 0, .4, .2))])); K.box('steel', -3.6, 3.6, -.28, 0, -1.7, -1.3)
@part(.12, 1)
def bracketLamp(K): arm(K); [K.at(x, 0, .6, .25 * x, lambda: (K.box('steelDark', -.5, .5, .15, 1.05, -.3, .3, bev=.08), K.box('lampOn', -.4, .4, .25, .95, .3, .34))) for x in (-2.2, 0, 2.2)]; K.beam('steel', (-2.8, 0, .6), (2.8, 0, .6), .18)
@part(.12, 1)
def bracketHorn(K): arm(K); K.beam('white', (0, 0, .8), (0, 2.6, .8), .16); [K.at(0, 2.2, .8, a, lambda: K('cream', solid([[(cos(t) * r, sin(t) * r, z) for t in [i / 10 * TAU for i in range(10)]] for r, z in ((.12, .1), (.25, .7), (.7, 1.3), (.6, 1.25))]))) for a in (-.9, .9, pi)]
@part(.12, 1)
def bracketFlag(K): arm(K); K.rod('white', (0, 0, .9), (0, 3.4, 1.5), .08, n=5); flag(K, 'accent', .05, 3.35, 1.5, 2.8, 1.7, 0); [flag(K, 'accent2', x, -.1, -1.2, .8, 1) for x in (-3, 2)]
@part(.12, 1)
def bracketCradle(K): # the cradle of the maintenance men, its ropes (the man is living's)
    arm(K); K.beam('steel', (-2.4, 0, 1.1), (2.4, 0, 1.1), .2); K.box('grate', -2.4, 2.4, -3, -2.9, .5, 1.7); fence(K, (-2.4, 1.7), (2.4, 1.7), -2.9, 1, 1.6, 'ochre'); fence(K, (-2.4, .5), (2.4, .5), -2.9, 1, 1.6, 'ochre'); [K.beam('dark', (x, -2.9, 1.1), (x, 0, 1.1), .05) for x in (-2.3, 2.3)]; K.box('red', -2, -1.3, -2.9, -2.4, .8, 1.3); K.turn('cream', [(.18, 0), (.18, .4)], 7, 1.6, -2.9, 1)
def hung(K, roof): # a terrace that hangs beside the deck: floor at y 0.9, rail of glass
    K.box('terrazzo', -8, 8, .5, .9, -4, 4, drop='b'); K.box('ceil', -7.9, 7.9, .44, .5, -3.9, 3.9, drop='t'); K.box('accent', -8.1, 8.1, .35, .95, 4, 4.15); [K('steel', solid([[(x - .25, y - h, z), (x + .25, y - h, z), (x + .25, y, z), (x - .25, y, z)] for z, y, h in ((-4, .5, 2.6), (3.6, .5, .3))])) for x in (-5.5, 0, 5.5)]
    fence(K, (-8, 4), (8, 4), .9, 1.05, 2); [fence(K, (s * 8, -3.9), (s * 8, 4), .9, 1.05, 2) for s in PM]; K.box('glassRail', -7.9, 7.9, .98, 1.8, 3.95, 3.99, drop='tblr')
@part(.2, 1)
def terraceA(K): hung(K, 0); [K.at(x, .9, .6, 0, lambda: (PARTS['parasol'](K), K.turn('white', [(.6, .74), (.6, .8), (0, .8)], 10), K.rod('white', (0, 0, 0), (0, .74, 0), .05, n=5), [K.at(cos(a) * 1, 0, sin(a) * 1, a, lambda: K.box('accent2', -.22, .22, .42, .48, -.22, .22)) for a in (.4, 2.5, 4.6)])) for x in (-5.3, 0, 5.3)]
@part(.2, 1)
def terraceB(K): hung(K, 1); K('white', patch(lambda u, v: (mix(-8, 8, u), 4.9 + .7 * abs(sin(u * pi * 3)) , mix(-3.8, 4.2, v)), 18, 1, .15)); [K.rod('chrome', (x, .9, 3.2), (x, 5, 3.2), .09, n=6) for x in (-8 + 16 / 6 * k for k in (0.3, 2, 4, 5.7))]; K.box('accent', -3, 3, .9, 2, -2.6, -1.8); K.box('white', -3.2, 3.2, 2, 2.1, -2.8, -1.6); [K.box('accent2', x - .25, x + .25, .9, 1.65, -.9, -.4) for x in (-2, -.7, .7, 2)]; [globe(K, x, 4.2, 1, .28, .5) for x in (-5, 0, 5)]
@part(.2, 1)
def terraceC(K): hung(K, 2); K.turn('accent', [(5.6, 5), (5.9, 5.2), (5.9, 5.5), (0, 6.2)], 24, sz=.64); K.turn('ceil', [(0, 4.98), (5.6, 5)], 24, sz=.64); K.turn('shell', [(.6, .9), (.35, 3), (.7, 4.5), (2, 5)], 12); bulbs(K, [(cos(i / 20 * TAU) * 5.95, 5.35, sin(i / 20 * TAU) * 3.8) for i in range(21)], 1.5, .15); [K.box('wood', s * 5.5 - 1.3, s * 5.5 + 1.3, 1.35, 1.45, .4, 1) or K.box('white', s * 5.5 - 1, s * 5.5 + 1, .9, 1.35, .6, .8) for s in PM]; [K.turn('shell', [(.5, .9), (.7, 1.6), (.6, 1.6)], 8, s * 7.2, 0, -2.8) for s in PM]; [K('leaf', blob(.8, (1, 1, 1), (s * 7.2, 2.2, -2.8), .3, 2, s, 1)) for s in PM]
# flag towers: bays of 8 m, a foot, three heads
@part(.5, 1)
def flagBay(K): truss(K, 'steel', (0, 0, 0), (0, 8, 0), 3, 3, 2, .26)
@part(0, 1)
def flagFoot(K): [K('concrete', solid([[(s * 1.5 - w, y, q * 1.5 - w), (s * 1.5 + w, y, q * 1.5 - w), (s * 1.5 + w, y, q * 1.5 + w), (s * 1.5 - w, y, q * 1.5 + w)] for w, y in ((.8, -3), (.7, .6))])) for s in PM for q in PM]
@part(.3, 1)
def flagHeadA(K): K.box('grate', -2.6, 2.6, 0, .2, -2.6, 2.6); [fence(K, a, b, .2, 1, 2.6) for a, b in (((-2.5, 2.5), (2.5, 2.5)), ((-2.5, -2.5), (2.5, -2.5)), ((-2.5, -2.5), (-2.5, 2.5)), ((2.5, -2.5), (2.5, 2.5)))]; K.rod('white', (0, 0, 0), (0, 10, 0), .2, .1, 7); [flag(K, z, .1, y, 0, 5, 2.6) for z, y in (('accent', 9.8), ('accent2', 6.6))]; K('ochre', blob(.4, (1, 1, 1), (0, 10.2, 0), sub=1))
@part(.3, 1)
def flagHeadB(K): truss(K, 'steel', (0, 0, 0), (0, 5, 0), 3, .8, 2, .22); K.turn('chrome', [(2.4, 5), (2.9, 5.4), (2.4, 5.8)], 20); K.turn('red', [(1, 5.8), (.3, 7), (.1, 10)], 8); K.at(0, 0, 0, 0, lambda: [(K.beam('white', (0, 4.6, 0), (4.4, 4.6, 0), .12), K.sheet('accent', [(.9, 4.5, 0), (.9, -4, .3), (4.2, -4.6, .5), (4.2, 4.5, 0)], 1), K.sheet('cream', [(2.5, 2.6, .14), (3.5, 1.2, .2), (2.5, -.4, .26), (1.6, 1.2, .18)], 1))]); bulbs(K, [(cos(i / 12 * TAU) * 2.9, 5.4, sin(i / 12 * TAU) * 2.9) for i in range(13)], 1.5, .2)
@part(.3, 1)
def flagHeadC(K): K.box('steel', -1.8, 1.8, 0, .4, -1.8, 1.8); [(K.rod('white', (x, .4, z), (x * 1.5, 7 + k * 1.2, z * 1.5), .11, n=5), flag(K, ('accent', 'accent2', 'white', 'ochre')[k], x * 1.5, 6.9 + k * 1.2, z * 1.5, 3.4, 2)) for k, (x, z) in enumerate(((-1.4, -1.4), (1.4, -1.4), (-1.4, 1.4), (1.4, 1.4)))]; star(K, 'chrome', 1.9, 0, 3.4, 0, 8)
# along the walls of the hall, 10 x 3.2 x 5, their back towards -z
@part(.2)
def bayGarage(K): K.box('shell', -5, 5, 0, 4.9, -1.6, -1.35); [K.box('shell', *sorted((s * 5, s * 4.7)), 0, 4.9, -1.35, 1.6) for s in PM]; K.box('accent', -5, 5, 4.2, 4.9, -1.35, 1.6, bev=.06); K.box('warm', -4.7, 4.7, .1, 4.2, -1.35, -1.2, drop='kb'); K.box('terrazzo', -5, 5, -1, .1, -1.6, 1.6); K.box('red', -4.4, -2.8, .1, 1.5, -1.25, -.5); K.box('steelGrey', 2.2, 4.4, .1, 1, -1.25, -.4); K.rod('rubber', (1, .5, -1.1), (1, .5, -.8), .42, n=10, caps=3); [K.turn('rubber', [(.42, .1 + k * .3), (.42, .36 + k * .3)], 9, -1.6, 0, -.7) for k in range(3)]; K.rod('lampOn', (-3, 4.1, .3), (3, 4.1, .3), .08, n=5); K.box('print:sign', -3.6, 3.6, 4.28, 4.82, 1.6, 1.64, drop='k')
@part(.2)
def bayCups(K): # show case: cups on glass shelves
    K.box('blue', -5, 5, 0, 4.9, -1.6, -1.35); K.box('white', -5, 5, 0, .8, -1.35, .6, bev=.06); K.box('white', -5, 5, 4.2, 4.9, -1.35, .8, bev=.06); [K.box('white', *sorted((s * 5, s * 4.8)), .8, 4.2, -1.35, .6) for s in PM]; K.box('lampOn', -4.6, 4.6, 4.1, 4.2, -1.1, .2)
    for y, n in ((.8, 5), (2.5, 6)): y > 1 and K.box('pane', -4.8, 4.8, y - .08, y, -1.35, .3); [K.turn('goldPaint' if (i + n) % 3 else 'chrome', [(.28, 0), (.28, .12), (.08, .25), (.1, .5), (.34, .8), (.4, 1.15), (.33, 1.15)], 9, -4.8 + (i + .5) * 9.6 / n, y, -.4) for i in range(n)]
@part(.2)
def bayHeroes(K): # the posters of the champions, a bench
    K.box('shellSand', -5, 5, 0, 4.9, -1.6, -1.2); K.box('ochre', -5, 5, 4.5, 4.9, -1.2, -.9); [(K.box('chrome', x - 1.35, x + 1.35, .9, 4.3, -1.2, -1.1), K.box('print:hero', x - 1.2, x + 1.2, 1.05, 4.15, -1.12, -1, drop='k')) for x in (-3.2, 0, 3.2)]; K.box('wood', -2.4, 2.4, .45, .55, .1, .7); [K.box('chrome', x - .05, x + .05, 0, .45, .15, .65) for x in (-2, 2)]

# ---------- far away: motels 56 x 16 x 9, their signs 12 m, houses 20 x 13 x 6, towers of the town 28 x 26 x 70, a water tank, the airship ----------
def doorsRow(K, x0, x1, y, z): K.box('fMotel', x0, x1, y, y + 3.4, z - 6.5, z, drop='bt')
@part(.5)
def motelA(K): plinth(K, 56, 16, .15, 'asphaltPark'); [K.box('fMotel', -27, 27, y, y + 3.6, -7.6, 1.5, drop='bt') for y in (.15, 4)]; K.box('white', -27.4, 27.4, 3.75, 4, -7.8, 3.4); K.box('white', -27.6, 27.6, 7.6, 8.1, -8, 3.8); K.sheet('roofFlat', [(-27, 8.12, 3.6), (27, 8.12, 3.6), (27, 8.12, -7.8), (-27, 8.12, -7.8)]); [K.box('accent', x - .12, x + .12, .15, 7.6, 3, 3.24, drop='bt') for x in range(-27, 28, 6)]; fence(K, (-27, 3.3), (27, 3.3), 4, 1, 6, 'white'); K.box('fGlass', 18, 27, .15, 3.8, 1.5, 7, drop='bt'); K.box('accent', 17, 28, 3.8, 4.4, 1, 8)
@part(.5)
def motelB(K): plinth(K, 56, 16, .15, 'asphaltPark'); K.box('fMotel', -27, 12, .15, 3.6, -7.6, -.5, drop='bt'); K.prism('roofRed', 'x', [(-8.4, 3.5), (1.4, 3.5), (1.4, 3.8), (-3.6, 6), (-8.4, 3.8)], -28, 13); K.box('fGlass', 15, 27, .15, 4.6, -6, 5, drop='bt'); K('white', patch(lambda u, v: (mix(13, 29, u), 4.7 + 4.4 * (1 - abs(u * 2 - 1)), mix(-7.6, 7.4, v)), 6, 1, .35)); K.sheet('accent', [(14.2, 4.8, 5.1), (27.8, 4.8, 5.1), (21, 8.6, 5.1)]); K.turn('poolWater', [(5, .5), (0, .5)], 16, -6, 0, 4.2, sz=.5); K.turn('white', [(5.5, .15), (5.5, .55), (5, .55), (5, .3)], 16, -6, 0, 4.2, sz=.55)
@part(.5)
def motelC(K): plinth(K, 56, 16, .15, 'asphaltPark'); K.box('fMotel', -27, 27, .15, 3.6, -7.6, 0, drop='bt'); zigzag(K, -28, 28, -8, 2.6, 3.6, 1.7, 14, 'white', 'accent', .2); K.box('shellSand', 8, 10, .15, 9, -3, 4); K.box('fGlass', 10, 20, .15, 3.6, 0, 6, drop='bt'); K.box('white', 9, 21, 3.6, 4.1, 0, 7)
@part(.5)
def motelD(K): plinth(K, 56, 16, .15, 'asphaltPark'); [K.box('fMotel', -27 + i * 1.5, 12 - i * 1.5, .15 + i * 3.5, 3.65 + i * 3.5, -7.6, .5 - i, drop='bt') for i in range(3)]; [K.box('white', -27.6 + i * 1.5, 12.6 - i * 1.5, 3.55 + i * 3.5, 3.95 + i * 3.5, -7.8, 2.4 - i) for i in range(3)]; K.turn('fGlassR', [(6, .15), (6, 4)], 18, 20, 0, -1); K.turn('white', [(6, 4), (8, 4.2), (8, 4.7), (3, 5.4), (0, 5.4)], 20, 20, 0, -1); K.rod('chrome', (20, 5, -1), (20, 11, -1), .14); K('red', blob(.8, (1, 1, 1), (20, 11, -1), sub=1))
def motelSign(K, kind):
    K.box('concrete', -1.6, 1.6, -1.5, .5, -1, 1)
    if kind == 0: [K.rod('white', (x, .4, 0), (x * 1.6, 6.5, 0), .16, n=6) for x in (-1, 1)]; sign(K, 9, 4, 0, 8.2, 0, 'MOTEL', 'teal', 'cream', 'cream', 1.9, 1)
    if kind == 1: K.box('red', -.6, .6, .5, 11, -.4, .4); K.prism('ochre', 'z', [(-4, 9.8), (1, 11.8), (5, 9), (1.5, 9.4)], -.2, .2); [words(K, 'cream', c, 1.4, 0, 8 - i * 1.55, .4, .2, .05) for i, c in enumerate('HOTEL')]; star(K, 'chrome', 1.3, 0, 12, 0, 8)
    if kind == 2: [K.rod('white', (x, .4, 0), (x, 11.5, 0), .18, n=6) for x in (-2, 2)]; [K.rod(z, (0, y, -.3), (0, y, .3), r, n=18, caps=3) for z, y, r in (('ochre', 9.6, 2.3), ('red', 5.4, 1.6))]; words(K, 'red', 'PALM', 1.3, 0, 9, .3, .15); words(K, 'cream', 'TV', 1, 0, 5, .3, .15)
    if kind == 3: K.rod('white', (0, .4, 0), (0, 10.5, 0), .25, n=7); [K.box(z, -3.3 + i * .6, 3.3 - i * .6, 8.3 - i * 2.1, 10 - i * 2.1, -.3, .3, bev=.08) for i, z in enumerate(('blue', 'mint', 'red'))]; words(K, 'cream', 'CAFÉ', 1.2, 0, 8.55, .3, .15); words(K, 'dark', 'BAR', .9, 0, 6.6, .3, .15); K.prism('ochre', 'z', [(3, 10.4), (5.4, 8), (4.2, 8), (4.2, 3), (3.4, 3), (3.4, 8), (2.4, 8)], -.15, .15)
    if kind == 4: K.beam('teal', (-3, .4, 0), (1.5, 11, 0), .6); sign(K, 8, 3, .6, 8.2, .3, 'DINER', 'red', 'cream', 'cream', 1.5, 1); [K('lampOn', blob(.3, (1, 1, 1), (-3 + i * .9, 5.6, .5), sub=1)) for i in range(7)]
    if kind == 5: [K.rod('white', (x, .4, 0), (0, 12, 0), .16, n=6) for x in (-2.4, 2.4)]; K.prism('rose', 'z', [(0, 11.6), (4, 7.6), (0, 3.6), (-4, 7.6)], -.3, .3, bev=.08); words(K, 'cream', 'RANCH', 1.5, 0, 6.9, .3, .2, .02, 5)
for i_ in range(6): PARTS['motelSign' + 'ABCDEF'[i_]] = (lambda k: lambda K: motelSign(K, k))(i_); FAR['motelSign' + 'ABCDEF'[i_]] = .3
def yard(K): K.box('lawn', -10, 10, -2, .1, -6.5, 6.5, drop='b')
def lowHouse(K, x0, x1, z0, z1, h): K.box('fHouse', x0, x1, .1, h, z0, z1, drop='bt')
@part(.5)
def houseA(K): yard(K); lowHouse(K, -8, 5, -4.5, 2.5, 3.1); K.prism('roofGrey', 'x', [(-5.8, 2.9), (4, 2.9), (4, 3.2), (-1, 5), (-5.8, 3.2)], -9, 6); K.box('shellSand', 5, 9, .1, 2.9, -4, 2); K.box('white', 4.6, 9.6, 2.9, 3.2, -4.6, 3.6); K.box('accent', 5.6, 8.6, .1, 2.5, 2, 2.06, drop='k'); K.box('concrete', 5.4, 8.8, .05, .14, 2, 6.5); K.box('shellSand', -3, -1.8, 2.9, 5.8, -2, -1)
@part(.5)
def houseB(K): yard(K); lowHouse(K, -9, 8, -4.4, 1.6, 3); K('white', patch(lambda u, v: (mix(-10, 9, u), 3.1 + 2.3 * abs(u - .45) * 1.3, mix(-5.4, 3.4, v)), 6, 1, .25)); K.box('accent', -9.4, -9, .1, 4, -4.6, 2.8); K.turn('poolWater', [(2.6, .2), (0, .2)], 12, 4, 0, 4.4, sz=.6); K.turn('white', [(2.9, .1), (2.9, .24), (2.6, .24)], 12, 4, 0, 4.4, sz=.63)
@part(.5)
def houseC(K): yard(K); lowHouse(K, -8, 2, -5, 2, 3); lowHouse(K, 2, 8.6, -3, 4.4, 3); K.prism('roofRed', 'x', [(-6, 2.9), (3, 2.9), (-1.5, 4.9)], -8.8, 2.4); K.prism('roofRed', 'z', [(1.2, 2.9), (9.4, 2.9), (5.3, 4.8)], -3.8, 5.4); K.box('warm', 4, 6.6, .3, 2.5, 4.4, 4.46, drop='k'); K.box('concrete', -6, -4, .05, .14, 2, 6.5)
@part(.5)
def houseD(K): yard(K); lowHouse(K, -8.6, 8.6, -4.6, 1.8, 3.1); K.box('white', -9.4, 9.4, 3.1, 3.6, -5.6, 3.2); K.sheet('roofFlat', [(-9.3, 3.62, 3.1), (9.3, 3.62, 3.1), (9.3, 3.62, -5.5), (-9.3, 3.62, -5.5)]); K.box('fScreen', -9, -5.4, .1, 3.1, 1.8, 2.4); K.box('accent', 1, 2.2, .1, 2.6, 1.8, 1.86, drop='k'); [K.rod('white', (x, .1, 2.8), (x, 3.1, 2.8), .08, n=5) for x in (4, 9)]; K.box('roofGrey', 2, 4, 3.6, 4.4, -3, -1)
@part(.5)
def houseE(K): yard(K); lowHouse(K, -7, 7, -5, 1, 3); K.prism('accent', 'z', [(-7.8, 2.9), (7.8, 2.9), (7.8, 3.1), (0, 6), (-7.8, 3.1)], -6, 2.6); K.sheet('warm', [(-3.4, .2, 1.05), (3.4, .2, 1.05), (3.4, 4, 1.05), (0, 5.2, 1.05), (-3.4, 4, 1.05)]); K.beam('white', (0, .1, 1.1), (0, 5.2, 1.1), .2); K.box('concrete', 7.4, 9.6, .05, .14, -4, 6.5)
@part(1)
def towerOffice(K): plinth(K, 28, 26); K.box('fOffice', -12, 12, 4.4, 66, -11, 11, drop='bt'); K.box('fGlass', -13, 13, .2, 4.4, -12, 12, drop='bt'); K.box('white', -14, 14, 4.2, 4.9, -13, 13); K.box('white', -12.5, 12.5, 66, 67.4, -11.5, 11.5); K.box('roofGrey', -5, 5, 67.4, 70, -5, 5); [K.box('shellSand', x - .5, x + .5, 4.9, 66, *q, drop='bt') for x in (-12, 12) for q in ((11, 11.6), (-11.6, -11))]
@part(1)
def towerSlab(K): plinth(K, 28, 26); K.box('fPanel', -13.5, 13.5, 0, 61, -7.5, 7.5, drop='bt'); K.box('shell', -14, -13.5, 0, 63, -8, 8); K.box('shell', 13.5, 14, 0, 63, -8, 8); K.box('white', -13.5, 13.5, 61, 61.8, -7.8, 7.8); K.box('shellSand', -4, 4, 61.8, 66, -4, 4); K.rod('red', (0, 66, 0), (0, 74, 0), .25, .08, 5)
@part(1)
def towerRound(K): plinth(K, 28, 26); K.turn('fOfficeR', [(11, 0), (11, 62)], 24); K.turn('white', [(11, 62), (12.6, 62.4), (12.6, 66), (11.6, 66.6), (0, 67)], 24); K.turn('warm', [(12.65, 63.2), (12.65, 65.2)], 24); [K.turn('white', [(11.1, y), (11.5, y + .2), (11.1, y + .9)], 24) for y in range(8, 62, 9)]; K.turn('accent', [(.6, 67), (.1, 74)], 6)
@part(1)
def towerSteps(K): plinth(K, 28, 26); [K.box(z, -w, w, y0, y1, -d, d, drop='bt') or K.box('shell', -w - .4, w + .4, y1, y1 + 1, -d - .4, d + .4) for z, w, d, y0, y1 in (('fStone', 13, 12, 0, 24), ('fStone', 10, 9, 25, 52), ('fStone', 6.5, 6, 53, 64))]; K.prism('roofTeal', 'x', [(-6, 65), (6, 65), (0, 70)], -6.5, 6.5)
@part(.6)
def waterTank(K): # 24 x 24 x 46, four legs and a ball: the towers under 60 m
    [K.rod('steelCream', (s * 9, -2, q * 9), (s * 5.4, 31, q * 5.4), .6, .5, 7) for s in PM for q in PM]; K.rod('steelCream', (0, 0, 0), (0, 30, 0), 1.3, n=9); [K.beam('steelCream', (a * 7.7, 11, b * 7.7), (c * 7.7, 11, d * 7.7), .4) for a, b, c, d in ((1, 1, 1, -1), (1, -1, -1, -1), (-1, -1, -1, 1), (-1, 1, 1, 1))]; K.turn('steelCream', [(0, 28.4), (5, 30), (8.6, 34), (9.2, 38), (8.4, 42), (5, 45), (0, 46)], 18); K.turn('accent', [(9.25, 36.4), (9.25, 39.4)], 18); K.turn('chrome', [(9.6, 34.4), (9.6, 34.8)], 18)
@part(.5, 1)
def airship(K): # 62 m long, x forward, its belly at y 0
    P = [(-31, .2), (-27, 3.4), (-18, 6.6), (-4, 8.4), (10, 8), (21, 5.9), (28, 3), (31, .3)]; n = 14; K('white', solid([[(x, 13 + cos(i / n * TAU) * r, sin(i / n * TAU) * r) for i in range(n)] for x, r in P])); K('red', solid([[(x, 13 + cos(i / n * TAU) * r, sin(i / n * TAU) * r) for i in range(n)] for x, r in ((24, 5.0), (28.05, 3.1), (31.1, .4))]))
    for a in range(4): t = a * pi / 2 + pi / 4; c, s = cos(t), sin(t); K('blue', solid([[(x, 13 + c * r - s * w, s * r + c * w), (x, 13 + c * r + s * w, s * r - c * w), (x - 2, 13 + c * (r + l) + s * w, s * (r + l) - c * w), (x - 2, 13 + c * (r + l) - s * w, s * (r + l) + c * w)] for x, r, l, w in ((-28, 2.6, 6, .2), (-20, 5.6, 1.6, .2))]))
    K.box('cream', -5, 7, 1.6, 4.9, -1.5, 1.5, bev=.4); K.box('paneDark', -4, 7.05, 3, 4.1, -1.55, 1.55); [K.at(0, 0, 0, 0 if s > 0 else pi, lambda: words(K, 'red', 'SPEEDLAND', 5.6, 0, 11, 7.9, .5, .03, 34)) for s in PM]; [K.rod('steelGrey', (-9, 6, s * 5.6), (-5.6, 6, s * 5.6), .9, n=8, caps=3) for s in PM]

ONLY = [a[7:].split(',') for a in sys.argv if a.startswith('--only=')] # a trial of a few models: -- <file to write> --only=gate,expo
if ONLY: PARTS = {n: PARTS[n] for n in ONLY[0]}; FAR = {n: FAR[n] for n in ONLY[0] if n in FAR}
SETS = {n: model(f) for n, f in PARTS.items()}; SETS.update(lights(PARTS, **FAR)); export(SETS, 'speedland_places', AIR)
