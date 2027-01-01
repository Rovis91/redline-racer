# The runner of "extinction" (Extinction '66): one tyrannosaur, 9.6 m long, hip at 2.6 m, body level, drawn standing. One skin from the snout to the tail and the toes, over the joints listed in shapes-extinction-vehicle.js, which bends it; jaw, mouth, teeth, eyes, claws and the bristles of the neck are zones apart.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/extinction-vehicle.py -- src/maps/extinction/shapes-extinction-vehicle-blender.js
# Frame and volumes of london.py: metres, y up, z to the right, facing +x; origin on the ground, under the hips.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import london
from london import *

def flesh(P, n=18, e=2., step=.12, lump=0, seed=0): # a limb or a body: [x, y, z, half width, half height] along its line, rounded between the points; e: 2 an ellipse, more a square section; lump: folds of the hide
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
def spike(a, b, r, n=6, bow=(0, 0, 0)): m = [(p + q) / 2 + o for p, q, o in zip(a, b, bow)]; return hose([a, m, b], [r, r * .7, .006], n, 3) # a tooth, a claw

LEG = lambda s: [(.02, 2.62, s * .42), (.60, 1.66, s * .60), (-.24, .84, s * .50), (.10, .15, s * .48)] # hip, knee, ankle, root of the toes: the joints of shapes-extinction-vehicle.js
TOES = lambda s: [((.86, .05, s * .50), 1), ((.66, .05, s * .84), .88), ((.68, .05, s * .17), .88)]
def rex(K):
    V = [flesh([(-5.28, 2.50, 0, .02, .02), (-4.7, 2.40, 0, .075, .09), (-3.9, 2.36, 0, .15, .18), (-3.0, 2.40, 0, .245, .30), (-2.1, 2.48, 0, .35, .43), (-1.2, 2.58, 0, .46, .56), (-.5, 2.62, 0, .56, .66), (.1, 2.62, 0, .62, .72), (.75, 2.54, 0, .70, .80), (1.35, 2.53, 0, .68, .78), (1.85, 2.66, 0, .52, .66), (2.2, 2.92, 0, .385, .54), (2.5, 3.18, 0, .33, .46), (2.85, 3.40, 0, .33, .40)], 24, 2.15, .12, .06),
         flesh([(2.66, 3.38, 0, .30, .34), (2.95, 3.47, 0, .43, .36), (3.22, 3.50, 0, .43, .35), (3.48, 3.47, 0, .31, .31), (3.8, 3.41, 0, .245, .27), (4.1, 3.36, 0, .215, .235), (4.28, 3.32, 0, .17, .19), (4.36, 3.30, 0, .10, .12)], 18, 3.)] # body and tail, then the square skull, narrow before the eyes
    for s in PM:
        h, k, a, t = LEG(s)
        V += [flesh([(-.16, 2.90, s * .38, .28, .46), (.02, 2.5, s * .52, .37, .70), (.32, 2.06, s * .60, .35, .60), (.55, 1.72, s * .61, .25, .36), (.60, 1.50, s * .60, .18, .23)], 14, 2.1, .1, .1, s), # the thigh
              flesh([(.60, 1.74, s * .60, .18, .20), (.42, 1.45, s * .59, .235, .30), (.14, 1.18, s * .56, .20, .25), (-.11, .96, s * .52, .14, .17), (-.25, .83, s * .50, .15, .18), (-.16, .64, s * .495, .13, .145), (-.02, .38, s * .485, .135, .145), (.10, .18, s * .48, .19, .17), (.24, .12, s * .49, .19, .11)], 12, 2., .08, .05, s + 4), # the shin, its heel, the long foot
              flesh([(-.9, 2.44, s * .24, .22, .30), (-.35, 2.5, s * .36, .28, .40), (.1, 2.5, s * .40, .2, .3)], 12), # what ties the leg to the tail
              flesh([(1.68, 2.44, s * .50, .13, .20), (1.66, 2.20, s * .62, .10, .12), (1.58, 2.0, s * .64, .075, .085), (1.72, 1.88, s * .62, .06, .065), (1.90, 1.82, s * .58, .055, .055)], 10, 2., .08), # the small arm
              flesh([(3.02, 3.74, s * .27, .05, .05), (3.24, 3.82, s * .30, .09, .075), (3.44, 3.76, s * .25, .07, .05)], 8), flesh([(3.5, 3.71, s * .13, .05, .05), (3.85, 3.64, s * .12, .05, .045), (4.14, 3.55, s * .09, .05, .04)], 8), # brow, ridge of the snout
              ball(.25, (1.1, .62, 1.0), (3.0, 3.32, s * .31))] # the muscle that shuts the jaw
        V += [hose([(t[0] + .02, .14, t[2] + (p[2] - t[2]) * .25), (t[0] * .45 + p[0] * .55, .16 * q, t[2] * .4 + p[2] * .6), (p[0] - .12, .09, p[2]), p], [.14, .13 * q, .105 * q, .065], 9, 3) for p, q in TOES(s)]; V.append(hose([(-.10, .42, s * .40), (-.22, .30, s * .34)], [.06, .035], 7, 3))
        K('claw', [spike((p[0] - .05, .085, p[2]), (p[0] + .20, .015, p[2] + (p[2] - t[2]) * .2), .055 * q, 6, (0, .035, 0)) for p, q in TOES(s)], spike((-.21, .31, s * .345), (-.29, .17, s * .33), .03, 5), [spike((1.88, 1.82 - .03 * i, s * (.60 - .06 * i)), (2.06, 1.70 - .04 * i, s * (.62 - .1 * i)), .026, 5, (.02, .02, 0)) for i in (0, 1)])
        K('eye', ball(.062, (1, 1, .8), (3.33, 3.635, s * .315), sub=2)); K('pupil', ball(.03, (.7, 1.25, .5), (3.35, 3.64, s * .358), sub=1))
        K('nostril', ball(.035, (1.3, .8, .5), (4.24, 3.42, s * .155), sub=1))
        K('tooth', [spike((x, 3.20, s * z), (x - .03, 3.20 - l, s * (z - .01)), .03, 5, (.015, 0, 0)) for i, x in enumerate((3.42, 3.52, 3.62, 3.72, 3.82, 3.92, 4.02, 4.12, 4.21)) for z in [.255 - .012 * i - .0007 * i * i] for l in [(.08, .11, .14, .17, .16, .13, .15, .12, .08)[i]]])
        K('toothLow', [spike((x, 3.03, s * z), (x - .02, 3.03 + l, s * (z - .01)), .025, 5, (.01, 0, 0)) for i, x in enumerate((3.50, 3.60, 3.70, 3.80, 3.90, 4.0, 4.09)) for z in [.205 - .014 * i] for l in [(.07, .09, .11, .11, .10, .11, .09)[i]]])
    K.skin('hide', V, .035, 11000)
    K('jaw', flesh([(2.94, 3.10, 0, .31, .13), (3.2, 3.02, 0, .30, .14), (3.55, 2.98, 0, .24, .105), (3.9, 2.98, 0, .185, .085), (4.12, 3.0, 0, .14, .075), (4.22, 3.02, 0, .07, .04)], 14, 2.6, .12)); K('mouth', flesh([(3.1, 3.09, 0, .22, .05), (3.5, 3.075, 0, .15, .045), (3.85, 3.06, 0, .10, .035), (4.02, 3.07, 0, .05, .02)], 8)); K('mouth', flesh([(3.05, 3.20, 0, .27, .03), (3.6, 3.165, 0, .19, .02), (4.1, 3.15, 0, .13, .02)], 8))
    N = [(1.0, 3.28, .30), (1.35, 3.27, .30), (1.7, 3.27, .27), (1.98, 3.36, .24), (2.2, 3.50, .22), (2.42, 3.62, .2), (2.62, 3.70, .2), (2.82, 3.77, .22)] # the line of the nape: [x, y, how wide the mane is]
    for i in range(20 if london.LOW else 90):
        u = hsh(i, 1) * (len(N) - 1); j = int(u); f = u - j; x, y, w = (p + (q - p) * f for p, q in zip(N[j], N[j + 1])); z = (hsh(i, 2) * 2 - 1) * w; y -= .09 + z * z * 1.5; l = .13 + .13 * hsh(i, 3); K.z.setdefault('bristle', []).append(K.put(hose([(x, y, z), (x - l * .7, y + l * .32, z * 1.2), (x - l * 1.6, y + l * .34, z * 1.3)], [.026, .018, .004], 3)))
PARTS = dict(rex=rex)
export({'rex': model(rex), **lights(PARTS, rex=.015)}, 'extinction_vehicle', air={'rex', 'rexFar'})
