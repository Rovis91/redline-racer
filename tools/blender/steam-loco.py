# The playable tank engine of "steam" (Indian Steam): engine without wheels, driving wheel, side rod, driver.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/steam-loco.py -- src/maps/steam/shapes-steam-loco-blender.js
# Metres, front towards +X, z up, y to the left (-Z in the game), origin on the ground at the middle. Written 10 times too big, so that the centimetre of the export becomes a millimetre: shapes-steam-loco.js divides by 10.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

TAU = math.tau; DECK = .9; ROOF = .96, 2.3, 2.6 # half-width, eaves, crown
class Kit: # gathers volumes by zone
    def __init__(k): k.z = {}
    def __call__(k, zone, *L):
        for b in L:
            if isinstance(b, (list, tuple)): k(zone, *b)
            else: k.z.setdefault(zone, []).append(b)
    def out(k): return big([(z, obj(join(L))) for z, L in k.z.items()])
def big(parts):
    for _, o in parts:
        for v in o.data.vertices: v.co *= 10
    return parts
def bx(x0, x1, y0, y1, z0, z1, c=0): # a box between two corners; c: its edges cut
    bm = box(abs(x1 - x0), abs(y1 - y0), z1 - z0, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    if c: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=c, segments=1, affect='EDGES')
    return bm
def turned(P, n, at, axis, turn=0): # a lathe laid along x or y: profile [(radius, distance along the axis), ...], ascending for an outer skin
    bm = lathe(P, n, turn=turn)
    for v in bm.verts: a, b, c = v.co; v.co = Vector((c, a, b) if axis == 'x' else (b, c, a)) + Vector(at)
    return bm
def oval(u, z, a, b, n=10): return [(u + math.cos(i / n * TAU) * a, z + math.sin(i / n * TAU) * b) for i in range(n)]
def at(plane, p, u, z): return (p, u, z) if plane == 'x' else (u, p, z)
def sheet(plane, p0, p1, outline, holes=()): # a plate across x or y, pierced
    bm = bmesh.new(); E = []
    for loop in (outline, *holes): V = [bm.verts.new(at(plane, p0, *q)) for q in loop]; E += [bm.edges.new((a, b)) for a, b in zip(V, V[1:] + V[:1])]
    bmesh.ops.triangle_fill(bm, edges=E, use_beauty=True); r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in r['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co['xy'.index(plane)] = p1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def band(plane, p, out, A, B): # a flat ribbon between two loops, facing `out` (1 or -1) along the axis
    bm = bmesh.new(); A, B = [[bm.verts.new(at(plane, p, *q)) for q in L] for L in (A, B)]; n = len(A)
    for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    bm.normal_update(); wrong = [f for f in bm.faces if f.normal['xy'.index(plane)] * out < 0]; bmesh.ops.reverse_faces(bm, faces=wrong); return bm
def line(plane, p, out, u0, u1, z0, z1, w=.028, c=.07): # the brass line of a panel, its corners cut
    f = lambda e, k: [(u0 + e + k, z0 + e), (u1 - e - k, z0 + e), (u1 - e, z0 + e + k), (u1 - e, z1 - e - k), (u1 - e - k, z1 - e), (u0 + e + k, z1 - e), (u0 + e, z1 - e - k), (u0 + e, z0 + e + k)]
    return band(plane, p + out * .012, out, f(0, c), f(w, c * .85))
def rivets(d, pts, r=.022): # four-sided studs looking towards d
    q = Vector((0, 0, 1)).rotation_difference(Vector(d)); L = []
    for p in pts:
        bm = bmesh.new(); B = [bm.verts.new(q @ Vector((math.cos(i * TAU / 4) * r, math.sin(i * TAU / 4) * r, 0)) + Vector(p)) for i in range(4)]; t = bm.verts.new(q @ Vector((0, 0, r * .8)) + Vector(p)); [bm.faces.new((B[i], B[(i + 1) % 4], t)) for i in range(4)]; L.append(bm)
    return L
def bare(a, b, r0, r1, n=4): # a thin bar without its two ends
    bm = tube(a, b, r0, r1, n); bm.normal_update(); d = (Vector(b) - Vector(a)).normalized(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.normal.dot(d)) > .9], context='FACES_ONLY'); return bm
def rod(P, r, n=4): return [bare(a, b, r, r, n) for a, b in zip(P, P[1:])]
def spread(a, b, n): return [a + (b - a) * i / (n - 1) for i in range(n)]
def crown(u): w, e, c = ROOF; R = (w * w + (c - e) ** 2) / 2 / (c - e); return c - R + math.sqrt(R * R - u * u)

def loco(far=0):
    K = Kit(); n = 8 if far else 14; Y = 1.38; S = (1, -1); near = not far
    # frame, deck, beams
    K('dark', bx(-2.06, 2.06, -.66, .66, .34, .86)); K('paintBlack', bx(-2.08, 2.08, -.92, .92, .856, DECK))
    for s in S: K('paintRed', bx(s * 2.08, s * 2.16, -.93, .93, .46, .9, 0 if far or s > 0 else .018))
    for s in S:
        for y in S:
            K('iron', tube((s * 2.15, y * .6, .68), (s * 2.29, y * .6, .68), .09, .065, 8 if near else 5)); P = [(.09, 0), (.155, .02), (.155, .05), (0, .07)]; K('steel', turned(P if s > 0 else [(r, -x) for r, x in P[::-1]], 9 if near else 5, (s * 2.27, y * .6, .68), 'x'))
        if near and s < 0: # hook, link and studs of the rear beam only
            K('iron', bx(s * 2.15, s * 2.18, -.14, .14, .58, .78)); K('steel', rod([(s * 2.17, 0, .7), (s * 2.27, 0, .71), (s * 2.33, 0, .65), (s * 2.29, 0, .58), (s * 2.24, 0, .6)], .026)); K('steel', [rod([(s * 2.25, y * .045, .64), (s * 2.25, y * .045, .44), (s * 2.25, 0, .4)], .018) for y in S])
            K('paintRed', rivets((s, 0, 0), [(s * 2.158, y * u, z) for y in S for u in (.3, .86) for z in (.54, .82)]))
    # boiler, smokebox and its door, bands
    K('paintBlack', turned([(0, -.66), (.44, -.66), (.44, 1.42)], n, (0, 0, Y), 'x')); K('iron', turned([(.44, 1.4), (.475, 1.4), (.475, 1.93), (.445, 1.96), (.36, 1.96)], n, (0, 0, Y), 'x'), bx(1.44, 1.92, -.34, .34, .88, 1.05))
    K('paintBlack', turned([(.37, 1.95), (.36, 1.985), (.2, 2.035), (0, 2.045)], n, (0, 0, Y), 'x'))
    if near:
        K('brass', [turned([(.44, x - .03), (.466, x), (.44, x + .03)], n, (0, 0, Y), 'x') for x in (.28, 1.37)])
        K('steel', turned([(.05, 2.03), (.05, 2.07), (0, 2.08)], 6, (0, 0, Y), 'x'), rod([(2.07, -.13, Y - .1), (2.07, .13, Y + .1)], .02))
        ring = [a / 8 * math.pi for a in range(9)]
        K('iron', [rivets((0, math.cos(a), math.sin(a)), [(1.45, math.cos(a) * .473, Y + math.sin(a) * .473)]) for a in ring])
    # chimney, dome, valves
    K('paintBlack', lathe([(.25, 1.78), (.16, 1.92), (.135, 2.15), (.155, 2.36), (.24, 2.5)], 10 if near else 7, (1.68, 0, 0))); K('iron', lathe([(.24, 2.5), (.25, 2.57), (.21, 2.62), (.15, 2.5), (0, 2.5)], 10 if near else 7, (1.68, 0, 0)))
    K('brass', lathe([(.25, 1.76), (.2, 1.84), (.2, 2.0), (.15, 2.12), (0, 2.18)], 12 if near else 6, (.72, 0, 0)))
    if near: K('brass', lathe([(.13, 1.78), (.13, 1.9), (0, 1.92)], 7, (-.02, 0, 0)), [lathe([(.04, 1.9), (.032, 2.1), (.06, 2.13), (.03, 2.19), (0, 2.28)], 5, (-.02, s * .065, 0)) for s in S])
    # cylinders
    for s in S:
        y = s * .79; P = [(0, 1.48), (.17, 1.48), (.17, 1.98), (0, 2.0)]; K('paintGreen', turned(P, 10 if near else 6, (0, y, .6), 'x')); K('paintBlack', bx(1.52, 1.95, s * .64, s * .93, .6, .86))
        if near: K('steel', turned([(.125, 1.985), (0, 2.02)], 8, (0, y, .6), 'x')); K('brass', [rod([(x, y, .45), (x, y, .37)], .022) for x in (1.56, 1.9)])
    # side tanks with their line, fillers
    for s in S:
        K('paintGreen', bx(-.62, 1.15, s * .4, s * .93, DECK, 1.52, .03 if near else 0)); K('brass', line('y', s * .93, s, -.5, 1.06, .985, 1.44, .028 if near else .045))
        if near: K('iron', lathe([(.1, 1.51), (.1, 1.56), (0, 1.585)], 7, (.85, s * .7, 0))); K('brass', rod([(-.6, s * .47, 1.7), (1.44, s * .47, 1.7)], .017), [rod([(x, s * .4, 1.65), (x, s * .47, 1.7)], .02) for x in (.5, 1.4)]); K('paintGreen', rivets((0, s, 0), [(x, s * .93, z) for x in (-.555, 1.105) for z in (1.0, 1.21, 1.42)]))
    # cab: front plate and sides pierced by ovals, header, posts, curved roof
    eye = [oval(s * .56, 2.02, .16, .2) for s in S]; U = spread(-.86, .86, 9)
    K('paintGreen', sheet('x', -.6, -.64, [(-.86, DECK)] + [(.86, DECK)] + [(u, crown(u) - .05) for u in U[::-1]], [] if far else eye))
    if far: K('window', [band('x', x, d, [(u, z) for u, z in oval(s * .56, 2.02, .16, .2, 6)], [(s * .56, 2.02)] * 6) for s in S for x, d in ((-.65, -1), (-.59, 1))])
    for s in S:
        K('paintGreen', sheet('y', s * .84, s * .88, [(-1.02, DECK), (-.6, DECK), (-.6, 2.31), (-1.02, 2.31)], [oval(-.81, 1.98, .105, .19)]) if near else bx(-1.02, -.6, s * .84, s * .88, DECK, 2.31))
        K('paintGreen', bx(-1.92, -1.02, s * .84, s * .88, 2.21, 2.31)); K('paintBlack', [bx(x - .03, x + .03, s * .82, s * .88, 1.5, 2.24) for x in (-1.59, -1.89)])
        if near:
            K('brass', band('y', s * .892, s, oval(-.81, 1.98, .14, .225), oval(-.81, 1.98, .105, .19)), band('x', -.652, -1, oval(s * .56, 2.02, .195, .235), oval(s * .56, 2.02, .16, .2)), line('y', s * .88, s, -.98, -.65, .985, 1.68, .025, .05), rod([(-1.0, s * .9, 1.0), (-1.0, s * .9, 1.75)], .02), rod([(-1.57, s * .9, 1.0), (-1.57, s * .9, 1.5)], .02))
    W = ROOF[0]; R = spread(-W, W, 9 if near else 5); arch = lambda a, b: [(u, crown(u) + b) for u in R] + [(u, crown(u) + a) for u in R[::-1]]
    K('iron', sheet('x', -1.98, -.48, arch(-.045, 0)))
    if near: K('paintBlack', sheet('x', -1.995, -1.945, arch(-.075, .018)), bx(-1.32, -1.0, -.2, .2, 2.58, 2.625))
    # inside the cab: fire door, gauges, regulator
    if near: K('iron', bx(-.7, -.65, -.17, .17, 1.05, 1.32)); K('brass', [turned([(0, -.7), (.075, -.69)], 7, (0, y, 1.62), 'x') for y in (-.2, .2)], rod([(-.66, 0, 1.5), (-.75, 0, 1.5), (-.76, -.14, 1.73)], .02)); K('paintRed', ball(.035, (1, 1, 1), (-.76, -.14, 1.75), 0, 1, 0, 1)); K('plank', bx(-1.54, -.66, -.83, .83, DECK, .912))
    # bunker, coal, plate, rear lamps
    K('paintGreen', bx(-2.08, -1.55, -.88, .88, DECK, 1.5, .03 if near else 0)); K('paintBlack', bx(-2.1, -2.03, -.9, .9, 1.48, 1.56), bx(-1.6, -1.53, -.9, .9, 1.48, 1.56), [bx(-2.03, -1.6, s * .83, s * .9, 1.48, 1.56) for s in S])
    K('brass', line('x', -2.08, -1, -.77, .77, .985, 1.42, .03 if near else .045), [line('y', s * .88, s, -2.02, -1.61, .985, 1.42, .025, .05) for s in S] if near else [])
    heap = bake(obj(ball(1, (.27, .8, .22), (-1.815, 0, 1.55), .3, 3.5, 3)), ('DECIMATE', dict(ratio=.2 if near else .06))); bm = bmesh.new(); bm.from_mesh(heap.data); K('coal', bm)
    if near:
        rnd = random.Random(4); K('coal', [ball(rnd.uniform(.08, .12), (1, 1.2, .8), (-1.815 + rnd.uniform(-.17, .17), y, 1.74 - abs(y) * .2), .5, 6, i, 1) for i, y in enumerate(spread(-.64, .64, 7))])
        K('brass', band('x', -2.093, -1, oval(0, 1.2, .21, .125), oval(0, 1.2, .17, .088))); K('paintRed', band('x', -2.092, -1, oval(0, 1.2, .17, .088), [(0, 1.2)] * 10))
        K('paintGreen', rivets((-1, 0, 0), [(-2.08, s * .82, z) for s in S for z in (.96, 1.12, 1.28, 1.44)]))
        for s in S: # steps, front lamps
            K('iron', [bx(x - .02, x + .02, s * .86, s * .9, .3, .86) for x in (-2.03, -1.8)], [bx(-2.05, -1.78, s * .74, s * .95, z, z + .035) for z in (.3, .56)])
    for s in S:
        for x, y, z, d, lens in ((-2.0, .73, 1.56, -1, 'paintRed'), (1.97, .66, DECK, 1, 'glass')):
            r = .075 if d < 0 else .095; K('brass', lathe([(r, z), (r, z + 2.1 * r), (0, z + 2.9 * r)], 7 if near else 4, (x, s * y, 0), TAU / 16)); P = [(r * .8, r * .7), (r * .75, r * 1.15), (0, r * 1.15)]
            K(lens, turned(P if d > 0 else [(a, -b) for a, b in P[::-1]], 7 if near else 5, (x, s * y, z + 1.1 * r), 'x'))
    return K.out()

def wheel_red(far=0): # axis along y, the crank side towards -y (+Z in the game), the crank pin at +x
    K = Kit(); n = 9 if far else 14; R = .42; h = .05
    K('steel', turned([(.365, -h), (R, -h), (R, h), (.365, h)], n, (0, 0, 0), 'y')); K('paintRed', turned([(.37, .042), (.3, .035), (.3, -.035), (.37, -.042)], n, (0, 0, 0), 'y') if not far else turned([(.37, .04), (.29, .04), (.29, -.04), (.37, -.04)], n, (0, 0, 0), 'y'))
    for i in range(5 if far else 8): a = (i + .5) / (5 if far else 8) * TAU; K('paintRed', bare((math.cos(a) * .07, 0, math.sin(a) * .07), (math.cos(a) * .32, 0, math.sin(a) * .32), .038, .03, 4 if not far else 3))
    K('paintRed', turned([(0, -.06), (.1, -.06), (.1, .05), (0, .05)], 8 if not far else 5, (0, 0, 0), 'y')) # hub
    A = [math.pi + t for t in spread(-.75, .75, 5 if not far else 3)]; K('paintRed', prism([(math.cos(a) * .35, math.sin(a) * .35) for a in A] + [(math.cos(a) * .21, math.sin(a) * .21) for a in A[::-1]], -.056, .03)) # counterweight
    if not far: K('paintRed', prism([(-.02, -.075), (.17, -.062), (.225, 0), (.17, .062), (-.02, .075)], -.075, -.02)); K('steel', turned([(0, -.13), (.036, -.13), (.036, -.07)], 6, (.17, 0, 0), 'y'), turned([(0, -.085), (.045, -.085), (.045, -.055)], 6, (0, 0, 0), 'y'))
    return K.out()
def side_rod(): # its three bushes on the crank pins
    K = Kit(); K('steel', [turned([(0, -.036), (.055, -.036), (.078, -.02), (.078, .024), (0, .024)], 8, (x, 0, 0), 'y') for x in (-1.15, 0, 1.15)], [bx(x + .05, x + 1.1, -.02, .016, -.04, .04) for x in (-1.15, 0)]); K('brass', [turned([(0, -.046), (.03, -.034)], 6, (x, 0, 0), 'y') for x in (-1.15, 0, 1.15)]); return K.out()
def driver(): # 1.54 m with the turban (the engine is two thirds of the real one): left hand on the regulator, right hand on the edge of the cab side
    k = .84; limb = lambda P, n=7: [tube(a, b, ra, rb, n) for (a, ra), (b, rb) in zip(P, P[1:])]
    legs = [t for s in (1, -1) for t in limb([((-.02, s * .09, .9), .125), ((.03 if s > 0 else -.02, s * .12, .5), .1), ((.06 if s > 0 else -.06, s * .13, .07), .07)])] + [ball(.15, (.85, 1.15, .75), (-.02, 0, .93))]
    vest = [ball(.2, (.78, 1.02, 1.1), (0, 0, 1.24)), ball(.17, (.85, 1.05, 1), (-.01, 0, 1.04)), ball(.14, (.78, 1.55, .6), (.01, 0, 1.4))]
    arms = limb([((.01, .22, 1.42), .078), ((.14, .31, 1.18), .066), ((.34, .22, 1.06), .05)]) + limb([((.01, -.22, 1.42), .078), ((-.03, -.42, 1.2), .066), ((.1, -.58, 1.12), .05)])
    skin = limb([((.32, .23, 1.065), .04), ((.41, .175, 1.04), .038)]) + [ball(.05, (1.1, .9, .9), (.43, .165, 1.04)), ball(.05, (1, 1, 1), (.14, -.62, 1.11))] + limb([((.09, -.57, 1.12), .04), ((.14, -.62, 1.11), .038)]) + [tube((0, 0, 1.42), (.02, 0, 1.52), .064, .06, 7), ball(.112, (1, .9, 1.15), (.035, 0, 1.59)), ball(.026, (1.1, .8, 1.2), (.148, 0, 1.585))]
    parts = [('iron', fuse(legs, .03, 90)), ('woodDark', fuse(vest, .03, 90)), ('skinTone', fuse(skin, .022, 130)), ('dark', obj(join([box(.26, .1, .09, ((.1 if s > 0 else -.02), s * .13, .045)) for s in (1, -1)] + [ball(.085, (.95, .95, .85), (.075, 0, 1.515), 0, 1, 0, 1)]))), # shoes, short beard
        ('clothWhite', fuse(arms, .028, 110))]
    wraps = []
    for i, (r, z, tilt) in enumerate(((.132, 1.655, .16), (.146, 1.7, -.13), (.126, 1.75, .1))): # three turns of cloth, each leaning its own way
        bm = lathe([(r * .86, -.038), (r, 0), (r * .84, .038)], 9, turn=i)
        for v in bm.verts: a, b, c = v.co; v.co = Vector((a * 1.08 + .02, b * .95, c + z + a * .16 + b * tilt))
        wraps.append(bm)
    parts.append(('clothOchre', obj(join(wraps + [ball(.075, (1.1, 1, .7), (.015, 0, 1.78), 0, 1, 0, 1)]))))
    for _, o in parts:
        for v in o.data.vertices: v.co *= k
    return big(parts)


export({'engine': loco(), 'engineFar': loco(1), 'wheel': wheel_red(), 'wheelFar': wheel_red(1), 'rod': side_rod(), 'driver': driver()}, 'steam_loco')
