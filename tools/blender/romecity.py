# The city of "rome" (Panem et Circenses), modelled by script: monuments, houses, circus, port, as whole buildings or as bays to repeat. The living and the small things are in tools/blender/rome.py.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/romecity.py -- src/maps/rome/shapes-romecity-blender.js
# Metres, x along the front, the front towards -Y (+Z in the game), origin at the foot in the middle. A bay repeats along x at its own width. Zones = materials (scenery-rome.js).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

TAU = math.tau
class Kit: # gathers volumes by zone
    def __init__(k): k.z = {}
    def __call__(k, zone, *L): # volumes, or lists of volumes
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b)
            else: k.z.setdefault(zone, []).append(b)
    def out(k): return [(z, obj(join(L))) for z, L in k.z.items()]
def bx(w, d, h, x=0, y=0, z=0, c=0, rz=0): # a box standing on z; c: its edges cut
    bm = box(w, d, h, (x, y, z + h / 2), rz)
    if c: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=c, segments=1, affect='EDGES')
    return bm
def shift(bm, x=0, y=0, z=0, rz=0): # moves and turns a volume
    c, s = math.cos(rz), math.sin(rz)
    for v in bm.verts: a, b = v.co.x, v.co.y; v.co = Vector((a * c - b * s + x, a * s + b * c + y, v.co.z + z))
    return bm
def side(bm): return shift(bm, rz=math.pi / 2)
def arc(r, z, n, a0=math.pi, a1=0, x=0): return [(x + math.cos(a0 + (a1 - a0) * i / n) * r, z + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)]
def arch(w, H, y0, y1, ow, sp, x=0, z=0, n=6): return prism([(x - w / 2, z), (x - ow / 2, z)] + arc(ow / 2, z + sp, n, x=x) + [(x + ow / 2, z), (x + w / 2, z), (x + w / 2, z + H), (x - w / 2, z + H)], y0, y1) # a wall pierced by an arch, sp = springing
def ring(ow, sp, t, y0, y1, x=0, z=0, n=6): return prism(arc(ow / 2 + t, z + sp, n, x=x) + arc(ow / 2 - .02, z + sp, n, 0, math.pi, x), y0, y1) # its moulding
def col(h, r, x, y, z=0, n=7): # base, tapered shaft, flared capital, abacus: [shaft], [base and capital]
    return lathe([(r, .5 * r), (.98 * r, h * .4), (.84 * r, h - 2.1 * r)], n, (x, y, z)), [lathe([(1.3 * r, 0), (1.3 * r, .3 * r), (r, .55 * r)], n, (x, y, z)), lathe([(.84 * r, h - 2.1 * r), (1.12 * r, h - 1.5 * r), (.98 * r, h - 1.35 * r), (1.3 * r, h - .35 * r)], n, (x, y, z)), bx(2.7 * r, 2.7 * r, .35 * r, x, y, z + h - .35 * r)]
def cols(K, h, r, pts, z=0, n=7, shaft='shaft'):
    for x, y in pts: a, b = col(h, r, x, y, z, n); K(shaft, a); K('marble', b)
def entab(K, w, d, z, h, x=0, y=0, m='marble'): K(m, bx(w, d, h * .38, x, y, z), bx(w + h * .5, d + h * .5, h * .3, x, y, z + h * .7)); K('frieze', bx(w - .06, d - .06, h * .34, x, y, z + h * .37)) # architrave, painted frieze, cornice
def steps(K, w, d, h, n, y, z=0, x=0, m='trav'): [K(m, bx(w, d * (n - i) / n, h / n, x, y + d * i / n / 2, z + h * i / n)) for i in range(n)] # y = middle of the flight, climbing towards +y
def gable(K, w, y0, y1, z, h, gold=1, t=.5, m='marble'): # a pediment at both ends, a tiled roof between them
    e = w / 2 + .7; roof = [(-e, z), (0, z + h), (e, z), (e, z + t), (0, z + h + t * 1.2), (-e, z + t)]
    K('tile', prism(roof, y0 + .5, y1 - .5)); K(m, prism([(-w / 2, z), (w / 2, z), (0, z + h * .97)], y0 + .9, y1 - .9), prism([(-e - .1, z), (0, z + h), (e + .1, z), (e + .1, z + t * 1.3), (0, z + h + t * 1.6), (-e - .1, z + t * 1.3)], y0, y0 + .55), prism([(-e - .1, z), (0, z + h), (e + .1, z), (e + .1, z + t * 1.3), (0, z + h + t * 1.6), (-e - .1, z + t * 1.3)], y1 - .55, y1))
    if gold: # figures of the pediment, a disc and two palms on the ridge and corners
        K('gold', [small((x * w, y0 + .6, z + .05), h * k, x > 0) for x, k in ((-.24, .3), (-.12, .48), (0, .68), (.12, .48), (.24, .3))], lathe([(.05, 0), (h * .16, h * .12), (h * .12, h * .3), (0, h * .42)], 6, (0, y0 + .4, z + h + t * 1.4)), [lathe([(.05, 0), (h * .12, h * .1), (0, h * .34)], 5, (s * (e - .3), y0 + .4, z + t * 1.2)) for s in (-1, 1)])
def window(K, w, h, x, y, z, shut='wood', arched=0): # stands out of a wall whose face is at y
    K('dark', bx(w, .08, h, x, y, z)); K('trav', bx(w + .4, .3, .2, x, y, z - .2))
    if shut: K(shut, [bx(w * .5, .1, h, x + s * w * .76, y - .02, z) for s in (-1, 1)])
def small(at, h=2, m=0): # a draped statue in few faces, facing -Y
    x, y, z = at; k = h / 2; return [lathe([(.36 * k, 0), (.24 * k, .7 * k), (.3 * k, 1.42 * k), (.1 * k, 1.62 * k)], 6, at), ball(.15 * k, (.9, .95, 1.2), (x, y, z + 1.78 * k), 0, 1, 0, 1), tube((x - .27 * k, y, z + 1.45 * k), (x - .42 * k, y - .22 * k, z + (1.0 if m else 1.95) * k), .08 * k, .05 * k, 4), tube((x + .27 * k, y, z + 1.45 * k), (x + .3 * k, y - .12 * k, z + .85 * k), .08 * k, .06 * k, 4)]

# ---------- amphitheatre, theatres, circus ----------
def coliseum(far=0): # one bay, 10.5 m wide, 50 m high, 4 m deep: three storeys of arches between engaged columns, a statue in the upper ones, a closed attic, its corbels and the mast of the awning
    K = Kit(); w = 10.5; z = 0; n = 4 if far else 7
    for i, (H, ow, sp) in enumerate(((11.6, 6.4, 5.6), (12, 6.2, 5.8), (12, 6.2, 5.8))):
        K('trav', arch(w, H, -1.6, 2, ow, sp, z=z, n=n), bx(w + .02, 4.6, 1.1, 0, .1, z + H - 1.1), bx(w + .02, 5, .35, 0, .1, z + H - .35)); K('dark', bx(ow + .4, .2, H - 1.2, 0, 1.8, z))
        if not far: K('trav', ring(ow, sp, .55, -1.85, -1.55, z=z, n=n))
        a, b = col(H - 1.1, .72, -w / 2, -1.65, z, 5 if far else 7); K('trav', a, b)
        if i: K('trav', bx(ow, .5, 1.1, 0, -1.2, z))
        if i and not far: K('marble', bx(1.3, 1.1, .5, 0, -.4, z + 1.1)); K('white', small((0, -.4, z + 1.6), 4.6, i % 2))
        z += H
    K('trav', bx(w, 3.4, 13.4, 0, .3, z), bx(1.1, .6, 11.6, -w / 2, -1.6, z), bx(w + .02, 4.8, .9, 0, .1, z + 11.7), bx(w + .02, 4, .9, 0, .2, z + 13.4)); K('dark', bx(1.7, .1, 2.2, 0, -1.42, z + 4.4)); K('gold', lathe([(0, 0), (1.2, 0), (1, .22), (0, .35)], 8)); s = K.z['gold'].pop()
    for v in s.verts: v.co = Vector((v.co.x + w / 4 * 1.25, -1.4 - v.co.z, v.co.y + z + 5.4))
    K('gold', s); K('trav', [bx(.5, .8, .7, x, -1.75, z + 8.4) for x in (-3.4, 0, 3.4)]); K('wood', tube((0, -2, z + 8.6), (0, -2, z + 17.5), .2, .14, 5)); return K.out()
def arcade(m, frame, far=0): # one bay of a theatre, a stadium or a market street, 8 m wide, 20 m high, 6 m deep: two storeys of arches, a tiled lean-to. m = the wall, frame = the mouldings
    K = Kit(); n = 4 if far else 6
    for z, H, sp in ((0, 10, 4.6), (10, 7.6, 3)):
        K(m, arch(8, H, -1, 3, 4.6, sp, z=z, n=n)); K('dark', bx(5, .2, H - 1, 0, 2.7, z)); K(frame, bx(8.02, 4.6, .8, 0, .9, z + H - .8), bx(1, .5, H - .8, -4, -1.2, z), bx(1, .5, H - .8, 4, -1.2, z))
        if not far: K(frame, ring(4.6, sp, .45, -1.25, -.95, z=z, n=n), bx(.7, .4, 1.1, 0, -1.25, z + sp + 2.1))
    K(frame, bx(4.6, .3, 1, 0, -.6, 10)); K('tile', prism([(-1.6, 17.6), (3.4, 20), (3.4, 20.5), (-1.6, 18)], -4, 4)); r = K.z['tile'].pop(); K('tile', shift(r, rz=math.pi / 2)); K(m, bx(8, 2.4, 2.2, 0, 2, 17.6)); return K.out()
def stand(): # one bay of the stands of the circus, 10 m wide, 34 m deep, 20 m high: a painted podium, three flights of tiers with a stair and a way out, an arcade on the crown. The public side is the front
    K = Kit(); P = [(-17, 0), (-17, 3.2), (-15.6, 3.2)]; y, z = -15.6, 3.2
    for f, (n, dy, dz) in enumerate(((7, 1.05, .62), (8, 1.05, .68), (5, 1.05, .74))):
        for _ in range(n): z += dz; P += [(y, z)]; y += dy; P += [(y, z)]
        y += 1.3; P += [(y, z)]
    P += [(17, z), (17, 0)]; s = prism(P, -5, 5)
    for v in s.verts: a, b = v.co.x, v.co.y; v.co.x, v.co.y = b, a
    bmesh.ops.reverse_faces(s, faces=s.faces); K('trav', s); K('marble', bx(10.02, .7, .5, 0, -16.8, 3.2)); K('paintRed', bx(10.02, .16, 2.1, 0, -17.06, .7)); K('gold', bx(10.02, .2, .18, 0, -17.08, 2.8))
    K('dark', bx(1.7, 1.2, 2.3, 2.6, -7.6, 7.5)); K('marble', bx(2.4, 1.5, .5, 2.6, -7.7, 9.8)); K('marble', [bx(1.1, .5, .5, -3.6, -15.3 + i * .92, 3.2 + i * .56) for i in range(8)])
    cols(K, 5, .34, [(-2.5, 11.5), (2.5, 11.5)], z, 6); K('marble', bx(10.02, 1, .6, 0, 11.5, z + 5)); K('plaster', bx(10.02, .6, 5.6, 0, 15.8, z)); r = prism([(10.8, z + 5.6), (17, z + 7.2), (17, z + 7.6), (10.8, z + 6)], -5, 5)
    for v in r.verts: a, b = v.co.x, v.co.y; v.co.x, v.co.y = b, a
    bmesh.ops.reverse_faces(r, faces=r.faces); K('tile', r); return K.out()
def pulvinar(): # the imperial box over the circus, 40 m wide, 30 m high, 16 m deep: a marble terrace on arches, a columned pavilion, red hangings, gilded eagles
    K = Kit()
    for i in range(5): x = -16 + i * 8; K('trav', arch(8, 11, -8, 8, 5, 5.4, x)); K('trav', ring(5, 5.4, .5, -8.3, -7.9, x)); K('dark', bx(5.4, .2, 10, x, -5.5, 0))
    K('marble', bx(41, 17, 1, 0, 0, 11, .15), bx(40, .5, 1.3, 0, -8, 12)); cols(K, 9, .55, [(x, -5) for x in (-16, -11, -6, 6, 11, 16)] + [(-6, -1), (6, -1)], 12); K('plaster', bx(38, 8, 9, 0, 3, 12)); K('dark', bx(4, .3, 6.4, 0, -1.1, 12), [bx(2, .2, 4, x, -1.1, 13.6) for x in (-13.5, -8.5, 8.5, 13.5)])
    entab(K, 38, 13, 21, 2, 0, 1); gable(K, 15, -7, 7.5, 23, 4.2); K('tile', prism([(-19.6, 23), (-7, 23), (-7, 25.2)], -5.4, 7.2), prism([(7, 23), (19.6, 23), (7, 25.2)], -5.4, 7.2))
    K('paintRed', [bx(3.2, .14, 5, x, -8.35, 6.6) for x in (-16, -8, 0, 8, 16)], [prism([(x - 1.9, 20.6), (x + 1.9, 20.6), (x + 1.1, 18.6), (x, 18), (x - 1.1, 18.6)], -4.95, -4.8) for x in (-13.5, -8.5, 8.5, 13.5)]); K('gold', [bx(3.2, .18, .3, x, -8.37, 6.5) for x in (-16, -8, 0, 8, 16)], [[ball(.5, (.7, .6, 1.2), (x, -8, 13.9), 0, 1, 0, 1)] + [tube((x, -8, 14), (x + s * 1.3, -8, 14.9), .2, .04, 4) for s in (-1, 1)] for x in (-19, 19)]); return K.out()
def carcer(gate=1): # one stall of the starting gates, 7 m wide, 12 m high, 8 m deep: an arch closed by a wooden grille between two herms, a pierced gallery above
    K = Kit(); K('marble', arch(7, 7.6, -4, 4, 4.4, 3.4), ring(4.4, 3.4, .4, -4.3, -3.9), bx(7.02, 9, .6, 0, 0, 7.6), bx(7.02, 7, .5, 0, 0, 11.5), bx(1.1, 1.1, 2.2, -3.5, -4.3, 0)); K('white', small((-3.5, -4.3, 2.2), 2.6, 1)); K('plaster', bx(7, 6.4, 3.3, 0, 0, 8.2)); K('dark', [bx(1.1, .1, 1.9, x, -3.25, 8.9) for x in (-2.2, 0, 2.2)]); K('paintRed', bx(7.02, .1, .5, 0, -3.24, 8.25))
    if gate: K('wood', [bx(.22, .2, 5.3 - abs(x) * .55, x, -3.6, 0) for x in (-1.8, -1.2, -.6, 0, .6, 1.2, 1.8)], [bx(4.2, .24, .24, 0, -3.62, z) for z in (.7, 2.2, 3.5)])
    K('tile', prism([(-3.5, 12), (3.5, 12), (3.5, 12.3), (-3.5, 12.3)], -3.7, 3.7)); return K.out()
def carceres_gate(): # the great arch of the starting gates, over the road: opening 25 m wide, 9.5 m clear, 46 m in all, two towers
    K = Kit(); P = [(-14, 0), (-12.6, 0), (-12.6, 5)] + [(math.cos(math.pi - math.pi * i / 12) * 12.6, 5 + math.sin(math.pi * i / 12) * 5.6) for i in range(1, 12)] + [(12.6, 5), (12.6, 0), (14, 0), (14, 13.5), (-14, 13.5)]
    K('marble', prism(P, -4, 4), bx(29, 9.4, .8, 0, 0, 13.5), bx(27, 7.4, .5, 0, 0, 17.2)); K('frieze', bx(28, 8.2, 2.9, 0, 0, 14.3))
    for s in (-1, 1):
        K('marble', bx(9.4, 10.4, 1.6, s * 18.6, 0, 0, .12), bx(9.6, 10.6, .8, s * 18.6, 0, 13), bx(9.6, 10.6, .7, s * 18.6, 0, 20)); K('plaster', bx(8.6, 9.6, 18.4, s * 18.6, 0, 1.6)); K('dark', bx(2.2, .2, 4.6, s * 18.6, -4.85, 5.4), [bx(1.1, .2, 2.2, s * 18.6 + x, -4.85, 15) for x in (-2.4, 0, 2.4)]); K('tile', lathe([(6.9, 0), (0, 4)], 4, (s * 18.6, 0, 20.7), math.pi / 4)); K('paintRed', bx(2, .12, 5, s * 15.4, -4.95, 6), bx(2, .12, 5, s * 21.8, -4.95, 6)); K('gold', lathe([(.1, 0), (.5, .4), (0, 1.6)], 6, (s * 18.6, 0, 24.4)))
    K('marble', bx(4.6, 3, 1, 0, 0, 17.7)); K('gold', [t for x in (-1.3, -.45, .45, 1.3) for t in (ball(.5, (.55, 1.6, .75), (x, -.6, 20), 0, 1, 0, 1), tube((x, -1.2, 20.2), (x, -1.9, 21.2), .26, .16, 5), tube((x, -1.8, 21.2), (x, -2.4, 20.9), .17, .1, 5), tube((x, -1, 19.8), (x, -1.2, 18.7), .13, .09, 4), tube((x, -.1, 19.8), (x, 0, 18.7), .15, .09, 4))], lathe([(1, 0), (1.15, 1.1), (.9, 1.2)], 8, (0, 1.6, 18.9)), small((0, 1.6, 19.2), 3.2)); return K.out()
def spina(): # one length of the low wall that splits the sand, 10 m: marble plinth and cap, carved panels between pilasters
    K = Kit(); K('marble', bx(10.02, 7, .5, 0, 0, 0), bx(10.02, 7, .4, 0, 0, 1.8), [bx(.7, 6.7, 1.3, x, 0, .5) for x in (-5, 0, 5)]); K('frieze', bx(10, 6.4, 1.3, 0, 0, .5)); K('water', bx(9, 4.4, .06, 0, 0, 2.2)); K('marble', [bx(10.02, .5, .35, 0, s * 2.6, 2.2) for s in (-1, 1)]); return K.out()
def counter(kind): # lap counter of the circus, 14 m long, 8 m high: seven bronze dolphins, or seven eggs, on a beam carried by four columns
    K = Kit(); K('marble', bx(15, 3.4, .8, 0, 0, 0, .1)); cols(K, 4.6, .36, [(x, y) for x in (-6, 6) for y in (-1, 1)], .8); K('marble', bx(14.4, 2.6, .7, 0, 0, 5.4))
    for i in range(7):
        x = -6 + i * 2
        if kind: K('gold', lathe([(0, 0), (.42, .3), (.52, .75), (.36, 1.3), (0, 1.6)], 8, (x, 0, 6.35))); K('marble', bx(.7, .7, .3, x, 0, 6.1))
        else: K('gold', [tube((x, -1.1, 6.35), (x, -.7, 6.9), .16, .3, 6), tube((x, -.7, 6.9), (x, .1, 7.3), .3, .28, 6), tube((x, .1, 7.3), (x, .8, 7.05), .28, .14, 6), tube((x, .8, 7.05), (x, 1.15, 7.7), .14, .05, 6), bx(.7, .25, .1, x, 1.2, 7.65), bx(.08, .5, .4, x, 0, 7.45)]); K('marble', bx(.5, 2, .3, x, 0, 6.1))
    return K.out()
def meta(): # turning post: three gilded cones ringed with reliefs on a half-round base, 9 m high
    K = Kit(); K('marble', lathe([(4.3, 0), (4.3, .5), (3.9, .7), (3.9, 2.5), (4.2, 2.7), (4.2, 3.1), (0, 3.1)], 14)); K('frieze', lathe([(3.94, 1), (3.94, 2.2)], 14))
    for a in (0, TAU / 3, TAU * 2 / 3): K('gold', lathe([(1.2, 0), (1.16, .5), (1.28, .6), (1.22, .9), (.9, 2.6), (1, 2.7), (.94, 2.95), (.5, 4.9), (.34, 5.2), (.46, 5.5), (.36, 5.9), (0, 6.2)], 9, (math.cos(a) * 1.75, math.sin(a) * 1.75, 3.1)))
    return K.out()
def obelisk(): # 27 m, red granite on a carved pedestal, gilded tip, four bronze lions at the foot
    K = Kit(); K('marble', bx(6.4, 6.4, .6, 0, 0, 0, .1), bx(5.4, 5.4, .6, 0, 0, .6, .1), bx(4.2, 4.2, .4, 0, 0, 4.4)); K('frieze', bx(3.8, 3.8, 3.2, 0, 0, 1.2)); K('granite', lathe([(1.9, 0), (1.3, 19.6)], 4, (0, 0, 4.8), math.pi / 4)); K('gold', lathe([(1.3, 0), (0, 2.2)], 4, (0, 0, 24.4), math.pi / 4))
    K('gold', [t for sx in (-1, 1) for sy in (-1, 1) for x, y in ((sx * 2.5, sy * 2.5),) for t in (ball(.5, (.7, 1.3, .7), (x, y, 1.65), 0, 1, 0, 1), ball(.38, (1, 1, 1.1), (x, y + sy * .6, 2.1), 0, 1, 0, 1))]); return K.out()

# ---------- temples ----------
def temple(w, l, cf, cs, hp, hc, shaft='marble', r=.8): # podium with its flight of steps, a deep porch, the closed hall, half-columns along it, pediment, painted frieze
    K = Kit(); y0 = -l / 2; ys = y0 + 5; st = hc * .16; e = r * 1.6
    steps(K, w * .72, 6, hp, 7, y0 + 3, m='trav'); K('trav', bx(w, l - 5, hp - .4, 0, 2.5, 0, .12), bx(w + .7, l - 4.4, .4, 0, 2.5, hp - .4), [bx(w * .13, 6, hp, s * w * .43, y0 + 3, 0, .1) for s in (-1, 1)])
    X = [-w / 2 + e + (w - 2 * e) * i / (cf - 1) for i in range(cf)]; gap = X[1] - X[0]; front = [(x, ys + e) for x in X] + [(x, ys + e + gap) for x in (X[0], X[-1])] + [(X[1], ys + e + gap * 1.6), (X[-2], ys + e + gap * 1.6)]
    cols(K, hc, r, front, hp, 8, shaft); yc = ys + e + gap * 2.4; back = l / 2 - .8; K('marble', bx(w - 2 * e, back - yc, hc, 0, (yc + back) / 2, hp)); K('plaster', bx(w - 2 * e + .06, back - yc - 1, hc * .62, 0, (yc + back) / 2, hp + hc * .2)); m = max(2, cs)
    cols(K, hc, r * .9, [(s * (w / 2 - e), yc + (back - yc) * (i + .5) / m) for s in (-1, 1) for i in range(m)], hp, 6, shaft); K('dark', bx(w * .2, .2, hc * .62, 0, yc - .06, hp)); K('gold', [bx(.35, .3, hc * .62, s * w * .115, yc - .12, hp) for s in (-1, 1)], bx(w * .25, .34, .4, 0, yc - .12, hp + hc * .62))
    entab(K, w - .2, l - 5.4, hp + hc, st, 0, 2.4); gable(K, w + .4, ys - .6, l / 2 + .2, hp + hc + st, w * .19); K('marble', [bx(1.5, 1.5, 1.2, s * w * .43, y0 + 1, hp) for s in (-1, 1)]); K('gold', [small((s * w * .43, y0 + 1, hp + 1.2), 3.2, 1) for s in (-1, 1)]); return K.out()
def round_temple(h=14, r=8, n=14): # ring of columns round a drum, a conical tiled roof
    K = Kit(); K('trav', lathe([(r + 1.4, 0), (r + 1.4, .45), (r + .9, .45), (r + .9, .9), (r + .4, .9), (r + .4, 1.35), (0, 1.35)], 18)); H = h * .62; cols(K, H, .46, [(math.cos((i + .5) / n * TAU) * (r - .5), math.sin((i + .5) / n * TAU) * (r - .5)) for i in range(n)], 1.35, 7)
    K('marble', lathe([(r - 2.6, 1.35), (r - 2.6, 1.35 + H)], 14), lathe([(r - 1.2, 1.35 + H), (r, 1.35 + H), (r, 1.9 + H), (r + .5, 2.3 + H), (r + .5, 2.6 + H)], 18)); K('tile', lathe([(r + .7, 2.6 + H), (r * .5, 2.6 + H + (h - 2.6 - H) * .55), (.5, h), (0, h)], 18)); K('dark', bx(2.2, .3, H * .7, 0, -(r - 2.65), 1.35)); K('gold', lathe([(.2, 0), (.6, .5), (.3, 1.1), (0, 1.8)], 6, (0, 0, h - .1))); return K.out()
def pantheon(): # drum of 27 m radius in three rings, stepped dome with its eye, the porch of eight granite columns, bronze doors. 44 m high; the porch looks to the front, 24 m ahead of the drum
    K = Kit(); K('brick', lathe([(27, 0), (27, 12.4)], 30), lathe([(26.8, 13.4), (26.8, 22)], 30), lathe([(26.6, 23), (26.6, 29.4)], 30)); K('marble', lathe([(27.8, 0), (27.8, 1.6), (27, 1.8)], 30), *[lathe([(26.9, z), (27.8, z + .5), (27.8, z + .9), (26.6, z + 1.1)], 30) for z in (12.4, 22, 29.4)])
    P = [(26.6, 30.4)]
    for k in range(5): P += [(26.4 - k * 1.9, 31.6 + k * 1.15), (24.7 - k * 1.9, 31.7 + k * 1.15)]
    K('lead', lathe(P + [(14, 38.6), (9.5, 40.8), (4.6, 41.9), (4.6, 42.3), (4, 42.3), (4, 41)], 30)); K('dark', lathe([(4.1, 41.2), (0, 41.2)], 12)); K('dark', [shift(bx(2.6, .3, 4.2, 0, -26.9, 24), rz=a * TAU / 14) for a in range(14) if a not in (0, 7)])
    steps(K, 36, 3, 1.3, 4, -44, m='marble'); K('marble', bx(36, 18, 1.3, 0, -33.6, 0)); X = [-15.4 + i * 4.4 for i in range(8)]; cols(K, 13.4, .95, [(x, -41) for x in X] + [(x, y) for x in (X[0], X[2], X[5], X[7]) for y in (-36.6, -32.2)], 1.3, 8, 'granite')
    K('brick', bx(33, 9, 24, 0, -26, 0)); K('marble', bx(33.4, 9.4, 1, 0, -26, 24)); K('dark', bx(6.4, .3, 11, 0, -30.6, 1.3)); K('gold', bx(2.5, .34, 9.6, -1.5, -30.66, 1.3), bx(2.5, .34, 9.6, 1.5, -30.66, 1.3)); entab(K, 34, 14, 14.7, 2.2, 0, -35.2); gable(K, 34.6, -42.8, -27, 16.9, 7.2); return K.out()

# ---------- arches, columns ----------
def arch_titus(): # over the road: opening 22 m wide, 13 m clear, 36 m in all, 21 m high, 9 m deep. Engaged columns, winged victories, an inscribed attic, a gilded team on top
    K = Kit(); K('marble', arch(36, 15.4, -4, 4, 22, 2.4, n=12), ring(22, 2.4, 1, -4.35, -3.95, n=12), ring(22, 2.4, 1, 3.95, 4.35, n=12), [bx(7.6, 9.6, 2.2, s * 14.6, 0, 0, .12) for s in (-1, 1)], bx(37.4, 10, .8, 0, 0, 16.6), bx(35, 8.6, 4, 0, 0, 17.4), bx(36, 9.4, .6, 0, 0, 21.4)); K('frieze', bx(36.4, 9, 1.2, 0, 0, 15.4))
    for y in (-4.5, 4.5): cols(K, 13.2, .72, [(s * x, y) for s in (-1, 1) for x in (11.9, 17.2)], 2.2)
    K('paintRed', [bx(16, .16, 2.7, 0, y, 18) for y in (-4.4, 4.4)]); K('gold', [bx(1, .2, .55, -7 + i * 1.4 + (i % 3) * .1, y, 19.6 - k * 1.05) for y in (-4.45, 4.45) for k in (0, 1) for i in range(11) if (i + k * 2) % 5]); K('marble', bx(1.8, 9.2, 2.6, 0, 0, 12.6, .15))
    for y in (-4.25, 4.25): K('gold', [t for s in (-1, 1) for t in (ball(.9, (1.5, .35, .7), (s * 7.4, y, 12.9), 0, 1, 0, 1), ball(.4, (1, .6, 1.1), (s * 6, y, 13.7), 0, 1, 0, 1), tube((s * 7.6, y, 13.2), (s * 10, y, 14.7), .5, .08, 4))])
    K('gold', [t for x in (-2.1, -.7, .7, 2.1) for t in (ball(.8, (.55, 1.6, .75), (x, -1, 24.4), 0, 1, 0, 1), tube((x, -2, 24.8), (x, -3, 26.4), .42, .26, 5), tube((x, -2.9, 26.4), (x, -3.9, 25.9), .27, .16, 5), tube((x, -1.7, 24.2), (x, -2.3 + (x > 0) * .4, 22.3), .2, .14, 4), tube((x, -.2, 24.2), (x, -.1, 22.2), .24, .14, 4))], lathe([(1.5, 0), (1.8, 1.6), (1.4, 1.8)], 8, (0, 2.4, 22.4)), small((0, 2.4, 23), 4.6)); return K.out()
def arch_triple(): # 26 m wide, 21 m high, 7.4 m deep: a great opening between two small ones, detached columns carrying barbarian statues, round medallions
    K = Kit(); K('marble', arch(9.4, 14, -3, 3, 6.6, 7.6, n=8), ring(6.6, 7.6, .6, -3.3, -2.95, n=8)); K('dark', bx(6.8, .1, 1, 0, 3, 0))
    for s in (-1, 1): K('marble', arch(8.3, 14, -3, 3, 3.6, 4.6, s * 8.85), ring(3.6, 4.6, .4, -3.25, -2.95, s * 8.85)); K('frieze', bx(5, .2, 1.3, s * 8.85, -3.06, 7.9)); d = lathe([(0, 0), (1.1, 0), (.9, .25), (0, .3)], 9); [setattr(v, 'co', Vector((v.co.x + s * 8.85, -3 - v.co.z, v.co.y + 11))) for v in d.verts]; K('gold', d)
    K('marble', bx(27, 7.4, 1.2, 0, 0, 14), bx(26, 6, 4.4, 0, 0, 15.2), bx(27, 7, .7, 0, 0, 19.6)); K('paintRed', bx(9, .16, 3, 0, -3.06, 15.9)); K('gold', [bx(.7, .2, .45, -3.4 + i * .85, -3.12, 18 - k * .9) for k in range(3) for i in range(9) if (i + k) % 4])
    K('marble', [bx(1.7, 1.7, 2.6, x, -3.8, 0) for x in (-12.2, -4.8, 4.8, 12.2)]); cols(K, 11, .5, [(x, -3.8) for x in (-12.2, -4.8, 4.8, 12.2)], 2.6, 7, 'ochreStone'); K('white', [small((x, -3.7, 15.2), 3.8, 1) for x in (-12.2, -4.8, 4.8, 12.2)]); return K.out()
def arch_janus(): # four-faced arch, 16 x 18 x 16 m: a passage on each axis, two rows of niches with their shells
    K = Kit(); K('marble', [bx(5, 5, 11.5, sx * 5.5, sy * 5.5, 0, .1) for sx in (-1, 1) for sy in (-1, 1)], [bx(5.5, 5.5, 1.1, sx * 5.5, sy * 5.5, 0) for sx in (-1, 1) for sy in (-1, 1)], bx(16.6, 16.6, .8, 0, 0, 11.4), bx(17, 17, .8, 0, 0, 17.2)); K('brick', bx(15.6, 15.6, 5, 0, 0, 12.2))
    for q in range(4):
        a = q * math.pi / 2; K('marble', shift(prism([(-3, 7.6)] + arc(3, 7.6, 7)[1:-1] + [(3, 7.6), (3, 11.4), (-3, 11.4)], -8, -3), rz=a), shift(ring(6, 7.6, .5, -8.25, -7.9), rz=a))
        for s in (-1, 1):
            for z in (2.4, 7): K('dark', shift(bx(1.3, .1, 2.3, s * 5.5, -8.02, z), rz=a)); K('marble', shift(bx(1.9, .35, .3, s * 5.5, -8.05, z - .3), rz=a), shift(bx(1.9, .4, .35, s * 5.5, -8.05, z + 2.3), rz=a)); K('gold', [shift(t, rz=a) for t in small((s * 5.5, -8.1, z), 2)])
    K('tile', lathe([(11.6, 18), (0, 20.4)], 4, turn=math.pi / 4)); return K.out()
def trajan(h=38): # sculpted column: a carved pedestal, a wreath, a spiral of reliefs climbing the shaft, a gilded emperor
    K = Kit(); K('marble', bx(7.4, 7.4, .6, 0, 0, 0, .08), bx(6.8, 6.8, .7, 0, 0, 5.4), lathe([(2.9, 6.1), (3, 6.6), (2.7, 7)], 12)); K('frieze', bx(6, 6, 4.8, 0, 0, .6)); K('dark', bx(1.6, .1, 2.6, 0, -3.02, .6)); r0, r1, z0, z1 = 2.3, 2.05, 7, h - 6.4; K('marble', lathe([(r0, z0), (r1, z1)], 12))
    bm = bmesh.new(); turns, n = 9, 12; V = []
    for i in range(turns * n + 1): f = i / (turns * n); a = i / n * TAU; z = z0 + .2 + (z1 - z0 - 2.4) * f; r = r0 + (r1 - r0) * f; V.append([bm.verts.new((math.cos(a) * q, math.sin(a) * q, z + dz)) for q, dz in ((r, 0), (r + .2, .12), (r + .2, .42), (r, .55))]) # the raised thread between two bands of figures
    for p, q in zip(V, V[1:]): [bm.faces.new((p[k], q[k], q[k + 1], p[k + 1])) for k in range(3)]
    K('marble', bm); rnd = random.Random(3); K('gold', [ball(.3, (1, 1, 1.9), (math.cos(a) * (r0 - .02 - f * .2), math.sin(a) * (r0 - .02 - f * .2), z0 + 1.7 + (z1 - z0 - 2.4) * f), 0, 1, 0, 0) for i in range(80) for f in [i / 80] for a in [f * turns * TAU + .2]])
    K('marble', lathe([(r1, z1), (r1 + .4, z1 + .4), (r1 + .9, z1 + 1.2)], 12), bx(6, 6, .7, 0, 0, z1 + 1.2, .08), lathe([(1.5, z1 + 1.9), (1.4, z1 + 3)], 9)); K('gold', small((0, 0, z1 + 3), 4.8)); return K.out()

# ---------- great halls, palace, mausoleum ----------
def basilica(m='marble', far=0): # one bay of a basilica, 10 m wide, 28 m high, 20 m deep (its front half: two back to back make the hall): two orders of arches and half-columns, a set-back upper storey with its windows, tiled roofs
    K = Kit(); z = 0
    for H, sp in ((9.6, 4.4), (8.4, 3.4)):
        K(m, arch(10, H, -10, -7, 6, sp, z=z, n=5 if far else 7), bx(10.02, 3.6, 1, 0, -8.6, z + H - 1)); K('dark', bx(6.4, .2, H - 1, 0, -7.1, z)); cols(K, H - 1, .55, [(-5, -10.2)], z, 6 if far else 8, 'granite' if z else 'ochreStone')
        if not far: K('marble', ring(6, sp, .45, -10.25, -9.9, z=z, n=7), bx(.7, .5, 1, 0, -10.2, z + sp + 2.7))
        z += H
    K('marble', bx(10.02, .4, 1.1, 0, -10.2, 9.6)); r = lambda P: side(shift(prism(P, -5, 5), 0)) # a roof section given along the depth
    K('tile', r([(-10.6, 18), (-2.4, 20.6), (-2.4, 21), (-10.6, 18.4)]), r([(-3.2, 25.4), (10, 30), (10, 30.5), (-3.2, 25.9)])); K(m, bx(10, 12, 25.6, 0, 4, 0)); K('dark', [bx(2, .1, 3, x, -2.04, 21.4) for x in (-2.5, 2.5)]); K('marble', bx(10.02, .8, .7, 0, -2.2, 24.7), [bx(2.8, .3, .3, x, -2.1, 21.1) for x in (-2.5, 2.5)]); return K.out()
def basilica_end(m='marble'): # the short side that closes it: a gable of 40 m, a door, three great windows
    K = Kit(); K(m, prism([(-20, 0), (20, 0), (20, 18), (12, 20.6), (12, 25.6), (0, 30), (-12, 25.6), (-12, 20.6), (-20, 18)], -1, 1)); K('marble', bx(41, 3, 1.4, 0, 0, 0), bx(40.6, 2.8, .9, 0, 0, 17.4), prism([(-12.8, 25.4), (0, 30), (12.8, 25.4), (12.8, 26.4), (0, 31.2), (-12.8, 26.4)], -1.4, 1.4)); K('dark', [arch_fill(x, 4.6, 10, 5) for x in (-8, 0, 8)], bx(5, .2, 7, 0, -1.05, 1.4)); K('gold', bx(5.8, .3, .6, 0, -1.1, 8.4)); K('marble', [ring(4.6, 5, .5, -1.4, -.95, x, 10) for x in (-8, 0, 8)]); return K.out()
def arch_fill(x, ow, z, sp, y=-1.05, n=6): return prism([(x - ow / 2, z)] + arc(ow / 2, z + sp, n, x=x) + [(x + ow / 2, z)], y, y + .1) # a dark opening laid on a wall
def vault(): # one of the three great vaults of the brick basilica, 24.6 m wide, 36 m high, 26 m deep: coffered barrel, thick piers, a marble lining at the foot
    K = Kit(); K('brick', arch(24.6, 33, -13, 11, 18.6, 15.5, n=10), bx(24.6, 2, 33, 0, 12, 0)); K('marble', bx(24.8, 24.6, 1, 0, -1, 33), ring(18.6, 15.5, 1, -13.4, -12.9, n=10), [bx(3.3, 24.4, 6, s * 11, -1, 0, .1) for s in (-1, 1)], bx(18.6, .4, 6, 0, 10.9, 0)); K('dark', arch_fill(0, 7, 16, 4, 10.85), [bx(3, .2, 5, x, 10.85, 7.5) for x in (-5.5, 0, 5.5)])
    for j in range(4): # the ribs between the coffers
        y = -11 + j * 6.4; K('plaster', prism(arc(9.32, 15.5, 10) + arc(8.5, 15.5, 10, 0, math.pi), y, y + 1.3))
    for a in (30, 60, 90, 120, 150): q = math.radians(a); K('plaster', tube((math.cos(q) * 9.1, -11, 15.5 + math.sin(q) * 9.1), (math.cos(q) * 9.1, 9, 15.5 + math.sin(q) * 9.1), .75, .75, 6))
    K('tile', prism([(-12.3, 34), (12.3, 34), (0, 36.6)], -13, 13)); return K.out()
def palace(): # one bay of the imperial palace over the circus, 15 m wide, 38 m high, 20 m deep: two storeys of tall brick arches, a hanging garden, a marble loggia, a tiled roof
    K = Kit(); K('brick', arch(15, 13.4, -10, -5, 9, 6.4, n=8), arch(15, 9, -8.6, -5, 5, 4.2, z=14.4, n=7), bx(15, 15, 23.4, 0, 2.5, 0)); K('dark', arch_fill(0, 9.4, 0, 6.4, -5.1), arch_fill(0, 5.4, 14.4, 4.2, -5.1)); K('trav', bx(15.02, 6, 1, 0, -7.4, 13.4), bx(15.02, 5, .9, 0, -7, 23.4), ring(9, 6.4, .7, -10.35, -9.9, n=8), ring(5, 4.2, .5, -8.9, -8.55, z=14.4), bx(1.4, 1, 13.4, -7.5, -10.1, 0), bx(1.2, .8, 9, -7.5, -8.7, 14.4)); K('leaf', [ball(.9, (1.5, .8, .8), (x, -9.6, 14.9), .3, 1.4, i, 1) for i, x in enumerate((-5.4, -2.6, 2.9, 5.6))])
    K('marble', bx(15.02, .3, 1.1, 0, -9.1, 24.3)); cols(K, 8.6, .5, [(x, -7.6) for x in (-7.5, -3.75, 0, 3.75)], 24.3, 7, 'shaft'); K('plaster', bx(15, 12, 9.4, 0, 4, 24.3)); K('dark', [bx(1.8, .2, 5, x, -2.05, 24.4) for x in (-5.6, 0, 5.6)]); K('paintRed', bx(15.02, .1, 1.6, 0, -2.04, 30.6)); entab(K, 15.02 - .5, 1.6, 32.9, 1.4, 0, -7.6); K('tile', side(prism([(-9.2, 34.3), (10, 38), (10, 38.5), (-9.2, 34.8)], -7.5, 7.5))); return K.out()
def belvedere(): # half-round tower on the slope, 26 m: a rusticated drum, a ring of columns, a shallow dome
    K = Kit(); K('brick', lathe([(11.6, 0), (11, 11)], 18)); K('trav', lathe([(12.2, 0), (12.2, 1.4), (11.6, 1.6)], 18), lathe([(11, 11), (12, 11.6), (12, 12.4), (0, 12.4)], 18)); K('dark', [shift(arch_fill(0, 3.4, 2.6, 3.6, -11.6), rz=i * TAU / 8) for i in range(8)]); cols(K, 8, .5, [(math.cos((i + .5) / 14 * TAU) * 10.4, math.sin((i + .5) / 14 * TAU) * 10.4) for i in range(14)], 12.4, 7); K('plaster', lathe([(7.6, 12.4), (7.6, 20.4)], 14)); K('dark', [shift(bx(1.8, .2, 5, 0, -7.55, 12.4), rz=i * TAU / 6) for i in range(6)])
    K('marble', lathe([(9.4, 20.4), (11.2, 20.4), (11.2, 21.4), (11.8, 21.8), (11.8, 22.2)], 18)); K('tile', lathe([(12, 22.2), (8.6, 24), (4, 25.6), (0, 26)], 18)); K('gold', lathe([(.3, 0), (.8, .8), (0, 2.6)], 6, (0, 0, 25.8))); return K.out()
def nymphaeum(): # wall of niches and columns with a long basin, 22 m wide, 13 m high
    K = Kit(); K('marble', bx(22, 3, 11, 0, 3.5, 0), bx(23, 11, .6, 0, 0, 0, .1), bx(22.4, .8, 1.3, 0, -4.9, .6, .1), [bx(.8, 7, 1.3, s * 10.8, -1.4, .6, .1) for s in (-1, 1)]); K('water', bx(21, 6.6, .1, 0, -1.4, 1.4)); K('frieze', bx(22.1, .2, 1.2, 0, 1.94, 1.5))
    for x in (-7, 0, 7): K('dark', arch_fill(x, 3.2, 3.2, 3.2, 1.9)); K('gold', small((x, 1.6, 3.2), 4, 1)); K('marble', ring(3.2, 3.2, .4, 1.6, 2, x, 3.2)); K('water', prism([(x - .5, 1.4), (x + .5, 1.4), (x + .3, 3), (x - .3, 3)], .8, 1))
    cols(K, 6.4, .42, [(x, .9) for x in (-10, -4.4, -2.6, 2.6, 4.4, 10)], 2.6, 7, 'ochreStone'); K('marble', [bx(3.4, 2.4, 1.6, x, .9, 1) for x in (-3.5, 3.5)], [bx(1.8, 2.4, 1.6, x, .9, 1) for x in (-10, 10)]); entab(K, 22, 3, 9.4, 1.6, 0, 1.6); K('marble', prism([(-4.6, 11), (4.6, 11), (0, 13.4)], 0, 3)); return K.out()
def curia(): # senate house, 22 x 26 x 28 m: tall brick hall with four buttresses, bronze doors, three windows, a gable
    K = Kit(); K('brick', prism([(-10, 0), (10, 0), (10, 20), (0, 25.4), (-10, 20)], -13, 13)); K('marble', bx(21, 27.4, 2, 0, 0, 0, .12), [bx(1.8, 1.8, 20, sx * 9.8, sy * 13, 0, .1) for sx in (-1, 1) for sy in (-1, 1)], prism([(-10.8, 19.8), (0, 25.4), (10.8, 19.8), (10.8, 20.8), (0, 26.6), (-10.8, 20.8)], -13.8, -12.8), bx(21, .8, .8, 0, -13.1, 19.4)); K('tile', prism([(-10.9, 20), (0, 25.6), (10.9, 20), (10.9, 20.6), (0, 26.3), (-10.9, 20.6)], -12.8, 13.8)); steps(K, 9, 3.4, 2, 5, -15.3, m='marble')
    K('dark', [bx(2.4, .2, 5, x, -13.06, 11.6) for x in (-5, 0, 5)]); K('gold', bx(4.4, .3, 6.4, 0, -13.1, 2), bx(1.1, .5, 2.6, 0, -13.2, 22)); K('marble', [bx(.7, .6, 7.4, s * 2.6, -13.2, 2) for s in (-1, 1)], prism([(-3.6, 9.4), (3.6, 9.4), (0, 11)], -13.7, -12.9)); return K.out()
def rostra(): # speakers' platform, 20 x 8 m: bronze ship rams along the front, five honorary columns behind
    K = Kit(); K('marble', bx(20, 8, .6, 0, 0, 0), bx(19.4, 7.4, 2.8, 0, 0, .6, .1), bx(20, 8, .5, 0, 0, 3.4), [bx(20 / 3 - 1, .25, .9, x, -3.8, 3.9) for x in (-6.6, 0, 6.6)]); K('gold', [t for i in range(6) for x in [-8 + i * 3.2] for t in (tube((x, -3.7, 2), (x, -5.2, 1.7), .42, .16, 6), bx(.9, .7, .12, x, -5, 1.9), bx(.9, .7, .12, x, -5, 1.5), tube((x, -3.7, 2.7), (x, -4.6, 3.2), .2, .06, 4))]); cols(K, 9, .42, [(x, 2.6) for x in (-8, -4, 0, 4, 8)], 3.9, 7, 'granite'); K('gold', [small((x, 2.6, 12.9), 2.6, i % 2) for i, x in enumerate((-8, -4, 0, 4, 8))]); return K.out()
def mausoleum(): # Hadrian's tomb: a square base, a drum of 32 m radius between pilasters, statues on its rim, an earth mound with its cypresses, a gilded team on the top. 48 m high
    K = Kit(); K('trav', bx(76, 76, 9.4, 0, 0, 0, .3), bx(77.4, 77.4, 1.2, 0, 0, 9.4), lathe([(32, 10.6), (32, 28.6)], 32), lathe([(32, 28.6), (33.4, 29.4), (33.4, 30.6), (31, 30.8), (31, 32)], 32), lathe([(9, 32), (9, 43.4), (9.8, 44), (9.8, 44.8), (0, 44.8)], 16)); K('marble', [shift(bx(1.5, .8, 17, 0, -32, 11), rz=(i + .5) * TAU / 24) for i in range(24)], bx(76.6, 76.6, 1, 0, 0, 0)); K('white', [small((math.cos(i * TAU / 16) * 31.4, math.sin(i * TAU / 16) * 31.4, 32), 5, i % 2) for i in range(16)], [small((sx * 36, sy * 36, 10.6), 6, 1) for sx in (-1, 1) for sy in (-1, 1)])
    K('leaf', lathe([(30.6, 31.8), (24, 35.6), (15, 39), (9, 40)], 24), [lathe([(.2, 0), (1.1, 1.4), (1, 4), (.4, 6.6), (0, 7.8)], 6, (math.cos(i * TAU / 12 + .2) * 20, math.sin(i * TAU / 12 + .2) * 20, 36.4)) for i in range(12)]); K('gold', small((0, 0, 44.8), 7)); K('dark', bx(5, .4, 7, 0, -38.1, 0), [bx(1.6, .3, 2.6, x, -38.1, 5) for x in (-28, -20, -12, 12, 20, 28)]); K('marble', bx(7, .8, 1, 0, -38.2, 7), [bx(1, .8, 7, s * 3, -38.2, 0) for s in (-1, 1)]); return K.out()
def thermae(): # one bay of the baths, 20 m wide, 24 m high, 22 m deep (front half): a great half-round window in three lights, buttresses, cross-vaulted roofs
    K = Kit(); K('brick', bx(20, 20, 13, 0, 1, 0), prism([(-10, 13), (-8, 13)] + arc(8, 13, 10)[1:-1] + [(8, 13), (10, 13), (10, 21), (-10, 21)], -4, 11), bx(20, 7, 10, 0, -7.6, 0)); K('dark', arch_fill(0, 16, 13, 0, -3.4, 10), [arch_fill(x, 3, 1.4, 4, -11.16) for x in (-6, 0, 6)]); K('trav', [bx(1, .8, 7.4, x, -3.8, 13) for x in (-2.8, 2.8)], bx(20.02, 16, .8, 0, 3.4, 21), bx(20.02, 8, .8, 0, -7.6, 10), ring(16, 13, .9, -4.4, -3.9, n=10), [ring(3, 4, .35, -11.35, -11, x, 1.4) for x in (-6, 0, 6)], bx(1.8, 5, 17, -10, -6, 0, .1)); K('tile', prism([(-10, 21.8), (10, 21.8), (0, 25)], -4.6, 11), side(prism([(-11.6, 10.8), (-4.2, 12.6), (-4.2, 13), (-11.6, 11.2)], -10, 10))); return K.out()

# ---------- streets ----------
def insula(v): # block of flats, 14 m wide, 13 m deep, 4 or 5 storeys: shops under arches or lintels with their counters and awnings, a wooden balcony, uneven windows, a tiled roof. v = 0, 1, 2
    K = Kit(); w, d = 14, 13; m = ('plaster', 'brick', 'plaster2')[v]; F = (4, 5, 4)[v]; rnd = random.Random(20 + v); H = 4.6 + F * 3.4; y = -d / 2
    K(m, bx(w, d, H, 0, 0, 0), bx(w + .5, .5, .4, 0, y, 4.3)); K('dado', bx(w + .08, d + .08, 1.1, 0, 0, 0))
    for i, x in enumerate((-4.6, 0, 4.6)):
        if v == 1: K('dark', arch_fill(x, 3.2, 0, 2.2, y - .06)); K('trav', ring(3.2, 2.2, .35, y - .25, y, x))
        else: K('dark', bx(3.2, .1, 3.3, x, y - .06, 0)); K('trav', bx(3.8, .35, .4, x, y - .05, 3.3))
        if i != v: K('marble', bx(2.2, .9, 1, x - .4, y - .5, 0)); K('clay', [lathe([(.1, 0), (.24, .2), (.24, .4), (.1, .55)], 6, (x - 1.1 + k * .7, y - .5, 1)) for k in range(3)])
        if i != (v + 1) % 3: K('cloth', prism([(0, 3.6), (-2.2, 2.7), (-2.2, 2.45), (-2.12, 2.6), (0, 3.45)], x - 1.9, x + 1.9)); q = K.z['cloth'].pop(); [setattr(p, 'co', Vector((p.co.y, y + p.co.x, p.co.z))) for p in q.verts]; bmesh.ops.reverse_faces(q, faces=q.faces); K('cloth', q); K('wood', [tube((x + s * 1.8, y - 2.1, 0), (x + s * 1.8, y - 2.1, 2.6), .06, .05, 4) for s in (-1, 1)])
    for f in range(F):
        z = 4.7 + f * 3.4 + .9
        for x in (-4.9, -1.7, 1.7, 4.9):
            if rnd.random() < .86: window(K, 1 + .2 * (v == 1), 1.6, x + rnd.uniform(-.25, .25), y - .03, z, 'wood' if rnd.random() < .7 else 0)
        for s in (-1, 1): K('dark', bx(.08, 1, 1.5, s * (w / 2 + .03), -2.4, z), bx(.08, 1, 1.5, s * (w / 2 + .03), 2.2, z)); K('wood', bx(.1, .5, 1.5, s * (w / 2 + .05), -1.6, z), bx(.1, .5, 1.5, s * (w / 2 + .05), 3, z))
        if f == (0, 1, 2)[v]: B = 8 if v else 12.4; bx0 = (0, -2.4, 2.2)[v]; K('wood', bx(B, 1.5, .2, bx0, y - .7, 4.7 + f * 3.4), bx(B, .12, .14, bx0, y - 1.4, 5.7 + f * 3.4), [bx(.12, .12, 1, bx0 - B / 2 + B * i / 8, y - 1.4, 4.8 + f * 3.4) for i in range(9)], [prism_side(bx0 - B / 2 + .5 + (B - 1) * i / 3, y, 4.7 + f * 3.4) for i in range(4)])
    e = 7.7; K('tile', prism([(-e, H - .1), (0, H + 2.6), (e, H - .1), (e, H + .3), (0, H + 3.1), (-e, H + .3)], y - .8, -y + .8)); K(m, prism([(-7, H), (7, H), (0, H + 2.5)], y, -y)); K('wood', [bx(.2, .9, .22, -6 + i * 2.4, y - .4, H - .3) for i in range(6)])
    if v == 2: K(m, bx(3.4, 3.4, 4.4, 4.2, 2.4, H)); K('tile', lathe([(2.8, 0), (0, 1.5)], 4, (4.2, 2.4, H + 4.4), math.pi / 4)); K('dark', bx(1, .1, 1.4, 4.2, .66, H + 2.2))
    return K.out()
def prism_side(x, y, z): q = prism([(0, 0), (-1.2, 0), (0, -1)], x - .1, x + .1); [setattr(p, 'co', Vector((p.co.y, y + p.co.x, z + p.co.z))) for p in q.verts]; bmesh.ops.reverse_faces(q, faces=q.faces); return q # a bracket under a balcony
def domus(): # town house, 18 x 9 x 16 m: blind walls painted red at the foot, a porch, low tiled roofs round the open court
    K = Kit(); K('plaster', bx(18, 5, 6, 0, -5.5, 0), bx(18, 5, 5.2, 0, 5.5, 0), [bx(5, 6, 5.2, s * 6.5, 0, 0) for s in (-1, 1)]); K('dado', bx(18.08, 16.08, 1.5, 0, 0, 0)); cols(K, 4, .32, [(-1.8, -9), (1.8, -9)], .3); K('marble', bx(5, 2.4, .3, 0, -8.9, 0), bx(4.8, 2, .5, 0, -8.8, 4.3), prism([(-2.6, 4.8), (2.6, 4.8), (0, 6)], -9.8, -8)); K('wood', bx(1.9, .2, 3.2, 0, -8.06, .3)); [window(K, .9, 1.1, x, -8.03, 3.4) for x in (-6.4, -3.8, 3.8, 6.4)]
    K('tile', side(prism([(-8.7, 5.9), (-5.5, 7.7), (-2.4, 5.9)], -9.4, 9.4)), side(prism([(2.4, 5.1), (5.5, 6.9), (8.7, 5.1)], -9.4, 9.4)), [prism([(s * 9.4, 5.1), (s * 6.5, 6.7), (s * 3.6, 5.1)], -3, 3) for s in (-1, 1)]); K('leaf', ball(1.6, (1, 1, 1.3), (0, .4, 5), .35, 1.2, 3, 2)); K('bark', tube((0, .4, 0), (0, .4, 4), .2, .15, 5)); return K.out()
def horrea(): # brick warehouse of the port, 30 x 13 x 18 m: buttresses, a travertine gate, high slit windows, three tiled roofs
    K = Kit(); K('brick', bx(30, 18, 10, 0, 0, 0), [bx(1.2, 1.2, 9, x, -9.2, 0) for x in (-14.4, -9.6, -4.8, 4.8, 9.6, 14.4)], [prism([(x - 5, 10), (x + 5, 10), (x, 13)], -9, 9) for x in (-10, 0, 10)]); K('trav', bx(7, 1.4, 1, 0, -9.3, 5.6), [bx(1.1, 1.3, 5.6, s * 2.8, -9.3, 0) for s in (-1, 1)], prism([(-3.8, 6.6), (3.8, 6.6), (0, 8.4)], -10, -8.6), bx(30.3, 18.3, .5, 0, 0, 9.6)); K('wood', bx(4.4, .3, 5.6, 0, -9.1, 0)); K('dark', [bx(.5, .1, 1.8, x, -9.04, 6.4) for x in (-12, -7.2, 7.2, 12)], [bx(1.6, .1, 1.6, x, -9.04, 10.6) for x in (-10, 0, 10)])
    K('tile', [prism([(x - 5.2, 9.9), (x, 13), (x + 5.2, 9.9), (x + 5.2, 10.3), (x, 13.5), (x - 5.2, 10.3)], -9.6, 9.6) for x in (-10, 0, 10)]); return K.out()
def stoa(): # one bay of a portico, 6 m wide, 7.4 m high, 5 m deep: a column, a painted back wall, a lean-to roof
    K = Kit(); K('trav', bx(6.02, 5.4, .4, 0, 0, 0)); cols(K, 4.8, .34, [(-3, -2)], .4); K('marble', bx(6.02, .8, .7, 0, -2, 5.2)); K('plaster', bx(6.02, .5, 6.4, 0, 2.2, .4)); K('dado', bx(6.03, .56, 1.6, 0, 2.2, .4)); K('tile', side(prism([(-2.9, 5.9), (2.7, 7.3), (2.7, 7.6), (-2.9, 6.2)], -3.01, 3.01))); return K.out()
def villa(): # riverside villa, 40 x 13 x 24 m: a long portico between two pavilions, a terrace, a tower
    K = Kit(); K('trav', bx(42, 24, 1.4, 0, 0, 0, .15)); K('plaster', bx(26, 10, 6.4, 0, 4, 1.4), [bx(8, 18, 8, s * 16, 0, 1.4) for s in (-1, 1)], bx(6, 6, 12, 8, 6, 1.4)); K('dado', bx(26.06, 10.06, 1.5, 0, 4, 1.4), [bx(8.06, 18.06, 1.5, s * 16, 0, 1.4) for s in (-1, 1)]); cols(K, 5, .36, [(-10.5 + i * 3.5, -4.6) for i in range(7)], 1.4); K('marble', bx(24, 1, .7, 0, -4.6, 6.4)); steps(K, 8, 3, 1.4, 4, -13.4)
    K('tile', side(prism([(-5.4, 7.1), (4, 10.4), (9.6, 7.7)], -13, 13)), [prism([(s * 16 - 4.6, 9.3), (s * 16, 11.6), (s * 16 + 4.6, 9.3)], -9.8, 9.8) for s in (-1, 1)], lathe([(4.9, 13.4), (0, 15.6)], 4, (8, 6, 0), math.pi / 4)); K('dark', [bx(1.6, .1, 3.4, -7 + i * 3.5, -1.04, 1.5) for i in range(5)], [bx(1.2, .1, 1.8, 8 + x, 2.96, 10.6) for x in (-1.5, 1.5)]); [window(K, 1.2, 1.9, s * 16 + x, -9.03, 4.6) for s in (-1, 1) for x in (-2, 2)]; return K.out()
def mill(): # water mill on the bank, 12 x 13 x 10 m; the wheel is a model of its own (it turns)
    K = Kit(); K('trav', bx(12, 10, 4, 0, 0, -2, .2)); K('brick', bx(11, 9, 6, 0, 0, 2)); K('plaster', bx(11.04, 9.04, 2.4, 0, 0, 5.6)); K('tile', prism([(-6.2, 7.9), (0, 11), (6.2, 7.9), (6.2, 8.3), (0, 11.5), (-6.2, 8.3)], -5.2, 5.2)); K('plaster', prism([(-5.5, 8), (5.5, 8), (0, 10.8)], -4.5, 4.5)); K('wood', bx(1.8, .2, 2.8, -2.6, -4.55, 2), bx(1.8, 3, .3, 5, -5.6, 3.4), [tube((5 + s, -6.8, -2), (5 + s, -6.8, 3.4), .16, .14, 5) for s in (-.7, .7)]); window(K, 1, 1.3, 2, -4.53, 4.4); return K.out()
def mill_wheel(): # 7 m wheel, axis along Y, origin at its centre
    K = Kit(); n = 14; K('wood', [tube((math.cos(i / n * TAU) * 3.3, y, math.sin(i / n * TAU) * 3.3), (math.cos((i + 1) / n * TAU) * 3.3, y, math.sin((i + 1) / n * TAU) * 3.3), .14, .14, 4) for y in (-.7, .7) for i in range(n)], [tube((0, y, 0), (math.cos(i / 6 * TAU) * 3.3, y, math.sin(i / 6 * TAU) * 3.3), .13, .1, 4) for y in (-.7, .7) for i in range(6)], tube((0, -1.3, 0), (0, 1.3, 0), .3, .3, 7))
    for i in range(n): a = i / n * TAU; b = box(.95, 1.5, .1, (3.2, 0, 0)); [setattr(v, 'co', Vector((v.co.x * math.cos(a) - v.co.z * math.sin(a), v.co.y, v.co.x * math.sin(a) + v.co.z * math.cos(a)))) for v in b.verts]; K('wood', b)
    return K.out()

# ---------- water, bridges, port ----------
def aqueduct(far=0): # one span, 21 m wide, 34 m high, 5 m deep: a great arch, three small ones above, the channel
    K = Kit(); n = 5 if far else 9; K('trav', arch(21, 23, -2.4, 2.4, 14.6, 12, n=n), bx(21.02, 5.6, .9, 0, 0, 22.4), [bx(6.6, 6, 1, s * 10.5, 0, 0) for s in (-1, 1)], [arch(7, 8, -2, 2, 4.6, 3.6, x, 23.3, 4 if far else 6) for x in (-7, 0, 7)], bx(21.02, 4.8, .7, 0, 0, 31.3), bx(21.02, 3.8, 1.9, 0, 0, 32))
    if not far: K('trav', ring(14.6, 12, 1, -2.75, -2.35, n=n), ring(14.6, 12, 1, 2.35, 2.75, n=n), [bx(6.8, 5.6, .7, s * 10.5, 0, 11.4) for s in (-1, 1)])
    return K.out()
def bridge(): # one arch of a stone bridge, 18 m long, 24 m across, from -9 to 0 (the deck): cutwaters, a niche over each pier. The river runs along Y
    K = Kit(); K('trav', arch(18, 9, -11, 11, 13, 1.4, z=-9, n=9), ring(13, 1.4, .8, -11.4, -10.9, z=-9, n=9), ring(13, 1.4, .8, 10.9, 11.4, z=-9, n=9), bx(18.02, 23.4, .6, 0, 0, -.6)); K('marble', [bx(18.02, .6, 1, 0, s * 11.4, 0) for s in (-1, 1)])
    for s in (-1, 1): c = bmesh.new(); L = [(-9 - 2.5, 11), (-9, 15), (-9 + 2.5, 11)]; lo = [c.verts.new((x, s * y, -9)) for x, y in L]; hi = [c.verts.new((x, s * y, -4.6)) for x, y in L]; tip = c.verts.new((-9, s * 11, -2.8)); [c.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i])) for i in (0, 1)]; [c.faces.new((hi[i], hi[i + 1], tip)) for i in (0, 1)]; bmesh.ops.triangulate(c, faces=c.faces); s > 0 and bmesh.ops.reverse_faces(c, faces=c.faces); K('trav', c); K('dark', bx(1.5, .1, 2, -9, s * 11.44, -2.7))
    return K.out()
def prow(): # the island cut like a ship, 26 m of travertine hull, its bow to +X: strakes, a ram, the staff and the snake
    K = Kit(); S = [(-13, 6.4, 6), (-6, 6.6, 6), (0, 6, 6.2), (5, 4.6, 6.8), (9.4, 2.4, 7.8), (12.4, .3, 9)]; bm = bmesh.new(); R = [[bm.verts.new((x + dx * k, y * f, z)) for f, z, dx in ((.0, -3, 0), (.72, -3, 0), (.94, 1.4, .3), (1.04, 1.7, .4), (1, h, .8))] for i, (x, y, h) in enumerate(S) for k in [i / 5]]
    for a, b in zip(R, R[1:]): [bm.faces.new((a[k], b[k], b[k + 1], a[k + 1])) for k in range(4)]
    bm.faces.new([r[4] for r in R] + [bm.verts.new((r[4].co.x, 0, r[4].co.z)) for r in R[::-1]]); bm.faces.new(R[0][::-1]); bmesh.ops.triangulate(bm, faces=bm.faces); o = bm.copy(); [setattr(v.co, 'y', -v.co.y) for v in o.verts]; bmesh.ops.reverse_faces(o, faces=o.faces); bm = join([bm, o]); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); K('trav', bm)
    K('marble', [tube((S[i][0] + .4 * i / 5, s * S[i][1] * 1.06, S[i][2] - .5), (S[i + 1][0] + .4 * (i + 1) / 5, s * S[i + 1][1] * 1.06, S[i + 1][2] - .5), .3, .3, 5) for i in range(5) for s in (-1, 1)], tube((11, 0, 0), (15, 0, .6), 1, .35, 6), lathe([(1, 0), (.7, 1.5), (0, 1.9)], 6, (12.4, 0, 8.6))); K('gold', tube((2, -5.75, 2.2), (2, -5.95, 5.6), .16, .16, 5), [ball(.24, (1.2, .8, .8), (2 + .4 * math.sin(i * 1.3), -5.95 - .02 * i, 2.5 + i * .34), 0, 1, 0, 1) for i in range(9)]); return K.out()
def quay(): # one length of the quay, 10 m, from -5 to 0: big blocks, a rounded edge, an iron ring, a mooring stone, a stair notch
    K = Kit(); K('trav', bx(10.02, 3, 5, 0, 1.5, -5), bx(10.02, .7, .5, 0, 0, -.5, .1), [bx(3.1, .3, 1.1, -3.4 + i * 3.4 + (k % 2) * .4 - .2, -.05, -4.6 + k * 1.35, .06) for k in range(3) for i in range(3)]); K('marble', lathe([(.42, 0), (.36, .7), (.5, .85), (.44, 1.1), (0, 1.15)], 7, (3, 1, 0))); K('iron', [tube((-2 + .4 * math.cos(a), -.32, -1.2 + .4 * math.sin(a)), (-2 + .4 * math.cos(a + 1.05), -.32, -1.2 + .4 * math.sin(a + 1.05)), .06, .06, 4) for a in [i * 1.047 for i in range(6)]]); return K.out()
def crane(): # treadwheel crane of the port, 13 m: a leaning mast held by ropes, a wheel to walk in, a block of stone hanging
    K = Kit(); K('wood', bx(6, 4, .4, 0, 0, 0), tube((1.4, -1, .4), (5.4, 0, 12.6), .26, .18, 6), tube((1.4, 1, .4), (5.4, 0, 12.6), .26, .18, 6), [bx(.2, 1.4 - k * .4, .2, 2.4 + k * 1.1, 0, 3.4 + k * 3.3) for k in range(3)], [tube((-1.2 + math.cos(i / 12 * TAU) * 2.1, y, 2.8 + math.sin(i / 12 * TAU) * 2.1), (-1.2 + math.cos((i + 1) / 12 * TAU) * 2.1, y, 2.8 + math.sin((i + 1) / 12 * TAU) * 2.1), .12, .12, 4) for y in (-1, 1) for i in range(12)], [tube((-1.2, y, 2.8), (-1.2 + math.cos(i / 6 * TAU) * 2.1, y, 2.8 + math.sin(i / 6 * TAU) * 2.1), .09, .07, 4) for y in (-1, 1) for i in range(6)], [box(.5, 2, .06, (-1.2 + math.cos(i / 12 * TAU + .26) * 2, 0, 2.8 + math.sin(i / 12 * TAU + .26) * 2)) for i in range(12)], [tube((-1.2, y * 1.3, .4), (-1.2, y * 1.3, 2.8), .16, .14, 5) for y in (-1, 1)], tube((-1.2, -1.4, 2.8), (-1.2, 1.4, 2.8), .2, .2, 6))
    K('rope', tube((5.4, 0, 12.5), (5.6, 0, 4.4), .05, .05, 4), tube((5.4, 0, 12.4), (-1.2, 0, 3), .05, .05, 4), tube((5.4, 0, 12.5), (-2.8, 1.8, .4), .05, .05, 4), tube((5.4, 0, 12.5), (-2.8, -1.8, .4), .05, .05, 4), [tube((5.6, 0, 4.4), (5.6 + x, y, 3.3), .04, .04, 4) for x in (-.7, .7) for y in (-.6, .6)]); K('iron', ball(.3, (.8, .8, 1.2), (5.5, 0, 12.1), 0, 1, 0, 1)); K('marble', bx(1.8, 1.5, 1.3, 5.6, 0, 2, .08)); return K.out()
def ship(L, W, H, kind): # hull along X, bow to +X, origin at the waterline. kind 0: river barge with jars and a hut; 1: galley with its oars, ram, painted eye and sail
    K = Kit(); n = 8; bm = bmesh.new(); R = []
    for i in range(n + 1):
        t = i / n * 2 - 1; b = max(.03, (1 - abs(t) ** (2.4 if kind else 3)) ** .6) * W / 2; up = H * (1 + (.75 if kind else .5) * abs(t) ** 3); x = t * L / 2; R.append([bm.verts.new((x * (1 + .02 * k), b * f, z)) for k, (f, z) in enumerate(((0, -H * .7), (.55, -H * .6), (.92, .1), (1, up), (.86, up), (.8, H * .35), (0, H * .35)))])
    for a, b in zip(R, R[1:]): [bm.faces.new((a[k], b[k], b[k + 1], a[k + 1])) for k in range(6)]
    o = bm.copy(); [setattr(v.co, 'y', -v.co.y) for v in o.verts]; bmesh.ops.reverse_faces(o, faces=o.faces); bm = join([bm, o]); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); K('wood', bm)
    pts = [(t * L / 2 * 1.06, max(.03, (1 - abs(t) ** (2.4 if kind else 3)) ** .6) * W / 2, H * (1 + (.75 if kind else .5) * abs(t) ** 3)) for t in [i / n * 2 - 1 for i in range(n + 1)]]; K('paintRed', [tube((a[0], s * a[1] * 1.02, a[2] - .12), (b[0], s * b[1] * 1.02, b[2] - .12), .13, .13, 4) for a, b in zip(pts, pts[1:]) for s in (-1, 1)])
    if kind:
        K('wood', [t for i in range(11) for s in (-1, 1) for x in [-L * .32 + i * L * .062] for t in (tube((x, s * W * .4, H * .7), (x - .9, s * (W * .5 + 3.4), -.2), .06, .05, 4), box(.34, 1.1, .07, (x - 1.1, s * (W * .5 + 3.9), -.35)))], tube((L * .06, 0, H * .35), (L * .06, 0, 11.4), .2, .13, 6), tube((L * .06, -4.4, 10.2), (L * .06, 4.4, 10.2), .1, .1, 5), tube((-L * .5, 0, H * 1.7), (-L * .47, 0, H * 3.1), .3, .1, 5)); K('gold', tube((L * .48, 0, .1), (L * .56, 0, .25), .5, .12, 6), lathe([(.5, 0), (.4, .5), (0, .8)], 6, (L * .5, 0, H * 1.75))); K('sail', [prism([(-4.2, 10), (4.2, 10), (3.9, 3.6), (0, 3.2), (-3.9, 3.6)], -.05, .05)]); q = K.z['sail'].pop(); [setattr(v, 'co', Vector((L * .06 + .35 + v.co.y + .9 * math.sin((10 - v.co.z) / 6.6 * math.pi) * .7, v.co.x, v.co.z))) for v in q.verts]; K('sail', q); K('marble', [ball(.34, (1.3, .3, .8), (L * .42, s * W * .235, H * .95), 0, 1, 0, 1) for s in (-1, 1)]); K('dark', [ball(.17, (1, .5, 1), (L * .425, s * W * .26, H * .95), 0, 1, 0, 1) for s in (-1, 1)]); K('paintRed', bx(L * .16, W * .7, .2, -L * .36, 0, H * 1.9)); K('wood', [tube((-L * .36 + a * L * .07, b * W * .3, H * .4), (-L * .36 + a * L * .07, b * W * .3, H * 1.9), .06, .06, 4) for a in (-1, 1) for b in (-1, 1)])
    else:
        K('plaster', bx(3.6, W * .56, 1.7, -L * .3, 0, H * .35)); K('tile', prism([(-L * .3 - 2.1, H * .35 + 1.7), (-L * .3, H * .35 + 2.6), (-L * .3 + 2.1, H * .35 + 1.7)], -W * .34, W * .34)); K('clay', [lathe([(.26, .45), (.26, .75), (.1, 1), (.14, 1.15)], 5, (-L * .1 + i * .62, -W * .24 + k * .62, H * .35)) for i in range(9) for k in range(int(W * .5 / .62) + 1)]); K('wood', tube((L * .3, 0, H * .3), (L * .3, 0, 5), .13, .09, 5), tube((-L * .48, W * .4, H * 1.4), (-L * .6, W * .55, -.6), .09, .12, 4))
    return K.out()

# ---------- open-air sculpture of great size ----------
def colossus(): # gilded giant, 34 m with its plinth: a crown of rays, a hand on a rudder resting on the globe
    K = Kit(); K('marble', bx(9, 9, 1, 0, 0, 0, .1), bx(7.6, 7.6, 3.4, 0, 0, 1, .15), bx(8.6, 8.6, .8, 0, 0, 4.4, .1)); z = 5.2; s = 14; P = lambda a, b, c: (a * s, b * s, z + c * s)
    legs = [tube(P(-.12, 0, .98), P(-.13, 0, .5), .19 * s * .62, .13 * s * .62, 8), tube(P(-.13, 0, .52), P(-.13, .02, .04), .125 * s * .62, .08 * s * .62, 8), tube(P(.12, 0, .98), P(.17, -.12, .52), .19 * s * .62, .13 * s * .62, 8), tube(P(.17, -.12, .54), P(.17, -.02, .04), .125 * s * .62, .08 * s * .62, 8), box(.13 * s, .28 * s, .07 * s, P(-.13, -.05, .035)), box(.13 * s, .28 * s, .07 * s, P(.18, -.08, .035))]
    body = [ball(.2 * s, (.95, .68, 1), P(0, 0, 1.06)), ball(.19 * s, (.9, .66, 1.05), P(0, 0, 1.22)), ball(.22 * s, (1.08, .68, .95), P(0, 0, 1.4)), ball(.1 * s, (1, 1, .9), P(-.23, 0, 1.5)), ball(.1 * s, (1, 1, .9), P(.23, 0, 1.5)), tube(P(0, 0, 1.5), P(0, -.01, 1.66), .075 * s, .065 * s, 8), ball(.115 * s, (.86, 1, 1.18), P(0, -.02, 1.75))]
    arms = [tube(P(-.25, 0, 1.49), P(-.34, -.03, 1.22), .078 * s, .06 * s, 7), tube(P(-.34, -.03, 1.23), P(-.31, -.2, 1.0), .058 * s, .042 * s, 7), ball(.055 * s, (1, 1, 1), P(-.31, -.21, .99)), tube(P(.25, 0, 1.49), P(.42, -.04, 1.33), .078 * s, .06 * s, 7), tube(P(.42, -.04, 1.33), P(.36, -.28, 1.45), .058 * s, .042 * s, 7), ball(.06 * s, (1, 1, 1), P(.35, -.32, 1.46))]
    K('gold', bm_of(fuse(legs + body + arms, .32, 900))); K('gold', [tube(P(math.sin(a) * .1, .0, 1.8 + math.cos(a) * .1), P(math.sin(a) * .27, .02, 1.8 + math.cos(a) * .27), .02 * s, .004 * s, 4) for a in [(-1.25 + i * 2.5 / 6) for i in range(7)]], tube(P(-.31, -.23, 1.12), P(-.25, -.2, .3), .022 * s, .022 * s, 5), box(.03 * s, .16 * s, .34 * s, P(-.25, -.2, .33)), ball(.09 * s, (1, 1, 1), P(-.25, -.2, .09), 0, 1, 0, 2)); return K.out()
def bm_of(o): bm = bmesh.new(); bm.from_mesh(o.data); return bm
def fountain_cone(): # meta sudans: a tall cone running with water in a round basin, 12 m
    K = Kit(); K('trav', lathe([(7, 0), (7, .9), (6.4, .9), (6.4, .5)], 16), lathe([(2.7, .4), (2.6, 2.6), (2.9, 2.8), (2.8, 3.2), (2.1, 3.4), (.9, 9.6), (1.1, 9.9), (.6, 10.3)], 12)); K('water', lathe([(6.4, .62), (0, .62)], 16), [water_run(i * TAU / 8) for i in range(8)]); K('gold', lathe([(.6, 10.3), (.75, 10.9), (.3, 11.7), (0, 12.2)], 8)); return K.out()
def water_run(a): bm = bmesh.new(); V = [bm.verts.new((math.cos(a + da) * r, math.sin(a + da) * r, z)) for r, z, w in ((2.75, .6, .12), (2.25, 3.42, .13), (1.02, 9.5, .2)) for da in (-w, w)]; [bm.faces.new((V[i], V[i + 1], V[i + 3], V[i + 2])) for i in (0, 2)]; return bm

export({'coliseum': coliseum(), 'coliseumFar': coliseum(1), 'arcade': arcade('trav', 'marble'), 'arcadeFar': arcade('trav', 'marble', 1), 'market': arcade('brick', 'trav'), 'stand': stand(), 'pulvinar': pulvinar(), 'carcer': carcer(), 'carceresGate': carceres_gate(), 'spina': spina(), 'dolphins': counter(0), 'eggs': counter(1), 'meta': meta(), 'obelisk': obelisk(),
    'templeCastor': temple(30, 40, 8, 6, 5, 13, 'shaft'), 'templeSaturn': temple(26, 40, 6, 5, 6, 12.4, 'granite', .85), 'templePortunus': temple(14, 24, 4, 4, 2.6, 7.4, 'shaft', .5), 'roundTemple': round_temple(), 'pantheon': pantheon(), 'archTitus': arch_titus(), 'archTriple': arch_triple(), 'archJanus': arch_janus(), 'trajan': trajan(),
    'basilica': basilica(), 'basilicaFar': basilica('marble', 1), 'basilicaEnd': basilica_end(), 'vault': vault(), 'palace': palace(), 'belvedere': belvedere(), 'nymphaeum': nymphaeum(), 'curia': curia(), 'rostra': rostra(), 'mausoleum': mausoleum(), 'thermae': thermae(),
    'insula0': insula(0), 'insula1': insula(1), 'insula2': insula(2), 'domus': domus(), 'horrea': horrea(), 'stoa': stoa(), 'villa': villa(), 'mill': mill(), 'millWheel': mill_wheel(), 'aqueduct': aqueduct(), 'aqueductFar': aqueduct(1), 'bridge': bridge(), 'prow': prow(), 'quay': quay(), 'crane': crane(),
    'barge': ship(18, 5, 1.3, 0), 'galley': ship(30, 5.4, 1.5, 1), 'colossus': colossus(), 'fountainCone': fountain_cone()}, 'romecity')
