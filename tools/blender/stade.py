# The sculpted objects of "stade" (Grand Vacarme): show trucks (dog, bull, pickup on a common chassis and wheel), the car-eating robot, the mascot, crushed cars, wheel loader, camera crane, dirt mounds, foam hand, spectators, crew and band.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/stade.py -- src/maps/stade/shapes-stade-blender.js
# Fronts towards +X, metres, origin on the ground. The zones only carry a tint: the game bakes them into one painted material (painted in shapes-stade-sculpt.js).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils import Euler
V = Vector

def tri(bms): return obj(join(bms))
def chain(pts, radii, n=7): return [tube(a, b, r0, r1, n) for a, b, r0, r1 in zip(pts, pts[1:], radii, radii[1:])]
def block(w, d, h, at, top=(1, 1), rot=(0, 0, 0), shift=0): # tapered box: `top` = scale of its upper face, `shift` = how far that face slides along x, turned by `rot`
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); e = Euler(rot)
    for v in bm.verts: up = v.co.z > 0; k = top if up else (1, 1); p = V((v.co.x * w * k[0] + (shift if up else 0), v.co.y * d * k[1], v.co.z * h)); p.rotate(e); v.co = p + V(at)
    return bm
def prof(P, w0, w1): # side outline P (x, z) extruded across, half width w0 at the bottom, w1 at the top
    bm = bmesh.new(); hi = max(p[1] for p in P); lo = min(p[1] for p in P); S = [[bm.verts.new((x, s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), z)) for x, z in P] for s in (-1, 1)]
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
    bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm

# ---- show trucks: 1.7 m wheels at x = +-1.75, y = +-1.45; bodies start at z = 2.1
def mt_wheel(): # one wheel, axle along Y, centre at the origin: a tread of 11 lugs, a dished rim
    n = 22; bm = bmesh.new(); ring = lambda y, rs: [bm.verts.new((math.cos(i * math.tau / n) * rs[i % 2], y, math.sin(i * math.tau / n) * rs[i % 2])) for i in range(n)]
    A, B, C2, D = ring(-.52, (.72, .66)), ring(-.4, (.86, .76)), ring(.4, (.76, .86)), ring(.52, (.66, .72))
    for P, Q in ((A, B), (B, C2), (C2, D)):
        for i in range(n): j = (i + 1) % n; bm.faces.new((P[i], P[j], Q[j], Q[i]))
    bm.faces.new(A); bm.faces.new(list(reversed(D))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return [('pneu', bake(obj(bm), ('TRIANGULATE', {}))), ('jante', tri([tube((0, s * .5, 0), (0, s * .56, 0), .42, .36, 9) for s in (-1, 1)])), ('noir', tri([tube((0, s * .55, 0), (0, s * .6, 0), .15, .12, 6) for s in (-1, 1)]))]
def mt_chassis(): # tube frame, axles, four long dampers, engine and blower standing out of the bonnet line
    rails = [tube((-2.3, s * .5, 1.75), (2.3, s * .5, 1.75), .1, .1, 5) for s in (-1, 1)] + [tube((x, -.5, 1.75), (x, .5, 1.75), .09, .09, 5) for x in (-2.3, 0, 2.3)] + [tube((x, s * .5, 1.75), (x * .4, s * .55, 2.3), .08, .08, 5) for x in (-2, 2) for s in (-1, 1)]
    axle = [tube((x, -1, .87), (x, 1, .87), .16, .16, 6) for x in (-1.75, 1.75)] + [ball(.32, (1, 1, 1), (x, 0, .87), sub=1) for x in (-1.75, 1.75)]
    damp = [tube((x, s * .95, .95), (x * .72, s * .62, 2.1), .11, .11, 5) for x in (-1.75, 1.75) for s in (-1, 1)]
    return [('rouge', tri(rails)), ('acier', tri(axle)), ('jaune', tri(damp)), ('noir', tri([box(1.6, .8, .5, (0, 0, 1.75))]))]
def mt_dog(): # a mastiff on wheels: the bonnet is its muzzle, the cab its skull
    hull = [block(4.7, 2.2, .95, (-.15, 0, 2.6), (.96, .94)), ball(1.12, (1.25, .98, .82), (-.35, 0, 3.55)), block(1.7, 1.75, .95, (1.75, 0, 2.95), (.9, .85)), ball(.6, (.9, .75, .8), (2.35, .48, 2.75)), ball(.6, (.9, .75, .8), (2.35, -.48, 2.75)), ball(.55, (1, 1.5, .7), (-2.2, 0, 3.0))]
    ears = [t for s in (-1, 1) for t in (block(.75, .18, 1.0, (-.35, s * 1.15, 3.85), (.8, 1), (s * .45, .1, 0)), tube((-2.4, 0, 3.2), (-3.0, 0, 4.1), .17, .06, 5))][:3]
    mask = [ball(.62, (.75, .95, .62), (2.6, 0, 3.0), sub=2), box(1.2, 1.5, .22, (1.9, 0, 2.2))]
    nose = [ball(.3, (.8, 1.25, .75), (3.02, 0, 3.3), sub=1)] + [ball(.13, (.5, 1, 1), (1.02, s * .5, 3.86), sub=1) for s in (-1, 1)] + [box(.5, .1, .5, (-.6, s * 1.06, 3.65)) for s in (-1, 1)] + [block(.1, 1.3, .42, (.82, 0, 4.2), (1, .8), (0, -.6, 0))]
    white = [tube((2.35 + .2 * i, s * (.62 - .14 * i), 2.75), (2.4 + .2 * i, s * (.62 - .14 * i), 2.35), .12, .02, 4) for i in range(3) for s in (-1, 1)] + [ball(.25, (.6, 1, 1), (.88, s * .5, 3.85), sub=1) for s in (-1, 1)]
    spikes = [tube((-1.35, math.cos(a) * 1.05, 3.0 + math.sin(a) * 1.15), (-1.4, math.cos(a) * 1.42, 3.0 + math.sin(a) * 1.5), .13, .01, 4) for a in [i * math.pi / 6 for i in range(7)]]
    return [('fauve', fuse(hull, .09, 300)), ('brun', tri(ears + mask)), ('noir', tri(nose)), ('blanc', tri(white)), ('acier', tri(spikes)), ('rouge', tri([block(.35, 2.35, 2.1, (-1.4, 0, 3.0), (1, .8))])), ('lueur', tri([box(.08, .3, .2, (2.62, s * .85, 2.35)) for s in (-1, 1)]))]
def mt_bull(): # a bull: horns on the cab, ring in the nose
    hull = [block(4.6, 2.15, 1.0, (-.2, 0, 2.65), (.98, .92)), ball(1.15, (1.2, .98, .85), (-.7, 0, 3.6)), block(1.9, 1.45, 1.15, (1.55, 0, 3.05), (.82, .8), (0, .16, 0)), ball(.62, (.75, 1.05, .7), (2.5, 0, 2.75)), ball(.7, (1.2, 1.2, .7), (-1.3, 0, 4.1))]
    horns = [t for s in (-1, 1) for t in chain([(-.1, s * .7, 4.2), (.1, s * 1.5, 4.4), (.55, s * 1.95, 4.85), (1.15, s * 1.85, 5.35)], [.27, .23, .16, .02], 6)]
    dark = [ball(.14, (.6, 1, .8), (2.92, s * .28, 2.85), sub=1) for s in (-1, 1)] + [block(.1, 1.4, .45, (.62, 0, 4.15), (1, .8), (0, -.6, 0))] + [box(.6, .1, .45, (-.7, s * 1.1, 3.75)) for s in (-1, 1)] + [tube((-2.4, 0, 3.0), (-3.1, 0, 3.5), .08, .06, 4), ball(.2, (1.4, 1, 1), (-3.2, 0, 3.55), sub=1)]
    ring = [tube((2.92 + .1 * math.cos(a), math.sin(a) * .26, 2.45 + .22 * math.cos(a)), (2.92 + .1 * math.cos(b), math.sin(b) * .26, 2.45 + .22 * math.cos(b)), .055, .055, 4) for a, b in [(i * math.tau / 7, (i + 1) * math.tau / 7) for i in range(7)]]
    red = [box(1.8, 2.24, .3, (-.9, 0, 2.62)), block(.6, .5, .5, (1.0, 0, 3.75), (.4, .4))]
    return [('charbon', fuse(hull, .09, 300)), ('ivoire', tri(horns)), ('noir', tri(dark)), ('dore', tri(ring)), ('rouge', tri(red)), ('feu', tri([ball(.17, (.6, 1.3, .7), (1.55, s * .62, 3.72), sub=1) for s in (-1, 1)]))]
def mt_pick(): # classic pickup, painted flames on the sides, roll bar and lamps
    body = [prof([(-2.6, 2.15), (2.45, 2.15), (2.6, 2.4), (2.55, 3.0), (.95, 3.25), (-2.6, 3.25)], 1.12, 1.05)]; cab = [prof([(-.95, 3.2), (.95, 3.2), (.45, 4.15), (-.75, 4.2)], 1.04, .82)]
    glass = [prof([(-.6, 3.32), (.72, 3.32), (.36, 4.0), (-.55, 4.02)], 1.07, .9), prof([(.6, 3.3), (1.0, 3.3), (.52, 4.05), (.3, 4.05)], .85, .7)]
    bar = [tube((-1.15, s * .85, 3.2), (-1.15, s * .8, 4.5), .08, .08, 5) for s in (-1, 1)] + [tube((-1.15, -.85, 4.5), (-1.15, .85, 4.5), .08, .08, 5)] + [tube((-1.0, s * 1.0, 3.2), (-1.3, s * 1.05, 4.9), .11, .13, 6) for s in (-1, 1)]
    fl = []
    for s in (-1, 1):
        for x, z, l in ((1.2, 2.45, 2.0), (1.0, 2.75, 2.6), (1.3, 3.02, 1.7)): bm = bmesh.new(); q = [bm.verts.new(p) for p in ((x + 1.2, s * 1.13, z - .16), (x + 1.2, s * 1.11, z + .16), (x - l, s * 1.13, z + .1))]; bm.faces.new(q if s < 0 else list(reversed(q))); fl.append(bm)
    return [('coque', bake(obj(join(body + cab)), ('BEVEL', dict(width=.07, segments=1, limit_method='ANGLE', angle_limit=.6)), ('TRIANGULATE', {}))), ('noir', tri(glass + [box(.12, 1.7, .5, (2.58, 0, 2.6)), box(1.5, 1.7, .1, (-1.85, 0, 3.27))])), ('acier', tri(bar + [box(.7, .7, .5, (1.6, 0, 3.4)), box(.4, .9, .25, (1.6, 0, 3.72))])), ('orange', tri(fl)), ('lueur', tri([box(.12, .24, .24, (-1.02, y, 4.62)) for y in (-.6, -.2, .2, .6)] + [box(.06, .3, .22, (2.62, s * .85, 2.85)) for s in (-1, 1)]))]

# ---- the car-eating robot, 13 m, on a tracked base, jaws open on a wreck
def dino():
    base = [t for s in (-1, 1) for t in (prof([(-4.6, .6), (-3.9, 0), (3.9, 0), (4.6, .6), (4.2, 1.6), (-4.2, 1.6)], .75, .75),)]
    for i, s in enumerate((-1, 1)): bmesh.ops.translate(base[i], verts=base[i].verts, vec=(0, s * 2.5, 0))
    steel = [block(5.6, 3.6, 1.1, (0, 0, 1.75), (.9, .9)), block(2.9, 3.0, 2.6, (-.5, 0, 3.5), (.9, 1.1), (0, -.12, 0)), tube((.1, 0, 4.6), (1.1, 0, 8.6), 1.05, 1.15, 8), tube((1.0, 0, 8.4), (2.2, 0, 10.6), .8, .7, 8)]
    steel += [t for s in (-1, 1) for t in (tube((1.0, s * 1.9, 7.6), (2.9, s * 2.7, 6.5), .42, .36, 6), tube((2.9, s * 2.7, 6.5), (4.6, s * 2.0, 7.2), .34, .26, 6))]
    steel += chain([(-1.6, 0, 3.4), (-4.2, 0, 2.9), (-6.6, .5, 2.9), (-8.8, 1.3, 3.8)], [1.1, .8, .5, .12], 7)
    armour = [block(2.4, 4.2, 2.2, (.75, 0, 7.6), (.8, .75), (0, .25, 0)), block(2.6, 2.1, 1.1, (2.9, 0, 11.6), (.7, .75), (0, .06, 0)), block(2.7, 1.7, .75, (5.1, 0, 11.35), (.85, .75), (0, .12, 0)), block(3.4, 1.55, .6, (4.3, 0, 9.35), (.9, .9), (0, .3, 0))]
    armour += [t for s in (-1, 1) for t in (block(1.7, 1.2, 1.7, (.7, s * 2.4, 8.1), (.6, .6), (s * -.25, 0, 0)), block(2.3, .5, 2.6, (-.4, s * 1.75, 3.6), (.7, 1)))]
    haz = [box(5.2, .12, .5, (0, s * 3.27, .85)) for s in (-1, 1)] + [block(.3, 2.6, .5, (2.05, 0, 6.7), (1, 1), (0, .25, 0))] + [tube((2.6, s * 1.0, 8.9), (2.7, s * 1.0, 11.4), .22, .22, 6) for s in (-1, 1)]
    teeth = [tube((4.0 + i * .5, s * (.72 - i * .02), 11.05 - i * .05), (4.05 + i * .5, s * (.7 - i * .02), 10.45 - i * .05), .17, .01, 4) for i in range(5) for s in (-1, 1)] + [tube((3.6 + i * .55, s * .66, 9.75 - i * .16), (3.6 + i * .55, s * .62, 10.3 - i * .16), .16, .01, 4) for i in range(4) for s in (-1, 1)]
    claws = [tube((4.55, s * 2.0 + d, 7.2 + e), (5.5, s * 1.7 + d * 1.5, 7.25 + e * 2.2), .16, .02, 4) for s in (-1, 1) for d, e in ((-.25, .15), (.25, .15), (0, -.25))]
    spine = [block(1.0 - .1 * abs(i - 2), .22, 1.3 - .16 * abs(i - 2), p, (.15, 1), (0, r, 0)) for i, (p, r) in enumerate([((1.5, 0, 12.4), -.2), ((.9, 0, 10.6), -.75), ((-.5, 0, 8.8), -1.0), ((-1.2, 0, 6.6), -1.2), ((-2.6, 0, 4.4), -.5)])]
    glow = [block(.5, .2, .3, (3.7, s * .85, 12.0), (.6, 1), (0, .3, 0)) for s in (-1, 1)] + [box(.15, 1.5, .5, (2.02, 0, 7.75))]
    return [('acier', tri(steel)), ('rouille', bevel(join(armour), .12)), ('noir', tri(base)), ('jaune', tri(haz)), ('ivoire', tri(teeth + claws)), ('orange', tri(spine)), ('feu', tri(glow))]
def crushed(seed, flat): # a wreck squashed by a truck: body and cab pushed down, sheet metal buckled
    rnd = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=7, y_segments=4, size=.5)
    for v in bm.verts:
        x, y = v.co.x, v.co.y; edge = abs(x) > .49 or abs(y) > .49; h = .62 + (.42 * flat if abs(x + .06) < .25 and abs(y) < .4 else 0) + rnd.uniform(-.13, .13); v.co = V((x * 4.2 + rnd.uniform(-.06, .06), y * 1.8 + rnd.uniform(-.06, .06), h - (.1 if edge else 0)))
    ext = bmesh.ops.extrude_edge_only(bm, edges=[e for e in bm.edges if e.is_boundary])
    for v in [g for g in ext['geom'] if isinstance(g, bmesh.types.BMVert)]: v.co.z = .2; v.co.x *= 1.0 + rnd.uniform(-.02, .05); v.co.y *= 1.0 + rnd.uniform(0, .08)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); d = .55 + .3 * flat
    dark = [box(1.9, 1.66, .16, (-.25, 0, d), rnd.uniform(-.05, .05)), box(4.0, 1.6, .25, (0, 0, .16))] + [tube((x, s * .98, .24), (x + rnd.uniform(-.1, .1), s * .72, .3), .31, .31, 8) for x in (-1.3, 1.35) for s in (-1, 1)]
    return [('coque', bake(obj(bm), ('TRIANGULATE', {}))), ('noir', tri(dark)), ('blanc', tri([box(.08, .32, .18, (2.12, s * .6, .5)) for s in (-1, 1)])), ('rouge', tri([box(.08, .36, .15, (-2.12, s * .6, .5)) for s in (-1, 1)]))]

def mascot(): # the hall's mastiff on two legs, 2 m: cap, jersey, one glove raised
    fur = [ball(.42, (1, 1.05, .95), (0, 0, 1.45)), ball(.2, (1.1, 1.25, .8), (.33, 0, 1.33))] + [t for s in (-1, 1) for t in (tube((0, s * .17, .7), (0, s * .2, .12), .17, .15, 8), ball(.17, (1.35, .95, .6), (.07, s * .2, .08), sub=2))] + [tube((.02, .36, 1.05), (.12, .62, 1.3), .12, .1, 7), tube((.12, .62, 1.3), (.16, .62, 1.62), .1, .1, 7), tube((.02, -.36, 1.05), (.16, -.56, .8), .12, .1, 7), tube((-.35, 0, .6), (-.6, .06, .85), .07, .05, 5)]
    ears = [block(.26, .09, .42, (-.02, s * .43, 1.5), (.7, 1), (s * .35, 0, 0)) for s in (-1, 1)]; dark = [ball(.09, (.8, 1.2, .8), (.55, 0, 1.42), sub=1)] + [ball(.05, (.6, 1, 1), (.41, s * .15, 1.58), sub=1) for s in (-1, 1)] + [box(.05, .3, .035, (.53, 0, 1.24))]
    gloves = [ball(.17, (1, 1, 1.1), (.17, .62, 1.74), sub=2), ball(.17, (1, 1, 1.1), (.2, -.58, .7), sub=2), ball(.09, (.6, 1, 1), (.39, .15, 1.58), sub=1), ball(.09, (.6, 1, 1), (.39, -.15, 1.58), sub=1)]
    return [('fauve', fuse(fur, .045, 330)), ('jaune', tri([ball(.37, (.92, 1.08, 1.05), (0, 0, .92), sub=2), tube((-.04, 0, 1.74), (-.06, 0, 1.95), .37, .24, 9), box(.36, .46, .05, (.38, 0, 1.76))])), ('brun', tri(ears)), ('noir', tri(dark + [box(.06, .34, .3, (.33, 0, .95))])), ('blanc', tri(gloves))]
def loader(): # wheel loader, 7.5 m, bucket forward full of earth
    y = [prof([(-3.4, 1.0), (-.6, 1.0), (-.6, 2.2), (-3.2, 2.0)], .95, .85), block(1.4, 1.5, 1.0, (.5, 0, 1.35))] + [t for s in (-1, 1) for t in (tube((.6, s * .55, 1.9), (2.6, s * .55, 1.0), .16, .16, 4),)]
    cab = [prof([(-1.5, 2.0), (-.1, 2.0), (-.3, 3.3), (-1.4, 3.3)], .75, .68)]; bk = [prof([(2.6, .15), (4.0, .1), (3.9, .22), (2.9, .5), (2.75, 1.35), (2.45, 1.3)], 1.45, 1.45)]
    wh = [wheel(x, s * 1.05, .75, .75, .55, 10) for x in (-2.1, 1.1) for s in (-1, 1)]
    return [('jaune', bevel(join(y), .06)), ('noir', tri(cab + wh)), ('acier', tri(bk + [box(1.3, 1.5, .12, (-.85, 0, 3.36))])), ('terre', obj(ball(1, (.75, 1.3, .55), (3.25, 0, .7), .3, 1.3, 2, 2))), ('jante', tri([wheel(x, s * 1.32, .75, .32, .06, 7) for x in (-2.1, 1.1) for s in (-1, 1)])), ('feu', tri([tube((-.9, .3, 3.4), (-.9, .3, 3.65), .12, .1, 6)]))]
def crane(): # television jib, 11 m arm: dolly, counterweights, camera head; the operator stands beside (crew shape)
    d = [box(1.9, 1.5, .25, (0, 0, .4)), tube((0, 0, .5), (0, 0, 1.9), .16, .12, 6)] + [wheel(x, s * .8, .28, .28, .2, 8) for x in (-.8, .8) for s in (-1, 1)] + [box(.55, .5, .45, (-2.75, 0, 1.25)), box(.6, .4, .42, (8.4, 0, 4.2)), tube((8.7, 0, 4.2), (9.1, 0, 4.15), .15, .19, 7)]
    arm = [tube((-2.7, 0, 1.35), (8.2, 0, 4.7), .13, .1, 4), tube((-.6, 0, 1.6), (.2, 0, 2.9), .07, .07, 4), tube((.2, 0, 2.9), (7.6, 0, 4.75), .045, .045, 3), tube((-2.4, 0, 1.6), (.2, 0, 2.9), .045, .045, 3), tube((8.2, 0, 4.75), (8.4, 0, 4.35), .08, .08, 4)]
    return [('noir', tri(d)), ('acier', tri(arm)), ('feu', tri([box(.08, .1, .1, (8.4, .24, 4.44))]))]
def mound(seed, lumps, tris): # dumped earth, 10 x 8 x 2.4 m, two wheel ruts over it
    bm = join([ball(r, s, at, .35, .55, seed + i * 9, 3) for i, (r, s, at) in enumerate(lumps)]); o = bake(obj(bm), ('REMESH', dict(mode='VOXEL', voxel_size=.3))); m = bmesh.new(); m.from_mesh(o.data)
    for v in m.verts:
        if v.co.z > .25 and .75 < abs(v.co.y) < 1.55: v.co.z -= .3
        v.co.z = max(v.co.z, -.4)
    o = bake(obj(m), ('TRIANGULATE', {})); return [('terre', bake(o, ('DECIMATE', dict(ratio=tris / len(o.data.polygons)))))]
def hand(): # foam hand, 1.1 m, seen flat: index up on the thumb's side, three fingers folded, the creases between them
    foam = [block(.2, .62, .52, (0, 0, .27), (1, 1.05)), block(.19, .17, .66, (0, .19, .8), (.95, .85))] + [ball(.115, (.9, .8, 1.1), (.01, y, .54)) for y in (.02, -.13, -.27)] + [tube((0, .26, .2), (0, .5, .5), .11, .085, 7)]
    return [('mousse', fuse(foam, .04, 120)), ('noir', tri([box(.03, .025, .2, (s * .1, y, .5)) for s in (-1, 1) for y in (.1, -.055, -.2)] + [box(.215, .64, .05, (0, 0, .03))]))]

# ---- people. fan: spectators of the front rows, few faces; crew: 1.75 m
def fan(pose): # 0 seated clapping, 1 standing arms up, 2 standing with a foam hand, 3 standing holding a flag. The jersey zone is tinted per instance
    s = pose == 0; z = -.42 if s else 0; head = ball(.13, (.95, .9, 1.15), (0, 0, 1.6 + z), sub=1); torso = [tube((0, 0, .86 + z), (0, 0, 1.44 + z), .2, .24, 6)]
    legs = [box(.45, .36, .17, (.2, 0, .46)), box(.14, .34, .42, (.4, 0, .22))] if s else [block(.2, .36, .88, (0, 0, .44), (1, 1.1))]
    A = {0: [((0, .25, 1.36), (.36, .06, 1.24)), ((0, -.25, 1.36), (.36, -.06, 1.24))], 1: [((0, .23, 1.36), (.08, .42, 1.98)), ((0, -.23, 1.36), (.08, -.42, 1.98))], 2: [((0, .23, 1.36), (.1, .32, 1.9)), ((0, -.23, 1.36), (.12, -.34, .95))], 3: [((0, .23, 1.36), (.2, .2, 1.75)), ((0, -.23, 1.36), (.2, .1, 1.45))]}[pose]
    out = [('pantalon', tri(legs)), ('haut', tri(torso)), ('peau', tri([head] + [tube((a[0], a[1], a[2] + z), (b[0], b[1], b[2] + z), .07, .05, 4) for a, b in A])), ('cheveux', tri([ball(.14, (.95, .95, .75), (-.03, 0, 1.67 + z), sub=1)]))]
    if pose == 2: out.append(('mousse', tri([block(.12, .3, .34, (.1, .34, 2.08)), block(.11, .11, .36, (.1, .38, 2.4))])))
    if pose == 3:
        bm = bmesh.new(); g = [[bm.verts.new((.22 - i * .1, .22 + i * .42, 3.0 - j * .85 + .1 * math.sin(i * 2.2))) for j in (0, 1)] for i in range(4)]
        for a, b in zip(g, g[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
        out += [('drapeau', obj(bm)), ('acier', tri([tube((.2, .16, 1.3), (.22, .22, 3.05), .03, .025, 3)]))]
    return out
def crew(pose): # 0 mechanic, hands on hips; 1 marshal, flag raised; 2 photographer, one knee down; 3 guitarist; 4 singer, microphone and fist up
    k = pose == 2; z = -.42 if k else 0; w = pose in (3, 4)
    legs = [t for s in (-1, 1) for t in ([tube((0, s * .1, .5), (.38 if s > 0 else .02, s * .16, .46 if s > 0 else .1), .1, .08, 7), tube((.38 if s > 0 else .02, s * .16, .46 if s > 0 else .1), (.36 if s > 0 else -.42, s * .16, .06), .08, .06, 7)] if k else [tube((0, s * .1, .92), (.04, s * (.22 if w else .13), .5), .11, .08, 7), tube((.04, s * (.22 if w else .13), .52), (0, s * (.34 if w else .15), .06), .08, .06, 7)])]
    top = [ball(.21, (.8, 1.05, 1.2), (0, 0, 1.28 + z)), ball(.17, (.85, 1.05, .9), (0, 0, 1.02 + z)), ball(.13, (.8, 1.75, .7), (0, 0, 1.43 + z))]; skin = [ball(.125, (1, .92, 1.15), (.02, 0, 1.64 + z)), tube((0, 0, 1.45 + z), (.01, 0, 1.56 + z), .055, .055)]
    A = {0: [((0, .25, 1.42), (-.06, .47, 1.17), (.08, .2, 1.0)), ((0, -.25, 1.42), (-.06, -.47, 1.17), (.08, -.2, 1.0))], 1: [((0, .25, 1.43), (.08, .45, 1.65), (.12, .4, 1.98)), ((0, -.25, 1.42), (.02, -.34, 1.13), (.1, -.33, .88))], 2: [((0, .25, 1.42), (.2, .36, 1.3), (.36, .12, 1.58)), ((0, -.25, 1.42), (.2, -.36, 1.3), (.36, -.12, 1.55))],
        3: [((0, .25, 1.42), (.08, .5, 1.2), (.26, .62, 1.3)), ((0, -.25, 1.42), (.06, -.42, 1.12), (.27, -.12, 1.05))], 4: [((0, .25, 1.43), (.02, .52, 1.6), (.06, .5, 1.98)), ((0, -.25, 1.42), (.14, -.38, 1.3), (.24, -.06, 1.5))]}[pose]
    for a, b, c in A: a, b, c = [(x, y, h + z) for x, y, h in (a, b, c)]; top.append(tube(a, b, .07, .055, 6)); skin += [tube(b, c, .05, .04, 6), ball(.055, (1, 1, 1), c, sub=2)]
    dark = [] if k else [box(.27, .11, .09, (.04, s * (.34 if w else .15), .045)) for s in (-1, 1)]
    out = [('pantalon', fuse(legs, .035, 50)), ('gilet', fuse(top, .035, 76)), ('peau', fuse(skin, .035, 44))]
    if pose < 3: out.append(('casquette', tri([ball(.145, (1, .95, .75), (0, 0, 1.71 + z), sub=1), box(.16, .2, .03, (.16, 0, 1.7 + z))])))
    if pose > 2: dark.append(ball(.17, (.95, 1.05, 1.15), (-.06, 0, 1.63), sub=1))
    if pose == 1:
        bm = bmesh.new(); g = [[bm.verts.new((.14 - i * .06, .42 + i * .3, 2.6 - j * .62 + .07 * math.sin(i * 2.4))) for j in (0, 1)] for i in range(4)]
        for a, b in zip(g, g[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
        out += [('drapeau', obj(bm)), ('acier', tri([tube((.12, .4, 1.85), (.14, .42, 2.64), .02, .02, 3)]))]
    if pose == 2: dark += [box(.16, .2, .16, (.4, 0, 1.17)), tube((.46, 0, 1.17), (.85, 0, 1.18), .06, .1, 7)]
    if pose == 3: out.append(('rouge', tri([block(.09, .42, .34, (.27, -.2, 1.06), (1, .75), (-.35, 0, 0))]))); dark += [box(.05, .95, .07, (.28, .38, 1.24))]; bm = dark[-1]; [setattr(v, 'co', V((v.co.x, v.co.y, 1.24 + (v.co.z - 1.24) + (v.co.y - .38) * .36))) for v in bm.verts]
    if pose == 4: dark += [tube((.26, -.05, 1.5), (.13, -.02, 1.58), .025, .04, 5)]
    if dark: out.append(('noir', tri(dark)))
    return out
def drums(): # kit on a riser, 3 m wide: two bass drums, toms, cymbals on stands, the drummer behind
    red = [tube((-.1, s * .5, .62), (.55, s * .5, .62), .5, .5, 11) for s in (-1, 1)] + [tube((.0, s * .38, 1.2), (.1, s * .38, 1.52), .24, .24, 8) for s in (-1, 1)] + [tube((-.7, s * 1.05, .2), (-.7, s * 1.05, .85), .3, .3, 9) for s in (-1, 1)]
    skins = [tube((.55, s * .5, .62), (.57, s * .5, .62), .45, .45, 11) for s in (-1, 1)] + [tube((-.7, s * 1.05, .85), (-.7, s * 1.05, .87), .28, .28, 9) for s in (-1, 1)]
    gold = [tube((x, y, h), (x + .04, y, h + .05), .38, .05, 9) for x, y, h in ((-.1, 1.2, 1.75), (-.1, -1.2, 1.75), (-.6, 1.55, 1.45), (-.6, -1.55, 1.3))]; st = [tube((x, y, .1), (x, y, h), .025, .02, 3) for x, y, h in ((-.1, 1.2, 1.75), (-.1, -1.2, 1.75), (-.6, 1.55, 1.45), (-.6, -1.55, 1.3))]
    man = [tube((-1.15, 0, .75), (-1.1, 0, 1.45), .2, .25, 7)]; arms = [ball(.13, (1, .95, 1.15), (-1.05, 0, 1.68), sub=2)] + [t for s in (-1, 1) for t in (tube((-1.1, s * .25, 1.4), (-.8, s * .5, 1.6 if s > 0 else 1.2), .07, .05, 5), tube((-.8, s * .5, 1.6 if s > 0 else 1.2), (-.4, s * .55, 2.05 if s > 0 else 1.35), .03, .02, 4))]
    return [('rouge', tri(red)), ('blanc', tri(skins)), ('dore', tri(gold)), ('acier', tri(st)), ('gilet', tri(man)), ('peau', tri(arms)), ('noir', tri([ball(.17, (1, 1, 1.05), (-1.12, 0, 1.7), sub=1)]))]

M0 = [(1.9, (1.9, 1.5, 1.0), (0, 0, .35)), (1.3, (1.5, 1.3, .8), (2.6, .9, .1)), (1.2, (1.6, 1.4, .7), (-2.6, -.7, .1))]; M1 = [(1.5, (2.2, 1.6, .95), (.6, 0, .2)), (1.3, (1.3, 1.6, .85), (-1.9, 1.0, .15)), (.9, (1.5, 1.2, .8), (3.1, -1.4, 0))]
SETS = {'mtWheel': mt_wheel(), 'mtChassis': mt_chassis(), 'mtDog': mt_dog(), 'mtBull': mt_bull(), 'mtPick': mt_pick(), 'dino': dino(), 'crushed0': crushed(3, 1), 'crushed1': crushed(8, .35), 'mascot': mascot(), 'loader': loader(), 'crane': crane(),
    'mound0': mound(2, M0, 120), 'mound1': mound(5, M1, 120), 'hand': hand(), **{'fan%d' % i: fan(i) for i in range(4)}, **{'crew%d' % i: crew(i) for i in range(5)}, 'drums': drums()}
export(SETS, 'stade')
