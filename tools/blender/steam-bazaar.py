# Indian Steam, the bazaar: its people and its jute sacks, sculpted. The buildings, stalls and straight things are in code (src/maps/steam/shapes-steam-bazaar.js).
# blender --background --factory-startup --python-exit-code 1 --python tools/blender/steam-bazaar.py -- src/maps/steam/shapes-steam-bazaar-blender.js
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def limb(a, b, c, r0=.07, r1=.055, r2=.045): return [tube(a, b, r0, r1, 6), tube(b, c, r1, r2, 6)]
def at(bms, lean=0, s=1, hip=.9): # leans what is above the hip forward (radians), then sets the size
    for bm in bms:
        for v in bm.verts:
            if v.co.z > hip and lean: x, z = v.co.x, v.co.z - hip; v.co.x, v.co.z = x * math.cos(lean) + z * math.sin(lean), hip + z * math.cos(lean) - x * math.sin(lean)
            v.co *= s
    return bms
def folk(zones, lean=0, s=1): # {zone: (volumes, triangles or None as built)}
    return [(z, fuse(at(b, lean, s), .032 * s, n) if n else bake(obj(join(at(b, lean, s))), ('TRIANGULATE', {}))) for z, b, n in zones]
def head(x=.02, z=1.52, r=.125): return [ball(r, (1, .88, 1.16), (x, 0, z), sub=2), tube((x - .02, 0, z - .22), (x, 0, z - .08), .055, .055, 6)]
def feet(w=.11, x=.04): return [box(.25, .1, .09, (x, s * w, .045)) for s in (-1, 1)]
def hand(*p): return ball(.055, (1, 1, 1), p, sub=1)
def skirt(r0, r1, top, low=.07): return lathe([(0, low), (r0, low), (r0 * .92, low + .3), (r1, top), (0, top)], 9)
torso = lambda w=1.55: [ball(.2, (.78, 1.02, 1.2), (0, 0, 1.15), sub=2), ball(.13, (.8, w, .7), (0, 0, 1.33), sub=2), ball(.17, (.85, 1.05, .8), (0, 0, .93), sub=2)]
legs = lambda r=.1: [t for s in (-1, 1) for t in limb((0, s * .1, .92), (.03, s * .12, .5), (0, s * .12, .07), r, r * .85, r * .75)]

picker = folk([('clothRed', [skirt(.3, .17, .98)], 40),
    ('clothWhite', torso(1.4) + [tube((0, .2, 1.32), (.12, .27, 1.08), .07, .06, 6), tube((0, -.2, 1.32), (.14, -.24, 1.1), .07, .06, 6)], 74),
    ('clothOchre', [ball(.15, (.95, .95, 1.05), (-.025, 0, 1.57), sub=2), ball(.12, (.6, 1, 1.3), (-.1, 0, 1.4), sub=2)], 38), # the head cloth, down on the neck
    ('skinTone', [ball(.115, (1, .85, 1.1), (.055, 0, 1.515), sub=2)] + [tube((.12, .27, 1.08), (.4, .13, 1.08), .05, .04, 6), hand(.42, .12, 1.09), tube((.14, -.24, 1.1), (.4, -.1, .98), .05, .04, 6), hand(.42, -.09, .98)], 80),
    ('jute', [lathe([(0, .74), (.14, .74), (.25, 1.32), (.2, 1.32), (0, 1.24)], 8, (-.36, 0, 0)), tube((-.3, .2, 1.28), (.1, .1, 1.66), .02, .02, 3), tube((-.3, -.2, 1.28), (.1, -.1, 1.66), .02, .02, 3), box(.04, .22, .06, (.13, 0, 1.65))], None),
    ('tea', [lathe([(.2, 1.3), (.13, 1.4), (0, 1.44)], 6, (-.36, 0, 0))], None), ('dark', feet(.1, .12), None)], lean=.1, s=.98)
keeper = folk([('clothWhite', [skirt(.2, .19, .95, .32)] + [tube((0, .21, 1.32), (.03, .34, 1.08), .07, .06, 6), tube((0, -.21, 1.32), (.06, -.33, 1.08), .07, .06, 6)], 80), # long shirt
    ('clothBlue', torso(1.45), 70), ('skinTone', head() + [tube((.03, .34, 1.08), (.24, .1, 1.0), .05, .04, 6), tube((.06, -.33, 1.08), (.26, -.06, .97), .05, .04, 6), hand(.27, .02, .98)], 92),
    ('dark', [tube((.0, 0, 1.61), (-.01, 0, 1.72), .125, .1, 7)] + feet(), None), ('jute', legs(.085), 44)], s=1.0)
porter = folk([('clothOchre', legs(.105)[::2] + [ball(.17, (.9, 1.1, .8), (0, 0, .92), sub=2)], 60), ('clothWhite', torso(1.5) + [tube((0, .21, 1.32), (.1, .3, 1.1), .075, .065, 6), tube((0, -.21, 1.32), (.1, -.3, 1.1), .075, .065, 6)], 70),
    ('skinTone', head(.05, 1.5) + legs(.085)[1::2] + [tube((.1, .3, 1.1), (.16, .17, 1.42), .05, .04, 6), hand(.16, .15, 1.44), tube((.1, -.3, 1.1), (.16, -.17, 1.42), .05, .04, 6), hand(.16, -.15, 1.44)], 120),
    ('clothRed', [tube((.03, 0, 1.58), (.02, 0, 1.68), .14, .1, 7)], None), ('dark', feet(.12, .04), None),
    ('plank', [box(.44, .66, .5, (-.42, 0, 1.12))], None), ('jute', [tube((-.42, -.34, 1.5), (-.42, .34, 1.5), .17, .17, 7), tube((-.25, .3, 1.36), (.15, .1, 1.6), .022, .022, 3), tube((-.25, -.3, 1.36), (.15, -.1, 1.6), .022, .022, 3)], None)], lean=.3, s=1.0)
elder = folk([('clothWhite', [skirt(.25, .19, .95, .1)], 34), ('clothBlue', torso(1.6) + [ball(.27, (.72, 1.05, 1.1), (.0, 0, 1.08), sub=2), tube((.0, .22, 1.3), (.16, .27, 1.04), .1, .08, 6), tube((0, -.22, 1.3), (.2, -.12, 1.02), .1, .08, 6), tube((.08, -.18, 1.38), (.15, .15, .82), .07, .09, 6)], 110), # the shawl, one end thrown across
    ('skinTone', head(.03, 1.5) + [hand(.3, .27, 1.0), tube((.16, .27, 1.04), (.3, .27, 1.0), .05, .045, 6)], 70), ('clothOchre', [ball(.15, (1, 1, .62), (.0, 0, 1.6), sub=1)], 30), ('foam', [ball(.075, (.7, .9, 1.2), (.11, 0, 1.42), sub=1)], 14),
    ('wood', [tube((.36, .28, 0), (.3, .27, 1.16), .025, .025, 4)], None), ('dark', feet(.09, .1), None)], lean=.12, s=.98)
child = folk([('clothRed', [ball(.2, (.8, 1, 1.25), (0, 0, 1.12), sub=2), skirt(.25, .17, 1.1, .66), ball(.13, (.8, 1.5, .7), (0, 0, 1.32), sub=2), tube((0, .2, 1.32), (.04, .42, 1.46), .075, .065, 6), tube((0, -.2, 1.32), (.03, -.3, 1.04), .075, .065, 6)], 100),
    ('skinTone', [ball(.155, (1, .92, 1.1), (.03, 0, 1.6), sub=2), tube((0, 0, 1.38), (.01, 0, 1.5), .06, .06, 6), tube((.04, .42, 1.46), (.07, .44, 1.72), .05, .045, 6), hand(.07, .44, 1.76), tube((.03, -.3, 1.04), (.08, -.3, .82), .05, .04, 6)], 96),
    ('dark', [ball(.165, (.95, .95, .85), (-.02, 0, 1.67), sub=1)] + feet(.12), None), ('jute', legs(.1), 60)], s=.68)

def sack(seed, scale, upright): # sags on the ground, creased
    bm = ball(.5, scale, (0, 0, 0), .22, 2.2, seed)
    for v in bm.verts: v.co.z = max(v.co.z + scale[2] * .42, 0)
    return fuse([bm] + ([tube((0, 0, scale[2] * .84), (.03, .02, scale[2] * 1.1), .08, .15, 6)] if upright else [tube((0, scale[1] * .42, scale[2] * .4), (.02, scale[1] * .6, scale[2] * .46), .07, .13, 6)]), .05, 46)
export({'picker': picker, 'keeper': keeper, 'porter': porter, 'elder': elder, 'child': child, 'sackUp': [('jute', sack(3, (.72, .66, .95), 1))], 'sackLie': [('jute', sack(9, (.62, 1.05, .46), 0))]}, 'steam_bazaar')
