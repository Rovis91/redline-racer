# Models of plage (PLAYA 307): palms, trees and mangrove, cave rock, bathers and musicians, animals, boats, car and scooter. Shared tools in kit.py, rules in docs/methods/SCULPTED-SCENERY.md.
# "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/plage.py -- src/maps/plage/shapes-plage-blender.js
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

V3 = Vector
def tris(bm): return bake(obj(bm), ('TRIANGULATE', {}))
def sweep(P, R, n=6): # one skin along the points P (radii R), closed at both ends
    bm = bmesh.new(); L = []
    for i, p in enumerate(P):
        d = (V3(P[min(i + 1, len(P) - 1)]) - V3(P[max(i - 1, 0)])).normalized(); a = d.cross(V3((0, 1, .01))).normalized(); b = d.cross(a)
        L.append([bm.verts.new(V3(p) + (a * math.cos(k / n * math.tau) + b * math.sin(k / n * math.tau)) * R[i]) for k in range(n)])
    for A, B in zip(L, L[1:]):
        for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
    bm.faces.new(L[-1]); bm.faces.new(L[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def low(bm, n): o = tris(bm); return bake(o, ('DECIMATE', dict(ratio=min(1, n / len(o.data.polygons)))))
def mass(r, s, at, seed, n, amp=.3, f=1.15): return low(ball(r, s, at, amp, f, seed), n) # a leaf mass with hollows and humps
def tufts(o, n, l, seed=1): # leaf blades standing out of a leaf mass, so that its outline is not a stone's
    r = random.Random(seed); bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); F = [f for f in bm.faces if f.normal.z > -.25]
    for f in r.sample(F, min(n, len(F))):
        c = f.calc_center_median(); d = (f.normal + V3((r.uniform(-.5, .5), r.uniform(-.5, .5), r.uniform(-.5, .12) - f.normal.z * .6))).normalized(); s = d.cross(V3((r.uniform(-1, 1), r.uniform(-1, 1), .4))).normalized() * l * .3; c = c - f.normal * l * .12
        bm.faces.new([bm.verts.new(p) for p in (c - s, c + s, c + d * l * r.uniform(.7, 1.15))])
    return obj(bm)
def leaf(at, a, l, w, up, drop, n=6, twist=0): # one feather frond: an arched midrib, saw-toothed blades folded along it
    bm = bmesh.new(); at = V3(at); d = V3((math.cos(a), math.sin(a), 0)); side = V3((-math.sin(a), math.cos(a), 0)); spine = []
    for k in range(n + 1): t = k / n; spine.append(at + d * l * (t - .16 * t * t * drop) + V3((0, 0, l * (up * t - drop * t * t))) + side * twist * t * t * l)
    P = [bm.verts.new(p) for p in spine]
    for k in range(n):
        t = (k + .6) / n; h = w * (math.sin(math.pi * min(1, t * .86 + .1)) ** .7)
        for s in (-1, 1):
            tip = bm.verts.new(spine[k] * .35 + spine[k + 1] * .65 + d * h * .62 + side * s * h + V3((0, 0, -h * .5))); bm.faces.new((P[k], P[k + 1], tip))
            if n > 4 and k: root = bm.verts.new(spine[k] + d * h * .1 + side * s * h * .62 + V3((0, 0, -h * .3))); bm.faces.new((P[k], tip, root))
    return bm
def palm(seed, H, lean, nf, l, nuts=5, n=6, sides=6, rings=7, dry=3): # coconut palm leaning towards +X and straightening up; H = height of the heart
    r = random.Random(seed); P = []; R = []
    for k in range(rings + 1): t = k / rings; P.append((lean * (1 - (1 - t) ** 1.9), .25 * math.sin(t * 3) * lean / 3, -.5 + (H + .5) * t)); R.append(.3 * (1 - t) ** 3 + .19 - .06 * t)
    top = V3(P[-1]); A = []; B = []; D = []
    for k in range(nf): # three storeys: young upright, open, hanging
        a = k * 2.39996 + r.uniform(-.2, .2); lev = k % 3; (B if lev == 0 else A).append(leaf(top + V3((0, 0, .1)), a, l * r.uniform(.86, 1.06), l * .24, (.85, .42, .08)[lev], (.75, .72, .62)[lev], n, r.uniform(-.12, .12)))
    for k in range(dry): D.append(leaf(top + V3((0, 0, -.12)), k * 2.2 + 1, l * .5, l * .09, -.6, .5, 3))
    out = [('bark', tris(sweep(P, R, sides))), ('leaf', tris(join(A))), ('young', tris(join(B)))]
    if D: out.append(('dry', tris(join(D))))
    if nuts: out.append(('nut', tris(join([ball(.17, (1, 1, 1.15), top + V3((math.cos(k * 1.3) * .27, math.sin(k * 1.3) * .27, -.3 - .12 * (k % 2))), sub=1) for k in range(nuts)]))))
    return out
def ceiba(far=0): # 14 m: buttressed trunk, level branches, a parasol of five masses
    T = [((0, 0, 11.6), 3.1, (1.25, 1.1, .5)), ((3.4, .8, 10.6), 2.5, (1.2, 1.1, .5)), ((-3.3, .3, 10.9), 2.6, (1.2, 1.1, .52)), ((.6, 3.3, 10.4), 2.3, (1.1, 1.2, .5)), ((-.4, -3.3, 10.7), 2.4, (1.1, 1.2, .5))]
    if far: return [('bark', low(tube((0, 0, -.4), (0, 0, 10.4), .75, .4, 5), 16)), ('leaf', join2([mass(r, s, at, i + 3, 16) for i, (at, r, s) in enumerate(T[:4])]))]
    wood = [sweep([(0, 0, -.5), (.1, 0, 3), (.05, .1, 6.5), (0, 0, 10.4)], [.62, .5, .42, .3], 7)] + [sweep([(math.cos(a) * 1.7, math.sin(a) * 1.7, -.5), (math.cos(a) * .7, math.sin(a) * .7, .9), (math.cos(a) * .3, math.sin(a) * .3, 2.8)], [.2, .22, .12], 5) for a in (.3, 1.7, 2.9, 4.2, 5.3)]
    wood += [tube((0, 0, 7.6 + i * .3), V3(at) + V3((0, 0, -.4)), .24, .12, 5) for i, (at, r, s) in enumerate(T[1:])]
    return [('bark', fuse(wood, .16, 120)), ('leaf', join2([mass(r, s, at, i + 3, 38) for i, (at, r, s) in enumerate(T)]))]
def join2(objs): # several meshes in one
    bm = bmesh.new(); [bm.from_mesh(o.data) for o in objs]; return obj(bm)
def selva(far=0): # 12 m tree of the low jungle: two leaning trunks, rounded storeys
    T = [((.9, 0, 8.7), 2.7, (1.1, 1, .85)), ((-2, 1.2, 7.1), 2.2, (1.1, 1.05, .75)), ((1.5, -1.6, 10.3), 2.0, (1, 1, .85)), ((2.2, 1.7, 7.2), 1.8, (1.1, 1, .7))]
    if far: return [('bark', low(tube((0, 0, -.4), (.6, 0, 8), .4, .2, 5), 14)), ('leaf', join2([mass(r, s, at, i + 21, 18) for i, (at, r, s) in enumerate(T[:3])]))]
    wood = [sweep([(0, 0, -.5), (.2, 0, 2.6), (.2, .1, 5.2), (.9, 0, 8)], [.42, .3, .24, .16], 6), sweep([(.1, .1, 1.2), (-.6, .5, 3.6), (-1.9, 1.1, 6.6)], [.26, .2, .12], 5), tube((.25, 0, 5), (1.5, -1.5, 9.4), .16, .1, 5), tube((.22, 0, 4), (2.1, 1.6, 6.8), .15, .09, 5)]
    return [('bark', fuse(wood, .12, 84)), ('leaf', tufts(join2([mass(r, s, at, i + 21, 44) for i, (at, r, s) in enumerate(T)]), 20, 1.2))]
def mangrove(far=0): # 5 m: a crown of three masses carried by arched stilt roots standing in the water (y = 0: the water)
    T = [((.1, 0, 3.5), 1.55, (1.2, 1.15, .7)), ((1.6, .7, 2.9), 1.1, (1.2, 1.1, .7)), ((-1.4, -.8, 3.0), 1.2, (1.15, 1.15, .7))]
    L = tufts(join2([mass(r, s, at, i + 41, 16 if far else 40, .36, 1.5) for i, (at, r, s) in enumerate(T)]), 0 if far else 18, .8); roots = [sweep([(0, 0, 1.1), (.1, 0, 2), (0, 0, 3.2)], [.17, .14, .09], 5)]
    for k in range(3 if far else 8): a = k * 2.4; q = 1.05 + .5 * (k % 3) / 2; roots.append(sweep([V3((math.cos(a) * x * q, math.sin(a) * x * q, z)) for x, z in ((0, 1.7), (.5, 1.35), (.9, .55), (1.05, -.7))], [.085, .08, .07, .05], 3))
    return [('leaf', L), ('root', tris(join(roots)))]
def agave(): # 1 m: thick grey-green blades in a rosette
    bm = bmesh.new()
    for k in range(13):
        a = k * 2.39996; u = 1.2 - k * .075; d = V3((math.cos(a), math.sin(a), 0)); s = V3((-math.sin(a), math.cos(a), 0)); up = .35 + k * .075; b = [bm.verts.new(d * .1 + s * .1 * e) for e in (-1, 1)]; m = [bm.verts.new(d * .5 * u + s * .13 * e + V3((0, 0, .42 * up + .1))) for e in (-1, 1)]; c = bm.verts.new(d * .46 * u + V3((0, 0, .42 * up - .02))); t = bm.verts.new(d * u + V3((0, 0, up * .95)))
        for f in ((b[0], c, m[0]), (b[1], m[1], c), (m[0], c, t), (c, m[1], t)): bm.faces.new(f)
    return [('leaf', tris(bm))]
def shrub(seed, nl, nf, blossoms, R=1.0): # 1 m radius: hibiscus and bougainvillea, leaf masses with blossom masses showing through
    r = random.Random(seed); T = [((0, 0, .62), .72, (1.05, 1, .85)), ((.55, .3, .42), .5, (1, 1, .85)), ((-.5, -.3, .46), .52, (1, 1.1, .8))]
    out = [('leaf', join2([mass(q, s, at, seed + i, nl, .5, 2.2) for i, (at, q, s) in enumerate(T)]))]
    F = []
    for k in range(blossoms): a = k * 2.39996; z = 1 - (k + .5) / blossoms * 1.05; q = math.sqrt(max(0, 1 - z * z)); F.append(ball(nf, (1, 1, .8), (math.cos(a) * q * .95 * R, math.sin(a) * q * .88 * R, .5 + z * .72), .3, 3, k, 1))
    return out + [('flower', low(join(F), blossoms * 9))]
def bush(n, seed=5): return [('leaf', tufts(join2([mass(q, s, at, seed + i, n, .3, 1.9) for i, (at, q, s) in enumerate([((0, 0, .5), .72, (1.1, 1.05, .95)), ((.55, -.35, .32), .5, (1, 1, .9)), ((-.5, .4, .3), .48, (1.1, 1, .85))])]), 40 if n > 20 else 0, .38))]

def stalactites(): # a cluster hanging from y = 0, 1 m high in all, 1 m wide: three spindles run together, one of them a curtain
    return [('stone', fuse([sweep([(0, 0, .12), (.02, 0, -.2), (0, .02, -.55), (.02, 0, -1)], [.3, .17, .09, .025], 7), sweep([(.28, .1, .12), (.27, .1, -.25), (.29, .1, -.62)], [.2, .1, .03], 6), sweep([(-.25, -.1, .12), (-.26, -.1, -.2), (-.25, -.12, -.44)], [.22, .11, .03], 6), ball(.3, (1.6, 1.1, .4), (0, 0, .08), .4, 3, 2, 2)], .035, 96))]
def pillar(): # stalactite and stalagmite grown together, 1 m high, flutes and a waist; stretched to the height of the vault
    P = [sweep([(0, 0, -.05), (0, 0, .08), (.01, 0, .3), (0, .01, .55), (.01, 0, .8), (0, 0, 1.05)], [.24, .17, .1, .08, .13, .27], 8)]
    for k in range(7): a = k * .9; P.append(sweep([(math.cos(a) * .2, math.sin(a) * .2, -.05), (math.cos(a) * .1, math.sin(a) * .1, .32), (math.cos(a) * .085, math.sin(a) * .085, .62), (math.cos(a) * .2, math.sin(a) * .2, 1.05)], [.075, .04, .035, .07], 5))
    return [('stone', fuse(P, .02, 150))]

def man(kind): # 1.75 m, front towards +X. Zones: skin, top (shirt, swimsuit, dress), low (shorts, trousers), hair, hat, prop, prop2
    lie = kind == 'lounge'; sit = kind == 'sit'; lady = kind == 'lady'; S = (-1, 1); z = -.36 if sit else 0
    A = {'stand': [((0, .24, 1.42), (-.04, .42, 1.15), (.1, .24, .98)), ((0, -.24, 1.42), (.02, -.33, 1.13), (.06, -.32, .86))], 'wave': [((0, .24, 1.43), (.03, .4, 1.66), (.02, .36, 1.95)), ((0, -.24, 1.43), (.03, -.4, 1.66), (.02, -.36, 1.95))],
         'play': [((0, .22, 1.44), (.16, .3, 1.68), (.3, .2, 1.98)), ((0, -.24, 1.42), (-.2, -.42, 1.3), (-.02, -.5, 1.52))], 'walk': [((0, .24, 1.42), (-.2, .3, 1.16), (-.06, .28, .9)), ((0, -.24, 1.42), (.16, -.3, 1.18), (.38, -.24, 1.08))],
         'sit': [((0, .24, 1.42), (.12, .34, 1.17), (.36, .2, 1.1)), ((0, -.24, 1.42), (.1, -.34, 1.16), (.34, -.16, 1.08))], 'lady': [((0, .22, 1.42), (-.02, .4, 1.18), (.12, .3, 1.0)), ((0, -.22, 1.42), (.14, -.34, 1.2), (.32, -.2, 1.22))],
         'guitar': [((0, .24, 1.42), (.08, .46, 1.24), (.26, .56, 1.36)), ((0, -.24, 1.42), (.02, -.44, 1.14), (.26, -.14, 1.06))], 'trumpet': [((0, .24, 1.42), (.18, .36, 1.3), (.42, .06, 1.52)), ((0, -.24, 1.42), (.18, -.36, 1.3), (.36, -.06, 1.52))], 'lounge': [((0, .24, 1.42), (.02, .42, 1.6), (.02, .12, 1.72)), ((0, -.24, 1.42), (.06, -.32, 1.13), (.08, -.28, .86))]}[kind]
    if sit: leg = lambda s: [((0, s * .1, .54), (.42, s * .13, .5)), ((.42, s * .13, .5), (.42, s * .14, .05))]
    elif kind == 'walk': leg = lambda s: [((0, s * .1, .92), (.16 * s + .06, s * .12, .5)), ((.16 * s + .06, s * .12, .5), (.26 * s - .06, s * .13, .05))]
    elif kind == 'play': leg = lambda s: [((0, s * .1, .92), (.08, s * .2, .52)), ((.08, s * .2, .52), (-.1 * s, s * .28, .05))]
    else: leg = lambda s: [((0, s * .1, .92), (.03, s * .13, .5)), ((.03, s * .13, .5), (0, s * .14, .05))]
    skin = [ball(.12, (1, .92, 1.15), (.02, 0, 1.62 + z)), tube((0, 0, 1.42 + z), (.01, 0, 1.56 + z), .055, .055, 6)]; low_ = []
    for s in S: (a, b), (c, d) = leg(s); (low_ if not lady else skin).append(tube(a, V3(a).lerp(V3(b), 1.05), .11, .09, 7)); skin += [tube(c, d, .07, .05, 6), box(.24, .1, .08, (d[0] + .06, d[1], .04))]
    for a, b, c in A: a, b, c = [(x, y, h + z) for x, y, h in (a, b, c)]; skin += [tube(a, b, .06, .05, 6), tube(b, c, .05, .042, 6), ball(.055, (1, 1, 1), c, sub=1)]
    top = [ball(.2, (.78, 1.02, 1.1), (0, 0, 1.28 + z)), ball(.17, (.85, 1.05, .9), (0, 0, 1.04 + z)), ball(.13, (.8, 1.65, .7), (0, 0, 1.41 + z))]
    if lady: top.append(tube((0, 0, .48), (0, 0, 1.12), .36, .16, 9))
    else: low_.append(ball(.17, (.9, 1.05, .8), (0, 0, .93 + z)))
    out = [('skin', fuse(skin, .032, 74 if kind != 'lounge' else 66)), ('top', fuse(top, .035, 40))] + ([('low', fuse(low_, .035, 30))] if low_ else [])
    out.append(('hair', low(ball(.135, (1.02, .98, 1.0), (-.025, 0, 1.68 + z), sub=2), 22)))
    if kind in ('guitar', 'trumpet', 'lady', 'walk'): out.append(('hat', obj(join([tube((.0, 0, 1.72 + z), (.0, 0, 1.755 + z), .3, .27, 9), tube((0, 0, 1.75 + z), (0, 0, 1.92 + z), .135, .09, 7)]))))
    if kind == 'guitar': out += [('prop', low(join([ball(.21, (.4, 1, 1), (.25, -.22, 1.04), sub=2), ball(.16, (.4, 1, 1), (.25, .02, 1.13), sub=2)]), 44)), ('prop2', obj(join([box(.05, .62, .06, (.27, .38, 1.27))])))]
    if kind == 'trumpet': out.append(('prop', obj(join([tube((.14, 0, 1.58), (.62, 0, 1.6), .022, .022, 5), tube((.62, 0, 1.6), (.8, 0, 1.61), .03, .11, 7), box(.16, .03, .1, (.4, 0, 1.55))]))))
    if kind == 'walk': out.append(('prop', bevel(join([box(.34, .5, .24, (.42, 0, 1.0))]), .03))) # the vendor's crate
    if lie: # laid back at 60 degrees from the hips, legs flat on the bed (0.42 m)
        for _, o in out:
            for v in o.data.vertices:
                x, y, h = v.co; h -= .92; v.co = V3((-h * .86 + x * .5, y, .52 + h * .5 + x * .86)) if h > 0 else V3((-h, y, .52 + x * .9))
    return out
def dog(): # 0.62 m at the back, tail up, ears dropped
    P = [ball(.17, (1.75, .85, 1), (-.05, 0, .5), .1, 3, 1, 2), ball(.16, (1, .9, 1.1), (.2, 0, .54), 0, 1, 0, 2), tube((.27, 0, .56), (.42, 0, .76), .1, .08, 6), ball(.11, (1.1, .9, .95), (.46, 0, .8), 0, 1, 0, 2), tube((.5, 0, .78), (.67, 0, .74), .06, .04, 6), sweep([(-.32, 0, .56), (-.46, 0, .72), (-.46, 0, .92)], [.045, .035, .015], 5)]
    P += [t for x in (-.24, .2) for s in (-1, 1) for t in (tube((x, s * .09, .46), (x - .03, s * .1, .24), .06, .035, 5), tube((x - .03, s * .1, .25), (x + .02, s * .1, 0), .035, .035, 5))]
    return [('fur', fuse(P, .028, 128)), ('dark', obj(join([ball(.032, (1, 1, 1), (.68, 0, .76), sub=1)] + [box(.09, .025, .13, (.41, s * .105, .8), .2 * s) for s in (-1, 1)])))]
def pelican(): # 1 m, resting on its post, bill on the breast
    return [('fur', fuse([ball(.22, (1.5, .95, 1), (-.05, 0, .38), .1, 3, 4, 2), sweep([(.16, 0, .45), (.27, 0, .62), (.2, 0, .82)], [.12, .075, .06], 6), ball(.085, (1.2, .9, .95), (.23, 0, .88), 0, 1, 0, 2), tube((-.3, 0, .36), (-.55, 0, .28), .1, .04, 5)], .03, 90)), ('beak', obj(join([tube((.3, 0, .87), (.5, 0, .5), .055, .015, 5), tube((.32, 0, .78), (.44, 0, .56), .06, .03, 5)]))), ('dark', obj(join([box(.5, .06, .16, (-.12, s * .2, .42), s * .1) for s in (-1, 1)] + [box(.05, .05, .2, (0, s * .08, .1)) for s in (-1, 1)])))]
def crab(): # 0.5 m across, claws up
    return [('fur', fuse([ball(.13, (1, 1.45, .55), (0, 0, .13), .1, 4, 2, 2)] + [ball(.06, (1.1, .8, 1.3), (.16, s * .2, .24), 0, 1, 0, 2) for s in (-1, 1)] + [tube((.06, s * .15, .13), (.16, s * .2, .2), .03, .03, 5) for s in (-1, 1)], .022, 56)), ('dark', tris(join([sweep([(x, s * .12, .12), (x * 1.6, s * .24, .16), (x * 1.9, s * .3, 0)], [.02, .018, .006], 3) for x in (-.09, 0, .07) for s in (-1, 1)])))]
def croc(): # 3.2 m, half in the water: jaws along +X, scutes, tail swept
    P = [sweep([(-1.7, .35, .05), (-1.1, .1, .1), (-.5, 0, .17), (.2, 0, .2), (.75, 0, .19), (1.0, 0, .18)], [.03, .12, .21, .24, .16, .13], 7), sweep([(.95, 0, .16), (1.25, 0, .14), (1.62, 0, .13)], [.15, .11, .075], 6), ball(.09, (1.3, .8, .9), (.98, .08, .29), sub=2), ball(.09, (1.3, .8, .9), (.98, -.08, .29), sub=2)]
    P += [sweep([(x, s * .15, .14), (x + .05, s * .36, .1), (x + .16, s * .42, 0)], [.08, .06, .05], 5) for x in (-.45, .45) for s in (-1, 1)]
    bm = bmesh.new()
    for k in range(11):
        x = -1.35 + k * .19; r = .1 + .17 * math.sin(min(1, (k + 1) / 8) * 1.57)
        for s in (-1, 1): a = [bm.verts.new(v) for v in ((x - .07, s * .07, r + .1), (x + .07, s * .07, r + .1), (x - .05, s * .08, r + .22))]; bm.faces.new(a)
    return [('fur', fuse(P, .04, 140)), ('dark', tris(bm)), ('white', obj(join([box(.5, .012, .035, (1.36, s * .095, .125)) for s in (-1, 1)])))]
def flamingo(fly=0): # 1.55 m standing (y = 0: the bottom of the shallow water); in flight along +X, wings apart so that the game folds them
    if fly:
        bm, tip = bmesh.new(), bmesh.new()
        for s in (-1, 1):
            a = [bm.verts.new(v) for v in ((.28, s * .1, .08), (-.24, s * .1, .06), (.3, s * .62, .26), (-.18, s * .58, .22))]; bm.faces.new((a[0], a[1], a[3])); bm.faces.new((a[0], a[3], a[2])); b = [tip.verts.new(v) for v in ((.3, s * .62, .26), (-.18, s * .58, .22), (.06, s * 1.22, .4), (-.24, s * .98, .3))]; tip.faces.new((b[0], b[1], b[3])); tip.faces.new((b[0], b[3], b[2]))
        return [('fur', join2([fuse([ball(.17, (1.9, .85, .85), (0, 0, 0), sub=2), sweep([(.26, 0, .02), (.7, 0, .06), (1.12, 0, .02)], [.07, .045, .04], 5), ball(.06, (1.3, .9, .9), (1.16, 0, .02), sub=2)], .03, 70), tris(bm)])), ('dark', join2([tris(tip), obj(tube((1.2, 0, 0), (1.36, 0, -.05), .035, .01, 5))])), ('beak', obj(box(.85, .1, .035, (-.72, 0, -.02))))]
    neck = sweep([(.2, 0, 1.0), (.36, 0, 1.12), (.33, 0, 1.3), (.24, 0, 1.44), (.3, 0, 1.56), (.41, 0, 1.56)], [.085, .06, .045, .042, .045, .05], 5)
    return [('fur', fuse([ball(.18, (1.6, .95, 1), (0, 0, .95), .08, 3, 1, 2), neck, ball(.13, (1.5, .8, .6), (-.27, 0, .93), 0, 1, 0, 2)], .028, 96)), ('dark', obj(join([tube((.43, 0, 1.555), (.53, 0, 1.47), .035, .012, 5)]))), ('beak', obj(join([tube((-.02, .06, .85), (.0, .06, 0), .02, .02, 3), tube((.02, -.06, .85), (-.06, -.06, .45), .02, .02, 3), tube((-.06, -.06, .45), (.02, -.06, 0), .02, .02, 3)])))]

def loft(L): # skin through cross sections of equal length
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in s] for s in L]
    for a, b in zip(V, V[1:]):
        for i in range(len(a) - 1): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    return bm, V
def lancha(): # 6.6 m fishing skiff, bow raised towards +X: open hull with its thickness, thwarts, outboard, net and buoys
    st = [(-3.0, .82, .78, 0), (-1.5, .98, .8, -.02), (.4, 1.0, .86, 0), (1.9, .72, 1.02, .08), (2.9, .3, 1.2, .3), (3.45, .03, 1.36, .75)]
    out, V = loft([[(x, -w, h), (x, -w * .9, h * .45 + k * .5), (x, -w * .4, k + .06), (x, 0, k), (x, w * .4, k + .06), (x, w * .9, h * .45 + k * .5), (x, w, h)] for x, w, h, k in st]); out.faces.new(V[0]); bmesh.ops.recalc_face_normals(out, faces=out.faces)
    inn, W = loft([[(x, -w * .93, h), (x, -w * .8, max(.24, k + .16)), (x, w * .8, max(.24, k + .16)), (x, w * .93, h)] for x, w, h, k in st[:5]]); inn.faces.new(W[0]); inn.faces.new(W[-1]); bmesh.ops.recalc_face_normals(inn, faces=inn.faces); bmesh.ops.reverse_faces(inn, faces=inn.faces)
    rim, _ = loft([[(x, s * w * 1.05, h - .16), (x, s * w * 1.06, h + .04), (x, s * w * .9, h + .04)] for s in (1,) for x, w, h, k in st]); rim2, _ = loft([[(x, -w * 1.05, h - .16), (x, -w * 1.06, h + .04), (x, -w * .9, h + .04)] for x, w, h, k in st])
    return [('hull', tris(out)), ('white', tris(inn)), ('band', tris(join([rim, rim2]))), ('wood', obj(join([box(.34, 1.72, .06, (x, 0, .6)) for x in (-1.7, -.2, 1.2)]))), ('dark', bevel(join([box(.42, .36, .5, (-3.2, 0, .98)), box(.16, .16, 1.0, (-3.24, 0, .4))]), .05)), ('net', low(ball(.55, (1.1, 1, .5), (.55, .1, .5), .5, 3, 4, 2), 36)), ('buoy', obj(join([ball(.16, (1, 1, 1), p, sub=1) for p in ((.2, .45, .78), (.95, -.2, .8), (2.1, 0, .8))])))]
def catamaran(): # beach catamaran, 5 m, 7.4 m mast: two hulls, trampoline, a full main and a jib
    H = [tris(loft([[(x, s * 1.1 + .16 * e * w, .12 + q * h) for e, q in ((-1, 1), (-.8, .4), (0, 0), (.8, .4), (1, 1), (-1, 1))] for x, w, h in ((-2.4, .8, .32), (-1, 1, .42), (1, .95, .46), (2.2, .5, .56), (2.6, .06, .62))])[0]) for s in (-1, 1)]
    def sail(P, n=5): # P(t) = luff and leech points at height t, a belly to leeward
        bm = bmesh.new(); R = []
        for k in range(n + 1): a, b = P(k / n); m = V3(a).lerp(V3(b), .45) + V3((0, .42 * math.sin(math.pi * min(1, k / n + .18)) * (1 - k / n * .7), 0)); R.append([bm.verts.new(a), bm.verts.new(m), bm.verts.new(b)])
        for k in range(n): [bm.faces.new((R[k][i], R[k][i + 1], R[k + 1][i + 1], R[k + 1][i])) for i in (0, 1)]
        return bm
    main = sail(lambda t: ((.55, 0, 1.3 + 5.9 * t), (-2.0 * (1 - t) ** .75 + .3, .1, 1.35 + 5.7 * t))); jib = sail(lambda t: ((2.4 - 1.75 * t, 0, .8 + 4.6 * t), (.8 - .1 * t, .1, 1.0 + 4.4 * t)), 3)
    return [('hull', join2(H)), ('sail', tris(main)), ('sail2', tris(jib)), ('dark', obj(join([box(2.6, 2.1, .04, (0, 0, .6)), tube((.62, 0, .55), (.5, 0, 7.5), .05, .035, 5), tube((.6, 0, 1.2), (-1.8, .05, 1.25), .035, .035, 4)] + [tube((x, -1.15, .58), (x, 1.15, .58), .05, .05, 5) for x in (-1.3, 1.3)])))]
def car(): # 3.9 m, a small rounded saloon of the sixties, nose towards +X, invented
    body = [ball(1, (1.85, .7, .36), (0, 0, .62), sub=3), ball(1, (.95, .62, .52), (-.12, 0, .98), sub=3), ball(1, (.7, .52, .3), (1.12, 0, .72), sub=3), ball(1, (.75, .54, .34), (-1.15, 0, .74), sub=3), box(2.0, 1.42, .16, (0, 0, .36))] + [ball(.42, (1.05, .42, .92), (x, s * .64, .5), sub=2) for x in (-1.2, 1.2) for s in (-1, 1)]
    shell = fuse(body, .06, 190)
    pane = lambda P: (lambda bm: (bm.faces.new([bm.verts.new(p) for p in P]), bm)[1])(bmesh.new()); g = []
    for s in (-1, 1): g += [pane([(.03, s * .67, 1.02), (.55, s * .62, 1.0), (.33, s * .49, 1.32), (.03, s * .53, 1.38)]), pane([(-.07, s * .67, 1.02), (-.72, s * .6, 1.0), (-.52, s * .47, 1.32), (-.07, s * .53, 1.38)])]
    g += [pane([(.82, -.42, .98), (.82, .42, .98), (.5, .34, 1.36), (.5, -.34, 1.36)]), pane([(-1.02, -.36, 1.02), (-1.02, .36, 1.02), (-.78, .28, 1.32), (-.78, -.28, 1.32)])]
    return [('hull', shell), ('glass', obj(join(g))), ('dark', obj(join([wheel(x, s * .68, .31, .31, .2, 10) for x in (-1.2, 1.2) for s in (-1, 1)]))), ('white', obj(join([wheel(x, s * .72, .31, .16, .16, 7) for x in (-1.2, 1.2) for s in (-1, 1)] + [tube((1.66, s * .5, .72), (1.76, s * .5, .72), .13, .1, 7) for s in (-1, 1)] + [box(.09, 1.36, .1, (x, 0, .44)) for x in (-1.86, 1.88)])))]
def scooter(): # 1.75 m, nose towards +X, a crate on the rack
    shell = [ball(.3, (1.35, .62, .85), (-.48, 0, .58), 0, 1, 0, 2), tube((-.2, 0, .3), (.42, 0, .3), .1, .1, 6), box(.62, .34, .07, (.1, 0, .27)), tube((.4, 0, .3), (.55, 0, .98), .13, .08, 8), box(.07, .44, .55, (.43, 0, .58)), ball(.17, (1.2, .55, .7), (.66, 0, .48), 0, 1, 0, 2)]
    return [('hull', fuse(shell, .04, 110)), ('dark', obj(join([wheel(.68, 0, .23, .23, .1, 9), wheel(-.6, 0, .23, .23, .11, 9), box(.62, .28, .1, (-.42, 0, .87)), tube((.52, -.33, 1.05), (.52, .33, 1.05), .028, .028, 4)]))), ('white', obj(ball(.09, (.7, 1, 1), (.6, 0, 1.0), sub=1))), ('wood', obj(box(.36, .4, .3, (-.88, 0, 1.05))))]

MAIN = [(1, (1.3, 1, 1), (0, 0, .45), 10), (.55, (1.2, 1, .9), (1.2, -.5, .2), 6)]; TALL = [(1, (.9, 1, 1.5), (0, 0, .7), 11)]
SETS = {'palm0': palm(1, 9.6, 2.6, 14, 4.3, 3), 'palm1': palm(5, 6.2, 3.0, 13, 3.9, 4), 'palm2': palm(9, 12.2, 1.4, 14, 4.2, 3), 'palmFar0': palm(1, 9.6, 2.6, 8, 4.4, 0, 3, 4, 3, 0), 'palmFar1': palm(5, 6.4, 2.9, 8, 4.1, 0, 3, 4, 3, 0),
    'ceiba': ceiba(), 'ceibaFar': ceiba(1), 'selva': selva(), 'selvaFar': selva(1), 'mangrove': mangrove(), 'mangroveFar': mangrove(1), 'agave': agave(), 'hibiscus': shrub(3, 26, .13, 9), 'bougain': shrub(14, 12, .3, 10), 'bush': bush(30), 'bushFar': bush(9),
    'rock0': [('stone', outcrop(3, MAIN))], 'rock1': [('stone', outcrop(5, TALL))], 'stalactites': stalactites(), 'pillar': pillar(),
    'stand': man('stand'), 'wave': man('wave'), 'walk': man('walk'), 'play': man('play'), 'lounge': man('lounge'), 'lady': man('lady'), 'guitar': man('guitar'), 'trumpet': man('trumpet'),
    'dog': dog(), 'pelican': pelican(), 'crab': crab(), 'croc': croc(), 'flamingo': flamingo(), 'flamingoFly': flamingo(1), 'lancha': lancha(), 'catamaran': catamaran(), 'car': car(), 'scooter': scooter()}
export(SETS, 'plage')
