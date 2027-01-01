# What lives, grows and lies about in "extinction" (Extinction '66): the animals of Hell Creek, its trees, ferns and reeds, its dead wood, its rocks, banks and clay, its bones and eggs. The runner himself is in extinction-vehicle.py.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/extinction-living.py -- src/maps/extinction/shapes-extinction-living-blender.js
# Frame and volumes of london.py: metres, y up, z to the right; animals face +x, what has a face (bank, terrace, step) looks to +z. Origin on the ground. What is named rock... is fitted into 1 x 1 x 1 and stretched in the game.
# Three versions: as built, Far (london.LOW), and for the trees Afar, a post and a few solids (LOW = 9). The joints of the animals are in shapes-extinction-living.js, which bends them: move both.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import london
from london import *

def raw(K, zone, bm): K.z.setdefault(zone, []).append(K.put(bm)) # kept in every version, however small
def afar(): return london.LOW > 5
def moved(bm, x=0, y=0, z=0, ry=0, rz=0, s=1): # scales, tips round z, turns round y, moves
    for v in bm.verts:
        a, b, c = (q * s for q in v.co); a, b = a * cos(rz) - b * sin(rz), a * sin(rz) + b * cos(rz); v.co = Vector((x + a * cos(ry) + c * sin(ry), y + b, z - a * sin(ry) + c * cos(ry)))
    return bm
def flesh(P, n=12, e=2., step=.25, lump=0, seed=0): # a limb or a body: [x, y, z, half width, half height] along its line, rounded between the points; e: 2 an ellipse, more a square section (as in extinction-vehicle.py)
    Q = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; m = max(1, round(hypot(*(c[k] - b[k] for k in range(3))) / step))
        Q += [[.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)] for t in [j / m for j in range(m)]]
    Q.append(list(P[-1])); O = []
    for i, (x, y, z, w, h) in enumerate(Q):
        d = (Vector(Q[min(i + 1, len(Q) - 1)][:3]) - Vector(Q[max(i - 1, 0)][:3])).normalized(); s = (Vector((0, 0, 1)) - d * d.z).normalized(); t = s.cross(d); R = []
        for k in range(n):
            a = k / n * TAU; c, v = (abs(f) ** (2 / e) * (1 if f > 0 else -1) for f in (cos(a), sin(a))); p = Vector((x, y, z)) + s * c * max(w, .012) + t * v * max(h, .012)
            R.append(tuple(p + (p - Vector((x, y, z))) * lump * noise.noise(p * 2.6 + Vector((seed, 0, 0)))))
        O.append(R)
    return solid(O)
def spike(a, b, r, n=6, bow=(0, 0, 0)): m = [(p + q) / 2 + o for p, q, o in zip(a, b, bow)]; return hose([a, m, b], [r, r * .7, .006], n, 3) # a horn, a tooth, a claw
def hide(K, V, voxel, tris, zone='hide'): K.o.append((zone, fuse([K.put(b) for b in V], voxel, tris * .24 if london.LOW else tris)))

# ---------- animals ----------
def trike(K, calf=0): # Triceratops, 8 m, back at 3.2 m; the calf has short horns, a small frill and a big head
    b = .9 if calf else 1
    V = [flesh([(-3.9, 1.25, 0, .03, .04), (-3.3, 1.38, 0, .11, .13), (-2.6, 1.68, 0, .26, .32), (-1.9, 2.02, 0, .58, .72 * b), (-1.1, 2.2, 0, .9, 1.0 * b), (-.2, 2.16, 0, 1.06, 1.08 * b), (.6, 2.0, 0, 1.0, 1.0 * b), (1.3, 1.86, 0, .78, .84), (1.9, 1.86, 0, .56, .62), (2.3, 1.86, 0, .46, .52)], 18, 2.2, .2, .05),
         flesh([(1.95, 1.98, 0, .5, .46), (2.5, 1.9, 0, .5, .52), (2.95, 1.72, 0, .4, .46), (3.35, 1.52, 0, .25, .38), (3.72, 1.34, 0, .15, .28), (3.9, 1.22, 0, .08, .18)], 14, 2.3, .15)]
    for s in PM:
        V += [flesh([(1.05, 2.0, s * .62, .28, .5), (1.05, 1.55, s * .8, .3, .42), (.9, 1.02, s * .88, .22, .27), (1.08, .6, s * .8, .17, .19), (1.18, .22, s * .74, .17, .18), (1.2, .03, s * .74, .2, .22)], 10, 2.1, .16), flesh([(-1.15, 2.3, s * .5, .34, .62), (-1.05, 1.75, s * .76, .36, .6), (-.74, 1.2, s * .8, .26, .36), (-1.05, .78, s * .74, .19, .21), (-1.2, .4, s * .71, .17, .18), (-1.12, .03, s * .71, .22, .25)], 10, 2.1, .16),
              flesh([(2.3, 2.2, s * .38, .12, .12), (2.7, 2.22, s * .36, .15, .16), (3.0, 2.0, s * .3, .1, .12)], 8), flesh([(2.35, 1.62, s * .5, .08, .1), (2.55, 1.5, s * .6, .09, .1)], 7)]
        L = (.34, .22) if calf else (1.12, .62); K('horn', hose([(2.72, 2.26, s * .33), (2.72 + L[0] * .5, 2.3 + L[1] * .62, s * (.36 + .2 * L[0])), (2.72 + L[0], 2.3 + L[1], s * (.36 + .28 * L[0]))], [.14, .1, .012], 7, 3)) # brow horns, a metre long
        raw(K, 'eye', ball(.06, (1, 1, .7), (2.88, 2.02, s * .395), sub=1)); K('nostril', ball(.06, (1.2, .8, .5), (3.62, 1.5, s * .17), sub=1))
        K('claw', [blob(.085, (1.1, .8, .9), (x + .2, .07, z), sub=1) for x, z in ((1.2, s * .62), (1.22, s * .76), (1.16, s * .89), (-1.12, s * .58), (-1.08, s * .72), (-1.14, s * .86))])
    hide(K, V, .07, 1500 if not calf else 700)
    K('horn', spike((3.42, 1.8, 0), (3.66, 2.05 if calf else 2.2, 0), .13, 6)); K('bill', flesh([(3.6, 1.42, 0, .165, .25), (3.92, 1.24, 0, .1, .22), (4.03, 1.1, 0, .05, .1), (4.03, 1.0, 0, .02, .03)], 8, 2, .2)) # nose horn, parrot beak
    n = less(17, 9); q = .72 if calf else 1; U = Vector((-.62, .78, 0)); O = Vector((2.05, 2.02, 0)) # the frill, a shield leaning back from the nape, its edge scalloped
    R = lambda f, d: [tuple(O + (Vector((0, 0, 1)) * sin(t) * 1.34 + U * (cos(t) * 1.52 + .1)) * q * f * (1 + (.06 if i % 2 else 0) * (f > .9)) + Vector((.78, .62, 0)) * (d + .2 * q * (1 - f * f) - .1 * abs(sin(t)))) for i in range(n) for t in [(i / (n - 1) * 2 - 1) * 2.05]]
    K('frill', solid([R(.34, .22), R(.72, .1), R(1, .02), R(.98, -.07), R(.34, -.02)], 0)); london.LOW or K('horn', [spike(p, tuple(Vector(p) + (Vector(p) - O).normalized() * .17 * q), .11 * q, 4) for p in R(.97, -.02)[1::2]]) # small horns all round its edge
def edmonto(K): # Edmontosaurus, 10 m, hip at 2.6 m: level back, deep tail, duck's bill, a low serrated ridge
    V = [flesh([(-5.3, 2.3, 0, .03, .05), (-4.3, 2.34, 0, .09, .2), (-3.2, 2.45, 0, .18, .38), (-2.1, 2.58, 0, .34, .58), (-1.1, 2.68, 0, .58, .82), (-.2, 2.62, 0, .7, .96), (.7, 2.46, 0, .62, .88), (1.4, 2.4, 0, .44, .64), (2.0, 2.56, 0, .28, .44), (2.55, 2.9, 0, .21, .33), (3.0, 3.22, 0, .19, .27), (3.3, 3.38, 0, .18, .22)], 16, 2.15, .2, .04),
         flesh([(3.0, 3.38, 0, .23, .3), (3.4, 3.38, 0, .28, .36), (3.85, 3.2, 0, .22, .34), (4.2, 3.04, 0, .23, .28), (4.5, 2.94, 0, .3, .21), (4.68, 2.88, 0, .25, .12)], 12, 2.4, .14)]
    for s in PM:
        V += [flesh([(-.75, 2.85, s * .34, .25, .5), (-.55, 2.45, s * .46, .32, .62), (-.2, 1.95, s * .54, .31, .5), (-.05, 1.62, s * .55, .24, .3), (-.3, 1.25, s * .52, .2, .26), (-.6, .85, s * .5, .155, .17), (-.5, .45, s * .5, .145, .155), (-.38, .15, s * .5, .2, .15), (.02, .08, s * .52, .24, .09)], 10, 2.1, .14), flesh([(1.45, 2.35, s * .32, .2, .38), (1.38, 1.95, s * .45, .19, .31), (1.14, 1.4, s * .5, .145, .18), (1.25, .9, s * .47, .115, .13), (1.36, .5, s * .46, .105, .11), (1.42, .12, s * .46, .13, .13), (1.58, .05, s * .46, .14, .07)], 8, 2, .14)]
        raw(K, 'eye', ball(.05, (1, 1, .7), (3.52, 3.5, s * .265), sub=1)); K('nostril', ball(.05, (1.6, .8, .5), (4.05, 3.24, s * .19), sub=1)); K('claw', [blob(.09, (1.2, .7, .9), (x, .05, s * z), sub=1) for x, z in ((.05, .38), (.11, .53), (.04, .68))])
    hide(K, V, .06, 1300); K('bill', flesh([(4.34, 2.97, 0, .25, .21), (4.6, 2.9, 0, .36, .19), (4.84, 2.8, 0, .3, .08)], 9, 2.2, .2))
    S = [(3.0, 3.48), (2.5, 3.22), (2.0, 2.98), (1.4, 3.02), (.7, 3.32), (-.2, 3.56), (-1.1, 3.48), (-2.1, 3.14), (-3.2, 2.82)]; K('ridge', [solid([[(x + .17, y - .1, -.035), (x + .17, y - .1, .035), (x - .2, y - .1, .035), (x - .2, y - .1, -.035)], [(x - .1, y + h, -.01), (x - .1, y + h, .01), (x - .18, y + h, .01), (x - .18, y + h, -.01)]]) for a, b in zip(S, S[1:]) for t in (0, .34, .67) for x, y, h in [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .13)]])
def ankylo(K): # Ankylosaurus, 6.5 m, 1.9 m high, 2.6 m wide: a flat armoured back, a club at the end of a stiff tail
    V = [flesh([(-3.1, .98, 0, .12, .1), (-2.5, 1.0, 0, .18, .16), (-1.9, 1.08, 0, .34, .3), (-1.3, 1.2, 0, .78, .5), (-.5, 1.26, 0, 1.14, .6), (.4, 1.22, 0, 1.16, .58), (1.15, 1.12, 0, .88, .48), (1.7, 1.06, 0, .48, .36), (2.05, 1.06, 0, .36, .3)], 18, 2.5, .18, .04), flesh([(1.9, 1.12, 0, .36, .26), (2.3, 1.1, 0, .42, .3), (2.65, 1.0, 0, .33, .25), (2.95, .86, 0, .2, .14)], 12, 2.8, .14)]
    for s in PM:
        V += [flesh([(1.15, 1.2, s * .66, .24, .3), (1.05, .72, s * .84, .19, .22), (1.2, .32, s * .82, .15, .17), (1.26, .03, s * .82, .19, .2)], 9, 2, .14), flesh([(-.95, 1.3, s * .6, .28, .36), (-.72, .8, s * .82, .22, .27), (-.95, .36, s * .8, .16, .17), (-.88, .03, s * .8, .2, .22)], 9, 2, .14)]; raw(K, 'eye', ball(.045, (1, 1, .7), (2.52, 1.16, s * .37), sub=1)); K('plate', spike((2.1, 1.28, s * .34), (1.9, 1.42, s * .56), .1, 5), spike((2.15, .98, s * .38), (2.0, .84, s * .62), .09, 5))
        K('plate', [spike((x, 1.22, s * (w - .08)), (x - .22, 1.2, s * (w + .3)), .14, 5) for x, w in ((1.1, .84), (.6, 1.1), (.05, 1.18), (-.5, 1.14), (-1.0, .96), (-1.5, .62))], [spike((x, 1.0, s * .1), (x - .05, 1.04, s * (.34 - .05 * i)), .08, 4) for i, x in enumerate((-2.0, -2.4, -2.8))])
    hide(K, V, .055, 1000); K('plate', flesh([(-2.95, 1.0, 0, .2, .13), (-3.2, 1.0, 0, .46, .22), (-3.5, 1.0, 0, .4, .2), (-3.66, 1.0, 0, .16, .1)], 9, 2.3, .2), flesh([(2.85, .92, 0, .2, .13), (3.02, .8, 0, .16, .1), (3.08, .72, 0, .1, .04)], 8))
    TOP = [(1.15, 1.58, .86), (.4, 1.78, 1.14), (-.5, 1.84, 1.12), (-1.3, 1.68, .76), (-1.9, 1.36, .32)] # rows of oval plates standing on the back
    for i, x in enumerate((1.25, .85, .4, -.08, -.55, -1.0, -1.45, -1.85)):
        j = min(len(TOP) - 2, next((k for k in range(len(TOP) - 1) if TOP[k + 1][0] <= x), 0)); a, b = TOP[j], TOP[j + 1]; t = max(0, (a[0] - x) / (a[0] - b[0])); y, w = (a[k] + (b[k] - a[k]) * t for k in (1, 2))
        K('plate', [moved(turned([(.19, -.06), (.15, .05), (.04, .15), (0, .16)], 6, sx=1.15), x, y - .42 * (z / w) ** 2 * (w > .5) * .9 + .01, z) for z in ([-.7 * w, -.24 * w, .24 * w, .7 * w] if w > .5 else [0])])
def runner(K): # a small two-legged plant eater, 3.2 m, hip at 1.1 m
    V = [flesh([(-1.9, 1.16, 0, .015, .02), (-1.2, 1.12, 0, .05, .06), (-.5, 1.12, 0, .12, .15), (0, 1.14, 0, .19, .24), (.4, 1.14, 0, .18, .22), (.72, 1.26, 0, .1, .13), (.92, 1.5, 0, .065, .08), (1.02, 1.66, 0, .07, .08), (1.18, 1.68, 0, .075, .085), (1.36, 1.6, 0, .03, .04)], 10, 2, .12)]
    for s in PM: V += [flesh([(0, 1.16, s * .14, .09, .17), (.16, .84, s * .18, .08, .12), (.2, .7, s * .18, .05, .06), (-.14, .4, s * .16, .035, .04), (-.02, .07, s * .16, .04, .04), (.16, .03, s * .17, .06, .025)], 7, 2, .08), flesh([(.55, 1.06, s * .13, .035, .05), (.48, .86, s * .17, .03, .03), (.62, .78, s * .16, .025, .025)], 6, 2, .08)]; raw(K, 'eye', ball(.022, (1, 1, .7), (1.2, 1.71, s * .07), sub=1))
    hide(K, V, .024, 560)
def croc(K): # asleep on its belly, 5 m, legs spread
    V = [flesh([(-2.5, .1, 0, .02, .05), (-1.7, .18, 0, .09, .14), (-.95, .26, 0, .22, .22), (-.2, .3, 0, .4, .29), (.5, .3, 0, .4, .28), (1.0, .28, 0, .28, .22), (1.35, .28, 0, .25, .19), (1.65, .25, 0, .2, .14), (2.1, .18, 0, .12, .09), (2.5, .16, 0, .09, .07)], 12, 2.4, .15)]
    for s in PM: V += [flesh([(.75, .3, s * .28, .1, .1), (.78, .22, s * .6, .09, .09), (1.02, .06, s * .74, .08, .05)], 7, 2, .12), flesh([(-.5, .3, s * .28, .13, .12), (-.3, .24, s * .66, .11, .1), (-.62, .06, s * .8, .1, .05)], 7, 2, .12)]; raw(K, 'eye', ball(.04, (1, 1, .8), (1.5, .44, s * .11), sub=1)); K('tooth', [spike((x, .16, s * .11), (x, .07, s * .13), .022, 3) for x in (1.9, 2.1, 2.3)])
    hide(K, V, .035, 620); K('plate', [spike((x, y, s * z), (x - .06, y + .09, s * z), .05, 4) for s in PM for x, y, z in ((.8, .5, .09), (.5, .56, .11), (.2, .57, .12), (-.1, .57, .12), (-.4, .55, .11), (-.7, .5, .09), (-1.0, .45, .07), (-1.3, .38, .05), (-1.6, .33, .04))])
def turtle(K): # shell 0.9 m
    K('shell', turned([(.44, .1), (.47, .16), (.4, .3), (.24, .42), (0, .47)], 10, sx=1.12, sz=.92)); K('hide', turned([(0, .07), (.42, .1)], 8, sx=1.1, sz=.9), flesh([(.42, .2, 0, .09, .08), (.6, .28, 0, .08, .075), (.74, .29, 0, .07, .06), (.82, .27, 0, .03, .03)], 7, 2, .15), [flesh([(x * .7, .18, s * .28, .09, .07), (x, .1, s * .44, .08, .05), (x * 1.25, .03, s * .5, .09, .03)], 6, 2, .2) for x in (.34, -.34) for s in PM], spike((-.46, .16, 0), (-.68, .08, 0), .05, 4))
def shellOnly(K): K('shell', turned([(.44, .0), (.47, .08), (.4, .22), (.24, .34), (0, .39)], 10, sx=1.12, sz=.92))
def pteroHead(K, x, y, tip, n=8): # a long toothless beak and a low crest, from the nape (x, y) towards tip
    d = (Vector((tip[0], tip[1], 0)) - Vector((x, y, 0))).normalized(); u = Vector((-d.y, d.x, 0)); P = lambda a, b: tuple(Vector((x, y, 0)) + d * a + u * b)
    K('hide', flesh([(*P(-.1, 0), .1, .11), (*P(.2, .03), .14, .17), (*P(.5, 0), .1, .13)], n, 2, .2)); K('beak', flesh([(*P(.42, .03), .085, .1), (*P(1.1, -.02), .045, .06), (*P(1.9, -.08), .01, .015)], 6, 2, .5), flesh([(*P(.42, -.08), .07, .05), (*P(1.1, -.1), .035, .03), (*P(1.84, -.12), .008, .01)], 5, 2, .5)); K('crest', solid([[P(a, b + .0) [:2] + (-.03,), P(a, b)[:2] + (.03,), P(a, c)[:2] + (.01,), P(a, c)[:2] + (-.01,)] for a, b, c in ((-.38, .12, .3), (.1, .12, .44), (.7, .08, .14))]))
    for s in PM: raw(K, 'eye', ball(.035, (1, 1, .6), P(.3, .08)[:2] + (s * .125,), sub=1))
def pteroSit(K): # giant pterosaur on its four limbs, wings folded, 4.6 m to the crest
    V = [flesh([(-.75, 1.5, 0, .06, .08), (-.45, 1.75, 0, .22, .26), (0, 2.1, 0, .34, .4), (.35, 2.4, 0, .28, .34), (.55, 2.75, 0, .15, .18), (.62, 3.3, 0, .11, .12), (.7, 3.8, 0, .1, .11), (.95, 4.15, 0, .09, .1)], 10, 2, .18)]
    for s in PM:
        V += [flesh([(-.35, 1.75, s * .2, .1, .14), (-.05, 1.2, s * .32, .08, .09), (-.5, .6, s * .32, .05, .05), (-.42, .06, s * .32, .05, .04), (-.15, .03, s * .34, .08, .025)], 6, 2, .2), flesh([(.3, 2.35, s * .3, .12, .17), (.1, 1.75, s * .6, .085, .1), (.62, .95, s * .62, .07, .08), (.72, .1, s * .6, .06, .06), (.9, .04, s * .62, .09, .03)], 6, 2, .2)]
        K('hide', hose([(.7, .22, s * .62), (.1, 1.7, s * .74), (-.9, 2.9, s * .62), (-1.5, 3.3, s * .5)], [.07, .06, .035, .008], 5)); K('wing', solid([[(.66, .5, s * .63), (.05, 1.75, s * .75), (-.85, 2.85, s * .62), (-1.48, 3.28, s * .5)], [(.5, .7, s * .55), (-.35, 1.5, s * .52), (-.75, 1.8, s * .45), (-1.2, 2.3, s * .42)]], 0)) # the long finger points up behind, the membrane hangs under it
    hide(K, V, .05, 620); pteroHead(K, .98, 4.12, (2.6, 3.5))
def pteroFly(K, big=1): # wings open, 10 m across, neck stretched; bent in flight by the game, from the distance to the axis
    hide(K, [flesh([(-1.3, 0, 0, .05, .05), (-.7, .02, 0, .2, .2), (0, .05, 0, .34, .32), (.5, .1, 0, .26, .27), (.95, .2, 0, .13, .14), (1.5, .36, 0, .1, .11), (2.0, .42, 0, .09, .1)], 9, 2, .2), *[flesh([(-.7, .02, s * .15, .1, .1), (-1.3, -.03, s * .28, .06, .06), (-1.9, -.05, s * .32, .05, .05), (-2.2, -.05, s * .33, .07, .03)], 6, 2, .25) for s in PM]], .05, 420); pteroHead(K, 2.02, .42, (3.8, .28))
    for s in PM: # leading edge: arm, hand, the long finger; then the membrane in strips down to the ankle
        L = [(.42, .1, .22), (.25, .12, 1.0), (.75, .12, 2.1), (.35, .1, 3.3), (-.35, .06, 4.3), (-1.3, 0, 5.05)]; T = [(-1.3, 0, .28), (-1.0, .02, 1.0), (-.72, .03, 2.0), (-.72, .04, 3.1), (-.85, .03, 4.1), (-1.38, 0, 5.05)]; K('hide', hose([(x, y, s * z) for x, y, z in L], [.15, .1, .085, .06, .04, .01], 5))
        bm = bmesh.new(); A, M, B = ([bm.verts.new((x, y, s * z)) for x, y, z in Q] for Q in (L, [((a[0] + b[0]) / 2, a[1] + .07, (a[2] + b[2]) / 2) for a, b in zip(L, T)], T)); [bm.faces.new((P[i], P[i + 1], Q[i + 1], Q[i])[::s]) for P, Q in ((A, M), (M, B)) for i in range(5)]; raw(K, 'wing', bm)
def pteroSmall(K, sit=0): # 2.2 m across, seen by the hundred: a few faces
    K('hide', solid([[(x, y + h, 0), (x, y, w), (x, y - h, 0), (x, y, -w)] for x, y, w, h in (((-.35, .32, .02, .03), (0, .42, .1, .12), (.2, .56, .05, .06), (.3, .72, .05, .05)) if sit else ((-.4, 0, .02, .02), (0, 0, .1, .1), (.35, .06, .05, .05), (.5, .08, .05, .05)))])); x, y = (.28, .74) if sit else (.48, .1); raw(K, 'beak', solid([[(x, y + .05, 0), (x, y - .03, .04), (x, y - .03, -.04)], [(x + .46, y - .06, 0), (x + .46, y - .065, .002), (x + .46, y - .065, -.002)]], 1))
    for s in PM: raw(K, 'wing', (lambda P: ngon(P[::s]))([(.08, .5, s * .1), (.2, .02, s * .2), (-.5, .5, s * .22), (-.3, .36, s * .06)] if sit else [(.16, .03, s * .08), (.22, .05, s * .5), (-.06, .03, s * 1.1), (-.18, .03, s * .5), (-.26, 0, s * .06)]))
def bird(K): # 0.7 m across
    raw(K, 'hide', solid([[(x, h, 0), (x, 0, w), (x, -h, 0), (x, 0, -w)] for x, w, h in ((-.28, .07, .01), (-.1, .04, .04), (.08, .06, .06), (.2, .035, .04), (.3, .004, .004))])); [raw(K, 'wing', ngon([(.1, .02, s * .04), (.08, .03, s * .22), (-.06, .02, s * .38), (-.08, .01, s * .05)][::s])) for s in PM]
SKINNED = dict(trike=trike, trikeCalf=lambda K: trike(K, 1), edmonto=edmonto, ankylo=ankylo, runner=runner, croc=croc, turtle=turtle, pteroSit=pteroSit, pteroFly=pteroFly)

# ---------- trees: origin on the ground, a deep foot ----------
def mass(K, zone, r, scale, at, seed, tris=42, amp=.42, freq=.8, droop=0): # one mass of leaves with large facets; droop: its edge hangs
    if afar(): raw(K, zone, solid([[(at[0], at[1] + s * r * scale[1] * 1.45, at[2])] * 4 if abs(s) == 1 else [(at[0] + cos(a) * r * scale[0] * 1.2, at[1], at[2] + sin(a) * r * scale[2] * 1.2) for a in (.6, 2.17, 3.74, 5.31)] for s in (-1, 0, 1)], 0)); return
    bm = ball(r, scale, (0, 0, 0), amp, freq / max(r, 1) * 1.6, seed, 2 if london.LOW else 3)
    for v in bm.verts: q = (v.co.x ** 2 + v.co.z ** 2) / (r * max(scale[0], scale[2])) ** 2; v.co += Vector((at[0], at[1] - droop * q * r, at[2]))
    K.o.append((zone, bake(obj(K.put(bm)), ('DECIMATE', dict(ratio=tris * .45 / 80 if london.LOW else tris / 320)))))
def skirt(K, zone, r, h, at, seed, n=7, sag=.3): # a tier of boughs: a jagged cone, hollow below
    x, y, z = at
    if afar(): raw(K, zone, solid([[(x + cos(a) * r * .9, y, z + sin(a) * r * .9) for a in (seed, seed + 1.57, seed + 3.14, seed + 4.71)], [(x, y + h * 1.5, z)] * 4], 0)); return
    n = 4 if london.LOW else n; ph = hsh(seed) * 6; A = [(ph + (i + .5 * (hsh(seed, i, 5) - .5)) / (2 * n) * TAU, r * ((.66 if i % 2 else 1) * (.84 + .3 * hsh(seed, i))), y - (0 if i % 2 else sag * h * (.6 + .8 * hsh(i, seed)))) for i in range(2 * n)]; dx, dz = (hsh(seed, 3) - .5) * r * .2, (hsh(seed, 4) - .5) * r * .2
    raw(K, zone, solid([[(x + dx * .3, y + h * .3, z + dz * .3)] * (2 * n), [(x + dx + cos(a) * q, b, z + dz + sin(a) * q) for a, q, b in A], [(x + cos(a) * r * .1, y + h, z + sin(a) * r * .1) for a, q, b in A]], 0))
def bole(K, zone, H, r0, r1, flare=0, m=5, seed=0, bend=(0, 0), top=0, ys=(.02, .06, .14, .32, .62)): # a trunk with buttresses, 3 m of it under the ground; bend: where its head leans; returns the centre at a height
    c = lambda y: (bend[0] * max(0, y / H) ** 1.6, bend[1] * max(0, y / H) ** 1.6); R = lambda y: r1 + (r0 - r1) * max(0, 1 - y / H) ** 1.15
    if afar(): raw(K, zone, solid([[(c(y)[0] + cos(a) * q, y, c(y)[1] + sin(a) * q) for a in (0, 2.09, 4.19)] for y, q in ((-2, r0 * (1.1 + flare * .5)), (H * .96, r1))], 0)); return c
    n = (6 if r0 < 1 else 7) if london.LOW else (m * 3 if flare else 7); O = []; ph = hsh(seed) * 6
    for y in (-3, 0, *[f * H for f in ((.05, .2, .6) if london.LOW else ys)], H): f = flare * math.exp(-max(0, y) / (1.5 * r0)); O.append([(c(y)[0] + cos(a) * q, y, c(y)[1] + sin(a) * q) for i in range(n) for a in [ph + i / n * TAU] for q in [R(y) * (1 + (f * .5 if london.LOW else f * (.2 + 1.15 * max(0, cos(m * (a - ph))) ** 1.4)) + .1 * noise.noise(Vector((cos(a) * 1.5, y * .3, sin(a) * 1.5 + seed))))]])
    raw(K, zone, solid(O, 2 if top else 0)); return c
def bough(K, zone, a, b, r, sag=0, n=5): # a limb from the trunk to its leaves
    if not afar(): m = [(p + q) / 2 for p, q in zip(a, b)]; m[1] -= sag; K.z.setdefault(zone, []).append(K.put(hose([a, tuple(m), b], [r, r * .7, r * .3], n)))
def splinter(K, zone, at, r, h, seed, n=7): # the top of a broken trunk
    if afar(): return
    n = less(n, 4); raw(K, zone, solid([[(at[0] + cos(i / n * TAU) * r, at[1], at[2] + sin(i / n * TAU) * r) for i in range(n)], [(at[0] + cos(i / n * TAU) * r * .72, at[1] + h * hsh(seed, i) * (1.6 if i % 2 else .5), at[2] + sin(i / n * TAU) * r * .72) for i in range(n)], [(at[0], at[1] + .1, at[2])] * n], 0))
def roots(K, zone, r, n, seed, l=2.2, moss=0): # roots that run over the ground
    if london.LOW: return
    for i in range(n): a = seed + i / n * TAU + (hsh(seed, i) - .5) * .7; q = l * (.7 + .6 * hsh(i, seed)); b = a + (hsh(seed, i, 2) - .5) * .9; P = [(cos(a) * r * .7, r * .55, sin(a) * r * .7), (cos(a) * (r + q * .35), r * .2, sin(a) * (r + q * .35)), (cos(b) * (r + q), -.25, sin(b) * (r + q))]; K(zone, hose(P, [r * .3, r * .2, .05], 5)); moss and i % 2 == 0 and K('moss', mossy(P[0], P[1], r * .32))
def mossy(a, b, r): return moved(ball(r, (1, .45, 1), (0, 0, 0), .3, 2, a[0], 1), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + r * .45, (a[2] + b[2]) / 2)

def cedarOld(K, k): # the old cedars: trunk 4 m thick on great buttresses, moss at the foot, crown from 20 m up, one broken limb
    H, r = ((44, 2.0), (41, 1.75), (37, 1.45), (42, 1.6), (34, 1.3))[k]; B = ((1.5, .8), (-1.2, 1.5), (.9, -.8), (-.6, -1.1), (1.4, .5))[k]; c = bole(K, 'barkRed', H * .93, r, .26, (1.1, 1.25, .9, 1.0, .85)[k], (6, 5, 5, 6, 5)[k], k + 3, B, ys=(.018, .045, .1, .2, .42, .7)); roots(K, 'barkRed', r * 1.5, 5, k, 3.4, 1)
    if not london.LOW: K('moss', [moved(ball(r * (.42 + .2 * hsh(k, i)), (1, .9, .5), (0, 0, 0), .3, 1.3, i, 2), cos(a) * r * 1.35, .5 + i * .35, sin(a) * r * 1.35, pi / 2 - a) for i in range(4) for a in [k + i * 1.7]])
    x, z = c(H * .33); a = k * 2.3; K('barkRed', hose([(x, H * .33, z), (x + cos(a) * r * 1.8, H * .345, z + sin(a) * r * 1.8), (x + cos(a) * r * 2.5, H * .375, z + sin(a) * r * 2.5)], [r * .3, r * .2, r * .14], 5, 3)) # the stub of a limb
    N = 5 if afar() else 7
    for i in range(N): t = .46 + .5 * i / (N - 1); q = H * .135 * (1.18 - t * .75) * (.9 + .3 * hsh(k, i)); a = k + i * 2.4; x, z = c(H * t); d = q * (.95 if i < N - 1 else 0); at = (x + cos(a) * d, H * t, z + sin(a) * d); bough(K, 'barkRed', (x, H * t - 2.4, z), at, .34, .3); mass(K, ('needleDark', 'needle', 'needleLight')[(i * 2 + k) % 3 if i < N - 2 else 1 + i % 2], q, (1.25, .5, 1.25), at, k * 20 + i, 44, .5, .9, .22)
    mass(K, 'needleLight', H * .07, (1, .8, 1), (*((lambda p: (p[0], H * .95, p[1]))(c(H * .95))),), k + 77, 34)
def cedar(K, k): # forest cedars, 22 to 30 m, boughs in tiers nearly to the ground
    H, r = ((28, .62), (24, .52), (31, .7), (18, .4))[k]; B = ((.8, .3), (-.7, .6), (.4, -.9), (.5, .2))[k]; c = bole(K, 'bark', H * .96, r, .06, .55, 4, k + 11, B, ys=(.03, .09, .45)); roots(K, 'bark', r * 1.2, 4, k, 1.6); N = 5 if afar() else (8, 7, 9, 7)[k]; t0 = (.2, .14, .26, .1)[k]
    for i in range(N): t = t0 + (1 - t0) * (i / N) ** .95; x, z = c(H * t); q = H * (.17, .175, .15, .2)[k] * (1 - .8 * (i / N)) * (.86 + .3 * hsh(k, i, 9)); skirt(K, ('needleDark', 'needle', 'needle', 'needleLight')[(i + (i > N - 3)) % 4], q, H * (1 - t0) / N * 1.45, (x, H * t, z), k * 30 + i, 7 if i < N - 2 else 5, .34)
    if not london.LOW: [bough(K, 'bark', (*(lambda p: (p[0], H * t, p[1]))(c(H * t)),), (cos(a) * 2.2, H * t + .5, sin(a) * 2.2), .11, .2, 4) for i, t in enumerate((.1, .15, .3, .45, .6)) for a in [k + i * 2.2]] # bare limbs under the lowest tier, and those seen once it has burnt
def pine(K, k): # tall pines: a long bare trunk, orange bark, plates of needles on level arms
    H, r = ((26, .56), (22, .48), (30, .64), (19, .42))[k]; B = ((1.2, .2), (-1.0, .8), (.5, -1.2), (1.6, .4))[k]; c = bole(K, 'barkPine', H * .96, r, .08, .4, 4, k + 21, B, ys=(.03, .1, .5)); N = 5 if afar() else 8; t0 = (.5, .46, .56, .42)[k]
    for i in range(N): t = t0 + (1 - t0) * i / (N - .6); a = k * 1.3 + i * 2.4; x, z = c(H * t); q = H * .105 * (1.15 - .6 * (i / N)) * (.85 + .35 * hsh(k, i, 2)); d = q * (1.15 if i < N - 1 else .1); at = (x + cos(a) * d, H * t, z + sin(a) * d); bough(K, 'barkPine', (x, H * t - .9, z), at, .17, -.1); mass(K, ('needle', 'needleDark', 'needleLight')[(i + k) % 3], q, (1.3, .42, 1.15), at, k * 40 + i, 36, .5, .9, .12)
    if not london.LOW: [bough(K, 'barkPine', (*(lambda p: (p[0], H * t, p[1]))(c(H * t)),), (cos(a) * 1.6, H * t + .25, sin(a) * 1.6), .09, .1, 4) for i, t in enumerate((.24, .32, .39, .44)) for a in [k * 2 + i * 2.5]] # dead stubs
def twisted(K, k): # pines of the ridge, bent by the wind from the south-east: their head goes to +x
    H = (11.5, 8.6, 14)[k]; T = [(0, -3, 0), (0, 0, 0), ((-.5, .4, -.3)[k], H * .2, .3), ((.5, 1.1, .2)[k], H * .42, -.4), ((1.5, 1.3, 1.5)[k], H * .62, .2), ((2.5, 2.8, 2.2)[k], H * .8, 0)]; afar() or raw(K, 'barkPine', hose(T, [.5, .46, .36, .3, .22, .12], 7)); roots(K, 'barkPine', .42, 4, k, 1.5)
    if afar(): bole(K, 'barkPine', H * .8, .45, .15, 0, 3, 0, (2, 0))
    for i, (t, a, d, q) in enumerate(((.42, 2.6, 1.9, 1.2), (.6, 5.2, 2.2, 1.5), (.72, .9, 2.0, 1.6), (.82, 4.0, 1.5, 1.5), (.92, .2, .9, 1.9))): j = min(4, 2 + i // 2 + (i > 0)); p = T[j]; at = (p[0] + cos(a) * d * .8 + .7, H * t, p[2] + sin(a) * d); bough(K, 'barkPine', (p[0], min(p[1], H * t - .3), p[2]), at, .15, -.15); mass(K, ('needleDark', 'needle', 'needleLight')[(i + k) % 3], q * H / 11, (1.35, .4, 1.1), at, k * 50 + i, 36, .5, .9)
def lastPine(K): # the last pine, 36 m, alone: everything that grew into the wind is gone, all its plates stream to +x
    c = bole(K, 'barkPine', 34.5, 1.35, .2, .8, 5, 31, (3.2, .4), ys=(.02, .06, .14, .36, .66)); roots(K, 'barkPine', 1.9, 6, 2, 3.2)
    for i, (t, a, d, q) in enumerate(((.4, .5, 4.2, 2.1), (.52, -.55, 5.2, 2.6), (.61, .75, 4.2, 2.5), (.7, -.2, 5.4, 3.0), (.79, 1.3, 3.2, 2.5), (.84, -1.2, 3.4, 2.6), (.91, .1, 3.4, 3.2), (.97, 2.4, .8, 2.9))): x, z = c(34.5 * t); at = (x + cos(a) * d, 36 * t + .6, z + sin(a) * d); bough(K, 'barkPine', (x, 34.5 * t - 1.6, z), at, .32, -.3, 6); mass(K, ('needleDark', 'needle', 'needleLight')[i % 3], q, (1.5, .34, 1.15), at, 90 + i, 46, .5, .9)
    if not london.LOW: [bough(K, 'barkDead', (c(34.5 * t)[0], 34.5 * t, c(34.5 * t)[1]), (c(34.5 * t)[0] - 2.4 * s, 34.5 * t + .9, .8 * s * (1 if i % 2 else -1)), .2, .2) for i, (t, s) in enumerate(((.3, .8), (.44, 1.1), (.57, .8), (.69, 1), (.82, .7)))] # dead limbs on the windward side
def cypress(K, k): # swamp cypress: a fluted bottle foot, flat light crown hung with moss
    H, r = ((27, .95), (22, .8), (17, .62))[k]; c = bole(K, 'bark', H * .94, r, .1, 1.5, 6, k + 41, ((.5, .6), (-.8, .2), (.6, -.4))[k], ys=(.03, .075, .16, .4)); N = 4 if afar() else 6
    for i in range(N): t = .52 + .44 * i / (N - 1); a = k + i * 2.4; q = H * .13 * (1.1 - .25 * i / N) * (.85 + .3 * hsh(k, i, 8)); x, z = c(H * t); d = q * (1.05 if i < N - 1 else .15); at = (x + cos(a) * d, H * t, z + sin(a) * d); bough(K, 'bark', (x, H * t - 1.5, z), at, .2, -.1); mass(K, ('cypress', 'cypressLight')[i % 2], q, (1.25, .5, 1.25), at, k * 60 + i, 38, .55, 1.0, .1); beard(K, at, q, k * 7 + i)
    knees(K, r * 2.2, r * 5, 4 if london.LOW else 9, k)
def beard(K, at, q, seed): # moss hanging under a mass
    if london.LOW: return
    for i in range(4): a = seed + i * 1.57; x, z, w, l = at[0] + cos(a) * q * .85, at[2] + sin(a) * q * .85, .55 + .5 * hsh(seed, i), 1.4 + 2.2 * hsh(i, seed); s, t = -sin(a) * w, cos(a) * w; raw(K, 'beard', ngon([(x - s, at[1] + .2, z - t), (x + s, at[1] + .2, z + t), (x + s * .7, at[1] - l * .55, z + t * .7), (x + s * .1, at[1] - l * .45, z + t * .1), (x - s * .3, at[1] - l, z - t * .3)]))
def knees(K, r0, r1, n, seed): # the knees of the cypress, which breathe above the water
    if not afar(): [raw(K, 'bark', turned([(.42 * h, -.8), (.3 * h, .1), (.15 * h, h * .7), (0, h)], 5, cos(a) * d, 0, sin(a) * d, a)) for i in range(n) for a, d, h in [(seed + i * 2.4, r0 + (r1 - r0) * hsh(seed, i), .55 + .95 * hsh(i, seed, 1))]]
def twinCypress(K): # two swamp cypresses joined at the foot, 30 m, a hollow between them
    for s, H, r in ((1, 29, 1.35), (-1, 26, 1.2)):
        def one(): # each leans away from the other
            c = bole(K, 'bark', H * .94, r, .12, 1.5, 6, 50 + s, (2.4, .5 * s), ys=(.03, .075, .16, .4)); N = 4 if afar() else 7
            for i in range(N): t = .48 + .48 * i / (N - 1); a = i * 2.4 + s; q = H * .125 * (1.15 - .3 * i / N); x, z = c(H * t); d = q * (1 if i < N - 1 else .1); at = (x + cos(a) * d + .8, H * t, z + sin(a) * d); bough(K, 'bark', (x, H * t - 1.5, z), at, .24, -.1); mass(K, ('cypress', 'cypressLight')[i % 2], q, (1.25, .5, 1.25), at, 300 + s * 20 + i, 40, .55, 1.0, .1); beard(K, at, q, 80 + s * 9 + i)
        K.at(s * 1.7, 0, 0, 0 if s > 0 else pi, one)
    afar() or raw(K, 'bark', moved(ball(1.9, (1.1, .8, .8), (0, 0, 0), .25, .9, 4, 2), 0, .6, 0)); knees(K, 4, 8, 6 if london.LOW else 16, 3)
def broad(K, k, flower=0): # broadleaved trees of the river bank; flower: magnolia, blossoms on the outside of its masses
    H, r, sp = ((15, .5, 3.6), (12, .42, 3.2), (17, .55, 3.9), (13, .46, 3.0))[k]; f = H * .28; A, B = ('magnolia', 'magnoliaDark') if flower else (('leaf', 'leafLight'), ('leafLight', 'leaf'))[k % 2]; c = bole(K, 'bark', f + .6, r, r * .7, .5, 4, k + 61, (.4, .2), ys=(.1, .4)); roots(K, 'bark', r, 4, k, 1.3); N = 4 if afar() else 6; M = []
    for i in range(N): a = k + i / N * TAU; d = sp * (.8 + .35 * hsh(k, i)); y = f + (H - f) * (.24 + .3 * hsh(i, k, 2)); q = H * .165 * (.85 + .3 * hsh(k, i, 4)) * (1.15 if afar() else 1); at = (.4 + cos(a) * d, y, .2 + sin(a) * d); bough(K, 'bark', (.3, f - .2, .1), at, r * .5, .2, 6); mass(K, (A, B)[i % 2], q, (1.12, .78, 1.12), at, k * 70 + i, 46, .45); M.append((at, q))
    at = (.4, H * .86, .2); q = H * .17; bough(K, 'bark', (.3, f, .1), at, r * .6, 0, 6); mass(K, A, q, (1.15, .8, 1.15), at, k + 99, 52, .45); M.append((at, q))
    if flower and not afar(): [blossom(K, Vector(at) + (Vector((cos(u) * cos(v), sin(v) * .76, sin(u) * cos(v))) * q * 1.12), Vector((cos(u) * cos(v), sin(v) + .25, sin(u) * cos(v))).normalized(), .42, j) for i, (at, q) in enumerate(M) for j in range(2 if london.LOW else 5) for u, v in [(i * 1.1 + j * 1.26, -.1 + .9 * hsh(i, j, 7))]]
def blossom(K, p, d, r, seed): # a cup of white petals round a golden heart
    s = d.orthogonal().normalized(); t = d.cross(s); n = 3 if london.LOW else 6; bm = bmesh.new()
    for i in range(n): a = seed + i / n * TAU; u = s * cos(a) + t * sin(a); w = (t * cos(a) - s * sin(a)) * r * (.55 if n > 3 else .9); q = [bm.verts.new(p + x) for x in (d * .0, u * r * .7 + d * r * .35 - w, u * r * 1.1 + d * r * .8, u * r * .7 + d * r * .35 + w)]; bm.faces.new(q)
    raw(K, 'bloom', bm); london.LOW or raw(K, 'heart', moved(ball(r * .3, (1, 1, 1), (0, 0, 0), sub=1), *(p + d * r * .3)))
def leafBlade(a, b, w, up=(0, 1, 0)): a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.cross(Vector(up)).normalized() * w; m = a.lerp(b, .45); k = s.cross(d).normalized() * w * .35; bm = bmesh.new(); A, L, M, R, B = (bm.verts.new(p) for p in (a, m + s + k, m, m - s + k, b)); [bm.faces.new(f) for f in ((A, M, L), (M, B, L), (A, R, M), (M, R, B))]; return bm # a leaf folded on its rib
def magnoliaBush(K): # low branches of large glossy leaves, 3 m, flowers the size of a head
    for i in range(6 if london.LOW else 13): a = i * 2.4; d = .5 + 1.1 * hsh(i, 1); y = .7 + 1.7 * hsh(i, 2); p = (cos(a) * d, y, sin(a) * d); london.LOW or K('bark', hose([(0, 0, 0), (p[0] * .5, y * .55, p[2] * .5), p], [.07, .05, .025], 4)); [raw(K, ('magnolia', 'magnoliaDark')[(i + j) % 2], leafBlade(p, (p[0] + cos(b) * .85, y + .35 * sin(j * 2) + .12, p[2] + sin(b) * .85), .24)) for j in range(3 if london.LOW else 6) for b in [a + j * 1.05]]; i % 3 == 0 and blossom(K, Vector(p) + Vector((0, .22, 0)), Vector((cos(a) * .3, 1, sin(a) * .3)).normalized(), .36, i)
def bush(K, k): # undergrowth, 2 m: two or three masses and the leaves that stick out of them
    [mass(K, ('leaf', 'leafLight', 'leafDark')[(i + k) % 3], q, (1.1, .8, 1.1), (x, q * .6, z), k * 9 + i, 34, .55, 1.3) for i, (x, z, q) in enumerate((((-.5, 0, 1.0), (.7, .3, .8), (.1, -.7, .7)), ((0, 0, 1.25), (1.1, -.3, .7)))[k])]
    if not london.LOW: [raw(K, 'leafLight', leafBlade((cos(a) * .8, .7 + .5 * hsh(i, k), sin(a) * .8), (cos(a) * 1.6, 1.1 + .8 * hsh(i, k), sin(a) * 1.6), .2)) for i in range(9) for a in [i * .7 + k]]

def frond(at, a, l, w, up, drop, n=5): # an arched rib, one pointed leaflet a side at each joint
    bm = bmesh.new(); at = Vector(at); d = Vector((cos(a), 0, sin(a))); side = Vector((-sin(a), 0, cos(a))); S = [at + d * l * (k / n - .16 * (k / n) ** 2 * drop) + Vector((0, l * (up * k / n - drop * (k / n) ** 2), 0)) for k in range(n + 1)]; P = [bm.verts.new(p) for p in S]
    for k in range(n): t = (k + .6) / n; h = w * sin(pi * min(1, t * .8 + .16)) ** .8; q = S[k] * .25 + S[k + 1] * .75; [bm.faces.new((P[k], P[k + 1], bm.verts.new(q + d * h * .5 + side * s * h + Vector((0, -h * .32, 0))))[::s]) for s in PM]
    return bm
def fern(K, k): # clumps of ferns, 1.2 to 2 m high; 3: low and wide
    N, l, up = ((10, 1.9, 1.15), (12, 2.3, 1.0), (9, 1.5, 1.45), (11, 1.5, .6))[k]; N = 6 if london.LOW else N
    for i in range(N): raw(K, ('fern', 'fernLight', 'fern')[i % 3], frond((cos(i * 2.4) * .1, -.05, sin(i * 2.4) * .1), i * 2.4 + k, l * (.75 + .45 * hsh(k, i)) * (1.15 if london.LOW else 1), l * .2 * (1.35 if london.LOW else 1), up * (.8 + .5 * hsh(i, k)), (.95, .85, 1.0, .55)[k], 3 if london.LOW else 5))
def treeFern(K, k): # 8 and 5.5 m: a shaggy stem, a wheel of fronds four metres long, a skirt of dead ones
    H, l = ((7, 4.2), (4.4, 3.5), (2.2, 3.2))[k]; x = (.7, -.5, .1)[k]; raw(K, 'barkFern', hose([(0, -2, 0), (0, 0, 0), (x * .25, H * .5, 0), (x, H, 0)], [.42, .4, .27, .3], 4 if london.LOW else 7)); n = 7 if london.LOW else 13
    for i in range(n): raw(K, ('fern', 'fernLight')[i % 2], frond((x, H - .1, 0), i * 2.4 + k, l * (.85 + .25 * hsh(k, i)), l * .17 * (1.3 if london.LOW else 1), (.55, .85, .35)[i % 3], (.75, .8, .8)[i % 3], 3 if london.LOW else 6))
    london.LOW or [raw(K, 'frondDead', frond((x, H - .35, 0), i * 1.26 + k, l * .5, l * .1, -.5, .6, 3)) for i in range(5)]
def fan(K, zone, at, a, e, l, r, m=6): # a fan leaf on its stalk: a: where it points, e: how high
    d = Vector((cos(a) * cos(e), sin(e), sin(a) * cos(e))); side = Vector((-sin(a), 0, cos(a))); u = side.cross(d); c = Vector(at) + d * l; m = 4 if london.LOW else m; bm = bmesh.new(); C = bm.verts.new(c); P = []
    for i in range(2 * m + 1): t = (i / (2 * m) * 2 - 1) * 1.9; q = r * (1 if i % 2 else .68) * (.82 + .18 * cos(t)); P.append(bm.verts.new(c + (d * cos(t) + side * sin(t)) * q + Vector((0, -q * q * .2 / r * (1 if i % 2 else .6), 0)) - u * (.07 * r if i % 2 else 0)))
    [bm.faces.new((C, P[i], P[i + 1])) for i in range(2 * m)]; raw(K, zone, bm); london.LOW or raw(K, zone, bar(at, tuple(c), .07, .05))
def palm(K, k): # fan palms of the delta, 9 to 15 m; 3: young, without a trunk
    H = (14, 11, 8.5, .3)[k]; x = (1.6, -1.2, .7, 0)[k]; r = (1.75, 1.7, 1.55, 1.5)[k]; raw(K, 'barkPalm', hose([(0, -2, 0), (0, 0, 0), (x * .12, H * .3, 0), (x * .5, H * .68, 0), (x, H, 0)], [.4, .38, .26, .24, .27], 4 if london.LOW else 7)) if k < 3 else None; n = 8 if london.LOW else (17 if k < 3 else 10)
    for i in range(n): fan(K, ('frond', 'frondLight', 'frond')[i % 3], (x, H, 0), i * 2.4 + k, (1.15, .55, .05, -.35)[i % 4] if k < 3 else (1.2, .8, .5)[i % 3], 1.25 if k < 3 else 1.0, r * (1.15 if london.LOW else 1))
    if k < 3 and not london.LOW: [fan(K, 'frondDead', (x, H - .2, 0), i * 1.05 + k, -1.1, .9, r * .75, 4) for i in range(6)]
def reed(K, k): # a clump, 1.6 m across: 0 broad blades, 1 reeds with brown heads, 2 horsetails in tiers
    N = (16, 14, 9)[k]; N = N // 2 if london.LOW else N
    for i in range(N):
        a = i * 2.4; d = .8 * sqrt((i + .5) / N); x, z = cos(a) * d, sin(a) * d; h = (1.7, 2.3, 2.2)[k] * (.7 + .5 * hsh(k, i)); b = a + hsh(i, k); lx, lz = cos(b) * h * .22, sin(b) * h * .22
        if k < 2: w = (.13, .07)[k] * (1.5 if london.LOW else 1); s, t = -sin(b) * w, cos(b) * w; raw(K, ('reed', 'reedLight')[i % 2], ngon([(x - s, -.3, z - t), (x + s, -.3, z + t), (x + lx * .5 + s * .9, h * .62, z + lz * .5 + t * .9), (x + lx * (1.6 if k == 0 else 1), h * (.92 if k == 0 else 1), z + lz * (1.6 if k == 0 else 1)), (x + lx * .5 - s * .9, h * .62, z + lz * .5 - t * .9)])); k == 1 and i % 2 and raw(K, 'reedHead', bar((x + lx, h - .05, z + lz), (x + lx * 1.15, h + .3, z + lz * 1.15), .09))
        else: raw(K, 'horsetail', bar((x, -.3, z), (x + lx * .4, h, z + lz * .4), .07, 0, 0, .03)); london.LOW or [raw(K, ('horsetailLight', 'horsetail')[j % 2], turned([(.34 * (1 - .22 * j), h * f - .02 + .16), (.03, h * f)], 7, x + lx * .4 * f, 0, z + lz * .4 * f, j)) for j, f in enumerate((.35, .55, .74, .9))]
def grass(K, k): # low tufts, 2.5 m across: 0 meadow, 1 dry, thinner
    N = (13, 10)[k]; [raw(K, ('grass', 'grassDry')[(i + k) % 2], ngon([(x - s, -.1, z - t), (x + s, -.1, z + t), (x + cos(b) * h * .5, h, z + sin(b) * h * .5)])) for i in range(N // 2 if london.LOW else N) for a, d, b, h in [(i * 2.4, 1.2 * sqrt(hsh(k, i)), i * 1.7, .5 + .55 * hsh(i, k))] for x, z, s, t in [(cos(a) * d, sin(a) * d, -sin(b) * .17, cos(b) * .17)]]

# ---------- dead wood ----------
def dead(K, k): # broken trees of 14 to 24 m, pale: 0 snapped at the top, 1 a fork, 2 leaning, half its limbs hanging
    H, r, B = ((20, .7, (.6, .4)), (23, .75, (-1.0, .5)), (16, .6, (3.4, .3)))[k]; c = bole(K, 'barkDead', H, r, .3, .6, 4, k + 71, B, ys=(.04, .12, .45)); roots(K, 'barkDead', r, 5, k, 1.8); x, z = c(H); splinter(K, 'woodRaw', (x, H, z), .3, 1.9, k)
    for i in range(3 if london.LOW else 8): t = .42 + .07 * i; a = k + i * 2.4; l = 3.6 * (1.1 - .6 * t) * (.7 + .7 * hsh(k, i)); x, z = c(H * t); up = (1.1, .9, -.5 if i % 2 else .7)[k]; p, q = (x, H * t, z), (x + cos(a) * l, H * t + l * up * .7, z + sin(a) * l); bough(K, 'barkDead', p, q, .17, -.15 * l); london.LOW or bough(K, 'barkDead', (x + cos(a) * l * .55, H * t + l * up * .42, z + sin(a) * l * .55), (x + cos(a + .8) * l * .95, H * t + l * up * .5 + .5, z + sin(a + .8) * l * .95), .08, 0, 4)
def burnt(K, k): # black trunks of the fire, 18 to 32 m, embers glowing in their cracks; 3 and 4 thick ones
    H, r, B = ((26, .62, (.5, .6)), (21, .52, (-.9, .2)), (31, .72, (.8, -.6)), (28, 1.25, (.5, .5)), (19, 1.5, (-.6, .8)))[k]; c = bole(K, 'char', H, r, r * .38, .75, 5, k + 81, B, ys=(.03, .1, .3, .6)); roots(K, 'char', r * 1.2, 4, k, 1.8); x, z = c(H); splinter(K, 'char', (x, H, z), r * .38, 2.2, k + 5)
    for i in range(2 if london.LOW else 7): t = .36 + .085 * i; a = k * 2 + i * 2.4; l = 1.1 + 2.2 * hsh(k, i); x, z = c(H * t); bough(K, 'char', (x, H * t, z), (x + cos(a) * (l + r), H * t + l * .3, z + sin(a) * (l + r)), .16, .1, 4)
    for i in range(3 if london.LOW else 8): # a crack: a jagged strip laid on the bark
        y = .5 + H * .5 * hsh(k, i, 6) ** 1.4; a = i * 2.4 + k; q = r * .38 + r * .62 * (1 - y / H) ** 1.15; f = .75 * math.exp(-y / (1.5 * r)); q *= 1 + .2 * f + .1; l = 1.2 + 2.2 * hsh(i, k); w = .07 + .06 * hsh(i, 3); x, z = c(y); P = lambda da, dy, e: (x + cos(a + da / q) * (q * (1 - .12 * dy / l) + e), y + dy, z + sin(a + da / q) * (q * (1 - .12 * dy / l) + e))
        afar() or raw(K, 'ember', ngon([P(-.02, 0, .05), P(-w * 2, l * .45, .05), P(-w * .4, l, .05), P(w * .9, l * .55, .05), P(w * 2, l * .2, .05)], 0))
def burntPine(K, k): # thin black pines, 11 to 19 m: every limb left, no needle
    H, r, B = ((17, .32, (.8, .2)), (12, .26, (-.6, .5)), (20, .36, (.3, -.8)))[k]; c = bole(K, 'char', H, r, .04, .3, 3, k + 91, B, ys=(.05, .5))
    for i in range(5 if london.LOW else 13): t = .3 + .66 * i / (5 if london.LOW else 13); a = k + i * 2.4; l = H * .15 * (1.15 - t) * (.8 + .5 * hsh(k, i)) * 1.5; x, z = c(H * t); bough(K, 'char', (x, H * t, z), (x + cos(a) * l, H * t - l * .12, z + sin(a) * l), .08, -.12 * l, 3)
def stump(K, k): # 0 cut by the wind at 3 m, 1 low and wide; earth still on the roots
    r, h = ((.95, 2.6), (1.35, 1.3))[k]; bole(K, 'bark', h, r, r * .85, .7, 5, k + 101, (.2, .1), ys=(.2, .5)); splinter(K, 'woodRaw', (.2, h, .1), r * .86, (2.2, 1.0)[k], k + 3, 9); london.LOW or [K('bark', hose([(cos(a) * r * 1.2, r * .5, sin(a) * r * 1.2), (cos(a) * (r + l * .5), .55 * hsh(i, k) + .2, sin(a) * (r + l * .5)), (cos(a + .3) * (r + l), -.3, sin(a + .3) * (r + l))], [r * .3, r * .2, .06], 5)) for i in range(7) for a, l in [(i * .9 + k, 1.5 + 2 * hsh(k, i))]]
def rootDisc(K, R, seed, zone='bark'): # roots torn out with their earth: a wheel standing across x, its back to -x, centre at the origin
    n = less(10, 7); K.z.setdefault('earth', []).append(K.put(solid([[(x + .5 * (hsh(seed, i, j) - .5), sin(i / n * TAU) * R * q * (.85 + .3 * hsh(seed, i)), cos(i / n * TAU) * R * q * (.85 + .3 * hsh(seed, i))) for i in range(n)] for j, (x, q) in enumerate(((-.9, .3), (-.75, .66), (-.1, .7), (.5, .3)))])))
    for i in range(6 if london.LOW else 15): a = i * 2.4 + seed; l = R * (.85 + .45 * hsh(i, seed)); b = a + (hsh(seed, i, 3) - .5); raw(K, zone, hose([(0, sin(a) * R * .15, cos(a) * R * .15), (-.45 - .3 * hsh(i), sin(a) * l * .62, cos(a) * l * .62), (-.5 + 1.1 * (hsh(i, seed, 4) - .5), sin(b) * l, cos(b) * l)], [R * .11, R * .07, .03], 4 if not london.LOW else 3))
def rootPlate(K): K.at(-.3, 2.3, 0, 0, lambda: rootDisc(K, 2.9, 5)); K('bark', hose([(-.2, 2.3, 0), (3, 1.7, .1), (8, .9, .3)], [.85, .7, .5], 8, 3)); splinter(K, 'woodRaw', (8, .5, .3), .5, .9, 4) # a tree thrown by the wave, 11 m, its plate 6 m high
def snag(K, k): # trunks the floods left on the bars, silver, roots on one end: 16, 12, 20 m long along x
    L, r = ((16, .62), (12, .5), (20, .75))[k]; lift = (.9, .2, 1.5)[k]; P = [(-L / 2, r * 1.3 + lift, 0), (-L * .2, r + lift * .55, .4), (L * .15, r * .7 + lift * .15, .1), (L / 2, r * .35, -.5)]; raw(K, 'barkDead', hose(P, [r, r * .9, r * .7, r * .3], 5 if london.LOW else 8, 3))
    for i in range(4 if london.LOW else 9): a = i * 2.4 + k; l = r * (3.2 + 2.6 * hsh(k, i)); raw(K, 'barkDead', hose([(P[0][0] + .2, P[0][1], 0), (P[0][0] - .5, P[0][1] + sin(a) * l * .5, cos(a) * l * .5), (P[0][0] - .2 - .9 * hsh(i, k), max(.05, P[0][1] + sin(a) * l), cos(a) * l)], [r * .5, r * .28, .04], 4))
    for i in range(2 if london.LOW else 5): t = .35 + .12 * i; x = -L / 2 + L * t; a = (1.1, 2.3, .6, 1.8, 1.3)[i]; l = 2.2 + 2.2 * hsh(i, k, 4); y = r + lift * (1 - t) * .7; raw(K, 'barkDead', hose([(x, y, .1), (x + l * .35, y + sin(a) * l * .55, cos(a) * l * .5), (x + l * .9, max(.1, y + sin(a) * l), cos(a) * l)], [r * .4, r * .24, .03], 4))
def log(K, k): # fallen trunks 12 to 15 m along x: 0 mossy, young ferns on it, 1 split, 2 hollow, one can see through it
    L, r = ((13, .85), (11, .7), (14, 1.35))[k]; n = 6 if london.LOW else 10
    if k == 2: raw(K, 'bark', solid([[(x, r * .9 + sin(i / n * TAU) * r * q * (1 + .1 * hsh(i, x)), cos(i / n * TAU) * r * q * (1 + .1 * hsh(i, x))) for i in range(n)] for x, q in ((-L / 2, .74), (-L / 2 - .3, 1), (-L * .1, .97), (L / 2 + .2, .9), (L / 2 - .2, .68))], 0)); raw(K, 'dark', tubeIn(L, r * .72, r * .9, n))
    else: raw(K, 'bark', hose([(-L / 2, r * .8, 0), (-L * .1, r * .75, .25), (L / 2, r * .6, -.1)], [r, r * .9, r * .7], n, 3)); london.LOW or K('woodRaw', moved(turned([(r * .8, 0), (0, .05)], 9), -L / 2 - .02, r * .8, 0, 0, pi / 2))
    if not london.LOW: [raw(K, 'bark', hose([(x, r * 1.2, s * .2), (x + .5, r * 1.6 + .4, s * (r + .4)), (x + .9, r * 1.6 + .9, s * (r + 1.1))], [.2, .14, .08], 5, 3)) for x, s in ((-L * .28, 1), (L * .12, -1), (L * .3, 1))]; k != 1 and [(K('moss', moved(ball(r * .75, (1.9, .4, .9), (0, 0, 0), .35, 1.5, i, 2), x, r * 1.62 if k == 0 else r * 1.82, 0)), [raw(K, 'fernLight', frond((x + .4, r * 1.75, 0), a + i, .9, .2, 1.0, .9, 3)) for a in (.3, 1.6, 2.9, 4.2, 5.5)]) for i, x in enumerate((-L * .32, 0, L * .25))]
def tubeIn(L, r, y, n): # the inside of a hollow trunk, seen from its ends
    bm = bmesh.new(); A, B = ([bm.verts.new((x, y + sin(i / n * TAU) * r, cos(i / n * TAU) * r)) for i in range(n)] for x in (-L / 2, L / 2 - .1)); [bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n])[::-1]) for i in range(n)]; bm.normal_update(); f = next(iter(bm.faces)); c = f.calc_center_median() - Vector((0, y, 0)); c.x = 0
    if f.normal.dot(c) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm
def root(K, k): # roots at the surface, along X, never further than .7 to a side: 0 a low arch, 1 a long one that dives and comes up, 2 two that part, 3 the stub of a snapped one
    L = ([([(-1.6, -.25, 0), (-1.0, .32, .12), (0, .5, .1), (1.0, .28, -.15), (1.6, -.25, -.1)], [.13, .2, .19, .15, .1]), ([(.1, .46, .1), (.6, .2, .45), (.95, -.2, .6)], [.12, .09, .05])],
        [([(-2.3, -.2, .25), (-1.6, .14, .1), (-.9, .1, -.15), (-.3, -.16, -.2), (.3, .12, .05), (1.1, .18, .25), (1.9, .04, .1), (2.5, -.2, -.1)], [.1, .17, .19, .17, .16, .14, .09, .04]), ([(1.0, .16, .22), (1.5, .1, .5), (1.9, -.12, .62)], [.1, .07, .03])],
        [([(-1.4, -.2, -.2), (-.7, .22, -.1), (.2, .2, .15), (1.1, .1, .45), (1.9, -.15, .6)], [.16, .24, .19, .12, .05]), ([(-.6, .2, -.1), (.2, .16, -.3), (1.2, .2, -.45), (2.2, -.14, -.4)], [.17, .15, .1, .04])],
        [([(-1.1, -.3, .1), (-.5, .2, .05), (.1, .52, 0), (.42, .62, -.05)], [.2, .25, .24, .19]), ([(-.4, .2, .05), (-.1, .02, .45), (.5, -.2, .62)], [.13, .1, .04])])[k]
    [raw(K, 'bark', hose(P, R, 6)) for P, R in L]; k == 3 and raw(K, 'bark', spike((.4, .6, -.05), (.72, .84, -.02), .1, 4))

# ---------- rocks, clay and earth, each fitted into 1 x 1 x 1 ----------
def shelf(K, side, top, bm, t=.7): # what looks up takes another matter than the faces
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); o = bm.copy(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.y > t], context='FACES'); bmesh.ops.delete(o, geom=[f for f in o.faces if f.normal.y <= t], context='FACES'); raw(K, side, bm); raw(K, top, o)
def rough(n, seed, rx, rz, amp=.22): return [(cos(a) * rx * q, sin(a) * rz * q) for i in range(n) for a, q in [((i + .35 * (hsh(seed, i) - .5)) / n * TAU, (1 - amp + 2 * amp * hsh(seed, i, 1)) * min(1.25, 1 / max(abs(cos(i / n * TAU)), abs(sin(i / n * TAU)))) * .88)]] # an uneven outline, between an oval and a rectangle
def step(K, k): # bedrock worn by the weather: three to five beds in one mass, each rounded at its lip and eaten back unevenly from the one below, notched where a joint runs through; it dips and dies into the ground at one end, blocks fallen from it lie at the foot
    N = (4, 3, 5, 3, 4)[k]; n = less(22, 12); L, W, H = 14, 7, 5; low = (.4, 2.7, 3.6, 5.6, .1)[k]; O = []; T = [.55 + .9 * hsh(k, i, 5) for i in range(N)]; T = [t / sum(T) for t in T]
    wave = lambda a, s: .5 + .5 * noise.noise(Vector((cos(a) * 1.3 + s * 3.7, sin(a) * 1.3 + k * 9.1, s * 1.9))) * 1.6; out = lambda a: 1 / (abs(cos(a)) ** 2.6 + abs(sin(a)) ** 2.6) ** (1 / 2.6) * (.86 + .2 * wave(a, 7))
    for i in range(N + 1):
        y = H * sum(T[:i]); h = H * T[i] if i < N else 0
        for d, e in ((.95, 0), (1, .42), (.93, .9)) if i < N else ((.5, 0), (.1, .03)): # d: how far out, e: how high in the bed
            R = []
            for j in range(n):
                a = -(j + .5 * (hsh(k, j) - .5)) / n * TAU; back = sum((.03 + .2 * max(0, wave(a, q + 1)) ** 1.6) * (1.9 if cos(a - low) > .55 else 1) for q in range(1, min(i, N - 1) + 1)); r = max(.1, 1 - back) * d * (1 - .09 * hsh(k, i, j) - (.11 if hsh(i, j, k, 3) < .2 else 0)) * out(a); x, z = cos(a) * L / 2 * r, sin(a) * W / 2 * r
                R.append((x + .12 * i * sin(k), (y + h * e) * (1 - .09 * cos(a - low) * r) + .16 * (hsh(j, i, k, int(e * 9)) - .5) * (i > 0 or e > 0) if i or e else -1, z))
            O.append(R)
    shelf(K, 'sandstone', 'sandstoneTop', solid(O), .74)
    if not london.LOW: [shelf(K, 'sandstone', 'sandstoneTop', moved(ball(s, (1.25, .75, 1), (0, 0, 0), .24, 1.1, k * 5 + j, 1), cos(a) * 7.1, .15 * s, sin(a) * 3.9, j * 2, .3 * (hsh(j, k) - .5)), .86) for j, (a, s) in enumerate([(.9 + 1.7 * j + .9 * hsh(k, j, 8), .55 + .75 * hsh(j, k, 4)) for j in range(4)])]
def slabs(K, k): # thin plates of sandstone: 0 one tilted on another, 1 three standing on edge, 2 broken flat
    S = (((0, .6, 0, .1, 5, 3, .7), (.8, 1.7, -.3, .32, 4.2, 2.6, .6), (-3.2, .3, 1.5, -.3, 1.8, 1.4, .5)), ((-2.2, 1.3, 0, 1.1, 2.4, 2.6, .55), (.2, 1.6, -.2, 1.25, 2.9, 2.8, .6), (2.5, 1.0, .2, .95, 2.2, 2.2, .5)), ((-2.3, .4, .2, .08, 2.6, 2.6, .7), (1.5, .45, -.4, -.1, 3.0, 2.4, .8), (3.9, .3, 1.3, .25, 1.4, 1.3, .6)))[k]
    for i, (x, y, z, r, l, w, h) in enumerate(S): shelf(K, 'sandstone', 'sandstoneTop', moved(extrude('y', rough(less(7, 5), k * 5 + i, l, w, .18), -h / 2, h / 2, 3, .12), x, y, z, .3 * (i - 1), r), t=.6)
def terrace(K, k): # a step of banded clay, its face to +z: cliffs and benches, cut by gullies, lower at both ends
    P = (((0, 0), (.06, .12), (.1, .34), (.26, .4), (.3, .66), (.46, .72), (.5, .95), (.6, 1)), ((0, 0), (.1, .1), (.16, .52), (.2, .58), (.42, .64), (.47, .93), (.56, 1)), ((0, 0), (.05, .2), (.2, .25), (.24, .5), (.36, .54), (.4, .78), (.54, .82), (.57, .97), (.66, 1)))[k]; n = 8 if london.LOW else 14; L, W, H = 34, 18, 20; O = []
    if london.LOW: P = P[:1] + P[2:-1:2] + P[-1:]
    for i in range(n + 1):
        u = i / n * 2 - 1; g = abs(sin(u * 4.2 + k * 1.7 + .8 * sin(u * 9 + k))) ; e = 1 - .5 * abs(u) ** 4 - .1 * hsh(k, i); R = [((u * L / 2) * (1 - .05 * y), H * y * e * (1 - .06 * g * (y > .9)), W * (.5 - d - .17 * (1 - g) * (1 - .45 * y) * (1 if d or y else .9) - .07 * hsh(k, i, j)) * (1 - .35 * abs(u) ** 5)) for j, (d, y) in enumerate(P)]; O.append([(R[0][0], -1, R[0][2])] + R + [(u * L / 2 * .95, H * e * .94, -W * .5), (u * L / 2, -1, -W * .5)])
    shelf(K, 'clay', 'clayTop', solid(O), .62)
def badland(K, k, low=0): # a hill eaten by rain: a crest with ribs running down both sides; low: a soft mound
    nx, nz = (8, 6) if london.LOW else (15, 10); L, W, H = (24, 13, 7) if low else (40, 26, 20); bm = bmesh.new(); V = []
    for i in range(nx + 1):
        for j in range(nz + 1):
            u, v = i / nx * 2 - 1, j / nz * 2 - 1; c = v - .22 * sin(u * 3 + k); b = max(0, 1 - abs(u) ** 2.6) * max(0, 1 - abs(c) ** (1.5 if not low else 2.2)) if abs(v) < 1 else 0; g = abs(sin(u * (6.5 if not low else 3.2) + k * 1.3 + .5 * sin(c * 4))); h = b ** (.85 if not low else .8) * (.72 + .28 * (.6 + .4 * sin(u * 2.3 + k * 2))) * (1 - (.5 if not low else .22) * (1 - g) * min(1, abs(c) * 1.8 + .15)) + .05 * noise.noise(Vector((u * 3, v * 3, k)))
            V.append(bm.verts.new((u * L / 2 * (1 - .06 * hsh(k, i, j)), -1 if max(abs(u), abs(v)) > .99 else max(0, h) * H, v * W / 2)))
    [bm.faces.new((V[i * (nz + 1) + j], V[i * (nz + 1) + j + 1], V[(i + 1) * (nz + 1) + j + 1], V[(i + 1) * (nz + 1) + j])) for i in range(nx) for j in range(nz)]; shelf(K, 'ash' if low else 'clay', 'ashTop' if low else 'clayTop', bm, .86 if low else .8)
def bank(K, k): # earth torn open, its fresh face to +z: a lip of sod that overhangs, roots hanging from it, clods at the foot
    n = 7 if london.LOW else 13; L, W, H = 30, 15, 11; O = []; Lp = []
    for i in range(n + 1): u = i / n * 2 - 1; e = 1 - .5 * abs(u - .45 * (k - 1)) ** 2.4 - .14 * hsh(k, i); q = .5 - .12 * hsh(i, k, 2) - .09 * sin(u * (5 + 1.5 * k) + k * 2); x = u * L / 2; R = [(x, -1, W * .5), (x, 0, W * .5), (x, H * .2 * e, W * (q - .08)), (x, H * .62 * e, W * (q - .2)), (x, H * .9 * e, W * (q - .17)), (x, H * .93 * e, W * (q - .1)), (x, H * e, W * (q - .13)), (x, H * e * .96, -W * .5), (x, -1, -W * .5)]; O.append(R); Lp.append((x, H * .9 * e, W * (q - .12)))
    shelf(K, 'earth', 'sod', solid(O), .62)
    for i in range(5 if london.LOW else 16): j = i / (5 if london.LOW else 16) * (n - 1); p = Lp[int(j)]; x, y, z = p[0] + 2 * hsh(i), p[1], p[2]; l = H * (.2 + .4 * hsh(i, k)); raw(K, 'bark', hose([(x, y, z - .6), (x + .3, y - l * .2, z + .4), (x + (hsh(i, 5) - .5) * 2, y - l, z + .1 * l)], [.2, .13, .03], 4))
    london.LOW or [shelf(K, 'earth', 'sod', moved(ball(1.1 * (.6 + .7 * hsh(j, k)), (1.3, .7, 1), (0, 0, 0), .5, 1.2, j + k, 1), -12 + j * 4.7, .2, W * .45, j), .75) for j in range(6)]
def clod(K, k): # a block of ground thrown out, grass still on its tilted top
    for i, (x, z, r, s) in enumerate((((0, 0, .22, 1), (2.6, 1.0, -.3, .45)), ((-.6, 0, -.3, .9), (2.0, -.4, .35, .6)), ((0, 0, .1, 1), (-2.6, .9, .5, .4), (2.4, 1.2, -.2, .35)))[k]): shelf(K, 'earth', 'sod', moved(extrude('y', rough(less(8, 6), k * 4 + i, 3 * s, 1.9 * s, .2), -1.3 * s, 1.1 * s, 2, .3 * s), x, .9 * s, z, .4 * i, r), .8)
    x0, q = ((0, .22), (-.6, -.3), (0, .1))[k]; top = lambda x: (1.75, 1.6, 1.85)[k] + (x - x0) * q
    if not london.LOW: [raw(K, 'bark', hose([(x, top(x) - .5, 1.5), (x + .15, top(x) - .8, 1.95), (x + .4, top(x) - 1.5, 2.0)], [.09, .07, .02], 4)) for x in (-1.7, -.5, 1.1)]; [raw(K, 'grassDry', ngon([(x - .2, top(x), z), (x + .2, top(x), z), (x + .1, top(x) + .75, z + .2)])) for i in range(7) for x, z in [(-1.7 + .5 * i, (hsh(i, k) - .5) * 2)]]
def gravelBar(K, k): # a bar of sand and gravel left by the current, pebbles on its back
    n = less(16, 9); R = lambda q, y: [(cos(a) * 11 * q * (1 + .18 * sin(a * 2 + k) + .08 * hsh(k, i)), y, sin(a) * 4.4 * q * (1 + .2 * sin(a * 3 + k))) for i in range(n) for a in [-i / n * TAU]]; raw(K, 'gravel', solid([R(1.08, -.5), R(1, 0), R(.8, .55), R(.42, .95), R(.1, 1.05)], 2)); london.LOW or [K('pebble', moved(ball(.35 + .4 * hsh(i, k), (1.2, .6, 1), (0, 0, 0), .2, 1, i, 1), cos(a) * 8.5 * q, .75 - .5 * q * q, sin(a) * 3.2 * q, i)) for i in range(12) for a, q in [(i * 2.4, sqrt(hsh(i, 2, k)))]]
def pebbles(K, k): [raw(K, 'pebble', moved(ball(r, (1.25, .65, 1), (0, 0, 0), .18, 1.2, i + k, 1), cos(a) * q, r * .3, sin(a) * q, i)) for i in range(4 if london.LOW else 8) for a, q, r in [(i * 2.4 + k, .25 + 1.3 * hsh(i, k), .18 + .3 * hsh(k, i))]] # stones on a bank, 2.6 m across

# ---------- bones, eggs and what lies on the ground ----------
def skull(K): # skull of an old Triceratops, 8 m, half sunk, seen from afar: frill with two windows, three horns, empty eyes
    n = less(18, 11); U = Vector((-.8, .6, 0)); O = Vector((-1.2, 1.7, 0)); R = lambda f, d: [tuple(O + (Vector((0, 0, 1)) * sin(t) * 2.35 + U * (cos(t) * 2.9 + .2)) * f * (1 + (.07 if i % 2 else 0) * (f > .9)) + Vector((.6, .8, 0)) * (d + .5 * (1 - f * f) - .2 * abs(sin(t)))) for i in range(n) for t in [(i / (n - 1) * 2 - 1) * 2.0]]
    K('bone', solid([R(.3, .3), R(.72, .1), R(1, 0), R(.97, -.2), R(.3, -.1)], 0)); hide(K, [flesh([(-1.5, 1.55, 0, .9, .85), (-.4, 1.5, 0, .95, .95), (.6, 1.25, 0, .75, .9), (1.5, .95, 0, .48, .75), (2.5, .6, 0, .3, .55), (3.1, .3, 0, .16, .4)], 14, 2.5, .25), *[flesh([(-.9, 1.6, s * .6, .3, .3), (.0, 2.0, s * .62, .3, .3), (.5, 1.7, s * .6, .2, .2)], 8, 2, .2) for s in PM], *[flesh([(-1.2, .9, s * .95, .18, .25), (0, .7, s * 1.0, .16, .22), (.9, .6, s * .7, .14, .2)], 7, 2, .25) for s in PM]], .11, 760, 'bone')
    for s in PM: K('bone', hose([(-.1, 2.15, s * .62), (1.3, 3.1, s * .95), (2.7, 3.75, s * 1.15)], [.3, .21, .02], 8, 3)); K('dark', ball(.3, (1, .9, .35), (.35, 1.75, s * .78), sub=1), ball(.34, (1.3, .8, .3), (2.0, .95, s * .34), sub=1), moved(ball(.52, (1, .22, .8), (0, 0, 0), sub=1), -2.3, 3.0, s * 1.0, 0, -.64))
    K('bone', spike((2.0, 1.45, 0), (2.5, 2.25, 0), .26, 7))
def skullSmall(K, k): # 0 a duckbill's, 1.1 m, 1 a three-horned calf's with its ribs
    if k == 0: K('bone', flesh([(-.5, .25, 0, .2, .24), (-.1, .3, 0, .22, .25), (.25, .2, 0, .14, .16), (.5, .12, 0, .22, .07), (.62, .1, 0, .16, .04)], 9, 2.4, .2)); K('dark', [ball(.1, (1.1, .9, .4), (-.15, .36, s * .2), sub=1) for s in PM], [ball(.09, (1.6, .6, .4), (.25, .26, s * .13), sub=1) for s in PM])
    else: K('bone', flesh([(.9, .3, 0, .18, .2), (1.3, .25, 0, .14, .17), (1.6, .12, 0, .05, .08)], 8, 2.3, .2), spike((1.1, .45, .1), (1.4, .7, .18), .05, 5), spike((1.1, .45, -.1), (1.4, .7, -.18), .05, 5), hose([(.8, .32, 0), (0, .28, .1), (-1.2, .1, 0)], [.1, .1, .05], 5)); K('bone', [hose([(x, .3, s * .05), (x - .05, .62 - abs(x) * .1, s * .42), (x - .1, .25, s * .66), (x - .1, -.05, s * .5)], [.045, .045, .04, .03], 4) for x in (.5, .25, 0, -.25, -.5) for s in PM])
def eggs(K): # a clutch in its ring of leaves and mud, 2 m
    K('earth', turned([(1.05, -.2), (.98, .2), (.72, .36), (.6, .2), (0, .12)], 11)); K('egg', [moved(turned([(0, 0), (.13, .06), (.17, .2), (.12, .36), (0, .43)], 7), cos(a) * r, .14, sin(a) * r, a, .35) for i in range(9) for a, r in [(i * .785, .36 if i < 8 else 0)]]); london.LOW or [raw(K, 'fernDead', frond((cos(a) * .8, .3, sin(a) * .8), a + 1.3, .8, .16, .1, .3, 3)) for a in [i * .7 for i in range(9)]]
def cones(K): K('cone', [moved(turned([(0, -.16), (.1, -.1), (.13, 0), (.09, .12), (0, .2)], 6), x, .09, z, i, 1.4) for i, (x, z) in enumerate(((0, 0), (.5, .2), (-.35, .45), (.2, -.5), (-.6, -.2)))]); london.LOW or [raw(K, 'needleDead', leafBlade((x, .03, z), (x + cos(a) * .6, .06, z + sin(a) * .6), .1)) for x, z, a in ((.3, .5, 1), (-.5, .1, 3), (.1, -.2, 5), (.6, -.3, 0))]
def feathers(K): [raw(K, ('feather', 'featherDark')[i % 2], leafBlade((x, .03, z), (x + cos(a) * .7, .1, z + sin(a) * .7), .11)) for i, (x, z, a) in enumerate(((0, 0, .4), (.6, .5, 2.2), (-.5, .4, 4.4)))]
def print3(K): # a three-toed print, 1.1 m, the rim of mud it pushed up; towards +x
    P = [(-.42, .0), (-.3, .2), (-.05, .22), (.12, .5), (.42, .62), (.3, .3), (.2, .14), (.62, .1), (.72, 0)]; P += [(x, -z) for x, z in P[-2:0:-1]]; n = len(P); R = lambda q, y: [(x * q, y, z * q) for x, z in P]; raw(K, 'mud', solid([R(1.25, -.04), R(1.12, .07), R(1, .05), R(.9, .012)], 0)); raw(K, 'mudDark', (lambda bm: (bmesh.ops.triangulate(bm, faces=bm.faces), bm)[1])(ngon([(x * .92, .015, z * .92) for x, z in P[::-1]])))

V = lambda fn, n, name: {name + str(k): (lambda K, k=k: fn(K, k)) for k in range(n)}
TREES = {**V(cedarOld, 5, 'cedarOld'), **V(cedar, 4, 'cedar'), **V(pine, 4, 'pine'), **V(twisted, 3, 'twisted'), 'lastPine': lastPine, **V(cypress, 3, 'cypress'), 'twinCypress': twinCypress, **V(broad, 4, 'broad'), **V(lambda K, k: broad(K, k + 1, 1), 2, 'magnolia'), **V(dead, 3, 'dead'), **V(burnt, 5, 'burnt'), **V(burntPine, 3, 'burntPine')}
PLANTS = {'magnoliaBush': magnoliaBush, **V(bush, 2, 'bush'), **V(fern, 4, 'fern'), **V(treeFern, 3, 'treeFern'), **V(palm, 4, 'palm'), **V(reed, 3, 'reed'), **V(grass, 2, 'grass'), **V(stump, 2, 'stump'), 'rootPlate': rootPlate, **V(snag, 3, 'snag'), **V(log, 3, 'log'), 'knees': lambda K: knees(K, .4, 2.6, 7, 9)}
SMALL = {'skull': skull, **V(skullSmall, 2, 'skullSmall'), 'eggs': eggs, 'pebbles0': lambda K: pebbles(K, 0), 'pebbles1': lambda K: pebbles(K, 5), 'pteroSmall': pteroSmall, 'pteroPerch': lambda K: pteroSmall(K, 1)}
TINY = {**V(root, 4, 'root'), 'cones': cones, 'feathers': feathers, 'print': print3, 'shell': shellOnly, 'bird': bird} # light as they are
STONES = {**V(step, 5, 'rockStep'), **V(slabs, 3, 'rockSlab'), **V(terrace, 3, 'rockTerrace'), **V(badland, 3, 'rockBadland'), **V(lambda K, k: badland(K, k + 3, 1), 3, 'rockMound'), **V(bank, 3, 'rockBank'), **V(clod, 3, 'rockClod'), **V(gravelBar, 2, 'rockBar')}
def fitted(parts): # all the zones of a stone in one box of 1 x 1 x 1, its foot a little under the ground
    A = [v for _, o in parts for v in o.data.vertices]; lo, hi = ([f(v.co[i] for v in A) for i in range(3)] for f in (min, max))
    for v in A: v.co = Vector(((v.co.x - lo[0]) / (hi[0] - lo[0]) - .5, (v.co.y - lo[1]) / (hi[1] - lo[1]) - .5, -.05 if v.co.z < -.01 else v.co.z / hi[2]))
    return parts
def version(P, low, tail): london.LOW = low; O = {n + tail: model(f) for n, f in P.items()}; london.LOW = 0; return O
BLOCKS = {'rockBlock%d' % k: [('sandstone', outcrop(s, B))] for k, (s, B) in enumerate(((3, [(1, (1.1, .9, .8), (0, 0, 0), 9), (.45, (1, .9, .7), (1.15, .5, -.05), 7)]), (12, [(1, (1, 1, 1.05), (0, 0, 0), 10)]), (29, [(1, (1.3, .8, .7), (0, 0, 0), 9), (.5, (1, 1, .8), (-1.2, .5, -.05), 7), (.35, (1, 1, .8), (1.3, .6, -.05), 6)]), (41, [(.8, (1, .9, 1.2), (-.5, 0, 0), 8), (.7, (1, 1, 1), (.75, .2, 0), 8)]), (57, [(1, (1.2, 1, .6), (0, 0, 0), 8), (.55, (1, .8, .9), (.5, -.3, .5), 7)])))}
BLOCKS.update({n + 'Far': [('sandstone', bake(obj((lambda b, o: (b.from_mesh(o.data), b)[1])(bmesh.new(), L[0][1])), ('DECIMATE', dict(ratio=.4))))] for n, L in list(BLOCKS.items())})
export({**version(SKINNED, 0, ''), **version(SKINNED, .07, 'Far'), **version(TREES, 0, ''), **version(TREES, .1, 'Far'), **version(TREES, 9, 'Afar'), **version(PLANTS, 0, ''), **version(PLANTS, .1, 'Far'), **version(SMALL, 0, ''), **version(SMALL, .05, 'Far'), **version(TINY, 0, ''), **{n: fitted(p) for n, p in {**version(STONES, 0, ''), **version(STONES, .1, 'Far')}.items()}, **BLOCKS}, 'extinction_living', air={'pteroFly', 'pteroFlyFar', 'pteroSmall', 'pteroSmallFar', 'bird'})
