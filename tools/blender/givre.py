# The organic shapes of "givre" (Nuit Blanche), modelled by script: snow-laden firs, larch, birch, crags and cliffs with their snow, frozen waterfall, mountains, drifts, animals, people.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/givre.py -- src/maps/givre/shapes-givre-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def thin(o, tris): return bake(o, ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=min(1, tris / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))))
def faces(tris): # an open mesh from triangles given by their points (snow pads, boughs, twigs: drawn on both sides)
    bm = bmesh.new()
    for t in tris: bm.faces.new([bm.verts.new(p) for p in t])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); return obj(bm)
def limb(a, b, r0, r1, n=3): # a branch: a tube without its caps
    bm = tube(a, b, r0, r1, n); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) != 4] if n != 4 else [], context='FACES_ONLY'); return bm
def spike(a, b, r): # a branch or an icicle that ends in a point: three faces
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized() * r; w = d.cross(u); bm = bmesh.new(); e = bm.verts.new(b); q = [bm.verts.new(a + u * math.cos(k) + w * math.sin(k)) for k in (0, 2.09, 4.19)]; [bm.faces.new((q[k], q[(k + 1) % 3], e)) for k in range(3)]; return bm
def snowcap(o, thr=.55, lift=.1, slide=0): # splits a shape in two: its faces turned to the sky become a slab of snow `lift` thick, the rest stays rock
    bm = bmesh.new(); bm.from_mesh(o.data); mark = bm.faces.layers.int.new('s'); bm.normal_update(); top = [f for f in bm.faces if f.normal.z > thr]
    if lift:
        new = bmesh.ops.extrude_face_region(bm, geom=top)['geom']; vs = {v for v in new if isinstance(v, bmesh.types.BMVert)}; bmesh.ops.delete(bm, geom=[f for f in top if f.is_valid], context='FACES_ONLY')
        for v in vs: v.co += Vector((slide, 0, lift))
        for f in bm.faces: f[mark] = any(v in vs for v in f.verts)
    else:
        for f in top: f[mark] = 1
    out = []
    for z, k in (('rock', 0), ('snow', 1)): b = bm.copy(); l = b.faces.layers.int['s']; bmesh.ops.delete(b, geom=[f for f in b.faces if f[l] != k], context='FACES'); out.append((z, bake(obj(b), ('TRIANGULATE', {}))))
    bm.free(); return out

def tier(rnd, z, r, drop, arms, a0, off=(0, 0), skip=(), far=0): # one storey of a fir: boughs around the trunk, each a ridge that droops to its tip, a pad of snow on its back
    G, W = [], []; c = Vector((off[0], off[1], 0)); top = Vector((off[0] * .4, off[1] * .4, z + r * .34)); P = lambda a, d, h: c + Vector((math.cos(a) * d, math.sin(a) * d, h)); st = math.pi / arms; R = [rnd.uniform(.82, 1.16) for _ in range(arms)]; D = [rnd.uniform(.8, 1.25) for _ in range(arms)]
    notch = [P(a0 + (2 * i + 1) * st, r * .47, z - drop * .3) for i in range(arms)]; up = Vector((0, 0, .1 + r * .045))
    for i in range(arms):
        a = a0 + 2 * i * st + rnd.uniform(-.13, .13); L, N = notch[i - 1], notch[i]; tip = P(a, r * R[i], z - drop * D[i]); mid = P(a, r * R[i] * .55, z - drop * .18 + r * .05)
        if i in skip: continue
        if far: G += [(top, L, tip), (top, tip, N)]; m = mid + up * 1.6; s = top.lerp(mid, .2) + up; e = mid.lerp(tip, .72) + up * .6; W += [(s, mid.lerp(L, .62) + up * .4, e), (s, e, mid.lerp(N, .62) + up * .4)]; continue
        G += [(top, L, mid), (top, mid, N), (L, tip, mid), (mid, tip, N)]; s = top.lerp(mid, .25) + up * .5; l, n, e, m = mid.lerp(L, .6) + up * .1, mid.lerp(N, .6) + up * .1, mid.lerp(tip, .74) + up * .2, mid + up * 2
        W += [(s, l, m), (s, m, n), (l, e, m), (m, e, n)]
    return G, W
def fir(seed, H, r0, tiers, z0, droop, arms=5, lean=0, gaps={}, far=0): # H to the top, r0 the reach of the lowest boughs, z0 their height
    rnd = random.Random(seed); G, W = [], []
    for i in range(tiers):
        t = i / (tiers - .35); r = r0 * (1 - t) ** .85 * rnd.uniform(.9, 1.1) + .35; z = z0 + (H - z0 - 1) * t; k = lean * t * t; a, b = tier(rnd, z, r, r * droop, arms, rnd.uniform(0, 6), (k, 0), gaps.get(i, ()), far); G += a; W += b
    e = Vector((lean, 0, H)); q = Vector((lean * .86, 0, H - 1.7)); ring = [q + Vector((math.cos(a) * .36, math.sin(a) * .36, 0)) for a in (0, 1.57, 3.14, 4.71)]; W += [(ring[j - 1], ring[j], e) for j in range(4)] # the leader, a spike of snow
    return [('bark', obj(join([limb((0, 0, -1.2), (0, 0, z0 + 1), .34 * r0 / 3, .24 * r0 / 3, 5), limb((0, 0, z0 + 1), (lean * .8, 0, H - 1.5), .24 * r0 / 3, .06, 3)] if not far else [limb((0, 0, -1.2), (0, 0, z0 + 1.6), .34 * r0 / 3, .24 * r0 / 3, 4)]))), ('leaf', faces(G)), ('snow', faces(W))]
def ghost(): # a young fir buried by the storm: one leaning lump of snow, needles showing under its folds
    L = [(1.25, (0, 0, .9), .8), (1.05, (.12, .1, 2.2), .85), (.85, (.05, -.12, 3.5), .9), (.62, (.3, 0, 4.7), 1), (.4, (.72, .05, 5.6), .9)]
    snow = [('snow', thin(obj(ball(r, (1, 1, k), at, .45, 1.7, i * 11 + 3)), 26)) for i, (r, at, k) in enumerate(L)]; rnd = random.Random(4); G = []
    for i, (r, at, k) in enumerate(L[:4]): G += tier(rnd, at[2] + .05, r * 1.32, r * .55, 5, i * .7, at[:2], (), 1)[0]
    return snow + [('leaf', faces(G)), ('bark', obj(limb((0, 0, -1), (0, 0, .6), .2, .16, 4)))]
def larch(seed, H, n, far=0): # bare in winter: a straight mast, level branches turning up at the end, the last russet twigs hanging, a line of snow on the wood
    rnd = random.Random(seed); wood = [limb((0, 0, -1), (.1, 0, H * .55), .3, .18, 5 if not far else 3), limb((.1, 0, H * .55), (.2, .1, H), .18, .03, 3)]; W, T = [], []
    for i in range(n):
        t = i / (n - 1); z = H * (.2 + .74 * t); L = (3.1 * (1 - t) ** .7 + .45) * rnd.uniform(.7, 1.15); a = i * 2.4 + rnd.uniform(-.3, .3); u = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-u.y, u.x, 0)); p = Vector((.1 + .1 * t, .05 * t, z)); e = p + u * L + Vector((0, 0, L * rnd.uniform(-.2, .12)))
        wood.append(spike(p, e, .085 if not far else .12)); k = Vector((0, 0, .09)); W.append((p + k + s * .1, p + k - s * .1, e + k * .6))
        for f in ((.45, .8, 1) if not far else (.75,)): q = p.lerp(e, f); w = .07 if not far else .13; T.append((q - u * w, q + u * w, q + s * rnd.uniform(-.25, .25) + u * .12 - Vector((0, 0, .3 + L * rnd.uniform(.1, .2)))))
    return [('bark', obj(join(wood))), ('snow', faces(W)), ('twig', faces(T))]
def birch(far=0): # three white stems from one stool, black at the forks, their fine branches falling like a veil
    rnd = random.Random(9); wood, dark, T, W = [], [], [], []
    for i, (a, H, k) in enumerate([(.3, 10.5, 1.1), (2.5, 9.2, 1.7), (4.4, 7.8, 2)][:2 if far else 3]):
        u = Vector((math.cos(a), math.sin(a), 0)); P = [u * .15 + Vector((0, 0, -.8)), u * (.25 + k * .3) + Vector((0, 0, H * .45)), u * k + Vector((0, 0, H))]; wood += [limb(P[0], P[1], .2, .13, 5 if not far else 3), limb(P[1], P[2], .13, .03, 3)]
        if not far: dark += [limb(P[0].lerp(P[1], f), P[0].lerp(P[1], f + .03), .205, .195, 3) for f in (.42, .7)]
        for j in range(4 if far else 7):
            t = .3 + .66 * j / (3 if far else 6); p = P[1].lerp(P[2], (t - .3) / .7); b = a + j * 2.4 + rnd.uniform(-.4, .4); v = Vector((math.cos(b), math.sin(b), 0)); L = (2.3 - 1.4 * t) * rnd.uniform(.8, 1.2); e = p + v * L * .8 + Vector((0, 0, L * .75)); dark.append(spike(p, e, .07)); W.append((p + Vector((0, 0, .1)), p + v * .15 + Vector((0, 0, .02)), e + Vector((0, 0, .07))))
            for f in (.5, .8, 1): q = p.lerp(e, f); s = Vector((-v.y, v.x, 0)) * L; w = v * (.06 if not far else .12); T.append((q - w, q + w, q + v * L * .3 + s * rnd.uniform(-.35, .35) - Vector((0, 0, L * rnd.uniform(.5, .85)))))
    return [('birch', obj(join(wood))), ('bark', obj(join(dark))), ('twig', faces(T)), ('snow', faces(W))]
def shrub(): # brambles bent under a cushion of snow
    rnd = random.Random(2); T = []
    for i in range(11): a = i * .57 + rnd.uniform(-.2, .2); u = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-u.y, u.x, 0)) * .05; T.append((u * .3 - s, u * .3 + s, u * rnd.uniform(.9, 1.35) + Vector((0, 0, rnd.uniform(.5, 1.05)))))
    return [('twig', faces(T)), ('snow', thin(obj(ball(.72, (1, 1, .62), (0, 0, .28), .5, 1.9, 6)), 34))]
def stump(): return snowcap(bake(obj(join([tube((0, 0, -.6), (0, 0, .55), .52, .4, 8)])), ('TRIANGULATE', {})), .6, .26)

def crag(seed, shards): # an alpine crag: shards of split rock leaning on each other, their tops cut on a slant and laden with snow, fitted into 1 x 1 x 1. shards = [(x, y, radius, height, lean x, lean y), ...]
    rnd = random.Random(seed); bms = []
    for x, y, r, h, kx, ky in shards:
        bm = bmesh.new(); n = rnd.choice((5, 6)); a0 = rnd.uniform(0, 6); sl = rnd.uniform(-.6, .6), rnd.uniform(-.6, .6); L = []
        for z, k, off in ((-.35, 1.18, 0), (h * .5, .96, .5), (h, .6, 1)): L.append([bm.verts.new((x + kx * h * off + math.cos(a) * q, y + ky * h * off + math.sin(a) * q, z + ((math.cos(a) * sl[0] + math.sin(a) * sl[1]) * q if off == 1 else 0))) for a, q in ((a0 + i * 6.283 / n + (rnd.uniform(-.16, .16)), r * k * rnd.uniform(.8, 1.15)) for i in range(n))])
        for a, b in zip(L, L[1:]): [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]
        bm.faces.new(L[-1]); bms.append(bm)
    bm = join(bms); lo = [min(v.co[i] for v in bm.verts) for i in range(3)]; hi = [max(v.co[i] for v in bm.verts) for i in range(3)]
    for v in bm.verts: v.co = Vector(((v.co.x - lo[0]) / (hi[0] - lo[0]) - .5, (v.co.y - lo[1]) / (hi[1] - lo[1]) - .5, -.05 if v.co.z < -.1 else max(0, v.co.z) / hi[2]))
    return snowcap(bake(obj(bm), ('TRIANGULATE', {})), .5, .05)
def cliff(seed, W=12, H=11): # a frozen rock face, W along Y, H high, facing -X: tall split pillars standing out unevenly, ledges carrying snow, icicles under the lips; no back
    rnd = random.Random(seed); bms, ice = [], []; z = -2; k = 0
    while z < H - 1:
        h = rnd.uniform(3.6, 5.2); top = min(H + rnd.uniform(-.6, .6), z + h); y = -W / 2 - rnd.uniform(0, 1.5)
        while y < W / 2:
            w = rnd.uniform(3, 5.4); d = k * .85 + rnd.uniform(-1, .9); t2 = top + rnd.uniform(-.7, .7); bm = box(6, w * 1.08, t2 - z + .4, (d + 3, y + w / 2, (z + t2) / 2), rnd.uniform(-.16, .16)); lean = rnd.uniform(.2, .8)
            for v in bm.verts:
                if v.co.z > (z + top) / 2 and v.co.x < d + 3: v.co.x += lean; v.co.z += rnd.uniform(-.3, .3)
                v.co += Vector((rnd.uniform(-.25, .25), rnd.uniform(-.2, .2), 0))
            side = rnd.choice((-1, 1)); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(d + .9, y + (w - .5 if side > 0 else .5), 0), plane_no=Vector((-1, side * 1.1, .2)).normalized(), clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
            bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.x > .7 or f.normal.z < -.7], context='FACES'); bms.append(bm)
            if z > 0 and rnd.random() < .75:
                for j in range(rnd.randint(3, 5)): q = y + w * rnd.uniform(.12, .88); L = rnd.uniform(.9, 2.6); ice.append(spike((d + rnd.uniform(-.1, .25), q, z + .25), (d + .05, q, z - L), rnd.uniform(.16, .3)))
            y += w
        z = top; k += 1
    o = bake(obj(join(bms)), ('TRIANGULATE', {})); return snowcap(o, .6, .38, -.18) + [('ice', obj(join(ice)))]
def waterfall(): # a torrent stopped by the frost, 18 m high, 13 m wide, facing -X: organ pipes over three ledges, thick curtains, a swollen foot
    rnd = random.Random(12); P = []; F = [(18, 3.6), (12.2, 2.6), (6.6, 1.1), (0, -1.5)]; w = lambda i: 4.1 + i * 1.15
    for i in range(3):
        (z0, x0), (z1, x1) = F[i], F[i + 1]; n = 9 + i * 2
        for j in range(n): y = (j / (n - 1) * 2 - 1) * w(i) + rnd.uniform(-.35, .35); r = rnd.uniform(.42, .8); z = z1 - rnd.uniform(-1.6, .8); P += [tube((x0 + rnd.uniform(-.2, .4), y, z0 + .3), (x0 - .55 + rnd.uniform(-.3, .3), y * 1.04, max(-.6, z)), r * .85, r * rnd.uniform(.35, 1.1), 8)]
        P += [ball(1.25, (1, 1.5, .6), (x1 + rnd.uniform(.1, .9), (j / 4 * 2 - 1) * w(i) * .95, z1 + .15), .4, 1, j + i * 9) for j in range(5)]
    P += [box(3, 8.4, 19, (6, 0, 8.6))]
    s = fuse(P, .34, 480); bm = bmesh.new(); bm.from_mesh(s.data); bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.x > .75], context='FACES'); bm.to_mesh(s.data); bm.free(); return [('ice', z[1]) if z[0] == 'rock' else z for z in snowcap(s, .93, .16)]
def peak(L, W, ridges, seed, tris, ice=None): # a mountain in kilometres, seen from -Y and +Y: ridges [(x, y, height), ...], flanks falling to gullies. Rock where it is steep, snow where it can lie, a glacier in its hollow (ice = its path, half-width)
    nx, ny = 58, 40; bm = bmesh.new(); V = []
    def h(x, y):
        best = -9; run = u = far = 0
        for R in ridges:
            run += .37
            for (ax, ay, ah), (bx, by, bh) in zip(R, R[1:]): ux, uy = bx - ax, by - ay; t = max(0, min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))); d = math.hypot(x - ax - ux * t, y - ay - uy * t); e = ah + (bh - ah) * t - 1.5 * d + .5 * d * d; run += math.hypot(ux, uy); best, u, far = (e, (run - math.hypot(ux, uy) * (1 - t)) * 7.3, d) if e > best else (best, u, far)
        u += .8 * noise.noise(Vector((x * 4, y * 4, seed))); spur = abs((u % 1) * 2 - 1); return best + max(0, min(1, best * 5)) * (min(1, far * 7) * (.105 * spur - .05) + .02 * noise.noise(Vector((x * 9, y * 9, seed)))) # spurs and gullies running down from the crest
    for j in range(ny + 1): V.append([bm.verts.new((x, y, h(x, y))) for x, y in ((-L / 2 + L * i / nx, -W / 2 + W * j / ny) for i in range(nx + 1))])
    for a, b in zip(V, V[1:]):
        for i in range(nx): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, -1), clear_outer=True); o = thin(obj(bm), tris)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); out = []
    def zone(f):
        c = f.calc_center_median()
        if ice:
            for (ax, ay), (bx, by) in zip(ice[0], ice[0][1:]):
                ux, uy = bx - ax, by - ay; t = max(0, min(1, ((c.x - ax) * ux + (c.y - ay) * uy) / (ux * ux + uy * uy)))
                if math.hypot(c.x - ax - ux * t, c.y - ay - uy * t) < ice[1]: return 'ice'
        return 'snow' if f.normal.z > .6 - .22 * min(1, max(0, c.z) / .5) + .05 * noise.noise(c * 6) else 'rock'
    Z = {f.index: zone(f) for f in bm.faces}
    for z in ('rock', 'snow', 'ice'):
        b = bm.copy(); b.faces.ensure_lookup_table(); drop = [f for f in b.faces if Z[f.index] != z]
        if len(drop) < len(b.faces): bmesh.ops.delete(b, geom=drop, context='FACES'); out.append((z, obj(b)))
        else: b.free()
    bm.free(); return out
def drift(seed): # a wind-shaped dune of snow, fitted into 1 x 1 x 1: long tail, sharp crest, hollow lee side
    bm = ball(1, (1, 1, 1), (0, 0, 0), .25, 1.3, seed)
    for v in bm.verts: x, y, z = v.co; k = max(0, 1 - abs(y) * .5); v.co = Vector((x * .5 + (.16 * z if z > 0 else 0) - .1 * y * y, y * .5, max(-.05, z * (.62 + .38 * x) * k)))
    m = max(v.co.z for v in bm.verts)
    for v in bm.verts: v.co.z = v.co.z / m if v.co.z > 0 else -.05
    return [('snow', thin(obj(bm), 46))]

def quadruped(b, horn, extra=()): return [('fur', fuse(b, .045, 180)), ('horn', obj(join(horn)))] + list(extra)
def reindeer(graze=0): # 1.2 m at the withers, head to +X: thick mane, big forked antlers; graze = muzzle in the snow
    b = [ball(.31, (1.95, .82, 1), (0, 0, 1.0), .08, 2, 1), ball(.27, (1, .85, 1.1), (.46, 0, 1.05))]; H = Vector((1.06, 0, .5)) if graze else Vector((.98, 0, 1.52)); b += [tube((.45, 0, 1.08), H - Vector((.12, 0, -.05)), .2, .11, 7), ball(.13, (1.3, .85, .95), H), tube(H, H + (Vector((.2, 0, -.3)) if graze else Vector((.3, 0, -.12))), .1, .06, 6)]
    b += [t for x, k in ((.44, .03), (-.44, -.1)) for s in (-1, 1) for t in (tube((x, s * .14, .95), (x + k, s * .14, .5), .11, .06, 6), tube((x + k, s * .14, .52), (x, s * .14, 0), .05, .045, 5))]
    P = lambda x, y, z: H + (Vector((-z * .75 + x, y, z * .75 + x * .3)) if graze else Vector((x, y, z))); horn = [t for s in (-1, 1) for t in (limb(P(-.05, s * .07, .1), P(-.3, s * .3, .5), .035, .03), spike(P(-.3, s * .3, .5), P(-.02, s * .46, .95), .035), spike(P(-.22, s * .25, .38), P(.12, s * .24, .52), .03), spike(P(-.24, s * .34, .62), P(-.42, s * .42, .9), .03), spike(P(-.12, s * .42, .8), P(.12, s * .36, .98), .025))]
    return quadruped(b, horn, [('mane', thin(obj(ball(.24, (.75, .92, 1.15), (.62, 0, .92 if graze else 1.06), .2, 3, 3)), 30)), ('mane', thin(obj(ball(.15, (.6, 1, 1.1), (-.6, 0, 1.08), 0, 1, 0, 2)), 18))])
def ibex(): # 0.95 m at the withers, head to +X and up, long ribbed horns swept back
    b = [ball(.29, (1.6, .8, .95), (0, 0, .82), .08, 2, 1), tube((.34, 0, .9), (.58, 0, 1.3), .16, .1, 7), ball(.1, (1.3, .85, .95), (.64, 0, 1.36)), tube((.64, 0, 1.35), (.86, 0, 1.24), .085, .05, 6)]
    b += [t for x, k in ((.34, .03), (-.34, -.06)) for s in (-1, 1) for t in (tube((x, s * .13, .78), (x + k, s * .13, .4), .1, .06, 6), tube((x + k, s * .13, .42), (x, s * .13, 0), .055, .05, 5))]
    return quadruped(b, [t for s in (-1, 1) for t in (limb((.62, s * .05, 1.42), (.5, s * .12, 1.78), .055, .045), limb((.5, s * .12, 1.78), (.22, s * .2, 1.98), .045, .03), spike((.22, s * .2, 1.98), (-.04, s * .25, 1.9), .035))])
def owl(): # snowy owl, 0.6 m, perched, looking to +X
    return [('snow', fuse([ball(.17, (.95, .95, 1.35), (0, 0, .24)), ball(.135, (1, 1.05, .95), (.02, 0, .5)), tube((-.06, 0, .2), (-.2, 0, .02), .09, .05, 5)], .03, 90)), ('eyes', obj(join([box(.03, .06, .06, (.145, s * .055, .52)) for s in (-1, 1)]))), ('bark', obj(join([tube((.12, 0, .47), (.2, 0, .44), .03, .005, 4)] + [box(.02, .26, .03, (.145 - k * .012, 0, .16 + k * .09)) for k in range(3)])))]
def folk(pose, santa=0): # a villager in winter clothes, 1.75 m, front to +X: 0 standing, 1 seated on a 0.46 m box. santa: only what is added to the seated villager (beard, long hood, round belly)
    q = dict(pantalon=('trousers', 56), chemise=('jacket', 84), peau=('skin', 60), noir=('boots', 24)); z = -.36 if pose == 1 else 0; out = [(q[k][0], thin(o, q[k][1])) for k, o in person(pose) if k in q]
    if santa: return [('jacket', thin(obj(ball(.3, (1, 1.05, .95), (.05, 0, 1.12 + z))), 34)), ('jacket', obj(join([tube((0, 0, 1.68 + z), (-.1, 0, 1.92 + z), .16, .08, 7), tube((-.1, 0, 1.92 + z), (-.3, 0, 1.94 + z), .08, .03, 5)]))), ('snow', thin(obj(ball(.17, (.7, .95, 1.25), (.12, 0, 1.5 + z), .2, 6, 1, 2)), 30)), ('snow', obj(join([tube((0, 0, 1.66 + z), (0, 0, 1.73 + z), .175, .175, 8), ball(.06, (1, 1, 1), (-.32, 0, 1.94 + z), 0, 1, 0, 1)])))]
    return out + [('hat', obj(join([tube((.01, 0, 1.68 + z), (0, 0, 1.76 + z), .15, .15, 8), tube((0, 0, 1.76 + z), (-.01, 0, 1.88 + z), .14, .06, 8)]))), ('hat', obj(tube((0, 0, 1.45 + z), (0, 0, 1.54 + z), .14, .12, 8)))]
def snowman(): # 1.9 m, front to +X
    return [('snow', thin(obj(ball(.55, (1, 1, .88), (0, 0, .4), .1, 2, 1)), 46)), ('snow', thin(obj(ball(.4, (1, 1, .92), (.02, 0, 1.08), .1, 2, 2)), 36)), ('snow', thin(obj(ball(.27, (1, 1, 1), (.02, 0, 1.58), .08, 2, 3)), 34)), ('carrot', obj(tube((.24, 0, 1.58), (.56, 0, 1.55), .055, .008, 5))),
        ('coal', obj(join([box(.06, .06, .06, (.25, s * .1, 1.68)) for s in (-1, 1)] + [box(.06, .07, .07, (.4, 0, .98 + k * .17)) for k in range(2)] + [tube((0, 0, 1.78), (0, 0, 1.82), .3, .3, 7), tube((0, 0, 1.82), (-.02, 0, 2.12), .19, .2, 7)]))), ('hat', obj(tube((.02, 0, 1.3), (.02, 0, 1.41), .31, .27, 8))), ('bark', obj(join([limb((0, s * .3, 1.15), (.1, s * .88, 1.45), .035, .02) for s in (-1, 1)] + [limb((.07, s * .72, 1.36), (.02, s * .84, 1.62), .02, .01) for s in (-1, 1)])))]
def sleigh(): # the sleigh of the night, 2.9 m, front to +X: body curved like a shell, gilded runners rolled up at the front, the sack
    prof = [(-1.25, 1.75, .5), (-1.15, .95, .62), (-.7, .55, .68), (.5, .52, .68), (1.0, .8, .62), (1.25, 1.35, .52)]; bm = bmesh.new(); A = [[bm.verts.new((x, y, z)) for y in (-w, w)] for x, z, w in prof]; B = [[bm.verts.new((x, s * (w + .07), t)) for s in (-1, 1)] for (x, z, w), t in zip(prof, (1.8, 1.35, 1.1, 1.05, 1.15, 1.42))]
    for a, b in zip(A, A[1:]): bm.faces.new((a[0], b[0], b[1], a[1]))
    for i in range(5):
        for s in (0, 1): bm.faces.new((A[i][s], A[i + 1][s], B[i + 1][s], B[i][s]))
    body = bake(obj(bm), ('SOLIDIFY', dict(thickness=.07)), ('TRIANGULATE', {})); gold = []
    for s in (-1, 1):
        R = [(-1.4, .06), (1.1, .06), (1.5, .22), (1.72, .55), (1.62, .85), (1.4, .82)]; gold += [limb((a[0], s * .58, a[1]), (b[0], s * .58, b[1]), .055, .055) for a, b in zip(R, R[1:])] + [limb((x, s * .58, .06), (x, s * .56, .6), .04, .04) for x in (-.8, .5)] + [limb((p[0], s * (p[2] + .07), t), (q[0], s * (q[2] + .07), u), .05, .05) for p, q, t, u in zip(prof, prof[1:], (1.8, 1.35, 1.1, 1.05, 1.15), (1.35, 1.1, 1.05, 1.15, 1.42))]
    return [('red', body), ('gold', obj(join(gold))), ('sack', thin(obj(ball(.55, (.85, 1, 1.15), (-.62, 0, 1.3), .25, 2, 2)), 50))]
def husky(): # sled dog standing, 0.6 m at the withers, head to +X, pricked ears, tail rolled over the back
    return [('fur', fuse([ball(.17, (1.9, .85, 1), (0, 0, .5), .05, 2, 1), tube((.24, 0, .54), (.42, 0, .76), .13, .1, 6), ball(.11, (1.1, .95, .95), (.45, 0, .8)), tube((.5, 0, .78), (.68, 0, .74), .06, .04, 5)] + [tube((.44, s * .06, .86), (.42, s * .08, 1.0), .05, .01, 4) for s in (-1, 1)] + [tube((x, s * .09, .5), (x + .02, s * .09, 0), .065, .04, 5) for x in (.22, -.25) for s in (-1, 1)] + [tube((-.3, 0, .56), (-.4, 0, .8), .06, .07, 5), tube((-.4, 0, .8), (-.22, 0, .84), .07, .03, 5)], .03, 120))]

R = [[(0, 0, .62, 2.3, .06, .04), (.85, .2, .5, 1.5, .12, .02), (-.75, -.25, .52, 1.7, -.08, -.05), (.25, -.8, .46, 1.1, .05, -.16), (-.2, .8, .42, .9, -.05, .2), (1.5, -.3, .34, .6, .2, -.05)], [(0, 0, .55, 3.1, .1, 0), (.6, .45, .46, 2.2, .14, .06), (-.55, .3, .48, 1.8, -.06, .1), (-.3, -.7, .5, 1.3, -.1, -.14), (.7, -.55, .4, .9, .16, -.12)], [(0, 0, .7, 1.2, .1, .05), (1.1, .15, .6, .95, .12, .08), (-1.1, .2, .62, 1.4, -.05, .03), (-1.95, -.2, .45, .7, -.2, -.05), (.4, -.7, .4, .6, .1, -.2)]]
HORN = [[(-.52, .12, .1), (-.2, .05, .32), (-.02, 0, .62), (.05, 0, .6), (.2, -.06, .36), (.5, -.12, .12)], [(0, 0, .6), (-.05, -.18, .3), (-.1, -.36, .06)], [(.02, 0, .58), (.12, .2, .28), (.16, .36, .05)]] # a lone tooth with a hooked top
WALL = [[(-.72, .05, .16), (-.5, 0, .4), (-.38, .02, .36), (-.2, -.03, .5), (-.1, 0, .44), (.1, .04, .56), (.2, 0, .47), (.42, -.04, .43), (.55, 0, .3), (.75, .06, .1)], [(-.5, 0, .38), (-.46, -.24, .12)], [(-.2, -.03, .48), (-.12, -.3, .14)], [(.1, .04, .54), (.2, -.28, .16)], [(.42, -.04, .4), (.5, -.3, .1)], [(-.2, 0, .46), (-.24, .3, .1)], [(.2, 0, .45), (.26, .32, .1)]] # a long serrated wall with its buttresses
MASS = [[(-.6, 0, .18), (-.36, .1, .44), (-.12, .16, .5), (.12, .14, .4), (.34, .04, .58), (.42, 0, .54), (.62, -.08, .2)], [(-.36, .1, .43), (-.42, -.2, .16)], [(.34, .04, .56), (.36, -.26, .16)], [(-.12, .16, .48), (-.1, .38, .1)], [(.34, .04, .5), (.4, .34, .1)]] # two summits holding a glacier between them
SETS = {'firA': fir(3, 15, 3.3, 7, 2.3, .52), 'firB': fir(8, 10.5, 3.7, 5, 1.7, .66), 'firC': fir(21, 19, 3.1, 7, 4.4, .6, 5, .9, {0: (1, 3), 1: (4,), 2: (0, 2), 4: (3,)}), 'firAFar': fir(3, 15, 3.4, 4, 2.4, .62, 5, 0, {}, 1), 'firBFar': fir(8, 10.5, 3.8, 3, 1.8, .74, 5, 0, {}, 1), 'firCFar': fir(21, 19, 3.1, 5, 4.2, .7, 5, .9, {1: (4,), 3: (1,)}, 1), 'ghost': ghost(),
    'larch': larch(5, 14, 20), 'larchFar': larch(5, 14, 9, 1), 'birch': birch(), 'birchFar': birch(1), 'shrub': shrub(), 'stump': stump(), 'cliff0': cliff(4), 'cliff1': cliff(17), 'waterfall': waterfall(), 'rockPeak0': peak(1.3, 1, HORN, 3, 230), 'rockPeak1': peak(1.7, .9, WALL, 8, 300), 'rockPeak2': peak(1.5, 1, MASS, 5, 290, ([(.02, .12), (.02, -.1), (-.05, -.32), (-.03, -.5)], .075)),
    'stoneDrift0': drift(2), 'stoneDrift1': drift(7), 'reindeer0': reindeer(), 'reindeer1': reindeer(1), 'ibex': ibex(), 'owl': owl(), 'folk0': folk(0), 'folk1': folk(1), 'santa': folk(1, 1), 'snowman': snowman(), 'sleigh': sleigh(), 'husky': husky()}
SETS.update({'rock%d' % i: crag(41 + i, r) for i, r in enumerate(R)})
export(SETS, 'givre')
