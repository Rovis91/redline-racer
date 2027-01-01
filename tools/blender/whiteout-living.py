# What lives and stands about in "whiteout" (Whiteout, Alpine Freestyle): cliffs, icefalls, glacier, boulders and drifts, spruces, larches and stone pines, skiers, villagers and the crowd, deer, and the small things of a ski resort.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/whiteout-living.py -- src/maps/whiteout/shapes-whiteout-living-blender.js
# Two frames. Rocks and trees: Blender's own (z up), their front towards -y, which is +z in the game. People and objects, functions of a Kit K: that of london.py, metres, y up, people and animals face +x, what has a front looks to +z. Origin on the ground.
# shapes-whiteout-living.js sizes the rocks, dresses the people and names the materials of the zones.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import london
from london import *

# ---------- snow and rock ----------
def split(bm, names, least=0): # one mesh in several zones, by the layer 'z' of its faces; least: triangles under which a zone is not worth a part
    l = bm.faces.layers.int['z']; out = []
    for k, n in enumerate(names):
        drop = [f for f in bm.faces if f[l] != k]
        if len(bm.faces) - len(drop) <= least: continue
        b = bm.copy(); m = b.faces.layers.int['z']; bmesh.ops.delete(b, geom=[f for f in b.faces if f[m] != k], context='FACES'); out.append((n, bake(obj(b), ('TRIANGULATE', {}))))
    bm.free(); return out
def snowed(bm, names, thr=.62, lift=.5, out=.12, keep=0): # the faces that look at the sky take a slab of snow `lift` thick that hangs over the edge; names: the zones of layer 'z', the snow is added after them. keep: area under which a ledge holds none
    l = bm.faces.layers.int.get('z') or bm.faces.layers.int.new('z'); bm.normal_update(); top = [f for f in bm.faces if f.normal.z > thr and f.calc_area() > keep]; k = len(names)
    new = bmesh.ops.extrude_face_region(bm, geom=top)['geom']; vs = {v for v in new if isinstance(v, bmesh.types.BMVert)}; bmesh.ops.delete(bm, geom=[f for f in top if f.is_valid], context='FACES_ONLY'); bm.normal_update()
    rim = {v: sum((Vector((f.normal.x, f.normal.y, 0)) for f in v.link_faces if not all(w in vs for w in f.verts)), Vector()) for v in vs}
    for v in vs: d = rim[v]; v.co += (d.normalized() * out * lift if d.length > .2 else Vector()) + Vector((0, 0, lift))
    for f in bm.faces:
        if any(v in vs for v in f.verts): f[l] = k
    return split(bm, [*names, 'snow'])
def icicle(at, h, r, lean=0): # hangs from `at`
    x, y, z = at; bm = bmesh.new(); e = bm.verts.new((x + lean, y, z - h)); q = [bm.verts.new((x + cos(a) * r, y + sin(a) * r, z)) for a in (.5, 2.6, 4.7)]; [bm.faces.new((q[(k + 1) % 3], q[k], e)) for k in range(3)]; return bm
def hull(P): # the convex block round a cloud of points
    bm = bmesh.new(); [bm.verts.new(p) for p in P]; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.01); g = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=.12, verts=bm.verts, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def gathered(B, names=('rock', 'rockDark', 'rockLight'), thr=.62, lift=.5, keep=.5): # blocks [(mesh, tone), ...] as one rock under its snow; the faces buried in a neighbour go
    for bm, _ in B: bm.normal_update(); bm.faces.ensure_lookup_table()
    S = [([(f.normal.copy(), f.verts[0].co.copy()) for f in bm.faces], [min(v.co[i] for v in bm.verts) for i in range(3)], [max(v.co[i] for v in bm.verts) for i in range(3)]) for bm, _ in B]; all_ = bmesh.new(); lay = all_.faces.layers.int.new('z')
    def inside(p, k): F, lo, hi = S[k]; return all(lo[i] - .01 < p[i] < hi[i] + .01 for i in range(3)) and all((p - c).dot(n) < .02 for n, c in F)
    for k, (bm, tone) in enumerate(B):
        dead = [f for f in bm.faces if any(j != k and all(inside(v.co, j) for v in f.verts) for j in range(len(B)))]; bmesh.ops.delete(bm, geom=dead, context='FACES'); l = bm.faces.layers.int.new('z')
        for f in bm.faces: f[l] = tone
        me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); all_.from_mesh(me); bpy.data.meshes.remove(me)
    bmesh.ops.triangulate(all_, faces=all_.faces); return snowed(all_, names, thr, lift, keep=keep)
def cliff(seed, L, W, H, cell, prof=lambda u, v: 1, lean=(0, 0), tilt=(0, 0), beds=(1, 3), edge=(.35, .8), ice=0, snow=(.6, .5), slant=.45, foot=3, fit=None, tones=None):
    # split rock, whole all round: pillars side by side, each a pile of blocks that crack at their own heights, tops cut on a slant; the outer ones lower, so that the face steps back unevenly. Snow where it can lie, banks of it at the foot. The foot is 1 m under the ground: the assembly sends it deeper.
    # cell: width of a pillar; prof(u, v): how high it stands there, u along, v across, -1 to 1; lean: how far the top has moved; tilt: slope of the beds; beds: blocks in a pile; edge: height of the outer pillars; slant: slope of the cuts; ice: icicles under the lips; foot: banks of snow; fit(point): moves what would stand in the way
    rnd = random.Random(seed); nx, ny = max(2, round(L / cell)), max(2, round(W / cell)); B = []; spikes = []; cx, cy = L / nx, W / ny
    for j in range(ny):
        for i in range(nx):
            u, v = (i + .5 + (.25 if j % 2 else -.25) * (nx > 2)) / nx * 2 - 1, (j + .5) / ny * 2 - 1; out = j in (0, ny - 1); h = H * prof(u, v) * (rnd.uniform(*edge) if out and ny > 2 or ny == 2 and rnd.random() < .4 else rnd.uniform(.78, 1)); x, y = u * L / 2 + rnd.uniform(-.2, .2) * cx, v * W / 2 + rnd.uniform(-.15, .15) * cy
            k = rnd.randint(*beds); Z = [0]; [Z.append(Z[-1] + rnd.uniform(.5, 1.5)) for _ in range(k)]; Z = [z / Z[-1] * h for z in Z]; tone = (tones or (0, 0, 1, 1, 2))[rnd.randrange(5)]; n = rnd.choice((5, 6, 6, 7)); a0 = rnd.uniform(0, TAU); A = [a0 + (q + rnd.uniform(-.28, .28)) / n * TAU for q in range(n)]; rx, ry = cx * rnd.uniform(.66, .95), cy * rnd.uniform(.66, .95)
            for b in range(k):
                z0, z1 = Z[b], Z[b + 1]; s = 1 - .13 * b * rnd.uniform(.3, 1.3); ox, oy = (rnd.uniform(-.07, .07) * rx * (b > 0) for _ in 'xy'); last = b == k - 1; sl = (rnd.uniform(-slant, slant), rnd.uniform(-slant, slant)) if last else (rnd.uniform(-.1, .1), rnd.uniform(-.1, .1)); P = []; rag = [rnd.uniform(.9, 1.1) for _ in A]; chop = rnd.randrange(n) if rnd.random() < .6 else -9; deep = rnd.uniform(.2, .5) * min(z1 - z0, 2.2 * cell)
                for z, g in ((z0 - .15, 1.03), ((z0 + z1) / 2, 1.05), (z1 - (z1 - z0) * .1, .98), (z1, .84)):
                    for e, (a, q) in enumerate(zip(A, rag)):
                        X, Y = x + ox + cos(a) * rx * s * g * q, y + oy + sin(a) * ry * s * g * q; up = z - deep * (g < 1 and e in (chop, (chop + 1) % n)) + ((X - x) * sl[0] + (Y - y) * sl[1] if g == .84 or z == z1 - (z1 - z0) * .1 else 0) + ((X * tilt[0] + Y * tilt[1]) * min(1, z / 5) if z > 0 else 0); t = max(0, min(1, up / H)); p = Vector((max(-L / 2, min(L / 2, X)) + lean[0] * t, max(-W / 2, min(W / 2, Y)) + lean[1] * t, up if z > 0 else -1)); fit and fit(p); P.append(p)
                B.append((hull(P), (tone + (b % 2 if beds[1] > 3 else 0)) % 3))
                if rnd.random() < ice and out: # under the lip, on the corners that look outwards
                    lip = sorted(P[2 * n:3 * n], key=lambda p: p.y * (1 if j == 0 else -1))[:3]
                    for _ in range(rnd.randint(2, 5)): u, w = rnd.sample(lip, 2); q = u.lerp(w, rnd.random()).lerp(Vector((x, y, u.z)), .04); spikes.append(icicle((q.x, q.y, q.z + .3), rnd.uniform(1, .08 * H + 1), rnd.uniform(.14, .32)))
    top = max(v.co.z for b, _ in B for v in b.verts)
    for b, _ in B:
        for v in b.verts: v.co.z *= H / top if v.co.z > 0 else 1
    for s in spikes:
        for v in s.verts: v.co.z *= H / top
    out = gathered(B, thr=snow[0], lift=snow[1], keep=.012 * cell * cell)
    for i in range(foot): s = rnd.choice((-1, 1)); q = cell * rnd.uniform(.5, .95); out += mound(seed + i, rnd.uniform(-.42, .42) * L, s * (W / 2 - q * .2), q * 1.5, q * .6, q * rnd.uniform(.3, .55), 'snow')
    return out + ([('ice', obj(join(spikes)))] if spikes else [])
def stones(seed, L, lift=.3, thr=.62): # boulders as they fell: L = [(x, y, half length, half width, height, turn), ...], each a worn block with a few split faces, its snow on it
    rnd = random.Random(seed); B = []
    for k, (x, y, a, b, h, t) in enumerate(L):
        P = []
        for i in range(8 if h < 1 else 13):
            q = i * 2.4 + rnd.uniform(-.4, .4); z = 0 if i < 5 else rnd.choice((.3, .55, .8, .95)); g = (1, 1.04, .98, .74, .45)[(0, .3, .55, .8, .95).index(z)] * rnd.uniform(.85, 1.08); X, Y = cos(q) * a * g, sin(q) * b * g; P.append(Vector((X * cos(t) - Y * sin(t) + x, X * sin(t) + Y * cos(t) + y, z * h)))
        P += [Vector((p.x * 1.0, p.y * 1.0, -1 if h > .5 else -.1)) for p in P if p.z < .35 * h]; B.append((hull(P), k % 2))
    return gathered(B, thr=thr, lift=lift, keep=.1 * min(1, L[0][2]))
def put(parts, x, y, z, a=0, s=1): # several zones moved together
    for _, o in parts:
        for v in o.data.vertices: p = v.co * s; v.co = Vector((p.x * cos(a) - p.y * sin(a) + x, p.x * sin(a) + p.y * cos(a) + y, p.z + z))
    return parts
def far(parts, ratio): # a light version by decimation
    return [(z, bake((lambda o: (setattr(o, 'data', p.data.copy()), C.collection.objects.link(o), o)[2])(p.copy()), ('DECIMATE', dict(ratio=ratio)))) for z, p in parts if len(p.data.polygons) * ratio > 3]
def sheet3(rows, zone): # a skin over rows of points; zone(row, column): the zone of a cell
    bm = bmesh.new(); lay = bm.faces.layers.int.new('z'); V = [[bm.verts.new(p) for p in r] for r in rows]
    for i, (a, b) in enumerate(zip(V, V[1:])):
        for j in range(len(a) - 1): f = bm.faces.new((a[j], a[j + 1], b[j + 1], b[j])); f[lay] = zone(i, j)
    return bm
ICE = ('ice', 'iceWhite', 'iceDeep')
def curtain(seed, w, P, x, n, flare=.25): # one frozen fall, its front towards -y: P = its path [(depth y, height z), ...] from the lip down; n folds between pillars of white ice and blue hollows; free falls end in long spikes
    rnd = random.Random(seed); rows = []; amp = [rnd.uniform(.7, 1.6) for _ in range(2 * n + 1)]; H = P[0][1]; spikes = []; U = [(j + rnd.uniform(-.3, .3)) / (2 * n) * 2 - 1 for j in range(2 * n + 1)]
    for i, (y, z) in enumerate(P):
        k = 1 + flare * (1 - z / H); rows.append([(x + u * w / 2 * k + rnd.uniform(-.2, .2), y - (amp[j] if j % 2 else -.5) * (1 if 0 < i < len(P) - 1 else .5) + 2.6 * abs(u) ** 3, z + rnd.uniform(-.6, .6) * (1 < i < len(P) - 1)) for j, u in enumerate(U)])
    bm = sheet3(rows, lambda i, j: 1 if (i * 7 + j * 3 + seed) % 5 == 0 and j % 4 < 2 else 2 if (j + i // 2) % 4 == 3 else 0)
    for i in range(1, len(P) - 1):
        if P[i][0] - P[i + 1][0] > 1.2: # a ledge under it: spikes hang in front
            for _ in range(n): u = rnd.uniform(-.92, .92); h = rnd.uniform(.35, .95) * min(13, P[i - 1][1] - P[i][1]); r = rnd.uniform(.35, .8); q = tube((x + u * w / 2, P[i][0] - rnd.uniform(.6, 1.6), P[i][1] + h * .5 + 1), (x + u * w / 2, P[i][0] - rnd.uniform(.9, 1.8), P[i][1] - h * .5), r, .05, 5); spikes.append(q)
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE'); bm.normal_update()
    if sum(f.normal.y * f.calc_area() for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return split(bm, ICE) + [('iceWhite', obj(join(spikes)))] if spikes else split(bm, ICE)
def mound(seed, x, y, rx, ry, h, zone='iceWhite'): # the swollen foot of a fall
    bm = ball(1, (rx, ry, h), (x, y, 0), .35, 1.7, seed, 2); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -1), plane_no=(0, 0, -1), clear_outer=True); return [(zone, bake(obj(bm), ('DECIMATE', dict(ratio=.34)), ('TRIANGULATE', {})))]
def icefall(): # 64 x 16 x 62: three curtains over the stepped wall, their feet grown together, a basin for the slab that falls from the third
    wall = cliff(61, 64, 8.5, 62, 7.5, prof=lambda u, v: .9 + .1 * v - .1 * u * u, edge=(.7, .95), snow=(.6, .8), foot=0); put(wall, 0, 4, 0)
    F = lambda y0, H, S: [(y0, H + .8), (y0 - 1.6, H)] + [(y0 - 1.6 - a, H * b) for a, b in S]
    return wall + curtain(3, 17, F(1.5, 59, [(.4, .86), (.9, .72), (2.6, .66), (2.9, .5), (3.2, .36), (4.4, .31), (4.8, .15), (5.8, -.02)]), -15, 7) + curtain(5, 12, F(1.3, 52, [(.5, .8), (1, .6), (2.4, .54), (2.8, .36), (3.2, .2), (4.4, .15), (5.4, -.02)]), 5, 5) + curtain(8, 9, F(1, 46, [(.5, .78), (.9, .62), (1, .52), (3.2, .45), (3.6, .24), (4.8, .18), (5.4, -.02)]), 21.5, 4) \
        + mound(1, -15, -5.4, 11, 3, 3.4) + mound(2, 3, -5, 8, 2.6, 2.6) + mound(3, 21, -4.6, 6.5, 2.6, 2) + mound(4, -5, -5.6, 7, 2.2, 2.2, 'snow') + mound(6, 29, -4, 4.5, 3, 3, 'snow') + mound(7, -28.5, -4, 4.5, 3, 3.6, 'snow')
def icefall2(): # 26 x 10 x 38
    wall = cliff(64, 26, 6, 38, 5.5, edge=(.7, .95), foot=0); put(wall, 0, 2, 0); return wall + curtain(12, 12, [(0, 37.4), (-1.9, 36), (-2.2, 27), (-3, 24), (-3.2, 14), (-4, 11), (-4.6, -.6)], -2, 5) + curtain(15, 5, [(0, 33.5), (-1.8, 32), (-2.1, 22), (-2.3, 15)], 8.5, 3, 0) + mound(9, -2, -3, 8, 1.9, 2.4) + mound(10, 8, -2.6, 4, 2, 2, 'snow')
def serac(rnd, x, y, w, d, h, a): # a leaning tower of glacier ice, white on top, deep blue at the foot
    bm = bmesh.new(); lay = bm.faces.layers.int.new('z'); k = (rnd.uniform(-.14, .14), rnd.uniform(-.2, .02)); R = []
    for t, g in ((0, 1.06), (.45, 1), (.96, .92)): R.append([bm.verts.new((x + k[0] * h * t + (i * cos(a) - j * sin(a)) * g, y + k[1] * h * t + (i * sin(a) + j * cos(a)) * g, -1 if t == 0 else h * t + (rnd.uniform(-.07, .07) * h))) for i, j in ((-w / 2, -d / 2 * rnd.uniform(.7, 1.1)), (w * rnd.uniform(-.15, .15), -d / 2 * rnd.uniform(1, 1.3)), (w / 2, -d / 2 * rnd.uniform(.7, 1.1)), (w / 2, d / 2), (-w / 2, d / 2))])
    for q, (p, c) in enumerate(zip(R, R[1:])):
        for i in range(5): f = bm.faces.new((p[i], p[(i + 1) % 5], c[(i + 1) % 5], c[i])); f[lay] = 2 if q == 0 and i != 1 else 1 if i == 0 and rnd.random() < .6 else 0
    bm.faces.new(R[-1]); bm.normal_update(); return bm
def glacier(): # 130 x 70 x 46, its broken front towards -y: rows of seracs stepping down, crevasses between them, a smooth back under snow
    rnd = random.Random(17); bms = []
    for j, (y, h, n) in enumerate(((-28, 13, 11), (-16, 25, 10), (-3, 35, 9), (11, 42, 8))):
        for i in range(n): x = (i + .5) / n * 2 - 1; c = 1 - .45 * x * x; bms.append(serac(rnd, x * 64 + rnd.uniform(-1.5, 1.5), y + 9 * x * x + rnd.uniform(-2, 2), 124 / n * rnd.uniform(.7, .92), 12 * rnd.uniform(.85, 1.15), h * c * rnd.uniform(.78, 1.1), rnd.uniform(-.2, .2)))
    o = [snowed(b, ICE, .7, 1.1, keep=2) for b in bms]; Z = {}
    for L in o:
        for z, p in L: Z.setdefault(z, []).append(p)
    rows = [[(x * 64, 14 + 4 * abs(x) + y, (1 - .4 * x * x) * h + 1.5 * noise.noise(Vector((x * 5, y * .2, 2)))) for x in [i / 7 - 1 for i in range(15)]] for y, h in ((0, 34), (6, 42.5), (18, 44), (21, -1))]; b = sheet3(rows, lambda i, j: 0); bm0 = split(b, ('snow',))
    return [(z, merged(L)) for z, L in Z.items()] + bm0
def merged(L): bm = bmesh.new(); [bm.from_mesh(o.data) for o in L]; return obj(bm)
def arch(): # 60 x 16 x 34, a bridge of rock over the piste: 26.6 m wide and 17.6 m high inside; blocks leaning on one another along the vault, pillars against its legs
    rnd = random.Random(23); B = []; N = 11; pw = lambda v, e: math.copysign(abs(v) ** e, v); I = lambda a: Vector((13.5 * pw(cos(a), .42), 0, 18.1 * max(0, sin(a)) ** .55)); O = lambda a: Vector((27 * pw(cos(a), .55), 0, 31 * max(0, sin(a)) ** .5))
    def fit(p): # nothing in the opening
        if abs(p.x) < 13.5 and p.z < 18.1: q = 18.1 * max(0, 1 - (abs(p.x) / 13.5) ** 4.76) ** .275; p.z = max(p.z, q) if abs(p.x) < 11 else p.z; p.x = math.copysign(13.5, p.x) if abs(p.x) >= 11 and p.z < q else p.x
    for i in range(N):
        a, b = pi * (1 - i / N), pi * (1 - (i + 1) / N); d = 7.4 - 2 * sin((a + b) / 2) ** 2 + rnd.uniform(-.9, .5); up = rnd.uniform(.94, 1.1); P = []
        for c, e in ((a, -.03), (b, .03)):
            c = max(0, min(pi, c - e)); p, q = I(c), O(c) * up
            for t, y in ((0, -.8), (0, .8), (.35, -1.08), (.35, 1.05), (.8, -.95), (.8, .95), (1, -.5), (1, .5)): v = p.lerp(q, t); v.y = y * d * rnd.uniform(.9, 1.08); v += Vector((rnd.uniform(-.5, .5), 0, rnd.uniform(-.3, .8))) * (t > 0); v.z = -1 if c in (0, pi) else v.z; fit(v); P.append(v)
        B.append((hull(P), (0, 1, 0, 2, 1, 0)[i % 6]))
    for s, L in ((-1, ((25, -3.5, 5, 24), (19, 4, 5, 20), (26.5, 3, 4, 17), (18, -5, 3.6, 13))), (1, ((25, 3, 5.4, 27), (20, -4, 4.6, 17), (26.5, -4, 4, 13), (19, 5, 3.6, 22)))):
        for k, (x, y, r, h) in enumerate(L): A = [(q + rnd.uniform(-.25, .25)) / 6 * TAU for q in range(6)]; sl = rnd.uniform(-.5, .5); P = [Vector((min(30, max(13.6, x + cos(a) * r * g)) * s, max(-8, min(8, y + sin(a) * r * g)), -1 if not t else h * t + (cos(a) * r * sl if t > .9 else 0))) for t, g in ((0, 1.1), (.5, 1.04), (.92, .95), (1, .75)) for a in A]; B.append((hull(P), k % 3))
    ice = [icicle((x, y, 18.1 * (1 - abs(x / 13.5) ** 4.76) ** .275 + .4), rnd.uniform(.5, 1.4), rnd.uniform(.12, .24)) for x, y in ((-9, -4.6), (-7.6, -4.2), (-4, -4.4), (3, -4.4), (4.2, -4.6), (8.5, -4.6), (-6, 4.4), (2, 4.2), (7, 4.4))]
    return gathered(B, lift=.6) + [('ice', obj(join(ice)))] + mound(3, -25, -7.5, 6, 3, 3, 'snow') + mound(4, 25, 7.4, 6, 3, 3, 'snow') + mound(5, 24, -7.6, 4, 2.4, 2, 'snow')
def drift(seed, cut=0): # a dune shaped by the wind, 1 x 1 x 1: a winding sharp crest, a long back to windward, a hollow under the crest on the lee side (-y)
    rnd = random.Random(seed); rows = []; n = 11
    for i in range(n):
        t = i / (n - 1); h = (sin(pi * t ** .8)) ** .75 * (1 - .12 * sin(t * 9 + seed)); c = -.1 + .17 * sin(t * 4.2 + seed) * (1 - t); w = .16 + .34 * sin(pi * t) ** .6; x = t - .5
        rows.append([(x, max(-.5, c - w * 1.05), -.05), (x + .01, c - w * .55, h * .16), (x + .015, c - .07, h * .5), (x, c, h), (x - .01, c + w * .35, h * .74), (x, c + w * .8, h * .3), (x, min(.5, c + w * 1.35), -.05)])
    bm = sheet3(rows, lambda i, j: 0); bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update()
    if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return [('snow', obj(bm))]
def knoll(seed, ribs): # 44 x 26 x 10: a hump of snow, rock breaking through: ribs = [(x, y, L, W, H, turn), ...]
    bm = bmesh.new(); N = 14; lay = bm.faces.layers.int.new('z'); R = []
    for k, r in enumerate((1, .8, .55, .28)): R.append([bm.verts.new((cos(i / N * TAU) * 22 * r * (1 + .1 * noise.noise(Vector((cos(i / N * TAU) * 2, sin(i / N * TAU) * 2, seed + k * .4)))), sin(i / N * TAU) * 13 * r * (1 + .1 * noise.noise(Vector((cos(i / N * TAU) * 2, sin(i / N * TAU) * 2, seed + 5 + k * .4)))), (-1, 3.4, 7.2, 9.2)[k] + (1.4 * noise.noise(Vector((i * 1.3, k * 2, seed))) if k else 0))) for i in range(N)])
    e = bm.verts.new((1, 0, 9.9))
    for a, b in zip(R, R[1:]): [bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i])) for i in range(N)]
    [bm.faces.new((R[-1][i], R[-1][(i + 1) % N], e)) for i in range(N)]; bmesh.ops.triangulate(bm, faces=bm.faces); out = [('snow', obj(bm))]
    for i, (x, y, l, w, h, a) in enumerate(ribs): out += put(cliff(seed * 9 + i, l, w, h, 4.2, beds=(1, 1), snow=(.55, .4), foot=0), x, y, 2, a)
    return out
def moraine(): # 120 x 24 x 14: a long bank of stones the glacier pushed, rounded by snow, its boulders showing
    rnd = random.Random(31); rows = []
    for i in range(25): t = i / 24; h = 13.2 * min(1, 5 * t, 5 * (1 - t)) ** .6 * (.84 + .3 * noise.noise(Vector((i * .7, 3, 1)))); x = t * 120 - 60; c = 2.5 * sin(i * .6); rows.append([(x, -12, -1), (x + rnd.uniform(-1, 1), c - 7, h * .42 + rnd.uniform(-.6, .6)), (x + rnd.uniform(-1, 1), c - 2, h * .9), (x, c + .6, h), (x + rnd.uniform(-1, 1), c + 6, h * .5 + rnd.uniform(-.6, .6)), (x, 12, -1)])
    bm = sheet3(rows, lambda i, j: 0); bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update()
    if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    out = [('snow', obj(bm))]
    return out + stones(200, [(-54 + i * 5.4 + rnd.uniform(-2, 2), rnd.choice((-1, -1, 1)) * rnd.uniform(6.5, 10), q * .75, q * .6, q * rnd.uniform(.8, 1.3) + 1.5, rnd.uniform(0, 6)) for i in range(21) for q in [rnd.uniform(2, 5)]])
def banner(): # 30 x 18 x 18, cut flat towards -y: a painted mark stands on that face (mark)
    def flat(q):
        if abs(q.x) < 11.5 and q.z > 0 and q.y < 0: q.y = max(-7.6 + .06 * q.z, q.y)
    face = [Vector((x, y if z < 0 else -7.6 + .06 * z if y < 0 else y, z)) for x in (-11, 11) for y, z in ((-7.6, -1), (-7.6, 11), (4, -1), (3, 12))] + [Vector((x, -7.6 + .06 * z, z)) for x, z in ((-7, 14), (3.4, 15.2), (8, 13))] + [Vector((2, 2, 15.5))]
    rest = cliff(47, 30, 18, 18, 6.5, prof=lambda u, v: 1 - .35 * u * u, edge=(.5, .9), snow=(.6, .6), fit=flat); return rest + gathered([(hull(face), 2)], lift=.6)
def mark(K): # two peaks and the track of a skier, 17 x 10 m, painted thick on the flat face (front +z), y from the foot of the rock
    face = lambda P, z=.16: [(x * .86 - 1.9, y * .9 + 1.9, 7.5 - .054 * y + z) for x, y in P]; up = lambda P, d=1: solid([face(P, -.5), face(P, .2 * d)], 3)
    K('paintOrange', up([(-8.5, 3), (-3.4, 12.2), (1.1, 4.4), (-.9, 4.4), (-3.4, 8.6), (-6.4, 3)]), up([(-.2, 7.4), (3.4, 13.4), (8.8, 3), (6.6, 3), (3.4, 9.2), (1, 5.4)])); K('paintLime', up([(-7.6, 1.5), (-2, 2.5), (3, 1.5), (8.4, 2.5), (8.4, 1.7), (3, .7), (-2, 1.7), (-7.6, .7)]))
    K('paintWhite', up([(-4.3, 10.5), (-3.4, 12.2), (-2.5, 10.6), (-3, 10.1), (-3.4, 10.7), (-3.8, 10)], 1.4), up([(2.4, 11.7), (3.4, 13.4), (4.3, 11.7), (3.8, 11.1), (3.4, 11.8), (2.9, 11.2)], 1.4))
def cairn(): # 5 x 5 x 6: stones laid one on the other, the summit cross in larch wood
    rnd = random.Random(3); out = []
    for k, (r, n, z) in enumerate(((1.75, 8, 0), (1.3, 6, .8), (.9, 5, 1.55), (.45, 3, 2.25))): out += put(stones(60 + k, [(cos(i / n * TAU + k) * r, sin(i / n * TAU + k) * r, rnd.uniform(.55, .8), rnd.uniform(.45, .6), rnd.uniform(.85, 1.1), rnd.uniform(0, 6)) for i in range(n)], .12), 0, 0, z)
    bm = bmesh.new(); return out + [('wood', obj(join([box(.3, .26, 6, (0, 0, 3)), box(2.3, .24, .28, (0, 0, 4.75))]))), ('snow', obj(join([box(2.34, .28, .1, (0, 0, 4.94)), box(.34, .3, .1, (0, 0, 6.04))])))]

peak = lambda x=0, p=1.2, y=0, k=.95: lambda u, v: max(.12, 1 - k * min(1, hypot(u - x, (v - y) * .8)) ** p)
ROCK = dict(
    wall0=lambda: cliff(11, 22, 17, 34, 5.6, ice=.4), wall1=lambda: cliff(13, 28, 18, 46, 6.2, tilt=(.12, 0), ice=.3), wall2=lambda: cliff(19, 16, 17, 40, 5.4, lean=(1, 0), ice=.35), wall3=lambda: cliff(29, 25, 18, 30, 6, tilt=(-.16, 0), ice=.4), wall4=lambda: cliff(37, 20, 17, 54, 6, ice=.3, beds=(2, 4)),
    high0=lambda: cliff(41, 36, 30, 62, 9, edge=(.45, .85), snow=(.6, .7)), high1=lambda: cliff(43, 44, 30, 78, 9.5, tilt=(.1, 0), edge=(.45, .85), snow=(.6, .7)),
    hornL=lambda: cliff(51, 34, 26, 46, 6.4, prof=peak(.25, 1.1, .1), lean=(3, 0), edge=(.7, 1), slant=.7, ice=.25), hornR=lambda: cliff(53, 34, 26, 58, 6.6, prof=peak(-.3, 1.05, .1), lean=(-3, 0), edge=(.7, 1), slant=.7, ice=.25),
    buttress=lambda: cliff(57, 52, 24, 50, 12, tilt=(.17, 0), beds=(4, 6), tones=(0, 0, 0, 1, 1), edge=(.72, .95), slant=.25, ice=.1, foot=5), nose=lambda: cliff(59, 60, 30, 52, 9, prof=lambda u, v: 1 - .45 * max(0, u + .2) ** 1.5, edge=(.45, .85), snow=(.6, .7), foot=5),
    headwall0=lambda: cliff(91, 230, 70, 130, 21, prof=lambda u, v: (.86 + .14 * sin(u * 5 + 1)) * (1 - .15 * u * u), edge=(.4, .85), beds=(2, 3), snow=(.58, 1.6), slant=.6, foot=9), headwall1=lambda: cliff(93, 150, 60, 110, 18, prof=lambda u, v: (.86 + .14 * sin(u * 4.4)) * (1 - .2 * u * u), edge=(.4, .85), beds=(2, 3), snow=(.58, 1.6), slant=.6, foot=7), headwall2=lambda: cliff(97, 210, 70, 120, 20, prof=lambda u, v: (.84 + .16 * cos(u * 5.2 + .6)) * (1 - .15 * u * u), edge=(.4, .85), beds=(2, 3), snow=(.58, 1.6), slant=.6, foot=9),
    crag0=lambda: cliff(71, 60, 42, 60, 10.5, prof=peak(.2), edge=(.7, 1), slant=.8, snow=(.58, .9)), crag1=lambda: cliff(73, 72, 40, 48, 11, prof=peak(-.35, 1.5, 0, .8), tilt=(.15, 0), edge=(.6, 1), slant=.7, snow=(.58, .9)), crag2=lambda: cliff(79, 52, 44, 76, 10.5, prof=peak(0, 1), edge=(.7, 1), slant=.9, snow=(.58, .9)), crag3=lambda: cliff(83, 80, 46, 38, 11.5, prof=lambda u, v: .72 + .28 * sin(u * 6), tilt=(-.1, 0), edge=(.35, .8), slant=.6, snow=(.58, .9)),
    arch=arch, icefall=icefall, icefall2=icefall2, glacier=glacier, banner=banner, moraine=moraine, cairn=cairn,
    knoll0=lambda: knoll(2, [(9, -7, 16, 7, 6.5, .2), (-12, -5, 9, 6, 5, -.3)]), knoll1=lambda: knoll(5, [(-8, -6.5, 18, 8, 8, -.15)]), knoll2=lambda: knoll(8, [(2, -8.5, 10, 6, 5, .1), (14, -3, 11, 8, 7, .6), (-15, 3, 8, 6, 5.5, 0)]),
    boulder0=lambda: stones(101, [(-.6, 0, 2.9, 2.5, 4.6, .3), (2.6, -1, 1.7, 1.4, 2.2, 1), (-2.6, -2, 1.1, .9, 1.1, 0)]), boulder1=lambda: stones(103, [(.4, .2, 3.4, 2.7, 3.4, -.2), (-2.6, -.8, 1.4, 1.2, 1.8, .6)]), boulder2=lambda: stones(107, [(-1.6, .3, 2, 2.3, 4, .2), (1.7, 0, 2.2, 1.9, 2.9, -.5), (.2, -2.3, 1.1, .8, 1.1, 1)]), boulder3=lambda: stones(109, [(0, 0, 3.4, 2.9, 4.8, 0)]),
    erratic0=lambda: stones(113, [(0, 0, 7.6, 5.6, 9, 0)], .5), erratic1=lambda: stones(127, [(-1, 0, 7.4, 6, 11, .1), (6.5, -4, 2.4, 2, 2.6, .5)], .5),
    scree0=lambda: stones(131, [(-2, .2, 1.1, .9, 1.7, 0), (-.5, -.8, .7, .6, .8, 1), (.6, .5, 1, .8, 1.3, .6), (2.1, -.3, .8, .7, .9, 2), (1.5, -1.3, .5, .4, .5, 0)], .18), scree1=lambda: stones(137, [(-1, 0, 1.5, 1.1, 1.9, .4), (.9, .5, .9, .8, 1.1, 0), (1.3, -.9, .6, .5, .7, 1), (-2.4, -1, .5, .5, .5, 0), (2.5, .1, .4, .4, .5, 0)], .18),
    stoneDrift0=lambda: drift(1), stoneDrift1=lambda: drift(3.3), stoneDrift2=lambda: drift(5.1))
# ---------- trees: origin on the ground, a foot 1.5 m deep; Far beyond 90 m, Afar on the horizon ----------
def faces(T): # triangles given by their points, welded
    bm = bmesh.new()
    for t in T: bm.faces.new([bm.verts.new(p) for p in t])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002); return obj(bm)
def skyward(T): return [t if (Vector(t[1]) - Vector(t[0])).cross(Vector(t[2]) - Vector(t[0])).z >= 0 else (t[0], t[2], t[1]) for t in T]
def bough(G, U, W, c, a, r, drop, w, rnd, snow, lod): # one bough: a ridge that droops to its tip between two ragged edges, closed below, a pad of snow on its back. c: where it leaves the trunk, r its reach, w its half width
    d = Vector((cos(a), sin(a), 0)); s = Vector((-d.y, d.x, 0)); P = lambda t, k, h: c + d * r * t + s * r * w * k + Vector((0, 0, h * r)); k = drop
    if lod: L, N, e, m = P(.42, -1, -.3 * k), P(.42, 1, -.3 * k), P(1, 0, -k), P(.5, 0, .1 - .2 * k); G += [(c, L, m), (c, m, N), (L, e, m), (m, e, N)] if lod == 1 else [(c, L, e), (c, e, N)]; U += [(L, N, e)] if lod == 1 else []
    else:
        L, N = P(.34, -.8, -.16 * k), P(.34, .8, -.16 * k); l, n = P(.74, -rnd.uniform(.72, 1), -.78 * k), P(.74, rnd.uniform(.72, 1), -.78 * k); i, j = P(.66, -.42, -.42 * k), P(.66, .42, -.42 * k); e, m = P(1, rnd.uniform(-.1, .1), -k), P(.52, 0, .1 - .22 * k)
        G += [(c, L, m), (c, m, N), (L, l, i), (L, i, m), (i, e, m), (m, e, j), (m, j, N), (j, n, N)]; U += [(c, N, L), (L, N, e)]
    if snow and lod < 2:
        h = Vector((0, 0, .07 + .035 * r)); q = .86 + .1 * snow; A, B, E, M = P(.24, 0, .2 - .05 * k) + h * .5, None, P(q, 0, -k * (q - .1)) + h, P(.55, 0, .13 - .25 * k) + h * 2.1; u, v = P(.54, -.4 * snow, -.26 * k) + h * .9, P(.54, .4 * snow, -.26 * k) + h * .9; W += [(A, u, M), (A, M, v), (u, E, M), (M, E, v)]
def cones(L, wood, zone='leaf'): # a tree on the horizon: pyramids [(height of the foot, of the top, radius, drift of the top), ...], the faces to windward under snow
    G, W = [], []
    for k, (z0, z1, r, l) in enumerate(L):
        for i in range(4): a = .5 + k * .8 + i * pi / 2; p, q = (Vector((cos(b) * r, sin(b) * r, z0)) for b in (a, a + pi / 2)); (W if zone == 'leaf' and cos(a + pi / 4) < -.6 else G).append((p, q, Vector((l, 0, z1))))
    return [(zone, faces(G))] + ([('snow', faces(W))] if W else []) + [(wood[0], obj(spike3((0, 0, -1.5), (0, 0, wood[1]), wood[2])))]
def spruce(seed, H, r0, tiers, z0, droop, arms=6, wide=.5, lean=0, gaps=0, load=.8, lod=0, curve=.9, two=0): # storeys of boughs round a straight trunk: H to the top, r0 the reach of the lowest ones, z0 their height; gaps: share of boughs the storms took; load: how much snow they carry
    rnd = random.Random(seed); G, U, W = [], [], []; n = [tiers, max(4, round(tiers * .6)), 3][lod]; arms = [arms, 5, 4][lod]; at = lambda z: Vector((lean * (z / H) ** 2, 0, z)); ph = 0
    for i in range(n):
        t = i / (n + .15); z = z0 + (H - z0) * (1 - (1 - t) ** 1.3) * .97; r = (r0 * (1 - t) ** curve + .28) * (rnd.uniform(.9, 1.1) if lod < 2 else 1.08); ph += pi / arms + rnd.uniform(-.2, .2)
        for j in range(arms):
            if rnd.random() < gaps and t < .8: continue
            a = ph + j / arms * TAU + rnd.uniform(-.14, .14); k = rnd.uniform(.8, 1.18) if lod < 2 else 1; lift = (H - z0) / n * (1 - t) ** .3 * (.9 if lod else .5); bough(G, U, W, at(z) + Vector((0, 0, lift + rnd.uniform(-.15, .15) * (not lod))), a, r * k, droop * rnd.uniform(.85, 1.2) * (1.15 if lod else 1), wide * (1.25 if lod else 1), rnd, (load + .35 * max(0, -cos(a))) * (rnd.random() < .8), lod)
    e = at(H); q = at(H - 1.5 - .03 * H); R = [q + Vector((cos(b) * .32, sin(b) * .32, 0)) for b in (0, 2.09, 4.19)]; G += [(R[b], R[(b + 1) % 3], e) for b in range(3)]
    if lod < 2: p = at(H - .5); W += [(p + Vector((cos(b) * .17, sin(b) * .17, 0)), p + Vector((cos(b + 2.09) * .17, sin(b + 2.09) * .17, 0)), e + Vector((0, 0, .18))) for b in (.5, 2.6, 4.7)]
    if lod == 2: # its snow: one white side to windward
        W += [(a + Vector((0, 0, .15)), b + Vector((0, 0, .15)), c2 + Vector((0, 0, .15))) for i, (a, b, c2) in enumerate(G) if i % 5 == 0]
    q = r0 * (.5 if lod else .36); U += [(at(z0 + .2) + Vector((cos(a + 1.26) * q, sin(a + 1.26) * q, 0)), at(z0 + .2) + Vector((cos(a) * q, sin(a) * q, 0)), at(H * .93)) for a in [k * 1.2566 for k in range(5)]] # the dark of the crown, behind the boughs
    b = .02 * H + .02; wood = [hose([at(-1.5), at(z0 * .6 + .2), at(H * .9)] if not lod else [at(-1.5), at(z0 + H * .2)], [b, b * .8, b * .2] if not lod else [b, b * .6], 6 if not lod else 3)]
    if not lod and z0 > 2: # dead stubs under the crown
        for i in range(6): a = i * 2.3; z = z0 * (.45 + .09 * i); wood.append(spike3(at(z), at(z) + Vector((cos(a), sin(a), -.25)) * rnd.uniform(.5, 1.3), .05))
    return [('bark', obj(join(wood))), ('leaf', faces(skyward(G)))] + ([('leafDark', faces([t[::-1] if (Vector(t[1]) - Vector(t[0])).cross(Vector(t[2]) - Vector(t[0])).z > 0 and Vector(t[2]).z < H * .9 else t for t in U]))] if U else []) + ([('snow', faces(skyward(W)))] if W else [])
def spike3(a, b, r): # a branch that ends in a point
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized() * r; w = d.cross(u); bm = bmesh.new(); e = bm.verts.new(b); q = [bm.verts.new(a + u * cos(k) + w * sin(k)) for k in (0, 2.09, 4.19)]; [bm.faces.new((q[k], q[(k + 1) % 3], e)) for k in range(3)]; return bm
def larch(seed, H, n, z0, L0, lean=0, lod=0): # bare in February: a straight mast, level boughs turning up at their end, russet twigs hanging like a fringe, a line of snow on the wood
    rnd = random.Random(seed); at = lambda z: Vector((lean * (z / H) ** 2, 0, z)); b = .021 * H; wood = [hose([at(-1.5), at(1), at(H * .5), at(H)] if not lod else [at(-1.5), at(H)], [b, b * .82, b * .5, .03] if not lod else [b, .05], 6 if not lod else 3)]; W, T = [], []; m = [n, round(n * .55), 7][lod]
    for i in range(m):
        t = i / (m - 1); z = z0 + (H - z0) * t * .97; r = (L0 * (1 - t) ** .75 + .4) * rnd.uniform(.72, 1.15); a = i * 2.4 + rnd.uniform(-.35, .35); u = Vector((cos(a), sin(a), 0)); s = Vector((-u.y, u.x, 0)); p = at(z); q = p + u * r * .6 - Vector((0, 0, r * .16)); e = p + u * r + Vector((0, 0, r * .02)); w = .03 + .016 * r
        if lod < 2: wood += [solid([[p + s * w - Vector((0, 0, w)), p - s * w - Vector((0, 0, w)), p + Vector((0, 0, w))], [q + s * w * .7 - Vector((0, 0, w * .7)), q - s * w * .7 - Vector((0, 0, w * .7)), q + Vector((0, 0, w * .7))]], 0), spike3(q, e, w * .7)] if not lod else [spike3(p, e, w * 1.5)]
        k = Vector((0, 0, w + .05)); W += [(p + k + s * w * 1.6, q + k + s * w * 1.5, p + k - s * w * 1.6), (q + k + s * w * 1.5, q + k - s * w * 1.5, p + k - s * w * 1.6)] if lod < 2 else []
        for f in ((.35, .62, .86, 1) if not lod else (.5, .95) if lod == 1 else (.8,)): # curtains of twigs to both sides of the bough
            c = p.lerp(q, f / .6) if f < .6 else q.lerp(e, (f - .6) / .4)
            for g in (-1, 1): v = c + s * g * r * rnd.uniform(.24, .46) + u * r * .14 - Vector((0, 0, r * rnd.uniform(.14, .3))); o = u * (.07 + .07 * r) * (2.4 if lod else 1); T.append((c - o, c + o, v))
    return [('bark2', obj(join(wood))), ('twig', faces(T))] + ([('snow', faces(skyward(W)))] if W else [])
def arolla(seed, H, L, lean=0, lod=0): # stone pine: a heavy trunk that forks, tight brushes of needles in rounded masses, each with its cushion of snow. L = [(x, y, z, r), ...]
    rnd = random.Random(seed); f = Vector((lean, 0, H * .36)); wood = [hose([(0, 0, -1.5), (lean * .2, 0, H * .15), tuple(f)], [.034 * H, .03 * H, .024 * H], 6 if not lod else 3)]; out = []; G, S = [], []
    for i, (x, y, z, r) in enumerate(L if lod < 2 else L[::2]):
        c = Vector((x, y, z)); m = f.lerp(c, .5) + Vector((rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), -.1 * r)); wood.append(hose([tuple(f - Vector((0, 0, .2))), tuple(m), tuple(c)], [.02 * H, .014 * H, .008 * H], 5) if not lod else spike3(f, c, .02 * H)) if lod < 2 else None
        bm = ball(r * (1 if lod < 2 else 1.35), (1, .95, .8), tuple(c), .7, 1.5 / max(.6, r), seed + i * 7, 2); o = bake(obj(bm), ('DECIMATE', dict(ratio=[.26, .1, .07][lod]))); q = bmesh.new(); q.from_mesh(o.data); bpy.data.objects.remove(o); P = dict(snowed(q, ('leaf',), .5, .12 + .05 * r, .02, .02)) if lod < 2 else dict(snowed(q, ('leaf',), .75, .1, 0, 0)); G.append(P['leaf']); 'snow' in P and S.append(P['snow'])
    return [('bark', obj(join(wood))), ('leaf', merged(G)), ('snow', merged(S))]
def snag(lod=0): # a dead larch, silver grey, its top broken by lightning
    rnd = random.Random(6); wood = [hose([(0, 0, -1.5), (.05, 0, 2), (.25, .1, 6), (.2, .1, 9.6)], [.36, .27, .2, .15], 6 if not lod else 3), spike3((.3, .12, 9.4), (.5, .2, 11.6), .13), spike3((.1, .05, 9.4), (-.05, 0, 10.5), .1)]; W = []
    for i in range(9 if not lod else 5): a = i * 2.2; z = 2.6 + i * (.78 if not lod else 1.5); r = rnd.uniform(.8, 2.4); u = Vector((cos(a), sin(a), 0)); s = Vector((-u.y, u.x, 0)) * .06; p = Vector((.03 * z, 0, z)); e = p + u * r + Vector((0, 0, r * rnd.uniform(-.3, .25))); wood.append(spike3(p, e, .085)); k = Vector((0, 0, .1)); W.append((p + k + s, p + k - s, p.lerp(e, .8) + k * .8))
    return [('silver', obj(join(wood))), ('snow', faces(skyward(W)))]
def young(seed, H, r, lod=0): return spruce(seed, H, r, 5, .3, .62, 5, .6, load=1.25, lod=lod, curve=.8) # waist high to twice a man, bowed under its snow
def shrub(seed): # bare rowan under a cushion of snow, its berries left for the birds
    rnd = random.Random(seed); T = []; B = []
    for i in range(13): a = i * .5 + rnd.uniform(-.2, .2); u = Vector((cos(a), sin(a), 0)); s = Vector((-u.y, u.x, 0)) * .035; e = u * rnd.uniform(.7, 1.25) + Vector((0, 0, rnd.uniform(.7, 1.5))); T.append((u * .2 - s, u * .2 + s, e)); i % 3 == 0 and B.append(ball(.09, (1, 1, .9), tuple(e * .92), sub=1))
    return [('twig', faces(T)), ('berry', obj(join(B))), ('snow', bake(obj(ball(.7, (1.1, 1, .6), (0, 0, .25), .5, 1.9, seed)), ('DECIMATE', dict(ratio=.07))))]
def stump(): # sawn by the foresters
    bm = lathe([(0, -.8), (.62, -.8), (.5, .1), (.42, .6), (0, .6)], 8); r = [('bark', obj(bm)), ('snow', bake(obj(ball(.5, (1, 1, .55), (.03, 0, .66), .25, 2, 3, 2)), ('DECIMATE', dict(ratio=.2))))]; return r
SPRUCES = dict(spruce0=dict(seed=3, H=27, r0=4.3, tiers=10, z0=5.2, droop=.52, arms=6, gaps=.07, wide=.46), spruce1=dict(seed=8, H=22.5, r0=4.4, tiers=9, z0=2.4, droop=.48, arms=6), spruce2=dict(seed=21, H=19, r0=3.1, tiers=9, z0=1.8, droop=.62, arms=6, lean=.7, wide=.52), spruce3=dict(seed=14, H=15, r0=3.5, tiers=7, z0=1.2, droop=.5, arms=6, load=1), spruce4=dict(seed=33, H=12, r0=2.5, tiers=7, z0=.9, droop=.6, arms=5, wide=.58, lean=-.3), spruce5=dict(seed=40, H=9, r0=2.6, tiers=6, z0=.5, droop=.5, arms=6, load=1.15))
BIG = dict(seed=77, H=20, r0=5.4, tiers=10, z0=1.6, droop=.4, arms=8, wide=.44, load=.7)
crown = lambda H, n, w, r: [(cos(i * 2.4) * w * (1 - i / n) ** .6, sin(i * 2.4) * w * (1 - i / n) ** .6, H * (.3 + .6 * i / (n - 1)), r * (1 - .38 * i / n)) for i in range(n)]
AROLLA = dict(arolla0=(5, 12, crown(12, 11, 1.7, 1.75)), arolla1=(9, 8.5, crown(8.5, 9, 1.45, 1.5), .5))
LARCH = dict(larch0=(5, 20, 38, 3.6, 3.5), larch1=(12, 15, 32, 2, 3.1, .6))
TREE = {}; cone = lambda H, z0, r0, lean=0, **o: cones([(z0 - .6, z0 + (H - z0) * .6, r0, lean * .4), (z0 + (H - z0) * .3, z0 + (H - z0) * .85, r0 * .74, lean * .7), (z0 + (H - z0) * .58, H, r0 * .46, lean)], ('bark', z0 + 3, .02 * H))
for s, k in (('', 0), ('Far', 1), ('Afar', 2)):
    TREE.update({n + s: (lambda o=o, k=k: spruce(**o, lod=k)) for n, o in SPRUCES.items()}); TREE.update({n + s: (lambda o=o, k=k: arolla(*o, lod=k)) for n, o in AROLLA.items()}); TREE.update({n + s: (lambda o=o, k=k: larch(*o, lod=k)) for n, o in LARCH.items()})
    TREE['bigfir' + s] = lambda k=k: spruce(**BIG, lod=k)
TREE.update({n + 'Afar': (lambda o=o: cone(**o)) for n, o in [*SPRUCES.items(), ('bigfir', BIG)]}, larch0Afar=lambda: cones([(3, 17, 1.5, 0)], ('bark2', 20, .3), 'twig'), larch1Afar=lambda: cones([(2, 13, 1.4, .5)], ('bark2', 15, .24), 'twig'), arolla0Afar=lambda: cones([(2.2, 9.5, 2.9, 0), (5.5, 12.4, 2.1, 0)], ('bark', 5, .4)), arolla1Afar=lambda: cones([(1.6, 6.4, 2.6, .2), (4, 8.9, 1.9, .5)], ('bark', 4, .3)))
TREE.update(snag=snag, snagFar=lambda: snag(1), young0=lambda: young(51, 3.4, 1.25), young1=lambda: young(58, 2.1, .95), young0Far=lambda: young(51, 3.4, 1.25, 1), young1Far=lambda: young(58, 2.1, .95, 1), shrub0=lambda: shrub(2), shrub1=lambda: shrub(7), stump=stump)
def fairy(i): # the lamps of storey i of the big fir, at the tips of its boughs: the same draw as spruce()
    rnd = random.Random(BIG['seed']); n = BIG['tiers']; t = (i + .2) / (n + .15); z = BIG['z0'] + (BIG['H'] - BIG['z0']) * (1 - (1 - t) ** 1.3) * .97 + .45; r = (BIG['r0'] * (1 - t) ** .9 + .28) * 1.02; m = max(5, round(r * 4.2)); return [('lamp%d' % (i % 3), obj(join([lathe([(0, -.16), (.14, 0), (0, .16)], 4, (cos(a) * r, sin(a) * r, z - r * .22 + .12 * sin(a * 8))) for a in [(j + i * .5) / m * TAU for j in range(m)]])))]
def star(K): K('lamp0', [extrude('z', [(cos(a) * (.75 if j % 2 == 0 else .3), 20.9 + sin(a) * (.75 if j % 2 == 0 else .3)) for j, a in enumerate([pi / 2 + j * pi / 5 for j in range(10)])], -.1, .1)])
TREE.update({'fairy%d' % i: (lambda i=i: fairy(i)) for i in range(9)}, star=lambda: model(star))
# ---------- people in winter clothes: front towards +x, neck at 1.47 m, heads apart (origin at the neck); seated on a bench of 0.46 m ----------
ARM = dict( # (right shoulder, elbow, hand), (left ...): x, y, z
    rest=(((0, 1.36, .185), (-.04, 1.13, .31), (.1, .92, .27)), ((0, 1.36, -.185), (-.06, 1.13, -.33), (.06, .9, -.28))), pocket=(((0, 1.36, .185), (-.14, 1.14, .36), (.08, 1.0, .22)), ((0, 1.36, -.185), (-.14, 1.14, -.36), (.08, 1.0, -.22))),
    cheer=(((0, 1.38, .185), (.08, 1.66, .38), (.12, 1.97, .34)), ((0, 1.38, -.185), (.04, 1.64, -.4), (.1, 1.93, -.44))), wave=(((0, 1.38, .185), (.06, 1.6, .42), (.1, 1.9, .46)), ((0, 1.36, -.185), (-.06, 1.13, -.33), (.06, .9, -.28))), clap=(((0, 1.36, .185), (.16, 1.2, .32), (.4, 1.38, .05)), ((0, 1.36, -.185), (.16, 1.2, -.32), (.4, 1.38, -.05))),
    mug=(((0, 1.36, .185), (.06, 1.14, .32), (.3, 1.3, .14)), ((0, 1.36, -.185), (-.14, 1.14, -.36), (.08, 1.0, -.22))), phone=(((0, 1.36, .185), (.14, 1.26, .34), (.36, 1.56, .06)), ((0, 1.36, -.185), (.14, 1.26, -.34), (.36, 1.56, -.06))), poles=(((0, 1.36, .185), (.06, 1.13, .36), (.32, 1.1, .3)), ((0, 1.36, -.185), (.06, 1.13, -.36), (.32, 1.1, -.3))),
    sit=(((0, 1.36, .185), (.08, 1.13, .31), (.34, 1.1, .17)), ((0, 1.36, -.185), (.1, 1.13, -.31), (.36, 1.1, -.15))), shovel=(((.04, 1.35, .185), (.2, 1.1, .3), (.42, .98, .1)), ((.04, 1.35, -.185), (.26, 1.16, -.3), (.62, .8, -.12))), camera=(((.06, 1.36, .185), (.12, 1.18, .34), (.34, 1.5, .1)), ((.06, 1.36, -.185), (.24, 1.2, -.3), (.52, 1.46, -.05))),
    pull=(((0, 1.36, .185), (-.18, 1.16, .3), (-.34, .9, .2)), ((0, 1.36, -.185), (.1, 1.14, -.33), (.28, .98, -.26))), horn=(((0, 1.36, .185), (.2, 1.18, .3), (.38, 1.3, .05)), ((0, 1.36, -.185), (.22, 1.16, -.3), (.52, 1.16, -.04))), squeeze=(((0, 1.36, .185), (.04, 1.13, .38), (.3, 1.12, .37)), ((0, 1.36, -.185), (.04, 1.13, -.38), (.3, 1.12, -.37))), bow=(((0, 1.36, .185), (.16, 1.16, .34), (.42, 1.02, .16)), ((0, 1.36, -.185), (.16, 1.4, -.34), (.3, 1.6, -.08))),
    glide=(((.05, 1.36, .185), (-.1, 1.2, .46), (-.26, 1.06, .62)), ((.05, 1.36, -.185), (.2, 1.24, -.42), (.42, 1.2, -.58))), flag=(((0, 1.38, .185), (.16, 1.34, .34), (.4, 1.5, .28)), ((0, 1.36, -.185), (.2, 1.18, -.26), (.42, 1.24, .12))))
def arms(K, pose, r=1): # a figure is laid together from arms (by pose), legs (by seat) and body (by garment): see bodyOf in shapes-whiteout-living.js
    for P in ARM[pose]: K('coat', hose(P, [.082 * r, .08 * r, .066 * r], 7, 3)); d = (Vector(P[2]) - Vector(P[1])).normalized(); K('glove', blob(.066, (1.15, 1, .95), tuple(Vector(P[2]) + d * .03), sub=1)); K('trim', rod(tuple(Vector(P[2]) - d * .05), tuple(Vector(P[2]) - d * .01), .07, .072, 7))
def legs(K, seat, r=1): # seat: 0 standing, 1 on a bench, 2 on a sledge, legs forward, 3 one knee down, 4 on skates, one leg behind
    for s in PM:
        L = {0: [(0, .83, s * .1), (.03 + s * .02, .48, s * .125), (-.01 + s * .02, .1, s * .135)], 1: [(-.02, .48, s * .11), (.42, .5, s * .13), (.44, .1, s * .14)], 2: [(-.02, .22, s * .11), (.44, .36, s * .14), (.84, .12, s * .15)], 3: [(0, .5, s * .11), (.42, .5, .15), (.42, .1, .15)] if s > 0 else [(0, .5, s * .11), (.06, .1, s * .13), (-.38, .1, s * .13)], 4: [(0, .85, s * .1), (.1, .48, s * .13), (.04, .14, s * .12)] if s > 0 else [(0, .85, s * .1), (-.16, .55, s * .2), (-.5, .34, s * .3)]}[seat]
        K('legs', hose(L, [.088 * r, .096 * r, .088 * r], 7, 3)); x, y, z = L[2]
        K('boot', cube(x - .09, x + .2, y - .1, y + .06, z - .06, z + .06, drop='' if seat > 1 else 'b', bev=.025)); K('boot', rod((x - .01, y - .02, z), (x - .01, y + .13, z), .08, .084, 7))
        if seat == 4: K('steel', cube(x - .12, x + .22, y - .14, y - .1, z - .012, z + .012))
def body(K, cut, sit=0): # cut: 0 puffed jacket, 1 long coat with its belt (sit: its lap), 2 fitted jacket with a fur collar, 3 parka with its hood down
    T = lambda z, P: K(z, turned(P, 9, sx=.76, sz=1.03, ph=pi / 9))
    if cut == 0: T('coat', [(.19, .8), (.225, .84), (.2, .95), (.226, 1.02), (.206, 1.11), (.23, 1.19), (.22, 1.27)]); T('coat2', [(.22, 1.27), (.235, 1.34), (.19, 1.42), (.1, 1.48)]); T('trim', [(.192, .78), (.205, .8), (.19, .82)]); K('scarf', turned([(.1, 1.44), (.098, 1.53)], 8, sx=.95))
    if cut == 1:
        if sit: T('coat', [(.2, .84), (.2, 1.0), (.195, 1.06)]); K('coat', hose([(-.06, .92, 0), (.36, .96, 0), (.46, .78, 0)], [.19, .17, .16], 7, 3))
        else: T('coat', [(.255, .46), (.235, .7), (.19, 1.0), (.195, 1.06)])
        T('trim', [(.2, 1.0), (.205, 1.05), (.196, 1.07)]); T('coat', [(.195, 1.06), (.225, 1.28), (.19, 1.41), (.1, 1.48)]); K('scarf', turned([(.115, 1.42), (.13, 1.47), (.1, 1.53)], 8, sx=.95), hose([(.11, 1.46, .07), (.17, 1.3, .09), (.17, 1.06, .07)], [.045, .05, .05], 4, 3))
    if cut == 2: T('coat', [(.19, .8), (.2, .86), (.165, 1.0), (.185, 1.14), (.195, 1.27), (.165, 1.39), (.09, 1.46)]); T('trim', [(.194, .78), (.212, .82), (.19, .87)]); K('fur', turned([(.1, 1.4), (.15, 1.45), (.12, 1.52)], 8, sx=.95))
    if cut == 3: T('coat', [(.23, .68), (.215, .9), (.215, 1.1), (.235, 1.3), (.19, 1.42), (.1, 1.48)]); T('trim', [(.222, .96), (.226, 1.0), (.218, 1.02)]); K('coat2', blob(.15, (.7, 1.15, .8), (-.11, 1.45, 0), sub=1)); K('fur', turned([(.12, 1.43), (.145, 1.48), (.11, 1.54)], 8, sx=.95)); K('trim', [cube(.13, .19, .84, .98, s * .11 - .05, s * .11 + .05, drop='l') for s in PM])
def badge(K): K('white', cube(-.19, -.12, 1.05, 1.37, -.05, .05, drop='r'), cube(-.19, -.12, 1.16, 1.26, -.16, .16, drop='r')) # the cross on the back of the patrol
def headOf(K, k): # 0 knitted hat and its bobble, 1 helmet and goggles, 2 fur hood, 3 headband, pony tail, 4 felt hat and feather, 5 cap with ear flaps, 6 knitted hat over long hair, 7 patroller's cap and sun glasses, 8 beard and knitted hat, 9 goggles on the brow
    K('skin', turned([(.055, -.05), (.056, .05), (.094, .085), (.11, .17), (.102, .26), (.05, .315), (0, .32)], 8, sx=1.08, ph=pi / 8)); K('skin', solid([[(.1, .2, 0), (.105, .15, -.02), (.105, .15, .02)], [(.135, .155, 0), (.135, .15, -.005), (.135, .15, .005)]], 2)); H = lambda z, P, n=9, x=-.01: K(z, turned(P, n, x, sx=1.08, ph=pi / n))
    if k not in (1, 7, 2): K('dark', [cube(.1, .121, .185, .205, z - .014, z + .014, drop='l') for z in (-.042, .042)])
    knit = lambda: (H('hat', [(.118, .2), (.13, .225), (.128, .275), (.118, .28), (.1, .35), (.045, .395), (0, .4)]), H('band', [(.128, .2), (.134, .215), (.134, .262), (.126, .272)]))
    hair = lambda long: K('hair', hose([(-.06, .22, 0), (-.1, .1, 0), (-.11, -.1, 0)], [.1, .11, .08], 6, 3) if long else turned([(.1, .1), (.116, .15), (.114, .24)], 8, -.028, sx=1.02))
    if k in (0, 8): knit(); hair(0); K('fur' if k == 0 else 'band', blob(.055, (1, 1, 1), (-.01, .43, 0), .3, 8, 1, sub=1))
    if k == 6: knit(); hair(1)
    if k == 8: K('hair', turned([(.05, .02), (.1, .06), (.112, .13), (.1, .15)], 8, .012, sx=1.05))
    if k in (1, 9): H('hat', [(.108, .1), (.14, .16), (.142, .25), (.12, .34), (.06, .385), (0, .395)]); y = .155 if k == 1 else .255; K('band', [turned([(.146, y + .025), (.147, y + .065)], 9, -.008, sx=1.06, ph=pi / 9)]); K('dark', solid([[(.07, y, -.105), (.07, y, .105), (.07, y + .1, .105), (.07, y + .1, -.105)], [(.135, y + .01, -.09), (.135, y + .01, .09), (.13, y + .09, .09), (.13, y + .09, -.09)]], 2)); K('lens', solid([[(.13, y + .018, -.08), (.13, y + .018, .08), (.128, y + .082, .08), (.128, y + .082, -.08)], [(.152, y + .024, -.066), (.152, y + .024, .066), (.147, y + .076, .066), (.147, y + .076, -.066)]], 2)); K('hair', turned([(.09, .03), (.11, .1)], 7, -.03)) if k == 9 else 0
    if k == 2: H('hat', [(.13, .02), (.15, .1), (.155, .22), (.13, .34), (.07, .39), (0, .4)], 9, -.075); K('fur', [moved(ring(.172, .05, .07, 11), .075, .2, 0, pi / 2)]); K('dark', [cube(.1, .121, .185, .205, z - .014, z + .014, drop='l') for z in (-.042, .042)])
    if k == 3: H('hair', [(.1, .1), (.118, .16), (.118, .26), (.07, .335), (0, .345)], 9, -.022); H('band', [(.122, .205), (.126, .22), (.124, .262)], 9, -.004); K('hair', hose([(-.12, .27, 0), (-.2, .24, 0), (-.2, .06, .02)], [.04, .055, .02], 5, 3))
    if k == 4: hair(0); H('hat', [(.1, .215), (.19, .235), (.192, .25), (.124, .255), (.11, .36), (.07, .35), (0, .355)]); H('band', [(.128, .255), (.123, .285)]); K('fur', solid([[(-.02, .26, .125), (.02, .26, .125), (0, .26, .135)], [(-.07, .42, .14), (.0, .42, .14), (-.04, .42, .155)], [(-.13, .5, .12), (-.1, .51, .12), (-.11, .5, .13)]]))
    if k == 5: H('hat', [(.12, .2), (.135, .24), (.125, .33), (.07, .37), (0, .375)]); K('hat', [cube(-.06, .05, .06, .24, s * .118 - .018, s * .118 + .018, bev=.012) for s in PM]); K('fur', cube(.085, .15, .235, .32, -.09, .09, bev=.02)); hair(0)
    if k == 7: hair(0); H('hat', [(.118, .2), (.124, .25), (.11, .33), (0, .35)]); K('hat', extrude('y', [(.07, -.095), (.07, .095), (.2, .055), (.2, -.055)], .222, .24)); K('dark', cube(.095, .132, .165, .21, -.09, .09)); K('band', cube(.11, .135, .255, .3, -.03, .03))
def moved(bm, x=0, y=0, z=0, ry=0):
    for v in bm.verts: a, b, c = v.co; v.co = Vector((a * cos(ry) + c * sin(ry) + x, b + y, -a * sin(ry) + c * cos(ry) + z))
    return bm
def skier(K): # skis under the boots of someone who waits, his poles in his hands (pose poles)
    for s in PM: K('ski', solid([[(x, y, s * .135 - w), (x, y, s * .135 + w), (x, y + .025, s * .135 + w), (x, y + .025, s * .135 - w)] for x, y, w in ((-.86, .05, .03), (-.76, 0, .052), (0, 0, .045), (.7, 0, .054), (.86, .07, .045), (.95, .16, .02))])); K('skiTip', cube(.45, .6, .025, .03, s * .135 - .05, s * .135 + .05, drop='b')); K('dark', cube(-.2, .2, .022, .05, s * .135 - .04, s * .135 + .04, drop='b')); K('dark', rod((.34, 1.16, s * .31), (.44, 0, s * .36), .016, .012, 5)); K('skiTip', turned([(.05, .0), (.05, .02)], 7, .43, .1, s * .355), rod((.335, 1.2, s * .308), (.345, 1.06, s * .315), .024, n=5))
def shovel(K): K('woodm', bar((.28, 1.1, .18), (.86, .55, -.28), .035)); K('steel', solid([[(.82, .6, -.36), (.96, .6, -.2), (.95, .57, -.18), (.8, .57, -.35)], [(1.0, .3, -.5), (1.2, .32, -.27), (1.2, .29, -.26), (1.0, .27, -.49)]]))
def camera(K): K('dark', cube(.34, .46, 1.42, 1.58, -.09, .1, bev=.02), rod((.46, 1.5, 0), (.78, 1.5, 0), .05, .07, 8, 3), cube(.36, .44, 1.58, 1.62, -.04, .04)); K('steel', rod((.56, 1.5, 0), (.7, 1.5, 0), .062, .068, 8)); K('woodm', rod((.6, 1.44, 0), (.6, .4, 0), .018, n=5))
def phone(K): K('dark', cube(.37, .39, 1.53, 1.69, -.05, .05))
def mug(K): K('white', turned([(.04, 0), (.045, .1), (0, .09)], 7, .33, 1.3, .13))
def cowbell(K): K('brass', turned([(.085, 0), (.07, .1), (.045, .17), (0, .18)], 7, .14, 2.0, .34)); K('band', rod((.14, 2.18, .34), (.14, 2.24, .34), .03, n=5))
def handflag(K): K('woodm', rod((.38, 1.36, .28), (.5, 2.5, .3), .016, n=4)); K('red', solid([[(.47, 2.44, .3), (.44, 2.02, .29)] + [(.43, 2.02, .29), (.46, 2.44, .3)], [(.2, 2.5, .36), (.16, 2.1, .35)] + [(.15, 2.1, .35), (.19, 2.5, .36)], [(-.1, 2.42, .28), (-.14, 2.04, .28)] + [(-.15, 2.04, .28), (-.11, 2.42, .28)]])); K('white', [cube(.1, .28, 2.27, 2.33, .37, .385), cube(.16, .22, 2.2, 2.4, .37, .385)])
def alphorn(K): # 3.4 m of spruce, its bell resting on the snow
    P = [(.2, 1.44, 0), (.6, 1.28, 0), (1.6, .82, 0), (2.6, .34, 0), (3.1, .14, 0), (3.36, .2, 0), (3.5, .44, 0)]; K('woodm', hose(P, [.022, .028, .042, .062, .09, .125, .17], 8, 1)); K('dark', hose([(3.49, .42, 0), (3.5, .445, 0)], [.15, .15], 8, 3)); K('brass', hose([(1.55, .84, 0), (1.66, .79, 0)], .05, 8), hose([(2.5, .39, 0), (2.62, .33, 0)], .068, 8))
def accordion(K): K('red', [cube(.18, .4, .98, 1.3, s * .24 - .05, s * .24 + .05, bev=.015) for s in PM]); K('dark', [cube(.2 + .012 * (i % 2), .38 - .012 * (i % 2), 1.0, 1.28, -.19 + i * .054, -.145 + i * .054) for i in range(7)]); K('white', [cube(.38, .415, 1.0 + i * .05, 1.035 + i * .05, .27, .3) for i in range(6)])
def doubleBass(K): # its player stands behind it
    P = [(0, .2), (.26, .24), (.33, .42), (.25, .64), (.2, .74), (.26, .88), (.24, 1.04), (.07, 1.16), (0, 1.16)]; K('woodm', extrude('x', [(z, y) for z, y in P] + [(-z, y) for z, y in P[-2:0:-1]], .46, .68, bev=.03)); K('dark', cube(.68, .72, .52, 1.16, -.035, .035), bar((.62, 1.14, 0), (.56, 1.78, 0), .06), rod((.57, .2, 0), (.57, 0, 0), .015, n=4), cube(.68, .74, .5, .54, -.09, .09)); K('woodm', hose([(.56, 1.78, 0), (.6, 1.88, 0), (.54, 1.9, 0)], .045, 5, 3))
def clarinet(K): K('dark', hose([(.13, 1.52, 0), (.5, 1.14, 0), (.58, 1.06, 0)], [.014, .02, .045], 6, 3)); K('steel', [blob(.02, (1, 1, 1), (.2 + i * .06, 1.47 - i * .062, 0), sub=1) for i in range(4)])
def sledge(K): # 1.3 m, two children on it or a log
    for s in PM: K('steel', hose([(-.62, .03, s * .2), (.45, .03, s * .2), (.66, .12, s * .2), (.72, .28, s * .2)], .018, 4)); K('woodm', hose([(-.62, .07, s * .2), (.44, .07, s * .2), (.68, .2, s * .2), (.66, .32, s * .2), (.5, .33, s * .2)], .026, 5, 3), [bar((x, .07, s * .2), (x, .3, s * .18), .04) for x in (-.42, .32)])
    K('woodm', [cube(-.58, .5, .3, .325, z - .035, z + .035) for z in (-.16, -.055, .05, .155)], [cube(x - .025, x + .025, .27, .3, -.21, .21) for x in (-.42, .32)])
def rope(K): K('dark', hose([(.68, .2, -.2), (1.3, .34, -.06), (1.86, .88, .12)], .012, 3), hose([(.68, .2, .2), (1.3, .34, .06), (1.86, .88, .12)], .012, 3)) # from the sledge to the hand of who pulls it (pose pull, 2.2 m ahead)
def akja(K): # the rescue sledge of the patrol, 2.4 m, a red shell, its shafts, a blanket
    K('red', solid([[(x, .06, -w * .6), (x, .06, w * .6), (x, h, w), (x, h, -w)] for x, w, h in ((-1.1, .24, .34), (-.9, .3, .26), (.7, .3, .26), (1.05, .2, .42))])); K('scarf', blob(.3, (2.6, .8, .5), (-.1, .32, 0), .1, 2, 3, sub=1)); K('white', cube(-.3, .1, .44, .47, -.2, .2, bev=.01), cube(-.2, 0, .47, .475, -.05, .05)); K('steel', [hose([(s * 1.0, .3, k * .22), (s * 1.5, .78, k * .24), (s * 1.95, .9, k * .24)], .02, 5, 3) for s in PM for k in PM])
def fan(K, k): # one of the crowd in the stands, seen from the piste only: 0, 1 seated, 2, 3 on their feet, arms in the air, 4 scarf held out
    up = k > 1; y = 0 if up else -.4; B = lambda z, P, n=5, x=0: K(z, turned(P, n, x, ph=.3)); B('legs', [(.15, .0), (.17, .84)] if up else [(.2, .1), (.24, .5), (.2, .56)], 4, 0 if up else .2); B('coat', [(.2, .8 + y), (.25, 1.15 + y), (.22, 1.38 + y), (.07, 1.48 + y)]); B('skin', [(.06, 1.46 + y), (.115, 1.58 + y), (.1, 1.7 + y)]); B('hat', [(.125, 1.66 + y), (.11, 1.78 + y), (0, 1.86 + y)])
    for s in PM: K('coat', bar((0, 1.38 + y, s * .2), *((((.12, 1.9, s * (.34 if k == 2 else .5)) if k < 4 else (.24, 1.62, s * .56)) if up else (.3, 1.0 + y, s * .14),)), .12, .12, 2, .08))
    if k == 4: K('scarf', cube(.22, .26, 1.5, 1.72, -.6, .6))
def fanFar(K, k): # the same from 90 m: a trunk, a head, a hat, the arms one sheet each
    up = k > 1; y = 0 if up else -.4; T = lambda z, P, n=3, x=0: K(z, turned(P, n, x, ph=.3)); T('legs', [(.19, 0), (.19, .84)] if up else [(.24, .1), (.24, .56)], 3, 0 if up else .2); T('coat', [(.24, .8 + y), (.27, 1.3 + y), (.08, 1.48 + y)], 4); T('skin', [(.13, 1.46 + y), (.13, 1.7 + y)]); T('hat', [(.15, 1.68 + y), (0, 1.9 + y)])
    if up: [K('coat', ngon([(.02, 1.3, s * .14), (.02, 1.42, s * .22), (.12, 1.95, s * .5), (.14, 1.85, s * .34)][::t])) for s in PM for t in PM]
FIG = {**{f'arms_{p}': (lambda K, p=p: arms(K, p)) for p in ARM}, **{f'legs{k}': (lambda K, k=k: legs(K, k)) for k in range(5)}, **{f'body{k}': (lambda K, k=k: body(K, k)) for k in range(4)}, 'body1sit': lambda K: body(K, 1, 1), 'badge': badge, **{f'head{k}': (lambda K, k=k: headOf(K, k)) for k in range(10)}, **{f'fan{k}': (lambda K, k=k: fan(K, k)) for k in range(5)}, **{f'fan{k}Far': (lambda K, k=k: fanFar(K, k)) for k in range(5)}}
FIG.update(skier=skier, shovel=shovel, camera=camera, phone=phone, mug=mug, cowbell=cowbell, handflag=handflag, alphorn=alphorn, accordion=accordion, doubleBass=doubleBass, clarinet=clarinet, sledge=sledge, rope=rope, akja=akja)

# ---------- deer: red deer, 1.2 m at the withers, head towards +x ----------
def deer(K, pose, stag=0): # pose: 0 head up, 1 muzzle in the hay of the rack, 2 grazing through the snow
    k = 1.08 if stag else 1; N, H, M = [((.66, 1.36), (.8, 1.7), (1.06, 1.62)), ((.76, 1.24), (1.0, 1.42), (1.25, 1.34)), ((.78, .98), (1.02, .62), (1.16, .36))][pose]; L = [hose([(-.72, 1.1, 0), (-.5, 1.06, 0), (-.1, 1.0, 0), (.3, 1.0, 0), (.52, 1.08, 0)], [.1, .215, .22, .25, .17], 8, 3), hose([(.36, 1.06, 0), (N[0], N[1], 0), (H[0], H[1], 0)], [.21, .135 + .04 * stag, .1], 7, 3), hose([(H[0] - .05, H[1] + .02, 0), (H[0] + .08, H[1], 0), (M[0], M[1], 0)], [.085, .1, .05], 7, 3)]
    for s in PM: L += [hose([(.4, 1.0, s * .12), (.42, .62, s * .12), (.43, .56, s * .12), (.42, 0, s * .12)], [.11, .05, .045, .036], 6, 3), hose([(-.48, 1.08, s * .13), (-.42, .72, s * .14), (-.6, .52, s * .13), (-.52, 0, s * .13)], [.16, .1, .05, .036], 6, 3)]
    K.skin('fur', [moved(b) for b in L], .04, 420); K('rump', blob(.13, (.6, 1.1, 1.2), (-.66, 1.12, 0), sub=1), hose([(-.72, 1.2, 0), (-.82, 1.08, 0)], [.05, .025], 5, 3)); K('dark', blob(.045, (1, 1.1, .9), (M[0] + .02, M[1] - .01, 0), sub=1), [cube(x - .05, x + .06, -.02, .08, s * z - .045, s * z + .045, bev=.01) for x, z in ((.43, .12), (-.5, .13)) for s in PM], [blob(.018, (1, 1, 1), (H[0] + .08, H[1] + .035, s * .085), sub=1) for s in PM])
    for s in PM:
        K('fur', solid([[(H[0] - .06, H[1] + .05, s * .07), (H[0], H[1] + .08, s * .07), (H[0] - .03, H[1] + .04, s * .1)], [(H[0] - .14, H[1] + .14, s * .2), (H[0] - .06, H[1] + .17, s * .2), (H[0] - .1, H[1] + .1, s * .22)], [(H[0] - .15, H[1] + .22, s * .28), (H[0] - .14, H[1] + .225, s * .28), (H[0] - .145, H[1] + .21, s * .285)]]))
        if stag:
            at = lambda x, y, z: (H[0] - .02 + x, H[1] + .08 + y, s * (.06 + z)); beam = [at(0, 0, 0), at(-.14, .22, .16), at(-.2, .5, .3), at(-.06, .78, .34)]; K('horn', hose(beam, [.032, .03, .026, .008], 5, 1))
            for p, q in ((at(-.05, .08, .06), at(.2, .18, .12)), (at(-.14, .24, .17), at(.1, .4, .24)), (at(-.2, .5, .3), at(.0, .62, .44)), (at(-.18, .56, .31), at(-.3, .84, .3))): K('horn', rod(p, q, .022, .005, 4))
    if stag: K('mane', blob(.2, (.9, .9, 1.2), (N[0] - .1, N[1] - .18, 0), .35, 4, 2))
def rack(K): # feeding rack of the foresters, 3.2 x 1.7 m, 2.6 m: a roof on four posts over a trough of hay
    for x in (-1.4, 1.4):
        for s in PM: K('woodm', bar((x, -.8, s * .6), (x, 1.95, s * .6), .12))
        K('woodm', bar((x, 1.9, -.85), (x, 2.45, 0), .09), bar((x, 1.9, .85), (x, 2.45, 0), .09), bar((x, .55, -.6), (x, .55, .6), .1))
    for s in PM: K('woodm', [bar((x, .6, s * .12), (x, 1.35, s * .5), .04) for x in [-1.3 + i * .29 for i in range(10)]], bar((-1.45, 1.35, s * .5), (1.45, 1.35, s * .5), .07), bar((-1.45, .58, s * .12), (1.45, .58, s * .12), .07)); K('dark', solid([[(-1.7, 1.84, s * .94), (-1.7, 1.9, s * .94), (-1.7, 2.53, 0), (-1.7, 2.46, 0)], [(1.7, 1.84, s * .94), (1.7, 1.9, s * .94), (1.7, 2.53, 0), (1.7, 2.46, 0)]])); K('snowm', solid([[(-1.76, 1.9, s * 1.0), (-1.76, 2.08, s * .96), (-1.76, 2.72, 0), (-1.76, 2.5, 0)], [(1.76, 1.9, s * 1.0), (1.76, 2.06, s * .94), (1.76, 2.76, 0), (1.76, 2.5, 0)]]))
    K('hay', [blob(.42, (1.1, .9, .75), (x, 1.12 + .05 * hsh(x), 0), .4, 3, i, sub=2) for i, x in enumerate((-.95, -.3, .35, .95))]); K('hay', [blob(.3, (1.3, 1, .25), (x, .03, z), .5, 3, i, sub=1) for i, (x, z) in enumerate(((-.7, .8), (.5, -.85), (.9, .7)))])

# ---------- small things of the resort ----------
def capped(K, x0, x1, z0, z1, y, h=.12): K('snowm', solid([[(x0 - .04, y, z0 - .04), (x1 + .04, y, z0 - .04), (x1 + .04, y, z1 + .04), (x0 - .04, y, z1 + .04)], [(x0 - .02, y + h * .7, z0 - .02), (x1 + .02, y + h * .8, z0 - .02), (x1 + .02, y + h * .75, z1 + .02), (x0 - .02, y + h * .6, z1 + .02)], [(x0 + .1, y + h, z0 + .08), (x1 - .1, y + h, z0 + .08), (x1 - .1, y + h * .95, z1 - .08), (x0 + .1, y + h * 1.05, z1 - .08)]], 2)) # a cushion of snow on something flat
def woodpile(K, L=3): # split logs against a wall, 1 m deep, under two boards and their snow; the ends of the logs look to +z
    K('logs', cube(-L / 2, L / 2, .1, 1.3, .5, .501, drop='btlrk')); K('woodDark', cube(-L / 2, L / 2, .1, 1.3, -.5, .495, drop='bf')); K('woodm', [bar((s * (L / 2 + .06), -.3, .38), (s * (L / 2 + .06), 1.45, .38), .1) for s in PM], cube(-L / 2 - .1, L / 2 + .1, .0, .1, -.4, -.2), cube(-L / 2 - .1, L / 2 + .1, 0, .1, .2, .4))
    K('woodm', [rod((x, 1.36, -.48 + .05 * hsh(x)), (x, 1.36, .5 + .08 * hsh(x, 1)), .1 + .03 * hsh(x, 2), n=6, caps=3) for x in [-L / 2 + .2 + i * .27 for i in range(int((L - .2) / .27))]]); capped(K, -L / 2, L / 2, -.45, .42, 1.46, .22)
def icicles(K): # 4 m of them under a gutter or a ledge, origin at the lip
    for i in range(15): x = -1.9 + i * .27 + .1 * hsh(i); h = .25 + 1.1 * hsh(i, 3) ** 2; K('icem', turned([(0, -h), (.025, -h * .5), (.05 + .03 * hsh(i, 2), 0)], 4, x, 0, .03 * hsh(i, 1)))
def snowGun(K): # fan gun on its tripod, 2.6 m, its mouth towards +x and up
    K('dark', [bar((0, .9, 0), (cos(a) * .95, .02, sin(a) * .95), .08) for a in (.5, 2.6, 4.2)], rod((0, .6, 0), (0, 1.45, 0), .09, n=7)); d = Vector((cos(.35), sin(.35), 0)); P = lambda t: tuple(Vector((0, 1.75, 0)) + d * t); K('lime', hose([P(-.75), P(-.6), P(.45), P(.62)], [.36, .46, .46, .52], 12)); K('dark', hose([P(-.7), P(-.66)], [.34, .34], 12, 3), hose([P(.5), P(.5001)], [.44, .44], 12, 2), rod(P(.4), P(.72), .13, .05, 8, 3)); K('white', [hose([P(.56), P(.64)], [.53, .53], 12)]); K('steel', [blob(.035, (1, 1, 1), tuple(Vector(P(.63)) + Vector((-.342 * cos(a), .94 * cos(a), sin(a))) * .42), sub=1) for a in [i / 10 * TAU for i in range(10)]])
    K('orange', cube(-.32, .12, .95, 1.4, -.42, -.12, bev=.03)); K('dark', hose([(-.1, 1.0, -.3), (-.5, .1, -.5), (-1.3, .05, -.7), (-2.2, .05, -.5)], .05, 5))
def generator(K): # 2.2 x 1.1 x 1.5 m on its skids
    K('orange', cube(-1, 1, .25, 1.25, -.5, .5, bev=.06)); K('dark', [cube(-1.05, 1.05, 0, .16, s * .38 - .07, s * .38 + .07) for s in PM], [cube(-.8 + i * .12, -.74 + i * .12, .5, 1.05, .5, .52) for i in range(6)], cube(.2, .8, .6, 1.05, .5, .52), rod((.6, 1.25, -.2), (.6, 1.6, -.2), .06, n=7, caps=2)); K('steel', cube(.28, .5, .82, .98, .52, .535)); K('lime', cube(.58, .7, .84, .96, .52, .54)); capped(K, -.95, .35, -.45, .45, 1.25, .14)
def skiRack(K): # 3 m: a bar on two trestles, seven pairs leaning on it from the front (+z), poles between them
    for x in (-1.4, 1.4): K('woodm', bar((x, 0, -.35), (x, 1.05, 0), .08), bar((x, 0, .35), (x, 1.05, 0), .08), bar((x, .4, -.24), (x, .4, .24), .06))
    K('woodm', bar((-1.55, 1.05, 0), (1.55, 1.05, 0), .1))
    for i in range(7):
        x = -1.2 + i * .4; c = ('orange', 'blue', 'lime', 'red', 'white', 'blue', 'orange')[i]; t = .05 * (hsh(i) - .5)
        for s in PM: K(c, solid([[(x + s * .055 + t * y - w, y, .52 - .24 * y + e), (x + s * .055 + t * y + w, y, .52 - .24 * y + e), (x + s * .055 + t * y + w, y, .55 - .24 * y + e), (x + s * .055 + t * y - w, y, .55 - .24 * y + e)] for y, w, e in ((.0, .045, 0), (.8, .04, 0), (1.6, .05, 0), (1.74, .04, .05), (1.82, .018, .12))])); K('dark', cube(x + s * .055 - .038, x + s * .055 + .038, .7, .98, .345, .42))
        if i % 2: K('dark', [bar((x + .2 + k * .03, 0, .46), (x + .2 + k * .03, 1.2, .1), .016) for k in PM])
def skisStuck(K): # two pairs and their poles planted in the snow
    for k, (x, z, c, r) in enumerate(((-.35, 0, 'orange', .1), (.35, .15, 'blue', -.14))):
        for s in PM: K(c, solid([[(x + r * y + s * .06 - w, y - .25, z + e), (x + r * y + s * .06 + w, y - .25, z + e), (x + r * y + s * .06 + w, y - .25, z + e + .025), (x + r * y + s * .06 - w, y - .25, z + e + .025)] for y, w, e in ((0, .045, 0), (1.0, .04, 0), (1.75, .05, 0), (1.88, .04, s * .04), (1.96, .018, s * .1))])); K('dark', bar((x + .25 + s * .1, -.2, z + .1), (x + .3 + s * .16, 1.1, z + .12), .02)); K('lime', turned([(.05, .1), (.05, .12)], 6, x + .255 + s * .11, 0, z + .1))
def lanternPost(K): # 3.6 m, wrought iron, a warm lamp under its cap of snow
    K('iron', turned([(.2, -1), (.2, .12), (.12, .24), (.07, .5), (.055, 2.6), (.1, 2.68), (.06, 2.74)], 8)); lamp(K, 0, 2.72, 0, 1.15)
def lanternWall(K): K('iron', cube(-.07, .07, -.25, .25, 0, .05), hose([(0, -.1, .04), (0, .02, .3), (0, .25, .42), (0, .33, .42)], .022, 5)); lamp(K, 0, -.32, .42, .9) # hung on a wall at z = 0
def lanternLow(K): K('stonem', cube(-.24, .24, -.6, .16, -.24, .24, drop='b', bev=.03)); lamp(K, 0, .16, 0, 1.3) # on the ground or a low wall
def lamp(K, x, y, z, s): K('iron', turned([(.1 * s, 0), (.13 * s, .03 * s), (.13 * s, .06 * s)], 6, x, y, z), [bar((x + cos(a) * .125 * s, y + .05 * s, z + sin(a) * .125 * s), (x + cos(a) * .17 * s, y + .4 * s, z + sin(a) * .17 * s), .022 * s) for a in [i * pi / 3 for i in range(6)]], turned([(.21 * s, .4 * s), (.06 * s, .56 * s), (.03 * s, .62 * s)], 6, x, y, z)); K('glow', turned([(.1 * s, .07 * s), (.145 * s, .39 * s)], 6, x, y, z, sx=1)); K('snowm', turned([(.2 * s, .425 * s), (.17 * s, .5 * s), (.05 * s, .64 * s), (0, .66 * s)], 6, x, y, z))
def letterBox(K): K('dark', bar((0, -.5, 0), (0, 1.0, 0), .09)); K('yellow', extrude('z', [(-.26, .85), (.26, .85), (.26, 1.4), (.18, 1.52), (-.18, 1.52), (-.26, 1.4)], -.17, .17, bev=.02)); K('dark', cube(-.18, .18, 1.28, 1.33, .17, .182)); K('white', cube(-.14, .14, .98, 1.16, .17, .18)); K('snowm', solid([[(-.28, 1.44, z * .2), (-.19, 1.53, z * .2), (.19, 1.53, z * .2), (.28, 1.44, z * .2), (.2, 1.66, z * .17), (-.2, 1.68, z * .17)] for z in PM]))
def laundry(K): # 5 m of line between two posts, the washing frozen stiff
    for x in (-2.5, 2.5): K('woodm', bar((x, -.6, 0), (x, 2.0, 0), .1), bar((x, 1.9, -.4), (x, 1.9, .4), .07))
    K('white', bar((-2.5, 1.94, 0), (2.5, 1.94, 0), .02)); S = lambda z, P, r=.06: K(z, solid([[(x, y, d * .02 + r * sin(x * 3 + y * 2)) for x, y in P] for d in PM]))
    S('white', [(-2.2, 1.94), (-2.2, .9), (-1.1, .84), (-1.1, 1.94)]); S('red', [(-.9, 1.94), (-.95, 1.5), (-.72, 1.46), (-.72, 1.1), (-.2, 1.1), (-.2, 1.46), (.03, 1.5), (-.02, 1.94)], .09); S('blue', [(.3, 1.94), (.26, 1.0), (.5, 1.0), (.56, 1.5), (.62, 1.0), (.86, 1.02), (.82, 1.94)], .07); [S('white' if i % 2 else 'cream', [(1.05 + i * .28, 1.94), (1.05 + i * .28, 1.55), (1.0 + i * .28, 1.48), (1.18 + i * .28, 1.46), (1.2 + i * .28, 1.94)], .04) for i in range(4)]; K('snowm', [cube(x - .09, x + .09, 2.0, 2.1, -.09, .09) for x in (-2.5, 2.5)])
def cases(K): # black cases of the film crew, 1.8 x 1.1 m, a coil of cable
    for x0, x1, y0, y1, z0, z1 in ((-.9, .25, 0, .62, -.4, .4), (.35, .95, 0, .5, -.35, .3), (-.75, .1, .62, .98, -.3, .3)): K('dark', cube(x0, x1, y0, y1, z0, z1, drop='b', bev=.02)); K('steel', [cube(x - .025, x + .025, y0, y1 + .01, z1 - .01, z1 + .012) for x in (x0 + .05, x1 - .05)], cube(x0, x1, (y0 + y1) / 2 - .015, (y0 + y1) / 2 + .015, z1, z1 + .012)); K('orange', cube((x0 + x1) / 2 - .1, (x0 + x1) / 2 + .1, y0 + .06, y0 + .18, z1, z1 + .014))
    K('orange', [hose([(.62 + cos(a) * r, y, .72 + sin(a) * r) for a in [k / 9 * TAU for k in range(10)]], .045, 5) for r, y in ((.3, .04), (.28, .12))])
def tvCamera(K): # on its tripod, 1.9 m, looking to +x
    K('dark', [bar((0, 1.4, 0), (cos(a) * .6, 0, sin(a) * .6), .05) for a in (0, 2.1, 4.2)], cube(-.4, .25, 1.48, 1.84, -.13, .13, bev=.03), cube(.25, .85, 1.52, 1.82, -.15, .15, bev=.02), cube(-.5, -.3, 1.72, 1.94, .13, .3), bar((-.3, 1.5, 0), (-.85, 1.34, .1), .03)); K('lens', cube(.85, .87, 1.55, 1.79, -.12, .12)); K('red', cube(.1, .18, 1.84, 1.9, -.04, .04)); K('snowm', cube(.3, .8, 1.82, 1.87, -.12, .12, drop='b', bev=.02))
def flowerBox(K): # 1.6 m, on a sill or a rail: heather, fir and red berries in winter; its back at z = 0
    K('woodm', cube(-.8, .8, 0, .24, .02, .3, bev=.015)); K('fir', [blob(.17, (1, .8, .75), (x, .3 + .05 * hsh(i), .17), .5, 5, i, sub=1) for i, x in enumerate([-.68 + k * .23 for k in range(7)])]); K('red', [blob(.055, (1, 1, 1), (x, .38 + .06 * hsh(i, 2), .24 + .05 * hsh(i, 5)), sub=1) for i, x in enumerate([-.7 + k * .157 for k in range(10)])]); K('snowm', [blob(.13, (1.2, .8, .4), (x, .45, .14), .3, 4, i, sub=1) for i, x in enumerate((-.5, .05, .58))])
def flagMast(K): K('whitem', turned([(.15, -1.2), (.15, .1), (.08, .2), (.065, 4), (.04, 8.2)], 7)); K('brass', blob(.09, (1, 1, 1), (0, 8.27, 0), sub=1)); K('snowm', blob(.3, (1.3, 1.3, .5), (0, .05, 0), .2, 3, sub=1))
def flagCloth(K, drop=0): # drop 0: 2 x 2 m blown along +x, hung by its upper corner at the origin; 1: 1.2 x 3.4 m hanging from a pole across x, forked at its foot. Red, the white cross of the valley
    n = 7; W, H = (1.2, 3.4) if drop else (2, 2); f = (lambda u, v: .05 * sin(v * 4 + u * 2)) if drop else (lambda u, v: .17 * u * sin(u * 5.5 - v) )
    def cell(u, v): a, b = abs(u * W - W / 2), abs(v * H - (W / 2 + .15 if drop else H / 2)); s = W / 20; return 'whitef' if (a < 2 * s and b < 6.4 * s) or (b < 2 * s and a < 6.4 * s) else 'redf'
    X = [0, .18, .4, .6, .82, 1]; c = (W / 2 + .15) / H if drop else .5; h = W / H / 10; Y = sorted({0, 1, c - 3.2 * h, c - h, c + h, c + 3.2 * h} | ({.78} if drop else set()))
    P = lambda u, v: (u * W - (W / 2 if drop else 0), -v * H + (.35 * abs(u * 2 - 1) * -1 + .35 if drop and v == 1 else 0) - (.0 if drop else .12 * u), f(u, v))
    for a, b in zip(X, X[1:]):
        for d, e in zip(Y, Y[1:]): z = cell((a + b) / 2, (d + e) / 2); K(z, ngon([P(a, e), P(b, e), P(b, d), P(a, d)]))
    if drop: K('woodm', rod((-.75, .03, 0), (.75, .03, 0), .035, n=5, caps=3))
def pennants(K): # 8 m of small flags on a sagging line, origin in the middle at the height of the ends
    y = lambda x: -.5 * (1 - (x / 4) ** 2); K('white', hose([(x, y(x), 0) for x in (-4, -2.6, -1, 1, 2.6, 4)], .014, 3)); [K(('redf', 'whitef', 'orangef', 'limef')[i % 4] if i % 2 else 'redf', ngon([(x - .2, y(x - .2), 0), (x + .2, y(x + .2), 0), (x + .03, y(x) - .5, .07 * sin(i * 2))])) for i, x in enumerate([-3.75 + k * .5 for k in range(16)])]
def whip(K): # feather flag of the festival, 3.4 m, its sail blown to +x
    K('dark', hose([(0, -.3, 0), (0, 2.2, 0), (.16, 3.0, 0), (.5, 3.36, 0), (.8, 3.3, 0)], [.03, .025, .02, .014, .01], 5)); E = [(.01, .7), (.01, 1.5), (.03, 2.2), (.18, 2.98), (.5, 3.33), (.8, 3.27)]; F = [(.62, .8), (.66, 1.5), (.7, 2.1), (.76, 2.6), (.82, 2.95), (.82, 3.24)]
    for i in range(5): a, b, c, d = E[i], E[i + 1], F[i + 1], F[i]; w = lambda p: (p[0], p[1], .07 * sin(p[0] * 5 + p[1])); K('sail2' if i in (1, 3) else 'sail', ngon([w(a), w(d), w(c), w(b)]))
def hayBale(K): K('hay', cube(-.6, .6, 0, .62, -.4, .4, drop='b', bev=.06)); K('red', [cube(x - .02, x + .02, 0, .63, -.405, .405, drop='b') for x in (-.25, .25)]); capped(K, -.5, .5, -.34, .34, .6, .12)
def snowHeap(K): # thrown there by the shovel, 3.4 x 2 x 1 m
    K('snowm', [blob(1, s, at, .35, 2, i, sub=2) for i, (at, s) in enumerate((((0, 0, 0), (1.3, .9, .95)), ((1.1, -.05, .15), (.8, .65, .55)), ((-1.05, -.05, -.1), (.8, .7, .65))))])
def bench(K): K('woodm', [cube(-.9, .9, .42, .47, z, z + .13) for z in (-.16, .02)], [cube(-.9, .9, y, y + .12, -.26, -.21) for y in (.62, .82)], [cube(x - .05, x + .05, 0, .42, -.18, .16) for x in (-.7, .7)], [bar((x, .4, -.2), (x, .95, -.27), .06) for x in (-.7, .7)]); capped(K, -.9, -.1, -.16, .15, .47, .1)
def fence(K): # 4 m of split larch rails, snow on them; posts at both ends, one of them left out by the assembly
    K('woodm', bar((-2, .95, 0), (2, .98, 0), .13, .1), bar((-2, .5, 0), (2, .47, 0), .12, .1)); K('snowm', solid([[(x, y + 1.0, -.07), (x, y + 1.0, .07), (x, y + 1.09, .05), (x, y + 1.1, -.05)] for x, y in ((-1.95, 0), (0, .03), (1.95, .03))]))
def fencePost(K): K('woodm', rod((0, -.8, 0), (0, 1.25, 0), .11, .1, 6, 2)); K('snowm', turned([(.14, 1.24), (.15, 1.32), (.06, 1.42), (0, 1.43)], 6))
def anchor(K): # where a cable or a net holds to the rock: plate across z, four bolts, an eye
    K('steel', cube(-.3, .3, -.3, .3, -.1, .06, bev=.02), moved(ring(.14, .05, .05, 8), 0, 0, .18), [rod((x, y, .05), (x, y, .13), .04, n=6, caps=2) for x in (-.2, .2) for y in (-.2, .2)])
def cable(K): K('steel', rod((-.5, 0, 0), (.5, 0, 0), .035, n=4)) # 1 m along x, stretched by the assembly
def iceSlab(K): # what falls from the third curtain: 5 x 7 m, 1.4 thick, origin at its centre
    K('ice', solid([[(x, y, z * .7 + .25 * sin(x + y)) for x, y in ((-2.3, -3.2), (-.6, -3.6), (.4, -2.7), (1.9, -3.3), (2.5, -.4), (2.1, 2.9), (.3, 3.5), (-2.0, 3.1), (-2.6, .3))] for z in PM])); K('iceWhite', [turned([(0, -4.6 - hsh(i)), (.28, -2.8)], 5, x, 0, .1) for i, x in enumerate((-1.7, -.4, .9, 1.8))])
def iceShard(K): K('iceWhite', solid([[(-.5, -.2, .1), (.1, -.35, .15), (.3, -.1, .2)], [(-.3, .3, -.1), (.2, .2, -.2), (.5, .25, 0)]]))
def harePrints(K): # 3 m of tracks across soft snow, pressed in: shadows laid 1 cm over it
    for i in range(4): x = -1.3 + i * .85; z = .12 * sin(i * 1.9); K('print', [ngon([(x + a + cos(t) * r * .5 * 1.9, .012, z + b - sin(t) * r * .5) for t in [k / 6 * TAU for k in range(6)]]) for a, b, r in ((.3, .07, .11), (.3, -.07, .11), (.06, .01, .08), (-.1, -.01, .08))])
THINGS = dict(mark=mark, deer0=lambda K: deer(K, 0), deer1=lambda K: deer(K, 1), deer2=lambda K: deer(K, 2), stag0=lambda K: deer(K, 0, 1), stag1=lambda K: deer(K, 1, 1), rack=rack, woodpile=woodpile, icicles=icicles, snowGun=snowGun, generator=generator, skiRack=skiRack, skisStuck=skisStuck, lanternPost=lanternPost, lanternWall=lanternWall, lanternLow=lanternLow, letterBox=letterBox, laundry=laundry, cases=cases, tvCamera=tvCamera, flowerBox=flowerBox, flagMast=flagMast, flagCloth=flagCloth, flagDrop=lambda K: flagCloth(K, 1), pennants=pennants, whip=whip, hayBale=hayBale, snowHeap=snowHeap, bench=bench, fence=fence, fencePost=fencePost, anchor=anchor, cable=cable, iceSlab=iceSlab, iceShard=iceShard, harePrints=harePrints)
HELD = {'phone', 'mug', 'cowbell', 'handflag', 'accordion', 'clarinet', 'flagCloth', 'flagDrop', 'pennants', 'icicles', 'lanternWall', 'anchor', 'cable', 'iceSlab', 'iceShard', 'mark', 'badge', *(n for n in FIG if n.startswith(('head', 'arms', 'body')))}
PLAIN = HELD - {'handflag', 'accordion'} - {n for n in FIG if n.startswith(('head', 'arms', 'body'))} | {n for n in FIG if n.startswith('fan')} | {'shovel', 'rope', 'bench', 'fence', 'fencePost', 'hayBale', 'harePrints', 'whip', 'snowHeap', 'skiRack', 'laundry', 'skisStuck', 'sledge', 'akja', 'cases', 'flagMast'} # light already
LOWS = {n: .045 if n in FIG else .05 for n in [*FIG, *THINGS] if n not in PLAIN}
P = {**FIG, **THINGS}
export({**{n: f() for n, f in {**ROCK, **TREE}.items()}, **{n: model(f) for n, f in P.items()}, **lights(P, **LOWS)}, 'whiteout_living', air=HELD | {n + 'Far' for n in HELD})
