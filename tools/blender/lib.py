"""Models built in Blender by scripts: what every model's build shares.

Everything is written in MODEL space, the same as the game's: x forward, y up, z to starboard, meters, standing
on y = 0; for an aircraft `s` is a station, meters aft of the nose (`X(s)` with the model's own length `L`).
Blender is Z-up, so a model point (x, y, z) stands in Blender at (x, -z, y): the nose toward +X, port toward +Y.
The glTF exporter turns that back into (x, y, z) with +Y up, so the file is in model space again.

A model's own files run after this one in the same namespace and say what it is by setting `COLL` (its name: the
collection, `assets/src/<name>.blend`, `assets/models/<name>.glb`), `L`, `STAGES`, `POSES`, `HIDDEN`, `GHOSTS`,
`SHOW`, `TINTS`, `LOADOUTS`; the functions here read those when they run.

Run by tools/blender/build.py, inside Blender."""

import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Vector

L = 18.3
DEG = math.pi / 180
COLL = "model"
STAGE = "stage"


def X(s):
    return L / 2 - s


def to_b(p):
    return (p[0], -p[2], p[1])


def sm(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def C(pts):
    """A curve through points (x, y), x rising: monotone cubic, held flat outside."""
    xs = np.array([p[0] for p in pts], float)
    ys = np.array([p[1] for p in pts], float)
    h = np.diff(xs)
    d = np.diff(ys) / h
    m = np.zeros_like(xs)
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(xs) - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])

    def f(x):
        x = np.asarray(x, float)
        xc = np.clip(x, xs[0], xs[-1])
        i = np.clip(np.searchsorted(xs, xc, side="right") - 1, 0, len(xs) - 2)
        t = (xc - xs[i]) / h[i]
        r = (
            (1 + 2 * t) * (1 - t) ** 2 * ys[i]
            + t * (1 - t) ** 2 * h[i] * m[i]
            + t * t * (3 - 2 * t) * ys[i + 1]
            + t * t * (t - 1) * h[i] * m[i + 1]
        )
        return float(r) if r.ndim == 0 else r

    return f


# ---------------------------------------------------------------- vectors (plain tuples, model space)
def vadd(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def vsub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def vmul(a, k):
    return (a[0] * k, a[1] * k, a[2] * k)


def vmix(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def vlen(a):
    return math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])


def vunit(a):
    n = vlen(a) or 1
    return (a[0] / n, a[1] / n, a[2] / n)


def vcross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def vdot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def frame(axis):
    """Two unit vectors square to `axis` and to each other."""
    a = vunit(axis)
    ref = (0, 1, 0) if abs(a[1]) < 0.9 else (1, 0, 0)
    u = vunit(vcross(ref, a))
    return u, vcross(a, u)


# ---------------------------------------------------------------- materials
MATS = {}


def mat(name, color=None, rough=0.5, metal=0.0, alpha=1.0, emit=None, vcol=False, transmission=0.0):
    """A material by name, made once; asked for by its name alone it is given as it is. Colors are sRGB hex
    or linear triples."""
    if name in MATS and MATS[name].name in bpy.data.materials:
        return MATS[name]
    m = bpy.data.materials.get(name)
    if m and color is None:
        return m
    color = 0x808080 if color is None else color
    m = m or bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    rgb = hexc(color) if isinstance(color, int) else color
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Alpha"].default_value = alpha
    if transmission:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if emit is not None:
        bsdf.inputs["Emission Color"].default_value = (*rgb, 1)
        bsdf.inputs["Emission Strength"].default_value = emit
    if vcol:
        for n in [n for n in nt.nodes if n.type == "VERTEX_COLOR"]:
            nt.nodes.remove(n)
        a = nt.nodes.new("ShaderNodeVertexColor")
        a.layer_name = "Col"
        a.location = (-300, 300)
        nt.links.new(a.outputs["Color"], bsdf.inputs["Base Color"])
    if alpha < 1 or transmission:
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    m.diffuse_color = (*rgb, alpha)
    # glass is seen from both sides; everything else is a closed skin
    m.use_backface_culling = alpha == 1 and not transmission
    MATS[name] = m
    return m


def hexc(h):
    """sRGB hex → linear triple."""

    def lin(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (lin((h >> 16) & 255), lin((h >> 8) & 255), lin(h & 255))


# ---------------------------------------------------------------- the builder
def sides(r, n):
    """How many sides a round bar gets: a thin one reads as round with few, whatever it was asked for."""
    r = max(r) if isinstance(r, (list, tuple)) else r
    return min(n, 5 if r < 0.012 else 6 if r < 0.03 else 8 if r < 0.06 else 10 if r < 0.1 else n)


class Mesh:
    """Collects closed skins in model space; `obj()` makes a Blender object of them."""

    def __init__(self):
        self.v = []
        self.f = []
        self.fm = []
        self.mats = []
        self.cur = 0
        # face → its corners' uv, for the few faces that show a picture of their own (a wheel's hub)
        self.uv = {}

    def use(self, m):
        if m not in self.mats:
            self.mats.append(m)
        self.cur = self.mats.index(m)
        return self

    def add(self, verts, faces, mat_of=None, uv=None):
        o = len(self.v)
        self.v.extend(verts)
        for i, f in enumerate(faces):
            if uv is not None:
                self.uv[len(self.f)] = list(uv[i])
            self.f.append(tuple(o + k for k in f))
            self.fm.append(self.cur if mat_of is None else mat_of[i])

    def loft(self, rings, capA=True, capB=True, closed=True, flat=False):
        """Rings of the same count, joined by quads. Caps are fans about each end's middle — or, `flat`, one face each: a
        section that is hollow (a walk with its wall) has its middle outside itself."""
        n = len(rings[0])
        verts = [p for r in rings for p in r]
        faces = []
        m = n if closed else n - 1
        for i in range(len(rings) - 1):
            a, b = i * n, (i + 1) * n
            for j in range(m):
                k = (j + 1) % n
                faces.append((a + j, a + k, b + k, b + j))
        for cap, base, flip in ((capA, 0, True), (capB, (len(rings) - 1) * n, False)):
            if not cap:
                continue
            if flat:
                faces.append(tuple(base + j for j in (reversed(range(n)) if flip else range(n))))
                continue
            r = rings[0] if flip else rings[-1]
            c = tuple(sum(p[i] for p in r) / n for i in range(3))
            ci = len(verts)
            verts.append(c)
            for j in range(m):
                k = (j + 1) % n
                faces.append((ci, base + k, base + j) if flip else (ci, base + j, base + k))
        self.add(verts, faces)

    def spin(self, c, axis, prof, n=24, capA=True, capB=True):
        """A profile [(along, radius)] turned about `axis` through c."""
        a = vunit(axis)
        u, w = frame(a)
        rings = []
        for d, r in prof:
            o = vadd(c, vmul(a, d))
            rings.append(
                [vadd(o, vadd(vmul(u, r * math.cos(t)), vmul(w, r * math.sin(t)))) for t in ang(n)]
            )
        self.loft(rings, capA, capB)

    def hoop(self, c, axis, prof, n=24, t=0.02):
        """A band round something, or a short pipe one looks into: a profile as `spin` has it, and `t` inside it its other side. (A
        band without one has no back: one sees through it where it stands off what it lies round.)"""
        back = [(d, r - t) for d, r in reversed(prof)]
        self.spin(c, axis, list(prof) + back + [prof[0]], n, False, False)

    def tube(self, p0, p1, r0, r1=None, n=12, caps=True):
        r1 = r0 if r1 is None else r1
        n = sides(max(r0, r1), n)
        d = vsub(p1, p0)
        self.spin(p0, d, [(0, r0), (vlen(d), r1)], n, caps, caps)

    def path(self, pts, r, n=10):
        """A round bar along a broken line, with a ring at every corner. Each ring is turned as the one before it was, or a line that
        doubles back (a hose in its bights) is wrung inside out between two of them."""
        rings = []
        n = sides(r, n)
        last = None
        for i, p in enumerate(pts):
            # (the way half between the two lengths that meet here, however long each is: square to both, or one of them is inside out)
            d = (0.0, 0.0, 0.0)
            for a, b in ((i - 1, i), (i, i + 1)):
                if a >= 0 and b < len(pts) and vlen(vsub(pts[b], pts[a])) > 1e-9:
                    d = vadd(d, vunit(vsub(pts[b], pts[a])))
            d = vunit(d)
            u, w = frame(d)
            if last is not None:
                v = vsub(last, vmul(d, vdot(last, d)))
                if vlen(v) > 0.2:
                    u = vunit(v)
                    w = vcross(d, u)
            last = u
            rr = r[i] if isinstance(r, (list, tuple)) else r
            rings.append([vadd(p, vadd(vmul(u, rr * math.cos(t)), vmul(w, rr * math.sin(t)))) for t in ang(n)])
        self.loft(rings)

    def ball(self, c, rx, ry, rz, n=14):
        rings = []
        m = max(4, n // 2)
        for i in range(1, m):
            t = math.pi * i / m
            rings.append(
                [
                    (c[0] + rx * math.cos(t), c[1] + ry * math.sin(t) * math.cos(a), c[2] + rz * math.sin(t) * math.sin(a))
                    for a in ang(n)
                ]
            )
        self.loft(rings)

    def box(self, c, hx, hy, hz):
        self.plate(
            [
                (c[0] - hx, c[1] - hy, c[2] - hz),
                (c[0] + hx, c[1] - hy, c[2] - hz),
                (c[0] + hx, c[1] + hy, c[2] - hz),
                (c[0] - hx, c[1] + hy, c[2] - hz),
            ],
            (0, 0, 2 * hz),
        )

    def plate(self, poly, thick):
        """A flat outline pushed through `thick` (a vector)."""
        n = len(poly)
        verts = list(poly) + [vadd(p, thick) for p in poly]
        faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
        for j in range(n):
            k = (j + 1) % n
            faces.append((j, n + j, n + k, k))
        self.add(verts, faces)

    def mirror(self, fn):
        """fn(sign, side) for starboard (+1, 'R') and port (-1, 'L'); the port's is mirrored in z."""
        for sgn, side in ((1, "R"), (-1, "L")):
            v0, f0 = len(self.v), len(self.f)
            fn(sgn, side)
            if sgn < 0:
                for i in range(v0, len(self.v)):
                    p = self.v[i]
                    self.v[i] = (p[0], p[1], -p[2])
                for i in range(f0, len(self.f)):
                    self.f[i] = tuple(reversed(self.f[i]))
                    if i in self.uv:
                        self.uv[i].reverse()

    def flip(self):
        """Mirror everything made so far to the port side."""
        self.v = [(p[0], p[1], -p[2]) for p in self.v]
        self.f = [tuple(reversed(f)) for f in self.f]
        for q in self.uv.values():
            q.reverse()
        return self

    def turn(self, pivot, axis, deg, v0=0):
        """Turn the points made since v0 about `axis` through `pivot`."""
        a = vunit(axis)
        c, s = math.cos(deg * DEG), math.sin(deg * DEG)
        for i in range(v0, len(self.v)):
            p = vsub(self.v[i], pivot)
            q = vadd(vadd(vmul(p, c), vmul(vcross(a, p), s)), vmul(a, vdot(a, p) * (1 - c)))
            self.v[i] = vadd(q, pivot)
        return self

    def move(self, d, v0=0):
        for i in range(v0, len(self.v)):
            self.v[i] = vadd(self.v[i], d)
        return self

    def take(self, other):
        """Everything of another mesh, with its materials."""
        o = len(self.v)
        for x in other.mats:
            if x not in self.mats:
                self.mats.append(x)
        for i, q in other.uv.items():
            self.uv[len(self.f) + i] = list(q)
        self.v += other.v
        self.f += [tuple(o + i for i in f) for f in other.f]
        self.fm += [self.mats.index(other.mats[i]) for i in other.fm]
        return self

    def obj(self, name, pivot=(0, 0, 0), axis=None, parent=None, sharp=38, merge=1e-5, recalc=True):
        """A Blender object: its origin on the pivot, smooth with creases, in the model's collection."""
        me = bpy.data.meshes.new(name)
        me.from_pydata([to_b(vsub(p, pivot)) for p in self.v], [], self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", self.fm)
        me.update()
        if self.uv:
            layer = me.uv_layers.new(name="UVMap")
            for fi, q in self.uv.items():
                for li, t in zip(me.polygons[fi].loop_indices, q):
                    layer.data[li].uv = t
        bm = bmesh.new()
        bm.from_mesh(me)
        if merge:
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge)
            bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
        if recalc:
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            outward(bm)
        bm.to_mesh(me)
        bm.free()
        finish(me, sharp)
        ob = bpy.data.objects.new(name, me)
        coll(COLL).objects.link(ob)
        place(ob, pivot, axis, parent)
        return ob


def outward(bm):
    """Blender guesses which side of a skin is its outside, and is wrong now and then (a rotor's blades): a closed skin whose volume
    comes out negative is turned. Where more than two faces meet — a blade and its painted tip — one skin ends and the next begins."""
    seen = set()
    for first in bm.faces:
        if first in seen:
            continue
        seen.add(first)
        todo, skin, shut = [first], [], True
        while todo:
            f = todo.pop()
            skin.append(f)
            for e in f.edges:
                shut = shut and len(e.link_faces) > 1
                for g in e.link_faces if len(e.link_faces) == 2 else ():
                    if g not in seen:
                        seen.add(g)
                        todo.append(g)
        if not shut:
            continue
        o = sum((f.calc_center_median() for f in skin), Vector()) / len(skin)
        vol = 0.0
        for f in skin:
            p = [v.co - o for v in f.verts]
            vol += sum(p[0].dot(p[i].cross(p[i + 1])) for i in range(1, len(p) - 1))
        if vol < 0:
            bmesh.ops.reverse_faces(bm, faces=skin)


def ang(n):
    return [2 * math.pi * i / n for i in range(n)]


SIDES = ((1, "R"), (-1, "L"))


def PZ(p, sgn):
    """A starboard point as it is on this side."""
    return (p[0], p[1], p[2] * sgn)


def AX(a, sgn):
    """A starboard axis as it is on this side: the same angle then turns both sides alike."""
    return (a[0] * sgn, a[1] * sgn, a[2])


def sided(name, sgn, fn, pivot=(0, 0, 0), axis=None, parent=None, **kw):
    """An object of one side: fn(mesh) builds the starboard one, the port one is its mirror."""
    m = Mesh()
    fn(m)
    if sgn < 0:
        m.flip()
    return m.obj(name, PZ(pivot, sgn), AX(axis, sgn) if axis else None, parent, **kw)


def finish(me, sharp=38):
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    try:
        me.set_sharp_from_angle(angle=sharp * DEG)
    except Exception:
        pass
    me.update()


def place(ob, pivot=(0, 0, 0), axis=None, parent=None):
    """Origin on the pivot (model space), `axis` (model space) kept as a property the game reads."""
    ob["pivot"] = [float(v) for v in pivot]
    if parent is not None:
        ob.parent = parent
        pp = parent["pivot"]
        ob.location = to_b(vsub(pivot, pp))
    else:
        ob.location = to_b(pivot)
    if axis is not None:
        ob["axis"] = [float(v) for v in vunit(axis)]


def hard(name, at, parent=None, roll=0.0):
    """A hard point: a place with no shape of its own, where the game hangs a store (see ordnance.py). The store's
    own hanging point comes to `at`; `roll` turns it about its length (a wingtip's rail holds from the side)."""
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = 0.2
    coll(COLL).objects.link(ob)
    place(ob, at, None, parent)
    ob["hard"] = True
    ob["roll"] = float(roll)
    return ob


def coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c


def clear(names=None):
    """Remove the model's objects (all, or those whose names begin with one of `names`)."""
    c = coll(COLL)
    for ob in list(c.objects):
        if names is None or any(ob.name.startswith(n) for n in names):
            me = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
                bpy.data.meshes.remove(me)


def paint(ob, fn):
    """Colors per corner from fn(p, n) → linear (r, g, b), p and n in model space."""
    me = ob.data
    pv = ob.get("pivot", [0, 0, 0])
    if "Col" in me.color_attributes:
        me.color_attributes.remove(me.color_attributes["Col"])
    ca = me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    nrm = me.corner_normals
    cols = []
    for li, loop in enumerate(me.loops):
        v = me.vertices[loop.vertex_index].co
        n = nrm[li].vector
        c = fn((v[0] + pv[0], v[2] + pv[1], -v[1] + pv[2]), (n[0], n[2], -n[1]))
        cols.extend((c[0], c[1], c[2], 1))
    ca.data.foreach_set("color", cols)
    me.color_attributes.render_color_index = me.color_attributes.find("Col")
    me.color_attributes.active_color = ca


def boolean(ob, cutter, op="DIFFERENCE", solver="EXACT"):
    """Apply a boolean with `cutter` to `ob`; the cutter is removed."""
    md = ob.modifiers.new("bool", "BOOLEAN")
    md.operation = op
    md.object = cutter
    try:
        md.solver = solver
    except Exception:
        pass
    try:
        md.material_mode = "TRANSFER"
    except Exception:
        pass
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    old = ob.data
    ob.modifiers.remove(md)
    ob.data = me
    bpy.data.meshes.remove(old)
    cme = cutter.data
    bpy.data.objects.remove(cutter, do_unlink=True)
    bpy.data.meshes.remove(cme)
    return ob


def bevel(ob, width=0.006, angle=40):
    """Chamfer the object's sharp edges: no edge of a real thing is a knife's."""
    md = ob.modifiers.new("bevel", "BEVEL")
    md.width = width
    md.segments = 1
    md.limit_method = "ANGLE"
    md.angle_limit = angle * DEG
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    old = ob.data
    ob.modifiers.remove(md)
    ob.data = me
    bpy.data.meshes.remove(old)
    me.name = ob.name
    finish(me)
    return ob


def tris(obs=None):
    n = 0
    for ob in obs or coll(COLL).objects:
        if ob.type == "MESH":
            n += sum(len(p.vertices) - 2 for p in ob.data.polygons)
    return n


# ---------------------------------------------------------------- the stage: light, ground, pictures
def stage():
    sc = bpy.context.scene
    for name in ("Cube", "Light", "Camera"):
        ob = bpy.data.objects.get(name)
        if ob and ob.users_collection and ob.users_collection[0].name == "Collection":
            bpy.data.objects.remove(ob, do_unlink=True)
    c = coll(STAGE)
    if "Sun" not in bpy.data.objects:
        sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
        sun.data.energy = 4.5
        sun.data.angle = 2 * DEG
        sun.rotation_euler = (52 * DEG, 0, 35 * DEG)
        c.objects.link(sun)
    if "Ground" not in bpy.data.objects:
        me = bpy.data.meshes.new("Ground")
        me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
        g = bpy.data.objects.new("Ground", me)
        me.materials.append(mat("stage_ground", 0x4A4D50, 0.9))
        c.objects.link(g)
    # the ground every model stands on but the ship, which has the sea (ship.py)
    bpy.data.objects["Ground"].hide_render = bpy.data.objects["Ground"].hide_viewport = False
    for ob in bpy.data.objects:
        if ob.name.startswith("Sea"):
            ob.hide_render = ob.hide_viewport = True
    if "ShotCam" not in bpy.data.objects:
        cam = bpy.data.objects.new("ShotCam", bpy.data.cameras.new("ShotCam"))
        cam.data.lens = 70
        cam.data.clip_end = 500
        c.objects.link(cam)
    sc.camera = bpy.data.objects["ShotCam"]
    w = sc.world or bpy.data.worlds.new("World")
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next((n for n in w.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs[0].default_value = (0.62, 0.72, 0.86, 1)
        bg.inputs[1].default_value = 0.9
    sc.render.resolution_x, sc.render.resolution_y = 1400, 800
    sc.render.image_settings.file_format = "PNG"
    sc.unit_settings.system = "METRIC"


def view(az=35, el=18, dist=20, target=(0, 2.2, 0), wire=True):
    """Turn the open 3D viewport (for a screenshot with the mesh's lines)."""
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            sp = area.spaces[0]
            r = sp.region_3d
            a, e = az * DEG, el * DEG
            d = Vector(to_b((math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e))))
            r.view_perspective = "PERSP"
            r.view_location = Vector(to_b(target))
            r.view_rotation = (-d).to_track_quat("-Z", "Y")
            r.view_distance = dist
            sp.overlay.show_wireframes = wire
            sp.overlay.wireframe_threshold = 1.0
            sp.shading.type = "SOLID"
            return area
    return None


def wire(path, **kw):
    """A picture of the viewport itself, the mesh's lines drawn over the solid."""
    area = view(**kw)
    sc = bpy.context.scene
    sc.render.filepath = path
    region = next(r for r in area.regions if r.type == "WINDOW")
    with bpy.context.temp_override(area=area, region=region):
        bpy.ops.render.opengl(write_still=True, view_context=True)
    return path


def shot(path, az=35, el=18, dist=30, target=(0, 2.2, 0), lens=70, ortho=None, size=None):
    """A picture: the camera `dist` away, `az` degrees round from the nose toward starboard, `el` up."""
    sc = bpy.context.scene
    cam = bpy.data.objects["ShotCam"]
    cam.data.lens = lens
    if ortho:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = ortho
    else:
        cam.data.type = "PERSP"
    if size:
        sc.render.resolution_x, sc.render.resolution_y = size
    a, e = az * DEG, el * DEG
    t = Vector(to_b(target))
    d = Vector(to_b((math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e))))
    cam.location = t + d * dist
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path


# ---------------------------------------------------------------- things many models have
def picture_material(name, img, rough=0.5, metal=0.0):
    """A material whose color is a picture."""
    m = mat(name, 0xFFFFFF, rough, metal)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    for n in [n for n in nt.nodes if n.type == "TEX_IMAGE"]:
        nt.nodes.remove(n)
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = img
    t.location = (-400, 300)
    nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    return m


def hub_material():
    """A wheel's face as a picture and not as shapes: the rim's lip, the dish, eight bolts round the cap, the
    valve. One small picture for every wheel of a model."""
    if "hub" in MATS and MATS["hub"].name in bpy.data.materials:
        return MATS["hub"]
    n = 256
    gy, gx = np.mgrid[0:n, 0:n].astype(np.float32)
    dx, dy = (gx + 0.5) / n * 2 - 1, (gy + 0.5) / n * 2 - 1
    r = np.hypot(dx, dy)
    k = np.ones((n, n), np.float32)
    # the lip catches the light, the dish's wall under it is in shadow, the dish darkens toward the cap
    k += 0.06 * sm(0.9, 0.95, r)
    k -= 0.4 * sm(0.78, 0.86, r) * sm(0.93, 0.88, r)
    k -= 0.1 * sm(0.75, 0.3, r)
    col = srgb(0xD9DAD6)[None, None, :] * k[..., None]

    def spot(cx, cy, rad, color, edge=0.35):
        d = np.hypot(dx - cx, dy - cy)
        body = sm(rad, rad - 0.012, d)
        ring = sm(rad + 0.02, rad, d) * (1 - sm(rad - 0.012, rad - 0.03, d))
        col[:] = col + (srgb(color)[None, None, :] - col) * body[..., None]
        col[:] = col * (1 - edge * ring)[..., None]

    spot(0, 0, 0.27, 0xA9ACAD, 0.5)
    spot(0, 0, 0.1, 0x7C8083, 0.4)
    for i in range(8):
        a = i * math.pi / 4 + 0.2
        spot(0.52 * math.cos(a), 0.52 * math.sin(a), 0.065, 0x8A8E90, 0.55)
        spot(0.52 * math.cos(a), 0.52 * math.sin(a), 0.03, 0x5F6366, 0.3)
    spot(0.74, 0, 0.03, 0x2A2C2E, 0.2)
    return picture_material("hub", image(COLL + "_hub", col), 0.4)


def wheel(m, c, r, w, n=28):
    """A wheel whose axle lies along z, c its middle. The tire is a shape, of no more sides than read as round;
    the hub is a plain drum whose two faces show `hub_material`'s picture, so the bolts, the cap and the valve
    cost no triangles."""
    m.use(mat("rubber", 0x17181A, 0.9))
    h = w / 2
    n = min(n, 20)
    m.spin(
        (c[0], c[1], c[2] - h),
        (0, 0, 1),
        [(0, r * 0.56), (w * 0.06, r * 0.9), (w * 0.28, r), (w * 0.72, r), (w * 0.94, r * 0.9), (w, r * 0.56)],
        n,
        capA=False,
        capB=False,
    )
    # the hub: [(along the axle from the middle, share of the face's radius)] from one face's dish to the other's;
    # each face is closed by a fan to its middle
    m.use(hub_material())
    rf, hf, k = r * 0.6, h - 0.008, 14
    prof = [(hf - 0.012, 0.86), (hf, 1.0), (-hf, 1.0), (-hf + 0.012, 0.86)]
    verts, uvs = [], []
    for d, q in prof:
        for t in ang(k):
            verts.append((c[0] + rf * q * math.cos(t), c[1] + rf * q * math.sin(t), c[2] + d))
            uvs.append((0.5 + 0.49 * q * math.cos(t), 0.5 + 0.49 * q * math.sin(t)))
    faces = []
    for i in range(len(prof) - 1):
        for j in range(k):
            j2 = (j + 1) % k
            faces.append((i * k + j2, i * k + j, (i + 1) * k + j, (i + 1) * k + j2))
    # the two middles
    for i, d in ((0, prof[0][0]), (len(prof) - 1, prof[-1][0])):
        verts.append((c[0], c[1], c[2] + d))
        uvs.append((0.5, 0.5))
        for j in range(k):
            j2 = (j + 1) % k
            faces.append((len(verts) - 1, i * k + j, i * k + j2) if i == 0 else (len(verts) - 1, i * k + j2, i * k + j))
    m.add(verts, faces, uv=[[uvs[v] for v in f] for f in faces])


# ---------------------------------------------------------------- a fuselage: sections as unions of shapes
# A section is a list of rounded boxes (cy, cz, half width, up, down, how square above, below); one that stands
# off the middle is there on both sides. Their smooth union is the skin's section; the same number of points
# on every one, closer where it bends, makes the rings a skin is lofted through.
def sup(Y, Z, p):
    cy, cz, a, bu, bd, nu, nd = p[:7]
    dy, dz = Y - cy, Z - cz
    if len(p) > 7 and p[7]:
        # an eighth number leans the shape: degrees its top stands outboard of its foot
        c, s = math.cos(p[7] * DEG), math.sin(p[7] * DEG)
        dy, dz = dy * c + dz * s, dz * c - dy * s
    up = dy >= 0
    b = np.where(up, bu, bd)
    n = np.where(up, nu, nd)
    g = (np.abs(dz / a) ** n + (np.abs(dy) / b) ** n) ** (1 / n)
    return (1 - g) * min(a, 0.5 * (bu + bd))


def field(Y, Z, pr, fs=0.035):
    """> 0 inside the section; the union is smooth over about `fs` meters."""
    ds = []
    for p in pr:
        if p[2] < 0.01:
            continue
        ds.append(sup(Y, Z, p))
        if p[1] > 0:
            ds.append(sup(Y, -Z, p))
    d = np.stack(ds)
    m = d.max(axis=0)
    return m + fs * np.log(np.exp((d - m) / fs).sum(axis=0))


NTH = 1601
_u = np.linspace(-1, 1, NTH)
TH = math.pi / 2 + (math.pi / 2) * (0.15 * _u + 0.85 * _u**3)


def outline_of(pr, oy, nr=420):
    """The starboard half of a section made of the shapes `pr`, densely: [(y, z)] from the top's middle to the
    bottom's, found along rays from (oy, 0)."""
    def reach(p):
        if len(p) > 7 and p[7]:
            r = max(p[2], p[3], p[4])
            return math.hypot(abs(p[1]) + r, abs(p[0] - oy) + r)
        return math.hypot(abs(p[1]) + p[2], max(abs(p[0] + p[3] - oy), abs(p[0] - p[4] - oy)))

    rmax = 1.15 * max(reach(p) for p in pr if p[2] >= 0.01)
    r = np.linspace(0, rmax, nr)
    cy, cz = np.cos(TH)[:, None], np.sin(TH)[:, None]
    ins = field(oy + cy * r, cz * r, pr) >= 0
    assert ins[:, 0].all(), "the rays' origin is outside the section"
    idx = nr - 1 - np.argmax(ins[:, ::-1], axis=1)
    lo, hi = r[idx], r[np.minimum(idx + 1, nr - 1)]
    cy, cz = cy[:, 0], cz[:, 0]
    for _ in range(22):
        mid = (lo + hi) / 2
        inside = field(oy + cy * mid, cz * mid, pr) >= 0
        lo = np.where(inside, mid, lo)
        hi = np.where(inside, hi, mid)
    return np.stack([oy + cy * lo, cz * lo], axis=1)


def resample(pts, k, wc=0.3):
    """k + 1 points along a line, closer where it bends (`wc` meters of length a radian)."""
    seg = np.diff(pts, axis=0)
    ln = np.hypot(seg[:, 0], seg[:, 1])
    keep = np.concatenate([[True], ln > 1e-7])
    pts = pts[keep]
    seg = np.diff(pts, axis=0)
    ln = np.hypot(seg[:, 0], seg[:, 1])
    da = np.abs(np.diff(np.unwrap(np.arctan2(seg[:, 1], seg[:, 0]))))
    # the turning, smoothed over a few centimeters, so that a corner's weight does not flicker station to station
    w = ln.copy()
    w[:-1] += wc * da / 2
    w[1:] += wc * da / 2
    cum = np.concatenate([[0], np.cumsum(w)])
    true = np.concatenate([[0], np.cumsum(ln)])
    # where the k + 1 points lie, as shares of the line's true length
    return pts, true / true[-1], np.interp(np.linspace(0, cum[-1], k + 1), cum, true / true[-1])


def along(pts, true, u):
    return np.stack([np.interp(u, true, pts[:, 0]), np.interp(u, true, pts[:, 1])], axis=1)


def calm(U, sigma=1.6):
    """Smooth each point's share from station to station: the skin stays where it is, its lines stop wandering."""
    n = len(U)
    out = np.empty_like(U)
    for i in range(n):
        w = np.exp(-0.5 * ((np.arange(n) - i) / sigma) ** 2)
        out[i] = (U * w[:, None]).sum(axis=0) / w.sum()
    return out



def hull(ss, prims, origin, ku=24, kl=22, sigma=1.6):
    """The rings of a fuselage at the stations `ss`: `prims(s)` the section's shapes, `origin(s)` a height
    inside it. ku points over the top, kl under; each ring runs from the top's middle down starboard and back
    up the port side."""
    mid = NTH // 2
    arcs = []
    for s in ss:
        o = outline_of(prims(s), origin(s))
        arcs.append((resample(o[: mid + 1], ku), resample(o[mid:], kl)))
    rings = []
    U = [calm(np.array([a[part][2] for a in arcs]), sigma) for part in (0, 1)]
    for i, (s, a) in enumerate(zip(ss, arcs)):
        half = np.vstack([along(a[0][0], a[0][1], U[0][i]), along(a[1][0], a[1][1], U[1][i])[1:]])
        half[0, 1] = half[-1, 1] = 0
        st = [(X(s), float(y), float(z)) for y, z in half]
        rings.append(st + [(p[0], p[1], -p[2]) for p in reversed(st[1:-1])])
    return rings


# ---------------------------------------------------------------- wings: true sections, cut along the chord
def af(u):
    """Half the thickness of the section at chord share u, for a section 1 thick (NACA four digits, closed)."""
    u = min(max(u, 0.0), 1.0)
    return 5 * (0.2969 * math.sqrt(u) - 0.1260 * u - 0.3516 * u**2 + 0.2843 * u**3 - 0.1036 * u**4)


def onchord(st, u, h=0.0):
    """A point of a section: chord share u, h = 1 on the upper skin, -1 on the lower, 0 on the chord."""
    c = st["chord"]
    k = h * (c * st["t"] * af(u) + 0.004 * u)
    le, up = st["le"], st["up"]
    # `drop`: how far the trailing edge lies under the leading edge (a wing set at an angle)
    return (le[0] - c * u + up[0] * k, le[1] + up[1] * k - st.get("drop", 0.0) * u, le[2] + up[2] * k)


def between(a, b, f):
    drop = a.get("drop", 0.0) + (b.get("drop", 0.0) - a.get("drop", 0.0)) * f
    return dict(le=vmix(a["le"], b["le"], f), chord=a["chord"] + (b["chord"] - a["chord"]) * f, t=a["t"] + (b["t"] - a["t"]) * f, up=a["up"], drop=drop)


def hinge(a, b, u):
    return vunit(vsub(onchord(b, u), onchord(a, u)))


def wsect(st, u0, u1, n, nose=False):
    """One section's ring over the chord shares u0…u1. `nose`: a round front about u0, for what turns there."""
    us = [u1 * (i / n) ** 2 for i in range(n + 1)] if u0 == 0 else [u0 + (u1 - u0) * i / n for i in range(n + 1)]
    top = [onchord(st, u, 1) for u in us]
    bot = [onchord(st, u, -1) for u in us]
    if u0 == 0:
        return top + bot[:0:-1]
    ring = top + bot[::-1]
    if nose:
        c = onchord(st, u0)
        r = vlen(vsub(top[0], c))
        for a in (-54, -18, 18, 54):
            ring.append(vadd(c, vadd((r * math.cos(a * DEG), 0, 0), vmul(st["up"], r * math.sin(a * DEG)))))
    return ring


def panel(m, sts, u0, u1, n=8, nose=False):
    m.loft([wsect(st, u0, u1, n, nose) for st in sts])


UP = (0, 1, 0)


# ---------------------------------------------------------------- what a model says about itself
# its own files set these anew; the functions below read them when they run
STAGES = []
# degrees by the kind of part (its name without the side) or by a part's whole name — meters for a part that
# slides (`ob["slide"]`); "rest" is how the file is kept
POSES = {"rest": {}}
# pose → the parts not shown in it
HIDDEN = {}
# parts that must not shade what is under them: glass, decals
GHOSTS = ()
# parts the baked shadows leave alone
UNSHADED = ()
# whatever else a model wants the game to read from the file, as the scene's own properties
EXTRA = {}
# parts the showroom can hide; material → { name: sRGB hex } the game may paint it in
SHOW = ()
TINTS = {}
# name → { hard point: the store that hangs there } — the stores are parts of ordnance.py's file
LOADOUTS = {}
POSED = "rest"


def kind_of(name):
    return name[:-1] if name[-1] in "LR" else name


def pose(name):
    """Turn every part as the pose says, about its own axis (kept on it in model space)."""
    global POSED
    P = POSES[name]
    off = HIDDEN.get(name, ())
    for ob in coll(COLL).objects:
        if "axis" in ob:
            a = ob["axis"]
            v = P.get(ob.name, P.get(kind_of(ob.name), 0))
            if ob.get("slide"):
                # a part that slides: the pose's number is meters along its axis
                pv, up = ob["pivot"], ob.parent["pivot"] if ob.parent else (0, 0, 0)
                ob.location = to_b(vadd(vsub(pv, up), vmul(a, v)))
            else:
                ob.rotation_mode = "AXIS_ANGLE"
                ob.rotation_axis_angle = (v * DEG, a[0], -a[2], a[1])
        ob.hide_render = ob.hide_viewport = ob.name in off
    POSED = name


def join(name="body"):
    """Everything fixed (`<name>.*`) becomes the one object `<name>`."""
    c = coll(COLL)
    body = bpy.data.objects[name]
    rest = [ob for ob in c.objects if ob.name.startswith(name + ".")]
    if rest:
        for ob in bpy.context.view_layer.objects:
            ob.select_set(False)
        with bpy.context.temp_override(active_object=body, selected_editable_objects=[body] + rest, selected_objects=[body] + rest):
            bpy.ops.object.join()
    place(body)
    # joined to a mesh that had no uv of its own, the others' layer comes over as nobody's to render with: a
    # wheel's picture was then one plain color
    for layer in list(body.data.uv_layers)[:1]:
        layer.active_render = True
        body.data.uv_layers.active = layer
    # a mesh is called as its part is: the names reach the file
    for me in [m for m in bpy.data.meshes if m.users == 0]:
        bpy.data.meshes.remove(me)
    body.data.name = name
    return body


def reset():
    """A clean file for this model: nothing of any model is left in it."""
    for name in MODELS:
        c = bpy.data.collections.get(name)
        if not c:
            continue
        for ob in list(c.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(c)
    for _ in range(3):
        bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    MATS.clear()


def save():
    """The Blender source and the game's file. The file is written at rest: the game turns the parts."""
    blend = os.path.join(REPO, "assets", "src", COLL + ".blend")
    glb = os.path.join(REPO, "assets", "models", COLL + ".glb")
    os.makedirs(os.path.dirname(blend), exist_ok=True)
    os.makedirs(os.path.dirname(glb), exist_ok=True)
    was = POSED
    pose("rest")
    for ob in coll(COLL).objects:
        ob.hide_render = ob.hide_viewport = False
    # what the game has to know travels in the file, as the scene's own properties
    sc = bpy.context.scene
    # (nothing of the model built before this one in the same Blender: a port once said it had a ship's waterline)
    for k in list(sc.keys()):
        del sc[k]
    sc["poses"] = {k: v for k, v in POSES.items() if k != "rest"}
    sc["hidden"] = {k: list(v) for k, v in HIDDEN.items()}
    sc["show"] = list(SHOW)
    sc["tints"] = {m: {k: "%06x" % v for k, v in t.items()} for m, t in TINTS.items()}
    sc["hard"] = sorted(ob.name for ob in coll(COLL).objects if ob.get("hard"))
    sc["loadouts"] = {k: dict(v) for k, v in LOADOUTS.items()}
    for k, v in EXTRA.items():
        sc[k] = v
    for ob in bpy.context.view_layer.objects:
        ob.select_set(ob.name in coll(COLL).objects)
    import logging

    logging.disable(logging.WARNING)
    skin_plain(True)
    bpy.ops.export_scene.gltf(
        filepath=glb,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_extras=True,
        export_vertex_color="ACTIVE",
        export_image_format="JPEG",
        export_jpeg_quality=90,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )
    skin_plain(False)
    logging.disable(logging.NOTSET)
    pose(was)
    bpy.ops.wm.save_as_mainfile(filepath=blend)
    return {"blend": os.path.getsize(blend), "glb": os.path.getsize(glb), "tris": tris()}


def shade(samples=64, keep=0.8, tint=False):
    """Ambient shadows baked into every corner's color. With `tint` the colors a part already has are kept and
    darkened; without it they are replaced (the skin's picture gives the color then)."""
    sc = bpy.context.scene
    obs = [ob for ob in coll(COLL).objects if ob.type == "MESH"]
    was_pose = POSED
    pose("rest")
    for ob in obs:
        ob.hide_render = False
    ground = bpy.data.objects.get("Ground")
    ghosts = [bpy.data.objects[n] for n in GHOSTS if n in bpy.data.objects]
    was = (sc.render.engine, ground.hide_render if ground else None)
    if ground:
        ground.hide_render = True
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    # (objects made a moment ago are nobody's to select before this)
    bpy.context.view_layer.update()
    old = {}
    for ob in obs:
        me = ob.data
        if "Col" in me.color_attributes:
            if tint:
                a = np.empty(len(me.loops) * 4, np.float32)
                me.color_attributes["Col"].data.foreach_get("color", a)
                old[ob.name] = a.reshape(-1, 4).copy()
            me.color_attributes.remove(me.color_attributes["Col"])
        ca = me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
        me.color_attributes.active_color = ca
        me.color_attributes.render_color_index = me.color_attributes.find("Col")
    for ob in obs:
        # a plate of letters lies a few millimeters off the skin and the bake found it in the skin's shadow
        # (nearly black letters); so does whatever a model says to leave as it is (`UNSHADED`: a deck of long
        # thin faces, on which a shadow kept in the corners is only blotches)
        if "words" in ob or ob.name in UNSHADED:
            ca = ob.data.color_attributes["Col"]
            a = np.ones(len(ca.data) * 4, np.float32).reshape(-1, 4)
            if ob.name in old:
                a[:, :3] = old[ob.name][:, :3]
            ca.data.foreach_set("color", a.ravel())
            ob.data.update()
            continue
        for o in bpy.context.view_layer.objects:
            o.select_set(o is ob)
        bpy.context.view_layer.objects.active = ob
        for g in ghosts:
            g.hide_render = ob is not g
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        me = ob.data
        ca = me.color_attributes["Col"]
        a = np.empty(len(ca.data) * 4, np.float32)
        ca.data.foreach_get("color", a)
        a = a.reshape(-1, 4)
        a[:, :3] = 1 - keep * (1 - np.clip(a[:, :3], 0, 1))
        if ob.name in old:
            a[:, :3] *= old[ob.name][:, :3]
        ca.data.foreach_set("color", a.ravel())
        me.update()
    sc.render.engine = was[0]
    for g in ghosts:
        g.hide_render = False
    if ground:
        ground.hide_render = was[1]
    pose(was_pose)


# ---------------------------------------------------------------- a skin's picture: three views in one atlas
# The top (rows ROW_TOP…), the bottom (ROW_BOT…) and the side (ROW_SIDE…) at KX px a meter, all with the station
# along u — so a frame's line runs through them all. Both sides of the model share the same texels, and a face
# takes the view its normal looks into. A model may set the numbers anew.
TEX = 2048
KX = 110.0
ROW_TOP, ROW_BOT, ROW_SIDE = 0, 760, 1520
KY = 104.0
Y_TOP = 5.0


def t_top(s, z):
    return (s * KX, ROW_TOP + z * KX)


def t_bot(s, z):
    return (s * KX, ROW_BOT + z * KX)


def t_side(s, y):
    return (s * KX, ROW_SIDE + (Y_TOP - y) * KY)


def uv_of(p, n):
    """Where a face's corner lies in the atlas: p and n in model space."""
    s = L / 2 - p[0]
    if abs(n[1]) >= 0.6:
        row = (ROW_TOP if n[1] > 0 else ROW_BOT) + abs(p[2]) * KX
    else:
        row = ROW_SIDE + (Y_TOP - p[1]) * KY
    return (s * KX / TEX, 1 - row / TEX)


def unwrap(ob, name="paint"):
    me = ob.data
    slots = [i for i, m in enumerate(me.materials) if m and m.name == name]
    if not slots:
        return 0
    pv = ob.get("pivot", [0, 0, 0])
    uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
    n = 0
    for poly in me.polygons:
        if poly.material_index not in slots:
            continue
        nb = poly.normal
        nm = (nb[0], nb[2], -nb[1])
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = uv_of((v[0] + pv[0], v[2] + pv[1], -v[1] + pv[2]), nm)
        n += 1
    return n


# ---------------------------------------------------------------- drawing
def seg(mask, p0, p1, w=1.25, a=1.0):
    """A line between two pixel points, laid into a mask."""
    (x0, y0), (x1, y1) = p0, p1
    pad = int(w) + 2
    xa, xb = int(max(0, min(x0, x1) - pad)), int(min(mask.shape[1], max(x0, x1) + pad + 1))
    ya, yb = int(max(0, min(y0, y1) - pad)), int(min(mask.shape[0], max(y0, y1) + pad + 1))
    if xa >= xb or ya >= yb:
        return
    gx, gy = np.meshgrid(np.arange(xa, xb, dtype=np.float32), np.arange(ya, yb, dtype=np.float32))
    dx, dy = x1 - x0, y1 - y0
    t = np.clip(((gx - x0) * dx + (gy - y0) * dy) / (dx * dx + dy * dy or 1e-9), 0, 1)
    d = np.hypot(gx - (x0 + t * dx), gy - (y0 + t * dy))
    np.maximum(mask[ya:yb, xa:xb], np.clip(w / 2 + 0.5 - d, 0, 1) * a, out=mask[ya:yb, xa:xb])


def pl(mask, tr, pts, w=1.25, a=1.0, close=False):
    q = [tr(*p) for p in pts]
    if close:
        q.append(q[0])
    for i in range(len(q) - 1):
        seg(mask, q[i], q[i + 1], w, a)


def box(mask, tr, s0, s1, a0, a1, w=1.1, a=0.8):
    pl(mask, tr, [(s0, a0), (s1, a0), (s1, a1), (s0, a1)], w, a, True)


def fill(tr, pts):
    """A filled outline: (rows, columns, cover) of its box."""
    q = [tr(*p) for p in pts]
    xa, xb = int(max(0, min(p[0] for p in q))), int(min(TEX, max(p[0] for p in q) + 2))
    ya, yb = int(max(0, min(p[1] for p in q))), int(min(TEX, max(p[1] for p in q) + 2))
    gx, gy = np.meshgrid(np.arange(xa, xb) + 0.5, np.arange(ya, yb) + 0.5)
    ins = np.zeros(gx.shape, bool)
    for i in range(len(q)):
        (x0, y0), (x1, y1) = q[i], q[(i + 1) % len(q)]
        if y0 == y1:
            continue
        hit = ((y0 <= gy) != (y1 <= gy)) & (gx < x0 + (gy - y0) * (x1 - x0) / (y1 - y0))
        ins ^= hit
    return slice(ya, yb), slice(xa, xb), ins.astype(np.float32)


def blur(a, r):
    """A box blur r pixels each way, twice."""
    for _ in range(2):
        for ax in (0, 1):
            c = np.cumsum(np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode="edge"), axis=ax)
            n = a.shape[ax]
            a = (np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(c, np.arange(0, n), axis=ax)) / (2 * r + 1)
    return a


def noise(rng, cx, cy):
    """Smooth noise 0…1 with cells cx by cy pixels."""
    g = rng.random((TEX // cy + 3, TEX // cx + 3)).astype(np.float32)
    yi, xi = np.arange(TEX) / cy, np.arange(TEX) / cx
    y0, x0 = yi.astype(int), xi.astype(int)
    fy, fx = (yi - y0)[:, None], (xi - x0)[None, :]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    r0, r1 = g[y0], g[y0 + 1]
    return (r0[:, x0] * (1 - fx) + r0[:, x0 + 1] * fx) * (1 - fy) + (r1[:, x0] * (1 - fx) + r1[:, x0 + 1] * fx) * fy


def srgb(h):
    return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], np.float32) / 255


def image(name, arr, color=True, alpha=None):
    """A picture of the file, packed in it. Made anew every time; no `update()` after the pixels: it would
    generate the blank picture again."""
    h, w = arr.shape[:2]
    img = bpy.data.images.get(name)
    if img:
        bpy.data.images.remove(img)
    img = bpy.data.images.new(name, w, h, alpha=alpha is not None)
    img.colorspace_settings.name = "sRGB" if color else "Non-Color"
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = np.clip(arr, 0, 1)
    if alpha is not None:
        px[..., 3] = np.clip(alpha, 0, 1)
    img.pixels.foreach_set(np.ascontiguousarray(px[::-1]).ravel())
    img.pack()
    return img


def relief(ln, k=3.0):
    """A normal map of lines cut into the skin, from their mask."""
    hgt = -blur(ln, 1)
    gx = np.zeros_like(hgt)
    gy = np.zeros_like(hgt)
    gx[:, 1:-1] = (hgt[:, 2:] - hgt[:, :-2]) / 2
    gy[1:-1] = (hgt[2:] - hgt[:-2]) / 2
    nrm = np.stack([-gx * k, gy * k, np.ones_like(hgt)], axis=-1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    return nrm * 0.5 + 0.5


# The wear is kept 1 / WEAR as bright as it is, so that paint a little brighter than new fits in a picture.
WEAR = 1.25


def gltf_output():
    """The node group Blender's exporter reads a material's occlusion from."""
    g = bpy.data.node_groups.get("glTF Material Output")
    if g is None:
        g = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        g.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
        g.nodes.new("NodeGroupInput")
    return g


def skin_material(m, i_col, i_orm, i_nrm, i_wear=None):
    """A skin in layers. The livery `i_col` is the paint alone: its colors and marks, flat — the picture
    another skin replaces. The wear `i_wear` (gray, 1 / WEAR of what it multiplies by) is the tone's wander,
    the grime, the soot and the panel lines' dark; the corners' colors are the baked shadows. Roughness and
    metal come from `i_orm`, the lines' relief from `i_nrm`.

    The file says so in the standard's own words: the livery is the base color's picture, the wear the
    occlusion's, and the material's `wear` is the number the game multiplies it by (js/glb.js)."""
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    for n in [n for n in nt.nodes if n.type not in ("BSDF_PRINCIPLED", "OUTPUT_MATERIAL")]:
        nt.nodes.remove(n)

    def tex(img, x, y, name):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = img
        n.location = (x, y)
        n.name = name
        return n

    def times(x, y, name):
        n = nt.nodes.new("ShaderNodeMix")
        n.data_type = "RGBA"
        n.blend_type = "MULTIPLY"
        n.clamp_result = False
        n.inputs[0].default_value = 1
        n.location = (x, y)
        n.name = name
        return n

    tc, to, tn = tex(i_col, -1000, 400, "livery"), tex(i_orm, -1000, 100, "orm"), tex(i_nrm, -1000, -200, "relief")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    vc.location = (-700, 650)
    mix = times(-350, 450, "shadows")
    nt.links.new(tc.outputs["Color"], mix.inputs[6])
    nt.links.new(vc.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    if i_wear is not None:
        tw = tex(i_wear, -1000, 700, "wear")
        worn = times(-700, 450, "worn")
        gain = times(-520, 450, "gain")
        gain.inputs[7].default_value = (WEAR, WEAR, WEAR, 1)
        nt.links.new(tc.outputs["Color"], worn.inputs[6])
        nt.links.new(tw.outputs["Color"], worn.inputs[7])
        nt.links.new(worn.outputs[2], gain.inputs[6])
        nt.links.new(gain.outputs[2], mix.inputs[6])
        one = nt.nodes.new("ShaderNodeSeparateColor")
        one.location = (-700, 800)
        nt.links.new(tw.outputs["Color"], one.inputs[0])
        out = nt.nodes.new("ShaderNodeGroup")
        out.node_tree = gltf_output()
        out.location = (-350, 800)
        nt.links.new(one.outputs[0], out.inputs["Occlusion"])
        m["wear"] = WEAR
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    sep.location = (-350, 100)
    nt.links.new(to.outputs["Color"], sep.inputs[0])
    nt.links.new(sep.outputs[1], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs[2], bsdf.inputs["Metallic"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nm.location = (-350, -200)
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])


def skin_plain(on):
    """For the file, a layered skin's base color is its livery alone (`on`); to look at in Blender, the livery
    times the wear. The exporter follows one multiplication back to a picture, not two."""
    for m in bpy.data.materials:
        nt = m.node_tree if "wear" in m else None
        if not nt or "shadows" not in nt.nodes:
            continue
        mix = nt.nodes["shadows"]
        nt.links.new((nt.nodes["livery"].outputs["Color"] if on else nt.nodes["gain"].outputs[2]), mix.inputs[6])


def png(path, arr):
    """An sRGB picture (rows from the top, 0…1) written as a PNG file: a livery's template for whoever paints
    another skin."""
    import struct
    import zlib

    a = (np.clip(arr[..., :3], 0, 1) * 255 + 0.5).astype(np.uint8)
    h, w = a.shape[:2]
    raw = np.concatenate([np.zeros((h, 1), np.uint8), a.reshape(h, w * 3)], axis=1).tobytes()

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)))
        f.write(chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


# ---------------------------------------------------------------- a skin's picture, begun and ended alike
def skin_begin(seed, base, draw):
    """The start of a skin's pictures: the livery in the one color `base`, and the wear — the tone's wander, the
    panel lines `draw(ln)` lays and the grime along them. Gives [col, rough, ln, rng, fine, wear]: the model
    paints its own marks on `col` and adds its own soot to `wear`."""
    rng = np.random.default_rng(seed)
    col = np.empty((TEX, TEX, 3), np.float32)
    col[:] = srgb(base)
    rough = np.full((TEX, TEX), 0.58, np.float32)
    tone = 1 + 0.07 * (noise(rng, 170, 170) - 0.5) + 0.05 * (noise(rng, 36, 36) - 0.5) + 0.06 * (noise(rng, 300, 9) - 0.5)
    for _ in range(80):
        x, y = rng.integers(0, TEX - 80), rng.integers(0, TEX - 50)
        w, h = rng.integers(18, 90), rng.integers(10, 44)
        tone[y : y + h, x : x + w] *= 1 + rng.uniform(-0.05, 0.05)
    ln = np.zeros((TEX, TEX), np.float32)
    draw(ln)
    grime = np.clip(blur(ln, 4) * 2.2, 0, 1) * (0.4 + 0.6 * noise(rng, 60, 20))
    rough += 0.1 * grime + 0.12 * (noise(rng, 50, 50) - 0.5)
    return [col, rough, ln, rng, noise(rng, 7, 7), tone * (1 - 0.16 * grime)]


def skin_mark(sk, tr, pts, color, a=1.0, r=None):
    """A filled outline painted on the picture `sk` (what `skin_begin` gave) in the view `tr`."""
    col, rough = sk[0], sk[1]
    ys, xs, m = fill(tr, pts)
    m = m * a
    col[ys, xs] += (srgb(color) - col[ys, xs]) * m[..., None]
    if r is not None:
        rough[ys, xs] += (r - rough[ys, xs]) * m


def skin_emblem(sk, tr, s, a, r, color):
    """Our own mark: a ring with a diamond in it."""
    col = sk[0]
    ys, xs, m = fill(tr, [(s + r * math.cos(q), a + r * math.sin(q)) for q in ang(40)])
    ys2, xs2, m2 = fill(tr, [(s + 0.8 * r * math.cos(q), a + 0.8 * r * math.sin(q)) for q in ang(40)])
    m[ys2.start - ys.start : ys2.stop - ys.start, xs2.start - xs.start : xs2.stop - xs.start] -= m2
    col[ys, xs] += (srgb(color) - col[ys, xs]) * np.clip(m, 0, 1)[..., None] * 0.9
    skin_mark(sk, tr, [(s - 0.55 * r, a), (s, a + 0.55 * r), (s + 0.55 * r, a), (s, a - 0.55 * r)], color, 0.9)


def skin_end(sk, also=None):
    """The pictures given to the material `paint`: the livery as it is, the wear with the lines' dark in it,
    roughness, the lines' relief. Every part is unwrapped into them and the shadows are baked. The livery is
    also written to assets/skins/<model>.png — what another skin is painted over; `also` = { name: a livery }
    writes more of them, as <model>_<name>.png."""
    col, rough, ln, wear = sk[0], sk[1], sk[2], sk[5]
    wear = wear * (1 - 0.4 * ln)
    rough = rough + 0.15 * ln
    orm = np.stack([np.ones_like(rough), np.clip(rough, 0.2, 1), np.zeros_like(rough)], axis=-1)
    name = COLL + "_paint"
    skin_material(
        bpy.data.materials["paint"],
        image(name, col),
        image(name + "_orm", orm, False),
        image(name + "_nrm", relief(ln), False),
        image(name + "_wear", np.repeat((wear / WEAR)[..., None], 3, axis=2), False),
    )
    skins = os.path.join(REPO, "assets", "skins")
    png(os.path.join(skins, COLL + ".png"), col)
    for k, c in (also or {}).items():
        png(os.path.join(skins, COLL + "_" + k + ".png"), c)
    done = {ob.name: unwrap(ob) for ob in coll(COLL).objects if ob.type == "MESH"}
    shade()
    return done


# ---------------------------------------------------------------- words and numbers: a stencil's strokes
# each sign on a unit square, from the bottom left
_O = [(0.2, 0), (0, 0.2), (0, 0.8), (0.2, 1), (0.8, 1), (1, 0.8), (1, 0.2), (0.8, 0), (0.2, 0)]
_P = [(0, 0), (0, 1), (0.8, 1), (1, 0.85), (1, 0.6), (0.8, 0.45), (0, 0.45)]
STROKES = {
    "0": [[(0, 0), (1, 0), (1, 1), (0, 1), (0, 0)]],
    "1": [[(0.55, 0), (0.55, 1), (0.2, 0.72)]],
    "2": [[(0, 1), (1, 1), (1, 0.5), (0, 0.5), (0, 0), (1, 0)]],
    "3": [[(0, 1), (1, 1), (1, 0), (0, 0)], [(0.3, 0.5), (1, 0.5)]],
    "4": [[(0, 1), (0, 0.5), (1, 0.5)], [(1, 1), (1, 0)]],
    "5": [[(1, 1), (0, 1), (0, 0.5), (1, 0.5), (1, 0), (0, 0)]],
    "6": [[(1, 1), (0, 1), (0, 0), (1, 0), (1, 0.5), (0, 0.5)]],
    "7": [[(0, 1), (1, 1), (0.4, 0)]],
    "8": [[(0, 0), (1, 0), (1, 1), (0, 1), (0, 0)], [(0, 0.5), (1, 0.5)]],
    "9": [[(1, 0.5), (0, 0.5), (0, 1), (1, 1), (1, 0), (0, 0)]],
    "A": [[(0, 0), (0, 0.6), (0.5, 1), (1, 0.6), (1, 0)], [(0, 0.4), (1, 0.4)]],
    "B": [[(0, 0), (0, 1), (0.8, 1), (1, 0.85), (1, 0.65), (0.8, 0.5), (0, 0.5)], [(0.8, 0.5), (1, 0.35), (1, 0.15), (0.8, 0), (0, 0)]],
    "C": [[(1, 0.8), (0.8, 1), (0.2, 1), (0, 0.8), (0, 0.2), (0.2, 0), (0.8, 0), (1, 0.2)]],
    "D": [[(0, 0), (0, 1), (0.7, 1), (1, 0.7), (1, 0.3), (0.7, 0), (0, 0)]],
    "E": [[(1, 1), (0, 1), (0, 0), (1, 0)], [(0, 0.5), (0.7, 0.5)]],
    "F": [[(1, 1), (0, 1), (0, 0)], [(0, 0.5), (0.7, 0.5)]],
    "G": [[(1, 0.8), (0.8, 1), (0.2, 1), (0, 0.8), (0, 0.2), (0.2, 0), (0.8, 0), (1, 0.2), (1, 0.5), (0.55, 0.5)]],
    "H": [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, 0.5), (1, 0.5)]],
    "I": [[(0.5, 0), (0.5, 1)], [(0.2, 0), (0.8, 0)], [(0.2, 1), (0.8, 1)]],
    "J": [[(1, 1), (1, 0.2), (0.8, 0), (0.2, 0), (0, 0.2)]],
    "K": [[(0, 0), (0, 1)], [(1, 1), (0, 0.45)], [(0.3, 0.6), (1, 0)]],
    "L": [[(0, 1), (0, 0), (1, 0)]],
    "M": [[(0, 0), (0, 1), (0.5, 0.45), (1, 1), (1, 0)]],
    "N": [[(0, 0), (0, 1), (1, 0), (1, 1)]],
    "O": [_O],
    "P": [_P],
    "Q": [_O, [(0.6, 0.3), (1, 0)]],
    "R": [_P, [(0.5, 0.45), (1, 0)]],
    "S": [[(1, 0.8), (0.8, 1), (0.2, 1), (0, 0.8), (0, 0.6), (0.2, 0.5), (0.8, 0.5), (1, 0.4), (1, 0.2), (0.8, 0), (0.2, 0), (0, 0.2)]],
    "T": [[(0, 1), (1, 1)], [(0.5, 1), (0.5, 0)]],
    "U": [[(0, 1), (0, 0.2), (0.2, 0), (0.8, 0), (1, 0.2), (1, 1)]],
    "V": [[(0, 1), (0.5, 0), (1, 1)]],
    "W": [[(0, 1), (0.25, 0), (0.5, 0.6), (0.75, 0), (1, 1)]],
    "X": [[(0, 0), (1, 1)], [(0, 1), (1, 0)]],
    "Y": [[(0, 1), (0.5, 0.5), (1, 1)], [(0.5, 0.5), (0.5, 0)]],
    "Z": [[(0, 1), (1, 1), (0, 0), (1, 0)]],
    "-": [[(0.15, 0.5), (0.85, 0.5)]],
    ".": [[(0.45, 0), (0.55, 0)]],
}


def write(mask, text, x, y, h, w=None, gap=None, weight=None):
    """Words drawn into a mask: (x, y) the first sign's top left in pixels, h a sign's height, w its width.
    Gives the pixel the words end at."""
    w = h * 0.62 if w is None else w
    gap = h * 0.26 if gap is None else gap
    weight = h * 0.15 if weight is None else weight
    for ch in text:
        for path in STROKES.get(ch, []):
            q = [(x + w * px, y + h * (1 - py)) for px, py in path]
            for i in range(len(q) - 1):
                seg(mask, q[i], q[i + 1], weight, 1.0)
        x += w + gap
    return x - gap


def decal_material(name, img, rough=0.6):
    """A material that is only its picture, laid over the skin where the picture is opaque."""
    m = mat(name, 0x2F343A, rough, alpha=0.999)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    for n in [n for n in nt.nodes if n.type == "TEX_IMAGE"]:
        nt.nodes.remove(n)
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = img
    t.location = (-400, 300)
    nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(t.outputs["Alpha"], bsdf.inputs["Alpha"])
    return m


def reads(sgn, s0, s1):
    """Stations s0 < s1 as (left, right) for someone who reads that side from outside."""
    return (s1, s0) if sgn > 0 else (s0, s1)


def plate_on(skin, out, sgn, sl, sr, y0, y1, uv, na=4, nb=3, lift=0.005):
    """A decal's plate laid on the side of `skin` (an object at rest, its origin at the model's): from station
    sl at the reader's left to sr at the right, heights y0…y1, showing uv = (u0, v0, u1, v1) of its picture.
    `out` = (verts, faces, uvs) gathers the plates of one object."""
    verts, faces, uvs = out
    o = len(verts)
    for b in range(nb + 1):
        for a in range(na + 1):
            s = sl + (sr - sl) * a / na
            y = y0 + (y1 - y0) * b / nb
            hit, loc, nrm, _ = skin.ray_cast(Vector((X(s), -sgn * 9, y)), Vector((0, sgn, 0)))
            assert hit, "a decal's plate misses the skin at s = %g, y = %g" % (s, y)
            verts.append(loc + nrm * lift)
            uvs.append((uv[0] + (uv[2] - uv[0]) * a / na, uv[1] + (uv[3] - uv[1]) * b / nb))
    for b in range(nb):
        for a in range(na):
            k = o + b * (na + 1) + a
            faces.append((k, k + 1, k + na + 2, k + na + 1))


def decal_obj(name, out, material):
    verts, faces, uvs = out
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.materials.append(material)
    uv = me.uv_layers.new(name="UVMap")
    for loop in me.loops:
        uv.data[loop.index].uv = uvs[loop.vertex_index]
    finish(me, 60)
    ob = bpy.data.objects.new(name, me)
    coll(COLL).objects.link(ob)
    place(ob)
    return ob


# ---------------------------------------------------------------- words the game can write anew
# A picture of every sign, and a plate for every sign of a word: to write another word the game moves each plate's
# uv to another sign's cell (`GLB.write`). A plate says which it is by the whole part of its uv, which a picture
# that repeats does not see: u = the plate's place in its word + the sign's u, v = the word's number + the sign's v.
GLYPHS = " 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-."
G_COLS, G_ROWS = 8, 5
# the share of a cell left out at each edge, so that a plate's uv never lie on a whole number
G_IN = 0.04


def glyph_image(name, color=0x2F343A, size=1024):
    """The signs in a grid of cells, row by row from the top left; opaque where a sign is."""
    mask = np.zeros((size, size), np.float32)
    cw, ch = size / G_COLS, size / G_ROWS
    gw, gh = cw * (1 - 2 * G_IN) * 0.7, ch * (1 - 2 * G_IN) * 0.72
    for i, sign in enumerate(GLYPHS):
        x, y = (i % G_COLS) * cw + (cw - gw) / 2, (i // G_COLS) * ch + (ch - gh) / 2
        write(mask, sign, x, y, gh, gw, 0, gw * 0.24)
    px = np.empty((size, size, 3), np.float32)
    px[:] = srgb(color)
    return image(name, px, True, mask)


def fit(text, slots):
    """A word in the middle of its plates."""
    t = text.upper()[:slots]
    left = (slots - len(t)) // 2
    return " " * left + t + " " * (slots - len(t) - left)


def letters(skin, out, sgn, index, text, slots, s0, y0, hgt, w=None, step=None, na=2, nb=2):
    """A word's plates on one side of `skin`: `slots` of them from station s0 aft, each `w` wide and `hgt` high
    with its foot at y0, `step` from one to the next; read from outside, on either side. `index` is the word's
    number among the part's words. Gives what the part has to say of the word."""
    w = hgt * 0.63 if w is None else w
    step = w * 1.25 if step is None else step
    t = fit(text, slots)
    total = (slots - 1) * step + w
    for k, sign in enumerate(t):
        i = GLYPHS.index(sign) if sign in GLYPHS else 0
        col, row = i % G_COLS, i // G_COLS
        sl = s0 + total - k * step if sgn > 0 else s0 + k * step
        u0, u1 = (col + G_IN) / G_COLS, (col + 1 - G_IN) / G_COLS
        v0, v1 = 1 - (row + 1 - G_IN) / G_ROWS, 1 - (row + G_IN) / G_ROWS
        plate_on(skin, out, sgn, sl, sl - w * sgn, y0, y0 + hgt, (k + u0, index + v0, k + u1, index + v1), na, nb)
    return {"index": index, "slots": slots, "text": t}


def words_obj(name, out, material, words):
    """The part that carries words: `words` = { name: what `letters` gave }."""
    ob = decal_obj(name, out, material)
    ob["words"] = words
    ob["glyphs"] = GLYPHS
    ob["grid"] = [G_COLS, G_ROWS]
    return ob


def word(out, index, text, slots, at, right, up, hgt, w=None, step=None):
    """A word's plates in a plane: the first sign's lower left corner at `at`, the signs along `right`, their
    heads toward `up` (model space; the plates look along right × up). As `letters` does it on an aircraft's
    side, and with the same say of itself."""
    w = hgt * 0.63 if w is None else w
    step = w * 1.25 if step is None else step
    t = fit(text, slots)
    verts, faces, uvs = out
    for k, sign in enumerate(t):
        i = GLYPHS.index(sign) if sign in GLYPHS else 0
        col, row = i % G_COLS, i // G_COLS
        u0, u1 = (col + G_IN) / G_COLS, (col + 1 - G_IN) / G_COLS
        v0, v1 = 1 - (row + 1 - G_IN) / G_ROWS, 1 - (row + G_IN) / G_ROWS
        a = vadd(at, vmul(right, k * step))
        o = len(verts)
        for du, dv, uu, vv in ((0, 0, u0, v0), (1, 0, u1, v0), (1, 1, u1, v1), (0, 1, u0, v1)):
            verts.append(Vector(to_b(vadd(vadd(a, vmul(right, du * w)), vmul(up, dv * hgt)))))
            uvs.append((k + uu, index + vv))
        faces.append((o, o + 1, o + 2, o + 3))
    return {"index": index, "slots": slots, "text": t}
