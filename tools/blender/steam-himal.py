# The Himalayan landmarks of "steam" (Indian Steam), modelled by script: monastery, stupa, ceremonial gate, prayer-wheel gallery and its wheels, prayer banners and flags, hill town, carved boulder.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/steam-himal.py -- src/maps/steam/shapes-steam-himal-blender.js
# Metres, x along the front, the front towards -y (+Z of the game). What has a foot under the ground is exported raised by its depth, lowered again in shapes-steam-himal.js. Zones = SKIN_STEAM. A last argument "look:<folder>" draws each shape there instead of exporting.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
CLOTH = ['clothBlue', 'clothWhite', 'clothRed', 'clothGreen', 'clothOchre'] # the order of the five elements: sky, air, fire, water, earth

class Kit: # gathers volumes by zone
    def __init__(k): k.z = {}
    def __call__(k, zone, *L): # volumes, or lists of volumes
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b)
            else: k.z.setdefault(zone, []).append(b)
    def add(k, o, **w): [k(z, [shift(b, **w) for b in L]) for z, L in o.z.items()]; return k # another kit, moved and turned
    def out(k, up=0): return [(z, obj(shift(join(L), z=up))) for z, L in k.z.items()]
def shift(bm, x=0, y=0, z=0, rz=0): # turns then moves a volume
    c, s = math.cos(rz), math.sin(rz)
    for v in bm.verts: a, b = v.co.x, v.co.y; v.co = Vector((a * c - b * s + x, a * s + b * c + y, v.co.z + z))
    return bm
def drop(bm, no): # without its faces towards: b bottom, t top, k back (+y), f front, l left, r right
    D = dict(b=(0, 0, -1), t=(0, 0, 1), k=(0, 1, 0), f=(0, -1, 0), l=(-1, 0, 0), r=(1, 0, 0)); bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(f.normal.dot(Vector(D[c])) > .75 for c in no)], context='FACES'); return bm
def hexa(P): # a box from its eight corners, the four of the bottom then the four of the top, both turning the same way
    bm = bmesh.new(); V = [bm.verts.new(p) for p in P]; [bm.faces.new([V[i] for i in q]) for q in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def taper(A, z0, B, z1, no=''): return drop(hexa([(x, y, z) for (x0, x1, y0, y1), z in ((A, z0), (B, z1)) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]), no) # A, B = (x0, x1, y0, y1) at the bottom, at the top
def slab(x0, x1, y0, y1, z0, z1, no=''): return taper((x0, x1, y0, y1), z0, (x0, x1, y0, y1), z1, no)
def loft(R, closed=True): # skin over rings of as many points, turning anticlockwise seen from above, from the bottom up
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in R]; n = len(R[0])
    for a, b in zip(V, V[1:]):
        for i in range(n if closed else n - 1): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.normal_update(); return bm
def poly(P, y=0): bm = bmesh.new(); bm.faces.new([bm.verts.new((x, y, z)) for x, z in P]); bm.normal_update(); return bm # flat, facing -y when (x, z) turn anticlockwise
def disc(r, x, z, y, n=8): return poly([(x + r * math.cos(i / n * math.tau), z + r * math.sin(i / n * math.tau)) for i in range(n)], y)
def stroke(P, w, y=0): # a painted line, facing -y whichever way it is drawn
    bm = bmesh.new()
    for (a, b), (c, d) in zip(P, P[1:]): l = math.hypot(c - a, d - b); u, v = (d - b) / l * w / 2, -(c - a) / l * w / 2; bm.faces.new([bm.verts.new((p, y, q)) for p, q in ((a + u, b + v), (c + u, d + v), (c - u, d - v), (a - u, b - v))])
    bm.normal_update(); return bm
def cord(P, r, n=3): # rope or garland along points, open at the ends
    P = [Vector(p) for p in P]; R = []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); s = d.cross(Vector((0, 0, 1))); s = s.normalized() if s.length > .01 else Vector((1, 0, 0)); u = s.cross(d); R.append([p + (s * math.cos(a) + u * math.sin(a)) * r for a in [i / n * math.tau + .5 for i in range(n)]])
    bm = loft(R); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def flags(K, a, b, sag, size=1, gap=.25, k0=0, seg=6, r=.055, ends=.6, wind=.18): # a rope that hangs from a to b, its flags square to it, blown towards -y
    a, b = Vector(a), Vector(b); at = lambda t: a.lerp(b, t) - Vector((0, 0, 4 * sag * t * (1 - t))); K('dark', cord([at(i / seg) for i in range(seg + 1)], r)); L = (b - a).length; n = int((L - 2 * ends + gap) / (size + gap)); m = (L - n * (size + gap) + gap) / 2
    for i in range(n):
        p, q = at((m + i * (size + gap)) / L), at((m + i * (size + gap) + size) / L); d = (q - p).normalized(); h = Vector((0, 0, -1)); h = (h - d * h.dot(d)).normalized() * size * .95
        w = Vector((d.y, -d.x, 0)) * wind * (1 + .8 * math.sin(i * 2.4 + k0)); bm = bmesh.new(); V = [bm.verts.new(c) for c in (p + h + w, q + h + w * .5, q, p)]; bm.faces.new(V); bm.normal_update(); K(CLOTH[(i + k0) % 5], bm)
def ring(a, b, z, lift, cx=0, cy=0, m=.6): return [(cx + x * a, cy + y * b, z + l) for x, y, l in ((-1, -1, lift), (-m, -1, 0), (m, -1, 0), (1, -1, lift), (1, -m, 0), (1, m, 0), (1, 1, lift), (m, 1, 0), (-m, 1, 0), (-1, 1, lift), (-1, m, 0), (-1, -m, 0))]
def roof(K, cx, cy, hx, hy, z, h, rx, ry, lift, far=0, zone='gold', under='maroon', t=.34, tip=1): # hipped, hollow, the corners turned up; open at the top (rx, ry): a ridge or a lantern covers it
    E = ring(hx, hy, z, lift, cx, cy); T = ring(rx, ry, z + h, 0, cx, cy); up = ring(hx, hy, z + t, lift, cx, cy)
    if far: K(zone, loft([E, up, T])); K(under, loft([ring(hx * .5, hy * .5, z, 0, cx, cy), E])); return
    K(zone, loft([E, up, ring(hx * .55 + rx * .45, hy * .55 + ry * .45, z + t + h * .3, lift * .12, cx, cy), T])); K(under, loft([ring(hx * .55, hy * .55, z - .05, 0, cx, cy), E]))
    if tip: # the hip ribs, ending in a horn at the corners
        for i in (0, 3, 6, 9): e = Vector(up[i]); c = Vector((cx, cy, e.z)); o = (e - c).normalized(); K(zone, cord([e + o * .75 * tip + Vector((0, 0, 1.15 * tip)), e + o * .4 * tip + Vector((0, 0, .3 * tip)), Vector(ring(hx * .55 + rx * .45, hy * .55 + ry * .45, z + t + h * .3, lift * .12, cx, cy)[i]), T[i]], .15 * tip))
def ridge(K, cx, cy, rx, ry, z, h=.45, s=1, far=0): # the ridge with its jewel in the middle
    K('gold', slab(cx - rx - .15, cx + rx + .15, cy - ry - .1, cy + ry + .1, z - .15, z + h, 'b')); K('gold', lathe([(.5 * s, z + h - .1), (.62 * s, z + h + .5 * s), (.2 * s, z + h + .85 * s), (.34 * s, z + h + 1.15 * s), (0, z + h + 2.1 * s)], 5 if far else 8, (cx, cy, 0)))
def banner(K, x, y, z, s=1): K('gold', lathe([(.42 * s, z), (.5 * s, z + 1.5 * s), (.66 * s, z + 1.55 * s), (.45 * s, z + 1.95 * s), (.1 * s, z + 2.1 * s), (0, z + 2.8 * s)], 7, (x, y, 0))) # the gilt cylinder of the roof corners
def steps(K, zone, x0, x1, y0, y1, z0, z1, n): [K(zone, slab(x0, x1, y0 + (y1 - y0) * i / n, y1, z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n, 'bk')) for i in range(n)] # climbing towards +y
class Block: # a tapering block of plaster, its windows laid on the leaning faces
    def __init__(b, K, x0, x1, y0, y1, z0, z1, i, zone='white', no='b'): b.K, b.a, b.z0, b.z1, b.i = K, (x0, x1, y0, y1), z0, z1, i; K(zone, taper(b.a, z0, (x0 + i, x1 - i, y0 + i, y1 - i), z1, no))
    def wall(b, side, u, z): # where the foot of a thing at height z stands: (x, y, turn)
        x0, x1, y0, y1 = b.a; k = b.i * (z - b.z0) / (b.z1 - b.z0); return dict(f=(u, y0 + k, 0), k=(u, y1 - k, math.pi), r=(x1 - k, u, math.pi / 2), l=(x0 + k, u, -math.pi / 2))[side]
    def win(b, side, U, z, w=1.5, h=2.1, far=0):
        for u in U:
            x, y, rz = b.wall(side, u, z); put = lambda zone, bm: b.K(zone, shift(bm, x, y, z, rz)); g = w / 2 + .42
            if far: put('paintBlack', poly([(-g, -.3), (g, -.3), (g - .15, h + .3), (.15 - g, h + .3)], -.12)); put('window', poly([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], -.2)); continue
            put('paintBlack', drop(hexa([(-g, -.2, -.3), (g, -.2, -.3), (g, .4, -.3), (-g, .4, -.3), (.15 - g, -.2, h + .3), (g - .15, -.2, h + .3), (g - .15, .4, h + .3), (.15 - g, .4, h + .3)]), 'kbt')); put('window', poly([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], -.25))
            put('maroon', slab(-g - .1, g + .1, -.62, .4, h + .28, h + .55, 'k')); put('gold', slab(-g - .1, g + .1, -.66, -.5, h + .55, h + .7, 'kb'))
    def band(b, h, far=0, o=.2, gap=2.6): # the maroon frieze of the top, between two pale lines, with its gilt discs
        x0, x1, y0, y1 = b.a; i = b.i - o; A = (x0 + i, x1 - i, y0 + i, y1 - i); K = b.K; K('maroon', slab(*A, b.z1 - h, b.z1, 'bt')); q = .16; K('cream', slab(A[0] - q, A[1] + q, A[2] - q, A[3] + q, b.z1, b.z1 + .35))
        if far: return
        K('cream', slab(A[0] - q, A[1] + q, A[2] - q, A[3] + q, b.z1 - h - .28, b.z1 - h, 't'))
        for side, l0, l1 in (('f', A[0], A[1]), ('l', A[2], A[3]), ('r', A[2], A[3])):
            n = max(1, round((l1 - l0) / gap))
            for j in range(n): u = l0 + (j + .5) * (l1 - l0) / n; x, y, rz = dict(f=(u, A[2], 0), l=(A[0], u, -math.pi / 2), r=(A[1], u, math.pi / 2))[side]; K('gold', shift(disc(h * .3, 0, 0, -.06, 7), x, y, b.z1 - h / 2, rz))
spread = lambda a, b, n: [a + (b - a) * (i + .5) / n for i in range(n)]

# ---------- the monastery: 46 x 28, 26 m ----------
UP = 2
def wheelOfLaw(K, y, z): # the wheel between two resting deer, over the porch of every gompa
    K('gold', shift(tube((0, -.12, 0), (0, .12, 0), 1.05, 1.05, 12), 0, y, z + 1.35), slab(-.7, .7, y - .3, y + .3, z, z + .35, 'b')); K('maroon', [disc(.24, .62 * math.cos(a), z + 1.35 + .62 * math.sin(a), y - .15, 5) for a in [i / 6 * math.tau for i in range(6)]])
    D = [(.0, 0), (1.5, 0), (1.6, .5), (1.3, .8), (.62, .85), (.4, 1.65), (.0, 1.5), (-.02, 1.32), (.2, 1.25)]
    for s in (1, -1): K('gold', prism([(s * (1.35 + x), z + v) for x, v in D], y - .16, y + .16))
def monastery(far=0):
    K = Kit(); T = 3.2
    # the terrace, in two levels, and the stairs
    K('stone', taper((-23, 23, -11.5, 14), -UP, (-22.4, 22.4, -10.9, 13.6), T, 'b')); K('white', slab(-22.7, 22.7, -11.2, -10.7, T, T + .9, 'b'), slab(-22.7, -22.2, -10.7, 13.8, T, T + .9, 'b'), slab(22.2, 22.7, -10.7, 13.8, T, T + .9, 'b'))
    K('maroon', slab(-22.85, 22.85, -11.35, -10.6, T + .9, T + 1.15), slab(-22.85, -22.1, -10.6, 13.8, T + .9, T + 1.15, 'f'), slab(22.1, 22.85, -10.6, 13.8, T + .9, T + 1.15, 'f'))
    if far: K('stoneGrey', hexa([(-3.6, -14, -UP), (3.6, -14, -UP), (3.6, -10.5, -UP), (-3.6, -10.5, -UP), (-3.6, -14, .3), (3.6, -14, .3), (3.6, -10.5, T + .3), (-3.6, -10.5, T + .3)]))
    else:
        steps(K, 'stoneGrey', -3.4, 3.4, -14, -10.4, 0, T + .02, 6); K('stoneGrey', slab(-3.4, 3.4, -14, -11, -UP, 0, 'tk'))
        for s in (-1, 1): K('white', hexa([(s * 3.4 + a, y, z) for z0, z1 in ((-UP, -UP), (1, T + 1.2)) for a, y, z in ((-.45, -14, z0), (.45, -14, z0), (.45, -10.6, z1), (-.45, -10.6, z1))])); K('gold', lathe([(.5, 1), (.62, 1.5), (0, 2.3)], 6, (s * 3.4, -13.6, 0)))
    # two wings, the great hall, the upper hall
    for s in (-1, 1):
        a, b = sorted((s * 12, s * 21.5)); w = Block(K, a, b, -5, 11.5, T, 11, .55, no='bt'); w.band(1.7, far); K('stone', slab(a + .7, b - .7, -4.3, 10.8, 10.9, 11.2, 'b'))
        if not far: w.win('f', spread(a + (2.6 if s > 0 else .2), b - (.2 if s > 0 else 2.6), 2 + 1), T + 3.2, 1.3, 2.1); w.win('r' if s > 0 else 'l', spread(-4.5, 11, 4), T + 3.2, 1.3, 2.1); banner(K, s * 20.2, -3.8, 11.3, 1)
        else: w.win('f', spread(a + 1, b - 1, 2), T + 3, 1.6, 2.4, 1); w.win('r' if s > 0 else 'l', spread(-4, 10.5, 2), T + 3, 1.6, 2.4, 1)
    H = Block(K, -14.6, 14.6, -7.6, 12.6, T, 16, .95, no='bt'); H.band(2.5, far, gap=3.4); K('stone', slab(-13.4, 13.4, -6.4, 11.4, 15.8, 16.2, 'b'))
    for s in (-1, 1):
        U = spread(5.2, 13.9, 3) if not far else spread(5, 14, 2); U = [s * u for u in U]; H.win('f', U, T + 1.2, 1.4, 2.2, far); H.win('f', U, T + 5.6, 1.4, 2.4, far)
        if not far: H.win('r' if s > 0 else 'l', spread(-6, 11, 4), 11.2, 1.3, 1.5); banner(K, s * 13, -6, 16.3, 1.25); banner(K, s * 13, 11, 16.3, 1.25)
    if not far: H.win('k', spread(-13, 13, 5), T + 6, 1.5, 2.4)
    # the porch: four red columns under a gilt roof, a long lit loggia over it
    K('dark', poly([(-4, T), (4, T), (4, T + 4.3), (-4, T + 4.3)], -7.62)); K('maroon', slab(-4.9, 4.9, -10.4, -7, T + 4.2, T + 5, 'k')); K('gold', slab(-5, 5, -10.5, -10.1, T + 5, T + 5.2, 'k'))
    for x in (-4.3, -1.55, 1.55, 4.3): K('maroon', taper((x - .36, x + .36, -10.3, -9.6), T, (x - .28, x + .28, -10.2, -9.65), T + 4.2, 'bt')); far or K('gold', slab(x - .75, x + .75, -10.42, -9.5, T + 3.75, T + 4.2, 'k'))
    roof(K, 0, -8.6, 6.4, 2.9, T + 5.1, 1.5, 4.6, 1, .55, far, tip=.7); K('gold', slab(-4.8, 4.8, -9.7, -7, T + 6.5, T + 6.75, 'kb')); wheelOfLaw(K, -8.8, T + 6.7) if not far else K('gold', disc(1.1, 0, T + 8, -8.8, 8))
    K('paintBlack', slab(-3.6, 3.6, -7.3, -6, T + 7.1, T + 9.9, 'kb')); K('window', poly([(-3.2, T + 7.4), (3.2, T + 7.4), (3.2, T + 9.6), (-3.2, T + 9.6)], -7.36))
    if not far: K('maroon', [slab(x - .13, x + .13, -7.5, -7.3, T + 7.4, T + 9.6, 'kbt') for x in (-1.1, 1.1)])
    U = Block(K, -8.4, 8.4, -2.6, 9, 16, 19, .3, 'maroon', 'bt'); U.win('f', spread(-7.6, 7.6, 5 if not far else 3), 16.55, 1.7, 1.5, 1); [U.win(c, spread(-1.8, 8.2, 3), 16.55, 1.5, 1.5, 1) for c in ('' if far else 'lr')]
    roof(K, 0, 3.2, 11.6, 8.8, 18.9, 2.6, 5.2, 3.2, 1.1, far, tip=1.15)
    L = Block(K, -4.6, 4.6, .6, 5.8, 21, 22.6, .1, 'maroon', 'bt'); L.win('f', spread(-4.2, 4.2, 3), 21.7, 1.5, .7, 1)
    roof(K, 0, 3.2, 7, 5.2, 22.4, 1.9, 2.6, .3, .9, far, tip=.95); ridge(K, 0, 3.2, 2.6, .3, 24.2, .4, .85, far)
    if not far: # the flags, from the upper roof to the corners of the terrace
        for s in (-1, 1): flags(K, (s * 7.4, -2.2, 24), (s * 22.3, -10.9, T + 1.2), 2.2, 1, .35, 0 if s > 0 else 2); K('wood', tube((s * 22.3, -10.9, T), (s * 22.3, -10.9, T + 2), .12, .1, 5)); flags(K, (s * 7.4, 8.6, 24), (s * 21.3, 10.8, 11.4), 1.8, 1, .35, 1)
    return K.out(UP)

# ---------- the great stupa: 24 x 24, 28 m ----------
def eyes(K, y, z, s=1): # the eyes of the Buddha, half closed, painted on each side of the harmika; the curl between them is the figure one, unity
    P = lambda L, m: [(m * x * s, v * s + z) for x, v in (L if m > 0 else L[::-1])]
    for m in (-1, 1): # drawn for the right eye
        K('white', poly(P([(.28, -.02), (.7, -.3), (1.25, -.34), (1.8, -.12), (2.05, .14), (1.2, .16)], m), y)); K('clothBlue', poly(P([(.86, -.33), (1.42, -.33), (1.5, .16), (.8, .16)], m), y - .03)); K('dark', poly(P([(1, -.2), (1.28, -.2), (1.3, .16), (.98, .16)], m), y - .06))
        K('dark', stroke(P([(.2, -.04), (.62, .2), (1.3, .27), (2.15, .2)], m), .17 * s, y - .09), stroke(P([(.3, .66), (.8, .94), (1.4, .94), (2.05, .66)], m), .2 * s, y))
    K('paintRed', stroke(P([(.12, -.3), (-.16, -.55), (.16, -.85), (-.05, -1.15), (-.22, -1)], 1), .17 * s, y), disc(.17 * s, 0, z + .72 * s, y, 6))
def stupa(far=0):
    K = Kit(); quarter = [i * math.pi / 2 for i in range(4)]
    for a, z0, z1 in ((12, -UP, 2), (9.9, 2, 3.8), (8.3, 3.8, 5.4)): K('white', taper((-a, a, -a, a), z0, (.25 - a, a - .25, .25 - a, a - .25), z1 - .4, 'bt')); K('ochre' if a < 12 else 'maroon', slab(-a, a, -a, a, z1 - .4, z1))
    if far: K('white', lathe([(7.7, 5.3), (7.9, 7.2), (6.6, 10), (4, 12), (2, 12.4)], 10))
    else:
        for s in (-1, 1): [K('white', lathe([(1.15, 2), (1.15, 2.6), (.75, 2.7), (.95, 3.3), (.3, 4)], 6, (s * 10.9, t * 10.9, 0))) or K('gold', lathe([(.42, 3.95), (.34, 4.5), (0, 5.7)], 5, (s * 10.9, t * 10.9, 0))) for t in (-1, 1)]
        steps(K, 'stoneGrey', -2.2, 2.2, -13.6, -11.9, 0, 2.02, 4); K('stoneGrey', slab(-2.2, 2.2, -13.6, -11.9, -UP, 0, 'btk')); steps(K, 'stoneGrey', -1.8, 1.8, -11.2, -9.8, 2, 3.82, 3); steps(K, 'stoneGrey', -1.5, 1.5, -9.5, -8.2, 3.8, 5.42, 3)
        K('white', lathe([(8, 5.3), (8, 6), (7.75, 6.1), (7.9, 7.6), (7.35, 9.3), (6.1, 10.9), (4.2, 12), (2, 12.4)], 16)); K('maroon', lathe([(8.12, 5.4), (8.12, 5.85)], 16))
        # the marigolds: eight festoons round the dome, a tassel at each knot
        R = lambda z: next(a + (b - a) * (z - u) / (v - u) for (a, u), (b, v) in zip([(7.9, 7.6), (7.35, 9.3), (6.1, 10.9), (4.2, 12)], [(7.35, 9.3), (6.1, 10.9), (4.2, 12), (2, 12.4)]) if u <= z <= v) + .1
        for i in range(8):
            G = []
            for j in range(6): t = j / 5; z = 10.7 - 2.6 * 4 * t * (1 - t) * (1 if j not in (1, 4) else .95); a = (i + t) / 8 * math.tau; G.append((R(z) * math.cos(a), R(z) * math.sin(a), z))
            K('marigold', cord(G, .3)); a = i / 8 * math.tau; K('marigold', cord([(R(z) * math.cos(a), R(z) * math.sin(a), z) for z in (10.9, 9.4, 8)], .27))
    K('gold', taper((-2.55, 2.55, -2.55, 2.55), 12.1, (-2.7, 2.7, -2.7, 2.7), 16, 'b')); K('maroon', slab(-3.1, 3.1, -3.1, 3.1, 16, 16.35)); K('gold', slab(-3.35, 3.35, -3.35, 3.35, 16.35, 16.75))
    for a in quarter: e = Kit(); eyes(e, -2.76, 14.35, 1.08); K.add(e, rz=a)
    if far: K('gold', lathe([(2.2, 16.7), (.7, 23.2)], 8))
    else:
        n = 8; P = []
        for i in range(n): r = 2.35 - 1.6 * i / n; z = 16.7 + 6.4 * i / n; P += [(r, z), (r, z + .42), (r - .38, z + .45)]
        K('gold', lathe(P, 8))
        for i, (x, y) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))): flags(K, (x * .7, y * .7, 23.2), (x * 10.7, y * 10.7, 5.4), 1.6, 1.05, .3, i, 5, .06) # to the four corners: the eyes stay clear
    K('gold', lathe([(1.9, 23.4), (1.95, 23.7), (.5, 24.5), (.35, 25)], 6 if far else 10), lathe([(.62, 25), (.72, 25.6), (.2, 26.2), (.3, 26.6), (0, 28)], 5 if far else 7)); K('maroon', lathe([(1.8, 22.75), (1.86, 23.4)], 6 if far else 10))
    return K.out(UP)

# ---------- the gate over the road ----------
def gate():
    K = Kit()
    for s in (-1, 1):
        g = lambda a, b: tuple(sorted((s * a, s * b))); c = 15.9
        K('stoneGrey', taper((*g(13.8, 18), -2.5, 2.5), -1, (*g(13.9, 17.9), -2.4, 2.4), 1.5, 'b')); K('white', taper((*g(14, 17.8), -2.2, 2.2), 1.5, (*g(14.15, 17.65), -2, 2), 4, 'bt')); K('maroon', taper((*g(14.05, 17.75), -2.12, 2.12), 4, (*g(14.3, 17.5), -1.85, 1.85), 10.6, 'bt'))
        K('gold', slab(*g(13.9, 17.9), -2.3, 2.3, 3.8, 4.2), slab(*g(14, 17.8), -2.15, 2.15, 9.2, 9.55), slab(*g(13.85, 17.95), -2.3, 2.3, 10.4, 10.9))
        for t in (0, math.pi): # a painted panel on both faces: gilt frame, blue field, the endless knot reduced to a lozenge
            p = Kit(); p('gold', poly([(-1.15, 4.9), (1.15, 4.9), (1.15, 8.6), (-1.15, 8.6)], -2.14)); p('clothBlue', poly([(-.9, 5.15), (.9, 5.15), (.9, 8.35), (-.9, 8.35)], -2.18)); p('gold', poly([(0, 5.7), (.62, 6.75), (0, 7.8), (-.62, 6.75)], -2.22)); p('paintRed', poly([(0, 6.25), (.32, 6.75), (0, 7.25), (-.32, 6.75)], -2.26)); K.add(p, x=s * c, rz=t)
    # the beams: maroon, their painted cartouches, the dentils that carry the roof
    K('maroon', slab(-18.4, 18.4, -1.2, 1.2, 10.9, 12.5), slab(-17.6, 17.6, -1.5, 1.5, 13.1, 14)); K('gold', slab(-18.6, 18.6, -1.35, 1.35, 12.5, 12.75), slab(-18.6, 18.6, -1.32, 1.32, 10.75, 11))
    for t in (0, math.pi):
        p = Kit()
        for i, x in enumerate((-11.4, -7.4, 7.4, 11.4)): p('gold', poly([(x - 1.75, 11.75), (x - 1.35, 11.15), (x + 1.35, 11.15), (x + 1.75, 11.75), (x + 1.35, 12.35), (x - 1.35, 12.35)], -1.26)); p(('clothBlue', 'clothGreen')[i in (1, 2)], poly([(x - 1.35, 11.75), (x - 1.1, 11.35), (x + 1.1, 11.35), (x + 1.35, 11.75), (x + 1.1, 12.15), (x - 1.1, 12.15)], -1.31))
        p('sign', slab(-4.6, 4.6, -1.5, -1.2, 11, 12.45, 'k')); p('gold', poly([(-4.9, 10.8), (4.9, 10.8), (4.9, 12.7), (-4.9, 12.7)], -1.4)); p('maroon', [stroke([(x - .55, 12.1), (x + .55, 12.1)], .16, -1.55) for x in spread(-4.2, 4.2, 5)], [stroke([(x + a, 12.1), (x + a, 11.4 - .15 * (i % 2)), (x + a - .3, 11.35)], .16, -1.55) for i, x in enumerate(spread(-4.2, 4.2, 5)) for a in (.3, -.1)])
        p(CLOTH[0], [slab(x - .3, x + .3, -2.1, -1.2, 12.75, 13.35, 'kb') for x in spread(-17.5, 17.5, 12)[::2]]); p('clothGreen', [slab(x - .3, x + .3, -2.1, -1.2, 12.75, 13.35, 'kb') for x in spread(-17.5, 17.5, 12)[1::2]]); K.add(p, rz=t)
        for i in range(6): a = -13.5 + 4.5 * i; K('marigold', cord([(a + 4.5 * u, (1 if t else -1) * 1.45, 10.95 - 4 * 1.05 * u * (1 - u)) for u in (0, .25, .5, .75, 1)], .17))
    roof(K, 0, 0, 20.4, 4.3, 13.9, 2.1, 11.5, 1.6, 1.3, tip=1.3); K('maroon', slab(-9.8, 9.8, -1.5, 1.5, 15.8, 17.4, 'b')); roof(K, 0, 0, 12.6, 3.7, 17.2, 1.9, 5.8, 1.4, 1.15, tip=1.15); K('maroon', slab(-4.6, 4.6, -1.35, 1.35, 18.9, 20.6, 'b')); roof(K, 0, 0, 7, 3.1, 20.4, 1.9, 3.2, .25, 1, tip=1); ridge(K, 0, 0, 3.2, .25, 22.3, .45, 1.15)
    K('window', [shift(poly([(x - .8, 16.1), (x + .8, 16.1), (x + .8, 17), (x - .8, 17)], -1.55), rz=t) for x in (-7, -3.5, 0, 3.5, 7) for t in (0, math.pi)])
    return K.out(1)

# ---------- the prayer-wheel gallery and its wheels ----------
WHEELS = [-2.25, -.75, .75, 2.25]; SEAT = .8
def gallery():
    K = Kit(); K('stone', slab(-3, 3, -.8, .8, -1, .62, 'b')); K('maroon', slab(-3, 3, -.86, .8, .62, .78, 'bk')); K('white', slab(-3, 3, .55, .8, .78, 3.1, 'bt')); K('maroon', slab(-3, 3, .5, .84, 2.5, 3.1, 'bt'))
    for i, x in enumerate(WHEELS): K('gold', disc(.17, x, 2.8, .46, 6)); K(CLOTH[(0, 4, 3, 0)[i]], poly([(x - .55, .95), (x + .55, .95), (x + .55, 2.4), (x - .55, 2.4)], .52))
    for x in (-1.5, 1.5): K('maroon', slab(x - .12, x + .12, -.72, -.48, .78, 2.75, 'bt')); K('gold', slab(x - .14, x + .14, -.76, -.46, 1.1, 1.24)); K('clothBlue', hexa([(x - .16, -.74, 2.45), (x + .16, -.74, 2.45), (x + .16, -.46, 2.45), (x - .16, -.46, 2.45), (x - .6, -.74, 2.8), (x + .6, -.74, 2.8), (x + .6, -.46, 2.8), (x - .6, -.46, 2.8)])); K('dark', slab(x - .05, x + .05, -.48, .6, 2.85, 2.95, 'kf'))
    K('maroon', slab(-3, 3, -.78, -.42, 2.78, 3.1)); K('gold', [disc(.12, x, 2.94, -.82, 6) for x in spread(-3, 3, 8)])
    P = [(-1.25, 3.0), (-1.2, 3.2), (-.35, 3.62), (0, 4.02), (.35, 3.62), (1.2, 3.2), (1.25, 3.0)]; bm = loft([[(x, y, z) for x in (-3, 3)] for y, z in P], False); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.faces[:][2].normal.z < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    K('tin', bm); K('woodDark', slab(-3, 3, -1.2, 1.2, 2.98, 3.08, 'fk')); K('gold', slab(-3, 3, -1.3, -1.18, 2.96, 3.16), slab(-3, 3, -.12, .12, 3.92, 4.14, 'b'))
    return K.out(1)
def prayerWheel(k): # the lathe's faces go to two materials by turns; on the painted ones a gilt sign, so that the turning is seen
    K = Kit(); n = 8; A = lambda i: (i - .5) / n * math.tau; main = ('paintRed', 'paintGreen')[k]
    for i in range(n):
        a, b = A(i), A(i + 1); r = .52; K('clothOchre' if i % 4 == 2 else 'clothWhite' if i % 4 == 0 else main, loft([[(r * math.cos(t), r * math.sin(t), z) for t in (a, b)] for z in (.3, 1.62)], False))
        if i % 2: p = Kit(); p('gold', stroke([(-.15, 1.4), (.15, 1.4)], .09, -.5), stroke([(.06, 1.4), (.06, .95), (-.12, .75), (.1, .52)], .09, -.5)); K.add(p, rz=(a + b) / 2 + math.pi / 2)
        else: p = Kit(); p(main, disc(.15, 0, .96, -.5, 6)); K.add(p, rz=(a + b) / 2 + math.pi / 2)
    ph = -.5 / n * math.tau; K('gold', lathe([(.2, .1), (.55, .14), (.55, .3), (.5, .32)], n, turn=ph), lathe([(.5, 1.6), (.55, 1.62), (.55, 1.76), (.12, 1.84)], n, turn=ph)); K('iron', lathe([(.07, 0), (.07, .12)], 5), lathe([(.12, 1.8), (.07, 1.9), (0, 1.9)], 5)); return K.out()

# ---------- cloth ----------
def darchor(k): # the pole stands on the axis, the cloth leaves it towards +x: seen square from along the road
    K = Kit(); K('wood', drop(tube((0, 0, -.6), (0, 0, 10.6), .11, .07, 5), 'bt')); K('gold', lathe([(.09, 10.5), (.24, 10.72), (.06, 10.9), (0, 11.3)], 5)); K('stoneGrey', taper((-.45, .45, -.45, .45), -.6, (-.3, .3, -.3, .3), .5, 'b'))
    n = 8; W = lambda t, u: (.08 + 1.4 * u - .1 * u * math.sin(t * 7 + k), u * .3 * math.sin(t * 9 + k * 1.3) - .1 * u, 1.3 + 9 * t - .12 * u)
    q = lambda z, t0, t1, u0, u1, m: K(z, loft([[W(t0 + (t1 - t0) * i / m, u) for u in (u0, u1)] for i in range(m + 1)], False))
    q(CLOTH[k], 0, .86, 0, 1, n - 1); q(CLOTH[(k + 1) % 5] if k != 4 else 'clothRed', .86, 1, 0, 1, 1)
    for i in range(4): t = .1 + i * .22; a, b, c = [Vector(W(t + d, 1)) for d in (0, .05, .025)]; bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in (a, c + Vector((.5, -.12, -.16)), b)]); K(CLOTH[(k + 2 + i) % 5], bm) # ribbons of the free edge
    return K.out(.6)
def roadFlags(k):
    K = Kit()
    for s in (-1, 1): K('wood', drop(tube((s * 14.5, 0, -1), (s * 14.5, 0, 13), .2, .13, 6), 'bt')); K('gold', lathe([(.16, 12.9), (.36, 13.2), (.1, 13.5), (0, 14)], 6, (s * 14.5, 0, 0))); K('wood', tube((s * 14.5, -3.6, 12.75), (s * 14.5, 3.6, 12.75), .1, .1, 4)); K('stoneGrey', taper((s * 14.5 - .65, s * 14.5 + .65, -.8, .8), -1, (s * 14.5 - .45, s * 14.5 + .45, -.55, .55), .9, 'b')); K('clothRed', drop(tube((s * 14.5, 0, 1.4), (s * 14.5, 0, 4.4), .24, .22, 6), 'bt'))
    # (depth at the left pole, at the right pole, sag, first colour): the ropes cross like the ribs of a fan
    for a, b, sag, c in (((-3.4, -.6, 1.95, 0), (0, 0, 1.2, 2), (.6, 3.4, 2, 4)), ((-.3, -3.4, 1.9, 0), (-.15, -1.7, 1.3, 3), (0, 0, 2.05, 1), (.15, 1.7, 1.5, 4), (.3, 3.4, 1.9, 2)))[k]: flags(K, (-14.5, a, 12.8), (14.5, b, 12.8), sag, 1, .3, c, 8, .055, 1)
    return K.out(1)

# ---------- the hill town: a slope of 70 x 45 m that rises 26 m ----------
DEEP = 6
def house(w, d, h, wall, top, far=0, seed=0, foot=3.5, steep=.34): # front towards -y, the ridge along x; two storeys, some panes lit
    K = Kit(); rnd = random.Random(seed); e = .7; r = (d / 2 + e) * 2 * steep; K(wall, slab(-w / 2, w / 2, -d / 2, d / 2, -foot, h, 'bt'))
    for s in (-1, 1): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((s * w / 2, -s * d / 2, h), (s * w / 2, s * d / 2, h), (s * w / 2, 0, h + d * steep))]); K(wall, bm)
    P = [(-d / 2 - e, h - 2 * e * steep), (0, h + d * steep), (d / 2 + e, h - 2 * e * steep)]; a, b = -w / 2 - e, w / 2 + e
    for (y0, z0), (y1, z1) in zip(P, P[1:]): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((a, y0, z0 + .25), (b, y0, z0 + .25), (b, y1, z1 + .25), (a, y1, z1 + .25))]); K(top, bm)
    n = max(2, round(w / 2.6)); lit = lambda: 'fire' if rnd.random() < .3 else 'window'
    for z in (1, h / 2 + .7):
        if far: K('window', poly([(-w / 2 + 1, z + .2), (w / 2 - 1, z + .2), (w / 2 - 1, z + 1.3), (1 - w / 2, z + 1.3)], -d / 2 - .05)); continue
        for x in spread(-w / 2 + .3, w / 2 - .3, n): K('woodDark', poly([(x - .75, z - .1), (x + .75, z - .1), (x + .75, z + 1.75), (x - .75, z + 1.75)], -d / 2 - .06)); K(lit(), poly([(x - .52, z + .1), (x + .52, z + .1), (x + .52, z + 1.5), (x - .52, z + 1.5)], -d / 2 - .12))
        for s in (-1, 1): K(lit(), shift(poly([(-.6, z), (.6, z), (.6, z + 1.5), (-.6, z + 1.5)], -w / 2 - .08), rz=s * math.pi / 2))
    if far: return K
    K('white', slab(a, b, P[0][0] - .02, P[0][0] + .12, P[0][1] - .08, P[0][1] + .26, 'kb')); x = w * .3 * (-1 if seed % 2 else 1); K('brick', slab(x - .45, x + .45, .4, 1.3, h + d * steep * .6, h + d * steep + 1.2, 'b'))
    if seed % 3 == 0: K('wood', slab(-w / 2, w / 2, -d / 2 - 1.3, -d / 2, h / 2 + .1, h / 2 + .3, 'k'), slab(-w / 2, w / 2, -d / 2 - 1.3, -d / 2 - 1.15, h / 2 + .9, h / 2 + 1.05), [slab(x - .1, x + .1, -d / 2 - 1.3, -d / 2 - 1.1, -.5, h / 2 + 1, 'kbt') for x in (-w / 2 + .1, 0, w / 2 - .1)]) # a balcony on posts
    return K
def fir(K, x, y, z, h, far=0): # a cryptomeria seen from afar: three broken cones
    if far: K('leafDark', lathe([(h * .19, z + h * .1), (0, z + h)], 5, (x, y, 0))); return
    K('bark', lathe([(.3, z - 2), (.25, z + h * .2)], 4, (x, y, 0))); [K('leafDark', lathe([(0, z + h * b), (h * r, z + h * a), (0, z + h * c)], 6, (x, y, 0), turn=a * 9)) for a, b, c, r in ((.12, .2, .55, .21), (.36, .42, .78, .165), (.6, .64, 1, .11))]
def church(far):
    K = house(15, 8, 6, 'stone', 'paintGreen', far, 1, 5, .62); t = Kit(); t('stone', slab(-2.2, 2.2, -2.2, 2.2, -5, 12.5, 'bt')); t('cream', slab(-2.5, 2.5, -2.5, 2.5, 12.3, 12.9)); t('paintGreen', lathe([(3.4, 12.9), (1.5, 15.5), (0, 22)], 4, turn=math.pi / 4)); t('gold', slab(-.12, .12, -.12, .12, 21.6, 23.6), slab(-.6, .6, -.12, .12, 22.6, 22.85))
    for a in range(4): t('dark', shift(poly([(-.8, 8.6), (.8, 8.6), (.8, 10.6), (0, 11.6), (-.8, 10.6)], -2.26), rz=a * math.pi / 2)); t('fire', shift(poly([(-.6, 4), (.6, 4), (.6, 6), (0, 6.9), (-.6, 6)], -2.26), rz=a * math.pi / 2))
    return K.add(t, x=-7.6, y=-3)
def mansion(far): # the long white house on the crest, its lantern in the middle
    K = house(25, 9, 9, 'white', 'tin', far, 2, 6, .3)
    if not far: K('cream', slab(-12.7, 12.7, -4.7, 4.7, 4.6, 4.95, 'k'))
    c = Kit(); c('white', slab(-3.6, 3.6, -6.4, 0, -6, 12, 'btk')); c('maroon', slab(-3.8, 3.8, -6.6, .2, 11.8, 12.2)); c('tin', lathe([(5.6, 12.1), (2.2, 14.6)], 4, (0, -3.1, 0), math.pi / 4)); c('white', slab(-1.4, 1.4, -4.5, -1.7, 14, 17, 'bt')); c('tin', lathe([(2.7, 16.9), (.9, 18.4), (0, 21.5)], 4, (0, -3.1, 0), math.pi / 4)); c('gold', lathe([(.25, 21), (.3, 21.6), (0, 23)], 5, (0, -3.1, 0)))
    for z in (1, 4.9, 8.8): c('woodDark', poly([(-2.5, z - .15), (2.5, z - .15), (2.5, z + 2.1), (-2.5, z + 2.1)], -6.46)); [c('fire' if z == 4.9 else 'window', poly([(x - .6, z), (x + .6, z), (x + .6, z + 1.9), (x - .6, z + 1.9)], -6.52)) for x in (-1.6, 0, 1.6)]
    c('fire', [shift(shift(poly([(-.6, 14.9), (.6, 14.9), (.6, 16.5), (-.6, 16.5)], -1.45), rz=a * math.pi / 2), y=-3.1) for a in range(4)]); return K.add(c)
def village(k, far=0):
    K = Kit(); rnd = random.Random(40 + k); rise = 6.5; dep = 9; WALL = ['cream', 'white', 'ochre', 'cream', 'stone', 'white']; H = []
    for i in range(5): # the terraces: each step in three lengths out of line, walls of stone and banks of grass
        z = i * rise - (.3 if i == 0 else 0); cut = [-35, -12 + rnd.uniform(-5, 5), 12 + rnd.uniform(-5, 5), 35]
        for j in range(3):
            y = -22.5 + i * dep + (rnd.uniform(-1.2, 1.2) if i else 0); a, b = cut[j], cut[j + 1]; e = .12 * (j % 2); b0 = -DEEP; stone = (i + j + k) % 3 != 0; dz = -.5 * ((i + j) % 2) if i else 0
            if not i: K('grass', slab(a, b, y, 22.5, b0, z, 'bklr' if j == 1 else 'bkr' if j == 0 else 'bkl')); continue
            low = (i - 1) * rise - 1; no = 'bkt'; F = (a - e, b + e, y, 22.5)
            K('stoneGrey' if stone else 'grass', taper(F if stone else (F[0], F[1], y - 2.4, 22.5), low, F, z + dz, no)); K('grass', slab(F[0], F[1], y, 22.5, z + dz - .01, z + dz, 'bkflr'))
            if stone and not far: K('stone', slab(F[0] - .1, F[1] + .1, y - .2, y + .4, z + dz - .1, z + dz + .55, 'bk'))
    TOP = {0: (2, -2, church), 1: (4, 0, mansion), 2: (3, 9, None)}[k]
    rows = {0: ([-20, 14], [-24, -4, 20], [18], [-22, 2, 24], [-10, 12]), 1: ([-16, 8, 26], [-25, 2, 22], [-14, 12], [-24, -3, 24], []), 2: ([-22, 0, 22], [-12, 13], [-25, -4, 23], [-15, 8], [-6, 18])}[k]; s = k * 20
    for i, r in enumerate(rows):
        for x in r: s += 1; w = rnd.uniform(9.5, 14); d = 6.4; x += rnd.uniform(-1.5, 1.5); K.add(house(w, d, rnd.uniform(5.6, 7.6), WALL[s % 6], ('paintRed', 'paintGreen', 'tin')[s % 3], far, s), x=x, y=-22.5 + i * dep + 5.1, z=i * rise - .3, rz=rnd.uniform(-.17, .17))
    if TOP[2]: K.add(TOP[2](far), x=TOP[1] + (0 if k else -3), y=-17.5 + TOP[0] * dep, z=TOP[0] * rise - .2)
    T = [(-33, 0, 11), (31, 1, 13), (6, 1, 10), (-32, 2, 12), (33, 3, 12), (-31, 4, 14), (30, 4, 15), (-20, 4, 12), (0 if k == 2 else 19, 4, 13)]
    for x, i, h in T[:: 2 if far else 1]: fir(K, x + rnd.uniform(-1, 1), -22.5 + i * dep + 6.5, i * rise - .3, h, far)
    return K.out(DEEP)

# ---------- the carved boulder ----------
def mani(k):
    K = Kit(); bm = ball(4, (1.12, .82, .82), (0, .2, 2.2), .22, .35, 11 + 9 * k, 2)
    P = [(0, -2.2, 0, 0), (2.95, -1.85, .62, 1), (-2.95, -1.85, -.62, 2)] # the three dressed faces: a point of the plane, its turn
    for x, y, rz, _ in P: n = Vector((math.sin(rz), -math.cos(rz), .0)); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(x, y, 0), plane_no=n, clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
    g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -.6), plane_no=(0, 0, -1), clear_outer=True); bmesh.ops.dissolve_limit(bm, angle_limit=.3, verts=bm.verts, edges=bm.edges); K('rock', bm)
    S = ([(-.4, .8), (.4, .8)], [(.2, .8), (.2, .1), (-.25, -.2), (.15, -.75)], [(-.25, .8), (-.25, .3)], [(-.4, 1.15), (0, 1.02), (.4, 1.15)]), ([(-.45, .85), (.45, .85)], [(-.2, .85), (-.2, -.1), (.3, -.35), (.3, -.8)], [(.3, .85), (.3, .2)]), ([(-.45, .7), (.4, .9)], [(0, .8), (0, 0), (-.35, -.4), (.35, -.7)], [(.3, .35), (0, .1)]) # signs that recall carved letters and write nothing
    for i, (x, y, rz, z, h) in enumerate(((-1.86, -2.2, 0, 2.4, 1.6), (0, -2.2, 0, 2.7, 1.85), (1.86, -2.2, 0, 2.4, 1.6), (3.6, -1.38, .62, 2.1, 1.4), (-3.6, -1.38, -.62, 2.1, 1.4))):
        c = (i + 1 + 2 * k) % 5; p = Kit(); w = .86; e = .24; p(CLOTH[c], drop(prism([(-w, e - h), (e - w, -h), (w - e, -h), (w, e - h), (w, h - e), (w - e, h), (e - w, h), (-w, h - e)], -.14, .9), 'k')); p('gold' if c != 1 and c != 4 else 'maroon', [stroke([(a * 1.35, b * h * .82) for a, b in l], .22, -.17) for l in S[(i + k) % 3]]); K.add(p, x=x, y=y, z=z, rz=rz)
    A, B = (-2.6, .3, 4.3), (2.7, .5, 4.2)
    for x, y, z in (A, B): K('wood', drop(tube((x, y, z - .9), (x, y, z + 2.6), .08, .06, 4), 'bt'))
    flags(K, (A[0], A[1], A[2] + 2.5), (B[0], B[1], B[2] + 2.5), .7, .8, .15, 0, 4, .05, .1); return K.out(.6)

SETS = {'monastery': monastery(), 'monasteryFar': monastery(1), 'stupa': stupa(), 'stupaFar': stupa(1), 'gate': gate(), 'gallery': gallery(), **{f'wheel{k}': prayerWheel(k) for k in range(2)}, **{f'darchor{k}': darchor(k) for k in range(5)}, **{f'roadFlags{k}': roadFlags(k) for k in range(2)}, **{f'village{k}{"Far" if f else ""}': village(k, f) for k in range(3) for f in (0, 1)}, **{f'mani{k}': mani(k) for k in range(2)}}
look = [a[5:] for a in sys.argv if a.startswith('look:')]
if not look: export(SETS, 'steam_himal')
else: # a quick drawing of each shape, faces seen from behind left out
    TONE = dict(gold=0xe8b040, maroon=0x8c3228, marigold=0xffa628, fire=0xff8a30, white=0xece4d0, cream=0xe6d6b2, ochre=0xcc9862, stone=0xc2b498, stoneGrey=0x9aa096, rock=0x948b7e, paintBlack=0x2e3336, dark=0x1e2122, window=0xb09060, tin=0x98705e, paintGreen=0x336342, paintRed=0xc04030, wood=0xb08458, woodDark=0x785e4a, bark=0x604838, leafDark=0x48684c, grass=0x6a7e46, clothRed=0xb84c3e, clothOchre=0xd8a23e, clothBlue=0x54768e, clothWhite=0xf0e8d4, clothGreen=0x4c8a58, brick=0xa8503c, iron=0x4c5456, sign=0xe4d8b8)
    sc = C.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x, sc.render.resolution_y = 800, 560; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'OBJECT'; sc.view_settings.exposure = 1; sh.show_shadows = True; sc.display.light_direction = (-.5, -.6, .6); sc.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); sc.world = w; w.color = (.35, .5, .7); sh.background_type = 'WORLD'
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.angle = .7; cam.data.clip_end = 2000; C.collection.objects.link(cam); sc.camera = cam
    for n, S in SETS.items():
        for o in C.collection.objects: o.hide_render = True
        lo, hi, T = [1e9] * 3, [-1e9] * 3, 0
        for z, o in S:
            o.hide_render = False; c = TONE[z]; o.color = [((c >> k & 255) / 255) ** 2.2 for k in (16, 8, 0)] + [1]; o.data.calc_loop_triangles(); T += len(o.data.loop_triangles)
            for v in o.data.vertices:
                for i in range(3): lo[i] = min(lo[i], v.co[i]); hi[i] = max(hi[i], v.co[i])
        print('LOOK', n, T, [round(a, 1) for a in lo], [round(a, 1) for a in hi]); m = Vector((a + b) / 2 for a, b in zip(lo, hi)); r = (Vector(hi) - Vector(lo)).length / 2 / math.sin(.27); sh.show_backface_culling = not any(z.startswith('cloth') for z, _ in S)
        for j, d in enumerate(((.45, -1, .1), (-.9, .8, .3))[: 2 if n in ('monastery', 'gate', 'mani1') else 1]): d = Vector(d).normalized(); cam.location = m + d * r; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = look[0] + '/' + n + ('_b' if j else '') + '.png'; bpy.ops.render.render(write_still=True)
