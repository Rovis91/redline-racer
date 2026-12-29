# The works and sculptures of "dante" (Dante's Descent), modelled by script: mine timber, gothic stone, tombs, petrified trees, basalt, ice, Lucifer, the ore cart.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/dante.py -- src/maps/dante/shapes-dante-blender.js
# Metres, origin at the foot; y = -Z of the game: a front at y < 0 looks towards +Z. What spans the road: x across it. Zones = SKIN_DANTE
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
PI = math.pi

class Kit: # gathers volumes by zone
    def __init__(k): k.z = {}
    def __call__(k, zone, *L):
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b)
            else: k.z.setdefault(zone, []).append(b)
        return k
    def out(k): return [(z, bake(obj(join(L)), ('TRIANGULATE', {}))) for z, L in k.z.items()]
def shift(bm, x=0, y=0, z=0, rz=0, s=1): # moves, turns and scales a volume, or a list of volumes
    if isinstance(bm, (list, tuple)): return [shift(b, x, y, z, rz, s) for b in bm]
    c, n = math.cos(rz), math.sin(rz)
    for v in bm.verts: a, b = v.co.x * s, v.co.y * s; v.co = Vector((a * c - b * n + x, a * n + b * c + y, v.co.z * s + z))
    return bm
def lean(bm, ax, ay, at=(0, 0, 0)): # tilts round a point
    from mathutils import Euler; q = Euler((ax, ay, 0)).to_matrix()
    for v in bm.verts: v.co = q @ (v.co - Vector(at)) + Vector(at)
    return bm
def hexa(P): # a box from its eight corners, the four of the bottom then the four of the top, both turning the same way
    bm = bmesh.new(); V = [bm.verts.new(p) for p in P]; [bm.faces.new([V[i] for i in q]) for q in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def slab(x0, x1, y0, y1, z0, z1): return hexa([(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])
def taper(A, z0, B, z1): return hexa([(x, y, z) for (x0, x1, y0, y1), z in ((A, z0), (B, z1)) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])
def hull(P): bm = bmesh.new(); [bm.verts.new(p) for p in P]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def beam(a, b, w): return tube(a, b, w * .707, w * .707, 4)
def pyr(x, y, z, r, h, n=4): return tube((x, y, z), (x, y, z + h), r * 1.41 if n == 4 else r, .03, n)
def spire(K, x, y, z, w, h, zone='stone'): K(zone, slab(x - w, x + w, y - w, y + w, z, z + h * .35), slab(x - w * 1.25, x + w * 1.25, y - w * 1.25, y + w * 1.25, z + h * .35, z + h * .4)); K(zone, shift(pyr(0, 0, 0, w, h * .6), x, y, z + h * .4, PI / 4)) # a pinnacle
def curve(w, spring, rise, n=6, R=1.35): # the inner line of a pointed arch from its left springing to the right one, [(x, z)]
    r = w * R; a1 = math.acos((w - r) / r); top = r * math.sin(a1); L = [(-w + r + r * math.cos(PI + (a1 - PI) * i / n), spring + rise * r * math.sin(PI + (a1 - PI) * i / n) / top) for i in range(n + 1)]
    return L + [(-x, z) for x, z in reversed(L[:-1])]
def band(w, spring, rise, t, y0, y1, n=6, R=1.35, uneven=0): # its ring of stones, t thick
    A, B = curve(w, spring, rise, n, R), curve(w + t, spring, rise + t * 1.25, n, R); L = []
    for i in range(len(A) - 1):
        u = uneven * (i % 2); P = [A[i], A[i + 1], B[i + 1], B[i]]; L.append(hexa([(x, y, z) for y in (y0 - u, y1 + u) for x, z in P]))
    return L
def panel(w, h, spring, rise, W, y0, y1, n=5): # a wall 2W wide, h high, pierced by a pointed opening 2w wide
    P = [(-W, 0), (-w, 0)] + curve(w, spring, rise, n) + [(w, 0), (W, 0), (W, h), (-W, h)]; return prism(P, y0, y1)
def fill(w, spring, rise, y0, y1, z0=0): return prism([(-w, z0)] + curve(w, spring, rise, 4) + [(w, z0)], y0, y1) # the opening itself, filled
def rocks(seed, n, X, Y, s0, s1, z=0): # loose stones on a footprint
    rnd = random.Random(seed); L = []
    for _ in range(n): r = rnd.uniform(s0, s1); L.append(ball(r, (rnd.uniform(.8, 1.4), rnd.uniform(.8, 1.3), rnd.uniform(.6, .9)), (rnd.uniform(-X, X), rnd.uniform(-Y, Y), z + r * .25), .5, .9 / r, rnd.random() * 99, 1))
    return L
def split(seed, w, d, h, n=9, top=.5, base=-1): # one large broken rock standing on w x d, h high: a prism cut by leaning planes
    rnd = random.Random(seed); bm = taper((-w / 2, w / 2, -d / 2, d / 2), base, (-w * top / 2, w * top / 2, -d * top / 2, d * top / 2), h)
    for i in range(n):
        a = i / n * math.tau + rnd.uniform(-.4, .4); q = Vector((math.cos(a), math.sin(a), rnd.uniform(.05, .7))).normalized(); p = Vector((math.cos(a) * w * rnd.uniform(.28, .42), math.sin(a) * d * rnd.uniform(.28, .42), h * rnd.uniform(.35, .75)))
        g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=q, clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def shaft(x, y, z0, z1, r, n=6): return tube((x, y, z0), (x, y, z1), r, r, n)

# ---------- the mine ----------
def timber(): # frame of a gallery: 26 m clear, 13 m high; stretched across by the placing
    K = Kit(); K('wood', [hexa([(s * a, y, z) for z, xs in ((-1, (13.2, 14.3)), (13, (12.6, 13.7))) for a, y in ((xs[0], -.55), (xs[1], -.55), (xs[1], .55), (xs[0], .55))]) for s in (-1, 1)], slab(-15, 15, -.6, .6, 13, 14.2))
    K('woodDark', [beam((s * 12.9, y, 8.5), (s * 8.2, y, 13.1), .7) for s in (-1, 1) for y in (0,)], [slab(x, x + 1.5, -1.6, 1.6, 14.2, 14.5) for x in range(-14, 14, 3)]); K('iron', [slab(s * 13.1 - .8, s * 13.1 + .8, -.65, .65, z, z + .3) for s in (-1, 1) for z in (12.3, 8.3)]); return K.out()
def trestle(): # bent under a wooden deck: 40 m wide, 45 m deep, top at 0
    K = Kit(); K('wood', slab(-20, 20, -.6, .6, -1.5, -.3), [beam((x, 0, -1), (x * 1.25, 0, -45), .9) for x in (-18, -9, 0, 9, 18)])
    for z in (-12, -24, -36): K('woodDark', slab(-20 - z * -.1, 20 + z * -.1, -.75, .75, z, z + .8), [beam((s * 18 * 1.05, .5, z + 11), (0, .5, z + .5), .5) for s in (-1, 1)])
    return K.out()
def winch(): # 6 x 12 x 9 m: head frame, drum, ore bucket
    K = Kit(); K('wood', [beam((sx * 2.4, sy * 4.5, 0), (sx * 1.4, sy * .9, 8), .7) for sx in (-1, 1) for sy in (-1, 1)], slab(-2.2, 2.2, -1.4, 1.4, 7.8, 8.4)); K('woodDark', [slab(sx * 2 - .25, sx * 2 + .25, -4, 4, 3, 3.5) for sx in (-1, 1)], slab(-2.9, 2.9, -5.8, 5.8, -.6, .35))
    K('iron', tube((-1.7, 0, 7), (1.7, 0, 7), 1.1, 1.1, 10), tube((-2, 3.2, 1.7), (2, 3.2, 1.7), .25, .25, 6), [tube((x, 3.2, 1.7), (x + .25, 3.2, 1.7), 1.2, 1.2, 10) for x in (-1.6, 1.35)], beam((0, 0, 6), (0, 0, 2.4), .12), lathe([(.5, .9), (.95, 1.2), (1.05, 2.3), (.9, 2.3), (.4, 1.2)], 8)); K('rope', tube((-1.3, 3.2, 1.7), (1.3, 3.2, 1.7), .8, .8, 9)); K('rock', rocks(3, 6, 2, 4.6, .4, .8, .3)); return K.out()
def hut(): # 18 m front, 12 deep, 11 high: miners' lodging on stone footing
    K = Kit(); K('stone', slab(-9, 9, -5.5, 6, -2, 1.1)); K('wood', slab(-8.6, 8.6, -5, 6, 1.1, 5.6))
    for s in (-1, 1): K('woodDark', hexa([(-9.4, s * 6 + .4, 5.2), (9.4, s * 6 + .4, 5.2), (9.4, .4, 9.6), (-9.4, .4, 9.6), (-9.4, s * 6 + .4, 5.6), (9.4, s * 6 + .4, 5.6), (9.4, .4, 10), (-9.4, .4, 10)]))
    K('wood', [hexa([(x, y, z) for x, y, z in ((x0, -5, 5.5), (x0 + .3, -5, 5.5), (x0 + .3, 6, 5.5), (x0, 6, 5.5), (x0, .2, 9.7), (x0 + .3, .2, 9.7), (x0 + .3, .6, 9.7), (x0, .6, 9.7))]) for x0 in (-8.6, 8.3)])
    K('ember', [slab(x - .7, x + .7, -5.12, -5, 2.6, 4.2) for x in (-6, -2.6, 5.8)]); K('woodDark', slab(.8, 2.9, -5.2, -5, 1.1, 4.2), [slab(x - .95, x + .95, -5.2, -5.02, z, z + .25) for x in (-6, -2.6, 5.8) for z in (2.35, 4.2)], [slab(x - .2, x + .2, -5.25, -5, 1.1, 5.6) for x in (-8.4, -4.3, .2, 4, 8.4)]); K('iron', tube((5, 2, 7), (5, 2, 11), .4, .4, 7)); K('rock', rocks(5, 5, 8, 1, .4, .8, 0)); return K.out()
def cartload(): # static mine tub, 4.2 x 2.2 x 2.4 m, x along its rails
    K = Kit(); K('iron', hexa([(-1.5, -.7, .8), (1.5, -.7, .8), (1.5, .7, .8), (-1.5, .7, .8), (-2, -1, 2), (2, -1, 2), (2, 1, 2), (-2, 1, 2)]), [tube((x, y - .1, .42), (x, y + .1, .42), .42, .42, 10) for x in (-1, 1) for y in (-.7, .7)], slab(-2, 2, -.5, .5, .55, .8)); K('rock', rocks(8, 9, 1.5, .6, .35, .55, 1.95)); return K.out()
def crates(): # 5 x 4 x 3 m
    K = Kit(); K('wood', shift(slab(-1, 1, -1, 1, 0, 1.9), -1.2, 0, 0, .1), shift(slab(-.9, .9, -.9, .9, 0, 1.7), 1.2, .3, 0, -.2), shift(slab(-.7, .7, -.7, .7, 1.9, 3.2), -1, .1, 0, .4)); K('woodDark', [shift(slab(-1.05, 1.05, -1.05, 1.05, z, z + .2), -1.2, 0, 0, .1) for z in (.2, 1.5)], lathe([(.55, 0), (.72, .7), (.55, 1.4), (0, 1.4)], 9, (.4, -1.6, 0))); return K.out()
def lantern(): # 4.6 m post, its lamp towards +X
    K = Kit(); K('woodDark', taper((-.2, .2, -.2, .2), -1.5, (-.14, .14, -.14, .14), 4.4), slab(-.1, 1.1, -.08, .08, 4, 4.18), beam((.05, 0, 3.2), (.75, 0, 4.05), .12)); K('iron', slab(.62, 1.18, -.28, .28, 3.72, 3.84), slab(.66, 1.14, -.24, .24, 2.9, 3), beam((.9, 0, 3.8), (.9, 0, 4.05), .07)); K('lamp', slab(.7, 1.1, -.2, .2, 3, 3.72)); return K.out()
def brazier(): # 3.6 m
    K = Kit(); K('stoneDark', taper((-.8, .8, -.8, .8), -1, (-.5, .5, -.5, .5), .5), shaft(0, 0, .5, 2.2, .32, 6)); K('iron', lathe([(.3, 2.1), (.95, 2.6), (1.1, 3), (.9, 3), (.2, 2.7)], 8)); K('lamp', tube((0, 0, 2.8), (.1, 0, 4), .75, .05, 5), tube((.35, .2, 2.8), (.4, .2, 3.5), .4, .04, 4)); return K.out()
def icelamp(): # crystals lit from inside, 4 m
    K = Kit(); K('glow', lean(tube((0, 0, -.5), (0, 0, 3.8), .5, .05, 5), .1, .05)); K('ice', lean(tube((.6, .1, -.5), (.6, .1, 2.4), .45, .05, 5), 0, .35), lean(tube((-.6, .3, -.5), (-.6, .3, 2), .4, .05, 5), -.2, -.4), lean(tube((0, -.6, -.5), (0, -.6, 1.6), .4, .05, 5), .5, 0)); return K.out()

# ---------- gothic stone ----------
def cluster(K, x, y, z0, z1, r, n=4, zone='stone'): # a clustered column with base and capital
    K(zone, tube((x, y, z0), (x, y, z1), r, r, 8), [shaft(x + math.cos(i / n * math.tau + PI / 4) * r, y + math.sin(i / n * math.tau + PI / 4) * r, z0, z1, r * .42, 6) for i in range(n)])
    K(zone, tube((x, y, z0 - .5), (x, y, z0 + r * .7), r * 1.9, r * 1.6, 8), tube((x, y, z1 - r * .9), (x, y, z1), r * 1.35, r * 1.9, 8), tube((x, y, z1), (x, y, z1 + r * .4), r * 2, r * 2, 8))
def rib(): # arch across a passage: 26 m clear, 15 m under the key
    K = Kit(); K('stone', band(13, 5, 9.4, 1.5, -.9, .9, 6, 1.35, .14)); [cluster(K, s * 14, 0, 0, 4.8, .75) for s in (-1, 1)]; K('stone', hexa([(x, y, z) for z, w, d in ((13.7, .6, 1.2), (17, 1.1, 1.3)) for x, y in ((-w, -d), (w, -d), (w, d), (-w, d))])); K('stoneDark', [taper((s * 16 - 1, s * 16 + 1, -1, 1), -1, (s * 15.8 - .7, s * 15.8 + .7, -.8, .8), 8) for s in (-1, 1)]); return K.out()
def naverib(): # rib of the nave: 50 m clear, 38 m under the key
    K = Kit(); K('stone', band(25, 19, 19, 2.2, -1.3, 1.3, 8, 1.35, .2)); [cluster(K, s * 26.5, 0, 0, 18.6, 1.3) for s in (-1, 1)]; K('stone', tube((0, 0, 35.8), (0, 0, 40), .7, 2.4, 8)); K('stoneDark', [taper((s * 30 - 2, s * 30 + 2, -1.4, 1.4), -1, (s * 29 - 1.2, s * 29 + 1.2, -1.2, 1.2), 24) for s in (-1, 1)]); return K.out()
def navebay(): # wall between two ribs, 18 m long, 30 m high, the front to -y: a tall window with embers behind it, a gallery of small arches
    K = Kit(); K('stoneDark', panel(4.2, 30, 15, 7, 9, -.6, .6)); K('ember', fill(4.2, 15, 7, .3, .5, 4)); K('stone', band(4.2, 15, 7, .7, -1, -.4, 5), slab(-4.2, 4.2, -.8, .5, 0, 4), slab(-9, 9, -1.1, 0, 24.5, 25.3), [slab(x - .2, x + .2, -.4, .3, 4, 18) for x in (-2, 0, 2)], [slab(-4.2, 4.2, -.35, .25, z, z + .35) for z in (9, 14)], [slab(x - .35, x + .35, -1, 0, 25.3, 29) for x in range(-8, 9, 4)], slab(-9, 9, -1.2, .6, 29, 30.2)); return K.out()
def pillar(h=46, r=1.25): # 5 x 5 m on the ground, h high
    def f():
        K = Kit(); K('stoneDark', taper((-2.5, 2.5, -2.5, 2.5), -1.5, (-2.2, 2.2, -2.2, 2.2), 1.6)); cluster(K, 0, 0, 1.8, h * .62, r)
        z = h * .62 + .5; K('stone', [hexa([(c * a - s * b, s * a + c * b, zz) for zz, L in ((z, ((.3, -.45), (1.9, -.45), (1.9, .45), (.3, .45))), (h, ((3, -.6), (6.5, -.6), (6.5, .6), (3, .6)))) for a, b in L]) for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1))], tube((0, 0, z), (0, 0, h), 1.5, 3.6, 8)); return K.out() # the springing of the vault, up into the dark
    return f()
def giant(): # 15 x 15, 95 high: the pillar of the wind, buttressed, broken arch stubs at its head
    K = Kit(); K('stone', taper((-5, 5, -5, 5), 0, (-3.6, 3.6, -3.6, 3.6), 95)); K('stoneDark', taper((-7.5, 7.5, -7.5, 7.5), -4, (-6.6, 6.6, -6.6, 6.6), 14))
    for a in range(4): K('stone', shift(taper((4, 7, -1.4, 1.4), 12, (3.2, 5, -1, 1), 78), rz=a * PI / 2), shift(panel(1.1, 26, 17, 4, 1.8, -5.4, -4.4), z=26, rz=a * PI / 2), shift(taper((3, 5, -1.5, 1.5), 78, (6, 13, -1.5, 1.5), 92), rz=a * PI / 2)); K('dark', shift(fill(1.1, 17, 4, -4.9, -4.7), z=26, rz=a * PI / 2))
    K('stoneDark', [slab(-w, w, -w, w, z, z + 1.4) for z, w in ((14, 7), (52, 5.4), (76, 5.2))]); return K.out()
def gate(): # portal over the road: 34 m clear, 40 m high, 12 thick; stretched by the placing
    K = Kit(); K('stoneDark', prism([(-24, -2), (-17, -2)] + curve(17, 12, 15, 7) + [(17, -2), (24, -2), (24, 29), (13, 34), (0, 41), (-13, 34), (-24, 29)], -4, 4))
    for i, (w, t) in enumerate(((17, 1.2), (18.6, 1.1), (20.2, 1))): K('gold' if i == 1 else 'stone', band(w, 12, 15 + i * 1.5, t, -5.4 + i * .5, -4 if i else -3.8, 7, 1.35, .15)); K('stone', [shaft(s * (w + t / 2), -5 + i * .5, -1, 12, .55, 6) for s in (-1, 1)])
    for s in (-1, 1): K('stone', taper((min(s * 22, s * 27), max(s * 22, s * 27), -5, 5), -2, (min(s * 22.5, s * 26), max(s * 22.5, s * 26), -4, 4), 32)); spire(K, s * 24.2, -1, 32, 1.8, 13); K('dark', shift(fill(1, 6, 2.4, -5.02, -4.3), s * 24.2, 0, 12)); statue_at(K, s * 21, -5.3, 14, 1.4)
    K('stone', slab(-24, 24, -4.6, -4, 28.3, 29.4), shift(band(4, 0, 4, .8, -4.8, -4, 4), z=31)); K('gold', tube((0, -4.6, 33), (0, -4, 33), 2.4, 2.4, 10)); return K.out()
def statue_at(K, x, y, z, s, zone='stone', rz=0): # a hooded figure, 5 m high at s = 1, hands joined, facing -y
    L = [tube((0, 0, 0), (0, 0, 2.8), 1.05, .72, 8), ball(.95, (1.05, .75, .8), (0, 0, 3.2), sub=1), ball(.5, (.95, 1, 1.15), (0, -.08, 4.35), sub=1), tube((0, .1, 3.7), (0, -.02, 5), .72, .3, 7), tube((-.85, 0, 3.4), (-.75, -.55, 2.4), .3, .26, 6), tube((.85, 0, 3.4), (.75, -.55, 2.4), .3, .26, 6), tube((-.75, -.5, 2.4), (0, -.95, 2.9), .26, .16, 6), tube((.75, -.5, 2.4), (0, -.95, 2.9), .26, .16, 6)]
    K(zone, [shift(b, x, y, z, rz, s) for b in L])
def statue(): # 10 x 16 footprint, 22 high
    K = Kit(); K('stoneDark', taper((-4.8, 4.8, -4.8, 4.8), -1, (-4.4, 4.4, -4.4, 4.4), 1.6), slab(-3.4, 3.4, -3.4, 3.4, 1.6, 5.4)); K('stone', slab(-3.9, 3.9, -3.9, 3.9, 5.4, 6.2), slab(-3.7, 3.7, -3.7, 3.7, 1.6, 2.2)); statue_at(K, 0, 0, 6.2, 3.1); K('gold', shift(lathe([(1.75, 0), (1.95, .25), (1.75, .5)], 10), 0, -.1, 20.4), slab(-1.6, 1.6, -3.5, -3.4, 3, 4.6), [shift(ball(.5, (1.3, .5, .8), (0, 0, 0), .4, 2, i, 1), 1.6 * math.cos(i * 2.1), -2.6, 8 + i * 1.1) for i in range(5)]); return K.out()
def palace(W=12, floors=3, gold=1): # front 2W wide at -y, 16 deep, about 34 high: lancets, buttresses, gable
    def f():
        K = Kit(); n = W // 4; H = 9 * floors; K('stoneDark', slab(-W, W, -5.6, 8, -2, H))
        for fl in range(floors):
            for i in range(n):
                x = -W + (i + .5) * 2 * W / n; K('stone', shift(panel(2, 9, 5, 2.4, W / n, -6.6, -5.5), x, 0, fl * 9)); K('ember' if (fl * 5 + i * 3) % 4 == 1 else 'dark', shift(fill(2, 5, 2.4, -5.75, -5.62, .8), x, 0, fl * 9)); K('stone', shift(slab(-.15, .15, -6.2, -5.7, .5, 7), x, 0, fl * 9))
                if fl == floors - 1 and gold: K('gold', shift(band(2, 5, 2.4, .35, -6.9, -6.5, 4), x, 0, fl * 9))
            K('stone', slab(-W - .2, W + .2, -7, -5.5, fl * 9 + 8.6, fl * 9 + 9.2))
        for i in range(n + 1): x = -W + i * 2 * W / n; x = max(-W + .8, min(W - .8, x)); K('stone', taper((x - .8, x + .8, -8, -5.5), -2, (x - .6, x + .6, -7.1, -5.5), H + .5)); spire(K, x, -6.4, H + .5, .75, 6.5)
        for s in (-1, 1): # its flanks are seen from the road: courses, buttresses, blind lancets
            K('stone', [slab(min(s * W, s * (W + .5)), max(s * W, s * (W + .5)), -5.5, 8, fl * 9 + 8.6, fl * 9 + 9.2) for fl in range(floors)], [taper((min(s * W, s * (W + 1.3)), max(s * W, s * (W + 1.3)), y - .8, y + .8), -2, (min(s * W, s * (W + .6)), max(s * W, s * (W + .6)), y - .6, y + .6), H - 1) for y in (-1, 3.5, 7.2)])
            K('dark', [shift(fill(1.1, 5, 1.8, -.12, .12, 1.4), s * W, y, fl * 9, PI / 2) for fl in range(floors) for y in (-3.2, 1.25, 5.4)])
        K('stoneDark', prism([(-W, H), (W, H), (0, H + W * .62)], -5.4, -4)); K('stone', beam((-W, -5.6, H + .2), (0, -5.6, H + W * .62), 1), beam((W, -5.6, H + .2), (0, -5.6, H + W * .62), 1)); K('gold' if gold else 'stone', tube((0, -5.8, H + W * .24), (0, -5.3, H + W * .24), 1.7, 1.7, 10)); K('dark', tube((0, -5.95, H + W * .24), (0, -5.7, H + W * .24), 1.15, 1.15, 10)); return K.out()
    return f()
def niche(): # bay of a carved wall, 10 m long, 26 high, front -y: a statue in its niche, tomb slab below
    K = Kit(); K('stoneDark', slab(-5, 5, 0, 5, -2, 26)); K('stone', shift(panel(2.6, 17, 9.5, 4, 5, -1.2, 0), z=6), slab(-5, 5, -1.8, 0, -2, 1), slab(-5, 5, -1.6, 0, 5.2, 6), slab(-5, 5, -1.7, 0, 23, 24), [taper((s * 4.6 - .7, s * 4.6 + .7, -2.4, 0), -2, (s * 4.6 - .5, s * 4.6 + .5, -1.6, 0), 25) for s in (-1, 1)], [slab(-3.2, 3.2, -1.4, 0, 2, 2.3), slab(-3.2, 3.2, -1.4, 0, 4.4, 4.7)]); K('dark', shift(fill(2.6, 9.5, 4, -.2, -.05), z=6)); statue_at(K, 0, -.9, 6.2, 1.9); K('gold', shift(band(2.6, 9.5, 4, .4, -1.5, -1.1, 4), z=6)); [spire(K, s * 4.6, -.9, 25, .5, 5) for s in (-1, 1)]; return K.out()
def pierbay(): # a bay of a stone viaduct, 24 m long (y), 40 m wide (x), top at 0, foot at -45: pier in the middle, half an arch on each side
    K = Kit(); K('stoneDark', taper((-20, 20, -3.4, 3.4), -46, (-20, 20, -2.6, 2.6), -12)); K('stone', slab(-20.6, 20.6, -3.2, 3.2, -13, -12), slab(-21, 21, -12, 12, -1.8, -.5))
    for s in (-1, 1):
        C = [(y - 12, z - 12) for y, z in curve(9.4, 0, 9, 6)]
        P = [(-12, -1.8), (-12, -3)] + [(y, z) for y, z in C[len(C) // 2:]] + [(-2.6, -12), (2.6, -12)] + [(-y, z) for y, z in reversed(C[len(C) // 2:])] + [(12, -3), (12, -1.8)]
        K('stoneDark', shift(shift(prism(P, -.8, .8), rz=PI / 2), s * 19.4)); K('stone', taper((min(s * 20, s * 22.5), max(s * 20, s * 22.5), -1.6, 1.6), -46, (min(s * 20, s * 21), max(s * 20, s * 21), -1.2, 1.2), -2))
    return K.out()
def arcade(): # background: three storeys of arches, 30 m long, 78 high, 8 deep, front -y
    K = Kit()
    for z, h in ((0, 34), (34, 26), (60, 18)): K('stoneDark', shift(panel(10, h, h * .5, h * .32, 15, -3, 3, 5), z=z)); K('stone', shift(slab(-15, 15, -3.8, 3.4, h - 1.4, h), z=z), shift(band(10, h * .5, h * .32, 1, -3.5, -2.9, 5), z=z), [shaft(s * 14, -3.4, z, z + h - 1.4, .9, 6) for s in (-1, 1)])
    return K.out()
def ruin(H=26, w=4, d=8, seed=1): # broken tower on 2w x 2d
    def f():
        rnd = random.Random(seed); K = Kit(); K('stoneDark', taper((-w, w, -d, d), -1.5, (-w * .94, w * .94, -d * .94, d * .94), H * .62)); K('stone', slab(-w - .3, w + .3, -d - .3, d + .3, H * .3, H * .3 + .8), taper((-w - .4, w + .4, -d - .4, d + .4), -1.5, (-w - .1, w + .1, -d - .1, d + .1), 1.6))
        for i in range(7): a, b = rnd.uniform(-w * .7, w * .5), rnd.uniform(-d * .8, d * .6); K('stoneDark', slab(a - w * .3, a + w * .45, b - d * .25, b + d * .3, H * .6, H * rnd.uniform(.66, 1)))
        for s in (-1, 1): K('dark', shift(shift(fill(1, 4, 2, -.1, .1), rz=PI / 2), s * (w * .985), 0, H * .38)); K('stone', shift(shift(band(1, 4, 2, .4, -.2, .2, 4), rz=PI / 2), s * (w * 1.0), 0, H * .38))
        K('rock', rocks(seed, 5, w * .6, d * .8, .5, 1, 0)); return K.out()
    return f()

# ---------- water and gold ----------
def drain(): # 27 m front, 16 deep, 30 high: the mouth of the drain, water falls from it
    K = Kit(); K('stoneDark', panel(5, 27, 13, 6, 13.5, -6, 8)); K('stone', band(5, 13, 6, 1.6, -6.9, -5.8, 6, 1.35, .2), slab(-13.8, 13.8, -7, 8, 26.4, 28), [taper((s * 10 - 1.5, s * 10 + 1.5, -9, -6), -3, (s * 10 - 1.2, s * 10 + 1.2, -6.6, -6), 25) for s in (-1, 1)], slab(-5, 5, -7.5, 4, 5, 6)); K('dark', fill(5, 13, 6, 3, 3.3)); K('stoneDark', slab(-5, 5, -6, 4, -3, 5)); K('iron', [slab(x - .15, x + .15, -5, -4.7, 6, 17) for x in (-3.4, -1.7, 0, 1.7, 3.4)]); return K.out()
def valve(): # sluice, 12 m front, 10 deep, 16 high
    K = Kit(); K('stone', [taper((s * 4.6 - 1.4, s * 4.6 + 1.4, -4, 5), -1.5, (s * 4.6 - 1.1, s * 4.6 + 1.1, -3.2, 5), 12) for s in (-1, 1)], slab(-6, 6, -3.6, 5, 11.6, 13)); K('woodDark', slab(-3.4, 3.4, -1, -.5, 1, 9.5)); K('iron', [slab(-3.5, 3.5, -1.15, -.9, z, z + .4) for z in (2, 5, 8)], shaft(0, -.8, 9, 15.4, .22, 6), tube((0, -.8, 14.2), (0, -.8, 14.5), 1.7, 1.7, 10)); K('dark', slab(-3.4, 3.4, 0, .3, -1, 11.6)); return K.out()
def noria(): # water wheel on its axle: 8 x 12 x 12, the wheel in the plane (y, z)
    K = Kit(); K('stoneDark', [taper((s * 2.4 - .8, s * 2.4 + .8, -2.2, 2.2), -1, (s * 2.4 - .5, s * 2.4 + .5, -1, 1), 6.4) for s in (-1, 1)], slab(-3.2, 3.2, -5.8, 5.8, -.8, .5)); K('iron', tube((-3, 0, 6), (3, 0, 6), .35, .35, 7)); n = 10
    for i in range(n):
        a, b = i / n * math.tau, (i + 1) / n * math.tau; p = lambda t, r, x: (x, math.cos(t) * r, 6 + math.sin(t) * r)
        K('wood', [beam(p(a, 5.4, x), p(b, 5.4, x), .5) for x in (-1.2, 1.2)], hexa([p(a, 4.6, -1.3), p(a, 5.8, -1.3), p(a, 5.8, 1.3), p(a, 4.6, 1.3), p(a + .06, 4.6, -1.3), p(a + .06, 5.8, -1.3), p(a + .06, 5.8, 1.3), p(a + .06, 4.6, 1.3)])); (K('woodDark', [beam((x, 0, 6), p(a, 5.4, x), .35) for x in (-1.2, 1.2)]) if i % 2 else 0)
    return K.out()
def barge(): # wreck, 8 x 14 x 14: a river barge run aground, broken mast; along y
    K = Kit(); H = lambda s, z: [(x * s, y * s, z) for x, y in ((-3.2, -4), (0, -7), (3.2, -4), (3.2, 5), (2, 6.6), (-2, 6.6), (-3.2, 5))]
    bm = hull(H(.62, -.8) + H(1, 3.4)); K('wood', lean(bm, .12, .16)); K('woodDark', lean(hull(H(1.03, 3.3) + H(1.05, 3.9)), .12, .16), beam((.5, 1, 3), (-1.2, 2.4, 13.5), .55), beam((-3, .5, 9.6), (2.4, 3.6, 10.4), .35), [lean(slab(-3.3, 3.3, y, y + .4, 2, 2.4), .12, .16) for y in (-3, 0, 3)], beam((-3, -5, 0), (-1.4, 4, 4.6), .4)); K('cloth', hexa([(-2.9, .6, 9.5), (2.2, 3.5, 10.3), (1.4, 3.2, 5.8), (-1.8, 1, 5), (-2.9, .75, 9.5), (2.2, 3.65, 10.3), (1.4, 3.35, 5.8), (-1.8, 1.15, 5)])); return K.out()
def store(): # warehouse on the quay, 20 m front, 12 deep, 17 high
    K = Kit(); K('stoneDark', slab(-10, 10, -5, 6, -2, 10.5)); K('stone', [taper((x - .7, x + .7, -6.2, -5), -2, (x - .5, x + .5, -5.5, -5), 10) for x in (-9.3, -3.2, 3.2, 9.3)], slab(-10.3, 10.3, -5.5, 6, 10.2, 11)); K('slate', hexa([(-10.6, -5.9, 11), (10.6, -5.9, 11), (10.6, 6.4, 11), (-10.6, 6.4, 11), (-9.6, -.2, 17), (9.6, -.2, 17), (9.6, .6, 17), (-9.6, .6, 17)]))
    for x in (-6.2, 0, 6.2): K('woodDark' if x else 'dark', shift(fill(1.9, 4, 2, -5.1, -4.9), x)); K('stone', shift(band(1.9, 4, 2, .5, -5.5, -4.9, 4), x)); K('ember' if x > 0 else 'dark', slab(x - .6, x + .6, -5.08, -4.9, 7.4, 9.2))
    K('wood', beam((0, -7.6, 12.6), (0, -2, 12.6), .5), crates_at(6, -6.6)); K('rope', beam((0, -7.2, 12.4), (0, -7.2, 7), .12)); return K.out()
def crates_at(x, y): return [shift(slab(-.8, .8, -.8, .8, -1, 1.5), x, y, 0, .3), shift(slab(-.7, .7, -.7, .7, -1, 1.2), x - 2, y - .1, 0, -.2)]
def hoard(): # 10 x 18, 22 high: a spill of ore and relics round a broken column
    K = Kit(); K('gold', [ball(3.6, (1.25, 2.1, .75), (0, 0, .2), .5, .5, 4, 2), ball(2.4, (1, 1.3, .9), (.8, 3.4, 1.4), .5, .7, 9, 2), ball(2, (1, 1.2, .8), (-1, -4, 1), .5, .8, 2, 2)]); K('stone', tube((-.6, .5, -1), (-.6, .5, 17), 1.7, 1.5, 9), lean(tube((-.6, .5, 17), (-.6, .5, 21), 1.5, 1.4, 9), .12, .18, (-.6, .5, 17)), tube((-.6, .5, 3), (-.6, .5, 4), 2.2, 2.2, 9), tube((3, -6.4, .8), (1, 6, 1.6), 1.1, 1.1, 8)); statue_at(K, 1.6, -4.4, 2.2, 1.2, 'gold', .3); K('woodDark', shift(slab(-1.2, 1.2, -.8, .8, 0, 1.5), -3, 4.4, .8, .5), shift(slab(-1, 1, -.7, .7, 0, 1.3), 2.8, 6, .2, -.4)); return K.out()
def kiosk(): # gilded canopy of the counting house, 8 x 18, 25 high
    K = Kit(); K('stoneDark', slab(-4, 4, -9, 9, -1, 1.4)); K('stone', slab(-3.6, 3.6, -8.6, 8.6, 1.4, 2)); [cluster(K, x, y, 2, 11, .5) for x in (-3, 3) for y in (-7.8, 0, 7.8)]
    for x in (-3, 3): K('stone', [shift(shift(band(3.3, 11, 3.2, .8, -.5, .5, 4), rz=PI / 2), x, y) for y in (-3.9, 3.9)])
    K('stone', slab(-3.9, 3.9, -8.7, 8.7, 15, 16)); K('slate', hexa([(-3.9, -8.7, 16), (3.9, -8.7, 16), (3.9, 8.7, 16), (-3.9, 8.7, 16), (-.2, -4, 21), (.2, -4, 21), (.2, 4, 21), (-.2, 4, 21)])); [spire(K, x, y, 16, .5, 5) for x in (-3.4, 3.4) for y in (-8.2, 8.2)]; K('gold', shaft(0, 0, 21, 25, .25, 6), ball(.8, (1, 1, 1), (0, 0, 23.4), sub=1), slab(-1.6, 1.6, -5, 5, 2, 4.4), [ball(1, (1.2, 1.4, .7), (0, y, 4.6), .4, 1, y, 1) for y in (-3, 0, 3)]); return K.out()
def vein(): # statue and vein of ore, 37 front, 18 deep, 66 high: a colossus half taken by the rock
    K = Kit(); K('rock', shift(split(11, 40, 17, 64, 11, .55), 0, 6), shift(split(5, 18, 14, 30, 8, .5), -13, 0), shift(split(6, 16, 12, 24, 8, .5), 14, 0)); statue_at(K, 0, -4.5, 8, 7.6); rnd = random.Random(4); x, z = -15, 4
    while z < 56: a, b = x + rnd.uniform(1, 5), z + rnd.uniform(3, 6); K('gold', beam((x, 2 - abs(x) * .22 - 5 + z * .06, z), (a, 2 - abs(a) * .22 - 5 + b * .06, b), 1.7)); x, z = a, b
    K('gold', shift(lathe([(4.1, 0), (4.6, .6), (4.1, 1.2)], 10), 0, -4.6, 43)); return K.out()

# ---------- tombs ----------
def tomb(): # sarcophagus on its steps, 10 x 16, 8 high, the lid ajar over embers; along y
    K = Kit(); K('stoneDark', slab(-5, 5, -8, 8, -1, .8), slab(-4.1, 4.1, -7, 7, .8, 1.7)); K('stone', taper((-2.9, 2.9, -5.6, 5.6), 1.7, (-3.3, 3.3, -6, 6), 4.8), [slab(s * 3.15 - .2, s * 3.15 + .2, y - .25, y + .25, 1.7, 4.8) for s in (-1, 1) for y in (-4.6, -1.6, 1.6, 4.6)]); K('ember', slab(-2.9, 2.9, -5.6, 5.6, 4.8, 5.05), [slab(s * 3.12 - .06, s * 3.12 + .06, y - .5, y + .5, 2.6, 2.85) for s in (-1, 1) for y in (-3.1, 0, 3.1)])
    K('stone', shift(hexa([(x * a, y * b, z) for z, a, b in ((5.2, 3.7, 6.3), (6.9, 1.4, 5.2)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]), 1.1, .3, 0, .09)); return K.out()
def mausoleum(): # 24 m front, 16 deep, 18 high
    K = Kit(); K('stoneDark', slab(-12, 12, -8, 8, -1.5, 1.2), slab(-10.5, 10.5, -4.6, 7.6, 1.2, 11)); [cluster(K, x, -6.6, 1.2, 9.6, .62) for x in (-10, -5, 5, 10)]; K('stone', slab(-11.6, 11.6, -7.8, 7.8, 10, 11.6), shift(panel(2, 8.8, 5, 2.4, 3, -5.4, -4.5), z=1.2), prism([(-11.8, 11.6), (11.8, 11.6), (0, 17.6)], -7.6, 7.6)); K('ember', shift(fill(2, 5, 2.4, -4.7, -4.62), z=1.2)); K('stoneDark', prism([(-8.6, 12.3), (8.6, 12.3), (0, 16.4)], -7.75, -7.5)); statue_at(K, -7.6, -6.4, 1.2, 1.2); statue_at(K, 7.6, -6.4, 1.2, 1.2); [spire(K, s * 10.9, -6.6, 11.6, .55, 5) for s in (-1, 1)]; return K.out()
def altar(): # 6 x 10, 16 high
    K = Kit(); K('stoneDark', slab(-3, 3, -5, 5, -1, .9), slab(-2.3, 2.3, -4.2, 4.2, .9, 1.7)); K('stone', slab(-1.6, 1.6, -3.2, 3.2, 1.7, 4), slab(-2, 2, -3.7, 3.7, 4, 4.6), [taper((-.7, .7, s * 3.4 - .7, s * 3.4 + .7), 4.6, (-.45, .45, s * 3.4 - .45, s * 3.4 + .45), 11) for s in (-1, 1)], shift(shift(band(3, 10.6, 3, .8, -.45, .45, 4), rz=PI / 2), 0)); K('lamp', tube((0, 0, 4.6), (0, .1, 7), 1, .05, 6)); K('iron', lathe([(.6, 4.5), (1.4, 5), (1.2, 5.2)], 8)); return K.out()
def stele(): # 6 x 12, 14 high: leaning slabs
    K = Kit(); K('stoneDark', slab(-3, 3, -6, 6, -1, .8)); K('stone', lean(prism([(-2.2, .5), (2.2, .5), (2.2, 10), (0, 13.6), (-2.2, 10)], -4.4, -3.2), .05, .04), lean(prism([(-1.8, .5), (1.8, .5), (1.8, 8), (0, 10.4), (-1.8, 8)], -.6, .5), -.06, -.05), lean(prism([(-2, .5), (2, .5), (1.4, 5), (-.4, 6.6), (-2, 5.6)], 3.4, 4.6), .1, 0)); return K.out()

# ---------- fire and rock ----------
def deadtree(seed, h=30): # petrified, 6 to 8 m at the foot
    def f():
        rnd = random.Random(seed); wood = [tube((0, 0, -1), (.3, .2, h * .38), 1.5, 1.05, 8)] + [tube((math.cos(a) * 2.6, math.sin(a) * 2.6, -.8), (math.cos(a) * .5, math.sin(a) * .5, 3.4), .35, .85, 6) for a in [i * math.tau / 5 for i in range(5)]]
        def grow(p, d, l, r, k):
            q = p + d * l; wood.append(tube(p, q, r, r * .62, 6 if k > 1 else 5))
            if k: [grow(q, (d + Vector((rnd.uniform(-.9, .9), rnd.uniform(-.9, .9), rnd.uniform(-.15, .5)))).normalized(), l * rnd.uniform(.6, .8), r * .6, k - 1) for _ in range(2 if k < 3 else 3)]
        grow(Vector((.3, .2, h * .36)), Vector((.06, .02, 1)), h * .2, 1, 3); K = Kit(); K('bark', wood); K('basalt', rocks(seed, 5, 2.2, 2.2, .5, .9)); return K.out()
    return f()
def basalt(seed, w, d, h, r=1.35): # organ pipes on 2w x 2d
    rnd = random.Random(seed); K = Kit(); y = -d + r; row = 0
    while y < d - r * .5:
        x = -w + r + (row % 2) * r * .87
        while x < w - r * .5:
            e = 1 - .55 * max(abs(x) / w, abs(y) / d) ** 2; z = h * e * rnd.uniform(.72, 1); K('basalt', lathe([(r * 1.02, -1), (r, z - .15), (r * .8, z), (0, z + rnd.uniform(-.1, .3))], 6, (x, y, 0), PI / 6)); x += r * 1.76
        y += r * 1.52; row += 1
    return K.out()
def lavafall(): K = Kit(); K('lava', hexa([(-3, -1, 0), (3, -1, 0), (4, 1, 0), (-4, 1, 0), (-1.6, 1, 40), (1.6, 1, 40), (2, 2, 40), (-2, 2, 40)])); K('basalt', shift(split(3, 9, 9, 40, 7, .6), -6, 3), shift(split(4, 9, 9, 36, 7, .6), 6, 3)); return K.out()

def stal(seed, down=0): # stalagmites in 1 x 1 x 1, or stalactites hanging under 0
    rnd = random.Random(seed); L = [(0, 0, .3, 1)] + [(rnd.uniform(-.33, .33), rnd.uniform(-.33, .33), rnd.uniform(.12, .2), rnd.uniform(.3, .62)) for _ in range(3)]; bms = []
    for x, y, r, h in L: bms.append(lathe([(r, -.03), (r * .72, h * .28), (r * .5, h * .45), (r * .3, h * .78), (0, h)], 7, (x, y, 0), rnd.random()))
    bm = join(bms)
    for v in bm.verts: v.co.x += .05 * noise.noise(v.co * 5 + Vector((seed, 0, 0))); v.co.z = -v.co.z if down else v.co.z
    if down: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return [('rock', bake(obj(bm), ('TRIANGULATE', {})))]

# ---------- ice ----------
def iceblock(seed, w, d, h): K = Kit(); K('ice', split(seed, w * 1.5, d * 1.3, h, 9, .55), shift(split(seed + 3, w * .7, d * .6, h * .5, 7, .5), w * .15, d * .25)); K('snow', rocks(seed, 5, w * .4, d * .42, .6, 1.1, -.2)); return K.out()
def serac(seed): K = Kit(); rnd = random.Random(seed); K('ice', [lean(shift(split(seed + i, 7, 8, h, 7, .45), x, y), rnd.uniform(-.1, .1), rnd.uniform(-.12, .12)) for i, (x, y, h) in enumerate(((-7.5, 1, 20), (-2, 2, 26), (3.6, 0, 22), (8, 2, 15), (.5, -4, 10)))]); K('snow', rocks(seed, 8, 11, 6, .8, 1.5, -.3)); return K.out()
def icefall(): # 31 m front, 16 deep, 74 high
    rnd = random.Random(9); K = Kit(); K('iceDark', shift(split(21, 40, 16, 74, 9, .75), 0, 6)); L = []
    for i in range(26): x = -14.5 + i * 1.16; h = rnd.uniform(38, 70) * (1 - (x / 24) ** 2); y = -3 - rnd.uniform(0, 3); z = rnd.uniform(0, 22) if i % 3 == 0 else -1; L.append(lathe([(1.5, z), (1.15, z + (h - z) * .3), (1.35, z + (h - z) * .55), (.8, z + (h - z) * .85), (.2, h)], 6, (x, y, 0), rnd.random()))
    K('ice', L); K('snow', rocks(9, 12, 14, 4, 1.2, 2.4, -.3)); return K.out()

def lucifer(): # held in the ice to the chest: 84 wide, 100 high, 30 deep, facing -y. Three faces merged in one head, horns broken, bat wings folded forward, arms sunk
    K = Kit(); m = lambda f: [f(s) for s in (-1, 1)]
    body = [ball(15, (1.25, .62, 1.05), (0, 2, 24), .1, .1, 2), ball(17, (1.35, .6, .72), (0, 2, 43), .08, .1, 5), tube((0, 2, 50), (0, 0, 64), 7.5, 6.5, 12)] + m(lambda s: ball(9, (1.15, .85, 1), (s * 21, 1, 46), .08, .15, s)) + m(lambda s: tube((s * 24, 0, 45), (s * 27, -5, 24), 6.4, 5, 10)) + m(lambda s: tube((s * 27, -5, 25), (s * 11, -10, 13), 5, 3.8, 10)) + m(lambda s: ball(4.6, (1.2, 1, .8), (s * 9, -10.5, 12), .1, .3, s + 4)) + m(lambda s: ball(8, (1.15, .5, .7), (s * 8.4, -6, 42), .05, .2, 3))
    head = [ball(9.4, (.92, 1, 1.18), (0, -1.5, 73), .04, .2, 1), ball(6.2, (.95, .9, .85), (0, -5.5, 65.5), .05, .2, 2), tube((-7, -8.2, 76.6), (7, -8.2, 76.6), 2, 2, 8), tube((0, -10, 76), (0, -12.2, 69.5), 1.1, 2, 7)] + m(lambda s: ball(3, (1, .8, .8), (s * 5.4, -7.6, 69.8), 0, 1, 1)) + m(lambda s: ball(6.6, (.8, .9, 1.1), (s * 7.6, 1, 71.5), .06, .2, 7))
    skin = fuse(body + head, 1.0, 2600); K = [('flesh', skin)]
    Q = Kit(); Q('horn', m(lambda s: tube((s * 5.5, 0, 81), (s * 13, 1, 90), 2.8, 2, 7)), m(lambda s: tube((s * 13, 1, 90), (s * 14.5, -2, 100 if s > 0 else 94), 2, .3 if s > 0 else 1.3, 7))); Q('glow', m(lambda s: ball(1.25, (1.5, .7, .55), (s * 3.9, -10.1, 73.7), sub=1))); Q('dark', slab(-3.4, 3.4, -11, -9.6, 63.6, 65.2))
    for s in (-1, 1): # each wing: five ribs from the shoulder, skin between them
        o = Vector((s * 17, 7, 52)); T = [Vector((s * x, y, z)) for x, y, z in ((22, 5, 88), (36, 1, 92), (42, -3, 70), (40, -6, 46), (33, -7, 26))]; Q('horn', [tube(o, t, 1.9, .6, 6) for t in T])
        for a, b in zip(T, T[1:]): c = (a + b) / 2 * .82 + o * .18; Q('membrane', hexa([tuple(p + Vector((0, d, 0))) for d in (0, .5) for p in (o, a * .97 + o * .03, c, b * .97 + o * .03)]))
    return K + Q.out()
def cart(): # the ore cart, x forward (nose at +x), z up; body only: no wheels. Zones: iron, tub (painted), ore, lamp, wood
    K = Kit(); K('tub', bevel_(hexa([(-1.6, -.78, .72), (1.55, -.78, .72), (1.55, .78, .72), (-1.6, .78, .72), (-2.05, -.98, 1.72), (1.95, -.98, 1.72), (1.95, .98, 1.72), (-2.05, .98, 1.72)]), .05)); K('iron', slab(-2, 2.05, -.62, .62, .48, .72), [slab(-2.1, 2, s * 1 - .07, s * 1 + .07, 1.66, 1.8) for s in (-1, 1)], [slab(x - .07, x + .07, -1.02, 1.02, 1.66, 1.8) for x in (-2.06, 1.96)], [hexa([(x - .07, s * .8, .7), (x + .07, s * .8, .7), (x + .07, s * .86, .7), (x - .07, s * .86, .7), (x - .07, s * .97, 1.7), (x + .07, s * .97, 1.7), (x + .07, s * 1.05, 1.7), (x - .07, s * 1.05, 1.7)]) for x in (-1.2, 0, 1.2) for s in (-1, 1)], tube((2.05, 0, .6), (2.3, 0, .6), .2, .28, 8), beam((-1.75, .75, 1.6), (-2.15, .75, 2.35), .09), tube((-.2, -.86, .95), (-.2, -1.06, .95), .16, .16, 8), [tube((x, -.75, .42), (x, .75, .42), .08, .08, 6) for x in (-1.12, 1.12)])
    K('wood', slab(-1.95, -1.55, -.85, .85, 1.72, 1.86), slab(1.9, 2.02, -.7, .7, .75, 1.05)); K('ore', rocks(12, 26, 1.45, .62, .24, .44, 1.62), slab(-1.7, 1.6, -.8, .8, 1.3, 1.62)); K('gold', rocks(14, 6, 1.3, .55, .16, .24, 1.95)); K('iron', slab(1.95, 2.22, -.75, -.4, 1.12, 1.18), slab(1.95, 2.22, .4, .75, 1.12, 1.18), slab(1.95, 2.24, -.75, -.4, 1.5, 1.58), slab(1.95, 2.24, .4, .75, 1.5, 1.58)); K('lamp', slab(1.98, 2.2, -.7, -.45, 1.18, 1.5), slab(1.98, 2.2, .45, .7, 1.18, 1.5)); return K.out()
def bevel_(bm, w): o = bevel(bm, w); b = bmesh.new(); b.from_mesh(o.data); return b
def cartwheel(): K = Kit(); K('iron', tube((0, -.09, 0), (0, .09, 0), .42, .42, 14), tube((0, -.02, 0), (0, .16, 0), .14, .12, 8)); K('steel', [beam((math.cos(a) * .12, .11, math.sin(a) * .12), (math.cos(a) * .37, .11, math.sin(a) * .37), .07) for a in (0, 1.57, 3.14, 4.71)]); return K.out()

B = lambda r, s, at, n: (r, s, at, n)
export({'timber': timber(), 'trestle': trestle(), 'winch': winch(), 'hut': hut(), 'cartload': cartload(), 'crates': crates(), 'lantern': lantern(), 'brazier': brazier(), 'icelamp': icelamp(),
    'rib': rib(), 'naverib': naverib(), 'navebay': navebay(), 'pillar': pillar(), 'giant': giant(), 'gate': gate(), 'statue': statue(), 'palace': palace(), 'crypt': palace(12, 2, 0), 'niche': niche(), 'pierbay': pierbay(), 'arcade': arcade(), 'ruin': ruin(), 'tower': ruin(40, 8, 10, 6),
    'drain': drain(), 'valve': valve(), 'noria': noria(), 'barge': barge(), 'store': store(), 'hoard': hoard(), 'kiosk': kiosk(), 'vein': vein(), 'tomb': tomb(), 'mausoleum': mausoleum(), 'altar': altar(), 'stele': stele(),
    'deadtree0': deadtree(3), 'deadtree1': deadtree(8, 26), 'basalt0': basalt(1, 7, 10, 24), 'basalt1': basalt(5, 4, 6, 17), 'lavafall': lavafall(),
    'rock0': [('rock', outcrop(3, [B(1, (1, .9, 1.1), (0, 0, 0), 9), B(.5, (1, 1, .8), (.9, .3, 0), 7)]))], 'rock1': [('rock', outcrop(9, [B(1, (1.3, .8, .8), (0, 0, 0), 9), B(.45, (1, 1, .9), (-1, .4, 0), 7), B(.3, (1, 1, 1), (.9, -.5, 0), 6)]))], 'rock2': [('rock', outcrop(17, [B(1, (.8, .8, 1.5), (0, 0, 0), 10), B(.6, (1, 1, .7), (.6, .6, 0), 7)]))],
    'stone_up0': stal(1), 'stone_up1': stal(6), 'stone_down0': stal(3, 1), 'stone_down1': stal(12, 1), 'iceblock0': iceblock(2, 10, 14, 16), 'iceblock1': iceblock(7, 9, 13, 14), 'serac0': serac(4), 'serac1': serac(15), 'icefall': icefall(), 'lucifer': lucifer(), 'cart': cart(), 'cartwheel': cartwheel()}, 'dante')
