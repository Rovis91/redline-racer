# The organic shapes of "rome" (Panem et Circenses), modelled by script: the four horses of the quadriga cut at the joints that move, the charioteer, the chariot (shell, wheel, pole and yoke); then the people, statues, animals, plants and small things of the city.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/rome.py -- src/maps/rome/shapes-rome-blender.js
# Metres, front towards +X. The horse stands around x = 0; its joints are those of src/maps/rome/chariot-rome.js. The charioteer and the chariot are in the frame of the car.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def thin(o, tris): return bake(o, ('TRIANGULATE', {}), ('DECIMATE', dict(ratio=min(1, tris / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))))
def limb(P, n=7): return [tube(a, b, ra, rb, n) for (a, ra), (b, rb) in zip(P, P[1:])]
def both(f): return [t for s in (-1, 1) for t in f(s)]
def hoop(x0, x1, z, a, b, n=12): # a strap round the body: an elliptic band, a = half-height, b = half-width
    bm = bmesh.new(); R = [[bm.verts.new((x + (z1 if k else 0), math.cos(i / n * math.tau) * b, z + math.sin(i / n * math.tau) * a)) for i in range(n)] for k, (x, z1) in enumerate(((x0, 0), (x1, 0)))]
    for i in range(n): bm.faces.new((R[0][i], R[0][(i + 1) % n], R[1][(i + 1) % n], R[1][i]))
    return bm

# ---------- the horse, 1.6 m at the withers ----------
def horse_body(): # deep chest, tucked belly, round croup; girth, breast band, back pad with its two terrets
    B = [ball(.37, (1.5, .72, .86), (-.02, 0, 1.15)), ball(.33, (1.0, .82, 1.08), (.46, 0, 1.17)), ball(.35, (1.05, .84, .98), (-.56, 0, 1.2)), ball(.24, (.9, .9, 1.1), (.68, 0, 1.2)), ball(.2, (1.5, .5, .6), (.32, 0, 1.44))]
    B += both(lambda s: [ball(.2, (1, .62, 1.25), (.5, s * .17, 1.12)), ball(.23, (1.05, .62, 1.2), (-.6, s * .16, 1.16))])
    return [('coat', fuse(B, .04, 300)), ('team', obj(join([hoop(.24, .33, 1.15, .355, .3), hoop(.72, .8, 1.22, .24, .225, 10)]))), ('pad', thin(obj(ball(.2, (1.0, 1.15, .42), (.28, 0, 1.47), 0, 1, 0, 2)), 40)),
        ('gold', obj(join(both(lambda s: [ball(.035, (1, 1, 1.5), (.28, s * .12, 1.58), 0, 1, 0, 1), ball(.045, (1, .5, 1), (.29, s * .3, 1.2), 0, 1, 0, 1)]) + [ball(.05, (.5, 1, 1.2), (.93, 0, 1.18), 0, 1, 0, 1)])))]
def horse_head(): # arched neck, wedge head with cheek and nostril, roached mane in tufts, plume and bronze front plate
    B = limb([((.5, 0, 1.24), .25), ((.72, 0, 1.52), .18), ((.88, 0, 1.76), .135), ((.95, 0, 1.92), .115)], 9) + [ball(.13, (1, .82, 1.05), (1.0, 0, 1.9)), ball(.1, (1, .95, 1), (1.09, 0, 1.8)), tube((1.0, 0, 1.92), (1.37, 0, 1.66), .115, .07, 8), ball(.072, (1.1, .95, .95), (1.38, 0, 1.65))] + both(lambda s: [tube((.97, s * .06, 1.99), (.98, s * .085, 2.14), .035, .008, 4)])
    m = [ball(.1, (.75, .38, 1), (.46 + i * .078, 0, 1.55 + i * .078 + (.03 if i % 2 else 0)), .15, 5, i, 1) for i in range(6)] + [ball(.075, (1.3, .6, .7), (1.05, 0, 2.02), .15, 5, 9, 1)]
    straps = [tube((1.2, 0, 1.71), (1.235, 0, 1.79), .1, .1, 8)] + both(lambda s: [tube((1.24, s * .088, 1.74), (.99, s * .112, 1.92), .016, .016, 4)])
    plume = [ball(.075, (.6 + i * .16, .4, 1.5), (1.02 - i * .07, 0, 2.2 + (.04 if i == 1 else 0)), .1, 4, i, 1) for i in range(3)]
    return [('coat', fuse(B, .032, 260)), ('mane', thin(obj(join(m)), 90)), ('leather', obj(join(straps))), ('team', thin(obj(join(plume)), 48)), ('gold', obj(join([box(.05, .1, .2, (1.17, 0, 1.92)), ball(.05, (1, 1, 1), (1.0, 0, 2.08), 0, 1, 0, 1)]))), ('dark', obj(join(both(lambda s: [ball(.026, (1, .5, 1), (1.12, s * .092, 1.86), 0, 1, 0, 1), ball(.018, (1, .6, 1), (1.42, s * .045, 1.67), 0, 1, 0, 1)]))))]
def horse_tail(): return [('mane', fuse(limb([((-.8, 0, 1.36), .06), ((-.98, 0, 1.26), .085), ((-1.1, 0, .98), .095), ((-1.13, .02, .72), .07), ((-1.16, .03, .5), .02)], 7) + [ball(.07, (.8, 1.1, 1.7), (-1.04, -.03, .92))], .035, 60))]
def fore_arm(): return [('coat', fuse(limb([((.5, 0, 1.16), .13), ((.55, 0, .98), .11), ((.57, 0, .74), .072), ((.57, 0, .57), .056)], 8) + [ball(.064, (1, .95, 1.1), (.58, 0, .57))], .028, 64))]
def thigh(): return [('coat', fuse([ball(.2, (1, .6, 1.25), (-.58, 0, 1.08))] + limb([((-.56, 0, 1.02), .16), ((-.6, 0, .82), .105), ((-.7, 0, .6), .058)], 8) + [ball(.062, (1.25, .85, 1.1), (-.715, 0, .575))], .03, 78))]
def shank(x): # from the knee (or the hock) to the hoof, a feathered fetlock, a pastern sloping forward
    return [('sock', fuse(limb([((x, 0, .57), .055), ((x + .005, 0, .4), .042), ((x, 0, .2), .042)], 7) + [ball(.056, (1.1, .95, 1), (x - .008, 0, .17)), tube((x, 0, .17), (x + .05, 0, .08), .046, .05, 7)], .024, 56)), ('hoof', obj(tube((x + .065, 0, 0), (x + .045, 0, .095), .078, .055, 7)))]

# ---------- the charioteer: knees bent, leaning on the reins, a chest bound with leather straps ----------
def driver():
    F = .6; Y = [.13, -.13]; legs = []; skin = []
    for i, y in enumerate(Y): x = -1.24 - i * .14; legs += limb([((x + .02, y, F + .06), .055), ((x + .09, y, F + .3), .066)], 7); skin += limb([((x + .09, y, F + .28), .07), ((-1.36, y * .8, F + .52), .09)], 7)
    boots = [t for i, y in enumerate(Y) for t in [box(.24, .1, .08, (-1.2 - i * .14, y, F + .04))] + [tube((-1.225 - i * .14 + .02 * k, y, F + .1 + .07 * k), (-1.22 - i * .14 + .02 * k, y, F + .125 + .07 * k), .068, .068, 7) for k in range(3)]]
    skirt = bmesh.new(); n = 14; R = [[skirt.verts.new((cx + math.cos(i / n * math.tau) * a * (1 + (.09 if i % 2 else -.05) * f), math.sin(i / n * math.tau) * b * (1 + (.09 if i % 2 else -.05) * f), z)) for i in range(n)] for cx, z, a, b, f in ((-1.36, F + .4, .21, .26, 1), (-1.35, F + .58, .175, .215, .5), (-1.335, F + .72, .13, .17, 0))]
    for p, q in zip(R, R[1:]): [skirt.faces.new((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i])) for i in range(n)]
    skirt.faces.new(R[0][::-1])
    chest = [ball(.2, (.78, 1.0, 1.05), (-1.3, 0, F + .84)), ball(.17, (.82, 1.02, .9), (-1.33, 0, F + .7)), ball(.15, (.75, 1.65, .62), (-1.265, 0, F + .96))] + limb([((-1.27, .22, F + .97), .078), ((-1.19, .27, F + .82), .066)], 7)
    flesh = limb([((-1.19, .27, F + .83), .052), ((-1.0, .12, F + .88), .042)], 7) + [ball(.055, (1, 1, .9), (-.98, .1, F + .89))] + [tube((-1.26, 0, F + .98), (-1.22, 0, F + 1.12), .06, .056, 7), ball(.112, (1, .9, 1.15), (-1.2, 0, F + 1.2)), ball(.03, (1, .7, 1), (-1.085, 0, F + 1.18))]
    straps = []
    for k in range(4): # bands round the ribs, a little wider than the chest
        bm = bmesh.new(); z = F + .67 + k * .075; cx = -1.335 + k * .018; a, b = .148 + .012 * k, .188 + .008 * k; r = [[bm.verts.new((cx + math.cos(i / 12 * math.tau) * a, math.sin(i / 12 * math.tau) * b, z + h)) for i in range(12)] for h in (0, .042)]; [bm.faces.new((r[0][i], r[0][(i + 1) % 12], r[1][(i + 1) % 12], r[1][i])) for i in range(12)]; straps.append(bm)
    helm = [ball(.135, (1.02, .95, .95), (-1.21, 0, F + 1.25), 0, 1, 0, 2)]; h = thin(obj(join(helm)), 60); [setattr(v, 'co', Vector((v.co.x, v.co.y, max(v.co.z, F + 1.22)))) for v in h.data.vertices]
    crest = [ball(.05, (1, .5, 1.1), (-1.11 - i * .055, 0, F + 1.39 - abs(i - 1.2) * .022), .1, 4, i, 1) for i in range(4)]; brow = [tube((-1.21, 0, F + 1.215), (-1.21, 0, F + 1.24), .143, .143, 10)]
    return [('team', fuse(chest, .03, 120)), ('team', obj(skirt)), ('skin', fuse(flesh, .024, 130)), ('skin', fuse(skin + legs, .03, 80)), ('leather', obj(join(straps + boots))), ('leather', h), ('team', thin(obj(join(crest)), 40)), ('gold', obj(join(brow + [ball(.04, (.6, 1, 1), (-1.13, 0, F + .9), 0, 1, 0, 1)])))]
def whip_arm(): # the right arm and the whip, turning round the shoulder
    F = .6; return [('team', obj(join(limb([((-1.27, -.22, F + .97), .078), ((-1.16, -.31, F + .82), .064)], 7)))), ('skin', thin(obj(join(limb([((-1.17, -.31, F + .83), .052), ((-.97, -.28, F + .96), .042)], 7) + [ball(.055, (1, 1, .9), (-.95, -.28, F + .97), 0, 1, 0, 1)])), 60)),
        ('leather', obj(join(limb([((-1.02, -.28, F + .92), .018), ((-.6, -.33, F + 1.42), .012)], 5) + limb([((-.6, -.33, F + 1.42), .01), ((-.25, -.36, F + 1.52), .009), ((.1, -.4, F + 1.42), .006), ((.32, -.42, F + 1.2), .004)], 4))))]

# ---------- the chariot ----------
def mirrored(half): # the exact mirror image of what stands on y >= 0
    o = obj(half); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); other = bm.copy(); [setattr(v.co, 'y', -v.co.y) for v in other.verts]; bmesh.ops.reverse_faces(other, faces=other.faces); return obj(join([bm, other]))
def shell(): # breastwork curved like a D, falling behind in a swan-neck; a rounded rail on its edge, two raised frames, half a laurel wreath and a wing on the front
    P = [(-.52 - .48 * (1 - math.cos(t)), .6 * math.sin(t)) for t in [i / 7 * math.pi / 2 for i in range(8)]] + [(-1.2, .605), (-1.4, .61), (-1.6, .61), (-1.78, .605), (-1.92, .59)] # the plan, from the middle of the front to the rear
    top = lambda x: 1.2 if x > -.72 else 1.2 - .5 * (lambda k: k * k * (3 - 2 * k))(min(1, (-.72 - x) / .95)) + (.1 * max(0, (-1.72 - x) / .2)) # it curls up again at the end
    N = []
    for i, (x, y) in enumerate(P): a = P[max(0, i - 1)]; b = P[min(len(P) - 1, i + 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy); N.append((dy / l, -dx / l) if i else (1, 0))
    bm = bmesh.new(); G = []
    for (x, y), (nx, ny) in zip(P, N):
        t = top(x); prof = [(0, .5), (.012, .62), (.035, .64), (.035, .7), (.012, .72), (.012, t - .15), (.03, t - .12), (.03, t - .06), (.05, t - .04), (.055, t + .01), (.01, t + .04), (-.045, t + .01), (-.05, t - .05), (-.04, .55)] # outside from the foot to the rail, then down the inside
        G.append([bm.verts.new((x + nx * d, max(0, y + ny * d), z)) for d, z in prof])
    for a, b in zip(G, G[1:]): [bm.faces.new((a[k], b[k], b[k + 1], a[k + 1])) for k in range(len(a) - 1)]
    bm.faces.new(G[-1])
    def on(t, out, z): i = min(len(P) - 2, int(t)); f = t - i; return Vector((P[i][0] + (P[i + 1][0] - P[i][0]) * f + N[i][0] * out, P[i][1] + (P[i + 1][1] - P[i][1]) * f + N[i][1] * out, z)) # a point of the wall, t = how far along the plan
    leaves = []
    for k in range(5): a = -1.2 + k * .55; leaves.append(ball(.045, (.5, .75, 1.1), on(.25 + 1.15 * math.cos(a) * .9, .03, .9 + .16 * math.sin(a)), 0, 1, 0, 1)) # the wreath
    for k in range(4): leaves.append(tube(on(1.9 + k * .15, .035, 1.0 - k * .07), on(3.7 - k * .3, .03, 1.03 - k * .085), .035, .012, 4)) # the feathers
    studs = [ball(.028, (1, 1, 1), on(t, .035, .67), 0, 1, 0, 1) for t in (1, 2.5, 4, 5.5, 7, 8.4, 9.5, 10.6)]
    return [('shell', mirrored(join([bm] + leaves + studs)))]
def wheel_(): # 0.88 m: an iron tyre, a wooden rim, eight turned spokes, a long hub; axis along Y
    n = 24; bm = bmesh.new(); sec = [(.44, -.05), (.44, .05), (.41, .055), (.36, .042), (.36, -.042), (.41, -.055)]
    R = [[bm.verts.new((math.cos(i / n * math.tau) * r, y, math.sin(i / n * math.tau) * r)) for r, y in sec] for i in range(n)]
    for i in range(n): a, b = R[i], R[(i + 1) % n]; [bm.faces.new((a[k], a[(k + 1) % 6], b[(k + 1) % 6], b[k])) for k in range(6)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    S = [t for i in range(8) for a in [i * math.pi / 4] for t in (tube((math.cos(a) * .06, 0, math.sin(a) * .06), (math.cos(a) * .2, 0, math.sin(a) * .2), .03, .021, 5), tube((math.cos(a) * .2, 0, math.sin(a) * .2), (math.cos(a) * .37, 0, math.sin(a) * .37), .021, .03, 5))]
    return [('wheel', obj(join([bm] + S + [tube((0, -.1, 0), (0, .1, 0), .075, .075, 8), tube((0, -.13, 0), (0, -.1, 0), .05, .075, 8), tube((0, .1, 0), (0, .13, 0), .075, .05, 8)])))]
def gear(): # the pole rising between the middle horses, a bronze ram's head at its tip, the yoke with a curve over each of them
    X = 1.32; pole = limb([((-.7, 0, .52), .05), ((.1, 0, .6), .05), ((.8, 0, 1.05), .045), ((X + .02, 0, 1.6), .04)], 7); yoke = []
    ys = [-.98, -.87, -.72, -.58, -.44, -.29, -.14, 0, .14, .29, .44, .58, .72, .87, .98]; H = [1.58, 1.66, 1.62, 1.55, 1.6, 1.66, 1.61, 1.57, 1.61, 1.66, 1.6, 1.55, 1.62, 1.66, 1.58]
    yoke = limb([((X - .02, y, h), .032) for y, h in zip(ys, H)], 6)
    ram = [ball(.075, (1.25, .85, .95), (X + .12, 0, 1.68)), tube((X + .14, 0, 1.68), (X + .26, 0, 1.61), .055, .035, 6)] + both(lambda s: [tube((X + .1 + .05 * math.cos(a), s * (.075 + .012 * k), 1.68 + .05 * math.sin(a)), (X + .1 + .05 * math.cos(a + 1.1), s * (.087 + .012 * k), 1.68 + .05 * math.sin(a + 1.1)), .024 - .003 * k, .021 - .003 * k, 5) for k in range(4) for a in [1.4 + 1.1 * k]])
    ends = both(lambda s: [ball(.05, (1, 1.2, 1), (X - .02, s * 1.0, 1.58), 0, 1, 0, 1)]) + [ball(.03, (1, 1, 1.6), (X - .02, y, 1.72), 0, 1, 0, 1) for y in (-.87, -.29, .29, .87)]
    return [('wood', obj(join(pole + yoke))), ('gold', thin(obj(join(ram)), 130)), ('gold', obj(join(ends)))]

# ---------- people, 1.75 m, front towards +X. Zones tunic, cloak: their clothes, picked by the placement ----------
ARMS = { # shoulder, elbow, hand on each side (y > 0 = left)
    'stand': [((0, .21, 1.42), (-.02, .3, 1.16), (.17, .12, 1.12)), ((0, -.21, 1.42), (-.02, -.31, 1.14), (.05, -.33, .88))], 'orate': [((0, .21, 1.42), (-.02, .3, 1.16), (.17, .12, 1.12)), ((0, -.21, 1.43), (.2, -.34, 1.38), (.44, -.36, 1.62))],
    'cheer': [((0, .21, 1.44), (.03, .38, 1.64), (.06, .3, 1.94)), ((0, -.21, 1.44), (.05, -.4, 1.62), (.02, -.34, 1.95))], 'carry': [((0, .21, 1.43), (.05, .38, 1.55), (-.02, .24, 1.8)), ((0, -.21, 1.42), (-.04, -.32, 1.14), (.08, -.33, .9))],
    'hold': [((0, .22, 1.42), (.08, .36, 1.17), (.3, .26, 1.1)), ((0, -.22, 1.42), (.04, -.36, 1.18), (.26, -.32, 1.24))], 'sell': [((0, .21, 1.42), (.12, .34, 1.2), (.4, .32, 1.2)), ((0, -.21, 1.42), (.1, -.34, 1.22), (.34, -.44, 1.42))] }
def fold(P, n=10, k=.1): # cloth in folds: a profile [(centre x, radius along x, radius along y, z), ...], every other point drawn in
    bm = bmesh.new(); R = [[bm.verts.new((cx + math.cos(i / n * math.tau) * a * (1 + (k if i % 2 else -k) * (1 - j / len(P))), math.sin(i / n * math.tau) * b * (1 + (k if i % 2 else -k) * (1 - j / len(P))), z)) for i in range(n)] for j, (cx, a, b, z) in enumerate(P)]
    for p, q in zip(R, R[1:]): [bm.faces.new((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i])) for i in range(n)]
    bm.faces.new(R[0][::-1]); bm.faces.new(R[-1]); return bm
def roman(kind, arms): # senator, matron, citizen, porter, legionary
    long = kind in ('senator', 'matron'); H = .06 if long else .62; skin = [ball(.112, (1, .9, 1.18), (.02, 0, 1.62)), tube((0, 0, 1.44), (.01, 0, 1.56), .055, .052, 6)]; cloth = [fold([(.0, .23, .25, H), (0, .19, .21, (H + 1.0) / 2), (0, .15, .18, 1.0), (0, .17, .21, 1.24), (0, .12, .2, 1.44), (0, .06, .07, 1.5)], 12)]; out = []; cloak = []; dark = []; metal = []; prop = []
    if not long: skin += [t for s in (-1, 1) for t in (tube((.0, s * .1, .66), (.02, s * .11, .36), .075, .06, 6), tube((.02, s * .11, .37), (-.01, s * .12, .08), .058, .04, 6))]
    dark += [box(.25, .1, .07, (.05, s * .11, .035)) for s in (-1, 1)]
    for a, b, c in ARMS[arms]: cloth.append(tube(a, b, .08, .075, 6)); skin += [tube(b, c, .048, .038, 6), ball(.05, (1, 1, 1), c, 0, 1, 0, 1)]
    hair = [ball(.118, (.95, .98, .95), (-.02, 0, 1.665), .06, 6, 3, 2)]
    if kind == 'senator': cloak = [fold([(.02, .25, .28, .16), (.0, .22, .26, .8), (0, .2, .24, 1.1)], 11, .13), tube((.14, -.2, .98), (.08, .2, 1.46), .1, .085, 6), tube((-.13, -.2, 1.0), (-.08, .2, 1.45), .1, .085, 6), tube((0, .27, 1.45), (.06, .34, .7), .095, .13, 6)]; metal = [tube((-.005, 0, 1.69), (-.005, 0, 1.72), .118, .112, 9)]
    if kind == 'matron': cloak = [fold([(-.02, .22, .27, .72), (-.03, .2, .25, 1.15), (-.03, .14, .22, 1.44)], 11, .12), ball(.14, (.95, 1, 1.05), (-.045, 0, 1.66), 0, 1, 0, 2)]; hair = [ball(.1, (1, 1, .7), (.0, 0, 1.7), .08, 7, 2, 1)]
    if kind == 'porter': prop = [lathe([(.03, 0), (.17, .22), (.19, .5), (.1, .72), (.06, .78), (.06, .92), (.09, .96)], 8, (-.02, .24, 1.62))]
    if kind == 'legionary':
        cloak = [tube((-.1, 0, 1.44), (-.24, 0, .62), .16, .24, 7)]; metal = [ball(.235, (.9, 1.02, .42), (0, 0, 1.08 + i * .11), 0, 1, 0, 1) for i in range(4)] + [ball(.1, (1, 1, .7), (0, s * .22, 1.45), 0, 1, 0, 1) for s in (-1, 1)] + [ball(.132, (1, .96, .95), (-.005, 0, 1.68), 0, 1, 0, 2), tube((-.12, 0, 1.6), (-.2, 0, 1.56), .1, .13, 6)] + [box(.05, .015, .12, (.07, s * .11, 1.58)) for s in (-1, 1)]; hair = [ball(.055, (1, .45, 1.2), (.09 - i * .06, 0, 1.86 - abs(i - 1.5) * .018), 0, 1, 0, 1) for i in range(4)]
        S = bmesh.new(); V = [[S.verts.new((.4 + .1 * math.cos(a) + (.035 if k else 0), .28 + .38 * math.sin(a), z)) for a in (-1.1, -.55, 0, .55, 1.1)] for k, z in ((1, .5), (1, 1.55), (0, 1.55), (0, .5))]; [S.faces.new((V[k][i], V[k][i + 1], V[(k + 1) % 4][i + 1], V[(k + 1) % 4][i])) for k in range(4) for i in range(4)]; bmesh.ops.recalc_face_normals(S, faces=S.faces); prop = [S]
        metal += [ball(.09, (.6, 1, 1), (.54, .28, 1.02), 0, 1, 0, 1), tube((.28, -.32, 1.5), (.28, -.32, 2.05), .022, .02, 4), tube((.28, -.32, 2.05), (.28, -.32, 2.2), .035, .003, 4)]; dark += [tube((.28, -.32, .05), (.28, -.32, 1.5), .022, .022, 5), tube((-.02, -.2, .98), (-.1, -.24, .5), .035, .03, 5)]
    out = [('tunic', obj(join(cloth))), ('skin', fuse(skin, .028, 110)), ('leather', obj(join(dark)))]
    for z, L, n in (('cloak', cloak, 150), ('hair', hair, 30), ('iron' if kind == 'legionary' else 'gold', metal, 150), ('paintRed' if kind == 'legionary' else 'clay', prop, 90)):
        if L: out.append((z, thin(obj(join(L)), n)))
    return out
def crowd(v): # six spectators on 5 m of a tier, seated or standing with their arms up, in few faces: zones tunic, cloak, toga (three clothes) and skin; v = 0, 1
    K = {}; rnd = random.Random(40 + v)
    for i in range(6):
        y = -2.1 + i * .84 + rnd.uniform(-.1, .1); up = (i + v) % 3 == 0; z = 0 if up else -.36; q = K.setdefault(('toga', 'tunic', 'cloak')[(i * 2 + v) % 3], []); s = K.setdefault('skin', [])
        q += [lathe([(.25, .02), (.16, .98 + z), (.2, 1.3 + z), (.07, 1.5 + z)], 6, (0, y, 0))] + ([] if up else [box(.45, .36, .2, (.24, y, .5)), box(.14, .32, .44, (.42, y, .24))]); s += [ball(.13, (1, .92, 1.15), (.02, y, 1.63 + z), 0, 1, 0, 1)]; K.setdefault('hair', []).append(lathe([(.145, 1.65), (.11, 1.76), (0, 1.8)], 5, (-.01, y, z)))
        for k in (-1, 1): a = (0, y + k * .2, 1.42 + z); b = (.06, y + k * .36, 1.92) if up else (.32, y + k * .14, 1.02 + z); q.append(tube(a, Vector(a).lerp(Vector(b), .55), .075, .06, 4)); s.append(tube(Vector(a).lerp(Vector(b), .5), b, .05, .045, 4))
    return [(z, obj(join(L))) for z, L in K.items()]

# ---------- statues, on their pedestals ----------
def plinth(w, d, h): return bevel(join([box(w * 1.2, d * 1.2, h * .16, (0, 0, h * .08)), box(w, d, h * .72, (0, 0, h * .5)), box(w * 1.16, d * 1.16, h * .14, (0, 0, h * .93))]), .05)
def lift(o, k, z): # a figure made k times bigger, set at the height z
    for v in o.data.vertices: v.co = Vector((v.co.x * k, v.co.y * k, v.co.z * k + z))
    return o
def emperor(): # togate or armoured emperor, arm raised: 5.2 m in all
    P = roman('senator', 'orate'); return [('stone', plinth(1.5, 1.5, 1.9)), ('white', lift(fuse([b for _, o in P for b in [mesh(o)]], .035, 520), 1.75, 1.88))]
def mesh(o): bm = bmesh.new(); bm.from_mesh(o.data); return bm
def rider(): # equestrian bronze, 5.6 m in all: the horse steps, the rider stretches out a hand
    B = [ball(.42, (1.5, .76, .9), (-.05, 0, 1.2)), ball(.36, (1, .9, 1.08), (.5, 0, 1.24)), ball(.38, (1, .95, 1), (-.6, 0, 1.26))] + limb([((.6, 0, 1.33), .27), ((.9, 0, 1.76), .17), ((.98, 0, 1.96), .13)], 8) + [tube((.96, 0, 1.98), (1.32, 0, 1.62), .125, .075, 7)] + both(lambda s: [tube((.93, s * .06, 2.05), (.93, s * .09, 2.2), .035, .01, 4)])
    for s, P in ((1, ((.56, 1.06), (.98, .98), (.86, .6))), (-1, ((.52, 1.0), (.52, .54), (.5, .04)))): B += limb([((P[0][0], s * .18, P[0][1]), .13), ((P[1][0], s * .17, P[1][1]), .075), ((P[2][0], s * .17, P[2][1]), .055)])
    for s, x in ((1, -.14), (-1, .1)): B += limb([((-.68, s * .2, 1.12), .18), ((-.82 + x, s * .19, .6), .08), ((-.7 + x, s * .19, .04), .055)])
    B += limb([((-.95, 0, 1.4), .08), ((-1.18, 0, 1.1), .1), ((-1.14, 0, .6), .04)], 6) + limb([((.42, 0, 1.64), .07), ((.74, 0, 1.94), .08), ((.92, 0, 2.12), .05)], 5)
    R = [ball(.2, (.8, 1, 1.25), (-.05, 0, 1.98)), ball(.15, (.8, 1.65, .7), (-.03, 0, 2.18)), ball(.12, (1, .9, 1.15), (.0, 0, 2.42)), tube((-.03, 0, 2.2), (0, 0, 2.35), .06, .055, 6), tube((-.1, 0, 2.2), (-.5, 0, 1.55), .15, .24, 7)] + both(lambda s: limb([((-.02, s * .2, 1.72), .12), ((.24, s * .34, 1.42), .085), ((.12, s * .36, 1.0), .055)], 6)) + limb([((0, -.23, 2.18), .07), ((.2, -.33, 2.12), .055), ((.46, -.34, 2.24), .045)], 6) + limb([((0, .23, 2.18), .07), ((.06, .3, 1.94), .055), ((.26, .16, 1.88), .045)], 6)
    return [('stone', plinth(3.4, 1.5, 1.9)), ('gold', lift(fuse(B + R, .045, 760), 1.45, 1.88))]
def wing(s, at, k): # half a pair of wings, spread to the side s and backwards, its feathers cut in steps
    bm = prism([(0, -.2), (0, .08), (.3, .52), (.72, .82), (.88, .62), (.74, .4), (.8, .22), (.6, .06), (.62, -.12), (.42, -.2), (.38, -.36), (.18, -.34)], -.035, .035)
    for v in bm.verts: a, b, c = v.co; v.co = Vector((at[0] - (a * .5 + b) * k, at[1] + s * (a * .87 - b * .3) * k, at[2] + c * k))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def victory(): # winged victory holding out a wreath, one foot forward: 4.6 m in all. Also the statues of the bridge
    B = [fold([(-.06, .3, .27, 0), (-.02, .2, .21, .5), (0, .14, .17, .98), (.02, .16, .19, 1.24), (.02, .1, .17, 1.42)], 12, .16), ball(.112, (1, .9, 1.18), (.05, 0, 1.63)), tube((.02, 0, 1.42), (.04, 0, 1.56), .055, .05, 6), tube((.2, .08, 0), (.08, .06, .7), .1, .09, 6), ball(.06, (1, 1, 1), (-.08, 0, 1.68))] + limb([((.02, -.2, 1.42), .06), ((.22, -.3, 1.5), .05), ((.42, -.22, 1.74), .04)], 6) + limb([((.02, .2, 1.42), .06), ((-.04, .33, 1.2), .05), ((.1, .3, 1.0), .04)], 6)
    W = both(lambda s: [wing(s, (-.12, s * .08, 1.32), 1)]); o = [fuse(B, .03, 420), obj(join(W))]; wreath = obj(join([tube((.46 + .11 * math.cos(a), -.22, 1.84 + .11 * math.sin(a)), (.46 + .11 * math.cos(a + .9), -.22, 1.84 + .11 * math.sin(a + .9)), .024, .024, 4) for a in [i * .9 for i in range(7)]]))
    return [('stone', plinth(1.3, 1.3, 1.5)), ('white', lift(o[0], 1.5, 1.48)), ('white', lift(o[1], 1.5, 1.48)), ('gold', lift(wreath, 1.5, 1.48))]
def lion(): # couched lion on a low base, 2.6 m long
    B = [ball(.34, (1.7, .85, .85), (-.15, 0, .5)), ball(.3, (1, 1, 1.15), (.38, 0, .62)), ball(.32, (1.1, .95, .95), (-.62, 0, .48)), ball(.2, (1.1, .9, .95), (.72, 0, 1.0)), ball(.12, (1.2, .9, .75), (.9, 0, .93))] + both(lambda s: limb([((.4, s * .2, .45), .14), ((.5, s * .22, .1), .1), ((.98, s * .22, .08), .1)], 6) + limb([((-.6, s * .26, .4), .2), ((-.35, s * .32, .12), .11), ((-.05, s * .32, .08), .09)], 6)) + limb([((-.98, 0, .5), .06), ((-1.15, .2, .2), .05), ((-.8, .42, .07), .06)], 5)
    mane = [ball(.34, (.8, 1, 1.1), (.55, 0, .95), .22, 5, 2, 2)]; return [('stone', plinth(2.4, .95, .7)), ('gold', lift(fuse(B + mane, .04, 420), 1.05, .69))]
def wolf(): # the she-wolf and the twins on a pillar, 3.4 m
    B = [ball(.24, (1.9, .72, .9), (0, 0, .82)), ball(.24, (1, .85, 1.1), (.36, 0, .86))] + limb([((.42, 0, .95), .16), ((.66, 0, 1.12), .13)], 7) + [ball(.13, (1.1, .9, .9), (.7, .02, 1.14)), tube((.74, .03, 1.12), (.95, .08, 1.02), .085, .045, 6)] + both(lambda s: [tube((.66, s * .07, 1.22), (.63, s * .1, 1.34), .035, .008, 4)] + limb([((.38, s * .12, .75), .09), ((.42, s * .12, .38), .05), ((.4, s * .12, .03), .05)], 6) + limb([((-.38, s * .12, .78), .11), ((-.5, s * .12, .4), .055), ((-.42, s * .12, .03), .05)], 6)) + limb([((-.45, 0, .9), .05), ((-.66, 0, .66), .055), ((-.68, 0, .36), .02)], 5)
    T = [t for x, s in ((.08, 1), (-.16, -1)) for t in (ball(.1, (.8, 1, 1.25), (x, s * .03, .24)), ball(.07, (1, 1, 1.1), (x + .03, s * .03, .45)), tube((x, s * .05, .2), (x + .18, s * .1, .06), .045, .035, 5), tube((x, s * .07, .32), (x + .06, s * .05, .54), .03, .025, 4))]
    return [('white', plinth(1.5, .8, 1.9)), ('gold', lift(fuse(B + T, .028, 520), 1.1, 1.89))]
def herm(): return [('white', obj(join([tube((0, 0, 0), (0, 0, 1.45), .2, .24, 4), box(.5, .5, .12, (0, 0, .06)), box(.12, .6, .1, (0, 0, 1.3)), ball(.17, (.85, 1.3, .8), (0, 0, 1.47), 0, 1, 0, 1), ball(.16, (1, .92, 1.2), (.02, 0, 1.68), 0, 1, 0, 2), ball(.12, (.8, .9, 1.1), (.1, 0, 1.55), .15, 6, 1, 1)])))]

# ---------- animals ----------
def ox(yoke=0): # white long-horned ox, 1.5 m at the withers
    B = [ball(.42, (1.75, .82, .95), (-.05, 0, .98)), ball(.36, (1.05, .85, 1.15), (.55, 0, 1.06)), ball(.36, (1, .95, .95), (-.65, 0, 1.0)), ball(.2, (1.2, .5, .8), (.6, 0, 1.46))] + limb([((.72, 0, 1.12), .25), ((1.06, 0, 1.2), .17)], 8) + [ball(.17, (1.05, .85, 1), (1.16, 0, 1.24)), tube((1.2, 0, 1.2), (1.46, 0, .98), .13, .1, 7), tube((.75, 0, .95), (.95, 0, .78), .1, .06, 5)] + both(lambda s: [tube((1.08, s * .14, 1.28), (1.02, s * .32, 1.24), .05, .02, 4)] + limb([((.55, s * .2, .85), .13), ((.57, s * .2, .45), .07), ((.55, s * .2, .1), .06)], 6) + limb([((-.68, s * .2, .9), .16), ((-.76, s * .2, .5), .075), ((-.7, s * .2, .1), .06)], 6))
    horn = both(lambda s: limb([((1.1, s * .1, 1.38), .045), ((1.12, s * .36, 1.5), .038), ((1.18, s * .44, 1.78), .008)], 5)); dark = [tube((x, s * .2, 0), (x, s * .2, .11), .075, .06, 6) for x in (.56, -.69) for s in (-1, 1)] + limb([((-1.02, 0, 1.1), .03), ((-1.08, 0, .55), .025), ((-1.08, 0, .4), .05)], 4) + [ball(.03, (1, .5, 1), (1.27, s * .13, 1.26), 0, 1, 0, 1) for s in (-1, 1)] + [ball(.075, (.6, 1, .8), (1.47, 0, .98), 0, 1, 0, 1)]
    return [('ox', fuse(B, .045, 340)), ('white', obj(join(horn))), ('leather', obj(join(dark)))]
def dog(): # lean hound, .7 m
    B = [ball(.14, (1.9, .72, .95), (0, 0, .5)), ball(.14, (1, .8, 1.15), (.22, 0, .52))] + limb([((.27, 0, .58), .09), ((.4, 0, .74), .07)], 6) + [ball(.075, (1.1, .9, .95), (.43, 0, .77)), tube((.45, 0, .77), (.6, 0, .72), .05, .03, 5)] + both(lambda s: [tube((.4, s * .04, .82), (.37, s * .07, .9), .025, .006, 4)] + limb([((.22, s * .07, .45), .05), ((.22, s * .07, .02), .028)], 5) + limb([((-.24, s * .07, .48), .065), ((-.32, s * .07, .24), .032), ((-.27, s * .07, .02), .028)], 5)) + limb([((-.27, 0, .56), .03), ((-.44, 0, .5), .022), ((-.54, 0, .6), .012)], 4)
    return [('hide', fuse(B, .022, 230))]

# ---------- trees and plants. far = 1: few faces, away from the road ----------
def pine(v=0, far=0): # umbrella pine, 14 m: a bare leaning trunk that forks high, flat faceted masses at one level
    L = ([(2.7, (.5, .2, 12.6)), (2.1, (3.2, .9, 11.9)), (2.1, (-2.2, 1.6, 12.0)), (1.9, (-.6, -2.6, 11.8)), (1.6, (2.2, -2.3, 11.9)), (1.5, (1.4, 3.0, 11.8))], [(2.4, (-.3, 0, 10.6)), (2.0, (2.0, 1.2, 9.9)), (1.9, (-2.3, .9, 10.1)), (1.7, (.4, -2.3, 9.8))])[v]; top = L[0][1][2]; lean = .5 if v == 0 else -.4; fork = (lean, .1, top * .66)
    if far: return [('bark', obj(tube((0, 0, -.8), (lean, 0, top - 1), .36, .2, 4)))] + [('leaf', thin(obj(ball(r * 1.12, (1.25, 1.25, .42), at, .3, .8, i * 7)), 18)) for i, (r, at) in enumerate(L[:4])]
    W = limb([((0, 0, -.8), .5), ((.05, 0, 1), .36), (fork, .27)], 8) + [t for r, at in L for t in limb([(fork, .2), (Vector(fork).lerp(Vector(at), .55) + Vector((0, 0, -.35)), .14), (Vector(at) + Vector((0, 0, -.3)), .07)], 5)]
    return [('bark', fuse(W, .1, 110))] + [('leaf', thin(obj(ball(r, (1.25, 1.2, .44), at, .42, .9, i * 7)), 44)) for i, (r, at) in enumerate(L)]
def cypress(far=0): # a sculpted flame, 12 m
    T = [ball(1, (.8, .8, 1.7), (0, 0, 2.2), .25, 1.3, 9), ball(1, (1.0, 1.0, 3.3), (0, 0, 4.4), .25, 1.3, 2), ball(1, (.7, .7, 2.8), (.08, 0, 8.0), .25, 1.3, 5), ball(1, (.3, .3, 1.7), (.05, .08, 10.6), .2, 1, 8)]
    if not far: T += [ball(1, (.42, .42, 1.8), (math.cos(i * 1.05) * .8, math.sin(i * 1.05) * .8, 2.6 + i * .8), .2, 1.2, i) for i in range(7)]
    return [('leaf', fuse(T, .16, 34 if far else 150)), ('bark', obj(tube((0, 0, -.8), (0, 0, 1.4), .3, .24, 4 if far else 6)))]
def laurel(): # clipped hedge, 4 m along X, 1.6 m high, a ball at each end
    return [('leaf', fuse([box(3.6, .9, 1.3, (0, 0, .62))] + [ball(.55, (1, .95, .85), (x, .05 * (-1) ** i, 1.18), .3, 1.6, i) for i, x in enumerate((-1.4, -.5, .45, 1.35))] + [ball(.62, (1, 1, 1), (s * 1.8, 0, 1.35), .15, 1.6, s + 3) for s in (-1, 1)], .12, 150))]
def bush(): return [('leaf', fuse([ball(.72, (1, 1, .75), (0, 0, .34), .35, 1.6, 1), ball(.5, (1, 1, .8), (.55, .2, .24), .35, 1.6, 2), ball(.46, (1, 1, .85), (-.4, -.45, .24), .35, 1.6, 3)], .09, 56))]
def oleander(): # in its clay pot, 2.3 m, pink flowers standing out
    F = [ball(.1, (1, 1, .8), (math.cos(i * 2.4) * q, math.sin(i * 2.4) * q, z), .2, 6, i, 1) for i in range(12) for z in [1.3 + (i * .37 % 1) * .7] for q in [.5 * math.sqrt(1 - ((z - 1.55) / .6) ** 2)]]; return [('clay', obj(lathe([(.26, 0), (.36, .45), (.42, .5), (.42, .6), (.3, .58), (0, .52)], 9))), ('leaf', fuse([ball(.5, (1, 1, 1.05), (0, 0, 1.55), .35, 2, 1), ball(.36, (1, 1, 1), (.32, .15, 1.25), .35, 2, 2), ball(.34, (1, 1, 1), (-.25, -.28, 1.3), .35, 2, 3)], .08, 80)), ('flower', obj(join(F))), ('bark', obj(tube((0, 0, .5), (0, 0, 1.3), .06, .05, 5)))]
def pergola(): # vine on a trellis, 5 x 3 m, 2.8 m high
    P = [tube((x, y, 0), (x, y, 2.6), .09, .08, 5) for x in (-2.3, 2.3) for y in (-1.3, 1.3)] + [box(5.2, .12, .14, (0, y, 2.65)) for y in (-1.3, 1.3)] + [box(.1, 3.2, .1, (-2.2 + i * .88, 0, 2.77)) for i in range(6)]; return [('wood', obj(join(P))), ('leaf', fuse([ball(.7, (1.15, .95, .32), (x, y, 2.9), .45, 1.5, i) for i, (x, y) in enumerate(((-1.7, -.6), (-1.5, .7), (-.3, .1), (.8, -.7), (.9, .7), (1.9, 0)))] + [ball(.28, (.8, .8, 1.6), (-2.3, 1.35, 1.9), .4, 2, 9)], .1, 170)), ('grape', obj(join([lathe([(.1, .3), (.13, .2), (0, 0)], 5, (x, y, 2.25)) for x, y in ((-1.2, -.7), (-.2, .5), (.7, -.4), (1.5, .6), (-1.8, .5))])))]
def reeds(): return [('leaf', obj(join([tube((math.cos(i * 2.4) * .5 * (i % 5) / 4, math.sin(i * 2.4) * .5 * (i % 5) / 4, -.4), (math.cos(i * 2.4) * (.3 + .6 * (i % 5) / 4), math.sin(i * 2.4) * (.3 + .6 * (i % 5) / 4), 1.6 + (i * .37 % 1) * .9), .035, .012, 3) for i in range(16)]))), ('straw', obj(join([ball(.07, (.7, .7, 2.4), (math.cos(i * 2.4) * (.3 + .6 * (i % 5) / 4), math.sin(i * 2.4) * (.3 + .6 * (i % 5) / 4), 1.7 + (i * .37 % 1) * .9), 0, 1, 0, 1) for i in range(0, 16, 3)])))]

# ---------- street and port furniture ----------
def jar(at, k=1, n=7): return lathe([(.03 * k, 0), (.16 * k, .24 * k), (.2 * k, .55 * k), (.12 * k, .8 * k), (.065 * k, .86 * k), (.065 * k, 1.02 * k), (.1 * k, 1.06 * k)], n, at)
def ears(at, k=1): return [tube((at[0], at[1] + s * .07 * k, at[2] + .98 * k), (at[0], at[1] + s * .17 * k, at[2] + .72 * k), .022 * k, .022 * k, 4) for s in (-1, 1)]
def amphoras(): # stack of jars, four, three and two rows, 3.2 m wide, on a bed of straw
    A = [t for r, n in enumerate((6, 5, 4)) for k in range(2) for i in range(n) for at in [((i - (n - 1) / 2) * .5, -.25 + k * .5, r * .72)] for t in [jar(at, 1, 5)] + (ears(at) if k == 0 else [])]; return [('clay', obj(join(A))), ('straw', obj(ball(1, (1.8, .75, .22), (0, 0, .02), .2, 3, 1, 2)))]
def dolium(): return [('clay', obj(join([lathe([(.35, 0), (.72, .5), (.8, .95), (.62, 1.35), (.42, 1.5), (.52, 1.6), (.4, 1.6), (0, 1.45)], 11)]))), ('rope', obj(join([lathe([(.79, .78), (.83, .84), (.79, .9)], 11)])))]
def cart(): # ox cart, 3.4 m with its pole towards +X, two solid wheels, wine jars in straw
    W = both(lambda s: [tube((-.2, s * .82, .62), (-.2, s * .94, .62), .62, .62, 12), tube((-.2, s * .78, .62), (-.2, s * 1.02, .62), .13, .11, 6)]) + [box(2.4, 1.35, .12, (-.2, 0, .95)), tube((.9, 0, .92), (2.9, 0, 1.12), .07, .055, 5), box(.12, 1.5, .1, (2.8, 0, 1.18))] + both(lambda s: [box(2.4, .07, .12, (-.2, s * .66, 1.55))] + [box(.07, .07, .6, (-1.3 + i * .55, s * .66, 1.26)) for i in range(5)]); iron = both(lambda s: [box(.12, .02, 1.1, (-.2, s * .95, .62)), box(1.1, .02, .12, (-.2, s * .95, .62))])
    return [('wood', obj(join(W))), ('iron', obj(join(iron))), ('clay', obj(join([jar((-1.0 + i * .5, -.32 + k * .62, 1.0)) for i in range(4) for k in range(2)]))), ('straw', obj(ball(1, (1.15, .6, .2), (-.2, 0, 1.05), .2, 3, 1, 2)))]
def stall(v): # market stall, 3.2 x 2.2 m, front towards +X: v = 0 fruit and vegetables under a striped cloth, 1 cloth and pots
    B = [tube((x, y, 0), (x, y, h), .06, .05, 5) for x, h in ((.95, 2.2), (-.95, 2.65)) for y in (-1.5, 1.5)] + [box(1.1, 3.1, .1, (.35, 0, .88)), box(.08, 3.1, .5, (.88, 0, .62))] + [box(.1, .1, .85, (x, y, .42)) for x in (-.1, .8) for y in (-1.4, 1.4)]
    top = bmesh.new(); V = [[top.verts.new((x, y, z - .1 * math.sin((j % 2) * math.pi / 2))) for j, y in enumerate((-1.7, -.85, 0, .85, 1.7))] for x, z in ((1.35, 1.75), (1.3, 2.12), (-1.1, 2.72))]; [top.faces.new((V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j])) for i in (0, 1) for j in range(4)]; under = top.copy(); bmesh.ops.reverse_faces(under, faces=under.faces); [setattr(q.co, 'z', q.co.z - .03) for q in under.verts]
    out = [('wood', obj(join(B))), ('cloth', obj(join([top, under])))]
    if v == 0: out += [('straw', obj(join([lathe([(.24, 0), (.32, .2), (.27, .18), (0, .1)], 8, (.35, -1.15 + i * .77, .93)) for i in range(4)] + [lathe([(.28, 0), (.38, .4), (.3, .36), (0, .3)], 8, (1.35, y, 0)) for y in (-.9, .6)])))] + [(z, obj(join([ball(.085, (1, 1, .95), (.35 + math.cos(a) * r, -1.15 + i * .77 + math.sin(a) * r, 1.1 + h), 0, 1, i, 1) for i in I for a, r, h in [(k * 1.26, .15, 0) for k in range(5)] + [(0, 0, .1)]]))) for z, I in (('fruit', (0, 2)), ('leaf', (1,)), ('grape', (3,)))]
    else: out += [('tunic', obj(join([tube((.35, -1.3 + i * .24, 1.02 + (i % 2) * .02), (.75, -1.3 + i * .24, 1.02), .1, .1, 6) for i in (0, 2, 4)]))), ('cloak', obj(join([tube((.35, -1.3 + i * .24, 1.02), (.75, -1.3 + i * .24, 1.02), .1, .1, 6) for i in (1, 3)] + [box(.05, 1.1, 1.3, (-.95, -.7, 1.75))]))), ('clay', obj(join([jar((.3 + (i % 2) * .3, .35 + i * .22, .93), .42) for i in range(5)] + [jar((1.3, .9, 0), .8), jar((1.35, .4, 0), .7)])))]
    return out
def brazier(): # iron fire basket on a tripod, 1.9 m; the flame is a zone of its own
    return [('iron', obj(join([tube((math.cos(a) * .42, math.sin(a) * .42, 0), (math.cos(a) * .16, math.sin(a) * .16, 1.2), .035, .03, 4) for a in (0, 2.09, 4.19)] + [lathe([(.14, 1.15), (.4, 1.4), (.44, 1.62), (.4, 1.62), (.3, 1.42), (0, 1.35)], 8)]))), ('flame', obj(join([lathe([(.24, 1.42), (.26, 1.62), (.12, 1.95), (0, 2.25)], 6), lathe([(.12, 1.5), (.14, 1.75), (0, 2.05)], 5, (.15, .08, 0))])))]
def torch(): return [('wood', obj(tube((0, 0, 0), (0, 0, 2.4), .06, .05, 5))), ('iron', obj(lathe([(.06, 2.3), (.17, 2.55), (.2, 2.8), (.14, 2.8), (0, 2.6)], 7))), ('flame', obj(lathe([(.13, 2.75), (.17, 2.95), (.07, 3.25), (0, 3.45)], 6)))]
def vexillum(): # red banner on a crossbar, fringed with gold, 4.6 m, the cloth facing +X
    c = bmesh.new(); V = [[c.verts.new((.06 + .07 * math.sin(j * 1.6 + i), -.62 + j * .31, 4.0 - i * .52)) for j in range(5)] for i in range(4)]; [c.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1])) for i in range(3) for j in range(4)]; u = c.copy(); bmesh.ops.reverse_faces(u, faces=u.faces); [setattr(q.co, 'x', q.co.x - .02) for q in u.verts]
    return [('wood', obj(join([tube((0, 0, 0), (0, 0, 4.3), .04, .035, 5), tube((0, -.72, 4.02), (0, .72, 4.02), .03, .03, 4)]))), ('paintRed', obj(join([c, u]))), ('gold', obj(join([lathe([(.05, 4.3), (.1, 4.42), (0, 4.7)], 6)] + [ball(.05, (1, 1, 1), (0, s * .74, 4.02), 0, 1, 0, 1) for s in (-1, 1)] + [box(.05, 1.26, .1, (.07, 0, 2.42)), ball(.2, (.25, 1, 1), (.12, 0, 3.3), 0, 1, 0, 1)])))]
def eagle(): # legion standard, 3.6 m: eagle with raised wings, wreaths and discs on the pole
    return [('wood', obj(tube((0, 0, 0), (0, 0, 2.9), .035, .03, 5))), ('gold', obj(join([lathe([(.02, 1.5 + i * .4), (.16, 1.62 + i * .4), (.16, 1.7 + i * .4), (.02, 1.8 + i * .4)], 8) for i in range(3)] + [box(.05, .62, .22, (0, 0, 2.8)), ball(.13, (1, .8, 1.35), (0, 0, 3.12), 0, 1, 0, 1), ball(.065, (1.3, .8, 1), (.06, 0, 3.36), 0, 1, 0, 1)] + both(lambda s: [wing(s, (0, s * .06, 3.16), .55)]))))]
def altar(): return [('white', bevel(join([box(1.3, 1.3, .22, (0, 0, .11)), box(1, 1, .9, (0, 0, .66)), box(1.24, 1.24, .18, (0, 0, 1.2))] + [tube((-.45, s * .5, 1.36), (.45, s * .5, 1.36), .1, .1, 6) for s in (-1, 1)]), .03)), ('frieze', obj(box(1.02, 1.02, .5, (0, 0, .68)))), ('flame', obj(lathe([(.24, 1.28), (.26, 1.45), (.1, 1.8), (0, 2.1)], 6)))]
def bench(): return [('white', bevel(join([box(.55, 2.2, .14, (0, 0, .47)), box(.42, .2, .42, (0, -.8, .21)), box(.42, .2, .42, (0, .8, .21))]), .03))]
def lacus(): # street fountain: a stone trough, a carved post with its spout, 1.5 m
    return [('stone', bevel(join([box(.18, 1.9, .8, (.62, 0, .4)), box(.18, 1.9, .8, (-.62, 0, .4)), box(1.42, .18, .8, (0, .95, .4)), box(1.42, .18, .8, (0, -.95, .4)), box(1.42, 1.9, .16, (0, 0, .08)), box(.35, .6, 1.5, (-.78, 0, .75))]), .035)), ('gold', obj(join([ball(.17, (.6, 1, 1), (-.6, 0, 1.15), .1, 6, 1, 2), tube((-.55, 0, 1.1), (-.36, 0, 1.08), .05, .04, 5)]))), ('water', obj(join([box(1.1, 1.75, .04, (0, 0, .66)), tube((-.36, 0, 1.07), (-.2, 0, .66), .035, .05, 5)])))]
def milestone(): return [('stone', obj(join([lathe([(.3, .35), (.26, 1.9), (.2, 2.0), (0, 2.05)], 9), box(.8, .8, .38, (0, 0, .19))])))]
def laundry(): # rope of washing across a street, 9 m along Y, hung from its two ends at y = 0 of the shape
    P = [(0, -4.5 + i * .9, -.55 * (1 - ((i - 5) / 5) ** 2)) for i in range(11)]; out = {'rope': limb([(p, .025) for p in P], 4)}
    for i, z in ((1, 'toga'), (2, 'tunic'), (4, 'cloak'), (5, 'toga'), (7, 'tunic'), (8, 'cloak')): a, b = P[i], P[i + 1]; h = 1.1 + (i % 3) * .22; out.setdefault(z, []).append(prism_x([(a[1] + .1, a[2]), (b[1] - .05, b[2]), (b[1] - .1, b[2] - h), ((a[1] + b[1]) / 2, a[2] - h * 1.06), (a[1] + .14, a[2] - h)]))
    return [(z, obj(join(L))) for z, L in out.items()]
def prism_x(P): bm = prism(P, -.03, .03); [setattr(v, 'co', Vector((-v.co.y, v.co.x, v.co.z))) for v in bm.verts]; return bm
def litter(): # sedan chair with its curtains, 3.6 m along X, without its bearers
    return [('wood', obj(join([tube((-1.9, s * .5, .95), (1.9, s * .5, .95), .045, .045, 5) for s in (-1, 1)] + [box(1.9, 1, .12, (0, 0, .85)), box(2.1, 1.2, .1, (0, 0, 2.15))] + [tube((x, y, .9), (x, y, 2.15), .04, .04, 5) for x in (-.9, .9) for y in (-.46, .46)]))), ('paintRed', obj(join([box(.5, .04, 1.2, (x, s * .5, 1.5)) for x in (-.66, .66) for s in (-1, 1)] + [ball(.45, (1.6, .85, .32), (0, 0, 1.0), 0, 1, 0, 2)]))), ('gold', obj(join([ball(.08, (1, 1, 1.4), (x, y, 2.28), 0, 1, 0, 1) for x in (-.95, .95) for y in (-.5, .5)] + [box(2.12, 1.22, .05, (0, 0, 2.1))])))]
def sacks(): return [('straw', fuse([ball(.4, (1.2, .85, .7), at, .12, 3, i) for i, at in enumerate(((-.45, 0, .26), (.45, .05, .26), (0, .62, .26), (.02, .22, .72)))], .05, 170))]
def crates(): return [('wood', bevel(join([box(1, 1, .8, (0, 0, .4)), box(.9, .8, .7, (1.05, .1, .35), .2), box(.8, .8, .65, (.25, 0, 1.13), .3)]), .04)), ('rope', obj(join([box(1.03, .06, .83, (0, .2, .41)), box(1.03, .06, .83, (0, -.2, .41))])))]
def wreck(): # a chariot broken in the sand of the circus: wheel on its side, shaft in the air, planks
    return [('wood', obj(join([tube((-1.4, .2, .1), (1.2, -.3, 1.5), .06, .045, 5), box(1.1, .5, .07, (.3, .7, .12), .5), box(.9, .4, .07, (-.7, -.7, .1), -.4), tube((.9, .9, .1), (.95, .95, .18), .45, .45, 10)]))), ('paintRed', obj(prism([(-.3 + math.cos(a) * q, .1 + math.sin(a) * q) for q, A in ((.66, range(1, 9)), (.58, range(8, 0, -1))) for a in [i * .33 for i in A]], -.45, .45))), ('gold', obj(join([tube((.92, .92, .16), (.94, .94, .26), .12, .1, 6)])))]

export({'body': horse_body(), 'head': horse_head(), 'tail': horse_tail(), 'arm': fore_arm(), 'thigh': thigh(), 'shinFore': shank(.57), 'shinHind': shank(-.7), 'driver': driver(), 'whip': whip_arm(), 'shell': shell(), 'wheel': wheel_(), 'gear': gear(),
    'senator': roman('senator', 'stand'), 'orator': roman('senator', 'orate'), 'matron': roman('matron', 'stand'), 'citizen': roman('citizen', 'stand'), 'cheer': roman('citizen', 'cheer'), 'seller': roman('citizen', 'sell'), 'porter': roman('porter', 'carry'), 'legionary': roman('legionary', 'hold'), 'crowd0': crowd(0), 'crowd1': crowd(1),
    'emperor': emperor(), 'rider': rider(), 'victory': victory(), 'lion': lion(), 'wolf': wolf(), 'herm': herm(), 'ox': ox(), 'dog': dog(),
    'pine0': pine(0), 'pine1': pine(1), 'pineFar': pine(0, 1), 'cypress': cypress(), 'cypressFar': cypress(1), 'laurel': laurel(), 'bush': bush(), 'oleander': oleander(), 'pergola': pergola(), 'reeds': reeds(),
    'amphoras': amphoras(), 'dolium': dolium(), 'cart': cart(), 'stall0': stall(0), 'stall1': stall(1), 'brazier': brazier(), 'torch': torch(), 'vexillum': vexillum(), 'eagle': eagle(), 'altar': altar(), 'bench': bench(), 'lacus': lacus(), 'milestone': milestone(), 'laundry': laundry(), 'litter': litter(), 'sacks': sacks(), 'crates': crates(), 'wreck': wreck(),
    'rock0': [('rock', outcrop(4, [(1, (1.5, 1.1, .9), (0, 0, .4), 7), (.5, (1.2, 1, .8), (1.3, .5, .2), 5)]))], 'rock1': [('rock', outcrop(11, [(1, (1.1, 1.3, 1.2), (0, 0, .5), 8), (.45, (1, 1, .8), (-1.1, .6, .2), 5)]))]}, 'rome')
