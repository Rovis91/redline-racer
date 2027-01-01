# The places of "extinction" (Extinction '66): the rocks of the ridge, the banded cliffs, the torn banks, the dead giants, the doors of the two forks, the three breaches in pieces, their jambs and islands, the skeletons of the cliffs.
# Frame of the game, as in london.py whose kit it uses: metres, x along the length of the volume, y up, the front (towards the track) at +z, origin on the ground in the middle. What spans the track: z across it, seen from +x.
# A zone is a matter and its tone: shapes-extinction-places.js puts the tone in the colours and keeps one texture per matter. Rocks and banks go 6 m under the ground: they stand on slopes.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/extinction-places.py -- src/maps/extinction/shapes-extinction-places-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import london; from london import *
from mathutils import Matrix
PARTS = {}; FAR = {}; DEEP = -6
def part(far=.3):
    def reg(f): PARTS[f.__name__] = f; far and FAR.update({f.__name__: far}); return f
    return reg
def ns(x, y=0, z=0): return noise.noise(Vector((x, y, z)))
def mix(a, b, t): return a + (b - a) * t
def span(k, a, b): return a + (b - a) * k # k from 0 to 1, a draw of hsh

# ---------- matter: every maker below returns parts, [(zone, mesh), ...], that put() lays down ----------
def put(K, parts, x=0, y=0, z=0, ry=0, rx=0, rz=0, s=1):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4)
    for zone, bm in parts: bm.transform(M); K(zone, bm)
def skin(R, Z, caps=(None, None)): # one skin over rings of points, all turning the same way; Z: the zone of each strip between two rings; caps: the zones of its two ends
    G = {}; F = []; vol = 0; n = len(R[0]); c = sum((Vector(p) for r in R for p in r), Vector()) / (n * len(R)); same = lambda p, q: (Vector(p) - Vector(q)).length_squared < 1e-6
    def face(zone, P):
        nonlocal vol
        Q = [p for i, p in enumerate(P) if not same(p, P[i - 1])]
        if len(Q) < 3: return
        for i in range(1, len(Q) - 1): u, v, w = (Vector(Q[j]) - c for j in (0, i, i + 1)); vol += u.dot(v.cross(w))
        F.append((zone, Q))
    for a, b, zone in zip(R, R[1:], Z): [face(zone, (a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]
    if caps[0]: face(caps[0], list(R[0])[::-1])
    if caps[1]: face(caps[1], list(R[-1]))
    for zone, Q in F: bm = G.setdefault(zone, bmesh.new()) if zone not in G else G[zone]; bm.faces.new([bm.verts.new(p) for p in (Q if vol > 0 else Q[::-1])])
    for bm in G.values(): bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.triangulate(bm, faces=bm.faces)
    return list(G.items())
def sheets(L): # faces as one mesh
    bm = bmesh.new(); [bm.faces.new([bm.verts.new(p) for p in f]) for f in L]; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return bm
def dress(parts, zones, top, thr=.72, ragged=.25): # the faces of `zones` turned to the sky wear `top`
    out = []
    for zone, bm in parts:
        if zone in zones:
            bm.normal_update(); up = [f for f in bm.faces if f.normal.y + ragged * ns(*(f.calc_center_median() * .7)) > thr]
            if up: b = bmesh.new(); [b.faces.new([b.verts.new(v.co) for v in f.verts]) for f in up]; bmesh.ops.delete(bm, geom=up, context='FACES'); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); out.append((top, b))
        if bm.faces: out.append((zone, bm))
    return out

# ---------- rock and clay ----------
def plan(L, W, step, joints, seed, back=2.4, corner=.5): # the outline of a cliff, x = cos then z = sin: [x, z, outward x, outward z, metres along, number of its block]; joints: two points at each joint of the blocks, so that they stand out square
    a, b = L / 2, W / 2; r = min(a, b) * corner; E = [(0, 1, b - r, (a, 0)), (1, 0), (-1, 0, 2 * (a - r), (a - r, b)), (1, 1), (0, -1, 2 * (b - r), (-a, b - r)), (1, 2), (1, 0, 2 * (a - r), (-(a - r), -b)), (1, 3), (0, 1, b - r, (a, -(b - r)))]
    C2 = [(a - r, b - r), (-(a - r), b - r), (-(a - r), -(b - r)), (a - r, -(b - r))]; N = [(1, 0), (0, 1), (-1, 0), (0, -1), (1, 0)]; total = 4 * (a + b - 2 * r) + TAU * r
    def at(u):
        q = 0
        for e in E:
            if len(e) == 2: l = r * pi / 2
            else: l = e[2]
            if u <= l or e is E[-1]:
                if len(e) == 2: w = e[1] * pi / 2 + u / r; cx, cz = C2[e[1]]; return cx + cos(w) * r, cz + sin(w) * r, cos(w), sin(w)
                return e[3][0] + e[0] * u, e[3][1] + e[1] * u, *N[q]
            u -= l; q += len(e) > 2
    P = []; u = 0; k = 0; step = step * (1.9 if london.LOW else 1)
    while u < total - step * .3:
        n = at(u)[3]; w = step * (1 if n > .3 else 1.3 if n > -.5 else back) * span(hsh(seed, k), .45, 1.6); w = total - u if total - u - w < step * .5 else w; pair = joints and n > -.5
        for d in ((.06, w - .06) if pair and not london.LOW else (w / 2 if pair else 0,)): P.append((*at(u + d), u + d, k))
        u += w; k += 1
    return P
def cliff(L, W, H, bands, seed=0, step=2.6, joints=0, batter=.14, butt=1.6, wave=.05, gully=1.3, rough=.8, dip=0, sky=None, cap='turf', shelf=None, corner=.5):
    # bands from the foot up: [height of its top, zone, how far it stands out, hard (cut in blocks) or soft (washed in gullies)]. sky(x): where the top is broken down; the beds stay level. Returns its parts and the points of its rim
    P = plan(L, W, step, joints, seed, corner=corner); done = [None] * len(P); sky = sky or (lambda x: H * (1 - .5 * max(0, abs(x) / (L / 2) - .55) ** 1.3 * 2.2))
    def ring(y0, j, top):
        R = []; _, zone, out, hard = bands[j]; low = bands[j - 1][0] if j else 0
        for i, (x, z, nx, nz, s, k) in enumerate(P):
            if done[i]: R.append(done[i]); continue
            w = .35 + .65 * max(0, nz); y = y0 + (dip * x + .35 * ns(s * .09, seed) * min(1, y0 / 4) if y0 > 0 else 0); cut = y > sky(x); y = max(.02, min(y, sky(x))) if y0 > 0 else y0
            o = -batter * max(0, y) - butt * w * max(0, 1 - 2.6 * abs(ns(s * wave, seed + 9.3))) # ravines where the noise goes through zero
            if joints: o -= rough * w * (1.1 * hsh(k // 3, seed, 31) + .8 * hsh(k, seed, 32)) # whole columns of blocks stand back
            o += out * (1 if joints else span(hsh(k // 2, j, seed, 5), -.1, 1.3)) - rough * w * .8 * hsh(k, j, seed) if hard else out - gully * w * (k % 2) * span(hsh(k, seed, 2) ** 1.6, .25, 1.7) * (1.1 - .6 * y / H) + (0 if top else .3 * min(5, bands[j][0] - low))
            p = (x + nx * o, y, z + nz * o); R.append(p)
            if cut: done[i] = p
        return R
    R = [ring(DEEP, 0, 0), ring(0, 0, 0)]; Z = [bands[0][1]]
    for j, (h, zone, out, hard) in enumerate(bands):
        if j: R.append(ring(bands[j - 1][0], j, 0)); Z.append(shelf or bands[j - 1][1])
        R.append(ring(h, j, 1)); Z.append(zone)
    B = skin(R, Z, (None, '*')); bm = dict(B).pop('*'); B = [b for b in B if b[0] != '*'] # the top: cut finer, uneven, the steep parts bare
    for _ in range(1 if london.LOW else 2): bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > step * 2.6], cuts=1, use_grid_fill=False); bmesh.ops.triangulate(bm, faces=bm.faces)
    for v in bm.verts:
        if not v.is_boundary: v.co.y = max(.02, v.co.y + min(step * .6, 1.4) * ns(v.co.x * .31, v.co.z * .31, seed))
    bm.normal_update(); G = {}
    for f in bm.faces: f.normal.y < 0 and f.normal_flip(); G.setdefault(cap if f.normal.y + .22 * ns(*(f.calc_center_median() * .4)) > .8 else bands[int(hsh(round(f.calc_center_median().y / 3), seed) * 2.99) % len(bands)][1], []).append([tuple(v.co) for v in f.verts])
    bm.free(); return B + [(z, sheets(L)) for z, L in G.items()], R[-1]
def bedded(H, zones, seed=0, hard='sand', thick=1.1, out=.9): # soft beds of the given zones with a thin hard one over some of them
    B = []; y = 0; w = [.7 + .7 * hsh(seed, i) for i in range(len(zones))]; t = sum(w)
    for i, z in enumerate(zones):
        h = H * w[i] / t; thin = i % 2 == 1 or i == len(zones) - 1; y += h
        if thin and h > thick * 1.6: B += [(y - thick, z, 0, 0), (y, hard, out, 1)]
        else: B.append((y, z, 0, 0))
    return B
def courses(H, n, seed=0, zones=('sand', 'sandPale', 'sand', 'sandDark'), out=.5): # sandstone: thick beds cut in blocks, a few recessed
    w = [.5 + hsh(seed, i) for i in range(n)]; t = sum(w); y = 0; B = []
    for i in range(n): y += H * w[i] / t; B.append((y, zones[i % len(zones)], out * span(hsh(seed, i, 4), -1, 1), 1))
    return B
def block(w, h, d, seed, cuts=7, zone='sand', top='turf', thr=.86): # a fallen block split along big planes, its foot at 0
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    for i in range(3 if london.LOW else cuts):
        a = hsh(seed, i) * TAU; n = Vector((cos(a), span(hsh(seed, i, 1), -.1, .4) if i % 3 else span(hsh(seed, i, 1), .9, 2), sin(a))).normalized(); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * span(hsh(seed, i, 2), .72, 1.02), plane_no=n, clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
    for i in range(0 if london.LOW else 5): # chipped corners
        n = Vector([(hsh(seed, i, j) - .5) for j in (7, 8, 9)]).normalized(); n.y = abs(n.y); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * max(v.co.dot(n) for v in bm.verts) * span(hsh(seed, i, 10), .84, .95), plane_no=n, clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=bm.faces)
    for v in bm.verts: v.co = Vector((v.co.x * w / 2, (v.co.y + 1) * h / 2, v.co.z * d / 2))
    return dress([(zone, bm)], (zone,), top, thr, .1) if top else [(zone, bm)]
def rocks(K, L, seed, zone='sand', top='turf', sink=.25): # blocks [x, z, size, height over size] lying at random
    for i, (x, z, s, *h) in enumerate(L): h = (h or [.75])[0]; q = seed + i * 1.37; put(K, block(s * span(hsh(q, 1), .9, 1.35), s * h * (1 + sink), s * span(hsh(q, 2), .75, 1.1), q, 7, zone, top), x, -s * h * sink, z, hsh(q, 3) * TAU, (hsh(q, 4) - .5) * .35, (hsh(q, 5) - .5) * .35)
def slab(w, d, t, seed, zones=('sand', 'sandPale'), n=8, beds=2, top=None): # a flat plate of sandstone in two or three beds, lying, its foot at 0
    n = less(n, 5); R = []; Z = []; y = 0
    for b in range(beds):
        h = t * span(hsh(seed, b), .7, 1.3) / beds; k = 1 - .1 * hsh(seed, b, 4); O = [(cos(i / n * TAU) * w / 2 * k, sin(i / n * TAU) * d / 2 * k) for i in range(n)]; O = [(x * (1.18 if abs(x) > w * .25 and abs(z) > d * .25 else .96) * span(hsh(seed, i, 1), .85, 1.06), z * (1.18 if abs(x) > w * .25 and abs(z) > d * .25 else .96) * span(hsh(seed, i, 2), .85, 1.06)) for i, (x, z) in enumerate(O)]
        R += [[(x, y + .05 * b, z) for x, z in O], [(x, y + h, z) for x, z in O]]; Z += [zones[b % len(zones)], zones[b % len(zones)]]; y += h
    return skin(R, Z[:-1], (zones[0], top or zones[(beds - 1) % len(zones)]))
def column(h, r, seed, bands, n=9, cap=None): # a hoodoo: [share of the height, zone, share of the radius], washed in flutes; cap: (radius, thickness, zone) of the hard block it carries
    n = less(n, 6); lean = [(hsh(seed, 7) - .5) * .09 * h, (hsh(seed, 8) - .5) * .09 * h]
    def ring(y, q, j): t = max(0, y / h); return [(cos(a) * q * f + lean[0] * t * t, y, sin(a) * q * f + lean[1] * t * t) for a, f in ((i / n * TAU + seed, span(hsh(seed, i), .8, 1.2) * span(hsh(seed, i, j), .93, 1.07)) for i in range(n))]
    R = [ring(DEEP, r * 1.25, 0), ring(0, r * 1.2, 0)]; Z = [bands[0][1]]; last = 0
    for j, (t, zone, q) in enumerate(bands):
        if j: R.append(ring(last * h, r * q * 1.06, j)); Z.append(zone)
        R.append(ring(t * h, r * q, j)); Z.append(zone); last = t
    P = skin(R, Z, (None, bands[-1][1]))
    if cap:
        for zone, bm in block(cap[0] * 2.2, cap[1], cap[0] * 2, seed + 3, 6, cap[2], None): bm.transform(Matrix.Translation((lean[0], h - .15, lean[1])) @ Matrix.Rotation((hsh(seed, 5) - .5) * .25, 4, 'X')); P.append((zone, bm))
    return P
def ground(P, zone): # a surface over a grid of points P[i][j], x then z; zone(centre, normal) says what each face wears
    G = {}
    for i in range(len(P) - 1):
        for j in range(len(P[0]) - 1):
            a, b, c, d = P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]
            for t in ((a, b, c), (a, c, d)):
                u, v, w = map(Vector, t); n = (v - u).cross(w - u)
                if n.length < 1e-6: continue
                n.normalize(); t = t if n.y >= 0 else t[::-1]; n = n if n.y >= 0 else -n; z = zone((u + v + w) / 3, n); G.setdefault(z, []).append(t)
    return [(z, sheets(L)) for z, L in G.items()]
def mound(L, W, H, seed, low='earth', high='turf', step=3.2, lump=.22, steep=.55, crest=0, thr=.8, ends=.5): # a bank: steep towards the front, its two ends running out; crest: where its top stands across, -1 back to 1 front
    nx = less(round(L / step)); V = [-1, -.98, -.72, -.36, 0, .3, .58, .82, .98, 1]; V = V[::2] + [1] if london.LOW else V
    def y(x, v):
        e = max(0, 1 - abs(2 * x / L) ** 2.2) ** ends; q = (v - crest) / (1 - crest) if v > crest else (crest - v) / (1 + crest); s = max(0, 1 - q ** (1 / steep)) if v > crest else max(0, 1 - q ** 1.6); return H * e * s * (1 - lump * (.5 + 1.1 * ns(x * .11, v * 1.7, seed)))
    P = [[(x + (hsh(i, j, seed) - .5) * step * .5 * (0 < i < nx), DEEP / 2 if abs(v) == 1 or i in (0, nx) else max(-.3, y(x, v)), v * W / 2 * (1 - .1 * hsh(i, seed))) for j, v in enumerate(V)] for i, x in ((i, -L / 2 + i * L / nx) for i in range(nx + 1))]
    return ground(P, lambda c, n: high if n.y + .25 * ns(c.x * .3, c.z * .3, seed) > thr else low), y

# ---------- wood ----------
def trunk(P, seed=0, n=9, zone='bark', heart='heart', ends=(1, 1), lob=.13, hollow=(0, 0), smooth=2, moss=None): # a trunk along [(x, y, z, radius), ...]; ends: 1 snapped (pale splinters), 0 open (sunk in something), 2 drawn to a point; hollow: how deep each end is hollow, in radii
    n = less(n, 4); Q = []; smooth = 1 if london.LOW else smooth
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; Q += [tuple(.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)) for t in [k / smooth for k in range(smooth)]]
    Q.append(P[-1]); V = [Vector(q[:3]) for q in Q]; D = [(V[min(i + 1, len(V) - 1)] - V[max(i - 1, 0)]).normalized() for i in range(len(V))]; s, t = frame(V[0], V[1]); R = []
    for i, (q, d) in enumerate(zip(Q, D)): s = (s - d * s.dot(d)).normalized(); t = d.cross(s); R.append([V[i] + (s * cos(k / n * TAU) + t * sin(k / n * TAU)) * max(.01, q[3]) * (1 + lob * (2 * hsh(seed, k) - 1) + .5 * lob * ns(i * .8, k * 1.7, seed)) for k in range(n)])
    def end(ring, c, d, r, e): # from the last ring of bark outwards: splinters, then the heart, or the hole
        if e == 2: return [[c + d * r * .6] * n], [zone]
        J = [p + d * r * span(hsh(seed, k, e, 5) ** 2, .1, 1.5) for k, p in enumerate(ring)]; deep = hollow[0 if d.dot(D[0]) < 0 else 1]
        if deep: return [J, [c + (p - c) * .74 + d * (d.dot(p - c)) * .2 for p in J], [c + (p - c) * .6 - d * r * deep for p in ring], [c - d * r * deep] * n], [zone, heart, 'hole', 'hole']
        I = [c + (p - c) * .66 + d * r * span(hsh(seed, k, e, 6), .1, .9) for k, p in enumerate(ring)]; return [J, I, [c + d * r * .35] * n], [zone, heart, heart]
    Z = [zone] * (len(R) - 1)
    if ends[1]: a, b = end(R[-1], V[-1], D[-1], Q[-1][3], ends[1]); R += a; Z += b
    if ends[0]: a, b = end(R[0], V[0], -D[0], Q[0][3], ends[0]); R = a[::-1] + R; Z = b[::-1] + Z
    B = skin([[tuple(p) for p in r] for r in R], Z); return dress(B, (zone,), moss, .62, .5) if moss else B
def root(x, y, z, a, l, r, seed, up=0, drop=.5, zone='rootwood', n=5): # a root that leaves (x, y, z) in the direction a (0 = +x, towards +z), wanders and dies away; up: its slope, drop: how it falls back
    P = []; h = a; X, Y, Z = x, y, z; m = 3 if london.LOW else 5
    for i in range(m + 1): t = i / m; P.append((X, Y, Z, r * (1 - t) ** .8 + .03)); h += (hsh(seed, i) - .5) * .9; X += cos(h) * l / m; Z += sin(h) * l / m; Y += (up - drop * t * 1.6 + (hsh(seed, i, 2) - .5) * .25) * l / m
    return trunk(P, seed, n, zone, ends=(0, 2), lob=.1, smooth=1)
def foot(K, x, z, r, seed, n=7, l=3, zone='bark', y=1.6): # the buttresses at the foot of a standing trunk
    for i in range(n): a = (i + .5 * hsh(seed, i)) / n * TAU; put(K, root(cos(a) * r * .55, y * r * span(hsh(seed, i, 2), .6, 1.1), sin(a) * r * .55, a, l * r * span(hsh(seed, i, 1), .7, 1.1), r * .42, seed + i, -.55, .35, zone), x, 0, z)
def plate(r, seed, n=18, zone='earthDark', wood='rootwood', deep=.3, long=1.25): # the root plate of a fallen giant, standing: a wheel of earth facing +z, centre at the origin, roots all round
    m = less(16, 8); O = [(cos(i / m * TAU) * span(hsh(seed, i), .78, 1.02) * r, sin(i / m * TAU) * span(hsh(seed, i), .78, 1.02) * r) for i in range(m)]; L = lambda k, z, w: [(x * k, y * k, z + w * r * (hsh(seed, i, k) - .5)) for i, (x, y) in enumerate(O)]
    B = skin([L(.3, -deep * r * 1.3, .05), L(.72, -deep * r * .9, .1), L(1, -.02 * r, .1), L(.86, deep * r * .55, .12), L(.5, deep * r * .9, .16), L(.18, deep * r * .8, .1)], [zone, zone, 'earth', zone, 'earth'], (zone, zone))
    for i in range(less(n, 9)):
        a = (i + .6 * hsh(seed, i, 3)) / n * TAU * (1 if n == less(n, 9) else n / less(n, 9)); b = span(hsh(seed, i, 4), .15, .45) * r; l = long * r * span(hsh(seed, i, 6), .7, 1.15) - b; k = r * span(hsh(seed, i, 5), .05, .12); P = []
        for j in range(5): t = j / 4; q = b + l * t; w = a + (hsh(seed, i, j) - .5) * .35 * (t + .3); P.append((cos(w) * q, sin(w) * q, deep * r * .9 * (1 - t * .8) + r * .22 * (hsh(seed, i, j, 2) - .4) * (t > .1) + .1 * r, k * (1 - t) ** .7 + .03))
        B += trunk(P, seed + i, 5, wood, ends=(0, 2), smooth=1)
        if i % 2 and not london.LOW: q = P[3]; w = a + (.5 if i % 4 == 1 else -.5); B += trunk([(*q[:3], k * .5), (q[0] + cos(w) * l * .22, q[1] + sin(w) * l * .22, q[2] + r * .05, k * .3), (q[0] + cos(w) * l * .4, q[1] + sin(w) * l * .4, q[2] - r * .03, .03)], seed + i * 3, 4, wood, ends=(0, 2), smooth=1)
    return B
def limbs(P, n, seed, l, r, zone='bark', t0=.4, up=.5, heart='heart', side=None): # bare broken branches on a trunk P
    B = []
    for i in range(n):
        t = (t0 + (1 - t0) * (i + .5 * hsh(seed, i)) / n) * (len(P) - 1); j = min(int(t), len(P) - 2); f = t - j; p, q = Vector(P[j][:3]), Vector(P[j + 1][:3]); c = p.lerp(q, f); d = (q - p).normalized(); s, u = frame(p, q); a = hsh(seed, i, 1) * TAU if side is None else side + (hsh(seed, i, 1) - .5) * 2
        o = (s * cos(a) + u * sin(a)); m = l * span(hsh(seed, i, 2), .45, 1.1) * (1.1 - .6 * t / (len(P) - 1)); e = c + (o + d * up) * m * .55; g = e + (o * .8 + d * up * 1.5 + Vector((0, (hsh(seed, i, 3) - .3) * .8, 0))) * m * .5; B += trunk([(*c, r), (*e, r * .7), (*g, r * .35)], seed + i, 4, zone, heart, ends=(0, 1 if hsh(seed, i, 4) < .6 else 2), smooth=1)
    return B
def heap(K, L, W, H, n, seed, zones=('drift', 'driftDark', 'drift', 'driftPale'), l=(6, 15), r=(.22, .7), heart='heart', wild=.7, env=None, sides=6): # trunks thrown in a pile with the given envelope, the thick ones below
    env = env or (lambda x, z: H * max(0, 1 - abs(2 * x / L) ** 2.4) ** .6 * max(0, 1 - abs(2 * z / W) ** 2) ** .7)
    for i in range(less(n)):
        t = i / less(n); x = (hsh(seed, i, 1) - .5) * L * .86; z = (hsh(seed, i, 2) - .5) * W * .8 * (1 - .4 * t); top = env(x, z); y = top * span(hsh(seed, i, 3), max(0, t - .35), min(1, t + .25)); q = span(hsh(seed, i, 4) ** 1.5, *r[::-1]) if t < .5 else span(hsh(seed, i, 4), r[0], mix(*r, .6)); a = (hsh(seed, i, 5) - .5) * wild * pi; m = span(hsh(seed, i, 6), *l) * min(1, .55 + top / H) / 2; v = (hsh(seed, i, 7) - .5) * .5 * (.4 + t)
        m = min(m, (L / 2 - abs(x)) / max(.3, abs(cos(a))) + 1.5); d = Vector((cos(a) * cos(v), sin(v), sin(a) * cos(v))); c = Vector((x, max(q, y), z)); b = Vector((hsh(seed, i, 8) - .5, hsh(seed, i, 9) - .5, 0)) * m * .18; p, e = c - d * m, c + d * m
        put(K, trunk([(*p, q * 1.15), (*(c + b), q), (*e, q * .7)], seed + i, sides, zones[i % len(zones)], heart, ends=(1, 1), smooth=1))

# ---------- leaves, kept few: the plants of the map are in extinction-living.py ----------
def fern(x, y, z, r, seed, n=8, zone='fern'): # fronds that rise and fall back, folded along their rib
    n = less(n, 5); bm = bmesh.new()
    for i in range(n):
        a = (i + .5 * hsh(seed, i)) / n * TAU; l = r * span(hsh(seed, i, 1), .75, 1.15); c, s = cos(a), sin(a); S = [(0, .05, 0), (.38, .52, .13), (.74, .6, .12), (1, .36, 0)]; p = lambda u, h, w: (x + (c * u - s * w) * l, y + (h - abs(w) * .5) * l, z + (s * u + c * w) * l); V = [[bm.verts.new(p(u, h, w * q)) for q in (-1, 0, 1)] if w else [bm.verts.new(p(u, h, 0))] * 3 for u, h, w in S]
        for A, B in zip(V, V[1:]):
            for k in (0, 1): f = [v for v in dict.fromkeys((A[k], B[k], B[k + 1], A[k + 1]))]; len(f) > 2 and bm.faces.new(f)
    bm.normal_update(); return [(zone, bm)]
def ferns(K, L, seed, zone='fern'): [put(K, fern(x, y, z, r, seed + i * 1.7, zone=zone)) for i, (x, y, z, r) in enumerate(L)]
def tuft(x, y, z, r, h, seed, n=9, zone='reed'): # a clump of reeds: narrow blades
    bm = bmesh.new()
    for i in range(less(n, 5)): a = hsh(seed, i) * TAU; q = r * hsh(seed, i, 1); b = h * span(hsh(seed, i, 2), .6, 1.1); X, Z = x + cos(a) * q, z + sin(a) * q; w = .09 + .05 * r; o = (hsh(seed, i, 3) - .5) * .5 * b; bm.faces.new([bm.verts.new(p) for p in ((X - sin(a) * w, y, Z + cos(a) * w), (X + sin(a) * w, y, Z - cos(a) * w), (X + cos(a) * o, y + b, Z + sin(a) * o))])
    return [(zone, bm)]
def puff(x, y, z, r, h, seed, n=8, zone='leaf', sag=.25): # a flat faceted mass of needles
    n = less(n, 5); A = [(i / n * TAU + seed, span(hsh(seed, i), .72, 1.15)) for i in range(n)]; o = lambda k, v, j: [(x + cos(a) * r * q * k, y + v * h * span(hsh(seed, i, j), .7, 1.2), z + sin(a) * r * q * k) for i, (a, q) in enumerate(A)]
    return skin([[(x, y - sag * h * .2, z)] * n, o(.62, -sag, 1), o(1, .12, 2), o(.66, .62, 3), [(x, y + h, z)] * n], [zone + 'Dark', zone + 'Dark', zone, zone])
def pine(h, seed, r=.45, crowns=6, bare=.45, zone='bark', leaf='leaf', wide=.26, lean=0): # a pine of the ridge: bent trunk, flat clouds of needles on its upper half
    b = [(hsh(seed, i) - .5) * .09 * h for i in range(4)]; P = [(0, -1.5, 0, r * 1.5), (b[0] * .3, h * .3, b[1] * .3, r), (b[0] + lean * .5, h * .65, b[1], r * .7), (b[2] + lean, h * .95, b[3], r * .3)]; B = trunk(P, seed, 7, zone, ends=(0, 2)); T = [Vector(p[:3]) for p in P]
    for i in range(crowns):
        t = bare + (1 - bare) * (i + .5) / crowns; j = min(2, int(t * 3)); c = T[j].lerp(T[j + 1], t * 3 - j); a = i * 2.4 + seed; w = h * wide * (1.15 - .75 * (t - bare) / (1 - bare)) * span(hsh(seed, i, 2), .8, 1.15); q = w * .55 if i < crowns - 1 else 0; e = c + Vector((cos(a) * q, h * .05, sin(a) * q))
        if q: B += trunk([(*(c - Vector((0, h * .03, 0))), r * .35), (*e, r * .15)], seed + i, 4, zone, ends=(0, 0), smooth=1)
        B += puff(*e, w, w * .5, seed + i, 9, leaf)
    return B
def snag(h, seed, r=.5, n=7, zone='bark', heart='heart', lean=0, l=.22): # a dead or snapped pine, standing
    b = [(hsh(seed, i) - .5) * .08 * h for i in range(4)]; P = [(0, -1.5, 0, r * 1.4), (b[0] * .3, h * .35, b[1] * .3, r), (b[0] + lean * .5, h * .7, b[1], r * .75), (b[2] + lean, h, b[3], r * .45)]; return trunk(P, seed, 7, zone, heart, ends=(0, 1)) + limbs(P, n, seed, h * l, r * .3, zone, .42, .1, heart)
def bushes(K, L, seed, zone='leaf'): [put(K, puff(x + cos(i * 2.4 + j * 2) * r * .6 * j, y, z + sin(i * 2.4 + j * 2) * r * .6 * j, r * (1 - .22 * j), r * span(hsh(seed, i, j), .45, .95), seed + i + j * 3.1, 7, zone, .5)) for i, (x, y, z, r) in enumerate(L) for j in range(1 if london.LOW else 3)]
def dangling(K, rim, n, seed, l, zone='rootwood', r=.16): # roots hanging over the front of a rim of points
    F = edge(rim)
    for i in range(less(n, 3)): p = F[int(hsh(seed, i) * len(F))]; m = l * span(hsh(seed, i, 1), .4, 1.1); o = [(hsh(seed, i, j) - .5) * .28 * m for j in (2, 3, 4)]; put(K, trunk([(p[0], p[1] + .1, p[2] - 1.1, r), (p[0] + o[0] * .4, p[1] - .1, p[2] + .35, r * 1.1), (p[0] + o[0], p[1] - m * .5, p[2] + .55 + o[2] * .3, r * .7), (p[0] + o[1], p[1] - m, p[2] + .4, .03)], seed + i, 4, zone, ends=(0, 2), smooth=1))
def seen(K): V = [v.co.copy() for L in K.z.values() for b in L for f in b.calc_loop_triangles() for v in [l.vert for l in f]]; return BVHTree.FromPolygons(V, [(i, i + 1, i + 2) for i in range(0, len(V), 3)])
def facing(K): T = seen(K); return lambda x, y: (lambda h: -h.y if h else None)(T.ray_cast(Vector((x, -99, y)), Vector((0, 1, 0)))[0]) # how far towards +z the shapes already in K stand at (x, y)
def above(K): T = seen(K); return lambda x, z, y=0: (lambda h: h.z if h else y)(T.ray_cast(Vector((x, -z, 199)), Vector((0, 0, -1)))[0]) # how high they stand at (x, z)
def streaks(K, L, seed): # droppings run down from a perch [x, y, length], on the face of the rock
    z = facing(K)
    for i, (x, y, l) in enumerate(L):
        for j in range(3):
            X = x + (j - 1) * .75 + hsh(i, j, seed) * .3; m = l * span(hsh(i, j, seed, 1), .4, 1.1); w = .3; H = [y - m * t for t in (0, .33, .66, 1)]; D = [z(X, h) for h in H]
            if None in D: continue
            for k in range(3): a, b = w * (1 - k * .3), w * (.7 - k * .3) + .03; K('dung', ngon([(X - a, H[k], D[k] + .07), (X - b, H[k + 1], D[k + 1] + .07), (X + b, H[k + 1], D[k + 1] + .07), (X + a, H[k], D[k] + .07)]))
def edge(rim): z = [p[2] for p in rim]; return sorted(p for p in rim if p[2] >= (min(z) + max(z)) / 2) # the front half of a rim, from left to right
def front(rim, k): F = edge(rim); return F[min(len(F) - 1, int(k * len(F)))] # the point of a rim at the share k of its front, from left to right

def sliced(w, h, d, seed, n, zones, cuts=9): # a tall block split along big planes, then its beds: each slice a little out of line with the next
    (_, bm), = block(w, h - DEEP / 2, d, seed, cuts, 'x', None); bm.transform(Matrix.Translation((0, DEEP / 2, 0))); g = [span(hsh(seed, i, 41), .5, 1.5) for i in range(n)]; t = sum(g); y = DEEP / 2; up = Vector(((hsh(seed, 42) - .5) * .16, 1, (hsh(seed, 43) - .5) * .16)).normalized(); out = []
    for i in range(n):
        q = bm.copy(); lo, y = y, y + g[i] * (h - DEEP / 2) / t; side = []
        for c, f in ((lo, -1), (y, 1)):
            if (f < 0 and i) or (f > 0 and i < n - 1): e = bmesh.ops.bisect_plane(q, geom=q.verts[:] + q.edges[:] + q.faces[:], plane_co=(0, c, 0), plane_no=up * f, clear_outer=True); bmesh.ops.holes_fill(q, edges=[e2 for e2 in e['geom_cut'] if isinstance(e2, bmesh.types.BMEdge)])
        if not q.faces: continue
        k = span(hsh(seed, i, 44), .9, 1.06) if i else 1.04; ox, oz = ((hsh(seed, i, j) - .5) * .06 * w for j in (45, 46))
        for v in q.verts: v.co.x = v.co.x * k + ox; v.co.z = v.co.z * k + oz
        bmesh.ops.recalc_face_normals(q, faces=q.faces); bmesh.ops.triangulate(q, faces=q.faces); out.append((zones[i % len(zones)], q))
    return out
def monolith(w, h, d, seed, n=5, lean=(0, 0), zones=('sand', 'sandPale', 'sand', 'sandDark'), cap='turf'): # a standing rock of bedded sandstone, a lower piece of it still leaning on each flank
    P = sliced(w, h, d, seed, n, zones)
    for s, k in ((1, span(hsh(seed, 51), .35, .5)), (-1, span(hsh(seed, 52), .5, .72))):
        for zone, bm in sliced(w * .5, h * k, d * .8, seed + 7 * s, max(2, round(n * k)), zones, 7): bm.transform(Matrix.Translation((s * w * .34, 0, d * .12 * s)) @ Matrix.Rotation(-s * .05, 4, 'Z')); P.append((zone, bm))
    for _, bm in P:
        for v in bm.verts: t = max(0, v.co.y); v.co.x += lean[0] * t; v.co.z += lean[1] * t
    return dress(P, zones, cap, .8, .15)

# ---------- Z00, the ridge ----------
@part(.25)
def gate(K): # the Brothers, one 12.6 and one 15 m high, a dead trunk across their heads, 12 m clear between z = -16 and 16
    for z, h, s, l in ((-19.9, 15, 3, .05), (19.9, 12.7, 8, -.07)): put(K, monolith(9, h, 6.2, s, 7, (l, .02 if z > 0 else -.02)), 0, 0, z)
    T = [(-.5, 16.2, -25.5, 1.7), (.3, 15.9, -18, 1.5), (-.3, 15.3, -4, 1.25), (.2, 14.4, 11, 1.05), (-.6, 13.5, 20, .85), (-1, 13.6, 26, .5)]; put(K, trunk(T, 4, 10, 'barkPale', ends=(1, 1))); put(K, limbs(T, 10, 5, 3.9, .36, 'barkPale', .35, .5, side=pi / 2)); put(K, plate(3, 6, 13, 'earth', 'barkPale', long=1.3), -.4, 16.1, -25.6, pi)
    rocks(K, [(4.3, -18.5, 2.2), (-4.2, -21, 2.6), (4.4, 21, 2.6), (-4.1, 18.6, 1.7)], 11); ferns(K, [(3.6, 0, 17.6, 1.3), (4.6, 0, -20.6, 1.5), (-3.4, 0, -18, 1.2), (.8, 12.7, 20.5, 1), (1, 15, -20, 1.1)], 3)
@part(.3)
def roost(K): # the roost: a stepped crag with three bare perches, 19, 14 and 9 m, whitened by the birds
    Z = ('sandDark', 'sand', 'sandPale', 'sand'); put(K, monolith(12.6, 19.6, 11.5, 21, 9, (.03, -.02), Z, 'dung'), -3, 0, -1.8); put(K, monolith(11, 14.4, 10.5, 22, 7, (.03, .01), Z, 'dung'), 6.4, 0, .4); put(K, monolith(9, 9.2, 7.4, 23, 5, (-.03, .03), Z, 'dung'), -8, 0, 3.8)
    for x, y, z, w, t in ((-2.4, 16.9, -1.9, 8.4, 2.2), (6.7, 12.3, .5, 9, 2), (-8.6, 6.7, 3.4, 7.6, 1.8)): put(K, slab(w, w * .8, t, x, ('sand', 'sandPale'), 9, 2, 'dung'), x, y, z, .3) # the perches
    streaks(K, [(-3.4, 17.4, 5), (-1, 17, 4), (5.4, 13, 4), (7.8, 12.8, 3.4), (-8.6, 8, 3), (-6.8, 7.8, 2.4)], 5)
    rocks(K, [(1, 7.2, 3.4), (9.5, 6, 2.6), (-11.5, 1, 2.6), (4.4, 7, 1.6), (11.4, -2, 3)], 31); ferns(K, [(2.8, 0, 7.4, 1.6), (-3.4, 0, 7.6, 1.4), (8, 0, 7.4, 1.5), (-10.6, 0, 6.6, 1.6)], 9); put(K, pine(7, 2.3, .28, 5), 9.6, above(K)(9.6, -2.6) - .3, -2.6)
@part(.35)
def ledgeW(K): # the rock balcony: low steps and plates towards the track, high only in two places so that the valley shows
    P, a = cliff(60, 15, 8, courses(8, 5, 41), 41, 3, 1, .12, 1.4, .09, rough=1, sky=lambda x: max(.8, (2.3 + 5.7 * max(0, ns(x * .085 + 3.1, 4)) * 1.9) * max(0, 1 - (abs(x) / 30.5) ** 6)), corner=.3); put(K, P, 0, 0, -.4)
    for i, (x, y, z, w, d, r) in enumerate([(-20, 2, 2.4, 9, 7, .2), (-9, 2.6, 1.2, 8, 7.5, -.4), (4, 2.2, 2.6, 10, 7, .1), (16, 2.4, 1.6, 9, 8, .5), (24, 1.7, 3, 6, 5, 0)]): put(K, slab(w, d, 1.2, i + 3.1, n=9, top='turf'), x, y, z, r, .04, (hsh(i, 41) - .5) * .12)
    rocks(K, [(-26, 5.4, 2.4), (-14.5, 6.4, 1.8), (-3, 6.6, 2.6, .6), (11, 6.6, 1.7), (20.6, 6, 2.4), (27.6, 3, 2)], 43); ferns(K, [(x, .1 if z > 6 else 2.4, z, 1.1 + .5 * hsh(i, 4)) for i, (x, z) in enumerate([(-22.5, 6.9), (-11, 6.9), (1, 7), (7.5, 6.8), (17.5, 6.9), (24.5, 6.4), (-15, .5), (10, 1)])], 44); put(K, pine(6.5, 7.7, .3, 5, lean=-1.6), -13.5, 3.4, -3.5)
@part(.35)
def shoulderE(K): # the layered shoulder, in three grassy steps
    for w, d, h, x, z, s in ((51, 23, 4.2, 0, 0, 51), (38, 15, 8.2, -3, -3.4, 52), (22, 9.5, 12, -6, -5, 53)): P, a = cliff(w, d, h, courses(h, 2 + s - 50, s), s, 3, 1, .16, 1.6, .08, rough=1.1, sky=lambda x, h=h, w=w, s=s: h * (.86 + .14 * hsh(int((x + 60) / 5), s)) * max(.1, 1 - (abs(2 * x / w)) ** 7), corner=.45); put(K, P, x, 0, z)
    rocks(K, [(-22, 9.6, 2.6), (-12, 10.4, 3.2, .6), (2, 10.6, 2.2), (13, 9.6, 3.4, .7), (22, 7, 2.6)], 54); rocks(K, [(8, 5.6, 2.6, .9), (17, 2, 2.2)], 55, sink=-1.5); ferns(K, [(x, y, z, 1.3 + .5 * hsh(x, 5)) for x, y, z in [(-17, 0, 10.6), (-5, 0, 10.9), (8, 0, 10.6), (18, 0, 9.6), (-15, 4, 6), (4, 4, 6.4), (12, 4, 6), (-10, 8, 1.4), (1, 8, 1.6)]], 56); put(K, pine(8, 5.2, .36, 6, lean=1.5), 2.6, 7.9, -4); put(K, pine(6, 6.9, .3, 5), -18, 4, -2)
@part(.25)
def twoRocks(K): # two standing rocks, one leaning to the other
    put(K, monolith(9.4, 13.4, 8.4, 61, 7, (.07, .01)), -5.4, 0, -.6, .15); put(K, monolith(8.4, 10.6, 7.6, 66, 6, (-.06, 0)), 5.6, 0, .6, -.2)
    rocks(K, [(.6, 3.6, 3, .7), (-9.6, 3, 2.2), (9.8, 2.4, 2), (1.6, -4.4, 3)], 63); ferns(K, [(-2.6, 0, 5, 1.5), (3.4, 0, 5.2, 1.3), (-8, 0, 5, 1.3), (8, 0, 5, 1.2), (-5, 12.2, 0, 1)], 64); put(K, pine(5.5, 3.3, .24, 4, lean=1), 5, 9.1, -1)
@part(.4)
def splitRock(K): # Split Rock: two crags and the cleft between them, through which the sky shows
    Z = ('sandDark', 'sand', 'sandPale', 'sand', 'sand'); ragged = lambda w, h, s, tilt: lambda x: h * (.74 + .26 * hsh(int((x + 60) / 4.2), s) + tilt * x / w) * max(.12, 1 - (abs(2 * x / w)) ** 5)
    P, a = cliff(31, 33, 27, courses(27, 9, 71, Z, .7), 71, 3.4, 1, .17, 2.4, .07, rough=1.3, sky=ragged(31, 28.5, 72, .22), corner=.4); put(K, P, -13.6, 0, -2); P, b = cliff(25, 30, 22, courses(22, 7, 73, Z, .7), 73, 3.4, 1, .17, 2.2, .08, rough=1.3, sky=ragged(25, 24, 74, -.25), corner=.4); put(K, P, 16.4, 0, -3)
    P, c = cliff(24, 12, 8, courses(8, 3, 75, Z), 75, 3, 1, .2, 1.4, .1, sky=ragged(24, 9, 76, 0)); put(K, P, -17, 0, 13.6); P, c = cliff(19, 10, 6, courses(6, 3, 77, Z), 77, 3, 1, .2, 1.3, .1, sky=ragged(19, 7, 78, 0)); put(K, P, 17.4, 0, 13)
    rocks(K, [(1.4, 11, 5, .8), (-3.4, 15.6, 3.6), (5.6, 16.6, 3.2), (-27, 10, 4), (26.4, 9, 4), (.6, 2, 4.6, 1), (9, 18, 2), (-9.6, 19.4, 2.4), (-24, 18.6, 2.6), (27, 16, 2)], 79)
    for i, (x, y, z, h) in enumerate([(-9, 23.5, -2, 9), (-15.6, 20, 1, 10), (-22.6, 14, -3, 9), (12.6, 18.6, -3, 9), (19.4, 15, -1, 9.5), (-20, 6.2, 12.6, 9), (-12.4, 5.6, 14, 7), (20.4, 4, 12, 9.6), (13.4, 4.4, 13.6, 6.5)]): put(K, pine(h, i * 1.9 + .4, h * .045, 6, lean=(hsh(i, 7) - .5) * 2), x, y, z)
    ferns(K, [(x, y, z, 1.4 + .6 * hsh(x, 5)) for x, y, z in [(-2, 0, 18.6), (3.4, 0, 19.6), (-7, 0, 19), (10.6, 0, 19.4), (-26, 0, 15), (-14.6, 7, 12), (-22, 6, 15), (22.6, 4.6, 13.6), (17, 5.4, 11), (25, 0, 17)]], 80)
@part(.3)
def bouldersS(K): # the fallen blocks of K1
    rocks(K, [(-13.4, 0, 6.2, 1), (-7, -1.6, 5.2, 1.3), (-1.4, .8, 7, 1.02), (5.8, -1.4, 5.6, 1.45), (11.6, .6, 6, .9), (15, 2.6, 2.8), (-9.8, 3.8, 2.8), (3, 4.4, 2.4), (8.6, 4.2, 2.8), (-16, 3.4, 2)], 91); ferns(K, [(x, 0, z, 1.5 + .5 * hsh(x, 5)) for x, z in [(-11.6, 4.9), (-5.6, 4.6), (.8, 5), (5.8, 4.9), (11, 4.6), (-15, 5), (13.6, -2.4), (2.4, -2)]], 92); put(K, pine(8, 9.2, .36, 6, lean=1.2), -4.4, 0, -3.4)

# ---------- the doors of the two forks ----------
@part(.35)
def bankOld(K): # first lap: the old bank over the eastern trail, ferns and trees on it
    P, y = mound(74, 14, 8.6, 101, 'earth', 'turf', 3, .24, .6, .1, .8); put(K, P); g = lambda x, v: max(0, y(x, v))
    for i, x in enumerate([-31, -25, -18, -11, -5, 2, 8, 15, 22, 28]): v = span(hsh(i, 101), -.35, .25); h = span(hsh(i, 102), 7.5, 13); put(K, pine(h, i * 2.3, h * .042, 6), x, g(x, v) - .3, v * 7)
    ferns(K, [(x, g(x, v) - .15, v * 6.9, 1.2 + .8 * hsh(x, 3)) for x, v in [((i - 13) * 2.6, .25 + .7 * hsh(i, 103)) for i in range(27)]], 104); rocks(K, [(-23, 6, 2.4), (-3, 6.5, 2), (12, 6.3, 2.8), (27, 5, 2)], 105, 'sand')
    for i, x in enumerate([-28, -14, -1, 6, 18]): put(K, root(0, 0, 0, pi / 2 + (hsh(i, 106) - .5) * 1.8, 5, .24, i + 107, -.5, .5), x, g(x, .35), 2.6)
def along(a): return -(a * .4 if a < pi / 2 else pi - (pi - a) * .4) # trunks of a slide lie along it: none sticks out towards the track
@part(.35)
def slideFork(K): # after the impact: the edge of the cliff lies over the western trail, with its pines
    P, y = mound(74, 16, 8.5, 111, 'earth', 'scree', 3, .3, .8, 0, .78); put(K, P); g = lambda x, v: max(0, y(x, v)); S = [(x, v, span(hsh(i, 112) ** 1.6, 1.6, 6.4)) for i, (x, v) in enumerate([((i - 16.5) * 2.05 + (hsh(i, 5) - .5) * 2, span(hsh(i, 113), -.5, .92)) for i in range(34)])]
    for i, (x, v, s) in enumerate(S): s = min(s, 2.4 + g(x, 0) * .55); put(K, block(s * 1.25, s * 1.05, s, i + 114, 7, ('sand', 'sandPale', 'sandDark')[i % 3], None), x, g(x, v) - s * .3, v * 6.6, hsh(i, 115) * TAU, (hsh(i, 116) - .5) * .9, (hsh(i, 117) - .5) * .9)
    for i, (x, v, a, l, t) in enumerate([(-24, .5, .5, 11, .2), (-13, .2, 2.5, 13, .5), (-2, .6, .2, 12, .12), (9, .1, 2.2, 14, .55), (20, .5, 2.9, 12, .25), (27, .4, 1, 9, .3)]):
        T = [(0, 0, 0, .55), (l * .5, l * .5 * t, 0, .45), (l, l * t, 0, .25)]; put(K, trunk(T, i + 118, 7) + limbs(T, 8, i + 119, 3.2, .16, 'bark', .3, .4), x, g(x, v) + .7, v * 6, along(a)); put(K, plate(1.9, i + 120, 10), x, g(x, v) + .7, v * 6, along(a) - pi / 2)
@part(.35)
def shutPass(K): # first lap, at the pass: a bank, boulders and a thicket
    P, y = mound(74, 12, 5.6, 131, 'clayOchre', 'turf', 3, .25, .7, 0, .8); put(K, P); g = lambda x, v: max(0, y(x, v)); rocks(K, [(x, 4.6 * v, s, .9) for x, v, s in [(-30, .3, 3), (-19, .7, 3.8), (-8, .3, 5.4), (3, .9, 3.2), (11, .2, 6), (21, .8, 3.6), (29, .2, 3.4)]], 132, 'sandPale')
    bushes(K, [(x, g(x, v) + .2, v * 5.6, span(hsh(i, 133), 1.5, 2.7)) for i, (x, v) in enumerate([((i - 11) * 2.9 + hsh(i, 134) * 1.5, span(hsh(i, 135), -.45, .55)) for i in range(23)])], 136)
    for i, x in enumerate([-26, -15, -4, 7, 16, 25]): h = span(hsh(i, 137), 5, 8.5); put(K, pine(h, i * 1.7 + 3, h * .05, 5, .35), x, g(x, -.2), -1.4)
    ferns(K, [((i - 9) * 3.7, g((i - 9) * 3.7, .8) - .1, 4.8, 1.2 + .6 * hsh(i, 138)) for i in range(19)], 139)
@part(.35)
def slidePass(K): # after the impact, at the pass: a slide of grey clay with trunks in it
    P, y = mound(74, 14, 10.5, 141, 'clayGrey', 'clayPale', 2.8, .34, .9, -.15, .86); put(K, P); g = lambda x, v: max(0, y(x, v))
    for i in range(26): x = (i - 12.5) * 2.7; v = span(hsh(i, 142), -.2, .9); s = span(hsh(i, 143), 1.4, 4.6); put(K, block(s * 1.5, s * .8, s, i + 144, 6, ('clayGrey', 'clayPale', 'clayDark', 'clayOchre')[i % 4], None), x, g(x, v) - s * .25, v * 6.4, hsh(i, 145) * TAU, (hsh(i, 146) - .5) * .7, (hsh(i, 147) - .5) * .7)
    for i, (x, v, a, l, t) in enumerate([(-27, .5, .3, 10, .3), (-17, .3, 2.6, 12, .6), (-6, .7, .6, 13, .2), (5, .2, 2.1, 13, .75), (14, .6, 2.8, 12, .3), (24, .5, .9, 9, .5)]): T = [(-2, -2 * t, 0, .5), (l * .5, l * .5 * t, 0, .42), (l, l * t, 0, .2)]; put(K, trunk(T, i + 148, 7, 'barkGrey') + limbs(T, 7, i + 149, 3, .15, 'barkGrey', .35, .4), x, g(x, v), v * 5.4, along(a))
    dangling(K, [(x, g(x, 0) - .4, 1.5) for x in range(-30, 31, 3)], 9, 150, 3)

# ---------- Z01, the forest ----------
@part(.3)
def leaner(K): # the dead giant over the track, from a rock on the left to the fork of another: nothing under 11 m for |z| < 16
    put(K, monolith(10.6, 11.8, 9, 161, 6, (0, -.03), ('sandDark', 'sand', 'sandDark'), 'moss'), 0, 0, -21.6)
    T = [(.4, 13, -25.4, 2.05), (0, 14, -18, 1.75), (.4, 16.6, -4, 1.45), (-.2, 19.2, 10, 1.15), (.2, 21.6, 22.4, .85), (.3, 22.9, 26.6, .5)]; put(K, trunk(T, 162, 11, 'barkGrey', moss='moss', hollow=(2, 0))); put(K, limbs(T, 9, 163, 4.6, .36, 'barkGrey', .45, .5, side=pi / 2)); put(K, plate(3.3, 164, 15, 'earthDark', long=1.35), .4, 12.9, -25.8, pi)
    F = [(0, -2, 22.6, 2.1), (0, 8, 22.6, 1.55), (.2, 19.4, 22.3, 1.35)]; put(K, trunk(F, 165, 10, 'bark', ends=(0, 0))); foot(K, 0, 22.6, 1.9, 166, 7, 2.6)
    for s, h in ((1, 25.5), (-1, 23.6)): T2 = [(.1 * s, 18.6, 22.3, 1), (1.7 * s, 21, 22.4, .85), (2.3 * s, h, 23.2, .5)]; put(K, trunk(T2, 167 + s, 8, 'bark', ends=(0, 1))); put(K, limbs(T2, 4, 168 + s, 3.4, .25, 'bark', .5, .5))
    for i in range(less(12, 5)): t = span(hsh(i, 169), .12, .9); z = mix(-20, 20, t); y = mix(13.4, 20.6, t); m = span(hsh(i, 170), 1, 2.3); put(K, trunk([(.9, y, z, .05), (1.2, y - m * .5, z + .2, .07), (1.1, y - m, z, .02)], i, 3, 'moss', ends=(0, 0), smooth=1)) # moss in strings, over 11 m
    ferns(K, [(4.4, 0, -18, 1.8), (-4.2, 0, -17.6, 1.5), (4.8, 0, -23, 1.7), (1.4, 11.4, -18.6, 1.3), (-2, 11.4, -19, 1.2), (2.6, 0, 19.4, 1.5), (-3, 0, 20, 1.6), (3.2, 0, 24, 1.5), (.2, 15.6, -13, .9), (.2, 17.6, 0, .8)], 171); rocks(K, [(5.4, -20.6, 2.6), (-5.4, -22, 2.8)], 172, 'sandDark', 'moss')
@part(.25)
def spring(K): # the head of the brook: water over a mossy ledge into a pool
    Z = ('sandDark', 'sand', 'sandDark'); P, a = cliff(23, 11, 9, courses(9, 5, 181, Z), 181, 2.3, 1, .1, 1.2, .1, rough=1, cap='moss', shelf='moss', sky=lambda x: 9 * (.85 + .15 * hsh(int((x + 40) / 3), 181)) * max(.2, 1 - abs(x / 11.8) ** 5) - 2 * max(0, 1 - abs(x - .6) / 2.2), corner=.4); put(K, P, 0, 0, -2.6)
    put(K, [('fall', solid([[(-.9 + .1 * k, 7, -.4), (1.9 - .1 * k, 7, -.4), (1.9, 7, .2 + .2 * k), (-.9, 7, .2 + .2 * k)] if k == 0 else [(-1.1 - .15 * k, 7 - 2.25 * k, 1.6 + .25 * k), (2.1 + .15 * k, 7 - 2.25 * k, 1.6 + .25 * k), (1.9 + .15 * k, 7.1 - 2.25 * k, 2.1 + .3 * k), (-.9 - .15 * k, 7.1 - 2.25 * k, 2.1 + .3 * k)] for k in range(4)], 0))])
    m = less(14, 8); O = [(cos(i / m * TAU) * 6.2 * span(hsh(i, 182), .85, 1.1) + .5, sin(i / m * TAU) * 2.7 * span(hsh(i, 182), .85, 1.1) + 4.7) for i in range(m)]; put(K, [('pool', ngon([(x, .3, z) for x, z in O], 1))]); put(K, skin([[(x * 1.22 - .1, -1.5, 4.7 + (z - 4.7) * 1.25) for x, z in O], [(x * 1.14, .4, 4.7 + (z - 4.7) * 1.16) for x, z in O], [(x, .1, z) for x, z in O]], ['moss', 'moss']))
    rocks(K, [(x, z, 1.1 + 1.5 * hsh(x, 183), .7) for x, z in [(-6.4, 3.6), (-4.8, 6.6), (-1, 7.5), (3.4, 7.3), (6.6, 6), (7.2, 3.4), (-2.9, 2.7), (4, 2.5), (-9.4, 4.4), (10, 4)]], 184, 'sandDark', 'moss'); ferns(K, [(x, y, z, 1 + .7 * hsh(x, 185)) for x, y, z in [(-7.6, 0, 6), (8.4, 0, 6.4), (-10, 0, 2.6), (10.6, 0, 2), (-5.4, 7.6, 1), (5, 8, .8), (-8, 6.2, 0), (8, 6.6, 0), (-3.4, 4.2, 2.6), (3.8, 4.6, 2.6)]], 186)
def giant(K, l, r, seed, zone, moss, hollow, high=1): # a fallen giant along x, its root plate on the left
    T = [(-l / 2 + 2.2, r[0] * .9, 0, r[0]), (-l * .25, r[0] * .78, .5, r[0] * .86), (0, mix(*r, .5) * .8, -.3, mix(*r, .45)), (l * .28, mix(*r, .8) * .8, .3, mix(*r, .8)), (l / 2 - 2, r[1] * .8, -.2, r[1])]; put(K, trunk(T, seed, 14, zone, hollow=hollow, moss=moss, lob=.1, smooth=3)); put(K, plate(r[0] * high, seed + 1, 18, 'earthDark', 'rootwood', .26, 1.22), -l / 2 + 2, r[0] * .95, 0, -pi / 2); return T
@part(.35)
def fallen(K): # the fallen giant, 66 m, hollow, moss and young ferns on its back
    T = giant(K, 63, (3.3, 1.9), 191, 'bark', 'moss', (0, 4)); put(K, limbs(T, 7, 192, 6, .55, 'bark', .5, .45, side=1.2)); ferns(K, [(x, span((x + 32) / 64, 6, 3.3) - .35 * abs(z), z, .8 + .8 * hsh(i, 193)) for i, (x, z) in enumerate([(-26 + i * 3.1, (hsh(i, 194) - .5) * 1.7) for i in range(18)])], 195); ferns(K, [(-28 + i * 4.4, 0, 3.5 + hsh(i, 196), 1.3 + .6 * hsh(i, 197)) for i in range(14)], 198)
    put(K, trunk([(8, 1, 2.6, .5), (11, 2.6, 3.9, .45), (16, .5, 4.2, .2)], 199, 7)); [put(K, [('fungus', turned([(.05, 0), (.7, .12), (.6, .28), (0, .34)], 7))], -19 + i * 5.3, 2.4 + hsh(i, 9), 3 - i * .15, 0, .5) for i in range(7)]
def nest(seed, r=2.3): # the nest of a duckbill: a bowl of mud and leaves, the eggs in a ring
    def f(K):
        n = less(13, 8); O = lambda q, y, j: [(cos(i / n * TAU) * r * q * span(hsh(seed, i), .9, 1.1), y * span(hsh(seed, i, j), .85, 1.15), sin(i / n * TAU) * r * q * span(hsh(seed, i), .9, 1.1)) for i in range(n)]
        put(K, skin([O(1.3, -1.6, 0), O(1.22, .02, 0), O(.98, .8, 1), O(.78, 1.12, 2), O(.62, .95, 3), O(.5, .62, 4)], ['mud', 'mud', 'litter', 'litter', 'mud'], (None, 'litter')))
        for i in range(less(11, 6)): a = i * 2.4; q = r * .44 * sqrt((i + .6) / 11); K('egg', ball(.24, (1, 1.35, 1), (cos(a) * q, .82, sin(a) * q), sub=1))
        for i in range(less(9, 4)): a = hsh(seed, i, 7) * TAU; q = r * .85; put(K, trunk([(0, 0, 0, .05), (.7, .12, .1, .05), (1.4, -.05, 0, .02)], i, 3, 'rootwood', ends=(0, 0), smooth=1), cos(a) * q, .95, sin(a) * q, a + 1.7)
        ferns(K, [(cos(a) * r * 1.35, 0, sin(a) * r * 1.35, .8) for a in (seed, seed + 2.2, seed + 3.9)], seed)
    return f
for i, s in enumerate((3.3, 7.1, 12.7)): PARTS['nest' + str(i + 1)] = nest(s, (2.3, 2.6, 2)[i]); FAR['nest' + str(i + 1)] = .2

# ---------- Z02, the delta ----------
def willow(h, seed): # leaning over the water, its branches in curtains
    b = (hsh(seed) - .5) * h * .5; P = [(0, -1, 0, h * .07), (b * .3, h * .3, .3, h * .055), (b, h * .62, 1, h * .04)]; B = trunk(P, seed, 7, 'bark', ends=(0, 0))
    for i in range(5):
        a = i * 1.26 + seed; q = h * .27 if i else 0; c = (b + cos(a) * q, h * (.72 + .1 * hsh(seed, i)), 1 + sin(a) * q); B += trunk([(b, h * .58, 1, h * .025), (*c, h * .012)], seed + i, 4, 'bark', ends=(0, 0), smooth=1) + puff(*c, h * .24, h * .2, seed + i, 8, 'willow', .2)
        for j in range(less(7, 4)): w = j * .9 + i; r = h * .2; X, Z = c[0] + cos(w) * r, c[2] + sin(w) * r; m = h * span(hsh(seed, i, j), .25, .48); B.append(('willowDark' if j % 3 == 0 else 'willow', ngon([(X - sin(w) * h * .07, c[1] + .1, Z + cos(w) * h * .07), (X + sin(w) * h * .07, c[1] + .1, Z - cos(w) * h * .07), (X + cos(w) * h * .05 + sin(w) * h * .03, c[1] - m, Z + sin(w) * h * .05), (X + cos(w) * h * .05 - sin(w) * h * .03, c[1] - m * .8, Z + sin(w) * h * .05)])))
    return B
@part(.35)
def levee(K): # a levee of silt with its willows
    P, y = mound(90, 12, 3.2, 201, 'silt', 'meadow', 3.6, .25, .6, 0, .84, .4); put(K, P); g = lambda x, v: max(0, y(x, v))
    for i, x in enumerate([-37, -25, -13, -2, 10, 23, 36]): put(K, willow(span(hsh(i, 202), 6, 8.6), i * 1.9 + .7), x, g(x, -.1) - .2, -.6)
    for i in range(34): x = (i - 16.5) * 2.55; v = span(hsh(i, 203), .55, .95); put(K, tuft(x, g(x, v) - .1, v * 5.7, .8, span(hsh(i, 204), 1.3, 2.4), i, 10))
    put(K, trunk([(-9, .5, 5.2, .45), (-4, .8, 4.6, .4), (2, 1.6, 4.9, .2)], 205, 7, 'drift')); ferns(K, [((i - 5.5) * 7, g((i - 5.5) * 7, .3), 1.6, 1.3) for i in range(12)], 206)
@part(.25)
def penRock(K): # a gravel bar and the trunk that ran aground on it
    P, y = mound(26, 14, 1.5, 211, 'silt', 'gravel', 2.2, .3, .9, 0, .5, .6); put(K, P); T = [(-8, 1.5, 1.5, .95), (-2, 2.1, .6, .8), (5, 2.5, -.4, .62), (10.6, 4.2, -1, .3)]; put(K, trunk(T, 212, 9, 'drift')); put(K, limbs(T, 7, 213, 4.2, .25, 'drift', .35, .4, side=1)); put(K, plate(2.9, 214, 14, 'silt', 'driftDark', .22, 1.2), -8.4, 1.7, 1.6, -pi / 2 + .15)
    rocks(K, [(x, z, .8 + hsh(x, 215), .6) for x, z in [(-4, 4.4), (1, 4.8), (4.6, 3.6), (8, 2.6), (-9.6, -3), (0, -3.6), (6, -4)]], 216, 'sandPale', None); [put(K, tuft(x, .3, z, .7, 1.6, x)) for x, z in [(-11, 2.6), (-10, 4), (9.8, 3), (11, 1), (2, -5)]]
@part(.35)
def driftPile(K): # the mountain of driftwood
    P, y = mound(54, 16, 4.6, 221, 'silt', 'silt', 4, .2, .8, 0, .5, .6); put(K, P); heap(K, 56, 18, 8.4, 120, 222); [put(K, plate(r, i + 223, 12, 'silt', 'driftDark', .22, 1.25), x, r * .8 + h, z, a) for i, (x, h, z, r, a) in enumerate([(-15, .6, 5.4, 2.3, .3), (6, 1.6, 5.6, 2.8, -.4), (20, 0, 4, 2, .7)])]
    for i, (x, a, l) in enumerate([(-20, 1.1, 9), (-4, 1.35, 10), (11, 1.9, 11), (19, 1.2, 7)]): T = [(0, 0, 0, .55), (cos(a) * l * .5, sin(a) * l * .5, 1, .42), (cos(a) * l, sin(a) * l, 1.4, .2)]; put(K, trunk(T, i + 226, 7, 'driftPale') + limbs(T, 5, i + 227, 2.4, .14, 'driftPale', .4, .5), x, 1, .5)
def topwood(K, rim, L, seed, h=(7, 11)): # pines on the rim of a cliff: shares of its front, metres behind the edge
    y = above(K)
    for i, (k, b) in enumerate(L): p = front(rim, k); q = span(hsh(seed, i), *h); put(K, pine(q, seed + i * 1.7, q * .042, 6), p[0], y(p[0], p[2] - b, p[1]) - .3, p[2] - b)
def rimferns(K, rim, n, seed, b=.9): y = above(K); ferns(K, [(p[0], y(p[0], p[2] - b, p[1]) - .1, p[2] - b, 1.1 + .9 * hsh(seed, i, 1)) for i, p in ((i, front(rim, (i + .5) / n)) for i in range(less(n, 3)))], seed)
@part(.4)
def bluff(K): # the first bluff, pale clay
    P, rim = cliff(70, 24, 19, bedded(19, ['clayPale', 'clayGrey', 'clayPale', 'clayOchre', 'clayPale', 'clayGrey', 'clayPale'], 231, 'sandPale', .9), 231, 2.5, 0, .2, 3, .06, 1.6); put(K, P); topwood(K, rim, [(.3, 3), (.42, 4), (.55, 2.6), (.66, 4)], 232, (6, 9)); rimferns(K, rim, 9, 233); rocks(K, [(x, z, 1.4 + 1.8 * hsh(x, 234), .7) for x, z in [(-24, 9), (-13, 10.4), (-4, 10.6), (7, 10.8), (16, 10), (26, 9)]], 235, 'clayPale', None); dangling(K, rim, 9, 236, 3)

# ---------- Z03, the cliffs ----------
def bones(l, seed, curl=.5, kind=0): # the skeleton of an old animal, flat against a bed, l long, its head on the right, standing out of the plane z = 0. kind: 0 duckbill, 1 horned, 2 spine and ribs alone
    B = []; n = less(26, 14); h = l * .11; S = []
    for i in range(n + 1): t = i / n; S.append(Vector((l * (t - .5), h * (.55 + 1.1 * sin(t * pi) ** 1.2 * (1 - .2 * t)) + l * curl * .1 * max(0, t - .7) ** 2 * 14 + l * curl * .05 * max(0, .25 - t) * 4, .22)))
    for i, (a, b) in enumerate(zip(S, S[1:])):
        t = (i + .5) / n; r = l * .012 * (.45 + 1.1 * sin(min(1, t * 1.15) * pi) ** .8) + .05; d = (b - a).normalized(); c = (a + b) / 2; B.append(('bone', bar(tuple(c - d * (b - a).length * .36), tuple(c + d * (b - a).length * .36), r * 2, r * 2.4, 3))); u = Vector((-d.y, d.x, 0)); B.append(('bone', bar(tuple(c), tuple(c + u * r * 3.6), r * .7, r, 2, w2=r * .5)))
        if .36 < t < .74 and i % (2 if london.LOW else 1) == 0: m = l * .17 * sin((t - .3) / .5 * pi) ** .5; B.append(('bone', hose([tuple(c), tuple(c + Vector((-.25 * m, -.35 * m, .22))), tuple(c + Vector((-.42 * m, -.75 * m, .12))), tuple(c + Vector((-.3 * m, -1.02 * m, -.05)))], [r * .5, r * .55, r * .45, r * .25], 4, 2)))
    def limb(p, *Q): P = [Vector(p)]; [P.append(P[-1] + Vector((x * l, y * l, 0))) for x, y in Q]; [B.extend([('bone', rod(tuple(a), tuple(b), l * .011, l * .009, 6)), ('bone', ball(l * .018, (1, 1, .8), tuple(b), sub=1))]) for a, b in zip(P, P[1:])]; B.extend(('bone', bar(tuple(P[-1]), tuple(P[-1] + Vector((l * .05 * q, -l * .012 * (2 - abs(q - 2)), 0))), l * .009, 0, 2, w2=l * .004)) for q in (1, 2, 3))
    hip, arm, head = S[int(n * .36)], S[int(n * .74)], S[-1]
    if kind < 2: limb(hip, (.05, -.11), (-.07, -.09), (.05, -.04)); limb(hip + Vector((.02 * l, 0, -.1)), (-.03, -.12), (.07, -.07), (.04, -.05)); limb(arm, (.03, -.08), (.05, -.05)); B.append(('bone', bar(tuple(hip + Vector((-.06 * l, .02 * l, 0))), tuple(hip + Vector((.07 * l, .01 * l, 0))), l * .022, l * .035, 3)))
    k = l * .075; X, Y = head.x, head.y
    if kind == 1: O = [(-.9, -.1), (-1.5, .9), (-1.1, 1.6), (-.3, 1.5), (0, .7), (.9, .35), (1.7, -.35), (1.55, -.75), (.6, -.55)]
    else: O = [(-.3, -.2), (-.35, .5), (.2, .75), (.9, .45), (1.9, .1), (2.3, -.25), (2.1, -.45), (.9, -.3)]
    B.append(('bone', extrude('z', [(X + a * k, Y + b * k) for a, b in O], .05, .4, 2))); B.append(('bone', extrude('z', [(X + a * k, Y + b * k) for a, b in [(0, -.5), (.1, -.25), (1.9, -.75), (1.8, -1), (.5, -.85)]], .05, .32, 2))); B.append(('hole', extrude('z', disc(k * .2, X + .35 * k, Y + .25 * k, 6), .3, .42, 2)))
    if kind == 1: B += [('bone', rod((X + a * k, Y + b * k, .25), (X + (a + .9) * k, Y + (b + 1.1) * k, .5), k * .17, .02, 5)) for a, b in ((-.1, .6), (.15, .55))] + [('bone', rod((X + 1.2 * k, Y + .2 * k, .25), (X + 1.45 * k, Y + .7 * k, .35), k * .13, .02, 5))]
    return B
for i, (l, c, k) in enumerate(((17, .6, 0), (13, .2, 1), (20, 1.1, 2))): # alone, with the plate of rock they come out of
    def f(K, l=l, c=c, k=k): put(K, bones(l, k, c, k)); n = less(18, 10); O = [(cos(j / n * TAU) * l * .6 * span(hsh(j, k), .88, 1.08) + l * .04, sin(j / n * TAU) * l * .2 * span(hsh(j, k), .85, 1.1) + l * .13, 0) for j in range(n)]; put(K, skin([[(x * 1.08, l * .13 + (y - l * .13) * 1.15, -1.2) for x, y, _ in O], [(x, y, .02 + .1 * hsh(j, 3)) for j, (x, y, _) in enumerate(O)], [(x * .8, l * .13 + (y - l * .13) * .8, 0) for x, y, _ in O]], ['clayGrey', 'clayDark'], (None, 'clayDark')))
    PARTS['skeleton' + str(i + 1)] = f; FAR['skeleton' + str(i + 1)] = .15
def inset(K, parts, rim, x, y, l, back=.25): # lays a skeleton in the face of a cliff already in K: as far out as the face stands behind it
    pts = [v.co for L in K.z.values() for b in L for v in b.verts if abs(v.co.x - x) < l * .45 and y - 1 < v.co.z < y + l * .32 and v.co.y < 0]; z = sorted(-p.y for p in pts)[int(len(pts) * .82)] if pts else 0; n = less(16, 9); O = [(cos(j / n * TAU) * l * .62 * span(hsh(j, l), .84, 1.1), sin(j / n * TAU) * l * .17 * span(hsh(j, l), .8, 1.15) + l * .1) for j in range(n)]; put(K, parts + skin([[(a * 1.07, l * .1 + (b - l * .1) * 1.15, -3.5) for a, b in O], [(a, b, .05) for a, b in O]], ['clayDark'], (None, 'clayDark')), x, y, z - back, 0, -.1)
@part(.4)
def stepCliff(K): # the first step: grey and ochre, two terraces
    P, rim = cliff(60, 24, 13, bedded(13, ['clayGrey', 'clayOchre', 'clayGrey', 'clayRust', 'clayPale'], 241, 'sand', 1), 241, 2.4, 0, .16, 2, .07, 1.5, cap='clayPale'); put(K, P); P, rim2 = cliff(50, 15, 24, bedded(24, ['clayGrey', 'clayGrey', 'clayOchre', 'clayGrey', 'clayOchre', 'clayPale', 'clayRust', 'clayGrey'], 242, 'sand', 1.1), 242, 2.4, 0, .1, 1.8, .08, 1.2); put(K, P, -2, 0, -4.4)
    rim2 = [(x - 2, y, z - 4.4) for x, y, z in rim2]; topwood(K, rim2, [(.3, 2.4), (.44, 3.4), (.68, 2.6)], 243, (6, 9)); rimferns(K, rim2, 7, 244); dangling(K, rim2, 9, 245, 4); rocks(K, [(x, z, 1.5 + 2 * hsh(x, 246), .75) for x, z in [(-23, 9.4), (-14, 10.8), (-3, 11), (9, 10.9), (18, 10), (25, 8.4)]], 247, 'sand', None)
@part(.45)
def greyWall(K): # the grey wall: eleven bands, 48 m, roots hanging from the top, two old skeletons in its beds
    Z = ['clayGrey', 'clayPale', 'clayGrey', 'clayOchre', 'clayGrey', 'clayDark', 'clayPale', 'clayGrey', 'clayRust', 'clayGrey', 'clayPale']; P, rim = cliff(100, 40, 48, bedded(48, Z, 251, 'sandPale', 1.3, 1.3), 251, 2.7, 0, .17, 4, .035, 2, dip=.012, sky=lambda x: 48 * (.93 + .07 * hsh(int((x + 80) / 9), 251)) * (1 - .62 * max(0, abs(x) / 50 - .62) / .38)); put(K, P)
    inset(K, bones(18, 1, .6, 0), rim, 9, 10.4, 18); inset(K, bones(15, 2, .2, 1), rim, -20, 21.6, 15)
    topwood(K, rim, [(.24, 3), (.34, 5), (.43, 2.6), (.5, 5), (.58, 3), (.7, 4)], 252, (8, 12)); rimferns(K, rim, 12, 253); dangling(K, rim, 22, 254, 7, r=.24); rocks(K, [(x, z, 2 + 3.4 * hsh(x, 255) ** 2, .8) for x, z in [(-41, 13), (-33, 17), (-24, 18.4), (-15, 18), (-6, 19), (4, 18.6), (15, 18.8), (24, 18), (34, 16.6), (42, 12)]], 256, 'sandPale', None)
@part(.3)
def hoodoos(K): # seven hoodoos, dark caps
    P, y = mound(34, 20, 3.4, 261, 'clayGrey', 'clayPale', 2.6, .3, .9, 0, .6, .6); put(K, P)
    for i, (x, z, h, r) in enumerate([(-12.4, 1, 13, 1.9), (-7.6, -4, 18.6, 2.3), (-3.4, 3.4, 11, 1.7), (1.4, -2.2, 20.4, 2.6), (6.4, 2.8, 14.6, 2), (10, -4, 16.4, 2.1), (13.4, 2, 8.6, 1.6)]): put(K, column(h - 1.7, r, i + 262, [(.08, 'clayGrey', 1.45), (.2, 'clayGrey', 1.16), (.3, 'clayOchre', .98), (.33, 'sandPale', 1), (.52, 'clayGrey', .82), (.6, 'clayRust', .72), (.63, 'sandPale', .76), (.84, 'clayPale', .6), (1, 'clayGrey', .44)], 9, (r * .95, 1.9, 'sandDark')), x, 0, z)
    rocks(K, [(-10, 6, 1.8), (-1, 7.6, 2.4), (4, 6.8, 1.5), (9.6, 6.6, 2), (-15, -2, 2)], 270, 'sandDark', None)
@part(.4)
def nestLedges(K): # the nesting ledges: hard shelves that stand far out, whitened, twigs on them
    Z = ['clayGrey', 'clayPale', 'clayOchre', 'clayGrey', 'clayPale', 'clayGrey', 'clayOchre', 'clayPale']; B = []; y = 0
    for i, z in enumerate(Z): h = 42 / 8 * span(hsh(i, 271), .8, 1.2); y += h; B += [(y - 1.3, z, -.4, 0), (y, 'sand', 2.2 if i < 7 else 1, 1)]
    k = 42 / y; B = [(a * k, *b) for a, *b in B]; P, rim = cliff(76, 30, 42, B, 271, 2.6, 0, .17, 3, .045, 1.4, rough=1.3, cap='turf', shelf='dung', sky=lambda x: 42 * (.92 + .08 * hsh(int((x + 80) / 8), 271)) * (1 - .6 * max(0, abs(x) / 38 - .6) / .4)); put(K, P)
    streaks(K, [((hsh(i, 272) - .5) * 62 * (1 - .4 * (i % 7) / 7), 42 * (i % 7 + .96) / 8, span(hsh(i, 276), 1.5, 4)) for i in range(less(44, 14))], 6)
    topwood(K, rim, [(.3, 3), (.45, 3), (.62, 4)], 273, (7, 10)); rimferns(K, rim, 9, 274); rocks(K, [(x, z, 1.8 + 2.6 * hsh(x, 275), .8) for x, z in [(-29, 11), (-19, 13.4), (-8, 14), (3, 13.8), (15, 13.6), (27, 11.4)]], 276, 'sand', None)
def great(K, L, W, H, Z, seed, step, bonesAt=()): # a great cliff seen from afar: a high wall, a lower shoulder on each side
    P, rim = cliff(L * .78, W * .8, H, bedded(H, Z, seed, 'sandPale', 1.8, 1.7), seed, step, 0, .2, 6, .025, 2.6, sky=lambda x: H * (.9 + .1 * hsh(int((x + 120) / 13), seed)) * (1 - .55 * max(0, abs(x) / (L * .39) - .6) / .4)); put(K, P, -L * .03, 0, -W * .08)
    for s, h, w in ((-1, .55, .42), (1, .42, .5)): P, r2 = cliff(L * w, W * .62, H * h, bedded(H * h, Z[:max(4, len(Z) // 2)], seed, 'sandPale', 1.6, 1.5), seed + s + 3, step, 0, .24, 4, .04, 2.2); put(K, P, s * L * (.5 - w / 2), 0, W * .17); topwood(K, [(x + s * L * (.5 - w / 2), y, z + W * .17) for x, y, z in r2], [(.3, 3), (.5, 4), (.7, 3)], seed + s, (8, 12))
    rim = [(x - L * .03, y, z - W * .08) for x, y, z in rim]; topwood(K, rim, [(.2 + i * .067, 3 + 3 * hsh(i, seed)) for i in range(10)], seed + 7, (9, 14)); dangling(K, rim, 12, seed + 8, 7, r=.3); [inset(K, bones(l, k, c, k), rim, x, y, l) for x, y, l, c, k in bonesAt]; rocks(K, [((i - 5.5) * L / 12.5, W * (.4 + .07 * hsh(i, seed)), 2.4 + 4 * hsh(i, seed, 2) ** 2, .8) for i in range(12)], seed + 9, 'sandPale', None)
@part(.6)
def greatCliff(K): great(K, 140, 54, 55, ['clayGrey', 'clayPale', 'clayGrey', 'clayOchre', 'clayGrey', 'clayDark', 'clayPale', 'clayRust', 'clayGrey', 'clayPale'], 281, 3.8)
@part(.5)
def cliffPass(K): great(K, 150, 46, 38, ['clayGrey', 'clayOchre', 'clayPale', 'clayGrey', 'clayDark', 'clayPale', 'clayGrey', 'clayOchre'], 291, 3.4, [(-4, 11, 22, .5, 0)])
@part(.35)
def scree(K): # the cone of scree of the pass
    P, y = mound(60, 34, 10.5, 301, 'scree', 'scree', 3.2, .3, 1, -.25, .5, .7); put(K, P); g = lambda x, v: max(0, y(x, v)); P, rim = cliff(26, 9, 12.5, bedded(12.5, ['clayGrey', 'clayPale', 'clayOchre', 'clayPale'], 302, 'sandPale', 1), 302, 2.6, 0, .14, 1.4, .1); put(K, P, -3, 0, -9.6)
    for i in range(40): x = (hsh(i, 303) - .5) * 54; v = span(hsh(i, 304) ** .6, -.3, .95); s = span(hsh(i, 305) ** 2.4, 1, 4.6); put(K, block(s * 1.2, s, s, i + 306, 6, ('clayPale', 'sandPale', 'sand', 'clayGrey')[i % 4], None), x, g(x, v) - s * .3, v * 15.6, hsh(i, 7) * TAU, (hsh(i, 8) - .5) * .8, (hsh(i, 9) - .5) * .8)
    topwood(K, [(x - 3, y, z - 9.6) for x, y, z in rim], [(.35, 2), (.62, 2)], 307, (5, 7)); ferns(K, [((hsh(i, 308) - .5) * 50, g((hsh(i, 308) - .5) * 50, .9) - .1, 14, 1.3) for i in range(9)], 309)

# ---------- Z04, the torn river ----------
SOIL = lambda H, s: [(H * .2, 'earthRed', .3, 0), (H * .27, 'sandPale', .9, 1), (H * .46, 'earthRed', 0, 0), (H * .55, 'earth', .2, 0), (H * .63, 'sand', .8, 1), (H * .87, 'earthRed', 0, 0), (H, 'earthDark', .5, 0)] # red earth between two beds of stone, black soil on top
def headdown(K, rim, L, seed, zone='bark'): # trees hanging head down from a torn edge: [share of the front, length, sideways]
    for i, (k, l, o) in enumerate(L): p = front(rim, k); T = [(0, .3, -1.2, .55), (o * .2, -l * .25, 1.7, .5), (o * .6, -l * .62, 2.6, .38), (o, -l, 3.2, .18)]; put(K, trunk(T, seed + i, 7, zone, ends=(0, 1)) + limbs(T, 8, seed + i, 3, .15, zone, .35, .6), *p); put(K, plate(2, seed + i + 9, 12), p[0], p[1] + .6, p[2] - .8, 0, -.7)
@part(.4)
def scar(K): # the bank torn open: red earth, hanging roots, trees head down
    P, rim = cliff(74, 26, 24, SOIL(24, 0), 311, 2.4, 0, .13, 5, .045, 1.9, rough=1.6, sky=lambda x: 24 * (.9 + .1 * hsh(int((x + 80) / 7), 311)) * (1 - .6 * max(0, abs(x) / 37 - .6) / .4)); put(K, P); dangling(K, rim, 30, 312, 6, r=.22); headdown(K, rim, [(.26, 13, 2), (.45, 15, -2), (.6, 11, 1.5), (.74, 12, -1)], 313)
    topwood(K, rim, [(.33, 4), (.52, 5), (.68, 4)], 317, (7, 10)); rocks(K, [(x, z, 1.8 + 3 * hsh(x, 318), .8) for x, z in [(-28, 9), (-19, 10.2), (-9, 10.6), (0, 10.6), (10, 10.4), (20, 10), (29, 8)]], 319, 'sand', None); [put(K, block(3.4, 1.4, 2.8, i + 320, 6, 'earthDark', 'turf', .7), x, h, z, i, .3, .2) for i, (x, h, z) in enumerate([(-14, .1, 10), (5, .1, 10.4), (16, 2.6, 9.4), (-24, 3, 8)])]
@part(.25)
def rootWheel(K): # the root plate of a giant, a wheel 15 m high that faces the track
    put(K, plate(6, 331, 24, deep=.24, long=1.28), 0, 7.2, 1.4); T = [(0, 7, .8, 2.5), (.4, 5.8, -3, 2), (.6, 4.6, -6.6, 1.8)]; put(K, trunk(T, 332, 11, 'bark', ends=(0, 1))); P, y = mound(18, 8, 2, 333, 'earthRed', 'earthDark', 2, .35, .9, 0, .9, .5); put(K, P, 0, 0, .3); rocks(K, [(-5.6, 3.2, 1.8), (4.6, 3.6, 2.2), (.6, 3.9, 1.2), (7.6, 1.6, 1.4)], 334, 'sand', None); dangling(K, [(x, 7 - .1 * x * x, 2.9) for x in range(-4, 5)], 8, 335, 3.4)
@part(.35)
def fallenSlope(K): # its neighbour, flat on the slope, bark torn off
    T = giant(K, 51, (3.1, 1.3), 341, 'bark', None, (0, 0)); put(K, limbs(T, 14, 342, 6.5, .5, 'bark', .3, .5)); put(K, trunk([(-14, 5, .6, .9), (-6, 5.1, .9, .95), (2, 4, .6, .8)], 343, 8, 'heart', ends=(2, 2), lob=.2)); [put(K, block(s * 1.6, s * .7, s, i + 344, 6, 'earthRed', 'turf', .75), x, -.2, z, i * 1.3) for i, (x, z, s) in enumerate([(-20, 3.4, 2), (-11, 3.9, 1.6), (4, 3, 2), (15, 2.8, 1.5)])]
@part(.4)
def cutBank(K): # the bank of the dead channel, freshly cut
    P, rim = cliff(88, 18, 17, SOIL(17, 1), 351, 2.5, 0, .1, 3, .05, 1.5, rough=1.3, sky=lambda x: 17 * (.88 + .12 * hsh(int((x + 80) / 6), 351)) * (1 - .55 * max(0, abs(x) / 44 - .66) / .34)); put(K, P); dangling(K, rim, 28, 352, 4.5, r=.18); headdown(K, rim, [(.3, 10, 2), (.56, 11, -2), (.78, 9, 1)], 353); topwood(K, rim, [(.2, 3), (.42, 4), (.66, 4)], 354, (7, 10)); rimferns(K, rim, 9, 355)
    for i in range(9): x = (i - 4) * 8.6; put(K, block(span(hsh(i, 356), 2.4, 4.6), 1.7, 2.6, i + 357, 6, 'earthRed' if i % 2 else 'earthDark', 'turf', .7), x, -.3, 7.6, i, .2, .25 * (hsh(i, 3) - .5))
@part(.3)
def raft(K): # a raft of trees on the brown water, half under it
    heap(K, 41, 14, 2.2, 42, 361, ('bark', 'barkGrey', 'bark', 'drift'), (9, 19), (.28, .75), wild=.35, env=lambda x, z: 2.2)
    for i, (x, z, a, r) in enumerate([(-17, 1, -.4, 2.1), (4, -2, 2.9, 2.5), (14, 3, .5, 1.9)]): put(K, plate(r, i + 362, 13, 'earthDark', 'rootwood', .24, 1.25), x, 1.6, z, a - pi / 2)
    for i, (x, z, a) in enumerate([(-8, 2, .3), (2, 3.6, 2.7), (9, -3, .2)]): T = [(0, .4, 0, .5), (6, 1.6, 0, .4), (12, 2.8, .4, .18)]; put(K, trunk(T, i + 365, 7) + limbs(T, 9, i + 366, 3, .14, 'bark', .25, .4), x, 0, z, -a)
@part(.4)
def rootDam(K): # the root dam: two hundred trunks wedged across the dead arm, water spurting between them
    P, y = mound(58, 15, 9, 371, 'earthDark', 'earthDark', 4, .2, .8, 0, .5, .35); put(K, P, 0, 0, -1); heap(K, 60, 21, 13.4, 200, 372, ('bark', 'barkGrey', 'bark', 'driftDark'), (8, 19), (.3, .95), wild=.55, env=lambda x, z: 13 * max(0, 1 - abs(x / 30.5) ** 4) ** .5 * max(0, 1 - abs(z / 10.8) ** 2.2) ** .6)
    for i, (x, h, z, r, a) in enumerate([(-20, 3.4, 7, 3, .2), (-7, 6, 6.2, 3.6, -.3), (8, 3.6, 7.6, 3.2, .25), (21, 5.4, 5.6, 2.8, -.2), (1, 9.6, 2.6, 2.6, .1)]): put(K, plate(r, i + 373, 15, 'earthDark', 'rootwood', .25, 1.3), x, h, z, a)
    for i, (x, a, l) in enumerate([(-24, 1.2, 9), (-13, 1.75, 11), (4, 1.3, 9), (14, 1.9, 12), (25, 1.4, 8)]): T = [(0, 0, 0, .6), (cos(a) * l * .5, sin(a) * l * .5, .6, .46), (cos(a) * l, sin(a) * l, .2, .22)]; put(K, trunk(T, i + 378, 7, 'barkGrey') + limbs(T, 5, i + 379, 2.6, .16, 'barkGrey', .4, .5), x, 5.5, -1)
    for i, (x, h, q) in enumerate([(-15, 5, 1.1), (-2, 3.8, 1.4), (13, 5.6, 1)]): put(K, [('fall', solid([[(x - q * .4, h, 8.2), (x + q * .4, h, 8.2), (x + q * .4, h + .35, 8.3), (x - q * .4, h + .35, 8.3)], [(x - q * .6, h * .78, 10.2), (x + q * .6, h * .78, 10.2), (x + q * .6, h * .84, 10.6), (x - q * .6, h * .84, 10.6)], [(x - q, .1, 11.2), (x + q, .1, 11.2), (x + q, .1, 12), (x - q, .1, 12)]], 1))])
@part(.35)
def terraceEdge(K): # the broken edge of the terrace
    for i, (x, w, h, d) in enumerate([(-33, 15, 7, 11), (-19, 14, 11, 12), (-5.6, 13, 8.4, 12), (7.6, 13, 12, 12), (21, 14, 9, 12), (34, 15, 6, 11)]): P, rim = cliff(w, d, h, courses(h, 4, i + 381, ('earthRed', 'sand', 'sandPale', 'sand')), i + 381, 2.8, 1, .09, 1, .1, rough=.9, sky=lambda x, h=h, i=i: h * (.84 + .16 * hsh(int((x + 40) / 3.5), i)), corner=.3); put(K, P, x, 0, -1 - hsh(i, 9), (hsh(i, 382) - .5) * .2); dangling(K, [(a + x, b, c - 1.4) for a, b, c in rim], 3, i + 383, 3)
    rocks(K, [((i - 6.5) * 6.1 + hsh(i, 384) * 2, 4.8 + 1.6 * hsh(i, 385), 1.6 + 3 * hsh(i, 386), .85) for i in range(14)], 387, 'sand', None)

# ---------- Z05, the burning forest ----------
def charred(P, seed, n=8, ends=(0, 1), glow=.3, **o): # a burnt trunk: scales of char, embers in some of its cracks
    B = []
    for zone, bm in trunk(P, seed, n, 'char', 'charHeart', ends, **o):
        if zone == 'char' and glow:
            hot = [f for f in bm.faces if hsh(seed, *(round(c, 2) for c in f.calc_center_median())) < glow]; b = bmesh.new(); [b.faces.new([b.verts.new(v.co) for v in f.verts]) for f in hot]; bmesh.ops.delete(bm, geom=hot, context='FACES'); B.append(('ember', b))
        B.append((zone, bm))
    return B
TIP = 30 # the crown of the chimney breaks off there
def hollowGiant(y0, y1, seed, cleft=1): # the wall of the burning giant between two heights, its inside alight, split on the front
    n = less(16, 12); H = [y for y in [-3, 0, 1.6, 4, 7, 10.5, 14, 18, 22, 26, 30, 33, 36, 39] if y0 <= y <= y1]; r = lambda y: 1.95 + 3.1 * max(0, 1 - max(0, y) / 9) ** 2.2 + .9 * max(0, 1 - y / 40); G = {'char': [], 'ember': [], 'furnace': []}
    at = lambda y, i, k: (cos(i / n * TAU) * r(y) * k * (1 + .13 * (i % 2) * (1 + 1.6 * max(0, 1 - max(0, y) / 7)) - .06) + .5 * sin(y * .09), y if y < y1 or y1 < 39 else y + 2.6 * hsh(i, seed) - 1.6, sin(i / n * TAU) * r(y) * k * (1 + .13 * (i % 2) * (1 + 1.6 * max(0, 1 - max(0, y) / 7)) - .06)); f = n // 4 # f: the side that faces +z
    gap = lambda y, i: cleft and ((i % n in (f - 1, f) and y < 13) or (i % n == f and 17 < y < 23) or (i % n == f + 3 and 24 < y < 31) or (i % n == f - 4 and 9 < y < 15))
    for a, b in zip(H, H[1:]):
        for i in range(n):
            m = (a + b) / 2; out = (at(a, i, 1), at(b, i, 1), at(b, i + 1, 1), at(a, i + 1, 1)); inn = (at(a, i, .78), at(a, i + 1, .78), at(b, i + 1, .78), at(b, i, .78))
            if not gap(m, i): G['ember' if hsh(a, i, seed) < (.5 if gap(m, i - 1) or gap(m, i + 1) else .12) else 'char'].append(out); G['furnace'].append(inn)
            for s, j in ((1, i), (0, i + 1)):
                if gap(m, i) and not gap(m, i + (-1 if s else 1)): q = (at(a, j, 1), at(a, j, .78), at(b, j, .78), at(b, j, 1)); G['ember'].append(q if s else q[::-1])
    T = H[-1]; G['ember' if T < 39 else 'char'] += [(at(T, i, 1), at(T, i, .78), at(T, i + 1, .78), at(T, i + 1, 1)) for i in range(n)]
    if y0 > 0: G['ember'] += [(at(y0, i, 1), at(y0, i + 1, 1), at(y0, i + 1, .78), at(y0, i, .78)) for i in range(n)]
    out = []
    for z, L in G.items(): bm = bmesh.new(); [bm.faces.new([bm.verts.new(p) for p in q]) for q in L]; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.triangulate(bm, faces=bm.faces); out.append((z, bm))
    return out
@part(.25)
def chimney(K): # the hollow giant that burns from the inside, up to the break of its crown
    put(K, hollowGiant(-3, TIP, 391))
    for i in range(less(9, 6)): a = (i + .4) / 9 * TAU; abs(a - pi / 2) > .5 and put(K, [('char' if z == 'rootwood' else z, b) for z, b in root(cos(a) * 3.4, 2.2, sin(a) * 3.4, a, 4.6, .9, i + 392, -.5, .3, 'char', 6)])
    for i, (y, a) in enumerate([(13, .4), (17, 3.4), (21, 5), (25, 2.6), (27, .2)]): c, s = cos(a), sin(a); put(K, charred([(c * 1.8, y, s * 1.8, .5), (c * 4, y + 1.2, s * 4, .36), (c * 5.6, y + 3, s * 5.6, .16)], i + 393, 5, (0, 1), .15, smooth=1))
    put(K, [('furnace', ngon([(cos(i / 10 * TAU) * 3, .25, sin(i / 10 * TAU) * 3) for i in range(10)], 1))]); rocks(K, [(-5, 3, 1.2), (4.8, 3.4, 1), (5, -3, 1.3)], 394, 'char', None)
@part(.25)
def chimneyCrown(K): # its crown, laid by the map at the same place, until it falls
    put(K, hollowGiant(TIP, 39, 391, 0))
    for i, (y, a, l) in enumerate([(31, 1, 4), (33, 4, 4.6), (35, 2.5, 3.4), (36.4, 5.4, 3)]): c, s = cos(a), sin(a); put(K, charred([(c * 1.6, y, s * 1.6, .42), (c * l * .7, y + 1.4, s * l * .7, .3), (c * l, y + 3, s * l, .12)], i + 401, 5, (0, 1), .25, smooth=1))
@part(.3)
def arch(K): # two burnt trees snapped 13 m up, their heads fallen against each other over the track: 12 m clear for |z| < 16
    for s, x in ((-1, -.7), (1, .7)):
        put(K, charred([(x, -2, s * 20.6, 1.7), (x, 6, s * 20.4, 1.35), (x, 13.4, s * 20, 1.15)], 411 + s, 10, (0, 1), .14)); foot(K, x, s * 20.6, 1.5, 413 + s, 7, 2.2, 'char')
        T = [(x * 1.5, 13.6, s * 21.6, 1.1), (x * 1.2, 15, s * 15, .95), (x * .8, 16.9, s * 6, .75), (-x * .6, 18.2, -s * 1.6, .45), (-x, 18.6, -s * 5, .2)]; put(K, charred(T, 415 + s, 9, (1, 1), .18)); put(K, limbs(T, 7, 417 + s, 3.2, .26, 'char', .25, .5, 'charHeart', side=pi / 2)); put(K, limbs([(x, 2, s * 20.5, 1), (x, 12, s * 20, 1)], 4, 419 + s, 3.6, .3, 'char', .2, .2, 'charHeart', side=0 if s > 0 else pi))
    for i, (x, z) in enumerate([(2.6, -19), (-2.4, 18.8), (2.2, 23)]): put(K, charred([(x - 2, .4, z, .5), (x + 2, .5, z + .6, .42)], i + 421, 6, (1, 1), .3))
@part(.25)
def springs(K): # a burnt log beside a steaming pool, its rims of lime
    for i, (x, z, r, y) in enumerate([(4, .5, 6.2, .75), (-3.6, 3.4, 3.4, .45), (10.6, 3.6, 2.8, .4)]): m = less(16, 9); O = lambda q, h, j=0: [(x + cos(k / m * TAU) * r * q * span(hsh(i, k), .86, 1.1), h, z + sin(k / m * TAU) * r * .72 * q * span(hsh(i, k), .86, 1.1)) for k in range(m)]; put(K, skin([O(1.35, -2), O(1.28, .05), O(1.1, y * .7), O(1.06, y * .7), O(1, y), O(.9, y), O(.86, y - .3)], ['lime', 'lime', 'limeRust', 'lime', 'limeRust', 'lime'])); put(K, [('pool', ngon(O(.9, y - .1), 1))])
    T = [(-15, 2.1, -4.6, 1.5), (-7, 2.3, -4.9, 1.35), (1, 2.3, -5.6, 1.15), (11, 1.9, -6.6, .9)]; put(K, charred(T, 431, 11, (1, 1), .12, hollow=(3, 0)), 0, -1.15, 0); put(K, limbs(T, 6, 432, 3.8, .32, 'char', .4, .4, 'charHeart', side=pi / 2), 0, -1.15, 0); rocks(K, [(-11, 3, 2), (-7.6, 5.6, 1.4), (13.6, -1, 2.2), (.6, 6.4, 1.2)], 433, 'lime', 'ash', .5)

# ---------- Z06, the last escape ----------
@part(.4)
def ashDune(K): # a shoulder of grey clay under the ash
    P, rim = cliff(70, 17, 9, bedded(9, ['clayGrey', 'clayDark', 'clayGrey', 'clayPale'], 441, 'sandDark', .8), 441, 2.6, 0, .25, 3, .05, 1.5, cap='ash', shelf='ash'); put(K, P, 0, 0, .6); P, y = mound(62, 15, 13, 442, 'clayGrey', 'ash', 3, .22, 1.1, 0, .76, .8); put(K, P, -2, 0, -2); rocks(K, [(x, z, 1.4 + 2 * hsh(x, 443), .7) for x, z in [(-28, 7), (-17, 8.6), (-5, 9), (8, 9), (19, 8.4), (29, 6)]], 444, 'sandDark', 'ash', .15); [put(K, snag(span(hsh(i, 445), 5, 8), i + 446, .28, 6, 'char', 'charHeart'), x, max(0, y(x, -.1)) - .4, -2.6) for i, x in enumerate([-18, -4, 9])]
@part(.35)
def ravine(K): # the towers of rock of the ravine
    for i, (x, z, w, d, h) in enumerate([(-16.4, -2, 11, 13, 21), (-6, -6, 10, 11, 29), (3.6, 1, 9.6, 12, 18), (12.4, -4.6, 11, 13, 25), (19.4, 3.4, 7.6, 10, 12), (-10.4, 7.6, 8, 8, 10)]): Z = [('clayGrey', 'sandDark', 'clayDark', 'sand', 'clayGrey')[(j + i) % 5] for j in range(5)]; P = monolith(w * 1.05, h, d, i + 451, 5 + h // 5, ((hsh(i, 452) - .5) * .1, 0), Z, 'ash'); put(K, P, x, 0, z)
    rocks(K, [(-1.4, 9.4, 3, .9), (8.6, 8.6, 2.6), (-19, 7, 2.6), (15.6, 9.6, 2), (3.6, 10.4, 1.6), (-4, 1, 3)], 457, 'sandDark', 'ash')
def standing(w, h, t, seed, zones=('sand', 'sandDark'), top=None): return [(z, bm) for z, bm in slab(w, h * 1.25, t, seed, zones, 9, 2) if not bm.transform(Matrix.Translation((0, h * .42, -t / 2)) @ Matrix.Rotation(pi / 2, 4, 'X'))] # a plate on its edge, facing z
@part(.35)
def rim(K): # slabs on edge like the plates of a back
    P, y = mound(84, 11, 4.4, 461, 'sandDark', 'ash', 3.4, .3, .9, 0, .8, .4); put(K, P); n = 17
    for i in range(n): x = (i - 8) * 4.9 + (hsh(i, 462) - .5) * 2; h = 15.4 * (.5 + .5 * abs(sin(i * 1.15 + .6))) * max(.35, 1 - abs((i - 8) / 9) ** 3); put(K, standing(span(hsh(i, 463), 5, 9), h, span(hsh(i, 464), .9, 1.7), i + 465, (('sand', 'sandDark'), ('sandPale', 'sand'), ('sandDark', 'sand'))[i % 3]), x, -.4, (hsh(i, 466) - .5) * 4.6, (hsh(i, 467) - .5) * .7, -.12 - .2 * hsh(i, 468), (hsh(i, 469) - .5) * .5)
    rocks(K, [((i - 5) * 7.6, 4.4, 1.4 + 1.6 * hsh(i, 470), .6) for i in range(11)], 471, 'sand', 'ash')
@part(.35)
def slabs(K): # tilted slabs of sandstone, the void behind them
    P, y = mound(76, 15, 4, 481, 'clayGrey', 'ash', 3.6, .3, .9, 0, .8, .4); put(K, P)
    for i, (x, z, w, d, t, a, h) in enumerate([(-30, -1, 13, 9, 1.7, .4, 1), (-20, .6, 15, 10, 2.1, .52, 1.6), (-9, -1, 16, 11, 2.3, .58, 2), (3, .4, 17, 10, 2.1, .5, 2.2), (14.6, -1, 15, 11, 2.3, .6, 1.8), (25, .4, 13, 9, 1.8, .46, 1.4), (33, -.6, 9, 7, 1.4, .36, .6), (-15, 4, 7, 5, 1.1, .2, .4), (8, 4.6, 8, 5, 1.2, .26, .4), (20, 4.4, 6, 4.4, 1, .16, .3)]): put(K, slab(w, d, t, i + 482, (('sand', 'sandPale'), ('sandDark', 'sand'), ('sandPale', 'sand'))[i % 3], 9, 3, 'ash' if i % 2 else None), x, h, z, (hsh(i, 483) - .5) * .5, .1, a)
    rocks(K, [((i - 6) * 5.9, 5.6, 1.2 + 1.8 * hsh(i, 484), .6) for i in range(13)], 485, 'sand', 'ash')
@part(.25)
def pillar(K): # the neck of clay without its boulder, its tip inside it
    P, y = mound(15, 15, 4, 491, 'clayGrey', 'ash', 1.7, .3, .9, 0, .9, .8); put(K, P); P = sliced(8.6, 28.4, 8, 493, 10, ('clayGrey', 'clayDark', 'sandPale', 'clayGrey', 'clayOchre', 'clayPale'), 13)
    for _, bm in P:
        for v in bm.verts: k = 1 - .62 * (max(0, v.co.y) / 25) ** .6; v.co.x *= k; v.co.z *= k
    put(K, P); rocks(K, [(-5, 4, 1.8), (4.6, 4.6, 2.2), (.4, 6.4, 1.3)], 493, 'sandDark', 'ash')
@part(.25)
def boulder(K): # the boulder of the pillar, its centre at the origin: laid at y = 28.6, then it rolls
    for zone, bm in block(11, 9.4, 10, 501, 11, 'sand', None): bm.transform(Matrix.Translation((0, -4.7, 0))); K(zone, bm)
@part(.5)
def lastRidge(K): # the last ridge: a dark crag against the glow
    for i, (x, z, w, d, h) in enumerate([(-38, 0, 38, 32, 21), (-10, -4, 44, 36, 36), (20, -2, 36, 33, 29), (42, 1, 28, 28, 17), (-22, 13, 30, 16, 12), (12, 14, 32, 15, 10)]): Z = [('basalt', 'sandDark', 'basalt', 'clayDark')[(j + i) % 4] for j in range(4)]; P, rim = cliff(w, d, h, courses(h, 7, i + 511, Z, .8), i + 511, 3.4, 1, .2, 2, .06, rough=1.6, sky=lambda x, h=h, w=w, i=i: h * (.66 + .34 * hsh(int((x + 60) / 4.6), i + 2)) * max(.2, 1 - abs(2 * x / w) ** 4), cap='ash', shelf='ash', corner=.45); put(K, P, x, 0, z); i < 4 and [put(K, snag(span(hsh(i, j, 7), 7, 12), i * 3 + j, .36, 6, 'char', 'charHeart'), p[0] + x, p[1] - .6, p[2] + z - 2) for j, p in ((j, front(rim, k)) for j, k in enumerate((.35, .6)))]
    rocks(K, [((i - 5.5) * 8.6, 18.4 + 2 * hsh(i, 517), 2 + 3.4 * hsh(i, 518), .8) for i in range(12)], 519, 'basalt', 'ash')

# ---------- the breaches: each one in pieces of its own, drawn where they stand: x across the mouth (17 to 18 m), z along the passage, pale where they are broken ----------
JAMS = {}
def jam(k):
    def reg(L): # L: a function per piece
        for i, f in enumerate(L): PARTS[f'jam{k}p{i + 1}'] = f
        return L
    return reg
def piece(*F): return lambda K: [put(K, f()) if callable(f) else put(K, f) for f in F]
def log(a, b, r, seed, zone='barkPale', hollow=(0, 0), bend=.3, n=9, ends=(1, 1), moss=None, **o): a, b = Vector(a), Vector(b); m = (a + b) / 2 + Vector((0, bend, (hsh(seed) - .5) * .5)); return trunk([(*a, r[0]), (*m, (r[0] + r[1]) / 2), (*b, r[1])], seed, n, zone, ends=ends, hollow=hollow, moss=moss, **o)
def shifted(P, x, y, z, **o): K = []; put(lambda zone, bm: K.append((zone, bm)), P, x, y, z, **o); return K
# 1 two rotten trunks, hollow and grey, each broken in its middle
jam(1)([lambda K: put(K, log((-9, 1.3, .2), (-.7, 1.15, .3), (1.35, 1.15), 601, 'barkPale', (2, 1.4), .15, 10, moss='moss')), lambda K: put(K, log((.3, 1.2, .1), (8.9, 1.2, -.2), (1.1, 1.3), 602, 'barkPale', (1.3, 2), .1, 10)), lambda K: put(K, log((-7.2, 3.2, -.3), (1.6, 3.3, -.4), (1, .9), 603, 'barkGrey', (1.6, 1.2), .35, 9, moss='moss')), lambda K: put(K, log((2.4, 3.3, -.2), (8.6, 3.6, .3), (.9, .75), 604, 'barkGrey', (1.2, 0), .1, 9)),
    lambda K: (put(K, log((-3.4, .2, 1), (-5.4, 5.6, -.2), (.42, .2), 605, 'barkPale', n=6)), put(K, limbs([(-3.4, .2, 1, .4), (-5.4, 5.6, -.2, .2)], 4, 606, 1.8, .12, 'barkPale', .5))), lambda K: put(K, log((4.6, .2, 1.1), (6.4, 5.2, .1), (.38, .18), 607, 'barkPale', n=6)), lambda K: ferns(K, [(-6, 2.5, .7, .9), (-1.6, 2.3, .9, .7), (3.6, 2.3, .7, .8)], 608)])
# 3 no breach any more but scenery of the delta, the rib cage of an old giant, half sunk: one piece per stretch of spine and its ribs
def ribs(x0, x1, seed, n, skull=0):
    def f(K):
        y = lambda x: 4.5 - .028 * x * x - .02 * x
        for i in range(n):
            x = mix(x0, x1, (i + .5) / n); h = y(x); put(K, [('bone', ball(.42, (1.15, 1, .9), (x, h, 0), .15, 2, i, 1)), ('bone', bar((x, h + .2, 0), (x + .15, h + 1.35, 0), .3, .5, 2, w2=.14)), ('bone', bar((x, h + .1, -.7), (x, h + .1, .7), .26, .24, 3))])
            if abs(x) < 7.2: w = 1.9 * (1 - (x / 9.5) ** 2) ** .5; [put(K, [('bone', hose([(x, h, s * .3), (x - .1, h - .25, s * w * .75), (x - .22, h * .62, s * w * 1.05), (x - .26, h * .28, s * w * .92), (x - .2, -.5, s * w * .6)], [.23, .27, .25, .22, .17], 6, 2))]) for s in PM]
    return f
jam(3)([ribs(-8.6, -5.6, 621, 3), ribs(-5.6, -2.3, 622, 3), ribs(-2.3, 1, 623, 3), ribs(1, 4.3, 624, 3), ribs(4.3, 8.4, 625, 4), lambda K: [put(K, [('bone', rod((-4.4, .3, 2.1), (.2, .6, 2.5), .3, .26, 7, 3)), ('bone', ball(.48, (1, .9, 1.1), (-4.5, .3, 2.1), .2, 1, 3, 1)), ('bone', ball(.42, (1, .9, 1.1), (.3, .6, 2.5), .2, 1, 4, 1))])]])
# 4 a dead pine lying across, its branches in the air
PINE = [(-8.8, 2.1, 0, .95), (-4, 1.9, .2, .85), (0, 2, -.1, .72), (4, 2.3, .1, .55), (8.8, 2.5, 0, .3)]
def length(i, seed): return lambda K: (put(K, trunk([PINE[i], tuple((a + b) / 2 for a, b in zip(PINE[i], PINE[i + 1])), PINE[i + 1]], seed, 9, 'barkPale', ends=(1, 1))), put(K, limbs(PINE[i:i + 2], 7, seed + 9, 3.4 - .3 * i, .2, 'barkPale', .08, .25, side=pi / 2 if i % 2 else None)), i or put(K, shifted(plate(2.1, 636, 13, 'earth', 'barkPale', .24, 1.25), -8.9, 2.1, 0, ry=-pi / 2)))
jam(4)([length(0, 631), length(1, 632), length(2, 633), length(3, 634), lambda K: put(K, log((-6.4, .2, 1), (.6, 4.6, -.6), (.36, .16), 635, n=6) + limbs([(-6.4, .2, 1, .3), (.6, 4.6, -.6, .2)], 5, 637, 2, .1, 'barkPale', .4)), lambda K: put(K, log((7.4, .2, .9), (1.6, 4.4, .3), (.34, .15), 638, n=6))])
# 7 burnt palms across each other, their crowns in rags
def palm(a, b, r, seed):
    def f(K):
        A, B = Vector(a), Vector(b); d = (B - A).normalized(); n = 8; P = [(*(A.lerp(B, t) + Vector((0, sin(t * pi) * .25, 0))), r * (1.15 - .25 * t) * (1.12 if i % 2 else .94)) for i, t in ((i, i / n) for i in range(n + 1))]; put(K, trunk(P, seed, 7, 'palmPale', ends=(1, 0), lob=.04, smooth=1)); s, u = frame(A, B)
        for i in range(9): w = i / 9 * TAU; o = s * cos(w) + u * sin(w); l = span(hsh(seed, i), 1.3, 2.4); m = B + (o * .7 + d * .5) * l; e = B + (o * 1.05 + d * .35) * l + Vector((0, -.5 * l, 0)); m.y, e.y = max(.15, m.y), max(.1, e.y); q = d.cross(o) * .22; K('frondBurnt', ngon([tuple(B + d * .1), tuple(m + q), tuple(e), tuple(m - q)]))
        K('palmPale', ball(r * 1.5, (1, 1, 1), tuple(B), .3, 2, seed, 1))
    return f
jam(7)([palm((-8.9, .7, .4), (3.6, 1, -.2), .56, 661), palm((8.9, .7, -.3), (-2.6, 2.2, .3), .54, 662), palm((-8.6, 2.1, -.5), (1.6, 3.4, .1), .48, 663), palm((8.6, 2.2, .5), (.6, 3.9, -.3), .46, 664), palm((-4.6, .2, 1.1), (-6.4, 4.8, -.4), .42, 665), palm((5.4, .2, 1), (7, 4.9, -.2), .4, 666)])
# ---------- the jambs of the breaches, dark, 4 x 4 x 12 m: each mouth opens between two of them ----------
@part(.3)
def jambTrunk(K): # forest: a giant broken at twelve metres, its bark nearly black with damp
    put(K, trunk([(0, -5, 0, 2), (0, .2, 0, 1.75), (.15, 3, .1, 1.35), (-.1, 7, .1, 1.2), (.2, 10, 0, 1.15), (.3, 12, .1, .95)], 751, 11, 'barkDark', 'barkDark', (0, 1), .16, moss='moss')); foot(K, 0, 0, 1.3, 752, 6, 2, 'barkDark', 2); put(K, limbs([(0, .2, 0, 1.3), (.3, 12, .1, 1)], 4, 753, 1.9, .26, 'barkDark', .45, .3, 'barkDark')); ferns(K, [(1.5, 0, 1.3, 1.2), (-1.6, 0, 1, 1.1), (.3, 0, -1.8, 1.2)], 754)
@part(.3)
def jambRock(K): put(K, monolith(3.6, 12, 3.4, 755, 7, (.02, 0), ('basalt', 'sandDark', 'basalt', 'basalt'), 'basalt')); rocks(K, [(1.7, 1.5, 1.2), (-1.6, 1.4, 1)], 756, 'basalt', None) # ridge: a dark standing rock
@part(.3)
def jambChar(K): put(K, charred([(0, -5, 0, 1.9), (0, .2, 0, 1.65), (.15, 4, .1, 1.25), (-.1, 8, .1, 1.1), (.25, 12, 0, .8)], 757, 10, (0, 1), .1)); foot(K, 0, 0, 1.2, 758, 5, 1.9, 'char', 1.8); put(K, limbs([(0, .2, 0, 1.2), (.25, 12, 0, .9)], 4, 759, 1.9, .24, 'char', .45, .3, 'charHeart')) # fire: a charred trunk

# ---------- the islands between a passage and the track: 76 m long and 6.2 wide at most, straight; the map bends them along the boxes of the simulation ----------
def isle(H, seed, low, high, **o): return mound(76, 6.2, H, seed, low, high, 2.4, .3, .5, 0, o.get('thr', .8), .45)
@part(.3)
def isleForest(K): # forest: roots and mossy stones under ferns, old stumps
    P, y = isle(3.2, 701, 'earthDark', 'moss'); put(K, P); g = lambda x, v=0: max(0, y(x, v)); rocks(K, [((i - 6) * 5.3, (hsh(i, 702) - .5) * 1.6, 1.6 + 1.7 * hsh(i, 703), .95) for i in range(13)], 704, 'sandDark', 'moss', -.5); ferns(K, [((i - 13) * 2.6, g((i - 13) * 2.6, .2) - .1, (hsh(i, 705) - .5) * 3, 1.1 + .6 * hsh(i, 706)) for i in range(27)], 707)
    for i, (x, h, r) in enumerate([(-19, 7, 1), (-4, 11, 1.2), (12, 6, 1.1), (24, 8.5, .8)]): put(K, snag(h, i + 708, r, 4, 'bark', l=.16), x, g(x) - .5, 0); foot(K, x, 0, r, i + 712, 5, 2.2, y=2.2)
    for i in range(14): put(K, root(0, 0, 0, (1 if i % 2 else -1) * (pi / 2 - .6 + 1.2 * hsh(i, 713)), 2.6, .22, i + 714, -.5, .5), (i - 6.5) * 4.6, g((i - 6.5) * 4.6) * .75, .6 if i % 2 else -.6)
@part(.3)
def isleRock(K): # ridge and ravine: a spine of split sandstone
    P, y = isle(2, 731, 'earth', 'turf'); put(K, P)
    for i in range(12): x = (i - 5.5) * 5.9; h = span(hsh(i, 732), 3, 8) * max(.35, 1 - (x / 37) ** 2); put(K, monolith(span(hsh(i, 733), 5, 7.4), h, min(5.2, 2.8 + h * .42), i + 734, 3 if h < 5 else 5, ((hsh(i, 735) - .5) * .16, 0)), x, 0, (hsh(i, 736) - .5) * .5)
    ferns(K, [((i - 6) * 5.6, .4, 1.9 * (1 if i % 2 else -1), 1.1) for i in range(13)], 737)
@part(.3)
def isleBurnt(K): # fire: ash, charred stumps and logs, embers
    P, y = isle(2.8, 741, 'earthDark', 'ash'); put(K, P); g = lambda x, v=0: max(0, y(x, v))
    for i in range(11): x = (i - 5) * 6.1; h = span(hsh(i, 742), 2.5, 11) * max(.4, 1 - (x / 38) ** 2); r = span(hsh(i, 743), .5, 1); put(K, charred([(x, g(x) - 1, 0, r * 1.4), (x + .2, g(x) + h * .5, .1, r), (x + (hsh(i, 744) - .5) * 1.6, g(x) + h, 0, r * .7)], i + 745, 8, (0, 1), .22)); i % 2 and put(K, limbs([(x, g(x) + 1, 0, r), (x, g(x) + h, 0, r)], 3, i + 746, 2, .16, 'char', .4, .2, 'charHeart'))
    for i in range(9): x = (i - 4) * 7.4; put(K, charred([(x - 2.8, g(x) + .5, .9, .5), (x, g(x) + .7, .5, .45), (x + 2.8, g(x) + .5, -.6, .34)], i + 747, 7, (1, 1), .3, smooth=1))
    rocks(K, [((i - 4) * 7.9, 1.3 * (1 if i % 2 else -1), 1.2 + 1.2 * hsh(i, 748), .7) for i in range(9)], 749, 'sandDark', 'ash')

only = sys.argv[sys.argv.index('--') + 2:] # names after the output file: these shapes alone, to look at them
if only: PARTS = {n: f for n, f in PARTS.items() if n in only}; FAR = {n: l for n, l in FAR.items() if n in only}
SETS = {n: model(f) for n, f in PARTS.items()}; SETS.update(lights(PARTS, **FAR)); export(SETS, 'extinction_places')
