# The sculpted shapes of "area51" (Signal Unknown), modelled by script: split rocks and a balanced one, Joshua trees, yucca, brush, barrel cactus; guards, technicians, scientists, people in protective suits, sky watchers; the grey visitors;
# patrol car, tanker, tug, helicopter, silver caravan, wrecked saloon, covered lorry; the three black prototypes, the disc under its tarpaulin, the crashed craft. Wheels and landing gear are added in code (shapes-area51-sculpt.js).
# Mesas, buildings, antennas and everything straight are drawn in code (src/maps/area51/shapes-area51-*.js).
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/area51.py -- src/maps/area51/shapes-area51-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def thin(o, tris): return bake(o, ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=min(1, tris / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))))
def chain(pts, radii, n=7): return [tube(a, b, r0, r1, n) for a, b, r0, r1 in zip(pts, pts[1:], radii, radii[1:])]
def tri(bms): return obj(join(bms))
def loft(S, turn=0): # skin over cross-sections: S = [(position along the axis, [(half width, height) from top to bottom, the first and the last on the axis])]; axis X, or -Y with turn=1 (the aircraft: +Z of the game)
    bm = bmesh.new(); R = []
    for p, H in S:
        ring = [(w, z) for w, z in H] + [(-w, z) for w, z in reversed(H[1:-1])]
        R.append([bm.verts.new((w, -p, z) if turn else (p, -w, z)) for w, z in ring])
    n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(R[0]); bm.faces.new(list(reversed(R[-1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def plate(P, t): # a flat piece: corner points in order (any plane), t = its thickness vector
    bm = bmesh.new(); t = Vector(t) / 2; A = [bm.verts.new(Vector(p) + t) for p in P]; B = [bm.verts.new(Vector(p) - t) for p in P]
    bm.faces.new(A); bm.faces.new(list(reversed(B))); [bm.faces.new((A[i], B[i], B[(i + 1) % len(P)], A[(i + 1) % len(P)])) for i in range(len(P))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def skin(V, T): # lifting surface: V = [x, z of the game, top, bottom] for the right half and the axis, T = triangles; mirrored. The rim has top = bottom: the solid closes
    bm = bmesh.new()
    for s in (1, -1):
        for l in (2, 3): U = [bm.verts.new((v[0] * s, -v[1], v[l])) for v in V]; [bm.faces.new([U[i] for i in t]) for t in T]
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def spike(a, b, r): # three faces to a point
    a, b = Vector(a), Vector(b); bm = bmesh.new(); u = (b - a).orthogonal().normalized() * r; v = (b - a).normalized().cross(u); t = bm.verts.new(b); B = [bm.verts.new(a + u * math.cos(k * 2.094) + v * math.sin(k * 2.094)) for k in range(3)]
    [bm.faces.new((B[k], B[(k + 1) % 3], t)) for k in range(3)]; return bm
def spikes(at, n, L, r, seed, up=.35): # a head of stiff leaves
    rnd = random.Random(seed); out = []
    for i in range(n):
        a = i * 2.4; e = up + rnd.uniform(-.35, .6); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); p = Vector(at); out.append(spike(p, p + d * L * rnd.uniform(.8, 1.15), r))
    return out
def half(w, t, b, m=None, k=.62): m = (t + b) / 2 if m is None else m; return [(0, t), (w * k, t - (t - m) * .3), (w, m), (w * k, b + (m - b) * .3), (0, b)] # half cross-section with a sharp waist

# ---------- plants ----------
def joshua(seed, arms, far=0): # Joshua tree: a shaggy trunk that forks, a ball of stiff leaves at each tip
    rnd = random.Random(seed); wood = [tube((0, 0, -.5), (0, .05, 1.5), .34, .26, 7), tube((0, .05, 1.4), (.08, 0, 2.5), .27, .22, 7)]; leaf = []
    for i, (a, e, L, z) in enumerate(arms):
        p = Vector((.06, 0, z)); q = p + Vector((math.cos(a) * .8, math.sin(a) * .8, .35)) * L * .55; r = q + Vector((math.cos(a) * .35, math.sin(a) * .35, 1)) * L * e; wood += [tube(p, q, .2, .17, 6), tube(q, r, .18, .15, 6)]
        for t, s in ((r, .62), (q.lerp(r, .35), .4)): leaf += [ball(s, (1, 1, .95), t, .25, 3, seed + i, 1)] + ([] if far else spikes(t, 7, s * 1.5, .1, seed + i, .3))
    return [('bark', fuse(wood, .1, 30 if far else 76)), ('leaf', thin(tri(leaf), 66 if far else 180))]
def yucca(): return [('bark', tri([tube((0, 0, -.4), (.05, 0, .75), .2, .17, 6)])), ('leaf', tri(spikes((.05, 0, .85), 20, .95, .09, 3, .45))), ('dry', tri(spikes((.04, 0, .62), 8, .6, .08, 5, -.55)))]
def bush(seed, lobes, n): return thin(tri([ball(r, (1, 1, .8), at, .55, 2.6, seed + i, 2) for i, (r, at) in enumerate(lobes)]), n)
def creosote(): return [('bark', tri([tube((0, 0, -.2), (math.cos(a) * .55, math.sin(a) * .55, 1.0), .04, .025, 3) for a in (0, 1.3, 2.5, 3.8, 5)])), ('leaf', bush(5, [(.42, (.45, .1, 1.15)), (.4, (-.3, .4, 1.25)), (.4, (-.25, -.42, 1.05)), (.32, (.1, 0, 1.5))], 64))]
def barrel(): # barrel cactus, 0.8 m, ribbed, a ring of yellow flowers
    bm = bmesh.new(); n = 14; L = [(.2, -.1), (.36, .15), (.38, .5), (.26, .75)]; R = [[bm.verts.new((math.cos(i / n * math.tau) * r * (1 if i % 2 else .8), math.sin(i / n * math.tau) * r * (1 if i % 2 else .8), z)) for i in range(n)] for r, z in L]
    for a, b in zip(R, R[1:]): [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]
    bm.faces.new(R[-1]); return [('leaf', obj(bm)), ('flower', tri([ball(.09, (1, 1, .7), (math.cos(a) * .17, math.sin(a) * .17, .78), 0, 1, 0, 1) for a in (0, 2.1, 4.2)]))]

# ---------- people, 1.75 m, front to +X ----------
def body(kind): # guard (cap, torch in hand), look (guard with field glasses), tech (overalls, clipboard), coat (white coat), suit (protective suit, hood and visor), kneel (technician at work, one knee down), fan (sky watcher, both arms up)
    P = {}; [P.setdefault(z, []).append(o) for z, o in person(2 if kind == 'wave' else 0)]; top = P['chemise']; low = P['pantalon']; flesh = P['peau']; arms = None
    trunk = lambda: [ball(.2, (.8, 1.05, 1.1), (0, 0, 1.3)), ball(.17, (.85, 1.05, .9), (0, 0, 1.03)), ball(.13, (.8, 1.7, .7), (0, 0, 1.43))]; head = [ball(.125, (1, .92, 1.15), (.02, 0, 1.63)), tube((0, 0, 1.45), (.01, 0, 1.56), .055, .055)]
    if kind == 'look': arms = [((0, s * .25, 1.42), (.2, s * .34, 1.26), (.3, s * .09, 1.6)) for s in (-1, 1)]
    if kind in ('tech', 'coat'): arms = [((0, .25, 1.42), (.06, .33, 1.13), (.32, .12, 1.16)), ((0, -.25, 1.42), (.08, -.33, 1.14), (.3, -.1, 1.2))]
    if kind == 'fan': arms = [((0, s * .25, 1.43), (.05, s * .42, 1.68), (.02, s * .34, 2.0)) for s in (-1, 1)]
    if kind == 'suit': arms = [((0, .28, 1.42), (.12, .42, 1.18), (.36, .3, 1.1)), ((0, -.28, 1.42), (.05, -.42, 1.12), (.12, -.4, .84))]
    if arms: f = 1.35 if kind == 'suit' else 1; T = trunk() + [tube(a, b, .07 * f, .058 * f, 7) for a, b, c in arms]; flesh = [fuse(head + [t for a, b, c in arms for t in (tube(b, c, .05 * f, .042 * f, 7), ball(.055, (1, 1, 1), c))], .026, 100)]; top = [fuse(T, .03, 100)]
    if kind == 'coat': top = [fuse(trunk() + [tube(a, b, .075, .06, 7) for a, b, c in arms] + [tube((0, 0, 1.15), (0, 0, .62), .19, .26, 9)], .03, 100)]
    if kind == 'suit': return [('top', fuse([ball(.25, (.9, 1.1, 1.25), (0, 0, 1.25)), ball(.22, (.95, 1.1, 1), (0, 0, .98)), ball(.2, (1, 1, 1.1), (0, 0, 1.62)), box(.18, .32, .5, (-.24, 0, 1.25))] + [t for a, b, c in arms for t in (tube(a, b, .1, .09, 7), tube(b, c, .085, .07, 7), ball(.08, (1, 1, 1), c))] + [tube((0, s * .11, .95), (0, s * .15, .05), .13, .11, 7) for s in (-1, 1)], .04, 150)), ('dark', bevel(box(.1, .24, .15, (.17, 0, 1.64)), .03)), ('dark', tri([box(.3, .15, .1, (.04, s * .15, .05)) for s in (-1, 1)]))]
    if kind == 'kneel':
        z = -.42; low = [fuse([tube((0, .1, .92 + z), (.42, .13, .5), .1, .085), tube((.42, .13, .52), (.4, .14, .06), .08, .06), tube((0, -.1, .92 + z), (.08, -.13, .1), .1, .085), tube((.08, -.13, .1), (-.38, -.14, .08), .08, .055)], .03, 56)]; bend = lambda p: (p[0] + (p[2] - .9) * .45, p[1], p[2] + z)
        A = [((0, s * .25, 1.42), (.2, s * .3, 1.22), (.42, s * .12, 1.2)) for s in (-1, 1)]; top = [fuse([ball(.2, (.8, 1.05, 1.1), bend((0, 0, 1.3))), ball(.17, (.85, 1.05, .9), bend((0, 0, 1.03))), ball(.13, (.8, 1.7, .7), bend((0, 0, 1.43)))] + [tube(bend(a), bend(b), .07, .055, 7) for a, b, c in A], .03, 66)]
        flesh = [fuse([ball(.125, (1, .92, 1.15), bend((.02, 0, 1.63)))] + [tube(bend(b), bend(c), .05, .04, 7) for a, b, c in A] + [tube(bend((0, 0, 1.45)), bend((.01, 0, 1.56)), .055, .055)], .026, 56)]; return [('low', low[0]), ('top', top[0]), ('skin', flesh[0]), ('hat', tri([ball(.14, (1.05, 1, .8), bend((0, 0, 1.7)), 0, 1, 0, 1)])), ('dark', tri([box(.26, .1, .09, (.44, .14, .05)), box(.3, .3, .2, (.75, -.35, .1))]))]
    out = [('low', thin(low[0], 46)), ('top', thin(top[0], 66)), ('skin', thin(flesh[0], 56)), ('dark', tri([box(.27, .11, .09, (.04, s * .145, .045)) for s in (-1, 1)]))]
    cap = [tube((.0, 0, 1.7), (0, 0, 1.8), .14, .13, 8), box(.16, .2, .025, (.15, 0, 1.71))]; hair = [ball(.135, (1, 1, .8), (-.02, 0, 1.69), 0, 1, 0, 1)]
    if kind == 'guard': return out + [('hat', tri(cap)), ('dark', tri([box(.36, .44, .07, (0, 0, .98)), box(.2, .3, .3, (.06, 0, 1.28)), tube((.06, -.33, .86), (.24, -.33, .8), .035, .05, 6)]))]
    if kind == 'look': return out + [('hat', tri(cap)), ('dark', tri([box(.17, .16, .08, (.24, 0, 1.63)), box(.36, .44, .07, (0, 0, .98))]))]
    if kind == 'tech': return out + [('hat', tri([ball(.15, (1.05, 1, .8), (0, 0, 1.7), 0, 1, 0, 1)])), ('pale', tri([box(.24, .2, .02, (.36, 0, 1.2))]))]
    return out + [('hat', tri(hair))] + ([('dark', tri([box(.03, .2, .05, (.13, 0, 1.64))]))] if kind == 'fan' else [])
def visitor(up): # the grey visitor, 1.55 m, front to -X: a head too big for the thin neck, two slanted black eyes, long arms and fingers; up = one arm raised
    limb = [t for s in (-1, 1) for t in chain([(0, s * .07, .66), (-.03, s * .1, .34), (.02, s * .11, .04)], [.06, .042, .036], 6)] + [ball(.05, (1.7, .9, .6), (-.03, s * .11, .03), 0, 1, 0, 2) for s in (-1, 1)]
    A = [[(0, s * .13, 1.02), (-.02, s * .24, .8), (-.08, s * .24, .52)] if not (up and s > 0) else [(0, .13, 1.02), (-.05, .32, 1.12), (-.08, .36, 1.42)] for s in (-1, 1)]; arm = [t for a in A for t in chain(a, [.042, .032, .028], 6)]
    finger = [tube(a[2], Vector(a[2]) + Vector((-.03 + k * .03, k * .035, .16 if a[2][2] > 1 else -.16)), .017, .008, 3) for a in A for k in (-1, 0, 1)]
    core = [ball(.13, (.75, 1, 1.35), (0, 0, .9), 0, 1, 0, 2), ball(.1, (.8, 1, .9), (0, 0, .7), 0, 1, 0, 2), tube((0, 0, 1.0), (-.01, 0, 1.2), .04, .035, 6), ball(.2, (1.05, .92, .85), (.02, 0, 1.4), 0, 1, 0, 3), ball(.11, (.9, .75, .9), (-.08, 0, 1.24), 0, 1, 0, 2)]
    eye = [ball(.075, (.45, .72, 1.1), (0, 0, 0), 0, 1, 0, 1) for _ in (0, 1)]
    for e, s in zip(eye, (-1, 1)):
        for v in e.verts: x, y, z = v.co; c, d = math.cos(s * .6), math.sin(s * .6); v.co = Vector((x - .165 - abs(y) * -.4, y * c - z * d + s * .095, y * d + z * c + 1.36))
    return [('grey', fuse(core + limb + arm, .026, 260)), ('grey', tri(finger)), ('dark', tri(eye))]

# ---------- vehicles, nose to +X ----------
def cab(P, w0, w1): # an extruded side profile: points (x, z), half-widths at the sill and at the roof
    bm = bmesh.new(); lo = min(p[1] for p in P); hi = max(p[1] for p in P); S = [[bm.verts.new((x, s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), z)) for x, z in P] for s in (-1, 1)]
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
    bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def patrol(): # patrol four-wheel drive, 4.4 m, canvas roof, roof lamps, spare wheel, whip aerial
    hull = bevel(cab([(-2.1, .5), (2.1, .5), (2.15, .75), (2.12, 1.12), (.75, 1.22), (.7, 1.25), (-2.1, 1.25)], .84, .82), .05); top = bevel(cab([(-2.08, 1.24), (.62, 1.24), (.3, 1.95), (-2.02, 1.95)], .82, .74), .05)
    return [('hull', hull), ('canvas', top), ('glass', tri([cab([(.3, 1.3), (.66, 1.3), (.36, 1.86), (.2, 1.86)], .72, .68), box(.75, 1.63, .4, (-.25, 0, 1.6)), box(.75, 1.63, .4, (-1.35, 0, 1.6))])), ('dark', tri([box(.12, 1.7, .22, (2.2, 0, .62)), box(.12, 1.6, .2, (-2.16, 0, .62)), box(1.1, .1, .1, (1.4, .84, .98)), box(1.1, .1, .1, (1.4, -.84, .98)), box(.05, 1.0, .3, (2.13, 0, .93)), tube((-1.9, .7, 1.2), (-2.2, .7, 3.1), .02, .012, 3)])), ('dark', tri([tube((-2.12, .1, .98), (-2.32, .1, .98), .36, .36, 9)])), ('lamp', tri([box(.05, .22, .2, (2.16, s * .64, .94)) for s in (-1, 1)] + [box(.1, .18, .14, (.15, y, 2.04)) for y in (-.5, -.17, .17, .5)]))]
def tanker(): # airfield refueller, 9.6 m: cab, oval tank with its walkway and hose reel
    n = 12; tank = tube((-4.6, 0, 2.05), (1.9, 0, 2.05), 1.05, 1.05, n)
    for v in tank.verts: v.co.y *= 1.18
    return [('hull', bevel(cab([(2.3, .7), (4.7, .7), (4.75, 1.7), (4.35, 2.75), (2.35, 2.8)], 1.2, 1.1), .07)), ('tank', obj(tank)), ('band', tri([tube((x, 0, 2.05), (x + .16, 0, 2.05), 1.09, 1.09, n) for x in (-1.5,)])), ('glass', tri([cab([(4.3, 1.75), (4.78, 1.75), (4.42, 2.55), (4.1, 2.55)], 1.02, .96), box(.85, 2.36, .62, (3.65, 0, 2.15))])),
        ('dark', tri([box(9.0, 1.0, .3, (0, 0, .85)), box(1.0, 2.3, .8, (-4.4, 0, 1.0)), box(.12, 2.3, .4, (4.8, 0, .75)), box(5.4, .7, .1, (-1.3, 0, 3.12))])), ('lamp', tri([box(.06, .3, .22, (4.86, s * .85, 1.1)) for s in (-1, 1)] + [box(.3, 1.2, .16, (3.2, 0, 2.88))]))]
def tug(): # aircraft tug, 4.2 m, low and heavy
    return [('hull', bevel(cab([(-2.1, .45), (2.1, .45), (2.1, 1.05), (.9, 1.15), (.8, 1.2), (-2.1, 1.2)], 1.0, .96), .08)), ('hull', bevel(cab([(-1.0, 1.2), (.7, 1.2), (.5, 2.05), (-.95, 2.1)], .72, .64), .05)), ('glass', tri([cab([(.45, 1.35), (.74, 1.35), (.56, 1.95), (.3, 1.95)], .6, .55), box(1.1, 1.42, .45, (-.25, 0, 1.68))])), ('dark', tri([box(.2, 1.9, .3, (2.15, 0, .7)), box(.9, .16, .12, (-2.4, 0, .6))])), ('lamp', tri([box(.25, .3, .16, (-.3, 0, 2.16))] + [box(.05, .25, .2, (2.12, s * .7, .9)) for s in (-1, 1)]))]
def helicopter(): # black transport helicopter, 15 m, no markings; four blades at rest
    S = [(5.4, half(.25, 1.5, 1.0)), (4.6, half(.85, 2.0, .75)), (3.2, half(1.15, 2.75, .6)), (1.2, half(1.2, 2.95, .55)), (-1.8, half(1.15, 2.9, .6)), (-3.2, half(.6, 2.7, 1.3)), (-8.6, half(.2, 2.35, 1.9))]
    return [('hull', thin(obj(loft(S)), 90)), ('hull', bevel(join([box(3.6, 1.5, .7, (-.2, 0, 3.15)), box(1.2, .8, .4, (-.2, 0, 3.6))]), .12)), ('hull', tri([plate([(-7.8, 0, 2.2), (-8.9, 0, 2.3), (-9.6, 0, 4.4), (-9.0, 0, 4.4)], (0, .18, 0)), box(.9, 3.4, .1, (-8.4, 0, 2.3))] + [box(2.2, .3, .3, (1.2, s * 1.3, .9)) for s in (-1, 1)])),
        ('glass', tri([loft([(5.0, half(.5, 1.92, 1.45)), (4.4, half(.82, 2.3, 1.5)), (3.3, half(1.1, 2.72, 1.65)), (2.9, half(1.1, 2.74, 1.7))])] + [box(1.4, 2.42, .6, (.6, 0, 2.05)), box(.7, 2.34, .5, (-1.2, 0, 2.05))])), ('dark', tri([tube((-.2, 0, 3.7), (-.2, 0, 4.15), .16, .16, 6), tube((-6.8, 0, 1.9), (-6.9, 0, .3), .1, .08, 5), wheel(-6.95, 0, .28, .28, .2, 8)] + [plate([(-.2 + math.cos(a) * .4 - math.sin(a) * .2, math.sin(a) * .4 + math.cos(a) * .2, 4.1), (-.2 + math.cos(a) * 7.4 - math.sin(a) * .2, math.sin(a) * 7.4 + math.cos(a) * .2, 3.75), (-.2 + math.cos(a) * 7.4 + math.sin(a) * .2, math.sin(a) * 7.4 - math.cos(a) * .2, 3.75), (-.2 + math.cos(a) * .4 + math.sin(a) * .2, math.sin(a) * .4 - math.cos(a) * .2, 4.1)], (0, 0, .07)) for a in (.5, 2.07, 3.64, 5.21)] + [box(.3, .08, 2.0, (-9.3, .2, 3.9), 0)])), ('lamp', tri([box(.1, .3, .14, (5.3, 0, .98))]))]
def caravan(): # silver caravan, 6.4 m, rounded at both ends, an awning on two poles (towards +Y)
    H = lambda w, t, b: [(0, t), (w * .55, t - .04), (w * .92, t - .42), (w, (t + b) / 2), (w * .96, b + .1), (0, b)]
    return [('hull', obj(loft([(-3.2, H(.45, 1.8, .85)), (-2.95, H(.9, 2.35, .6)), (-2.2, H(1.12, 2.65, .5)), (2.2, H(1.12, 2.65, .5)), (2.95, H(.9, 2.35, .6)), (3.2, H(.45, 1.8, .85))]))), ('glass', tri([box(1.0, 2.28, .5, (-1.5, 0, 1.75)), box(.9, 2.28, .5, (1.6, 0, 1.75)), box(.1, .9, .45, (3.06, 0, 1.75))])),
        ('dark', tri([box(1.2, .1, .1, (3.7, 0, .55)), box(.7, .05, 1.7, (.2, 1.12, 1.45))])), ('band', tri([plate([(-2.2, 1.0, 2.5), (1.6, 1.0, 2.5), (1.6, 3.2, 2.15), (-2.2, 3.2, 2.15)], (0, 0, .06))])), ('dark', tri([tube((x, 3.15, 0), (x, 3.15, 2.15), .035, .035, 4) for x in (-2.1, 1.5)]))]
def saloon(): # big saloon of the fifties, 5.2 m, tail fins
    hull = bevel(cab([(-2.6, .4), (2.6, .4), (2.6, .85), (1.0, 1.0), (-1.4, 1.0), (-2.65, 1.12)], .95, .88), .06)
    return [('hull', hull), ('hull', bevel(cab([(-1.45, 1.42), (-1.2, 1.48), (.25, 1.48), (.45, 1.42)], .7, .66), .03)), ('glass', tri([cab([(-1.75, .98), (1.0, .98), (.42, 1.43), (-1.4, 1.43)], .8, .66)])), ('hull', tri([box(.08, 1.36, .46, (-.5, 0, 1.2))])), ('pale', tri([box(.14, 1.9, .14, (2.66, 0, .55)), box(.14, 1.9, .14, (-2.68, 0, .55)), box(4.4, 1.92, .05, (0, 0, .8))])), ('lamp', tri([box(.06, .24, .2, (2.63, s * .66, .74)) for s in (-1, 1)]))]
def lorry(): # low-loader, 15 m: something round under a tarpaulin, wider than its deck
    return [('hull', bevel(cab([(4.9, .7), (7.6, .7), (7.65, 1.8), (7.3, 2.95), (4.95, 3.0)], 1.24, 1.14), .07)), ('glass', tri([cab([(7.2, 1.85), (7.7, 1.85), (7.36, 2.7), (7.0, 2.7)], 1.06, 1.0), box(.9, 2.44, .65, (6.4, 0, 2.3))])), ('dark', tri([box(4.6, 1.1, .35, (3.3, 0, .9)), box(9.2, 2.7, .3, (-2.9, 0, 1.15)), box(.12, 2.4, .4, (7.7, 0, .75))])), ('canvas', drape(3.2, 1.3, 1.9, 1.25, (-2.8, 0), 18, .55)), ('lamp', tri([box(.06, .3, .22, (7.76, s * .85, 1.1)) for s in (-1, 1)] + [box(.3, 1.4, .16, (5.8, 0, 3.08))]))]
def drape(R, h, dome, z0, at=(0, 0), n=26, low=0): # a tarpaulin over a disc of radius R, rim h above z0, crown dome above z0: it hangs from the rim in folds down to `low`
    bm = bmesh.new(); L = [(0, dome), (.28, dome * .97), (.42, dome * .78), (.6, h * 1.12), (1, h), (1.05, h * .8), (1.12, None)]; R_ = []
    for f, z in L:
        ring = []
        for i in range(n): a = i / n * math.tau; w = 1 + (.09 if i % 2 else -.03) * (1 if z is None else .3 if f > 1 else 0) + .03 * math.sin(a * 3); ring.append(bm.verts.new((at[0] + math.cos(a) * R * f * w, at[1] + math.sin(a) * R * f * w, low + .12 * (i % 3) if z is None else z0 + z + (.04 * R * .2 * (i % 2) if .3 < f < 1 else 0))))
        R_.append(ring)
    for a, b in zip(R_, R_[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.remove_doubles(bm, verts=R_[0], dist=.01); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(bm)
def craft(): # the crashed craft, a disc 15 m across: panels, a raised dome, a rim of dark ports, a torn quarter that shows its ribs
    n = 24; L = [(1.4, 2.9), (2.6, 2.6), (3.4, 1.95), (5.6, 1.45), (7.5, .95), (7.6, .75), (5.4, .2), (2.4, -.35), (0.01, -.4)]; bm = bmesh.new(); R = [[bm.verts.new((math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r, z)) for i in range(n)] for r, z in L]
    for k, (a, b) in enumerate(zip(R, R[1:])): [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n) if not (k in (2, 3, 4) and i in (3, 4, 5))]
    bm.faces.new(R[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); rib = [tube((math.cos(a) * 3.4, math.sin(a) * 3.4, 1.7), (math.cos(a) * 7.3, math.sin(a) * 7.3, .85), .09, .07, 4) for a in (.86, 1.05, 1.25, 1.48)] + [box(3.4, 3.4, .1, (2.4, 4.4, .55), .9)]
    port = [box(.5, .34, .22, (math.cos(a) * 6.6, math.sin(a) * 6.6, 1.24), a) for a in [i / 12 * math.tau for i in range(12)] if not .7 < a < 1.6]
    return [('hull', obj(bm)), ('dark', tri(rib)), ('glow', tri(port)), ('glass', tri([tube((0, 0, 2.86), (0, 0, 3.15), 1.2, .7, 12)]))]

# ---------- the prototypes: nose to -Y (+Z of the game), same places as the flames and the stands expect ----------
def needle(): # 33 m long, 17 m span: chines from the nose to a delta, two big nacelles with their cones, two fins canted inwards
    F = loft([(18.3, half(.06, 2.78, 2.72, 2.75)), (15, half(.75, 3.05, 2.4, 2.68)), (11.5, half(1.25, 3.62, 2.18, 2.66)), (8, half(1.75, 3.68, 2.05, 2.62)), (1, half(2.3, 3.5, 1.95, 2.62)), (-7, half(2.1, 3.42, 1.98, 2.62)), (-12, half(1.2, 3.2, 2.3, 2.66)), (-15.4, half(.2, 2.95, 2.6, 2.75))], 1)
    W = skin([[1.5, 2, 2.7, 2.7], [8.4, -9.5, 2.7, 2.7], [7.6, -12.5, 2.7, 2.7], [1.5, -13, 2.7, 2.7], [2.4, -6, 3.02, 2.35], [5.6, -9.6, 2.92, 2.48]], [[0, 1, 5], [0, 5, 4], [1, 2, 5], [2, 3, 5], [3, 4, 5]])
    nac = [t for s in (-1, 1) for t in (tube((s * 4.6, 0, 2.8), (s * 4.6, 5, 2.8), .98, 1.12, 12), tube((s * 4.6, 5, 2.8), (s * 4.6, 9.8, 2.8), 1.12, .95, 12))]; fin = [plate([(s * 4.65, 5.2, 3.7), (s * 4.55, 10.4, 3.65), (s * 3.95, 10.6, 6.6), (s * 4.05, 8.4, 6.6)], (.26, 0, .04)) for s in (-1, 1)]
    dark = [t for s in (-1, 1) for t in (tube((s * 4.6, -.25, 2.8), (s * 4.6, .05, 2.8), 1.03, 1.03, 12), tube((s * 4.6, 9.8, 2.8), (s * 4.6, 10.6, 2.8), .9, .74, 12), tube((s * 4.6, -2.0, 2.8), (s * 4.6, -.1, 2.8), .04, .62, 8))]
    return [('stealth', tri([F, W] + nac + fin)), ('glass', tri([loft([(12.6, half(.35, 3.52, 3.2)), (11.6, half(.55, 3.86, 3.2)), (10.2, half(.6, 4.0, 3.2)), (8.6, half(.45, 3.78, 3.2))], 1)])), ('dark', tri(dark)), ('stealth', tri([plate([(s * 3.4, 2.8, 2.2), (s * 3.4, 5.2, 2.2), (s * 3.75, 5.2, 1.0), (s * 3.75, 2.8, 1.0)], (.08, 0, .03)) for s in (-1, 1)]))]
def wing(): # flying wing, 52 m span, 21 m long: a swollen centre body, two engine humps with their toothed mouths, a saw-tooth trailing edge
    N = skin([[0, 10.5, 3.3, 3.3], [26, -4, 3.4, 3.4], [24, -7, 3.4, 3.4], [17, -2.5, 3.4, 3.4], [9, -9, 3.4, 3.4], [4.5, -6, 3.4, 3.4], [0, -10.5, 3.4, 3.4], [0, 4, 4.6, 2.5], [0, -4, 4.6, 2.7], [8, -.6, 4.3, 2.9], [16, -2.4, 3.85, 3.15]], [[0, 9, 7], [0, 1, 10], [0, 10, 9], [1, 2, 10], [2, 3, 10], [3, 4, 9], [3, 9, 10], [9, 4, 5], [9, 5, 8], [8, 5, 6], [7, 9, 8]])
    B = loft([(9.2, half(.6, 3.7, 3.1)), (7.2, half(1.9, 5.0, 3.1)), (4.5, half(2.5, 5.9, 3.1)), (.5, half(2.5, 5.7, 3.1)), (-4, half(1.7, 4.9, 3.1)), (-8.4, half(.4, 3.8, 3.2))], 1)
    hump = []
    for s in (-1, 1):
        h = loft([(3.2, half(1.7, 5.2, 3.6)), (1, half(1.8, 5.35, 3.6)), (-3, half(1.5, 4.8, 3.5)), (-5.8, half(.9, 3.9, 3.4))], 1); [setattr(v, 'co', v.co + Vector((s * 6.3, 0, 0))) for v in h.verts]; hump.append(h)
    dark = [box(2.7, .3, .9, (s * 6.3, -3.25, 4.45)) for s in (-1, 1)] + [box(2.6, 2.4, .1, (s * 6.4, 5.6, 4.05)) for s in (-1, 1)]; door = [plate([(s * 6.6, -1.2, 2.9), (s * 6.6, 6, 2.9), (s * 7.1, 6, 1.1), (s * 7.1, -1.2, 1.1)], (.1, 0, .03)) for s in (-1, 1)]
    return [('stealth', tri([N, B] + hump + door)), ('glass', tri([loft([(7.7, half(1.35, 4.95, 4.5)), (6.6, half(1.95, 5.62, 4.7)), (5.6, half(2.1, 5.8, 5.0))], 1)])), ('dark', tri(dark))]
def arrow(): # the arrowhead, 20 m long, 13 m span: flat facets, swept wings, a V tail, slot exhausts
    N = skin([[0, 10.8, 2.6, 2.6], [1.9, 5.2, 2.6, 2.6], [6.7, -6.5, 2.6, 2.6], [5.6, -8.2, 2.6, 2.6], [3, -4.8, 2.6, 2.6], [1.6, -8, 2.6, 2.6], [0, -9.4, 2.6, 2.6], [0, 4.6, 4.7, 2.15], [0, 1.6, 4.9, 2.1], [1.5, .6, 4.0, 2.15], [0, -4, 4.0, 2.15], [1.6, -4.2, 3.45, 2.2], [4.3, -3.4, 2.85, 2.45]],
        [[0, 1, 7], [1, 9, 7], [7, 9, 8], [1, 2, 12], [1, 12, 9], [2, 3, 12], [3, 4, 12], [9, 12, 11], [12, 4, 11], [8, 9, 11], [8, 11, 10], [11, 4, 5], [10, 11, 5], [10, 5, 6]])
    fin = [plate([(s * .5, 5.4, 3.3), (s * .5, 7.8, 3.0), (s * 2.7, 9.8, 6.2), (s * 2.7, 8.3, 6.2)], (.14, 0, -.1 * s)) for s in (-1, 1)]
    return [('stealth', tri([N] + fin)), ('glass', tri([loft([(7.0, half(.3, 3.75, 3.4)), (5.2, half(.72, 4.62, 3.7)), (3.7, half(.6, 4.86, 4.0)), (3.0, half(.3, 4.9, 4.5))], 1)])), ('dark', tri([box(1.1, .5, .55, (s * 1.45, -1.1, 3.75)) for s in (-1, 1)] + [box(1.5, .4, .16, (s * 1.5, 6.6, 2.92)) for s in (-1, 1)] + [tube((0, -10.7, 2.6), (0, -12.6, 2.6), .05, .02, 4)])), ('stealth', tri([plate([(s * 2.75, 2.2, 2.2), (s * 2.75, 4, 2.2), (s * 3.1, 4, 1.0), (s * 3.1, 2.2, 1.0)], (.07, 0, .03)) for s in (-1, 1)]))]

MAIN = [(1, (1.3, 1, 1), (0, 0, .45), 13), (.6, (1.2, 1, .9), (1.2, -.5, .2), 8), (.42, (1, 1.2, .8), (-1.1, -.6, .14), 7)]; TALL = [(1, (.8, 1, 1.6), (0, 0, .8), 12), (.75, (1, .9, 1), (.75, .5, .3), 9), (.5, (1, 1, .7), (-.7, -.7, .1), 7)]; FIN = [(1, (2.2, .55, 1.1), (0, 0, .4), 13), (.8, (1.4, .5, 1.3), (1.1, .1, .5), 10), (.6, (1.2, .8, .7), (-1.6, .35, .1), 8)]; FLAT = [(1, (1.4, 1.2, .55), (0, 0, .2), 11), (.7, (1.2, 1, .7), (.3, .2, .55), 9)]
def balanced(): # a harder block left standing on a waist of soft rock
    return thin(fuse([ball(1, (1.0, .9, .5), (0, 0, .2), .3, 1, 3), tube((0, 0, .3), (.05, 0, 2.1), .7, .36, 9), ball(.5, (1, 1, 1), (0, 0, 1.2), .3, 2, 5), ball(1, (1.15, 1, .62), (.12, .05, 2.65), .35, 1.1, 8)], .16, 200), 150)
A0 = [(.3, .9, 1.7, 2.3), (2.5, .7, 1.5, 1.7), (4.3, 1.0, 1.6, 2.4), (5.4, .6, 1.2, 1.5)]; A1 = [(1.0, .8, 1.9, 2.2), (3.6, .9, 1.6, 2.4), (5.2, .5, 1.3, 1.6)]
SETS = {'rock0': [('rock', thin(outcrop(13, MAIN), 100))], 'rock1': [('rock', thin(outcrop(6, TALL), 100))], 'rock2': [('rock', thin(outcrop(4, FLAT), 80))], 'rock3': [('rock', thin(outcrop(9, FIN), 110))], 'rockSmall': [('rock', thin(outcrop(21, MAIN[:1]), 26))], 'balanced': [('rock', balanced())],
    'joshua0': joshua(3, A0), 'joshua1': joshua(8, A1), 'joshuaFar': joshua(3, A0[:3], 1), 'yucca': yucca(), 'creosote': creosote(), 'sage': [('leaf', bush(2, [(.55, (0, 0, .35)), (.42, (.5, .2, .28)), (.4, (-.4, .35, .25)), (.4, (-.1, -.5, .26))], 72))], 'sageFar': [('leaf', bush(2, [(.8, (0, 0, .35))], 26))], 'tumble': [('dry', bush(12, [(.42, (0, 0, .42))], 44))], 'barrel': barrel(),
    **{k: body(k) for k in ('guard', 'look', 'tech', 'coat', 'suit', 'kneel', 'fan')}, 'visitor0': visitor(0), 'visitor1': visitor(1),
    'patrol': patrol(), 'tanker': tanker(), 'tug': tug(), 'helicopter': helicopter(), 'caravan': caravan(), 'saloon': saloon(), 'lorry': lorry(), 'craft': craft(), 'tarp': [('canvas', drape(8.6, 2.3, 4.2, 1.1, n=30, low=.05))], 'needle': needle(), 'wing': wing(), 'arrow': arrow()}
export(SETS, 'area51')
