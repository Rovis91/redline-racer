# The sculpted shapes of "piliers" (Sky Pillars), modelled by script: boulders, visitors, macaques, cranes, eagle, guardian lion, stone tortoise and its stele, incense burner, tour coach, minibus, cable-car cabin, lantern, viewing binoculars.
# The pillars, cliffs and plants are drawn in code (src/maps/piliers/shapes-piliers-roche.js, shapes-piliers-arbres.js).
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/piliers.py -- src/maps/piliers/shapes-piliers-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def thin(o, tris): return bake(o, ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=min(1, tris / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))))
def chain(pts, radii, n=7): return [tube(a, b, r0, r1, n) for a, b, r0, r1 in zip(pts, pts[1:], radii, radii[1:])]
def tri(bms): return obj(join(bms))
def dome(r, h, at, n=10): # a shallow cone of cloth: umbrella
    bm = bmesh.new(); x, y, z = at; top = bm.verts.new((x, y, z + h)); R = [bm.verts.new((x + math.cos(i / n * math.tau) * r, y + math.sin(i / n * math.tau) * r, z)) for i in range(n)]; M = [bm.verts.new((x + math.cos(i / n * math.tau) * r * .55, y + math.sin(i / n * math.tau) * r * .55, z + h * .75)) for i in range(n)]
    for i in range(n): j = (i + 1) % n; bm.faces.new((M[i], M[j], top)); bm.faces.new((R[i], R[j], M[j], M[i])); bm.faces.new((R[j], R[i], top))
    return bm
def prof(P, w0, w1): # an extruded side profile: points (along +Y, up), half-widths at the sill and at the roof
    bm = bmesh.new(); hi = max(p[1] for p in P); lo = min(p[1] for p in P); S = [[bm.verts.new((s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), y, z)) for y, z in P] for s in (-1, 1)]
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
    bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm

# ---------- visitors, 1.75 m, front to +X. Zones: haut (their top) and bas (trousers), picked by the placement; toile = umbrella or cap ----------
def visitor(kind): # 0 standing with a backpack, 1 walking under a sun umbrella, 2 taking a picture, 3 waving, 4 seated (0.46 m)
    P = {}; [P.setdefault(z, []).append(o) for z, o in person({3: 2, 4: 1}.get(kind, 0))]; n = {'pantalon': 58, 'chemise': 84, 'peau': 64, 'noir': 24}; name = {'pantalon': 'bas', 'chemise': 'haut'}
    if kind in (1, 2): # other arms than the kit's: rebuilt from the trunk
        top = [ball(.2, (.8, 1.05, 1.1), (0, 0, 1.3)), ball(.17, (.85, 1.05, .9), (0, 0, 1.03)), ball(.13, (.8, 1.7, .7), (0, 0, 1.43))]; skin = [ball(.125, (1, .92, 1.15), (.02, 0, 1.63)), tube((0, 0, 1.45), (.01, 0, 1.56), .055, .055)]
        A = [((0, .25, 1.42), (.18, .3, 1.2), (.3, .16, 1.38)), ((0, -.25, 1.42), (-.02, -.33, 1.13), (.1, -.33, .88))] if kind == 1 else [((0, s * .25, 1.42), (.2, s * .3, 1.24), (.36, s * .08, 1.52)) for s in (-1, 1)]
        for a, b, c in A: top.append(tube(a, b, .07, .055, 7)); skin += [tube(b, c, .05, .04, 7), ball(.055, (1, 1, 1), c)]
        P['chemise'] = [fuse(top, .03, 130)]; P['peau'] = [fuse(skin, .026, 120)]
    out = [(name.get(z, z), thin(o, n[z])) for z, l in P.items() if z in n for o in l]; z1 = -.36 if kind == 4 else 0
    hair = tri([ball(.135, (1, 1, .8), (-.02, 0, 1.69 + z1), 0, 1, 0, 1)])
    if kind == 0: return out + [('noir', hair), ('toile', bevel(box(.2, .32, .46, (-.25, 0, 1.24)), .05))]
    if kind == 1: return out + [('noir', hair), ('toile', tri([dome(.62, .26, (.2, .12, 1.9), 8)])), ('noir', tri([tube((.3, .16, 1.3), (.2, .12, 2.14), .014, .014, 3)]))]
    if kind == 2: return out + [('noir', hair), ('noir', tri([box(.05, .17, .1, (.42, 0, 1.56))])), ('toile', bevel(box(.12, .22, .2, (.1, -.27, 1.0)), .03))]
    return out + [('toile', tri([tube((.02, 0, 1.7 + z1), (.02, 0, 1.72 + z1), .22, .22, 8), tube((.02, 0, 1.71 + z1), (.01, 0, 1.84 + z1), .14, .1, 8)]))]

# ---------- animals: head towards +X ----------
def macaque(kind): # 0 seated, 0.62 m, 1 on four legs, 0.6 m at the back: thick grey-brown fur, a bare pink face, short tail
    if kind: b = [ball(.2, (1.55, .85, .95), (0, 0, .42), .08, 5), ball(.13, (1, .95, 1), (.36, 0, .56), 0, 1, 0, 2), tube((.18, 0, .46), (.34, 0, .55), .13, .1, 7)] + [t for x in (-.2, .22) for s in (-1, 1) for t in chain([(x, s * .1, .36), (x + .05 * s, s * .11, .18), (x + .04, s * .11, .02)], [.075, .05, .045], 6)] + chain([(-.3, 0, .46), (-.42, 0, .42), (-.46, 0, .26)], [.04, .035, .03], 5); f = (.45, 0, .55)
    else: b = [ball(.2, (.95, .95, 1.25), (0, 0, .27), .08, 5), ball(.135, (1, 1, 1), (.06, 0, .62), 0, 1, 0, 2), tube((0, 0, .4), (.04, 0, .58), .13, .11, 7)] + [t for s in (-1, 1) for t in chain([(.02, s * .16, .44), (.2, s * .22, .3), (.27, s * .1, .16)], [.07, .055, .045], 6) + chain([(0, s * .13, .1), (.27, s * .19, .2), (.33, s * .17, .02)], [.1, .07, .05], 6)] + chain([(-.17, 0, .1), (-.32, 0, .04)], [.045, .03], 5); f = (.15, 0, .61)
    return [('poil', fuse(b, .032, 170)), ('peau', tri([ball(.095, (.65, 1, 1), f, 0, 1, 0, 1)])), ('noir', tri([box(.02, .03, .02, (f[0] + .06, s * .035, f[2] + .025)) for s in (-1, 1)]))]
def crane(): # red-crowned crane, 1.45 m, standing on one leg, neck in an S
    b = [ball(.2, (1.6, .8, .85), (0, 0, .82), 0, 1, 0, 2)] + chain([(.24, 0, .9), (.42, 0, 1.05), (.36, 0, 1.22), (.44, 0, 1.36)], [.09, .05, .04, .045], 6) + [ball(.06, (1.2, .9, 1), (.46, 0, 1.38), 0, 1, 0, 1)]
    return [('blanc', fuse(b, .035, 90)), ('noir', tri(chain([(-.2, 0, .86), (-.42, 0, .72), (-.5, 0, .55)], [.13, .11, .03], 5) + [tube((.02, .05, .7), (.03, .05, 0), .016, .014, 3), tube((0, -.05, .7), (.14, -.05, .5), .016, .014, 3), tube((.52, 0, 1.38), (.7, 0, 1.35), .02, .005, 4), tube((.33, 0, 1.1), (.36, 0, 1.22), .056, .048, 5)])), ('rouge', tri([ball(.045, (1.2, .9, .6), (.45, 0, 1.43), 0, 1, 0, 1)]))]
def glide(kind): # wings open, nose to +X, 1 m of half-span per unit: 0 eagle (broad fingered wings, fan tail), 1 crane (long neck, trailing legs)
    bm = bmesh.new(); W = [(.2, -.14, 0, 0), (.24, -.14, .4, .1), (.16, -.12, .75, .12), (.04, -.1, 1, .07)] if kind else [(.24, -.2, 0, 0), (.27, -.2, .45, .1), (.2, -.2, .78, .15), (.08, -.14, 1, .2)]
    for s in (-1, 1):
        L = [(bm.verts.new((a, s * y, z)), bm.verts.new((b, s * y, z))) for a, b, y, z in W]
        for p, q in zip(L, L[1:]): bm.faces.new((p[0], q[0], q[1], p[1]))
        if not kind: [bm.faces.new([bm.verts.new(v) for v in ((.2 - i * .1, s * .78, .15), (.12 - i * .1, s * .78, .15), (.08 - i * .13, s * (1.08 - i * .05), .24))]) for i in range(4)]
    tail = bmesh.new(); tail.faces.new([tail.verts.new(v) for v in (((-.2, .04, 0), (-.2, -.04, 0), (-.5, -.16, -.01), (-.5, .16, -.01)) if not kind else ((-.2, .03, 0), (-.2, -.03, 0), (-.75, -.03, -.02), (-.75, .03, -.02)))])
    body = chain([(-.28, 0, 0), (0, 0, .01), (.26, 0, .02)] + ([(.6, 0, .03), (.75, 0, .02)] if kind else [(.38, 0, .01)]), [.03, .1, .07] + ([.03, .01] if kind else [.02]), 6)
    return [('plume', tri([bm, tail] + body))]

# ---------- stone and bronze ----------
def lion(): # guardian, 2.9 m with its plinth, looking to -X, a paw on a ball
    P = [ball(.52, (1.25, .85, 1.05), (.25, 0, 1.55)), ball(.42, (1, 1, 1.25), (-.25, 0, 1.85)), ball(.46, (1, 1.1, 1), (-.42, 0, 2.5)), box(.36, .5, .3, (-.86, 0, 2.38)), ball(.2, (.8, 1.7, .6), (-.95, 0, 2.52), 0, 1, 0, 2)]
    P += [tube((-.38, s * .34, 1.9), (-.62, s * .36, 1.02), .19, .17, 8) for s in (-1, 1)] + [ball(.22, (1.4, 1, .6), (-.72, .36, 1.1), 0, 1, 0, 2), ball(.24, (1, 1, 1), (-.78, -.36, 1.22), 0, 1, 0, 2)] + [ball(.36, (1.3, .7, .9), (.42, s * .36, 1.25), 0, 1, 0, 2) for s in (-1, 1)]
    P += [ball(.17, (1, 1, 1), (math.cos(a) * .12 - .12, math.sin(a) * .5, 2.5 + math.cos(a * 1.7) * .32), 0, 1, 0, 1) for a in (-2.4, -1.9, -1.2, 1.2, 1.9, 2.4)] + [ball(.15, (1, 1, 1), (-.08, y, z), 0, 1, 0, 1) for y, z in ((0, 2.9), (.28, 2.8), (-.28, 2.8), (.2, 2.2), (-.2, 2.2))] + chain([(.75, 0, 1.4), (.95, 0, 1.9), (.75, 0, 2.3)], [.14, .2, .06], 7)
    return [('stone', fuse(P, .06, 400)), ('stone', bevel(join([box(2.1, 1.35, .5, (0, 0, .1)), box(1.75, 1.05, .45, (0, 0, .5)), box(1.95, 1.2, .24, (0, 0, .86))]), .05)), ('dark', tri([box(.1, .34, .07, (-1.03, 0, 2.3))] + [box(.06, .1, .1, (-.86, s * .2, 2.62)) for s in (-1, 1)]))]
def tortoise(): # stone tortoise 3 m long that carries a stele, 4 m high in all, head to -X
    P = [ball(1, (1.25, .95, .6), (.1, 0, .55), 0, 1, 0, 3), tube((-.9, 0, .6), (-1.5, 0, 1.05), .32, .26, 8), ball(.33, (1.25, .9, .85), (-1.7, 0, 1.15), 0, 1, 0, 2)] + [ball(.34, (1.1, 1, .7), (x, s * .85, .2), 0, 1, 0, 2) for x in (-.65, .85) for s in (-1, 1)] + [tube((1.2, 0, .4), (1.6, .1, .15), .2, .06, 6), box(1.15, 1.35, .3, (.1, 0, 1.12))]
    return [('stone', fuse(P, .085, 260)), ('stone', bevel(join([box(3.6, 2.4, .5, (-.05, 0, -.15)), box(.36, 1.15, 2.3, (.1, 0, 2.3)), box(.46, 1.35, .45, (.1, 0, 3.6)), box(.42, .95, .25, (.1, 0, 3.92))]), .06)), ('dark', tri([box(.38, .8, 1.7, (.1, 0, 2.3))]))]
def burner(): # incense burner of a temple court, 3.4 m: a bronze cauldron on three legs, two handles, a small two-tier canopy
    n = 10; L = [(.5, .75), (.85, .95), (.95, 1.3), (.8, 1.62), (.98, 1.72)]; b = [tube((0, 0, z0), (0, 0, z1), r0, r1, n) for (r0, z0), (r1, z1) in zip(L, L[1:])] + [t for a in (0, 2.09, 4.19) for t in chain([(math.cos(a) * .62, math.sin(a) * .62, .95), (math.cos(a) * .85, math.sin(a) * .85, .5), (math.cos(a) * .7, math.sin(a) * .7, 0)], [.2, .13, .17], 6)]
    b += [t for s in (-1, 1) for t in chain([(0, s * .9, 1.6), (0, s * 1.2, 1.85), (0, s * 1.12, 2.15), (0, s * .85, 2.0)], [.08, .08, .08, .05], 5)] + [tube((math.cos(a) * .72, math.sin(a) * .72, 1.7), (math.cos(a) * .72, math.sin(a) * .72, 2.6), .05, .05, 4) for a in (.8, 2.36, 3.93, 5.5)] + [tube((0, 0, 2.55), (0, 0, 2.95), 1.2, .35, 6), tube((0, 0, 2.95), (0, 0, 3.15), .3, .3, 6), tube((0, 0, 3.12), (0, 0, 3.4), .6, .1, 6)]
    return [('dark', tri(b)), ('brass', tri([ball(.13, (1, 1, 1.4), (0, 0, 3.5), 0, 1, 0, 1), tube((0, 0, 1.68), (0, 0, 1.75), 1.02, 1.02, n)] + [tube((x, 0, 1.7), (x, .03, 2.15), .02, .02, 3) for x in (-.3, 0, .28)])), ('stone', bevel(box(2.6, 2.6, .5, (0, 0, -.1)), .06))]

# ---------- machines ----------
def coach(): # tour coach, 12 m, nose to +Y (-Z of the game), 3.3 m high: glazed all round, raised windscreen, mirrors, roof units
    body = bevel(prof([(-6, .42), (5.75, .42), (6, .75), (6, 1.55), (5.72, 3.02), (5.35, 3.22), (-5.8, 3.22), (-6, 3.0)], 1.27, 1.2), .07); belt = tri([box(2.58, 11.9, .34, (0, -.02, 1.02))] + [box(2.52, 1.6, .02, (0, -4.2, 1.35))])
    glass = [box(2.53, 10.4, .98, (0, -.45, 2.2)), prof([(5.2, 1.5), (6.03, 1.5), (5.78, 2.9), (5.2, 2.9)], 1.2, 1.12), box(1.9, .1, .8, (0, -5.98, 2.4))]; post = [box(2.55, .12, 1.0, (0, y, 2.2)) for y in (-3.9, -1.9, .1, 2.1, 4.1)]
    dark = [tube((s * .85, y, .5), (s * 1.3, y, .5), .5, .5, 11) for y in (3.75, -3.1) for s in (-1, 1)] + [box(2.3, .1, .22, (0, 6.02, .6))] + [t for s in (-1, 1) for t in (tube((s * 1.1, 5.8, 2.9), (s * 1.5, 6.15, 2.75), .035, .035, 4), box(.12, .2, .42, (s * 1.52, 6.15, 2.5)))]
    pale = [tube((s * 1.29, y, .5), (s * 1.32, y, .5), .26, .26, 8) for y in (3.75, -3.1) for s in (-1, 1)] + [box(.42, .06, .2, (s * .85, 6.02, .98)) for s in (-1, 1)]
    return [('coque', body), ('coque', bevel(join([box(1.7, 2.2, .24, (0, 1.6, 3.3)), box(1.5, 1.5, .2, (0, -3, 3.3))]), .06)), ('bande', belt), ('pane', tri(glass)), ('coque', tri(post)), ('tire', tri(dark)), ('white', tri(pale))]
def van(): # minibus, 5.2 m, nose to +Y
    body = bevel(prof([(-2.6, .38), (2.45, .38), (2.62, .6), (2.6, 1.0), (2.2, 1.18), (1.45, 1.98), (1.1, 2.1), (-2.5, 2.1), (-2.6, 1.9)], .98, .86), .07); glass = [prof([(-2.3, 1.22), (1.4, 1.22), (1.16, 1.8), (-2.3, 1.8)], .965, .915), prof([(1.42, 1.2), (2.2, 1.21), (1.46, 1.97), (1.3, 1.9)], .84, .76), box(1.4, .06, .5, (0, -2.6, 1.55))]
    return [('coque', body), ('pane', tri(glass)), ('bande', tri([box(1.99, 4.7, .16, (0, -.1, .85))])), ('coque', tri([box(1.95, .1, .62, (0, y, 1.5)) for y in (-1.1, .3)])), ('tire', tri([tube((s * .7, y, .36), (s * 1.0, y, .36), .36, .36, 10) for y in (1.6, -1.6) for s in (-1, 1)])), ('white', tri([box(.3, .06, .16, (s * .66, 2.62, .78)) for s in (-1, 1)]))]
def cabin(): # cable-car cabin for eight, 2.6 m: rounded shell glazed all round, the hanger bent over the roof, grip on the cable at the origin
    shell = bevel(join([box(2.3, 2.0, .85, (0, 0, -5.0)), box(2.35, 2.05, .3, (0, 0, -3.3)), box(1.6, 1.3, .16, (0, 0, -3.1))]), .16); post = [box(.14, .14, 1.35, (x * 1.08, y * .92, -4.0)) for x in (-1, 1) for y in (-1, 1)] + [box(.1, 1.96, 1.35, (0, 0, -4.0))]
    steel = chain([(0, 0, 0), (0, .5, -.5), (0, .5, -2.2), (0, 0, -3.05)], [.09, .08, .08, .1], 6) + [box(1.2, .22, .26, (0, 0, .05)), tube((-.45, -.12, .16), (-.45, .12, .16), .16, .16, 8), tube((.45, -.12, .16), (.45, .12, .16), .16, .16, 8), box(1.5, 2.16, .1, (0, 0, -5.45))]
    return [('cabin', shell), ('cabin', tri(post)), ('pane', bevel(box(2.2, 1.9, 1.3, (0, 0, -4.0)), .1)), ('steel', tri(steel)), ('white', tri([box(2.34, 2.04, .1, (0, 0, -4.72))]))]
def lantern(): # round paper lantern, 0.75 m, origin at its hook: ribs, two gilt caps, a tassel
    L = [(.16, -.12), (.3, -.22), (.36, -.4), (.3, -.58), (.16, -.68)]
    return [('lamp', tri([tube((0, 0, z0), (0, 0, z1), r0, r1, 8) for (r0, z0), (r1, z1) in zip(L, L[1:])])), ('brass', tri([tube((0, 0, -.05), (0, 0, -.14), .13, .18, 7), tube((0, 0, -.67), (0, 0, -.75), .18, .12, 7), tube((0, 0, -.75), (0, 0, -1.15), .035, .07, 4)]))]
def viewer(): # coin binoculars on a stand, 1.5 m, looking to +X
    return [('steel', tri([tube((0, 0, 0), (0, 0, .08), .26, .24, 8), tube((0, 0, .05), (0, 0, 1.12), .07, .055, 6), box(.1, .34, .1, (0, 0, 1.14))])), ('jaune', bevel(join([box(.42, .4, .26, (-.02, 0, 1.36))]), .07)), ('noir', tri([tube((.12, s * .11, 1.38), (.34, s * .11, 1.39), .085, .1, 7) for s in (-1, 1)] + [tube((-.2, s * .09, 1.38), (-.32, s * .09, 1.4), .05, .06, 6) for s in (-1, 1)]))]

MAIN = [(1, (1.3, 1, 1), (0, 0, .45), 13), (.6, (1.2, 1, .9), (1.2, -.5, .2), 8), (.42, (1, 1.2, .8), (-1.1, -.6, .14), 7)]; TALL = [(1, (.9, 1, 1.5), (0, 0, .7), 13), (.7, (1, .9, 1), (.75, .5, .3), 9)]; FLAT = [(1, (1.4, 1.2, .6), (0, 0, .2), 11), (.7, (1.2, 1, .7), (.3, .2, .6), 9)]
SETS = {'rock0': [('roche', thin(outcrop(13, MAIN), 100))], 'rock1': [('roche', thin(outcrop(6, TALL), 84))], 'rock2': [('roche', thin(outcrop(4, FLAT), 84))],
    **{'visitor%d' % k: visitor(k) for k in range(5)}, 'macaque0': macaque(0), 'macaque1': macaque(1), 'crane': crane(), 'glide0': glide(0), 'glide1': glide(1),
    'lion': lion(), 'tortoise': tortoise(), 'burner': burner(), 'coach': coach(), 'van': van(), 'cabin': cabin(), 'lantern': lantern(), 'viewer': viewer()}
export(SETS, 'piliers')
