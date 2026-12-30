# People, horses, carriages and street furniture of "london" (Black Smoke), as parts that shapes-london-street.js puts together: a wheel serves every cart, a driver sits on every box. How to run: london.py
# Zones coat, legs, hat, hide, body, spoke, leaf...: dressed by the assembly
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import london
from london import *

# ---------- people, 1.75 m, front towards +x; seated: the seat at y = 0.35 ----------
def person(K, kind, skirt=0, sit=0, pose=0, cheer=0): # cheer: the arms in the air
    y = -.45 if sit else 0; S = lambda P: [(r, h + y) for r, h in P]
    if skirt and not sit: K.turn('legs', [(.44, 0), (.4, .08), (.3, .55), (.2, 1.0)], 9, sx=1.05); K.box('legs', -.36, -.14, .62, .98, -.14, .14, drop='b', bev=.07) # a bustle
    elif sit:
        for s in PM: K('legs', hose([(-.05, .4, s * .1), (.42, .42, s * .13), (.46, .3, s * .13), (.44, .02, s * .13)], [.11, .095, .08, .065], 6)); K.box('black', .36, .62, -.04, .05, s * .13 - .05, s * .13 + .05, bev=.02)
        if skirt: K('legs', hose([(-.1, .42, 0), (.4, .4, 0), (.52, .05, 0)], [.2, .24, .3], 7))
    else:
        for s in PM: st = s * .1 * pose; K('legs', hose([(0, .9, s * .09), (.03 + st, .48, s * .11), (st * 1.6 - .02, .08, s * .12)], [.11, .08, .065], 6)); K.box('black', st * 1.6 - .1, st * 1.6 + .18, 0, .1, s * .12 - .055, s * .12 + .055, bev=.02)
    body = [turned(S([(.0, .98), (.17, 1.0), (.16, 1.08), (.21, 1.28), (.2, 1.4), (.09, 1.5), (0, 1.5)]) if skirt else S([(0, .72), (.24, .72), (.19, 1.02), (.23, 1.3), (.2, 1.42), (.09, 1.5), (0, 1.5)]), 10, sx=.82, sz=1.12)]
    for s in PM:
        a = (0, y + 1.4, s * .22); b, c = {0: ((-.03, y + 1.13, s * .31), (.12, y + .88, s * .29)), 1: ((.1, y + 1.15, s * .3), (.36, y + 1.06, s * .16)), 2: ((.06, y + 1.12, s * .33), (.24, y + 1.28, s * .14)), 3: ((.06, 1.64, s * .36), (.1, 1.96, s * .3))}[3 if cheer else 1 if sit else 2 if skirt else 0]; body.append(hose([a, b, c], [.085, .07, .055], 6, 3)); K('skin', blob(.052, (1.1, 1, .9), c, sub=1))
    K.skin('coat', body, .035, 110); K('skin', turned(S([(.05, 1.46), (.055, 1.53), (.1, 1.56), (.122, 1.65), (.1, 1.75), (0, 1.78)]), 7)); K.beam('skin', (.1, y + 1.66, 0), (.15, y + 1.62, 0), .035, .05)
    if kind == 'top': K('hat', turned(S([(.16, 1.71), (.23, 1.73), (.23, 1.75), (.14, 1.75), (.125, 1.88), (.145, 2.06), (0, 2.07)]), 9))
    if kind == 'cap': K('hat', turned(S([(.13, 1.69), (.18, 1.75), (.16, 1.8), (0, 1.83)]), 8, .01)); K.prism('hat', 'y', [(.08, -.1), (.08, .1), (.23, .07), (.23, -.07)], y + 1.69, y + 1.71)
    if kind == 'bonnet': K('hat', turned(S([(.12, 1.7), (.25, 1.73), (.24, 1.75), (.13, 1.77), (.11, 1.87), (0, 1.89)]), 9)); K('trim', blob(.07, (1, 1, 1), (-.08, y + 1.83, .09), sub=1), hose([(-.05, y + 1.8, .1), (-.18, y + 1.96, .1), (-.3, y + 1.9, .08)], [.03, .05, .01], 4))
    if kind == 'helmet': K('hat', turned(S([(.15, 1.68), (.19, 1.7), (.15, 1.8), (.09, 1.93), (.03, 1.97), (.03, 2.02), (0, 2.03)]), 8)); K.turn('gold', [(0, 0), (.04, .02), (0, .07)], 5, .15, y + 1.79)
    if kind == 'bowler': K('hat', turned(S([(.14, 1.7), (.21, 1.73), (.2, 1.75), (.14, 1.75), (.13, 1.84), (.07, 1.9), (0, 1.91)]), 9))
    if kind in ('top', 'bowler') and not sit and not cheer: K('white', extrude('x', [(-.05, y + 1.3), (.05, y + 1.3), (.075, y + 1.46), (-.075, y + 1.46)], .12, .18, 2)); K('woodDark', rod((.16, y + .88, .29), (.3, 0, .32), .018, n=4))
    if kind == 'cap' and not sit: K('white', extrude('x', [(-.13, y + .75), (.13, y + .75), (.1, y + 1.25), (-.1, y + 1.25)], .17, .215, 2))

def horse(K): # a cart horse of 2.3 m to the ears, at a trot, its collar and traces
    K.skin('hide', [blob(.37, (1.15, 1, .86), (-.62, 1.3, 0)), blob(.36, (1.7, .95, .85), (-.05, 1.25, 0)), blob(.36, (1.05, 1.12, .84), (.52, 1.32, 0)), hose([(.6, 1.42, 0), (.92, 1.82, 0), (1.12, 2.1, 0)], [.27, .19, .14], 8, 3), hose([(1.08, 2.1, 0), (1.3, 1.96, 0), (1.56, 1.72, 0)], [.14, .125, .085], 7, 3)] +
        [hose(P, [.17, .1, .062, .055, .07], 6, 3) for P in ([(.58, 1.12, .17), (.72, .82, .17), (.92, .62, .17), (.8, .34, .17), (.76, .2, .17)], [(.55, 1.12, -.17), (.52, .8, -.17), (.52, .56, -.17), (.46, .26, -.17), (.44, .12, -.17)], [(-.72, 1.14, -.17), (-.58, .86, -.17), (-.72, .6, -.17), (-.6, .3, -.17), (-.55, .12, -.17)], [(-.74, 1.14, .17), (-.78, .86, .17), (-1.0, .62, .17), (-1.06, .34, .17), (-1.12, .16, .17)])], .045, 330)
    for x, y, z, a in ((.74, .08, .17, -.5), (.43, 0, -.17, 0), (-.54, 0, -.17, 0), (-1.14, .06, .17, -.6)): K('black', rod((x, y, z), (x - .03 + a * .06, y + .14, z), .1, .07, 7, 3))
    for s in PM: K('hide', rod((1.1, 2.2, s * .07), (1.12, 2.36, s * .09), .05, .01, 4)); K('black', blob(.028, (1, 1, .6), (1.28, 2.02, s * .115), sub=1)); K.beam('woodDark', (.62, 1.2, s * .33), (-1.1, 1.1, s * .36), .03, .06)
    K('black', hose([(1.2, 2.24, 0), (1.02, 2.24, 0), (.84, 1.98, 0), (.62, 1.72, 0)], [.03, .07, .08, .03], 5), hose([(-.95, 1.42, 0), (-1.12, 1.3, 0), (-1.2, .95, 0), (-1.14, .6, 0)], [.05, .09, .1, .02], 6))
    K('collar', [solid([[(x + (cos(t) * r * .38), 1.42 + cos(t) * r, sin(t) * r * .82) for t in [i / 10 * TAU for i in range(10)]] for x, r in ((.5, .3), (.5, .44), (.62, .44), (.62, .3))], 0)]); K.turn('gold', [(0, 0), (.04, .03), (.02, .2), (0, .24)], 5, .72, 1.84)
    K('black', hose([(1.18, 2.12, .1), (1.4, 1.86, .1), (1.4, 1.7, .06)], .018, 3), hose([(1.18, 2.12, -.1), (1.4, 1.86, -.1), (1.4, 1.7, -.06)], .018, 3))
def gull(K): # wings in one skin, 2.1 m
    K('white', hose([(-.42, .02, 0), (-.2, .02, 0), (.12, .03, 0), (.34, .05, 0), (.44, .04, 0)], [.03, .1, .11, .07, .02], 6)); K.beam('gold', (.42, .04, 0), (.54, .02, 0), .03)
    for s in PM: K('white', solid([[(-.14, .06, s * .06), (.18, .06, s * .06), (.16, .1, s * .06)], [(-.1, .24, s * .55), (.12, .24, s * .55), (.1, .27, s * .55)], [(-.3, .08, s * 1.05), (-.24, .08, s * 1.05), (-.26, .09, s * 1.05)]]))

# ---------- carriages, front towards +x ----------
def wheel(K, n=10): # radius 1, its hub at the origin, to be scaled in its plane: felloe, iron tyre, tapered spokes
    K('black', ring(1, .13, .1, 14)); K('spoke', [bar((cos(a) * .1, sin(a) * .1, 0), (cos(a) * .86, sin(a) * .86, 0), .1, .06, w2=.06) for a in [i / n * TAU for i in range(n)]], extrude('z', disc(.15, n=7), -.14, .14))
def bus(K): # horse omnibus: tumblehome body, curved stair behind, knife-board seats on the roof, advertising boards
    P = [(-.62, .72), (.62, .72), (.86, 1.05), (.92, 1.62), (.84, 2.5), (-.84, 2.5), (-.92, 1.62), (-.86, 1.05)]; K.prism('body', 'x', P[:4] + P[6:], -3.6, -.02); K.prism('white', 'x', [(.92, 1.62), (.84, 2.5), (-.84, 2.5), (-.92, 1.62)], -3.6, -.02, caps=3)
    for s in PM:
        K.beam('gold', (-3.62, 1.62, s * .93), (0, 1.62, s * .93), .05, .05); K.beam('gold', (-3.6, 1.06, s * .875), (0, 1.06, s * .875), .03, .03)
        for i in range(5): x = -3.42 + i * .7; K('body', bar((x - .07, 1.62, s * .925), (x - .07, 2.5, s * .845), .1, .05)); K.sheet('pane', [(x, 1.72, s * .925), (x + .54, 1.72, s * .925), (x + .54, 2.36, s * .866), (x, 2.36, s * .866)][::s])
        K.box('body', -3.75, .1, 2.68, 3.2, s * .98 - .03, s * .98 + .03, bev=.02); K.box('gold', -3.6, -.05, 2.76, 3.12, s * 1.02 - .01, s * 1.02 + .01, drop='k' if s > 0 else 'f'); K.box('woodDark', -3.4, -.25, 2.68, 3.0, s * .22 - .2, s * .22 + .2, drop='b', bev=.03)
    K.box('body', -3.85, .3, 2.5, 2.68, -1.02, 1.02, bev=.05); K.box('woodDark', -3.4, -.25, 3.0, 3.5, -.05, .05, bev=.02); K.box('body', .0, .75, 2.02, 2.12, -.55, .55, bev=.03); K.beam('body', (.0, 2.1, 0), (.75, 1.55, 0), 1.0, .06, 3); K.box('woodDark', .05, .5, 2.12, 2.42, -.45, .45, drop='b', bev=.04)
    for i in range(7): a = i * .34; K.box('woodDark', -4.45 + sin(a) * .42 + i * .08, -4.1 + sin(a) * .42 + i * .08, .5 + i * .34, .55 + i * .34, .1 + i * .05, .75 + i * .03, bev=.015)
    K('gold', hose([(-4.4, .6, .82), (-4.35, 1.5, .85), (-3.95, 2.4, .95), (-3.75, 3.3, .98)], .025, 4), hose([(-4.5, .6, .1), (-4.45, 1.6, .15), (-4.0, 2.6, .3), (-3.8, 3.4, .4)], .025, 4)); K.box('woodDark', -4.5, -3.6, .42, .5, -.7, .8, bev=.03)
    K.box('ironDark', -3.5, -.1, .6, .74, -.4, .4, bev=.03); [K('ironDark', hose([(x - .45, .7, s * .82), (x, .6, s * .82), (x + .45, .7, s * .82)], .035, 4)) for x in (-2.8, -.5) for s in PM]; K.beam('woodDark', (0, .75, 0), (3.4, 1.1, 0), .1, .1, 3, .06); K.beam('woodDark', (1.1, .95, -.9), (1.1, .95, .9), .08, .08, 3); [K('lamp', extrude('x', disc(.09, s * .75, 1.85, 6), .02, .12)) for s in PM]
def cab(K): # hansom: a curved body hung between its shafts, the driver's seat behind the roof
    P = [(-1.92, 1.0), (-1.75, .72), (-1.0, .58), (-.62, .62), (-.3, 1.0), (-.36, 1.32), (-.66, 1.42), (-.62, 2.45), (-.85, 2.6), (-1.7, 2.62), (-1.9, 2.4), (-2.02, 1.6)]; K.prism('black', 'z', P, -.6, .6, bev=.03)
    for s in PM: K.prism('pane', 'z', [(-1.62, 1.6), (-.9, 1.6), (-.88, 2.3), (-1.0, 2.4), (-1.52, 2.4), (-1.62, 2.28)], s * .6, s * .615); K.prism('gold', 'z', [(-1.7, 1.42), (-.7, 1.42), (-.7, 1.47), (-1.7, 1.47)], s * .6, s * .62); K('woodDark', hose([(-1.6, .85, s * .5), (-.2, .92, s * .5), (.7, 1.2, s * .48), (2.3, 1.18, s * .44)], [.05, .05, .045, .03], 5, 3)); K('gold', extrude('x', disc(.1, s * .72, 1.72, 8), -.52, -.38)); K('lamp', extrude('x', disc(.075, s * .72, 1.72, 8), -.38, -.36)); K('ironDark', hose([(-1.75, .8, s * .72), (-1.2, .68, s * .72), (-.65, .8, s * .72)], .035, 4))
    K.sheet('pane', [(-.6, 1.5, -.5), (-.6, 1.5, .5), (-.6, 2.35, .5), (-.6, 2.35, -.5)][::-1]); K.box('black', -2.45, -1.95, 2.2, 2.3, -.36, .36, bev=.03); K('ironDark', hose([(-2.4, 2.2, .3), (-2.5, 1.5, .3), (-1.95, 1.0, .3)], .03, 4), hose([(-2.4, 2.2, -.3), (-2.5, 1.5, -.3), (-1.95, 1.0, -.3)], .03, 4)); K('rope', hose([(-2.0, 2.75, 0), (-.5, 2.9, 0), (1.5, 1.95, 0)], .012, 3))
def dray(K): # brewer's flat cart: planked bed on two bearers, stakes and chains, a box for the driver
    [K.box('plank', -3.6, .3, 1.08, 1.18, -1 + i * .4 + .01, -.6 + i * .4 - .01, drop='b', bev=.015) for i in range(5)]; [K.box('body', -3.6, .3, .92, 1.08, s * .7 - .08, s * .7 + .08, bev=.02) for s in PM]
    for s in PM: [K.beam('body', (x, 1.1, s * .97), (x, 1.95, s * 1.04), .08, .08, 2) for x in (-3.5, -2.3, -1.1, .1)]; [K('ironDark', hose([(a, 1.85, s * 1.03), (a + .6, 1.6, s * 1.03), (a + 1.2, 1.85, s * 1.03)], .022, 3)) for a in (-3.5, -2.3, -1.1)]; [K('ironDark', hose([(x - .45, .92, s * .8), (x, .75, s * .8), (x + .45, .92, s * .8)], .035, 4)) for x in (-2.8, -.4)]
    K.box('body', .0, .45, 1.18, 1.55, -.6, .6, bev=.03); K.beam('body', (.45, 1.2, 0), (.85, 1.0, 0), 1.1, .06, 3); [K('woodDark', hose([(.3, .95, s * .4), (1.2, 1.1, s * .5), (2.7, 1.2, s * .46)], [.05, .045, .03], 5, 3)) for s in PM]
def pump(K): # steam fire engine: brass boiler with its rivets and dome, flywheel pump, coiled hose, bell
    for s in PM: K('maroon', hose([(-3.1, .95, s * .5), (-1.4, .95, s * .5), (-.9, 1.25, s * .5), (.7, 1.25, s * .5)], .08, 6, 3)); K.beam('gold', (-1.35, 1.52, s * .6), (.65, 1.52, s * .6), .03, .03)
    K.turn('gold', [(.5, .75), (.62, .85), (.62, 1.0), (.58, 1.05), (.58, 2.2), (.64, 2.25), (.64, 2.35), (.5, 2.5), (.28, 2.65), (.22, 2.72), (.21, 3.2), (.3, 3.32), (.27, 3.4), (.18, 3.4)], 12, -2.3); K.turn('maroon', [(.595, 1.35), (.6, 1.4), (.6, 1.85), (.595, 1.9)], 12, -2.3); K.turn('black', [(.24, 3.38), (0, 3.39)], 8, -2.3)
    K.box('maroon', -1.45, .75, 1.3, 1.95, -.55, .55, bev=.06); K.box('gold', -1.2, .5, 1.48, 1.78, .55, .565, drop='k'); K.box('gold', -1.2, .5, 1.48, 1.78, -.565, -.55, drop='f'); K.box('woodDark', -1.35, .6, 1.95, 2.05, -.65, .65, bev=.03); K.at(-1.62, 1.5, 0, 0, lambda: (K('maroon', ring(.36, .07, .08, 12, .36)), K('gold', [bar((0, 0, .36), (cos(a) * .3, sin(a) * .3, .36), .05) for a in (0, 1.05, 2.1, 3.14, 4.19, 5.24)], extrude('z', disc(.12, n=8), -.3, .3)), K('straw', ring(.34, .16, .2, 12, -.45))))
    K.turn('gold', [(.02, .34), (.06, .3), (.1, .1), (.16, 0)], 8, .62, 2.05); K.beam('woodDark', (.6, .9, 0), (3.5, 1.1, 0), .09, .09, 3, .06)
def barrel(K): K.turn('wood', [(.27, 0), (.35, .18), (.38, .45), (.35, .72), (.27, .9)], 9); K.turn('woodDark', [(.27, .87), (0, .87)], 9); [K('ironDark', turned([(a - .005, h), ((a + b) / 2 + .014, h + .035), (b - .005, h + .07)], 9)) for a, b, h in ((.285, .305, .05), (.352, .365, .2), (.365, .352, .62), (.305, .285, .78))]

# ---------- goods ----------
def crate(K): # 1 m: planks between battens
    if london.LOW: K.box('plank', -.5, .5, 0, 1, -.5, .5, drop='b'); return
    K.box('plank', -.47, .47, .03, .95, -.47, .47)
    for f in range(4): K.at(0, 0, 0, f * pi / 2, lambda: ([K.box('wood', -.5, .5, a, a + .14, .46, .5, drop='k') for a in (0, .86)], [K.box('wood', s * .43 - .07, s * .43 + .07, .14, .86, .46, .5, drop='kbt') for s in PM], K.beam('wood', (-.36, .16, .48), (.36, .84, .48), .12, .03)))
def bale(K): K.box('cloth', -.5, .5, 0, 1, -.5, .5, bev=.12); [K.box('rope', x - .03, x + .03, -.01, 1.02, -.52, .52) for x in (-.24, .24)]
def sack(K): K.skin('rope', [blob(.5, (1.1, .5, .72), (0, .24, 0), .12, 2), blob(.16, (1, .7, .7), (.52, .3, 0)), blob(.14, (1, .7, .7), (-.54, .26, 0))], .07, 90)
def basket(K): K.turn('straw', [(.3, 0), (.38, .32), (.42, .36), (.38, .4), (.33, .32)], 9); [K('fruit', blob(.11, (1, 1, 1), (cos(i * 2.4) * .06 * i ** .8, .4 - .012 * i, sin(i * 2.4) * .06 * i ** .8), sub=1)) for i in range(7)]
def carcass(K): K('clay', turned([(0, 0), (.13, .06), (.25, .3), (.2, .7), (.23, .95), (.1, 1.2)], 7, sx=.7)); K('white', turned([(.1, .25), (.2, .45), (.15, .8)], 5, .06, 0, .02, sx=.6, sz=.7)); K('ironDark', hose([(0, 1.2, 0), (.05, 1.32, 0), (0, 1.42, 0)], .02, 4))
def stall(K): # a trader's barrow of the market, 4.8 m: trestle table, cloth, striped canopy on four poles, scales
    K.box('white', -2.35, 2.35, .92, 1.0, -.95, .95, bev=.03); K.sheet('white', [(-2.35, .55, .97), (2.35, .55, .97), (2.35, .94, .96), (-2.35, .94, .96)]); [K.beam('woodDark', (x + s * .3, 0, z), (x - s * .3, .92, z), .08) for x in (-1.7, 1.7) for z in (-.7, .7) for s in PM]; K.box('wood', -2.2, 2.2, .3, .36, -.8, .8, bev=.02)
    for x in (-2.35, 2.35): K('woodDark', rod((x, 0, 1.3), (x, 2.92, 1.3), .05, n=5), rod((x, 0, -1.1), (x, 3.6, -1.1), .05, n=5))
    P = [(-1.2, 3.62), (0, 3.42), (.9, 3.16), (1.5, 2.9)]
    for (a, b), (c, d) in zip(P, P[1:]): K.sheet('awning', [(-2.5, d, c), (2.5, d, c), (2.5, b, a), (-2.5, b, a)], 1)
    for i in range(10): x = -2.5 + i * .5; K.sheet('awning', [(x, 2.9, 1.5), (x, 2.72, 1.52), (x + .25, 2.62, 1.52), (x + .5, 2.72, 1.52), (x + .5, 2.9, 1.5)], 1)
    K.beam('ironDark', (-2.35, 2.75, .2), (2.35, 2.75, .2), .05); K('gold', rod((1.9, 1.0, .5), (1.9, 1.5, .5), .02, n=4), turned([(.0, 0), (.16, .03), (.18, .08)], 7, 1.68, 1.12, .5), turned([(.0, 0), (.16, .03), (.18, .08)], 7, 2.12, 1.18, .5)); K.beam('gold', (1.68, 1.42, .5), (2.12, 1.48, .5), .025)
def shopfrontArch(K): # what closes an arch of the viaduct, 8.8 m: weatherboards, a pair of ledged doors, a glazed bay, a lantern
    [K.box('body', -4.4, 4.4, y, y + .42, -.2, -.02 + .03 * (i % 2), drop='kb', bev=0) for i, y in enumerate([.0 + .44 * j for j in range(10)])]; K.box('stoneDark', -4.4, 4.4, -3, 0, -.2, .1, drop='kb')
    for s in PM: K.box('woodDark', -1.1 + s * .76 - .72, -1.1 + s * .76 + .72, 0, 3.3, .02, .1, drop='kb'); [K.box('ironDark', -1.1 + s * .76 - .66, -1.1 + s * .76 + .5, y, y + .08, .1, .14, drop='k') for y in (.5, 2.6)]; K.beam('woodDark', (-1.1 + s * 1.36, .6, .11), (-1.1 + s * .16, 2.6, .11), .14, .04)
    K.box('woodDark', -2.8, .6, 3.3, 3.5, 0, .2, drop='k', bev=.03); K.box('body', .95, 3.95, .2, 1.1, 0, .3, drop='k', bev=.03); K.box('pane', 1.05, 3.85, 1.1, 3.1, 0, .2, drop='kbt'); [K.box('body', x - .04, x + .04, 1.1, 3.1, .2, .27, drop='kbt') for x in (1.09, 1.78, 2.45, 3.12, 3.81)]; K.box('body', 1.05, 3.85, 2.1, 2.16, .2, .25, drop='k'); K.prism('slate', 'x', [(0, 3.1), (.45, 3.1), (0, 3.45)], .9, 4.0)
    K.box('gold', -4.3, 4.3, 3.72, 4.2, .0, .06, drop='k'); K.box('body', -4.2, 4.2, 3.78, 4.14, .06, .08, drop='k'); K('ironDark', hose([(.75, 3.6, 0), (.75, 3.75, .3), (.75, 3.62, .5)], .025, 4)); K.turn('lamp', [(.1, 0), (.17, .3)], 6, .75, 3.15, .5); K.turn('black', [(.2, .3), (.06, .42), (0, .5)], 6, .75, 3.15, .5)

# ---------- street furniture ----------
def lamp(K): # gas lamp: moulded base, fluted shaft, ladder bar, glazed lantern under its ventilator
    K.turn('ironGreen', [(.3, -3), (.3, .12), (.24, .18), (.22, .5), (.27, .56), (.2, .66), (.13, .8), (.16, .86), (.09, .95), (.07, 3.2), (.12, 3.28), (.12, 3.36), (.06, 3.45), (.05, 3.7)], 6); K('ironGreen', rod((0, 3.3, -.45), (0, 3.3, .45), .03, n=5, caps=3), [bar((0, 3.45, 0), (cos(a) * .16, 3.72, sin(a) * .16), .03) for a in (0, pi / 2, pi, 3 * pi / 2)])
    K.turn('lamp', [(.16, 3.72), (.29, 4.3)], 4, ph=0); [K.beam('black', (cos(a) * .165, 3.72, sin(a) * .165), (cos(a) * .3, 4.3, sin(a) * .3), .035) for a in (0, pi / 2, pi, 3 * pi / 2)]; K.turn('black', [(0, 3.66), (.19, 3.7), (.17, 3.74)], 4); K.turn('black', [(.31, 4.27), (.36, 4.31), (.2, 4.5), (.11, 4.54), (.13, 4.66), (.06, 4.72), (.03, 4.86), (0, 4.9)], 4)
def tree(K, k): # plane tree of the squares: a forked trunk with roots, branches under each mass of leaves
    a0 = hsh(k) * 6; wood = [rod((0, -.6, 0), (0, 1.2, 0), .42, .32), rod((0, 1.1, 0), (0, 3.6, 0), .32, .26)] + [hose([(cos(a) * .15, .5, sin(a) * .15), (cos(a) * .5, .12, sin(a) * .5), (cos(a) * .85, -.2, sin(a) * .85)], [.2, .13, .06], 5, 3) for a in (a0, a0 + 1.7, a0 + 3.2, a0 + 4.6)]; K('woodDark', rod((0, -3, 0), (0, -.5, 0), .42))
    for i in range(6):
        b = a0 + i * 1.05; r = 0 if i == 5 else 1.9 + hsh(k, i) * 1.1; x, z = cos(b) * r, sin(b) * r; y = 9.2 if i == 5 else 5.9 + 2 * hsh(k, i, 1); q = 1.7 + hsh(i, k, 2) * .6 + (.3 if i == 5 else 0); m = (x * .45, 4.4 + (y - 5) * .35, z * .45); wood.append(hose([(0, 3.3, 0), m, (x * .95, y, z * .95)], [.22, .14, .07], 5, 3))
        o = bake(obj(K.put(blob(q, (1.12, .82, 1.12), (x, y + .5, z), .55, .75, k * 9 + i, sub=3))), ('DECIMATE', dict(ratio=.085 if i % 2 else .075))); K.o.append(('leaf' if i % 2 else 'leafDark', o))
    K.skin('woodDark', wood, .1, 170)
def bollard(K): K.turn('ironDark', [(.42, -3), (.42, .06), (.32, .14), (.25, .3), (.23, .72), (.34, .8), (.44, .9), (.43, 1.05), (.3, 1.15), (0, 1.2)], 10)
def rope(K): K('rope', hose([(-3.7, .85, 0), (-2.2, .3, .15), (0, .1, .25), (2.2, .3, .15), (3.7, .85, 0)], .05, 5)) # from one bollard to the next, 8 m
def signFrame(K): # bend sign, 3.2 x 1.6 m: a moulded frame on two turned iron posts, a red lantern on top; the board is drawn by the assembly
    K.box('woodDark', -1.6, 1.6, 1.5, 3.1, -.06, .05, drop='f'); K.prism('maroon', 'x', [(-.12, 3.1), (.12, 3.1), (.18, 3.18), (.18, 3.24), (-.12, 3.28)], -1.72, 1.72); K.prism('maroon', 'x', [(-.1, 1.4), (.12, 1.4), (.12, 1.52), (-.1, 1.52)], -1.72, 1.72); [K.box('maroon', s * 1.6 - .06, s * 1.6 + .06, 1.52, 3.1, -.1, .12, drop='bt') for s in PM]
    for s in PM: K.turn('ironDark', [(.16, -3), (.16, .1), (.1, .2), (.08, 1), (.11, 1.05), (.08, 1.1), (.08, 3.3), (.14, 3.34), (.06, 3.42), (.1, 3.5), (0, 3.66)], 7, s * 1.78); K('ironDark', hose([(s * 1.75, .9, 0), (s * 1.5, 1.2, 0), (s * 1.1, 1.42, 0)], .03, 4))
    lantern(K, 0, 3.26, 0)
def lantern(K, x, y, z): # red warning lantern, 0.55 m
    K.at(x, y, z, 0, lambda: (K.turn('black', [(.16, 0), (.16, .04), (.11, .06)], 6), K.turn('lampRed', [(.11, .06), (.15, .18), (.12, .32)], 6), K.turn('black', [(.17, .31), (.1, .4), (.05, .42), (.05, .47), (0, .5)], 6), K('black', hose([(-.12, .36, 0), (0, .62, 0), (.12, .36, 0)], .012, 3))))
def barrier(K): # 4 m of the great barrage: a framed board (drawn by the assembly) between rails, a post with its strut and lantern at its left end
    K.box('woodDark', -2, 2, .12, 2.12, .08, .26, drop='flr'); K.prism('white', 'x', [(.0, 2.1), (.36, 2.1), (.42, 2.18), (.42, 2.26), (.21, 2.36), (.0, 2.26)], -2, 2, caps=0); K.prism('maroon', 'x', [(0, 0), (.44, 0), (.44, .12), (.34, .2), (0, .2)], -2, 2, caps=0); post(K, -2)
def post(K, x=0): K.box('woodDark', x - .13, x + .13, -3, 2.62, -.1, .46, drop='b', bev=.03); K.beam('woodDark', (x, 1.9, -.05), (x, 0, -.95), .16, .12); K.box('woodDark', x - .16, x + .16, 0, .14, -1.1, .55, bev=.03); K.prism('maroon', 'x', [(-.18, 2.62), (.54, 2.62), (.54, 2.7), (.18, 2.82), (-.18, 2.7)], x - .2, x + .2); K.at(x, 0, .18, 0, lambda: lantern(K, 0, 2.78, 0))
def fence(K): # 3 m of closed street: two boards
    K.box('board', -1.5, 1.5, .95, 1.35, -.05, .05, drop='lr', bev=0); K.box('board', -1.5, 1.5, .5, .78, -.05, .05, drop='lr')
def trestle(K): # what carries them, with its lantern
    [K.beam('woodDark', (s * .02, 1.62, 0), (s * .06, 0, s * .42), .1, .1) for s in PM]; K.box('woodDark', -.07, .07, .3, .4, -.34, .34, bev=.02); K.box('woodDark', -.1, .1, 1.5, 1.62, -.1, .1, bev=.02); lantern(K, 0, 1.62, 0)
def flag(K): # on a slanted staff out of a facade: cloth in folds, a white cross under a red one
    K('woodDark', rod((0, 0, 0), (0, 2.45, 2.25), .045, .035, 5)); K('gold', blob(.08, (1, 1.2, 1), (0, 2.5, 2.3), sub=1)); n = 12; w = lambda u: .16 * sin(u * 4.6) * (.25 + u * .4)
    at = lambda u, v, s: (w(u) * (.4 + v * .3) + s, 2.3 - .75 * u - v, 2.1 - .7 * u)
    U = (0, .42, .8, .97, 1.4, 1.57, 1.97, 2.4); V = (0, .95, 1.12, 1.48, 1.65, 2.6)
    for i, (a, b) in enumerate(zip(U, U[1:])):
        for j, (c, d) in enumerate(zip(V, V[1:])): z = 'maroon' if j == 2 or i == 3 else 'white' if j in (1, 3) or i in (2, 4) else 'blue'; q = [at(a, c, 0), at(b, c, 0), at(b, d, 0), at(a, d, 0)]; K.sheet(z, q, 1)
def signal(K): # railway semaphore on its lattice post, 10 m, two arms seen from +z
    [K.beam('white', (x * .28, -3, z * .28), (x * .14, 9.4, z * .14), .08) for x in PM for z in PM]
    for i in range(8): r = .28 - .14 * (i + .5) / 8; y = .4 + i * 1.12; [K.beam('white', (-r, y, z * r), (r, y + 1.12, z * r), .045) for z in PM]; [K.beam('white', (x * r, y, r), (x * r, y + 1.12, -r), .045) for x in PM]
    K.turn('ironRed', [(.26, 9.4), (.26, 9.5), (.1, 9.7), (.14, 9.95), (0, 10.5)], 6)
    for y, a, z in ((8.4, .3, 'lamp'), (6.6, 0, 'lampRed')): K('ironRed', bar((.1, y, .26), (2.1, y - a * 2, .26), .05, .34, 3, .05)); K('white', bar((1.5, y - a * 1.4, .27), (1.72, y - a * 1.62, .27), .05, .36, 3)); K(z, extrude('z', disc(.14, -.42, y, 8), .18, .3)); K('black', extrude('z', [(p[0] - .42, p[1]) for p in disc(.2, 0, y, 8)], .1, .18))
    [K.beam('ironDark', (s * .16 - .6, 0, -.26), (s * .16 - .4, 7, -.26), .05) for s in PM]; [K.beam('ironDark', (-.76 + i * .02, .6 + i * .7, -.26), (-.44 + i * .02, .6 + i * .7, -.26), .035) for i in range(9)]; K.box('plank', -.8, .7, 5.9, 5.98, -.6, .5, bev=.02)
def flare(K): # of the gasworks: a tall pipe stayed by three struts, its burner at 13 m
    K.turn('ironDark', [(.7, -3), (.7, .25), (.45, .4), (.4, 1.4), (.26, 1.8), (.24, 5), (.34, 5.05), (.34, 5.3), (.22, 5.35), (.22, 9), (.32, 9.05), (.32, 9.3), (.22, 9.35), (.22, 12), (.45, 12.2), (.62, 12.5), (.72, 13), (.5, 13), (.3, 12.6)], 10)
    for i in range(3): a = i / 3 * TAU; K('ironRed', rod((0, 9.1, 0), (cos(a) * 2.8, 0, sin(a) * 2.8), .09, n=6)); K.box('stoneDark', cos(a) * 2.8 - .4, cos(a) * 2.8 + .4, -3, .3, sin(a) * 2.8 - .4, sin(a) * 2.8 + .4, drop='b', bev=.06)
    K('ironRed', turned([(1.9, 0), (1.9, .08)], 8, 0, 4.0), [bar((0, 4.04, 0), (cos(a) * 1.9, 4.04, sin(a) * 1.9), .08) for a in (0, 1.05, 2.1, 3.14, 4.19, 5.24)])
def balloon(K): # hot-air balloon, 26 m from the basket to the top: gores that belly out, a painted belt, a net of ropes, the basket and its sandbags
    P = [(1.1, 5.6), (2.0, 6.8), (3.6, 8.8), (5.6, 11.4), (7.1, 14.4), (7.5, 17), (6.9, 20), (5.2, 22.8), (2.8, 24.6), (0, 25.2)]; n = 12
    for (r0, y0), (r1, y1) in zip(P, P[1:]):
        for i in range(n):
            for h in (0, 1): a, b = (i + h * .5) / n * TAU, (i + .5 + h * .5) / n * TAU; f, g = (1, 1.045) if h == 0 else (1.045, 1); q = [(cos(a) * r0 * f, y0, sin(a) * r0 * f), (cos(b) * r0 * g, y0, sin(b) * r0 * g), (cos(b) * r1 * g, y1, sin(b) * r1 * g), (cos(a) * r1 * f, y1, sin(a) * r1 * f)]; K.sheet('gold' if y0 == 14.4 else 'white' if i % 2 else 'maroon', (q[::-1] if r1 else [q[1], q[0], q[2]]))
    K.turn('maroon', [(1.0, 5.5), (1.2, 5.6), (1.1, 5.75)], 12); [K('rope', hose([(cos(a) * 7.55, 16.5, sin(a) * 7.55), (cos(a) * 5.2, 10.4, sin(a) * 5.2), (cos(a) * 1.2, 3.4, sin(a) * 1.2), (cos(a) * .85, 1.2, sin(a) * .85)], .035, 3)) for a in [(i + .5) / 8 * TAU for i in range(8)]]; K('rope', rod((0, 0, 0), (0, -34, 0), .05, n=4), turned([(1.25, 3.35), (1.32, 3.42), (1.25, 3.5)], 10))
    K.turn('straw', [(0, 0), (.78, 0), (.88, .2), (.92, 1.1), (1.0, 1.16), (1.0, 1.26), (.88, 1.26), (.82, .3)], 8, ph=pi / 8); K.turn('woodDark', [(.9, .5), (.94, .52), (.94, .6), (.9, .62)], 8, ph=pi / 8); [K('rope', blob(.17, (.8, 1.3, .8), (cos(a) * 1.05, .72, sin(a) * 1.05), sub=1)) for a in [i / 6 * TAU for i in range(6)]]
def paper(K): # a sheet that flutters, curled
    P = [(-.32, .03), (-.12, -.02), (.1, .01), (.32, .09)]
    for (a, b), (c, d) in zip(P, P[1:]): K.sheet('white', [(-.24, b, a), (.24, b + .02, a), (.24, d + .02, c), (-.24, d, c)][::-1], 1)

KINDS = [('top', 0), ('cap', 0), ('bonnet', 1), ('helmet', 0), ('bonnet', 1), ('bowler', 0)]
PARTS = dict(horse=horse, gull=gull, wheel=wheel, bus=bus, cab=cab, dray=dray, pump=pump, barrel=barrel, crate=crate, bale=bale, sack=sack, basket=basket, carcass=carcass, stall=stall, archShop=shopfrontArch, lamp=lamp, bollard=bollard, rope=rope, signFrame=signFrame, barrier=barrier, post=post, fence=fence, trestle=trestle, flag=flag, signal=signal, flare=flare, balloon=balloon, paper=paper)
for i, (h, s) in enumerate(KINDS): PARTS['walk%d' % i] = lambda K, h=h, s=s, i=i: person(K, h, s, pose=1 if i % 2 else -1); PARTS['sit%d' % i] = lambda K, h=h, s=s: person(K, h, s, 1)
for i in (1, 2, 5): PARTS['cheer%d' % i] = lambda K, h=KINDS[i][0], s=KINDS[i][1]: person(K, h, s, cheer=1)
for k in range(3): PARTS['tree%d' % k] = lambda K, k=k: tree(K, k)
LOWS = dict(horse=.06, wheel=.09, bus=.09, cab=.08, dray=.09, pump=.08, barrel=.06, crate=.08, bale=.1, sack=.08, basket=.06, carcass=.06, stall=.08, archShop=.09, lamp=.07, bollard=.08, rope=.1, signFrame=.07, barrier=.08, post=.08, trestle=.07, signal=.08, flare=.1, **{n: .045 for n in PARTS if n[:-1] in ('walk', 'sit')})
export({**{n: model(f) for n, f in PARTS.items()}, **lights(PARTS, **LOWS)}, 'london_street', air={'wheelFar', 'basketFar', 'carcassFar', 'gull', 'paper', 'balloon', 'basket', 'carcass', 'flag', 'wheel'})
