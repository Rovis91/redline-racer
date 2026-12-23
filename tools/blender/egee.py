# The organic shapes of "egee", modelled by script: rocks, olive trees, cypress, bush, fishing boat, statue, islanders.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/egee.py -- src/maps/egee/shapes-egee-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def cypress(): # a flame of upright tufts
    rnd = random.Random(4); tufts = [ball(1, (.7, .7, 1.5), (0, 0, 2.3), .3, 1.3, 9), ball(1, (.95, .95, 3.4), (0, 0, 4.2), .3, 1.3, 2), ball(1, (.62, .62, 2.6), (.1, 0, 8.3), .3, 1.3, 5), ball(1, (.3, .3, 1.5), (0, .05, 11.1), .2, 1, 8)]
    for i in range(6): a = i * 1.05 + rnd.uniform(-.3, .3); tufts.append(ball(1, (.42, .42, 2), (math.cos(a) * .7, math.sin(a) * .7, 2.9 + i * .75), .2, 1.2, i))
    return [('leaf', fuse(tufts, .16, 130)), ('tronc', obj(tube((0, 0, -.8), (0, 0, 1.6), .3, .24, 6)))]
def bush(): return [('leaf', fuse([ball(.72, (1, 1, .75), (0, 0, .34), .35, 1.6, 1), ball(.5, (1, 1, .8), (.55, .2, .24), .35, 1.6, 2), ball(.46, (1, 1, .85), (-.4, -.45, .24), .35, 1.6, 3)], .09, 60))]
def boat(): # kaiki, 9 m, bow towards +X, origin at the waterline: hull drawn section by section, sheer rising to the stem, deck set below the gunwale
    ST = [(-4.4, .95, 1.05, -.35), (-3.3, 1.35, .92, -.55), (-1.4, 1.55, .85, -.6), (.8, 1.5, .92, -.6), (2.6, 1.1, 1.15, -.55), (3.9, .5, 1.5, -.35), (4.7, .06, 1.95, .5)] # x, half-width, gunwale, keel
    def shell(f0, f1, inner=0):
        bm = bmesh.new(); L = []
        for x, w, g, k in ST:
            pts = [(-w, g), (-w * .92, g * .55 + k * .1), (-w * .6, k * .7), (0, k), (w * .6, k * .7), (w * .92, g * .55 + k * .1), (w, g)]; L.append([bm.verts.new((x + (0 if x < 4 else (z - k) * .22), y, z)) for y, z in pts])
        for a, b in zip(L, L[1:]):
            for i in range(6): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        bm.faces.new(L[0]); bm.faces.new([v for v in reversed(L[-1])]); return bm
    hull = bake(obj(shell(0, 1)), ('SOLIDIFY', dict(thickness=.09)), ('TRIANGULATE', {}))
    deck = bmesh.new(); D = [[deck.verts.new((x, s * w * .94, g - .28)) for s in (-1, 1)] for x, w, g, k in ST[:-1]]
    for a, b in zip(D, D[1:]): deck.faces.new((a[0], b[0], b[1], a[1]))
    rail = [tube((a[0], s * (a[1] + .03), a[2]), (b[0] + (0 if b[0] < 4 else .3), s * (b[1] + .03), b[2]), .085, .085, 5) for a, b in zip(ST, ST[1:]) for s in (-1, 1)]
    cabin = bevel(join([box(2.1, 1.7, 1.55, (-1.9, 0, 1.35))]), .1); roof = bevel(join([box(2.6, 2.1, .16, (-1.85, 0, 2.2)), box(.5, .1, .5, (-.83, 0, 1.6))]), .05)
    gear = [tube((1, 0, .5), (.9, 0, 5.4), .1, .06, 6), tube((.95, 0, 1.9), (-1.2, 0, 3.9), .06, .05, 5), box(.2, 2.4, .12, (.2, 0, .72)), box(.2, 2, .12, (2.1, 0, .92))]
    lines = [tube((.9, 0, 5.3), (4.9, 0, 1.95), .025, .025, 3), tube((.9, 0, 5.3), (-4.4, 0, 1.05), .025, .025, 3)]
    glass = join([box(.05, 1.3, .5, (-.84, 0, 1.65)), box(1.3, 1.74, .45, (-1.9, 0, 1.65))])
    net = [ball(.5, (1.2, .9, .45), (-3.4, .1, .85), .3, 2, 3, 2)]
    return [('coque', hull), ('bois', obj(deck)), ('blanc', obj(join(rail))), ('blanc', cabin), ('bleu', roof), ('tronc', obj(join(gear + lines))), ('verre', obj(glass)), ('filet', bake(obj(join(net)), ('DECIMATE', dict(ratio=.2))))]
def statue(): # a draped kore, weight on one leg, one arm raised with a cup; 1.9 m, on a stepped plinth 1.5 m high
    P = [ball(.17, (1, .95, 1.2), (.03, .02, 2.02)), tube((.02, 0, 1.6), (.03, .01, 1.9), .085, .08), ball(.25, (1.25, .8, 1.1), (0, 0, 1.42)), ball(.2, (1.2, .85, 1), (.02, 0, 1.1)), ball(.23, (1.15, .9, .9), (.05, 0, .9)),
         tube((.3, 0, 1.55), (.47, .06, 1.22), .085, .07), tube((.47, .06, 1.22), (.33, .3, 1.02), .07, .055), tube((-.29, 0, 1.58), (-.52, .1, 1.72), .085, .07), tube((-.52, .1, 1.72), (-.5, .2, 2.08), .065, .05), tube((-.5, .2, 2.06), (-.5, .2, 2.2), .05, .13),
         tube((.12, 0, .9), (.13, .02, 0), .16, .14), tube((-.08, .04, .9), (-.17, .14, 0), .15, .13), ball(.19, (1.05, 1.1, .75), (.03, -.05, 2.1))]
    for i in range(9): a = -2.4 + i * .6; P.append(tube((.02 + math.cos(a) * .25, math.sin(a) * .2, 1.0), (math.cos(a) * .34, math.sin(a) * .28, -.02), .05, .075, 6))
    P.append(tube((-.27, -.12, 1.62), (.27, .16, .98), .085, .1, 8)); s = fuse(P, .03, 640)
    for v in s.data.vertices: v.co = Vector((-v.co.y, v.co.x, v.co.z + 1.5)) # its front towards +X
    return [('marbre', s), ('pierre', bevel(join([box(1.7, 1.7, .9, (0, 0, .05)), box(1.15, 1.15, .85, (0, 0, .85)), box(1.35, 1.35, .22, (0, 0, 1.39))]), .05))]

def goat(): # 1.2 m, head towards +X, horns swept back, beard
    body = [ball(.27, (1.55, .8, .95), (0, 0, .72), .12, 3, 1, 2), ball(.2, (1, .85, 1.1), (.34, 0, .78), 0, 1, 0, 2), tube((.4, 0, .82), (.6, 0, 1.12), .13, .085, 7), tube((.55, 0, 1.17), (.82, 0, 1.04), .1, .055, 7), tube((-.38, 0, .85), (-.52, 0, .98), .05, .03, 5)]
    body += [t for x in (-.3, .32) for s in (-1, 1) for t in (tube((x, s * .12, .65), (x - .02, s * .13, .34), .085, .05, 6), tube((x - .02, s * .13, .36), (x + .01, s * .13, 0), .045, .04, 6))] + [tube((.56, s * .07, 1.18), (.5, s * .24, 1.13), .045, .025, 5) for s in (-1, 1)]
    horn = [t for s in (-1, 1) for t in (tube((.58, s * .045, 1.22), (.48, s * .07, 1.42), .035, .028, 5), tube((.48, s * .07, 1.42), (.32, s * .1, 1.46), .028, .008, 5))] + [tube((.76, 0, 1.02), (.74, 0, .88), .035, .01, 5)]
    return [('poil', fuse(body, .035, 230)), ('tronc', obj(join(horn)))]
def scooter(): # 1.75 m, nose towards +X
    shell = [ball(.3, (1.35, .62, .85), (-.48, 0, .58), 0, 1, 0, 2), tube((-.2, 0, .3), (.42, 0, .3), .1, .1, 6), box(.62, .34, .07, (.1, 0, .27)), tube((.4, 0, .3), (.55, 0, .98), .13, .08, 8), box(.07, .44, .55, (.43, 0, .58)), ball(.17, (1.2, .55, .7), (.66, 0, .48), 0, 1, 0, 2)]
    dark = [wheel(.68, 0, .23, .23, .1), wheel(-.6, 0, .23, .23, .11), box(.62, .28, .1, (-.42, 0, .87)), tube((.52, -.33, 1.05), (.52, .33, 1.05), .028, .028, 5), box(.03, .16, .1, (.42, .32, 1.17))]
    return [('coque', fuse(shell, .035, 200)), ('noir', obj(join(dark))), ('blanc', obj(join([ball(.09, (.7, 1, 1), (.6, 0, 1.0), 0, 1, 0, 1), wheel(.68, 0, .23, .11, .13, 8), wheel(-.6, 0, .23, .11, .14, 8)])))]
def pickup(): # 4.6 m, nose towards +Y before the export (+Z of the game is -Y here)
    def prof(P, w0, w1): # an extruded side profile: points (along, up), half-widths at the sill and at the roof
        bm = bmesh.new(); hi = max(p[1] for p in P); lo = min(p[1] for p in P); S = [[bm.verts.new((s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), -y, z)) for y, z in P] for s in (-1, 1)]
        for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
        bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
    body = bevel(join([prof([(-2.3, .42), (2.22, .42), (2.3, .62), (2.24, .92), (1.35, 1.06), (-.35, 1.06), (-.35, .8), (-2.3, .8)], .9, .86), box(.09, 1.95, .42, (.84, 1.32, .98)), box(.09, 1.95, .42, (-.84, 1.32, .98)), box(1.76, .09, .42, (0, 2.26, .98))]), .05)
    cab = bevel(prof([(-.38, 1.0), (1.3, 1.02), (.82, 1.72), (-.28, 1.74)], .84, .68), .06)
    glass = [prof([(-.2, 1.12), (.42, 1.12), (.42, 1.62), (-.14, 1.62)], .845, .725), prof([(.5, 1.12), (1.02, 1.12), (.72, 1.62), (.5, 1.62)], .845, .725)]
    front = bmesh.new(); front.faces.new([front.verts.new(v) for v in ((-.68, -1.21, 1.18), (.68, -1.21, 1.18), (.6, -.915, 1.62), (-.6, -.915, 1.62))]); back = bmesh.new(); back.faces.new([back.verts.new(v) for v in ((.66, .372, 1.2), (-.66, .372, 1.2), (-.6, .31, 1.6), (.6, .31, 1.6))]) # panes, just out of the cab
    tyre = lambda y, s: tube((s * .74, y, .36), (s * .96, y, .36), .36, .36, 12)
    dark = [tyre(y, s) for y in (-1.45, 1.4) for s in (-1, 1)] + [box(1.8, .12, .16, (0, -2.32, .52)), box(1.3, .05, .2, (0, -2.29, .76))]; pale = [tube((s * .955, y, .36), (s * .985, y, .36), .19, .19, 8) for y in (-1.45, 1.4) for s in (-1, 1)] + [tube((s * .68, -2.27, .78), (s * .68, -2.33, .78), .11, .11, 8) for s in (-1, 1)]
    return [('coque', body), ('coque', cab), ('verre', obj(join(glass + [front, back]))), ('noir', obj(join(dark))), ('blanc', obj(join(pale))), ('bois', bevel(join([box(.8, .8, .5, (.3, .9, 1.1)), box(.7, .6, .42, (-.4, 1.65, 1.05))]), .04))]
def dinghy(): # turned over on the quay, 3.6 m along Z of the game: keel, ribs of the hull, a stern bench showing
    bm = bmesh.new(); L = []
    for y, w, h in [(-1.8, .55, .5), (-1.2, .72, .6), (0, .8, .64), (1, .62, .6), (1.6, .3, .48), (1.85, .04, .3)]: L.append([bm.verts.new((x * w, y, z * h + .02)) for x, z in ((-1, 0), (-.93, .45), (-.6, .85), (0, 1), (.6, .85), (.93, .45), (1, 0))])
    for a, b in zip(L, L[1:]):
        for i in range(6): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bm.faces.new(L[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return [('coque', bake(obj(bm), ('TRIANGULATE', {}))), ('blanc', obj(join([tube((0, -1.8, .54), (0, 1.1, .64), .05, .05, 5), tube((0, 1.1, .64), (0, 1.85, .33), .05, .04, 5)] + [tube((s * .57, -1.78, .06), (s * .82, 0, .06), .05, .05, 5) for s in (-1, 1)] + [tube((s * .82, 0, .06), (s * .3, 1.6, .06), .05, .05, 5) for s in (-1, 1)])))]

MAIN = [(1, (1.3, 1, 1), (0, 0, .45), 14), (.55, (1.2, 1, .9), (1.2, -.5, .2), 9), (.42, (1, 1.2, .8), (-1.1, -.6, .14), 8)]; LONG = [(1, (1.1, 1.5, .8), (0, .5, .3), 13), (.8, (1, 1.2, 1.15), (.2, -1, .4), 12), (.45, (1.1, 1, .8), (-1, .1, .14), 8)]
TALL = [(1, (.9, 1, 1.5), (0, 0, .7), 14), (.75, (1, .9, 1), (.75, .5, .3), 10), (.5, (1, 1, .8), (-.7, -.6, .15), 8)]; FLAT = [(1, (1.4, 1.2, .6), (0, 0, .2), 12), (.7, (1.2, 1, .7), (.3, .2, .6), 10)]
L0 = [(1.7, (0, 0, 4.1)), (1.25, (1.55, .2, 3.35)), (1.3, (-1.45, .4, 3.4)), (1.1, (.1, -1.45, 3.2))]; L1 = [(1.5, (.5, .1, 4.0)), (1.45, (-1.3, -.3, 3.3)), (1.15, (1.75, -.5, 3.1)), (1.1, (.2, 1.5, 3.3))]
SETS = {'rock0': [('roche', outcrop(3, MAIN))], 'rock1': [('roche', outcrop(11, LONG))], 'rock2': [('roche', outcrop(5, TALL))], 'rock3': [('roche', outcrop(8, FLAT))], 'stone': [('roche', outcrop(2, MAIN[:1]))],
    'olive0': olive(1, L0, .12), 'olive1': olive(5, L1, .12), 'olive2': olive(1, L0, .035, 16), 'cypress': cypress(), 'bush': bush(), 'boat': boat(), 'statue': statue(), 'person0': person(0), 'person1': person(1), 'person2': person(2), 'goat': goat(), 'scooter': scooter(), 'pickup': pickup(), 'dinghy': dinghy()}
export(SETS, 'egee')
