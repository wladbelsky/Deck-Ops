"""The ship's island, what stands along her sides, her number and her name, the baked shadows.

Run after ship.py in the same namespace. The island stands on the place the deck keeps for it
(`DK["island"]`): three tiers of houses with their bridges' windows, the tower that looks over the deck, a
mast, two aerials that turn (`radar`, `radar2`)."""

IS = DK["island"]
# the island's own walls, inside the place the deck keeps for it
IX0, IX1, IZ0, IZ1 = IS["x0"] + 0.6, IS["x1"] - 0.6, IS["y0"] + 1.6, IS["y1"] - 0.4
MAST = (151.5, 27.6)
if not OWN:
    # her close-in guns turn (`build_gear`): 0 is as the file has them, and they cast no baked shadow
    POSES["ready"].update({"gun%d" % i: 0 for i in (1, 2, 3, 4)})
    GHOSTS = tuple(GHOSTS) + ("gun1", "gun2", "gun3", "gun4")


def house(m, x0, x1, z0, z1, y0, y1, c=0.7, dx=0.0, dz=0.0):
    """A house: a box with its corners cut by c, drawn in by (dx, dz) at its top."""

    def ring(y, k):
        a, b, p, q = x0 + dx * k, x1 - dx * k, z0 + dz * k, z1 - dz * k
        return [(a + c, y, p), (b - c, y, p), (b, y, p + c), (b, y, q - c), (b - c, y, q), (a + c, y, q), (a, y, q - c), (a, y, p + c)]

    m.loft([ring(y0, 0), ring(y1, 1)])


def panes(m, p, q, nrm, y0, y1, n, gap=0.16):
    """A row of n windows on the wall from p to q (x, z), a little proud of it; `nrm` looks out of the wall."""
    ln = math.hypot(q[0] - p[0], q[1] - p[1])
    for i in range(n):
        a, b = (i + gap * n / ln / 2) / n, (i + 1 - gap * n / ln / 2) / n
        A = (lerp(p[0], q[0], a) - nrm[0] * 0.02, lerp(p[1], q[1], a) - nrm[1] * 0.02)
        B = (lerp(p[0], q[0], b) - nrm[0] * 0.02, lerp(p[1], q[1], b) - nrm[1] * 0.02)
        m.plate([(A[0], y0, A[1]), (B[0], y0, B[1]), (B[0], y1, B[1]), (A[0], y1, A[1])], (nrm[0] * 0.06, 0, nrm[1] * 0.06))


def build_island():
    clear(["island", "radar"])
    # its walls are a picture of their own (ship_paint.py)
    H = mat("island", 0x8A9298, 0.62)
    G = mat("glass_dark", 0x0C1216, 0.08, metal=0.6)
    M = mat("mast", 0x3A3E42, 0.6)
    W = mat("dome", 0xC9CDCB, 0.45)
    R = mat("aerial", 0x5A5F64, 0.5, metal=0.3)
    mat("lamp", 0xF1EBD8, 0.3, emit=1.2)
    m = Mesh()
    m.use(H)
    # three tiers, a ledge under each bridge, the tower that looks over the deck, the house the mast stands on
    house(m, IX0, IX1, IZ0, IZ1, 0, 10.2, 0.8, 0.25, 0.2)
    house(m, IX0 - 0.3, IX1 + 1.5, IZ0 - 1.1, IZ1 + 0.2, 10.0, 10.25, 0.9)
    house(m, IX0 + 0.3, IX1 + 0.9, IZ0 - 0.5, IZ1, 10.25, 13.8, 0.9)
    house(m, IX0 + 0.9, IX1 + 1.9, IZ0 - 1.4, IZ1 + 0.1, 13.65, 13.9, 1.0)
    house(m, IX0 + 1.6, IX1 + 1.3, IZ0 - 0.7, IZ1 - 0.2, 13.9, 17.5, 1.0)
    house(m, IX0 + 1.2, IX1 + 1.6, IZ0 - 1.0, IZ1, 17.5, 17.7, 1.0)
    house(m, IX0 + 5.0, IX1 - 2.5, IZ0 + 1.6, IZ1 - 1.6, 17.7, 20.4, 0.8, 0.3, 0.3)
    house(m, IX0 - 0.7, IX0 + 6.4, IZ0 - 2.9, IZ0 + 0.8, 13.9, 17.3, 0.5)
    house(m, IX0 - 1.0, IX0 + 6.7, IZ0 - 3.2, IZ0 + 1.0, 17.3, 17.5, 0.6)
    house(m, IX0 - 0.9, IX0 + 6.6, IZ0 - 3.1, IZ0 + 0.9, 13.7, 13.9, 0.6)
    m.use(G)
    # the flag bridge, the navigating bridge above it, the tower: each a band of windows
    panes(m, (IX1 + 0.9, IZ0 + 0.5), (IX1 + 0.9, IZ1 - 1.0), (1, 0), 11.7, 13.0, 8)
    panes(m, (IX0 + 5.5, IZ0 - 0.5), (IX1 - 0.1, IZ0 - 0.5), (0, -1), 11.7, 13.0, 12)
    panes(m, (IX1 + 1.3, IZ0 + 0.4), (IX1 + 1.3, IZ1 - 1.3), (1, 0), 15.3, 16.8, 8)
    panes(m, (IX0 + 8.0, IZ0 - 0.7), (IX1 + 0.2, IZ0 - 0.7), (0, -1), 15.3, 16.8, 11)
    panes(m, (IX0 + 2.8, IZ1 - 0.2), (IX1 + 0.2, IZ1 - 0.2), (0, 1), 15.3, 16.8, 14)
    panes(m, (IX0 - 0.1, IZ0 - 2.9), (IX0 + 5.8, IZ0 - 2.9), (0, -1), 14.9, 16.7, 6)
    panes(m, (IX0 - 0.7, IZ0 - 2.3), (IX0 - 0.7, IZ0 + 0.2), (-1, 0), 14.9, 16.7, 3)
    panes(m, (IX0 + 6.4, IZ0 - 2.3), (IX0 + 6.4, IZ0 - 1.0), (1, 0), 14.9, 16.7, 2)
    # the doors onto the deck
    m.use(mat("dark"))
    for x in (IX0 + 3.5, IX0 + 9.5, IX0 + 16.5):
        m.plate([(x - 0.42, 0.18, IZ0 + 0.1), (x + 0.42, 0.18, IZ0 + 0.1), (x + 0.42, 2.05, IZ0 + 0.1), (x - 0.42, 2.05, IZ0 + 0.1)], (0, 0, -0.13))
    # the lamps that light the deck, under the first ledge
    m.use(mat("lamp"))
    for i in range(7):
        m.box((IX0 + 2.5 + i * 2.8, 9.8, IZ0 - 0.9), 0.3, 0.16, 0.22)
    # the mast: a pole with its platforms and yards, the domes on them, the beacon on its top
    m.use(M)
    x, z = MAST
    m.loft([[(x - r, y, z - r), (x + r, y, z - r), (x + r, y, z + r), (x - r, y, z + r)] for y, r in ((20.4, 0.95), (30, 0.7), (41, 0.36))])
    for y, r in ((25.0, 2.3), (30.0, 1.9), (35.0, 1.3)):
        m.spin((x, y, z), (0, 1, 0), [(0, r - 0.25), (0.06, r), (0.2, r), (0.2, r - 0.2)], 12)
    m.box((x, 33.0, z), 0.16, 0.16, 6.6)
    m.box((x, 37.6, z), 0.14, 0.14, 4.2)
    m.box((x + 1.6, 28.0, z), 1.8, 0.12, 0.12)
    m.tube((x, 41, z), (x, 42.4, z), 0.5, 0.42, 12)
    m.tube((x, 42.4, z), (x, 46.5, z), 0.07, 0.04, 6)
    for sg in (-1, 1):
        m.tube((x, 33.1, z + 6.3 * sg), (x, 36.0, z + 6.3 * sg), 0.05, 0.03, 6)
        m.tube((x, 37.7, z + 4.0 * sg), (x, 39.6, z + 4.0 * sg), 0.05, 0.03, 6)
    m.use(W)
    for sg in (-1, 1):
        m.ball((x, 34.0, z + 4.6 * sg), 0.85, 0.85, 0.85, 12)
    m.ball((x - 0.2, 26.2, z), 1.05, 1.05, 1.05, 12)
    m.ball((IX0 + 7.2, 21.5, IZ0 + 3.2), 1.25, 1.25, 1.25, 14)
    m.ball((IX0 + 7.2, 21.5, IZ1 - 3.2), 1.25, 1.25, 1.25, 14)
    m.ball((IX0 + 2.6, 18.5, IZ0 - 1.2), 0.9, 0.9, 0.9, 12)
    m.use(M)
    m.tube((IX0 + 7.2, 20.3, IZ0 + 3.2), (IX0 + 7.2, 20.6, IZ0 + 3.2), 1.0, 1.0, 12)
    m.tube((IX0 + 7.2, 20.3, IZ1 - 3.2), (IX0 + 7.2, 20.6, IZ1 - 3.2), 1.0, 1.0, 12)
    # the feet the two aerials turn on: one on the bridge's roof, as far ahead of the mast as it takes to come round clear of it
    # and of the platform over it (a test), one on a tower at the island's aft end
    A1, A2 = (IX1 - 2.2, 21.4, MAST[1]), (IX0 + 2.6, 27.5, IZ1 - 3.6)
    m.tube((A1[0], 17.6, A1[2]), A1, 0.75, 0.45, 10)
    m.loft([[(A2[0] - r, y, A2[2] - r), (A2[0] + r, y, A2[2] - r), (A2[0] + r, y, A2[2] + r), (A2[0] - r, y, A2[2] + r)] for y, r in ((17.7, 1.2), (A2[1], 0.6))])
    # a short bar that sweeps on the bridge's roof, the whips at the island's corners
    m.tube((IX1 - 0.8, 17.7, IZ0 + 2.0), (IX1 - 0.8, 18.6, IZ0 + 2.0), 0.16, 0.12, 8)
    m.box((IX1 - 0.8, 18.75, IZ0 + 2.0), 0.12, 0.12, 1.3)
    for px, pz in ((IX0 + 0.6, IZ1 - 0.6), (IX1 - 0.6, IZ1 - 0.6), (IX0 + 5.6, IZ0 + 2.2)):
        m.tube((px, 17.7, pz), (px + 0.4, 26.5, pz + 0.8), 0.06, 0.025, 6)
    island = m.obj("island", ((IX0 + IX1) / 2, 0, (IZ0 + IZ1) / 2), sharp=32)
    # the great aerial: a frame that leans back a little, its horn held out ahead of it
    m = Mesh()
    m.use(R)
    v0 = len(m.v)
    m.box((A1[0] + 0.2, A1[1] + 1.9, A1[2]), 0.12, 1.45, 3.7)
    for dz in (-2.4, 0, 2.4):
        m.box((A1[0] - 0.25, A1[1] + 1.9, A1[2] + dz), 0.3, 1.3, 0.08)
    m.box((A1[0] - 0.5, A1[1] + 1.9, A1[2]), 0.08, 0.08, 3.4)
    m.tube((A1[0] + 0.3, A1[1] + 0.6, A1[2]), (A1[0] + 2.4, A1[1] + 0.9, A1[2]), 0.09, 0.07, 6)
    m.box((A1[0] + 2.5, A1[1] + 0.95, A1[2]), 0.12, 0.2, 0.9)
    m.turn((A1[0], A1[1] + 0.4, A1[2]), (0, 0, 1), 9, v0)
    m.tube(A1, (A1[0], A1[1] + 0.5, A1[2]), 0.4, 0.3, 10)
    m.obj("radar", A1, (0, 1, 0), island, sharp=32)
    # the second: a long narrow dish, curved a little
    m = Mesh()
    m.use(R)
    n = 8
    rings = []
    for i in range(n + 1):
        t = -1 + 2 * i / n
        zc, xc = A2[2] + t * 2.7, A2[0] + 0.25 - 0.55 * t * t
        rings.append([(xc - 0.06, A2[1] + 0.5, zc), (xc + 0.06, A2[1] + 0.5, zc), (xc + 0.06, A2[1] + 1.7, zc), (xc - 0.06, A2[1] + 1.7, zc)])
    m.loft(rings)
    m.tube(A2, (A2[0], A2[1] + 0.55, A2[2]), 0.3, 0.22, 8)
    m.tube((A2[0] + 0.2, A2[1] + 1.1, A2[2]), (A2[0] + 1.5, A2[1] + 1.1, A2[2]), 0.06, 0.05, 6)
    m.obj("radar2", A2, (0, 1, 0), island, sharp=32)


# ---------------------------------------------------------------- what stands along her sides
def offset(pts, d):
    """A broken line in (x, z) moved d to its left."""
    out = []
    for i, p in enumerate(pts):
        ns = []
        for u, v in ((pts[max(i - 1, 0)], p), (p, pts[min(i + 1, len(pts) - 1)])):
            dx, dz = v[0] - u[0], v[1] - u[1]
            ln = math.hypot(dx, dz)
            if ln > 1e-9:
                ns.append((-dz / ln, dx / ln))
        nx, nz = sum(q[0] for q in ns) / len(ns), sum(q[1] for q in ns) / len(ns)
        k = 1 / max(nx * nx + nz * nz, 0.3)
        out.append((p[0] + nx * d * k, p[1] + nz * d * k))
    return out


def runs(sgn, a=3.0, b=None):
    """The deck's edge on one side, in the stretches between its elevators: [[(x, z)…]…]."""
    ch = DK["STARBOARD"] if sgn > 0 else DK["PORT"]
    b = BOW - 3.0 if b is None else b
    cuts = sorted((q["x0"] - 0.7, q["x1"] + 0.7) for q in LIFTS.values() if not amid(q) and aport(q) == (sgn < 0))
    out, x = [], a
    for c0, c1 in cuts + [(b, b)]:
        xs = sorted(set([x, c0] + [p[0] for p in ch if x < p[0] < c0] + [x + (c0 - x) * i / max(1, round((c0 - x) / 9)) for i in range(1, max(1, round((c0 - x) / 9)))]))
        out.append([(q, chain(ch, q)) for q in xs])
        x = c1
    return out


SPONSONS = []


def sponson(m, sgn, x, half, z0, z1, y):
    """A platform out of her side: flat on top from z0 (at her side) to z1, braced back to her side below."""
    m.loft([[(q, y, sgn * z0), (q, y, sgn * z1), (q, y - 0.35, sgn * z1), (q, y - 0.5 - (z1 - z0) * 0.75, sgn * z0)] for q in (x - half, x + half)])
    # the rail round it is a picture: see build_rails
    SPONSONS.append((sgn, x, half, z0, z1, y))


def catwalks(m):
    """The catwalks under the deck's edge: a walk with a wall at its outer side."""
    walk = [(0.0, -1.62), (1.45, -1.62), (1.45, -0.5), (1.37, -0.5), (1.37, -1.5), (0.0, -1.5)]
    for sgn in (1, -1):
        for run in runs(sgn):
            if len(run) < 2 or run[-1][0] - run[0][0] < 2:
                continue
            lines = [offset(run, sgn * o) for o, _ in walk]
            m.loft([[(lines[k][i][0], walk[k][1], lines[k][i][1]) for k in range(len(walk))] for i in range(len(run))], flat=True)


def coaming(q):
    """The beams under the deck's edge round an elevator, where the pocket it rides in is wider than the hole in the deck: from below
    one would see through the deck there. → [(x0, x1, z0, z1)]"""
    x0, x1, y0, y1, d = q["x0"], q["x1"], q["y0"], q["y1"], 0.3
    if amid(q):
        return [(x0 - d, x1 + d, y0 - d, y0), (x0 - d, x1 + d, y1, y1 + d), (x0 - d, x0, y0, y1), (x1, x1 + d, y0, y1)]
    sgn = -1 if aport(q) else 1
    zi = y1 if sgn < 0 else y0
    out = [(x0 - d, x1 + d, *sorted((zi, zi - 0.2 * sgn)))]
    for a, b, x in ((x0 - d, x0, x0 - d), (x1, x1 + d, x1 + d)):
        out.append((a, b, *sorted((zi, sgn * edge(sgn, x)))))
    return out


def lift_rails(m):
    """The rails an elevator at the deck's edge rides on, on her side in its pocket."""
    for q in LIFTS.values():
        for x0, x1, z0, z1 in coaming(q):
            # (no top: it is the deck)
            ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
            m.add([(x, 0.0, z) for x, z in ring] + [(x, -0.14, z) for x, z in ring], [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)] + [(7, 6, 5, 4)])
        if amid(q):
            continue
        zi = q["y1"] + 0.1 if aport(q) else q["y0"] - 0.1
        for x in (q["x0"] + 2.5, q["x1"] - 2.5):
            m.box((x, (HANGAR - 2.2) / 2 - 0.2, zi), 0.28, (-HANGAR + 2.2) / 2 - 0.2, 0.09)


def lso(m, x):
    """The platform the landing signal officers stand on, at the port edge, with its screen against the wind."""
    z = -(edge(-1, x) + 1.7)
    m.use(mat("hull"))
    m.box((x, -0.5, z), 2.3, 0.08, 1.7)
    m.box((x, -1.4, z + 1.0), 2.0, 0.85, 0.08)
    m.box((x + 1.2, 0.15, z - 0.2), 0.35, 0.55, 0.5)
    m.use(mat("glass_dark"))
    m.box((x + 2.2, 0.55, z), 0.05, 1.0, 1.6)


def lens(m, x):
    """The lens a pilot flies down to, at the port edge: its lamps look aft."""
    z = -(edge(-1, x) + 2.2)
    m.use(mat("hull"))
    m.box((x, -0.7, z), 2.6, 0.08, 2.2)
    m.box((x - 0.4, -1.7, z + 1.4), 2.2, 0.95, 0.08)
    m.use(mat("dark"))
    m.box((x + 0.3, 0.6, z), 0.28, 1.2, 0.5)
    m.box((x + 0.3, 0.75, z), 0.12, 0.12, 3.1)
    m.use(mat("lamp_green", 0x3BD16F, 0.3, emit=3.0))
    for sg in (-1, 1):
        for i in range(5):
            m.box((x + 0.16, 0.75, z + sg * (0.85 + i * 0.5)), 0.03, 0.09, 0.14)
    m.use(mat("lamp_amber", 0xFFB43A, 0.3, emit=4.0))
    m.box((x + 0.02, 0.75, z), 0.02, 0.5, 0.2)


def whips(m, starboard, port):
    """Whips along the deck's edge, leaning out: where each stands along her."""
    m.use(mat("mast"))
    for sgn, xs in ((1, starboard), (-1, port)):
        for x in xs:
            z = sgn * (edge(sgn, x) + 0.7)
            m.tube((x, -1.3, z), (x, 7.8, z + sgn * 2.4), 0.07, 0.03, 6)


def openings(m, sides, y0, y1, stern, s0, s1_):
    """Openings in her sides, where boats and lines are worked: (side, from, to) between the heights y0 and y1;
    and in her stern, (from, to) across between s0 and s1_."""
    m.use(mat("dark"))
    for sgn, a, b in sides:
        za, zb = sgn * (HB(a) + 0.02), sgn * (HB(b) + 0.02)
        m.plate([(a, y0, za), (b, y0, zb), (b, y1, zb), (a, y1, za)], (0, 0, -0.3 * sgn))
    x = ENDS[0] - 0.03
    for z0, z1 in stern:
        m.plate([(x, s0, z0), (x, s0, z1), (x, s1_, z1), (x, s1_, z0)], (0.2, 0, 0))


def anchors(m, x, y):
    """The anchors at her bows: found on her skin by a ray."""
    hull = bpy.data.objects["hull"]
    for sgn in (1, -1):
        hit, loc, nrm, _ = hull.ray_cast(Vector(to_b((x, y, sgn * 40.0))), Vector(to_b((0, 0, -sgn))))
        if not hit:
            continue
        p, nn = (loc[0], loc[2], -loc[1]), (nrm[0], nrm[2], -nrm[1])
        m.use(mat("dark"))
        m.tube(vadd(p, vmul(nn, -0.2)), vadd(p, vmul(nn, 0.22)), 1.0, 0.85, 12)
        a = vadd(p, vmul(nn, 0.3))
        b = vadd(a, (0.0, -2.6, sgn * 0.5))
        m.tube(a, b, 0.17, 0.17, 8)
        m.tube(vadd(b, (-1.2, 0.1, 0)), vadd(b, (1.2, 0.1, 0)), 0.22, 0.22, 8)


def hangar_lamps(m):
    """Lamps under the hangar's roof, but where an elevator's well opens it."""
    m.use(mat("lamp"))
    wells = [q for q in LIFTS.values() if amid(q)]
    for i in range(int((BAY[1] - BAY[0] - 14) / 12) + 1):
        x = BAY[0] + 10 + i * 12.0
        if any(q["x0"] - 1 < x < q["x1"] + 1 for q in wells):
            continue
        for z in (-0.6 * BAY[2], 0.0, 0.6 * BAY[2]):
            m.box((x, HANGAR + HEAD - 0.07, z), 0.7, 0.06, 0.16)


def build_gear():
    clear(["hull.", "gun"])
    del SPONSONS[:]
    H, DK_, W = mat("hull"), mat("dark"), mat("dome")
    mat("glass_dark")
    m = Mesh()
    m.use(H)
    catwalks(m)
    lift_rails(m)
    # platforms at her quarters and bows with what defends her: a gun under its dome, a box of missiles
    # (the guns turn: `gun1`… in the order they stand here, which is that of `three.guns` in js/ship-now.js; the drum
    # each stands on stays the hull's. In the file they look out over her side, `bearing` says how: `mount` in escort.py)
    hull = bpy.data.objects["hull"]
    made = []

    def gun(x, y, z, sgn):
        m.use(H)
        m.tube((x, y, z), (x, y + 0.9, z), 0.95, 0.8, 12)
        g = Mesh()
        g.use(W)
        g.tube((x, y + 0.9, z), (x, y + 2.5, z), 0.55, 0.55, 12)
        g.ball((x, y + 2.5, z), 0.55, 0.55, 0.55, 12)
        g.use(DK_)
        g.tube((x, y + 1.3, z + 0.4 * sgn), (x + 0.3, y + 1.45, z + 2.0 * sgn), 0.11, 0.09, 8)
        made.append("gun%d" % (len(made) + 1))
        g.obj(made[-1], (x, y + 0.9, z), (0, 1, 0), hull, sharp=32)["bearing"] = -sgn * math.atan2(1.6, 0.3) / DEG

    def box_of(x, y, z, sgn):
        m.use(H)
        m.tube((x, y, z), (x, y + 1.1, z), 0.5, 0.4, 10)
        v0 = len(m.v)
        m.box((x, y + 1.9, z), 1.0, 0.75, 0.8)
        m.use(DK_)
        m.box((x + 1.0, y + 1.9, z), 0.03, 0.62, 0.66)
        m.turn((x, y + 1.9, z), (0, 0, 1), 22, v0)
        m.turn((x, y + 1.9, z), (0, 1, 0), -35 * sgn, v0)

    for sgn, x, out, what in ((1, 15, 5.0, box_of), (-1, 17, 5.5, gun), (1, 274, 4.6, gun), (-1, 270, 4.6, box_of), (-1, 226, 4.5, gun), (1, 92, 4.2, gun)):
        ye = edge(sgn, x)
        z0 = min(HB(x), ye - 3.5)
        y = -6.4 if x < 250 else -6.0
        m.use(H)
        sponson(m, sgn, x, 2.6, z0 - 0.3, ye + out - 2.0, y)
        what(x, y, sgn * (ye + out - 4.3), sgn)
    lso(m, 24.2)
    lens(m, 112.0)
    whips(m, (268, 282, 296, 310), (242, 258, 288, 308))
    openings(m, ((1, 70, 82), (1, 150, 158), (1, 205, 214), (-1, 28, 40), (-1, 120, 132), (-1, 160, 171), (-1, 196, 206)), -14.6, -12.4, ((-12, -4), (4, 12)), -13.0, -8.6)
    anchors(m, 305.0, -8.5)
    hangar_lamps(m)
    m.obj("hull.gear", sharp=32)


# ---------------------------------------------------------------- her number and her name
def build_names():
    clear(["names"])
    out = ([], [], [])
    words = {}
    # her number: on the island's two sides and on the deck at the bow, read from aft
    mid = (IX0 + IX1) / 2
    words["number"] = word(out, 0, NUMBER, 2, (mid + 3.6, 3.4, IZ0 - 0.02), (-1, 0, 0), (0, 1, 0), 5.2, 3.3, 3.9)
    word(out, 0, NUMBER, 2, (mid - 3.6, 3.4, IZ1 + 0.02), (1, 0, 0), (0, 1, 0), 5.2, 3.3, 3.9)
    word(out, 0, NUMBER, 2, (294.0, 0.02, -6.9), (0, 0, 1), (1, 0, 0), 10.5, 6.2, 7.6)
    # her name across the stern
    words["ship"] = word(out, 1, NAME, 10, (4.94, -7.9, -4.9), (0, 0, 1), (0, 1, 0), 1.15, 0.76, 1.0)
    words_obj("names", out, decal_material("names", glyph_image("glyphs", 0xDAD9D0, 2048), 0.7), words)


def build_finish():
    join("hull")
    sea = bpy.data.objects.get("Sea")
    if sea:
        sea.hide_render = True
    # lightly: her sides are great flat faces, and a shadow kept in their corners spreads over the whole of one
    shade(samples=48, keep=0.45)
    if sea:
        sea.hide_render = False
    # the hangar is a closed room: the bake finds it black. It has lamps of its own
    hull = bpy.data.objects["hull"]
    me = hull.data
    lit = [i for i, s in enumerate(me.materials) if s and s.name in ("hangar", "hangar_deck", "lamp")]
    ca = me.color_attributes["Col"]
    a = np.empty(len(ca.data) * 4, np.float32)
    ca.data.foreach_get("color", a)
    a = a.reshape(-1, 4)
    for poly in me.polygons:
        if poly.material_index in lit:
            for li in poly.loop_indices:
                a[li, :3] = np.maximum(a[li, :3], 0.72)
    ca.data.foreach_set("color", a.ravel())
    me.update()
