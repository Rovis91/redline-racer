# The car of "speedland" (Speedland 1975), a fastback coupé of 1970, 4.7 m: body, bonnet flap, windows, wheel, driver. The player drives it in teal, its rivals in their own colours.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/speedland-vehicle.py -- src/maps/speedland/shapes-speedland-vehicle-blender.js
# Frame and volumes of london.py: metres, x forward, y up, z to the right, origin on the ground between the axles. shapes-speedland-vehicle.js puts the parts in place, colours the zones and moves them: the axles, the hinge and the seat below are repeated there (CAR).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from london import *

FRONT, REAR, HINGE = (1.42, .33, .39), (-1.3, .36, .43), 1.55 # axles: x, height, radius of the arch; x of the hinge of the flap
def keyed(*P): # a line through (x, value), x going down
    def at(x):
        for a, b in zip(P, P[1:]):
            if x >= b[0]: return a[1] + (b[1] - a[1]) * max(0, min(1, (a[0] - x) / (a[0] - b[0])))
        return P[-1][1]
    return at
WIDE = keyed((2.42, .76), (2.36, .81), (2.1, .88), (1.42, .93), (.7, .875), (0, .865), (-.6, .89), (-1.0, .95), (-1.3, .975), (-1.7, .95), (-2.1, .87), (-2.36, .8), (-2.42, .77))
BELT = keyed((2.42, .63), (2.36, .67), (1.9, .75), (1.42, .8), (.5, .81), (-.5, .83), (-.95, .9), (-1.3, .945), (-1.8, .92), (-2.36, .88), (-2.42, .85))
TOP = keyed((2.42, .66), (2.36, .7), (1.9, .79), (1.42, .86), (.5, .94), (-.5, .92), (-1.7, .985), (-2.2, .975), (-2.36, .965), (-2.42, .93))
SILL = keyed((2.42, .3), (2.36, .22), (1.9, .18), (-.9, .22), (-1.7, .36), (-2.1, .42), (-2.36, .43), (-2.42, .46))
def skinned(K, rows, zone, caps=('dark', 'dark')): # rows = [(x, [(z, y), ...] of the right half, from under the middle to over it)], x going down; zone(column, x) = the material of each band
    n = len(rows[0][1]); R = [[(x, y, z) for z, y in H] + [(x, y, -z) for z, y in H[::-1]] for x, H in rows]; m = 2 * n
    for a, b in zip(R, R[1:]):
        for i in range(m):
            j = (i + 1) % m; col = min(i, m - 2 - i) if i < m - 1 else -1 # -1: the middle band below
            if i == n - 1: col = n - 1 # the middle band on top
            K(zone(col, (a[0][0] + b[0][0]) / 2), ngon([a[i], a[j], b[j], b[i]]))
    K(caps[0], ngon(R[0], 1)); K(caps[1], ngon(R[-1]))
def hull(x, y0=None):
    w, b, t = WIDE(x), BELT(x), TOP(x); y = SILL(x) if y0 is None else y0; c = max(b - .2, y + .03)
    return x, [(.05, y), (w - .05, y), (w, c), (w - .05, b), (w * .8, b + (t - b) * .7), (.34, t - .008), (.11, t)]
def arched(X, R, n=8): # the stations of a wheel arch: the lower edge of the flank climbs round the wheel
    out = [hull(X + R + .002)] + [hull(X + cos(a) * R, Y + sin(a) * R) for Y in [FRONT[1] if X > 0 else REAR[1]] for a in [i / n * pi for i in range(n + 1)]] + [hull(X - R - .002)]
    return out
def bumper(K, P, y, h, s): # a chromed band along [(x, z), ...], its belly turned to s
    K('chrome', solid([[(x, y - h, z), (x + s * .045, y - h * .45, z * 1.01), (x + s * .045, y + h * .45, z * 1.01), (x, y + h, z), (x - s * .05, y + h, z * .97), (x - s * .05, y - h, z * .97)] for x, z in P]))

def body(K):
    st = [hull(x) for x in (2.42, 2.36, 2.1, 1.9)] + arched(FRONT[0], FRONT[2]) + [hull(x) for x in (.95, .7, .5, .47, .1, -.3, -.6, -.8)] + arched(REAR[0], REAR[2]) + [hull(x) for x in (-1.78, -1.9, -2.2, -2.36, -2.42)]
    inside = lambda x: -1.7 < x < .48
    skinned(K, st, lambda c, x: 'dark' if c < 1 else 'paint' if c < 4 else 'dark' if inside(x) else 'stripe' if c == 5 else 'paint', ('paint', 'paint'))
    K.box('dark', -1.75, 2.1, .22, .62, -.56, .56, bev=.04) # the chassis, seen between the wheels
    # roof, its stripes, the pillars and the wide quarters that run down to the tail
    roof = [(-.1, 1.265, .5), (-.25, 1.305, .53), (-.5, 1.325, .55), (-.74, 1.3, .55)]
    skinned(K, [(x, [(.05, y - .05), (w, y - .06), (w + .03, y - .03), (w - .06, y - .004), (.34, y), (.11, y + .004)]) for x, y, w in roof], lambda c, x: 'dark' if c < 1 else 'stripe' if c == 4 else 'paint')
    for s in PM:
        K('paint', bar((.5, .9, s * .72), (-.12, 1.25, s * .51), .05, .06)); out = lambda y: .56 + (1.3 - y) * .48
        q = [(-.66, 1.275), (-.76, 1.305), (-1.2, 1.17), (-1.78, .97), (-1.78, .88), (-.98, .88)]; K('paint', solid([[(x, y, s * (out(y) - d)) for x, y in q] for d in (0, .09)]))
        K('chrome', hose([(.5, .9, s * .755), (-.3, .895, s * .765), (-.96, .905, s * .76), (-.67, 1.26, s * .585), (-.3, 1.29, s * .56), (-.1, 1.245, s * .535)], .014, 4))
        # mirror, door handle, side pipe with its mouth before the rear wheel
        K('chrome', bar((.3, .86, s * .82), (.26, .96, s * .9), .025), rod((.3, .98, s * .92), (.18, .98, s * .92), .05, .075, 8, 3)); K.beam('chrome', (-.42, .74, s * .885), (-.6, .745, s * .897), .03)
        K('chrome', hose([(.98, .36, s * .82), (.86, .22, s * .92), (.6, .185, s * .95), (-.5, .2, s * .96), (-.66, .215, s * .985), (-.82, .23, s * 1.03)], .052, 8)); K('dark', rod((-.822, .231, s * 1.031), (-.826, .2315, s * 1.032), .04, n=8, caps=3))
        K('dark', [cube(a, a + .1, .178, .262, min(s * .99, s * 1.018), max(s * .99, s * 1.018)) for a in (-.4, -.2, 0, .2, .4)]) # the shield of the pipe
        # tail lamps: three to a side in a chromed frame
        K.box('chrome', -2.45, -2.4, .595, .815, min(s * .235, s * .72), max(s * .235, s * .72), bev=.03); K.box('dark', -2.455, -2.44, .62, .79, min(s * .26, s * .695), max(s * .26, s * .695))
        K('tail', [cube(-2.47, -2.45, .63, .78, s * (.335 + i * .143) - .062, s * (.335 + i * .143) + .062, bev=.012) for i in range(3)])
        K('chrome', rod((-1.7, .36, s * .12), (-2.54, .36, s * .12), .058, .068, 10)); K('dark', rod((-2.535, .36, s * .12), (-2.543, .36, s * .12), .054, n=10, caps=3))
        # two round lamps in the mouth
        for z in (.37, .59): K('chrome', rod((2.36, .5, s * z), (2.46, .5, s * z), .115, .105, 12, 2)); K('headlight', rod((2.455, .5, s * z), (2.475, .5, s * z), .088, .07, 12, 2))
    K.box('chrome', 2.38, 2.43, .37, .63, -.75, .75, bev=.03); K.box('dark', 2.42, 2.436, .395, .605, -.72, .72); K('chrome', [bar((2.44, y, -.26), (2.44, y, .26), .016) for y in (.43, .465, .5, .535, .57)], cube(2.43, 2.455, .4, .6, -.02, .02))
    bumper(K, [(1.98, -.93), (2.3, -.87), (2.46, -.6), (2.5, 0), (2.46, .6), (2.3, .87), (1.98, .93)], .3, .055, 1); bumper(K, [(-1.95, -.9), (-2.33, -.85), (-2.48, -.64), (-2.52, 0), (-2.48, .64), (-2.33, .85), (-1.95, .9)], .5, .065, -1)
    # the rear window under its louvres
    F = lambda t, z: (-.76 - t * .96, 1.315 - t * .315, z * (.455 + t * .055))
    K('chrome', hose([F(0, -1), F(0, 1), F(1, 1), F(1, -1), F(0, -1)], .018, 4)); K.box('paint', -1.8, -1.72, .9, .985, -.6, .6)
    for i in range(6): a, b = F((i + .5) / 6, -1), F((i + .5) / 6, 1); K('louvre', cube(a[0] - .036, a[0] + .036, a[1] + .012, a[1] + .026, a[2], b[2]))
    # the comb: a blade carried across the tail by nine teeth
    K('chrome', [solid([[(-2.1, .95, z - .016), (-2.3, .95, z - .016), (-2.3, .95, z + .016), (-2.1, .95, z + .016)], [(-2.2, 1.09, z - .016), (-2.36, 1.09, z - .016), (-2.36, 1.09, z + .016), (-2.2, 1.09, z + .016)]]) for z in [i * .16 for i in range(-4, 5)]])
    blade = [(-2.14, 1.075), (-2.17, 1.105), (-2.4, 1.135), (-2.41, 1.09)]; cuts = [-.72, -.34, -.11, .11, .34, .72]; [K('stripe' if i in (1, 3) else 'paint', extrude('z', blade, a, b, 3)) for i, (a, b) in enumerate(zip(cuts, cuts[1:]))]
    # what the flap uncovers: eight trumpets on a dark tray
    K('dark', bar((.7, TOP(.7), 0), (1.4, TOP(1.4), 0), .6, .03, 3)); K('chrome', [turned([(.03, -.02), (.032, .035), (.056, .065), (.035, .065), (.02, .02)], 8, .78 + i * .15, TOP(.78 + i * .15), s * .15) for i in range(4) for s in PM])
    # cabin: seats, wheel, dashboard
    K.box('seat', -.78, -.66, .88, 1.1, -.54, -.16, bev=.03); K.box('seat', -.78, -.66, .88, 1.1, .16, .54, bev=.03); K.box('dark', .2, .48, .88, .965, -.66, .66, bev=.03)
    K('dark', moved(ring(.17, .03, .03, 12), .06, 1.0, -.35, 1.35))
def moved(bm, x, y, z, ry): # turned round y, then moved
    for v in bm.verts: a, b, c = v.co; v.co = Vector((x + a * cos(ry) + c * sin(ry), y + b, z - a * sin(ry) + c * cos(ry)))
    return bm
def flap(K): # the bulge of the bonnet, origin at its hinge: it opens by turning up round z, its back open on the trumpets
    y0 = TOP(HINGE); up = keyed((1.55, .012), (1.42, .055), (1.2, .09), (.62, .105))
    skinned(K, [(x - HINGE, (lambda t, h, w: [(.05, t - .01), (w, t - .01), (w + .012, t + h * .3), (w - .03, t + h * .9), (.34, t + h), (.11, t + h + .004)])(TOP(x) - y0, up(x), .4 + (1.55 - x) * .03)) for x in (1.55, 1.42, 1.2, .9, .62)], lambda c, x: 'dark' if c < 1 else 'stripe' if c == 4 else 'paint', ('paint', 'dark'))
def panes(K): # the glass, one sheet a window
    K.sheet('glass', [(.48, .94, -.68), (.48, .94, .68), (-.1, 1.25, .49), (-.1, 1.25, -.49)], 1)
    K.sheet('glass', [(-.77, 1.3, -.45), (-.77, 1.3, .45), (-1.72, .985, .5), (-1.72, .985, -.5)], 1)
def annulus(a, b, z, n, s): bm = bmesh.new(); A, B = ([bm.verts.new((cos(i / n * TAU) * r, sin(i / n * TAU) * r, z)) for i in range(n)] for r in (a, b)); [bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n])[::s]) for i in range(n)]; return bm # a flat ring seen from the side s
def wheel70(K, n=20): # radius 0.34, 0.24 wide, axle along z, alike from both sides: fat tyre with a thin white line, five-spoked magnesium rim
    P = [(.225, -.1), (.315, -.12), (.34, -.085), (.34, .085), (.315, .12), (.225, .1)]
    bm = bmesh.new(); R = [[bm.verts.new((cos(i / n * TAU) * r, sin(i / n * TAU) * r, d)) for i in range(n)] for r, d in P]; [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for a, b in zip(R, R[1:] + R[:1]) for i in range(n)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); K('tyre', bm)
    K('dark', extrude('z', disc(.21, n=12), -.05, .05))
    for s in PM:
        K('whiteline', annulus(.266, .29, s * .121, n, s)); K('chrome', ring(.235, .035, .03, n, s * .1), extrude('z', disc(.055, n=8), min(s * .04, s * .11), max(s * .04, s * .11)))
        K('mag', [bar((cos(a) * .04, sin(a) * .04, s * .085), (cos(a) * .212, sin(a) * .212, s * .095), .085, .03, w2=.06) for a in [i / 5 * TAU for i in range(5)]])
def driver(K): # the bust of the driver, origin at the foot of his neck: open white helmet
    K('suit', blob(.16, (.75, 1.45, .8), (-.02, -.06, 0)), [hose([(0, -.03, s * .19), (.2, -.1, s * .24), (.46, .05, s * .13)], [.065, .055, .045], 6, 3) for s in PM])
    K('skin', blob(.1, (.95, .9, 1.1), (.035, .14, 0), sub=2)); K('helmet', turned([(.11, .06), (.145, .11), (.152, .18), (.13, .26), (.07, .305), (0, .315)], 12, -.025)); K('dark', extrude('x', [(-.085, .125), (.085, .125), (.085, .175), (-.085, .175)], .1, .135, bev=.01)); K('helmetband', turned([(.154, .175), (.156, .19), (.154, .205)], 12, -.025))

PARTS = dict(body=body, flap=flap, panes=panes, wheel=wheel70, driver=driver)
export({n: model(f) for n, f in PARTS.items()}, 'speedland_vehicle', air={'flap', 'panes', 'wheel', 'driver'})
