# The sculpted shapes of "paris": plane trees, parked cars, Parisians, the metro entrance and the street furniture, the barge, the delivery truck, the courier, the trophies of the great arch.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/paris.py -- src/maps/paris/shapes-paris-blender.js
# Street furniture: long along X, front towards -Y (+Z of the game: the roadway). Vehicles and people: front towards +X.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def lathe(P, n=8, at=(0, 0, 0), s=(1, 1), turn=0): # a turned piece: profile P = [(radius, height), ...] from the bottom up, n sides
    bm = bmesh.new(); L = [[bm.verts.new((at[0] + math.cos(turn + k * 2 * math.pi / n) * r * s[0], at[1] + math.sin(turn + k * 2 * math.pi / n) * r * s[1], at[2] + z)) for k in range(n)] for r, z in P]
    for a, b in zip(L, L[1:]):
        for k in range(n): j = (k + 1) % n; bm.faces.new((a[k], a[j], b[j], b[k]))
    bm.faces.new(list(reversed(L[0]))); bm.faces.new(L[-1]); return bm
def ring(r, t, at, n=12): # a thin hoop standing in the XZ plane (bicycle wheel)
    bm = bmesh.new(); L = [[bm.verts.new((at[0] + math.cos(a) * (r + dr), at[1] + dy, at[2] + math.sin(a) * (r + dr))) for dr, dy in ((0, -t), (t, 0), (0, t), (-t, 0))] for a in (k * 2 * math.pi / n for k in range(n))]
    for i in range(n):
        for k in range(4): bm.faces.new((L[i][k], L[i][(k + 1) % 4], L[(i + 1) % n][(k + 1) % 4], L[(i + 1) % n][k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def pipe(P, r, n=6): return [tube(a, b, r0, r1, n) for a, b, r0, r1 in zip(P, P[1:], r, r[1:])]
def drum(a, b, r0, r1, n=8): # a tube closed at its end b only: wheels, shields
    bm = tube(a, b, r0, r1, n); bm.normal_update(); d = (Vector(a) - Vector(b)).normalized(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) == n and f.normal.dot(d) > .9], context='FACES_ONLY'); return bm
def quad(*P): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in P]); return bm
def few(o, k): return bake(o, ('DECIMATE', dict(ratio=k)))
def O(*bms): return bake(obj(join(list(bms))), ('TRIANGULATE', {}))
def moved(bm, at, k=1, rz=0):
    c, s = math.cos(rz) * k, math.sin(rz) * k
    for v in bm.verts: x, y, z = v.co; v.co = Vector((x * c - y * s + at[0], x * s + y * c + at[1], z * k + at[2]))
    return bm

# ---- plane tree, 11.5 m: bare trunk up to 3.6 m, a fork, one branch under each leaf mass, sky between the masses
def platane(seed, lobes, fine, bark):
    rnd = random.Random(seed); k = (rnd.uniform(-.18, .18), rnd.uniform(-.18, .18)); fork = Vector((k[0], k[1], 3.7)); wood = [tube((0, 0, -.4), (0, 0, .5), .46, .33), tube((0, 0, .4), fork, .33, .27)]
    for r, at in lobes:
        at = Vector(at); knee = fork.lerp(at, .45) + Vector((at.x * .16, at.y * .16, -.25)); wood += [tube(fork, knee, .2, .14, 7), tube(knee, at, .14, .07, 6)]
    return [('bois', fuse(wood, .1, bark))] + [('feuille', few(obj(ball(r, (1.12, 1.12, .82), at, .55, 1.0, seed * 3 + i * 7)), fine)) for i, (r, at) in enumerate(lobes)]
T0 = [(1.75, (.2, .1, 9.7)), (1.6, (1.9, .5, 8.2)), (1.55, (-1.5, 1.4, 8.4)), (1.6, (-1.2, -1.6, 8.0)), (1.3, (1.3, -2.1, 7.0)), (1.25, (.6, 2.5, 6.9)), (1.2, (-2.7, -.1, 6.7)), (1.1, (2.9, -.7, 6.4))]
T1 = [(1.7, (-.3, .2, 10.1)), (1.55, (1.5, -.9, 8.9)), (1.6, (-1.8, -.6, 8.3)), (1.5, (.2, 1.9, 8.2)), (1.3, (2.4, 1.2, 7.1)), (1.2, (-.9, -2.5, 7.0)), (1.2, (-2.5, 1.6, 6.6))]

# ---- parked cars: a body profile, a cabin narrower at the roof, glass between its pillars, wheels proud of the arches
def prof(P, w0, w1): # an extruded side profile, points (along, up), half-widths at the bottom and at the top
    bm = bmesh.new(); hi = max(p[1] for p in P); lo = min(p[1] for p in P); S = [[bm.verts.new((x, s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), z)) for x, z in P] for s in (-1, 1)]
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
    bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def lune(x, s, y, z, r, n=8): return quad(*[(x + math.cos(k * math.pi / (n - 1)) * r, s * y, z + math.sin(k * math.pi / (n - 1)) * r) for k in range(n)][::-s]) # the dark half-moon of a wheel arch
def voiture(P, cab, w, r, axles, post, lamp): # cab = [x and z of: foot of the windscreen, top of it, back of the roof, foot of the rear window]
    (xa, za), (xb, zb), (xc, zc), (xd, zd) = cab; w0, w1 = w * .94, w * .74; W = lambda z: w0 + (w1 - w0) * (z - za) / (zb - za); at = lambda u, v: ((xd + (xc - xd) * v) * (1 - u) + (xa + (xb - xa) * v) * u, za + (zb - za) * v)
    def side(u0, u1): return [quad(*[(x, s * (W(z) + .015), z) for x, z in (at(u0, .12), at(u1, .12), at(u1, .86), at(u0, .86))][::-s]) for s in (-1, 1)]
    def end(x0, x1, d): return quad(*[(x0 + (x1 - x0) * v + d, y * (W(za + (zb - za) * v) - .1), za + (zb - za) * v + .012) for y, v in ((-1, .1), (1, .1), (1, .9), (-1, .9))][::1 if d > 0 else -1])
    glass = side(.1, post) + side(post + .05, .9) + [end(xa, xb, .02), end(xd, xc, -.02)]
    x0 = min(p[0] for p in P); x1 = max(p[0] for p in P); tyre = [drum((x, s * (w - .2), r), (x, s * (w + .02), r), r, r, 9) for x in axles for s in (-1, 1)]; arch = [lune(x, s, w + .006, r + .02, r + .07) for x in axles for s in (-1, 1)]
    hub = [lune(x, s, w + .03, r, r * .52, 7) for x in axles for s in (-1, 1)] + [quad(*[(x + math.cos(k * math.pi / 6) * r * .52, s * (w + .03), r - math.sin(k * math.pi / 6) * r * .52) for k in range(7)][::s]) for x in axles for s in (-1, 1)]
    return [('caisse', bevel(prof(P, w, w * .94), .06)), ('caisse', bevel(prof([(xa, za - .05), (xb, zb), (xc, zc), (xd, zd - .05)], w0, w1), .05)), ('vitre', O(*glass)),
        ('noir', O(*tyre, *arch, box(x1 - x0 - .3, w * 1.8, .12, ((x0 + x1) / 2, 0, .24)), box(.04, w * 1.1, .14, (x1 - .02, 0, lamp - .02)))), ('chrome', O(*hub, box(.12, w * 1.96, .11, (x1 + .02, 0, .42)), box(.12, w * 1.96, .11, (x0 - .02, 0, .44)), *[box(.06, .24, .17, (x1 - .01, s * (w - .2), lamp)) for s in (-1, 1)], box(.03, .4, .11, (x0 - .02, 0, .6)))),
        ('rouge', O(*[box(.05, .16, .2, (x0 - .005, s * (w - .16), lamp - .02)) for s in (-1, 1)]))]
CITADINE = voiture([(-1.76, .28), (1.72, .28), (1.8, .5), (1.72, .74), (.98, .9), (-1.7, .93), (-1.84, .62)], [(1.02, .9), (.48, 1.4), (-1.3, 1.42), (-1.76, .92)], .77, .29, (-1.18, 1.16), .5, .62)
BERLINE = voiture([(-2.1, .28), (2.08, .28), (2.2, .5), (2.08, .74), (1.02, .88), (-1.42, .9), (-2.1, .82), (-2.22, .56)], [(1.06, .87), (.36, 1.38), (-.92, 1.39), (-1.62, .89)], .85, .31, (-1.32, 1.34), .46, .62)
def fourgon(): # small delivery van, 4.2 m: rounded nose, tall ribbed box
    v = voiture([(-1.2, .3), (1.86, .3), (1.96, .55), (1.84, .86), (1.3, 1.02), (-1.2, 1.02)], [(1.3, 1.0), (.86, 1.68), (0, 1.72), (-.3, 1.0)], .84, .32, (-1.42, 1.24), .4, .7)
    ribs = [box(.05, 1.78, 1.18, (x, 0, 1.24)) for x in (-1.85, -1.4, -.95, -.5)]
    return v + [('caisse', bevel(join([box(2.06, 1.72, 1.5, (-1.16, 0, 1.14))]), .1)), ('caisse', O(*ribs)), ('noir', O(box(.03, .03, 1.3, (-2.2, 0, 1.14)), box(.03, .5, .05, (-2.21, .2, 1.2)))), ('vitre', O(*[box(.03, .5, .36, (-2.195, s * .34, 1.58)) for s in (-1, 1)])), ('rouge', O(*[box(.05, .1, .24, (-2.2, s * .76, .72)) for s in (-1, 1)]))]

# ---- Parisians, 1.75 m, front +X. coat: a long coat to the knee and a bag; otherwise jacket and beret
def parisien(pose, coat=0):
    parts = [(z, few(o, .32)) for z, o in person(pose) if z not in ('chaume', 'noir')]; z = -.36 if pose == 1 else 0
    parts += [('noir', obj(join([box(.27, .11, .09, ((.44 if pose == 1 else .04), s * .145, .045)) for s in (-1, 1)])))]
    if coat: parts += [('chemise', O(lathe([(.3, .55), (.27, .85), (.2, 1.12)], 7))), ('sac', O(box(.14, .3, .26, (0, -.42, .78)), box(.02, .02, .4, (0, -.42, 1.05)))), ('cheveux', few(obj(ball(.15, (1, 1.05, 1.15), (-.035, 0, 1.64), 0, 1, 0, 2)), .3))]
    else: parts += [('beret', few(obj(ball(.16, (1.1, 1.05, .45), (-.01, .02, 1.745 + z), 0, 1, 0, 2)), .3)), ('cheveux', few(obj(ball(.128, (1, 1.04, .9), (-.03, 0, 1.64 + z), 0, 1, 0, 2)), .2))]
    return parts
def stick(a, b, r): bm = tube(a, b, r, r, 3); bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.calc_center_median().z - a[2]) < 1e-3 or abs(f.calc_center_median().z - b[2]) < 1e-3], context='FACES_ONLY'); return bm # a thin upright leg, open at both ends
CHAISE = [('canne', O(lathe([(.21, .44), (.22, .48)], 6), box(.4, .035, .3, (0, .2, .76)))), ('fer', O(*[stick((sx * .17, sy * .16, 0), (sx * .17, sy * .16, .45), .03) for sx in (-1, 1) for sy in (-1, 1)], *[stick((sx * .19, .2, .44), (sx * .19, .2, .95), .025) for sx in (-1, 1)]))]
GUERIDON = [('marbre', O(drum((0, 0, .72), (0, 0, .76), .36, .36, 8))), ('fer', O(lathe([(.24, 0), (.05, .09), (.04, .72)], 4))), ('tasse', O(stick((.12, .1, .76), (.12, .1, .86), .06), stick((-.1, -.06, .76), (-.1, -.06, .98), .045)))]

# ---- metro entrance around 1900, long along X, open towards +X: cast-iron railing with shields on three sides, two plant-like stems that bend over the stair, amber globes, a sign between them (lettering added by the game)
def metro():
    fer, bou, clair = [], [], []
    for s in (-1, 1):
        y = s * 1.35; fer += pipe([(2.4, y, 0), (2.4, y * 1.02, 1.3), (2.36, y * 1.06, 2.5), (2.3, y * .98, 3.4), (2.34, y * .72, 3.95), (2.44, y * .5, 3.98), (2.5, y * .42, 3.72)], [.15, .1, .085, .1, .09, .07, .1], 7)
        fer += [ball(.17, (1, 1, .6), (2.4, y, .1), 0, 1, 0, 2), ball(.15, (.7, 1, 1.3), (2.34, y * 1.03, 2.5), 0, 1, 0, 2), ball(.13, (1, 1, .8), (2.5, y * .42, 3.7), 0, 1, 0, 2)]
    rail = [tube((-2.4, s * 1.35, 1.04), (2.4, s * 1.35, 1.04), .055, .055, 5) for s in (-1, 1)] + [tube((-2.4, -1.35, 1.04), (-2.4, 1.35, 1.04), .055, .055, 5)] + [box(4.9, .16, .16, (0, s * 1.35, .08)) for s in (-1, 1)] + [box(.16, 2.8, .16, (-2.4, 0, .08))]
    for x in (-2.4, -1.6, -.8, 0, .8, 1.6): rail += [box(.07, .07, 1.0, (x, s * 1.35, .54)) for s in (-1, 1)]; bou += [drum((x + .4, s * 1.32, .56), (x + .4, s * 1.38, .56), .3, .3, 6) for s in (-1, 1)]; clair += [drum((x + .4, s * 1.3, .56), (x + .4, s * 1.4, .56), .15, .12, 6) for s in (-1, 1)]
    for y in (-.9, 0, .9): bou.append(drum((-2.37, y, .56), (-2.43, y, .56), .34, .34, 6)); clair.append(drum((-2.35, y, .56), (-2.45, y, .56), .17, .17, 6))
    rail += [box(.07, .07, 1.0, (-2.4, y, .54)) for y in (-.45, .45)]
    return [('fer', fuse(fer, .045, 220)), ('fer', O(*rail)), ('fer', O(*bou, box(.1, 2.5, .62, (2.32, 0, 2.78)))), ('clair', O(*clair)), ('lueur', few(obj(join([ball(.2, (.85, .85, 1.35), (2.52, s * .56, 3.5), 0, 1, 0, 2) for s in (-1, 1)])), .25)),
        ('trou', O(quad((-2.32, -1.28, .02), (.7, -1.28, .02), (.7, 1.28, .02), (-2.32, 1.28, .02)))), ('marche', O(*[box(.24, 2.5, .03, (.9 + k * .34, 0, .02 + k * .012)) for k in range(5)]))]
KIOSQUE = [('vert', O(lathe([(1.5, 0), (1.5, .3), (1.36, .38), (1.36, 2.35), (1.6, 2.42), (1.78, 2.62), (1.78, 2.78), (1.62, 2.8), (1.45, 3.1), (1.12, 3.42), (.62, 3.66), (.3, 3.74), (.34, 3.95), (.22, 4.05), (.05, 4.55)], 8, (0, 0, 0), (1.05, .86), math.pi / 8))),
    ('or', O(lathe([(1.8, 2.66), (1.81, 2.72)], 8, (0, 0, 0), (1.05, .86), math.pi / 8))), ('presse', O(box(1.0, .06, 1.1, (0, -1.13, 1.75)), box(.9, .3, .5, (0, -1.3, .82)), box(.9, .06, 1.7, (0, 1.12, 1.35)), box(.06, .85, 1.7, (1.36, 0, 1.35)), box(.06, .85, 1.7, (-1.36, 0, 1.35)))),
    ('vert', O(box(1.3, .5, .05, (0, -1.36, .54)), *[box(.06, .4, .5, (s * .58, -1.32, .3)) for s in (-1, 1)], box(1.5, .75, .05, (0, -1.6, 2.36))))]
COLONNE = [('vert', O(lathe([(.86, 0), (.86, .28), (.74, .36), (.74, .62), (.68, .66)], 10), lathe([(.72, 3.42), (.98, 3.55), (1.0, 3.72), (.9, 3.8), (.86, 4.0), (.66, 4.3), (.34, 4.5), (.14, 4.56), (.18, 4.72), (.02, 5.1)], 10))), ('affiche', O(lathe([(.68, .64), (.68, 3.44)], 10)))]
LAMPADAIRE = [('fer', O(lathe([(.3, 0), (.3, .35), (.18, .5), (.16, 1.0), (.09, 1.15), (.07, 5.95), (.13, 6.05), (.06, 6.2), (.17, 6.56)], 6), box(.9, .06, .06, (0, 0, 5.75)), lathe([(.37, 7.2), (.28, 7.34), (.03, 7.7)], 6))), ('lueur', O(lathe([(.17, 6.56), (.31, 7.2)], 6)))]
BANC = [('vert', O(*[box(1.9, .1, .045, (0, y, .45)) for y in (-.22, -.08, .06)], *[box(1.9, .04, .12, (0, .16 + k * .03, .62 + k * .16)) for k in (0, 1)])), ('fer', O(*[b for s in (-1, 1) for b in (box(.06, .5, .06, (s * .8, -.03, .4)), box(.06, .06, .42, (s * .8, -.24, .2)), box(.06, .07, .84, (s * .8, .19, .42)))]))]
def fontaine(): # cast-iron drinking fountain, 2.7 m: four draped figures hold up a pointed dome with fish-scale ribs
    F = [t for k in range(4) for a in [k * math.pi / 2 + .785] for c, s in [(math.cos(a), math.sin(a))] for t in (tube((c * .27, s * .27, 1.05), (c * .3, s * .3, 1.62), .13, .09, 6), ball(.075, (1, 1, 1.15), (c * .3, s * .3, 1.78), 0, 1, 0, 1), tube((c * .3, s * .3, 1.6), (c * .34, s * .34, 1.98), .045, .045, 4))]
    return [('vert', O(lathe([(.52, 0), (.52, .2), (.36, .28), (.32, .8), (.46, .92), (.46, 1.05)], 8), *F, lathe([(.48, 1.95), (.52, 2.05), (.46, 2.12), (.34, 2.36), (.16, 2.5), (.08, 2.56), (.1, 2.66), (.02, 2.85)], 8)))]
BOITE = [('vert', O(box(2, .72, .34, (0, 0, .17)), *[box(.05, .74, .36, (s * 1.0, 0, .17)) for s in (-1, 1)], moved(box(2.04, .05, .8, (0, 0, .4)), (0, .4, .3)), box(2.04, .5, .05, (0, .14, 1.12)))), ('livre', O(box(1.88, .5, .16, (0, -.08, .4)), box(1.88, .06, .5, (0, .34, .72))))]
def peniche(): # river barge converted to a home, 30 m, bow +X, origin at the waterline
    ST = [(-15, 1.7, 1.25, -.2), (-14, 2.3, 1.15, -.8), (-10, 2.5, 1.0, -.8), (10, 2.5, 1.05, -.8), (13, 2.1, 1.45, -.8), (14.6, 1.1, 1.9, -.6), (15.3, .1, 2.2, .1)]; bm = bmesh.new(); L = []; dk = []
    for x, w, g, k in ST: L.append([bm.verts.new((x, y, z)) for y, z in ((-w, g), (-w, .1), (-w * .8, k), (w * .8, k), (w, .1), (w, g))])
    for a, b in zip(L, L[1:]):
        for i in range(5): bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
    bm.faces.new(L[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for (x0, w0, g0, _), (x1, w1, g1, _) in zip(ST, ST[1:]): dk.append(quad((x0, -w0, g0 - .2), (x1, -w1, g1 - .2), (x1, w1, g1 - .2), (x0, w0, g0 - .2)))
    rub = [tube((a[0], s * a[1], a[2]), (b[0], s * b[1], b[2]), .1, .1, 5) for a, b in zip(ST, ST[1:]) for s in (-1, 1)]
    port = [box(.75, 3.66, .55, (x, 0, 1.5)) for x in (-6, -4, -2, 0, 2, 4, 6, 8)]
    return [('coque', O(bm)), ('blanc', O(*rub)), ('pont', O(*dk)), ('cabine', bevel(join([box(17, 3.6, 1.25, (1, 0, 1.35)), box(3.4, 3, 2.3, (-11.2, 0, 1.95))]), .08)), ('blanc', O(box(17.4, 3.9, .1, (1, 0, 2.02)), box(3.9, 3.5, .12, (-11.2, 0, 3.14)))), ('vitre', O(*port, box(3.44, 2.3, .7, (-11.2, 0, 2.5)), box(2.6, 3.04, .7, (-11.2, 0, 2.5)), *[box(1.6, 1.2, .22, (x, 0, 2.14)) for x in (-3, 3)])),
        ('fer', O(tube((-13.4, 0, 1.1), (-13.4, 0, 4.4), .05, .04, 5), tube((12.4, 0, 1.2), (12.4, 0, 4.2), .09, .06, 5), lathe([(.16, 3.1), (.16, 4)], 6, (-10.4, .9, 0)), *[box(.5, .3, .35, (13.4, s * .6, 1.5)) for s in (-1, 1)])), ('pot', O(*[lathe([(.24, 2.07), (.32, 2.45)], 6, (x, y, 0)) for x, y in ((-6.6, 1.2), (-5.7, 1.3), (7.4, -1.2), (8.4, 1.1), (5.6, 1.3))])),
        ('feuille', few(obj(join([ball(r, (1, 1, 1.1), (x, y, 2.45 + r * .8), .4, 2, x, 2) for x, y, r in ((-6.6, 1.2, .5), (-5.7, 1.3, .4), (7.4, -1.2, .6), (8.4, 1.1, .45), (5.6, 1.3, .4))])), .12))]
def coursier(): # newspaper boy on his bicycle, rides towards +X, bundle of papers on the rack
    V = [ring(.34, .03, (x, 0, .36)) for x in (-.54, .54)]; cadre = [tube(a, b, .028, .028, 4) for a, b in (((-.54, 0, .36), (-.08, 0, .34)), ((-.08, 0, .34), (-.2, 0, .86)), ((-.2, 0, .8), (.4, 0, .86)), ((-.08, 0, .34), (.4, 0, .82)), ((.54, 0, .36), (.36, 0, 1.0)), ((-.54, 0, .36), (-.2, 0, .8)), ((.36, -.27, 1.03), (.36, .27, 1.03)))]
    jambes = [t for s, k in ((-1, (.02, .5)), (1, (.16, .72))) for t in (tube((-.2, s * .1, .95), (k[0] + .14, s * .12, k[1] + .2), .09, .07, 6), tube((k[0] + .14, s * .12, k[1] + .2), (k[0] - .08, s * .13, k[1] - .22), .07, .05, 6))]
    haut = [tube((-.2, 0, .95), (.1, 0, 1.45), .17, .19, 7), ball(.2, (.8, 1.1, .7), (.1, 0, 1.44), 0, 1, 0, 2)] + [t for s in (-1, 1) for t in (tube((.1, s * .22, 1.46), (.24, s * .28, 1.2), .07, .055, 6), tube((.24, s * .28, 1.2), (.38, s * .24, 1.05), .055, .045, 6))]
    return [('noir', O(*V, box(.24, .16, .06, (-.22, 0, .9)))), ('cadre', O(*cadre, box(.36, .24, .03, (-.6, 0, .78)))), ('pantalon', fuse(jambes, .035, 90)), ('chemise', fuse(haut, .035, 100)), ('peau', few(obj(ball(.125, (1, .92, 1.15), (.2, 0, 1.68), 0, 1, 0, 2)), .3)), ('beret', few(obj(join([ball(.15, (1.1, 1.05, .5), (.18, 0, 1.78), 0, 1, 0, 2), box(.14, .2, .025, (.32, 0, 1.74))])), .4)), ('papier', bevel(join([box(.42, .36, .3, (-.6, 0, .95))]), .03)), ('sac', O(box(.34, .12, .3, (-.02, -.26, 1.06))))]
def camion(): # delivery truck, 9 x 2.5 m on the ground (the solid box of sim.js), front +X: refrigerated box, rounded cab over the engine
    cab = bevel(prof([(2.1, .55), (4.4, .55), (4.5, .95), (4.42, 1.75), (4.05, 2.75), (3.8, 2.86), (2.1, 2.86)], 1.2, 1.1), .1); roues = [drum((x, s * .86, .5), (x, s * 1.22, .5), .5, .5, 10) for x in (-3.1, -2.0, 3.2) for s in (-1, 1)]
    pare = quad((4.44, -.98, 1.78), (4.44, .98, 1.78), (4.115, .92, 2.62), (4.115, -.92, 2.62)); lat = [quad(*[(x, s * (1.2 - .1 * (z - .55) / 2.31 + .015), z) for x, z in ((2.75, 1.75), (4.15, 1.75), (3.92, 2.55), (2.75, 2.55))][::-s]) for s in (-1, 1)]
    return [('caisse', bevel(join([box(6.3, 2.5, 2.7, (-1.35, 0, 2.2))]), .07)), ('cabine', cab), ('vitre', O(pare, *lat)), ('noir', O(*roues, box(8.7, 1.1, .3, (0, 0, .7)), box(.12, 1.7, .4, (4.44, 0, 1.2)), *[box(1.3, .1, .4, (.4, s * 1.1, .62)) for s in (-1, 1)], *[box(.1, .2, .42, (4.2, s * 1.18, 2.1)) for s in (-1, 1)], box(.02, .04, 2.4, (-4.51, 0, 2.2)))),
        ('chrome', O(box(.14, 2.4, .26, (4.43, 0, .72)), box(.1, 2.3, .16, (-4.45, 0, .72)), box(.8, 1.5, .7, (2.0, 0, 3.05)), *[drum((x, s * 1.2, .5), (x, s * 1.24, .5), .26, .22, 8) for x in (-3.1, -2.0, 3.2) for s in (-1, 1)], *[box(.08, .34, .2, (4.47, s * .86, 1.02)) for s in (-1, 1)], *[box(.05, .05, 2.2, (-4.5, s * .3, 2.2)) for s in (-1, 1)])),
        ('orange', O(*[box(.08, .16, .2, (4.47, s * 1.1, 1.05)) for s in (-1, 1)], *[box(.1, .28, .22, (-4.47, s * 1.04, .98)) for s in (-1, 1)], *[box(.2, .14, .12, (-4.3, s * 1.1, 3.6)) for s in (-1, 1)])), ('rouge', O(*[box(.1, .3, .16, (-4.47, s * 1.04, 1.18)) for s in (-1, 1)]))]
def trophee(): # sculpted group on a pier of the great arch, 7 m wide, 11 m high, in high relief on its plinth, front -Y: a winged figure above five standing ones
    def fig(at, k, arm): return [moved(b, at, k, -math.pi / 2) for b in (lathe([(.3, 0), (.24, .5), (.17, 1.0)], 7), ball(.21, (.8, 1.1, 1.3), (0, 0, 1.25), 0, 1, 0, 2), ball(.13, (1, .95, 1.2), (.03, 0, 1.68), 0, 1, 0, 2), tube((0, .22, 1.42), (.16, .4, 1.1 + arm), .075, .06, 6), tube((0, -.22, 1.42), (.1, -.42, 1.2 - arm * .3), .075, .06, 6))]
    P = [box(7, 1.0, 1.1, (0, .4, .5)), box(6, .5, 7.2, (0, .72, 4.4))]
    for x, z, y, k, a in ((-2.5, 1, .1, 2.6, .5), (-1.2, 1, -.25, 2.9, .8), (.2, 1, -.4, 2.5, .2), (1.5, 1, -.2, 2.8, .7), (2.6, 1, .1, 2.5, .3), (0, 5.4, .1, 2.9, .9)): P += fig((x, y, z), k, a)
    P += [t for s in (-1, 1) for t in (tube((s * .4, .3, 9.0), (s * 1.9, .45, 10.6), .42, .3, 6), tube((s * 1.7, .45, 10.5), (s * 2.9, .5, 8.7), .34, .08, 6), tube((s * 2.4, .1, 3.5), (s * 2.9, .2, 9.0), .09, .07, 5))]
    return [('pierre', fuse(P, .16, 400))]
def scooter(): # 1.75 m, front +X, on its stand
    shell = [ball(.3, (1.35, .62, .85), (-.48, 0, .58), 0, 1, 0, 2), tube((-.2, 0, .3), (.42, 0, .3), .1, .1, 6), box(.62, .34, .07, (.1, 0, .27)), tube((.4, 0, .3), (.55, 0, .98), .13, .08, 8), box(.07, .44, .55, (.43, 0, .58)), ball(.17, (1.2, .55, .7), (.66, 0, .48), 0, 1, 0, 2)]
    return [('caisse', fuse(shell, .04, 150)), ('noir', O(wheel(.68, 0, .23, .23, .1, 9), wheel(-.6, 0, .23, .23, .11, 9), box(.62, .28, .1, (-.42, 0, .87)), box(.05, .66, .05, (.52, 0, 1.05)))), ('chrome', O(box(.08, .16, .14, (.62, 0, 1.0)), wheel(.68, 0, .23, .11, .13, 6), wheel(-.6, 0, .23, .11, .14, 6)))]

export({'plane0': platane(1, T0, .1, 90), 'plane1': platane(5, T1, .1, 90), 'planeFar': platane(1, [(2.6, (0, 0, 9.0)), (2.0, (1.7, .8, 7.3)), (2.0, (-1.6, -.6, 7.2))], .09, 16), 'citadine': CITADINE, 'berline': BERLINE, 'fourgon': fourgon(), 'debout': parisien(0), 'assis': parisien(1), 'manteau': parisien(0, 1), 'chaise': CHAISE, 'gueridon': GUERIDON,
    'metro': metro(), 'kiosque': KIOSQUE, 'colonne': COLONNE, 'lampadaire': LAMPADAIRE, 'banc': BANC, 'fontaine': fontaine(), 'boite': BOITE, 'peniche': peniche(), 'coursier': coursier(), 'camion': camion(), 'trophee': trophee(), 'scooter': scooter()}, 'paris')
