"""A destroyer of our own: 155 m, a gun and missile cells forward, two funnels, a helicopter's deck aft.
Runs after escort.py, which says what an escort's file holds; built twice — as she is seen from afar, and
(after near.py) as she is seen lying in port."""

COLL = "destroyer_near" if NEAR else "destroyer"
STAGES = ["hull", "houses", "weapons", "mast", "bits", "names"] + (["rails", "finish", "paint"] if NEAR else ["finish"])
# of our own: the game writes others
NUMBER, NAME = "31", "TARSK"
H = Hull(
    155,
    deck=[[0, 8.3], [15, 9.4], [45, 10.0], [88, 10.0], [116, 8.5], [136, 5.3], [148, 2.3], [155, 0.25]],
    wl=[[0, 7.5], [20, 8.8], [50, 9.3], [86, 9.2], [110, 7.4], [128, 4.4], [140, 1.9], [147, 0.15]],
    sheer=[[0, 4.9], [45, 5.0], [95, 6.2], [130, 8.2], [155, 10.0]],
    keel=[[0, -0.6], [12, -3.2], [30, -5.6], [46, -6.4], [120, -6.4], [138, -5.4], [144, -3.0], [147, 0.0]]
    + [[150.5, 4.6], [153.5, 8.4], [155, 9.9]],
)
D = H.deck
# her houses' outlines, kept for what is laid on their walls and roofs later
RINGS = {}


def build_hull():
    clear()
    sea_stage()
    H.extra("destroyer")
    m = Mesh()
    H.build(m, paints())
    m.obj("hull", sharp=30)


def build_houses():
    clear(["hull.houses", "hull.roofs"])
    P = paints()
    m, R = Mesh(), Mesh()
    R.use(P["deck"])
    m.use(P["hull"])
    # aft: one deck from the hangar to the after funnel, the hangar standing on it
    RINGS["aft"] = house(m, 33, 72, 8.7, D(33) - 0.3, 8.0, fore=0.4, aft=0.3, side=0.5, w1=8.9, roof=R)
    RINGS["hangar"] = house(m, 33.3, 50.5, 7.9, 8.0, 10.9, fore=0.5, aft=0.25, side=0.45, c=0.5, roof=R)
    hangar_doors(m, P, 33.0, 0.55, D(33), 10.9, (-3.9, 3.9), 3.1)
    # forward: two decks, the bridge on them with its cut corners, a small house under the mast
    m.use(P["hull"])
    RINGS["fore"] = house(m, 86, 117.5, 8.9, D(86) - 0.3, 9.6, fore=0.9, aft=0.3, side=0.5, c=0.6, w1=8.3, roof=R)
    RINGS["fore2"] = house(m, 93.5, 114.5, 8.1, 9.6, 12.4, fore=0.7, aft=0.3, side=0.4, c=1.0, w1=7.8, roof=R)
    br = RINGS["bridge"] = house(m, 97.5, 112.4, 7.5, 12.4, 15.4, fore=1.3, aft=0.3, side=0.5, c=2.4, roof=R)
    RINGS["top"] = house(m, 97, 105.5, 3.4, 15.4, 17.5, fore=0.5, aft=0.2, side=0.35, c=0.6, roof=R)
    m.use(P["glass"])
    windows(m, br, 0.48, 0.8)
    # the flat aerials on the bridge's four corners
    m.use(P["plate"])
    for i in (1, 3, 5, 7):
        panel(m, br, i, 0.42, 3.0)
    for key, y0, y1, where in (
        ("aft", D(40), 8.0, ((0, 0.3), (0, 0.72), (4, 0.3), (4, 0.72), (2, 0.5))),
        ("hangar", 8.0, 10.9, ((0, 0.8), (4, 0.8))),
        ("fore", D(100), 9.6, ((0, 0.2), (0, 0.6), (4, 0.2), (4, 0.6), (6, 0.3))),
        ("fore2", 9.6, 12.4, ((0, 0.15), (4, 0.15), (6, 0.7))),
        ("bridge", 12.4, 15.4, ((6, 0.25), (6, 0.75))),
    ):
        for i, t in where:
            door(m, RINGS[key], i, t, y0, y1)
    # the two funnels
    S = [stack(m, P, 62.5, 70.5, 2.7, 7.9, 16.4), stack(m, P, 86.8, 94.2, 2.8, 9.5, 18.6, fore=1.0, aft=0.9)]
    # the bridge's wings
    for sg in (1, -1):
        m.use(P["hull"])
        m.box((108.5, 12.9, sg * 8.6), 1.6, 0.55, 1.0)
        za, zb = sorted((sg * 7.6, sg * 9.6))
        R.plate([(106.9, 13.44, za), (110.1, 13.44, za), (110.1, 13.44, zb), (106.9, 13.44, zb)], (0, 0.02, 0))
    m.obj("hull.houses", sharp=30)
    roofs(R, "hull.roofs")
    points("stack", S)


def build_weapons():
    clear(["hull.weapons", "mount_"])
    P = paints()
    m = Mesh()
    g = gun(m, P, 135.0, D(135) + 0.1)
    c1 = ciws(m, P, (115.3, 9.6, 0), 0)
    c2 = ciws(m, P, (36.6, 10.9, 0), 180)
    fore = cells(m, P, 121.0, 129.0, 4.3, D(121) - 0.3, D(129) + 0.35, 4, 4)
    aft = cells(m, P, 51.5, 61.5, 4.6, 7.9, 8.35, 4, 6)
    canisters(m, P, (79.5, D(79.5) - 0.1, 0))
    for sg in (1, -1):
        tubes(m, P, (72.8, D(73), sg * 6.4), sg)
    m.obj("hull.weapons", sharp=30)
    points("gun", [g])
    points("ciws", [c1, c2])
    points("cell", fore + aft)


def build_mast():
    clear(["hull.mast", "radar"])
    P = paints()
    m = Mesh()
    m.use(P["hull"])
    # a closed mast that leans aft, a yard across it, a platform before it for the aerial that turns
    mast = RINGS["mast"] = house(m, 97.6, 103.6, 2.1, 17.4, 30.5, fore=3.4, aft=1.6, side=1.75, c=0.5)
    m.box((101.2, 26.6, 0), 0.2, 0.16, 5.4)
    m.box((104.2, 22.3, 0), 1.7, 0.14, 1.6)
    m.path([(105.3, 22.2, 0), (103.4, 19.6, 0)], 0.12, n=6)
    m.tube((100.3, 30.4, 0), (100.2, 34.2, 0), 0.12, 0.05, n=6)
    m.use(P["dark"])
    band(m, mast, 0.9, 1.0, only=(0, 2, 4, 6), out=0.03)
    for sg in (1, -1):
        dome(m, P, (101.2, 26.7, sg * 4.6), 0.55, 0.15)
        dome(m, P, (46.5, 10.9, sg * 5.3), 1.0)
    dome(m, P, (99.0, 17.5, 0), 0.75, 0.3)
    if NEAR:
        # a second, shorter yard with its lamps, aerials like drums on the mast's sides, whips on the roofs
        m.use(P["hull"])
        m.box((100.6, 29.0, 0), 0.14, 0.12, 3.2)
        m.box((99.4, 23.6, 0), 1.3, 0.1, 2.3)
        for sg in (1, -1):
            m.use(P["plate"])
            m.tube((101.2, 26.75, sg * 2.6), (101.2, 27.6, sg * 2.6), 0.3, n=8)
            m.tube((100.6, 29.1, sg * 3.0), (100.6, 29.5, sg * 3.0), 0.12, n=6)
            m.tube((99.4, 23.7, sg * 1.9), (99.4, 24.9, sg * 1.9), 0.38, n=8)
            whip(m, P, (106.5, 15.4, sg * 5.6), 7.5, (1.2, 0, sg * 0.8))
            whip(m, P, (95.0, 12.4, sg * 6.6), 8.0, (-1.4, 0, sg * 0.6))
            whip(m, P, (58.5, 8.0, sg * 7.6), 9.0, (0, 0, sg * 2.4))
            light(m, P, (110.6, 15.4, sg * 5.0), sg * 40)
        whip(m, P, (37.5, 10.9, -6.6), 8.0, (-1.5, 0, -1.2))
    m.obj("hull.mast", sharp=30)
    radar("radar1", P, (104.6, 22.45, 0), 4.4, 1.6, foot=1.2)
    radar("radar2", P, (109.6, 15.4, 0), 2.2, bar=True, foot=1.1)
    point("mast", (100.2, 34.3, 0), "lamp")
    point("port", (108.5, 13.6, -9.5), "lamp")
    point("starboard", (108.5, 13.6, 9.5), "lamp")
    point("stern", (0.2, D(0) + 1.2, 0), "lamp")


def build_bits():
    clear(["hull.bits"])
    P = paints()
    m = Mesh()
    pad(m, P, H, 4.0, 32.0)
    for sg in (1, -1):
        boat(m, P, (76.5, D(76.5), sg * 6.6), 7.0, sg)
        # the anchors, in their pockets
        a = H.side(146.2, 6.4, sg)
        m.use(P["dark"])
        m.box((a[0], a[1], a[2] + sg * 0.1), 0.55, 0.7, 0.22)
    # a wall across the forecastle that turns the sea aside, and the staffs at her ends
    m.use(P["hull"])
    for sg in (1, -1):
        w = H.beam(140.5) - 0.3
        y = D(141.5)
        m.plate([(140.5, y - 0.2, sg * w), (143.2, y - 0.2, sg * 0.1), (143.2, y + 1.0, sg * 0.1), (140.5, y + 1.0, sg * w)], (0.12, 0, 0))
    m.tube((154.2, D(154.2), 0), (154.4, D(154.2) + 3.0, 0), 0.07, n=6)
    m.tube((0.5, D(0), 0), (0.3, D(0) + 3.4, 0), 0.07, n=6)
    for sg in (1, -1):
        rafts(m, P, 54.0, 8.0, sg * 7.6)
        rafts(m, P, 88.5, 9.6, sg * 7.7, 2)
    # what stands about on her roofs
    m.use(P["plate"])
    for x, y, z, a, b, c in ((56, 10.9, 0, 1.2, 0.5, 1.6), (75, D(75), 0, 1.5, 0.9, 2.2), (84, D(84), 0, 1.0, 0.7, 2.6), (95.5, 12.4, 5.2, 1.0, 0.5, 0.8), (95.5, 12.4, -5.2, 1.0, 0.5, 0.8)):
        m.box((x, y + b, z), a, b, c)
    if NEAR:
        near_bits(m, P)
    m.obj("hull.bits", sharp=30)


def near_bits(m, P):
    """What is seen only from near by: what her lines are made fast to, the anchors' gear, vents and lockers."""
    for sg in (1, -1):
        for x in (2.0, 36.0, 60.0, 84.0, 119.0, 138.0, 147.5):
            bitts(m, P, H, x, sg, 0.8)
        capstan(m, P, (146.0, D(146), sg * 1.5))
        # the anchor's chain, from its capstan to the pipe it goes down
        m.use(P["dark"])
        stripe(m, H, (146.6, sg * 1.5), (150.6, sg * 0.9), 0.2, 0.05)
        m.tube((150.6, D(150.6), sg * 0.9), (150.6, D(150.6) + 0.25, sg * 0.9), 0.32, n=8)
        # lockers along the houses, the posts she is fueled at, a reel
        m.use(P["plate"])
        for x, w in ((38.0, 1.4), (46.0, 0.9), (65.0, 1.6), (99.0, 1.2), (106.0, 0.8)):
            m.box((x, D(x) + 0.55, sg * (H.beam(x) - 0.55)), w, 0.55, 0.25)
        m.use(P["hull"])
        m.path([(81.5, D(81.5), sg * 8.3), (81.5, D(81.5) + 6.5, sg * 8.3), (81.5, D(81.5) + 7.4, sg * 9.3)], 0.2, n=6)
        m.use(P["dark"])
        m.tube((81.5, D(81.5) + 0.7, sg * 7.5), (81.5, D(81.5) + 0.7, sg * 6.5), 0.55, n=10)
        for x, y, z in ((44.0, 10.9, 3.0), (64.0, 8.0, 7.0), (70.5, 8.0, 5.5), (90.0, 9.6, 6.9), (112.0, 9.6, 6.6), (103.0, 12.4, 7.0), (116.0, 9.6, 3.2)):
            vent(m, P, (x, y, sg * z))
    # the lamps the helicopter is brought in by, on the hangar's roof; a crane for the boats
    m.use(P["dark"])
    for z in (-2.0, 0.0, 2.0):
        m.box((33.9, 11.05, z), 0.12, 0.14, 0.3)
    m.use(P["hull"])
    m.tube((74.0, D(74), 0), (74.0, D(74) + 4.2, 0), 0.3, n=8)
    m.path([(74.0, D(74) + 4.0, 0), (78.5, D(74) + 5.4, 0)], 0.16, n=6)
    # the flag's staff carries its lamp
    m.use(P["white"])
    m.ball((0.3, D(0) + 3.45, 0), 0.09, 0.09, 0.09, n=6)


def build_names():
    names(NUMBER, NAME, 130.5, 3.6, 3.0)


def build_rails():
    m, done = rails_mesh()
    # along her sides from the helicopter's deck to the bow, across her stern; the nets round that deck
    side_rails(m, H, 33.0, 152.5)
    side_rails(m, H, 0.4, 4.0)
    fence(m, (0.15, D(0), -H.beam(0) + 0.2), (0.15, D(0), H.beam(0) - 0.2), 0, 1.5, 1.0)
    side_rails(m, H, 4.0, 32.5, band=1, inset=0.0, hgt=0.12, lean=1.35, drop=0.12)
    # round her roofs: where the next house stands, or the helicopter is worked, there is none
    roof_rails(m, RINGS["aft"], skip=(6,))
    roof_rails(m, RINGS["hangar"])
    roof_rails(m, RINGS["fore"])
    roof_rails(m, RINGS["fore2"])
    roof_rails(m, RINGS["bridge"])
    roof_rails(m, RINGS["top"], skip=(6,))
    for sg in (1, -1):
        fence(m, (106.9, 13.46, sg * 9.55), (110.1, 13.46, sg * 9.55), 0, 1.5, 1.0)
        fence(m, (106.9, 13.46, sg * 8.0), (106.9, 13.46, sg * 9.55), 0, 1.5, 1.0)
        fence(m, (110.1, 13.46, sg * 8.0), (110.1, 13.46, sg * 9.55), 0, 1.5, 1.0)
    fence(m, (102.6, 22.44, -1.55), (105.85, 22.44, -1.55), 0, 1.5, 0.9)
    fence(m, (102.6, 22.44, 1.55), (105.85, 22.44, 1.55), 0, 1.5, 0.9)
    fence(m, (105.85, 22.44, -1.55), (105.85, 22.44, 1.55), 0, 1.5, 0.9)
    # ladders from deck to deck, and up the mast
    ladder_on(m, RINGS["aft"], 2, 0.2)
    ladder_on(m, RINGS["hangar"], 2, 0.8)
    ladder_on(m, RINGS["fore"], 6, 0.75)
    ladder_on(m, RINGS["fore2"], 6, 0.25)
    ladder_on(m, RINGS["bridge"], 6, 0.5)
    ladder_on(m, RINGS["mast"], 6, 0.5, 0.0, 0.88)
    done()


def build_finish():
    bake()


def build_paint():
    steel_skin(H, 36.6, (5.0, 5.6, 6.6, 7.8, 9.0), (8.0, 9.6, 10.9, 12.4, 15.4, 17.5, 16.4, 18.6, 30.5))
