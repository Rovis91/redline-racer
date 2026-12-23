# The sculpted shapes of "chapada" (Manuscript 512), modelled by script: city statues, carved masks, roots gripping a wall, boulders, cliff faces, animals, explorers, jeep, wrecked seaplane.
# The civilisation is invented: no real sacred object is copied. The plants are drawn in code (src/maps/chapada/shapes-chapada-flora.js).
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/chapada.py -- src/maps/chapada/shapes-chapada-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def thin(o, tris): return bake(o, ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=min(1, tris / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))))
def chain(pts, radii, n=7): return [tube(a, b, r0, r1, n) for a, b, r0, r1 in zip(pts, pts[1:], radii, radii[1:])]
def tri(bms): return obj(join(bms))
def mossy(o, z='stone', thr=.62, freq=.9, share=.08): # splits a shape in two zones: its faces turned to the sky are covered with moss, unevenly
    out = []
    for keep in (0, 1):
        bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.normal.z + .35 * noise.noise(f.calc_center_median() * freq) > thr + share) != bool(keep)], context='FACES'); out.append(bm)
    return [(k, obj(b)) for k, b in zip((z, 'moss'), out) if len(b.faces) or b.free()]
def disc(r, h, at, n=12): x, y, z = at; return tube((x, y + h / 2, z), (x, y - h / 2, z), r, r * .92, n) # a flat disc facing -Y (+Z of the game)

# ---------- the city: everything faces -Y (+Z of the game) ----------
def head(): # colossal head, 5 m wide, 6.6 m high: heavy brow, long flat nose, round ear discs, a stepped crown with a gold disc; chin in the ground
    P = [ball(2.35, (.98, .9, 1.12), (0, 0, 2.5), .05, .5, 3), box(3.5, 1.2, 1.5, (0, -1.35, 1.15)), ball(1.1, (1.25, .9, .9), (0, -1.75, 1.2), 0, 1, 0, 2)]
    P += [box(4.1, 1.1, .55, (0, -1.75, 4.1)), tube((0, -2.1, 4.1), (0, -2.62, 2.45), .3, .52, 7), ball(.62, (1.25, .75, .55), (0, -2.35, 2.35), 0, 1, 0, 2)]
    P += [ball(.8, (1, .7, .9), (s * 1.25, -1.72, 2.25), 0, 1, 0, 2) for s in (-1, 1)] + [ball(.62, (1.45, .5, .32), (0, -2.42, z), 0, 1, 0, 2) for z in (1.22, 1.66)]
    P += [tube((s * 2.2, -.1, 2.7), (s * 2.95, -.2, 2.7), .95, .85, 10) for s in (-1, 1)] + [box(.6, .8, 1.5, (s * 2.45, -.1, 1.3)) for s in (-1, 1)]
    P += [box(5.0, 4.3, .8, (0, .05, 4.85)), box(4.3, 3.7, .7, (0, .1, 5.5)), box(3.1, 2.8, .7, (0, .15, 6.1))] + [box(.5, .5, 1, (s * 1.9, -1.9, 5.5)) for s in (-1, 1)]
    return mossy(fuse(P, .13, 560), thr=.7) + [('gold', tri([disc(.82, .3, (0, -2.15, 5.45), 10)] + [ball(.42, (1.15, .4, .62), (s * 1.02, -2.02, 3.25), 0, 1, 0, 1) for s in (-1, 1)])), ('dark', obj(box(1.5, .2, .13, (0, -2.72, 1.44))))]
def idol(): # the great seated idol, 9 m: legs crossed, hands under a gold disc, tall fan headdress, on a stepped plinth
    P = [box(6.6, 5.4, .9, (0, 0, .1)), box(5.8, 4.6, .8, (0, 0, .85)), ball(1.5, (1.15, .8, 1.15), (0, .2, 3.9)), ball(1.1, (1.5, .8, .8), (0, .25, 5.05)), ball(1.02, (.92, .9, 1.12), (0, -.05, 6.4)), tube((0, .1, 5.2), (0, 0, 6), .55, .5)]
    for s in (-1, 1): P += chain([(s * .9, .2, 1.9), (s * 2.7, -.9, 1.85), (s * .4, -2.1, 1.6)], [.85, .68, .45], 9) + chain([(s * 1.6, .2, 5), (s * 2.25, -.35, 3.7), (s * .75, -1.6, 3.05)], [.52, .42, .32], 8) + [ball(.36, (1, 1, .8), (s * .7, -1.7, 3.05), 0, 1, 0, 2), tube((s * .9, 0, 6.3), (s * 1.3, 0, 6.3), .48, .42, 9)]
    P += [box(2.5, 1.5, .5, (0, .1, 7.25)), tube((0, -.9, 6.75), (0, -1.12, 6.2), .14, .24, 6), box(1.5, .4, .2, (0, -.85, 6.82))] + [t for i in range(-3, 4) for t in chain([(i * .3, .2, 7.3), (i * .62, .25, 9.1 - abs(i) * .28)], [.24, .36], 6)]
    return mossy(fuse(P, .13, 620), thr=.72) + [('gold', tri([disc(.85, .3, (0, -1.75, 3.75), 12), box(.34, .12, .22, (.38, -.92, 6.5)), box(.34, .12, .22, (-.38, -.92, 6.5)), box(2.55, 1.55, .16, (0, .1, 7.05))])), ('dark', tri([box(.62, .12, .1, (0, -.99, 5.92))]))]
def guardian(): # standing guardian, 3.4 m with its base: shield-like chest plate, fists on a staff, tall flat headdress
    P = [box(1.25, 1.1, .5, (0, 0, .05)), box(1, .85, .25, (0, 0, .4)), ball(.42, (1.2, .8, 1.3), (0, 0, 1.75)), ball(.36, (1.55, .8, .7), (0, .02, 2.15)), ball(.3, (.95, .95, 1.1), (0, -.03, 2.68)), tube((0, 0, 1.45), (0, 0, .5), .4, .5, 8)]
    for s in (-1, 1): P += [tube((s * .2, -.05, 1.4), (s * .22, -.12, .5), .22, .22, 7), tube((s * .5, 0, 2.2), (s * .56, -.12, 1.65), .17, .14, 7), tube((s * .56, -.12, 1.68), (s * .1, -.42, 1.6), .14, .12, 7), tube((s * .26, 0, 2.66), (s * .42, 0, 2.66), .17, .15, 7)]
    P += [box(.78, .5, .22, (0, 0, 2.96)), box(.62, .3, .34, (0, .03, 3.2)), tube((0, -.45, .5), (0, -.45, 2.25), .07, .07, 6), ball(.16, (1, 1, 1), (0, -.45, 2.3), 0, 1, 0, 1), tube((0, -.3, 2.72), (0, -.37, 2.56), .05, .09, 5)]
    return mossy(fuse(P, .05, 250), thr=.75, freq=2)
def north(): # the statue of the square, 5.6 m, without its plinth: a robed walker who holds a gold disc against the chest
    P = [ball(.62, (1.15, .8, 1.25), (0, 0, 3.4)), ball(.5, (1.6, .85, .75), (0, .02, 4.05)), ball(.42, (.92, .95, 1.15), (0, -.03, 4.85)), tube((0, 0, 4.2), (0, 0, 4.6), .24, .2), tube((0, .05, 3.1), (0, .1, .1), .62, .95, 10), box(1.9, 1.7, .3, (0, .05, .1))]
    P += [tube((.25, -.2, 2.9), (.42, -.72, .15), .34, .26, 8), tube((-.55, .3, 4.1), (-.75, .75, .3), .3, .5, 8), tube((.55, .3, 4.1), (.72, .7, .3), .3, .5, 8)] + [t for i in range(7) for t in [tube((math.cos(-2.6 + i * .35) * .6, math.sin(-2.6 + i * .35) * .62, 3), (math.cos(-2.6 + i * .35) * .95, math.sin(-2.6 + i * .35) * .95, .1), .07, .1, 5)]]
    for s in (-1, 1): P += [tube((s * .72, 0, 4.1), (s * .92, -.2, 3.35), .23, .19, 8), tube((s * .92, -.2, 3.38), (s * .28, -.72, 3.3), .19, .15, 8)]
    return mossy(fuse(P, .085, 420), thr=.8) + [('gold', tri([disc(.52, .16, (0, -.8, 3.65), 12), tube((0, -.02, 5.12), (0, -.02, 5.26), .46, .5, 9)] + [tube((math.cos(a) * .44, math.sin(a) * .44 - .02, 5.2), (math.cos(a) * .6, math.sin(a) * .6 - .02, 5.55), .07, .02, 4) for a in [i * .785 for i in range(8)]]))]
def mask(): # carved face of the walls, 2 m across, coming 0.6 m out of the wall plane (y = 0)
    P = [ball(1, (.95, .42, 1), (0, .05, 1), 0, 1, 0, 3), box(1.5, .4, .26, (0, -.3, 1.5)), tube((0, -.38, 1.5), (0, -.62, .9), .12, .24, 6), box(.85, .4, .3, (0, -.32, .42)), box(2.1, .4, .34, (0, .02, 1.92))] + [tube((s * .95, .1, 1), (s * .95, -.25, 1), .32, .28, 8) for s in (-1, 1)] + [box(.3, .4, .5, (x, 0, 2.2)) for x in (-.7, 0, .7)]
    return [('stone', fuse(P, .07, 170)), ('dark', tri([box(.42, .1, .24, (s * .42, -.42, 1.2)) for s in (-1, 1)] + [box(.6, .1, .1, (0, -.53, .42))]))]
def rootwall(seed): # roots of a fig tree sitting on a wall: they run down its face (y = 0) and spread on the ground; 6 m wide, 6 m high
    rnd = random.Random(seed); P = [ball(.9, (1.3, .8, .7), (0, .2, 6.1), .3, 1, 2)]
    for i in range(7):
        x = (i - 3) * .28; pts = [(x, 0, 6.1)]; k = 0; dx = (i - 3) * rnd.uniform(.12, .3)
        for z in (4.6, 3, 1.4, 0): k += 1; pts.append((x + dx * k + rnd.uniform(-.3, .3), -.12 - .04 * k, z))
        pts.append((pts[-1][0] + (i - 3) * .35, -rnd.uniform(1, 2.2), -.3)); P += chain(pts, [.42, .3, .26, .24, .24, .1], 6)
    return [('bark', fuse(P, .1, 230))]

# ---------- rocks ----------
MAIN = [(1, (1.3, 1, 1), (0, 0, .45), 13), (.6, (1.2, 1, .9), (1.2, -.5, .2), 8), (.42, (1, 1.2, .8), (-1.1, -.6, .14), 7)]; TALL = [(1, (.9, 1, 1.4), (0, 0, .7), 13), (.7, (1, .9, 1), (.75, .5, .3), 9)]; FLAT = [(1, (1.4, 1.2, .6), (0, 0, .2), 11), (.7, (1.2, 1, .7), (.3, .2, .6), 9)]
def rock(k, blocks): return mossy(thin(outcrop(k, blocks), 150), 'rock', .5, 2.4)
def cliff(seed, W=12, H=11): # rock face of the gorge, W along Y, H high, facing -X: tall split pillars and ledges that stand out unevenly, moss and ferns on the ledges; no back
    rnd = random.Random(seed); bms = []; y = -W / 2 - .4
    while y < W / 2:
        w = rnd.uniform(1.5, 3.4); out = rnd.uniform(-.7, 1.1); z = -1.5
        while z < H - .4:
            h = rnd.uniform(1.8, 4.6); top = min(H + rnd.uniform(-.5, .5), z + h); d = out - z * .07 + rnd.uniform(-.55, .4); bm = box(3.4, w * 1.05, top - z + .2, (1.7 - d, y + w / 2, (z + top) / 2), rnd.uniform(-.16, .16))
            for v in bm.verts:
                if v.co.z > (z + top) / 2: v.co.z += (v.co.y - y - w / 2) * rnd.uniform(-.1, .16); v.co.x += rnd.uniform(0, .5) if v.co.x < 1.7 - d else 0
                v.co += Vector((rnd.uniform(-.18, .18), rnd.uniform(-.14, .14), 0))
            s = rnd.choice((-1, 1)); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(-d + .3, y + (w - .35 if s > 0 else .35), 0), plane_no=Vector((-1, s, rnd.uniform(-.1, .3))).normalized(), clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
            bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.x > .7 or f.normal.z < -.7], context='FACES'); bms.append(bm); z = top
        y += w
    return mossy(bake(obj(join(bms)), ('TRIANGULATE', {})), 'rock', .55, .6)

# ---------- the animals: head towards +X ----------
def jaguar(): # 1.7 m, standing on three paws, one forward, head low, tail curved up
    b = [ball(.3, (1.75, .78, .9), (-.1, 0, .66), .05, 3), ball(.27, (1.1, .9, 1.05), (.42, 0, .68)), ball(.19, (1.1, .95, .95), (.88, 0, .74)), ball(.11, (1.1, .9, .7), (1.05, 0, .69), 0, 1, 0, 2), tube((.5, 0, .74), (.82, 0, .76), .19, .15, 8)]
    for x, dx, s in ((.45, .2, 1), (.4, -.1, -1), (-.5, .05, 1), (-.45, -.2, -1)): b += [tube((x, s * .15, .6), (x + dx * .4, s * .16, .3), .13, .085, 7), tube((x + dx * .4, s * .16, .32), (x + dx, s * .16, .04), .08, .07, 6), ball(.09, (1.3, 1, .6), (x + dx + .04, s * .16, .05), 0, 1, 0, 1)]
    b += chain([(-.6, 0, .74), (-.95, 0, .56), (-1.25, 0, .5), (-1.45, 0, .7)], [.075, .055, .05, .045], 6) + [ball(.055, (.6, 1, 1.1), (.84, s * .13, .92), 0, 1, 0, 1) for s in (-1, 1)]
    return [('fur', fuse(b, .035, 300)), ('dark', tri([box(.05, .1, .05, (1.17, 0, .73))] + [box(.03, .05, .04, (1.03, s * .1, .8)) for s in (-1, 1)] + [box(.13, .05, .09, (x, s * y, z), x * 3) for s in (-1, 1) for x, y, z in ((-.45, .17, .8), (-.2, .2, .82), (.05, .2, .8), (.35, .2, .82), (-.35, .225, .62), (-.05, .23, .62), (.25, .23, .66))]))]
def monkey(): # seated capuchin, 0.95 m, pale face, tail hanging below what it sits on
    b = [ball(.22, (.95, .95, 1.25), (0, 0, .3)), ball(.15, (1, 1, 1), (.05, 0, .72)), tube((0, 0, .45), (.04, 0, .66), .12, .1, 7)] + [t for s in (-1, 1) for t in chain([(.02, s * .17, .5), (.18, s * .24, .28), (.3, s * .12, .2)], [.07, .055, .05], 6) + chain([(0, s * .14, .12), (.3, s * .2, .2), (.34, s * .18, .02)], [.1, .07, .05], 6)] + chain([(-.18, 0, .12), (-.32, 0, -.15), (-.3, 0, -.6), (-.12, 0, -.72)], [.05, .045, .04, .035], 5)
    return [('fur', fuse(b, .032, 170)), ('face', tri([ball(.1, (.6, 1, 1), (.14, 0, .72), 0, 1, 0, 1)]))]
def capybara(): # 1.2 m: a barrel, a square muzzle, short legs
    b = [ball(.32, (1.6, .85, .95), (-.05, 0, .62), .06, 2), ball(.2, (1.2, .85, 1), (.56, 0, .8)), box(.24, .24, .24, (.78, 0, .78)), tube((.3, 0, .7), (.55, 0, .8), .22, .18, 8)] + [tube((x, s * .16, .45), (x + .02, s * .16, 0), .09, .06, 6) for x in (-.38, .3) for s in (-1, 1)] + [ball(.05, (.6, 1, 1), (.45, s * .14, 1), 0, 1, 0, 1) for s in (-1, 1)]
    return [('fur', fuse(b, .045, 150)), ('dark', tri([box(.05, .16, .08, (.91, 0, .84))]))]
def bird(kind): # perched, 0.6 m: 0 macaw (long tail), 1 toucan (big beak)
    b = [ball(.13, (1, .85, 1.55), (0, 0, .26), 0, 1, 0, 2), ball(.09, (1, .9, 1), (.05, 0, .5), 0, 1, 0, 2), tube((0, 0, .35), (.04, 0, .5), .09, .07, 6)]
    if kind: return [('dark', fuse(b, .03, 60)), ('white', tri([ball(.085, (.7, .9, .9), (.08, 0, .44), 0, 1, 0, 1)])), ('beak', tri([tube((.1, 0, .5), (.3, 0, .52), .06, .045, 5), tube((.3, 0, .52), (.42, 0, .45), .045, .012, 5)])), ('dark', tri([box(.05, .1, .26, (-.12, 0, .03))]))]
    return [('plume', fuse(b, .03, 60)), ('beak', tri([tube((.11, 0, .52), (.19, 0, .45), .045, .01, 5)])), ('tail', tri([tube((-.05, 0, .16), (-.2, 0, -.5), .06, .02, 4), box(.16, .27, .24, (-.05, 0, .2))]))]

# ---------- the expedition ----------
def folk(pose, extra=()): # an explorer, 1.75 m, front to +X, in a wide hat (kit person with fewer faces), a rucksack
    P = {}; [P.setdefault(z, []).append(o) for z, o in person(pose)]; n = {'pantalon': 56, 'chemise': 84, 'peau': 70, 'noir': 24, 'chaume': 60}; z1 = -.36 if pose == 1 else 0
    return [(z, thin(o, n[z])) for z, l in P.items() for o in l] + ([] if pose == 1 else [('sac', bevel(box(.22, .34, .46, (-.27, 0, 1.25 + z1)), .05))]) + list(extra)
def theodolite(): # on its tripod, 1.55 m, telescope along X
    return [('sac', tri([tube((math.cos(a) * .42, math.sin(a) * .42, -.05), (math.cos(a) * .06, math.sin(a) * .06, 1.22), .025, .03, 4) for a in (.5, 2.6, 4.7)])), ('gold', tri([tube((0, 0, 1.2), (0, 0, 1.28), .11, .11, 8), box(.06, .2, .2, (0, 0, 1.38)), tube((-.2, 0, 1.45), (.22, 0, 1.45), .045, .06, 7)]))]
def jeep(): # expedition 4x4, 4 m, nose to +X: open bay with crates under a tarpaulin, spare wheel on the bonnet, folded windscreen frame
    body = bevel(join([box(3.7, 1.5, .5, (0, 0, .85)), box(1.35, 1.36, .28, (1.18, 0, 1.2)), box(1.75, .1, .4, (-.95, .7, 1.25)), box(1.75, .1, .4, (-.95, -.7, 1.25)), box(.1, 1.5, .4, (-1.82, 0, 1.25)), box(.1, 1.5, .3, (.42, 0, 1.2))]), .06)
    dark = [wheel(x, s * .72, .42, .42, .26, 10) for x in (1.2, -1.15) for s in (-1, 1)] + [tube((1.15, 0, 1.33), (1.15, 0, 1.52), .36, .36, 10), box(.12, 1.7, .2, (1.93, 0, .68)), box(.5, .5, .5, (-.1, .36, 1.3)), box(.5, .5, .5, (-.1, -.36, 1.3)), tube((.3, .36, 1.45), (.18, .36, 1.6), .2, .2, 8)]
    metal = [tube((.45, s * .66, 1.3), (.3, s * .64, 1.95), .035, .035, 4) for s in (-1, 1)] + [tube((.3, -.64, 1.95), (.3, .64, 1.95), .035, .035, 4)] + [tube((1.88, s * .5, .98), (1.95, s * .5, .98), .13, .13, 8) for s in (-1, 1)] + [wheel(x, s * .84, .42, .18, .06, 7) for x in (1.2, -1.15) for s in (-1, 1)]
    return [('paint', body), ('dark', tri(dark)), ('metal', tri(metal)), ('cloth', bevel(join([box(1.45, 1.25, .75, (-1.05, 0, 1.55))]), .14)), ('sac', tri([box(.5, .4, .4, (-.5, .3, 2.05)), tube((-1.6, -.45, 2.0), (-.5, -.45, 2.0), .13, .13, 6)]))]
def seaplane(): # wreck of a high-wing floatplane, 9 m, nose to +X, one wing torn and hanging, tail broken upwards; origin at the water line
    ST = [(4.3, .5, 1.75, .5), (3.4, .72, 1.75, .74), (1.6, .78, 1.85, .88), (-.4, .72, 1.9, .82), (-2.2, .5, 2.05, .55)]; T2 = [(-2.3, .48, 2.1, .52), (-4.2, .28, 2.75, .3), (-5.3, .1, 3.2, .14)]
    def hull(st):
        bm = bmesh.new(); L = [[bm.verts.new((x, math.cos(a) * w, z + math.sin(a) * h)) for a in [i * math.pi / 4 + .39 for i in range(8)]] for x, w, z, h in st]
        for p, q in zip(L, L[1:]): [bm.faces.new((p[i], p[(i + 1) % 8], q[(i + 1) % 8], q[i])) for i in range(8)]
        bm.faces.new(L[0]); bm.faces.new(L[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
    def plank(P, h): # a flat wing: corners (x, y, z), thickness h
        bm = bmesh.new(); a = [bm.verts.new(p) for p in P]; b = [bm.verts.new((p[0], p[1], p[2] + h)) for p in P]; bm.faces.new(a); bm.faces.new(b); n = len(P); [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
    paint = [hull(ST), hull(T2), plank([(2.3, -.3, 2.75), (2.2, 6.4, 3.05), (.9, 6.4, 3.05), (.5, -.3, 2.75)], .2), plank([(2.3, -.3, 2.75), (2.2, -2.6, 2.5), (1.4, -3.1, 2.4), (.5, -2.4, 2.45), (.5, -.3, 2.75)], .2), plank([(2.6, -3, 1.7), (3.4, -6.4, -.3), (2.2, -6.8, -.3), (1, -3.3, 1.6)], .18), plank([(-4.6, -1.9, 2.95), (-4.4, 1.9, 2.95), (-5.3, 1.7, 3.05), (-5.4, -1.7, 3.05)], .1)]
    red = [box(1.2, .1, 1.9, (-5.2, 0, 3.95)), plank([(2.26, 5.4, 3.22), (2.24, 6.42, 3.27), (.88, 6.42, 3.27), (.84, 5.4, 3.22)], .03), tube((4.25, 0, 1.75), (4.42, 0, 1.75), .52, .52, 9)]
    floats = [t for s in (-1, 1) for t in chain([(3.6, s * 1.25, .3), (2.8, s * 1.25, .12), (-1.6, s * 1.25, .1), (-2.6, s * 1.25, .35)], [.1, .42, .4, .1], 7)]; struts = [tube((x, s * .5, 1.3), (x, s * 1.2, .3), .06, .06, 4) for x in (2.3, 0) for s in (-1, 1)] + [tube((1.4, .7, 1.7), (1.5, 3.6, 2.9), .06, .06, 4)]
    dark = [box(1.1, 1.3, .5, (2.6, 0, 2.45)), tube((4.42, 0, 1.75), (4.75, 0, 1.75), .16, .06, 6), box(.08, .24, 2.3, (4.62, 0, 1.9)), box(.08, 1.2, .2, (4.62, .6, 1.4))] + [box(.5, 1.52, .36, (x, 0, 2.15)) for x in (1.5, .7)]
    return [('paint', tri(paint)), ('trim', tri(red)), ('metal', tri(floats + struts)), ('dark', tri(dark))]

SETS = {'head': head(), 'idol': idol(), 'guardian': guardian(), 'north': north(), 'mask': mask(), 'roots0': rootwall(3), 'rock0': rock(3, MAIN), 'rock1': rock(5, TALL), 'rock2': rock(8, FLAT), 'cliff0': cliff(4), 'cliff1': cliff(9),
    'jaguar': jaguar(), 'monkey': monkey(), 'capybara': capybara(), 'macaw': bird(0), 'toucan': bird(1), 'folk0': folk(0), 'folk1': folk(1), 'folk2': folk(2), 'theodolite': theodolite(), 'jeep': jeep(), 'seaplane': seaplane()}
export(SETS, 'chapada')
