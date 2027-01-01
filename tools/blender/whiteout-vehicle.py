# The skier of "whiteout", in the parts that src/maps/whiteout/shapes-whiteout-vehicle.js poses: run from the root of the repository
#   blender -b --factory-startup --python-exit-code 1 -P tools/blender/whiteout-vehicle.py -- src/maps/whiteout/shapes-whiteout-vehicle-blender.js
# Metres, front towards +X, left and right alike. Origin of a part: the joint it turns round; limbs and pole hang down from it. Lengths shared with the game: thigh .44, shin .40, upper arm .29, forearm .33 to the middle of the fist.
# Exported ten times too big, drawn ten times smaller: the export rounds to the centimetre, a pole is two across.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def loft(S, n=8, turn=.5, axis=2): # skin over ellipses [(along, x, half depth, half width), ...], closed at both ends; axis 2: upwards, 0: lying forward (x is then the height)
    bm = bmesh.new(); R = []
    for l, x, a, b in S:
        T = [(i + turn) / n * math.tau for i in range(n)]; P = [(x + math.cos(t) * a, math.sin(t) * b, l) for t in T]
        R.append([bm.verts.new(p if axis == 2 else (p[2], p[1], p[0])) for p in P])
    for a, b in zip(R, R[1:]): [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]
    bm.faces.new(R[0]); bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def split(bm, zone): # one skin in several colours: zone(centre, normal) names the colour of a face, so nothing is laid over anything
    bm.faces.ensure_lookup_table(); N = [zone(f.calc_center_median(), f.normal) for f in bm.faces]; out = []
    for z in dict.fromkeys(N):
        c = bm.copy(); c.faces.ensure_lookup_table(); bmesh.ops.delete(c, geom=[f for f, n in zip(list(c.faces), N) if n != z], context='FACES'); out.append((z, obj(c)))
    bm.free(); return out
def soft(bm, zone, w=.012): return [(zone, bevel(bm, w))]
def one(bm, zone): return [(zone, obj(bm))]

def pelvis(): return split(loft([(-.15, -.01, .07, .1), (-.07, -.03, .125, .17), (.03, -.025, .135, .185), (.13, 0, .115, .165)], 10), lambda c, n: 'pants')
def waist(): # the skirt of the jacket, halfway between hips and chest
    return split(loft([(-.15, -.015, .155, .212), (-.118, -.015, .158, .214), (-.02, -.005, .138, .185), (.04, 0, .15, .19), (.14, 0, .13, .172)], 10), lambda c, n: 'black' if c.z < -.12 else 'paint')
def chest():
    body = split(loft([(-.05, 0, .12, .165), (.02, 0, .148, .19), (.1, 0, .138, .182), (.19, 0, .156, .206), (.27, 0, .148, .205), (.36, -.01, .145, .222), (.43, -.01, .115, .2), (.49, 0, .075, .1)], 10), lambda c, n: 'black' if c.z > .3 and abs(c.y) > .12 or c.z > .36 and c.x > 0 else 'paint')
    hood = one(ball(.13, (.75, 1.15, .6), (-.085, 0, .475), sub=1), 'paint'); collar = one(loft([(.44, .005, .085, .1), (.53, .015, .088, .092)], 8), 'black')
    pack = soft(box(.13, .27, .33, (-.2, 0, .21)), 'pack', .035) + soft(box(.06, .2, .15, (-.275, 0, .15)), 'packLight', .02) + soft(box(.15, .25, .06, (-.19, 0, .375)), 'packLight', .022)
    trim = [('lime', obj(join([box(.012, .17, .022, (-.306, 0, .205)), *(box(.14, .022, .36, (-.203, s * .096, .215)) for s in (-1, 1))])))]
    straps = [('pack', obj(join([tube((.1, s * .12, .4), (.158, s * .125, .2), .022, .022, 5) for s in (-1, 1)] + [tube((.158, s * .125, .2), (.05, s * .2, .08), .018, .018, 5) for s in (-1, 1)])))]
    return body + hood + collar + pack + trim + straps
def snow(): return one(join([ball(r, (1, 1.2, .6), at, .5, 9, i, 1) for i, (r, at) in enumerate([(.075, (-.1, .17, .43)), (.06, (.02, -.19, .42)), (.07, (-.25, -.05, .41)), (.055, (-.27, .09, .2)), (.06, (.13, .06, .25)), (.05, (-.14, -.2, .12)), (.05, (-.02, .05, .76))])]), 'snow')
def head(): # a helmet with a painted comb, goggles and their strap, the scarf up to the nose
    def shell(c, n): return 'scarf' if c.x > .045 and c.z < .15 or c.z < .07 else 'paint' if abs(c.y) < .034 and c.z > .2 else 'helmet'
    h = split(loft([(.02, .01, .07, .075), (.065, .005, .112, .106), (.13, -.005, .143, .126), (.2, -.008, .147, .13), (.26, -.012, .124, .112), (.3, -.015, .08, .074), (.318, -.016, .03, .03)], 12), shell)
    band = loft([(.142, -.005, .152, .134), (.182, -.007, .154, .136)], 12); gog = loft([(.118, .075, .088, .1), (.135, .08, .1, .108), (.19, .078, .1, .108), (.207, .07, .086, .098)], 10)
    ears = join([tube((-.01, s * .112, .11), (-.01, s * .142, .11), .05, .04, 8) for s in (-1, 1)])
    return h + one(band, 'strap') + split(gog, lambda c, n: 'lens' if c.x > .1 and .13 < c.z < .2 else 'black') + one(ears, 'black')
def upperArm(): return split(loft([(.075, 0, .03, .03), (.05, 0, .07, .072), (-.02, 0, .084, .084), (-.11, 0, .075, .075), (-.17, 0, .079, .079), (-.25, 0, .07, .07), (-.32, 0, .056, .056)], 8), lambda c, n: 'black' if c.z > .03 else 'paint')
def forearm(): return split(loft([(.045, 0, .05, .05), (0, 0, .071, .071), (-.08, 0, .064, .064), (-.15, 0, .068, .068), (-.205, 0, .057, .057), (-.235, 0, .06, .06)], 8), lambda c, n: 'black' if c.z < -.15 else 'paint') + one(loft([(-.215, 0, .05, .05), (-.245, 0, .056, .054), (-.265, 0, .05, .048)], 8), 'lime') + soft(box(.1, .085, .12, (.005, 0, -.325)), 'glove', .024) + one(tube((.02, 0, -.28), (.055, 0, -.345), .024, .02, 6), 'glove')
def thigh(): return split(loft([(.06, 0, .06, .06), (.02, -.01, .104, .1), (-.1, -.008, .112, .105), (-.2, 0, .1, .096), (-.27, .003, .104, .098), (-.38, .005, .087, .084), (-.48, .005, .065, .065)], 8), lambda c, n: 'pants' if c.z > -.28 or c.x < .03 else 'pantsDark')
def shin(): # loose trouser over the cuff of the boot; x back at the ankle, the boot leans forward
    return split(loft([(.055, .005, .06, .06), (0, .008, .09, .086), (-.07, .002, .084, .084), (-.16, -.008, .096, .094), (-.22, -.004, .09, .09), (-.3, -.002, .108, .102), (-.325, -.002, .1, .095)], 8), lambda c, n: 'pantsDark' if c.z > -.08 and c.x > .03 or c.z < -.3 else 'pants') + one(loft([(-.28, 0, .078, .066), (-.43, 0, .074, .06)], 8), 'boot') + one(box(.02, .1, .024, (.078, 0, -.37)), 'buckle')
def ski(): # twin tips; a white ridge between a dark foot and a painted sky, at the tail and at the tip, cut in the top sheet itself
    zig = [0, .05, .012, .085, .03, .06, 0]; R = [(-.9, .1, .03, 0), (-.87, .062, .052, 0), (-.8, .012, .062, 0), (-.72, 0, .062, 0), (-.56, 0, .058, 1), (-.45, 0, .056, 1), (-.2, 0, .053, 0), (.2, 0, .053, 0), (.36, 0, .056, 1), (.47, 0, .058, 1), (.7, 0, .063, 0), (.79, .018, .064, 0), (.87, .078, .052, 0), (.91, .135, .028, 0)]
    COL = ['dark', 'dark', 'dark', 'dark', 'white', 'paint', 'paint', 'paint', 'white', 'dark', 'dark', 'dark', 'lime']; Z = {}; T = .02; Y = [1 - i / 3 for i in range(7)]
    for top in (1, 0):
        for (a, b, c) in zip(R, R[1:], COL):
            bm = Z.setdefault(c if top else 'sole', bmesh.new()); A, B = [[bm.verts.new((x + zig[i] * k * top, Y[i] * w, z + T * top)) for i in range(7)] for x, z, w, k in (a, b)]
            for i in range(6): bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]) if top else (B[i], B[i + 1], A[i + 1], A[i]))
    bm = bmesh.new(); E = [(x, s * w, z) for s, L in ((1, R), (-1, R[::-1])) for x, z, w, k in L]
    for a, b in zip(E, E[1:] + E[:1]): bm.faces.new([bm.verts.new(p) for p in ((a[0], a[1], a[2] + T), (b[0], b[1], b[2] + T), b, a)])
    Z['steel'] = bm; out = [(z, obj(b)) for z, b in Z.items()]
    foot = prism([(-.15, .04), (.175, .04), (.185, .08), (.12, .112), (.05, .155), (.035, .225), (-.115, .235), (-.15, .12)], -.052, .052)
    return out + soft(foot, 'boot', .014) + [('buckle', obj(join([box(.02, .112, .022, (.1, 0, .112)), box(.02, .112, .022, (.045, 0, .165))]))), ('bind', obj(join([box(.07, .08, .05, (.205, 0, .045)), box(.09, .08, .075, (-.195, 0, .057)), box(.34, .07, .022, (0, 0, .03))]))), ('lime', obj(box(.03, .05, .02, (-.215, 0, .103))))]
def pole(): return one(join([tube((0, 0, -.06), (0, 0, -1.1), .0115, .008, 5), tube((0, 0, .075), (0, 0, -.08), .019, .016, 6)]), 'black') + one(tube((0, 0, -.2), (0, 0, -.42), .0135, .0125, 5), 'paint') + one(tube((0, 0, -1.01), (0, 0, -1.035), .03, .05, 8), 'lime')

SETS = dict(pelvis=pelvis(), waist=waist(), chest=chest(), head=head(), upperArm=upperArm(), forearm=forearm(), thigh=thigh(), shin=shin(), ski=ski(), pole=pole(), snow=snow())
for L in SETS.values():
    for _, o in L:
        for v in o.data.vertices: v.co *= 10
export(SETS, 'whiteout_vehicle', air=set(SETS))
