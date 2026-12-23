# The organic shapes of "terre", modelled by script: trees and rows of the Provence hills, stones, borie, mill, fountain, spectators, rally cars and vans, television helicopter. The ochre cliffs are built in code (shapes-terre-ocres.js).
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/terre.py -- src/maps/terre/shapes-terre-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def thin(bm, ratio): return bake(obj(bm), ('DECIMATE', dict(ratio=ratio)))
def low(o, tris): n = len(o.data.polygons); return bake(o, ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=min(1, tris / max(n, 1)))))
def pine(seed, h, lobes, fine, bark, lean=.5): # umbrella pine: a bare leaning trunk that opens in a fan, each branch ends under a flat cushion; the cushions touch and make the parasol
    rnd = random.Random(seed); a = rnd.uniform(0, 6.28); lx, ly = math.cos(a) * lean, math.sin(a) * lean; mid = (lx * 1.1, ly * 1.1, h * .38); fork = (lx * .7, ly * .7, h * .62)
    wood = [tube((0, 0, -.7), mid, .36, .27, 7), tube(mid, fork, .27, .23, 7)]
    for r, at in lobes: wood.append(tube(fork, (at[0] * .8, at[1] * .8, at[2] - r * .12), .17, .09, 5))
    leaf = [thin(ball(r, (1.18, 1.12, .44), at, .3, 1.3, seed + i * 5), fine) for i, (r, at) in enumerate(lobes)]
    for o in leaf: # the underside of a parasol is flat
        for v in o.data.vertices: v.co.z = max(v.co.z, min(at[2] for _, at in lobes) - .55)
    return [('tronc', low(obj(join(wood)) if bark < 40 else fuse(wood, .09, bark), bark))] + [('pin', l) for l in leaf]
def cypress(leafs, trunk=1): # a flame of upright tufts, 11 m
    rnd = random.Random(4); tufts = [ball(1, (.72, .72, 1.5), (0, 0, 2.3), .3, 1.3, 9), ball(1, (.95, .95, 3.2), (0, 0, 4.0), .3, 1.3, 2), ball(1, (.62, .62, 2.5), (.1, 0, 7.6), .3, 1.3, 5), ball(1, (.28, .28, 1.4), (0, .05, 10), .2, 1, 8)]
    for i in range(5): a = i * 1.25 + rnd.uniform(-.3, .3); tufts.append(ball(1, (.42, .42, 1.9), (math.cos(a) * .7, math.sin(a) * .7, 2.8 + i * .8), .2, 1.2, i))
    return [('cypres', fuse(tufts, .17, leafs)), ('tronc', obj(tube((0, 0, -.8), (0, 0, 1.5), .28, .24, 5)))]
def plane_tree(): # platane of the square, 12 m: a thick pale trunk, four big limbs, a wide crown
    lobes = [(2.5, (0, 0, 9.4)), (2.2, (2.6, .6, 7.6)), (2.2, (-2.4, 1.2, 7.8)), (2.1, (.4, -2.7, 7.4)), (1.9, (-.6, 2.7, 7.2)), (1.7, (-2.1, -1.7, 7.0))]
    wood = [tube((0, 0, -.6), (.1, 0, 2.2), .58, .44, 9), tube((.1, 0, 2.1), (0, .1, 4.2), .44, .4, 9)] + [tube((0, .1, 4), (at[0] * .75, at[1] * .75, at[2] - r * .35), .27, .14, 6) for r, at in lobes]
    return [('ecorce', fuse(wood, .1, 130))] + [('platane', thin(ball(r, (1.15, 1.12, .82), at, .35, .9, 3 + i * 5), .11)) for i, (r, at) in enumerate(lobes)]
def bush(k, n): return [('buisson', fuse([ball(.72, (1, 1, .75), (0, 0, .34), .4, 1.6, k), ball(.5, (1, 1, .85), (.55, .2, .26), .4, 1.6, k + 1), ball(.46, (1, 1, .9), (-.4, -.45, .26), .4, 1.6, k + 2)], .09, n))]
def vine(): # 3.6 m of a trellised row along Y (Z in the game): stakes, gnarled stocks, a lumpy hedge of leaves with a few shoots
    leaf = [ball(.42, (.62, 1.25, .8), (random.uniform(-.05, .05), y, 1.02 + random.uniform(-.06, .1)), .4, 2, i) for i, y in enumerate((-1.4, -.7, 0, .7, 1.4))] + [ball(.2, (.6, .7, 1.3), (0, y, 1.42), .3, 2, i) for i, y in enumerate((-1.1, .35, 1.2))]
    return [('vigne', fuse(leaf, .09, 66)), ('tronc', obj(join([tube((0, y, -.4), (.03, y + .08, .8), .06, .04, 4) for y in (-1.2, 0, 1.2)] + [box(.07, .07, 1.9, (0, 1.75, .6))])))]
def lavender(): # 3.6 m of a row along Y: low round clumps, a crown of flower spikes on each
    base = [ball(.44, (1, 1, .7), (0, y, .2), .15, 2, i) for i, y in enumerate((-1.5, -.9, -.3, .3, .9, 1.5))]; bm = []
    for y in (-1.5, -.9, -.3, .3, .9, 1.5):
        for k in range(3): a = k * 2.1 + y * 2.3; d = .26; bm.append(tube((math.cos(a) * d * .7, y + math.sin(a) * d * .7, .36), (math.cos(a) * d * 1.75, y + math.sin(a) * d * 1.5, .84 - d * .25), .17, .04, 3))
    return [('tige', fuse(base, .1, 44)), ('lavande', obj(join(bm)))]

def spectator(pose): # 1.75 m, front towards +X, about 130 triangles: head, shoulders and arms apart at 30 m. 0 arms down, 1 both arms up, 2 taking a photograph, 3 one arm waving, 4 hands on the hips; 5 = the shepherd, his right arm missing (it moves)
    legs = [tube((0, s * .1, .92), (.0, s * .14, .05), .1, .07, 5) for s in (-1, 1)]; shoe = [box(.26, .1, .09, (.04, s * .14, .045)) for s in (-1, 1)]
    top = [tube((0, 0, .86), (0, 0, 1.2), .17, .19, 7), tube((0, 0, 1.2), (0, 0, 1.47), .19, .11, 7)]
    for bm in top: [setattr(v.co, 'y', v.co.y * 1.3) for v in bm.verts]
    A = {0: [((.05, .3, 1.12), (.12, .27, .86)), ((-.02, -.3, 1.12), (.06, -.31, .85))], 1: [((.08, .38, 1.62), (.12, .3, 1.95)), ((.08, -.38, 1.62), (.12, -.3, 1.95))], 2: [((.12, .34, 1.28), (.3, .1, 1.58)), ((.12, -.34, 1.28), (.3, -.1, 1.58))],
         3: [((.08, .4, 1.6), (.1, .42, 1.95)), ((0, -.3, 1.12), (.06, -.3, .85))], 4: [((-.1, .42, 1.18), (.05, .2, .98)), ((-.1, -.42, 1.18), (.05, -.2, .98))], 5: [((0, .3, 1.12), (.14, .3, .92))]}[pose]
    s2 = [(0, .23 if e[1] > 0 else -.23, 1.4) for e, _ in A]; skin = [thin(ball(.125, (.95, .88, 1.15), (.02, 0, 1.62), sub=1), 1), obj(tube((0, 0, 1.42), (.01, 0, 1.55), .055, .055, 5))]
    for s, (e, w) in zip(s2, A): top.append(tube(s, e, .068, .055, 4)); skin.append(obj(tube(e, w, .05, .045, 4)))
    P = [('pantalon', obj(join(legs))), ('chemise', obj(join(top)))] + [('peau', o) for o in skin] + [('noir', obj(join(shoe)))]
    if pose == 2: P.append(('noir', obj(join([box(.12, .16, .11, (.33, 0, 1.6)), tube((.38, 0, 1.6), (.62, 0, 1.6), .05, .06, 6)]))))
    elif pose in (0, 3, 4): P.append(('chapeau', obj(join([tube((.01, 0, 1.7), (.01, 0, 1.82), .135, .1, 6), box(.16, .2, .03, (.13, 0, 1.71))]))))
    if pose == 5: P += [('chapeau', obj(join([tube((.01, 0, 1.69), (.01, 0, 1.72), .27, .27, 8), tube((.01, 0, 1.7), (0, 0, 1.86), .14, .1, 7)]))), ('tronc', obj(tube((.2, .32, 0), (.17, .32, 1.6), .025, .022, 4)))]
    return P
def seated(): # a spectator of the stand, seen from afar: 45 triangles, seated on a 0.45 m step
    top = tube((0, 0, .45), (.02, 0, 1.0), .2, .15, 5); arms = [tube((0, s * .2, .9), (.16, s * .27, .62), .06, .05, 3) for s in (-1, 1)]
    return [('chemise', obj(join([top] + arms))), ('pantalon', obj(box(.5, .34, .17, (.24, 0, .5)))), ('peau', thin(ball(.14, (.95, .9, 1.1), (.03, 0, 1.18), sub=1), .8))]

def distant(up): # the same standing people for the second row, about 50 triangles
    arms = [tube((0, s * .2, 1.4), (.08, s * .3, 1.9) if up and s > 0 else (.05, s * .28, .9), .06, .045, 3) for s in (-1, 1)]
    return [('chemise', obj(join([tube((0, 0, .85), (0, 0, 1.48), .21, .16, 5)] + arms))), ('pantalon', obj(box(.18, .34, .9, (0, 0, .45)))), ('peau', thin(ball(.14, (.95, .9, 1.1), (.02, 0, 1.63), sub=1), .8))]

def prof(P, w0, w1): # an extruded side profile: points (along X, up), half-widths at the sill and at the roof
    bm = bmesh.new(); hi = max(p[1] for p in P); lo = min(p[1] for p in P); S = [[bm.verts.new((x, s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), z)) for x, z in P] for s in (-1, 1)]
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
    bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def dusty(o, z): # the lower part of a body goes to a zone of its own: the dust of the stage
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1)); lowb = bm.copy()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < z], context='FACES'); bmesh.ops.delete(lowb, geom=[f for f in lowb.faces if f.calc_center_median().z >= z], context='FACES')
    return [('coque', bake(obj(bm), ('TRIANGULATE', {}))), ('boue', bake(obj(lowb), ('TRIANGULATE', {})))]
def rolling(xs, half, r, w=.24): return [('noir', obj(join([tube((x, s * (half - w), r), (x, s * half, r), r, r, 9) for x in xs for s in (-1, 1)]))), ('jante', obj(join([tube((x, s * (half - .02), r), (x, s * (half + .02), r), r * .56, r * .5, 5) for x in xs for s in (-1, 1)])))]
def quad(pts): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); return bm
def car(kind): # nose towards +X, 4 m. 0 square hatchback with a rear wing, 1 low coupe with a ducktail, 2 small country hatchback with a roof rack
    B = [[(-1.9, .32), (1.95, .3), (2.0, .55), (1.9, .78), (.9, .95), (-1.92, .98)], [(-2.0, .3), (2.05, .28), (2.1, .48), (1.95, .68), (.8, .86), (-1.6, .9), (-2.02, .8)], [(-1.75, .36), (1.75, .36), (1.8, .6), (1.72, .86), (.85, .98), (-1.8, .98)]][kind]
    K = [[(-1.78, .95), (.95, .95), (.25, 1.4), (-1.55, 1.42)], [(-1.5, .86), (.8, .84), (.15, 1.22), (-.75, 1.22)], [(-1.72, .96), (.85, .96), (.35, 1.5), (-1.55, 1.52)]][kind]; w, wr = [(.84, .66), (.86, .62), (.77, .66)][kind]
    body = bevel(prof(B, w, w - .04), .05); cab = bevel(prof(K, w - .06, wr), .05); h0, h1 = K[0][1], K[2][1]; at = lambda t: (w - .06 + (wr - w + .06) * t) + .012
    def pane(a, b, c, d, s): return quad([(x, s * at((z - h0) / (h1 - h0)), z) for x, z in ((a, h0 + .06), (b, h0 + .06), (c, h1 - .08), (d, h1 - .08))])
    x0, x1, x2, x3 = K[0][0], K[1][0], K[2][0], K[3][0]; m = (x2 + x3) / 2 + .1; f = lambda t, a, b: a + (b - a) * t
    def shield(a, b, e): return quad([(f(.14, a, b) + e, -(w - .14), f(.14, h0, h1)), (f(.14, a, b) + e, w - .14, f(.14, h0, h1)), (f(.86, a, b) + e, wr - .07, f(.86, h0, h1)), (f(.86, a, b) + e, -(wr - .07), f(.86, h0, h1))])
    glass = [g for s in (-1, 1) for g in (pane(m + .05, f(.12, x1, x2) - .12, x2 - .1, m + .05, s), pane(f(.12, x0, x3) + .15, m - .05, m - .05, x3 + .15, s))] + [shield(x1, x2, .03), shield(x0, x3, -.03)]
    nose = B[2][0]; P = dusty(body, .5) + [('coque', cab), ('verre', obj(join(glass)))] + rolling((-1.22, 1.28) if kind < 2 else (-1.15, 1.2), w + .015, .31)
    lamps = [tube((nose - .06, s * y, .66), (nose + .03, s * y, .66), .11, .11, 5) for s in (-1, 1) for y in ((.6, .3) if kind < 2 else (.55,))]; P.append(('phare', obj(join(lamps)))); P.append(('feuArriere', obj(join([box(.05, .3, .13, (B[-1][0] - .02, s * .55, .78)) for s in (-1, 1)]))))
    if kind < 2: P.append(('blanc', obj(join([box(.62, 2 * w + .03, .4, (-.1, 0, .68)), box(.7, .7, .02, (-.6 if kind == 0 else -.3, 0, h1 + .01))])))); P.append(('bande', obj(join([box(.16, 2 * w + .036, .56, (-.6, 0, .66)), box(.16, 2 * w + .036, .56, (.42, 0, .66))])))) # number plates on the doors and the roof, stripes on each side
    if kind == 0: P.append(('coque', bevel(join([box(.36, 1.5, .05, (-1.75, 0, 1.52)), box(.3, .04, .3, (-1.75, .72, 1.4)), box(.3, .04, .3, (-1.75, -.72, 1.4))]), .02)))
    if kind == 2: P.append(('noir', obj(join([box(1.5, .05, .05, (-.6, s * .5, 1.6)) for s in (-1, 1)] + [box(.05, 1.1, .05, (x, 0, 1.6)) for x in (-1.2, 0)])))); P.append(('caisse', bevel(box(.9, .8, .3, (-.6, 0, 1.76)), .04)))
    return P
def van(): # service van, 5.4 m, nose towards +X, rear doors, roof rack with spare wheels
    body = bevel(prof([(-2.7, .4), (2.55, .4), (2.68, .75), (2.5, 1.2), (1.75, 2.15), (1.4, 2.35), (-2.7, 2.4)], .98, .86), .07); half = lambda z: .98 - .12 * (z - .4) / 2 + .012
    glass = [quad([(x, s * half(z), z) for x, z in ((.95, 1.3), (2.15, 1.3), (1.6, 2.05), (.95, 2.05))]) for s in (-1, 1)] + [quad([(2.42, -.8, 1.35), (2.42, .8, 1.35), (1.88, .72, 2.05), (1.88, -.72, 2.05)])] + [box(.03, .6, .55, (-2.71, s * .36, 1.75)) for s in (-1, 1)]
    return dusty(body, .72) + [('verre', obj(join(glass)))] + rolling((-1.7, 1.75), .99, .36) + [('noir', obj(join([box(3, .06, .06, (-.9, s * .7, 2.52)) for s in (-1, 1)] + [box(.06, 1.5, .06, (x, 0, 2.52)) for x in (-2.2, -.9, .4)] + [tube((x, y, 2.56), (x, y, 2.76), .31, .31, 7) for x, y in ((-1.9, .3), (-1.2, -.3), (-.3, .25))]))), ('phare', obj(join([box(.06, .24, .2, (2.66, s * .68, .85)) for s in (-1, 1)]))), ('bande', obj(box(3.2, 1.96, .22, (-.8, 0, 1.02))))]
def truck(): # assistance truck, 8.4 m: cab, box body with an open side awning (towards +Y), wheels
    cab = bevel(prof([(2.3, .7), (4.15, .7), (4.2, 1.5), (3.95, 2.75), (2.3, 2.85)], 1.15, 1.08), .08); cargo = bevel(box(6.2, 2.4, 2.5, (-1.1, 0, 2.2)), .06)
    return [('coque', cab), ('blanc', cargo), ('verre', obj(join([quad([(4.2, -.95, 1.65), (4.2, .95, 1.65), (4.0, .9, 2.55), (4.0, -.9, 2.55)])] + [box(.8, 2.3, .7, (3.35, 0, 2.05))]))), ('bande', obj(box(6.24, 2.44, .5, (-1.1, 0, 1.6)))), ('boue', obj(box(7.6, 2, .35, (-.1, 0, .78)))), ('phare', obj(join([box(.06, .3, .2, (4.2, s * .8, .95)) for s in (-1, 1)])))] + rolling((-3.2, -2.1, 3.1), 1.18, .48, .32)
def helicopter(): # light television helicopter, 9 m, nose towards +X, origin at the centre of the cabin (the main rotor is apart)
    body = fuse([ball(1.15, (1.35, .82, .95), (.35, 0, 0), sub=3), ball(.8, (1.4, .8, .8), (-1, 0, .25), sub=3), tube((-1.4, 0, .35), (-6.6, 0, .75), .42, .16, 9), ball(.5, (1.8, .8, .7), (-.5, 0, 1.0), sub=2)], .1, 300)
    glass = [ball(1.12, (1.2, .84, .86), (.72, 0, .1), sub=2)]; g = join(glass); bmesh.ops.bisect_plane(g, geom=g.verts[:] + g.edges[:] + g.faces[:], plane_co=(.35, 0, 0), plane_no=(-1, 0, .25), clear_outer=True); bmesh.ops.bisect_plane(g, geom=g.verts[:] + g.edges[:] + g.faces[:], plane_co=(0, 0, -.35), plane_no=(0, 0, -1), clear_outer=True)
    tail = bevel(join([prof([(-7.3, 1.9), (-6.7, 1.9), (-6.1, .7), (-6.7, .5)], .05, .05), box(.5, 1.9, .06, (-5.6, 0, .72))]), .02)
    legs = [t for s in (-1, 1) for t in ([tube((1.6, s * 1.0, -1.55), (-1.5, s * 1.0, -1.55), .06, .06, 5), tube((1.6, s, -1.55), (2.0, s, -1.3), .06, .05, 5)] + [tube((x, s * .5, -.7), (x, s * 1.0, -1.55), .05, .05, 4) for x in (.9, -.8)])]
    return [('coque', body), ('blanc', tail), ('verre', bake(obj(g), ('TRIANGULATE', {}))), ('noir', obj(join(legs + [tube((-.3, 0, 1.2), (-.3, 0, 1.75), .12, .1, 6), box(.04, .12, 1.5, (-6.95, .14, 1.1)), box(.04, .12, 1.5, (-6.95, .16, 1.1), 0)] + [ball(.24, (1, 1, 1), (1.5, 0, -1.05), sub=1)])))]
def sheep(): # muzzle towards +X
    wool = fuse([ball(.36, (1.5, .95, .95), (0, 0, .74), .2, 4, 1, 3), ball(.24, (1, .9, 1), (.42, 0, .9), .2, 4, 2, 2)], .06, 90); head = [tube((.5, 0, 1.0), (.8, 0, .86), .13, .08, 6), box(.08, .42, .07, (.55, 0, 1.03))]
    return [('laine', wool), ('noir', obj(join(head + [tube((x, s * .16, .5), (x, s * .16, 0), .05, .04, 4) for x in (-.32, .3) for s in (-1, 1)])))]
def bale(): # round straw bale lying down, 1.4 m, axis along Y: edges rolled in, sides slightly sunk
    bm = bmesh.new(); R = []
    for y, r in ((-.55, .3), (-.62, .58), (-.52, .7), (.52, .7), (.62, .58), (.55, .3)): R.append([bm.verts.new((math.cos(a) * r, y, .7 + math.sin(a) * r)) for a in [k * math.pi / 5 for k in range(10)]])
    for a, b in zip(R, R[1:]):
        for i in range(10): j = (i + 1) % 10; bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(R[0]); bm.faces.new(list(reversed(R[-1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return [('paille', bake(obj(bm), ('TRIANGULATE', {})))]
def rings(R, n, amp, seed, top=True): # a tower of rings (radius, height), uneven like dry stone
    rnd = random.Random(seed); bm = bmesh.new(); L = [[bm.verts.new((math.cos(k * 6.2832 / n) * r * (1 + rnd.uniform(-amp, amp)), math.sin(k * 6.2832 / n) * r * (1 + rnd.uniform(-amp, amp)), z + rnd.uniform(-amp, amp) * 1.2)) for k in range(n)] for r, z in R]
    for a, b in zip(L, L[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    if top: bm.faces.new(L[-1])
    return bm, L
def borie(): # shepherds' hut of dry stone, 5 m: a corbelled dome on a low drum, a stepped ledge, the door towards +X
    bm, _ = rings([(2.6, -1), (2.5, 1.5), (2.7, 1.62), (2.35, 1.75), (2.1, 2.5), (1.55, 3.3), (.85, 3.95), (.3, 4.2)], 11, .035, 3); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return [('seche', bake(obj(bm), ('TRIANGULATE', {}))), ('noir', obj(box(.5, .95, 1.75, (2.35, 0, .85)))), ('claire', obj(join([box(.7, 1.6, .28, (2.45, 0, 1.85)), box(.6, .34, 1.8, (2.42, .62, .8)), box(.6, .34, 1.8, (2.42, -.62, .8)), box(.5, .5, .4, (-.1, 0, 4.25))])))]
def mill(): # ruined windmill, tower of 9 m, its crown fallen on one side, door and window with dressed frames towards +X; the sails are in shapes-terre.js (millRuin)
    bm, L = rings([(3.9, -1), (3.8, .5), (3.55, 3), (3.35, 5.6), (3.2, 8.2), (3.15, 9.1)], 14, .012, 5, False)
    for k, v in enumerate(L[-1]): a = k * 6.2832 / 14; v.co.z += [-1.9, -1.2, -.5, .1, .3, 0, -.4, -.1, .35, .1, -.6, -1.4, -2.3, -2.6][k]; # the breach
    for k, v in enumerate(L[-2]): v.co.z = min(v.co.z, L[-1][k].co.z - .5)
    o = bake(obj(bm), ('SOLIDIFY', dict(thickness=.5, offset=0)), ('TRIANGULATE', {}))
    return [('seche', o), ('noir', obj(join([box(.5, 1.2, 2.3, (3.55, 0, 1.15)), box(.5, .7, .9, (3.2, .1, 5.6))]))), ('claire', bevel(join([box(.6, .32, 2.4, (3.62, s * .76, 1.2)) for s in (-1, 1)] + [box(.65, 1.9, .34, (3.6, 0, 2.5)), box(.5, 1.05, .22, (3.28, .1, 6.15)), box(.55, 1.05, .2, (3.32, .1, 5.05))] + [box(1.3, 1, .8, (5, 2.4, .25), .5), box(.9, .8, .6, (4.3, -2.8, .2), 1.1), box(.6, .7, .5, (5.6, 1.1, .15), .2)]), .06))]
def fountain(): # the fountain of the square: an octagonal basin, a carved column with a mossy bowl, four spouts
    basin, _ = rings([(2.3, -.4), (2.3, .12), (2.05, .2), (2.05, .72), (2.2, .78), (2.2, .92), (1.85, .92), (1.85, .5)], 8, 0, 1, False); bmesh.ops.recalc_face_normals(basin, faces=basin.faces); water, _ = rings([(1.88, .7), (1.87, .72)], 8, 0, 1)
    col, _ = rings([(.5, .4), (.42, .9), (.3, 1.1), (.3, 1.9), (.55, 2.1), (.62, 2.35), (.3, 2.5), (.22, 3.0), (.34, 3.2), (.12, 3.6)], 8, 0, 1)
    return [('claire', bake(obj(basin), ('TRIANGULATE', {}))), ('claire', bake(obj(col), ('TRIANGULATE', {}))), ('eau', bake(obj(water), ('TRIANGULATE', {}))), ('jet', obj(join([tube((math.cos(a) * .3, math.sin(a) * .3, 1.55), (math.cos(a) * 1.0, math.sin(a) * 1.0, .72), .035, .06, 4) for a in (0, 1.57, 3.14, 4.71)]))), ('mousse', thin(ball(.6, (1, 1, .28), (0, 0, 2.42), .25, 3, 4, 2), .3))]
def tent(): # service marquee 6 x 6 m: a peaked roof with a valance, posts, a back wall (towards -Y)
    bm = bmesh.new(); L = [[bm.verts.new((x * r, y * r, z)) for x, y in ((1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1))] for r, z in ((3.1, 2.35), (3.1, 2.7), (1.6, 3.35), (.25, 4.5), (.05, 4.8))]
    for a, b in zip(L, L[1:]):
        for i in range(8): j = (i + 1) % 8; bm.faces.new((a[i], a[j], b[j], b[i]))
    return [('coque', bake(obj(bm), ('SOLIDIFY', dict(thickness=.05)), ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=.7)))), ('blanc', obj(join([box(5.9, .05, 2.4, (0, -2.98, 1.2)), box(.05, 2.6, 2.4, (-2.98, -1.6, 1.2))]))), ('jante', obj(join([box(.1, .1, 2.6, (a * 2.95, b * 2.95, 1.3)) for a in (-1, 1) for b in (-1, 1)])))]

def boulder(k, blocks, tris): # rounded sandstone boulders, one main and its fallen pieces, large facets, fitted into 1 x 1 x 1
    o = low(obj(join([ball(r, s, at, .55, 1.1, k + i * 9, 3) for i, (r, s, at) in enumerate(blocks)])), tris); V = o.data.vertices; lo = [min(v.co[i] for v in V) for i in range(3)]; hi = [max(v.co[i] for v in V) for i in range(3)]
    for v in V: v.co = Vector(((v.co.x - lo[0]) / (hi[0] - lo[0]) - .5, (v.co.y - lo[1]) / (hi[1] - lo[1]) - .5, max(-.05, v.co.z / hi[2])))
    return [('gres', o)]
P0 = [(1.9, (0, .2, 8.1)), (1.7, (1.9, .7, 7.5)), (1.65, (-1.8, .8, 7.5)), (1.6, (.4, -1.9, 7.4)), (1.3, (-1.3, -1.4, 7.3))]; P1 = [(1.8, (.5, 0, 6.9)), (1.6, (-1.5, .9, 6.3)), (1.45, (.2, -1.8, 6.2)), (1.3, (2.2, .9, 6.1))]
L0 = [(1.6, (0, 0, 3.9)), (1.2, (1.5, .2, 3.2)), (1.2, (-1.4, .5, 3.2)), (1.05, (.1, -1.4, 3.0))]
def soft(P, z): return [(z if a == 'leaf' else a, o) for a, o in P]
SETS = {'pin0': pine(2, 8.4, P0, .1, 90), 'pin1': pine(6, 7, P1, .1, 80, .9), 'pin2': pine(2, 8.4, [P0[0], P0[1], P0[2], P0[3]], .035, 30), 'cypres0': cypress(110), 'cypres1': cypress(30), 'olivier0': soft(olive(1, L0, .1, 80), 'olivier'), 'olivier1': soft(olive(1, L0, .035, 16), 'olivier'), 'platane': plane_tree(),
    'buisson0': bush(1, 50), 'buisson1': bush(6, 26), 'vigne': vine(), 'lavande': lavender(), 'rock0': boulder(3, [(1, (1.3, 1, .9), (0, 0, .3)), (.5, (1.2, 1, .9), (1.25, -.6, .1))], 90), 'rock1': boulder(12, [(1, (.9, 1.1, 1.2), (0, 0, .4)), (.6, (1, .9, 1), (.8, .8, .1))], 90), 'stone': boulder(5, [(1, (1.3, 1, .8), (0, 0, .3))], 28),
    **{'gens%d' % i: spectator(i) for i in range(6)}, 'loin0': distant(0), 'loin1': distant(1), 'assis': seated(), 'auto0': car(0), 'auto1': car(1), 'auto2': car(2), 'fourgon': van(), 'camion': truck(), 'helico': helicopter(), 'mouton': sheep(), 'botte': bale(), 'borie': borie(), 'moulin': mill(), 'fontaine': fountain(), 'barnum': tent()}
export(SETS, 'terre')
