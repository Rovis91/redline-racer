# The places of "orbital" (Orbital Junk 2186): the landmarks of the six zones, the modules its rows of machines, racks, modules and solar wings are stacked from, the bays of its halls, its tubes and coils, the dead panels and what stands behind their shields.
# Frame of the game, as in london.py whose kit it uses: metres, x along the length of the volume, y up, the front towards +z, origin at the foot in the middle. What the road goes through (gate, lock, mouths): x along the road, z across it.
# A zone is a colour of shapes-orbital-places.js (INK), or a matter and a colour (corr_orange, wind_copper), or a drawing fitted to the piece by its height (win_warm, hz, rail), or a written cell (word_RECYCLAGE). windx_, windy_, windz_: strands wound round that axis.
# Cyan belongs to the live coils of the road: no lamp here is cyan.
#   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/blender/orbital-places.py -- src/maps/orbital/shapes-orbital-places-blender.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import london; from london import *
PARTS = {}; FAR = {}; AIR = set() # FAR: { part: detail its light version may lose, metres }; AIR: what hangs or floats, no shadow from a ground
def part(far=0, air=0):
    def reg(f): PARTS[f.__name__] = f; far and FAR.update({f.__name__: far}); air and AIR.update((f.__name__, f.__name__ + 'Far')); return f
    return reg

# ---------- pieces ----------
def to_x(bm): # what was turned round y now lies along x
    for v in bm.verts: x, y, z = v.co; v.co = Vector((y, -x, z))
    return bm
def to_z(bm):
    for v in bm.verts: x, y, z = v.co; v.co = Vector((x, -z, y))
    return bm
def shift(bm, x, y, z):
    for v in bm.verts: v.co += Vector((x, y, z))
    return bm
def lie(K, zone, P, n=12, x=0, y=0, z=0): K(zone, shift(to_x(turned(P, n, ph=pi / n)), x, y, z)) # a profile [(radius, x), ...] along x
def face(K, zone, P, n=12, x=0, y=0, z=0): K(zone, shift(to_z(turned(P, n, ph=pi / n)), x, y, z)) # the same along z
def hoop(K, zone, r, w, d, n=24, x=0, y=0, z=0): bm = ring(r, w, d, n); [setattr(v, 'co', Vector((v.co.z + x, v.co.y + y, -v.co.x + z))) for v in bm.verts]; K(zone, bm) # a rim standing across x
def dished(r, a, b, k=.35): return [(0, a), (r * .55, a + r * k * .2), (r * .88, a + r * k * .6), (r, a + r * k), (r, b - r * k), (r * .88, b - r * k * .6), (r * .55, b - r * k * .2), (0, b)] # a vessel from a to b with round ends
def tank(K, zone, r, x0, x1, y, z, n=12, bands=2, band='steel', k=.35): # lying along x
    lie(K, zone, dished(r, x0, x1, k), n, 0, y, z)
    for i in range(bands): lie(K, band, [(r, -.2), (r + .15, -.2), (r + .15, .2), (r, .2)], n, x0 + r * k + .4 + (x1 - x0 - 2 * r * k - .8) * (i + .5) / bands, y, z)
def vessel(K, zone, r, y0, y1, x, z, n=12, bands=2, band='steel', k=.35): # standing
    K.turn(zone, dished(r, y0, y1, k), n, x, 0, z); [K.turn(band, [(r, -.2), (r + .15, -.2), (r + .15, .2), (r, .2)], n, x, y0 + r * k + .4 + (y1 - y0 - 2 * r * k - .8) * (i + .5) / bands, z) for i in range(bands)]
def pipe(K, P, r, zone='steel', n=8, fl=0, fz='slate'): # a bent pipe; fl: a flange every fl metres of its straight runs
    K(zone, hose(P, r, n))
    if fl and not london.LOW:
        for a, b in zip(P, P[1:]):
            a, b = Vector(a), Vector(b); l = (b - a).length; d = (b - a) / l
            for i in range(1, int(l / fl) + 1): p = a + d * (i * fl - fl / 2); K(fz, rod(tuple(p - d * .12), tuple(p + d * .12), r * 1.35, n=n, caps=3))
def truss(K, a, b, w, h, bay, zone='steel', t=.35, thin=0): # a lattice beam of four chords
    a, b = Vector(a), Vector(b); s, u = frame(a, b); L = (b - a).length; n = max(1, round(L / bay)); c = lambda i, j, k: tuple(a + (b - a) * k / n + s * i * w / 2 + u * j * h / 2); t2 = thin or t * .6
    for i in PM:
        for j in PM: K.beam(zone, c(i, j, 0), c(i, j, n), t)
    if london.LOW: n = max(1, n // 2)
    for k in range(n):
        f = PM[k % 2]
        for i in PM: K.beam(zone, c(i, -f, k), c(i, f, k + 1), t2); K.beam(zone, c(-f, i, k), c(f, i, k + 1), t2)
        if not london.LOW: [K.beam(zone, c(i, -1, k), c(i, 1, k), t2) for i in PM]; [K.beam(zone, c(-1, i, k), c(1, i, k), t2) for i in PM]
def rails(K, x0, x1, z0, z1, y, sides='fklr', h=1.2): # a railing round a deck, lit by nothing: it reads by its yellow top bar
    for s, p, q in (('f', (x0, z1), (x1, z1)), ('k', (x0, z0), (x1, z0)), ('l', (x0, z0), (x0, z1)), ('r', (x1, z0), (x1, z1))):
        if s in sides: K.sheet('rail', [(p[0], y, p[1]), (q[0], y, q[1]), (q[0], y + h, q[1]), (p[0], y + h, p[1])])
def deck(K, x0, x1, y, z0, z1, sides='fklr', zone='slate', t=.4, edge='hz'): # a walkway: plate, edge strip, railing
    K.box(zone, x0, x1, y - t, y, z0, z1); rails(K, x0 + .1, x1 - .1, z0 + .1, z1 - .1, y, sides)
    if edge: 'f' in sides and K.box(edge, x0, x1, y - t, y, z1, z1 + .06, drop='klr'); 'k' in sides and K.box(edge, x0, x1, y - t, y, z0 - .06, z0, drop='flr')
def legs(K, x0, x1, z0, z1, y0, y1, w=.6, zone='steel', nx=2, step=8, brace=1): # a frame of posts with crossed braces
    X = [x0 + (x1 - x0) * i / (nx - 1) for i in range(nx)]
    for z in (z0, z1):
        for x in X: K.box(zone, x - w / 2, x + w / 2, y0, y1, z - w / 2, z + w / 2, drop='bt')
        if brace:
            n = max(1, round((y1 - y0) / step))
            for a, b in zip(X, X[1:]):
                for k in range(n): p, q = y0 + (y1 - y0) * k / n, y0 + (y1 - y0) * (k + 1) / n; f = k % 2; K.beam(zone, (a, p if f else q, z), (b, q if f else p, z), w * .4); K.box(zone, a, b, q - w * .3, q + w * .3, z - w * .25, z + w * .25, drop='lr')
    if brace: [K.beam(zone, (x, y0, z0), (x, y1, z1), w * .4) for x in (x0, x1)]
def lamp(K, x0, x1, y, z, h=.35, zone='lit_warm', out=.25): K.box('dark', x0 - .15, x1 + .15, y - .12, y + h + .12, z, z + out * .7, drop='k'); K.box(zone, x0, x1, y, y + h, z, z + out, drop='klr') # a strip in its housing on a +z face
def globe(K, x, y, z, r=.35, zone='lit_warm'): K.box('dark', x - r * .7, x + r * .7, y - r, y, z - r * .7, z + r * .7); K.box(zone, x - r, x + r, y, y + r * 1.4, z - r, z + r, drop='b')
def word(K, key, h, x, y, z, board=1): # letters h high on a dark plate eight times as long, centred on x, facing +z
    K.sheet('word_' + key, [(x - h * 4, y, z + .06), (x + h * 4, y, z + .06), (x + h * 4, y + h, z + .06), (x - h * 4, y + h, z + .06)]); board and K.box('dark', x - h * 4 - .2, x + h * 4 + .2, y - .2, y + h + .2, z - .2, z + .04)
def digit(K, d, h, x, y, z, zone='num'): K.sheet(zone + '_' + str(d), [(x - h * .375, y, z), (x + h * .375, y, z), (x + h * .375, y + h, z), (x - h * .375, y + h, z)])
def panes(K, zone, x0, x1, y0, y1, z, frame_='slate', d=.2): # a row of lit windows in its frame, on a +z face
    K.sheet(zone, [(x0, y0, z + .05), (x1, y0, z + .05), (x1, y1, z + .05), (x0, y1, z + .05)]); [K.box(frame_, x0 - .2, x1 + .2, *q, z, z + d, drop='k') for q in ((y0 - .25, y0), (y1, y1 + .25))]
def bits(K, seed, x0, x1, y0, y1, z, n=8, zones=('steel', 'slate', 'dark', 'grey'), deep=.7): # what is screwed on a wall: cabinets, hatches, vents, conduits, a few lamps
    for i in range(n):
        q = lambda k: hsh(seed, i, k); w, h = .8 + 2.6 * q(1), .6 + 2 * q(2); x, y = x0 + w / 2 + (x1 - x0 - w) * q(3), y0 + h / 2 + max(0, y1 - y0 - h) * q(4); k = q(5); c = zones[int(q(6) * len(zones))]; d = .2 + deep * q(7)
        if k < .5: K.box(c, x - w / 2, x + w / 2, y - h / 2, y + h / 2, z, z + d, drop='k', bev=.08); k < .2 and K.box('vent', x - w * .36, x + w * .36, y - h * .3, y + h * .3, z + d, z + d + .03, drop='klrbt')
        elif k < .68: K.rod(c, (x, y0, z + .25), (x, y1, z + .25), .16, n=5); K.box('dark', x - .3, x + .3, y - .2, y + .2, z, z + .5, drop='k')
        elif k < .84: K.rod(c, (x0, y, z + .22), (x1, y, z + .22), .14, n=5); [K.box('dark', p - .2, p + .2, y - .25, y + .25, z, z + .42, drop='k') for p in (x0 + .6, x1 - .6)]
        else: lamp(K, x - .6, x + .6, y, z, .25)
def ladder(K, x, y0, y1, z): K.sheet('ladder', [(x - .35, y0, z), (x + .35, y0, z), (x + .35, y1, z), (x - .35, y1, z)])
def cables(K, a, b, sag, r=.14, n=3, zone='dark', gap=.35, side='z'): # hanging cables between two points
    for i in range(n): o = (i - (n - 1) / 2) * gap; f = (lambda p: (p[0], p[1], p[2] + o)) if side == 'z' else (lambda p: (p[0] + o, p[1], p[2])); K(zone, hose([f(tuple(Vector(a).lerp(Vector(b), t) - Vector((0, sag * (1 + .25 * i) * 4 * t * (1 - t), 0)))) for t in (0, .2, .4, .6, .8, 1)], r, 5))
def spool(K, zone, r, w, x, y, z, hub='yellow', core=.72, n=18): # a drum of cable, axis along x
    for s in PM: lie(K, hub, [(0, -.2), (r, -.2), (r, .2), (0, .2)], n, x + s * (w / 2 - .2), y, z); lie(K, 'slate', [(r * .28, 0), (r * .28, .3), (0, .3)] if s > 0 else [(0, -.3), (r * .28, -.3), (r * .28, 0)], 8, x + s * w / 2, y, z)
    lie(K, 'windx_' + zone, [(r * core, -w / 2 + .2), (r * core, w / 2 - .2)], n, x, y, z)
def coil(K, r, w, d, x, y, z, n=20, wind='copper', clamp='steel', c=4): # a magnet coil standing across x: winding held by clamps
    hoop(K, 'windx_' + wind, r, w, d, n, x, y, z)
    for i in range(c): a = (i + .5) / c * TAU; p, q = r - w - .12, r + .15; U = lambda q, e: (cos(a + e) * q, sin(a + e) * q); e = .8 / r; K(clamp, solid([[(x + X, y + U(q, e)[1], z + U(q, e)[0]), (x + X, y + U(q, -e)[1], z + U(q, -e)[0]), (x + X, y + U(p, -e)[1], z + U(p, -e)[0]), (x + X, y + U(p, e)[1], z + U(p, e)[0])] for X in (-d / 2 - .15, d / 2 + .15)]))
def winch(K, x, y, z, s=1): lie(K, 'yellow', [(0, -.9 * s), (.5 * s, -.9 * s), (.5 * s, .9 * s), (0, .9 * s)], 8, x, y + .6 * s, z); K.box('dark', x - 1.1 * s, x + 1.1 * s, y, y + .3 * s, z - .5 * s, z + .5 * s); [K.box('slate', x + q * s - .12 * s, x + q * s + .12 * s, y, y + 1.2 * s, z - .55 * s, z + .55 * s, drop='b') for q in (-1, 1)]
def hull(K, zone, r, x0, x1, y=0, z=0, n=16, step=4, rib='steel', k=.3): # a pressurised module along x: skin, ribs, cones at the ends, a docking ring
    c = r * k; lie(K, zone, [(r * .42, x0), (r * .5, x0 + c * .25), (r, x0 + c), (r, x1 - c), (r * .5, x1 - c * .25), (r * .42, x1)], n, 0, y, z); m = max(1, round((x1 - x0 - 2 * c) / step))
    for i in range(m + 1): lie(K, rib, [(r, -.18), (r + .22, -.18), (r + .22, .18), (r, .18)], n, x0 + c + (x1 - x0 - 2 * c) * i / m, y, z)
    for s, x in ((-1, x0), (1, x1)): lie(K, 'slate', [(0, -.5), (r * .4, -.5), (r * .46, -.3), (r * .46, .3), (r * .4, .5), (0, .5)], n, x, y, z)

# ---------- modules of the rows: stretched a little and stacked by shapes-orbital-places.js. paintA, paintB: dressed there ----------
def box20(K, x, y, z, k): # a container 12.2 x 2.6 x 2.6, its doors at +x
    K.box('corr_paintA', x - 5.9, x + 5.9, y + .15, y + 2.5, z - 1.15, z + 1.15); K.box('paintA', x - 6.1, x + 6.1, y + 2.35, y + 2.6, z - 1.3, z + 1.3, drop='b'); K.box('paintA', x - 6.1, x + 6.1, y, y + .25, z - 1.3, z + 1.3)
    for a in PM: [K.box('paintA', x + a * 6.1 - (.25 if a > 0 else 0), x + a * 6.1 + (.25 if a < 0 else 0), y + .2, y + 2.4, z + b * 1.3 - (.25 if b > 0 else 0), z + b * 1.3 + (.25 if b < 0 else 0), drop='bt') for b in PM]
    for b in (-.5, .5): K.rod('grey', (x + 5.98, y + .3, z + b), (x + 5.98, y + 2.3, z + b), .05, n=4)
@part(.3)
def mBoxA(K): box20(K, 0, 0, 0, 0); K.box('ivory', -3.2, -.8, .9, 1.9, 1.16, 1.2, drop='klrbt'); K.sheet('word_RECYC', [(.2, .9, 1.22), (5.4, .9, 1.22), (5.4, 1.55, 1.22), (.2, 1.55, 1.22)])
@part(.3)
def mBoxB(K): # open-topped, full of scrap
    for s in PM: K.box('corr_paintA', -5.9, 5.9, .15, 2.1, s * 1.2 - .06, s * 1.2 + .06); K.box('corr_paintA', s * 5.95 - .06, s * 5.95 + .06, .15, 2.1, -1.2, 1.2); K.box('paintA', -6.1, 6.1, 2, 2.25, s * 1.3 - .14, s * 1.3 + .14)
    K.box('paintA', -6.1, 6.1, 0, .25, -1.3, 1.3); [K.box('paintA', x - .1, x + .1, .2, 2.1, s * 1.34 - .07, s * 1.34 + .07) for x in (-6, -3, 0, 3, 6) for s in PM]
    K('crush', blob(1, (5.6, .9, 1.15), (0, 1.9, 0), .35, 1.4, 3, 2)); [K.box(c, x - .7, x + .7, 2.2, 2.7, z - .4, z + .4) for x, z, c in ((-3.6, .3, 'rust'), (1, -.4, 'grey'), (3.8, .2, 'paintB'))]
@part(.3)
def mBoxC(K): # a tank in its frame
    tank(K, 'paintB', 1.12, -5.6, 5.6, 1.3, 0, 12, 3, 'paintA')
    for a in PM: [K.box('paintA', a * 5.97 - .13, a * 5.97 + .13, 0, 2.6, b * 1.17 - .13, b * 1.17 + .13) for b in PM]; K.beam('paintA', (a * 6, .1, -1.1), (a * 6, 2.5, 1.1), .12); [K.box('paintA', a * 5.97 - .13, a * 5.97 + .13, y, y + .25, -1.2, 1.2) for y in (0, 2.35)]
    for b in PM: [K.box('paintA', -6, 6, y, y + .25, b * 1.17 - .13, b * 1.17 + .13) for y in (0, 2.35)]
    K.box('ivory', -1, 1, .9, 1.8, 1.12, 1.18, drop='klrbt')

@part(.35)
def mConvBay(K): # 8 m of belt conveyor in its truss, 5 wide, 3 high; sorted scrap rides on it
    truss(K, (-4, .9, 0), (4, .9, 0), 4.4, 1.7, 2.7, 'paintA', .26); K.box('dark', -4, 4, 1.75, 1.95, -1.6, 1.6, drop='lr'); [K.box('steel', -4, 4, 1.7, 2.35, s * 1.85 - .1, s * 1.85 + .1, drop='lr') for s in PM]
    for i in range(4): lie_z = rod((-3 + i * 2, 1.55, -1.7), (-3 + i * 2, 1.55, 1.7), .2, n=6); K('grey', lie_z)
    K('crush', blob(1, (1.5, .55, 1), (-2.2, 2.1, .2), .4, 1.6, 1, 1), blob(1, (1.1, .7, .9), (1.6, 2.15, -.3), .4, 1.6, 2, 1)); K.sheet('rail', [(-4, 1.75, 2.3), (4, 1.75, 2.3), (4, 2.9, 2.3), (-4, 2.9, 2.3)]); K.box('grate', -4, 4, 1.65, 1.75, 1.95, 2.4, drop='lr')
@part(.35)
def mConvTube(K): # the same, closed
    truss(K, (-4, .9, 0), (4, .9, 0), 4.4, 1.7, 2.7, 'paintA', .26); lie(K, 'corr_paintB', [(1.55, -4), (1.55, 4)], 10, 0, 1.9); [lie(K, 'slate', [(1.55, -.15), (1.75, -.15), (1.75, .15), (1.55, .15)], 10, x, 1.9) for x in (-3.8, 0, 3.8)]; lamp(K, -1, 1, .3, 2.3)
@part(.35)
def mConvHead(K): # the end of a belt: its drum, its motor, the chute under it
    K('dark', rod((0, 1.4, -1.7), (0, 1.4, 1.7), .75, n=10, caps=3)); [K.prism('yellow', 'z', [(-2, .6), (.2, .3), (1, 1), (1, 2.2), (-2, 2.3)], s * 2 - .15, s * 2 + .15, caps=3) for s in PM]
    K.box('paintB', -.8, .8, .9, 2, 2.1, 3.4, bev=.15); K.box('vent', -.5, .5, 1.1, 1.8, 3.4, 3.43, drop='klrbt'); K.prism('steel', 'z', [(.4, .9), (2.2, .9), (1.9, -2.4), (.9, -2.4)], -1.5, 1.5, caps=3); globe(K, 1, 2.4, 1.8, .3, 'lit_amber')
@part(0)
def mConvLeg(K): # a trestle 1 m high, to be drawn out
    for s in PM: K.beam('paintA', (-1.1, 0, s * 2.4), (-.25, 1, s * 1.9), .34); K.beam('paintA', (1.1, 0, s * 2.4), (.25, 1, s * 1.9), .34)
    for y in (.3, .68): K.box('paintA', -.14, .14, y - .012, y + .012, -2.3, 2.3); [K.box('paintA', -.9 + y * .6, .9 - y * .6, y - .012, y + .012, s * (2.4 - y * .5) - .1, s * (2.4 - y * .5) + .1) for s in PM]

@part(.35)
def mPress(K): # a baling press, 20 x 12 x 12: two cheeks, a yellow ram, a bale in the throat
    for s in PM: K.prism('paintA', 'z', [(-7, 0), (-7, 9.4), (-5.4, 11.2), (4.2, 11.2), (6.4, 8.6), (6.4, 0)], s * 4.3 - .7, s * 4.3 + .7, caps=3, bev=.14); bits(K, 11 + s, -6, 5.4, 1, 9, 5.02 if s > 0 else 5.02, 7) if s > 0 else None
    K.box('slate', -6.8, 6.2, 0, 1.6, -3.7, 3.7); K.box('paintB', -5, 4.2, 6.4, 8.8, -3.6, 3.6, bev=.2); K.box('hz', -5, 4.2, 6.1, 6.6, 3.55, 3.66, drop='klr'); [K.rod('grey', (x, 8.6, z), (x, 11.8, z), .7, n=10, caps=3) for x in (-2.8, 2) for z in (-1.5, 1.5)]
    K.box('crush', -3.6, 2.8, 1.6, 4.6, -3, 3, bev=.15); [K.box('dark', x - .08, x + .08, 1.6, 4.68, -3.08, 3.08, drop='b') for x in (-2.4, -.4, 1.6)]; K.box('lit_warm', -5, 4.2, 5.85, 6.05, -3.4, 3.4, drop='lr')
    K.box('slate', 6.4, 9.6, 0, 1.2, -3, 3); [K('grey', rod((x, 1.3, -2.8), (x, 1.3, 2.8), .3, n=7)) for x in (7, 8, 9)]; K.box('paintB', -9.6, -7, 0, 5, -4.4, 1, bev=.15); panes(K, 'win_desk', -9.2, -7.4, 2.6, 4.2, 1); pipe(K, [(-8.4, 5, -2), (-8.4, 8, -2), (-5, 10.4, -2)], .4, 'copper', 7); deck(K, -9.8, -7, 5.2, -4.6, 1.2, 'fkl')
@part(.35)
def mShred(K): # a shredder: orange hopper, a body full of hatches, its motor, the chute and its heap
    legs(K, -6, 6, -4.4, 4.4, 0, 3.4, .7, 'slate', 3, 4); K.box('paintA', -7, 7, 3, 7.4, -5, 5, bev=.25); bits(K, 21, -6.6, 6.6, 3.4, 7, 5, 9); hull_ = [[(-7, 7.4, -5), (7, 7.4, -5), (7, 7.4, 5), (-7, 7.4, 5)], [(-8.6, 11.4, -5.9), (8.6, 11.4, -5.9), (8.6, 11.4, 5.9), (-8.6, 11.4, 5.9)]]; K('paintB', solid(hull_, 0)); K('dark', solid([[(x * .96, y, z * .96) for x, y, z in r] for r in hull_[::-1]], 0)); [K.box('steel', -8.8, 8.8, 11.2, 11.6, s * 5.9 - .2, s * 5.9 + .2) for s in PM]; [K.box('steel', s * 8.6 - .2, s * 8.6 + .2, 11.2, 11.6, -5.9, 5.9) for s in PM]
    K('crush', blob(1, (7, 1.1, 4.8), (0, 10.4, 0), .35, 1.1, 5, 2)); tank(K, 'slate', 1.5, 6.6, 9.8, 5, 2.6, 12, 2, 'yellow', .2); K.prism('steel', 'x', [(5, 3.4), (7.4, .8), (7.4, 1.6), (5, 5)], -3, 1, caps=3); K('crush', blob(1, (2.6, 1.1, 1.4), (-1, .2, 5.6), .4, 1, 6, 1)); K.box('hz', -7, 7, 7.1, 7.45, 5, 5.08, drop='klr'); ladder(K, 5.6, 0, 11.4, 5.95); lamp(K, -5, -2, 6.5, 5)
@part(.35)
def mTrommel(K): # a sorting drum 16 m long in its frame, turned by rollers
    lie(K, 'grateSolid', [(3.1, -8), (3.1, 8)], 14, 0, 6.6); [lie(K, 'paintB', [(3.1, -.35), (3.7, -.35), (3.7, .35), (3.1, .35)], 14, x, 6.6) for x in (-7.6, -2.6, 2.6, 7.6)]; lie(K, 'dark', [(0, 0), (3, 0)], 14, -7.9, 6.6)
    for z in PM: K.box('paintA', -9, 9, 2.6, 3.3, z * 4.3 - .35, z * 4.3 + .35); K.box('paintA', -9, 9, 10.2, 10.8, z * 4.3 - .3, z * 4.3 + .3); [K.box('paintA', x - .35, x + .35, 0, 10.8, z * 4.3 - .35, z * 4.3 + .35) for x in (-8.6, 0, 8.6)]; K.beam('paintA', (-8.6, 3.3, z * 4.3), (0, 10.2, z * 4.3), .3); K.beam('paintA', (0, 10.2, z * 4.3), (8.6, 3.3, z * 4.3), .3)
    [K('slate', rod((x - .5, 3.7, z * 2.2), (x + .5, 3.7, z * 2.2), .6, n=8, caps=3)) for x in (-7.6, 7.6) for z in PM]; deck(K, -9.4, 9.4, 11.2, -4.7, 4.7, 'fklr'); K.prism('slate', 'z', [(-7, 2.6), (7, 2.6), (5.6, .6), (-5.6, .6)], -2.6, 2.6, caps=3); K('crush', blob(1, (4.6, 1, 1.6), (0, .1, 4.6), .35, 1, 8, 1)); K.box('paintB', -9.8, -8.2, 8, 11, -2, 2, bev=.15); [globe(K, x, 11.3, 4.4, .28) for x in (-6, 6)]
@part(.35)
def mSorter(K): # a sorting cabinet: six lit chutes, drums under them
    K.box('paintA', -9, 9, 3.2, 11.6, -5, 4, bev=.2); K.box('slate', -9.3, 9.3, 11.4, 12, -5.3, 4.3); legs(K, -8, 8, -4, 3, 0, 3.2, .7, 'slate', 3, 4, 0)
    for i in range(6): x = -7.25 + i * 2.9; K.prism('paintB', 'x', [(4, 6.6), (4, 9.8), (5.2, 9.8), (6, 7.2), (6, 6.6)], x - 1.2, x + 1.2, caps=3); K.box('lit_warm', x - .9, x + .9, 10.1, 10.5, 4, 4.14, drop='klr'); K.box('dark', x - .9, x + .9, 7.2, 9, 5.35, 5.75, drop='k'); K.turn('paintB' if i % 2 else 'steel', [(.95, 0), (1, 2.2), (1.1, 2.3), (1.1, 2.5), (0, 2.5)], 9, x, .1, 5.1); digit(K, i + 1, 1, x, 5.1, 4.06)
    K.box('hz', -9, 9, 3.2, 3.7, 4, 4.08, drop='klr'); pipe(K, [(-9.4, 1, -2), (-9.4, 9, -2), (-7, 9, -2)], .5, 'copper', 7); K.rod('grey', (4, 11.8, -1), (4, 13, -1), .8, n=10, caps=3)

def storey(K, h, w=19, d=10, zone='paintA', deck_=1, t=.7, x=0): # the frame of one storey, its floor at 0 and its railing
    for a in PM: [K.box(zone, a * w / 2 - t / 2, a * w / 2 + t / 2, 0, h, b * d / 2 - t / 2, b * d / 2 + t / 2, drop='bt') for b in PM]; K.beam(zone, (a * w / 2, .3, -d / 2), (a * w / 2, h, d / 2), t * .5)
    if w > 14: [K.box(zone, -t / 2, t / 2, 0, h, b * d / 2 - t / 2, b * d / 2 + t / 2, drop='bt') for b in PM]; K.beam(zone, (-w / 2, .3, -d / 2), (0, h, -d / 2), t * .5); K.beam(zone, (0, .3, -d / 2), (w / 2, h, -d / 2), t * .5)
    K.box(zone, -w / 2, w / 2, h - t, h, d / 2 - t / 2, d / 2 + t / 2, drop='lr'); K.box(zone, -w / 2, w / 2, h - t, h, -d / 2 - t / 2, -d / 2 + t / 2, drop='lr')
    if deck_: deck(K, -w / 2 - .8, w / 2 + .8, .2, -d / 2 - .8, d / 2 + .8, 'fklr')
@part(.35)
def mTopDuct(K): # what stands over a machine, 20 x 11 x 10: great ducts in their frame
    storey(K, 10); pipe(K, [(-7, .2, 1), (-7, 5, 1), (-4, 7.6, 1), (3, 7.6, 1), (6, 5, 1), (6, .2, 1)], 1.5, 'paintB', 10, 4); pipe(K, [(-1, .2, -2.4), (-1, 10, -2.4)], 1.2, 'steel', 9, 4); K.box('slate', -3, 3, .2, 3.2, .4, 3.6, bev=.15); K.box('vent', -2.4, 2.4, .7, 2.8, 3.6, 3.64, drop='klrbt'); lamp(K, 7.4, 9, 8.6, 5.35)
@part(.35)
def mTopHopper(K): # a hopper hung in its frame, a belt under it
    storey(K, 10); K('paintB', solid([[(x * a, y, z * a) for x, z in ((-6, -4), (6, -4), (6, 4), (-6, 4))] for a, y in ((.28, 2), (1, 6.6), (1, 9.6), (.9, 9.6), (.9, 8.6))], 1)); K('crush', blob(1, (5.4, .8, 3.5), (0, 9, 0), .3, 1, 4, 1)); [K.box('steel', -6.2, 6.2, y, y + .3, 3.9, 4.25) for y in (6.5, 8)]; K.box('dark', -8, 8, 1.1, 1.4, -1.4, 1.4); digit(K, 3, 2, 0, 6.9, 4.28); globe(K, 8, .8, 5, .3, 'lit_amber')
@part(.35)
def mTopTanks(K): # two vessels and their valves
    storey(K, 10); [vessel(K, 'paintB' if x < 0 else 'grey', 2.9, .6, 9.4, x, -.6, 12, 2) for x in (-5, 4.6)]; pipe(K, [(-5, 1.4, 2.4), (-5, 1.4, 4), (4.6, 1.4, 4), (4.6, 1.4, 2.4)], .35, 'copper', 7); [K.turn('red', [(.5, 0), (.5, .12), (0, .12)], 8, x, 2, 4) for x in (-2, 1.6)]; ladder(K, 8.6, .2, 10, 5.4); lamp(K, -1.5, 1.5, 8.7, 5.35)

# under the roof, hung from y = 18
@part(.35, 1)
def mHangHoist(K): # a hoist on its rail, 20 x 4, hook and a net of scrap
    [K.rod('slate', (s * 7, 15, 0), (s * 7, 18, 0), .18, n=5) for s in PM]; K.box('yellow', -9.6, 9.6, 14.2, 15.2, -.45, .45); K.box('hz', -9.6, 9.6, 14.4, 15, .45, .52, drop='klr'); K.box('slate', -2, 2, 13, 14.2, -1.3, 1.3, bev=.12); [K('dark', rod((x, 13.6, -1.35), (x, 13.6, 1.35), .5, n=8, caps=3)) for x in (-1.3, 1.3)]
    [K.rod('dark', (x, 5.6, 0), (x, 13, 0), .07, n=4) for x in (-.5, .5)]; K.box('yellow', -.9, .9, 4.6, 5.8, -.4, .4, bev=.1); [K.beam('dark', (0, 4.6, 0), (a * 1.5, 3, b * 1.2), .08) for a in PM for b in PM]; K('crush', blob(1, (1.9, 1.6, 1.6), (0, 1.7, 0), .2, 1.2, 1, 2)); K('net', blob(1, (2.05, 1.75, 1.75), (0, 1.7, 0), 0, 1, 1, 1))
@part(.35, 1)
def mHangDuct(K): # a bundle of ducts in its stirrups
    lie(K, 'corr_paintB', [(1.3, -10), (1.3, 10)], 10, 0, 1.5, -.5); [lie(K, 'steel', [(1.3, -.15), (1.5, -.15), (1.5, .15), (1.3, .15)], 10, x, 1.5, -.5) for x in (-7.5, -2.5, 2.5, 7.5)]; pipe(K, [(-10, 3.5, .6), (10, 3.5, .6)], .45, 'copper', 7, 5); pipe(K, [(-10, 3.4, -1), (4, 3.4, -1), (4, 18, -1)], .35, 'grey', 7, 5)
    for x in (-7, 0, 7): K.box('slate', x - .2, x + .2, -.1, .15, -1.9, 1.7); [K.rod('slate', (x, 0, z), (x, 18, z), .12, n=4) for z in (-1.8, 1.6)]; K.box('slate', x - .2, x + .2, 2.9, 3.1, -1.9, 1.7)
    lamp(K, -2, 2, .3, .82)
@part(.35, 1)
def mHangLamp(K): # three sodium lamps under their shades on a beam
    K.box('slate', -9.5, 9.5, 3, 3.5, -.3, .3)
    for x in (-7, 0, 7): K.turn('yellow', [(1.5, .3), (1.5, .6), (.5, 2), (.3, 2.6), (0, 2.6)], 9, x, 0, 0); K.turn('lit_warm', [(0, .1), (1.3, .3), (1.3, .45)], 9, x, 0, 0); K.rod('dark', (x, 2.5, 0), (x, 3.1, 0), .15, n=5)
    [K.rod('dark', (x, 3.4, 0), (x * 1.05, 18, 0), .1, n=4) for x in (-8, 8)]; cables(K, (-9.5, 3.4, 0), (-5, 18, 0), 1, .08, 2)

# ---------- stands: 1 storey to be drawn out, 1 x 1 in plan ----------
@part(.3)
def mStand(K): # a steel trestle 4 x 4 x 8
    legs(K, -1.8, 1.8, -1.8, 1.8, 0, 8, .42, 'paintA', 2, 4)
@part(.3)
def mStandWhite(K): # two white posts, a pipe of water between them, 4 x 2 x 8
    for s in PM: K.rod('white', (s * 1.5, 0, 0), (s * 1.5, 8, 0), .24, n=7); [K.turn('steel', [(.24, -.1), (.36, -.1), (.36, .1), (.24, .1)], 7, s * 1.5, y, 0) for y in (.2, 4)]
    K.beam('white', (-1.5, .4, 0), (1.5, 3.9, 0), .14); K.beam('white', (1.5, 4.1, 0), (-1.5, 7.8, 0), .14); K.rod('copper', (.2, 0, .3), (.2, 8, .3), .12, n=5)
@part(.3)
def mStandPipe(K): # one thick post with its conduits, 2 x 2 x 8
    K.rod('paintA', (0, 0, 0), (0, 8, 0), .62, n=9); K.turn('slate', [(.62, -.2), (.9, -.2), (.9, .2), (.62, .2)], 9, 0, .2, 0); [K.rod('dark', (.7, 0, z), (.7, 8, z), .1, n=4) for z in (-.3, .1)]; K.box('dark', .5, .95, 3.6, 4.2, -.6, .4)

@part(.25)
def mPost(K): # a bollard with its lamp, 5 x 1.6 x 3, a hose reel beside it
    K.box('grate', -2.5, 2.5, -.15, 0, -.8, .8); K.turn('yellow', [(.36, 0), (.36, 1.9), (.28, 2.1)], 8, -1.5, 0, 0); K.turn('dark', [(.38, .9), (.4, .9), (.4, 1.3), (.38, 1.3)], 8, -1.5, 0, 0); globe(K, -1.5, 2.2, 0, .34, 'lit_amber')
    K.box('red', .4, 2, .1, 1.7, -.35, .15, bev=.08); K('ivory', shift(to_z(turned([(0, 0), (.62, 0), (.62, .25), (.3, .3), (0, .3)], 10)), 1.2, .95, .15)); K.rod('red', (2.3, 0, 0), (2.3, 1.1, 0), .16, n=6, caps=3); K.turn('red', [(.28, .5), (.28, .7)], 6, 2.3, 0, 0)
@part(.25)
def mDrums(K): # three drums on a pallet, a hydrant
    K.box('grate', -2.5, 2.5, -.15, 0, -.8, .8); K.box('sand', -2.3, .3, 0, .2, -.7, .7)
    for x, z, c in ((-1.75, .1, 'paintA'), (-.9, -.15, 'paintB'), (-.1, .15, 'paintA')): K.turn(c, [(.4, .2), (.4, .7), (.43, .73), (.43, .78), (.4, .8), (.4, 1.25), (0, 1.25)], 9, x, 0, z)
    K.turn('red', [(.3, 0), (.3, .15), (.2, .2), (.2, 1.1), (.28, 1.15), (.12, 1.45), (0, 1.5)], 8, 1.5, 0, 0); K.rod('red', (1.1, .8, 0), (1.9, .8, 0), .12, n=6, caps=3); K.rod('yellow', (2.2, 0, -.3), (2.2, 2.6, -.3), .08, n=5); globe(K, 2.2, 2.6, -.3, .26)

# ---------- walls of pipes: 8 x 4 x 14, seamless one on the other ----------
@part(.35)
def mPipesA(K):
    K.box('slate', -4, 4, 0, .5, -1.9, -1.4, drop='lr'); K.box('slate', -4, 4, 7, 7.5, -1.9, -1.4, drop='lr')
    for i, (x, r, c) in enumerate(((-3, .7, 'paintA'), (-1.2, .5, 'paintB'), (.3, .7, 'paintA'), (2.2, .9, 'steel'))): K.rod(c, (x, 0, -.4), (x, 14, -.4), r, n=9); [K.turn('slate', [(r, -.16), (r * 1.35, -.16), (r * 1.35, .16), (r, .16)], 9, x, y, -.4) for y in (3.2 + i, 10.4 - i)]
    [K.box('dark', -4, 4, y, y + .35, -1.5, .7, drop='lr') for y in (1.6, 8.6)]; K.turn('red', [(.7, 0), (.7, .14), (0, .14)], 9, .3, 5.4, .9); K.rod('red', (.3, 5.5, 0), (.3, 5.5, .9), .1, n=4); lamp(K, -2.6, -.8, 12, .5); ladder(K, 3.5, 0, 14, .9)
@part(.35)
def mPipesB(K): # elbows that leave the wall and come back, a valve
    K.box('slate', -4, 4, 0, .5, -1.9, -1.4, drop='lr'); K.box('slate', -4, 4, 7, 7.5, -1.9, -1.4, drop='lr')
    pipe(K, [(-2.6, 0, -.6), (-2.6, 3, -.6), (-2.6, 4.4, .9), (-2.6, 8.8, .9), (-2.6, 10.2, -.6), (-2.6, 14, -.6)], .75, 'paintA', 9, 3); pipe(K, [(-.6, 0, -.8), (-.6, 14, -.8)], .5, 'paintB', 8, 5); pipe(K, [(2.2, 0, -.5), (2.2, 5, -.5), (.9, 6.4, .2), (.9, 9, .2), (2.2, 10.4, -.5), (2.2, 14, -.5)], .8, 'paintA', 9, 3)
    K.box('dark', 1.4, 3.6, 7.1, 9, -1.4, .2, bev=.1); K.box('dials', 1.6, 3.4, 7.5, 8.7, .2, .26, drop='klrbt'); K.turn('yellow', [(.8, 0), (.8, .16), (0, .16)], 9, -2.6, 6.6, 1.7); K.rod('yellow', (-2.6, 6.7, .9), (-2.6, 6.7, 1.7), .12, n=4); lamp(K, 2, 3.6, 12.4, .4)

# ---------- the reactor hall: storeys of racks (20 x 11 x 16), of machine towers (29 x 20 x 20), of great blocks (48 x 32 x 26) ----------
@part(.45)
def mRackCoils(K): # spare coils standing on two decks
    storey(K, 8, 19, 9.6); K.at(0, 8, 0, 0, lambda: storey(K, 8, 19, 9.6)); [coil(K, 3, .9, 1.3, x, 3.5, .2, 14, 'copper', 'steel', 3) for x in (-7, -4.4, -1.8, .8)]; K.box('paintB', 3.4, 8.4, .3, 5.4, -3, 3.4, bev=.2); bits(K, 31, 3.6, 8.2, .8, 5, 3.4, 4)
    spool(K, 'grey', 2.7, 3.4, -5.6, 11.1, .2); spool(K, 'copper', 2.7, 3.4, 0, 11.1, .2); K.box('grey', 4, 8.4, 8.3, 13, -3, 3.2, bev=.15); panes(K, 'win_desk', 4.5, 7.9, 10, 12, 3.2); lamp(K, -3, 0, 7.1, 4.8); lamp(K, -8, -5, 15.1, 4.8)
@part(.45)
def mRackCabinets(K): # two decks of cabinets, their lights on
    for k in (0, 1):
        K.at(0, k * 8, 0, 0, lambda: storey(K, 8, 19, 9.6))
        for i in range(5): x = -7.4 + i * 3.7; h = 5 + hsh(k, i) * 1.4; c = ('paintB', 'grey', 'slate')[(i + k) % 3]; K.box(c, x - 1.6, x + 1.6, k * 8 + .25, k * 8 + .25 + h, -3, 3, bev=.1); K.box('win_dots' if (i + k) % 2 else 'dials', x - 1.2, x + 1.2, k * 8 + 2.4, k * 8 + 4.2, 3, 3.05, drop='klrbt'); K.box('vent', x - 1.2, x + 1.2, k * 8 + .7, k * 8 + 1.8, 3, 3.04, drop='klrbt')
        pipe(K, [(-9, k * 8 + 7, 2), (9, k * 8 + 7, 2)], .4, 'copper', 7, 6)
    cables(K, (-8, 15.4, 4.9), (3, 15.4, 4.9), 2.2, .12, 3); lamp(K, 3, 7, 7.1, 4.8)
@part(.45)
def mRackPumps(K): # pumps and a vessel through both decks
    storey(K, 8, 19, 9.6); K.at(0, 8, 0, 0, lambda: storey(K, 8, 19, 9.6)); vessel(K, 'paintB', 3, .4, 15, -5.4, 0, 14, 3)
    for y in (.2, 8.2): tank(K, 'grey', 1.5, .4, 5.4, y + 2.2, .6, 12, 2, 'yellow', .2); K.box('slate', .2, 8.6, y, y + .8, -1.4, 2.6); lie(K, 'slate', [(0, 5.4), (2, 5.4), (2, 6.6), (.9, 7), (.9, 8.4), (0, 8.4)], 12, 0, y + 2.2, .6); pipe(K, [(6, y + 4, .6), (6, y + 6.4, .6), (-2.4, y + 6.4, .6)], .45, 'copper', 7)
    ladder(K, 8.8, .2, 16, 4.9); lamp(K, 1, 4, 7.1, 4.8); K.box('dials', -6.4, -4.4, 5, 6.6, 2.95, 3.1, drop='k')
@part(.5)
def mTowerDrum(K): # a great vessel in a cage, 29 x 20 x 20
    K.turn('paintA', [(8.2, 0), (8.2, 20)], 18); [K.turn('steel', [(8.2, -.5), (8.9, -.5), (8.9, .5), (8.2, .5)], 18, 0, y) for y in (2, 7.2, 14)]; legs(K, -13.4, 13.4, -9, 9, 0, 20, 1, 'steel', 3, 10); deck(K, -14, 14, 10, 8.4, 10, 'flr'); deck(K, -14, 14, 10, -10, -8.4, 'klr')
    [vessel(K, 'paintB', 2.3, .6, 9, x, 5.6, 10, 2) for x in (-11, 11)]; pipe(K, [(-11, 9, 5.6), (-11, 12.6, 5.6), (-7, 12.6, 4)], .6, 'copper', 8); pipe(K, [(11, 0, -5), (11, 20, -5)], 1, 'copper', 9, 7); panes(K, 'win_warm', -3, 3, 10.8, 13, 8.75); K.box('slate', -3.6, 3.6, 10.2, 13.6, 6, 8.75, bev=.15); lamp(K, -8, -3, 18.6, 9.6); lamp(K, 4, 9, 8.6, 10.05); K.box('vent', -2.4, 2.4, 3.4, 6, 8.1, 8.4, drop='k')
@part(.5)
def mTowerBoxes(K): # machine rooms and ducts
    K.box('paintA', -11, 6, .4, 9.4, -8, 7, bev=.3); K.box('paintB', -5, 12, 9.8, 19.6, -8, 6, bev=.3); K.box('slate', -14, 14, 9.2, 9.9, -9.6, 9.6); rails(K, -14, 14, -9.6, 9.6, 9.9); K.box('slate', -14, 14, 19.4, 20, -9.6, 9.6); [K.box('steel', s * 13.6 - .5, s * 13.6 + .5, 0, 20, z * 9 - .5, z * 9 + .5, drop='bt') for s in PM for z in PM]
    bits(K, 41, -10.6, 5.6, .8, 9, 7, 12, deep=1); bits(K, 42, -4.6, 11.6, 10.3, 19.2, 6, 12, deep=1); pipe(K, [(10, 0, 3), (10, 6, 3), (10, 8.4, 1)], 1.5, 'copper', 10, 3); pipe(K, [(-10, 10, 3), (-10, 15.4, 3), (-8, 17, 3), (-5, 17, 3)], 1.5, 'copper', 10, 4); K.box('hz', -14, 14, 9.2, 9.9, 9.6, 9.68, drop='klr'); panes(K, 'win_warm', 1, 9, 15.6, 17.8, 6)
    [lamp(K, x, x + 3, 8.5, 9.35) for x in (-12, 0, 9)]; K.box('dark', -9, -5, 11, 14, 6.5, 9, bev=.1); K.box('dials', -8.6, -5.4, 11.6, 13.4, 9, 9.05, drop='klrbt')
@part(.5)
def mTowerVents(K): # a cooler: louvres on each side, two fans, a warm room under them
    K.box('paintA', -12.4, 12.4, 4.4, 19, -8.6, 8.6, bev=.4); legs(K, -12, 12, -8, 8, 0, 4.4, 1.1, 'steel', 4, 5, 0); K.box('slate', -13.4, 13.4, 19, 20, -9.6, 9.6); K.box('slate', -13.4, 13.4, 4, 4.8, -9.6, 9.6); rails(K, -13.4, 13.4, -9.6, 9.6, 4.8, 'fk')
    for z in (0, pi):
        for x in (-6.2, 6.2): K.at(x, 12, 8.6 if not z else -8.6, z, lambda: (face(K, 'yellow', [(4.4, 0), (4.9, 0), (4.9, 1), (4.4, 1)], 18), face(K, 'dark', [(0, .1), (4.4, .1)], 18), [K.prism('grey', 'z', [(cos(a) * .6, sin(a) * .6), (cos(a - .1) * 4.1, sin(a - .1) * 4.1), (cos(a + .5) * 4.1, sin(a + .5) * 4.1)], .3, .5, caps=3) for a in (i / 5 * TAU for i in range(5))], face(K, 'paintB', [(.9, .2), (.9, .9), (0, 1)], 8), K.beam('slate', (-4.5, 0, .9), (4.5, 0, .9), .2), K.beam('slate', (0, -4.5, .9), (0, 4.5, .9), .2)))
    [K.box('vent', s * 12.42 - .04, s * 12.42 + .04, 6, 17, -7, 7, drop='kfbt') for s in PM]; [pipe(K, [(x, 0, 0), (x, 4.6, 0)], 1.2, 'copper', 9) for x in (-6, 0, 6)]; lamp(K, -3, 3, 17.6, 8.6); K.box('lit_ember', -4, 4, 1.2, 3.4, -2, 2)
@part(.5)
def mTowerCap(K): # its top: a cabin, vessels, a mast
    K.box('slate', -14, 14, 0, .8, -9.6, 9.6); rails(K, -14, 14, -9.6, 9.6, .8); K.box('paintB', -10, 0, .8, 7, -5, 5, bev=.3); panes(K, 'win_warm', -9.2, -.8, 3.4, 5.8, 5); K.box('slate', -10.6, .6, 7, 7.6, -5.6, 5.6); [vessel(K, 'grey', 2.6, .8, 8.6, x, 0, 12, 2) for x in (5, 11)]; truss(K, (-5, 7.6, 0), (-5, 14, 0), 1.6, 1.6, 2, 'steel', .22); globe(K, -5, 14, 0, .6, 'lit_amber')
@part(.6)
def mBlockExchanger(K): # a heat exchanger: three great shells on cradles, 48 x 32 x 26
    K.box('slate', -24, 24, 0, 1.4, -15.6, 15.6); rails(K, -24, 24, -15.6, 15.6, 1.4); K.box('hz', -24, 24, .5, 1.3, 15.6, 15.7, drop='klr')
    for i, (y, z, r, c) in enumerate(((8, 7.6, 6, 'paintA'), (8, -7.6, 6, 'paintA'), (18.4, 0, 6.4, 'paintB'))):
        tank(K, c, r, -20, 19, y, z, 16, 4, 'steel', .3); [K.prism('slate', 'x', [(z - r * .9, y - r if i < 2 else 12.4), (z + r * .9, y - r if i < 2 else 12.4), (z + r * .9, y - r * .2), (z + r * .5, y - r * .8), (z - r * .5, y - r * .8), (z - r * .9, y - r * .2)], x - .8, x + .8, caps=3) for x in (-12, 0, 12)]; lie(K, 'copper', [(r * .5, 19), (r * .8, 19), (r * .8, 20.4), (r * .5, 20.4), (.0, 21)], 12, 0, y, z)
    [K.box('steel', x - .7, x + .7, 1, 12.4, z - .7, z + .7, drop='b') for x in (-12, 0, 12) for z in (-14.4, 14.4)]; K.box('slate', -22, 22, 11.8, 12.4, 10.6, 15.4); K.box('slate', -22, 22, 11.8, 12.4, -15.4, -10.6); rails(K, -22, 22, -15.2, 15.2, 12.4, 'fk'); [pipe(K, [(x, 13, 9), (x, 17, 9), (x, 18.4, 6)], 1.1, 'copper', 9, 3) for x in (-16, -6, 6, 15)]; [lamp(K, x, x + 4, 10.9, 15.2) for x in (-18, -2, 12)]; truss(K, (-23, 25.2, 0), (23, 25.2, 0), 3, 1.6, 4, 'steel', .4)
@part(.6)
def mBlockHalls(K): # machine rooms, stepped, with lit galleries and a tall intake
    K.box('paintA', -23, 23, 0, 11, -15, 13, bev=.4); K.box('paintB', -19, 12, 11.6, 24, -14, 9, bev=.4); K.box('slate', -24, 24, 11, 11.8, -16, 16); rails(K, -24, 24, -16, 16, 11.8); K.box('slate', -20, 13, 24, 26, -15, 10); bits(K, 51, -22, 22, 1, 10.4, 13, 22, deep=1.4); bits(K, 52, -18, 11, 12.6, 23.4, 9, 14, deep=1.2)
    panes(K, 'win_warm', -17, 2, 18.4, 21, 9); panes(K, 'win_warm', 4, 20, 6.4, 8.8, 13); vessel(K, 'grey', 4.6, 11.8, 25.6, 18, 2, 14, 3); [pipe(K, [(x, 0, 14.6), (x, 11, 14.6)], 1, 'copper', 9, 5) for x in (-20, -17)]; K.box('hz', -24, 24, 11, 11.8, 16, 16.1, drop='klr'); [lamp(K, x, x + 5, 10, 15.6) for x in (-12, 2, 14)]; [K.box('steel', x - .6, x + .6, 0, 11, 15, 16, drop='bt') for x in (-23.4, -8, 8, 23.4)]
@part(.6)
def mBlockCoils(K): # a bank of inductors: six coils lying between two plates
    K.box('slate', -24, 24, 0, 2, -15.6, 15.6); K.box('slate', -24, 24, 23, 26, -15.6, 15.6); [K.box('steel', x - .9, x + .9, 2, 23, z - .9, z + .9, drop='bt') for x in (-23, -8, 8, 23) for z in (-14.6, 14.6)]
    for x in (-15.5, 0, 15.5):
        for z in (-7, 7): K.turn('windy_copper', [(6, 4), (6, 11)], 16, x, 0, z); K.turn('windy_copper', [(6, 13), (6, 21)], 16, x, 0, z); [K.turn('paintB', [(6, y - 1), (6.6, y - 1), (6.6, y + 1), (6, y + 1)], 16, x, 0, z) for y in (3, 12, 22)]
    rails(K, -24, 24, -15.6, 15.6, 2); K.box('hz', -24, 24, 23.6, 25.4, 15.6, 15.72, drop='klr'); [lamp(K, x - 2.5, x + 2.5, 22, 15.2) for x in (-15.5, 0, 15.5)]; cables(K, (-22, 22.6, 14), (22, 22.6, 14), 4, .3, 3); K.box('lit_ember', -6, 6, 2.2, 3, -1, 1)
@part(.4)
def mLampBox(K): # a flood lamp on its platform, 10 x 3.5 x 6, turned to the road
    deck(K, -4.8, 4.8, .3, -1.7, 1.7, 'fklr'); K.box('slate', -3.6, 3.6, .9, 4.2, -.9, .5, bev=.2); K.box('lit_warm', -3.2, 3.2, 1.3, 3.8, .5, .62, drop='klrbt'); [K.box('yellow', x - .1, x + .1, .9, 4.2, .5, .85) for x in (-3.5, -1.2, 1.2, 3.5)]; [K.box('dark', -3.4, 3.4, 4.4 + i * .5, 4.65 + i * .5, -.8, .4) for i in range(3)]; K.box('dark', 3.7, 4.5, .3, 2, -.6, .4)
@part(.12)
def mLampMast(K): # the same, four globes on a cross arm
    deck(K, -4.8, 4.8, .3, -1.7, 1.7, 'fklr'); K.rod('yellow', (0, .3, 0), (0, 5, 0), .3, n=7); K.box('slate', -4.4, 4.4, 4.5, 5, -.25, .25); [(K.turn('slate', [(.9, .2), (.9, .5), (.3, 1)], 8, x, 4.9, 0), K.turn('lit_warm', [(0, -.7), (.6, -.5), (.75, 0), (.6, .3)], 8, x, 4.9, 0)) for x in (-3.9, -1.5, 1.5, 3.9)]; K.box('grey', -3.6, -1.6, .3, 2.4, -1, .6, bev=.1); K.box('dials', -3.3, -1.9, .9, 2, .6, .65, drop='klrbt')
@part(.4, 1)
def mDuctRun(K): # 11 m of great duct along x, 8 x 8, its axis at 4
    K.box('paintA', -5.5, 5.5, 1, 7, -3, 3, drop='lr', bev=0); [K.box('steel', x - .25, x + .25, .7, 7.3, -3.3, 3.3) for x in (-5.2, -1.7, 1.7, 5.2)]; pipe(K, [(-5.5, 7.8, 2), (5.5, 7.8, 2)], .5, 'copper', 7); pipe(K, [(-5.5, .4, -1.5), (5.5, .4, -1.5)], .6, 'grey', 7); K.box('vent', -1.2, 1.2, 2.4, 5.6, 3, 3.1, drop='klrbt'); K.box('slate', 2.4, 4.6, 2, 4.4, 3, 4, drop='k', bev=.1)
@part(.4, 1)
def mDuctRound(K): # the same, two round ducts
    [lie(K, 'corr_paintA', [(1.9, -5.5), (1.9, 5.5)], 12, 0, 4, z) for z in (-2, 2)]; [lie(K, 'steel', [(1.9, -.25), (2.15, -.25), (2.15, .25), (1.9, .25)], 12, x, 4, z) for z in (-2, 2) for x in (-5.2, 0)]; K.box('slate', -3.2, -2.6, 1.4, 1.9, -4, 4); K.box('slate', -3.2, -2.6, 6.1, 6.6, -4, 4); lamp(K, 1, 4, 1.4, 3.6)
@part(.4, 1)
def mDuctRise(K): # 12 m of duct going up to the roof, 8 x 8
    K.box('paintA', -3, 3, 0, 12, -3, 3, drop='bt'); [K.box('steel', -3.4, 3.4, y - .25, y + .25, -3.4, 3.4) for y in (.3, 4, 8)]; ladder(K, -1.6, 0, 12, 3.45); pipe(K, [(3.8, 0, 1), (3.8, 12, 1)], .5, 'copper', 7)
@part(.4, 1)
def mDuctElbow(K): K.prism('paintA', 'z', [(-3.4, 8), (-3.4, 2.6), (-2, 1), (3.4, 1), (3.4, 8)], -3.2, 3.2, caps=3, bev=.2); K.box('slate', -3.8, 3.8, 7.4, 8.4, -3.8, 3.8); K.box('paintB', -1.6, 1.6, 2.6, 5.6, 3.2, 4.6, bev=.2); K.box('dials', -1.1, 1.1, 3.4, 4.8, 4.6, 4.65, drop='klrbt') # the corner between them

# on the floor of the hall, seen from above and from the road head down: 28 x 28 x 24
@part(.6)
def mFloorTurbine(K):
    K.box('slate', -13.6, 13.6, 0, 1.6, -13.6, 13.6); lie(K, 'paintA', [(0, -12), (4, -12), (5, -10), (8, -2), (8, 2), (4.6, 9), (4.6, 11), (0, 11)], 18, 0, 9.4); [lie(K, 'steel', [(r, -.5), (r + .8, -.5), (r + .8, .5), (r, .5)], 18, x, 9.4) for x, r in ((-10, 5), (-2, 8), (2, 8), (9, 4.6))]; [K.prism('slate', 'x', [(-8, 1.6), (8, 1.6), (6, 7), (-6, 7)], x - 1, x + 1, caps=3) for x in (-7, 6)]
    K.box('paintB', -6, 6, 15, 22, -3, 3, bev=.4); pipe(K, [(0, 22, 0), (0, 24, 0)], 2.4, 'copper', 12); [pipe(K, [(x, 1.6, 11), (x, 7, 11), (x, 9.4, 7)], 1.2, 'copper', 9) for x in (-3, 3)]; deck(K, -13, 13, 9, 9, 12.6, 'fklr'); panes(K, 'win_warm', -5, 5, 17.6, 20, 3); [globe(K, x, 1.6, z, .8) for x in (-12.6, 12.6) for z in (-12.6, 12.6)]
@part(.6)
def mFloorTransformer(K):
    K.box('slate', -13.6, 13.6, 0, 1.4, -13.6, 13.6); K.box('paintA', -8, 8, 1.4, 15, -6, 6, bev=.5); [K.box('steel', x - .25, x + .25, 2.4, 13.6, s * 8.4 - 2.4, s * 8.4 + 2.4) for s in PM for x in (i * 1.5 - 7.5 for i in range(11))]
    for x in (-5, 0, 5): K.turn('ivory', [(1.5, 15), (1, 15.8), (1.5, 16.6), (1, 17.4), (1.5, 18.2), (.9, 19), (1.3, 19.8), (.6, 20.6), (.6, 23), (0, 23.4)], 10, x, 0, 0)
    tank(K, 'paintB', 2.2, -7, 7, 18, -5, 12, 2); cables(K, (-5, 22.6, 0), (-13, 12, 8), 2, .3, 3, 'copper', .8); K.box('grey', 9.6, 13, 1.4, 9, -5, 5, bev=.3); K.box('win_dots', 13, 13.06, 4, 7, -4, 4, drop='lkfbt'); rails(K, -13.4, 13.4, -13.4, 13.4, 1.4); [globe(K, x, 1.4, 12, .8) for x in (-11, 0, 11)]
@part(.6)
def mFloorPumps(K):
    K.box('slate', -13.6, 13.6, 0, 1.4, -13.6, 13.6)
    for i in range(4): x, z = (-6.6, 6.6)[i % 2], (-6.4, 6.4)[i // 2]; vessel(K, ('paintA', 'paintB')[(i + i // 2) % 2], 4.8, 1.4, 13 + 5 * hsh(i, 9), x, z, 14, 3); K.turn('yellow', [(1, 0), (1, 1.6), (0, 2)], 8, x, 13 + 5 * hsh(i, 9), z)
    K.box('grey', -2, 2, 1.4, 20, -2, 2, bev=.3); deck(K, -13, 13, 10, -1.6, 1.6, 'fk'); [pipe(K, [(s * 1.8, 17, 0), (s * 7, 17, 0), (s * 7, 21, s * 3), (s * 13, 21, s * 3)], 1.2, 'copper', 9) for s in PM]; lamp(K, -1.6, 1.6, 15, 2); [globe(K, x, 1.4, 12.6, .8) for x in (-12, 0, 12)]
@part(.6)
def mFloorWorkshop(K): # a hangar of the crews, lit through its doors
    K.box('paintA', -13, 13, 0, 10, -12, 9, bev=.3); K.prism('corr_paintB', 'x', [(-12.6, 10), (9.6, 10), (9.6, 11), (4, 15.4), (-7, 15.4), (-12.6, 11)], -13.4, 13.4, caps=3); [K.box('lit_ember' if x else 'lit_warm', x - 3, x + 3, .4, 7, 9, 9.1, drop='klrbt') for x in (-8, 0, 8)]; [K.box('hz', x - 3.2, x + 3.2, 6.6, 7.6, 9, 9.3, drop='k') for x in (-8, 0, 8)]; [K.box('slate', x - .5, x + .5, 0, 8, 9, 9.8, drop='kb') for x in (-12, -4, 4, 12)]
    K.turn('grey', [(2.6, 15.4), (2.6, 21), (3.2, 21.4), (3.2, 23), (2.4, 24), (0, 24)], 12, -5, 0, -2); vessel(K, 'paintB', 2.6, 12, 21, 7, -2, 12, 2); bits(K, 61, -12, 12, 7.8, 9.6, 9, 6); K.box('crush', 5, 10, 0, 1.8, 10, 13)

# ---------- outside: pressurised modules, 48 x 24 x 28, seen from all round and from below ----------
def belt(K, zone, r, x0, x1, a0, a1, y, z, n=6): # a strip of lit windows round a drum lying along x, from the angle a0 to a1 (0 = +z, pi / 2 = up)
    for i in range(n): a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; K.sheet(zone, [(x0, y + sin(a) * r, z + cos(a) * r), (x1, y + sin(a) * r, z + cos(a) * r), (x1, y + sin(b) * r, z + cos(b) * r), (x0, y + sin(b) * r, z + cos(b) * r)])
def cradle(K, x, y, r, w, zone='steel'): K.prism(zone, 'x', [(-r * .8, 0), (r * .8, 0), (r * .8, y - r * .1), (r * .55, y - r * .72), (-r * .55, y - r * .72), (-r * .8, y - r * .1)], x - w / 2, x + w / 2, caps=3)
def handrail(K, x0, x1, y, z): K.rod('yellow', (x0, y, z), (x1, y, z), .1, n=4); [K.rod('yellow', (x0 + (x1 - x0) * i / 6, y - .5, z), (x0 + (x1 - x0) * i / 6, y, z), .07, n=4) for i in range(7)]
@part(.5, 1)
def mModDrum(K): # a living drum, two rows of windows, a dome on top
    hull(K, 'paintA', 11, -23, 23, 13, 0, 18, 7); [belt(K, 'win_warm', 11.12, x, x + 5.4, a - .1, a + .1, 13, 0, 1) for x in (-16.5, -9.6, -2.7, 4.2, 11.1) for a in (.05, .5, pi - .05, pi - .5)]; [cradle(K, x, 13, 11, 1.4) for x in (-13, 13)]
    K.turn('grey', [(5, 23), (5, 25.4), (4.4, 25.8)], 12, -9, 0, 0); K.turn('glass', [(4.4, 25.8), (3.6, 27.4), (2, 28.3), (0, 28.6)], 12, -9, 0, 0); K.box('steel', 4, 15, 23.4, 25, -4, 4, bev=.3); bits(K, 71, -15, 15, 1.5, 3.4, 8.2, 4); [handrail(K, -15, 15, y, z) for y, z in ((21.6, 8.2), (21.6, -8.2))]; truss(K, (12, 25, 0), (12, 28, 0), 1, 1, 1.5, 'steel', .2); K.box('quilt_gold', -4, 2, 23.6, 24.4, -5, 5)
@part(.5, 1)
def mModTwin(K): # two drums one over the other in a cage
    for y, c in ((7, 'paintA'), (20.6, 'paintB')): hull(K, c, 6.6, -23, 23, y, 0, 14, 6); [belt(K, 'win_cool' if y > 9 else 'win_warm', 6.72, x, x + 4.6, a - .14, a + .14, y, 0, 1) for x in (-16, -4, 8) for a in (.1, pi - .1)]
    [K.box('steel', x - .45, x + .45, 0, 28, z - .45, z + .45) for x in (-15, 0, 15) for z in (-8, 8)]; [K.box('steel', x - .4, x + .4, y - .4, y + .4, -8, 8) for x in (-15, 0, 15) for y in (.4, 13.8, 27.6)]; [K.beam('steel', (-15, .4, z), (0, 13.8, z), .5) for z in (-8, 8)]; [K.beam('steel', (0, 13.8, z), (15, 27.6, z), .5) for z in (-8, 8)]
    K.box('quilt_gold', -13, -3, 11.6, 16, 5.4, 7.8, bev=.5); tank(K, 'frost', 2, 3, 13, 13.8, 7, 10, 2); K.box('grey', -6, 6, 27, 29, -4, 4, bev=.3); globe(K, -23.4, 29 - 8, 0, .5, 'lit_red')
@part(.5, 1)
def mModBlock(K): # a square workshop, stepped, hatches and a lit bay
    K.box('paintA', -22, 22, 3, 19, -10, 10, bev=1); K.box('paintB', -15, 12, 19, 27, -8, 8, bev=.8); K.box('slate', -23, 23, 0, 3, -7, 7, bev=.4); K.box('slate', -23, 23, 18.4, 19.4, -11, 11)
    for a in (0, pi): K.at(0, 0, 0, a, lambda: (panes(K, 'win_warm', -12, 9, 21.6, 24.4, 8), panes(K, 'win_cool', 4, 19, 13, 15.4, 10), K.box('lit_warm', -16, -4, 5, 12, 10, 10.1, drop='klrbt'), K.box('dark', -16, -4, 12, 13, 10, 10.8, drop='k'), [K.box('steel', x - .35, x + .35, 4.4, 12, 10, 10.7, drop='k') for x in (-16.3, -10, -3.7)], bits(K, 73, 0, 20, 4, 12, 10, 9, deep=1.2), handrail(K, -21, 21, 20.6, 10.6)))
    K.turn('grey', [(3, 27), (3, 28.6), (0, 28.6)], 10, -8, 0, 0); K.box('quilt_gold', 14, 21, 19.4, 24, -6, 6, bev=.6); K.box('hz', -22, 22, 3.1, 4, 10, 10.08, drop='klr')
@part(.5, 1)
def mModTower(K): # a standing drum: three decks of windows round it
    K.turn('paintA', [(4, 0), (9, 2.6), (11.4, 4.4), (11.4, 23), (8, 26), (4, 27.4), (0, 27.6)], 18); [K.turn('steel', [(11.4, y - .3), (11.9, y - .3), (11.9, y + .3), (11.4, y + .3)], 18) for y in (4.6, 10.6, 16.6, 22.8)]; [K.turn('win_warm', [(11.5, y), (11.5, y + 2.4)], 18) for y in (6.4, 12.4, 18.4)]; K.turn('glass', [(3.6, 27.2), (3, 29), (0, 30)], 10)
    for s in PM: lie(K, 'paintB', [(5, -6), (6, -5), (6, 5), (4.4, 6.6), (2.6, 7), (2.6, 8), (0, 8)][::s] if s > 0 else [(0, -8), (2.6, -8), (2.6, -7), (4.4, -6.6), (6, -5), (6, 5), (5, 6)], 14, s * 15, 13.6); [lie(K, 'steel', [(6, -.2), (6.3, -.2), (6.3, .2), (6, .2)], 14, s * x, 13.6) for x in (12, 19)]
    [K.beam('steel', (s * 15, 7.6, z * 3), (s * 7, 2, z * 2), .6) for s in PM for z in PM]; bits(K, 74, -6, 6, 2.6, 4.2, 10.2, 3)
@part(.5, 1)
def mModCluster(K): # four small drums round a spine, tanks, a foil box
    truss(K, (-23, 14, 0), (23, 14, 0), 5, 5, 5, 'steel', .5)
    for i, (y, z, c) in enumerate(((20.6, 6, 'paintA'), (20.6, -6, 'paintB'), (7.4, 6, 'paintB'), (7.4, -6, 'paintA'))): x = (-5, 4, 6, -4)[i]; hull(K, c, 5, x - 15, x + 15, y, z, 12, 6); s = 1 if z > 0 else -1; belt(K, 'win_warm' if i % 2 else 'win_cool', 5.1, x - 9, x + 9, (.1 if s > 0 else pi - .1) - .16, (.1 if s > 0 else pi - .1) + .16, y, z, 1); K.beam('steel', (x, y, z), (x, 14, 0), 1.2)
    [K.turn('quilt_gold', [(0, -2.4), (1.7, -1.7), (2.4, 0), (1.7, 1.7), (0, 2.4)], 10, x, y, z) for x, y, z in ((16, 21, 5), (-17, 7, -5), (17, 20, -6))]; globe(K, -21, 16.6, 0, .6, 'lit_amber')

@part(.35, 1)
def mCrateA(K): # a machine box 14 x 10 x 13, outside
    K.box('paintA', -6.6, 6.6, .8, 12, -4.6, 4.6, bev=.5); K.box('steel', -7, 7, 0, 1, -5, 5); K.box('steel', -7, 7, 11.8, 12.6, -5, 5)
    for a in (0, pi): K.at(0, 0, 0, a, lambda: (bits(K, 81, -6, 6, 1.6, 11.4, 4.6, 9), K.box('vent', -5.4, -1, 8, 11, 4.6, 4.66, drop='klrbt')))
    K.turn('paintB', [(2, 12.6), (2, 13.4), (0, 13.4)], 10, 2.6, 0, 0); globe(K, -5.4, 12.6, 3.4, .35, 'lit_amber')
@part(.35, 1)
def mCrateB(K): # two vessels and a cabinet on a frame
    K.box('steel', -7, 7, 0, .8, -5, 5); K.box('steel', -7, 7, 12.2, 13, -5, 5); [K.box('steel', s * 6.7 - .3, s * 6.7 + .3, .8, 12.2, z * 4.7 - .3, z * 4.7 + .3, drop='bt') for s in PM for z in PM]; [vessel(K, 'frost' if x < 0 else 'paintB', 2.2, .8, 12.2, x, 0, 12, 2) for x in (-4.2, .6)]; K.box('paintA', 3, 6.4, .8, 9, -4, 4, bev=.2); [K.box('dials', 3.5, 5.9, 5, 7, z * 4, z * 4 + z * .06) for z in PM]; pipe(K, [(-4.2, 11, 2.6), (.6, 11, 2.6), (4.6, 9, 2.6)], .3, 'copper', 6)
@part(.35, 1)
def mCrateC(K): # a stepped box under gold quilting, a radiator on its back
    K.box('quilt_gold', -6.4, 2, .8, 12.4, -4.4, 4.4, bev=.6); K.box('paintA', 2, 7, .8, 8, -4.8, 4.8, bev=.3); K.box('steel', -7, 7, 0, .9, -5, 5); [K.box('white', 2.6 + i * .8, 2.9 + i * .8, 8, 13, -4.4, 4.4) for i in range(6)]; [K.box('win_dots', 3, 6.4, 4, 6, z * 4.8, z * 4.86) for z in PM]; [K.box('slate', -6.7, 2.2, y, y + .35, -4.7, 4.7) for y in (4, 8.6)]; lamp(K, -3.6, -.6, 10, 4.5, .4)
@part(.35, 1)
def mTrunkA(K): # 10 m of cable trunk, 5 x 5: a bundle in its stirrups
    for y, z, r, c in ((1.5, -1, .9, 'dark'), (1.5, 1, .9, 'copper'), (3.1, 0, 1, 'grey'), (3, -1.9, .5, 'orange'), (3, 1.9, .5, 'dark')): K.rod(c, (-5, y, z), (5, y, z), r, n=8)
    for x in (-3.4, 0, 3.4): K.box('steel', x - .25, x + .25, 0, .5, -2.4, 2.4); K.box('steel', x - .25, x + .25, 4.2, 4.6, -2.4, 2.4); [K.box('steel', x - .25, x + .25, .5, 4.2, s * 2.25 - .18, s * 2.25 + .18, drop='bt') for s in PM]
@part(.35, 1)
def mTrunkB(K): # a closed gutter with its covers
    K.prism('paintA', 'x', [(-2.2, .2), (2.2, .2), (2.2, 3.2), (1.4, 4.2), (-1.4, 4.2), (-2.2, 3.2)], -5, 5, caps=0); [K.prism('steel', 'x', [(-2.5, 0), (2.5, 0), (2.5, 3.4), (1.5, 4.6), (-1.5, 4.6), (-2.5, 3.4)], x - .25, x + .25, caps=3) for x in (-4.6, 0)]; [K.box('slate', 1, 3.6, 1, 2.8, s * 2.2, s * 2.5) for s in PM]; K.rod('copper', (-5, 4.7, 0), (5, 4.7, 0), .35, n=6)
@part(.35, 1)
def mTrunkC(K): # a junction: a cabinet astride the bundle
    for y, z, r, c in ((1.5, -1, .9, 'dark'), (1.5, 1, .9, 'copper'), (3.1, 0, 1, 'grey')): K.rod(c, (-5, y, z), (5, y, z), r, n=8)
    K.box('paintB', -2.6, 2.6, .2, 4.8, -2.5, 2.5, bev=.3); [K.box('win_dots', -1.6, 1.6, 2.4, 3.8, s * 2.5, s * 2.56) for s in PM]; [K.box('slate', x - .3, x + .3, 0, 4.9, -2.6, 2.6) for x in (-4.4, 4.4)]
@part(.4, 1)
def mFreightA(K): # 16 m of freight pipe, 10 across, its axis at 5
    lie(K, 'paintA', [(4.3, -8), (4.3, 8)], 16, 0, 5); [lie(K, 'steel', [(4.3, -.3), (4.9, -.3), (4.9, .3), (4.3, .3)], 16, x, 5) for x in (-7.6, -2.6, 2.6)]; [pipe(K, [(-8, 5 + sin(a) * 4.7, cos(a) * 4.7), (8, 5 + sin(a) * 4.7, cos(a) * 4.7)], .3, c, 6) for a, c in ((.9, 'copper'), (2.4, 'dark'), (4, 'copper'))]; [belt(K, 'win_dots', 4.36, 3.6, 7, a - .12, a + .12, 5, 0, 1) for a in (.2, pi - .2)]
@part(.4, 1)
def mFreightB(K): # the same with a valve house on it
    lie(K, 'paintA', [(4.3, -8), (4.3, 8)], 16, 0, 5); [lie(K, 'steel', [(4.3, -.3), (4.9, -.3), (4.9, .3), (4.3, .3)], 16, x, 5) for x in (-7.6, 4)]; K.box('paintB', -3, 3, 6.5, 11, -2.6, 2.6, bev=.4); [K.turn('red', [(1.1, 0), (1.1, .3), (0, .3)], 10, x, 11, 0) for x in (0,)]; [lie(K, 'yellow', [(4.3, -.7), (4.6, -.7), (4.6, .7), (4.3, .7)], 16, x, 5) for x in (-3.6, 3)]; [K.box('dials', -1.6, 1.6, 8, 9.6, s * 2.6, s * 2.66) for s in PM]
@part(.4, 1)
def mFreightEnd(K): lie(K, 'paintB', [(4.3, 0), (4.6, .3), (4.6, 1), (3, 3.4), (1.6, 4), (0, 4)], 16, 0, 5); K.rod('steel', (3.6, 5, 0), (5, 5, 0), .9, n=8, caps=3) # its closed end, towards +x

# ---------- solar wings: 10 m along the mast, 30 across, 3.5 thick ----------
def wingbay(K, zone, back): 
    for s in PM: K.box('slate', -4.8, 4.8, 1.55, 1.75, s * 8.2 - 6.4, s * 8.2 + 6.4, drop='tb'); P = [(-4.7, 1.78, s * 8.2 + 6.3), (4.7, 1.78, s * 8.2 + 6.3), (4.7, 1.78, s * 8.2 - 6.3), (-4.7, 1.78, s * 8.2 - 6.3)]; K.sheet(zone, P); K.sheet(back, [(x, 1.5, z) for x, _, z in P[::-1]]); [K.box('grey', -4.9, 4.9, 1.3, 1.95, z - .15, z + .15) for z in (s * 1.7, s * 14.7)]
    truss(K, (-5, 1.7, 0), (5, 1.7, 0), 2.2, 2.2, 2.5, 'steel', .26); [K.rod('grey', (0, 1.7, 0), (0, 1.7, s * 14.8), .18, n=5) for s in PM]
@part(.45, 1)
def mWingBlue(K): wingbay(K, 'solar', 'quilt_gold')
@part(.45, 1)
def mWingGold(K): wingbay(K, 'solar_amber', 'grey')
@part(.45, 1)
def mWingFolded(K): # a bay whose blankets are half folded, seen on a wing under repair
    truss(K, (-5, 1.7, 0), (5, 1.7, 0), 2.2, 2.2, 2.5, 'steel', .26)
    for s in PM:
        for i in range(5): a, b = s * (1.8 + i * 1.5), s * (1.8 + (i + 1) * 1.5); y0, y1 = (1, 2.8) if i % 2 else (2.8, 1); P = [(-4.7, y0, a), (4.7, y0, a), (4.7, y1, b), (-4.7, y1, b)]; K.sheet('solar', P[::s]); K.sheet('quilt_gold', [(x, y - .06, z) for x, y, z in P[::-s]])
@part(.45, 1)
def mWingRoot(K): # the turning joint at the foot of a wing, 8 m, towards -x
    lie(K, 'paintA', [(0, -4), (2, -4), (2.4, -3.4), (2.4, 1), (1.5, 2), (1.5, 4), (0, 4)], 12, 0, 1.75); lie(K, 'yellow', [(2.4, -.5), (2.8, -.5), (2.8, .5), (2.4, .5)], 12, -1, 1.75); K.box('grey', -3, 1, 3.6, 4.6, -1.6, 1.6, bev=.2); [K.box('paintB', -3.4, 0, .6, 2.9, s * 2.4 - .8 + s * .8, s * 2.4 + .8 + s * .8, bev=.15) for s in PM]; globe(K, 2, 3.3, 0, .35, 'lit_red')

# ---------- outside, on the hull and on the frame ----------
@part(0, 1)
def mBoom(K): truss(K, (-3, 2.5, 0), (3, 2.5, 0), 2.6, 2.6, 3, 'paintA', .26) # 6 m of boom, 5 x 5
@part(.35, 1)
def mBoomHead(K): # its head, a flood lamp and an aerial, towards +x
    K.box('paintB', -1, 1.4, .9, 4.1, -1.7, 1.7, bev=.2); K.box('lit_warm', 1.4, 1.5, 1.4, 3.6, -1.3, 1.3, drop='lkfbt'); K.turn('white', [(.2, 4), (.2, 4.6), (1.2, 5)], 9, 0, 0, 0); [K.box('lit_amber', -.4, .4, 2, 2.6, s * 1.7, s * 1.84) for s in PM]; K.rod('steel', (0, 4, -1.2), (0, 6.6, -1.2), .07, n=4)
@part(.35)
def mHullA(K): # a box of the hull, 15 x 10 x 6: a hatch with its wheel, rails
    K.prism('paintA', 'z', [(-7.5, -3), (7.5, -3), (7.5, 2), (6, 4), (-6, 4), (-7.5, 2)], -5, 5, caps=3, bev=.15); K.turn('steel', [(2.6, 4), (2.6, 4.5), (2.2, 4.8), (0, 4.8)], 14, -2, 0, 0); K.turn('yellow', [(1, 4.8), (1, 5.1), (.75, 5.1)], 10, -2, 0, 0); K.box('vent', 2.4, 5.4, 4, 4.3, -3, 3, drop='b')
    for a in (0, pi): K.at(0, 0, 0, a, lambda: (bits(K, 91, -6, 6, -1, 2.6, 5, 5), handrail(K, -5.6, 5.6, 5.2, 4.4)))
@part(.35)
def mHullB(K): # a dome and two small vessels
    K.box('paintB', -7.5, 7.5, -3, 1, -5, 5, bev=.3); K.turn('paintA', [(4, 1), (4, 2.4), (3.2, 4.4), (1.6, 5.6), (0, 6)], 14, -2.6, 0, 0); K.turn('win_cool', [(4.06, 1.3), (4.06, 2.2)], 14, -2.6, 0, 0); tank(K, 'frost', 1.3, 2, 7, 2.3, -2, 10, 2); tank(K, 'quilt_gold', 1.3, 2, 7, 2.3, 2, 10, 2); globe(K, 1.6, 1, 4, .35, 'lit_amber')
@part(.35)
def mHullC(K): # a winch house and folded cranes
    K.box('paintA', -7, 1, -3, 4.4, -4, 4, bev=.4); panes(K, 'win_warm', -6, 0, 2, 3.4, 4); K.at(0, 0, 0, pi, lambda: panes(K, 'win_warm', 0, 6, 2, 3.4, 4)); winch(K, 4, .9, 0, 1.6); K.box('steel', 1, 7.5, -3, 1, -5, 5); K.beam('yellow', (6.4, 1, 3), (-5, 5.4, 3), .6); K.beam('yellow', (6.4, 1, -3), (6.4, 5, -3), .6); K.beam('yellow', (6.4, 5, -3), (-2, 5.6, -3), .5); K.box('hz', 1, 7.5, 0, .9, 5, 5.06, drop='klr')
@part(.4)
def mTankTwin(K): # two frosted tanks on a cradle, 27 x 13.6 x 12
    K.box('steel', -12, 12, -3, .8, -6, 6, bev=.2); [tank(K, c, 3.2, -13, 13, 4.4, z, 14, 4, 'steel') for z, c in ((3.4, 'frost'), (-3.4, 'paintA'))]; tank(K, 'paintB', 2.4, -9, 9, 9.4, 0, 12, 3); [K.beam('steel', (x, .8, s * 6), (x, 9, s * 1.8), .4) for x in (-8, 0, 8) for s in PM]; pipe(K, [(12, 4.4, 3.4), (14, 4.4, 3.4), (14, 9.4, 0), (9, 9.4, 0)], .35, 'copper', 7)
@part(.4)
def mTankBalls(K): # three spheres under quilting
    K.box('steel', -13, 13, -3, .6, -5, 5, bev=.2)
    for i, x in enumerate((-8.6, 0, 8.6)): c = ('quilt_white', 'paintA', 'quilt_gold')[i]; K.turn(c, [(0, .8), (2.4, 1.5), (4.3, 3.4), (5, 6), (4.3, 8.6), (2.4, 10.5), (0, 11.2)], 14, x, 0, 0); K.turn('steel', [(5, 5.7), (5.3, 5.7), (5.3, 6.3), (5, 6.3)], 14, x, 0, 0); [K.beam('steel', (x + a * 4.2, .4, b * 4), (x + a * 3.4, 5.6, b * 3.4), .4) for a in PM for b in PM]
    pipe(K, [(-8.6, 11, 0), (-8.6, 12, 0), (8.6, 12, 0), (8.6, 11, 0)], .35, 'copper', 7)
@part(.4)
def mTankLong(K): # one long striped tank with its manway and ladder
    K.box('steel', -12, 12, -3, .7, -5, 5, bev=.2); tank(K, 'paintA', 5.2, -13.4, 13.4, 6.2, 0, 16, 2, 'steel'); [lie(K, 'paintB', [(5.2, -1.4), (5.28, -1.4), (5.28, 1.4), (5.2, 1.4)], 16, x, 6.2) for x in (-6, 6)]; K.turn('steel', [(1.4, 11), (1.4, 12.2), (1.7, 12.2), (1.7, 12.6), (0, 12.6)], 10); [K.prism('slate', 'x', [(-4.6, .7), (4.6, .7), (4, 3), (-4, 3)], x - .8, x + .8, caps=3) for x in (-8, 8)]; handrail(K, -9, 9, 11.8, 2)
@part(.4)
def mPanelFins(K): # radiators on the hull, 38 x 16 x 16: white fins side by side
    K.box('steel', -18, 18, -3, 1.2, -6, 6, bev=.2); [K.box('white', x - .18, x + .18, 1.8, 15.6, -7.4, 7.4) for x in (i * 3.2 - 16 for i in range(11))]; [K.rod('copper', (-17, y, z), (17, y, z), .35, n=7) for y in (3, 14) for z in (-5, 5)]
@part(.4)
def mPanelSlope(K): # four leaning panels one behind the other
    K.box('steel', -19, 19, -3, .8, -7, 7, bev=.2)
    for i in range(4): x = -14.4 + i * 9.6; K('radiator', solid([[(x - 4.2, 1.2, -6.6), (x + 4.2, 1.2, -6.6), (x + 4.2, 1.7, -7), (x - 4.2, 1.7, -7)], [(x - 4.2, 14.8, 5.8), (x + 4.2, 14.8, 5.8), (x + 4.2, 15.3, 5.4), (x - 4.2, 15.3, 5.4)]])); [K.beam('steel', (x + s * 3.4, .6, 6), (x + s * 3.4, 12.6, 4), .4) for s in PM]; K.box('yellow', x - 4.4, x + 4.4, 14.7, 15.4, 5.2, 6.1)
@part(.4)
def mPanelDrum(K): # a turning drum of panels
    K.box('steel', -18, 18, -3, 1, -5, 5, bev=.2); [K.beam('steel', (s * 16.6, 1, z * 3), (s * 16.6, 8, 0), .7) for s in PM for z in PM]; lie(K, 'slate', [(0, -17.6), (1.2, -17.6), (1.2, 17.6), (0, 17.6)], 8, 0, 8); [lie(K, 'radiator', [(0, x - 3.8), (6.6, x - 3.8), (7, x - 3.4), (7, x + 3.4), (6.6, x + 3.8), (0, x + 3.8)], 10, 0, 8) for x in (-12, -4, 4, 12)]

# ---------- mass driver ----------
@part(.35, 1)
def mBarA(K): # 10 m of three copper bars on insulators, 4 x 5
    [K.box('copper', -5, 5, y - .55, y + .55, z - .45, z + .45, drop='lr', bev=0) for y, z in ((1.4, -1.1), (1.4, 1.1), (3.5, 0))]; [K.box('steel', x - .3, x + .3, 0, .5, -2, 2) for x in (-3, 3)]; [K.turn('ivory', [(.4, .4), (.25, .6), (.4, .8)], 7, x, 0, z) for x in (-3, 3) for z in (-1.1, 1.1)]; [K.box('steel', x - .2, x + .2, .4, 4.6, s * 1.9 - .15, s * 1.9 + .15) for x in (-3, 3) for s in PM]; [K.box('steel', x - .2, x + .2, 4.3, 4.7, -2, 2) for x in (-3, 3)]
@part(.35, 1)
def mBarB(K): # the same, its joint under a white sleeve
    [K.box('copper', -5, 5, y - .55, y + .55, z - .45, z + .45, drop='lr') for y, z in ((1.4, -1.1), (1.4, 1.1), (3.5, 0))]; K.box('white', -1.6, 1.6, .3, 4.6, -1.9, 1.9, bev=.25); K.box('yellow', -1.7, 1.7, 2.2, 2.7, -2, 2); [K.box('steel', x - .3, x + .3, 0, .6, -2, 2) for x in (-4, 4)]
@part(.35, 1)
def mCaseA(K): # a capacitor case, 15 x 10 x 15: two rows of cans behind a frame, insulators on top
    K.box('paintA', -7, 7, .6, 12, -4.4, 4, bev=.35); K.box('steel', -7.4, 7.4, 0, .8, -5, 5)
    for a in (0, pi): K.at(0, 0, 0, a, lambda: ([K.box('paintB', x - 1.25, x + 1.25, y, y + 4.6, 4, 4.9, drop='k', bev=.12) for x in (-5, -1.7, 1.6, 4.9) for y in (1.4, 6.8)], [K.box('lit_warm', x - .5, x + .5, y + 4, y + 4.25, 4.9, 4.96, drop='klrbt') for x in (-5, -1.7, 1.6, 4.9) for y in (1.4, 6.8)]))
    for x in (-4.4, 0, 4.4): K.turn('ivory', [(.9, 12), (.6, 12.5), (.9, 13), (.6, 13.5), (.9, 14), (.3, 14.2), (.3, 15)], 9, x, 0, 0)
    K.box('copper', -5, 5, 14.6, 15, -.35, .35)
@part(.35, 1)
def mCaseB(K): # standing cans in a rack
    K.box('steel', -7.2, 7.2, 0, .8, -5, 5); K.box('steel', -7.2, 7.2, 7.4, 8, -5, 5); [K.turn(('paintA', 'paintB')[(i + j) % 2], [(1.9, .8), (1.9, 12), (1.5, 12.6), (.5, 12.8), (.5, 14), (0, 14)], 11, -4.8 + i * 4.8, 0, -2.3 + j * 4.6) for i in range(3) for j in range(2)]; [K.box('copper', -5, 5, 13.5, 13.9, z - .25, z + .25) for z in (-2.3, 2.3)]; [K.box('steel', s * 7 - .25, s * 7 + .25, .8, 13, z * 4.8 - .25, z * 4.8 + .25, drop='b') for s in PM for z in PM]; [K.box('win_dots', -2, 2, 3, 4.4, z * 4.9, z * 5) for z in PM]
@part(.35, 1)
def mCaseC(K): # a transformer in its fins
    K.box('paintB', -5, 5, .8, 11, -3, 3, bev=.3); [K.box('steel', -6 + i * 1.3 - .15, -6 + i * 1.3 + .15, 1.4, 10.4, -4.8, 4.8) for i in range(10) if 1]; K.box('steel', -7.4, 7.4, 0, .8, -5, 5); tank(K, 'paintA', 1.4, -5, 5, 13, 0, 10, 2); [K.turn('ivory', [(.6, 11), (.4, 11.5), (.6, 12), (.4, 12.5)], 8, x, 0, 2.2) for x in (-3, 0, 3)]; lamp(K, -1, 1, 8, 4.8)
@part(.4, 1)
def mCryoA(K): # a tank, 39 x 16 x 16, frosted
    tank(K, 'frost', 6.6, -19, 19, 8, 0, 18, 4, 'steel'); [cradle(K, x, 8, 6.6, 1.2) for x in (-10, 10)]; pipe(K, [(-16, 14, 0), (-16, 15.6, 0), (16, 15.6, 0), (16, 14, 0)], .5, 'copper', 7); [K.sheet('word_HELIUM', [(x * s, y, 6.72 * s) for x, y in ((-6.4, 7.2), (6.4, 7.2), (6.4, 8.8), (-6.4, 8.8))]) for s in PM]
@part(.4, 1)
def mCryoB(K): # two lean tanks, one over the other
    [tank(K, c, 3.6, -19, 19, y, z, 14, 5, 'steel') for y, z, c in ((4, 3.4, 'paintA'), (4, -3.4, 'frost'), (11.6, 0, 'paintB'))]; [K.box('steel', x - .5, x + .5, 0, 15.6, s * 7.2 - .4, s * 7.2 + .4) for x in (-13, 0, 13) for s in PM]; [K.box('steel', x - .5, x + .5, y, y + .7, -7.2, 7.2) for x in (-13, 0, 13) for y in (0, 7.4, 15.2)]
@part(.3)
def mBuffer(K): # a damper, 8 x 4 x 5, its plunger towards +z
    K.box('slate', -3.8, 3.8, 0, 1, -1.8, 1, bev=.15); [face(K, 'yellow', [(0, -1.4), (1.2, -1.4), (1.2, .2), (.5, .2), (.5, 1.2), (1.3, 1.2), (1.3, 1.7), (0, 1.7)], 10, x, 2.6, 0) for x in (-2.2, 2.2)]; K.box('paintA', -3.8, 3.8, 1, 4.6, -1.9, -1.2, bev=.1); K.box('hz', -3.8, 3.8, 4, 4.6, -1.2, -1.12, drop='klr'); globe(K, 0, 4.6, -1.5, .3, 'lit_amber')
@part(.35)
def mPalletRack(K): # a rack of freight, 26 x 7.3 x 13
    [K.box('paintA', x - .2, x + .2, 0, 12.6, z - .2, z + .2, drop='b') for x in (-12.6, -4.2, 4.2, 12.6) for z in (-3.2, 3.2)]
    for k, y in enumerate((.3, 4.6, 8.9)):
        [K.box('orange', -12.6, 12.6, y - .25, y + .15, z - .15, z + .15) for z in (-3.2, 3.2)]
        for i in range(6):
            x = -10.5 + i * 4.2; q = hsh(k, i, 5); c = ('corr_orange', 'sand', 'grey', 'quilt_white', 'corr_green', 'crush')[int(q * 6)]; h = 1.8 + 1.4 * hsh(k, i, 6)
            if q < .9: K.box('slate', x - 1.7, x + 1.7, y + .15, y + .4, -2.8, 2.8); K.box(c, x - 1.55, x + 1.55, y + .4, y + .4 + h, -2.6, 2.6)
    K.beam('paintA', (-12.6, .3, -3.2), (-4.2, 12.6, -3.2), .16); K.beam('paintA', (4.2, 12.6, -3.2), (12.6, .3, -3.2), .16)

# ---------- the greenhouse ----------
@part(.3)
def mBed(K): # a hydroponic bed, 7 x 3 x 3: a white trough, its lamp bar, the crop
    K.prism('white', 'x', [(-1.5, 1.1), (1.5, 1.1), (1.2, .2), (-1.2, .2)], -3.5, 3.5, caps=3); K.box('ivory', -3.6, 3.6, 1.05, 1.3, -1.6, 1.6); K.box('soil', -3.3, 3.3, 1.3, 1.34, -1.3, 1.3, drop='b')
    [K('leafA', blob(.62, (1.05, .8, 1), (x, 1.62, z), .3, 2.4, x + z, 1)) for x in (-2.7, -1.35, 0, 1.35, 2.7) for z in (-.72, .72)]; [K.rod('white', (s * 3.3, 1.2, -1.2), (s * 3.3, 3, -1.2), .07, n=4) for s in PM]; K.box('white', -3.4, 3.4, 2.9, 3.05, -1.3, -.5); K.box('lit_grow', -3.2, 3.2, 2.82, 2.9, -1.2, -.6)
@part(.3)
def mBedTall(K): # the same with climbing beans on their nets
    K.prism('white', 'x', [(-1.5, 1.1), (1.5, 1.1), (1.2, .2), (-1.2, .2)], -3.5, 3.5, caps=3); K.box('ivory', -3.6, 3.6, 1.05, 1.3, -1.6, 1.6); K.box('soil', -3.3, 3.3, 1.3, 1.34, -1.3, 1.3, drop='b')
    for z in (-.7, .7): [K('leafB', blob(.55, (.9, 1.5, .5), (x, 2.05, z), .4, 2.6, x * 2 + z, 1)) for x in (-2.8, -1.7, -.6, .6, 1.7, 2.8)]; K.rod('white', (-3.4, 3, z), (3.4, 3, z), .05, n=4); [K.rod('white', (x, 1.2, z), (x, 3, z), .05, n=4) for x in (-3.4, 0, 3.4)]
    [K('fruit', blob(.13, (1, 1, 1), (x, 1.7 + .9 * hsh(x), s * 1.05), sub=1)) for x in (-2.4, -1.2, .2, 1.4, 2.6) for s in PM]
def trays(K, k): # a terrace 16 x 15 x 12 in three steps, each a white trough full of green, a walk behind
    for i in range(3):
        y, z = i * 3.9 + .2, 4.6 - i * 4.6; K.prism('white', 'x', [(z - 2.2, y), (z + 2, y), (z + 2.3, y + 2), (z - 2.2, y + 2)], -8, 8, caps=0); K.box('ivory', -8, 8, y + 1.9, y + 2.2, z + 2, z + 2.5, drop='lr'); K.box('soil', -8, 8, y + 1.8, y + 1.9, z - 2.2, z + 2.1, drop='lrb')
        for j in range(6): x = -6.7 + j * 2.67; q = hsh(i, j, k); K(('leafA', 'leafB', 'leafA')[i] if k else ('leafB', 'leafA', 'leafB')[i], blob(1.45, (1.05, .72 + .3 * q, 1.1), (x, y + 2.5, z + .2), .32, 1.3, i * 9 + j + k * 31, 1))
        if i < 2: K.sheet('leafHang', [(-8, y + .1, z + 2.52), (8, y + .1, z + 2.52), (8, y + 2.15, z + 2.52), (-8, y + 2.15, z + 2.52)]) if k else [K('fruit', blob(.3, (1, 1, 1), (-7 + j * 2.1, y + 2.5 + .5 * hsh(j, i), z + 1.7), sub=1)) for j in range(7)]
        K.box('lit_grow', -7.6, 7.6, y + 3.4, y + 3.55, z - 2.6, z - 2.3) if i < 2 else None
    [K.rod('white', (x, 0, z), (x, h, z), .3, n=7) for x in (-7.6, 7.6) for z, h in ((-6.6, 11.8), (-2, 8), (2.6, 4))]; K.box('white', -8, 8, 11.4, 11.7, -7.2, -6.6, drop='lr')
@part(.45)
def mTerraceA(K): trays(K, 0)
@part(.45)
def mTerraceB(K): trays(K, 1)
@part(.45)
def mTerraceLeg(K): # the storey under it, 16 x 15 x 10: white columns, pipes, a shelf of seedlings under lamps
    [K.rod('white', (x, 0, z), (x, 10, z), .42, n=8) for x in (-7, 7) for z in (-6, 6)]; K.box('white', -8, 8, 9.4, 10, -7.2, 7.2, drop='lr'); K.beam('white', (-7, .4, -6), (7, 9.4, -6), .3); K.beam('white', (7, .4, -6), (-7, 9.4, -6), .3); K.box('ivory', -7.6, 7.6, 4.4, 4.8, -5, 5); [K('leafA', blob(1.2, (1.3, .6, 1.5), (x, 5.1, z), .3, 1.4, x + z, 1)) for x in (-5.6, -1.9, 1.9, 5.6) for z in (-2.6, 2.6)]; K.box('lit_grow', -7, 7, 7.4, 7.6, 2, 2.6); K.box('lit_grow', -7, 7, 7.4, 7.6, -2.6, -2); pipe(K, [(-8, 1.4, 6.8), (8, 1.4, 6.8)], .35, 'copper', 7, 6)
@part(.35, 1)
def mIrrig(K): # 11 m of irrigation bar, 3.5 x 3: nozzles and lamps, hung from above
    truss(K, (-5.5, 2.2, 0), (5.5, 2.2, 0), 1.4, 1.2, 2.2, 'white', .16); K.rod('steel', (-5.5, 1.2, 0), (5.5, 1.2, 0), .26, n=7); [K.turn('copper', [(.3, .3), (.12, .7), (.12, 1.1)], 6, x, 0, 0) for x in (-4.4, -2.2, 0, 2.2, 4.4)]; [K.box('lit_white', x - 1.3, x + 1.3, 1.3, 1.45, s * 1.5 - .25, s * 1.5 + .25) for x in (-2.75, 2.75) for s in PM]; [K.box('white', x - 1.4, x + 1.4, 1.45, 1.75, s * 1.5 - .35, s * 1.5 + .35) for x in (-2.75, 2.75) for s in PM]; [K.beam('white', (x, 1.6, -1.5), (x, 1.6, 1.5), .12) for x in (-2.75, 2.75)]
@part(.3)
def mValve(K): # a valve and its cabinet, 8 x 3.4 x 6
    deck(K, -4, 4, .2, -1.7, 1.7, 'fklr'); pipe(K, [(-3.6, .2, 0), (-3.6, 3.4, 0), (.4, 3.4, 0), (.4, .2, 0)], .6, 'copper', 9); face(K, 'red', [(1.3, 0), (1.3, .2), (1.05, .2)], 12, -1.6, 3.4, 1.2); K.rod('red', (-1.6, 3.4, .5), (-1.6, 3.4, 1.3), .12, n=5); K.beam('red', (-2.8, 3.4, 1.3), (-.4, 3.4, 1.3), .12); K.beam('red', (-1.6, 2.2, 1.3), (-1.6, 4.6, 1.3), .12); K.box('paintB', 1.4, 3.6, .2, 5, -1.1, .9, bev=.12); K.box('dials', 1.7, 3.3, 2.6, 4.2, .9, .95, drop='klrbt'); globe(K, 2.5, 5, 0, .3)
@part(.3)
def mCabinets(K): # three cabinets, their dials and a lamp
    deck(K, -4, 4, .2, -1.7, 1.7, 'fklr'); [(K.box(c, x - 1.2, x + 1.2, .2, h, -1, .9, bev=.12), K.box(z, x - .85, x + .85, h - 2.2, h - .7, .9, .95, drop='klrbt'), K.box('vent', x - .8, x + .8, .7, 1.7, .9, .94, drop='klrbt')) for x, h, c, z in ((-2.6, 5, 'paintA', 'dials'), (0, 4.2, 'paintB', 'win_dots'), (2.6, 5.4, 'paintA', 'dials'))]; cables(K, (-2.6, 5, 0), (2.6, 5.4, 0), -1, .1, 2)

# ---------- far away: the station ----------
@part(.8)
def mTanksBalls(K): # 42 x 28 x 28, on the lattice
    [K.turn(c, [(0, y - r), (r * .5, y - r * .87), (r * .87, y - r * .5), (r, y), (r * .87, y + r * .5), (r * .5, y + r * .87), (0, y + r)], 12, x, 0, z) for x, y, z, r, c in ((-12, 9, 5, 8.4, 'paintA'), (4, 10, -5, 9.4, 'paintB'), (15, 7, 7, 6.4, 'frost'), (-10, 21, -6, 6, 'quilt_gold'))]; K.box('steel', -21, 21, 0, 2, -13, 13); [K.box('steel', x - .8, x + .8, 0, 26, z - .8, z + .8) for x in (-20, 0, 20) for z in (-13, 13)]; [K.box('steel', -20, 20, 25, 26.4, z - .7, z + .7) for z in (-13, 13)]; [K.beam('steel', (-20, 2, z), (0, 25, z), .9) for z in (-13, 13)]
@part(.8)
def mTanksRows(K): # lying tanks, three over three
    [tank(K, ('paintA', 'frost', 'paintB')[(i + j) % 3], 4, -19, 19, 5.4 + j * 11, -9.4 + i * 9.4, 12, 3, 'steel') for i in range(3) for j in range(2)]; [K.box('steel', x - .7, x + .7, 0, 27, z - .7, z + .7) for x in (-14, 14) for z in (-14, -4.7, 4.7, 14)]; [K.box('steel', x - .7, x + .7, y, y + 1.2, -14, 14) for x in (-14, 14) for y in (0, 10.6, 26)]
@part(.8)
def mTanksStand(K): # standing tanks round a mast
    [vessel(K, ('paintA', 'paintB')[i % 2], 5.6, 1, 22 + 4 * (i % 3), x, z, 12, 3) for i, (x, z) in enumerate(((-14, -7), (-14, 7), (0, 7.6), (14, 7), (14, -7)))]; truss(K, (0, 0, -5), (0, 28, -5), 4, 4, 5, 'steel', .6); K.box('steel', -21, 21, 0, 1.6, -13, 13); K.box('paintB', -6, 6, 24, 28, -8, -2, bev=.5)
@part(.9, 1)
def mSpoke(K): # a spoke of the ring, 66 x 24 x 22, its axis at 11
    lie(K, 'paintA', [(4.4, -33), (4.4, 33)], 12, 0, 11); [lie(K, 'steel', [(4.4, -.6), (5, -.6), (5, .6), (4.4, .6)], 12, x, 11) for x in (-27, -9, 9, 27)]; truss(K, (-33, 11, 0), (33, 11, 0), 22, 19, 11, 'steel', .8); [belt(K, 'win_dots', 4.5, x, x + 9, a - .14, a + .14, 11, 0, 1) for x in (-22, 4) for a in (0, pi)]; lie(K, 'paintB', [(4.4, -5), (6.4, -4), (6.4, 4), (4.4, 5)], 12, 17, 11)
# the ring: 92 long, its axis at 0, every end the same collar, so that seventy-four of them close
def ringEnds(K): [lie(K, 'steel', [(0, -2.6), (12, -2.6), (13, -2), (13, 2), (12, 2.6), (0, 2.6)], 14, s * 44.6) for s in PM]; [lie(K, 'slate', [(10.5, -3), (10.5, 3)], 14, s * 40) for s in PM]
def drumRing(K, zone, r, x0, x1, n=18, rows=4, warm='win_warm'): lie(K, zone, [(10, x0 - 3), (r, x0), (r, x1), (10, x1 + 3)], n); [lie(K, 'steel', [(r, -.7), (r + .9, -.7), (r + .9, .7), (r, .7)], n, x0 + (x1 - x0) * i / 3) for i in range(4)]; w = (x1 - x0) / 3; [belt(K, warm if (i + j) % 4 else 'win_cool', r + .12, x0 + w * i + 1.4, x0 + w * (i + 1) - 1.4, a - .075, a + .075, 0, 0, 1) for i in range(3) for j, a in enumerate((-.42, -.14, .14, .42, pi - .42, pi - .14, pi + .14, pi + .42, pi / 2, -pi / 2)[:rows * 2 + 2])]
@part(.9, 1)
def mRing1(K): ringEnds(K); drumRing(K, 'paintA', 22, -34, 34)
@part(.9, 1)
def mRing2(K): # two drums, a garden under glass between them
    ringEnds(K); drumRing(K, 'paintA', 20, -36, -12); drumRing(K, 'paintB', 20, 12, 36); lie(K, 'glass', [(13, -9), (17, -6), (17, 6), (13, 9)], 16); lie(K, 'leafA', [(9, -8), (12.6, -5), (12.6, 5), (9, 8)], 12); [lie(K, 'steel', [(17, -.4), (17.6, -.4), (17.6, .4), (17, .4)], 16, x) for x in (-5, 0, 5)]
@part(.9, 1)
def mRing3(K): # square blocks on a spine
    ringEnds(K); lie(K, 'slate', [(11, -40), (11, 40)], 12)
    for i, (x, h) in enumerate(((-26, 21), (0, 24), (26, 19))): K.box(('paintA', 'paintB')[i % 2], x - 11, x + 11, -h * .9, h, -20, 20, bev=1.6); [K.at(x, 0, 0, a, lambda: [K.sheet('win_warm' if (i + j) % 3 else 'win_cool', [(-9, y, 20.1), (9, y, 20.1), (9, y + 3, 20.1), (-9, y + 3, 20.1)]) for j, y in enumerate((-14, -8, -2, 4, 10, 15)) if y + 3 < h - 1]) for a in (0, pi)]
    [K.box('steel', -38, 38, y, y + 1.2, z - .6, z + .6) for y in (-12, 12) for z in (-20.6, 20.6)]
@part(.9, 1)
def mRingDome(K): # the dome
    ringEnds(K); lie(K, 'paintA', [(10, -36), (17, -30), (17, 30), (10, 36)], 16); K.turn('paintB', [(20, -6), (23.6, -2), (23.6, 7), (21, 9)], 22); K.turn('win_warm', [(23.7, 1.6), (23.7, 5)], 22); K.turn('glass', [(21, 9), (18.6, 17), (12, 23), (5, 25.4), (0, 26)], 16); [K('white', hose([(cos(a) * r, y, sin(a) * r) for r, y in ((21.2, 9), (18.8, 17.2), (12.2, 23.2), (5, 25.7), (0, 26.2))], .45, 4)) for a in (i / 8 * TAU for i in range(8))]; K.turn('leafA', [(20, 8.8), (12, 12), (5, 15), (0, 16)], 9); K.turn('paintA', [(0, -24), (8, -23), (14, -16), (20, -6)], 18)
@part(.9, 1)
def mRingDock(K): # the dock: an open hangar with a ship in it
    ringEnds(K); K.box('paintA', -34, 34, 10, 23, -21, 21, bev=1.4); K.box('paintA', -34, 34, -23, -12, -21, 21, bev=1.4); [K.box('paintB', s * 28 - 6, s * 28 + 6, -13, 11, -20, 20) for s in PM]; K.box('lit_warm', -21.8, 21.8, -11.8, 9.8, -2, 2, drop='lrbt'); K.box('hz', -22, 22, 9.4, 11, 20.9, 21.2, drop='k'); K.box('hz', -22, 22, -13, -11.4, 20.9, 21.2, drop='k'); lie(K, 'white', [(0, -17), (3, -16), (6, -10), (6, 8), (4, 13), (0, 14)], 12, 0, -2, 12); K.box('orange', -6, 6, 2, 5, 9, 15, bev=.6); [K.sheet('win_warm', [(-30, y, 21.1), (30, y, 21.1), (30, y + 3, 21.1), (-30, y + 3, 21.1)]) for y in (13, 18)]
@part(.9, 1)
def mRingMast(K): # a slim drum and a mast with its dishes
    ringEnds(K); drumRing(K, 'paintB', 16, -34, 34, 16, 2); truss(K, (0, 16, 0), (0, 44, 0), 6, 6, 6, 'steel', .8); truss(K, (0, -16, 0), (0, -34, 0), 6, 6, 6, 'steel', .8); [K('white', shift(to_x(turned([(0, 0), (4, .7), (7, 2.4), (7.3, 2.6), (4, 1.3), (0, .5)], 14)), x + 3 * s, y, 0)) for s, x, y in ((1, 0, 30), (1, 0, 40))]; globe(K, 0, 44, 0, 1.4, 'lit_red'); K.turn('paintA', [(8, 16), (8, 20), (5, 23), (0, 23)], 12)
@part(.9, 1)
def mRingDark(K): # the dark one: its plates are off, its windows out
    ringEnds(K); lie(K, 'slate', [(11, -38), (11, 38)], 12); [hoop(K, 'steel', 21, 1.4, 1.4, 18, x) for x in (-32, -19, -6, 7, 20, 33)]; [K.beam('steel', (-32, sin(a) * 20.4, cos(a) * 20.4), (33, sin(a) * 20.4, cos(a) * 20.4), 1) for a in (i / 8 * TAU for i in range(8))]
    for i in range(5):
        for j in range(8):
            if hsh(i, j, 3) < .55: a = j / 8 * TAU; b = a + TAU / 8; x = -32 + i * 13; K(('paintA', 'paintB')[(i + j) % 2], solid([[(x + 1, sin(t) * r, cos(t) * r), (x + 12, sin(t) * r, cos(t) * r)][::1] + [(x + 12, sin(t) * (r - .6), cos(t) * (r - .6)), (x + 1, sin(t) * (r - .6), cos(t) * (r - .6))] for t, r in ((a + .04, 21.4), (b - .04, 21.4))]))
    [globe(K, x, 21.5, 0, .9, 'lit_amber') for x in (-19, 20)]

# ---------- the halls. Wall bays: 20 long, 12 high, their back at z = 0, 1.8 thick towards +z; three of them one over the other make a wall ----------
def bay(K, zone='wallA', frame_='frameA', h=12): K.box(zone, -10, 10, 0, h, 0, .3, drop='klrbt'); K.box(frame_, -10, 10, h - .5, h, 0, .9, drop='kl'); K.box(frame_, -10, 10, 0, .5, 0, .9, drop='kl')
@part(.35)
def mWallRecA(K): # recycling: ribbed plates, a duct along, cabinets
    bay(K); [K.box('corr_wallB', x - 2.9, x + 2.9, 1, 7.2, .3, .6, drop='k') for x in (-6.4, 0, 6.4)]; lie(K, 'frameB', [(.8, -10), (.8, 10)], 9, 0, 9.4, 1.1); [K.box('frameA', x - .3, x + .3, 8.4, 10.4, .3, 1.9, drop='k') for x in (-8, 0, 8)]; bits(K, 101, -9, 9, 1.2, 6.8, .6, 6); lamp(K, -2, 2, 7.6, .3)
@part(.35)
def mWallRecB(K): # a row of shuttered doors, one lit
    bay(K); [K.box('lit_warm' if i == 1 else 'corr_wallB', x - 2.4, x + 2.4, .6, 6, .3, .42, drop='k') for i, x in enumerate((-6.6, 0, 6.6))]; [K.box('hz', x - 2.8, x + 2.8, 6, 6.7, .3, 1, drop='k') for x in (-6.6, 0, 6.6)]; [K.box('frameA', x - .35, x + .35, .5, 6.7, .3, 1, drop='k') for x in (-9.4, -3.9, -2.7, 2.7, 3.9, 9.4)]; [digit(K, d, 1.6, x, 7.8, .34) for d, x in ((1, -6.6), (2, 0), (3, 6.6))]; pipe(K, [(-10, 10.4, .9), (10, 10.4, .9)], .3, 'copper', 6, 5)
@part(.35)
def mWallRecC(K): # a gallery with its railing and a lit room behind the glass
    bay(K); K.box('frameB', -8, 8, 4.4, 9, .3, .8, drop='k'); panes(K, 'win_warm', -7.4, 7.4, 5.4, 8, .8); K.box('frameA', -10, 10, 3.2, 3.6, 0, 1.8, drop='kl'); K.sheet('rail', [(-10, 3.6, 1.7), (10, 3.6, 1.7), (10, 4.8, 1.7), (-10, 4.8, 1.7)]); [K.prism('frameA', 'x', [(.3, 1.4), (1.7, 3.2), (.3, 3.2)], x - .2, x + .2, caps=3) for x in (-8, 0, 8)]; bits(K, 103, -9, 9, .8, 2.8, .3, 4); ladder(K, 9, .5, 3.6, 1.2)
@part(.35)
def mWallRecD(K): # braces and a stack of pipes
    bay(K); K.beam('frameB', (-10, .5, .7), (0, 11.5, .7), .5); K.beam('frameB', (10, .5, .7), (0, 11.5, .7), .5); [pipe(K, [(-10, y, .7), (10, y, .7)], r, c, 7, 5) for y, r, c in ((2, .4, 'copper'), (3.2, .5, 'grey'), (4.4, .3, 'dark'))]; K.box('wallB', -2.6, 2.6, 5.4, 9, .3, 1.5, drop='k', bev=.15); K.box('vent', -2, 2, 6, 8.4, 1.5, 1.54, drop='klrbt'); lamp(K, -8, -5, 10, .3); lamp(K, 5, 8, 10, .3)
@part(.35)
def mWallLock(K): # the lock: thick ribs, rubber, amber lamps
    bay(K, 'wallD', 'frameB'); [K.prism('slate', 'x', [(0, 0), (1.8, 0), (1.3, 1.4), (1.3, 10.6), (1.8, 12), (0, 12)], x - .7, x + .7, caps=3) for x in (-9.3, -3, 3, 9.3)]; [K.box('hz', x - .7, x + .7, 1.4, 3, 1.3, 1.36, drop='klr') for x in (-9.3, 9.3)]; [lamp(K, x - 1.2, x + 1.2, 9.4, .3, .4, 'lit_amber') for x in (-6, 0, 6)]; K.box('dark', -2.2, 2.2, 2, 7, .3, 1, drop='k', bev=.15); K.box('dials', -1.5, 1.5, 4, 6, 1, 1.05, drop='klrbt'); pipe(K, [(3.8, 2, .8), (8.6, 2, .8)], .4, 'copper', 7)
@part(.35)
def mWallWhiteA(K): # braking hall and airlock: quilted white panels, lamps in line
    bay(K, 'wallW', 'frameW'); [K.box('wallW', x - 3, x + 3, a, b, .3, .8, drop='k', bev=.2) for x in (-6.5, 0, 6.5) for a, b in ((1, 5), (5.5, 8.6))]; lamp(K, -9, 9, 9.6, .3, .5, 'lit_white'); K.box('hz', -10, 10, .5, .95, .9, .96, drop='klr'); K.rod('orange', (-9.6, 5.25, 1.3), (9.6, 5.25, 1.3), .12, n=5)
@part(.35)
def mWallWhiteB(K): # the same with a suit locker and a port
    bay(K, 'wallW', 'frameW'); face(K, 'frameB', [(2.6, 0), (2.6, .8), (2, .8), (2, .2)], 16, -5.4, 5.4, .3); face(K, 'win_cool', [(0, .2), (2, .2)], 16, -5.4, 5.4, .3); [K.box('dark', x - .9, x + .9, 1, 4.8, .3, .9, drop='k') for x in (1.2, 3.6, 6, 8.4)]; [K('white', blob(.5, (.9, 1, .8), (x, 4, 1), sub=1), cube(x - .55, x + .55, 1.4, 3.4, .7, 1.3)) for x in (1.2, 6, 8.4)]; K.box('frameB', 0, 9.6, 5, 5.5, .3, 1.3, drop='k'); lamp(K, 1, 9, 6.6, .3, .4, 'lit_white'); K.rod('orange', (-9.6, 1.4, 1), (-.6, 1.4, 1), .12, n=5); bits(K, 105, 0, 9, 7.6, 11, .3, 4, ('white', 'grey', 'steel'))
@part(.35)
def mWallGalleryA(K): # the service gallery, 20 x 12: copper feeders and warm lamps between them
    bay(K, 'wallB', 'frameB'); [pipe(K, [(-10, y, 1), (10, y, 1)], .62, 'copper', 9, 5) for y in (2, 3.6, 5.2)]; [K.box('frameA', x - .25, x + .25, .8, 6.2, .3, 1.9, drop='k') for x in (-7, 0, 7)]; [lamp(K, x - 1.5, x + 1.5, 7.2, .3) for x in (-5, 5)]; lie(K, 'corr_wallA', [(1, -10), (1, 10)], 9, 0, 9.8, 1.2)
@part(.35)
def mWallGalleryB(K):
    bay(K, 'wallB', 'frameB'); [pipe(K, [(x, .5, .9), (x, 7, .9), (x + 1.6, 8.6, .9), (x + 1.6, 11.6, .9)], .5, c, 8, 3) for x, c in ((-9, 'copper'), (-7.4, 'copper'), (-5.8, 'grey'))]; K.box('wallA', -2.4, 9, 1, 8, .3, 1.4, drop='k', bev=.2); K.box('dials', -1.6, 2, 4, 6.6, 1.4, 1.45, drop='klrbt'); K.box('win_dots', 3, 8.2, 4.6, 6.4, 1.4, 1.45, drop='klrbt'); K.box('vent', -1.6, 8.2, 1.6, 3, 1.4, 1.45, drop='klrbt'); lamp(K, 0, 6, 8.8, .3); K.turn('red', [(.7, 0), (.7, .15)], 9, -4.2, 3, 1)
@part(.35)
def mWallGalleryC(K): # a niche with a pump, a railing in front
    bay(K, 'wallB', 'frameB'); K.box('dark', -8, 2, .6, 7, .3, .36, drop='klrbt'); K.box('frameA', -8.4, 2.4, 7, 7.6, .3, 1.6, drop='k'); tank(K, 'rust', 1.1, -7, -2, 2.2, 1, 10, 2, 'yellow', .2); pipe(K, [(-2, 2.2, 1), (.6, 2.2, 1), (.6, 9, 1), (10, 9, 1)], .55, 'copper', 8, 4); K.sheet('rail', [(-8, .6, 1.8), (2, .6, 1.8), (2, 1.8, 1.8), (-8, 1.8, 1.8)]); lamp(K, -6, -1, 6.3, .36); K.box('wallA', 4, 9, .8, 7.6, .3, 1.3, drop='k', bev=.2); K.sheet('word_COEUR', [(3.7, 5, 1.34), (9.3, 5, 1.34), (9.3, 5.7, 1.34), (3.7, 5.7, 1.34)])
@part(.5)
def mWallReactorA(K): # the reactor hall: bays 24 x 24, 3 thick, a deck half way
    K.box('wallR', -12, 12, 0, 24, 0, .4, drop='klrbt'); K.box('frameA', -12, 12, 11.4, 12.2, 0, 3, drop='kl'); K.sheet('rail', [(-12, 12.2, 2.9), (12, 12.2, 2.9), (12, 13.5, 2.9), (-12, 13.5, 2.9)]); [K.box('wallB', x - 3.2, x + 3.2, 1, 10, .4, 1.3, drop='k', bev=.25) for x in (-7.6, 0, 7.6)]; panes(K, 'win_ember', -9, 9, 3, 6, 1.35); [K.box('slate', x - .5, x + .5, 1, 10, 1.3, 1.9, drop='k') for x in (-11.4, -3.8, 3.8, 11.4)]; bits(K, 111, -11, 11, 14, 22, .4, 9, deep=1.6); lamp(K, -6, 6, 22.6, .4, .5)
@part(.5)
def mWallReactorB(K): # great louvres between ribs
    K.box('wallR', -12, 12, 0, 24, 0, .4, drop='klrbt'); [K.box('slate', -10, 10, 2 + i * 2.5, 3.6 + i * 2.5, .4 + .2 * (i % 2), 1.6, drop='k') for i in range(8)]; [K.box('frameA', s * 11 - 1, s * 11 + 1, 0, 24, .4, 2.6, drop='kbt') for s in PM]; K.box('frameA', -12, 12, 22.6, 23.4, 0, 2.6, drop='kl'); [globe(K, s * 11, 20, 2.8, .5) for s in PM]; pipe(K, [(-12, 1, 1.6), (12, 1, 1.6)], .8, 'copper', 9, 6)
@part(.5)
def mWallReactorC(K): # ducts that rise, rooms lit low down
    K.box('wallR', -12, 12, 0, 24, 0, .4, drop='klrbt'); [lie_(K, x, r, c) for x, r, c in ((-9, 1.6, 'copper'), (-5, 1.6, 'wallB'), (-1.4, 1.1, 'copper'))]; K.box('wallB', 2, 11, 1, 22, .4, 2, drop='k', bev=.3); [panes(K, 'win_warm' if y < 12 else 'win_dots', 3, 10, y, y + 2.4, 2.05) for y in (4, 9, 15)]; [K.box('frameA', -12, 12, y, y + .7, 0, 2.6, drop='kl') for y in (7.4, 19)]; lamp(K, 3, 10, 1.6, 2, .5)
def lie_(K, x, r, zone): K.rod(zone, (x, 0, 1.7), (x, 24, 1.7), r, n=10); [K.turn('slate', [(r, -.3), (r + .3, -.3), (r + .3, .3), (r, .3)], 10, x, y, 1.7) for y in (3, 13)]

# frames and roofs
@part(.35)
def mLegRec(K): # a portal leg, 10 m high, 2 along the road (x), 1.6 deep (z), its back at z = 0
    [K.box('frameA', s * .85 - .2, s * .85 + .2, 0, 10, 0, 1.6, drop='bt') for s in PM]; K.box('frameB', -.65, .65, 0, 10, .6, .9, drop='bt'); [K.box('frameA', -.9, .9, y, y + .5, .1, 1.5) for y in (0, 3.3, 6.6)]; K.box('hz', -1.06, 1.06, .6, 2.4, 1.6, 1.66, drop='klr')
@part(.35, 1)
def mBeamRec(K): # 10 m of its beam, lying along x, hung under y = 0, 2.4 high, with one sodium lamp
    K.box('frameA', -5, 5, -.35, 0, -.9, .9, drop='lr'); K.box('frameA', -5, 5, -2.4, -2.05, -.9, .9, drop='lr'); [K.beam('frameA', (a, -2.1, 0), (b, -.3, 0), .4) for a, b in ((-5, -2.5), (0, -2.5), (0, 2.5), (5, 2.5))]; K.box('slate', -1.6, 1.6, -3, -2.4, -.8, .8); K.box('lit_warm', -1.4, 1.4, -3.15, -3, -.6, .6, drop='t')
@part(.35, 1)
def mKneeRec(K): K.prism('frameA', 'z', [(0, 0), (4.4, 0), (4.4, -2.4), (1.6, -5.6), (0, -5.6)], -.7, .7, caps=3, bev=.15); K.prism('frameB', 'z', [(.7, -.7), (3.8, -.7), (3.8, -2.1), (1.3, -4.9), (.7, -4.9)], -.85, .85, caps=3) # the corner between leg and beam, towards +x
def roofbay(K, seed): K.box('roofA', -10, 10, -.3, 0, -10, 10, drop='lrkf'); [K.box('frameB', -10, 10, -1.4, -.3, z - .3, z + .3, drop='lrt') for z in (-6.6, 0, 6.6)]
@part(.4, 1)
def mRoofA(K): roofbay(K, 1); lie(K, 'corr_wallA', [(1.3, -10), (1.3, 10)], 9, 0, -2.6, -3.4); [K.box('steel', x - .2, x + .2, -4.1, -.3, z - .1, z + .1) for x in (-6, 6) for z in (-4.9, -1.9)]; [K.box('lit_warm', x - 2.4, x + 2.4, -2, -1.8, 2.6, 4.2, drop='t') for x in (-5, 5)]; [K.box('slate', x - 2.6, x + 2.6, -1.8, -1.3, 2.4, 4.4) for x in (-5, 5)] # 20 x 20 of roof, hung under y = 0: a duct, two lamps
@part(.4, 1)
def mRoofB(K): roofbay(K, 2); K.box('slate', -6, 6, -2.2, -.3, 2, 8); K.box('vent', -5, 5, -2.25, -2.2, 3, 7, drop='klrft'); [pipe(K, [(-10, -2, z), (10, -2, z)], r, c, 7, 5) for z, r, c in ((-7.6, .5, 'copper'), (-5, .35, 'grey'), (-3.8, .35, 'dark'))]; cables(K, (-10, -1.4, .8), (10, -1.4, .8), 1.6, .12, 2) # a fan box, pipes
@part(.4, 1)
def mRoofC(K): # a skylight on the black of space, its bars
    [K.box('roofA', -10, 10, -.3, 0, *z, drop='lr') for z in ((-10, -5), (5, 10))]; [K.box('roofA', *x, -.3, 0, -5, 5, drop='kf') for x in ((-10, -7), (7, 10))]; [K.box('frameB', s * 7 - .4, s * 7 + .4, -1.4, 0, -5, 5) for s in PM]; [K.box('frameB', -7, 7, -1.4, 0, s * 5 - .4, s * 5 + .4) for s in PM]; K.box('pane', -7, 7, -.3, -.2, -5, 5, drop='lrkf'); [K.box('frameB', x - .2, x + .2, -.8, -.2, -5, 5) for x in (-3.5, 0, 3.5)]; [K.box('lit_warm', x - 2, x + 2, -1.6, -1.4, 7, 8.4, drop='t') for x in (-5, 5)]
@part(0, 1)
def mRibBio(K): # one length of a rib of the vault, 1 m along x, to be drawn out; its outer side at y = 0, 1.8 deep, 1.1 wide
    K.box('white', -.5, .5, -.5, 0, -.55, .55, drop='lr'); K.box('white', -.5, .5, -1.8, -1.4, -.45, .45, drop='lr'); K.box('ivory', -.5, .5, -1.4, -.5, -.15, .15, drop='lr')
@part(.35)
def mRibFootBio(K): # its foot on the wall, 3 x 2 x 12
    K.prism('white', 'z', [(-1.2, 0), (1.6, 0), (1.3, 3), (.5, 12), (-.5, 12), (-.7, 3)], -.8, .8, caps=3, bev=.12); K.box('ivory', -1.5, 1.9, -.2, 1.2, -1.2, 1.2, bev=.15); K.box('lit_white', 1.2, 1.5, 4, 7, -.25, .25); pipe(K, [(1.5, 1.2, .7), (.9, 9, .7)], .16, 'copper', 5)
@part(.35)
def mWallBio(K): # the foot of the vault between two ribs, 12 x 12: white panels, a walk, a gutter of fern
    K.box('wallW', -6, 6, 0, 12, 0, .4, drop='klrbt'); [K.box('wallW', x - 2.6, x + 2.6, 4.4, 10.8, .4, .8, drop='k', bev=.15) for x in (-3, 3)]; K.box('ivory', -6, 6, 2.6, 3.8, .4, 1.8, drop='klr'); [K('leafA' if i % 2 else 'leafB', blob(.9, (1.2, .8, .8), (-5 + i * 2, 4, 1.3), .35, 1.5, i, 1)) for i in range(6)]; K.sheet('leafHang', [(-6, 1, 1.85), (6, 1, 1.85), (6, 3.6, 1.85), (-6, 3.6, 1.85)]); pipe(K, [(-6, 11.4, .8), (6, 11.4, .8)], .25, 'copper', 6)
def glassbay(K, bars, rows): # 12 m along the curve of the vault (x), 12 between two ribs (z), under y = 0: panes, thin bars, two stringers
    K.sheet('glass', [(-6, -.3, 6), (6, -.3, 6), (6, -.3, -6), (-6, -.3, -6)]); [K.box('white', x - .12, x + .12, -.55, -.1, -6, 6, drop='kf') for x in bars]
    [K.box('white', -6, 6, -.5, -.15, z - .09, z + .09, drop='lr') for z in rows]; [K.box('ivory', -6, 6, -1, -.5, s * 5.2 - .2, s * 5.2 + .2, drop='lrt') for s in PM]
@part(0, 1)
def mGlassBioA(K): # closed panes, a mist pipe and its nozzles, a strip of white light
    glassbay(K, (-6, -3.6, -.4, 2.6, 6), (-2.1, 1.4)); pipe(K, [(-6, -1.2, 3), (6, -1.2, 3)], .14, 'copper', 6); [K.box('steel', x - .15, x + .15, -1.7, -1.2, 2.85, 3.15) for x in (-4.6, -1, 3.2)]; K.box('slate', -3.2, 2.2, -.9, -.55, -3.9, -3.3); K.box('lit_white', -3, 2, -1, -.9, -3.8, -3.4, drop='t')
@part(0, 1)
def mGlassBioB(K): # two leaves ajar on their jacks, a pane replaced by a plate, a vine come along the bars
    glassbay(K, (-6, -2.8, .6, 3.4, 6), (-3, 2.2)); [(K.beam('white', (x, -.5, -2.6), (x, -1.9, 1.8), .22), K.beam('steel', (x, -.5, 1.8), (x, -1.8, 1.4), .14)) for x in (-2.5, .3)]; K.sheet('glass', [(-2.5, -1.9, 1.8), (.3, -1.9, 1.8), (.3, -.5, -2.6), (-2.5, -.5, -2.6)]); K.box('white', -2.6, .4, -2, -1.78, 1.7, 1.95)
    K.box('wallW', 3.5, 5.9, -.5, -.3, -2.9, 2.1); [K('leafA' if i % 2 else 'leafB', blob(.55, (1.3, .6, 1), (-5.6 + i * 1.15, -.95, 5 - .5 * (i % 3)), .35, 1.5, i, 1)) for i in range(5)]
@part(.5)
def mRibReactor(K): # 24 m of a round rib of the reactor hall, 4 along the wall (x), 5 deep (z), its back at z = 0
    [K.box('frameA', s * 1.7 - .35, s * 1.7 + .35, 0, 24, 0, 5, drop='bt') for s in PM]; K.box('frameB', -1.35, 1.35, 0, 24, 1, 3.6, drop='bt'); [K.box('frameA', -1.9, 1.9, y, y + 1, .2, 4.8) for y in (0, 8, 16)]; [K.box('lit_warm', -.9, .9, y + 3, y + 5, 3.6, 3.7, drop='klrbt') for y in (1, 17)]; K.box('hz', -2.1, 2.1, 9.4, 11, 5, 5.06, drop='klr')
@part(.25, 1)
def mBeamReactor(K): # 24 m of its roof beam along x, hung under y = 0, 8 high
    truss(K, (-12, -4, 0), (12, -4, 0), 3, 7.4, 8, 'frameA', .9); K.box('frameA', -12, 12, -.6, 0, -2, 2, drop='lr'); lamp(K, -4, 4, -7.6, 1.9, .7); K.box('lit_cold', -4, 4, -8.2, -7.9, -1.2, 1.2, drop='t'); K.box('slate', -4.3, 4.3, -7.9, -7.5, -1.5, 1.5)
@part(.5, 1)
def mRoofReactor(K): # 24 x 24 of its roof, under y = 0: coffers, a cold strip, a duct
    K.box('roofA', -12, 12, -.4, 0, -12, 12, drop='lrkft'); [K.box('frameB', -12, 12, -2, -.4, z - .4, z + .4, drop='lr') for z in (-11.6, -4, 4)]; [K.box('frameB', x - .4, x + .4, -2, -.4, -12, 12, drop='kf') for x in (-11.6, 0)]; K.box('lit_cold', 3, 9, -1.3, -1.1, -1, 1, drop='t'); lie(K, 'corr_wallB', [(1.4, -12), (1.4, 12)], 9, 0, -3.2, 8)
def hanger(K, kind): # what holds the overhead road: a yoke across it (z), 24 wide, its underside at y = 0, 1 m above the back of the road; the two rods go up from y = 3 and are drawn out
    K.box('frameA', -1.1, 1.1, .2, 1, -12, 12); K.box('frameA', -1.1, 1.1, 2.4, 3, -9, 9); [K.beam('frameB', (0, 1, s * a), (0, 2.4, s * b), 1.2, .5) for s in PM for a, b in ((11, 8.6), (6, 8.6), (6, 3), (0, 3))]; [K.box('yellow', -1.4, 1.4, -.1, 1.3, s * 11.6 - .6, s * 11.6 + .6, bev=.12) for s in PM]
@part(.4, 1)
def mHangerA(K): hanger(K, 0); [K.box('lit_warm', -.6, .6, 0, .2, z - 1.4, z + 1.4, drop='t') for z in (-7, 7)]
@part(.4, 1)
def mHangerB(K): hanger(K, 1); [K.turn('slate', [(1.6, 3), (1.6, 4.4), (.9, 5.2), (0, 5.2)], 9, 0, 0, s * 8) for s in PM]; cables(K, (0, 3, -8), (0, 3, 8), 1.2, .14, 2, side='x')
@part(.4, 1)
def mHangerRod(K): # 10 m of rod, 1.6 thick
    [K.box('frameA', s * .6 - .15, s * .6 + .15, 0, 10, -.7, .7, drop='bt') for s in PM]; K.box('frameB', -.45, .45, 0, 10, -.15, .15, drop='bt'); [K.box('steel', -.85, .85, y, y + .5, -.85, .85) for y in (1, 6)]; K.box('lit_amber', -.3, .3, 3.4, 4, .7, .78, drop='klrbt')

# ---------- the tubes: 12 m along x, origin on the axis of the tube. The road is its inside, at 14 m in the conduit and 12 in the barrel: all of this stands behind it ----------
def slab(K, zone, r0, r1, x0, x1, a0, a1, n=4): # a curved plate of a tube, between two angles (0 = +z, pi / 2 = up)
    A = [a0 + (a1 - a0) * i / n for i in range(n + 1)]; K(zone, solid([[(x0, sin(a) * r0, cos(a) * r0), (x0, sin(a) * r1, cos(a) * r1), (x1, sin(a) * r1, cos(a) * r1), (x1, sin(a) * r0, cos(a) * r0)] for a in A]))
def tube(K, seed, zone='paintA', skip=()): # the outer skin: eight plates of different ages, pipes along, cabinets
    for i in range(8):
        if i in skip: continue
        a = (i - .5) * TAU / 8; slab(K, (zone, 'paintB', zone, 'steel')[int(hsh(seed, i) * 4)], 14.3, 14.9 + .25 * hsh(seed, i, 2), -5.9, 5.9, a + .015, a + TAU / 8 - .015, 3)
        q = hsh(seed, i, 4); m = a + TAU / 16
        if q < .35: slab(K, 'slate', 15, 16.1, -3.5 + 2 * q, .5 + 4 * q, m - .14, m + .14, 1)
        elif q < .6: [K.rod(c, (-6, sin(m + d) * 15.5, cos(m + d) * 15.5), (6, sin(m + d) * 15.5, cos(m + d) * 15.5), .34, n=6) for d, c in ((-.06, 'copper'), (.06, 'dark'))]
        elif q < .75: slab(K, 'quilt_gold', 15, 15.5, -4.5, 4.5, m - .25, m + .25, 2)
        else: slab(K, 'lit_white', 15.1, 15.3, -2, 2, m - .03, m + .03, 1)
for i, n in enumerate('ABC'): PARTS['mTube' + n] = (lambda s: lambda K: tube(K, s))(i * 7 + 3); FAR['mTube' + n] = .4; AIR |= {'mTube' + n, 'mTube' + n + 'Far'}
@part(.4, 1)
def mTubeDark(K): tube(K, 33, 'slate') # the one whose lights are out
@part(.4, 1)
def mTubeWindow(K): # the bay with its window, 12.4 m of arc on the side of +z: the frame outside the glass the road is made of
    tube(K, 12, 'paintA', (0,)); [slab(K, 'steel', 14.3, 15.6, x - .35, x + .35, -.44, .44, 4) for x in (-5.5, 0, 5.5)]; [slab(K, 'steel', 14.3, 15.6, -5.8, 5.8, a - .03, a + .03, 1) for a in (-.42, .42)]; [slab(K, 'slate', 14.3, 15, -5.8, 5.8, a - .012, a + .012, 1) for a in (-.15, .15)]
@part(.4, 1)
def mRibA(K): # a rib, 1.2 along x: a white rim, its clamps, its lamps
    hoop(K, 'white', 15.9, 1.5, .8, 32); [slab(K, 'slate', 14.4, 16.3, -.7, .7, a - .07, a + .07, 1) for a in (i / 8 * TAU for i in range(8))]; [slab(K, 'lit_white', 15.9, 16.05, -.25, .25, a - .12, a + .12, 2) for a in ((i + .5) / 8 * TAU for i in range(8))]
@part(.4, 1)
def mRibB(K): # the other: a winding in its clamps
    hoop(K, 'windx_copper', 15.7, 1.1, 1, 32); [hoop(K, 'steel', 16, 1.6, .2, 32, x) for x in (-.6, .6)]; [slab(K, 'yellow' if i % 4 == 0 else 'slate', 15.6, 16.4, -.8, .8, a - .1, a + .1, 1) for i, a in enumerate(i / 12 * TAU for i in range(12))]
@part(.4, 1)
def mCollar(K): # one every 48 m, held by the keel frame: a deep rim and, towards -y, the shoe of its strut
    hoop(K, 'paintA', 17.4, 3, 2.2, 28); [hoop(K, 'steel', 17.8, .7, .5, 28, x) for x in (-1.2, 1.2)]; K.prism('steel', 'x', [(-5, -16), (5, -16), (2.6, -21), (-2.6, -21)], -1.4, 1.4, caps=3, bev=.2); [slab(K, 'yellow', 17.3, 18.3, -.9, .9, a - .08, a + .08, 1) for a in (0, pi / 2, pi, -1, -2.1416)]; [slab(K, 'lit_amber', 17.4, 17.7, -.3, .3, a - .06, a + .06, 1) for a in (.7, 2.4)]
def drive(K): hoop(K, 'dark', 12.8, .5, 1.8, 30) # the iron the road lies on
@part(.5, 1)
def mCoilA(K): # a coil of the mass driver, 6.5 along x, 36 across: a winding between two white cheeks, eight clamps with their lamps, two feeders, a foot
    drive(K); hoop(K, 'windx_copper', 16.6, 3.6, 3, 30); [hoop(K, 'white', 17.3, 4.6, .8, 30, x) for x in (-2, 2)]
    for i in range(8): a = (i + .5) / 8 * TAU; slab(K, 'steel', 16.4, 18, -2.9, 2.9, a - .1, a + .1, 1); slab(K, 'lit_white', 17.3, 17.6, -2.95, -2.5, a + .16, a + .5, 2); slab(K, 'lit_white', 17.3, 17.6, 2.5, 2.95, a + .16, a + .5, 2)
    K.box('slate', -2.4, 2.4, 16.8, 19.4, -2.4, 2.4, bev=.3); [K.rod('copper', (s * 1.2, 18.6, 2), (s * 1.2, 18.6, 4.4), .5, n=7) for s in PM]; K.prism('steel', 'x', [(-6, -16), (6, -16), (3, -20), (-3, -20)], -1.6, 1.6, caps=3)
@part(.5, 1)
def mCoilB(K): # the other: three thin windings on a grey drum
    drive(K); hoop(K, 'paintA', 15.6, 3, 5.4, 30); [hoop(K, 'windx_copper', 16.8, 1.3, .9, 30, x) for x in (-1.9, 0, 1.9)]; [hoop(K, 'steel', 16.2, .6, .3, 30, x) for x in (-2.8, 2.8)]
    for i in range(6): a = i / 6 * TAU; slab(K, 'yellow' if i % 3 == 0 else 'slate', 16.2, 17.6, -2.6, 2.6, a - .13, a + .13, 1); slab(K, 'lit_white', 15.6, 15.9, -2.75, -2.3, a + .25, a + .8, 3)
    K.prism('steel', 'x', [(-5, -15.6), (5, -15.6), (3, -20), (-3, -20)], -1.6, 1.6, caps=3); K.box('quilt_gold', -2, 2, 16.6, 18, -3, 3, bev=.3)

# ---------- the dead panels: what closes a part of the road. x along the road, y up from its surface, z across it; the scenery lays them on the curve (PLACES_ORBITAL.bend) ----------
@part(.3)
def mShield(K): # 4 m of the shield, 1 high (drawn out to the height of the panel), its yellow face towards +z at z = 0, its props behind
    K.prism('yellow', 'x', [(-.35, 0), (0, 0), (0, .9), (-.12, 1), (-.35, 1)], -2, 2, caps=3); K.box('hz', -2, 2, .1, .34, 0, .04, drop='klr'); K.box('slate', -2, 2, .93, 1.02, -.5, .03); [K.box('orange', x - .09, x + .09, 0, .95, 0, .09, drop='kb') for x in (-1.9, 1.9)]; K.box('lit_amber', -.4, .4, .62, .7, 0, .06, drop='klr'); K.beam('slate', (0, .9, -.3), (0, 0, -1.2), .14)
@part(.3)
def mBarrier(K): # 4 m of the low barrier beside the work, 1.3 high
    K.box('yellow', -2, 2, 1, 1.3, -.2, 0, drop='lr'); K.box('hz', -2, 2, .35, .75, -.16, 0, drop='lr'); [K.prism('slate', 'x', [(-.9, 0), (.1, 0), (0, 1.35), (-.25, 1.35)], x - .1, x + .1, caps=3) for x in (-1.8, 0, 1.8)]; K.box('lit_amber', -.25, .25, 1.3, 1.5, -.2, 0)
def pitlight(K, x, y, z, a=0): K.rod('slate', (x, 0, z), (x, y, z), .09, n=5); K.at(x, y, z, a, lambda: (K.box('dark', -.6, .6, -.1, .6, -.25, .1), K.box('lit_warm', -.5, .5, 0, .5, .1, .16, drop='klrbt'))) # a work lamp on its leg
def openfloor(K, x0, x1, z0, z1): # the plates are off: joists, pipes and cables in the hole
    K.box('dark', x0, x1, 0, .05, z0, z1, drop='b'); [K.box('slate', x - .12, x + .12, 0, .35, z0, z1, drop='b') for x in (x0 + (x1 - x0) * i / max(1, round((x1 - x0) / 2)) for i in range(max(1, round((x1 - x0) / 2)) + 1))]; [K.rod(c, (x0, .22, z), (x1, .22, z), .13, n=5) for z, c in zip([z0 + (z1 - z0) * (i + .5) / 4 for i in range(4)], ('copper', 'grey', 'orange', 'copper'))]
def plateUp(K, x, z, a, w=3, h=3, zone='grey'): K.at(x, 0, z, a, lambda: (K.beam(zone, (0, .1, 0), (0, h, -h * .25), w, .18, 3), K.beam('slate', (0, .1, -h * .6), (0, h * .7, -h * .2), .1))) # a plate stood up on its prop
@part(.3)
def fitScaffold(K): # D1, 28 x 20 x 5: plates taken off, scaffold, two lamps
    openfloor(K, -12, 12, -5, 5)
    for x in (-10, -5, 0, 5): [K.rod('yellow', (x, 0, z), (x, 4.6, z), .09, n=5) for z in (-3, 3)]; K.rod('yellow', (x, 2.4, -3), (x, 2.4, 3), .07, n=4)
    [K.box('sand', -10.4, 5.4, 2.4, 2.55, z - .8, z + .8) for z in (-2, 1)]; [K.beam('yellow', (a, 0, z), (a + 5, 4.6, z), .1) for a in (-10, 0) for z in (-3, 3)]; [K.rod('yellow', (-10, 4.5, z), (5, 4.5, z), .07, n=4) for z in (-3, 3)]; [plateUp(K, x, z, a) for x, z, a in ((8.6, -5.6, .3), (-7, 7.4, pi), (1, 7.6, pi + .2), (9, 6.4, -2.6))]; pitlight(K, -12, 4.4, 6, 2); pitlight(K, 11, 4.4, 0, -1.2); cables(K, (-12, 4, 6), (4, 2.5, 2), .8, .08, 2)
@part(.3)
def fitBurnt(K): # D2, 18 x 20 x 5: burnt plates, their cables out, a drum of new cable
    openfloor(K, -8, 4, -6, 6); K('black', blob(1, (4, .5, 3.4), (-3, .15, 0), .4, .9, 2, 2)); [plateUp(K, x, z, a, 3.4, 3.4, c) for x, z, a, c in ((-7, -7, .5, 'black'), (-2, 7.4, 2.9, 'black'), (3, -7.2, -.3, 'rust'))]; [K(c, hose([(x, .2, z), (x + .6, 1.6, z + .5), (x + 1.6, 2.1 + .5 * hsh(x), z - .4), (x + 2.6, .9, z + .4)], .11, 5)) for x, z, c in ((-5, -2, 'copper'), (-3.6, 1, 'orange'), (-2, -.6, 'copper'), (-5.4, 2.4, 'dark'), (-1, 2, 'orange'))]
    spool(K, 'copper', 2, 2, 6.4, 2.1, -1, 'yellow', .75, 14); K(('copper'), hose([(6.2, .5, .6), (4, .2, 2), (1, .3, 1)], .12, 5)); pitlight(K, 4.6, 4.4, 5, -2.4); pitlight(K, -7.6, 4.4, 4.4, 1.9); winch(K, 6.6, 0, 5, .9)
@part(.3)
def fitCapsule(K): # D3, 28 x 20 x 5: a freight capsule held by straps
    lie(K, 'white', [(0, -11), (1.6, -10.4), (2.3, -8.6), (2.4, 7), (2, 9), (1, 10), (0, 10.2)], 14, 0, 2.5); [lie(K, 'orange', [(2.42, -.5), (2.52, -.5), (2.52, .5), (2.42, .5)], 14, x, 2.5) for x in (-7, 5.6)]; [K.sheet('word_FRET', [(s * x, y, s * 2.44) for x, y in ((-3, 2.2), (3, 2.2), (3, 2.95), (-3, 2.95))]) for s in PM]
    for x in (-5, -.6, 3.6): [K.beam('yellow', (x, 0, s * 5), (x, 3.9, s * 1.9), .3, .08) for s in PM]; lie(K, 'yellow', [(2.46, -.15), (2.54, -.15), (2.54, .15), (2.46, .15)], 14, x, 2.5); [winch(K, x, 0, s * 5.2, .5) for s in PM]
    [K.box('slate', x - .5, x + .5, 0, .8, -2, 2) for x in (-7, 0, 6)]; K.box('sand', -11, -8, 0, 1.6, 4.4, 7.4); K.box('quilt_white', 7, 10, 0, 1.8, -7, -4.4); pitlight(K, 9, 4.4, 4.6, -2.4); pitlight(K, -11, 4.4, -4.6, .7)
@part(.3)
def fitHoist(K): # D4, 28 x 15 x 4: a gantry over the open wall, a plate on its chain
    openfloor(K, -11, 10, -3.6, 3.6); [K.beam('yellow', (x, 0, s * 5), (x, 3.9, s * 1), .3) for x in (-6, 4) for s in PM]; K.box('yellow', -7.4, 5.4, 3.7, 4.1, -.25, .25); K.box('slate', -2, -.4, 3.2, 4, -.7, .7); [K.rod('dark', (-1.2, 1.9, z), (-1.2, 3.2, 0), .05, n=4) for z in (-1, 1)]; K.box('grey', -2.8, .4, 1.6, 1.85, -1.5, 1.5); [plateUp(K, x, z, a, 3, 2.6) for x, z, a in ((8, 5, pi), (-9, -5, .2), (1, 5.6, pi - .2))]; pitlight(K, 10.6, 3.8, -4, -.8); K.box('red', -10.6, -8.6, 0, 1.4, 4, 5.4, bev=.1)
@part(.3)
def fitPump(K): # P1 and P2, 15 x 7 x 4: a pump housing, its two pipes go through the floor
    K.box('slate', -7, 7, 0, .5, -3, 3); tank(K, 'paintA', 1.5, -5.6, 1.6, 2.2, 0, 12, 3, 'yellow', .25); K.box('paintB', 2.2, 6.4, .5, 3.4, -1.8, 1.8, bev=.2); [pipe(K, [(x, 0, s * 2.2), (x, 2.2, s * 2.2), (x, 2.2, 0)], .55, 'copper', 8) for x, s in ((-4, 1), (0, -1))]; [K.turn('slate', [(.9, 0), (.9, .7), (.6, .8)], 8, x, 0, s * 2.2) for x, s in ((-4, 1), (0, -1))]; [K.box('dials', 2.8, 5.8, 1.6, 2.8, s * 1.8, s * 1.85) for s in PM]; globe(K, 4.2, 3.5, 0, .35, 'lit_amber')
@part(.3)
def fitMast(K): # B1, 42 x 24 x 46: the root of the great mast, seen from far. Nothing stands out of the panel: a lattice 9 wide at the foot, its lamps and its bands all the way up
    K.box('slate', -11, 11, 0, 1.2, -8, 8, bev=.2); H = 46
    for k in range(6):
        y0, y1 = 1.2 + k * 7.5, 1.2 + (k + 1) * 7.5; w = lambda y: 4.6 - 3.4 * (y - 1.2) / 45; a, b = w(y0), w(y1); z = 'yellow' if k % 2 == 0 else 'white'
        for s in PM: [K.beam(z, (s * a, y0, t * a), (s * b, y1, t * b), .5) for t in PM]; K.beam('steel', (s * a, y0, -a), (s * b, y1, b), .24); K.beam('steel', (-a, y0, s * a), (b, y1, s * b), .24); K.beam('steel', (s * b, y1, -b), (s * b, y1, b), .24); K.beam('steel', (-b, y1, s * b), (b, y1, s * b), .24)
        for s in PM: K.box('lit_warm', -b * .5, b * .5, y1 - .5, y1 + .1, s * b - .15, s * b + .15); K.box('lit_warm', s * b - .15, s * b + .15, y1 - .5, y1 + .1, -b * .5, b * .5)
    K.turn('slate', [(1.8, 46), (1.8, 46.8), (0, 47)], 8); globe(K, 0, 47, 0, .9, 'lit_red'); [K.prism('steel', 'z', [(x, 1.2), (x + (4 if x > 0 else -4), 1.2), (x, 6)], z - .25, z + .25, caps=3) for x in (-4.6, 4.6) for z in (-4, 4)]
    [tank(K, 'frost', 1.2, x - 3, x + 3, 2.6, z, 10, 2) for x, z in ((15, 4), (-15, -4))]; K.box('paintB', -18, -12.6, 0, 3.4, 2, 7, bev=.2); panes(K, 'win_warm', -17.4, -13.2, 1.5, 2.9, 7); K.box('quilt_gold', 12.6, 18, 0, 3, -7.4, -2.4, bev=.3); [pitlight(K, x, 5.4, z, a) for x, z, a in ((-19, -6, 1.2), (19, 6, -1.9), (-10, 9, 2.6), (10, -9, -.5))]
@part(.3)
def fitRadiator(K): # B2, 34 x 24 x 7: fins along the road on a keel
    K.box('slate', -17, 17, 0, .8, -9, 9); [K.prism('white', 'z', [(-16, .8), (16, .8), (14, 6.6), (-12, 6.6)], z - .14, z + .14, caps=3) for z in (i * 2.2 - 7.7 for i in range(8))]; [K.rod('copper', (x, 2, -8.6), (x, 2, 8.6), .35, n=7) for x in (-9, 0, 9)]; [K.rod('copper', (x, 5.6, -8.2), (x, 5.6, 8.2), .25, n=6) for x in (-6, 6)]; [K.box('yellow', x - .4, x + .4, 0, 2.6, s * 9.4 - .4, s * 9.4 + .4) for x in (-15, 15) for s in PM]; [globe(K, x, 2.6, s * 9.4, .35, 'lit_amber') for x in (-15, 15) for s in PM]
@part(.3)
def fitCradle(K): # B3, 28 x 14 x 5: the cradle where the service arm lies
    K.box('slate', -13, 13, 0, .6, -5, 5); [K.prism('yellow', 'x', [(-4, .6), (4, .6), (4, 4.6), (2.6, 4.6), (1.4, 2.4), (-1.4, 2.4), (-2.6, 4.6), (-4, 4.6)], x - .6, x + .6, caps=3) for x in (-9, 0, 9)]; lie(K, 'white', [(0, -12), (1.1, -12), (1.1, 12), (0, 12)], 10, 0, 3.6); [lie(K, 'orange', [(1.1, -.4), (1.5, -.4), (1.5, .4), (1.1, .4)], 10, x, 3.6) for x in (-5, 4)]; K.box('paintB', 11, 13, 1, 4.6, -2, 2, bev=.15); [pitlight(K, x, 4.6, z, a) for x, z, a in ((-12, 5.4, 2.4), (12, -5.4, -.7))]
@part(.3)
def fitCoil(K): # C1, 18 x 16 x 4: a burnt coil lifted off the floor on jacks
    openfloor(K, -6, 6, -5, 5); K.turn('windy_rust', [(3, 2.1), (5.2, 2.1), (5.2, 3.4), (3, 3.4), (3, 2.1)], 20); K.turn('black', [(5.22, 2.3), (5.3, 2.3), (5.3, 3.2), (5.22, 3.2)], 7); [(K.rod('grey', (cos(a) * 4.1, 0, sin(a) * 4.1), (cos(a) * 4.1, 2.1, sin(a) * 4.1), .28, n=7), K.turn('yellow', [(.7, 0), (.7, .8), (.4, .9)], 8, cos(a) * 4.1, 0, sin(a) * 4.1)) for a in (.8, 2.4, 3.9, 5.5)]; plateUp(K, -7.4, 5, 2.4, 3, 2.8, 'black'); pitlight(K, 7.4, 3.9, 4, -2.4); pitlight(K, -7.4, 3.9, -4.6, .9); winch(K, 7, 0, -4.6, .8)
@part(.3)
def fitSled(K): # C2 and C4, 27 x 14 x 4: a cargo sled stopped, its load under nets
    [K.prism('white', 'z', [(-12, .3), (10, .3), (13, 1.4), (12, 1.9), (-12, 1.3)], s * 3.4 - .5, s * 3.4 + .5, caps=3) for s in PM]; K.box('steel', -12, 10, 1.2, 1.7, -4.4, 4.4); [K.box(c, x - 2, x + 2, 1.7, 1.7 + h, z - 1.7, z + 1.7) for x, z, h, c in ((-9, -2, 2, 'corr_orange'), (-9, 2, 2, 'corr_grey'), (-4, 0, 2.3, 'quilt_white'), (1, -2, 1.6, 'corr_green'), (1, 2, 2.1, 'corr_orange'))]
    [K.box('dark', x - .1, x + .1, 1.7, 3.85, -3.9, 3.9) for x in (-10.4, -7.6)]; K.box('paintB', 5, 9.6, 1.7, 3.7, -2, 2, bev=.25); K.box('win_cool', 9.6, 9.66, 2.5, 3.3, -1.6, 1.6, drop='lkfbt'); [K.box('lit_red', -12.1, -12, 1.3, 1.6, s * 3 - .5, s * 3 + .5, drop='rkfbt') for s in PM]; pitlight(K, 12, 3.9, 5, -2.4); pitlight(K, -11, 3.9, 5.6, 2.2)
@part(.3)
def fitRack(K): # C3, 22 x 11 x 4: spare coils standing on a rack
    K.box('slate', -11, 11, 0, .5, -4, 4); [coil(K, 1.75, .5, .9, x, 2.25, 0, 14, 'copper', 'yellow', 3) for x in (-9, -6.6, -4.2, -1.8, .6, 3)]; [K.box('steel', -10.4, 4.4, 1.5, 1.8, s * 2 - .15, s * 2 + .15) for s in PM]; K.box('paintB', 5.6, 10, .5, 3.4, -2, 2, bev=.2); [K.box('win_dots', 6.4, 9.2, 1.6, 2.6, s * 2, s * 2.05) for s in PM]; globe(K, 7.8, 3.5, 0, .3, 'lit_amber')

# ---------- Z01, recycling ----------
def arch(K, zone, iw, y0, y1, rise, ow, oh, x0, x1, n=14, bev=0, square=0): # what the road goes through: two legs and an arch, the opening 2 iw wide from y0 up to y1 + rise
    O = [(-ow, 0), (-ow, y1)] + ([(-ow, oh - 3), (-ow + 3, oh), (ow - 3, oh), (ow, oh - 3)] if square else arc(ow, 0, y1, n, pi, 0, oh - y1)[1:-1]) + [(ow, y1), (ow, 0)]; I = [(iw, 0), (iw, y1)] + (arc(iw, 0, y1, n, 0, pi, rise)[1:-1] if rise else []) + [(-iw, y1), (-iw, 0)]; K.prism(zone, 'x', O + I, x0, x1, caps=3, bev=bev)
def sides(K, fn): [K.at(0, 0, 0, a, fn) for a in (pi / 2, -pi / 2)] # the same on the two faces of a gate, seen from the road
@part(.35)
def gate(K): # REC_GATE, 3 x 30 x 12: the gantry crane of the start, 9 m clear, its trolley parked
    for s in PM:
        [K.beam('yellow', (x * 1.3, 0, s * 14.2), (x * .5, 9, s * 13.6), .7) for x in PM]; K.box('slate', -1.5, 1.5, 0, 1, s * 14.2 - .8, s * 14.2 + .8); K.box('hz', -1.55, 1.55, 1, 1.9, s * 14.2 - .75, s * 14.2 + .75); K.beam('slate', (-1, 4.4, s * 13.9), (1, 4.4, s * 13.9), .4); globe(K, 0, 12.2, s * 13.6, .45, 'lit_amber')
        K.box('yellow', s * 1.2 - .25, s * 1.2 + .25, 9, 11.8, -15, 15); K.box('slate', s * 1.48 - .06, s * 1.48 + .06, 9, 9.3, -15, 15); K.box('slate', s * 1.48 - .06, s * 1.48 + .06, 11.5, 11.9, -15, 15)
    K.box('slate', -1, 1, 11.4, 11.8, -15, 15); K.box('paintB', -1.9, 1.9, 11.9, 13.2, 8, 11.6, bev=.15); [K('dark', rod((0, 12.4, z), (0, 12.4, z + .9), .5, n=8, caps=3)) for z in (7.2, 11.6)]; sides(K, lambda: (word(K, 'PERIHELION', 1.55, 0, 9.65, 1.5), [K.box('lit_warm', x - 1, x + 1, 9.05, 9.3, 1.4, 1.62, drop='k') for x in (-12, -8.6, 8.6, 12)], [digit(K, d, 1.5, x, 9.7, 1.56) for d, x in ((0, -9.4), (1, -8.1), (0, 8.1), (1, 9.4))]))
    [K.box('lit_warm', -.7, .7, 8.8, 9, z - 1.5, z + 1.5, drop='t') for z in (-9, 0, 9)]
@part(.35)
def startwall(K): # REC_STARTWALL, 46 x 14 x 16: twelve chutes in two rows, lit from inside
    K.box('paintA', -23, 23, 0, 15.4, -7, 3.4, bev=.3); K.box('slate', -23.2, 23.2, 15, 16, -7.2, 3.8)
    for j in (0, 1):
        for i in range(6): x = -19 + i * 7.6; y = 1 + j * 7.4; K.box('lit_warm', x - 2.4, x + 2.4, y + 1.6, y + 5, 3.4, 3.46, drop='klrbt'); K.prism('orange', 'x', [(3.4, y + 1.6), (3.4, y + .8), (6.4, y), (6.4, y + .4)], x - 2.5, x + 2.5, caps=3); [K.box('slate', x + s * 2.7 - .25, x + s * 2.7 + .25, y + .4, y + 5.4, 3.4, 5) for s in PM]; K.box('hz', x - 2.9, x + 2.9, y + 5, y + 5.7, 3.4, 5.1, drop='k'); digit(K, (j * 6 + i + 1) % 10, 1.1, x, y + 5.9, 3.5); K('crush', blob(1, (2, .7, 1.2), (x, y + 1, 5.4), .4, 1.3, i + j * 7, 1))
    K.box('slate', -23, 23, 7.2, 7.7, 3.4, 6.8); rails(K, -23, 23, 3.4, 6.7, 7.7, 'f'); [K.box('steel', x - .3, x + .3, 0, 7.2, 6.2, 6.8) for x in (-22.6, -7.6, 7.6, 22.6)]; word(K, 'RECYCLAGE', 1.5, 0, 14.4, 3.9)
@part(.35)
def tribune(K): # REC_TRIBUNE, 60 x 12 x 12: containers stacked as steps, benches of plank, a string of lamps
    for k, (y, z, n) in enumerate(((0, 4, 4), (2.9, .9, 4), (5.8, -2.2, 4))):
        for lv in range(k + 1):
            if lv == k or k: [K.at(-22.5 + i * 15, lv * 2.9, z, 0, lambda c=('corr_orange', 'corr_grey', 'corr_green', 'corr_rust', 'corr_steel')[(i * 2 + k * 3 + lv) % 5]: (K.box(c, -7.3, 7.3, .1, 2.6, -1.5, 1.5), [K.box('slate', s * 7.3 - .15, s * 7.3 + .15, 0, 2.9, -1.55, 1.55) for s in PM], K.box('slate', -7.4, 7.4, 2.55, 2.9, -1.55, 1.55))) for i in range(n)]
        K.box('sand', -29, 29, y + 3.3, y + 3.5, z - .5, z + .1); [K.box('slate', x - .1, x + .1, y + 2.9, y + 3.3, z - .5, z + .1) for x in range(-28, 29, 8)]; rails(K, -29.8, 29.8, z - 1.5, z + 1.45, y + 2.9, 'flr' if k == 0 else 'lr', 1.1)
    [K.rod('slate', (x, 8.7, -3.6), (x, 12, -3.6), .14, n=5) for x in (-29, -14.5, 0, 14.5, 29)]; [K('dark', hose([(x + 14.5 * t, 11.9 - 4 * .9 * t * (1 - t), -3.6) for t in (0, .25, .5, .75, 1)], .06, 4)) for x in (-29, -14.5, 0, 14.5)]; [K.box('lit_warm', x - .2, x + .2, 11, 11.4, -3.8, -3.4) for x in range(-27, 29, 3)]; K.sheet('word_BOUCLE', [(-10, 1, 5.6), (10, 1, 5.6), (10, 3.25, 5.6), (-10, 3.25, 5.6)])
def compactorBody(K): # REC_COMPACTOR, 34 x 16 x 20: two cheeks, a head, thick glass in front, light inside
    for s in PM: K.box('orange', s * 14.5 - 2.5, s * 14.5 + 2.5, 0, 17, -7, 6.4, bev=.35); K.box('hz', s * 14.5 - 2.5, s * 14.5 + 2.5, .8, 2.6, 6.4, 6.5, drop='klr'); bits(K, 120 + s, s * 14.5 - 2.2, s * 14.5 + 2.2, 4, 15, 6.4, 7); lamp(K, s * 14.5 - 1.5, s * 14.5 + 1.5, 15.8, 6.4, .5, 'lit_amber')
    K.box('slate', -17, 17, 15, 20, -8, 7, bev=.35); word(K, 'RECYCLAGE', 1.6, 0, 16.8, 7.1); [K.rod('grey', (x, 20, 0), (x, 21.4, 0), 1.3, n=10, caps=3) for x in (-7, 0, 7)]; K.box('slate', -12, 12, 0, 1.6, -7, 7.4); K.box('dark', -12, 12, 1.6, 15, -7, -6.6); [K.box('lit_warm', s * 11.9 - .1, s * 11.9 + .1, 2, 14.6, -6, -4.6) for s in PM]; K.box('lit_warm', -11, 11, 14.5, 14.9, -5.8, -4.4)
    K.box('glass', -12, 12, 3.4, 13, 6, 6.3, drop='lrbt'); [K.box('steel', x - .3, x + .3, 1.6, 15, 5.8, 6.8) for x in (-12, -4, 4, 12)]; K.box('steel', -12, 12, 3, 3.5, 5.8, 6.8); K.box('crush', -11, 11, 1.6, 4, -5.6, 5, bev=.3)
PARTS['compactor'] = compactorBody; FAR['compactor'] = .35
@part()
def compactorPlate(K): # its moving plate, 22 wide; its underside at y = 0, to be moved between 4.2 and 9.5, at the middle of the compactor
    K.box('yellow', -11.4, 11.4, 0, 1.6, -6.2, 5.4, bev=.2); K.box('hz', -11.4, 11.4, .3, 1.3, 5.4, 5.5, drop='klr'); [K.rod('grey', (x, 1.6, 0), (x, 9, 0), .9, n=10) for x in (-7, 0, 7)]; [K.box('slate', x - 1.4, x + 1.4, 1.6, 2.4, -1.4, 1.4) for x in (-7, 0, 7)]
@part(.4)
def crane(K): # REC_CRANE, 44 x 30 x 32: two portals on rails, two girders; its trolley goes along z
    for s in PM:
        [K.beam('yellow', (s * 19 + x * 3, 0, z), (s * 19 + x * 1, 27, z * .94), 1.1) for x in PM for z in (-13.6, 13.6)]; K.box('yellow', s * 19 - 1, s * 19 + 1, 27, 30, -15, 15, bev=.2); K.box('hz', s * 19 - 1.06, s * 19 + 1.06, 28.6, 29.6, -15, 15, drop='kf'); [K.box('slate', s * 19 - 4, s * 19 + 4, 0, 1.4, z - 1, z + 1, bev=.15) for z in (-13.6, 13.6)]; [K.beam('yellow', (s * 19 + 2, 9, z), (s * 19 - 2, 9, z), .5) for z in (-13.2, 13.2)]; globe(K, s * 19, 30, 14, .6, 'lit_amber')
        K.beam('yellow', (s * 19, 9, -13.2), (s * 19, 27, 13), .5); K.beam('slate', (-22, 30.2, s * 4), (22, 30.2, s * 4), 1.2, 2); lamp(K, s * 12 - 2, s * 12 + 2, 29.2, 4.7)
    K.box('paintB', 12, 17, 22.6, 27, 5, 10, bev=.25); panes(K, 'win_warm', 12.6, 16.4, 24, 26, 10)
@part(.3, 1)
def craneLoad(K): # the trolley and its container; the rail under its wheels is y = 0, it hangs 20 lower
    K.box('slate', -2.4, 2.4, .1, 1.4, -5, 5, bev=.2); K.box('yellow', -1.4, 1.4, 1.4, 2.6, -2, 2); [K.rod('dark', (x, -16, z), (x * .6, .2, z), .08, n=4) for x in (-3, 3) for z in (-1, 1)]; K.box('yellow', -5, 5, -16.6, -16, -1.2, 1.2); K.at(0, -19.3, 0, 0, lambda: box20(K, 0, 0, 0, 0))
@part(.35)
def bales(K): # REC_BALES, 74 x 12 x 14: seven rows of pressed bales, each of its own colours, a few out of line
    for j in range(7):
        for i in range(18):
            q = hsh(i, j, 1)
            if j == 6 and q < .35: continue
            x = -35 + i * 4.1 + (j % 2) * .8; d = .5 * hsh(i, j, 2); c = ('crush', 'crush_orange', 'crush_green', 'crush_grey', 'crush_rust', 'crush')[int(hsh(i, j, 3) * 6)]; K.box(c, x - 1.95, x + 1.95, j * 2 + .03, j * 2 + 1.94, 1.6 + d, 5 + d, drop='k'); K.box('dark', x - .1, x + .1, j * 2 + .06, j * 2 + 1.96, 1.7 + d, 5.05 + d, drop='kb')
    K.box('crush', -36, 36, 0, 11.6, -5.4, 1.8); [K.box('yellow', x - .4, x + .4, 0, 15, -6, 6) for x in (-36.6, 36.6)]; [K.box('steel', x - .25, x + .25, 0, 14.6, 5.7, 6) for x in (-18, 0, 18)]; [lamp(K, x - 1.4, x + 1.4, 14.2, 5.7, .4) for x in (-18, 0, 18)]
@part(.35)
def magnet(K): # REC_MAGNET, 30 x 26 x 30: the scrap pit, its jib crane
    [K.box('slate', *q) for q in ((-15, 15, 0, 3.4, 11.6, 13), (-15, 15, 0, 3.4, -13, -11.6), (-15, -13.6, 0, 3.4, -11.6, 11.6), (13.6, 15, 0, 3.4, -11.6, 11.6))]; K.box('hz', -15, 15, 2.4, 3.4, 13, 13.08, drop='klr'); K('crush', blob(1, (12.6, 5, 10.6), (-1, 1.4, 0), .35, .8, 2, 3)); [K.beam(c, (x, 3, z), (x + 3, 6.6, z + 2), .5, .12, 3) for x, z, c in ((-8, 3, 'rust'), (3, -4, 'grey'), (-2, 5, 'orange'), (6, 4, 'rust'))]
    truss(K, (11, 0, -9), (11, 27, -9), 3, 3, 4, 'yellow', .45); truss(K, (14, 27.4, -11.4), (-8, 27.4, 4), 2.4, 2, 3, 'yellow', .4); K.box('paintB', 8.6, 13.4, 21, 25, -7, -3, bev=.2); panes(K, 'win_warm', 9, 13, 22.2, 24.4, -3); K.beam('yellow', (11, 30, -9), (-6, 28.4, 2.6), .3); K.box('slate', 9.4, 12.6, 28.4, 30, -10.6, -7.4); globe(K, 11, 30, -9, .5, 'lit_red')
@part(.3, 1)
def magnetHead(K): # the magnet and what it holds; the cable comes from y = 0 down to -13
    [K.rod('dark', (x, -11, 0), (x * .3, 0, 0), .09, n=4) for x in (-1, 1)]; K.turn('orange', [(0, -13), (3.2, -13), (3.4, -12.4), (3.2, -11.6), (1.2, -11), (0, -11)], 14); K.turn('hz', [(3.42, -12.7), (3.42, -12)], 14); [K.beam(c, (cos(a) * 1.4, -13.1, sin(a) * 1.4), (cos(a) * 3, -15.4 - hsh(a), sin(a) * 2.6), 1.6, .1, 3) for a, c in ((.3, 'rust'), (1.5, 'grey'), (2.8, 'crush'), (4, 'rust'), (5.2, 'orange'))]; K('crush', blob(1, (1.6, 1.2, 1.5), (0, -14, 0), .5, 1, 5, 1))
@part(.45)
def hoppers(K): # REC_HOPPERS, 84 x 20 x 45: four orange hoppers, a belt over them, legs down to the floor
    for i in range(4):
        x = -30 + i * 20; K('orange', solid([[(x + a * k, y, b * k) for a, b in ((-8.6, -8.6), (8.6, -8.6), (8.6, 8.6), (-8.6, 8.6))] for k, y in ((.22, 13), (.3, 15), (1, 26), (1, 37), (.94, 37), (.94, 35))], 1)); [K.box('slate', x - 8.9, x + 8.9, y, y + .7, 8.4, 8.95) for y in (26, 31, 36.4)]; [K.box('slate', x + s * 8.6 - .4, x + s * 8.6 + .4, 26, 37, 8.3, 9) for s in PM]; digit(K, i + 1, 4.6, x, 27, 8.7); lamp(K, x - 2.5, x + 2.5, 33, 8.6, .6); K('crush', blob(1, (7.6, 1.6, 7.6), (x, 36.4, 0), .3, .7, i, 2)); K.box('slate', x - 2.2, x + 2.2, 11, 13, -2.2, 2.2); K.sheet('ladder', [(x + 6.6, 13, 9), (x + 7.4, 13, 9), (x + 7.4, 37, 9), (x + 6.6, 37, 9)])
        [K.box('steel', x + s * 9.3 - .5, x + s * 9.3 + .5, 0, 26, z - .5, z + .5) for s in PM for z in (-9, 9)]; K.beam('steel', (x - 9.3, 1, 9), (x + 9.3, 13, 9), .5); K.beam('steel', (x + 9.3, 13, 9), (x - 9.3, 25, 9), .5); K.box('steel', x - 9.3, x + 9.3, 12.6, 13.4, 8.6, 9.4)
    truss(K, (-41, 41, 0), (41, 41, 0), 5, 4, 5, 'yellow', .5); K.box('dark', -41, 41, 42.6, 43, -2, 2); [K('crush', blob(1, (2.4, .8, 1.6), (x, 43.3, 0), .4, 1, x, 1)) for x in range(-36, 40, 8)]; [K.box('steel', x - .4, x + .4, 37, 39, z - .4, z + .4) for x in (-40, -20, 0, 20, 40) for z in (-2.2, 2.2)]; rails(K, -41, 41, -2.6, 2.6, 43, 'fk'); K.box('dark', -41, 41, 9.4, 9.8, -1.6, 1.6); truss(K, (-41, 8.4, 0), (41, 8.4, 0), 4, 1.6, 6, 'slate', .35)
@part(.45)
def tower(K): # REC_TOWER, 54 x 18 x 58: control tower with a lit cabin on every side, a screw conveyor that climbs beside it
    K.box('paintA', -14, -4, 0, 42, -5, 5, bev=.4); [K.box('steel', x - .5, x + .5, 0, 42, 5, 5.6) for x in (-13.6, -9, -4.4)]; bits(K, 131, -13, -5, 2, 40, 5, 22, deep=1); [panes(K, 'win_warm', -12.4, -5.6, y, y + 2, 5.1) for y in (12, 24, 34)]; K('paintA', solid([[(-9 + x * k, y, z * k) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for k, y in ((5, 41), (8.4, 45), (8.4, 46.4))], 3))
    for a in (0, pi / 2, pi, -pi / 2): K.at(-9, 46.4, 0, a, lambda: (K.sheet('win_desk', [(-7.6, 0, 7.6), (7.6, 0, 7.6), (8.2, 4.4, 8.2), (-8.2, 4.4, 8.2)]), K.beam('slate', (8, -.2, 8), (8.5, 4.6, 8.5), .6), K.box('hz', -8.4, 8.4, -1.2, -.2, 8.4, 8.5, drop='klr')))
    K.box('slate', -18, 0, 50.8, 52, -9, 9, bev=.3); K.box('paintB', -12, -6, 52, 54, -3, 3); K.rod('steel', (-9, 54, 0), (-9, 58, 0), .16, n=5); globe(K, -9, 57.4, 0, .6, 'lit_red'); [K('white', shift(to_z(turned([(0, 0), (1.4, .3), (2, .9), (1.3, .5), (0, .2)], 10)), -14, 54, 3))]
    a, b = (26, 3, 0), (-2, 40, 0); K.rod('corr_orange', a, b, 2, n=12); [K.rod('slate', tuple(Vector(a).lerp(Vector(b), t)), tuple(Vector(a).lerp(Vector(b), t + .012)), 2.3, n=12) for t in (.02, .25, .5, .75, .97)]; K.box('orange', 21, 27, 0, 5, -4, 4, bev=.3); K('crush', blob(1, (3.4, 1.4, 3.6), (24, 5, 0), .35, .9, 3, 2)); legs(K, 10, 16, -3, 3, 0, 15, .6, 'steel', 2, 7); legs(K, 1, 6, -3, 3, 0, 28, .6, 'steel', 2, 8); K.box('paintB', 2, 9, 0, 7, -6, 3, bev=.3); panes(K, 'win_warm', 3, 8, 3, 5, 3)
@part(.35)
def lockdoor(K): # REC_LOCKDOOR, 5 x 40 x 22: the frame of the lock, its door drawn up inside, amber lamps on the side one comes from (-x)
    arch(K, 'paintA', 15.5, 0, 17, 0, 20, 22, -2.5, 2.5, square=1); K.box('slate', 0, 1, 16.2, 21, -15.4, 15.4); K.box('hz', -.1, .1, 16, 17.2, -15.4, 15.4); K.box('slate', -2.8, 2.8, 0, .5, -15.5, 15.5, drop='b')
    sides(K, lambda: ([K.box('hz', s * 16 - .5, s * 16 + .5, 0, 17, 2.5, 2.9, drop='kb') for s in PM], K.box('hz', -15.5, 15.5, 17, 18, 2.5, 2.9, drop='k'), word(K, 'SAS', 1.8, 0, 18.9, 2.6, 1), [K.turn('yellow', [(1.1, 0), (1.1, 1.4), (.8, 1.8), (0, 1.8)], 9, s * 11, 18.6, 1.9) for s in PM], [K.beam('steel', (s * 18.3, 1, 2.9), (s * 18.3, 16, 2.9), .7) for s in PM], [K.rod('grey', (s * 18.3, 6, 3), (s * 18.3, 14, 3), .3, n=7) for s in PM]))
    [K.box('lit_amber', -2.75, -2.5, y, y + 1.4, s * 17.4 - .35, s * 17.4 + .35, drop='r') for s in PM for y in (3, 7, 11, 15)]; [K.box('lit_cold', 2.5, 2.75, y, y + 1.4, s * 17.4 - .35, s * 17.4 + .35, drop='l') for s in PM for y in (3, 7, 11, 15)]
@part(.3)
def lockcab(K): # REC_LOCKCAB, 30 x 9 x 28: the operator's cabin on its post, as high as the road
    legs(K, -12, 12, -3.4, 3, 0, 16, .8, 'slate', 3, 8); K.box('slate', -15, 15, 16, 16.8, -4.5, 4.5); rails(K, -15, 15, -4.4, 4.4, 16.8); K.box('paintA', -10, 6, 16.8, 25, -3.6, 2.4, bev=.3); K.sheet('win_desk', [(-9.4, 19, 2.5), (5.4, 19, 2.5), (5.4, 23.4, 2.9), (-9.4, 23.4, 2.9)]); [K.box('slate', -10, 6, *y, 2.3, 3, drop='k') for y in ((18.5, 19), (23.4, 24))]; [K.box('slate', x - .2, x + .2, 19, 23.4, 2.5, 3) for x in (-9.6, -4.6, .6, 5.6)]
    K.box('slate', -10.6, 6.6, 25, 25.8, -4.2, 3.4); lamp(K, -8, 4, 25.1, 3.3, .4); K.box('paintB', 8, 13, 16.8, 22, -3, 1, bev=.2); K.box('dials', 8.8, 12.2, 18.8, 21, 1, 1.06, drop='klrbt'); K.turn('grey', [(1, 25.8), (1, 27.4), (0, 28)], 9, -6, 0, 0); globe(K, 4, 25.8, 2, .5, 'lit_amber'); ladder(K, 14, 0, 17, 3.2)
def racked(K, x, y, z, c): K.turn(c, [(.62, 0), (.86, 1.5), (.95, 1.55), (.95, 1.72), (.8, 1.72)], 9, x, y, z); K.turn('dark', [(.8, 1.6), (0, 1.58)], 9, x, y, z)
@part(.3)
def dock(K): # REC_DOCK, 90 x 22 x 29: the return dock. Bins on the wall rack in four rows, more hung from a rail, a washing gantry
    K.box('wallA', -45, 45, 0, 27, -11, -10); [K.box('frameA', x - .6, x + .6, 0, 28, -10, -8.4) for x in range(-45, 46, 15)]; K.box('frameA', -45, 45, 27, 28.9, -11, -7); word(K, 'QUAI', 2.4, -8, 23.6, -8.2)
    for j in range(3):
        y = 4.6 + j * 6.2; K.box('slate', -44, 20, y - .5, y, -10, -5.4); K.box('hz', -44, 20, y - .5, y, -5.4, -5.3, drop='klr'); [K.prism('slate', 'x', [(-10, y - 3), (-5.6, y - .5), (-10, y - .5)], x - .2, x + .2) for x in range(-42, 20, 10)]
        for i in range(22):
            q = hsh(i, j, 7)
            if q > .12: racked(K, -42.4 + i * 2.85, y, -7.6, ('steel', 'yellow', 'green', 'grey', 'orange')[int(q * 5)])
        rails(K, -44, 20, -10, -5.5, y, 'f', .9)
    K.box('yellow', -44, 44, 24.6, 25.4, 3, 3.6); [K.rod('slate', (x, 25.4, 3.3), (x, 28.9, 3.3), .2, n=5) for x in range(-42, 44, 12)]; [(K.rod('dark', (x, 21.6, 3.3), (x, 24.6, 3.3), .06, n=4), racked(K, x, 19.8, 3.3, ('steel', 'yellow', 'grey')[int(hsh(x) * 3)])) for x in range(-40, 20, 5)]
    for x in (28, 38): [K.box('white', x - .8, x + .8, 0, 13, z - .8, z + .8) for z in (-7, 5)]; K.box('white', x - .8, x + .8, 11.6, 13, -7.8, 5.8); K.turn('blue', [(1.4, 1), (1.4, 10.6)], 9, x, 0, -4.4); K.turn('blue', [(1.4, 1), (1.4, 10.6)], 9, x, 0, 2.4); K.box('lit_white', x - .5, x + .5, 11.3, 11.6, -5, 3, drop='t')
    K.box('slate', 22, 44, 0, .8, -9, 7); K.box('grate', 23, 43, .8, .85, -8, 6, drop='lrkfb'); word(K, 'RECYCLAGE', 1.2, 33, 14.6, -8.3); tank(K, 'grey', 1.9, 25, 40, 18.6, -7.6, 12, 3)
@part(.3)
def laundry(K): # REC_LAUNDRY, 34 x 22 x 23: the workshop of the bins: one open on a stand, a screen, a wall of tools, shelves
    K.box('wallA', -17, 17, 0, 16, -11, -10); [K.box('frameA', x - .5, x + .5, 0, 20, z - .5, z + .5) for x in (-16.5, 16.5) for z in (-10, 10)]; K.box('corr_wallB', -17, 17, 19.6, 20.4, -11, 11); K.box('frameA', -17, 17, 18.4, 19.6, 9.6, 10.4); word(K, 'ATELIER', 1.3, 0, 20.8, 9.4); K.box('hz', -17, 17, 18.6, 19.4, 10.4, 10.5, drop='klr')
    K.turn('slate', [(2.6, 0), (2.6, .6), (1, 1), (1, 2.2), (2, 2.4), (0, 2.4)], 12, -5, 0, 2); K.turn('steel', [(1.9, 2.4), (2.6, 7), (2.9, 7.2), (2.9, 7.7), (2.4, 7.7), (2.3, 7.2), (1.8, 3), (0, 3)], 14, -5, 0, 2); K.at(-5, 7.6, -1, 0, lambda: K('orange', shift(to_z(turned([(0, 0), (2.5, 0), (2.8, .3), (1.8, .6), (0, .7)], 14)), 0, 2.9, 0))); [pipe(K, [(-5 + s * 2, 4, 2), (-5 + s * 4.4, 5, 2), (-5 + s * 5, 2, 2)], .12, 'copper', 5) for s in PM]; K.box('sand', -10, 0, 0, 1.2, 5.6, 8)
    K.box('orange', 2, 2.3, 0, 6, -4, 4); K.box('slate', 1.8, 2.5, 6, 6.3, -4.2, 4.2); K.box('slate', 5, 15, 0, 2, 0, 4, bev=.15); K.turn('steel', [(1.9, 2), (2.3, 4.6), (2.4, 5), (0, 5)], 12, 8, 0, 2); K.box('dials', -14, -6, 5, 10, -10, -9.9, drop='klrbt'); [racked(K, x, 8, -8.4, c) for x, c in ((4, 'yellow'), (7, 'steel'), (10, 'green'), (13, 'grey'))]; K.box('slate', 2, 15, 7.4, 8, -10, -7); K.box('crush', 3, 14, 0, 3, -9.6, -7)
    [K.box('lit_warm', x - 2.4, x + 2.4, 17.6, 17.9, -1, .4) for x in (-9, 0, 9)]; [K.box('slate', x - 2.7, x + 2.7, 17.9, 18.4, -1.3, .7) for x in (-9, 0, 9)]; tank(K, 'paintB', 2, -14, 2, 22.4, -4, 12, 3); K.box('slate', -14, 2, 20.4, 21, -5.4, -2.6)
@part(.3)
def board(K): # REC_BOARD, 30 x 6 x 18: the departure board on two legs; one line is lit
    [K.box('slate', x - .6, x + .6, 0, 17, -1, 1) for x in (-11, 11)]; [K.prism('slate', 'x', [(-3, 0), (3, 0), (.8, 4), (-.8, 4)], x - .5, x + .5, caps=3) for x in (-11, 11)]
    for a in (0, pi): K.at(0, 0, 0, a, lambda: (K.box('dark', -15, 15, 6.4, 17.6, 0, 1.3, drop='k', bev=.1), K.sheet('word_DEPARTS', [(-12, 15.3, 1.4), (4, 15.3, 1.4), (4, 17.2, 1.4), (-12, 17.2, 1.4)]), [K.sheet('word_LINE%d' % k, [(-13.6, 13.1 - k * 1.7, 1.4), (13.6, 13.1 - k * 1.7, 1.4), (13.6, 14.7 - k * 1.7, 1.4), (-13.6, 14.7 - k * 1.7, 1.4)]) for k in range(4)], K.box('yellow', -15.3, 15.3, 17.4, 18, 0, 1.6, drop='k'), K.box('yellow', -15.3, 15.3, 6, 6.5, 0, 1.6, drop='k'), lamp(K, -3, 3, 5.4, .8, .35)))

# ---------- Z02, the conduit ----------
@part(.4, 1)
def magMouth(K): # MAG_MOUTH, 6 x 40 x 34: the funnel of the conduit, three rims one in the other, the road at 4
    arch(K, 'paintA', 16.4, 0, 17, 14.2, 20, 34, -3, -.4, 18); arch(K, 'slate', 15.6, 0, 17, 13.4, 18.6, 32.6, -.4, 1.4, 18); arch(K, 'white', 15.4, 0, 17, 13.2, 19.4, 33.4, 1.4, 3, 18); K.box('slate', -2.6, 2.6, 0, 2, -16, 16)
    sides(K, lambda: [K.sheet('lit_white', [(cos(a) * 17.2, 17 + sin(a) * 15, 3.06), (cos(a) * 18, 17 + sin(a) * 15.8, 3.06), (cos(b) * 18, 17 + sin(b) * 15.8, 3.06), (cos(b) * 17.2, 17 + sin(b) * 15, 3.06)]) for a, b in ((pi * (i + .2) / 9, pi * (i + .8) / 9) for i in range(9))]); [K.box('copper', -2.4, .6, y, y + .7, s * 20.2 - .5, s * 20.2 + .5) for s in PM for y in (3, 7, 11, 15)]; K.box('dark', -3.3, -3, 31.9, 33.5, -5.6, 5.6); K.at(-3.36, 32.1, 0, -pi / 2, lambda: K.sheet('word_CONDUIT', [(-5.2, 0, .02), (5.2, 0, .02), (5.2, 1.2, .02), (-5.2, 1.2, .02)]))
@part(.45, 1)
def spools(K): # MAG_SPOOLS, 60 x 24 x 30: three drums of cable on their cradle, lit from under
    [spool(K, c, 11, 11, x, 15, 0, h, t, 22) for x, c, h, t in ((-20, 'copper', 'white', .8), (0, 'grey', 'yellow', .7), (20, 'copper', 'white', .62))]; K.box('steel', -29, 29, 0, 2, -11, 11); [K.prism('slate', 'x', [(-8, 2), (8, 2), (2, 15.6), (-2, 15.6)], x - .8, x + .8, caps=3) for x in (-28, -10, 10, 28)]; [lamp(K, x - 3, x + 3, 1, 11, .6, 'lit_white') for x in (-20, 0, 20)]; [K.box('lit_white', x - 4, x + 4, 2, 2.3, -7, -6) for x in (-20, 0, 20)]
    [K('copper', hose([(x + 2 * i, 15 + 8.6, 2), (x + 2 * i, 20, 9), (x + 3 * i, 10, 11.6), (x + 3 * i, 2, 11)], .3, 5)) for x in (-20, 20) for i in (0, 1)]
@part(.5, 1)
def sister(K): # MAG_SISTER_A, 150 x 26 x 26: the sister conduit. Ribs, and on both sides a long slot of glass where the capsule is seen to run
    for a, b in ((.3, pi - .3), (pi + .3, TAU - .3)): [slab(K, c, 10.5, 11, x0, x0 + 25, a, b, 7) for x0, c in zip(range(-75, 75, 25), ('paintA', 'paintB', 'paintA', 'paintA', 'steel', 'paintA'))]
    [hoop(K, 'steel', 12, 1.5, 1.2, 22, x, 0, 0) for x in range(-72, 76, 12)]; [slab(K, 'glass', 10.6, 10.8, -75, 75, a - .3, a + .3, 2) for a in (0, pi)]; K.box('slate', -75, 75, -7, -6.4, -7, 7, drop='lr'); [slab(K, 'lit_white', 9.9, 10.1, x, x + 6, a - .04, a + .04, 1) for x in range(-70, 72, 12) for a in (.5, pi - .5)]; [pipe(K, [(-75, sin(a) * 11.6, cos(a) * 11.6), (75, sin(a) * 11.6, cos(a) * 11.6)], .5, c, 6) for a, c in ((1, 'copper'), (1.2, 'dark'), (pi - 1, 'copper'))]; [K.box('paintB', x - 5, x + 5, 10.6, 13, -4, 4, bev=.4) for x in (-48, 24)]; [lie(K, 'slate', [(0, -.5), (11, -.5), (11, .5), (0, .5)], 22, s * 75) for s in PM]
@part(.3, 1)
def capsule(K): # the capsule of the sister conduit, 22 long, on its axis, towards +x
    lie(K, 'orange', [(0, -11), (2.4, -10.6), (4.4, -9), (4.6, 5), (3.8, 8), (2, 10.4), (0, 11)], 14); [lie(K, 'white', [(4.64, -.8), (4.8, -.8), (4.8, .8), (4.64, .8)], 14, x) for x in (-6, 0)]; [belt(K, 'win_warm', 4.72, 1.4, 4.6, a - .2, a + .2, 0, 0, 2) for a in (.1, pi - .1)]; lie(K, 'lit_white', [(2.9, 9.35), (3.3, 8.9)], 14); lie(K, 'lit_red', [(3, -10.25), (2.2, -10.75)], 14); [K.box('slate', -7, 5, -6, -4, z - .6, z + .6) for z in (-2.4, 2.4)]
@part(.45, 1)
def magTanks(K): # MAG_TANKS, 90 x 30 x 34: four helium tanks standing, frosted
    K.box('steel', -45, 45, 0, 1.6, -14, 14); [(vessel(K, 'frost', 9.6, 2, 32 - (i % 2) * 3, -33 + i * 22, 0, 18, 4), K.turn('copper', [(1.4, 31.6 - (i % 2) * 3), (1.4, 34 - (i % 2) * 3), (0, 34 - (i % 2) * 3)], 9, -33 + i * 22)) for i in range(4)]; pipe(K, [(-33, 33, 0), (-22, 33, 4), (22, 33, 4), (33, 30, 0)], .8, 'copper', 8, 8); [K.beam('steel', (x + s * 9, 1.6, 11), (x + s * 9, 12, 7), .8) for x in (-33, -11, 11, 33) for s in PM]
    [K.at(0, 0, 0, a, lambda: [(K.box('steel', x - 5.2, x + 5.2, 14.8, 16.3, 8.2, 10.4), K.sheet('word_HELIUM', [(x - 5, 14.95, 10.45), (x + 5, 14.95, 10.45), (x + 5, 16.2, 10.45), (x - 5, 16.2, 10.45)])) for x in ((-33, 11) if a == 0 else (-11, 33))]) for a in (0, pi)]; rails(K, -45, 45, -14, 14, 1.6); [lamp(K, x - 3, x + 3, .5, 14, .6, 'lit_white') for x in (-33, -11, 11, 33)]
@part(.45, 1)
def window(K): # MAG_WINDOW, 96 x 16 x 24: a solar wing on edge at the end of its mast, for the big window
    K.box('steel', -48, 48, 11.4, 12.6, -.6, .6)
    for s in PM:
        for i in range(8): x = -42 + i * 12; K.sheet('solar', [(x - 5.6, 12 + s * 1.4, .1), (x + 5.6, 12 + s * 1.4, .1), (x + 5.6, 12 + s * 11.6, .1), (x - 5.6, 12 + s * 11.6, .1)][::s]); K.sheet('solar_amber', [(x - 5.6, 12 + s * 1.4, -.1), (x + 5.6, 12 + s * 1.4, -.1), (x + 5.6, 12 + s * 11.6, -.1), (x - 5.6, 12 + s * 11.6, -.1)][::-s]); K.box('grey', x - 5.9, x + 5.9, 12 + s * 11.8 - .2, 12 + s * 11.8 + .2, -.3, .3); [K.box('grey', x + e * 5.8 - .15, x + e * 5.8 + .15, min(12 + s * 1.2, 12 + s * 11.8), max(12 + s * 1.2, 12 + s * 11.8), -.25, .25) for e in PM]
    truss(K, (-48, 12, 0), (48, 12, 0), 2.6, 2, 6, 'paintA', .3); K.box('paintB', -6, 6, 8, 16, -7, -1.4, bev=.5); lie(K, 'yellow', [(2, -2), (2.6, -2), (2.6, 2), (2, 2)], 12, 0, 12); globe(K, 48, 12.4, 0, .6, 'lit_red'); globe(K, -48, 12.4, 0, .6, 'lit_red')
@part(.4, 1)
def magExit(K): # MAG_EXIT, 6 x 52 x 34: five white petals folded back round the mouth, the road at 5
    arch(K, 'slate', 17, 0, 19, 12, 19.4, 33, -3, 0, 18); arch(K, 'white', 16.4, 0, 19, 11.4, 18, 31.6, 0, 1.6, 18); K.box('slate', -3, 1, 0, 3, -17, 17)
    for i in range(5):
        a = pi * (i + .5) / 5; u = (cos(a), sin(a)); e = pi / 5 * .46; P = lambda r, d, x: (x, max(.5, min(33.9, 19 + sin(a + d) * r * .74)), cos(a + d) * r); W = [[P(17.6, -e, 1.4), P(17.6, e, 1.4), P(17.6, e, 2.2), P(17.6, -e, 2.2)], [P(22.4, -e * 1.02, -.6), P(22.4, e * 1.02, -.6), P(22.4, e * 1.02, .4), P(22.4, -e * 1.02, .4)], [P(26, -e * .6, -2.8), P(26, e * .6, -2.8), P(26, e * .6, -2), P(26, -e * .6, -2)]]; K('white', solid(W)); K('lit_green', solid([[(x + .1, y, z) for x, y, z in (P(18.4, -e * .7, 2.1), P(18.4, e * .7, 2.1), P(19, e * .7, 1.95), P(19, -e * .7, 1.95))], [(x + .25, y, z) for x, y, z in (P(18.4, -e * .7, 2.1), P(18.4, e * .7, 2.1), P(19, e * .7, 1.95), P(19, -e * .7, 1.95))]]))
        q = P(19.6, 0, -1); K.beam('steel', (-2.6, q[1], q[2]), tuple(P(24, 0, -1.6)), .5)
    K.at(1.66, 31.4, 0, pi / 2, lambda: word(K, 'SERRES', 1.5, 0, 0, .1))

# ---------- Z03, the greenhouse ----------
@part(.5)
def rice(K): # BIO_RICE, 130 x 46 x 48: seven flooded steps, water runs from one to the next, white walls with a fern edge, posts under the high ones
    for i in range(7):
        y = 46 - i * 6.6; z0 = -22 + i * 6.2; z1 = z0 + 6.4; w = 64 - (i % 3) * 3.4; K.box('white', -w, w, y - 2.4, y - .3, z0, z1, drop='k'); K.box('water', -w + .5, w - .5, y - .5, y - .1, z0, z1 - .6, drop='lrkfb'); K.box('ivory', -w, w, y - .6, y + .35, z1 - .6, z1); [K.box('ivory', s * w - .4, s * w + .4, y - 2.4, y + .35, z0, z1) for s in PM]
        for j in range(15): x = -w + 4 + j * (2 * w - 8) / 14; hsh(i, j, 5) > .14 and K('leafRice', blob(1, (4.3, 1.2, 2.3), (x, y + .1, z0 + 2.9), .35, .8, i * 20 + j, 1))
        K.sheet('leafHang', [(-w, y - 2.6, z1 + .05), (w, y - 2.6, z1 + .05), (w, y + .1, z1 + .05), (-w, y + .1, z1 + .05)])
        if i < 6: [K.box('ivory' if j % 2 else 'white', -w + j * w / 4, -w + (j + 1) * w / 4 - .5, y - 6.4, y - 2.4, z1 - 1, z1 - .2, drop='k') for j in range(8)]; x = (-44, 30, -18, 46, 4, -34)[i]; K.box('spray', x - 2.2, x + 2.2, y - 6.9, y - .1, z1 + .1, z1 + .3); K.box('ivory', x - 2.8, x + 2.8, y - .5, y + .5, z1 - .4, z1 + .5)
        [K.rod('white', (x, 0, z0 + 2), (x, y - 2.4, z0 + 2), .7, n=8) for x in range(-56, 57, 28)] if y > 8 else None
    [K.beam('white', (x, 1, -20), (x, 20, 2), .6) for x in range(-56, 57, 28)]; [pipe(K, [(x, 0, -21), (x, 46, -21)], .9, 'copper', 8, 9) for x in (-62, 62)]
@part(.4)
def robotRail(K): # BIO_ROBOT, 40 x 22 x 53: the frame of the crop robot over the bean beds, on tall white legs; its carriage goes along x, rail at 48
    [K.rod('white', (x, 0, z), (x, 47, z), .8, n=9) for x in (-18, 18) for z in (-9, 9)]; [K.beam('white', (-18, a, z), (18, b, z), .5) for z in (-9, 9) for a, b in ((4, 24), (24, 40))]; [K.box('white', -20, 20, 46.6, 48, z - .6, z + .6) for z in (-9, 9)]; [K.box('yellow', -20, 20, 48, 48.3, z - .25, z + .25) for z in (-9, 9)]; [K.box('white', x - .6, x + .6, 46.6, 47.8, -9, 9) for x in (-19.4, 19.4)]
    K.box('ivory', -18, 18, 35, 36, -7, 7); [(K.box('white', -17, 17, 36, 37.6, z - 1.2, z + 1.2), K.box('soil', -16.6, 16.6, 37.6, 37.7, z - 1, z + 1, drop='b'), [K('leafB', blob(1.05, (1.2, 1.1, .8), (x, 38.5, z), .4, 1.5, x + z, 1)) for x in range(-15, 16, 3)]) for z in (-4.6, 0, 4.6)]; [K.box('lit_grow', x - 2, x + 2, 34.6, 35, -6, 6, drop='t') for x in (-10, 10)]; pipe(K, [(-16, 0, -6), (-16, 35, -6)], .6, 'copper', 8, 8)
@part(.3, 1)
def robot(K): # its carriage, 14 x 20: origin on the rails; two arms down to the beds, folded, a lamp for an eye
    K.box('yellow', -5, 5, .3, 1.6, -10, 10, bev=.15); [K.box('slate', x - .8, x + .8, 0, .9, z - .4, z + .4) for x in (-4, 4) for z in (-9, 9)]; K.box('white', -3.4, 3.4, -2.4, 3.6, -3.4, 3.4, bev=.6); K.box('dark', 3.3, 3.7, -1, 1.6, -2.2, 2.2); K.box('lit_green', 3.7, 3.76, -.2, .9, -1.6, 1.6, drop='lkfbt'); K.turn('grey', [(1.6, 3.6), (1.6, 4.4), (0, 4.8)], 10)
@part(.3, 1)
def robotArm(K): # one arm, its shoulder at the origin, hanging down 10: two links, a soft hand
    K(('slate'), rod((0, 0, -.9), (0, 0, .9), .9, n=10, caps=3)); K.beam('yellow', (0, 0, 0), (3, -4.6, 0), .9, 1.1); K('slate', rod((3, -4.6, -.7), (3, -4.6, .7), .7, n=9, caps=3)); K.beam('white', (3, -4.6, 0), (.6, -8.4, 0), .7, .8); K.turn('slate', [(0, -9.2), (.7, -9), (.7, -8.2), (0, -8)], 8, .6, 0, 0); [K.beam('orange', (.6 + cos(a) * .4, -9, sin(a) * .4), (.6 + cos(a) * .7, -10.2, sin(a) * .7), .22) for a in (0, 2.1, 4.2)]
@part(.4)
def bioTanks(K): # BIO_TANKS, 46 x 18 x 58: three ivory water tanks on tall legs, a wall of fern between them
    [(vessel(K, 'ivory', 6.6, 26, 54 - abs(i) * 4, i * 15.4, 0, 16, 3, 'white'), [K.rod('white', (i * 15.4 + a * 4.4, 0, b * 4.4), (i * 15.4 + a * 4.4, 29, b * 4.4), .55, n=7) for a in PM for b in PM], K.turn('copper', [(1, 53.6 - abs(i) * 4), (1, 56 - abs(i) * 4), (0, 56.4 - abs(i) * 4)], 8, i * 15.4), K.beam('white', (i * 15.4 - 4.4, 2, 4.4), (i * 15.4 + 4.4, 24, 4.4), .4), K.beam('white', (i * 15.4 + 4.4, 2, 4.4), (i * 15.4 - 4.4, 24, 4.4), .4)) for i in (-1, 0, 1)]
    for x in (-7.7, 7.7): K.box('white', x - 1.4, x + 1.4, 20, 48, -2, 3.6); [K(('leafA', 'leafB')[j % 2], blob(2.6, (1, 1.25, .55), (x + .7 * (j % 2) - .35, 22 + j * 3.3, 3.8), .5, 1, j + x, 1)) for j in range(8)]; [K.sheet('leafHang', [(x - 2.6, y, 5.3), (x + 2.6, y, 5.3), (x + 2.6, y + 7, 5.3), (x - 2.6, y + 7, 5.3)]) for y in (18, 28, 38)]
    deck(K, -23, 23, 25, -8, 8, 'fklr', 'white', .6, 0); pipe(K, [(-22, 0, 6.6), (-22, 30, 6.6), (22, 30, 6.6), (22, 0, 6.6)], .7, 'copper', 8, 8); [globe(K, x, 25, 7.4, .4) for x in (-21, -7.7, 7.7, 21)]; [K.box('dials', i * 15.4 - 1.5, i * 15.4 + 1.5, 33, 36, 6.6, 6.72, drop='klrbt') for i in (-1, 0, 1)]
@part(.5)
def greatWindow(K): # BIO_GREATWINDOW, 104 x 5 x 90: white ribs and thin bars, the glass between them, a walk along its foot
    for i in range(7):
        x = -51 + i * 17; K.box('white', x - .9, x + .9, 0, 90, -2.4, 1.6, bev=.15); K.box('ivory', x - .35, x + .35, 2, 88, 1.6, 2.3)
        if i < 6: [K.box('white', x + 5.7 * k - .2, x + 5.7 * k + .2, 6, 88, -.5, .4, drop='bt') for k in (1, 2)]
    [K.box('white', -51, 51, y - .45, y + .45, -1, 1, drop='lr') for y in (22, 38, 54, 70)]; K.box('white', -52, 52, 88, 90, -2.4, 2.4); K.box('ivory', -52, 52, 0, 6, -2.4, 1.2); K.sheet('glass', [(-51, 6, 0), (51, 6, 0), (51, 88, 0), (-51, 88, 0)]); K.box('slate', -52, 52, 5.4, 6, 1.2, 4.6); rails(K, -52, 52, 1.2, 4.5, 6, 'f'); [K.prism('white', 'x', [(1.2, 2), (4.4, 5.4), (1.2, 5.4)], x - .25, x + .25, caps=3) for x in range(-48, 50, 16)]; [lamp(K, x - 2, x + 2, 1.4, 1.2, .5, 'lit_white') for x in range(-40, 42, 16)]
@part(.35)
def pumps(K): # BIO_PUMPS, 40 x 14 x 38: the first machines of copper and steel, on a deck as high as the road
    legs(K, -18, 18, -5.6, 5.6, 0, 19, 1, 'steel', 4, 10); deck(K, -20, 20, 20, -7, 7, 'fklr', t=1)
    for i, x in enumerate((-13, 0, 13)): tank(K, ('copper', 'grey', 'copper')[i], 3, x - 5, x + 3.4, 24, 1, 14, 3); lie(K, 'slate', [(0, 3.4), (3.6, 3.4), (3.6, 4.6), (1.6, 5.4), (0, 5.4)], 14, x, 24, 1); K.box('slate', x - 4.4, x + 4.4, 20, 21.6, -2.2, 4.2); pipe(K, [(x - 2, 27, 1), (x - 2, 33, 1), (x - 2, 35, -2.6), (x - 2, 38, -4.4)], 1.1, 'copper', 10, 4); K.turn('red', [(1.3, 0), (1.3, .25)], 10, x + 1.6, 28.4, 1); K.rod('red', (x + 1.6, 27, 1), (x + 1.6, 28.5, 1), .16, n=5); K.box('dials', x - 4, x - 1, 23, 25, 4.05, 4.15, drop='k')
    pipe(K, [(-20, 31, -4), (20, 31, -4)], 1.3, 'copper', 10, 7); [pipe(K, [(x, 0, -3), (x, 20, -3)], 1.1, 'copper', 9, 7) for x in (-15, -2, 11)]; [lamp(K, x - 1.6, x + 1.6, 18.4, 7, .45) for x in (-12, 0, 12)]; K.box('leafA', -19.6, -17, 20, 22.4, 3, 6.4, bev=.5)

# ---------- Z04, the reactor ----------
@part(.35)
def feeders(K): # RX_GANTRYPIPES, 52 x 8 x 39: a bank of copper feeders, warm lamps between them
    K.box('wallB', -26, 26, 0, 38, -4, -3.2); [K.box('frameA', x - .5, x + .5, 0, 39, -3.2, 1.8) for x in (-25.4, -12.7, 0, 12.7, 25.4)]
    for i in range(5): y = 20 + i * 3.1; pipe(K, [(-26, y, -.6), (26, y, -.6)], 1.15, 'copper', 10, 8); i < 4 and [lamp(K, x - 2, x + 2, y + 1.35, .2, .35) for x in (-19, -6, 6, 19)]
    [pipe(K, [(x, 0, 0), (x, 13, 0), (x + 3, 17, 0), (x + 3, 19, -.6)], .9, 'copper', 9, 6) for x in (-22, -16, -9, -3, 4, 10, 16, 21)]; K.box('slate', -26, 26, 17.6, 18.2, -3.2, 3.6); rails(K, -26, 26, -3, 3.5, 18.2, 'f'); [K.box('frameA', -26, 26, y, y + .6, .9, 1.5, drop='lr') for y in (8, 36)]
@part(.45)
def rxPortal(K): # RX_PORTAL, 5 x 44 x 34: the end of the gallery, the road at 6
    arch(K, 'frameA', 17, 0, 24, 0, 22, 34, -2.5, 2.5, square=1, bev=.2); K.box('slate', -2.5, 2.5, 0, 3.4, -17, 17); sides(K, lambda: ([K.box('hz', s * 17.5 - .5, s * 17.5 + .5, 3.4, 24, 2.5, 2.9, drop='k') for s in PM], word(K, 'COEUR', 3, 0, 27, 2.6), [pipe(K, [(s * 20, 0, 3), (s * 20, 30, 3)], .7, 'copper', 8, 6) for s in PM], [K.box('lit_warm', s * 14 - 2, s * 14 + 2, 24.4, 25, 2.5, 2.7, drop='k') for s in (-.8, 0, .8)]))
COIL_R, COIL_Y = 44, 52
@part(.8)
def tokamak(K): # RX_TOKAMAK, 130 x 130 x 105: a closed torus, sixteen copper coils round it, its cage of leaning beams, decks, feeders from above
    R, Y, r = COIL_R, COIL_Y, 18; P = [(R + cos(a) * r, Y + sin(a) * r) for a in (-pi / 2 + i / 14 * TAU for i in range(15))]; K.turn('wallB', P, 48); [K.turn('steel', [(R + cos(a) * (r + k), Y + sin(a) * (r + k)) for a, k in ((b - .05, 0), (b - .05, .9), (b + .05, .9), (b + .05, 0))], 48) for b in (-.9, -.3, .3, .9)]; K.turn('win_ember', [(R + r + .15, Y - 1.5), (R + r + .15, Y + 1.5)], 48)
    K.turn('slate', [(0, 0), (30, 0), (30, 8), (23, 12), (16, 24), (16, 86), (22, 92), (22, 99), (10, 101), (0, 101)], 24); [K.turn('windy_copper', [(16.6, y), (16.6, y + 9)], 24) for y in (30, 45, 60, 73)]; [K.turn('lit_warm', [(22.1, y), (22.1, y + .8)], 24) for y in (93.4, 97)]; K.turn('paintB', [(9, 101), (9, 104), (6, 105), (0, 105)], 16)
    for i in range(16):
        a = i / 16 * TAU; b = a + TAU / 32; c, s = cos(a), sin(a)
        K.at(c * R, 0, s * R, -a, lambda: (K('wind_copper', ring(22.6, 3.2, 4, 26, 0, Y)), [K('steel', ring(23, 4, .5, 26, z, Y)) for z in (-2.2, 2.2)], [K('slate', solid([[(cos(t + e) * q, Y + sin(t + e) * q, z) for q, e in ((18.6, -.05), (23.6, -.05), (23.6, .05), (18.6, .05))] for z in (-2.8, 2.8)])) for t in (-.5, .5, 1.5, 2.6, 3.7, 4.7)]))
        K.beam('slate', (c * 46, 0, s * 46), (c * 46, 30, s * 46), 3.4, 3); K.at(cos(b) * 62.4, 0, sin(b) * 62.4, pi / 2 - b, lambda: (K.beam('grey', (0, 0, 2), (0, 96, -6), 2.6, 3.6), K.box('slate', -2.4, 2.4, 0, 3, -1, 2.6), K.box('lit_warm', -.8, .8, 22, 25, 2.1, 2.3, drop='k'), K.box('hz', -1.34, 1.34, 4, 8, 2.1, 3.5, drop='k')))
        if i % 2 == 0: K.at(cos(b) * 61.6, 46, sin(b) * 61.6, pi / 2 - b, lambda: (lie_z(K, 'paintB', 4.2, -2, 1.6), lie_z(K, 'dark', 3, 1.6, 1.8), K.box('dials', -1.4, 1.4, 4.6, 6.4, -.6, 1.2, drop='k')))
    for y, r0, r1 in ((30, 50, 62), (77, 46, 58.6)): K.turn('slate', [(r0, y - .8), (r1, y - .8), (r1, y), (r0, y)], 48); K.turn('rail', [(r1 - .2, y), (r1 - .2, y + 1.3)], 48); K.turn('hz', [(r1 + .05, y - .8), (r1 + .05, y)], 48); K.turn('lit_warm', [(r1 - 1, y - 1.1), (r1 - 1, y - .8)], 24)
    K.turn('grey', [(54, 94), (57, 94), (57, 98), (54, 98), (54, 94)], 32); [pipe(K, [(cos(a) * 20, 95, sin(a) * 20), (cos(a) * 34, 97, sin(a) * 34), (cos(a) * 42, 88, sin(a) * 42), (cos(a) * 44, 74, sin(a) * 44)], 1.5, 'copper', 9) for a in ((i + .5) / 8 * TAU for i in range(8))]; [K.beam('grey', (cos(a) * 21, 96, sin(a) * 21), (cos(a) * 55, 96, sin(a) * 55), 2, 2.6) for a in (i / 8 * TAU for i in range(8))]
def lie_z(K, zone, r, z0, z1, n=14): face(K, zone, [(0, z0), (r, z0), (r, z1), (0, z1)], n)
@part(.5, 1)
def coilGlow(K): [K('lit_ember', solid([[(cos(t) * q, sin(t) * q, z) for q, z in ((23.02, s * 2.52 - .12), (23.02, s * 2.52 + .12), (20.4, s * 2.52 + .12), (20.4, s * 2.52 - .12))] for t in (-1.1 + i * .22 for i in range(11))])) for s in PM] # the warm line on the two cheeks of one coil, its centre at the origin: what breathes
@part(.6)
def shieldwall(K): # RX_SHIELDWALL, 150 x 14 x 120: lead doors stacked five by four in their rails; one is ajar, amber light behind it
    [K.box('slate', x - 1.4, x + 1.4, 0, 120, -6, 6) for x in (-73.5, -44.1, -14.7, 14.7, 44.1, 73.5)]; [K.box('slate', -75, 75, y - 1.2, y + 1.2, -6.6, 6.6) for y in (1.2, 30.6, 60, 89.4, 118.8)]
    for i in range(5):
        for j in range(4):
            x = -58.8 + i * 29.4; y = 2.4 + j * 29.4; ajar = i == 2 and j == 1; dx = 8 if ajar else 0; z = 1.5 if (i + j) % 2 else -1; c = ('lead', 'grey', 'lead', 'rust')[int(hsh(i, j, 1) * 4)]
            if ajar: K.box('lit_amber', x - 13.3, x + 13.3, y, y + 27, -3, -2.8)
            K.box(c, x - 13 + dx, x + 13 + dx * .6, y, y + 27, z - 2.4, z + 2.4, bev=.4)
            for s in PM: [K.box('steel', x + dx + q - 1, x + dx + q + 1, y + 1, y + 26, z + s * 2.4 - .5, z + s * 2.4 + .5) for q in (-8, 0, 6)]; K.box('hz', x - 13 + dx, x - 10.6 + dx, y + .4, y + 26.6, z + s * 2.45 - .06, z + s * 2.45 + .06); K.at(x + dx, y, z, 0 if s > 0 else pi, lambda: digit(K, (i * 4 + j + 1) % 10, 7, 2.9, 9, 2.56))
    for y in (30.6, 60, 89.4): rails(K, -75, 75, -6.5, 6.5, y + 1.2, 'fk'); [lamp(K, x - 2, x + 2, y - 1, 6.6, .6) for x in range(-60, 61, 30)]
@part(.6, 1)
def bridge(K): # RX_CRANE, 300 x 12 x 12: the overhead crane of the hall, its hook down
    for s in PM: K.box('yellow', -150, 150, 5.4, 9.4, s * 4 - .9, s * 4 + .9); [K.box('slate', x - .3, x + .3, 5.2, 9.6, s * 4 - 1.1, s * 4 + 1.1) for x in range(-144, 150, 18)]; K.box('hz', -150, 150, 7, 7.8, s * 4.95 - .05, s * 4.95 + .05); K.box('slate', s * 147 - 3, s * 147 + 3, 9.4, 12, -6, 6)
    [K.box('slate', x - .6, x + .6, 6, 8.6, -3.2, 3.2) for x in range(-144, 150, 24)]; K.box('slate', -7, 7, 9.4, 11, -5.4, 5.4, bev=.3); K.box('paintB', -4, 4, 11, 12, -3, 3); [K('grey', rod((x, 10.6, -2.4), (x, 10.6, 2.4), 1.1, n=10, caps=3)) for x in (-3, 3)]; [K.rod('dark', (x, 2.6, z), (x, 9.6, z), .12, n=4) for x in (-.8, .8) for z in (-.5, .5)]; K.box('yellow', -1.6, 1.6, 1.4, 3, -1, 1, bev=.2); K('slate', hose([(0, 1.6, 0), (0, .9, 0), (.8, .5, 0), (.9, -.0, 0), (.2, -.2, 0), (-.5, .2, 0)], .26, 6)); K.box('paintA', 20, 26, 1.4, 5.4, -3, 3, bev=.3); panes(K, 'win_warm', 20.6, 25.4, 2.6, 4.6, 3); [lamp(K, x - 2, x + 2, 5.5, 4.9, .7) for x in range(-120, 130, 40)]
@part(.6)
def spindle(K): # RX_SPINDLE, 34 x 34 x 201, round: a column that turns, no two storeys alike; the steps of its winding show the turning
    K.turn('slate', [(17, 0), (17, 3), (13, 6), (9, 9), (9, 196), (13, 198), (13, 201), (0, 201)], 20)
    for k in range(9):
        y = 10 + k * 21; t = k % 3; K.turn('steel', [(9, y), (14.6, y + 1.6), (14.6, y + 3), (9, y + 4)], 20); [K.beam('slate', (cos(a) * 9, y - 5, sin(a) * 9), (cos(a) * 14.2, y + 1.6, sin(a) * 14.2), .8) for a in ((i + .5) / 8 * TAU for i in range(8))]
        if t == 0: K.turn('windy_copper', [(11.6, y + 5), (11.6, y + 18)], 20); [K.beam('slate', (cos(a) * 11.9, y + 4.6, sin(a) * 11.9), (cos(a + .5) * 11.9, y + 18.4, sin(a + .5) * 11.9), 1.2, .8) for a in (i / 8 * TAU for i in range(8))]
        elif t == 1: K.turn('win_ember', [(9.15, y + 6), (9.15, y + 9)], 20); [K.at(0, y + 4, 0, i / 6 * TAU, lambda i=i: K.box(('paintA', 'paintB', 'grey')[i % 3], -3, 3, 0, 13, 9, 13 + (i % 2), bev=.3)) for i in range(6)]
        else: [K.prism('grey', 'y', [(cos(a) * 8.8, sin(a) * 8.8), (cos(a + .1) * 8.8, sin(a + .1) * 8.8), (cos(a + .05) * 15.4, sin(a + .05) * 15.4)], y + 5, y + 17) for a in (i / 12 * TAU for i in range(12))]; K.turn('yellow', [(15.5, y + 10.4), (16, y + 10.4), (16, y + 11.6), (15.5, y + 11.6)], 24)
        [K.at(0, y + 1.9, 0, i / 4 * TAU + k, lambda: K.box('lit_warm', -2, 2, 0, .9, 14.3, 14.6, drop='k')) for i in range(4)]
@part(.5)
def fans(K): # RX_FANS, 60 x 16 x 175: three rings in a wall of beams, the rotors apart (fanRotor at [-15, 113, 2], [15, 113, 2] and [0, 146, 2])
    for x, y in ((-15, 113), (15, 113), (0, 146)): face(K, 'yellow', [(13, -3), (14.6, -3), (14.6, 4.4), (13, 4.4), (13, -3)], 28, x, y); face(K, 'dark', [(0, -4), (13, -4)], 28, x, y); [K.beam('slate', (x - cos(a) * 13, y - sin(a) * 13, 4), (x + cos(a) * 13, y + sin(a) * 13, 4), .5) for a in (.5, .5 + pi / 3, .5 + TAU / 3)]; face(K, 'paintB', [(2, 3.6), (2, 5), (0, 5.6)], 12, x, y); face(K, 'lit_ember', [(12.7, 3), (13, 4.5)], 28, x, y)
    K.box('wallR', -30, 30, 96, 175, -8, -4.4); [K.box('frameA', s * 29 - 1, s * 29 + 1, 0, 175, -8, 1) for s in PM]; [K.box('frameA', -30, 30, y - 1, y + 1, -6, 1) for y in (48, 97, 162, 174)]; [K.beam('frameA', (s * 28, 2, -3), (-s * 28, 47, -3), 1.2) for s in PM]; [K.beam('frameA', (s * 28, 49, -3), (-s * 28, 96, -3), 1.2) for s in PM]
    [K.box('paintA', x - 5, x + 5, 0, 97, -7, -1, bev=.3) for x in (-15, 15)]; [K.box('steel', x - 5.4, x + 5.4, y, y + 1, -7.4, -.6) for x in (-15, 15) for y in (12, 30, 60, 78)]; deck(K, -30, 30, 98.6, 1, 6, 'flr'); [lamp(K, x - 2, x + 2, 164, 1, .8) for x in (-20, 0, 20)]; bits(K, 141, -28, 28, 163.6, 172.6, 1, 8, deep=1.4)
@part(.4, 1)
def fanRotor(K): # 24.8 across, its hub at the origin, turning round z
    face(K, 'grey', [(0, -1.6), (2.4, -1.6), (2.4, 1), (1.4, 2), (0, 2.2)], 12)
    for i in range(7): a = i / 7 * TAU; c, s = cos(a), sin(a); T = lambda r, w, z: (c * r - s * w, s * r + c * w, z); K('paintB' if i else 'yellow', solid([[T(r, -w, -d), T(r, w, d), T(r, w, d + .3), T(r, -w, -d + .3)] for r, w, d in ((2, .9, .9), (6, 2, .8), (12.3, 2.9, .4))]))
@part(.5)
def stores(K): # RX_STORES, 46 x 26 x 94: five decks of spare coils
    [K.box('steel', x - .7, x + .7, 0, 94, z - .7, z + .7) for x in (-22, 0, 22) for z in (-12, 12)]; [K.beam('steel', (-22 if k % 2 else 22, k * 18.5 + 1, -12), (22 if k % 2 else -22, k * 18.5 + 18.5, -12), .7) for k in range(5)]
    for k in range(5):
        y = k * 18.5 + .8; deck(K, -23, 23, y, -13, 13, 'fklr', t=.8); [lamp(K, x - 2.4, x + 2.4, y + 16.4, 12.8, .6) for x in (-11, 11)]; K.box('steel', -22, 22, y + 17, y + 17.7, 11.4, 12.6)
        if k % 2 == 0: [coil(K, 6.4, 1.8, 2.6, x, y + 6.5, 1, 18, 'copper', 'yellow' if q else 'steel', 4) for q, x in enumerate((-17, -12.4, -7.8))]; [K.turn('windy_copper', [(3.6, y + j * 3), (6.2, y + j * 3), (6.2, y + 2.4 + j * 3), (3.6, y + 2.4 + j * 3)], 18, 10, 0, 0) for j in range(3)]
        else: [spool(K, c, 5.6, 7, x, y + 5.7, 0, h) for x, c, h in ((-15, 'grey', 'yellow'), (-5, 'copper', 'white'))]; K.box('corr_orange', 4, 19, y, y + 5, -7, 7); K.box('corr_grey', 5, 18, y + 5.1, y + 10, -6, 6)
    K.box('slate', -23, 23, 93, 94, -13, 13)
@part(.5)
def capacitors(K): # RX_CAPACITORS, 70 x 30 x 87: four decks of capacitors, a wall of lamps turned to the road
    [K.box('frameA', x - .8, x + .8, 0, 87, z - .8, z + .8) for x in (-34, -11.5, 11.5, 34) for z in (-14, 14)]
    for k in range(4):
        y = k * 21 + 2; deck(K, -35, 35, y, -15, 15, 'fklr', t=1)
        for i in range(8):
            x = -30.6 + i * 8.75; c = ('grey', 'paintB', 'ivory')[int(hsh(i, k) * 3)]; h = 12 + 3 * hsh(k, i); K.box(c, x - 3.4, x + 3.4, y, y + h, -10, 10, bev=.4); [K.turn('ivory', [(1, y + h), (.6, y + h + .8), (1, y + h + 1.6), (.5, y + h + 2.4), (0, y + h + 2.6)], 8, x, 0, z) for z in (-5, 5)]; [K.box('win_dots', x - 2.4, x + 2.4, y + 8, y + 10.4, z * 10.1 - .06, z * 10.1 + .06) for z in PM]; K.box('vent', x - 2.4, x + 2.4, y + 1.6, y + 5, 10, 10.1, drop='klrbt')
        [K.box('copper', -33, 33, y + 17, y + 17.8, z - .5, z + .5) for z in (-5, 5)]; [lamp(K, x - 3, x + 3, y + 18.6, 14.8, .7, 'lit_amber' if k == 3 else 'lit_warm') for x in (-23, 0, 23)]; K.box('frameA', -34, 34, y + 19.4, y + 20, 13.2, 14.8)
@part(.5)
def coolers(K): # RX_COOLERS, 120 x 26 x 128: five cold towers, waisted, white with frost, their pipes into the floor
    for i in range(5):
        x = -48 + i * 24; h = 128 - (i * 7 % 4) * 7; K.turn('frost', [(11, 7), (9, 40), (7.6, h * .62), (8, h * .8), (9.4, h)], 20, x); K.turn('dark', [(9, h - .6), (0, h - 4)], 20, x); [K.turn('steel', [(r, y), (r + .8, y), (r + .8, y + 1.2), (r, y + 1.2)], 20, x) for r, y in ((10.7, 9), (9, 40), (7.6, h * .62), (9.3, h - 2))]; [K.beam('steel', (x + cos(a) * 11.6, 0, sin(a) * 11.6), (x + cos(a + .25) * 10.8, 8, sin(a + .25) * 10.8), .9) for a in (j / 10 * TAU for j in range(10))]
        K.turn('lit_cold', [(9.2, 4), (9.2, 6)], 16, x); [pipe(K, [(x + s * 3.4, 0, 12), (x + s * 3.4, 50 + 8 * s, 12), (x + s * 3, 54 + 8 * s, 8)], 1, 'copper', 8, 12) for s in PM]; K.sheet('ladder', [(x - .6, 8, 11.3), (x + .6, 8, 11.3), (x + .6, 40, 9.5), (x - .6, 40, 9.5)])
    [deck(K, -60, 60, y, 8.4, 12.8, 'fk', t=.8) for y in (36, 74)]; [lamp(K, x - 2, x + 2, y - .7, 12.9, .6, 'lit_cold') for x in range(-48, 49, 24) for y in (36, 74)]
@part(.5)
def coolersB(K): # RX_COOLERS_B, 120 x 26 x 104: four square coolers and two spheres
    for i in range(4):
        x = -45 + i * 30; h = 104 - (i % 2) * 14; K.box('frost', x - 9, x + 9, 12, h, -9, 9, bev=.8); [K.box('steel', x - 9.6, x + 9.6, y, y + 1.2, -9.6, 9.6) for y in (12, 34, 56, 78) if y < h - 4]; [K.box('vent', x - 7, x + 7, y, y + 12, s * 9.1 - .1, s * 9.1 + .1) for y in (18, 40, 62) for s in PM]; [K.box('steel', x + a * 8 - .9, x + a * 8 + .9, 0, 12, b * 8 - .9, b * 8 + .9) for a in PM for b in PM]; face(K, 'yellow', [(5, 0), (5.8, 0), (5.8, 1.4), (5, 1.4)], 18, x, h - 8.4, 9.2); face(K, 'dark', [(0, .1), (5, .1)], 18, x, h - 8.4, 9.2); K.turn('dark', [(6, h), (6, h + .1), (0, h + .1)], 14, x)
    for x in (-30, 30): K.turn('quilt_white', [(0, 14), (4, 15), (6.6, 18.6), (7.4, 22), (6.6, 25.4), (4, 29), (0, 30)], 16, x); [K.beam('steel', (x + a * 5, 0, b * 5), (x + a * 5, 20, b * 5), .8) for a in PM for b in PM]
    [pipe(K, [(-60, y, 11.4), (60, y, 11.4)], 1, 'copper', 8, 12) for y in (8, 10.6)]; [lamp(K, x - 2, x + 2, 13.8, 9.7, .6, 'lit_cold') for x in (-45, -15, 15, 45)]
@part(.5)
def shielddoor(K): # RX_SHIELD, 50 x 10 x 98: the yellow shield door drawn aside on its rails
    [K.box('slate', -25, 25, y, y + 2, -5, 5) for y in (0, 96)]; [K.box('slate', x - 1, x + 1, 0, 98, -5, -2) for x in (-24, 0, 24)]; K.box('yellow', -23, 15, 2.4, 95.6, -2, 2, bev=.5)
    for s in PM: [K.box('orange', -22, 14, y - 1, y + 1, s * 2.4 - .6, s * 2.4 + .6) for y in (16, 34, 52, 70, 86)]; [K.box('orange', x - .8, x + .8, 4, 94, s * 2.3 - .5, s * 2.3 + .5) for x in (-16, -4, 8)]; K.box('hz', -23, 15, 62, 67, s * 2.06 - .04, s * 2.06 + .04); K.box('hz', 11.6, 15, 3, 95, s * 2.1 - .05, s * 2.1 + .05)
    K.sheet('word_COEUR', [(-20, 74, 3.1), (12, 74, 3.1), (12, 78, 3.1), (-20, 78, 3.1)]); [K.box('slate', x - 2, x + 2, 95.6, 97, -2.6, 2.6) for x in (-16, 8)]; K.box('paintB', 17, 24, 2, 12, -4, 4, bev=.3); K.box('dials', 18, 23, 6, 10, 4, 4.1, drop='klrbt'); [lamp(K, x - 2.4, x + 2.4, 94, 3.2, .8, 'lit_amber') for x in (-14, 6)]; [lamp(K, 19, 23, y, 1, .8) for y in (30, 50, 70)]; K.sheet('ladder', [(20, 12, -1.9), (21, 12, -1.9), (21, 96, -1.9), (20, 96, -1.9)])

# ---------- Z05, outside ----------
@part(.35)
def evaDoor(K): # EVA_DOOR, 5 x 40 x 20: the outer door of the airlock, its leaves in the cheeks, the road at 2
    arch(K, 'wallW', 15.4, 0, 16, 0, 20, 20, -2.5, 2.5, square=1, bev=.15); K.box('slate', -2.8, 2.8, 0, .5, -15.4, 15.4, drop='b'); [K.box('yellow', -.6, .6, .6, 15.9, s * 15.1 - .5, s * 15.1 + .5) for s in PM]; [K.box('hz', -.64, .64, .6, 15.9, s * 14.64 - .1, s * 14.64 + .1, drop='kf') for s in PM]
    sides(K, lambda: ([K.box('lit_white', s * 16.2 - .2, s * 16.2 + .2, 1, 15.6, 2.5, 2.64, drop='k') for s in PM], K.box('lit_white', -15, 15, 16.3, 16.7, 2.5, 2.64, drop='k'), word(K, 'SAS', 1.6, 0, 17.6, 2.6), [face(K, 'slate', [(1.5, 0), (1.5, .6), (1, .6)], 12, s * 18.2, 10, 2.5) for s in PM], [face(K, 'win_cool', [(0, .2), (1, .2)], 12, s * 18.2, 10, 2.5) for s in PM], [K.box('steel', s * 18.2 - .9, s * 18.2 + .9, y, y + .5, 2.5, 3, drop='k') for s in PM for y in (3, 5, 13.4)], [K.box('lit_red', s * 12 - .5, s * 12 + .5, 17.8, 18.8, 2.5, 2.8, drop='k') for s in PM]))
@part(.5)
def mastroot(K): # EVA_MASTROOT, 22 x 22 x 90: a lattice leg, lamps at its top
    for k in range(9):
        w0, w1 = 9 - k * .72, 9 - (k + 1) * .72; y0, y1 = k * 9.6, (k + 1) * 9.6; c = 'orange' if k % 2 else 'white'
        for a in PM: [K.beam(c, (a * w0, y0, b * w0), (a * w1, y1, b * w1), .8) for b in PM]; K.beam('steel', (-w0, y0, a * w0), (w1, y1, a * w1), .4); K.beam('steel', (a * w0, y0, w0), (a * w1, y1, -w1), .4); K.beam('steel', (-w1, y1, a * w1), (w1, y1, a * w1), .5); K.beam('steel', (a * w1, y1, -w1), (a * w1, y1, w1), .5)
    K.box('slate', -11, 11, 0, 1.4, -11, 11, bev=.3); deck(K, -4.4, 4.4, 86.6, -4.4, 4.4); [globe(K, a * 3.6, 86.6, b * 3.6, .7) for a in PM for b in PM]; K.rod('steel', (0, 86, 0), (0, 90, 0), .3, n=6); globe(K, 0, 89, 0, .8, 'lit_red'); pipe(K, [(2, 0, -2), (1, 86, -1)], .5, 'copper', 7); K.sheet('ladder', [(-.5, 1, 8.8), (.5, 1, 8.8), (.5, 86, 2.6), (-.5, 86, 2.6)]); [K.box('lit_amber', -1, 1, y, y + .6, w, w + .3) for y, w in ((28.4, 7), (57.2, 4.9))]
@part(.35, 1)
def collar(K): # EVA_COLLAR, 36 x 12 x 14: two empty berths, lamps round them
    K.box('paintA', -18, 18, 1, 13, -6, 2, bev=.6)
    for s in PM: face(K, 'steel', [(3.2, 0), (5.2, 0), (5.2, 2.6), (4.6, 3.4), (3.6, 3.4), (3.2, 2.6)], 20, s * 9, 7, 2); face(K, 'dark', [(0, .3), (3.3, .3)], 20, s * 9, 7, 2); [K.at(s * 9, 7, 2, 0, lambda: K.box('lit_amber' if j % 2 else 'lit_white', cos(a) * 4.9 - .35, cos(a) * 4.9 + .35, sin(a) * 4.9 - .35, sin(a) * 4.9 + .35, 2.6, 3.5)) for j, a in enumerate(i / 8 * TAU for i in range(8))]; [K.prism('yellow', 'x', [(2, 11.4), (5.4, 10), (5.4, 9.4), (2, 10)], s * 9 - .3, s * 9 + .3, caps=3)]
    K.box('slate', -2, 2, 0, 14, -6.4, 3.4, bev=.3); K.box('hz', -2, 2, 11, 12.4, 3.4, 3.46, drop='klr'); bits(K, 151, -17, 17, 1.4, 3, 2, 6); [digit(K, d, 2, x, 10.4, 2.1) for d, x in ((1, -15.4), (2, 15.4))]; panes(K, 'win_dots', -1.6, 1.6, 7, 9, 3.4)
@part(.35, 1)
def bottles(K): # EVA_BOTTLES, 40 x 12 x 16: nitrogen bottles in their rack
    K.box('steel', -20, 20, 0, 1, -6, 6); K.box('steel', -20, 20, 8.6, 9.3, -6, 6); [vessel(K, ('frost', 'frost', 'orange', 'frost')[(i * 3 + j) % 4], 2, 1, 15 + .6 * hsh(i, j), -17 + i * 4.85, -2.9 + j * 5.8, 11, 1, k=.9) for i in range(8) for j in range(2)]; [K.box('steel', x - .3, x + .3, 1, 13, z - .3, z + .3) for x in (-19.6, 0, 19.6) for z in (-5.6, 5.6)]; [pipe(K, [(-19, 15.4, z), (19, 15.4, z)], .3, 'copper', 6) for z in (-2.9, 2.9)]; [lamp(K, x - 1.4, x + 1.4, .3, 6, .5) for x in (-10, 10)]
@part(.45, 1)
def habitat(K): # EVA_HABITAT, 70 x 30 x 30: a living module, four rows of lit windows on each side, a garden under a dome
    K.prism('paintA', 'x', [(-9, 1), (9, 1), (14, 6), (14, 24), (9, 29), (-9, 29), (-14, 24), (-14, 6)], -30, 30, caps=3, bev=.5); [K.prism('steel', 'x', [(-9.3, .4), (9.3, .4), (14.7, 5.7), (14.7, 24.3), (9.3, 29.6), (-9.3, 29.6), (-14.7, 24.3), (-14.7, 5.7)], x - .6, x + .6, caps=3) for x in (-30, -15, 0, 15, 30)]
    for a in (0, pi): K.at(0, 0, 0, a, lambda: [(K.sheet('win_warm' if (i + j) % 4 else 'win_cool', [(x - 5.8, y, 14.1), (x + 5.8, y, 14.1), (x + 5.8, y + 2.8, 14.1), (x - 5.8, y + 2.8, 14.1)]), K.box('slate', x - 6.2, x + 6.2, y - .4, y, 14, 14.6, drop='k')) for i, x in enumerate((-22.5, -7.5, 7.5, 22.5)) for j, y in enumerate((7, 11.4, 15.8, 20.2))])
    for s in PM: lie(K, 'paintB', [(0, -.1), (11, 0), (8, 3.4), (5, 4), (5, 5), (0, 5)] if s > 0 else [(0, -5), (5, -5), (5, -4), (8, -3.4), (11, 0), (0, .1)], 18, s * 30, 15)
    K.turn('white', [(7, 29), (7, 30.4), (6, 30.8)], 16, 7.5); K.turn('glass', [(6, 30.8), (4.6, 33.4), (0, 34.6)], 12, 7.5); K.turn('leafA', [(5, 30.6), (3.4, 32), (0, 32.6)], 9, 7.5); K.box('quilt_gold', -26, -18, 29, 31, -6, 6, bev=.4); bits(K, 161, -28, 28, 1.4, 4, 11.4, 6); globe(K, -30, 29.6, 0, .6, 'lit_red')
@part(.35, 1)
def tug(K): # EVA_TUG, 46 x 22 x 16, its bow towards +x: a cabin full of lamps, two arms, four tanks, jets
    K.box('orange', 6, 18, 3, 13, -5.4, 5.4, bev=1.2); K.sheet('win_desk', [(18.05, 7, 4), (18.05, 7, -4), (17.2, 11.4, -3.6), (17.2, 11.4, 3.6)]); K.box('dark', 17, 18.4, 6.2, 7, -4.6, 4.6); [K.at(12, 0, 0, a, lambda: panes(K, 'win_warm', -4, 4, 8, 10.6, 5.4)) for a in (0, pi)]; K.box('hz', 6, 18, 3.6, 4.8, -5.46, 5.46, drop='lr'); K.box('paintB', -2, 6, 2, 14, -6, 6, bev=.6)
    truss(K, (-20, 8, 0), (-2, 8, 0), 4, 4, 4.5, 'steel', .5); [tank(K, c, 3, -19, -4, 8 + a * 3.6, b * 5.4, 12, 2) for a, b, c in ((1, 1, 'frost'), (1, -1, 'frost'), (-1, 1, 'quilt_gold'), (-1, -1, 'quilt_gold'))]; [lie(K, 'slate', [(2, -23), (1.2, -20), (1.2, -19), (0, -19)], 12, 0, 8 + a * 3, b * 3) for a in PM for b in PM]; [lie(K, 'lit_ember', [(0, -20.8), (1.3, -20.8)], 10, 0, 8 + a * 3, b * 3) for a in PM for b in PM]
    for s in PM: K.beam('white', (14, 5, s * 5.6), (20, 2.6, s * 8.6), 1); K.beam('white', (20, 2.6, s * 8.6), (23, 5.6, s * 6), .8); K.box('yellow', 22.4, 23.6, 5, 6.4, s * 6 - .9, s * 6 + .9); K.box('slate', 1, 4, 7, 9.4, s * 6.9 - 1, s * 6.9 + 1, bev=.2); globe(K, 8, 13, s * 3.6, .5, 'lit_red' if s < 0 else 'lit_green'); lamp(K, 7, 10, 11.6, 5.4) if s > 0 else None
    K.turn('steel', [(.2, 13), (.2, 15), (1.6, 15.4), (1.8, 15.8)], 9, 14)
@part(.35, 1)
def armBase(K): # EVA_ARM, 70 x 14 x 30, what stands still: the base, the first link; the elbow is at [-6, 26, 0]
    K.turn('paintA', [(6, 0), (6, 3), (4.4, 5), (3.6, 8), (0, 8)], 16, -28); K.turn('hz', [(6.06, 1), (6.06, 2.6)], 16, -28); K('slate', rod((-28, 8.6, -3), (-28, 8.6, 3), 2.4, n=14, caps=3)); truss(K, (-28, 8.6, 0), (-6, 26, 0), 2.6, 2.6, 4, 'white', .5); K.beam('orange', (-25, 9, 0), (-9, 21.6, 0), .9); K('slate', rod((-6, 26, -2.6), (-6, 26, 2.6), 2, n=14, caps=3)); globe(K, -6, 28, 0, .5, 'lit_amber'); K.box('paintB', -35, -32, 0, 6, -4, 4, bev=.3); K.box('dials', -35.06, -35, 2, 5, -3, 3, drop='rkfbt')
@part(.35, 1)
def armLink(K): # the second link, its elbow at the origin, 34 along +x; it holds a half-folded solar panel
    truss(K, (0, 0, 0), (28, 0, 0), 2, 2, 4, 'white', .44); K.beam('orange', (4, 0, 0), (22, 0, 0), .8); K('slate', rod((28, 0, -1.6), (28, 0, 1.6), 1.5, n=12, caps=3)); K.box('yellow', 28, 30, -1, 1, -1.4, 1.4)
    for i in range(4): x0, x1 = 30 + i * 1.2, 30 + (i + 1) * 1.2; y0, y1 = ((-7, 7) if i % 2 else (7, -7)); P = [(x0, y0 * .05 - 7, -5), (x0, y0 * .05 - 7, 5), (x1, 7, 5), (x1, 7, -5)] if i % 2 == 0 else [(x0, 7, -5), (x0, 7, 5), (x1, -7, 5), (x1, -7, -5)]; K.sheet('solar', P); K.sheet('solar_amber', P[::-1])
@part(.35)
def masts(K): # EVA_MASTS, 40 x 14 x 44: antennas of four kinds on one plinth
    K.box('paintA', -20, 20, 0, 2.4, -7, 7, bev=.3); truss(K, (-13, 2.4, 0), (-13, 40, 0), 3, 3, 4, 'orange', .4); globe(K, -13, 40, 0, .6, 'lit_red'); [K('white', shift(to_z(turned([(0, 0), (2, .5), (3, 1.4), (2, .9), (0, .4)], 14)), -13, y, 1.8)) for y in (20, 29)]; K.rod('white', (2, 2.4, 0), (2, 34, 0), .5, .2, 8); [K.beam('grey', (2 - w, y, 0), (2 + w, y, 0), .22) for w, y in ((5, 16), (4, 21), (3.2, 26), (2.2, 31))]; globe(K, 2, 34, 0, .5, 'lit_red')
    truss(K, (13, 2.4, 1), (13, 25, 1), 2.4, 2.4, 4, 'steel', .34); K.turn('grey', [(1.6, 25), (2.8, 26), (2.8, 31), (1.6, 32), (0, 32)], 12, 13, 0, 1); globe(K, 13, 32, 1, .5, 'lit_amber'); [K.rod('dark', (a, b, 0), (c, 2.4, d), .08, n=3) for a, b, c, d in ((-13, 36, -19, 6), (-13, 36, -6, -6), (2, 28, -4, 6), (2, 28, 9, -6))]; K.box('paintB', -8, -2, 2.4, 6, -4, 4, bev=.25); K.box('win_dots', -7.4, -2.6, 3.6, 5, 4, 4.06, drop='klrbt'); K.turn('yellow', [(.3, 2.4), (.3, 16), (.12, 30)], 6, 18, 0, -4)
@part(.45)
def radiator(K): # EVA_RADIATOR, 190 x 5 x 60: four white wings on edge, a feeder along their foot
    K.box('steel', -95, 95, 0, 2.4, -2.4, 2.4, bev=.2); [pipe(K, [(-95, 3.4, s * 1.7), (95, 3.4, s * 1.7)], .6, 'copper', 7, 12) for s in PM]
    for i in range(4):
        x = -71.5 + i * 47.6; h = 60 - (i % 2) * 3
        for j in range(5): a = x - 21 + j * 8.5; K.box('radiator', a + .15, a + 8.35, 6, h - 1.4, -.28, .28)
        [K.box('grey', x - 21.6, x + 21.9, y - .5, y + .5, -.7, .7) for y in (6, h * .5, h - 1)]; K.turn('paintA', [(2.2, 2), (2.2, 5.4), (1, 6)], 12, x); K.box('hz', x - 21.6, x + 21.9, 4.2, 5.4, -.5, .5); globe(K, x + 21.6, h - .6, 0, .5, 'lit_red'); K.beam('grey', (x - 21, 6, 0), (x, h * .5, 1), .5); K.beam('grey', (x + 21, 6, 0), (x, h * .5, 1), .5)
@part(.4)
def dishBase(K): # EVA_DISH, 40 x 36 x 42: its foot; dishHead turns on it, at 16
    K.turn('paintA', [(12, -3), (12, 1.6), (9, 3), (6.6, 13), (7.6, 14), (7.6, 15.6), (0, 15.6)], 20); K.turn('hz', [(12.05, .2), (12.05, 1.4)], 20); [K.turn('steel', [(r, y), (r + .6, y), (r + .6, y + .6), (r, y + .6)], 20) for r, y in ((8.6, 4.6), (7.5, 9))]; [K.at(0, 0, 0, a, lambda: K.box('win_warm', -2, 2, 6, 7.6, 8, 8.5, drop='k')) for a in (0, pi / 2, pi, -pi / 2)]; K.turn('rail', [(11.6, 1.6), (11.6, 2.8)], 20)
@part(.4, 1)
def dishHead(K): # the dish, turning round y, its aim towards +z and up
    K.box('paintB', -6, 6, 0, 2, -5, 5, bev=.3); [K.prism('white', 'x', [(-4, 2), (4, 2), (1.4, 11), (-1.4, 11)], s * 5 - .8, s * 5 + .8, caps=3) for s in PM]; K('slate', rod((-6.4, 9.6, 0), (6.4, 9.6, 0), 1.4, n=10, caps=3))
    def tilt(bm): # from the vertical to 50 degrees off it, the back of the dish on the axle
        c, s = cos(.87), sin(.87)
        for v in bm.verts: x, y, z = v.co; y += 2; v.co = Vector((x, 9.6 + y * c - z * s, y * s + z * c))
        return bm
    K('white', tilt(turned([(0, 0), (6, .9), (12, 3.6), (18, 8.4), (18, 9), (12, 4.3), (6, 1.6), (0, .7)], 26))); K('yellow', tilt(turned([(18, 8.2), (18.5, 8.2), (18.5, 9.2), (18, 9.2)], 26))); K('steel', *[tilt(bar((cos(a) * 11, 3, sin(a) * 11), (0, 16, 0), .4)) for a in (.4, 2.5, 4.6)]); K('orange', tilt(turned([(0, 14.6), (1.4, 15), (1.4, 17), (0, 17.6)], 10))); K('lit_red', tilt(cube(-.5, .5, 17.5, 18.3, -.5, .5))); K('steel', *[tilt(bar((cos(a) * 2, -1.5, sin(a) * 2), (cos(a) * 11, 2.7, sin(a) * 11), .6)) for a in (i / 8 * TAU for i in range(8))])
@part(.5)
def trussMain(K): # EVA_TRUSS, 190 x 18 x 28: the main truss, ochre and silver, a rail car, boxes of equipment
    for k in range(5): x = -95 + k * 38; truss(K, (x, 14, 0), (x + 38, 14, 0), 15, 22, 12.6, 'ochre' if k % 2 == 0 else 'grey', 1.1, .6)
    [K.box('steel', x - 1, x + 1, 0, 26, z - 1, z + 1) for x in (-76, -38, 0, 38, 76) for z in (-7.5, 7.5)]; K.box('steel', -95, 95, 25.4, 26.4, -1.6, 1.6); [(K.box(c, x - 5, x + 5, 5, 11, -4, 4, bev=.5)) for x, c in ((-82, 'quilt_gold'), (-44, 'paintA'), (-6, 'quilt_white'), (31, 'paintB'), (70, 'quilt_gold'))]; [tank(K, 'frost', 2.6, x - 8, x + 8, 20, 0, 12, 2) for x in (-60, 52)]; K.box('yellow', -22, -12, 26.4, 29, -4, 4, bev=.3); K.box('win_dots', -20, -14, 27, 28.2, 4, 4.06, drop='klrbt'); [pipe(K, [(-95, y, 8.2), (95, y, 8.2)], .5, c, 6) for y, c in ((4.6, 'copper'), (23, 'dark'))]; [lamp(K, x - 1.6, x + 1.6, 13.4, 8.5, .7) for x in range(-76, 77, 38)]
@part(.35)
def hatch(K): # EVA_HATCH, 30 x 18 x 6: a hatch open on a warm hold, its lid up, a rail round it
    [K.box('paintA', *q, bev=.2) for q in ((-15, 15, -3, 1.4, 5.4, 9), (-15, 15, -3, 1.4, -9, -5.4), (-15, -9, -3, 1.4, -5.4, 5.4), (9, 15, -3, 1.4, -5.4, 5.4))]; K.box('lit_warm', -9, 9, -2.6, -2.4, -5.4, 5.4, drop='b'); [K.box('hz', -9, 9, .9, 1.45, z - .2, z + .2) for z in (-5.4, 5.4)]; [K.box('hz', x - .2, x + .2, .9, 1.45, -5.4, 5.4) for x in (-9, 9)]; K.sheet('ladder', [(-.6, -2.4, -5.15), (.6, -2.4, -5.15), (.6, 1.6, -5.15), (-.6, 1.6, -5.15)])
    K.beam('white', (0, 1.4, -5.8), (0, 6, -8), 17, .5, 3); K.box('orange', -3, 3, 3, 4, -7.4, -6.4); [K.beam('grey', (x, 1.4, -2), (x, 4.6, -7), .2) for x in (-8, 8)]; rails(K, -11, 11, -5, 7.6, 1.4, 'flr'); [K.box(c, x - 1, x + 1, 1.4, 2.8, z - .8, z + .8, bev=.1) for x, z, c in ((-12.6, 3, 'orange'), (12.4, -2, 'quilt_white'), (12.6, 4, 'paintB'))]; [globe(K, x, 1.4, 8, .4) for x in (-13.6, 13.6)]

# ---------- Z06, the mass driver ----------
@part(.5, 1)
def mdMouth(K): # MD_MOUTH, 8 x 46 x 40: the first coil, a white ring, the road at 6
    arch(K, 'white', 17.4, 0, 20, 16, 23, 40, -4, -1.4, 22); arch(K, 'wind_copper', 17.8, 0, 20, 16.4, 21.6, 38.6, -1.4, 1.4, 22); arch(K, 'white', 17.4, 0, 20, 16, 23, 40, 1.4, 4, 22); K.box('slate', -3.6, 3.6, 0, 3.6, -18, 18)
    sides(K, lambda: [K.sheet('lit_white', [(cos(a) * p, 20 + sin(a) * (p - 1.4), 4.06), (cos(a) * q, 20 + sin(a) * (q - 2), 4.06), (cos(b) * q, 20 + sin(b) * (q - 2), 4.06), (cos(b) * p, 20 + sin(b) * (p - 1.4), 4.06)]) for a, b in ((pi * (i + .12) / 9, pi * (i + .88) / 9) for i in range(9)) for p, q in ((19.2, 20.4),)]); sides(K, lambda: [K.box('lit_white', s * 19.8 - .6, s * 19.8 + .6, y, y + 3.6, 4, 4.08, drop='k') for s in PM for y in (3, 8, 13)]); [K.box('copper', -1, 1, 5 + i * 4, 6.4 + i * 4, s * 22.4 - .6, s * 22.4 + .6) for s in PM for i in range(4)]
@part(.45, 1)
def feeder(K): # MD_FEEDER_A, 70 x 18 x 26: a house, six copper bars as thick as a man go out of it towards +z
    K.box('paintA', -34, 34, 0, 20, -9, 3, bev=.5); K.box('slate', -35, 35, 20, 21.4, -9, 4); K.box('paintB', -20, 14, 21.4, 26, -7, 1, bev=.4); panes(K, 'win_warm', -18, 12, 22.6, 24.8, 1); bits(K, 171, -33, 33, 1, 5, 3, 12, deep=1.2); [K.box('steel', x - .5, x + .5, 0, 20, 3, 4.2, drop='k') for x in (-33.4, -11, 11, 33.4)]
    for i in range(6): x = -27 + i * 10.8; K.box('dark', x - 2.4, x + 2.4, 7, 15, 3, 3.6, drop='k'); K.box('copper', x - 1, x + 1, 9, 13, 3, 9); [K.turn('ivory', [(.9, y), (.6, y + .5), (.9, y + 1), (.6, y + 1.5), (.9, y + 2)], 9, x, 0, 6) for y in (6.9, 13)]; K.box('steel', x - 1.8, x + 1.8, 15, 15.6, 3, 7.4, drop='k'); K.box('steel', x - 1.8, x + 1.8, 6.2, 6.9, 3, 7.4, drop='k'); digit(K, i + 1, 2, x, 16.6, 3.1); lamp(K, x - 1.6, x + 1.6, 5.2, 3.9, .5)
def bank(K, L, H, rows, seed): # a wall of capacitors, its cans turned to the road, a lamp on each (the lamps that run are bankLamp)
    n = round(L / 10); w = L / n; K.box('paintA', -L / 2, L / 2, 0, H, -11, 5, bev=.4); rh = (H - 3) / rows
    for i in range(n):
        x = -L / 2 + (i + .5) * w; K.box('steel', x - w / 2 - .35, x - w / 2 + .35, 0, H, 5, 8.6, drop='k')
        for j in range(rows):
            y = 1.6 + j * rh; q = hsh(i, j, seed); c = ('white', 'grey', 'paintB', 'white')[int(q * 4)]; face(K, c, [(rh * .4, 0), (rh * .4, 2.2), (rh * .32, 3), (0, 3)], 12, x, y + rh * .5, 5); face(K, 'copper', [(.5, 3), (.5, 3.5), (0, 3.5)], 8, x, y + rh * .5, 5)
    for j in range(rows + 1): K.box('steel', -L / 2, L / 2, 1 + j * rh, 1.6 + j * rh, 5, 9); j and j < rows and rails(K, -L / 2, L / 2, 5, 8.9, 1.6 + j * rh, 'f')
    [K.box('copper', -L / 2, L / 2, H, H + .8, z - .5, z + .5) for z in (-3, 0, 3)]; K.box('hz', -L / 2, L / 2, .2, 1, 9, 9.06, drop='klr')
@part(.5, 1)
def bankA(K): bank(K, 130, 32.6, 4, 1)
@part(.5, 1)
def bankB(K): bank(K, 120, 28.6, 3, 2); [K.box('paintB', x - 7, x + 7, 28.6, 30, -8, 2) for x in (-40, 0, 40)]
@part(.3, 1)
def bankLamp(K): K.box('lit_white', -3.4, 3.4, -.3, .3, 0, .3, drop='k') # the lamp over one can, 7 wide, laid on the steel at z = 9
@part(.5, 1)
def ship(K): # MD_SHIP, 110 x 34 x 34: a freighter at the dock, its bow towards +x, the side hold open and lit on +z, pallets in it
    R = lambda x, w, a, b, e=3: [(x, a, -w + e), (x, a, w - e), (x, a + e, w), (x, b - e, w), (x, b, w - e), (x, b, -w + e), (x, b - e, -w), (x, a + e, -w)]
    K('white', solid([R(20, 13, 3, 29), R(38, 11, 5, 27), R(50, 6, 9, 22), R(55, 3, 12, 18, 1.4)])); K('paintA', solid([R(-44, 13, 3, 29), R(-22, 13, 3, 29)])); K.box('paintA', -22, 20, 3, 29, -13, -4); K.box('paintA', -22, 20, 3, 5.4, -4, 13); K.box('paintA', -22, 20, 25, 29, -4, 13); K.box('lit_warm', -22, 20, 5.4, 25, -4, -3.8, drop='klrbt'); [K.box('slate', x - .5, x + .5, 3, 29, 12.6, 13.6) for x in (-22, -8, 6, 20)]; K.box('hz', -22, 20, 24, 25.4, 13, 13.3, drop='k'); K.box('hz', -22, 20, 4.4, 5.6, 13, 13.3, drop='k')
    [K.box(c, x - 2.2, x + 2.2, 5.4, 5.4 + h, z - 2.2, z + 2.2) for x, z, h, c in ((-17, 2, 5, 'corr_orange'), (-12, 3, 4, 'corr_grey'), (-3, 1, 6, 'corr_green'), (2, 4, 4, 'quilt_white'), (11, 2, 5, 'corr_orange'), (15, 5, 3, 'crush'))]; K.box('orange', -44, -22, 14, 17, 13, 13.14, drop='k'); K.box('orange', 20, 21.6, 3, 29.4, -13.3, 13.3)
    [K.sheet('win_desk', [(39, 17, s * 11.1), (49, 16, s * 6.8), (49, 18.6, s * 6.8), (39, 20.6, s * 11.1)][::s]) for s in PM]
    [lie(K, 'slate', [(5, -55), (3.4, -48), (3.4, -44), (0, -44)], 16, 0, y, z) for y, z in ((10, -6), (10, 6), (22, -6), (22, 6))]; [lie(K, 'lit_ember', [(0, -50), (3.7, -50)], 14, 0, y, z) for y, z in ((10, -6), (10, 6), (22, -6), (22, 6))]; K.box('paintB', -42, -26, 29, 34, -8, 8, bev=.6); [K.sheet('win_warm', [(-41 * s, 30.6, 8.1 * s), (-27 * s, 30.6, 8.1 * s), (-27 * s, 32.8, 8.1 * s), (-41 * s, 32.8, 8.1 * s)][::s]) for s in (1,)]; tank(K, 'frost', 3, -18, 16, 31.6, -4, 14, 4); [K.beam('yellow', (x, 29, 8), (x, 33, 8), .4) for x in (-18, 16)]; K.box('yellow', -18, 16, 32.8, 33.4, 7.8, 8.2); [globe(K, 52, 18, s * 1.6, .5, 'lit_red' if s < 0 else 'lit_green') for s in PM]
    K.box('steel', -24, 22, 0, 1.6, 8, 17); rails(K, -24, 22, 8, 17, 1.6, 'flr'); [K.beam('steel', (x, 1.6, 15), (x, 4, 12), 1) for x in (-14, 12)]
@part(.35)
def mdGate(K): # MD_GATE, 5 x 42 x 24: the braking gate, a yellow frame, the road at 2
    arch(K, 'yellow', 15.6, 0, 19, 0, 21, 24, -2.5, 2.5, square=1, bev=.15); K.box('slate', -2.8, 2.8, 0, .5, -15.6, 15.6, drop='b'); sides(K, lambda: ([K.box('hz', s * 16 - .4, s * 16 + .4, .5, 19, 2.5, 2.9, drop='k') for s in PM], word(K, 'RALENTIR', 1.9, 0, 20.4, 2.6), [K.box('lit_amber', s * 18.2 - .9, s * 18.2 + .9, y, y + 1, 2.5, 2.75, drop='k') for s in PM for y in (4, 8, 12, 16)], [K.box('lit_amber', x - 1, x + 1, 19.3, 19.9, 2.5, 2.7, drop='k') for x in (-12, -4, 4, 12)], [K.rod('grey', (s * 20, 2, 2.9), (s * 20, 18, 2.9), .35, n=7) for s in PM]))
@part(.35)
def catcher(K): # MD_CATCHER, 50 x 12 x 33: a net of yellow bars on dampers, the road at 17
    [K.box('slate', x - .7, x + .7, 0, 33, -5.6, -4.2) for x in (-24, -8, 8, 24)]; [K.beam('slate', (x, 0, 4), (x, 24, -4.4), .8) for x in (-24, -8, 8, 24)]; [K.box('slate', -25, 25, y, y + .9, -5.6, -4.2) for y in (0, 15, 31)]
    [K.rod('yellow', (-25, 17 + i * 2.6, 3 - abs(i - 2.5) * .3), (25, 17 + i * 2.6, 3 - abs(i - 2.5) * .3), .4, n=8) for i in range(6)]; [K.rod('yellow', (x, 16, 2.4), (x, 31.4, 2.4), .34, n=7) for x in range(-22, 23, 4)]; [face(K, 'orange', [(1.2, -4.2), (1.2, -1), (.6, -1), (.6, 2.4), (0, 2.4)], 10, x, y) for x in (-16, 0, 16) for y in (19, 28)]; K.box('hz', -25, 25, 14.9, 16, 2.9, 3.1); K.box('slate', -25, 25, 14, 15, -4, 4); [lamp(K, x - 2, x + 2, 31.9, -4.1, .6, 'lit_amber') for x in (-16, 0, 16)]; K.sheet('net', [(-24, 17, 1.8), (24, 17, 1.8), (24, 31, 1.8), (-24, 31, 1.8)])

def lifted(L, by): # a band whose relief the light version lost lies in the plane of what it goes round, and the two would flicker: a face lying on a larger face of another zone goes `by` metres out of it
    T = []
    for z, (_, o) in enumerate(L):
        o.data.calc_loop_triangles(); V = o.data.vertices
        for t in o.data.loop_triangles:
            if t.area > .01: T.append((t.area, z, [V[i].co.copy() for i in t.vertices], t.normal.copy(), t.vertices[:], sum((V[i].co for i in t.vertices), Vector()) / 3))
    planes = {}; out = {}
    for t in T: planes.setdefault(tuple(round(c * 50) for c in t[3]), []).append(t)
    near = lambda n: [t for a in (-1, 0, 1) for b in (-1, 0, 1) for c in (-1, 0, 1) for t in planes.get((round(n.x * 50) + a, round(n.y * 50) + b, round(n.z * 50) + c), ())]
    memo = {}
    for g in T:
        key = tuple(round(c * 50) for c in g[3]); N = memo.get(key) or memo.setdefault(key, near(g[3]))
        for f in N:
            if f[1] != g[1] and L[f[1]][0] != L[g[1]][0] and abs((g[5] - f[2][0]).dot(f[3])) < .015 and f[3].dot(g[3]) > .9998 and all((f[2][(j + 1) % 3] - f[2][j]).cross(g[5] - f[2][j]).dot(f[3]) >= 0 for j in range(3)):
                k = min(f, g, key=lambda t: (t[0], t[1])); [out.setdefault((k[1], i), []).append(k[3]) for i in k[4]]
    for (z, i), N in out.items(): n = sum(N, Vector()); n.length > 1e-6 and setattr(L[z][1].data.vertices[i], 'co', L[z][1].data.vertices[i].co + n.normalized() * by)

SETS = {n: model(f) for n, f in PARTS.items()}; faces = lambda L: sum(len(o.data.loop_triangles) for _, o in L if not o.data.calc_loop_triangles())
SETS.update({n: L for n, L in lights(PARTS, **FAR).items() if faces(L) < .8 * faces(SETS[n[:-3]])})
[lifted(L, .35 * FAR[n[:-3]] if n.endswith('Far') else .03) for n, L in SETS.items()]
export(SETS, 'orbital_places', AIR)
