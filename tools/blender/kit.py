# Shared tools of the Blender scripts (one per map, tools/blender/<map>.py): volumes, one skin over several volumes, bevels, split rocks, trees, people, and the export to a generated .js file.
# Per exported shape: u = units per metre, then per zone z: vertices (Y up; Blender's X, Z, -Y), shade per vertex in percent (contact shadow, ground included), triangles.
# The texture coordinates and the flat normals are made in the game (SHAPES.sculpt). Rules: docs/ART-STYLE.md "Construction"; how to: docs/MAKING-A-MAP.md.
import bpy, bmesh, sys, json, random, math
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
random.seed(7); bpy.ops.wm.read_factory_settings(use_empty=True); C = bpy.context

def obj(bm):
    me = bpy.data.meshes.new('o'); o = bpy.data.objects.new('o', me); C.collection.objects.link(o); bm.to_mesh(me); bm.free(); return o
def bake(o, *mods):
    for kind, k in mods:
        m = o.modifiers.new(kind, kind); [setattr(m, a, b) for a, b in k.items()]
    me = bpy.data.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; return o
def join(bms):
    bm = bmesh.new()
    for x in bms: me = bpy.data.meshes.new('t'); x.to_mesh(me); x.free(); bm.from_mesh(me)
    return bm
def fuse(bms, voxel, tris): # one skin over several volumes, brought down to `tris` triangles
    o = bake(obj(join(bms)), ('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('TRIANGULATE', {})); return bake(o, ('DECIMATE', dict(ratio=min(1, tris / len(o.data.polygons)))))
def ball(r, scale, at, amp=0, freq=1, seed=0, sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:
        v.co *= 1 + amp * noise.noise(v.co * freq + Vector((seed, 0, 0))); v.co = Vector(v.co[i] * scale[i] + at[i] for i in range(3))
    return bm
def tube(a, b, r0, r1, n=10):
    a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r0, radius2=r1, depth=(b - a).length)
    q = Vector((0, 0, 1)).rotation_difference(b - a); [setattr(v, 'co', q @ v.co + (a + b) / 2) for v in bm.verts]; return bm
def box(w, d, h, at, rz=0): # w along x, d along y, h up, `at` = centre
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); c, s = math.cos(rz), math.sin(rz)
    for v in bm.verts: x, y, z = v.co.x * w, v.co.y * d, v.co.z * h; v.co = Vector((x * c - y * s + at[0], x * s + y * c + at[1], z + at[2]))
    return bm
def bevel(bm, w=.04): return bake(obj(bm), ('BEVEL', dict(width=w, segments=1, limit_method='ANGLE', angle_limit=.6)), ('TRIANGULATE', {}))
def prism(P, y0, y1): # a flat outline [(x, z), ...] given a thickness along y; it may be hollow (concave)
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y0, z)) for x, z in P]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); [setattr(v.co, 'y', y1) for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm
def lathe(P, n, at=(0, 0, 0), turn=0): # a profile [(radius, z), ...] turned round the vertical; a radius of 0 closes the shape
    bm = bmesh.new(); R = [[bm.verts.new((at[0] + math.cos(turn + i / n * math.tau) * r, at[1] + math.sin(turn + i / n * math.tau) * r, at[2] + z)) for i in range(n)] for r, z in P]
    for a, b in zip(R, R[1:]): [bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return bm
def outcrop(seed, blocks): # a rock split along big planes: one main block and fallen ones, beds nearly horizontal. Then fitted into 1 x 1 x 1: the placement gives the real size
    rnd = random.Random(seed); bms = []
    for r, s, at, n in blocks:
        bm = ball(r, (1, 1, 1), (0, 0, 0), sub=2)
        for _ in range(n):
            d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.15, .55))).normalized() if rnd.random() < .75 else Vector((rnd.uniform(-.25, .25), rnd.uniform(-.25, .25), 1)).normalized()
            g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=d * r * rnd.uniform(.55, .82), plane_no=d, clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in g['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
        bmesh.ops.dissolve_limit(bm, angle_limit=.16, verts=bm.verts, edges=bm.edges)
        for v in bm.verts: v.co = Vector((v.co.x * s[0] + at[0], v.co.y * s[1] + at[1], max(-.1, v.co.z * s[2] + at[2])))
        bms.append(bm)
    bm = join(bms); lo = [min(v.co[i] for v in bm.verts) for i in range(3)]; hi = [max(v.co[i] for v in bm.verts) for i in range(3)]
    for v in bm.verts: v.co = Vector(((v.co.x - lo[0]) / (hi[0] - lo[0]) - .5, (v.co.y - lo[1]) / (hi[1] - lo[1]) - .5, -.05 if v.co.z < -.09 else max(0, v.co.z) / hi[2]))
    return bake(obj(bm), ('TRIANGULATE', {}))
def olive(seed, lobes, fine, bark=84): # a twisted trunk, one branch under each leaf mass
    rnd = random.Random(seed); k = (rnd.uniform(-.3, .3), rnd.uniform(-.25, .25)); fork = (k[0], k[1], 1.35)
    wood = [tube((0, 0, -.5), (k[0] * .2, k[1] * .2, .7), .44, .3), tube((k[0] * .2, k[1] * .2, .6), fork, .3, .26)]
    for r, at in lobes: mid = Vector(fork).lerp(Vector(at), .5) + Vector((rnd.uniform(-.15, .15), rnd.uniform(-.15, .15), -.12)); wood += [tube(fork, mid, .19, .13, 8), tube(mid, at, .13, .08, 6)]
    leaf = [bake(obj(ball(r, (1.15, 1.08, .72), at, .4, 1.1, seed + i * 7)), ('DECIMATE', dict(ratio=fine))) for i, (r, at) in enumerate(lobes)]
    return [('tronc', fuse(wood, .08, bark))] + [('leaf', l) for l in leaf]
def person(pose): # 1.75 m, front towards +X. Head, shoulders and arms apart at 20 m; pose: 0 standing, hand on the hip; 1 seated on a 0.46 m chair; 2 waving
    sit = pose == 1; z = -.36 if sit else 0; hip = .9 + z # everything above the hip comes down on the chair
    legs = [t for s in (-1, 1) for t in ([tube((0, s * .1, hip), (.42, s * .13, .5), .095, .08), tube((.42, s * .13, .52), (.4, s * .14, .06), .075, .055)] if sit else [tube((0, s * .1, hip + .02), (.02, s * .13, .5), .1, .08), tube((.02, s * .13, .52), (0, s * .15, .06), .08, .06)])]
    top = [ball(.2, (.8, 1.05, 1.1), (0, 0, 1.3 + z)), ball(.17, (.85, 1.05, .9), (0, 0, 1.03 + z)), ball(.13, (.8, 1.7, .7), (0, 0, 1.43 + z))]; skin = [ball(.125, (1, .92, 1.15), (.02, 0, 1.63 + z)), tube((0, 0, 1.45 + z), (.01, 0, 1.56 + z), .055, .055)]
    A = {0: [((0, .25, 1.42), (-.05, .46, 1.16), (.08, .2, 1.0)), ((0, -.25, 1.42), (.02, -.34, 1.13), (.06, -.33, .86))], 1: [((0, .25, 1.42), (.12, .36, 1.17), (.36, .22, 1.1)), ((0, -.25, 1.42), (.1, -.34, 1.16), (.34, -.16, 1.08))], 2: [((0, .25, 1.43), (.05, .5, 1.6), (.08, .44, 1.92)), ((0, -.25, 1.42), (.02, -.34, 1.13), (.06, -.33, .86))]}[pose]
    for a, b, c in A: a, b, c = [(x, y, h + z) for x, y, h in (a, b, c)]; top.append(tube(a, b, .07, .055, 7)); skin += [tube(b, c, .05, .04, 7), ball(.055, (1, 1, 1), c)]
    shoes = [box(.27, .11, .09, ((.44 if sit else .04), s * .145, .045)) for s in (-1, 1)]
    hat = [tube((.02, 0, 1.69 + z), (.02, 0, 1.71 + z), .21, .21, 9), tube((.02, 0, 1.7 + z), (.01, 0, 1.82 + z), .13, .11, 9)]
    return [('pantalon', fuse(legs, .03, 90)), ('chemise', fuse(top, .03, 130)), ('peau', fuse(skin, .026, 120)), ('noir', obj(join(shoes))), ('chaume', obj(join(hat)))]
def wheel(x, y, z, r, w, n=12): return tube((x, y - w / 2, z), (x, y + w / 2, z), r, r, n)

def export(SETS, label, air=()): # air: the shapes laid above the ground by the map (bays, cornices, roofs), which receive no shadow from it. SETS = { shape: [(zone, object), ...] }; writes window.<LABEL>_MODELS in the file given after --. A shape named rock... or stone... keeps the millimetre (it is fitted into 1 x 1 x 1)
    out = sys.argv[sys.argv.index('--') + 1]
    js = {}; total = 0
    for name, parts in SETS.items():
        V, F = [], []
        for _, o in parts: k = len(V); o.data.calc_loop_triangles(); V += [v.co.copy() for v in o.data.vertices]; F += [[k + i for i in t.vertices] for t in o.data.loop_triangles]
        bvh = BVHTree.FromPolygons(V, F); Z = {}; size = max(max(v[i] for v in V) - min(v[i] for v in V) for i in range(3)); reach = size * .3; unit = 1000 if name.startswith('rock') or name.startswith('stone') else 100
        for z, o in parts:
            q = Z.setdefault(z, {'v': [], 's': [], 'f': []}); base = len(q['s'])
            for v in o.data.vertices:
                hit = 0
                for _ in range(48):
                    d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(); d = d if d.dot(v.normal) > 0 else -d
                    if bvh.ray_cast(v.co + v.normal * size * .008, d, reach)[0] or (name not in air and d.z < 0 and v.co.z / -d.z < reach): hit += 1
                q['s'].append(round(115 - 60 * hit / 48)); q['v'] += [round(a * unit) for a in (v.co.x, v.co.z, -v.co.y)]
            for t in o.data.loop_triangles: q['f'] += [base + i for i in t.vertices]
        js[name] = {'u': unit, 'z': Z}; n = {z: len(q['f']) // 3 for z, q in Z.items()}; total += sum(n.values()); print(name, sum(n.values()), n)
    file = label.replace('_', '-') # a zone of a map, steam_loco: the variable takes the underscore, the files the hyphen
    open(out, 'w', newline='\n').write('// Generated by tools/blender/' + file + '.py (Blender ' + bpy.app.version_string + '): do not edit. The shapes that use it are in shapes-' + file + ('' if file != label else '-atelier' if label in ('lune', 'volcan') else '-sculpt') + '.js\nwindow.' + label.upper() + '_MODELS = ' + json.dumps(js, separators=(',', ':')) + ';\n')
    print('TOTAL', total)
