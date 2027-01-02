"""The ship: her hull, the flight deck with its markings, the elevators, the hangar under it.

She is built in the DECK's own frame, not about her middle: x from the stern (0) to the bow (333 m), z across
(starboard positive: the deck's y), y up with the flight deck on y = 0 — so the game stands an aircraft that
`SIM` has at (x, y) on the model's (x, 0, y). The sea is `SEA` below the deck, the hangar's deck `HANGAR`.

The deck is not drawn again here: `deck.json` beside this file is js/deck.js as numbers (tools/deck_json.js
writes it, a test compares the two), and the edge, the landing area, the catapults, the elevators and the island
all stand where it says.

Parts (nodes of the file): `hull` (with the hangar cut into it, the catwalks, the weapons, the fittings),
`deck` (the flight deck: one flat layer, its markings cut into it as faces of their own, so nothing lies on top
of anything), `island` (ship_island.py), `liftE1`…`liftE4` (slide down to the hangar: a pose's number is meters),
`jbdC1`…`jbdC4` (the blast deflectors, each on its hinge), `shuttleC1`…`shuttleC4` (slide along their tracks),
`wire1`…`wire4`, `radar` and `radar2` (turn), `names` (the number and the name, which the game can write anew).

The deck's materials are worn by one picture laid over the whole deck (the second uv; the rubber in the landing
area, the ways the aircraft taxi, the stains where they park), as an aircraft's paint is by its wear.

One set of scripts makes more than one ship, as one makes the three F/A-18s: a file that runs before this one
says what differs in `OWN` (ship60.py: the ship of the 1960s — another deck's file, other heights, another hull),
and a file that runs after the three gives her an island and fittings of her own. Nothing said: today's ship."""

import json

from mathutils import geometry

OWN = globals().get("OWN", {})
COLL = OWN.get("coll", "ship")
L = 0.0
STAGES = ["hull", "deck", "lifts", "cats", "island", "gear", "bits", "names", "rails", "finish", "paint"]
with open(os.path.join(REPO, "tools", "blender", OWN.get("deck", "deck.json")), encoding="utf-8") as _f:
    DK = json.load(_f)
# the sea and the hangar's deck, below the flight deck; the hangar's height; the foot of the deck's edge
SEA, HANGAR, HEAD, EDGE = OWN.get("heights", (-19.5, -10.5, 7.4, -2.4))
# our own (no real ship's): the game can write others
NAME, NUMBER = OWN.get("name", ("MERIDIAN", "97"))
LIFTS = {q["id"]: q for q in DK["lifts"]}
CATS = {q["id"]: q for q in DK["cats"]}
BOW = DK["BOW"]
# a deflector lies behind its catapult's point from, to (m), half its width; where the shuttle waits ahead of it
JBD = OWN.get("jbd", (9.5, 13.5, 5.5))
SHUTTLE = 6.5
# the hangar: from, to along her, half its width
BAY = OWN.get("bay", (52, 250, 15))


def amid(q):
    """An elevator in the middle of the deck, not at its edge: it goes down a well into the hangar."""
    return q["y0"] < 0 < q["y1"]


def aport(q):
    return q["y1"] < 0
POSES = {
    "ready": {},
    "launch": {"jbd" + c: 50 for c in CATS},
    "stroke": dict({"jbd" + c: 50 for c in CATS}, **{"shuttle" + c: CATS[c]["len"] - SHUTTLE - 4 for c in CATS}),
    "below": {"lift" + e: -HANGAR for e in LIFTS},
    "turn": {"radar": 70, "radar2": 200},
    "rest": {},
}
GHOSTS = ("names", "rails")
UNSHADED = ("deck", "rails")
EXTRA = {"sea": SEA, "hangar": HANGAR}
# the deck's wear: one picture over x from, to and z from, to; a tile of non-skid is TILE m
WEAR_BOX = (-4.0, 337.0, -48.0, 48.0)
WEAR_PX = (4096, 1024)
TILE = 2.4


def lerp(a, b, t):
    return a + (b - a) * t


def s1(a, b, x):
    return float(sm(a, b, x))


def chain(pts, x):
    """A broken line's y at x."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return pts[-1][1]


def edge(sgn, x):
    """How far the flight deck reaches on this side at x."""
    return abs(chain(DK["STARBOARD"] if sgn > 0 else DK["PORT"], x))


def sea_stage():
    """For the pictures: the sea in place of the ground the other models stand on."""
    g = bpy.data.objects.get("Ground")
    if g:
        g.hide_render = g.hide_viewport = True
    # (made anew: another ship built in the same file has the sea at another height)
    if "Sea" in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects["Sea"], do_unlink=True)
    if "Sea" not in bpy.data.objects:
        me = bpy.data.meshes.new("Sea")
        r = 6000
        me.from_pydata([to_b(p) for p in ((-r, SEA, -r), (r, SEA, -r), (r, SEA, r), (-r, SEA, r))], [], [(0, 3, 2, 1)])
        me.materials.append(mat("stage_sea", 0x16323F, 0.16))
        coll(STAGE).objects.link(bpy.data.objects.new("Sea", me))
    sea = bpy.data.objects["Sea"]
    sea.hide_render = sea.hide_viewport = False
    bpy.data.objects["ShotCam"].data.clip_end = 6000


# ---------------------------------------------------------------- the hull
# half her breadth at the waterline, and the line of her keel, stem and stern, by x
HB_AT = OWN.get("waterline", [[4, 15.5], [12, 17.6], [30, 19.6], [70, 20.4], [205, 20.4], [250, 18.2], [285, 11.5], [308, 4.6], [318, 1.2], [322, 0.25]])
HB = C(HB_AT)
# where her waterline ends astern and at the stem
ENDS = OWN.get("ends", (5, 322))
# the sea is told the same (js/sea.js: her wash and her wake)
EXTRA["waterline"] = {"outline": HB_AT, "stern": ENDS[0], "stem": ENDS[1]}
BOT = C(
    OWN.get(
        "keel",
        [[0, -3.2], [4.4, -4.2], [5.0, -6.0], [5.1, -21], [10, -25], [28, -29], [300, -29], [312, -28.5]]
        + [[318, -26], [322, -19.6], [327, -11], [331, -5.2], [333, -2.9]],
    )
)
# the heights every frame has a point at: the bottom's turn, the black band at the waterline, the side
LEVELS = OWN.get("levels", [-28.6, -27.0, -25.0, -22.5, SEA - 0.8, SEA + 0.6, -15.5, -12.5])
# where along her the hull changes: the side flares out to the deck's edge (from, to), the bottom's turn rises to
# the stem (from, to), the frames fill out aft and fine down forward (four stations); the height the bottom's
# turn ends at amidships, the height the flare begins at
FORM = OWN.get("form", {"flare": (232, 264), "rise": (250, 322), "full": (5, 40, 240, 318), "turn": -24, "shoulder": -17})
# the frames: those at her stern, from, to and how far apart along her, those at her stem
FRAMES = OWN.get("frames", ([0, 2, 4.4, 5.0, 5.1, 6.5, 8], (10, 322, 3), [322, 324.5, 327, 329, 331, 332.2, 333]))


def frame_at(x):
    """One frame: the keel, starboard from the bottom up to the deck's edge, then port back down — 23 points.
    The side stands straight amidships and the deck overhangs it on a sloping underside; forward the side
    flares out to the deck's edge."""
    yb = BOT(x)
    halves = []
    for sgn in (1, -1):
        ye, hb = edge(sgn, x), HB(x)
        top = lerp(hb, ye - 0.5, s1(*FORM["flare"], x))
        yj = min(max(EDGE - min(max(ye - max(hb, top), 0) * 0.55, 9.5), yb + 0.3), EDGE - 0.1)
        yf = min(max(lerp(FORM["turn"], yj, s1(*FORM["rise"], x)), yb + 3), yj)
        n = lerp(lerp(3, 6, s1(*FORM["full"][:2], x)), 1.25, s1(*FORM["full"][2:], x))
        pts = []
        for i, lv in enumerate(LEVELS + [yj]):
            y = min(max(lv, yb + 0.02 * (i + 1)), yj - 0.02 * (8 - i))
            t = min(max((y - yb) / (yf - yb), 0), 1)
            w = hb * (1 - (1 - t) ** n) ** (1 / n) + max(top - hb, 0) * s1(max(FORM["shoulder"], yb), yj, y) ** 1.2
            pts.append((x, y, sgn * min(w, ye - 0.4)))
        # (up to the deck itself: 3 cm lower there was a slit all around, seen from astern)
        halves.append(pts + [(x, EDGE, sgn * ye), (x, 0.0, sgn * ye)])
    return [(x, yb, 0.0)] + halves[0] + halves[1][::-1]


def stations():
    xs = set(FRAMES[0] + list(range(*FRAMES[1])) + FRAMES[2])
    xs |= set(float(p[0]) for p in DK["STARBOARD"] + DK["PORT"])
    out = []
    for x in sorted(xs):
        if not out or x - out[-1] > 0.05:
            out.append(float(x))
    return out


def cutter(name, x0, x1, y0, y1, z0, z1, wall, floor=None, roof=None):
    """A box to cut out of the hull; what it leaves behind is painted `wall` (its floor and roof may differ)."""
    k = Mesh()
    k.use(wall)
    k.box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)
    for face, m in ((2, floor), (4, roof)):
        if m is not None:
            k.use(m)
            k.fm[face] = k.cur
    return k.obj(name, sharp=20)


def build_hull():
    clear()
    sea_stage()
    H = mat("hull", 0x878F95, 0.62)
    mat("boot", 0x16181A, 0.6)
    mat("antifoul", 0x4B2623, 0.7)
    mat("hangar", 0xAEB3B0, 0.7)
    mat("hangar_deck", 0x34383B, 0.85)
    mat("dark", 0x101214, 0.8)
    m = Mesh()
    m.use(H)
    rings = [frame_at(x) for x in stations()]
    m.loft(rings)
    n = len(rings[0])
    boot, foul = len(m.mats), len(m.mats) + 1
    m.use(mat("boot"))
    m.use(mat("antifoul"))
    for i in range(len(rings) - 1):
        # the black band and the red under it only where both frames reach down into the sea: not the deck's
        # overhang at the stern, the stern's flat or the stem above the water
        if max(rings[i][0][1], rings[i + 1][0][1]) > SEA - 1.0:
            continue
        for j in range(n):
            if j in (5, 17):
                m.fm[i * n + j] = boot
            elif j < 5 or j > 17:
                m.fm[i * n + j] = foul
    hull = m.obj("hull", sharp=32)
    # (in triangles before anything is cut out: where the side flares out its faces are bent, and a boolean left one of them out — a hole under the
    # forward elevator, through which the user saw the sea)
    bm = bmesh.new()
    bm.from_mesh(hull.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(hull.data)
    bm.free()
    # the hangar, the pockets the elevators ride in, and a door from each into the hangar
    boolean(hull, cutter("_bay", BAY[0], BAY[1], HANGAR, HANGAR + HEAD, -BAY[2], BAY[2], mat("hangar"), mat("hangar_deck")))
    for q in LIFTS.values():
        if amid(q):
            # a well from the deck down through the hangar's roof
            boolean(hull, cutter("_well", q["x0"] - 0.3, q["x1"] + 0.3, HANGAR + HEAD - 0.3, 1, q["y0"] - 0.3, q["y1"] + 0.3, mat("hangar")))
            continue
        port = aport(q)
        z0, z1 = (-70, q["y1"] + 0.2) if port else (q["y0"] - 0.2, 70)
        boolean(hull, cutter("_pocket", q["x0"] - 0.3, q["x1"] + 0.3, HANGAR - 2.4, 1, z0, z1, H))
        d0, d1 = (q["y1"] - 1.5, 1 - BAY[2]) if port else (BAY[2] - 1, q["y0"] + 1)
        boolean(hull, cutter("_door", q["x0"] + 0.9, q["x1"] - 0.9, HANGAR, HANGAR + HEAD - 0.4, d0, d1, H, mat("hangar_deck")))
    # the deck lies on her: what was under it is taken away
    bm = bmesh.new()
    bm.from_mesh(hull.data)
    gone = [f for f in bm.faces if f.normal.z > 0.9 and all(v.co.z > -0.06 for v in f.verts)]
    bmesh.ops.delete(bm, geom=gone, context="FACES")
    # she is open only there
    for e in bm.edges:
        if len(e.link_faces) < 2 and min(v.co.z for v in e.verts) < -0.06:
            raise RuntimeError(f"a hole in the hull at {tuple(round(c, 2) for c in e.verts[0].co)}")
    bm.to_mesh(hull.data)
    bm.free()
    finish(hull.data, 32)
    hull.data.name = "hull"


# ---------------------------------------------------------------- the flight deck
def la_pt(s, off):
    """A point of the landing area: abeam x = s of its center line, `off` m to starboard of the line."""
    A = DK["LA"]
    return (s - math.sin(A["h"]) * off, A["y0"] + A["slope"] * s + math.cos(A["h"]) * off)


def la_quad(a, b, o0, o1):
    return [la_pt(a, o0), la_pt(b, o0), la_pt(b, o1), la_pt(a, o1)]


def strip(p, q, w, back=0.0, ahead=0.0):
    """A straight band w wide from p to q, longer by `back` and `ahead`."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    ln = math.hypot(dx, dy)
    ux, uy = dx / ln, dy / ln
    a, b = (p[0] - ux * back, p[1] - uy * back), (q[0] + ux * ahead, q[1] + uy * ahead)
    nx, ny = -uy * w / 2, ux * w / 2
    return [(a[0] - nx, a[1] - ny), (b[0] - nx, b[1] - ny), (b[0] + nx, b[1] + ny), (a[0] + nx, a[1] + ny)]


def dashes(out, p, q, w, step, mats):
    """Bands of `step` m from p to q, in the materials by turns."""
    ln = math.hypot(q[0] - p[0], q[1] - p[1])
    n = max(1, round(ln / step))
    for i in range(n):
        a = (lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n))
        b = (lerp(p[0], q[0], (i + 1) / n), lerp(p[1], q[1], (i + 1) / n))
        if mats[i % len(mats)]:
            out.append((mats[i % len(mats)], strip(a, b, w)))


def cat_pt(c, d, off=0.0):
    """A point `d` m ahead of a catapult's point along its track, `off` to starboard of it."""
    return (c["x"] + math.cos(c["h"]) * d - math.sin(c["h"]) * off, c["y"] + math.sin(c["h"]) * d + math.cos(c["h"]) * off)


def outline():
    return [tuple(p) for p in DK["STARBOARD"]] + [tuple(p) for p in DK["PORT"]][::-1]


def markings(rim=True):
    """What is painted on the deck or let into it, as (material, outline), the later over the earlier. `rim`:
    with the line along the deck's edge (an elevator's platform has none across it)."""
    A = DK["LA"]
    out = []
    # the deck's edge: a white line a little inside it
    ring = outline() if rim else []
    for i, p in enumerate(ring):
        q = ring[(i + 1) % len(ring)]
        dx, dy = q[0] - p[0], q[1] - p[1]
        ln = math.hypot(dx, dy)
        # the outline runs with the deck on its right
        nx, ny = dy / ln * 0.75, -dx / ln * 0.75
        out.append(("white", strip((p[0] + nx, p[1] + ny), (q[0] + nx, q[1] + ny), 0.25, 0.3, 0.3)))
    # the landing area: its edges, the line a pilot flies down, the foul lines beside it, the ramp's stripes
    for o in (3.0 - A["half"], A["half"] - 3.0):
        out.append(("white", la_quad(A["x0"], A["x1"], o - 0.3, o + 0.3)))
    out.append(("white", la_quad(A["x0"], A["x1"], -0.75, 0.75)))
    out.append(("yellow", la_quad(A["x0"], A["x1"], -0.3, 0.3)))
    for o in (-A["half"], A["half"]):
        dashes(out, la_pt(A["x0"], o), la_pt(A["x1"], o), 0.45, 3.0, ("red", "white"))
    n = int((A["half"] - 3.5) / 0.75)
    for i in range(n):
        out.append((("yellow", "white")[i % 2], la_quad(0.7, 2.3, (i - n / 2) * 1.5, (i + 1 - n / 2) * 1.5)))
    # an elevator's edge: red and yellow all round it
    for q in LIFTS.values():
        x0, x1, y0, y1 = q["x0"], q["x1"], q["y0"], q["y1"]
        d = 0.3
        for a, b in (((x0 - d, y0 - d), (x1 + d, y0 - d)), ((x1 + d, y0 - d), (x1 + d, y1 + d)), ((x1 + d, y1 + d), (x0 - d, y1 + d)), ((x0 - d, y1 + d), (x0 - d, y0 - d))):
            dashes(out, a, b, 0.5, 1.0, ("red", "yellow"))
    # a catapult: the track's plates with the slot down their middle, the pit its deflector lies in
    for c in CATS.values():
        end = (c["ex"], c["ey"])
        out.append(("track", strip(cat_pt(c, -3), end, 1.1, 0, 1.5)))
        out.append(("slot", strip(cat_pt(c, -3), end, 0.12, -0.4, 0.6)))
        out.append(("track", strip(cat_pt(c, c["len"] + 1.5), cat_pt(c, c["len"] + 3.4), 2.0)))
        out.append(("pit", strip(cat_pt(c, -JBD[1] - 0.12), cat_pt(c, -JBD[0] + 0.12), 2 * JBD[2] + 0.24)))
    # the wires' sheaves, let into the deck at their ends
    for s in A["wires"]:
        for o in (1.4 - A["half"], A["half"] - 1.4):
            out.append(("plate", strip(la_pt(s - 0.5, o), la_pt(s + 0.5, o), 1.5)))
    return out


def inside(P, X, Y):
    """Which of the points lie in the outline P."""
    xs, ys = [p[0] for p in P], [p[1] for p in P]
    box = np.nonzero((X >= min(xs)) & (X <= max(xs)) & (Y >= min(ys)) & (Y <= max(ys)))[0]
    c = np.zeros(len(X), bool)
    if not len(box):
        return c
    x, y = X[box], Y[box]
    k = np.zeros(len(box), bool)
    for i in range(len(P)):
        (x0, y0), (x1, y1) = P[i], P[(i + 1) % len(P)]
        if y0 != y1:
            k ^= ((y0 > y) != (y1 > y)) & (x < x0 + (y - y0) * (x1 - x0) / (y1 - y0))
    c[box] = k
    return c


def surface(m, shape, holes, marks, y=0.0):
    """A flat piece of deck in the outline `shape` without the `holes`, into the mesh m: one layer of
    triangles, each in the material of the last marking it lies in."""
    verts, edges = [], []
    polys = [shape] + list(holes) + [P for _, P in marks]
    for P in polys:
        o = len(verts)
        verts.extend(Vector(p) for p in P)
        edges.extend((o + i, o + (i + 1) % len(P)) for i in range(len(P)))
    vs, _, fs, _, _, _ = geometry.delaunay_2d_cdt(verts, edges, [], 0, 1e-4)
    tri = np.array([f for f in fs if len(f) == 3], int)
    P2 = np.array([(v.x, v.y) for v in vs])
    cx, cy = P2[tri, 0].mean(axis=1), P2[tri, 1].mean(axis=1)
    of = np.full(len(tri), -1)
    of[inside(shape, cx, cy)] = 0
    for hole in holes:
        of[inside(hole, cx, cy)] = -1
    names = ["deck"]
    for name, P in marks:
        if name not in names:
            names.append(name)
        k = inside(P, cx, cy) & (of >= 0)
        of[k] = names.index(name)
    base = len(m.v)
    m.v.extend((float(p[0]), y, float(p[1])) for p in P2)
    for t, k in zip(tri, of):
        if k < 0:
            continue
        a, b, c = P2[t[0]], P2[t[1]], P2[t[2]]
        # seen from above, with the deck's y to the right: turned so that it looks up
        if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0:
            t = t[::-1]
        m.use(mat(names[k]))
        m.add([], [tuple(int(i) + base - len(m.v) for i in t)])


def deck_uv(ob):
    """The two uv of a piece of deck, both from where a point lies: the non-skid's tile, and the wear's
    picture over the whole deck."""
    me = ob.data
    pv = ob.get("pivot", [0, 0, 0])
    for name in ("UVMap", "wear"):
        if name not in me.uv_layers:
            me.uv_layers.new(name=name)
    x0, x1, z0, z1 = WEAR_BOX
    tile, wear = me.uv_layers["UVMap"].data, me.uv_layers["wear"].data
    for loop in me.loops:
        v = me.vertices[loop.vertex_index].co
        x, z = v[0] + pv[0], -v[1] + pv[2]
        tile[loop.index].uv = (x / TILE, z / TILE)
        wear[loop.index].uv = ((x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0))
    me.uv_layers["UVMap"].active_render = True
    me.uv_layers.active = me.uv_layers["UVMap"]


def wear_image():
    """The deck's wear, gray, 1 / WEAR of what it multiplies by: row 0 is the port edge of WEAR_BOX."""
    W, Hh = WEAR_PX
    x0, x1, z0, z1 = WEAR_BOX
    X = (x0 + (np.arange(W, dtype=np.float32) + 0.5) * (x1 - x0) / W)[None, :]
    Z = (z0 + (np.arange(Hh, dtype=np.float32) + 0.5) * (z1 - z0) / Hh)[:, None]
    X, Z = np.broadcast_arrays(X, Z)
    A = DK["LA"]
    t1, t2, t3, t4 = lattice(11), lattice(12), lattice(13), lattice(14)
    # the paint's own wander, the streaks the wind and the water leave fore and aft
    w = (0.88 + 0.22 * vn(X / 11, Z / 11, t1)) * (0.94 + 0.12 * vn(X / 1.7, Z / 1.7, t2)) * (0.92 + 0.14 * vn(X / 45, Z / 0.9, t3))
    # rubber where they land: thick about the wires, in streaks along the line
    off = (Z - (A["y0"] + A["slope"] * X)) * math.cos(A["h"])
    w0, w1 = A["wires"][0], A["wires"][-1]
    on = sm(w0 - 22, w0 + 2, X) * (1 - sm(w1 + 13, w1 + 67, X)) * np.exp(-((off / 5.2) ** 2))
    far = 0.35 * sm(w0 - 10, w0 + 50, X) * (1 - sm(A["x1"] - 45, A["x1"], X)) * np.exp(-((off / 3.2) ** 2))
    w *= 1 - np.clip(on * (0.3 + 0.4 * vn(X / 16, off / 0.4, t4)) + far * vn(X / 22, off / 0.5, t1), 0, 0.62)

    def near(p, q, pad):
        """The window of the picture about a line, and each of its points' distance from the line."""
        a0, a1 = min(p[0], q[0]) - pad, max(p[0], q[0]) + pad
        b0, b1 = min(p[1], q[1]) - pad, max(p[1], q[1]) + pad
        i0, i1 = max(0, int((a0 - x0) / (x1 - x0) * W)), min(W, int((a1 - x0) / (x1 - x0) * W) + 1)
        j0, j1 = max(0, int((b0 - z0) / (z1 - z0) * Hh)), min(Hh, int((b1 - z0) / (z1 - z0) * Hh) + 1)
        x, z = X[j0:j1, i0:i1], Z[j0:j1, i0:i1]
        dx, dz = q[0] - p[0], q[1] - p[1]
        t = np.clip(((x - p[0]) * dx + (z - p[1]) * dz) / max(dx * dx + dz * dz, 1e-9), 0, 1)
        return (slice(j0, j1), slice(i0, i1)), np.hypot(x - p[0] - t * dx, z - p[1] - t * dz), x, z

    # the ways the aircraft taxi: tires darken them
    at = {q[0]: (q[1], q[2]) for q in DK["nodes"]}
    for a, b in DK["edges"]:
        win, d, x, z = near(at[a], at[b], 6)
        w[win] *= 1 - 0.13 * np.exp(-((d / 1.9) ** 2)) * (0.4 + 0.6 * vn(x / 5, z / 5, t2))
    # the catapults: steam and grease along the track, the blast's burn behind it
    for c in CATS.values():
        win, d, x, z = near(cat_pt(c, -2), (c["ex"], c["ey"]), 8)
        w[win] *= 1 - 0.2 * np.exp(-((d / 1.6) ** 2)) * (0.5 + 0.5 * vn(x / 3, z / 3, t3))
        win, d, x, z = near(cat_pt(c, -JBD[0] + 3), cat_pt(c, -JBD[0] + 1), 12)
        w[win] *= 1 - 0.3 * np.exp(-((d / 4.5) ** 2)) * (0.5 + 0.5 * vn(x / 2, z / 2, t4))
    # stains where they stand
    rng = np.random.default_rng(5)
    for q in DK["nodes"]:
        if q[3] == "lane":
            continue
        for _ in range(7):
            cx, cz, r = q[1] + rng.normal(0, 3.5), q[2] + rng.normal(0, 3.5), rng.uniform(0.3, 1.1)
            win, d, x, z = near((cx, cz), (cx + rng.normal(0, 1.2), cz + rng.normal(0, 1.2)), 3)
            w[win] *= 1 - rng.uniform(0.1, 0.3) * np.exp(-((d / r) ** 2))
    g = np.clip(w / WEAR, 0.2, 1)
    return image("deck_wear", np.stack([g, g, g], axis=-1), False)


def wrap_blur(a, r):
    """A blur that runs round the picture's edges: a tile stays a tile."""
    out = np.zeros_like(a)
    for d in range(-r, r + 1):
        out += np.roll(a, d, axis=0)
    a, out = out / (2 * r + 1), np.zeros_like(a)
    for d in range(-r, r + 1):
        out += np.roll(a, d, axis=1)
    return out / (2 * r + 1)


def tile_images(n=512):
    """A tile of non-skid, TILE m: grit, and the eye an aircraft is chained to in its middle."""
    rng = np.random.default_rng(3)
    grit = rng.random((n, n)).astype(np.float32)
    lump = wrap_blur(rng.random((n, n)).astype(np.float32), 2)
    lump = (lump - lump.min()) / (lump.max() - lump.min())
    patch = wrap_blur(rng.random((n, n)).astype(np.float32), 24)
    patch = (patch - patch.min()) / (patch.max() - patch.min())
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    px = TILE / n
    dx, dy = (xx - n / 2) * px, (yy - n / 2) * px
    r = np.hypot(dx, dy)
    # the eye: a dish 0.2 m across with a cross of bars in it
    dish = (r < 0.1).astype(np.float32)
    bars = dish * ((np.abs(dx) < 0.012) | (np.abs(dy) < 0.012)).astype(np.float32)
    rim = ((r >= 0.1) & (r < 0.118)).astype(np.float32)
    tone = 0.82 + 0.2 * lump + 0.16 * (patch - 0.5) + 0.08 * (grit - 0.5)
    col = srgb(0x2D3033)[None, None, :] * tone[..., None]
    col = col * (1 - dish[..., None]) + srgb(0x0C0D0E)[None, None, :] * dish[..., None]
    col = col * (1 - bars[..., None]) + srgb(0x4A4D50)[None, None, :] * bars[..., None]
    col = col * (1 - rim[..., None]) + srgb(0x3A3D40)[None, None, :] * rim[..., None]
    steel = np.clip(bars + rim, 0, 1)
    orm = np.stack([np.ones_like(r), np.clip(0.9 + 0.08 * (lump - 0.5) - 0.45 * steel, 0, 1), 0.85 * steel], axis=-1)
    hgt = 0.6 * lump + 0.4 * grit - 2.5 * dish + 2.0 * bars
    gx, gy = (np.roll(hgt, -1, axis=1) - np.roll(hgt, 1, axis=1)) / 2, (np.roll(hgt, -1, axis=0) - np.roll(hgt, 1, axis=0)) / 2
    nrm = np.stack([-gx * 1.6, gy * 1.6, np.ones_like(hgt)], axis=-1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    return image("deck_tile", col, True), image("deck_tile_orm", orm, False), image("deck_tile_nrm", nrm * 0.5 + 0.5, False)


# what is painted or let into the deck: color, roughness, metal
PAINTS = {
    "white": (0xC9C8BF, 0.8, 0.0),
    "yellow": (0xC79A1C, 0.8, 0.0),
    "red": (0x9E2B24, 0.8, 0.0),
    "track": (0x54585C, 0.5, 0.7),
    "slot": (0x0B0C0D, 0.7, 0.0),
    "plate": (0x2F3336, 0.6, 0.5),
    "pit": (0x17191B, 0.8, 0.2),
    "jbd": (0x44484B, 0.75, 0.3),
    "cable": (0x2A2C2E, 0.45, 0.9),
}


def worn(name, wear):
    """A plain color worn by the deck's picture (the second uv). The file says it as a skin does: the wear
    is the occlusion's picture, the material's `wear` what it is multiplied by."""
    color, rough, metal = PAINTS[name]
    m = mat(name, color, rough, metal)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    for n in [n for n in nt.nodes if n.type not in ("BSDF_PRINCIPLED", "OUTPUT_MATERIAL")]:
        nt.nodes.remove(n)
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "wear"
    uv.location = (-900, 500)
    tw = nt.nodes.new("ShaderNodeTexImage")
    tw.image = wear
    tw.name = "wear"
    tw.location = (-700, 500)
    nt.links.new(uv.outputs["UV"], tw.inputs["Vector"])
    one = nt.nodes.new("ShaderNodeSeparateColor")
    one.location = (-400, 650)
    nt.links.new(tw.outputs["Color"], one.inputs[0])
    out = nt.nodes.new("ShaderNodeGroup")
    out.node_tree = gltf_output()
    out.location = (-200, 650)
    nt.links.new(one.outputs[0], out.inputs["Occlusion"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.clamp_result = False
    mix.inputs[0].default_value = 1
    mix.inputs[6].default_value = (*(c * WEAR for c in hexc(color)), 1)
    mix.name = "worn_plain"
    mix.location = (-400, 350)
    nt.links.new(tw.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    m["wear"] = WEAR
    return m


def worn_plain(on):
    """For the file a worn color is the color alone (`on`); to look at in Blender, the color times the wear."""
    for m in bpy.data.materials:
        nt = m.node_tree
        if not nt or "worn_plain" not in nt.nodes:
            continue
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        for ln in list(bsdf.inputs["Base Color"].links):
            nt.links.remove(ln)
        if not on:
            nt.links.new(nt.nodes["worn_plain"].outputs[2], bsdf.inputs["Base Color"])


lib_save = save


def save():
    worn_plain(True)
    try:
        return lib_save()
    finally:
        worn_plain(False)


def deck_materials():
    wear = wear_image()
    D = mat("deck", 0x2D3033, 0.9)
    col, orm, nrm = tile_images()
    skin_material(D, col, orm, nrm, wear)
    nt = D.node_tree
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "wear"
    uv.location = (-1250, 700)
    nt.links.new(uv.outputs["UV"], nt.nodes["wear"].inputs["Vector"])
    for name in PAINTS:
        worn(name, wear)


def build_deck():
    clear(["deck"])
    deck_materials()
    m = Mesh()
    holes = [[(q["x0"], q["y0"]), (q["x1"], q["y0"]), (q["x1"], q["y1"]), (q["x0"], q["y1"])] for q in LIFTS.values()]
    surface(m, outline(), holes, markings())
    deck = m.obj("deck", sharp=30, merge=0, recalc=False)
    deck_uv(deck)


# ---------------------------------------------------------------- the elevators
def build_lifts():
    clear(["lift"])
    marks = markings(False)
    for q in LIFTS.values():
        g = 0.07
        x0, x1, y0, y1 = q["x0"] + g, q["x1"] - g, q["y0"] + g, q["y1"] - g
        port = aport(q)
        m = Mesh()
        surface(m, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], [], marks)
        # the platform under its deck: deep where it meets the ship, thin at its outer edge, on two girders
        m.use(mat("hull"))
        zi, zo = (y1, y0) if port else (y0, y1)
        # (its sides go up to the deck, and it has no top of its own: a face a centimeter under the deck's flickered through it from afar)
        if amid(q):
            # in the middle of the deck: a slab that goes down its well, girders under it
            zi = 0.0
            ring = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
            m.add([(x, 0.0, z) for x, z in ring] + [(x, -0.5, z) for x, z in ring], [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)] + [(7, 6, 5, 4)])
            for x in (x0 + 3.0, (x0 + x1) / 2, x1 - 3.0):
                m.box((x, -0.7, 0.0), 0.2, 0.2, (y1 - y0) / 2 - 0.3)
        else:
            ends = [
                [(x, 0.0, zo), (x, -0.5, zo), (x, -1.5, lerp(zi, zo, 0.45)), (x, -1.9, zi), (x, 0.0, zi)]
                for x in (x0, x1)
            ]
            m.add(ends[0] + ends[1], [(j, j + 1, j + 6, j + 5) for j in range(4)] + [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)])
            for x in (x0 + 2.5, x1 - 2.5):
                m.plate([(x - 0.2, -0.4, zi), (x + 0.2, -0.4, zi), (x + 0.2, -2.3, zi), (x - 0.2, -2.3, zi)], (0, 0, (zo - zi) * 0.55))
        # the rails it rides on stay on the ship's side: see build_gear
        ob = m.obj("lift" + q["id"], ((x0 + x1) / 2, 0, zi), (0, -1, 0), sharp=30, merge=0, recalc=False)
        ob["slide"] = True
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        under = [f for f in bm.faces if any(v.co.z < -0.005 for v in f.verts)]
        bmesh.ops.recalc_face_normals(bm, faces=under)
        bm.to_mesh(ob.data)
        bm.free()
        finish(ob.data, 30)
        deck_uv(ob)


# ---------------------------------------------------------------- the catapults' deflectors and shuttles, the wires
def build_cats():
    clear(["jbd", "shuttle", "wire"])
    for c in CATS.values():
        h = c["h"]
        u, a = (math.cos(h), 0, math.sin(h)), (-math.sin(h), 0, math.cos(h))

        def at(d, off, y):
            p = cat_pt(c, d, off)
            return (p[0], y, p[1])

        # six panels side by side, each with its lifting arm under it; hinged at the edge nearer the aircraft
        m = Mesh()
        w = 2 * JBD[2] / 6
        for i in range(6):
            o0, o1 = -JBD[2] + i * w + 0.03, -JBD[2] + (i + 1) * w - 0.03
            m.use(mat("jbd"))
            m.plate([at(-JBD[1], o0, -0.1), at(-JBD[0], o0, -0.1), at(-JBD[0], o1, -0.1), at(-JBD[1], o1, -0.1)], (0, 0.115, 0))
            m.use(mat("track"))
            om = (o0 + o1) / 2
            m.plate([at(-JBD[1] + 0.5, om - 0.12, -0.32), at(-JBD[0] - 0.6, om - 0.12, -0.32), at(-JBD[0] - 0.6, om + 0.12, -0.32), at(-JBD[1] + 0.5, om + 0.12, -0.32)], (0, 0.22, 0))
        ob = m.obj("jbd" + c["id"], at(-JBD[0], 0, 0), (-a[0], 0, -a[2]), sharp=30)
        deck_uv(ob)
        # the shuttle: what the launch bar drops into
        m = Mesh()
        m.use(mat("track"))
        m.loft(
            [
                [at(SHUTTLE + d, -hw, 0.0), at(SHUTTLE + d, hw, 0.0), at(SHUTTLE + d, hw * 0.6, y), at(SHUTTLE + d, -hw * 0.6, y)]
                for d, hw, y in ((-0.55, 0.16, 0.02), (-0.35, 0.2, 0.14), (0.25, 0.2, 0.14), (0.55, 0.12, 0.05))
            ]
        )
        ob = m.obj("shuttle" + c["id"], at(SHUTTLE, 0, 0), u, sharp=30)
        ob["slide"] = True
        deck_uv(ob)
    # the wires across the landing area, held a hand's breadth off the deck
    for i, s in enumerate(DK["LA"]["wires"]):
        m = Mesh()
        m.use(mat("cable"))
        hw = DK["LA"]["half"]
        pts = [la_pt(s, o) for o in (1.6 - hw, 2.4 - hw, -6, 0, 6, hw - 2.4, hw - 1.6)]
        ys = (0.02, 0.09, 0.1, 0.1, 0.1, 0.09, 0.02)
        m.path([(p[0], y, p[1]) for p, y in zip(pts, ys)], 0.022, 6)
        mid = la_pt(s, 0)
        ob = m.obj("wire%d" % (i + 1), (mid[0], 0, mid[1]), sharp=40)
        deck_uv(ob)
