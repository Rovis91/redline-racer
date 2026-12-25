# The organic shapes of "barrage" and its machines, modelled by script: firs, larches, birches, rock cuts, workers, the builders' monument, trucks, buses, cars, rolling stock, turbine wheel, generator, transformer, boat, helicopter.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/barrage.py -- src/maps/barrage/shapes-barrage-blender.js
# Vehicles have their nose towards +X; rock faces look towards -X. The zones are colours, given in shapes-barrage-sculpt.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def M(*bms): return bake(obj(join(list(bms))), ('TRIANGULATE', {}))
def thin(o, tris): return bake(o, ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=min(1, tris / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))))
def bev(bm, w): o = bevel(bm, w); b = bmesh.new(); b.from_mesh(o.data); bpy.data.objects.remove(o); return b
def faces(tris): # an open mesh from triangles given by their points (boughs, blades: drawn on both sides)
    bm = bmesh.new()
    for t in tris: bm.faces.new([bm.verts.new(p) for p in t])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); return obj(bm)
def cyl(a, b, r0, r1, n=8, ends=1): # a tube with only the caps that show: 1 = the one at b, 0 = none
    bm = tube(a, b, r0, r1, n); d = (Vector(b) - Vector(a)).normalized(); bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.normal.dot(d)) > .99 and (not ends or f.normal.dot(d) < 0)], context='FACES'); return bm
def limb(a, b, r0, r1, n=3): return cyl(a, b, r0, r1, n, 0) # a branch, a rail
def disc(c, d, r, n=6): # a flat round seen from the side d
    d = Vector(d).normalized(); q = Vector((0, 0, 1)).rotation_difference(d); bm = bmesh.new(); bm.faces.new([bm.verts.new(q @ Vector((math.cos(i * 6.2832 / n) * r, math.sin(i * 6.2832 / n) * r, 0)) + Vector(c)) for i in range(n)]); return bm
def spike(a, b, r): # a branch that ends in a point: three faces
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized() * r; w = d.cross(u); bm = bmesh.new(); e = bm.verts.new(b); q = [bm.verts.new(a + u * math.cos(k) + w * math.sin(k)) for k in (0, 2.09, 4.19)]; [bm.faces.new((q[k], q[(k + 1) % 3], e)) for k in range(3)]; return bm
def prof(P, w0, w1): # an extruded side profile: points (along X, up), half-widths at the sill and at the roof
    bm = bmesh.new(); hi = max(p[1] for p in P); lo = min(p[1] for p in P); S = [[bm.verts.new((x, s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), z)) for x, z in P] for s in (-1, 1)]
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
    bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def quad(*pts): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); return bm

# ---- trees
def tier(rnd, z, r, drop, arms, a0, off=(0, 0), skip=(), far=0): # one storey of a fir: boughs around the trunk, each a ridge that droops to its tip
    G = []; c = Vector((off[0], off[1], 0)); top = Vector((off[0] * .4, off[1] * .4, z + r * .36)); P = lambda a, d, h: c + Vector((math.cos(a) * d, math.sin(a) * d, h)); st = math.pi / arms; R = [rnd.uniform(.78, 1.18) for _ in range(arms)]; D = [rnd.uniform(.75, 1.3) for _ in range(arms)]
    notch = [P(a0 + (2 * i + 1) * st, r * .46, z - drop * .32) for i in range(arms)]
    for i in range(arms):
        a = a0 + 2 * i * st + rnd.uniform(-.15, .15); L, N = notch[i - 1], notch[i]; tip = P(a, r * R[i], z - drop * D[i]); mid = P(a, r * R[i] * .55, z - drop * .16 + r * .06)
        if i not in skip: G += [(top, L, tip), (top, tip, N)] if far else [(top, L, mid), (top, mid, N), (L, tip, mid), (mid, tip, N)]
    return G
def fir(seed, H, r0, tiers, z0, droop, arms=5, lean=0, gaps={}, far=0, top=1): # H to the top, r0 the reach of the lowest boughs, z0 their height; top = 0: the leader is dead
    rnd = random.Random(seed); G = []
    for i in range(tiers):
        t = i / (tiers - .35); r = r0 * (1 - t) ** .85 * rnd.uniform(.88, 1.12) + .35; z = z0 + (H - z0 - 1) * t; k = lean * t * t; G += tier(rnd, z, r, r * droop, arms, rnd.uniform(0, 6), (k, 0), gaps.get(i, ()), far)
    e = Vector((lean, 0, H)); q = Vector((lean * .86, 0, H - 1.9)); ring = [q + Vector((math.cos(a) * .34, math.sin(a) * .34, 0)) for a in (0, 2.1, 4.2)]; G += [(ring[j - 1], ring[j], e) for j in range(3)] if top else []; k = r0 / 3
    wood = [limb((0, 0, -1.2), (0, 0, z0 + 1), .36 * k, .25 * k, 5), limb((0, 0, z0 + 1), (lean * .8, 0, H - (1.5 if top else -.6)), .25 * k, .05, 3)] if not far else [limb((0, 0, -1.2), (0, 0, z0 + 1.6), .36 * k, .25 * k, 3)]
    if not far and z0 > 2: wood += [spike((0, 0, z0 * f), (math.cos(a) * .9, math.sin(a) * .9, z0 * f - .15), .05) for f, a in ((.55, 1), (.75, 3.4), (.88, 5.2))] # dead stubs under the crown
    return [('bark', obj(join(wood))), ('leaf', faces(G))]
def haze_fir(): # the forest of the far slopes: two ragged skirts and a point
    rnd = random.Random(4); G = []
    for z, r, h in ((1.4, 2.9, 7), (6.2, 2, 8.4)):
        R = [Vector((math.cos(a) * r * rnd.uniform(.8, 1.2), math.sin(a) * r * rnd.uniform(.8, 1.2), z + rnd.uniform(-.7, .7))) for a in (0, 1.25, 2.5, 3.8, 5)]; G += [(R[i - 1], R[i], Vector((0, 0, z + h))) for i in range(5)]
    return [('leaf', faces(G))]
def larch(seed, H, n, far=0): # light and airy in May: a straight mast, level branches, short curtains of new needles hanging under them
    rnd = random.Random(seed); wood = [limb((0, 0, -1.2), (.1, 0, H * .55), .33, .2, 5 if not far else 3), limb((.1, 0, H * .55), (.2, .1, H), .2, .03, 3)]; T = []
    for i in range(n):
        t = i / (n - 1); z = H * (.24 + .72 * t); L = (3.3 * (1 - t) ** .75 + .5) * rnd.uniform(.72, 1.2); a = i * 2.4 + rnd.uniform(-.3, .3); u = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-u.y, u.x, 0)); p = Vector((.1 + .1 * t, .05 * t, z)); e = p + u * L + Vector((0, 0, L * rnd.uniform(-.16, .1)))
        if not far: wood.append(spike(p, e, .08))
        m = p.lerp(e, .5) + Vector((0, 0, .12)); b = p.lerp(e, .12); w = L * .34; d = Vector((0, 0, .34 + L * .16))
        if far: T += [(b, m + s * w - d, e), (b, e, m - s * w - d)]; continue
        for f0, f1, k in ((.1, .5, .3), (.42, .78, .24), (.7, 1.06, .15)): # along the branch: tufts that hang on both sides and below, shorter towards the tip
            q0, q1 = p.lerp(e, f0), p.lerp(e, f1); q = p.lerp(e, (f0 + f1) / 2); T += [(q0, q + s * L * k - Vector((0, 0, .25 + L * k * rnd.uniform(.5, .9))), q1), (q0, q1, q - s * L * k - Vector((0, 0, .25 + L * k * rnd.uniform(.5, .9))))]
    T += [(Vector((.2 + math.cos(a) * .4, .1 + math.sin(a) * .4, H - 1.6)), Vector((.2 + math.cos(a + 2.1) * .4, .1 + math.sin(a + 2.1) * .4, H - 1.6)), Vector((.2, .1, H + .5))) for a in (0, 2.1, 4.2)]
    return [('bark', obj(join(wood))), ('leaf', faces(T))]
def birch(seed, H, lobes, tris, far=0): # a white trunk, black at the forks and in rings, branches that carry a drooping crown
    rnd = random.Random(seed); k = (rnd.uniform(-.4, .4), rnd.uniform(-.4, .4)); fork = Vector((k[0], k[1], H * .5)); wood = [limb((0, 0, -.9), fork, .2, .13, 5 if not far else 3), limb(fork, (k[0] * 1.6, k[1] * 1.4, H * .9), .13, .03, 3)]; dark = []
    if not far:
        dark = [limb(Vector((0, 0, -.9)).lerp(fork, f), Vector((0, 0, -.9)).lerp(fork, f + d), .215 - .07 * f, .21 - .07 * f, 5) for f, d in ((.22, .05), (.5, .03), (.75, .02))]
        for i, (r, at) in enumerate(lobes): dark.append(spike(Vector((k[0], k[1], H * (.4 + .06 * i))), Vector(at), .07))
    leaf = [('leaf', thin(obj(ball(r, (1, 1, 1.3), at, .6, 1.5, seed * 5 + i * 9, 2)), tris)) for i, (r, at) in enumerate(lobes)]
    return [('white', obj(join(wood)))] + ([('dark', obj(join(dark)))] if dark else []) + leaf
B0 = [(1.05, (1.3, .3, 4.9)), (1.0, (-1.3, .6, 5.3)), (.95, (.1, -1.4, 5.7)), (1.0, (-.5, 1.1, 6.9)), (.95, (.9, -.3, 7.2)), (.9, (-.4, -.6, 8.1)), (.7, (.1, .1, 9.3))]; B1 = [(1.1, (.8, 1, 4.2)), (1.05, (-1.1, -.7, 4.7)), (1.0, (.7, -.9, 5.6)), (.95, (-.5, .7, 6.3)), (.85, (.3, -.1, 7.4)), (.6, (0, .1, 8.5))]
def bush(): return [('leaf', fuse([ball(.72, (1, 1, .75), (0, 0, .34), .4, 1.6, 11), ball(.5, (1, 1, .8), (.6, .2, .24), .4, 1.6, 12), ball(.46, (1, 1, .85), (-.45, -.45, .24), .4, 1.6, 13)], .1, 40))]
def stump(): return [('bark', M(limb((0, 0, -.5), (0, 0, .5), .5, .36, 8))), ('cut', M(disc((0, 0, .5), (0, 0, 1), .36, 8)))]
def deadtree(): # a drowned tree of the reservoir: a grey pole, a few broken arms
    return [('dead', obj(join([limb((0, 0, -4), (.3, .1, 4), .28, .18, 5), spike((.3, .1, 3.9), (.7, .1, 8.6), .18), spike((.2, 0, 2.2), (1.9, .4, 3.6), .11), spike((.3, .1, 3.6), (-1.3, -.5, 5), .1), spike((.45, .1, 5.4), (1.1, -.9, 6.4), .08), spike((.1, 0, 1), (-1, .9, 1.6), .1)])))]

# ---- rock
def ledges(seed, W, H, big=1): # a blasted rock cut, W along Y, H high, its face towards -X: tall split beds, each one set back from the one below; no back, no underside
    rnd = random.Random(seed); bms = []; z = -2; k = 0
    while z < H - .8:
        h = rnd.uniform(2.6, 3.8) * big + (1.2 if z < 0 else 0); y = -W / 2 - rnd.uniform(0, 1); top = min(H, z + h)
        while y < W / 2:
            w = rnd.uniform(2.6, 4.6) * big; d = k * .9 + rnd.uniform(-.7, .7); t2 = top + rnd.uniform(-.5, .5); bm = box(5, w * 1.07, t2 - z + .3, (d + 2.5, y + w / 2, (z + t2) / 2), rnd.uniform(-.15, .15)); lean = rnd.uniform(.15, .7)
            for v in bm.verts:
                if v.co.z > (z + top) / 2 and v.co.x < d + 2.5: v.co.x += lean; v.co.z += rnd.uniform(-.25, .25)
                v.co += Vector((rnd.uniform(-.22, .22), rnd.uniform(-.18, .18), 0))
            side = rnd.choice((-1, 1)); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(d + .7, y + (w - .5 if side > 0 else .5), 0), plane_no=Vector((-1, side * 1.1, .25)).normalized(), clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
            bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.x > .7 or f.normal.z < -.7], context='FACES'); bms.append(bm); y += w
        z = top; k += 1
    return [('rock', bake(obj(join(bms)), ('TRIANGULATE', {})))]
def rock(i): return [('rock', thin(outcrop((5, 9, 14)[i], R[i]), 56))]
R = [[(1, (1.3, 1, .9), (0, 0, .1), 9), (.5, (1, 1.2, .8), (1.1, .5, 0), 7), (.35, (1, 1, .8), (-1.1, -.6, 0), 6)], [(1, (.9, 1.1, 1.5), (0, 0, .3), 11), (.6, (1.2, 1, .9), (-.8, .8, 0), 7)], [(1, (1.6, 1, .6), (0, 0, .1), 9), (.7, (1, 1, .9), (.7, -.5, 0), 8), (.3, (1, 1, 1), (-1.4, .5, 0), 6)]]

# ---- people
def folk(pose): # 1.75 m, front towards +X, about 110 triangles. 0 worker in a hard hat, hand on the hip; 1 worker waving; 2 woman in a coat and headscarf, a bag; 3 man in a long coat and cap. Seen from 12 m at least
    k = 1; coat = pose in (2, 3); P = lambda *v: tuple(a * k for a in v)
    legs = [limb(P(0, s * .1, .95), P(.02 + s * .05, s * .13, .03), .1 * k, .075 * k, 4) for s in (-1, 1)]; shoes = [spike(P(-.09 + s * .05, s * .14, .06), P(.32 + s * .05, s * .15, .02), .1 * k) for s in (-1, 1)]
    body = [limb(P(0, 0, .5 if coat else .86), P(0, 0, 1.18), (.27 if coat else .2) * k, .19 * k, 6), cyl(P(0, 0, 1.18), P(0, 0, 1.48), .22 * k, .15 * k, 6)]
    A = {0: [((0, .2, 1.42), (-.05, .46, 1.16), (.1, .24, 1)), ((0, -.2, 1.42), (.02, -.33, 1.13), (.08, -.32, .86))], 1: [((0, .2, 1.42), (.06, .46, 1.62), (.1, .42, 1.95)), ((0, -.2, 1.42), (.02, -.33, 1.13), (.08, -.32, .86))], 2: [((0, .2, 1.42), (.03, .3, 1.13), (.1, .28, .84)), ((0, -.2, 1.42), (.02, -.3, 1.13), (.22, -.2, 1.05))]}[0 if pose in (0,) else 1 if pose == 1 else 2]
    arms = [t for a, b, c in A for t in (limb(P(*a), P(*b), .07 * k, .06 * k, 3), limb(P(*b), P(*c), .06 * k, .05 * k, 3))]; hands = [spike(P(*c), Vector(P(*c)) * 1.16 - Vector(P(*b)) * .16 + (Vector(P(*c)) - Vector(P(*b))) * .25, .06 * k) for _, b, c in A]
    head = [ball(.125 * k, (1, .92, 1.15), P(.02, 0, 1.63), 0, 1, 0, 1)]
    hat = {2: [ball(.15, (1, 1, 1.05), (-.025, 0, 1.65), 0, 1, 0, 1), spike((-.1, 0, 1.56), (-.2, 0, 1.36), .08)], 3: [cyl((0, 0, 1.68), (0, 0, 1.79), .14, .17, 6), quad((.08, -.12, 1.71), (.24, -.08, 1.69), (.24, .08, 1.69), (.08, .12, 1.71))]}.get(pose, [disc(P(.03, 0, 1.69), (0, 0, 1), .19 * k, 6), cyl(P(.02, 0, 1.68), P(.01, 0, 1.83), .15 * k, .08 * k, 6)])
    return [('trousers', M(*legs)), ('jacket', M(*body, *arms)), ('skin', M(*hands, *head)), ('dark', M(*shoes, *([box(.1, .3, .26, (.1, .3, .66))] if pose == 2 else [])))] + [('hat', M(*hat))]
def monument(): # to the builders of the dam: three concrete workers, 6 m, shoulder to shoulder on a stepped plinth, raising a turbine wheel; a woman with a plan, a welder with his mask pushed up. Front towards +X
    def giant(y, s, up, k): # one figure: heavy trousers, square jacket, arms
        T = lambda x, b, z: (x * k + s, b * k + y, z * k); P = [tube(T(0, .13, .95), T(.1, .2, .0), .15 * k, .13 * k, 7), tube(T(0, -.13, .95), T(-.08, -.2, 0), .15 * k, .13 * k, 7), ball(.24 * k, (.85, 1.1, 1.3), T(0, 0, 1.3)), ball(.2 * k, (.9, 1.1, .9), T(0, 0, 1.02)), ball(.17 * k, (.8, 1.9, .7), T(0, 0, 1.47)), ball(.14 * k, (1, .9, 1.15), T(.03, 0, 1.74)), tube(T(0, 0, 1.5), T(.02, 0, 1.65), .08 * k, .08 * k, 7), box(.34 * k, .16 * k, .12 * k, T(.16, .2, .06)), box(.34 * k, .16 * k, .12 * k, T(-.02, -.2, .06))]
        for sd, (e, h) in zip((1, -1), up): P += [tube(T(0, sd * .28, 1.5), T(*e), .095 * k, .08 * k, 7), tube(T(*e), T(*h), .08 * k, .06 * k, 7), ball(.07 * k, (1, 1, 1), T(*h), 0, 1, 0, 2)]
        return P
    A = giant(0, 0, [((.12, .42, 1.78), (.14, .3, 2.22)), ((.12, -.42, 1.78), (.14, -.3, 2.22))], 2.5) + [tube((.05, 0, 4.4), (.03, 0, 4.72), .42, .2, 9)]
    Bf = giant(1.75, -.35, [((.05, .42, 1.2), (.2, .3, .92)), ((.18, -.3, 1.66), (.3, -.36, 2.1))], 2.3) + [tube((-.3, 1.75, 2.1), (-.3, 1.75, .9), .52, .72, 9)]; D = giant(-1.75, -.35, [((.18, .3, 1.66), (.3, .36, 2.1)), ((.08, -.42, 1.24), (.26, -.3, 1.02))], 2.35) + [box(.12, .5, .5, (.05, -1.78, 4.5), .1)]
    fig = fuse(A + Bf + D, .075, 420)
    for v in fig.data.vertices: v.co.z += 3
    W = [tube((.32, 0, 8.55), (.62, 0, 8.55), 1.15, 1.15, 16), tube((.2, 0, 8.55), (.72, 0, 8.55), .42, .42, 8)] + [box(.5, .16, 1, (.47, math.sin(a) * .8, 8.55 + math.cos(a) * .8), 0) for a in (0, 3.14)] # the wheel over their heads
    base = bevel(join([box(7.5, 11, .5, (0, 0, .1)), box(5.6, 8.6, .6, (0, 0, .6)), box(3.6, 6.6, 2.2, (0, 0, 1.9))]), .1); return [('concrete', fig), ('bronze', M(*W)), ('plinth', base)]

# ---- road vehicles (their wheels, and the bogies of the wagons, are added in shapes-barrage-sculpt.js)
def car(kind): # 0 square saloon, 4.1 m; 1 small round rear-engined car, 3.5 m; 2 estate with a roof rack and its load
    B = [[(-2.02, .34), (2.0, .32), (2.05, .56), (2.0, .8), (.92, .92), (-1.1, .94), (-2.0, .9), (-2.06, .6)], [(-1.72, .36), (1.68, .34), (1.76, .55), (1.62, .78), (.8, .9), (-1.0, .92), (-1.62, .8), (-1.77, .55)], [(-2.05, .34), (2.0, .32), (2.05, .56), (2.0, .8), (.92, .92), (-2.05, .95)]][kind]
    K = [[(-1.3, .92), (.95, .9), (.36, 1.4), (-1.0, 1.42)], [(-1.2, .88), (.85, .86), (.3, 1.32), (-.75, 1.34)], [(-2.0, .93), (.95, .9), (.36, 1.42), (-1.85, 1.45)]][kind]; w, wr = [(.8, .64), (.74, .58), (.8, .64)][kind]
    h0, h1 = K[0][1], K[2][1]; at = lambda z: (w - .05 + (wr - w + .05) * (z - h0) / (h1 - h0)) + .015; x0, x1, x2, x3 = K[0][0], K[1][0], K[2][0], K[3][0]; m = (x2 + x3) / 2 - .02; f = lambda t, a, b: a + (b - a) * t; lo, hi = h0 + .07, h1 - .08
    glass = [quad(*[(x, s * at(z), z) for x, z in P]) for s in (-1, 1) for P in ([(m + .05, lo), (x1 - .22, lo), (x2 - .06, hi), (m + .05, hi)], [(x0 + .2, lo), (m - .05, lo), (m - .05, hi), (x3 + .1, hi)])]
    glass += [quad(*[(f(t, a, b) + e, y * (w - .16 - (w - wr) * t), f(t, h0, h1)) for t, y in ((.14, -1), (.14, 1), (.86, 1), (.86, -1))]) for a, b, e in ((x1, x2, .035), (x0, x3, -.035))]; nose = B[2][0]; tail = B[-1][0]
    P = [('tint', bevel(prof(B, w, w - .03), .06)), ('tint', bevel(prof(K, w - .05, wr), .05)), ('pane', M(*glass)),
        ('chrome', M(box(.1, 1.56 * w / .8, .13, (nose + .02, 0, .46)), box(.1, 1.56 * w / .8, .13, (tail - .02 if kind != 2 else -2.08, 0, .48)), *[disc((nose + .005, s * .55, .69), (1, 0, .06), .12, 6) for s in (-1, 1)])), ('red', M(*[box(.05, .2, .14, ((-2.04 if kind != 1 else -1.74), s * (w - .18), .72)) for s in (-1, 1)]))]
    if kind == 2: P += [('dark', M(*[box(1.9, .05, .05, (-.8, s * .5, 1.52)) for s in (-1, 1)])), ('cargo', M(box(.9, .8, .3, (-1.2, 0, 1.7)), box(.6, .5, .24, (-.3, .1, 1.66))))]
    return P
def van(): # the round "loaf" van, 4.4 m
    glass = [quad(*[(x, s * (.955 - .1 * (z - .5) / 1.7), z) for x, z in P]) for s in (-1, 1) for P in ([(.75, 1.35), (1.75, 1.35), (1.55, 1.85), (.75, 1.85)], [(-.3, 1.35), (.55, 1.35), (.55, 1.85), (-.3, 1.85)], [(-1.4, 1.35), (-.5, 1.35), (-.5, 1.85), (-1.4, 1.85)])] + [quad((2.12, -.74, 1.32), (2.12, .74, 1.32), (1.96, .68, 1.88), (1.96, -.68, 1.88))]
    return [('tint', bevel(prof([(-2.15, .5), (2.12, .5), (2.2, .75), (2.1, 1.3), (1.9, 2.0), (1.6, 2.2), (-1.85, 2.24), (-2.2, 2.0)], .94, .84), .1)), ('pane', M(*glass)), ('chrome', M(*[disc((2.2, s * .6, .92), (1, 0, .1), .14, 6) for s in (-1, 1)], box(.08, 1.6, .14, (2.2, 0, .55)))), ('band', M(box(4.3, 1.9, .1, (-.02, 0, 1.2))))]
def truck(): # bonneted lorry, 6.8 m: round wings, narrow bonnet, split windscreen. The load is a zone of its own: canvas, dump, logs, tank (the placement keeps one)
    cab = [bev(prof([(.75, .95), (2.05, .95), (2.05, 1.65), (1.8, 2.35), (.8, 2.4)], 1.08, .98), .08), bev(prof([(2.0, .95), (3.3, .95), (3.36, 1.5), (3.2, 1.66), (2.0, 1.75)], .62, .52), .08)]
    wings = [cyl((2.75, s * .72, .62), (2.75, s * 1.12, .62), .66, .62, 9) for s in (-1, 1)]; glass = [quad((2.03, y0, 1.74), (2.03, y1, 1.74), (1.86, y1 * .95, 2.24), (1.86, y0 * .95, 2.24)) for y0, y1 in ((-.92, -.04), (.04, .92))] + [quad(*[(x, s * 1.045, z) for x, z in ((1.05, 1.7), (1.85, 1.7), (1.7, 2.2), (1.05, 2.2))]) for s in (-1, 1)]
    dark = [box(6, .9, .24, (-.1, 0, .82)), box(.1, 2, .2, (3.48, 0, .7)), box(.08, .9, .5, (3.36, 0, 1.24))]; X = (-2.75, -1.65, 2.75)
    canvas = bev(prof([(-3.4, 1.55), (.6, 1.55), (.6, 2.75), (.4, 2.95), (-3.2, 2.95), (-3.4, 2.75)], 1.2, 1.05), .1); dump = [prof([(-3.5, 1.05), (.6, 1.05), (.75, 2.2), (1.4, 2.5), (1.4, 2.56), (.6, 2.3), (-3.7, 2.1)], 1.15, 1.25)]
    return [('tint', M(*cab)), ('tint', M(*wings)), ('pane', M(*glass)), ('dark', M(*dark)), ('chrome', M(*[cyl((3.2, s * .82, 1.12), (3.4, s * .82, 1.12), .1, .15, 6) for s in (-1, 1)])), ('bed', M(box(4, 2.36, .5, (-1.4, 0, 1.3)))), ('canvas', M(canvas)), ('dump', M(*dump)), ('gravel', thin(obj(ball(1, (1.8, 1, .55), (-1.5, 0, 2.15), .3, 2, 3, 2)), 30)),
        ('tank', M(tube((-3.4, 0, 1.95), (.5, 0, 1.95), .95, .95, 10), cyl((-1.4, 0, 2.8), (-1.4, 0, 3.05), .3, .3, 6))), ('log', M(*[cyl((.5, y, z), (-4.6, y, z), .33, .36, 6) for y, z in ((-.72, 1.75), (0, 1.75), (.72, 1.75), (-.36, 2.4), (.36, 2.4))]))]
def bus(): # town bus of the late 1960s, 8.4 m: rounded ends, a band of windows, two doors on the right (towards -Y... +Z in the game)
    P = [(-4.1, .5), (4.0, .5), (4.2, .9), (4.2, 1.6), (3.95, 2.6), (3.6, 2.9), (-3.7, 2.92), (-4.1, 2.7), (-4.25, 1.6), (-4.22, .9)]; at = lambda z: 1.235 - .1 * (z - .5) / 2.42 + .012
    glass = [quad(*[(x, s * at(z), z) for x, z in ((a, 1.5), (a + 1.02, 1.5), (a + 1.02, 2.35), (a, 2.35))]) for s in (-1, 1) for a in (-3.7, -2.5, -1.3, -.1, 1.1, 2.3)] + [quad((4.215, -1.05, 1.5), (4.215, -.04, 1.5), (4.04, -.04, 2.42), (4.04, -1, 2.42)), quad((4.215, .04, 1.5), (4.215, 1.05, 1.5), (4.04, 1, 2.42), (4.04, .04, 2.42)), quad((-4.27, .95, 1.62), (-4.27, -.95, 1.62), (-4.15, -.9, 2.4), (-4.15, .9, 2.4))]
    doors = [box(.86, .04, 1.95, (x, -1.215, 1.52)) for x in (3.3, -1.9)]
    return [('tint', bevel(prof(P, 1.23, 1.12), .12)), ('pane', M(*glass)), ('band', M(prof([(-4.24, .72), (4.17, .72), (4.21, 1.24), (-4.26, 1.24)], 1.245, 1.225))), ('dark', M(*doors, box(8.2, 2, .2, (0, 0, .46)))), ('chrome', M(*[disc((4.215, s * .86, 1), (1, 0, 0), .16, 6) for s in (-1, 1)], box(.12, 2.3, .18, (4.24, 0, .58)), box(.12, 2.3, .18, (-4.26, 0, .58)))), ('red', M(*[box(.05, .2, .2, (-4.27, s * .95, 1)) for s in (-1, 1)]))]

# ---- rolling stock, origin on the rail, nose towards +X; the covered and the open wagon are built in code
def loco(): # hooded diesel, 16.8 m: long bonnet with its grilles and exhausts, cab towards the rear, short bonnet, walkways and rails
    hood = bev(prof([(-1.6, 1.5), (7.5, 1.5), (7.5, 3.5), (7.1, 3.95), (-1.6, 4.0)], .95, .82), .12); short = bev(prof([(-7.6, 1.5), (-5, 1.5), (-5, 3.3), (-7.3, 3.2), (-7.6, 2.9)], .95, .85), .12); cab = bev(prof([(-5.1, 1.4), (-1.5, 1.4), (-1.5, 4.0), (-1.9, 4.45), (-4.7, 4.45), (-5.1, 4.0)], 1.48, 1.3), .1)
    pane = [quad(*[(x, s * (1.485 - .18 * (z - 1.4) / 3.05), z) for x, z in ((a, 2.75), (a + 1.2, 2.75), (a + 1.2, 3.7), (a, 3.7))]) for s in (-1, 1) for a in (-4.7, -3.1)] + [box(.05, .75, .7, (x, s * .95, 3.55)) for x in (-1.49, -5.11) for s in (-1, 1)]
    rail = [t for s in (-1, 1) for t in ([limb((-1.4, s * 1.42, 2.5), (8, s * 1.42, 2.5), .035, .035, 3), limb((-7.9, s * 1.42, 2.5), (-5.2, s * 1.42, 2.5), .035, .035, 3)] + [limb((x, s * 1.42, 1.5), (x, s * 1.42, 2.5), .035, .035, 3) for x in (-7.9, -5.6, .5, 3, 5.5, 8)])]
    return [('body', M(hood, short, cab)), ('dark', M(box(16.4, 2.9, .3, (0, 0, 1.36)), *[box(1.6, 1.94, .9, (x, 0, 2.7)) for x in (1, 3.4, 5.8)], *[cyl((x, 0, 3.9), (x, 0, 4.4), .22, .2, 6) for x in (.6, 2.4)], box(4.4, 2.2, .7, (0, 0, .95)))), ('pane', M(*pane)), ('stripe', M(box(16.5, 2.94, .16, (0, 0, 1.62)), box(.1, 2.7, .55, (8.24, 0, 1.0)), box(.1, 2.7, .55, (-8.24, 0, 1.0)))), ('rail', obj(join(rail))), ('lamp', M(*[cyl((x * 7.3, 0, 3.55 if x > 0 else 2.9), (x * 7.64, 0, 3.55 if x > 0 else 2.9), .24, .24, 7) for x in (-1, 1)], *[box(.08, .3, .2, (x * 8.27, s * .95, 1.35)) for x in (-1, 1) for s in (-1, 1)]))]
def tankcar(): # tank wagon, 12 m: domed barrel, saddle, straps, walkway and ladder
    return [('body', M(limb((-5.4, 0, 2.6), (5.4, 0, 2.6), 1.4, 1.4, 11), cyl((5.4, 0, 2.6), (5.75, 0, 2.6), 1.4, .8, 11), cyl((-5.4, 0, 2.6), (-5.75, 0, 2.6), 1.4, .8, 11), cyl((0, 0, 3.8), (0, 0, 4.45), .62, .6, 8))), ('stripe', M(*[limb((x - .12, 0, 2.6), (x + .12, 0, 2.6), 1.43, 1.43, 11) for x in (-3.6, 3.6)])), ('dark', M(box(12.6, 2.3, .28, (0, 0, 1.02)), box(2, 2.6, .5, (-4, 0, 1.4)), box(2, 2.6, .5, (4, 0, 1.4)), box(3, .7, .06, (0, 0, 4.05)), *[limb((.5, s * 1.45, 1.1), (.5, s * .9, 4.05), .05, .05, 3) for s in (-1, 1)]))]
def railcar(): # electric multiple-unit car, 13 m: rounded cab end towards +X, five windows, two doors
    P = [(-6.5, 1), (6.3, 1), (6.55, 1.5), (6.45, 2.5), (6.1, 3.5), (5.7, 3.8), (-6.5, 3.8)]; at = lambda z: 1.365 - .16 * (z - 1) / 2.8 + .012
    glass = [quad(*[(x, s * at(z), z) for x, z in ((a, 2.2), (a + 1.3, 2.2), (a + 1.3, 3.1), (a, 3.1))]) for s in (-1, 1) for a in (-5.9, -3, -1.5, 0, 1.5)] + [quad((6.52, -1.02, 2.3), (6.52, -.05, 2.3), (6.26, -.05, 3.2), (6.26, -.95, 3.2)), quad((6.52, .05, 2.3), (6.52, 1.02, 2.3), (6.26, .95, 3.2), (6.26, .05, 3.2))]
    return [('body', bevel(prof(P, 1.36, 1.2), .1)), ('pane', M(*glass)), ('stripe', M(prof([(-6.52, 1.55), (6.53, 1.55), (6.5, 2.0), (-6.52, 2.0)], 1.35, 1.33))), ('trim', M(*[box(1.05, 2.72, 2.1, (x, 0, 2.2)) for x in (-4, 3.6)], box(11.4, 1.7, .14, (-.3, 0, 3.86)))), ('dark', M(box(12.4, 2.2, .4, (0, 0, .9)), box(1.4, .5, .5, (1, 0, 4.1)), *[limb((1 + e * .1, 0, 4.3), (1 + e * .9, 0, 5.1), .05, .05, 3) for e in (-1, 1)], *[limb((1 + e * .9, 0, 5.1), (1, 0, 6.2), .05, .05, 3) for e in (-1, 1)], box(.12, 1.7, .08, (1, 0, 6.22)))), ('lamp', M(*[disc((6.53, s * .85, 1.32), (1, 0, 0), .17, 6) for s in (-1, 1)], disc((6.26, 0, 3.45), (1, 0, .3), .19, 6)))]

# ---- the power station
def runner(): # Francis turbine wheel lying on its side, 4 m across, 2 m high: a crown, a wide band, thirteen twisted blades, a pointed hub
    B = []
    for i in range(13):
        a = i * 2 * math.pi / 13; R = []
        for z, r, t in ((1.9, 1.7, .0), (1.2, 1.55, .22), (.5, 1.75, .5), (.12, 1.9, .62)): R.append([(math.cos(a + t + e * .24) * q, math.sin(a + t + e * .24) * q, z) for q, e in ((r * .45, 1), (r, 0))])
        for p, q in zip(R, R[1:]): B += [(p[0], p[1], q[1]), (p[0], q[1], q[0])]
    return [('bronze', faces([tuple(Vector(v) for v in t) for t in B])), ('bronze', M(cyl((0, 0, 1.85), (0, 0, 2.1), 1.85, 1.5, 14), cyl((0, 0, 1.9), (0, 0, .2), .95, .2, 7), cyl((0, 0, 2.1), (0, 0, 2.35), .7, .7, 8))), ('steel', bake(obj(join([limb((0, 0, .05), (0, 0, .62), 2.1, 1.98, 14), limb((0, 0, .62), (0, 0, .05), 1.9, 1.95, 14), limb((0, 0, .6), (0, 0, .64), 2.0, 1.88, 14)])), ('TRIANGULATE', {})))]
def unit(): # one generating set above the floor: a drum 10 m across with ribs and doors, a bolted deck with a handrail, the excitation housing (its rotating collar is apart), a stair, a control cabinet
    post = [limb((math.cos(a) * 4.6, math.sin(a) * 4.6, 4.9), (math.cos(a) * 4.6, math.sin(a) * 4.6, 5.9), .05, .05, 3) for a in [i * math.pi / 6 for i in range(12)]]; rail = [limb((math.cos(i * math.pi / 6) * 4.6, math.sin(i * math.pi / 6) * 4.6, z), (math.cos((i + 1) * math.pi / 6) * 4.6, math.sin((i + 1) * math.pi / 6) * 4.6, z), .05, .05, 3) for i in range(12) for z in (5.9,)]
    ribs = [box(.4, .34, 4.1, (math.cos(a) * 4.95, math.sin(a) * 4.95, 2.4), a) for a in [i * math.pi / 5 for i in range(10)]]
    return [('body', M(limb((0, 0, .35), (0, 0, 4.6), 4.8, 4.8, 16), *ribs)), ('trim', M(cyl((0, 0, 0), (0, 0, .35), 5.3, 5.3, 16), cyl((0, 0, 4.6), (0, 0, 4.9), 5.15, 5.05, 16))), ('hood', M(cyl((0, 0, 4.9), (0, 0, 6.2), 3.1, 2.3, 14), cyl((0, 0, 6.2), (0, 0, 6.9), 1.9, 1.9, 10))), ('rail', obj(join(post + rail))), ('dark', M(*[box(.1, 1.1, 2, (math.cos(a) * 5.02, math.sin(a) * 5.02, 1.4), a) for a in (.196, 2.16, 4.12)]))]
def transformer(): # unit transformer, 10 m along X: ribbed tank, two banks of radiators, oil conservator on its brackets, three tall bushings, cable box, rails
    shed = lambda x, y, z, n, r: [limb((x, y, z + i * .5), (x, y, z + i * .5 + .5), r, r * .5, 6) for i in range(n)]
    return [('concrete', M(box(11, 6.6, .5, (0, 0, .1)))), ('body', M(box(6.8, 2.9, 3.6, (0, 0, 2.5)), *[box(.18, 3.1, 3.4, (x, 0, 2.5)) for x in (-3.2, -1.9, -.65, .65, 1.9, 3.2)], box(7, 3.1, .22, (0, 0, 4.4)), tube((-2.6, -1.9, 5.9), (2, -1.9, 5.9), .62, .62, 10), *[box(.2, .9, 1.2, (x, -1.5, 5)) for x in (-1.8, 1.2)])), ('trim', M(*[quad((x * .5 + s * 1.9, e * 1.7, z0), (x * .5 + s * 1.9, e * 2.9, z0), (x * .5 + s * 1.9, e * 2.9, z1), (x * .5 + s * 1.9, e * 1.7, z1)) for s in (-1, 1) for x in (-2, -1, 0, 1, 2) for e in (-1, 1) for z0, z1 in ((1.05, 3.95),)], *[box(2.5, .1, 2.9, (s * 1.9, e * 2.86, 2.5)) for s in (-1, 1) for e in (-1, 1)])), ('insul', M(*[t for x in (-2.4, 0, 2.4) for t in shed(x, .7, 4.7, 5, .4)])), ('chrome', M(*[cyl((x, .7, 7.2), (x, .7, 7.6), .13, .1, 5) for x in (-2.4, 0, 2.4)])), ('dark', M(box(9, .3, .2, (0, 1.1, .45)), box(9, .3, .2, (0, -1.1, .45)), box(1, 1.6, 2, (3.95, 0, 1.6))))]

# ---- on the water and in the air
def skiff(): # rowing boat, 4.2 m, bow to +X, origin at the waterline: open hull, two benches, oars shipped
    bm = bmesh.new(); L = []
    for x, w, g, k in ((-2, .55, .5, -.12), (-1, .75, .45, -.2), (.4, .78, .46, -.2), (1.5, .5, .56, -.12), (2.2, .04, .72, .1)): L.append([bm.verts.new((x, y, z)) for y, z in ((-w, g), (-w * .8, .05), (0, k), (w * .8, .05), (w, g))])
    for a, b in zip(L, L[1:]): [bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])) for i in range(4)]
    bm.faces.new(L[0]); return [('tint', bake(obj(bm), ('TRIANGULATE', {}))), ('cut', M(box(.3, 1.4, .05, (-.9, 0, .3)), box(.3, 1.4, .05, (.5, 0, .3)), *[limb((-1.7, s * .35, .5), (1.1, s * .5, .52), .03, .03, 3) for s in (-1, 1)]))]
def tug(): # workboat of the reservoir, 11 m, bow to +X: hull, wheelhouse, funnel, a small derrick aft
    bm = bmesh.new(); L = []
    for x, w, g, k in ((-5, 1.5, 1, -.5), (-3, 1.9, .95, -.7), (1, 1.95, 1.1, -.7), (3.6, 1.2, 1.5, -.5), (5.4, .06, 2, .4)): L.append([bm.verts.new((x, y, z)) for y, z in ((-w, g), (-w * .9, 0), (0, k), (w * .9, 0), (w, g))])
    for a, b in zip(L, L[1:]): [bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])) for i in range(4)]; bm.faces.new((a[4], a[0], b[0], b[4]))
    bm.faces.new(L[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return [('tint', bake(obj(bm), ('TRIANGULATE', {}))), ('white', bevel(join([box(3.4, 2.3, 1.5, (.2, 0, 1.75)), box(1.9, 1.9, 1.5, (.9, 0, 3.2))]), .08)), ('pane', M(box(1.94, 1.94, .6, (.9, 0, 3.4)))), ('dark', M(tube((-.9, 0, 2.4), (-1, 0, 4.4), .3, .26, 8), tube((-3, 0, .9), (-3, 0, 4.4), .1, .08, 5), tube((-3, 0, 1.4), (-5.4, 0, 3.9), .07, .05, 4), tube((.9, 0, 3.9), (.9, 0, 5.8), .05, .04, 4)))]
def heli(): # medium transport helicopter, 17 m, nose to +X, origin at the middle of the cabin (its rotor is apart): two intakes over the cockpit, round windows, clamshell stern, long boom, tail fin with its rotor, three wheels
    body = fuse([ball(1.25, (1.25, 1, 1), (3.6, 0, -.1)), tube((-3, 0, 0), (3.6, 0, 0), 1.2, 1.25, 12), ball(1.2, (1.5, 1, 1), (-3, 0, .05)), tube((-3, 0, .5), (-9.6, 0, 1.0), .7, .28, 8), ball(.8, (3, 1, .72), (.9, 0, 1.5))], .16, 130)
    return [('body', body), ('body', M(prof([(-10.4, .8), (-9, .8), (-9.9, 3), (-10.7, 3)], .1, .06), box(.7, 2.6, .08, (-8.6, 0, .9)), *[tube((-1.4, s * 1.5, -.9), (.9, s * 1.5, -.9), .4, .4, 6) for s in (-1, 1)])), ('pane', M(*[quad((4.6, s * .15, .05), (4.15, s * 1.02, .05), (3.9, s * .82, .75), (4.3, s * .15, .82)) for s in (-1, 1)], *[disc((x, s * 1.24, .15), (0, s, 0), .27, 6) for x in (-2, -.8, .4, 1.6) for s in (-1, 1)])), ('dark', M(*[cyl((2.35, s * .42, 1.5), (2.9, s * .42, 1.5), .3, .3, 7) for s in (-1, 1)], tube((.4, 0, 1.8), (.4, 0, 2.5), .22, .18, 7), *[box(.1, .05, 2.7, (-10.3, .22, 2.8), 0)], box(2.7, .05, .1, (-10.3, .22, 2.8)), *[tube((x, y - .12, -1.6), (x, y + .12, -1.6), .32, .32, 6) for x, y in ((3.6, 0), (-1.6, 1.6), (-1.6, -1.6))], *[limb((x, y * .6, -.9), (x, y, -1.6), .07, .07, 4) for x, y in ((3.6, 0), (-1.6, 1.6), (-1.6, -1.6))]))]

SETS = {'fir0': fir(3, 17.5, 3.1, 8, 2.9, .5), 'fir1': fir(12, 12.5, 2.6, 6, 1.1, .42), 'fir2': fir(21, 20, 3.3, 8, 5, .58, 5, .9, {0: (1, 3), 1: (4,), 3: (0, 2), 5: (3,)}, 0, 0), 'firFar0': fir(3, 17.5, 3.3, 5, 2.7, .5, 5, 0, {}, 1), 'firFar1': fir(12, 13, 2.8, 4, 1.4, .45, 5, 0, {}, 1), 'firHaze': haze_fir(),
    'larch0': larch(5, 17, 19), 'larch1': larch(14, 13.5, 15), 'larchFar': larch(5, 16, 9, 1), 'birch0': birch(2, 10, B0, 22), 'birch1': birch(7, 9, B1, 22), 'birchFar': birch(2, 10, [(1.35, (.7, .2, 5.4)), (1.25, (-.65, -.4, 6.8)), (.95, (.15, .2, 8.4))], 12, 1), 'bush': bush(), 'stump': stump(), 'deadtree': deadtree(),
    'ledge0': ledges(2, 13, 10), 'ledge1': ledges(9, 13, 8), 'ledge2': ledges(4, 13, 9, 1.55), 'rock0': rock(0), 'rock1': rock(1), 'rock2': rock(2),
    'folk0': folk(0), 'folk1': folk(1), 'folk2': folk(2), 'folk3': folk(3), 'monument': monument(), 'car0': car(0), 'car1': car(1), 'car2': car(2), 'van': van(), 'truck': truck(), 'bus': bus(),
    'loco': loco(), 'tankcar': tankcar(), 'railcar': railcar(), 'runner': runner(), 'unit': unit(), 'transformer': transformer(), 'skiff': skiff(), 'tug': tug(), 'heli': heli()}
export(SETS, 'barrage')
