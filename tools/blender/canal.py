# The organic shapes and the vehicles of "canal", modelled by script: spectators, palms, balloon, airship, helicopter, race truck, motorhome, boats, tents, tyres, camera crane, lighthouse.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/canal.py -- src/maps/canal/shapes-canal-blender.js
# Zones: tint = the paint or cloth picked per copy, pale = white, dark = black rubber and plastics, pane = glass, steel, skin, legs, hair, leaf, trunk, dry
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def M(*bms): return obj(join(list(bms)))
def lathe(P, n, a0=0, pick=None, sq=(1, 1), at=(0, 0, 0)): # a profile (radius, height) turned around Z in n steps; pick(k) keeps only some of the gores
    bm = bmesh.new(); L = [[bm.verts.new((math.cos(a0 + k / n * 2 * math.pi) * r * sq[0] + at[0], math.sin(a0 + k / n * 2 * math.pi) * r * sq[1] + at[1], z + at[2])) for k in range(n)] for r, z in P]
    for a, b in zip(L, L[1:]):
        for k in range(n):
            if not pick or pick(k): j = (k + 1) % n; bm.faces.new((a[k], a[j], b[j], b[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); return bm
def prof(P, w0, w1): # an extruded side profile seen along X: points (along, up), half-widths at the sill and at the roof
    bm = bmesh.new(); hi = max(p[1] for p in P); lo = min(p[1] for p in P); S = [[bm.verts.new((x, s * (w0 + (w1 - w0) * (z - lo) / (hi - lo)), z)) for x, z in P] for s in (-1, 1)]
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((S[0][i], S[0][j], S[1][j], S[1][i]))
    bm.faces.new(S[0]); bm.faces.new(list(reversed(S[1]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def flat(P): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in P]); return bm
def tri(o): return bake(o, ('TRIANGULATE', {}))
def wheels(xs, y, r, n=9): return [wheel(x, s * y, r, r, .28, n) for x in xs for s in (-1, 1)]

def fan(p, extra=()): # a spectator, front towards +X: 0 seated on a 0.45 m bench, 1 standing, 2 standing with both arms up. About 70 triangles: head, shoulders, arms and hair apart at 25 m
    hip = .5 if p == 0 else .92; sh = hip + .5; h = hip + .75
    leg = [lathe([(.17, 0), (.17, .5)], 4, .785), lathe([(.13, 0), (.13, hip)], 4, .785)] if p == 0 else [lathe([(.1, 0), (.12, hip)], 4, .785, None, (1, 1), (0, s * .1, 0)) for s in (-1, 1)]
    if p == 0: # the thighs lie on the bench, the shins hang in front
        for v in leg[0].verts: v.co = Vector((v.co.z, v.co.y * 1.5, hip + v.co.x * .6))
        for v in leg[1].verts: v.co.x += .42; v.co.y *= 1.6
    torso = lathe([(.17, hip - .04), (.22, hip + .5), (.05, hip + .62)], 5, .3, None, (.85, 1.25))
    arm = [lathe([(.07, 0), (.05, 1)], 3) for s in (-1, 1)]
    for s, bm in zip((-1, 1), arm): # each arm goes from the shoulder to the hand
        A = Vector((0, s * .27, sh)); B = Vector((.06, s * .42, sh + .62)) if p == 2 else Vector((.28 if p == 0 else .12, s * .31, sh - .42)); q = Vector((0, 0, 1)).rotation_difference((B - A).normalized())
        for v in bm.verts: v.co = A + q @ Vector((v.co.x, v.co.y, v.co.z * (B - A).length))
    return [('tint', tri(M(torso, *([] if p == 2 else arm)))), ('skin', tri(M(lathe([(.07, h - .17), (.135, h - .02), (.12, h + .1)], 6, 0, None, (1, .92), (.02, 0, 0)), *(arm if p == 2 else [])))), ('hair', tri(M(lathe([(.16, h + .01), (.12, h + .15), (.0, h + .18)], 5, 0, None, (1, 1), (-.03, 0, 0))))), ('legs', tri(M(*leg)))] + list(extra)
def bandsman(m): # the parade: 0 a musician (shako, brass horn), 1 a baton twirler
    if m: return fan(2, [('pale', M(tube((.06, .1, 2.1), (.06, .75, 2.02), .025, .025, 4), tube((0, 0, 1.76), (0, 0, 2.02), .13, .15, 6), tube((0, 0, .7), (0, 0, 1.02), .34, .2, 7)))])
    return fan(1, [('pale', M(tube((0, 0, 1.72), (.02, 0, 2.08), .13, .16, 7), box(.05, .06, .2, (.1, 0, 2.18)))), ('gold', M(tube((.2, 0, 1.42), (.62, 0, 1.5), .05, .1, 6), tube((.6, 0, 1.5), (.78, 0, 1.54), .1, .24, 7)))])
def crewman(p): # a marshal or a mechanic, 1.75 m, sculpted: overalls in one colour (tint), a cap
    P = {k: bake(o, ('DECIMATE', dict(ratio=.5))) if k in ('pantalon', 'chemise', 'peau') else o for k, o in person(p)}; return [('tint', P['pantalon']), ('tint', P['chemise']), ('skin', P['peau']), ('dark', P['noir']), ('pale', M(ball(.14, (1.05, 1, .75), (.01, 0, 1.7 + (-.36 if p == 1 else 0)), sub=1), box(.16, .2, .03, (.15, 0, 1.68 + (-.36 if p == 1 else 0)))))]

def palm(seed, H, n, segs, sides, lean): # a leaning trunk of flared rings, a skirt of dead leaves, n arched fronds: each one a folded blade with a toothed edge
    rnd = random.Random(seed); at = lambda t: Vector((lean * t * t, .25 * lean * math.sin(t * 2.4), H * t)); K = 6 if sides > 5 else 3; wood = []
    for k in range(K): a, b = at(k / K), at((k + 1) / K); r = .34 - .16 * k / K; wood.append(tube(a - Vector((0, 0, .7 if k == 0 else 0)), b, r * (1.35 if k == 0 else .86), r * 1.02, sides))
    top = at(1); dry = [tube(top - Vector((0, 0, 1.5)), top - Vector((0, 0, .1)), .24, .62, 7)]; leaf = bmesh.new()
    for i in range(n):
        a = i / n * 2 * math.pi + rnd.uniform(-.2, .2); up = (.95, .5, .12)[i % 3] + rnd.uniform(-.1, .1); L = rnd.uniform(3.7, 4.6); d = Vector((math.cos(a), math.sin(a), 0)); side = Vector((-d.y, d.x, 0)); q = top.copy(); rows = []
        for j in range(segs + 1):
            t = j / segs; w = [.12, .62, .8, .72, .5, .04][j] if segs == 5 else [.15, .75, .6, .04][j]; e = up - 1.75 * t; rows.append((q.copy(), w, w * (.35 + .3 * t))); q = q + (d * math.cos(e) + Vector((0, 0, math.sin(e)))) * (L / segs)
        V = [[leaf.verts.new(p + side * s * w - Vector((0, 0, dr if s else 0)) - (d * (.28 if s and j % 2 else 0))) for s in (-1, 0, 1)] for j, (p, w, dr) in enumerate(rows)]
        for A, B in zip(V, V[1:]): leaf.faces.new((A[0], A[1], B[1], B[0])); leaf.faces.new((A[1], A[2], B[2], B[1]))
    return [('trunk', M(*wood)), ('dry', M(*dry)), ('leaf', tri(obj(leaf)))]
def shrub(): return [('leaf', fuse([ball(.72, (1, 1, .75), (0, 0, .34), .35, 1.6, 1), ball(.5, (1, 1, .8), (.55, .2, .24), .35, 1.6, 2), ball(.46, (1, 1, .85), (-.4, -.45, .24), .35, 1.6, 3)], .09, 60))]
def agave(): # a rosette of thick pointed leaves, 1.6 m across
    rnd = random.Random(3); bm = bmesh.new()
    for i in range(11):
        a = i * 2.4; e = .35 + .09 * i; L = .95 - .03 * i; d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))); s = Vector((-math.sin(a), math.cos(a), 0)) * .15; b = Vector((0, 0, .02)); m = d * L * .45 + Vector((0, 0, .05))
        P = [bm.verts.new(p) for p in (b - s * .7, b + s * .7, m + s, d * L, m - s, m - Vector((0, 0, .12)))]; bm.faces.new((P[0], P[1], P[2], P[4])); bm.faces.new((P[4], P[2], P[3])); bm.faces.new((P[1], P[0], P[5])); bm.faces.new((P[5], P[4], P[3])); bm.faces.new((P[2], P[5], P[3]))
    return [('leaf', tri(obj(bm)))]

def balloon(): # hot-air balloon, 18 m across, 25 m in all: sixteen swollen gores in two colours, a skirt, a wicker basket on its ropes. Origin at the foot of the basket
    P = [(1.6, 6), (3.4, 8.4), (6.2, 11.6), (8.3, 15), (9, 18.4), (8.2, 21.6), (5.8, 24), (2.6, 25.2), (.05, 25.5)]; n = 32
    def gore(sel):
        bm = lathe(P, n, 0, lambda k: sel(k // 2))
        for v in bm.verts: # the seams pull the cloth in
            a = math.atan2(v.co.y, v.co.x) / (2 * math.pi) * n; f = 1 if round(a) % 2 else .94; v.co.x *= f; v.co.y *= f
        return bm
    return [('tint', M(gore(lambda g: g % 2 == 0))), ('pale', M(gore(lambda g: g % 2 == 1), lathe([(1.35, 4.9), (1.62, 6.05)], 12))), ('trunk', M(bevel_bm(box(1.7, 1.7, 1.2, (0, 0, .6)), .1), *[tube((s * .75, t * .75, 1.1), (s * 1.1, t * 1.1, 5), .05, .05, 4) for s in (-1, 1) for t in (-1, 1)])), ('steel', M(tube((0, 0, 2.5), (0, 0, 3.2), .3, .2, 6)))]
def bevel_bm(bm, w): o = bevel(bm, w); b = bmesh.new(); b.from_mesh(o.data); bpy.data.objects.remove(o); return b
def airship(): # 72 m, nose to +X, origin at the centre of the envelope: a ribbed envelope with a coloured belly, four tapered tail fins, a gondola with its windows, two engines on outriggers
    R = [(-36, .3), (-34, 2.4), (-28, 4.9), (-19, 7.1), (-8, 8.6), (4, 9), (15, 8.5), (25, 6.8), (32, 4.2), (35.3, 1.9), (36, .3)]; n = 16
    def hull(sel):
        bm = lathe([(r, x) for x, r in R], n, math.pi / n, sel)
        for v in bm.verts: v.co = Vector((v.co.z, v.co.y, v.co.x))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
    low = lambda k: 5 <= k <= 9; fins = []
    for a in (.785, 2.356, 3.927, 5.498):
        c, s = math.cos(a), math.sin(a); P = [(-20, 6), (-32, 12.5), (-37, 12.5), (-34, 2)]; b = bmesh.new(); V = [[b.verts.new((x, r * c - o * s * .3, r * s + o * c * .3)) for x, r in P] for o in (-1, 1)]
        b.faces.new(V[0]); b.faces.new(list(reversed(V[1])))
        for i in range(4): j = (i + 1) % 4; b.faces.new((V[0][i], V[0][j], V[1][j], V[1][i]))
        bmesh.ops.recalc_face_normals(b, faces=b.faces); fins.append(b)
    o = hull(lambda k: not low(k)); gond = bevel_bm(prof([(-5, -11), (5, -11), (6.6, -10), (5.6, -8.4), (-5.6, -8.4)], 1.4, 1.6), .15)
    return [('pale', M(o)), ('tint', M(hull(low), *fins)), ('pale', M(gond)), ('pane', M(*[box(1.4, 3.16, .7, (x, 0, -9.6)) for x in (-4, -2, 0, 2, 4)])), ('dark', M(*[t for s in (-1, 1) for t in (tube((-3, s * 1.4, -9.6), (-3, s * 4, -9.2), .15, .15, 5), tube((-4.3, s * 4, -9.2), (-1.7, s * 4, -9.2), .7, .5, 7), box(.1, .3, 3, (-4.4, s * 4, -9.2)))]))]
def heli(): # television helicopter, 10 m, nose to +X, origin under the skids: the main rotor is a shape of its own (it turns)
    hull = [ball(1.1, (1.65, .85, 1), (1.1, 0, 1.75)), tube((0, 0, 1.95), (-5.6, 0, 2.35), .72, .2, 9), ball(.6, (1.7, .8, .7), (0, 0, 2.7)), tube((-5.3, 0, 2.3), (-6.3, 0, 3.7), .22, .16, 6), box(.7, 2, .08, (-4.6, 0, 2.3))]
    skid = [t for s in (-1, 1) for t in (tube((-1.2, s * 1.1, .08), (2.4, s * 1.1, .08), .07, .07, 5), tube((-.3, s * .5, 1.1), (-.3, s * 1.1, .1), .06, .06, 4), tube((1.4, s * .5, 1.1), (1.4, s * 1.1, .1), .06, .06, 4))]
    return [('tint', fuse(hull, .09, 300)), ('pane', bake(obj(ball(1.0, (1.45, .9, .9), (1.45, 0, 1.92), sub=2)), ('DECIMATE', dict(ratio=.6)))), ('dark', M(*skid, tube((0, 0, 3), (0, 0, 3.4), .12, .12, 5), box(.1, .06, 1.5, (-6.2, .28, 3.5)), ball(.24, (1, 1, 1), (2.7, 0, .8), sub=1)))]
def rotor(): return [('dark', M(*[box(10.4, .34, .06, (0, 0, 0), a) for a in (0, 1.571)], tube((0, 0, -.12), (0, 0, .15), .25, .2, 6)))]

def truck(): # race-team transporter, 16 m, cab to +X: raked cab with its deflector, long trailer with a painted skirt and a pod on the roof
    trailer = bevel_bm(box(11.8, 2.5, 2.7, (-2.2, 0, 2.55)), .12); cab = bevel_bm(prof([(4.6, .55), (7.55, .55), (7.75, 1.3), (7.45, 2.1), (6.75, 3.15), (5.6, 3.75), (4.6, 3.8)], 1.24, 1.12), .08)
    win = [flat([(7.5, -1.02, 2.14), (7.5, 1.02, 2.14), (6.84, .98, 3.08), (6.84, -.98, 3.08)]), prof([(5.7, 2.05), (7.1, 2.05), (6.5, 2.95), (5.7, 2.95)], 1.2, 1.17)]; X = (6.6, 3.6, -5, -6.3)
    return [('pale', M(trailer)), ('tint', M(cab, box(11.9, 2.56, .75, (-2.2, 0, 1.5)), box(2.6, 1.7, .5, (-.5, 0, 4.1)))), ('pane', M(*win)), ('dark', M(*wheels(X, 1.05, .52, 8), box(13, 1.6, .35, (-1, 0, .95)), box(.2, 2.4, .5, (7.68, 0, .62))))]
def motorhome(): # 7.2 m, cab to +X: a coachbuilt body with its berth over the cab, a painted band, windows, a roof box
    body = bevel_bm(prof([(-3.6, .5), (3.1, .5), (3.55, .75), (3.5, 1.25), (2.75, 1.45), (3.05, 2.2), (2.95, 2.95), (2.3, 3.1), (-3.6, 3.1)], 1.18, 1.14), .09)
    glass = [flat([(3.45, -.95, 1.3), (3.45, .95, 1.3), (2.86, .95, 1.98), (2.86, -.95, 1.98)])] + [box(w, 2.37, .62, (x, 0, 2.05)) for x, w in ((-2.6, 1.2), (.4, 1.5))]
    return [('pale', M(body, box(1.2, .9, .3, (-1.6, 0, 3.2)))), ('tint', M(box(6.5, 2.39, .22, (-.35, 0, 1.25)))), ('pane', M(*glass, box(.75, 2.36, 1.75, (-1.2, 0, 1.55)))), ('dark', M(*wheels((2.3, -2.2), 1.0, .38, 6), box(6.6, 1.9, .2, (-.1, 0, .48))))]
def saloon(): # parked car, 4.3 m, nose to +X, about 90 triangles
    body = prof([(-2.12, .32), (2.1, .32), (2.15, .62), (1.05, .88), (-1.75, .92), (-2.15, .8)], .88, .84); cab = prof([(-1.6, .88), (1.0, .86), (.3, 1.4), (-1.05, 1.42)], .8, .64)
    return [('tint', M(body, prof([(-1.1, 1.38), (.34, 1.36), (.3, 1.44), (-1.05, 1.46)], .67, .64))), ('pane', M(cab)), ('dark', M(*[tube((x, -.9, .32), (x, .9, .32), .32, .32, 7) for x in (1.35, -1.35)]))]

def shell(ST, rake, over): # a hull drawn section by section: (x, half-width, gunwale, keel); its topsides are one object, its deck another
    bm = bmesh.new(); L = [[bm.verts.new((x + (rake * max(0, z) if i >= len(ST) - 2 else 0), y, z)) for y, z in ((-w, g), (-w * .9, g * .45), (-w * .55, k), (w * .55, k), (w * .9, g * .45), (w, g))] for i, (x, w, g, k) in enumerate(ST)]
    for a, b in zip(L, L[1:]):
        for i in range(5): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bm.faces.new(L[0]); d = bmesh.new(); D = [[d.verts.new((x + (rake * g if i >= len(ST) - 2 else 0), s * w * .96, g - over)) for s in (-1, 1)] for i, (x, w, g, k) in enumerate(ST)]
    for a, b in zip(D, D[1:]): d.faces.new((a[0], b[0], b[1], a[1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return tri(obj(bm)), tri(obj(d))
def yacht(): # motor yacht, 17 m, bow to +X, origin at the waterline: two decks of raked glass, a flybridge, a radar arch
    hull, deck = shell([(-8, 2.1, 1.5, -.6), (-4, 2.35, 1.5, -.7), (1, 2.3, 1.7, -.7), (5, 1.6, 2.0, -.6), (7.6, .5, 2.4, -.3), (8.2, .08, 2.5, .2)], .35, .1)
    low = bevel_bm(prof([(-6, 1.4), (4.6, 1.6), (2.4, 2.5), (1.4, 3.1), (-5.4, 3.1)], 1.75, 1.6), .08); up = bevel_bm(prof([(-4.6, 3.1), (1.0, 3.1), (-.2, 3.9), (-4.2, 3.9)], 1.45, 1.25), .06)
    arch = [tube((-3.6, s * 1.2, 3.8), (-4.4, s * .9, 5.1), .14, .12, 5) for s in (-1, 1)] + [tube((-4.4, -.9, 5.1), (-4.4, .9, 5.1), .14, .14, 5), ball(.35, (1, 1, .8), (-4.4, 0, 5.5), sub=1)]
    glass = [prof([(-5, 2.1), (3.1, 2.2), (2.35, 2.72), (-5, 2.72)], 1.73, 1.69), prof([(-3.6, 3.3), (.68, 3.3), (.12, 3.7), (-3.6, 3.7)], 1.42, 1.34)]; rail = [tube((2, s * 1.9, 2.55), (7.6, s * .3, 3.15), .05, .05, 4) for s in (-1, 1)]
    return [('tint', hull), ('trunk', deck), ('pale', M(low, up, *arch)), ('pane', M(*glass)), ('steel', M(*rail))]
def sloop(up): # sailing boat, 11 m, mast 14 m: 0 moored, sails furled on the boom and the forestay; 1 under sail
    hull, deck = shell([(-5, 1.1, 1.1, -.3), (-2, 1.6, 1.05, -.5), (1.5, 1.45, 1.15, -.5), (4.2, .6, 1.35, -.3), (5.2, .06, 1.5, .1)], .4, .06)
    cab = bevel_bm(prof([(-2.2, 1.0), (2.4, 1.1), (1.6, 1.65), (-2, 1.75)], .95, .8), .05); spar = [tube((.6, 0, 1), (.6, 0, 14), .11, .08, 5), tube((.5, 0, 2.6), (-4.4, 0, 2.7), .08, .07, 5)] + [tube((.6, s * .05, 12), (.3, s * 1.45, 1.1), .025, .025, 3) for s in (-1, 1)]
    if up: sail = [flat([(.45, 0, 2.8), (-2, .5, 2.8), (-4.3, .3, 2.9), (-2.1, .45, 7.8), (.45, 0, 13.6)]), flat([(5.4, 0, 1.7), (1.8, -.9, 2.1), (1.5, -.7, 5), (.75, 0, 12.4)])]
    else: sail = [tube((.4, 0, 2.95), (-4.2, 0, 2.95), .24, .16, 6), tube((5.5, 0, 1.6), (.75, 0, 12.6), .12, .07, 5)]
    return [('tint', hull), ('trunk', deck), ('pale', M(cab, *sail) if not up else tri(M(cab, *sail))), ('steel', M(*spar)), ('pane', M(box(2.2, 1.86, .24, (-.4, 0, 1.42))))]

def marquee(): # pagoda tent, 6 m square, 5.6 m to the tip: a swept roof in two colours, a scalloped valance, four poles, a pennant
    P = [(4.35, 2.5), (4.3, 2.95), (2.5, 3.5), (1.1, 4.3), (.08, 5.5)]; g = lambda f: lathe(P, 8, math.pi / 4, f)
    def square(bm):
        for v in bm.verts: # the eight points of the turn fall on a square
            m = max(abs(v.co.x), abs(v.co.y)); r = math.hypot(v.co.x, v.co.y); k = .74 * r / m * (m / r if abs(abs(v.co.x) - abs(v.co.y)) < .01 else 1) if r > .2 else 1; v.co.x *= k * (1.0 if abs(abs(v.co.x) - abs(v.co.y)) >= .01 else 1.35); v.co.y *= k * (1.0 if abs(abs(v.co.x) - abs(v.co.y)) >= .01 else 1.35)
        return bm
    return [('tint', M(square(g(lambda k: k % 2 == 0)))), ('pale', M(square(g(lambda k: k % 2)))), ('steel', M(*[tube((s * 2.95, t * 2.95, -.2), (s * 2.95, t * 2.95, 2.7), .07, .07, 5) for s in (-1, 1) for t in (-1, 1)], tube((0, 0, 5.3), (0, 0, 6.6), .04, .04, 4)))]
def bigtop(): # circus tent, 26 m across, 13 m high: twenty striped gores, a wall, a central mast with its flag
    P = [(12.6, -.4), (12.6, 3.2), (13.2, 3.5), (8, 6.2), (3.6, 9), (1, 11.6), (.05, 12)]; return [('tint', M(lathe(P, 20, 0, lambda k: k % 2 == 0))), ('pale', M(lathe(P, 20, 0, lambda k: k % 2))), ('steel', M(tube((0, 0, 11.5), (0, 0, 15), .12, .08, 5)))]
def dometent(): return [('tint', M(lathe([(1.35, -.1), (1.25, .55), (.85, 1.05), (.05, 1.3)], 6, .3, None, (1.25, 1)))), ('dark', M(flat([(1.5, -.4, .02), (1.5, .4, .02), (1.18, .02, 1.0)]), box(.5, 1.5, .1, (1.6, 0, .04))))]
def parasol(): return [('tint', M(lathe([(1.55, 1.95), (1.5, 2.2), (.05, 2.75)], 8, 0, lambda k: k % 2 == 0))), ('pale', M(lathe([(1.55, 1.95), (1.5, 2.2), (.05, 2.75)], 8, 0, lambda k: k % 2))), ('steel', M(tube((0, 0, 0), (0, 0, 2.8), .04, .04, 4)))]
def tyres(): # a stack of the tyre wall, 2 m high; its top two courses only are cut in full, the wall of the road hides the rest
    return [('dark', M(lathe([(.38, 0), (.38, 1.1), (.44, 1.27), (.36, 1.44), (.44, 1.6), (.36, 1.76), (.16, 1.7)], 6)))]
def crane(): # television crane, 12 m, the camera at the end of its arm to +X, the operator on his seat behind
    arm = [tube((-3.4, 0, 2.1), (9, 0, 6.6), .16, .11, 5), tube((-1.2, 0, 3.9), (9, 0, 6.8), .05, .05, 4), tube((-1.2, 0, 2.9), (-1.2, 0, 3.9), .07, .07, 4)]
    base = [box(2.4, 2, .3, (-1, 0, .55)), tube((-1, 0, .6), (-1, 0, 2.9), .22, .18, 7)] + [wheel(x, s * 1.05, .35, .35, .25, 8) for x in (-1.9, -.1) for s in (-1, 1)]
    return [('steel', M(*arm)), ('dark', M(*base, box(.9, .9, .9, (-3.6, 0, 1.9)), box(.95, .42, .45, (9.2, 0, 6.1)), tube((9.6, 0, 6.1), (10, 0, 6.05), .14, .19, 7), tube((9, 0, 6.6), (9, 0, 6.2), .1, .1, 5)))]
def lighthouse(): # 24 m: a tapering tower with two coloured bands, a gallery, the lantern under its cap
    r = lambda z: 2.7 - z * .062; ring = lambda a, b: lathe([(r(a), a), (r(b), b)], 12); return [('pale', M(lathe([(3.6, -1), (3.6, 1), (2.8, 1.3)], 12), ring(1, 6), ring(11, 15.6), tube((0, 0, 18.6), (0, 0, 18.9), 2.5, 2.5, 12))),
        ('tint', M(ring(6, 11), ring(15.6, 18.6), lathe([(1.9, 21.6), (1.5, 22.4), (.1, 23.4)], 12), tube((0, 0, 23.2), (0, 0, 24.6), .08, .05, 4))), ('lamp', M(lathe([(1.25, 18.9), (1.25, 21.6)], 8))), ('steel', M(lathe([(2.4, 19.8), (2.4, 19.95)], 12), *[tube((2.4 * math.cos(k * .785), 2.4 * math.sin(k * .785), 18.8), (2.4 * math.cos(k * .785), 2.4 * math.sin(k * .785), 19.9), .05, .05, 4) for k in range(8)]))]

SETS = {'fan0': fan(0), 'fan1': fan(1), 'fan2': fan(2), 'band0': bandsman(0), 'band1': bandsman(1), 'crew0': crewman(0), 'crew2': crewman(2), 'palm0': palm(2, 10.5, 13, 5, 6, .9), 'palm1': palm(6, 8.4, 12, 5, 6, -1.7), 'palm2': palm(2, 10.5, 9, 3, 4, .9), 'shrub': shrub(), 'agave': agave(),
    'balloon': balloon(), 'airship': airship(), 'heli': heli(), 'rotor': rotor(), 'truck': truck(), 'motorhome': motorhome(), 'saloon': saloon(), 'yacht': yacht(), 'sloop0': sloop(0), 'sloop1': sloop(1), 'marquee': marquee(), 'bigtop': bigtop(), 'dometent': dometent(), 'parasol': parasol(), 'tyres': tyres(), 'crane': crane(), 'lighthouse': lighthouse()}
export(SETS, 'canal')
