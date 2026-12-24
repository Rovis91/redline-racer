# The sculpted shapes of "volcan": rocks, sea stacks, the arch, the needle, a spatter cone, sheep, ponies, sea birds, people, boats, the vehicles of the farms and of the expedition, scrub. What is straight or repeated (houses, basalt columns, ledges, racks, masts, walls) is in code: shapes-volcan-*.js.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/volcan.py -- src/maps/volcan/shapes-volcan-blender.js
# Written in the axes of the game: X forward (nose, bow, face), Y up, Z to the right. The zones are the tints of shapes-volcan-atelier.js; a placement may repaint `hull` and `coat`.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

G = lambda x, y, z: (x, -z, y) # game axes -> Blender axes
def bx(w, h, d, x, y, z): return box(w, d, h, G(x, y, z))
def rod(a, b, r0, r1=None, n=5): return tube(G(*a), G(*b), r0, r0 if r1 is None else r1, n)
def lump(r, scale, at, amp=0, freq=1, seed=0, sub=2): return ball(r, (scale[0], scale[2], scale[1]), G(*at), amp, freq, seed, sub)
def solid(*bms): return bake(obj(join(list(bms))), ('TRIANGULATE', {}))
def soft(w, *bms): return bevel(join(list(bms)), w)
def loft(rings, caps=True): # skin over rings of as many points each
    bm = bmesh.new(); L = [[bm.verts.new(G(*p)) for p in r] for r in rings]; n = len(rings[0])
    for a, b in zip(L, L[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    if caps: bm.faces.new(L[0]); bm.faces.new(list(reversed(L[-1])))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def side(P, w0, w1): # a side profile (x, y) extruded across Z, half-width w0 at its lowest point, w1 at its highest
    lo = min(p[1] for p in P); hi = max(p[1] for p in P); return loft([[(x, y, s * (w0 + (w1 - w0) * (y - lo) / (hi - lo))) for x, y in P] for s in (-1, 1)])
def pane(*P): bm = bmesh.new(); bm.faces.new([bm.verts.new(G(*p)) for p in P]); return bm
def less(o, tris): return bake(o, ('DECIMATE', dict(ratio=min(1, tris / len(o.data.polygons)))), ('TRIANGULATE', {}))
rnd = random.Random(11)

def columns(R, seed, n, H, r=2.6, foot=-1): # a bundle of basalt prisms on a disc of radius R: H(distance to the axis as a share of R, angle) = their height
    q = random.Random(seed); out = []
    for k in range(n):
        t = math.sqrt((k + .5) / n); a = k * 2.39996; x, z = math.cos(a) * t * R, math.sin(a) * t * R; w = r * q.uniform(.85, 1.25); h = H(t, a) * q.uniform(.82, 1.08); tilt = q.uniform(-.25, .25)
        out.append(loft([[(x * (1.1 if y < 1 else 1) + math.cos(b + tilt) * w * e, y, z * (1.1 if y < 1 else 1) + math.sin(b + tilt) * w * e) for b in [j * math.tau / 6 for j in range(6)]] for y, e in ((foot, 1.12), (h - .5, 1), (h, .8))]))
    return out
def stack(seed, lean): # sea stack, 17 m in radius, 55 m high above the water: basalt columns rising to a broken top, turf on the highest ones, boulders at the foot
    H = lambda t, a: 55 * max(.12, (1 - t ** 1.7) * (1 + lean * math.cos(a - 1)) ** 1.2 * .95 + .05); q = random.Random(seed)
    rock = columns(15, seed, 11, H, 5.4); foot = [lump(q.uniform(3.4, 5.5), (1.2, .7, 1), (math.cos(a) * 17, .4, math.sin(a) * 17), .3, .3, seed + i, 1) for i, a in enumerate([k * 1.27 + q.uniform(-.2, .2) for k in range(3)])]
    for bm in rock + foot:
        for v in bm.verts: v.co.z = min(v.co.z, 55)
    top = [lump(3.4, (1.15, .32, 1.1), (x, y, z), .25, .5, seed, 1) for x, y, z in [(p[0], p[1], p[2]) for p in sorted(((sum(v.co.x for v in b.verts) / len(b.verts), max(v.co.z for v in b.verts), -sum(v.co.y for v in b.verts) / len(b.verts)) for b in rock), key=lambda p: -p[1])[:3]]]
    return [('rock', solid(*rock, *foot)), ('tuft', solid(*top))]
def arch(): # natural arch at the end of a headland, 64 m long, 36 m high: two piers of unequal size, a thick lintel, a needle standing clear of it
    body = [lump(1, (13, 20, 9.5), (-19, 12, 0), .18, .9, 2, 3), lump(1, (12, 8, 8), (-12, 27, 0), .15, .9, 5, 3), lump(1, (15, 6.5, 7.5), (4, 28.5, 0), .16, .9, 7, 3), lump(1, (8, 19, 7), (19, 12, 1), .2, 1, 9, 3), lump(1, (9, 5, 7), (17, 27, 0), .2, .9, 4, 3), rod((-20, -6, 0), (-19, 12, 0), 14, 11, 9), rod((22, -6, 1), (19, 12, 1), 9.5, 6.5, 8)]
    o = fuse(body, 1.5, 270); o2 = columns(4.5, 5, 4, lambda t, a: 22 * (1 - .6 * t), 2.6, -4)
    for b in o2:
        for v in b.verts: v.co.x += 37
    turf = [lump(1, (11, 1.5, 6), (-14, 33.6, 0), .2, .6, 3, 1), lump(1, (12, 1.2, 5), (6, 34, 0), .2, .6, 8, 1)]
    return [('rock', o), ('rock', solid(*o2)), ('tuft', solid(*turf))]
def needle(): # the volcanic plug, 105 m: ribs of columns from foot to crown, two shoulders and a lower spire leaning on it
    def spire(cx, cz, r, h, seed, n=12):
        q = random.Random(seed); rib = [1 + (.13 if k & 1 else -.1) + q.uniform(-.06, .06) for k in range(n)]
        prof = [(-10, 1.35), (.06, 1.12), (.2, .86), (.38, .74), (.42, .6), (.62, .5), (.66, .38), (.86, .25), (1, .05)]
        return loft([[(cx + (y if y > 0 else 0) * r * .25 + math.cos(k / n * math.tau) * r * e * rib[k] * q.uniform(.94, 1.06), (y * h * (1 + (.035 * math.sin(k * 1.9 + seed) if 0 < y < 1 else 0))) if y > 0 else y, cz + math.sin(k / n * math.tau) * r * e * rib[k]) for k in range(n)] for y, e in prof])
    return [('rock', solid(spire(0, 0, 24, 105, 3), spire(-19, 9, 13, 58, 8, 10), spire(15, -14, 10, 38, 5, 8)))]
def spatter(): # spatter cone, 12 m in radius, 16 m high: ragged lips, breached on one side
    n = 14; q = random.Random(4); R = [q.uniform(.86, 1.14) for _ in range(n)]; T = [.35 if k in (0, 1) else q.uniform(.78, 1.1) for k in range(n)]
    return [('scoria', solid(loft([[(math.cos(k / n * math.tau) * 12 * e * R[k], y * T[k] if y > 0 else y, math.sin(k / n * math.tau) * 12 * e * R[k]) for k in range(n)] for y, e in ((-4, 1.5), (4.5, .82), (10, .55), (16, .32), (12.5, .16))], False)))]

def sheep(pose): # Faroese-looking sheep, 1.15 m long, head to +X: a heavy ragged fleece, dark thin legs, a narrow face with ears; 0 looking up, 1 grazing, 2 lying
    y = -.42 if pose == 2 else 0; H = {0: (.68, 1.0), 1: (.74, .28), 2: (.62, .62)}[pose]; q = {0: .32, 1: -.1, 2: .3}[pose]
    fleece = [lump(.38, (1.35, .92, .85), (-.05, .72 + y, 0), .22, 5, 3, 2), lump(.25, (1, 1, .9), (.38, .78 + y + q * .25, 0), .2, 5, 6, 2)]
    head = loft([[(H[0] - .1 + x, H[1] + a + dy, s * w) for a, s in ((-.09, -1), (.09, -.8), (.09, .8), (-.09, 1))] for x, dy, w in ((0, .02, .1), (.12, .0, .09), (.28, -.08, .055))]); ears = [bx(.05, .05, .15, H[0] - .06, H[1] + .1, z * .14) for z in (-1, 1)]
    legs = [] if pose == 2 else [rod((x, .55, z * .15), (x + .02, 0, z * .15), .055, .04, 4) for x in (-.36, .3) for z in (-1, 1)]
    return [('fleece', less(solid(*fleece), 92)), ('bark', solid(head, *ears, *legs, *([rod((.5, .74, 0), (.72, .32, 0), .1, .08, 5)] if pose == 1 else [rod((.42, .8 + y, 0), (.62, H[1], 0), .1, .08, 5)])))]
def pony(pose): # small sturdy horse, 1.9 m long, 1.35 m at the withers, thick mane and tail; 0 head up, 1 grazing
    N = ((.66, 1.2, 0), (1.02, 1.66, 0), (1.3, 1.52, 0)) if pose == 0 else ((.66, 1.12, 0), (1.12, .72, 0), (1.3, .34, 0))
    body = [lump(.36, (1.7, 1, .86), (0, 1.0, 0), .05, 3, 1, 2), lump(.34, (.9, 1.08, .9), (.5, 1.04, 0), sub=2), lump(.36, (.9, 1.05, .95), (-.5, 1.05, 0), sub=2), rod(N[0], N[1], .27, .17, 7), rod(N[1], N[2], .15, .085, 6)]
    for x, k in ((.52, .06), (-.62, -.06)):
        for z in (-1, 1): body += [rod((x, .9, z * .19), (x - k, .46, z * .19), .13, .07, 6), rod((x - k, .46, z * .19), (x + k * z * .6, .03, z * .19), .065, .065, 5)]
    d = [N[1][i] - N[0][i] for i in range(3)]; mane = [lump(.15, (1.1, 1.1, .5), (N[0][0] + d[0] * t - .13 - (.1 if pose else 0), N[0][1] + d[1] * t + (.16 if pose else .1), .06 * (1 if k & 1 else -1)), .3, 6, k, 1) for k, t in enumerate((.1, .4, .7, 1))]
    tail = rod((-.86, 1.18, 0), (-1.02, .42, 0), .07, .13, 5); ears = [rod((N[1][0] - .02, N[1][1] + .1, z * .07), (N[1][0] - .02, N[1][1] + .27, z * .09), .045, .01, 3) for z in (-1, 1)]
    return [('coat', fuse(body, .05, 180)), ('mane', solid(*mane, tail)), ('coat', solid(*ears))]
def puffin(): # 0.3 m, drawn twice its size by the placement: black back, white front, orange feet and bill
    return [('dark', less(solid(lump(.1, (.95, 1.5, .95), (-.02, .17, 0), sub=2), lump(.065, (1, 1, .95), (.03, .35, 0), sub=2)), 60)), ('trim', solid(lump(.085, (.8, 1.35, .8), (.035, .16, 0), sub=1), lump(.052, (.8, .8, 1.15), (.055, .35, 0), sub=1))), ('orange', solid(loft([[(.08 + x, .34 + a, 0 + s) for a, s in ((-.03 * k, 0), (0, .014 * k), (.035 * k, 0), (0, -.014 * k))] for x, k in ((0, 1), (.075, .5))]), *[bx(.07, .02, .035, .04, .02, z * .04) for z in (-1, 1)]))]
def gull(): # gliding body, 0.62 m long, bill to +X; the wings are placed apart (they beat)
    return [('trim', less(solid(lump(.12, (2.1, .8, .85), (0, 0, 0), sub=2), lump(.075, (1.2, .95, .95), (.27, .05, 0), sub=2), loft([[(-.2, 0, -.06), (-.2, .04, 0), (-.2, 0, .06), (-.2, -.03, 0)], [(-.42, .01, -.1), (-.42, .025, 0), (-.42, .01, .1), (-.42, 0, 0)]])), 74)), ('yellow', solid(rod((.33, .04, 0), (.45, .01, 0), .028, .008, 4)))]

def folk(pose): # villager or scientist, 1.75 m, face to +X, in a padded coat and a wool hat. 0 standing, a hand on the hip; 1 walking; 2 waving; 3 crouching at work; 4 carrying a crate; 5 hauling on a rope
    cr = pose == 3; hip = .5 if cr else .86; y = hip - .86; lean = {1: .06, 3: .28, 4: -.03, 5: -.2}.get(pose, 0); S = 1.36 + y
    LEG = {1: [((0, hip, .1), (.24, .5, .11), (.2, .08, .11)), ((0, hip, -.1), (-.06, .48, -.11), (-.38, .14, -.11))], 3: [((0, hip, .12), (.4, .5, .16), (.34, .07, .17)), ((0, hip, -.12), (.14, .12, -.15), (-.28, .1, -.15))], 5: [((0, hip, .12), (.3, .52, .16), (.36, .07, .17)), ((0, hip, -.12), (.1, .5, -.15), (-.2, .07, -.16))]}.get(pose, [((0, hip, .1), (.02, .48, .13), (0, .07, .14)), ((0, hip, -.1), (.03, .48, -.12), (.01, .07, -.14))])
    A = lambda z, e, h: ((lean, S + .02, z * .23), e, h)
    ARM = {0: [A(1, (-.06, 1.14, .44), (.08, .98, .24)), A(-1, (.02, 1.1, -.32), (.06, .84, -.3))], 1: [A(1, (-.12, 1.12, .32), (-.06, .86, .36)), A(-1, (.2, 1.12, -.31), (.38, .96, -.28))], 2: [A(1, (.05, 1.5, .5), (.08, 1.84, .44)), A(-1, (.02, 1.1, -.32), (.06, .84, -.3))],
        3: [A(1, (.5, .82, .3), (.68, .58, .16)), A(-1, (.48, .8, -.28), (.66, .5, -.12))], 4: [A(1, (.14, 1.08, .34), (.42, 1.02, .26)), A(-1, (.14, 1.08, -.34), (.42, 1.02, -.26))], 5: [A(1, (.12, 1.16, .3), (.42, 1.2, .08)), A(-1, (.2, 1.2, -.26), (.56, 1.24, -.06))]}[pose]
    coat = [lump(.24, (.85, 1.12, 1.08), (lean * .9, 1.2 + y, 0)), lump(.215, (.9, .85, 1.06), (lean * .35, .93 + y, 0))] + [t for a, b, c in ARM for t in (rod(a, b, .09, .075, 7), rod(b, c, .075, .062, 7))]
    legs = [t for a, b, c in LEG for t in (rod(a, b, .11, .09, 7), rod(b, c, .085, .07, 7))]; boots = [bx(.29, .13, .12, c[0] + .05, c[1] - .005, c[2]) for _, _, c in LEG]; hx, hy = lean * 1.2 + .02, 1.6 + y
    out = [('coat', fuse(coat, .034, 96)), ('denim', fuse(legs, .034, 64)), ('skin', solid(loft([[(hx + math.cos(k * math.tau / 6) * r, hy + h, math.sin(k * math.tau / 6) * r * .9) for k in range(6)] for h, r in ((-.13, .06), (-.07, .1), (.05, .112))]), *[rod(c, [c[i] + (c[i] - b[i]) * .32 for i in range(3)], .05, .035, 4) for _, b, c in ARM])), ('dark', solid(*boots)), ('hat', solid(loft([[(hx - .015 + math.cos(k * math.tau / 6) * r, hy + h, math.sin(k * math.tau / 6) * r) for k in range(6)] for h, r in ((.035, .122), (.1, .125), (.17, .085), (.2, .03))])))]
    if pose == 4: out.append(('wood', solid(bx(.42, .3, .6, .56, 1.08, 0))))
    return out

def hull(L, B, deck, keel, sheer, n=7): # rings of a clinker hull along X, bow to +X, origin at the waterline: (sections, half-width at the deck, height of the gunwale)
    R = []
    for i in range(n + 1):
        t = i / n; x = (t - .5) * L; w = B * (1 - max(0, (t - .55) / .45) ** 2.2 * .97) * (.78 + .22 * min(1, t / .3)); h = deck + sheer * (abs(t - .4) / .6) ** 2.2; k = keel * (1 - .55 * max(0, (t - .7) / .3)); rk = L * .05 * max(0, (t - .8) / .2)
        R.append([(x + rk, h, -w), (x + rk * .5, h * .35, -w * .93), (x, -k * .6, -w * .55), (x, -k, 0), (x, -k * .6, w * .55), (x + rk * .5, h * .35, w * .93), (x + rk, h, w)])
    return R
def trawler(): # coastal trawler, 18 m, bow to +X: high flared bow, bulwark, wheelhouse with raked windows forward of the middle, net drum and gantry aft, mast and derrick, tyres along the side
    R = hull(18, 2.75, 1.5, 1.6, 1.9); shell = loft(R); band = [loft([[(a[0], a[1] - .02, a[2] * 1.02), (a[0], a[1] + .3, a[2] * 1.03), (b[0], b[1] + .3, b[2] * 1.03), (b[0], b[1] - .02, b[2] * 1.02)], [(a[0], a[1] - .02, a[2] * .95), (a[0], a[1] + .3, a[2] * .95), (b[0], b[1] + .3, b[2] * .95), (b[0], b[1] - .02, b[2] * .95)]]) for k in (0, 6) for a, b in ((R[i][k], R[i + 1][k]) for i in range(7))]
    house = side([(-1.4, 1.4), (3.3, 1.4), (3.3, 3.3), (3.6, 4.6), (-.9, 4.6), (-1.4, 3.4)], 1.75, 1.65); roof = bx(5.2, .16, 3.8, 1.3, 4.7, 0); glass = [pane((3.36, 3.45, -1.5), (3.36, 3.45, 1.5), (3.6, 4.4, 1.45), (3.6, 4.4, -1.45))] + [bx(3.2, .75, .06, 1.6, 3.85, z * 1.7) for z in (-1, 1)] + [bx(.7, .7, .06, x, 2.3, z * 1.76) for x in (-.4, 1.4) for z in (-1, 1)]
    gear = [rod((-7.6, 1.4, z * 1.7), (-7.2, 5.2, z * 1.4), .13, .11, 5) for z in (-1, 1)] + [rod((-7.2, 5.1, -1.6), (-7.2, 5.1, 1.6), .12, .12, 5), rod((-.4, 4.7, 0), (-.7, 10.2, 0), .13, .07, 6), rod((-.6, 5.6, 0), (-5.6, 8.4, 0), .08, .06, 5), rod((-.7, 9.8, 0), (-5.6, 8.4, 0), .025, .025, 3), rod((-.7, 10, 0), (8.6, 3.5, 0), .025, .025, 3), rod((-.7, 10, 0), (-7.2, 5.2, 0), .025, .025, 3), rod((-.68, 7.6, -1), (-.68, 7.6, 1), .04, .04, 4)] + [bx(1.2, .9, 1.2, 5, 2.3, 0)]
    drum = [rod((-4.9, 2.2, -1.2), (-4.9, 2.2, 1.2), .75, .75, 9)]; tyre = [rod((x, .75, z * 2.72), (x, .75, z * 2.92), .42, .42, 7) for x in (-5, -1.6, 1.8) for z in (-1, 1)]; crates = [bx(1, .5, .7, -2.5, 1.7, z) for z in (-1, .2)]; lamp = [bx(.16, .16, 1.2, -.7, 8.8, 0)]
    return [('hull', solid(shell)), ('trim', solid(*band, house)), ('roof', solid(roof)), ('glass', solid(*glass)), ('steel', solid(*gear)), ('net', solid(*drum)), ('dark', solid(*tyre)), ('blue', solid(*crates)), ('lamp', solid(*lamp))]
def dory(): # open rowing boat in the northern way, 6.4 m, both ends raised, bow to +X: painted planks, pale gunwale, thwarts, oars shipped
    R = []
    for i in range(7): t = i / 6; e = abs(t - .5) * 2; w = .98 * (1 - e ** 2.4); h = .62 + .75 * e ** 2.6; x = (t - .5) * 6.4 * (1 + .04 * e); R.append((x, w + .03, h))
    out = loft([[(x, h, -w), (x * .97, h * .4 - .05, -w * .8), (x * .9, -.18 + .3 * (h - .62), 0), (x * .97, h * .4 - .05, w * .8), (x, h, w), (x, h - .1, w * .8), (x * .95, .12 + .5 * (h - .62), 0), (x, h - .1, -w * .8)] for x, w, h in R])
    rail = [loft([[(a[0], a[2] - .06, s * a[1] * 1.03), (a[0], a[2] + .04, s * a[1] * 1.03), (a[0], a[2] + .04, s * a[1] * .9), (a[0], a[2] - .06, s * a[1] * .9)] for a in R]) for s in (-1, 1)]
    return [('hull', solid(out)), ('trim', solid(*rail)), ('wood', solid(*[bx(.26, .06, 1.6, x, .52, 0) for x in (-1.3, 0, 1.3)], *[rod((-1.9, .62, z * .3), (2.1, .7, z * .42), .03, .03, 4) for z in (-1, 1)]))]

def tyres(xs, half, r, w, n=10, rr=None): return [('tire', solid(*[rod((x, q, s * (half - w / 2)), (x, q, s * (half + w / 2)), q, q, n) for i, x in enumerate(xs) for s in (-1, 1) for q in [(rr if rr and i == 0 else r)]])), ('steel', solid(*[rod((x, q, s * (half + w / 2)), (x, q, s * (half + w / 2 + .03)), q * .5, q * .42, 7) for i, x in enumerate(xs) for s in (-1, 1) for q in [(rr if rr and i == 0 else r)]]))]
def crawler(): # tracked vehicle of the expedition, 5.2 m, nose to +X: two wide tracks with their road wheels, a flat-nosed cab with raked windscreen, a cargo cabin behind, roof rack, blade
    tr = [loft([[(x, y, z * w) for x, y in ((-2.5, .62), (-2.1, .08), (1.9, .08), (2.5, .7), (2.2, .98), (-2.3, .98))] for w in (.72, 1.36)]) for z in (-1, 1)]; hubs = [rod((x, .48, z * 1.36), (x, .48, z * 1.42), .3, .24, 7) for x in (-1.5, -.5, .5, 1.5) for z in (-1, 1)]
    cab = bevel(side([(.35, .95), (2.2, .95), (2.35, 1.6), (1.75, 2.55), (.35, 2.62)], 1.12, .98), .08); box_ = soft(.1, bx(2.7, 1.55, 2.2, -1.1, 1.8, 0)); glass = [pane((2.33, 1.72, -.92), (2.33, 1.72, .92), (1.82, 2.45, .86), (1.82, 2.45, -.86))] + [bx(.95, .6, .06, 1.1, 2.1, z * 1.03) for z in (-1, 1)] + [bx(.8, .5, .05, -1.1, 2.1, z * 1.11) for z in (-1, 1)]
    top = [bx(2.2, .06, 1.7, -1.1, 2.72, 0), rod((-2.2, 2.6, .8), (-2.3, 4.4, .9), .025, .015, 3), rod((2.3, .7, -.7), (2.75, .5, -.7), .06, .06, 4), rod((2.3, .7, .7), (2.75, .5, .7), .06, .06, 4)] + [rod((x, 2.55, z * .8), (x, 2.75, z * .8), .03, .03, 3) for x in (-2, -.2) for z in (-1, 1)]; blade = loft([[(2.7, .2, z), (2.95, .15, z), (2.85, .85, z), (2.72, .85, z)] for z in (-1.35, 1.35)])
    return [('tire', solid(*tr)), ('hull', cab), ('trim', box_), ('glass', solid(*glass)), ('steel', solid(*hubs, *top)), ('orange', solid(bx(2.72, .22, 2.24, -1.1, 1.4, 0), blade)), ('wood', solid(bx(1, .35, 1.2, -1.4, 2.94, 0))), ('lamp', solid(*[bx(.08, .16, .26, 2.3, 1.25, z * .85) for z in (-1, 1)], bx(.3, .16, .3, 1, 2.72, 0)))]
def tractor(): # farm tractor, 3.5 m, nose to +X: tall rear wheels under mudguards, a narrow bonnet with its grille, a cab, an upright exhaust
    bonnet = bevel(side([(.1, .85), (1.75, .85), (1.75, 1.35), (1.6, 1.55), (.1, 1.62)], .36, .32), .05); guard = [loft([[(-.7 + .84 * math.cos(a) * k, .82 + .84 * math.sin(a) * k, z * w) for a in (.3, .9, 1.6, 2.3, 2.9) for k in (1,)] + [(-.7 + .78 * math.cos(a), .82 + .78 * math.sin(a), z * w) for a in (2.9, 2.3, 1.6, .9, .3)] for w in (.55, 1.02)]) for z in (-1, 1)]
    frame = [rod((x, 1.1, z * .5), (x * .9 - .03, 2.35, z * .46), .04, .04, 4) for x in (.12, -1.1) for z in (-1, 1)]; roof = bx(1.45, .1, 1.15, -.5, 2.4, 0); glass = [pane((.14, 1.5, -.46), (.14, 1.5, .46), (.1, 2.32, .43), (.1, 2.32, -.43))] + [pane((.1, 1.5, z * .49), (-1.05, 1.5, z * .49), (-1, 2.32, z * .46), (.08, 2.32, z * .46)) for z in (-1, 1)]
    return [('hull', solid(*guard, roof)), ('hull', bonnet), ('glass', solid(*glass)), ('dark', solid(*frame, bx(1.6, .4, .5, 0, .72, 0), bx(.05, .4, .5, 1.78, 1.15, 0), rod((.9, 1.5, -.25), (.9, 2.25, -.25), .045, .045, 5), bx(.4, .5, .5, -.6, 1.2, 0))), ('lamp', solid(*[bx(.06, .14, .14, 1.77, 1.4, z * .24) for z in (-1, 1)]))] + tyres((-.7, 1.35), .78, .42, .34, 12, .78)
def jeep(): # high four-wheel drive pick-up, 4.7 m, nose to +X: cab, open bed with a load, roof rack, big tyres, snorkel
    low = bevel(side([(-2.3, .62), (2.3, .62), (2.35, 1.0), (2.2, 1.28), (-2.35, 1.28)], .95, .92), .07); cab = bevel(side([(-.5, 1.25), (1.15, 1.25), (.55, 1.95), (-.42, 2.0)], .9, .76), .06); glass = [pane((1.13, 1.33, -.78), (1.13, 1.33, .78), (.6, 1.92, .7), (.6, 1.92, -.7))] + [bx(.78, .42, .05, .2, 1.6, z * .84) for z in (-1, 1)]
    bed = [bx(1.7, .32, .08, -1.45, 1.42, z * .88) for z in (-1, 1)] + [bx(.08, .32, 1.8, -2.3, 1.42, 0)]; arch_ = [loft([[(x + .56 * math.cos(a), .5 + .56 * math.sin(a), z * w) for a in (0, .8, 1.57, 2.34, 3.14)] for w in (.9, 1.02)]) for x in (-1.4, 1.42) for z in (-1, 1)]
    return [('hull', low), ('hull', cab), ('hull', solid(*bed)), ('glass', solid(*glass)), ('dark', solid(*arch_, bx(.14, .3, 1.86, 2.36, .72, 0), bx(4.2, .24, 1.2, 0, .55, 0), rod((1.05, 1.2, -.86), (.62, 2.1, -.84), .04, .04, 4), bx(.9, .05, 1.3, .05, 2.08, 0))), ('orange', solid(bx(.7, .5, .6, -1.1, 1.5, .4), bx(.6, .36, .5, -1.8, 1.45, -.3))), ('wood', solid(bx(.8, .4, .7, -1.2, 1.45, -.42))), ('lamp', solid(*[bx(.06, .16, .24, 2.34, 1.08, z * .68) for z in (-1, 1)]))] + tyres((-1.4, 1.42), .86, .43, .28)

def scrub(seed): # dwarf birch and willow, a mound 1 m in radius, 0.75 m high: three or four ragged leaf masses, bare stems showing at the foot
    q = random.Random(seed); return [('scrub', less(solid(*[lump(q.uniform(.42, .58), (1.15, .8, 1), (math.cos(a) * .42, q.uniform(.3, .5), math.sin(a) * .42), .5, 2.6, seed + i, 2) for i, a in enumerate((0, 2, 4.1))]), 84)), ('bark', solid(*[rod((math.cos(a) * .1, -.15, math.sin(a) * .1), (math.cos(a) * .5, .3, math.sin(a) * .5), .03, .02, 3) for a in (.6, 2.8, 4.9)]))]
def cushion(): # moss cushion over a lava block, 1 m in radius
    return [('moss', less(solid(lump(1, (1, .55, .95), (0, .08, 0), .3, 1.6, 9, 2)), 48))]

B = {0: [(1, (1, .9, .78), (0, 0, .28), 7), (.45, (1, .8, .7), (.95, .42, .1), 4), (.3, (1, 1, .8), (-.8, -.6, .05), 3)], 1: [(1, (.8, .92, 1), (0, 0, .4), 8), (.5, (1, .7, .55), (-.75, .5, .05), 4)], 2: [(1, (1.2, .75, .6), (0, 0, .2), 6), (.55, (.9, .9, .7), (.65, -.55, .12), 5)], 3: [(1, (.95, .85, .7), (0, 0, .25), 7), (.6, (.8, .8, 1), (-.55, .1, .4), 5), (.32, (1, .8, .7), (.85, .6, .05), 3)]}
SETS = {'rock' + str(i): [('rock', less(outcrop(20 + i, b), 104))] for i, b in B.items()}
SETS['stone0'] = [('rock', less(outcrop(31, [(1, (1, .85, .6), (0, 0, .2), 6)]), 34))]
SETS.update({'stack0': stack(3, .25), 'stack1': stack(8, .5), 'arch': arch(), 'needle': needle(), 'spatter': spatter(), 'gull': gull(), 'puffin': puffin(), 'trawler': trawler(), 'dory': dory(), 'crawler': crawler(), 'tractor': tractor(), 'jeep': jeep(), 'scrub0': scrub(2), 'scrub1': scrub(5), 'cushion': cushion()})
for i in range(3): SETS['sheep' + str(i)] = sheep(i)
for i in range(2): SETS['pony' + str(i)] = pony(i)
for i in range(6): SETS['folk' + str(i)] = folk(i)
export(SETS, 'volcan')
