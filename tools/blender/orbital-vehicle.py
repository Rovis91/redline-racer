# What one drives in "orbital" (Orbital Junk 2186): a ribbed steel bin on four magnetic pads, its lid, its side thrusters, and the man who sits in it. Three bodies (round, dented, square), two lids (round, square); the rest is shared by every car.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/orbital-vehicle.py -- src/maps/orbital/shapes-orbital-vehicle-blender.js
# Frame and volumes of london.py: metres, x forward, y up, z to the right. The body stands on the ground under its axis; every moving part has its origin where it turns. shapes-orbital-vehicle.js puts them together and moves them.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from london import *

def at(th, r, y, sq=0): # the point of a bin of radius r at the angle th (0 ahead, pi / 2 on the right); sq: a square plan with cut corners
    c, s = cos(th), sin(th); k = r if not sq else r * .9 * (abs(c) ** 7 + abs(s) ** 7) ** (-1 / 7); return (c * k, y, s * k)
def wall(y): return .66 + (y - .46) * .147 # radius of the body at a height
def lap(P, sq=0, loop=0, n=28, x=0): # a profile [(radius, height), ...] carried round; going up its faces look outwards; loop: a closed rim
    bm = bmesh.new(); R = [[bm.verts.new(tuple(a + b for a, b in zip(at(i / n * TAU, r, y, sq), (x, 0, 0)))) for i in range(n)] for r, y in P]
    for a, b in zip(R, R[1:] + (R[:1] if loop else [])): [bm.faces.new((b[i], b[(i + 1) % n], a[(i + 1) % n], a[i])) for i in range(n)]
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return bm
def slab(T, y0, y1, out, sq=0, slant=0, foot=-.02): # a plate laid on the body along the angles T, `out` thick; slant: its top is shifted by that angle
    return solid([[at(t, wall(y0) + foot, y0, sq), at(t, wall(y0) + out, y0, sq), at(t + slant, wall(y1) + out, y1, sq), at(t + slant, wall(y1) + foot, y1, sq)] for t in T])
def span(t, w, n=3): return [t - w + 2 * w * i / (n - 1) for i in range(n)]

HINGE = -pi / 2 + .4 # on the left, a little ahead: the open lid hides neither the man nor the road, and shows its inside to the race camera; further back it is seen edge on, a plank
def body(K, sq=0, dents=()):
    rows = [.46, .68, .9, 1.12, 1.34, 1.64]
    K('paint', lap([(0, .42), (.6, .42)] + [(wall(y), y) for y in rows], sq)); K('inside', lap([(.8, 1.68), (.7, .95), (0, .95)], sq))
    K('trim', lap([(.8, 1.6), (.885, 1.6), (.9, 1.66), (.88, 1.72), (.79, 1.72), (.78, 1.66)], sq, 1), lap([(.64, .44), (.71, .44), (.725, .5), (.72, .6), (.66, .6)], sq, 1))
    for i in range(14): # the ribs; none under the brackets of the thrusters nor behind the stripes
        t = (i + .5) / 14 * TAU
        K('paint', slab(span(t, .045, 2), .6, 1.56, .04, sq))
    for s in PM:
        a = s * pi / 2; K('trim', slab(span(a, .26, 4), .7, 1.04, .06, sq)); K('dark', slab(span(a, .16), .76, .98, .1, sq)); K('trim', bar((0, .87, s * .72), (0, .87, s * .9), .24, .16))
        K('trim', slab(span(pi + s * .78, .09, 2), 1.42, 1.68, .075, sq), slab(span(s * .8, .09, 2), 1.42, 1.68, .075, sq)) # the latches of the lid
        K('tail', slab(span(pi + s * .62, .15, 3), .49, .565, .085, sq)) # tail lamps, in the lower band
        K('trim', slab(span(pi + s * .2, .05, 2), 1.3, 1.5, .065, sq))
        for x in PM: K('dark', turned([(0, .25), (.2, .25), (.255, .285), (.255, .37), (.16, .44), (0, .46)], 14, x * .4, 0, s * .4)) # the magnetic pads
    b = -(.9 if sq else 1) * wall(1.3) - .05; K('trim', hose([(b, 1.42, -.17), (b - .07, 1.27, -.15), (b - .07, 1.25, 0), (b - .07, 1.27, .15), (b, 1.42, .17)], .03, 6, 3)) # the handle one empties it by
    K('mark', [slab([pi + k * .2 - .065, pi + k * .2 + .065], .68, .92, .05, sq, .11) for k in (-2, -1, 0, 1, 2)])
    h = at(HINGE, .9, 0, sq); K.at(h[0], 0, h[2], -HINGE, lambda: K('trim', cube(-.1, .05, 1.56, 1.78, -.2, .2, bev=.02)))
    for zone in K.z.values(): # dents [(angle, height, depth, width), ...]
        for bm in zone:
            for v in bm.verts:
                for t, y, d, w in dents:
                    c = at(t, wall(y), y, sq); q = (v.co.x - c[0]) ** 2 + (v.co.y + c[2]) ** 2 + (v.co.z - c[1]) ** 2; k = d * math.exp(-q / w / w); v.co.x -= cos(t) * k; v.co.y += sin(t) * k
def lid(K, sq=0): # shut: it goes from its hinge (the origin) towards +x, its back upwards
    x = .88 * (.9 if sq else 1)
    K('lid', lap([(.9, -.07), (.9, .03), (.82, .1), (.45, .16), (0, .18)], sq, x=x), lap([(.7, .115), (.66, .165), (.6, .17), (.56, .14)], sq, x=x))
    K('lidIn', lap([(0, .13), (.45, .11), (.8, .05), (.85, -.07), (.9, -.07)], sq, x=x), [bar((x + cos(a) * .1, .1, sin(a) * .1), (x + cos(a) * .78, .03, sin(a) * .78), .07, .07) for a in [(i + .5) / 6 * TAU for i in range(6)]], lap([(.2, .12), (.2, .07), (.12, .07), (.12, .12)], 0, x=x))
    K('dark', cube(-.06, .2, -.05, .06, -.14, .14, bev=.015), cube(2 * x - .06, 2 * x + .09, -.06, .05, -.16, .16, bev=.02))
def trunk(K): # from the hips, where he leans: the origin
    K('suit', turned([(0, 0), (.25, .01), (.26, .25), (.325, .48), (.3, .62), (.16, .74), (0, .76)], 12, sx=.62, sz=1.05)); K('suitDark', [blob(.125, (1, .85, 1), (0, .62, s * .32), sub=2) for s in PM], turned([(.17, .68), (.175, .78), (.13, .8), (0, .8)], 10, sx=.9))
    for s in PM: # the harness, a light strap a side and its buckle
        K('strap', hose([(-.16, .2, s * .1), (-.215, .47, s * .15), (-.17, .68, s * .17), (-.02, .745, s * .18), (.13, .66, s * .17), (.19, .44, s * .13)], .036, 4, 3)); K('trim', cube(-.27, -.2, .42, .53, s * .145 - .06, s * .145 + .06, bev=.012))
    K('mark', solid([[(-.19 * sx, y, z) for sx, y in ((1, .28), (1.22, .28), (1.27, .35), (1, .35))] for z, in ((-.15,), (0,), (.15,))]))
def arm(K, s): # from the shoulder, where it turns: the lever goes with the hand
    K('suit', hose([(0, 0, 0), (.1, -.13, s * .2), (.3, -.1, s * .16), (.5, -.02, s * .06)], [.12, .105, .085, .065], 8, 3)); K('mark', hose([(.045, -.06, s * .09), (.075, -.1, s * .15)], .122, 8)); K('strap', hose([(.37, -.075, s * .125), (.43, -.05, s * .095)], .085, 8, 3))
    K('dark', blob(.085, (1.05, .9, .9), (.57, 0, s * .05), sub=2), rod((.57, -.42, s * .05), (.57, .09, s * .05), .034, n=7)); K('mark', rod((.57, .09, s * .05), (.57, .14, s * .05), .055, .045, 8, 2))
def head(K): # from the neck, where it turns
    c = (.02, .25, 0); K('suitDark', turned([(.1, -.06), (.12, .05), (.16, .09), (.15, .12), (0, .13)], 10)); K('shell', blob(.25, (1.06, 1.02, .96), c, sub=3)); K('visor', blob(.235, (1.1, .6, .97), (.075, .265, 0), sub=3)); K('dark', turned([(.19, .045), (.235, .09), (.25, .135), (.24, .15)], 16, c[0]))
    K('mark', solid([[(c[0] + cos(a) * r * 1.06, c[1] + sin(a) * r * 1.02, z) for r, z in ((.24, -.055), (.262, -.05), (.262, .05), (.24, .055))] for a in [.75 + i / 9 * 2.5 for i in range(10)]])) # a stripe over the crown, down the back: what tells where he looks
    for s in PM: K('trim', rod((0, .24, s * .2), (0, .24, s * .265), .1, .08, 12, 2)); K('dark', rod((0, .24, s * .26), (0, .24, s * .28), .045, .04, 8, 2))
def thruster(K): # its axis along x, blowing backwards; the origin where it swivels
    P = [(.36, .05), (.27, .135), (.06, .175), (-.14, .175), (-.26, .14)]; K('trim', [rod((x0, 0, 0), (x1, 0, 0), a, b, 14, 1 if x0 > .3 else 0) for (x0, a), (x1, b) in zip(P, P[1:])]); K('mark', rod((.03, 0, 0), (-.1, 0, 0), .188, .188, 14, 3))
    K('dark', rod((-.25, 0, 0), (-.38, 0, 0), .15, .125, 14, 3), [bar((.2, sin(a) * .15, cos(a) * .15), (-.22, sin(a) * .165, cos(a) * .165), .04, .035, 3) for a in (.8, 2.34, 3.94, 5.48)])
def padGlow(K): K('glow', turned([(.2, .005), (.27, .035), (.275, .09), (.24, .11)], 16)) # the lit ring of a pad, 0.25 m above the ground

DENTS = ((pi - .5, 1.1, .11, .2), (pi + .75, .8, .09, .17), (pi + .1, 1.42, .06, .16), (pi + 1.3, 1.45, .1, .2), (1.15, 1.2, .12, .22), (-.3, 1.0, .1, .2))
PARTS = dict(body=body, bodyDented=lambda K: body(K, 0, DENTS), bodySquare=lambda K: body(K, 1), lid=lid, lidSquare=lambda K: lid(K, 1), trunk=trunk, armLeft=lambda K: arm(K, -1), armRight=lambda K: arm(K, 1), head=head, thruster=thruster, padGlow=padGlow)
export({n: model(f) for n, f in PARTS.items()}, 'orbital_vehicle', air={n for n in PARTS if not n.startswith('body')})
