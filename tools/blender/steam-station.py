# The grand station of "steam" (Indian Steam), modelled by script: passenger building, parcels office, water tower, station hall, things and travellers of the platform.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/steam-station.py -- src/maps/steam/shapes-steam-station-blender.js
# Metres, origin at the foot. Buildings: x along the front, the front towards -Y (+Z in the game). Hall: x across the road, y along it. Things and people: front towards +X. Zones = materials (skin-steam.js).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

TAU = math.tau; PM = (-1, 1)
class Kit: # gathers volumes by zone
    def __init__(k): k.z = {}
    def __call__(k, zone, *L): # volumes, or lists of volumes
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b)
            else: k.z.setdefault(zone, []).append(b)
    def out(k): return [(z, obj(join(L))) for z, L in k.z.items()]
def shift(bm, x=0, y=0, z=0, rz=0): # turns then moves a volume
    c, s = math.cos(rz), math.sin(rz)
    for v in bm.verts: a, b = v.co.x, v.co.y; v.co = Vector((a * c - b * s + x, a * s + b * c + y, v.co.z + z))
    return bm
def bx(w, d, h, x=0, y=0, z=0, c=0, rz=0): # a box standing on z; c: its edges cut
    bm = box(w, d, h, (0, 0, h / 2))
    if c: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=c, segments=1, affect='EDGES')
    return shift(bm, x, y, z, rz)
def pan(w, t, h, x, y, z): # a panel laid on a wall whose face is at y, standing out t towards -Y, without its hidden back
    bm = bx(w, t, h, x, y - t / 2, z); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > y - 1e-4], context='FACES'); return bm
def sheet(P, y, back=0): # a flat outline [(x, z), ...] facing -Y (back: +Y)
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z)) for x, z in P]); f.normal_update()
    if (f.normal.y > 0) != bool(back): f.normal_flip()
    bmesh.ops.triangulate(bm, faces=bm.faces); return bm
def quad(*P): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in P]); return bm # for the double-sided zones only (tin, glass, cloths)
def side(bm): return shift(bm, rz=math.pi / 2) # the front goes to +X
def prx(P, x0, x1): return side(prism(P, -x1, -x0)) # an outline [(y, z), ...] given a length along x
def arc(r, z, n, a0=math.pi, a1=0, x=0): return [(x + math.cos(a0 + (a1 - a0) * i / n) * r, z + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)]
def bar(a, b, w=.12, n=4): # an open bar between two points: nothing seen of its ends
    bm = tube(a, b, w * .707, w * .707, n); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) == n and (n != 4 or abs(f.normal.dot((Vector(b) - Vector(a)).normalized())) > .9)], context='FACES_ONLY'); return bm
def strip(P, w, y0, y1): # a flat band of width w along a line of points [(x, z), ...], given a thickness along y
    N = []
    for i in range(len(P)): a, b = Vector(P[max(0, i - 1)]), Vector(P[min(len(P) - 1, i + 1)]); d = (b - a).normalized(); N.append((P[i][0] + d.y * w, P[i][1] - d.x * w))
    return prism(list(P) + N[::-1], y0, y1)
def el(P, n, sx, sy, at=(0, 0, 0), turn=.3): # a turned profile flattened in plan
    bm = lathe(P, n, (0, 0, 0), turn)
    for v in bm.verts: v.co = Vector((v.co.x * sx + at[0], v.co.y * sy + at[1], v.co.z + at[2]))
    return bm
def disc(r, x, z, n=12): return [(x + math.sin(i / n * TAU) * r, z + math.cos(i / n * TAU) * r) for i in range(n)]
def dial(K, r, x, y, z, rz=0, n=12): # a clock face on a wall at y: rim, dial, four marks, hands at ten past ten
    at = lambda bm: shift(bm, x, y, z, rz)
    K('bottle', at(prism(disc(r * 1.16, 0, 0, n), -.16, 0))); K('white', at(sheet(disc(r, 0, 0, n), -.2)))
    K('paintBlack', [at(sheet(P, -.25)) for P in ([(-.05 * r, -.1 * r), (.05 * r, -.1 * r), (-.42 * r, .36 * r), (-.5 * r, .3 * r)], [(-.04 * r, -.1 * r), (.06 * r, -.1 * r), (.72 * r, .42 * r), (.67 * r, .5 * r)])], [at(sheet([(a * r * .8 - b * r * .06, b * r * .8 + a * r * .06), (a * r * .96 - b * r * .06, b * r * .96 + a * r * .06), (a * r * .96 + b * r * .06, b * r * .96 - a * r * .06), (a * r * .8 + b * r * .06, b * r * .8 - a * r * .06)], -.25)) for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0))])
def opening(K, w, h, x, y, z, door=0, far=0, rz=0, frame='brick'): # a window or a door on a wall whose face is at (x, y)
    at = lambda bm: shift(bm, x, y, 0, rz)
    if not far: K(frame, at(pan(w + .7, .1, h + .4, 0, 0, z)))
    K('window', at(sheet([(-w / 2, z), (w / 2, z), (w / 2, z + h), (-w / 2, z + h)], -.16)))
    if door: K('bottle', at(sheet([(-w / 2, z), (w / 2, z), (w / 2, z + h * .72), (-w / 2, z + h * .72)], -.22)))
    if far: return
    if not door: K('white', at(pan(w + .8, .3, .16, 0, 0, z - .12)), at(sheet([(-w / 2, z + h * .5), (w / 2, z + h * .5), (w / 2, z + h * .57), (-w / 2, z + h * .57)], -.22)))
    K('white', at(sheet([(-.06, z), (.06, z), (.06, z + h), (-.06, z + h)], -.27)))
def gable(K, x, half, y0, y1, z, rise, t=.3, wall='cream', over=.7): # a roof whose ridge runs along y, its gable wall towards the front, painted bargeboards
    e = half + over; d = rise * over / half; K('tin', prism([(x - e, z - d), (x, z + rise), (x + e, z - d), (x + e, z - d + t), (x, z + rise + t * 1.15), (x - e, z - d + t)], y0 - over, y1)); K(wall, prism([(x - half, z), (x + half, z), (x, z + rise)], y0, y1 - .3))
    K('bottle', prism([(x - e, z - d - .25), (x, z + rise - .3), (x + e, z - d - .25), (x + e, z - d + t + .03), (x, z + rise + t * 1.15 + .04), (x - e, z - d + t + .03)], y0 - over - .16, y0 - over)); K('bottle', bx(.22, .22, 1.3, x, y0 - over - .08, z + rise - .4))
def chimney(K, x, y, z, top, far=0):
    K('brick', bx(1.5, 1, top - z, x, y, z)); K('stone', bx(1.8, 1.3, .3, x, y, top - .5))
    if not far: K('ochre', [lathe([(.22, 0), (.17, .55), (0, .55)], 5, (x + s * .38, y, top)) for s in PM])

# ---------- A01, A02, A03 ----------
def gare(far=0): # 72 x 17 m, 10 m high, the turret 14 m: a long house under tin roofs, a pavilion at each end, a half-timbered gable in the middle beside the clock turret, a cast-iron veranda all along
    K = Kit()
    for w, d, h, x, y in ((66, 11.4, 1.1, 0, 1.5), (9.4, 13.8, 1.2, -30, 1.2), (9.4, 13.8, 1.2, 30, 1.2), (15.4, 14, 1.2, 0, 1)): K('brick', bx(w, d, h + 1.2, x, y, -1.2))
    K('cream', bx(65.6, 11, 4, 0, 1.5, 1.1), prx([(-3.9, 5), (1.5, 8.2), (6.9, 5)], -29.5, 29.5), [bx(9, 13.4, 4.4, s * 30, 1.2, 1.2) for s in PM], bx(15, 13.6, 5.6, 0, 1, 1.2)); K('stone', bx(72, 4.4, 1.45, 0, -6.3, -1.2))
    K('tin', prx([(-5.1, 4.7), (1.5, 8.4), (8.1, 4.7), (8.1, 4.95), (1.5, 8.72), (-5.1, 4.95)], -30, 30), bx(60, .5, .2, 0, 1.5, 8.55))
    for s in PM: gable(K, s * 30, 4.5, -5.5, 8, 5.6, 2.9)
    gable(K, 0, 7.5, -5.8, 8.2, 6.8, 3, .32)
    # half-timbering of the three gables
    fr = lambda x, y, z, w, h: pan(w, .1, h, x, y, z); K('bottle', fr(0, -5.8, 4.7, 15.1, .25), fr(0, -5.8, 6.7, 15.1, .28), [fr(x, -5.8, 4.9, .25, 4.7 - abs(x) * .4 - .2) for x in (-7.3, -4.2, 4.2, 7.3)], [fr(s * 30, -5.5, 5.5, 9.1, .26) for s in PM])
    if not far: K('bottle', [fr(x, -5.8, 6.9, .22, 2.8 - abs(x) * .4) for x in (-2, 2)], [strip([(s * 7.2, 6.65), (s * 4.3, 4.95)][::-s], .22, -5.9, -5.8) for s in PM], [fr(s * 30 + x, -5.5, 5.7, .2, 2.6 - abs(x) * .6) for s in PM for x in (-2.2, 2.2)], [strip([(s * 30 + q * 2.1, 6.7), (s * 30 + q * .2, 5.8)][::-q], .18, -5.6, -5.5) for s in PM for q in PM])
    K('window', [sheet([(x - .85, 5), (x + .85, 5), (x + .85, 6.6), (x - .85, 6.6)], -5.87) for x in (-2.4, 0, 2.4)], sheet([(-1.3, 7.2), (1.3, 7.2)] + arc(1.3, 7.7, 4)[::-1], -5.87), [sheet(disc(.8, s * 30, 6.8, 8), -5.57) for s in PM])
    if not far: K('white', [pan(.1, .14, 1.6, x + q * .3, -5.8, 5) for x in (-2.4, 0, 2.4) for q in PM], [pan(1.9, .2, .14, x, -5.8, 4.92) for x in (-2.4, 0, 2.4)], strip([(-1.3, 7.2)] + arc(1.3, 7.7, 4) + [(1.3, 7.2)], -.16, -5.95, -5.8), [pan(.1, .14, 1.6, s * 30, -5.5, 6) for s in PM])
    # clock turret
    x, y = 10.1, -3.4; K('brick', bx(4.6, 4.6, 2.4, x, y, -1.2), [bx(.8, .8, 9, x + a * 1.88, y + b * 1.88, 1.2) for a in PM for b in PM]); K('cream', bx(4.2, 4.2, 9.2, x, y, 1.2)); K('stone', bx(4.9, 4.9, .35, x, y, 6.6), bx(5.2, 5.2, .45, x, y, 10.3))
    r = lathe([(3.9, 10.75), (2.5, 11.5), (1.5, 12.5), (.35, 13.3), (0, 13.4)], 4, (x, y, 0), math.pi / 4); K('tin', r); K('brass', lathe([(.12, 13.2), (.3, 13.55), (0, 14.1)], 5, (x, y, 0)))
    for a in range(4):
        c, s = math.cos(a * math.pi / 2), math.sin(a * math.pi / 2)
        if far: K('white', shift(sheet(disc(1.2, 0, 0, 8), 0), x + s * 2.35, y - c * 2.35, 8.65, a * math.pi / 2))
        else: dial(K, 1.12, x + s * 2.12, y - c * 2.12, 8.65, a * math.pi / 2)
    opening(K, .9, 1.7, x, y - 2.1, 4.75, 0, far)
    # veranda
    K('tin', prx([(-8.45, 3.5), (-3.8, 4.7), (-3.8, 4.85), (-8.45, 3.65)], -36, 36)); K('bottle', bx(71.4, .2, .3, 0, -8.05, 3.25))
    n = 8 if far else 16
    for i in range(n):
        x = -35.4 + 70.8 * i / (n - 1); K('bottle', bar((x, -8.05, .2), (x, -8.05, 3.3), .22, 4))
        if not far: K('bottle', bx(.42, .42, .75, x, -8.05, .25), bx(.4, .4, .16, x, -8.05, 2.45), [prism([(x + s * .1, 2.6), (x + s * 1, 3.27), (x + s * .1, 3.27)], -8.1, -8) for s in PM if abs(x + s) < 36])
    m = 24 if far else 72; T = [(-36, 3.58)] + [p for i in range(m) for p in ((-36 + 72 * i / m, 3.22), (-36 + 72 * (i + .5) / m, 2.95))] + [(36, 3.22), (36, 3.58)]; K('bottle', sheet(T, -8.5)); 
    if not far: K('bottle', sheet(T, -8.46, 1))
    K('tin', prism([(-4.3, 3.7), (0, 5.7), (4.3, 3.7), (4.3, 3.9), (0, 5.95), (-4.3, 3.9)], -8.45, -5.7)); K('cream', prism([(-3.9, 3.7), (3.9, 3.7), (0, 5.55)], -8.3, -5.8)); K('bottle', prism([(-4.35, 3.5), (0, 5.45), (4.35, 3.5), (4.35, 3.93), (0, 6), (-4.35, 3.93)], -8.5, -8.38)) # porch
    # ground floor
    for x in (-23.2, -18.6, -14, -9.7, 14.8, 19, 23.2): opening(K, 1.4, 2.3, x, -4, 1.35, 0, far) if x not in (-18.6, 19) else opening(K, 1.7, 3, x, -4, .25, 1, far)
    for x in (-32, -28, 28, 32): opening(K, 1.4, 2.3, x, -5.5, 1.35, 0, far)
    for x in (-4.7, 0, 4.7): opening(K, 2.2, 3.1, x, -5.8, .25, 1, far)
    for s in PM: [opening(K, 1.4, 2.3, s * 34.5, y, 1.35, 0, 1, s * math.pi / 2) for y in (-2.5, 1.5, 5.5)]
    for x in (-30, -20, -12, 0, 12, 20, 30): opening(K, 1.4, 2.3, x, 7.95 if abs(x) in (0, 30) else 7.05, 1.35, 0, 1, math.pi)
    for x, y in ((-24, 3.4), (-12, 3.4), (17, 3.4), (25, .2)): chimney(K, x, y, 6, 9.6, far)
    if not far:
        for x in (-19.5, 21.3): K('bottle', bx(1.5, 2.4, 1.2, x, -1.6, 6)); K('tin', prism([(x - 1.2, 6.95), (x, 7.9), (x + 1.2, 6.95), (x + 1.2, 7.1), (x, 8.1), (x - 1.2, 7.1)], -3.3, 0)) # roof ventilators
    return K.out()
def colis(far=0): # 42 x 18 m, 8 m high: a brick shed under one long tin roof, four sliding doors on a loading dock, a deep canopy on struts
    K = Kit(); K('brickDark', bx(39.4, 11.8, 2.4, 0, 2.6, -1.2)); K('brick', bx(39, 11.4, 4.2, 0, 2.6, 1.2), prx([(-3.1, 5.3), (2.6, 7.5), (8.3, 5.3)], -19.5, 19.5)); K('tin', prx([(-4.1, 4.95), (2.6, 7.55), (9, 5.1), (9, 5.35), (2.6, 7.85), (-4.1, 5.2)], -20.6, 20.6), bx(41, .5, .2, 0, 2.6, 7.75)); K('bottle', [prx([(-4.1, 4.75), (2.6, 7.35), (9, 4.9), (9, 5.4), (2.6, 7.9), (-4.1, 5.25)], s * 20.68 - .08, s * 20.68 + .08) for s in PM])
    K('stone', bx(42, 4, 2.1, 0, -5, -1.2)); K('stoneGrey', bx(42, .6, .2, 0, -6.8, .9), [bx(1.6, .5, 1.5 - i * .32, s * 17, -7.2 - i * .45, -1) for s in PM for i in range(0 if far else 3)])
    K('tin', prx([(-8.9, 4.15), (-3, 5.05), (-3, 5.2), (-8.9, 4.3)], -20.4, 20.4)); K('bottle', bx(40.8, .14, .4, 0, -8.85, 3.95))
    X = [-15, -5, 5, 15]; K('brick', [pan(.9, .25, 3.9, x, -3.1, 1) for x in (-19, -10, 0, 10, 19)]); K('white', pan(7, .16, .7, 0, -8.92, 3.8))
    for x in X:
        K('dark', sheet([(x - 2, .95), (x + 2, .95), (x + 2, 4.1), (x - 2, 4.1)], -3.17)); s = 1 if x in (-15, 5) else 2.3; K('bottle', pan(3.8, .3, 3.1, x + (s - 1) * 1.1, -3.1, 1)); 
        if not far: a = x + (s - 1) * 1.1; K('white', [strip([(a - q * 1.7, 1.2), (a + q * 1.7, 3.9)][::q], .2, -3.48, -3.4) for q in (1,)], [pan(3.8, .06, .2, a, -3.4, z) for z in (1.05, 3.88)]); K('iron', pan(7.4, .34, .16, x + .6, -3.1, 4.15))
    for x in ([-20, 0, 20] if far else [-20, -10, 0, 10, 20]): K('bottle', bar((x, -3.2, 2.4), (x, -8.6, 4.15), .24)); K('bottle', bar((x, -3.2, 4.6), (x, -8.6, 4.1), .16))
    for s in PM: K('window', shift(sheet(disc(.8, 0, 5.9, 8), -.08), s * 19.5, 2.6, 0, s * math.pi / 2)); [opening(K, 1.6, 1.8, s * 19.5, y, 2, 0, 1, s * math.pi / 2) for y in (-.6, 5.6)]
    [opening(K, 1.8, 1.4, x, 8.3, 2.8, 0, 1, math.pi) for x in X]; chimney(K, 13, 5, 5.5, 8, 1)
    if not far:
        K('bottle', [bx(2.4, 1.2, .7, x, 2.6, 7.5) for x in (-11, 0)]); K('tin', [prx([(1.7, 8.1), (2.6, 8.6), (3.5, 8.1)], x - 1.5, x + 1.5) for x in (-11, 0)]) # louvred vents of the ridge
        K('plank', [bx(.9, .9, .8, x, y, .9, .06, r) for x, y, r in ((-10.4, -5, .1), (-9.3, -4.8, 0), (10.6, -4.8, -.15))]); K('jute', [ball(.55, (1.1, .8, .55), (x, -4.9, z), .15, 1.5, x, 1) for x, z in ((-.7, 1.2), (.5, 1.2), (-.1, 1.7))])
    return K.out()
def tower(): # 12 x 12 m, 16 m high: a riveted tank on eight iron columns and a stone base, its water crane towards the front
    K = Kit(); n = 8; R = 3.5; K('stone', lathe([(4.7, -1.2), (4.5, .5), (4.1, .7), (3.9, 3.2)], n, turn=math.pi / 8)); K('stoneGrey', lathe([(3.9, 3.2), (4.3, 3.3), (4.3, 3.7), (0, 3.7)], n, turn=math.pi / 8)); K('dark', sheet([(-.7, .3), (.7, .3)] + arc(.7, 1.9, 4)[::-1], -3.95)); K('woodDark', pan(1.2, .12, 1.7, 0, -3.92, .3))
    P = [(math.cos(TAU * (i + .5) / n) * R, math.sin(TAU * (i + .5) / n) * R) for i in range(n)]
    for i, (x, y) in enumerate(P):
        a, b = P[(i + 1) % n]; K('bottle', bar((x, y, 3.7), (x, y, 9.3), .34), bar((x, y, 6.4), (a, b, 6.4), .18)); K('iron', bx(.6, .6, .3, x, y, 3.7, 0, TAU * (i + .5) / n))
        if i % 2: K('bottle', bar((x, y, 4), (a, b, 6.3), .1), bar((a, b, 4), (x, y, 6.3), .1), bar((x, y, 6.5), (a, b, 9.1), .1), bar((a, b, 6.5), (x, y, 9.1), .1))
    m = 14; K('iron', lathe([(0, 9.05), (4.6, 9.05), (4.6, 9.4), (4.35, 9.4)], m), lathe([(.45, 3.6), (.45, 9.2)], 6)); K('rust', lathe([(4.3, 9.4), (4.3, 11.3), (4.3, 13.4)], m)); K('iron', [lathe([(4.3, z), (4.44, z + .05), (4.44, z + .25), (4.3, z + .3)], m) for z in (11.2, 13.2)], [bar((math.cos(TAU * i / m) * 4.3, math.sin(TAU * i / m) * 4.3, 9.4), (math.cos(TAU * i / m) * 4.3, math.sin(TAU * i / m) * 4.3, 13.4), .2, 3) for i in range(m)])
    K('tin', lathe([(4.75, 13.45), (4.8, 13.6), (.6, 15.2), (0, 15.2)], m)); K('iron', lathe([(.45, 15.1), (.45, 15.6), (.7, 15.6), (0, 16)], 6))
    K('white', bx(.5, .1, 3.4, -2.6, -3.75, 9.7)); K('paintRed', bx(.62, .14, .22, -2.6, -3.8, 11.8)) # level board
    K('iron', [bar((x, -4.55, .2), (x, -4.55, 13.4), .08, 3) for x in (1.9, 2.4)], [bar((1.9, -4.55, .8 + i), (2.4, -4.55, .8 + i), .07, 3) for i in range(13)]) # ladder
    K('bottle', bar((0, -3.2, 8.3), (0, -4.7, 8), .4, 6), bar((0, -4.7, 8.1), (0, -5.7, 7.4), .36, 6), bar((0, -3, 9.2), (0, -5.4, 7.9), .1)); K('jute', lathe([(.2, 4.6), (.3, 6), (.24, 7.6)], 6, (0, -5.68, 0))); K('brass', lathe([(.3, 4.4), (.24, 4.75)], 6, (0, -5.68, 0)), lathe([(.3, 7.3), (.34, 7.6), (0, 7.75)], 6, (0, -5.68, 0)))
    return K.out()

# ---------- ST01 ----------
SPAN = 16.4 # half width of the roof
def line(n, half, z, rise): # an arc of circle over the road: n + 1 points
    r = (half * half + rise * rise) / 2 / rise; a = math.asin(half / r); return [(math.sin(-a + 2 * a * i / n) * r, z + rise - r + math.cos(-a + 2 * a * i / n) * r) for i in range(n + 1)]
def post(K, x, y, far=0): # a cast-iron column on its stone plinth, inner face at 14.25
    K('stone', bx(1.1, 1.1, 2, x, y, -1.2)); K('bottle', bar((x, y, .8), (x, y, 10.6), .5, 4 if far else 6))
    if not far: K('bottle', bx(.8, .8, .7, x, y, .8), bx(.8, .8, .2, x, y, 6.2)); K('brass', bx(.72, .72, .14, x, y, 8.9))
def hall(far=0): # one bay, 12 m along the road: one frame in the middle, purlins and roof over the whole length; nothing under 9 m between the columns
    K = Kit(); n = 4 if far else 8; top = line(n, SPAN, 10.7, 5); low = line(n, 14.6, 9.3, 4.3)
    K('bottle', strip(top, .34, -.22, .22), strip(low, .26, -.16, .16))
    for s in PM:
        x = s * 14.85; post(K, x, 0, far); K('bottle', bx(.24, 12, .5, x, 0, 9.9))
        if not far: K('bottle', [shift(strip([(q * a, z) for a, z in ((.2, 6.6), (1, 8.7), (3.2, 9.85))], .22 * q, -.1, .1), x, 0, 0, math.pi / 2) for q in PM], bar((x + s * .2, 0, 8.6), (s * 16.2, 0, 10.6), .2), bx(.18, 12, .3, s * 16.45, 0, 10.45))
    if not far:
        J = lambda i, j: bar((low[i][0], 0, low[i][1] - .1), (top[j][0], 0, top[j][1] - .1), .15, 3); K('bottle', [J(i, i) for i in range(1, n)], [J(i, i + 1 if i < n / 2 else i - 1) for i in range(1, n) if i != n / 2])
        for x, z in top[1:-1]: K('bottle', bar((x, -6, z - .06), (x, 6, z - .06), .2))
        for s in PM: K('iron', bar((s * 6, 0, 13), (s * 6, 0, 10.7), .08, 3)); K('brass', lathe([(.5, 10.35), (.16, 10.8), (0, 10.8)], 6, (s * 6, 0, 0)))
    up = .1; pane = lambda z, i, y0, y1: K(z, quad((top[i][0], y0, top[i][1] + up), (top[i + 1][0], y0, top[i + 1][1] + up), (top[i + 1][0], y1, top[i + 1][1] + up), (top[i][0], y1, top[i][1] + up)))
    if far: [pane('tin', i, -6, 6) for i in (0, 3)]; [pane('glass', i, y, y + 3) for i in (1, 2) for y in (-6, 0)]
    else:
        [pane('tin', i, -6, 6) for i in (0, 7)]; [pane('tin', i, y, y + 3) for i, y in ((3, -6), (4, -6), (3, 0), (4, 0))]; [pane('glass', i, y, y + 3) for i, y in ((1, -6), (1, 0), (2, -3), (2, 3), (5, -3), (5, 3), (6, -6), (6, 0))] # the rest is open to the sky
        K('bottle', [bar((top[i][0], y, top[i][1] + .02), (top[i + 1][0], y, top[i + 1][1] + .02), .12, 3) for i, y in ((1, -4.5), (1, 1.5), (2, -1.5), (2, 4.5), (5, -1.5), (5, 4.5), (6, -4.5), (6, 1.5))])
    return K.out()
def hall_end(): # the glazed screen that closes the hall above 9 m: a fan of panes under the arc of the roof, a clock on both faces
    K = Kit(); n = 10; top = line(n, SPAN, 10.7, 5); K('bottle', strip(top, .5, -.3, .3), bx(30.2, .5, .5, 0, 0, 9.2))
    K('glass', quad(*[(x, 0, z) for x, z in top], (14.8, 0, 9.7), (-14.8, 0, 9.7)))
    for k, w in ((.62, .16), (.34, .16)): K('bottle', strip([(x, 9.7 + (z - 9.7) * 5.7 / 16) for x, z in arc(16 * k, 9.7, 8)], w, -.1, .1))
    K('bottle', [bar((x * .3, 0, 9.7 + (z - 9.7) * .3), (x, 0, z - .2), .16, 3) for x, z in top[1:-1]])
    for s in PM: post(K, s * 14.85, 0); K('bottle', bar((s * 15.1, 0, 8.6), (s * 16.2, 0, 10.6), .24)); dial(K, 1.35, 0, -.12 * s, 11.5, 0 if s > 0 else math.pi, 12)
    K('bottle', lathe([(.3, 15.6), (.16, 16.4), (.34, 16.6), (0, 17.6)], 5)); return K.out()

# ---------- platform ----------
def quai(): # one length of platform, 10 m, 4 m deep, 0.9 m high: rubble face, dressed edge stones, paving
    K = Kit(); K('stone', bx(10, 3.8, 2, 0, .1, -1.3)); K('stoneGrey', bx(10, 3.2, .18, 0, .4, .7)); x = -5
    for w in (2.2, 1.8, 2.3, 1.6, 2.1): K('cream', prx([(-2, .66), (-1.2, .66), (-1.2, .9), (-1.88, .9), (-2, .8)], x + .02, x + w - .02)); x += w
    return K.out()
def lamp():
    K = Kit(); K('bottle', lathe([(.3, 0), (.3, .25), (.17, .4), (.14, .9), (.08, 1.1), (.06, 3), (.13, 3.1), (.05, 3.2)], 6), bar((0, -.4, 2.85), (0, .4, 2.85), .06)); K('glass', lathe([(.14, 3.22), (.29, 3.75)], 4)); K('bottle', [bar((math.cos(a) * .14, math.sin(a) * .14, 3.22), (math.cos(a) * .29, math.sin(a) * .29, 3.77), .05) for a in (0, TAU / 4, TAU / 2, TAU * .75)], lathe([(.38, 3.74), (.38, 3.8), (.14, 4), (0, 4)], 4)); K('brass', lathe([(.1, 3.98), (.09, 4.1), (0, 4.24)], 5)); return K.out()
def bench(): # 2 m along y, its seat towards +X
    K = Kit(); K('wood', [bx(.13, 2, .06, x, 0, .44) for x in (-.18, 0, .18)], [bx(.05, 2, .13, x, 0, z) for x, z in ((-.29, .58), (-.34, .78))]); K('bottle', [prism([(-.3, 0), (-.2, 0), (-.16, .36), (.2, .36), (.24, 0), (.34, 0), (.27, .44), (-.2, .44), (-.36, .98), (-.43, .98)], y - .04, y + .04) for y in (-.85, .85)], [bx(.5, .06, .06, 0, y, .66) for y in (-.85, .85)]); return K.out()
def luggage(): # a porter's trolley 2.6 m long, its handle to -X: trunks, tea chests, a sack
    K = Kit(); K('wood', bx(2, 1.2, .12, .1, 0, .62), [bar((-.8, s * .4, .68), (-1.45, s * .4, 1), .08) for s in PM]); K('iron', bar((-1.42, -.45, 1), (-1.42, .45, 1), .06), bx(.1, 1.3, .1, .45, 0, .36), bx(.08, .08, .62, -.7, 0, 0)); K('paintRed', [wheel(.45, s * .68, .4, .4, .08, 8) for s in PM])
    K('woodDark', bx(1, .95, .55, -.35, 0, .74)); K('brass', [bx(.08, .99, .59, x, 0, .72) for x in (-.65, -.05)]); K('plank', bx(.75, .75, .7, .62, -.12, .74)); K('steel', bx(.79, .79, .07, .62, -.12, 1.4)); K('brickDark', bx(.7, .5, .35, -.38, .1, 1.31, 0, .15)); K('jute', ball(.3, (1.1, .8, .7), (.65, 0, 1.62), .1, 2, 1, 1)); return K.out()
def semaphore(up): # 8 m: a white timber post on a black lattice foot, its red arm towards +Z of the game, seen from +X; up: the arm raised, the way is clear
    K = Kit(); K('stone', bx(1.3, 1.3, 1.3, 0, 0, -.9)); K('paintBlack', [bar((a * .32, b * .32, .4), (a * .16, b * .16, 2.8), .12, 3) for a in PM for b in PM], [bar((a * .3, -b * .3, .6), (a * .2, b * .2, 2.2), .08, 3) for a in PM for b in PM], bx(.5, .5, .14, 0, 0, 2.7)); K('white', bx(.3, .3, 4.6, 0, 0, 2.84)); K('iron', bx(.42, .42, .12, 0, 0, 7.4)); K('paintRed', lathe([(.08, 7.5), (.2, 7.72), (0, 8.05)], 6))
    a = .8 * up; T = lambda bm: [setattr(v, 'co', Vector((v.co.x, v.co.y * math.cos(a) + v.co.z * math.sin(a), 6.7 + v.co.z * math.cos(a) - v.co.y * math.sin(a)))) for v in bm.verts] and bm
    arm = lambda y0, y1, t: side(prism([(y0, -.17), (y1, -.2), (y1, .2), (y0, .17)], -t - .27, t - .27)); K('paintRed', T(arm(-1.95, -.1, .04))); K('white', T(arm(-1.65, -1.4, .06))); K('paintBlack', T(side(prism(disc(.24, .42, 0, 6), -.33, -.21)))); K('paintGreen', T(side(sheet(disc(.16, .42, 0, 6), -.36))))
    K('iron', bx(.05, .05, 4.2, .22, .2, 2.6), [bar((-.5, s * .2, 0), (-.5, s * .2, 7.3), .05, 3) for s in PM], [bar((-.5, -.2, .7 + i), (-.5, .2, .7 + i), .05, 3) for i in range(7)], bx(.4, .3, .08, -.33, 0, 6.2)); return K.out()
def clock():
    K = Kit(); K('bottle', lathe([(.32, 0), (.32, .3), (.18, .5), (.14, 1.1), (.09, 1.3), (.08, 3), (.18, 3.1), (0, 3.25)], 6), side(prism(disc(.62, 0, 3.75, 10), -.16, .16)), lathe([(.14, 4.32), (.05, 4.45), (0, 4.55)], 4)); K('white', [shift(sheet(disc(.5, 0, 3.75, 10), -.2), rz=s * math.pi / 2) for s in PM]); H = lambda *P: [shift(sheet(P, -.23), 0, 0, 3.75, s * math.pi / 2) for s in PM]
    K('paintBlack', H((-.04, -.06), (.03, -.06), (-.18, .22), (-.25, .18)), H((-.03, -.06), (.04, -.06), (.36, .2), (.32, .26))); return K.out()
def pole(): # 9 m, its crossarms across the line (the wires run along X)
    K = Kit(); K('wood', tube((0, 0, -.8), (0, 0, 9), .19, .12, 6), [bx(.12, w, .14, .1, 0, z) for z, w in ((8.4, 2.2), (7.8, 2.2), (7.2, 1.6))]); K('white', [lathe([(.07, 0), (.08, .12), (0, .2)], 4, (.1, y, z + .14)) for z, Y in ((8.4, (-1, -.55, .55, 1)), (7.8, (-1, -.55, .55, 1)), (7.2, (-.7, .7))) for y in Y]); K('iron', [bar((.1, s * .75, 7.8), (.1, 0, 7.3), .05) for s in PM]); return K.out()
def nameboard(): # 5 m along y, blank on both faces
    K = Kit(); K('bottle', [bx(.2, .2, 3.4, 0, s * 2.35, -.4) for s in PM], [lathe([(.17, 3), (.2, 3.1), (0, 3.35)], 4, (0, s * 2.35, 0)) for s in PM], bx(.12, 4.6, 1.2, 0, 0, 1.6)); K('sign', bx(.18, 4.3, .95, 0, 0, 1.72)); K('stone', [bx(.5, .5, .5, 0, s * 2.35, -.35) for s in PM]); return K.out()
def fence(): # 6 m of palings
    K = Kit(); K('white', [bx(.14, .14, 1.55, x, .1, -.4) for x in (-2.85, -.95, .95)], [bx(6, .06, .1, 0, .06, z) for z in (.3, .8)])
    for i in range(20): x = -2.85 + i * .3; P = [(x - .08, .06), (x + .08, .06), (x + .08, .98), (x, 1.1), (x - .08, .98)]; K('white', sheet(P, 0), sheet(P, .03, 1))
    return K.out()

# ---------- travellers, about 1.75 m, front towards +X ----------
def traveller(k):
    K = Kit(); skin = 'skinTone'
    limb = lambda z, a, b, r0, r1, n=4: K(z, tube(a, b, r0, r1, n))
    K(skin, el([(0, 1.5), (.08, 1.51), (.11, 1.6), (.1, 1.72), (0, 1.79)], 7, 1.05, .9, (.02, 0, 0)), bar((0, 0, 1.4), (.02, 0, 1.52), .11), bx(.05, .04, .06, .13, 0, 1.6)) # head, neck, nose
    def body(z, hem, top=1.44, w=1): K(z, el([(.27 * w, hem), (.2 * w, 1), (.215, 1.33), (.17, 1.41), (.06, top + .02)], 8, .8, 1.12))
    def legs(z, r=.09): [limb(z, (0, s * .1, .85), (.01, s * .12, .08), r * 1.15, r * .8) for s in PM]; K('dark', [bx(.26, .1, .08, .04, s * .12, 0) for s in PM])
    def arm(z, s, elbow, hand): limb(z, (0, s * .19, 1.38), elbow, .085, .068); limb(z, elbow, hand, .068, .05); K(skin, box(.09, .07, .1, hand))
    turban = lambda z: K(z, el([(.1, 1.66), (.17, 1.7), (.17, 1.79), (.09, 1.87), (0, 1.88)], 7, 1.05, 1, (-.01, 0, 0)))
    if k == 0: # a sari, a shawl over the hair
        K('clothRed', el([(.27, .03), (.24, .5), (.19, 1.02), (.2, 1.33), (.15, 1.42)], 8, .85, 1.05)); K('clothOchre', el([(.2, .85), (.23, 1.1), (.235, 1.32), (.14, 1.46), (.13, 1.74), (0, 1.84)], 7, .9, 1.06, (-.05, 0, 0)), strip([(.15, .72), (.21, 1.08), (.12, 1.4)], .1, -.16, .02)); arm('clothRed', 1, (.03, .3, 1.1), (.2, .12, 1.02)); arm('clothRed', -1, (.03, -.3, 1.1), (.22, -.08, 1)); K('dark', bx(.24, .24, .05, .08, 0, 0))
    if k == 1: # a porter, a trunk carried on the head
        legs(skin, .07); body('clothWhite', .55); turban('clothRed'); K('clothRed', el([(.215, .98), (.215, 1.06)], 8, .82, 1.12)); K('woodDark', bx(.5, .95, .36, 0, 0, 1.88)); K('brass', [bx(.53, .06, .39, 0, y, 1.87) for y in (-.28, .28)]); arm('clothWhite', 1, (.1, .46, 1.56), (.1, .4, 1.9)); arm('clothWhite', -1, (.03, -.31, 1.1), (.1, -.27, .84))
    if k == 2: # a tea merchant under his umbrella, a sample box under the arm
        legs('clothWhite'); body('clothBlue', .42, w=1.05); turban('clothOchre'); arm('clothBlue', 1, (.16, .33, 1.18), (.27, .24, 1.36)); arm('clothBlue', -1, (.02, -.34, 1.12), (.2, -.24, 1.02)); K('plank', bx(.3, .2, .22, .12, -.28, .9)); K('wood', bar((.27, .24, 1.2), (.12, .16, 2.25), .035)); K('paintBlack', lathe([(.62, 2.02), (.36, 2.24), (0, 2.34)], 8, (.1, .15, 0)), lathe([(0, 2.2), (.62, 2.02)][::-1], 8, (.1, .15, 0)))
    if k == 3: # the station master: frock coat, cap, whistle chain, green flag
        legs('paintBlack', .085); body('paintBlack', .62); K('white', sheet([(-.05, 1.2), (.05, 1.2), (.06, 1.4), (-.06, 1.4)], 0)); w = K.z['white'].pop(); K('white', shift(w, .175, 0, 0, math.pi / 2)); K('brass', bx(.03, .1, .03, .17, 0, 1.12), el([(.118, 1.7), (.118, 1.73)], 7, 1.05, .95, (.02, 0, 0))); K('paintBlack', el([(.11, 1.7), (.115, 1.76), (.14, 1.83), (0, 1.85)], 7, 1.05, .95, (.01, 0, 0)), bx(.12, .16, .02, .15, 0, 1.69))
        arm('paintBlack', 1, (.04, .33, 1.1), (.2, .3, .92)); arm('paintBlack', -1, (-.02, -.31, 1.1), (.06, -.27, .84)); K('wood', bar((.2, .3, .8), (.42, .34, 1.35), .035)); K('paintGreen', bx(.34, .03, .3, .5, .345, 1.05))
    return K.out()

S = {'gare': gare(), 'gareFar': gare(1), 'colis': colis(), 'colisFar': colis(1), 'tower': tower(), 'hall': hall(), 'hallFar': hall(1), 'hallEnd': hall_end(), 'quai': quai(), 'lamp': lamp(), 'bench': bench(), 'luggage': luggage(), 'semaphore0': semaphore(0), 'semaphore1': semaphore(1), 'clock': clock(), 'pole': pole(), 'nameboard': nameboard(), 'fence': fence(), **{'traveller%d' % k: traveller(k) for k in range(4)}}
for name, parts in S.items(): L = [v.co for _, o in parts for v in o.data.vertices]; print('SIZE', name, [[round(f(v[i] for v in L), 2) for f in (min, max)] for i in range(3)])
export(S, 'steam_station')
