# The sculpted shapes of "lune": boulders, people in suits, landers, rover, lunar machines, an old probe. What is straight or repeated (modules, domes, halls, masts, dishes, tanks, fields of panels) is in code: shapes-lune-base.js, shapes-lune-site.js.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/lune.py -- src/maps/lune/shapes-lune-blender.js
# Written in the axes of the game: X forward, Y up, Z to the right. Zones: suit, shell (ivory), hall (grey), dark, steel, amber (orange), foil (gold sheet), glass, visor, tire, rock, glow; the tints are in shapes-lune-atelier.js.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

G = lambda x, y, z: (x, -z, y) # game axes -> Blender axes
def bx(w, h, d, x, y, z): return box(w, d, h, G(x, y, z))
def rod(a, b, r0, r1=None, n=5): return tube(G(*a), G(*b), r0, r0 if r1 is None else r1, n)
def lump(r, scale, at, amp=0, freq=1, seed=0, sub=2): return ball(r, (scale[0], scale[2], scale[1]), G(*at), amp, freq, seed, sub)
def solid(*bms): return bake(obj(join(list(bms))), ('TRIANGULATE', {}))
def soft(w, *bms): return bevel(join(list(bms)), w)
def loft(rings, caps=True): # skin over rings of as many points each
    bm = bmesh.new(); L = [[bm.verts.new(G(*p)) for p in r] for r in rings]; n = len(rings[0])
    for a, b in zip(L, L[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    if caps: bm.faces.new(L[0]); bm.faces.new(list(reversed(L[-1])))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def turned(prof, n=8, at=(0, 0, 0), a0=.5): # solid of revolution round Y: prof = [(y, radius), ...]
    return loft([[(at[0] + r * math.cos((k + a0) / n * math.tau), at[1] + y, at[2] + r * math.sin((k + a0) / n * math.tau)) for k in range(n)] for y, r in prof])
def side(P, w0, w1): # a side profile (x, y) extruded across Z, half-width w0 at its lowest point, w1 at its highest
    lo = min(p[1] for p in P); hi = max(p[1] for p in P); return loft([[(x, y, s * (w0 + (w1 - w0) * (y - lo) / (hi - lo))) for x, y in P] for s in (-1, 1)])
def pane(*P): bm = bmesh.new(); bm.faces.new([bm.verts.new(G(*p)) for p in P]); return bm
def wheels(xs, half, r, w): # metal-mesh wheels: a wide dark tread, a pale hub on the outside
    tread = [rod((x, r, s * (half - w / 2)), (x, r, s * (half + w / 2)), r, r, 10) for x in xs for s in (-1, 1)]; hub = [rod((x, r, s * (half + w / 2)), (x, r, s * (half + w / 2 + .05)), r * .55, r * .4, 6) for x in xs for s in (-1, 1)]
    return [('tire', solid(*tread)), ('steel', solid(*hub))]

def astronaut(pose): # 1.9 m in the suit, front towards +X. 0 standing, a case in one hand; 1 loping along; 2 kneeling at work; 3 one arm raised
    kn = pose == 2; hip = .62 if kn else .98
    LEG = {0: [((0, hip, .13), (.04, .54, .16), (0, .1, .18)), ((0, hip, -.13), (.05, .54, -.15), (.02, .1, -.17))], 1: [((0, hip, .13), (.34, .66, .14), (.3, .2, .15)), ((0, hip, -.13), (-.12, .56, -.14), (-.46, .3, -.14))],
        2: [((0, hip, .14), (.42, .56, .18), (.38, .1, .19)), ((0, hip, -.14), (.1, .14, -.16), (-.36, .12, -.16))], 3: [((0, hip, .13), (.03, .54, .18), (0, .1, .22)), ((0, hip, -.13), (.04, .54, -.16), (0, .1, -.2))]}[pose]
    y = hip - .98; lean = .2 if kn else .12 if pose == 1 else .03; S = 1.44 + y
    ARM = {0: [((lean, S, .27), (.02, 1.16 + y, .42), (.16, .92 + y, .4)), ((lean, S, -.27), (.06, 1.16 + y, -.4), (.34, 1.06 + y, -.3))], 1: [((lean, S, .27), (-.12, 1.2, .42), (.08, 1.0, .46)), ((lean, S, -.27), (.26, 1.24, -.42), (.5, 1.32, -.34))],
        2: [((lean, S, .27), (.42, .86, .36), (.66, .66, .2)), ((lean, S, -.27), (.44, .82, -.32), (.64, .5, -.14))], 3: [((lean, S, .27), (.1, 1.56, .54), (.14, 1.9, .5)), ((lean, S, -.27), (.02, 1.16, -.42), (.12, .92, -.38))]}[pose]
    suit = [lump(.27, (.8, 1.15, 1), (lean, 1.28 + y, 0)), lump(.23, (.85, .9, 1.05), (lean * .4, 1.02 + y, 0))]
    for a, b, c in LEG: suit += [rod(a, b, .135, .11, 8), rod(b, c, .11, .1, 8)]
    for a, b, c in ARM: suit += [rod(a, b, .1, .085, 7), rod(b, c, .085, .07, 7), lump(.085, (1, 1, 1), c, sub=1)]
    boots = [bx(.34, .13, .17, c[0] + .05, c[1] - .035, c[2]) for _, _, c in LEG]; H = (lean + .02, 1.68 + y, 0)
    pack = solid(loft([[(lean - .32 - o, h + y, -w), (lean - .18, h + y, -w), (lean - .18, h + y, w), (lean - .32 - o, h + y, w)] for h, w, o in ((1.02, .2, .06), (1.1, .24, .14), (1.62, .24, .14), (1.88, .17, .04))]))
    band = [rod([a[i] + (b[i] - a[i]) * .5 for i in range(3)], [a[i] + (b[i] - a[i]) * .72 for i in range(3)], .112, .106, 5) for a, b, _ in ARM]
    visor = loft([[(H[0] + .1 + .085 * math.cos(t), H[1] + .125 * math.sin(t) * (1 if k else .8), z) for t in (-1.5, -.7, .2, 1.1)] + [(H[0] + .02, H[1] + .1, z), (H[0] + .02, H[1] - .1, z)] for k, z in ((0, -.13), (1, -.07), (1, .07), (0, .13))])
    out = [('suit', fuse(suit, .032, 190)), ('suit', solid(lump(.18, (1, 1.02, .96), H))), ('visor', solid(visor)), ('hall', pack), ('dark', solid(*boots)), ('amber', solid(*band))]
    if pose == 0: out += [('amber', solid(bx(.46, .3, .2, .16, .68, .42))), ('steel', solid(rod((.34, 1.06, -.3), (.62, .1, -.34), .02, .02, 3)))]
    if pose == 2: out += [('steel', solid(rod((.68, .74, .2), (.72, .06, .16), .03, .03, 4))), ('amber', solid(bx(.34, .16, .24, .95, .08, -.1)))]
    return out

def legs4(r0, y0, r1, k, pad, a0=math.pi / 4): # four splayed legs: a main strut, two braces, a dished footpad
    s, d = [], []
    for i in range(4):
        a = a0 + i * math.pi / 2; c, z = math.cos(a), math.sin(a); foot = (c * r1, .22 * k, z * r1); s.append(rod((c * r0, y0, z * r0), foot, .16 * k, .12 * k, 6))
        for e in (-.5, .5): s.append(rod((math.cos(a + e) * r0 * .96, y0 * .42, math.sin(a + e) * r0 * .96), (c * (r1 * .8 + r0 * .2), y0 * .24, z * (r1 * .8 + r0 * .2)), .08 * k, .07 * k, 4))
        d.append(turned([(0, pad), (.14 * k, pad * 1.05), (.26 * k, pad * .35)], 6, (c * r1, 0, z * r1)))
    return s, d
def lander(): # two-stage descent craft, 8.5 m: octagonal stage wrapped in gold sheet, an angular ivory cabin with two slanted windows, porch and ladder on the front leg (+X)
    s, d = legs4(2.3, 3.2, 4.4, 1, .55, 0)
    stage = turned([(1.5, 2.0), (1.8, 2.35), (3.2, 2.35), (3.45, 2.15)], 8); bell = turned([(.55, .95), (1.1, .62), (1.55, .3)], 10)
    cab = side([(-1.5, 3.5), (1.25, 3.5), (1.75, 4.3), (1.5, 5.3), (.7, 6.25), (-1.1, 6.35), (-1.75, 5.2)], 1.55, 1.05); tanks = [lump(.8, (1, 1.05, .8), (-.3, 4.6, z * 1.65), sub=2) for z in (-1, 1)]
    win = [pane((1.62, 5.0, z * .28), (1.6, 5.0, z * 1.12), (1.08, 5.85, z * .5), (1.1, 5.85, z * .28)) for z in (-1, 1)]; [setattr(v, 'co', v.co + Vector((.06, 0, .03))) for b in win for v in b.verts]
    hatch = soft(.05, bx(.12, 1, .85, 1.6, 4.05, 0)); quad = [t for x in (-1.3, 1) for z in (-1, 1) for t in (rod((x, 5.4, z * 1.3), (x, 5.5, z * 2), .05, .05, 4), rod((x, 5.2, z * 2), (x, 5.8, z * 2), .09, .13, 5))]
    ladder = [rod((2.1, 3.3, z), (4.0, .8, z), .035, .035, 3) for z in (-.22, .22)] + [rod((2.1 + 1.9 * t, 3.3 - 2.5 * t, -.22), (2.1 + 1.9 * t, 3.3 - 2.5 * t, .22), .025, .025, 3) for t in (.1, .3, .5, .7, .9)]
    top = [turned([(6.2, .62), (6.7, .55), (6.75, .4)], 8, (-.1, 0, 0)), rod((-.9, 6.2, .5), (-1, 8.1, .6), .035, .025, 4)]; dish = turned([(0, .08), (.1, .4), (.24, .6)], 8, (.3, 6.9, -.7)); arm = rod((.2, 6.2, -.6), (.3, 6.95, -.7), .05, .05, 4)
    return [('foil', solid(stage)), ('shell', solid(cab, *tanks, dish)), ('dark', solid(bell, *d, bx(1.1, .08, 1, 2.2, 3.45, 0))), ('steel', solid(*s, *ladder, *quad, *top, arm)), ('glass', solid(*win)), ('amber', hatch)]
def cargo(): # the freight ship of the colony, 27 m: a banded tank body under a crew cabin, four legs, three bells, two freight pods with doors at ground height; people doors 2.2 m
    s, d = legs4(4.4, 9, 9.2, 2.1, 1.5); bells = [turned([(1.5, 1.35), (2.6, .9), (3.4, .45)], 9, (math.cos(a) * 1.9, 0, math.sin(a) * 1.9)) for a in (0, 2.1, 4.2)]
    body = turned([(3.2, 3.2), (4.2, 4.4), (15.6, 4.4), (17, 3.9)], 14); bands = [turned([(y, 4.56), (y + .45, 4.56)], 14) for y in (5, 10, 15)]; cabin = turned([(17, 3.5), (21.4, 3.3), (23.6, 2.2), (24.2, 1.1)], 14)
    pods = [soft(.25, bx(4.2, 6.5, 3.4, 0, 5.4, z * 5.6)) for z in (-1, 1)]; doors = [bx(1.6, 2.4, .12, 0, 3.6, z * 7.35) for z in (-1, 1)] + [bx(.14, 2.2, 1.1, 3.5, 18.4, 0)]
    ring = [loft([[(math.cos(a + e) * r, y, math.sin(a + e) * r) for e, y in ((-.13, 19.6), (.13, 19.6), (.13, 20.6), (-.13, 20.6))] for r in (3.2, 3.47)]) for a in [k * math.tau / 10 + .31 for k in range(10)]]
    gear = [rod((3.4, 4.4, z), (3.4, 17.2, z), .06, .06, 3) for z in (-2.95, -2.35)] + [turned([(24.2, 1.1), (25.1, 1), (25.2, .8)], 10), rod((-1, 23.4, 1), (-1.3, 27.4, 1.2), .07, .04, 4)] + [bx(.6, .7, .6, x * 3.6, 18, z * 2) for x in (-1, 1) for z in (-1, 1)]
    return [('shell', solid(cabin, body))] + [('hall', p) for p in pods] + [('foil', solid(*bands)), ('dark', solid(*bells, *d, *doors)), ('steel', solid(*s, *gear)), ('glow', solid(*ring)), ('amber', solid(*[bx(4.24, .5, 3.44, 0, 7.6, z * 5.6) for z in (-1, 1)]))]
def rover(): # pressurised rover, 5.8 m, nose to +X: rounded cabin, wide windscreen, side windows and door, six mesh wheels under mudguards, roof rack, rear suit ports
    cab = bevel(side([(-2.5, .95), (2.1, .95), (2.75, 1.45), (2.6, 2.1), (1.9, 2.95), (-2.3, 3.05), (-2.6, 2.6)], 1.2, 1.0), .12)
    glass = [pane((2.72, 2.05, -.9), (2.72, 2.05, .9), (2.06, 2.86, .82), (2.06, 2.86, -.82))] + [bx(.95, .62, .08, x, 2.35, z * 1.1) for x in (1.15, -.1) for z in (-1, 1)]
    door = [bx(.85, 1.55, .08, -1.3, 1.95, z * 1.14) for z in (-1, 1)] + [bx(.12, 1.2, .6, -2.66, 1.95, z * .5) for z in (-1, 1)]
    guard = [side([(x - .72, 1.02), (x + .72, 1.02), (x + .5, 1.28), (x - .5, 1.28)], 1.85, 1.8) for x in (-1.8, 0, 1.8)]
    top = [bx(2.6, .08, 1.7, -.7, 3.2, 0), rod((-1.9, 3, .6), (-2, 5, .7), .03, .02, 3)] + [rod((x, 3, z), (x, 3.45, z), .03, .03, 3) for x in (-1.9, .5) for z in (-.8, .8)]; cans = [bx(.7, .4, .5, -1.4, 3.45, .4), bx(.9, .3, 1.2, -.3, 3.4, 0)]
    lamp = [bx(.1, .2, .34, 2.66, 1.72, z * .75) for z in (-1, 1)] + [bx(.2, .16, 1.1, 2.0, 3.08, 0)]
    return [('shell', cab), ('glass', solid(*glass)), ('hall', solid(*guard, *cans)), ('amber', solid(*door, bx(4.7, .16, 2.44, -.15, 1.3, 0))), ('steel', solid(*top)), ('glow', solid(*lamp))] + wheels((-1.8, 0, 1.8), 1.5, .62, .52)
def hauler(): # regolith hauler, 7.4 m, nose to +X: a small pressurised cab ahead of a tipping skip heaped with regolith, six wheels
    cab = bevel(side([(1.7, 1.1), (3.5, 1.1), (3.7, 1.7), (3.3, 2.9), (1.9, 3.0), (1.6, 2.6)], 1.05, .92), .1)
    skip = loft([[(-3.7 - o, y, -w), (1.3 + o, y, -w), (1.3 + o, y, w), (-3.7 - o, y, w)] for y, w, o in ((1.45, 1.05, -.5), (2.7, 1.6, .1), (2.85, 1.62, .1))]); load = lump(1, (2.25, .75, 1.42), (-1.25, 2.8, 0), .25, 1.6, 3)
    ribs = [loft([[(x + e, y, z * w) for e, y, w in ((-.09, 1.45, 1.08), (.09, 1.45, 1.08), (.09, 2.8, 1.72), (-.09, 2.8, 1.72))] for z in (s, s * 1.06)]) for x in (-3, -1.8, -.6, .6) for s in (-1, 1)]
    glass = [pane((3.71, 1.95, -.85), (3.71, 1.95, .85), (3.38, 2.75, .8), (3.38, 2.75, -.8))] + [bx(.9, .7, .06, 2.6, 2.4, z * 1.0) for z in (-1, 1)]
    return [('shell', cab), ('amber', solid(skip)), ('dark', solid(*ribs, bx(7, .4, 1.1, -.1, 1.05, 0))), ('rock', solid(load)), ('glass', solid(*glass)), ('glow', solid(*[bx(.1, .2, .3, 3.7, 1.4, z * .7) for z in (-1, 1)]))] + wheels((-2.7, -1.0, 2.5), 1.45, .72, .6)
def excavator(): # bucket-wheel excavator, 11 m with its boom, digging towards +X: two tracks, a turntable, cab, counterweight, a lattice boom, the wheel with its scoops
    track = [loft([[(x, y, z * w) for x, y in ((-2.2, .5), (-1.8, .05), (1.8, .05), (2.2, .5), (1.8, .98), (-1.8, .98))] for w in (1.15, 1.85)]) for z in (-1, 1)]
    body = soft(.12, bx(3.4, 1.1, 2.6, -.5, 2.05, 0), bx(1.2, 1.5, 2.5, -2.4, 2.2, 0)); cab = bevel(side([(.4, 2.6), (1.7, 2.6), (1.9, 3.2), (1.6, 4.3), (.5, 4.3)], .6, .55), .07); [setattr(v, 'co', v.co + Vector((0, .75, 0))) for v in cab.data.vertices]
    boom = [rod((.8, 2.3 + y, z * .45), (6.6, 2.1 + y * .5, z * .3), .09, .07, 4) for y in (0, .9) for z in (-1, 1)] + [rod((.8 + 1.45 * k, 2.3 + (.9 - .11 * k) * (k & 1), z * .4), (2.25 + 1.45 * k, 2.25 + (.8 - .11 * k) * (1 - (k & 1)), z * .37), .05, .05, 3) for k in range(4) for z in (-1, 1)]
    mast = [rod((-1.2, 2.6, z * .8), (-.4, 5.6, 0), .09, .07, 4) for z in (-1, 1)] + [rod((-.4, 5.55, 0), (6.4, 2.6, 0), .045, .045, 3), rod((-.4, 5.55, 0), (-2.7, 2.9, 0), .045, .045, 3)]
    drum = rod((6.9, 1.75, -.35), (6.9, 1.75, .35), 1.35, 1.35, 12); teeth = [bx(.5, .55, .95, 6.9 + 1.5 * math.cos(a), 1.75 + 1.5 * math.sin(a), 0) for a in [k * math.tau / 8 for k in range(8)]]
    return [('tire', solid(*track)), ('amber', body), ('shell', cab), ('glass', solid(bx(.08, 1, .95, 1.84, 3.6, -.75), bx(.9, .8, 1.24, 1.05, 3.7, -.75))), ('steel', solid(*boom, *mast)), ('hall', solid(drum)), ('dark', solid(*teeth, rod((0, .9, 0), (0, 1.6, 0), .9, .9, 8))), ('glow', solid(bx(.12, .2, .9, 1.8, 4.45, -.75)))]
def crawler(): # the freight crawler of the base, 9 m, nose to +X: a long bed on eight wheels, a cab, a strapped load: two standing tanks and a crate
    cab = bevel(side([(2.9, 1.2), (4.3, 1.2), (4.6, 1.9), (4.2, 3.2), (3, 3.3)], 1.4, 1.25), .1); bed = soft(.1, bx(7.2, .6, 3, -1, 1.25, 0)); tank = [turned([(1.55, 1), (1.8, 1.2), (3.4, 1.2), (3.9, .7)], 10, (x, 0, 0)) for x in (-3.2, -.6)]
    straps = [turned([(y, 1.24), (y + .18, 1.24)], 10, (x, 0, 0)) for x in (-3.2, -.6) for y in (2, 3)]
    return [('shell', cab), ('shell', solid(*tank)), ('hall', bed), ('amber', solid(*straps, bx(1.3, 1.2, 2, 1.5, 2.15, 0))), ('glass', solid(pane((4.62, 2.1, -1.1), (4.62, 2.1, 1.1), (4.26, 3.05, 1.05), (4.26, 3.05, -1.05)), *[bx(.8, .7, .06, 3.6, 2.6, z * 1.33) for z in (-1, 1)])),
        ('dark', solid(bx(8, .3, 1.4, 0, .9, 0))), ('glow', solid(bx(.3, .3, 1.6, 3.6, 3.45, 0), *[bx(.1, .22, .4, 4.55, 1.6, z) for z in (-1, 1)]))] + wheels((-3.8, -1.9, 1.6, 3.5), 1.45, .7, .6)
def probe(): # an old automatic probe, 3.4 m, on three legs: a triangular frame, a round braking tank, a mast with its two panels, a sampling arm. The museum piece of the colony
    s, d = [], []
    for k in range(3):
        a = k * math.tau / 3; c, z = math.cos(a), math.sin(a); s += [rod((c * .6, 1.2, z * .6), (c * 1.75, .16, z * 1.75), .05, .05, 5), rod((math.cos(a + .6) * .7, .75, math.sin(a + .6) * .7), (c * 1.7, .2, z * 1.7), .03, .03, 3), rod((math.cos(a - .6) * .7, .75, math.sin(a - .6) * .7), (c * 1.7, .2, z * 1.7), .03, .03, 3)]; d.append(turned([(0, .26), (.14, .24), (.2, .08)], 8, (c * 1.75, 0, z * 1.75)))
        b = a + math.tau / 3; s += [rod((c * .85, y, z * .85), (math.cos(b) * .85, y, math.sin(b) * .85), .035, .035, 4) for y in (.72, 1.35)] + [rod((c * .85, .72, z * .85), (c * .85, 1.35, z * .85), .035, .035, 4)]
    s += [rod((0, 1.3, 0), (0, 3.1, 0), .05, .04, 5), rod((.6, .95, .3), (1.7, .85, .7), .035, .035, 4), rod((1.7, .85, .7), (2.1, .12, .85), .03, .03, 4)]; pan = [box(.95, .04, .75, G(0, 3.05, z * .55), 0) for z in (-1, 1)]
    for b, k in zip(pan, (1, -1)):
        for v in b.verts: p = v.co - Vector(G(0, 3.05, k * .55)); q = p.copy(); q.x = p.x * .8 - p.z * .6; q.z = p.x * .6 + p.z * .8; v.co = q + Vector(G(0, 3.05, k * .55))
    return [('steel', solid(*s)), ('dark', solid(*d, turned([(.2, .32), (.5, .16)], 8))), ('foil', solid(lump(.42, (1, 1, 1), (0, .92, 0)))), ('shell', solid(bx(.5, .5, .42, .45, 1.35, -.45), bx(.4, .42, .5, -.35, 1.3, .5), pan[1])), ('glass', solid(pan[0])), ('amber', solid(bx(.5, .1, .1, 2.1, .1, .85)))]
def printer(): # construction robot, reach 9 m towards +X: a wheeled base with outriggers, a hopper, a three-part arm that lays sintered regolith
    base = soft(.12, bx(3.6, .8, 2.4, 0, 1.2, 0)); hop = loft([[(-.9 - o, y, -o), (-.9 + o, y, -o), (-.9 + o, y, o), (-.9 - o, y, o)] for y, o in ((1.6, .5), (2.9, 1.1), (3.1, 1.1))]); turret = turned([(1.6, .8), (2.2, .7)], 8, (.9, 0, 0))
    arm = [rod((.9, 2.1, 0), (2.4, 6.2, 0), .32, .24, 6), rod((2.4, 6.2, 0), (7, 6.6, 0), .24, .16, 6)]; joints = [rod((x, y, -.4), (x, y, .4), .38, .38, 8) for x, y in ((.9, 2.2), (2.4, 6.2), (7, 6.6))]
    return [('amber', base), ('hall', solid(hop, turret)), ('shell', solid(*arm)), ('dark', solid(*joints, rod((7, 6.6, 0), (7, 4.9, 0), .14, .3, 6), *[rod((x, .8, z * 1.1), (x * 1.4, .1, z * 2.2), .12, .12, 4) for x in (-1.5, 1.5) for z in (-1, 1)])), ('rock', solid(lump(1, (1, .4, 1), (-.9, 3.1, 0), .2, 2, 5))), ('glow', solid(bx(.3, .3, .3, 6.4, 6.95, 0)))] + wheels((-1.2, 1.2), 1.4, .55, .5)

MAIN = [(1, (1.25, 1, 1), (0, 0, .45), 15), (.5, (1.2, 1, .9), (1.25, -.5, .16), 9), (.36, (1, 1.2, .8), (-1.15, -.6, .1), 8)]; LONG = [(1, (1.1, 1.4, .85), (0, .45, .32), 14), (.72, (1, 1.2, 1.1), (.2, -.95, .34), 12)]
TALL = [(1, (.95, 1, 1.35), (0, 0, .62), 16), (.6, (1, .9, 1), (.8, .5, .2), 10)]; FLAT = [(1, (1.35, 1.2, .62), (0, 0, .24), 14), (.62, (1.1, 1, .8), (.35, .2, .55), 10)]
def rock(seed, blocks, n): o = outcrop(seed, blocks); return [('rock', bake(o, ('DECIMATE', dict(ratio=min(1, n / len(o.data.polygons))))))]
SETS = {'rock0': rock(4, MAIN, 130), 'rock1': rock(12, LONG, 130), 'rock2': rock(6, TALL, 130), 'rock3': rock(9, FLAT, 130), 'stone0': rock(2, MAIN[:1], 40),
    'astro0': astronaut(0), 'astro1': astronaut(1), 'astro2': astronaut(2), 'astro3': astronaut(3), 'lander': lander(), 'cargo': cargo(), 'rover': rover(), 'hauler': hauler(), 'excavator': excavator(), 'crawler': crawler(), 'probe': probe(), 'printer': printer()}
export(SETS, 'lune')
