# Indian Steam, the festive pieces: the two elephants and the tea picker, sculpted. The buildings, arches, signals and ropeway are in code (src/maps/steam/shapes-steam-fete.js).
# blender --background --factory-startup --python-exit-code 1 --python tools/blender/steam-fete.py -- src/maps/steam/shapes-steam-fete-blender.js
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

tri = lambda bm: bake(obj(bm), ('TRIANGULATE', {}))
def path(P, R, n=8): return [tube(a, b, r, s, n) for a, b, r, s in zip(P, P[1:], R, R[1:])] + [ball(r, (1, 1, 1), p, sub=1) for p, r in zip(P[1:-1], R[1:-1])]
def hose(P, r, n=4, closed=False): # an open tube along points: garlands, tusks, tail; r = one radius or one per point
    bm = bmesh.new(); P = [Vector(p) for p in P]; k = len(P); R = []
    for i, p in enumerate(P):
        d = (P[(i + 1) % k] - P[i - 1] if closed else P[min(i + 1, k - 1)] - P[max(i - 1, 0)]).normalized(); s = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); t = s.cross(d)
        q = r[i] if isinstance(r, (list, tuple)) else r; R.append([bm.verts.new(p + (s * math.cos(a) + t * math.sin(a)) * q) for a in (j / n * math.tau for j in range(n))])
    for a, b in list(zip(R, R[1:])) + ([(R[-1], R[0])] if closed else []): [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def sheet(grid, zone, inside): # rows of points as one sheet per zone, turned away from `inside`; zone(row, column) names each cell
    B = {}
    for j in range(len(grid) - 1):
        for i in range(len(grid[0]) - 1):
            bm = B.setdefault(zone(j, i), bmesh.new()); f = bm.faces.new([bm.verts.new(p) for p in (grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i])]); f.normal_update()
            if f.normal.dot(f.calc_center_median() - Vector(inside)) < 0: f.normal_flip()
    return [(z, tri(bm)) for z, bm in B.items()]

def elephant(k): # front +X, the back 3.4 m high; the Asian one: two domes on the head, an arched back, small ears. k 0 trunk raised, under a howdah; k 1 trunk down, mahout and garlands
    body = [ball(1, (1.5, .94, .98), (-.3, 0, 2.38)), ball(1, (.8, .84, .95), (.7, 0, 2.3)), ball(1, (.72, .84, .95), (-1.2, 0, 2.15)), ball(1, (.6, .55, .62), (1.25, 0, 2.75))]
    for s in (-1, 1): body += [*path([(.78, s * .46, 2.1), (.86, s * .5, 1.05), (.8, s * .5, 0)], [.42, .3, .33], 9), *path([(-1.3, s * .46, 2.0), (-1.12, s * .5, 1.05), (-1.34, s * .5, 0)], [.52, .3, .32], 9)]
    head = [ball(.62, (.95, .86, 1.05), (1.85, 0, 2.95)), ball(.42, (.95, .85, .95), (1.72, .23, 3.42)), ball(.42, (.95, .85, .95), (1.72, -.23, 3.42)), ball(.42, (1, .95, 1), (1.95, 0, 2.5))]
    P, R = ([(2.2, 0, 2.7), (2.62, 0, 2.2), (3.0, 0, 2.0), (3.38, 0, 2.3), (3.5, 0, 2.85), (3.36, 0, 3.4), (3.6, 0, 3.75)], [.4, .31, .26, .22, .18, .15, .14]) if k == 0 else ([(2.2, 0, 2.7), (2.55, 0, 2.15), (2.62, 0, 1.5), (2.52, 0, .9), (2.66, 0, .5), (3.0, 0, .42)], [.4, .31, .25, .2, .16, .13])
    skin = fuse(body + head + path(P, R, 9), .075, 340 - 76 * k); skin.data.calc_loop_triangles(); bvh = BVHTree.FromPolygons([v.co for v in skin.data.vertices], [t.vertices for t in skin.data.loop_triangles])
    def on(frm, d, off=.06): # the point of the skin met from `frm` along d, a little above it
        d = Vector(d).normalized(); p = bvh.ray_cast(Vector(frm), d)[0]; return p - d * off if p else None
    out = [('steel', skin)]
    for s in (-1, 1): # ears, tusks, eyes
        ear = prism([(.1, .12), (-.3, .2), (-.62, .06), (-.76, -.3), (-.6, -.72), (-.3, -1.0), (-.08, -.6)], -.035, .035); a = s * -.55
        for v in ear.verts: x, y, z = v.co; v.co = Vector((1.62 + x * math.cos(a) - y * math.sin(a), s * .5 + x * math.sin(a) + y * math.cos(a), 3.1 + z))
        eye = on((2.35, s * 2, 2.92), (0, -s, 0), 0) or Vector((2.2, s * .4, 2.92))
        out += [('ear', tri(ear)), ('cream', tri(hose([(2.12, s * .3, 2.42), (2.62, s * .42, 2.05), (3.1, s * .4, 2.12)], [.12, .1, .03], 5))), ('dark', tri(box(.1, .05, .08, eye)))]
    out += [('dark', tri(hose([(-1.98, 0, 2.5), (-2.16, 0, 1.9), (-2.1, 0, 1.25)], [.07, .05, .12], 3)))] + [('gold', tri(join([hose([(x, y, .3), (x, y, .5)], .4, 6) for x in (.82, -1.24) for y in (-.5, .5)])))]
    X = [-1.5, -1.36, -.85, -.25, .35, .76, .9]; rows = [] # the great cloth: on the back by rays towards the spine, then straight down from the widest point
    half = []
    for s in (-1, 1):
        A = [[on((x, s * 3 * math.sin(a), 2.4 + 3 * math.cos(a)), (0, -s * math.sin(a), -math.cos(a)), .16 if a < 1 else .1) for x in X] for a in (0, .55, 1.05, 1.5)]
        w = [max(abs(r[i].y) for r in A) for i in range(len(X))]; half.append(A[1:] + [[Vector((x, s * (w[i] + o), z)) for i, x in enumerate(X)] for o, z in ((.05, 1.62), (.09, 1.42))]); spine = A[0]
    main, band = ('clothRed', 'clothPink') if k == 0 else ('clothPink', 'clothRed')
    out += sheet(half[0][::-1] + [spine] + half[1], lambda j, i: 'gold' if j in (0, 9) or i in (0, 5) else band if j in (1, 8) else main, (0, 0, 2.2))
    for s in (-1, 1): # a gold flower on each flank, tassels under the hem
        c = half[(s + 1) // 2][3][3]; y = max(abs(r[3].y) for r in half[(s + 1) // 2][:4]) + .04
        for r, z, o, n in ((.36, 'gold', 0, 8), (.18, main if k else band, .03, 4)): bm = bmesh.new(); f = bm.faces.new([bm.verts.new((-.25 + r * math.cos(a), s * (y + o), 2.0 + r * math.sin(a))) for a in (i / n * math.tau for i in range(n))]); f.normal_update(); (f.normal.y * s < 0) and f.normal_flip(); out.append((z, tri(bm)))
    G = [[on((5, y * w, z), (-1, 0, 0), .05) or Vector((2.2, y * w, z)) for y in (-1, -.62, 0, .62, 1)] for w, z in ((.2, 3.66), (.42, 3.4), (.36, 3.05), (.2, 2.78))] # the painted forehead: a shield, gold round it
    if k == 0: G = G[:3] + [[on((2.9, y * .2, 2.98), (-1, 0, -.35), .05) or Vector((2.3, y * .2, 2.8)) for y in (-1, -.62, 0, .62, 1)]] # in front of the raised trunk the rays start behind it
    if k == 0: G = [[on((2.95, p.y, p.z), (-1, 0, 0), .05) or p for p in r] for r in G[:3]] + G[3:]
    out += sheet(G, lambda j, i: 'gold' if i in (0, 3) else 'clothPink' if j != 1 else 'white', (1.5, 0, 3))
    for t in (1, 2): a, b = Vector(P[t]), Vector(P[t + 1]); m, d = a.lerp(b, .5), (b - a).normalized(); r = (R[t] + R[t + 1]) / 2 + .05; out.append((('gold', 'clothPink')[t - 1], tri(hose([m - d * .07, m + d * .07], r, 6)))) # painted rings on the trunk
    if k == 1:
        c = Vector((1.18, 0, 2.55)); ring = [on(c + d * 3, -d, .1) for d in (Vector((.42 * -math.cos(a) , math.sin(a), math.cos(a))).normalized() for a in (i / 10 * math.tau for i in range(10)))]
        out.append(('marigold', tri(hose([p for p in ring if p], .17, 3, True))))
        for s in (-1, 1): # a string of flowers in two loops along the flank
            y = max(abs(p.y) for p in half[(s + 1) // 2][3]) + .12; out.append(('marigold', tri(hose([(x, s * y, z) for x, z in ((-1.35, 1.72), (-1.05, 1.36), (-.6, 1.36), (-.3, 1.7), (0, 1.36), (.45, 1.36), (.75, 1.72))], .1, 3))))
        z = 3.32; x = .98 # the mahout, astride the neck
        out += [('clothWhite', fuse([ball(.24, (.8, 1.05, 1.3), (x, 0, z + .38), sub=2), ball(.15, (.8, 1.7, .7), (x, 0, z + .58), sub=2)] + [t for s in (-1, 1) for t in (tube((x, s * .12, z + .14), (x + .42, s * .52, z - .02), .13, .11, 6), tube((x, s * .24, z + .6), (x + .2, s * .33, z + .32), .08, .07, 6))], .05, 70)),
            ('skinTone', fuse([ball(.15, (1, .9, 1.15), (x + .03, 0, z + .88), sub=2)] + [tube((x + .2, s * .33, z + .32), (x + .48, s * .14, z + .28), .06, .05, 5) for s in (-1, 1)], .045, 36)), ('clothRed', tri(lathe([(.13, 0), (.22, .1), (.14, .24), (0, .27)], 6, (x, 0, z + .94))))]
    return out

def picker(): # bent a little over the bush, the basket on her back; the umbrella is in code, its handle in the left hand at (.2, 1.12, -.24)
    sari = fuse([lathe([(0, 0), (.33, 0), (.28, .4), (.18, .98), (0, .98)], 8)], .05, 24); torso = fuse([ball(.21, (.8, 1.05, 1.25), (.03, 0, 1.14), sub=2), ball(.14, (.8, 1.5, .7), (.06, 0, 1.33), sub=2), tube((.06, .2, 1.33), (.14, .3, 1.1), .08, .07, 6), tube((.06, -.2, 1.33), (.22, -.27, 1.12), .08, .07, 6)], .045, 44)
    skin = fuse([ball(.125, (1, .88, 1.12), (.13, 0, 1.54), sub=2), tube((.14, .3, 1.1), (.2, .24, 1.14), .06, .06, 5), tube((.22, -.27, 1.12), (.5, -.12, .98), .06, .05, 5)], .04, 34)
    veil = tri(lathe([(.2, -.2), (.17, .06), (.09, .17), (0, .19)], 6, (.05, 0, 1.54)))
    return [('clothRed', sari), ('clothWhite', torso), ('skinTone', skin), ('clothOchre', veil), ('jute', tri(lathe([(.15, .72), (.28, 1.42)], 7, (-.33, 0, 0)))), ('tea', tri(lathe([(.28, 1.42), (.17, 1.55), (0, 1.6)], 7, (-.33, 0, 0))))]
export({'elephant0': elephant(0), 'elephant1': elephant(1), 'picker': picker()}, 'steam_fete')
