# The organic shapes of "rome" (Panem et Circenses), modelled by script: the four horses of the quadriga cut at the joints that move, the charioteer, the chariot (shell, wheel, pole and yoke).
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

export({'body': horse_body(), 'head': horse_head(), 'tail': horse_tail(), 'arm': fore_arm(), 'thigh': thigh(), 'shinFore': shank(.57), 'shinHind': shank(-.7), 'driver': driver(), 'whip': whip_arm(), 'shell': shell(), 'wheel': wheel_(), 'gear': gear()}, 'rome')
