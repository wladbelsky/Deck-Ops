"""An oiler of the 1960s, of our own: 200 m, the bridge forward of her middle and the funnel aft, a low deck of pipes
between them with the stations she fuels the others from. Her proportions are those of the fleet oilers of 1955. No
gun, no missile. Runs after escort.py and escort60.py."""

COLL = "supply60_near" if NEAR else "supply60"
STAGES = ["hull", "houses", "mast", "bits", "names"] + (["rails", "finish", "paint"] if NEAR else ["finish"])
NUMBER, NAME = "43", "BRISKA"
POSES = {"turn": {"radar1": 70, "radar2": 200}, "rest": {}}
H = Hull(
    200,
    deck=[[0, 9.0], [14, 11.6], [34, 13.0], [150, 13.0], [174, 10.2], [188, 5.6], [195, 2.6], [200, 0.35]],
    wl=[[0, 7.6], [18, 11.0], [40, 12.8], [148, 12.8], [168, 9.6], [181, 5.0], [189, 1.9], [194, 0.18]],
    sheer=[[0, 9.9], [53, 9.4], [56, 6.9], [156, 6.9], [159, 10.0], [180, 11.6], [200, 14.0]],
    keel=[[0, -1.2], [12, -5.4], [28, -8.6], [42, -9.4], [164, -9.4], [184, -8.0], [190, -4.6], [194, 0.0]]
    + [[196.6, 6.2], [198.8, 11.6], [200, 13.9]],
    full=4.0,
    more=(53.6, 54.5, 55.4, 156.6, 157.5, 158.4),
)
D = H.deck
RINGS, MASTS = {}, {}
POSTS, HALF = (62.0, 86.0, 118.0), 9.8


def build_hull():
    clear()
    sea_stage()
    H.extra("supply60")
    m = Mesh()
    H.build(m, paints())
    outside_out(m.obj("hull", sharp=30))


def build_houses():
    clear(["hull.houses", "hull.roofs"])
    P = paints()
    m, R = Mesh(), Mesh()
    R.use(P["deck"])
    m.use(P["hull"])
    # aft: the crew's house round the funnel
    RINGS["a1"] = house(m, 14, 52, 9.6, D(14) - 0.4, 12.6, fore=0.3, aft=0.3, side=0.25, c=0.8, roof=R)
    RINGS["a2"] = house(m, 19, 47, 7.8, 12.6, 15.2, fore=0.3, aft=0.3, side=0.25, c=0.7, roof=R)
    RINGS["a3"] = house(m, 24, 38, 5.2, 15.2, 17.4, fore=0.3, aft=0.3, side=0.25, c=0.6, roof=R)
    # forward: the bridge's tower on the low deck
    RINGS["b1"] = house(m, 126, 144, 9.4, D(135) - 0.3, 10.6, fore=0.2, aft=0.2, side=0.2, c=0.7, roof=R)
    RINGS["b2"] = house(m, 127, 142.5, 8.6, 10.6, 13.4, fore=0.2, aft=0.2, side=0.2, c=0.7, roof=R)
    RINGS["b3"] = house(m, 128, 141.5, 7.6, 13.4, 16.2, fore=0.2, aft=0.2, side=0.2, c=0.7, roof=R)
    br = RINGS["bridge"] = house(m, 130.5, 141, 7.0, 16.2, 18.9, fore=0.3, aft=0.2, side=0.1, c=1.1, roof=R)
    m.use(P["glass"])
    windows(m, br, 0.5, 0.82, pane=1.0, gap=0.2)
    for key, walls in (("a1", (0, 4)), ("a2", (0, 4)), ("b1", (0, 4)), ("b2", (0, 2, 4)), ("b3", (0, 2, 4))):
        for i in walls:
            ports(m, P, RINGS[key], i, 0.58)
    m.use(P["hull"])
    RINGS["fo"] = house(m, 163, 171, 5.4, D(163) - 0.3, D(168) + 2.9, fore=0.4, aft=0.2, side=0.3, c=0.6, roof=R)
    for key, y0, y1, where in (
        ("a1", 9.7, 12.6, ((0, 0.12), (0, 0.9), (4, 0.12), (4, 0.9), (2, 0.25), (2, 0.75))),
        ("a2", 12.6, 15.2, ((0, 0.1), (4, 0.1), (6, 0.5))),
        ("b1", 6.9, 10.6, ((0, 0.4), (4, 0.4), (6, 0.3), (2, 0.3))),
        ("b2", 10.6, 13.4, ((6, 0.3), (0, 0.2), (4, 0.2))),
        ("b3", 13.4, 16.2, ((6, 0.7), (0, 0.2), (4, 0.2))),
        ("bridge", 16.2, 18.9, ((6, 0.3), (6, 0.7))),
    ):
        for i, t in where:
            door(m, RINGS[key], i, t, y0, y1)
    S = [stack(m, P, 26.0, 34.5, 3.1, 17.3, 26.4, fore=0.9, aft=0.3, side=0.4, c=1.0)]
    wings(m, R, P, 139.0, 16.75, 9.6, 1.0)
    m.obj("hull.houses", sharp=30)
    roofs(R, "hull.roofs")
    points("stack", S)


def build_mast():
    clear(["hull.mast", "radar"])
    P = paints()
    m = Mesh()
    T = MASTS["main"] = tripod(m, P, 137.0, 18.9, 33.5, lean=0.8, spread=2.2, yard=4.6, high=2.7)
    # the pole masts with their booms: between the stations, and on the forecastle
    m.use(P["hull"])
    for x, y, hgt, reach in ((101.0, D(101), 21.0, 12.0), (155.0, D(155), 20.0, -10.0)):
        m.tube((x, y, 0), (x, y + hgt, 0), 0.45, 0.2, n=8)
        m.box((x, y + hgt * 0.8, 0), 0.14, 0.12, 2.6)
        for sg in (1, -1):
            m.path([(x + 0.6 * (1 if reach > 0 else -1), y + 2.2, sg * 0.7), (x + reach, y + hgt * 0.62, sg * 3.4)], 0.18, n=6)
            m.path([(x, y + hgt * 0.95, 0), (x + reach, y + hgt * 0.62, sg * 3.4)], 0.05, n=4)
    if NEAR:
        for sg in (1, -1):
            whip(m, P, (139.8, 18.9, sg * 5.4), 8.0, (1.0, 0, sg * 0.8))
            whip(m, P, (22.0, 15.2, sg * 6.6), 8.0, (-0.8, 0, sg * 1.2))
            light(m, P, (140.0, 18.9, sg * 3.6), sg * 40)
    m.obj("hull.mast", sharp=30)
    frame_radar("radar1", P, T["high"], 3.8, 1.5, foot=0.6, bend=0.5)
    radar("radar2", P, T["low"], 2.2, bar=True, foot=1.0)
    point("mast", vadd(T["top"], (0, 0.1, 0)), "lamp")
    point("port", (139.0, 17.0, -10.9), "lamp")
    point("starboard", (139.0, 17.0, 10.9), "lamp")
    point("stern", (0.2, D(0) + 1.2, 0), "lamp")


def build_bits():
    clear(["hull.bits"])
    P = paints()
    m = Mesh()
    for x in POSTS:
        kingpost(m, P, x, D(x), HALF, 19.0)
    # the pipes along her low deck and the walk over them, from the house aft to the bridge and on to the forecastle
    y = D(100)
    m.use(P["plate"])
    for z, r in ((-3.6, 0.32), (-2.7, 0.26), (2.7, 0.26), (3.6, 0.32)):
        m.tube((56.5, y + 0.8, z), (126.0, y + 0.8, z), r, n=6)
    for x in range(59, 126, 8 if NEAR else 16):
        m.box((x, y + 0.4, 0), 0.18, 0.4, 4.2)
    m.use(P["deck"])
    m.box((91.0, y + 2.6, 0), 35.0, 0.1, 0.9)
    m.box((151.5, y + 2.6, 0), 7.5, 0.1, 0.9)
    m.use(P["hull"])
    for x in range(60, 126, 9 if NEAR else 18):
        m.box((x, y + 1.3, 0), 0.12, 1.3, 0.8)
    for sg in (1, -1):
        boat(m, P, (40.0, 12.6, sg * 8.6), 8.0, sg)
        boat(m, P, (131.0, 10.6, sg * 8.0), 7.0, sg)
        rafts(m, P, 17.5, 12.6, sg * 8.8, 3)
    anchors(m, P, H, 189.0, 8.6)
    breakwater(m, P, H, 176.5, 179.0)
    staffs(m, P, H)
    m.use(P["plate"])
    for x, y, z, a, b, c in ((6.0, D(6), 0, 1.6, 0.5, 1.2), (74.0, D(74), 7.5, 1.6, 0.9, 1.2), (74.0, D(74), -7.5, 1.6, 0.9, 1.2), (108.0, D(108), 7.0, 1.4, 1.0, 1.4), (108.0, D(108), -7.0, 1.4, 1.0, 1.4), (174.0, D(174), 0, 1.2, 0.5, 1.4)):
        m.box((x, y + b, z), a, b, c)
    if NEAR:
        tackle(m, P, H, 187.0, 1.8)
        lockers = ((58.5, 1.4), (70.0, 1.2), (94.0, 1.5), (112.0, 1.2), (124.0, 1.0), (148.0, 1.2))
        vents = ((21.0, 15.2, 6.0), (30.0, 12.6, 8.6), (44.0, 15.2, 5.0), (92.0, D(92), 5.6), (104.0, D(104), 5.6), (146.0, D(146), 6.0), (166.0, D(168) + 2.9, 3.0))
        deck_gear(m, P, H, (3.0, 24.0, 58.0, 80.0, 104.0, 124.0, 150.0, 178.0, 190.0), lockers, vents)
    m.obj("hull.bits", sharp=30)


def build_names():
    names(NUMBER, NAME, 176.0, 4.6, 3.6, stern=(5.2, 1.1))


def build_rails():
    m, done = rails_mesh()
    side_rails(m, H, 0.4, 53.0)
    side_rails(m, H, 56.2, 155.8)
    side_rails(m, H, 159.2, 197.5)
    stern_rails(m, H)
    for key in ("a1", "a2", "a3", "b1", "b2", "b3", "bridge", "fo"):
        roof_rails(m, RINGS[key])
    wing_rails(m, 139.0, 16.75, 9.6, 1.0)
    y = D(100) + 2.7
    for sg in (1, -1):
        fence(m, (56.5, y, sg * 0.85), (125.5, y, sg * 0.85), 0, 1.5, 1.0)
        fence(m, (144.2, y, sg * 0.85), (158.8, y, sg * 0.85), 0, 1.5, 1.0)
    ladder_on(m, RINGS["a1"], 2, 0.5)
    ladder_on(m, RINGS["a2"], 6, 0.75)
    ladder_on(m, RINGS["b1"], 6, 0.75)
    ladder_on(m, RINGS["b2"], 6, 0.25)
    ladder_on(m, RINGS["b3"], 6, 0.3)
    ladder_on(m, RINGS["bridge"], 6, 0.5)
    done()


def build_finish():
    bake()


def build_paint():
    steel_skin(H, 38.0, (6.0, 7.0, 8.4, 10.0, 11.6), (10.6, 12.6, 13.4, 15.2, 16.2, 17.4, 18.9, 26.4), seed=43)
