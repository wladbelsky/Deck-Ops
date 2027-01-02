"""A missile cruiser of the 1960s, of our own: 163 m, no large gun, a launcher with two arms at either end and the low
houses they are fed from, two tall houses that are funnel and mast in one, four dishes that point her missiles. Her
proportions are those of the great missile ships of 1962. Runs after escort.py and escort60.py."""

COLL = "cruiser60_near" if NEAR else "cruiser60"
STAGES = ["hull", "houses", "weapons", "mast", "bits", "names"] + (["rails", "finish", "paint"] if NEAR else ["finish"])
NUMBER, NAME = "19", "ASTREY"
POSES = {"turn": {"radar1": 70, "radar2": 200, "radar3": 130}, "rest": {}}
H = Hull(
    163,
    deck=[[0, 6.6], [16, 7.8], [45, 8.3], [88, 8.3], [114, 7.0], [138, 4.4], [153, 2.0], [163, 0.25]],
    wl=[[0, 6.1], [18, 7.4], [48, 8.0], [84, 7.9], [108, 6.2], [130, 3.6], [146, 1.4], [155, 0.15]],
    sheer=[[0, 4.6], [22, 4.7], [27, 7.0], [60, 7.1], [100, 7.9], [135, 9.8], [163, 12.0]],
    keel=[[0, -0.6], [12, -3.0], [30, -5.0], [46, -5.6], [128, -5.6], [146, -4.8], [151, -2.6], [155, 0.0]]
    + [[158.4, 5.4], [161.4, 9.8], [163, 11.9]],
    more=(23.0, 24.2, 25.4, 26.4),
)
D = H.deck
RINGS, MASTS = {}, {}


def build_hull():
    clear()
    sea_stage()
    H.extra("cruiser60")
    m = Mesh()
    H.build(m, paints())
    outside_out(m.obj("hull", sharp=30))


def build_houses():
    clear(["hull.houses", "hull.roofs"])
    P = paints()
    m, R = Mesh(), Mesh()
    R.use(P["deck"])
    m.use(P["hull"])
    RINGS["aft"] = house(m, 41, 76, 6.4, D(41) - 0.3, 9.7, fore=0.3, aft=0.4, side=0.35, c=0.5, roof=R)
    RINGS["aft2"] = house(m, 42.5, 58, 4.6, 9.7, 12.0, fore=0.4, aft=0.5, side=0.3, c=0.5, roof=R)
    RINGS["fore"] = house(m, 76.5, 112, 7.0, D(76.5) - 0.3, 10.6, fore=0.5, aft=0.2, side=0.35, c=0.6, w1=5.6, roof=R)
    RINGS["fore2"] = house(m, 80, 110, 6.1, 10.6, 13.4, fore=0.5, aft=0.3, side=0.3, c=0.9, w1=5.2, roof=R)
    br = RINGS["bridge"] = house(m, 95, 109, 5.3, 13.4, 16.4, fore=0.6, aft=0.3, side=0.2, c=1.7, roof=R)
    RINGS["top"] = house(m, 94, 104.5, 3.4, 16.4, 18.5, fore=0.4, aft=0.2, side=0.25, c=0.5, roof=R)
    m.use(P["glass"])
    windows(m, br, 0.52, 0.8, pane=0.95, gap=0.18)
    for key, y0, y1, where in (
        ("aft", D(58), 9.7, ((0, 0.2), (0, 0.5), (0, 0.85), (4, 0.2), (4, 0.5), (4, 0.85))),
        ("aft2", 9.7, 12.0, ((0, 0.4), (4, 0.4), (2, 0.5))),
        ("fore", D(94), 10.6, ((0, 0.2), (0, 0.6), (4, 0.2), (4, 0.6))),
        ("fore2", 10.6, 13.4, ((0, 0.15), (0, 0.5), (4, 0.15), (4, 0.5), (6, 0.3))),
        ("bridge", 13.4, 16.4, ((6, 0.25), (6, 0.75))),
    ):
        for i, t in where:
            door(m, RINGS[key], i, t, y0, y1)
    # the two of them that are funnel and mast in one
    MASTS["fore"] = mack(m, P, 82.0, 90.5, 2.7, 13.3, 25.5, 13.0, 4.6, low=1.4)
    MASTS["aft"] = mack(m, P, 62.0, 70.0, 2.6, 9.6, 21.5, 11.0, 3.4, low=2.4)
    wings(m, R, P, 105.0, 13.9, 6.3, 1.0)
    m.obj("hull.houses", sharp=30)
    roofs(R, "hull.roofs")
    points("stack", [MASTS["aft"]["smoke"], MASTS["fore"]["smoke"]])


def build_weapons():
    clear(["hull.weapons", "mount_"])
    P = paints()
    m = Mesh()
    # the launchers, and the houses that slope to them
    magazine(m, P, 113.0, 125.5, 5.0, 3.6, D(113) - 0.3, D(119) + 3.2)
    fore = arms(m, P, 131.0, D(131) + 0.1)
    magazine(m, P, 41.2, 36.5, 4.6, 3.6, D(40) - 0.3, D(40) + 2.6)
    aft = arms(m, P, 31.0, D(31) + 0.1, 180)
    rockets(m, P, (116.5, D(119) + 2.9, 0))
    director(m, P, (107.0, 16.4, 0), 1.5)
    m.use(P["hull"])
    m.tube((100.0, 18.5, 0), (100.0, 20.2, 0), 1.5, 1.3, n=12)
    director(m, P, (100.0, 20.2, 0), 1.5)
    m.tube((54.5, 12.0, 0), (54.5, 14.4, 0), 1.6, 1.4, n=12)
    director(m, P, (54.5, 14.4, 0), 1.5, 180)
    director(m, P, (46.5, 12.0, 0), 1.5, 180)
    for sg in (1, -1):
        tubes(m, P, (73.0, 9.7, sg * 4.6), sg)
        # small guns in open mounts, one on either side amidships
        m.use(P["plate"])
        m.tube((92.0, 10.6, sg * 6.3), (92.0, 11.3, sg * 6.3), 0.9, n=10)
        m.box((92.0, 11.9, sg * 6.3), 0.7, 0.6, 0.6)
        m.tube((92.4, 12.1, sg * 6.6), (94.9, 12.8, sg * 7.4), 0.09, n=6)
        m.tube((92.6, 12.1, sg * 6.2), (95.1, 12.8, sg * 7.0), 0.09, n=6)
    m.obj("hull.weapons", sharp=30)
    points("cell", fore + aft)


def build_mast():
    clear(["hull.mast", "radar"])
    P = paints()
    m = Mesh()
    if NEAR:
        for sg in (1, -1):
            whip(m, P, (107.5, 16.4, sg * 4.0), 7.5, (1.2, 0, sg * 0.8))
            whip(m, P, (93.0, 13.4, sg * 5.4), 8.0, (-1.0, 0, sg * 0.9))
            whip(m, P, (59.5, 9.7, sg * 5.6), 9.0, (0, 0, sg * 2.2))
            light(m, P, (107.8, 16.4, sg * 2.8), sg * 40)
    m.use(P["hull"])
    m.box((84.0, 13.5, 0), 0.6, 0.1, 5.6)
    m.obj("hull.mast", sharp=30)
    F, A = MASTS["fore"], MASTS["aft"]
    frame_radar("radar1", P, F["low"], 5.2, 4.8, foot=0.9, bend=0.3)
    frame_radar("radar2", P, A["low"], 7.2, 3.6, foot=0.9, bend=0.6)
    radar("radar3", P, (103.0, 18.5, 0), 2.0, bar=True, foot=1.2)
    point("mast", vadd(F["top"], (0, 0.1, 0)), "lamp")
    point("port", (105.0, 14.2, -7.2), "lamp")
    point("starboard", (105.0, 14.2, 7.2), "lamp")
    point("stern", (0.2, D(0) + 1.2, 0), "lamp")


def build_bits():
    clear(["hull.bits"])
    P = paints()
    m = Mesh()
    pad(m, P, H, 2.0, 21.0)
    for sg in (1, -1):
        boat(m, P, (66.0, 9.7, sg * 5.4), 7.5, sg)
        rafts(m, P, 47.5, 9.7, sg * 5.7, 3)
        rafts(m, P, 82.5, 10.6, sg * 6.4, 3)
    anchors(m, P, H, 154.0, 7.6)
    breakwater(m, P, H, 139.0, 141.6)
    staffs(m, P, H)
    m.use(P["plate"])
    for x, y, z, a, b, c in ((60.0, 9.7, 2.6, 1.0, 0.5, 0.8), (78.0, 10.6, 0, 0.9, 0.6, 2.2), (93.0, 13.4, 3.6, 0.8, 0.5, 0.7), (93.0, 13.4, -3.6, 0.8, 0.5, 0.7), (145.5, D(145.5), 0, 1.0, 0.4, 0.8)):
        m.box((x, y + b, z), a, b, c)
    if NEAR:
        tackle(m, P, H, 153.0, 1.4)
        lockers = ((44.0, 1.2), (52.0, 0.9), (63.0, 1.4), (75.0, 1.0), (88.0, 1.3), (100.0, 1.2), (108.0, 0.8))
        vents = ((50.0, 9.7, 5.4), (57.0, 9.7, 5.4), (77.5, 10.6, 5.8), (86.0, 10.6, 6.4), (98.0, 10.6, 6.0), (108.0, 13.4, 3.6))
        deck_gear(m, P, H, (2.0, 28.5, 44.0, 70.0, 96.0, 115.0, 136.0, 150.0), lockers, vents)
        m.use(P["hull"])
        m.tube((60.5, 9.7, -4.2), (60.5, 13.4, -4.2), 0.26, n=8)
        m.path([(60.5, 13.2, -4.2), (65.0, 14.6, -4.8)], 0.15, n=6)
    m.obj("hull.bits", sharp=30)


def build_names():
    names(NUMBER, NAME, 141.0, 4.4, 3.4, stern=(2.6, 0.75))


def build_rails():
    m, done = rails_mesh()
    side_rails(m, H, 27.2, 160.5)
    stern_rails(m, H)
    pad_nets(m, H, 2.0, 21.5)
    for key in ("aft", "aft2", "fore", "fore2", "bridge", "top"):
        roof_rails(m, RINGS[key])
    wing_rails(m, 105.0, 13.9, 6.3, 1.0)
    ladder_on(m, RINGS["aft"], 6, 0.2)
    ladder_on(m, RINGS["aft2"], 2, 0.8)
    ladder_on(m, RINGS["fore"], 6, 0.85)
    ladder_on(m, RINGS["fore2"], 6, 0.2)
    ladder_on(m, RINGS["bridge"], 6, 0.5)
    done()


def build_finish():
    bake()


def build_paint():
    steel_skin(H, 40.0, (4.7, 5.6, 7.0, 8.2, 10.0), (9.7, 10.6, 12.0, 13.4, 16.4, 18.5, 21.5, 25.5), seed=37)
