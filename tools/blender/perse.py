# The organic shapes of "perse" (Royal Road), modelled by script: garden trees, pack animals, people in robes, palace sculpture, rocks.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/perse.py -- src/maps/perse/shapes-perse-blender.js
# Metres, front towards +X. The same models, flattened by the placement, make the low reliefs of the stairs.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def thin(o, tris): return bake(o, ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=min(1, tris / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))))
def limb(P, n=7): return [tube(a, b, ra, rb, n) for (a, ra), (b, rb) in zip(P, P[1:])] # a chain of tubes: [(point, radius), ...]
def both(f): return [t for s in (-1, 1) for t in f(s)]

# ---------- trees ----------
def cypress(far=0): # a sculpted flame, 12 m: tight upright tufts, a waist, a tip that leans
    rnd = random.Random(4); T = [ball(1, (.8, .8, 1.7), (0, 0, 2.2), .25, 1.3, 9), ball(1, (1.02, 1.02, 3.3), (0, 0, 4.4), .25, 1.3, 2), ball(1, (.7, .7, 2.8), (.08, 0, 8.0), .25, 1.3, 5), ball(1, (.3, .3, 1.7), (.05, .08, 10.6), .2, 1, 8)]
    if not far: T += [ball(1, (.42, .42, 1.8), (math.cos(i * 1.05) * .82, math.sin(i * 1.05) * .82, 2.6 + i * .8), .2, 1.2, i) for i in range(7)]
    return [('leaf', fuse(T, .16, 34 if far else 150)), ('bark', obj(tube((0, 0, -.8), (0, 0, 1.4), .3, .24, 4 if far else 6)))]
def poplar(): # tall white poplar of the orchards, 14 m: a bare foot, one long broken plume
    T = [ball(1, (1.1, 1.1, 2.6), (0, 0, 4.6), .35, 1.1, 3), ball(1, (1.25, 1.2, 3), (.15, .1, 7.6), .35, 1.1, 7), ball(1, (.85, .85, 2.6), (-.1, 0, 10.8), .3, 1.1, 1), ball(1, (.7, .7, 1.8), (.7, .2, 6), .3, 1.1, 5), ball(1, (.6, .6, 1.8), (-.65, -.4, 8.6), .3, 1.1, 6)]
    return [('leaf', fuse(T, .2, 90)), ('bark', obj(tube((0, 0, -.8), (0, 0, 3), .26, .18, 5)))]
def plane(far=0): # chenar, the plane tree of the squares, 10.5 m: pale forked trunk, six wide masses with sky between them
    L = [(2.3, (.3, .2, 8.6)), (1.9, (2.6, .4, 7.1)), (1.9, (-2.4, 1, 7.0)), (1.8, (.2, -2.6, 6.8)), (1.6, (1.0, 2.7, 6.6)), (1.4, (-1.6, -1.7, 5.7))]
    if far: return [('bark', obj(tube((0, 0, -.8), (0, 0, 5.5), .42, .25, 4)))] + [('leaf', thin(obj(ball(r * 1.12, (1.1, 1.1, .74), at, .4, .8, i * 7)), 16)) for i, (r, at) in enumerate(L[:5])]
    W = limb([((0, 0, -.8), .62), ((.1, 0, 1.2), .42), ((0, .1, 3.4), .36)], 8) + [t for r, at in L for t in limb([((0, .1, 3.2), .24), (Vector((0, .1, 3.4)).lerp(Vector(at), .5) + Vector((0, 0, -.25)), .16), (at, .07)], 5)]
    return [('bark', fuse(W, .1, 90))] + [('leaf', thin(obj(ball(r, (1.15, 1.1, .72), at, .5, .9, i * 7)), 34)) for i, (r, at) in enumerate(L)]
def fruitree(far=0): # orange or pomegranate tree, 3.6 m: short forked trunk, dense lobed crown, fruit standing out of the leaves
    L = [(1.15, (0, 0, 2.55)), (.8, (.8, .2, 2.1)), (.8, (-.65, .55, 2.15)), (.78, (-.2, -.85, 2.05))]; rnd = random.Random(6); F = []
    for i in range(6 if far else 12):
        a = i * 2.4; e = rnd.uniform(-.35, .75); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=4, radius1=.13 * (1.5 if far else 1), radius2=0, depth=.15); b2 = bm.copy()
        for v in b2.verts: v.co.z = -v.co.z
        q = join([bm, b2])
        for v in q.verts: v.co = Vector((v.co.x * 1.0 + d.x * 1.5, v.co.y + d.y * 1.5, v.co.z * 1.5 + 2.3 + d.z * 1.2))
        F.append(q)
    f = obj(join(F)) if not far else bake(obj(join(F)), ('DECIMATE', dict(ratio=.5)))
    return [('leaf', fuse([ball(r, (1.1, 1.1, .9), at, .3, 1.4, i * 5) for i, (r, at) in enumerate(L)], .12, 34 if far else 120)), ('bark', obj(join(limb([((0, 0, -.5), .16), ((.05, 0, .9), .11), ((0, 0, 1.8), .1)], 5) + ([] if far else limb([((.05, 0, .8), .08), ((.55, .15, 1.8), .05)], 4))))), ('fruit', f)]
def bush(): return [('leaf', fuse([ball(.72, (1, 1, .75), (0, 0, .34), .35, 1.6, 1), ball(.5, (1, 1, .8), (.55, .2, .24), .35, 1.6, 2), ball(.46, (1, 1, .85), (-.4, -.45, .24), .35, 1.6, 3)], .09, 56))]

# ---------- animals ----------
def camel(sit=0): # dromedary, 2.1 m at the hump, loaded: saddle rug, two bales, rolled carpet on top, bridle and tassels. sit: kneeling, legs folded
    z = -.98 if sit else 0; f = 1 # everything above the legs comes down
    B = [ball(.52, (1.75, .86, .94), (0, 0, 1.5 + z), .05, 2, 1), ball(.42, (1, .9, 1.1), (.62, 0, 1.48 + z)), ball(.36, (1, .75, 1.1), (-.05, 0, 1.98 + z)), ball(.36, (1, .95, 1), (-.68, 0, 1.52 + z))]
    B += limb([((.8, 0, 1.5 + z), .24), ((1.22, 0, 1.42 + z), .17), ((1.5, 0, 1.85 + z), .13), ((1.52, 0, 2.2 + z), .12)], 8) + [ball(.17, (1.15, .85, .95), (1.62, 0, 2.28 + z)), tube((1.65, 0, 2.27 + z), (2.0, 0, 2.17 + z), .12, .08, 7)] + both(lambda s: [tube((1.5, s * .09, 2.36 + z), (1.44, s * .16, 2.48 + z), .045, .02, 4)])
    if sit: B += [t for s in (-1, 1) for t in limb([((.55, s * .28, .42), .15), ((.98, s * .32, .14), .1), ((.45, s * .34, .09), .08)]) + limb([((-.6, s * .3, .45), .2), ((-.15, s * .42, .16), .12), ((-.8, s * .42, .09), .08)])]
    else: B += [t for x in (.55, -.62) for s in (-1, 1) for t in limb([((x, s * .24, 1.35), .17), ((x + .02, s * .23, .78), .095), ((x - .03, s * .23, .1), .065)]) + [ball(.13, (1.15, .9, .55), (x + .02, s * .23, .06), 0, 1, 0, 2)]]
    B += limb([((-1.0, 0, 1.6 + z), .05), ((-1.12, 0, 1.05 + z), .03)], 5)
    rug = [ball(.6, (1.02, 1.0, .95), (-.04, 0, 1.58 + z), 0, 1, 0, 2)]; bale = both(lambda s: [ball(.36, (1.25, .62, .95), (-.05, s * .68, 1.55 + z), .1, 2, s + 3, 2)]); roll = [tube((-.55, 0, 2.42 + z), (.5, 0, 2.42 + z), .16, .16, 7)]
    gold = both(lambda s: [ball(.07, (1, 1, 1.7), (x, s * y, h + z), 0, 1, 0, 1) for x, y, h in ((.5, .54, 1.12), (.2, .62, 1.05), (-.35, .62, 1.05), (1.24, .2, 1.3))]) + [tube((1.78, 0, 2.1 + z), (1.82, 0, 2.36 + z), .13, .13, 6)]
    r = thin(obj(join(rug)), 60); [setattr(v, 'co', Vector((v.co.x, v.co.y, max(v.co.z, 1.2 + z)))) for v in r.data.vertices]
    return [('fur', fuse(B, .05, 380)), ('rug', r), ('bale', thin(obj(join(bale)), 60)), ('roll', obj(join(roll))), ('gold', thin(obj(join(gold)), 90))]
def horse(): # Nisaean horse, 1.55 m at the withers, one foreleg raised: plaited mane, knotted tail, tasselled saddle cloth
    B = [ball(.42, (1.55, .78, .9), (-.05, 0, 1.12)), ball(.36, (1, .9, 1.05), (.5, 0, 1.16)), ball(.38, (1, .95, 1), (-.6, 0, 1.18))] + limb([((.6, 0, 1.25), .27), ((.92, 0, 1.68), .17), ((1.02, 0, 1.86), .13)], 8) + [tube((1.0, 0, 1.88), (1.42, 0, 1.6), .125, .075, 7), ball(.13, (1, .8, 1), (1.02, 0, 1.86))] + both(lambda s: [tube((.97, s * .06, 1.95), (.98, s * .08, 2.1), .04, .015, 4)])
    for s, P in ((1, ((.55, .98), (.95, .82), (.85, .48))), (-1, ((.52, .95), (.52, .5), (.5, .05)))): B += limb([((P[0][0], s * .18, P[0][1]), .13), ((P[1][0], s * .17, P[1][1]), .075), ((P[2][0], s * .17, P[2][1]), .055)])
    for s, x in ((1, -.1), (-1, .08)): B += limb([((-.68, s * .2, 1.05), .18), ((-.82 + x, s * .19, .58), .08), ((-.7 + x, s * .19, .05), .055)])
    dark = limb([((-.95, 0, 1.3), .08), ((-1.15, 0, 1.0), .1), ((-1.12, 0, .55), .04)], 6) + limb([((.42, 0, 1.55), .07), ((.78, 0, 1.86), .08), ((.96, 0, 2.02), .05)], 5) + [ball(.07, (1.2, .9, .7), (x, s * .18, z), 0, 1, 0, 1) for x, s, z in ((.85, 1, .44), (.5, -1, .04), (-.8, 1, .04), (-.62, -1, .04))]
    rug = thin(obj(ball(.45, (.95, .85, .9), (-.08, 0, 1.2), 0, 1, 0, 2)), 50); [setattr(v, 'co', Vector((v.co.x, v.co.y, max(v.co.z, .98)))) for v in rug.data.vertices]
    return [('fur', fuse(B, .045, 330)), ('hair', thin(obj(join(dark)), 80)), ('rug', rug), ('gold', obj(join(both(lambda s: [ball(.05, (1, 1, 1.6), (x, s * .36, .93), 0, 1, 0, 1) for x in (-.3, .1)]))))]
def donkey(): # 1.1 m at the withers, two wicker panniers of fruit
    B = [ball(.3, (1.6, .8, .9), (0, 0, .82)), ball(.24, (1, .9, 1), (.36, 0, .86))] + limb([((.4, 0, .92), .17), ((.68, 0, 1.2), .11)], 7) + [tube((.66, 0, 1.24), (.98, 0, 1.02), .11, .07, 7)] + both(lambda s: [tube((.64, s * .06, 1.28), (.6, s * .13, 1.52), .045, .02, 4)])
    B += [t for x in (.36, -.38) for s in (-1, 1) for t in limb([((x, s * .15, .74), .1), ((x + .02, s * .15, .4), .055), ((x, s * .15, .02), .045)], 6)] + limb([((-.48, 0, .95), .04), ((-.58, 0, .55), .035)], 5)
    pan = both(lambda s: [tube((-.04, s * .42, .56), (-.04, s * .44, .98), .19, .25, 8)]); fruit = both(lambda s: [ball(.23, (1, 1, .5), (-.04, s * .44, .99), .25, 6, s + 2, 2)])
    return [('fur', fuse(B, .038, 230)), ('bale', obj(join(pan))), ('rug', obj(join([box(.6, .62, .06, (-.04, 0, 1.08))]))), ('fruit', thin(obj(join(fruit)), 50))]
def sheep(): # fat-tailed sheep, 0.75 m
    B = [ball(.27, (1.45, .9, .95), (0, 0, .5), .18, 5, 1), ball(.14, (.9, 1.3, 1), (-.42, 0, .5), .15, 5, 4, 2)]; H = limb([((.32, 0, .6), .13), ((.45, 0, .74), .09)], 6) + [tube((.44, 0, .77), (.66, 0, .64), .08, .05, 6)] + both(lambda s: [tube((.45, s * .06, .78), (.44, s * .17, .72), .03, .015, 4)]) + [tube((x, s * .12, .34), (x, s * .12, 0), .045, .035, 5) for x in (.24, -.24) for s in (-1, 1)]
    return [('fur', fuse(B, .05, 110)), ('hair', thin(obj(join(H)), 90))]

# ---------- people ---------- 1.75 m, front towards +X. A long robe, a sash, sleeves; what they hold is the zone prop
ARMS = { # shoulder, elbow, hand on each side (y > 0 = left)
    'stand': [((0, .22, 1.42), (-.02, .33, 1.14), (.17, .1, 1.1)), ((0, -.22, 1.42), (-.02, -.33, 1.14), (.17, -.08, 1.06))], 'merchant': [((0, .22, 1.42), (.12, .37, 1.18), (.42, .36, 1.22)), ((0, -.22, 1.42), (.08, -.38, 1.2), (.32, -.5, 1.4))],
    'porter': [((0, .22, 1.42), (.02, .42, 1.6), (-.02, .27, 1.9)), ((0, -.22, 1.42), (-.05, -.34, 1.14), (.05, -.33, .88))], 'walk': [((0, .22, 1.42), (-.15, .3, 1.16), (-.06, .3, .92)), ((0, -.22, 1.42), (.14, -.32, 1.2), (.4, -.3, 1.22))],
    'lady': [((0, .2, 1.4), (.08, .32, 1.14), (.28, .2, 1.05)), ((0, -.2, 1.4), (.08, -.32, 1.14), (.28, -.2, 1.05))], 'guard': [((0, .22, 1.42), (.1, .34, 1.17), (.32, .22, 1.2)), ((0, -.22, 1.42), (.08, -.34, 1.15), (.32, -.2, 1.05))],
    'sit': [((0, .22, 1.42), (.1, .36, 1.16), (.36, .3, .98)), ((0, -.22, 1.42), (.08, -.36, 1.16), (.3, -.14, 1.1))], 'lute': [((0, .22, 1.42), (.12, .42, 1.2), (.32, .5, 1.32)), ((0, -.22, 1.42), (.1, -.38, 1.14), (.3, -.1, 1.1))], 'daf': [((0, .22, 1.42), (.12, .4, 1.3), (.26, .26, 1.5)), ((0, -.22, 1.42), (.12, -.4, 1.28), (.28, -.2, 1.4))] }
def person(kind):
    sit = kind in ('sit', 'lute', 'daf'); z = -.72 if sit else 0; up = lambda p: (p[0], p[1], p[2] + z)
    if sit: low = [ball(.36, (1.05, 1.35, .42), (.1, 0, .15))] + both(lambda s: [ball(.17, (1.1, 1, .8), (.18, s * .36, .14), 0, 1, 0, 2)]) + [tube((0, 0, .15), (0, 0, .45), .24, .18, 9)]
    elif kind == 'walk': low = [tube((0, 0, 1.0), (.0, 0, .45), .18, .23, 9), tube((.02, .1, .6), (.24, .1, .1), .15, .13, 7), tube((0, -.1, .6), (-.2, -.1, .12), .15, .13, 7)]
    else: low = [tube((0, 0, .06), (0, 0, 1.05), .29 if kind == 'lady' else .25, .16, 10), tube((.05, 0, .05), (.03, 0, .5), .27, .22, 10)]
    top = low + [ball(.2, (.85, 1.05, 1.15), up((0, 0, 1.27))), ball(.13, (.85, 1.75, .75), up((0, 0, 1.43))), ball(.17, (.95, 1.05, .8), up((0, 0, 1.02)))]
    skin = [ball(.115, (1, .9, 1.2), up((.025, 0, 1.62))), tube(up((0, 0, 1.45)), up((.01, 0, 1.56)), .055, .055, 6)]
    for a, b, c in ARMS[kind]: a, b, c = up(a), up(b), up(c); m = Vector(b).lerp(Vector(c), .72); top += [tube(a, b, .075, .07, 7), tube(b, m, .07, .095, 7)]; skin += [tube(m, c, .045, .04, 6), ball(.055, (1, 1, 1), c, 0, 1, 0, 2)]
    hair = [ball(.1, (.8, .95, 1.0), up((-.045, 0, 1.6)), 0, 1, 0, 2)]; hat = []; prop = []; trim = [tube(up((0, 0, .98)), up((0, 0, 1.08)), .2, .195, 7)]
    if kind != 'lady': hair.append(ball(.085, (.75, .85, 1.35), up((.085, 0, 1.51)), .1, 6, 1, 2)) # the beard
    if kind in ('stand', 'lute', 'walk'): hat = [ball(.135, (1, 1, .95), up((-.01, 0, 1.73)), 0, 1, 0, 2)] # felt cap
    elif kind == 'guard': hat = [tube(up((0, 0, 1.68)), up((0, 0, 1.86)), .13, .15, 9)] # fluted tiara
    elif kind == 'lady': top += [ball(.15, (.95, 1.0, 1.12), up((-.045, 0, 1.63))), tube(up((-.09, 0, 1.6)), (-.16, 0, .75), .13, .2, 8)] # the veil falls down the back
    else: hat = [ball(.165, (1, 1, .5), up((-.01, 0, 1.72)), .12, 5, 2, 2), ball(.1, (1, 1, .8), up((-.01, 0, 1.78)), 0, 1, 0, 2)] # turban
    if kind == 'porter': prop = [ball(.2, (1, 1, 1.15), (-.03, .2, 1.98), 0, 1, 0, 2), tube((-.03, .2, 2.16), (-.03, .2, 2.32), .07, .11, 7)]
    if kind == 'walk': prop = [tube((.42, -.3, 0), (.4, -.3, 1.62), .022, .022, 4)]
    if kind == 'lady': prop = [tube((.32, 0, .92), (.33, 0, 1.12), .16, .22, 8), ball(.19, (1, 1, .5), (.33, 0, 1.12), .25, 7, 3, 2)]
    if kind == 'guard': prop = [tube((.36, .22, 0), (.36, .22, 2.25), .022, .022, 4), tube((.36, .22, 2.25), (.36, .22, 2.5), .055, .005, 4), tube((-.22, .1, 1.05), (-.26, -.12, 1.62), .07, .08, 6)] # spear, quiver
    if kind == 'lute': prop = [ball(.17, (.6, 1.25, 1), up((.3, -.16, 1.02)), 0, 1, 0, 2), tube(up((.32, 0, 1.08)), up((.34, .68, 1.42)), .028, .022, 4)]
    if kind == 'daf': prop = [tube(up((.27, .03, 1.47)), up((.33, .03, 1.47)), .25, .25, 12)]
    out = [('coat', fuse(top, .033, 150)), ('skin', fuse(skin, .028, 56)), ('hair', thin(obj(join(hair)), 26)), ('trim', obj(join([] if sit else trim)))]
    if hat: out.append(('hat', thin(obj(join(hat)), 24)))
    if prop: out.append(('prop', thin(obj(join(prop)), 48)))
    return [p for p in out if len(p[1].data.polygons)]

# ---------- palace sculpture ----------
def bullhead(at, k, horn=1): # head and neck stump of a bull looking along +X, at = the poll
    x, y, h = at; p = lambda a, b, c: (x + a * k, y + b * k, h + c * k)
    return [ball(.34 * k, (1, .9, .95), p(0, 0, 0)), tube(p(.05, 0, -.02), p(.62, 0, -.3), .28 * k, .19 * k, 8), ball(.2 * k, (.8, 1.05, .85), p(.62, 0, -.3))] + both(lambda s: [tube(p(-.08, s * .26, .08), p(-.12, s * .58, .1), .1 * k, .04 * k, 5)]), both(lambda s: limb([(p(-.02, s * .16, .24), .085 * k), (p(.02, s * .38, .48), .065 * k), (p(.14, s * .34, .82), .02 * k)], 6))
def protome(far=0): # half of a double-bull capital, from the axis to the muzzle (3.1 m): kneeling forelegs, chest with its curls, collar, gilded horns; the beam rests on the back, at y = 0
    H, horns = bullhead((2.25, 0, .72), 1.0)
    B = [ball(.95, (1.35, .82, .8), (.75, 0, -.8)), ball(.75, (.95, .95, 1.05), (1.55, 0, -.7)), box(1.2, 1.5, 1.5, (.55, 0, -.8))] + limb([((1.5, 0, -.35), .66), ((2.1, 0, .45), .42), ((2.25, 0, .7), .32)], 9) + H
    B += both(lambda s: limb([((1.5, s * .5, -1.15), .33), ((2.45, s * .52, -1.05), .22), ((2.3, s * .52, -1.55), .15), ((1.6, s * .54, -1.6), .14)], 7))
    col = [tube((1.72, 0, -.02), (1.92, 0, .22), .66, .56, 10)]
    return [('stone', fuse(B, .09, 90 if far else 330)), ('gold', thin(obj(join(horns if far else horns + col)), 16 if far else 90))]
def lamassu(): # winged guardian of the Gate, front towards +X, 5.6 m high and 6 m long: bull's body, great wing swept up along the flank. Two heads to choose from: human (curled beard, horned crown) or bull
    B = [ball(1.05, (1.75, .78, .85), (-.6, 0, 2.7)), ball(.95, (.95, .92, 1.15), (.95, 0, 2.75)), ball(.9, (.9, .88, 1), (-2.0, 0, 2.7))] + limb([((1.1, 0, 3.2), .72), ((1.35, 0, 4.1), .48)], 9)
    B += [t for x, k in ((1.45, .05), (.75, -.3), (-1.75, .1), (-2.35, -.25)) for s in (-1, 1) for t in limb([((x, s * .42, 2.2), .36), ((x + k * .4, s * .42, 1.2), .21), ((x + k, s * .42, .2), .17)], 7) + [ball(.27, (1.2, 1, .7), (x + k + .05, s * .42, .15), 0, 1, 0, 2)]] + limb([((-2.75, 0, 3.0), .14), ((-3.0, 0, 1.6), .1), ((-2.95, 0, .9), .18)], 6)
    wing = []
    for s in (-1, 1):
        for i in range(7): t = i / 6; wing.append(tube((.75 - t * .5, s * .84, 3.1 + t * .3), (-1.3 - t * .9 + t * t * .3, s * .92, 3.35 + t * 2.2), .2, .1, 5))
        wing.append(ball(.55, (1.1, .35, 1), (.6, s * .8, 3.15), 0, 1, 0, 2))
    face = [ball(.5, (.92, .88, 1.12), (1.55, 0, 4.45)), ball(.09, (1.2, .8, 1.6), (2.02, 0, 4.42), 0, 1, 0, 2)] + both(lambda s: [ball(.12, (.7, .8, 1.2), (1.5, s * .46, 4.4), 0, 1, 0, 2)])
    beard = [ball(.42, (.85, .95, 1), (1.72, 0, 4.0), .1, 5, 1), tube((1.75, 0, 4.0), (1.68, 0, 3.2), .4, .3, 8), ball(.42, (.9, 1.25, .95), (1.1, 0, 4.2), .12, 5, 2)]; crown = [tube((1.5, 0, 4.85), (1.5, 0, 5.45), .5, .54, 12)]
    band = [tube((1.5, 0, 4.82), (1.5, 0, 4.95), .54, .54, 12), tube((1.5, 0, 5.42), (1.5, 0, 5.6), .57, .6, 12)] + both(lambda s: limb([((1.9, s * .3, 4.95), .07), ((2.06, s * .2, 5.15), .06), ((2.02, s * .05, 5.32), .03)], 4)); H, horns = bullhead((1.6, 0, 4.4), 1.25)
    return [('stone', fuse(B, .1, 420)), ('wing', thin(obj(join(wing)), 200)), ('face', fuse(face, .07, 110)), ('beard', fuse(beard, .09, 100)), ('crown', obj(join(crown))), ('gold', thin(obj(join(band)), 120)), ('bull', fuse(H, .09, 150)), ('horns', thin(obj(join(horns)), 40))]
def lionbull(): # the lion bringing down the bull, emblem of the stairs, 4 x 3 m, for the low relief: the bull rears and looks back, the lion bites its haunch
    B = [ball(.62, (1.55, .8, .85), (.1, 0, 1.4)), ball(.55, (.95, .85, 1.1), (.95, 0, 1.75))] + limb([((1.1, 0, 2.0), .42), ((1.35, 0, 2.55), .3)], 8) + [tube((1.35, 0, 2.65), (.85, 0, 2.55), .24, .15, 7)]
    B += limb([((1.25, .1, 1.5), .22), ((1.85, .1, 1.75), .13), ((1.75, .1, 1.2), .09)]) + limb([((1.2, -.1, 1.45), .22), ((1.75, -.1, 1.25), .13), ((1.6, -.1, .75), .09)]) + limb([((-.45, .1, 1.1), .26), ((-.2, .1, .6), .13), ((-.35, .1, .05), .1)]) + limb([((-.55, -.1, 1.1), .26), ((-.75, -.1, .6), .13), ((-.95, -.1, .05), .1)])
    L = [ball(.42, (1.5, .8, .85), (-1.1, 0, 1.75), 0, 1, 0, 2)] + limb([((-.75, .1, 1.9), .22), ((-.25, .12, 2.1), .14), ((.1, .12, 1.95), .12)]) + limb([((-1.5, 0, 1.55), .24), ((-1.15, .05, .95), .14), ((-1.55, .05, .5), .1), ((-1.35, .05, .1), .11)]) + limb([((-1.6, 0, 1.6), .22), ((-1.75, -.05, .95), .13), ((-1.95, -.05, .1), .11)]) + limb([((-1.7, 0, 1.8), .07), ((-2.05, 0, 2.3), .06), ((-1.85, 0, 2.6), .09)], 5) + [tube((-.55, 0, 2.2), (-.15, 0, 2.02), .24, .17, 7)]
    return [('bull', fuse(B, .07, 230)), ('lion', fuse(L, .07, 200)), ('mane', thin(obj(ball(.42, (.95, .8, 1), (-.72, 0, 2.2), .3, 4, 2)), 50)), ('gold', obj(join(limb([((1.4, 0, 2.85), .07), ((1.62, 0, 3.05), .05), ((1.5, 0, 3.25), .02)], 5))))]
def couchant(): # bull lying on its plinth, 3.2 m, head up
    H, horns = bullhead((1.2, 0, 1.75), .8); B = [ball(.6, (1.75, .85, .85), (-.3, 0, .55)), ball(.55, (1, .92, 1.05), (.6, 0, .65))] + limb([((.7, 0, .9), .46), ((1.12, 0, 1.6), .28)], 8) + H + both(lambda s: limb([((.7, s * .4, .4), .22), ((1.35, s * .44, .3), .15), ((.8, s * .46, .1), .1)]) + limb([((-1.0, s * .4, .5), .3), ((-.4, s * .54, .2), .17), ((-1.1, s * .56, .1), .1)]))
    return [('stone', fuse(B, .07, 260)), ('gold', thin(obj(join(horns + [tube((.88, 0, 1.12), (.98, 0, 1.28), .42, .36, 9)])), 60))]

MAIN = [(1, (1.3, 1, 1), (0, 0, .45), 14), (.55, (1.2, 1, .9), (1.2, -.5, .2), 9), (.42, (1, 1.2, .8), (-1.1, -.6, .14), 8)]; TALL = [(1, (.9, 1, 1.5), (0, 0, .7), 14), (.75, (1, .9, 1), (.75, .5, .3), 10)]
SETS = {'rock0': [('stone', thin(outcrop(3, MAIN), 130))], 'rock1': [('stone', thin(outcrop(5, TALL), 110))], 'cypress': cypress(), 'cypressFar': cypress(1), 'poplar': poplar(), 'plane': plane(), 'planeFar': plane(1), 'fruitree': fruitree(), 'fruitreeFar': fruitree(1), 'bush': bush(),
    'camel': camel(), 'camelSit': camel(1), 'horse': horse(), 'donkey': donkey(), 'sheep': sheep(), 'protome': protome(), 'protomeFar': protome(1), 'lamassu': lamassu(), 'lionbull': lionbull(), 'couchant': couchant()}
SETS.update({k: person(k) for k in ARMS})
export(SETS, 'perse')
