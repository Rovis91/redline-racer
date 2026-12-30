# Shared modelling tools of the "london" (Black Smoke) scripts, london-*.py: volumes gathered by zone (= material of skin-london.js), over kit.py.
# Everything is written in the frame of the game: metres, x along the street, y up, z towards the viewer; vehicles, ships, people and animals face +x. export turns it into Blender's frame.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/london-<part>.py -- src/maps/london/shapes-london-<part>-blender.js
import kit
from kit import *
from math import sin, cos, pi, hypot, atan2, sqrt
TAU = math.tau; PM = (-1, 1)
LOW = 0 # while a light version is made (lights): the detail it may lose, metres
def less(n, least=4): return max(least, round(n * .55)) if LOW else n
def line(P, ax=None): # LOW: a line without the points that stand less than LOW out of it
    if not LOW or len(P) < 3: return P
    a, b = Vector(P[0]), Vector(P[-1]); d = b - a; q = [(Vector(p) - a - d * max(0, min(1, (Vector(p) - a).dot(d) / (d.length_squared or 1)))).length for p in P]; i = max(range(len(P)), key=q.__getitem__)
    return [P[0], P[-1]] if q[i] < LOW else line(P[:i + 1])[:-1] + line(P[i:])
def hsh(*k): # the same draw at every run
    s = .5
    for v in k: s = (sin((v + s) * 78.233 + 12.9898) * 43758.5453) % 1
    return s
def ngon(P, flip=0): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in (P[::-1] if flip else P)]); return bm
def solid(R, caps=3): # skin over rings of points, each ring seen turning the same way; caps: 1 the first, 2 the last
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in R]; n = len(R[0]); c = sum((Vector(p) for r in R for p in r), Vector()) / (n * len(R))
    F = [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for a, b in zip(V, V[1:]) for i in range(n)]
    if caps & 1: F.append(bm.faces.new(V[0][::-1]))
    if caps & 2: F.append(bm.faces.new(V[-1]))
    bm.normal_update(); vol = sum(f.calc_area() * f.normal.dot(f.calc_center_median() - c) for f in F)
    if vol < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm
def soften(bm, w, ang=.6): # cut edges
    if w and not LOW: bm.normal_update(); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > ang], offset=w, segments=1, affect='EDGES', clamp_overlap=True)
    return bm
def cube(x0, x1, y0, y1, z0, z1, drop='', bev=0): # drop: faces left out, l r (x), b t (y), k f (z)
    bm = bmesh.new(); v = {(i, j, k): bm.verts.new(((x0, x1)[i], (y0, y1)[j], (z0, z1)[k])) for i in (0, 1) for j in (0, 1) for k in (0, 1)}
    Q = dict(l=((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)), r=((1, 0, 1), (1, 0, 0), (1, 1, 0), (1, 1, 1)), b=((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)), t=((0, 1, 1), (1, 1, 1), (1, 1, 0), (0, 1, 0)), k=((1, 0, 0), (0, 0, 0), (0, 1, 0), (1, 1, 0)), f=((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)))
    for n, q in Q.items():
        if n not in drop: bm.faces.new([v[p] for p in q])
    return soften(bm, bev)
def extrude(axis, P, a, b, caps=3, bev=0): # a flat outline, hollow or not, given a length: x with (z, y), z with (x, y), y with (x, z)
    at = {'x': lambda u, v, l: (l, v, u), 'z': lambda u, v, l: (u, v, l), 'y': lambda u, v, l: (u, l, v)}[axis]; ar = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(P, P[1:] + P[:1]))
    P = P if (ar > 0) == (axis == 'z') else P[::-1]; a, b = min(a, b), max(a, b); bm = bmesh.new(); A = [bm.verts.new(at(*p, a)) for p in P]; B = [bm.verts.new(at(*p, b)) for p in P]; n = len(P)
    for i in range(n): j = (i + 1) % n; bm.faces.new((A[i], A[j], B[j], B[i]))
    if caps & 1: bm.faces.new(A[::-1])
    if caps & 2: bm.faces.new(B)
    return soften(bm, bev)
def turned(P, n=8, x=0, y=0, z=0, ph=0, sx=1, sz=1): # a profile [(radius, height), ...] from the foot up, turned round the vertical
    P = line(P); n = less(n); bm = bmesh.new(); R = [[bm.verts.new((x + sx * r * cos(ph + i / n * TAU), y + h, z + sz * r * sin(ph + i / n * TAU))) for i in range(n)] for r, h in P]
    for a, b in zip(R, R[1:]): [bm.faces.new((b[i], b[(i + 1) % n], a[(i + 1) % n], a[i])) for i in range(n)]
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return bm
def frame(a, b):
    d = (Vector(b) - Vector(a)).normalized(); f = hypot(d.x, d.z); s = Vector((1, 0, 0)) if f < .01 else Vector((-d.z / f, 0, d.x / f)); return s, d.cross(s)
def bar(a, b, w, h=0, caps=0, w2=0): # a beam of w x h between two points; w2: width at its end
    h = h or w; s, t = frame(a, b); R = lambda p, k: [tuple(Vector(p) + s * i * w * k / 2 + t * j * h * k / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; return solid([R(a, 1), R(b, w2 / w if w2 else 1)], caps)
def rod(a, b, r, r2=None, n=8, caps=0):
    n = less(n, 3); s, t = frame(a, b); R = lambda p, r: [tuple(Vector(p) + s * cos(i / n * TAU) * r + t * sin(i / n * TAU) * r) for i in range(n)]; return solid([R(a, r), R(b, r if r2 is None else r2)], caps)
def hose(P, r, n=6, caps=0): # a bent rod through a line of points; r: a radius or one per point
    if LOW: k = line(P); r = [r[P.index(p)] for p in k] if isinstance(r, (list, tuple)) else r; P = k; n = 3 if n < 6 else 4
    s, t = frame(P[0], P[1]); O = []
    for i, p in enumerate(P):
        d = (Vector(P[min(i + 1, len(P) - 1)]) - Vector(P[max(i - 1, 0)])).normalized(); s = (s - d * s.dot(d)).normalized(); t = d.cross(s); q = r[i] if isinstance(r, (list, tuple)) else r; O.append([tuple(Vector(p) + s * cos(k / n * TAU) * q + t * sin(k / n * TAU) * q) for k in range(n)])
    return solid(O, caps)
def blob(r, scale, at, amp=0, freq=1, seed=0, sub=2): return ball(r, scale, at, amp, freq, seed, 1 if LOW else sub)
def ring(r, w, d, n, z=0, y=0): # a rim standing across z, its centre at height y: outer radius r, thickness w, from z - d / 2 to z + d / 2
    n = less(n, 7); bm = bmesh.new(); p = lambda i, q, l: bm.verts.new((cos(i / n * TAU) * q, y + sin(i / n * TAU) * q, l)); A, B, C2, D = ([p(i, q, l) for i in range(n)] for q, l in ((r, z - d / 2), (r, z + d / 2), (r - w, z + d / 2), (r - w, z - d / 2)))
    for U, W in ((A, B), (B, C2), (C2, D), (D, A)): [bm.faces.new((U[i], U[(i + 1) % n], W[(i + 1) % n], W[i])) for i in range(n)]
    return bm
def disc(r, x=0, y=0, n=12, ph=0): n = less(n); return [(x + cos(ph + i / n * TAU) * r, y + sin(ph + i / n * TAU) * r) for i in range(n)]
def arc(r, x, y, n, a0=pi, a1=0, ry=0): n = less(n, 3); return [(x + cos(a0 + (a1 - a0) * i / n) * r, y + sin(a0 + (a1 - a0) * i / n) * (ry or r)) for i in range(n + 1)]

class Kit:
    def __init__(k): k.z = {}; k.o = []; k.m = (0, 0, 0, 0)
    def at(k, x, y, z, ry, fn): # inside a frame moved then turned: +z goes to (sin ry, cos ry)
        o = k.m; X, Y, Z, a = o; k.m = (X + x * cos(a) + z * sin(a), Y + y, Z - x * sin(a) + z * cos(a), a + ry); fn(); k.m = o
    def put(k, bm):
        X, Y, Z, a = k.m
        for v in bm.verts: x, y, z = v.co; x, z = X + x * cos(a) + z * sin(a), Z - x * sin(a) + z * cos(a); v.co = Vector((x, -z, y + Y))
        return bm
    def __call__(k, zone, *L): # volumes, or lists of volumes
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b)
            elif LOW and max(max(v.co[i] for v in b.verts) - min(v.co[i] for v in b.verts) for i in range(3)) < LOW * 4: b.free()
            else: k.z.setdefault(zone, []).append(k.put(b))
    def box(k, zone, *a, **o): k(zone, cube(*a, **o))
    def turn(k, zone, *a, **o): k(zone, turned(*a, **o))
    def beam(k, zone, *a, **o): k(zone, bar(*a, **o))
    def rod(k, zone, *a, **o): k(zone, rod(*a, **o))
    def prism(k, zone, *a, **o): k(zone, extrude(*a, **o))
    def sheet(k, zone, P, both=0): k(zone, ngon(P)); both and k(zone, ngon(P, 1))
    def skin(k, zone, L, voxel, tris): k.o.append((zone, fuse([k.put(b) for b in L], voxel, tris * .4 if LOW else tris))) # one skin over several volumes
    def out(k): return [(z, obj(join(L))) for z, L in k.z.items()] + k.o
def model(fn, *a, **o): K = Kit(); fn(K, *a, **o); return K.out()
def lights(PARTS, **low): # { shape + 'Far': its light version, drawn by the same function with what is smaller than low[shape] metres left out }: the assembly takes it for what is seen from afar
    global LOW; O = {}
    for n, l in low.items(): LOW = l; O[n + 'Far'] = model(PARTS[n])
    LOW = 0; return O
