# Models of autoroute (SUNKEN HIGHWAY): wrecks on flat tyres, tram, army vehicles, trees and creeper in volume, rubble in pieces, animals, survivors. Shared tools in kit.py, rules in docs/ART-STYLE.md.
# "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/autoroute.py -- src/maps/autoroute/shapes-autoroute-blender.js
# Vehicles: length on Y, front towards +Y (-Z in the game, as the shapes they replace). Animals and people: front towards +X. Creeper: the wall is the plane y = 0, the leaves come out towards -Y (+Z in the game).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

V3 = Vector
def tris(bm): return bake(obj(bm), ('TRIANGULATE', {}))
def many(bms): return tris(join(bms))
def low(bm, n): o = tris(bm); return bake(o, ('DECIMATE', dict(ratio=min(1, n / len(o.data.polygons)))))
def join2(objs):
    bm = bmesh.new(); [bm.from_mesh(o.data) for o in objs]; return obj(bm)
def sweep(P, R, n=6): # one skin along the points P (radii R), closed at both ends
    bm = bmesh.new(); L = []
    for i, p in enumerate(P):
        d = (V3(P[min(i + 1, len(P) - 1)]) - V3(P[max(i - 1, 0)])).normalized(); a = d.cross(V3((0, 1, .01))).normalized(); b = d.cross(a)
        L.append([bm.verts.new(V3(p) + (a * math.cos(k / n * math.tau) + b * math.sin(k / n * math.tau)) * R[i]) for k in range(n)])
    for A, B in zip(L, L[1:]):
        for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
    bm.faces.new(L[-1]); bm.faces.new(L[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def mass(r, s, at, seed, n, amp=.32, f=1.15): return low(ball(r, s, at, amp, f, seed), n)
def tufts(o, n, l, seed=1, down=-.25): # leaf blades standing out of a leaf mass
    r = random.Random(seed); bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); F = [f for f in bm.faces if f.normal.z > down]
    for f in r.sample(F, min(n, len(F))):
        c = f.calc_center_median(); d = (f.normal + V3((r.uniform(-.5, .5), r.uniform(-.5, .5), r.uniform(-.5, .12) - f.normal.z * .6))).normalized(); s = d.cross(V3((r.uniform(-1, 1), r.uniform(-1, 1), .4))).normalized() * l * .3; c = c - f.normal * l * .12
        bm.faces.new([bm.verts.new(p) for p in (c - s, c + s, c + d * l * r.uniform(.7, 1.15))])
    return obj(bm)
def prism(P, w, top=1): # the side profile P = [(y, z), ...] given a width w along X
    bm = bmesh.new(); f = [[bm.verts.new((s * w / 2, y, z)) for y, z in P] for s in (-1, 1)]; bm.faces.new(f[0]); bm.faces.new(list(reversed(f[1])))
    for i in range(len(P)): j = (i + 1) % len(P); bm.faces.new((f[0][j], f[0][i], f[1][i], f[1][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def frustum(b, t, z0, z1): # b, t = (x0, x1, y0, y1) at the base and at the top
    bm = bmesh.new(); q = [[bm.verts.new((x, y, z)) for x, y in ((r[0], r[2]), (r[1], r[2]), (r[1], r[3]), (r[0], r[3]))] for r, z in ((b, z0), (t, z1))]
    bm.faces.new(list(reversed(q[0]))); bm.faces.new(q[1]); [bm.faces.new((q[0][i], q[0][(i + 1) % 4], q[1][(i + 1) % 4], q[1][i])) for i in range(4)]; return bm
def pane(a, b, c, d, gap=.05, off=.015, broken=0): # a pane laid on the quad a b c d (counter-clockwise from outside), drawn in from its edges; broken: a jagged half of it is gone
    a, b, c, d = map(V3, (a, b, c, d)); n = (b - a).cross(d - a).normalized() * off; m = (a + b + c + d) / 4; k = lambda p: p + (m - p).normalized() * gap * 1.5 + n
    a, b, c, d = map(k, (a, b, c, d)); bm = bmesh.new(); P = [a, b, b.lerp(c, .55), m.lerp(b, .3), m.lerp(d, .35).lerp(c, .2), d] if broken else [a, b, c, d]; bm.faces.new([bm.verts.new(p) for p in P]); return bm
def tyre(x, y, r=.32, w=.22, flat=.1, n=10): # a wheel on a flat tyre: its foot spread on the ground
    bm = tube((x - w / 2, y, r - flat), (x + w / 2, y, r - flat), r, r, n)
    for v in bm.verts:
        if v.co.z < .02: v.co.z = 0; v.co.x = x + (v.co.x - x) * 1.35
    return bm
def hub(x, y, r=.32, flat=.1): s = 1 if x > 0 else -1; return tube((x + s * .1, y, r - flat), (x + s * .125, y, r - flat), r * .55, r * .4, 6)
def arch(y, r, n=4): return [(y - r * math.cos(k / n * math.pi), .3 + r * .92 * math.sin(k / n * math.pi)) for k in range(n + 1)] # the wheel arch in a side profile, from back to front

def wheel_flat(): return [('tyre', many([tyre(0, 0, .5, .32, .13, 9)])), ('steel', many([hub(.06, 0, .5, .13)]))] # 1 m across, the outside towards +X: put on every wreck by SHAPES (shapes-autoroute-sculpt.js)

def cabin(y0, y1, t0, t1, z0, z1, w=1.62, wt=1.26, broken=(1, 0, 1, 0, 0, 1), split=()): # pillars and roof in one solid, dark panes on it; split: the y of the door posts
    b = (-w / 2, w / 2, y0, y1); t = (-wt / 2, wt / 2, t0, t1); P = []
    A = lambda x, y, z: V3((x, y, z)); s = w / 2; u = wt / 2
    P.append(pane(A(s, y1, z0), A(-s, y1, z0), A(-u, t1, z1), A(u, t1, z1), .06, broken=broken[0])); P.append(pane(A(-s, y0, z0), A(s, y0, z0), A(u, t0, z1), A(-u, t0, z1), .06, broken=broken[1]))
    cut = [0, *split, 1]; k = 2
    for q0, q1 in zip(cut, cut[1:]):
        lo = lambda q: y0 + (y1 - y0) * q; hi = lambda q: t0 + (t1 - t0) * q
        P.append(pane(A(s, lo(q0), z0), A(s, lo(q1), z0), A(u, hi(q1), z1), A(u, hi(q0), z1), .06, broken=broken[k % 6])); P.append(pane(A(-s, lo(q1), z0), A(-s, lo(q0), z0), A(-u, hi(q0), z1), A(-u, hi(q1), z1), .06, broken=broken[(k + 1) % 6])); k += 2
    return frustum(b, t, z0, z1), P

def car(k): # 0 saloon with its bonnet up, 1 estate, 2 pick-up, 3 van
    S = (-1, 1); L = {0: 2.2, 1: 2.2, 2: 2.6, 3: 2.6}[k]; W = {0: 1.8, 1: 1.8, 2: 1.85, 3: 2.0}[k]; ax = {0: 1.4, 1: 1.4, 2: 1.6, 3: 1.7}[k]; r = .32 if k < 2 else .36; h = {0: .92, 1: .92, 2: 1.05, 3: 1.05}[k]
    bot = [(-L, .3)] + arch(-ax, r + .07) + arch(ax, r + .07) + [(L, .3)]
    if k == 3: up = [(L, .75), (L - .25, 1.0), (L - .75, 1.12), (L - 1.35, 1.95), (-L + .12, 1.98), (-L, 1.85)]
    else: up = [(L, .62), (L - .12, h - .14), (L - 1.15, h), (-L + .5 if k == 0 else -L + .1, h), (-L, h - .14)]
    body = [bevel(prism(bot + up, W), .07)]; glass = []; dark = []; rust = []; steel = []
    if k < 2: c, P = cabin(*((-1.35, 1.0, -.85, .3) if k == 0 else (-2.1, 1.0, -1.85, .35)), h, h + .5, split=(.5,) if k == 0 else (.36, .7)); body.append(tris(c)); glass += P
    if k == 2:
        c, P = cabin(-.3, 1.5, -.15, .85, h, h + .56, 1.68, 1.36, broken=(1, 0, 0, 1, 0, 0)); body.append(tris(c)); glass += P
        dark += [box(W - .3, 2.1, .05, (0, -1.45, h + .01))]; body += [many([box(.1, 2.25, .4, (s * (W / 2 - .06), -1.45, h + .16)) for s in S] + [box(W - .1, .1, .4, (0, -.36, h + .16)), box(W - .3, .08, .42, (0, -2.72, h - .1), .0)])]
    if k == 3:
        a, b, z0, z1 = L - .77, L - 1.33, 1.16, 1.9; glass += [pane((.92, a, z0), (-.92, a, z0), (-.92, b, z1), (.92, b, z1), .06, .03, 1)]
        for s in S: q = [(s * W / 2, 1.0, 1.2), (s * W / 2, 1.72, 1.2), (s * W / 2, 1.3, 1.82), (s * W / 2, 1.0, 1.82)]; glass.append(pane(*(q if s > 0 else [q[1], q[0], q[3], q[2]]), .04, .02))
        dark += [box(.02, 1.25, 1.35, (W / 2 + .005, -.35, 1.15))]; body += [tris(box(.06, 1.3, 1.4, (W / 2 + .07, -1.5, 1.15)))] # its sliding door is open
    if k == 0: b = box(1.5, 1.12, .05, (0, 0, 0)); [setattr(v, 'co', V3((v.co.x, 1.62 - .55 + (v.co.y + .56) * .55, .98 + (v.co.y + .56) * .8 + v.co.z))) for v in b.verts]; body.append(tris(b)); dark.append(box(1.35, 1.0, .04, (0, 1.52, h - .03)))
    steel += [box(W + .06, .14, .16, (0, L + .02, .44)), box(W + .06, .14, .16, (0, -L - .02, .46), .04)]
    dark += [box(W * .55, .04, .16, (0, L + .005, h - .27))] + [box(.02, .03, .45, (s * W / 2 * .995, y, .62)) for s in S for y in ((-.35, .75) if k < 2 else (.2,))]
    steel += [box(.3, .05, .15, (s * W * .37, L - .01, h - .26)) for s in S]; rust += [box(.24, .05, .16, (s * W * .4, -L + .01, h - .3)) for s in S] + [box(.18, .1, .11, (s * (W / 2 + .08), (.72 if k < 2 else 1.3), h + .06)) for s in S]
    return [('body', join2(body)), ('glass', many(glass)), ('dark', many(dark)), ('steel', many(steel)), ('rust', many(rust))]

def bus(): # city bus, 2.55 x 3.1 x 11.5 m, one door torn open, half its panes broken
    S = (-1, 1); W = 2.55; ax = (-3.9, 3.6); prof = [(-5.75, .35)] + arch(ax[0], .56) + arch(ax[1], .56) + [(5.7, .35), (5.75, 1.25), (5.55, 2.75), (5.3, 3.02), (-5.5, 3.02), (-5.75, 2.8)]
    body = bevel(prism(prof, W), .13); G = []; dark = []; stripe = []
    for s in S:
        for i in range(8):
            y = -5.2 + i * 1.32
            if s > 0 and i in (3, 7): dark.append(box(.04, 1.05, 2.05, (W / 2 + .003, y + .66, 1.45))); continue
            q = [(s * W / 2, y, 1.4), (s * W / 2, y + 1.26, 1.4), (s * W / 2, y + 1.26, 2.45), (s * W / 2, y, 2.45)]; G.append(pane(*(q if s > 0 else [q[1], q[0], q[3], q[2]]), .06, .02, (i * 5 + s) % 3 == 0))
        stripe.append(box(.03, 10.6, .16, (s * (W / 2 + .005), -.2, 1.16)))
    G += [pane((1.15, 5.74, 1.3), (.03, 5.74, 1.3), (.03, 5.56, 2.6), (1.15, 5.56, 2.6), .05, .03, 1), pane((-.03, 5.74, 1.3), (-1.15, 5.74, 1.3), (-1.15, 5.56, 2.6), (-.03, 5.56, 2.6), .05, .03), pane((-1.1, -5.75, 1.6), (1.1, -5.75, 1.6), (1.1, -5.75, 2.5), (-1.1, -5.75, 2.5), .05, .02, 1)]
    leafd = box(.05, .5, 2.0, (W / 2 + .28, 4.55, 1.45), .9); steel = [box(1.5, 2.6, .28, (0, -1.6, 3.12)), box(1.2, 1.2, .2, (0, 2.4, 3.1)), box(2.6, .16, .25, (0, 5.74, .52)), box(2.6, .16, .25, (0, -5.76, .55))]
    return [('body', body), ('glass', many(G)), ('dark', many(dark + [box(1.9, .05, .3, (0, 5.62, 2.78))])), ('stripe', many(stripe)), ('steel', many(steel + [leafd]))]

def tram(k): # one section, 2.65 x 3.4 x 9.4 m; k = 0: with a cab at the front (+Y), 1: middle section, pantograph folded
    S = (-1, 1); W = 2.65; e = 4.7
    prof = [(-e, .32), (4.55, .32), (5.05, .55), (5.1, 1.2), (4.75, 2.6), (4.35, 3.1), (-e, 3.1)] if k == 0 else [(-e, .32), (e, .32), (e, 3.1), (-e, 3.1)]
    body = [bevel(prism(prof, W), .16)]; G = []; dark = []; stripe = []; steel = []
    for s in S:
        for i in range(6):
            y = -4.45 + i * 1.48
            if k == 0 and i == 5: w1 = 1.1
            else: w1 = 1.4
            if i in (1, 4): dark.append(box(.05, 1.25, 2.1, (s * (W / 2 + .003), y + .7, 1.5))); steel += [box(.05, .56, 2.0, (s * (W / 2 + .035), y + (.4 if s > 0 else 1.0), 1.5)), box(.05, .06, 2.1, (s * (W / 2 + .02), y + .7, 1.5))]; continue
            q = [(s * W / 2, y, 1.32), (s * W / 2, y + w1, 1.32), (s * W / 2, y + w1, 2.55), (s * W / 2, y, 2.55)]; G.append(pane(*(q if s > 0 else [q[1], q[0], q[3], q[2]]), .05, .02, (i * 3 + s + k) % 4 == 0))
        stripe += [box(.04, 9.1, .2, (s * (W / 2 + .004), -.05, 1.12)), box(.04, 9.1, .1, (s * (W / 2 + .004), -.05, 2.72))]
    dark += [box(2.35, .5, 2.6, (0, -e - .1, 1.6)), box(2.2, 2.4, .35, (0, 0, .2))]
    if k == 0:
        G += [pane((1.2, 5.06, 1.3), (-1.2, 5.06, 1.3), (-1.1, 4.79, 2.5), (1.1, 4.79, 2.5), .06, .04, 1)]; stripe += [box(2.5, .06, .3, (0, 5.09, .95))]; steel += [box(.34, .08, .2, (s * .85, 5.1, .7)) for s in S] + [box(1.4, .1, .24, (0, 4.72, 2.75))]
    else: dark += [box(2.35, .5, 2.6, (0, e + .1, 1.6))]; steel += [tube((s * .55, -.9, 3.3), (s * .4, .8, 3.72), .04, .04, 4) for s in S] + [box(1.7, .08, .07, (0, .8, 3.74)), box(1.5, .5, .15, (0, -.9, 3.25))]
    steel += [box(1.6, 2.2, .26, (0, -2.4, 3.2)), box(1.6, 1.6, .22, (0, 2.3, 3.18))]
    return [('body', join2(body)), ('glass', many(G)), ('dark', many(dark)), ('stripe', many(stripe)), ('steel', many(steel))]

def lorry(t): # 0 articulated lorry with a box trailer torn open, 1 tanker, 2 army truck, its cover torn off the hoops
    S = (-1, 1); W = 2.5; B = []; G = []; dark = []; steel = []; out = []
    if t < 2:
        cab = [(4.55, .7), (6.95, .7), (7.0, 1.6), (6.75, 3.0), (6.5, 3.15), (4.55, 3.15)]; B.append(bevel(prism(cab, W), .1)); G += [pane((1.15, 6.98, 1.75), (-1.15, 6.98, 1.75), (-1.1, 6.77, 2.9), (1.1, 6.77, 2.9), .06, .04, 1)]
        for s in S: q = [(s * W / 2, 5.3, 1.8), (s * W / 2, 6.6, 1.8), (s * W / 2, 6.5, 2.75), (s * W / 2, 5.3, 2.75)]; G.append(pane(*(q if s > 0 else [q[1], q[0], q[3], q[2]]), .05, .02, s > 0))
        steel += [box(.9, 13.4, .3, (0, .1, .85)), box(2.5, .25, .4, (0, 6.95, .62)), box(.5, 1.0, .5, (.95, 3.6, .75)), tube((-1.05, 4.4, 1), (-1.05, 4.4, 3.5), .09, .09, 6)]; dark += [box(1.9, .05, .6, (0, 7.0, 1.2))]
        if t == 0:
            B.append(tris(prism([(-6.8, 1.1), (3.75, 1.1), (3.75, 4.1), (-6.8, 4.1)], 2.52))); steel += [box(.05, .08, 2.9, (s * 1.28, y, 2.6)) for s in S for y in (-6.7, -4.6, -2.5, -.4, 1.7, 3.7)] + [box(2.62, 10.6, .1, (0, -1.5, 1.12))]
            dark += [box(.03, 1.95, 1.7, (1.27, -1.45, 2.55)), box(.03, 1.3, 2.2, (-1.27, .65, 2.5)), box(2.2, .03, 2.7, (0, -6.81, 2.6))]; B.append(tris(box(.05, 1.2, 2.8, (1.55, -7.2, 2.6), -.5)))
        else:
            B.append(low(tube((0, -6.7, 2.3), (0, 3.7, 2.3), 1.2, 1.2, 12), 60)); steel += [tube((0, y, 2.3), (0, y + .12, 2.3), 1.25, 1.25, 12) for y in (-6.2, -2.9, .4, 3.1)] + [box(.6, 9, .06, (0, -1.5, 3.55))] + [tube((0, y, 3.45), (0, y, 3.75), .3, .3, 7) for y in (-4.5, -1.2, 2)] + [box(1.8, 9.6, .3, (0, -1.5, 1.12))]
    else:
        B.append(bevel(prism([(1.5, .8), (4.9, .8), (4.95, 1.75), (3.7, 1.95), (3.45, 2.75), (1.5, 2.75)], 2.3), .08)); G += [pane((1.05, 3.72, 2.0), (-1.05, 3.72, 2.0), (-1.0, 3.47, 2.65), (1.0, 3.47, 2.65), .05, .04, 1)]
        for s in S: q = [(s * 1.15, 2.2, 1.95), (s * 1.15, 3.3, 1.95), (s * 1.15, 3.2, 2.55), (s * 1.15, 2.2, 2.55)]; G.append(pane(*(q if s > 0 else [q[1], q[0], q[3], q[2]]), .04, .02))
        B.append(many([box(2.4, 4.7, .16, (0, -1.35, 1.25))] + [box(.1, 4.7, .6, (s * 1.18, -1.35, 1.6)) for s in S] + [box(2.4, .1, .6, (0, 1.0, 1.6)), box(2.4, .1, .6, (0, -3.72, 1.0))]))
        hoop = lambda y: [(-1.16, y, 1.8), (-1.14, y, 2.9), (-.7, y, 3.25), (.7, y, 3.25), (1.14, y, 2.9), (1.16, y, 1.8)]
        for y in (-3.6, -2.0, -.4, .95): H = hoop(y); steel += [tube(a, b, .035, .035, 3) for a, b in zip(H, H[1:])]
        bm = bmesh.new()
        for y0, y1, m in ((.98, -.42, 5), (-.42, -2.02, 4)):
            a, b = hoop(y0), hoop(y1); P = [[bm.verts.new(V3(p) * 1.0 + V3((0, 0, .04))) for p in a], [bm.verts.new(V3(p) + V3((0, 0, .04))) for p in b]]; [bm.faces.new((P[0][i], P[0][i + 1], P[1][i + 1], P[1][i])) for i in range(m)]
        out.append(('canvas', tris(bm))); steel += [box(.9, 8.4, .25, (0, .5, .95)), box(2.4, .2, .3, (0, 4.95, .85))]; dark += [box(1.5, .04, .6, (0, 4.96, 1.4))]
    return [('body', join2(B)), ('glass', many(G)), ('dark', many(dark)), ('steel', many(steel))] + out

def apc(): # eight-wheeled carrier, 3 x 2.6 x 7 m
    S = (-1, 1); hull = [bevel(prism([(-3.5, .75), (2.7, .7), (3.6, 1.25), (1.9, 1.95), (-3.3, 1.95), (-3.6, 1.4)], 2.7), .12), tris(frustum((-.95, .95, -1.1, .9), (-.65, .65, -.8, .55), 1.95, 2.55))]
    return [('body', join2(hull)), ('steel', many([tube((0, .6, 2.3), (0, 2.9, 2.42), .07, .06, 6), box(.5, .5, .1, (.3, -.3, 2.6))] + [box(.12, 5.6, .1, (s * 1.42, -.3, 1.35)) for s in S])), ('dark', many([box(.6, .06, .18, (s * .6, 2.55, 1.72)) for s in S] + [box(.02, .9, .7, (s * 1.36, -1.7, 1.55)) for s in S]))]

def tree(k, far=0): # 0: plane tree gone wild, 12 m; 1: slender poplar, 12 m; 2: a small many-stemmed tree, 6 m. Scaled by the placement
    T = [[((0, 0, 9.4), 2.7, (1.2, 1.1, .8)), ((2.4, .6, 7.7), 2.0, (1.15, 1.1, .75)), ((-2.2, .9, 8.0), 2.1, (1.1, 1.15, .75)), ((.4, -2.3, 7.5), 1.9, (1.1, 1.1, .75)), ((-.6, 1.6, 10.7), 1.6, (1, 1, .8))],
         [((0, 0, 6.2), 1.7, (1.05, 1, 1.5)), ((.3, .2, 9.2), 1.35, (1, 1, 1.5)), ((-.6, -.5, 4.3), 1.25, (1.05, 1, 1.1)), ((.8, .5, 7.5), 1.1, (1, 1, 1.2))],
         [((0, 0, 4.4), 1.6, (1.15, 1.1, .85)), ((1.3, .5, 3.4), 1.15, (1.1, 1, .8)), ((-1.1, .6, 3.6), 1.2, (1, 1.1, .8)), ((.1, -1.2, 3.2), 1.1, (1.1, 1, .75))]][k]
    H = [7.5, 6, 3.2][k]; r = [.42, .27, .16][k]
    if far: return [('bark', low(tube((0, 0, -.5), (0, 0, H), r, r * .5, 5), 14)), ('leaf', join2([mass(q, s, at, i + 3 + k * 9, 20) for i, (at, q, s) in enumerate(T[:4])]))]
    wood = [sweep([(0, 0, -.6), (.12 * r, 0, H * .3), (-.1, .1, H * .62), (0, 0, H)], [r * 1.35, r, r * .8, r * .5], 7)] + [tube((0, 0, H * (.45 + .08 * i)), V3(at) + V3((0, 0, -.5)), r * .42, r * .2, 5) for i, (at, q, s) in enumerate(T[1:])]
    if k == 0: wood += [sweep([(math.cos(a) * 1.3, math.sin(a) * 1.3, -.4), (math.cos(a) * .5, math.sin(a) * .5, .5), (0, 0, 1.6)], [.12, .2, .14], 5) for a in (.4, 2.2, 3.9, 5.2)] # its roots have lifted the pavement
    return [('bark', fuse(wood, [.15, .11, .07][k], [110, 60, 70][k])), ('leaf', tufts(join2([mass(q, s, at, i + 3 + k * 9, [46, 46, 34][k]) for i, (at, q, s) in enumerate(T)]), [46, 34, 26][k], [1.15, .8, .6][k]))]
def dead(): # bare trunk and branches, 9 m
    P = [sweep([(0, 0, -.5), (.1, 0, 2.4), (-.15, .1, 5), (.3, 0, 7.4), (.2, .2, 9)], [.38, .28, .2, .11, .03], 6)]
    for a, z, l in ((.4, 3.2, 2.6), (2.5, 4.2, 2.4), (4.4, 5.0, 2.0), (1.2, 6.0, 1.6), (5.6, 6.6, 1.3)): d = V3((math.cos(a), math.sin(a), .75)); p = V3((0, 0, z)); P += [sweep([p, p + d * l * .6, p + d * l + V3((0, 0, .5))], [.12, .08, .02], 4), sweep([p + d * l * .5, p + d * l * .5 + V3((-math.sin(a), math.cos(a), .9)) * l * .4], [.06, .015], 3)]
    return [('bark', many(P))]
def fallen(): # tree lying along X, 10 m from the root plate (-5) to the crown (+5): scaled to its footprint
    root = [sweep([(-4.6, 0, .7), (-4.9, math.cos(a) * .9, .8 + math.sin(a) * .9), (-5.0, math.cos(a) * 1.6, .85 + math.sin(a) * 1.5)], [.3, .16, .04], 4) for a in [i * .785 for i in range(8)]] + [tube((-5.1, 0, .8), (-4.5, 0, .8), 1.15, .9, 9)]
    wood = [sweep([(-4.7, 0, .8), (-1, .1, .85), (1.8, 0, 1.0), (4.0, .3, 1.5)], [.55, .45, .33, .14], 7), tube((1, 0, 1), (2.9, 1.5, 1.7), .2, .1, 5), tube((1.4, 0, 1), (3.1, -1.4, 1.9), .2, .1, 5), tube((.2, 0, 1), (.9, -.6, 2.7), .13, .04, 5)]
    leaf = [mass(q, s, at, i + 60, 34) for i, (at, q, s) in enumerate([((3.8, .2, 1.35), 1.35, (1.15, 1.1, .85)), ((2.7, 1.5, 1.2), 1.05, (1.2, 1, .8)), ((2.8, -1.4, 1.3), 1.1, (1.1, 1.05, .85)), ((1.6, .7, 1.7), .75, (1.1, 1, .7))])]
    return [('bark', join2([fuse(wood, .1, 110), low(join(root), 90)])), ('leaf', tufts(join2(leaf), 40, .7))]
def bush(n, seed=5): return [('leaf', tufts(join2([mass(q, s, at, seed + i, n, .34, 1.9) for i, (at, q, s) in enumerate([((0, 0, .45), .72, (1.1, 1.05, .95)), ((.55, -.35, .3), .5, (1, 1, .9)), ((-.5, .4, .28), .48, (1.1, 1, .85))])]), 34 if n > 20 else 0, .4))]
def ivy(k): # creeper in relief on a wall: 0 a broad sheet 4 x 5 m, 1 a narrow climber 2 x 6 m; the foot is thick, the head ragged
    r = random.Random(k + 11); L = []
    N = [(-1.3, .9, 1.0), (.2, .8, 1.15), (1.4, .9, .9), (-1.0, 2.3, 1.0), (.5, 2.4, 1.05), (1.5, 2.2, .7), (-.5, 3.7, .85), (.8, 3.7, .7), (-.2, 4.8, .5)] if k == 0 else [(-.2, .7, .9), (.3, 1.9, .75), (-.2, 3.0, .7), (.25, 4.1, .55), (-.05, 5.2, .45)]
    for i, (x, z, q) in enumerate(N): L.append(mass(q, (1.05, .34, 1.0), (x, -.02, z), i + 31 + k * 20, 13, .5, 1.5))
    bm = bmesh.new(); bm.from_mesh(join2(L).data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, .04, 0), plane_no=(0, 1, 0), clear_outer=True)
    return [('leaf', tufts(bake(obj(bm), ('TRIANGULATE', {})), 34 if k == 0 else 20, .55, 3 + k, -.9))]
def ivy_far(): # the sheet of creeper seen from afar: three flat masses
    bm = bmesh.new(); bm.from_mesh(join2([mass(q, (1.05, .2, 1.1), (x, 0, z), i + 31, 9, .4, 1.4) for i, (x, z, q) in enumerate([(-.7, 1.1, 1.3), (.9, 1.6, 1.2), (.1, 3.5, 1.2)])]).data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, .04, 0), plane_no=(0, 1, 0), clear_outer=True); return [('leaf', bake(obj(bm), ('TRIANGULATE', {})))]
def vine(): # a curtain of creeper hanging from y = 0, 3 m wide, 1 to 4 m long: strands with leaves on them
    r = random.Random(4); bm = bmesh.new()
    for i in range(9):
        x = -1.4 + i * .35 + r.uniform(-.1, .1); l = r.uniform(1.4, 4.0) * (1 - abs(i - 4) * .08); n = int(l / .55)
        for j in range(n):
            z = -j * .55 + .1; w = (.3 - .16 * j / n) * r.uniform(.8, 1.3); y = -.1 - r.uniform(0, .22); s = r.uniform(-.7, .7)
            a, b, c, d = (x - w, y, z), (x + w, y + s * .2, z - .06), (x + w * .4, y - .1, z - .62), (x - w * .5, y + .05, z - .55); q = [bm.verts.new(p) for p in (a, d, c, b)]; bm.faces.new(q[:3]); bm.faces.new((q[0], q[2], q[3]))
    return [('leaf', obj(bm))]
def grass(k): # tuft of tall grass gone to seed: k = 0 13 blades 0.8 m, 1 five blades; 2 a clump of reeds 2.3 m with its brown heads
    r = random.Random(k + 5); bm = bmesh.new(); H = []
    for i in range((13, 5, 16)[k]):
        a = r.uniform(0, 6.28); q = r.uniform(0, .28 if k < 2 else .5); h = r.uniform(.45, .95) if k < 2 else r.uniform(1.5, 2.5); l = r.uniform(.1, .45) * (1 if k < 2 else .9); w = .06 if k < 2 else .05; b = V3((math.cos(a) * q, math.sin(a) * q, -.05)); s = V3((-math.sin(a), math.cos(a), 0)) * w; d = V3((math.cos(a), math.sin(a), 0)) * l
        m = [bm.verts.new(b + d * .35 + s * e * .9 + V3((0, 0, h * .6))) for e in (-1, 1)]; g = [bm.verts.new(b + s * e) for e in (-1, 1)]; t = bm.verts.new(b + d + V3((0, 0, h))); bm.faces.new((g[0], g[1], m[1], m[0])) if k else None
        if k: bm.faces.new((m[0], m[1], t))
        else: bm.faces.new((g[0], g[1], t)); [bm.verts.remove(v) for v in m]
        if k == 2 and i % 4 == 0: H.append(tube(b + d + V3((0, 0, h - .3)), b + d + V3((0, 0, h + .05)), .045, .04, 5))
    return [('leaf', tris(bm))] + ([('bark', many(H))] if H else [])
def lily(): # a raft of water lilies 3 m across on the surface z = 0: notched pads, two flowers
    r = random.Random(8); bm = bmesh.new(); fl = []
    for i in range(9):
        a = i * 2.39996; q = .42 * math.sqrt(i) * 1.15; c = V3((math.cos(a) * q, math.sin(a) * q, .03 + .012 * (i % 3))); R = r.uniform(.28, .46); g = r.uniform(0, 6.28); m = bm.verts.new(c); P = [bm.verts.new(c + V3((math.cos(g + k * .95) * R, math.sin(g + k * .95) * R, .025))) for k in range(7)]; [bm.faces.new((m, P[k], P[k + 1])) for k in range(6)]
        if i in (2, 6): fl += [tube(c + V3((0, 0, .02)), c + V3((0, 0, .2)), .05, .17, 6), tube(c + V3((0, 0, .05)), c + V3((0, 0, .27)), .03, .09, 5)]
    return [('leaf', tris(bm)), ('flower', many(fl))]

def chunk(k): # rubble in pieces, about 1 m, centred at the foot: 0 a slab with its bars, 1 a lump of brickwork, 2 a beam broken across, 3 a pipe, 4 loose bricks
    r = random.Random(k + 20); bars = []
    if k == 0:
        P = [(-.95, -.6), (-.2, -.75), (.8, -.55), (1.0, .1), (.55, .7), (-.35, .6), (-1.0, .25)]; bm = bmesh.new(); q = [[bm.verts.new((x * (1 + .05 * s), y, z)) for x, y in P] for s, z in ((0, 0), (1, .26))]; bm.faces.new(list(reversed(q[0]))); bm.faces.new(q[1]); [bm.faces.new((q[0][i], q[0][(i + 1) % 7], q[1][(i + 1) % 7], q[1][i])) for i in range(7)]
        return [('concrete', tris(bm)), ('rust', many([sweep([(.8, y, .13), (1.3, y + .05, .16 + d), (1.65, y + .2 * d, .1 + 1.6 * d)], [.028, .028, .02], 3) for y, d in ((-.35, .1), (-.05, .22), (.25, -.02))]))]
    if k == 1: # courses broken in steps
        return [('brick', many([box(1.5 - .28 * i + r.uniform(-.1, .1), .62 - .06 * (i % 2), .24, (.1 * i * (1 if i % 2 else -1), r.uniform(-.03, .03), .12 + .24 * i)) for i in range(4)]))]
    if k == 2: return [('concrete', many([box(.42, 1.7, .5, (0, -.2, .25)), box(.42, .9, .5, (.12, 1.0, .2), .16)])), ('rust', many([sweep([(x, -1.0, z), (x * 1.2, -1.45, z + .08), (x * 2.4, -1.75, z - .1)], [.03, .03, .02], 3) for x in (-.13, .13) for z in (.12, .4)]))]
    if k == 3: return [('steel', many([tube((0, -1.3, .22), (0, .75, .22), .22, .22, 9), tube((0, .72, .22), (0, .86, .22), .3, .3, 9), tube((0, .86, .22), (.45, 1.3, .3), .2, .2, 9)]))]
    return [('brick', many([box(.24, .5, .16, (r.uniform(-.7, .7), r.uniform(-.7, .7), .07 + .13 * (i % 3 == 0)), r.uniform(0, 3)) for i in range(9)]))]
def heap(seed): # the body of a heap, 1 x 1 x 1, higher towards +Y: broken masses under dust
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=9, y_segments=6, size=.5); r = random.Random(seed)
    for v in bm.verts:
        u, w = v.co.x * 2, v.co.y * 2; e = max(0, 1 - max(abs(u) ** 3, 0)) * max(0, 1 - max(0, abs(w)) ** 4); v.co.z = max(-.05, (.3 + .7 * (w * .5 + .5) ** 1.2) * e * (.62 + .5 * noise.noise(v.co * 5 + V3((seed, 0, 0))) + r.uniform(-.1, .22)) - .02); v.co.x += r.uniform(-.03, .03) * (abs(u) < .95); v.co.y += r.uniform(-.04, .04) * (abs(w) < .95)
    return [('dust', tris(bm))]

def quad4(L, body, legs, head, tris_, vox): return fuse(body + legs + head, vox, tris_)
def deer(graze): # stag 1.35 m at the shoulder; or doe with her head down
    S = (-1, 1); B = [ball(.33, (1.75, .82, .95), (-.05, 0, 1.08)), ball(.27, (1.1, .85, 1.1), (.42, 0, 1.12)), ball(.28, (1, .85, 1), (-.5, 0, 1.1))]
    for x, d in ((.42, .05), (-.55, -.06)):
        for s in S: B += [tube((x, s * .13, 1.0), (x + d * s, s * .13, .52), .1, .05, 6), tube((x + d * s, s * .13, .54), (x + d * s * .4, s * .13, 0), .045, .04, 5)]
    n, h = ((.75, 0, .72), (1.0, 0, .3)) if graze else ((.72, 0, 1.5), (.86, 0, 1.78)); m = V3(h) + (V3((.2, 0, -.2)) if graze else V3((.3, 0, -.1))); B += [tube((.48, 0, 1.2), n, .19, .12, 7), tube(n, h, .12, .1, 7), tube(h, m, .1, .055, 6), tube((-.72, 0, 1.2), (-.85, 0, 1.05), .06, .03, 4)] + [tube(V3(h) + V3((-.02, s * .07, .05)), V3(h) + V3((-.08, s * .24, .14)), .05, .01, 4) for s in S]
    out = [('fur', fuse(B, .045, 170))]
    if not graze: out.append(('horn', many([t for s in S for t in (sweep([(.84, s * .06, 1.84), (.66, s * .26, 2.12), (.78, s * .4, 2.45)], [.025, .022, .01], 3), sweep([(.7, s * .22, 2.06), (.95, s * .3, 2.2)], [.018, .008], 3), sweep([(.68, s * .3, 2.2), (.5, s * .42, 2.4)], [.018, .008], 3))])))
    out.append(('pale', many([ball(.13, (.5, .9, 1.1), (-.76, 0, 1.12), sub=1)]))); return out
def fox(): # seated on a wreck, 0.75 m
    S = (-1, 1); B = [ball(.19, (1, .85, 1.15), (-.1, 0, .22)), ball(.14, (.9, .85, 1.4), (.06, 0, .4)), ball(.11, (1.05, 1, .9), (.13, 0, .66)), tube((.18, 0, .64), (.36, 0, .59), .065, .02, 6)] + [tube((.13, s * .07, .4), (.17, s * .07, 0), .045, .035, 5) for s in S] + [tube((.1, s * .06, .73), (.09, s * .09, .87), .045, .005, 4) for s in S] + [sweep([(-.22, .05, .08), (-.45, .2, .09), (-.4, .42, .1), (-.18, .5, .1)], [.05, .1, .1, .02], 6)]
    return [('fox', fuse(B, .026, 120)), ('pale', many([ball(.08, (.8, .9, 1.3), (.15, 0, .43), sub=1), ball(.07, (1, 1, 1), (-.16, .5, .1), sub=1)]))]
def zombie(): # 1.75 m, front towards +X, in mid-stride: arms held out, head fallen on one shoulder, a sleeve and a trouser leg torn. The game mirrors it at every step
    legs = [tube((0, .1, .92), (.24, .13, .52), .1, .08), tube((.24, .13, .54), (.2, .14, .06), .08, .06), tube((0, -.1, .92), (-.1, -.13, .5), .1, .08)]
    top = [ball(.2, (.85, 1.05, 1.1), (.05, 0, 1.28)), ball(.17, (.85, 1.05, .9), (0, 0, 1.03)), ball(.13, (.8, 1.7, .7), (.08, 0, 1.42)), tube((.1, .25, 1.42), (.38, .27, 1.36), .075, .065, 7), tube((.1, -.25, 1.4), (.24, -.28, 1.3), .075, .07, 7)]
    skin = [ball(.13, (1, .92, 1.15), (.17, .07, 1.62)), tube((.08, 0, 1.44), (.14, .04, 1.55), .055, .055), tube((.38, .27, 1.36), (.68, .2, 1.4), .05, .042, 7), ball(.065, (1.3, .8, .6), (.75, .2, 1.4)), tube((.24, -.28, 1.3), (.46, -.27, 1.16), .055, .048, 7), tube((.46, -.27, 1.16), (.74, -.2, 1.24), .048, .04, 7), ball(.065, (1.3, .8, .6), (.8, -.2, 1.25)), tube((-.1, -.13, .52), (-.32, -.15, .1), .06, .05, 7)]
    return light([('pantalon', fuse(legs, .03, 90)), ('chemise', fuse(top, .03, 130)), ('peau', fuse(skin, .026, 170)), ('noir', obj(join([box(.27, .11, .09, (.24, .145, .045)), ball(.12, (1, 1, .55), (.13, .07, 1.72), sub=1), box(.03, .04, .03, (.3, .02, 1.65)), box(.03, .04, .03, (.3, .12, 1.65))])))], .5)
def light(parts, k): return [(z, bake(o, ('DECIMATE', dict(ratio=k))) if len(o.data.polygons) > 40 else o) for z, o in parts]
SETS = {'wheel': wheel_flat(), 'car0': car(0), 'car1': car(1), 'car2': car(2), 'car3': car(3), 'bus': bus(), 'tram0': tram(0), 'tram1': tram(1), 'lorry0': lorry(0), 'lorry1': lorry(1), 'lorry2': lorry(2), 'apc': apc(),
        'tree0': tree(0), 'tree1': tree(1), 'tree2': tree(2), 'treeFar0': tree(0, 1), 'treeFar1': tree(1, 1), 'treeFar2': tree(2, 1), 'dead': dead(), 'fallen': fallen(), 'bush': bush(30), 'bushFar': bush(12), 'ivy0': ivy(0), 'ivy1': ivy(1), 'ivyFar': ivy_far(), 'vine': vine(), 'grass0': grass(0), 'grass1': grass(1), 'reeds': grass(2), 'lily': lily(),
        'chunk0': chunk(0), 'chunk1': chunk(1), 'chunk2': chunk(2), 'chunk3': chunk(3), 'chunk4': chunk(4), 'rockheap0': heap(1), 'rockheap1': heap(5), 'stag': deer(0), 'doe': deer(1), 'fox': fox(), 'person0': light(person(0), .45), 'person1': light(person(1), .45), 'person2': light(person(2), .45), 'zombie': zombie()}
export(SETS, 'autoroute')
