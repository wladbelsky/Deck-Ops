"""The port (7.9): the quay the ship lies at, starboard side to, a pier across the basin with four berths for
her escorts, cranes, sheds, a yard, the town behind. The ship is not in it. Its frame is the ship's own: x from
her stern (0) to her bow (333), z to starboard, her flight deck on y = 0 — the water 19.5 m below. Runs after
escort.py, for the places with no shape and a few small things."""

COLL = "port"
STAGES = ["ground", "quay", "cranes", "yard", "town", "woods", "brows", "finish"]
# the water, the quays' top, the bed the walls stand on
SEA = -19.5
Q, BED = SEA + 3.0, SEA - 7.0
# the quay she lies at: its face; the head of the basin, ahead of her; the pier across it: x0, x1, z0, z1
FACE, HEAD, PIER = 23.0, 420.0, (-40.0, 420.0, -134.0, -110.0)
LAND = (-160.0, 560.0, 300.0)
# a tile of concrete, m
TILE = 12.0
GHOSTS = ()
UNSHADED = ("ground",)
# the stairs to her hangar stand under elevators 1 and 3, which are up in port: taken off when they are not
SHOW = ("brows",)
BROWS = (113.0, 233.5)
POSES = {"turn": {"crane1": 40, "crane2": -35, "crane3": 70}, "rest": {}}
EXTRA = {"sea": SEA, "kind": "port", "quay": Q, "face": FACE}
# berths: where the stern is, the way the bow looks, the way the water is, how long a ship it takes
BERTHS = (
    ((380.0, PIER[3]), (-1, 0), (0, 1), 190.0),
    ((170.0, PIER[3]), (-1, 0), (0, 1), 200.0),
    ((395.0, PIER[2]), (-1, 0), (0, -1), 245.0),
    ((130.0, PIER[2]), (-1, 0), (0, -1), 160.0),
)
LAMPS = []
TAU = 2 * math.pi
# where the town's houses stand (x0, x1, z0, z1): no tree grows through one
HOUSES = []


def colors():
    return {
        "concrete": picture_material("p_concrete", slab_image(), 0.9),
        "asphalt": mat("p_asphalt", 0x3B3D40, 0.95),
        "wall": mat("p_wall", 0x6E706B, 0.9),
        "wet": mat("p_wet", 0x2B332E, 0.6),
        "rubber": mat("p_rubber", 0x151617, 0.9),
        "iron": mat("p_iron", 0x2B2D30, 0.6),
        "yellow": mat("p_yellow", 0xC9A227, 0.6),
        "crane": mat("p_crane", 0xB98A2C, 0.55),
        "white": mat("p_white", 0xD8D8D2, 0.6),
        "shed": mat("p_shed", 0x98A1A6, 0.7),
        "roof": mat("p_roof", 0x585E63, 0.75),
        "glass": mat("p_glass", 0x10181E, 0.2),
        "town": mat("p_town", 0xB1AEA3, 0.85),
        "town2": mat("p_town2", 0x8F8A80, 0.85),
        "brick": mat("p_brick", 0x7C5446, 0.85),
        "tank": mat("p_tank", 0xC9C9C2, 0.5),
        "timber": mat("p_timber", 0x6A5640, 0.9),
        "hill": mat("p_hill", 0x4E5A40, 0.95),
        "hill2": mat("p_hill2", 0x6A6A4A, 0.95),
        "rock": mat("p_rock", 0x77736A, 0.9),
        "tree": mat("p_tree", 0x26402A, 0.9),
        "tree2": mat("p_tree2", 0x35532D, 0.9),
        "tree3": mat("p_tree3", 0x4E6431, 0.9),
        "tile": mat("p_tile", 0x9A4B36, 0.8),
        "red": mat("p_red", 0x8E2B22, 0.6),
        "blue": mat("p_blue", 0x2F5D86, 0.6),
        "green": mat("p_green", 0x3F6B4A, 0.6),
        "gray": mat("p_gray", 0x8D8E8A, 0.6),
        "ochre": mat("p_ochre", 0xB98A2E, 0.6),
        "lamp": mat("p_lamp", 0xFFF2D0, 0.4, emit=2.0),
    }


def slab_image(n=512):
    """A tile of concrete: four slabs with their joints, blotches, a little grit."""
    rs = np.random.RandomState(7)

    def soft(a, k):
        for _ in range(3):
            a = sum(np.roll(a, s, ax) for ax in (0, 1) for s in range(-k, k + 1)) / (2 * (2 * k + 1))
        return a

    lo = np.kron(rs.rand(8, 8), np.ones((n // 8, n // 8)))
    tone = 0.56 + (soft(lo, 20) - 0.5) * 0.12 + (rs.rand(n, n) - 0.5) * 0.045
    i = np.arange(n)
    line = np.minimum(np.minimum(i % (n // 2), (n // 2) - i % (n // 2)), 6) / 6.0
    tone *= 0.7 + 0.3 * np.minimum(line[:, None], line[None, :]) ** 0.6
    return image("p_concrete", np.dstack([tone, tone * 0.99, tone * 0.955]))


def sea_port():
    """For the pictures: the water at its level here."""
    g = bpy.data.objects.get("Ground")
    if g:
        g.hide_render = g.hide_viewport = True
    if "SeaP" not in bpy.data.objects:
        me = bpy.data.meshes.new("SeaP")
        r = 6000
        me.from_pydata([to_b(p) for p in ((-r, SEA, -r), (r, SEA, -r), (r, SEA, r), (-r, SEA, r))], [], [(0, 3, 2, 1)])
        me.materials.append(mat("stage_sea", 0x16323F, 0.16))
        coll(STAGE).objects.link(bpy.data.objects.new("SeaP", me))
    sea = bpy.data.objects["SeaP"]
    sea.hide_render = sea.hide_viewport = False
    bpy.data.objects["ShotCam"].data.clip_end = 6000


def along(m, a, b, fn):
    """What stands along a quay's edge from a to b (x, z), the water on the right hand: `fn(q, length)` makes it
    along x from 0 with the water toward +z; it is turned and put in its place."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    ln = math.hypot(dx, dz)
    q = Mesh()
    fn(q, ln)
    q.turn((0, 0, 0), (0, 1, 0), math.atan2(-dz, dx) / DEG)
    q.move((a[0], 0, a[1]))
    m.take(q)


def steps(a, b, step):
    n = max(1, int(round((b - a) / step)))
    return [a + (b - a) * (i + 0.5) / n for i in range(n)]


# ---------------------------------------------------------------- the ground
def slab(m, P, x0, x1, z0, z1, top="concrete", y=None):
    """A piece of made ground: its top, laid with the tile by where it lies, and its walls down to the bed."""
    y = Q if y is None else y
    a, b, c, d = (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)
    m.use(P[top])
    m.add([a, b, c, d], [(0, 3, 2, 1)], uv=[[(p[0] / TILE, p[2] / TILE) for p in (a, d, c, b)]])
    for p, q in ((a, b), (b, c), (c, d), (d, a)):
        for key, y0, y1 in (("wall", y, SEA + 0.5), ("wet", SEA + 0.5, BED)):
            m.use(P[key])
            m.add([(p[0], y0, p[2]), (q[0], y0, q[2]), (q[0], y1, q[2]), (p[0], y1, p[2])], [(0, 1, 2, 3)])


def build_ground():
    clear()
    sea_port()
    P = colors()
    m = Mesh()
    x0, x1, z1 = LAND
    slab(m, P, x0, x1, FACE, 64.0)
    slab(m, P, x0, x1, 64.0, z1, "asphalt")
    slab(m, P, HEAD, x1, -200.0, FACE)
    slab(m, P, PIER[0], PIER[1], PIER[2], PIER[3])
    # the hills behind the town
    xs, zs, H = terrain()
    for j in range(len(zs) - 1):
        for i in range(len(xs) - 1):
            a, b, c, d = [(xs[i + di], H[j + dj][i + di], zs[j + dj]) for dj, di in ((0, 0), (0, 1), (1, 1), (1, 0))]
            for tri in ((a, d, c), (a, c, b)):
                m.use(P[cover(tri)])
                m.add(list(tri), [(0, 1, 2)])
    m.obj("ground", sharp=30, recalc=False)
    for i, (at, head, out, room) in enumerate(BERTHS):
        ob = point("berth%d" % (i + 1), (at[0] + 0.0, SEA, at[1] + out[1] * 0.6), "berth")
        ob["head"], ob["out"], ob["room"] = [float(v) for v in head], [float(v) for v in out], float(room)


# ---------------------------------------------------------------- the hills
def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def hill(x, z):
    """The land's height behind the yard: it rises from the yard's far edge and out of the water beyond the
    land's ends, and falls back into the sea far behind."""
    x0, x1, z1 = LAND
    t = z - z1
    side = max(x0 - x, x - x1, 0.0)
    foot = lerp(Q, BED, max(smooth(side / 60.0), smooth((t - 520) / 110.0)))
    ridge = 36 + 16 * math.sin(x * 0.011 + 1.3) + 11 * math.sin(x * 0.027 + 0.4) + 9 * math.sin(z * 0.019 + x * 0.006)
    ridge += 6 * math.sin(x * 0.05 + z * 0.043)
    far = 1 + 0.4 * smooth((t - 170) / 200.0) - 0.45 * smooth((t - 400) / 160.0)
    ends = smooth(1 - (side - 20) / 230.0) ** 1.5
    return foot + smooth(t / 180.0) * ridge * far * ends * smooth((640 - t) / 130.0)


def terrain(step=32.0):
    x0, x1, z1 = LAND
    xs = list(np.arange(x0 - 256, x1 + 257, step))
    zs = list(np.arange(z1, z1 + 641, step))
    return xs, zs, [[hill(x, z) for x in xs] for z in zs]


def height(T, x, z):
    """The hills' height at a point, as their triangles have it."""
    xs, zs, H = T
    step = xs[1] - xs[0]
    i, j = int((x - xs[0]) // step), int((z - zs[0]) // step)
    if not (0 <= i < len(xs) - 1 and 0 <= j < len(zs) - 1):
        return None
    u, v = (x - xs[i]) / step, (z - zs[j]) / step
    a, b, c, d = H[j][i], H[j][i + 1], H[j + 1][i + 1], H[j + 1][i]
    return a + u * (b - a) + v * (c - b) if u >= v else a + v * (d - a) + u * (c - d)


def steep(T, x, z, e=6.0):
    """How far the hills are from level at a point: 0 level ground, 1 a wall."""
    hs = [height(T, x + dx, z + dz) for dx, dz in ((e, 0), (-e, 0), (0, e), (0, -e))]
    if None in hs:
        return 1.0
    g = math.hypot(hs[0] - hs[1], hs[2] - hs[3]) / (2 * e)
    return g / math.sqrt(1 + g * g)


def grove(x, z):
    """Where woods grow: more than 0 in a wood, less in the open."""
    return math.sin(x * 0.013 + 2.0) + math.sin(z * 0.021 + x * 0.004) + 0.6 * math.sin(x * 0.041 - z * 0.03) + 0.35


def cover(tri):
    """What a piece of the hills is covered with: by its height, its slope and where it lies."""
    x, y, z = [sum(p[k] for p in tri) / 3 for k in range(3)]
    n = vunit(vcross(vsub(tri[1], tri[0]), vsub(tri[2], tri[0])))
    if y < SEA + 0.4:
        return "wet"
    if abs(n[1]) < 0.74 or y < SEA + 2.0:
        return "rock"
    return "hill" if grove(x, z) > -0.5 else "hill2"


def tree(m, P, at, h, r, fir, turn=0.0, n=5):
    """A tree of a few triangles: a fir is two cones, another a round crown that narrows to the ground."""
    x, y, z = at
    ring = lambda yy, rr: [(x + rr * math.cos(turn + k * TAU / n), yy, z + rr * math.sin(turn + k * TAU / n)) for k in range(n)]
    up = [((k + 1) % n, k, n) for k in range(n)]
    if fir:
        m.add(ring(y - 0.6, r) + [(x, y + h * 0.7, z)], up)
        m.add(ring(y + h * 0.42, r * 0.66) + [(x, y + h, z)], up)
    else:
        lo, hi = ring(y + h * 0.34, r * 0.9), ring(y + h * 0.72, r * 0.78)
        m.add(lo + [(x, y - 0.6, z)], [(k, (k + 1) % n, n) for k in range(n)])
        m.add(lo + hi, [((k + 1) % n, k, n + k, n + (k + 1) % n) for k in range(n)])
        m.add(hi + [(x, y + h, z)], up)


def build_woods():
    clear(["port.woods", "port.trees"])
    P = colors()
    # (the trees are a mesh of their own, with no sharp edge: a third of the corners, and softer to look at)
    m, w = Mesh(), Mesh()
    rs = np.random.RandomState(31)
    T = terrain()
    x0, x1, z1 = LAND
    greens = ("tree", "tree2", "tree3")
    # the woods on the slopes: thick near the town, thinner where nobody sees one tree from another
    for _ in range(2900):
        x, z = lerp(x0 - 230, x1 + 230, rs.rand()), z1 + 3 + 440 * rs.rand() ** 1.25
        g, y = grove(x + 9 * rs.randn(), z + 9 * rs.randn()), height(T, x, z)
        thin = 1 - 0.7 * smooth((z - z1 - 150) / 260.0)
        if y is None or y < SEA + 2.5 or g < 0 or rs.rand() > thin * min(1.0, 0.25 + g * 0.6) or steep(T, x, z) > 0.62:
            continue
        big = 1 + 0.45 * smooth((z - z1 - 150) / 200.0)
        fir = rs.rand() < 0.55 + 0.35 * smooth((y - Q - 30) / 30.0)
        w.use(P[greens[0 if fir else int(rs.randint(1, 3))]])
        tree(w, P, (x, y, z), (11 + 8 * rs.rand()) * big, ((2.6 if fir else 3.6) + 1.4 * rs.rand()) * big, fir, rs.rand() * TAU, 5 if fir else 4)
    # a village on the lower slopes
    put = []
    for _ in range(600):
        x, z = lerp(x0 + 10, x1 - 10, rs.rand()), z1 + 12 + 190 * rs.rand()
        y = height(T, x, z)
        if len(put) > 33 or steep(T, x, z, 8.0) > 0.3 or grove(x, z) > 0.25 or any(abs(x - a) < 16 and abs(z - b) < 13 for a, b in put):
            continue
        put.append((x, z))
        a, b, e = 4.5 + 3 * rs.rand(), 3.2 + 1.2 * rs.rand(), 3.0 + 3.2 * int(rs.randint(0, 2))
        box_on(m, P, ("white", "town", "town2")[int(rs.randint(0, 3))], x, z, y - 2.5, a, (e + 2.5) / 2, b)
        m.use(P["tile" if rs.rand() < 0.75 else "roof"])
        m.loft([[(xx, y + e - 0.05, z - b - 0.4), (xx, y + e + b * 0.75, z), (xx, y + e - 0.05, z + b + 0.4)] for xx in (x - a - 0.4, x + a + 0.4)])
    # trees in the town: a row behind the sheds, a row along the town's edge, some between the houses
    spots = [(float(x), 131.0) for x in range(-150, 301, 12)] + [(float(x), 208.0) for x in range(-150, 551, 14)]
    spots += [(lerp(x0 + 8, x1 - 8, rs.rand()), lerp(212.0, z1 - 4, rs.rand())) for _ in range(150)]
    for x, z in spots:
        if any(a - 4 < x < b + 4 and c - 4 < z < d + 4 for a, b, c, d in HOUSES):
            continue
        if 296 < x < 400 and 140 < z < 196 or 432 < x < 540 and 126 < z < 174 or -150 < x < -90 and 250 < z < 276:
            continue
        w.use(P[greens[int(rs.randint(1, 3))]])
        tree(w, P, (x + rs.randn(), Q, z + rs.randn()), 7 + 5 * rs.rand(), 2.6 + 1.4 * rs.rand(), False, rs.rand() * TAU)
    m.obj("port.woods", sharp=50)
    w.obj("port.trees", sharp=180)


# ---------------------------------------------------------------- along the water
def bollard(m, P, at):
    m.use(P["iron"])
    m.spin(at, (0, 1, 0), [(0.0, 0.32), (0.55, 0.25), (0.75, 0.45)], 5)


def edge(m, P, a, b, fenders=12.0, posts=20.0):
    """A quay's edge: the curb, the yellow line, fenders down the wall, the posts lines are made fast to."""

    def fn(q, ln):
        q.use(P["timber"])
        q.box((ln / 2, Q + 0.14, -0.2), ln / 2, 0.14, 0.2)
        q.use(P["yellow"])
        q.box((ln / 2, Q + 0.015, -1.9), ln / 2, 0.015, 0.12)
        q.use(P["rubber"])
        for x in steps(0, ln, fenders) if fenders else ():
            q.box((x, Q - 1.5, 0.3), 0.5, 1.7, 0.3)
        for x in steps(0, ln, posts) if posts else ():
            bollard(q, P, (x, Q, -1.0))

    along(m, a, b, fn)


def mast(m, P, at, hgt=30.0, arm=2.2):
    """A light mast; gives where its lamps are."""
    m.use(P["gray"])
    m.tube(at, vadd(at, (0, hgt, 0)), 0.45 if hgt > 20 else 0.2, 0.2 if hgt > 20 else 0.12, n=6)
    m.box(vadd(at, (0, hgt, 0)), 0.25, 0.2, arm)
    m.use(P["lamp"])
    for z in (-arm + 0.4, -0.7, 0.7, arm - 0.4):
        m.box(vadd(at, (0, hgt - 0.28, z)), 0.35, 0.1, 0.3)
    LAMPS.append(vadd(at, (0, hgt - 0.5, 0)))


def build_quay():
    clear(["port"])
    del LAMPS[:]
    P = colors()
    m = Mesh()
    x0, x1, z1 = LAND
    edge(m, P, (HEAD, FACE), (x0 + 4, FACE))
    edge(m, P, (HEAD, PIER[3]), (HEAD, FACE))
    edge(m, P, (PIER[0], PIER[3]), (HEAD, PIER[3]))
    edge(m, P, (HEAD, PIER[2]), (PIER[0], PIER[2]))
    edge(m, P, (PIER[0], PIER[2]), (PIER[0], PIER[3]), 0, 8.0)
    # the rafts that hold her off the quay, so that her deck's overhang clears it
    for x in (48.0, 108.0, 168.0, 228.0, 282.0):
        m.use(P["iron"])
        m.box((x, SEA + 0.35, FACE - 1.35), 7.0, 0.75, 1.15)
        m.use(P["yellow"])
        for dx in (-6.4, 6.4):
            m.box((x + dx, SEA + 1.2, FACE - 1.35), 0.25, 0.25, 1.15)
    # the cranes' rails, the pipes that bring her fuel, water and steam, the road's lines
    m.use(P["iron"])
    for z in (42.0, 54.0):
        m.box((150.0, Q + 0.04, z), 250.0, 0.04, 0.1)
    for z, r in ((27.2, 0.26), (27.9, 0.18), (28.5, 0.18)):
        m.use(P["gray" if r > 0.2 else "wall"])
        m.tube((0.0, Q + 0.6, z), (330.0, Q + 0.6, z), r, n=6)
    m.use(P["iron"])
    for x in steps(0, 330, 15):
        m.box((x, Q + 0.18, 27.8), 0.2, 0.18, 1.0)
    for x in (30.0, 95.0, 160.0, 215.0, 300.0):
        # where the pipes rise for her hoses
        m.use(P["red"])
        m.box((x, Q + 1.0, 26.2), 0.6, 1.0, 0.45)
        m.use(P["iron"])
        m.tube((x, Q + 1.4, 26.2), (x, Q + 1.4, 24.4), 0.16, n=6)
    m.use(P["white"])
    for x in steps(x0 + 10, x1 - 10, 14):
        m.box((x, Q + 0.015, 70.0), 2.5, 0.015, 0.1)
    for z in (66.0, 74.0):
        m.box(((x0 + x1) / 2, Q + 0.015, z), (x1 - x0) / 2 - 6, 0.015, 0.08)
    # light for the night's work: tall masts behind the cranes and in the yard, short ones down the pier
    for x in (-120, -40, 40, 120, 200, 280, 360, 440):
        mast(m, P, (float(x), Q, 61.0))
    for x, z in ((0, 180), (160, 180), (320, 136), (490, 60), (490, -120)):
        mast(m, P, (float(x), Q, float(z)))
    for x in (0, 80, 160, 240, 320, 400):
        mast(m, P, (float(x) + 10, Q, (PIER[2] + PIER[3]) / 2), 12.0, 1.4)
    # the light at the pier's end
    c = (PIER[0] + 4.0, Q, (PIER[2] + PIER[3]) / 2)
    m.use(P["white"])
    m.tube(c, vadd(c, (0, 7.0, 0)), 0.9, 0.6, n=8)
    m.use(P["red"])
    m.tube(vadd(c, (0, 7.0, 0)), vadd(c, (0, 8.6, 0)), 0.75, 0.75, n=8)
    m.use(P["lamp"])
    m.box(vadd(c, (0, 9.0, 0)), 0.35, 0.4, 0.35)
    LAMPS.append(vadd(c, (0, 9.0, 0)))
    # two harbor tugs at the basin's head
    tug(m, P, (HEAD - 5.6, -30.0), 90)
    tug(m, P, (HEAD - 5.6, -68.0), 90)
    m.obj("port", sharp=30)
    points("lamp", LAMPS)


def tug(m, P, at, turn):
    """A harbor tug, 28 m: afloat, its bow turned `turn` degrees from the ship's toward starboard."""
    q = Mesh()
    rows = ((-14, 3.2, 2.2), (-10, 4.3, 2.0), (0, 4.6, 2.0), (8, 4.0, 2.4), (12.5, 2.2, 3.0), (14, 0.4, 3.3))
    q.use(P["iron"])
    q.loft([[(x, -1.6, 0.0), (x, -0.2, w), (x, y, w * 1.04), (x, y, -w * 1.04), (x, -0.2, -w)] for x, w, y in rows])
    q.use(P["red"])
    q.box((-1.0, 2.25, 0), 9.0, 0.06, 3.6)
    q.use(P["white"])
    q.box((1.0, 3.6, 0), 5.0, 1.3, 2.9)
    q.box((3.0, 6.1, 0), 2.6, 1.2, 2.3)
    q.use(P["glass"])
    q.box((3.0, 6.35, 0), 2.66, 0.45, 2.36)
    q.use(P["ochre"])
    q.tube((-2.2, 4.9, 0), (-2.6, 8.4, 0), 0.8, 0.7, n=8)
    q.use(P["iron"])
    q.tube((3.0, 7.3, 0), (3.0, 11.0, 0), 0.12, 0.06, n=5)
    q.tube((-9.0, 2.3, 0), (-9.0, 3.3, 0), 0.5, n=8)
    q.use(P["rubber"])
    q.box((13.6, 2.3, 0), 0.5, 0.9, 1.5)
    q.turn((0, 0, 0), (0, 1, 0), -turn)
    q.move((at[0], SEA, at[1]))
    m.take(q)


# ---------------------------------------------------------------- the cranes
def crane_on_rails(m, P, name, at, gauge=12.0, wheel=10.0, leg=15.0, jib=36.0, up=52.0, yaw=90.0):
    """A portal crane: the gate it stands on goes to m; its house and jib are a part of their own that turns
    about the post (`yaw`: 0 looks to the bow, 90 to port — at the ship)."""
    x, y, z = at
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.use(P["crane"])
            m.box((x + sx * wheel / 2, y + (leg + 1.2) / 2, z + sz * gauge / 2), 0.5, (leg - 1.2) / 2, 0.5)
            m.use(P["iron"])
            m.box((x + sx * wheel / 2, y + 0.6, z + sz * gauge / 2), 1.7, 0.6, 0.45)
    m.use(P["crane"])
    for sz in (-1, 1):
        m.box((x, y + 1.7, z + sz * gauge / 2), wheel / 2, 0.35, 0.4)
        m.path([(x - wheel / 2, y + 2.0, z + sz * gauge / 2), (x, y + leg - 0.6, z + sz * gauge / 2), (x + wheel / 2, y + 2.0, z + sz * gauge / 2)], 0.22, n=4)
    m.box((x, y + leg, z), wheel / 2 + 0.7, 0.6, gauge / 2 + 0.7)
    m.use(P["iron"])
    m.tube((x, y + leg + 0.6, z), (x, y + leg + 2.0, z), 2.4, n=12)
    pivot = (x, y + leg + 2.0, z)
    q = Mesh()
    q.use(P["white"])
    q.box((-2.6, 2.4, 0), 4.6, 2.2, 2.6)
    q.use(P["roof"])
    q.box((-2.6, 4.7, 0), 4.8, 0.12, 2.8)
    q.use(P["iron"])
    q.box((-8.2, 1.6, 0), 1.2, 1.4, 2.4)
    q.use(P["glass"])
    q.box((3.0, 1.9, 1.9), 1.2, 1.0, 0.9)
    q.use(P["crane"])
    q.box((3.0, 0.75, 1.9), 1.3, 0.15, 1.0)
    head = (-3.0, 15.5, 0.0)
    for sz in (-1, 1):
        q.tube((0.5, 4.8, sz * 1.9), head, 0.26, n=4)
        q.tube((-6.5, 4.8, sz * 1.9), head, 0.2, n=4)
    c, s = math.cos(up * DEG), math.sin(up * DEG)
    foot = (1.8, 3.4, 0.0)
    tip = vadd(foot, (jib * c, jib * s, 0))
    lo = [(vadd(foot, (0, 0, sz * 1.3)), vadd(tip, (0, 0, sz * 0.35))) for sz in (-1, 1)]
    hi = (vadd(foot, (-1.6 * s, 1.6 * c, 0)), vadd(tip, (-0.5 * s, 0.5 * c, 0)))
    for a, b in lo + [hi]:
        q.path([a, b], [0.3, 0.16], n=4)
    n = 7
    for i in range(n + 1):
        t = i / n
        a, b, top = vmix(lo[0][0], lo[0][1], t), vmix(lo[1][0], lo[1][1], t), vmix(hi[0], hi[1], t)
        q.tube(a, b, 0.11, n=4)
        if i < n:
            t2 = (i + 1) / n
            q.tube(top, vmix(lo[i % 2][0], lo[i % 2][1], t2), 0.1, n=4)
            q.tube(top, vmix(lo[1 - i % 2][0], lo[1 - i % 2][1], t), 0.1, n=4)
    for t in (0.55, 0.98):
        q.tube(head, vmix(hi[0], hi[1], t), 0.07, n=4)
    q.use(P["iron"])
    q.tube(tip, vadd(tip, (0, -jib * 0.3, 0)), 0.06, n=4)
    q.box(vadd(tip, (0, -jib * 0.3 - 0.5, 0)), 0.35, 0.5, 0.25)
    q.turn((0, 0, 0), (0, 1, 0), yaw)
    q.move(pivot)
    q.obj(name, pivot, (0, 1, 0), sharp=30)


def build_cranes():
    clear(["port.cranes", "crane"])
    P = colors()
    m = Mesh()
    crane_on_rails(m, P, "crane1", (80.0, Q, 48.0), yaw=112)
    crane_on_rails(m, P, "crane2", (276.0, Q, 48.0), yaw=64)
    crane_on_rails(m, P, "crane3", (205.0, Q, (PIER[2] + PIER[3]) / 2), gauge=9.0, wheel=8.0, leg=10.0, jib=26.0, up=47.0, yaw=205)
    m.obj("port.cranes", sharp=30)


# ---------------------------------------------------------------- the yard
def shed(m, P, x0, x1, z0, z1, eave, ridge, doors=3, wall="shed"):
    """A shed with its ridge along x: doors and a strip of windows on the wall that looks at the quay."""
    m.use(P[wall])
    m.box(((x0 + x1) / 2, Q + eave / 2, (z0 + z1) / 2), (x1 - x0) / 2, eave / 2, (z1 - z0) / 2)
    m.use(P["roof"])
    zc = (z0 + z1) / 2
    m.loft([[(x, Q + eave - 0.05, z0 - 0.6), (x, Q + ridge, zc), (x, Q + eave - 0.05, z1 + 0.6)] for x in (x0 - 0.6, x1 + 0.6)])
    for x in steps(x0, x1, 18):
        m.box((x, Q + ridge + 0.3, zc), 1.2, 0.45, 0.9)
    hgt = min(eave - 1.5, 6.5)
    for x in steps(x0, x1, (x1 - x0) / doors):
        m.use(P["iron"])
        m.box((x, Q + hgt / 2, z0 - 0.04), min(4.5, (x1 - x0) / doors / 2 - 2), hgt / 2, 0.08)
    m.use(P["glass"])
    m.box(((x0 + x1) / 2, Q + eave - 0.9, z0 - 0.03), (x1 - x0) / 2 - 2.5, 0.45, 0.06)
    m.box(((x0 + x1) / 2, Q + eave - 0.9, z1 + 0.03), (x1 - x0) / 2 - 2.5, 0.45, 0.06)


def offices(m, P, x0, x1, z0, z1, floors, wall="town"):
    """A house of offices: a band of windows a floor on its long walls."""
    h = floors * 3.6 + 1.0
    m.use(P[wall])
    m.box(((x0 + x1) / 2, Q + h / 2, (z0 + z1) / 2), (x1 - x0) / 2, h / 2, (z1 - z0) / 2)
    m.use(P["glass"])
    for i in range(floors):
        for z in (z0 - 0.03, z1 + 0.03):
            m.box(((x0 + x1) / 2, Q + 2.3 + i * 3.6, z), (x1 - x0) / 2 - 1.2, 0.75, 0.06)
    m.use(P["roof"])
    m.box(((x0 + x1) / 2, Q + h + 0.2, (z0 + z1) / 2), (x1 - x0) / 2 + 0.3, 0.2, (z1 - z0) / 2 + 0.3)
    m.use(P["gray"])
    m.box((x0 + 6, Q + h + 1.2, (z0 + z1) / 2), 2.5, 0.9, 2.0)
    return h


def box_on(m, P, key, x, z, y, hx, hy, hz):
    m.use(P[key])
    m.box((x, y + hy, z), hx, hy, hz)


def truck(m, P, x, z, turn, load="gray"):
    """A lorry with a trailer, its cab `turn` degrees from the bow's way toward starboard."""
    q = Mesh()
    q.use(P["iron"])
    q.box((-0.5, 0.95, 0), 6.6, 0.2, 1.05)
    for wx in (5.0, 2.4, -3.6, -4.9, -6.2):
        q.tube((wx, 0.52, -1.25), (wx, 0.52, 1.25), 0.52, n=8)
    q.use(P["white"])
    q.box((5.0, 2.2, 0), 1.1, 1.2, 1.2)
    q.use(P["glass"])
    q.box((5.75, 2.75, 0), 0.38, 0.45, 1.1)
    if load:
        q.use(P[load])
        q.box((-1.5, 2.45, 0), 6.1, 1.3, 1.22)
    q.turn((0, 0, 0), (0, 1, 0), -turn)
    q.move((x, Q, z))
    m.take(q)


def car(m, P, x, z, turn, key):
    q = Mesh()
    q.use(P[key])
    q.box((0, 0.65, 0), 2.2, 0.4, 0.9)
    q.use(P["glass"])
    q.box((-0.2, 1.3, 0), 1.15, 0.28, 0.8)
    q.use(P["rubber"])
    q.box((0, 0.2, 0), 1.5, 0.2, 0.92)
    q.turn((0, 0, 0), (0, 1, 0), -turn)
    q.move((x, Q, z))
    m.take(q)


def forklift(m, P, x, z, turn):
    q = Mesh()
    q.use(P["yellow"])
    q.box((-0.3, 0.8, 0), 1.2, 0.5, 0.6)
    q.use(P["iron"])
    q.box((-0.4, 1.9, 0), 0.7, 0.06, 0.6)
    for sz in (-0.5, 0.5):
        q.box((0.95, 1.5, sz), 0.07, 1.5, 0.07)
        q.box((1.6, 0.2, sz * 0.7), 0.65, 0.04, 0.08)
        q.box((-0.9, 1.4, sz), 0.05, 0.5, 0.05)
    q.use(P["rubber"])
    q.box((-0.2, 0.3, 0), 1.0, 0.3, 0.66)
    q.turn((0, 0, 0), (0, 1, 0), -turn)
    q.move((x, Q, z))
    m.take(q)


BOXES = ("red", "blue", "green", "gray", "ochre", "white")


def build_yard():
    clear(["port.yard"])
    P = colors()
    m = Mesh()
    rs = np.random.RandomState(5)
    # three transit sheds behind the cranes, the workshop, the offices, the gate
    for x0 in (-20.0, 90.0, 200.0):
        shed(m, P, x0, x0 + 90, 86.0, 118.0, 9.0, 13.5)
    shed(m, P, 320.0, 384.0, 84.0, 126.0, 15.0, 20.0, 2, "town2")
    h = offices(m, P, -116.0, -62.0, 90.0, 107.0, 4)
    m.use(P["gray"])
    m.tube((-58.0, Q, 88.0), (-58.0, Q + 14.0, 88.0), 0.12, 0.06, n=5)
    offices(m, P, 400.0, 432.0, 92.0, 104.0, 2, "brick")
    box_on(m, P, "white", -150.0, 70.0, Q, 2.0, 1.4, 2.0)
    box_on(m, P, "red", -150.0, 70.0, Q + 2.8, 2.6, 0.12, 2.6)
    # the tower that watches the basin, at its head
    box_on(m, P, "town", 470.0, -60.0, Q, 2.6, 13.0, 2.6)
    box_on(m, P, "glass", 470.0, -60.0, Q + 26.0, 3.8, 1.5, 3.8)
    box_on(m, P, "roof", 470.0, -60.0, Q + 29.0, 4.4, 0.25, 4.4)
    m.use(P["gray"])
    m.tube((470.0, Q + 29.5, -60.0), (470.0, Q + 36.0, -60.0), 0.14, 0.05, n=5)
    # fuel: three tanks inside their wall
    for x in (456.0, 486.0, 516.0):
        m.use(P["tank"])
        m.spin((x, Q, 150.0), (0, 1, 0), [(0.0, 11.0), (13.0, 11.0), (14.6, 0.6)], 16)
        m.use(P["gray"])
        m.path([(x + 11.3, Q, 150.0), (x + 11.3, Q + 13.2, 150.0), (x + 9.0, Q + 13.6, 150.0)], 0.14, n=4)
    m.use(P["wall"])
    for a, b, c, d in ((486.0, 134.5, 46.0, 0.25), (486.0, 165.5, 46.0, 0.25), (440.0, 150.0, 0.25, 15.5), (532.0, 150.0, 0.25, 15.5)):
        m.box((a, Q + 0.7, b), c, 0.7, d)
    # the boxes: a yard of them, and a few under the forward crane
    for r, z in enumerate((150.0, 152.7, 161.0, 163.7, 172.0, 174.7, 183.0, 185.7)):
        for i in range(6):
            for k in range(int(rs.randint(0, 4))):
                box_on(m, P, BOXES[int(rs.randint(0, 5))], 316.0 + i * 12.8, z, Q + k * 2.6, 6.05, 1.3, 1.22)
    for x, z, k in ((252.0, 58.5, 0), (252.0, 58.5, 1), (265.0, 58.5, 0), (298.0, 46.0, 0), (298.0, 48.7, 0), (298.0, 46.0, 1)):
        box_on(m, P, BOXES[(int(x) + k) % 5], x, z, Q + k * 2.6, 6.05, 1.3, 1.22)
    # stores for her on the quay: crates and pallets by the stairs and under the after crane
    for x, z in ((100.0, 34.0), (103.5, 34.0), (100.0, 37.0), (124.0, 33.0), (127.0, 35.5), (222.0, 34.0), (225.5, 34.0), (244.0, 33.0), (62.0, 46.0), (65.5, 46.0), (62.0, 49.0), (70.0, 50.0)):
        box_on(m, P, ("timber", "gray", "ochre")[int(rs.randint(0, 3))], x, z, Q, 1.3, 0.5 + 0.5 * int(rs.randint(1, 3)), 1.1)
    for x, z, t, load in ((30.0, 68.0, 0, "blue"), (150.0, 72.0, 180, "red"), (246.0, 50.0, 90, None), (350.0, 138.0, 0, "green"), (128.0, 78.0, 90, "white"), (455.0, 0.0, 90, "gray"), (-90.0, 72.0, 180, "white")):
        truck(m, P, x, z, t, load)
    for i in range(14):
        if i not in (3, 9):
            car(m, P, -114.0 + i * 3.6, 116.0, 90, ("white", "gray", "red", "blue", "iron")[i % 5])
    for x, z, t in ((106.0, 38.0, 200), (228.0, 37.0, 160), (66.0, 53.0, 30), (300.0, 54.0, 270), (150.0, 82.0, 90)):
        forklift(m, P, x, z, t)
    # stores on the pier, for her escorts
    for x in (40.0, 130.0, 250.0, 340.0):
        z = (PIER[2] + PIER[3]) / 2
        box_on(m, P, "timber", x, z, Q, 1.3, 1.0, 1.1)
        box_on(m, P, "gray", x + 3.2, z + 1.0, Q, 1.3, 0.6, 1.1)
        box_on(m, P, BOXES[int(x) % 5], x + 14.0, z, Q, 3.0, 1.3, 1.22)
    truck(m, P, 300.0, (PIER[2] + PIER[3]) / 2 + 2.0, 180, "ochre")
    m.obj("port.yard", sharp=30)


# ---------------------------------------------------------------- the town
def build_town():
    clear(["port.town"])
    P = colors()
    m = Mesh()
    rs = np.random.RandomState(23)
    x0, x1, z1 = LAND
    del HOUSES[:]
    for i in range(46):
        x, z = lerp(x0 + 20, x1 - 20, rs.rand()), lerp(215.0, z1 - 12, rs.rand())
        if 300 < x < 410 and z < 200 or 436 < x < 540 and z < 175:
            continue
        a, b, h = 6 + 12 * rs.rand(), 5 + 7 * rs.rand(), 6 + 16 * rs.rand() ** 2
        key = ("town", "town2", "brick", "town")[int(rs.randint(0, 4))]
        box_on(m, P, key, x, z, Q, a, h / 2, b)
        HOUSES.append((x - a, x + a, z - b, z + b))
        box_on(m, P, "roof", x, z, Q + h, a + 0.3, 0.2, b + 0.3)
        m.use(P["glass"])
        for k in range(int(h // 3.4)):
            m.box((x, Q + 2.2 + k * 3.4, z - b - 0.03), a - 1.0, 0.6, 0.05)
    # the power station's chimney, with its bands
    c = (-128.0, Q, 262.0)
    m.use(P["town"])
    m.tube(c, vadd(c, (0, 60.0, 0)), 3.0, 1.9, n=10)
    m.use(P["red"])
    for y in (44.0, 54.0):
        m.tube(vadd(c, (0, y, 0)), vadd(c, (0, y + 4.0, 0)), 2.45 - (y - 44) * 0.018 + 0.05, 2.3 - (y - 44) * 0.018 + 0.05, n=10)
    box_on(m, P, "town2", -104.0, 262.0, Q, 16.0, 9.0, 12.0)
    HOUSES.append((-132.0, -88.0, 250.0, 274.0))
    m.obj("port.town", sharp=30)


# ---------------------------------------------------------------- the way aboard
def build_brows():
    clear(["brows"])
    P = colors()
    m = Mesh()
    top = -10.5
    for x in BROWS:
        z0, z1 = FACE + 2.0, FACE + 8.0
        m.use(P["gray"])
        for sx in (-1.6, 1.6):
            for z in (z0, z1):
                m.box((x + sx, (Q + top + 1.1) / 2, z), 0.12, (top + 1.1 - Q) / 2, 0.12)
        levels = [Q + (top - Q) * k / 3 for k in range(4)]
        for i, y in enumerate(levels[1:]):
            m.box((x, y - 0.06, (z0 + z1) / 2), 1.7, 0.06, (z1 - z0) / 2 + 0.1)
        m.use(P["iron"])
        for i in range(3):
            a, b = (z0 + 0.6, z1 - 0.6) if i % 2 == 0 else (z1 - 0.6, z0 + 0.6)
            sx = -0.8 if i % 2 == 0 else 0.8
            m.plate([(x + sx - 0.7, levels[i], a), (x + sx + 0.7, levels[i], a), (x + sx + 0.7, levels[i + 1], b), (x + sx - 0.7, levels[i + 1], b)], (0, -0.12, 0))
        # the bridge to her side, under the elevator, with the cloth along its rails
        m.use(P["gray"])
        m.box((x, top - 0.08, (z0 + 20.6) / 2), 1.0, 0.08, (z0 - 20.6) / 2)
        for sx in (-1.0, 1.0):
            m.use(P["gray"])
            m.box((x + sx, top + 1.05, (z0 + 20.6) / 2), 0.04, 0.04, (z0 - 20.6) / 2)
            m.use(P["white"])
            m.box((x + sx, top + 0.5, (z0 + 20.6) / 2), 0.02, 0.45, (z0 - 20.6) / 2 - 0.1)
        for z in (z0, z1):
            for y in levels[1:]:
                m.use(P["gray"])
                m.box((x, y + 1.0, z), 1.7, 0.04, 0.04)
    m.obj("brows", sharp=30)


def build_finish():
    join("port")
    sea = bpy.data.objects.get("SeaP")
    if sea:
        sea.hide_render = True
    shade(samples=32, keep=0.6)
    if sea:
        sea.hide_render = False
