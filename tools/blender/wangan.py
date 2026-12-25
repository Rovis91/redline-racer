# The sculpted shapes of "wangan": ships, boats, port vehicles, trucks and cars, bridge pylon, lighthouse, trees, people. The straight things (cranes, gantries, containers, buildings) are in code: shapes-wangan-port.js, shapes-wangan-ville.js.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/wangan.py -- src/maps/wangan/shapes-wangan-blender.js
# Written in the axes of the game: X forward, Y up, Z to the right.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

G = lambda x, y, z: (x, -z, y) # game axes -> Blender axes
def bx(w, h, d, x, y, z): return box(w, d, h, G(x, y, z)) # same order as the assemblies of shapes.js: size along X, Y, Z, then the centre
def rod(a, b, r0, r1=None, n=5): return tube(G(*a), G(*b), r0, r0 if r1 is None else r1, n)
def wh(x, y, z, r, w, n=10): return wheel(x, -z, y, r, w, n)
def lump(r, scale, at, amp=0, freq=1, seed=0, sub=2): return ball(r, (scale[0], scale[2], scale[1]), G(*at), amp, freq, seed, sub)
def solid(*bms): return bake(obj(join(list(bms))), ('TRIANGULATE', {}))
def loft(rings, closed=True, caps=True): # skin over rings of as many points each
    bm = bmesh.new(); L = [[bm.verts.new(G(*p)) for p in r] for r in rings]; n = len(rings[0])
    for a, b in zip(L, L[1:]):
        for i in range(n if closed else n - 1): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    if caps: bm.faces.new(L[0]); bm.faces.new(list(reversed(L[-1])))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def prof(P, w0, w1, y0=None, y1=None): # a side profile (x, y) extruded across Z, half-width w0 at its lowest point, w1 at its highest
    lo = min(p[1] for p in P) if y0 is None else y0; hi = max(p[1] for p in P) if y1 is None else y1
    return loft([[(x, y, s * (w0 + (w1 - w0) * max(0, min(1, (y - lo) / (hi - lo))))) for x, y in P] for s in (-1, 1)])
def pane(*P): bm = bmesh.new(); bm.faces.new([bm.verts.new(G(*p)) for p in P]); return bm
def hull(ST, belts): # ST = stations (x, half-width at the deck, half-width at the waterline, deck height, bottom); belts = heights of the ring as a share between the bottom and the deck
    rings = []
    for x, wd, wl, yd, yb in ST:
        half = [(0, yb), (wl * .8, yb), (wl, 0 if yb < 0 else yb + (yd - yb) * .2)] + [(wl + (wd - wl) * t ** 1.6, yd * t) for t in belts] + [(wd, yd)]
        rings.append([(x + (y - yd) * RAKE(x) , y, z) for z, y in half] + [(x + (y - yd) * RAKE(x), y, -z) for z, y in reversed(half[1:])])
    return rings
RAKE = lambda x: 0
def split(bm, y): # cuts a volume at height y: [below, above]
    out = []
    for up in (False, True):
        b = bm.copy(); g = bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, 0, y), plane_no=(0, 0, 1), clear_inner=up, clear_outer=not up); out.append(bake(obj(b), ('TRIANGULATE', {})))
    bm.free(); return out

def ship(): # container ship or bulk carrier, 120 m long and 26 m wide before the stretch (SHAPES.navireWangan lengthens its middle), origin at the waterline, bow towards +X: flared bow, bulb, transom, forecastle, aft castle with bridge wings, funnel
    global RAKE; RAKE = lambda x: .55 * max(0, (x - 40) / 20) # the stem leans forward
    ST = [(-60, 11.5, 8, 10, -.5), (-54, 13, 11.5, 10, -2.5), (-40, 13, 13, 10, -3), (24, 13, 13, 10, -3), (38, 12.8, 10.5, 10.8, -3), (48, 11, 6, 12.4, -3), (55, 7.4, 2.4, 13.4, -3), (60, .5, .2, 14, -2.6)]
    low, up = split(loft(hull(ST, (.45,))), 1.1)
    gear = [bx(1, 11, 1, 50, 18, 0), rod((50, 21, 0), (55, 14, 0), .18), bx(5, 1.6, 1.4, 51, 13.6, 4), bx(5, 1.6, 1.4, 51, 13.6, -4), bx(1.2, 3.4, 22, 43.5, 13.4, 0)] # foremast, windlasses, breakwater
    house = [bx(13, 20, 22, -46, 20, 0), bx(9, 3.2, 20, -46, 31.6, 0), bx(4.6, 1.3, 33, -42.6, 30.6, 0), bx(2.4, 1.2, 33.4, -42.6, 29.4, 0), bx(1, 9, 1, -46, 37, 0), bx(1, .5, 8, -46, 39, 0), bx(3, .4, .5, -46, 36.4, 0)]
    stack = loft([[(x, y, z) for x, z in ((-58, -2.4), (-54.5, -3.2), (-51.6, -2.4), (-51.6, 2.4), (-54.5, 3.2), (-58, 2.4))] for y in (10, 35)]); pipe = [rod((-55.6, 34, z), (-56, 37.4, z), .7, .7, 6) for z in (-1.1, 1.1)]
    boats = [lump(1.5, (2.4, .9, .8), (-46, 17.5, s * 12.4), sub=1) for s in (-1, 1)]
    return [('keel', low), ('hull', up), ('house', bake(obj(join(house[:2])), ('BEVEL', dict(width=.5, segments=1, limit_method='ANGLE', angle_limit=.6)), ('TRIANGULATE', {}))), ('whiteN', solid(*house[2:], *gear)), ('chimney', solid(stack)), ('noir', solid(*pipe)), ('orange', solid(*boats)), ('pane', solid(bx(.3, 1.5, 19, -41.4, 32, 0)))]
def ferry(): # night ferry: a tall stepped house along the whole hull, rounded forward, funnel aft, lifeboats; same frame and same stretch as the ship
    global RAKE; RAKE = lambda x: .5 * max(0, (x - 40) / 20)
    ST = [(-60, 11, 10, 9, -.5), (-52, 13, 12, 9, -2.6), (22, 13, 13, 9, -2.6), (40, 12, 9.5, 9.6, -2.6), (52, 8.4, 4, 10.6, -2.6), (60, .5, .2, 11.4, -2.4)]
    low, up = split(loft(hull(ST, (.5,))), 1); deck = lambda y0, y1, x0, x1, w, nose: loft([[(x0, y, -w), (x1, y, -w), (x1 + nose, y, -w * .5), (x1 + nose, y, w * .5), (x1, y, w), (x0, y, w)] for y, nose in ((y0, nose), (y1, nose * .75))])
    top = [deck(9, 17.4, -55, 34, 12.4, 9), deck(17.4, 23, -50, 26, 11.4, 7), deck(23, 25.8, -20, 22, 10, 5)]
    stack = loft([[(x + (y - 23) * .12, y, z) for x, z in ((-46, -2), (-40, -2.8), (-35, -2), (-35, 2), (-40, 2.8), (-46, 2))] for y in (22, 33)])
    boats = [lump(1.5, (2.8, .9, .8), (x, 18.7, s * 12.2), sub=1) for s in (-1, 1) for x in (-28, -16, 8, 18)]
    return [('keel', low), ('hull', up), ('house', solid(*top)), ('whiteN', solid(bx(.8, 9, .8, 8, 30, 0), bx(.8, .5, 6, 8, 31, 0))), ('chimney', solid(stack)), ('orange', solid(*boats)), ('pane', solid(bx(.4, 1.3, 13, 26.2, 24.6, 0)))]
def tug(): # harbour tug, 30 m: high bow, tyres along the side, wheelhouse glazed all round, twin funnels, towing winch
    global RAKE; RAKE = lambda x: .35 * max(0, (x - 6) / 8)
    ST = [(-15, 4, 3, 2.4, -.8), (-11, 5, 4.6, 2.3, -1.8), (3, 5, 5, 2.7, -2), (10, 4.2, 3.2, 3.9, -2), (15, 1, .5, 4.8, -1.5)]
    low, up = split(loft(hull(ST, (.5,))), .5); tyres = [rod((x, 1.7 + max(0, x) * .1, s * (5.0 - max(0, x - 4) * .12)), (x, 1.7 + max(0, x) * .1, s * (5.5 - max(0, x - 4) * .12)), .75, .75, 8) for x in (-10, -6, -2, 2, 6) for s in (-1, 1)]
    house = loft([[(-3, y, -w), (6, y, -w), (8, y, -w * .5), (8, y, w * .5), (6, y, w), (-3, y, w)] for y, w in ((2.2, 3.4), (5.4, 3.2))]); wheelH = loft([[(1, y, -w), (4.4, y, -w), (6, y, -w * .5), (6, y, w * .5), (4.4, y, w), (1, y, w)] for y, w in ((5.4, 2.4), (6.2, 2.5))]); glass = loft([[(1.1, y, -w), (4.4, y, -w), (5.9, y, -w * .5), (5.9, y, w * .5), (4.4, y, w), (1.1, y, w)] for y, w in ((6.2, 2.4), (7.7, 2.7))]); roof = loft([[(.6, y, -3), (4.6, y, -3), (6.6, y, -1.5), (6.6, y, 1.5), (4.6, y, 3), (.6, y, 3)] for y in (7.7, 8)])
    return [('keel', low), ('hull', up), ('house', solid(house)), ('whiteN', solid(wheelH, roof, rod((2.6, 8, 0), (2.4, 13, 0), .22, .12), bx(.2, .2, 3, 2.5, 11, 0))), ('pane', solid(glass)), ('chimney', solid(*[rod((-1.6, 5.2, s * 2), (-2, 9, s * 2), .7, .6, 7) for s in (-1, 1)])), ('noir', solid(*tyres, rod((-7, 3.2, -1.4), (-7, 3.2, 1.4), .8, .8, 8), lump(1, (1.4, 1.2, 1.9), (14.6, 3.6, 0), sub=1)))]
def yacht(): # 42 m motor yacht, origin at the waterline, bow towards +X: raked stem, three set-back decks, long tinted windows, flybridge, radar arch, bathing platform
    global RAKE; RAKE = lambda x: .9 * max(0, (x - 8) / 13)
    ST = [(-21, 3.9, 3.4, 2.4, -.6), (-14, 4.2, 4, 2.4, -1.1), (4, 4.2, 4.1, 2.7, -1.2), (12, 3.6, 2.8, 3.2, -1.2), (18, 2, .9, 3.8, -1), (23.4, .15, .1, 4.4, -.3)]
    low, up = split(loft(hull(ST, (.55,))), .35)
    def tier(x0, x1, y0, y1, w, lean0, lean1): # a deck house: sloped front and back, narrower at the top, rounded at its front corners
        return loft([[(x0 + a, y, -k), (x1 - b - 2, y, -k), (x1 - b, y, -k * .55), (x1 - b, y, k * .55), (x1 - b - 2, y, k), (x0 + a, y, k)] for y, a, b, k in ((y0, 0, 0, w), (y1, lean0, lean1, w * .93))])
    shell = [tier(-9, 14, 2.4, 5.1, 3.6, -1.6, 2.6), tier(-8, 8.5, 5.3, 7.5, 3, -1.4, 2.4), tier(-3, 1.5, 7.5, 9, 2.2, .8, 1.6)]
    slab = [loft([[(-15, y, -3.9), (9.5, y, -3.6), (11, y, -1.8), (11, y, 1.8), (9.5, y, 3.6), (-15, y, 3.9)] for y in (5.05, 5.35)]), loft([[(-13, y, -3.2), (4.5, y, -3), (6, y, -1.5), (6, y, 1.5), (4.5, y, 3), (-13, y, 3.2)] for y in (7.4, 7.65)])]
    rail = [r for s in (-1, 1) for r in (rod((-20.5, 3.3, s * 3.8), (-9, 3.3, s * 4), .06, .06, 4), rod((-14.6, 6.2, s * 3.7), (-8, 6.2, s * 3.6), .06, .06, 4), rod((-12.6, 8.5, s * 3), (-3, 8.5, s * 3), .06, .06, 4), rod((9, 3.9, s * 3.9), (20, 4.9, s * 1.5), .06, .06, 4), rod((-13.6, 2.4, s * 3.6), (-14, 5.1, s * 3.6), .16, .16, 5), rod((-11.6, 5.3, s * 2.9), (-12, 7.5, s * 2.9), .14, .14, 5))]
    arch = [rod((-3.4, 7.6, s * 2.6), (-5, 10.8, s * 1.7), .3, .22, 5) for s in (-1, 1)] + [bx(1.4, .3, 4, -5, 10.9, 0), lump(.7, (1, .8, 1), (-5, 11.6, 0), sub=1), rod((-5, 11, 0), (-5.4, 14, 0), .1, .05, 4)]
    band = lambda x0, x1, y0, y1, w, a, b: [t for s in (-1, 1) for t in [pane(*[(x, y, s * (w * (1 - .07 * (y - W0) / WH) + .05)) for x, y in ([(x0, y0), (x1, y0), (x1 - b, y1), (x0 + a, y1)][::s])])]]
    W0, WH = 2.4, 2.7; glass = band(-8.4, 11.6, 3.3, 4.6, 3.6, .3, 1.8); W0, WH = 5.3, 2.2; glass += band(-7, 6, 5.9, 7, 3, .3, 1.4)
    glass += [pane((13.12, 3.4, 1.8), (13.12, 3.4, -1.8), (11.86, 4.7, -1.75), (11.86, 4.7, 1.75)), pane((7.9, 5.9, 1.5), (7.9, 5.9, -1.5), (6.6, 7.1, -1.45), (6.6, 7.1, 1.45))]
    return [('keel', low), ('hull', up), ('whiteN', solid(*shell, *slab, *arch)), ('steelMat', solid(*rail)), ('bridge', solid(bx(12, .12, 7.6, -14.6, 2.46, 0), bx(2, .3, 7, -21.8, .7, 0), bx(5, .5, .7, -17, 2.8, 3), bx(1, .5, 5, -19.4, 2.8, 0))), ('portholes', solid(*glass))]
def boatHull(ST, belts=(.5,)): return loft(hull(ST, belts))
def sail(lo): # cruising sloop, 10 m, origin at the waterline, bow towards +X: sheer, coachroof, cockpit, boom with its furled sail, stays
    global RAKE; RAKE = lambda x: .8 * max(0, x / 5)
    ST = [(-4.6, 1.2, .8, .95, -.1), (-2, 1.65, 1.35, .9, -.45), (1.2, 1.5, 1.1, 1.0, -.45), (3.6, .8, .4, 1.2, -.3), (5.2, .06, .03, 1.38, .1)]
    if lo: ST = [ST[0], ST[2], ST[4]]
    top = [prof([(-1.4, .9), (2.7, 1.0), (1.8, 1.45), (-1.2, 1.5)], .95, .72)]; P = [('hull', solid(boatHull(ST, () if lo else (.5,)))), ('whiteN', solid(*top))]
    rig = [rod((.7, 1, 0), (.7, 13.4, 0), .1, .07, 3 if lo else 5), rod((.6, 2.2, 0), (-3.4, 2.1, 0), .07, .07, 3)]
    if not lo: rig += [rod((.7, 13.2, 0), (5.1, 1.4, 0), .035, .035, 3), rod((.7, 13.2, 0), (-4.6, 1.0, 0), .035, .035, 3), rod((.7, 8, -.9), (.7, 8, .9), .05, .05, 3), rod((.7, 13, 0), (.7, 1, 1.4), .03, .03, 3), rod((.7, 13, 0), (.7, 1, -1.4), .03, .03, 3), rod((-4.3, 1.7, -1.1), (-4.3, 1.7, 1.1), .05, .05, 3)]
    P += [('mat', solid(*rig)), ('veil', solid(lump(.24, (8, .9, .9), (-1.5, 2.36, 0), .2, 1.4, 3, 1)))]
    if not lo: P += [('bridge', solid(bx(2.3, .1, 1.9, -2.9, .82, 0))), ('portholes', solid(*[pane(*[(x, y, s * z) for x, y, z in [(-.9, 1.1, .93), (1.7, 1.15, .91), (1.4, 1.35, .82), (-.8, 1.35, .82)][::s]]) for s in (-1, 1)]))]
    return P
def motor(lo): # sport cruiser, 10 m: high flared bow, raked windscreen, hard top on its arch, stern bench
    global RAKE; RAKE = lambda x: .9 * max(0, x / 5)
    ST = [(-5, 1.55, 1.4, 1.1, -.2), (-1, 1.7, 1.45, 1.25, -.4), (2.4, 1.35, .8, 1.5, -.35), (5, .08, .04, 1.8, .2)]
    if lo: ST = [ST[0], ST[1], ST[3]]
    P = [('hull', solid(boatHull(ST, () if lo else (.5,)))), ('whiteN', solid(prof([(-1.2, 1.2), (3.2, 1.5), (1.4, 1.95), (-1.2, 1.9)], 1.25, 1.0), loft([[(-2.6, y, -1.15), (.5, y, -1.1), (1, y, -.6), (1, y, .6), (.5, y, 1.1), (-2.6, y, 1.15)] for y in (2.75, 2.87)])))]
    P += [('portholes', solid(prof([(-1.1, 1.9), (1.7, 1.92), (.7, 2.75), (-1.1, 2.75)], 1.05, .95)))]
    if not lo: P += [('mat', solid(*[rod((-2.8, 1.2, s * 1.3), (-2, 2.8, s * 1.1), .09, .07, 4) for s in (-1, 1)], rod((-1.4, 2.8, 0), (-1.6, 4.3, 0), .05, .03, 4), *[rod((1.6, 2.05, s * 1.4), (4.9, 2.35, s * .25), .035, .035, 3) for s in (-1, 1)])), ('bridge', solid(bx(2.6, .1, 2.6, -3.5, 1.1, 0))), ('veil', solid(bx(.7, .5, 2.4, -4.4, 1.35, 0)))]
    return P

def car(): # a five-door hatchback, 4.1 m, nose towards +X
    body = bevel(prof([(-2.02, .3), (1.98, .28), (2.06, .5), (1.98, .74), (1.2, .92), (-1.98, .96), (-2.06, .7)], .84, .8), .07); cab = bevel(prof([(-1.95, .93), (1.22, .9), (.42, 1.42), (-1.5, 1.46)], .79, .6), .06)
    glass = [prof([(-1.3, .98), (-.28, .98), (-.28, 1.34), (-1.12, 1.36)], .787, .655, .93, 1.46), prof([(-.18, .98), (.92, .98), (.4, 1.32), (-.18, 1.34)], .787, .655, .93, 1.46), pane((1.2, .955, .68), (1.2, .955, -.68), (.56, 1.37, -.57), (.56, 1.37, .57)), pane((-1.93, 1.03, -.66), (-1.93, 1.03, .66), (-1.6, 1.4, .57), (-1.6, 1.4, -.57))]
    dark = [wh(x, .3, s * .74, .3, .2, 8) for x in (-1.28, 1.3) for s in (-1, 1)] + [bx(.1, .18, 1.5, 2.02, .4, 0), bx(.1, .16, 1.5, -2.03, .38, 0)]
    return [('carBody', body), ('carBody', cab), ('pane', solid(*glass)), ('noir', solid(*dark)), ('jante', solid(*[pane(*[(x + math.cos(a) * .17, .3 + math.sin(a) * .17, s * .855) for a in [math.pi / 3 * i * s for i in range(6)]]) for x in (-1.28, 1.3) for s in (-1, 1)])), ('lightRed', solid(*[bx(.06, .2, .26, -2.04, .8, s * .62) for s in (-1, 1)])), ('lightWhite', solid(*[bx(.1, .14, .36, 2.0, .66, s * .58) for s in (-1, 1)]))]
def tractor(): # cab-over tractor unit, nose towards +X, front at 6.2 (same place as SHAPES.tractor): sloped screen, roof deflector, side skirts, tanks
    cab = bevel(prof([(3.75, 1.2), (6.12, 1.2), (6.2, 2.3), (5.92, 3.55), (5.6, 3.85), (3.75, 3.95)], 1.22, 1.14), .1); fairing = bevel(prof([(3.8, 3.9), (5.5, 3.84), (4.5, 4.55), (3.8, 4.6)], 1.08, .95), .06)
    glass = [pane((6.21, 2.38, 1.08), (6.21, 2.38, -1.08), (5.96, 3.48, -1.02), (5.96, 3.48, 1.02))] + [pane(*[(x, y, s * z) for x, y, z in [(4.7, 2.45, 1.205), (6.0, 2.45, 1.205), (5.75, 3.35, 1.18), (4.7, 3.35, 1.18)][::s]]) for s in (-1, 1)]
    dark = [bx(5.2, .4, 1.1, 3.6, .95, 0), bx(.5, .5, 2.42, 6.0, .75, 0), bx(1.9, .12, 2.3, 1.7, 1.12, 0)] + [wh(x, .5, s * 1.03, 0.5, .34, 9) for x in (5.25, 2.25, 1.0) for s in (-1, 1)] + [rod((2.7, .8, s * 1.0), (4.2, .8, s * 1.0), .34, .34, 8) for s in (-1, 1)] + [bx(.12, .7, .3, 6.05, 3, s * 1.42) for s in (-1, 1)] + [rod((3.6, 1.2, 1.05), (3.6, 4.3, 1.05), .09, .09, 6)]
    return [('cabin', cab), ('cabin', fairing), ('pane', solid(*glass)), ('noir', solid(*dark)), ('radiator', solid(bx(.08, .85, 1.7, 6.17, 1.72, 0))), ('jante', solid(*[pane(*[(x + math.cos(a) * .28, .5 + math.sin(a) * .28, s * 1.215) for a in [math.pi / 3 * i * s for i in range(6)]]) for x in (5.25, 2.25, 1.0) for s in (-1, 1)])), ('headlight', solid(*[bx(.1, .24, .42, 6.22, 1.12, s * .88) for s in (-1, 1)])), ('lightOrange', solid(*[bx(.1, .1, .22, 5.72, 3.92, z) for z in (-.9, -.3, .3, .9)]))]
def forklift(): # 2.5 t forklift, mast towards +X: rounded counterweight, overhead guard, two-stage mast, driver's seat and wheel
    body = bevel(join([prof([(-1.05, .32), (.72, .3), (.72, .72), (.2, .95), (-1.0, 1.02)], .56, .54)]), .05); weight = bevel(prof([(-1.48, .34), (-.95, .34), (-.95, 1.1), (-1.36, 1.06), (-1.5, .8)], .56, .5), .08)
    guard = [rod((.62, .7, s * .5), (.28, 2.1, s * .46), .045, .045, 4) for s in (-1, 1)] + [rod((-1.02, 1.0, s * .5), (-.72, 2.1, s * .46), .045, .045, 4) for s in (-1, 1)] + [bx(1.1, .07, 1.0, -.22, 2.13, 0)]
    mast = [bx(.12, 2.9, .1, .98, 1.55, s * .32) for s in (-1, 1)] + [bx(.08, 2.6, .08, 1.06, 1.6, s * .22) for s in (-1, 1)] + [bx(.1, .1, .8, 1.0, y, 0) for y in (.4, 1.8, 2.95)] + [bx(.08, .5, .95, 1.14, .5, 0)] + [bx(1.1, .05, .12, 1.72, .16, s * .26) for s in (-1, 1)]
    dark = [wh(.6, .34, s * .52, .34, .24, 10) for s in (-1, 1)] + [wh(-.98, .27, s * .48, .27, .2, 10) for s in (-1, 1)] + [bx(.5, .14, .5, -.4, 1.1, 0), bx(.12, .5, .5, -.66, 1.38, 0), rod((.42, .95, 0), (.2, 1.32, 0), .03, .03, 4), rod((.16, 1.32, 0), (.22, 1.38, 0), .17, .17, 8)]
    return [('carBody', body), ('counterweight', weight), ('carBody', solid(*guard)), ('steelMat', solid(*mast)), ('noir', solid(*dark)), ('blinker', solid(bx(.14, .14, .14, -.6, 2.24, .3)))]
def stacker(): # reach stacker, boom towards +X, carrying nothing: the placement hangs a container under its spreader (at x 7.4, y 5.2)
    body = bevel(prof([(-4.4, 1.0), (3.0, .9), (3.1, 1.7), (.6, 2.0), (-3.0, 2.3), (-4.5, 2.1)], 1.55, 1.45), .1); cab = bevel(prof([(-1.3, 2.0), (.9, 2.0), (.5, 3.7), (-1.1, 3.8)], .85, .72), .06)
    boom = [loft([[(-3.4, y, z) for y, z in ((3.4, -.5), (4.3, -.5), (4.3, .5), (3.4, .5))], [(3.4, y, z) for y, z in ((6.1, -.45), (6.9, -.45), (6.9, .45), (6.1, .45))]]), loft([[(3, y, z) for y, z in ((6.0, -.32), (6.6, -.32), (6.6, .32), (6.0, .32))], [(7.6, y, z) for y, z in ((7.9, -.3), (8.4, -.3), (8.4, .3), (7.9, .3))]]), bx(1.2, 2.2, 1.6, -3.4, 3, 0), rod((1.6, 1.8, .7), (2.2, 6.1, .5), .17, .13, 6), rod((1.6, 1.8, -.7), (2.2, 6.1, -.5), .17, .13, 6)]
    spread = [bx(.9, 2.3, .9, 7.5, 7, 0), bx(1.6, .5, 1.6, 7.4, 5.9, 0), bx(.7, .45, 12, 7.4, 5.5, 0), *[bx(2.44, .35, .3, 7.4, 5.35, s * 5.9) for s in (-1, 1)]]
    dark = [wh(2.4, .85, s * 1.75, .85, 1.1, 12) for s in (-1, 1)] + [wh(-3.2, .75, s * 1.4, .75, .6, 12) for s in (-1, 1)]
    glass = [prof([(-1.0, 2.5), (.72, 2.5), (.5, 3.5), (-.9, 3.55)], .85, .76), pane((.86, 2.3, .72), (.86, 2.3, -.72), (.56, 3.6, -.64), (.56, 3.6, .64))]
    return [('structure', body), ('cabin', cab), ('structure', solid(*boom)), ('steelMat', solid(*spread)), ('noir', solid(*dark)), ('jante', solid(*[wh(2.4, .85, s * 2.31, .42, .05, 8) for s in (-1, 1)])), ('pane', solid(*glass)), ('blinker', solid(bx(.2, .2, .2, -.2, 3.9, .4)))]

def gondola(): # cabin of the big wheel, 2.6 m, hung from the origin: rounded cage, windows all round, seat line, roof cap and its hanger
    ring = lambda y, r: [(math.cos(a) * r * 1.12, y, math.sin(a) * r) for a in [math.pi / 4 * i + math.pi / 8 for i in range(8)]]
    return [('cabine', solid(loft([ring(-3.5, .85), ring(-3.2, 1.35), ring(-2.35, 1.5)]), loft([ring(-1.2, 1.42), ring(-.95, 1.5), ring(-.55, .8)]), rod((0, -.6, -.2), (0, .1, -.2), .1, .1, 4), rod((0, -.6, .2), (0, .1, .2), .1, .1, 4), *[rod(ring(-2.4, 1.45)[i], ring(-1.15, 1.4)[i], .07, .07, 3) for i in (0, 2, 4, 6)])), ('vitre', solid(loft([ring(-2.35, 1.4), ring(-1.2, 1.36)])))]
def pylon(): # H pylon of the cable-stayed bridge, 96 m, origin at the foot; the deck passes at 46 m between legs 23 m apart (clear 20 m), which lean in above it: shaped shafts on caissons, two portal beams, crown
    P = []; leg = lambda s: [(0, 13.6, 4.2, 6), (6, 13.2, 3.6, 5.2), (38, 11.8, 3, 4.2), (50, 11.6, 3, 4), (80, 9.2, 2.4, 3.4), (92, 8.4, 2.6, 3.6), (96, 8.2, 1.6, 2.4)]
    for s in (-1, 1): P.append(loft([[(s * x + a * w / 2, y, b * d / 2) for a, b in ((-1, -.55), (-.55, -1), (.55, -1), (1, -.55), (1, .55), (.55, 1), (-.55, 1), (-1, .55))] for y, x, w, d in leg(s)]))
    arch = lambda y0, y1, x, dy, d: loft([[(a * x, y0 - dy * a * a, -d), (a * x, y1, -d), (a * x, y1, d), (a * x, y0 - dy * a * a, d)] for a in (-1, -.6, 0, .6, 1)])
    P += [arch(38.5, 42, 11.5, 2.5, 1.5), arch(82, 86, 8.6, 4, 1.3), arch(66, 68, 10, 2, .9)]
    foot = [bevel(bx(9, 15, 14, s * 13.4, 15, 0), .8) for s in (-1, 1)] + [solid(bx(20, 5, 9, 0, 18, 0))]
    return [('concretePart', solid(*P)), *[('quay', f) for f in foot], ('lampObj', solid(*[bx(.9, .5, .7, s * 9.4, 49, z * 2.6) for s in (-1, 1) for z in (-1, 1)]))]
def lighthouse(): # 31 m, origin at the foot: stepped base, tapering round tower in red and white bands, corbelled gallery with its rail, lantern, dome; the keeper's cottage at its side
    N12 = [math.pi / 6 * i for i in range(12)]; ring = lambda y, r: [(math.cos(a) * r, y, math.sin(a) * r) for a in N12]; R = lambda y: 3 - 1.35 * (y - 2) / 23
    P = [('concretePart', solid(loft([ring(-1.5, 5), ring(1.1, 4.8)]), loft([ring(1.1, 4), ring(2, 3.9)]), loft([ring(24.6, 1.7), ring(25.6, 2.7), ring(26.1, 2.7)])))]
    for c, bands in (('whiteN', ((2, 6.6), (11.2, 15.8), (20.4, 24.8))), ('redTone', ((6.6, 11.2), (15.8, 20.4)))): P.append((c, solid(*[loft([ring(a, R(a)), ring(b, R(b))]) for a, b in bands])))
    P.append(('steelMat', solid(*[rod((math.cos(a) * 2.55, 26.1, math.sin(a) * 2.55), (math.cos(a) * 2.55, 27.2, math.sin(a) * 2.55), .06, .06, 3) for a in N12], *[rod(ring(y, 2.55)[i], ring(y, 2.55)[(i + 1) % 12], .06, .06, 3) for y in (27.2,) for i in range(12)], *[rod(ring(26.4, 1.35)[i], ring(28.9, 1.35)[i], .07, .07, 3) for i in range(0, 12, 2)], rod((0, 30.4, 0), (0, 32.4, 0), .08, .05, 4))))
    P += [('lampObj', solid(loft([ring(26.5, 1.1), ring(28.8, 1.1)]))), ('redTone', solid(loft([ring(28.8, 1.8), ring(29.2, 1.7), ring(30.1, .9), ring(30.5, .15)]))), ('noir', solid(bx(.3, 2.2, 1, 3.05, 3.1, 0), *[bx(.3, 1, .6, R(y) - .03, y, 0) for y in (9, 14, 19)]))]
    return P + [('whiteN', solid(bx(6, 3, 5, -7.5, 2, 0))), ('redTone', solid(loft([[(x, 3.4, -3), (x, 5.2, 0), (x, 3.4, 3)] for x in (-10.8, -4.2)]))), ('pane', solid(*[bx(1.1, 1.2, .1, x, 2.4, s * 2.52) for x in (-9, -6) for s in (-1, 1)]))]
def palm(): # 9.5 m: leaning ringed trunk, eleven fronds folded along their rib, each bent down
    pts = [(0, -.4, 0), (.25, 3, .05), (.7, 6, .1), (1.3, 8.8, .1)]; T = loft([[(x + math.cos(a) * r, y, z + math.sin(a) * r) for a in [math.pi / 3 * i for i in range(6)]] for (x, y, z), r in zip(pts, (.42, .27, .22, .26))]); L = []
    for i in range(11):
        a = i * 2.4; k = .55 if i % 3 == 0 else -.05; d = (math.cos(a), math.sin(a)); path = [(0, 0, .12), (1.4, .75 + k * .8, .5), (2.8, .45 + k * 1.2, .6), (4.1, -1.0 + k * 1.4, .1)]
        L.append(loft([[(1.3 + d[0] * r - d[1] * w, 8.8 + y - w * .55, .1 + d[1] * r + d[0] * w), (1.3 + d[0] * r, 8.8 + y, .1 + d[1] * r), (1.3 + d[0] * r + d[1] * w, 8.8 + y - w * .55, .1 + d[1] * r - d[0] * w)] for r, y, w in path], False, False))
    return [('trunk', solid(T)), ('frond', solid(*L))]
def tree(seed, lobes): # street tree, about 7 m: straight trunk, three limbs, faceted masses
    rnd = random.Random(seed); wood = [rod((0, -.3, 0), (.05, 2.6, 0), .19, .14, 6)] + [rod((.05, 2.4, 0), at, .1, .05, 4) for r, at in lobes]
    return [('trunk', solid(*wood)), ('leaf', fuse([lump(r, (1.05, .85, 1.05), at, .4, 1.3, seed + i * 5) for i, (r, at) in enumerate(lobes)], .2, 130))]
def light(pose): # the islander of the kit with fewer faces: seen from 15 m at least, at night
    return [(z, bake(o, ('DECIMATE', dict(ratio=.42 if z in ('pantalon', 'chemise', 'peau') else 1)))) for z, o in person(pose) if z != 'chaume' and z != 'noir']

SETS = {'ship': ship(), 'ferry': ferry(), 'tug': tug(), 'yacht': yacht(), 'sail0': sail(0), 'sail1': sail(1), 'motor0': motor(0), 'motor1': motor(1), 'car': car(), 'tractor': tractor(), 'forklift': forklift(), 'stacker': stacker(), 'gondola': gondola(), 'pylon': pylon(),
    'lighthouse': lighthouse(), 'palm': palm(), 'tree0': tree(3, [(1.35, (.2, 5.9, .1)), (1.2, (1.7, 4.5, .7)), (1.15, (-1.5, 4.7, -.8)), (1, (-.3, 3.9, 1.5)), (.9, (.7, 4.1, -1.6))]), 'person0': light(0), 'person2': light(2), 'rock0': [('roche', outcrop(3, [(1, (1.3, 1, 1), (0, 0, .45), 16)]))]}
export(SETS, 'wangan')
