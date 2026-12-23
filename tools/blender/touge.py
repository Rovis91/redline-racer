# The organic shapes of "touge" (Karasu-toge), modelled by script: cedars, pines, maple, bamboo, undergrowth, rock cuts, stone lantern, torii, statues, deer, raven, person.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/touge.py -- src/maps/touge/shapes-touge-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def thin(o, tris): return bake(o, ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=min(1, tris / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))))
def bough(r, flat, at, seed, tris, droop=.5): # one mass of needles: narrow at the top, wide and nearly flat underneath, its rim drooping
    bm = ball(1, (1, 1, 1), (0, 0, 0), .5, 1.6, seed)
    for v in bm.verts:
        z = v.co.z; w = 1 - .42 * z; v.co = Vector((v.co.x * w * r + at[0], v.co.y * w * r + at[1], (z if z > 0 else z * .45 - droop * .35 * (v.co.x ** 2 + v.co.y ** 2)) * r * flat + at[2]))
    return thin(obj(bm), tris)
def crown(L, n): return [('leaf', bough(r, f, at, i * 13 + int(at[2] * 7), n)) for i, (r, f, at) in enumerate(L)]
def trunk(path, n=7): return obj(join([tube(a, b, ra, rb, n) for (a, ra), (b, rb) in zip(path, path[1:])]))
def ring(rnd, z0, z1, n, r0, r1, off, flat=1.0): # boughs climbing in a spiral around the trunk, smaller and closer to it towards the top
    L = []
    for i in range(n): t = i / (n - 1); a = i * 2.4 + rnd.uniform(-.4, .4); d = off * (1 - t) * rnd.uniform(.7, 1.2); L.append((r0 + (r1 - r0) * t, flat * rnd.uniform(.85, 1.2), (math.cos(a) * d, math.sin(a) * d, z0 + (z1 - z0) * t)))
    return L
def sugi(far=0): # tall straight cedar, 23 m: a third of bare trunk, then a narrow flame of boughs
    rnd = random.Random(3); L = [(2.3, 1.7, (0, .2, 10.6)), (1.8, 2, (.1, 0, 15.2)), (1.1, 2.7, (0, 0, 19.8))] if far else ring(rnd, 8.6, 20.6, 9, 2.15, .8, 1.5, 1.15)
    return [('bark', trunk([((0, 0, -1.5), .8), ((0, 0, 1), .5), ((0, 0, 21), .1)], 4 if far else 6))] + crown(L, 10 if far else 15)
def sugi_old(far=0): # old cedar, 28 m: leaning a little, a dead top beside a living one, uneven storeys with sky between them
    if far: L = [(2.7, .9, (1.3, .3, 11.5)), (2.5, 1.1, (-1.1, -.4, 16.4)), (1.7, 1.7, (.7, 0, 21.8))]
    else: L = [(2.1, .8, (2.4, .5, 10.4)), (1.9, .8, (-2.1, -1, 12.8)), (2.2, .8, (.6, 2, 14.6)), (1.9, .9, (1.9, -1.4, 16.8)), (1.9, 1, (-1.4, .6, 18.8)), (1.5, 1.2, (1.1, .5, 21.2)), (1.1, 2, (.75, .1, 24.2))]
    P = [((0, 0, -1.5), 1.15), ((0, 0, 1.2), .7), ((.25, 0, 12), .46), ((.6, .1, 23.5), .12)]; b = [trunk(P, 4 if far else 6)]
    if not far: b += [obj(join([tube((.3, 0, 17), (-.9, .1, 26.4), .24, .04, 5), tube((.1, 0, 7.4), (2.1, -.9, 8.3), .12, .03, 4), tube((.1, 0, 9), (-1.9, .5, 9.6), .12, .03, 4), tube((.2, 0, 10), (2.4, .5, 10.5), .15, .06, 4), tube((.3, 0, 12.3), (-2, -1, 12.8), .15, .06, 4)]))]
    return [('bark', x) for x in b] + crown(L, 13 if far else 18)
def hinoki(far=0): # young cypress, 9 m, clothed to the ground: skirts of boughs one over the other, the leader bent
    L = [(1.9, .85, (0, 0, 1.9)), (1.2, 1.5, (.1, 0, 4.4)), (.6, 2.2, (.15, .1, 7.3))] if far else [(1.75, .7, (.3, .1, 1.5)), (1.6, .75, (-.3, -.2, 2.8)), (1.35, .85, (.25, -.15, 4.1)), (1.1, .95, (-.1, .2, 5.4)), (.8, 1.1, (.1, 0, 6.7)), (.45, 1.9, (.25, .1, 8))]
    return [('bark', trunk([((0, 0, -1.2), .25), ((0, 0, 2), .16)], 4))] + crown(L, 14 if far else 20)
def pine(seed, P, pads, far=0): # red pine: a trunk that turns, one flat cloud of needles at the end of each branch
    rnd = random.Random(seed); wood = [tube(a, b, ra, rb, 4 if far else 6) for (a, ra), (b, rb) in zip(P, P[1:])]; L = []
    for i, (r, at, j) in enumerate(pads):
        if far and i % 2: continue
        if not far: a = Vector(P[j][0]); mid = a.lerp(Vector(at), .55) + Vector((0, 0, -.35)); wood += [tube(a, mid, .15, .1, 3), tube(mid, at, .1, .05, 3)]
        bm = ball(r * (1.35 if far else 1), (1.2, 1, .42), (0, 0, 0), .45, 1.1, seed + i * 5)
        for v in bm.verts: v.co = Vector((v.co.x + at[0], v.co.y + at[1], (v.co.z if v.co.z > 0 else v.co.z * .5) + at[2]))
        L.append(('leaf', thin(obj(bm), 14 if far else 24)))
    return [('bark', obj(join(wood)))] + L
PINE0 = ([((0, 0, -1), .5), ((.2, 0, 1.5), .36), ((1, .3, 4.5), .3), ((.4, .1, 7.5), .24), ((.9, -.3, 10.5), .13)], [(1.9, (3.1, .8, 6.2), 2), (1.6, (-1.9, -.7, 7.4), 2), (1.7, (2.3, -1.6, 9), 3), (1.5, (-1, 1.3, 9.9), 3), (1.9, (1, -.2, 11.4), 4)])
PINE1 = ([((0, 0, -1), .45), ((-.3, 0, 2), .32), ((-1.5, .2, 4), .28), ((-3.2, 0, 5.4), .2), ((-4.4, -.3, 6.6), .1)], [(1.8, (-4.8, -.3, 7.1), 4), (1.4, (-.2, 1.2, 5.6), 2), (1.6, (-2.4, -1.5, 6.9), 3), (1.2, (-5.8, 1, 5.6), 3)])
def maple(far=0): # round spreading crown on a low fork, 7 m
    L = [(2, (.4, .2, 4.6)), (1.6, (-1.9, .3, 4)), (1.6, (1.9, -1, 3.9)), (1.4, (.2, 1.9, 4.1)), (1.4, (-.4, -1.7, 4.4)), (1.4, (.2, 0, 6))]
    if far: L = [(2.6, (0, 0, 4.4)), (1.7, (.3, .1, 6))]
    b = [tube((0, 0, -1), (.1, 0, 1.6), .32, .2, 6)] + ([] if far else [tube((.1, 0, 1.5), Vector(at) - Vector((0, 0, .5)), .15, .06, 4) for _, at in L[:5]])
    return [('bark', obj(join(b)))] + [('leaf', thin(obj(ball(r, (1.1, 1.1, .68), at, .45, 1.1, i * 9 + 1)), 26)) for i, (r, at) in enumerate(L)]
def bamboo(far=0): # a clump of canes, 10 m, arching under the weight of their leaves
    rnd = random.Random(11); W, L = [], []
    for i in range(3 if far else 6):
        a = i * 2.3; x, y = math.cos(a) * rnd.uniform(.2, 1.3), math.sin(a) * rnd.uniform(.2, 1.3); H = rnd.uniform(7.5, 10.5); k = rnd.uniform(.9, 1.9); tip = (x + math.cos(a) * k, y + math.sin(a) * k, H); mid = (x + math.cos(a) * k * .25, y + math.sin(a) * k * .25, H * .6)
        W += [tube((x, y, -.8), mid, .07 if not far else .11, .06, 3), tube(mid, tip, .06, .025, 3)]
        for t, r in ([(1, 1.5)] if far else [(.72, .8), (1, 1)]): p = Vector(mid).lerp(Vector(tip), t); L.append(('leaf', thin(obj(ball(r, (.95, .95, 1.25), (p.x, p.y, p.z - .3), .7, 1.7, i * 7 + int(t * 3))), 12)))
    return [('bark', obj(join(W)))] + L
def fern(): # a crown of nine arching fronds, 1.1 m across, single faces (drawn on both sides)
    bm = bmesh.new()
    for i in range(9):
        a = i * .7 + (i % 3) * .1; u, s = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); L = .75 + .12 * (i % 3); pts = [(0, 0, .04), (.38 * L, .5, .17), (.8 * L, .52, .14), (1.12 * L, .22, .015)]
        rows = [[bm.verts.new(u * d + s * w * k + Vector((0, 0, h - abs(k) * .06))) for k in (-1, 1)] for d, h, w in pts]
        for p, q in zip(rows, rows[1:]): bm.faces.new((p[0], p[1], q[1], q[0]))
    return [('leaf', bake(obj(bm), ('TRIANGULATE', {})))]
def bush(): return [('leaf', fuse([ball(.72, (1, 1, .75), (0, 0, .34), .4, 1.6, 11), ball(.5, (1, 1, .8), (.6, .2, .24), .4, 1.6, 12), ball(.46, (1, 1, .85), (-.45, -.45, .24), .4, 1.6, 13)], .1, 44))]
def tea(): # a clipped tea hedge, 4 m along Y, 1.5 m wide, rounded top
    return [('leaf', fuse([ball(.75, (1, 2.75, .8), (0, 0, .42), .12, 2.2, 4), box(1.35, 3.9, .7, (0, 0, .2))], .14, 56))]
def log(): # a mossy trunk on the ground, 4.5 m along Y, one end broken, and its stump
    return [('bark', fuse([tube((0, -2.2, .3), (.15, 1.2, .34), .38, .33, 9), tube((.15, 1.1, .34), (.25, 2.3, .5), .33, .12, 7), tube((0, -.6, .4), (.7, -.3, 1), .1, .05, 5), tube((1.5, 1.6, -.4), (1.5, 1.6, .55), .5, .38, 9)], .11, 90)), ('leaf', thin(obj(ball(.4, (.9, 2.6, .35), (.02, -.6, .62), .6, 2, 5)), 22))]
def ledges(seed, W=10, H=7): # a rock cut, W along Y, H high, its face towards -X: beds of split blocks, each one set back from the one below; no back, no underside
    rnd = random.Random(seed); bms = []; z = -1.2; k = 0
    while z < H - .5:
        h = 1.9 if z < 0 else rnd.uniform(1.1, 1.9); y = -W / 2 - rnd.uniform(0, .8); top = min(H, z + h)
        while y < W / 2:
            w = rnd.uniform(1.7, 3.6); d = k * .55 + rnd.uniform(-.45, .45); bm = box(3.2, w * 1.06, top - z + .25, (d + 1.6, y + w / 2, (z + top) / 2), rnd.uniform(-.13, .13)); lean = rnd.uniform(.1, .5); cut = rnd.uniform(-.5, .5)
            for v in bm.verts:
                if v.co.z > (z + top) / 2: v.co.z += (v.co.y - y - w / 2) * .12 + rnd.uniform(-.16, .16); v.co.x += lean if v.co.x < d + 1.6 else 0
                v.co += Vector((rnd.uniform(-.16, .16), rnd.uniform(-.12, .12), 0))
            g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(d + .35, y + (.3 if cut > 0 else w - .3), 0), plane_no=Vector((-1, -1 if cut > 0 else 1, .25)).normalized(), clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
            bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.x > .7 or f.normal.z < -.7], context='FACES'); bms.append(bm); y += w
        z = top; k += 1
    return [('stone', bake(obj(join(bms)), ('TRIANGULATE', {})))]
def lantern(): # toro, 2.1 m: base, waisted shaft, table, fire box open on four sides, curled roof, jewel; moss on the roof
    hexa = lambda z0, z1, r0, r1, n=6: tube((0, 0, z0), (0, 0, z1), r0, r1, n)
    s = [hexa(-.6, .16, .5, .48), hexa(.16, .3, .4, .26), hexa(.3, 1, .19, .16, 8), hexa(1, 1.18, .2, .4), hexa(1.18, 1.27, .42, .42), hexa(1.62, 1.72, .36, .62), hexa(1.72, 1.92, .62, .16), hexa(1.92, 1.98, .1, .15, 6), ball(.12, (1, 1, 1.35), (0, 0, 2.07), 0, 1, 0, 1)] + [box(.09, .09, .37, (math.cos(a) * .27, math.sin(a) * .27, 1.44)) for a in (.785, 2.356, 3.927, 5.498)]
    return [('stone', obj(join(s))), ('leaf', thin(obj(ball(.5, (1, .9, .2), (.05, .04, 1.86), .5, 2.5, 3)), 20)), ('fire', obj(box(.32, .32, .35, (0, 0, 1.44))))]
def torii(): # myojin gate across Y, 5 m between the pillars, 6.2 m high: pillars leaning in, tie beam through them, double lintel curving up at the ends
    red = [t for s in (-1, 1) for t in (tube((0, s * 2.5, .3), (0, s * 2.32, 5.2), .27, .22, 10), box(.18, .3, .34, (0, s * 2.62, 4.05)))] + [box(.24, 6.3, .38, (0, 0, 4.05)), box(.2, .5, .85, (0, 0, 4.66))]; dark = [t for s in (-1, 1) for t in (tube((0, s * 2.5, -1.2), (0, s * 2.5, .5), .36, .34, 10),)]
    lift = lambda y: .55 * (abs(y) / 3.9) ** 2.6
    def beam(w, h, z, L): # drawn section by section
        bm = bmesh.new(); R = []
        for i in range(9): y = -L + 2 * L * i / 8; e = lift(y); R.append([bm.verts.new((x * (w if k else w * .8), y * (1.03 if k else 1), z + e + k * h)) for x, k in ((-1, 0), (1, 0), (1, 1), (-1, 1))])
        for p, q in zip(R, R[1:]): [bm.faces.new((p[j], p[(j + 1) % 4], q[(j + 1) % 4], q[j])) for j in range(4)]
        bm.faces.new(R[0]); bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
    return [('vermilion', obj(join(red + [beam(.24, .36, 5.1, 3.6)]))), ('blackM', obj(join(dark + [beam(.36, .28, 5.46, 3.9)]))), ('board', obj(box(.08, .62, .9, (-.16, 0, 4.72))))]
def jizo(): # small round monk, 0.95 m, hands joined, front towards -X; its bib is another zone
    return [('stone', fuse([ball(.2, (.95, 1.05, 1.5), (0, 0, .38)), ball(.23, (1, 1.1, .5), (0, 0, .14)), ball(.15, (.95, .95, 1.12), (-.02, 0, .8)), ball(.08, (.9, 1.3, 1), (-.17, 0, .47)), tube((0, 0, -.5), (0, 0, .1), .3, .27, 9)], .035, 130)), ('bib', thin(obj(ball(.19, (.95, 1.2, .72), (-.045, 0, .57), 0, 1, 0, 2)), 40))]
def fox(): # stone inari fox seated, 1.3 m on its plinth, front towards -X, tail raised behind
    b = [ball(.2, (1, .9, 1.45), (.06, 0, 1.0)), ball(.21, (1.1, 1, .8), (.16, 0, .82)), tube((-.03, 0, 1.15), (-.1, 0, 1.45), .13, .1, 8), ball(.12, (1.15, .95, .9), (-.13, 0, 1.52)), tube((-.2, 0, 1.5), (-.38, 0, 1.45), .075, .03, 7)]
    b += [t for s in (-1, 1) for t in (tube((-.09, s * .08, 1.12), (-.13, s * .09, .68), .06, .05, 6), tube((-.09, s * .06, 1.58), (-.07, s * .1, 1.8), .055, .012, 5))] + [tube((.3, 0, .8), (.46, 0, 1.15), .07, .13, 7), tube((.46, 0, 1.12), (.36, 0, 1.6), .13, .03, 7)]
    return [('stone', fuse(b, .035, 200)), ('stone', bevel(join([box(.85, .6, 1.2, (.08, 0, .06))]), .05)), ('bib', thin(obj(ball(.15, (.9, 1.15, .5), (-.07, 0, 1.27), 0, 1, 0, 2)), 30))]
def deer(): # sika stag, 1.75 m with its antlers, head towards +X and turned up
    b = [ball(.3, (1.9, .78, .95), (0, 0, .98), .08, 2, 1), ball(.22, (1, .8, 1.15), (.42, 0, 1.06)), tube((.45, 0, 1.1), (.72, 0, 1.52), .15, .09, 8), ball(.11, (1.25, .85, .95), (.78, 0, 1.58)), tube((.82, 0, 1.57), (1.04, 0, 1.49), .075, .045, 7)]
    b += [t for x, k in ((.42, .02), (-.42, -.1)) for s in (-1, 1) for t in (tube((x, s * .13, .92), (x + k, s * .13, .48), .1, .05, 6), tube((x + k, s * .13, .5), (x, s * .13, 0), .045, .035, 5))] + [tube((.72, s * .08, 1.63), (.66, s * .24, 1.72), .05, .015, 5) for s in (-1, 1)]
    horn = [t for s in (-1, 1) for t in (tube((.73, s * .05, 1.66), (.62, s * .2, 1.95), .025, .02, 4), tube((.62, s * .2, 1.95), (.72, s * .3, 2.2), .02, .008, 4), tube((.66, s * .14, 1.84), (.84, s * .17, 1.98), .018, .006, 4))]
    return [('fur', fuse(b, .04, 210)), ('wood', obj(join(horn))), ('rump', thin(obj(ball(.17, (.5, 1, 1.1), (-.5, 0, 1.03), 0, 1, 0, 2)), 26)), ('eyes', obj(join([box(.05, .03, .05, (.86, s * .1, 1.61)) for s in (-1, 1)])))]
def raven(): # 0.55 m, beak towards +X, perched: the bird that gives the pass its name
    return [('blackM', fuse([ball(.12, (1.5, .9, .95), (0, 0, .2)), ball(.08, (1.1, .95, 1), (.17, 0, .33)), tube((.22, 0, .33), (.36, 0, .3), .035, .008, 5), tube((-.12, 0, .18), (-.36, 0, .08), .08, .05, 5), tube((.02, .05, .12), (.03, .05, 0), .02, .02, 4), tube((.02, -.05, .12), (.03, -.05, 0), .02, .02, 4)], .022, 70))]
def mirror(): # convex road mirror of the blind bends, 3.2 m, its face towards -X: orange post, hood and rim
    return [('orange', obj(join([tube((0, 0, -.6), (0, 0, 3), .055, .055, 6), tube((-.02, 0, 2.75), (.1, 0, 2.75), .5, .5, 14), box(.34, .9, .05, (-.12, 0, 3.24))]))), ('glass', obj(ball(.45, (.18, 1, 1), (-.01, 0, 2.75), 0, 1, 0, 2)))]
def stump_person(): return [(dict(pantalon='trousers', chemise='jacket', peau='skin', noir='shoes').get(z), o) for z, o in person(0) if z != 'chaume'] + [('shoes', obj(ball(.135, (1.05, 1, .95), (-.01, 0, 1.69), .1, 5, 2, 1)))]

R = [[(1, (1.3, 1, .9), (0, 0, .1), 9), (.5, (1, 1.2, .8), (1.1, .5, 0), 7), (.35, (1, 1, .8), (-1.1, -.6, 0), 6)], [(1, (.9, 1.2, 1.3), (0, 0, .2), 10), (.6, (1.2, 1, .7), (-.8, .8, 0), 7)], [(1, (1.6, 1, .6), (0, 0, .1), 9), (.7, (1, 1, .9), (.7, -.5, 0), 8), (.3, (1, 1, 1), (-1.4, .5, 0), 6)]]
SETS = {'sugi': sugi(), 'sugiFar': sugi(1), 'sugiOld': sugi_old(), 'sugiOldFar': sugi_old(1), 'hinoki': hinoki(), 'hinokiFar': hinoki(1), 'pine0': pine(5, *PINE0), 'pine1': pine(8, *PINE1), 'pineFar': pine(5, *PINE0, 1), 'maple': maple(), 'mapleFar': maple(1), 'bamboo': bamboo(), 'bambooFar': bamboo(1),
        'fern': fern(), 'bush': bush(), 'tea': tea(), 'log': log(), 'ledge0': ledges(2), 'ledge1': ledges(9), 'ledge2': ledges(21, 10, 4.5), 'lantern': lantern(), 'torii': torii(), 'jizo': jizo(), 'fox': fox(), 'deer': deer(), 'raven': raven(), 'mirror': mirror(), 'person': stump_person(), 'stone': [('stone', thin(outcrop(5, [(1, (1, 1, .8), (0, 0, .1), 7)]), 40))]}
SETS.update({'rock%d' % i: [('stone', thin(outcrop(31 + i, r), 150))] for i, r in enumerate(R)})
export(SETS, 'touge')
