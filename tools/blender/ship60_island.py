"""The ship of the 1960s: her island, what stands along her sides, her number and name, rails and small things.

Run after ship.py, ship_island.py and ship_paint.py in the same namespace (ship60.py before them all): this file
gives the stages `island`, `gear`, `names`, `rails`, `bits` and the island's paint anew, and leaves the hull, the
deck, the elevators, the catapults and the baked shadows as they are made for every ship.

The island of her time: a long low house on the place the deck keeps for it, the bridges forward in two tiers, a
great funnel with a black cap in its after half, a mast of three legs between them with its platforms and yard,
primary flight control as a bay that looks out over the deck. `radar` is the great flat aerial (a frame of bars
12 m across) on a post over the bridge, `radar2` the dish that nods for height, on the roof of primary flight
control. **Both turn clear of all that stands** (the user saw them go through the mast and the funnel: a test).

Along her sides, in place of today's close-in guns and missiles: six single guns in their houses on platforms
under the deck's edge. A crane stands on the starboard edge ahead of the island."""

IX0, IX1, IZ0, IZ1 = IS["x0"] + 0.6, IS["x1"] - 0.6, IS["y0"] + 0.8, IS["y1"] - 0.5
IZM = (IZ0 + IZ1) / 2
# the heights of her tiers: the house, the flag bridge, the navigating bridge
T1, T2, T3 = 7.4, 10.4, 13.4
MAST = (IX0 + 11.6, IZM)
# the funnel: from, to along her, half its breadth, its top, how far its top leans aft
STACK = (IX0 + 2.0, IX0 + 9.0, 2.3, 19.2, 1.3)
# where the landing signal officers stand, where the lens is: along the port edge
LSO_X, LENS_X = 20.0, 96.0
# the guns' platforms: (side, where along her)
GUNS = ((1, 22), (1, 214), (1, 246), (-1, 36), (-1, 214), (-1, 246))
# the crane's post
CRANE = (178.5, 27.2)
# her guns and her crane are parts that turn about an upright axis: `gun1`…`gun6` in the order of GUNS — built
# looking at the bow, so that a pose's number is the bearing — and `crane`, its jib laid forward at nought. Every
# pose but `rest` trains the guns as they are stowed, out over the bow or the quarter; `turn` swings them abeam and the
# crane's jib out over the side.
STOW = {"gun%d" % (i + 1): -sgn * (40 if x > 100 else 140) for i, (sgn, x) in enumerate(GUNS)}
for _k, _p in POSES.items():
    # (but `rest`, which the file is written in: nothing is turned in a file)
    if _k != "rest":
        _p.update(STOW)
POSES["turn"].update({"gun%d" % (i + 1): -sgn * 90 for i, (sgn, x) in enumerate(GUNS)})
POSES["turn"]["crane"] = -70
# they turn: what they would shade in the bake is not under them afterward
GHOSTS = tuple(GHOSTS) + tuple(STOW) + ("crane",)


def oval(cx, cz, hx, hz, y, n=16, k=2.6):
    """A ring: an oval with full corners, about (cx, cz) at the height y."""
    out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        c, s = math.cos(t), math.sin(t)
        out.append((cx + hx * abs(c) ** (2 / k) * (1 if c >= 0 else -1), y, cz + hz * abs(s) ** (2 / k) * (1 if s >= 0 else -1)))
    return out


def build_island():
    clear(["island", "radar"])
    # its walls are a picture of their own (island_skin below)
    H = mat("island", 0x8A9298, 0.62)
    G = mat("glass_dark", 0x0C1216, 0.08, metal=0.6)
    M = mat("mast", 0x3A3E42, 0.6)
    W = mat("dome", 0xC9CDCB, 0.45)
    R = mat("aerial", 0x5A5F64, 0.5, metal=0.3)
    K = mat("stack", 0x141516, 0.75)
    mat("lamp", 0xF1EBD8, 0.3, emit=1.2)
    m = Mesh()
    m.use(H)
    # the house: the whole of the place, two decks high; a walk round its forward half
    house(m, IX0, IX1, IZ0, IZ1, 0, T1, 0.7, 0.15, 0.1)
    house(m, IX0 + 9.0, IX1 + 1.2, IZ0 - 1.0, IZ1 + 0.3, T1 - 0.1, T1 + 0.12, 0.8)
    # the flag bridge and the navigating bridge over it, each with its ledge
    house(m, IX0 + 10.0, IX1 + 0.4, IZ0 - 0.3, IZ1, T1 + 0.12, T2, 0.8)
    house(m, IX0 + 10.4, IX1 + 1.4, IZ0 - 1.2, IZ1 + 0.2, T2 - 0.1, T2 + 0.12, 0.9)
    house(m, IX0 + 11.2, IX1 + 0.7, IZ0 - 0.5, IZ1 - 0.2, T2 + 0.12, T3, 0.9)
    house(m, IX0 + 10.8, IX1 + 1.1, IZ0 - 0.9, IZ1, T3, T3 + 0.2, 0.9)
    # a house for the directors on the bridge's roof
    house(m, IX1 - 5.2, IX1 - 1.8, IZ0 + 1.0, IZ1 - 1.4, T3 + 0.2, T3 + 2.0, 0.6, 0.2, 0.2)
    # the after house, round the funnel's foot
    house(m, IX0 + 0.2, IX0 + 10.0, IZ0 + 0.1, IZ1 - 0.1, T1, T1 + 1.6, 0.6)
    # primary flight control: a bay out over the deck at the island's after end
    house(m, IX0 + 0.8, IX0 + 6.2, IZ0 - 2.0, IZ0 + 0.9, T1 + 1.1, T1 + 1.3, 0.5)
    house(m, IX0 + 1.0, IX0 + 6.0, IZ0 - 1.8, IZ0 + 0.9, T1 + 1.3, T1 + 3.9, 0.5)
    house(m, IX0 + 0.8, IX0 + 6.2, IZ0 - 2.0, IZ0 + 1.0, T1 + 3.9, T1 + 4.1, 0.5)
    for x in (IX0 + 1.6, IX0 + 5.4):
        m.plate([(x - 0.1, T1 + 1.1, IZ0 - 1.8), (x + 0.1, T1 + 1.1, IZ0 - 1.8), (x + 0.1, T1 - 1.4, IZ0), (x - 0.1, T1 - 1.4, IZ0)], (0, 0, 0.16))
    # the funnel: an oval that leans aft, in the island's own paint up to its cap
    x0, x1, hz, top, rake = STACK
    cx, hx = (x0 + x1) / 2, (x1 - x0) / 2
    lean = lambda y: cx - rake * (y - T1) / (top - T1)
    m.loft([oval(lean(y), IZM, hx * k, hz * k, y) for y, k in ((T1 + 1.5, 1.0), (13.0, 0.97), (top - 1.9, 0.93))])
    # the foot the dish stands on: on the roof of primary flight control, clear of the funnel all the way round
    A2 = (IX0 + 1.9, T1 + 6.0, IZ0 - 0.9)
    m.loft([[(A2[0] - r, y, A2[2] - r), (A2[0] + r, y, A2[2] - r), (A2[0] + r, y, A2[2] + r), (A2[0] - r, y, A2[2] + r)] for y, r in ((T1 + 4.1, 0.75), (A2[1], 0.5))])
    m.use(K)
    # its black cap, a rim round it, the pipes that stand in its mouth
    m.loft([oval(lean(y), IZM, hx * k, hz * k, y) for y, k in ((top - 1.9, 0.94), (top - 1.75, 0.99), (top - 0.2, 0.95), (top, 0.86))])
    for dx in (-1.6, 0.0, 1.6):
        m.tube((lean(top) + dx, top - 0.1, IZM), (lean(top) + dx - 0.1, top + 0.9, IZM), 0.42, 0.38, 10)
    m.use(G)
    # the two bridges and primary flight control: each a band of windows
    panes(m, (IX1 + 0.4, IZ0), (IX1 + 0.4, IZ1 - 0.3), (1, 0), T1 + 1.5, T1 + 2.6, 6)
    panes(m, (IX0 + 10.6, IZ0 - 0.3), (IX1 - 0.2, IZ0 - 0.3), (0, -1), T1 + 1.5, T1 + 2.6, 9)
    panes(m, (IX0 + 10.6, IZ1), (IX1 - 0.2, IZ1), (0, 1), T1 + 1.5, T1 + 2.6, 9)
    panes(m, (IX1 + 0.7, IZ0 - 0.2), (IX1 + 0.7, IZ1 - 0.5), (1, 0), T2 + 1.4, T2 + 2.6, 6)
    panes(m, (IX0 + 11.8, IZ0 - 0.5), (IX1 + 0.1, IZ0 - 0.5), (0, -1), T2 + 1.4, T2 + 2.6, 8)
    panes(m, (IX0 + 11.8, IZ1 - 0.2), (IX1 + 0.1, IZ1 - 0.2), (0, 1), T2 + 1.4, T2 + 2.6, 8)
    panes(m, (IX0 + 1.4, IZ0 - 1.8), (IX0 + 5.6, IZ0 - 1.8), (0, -1), T1 + 2.2, T1 + 3.6, 5)
    panes(m, (IX0 + 1.0, IZ0 - 1.5), (IX0 + 1.0, IZ0 + 0.0), (-1, 0), T1 + 2.2, T1 + 3.6, 2)
    panes(m, (IX0 + 6.0, IZ0 - 1.5), (IX0 + 6.0, IZ0 + 0.0), (1, 0), T1 + 2.2, T1 + 3.6, 2)
    # the doors onto the deck; round ports along the house
    m.use(mat("dark"))
    for x in (IX0 + 2.2, IX0 + 7.6, IX1 - 1.6):
        m.plate([(x - 0.42, 0.18, IZ0 + 0.1), (x + 0.42, 0.18, IZ0 + 0.1), (x + 0.42, 2.05, IZ0 + 0.1), (x - 0.42, 2.05, IZ0 + 0.1)], (0, 0, -0.13))
    for z, sg in ((IZ0 + 0.06, -1), (IZ1 - 0.06, 1)):
        for i in range(8):
            x = IX0 + 2.6 + i * 2.2
            m.tube((x, 6.3, z), (x, 6.3, z + 0.08 * sg), 0.17, 0.17, 8)
    # the lamps that light the deck, under the walk and on the after house
    m.use(mat("lamp"))
    for i in range(4):
        m.box((IX0 + 10.4 + i * 2.6, T1 - 0.3, IZ0 - 0.8), 0.3, 0.16, 0.22)
    for x in (IX0 + 7.2, IX0 + 8.8):
        m.box((x, T1 + 1.3, IZ0 - 0.1), 0.3, 0.16, 0.22)
    # the mast: a pole on three legs, its platforms, the yard, the drum on its top
    m.use(M)
    x, z = MAST
    m.tube((x, T3 + 0.2, z), (x, 36.0, z), 0.42, 0.22, 10)
    for dx, dz in ((3.4, 0.0), (-2.2, 1.9), (-2.2, -1.9)):
        m.tube((x + dx, T1 + 0.2 if dx < 0 else T3 + 0.2, z + dz), (x + dx * 0.08, 27.5, z + dz * 0.08), 0.22, 0.14, 8)
    for y, r in ((21.0, 2.2), (25.5, 1.7), (30.5, 1.2)):
        m.spin((x, y, z), (0, 1, 0), [(0, r - 0.25), (0.06, r), (0.2, r), (0.2, r - 0.2)], 12)
    for y in (17.0, 23.3):
        for dx, dz in ((-2.2, 1.9), (-2.2, -1.9)):
            k = 1 - 0.92 * (y - T1) / (27.5 - T1)
            m.tube((x, y, z), (x + dx * k, y - 0.6, z + dz * k), 0.07, 0.07, 6)
    m.box((x, 28.4, z), 0.13, 0.13, 5.8)
    m.box((x, 33.0, z), 0.1, 0.1, 3.2)
    m.tube((x, 36.0, z), (x, 37.5, z), 0.62, 0.55, 12)
    m.tube((x, 37.5, z), (x, 41.5, z), 0.07, 0.04, 6)
    for sg in (-1, 1):
        m.tube((x, 28.5, z + 5.5 * sg), (x, 31.2, z + 5.5 * sg), 0.05, 0.03, 6)
        m.tube((x, 33.1, z + 3.0 * sg), (x, 34.8, z + 3.0 * sg), 0.05, 0.03, 6)
    # a small aerial that sweeps on a bracket under the top, a dome on the directors' house
    m.box((x + 1.3, 31.0, z), 1.3, 0.1, 0.1)
    m.tube((x + 2.4, 31.0, z), (x + 2.4, 31.6, z), 0.14, 0.1, 8)
    m.box((x + 2.4, 31.75, z), 0.1, 0.16, 1.5)
    m.use(W)
    m.ball((IX1 - 3.5, T3 + 2.9, IZM - 0.2), 0.95, 0.95, 0.95, 12)
    m.ball((x, 26.4, z + 1.2), 0.6, 0.6, 0.6, 10)
    m.use(M)
    # the post the great aerial turns on, at the forward end of the bridge's roof: a frame of 12 m has to come round
    # ahead of the mast and its forward leg, over the dome; whips at the island's corners, the forward ones under it
    A1 = (x + 9.3, 17.9, z)
    m.tube((A1[0], T3 + 0.2, A1[2]), A1, 0.6, 0.35, 10)
    for dx, dz in ((-1.5, 0.0), (0.5, 1.5), (0.5, -1.5)):
        m.tube((A1[0] + dx, T3 + 0.2, A1[2] + dz), (A1[0] + dx * 0.2, 16.9, A1[2] + dz * 0.2), 0.1, 0.08, 6)
    for px, pz in ((IX0 + 0.5, IZ1 - 0.5), (IX1 - 0.5, IZ1 - 0.5), (IX1 - 0.6, IZ0 + 0.3)):
        m.tube((px, T1 if px < IX0 + 9 else T3 + 0.2, pz), (px + 0.4, 23.0 if px < IX0 + 9 else 17.4, pz + 0.8), 0.06, 0.025, 6)
    island = m.obj("island", ((IX0 + IX1) / 2, 0, IZM), sharp=32)
    # the great aerial: a flat frame of bars, 12 m across, leaning back a little
    m = Mesh()
    m.use(R)
    v0 = len(m.v)
    for dy in (0.5, 1.8, 3.1):
        m.box((A1[0] + 0.25, A1[1] + dy, A1[2]), 0.05, 0.06, 6.1)
    for i in range(9):
        m.box((A1[0] + 0.25, A1[1] + 1.8, A1[2] - 6.0 + i * 1.5), 0.05, 1.36, 0.05)
    # the wires strung between its bars, as two thin sheets
    for dy in (1.15, 2.45):
        m.box((A1[0] + 0.33, A1[1] + dy, A1[2]), 0.012, 0.5, 6.0)
    for dz in (-2.6, 2.6):
        m.tube((A1[0], A1[1] + 0.45, A1[2] + dz * 0.2), (A1[0] + 0.22, A1[1] + 1.8, A1[2] + dz), 0.06, 0.05, 6)
    m.turn((A1[0], A1[1] + 0.4, A1[2]), (0, 0, 1), 6, v0)
    m.tube(A1, (A1[0], A1[1] + 0.55, A1[2]), 0.32, 0.26, 10)
    m.obj("radar", A1, (0, 1, 0), island, sharp=32)
    # the dish that nods: a shallow bowl in a yoke, looking up a little
    m = Mesh()
    m.use(R)
    v0 = len(m.v)
    c = (A2[0] + 0.5, A2[1] + 2.3, A2[2])
    m.spin(c, (1, 0, 0), [(-0.42, 0.25), (-0.3, 1.0), (-0.12, 1.6), (0.0, 1.85), (-0.02, 1.85), (-0.18, 1.55), (-0.36, 0.95), (-0.46, 0.2)], 14)
    m.tube((c[0] - 0.4, c[1], c[2]), (c[0] + 1.5, c[1], c[2]), 0.05, 0.04, 6)
    m.box((c[0] + 1.55, c[1], c[2]), 0.1, 0.14, 0.14)
    m.turn(c, (0, 0, 1), 18, v0)
    for sg in (-1, 1):
        m.tube((A2[0], A2[1] + 0.5, A2[2] + 0.5 * sg), (c[0] - 0.3, c[1], c[2] + 1.2 * sg), 0.07, 0.06, 6)
    m.tube(A2, (A2[0], A2[1] + 0.55, A2[2]), 0.3, 0.24, 8)
    m.obj("radar2", A2, (0, 1, 0), island, sharp=32)


# ---------------------------------------------------------------- what stands along her sides
def build_gear():
    clear(["hull.", "gun", "crane"])
    del SPONSONS[:]
    H, DK_, M = mat("hull"), mat("dark"), mat("mast")
    mat("glass_dark")
    m = Mesh()
    m.use(H)
    catwalks(m)
    lift_rails(m)

    # a single gun in its house, on a ring: the ring is hers, the house and the barrel a part that turns
    hull = bpy.data.objects["hull"]

    def gun(name, x, y, z):
        m.use(H)
        m.tube((x, y, z), (x, y + 0.45, z), 1.7, 1.7, 14)
        g = Mesh()
        g.use(H)
        g.loft(
            [
                [(x + a, y + 0.45, z - b), (x + a, y + 0.45, z + b), (x + a * 0.96, y + top, z + b * 0.86), (x + a * 0.96, y + top, z - b * 0.86)]
                for a, b, top in ((-1.7, 1.15, 2.2), (0.6, 1.4, 2.5), (1.9, 0.9, 1.9))
            ]
        )
        g.use(DK_)
        g.tube((x + 1.7, y + 1.5, z), (x + 2.4, y + 1.62, z), 0.3, 0.22, 10)
        g.tube((x + 2.4, y + 1.62, z), (x + 6.6, y + 2.3, z), 0.13, 0.1, 8)
        g.obj(name, (x, y + 0.45, z), (0, 1, 0), hull, sharp=32)

    for i, (sgn, x) in enumerate(GUNS):
        ye = edge(sgn, x)
        z0 = min(HB(x), ye - 3.5)
        m.use(H)
        sponson(m, sgn, x, 3.3, z0 - 0.3, ye + 4.6, -6.2)
        gun("gun%d" % (i + 1), x, -6.2, sgn * (ye + 2.1))
    lso(m, LSO_X)
    lens(m, LENS_X)
    whips(m, (228, 256, 270, 282), (228, 256, 270, 282))
    openings(m, ((1, 56, 68), (1, 96, 104), (1, 176, 186), (-1, 22, 30), (-1, 150, 162), (-1, 200, 208)), -14.2, -12.2, ((-6.0, -1.5), (1.5, 6.0)), -11.0, -7.4)
    anchors(m, 270.0, -7.5)
    horns(m)
    hangar_lamps(m)
    # the crane on the starboard edge ahead of the island: a post that is hers, and on it the part `crane` — its
    # house and a jib of four bars, laid forward
    cx, cz = CRANE
    m.use(H)
    m.tube((cx, 0, cz), (cx, 5.2, cz), 1.0, 0.8, 12)
    g = Mesh()
    g.use(H)
    g.box((cx - 0.4, 6.3, cz), 1.9, 1.1, 1.3)
    g.use(mat("glass_dark"))
    g.box((cx + 1.52, 6.5, cz - 0.5), 0.02, 0.5, 0.6)
    g.use(M)
    tip = (cx + 14.5, 10.2, cz)
    for dy, dz in ((0.0, -0.7), (0.0, 0.7), (1.3, -0.55), (1.3, 0.55)):
        g.tube((cx + 1.4, 5.6 + dy, cz + dz), (tip[0], tip[1] + dy * 0.25, tip[2] + dz * 0.25), 0.07, 0.06, 6)
    for i in range(1, 7):
        k = i / 7
        px, py, k = lerp(cx + 1.4, tip[0], k), lerp(5.6, tip[1], k), lerp(1, 0.25, k)
        g.box((px, py + 0.65 * k, cz), 0.04, 0.68 * k, 0.72 * k)
    g.tube((cx - 1.2, 7.4, cz), (tip[0] - 0.4, tip[1] + 0.5, cz), 0.03, 0.03, 4)
    g.tube((tip[0] - 0.3, tip[1], cz), (tip[0] - 0.3, 6.4, cz), 0.03, 0.03, 4)
    g.box((tip[0] - 0.3, 6.1, cz), 0.16, 0.34, 0.16)
    g.obj("crane", (cx, 5.2, cz), (0, 1, 0), hull, sharp=32)
    m.obj("hull.gear", sharp=32)


def horns(m):
    """A horn ahead of each bow catapult: the bridle an aircraft of her time is launched by slides off its nose
    wheel's hooks at the end of the stroke, and the horn catches it before it goes into the sea. A beam that runs
    on from the track over the bow and down, a dark strip on its top, two struts back to her stem. The catapult
    on the angle has none: its track ends well short of the deck's edge."""
    hull = bpy.data.objects["hull"]
    # (how far ahead of the track's end, the top's height, the underside's, half the width)
    cut = ((-0.4, -0.25, -1.5, 0.95), (1.6, -0.06, -1.35, 0.9), (5.5, -0.95, -1.9, 0.72), (9.0, -1.95, -2.5, 0.55), (9.6, -2.22, -2.46, 0.38))
    for c in CATS.values():
        if c["waist"]:
            continue
        x0, z = c["ex"], c["ey"]
        m.use(mat("hull"))
        m.loft([[(x0 + a, lo, z - w), (x0 + a, lo, z + w), (x0 + a, top, z + w), (x0 + a, top, z - w)] for a, top, lo, w in cut])
        m.use(mat("dark"))
        m.loft([[(x0 + a, top - 0.02, z - 0.3), (x0 + a, top - 0.02, z + 0.3), (x0 + a, top + 0.035, z + 0.3), (x0 + a, top + 0.035, z - 0.3)] for a, top, lo, w in cut[1:4]])
        # the struts: from under the beam back and down to wherever her skin is
        m.use(mat("hull"))
        for dz in (-0.45, 0.45):
            a = (x0 + 6.2, -1.95, z + dz)
            to = vsub((x0 - 4.0, -9.0, z * 0.25 + dz * 2), a)
            n = math.sqrt(sum(v * v for v in to))
            to = vmul(to, 1 / n)
            hit, loc, _, _ = hull.ray_cast(Vector(to_b(a)), Vector(to_b(to)))
            if hit:
                m.tube(a, vadd((loc[0], loc[2], -loc[1]), vmul(to, 0.3)), 0.16, 0.2, 8)


# ---------------------------------------------------------------- her number and her name
def build_names():
    clear(["names"])
    out = ([], [], [])
    words = {}
    # her number: on the island's two sides and on the deck at the bow, read from aft
    mid = (IX0 + IX1) / 2 + 2.0
    words["number"] = word(out, 0, NUMBER, 2, (mid + 3.05, 1.6, IZ0 - 0.02), (-1, 0, 0), (0, 1, 0), 4.4, 2.8, 3.3)
    word(out, 0, NUMBER, 2, (mid - 3.05, 1.6, IZ1 + 0.02), (1, 0, 0), (0, 1, 0), 4.4, 2.8, 3.3)
    word(out, 0, NUMBER, 2, (BOW - 22.0, 0.02, -6.9), (0, 0, 1), (1, 0, 0), 10.5, 6.2, 7.6)
    # her name across the stern
    words["ship"] = word(out, 1, NAME, 10, (ENDS[0] - 0.06, -7.6, -4.9), (0, 0, 1), (0, 1, 0), 1.15, 0.76, 1.0)
    words_obj("names", out, decal_material("names", glyph_image("glyphs", 0xDAD9D0, 2048), 0.7), words)


# ---------------------------------------------------------------- her island's paint
def island_skin():
    gray = 0x8A9298
    k = ISLE_K
    lines = (T1, T1 + 1.6, T2, T3, 16.0, 3.7)
    walls = [(0, 520, 61), (520, 520, 62), (1040, 320, 63), (1360, 320, 64)]
    parts = [(c0, 0, plating(w, 440, k, sd, 0.0, ISLE_AT[2], gray, lines, 2.5, 6.0, 1.0, 40, None, 5.0)) for c0, w, sd in walls]
    # the roofs: plain, weathered
    roof = plating(340, 240, 11.0, 65, 0.0, 0.0, 0x6F767B, (), 4.0, 6.0, 2.0, 0)
    pics = skin_images("island", parts + [(1690, 10, roof)], ISLE_TEX)
    skin_material(mat("island"), *pics)
    skin_uv(bpy.data.objects["island"], island_px, ISLE_TEX, "island")


# ---------------------------------------------------------------- rails, nets, ladders
def build_rails():
    clear(["rails"])
    R = decal_material("rails", rails_image(), 0.6)
    # seen from both sides
    R.use_backface_culling = False
    m = Mesh()
    m.use(R)
    # the island: round every walk and roof, ladders from tier to tier and up the mast
    ring_fence(m, IX0 + 9.1, IX1 + 1.1, IZ0 - 0.9, IZ1 + 0.2, T1 + 0.12, skip=("aft",))
    ring_fence(m, IX0 + 10.5, IX1 + 1.3, IZ0 - 1.1, IZ1 + 0.1, T2 + 0.12, skip=("aft",))
    ring_fence(m, IX0 + 10.9, IX1 + 1.0, IZ0 - 0.8, IZ1 - 0.1, T3 + 0.2)
    ring_fence(m, IX0 + 0.3, IX0 + 9.9, IZ0 + 0.2, IZ1 - 0.2, T1 + 1.6, skip=("port",))
    ring_fence(m, IX0 + 0.9, IX0 + 6.1, IZ0 - 1.9, IZ0 + 0.9, T1 + 4.1, skip=("starboard",))
    ladder(m, (IX0 - 0.42, 0.2, IZ1 - 2.0), T1 - 0.2, (0, 0, 1))
    ladder(m, (IX0 + 9.4, T1 + 1.7, IZ1 - 0.6), T3 - T1 - 1.5, (1, 0, 0))
    ladder(m, (MAST[0] - 0.75, T3 + 0.3, MAST[1]), 22.0, (0, 0, 1))
    ladder(m, (STACK[0] - 0.9, T1 + 1.7, IZM + 1.0), STACK[3] - T1 - 3.6, (0, 0, 1))
    for y, r in ((21.2, 2.1), (25.7, 1.6), (30.7, 1.1)):
        round_fence(m, MAST, r, y)
    edge_rails(m, LSO_X, LENS_X)
    m.obj("rails", sharp=30, merge=0, recalc=False)


def build_bits():
    """Small things that are solid: the rafts in their canisters along the catwalks, pipes and lockers on the
    island."""
    clear(["hull.bits", "island.bits"])
    m = Mesh()
    rafts(m, (48, 142, 200, 262), (60, 104, 150, 222, 262))
    m.obj("hull.bits", sharp=32)
    m = Mesh()
    m.use(mat("mast"))
    # trunks up the island's after wall, a pair of lamps on the bridge's wings, the whistle on the funnel
    for dz in (1.4, 2.3, 3.2):
        m.tube((IX0 - 0.22, 0.6, IZ0 + dz), (IX0 - 0.05, T1 - 0.2, IZ0 + dz), 0.2, 0.2, 8)
    for z in (IZ0 - 0.7, IZ1 - 0.4):
        m.tube((IX1 + 0.9, T3 + 0.25, z), (IX1 + 0.9, T3 + 0.8, z), 0.08, 0.08, 6)
        m.tube((IX1 + 0.75, T3 + 0.95, z), (IX1 + 1.2, T3 + 0.95, z), 0.2, 0.24, 10)
    m.tube((STACK[1] - 0.6, 15.0, IZM), (STACK[1] + 0.5, 15.2, IZM), 0.1, 0.2, 8)
    m.tube((STACK[1] - 0.2, T1 + 1.6, IZM + 0.9), (STACK[1] - 0.7, 16.4, IZM + 0.9), 0.09, 0.09, 6)
    m.use(mat("island"))
    # lockers and a hose reel's box at its foot
    for x, w in ((IX0 + 4.6, 1.1), (IX0 + 17.6, 0.9)):
        m.box((x, 0.65, IZ0 - 0.35), w, 0.65, 0.35)
    m.use(mat("dome"))
    for x in (IX0 + 2.0, IX0 + 3.3, IX0 + 4.6):
        m.tube((x - 0.5, 0.55, IZ1 + 0.55), (x + 0.5, 0.55, IZ1 + 0.55), 0.28, 0.28, 8)
    m.obj("island.bits", sharp=32)
    # `join` puts what it joins on the model's origin: the island keeps its own
    isle = bpy.data.objects["island"]
    pivot = list(isle["pivot"])
    join("island")
    place(isle, pivot)
