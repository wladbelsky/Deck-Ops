"""A supply ship of our own: 230 m, the house and the funnel aft with a helicopter's deck at the stern, a long
deck forward with the three stations she fuels the others from. No missiles and no main gun. Runs after
escort.py; built twice, as the destroyer is."""

COLL = "supply_near" if NEAR else "supply"
STAGES = ["hull", "houses", "weapons", "mast", "bits", "names"] + (["rails", "finish", "paint"] if NEAR else ["finish"])
# of our own: the game writes others
NUMBER, NAME = "12", "ORLEN"
H = Hull(
    230,
    deck=[[0, 13.0], [20, 15.2], [45, 16.0], [170, 16.0], [196, 13.0], [214, 7.6], [224, 3.4], [230, 0.4]],
    wl=[[0, 11.6], [22, 14.4], [48, 15.6], [168, 15.6], [192, 12.2], [208, 6.8], [218, 2.6], [223, 0.2]],
    sheer=[[0, 10.0], [160, 10.0], [190, 10.9], [212, 13.0], [230, 14.6]],
    keel=[[0, -1.5], [14, -6.0], [32, -9.2], [48, -10.0], [188, -10.0], [210, -8.6], [218, -5.0], [223, 0.0]]
    + [[226, 6.5], [228.8, 12.2], [230, 14.5]],
    full=4.2,
)
D = H.deck
RINGS = {}
MASTS = {}
# the stations she fuels from, and how far out from her middle line their posts stand
POSTS, HALF = (88.0, 122.0, 156.0), 11.6


def build_hull():
    clear()
    sea_stage()
    H.extra("supply")
    m = Mesh()
    H.build(m, paints())
    m.obj("hull", sharp=30)


def build_houses():
    clear(["hull.houses", "hull.roofs"])
    P = paints()
    m, R = Mesh(), Mesh()
    R.use(P["deck"])
    m.use(P["hull"])
    # aft: the hangar's block across her whole breadth, the decks of the house on it, the bridge on top
    RINGS["block"] = house(m, 30, 66, 14.8, 9.7, 16.4, fore=0.5, aft=0.5, side=0.4, c=0.8, roof=R)
    hangar_doors(m, P, 30.0, 0.5, 10.0, 16.4, (-5.2, 5.2), 4.2)
    m.use(P["hull"])
    RINGS["b"] = house(m, 44, 64.5, 13.2, 16.4, 19.6, fore=0.4, aft=0.3, side=0.35, c=0.8, roof=R)
    RINGS["c"] = house(m, 46, 63.6, 12.4, 19.6, 22.8, fore=0.4, aft=0.3, side=0.35, c=0.8, roof=R)
    br = RINGS["bridge"] = house(m, 47.5, 62.8, 12.0, 22.8, 26.2, fore=1.1, aft=0.3, side=0.4, c=1.8, roof=R)
    RINGS["top"] = house(m, 49, 57.5, 4.6, 26.2, 28.4, fore=0.5, aft=0.3, side=0.4, c=0.6, roof=R)
    m.use(P["glass"])
    windows(m, br, 0.48, 0.82)
    for key, k0, k1 in (("b", 0.4, 0.7), ("c", 0.4, 0.7)):
        windows(m, RINGS[key], k0, k1, only=(2,), pane=1.6, gap=0.9)
    for key, y0, y1, where in (
        ("block", 10.0, 16.4, ((0, 0.2), (0, 0.5), (0, 0.85), (4, 0.2), (4, 0.5), (4, 0.85), (2, 0.25), (2, 0.75))),
        ("b", 16.4, 19.6, ((0, 0.3), (4, 0.3), (6, 0.3), (6, 0.7))),
        ("c", 19.6, 22.8, ((0, 0.3), (4, 0.3), (6, 0.5))),
        ("bridge", 22.8, 26.2, ((6, 0.3), (6, 0.7))),
    ):
        for i, t in where:
            door(m, RINGS[key], i, t, y0, y1)
    S = [stack(m, P, 33.5, 42.5, 3.6, 16.3, 30.0, fore=1.8, aft=1.0, side=0.7, c=0.8)]
    wings(m, R, P, 58.0, 23.9, 13.4, 1.2)
    # forward: a low house on the forecastle
    m.use(P["hull"])
    RINGS["fo"] = house(m, 190, 205, 8.0, D(190) - 0.3, D(205) + 2.9, fore=0.8, aft=0.3, side=0.4, c=0.8, w1=6.6, roof=R)
    m.obj("hull.houses", sharp=30)
    roofs(R, "hull.roofs")
    points("stack", S)


def build_weapons():
    clear(["hull.weapons", "mount_"])
    P = paints()
    m = Mesh()
    c = [ciws(m, P, (201.5, D(205) + 2.9, 0), 0), ciws(m, P, (45.8, 19.6, 0), 180)]
    m.obj("hull.weapons", sharp=30)
    points("ciws", c)


def build_mast():
    clear(["hull.mast", "radar"])
    P = paints()
    m = Mesh()
    T = MASTS["main"] = tripod(m, P, 55.0, 28.4, 42.0, lean=1.2, spread=2.8, yard=5.0, low=2.9)
    dome(m, P, T["high"], 0.6, 0.15)
    for sg in (1, -1):
        dome(m, P, (60.0, 26.2, sg * 8.2), 1.3, 0.5)
        dome(m, P, (50.5, 26.2, sg * 8.6), 0.8, 0.3)
    # the foremast: a pole with its yard, and the lamp she steams by
    m.use(P["hull"])
    m.tube((197.0, D(205) + 2.9, 0), (196.6, D(205) + 15.5, 0), 0.34, 0.16, n=8)
    m.box((196.7, D(205) + 12.2, 0), 0.12, 0.1, 3.0)
    if NEAR:
        for sg in (1, -1):
            whip(m, P, (61.0, 26.2, sg * 4.6), 8.0, (1.2, 0, sg * 0.8))
            whip(m, P, (48.5, 22.8, sg * 10.6), 9.0, (-1.4, 0, sg * 1.4))
            whip(m, P, (192.5, D(205) + 2.9, sg * 5.6), 7.0, (0, 0, sg * 1.6))
            light(m, P, (61.2, 26.2, sg * 9.8), sg * 40)
            light(m, P, (204.0, D(205) + 2.9, sg * 4.6), sg * 30)
    m.obj("hull.mast", sharp=30)
    radar("radar1", P, T["low"], 4.2, 1.5)
    radar("radar2", P, (60.4, 26.2, 0), 2.4, bar=True, foot=1.2)
    point("mast", vadd(T["top"], (0, 0.1, 0)), "lamp")
    point("port", (58.0, 24.2, -14.7), "lamp")
    point("starboard", (58.0, 24.2, 14.7), "lamp")
    point("stern", (0.2, D(0) + 1.2, 0), "lamp")


def build_bits():
    clear(["hull.bits"])
    P = paints()
    m = Mesh()
    pad(m, P, H, 3.0, 29.0, 9.5)
    for x in POSTS:
        kingpost(m, P, x, D(x), HALF)
    # the pipes along her deck and the walk over them, from the house to the forecastle
    y = D(100)
    m.use(P["plate"])
    for z, r in ((-4.2, 0.34), (-3.2, 0.28), (3.2, 0.28), (4.2, 0.34)):
        m.tube((67.0, y + 0.9, z), (186.0, y + 0.9, z), r, n=6)
    m.use(P["deck"])
    m.box((126.5, y + 3.1, 0), 60.5, 0.08, 1.0)
    m.use(P["hull"])
    for x in range(70, 186, 11 if NEAR else 22):
        for z in (-0.95, 0.95):
            m.box((x, y + 1.5, z), 0.12, 1.5, 0.12)
    # the manifolds the hoses are made fast to, by every station
    m.use(P["plate"])
    for x in POSTS:
        for sg in (1, -1):
            m.box((x + 5.0, y + 0.8, sg * 9.0), 2.2, 0.8, 1.1)
            m.tube((x + 5.0, y + 1.1, sg * 4.2), (x + 5.0, y + 1.1, sg * 9.0), 0.24, n=6)
    # dry stores on deck, the cranes that handle them
    crane(m, P, (105.0, y, -8.6), 6.5, 13.0, turn=12)
    crane(m, P, (139.0, y, 8.6), 6.5, 13.0, turn=192)
    for i, (x, z, c) in enumerate(((172.0, -6.0, "lid"), (172.0, 6.0, "dark"), (178.5, -6.0, "plate"), (178.5, 0.0, "lid"), (178.5, 6.0, "foul"), (172.0, 0.0, "plate"))):
        m.use(P[c])
        m.box((x, D(x) + 1.3 * (2 if i in (2, 5) else 1), z), 3.0, 1.3 * (2 if i in (2, 5) else 1), 1.22)
    for sg in (1, -1):
        boat(m, P, (38.5, 16.4, sg * 9.0), 8.0, sg)
        rafts(m, P, 36.0, 16.4, sg * 13.6, 4)
        rafts(m, P, 192.5, D(205) + 2.9, sg * 6.6, 2)
    anchors(m, P, H, 220.0, 9.5)
    breakwater(m, P, H, 208.5, 211.5, 1.4)
    staffs(m, P, H, 3.4, 4.0)
    if NEAR:
        tackle(m, P, H, 214.0, 2.4)
        lockers = ((72.0, 1.6), (100.0, 1.2), (112.0, 1.6), (134.0, 1.2), (146.0, 1.6), (166.0, 1.2), (186.0, 1.0))
        vents = ((32.5, 16.4, 10.5), (52.0, 19.6, 11.6), (62.5, 16.4, 12.0), (50.0, 26.2, 5.4), (195.0, D(205) + 2.9, 4.6), (76.0, D(76), 12.0), (150.0, D(150), 12.6))
        deck_gear(m, P, H, (2.5, 32.0, 68.0, 104.0, 140.0, 176.0, 207.0, 219.0), lockers, vents)
        m.use(P["dark"])
        for z in (-3.0, 0.0, 3.0):
            m.box((30.9, 16.55, z), 0.12, 0.14, 0.3)
        # the valves along the pipes
        m.use(P["foul"])
        for x in range(74, 186, 8):
            for z in (-4.2, 4.2):
                m.tube((x, y + 1.2, z), (x, y + 1.75, z), 0.2, n=6)
    m.obj("hull.bits", sharp=30)


def build_names():
    names(NUMBER, NAME, 199.5, 5.6, 4.2, stern=(6.3, 1.1))


def build_rails():
    m, done = rails_mesh()
    side_rails(m, H, 30.0, 226.5)
    side_rails(m, H, 0.4, 3.0)
    stern_rails(m, H)
    pad_nets(m, H, 3.0, 29.5)
    for key in ("block", "b", "c", "bridge", "fo"):
        roof_rails(m, RINGS[key])
    roof_rails(m, RINGS["top"], skip=(6,))
    wing_rails(m, 58.0, 23.9, 13.4, 1.2)
    # the walk over the pipes
    y = D(100) + 3.2
    for z in (-0.95, 0.95):
        fence(m, (66.0, y, z), (187.0, y, z), 0, 1.5, 1.0)
    ladder_on(m, RINGS["block"], 2, 0.5)
    ladder_on(m, RINGS["b"], 6, 0.5)
    ladder_on(m, RINGS["c"], 6, 0.25)
    ladder_on(m, RINGS["bridge"], 6, 0.5)
    ladder_on(m, RINGS["fo"], 6, 0.5)
    done()


def build_finish():
    bake()


def build_paint():
    steel_skin(H, 46.0, (7.0, 8.2, 9.4, 10.8, 12.4), (16.4, 19.6, 22.8, 26.2, 28.4, 30.0, D(205) + 2.9), seed=33)
