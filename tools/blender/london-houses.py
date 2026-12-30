# The houses of "london" (Black Smoke) in modules: window bays, shop fronts, cornices, roofs, stacks. shapes-london-houses.js puts them side by side, stretched to the width of each front.
# A bay is 3.2 m wide and one storey of 3.2 m high, its wall at z = 0, its windows where facadeLondon (textures-london.js) draws them, 0.1 m per pixel: zone "wall" takes that drawing, the reveals are cut into it. What is 1 m long along x is stretched to the front. How to run: london.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from london import *

def pierced(K, x0, x1, H, holes, deep=.16, w=3.2, zone='wall'): # a wall with openings [(x0, x1, y0, y1)] in a row, side by side, their glass set back
    xs = [-w / 2] + [v for h in holes for v in h[:2]] + [w / 2]
    for i in range(0, len(xs), 2): K.sheet(zone, [(xs[i], 0, 0), (xs[i + 1], 0, 0), (xs[i + 1], H, 0), (xs[i], H, 0)])
    for a, b, c, d in holes:
        K.sheet(zone, [(a, 0, 0), (b, 0, 0), (b, c, 0), (a, c, 0)]); K.sheet(zone, [(a, d, 0), (b, d, 0), (b, H, 0), (a, H, 0)]); K.sheet(zone, [(a, c, -deep), (b, c, -deep), (b, d, -deep), (a, d, -deep)])
        K.sheet(zone, [(a, c, 0), (a, c, -deep), (a, d, -deep), (a, d, 0)]); K.sheet(zone, [(b, c, -deep), (b, c, 0), (b, d, 0), (b, d, -deep)]); K.sheet(zone, [(a, d, -deep), (b, d, -deep), (b, d, 0), (a, d, 0)])
def sill(K, zone, a, b, y, h=.14, out=.16): K.prism(zone, 'x', [(0, y - h), (out * .6, y - h), (out, y - h * .55), (out, y), (0, y + .03)], a, b)
def bayBrick(K): # sash window under a gauged flat arch, its keystone standing out
    pierced(K, 0, 0, 3.2, [(-.6, .6, .55, 2.4)]); sill(K, 'stone', -.85, .85, .55); K.prism('stone', 'z', [(-.72, 2.4), (.72, 2.4), (.95, 2.82), (-.95, 2.82)], 0, .06, caps=2); K.prism('stone', 'z', [(-.12, 2.34), (.12, 2.34), (.2, 2.9), (-.2, 2.9)], .05, .13, caps=2)
def bayStucco(K, ped=0): # moulded architrave on two consoles, a cornice or a pediment
    pierced(K, 0, 0, 3.2, [(-.6, .6, .4, 2.3)]); sill(K, 'white', -.95, .95, .38, .18, .2)
    for s in PM: K.box('white', s * .78 - .13, s * .78 + .13, .38, 2.42, 0, .1, drop='kbt'); K.prism('white', 'x', [(0, 2.3), (.08, 2.32), (.22, 2.62), (0, 2.62)], s * .78 - .1, s * .78 + .1)
    K.box('white', -.91, .91, 2.32, 2.6, 0, .09, drop='kt'); K.prism('white', 'x', [(0, 2.6), (.14, 2.6), (.28, 2.74), (.28, 2.82), (0, 2.86)], -1.05, 1.05)
    if ped: K.prism('white', 'z', [(-1.05, 2.82), (1.05, 2.82), (0, 3.18)], 0, .24, caps=2)
def bayUpper(K): # the same, for the storeys nobody looks at closely
    pierced(K, 0, 0, 3.2, [(-.6, .6, .4, 2.3)]); K.box('white', -.95, .95, .26, .4, 0, .16, drop='k')
    for s in PM: K.box('white', s * .78 - .13, s * .78 + .13, .4, 2.32, 0, .09, drop='kbt')
    K.prism('white', 'x', [(0, 2.32), (.1, 2.32), (.1, 2.56), (.24, 2.7), (.24, 2.8), (0, 2.84)], -1, 1)
def bayWorks(K, door=0): # segmental iron window under two rings of brick; door: a loading door with its platform and hoist chain
    pierced(K, 0, 0, 3.2, [(-1, 1, .6, 2.32)], .24); sill(K, 'stoneDark', -1.15, 1.15, .6, .18, .2); A = arc(2.1, 0, .72, 4, 2.09, 1.05); B = arc(2.42, 0, .72, 4, 2.09, 1.05); K.prism('brickDark', 'z', A + B[::-1], 0, .1, caps=2)
    if door:
        for s in PM: K.box('door', s * .52 - .5, s * .52 + .5, .3, 2.6, -.06, .06, drop='k'); K.beam('ironDark', (s * .95, .8, .08), (s * .1, 2.2, .08), .07, .03)
        K.box('plank', -1.25, 1.25, .12, .3, 0, .75, drop='k', bev=.03); [K.beam('ironDark', (s * 1.1, -.5, 0), (s * 1.1, .12, .65), .08) for s in PM]; K.box('stoneDark', -1.25, 1.25, 2.6, 2.85, 0, .14, drop='k')
def bayArch(K): # one bay of the terminus, 7.2 m high: a round-headed window two storeys high, voussoirs, impost band
    q = .1125; a, b, y0, y1 = -1., 1., 6 * q, 42 * q; H = 7.2; K.sheet('wall', [(-1.6, 0, 0), (a, 0, 0), (a, H, 0), (-1.6, H, 0)]); K.sheet('wall', [(b, 0, 0), (1.6, 0, 0), (1.6, H, 0), (b, H, 0)]); K.sheet('wall', [(a, 0, 0), (b, 0, 0), (b, y0, 0), (a, y0, 0)])
    P = arc(1, 0, y1, 6, pi, 0, 1.05); O = [(a, y0)] + P + [(b, y0)]; e = -.3; K.sheet('wall', [(x, y, e) for x, y in O[::-1]])
    for (x, y), (u, v) in zip(P, P[1:]): K.sheet('wall', [(x, y, 0), (u, v, 0), (u, H, 0), (x, H, 0)])
    for (x, y), (u, v) in zip(O, O[1:]): K.sheet('stone', [(x, y, 0), (x, y, e), (u, v, e), (u, v, 0)])
    R = arc(1.28, 0, y1, 6, pi, 0, 1.33); K.prism('white', 'z', P + R[::-1], 0, .12, caps=2); K.prism('stone', 'z', [(-.14, y1 + 1), (.14, y1 + 1), (.24, y1 + 1.5), (-.24, y1 + 1.5)], .1, .24, caps=2); sill(K, 'white', -1.2, 1.2, y0, .24, .24)
    for s in PM: K.prism('white', 'x', [(0, y1 - .2), (.1, y1 - .2), (.18, y1 - .05), (.18, y1 + .06), (0, y1 + .06)], s * 1.3 - .3, s * 1.3 + .3)
def bayGothic(K): # three lancets behind a pier with its set-offs, a band of quatrefoils
    pierced(K, 0, 0, 3.2, [(x - .3, x + .3, .9, 2.55) for x in (-.7, .1, .9)], .2)
    for x in (-.7, .1, .9): K.prism('white', 'z', [(x - .4, 2.2), (x - .3, 2.2), (x, 2.62), (x + .3, 2.2), (x + .4, 2.2), (x, 2.82)], 0, .08, caps=2)
    K.prism('white', 'x', [(0, .62), (.12, .66), (.16, .78), (0, .9)], -1.3, 1.6, caps=0); K.box('white', -1.6, -1.3, 0, 3.2, 0, .3, drop='kbt'); K.prism('white', 'x', [(0, 3.0), (.18, 3.04), (.18, 3.16), (0, 3.2)], -1.3, 1.6, caps=0)
def bayPoor(K, shut=0):
    pierced(K, 0, 0, 3.2, [(-.5, .5, .8, 2.2)], .12); sill(K, 'stoneDark', -.7, .7, .8, .14, .12); K.box('stone', -.75, .75, 2.2, 2.5, 0, .05, drop='kb')
    if shut:
        for s in PM: K.box('bottle', s * .82 - .27, s * .82 + .27, .8, 2.24, 0, .06, drop='k'); [K.box('door', s * .82 - .18, s * .82 + .18, y, y + .55, .06, .085, drop='kb') for y in (.9, 1.6)]

# ---------- what runs along a front: 1 m long ----------
def run(zone, P): return lambda K: K.prism(zone, 'x', P, -.5, .5)
def dentil(K): # great cornice of the boulevards, blocking course and brackets, 1.6 m long
    K.prism('stone', 'x', [(0, -.7), (.1, -.7), (.16, -.5), (.16, -.12), (.5, -.08), (.66, .16), (.8, .22), (.8, .36), (0, .5)], -.8, .8)
    for x in (-.4, .4): K.prism('stone', 'x', [(.14, -.5), (.24, -.46), (.52, -.14), (.52, -.08), (.14, -.1)], x - .11, x + .11)
def parapet(K): K.box('stone', -.5, .5, 0, .8, -.4, 0, drop='lrb'); K.prism('stone', 'x', [(-.48, .8), (.1, .8), (.1, .9), (-.19, 1), (-.48, .9)], -.5, .5)
def balcony(K): # 3.2 m: slab with a nosing on two scrolled brackets
    K.prism('stone', 'x', [(0, -.2), (.86, -.14), (1, -.06), (1, .04), (0, .06)], -1.6, 1.6, caps=0)
    for x in (-1.1, 1.1): K.prism('stone', 'x', [(0, -.85), (.16, -.72), (.3, -.42), (.75, -.2), (0, -.18)], x - .13, x + .13)
    K.beam('ironDark', (-1.6, 1.0, .95), (1.6, 1.0, .95), .07); K.turn('ironDark', [(.07, 0), (.05, .5), (.09, .9), (.05, 1.0), (.1, 1.1), (0, 1.22)], 5, 1.6, .02, .95)
def quoins(K, zone='stone'): # one storey of corner stones, long and short
    for i in range(4): w = .55 if i % 2 else .8; K.box(zone, 0, w, i * .8 + .03, i * .8 + .77, 0, .11, drop='kl')
def pilaster(K, zone='white'): # 1 m wide, 1 m high, for a giant order: stretched
    K.box(zone, -.5, .5, 0, 1, 0, .3, drop='kbt')
def capital(K, zone='white'): K.prism(zone, 'x', [(0, 0), (.36, 0), (.4, .08), (.34, .16), (.36, .4), (.5, .56), (.5, .66), (0, .66)], -.55, .55); [K.turn(zone, [(0, 0), (.13, .04), (.15, .18), (0, .26)], 5, s * .42, .32, .44) for s in PM]

# ---------- ground floors ----------
def shop(K): # one shop of 4 x 4.3 m: panelled riser, plate glass set back, thin turned mullions, door in a splayed recess, a leaning fascia between two consoles
    X = lambda px: px / 8 - 2; Y = lambda py: 4.3 - py * 4.3 / 32; g = -.3
    K.sheet('shop', [(X(0), Y(32), g), (X(32), Y(32), g), (X(32), Y(8), g), (X(0), Y(8), g)]); K.sheet('shop', [(X(1), Y(7.8), .16), (X(31), Y(7.8), .16), (X(31), Y(.4), .3), (X(1), Y(.4), .3)])
    K.sheet('joinery', [(-2, 3.24, g), (2, 3.24, g), (2, 3.24, .16), (-2, 3.24, .16)]); a, b = X(1), X(20.4)
    K.box('joinery', a, b, 0, .82, g, .02, drop='kbl'); K.prism('joinery', 'x', [(-.3, .8), (.1, .8), (.12, .88), (-.3, .94)], a, b, caps=2); [K.box('joinery', x - .5, x + .5, .18, .68, .02, .06, drop='kb') for x in (a + .62, a + 1.8)]
    for x in (a + .82, a + 1.62, b - .04): K.turn('joinery', [(.05, .9), (.035, 1.3), (.035, 3), (.06, 3.24)], 4, x, 0, 0)
    K.beam('gold', (a, 2.62, .02), (b, 2.62, .02), .05); K.box('stone', b, X(31), 0, .14, g, .1, drop='kb')
    for s in PM: x = s * 1.86; K.box('joinery', x - .15, x + .15, .3, 3.2, g, .16, drop='kbt'); K.box('joinery', x - .19, x + .19, 0, .36, g, .21, drop='kb', bev=.03); K.prism('joinery', 'x', [(0, 3.1), (.2, 3.14), (.24, 3.5), (.42, 4), (.42, 4.3), (0, 4.3)], x - .16, x + .16)
    K.prism('white', 'x', [(0, 4.28), (.34, 4.3), (.5, 4.42), (.5, 4.52), (0, 4.62)], -2, 2, caps=0)
def awning(K, zone='awning'): # 3.4 m: hollow cloth, scalloped edge, iron arms
    P = [(0, 0), (.55, -.16), (1.1, -.42), (1.6, -.78)]
    for (a, b), (c, d) in zip(P, P[1:]): K.sheet(zone, [(-1.7, d, c), (1.7, d, c), (1.7, b, a), (-1.7, b, a)])
    for i in range(6): x = -1.7 + i * 3.4 / 6; w = 3.4 / 6; K.sheet(zone, [(x, -.78, 1.6), (x + w * .2, -1.04, 1.62), (x + w * .5, -1.12, 1.62), (x + w * .8, -1.04, 1.62), (x + w, -.78, 1.6)])
    for s in PM: K.beam('ironDark', (s * 1.66, -1.0, 0), (s * 1.66, -.82, 1.58), .05)
def arcade(K): # one bay of the crescent, 3.2 x 4.8 m: a round arch before a lit shop
    P = arc(1.12, 0, 2.5, 6); K.prism('stucco', 'z', [(-1.6, 0), (-1.12, 0)] + P + [(1.12, 0), (1.6, 0), (1.6, 4.4), (-1.6, 4.4)], -.55, 0, caps=2); K.prism('white', 'z', P + arc(1.34, 0, 2.5, 6)[::-1], 0, .1, caps=2); K.prism('white', 'z', [(-.13, 3.56), (.13, 3.56), (.22, 4.1), (-.22, 4.1)], .08, .22, caps=2)
    for s in PM: K.box('white', s * 1.36 - .24, s * 1.36 + .24, 0, .45, 0, .16, drop='kb'); K.prism('white', 'x', [(0, 2.32), (.1, 2.34), (.18, 2.44), (.18, 2.54), (0, 2.56)], s * 1.36 - .24, s * 1.36 + .24)
    K.prism('white', 'x', [(0, 4.3), (.14, 4.34), (.36, 4.56), (.36, 4.72), (0, 4.8)], -1.6, 1.6, caps=0)
def porch(K): # door of a terrace: four panels and a fanlight between two columns, steps, a flat hood
    K.box('leaf', -.6, .6, .45, 2.65, 0, .06, drop='kb'); [K.box('leaf', x - .2, x + .2, a, b, .06, .1, drop='k', bev=.015) for x in (-.28, .28) for a, b in ((.65, 1.4), (1.6, 2.5))]; K.turn('gold', [(0, 0), (.05, .02), (0, .1)], 5, .5, 1.45, .1)
    K.prism('pane', 'z', arc(.6, 0, 2.75, 6), 0, .04, caps=2); K.prism('white', 'z', arc(.6, 0, 2.75, 6) + arc(.78, 0, 2.75, 6)[::-1], 0, .12, caps=2); [K.beam('white', (0, 2.75, .06), (cos(a) * .6, 2.75 + sin(a) * .6, .06), .04) for a in (.8, 1.57, 2.34)]
    for s in PM: K.turn('white', [(.3, .3), (.3, .42), (.23, .5), (.2, 1.6), (.17, 3), (.26, 3.1), (.28, 3.22)], 8, s * 1.08, 0, .62)
    K.prism('white', 'x', [(0, 3.22), (.9, 3.22), (1.0, 3.42), (1.12, 3.5), (1.12, 3.62), (0, 3.7)], -1.45, 1.45); [K.box('stone', -1.45 - i * .08, 1.45 + i * .08, -.6, .32 - i * .15, 0, .95 + i * .32, drop='kb') for i in range(3)]
def doorPoor(K): K.box('leaf', -.5, .5, .1, 2.2, 0, .05, drop='kb'); [K.box('leaf', x - .16, x + .16, a, b, .05, .085, drop='kb') for x in (-.23, .23) for a, b in ((.3, 1.05), (1.25, 2.05))]; K.box('stone', -.75, .75, 2.2, 2.5, 0, .14, drop='k', bev=.03); K.box('stoneDark', -.75, .75, -.6, .16, 0, .5, drop='kb', bev=.04); [K.box('stone', s * .6 - .1, s * .6 + .1, .1, 2.2, 0, .1, drop='kbt') for s in PM]
def sign(K): # a trade sign hung from a scrolled bracket, square to the street
    K.rod('ironDark', (0, 1.25, 0), (0, 1.25, 1.55), .035, n=5, caps=2); K('ironDark', hose([(0, .7, .02), (0, .74, .3), (0, .95, .5), (0, 1.12, .8), (0, 1.22, 1.1)], .025, 4)); K.turn('gold', [(0, 0), (.07, .06), (0, .14)], 5, 0, 1.2, 1.56)
    K.at(0, 0, .95, pi / 2, lambda: (K.prism('board', 'z', [(-.45, .1), (0, -.06), (.45, .1), (.45, .95), (.25, 1.02), (0, 1.1), (-.25, 1.02), (-.45, .95)], -.04, .04, bev=.02), [K.prism('gold', 'z', disc(.22, 0, .52, 8), s * .04, s * .06) for s in PM]))

# ---------- roofs ----------
def mansard(K, dormer=1): # one bay of 3.2 m, 3.1 m high: swept slates over the gutter, a dormer with a curved head and scrolled cheeks; its foot at z = 0, the flat behind
    P = [(0, 0), (-.28, .7), (-.62, 1.7), (-1.15, 2.7), (-1.6, 3.05), (-6.5, 3.4)]
    for (a, b), (c, d) in zip(P, P[1:]): K.sheet('slate', [(-1.6, b, a), (1.6, b, a), (1.6, d, c), (-1.6, d, c)])
    K.prism('ironDark', 'x', [(-1.12, 2.62), (-.98, 2.68), (-1.0, 2.84), (-1.16, 2.84)], -1.6, 1.6, caps=0)
    if not dormer: return
    K.box('wallDormer', -.8, .8, .3, 2.0, -1.4, .02, drop='kbt'); K.box('window', -.48, .48, .6, 1.95, .02, .03, drop='klrbt'); K.box('white', -.04, .04, .6, 1.95, .03, .06, drop='kbt'); K.box('white', -.48, .48, 1.24, 1.31, .03, .06, drop='klr'); sill(K, 'wallDormer', -.75, .75, .58, .14, .2)
    for s in PM: K.box('wallDormer', s * .64 - .14, s * .64 + .14, .5, 2.0, .02, .12, drop='kbt'); K.prism('wallDormer', 'z', [(s * .8, .3), (s * 1.12, .3), (s * 1.06, .6), (s * .86, .8), (s * .8, 1.3)], -.1, .04, caps=2)
    H = arc(1.42, 0, 1.08, 4, 2.24, .9); K.prism('wallDormer', 'z', [(-.98, 2.0), (.98, 2.0)] + H[::-1], -.06, .22, caps=2); K.prism('slate', 'z', H + [(.98, 2.1), (-.98, 2.1)], -1.9, -.06, caps=0)
def roofline(K): # a ridge roof 1 m long, 1 m from the ridge to the eaves on each side, 1 m high: gutter, rounded ridge tiles
    K.prism('slate', 'x', [(1.04, -.04), (1.04, .03), (.5, .53), (0, 1.03), (-.5, .53), (-1.04, .03), (-1.04, -.04), (0, .96)], -.5, .5, caps=3); K.prism('clay', 'x', [(.06, .98), (.035, 1.07), (-.035, 1.07), (-.06, .98)], -.5, .5); K.prism('ironDark', 'x', [(1.0, -.08), (1.06, -.08), (1.08, .02), (1.02, .02)], -.5, .5)
def gableRow(K): # end wall of a ridge roof, 0.35 m thick along x: 1 m from the ridge to the eaves, 1 m high, coped
    K.prism('wallEnd', 'x', [(-1, 0), (1, 0), (0, 1.02)], -.17, .17); [K.beam('stone', (0, 0, s * 1.04), (0, 1.08, 0), .5, .07, 1) for s in PM]
def gableDutch(K): # shaped gable of a shop, 9.6 m wide, 4.2 m high, its foot at 0
    L = [(4.8, 0), (4.8, .5), (4.3, .7), (4.0, 1.2), (3.6, 1.6), (3.0, 1.75), (3.0, 2.3), (2.4, 2.9), (1.7, 3.2)]; P = L + [(-x, y) for x, y in L[::-1]]; K.prism('wallEnd', 'z', P, -.45, 0); O = [(x + .16, y + .08) for x, y in L]; Q = O + [(1.75, 3.45), (-1.75, 3.45)] + [(-x, y) for x, y in O[::-1]]
    for a, b in zip(O, O[1:]): [K.prism('stone', 'z', [(s * a[0], a[1]), (s * b[0], b[1]), (s * (b[0] - .22), b[1]), (s * (a[0] - .22), a[1])], -.5, .1, caps=2) for s in PM]
    K.prism('stone', 'x', [(-.5, 3.2), (.08, 3.2), (.2, 3.36), (.2, 3.46), (-.5, 3.54)], -1.95, 1.95); K.prism('stone', 'z', arc(1.5, 0, 3.5, 6, pi, 0, .8), -.4, .06); K.turn('stone', [(.24, 0), (.14, .14), (.3, .42), (.2, .72), (0, .84)], 6, 0, 4.25, -.17)
    K.prism('white', 'z', disc(.78, 0, 1.75, 10), 0, .09, caps=2); K.prism('window', 'z', disc(.58, 0, 1.75, 10), .09, .11, caps=2); K.box('white', -.04, .04, 1.17, 2.33, .11, .14, drop='kbt'); K.box('white', -.58, .58, 1.71, 1.79, .11, .14, drop='klr')
def gableDock(K): # gable of a warehouse, 11 m wide, 3.6 m high: stepped coping, bull's eye, the beam of the hoist under its little roof
    K.prism('brickDark', 'z', [(-5.5, 0), (5.5, 0), (5.5, .7), (1.5, 3.2), (-1.5, 3.2), (-5.5, .7)], -.5, 0)
    for s in PM: K.beam('stoneDark', (s * 5.62, .78, -.22), (s * 1.5, 3.36, -.22), .72, .18); K.box('stoneDark', s * 5.3 - .5, s * 5.3 + .5, -.6, .95, -.5, .16, drop='k', bev=.06)
    K.prism('stoneDark', 'x', [(-.55, 3.2), (.1, 3.2), (.22, 3.36), (.22, 3.48), (-.55, 3.6)], -1.75, 1.75); K.prism('stoneDark', 'z', disc(.86, 0, 1.9, 10), 0, .1, caps=2); K.prism('dark', 'z', disc(.62, 0, 1.9, 10), .1, .12, caps=2); [K.beam('ironDark', (cos(a) * .62, 1.9 + sin(a) * .62, .14), (-cos(a) * .62, 1.9 - sin(a) * .62, .14), .06) for a in (0, 1.05, 2.1)]
    K.box('woodDark', -.16, .16, .42, .78, -.2, 1.9, drop='k', bev=.03); K.beam('woodDark', (0, -.6, .02), (0, .42, 1.2), .16); K.prism('slate', 'z', [(-.7, .8), (.7, .8), (0, 1.2)], 0, 2.05); K.prism('ironDark', 'x', disc(.17, 1.7, .3, 6), -.05, .05); K.rod('rope', (0, .25, 1.7), (0, -3.2, 1.7), .035, n=4)
    K.box('straw', -.5, .5, -4.2, -3.3, 1.25, 2.15, bev=.12); [K.beam('rope', (x, -4.22, 1.7), (x, -3.28, 1.7), .06, .96) for x in (-.25, .25)]
def stack(K, n): # chimney with its courses and n pots, two shapes in turn
    l = .5 + n * .45; K.box('brickDark', -.45, .45, -4, 1.5, -l, l, drop='bt'); K.box('brickDark', -.52, .52, .9, 1.1, -l - .07, l + .07); K.prism('stoneDark', 'z', [(-.45, 1.4), (-.6, 1.55), (-.6, 1.75), (-.4, 1.95), (.4, 1.95), (.6, 1.75), (.6, 1.55), (.45, 1.4)], -l - .12, l + .12)
    for i in range(n): z = -l + .95 * (i + .5) + .05; h = .8 if i % 3 else 1.15; K.turn('clay', [(.2, 0), (.14, h), (.2, h + .2), (0, h + .2)], 5, 0, 1.9, z)

# ---------- rail, works, palace ----------
def barrel(K): # the glazed vault of a terminus behind its parapet, 16 m wide, 5.4 m high, 11 m deep: moulded arch, fan of glazing bars, purlins outside
    N = 8; R = 7.5; h = .7; P = [(x, y * h) for x, y in arc(R, 0, 0, N)]
    for (a, b), (c, d) in zip(P, P[1:]): K.sheet('glassRoof', [(a, b, -1), (c, d, -1), (c, d, -11.5), (a, b, -11.5)])
    K.prism('white', 'z', P + [(x, y * h) for x, y in arc(R + .5, 0, 0, N)][::-1], -1.3, -.7); K.sheet('pane', [(x * .985, y * .985, -1.05) for x, y in P[::-1]])
    for r in (.36, .68): K.prism('ironGreen', 'z', [(x * r, y * h * r) for x, y in arc(R, 0, 0, N)] + [(x * r - x * .022, y * h * r - y * .022) for x, y in arc(R, 0, 0, N)][::-1], -1.03, -.94, caps=2)
    for i in range(1, N): a = pi - i / N * pi; K.beam('ironGreen', (cos(a) * R * (.36 if i % 2 else 0), sin(a) * R * h * (.36 if i % 2 else 0), -.96), (cos(a) * R, sin(a) * R * h, -.96), .13)
    for z in (-4.4, -7.8): K.prism('ironGreen', 'z', P + [(x, y * h) for x, y in arc(R + .18, 0, 0, N)][::-1], z - .12, z + .12)
    K.box('ironGreen', -.7, .7, R * h - .1, R * h + .55, -11.5, -1.1, drop='bk'); K.turn('gold', [(.2, 0), (.1, .3), (.34, .75), (.1, 1.2), (0, 2)], 6, 0, R * h + .3, -1)
def urn(K, zone='stone'): K.box(zone, -.42, .42, 0, .7, -.42, .42, drop='b', bev=.05); K.turn(zone, [(.18, .7), (.12, .86), (.36, 1.1), (.4, 1.35), (.2, 1.5), (.26, 1.58), (.1, 1.76), (0, 1.95)], 8)
def furnace(K, lit=1): # one bay of a foundry, 6 x 3.9 m: a wide mouth under a low arch, its iron doors folded back, fire behind the bars; riveted buttress
    P = arc(1.62, 0, 2.7, 6, pi, 0, .85); O = [(-1.62, 0)] + P + [(1.62, 0)]; K.prism('stoneDark', 'z', [(-2.1, 0)] + O + [(2.1, 0), (2.1, 3.95), (-2.1, 3.95)], 0, .3, caps=2); K.sheet('furnace' if lit else 'dark', [(x, y, .03) for x, y in O[::-1]])
    for x in (-1.05, -.5, 0, .5, 1.05): K.box('dark', x - .06, x + .06, 0, 3.4 - abs(x) * .35, .12, .22, drop='kb')
    K.box('dark', -1.6, 1.6, 1.5, 1.66, .12, .24, drop='klr'); K.prism('ironDark', 'z', P + arc(1.86, 0, 2.7, 6, pi, 0, 1.1)[::-1], .28, .42, caps=2)
    for s in PM: K.at(s * 1.66, 0, .32, s * 1.15, lambda: (K.box('ironDark', -.06 if s > 0 else -1.3, 1.3 if s > 0 else .06, .05, 3.0, -.06, .02, bev=0), K.beam('ironRed', (s * .1, .4, .05), (s * 1.2, 2.6, .05), .12, .05)))
    K.box('ironRed', -3, -2.6, -3, 7.2, -.1, .3, drop='kb'); [K.box('ironRed', -3.12, -2.48, y, y + .3, -.1, .4, drop='k', bev=.05) for y in (.1, 3.9)]
def sawtooth(K): # 6 m of shed roof seen from the street: glazed upright, rusty slope, its valance; 1 m deep, stretched
    K.prism('ironRed', 'z', [(-3, 0), (3, 0), (3, .35), (-2.85, 3.5), (-3, 3.5)], -1, 0); K.sheet('pane', [(-3.02, .5, -.95), (-3.02, .5, -.05), (-3.02, 3.1, -.05), (-3.02, 3.1, -.95)]); K.beam('ironDark', (3.1, .42, 0), (-3.0, 3.66, 0), .02, .22, 3); K.box('pane', -2.4, 1.2, .35, .95, 0, .002, drop='klrbt'); K.box('ironDark', -3, 3, -.12, .16, 0, .012, drop='klr')
def flue(K): K.turn('ironDark', [(.75, 0), (.75, .5), (.6, .7), (.5, 9), (.66, 9.15), (.72, 9.6), (.5, 9.6)], 8); [K.turn('ironRed', [(.62, y), (.66, y + .1), (.62, y + .2)], 8) for y in (3, 6)]; K.turn('furnace', [(.55, 9.5), (0, 9.52)], 8); [K.rod('ironDark', (cos(a) * .5, 6.2, sin(a) * .5), (cos(a) * 3.4, 0, sin(a) * 3.4), .03, n=3) for a in (.6, 2.6, 4.7)]
def buttress(K): # between two bays of the palace: three set-offs then a crocketed pinnacle; 17.6 m to the parapet
    for y0, y1, d, w in ((0, 5.4, .95, .5), (5.4, 11, .75, .45), (11, 19, .55, .4)): K.box('white', -w, w, y0, y1, -.1, d, drop='kbt'); K.prism('white', 'x', [(-.1, y1), (d + .04, y1), (d - .2, y1 + .45), (-.1, y1 + .5)], -w - .03, w + .03)
    for y in (3.2, 8.4, 14.6): K.prism('white', 'z', [(-.22, y), (.22, y), (.22, y + 1.6), (0, y + 2), (-.22, y + 1.6)], .5, .5 + (.5 if y < 5 else .3 if y < 11 else .1), caps=2)
    K.turn('white', [(.62, 0), (.62, .3), (.42, .5), (.12, 3.8), (0, 4)], 4, 0, 19.4, .15, pi / 4); [K.turn('white', [(0, 0), (.17, .1), (0, .3)], 4, cos(a) * r, y, .15 + sin(a) * r) for y, r in ((20.6, .34), (21.6, .25), (22.5, .17)) for a in (0, 1.57, 3.14, 4.71)]; K.turn('gold', [(0, 0), (.16, .16), (0, .4)], 5, 0, 23.3, .15)
def cresting(K): # 4 m of palace parapet, pierced, and of iron ridge
    K.prism('white', 'x', [(0, 0), (.3, .06), (.3, .2), (0, .3)], -2, 2, caps=0); K.box('white', -2, 2, .3, .5, -.25, .05, drop='kblr'); [(K.box('white', x - .14, x + .14, .5, 1.3, -.25, .05, drop='kbt'), K.prism('white', 'z', [(x - .5, 1.3), (x + .5, 1.3), (x + .5, 1.45), (x, 1.85), (x - .5, 1.45)], -.25, .08)) for x in (-1.5, -.5, .5, 1.5)]
def turret(K): # roof turret of the palace, 15 m
    K.box('white', -1.6, 1.6, 0, 7, -1.6, 1.6, drop='bt'); K.turn('slate', [(2.7, 7.4), (1.5, 9.6), (.5, 13.4), (0, 15)], 8, ph=pi / 8); K.turn('white', [(2.3, 6.9), (2.75, 7.2), (2.75, 7.5)], 8, ph=pi / 8)
    for f in range(4): K.at(0, 0, 0, f * pi / 2, lambda: ([K.prism('dark', 'z', [(x - .4, 3), (x + .4, 3), (x + .4, 5.8), (x, 6.4), (x - .4, 5.8)], 1.6, 1.62, caps=2) for x in (-.7, .7)], K.box('white', 1.3, 1.9, 0, 7.6, 1.3, 1.9, drop='b'), K.turn('white', [(.45, 0), (0, 2.6)], 4, 1.6, 7.6, 1.6, pi / 4)))
    K.turn('gold', [(0, 0), (.24, .3), (.05, .7), (.05, 1.8), (0, 2)], 5, 0, 14.6)

# ---------- the houses that break the row ----------
def theatre(K): # music hall, 16 m wide, the ground at 0: five doors under a glazed canopy, columns, a pediment with its muse
    y = 16.8; K.box('maroon', -8, 8, -3, 5.4, -1, -.5, drop='kblr'); [K.box('stone', -8, 8, -3, .3 - i * .15, -1, .3 + i * .35, drop='kb') for i in (0, 1)]
    for i in range(5):
        x = -6.4 + i * 3.2; P = arc(1.1, 0, 2.9, 6, pi, 0, .7); K.at(x, 0, -.5, 0, lambda: (K.sheet('pane', [(u, v, .04) for u, v in ([(-1.1, .3)] + P + [(1.1, .3)])[::-1]]), K.prism('gold', 'z', P + arc(1.24, 0, 2.9, 6, pi, 0, .84)[::-1], 0, .12, caps=2), K.box('gold', -.05, .05, .3, 3.5, .04, .12, drop='kb'), K.box('maroon', -1.1, 1.1, .3, 1.0, .04, .1, drop='kb'), K.box('gold', -1.1, 1.1, 2.86, 2.94, .04, .1, drop='k')))
    for i in range(6): x = -7.5 + i * 3; K.box('white', x - .42, x + .42, .3, 4, -.5, 0, drop='kb'); K.turn('white', [(.55, 5.4), (.55, 5.7), (.42, 5.85), (.4, 9), (.34, 15.2), (.44, 15.4), (.6, 16), (.62, 16.3)], 10, x, 0, .05); K.box('white', x - .66, x + .66, 16.3, 16.5, -.5, .7, drop='k')
    K.prism('maroon', 'x', [(-.5, 4.1), (1.8, 4.1), (1.9, 4.3), (1.9, 5.2), (1.7, 5.4), (-.5, 5.6)], -7.6, 7.6); K.prism('gold', 'x', [(1.9, 5.2), (2.0, 5.24), (2.0, 5.34), (1.7, 5.42)], -7.7, 7.7)
    for i in range(18): x = -7.4 + i * 14.8 / 17; K.turn('lamp', [(0, 0), (.1, .1), (0, .2)], 4, x, 3.9, 1.8); K.turn('lamp', [(0, 0), (.1, .1), (0, .2)], 4, x, 5.38, 1.86)
    for x in (-7.3, 7.3): K.beam('ironDark', (x, 7.6, -.5), (x, 5.4, 1.6), .08)
    K.prism('stone', 'x', [(-.6, y - .4), (.72, y - .4), (.8, y), (1.1, y + .3), (1.1, y + .5), (-.6, y + .6)], -8, 8); K.prism('stone', 'z', [(-7.9, y + .5), (7.9, y + .5), (0, y + 4.3)], -1.2, .3); [K.prism('stone', 'z', [(s * 8.2, y + .5), (s * 8.2, y + .85), (0, y + 4.95), (0, y + 4.45)], -1.2, 1.0) for s in PM]
    for s in PM: K.turn('gold', [(0, 0), (.55, .16), (.4, .8), (.26, 1.2), (0, 1.3)], 7, s * 2.4, y + .9, .4); K.beam('gold', (s * 1.9, y + 1.4, .45), (s * 5.4, y + .95, .45), .34, .3, 3, .1)
    K.prism('gold', 'z', disc(1.05, 0, y + 2.05, 12), .3, .5, caps=2); K.at(0, y + 4.8, -.2, 0, lambda: K.skin('gold', [turned([(.62, 0), (.5, .5), (.3, 1.3), (.36, 1.7), (.3, 2.05), (.1, 2.25)], 10), blob(.21, (1, 1.15, 1), (0, 2.5, 0)), rod((.2, 2, 0), (.85, 2.9, .1), .1, .07), rod((-.25, 2, 0), (-.5, 1.4, .3), .1, .08), blob(.3, (.5, 1.2, .3), (.95, 3.1, .1))], .07, 260)); K.prism('slate', 'x', [(0, y + .4), (-14, y + .4), (-14, y + 1), (-7, y + 3.6), (-1.2, y + 1)], -8, 8)
def pub(K): # public house, 8 m wide: a dark bow of joinery, glass cut and lit, three lanterns, a corner turret with its lead cap; it covers the ground floor and carries the turret of a two-storey front
    g = 4.2; w = 4; K.box('joinery', -w, w, -3, .9, -.2, .3, drop='kblr'); [K.box('joinery', x - .7, x + .7, .2, .72, .3, .36, drop='k', bev=.03) for x in (-3, -1.1, 1.1, 3)]; K.sheet('pane', [(-w, .9, .06), (w, .9, .06), (w, 3.1, .06), (-w, 3.1, .06)]); K.prism('joinery', 'x', [(-.1, .9), (.36, .9), (.4, 1), (-.1, 1.06)], -w, w)
    for i in range(9): x = -w + .16 + i * (2 * w - .32) / 8; K.box('joinery', x - .15, x + .15, 1, 2.9, 0, .26, drop='kbt') if i % 2 == 0 else K.turn('joinery', [(.05, 1), (.035, 2), (.06, 3.1)], 5, x, 0, .14); i % 2 == 0 and K.prism('joinery', 'x', [(0, 2.8), (.28, 2.84), (.44, 3.12), (0, 3.14)], x - .19, x + .19)
    K.beam('gold', (-w, 2.45, .1), (w, 2.45, .1), .06); K.box('joinery', -.75, .75, 0, 2.5, .06, .2, drop='kb'); K.box('pane', -.5, .5, 1.1, 2.3, .2, .22, drop='klrbt'); K.box('gold', .3, .38, 1.0, 1.5, .22, .3)
    K.prism('joinery', 'x', [(-.1, 3.1), (.4, 3.1), (.46, 3.2), (.46, 4), (.62, 4.14), (.62, 4.24), (-.1, 4.34)], -w, w); K.prism('gold', 'x', [(.46, 4.0), (.56, 4.02), (.64, 4.16), (.46, 4.14)], -w, w)
    for x in (-2.9, 0, 2.9): K.rod('ironDark', (x, 4.6, .2), (x, 5.0, 1.2), .04, n=4); K.at(x, 3.85, 1.2, 0, lambda: (K.turn('lamp', [(.2, 0), (.42, .75)], 6), K.turn('black', [(0, -.12), (.2, 0)], 6), K.turn('black', [(.48, .75), (.4, .86), (.14, 1.1), (.1, 1.2), (0, 1.45)], 6), [K.beam('gold', (cos(i / 6 * TAU) * .2, 0, sin(i / 6 * TAU) * .2), (cos(i / 6 * TAU) * .43, .75, sin(i / 6 * TAU) * .43), .035) for i in range(6)]))
    y = g + 6.6; K.at(0, 0, -.8, 0, lambda: (K.turn('stone', [(0, y - 4.4), (.9, y - 3.6), (1.5, y - 2.9), (1.8, y - 2.7)], 10), K.turn('brickRed', [(1.7, y - 2.7), (1.7, y + 2.4)], 10), K.turn('stone', [(1.7, y + 2.2), (1.95, y + 2.5), (2.05, y + 2.8), (1.7, y + 2.95)], 10), K.turn('bronze', [(1.85, y + 2.9), (1.9, y + 3.4), (1.6, y + 4.2), (.9, y + 5), (.4, y + 5.4), (.34, y + 6), (.1, y + 6.4), (.05, y + 8), (0, y + 8.1)], 10), [K.at(0, 0, 0, a, lambda: (K.box('white', -.5, .5, y - 1.6, y + 1.2, 1.6, 1.78, drop='kbt'), K.box('window', -.36, .36, y - 1.45, y + 1.0, 1.78, 1.8, drop='klrbt'), K.box('white', -.36, .36, y - .3, y - .22, 1.8, 1.83, drop='klr'))) for a in (-.95, 0, .95)]))
def hoarding(K): # one board of a hoarding, 3.6 m wide: moulded frame, struts behind, a gas reflector above
    K.box('brickDark', -1.8, 1.8, -3, .85, -.5, 0, drop='blr'); K.prism('stoneDark', 'x', [(-.55, .85), (.05, .85), (.05, .95), (-.25, 1.05), (-.55, .95)], -1.8, 1.8, caps=0); K.box('woodDark', -1.8, 1.8, 1, 5.6, -.3, -.1, drop='blr')
    for a in ((-1.7, 1.7, 1.25, 1.4), (-1.7, 1.7, 5.2, 5.35)): K.box('white', *a, -.1, .04, drop='k', bev=.03)
    for s in PM: K.box('white', s * 1.68 - .08, s * 1.68 + .08, 1.25, 5.35, -.1, .04, drop='kbt')
    K.prism('white', 'x', [(-.4, 5.6), (.04, 5.6), (.18, 5.76), (.18, 5.86), (-.4, 5.95)], -1.8, 1.8, caps=0); K.beam('woodDark', (0, 4.6, -.4), (0, 0, -2.8), .2); K.beam('woodDark', (0, 2.2, -.4), (0, 0, -1.4), .14); K.turn('white', [(.13, 0), (.24, .16), (.1, .42), (0, .5)], 6, 1.8, 5.95, -.1); K.rod('ironDark', (0, 5.9, 0), (0, 6.35, .5), .035, n=4); K.rod('ironDark', (0, 6.35, .5), (0, 6.3, 1), .035, n=4); K.turn('ironDark', [(.34, -.14), (.1, .1), (0, .14)], 7, 0, 6.25, 1); K.turn('lamp', [(0, -.2), (.3, -.13)], 7, 0, 6.25, 1)
def chapel(K): # 6 m wide, 9 m deep: rag stone, a rose with real tracery, buttresses, a bellcote under a broach spire
    F = 4.5; y = 6.5; r = 9.8; K.box('stoneDark', -3, 3, -3, y, -F, F - .4, drop='btk'); K.prism('stone', 'z', [(-3, -3), (3, -3), (3, y), (0, r + .5), (-3, y)], F - .6, F, caps=2)
    [K.prism('white', 'z', [(s * 3.2, y - .2), (s * 3.2, y + .15), (0, r + .95), (0, r + .55)], F - .7, F + .14) for s in PM]; K.prism('slate', 'z', [(-3.25, y - .2), (0, r + .2), (3.25, y - .2), (3.2, y + .1), (0, r + .5), (-3.2, y + .1)], -F, F - .6)
    K.at(0, y + .9, F, 0, lambda: (K.prism('white', 'z', disc(1.62, 0, 0, 16), 0, .14, caps=2), K.prism('pane', 'z', disc(1.36, 0, 0, 16), .14, .15, caps=2), [K.beam('stoneDark', (cos(a) * .35, sin(a) * .35, .19), (cos(a) * 1.4, sin(a) * 1.4, .19), .1) for a in [i / 8 * TAU for i in range(8)]], K(('stoneDark'), ring(.44, .13, .1, 8, .2)), [K('stoneDark', extrude('z', disc(.3, cos(a) * 1.08, sin(a) * 1.08, 6), .15, .2, caps=0)) for a in [(i + .5) / 8 * TAU for i in range(8)]]))
    P = [(-1.1, 0), (-1.1, 2.2), (-.7, 3.1), (0, 3.7), (.7, 3.1), (1.1, 2.2), (1.1, 0)]; K.prism('white', 'z', [(-1.55, 0), (-1.55, 2.4), (-1, 3.55), (0, 4.4), (1, 3.55), (1.55, 2.4), (1.55, 0)][::-1] + P, F, F + .4, caps=2); K.sheet('door', [(x, v, F + .05) for x, v in P[::-1]]); [K.beam('ironDark', (s * 1.0, v, F + .09), (s * .15, v, F + .09), .09, .05) for s in PM for v in (.7, 2.0)]; K.box('dark', -.03, .03, 0, 3.6, F + .05, F + .07, drop='kbt'); K.box('stoneDark', -1.7, 1.7, -.5, .15, F, F + .9, drop='kb', bev=.04)
    for s in PM:
        K.prism('stone', 'x', [(F - .3, -3), (F + .8, -3), (F + .8, 2.6), (F + .5, 3.2), (F + .5, 5.6), (F, 6.6), (F - .3, 6.6)], s * 2.7 - .32, s * 2.7 + .32); K.turn('stoneDark', [(.5, 6.6), (.5, 6.9), (0, 8.8)], 4, s * 2.7, 0, F, pi / 4)
        W = [(-.34, 1.7), (-.34, 3.7), (0, 4.4), (.34, 3.7), (.34, 1.7)]; K.at(s * 1.95, 0, F, 0, lambda: (K.prism('white', 'z', [(-.48, 1.55), (-.48, 3.8), (0, 4.7), (.48, 3.8), (.48, 1.55)][::-1], 0, .07, caps=2), K.prism('pane', 'z', W[::-1], .07, .08, caps=2), K.box('white', -.03, .03, 1.7, 4.2, .08, .12, drop='kbt')))
    K.at(0, r - .4, F - 1, 0, lambda: (K.box('stone', -.9, .9, 0, 3, -.9, .9, drop='bt'), [K.at(0, 0, 0, f * pi / 2, lambda: (K.prism('dark', 'z', [(-.42, .9), (.42, .9), (.42, 2), (0, 2.6), (-.42, 2)], .9, .92, caps=2), K.prism('slate', 'z', [(-1.05, 3.1), (1.05, 3.1), (0, 4.4)], .2, 1.02))) for f in range(4)], K.turn('stoneDark', [(1.42, 2.95), (1.5, 3.1), (1.4, 3.2)], 4, ph=pi / 4), K.turn('slate', [(1.4, 3.2), (.9, 4.2), (0, 7.6)], 8, ph=pi / 8), K.beam('gold', (0, 7.5, 0), (0, 8.6, 0), .08), K.beam('gold', (-.26, 8.2, 0), (.26, 8.2, 0), .08)))

PARTS = dict(sign=sign, bayBrick=bayBrick, bayStucco=bayStucco, bayUpper=bayUpper, bayPediment=lambda K: bayStucco(K, 1), bayWorks=bayWorks, bayLoading=lambda K: bayWorks(K, 1), bayArch=bayArch, bayGothic=bayGothic, bayPoor=bayPoor, bayShutters=lambda K: bayPoor(K, 1),
    dentil=dentil, parapet=parapet, balcony=balcony, quoins=quoins, pilaster=pilaster, capital=capital, stringcourse=run('stone', [(0, -.2), (.08, -.18), (.2, -.04), (.2, .06), (0, .12)]), cornice=run('stone', [(0, -.45), (.1, -.42), (.14, -.24), (.3, -.1), (.42, -.04), (.42, .1), (0, .2)]), plinth=run('stoneDark', [(0, -3), (.3, -3), (.3, .3), (.12, .5), (0, .55)]), 
    shop=shop, awning=awning, arcade=arcade, porch=porch, doorPoor=doorPoor, mansard=mansard, mansardPlain=lambda K: mansard(K, 0), roofline=roofline, gableRow=gableRow, gableDutch=gableDutch, gableDock=gableDock, stack3=lambda K: stack(K, 3), stack4=lambda K: stack(K, 4),
    barrel=barrel, urn=urn, furnace=furnace, furnaceCold=lambda K: furnace(K, 0), sawtooth=sawtooth, flue=flue, buttress=buttress, cresting=cresting, turret=turret, theatre=theatre, pub=pub, hoarding=hoarding, chapel=chapel)
LOWS = dict(stack3=.2, stack4=.2, barrel=.5, gableDock=.3, flue=.25, dentil=.3, mansard=.3, mansardPlain=.3, sawtooth=.2, buttress=.35, cresting=.4)
export({**{n: model(f) for n, f in PARTS.items()}, **lights(PARTS, **LOWS)}, 'london_houses', air={n + 'Far' for n in LOWS} | set(PARTS) - set('shop arcade porch doorPoor furnace furnaceCold plinth theatre pub hoarding chapel'.split()))
