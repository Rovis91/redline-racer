# The sculpted objects of "ville": the dragon of the market gate, the lucky cat, the octopus and the noodle bowl of the shop roofs, the guardian robot, the hologram carp, passers-by, scooter, cherry trees, flying taxi.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/ville.py -- src/maps/ville/shapes-ville-blender.js
# Fronts towards +X. The zones only carry a tint: the game bakes them into one painted material (peindre in shapes-ville-sculpt.js).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
V = Vector

def chain(pts, radii, n=8): return [tube(a, b, r0, r1, n) for a, b, r0, r1 in zip(pts, pts[1:], radii, radii[1:])]
def tri(bms): return obj(join(bms))
def mirror(f): return [t for s in (-1, 1) for t in f(s)]

def dragon(): # 19 m from tail to head along Y, laid on a beam at z = 0, its head turned towards the road that arrives (+X)
    P, R, n = [], [], 30
    for i in range(n + 1):
        t = i / n; y = -9.2 + 16 * t; z = 1.25 + 1.0 * math.sin(t * 15.2 - 1.2) + 1.0 * t * t; x = .45 * math.cos(t * 15.2); P.append((x, y, z)); R.append(.12 + .62 * min(1, t * 2.6) * (1 - .22 * max(0, t - .75) * 4))
    end = V(P[-1]); neck = [end, end + V((.5, .9, .75)), end + V((1.3, 1.15, 1.2))]; body = chain(P, R, 9) + [ball(r * 1.03, (1, 1, 1), p, sub=1) for p, r in zip(P, R)] + chain(neck, [.52, .52, .58], 9)
    h = neck[-1] # head: skull, brow, snout, lower jaw open
    skull = [ball(.78, (1.15, .95, .85), h + V((.2, 0, .15))), tube(h + V((.5, 0, .1)), h + V((2.1, 0, -.08)), .56, .36, 8), ball(.4, (1, 1.15, .75), h + V((2.05, 0, .08))), tube(h + V((.3, 0, -.45)), h + V((1.8, 0, -.95)), .36, .22, 7)] + [ball(.27, (1.3, 1, .9), h + V((.75, s * .42, .55))) for s in (-1, 1)]
    legs = []; claws = []
    for i, s in ((8, 1), (15, 1), (22, 1), (26, -1)):
        p = V(P[i]); k = p + V((.95 * s, .5, -.35)); f = V((p.x + .75 * s, p.y + .15, .25)); legs += [tube(p, k, .36, .26, 7), tube(k, f, .25, .17, 7), ball(.27, (1.2, 1, .6), f, sub=1)]
        claws += [tube(f + V((.1 * s, d, .05)), f + V((.55 * s, d * 1.7, -.2)), .1, .01, 4) for d in (-.22, 0, .22)]
    skin = fuse(body + skull + legs, .1, 900)
    gold = claws + [tube(V(P[i]) + V((0, 0, R[i] * .8)), V(P[i]) + V((-.1, -.35, R[i] + .55)), .2, .01, 4) for i in range(3, 31)]
    gold += [t for s in (-1, 1) for t in chain([h + V((.1, s * .4, .7)), h + V((-.7, s * .75, 1.45)), h + V((-1.0, s * .7, 2.2))], [.16, .12, .02], 5) + [tube(h + V((-.35, s * .55, 1.1)), h + V((-.1, s * 1.05, 1.75)), .09, .01, 4)] + chain([h + V((2.1, s * .3, 0)), h + V((2.9, s * .95, .35)), h + V((2.7, s * 1.9, .15)), h + V((2.3, s * 2.6, .7))], [.07, .06, .045, .015], 4)]
    mane = [tube(h + V((-.15, math.cos(a) * .6, .1 + math.sin(a) * .65)), h + V((-1.25, math.cos(a) * 1.5, .15 + math.sin(a) * 1.25)), .3, .01, 4) for a in [i * .62 - .5 for i in range(8)]] + [tube(P[0], V(P[0]) + V((d * .5, -1.3, .5 + d * .5)), .2, .01, 4) for d in (-1, 0, 1)] + [tube(h + V((1.0, s * .2, -.95)), h + V((.9, s * .3, -1.7)), .2, .01, 4) for s in (-1, 1)]
    teeth = [tube(h + V((x, s * .27, -.2)), h + V((x, s * .25, -.55)), .08, .01, 4) for x in (1.3, 1.7, 2.1) for s in (-1, 1)] + [tube(h + V((1.65, s * .18, -.82)), h + V((1.65, s * .16, -.5)), .07, .01, 4) for s in (-1, 1)]
    eyes = [ball(.17, (1, .8, 1), h + V((1.0, s * .5, .5)), sub=1) for s in (-1, 1)] + [ball(.22, (2.2, 1, .7), h + V((1.1, 0, -.48)), sub=1)]
    return [('ecaille', skin), ('dore', tri(gold)), ('rouge', tri(mane)), ('blanc', tri(teeth)), ('lueur', tri(eyes))]

def cat(): # lucky cat, 3 m, seated; its raised paw is a shape of its own (catpaw), turning around the shoulder
    body = [ball(.95, (.9, .95, 1), (-.05, 0, .85)), ball(.72, (.85, .95, 1), (0, 0, 1.45)), ball(.82, (.92, 1.12, .88), (.12, 0, 2.3))] + [t for s in (-1, 1) for t in (tube((.08, s * .52, 2.72), (.05, s * .68, 3.28), .33, .03, 7), ball(.4, (1.35, .8, .62), (.62, s * .55, .24)), ball(.26, (.7, 1, .7), (.82, s * .2, 2.12)))]
    body += [tube((.35, .62, 1.5), (.85, .5, 1.05), .24, .2, 8), ball(.22, (1, 1, .9), (.9, .47, 1.0)), tube((-.8, -.3, .4), (-1.15, -.6, 1.05), .17, .14, 7)]
    ears = [tube((.2, s * .54, 2.8), (.16, s * .66, 3.14), .2, .03, 5) for s in (-1, 1)]
    red = [tube((.02, 0, 1.78), (.05, 0, 1.93), .74, .72, 14), box(.09, .16, .09, (.93, 0, 2.27))] + ears
    gold = [ball(.19, (1, 1, 1), (.82, 0, 1.68), sub=2)] + [box(.12, .72, 1.05, (1.02, .1, .95))]
    dark = [box(.05, .3, .075, (.79, s * .4, 2.46), 0) for s in (-1, 1)] + [box(.05, .1, .15, (.79, s * (.4 + d), 2.4)) for s in (-1, 1) for d in (-.13, .13)] + [tube((.86, s * .32, 2.15 + d), (.7, s * .98, 2.2 + d * 2.6), .022, .015, 3) for s in (-1, 1) for d in (-.07, .05)] + [box(.02, .1, .6, (1.09, .1, .95)), box(.02, .36, .09, (1.09, .1, 1.18)), box(.02, .36, .09, (1.09, .1, .78))]
    return [('blanc', fuse(body, .06, 420)), ('rouge', tri(red)), ('dore', tri(gold)), ('noir', tri(dark))]
def catpaw(): return [('blanc', fuse([tube((0, 0, 0), (.12, 0, .85), .25, .22, 8), ball(.31, (1.05, .95, .9), (.17, 0, 1.08))], .06, 80)), ('rouge', tri([box(.05, .2, .16, (.46, 0, 1.06))]))]

def octopus(): # 4.6 m across, sprawled on a shop roof, a cook's headband
    body = [ball(1.25, (1, 1, 1.12), (0, 0, 2.35)), ball(.95, (1.05, 1.05, .8), (.05, 0, 1.25)), tube((.95, 0, 1.45), (1.5, 0, 1.4), .3, .36, 9)]
    suck = []
    for i in range(8):
        a = i * math.pi / 4 + .39; c, s = math.cos(a), math.sin(a); k = 1 if i % 2 else -1; q = (-s * k, c * k)
        p = [(c * .55, s * .55, .95), (c * 1.35, s * 1.35, .42), (c * 2.05 + q[0] * .25, s * 2.05 + q[1] * .25, .3), (c * 2.35 + q[0] * .8, s * 2.35 + q[1] * .8, .55), (c * 2.05 + q[0] * 1.15, s * 2.05 + q[1] * 1.15, .95)]
        body += chain(p, [.46, .36, .28, .2, .1], 7) + [ball(r, (1, 1, 1), v, sub=1) for v, r in zip(p[1:4], (.36, .28, .2))]
    eyes = [ball(.33, (.6, 1, 1.1), (1.08, s * .5, 2.35), sub=2) for s in (-1, 1)]; pup = [ball(.17, (.5, 1, 1.1), (1.27, s * .47, 2.36), sub=1) for s in (-1, 1)] + [box(.1, .5, .1, (1.12, s * .5, 2.83), 0) for s in (-1, 1)]
    band = [tube((0, 0, 2.86), (0, 0, 3.1), 1.17, 1.06, 14)] + [box(.12, .3, .8, (-1.05, s * .32 + .1, 2.72)) for s in (-1, 1)]
    return [('rouge', fuse(body, .09, 480)), ('blanc', tri(eyes)), ('noir', tri(pup)), ('bleu', tri(band))]

def bowl(): # 3 m wide noodle bowl, chopsticks lifting the noodles
    shell = [tube((0, 0, 0), (0, 0, .2), .62, .62, 14), tube((0, 0, .2), (0, 0, .75), .72, 1.32, 14), tube((0, 0, .75), (0, 0, 1.25), 1.32, 1.5, 14)]
    rnd = random.Random(3); lift = [tube((.25 + rnd.uniform(-.22, .22), y * .11 - .5, 1.25), (.1, y * .075 - .35, 3.0 + rnd.uniform(-.05, .1)), .055, .05, 4) for y in range(9)] + [ball(.5, (1.5, 1.3, .35), (.35, -.1, 1.28), .2, 3, 1, 2)]
    sticks = [tube((.05, -1.0, 2.9 + d), (-.05, 2.5, 3.75 + d * 2.2), .05, .08, 5) for d in (0, .22)]
    top = [ball(.33, (1, .8, .45), (.75, .75, 1.3), sub=2), ball(.33, (1, .8, .45), (.95, -.35, 1.3), sub=2)]; yolk = [ball(.17, (1, .9, .4), (.8, .75, 1.41), sub=1), ball(.17, (1, .9, .4), (1.0, -.35, 1.41), sub=1)]
    nori = [box(.1, .8, .95, (-.75, -.55, 1.5), .5)]
    return [('rouge', tri(shell)), ('blanc', tri([tube((0, 0, 1.25), (0, 0, 1.36), 1.55, 1.55, 14)] + top)), ('nouille', tri(lift)), ('bois', tri(sticks)), ('orange', tri(yolk + [tube((0, 0, 1.37), (0, 0, 1.38), 1.4, 1.4, 14)])), ('noir', tri(nori))]

def robot(): # guardian of the bend, 17 m: a watchman in white armour, one fist on the hip, a light baton raised
    def block(w, d, h, at, top=(1, 1), rx=0): # tapered box, `top` = scale of its upper face
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: k = top if v.co.z > 0 else (1, 1); v.co = V((v.co.x * w * k[0], v.co.y * d * k[1], v.co.z * h)); v.co.rotate(mathutils_euler(rx)); v.co += V(at)
        return bm
    arm, joint, red, glow = [], [], [], []
    for s in (-1, 1):
        y = s * 1.65; arm += [block(3.2, 1.9, 1.2, (.45, y, .6), (.7, .85)), block(1.9, 1.75, 3.6, (0, y, 3.0), (.8, .82)), block(1.7, 1.6, 3.1, (-.05, s * 1.45, 6.9), (1.1, 1.1))]; joint += [tube((0, y - .6, 5.05), (0, y + .6, 5.05), .72, .72, 8)]; red += [block(.5, 1.2, 1.3, (.9, y, 5.0), (.7, .8))]; glow += [box(.12, .5, 1.8, (.93, y, 3.0))]
        arm += [block(2.7, 2.3, 1.9, (-.1, s * 3.65, 12.6), (.8, .7), s * -.18)]; red += [box(2.75, .3, .35, (-.1, s * 3.75, 11.65))]
    joint += [block(1.9, 3.6, 1.3, (0, 0, 8.7)), tube((0, 0, 9.2), (0, 0, 10.2), 1.15, 1.3, 8), tube((0, 0, 13.2), (0, 0, 14.1), .6, .55, 8)]
    arm += [block(2.6, 3.6, 3.4, (0, 0, 11.6), (1.05, 1.35)), block(1.1, 2.6, 1.7, (1.2, 0, 12.0), (.6, 1.1)), block(2.2, 1.6, 1.2, (.0, 0, 8.6), (1, .7)), block(1.9, 1.75, 1.75, (.1, 0, 14.75), (.78, .8)), box(1.2, 2.6, 2.2, (-1.75, 0, 11.9))]
    red += [block(.3, .35, 1.3, (.7, 0, 15.75), (3.2, .4)), block(2.3, .25, .9, (0, 1.0, 15.3), (.6, 1)), block(2.3, .25, .9, (0, -1.0, 15.3), (.6, 1)), box(.2, 1.7, .3, (1.78, 0, 11.2))]
    glow += [box(.25, 1.35, .32, (1.0, 0, 14.85)), tube((1.7, 0, 12.35), (1.9, 0, 12.3), .55, .5, 10)]
    joint += [tube((0, 3.9, 12.0), (.3, 4.6, 9.9), .55, .5, 8), tube((.3, 4.6, 9.9), (.9, 2.6, 8.7), .5, .5, 8), tube((0, -3.9, 12.2), (.6, -5.0, 10.6), .55, .5, 8)]
    arm += [bm for bm in (tube((.3, 4.6, 10.2), (.8, 2.9, 8.8), .85, .7, 6), ball(.75, (1, 1, .9), (.95, 2.5, 8.7), sub=1), tube((.55, -4.9, 10.5), (1.5, -5.3, 13.2), .72, .9, 6), ball(.75, (1, 1, 1), (1.6, -5.35, 13.7), sub=1))]
    glow += [tube((1.7, -5.4, 14.1), (2.3, -4.6, 19.6), .26, .2, 6)]; joint += [tube((1.45, -5.6, 12.7), (1.75, -5.35, 14.3), .3, .32, 6)]
    return [('blanc', bevel(join(arm), .13)), ('acier', tri(joint)), ('rouge', tri(red)), ('neonc', tri(glow))]
from mathutils import Euler
def mathutils_euler(rx): return Euler((rx, 0, 0))

def koi(): # carp, 10 m, swimming towards +X
    body = [ball(1, (2.5, .95, 1.15), (.8, 0, 0)), ball(.8, (1.6, .85, 1), (2.6, 0, -.05))] + chain([(-.5, 0, 0), (-2.4, .25, 0), (-3.8, -.1, .05)], [.85, .5, .24], 8)
    def fin(pts, w=.05):
        bm = bmesh.new(); f = [[bm.verts.new((x, y + d, z)) for x, y, z in pts] for d in (-w, w)]; bm.faces.new(f[0]); bm.faces.new(list(reversed(f[1])))
        for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((f[0][j], f[0][i], f[1][i], f[1][j]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
    fins = [fin([(-3.6, -.1, .2), (-5.6, .5, 1.7), (-4.9, .2, .1), (-5.8, .5, -1.4), (-3.6, -.1, -.15)]), fin([(1.6, 0, 1), (.2, .1, 2.1), (-1.6, .15, 1.35), (-1.4, .1, .5)])] + [fin([(2.0, s * .7, -.5), (1.1, s * 2.1, -1.2), (.2, s * 2.0, -1.0), (1.1, s * .7, -.6)]) for s in (-1, 1)]
    barb = [t for s in (-1, 1) for t in chain([(3.8, s * .25, -.2), (4.5, s * .6, -.5), (4.9, s * .5, -.9)], [.07, .05, .02], 4)]
    eyes = [ball(.17, (1, .7, 1), (3.2, s * .55, .25), sub=1) for s in (-1, 1)]
    return [('carpe', fuse(body, .16, 260)), ('nageoire', tri(fins + barb)), ('oeil', tri(eyes))]

def passer(pose): # passer-by, 1.75 m: 0 walking with a bag, 1 standing, reading a phone, 2 walking under an umbrella
    st = .24 if pose != 1 else .03; legs = [t for s in (-1, 1) for t in (tube((0, s * .09, .92), (s * st * .6, s * .1, .5), .1, .08, 6), tube((s * st * .6, s * .1, .52), (s * st - .05, s * .1, .07), .075, .055, 6))]
    coat = [ball(.2, (.82, 1.08, 1.05), (.01, 0, 1.3)), ball(.13, (.85, 1.75, .7), (0, 0, 1.44)), tube((0, 0, .8), (0, 0, 1.25), .21, .17, 8)]; skin = [ball(.115, (1, .92, 1.15), (.03 if pose != 1 else .07, 0, 1.62 if pose != 1 else 1.59)), tube((0, 0, 1.45), (.02, 0, 1.56), .05, .05, 6)]
    A = {0: [((0, .23, 1.42), (-.12, .3, 1.15), (-.02, .3, .92)), ((0, -.23, 1.42), (.08, -.3, 1.14), (.22, -.29, .98))], 1: [((0, .23, 1.42), (.06, .3, 1.15), (.28, .1, 1.25)), ((0, -.23, 1.42), (.02, -.3, 1.14), (.05, -.3, .9))], 2: [((0, .23, 1.42), (.1, .3, 1.17), (.22, .2, 1.38)), ((0, -.23, 1.42), (-.08, -.3, 1.14), (.02, -.3, .92))]}[pose]
    for a, b, c in A: coat += [tube(a, b, .07, .058, 6), tube(b, c, .058, .045, 6)]; skin.append(ball(.05, (1, 1, 1), c, sub=1))
    dark = [box(.26, .1, .09, (s * st + .02, s * .1, .045)) for s in (-1, 1)] + [ball(.13, (1, 1, .85), (-.02 if pose != 1 else .02, 0, 1.68 if pose != 1 else 1.65), sub=1)] + ([box(.3, .1, .26, (-.02, .34, .78))] if pose == 0 else [])
    out = [('pantalon', fuse(legs, .035, 40)), ('haut', fuse(coat, .035, 66)), ('peau', fuse(skin, .035, 34)), ('noir', tri(dark))]
    if pose == 1: out.append(('neonc', tri([box(.02, .09, .15, (.33, .08, 1.3))])))
    if pose == 2:
        um = bmesh.new(); rim = [um.verts.new((.1 + math.cos(i * math.pi / 4) * .62, .1 + math.sin(i * math.pi / 4) * .62, 1.86)) for i in range(8)]; mid = [um.verts.new((.1 + math.cos(i * math.pi / 4) * .38, .1 + math.sin(i * math.pi / 4) * .38, 2.04)) for i in range(8)]; tip = um.verts.new((.1, .1, 2.12)); low = um.verts.new((.1, .1, 1.98))
        for i in range(8): j = (i + 1) % 8; um.faces.new((rim[i], rim[j], mid[j], mid[i])); um.faces.new((mid[i], mid[j], tip)); um.faces.new((rim[j], rim[i], low))
        out += [('parapluie', obj(um)), ('acier', tri([tube((.22, .2, 1.3), (.1, .1, 2.2), .014, .014, 3)]))]
    return out

def scooter(): # 1.75 m, delivery box on the rack
    shell = [ball(.3, (1.3, .6, .85), (-.45, 0, .58), sub=2), tube((-.2, 0, .3), (.42, 0, .3), .1, .1, 6), tube((.4, 0, .3), (.55, 0, .98), .13, .08, 8), box(.07, .44, .55, (.43, 0, .58)), ball(.17, (1.2, .55, .7), (.66, 0, .48), sub=2)]
    dark = [wheel(.68, 0, .23, .23, .1, 7), wheel(-.6, 0, .23, .23, .11, 7), box(.55, .28, .1, (-.3, 0, .87)), tube((.52, -.33, 1.05), (.52, .33, 1.05), .03, .03, 4)] + [box(.03, .16, .1, (.42, s * .32, 1.17)) for s in (-1, 1)]
    return [('coque', fuse(shell, .045, 90)), ('noir', tri(dark)), ('blanc', tri([ball(.09, (.7, 1, 1), (.6, 0, 1.0), sub=1), box(.42, .44, .42, (-.72, 0, 1.12))])), ('lueur', tri([box(.04, .2, .07, (-.78, 0, .7))]))]

def cherry(seed, lobes, fine, wood_tris): # street cherry tree, 5.5 m: forked trunk, one branch per blossom mass
    rnd = random.Random(seed); fork = (rnd.uniform(-.15, .15), rnd.uniform(-.15, .15), 1.7); wood = [tube((0, 0, -.2), fork, .2, .15, 7)]
    for r, at in lobes: mid = V(fork).lerp(V(at), .5) + V((rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), -.1)); wood += [tube(fork, mid, .12, .09, 6), tube(mid, at, .09, .04, 5)]
    return [('tronc', fuse(wood, .07, wood_tris))] + [('fleur', bake(obj(ball(r, (1.15, 1.1, .7), at, .42, 1.2, seed + i * 7)), ('DECIMATE', dict(ratio=fine)))) for i, (r, at) in enumerate(lobes)]

def taxi(): # flying taxi, 5 m, nose towards +X: hull, glass canopy, four lift pods
    def prof(P, w0, w1):
        bm = bmesh.new(); hi = max(p[1] for p in P); lo = min(p[1] for p in P); S = [[bm.verts.new((x, s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), z)) for x, z in P] for s in (-1, 1)]
        for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
        bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
    hull = bevel(prof([(-2.4, .5), (-2.2, .25), (1.6, .2), (2.5, .5), (2.4, .72), (1.1, .95), (-2.3, 1.05)], .95, .8), .06); pods = [tube((x, s * 1.15, .35), (x, s * 1.15, .7), .5, .42, 9) for x in (-1.5, 1.45) for s in (-1, 1)]
    glow = [tube((x, s * 1.15, .3), (x, s * 1.15, .36), .4, .4, 9) for x in (-1.5, 1.45) for s in (-1, 1)] + [box(.05, 1.3, .1, (2.47, 0, .6))]
    return [('coque', hull), ('noir', tri(pods + [prof([(-1.7, 1.0), (1.2, .95), (.4, 1.55), (-1.2, 1.6)], .78, .55)])), ('neonc', tri(glow)), ('lueur', tri([box(.05, 1.5, .12, (-2.42, 0, .75))])), ('blanc', tri([box(.3, .9, .22, (-.4, 0, 1.7))]))]

L0 = [(1.35, (0, 0, 3.9)), (1.05, (1.35, .2, 3.3)), (1.1, (-1.2, .5, 3.35)), (.95, (.1, -1.3, 3.15))]; L1 = [(1.25, (.35, .2, 4.0)), (1.15, (-1.1, -.4, 3.4)), (1.0, (1.4, -.6, 3.15)), (.9, (.1, 1.35, 3.3))]
SETS = {'dragon': dragon(), 'cat': cat(), 'catpaw': catpaw(), 'octopus': octopus(), 'bowl': bowl(), 'robot': robot(), 'koi': koi(), 'passer0': passer(0), 'passer1': passer(1), 'passer2': passer(2), 'scooter': scooter(), 'cherry0': cherry(2, L0, .1, 60), 'cherry1': cherry(6, L1, .1, 60), 'taxi': taxi()}
export(SETS, 'ville')
