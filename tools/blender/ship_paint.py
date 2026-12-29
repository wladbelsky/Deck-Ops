"""The ship's paint and what is too thin to model: plating with its seams and the dishing between the frames,
streaks and rust on her sides and on the island; rails, ladders and the nets along the deck's edge as flat
faces with a see-through picture.

Run after ship.py and ship_island.py in the same namespace.

Her sides are one picture (`hull_px`: starboard above, port under it, both seen from abeam at 12 px a meter;
what looks fore or aft at the foot) and the island another (`island_px`: its four walls side by side at 20 px a
meter, the roofs beside them). Each is a skin in layers, as an aircraft's paint is: the color (gray, repainted
patches, rust), the wear it is multiplied by (seams, grime, streaks), the relief (the seams and the plates'
dishing). The part `rails` has one material whose picture is three bands, each a tile that repeats along u:
a rail on its stanchions, a net in its frame, a ladder lying on its side."""

HULL_TEX = (4096, 1024)
HULL_K = HULL_TEX[0] / 341.0
ISLE_TEX = (2048, 512)
ISLE_K = 20.0
ISLE_AT = (IS["x0"] - 2.0, IS["y0"] - 3.0, 21.5)


def hull_px(p, n):
    """Where a point of her skin lies in the hull's picture (column, row), by where it is and how it looks."""
    x, y, z = p
    if abs(n[0]) > 0.75:
        return (z + 48) * 8 + (0 if n[0] < 0 else 800), 768 + max(2 - y, 0) * 8
    return (x + 4) * HULL_K, (0 if n[2] >= 0 else 384) + max(2 - y, 0) * 12


def island_px(p, n):
    x, y, z = p
    x0, z0, top = ISLE_AT
    row = max(top - y, 0) * ISLE_K
    if abs(n[1]) > 0.7:
        return 1700 + (x - x0) * 11, 20 + (z - z0) * 11
    if abs(n[0]) > abs(n[2]):
        return (1040 if n[0] > 0 else 1360) + (z - z0) * ISLE_K, row
    return (0 if n[2] < 0 else 520) + (x - x0) * ISLE_K, row


def hull_skin():
    gray = 0x878F95
    lines = (0.0, EDGE, -1.6, -7.5, -12.4)
    sides = [plating(HULL_TEX[0], 384, 12.0, sd, -4.0, 2.0, gray, lines, n=620, salt=SEA + 0.6) for sd in (21, 31)]
    ends = plating(1600, 256, 8.0, 41, -48.0, 2.0, gray, (0.0, EDGE, -8.6), n=120, salt=SEA + 0.6, butt=6.0)
    pics = skin_images("hull", [(0, 0, sides[0]), (0, 384, sides[1]), (0, 768, ends)], HULL_TEX)
    skin_material(mat("hull"), *pics)
    for ob in coll(COLL).objects:
        if ob.type == "MESH" and "hull" in [s.name for s in ob.data.materials if s]:
            skin_uv(ob, hull_px, HULL_TEX, "hull")


def island_skin():
    gray = 0x8A9298
    k = ISLE_K
    lines = (21.3, 17.5, 13.65, 10.0, 15.2, 11.6)
    walls = [(0, 520, 51), (520, 520, 52), (1040, 320, 53), (1360, 320, 54)]
    parts = [(c0, 0, plating(w, 440, k, sd, 0.0, ISLE_AT[2], gray, lines, 2.5, 6.0, 1.0, 40, None, 5.0)) for c0, w, sd in walls]
    # the roofs: plain, weathered
    roof = plating(340, 240, 11.0, 55, 0.0, 0.0, 0x6F767B, (), 4.0, 6.0, 2.0, 0)
    pics = skin_images("island", parts + [(1690, 10, roof)], ISLE_TEX)
    skin_material(mat("island"), *pics)
    skin_uv(bpy.data.objects["island"], island_px, ISLE_TEX, "island")


def build_paint():
    hull_skin()
    island_skin()


# ---------------------------------------------------------------- rails, nets, ladders
def edge_rails(m, lso_x, lens_x):
    """What runs along the deck's edge and her sides: the nets, the rails round the two platforms at the port edge
    (where the landing signal officers stand, where the lens is) and round the platforms her guns stand on."""
    # the nets along the deck's edge: out from the catwalk's wall and a little up
    for sgn in (1, -1):
        for run in runs(sgn):
            if len(run) < 2 or run[-1][0] - run[0][0] < 2:
                continue
            a, b = offset(run, sgn * 1.45), offset(run, sgn * 2.95)
            for i in range(len(run) - 1):
                p, q = (a[i][0], -0.5, a[i][1]), (a[i + 1][0], -0.5, a[i + 1][1])
                fence(m, p, q, 1, 2.0, 0.35, (b[i][0] - a[i][0], 0, b[i][1] - a[i][1]))
    # … across the bow and the stern, where there is no catwalk
    for x, dx in ((BOW, 1.5), (0.0, -1.5)):
        fence(m, (x, -0.4, -edge(-1, x) + 0.5), (x, -0.4, edge(1, x) - 0.5), 1, 2.0, 0.35, (dx, 0, 0))
    # … round the two platforms at the port edge
    for x, half, wide, y, ahead in ((lso_x, 2.3, 1.7, -0.42, False), (lens_x, 2.6, 2.2, -0.62, True)):
        z0, z1 = -(edge(-1, x) + 2 * wide), -(edge(-1, x) + 0.1)
        fence(m, (x - half, y, z0), (x + half, y, z0), 0, 1.3, 1.1)
        fence(m, (x - half, y, z0), (x - half, y, z1), 0, 1.3, 1.1)
        if ahead:
            fence(m, (x + half, y, z0), (x + half, y, z1), 0, 1.3, 1.1)
    # … and round the platforms her guns stand on
    for sgn, x, half, z0, z1, y in SPONSONS:
        a, b = sgn * (z0 + 0.3), sgn * (z1 - 0.05)
        fence(m, (x - half, y, a), (x - half, y, b), 0, 1.3, 1.1)
        fence(m, (x - half, y, b), (x + half, y, b), 0, 1.3, 1.1)
        fence(m, (x + half, y, b), (x + half, y, a), 0, 1.3, 1.1)


def rafts(m, starboard, port):
    """The rafts in their canisters along the catwalks, five in a row on a rack: where each row begins."""
    m.use(mat("dome"))
    for sgn, xs in ((1, starboard), (-1, port)):
        for x in xs:
            for i in range(5):
                xc = x + i * 1.7
                z = sgn * (edge(sgn, xc) + 1.78)
                m.tube((xc - 0.62, -1.15, z), (xc + 0.62, -1.15, z), 0.3, 0.3, 8)
    m.use(mat("dark"))
    for sgn, xs in ((1, starboard), (-1, port)):
        for x in xs:
            z = sgn * (edge(sgn, x + 3.4) + 1.6)
            m.box((x + 3.4, -1.5, z), 4.3, 0.04, 0.2)


def build_rails():
    clear(["rails"])
    R = decal_material("rails", rails_image(), 0.6)
    # seen from both sides
    R.use_backface_culling = False
    m = Mesh()
    m.use(R)
    # the island: round every ledge and roof, ladders from tier to tier and up the mast
    ring_fence(m, IX0 - 0.1, IX1 + 1.3, IZ0 - 0.9, IZ1 + 0.1, 10.25)
    ring_fence(m, IX0 + 1.1, IX1 + 1.7, IZ0 - 1.2, IZ1, 13.9, skip=("aft",))
    ring_fence(m, IX0 + 1.4, IX1 + 1.4, IZ0 - 0.8, IZ1 - 0.1, 17.7)
    ring_fence(m, IX0 - 0.8, IX0 + 6.5, IZ0 - 3.0, IZ0 + 0.8, 17.5, skip=("starboard",))
    ring_fence(m, IX0 + 5.4, IX1 - 2.9, IZ0 + 2.0, IZ1 - 2.0, 20.4)
    ladder(m, (IX0 - 0.42, 0.2, IZ1 - 2.5), 10.1, (0, 0, 1))
    ladder(m, (IX0 + 0.15, 10.3, IZ1 - 4.0), 3.5, (0, 0, 1))
    ladder(m, (IX0 + 1.45, 13.95, IZ1 - 2.6), 3.6, (0, 0, 1))
    ladder(m, (IX0 + 4.85, 17.75, IZ1 - 4.5), 2.7, (0, 0, 1))
    ladder(m, (MAST[0] - 1.0, 20.5, MAST[1]), 14.4, (0, 0, 1))
    for y, r in ((25.2, 2.2), (30.2, 1.8), (35.2, 1.2)):
        round_fence(m, MAST, r, y)
    edge_rails(m, 24.2, 112.0)
    m.obj("rails", sharp=30, merge=0, recalc=False)


def build_bits():
    """Small things that are solid: the rafts in their canisters along the catwalks, pipes, lockers and lamps
    on the island."""
    clear(["hull.bits", "island.bits"])
    m = Mesh()
    rafts(m, (50, 132, 164, 252, 288), (42, 92, 142, 182, 244, 290))
    m.obj("hull.bits", sharp=32)
    m = Mesh()
    m.use(mat("mast"))
    # trunks up the island's aft wall, a pair of lamps on the bridge's wings, a horn
    for dz in (1.6, 2.5, 3.4):
        m.tube((IX0 - 0.22, 0.6, IZ0 + dz), (IX0 - 0.05, 10.0, IZ0 + dz), 0.2, 0.2, 8)
    for z in (IZ0 - 0.9, IZ1 - 0.5):
        m.tube((IX1 + 1.0, 17.75, z), (IX1 + 1.0, 18.3, z), 0.08, 0.08, 6)
        m.tube((IX1 + 0.85, 18.45, z), (IX1 + 1.3, 18.45, z), 0.2, 0.24, 10)
    m.tube((IX1 - 3.0, 20.5, IZ0 + 2.6), (IX1 - 2.2, 20.7, IZ0 + 2.6), 0.12, 0.22, 8)
    m.use(mat("island"))
    # lockers and a hose reel's box at its foot, a shelter on the roof
    for x, w in ((IX0 + 6.2, 1.1), (IX0 + 12.4, 1.6), (IX0 + 19.0, 0.9)):
        m.box((x, 0.65, IZ0 - 0.35), w, 0.65, 0.35)
    m.use(mat("dome"))
    for x in (IX0 + 2.0, IX0 + 3.3, IX0 + 4.6):
        m.tube((x - 0.5, 10.55, IZ1 + 0.55), (x + 0.5, 10.55, IZ1 + 0.55), 0.28, 0.28, 8)
    m.obj("island.bits", sharp=32)
    # `join` puts what it joins on the model's origin: the island keeps its own
    isle = bpy.data.objects["island"]
    pivot = list(isle["pivot"])
    join("island")
    place(isle, pivot)
