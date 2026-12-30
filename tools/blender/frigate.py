"""A frigate of our own: 135 m, one gun, one field of missile cells, one funnel, a closed mast with the aerial
that turns on its head. Runs after escort.py; built twice, as the destroyer is."""

COLL = "frigate_near" if NEAR else "frigate"
STAGES = ["hull", "houses", "weapons", "mast", "bits", "names"] + (["rails", "finish", "paint"] if NEAR else ["finish"])
# of our own: the game writes others
NUMBER, NAME = "74", "MERROW"
H = Hull(
    135,
    deck=[[0, 7.0], [14, 8.0], [40, 8.4], [76, 8.4], [100, 7.2], [118, 4.6], [129, 2.0], [135, 0.25]],
    wl=[[0, 6.3], [18, 7.4], [44, 7.8], [74, 7.7], [95, 6.2], [111, 3.7], [122, 1.6], [128, 0.15]],
    sheer=[[0, 4.5], [40, 4.6], [82, 5.7], [113, 7.5], [135, 9.2]],
    keel=[[0, -0.5], [10, -2.7], [26, -4.7], [40, -5.3], [104, -5.3], [120, -4.5], [125, -2.5], [128, 0.0]]
    + [[131, 4.2], [133.7, 7.7], [135, 9.1]],
)
D = H.deck
RINGS = {}


def build_hull():
    clear()
    sea_stage()
    H.extra("frigate")
    m = Mesh()
    H.build(m, paints())
    m.obj("hull", sharp=30)


def build_houses():
    clear(["hull.houses", "hull.roofs"])
    P = paints()
    m, R = Mesh(), Mesh()
    R.use(P["deck"])
    m.use(P["hull"])
    # aft: a deck from the hangar to the funnel, the hangar with its one wide door standing on it
    RINGS["aft"] = house(m, 28, 62, 7.2, D(28) - 0.3, 7.5, fore=0.4, aft=0.3, side=0.45, w1=7.3, roof=R)
    RINGS["hangar"] = house(m, 28.3, 45, 6.5, 7.5, 10.3, fore=0.5, aft=0.25, side=0.4, c=0.5, roof=R)
    hangar_doors(m, P, 28.0, 0.55, D(28), 10.3, (0.0,), 4.6)
    # forward: two decks and the bridge
    m.use(P["hull"])
    RINGS["fore"] = house(m, 72, 101, 7.3, D(72) - 0.3, 8.7, fore=0.9, aft=0.3, side=0.45, c=0.6, w1=6.6, roof=R)
    RINGS["fore2"] = house(m, 78, 98.5, 6.6, 8.7, 11.4, fore=0.7, aft=0.3, side=0.4, c=1.0, w1=6.2, roof=R)
    br = RINGS["bridge"] = house(m, 81.5, 96.5, 6.0, 11.4, 14.2, fore=1.2, aft=0.3, side=0.45, c=2.0, roof=R)
    m.use(P["glass"])
    windows(m, br, 0.45, 0.8)
    for key, y0, y1, where in (
        ("aft", D(45), 7.5, ((0, 0.3), (0, 0.75), (4, 0.3), (4, 0.75), (2, 0.5))),
        ("hangar", 7.5, 10.3, ((0, 0.8), (4, 0.8))),
        ("fore", D(86), 8.7, ((0, 0.2), (0, 0.6), (4, 0.2), (4, 0.6), (6, 0.3))),
        ("fore2", 8.7, 11.4, ((0, 0.15), (4, 0.15), (6, 0.7))),
        ("bridge", 11.4, 14.2, ((6, 0.25), (6, 0.75))),
    ):
        for i, t in where:
            door(m, RINGS[key], i, t, y0, y1)
    S = [stack(m, P, 50.5, 59.0, 2.6, 7.4, 15.6, fore=1.6, aft=0.9)]
    wings(m, R, P, 92.5, 12.45, 7.0, 0.8)
    m.obj("hull.houses", sharp=30)
    roofs(R, "hull.roofs")
    points("stack", S)


def build_weapons():
    clear(["hull.weapons", "mount_"])
    P = paints()
    m = Mesh()
    g = gun(m, P, 116.5, D(116.5) + 0.1)
    c = ciws(m, P, (31.4, 10.3, 0), 180)
    fore = cells(m, P, 104.0, 110.5, 3.6, D(104) - 0.3, D(110.5) + 0.35, 4, 3)
    canisters(m, P, (66.5, D(66.5) - 0.1, 0))
    for sg in (1, -1):
        tubes(m, P, (63.4, D(63.4), sg * 5.6), sg)
    m.obj("hull.weapons", sharp=30)
    points("gun", [g])
    points("ciws", [c])
    points("cell", fore)


def build_mast():
    clear(["hull.mast", "radar"])
    P = paints()
    m = Mesh()
    m.use(P["hull"])
    # a closed mast, a pyramid with its head cut off: the aerial turns on it; a short one abaft the funnel
    mast = RINGS["mast"] = house(m, 83.5, 90.5, 2.6, 14.1, 25.2, fore=2.7, aft=2.3, side=1.8, c=0.5)
    m.box((87.0, 21.4, 0), 0.16, 0.13, 4.4)
    m.use(P["dark"])
    band(m, mast, 0.82, 0.95, only=(0, 2, 4, 6), out=0.03)
    m.use(P["plate"])
    for i in (0, 2, 4, 6):
        panel(m, mast, i, 0.3, 1.5, sides=4, tall=1.25)
    m.use(P["hull"])
    m.tube((47.5, 10.3, 0), (47.1, 18.4, 0), 0.3, 0.18, n=8)
    m.box((47.25, 16.6, 0), 0.12, 0.1, 2.6)
    for sg in (1, -1):
        dome(m, P, (87.0, 21.5, sg * 3.9), 0.5, 0.15)
        dome(m, P, (40.5, 10.3, sg * 4.3), 0.9)
    dome(m, P, (47.1, 18.3, 0), 0.55, 0.2)
    if NEAR:
        m.use(P["plate"])
        for sg in (1, -1):
            m.tube((87.0, 21.5, sg * 2.0), (87.0, 22.3, sg * 2.0), 0.25, n=8)
            m.tube((47.25, 16.7, sg * 2.2), (47.25, 17.4, sg * 2.2), 0.1, n=6)
            whip(m, P, (93.5, 14.2, sg * 4.4), 7.0, (1.2, 0, sg * 0.8))
            whip(m, P, (79.5, 11.4, sg * 5.2), 7.5, (-1.4, 0, sg * 0.6))
            whip(m, P, (48.5, 7.5, sg * 6.2), 8.0, (0, 0, sg * 2.2))
            light(m, P, (95.0, 14.2, sg * 3.6), sg * 40)
        whip(m, P, (33.5, 10.3, -5.2), 7.0, (-1.5, 0, -1.2))
    m.obj("hull.mast", sharp=30)
    radar("radar1", P, (86.8, 25.2, 0), 3.8, 1.5, foot=1.0)
    radar("radar2", P, (94.0, 14.2, 0), 2.0, bar=True, foot=1.1)
    point("mast", (86.8, 28.2, 0), "lamp")
    point("port", (92.5, 12.7, -7.7), "lamp")
    point("starboard", (92.5, 12.7, 7.7), "lamp")
    point("stern", (0.2, D(0) + 1.2, 0), "lamp")


def build_bits():
    clear(["hull.bits"])
    P = paints()
    m = Mesh()
    pad(m, P, H, 3.0, 27.0)
    for sg in (1, -1):
        boat(m, P, (69.0, D(69), sg * 5.6), 6.4, sg)
        rafts(m, P, 46.5, 7.5, sg * 6.3)
        rafts(m, P, 74.5, 8.7, sg * 6.2, 2)
    anchors(m, P, H, 127.0, 5.8)
    breakwater(m, P, H, 121.5, 123.8, 1.0)
    staffs(m, P, H, 2.8, 3.2)
    m.use(P["plate"])
    for x, y, z, a, b, c in ((61.0, D(61), 0, 0.8, 0.8, 2.0), (71.0, D(71), 0, 0.7, 0.7, 2.2), (79.5, 11.4, 0, 0.8, 0.5, 1.6)):
        m.box((x, y + b, z), a, b, c)
    if NEAR:
        tackle(m, P, H, 126.5, 1.3)
        lockers = ((33.0, 1.2), (41.0, 0.9), (55.0, 1.4), (80.0, 1.2), (90.0, 0.8))
        vents = ((38.0, 10.3, 2.6), (47.5, 7.5, 5.6), (60.5, 7.5, 5.0), (74.0, 8.7, 5.6), (99.3, 8.7, 3.2), (84.0, 11.4, 5.4))
        deck_gear(m, P, H, (2.0, 30.0, 52.0, 70.0, 102.0, 119.0, 128.0), lockers, vents)
        m.use(P["dark"])
        for z in (-1.6, 0.0, 1.6):
            m.box((28.9, 10.45, z), 0.12, 0.14, 0.3)
    m.obj("hull.bits", sharp=30)


def build_names():
    names(NUMBER, NAME, 111.5, 3.2, 2.7, stern=(2.9, 0.7))


def build_rails():
    m, done = rails_mesh()
    side_rails(m, H, 28.0, 133.0)
    side_rails(m, H, 0.4, 3.0)
    stern_rails(m, H)
    pad_nets(m, H, 3.0, 27.5)
    roof_rails(m, RINGS["aft"], skip=(6,))
    for key in ("hangar", "fore", "fore2", "bridge"):
        roof_rails(m, RINGS[key])
    wing_rails(m, 92.5, 12.45, 7.0, 0.8)
    ladder_on(m, RINGS["aft"], 2, 0.2)
    ladder_on(m, RINGS["hangar"], 2, 0.8)
    ladder_on(m, RINGS["fore"], 6, 0.75)
    ladder_on(m, RINGS["fore2"], 6, 0.25)
    ladder_on(m, RINGS["bridge"], 6, 0.5)
    ladder_on(m, RINGS["mast"], 6, 0.5, 0.0, 0.9)
    done()


def build_finish():
    bake()


def build_paint():
    steel_skin(H, 30.5, (4.6, 5.2, 6.0, 7.0, 8.2), (7.5, 8.7, 10.3, 11.4, 14.2, 15.6, 25.2), seed=15)
