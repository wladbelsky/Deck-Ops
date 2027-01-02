"""A missile destroyer of the 1960s, of our own: 133 m, a gun at either end, two funnels, a mast of lattice, a launcher
with two arms aft. Her proportions are those of the destroyers of 1960 (a photograph from abeam and the published
length and beam). Runs after escort.py and escort60.py; built twice, as the others are."""

COLL = "destroyer60_near" if NEAR else "destroyer60"
STAGES = ["hull", "houses", "weapons", "mast", "bits", "names"] + (["rails", "finish", "paint"] if NEAR else ["finish"])
# of our own: the game writes others
NUMBER, NAME = "22", "HOLLIN"
POSES = {"turn": {"radar1": 70, "radar2": 200, "radar3": 130}, "rest": {}}
H = Hull(
    133,
    deck=[[0, 5.6], [12, 6.6], [35, 7.1], [70, 7.15], [92, 6.4], [112, 4.2], [125, 1.9], [133, 0.22]],
    wl=[[0, 5.2], [14, 6.3], [38, 6.9], [68, 6.9], [88, 5.7], [106, 3.4], [119, 1.4], [127, 0.15]],
    sheer=[[0, 4.1], [30, 4.2], [75, 5.2], [110, 7.4], [133, 9.6]],
    keel=[[0, -0.5], [10, -2.6], [26, -4.2], [40, -4.6], [104, -4.6], [119, -4.0], [124, -2.2], [127, 0.0]]
    + [[129.6, 4.4], [131.8, 7.9], [133, 9.5]],
)
D = H.deck
RINGS, MASTS = {}, {}


def build_hull():
    clear()
    sea_stage()
    H.extra("destroyer60")
    m = Mesh()
    H.build(m, paints())
    outside_out(m.obj("hull", sharp=30))


def build_houses():
    clear(["hull.houses", "hull.roofs"])
    P = paints()
    m, R = Mesh(), Mesh()
    R.use(P["deck"])
    m.use(P["hull"])
    # one long low house along her middle, a gun's platform and the launcher's magazine at its after end
    RINGS["mag"] = house(m, 17.5, 34, 4.9, D(17.5) - 0.3, 6.9, fore=0.2, aft=0.6, side=0.4, c=0.6, roof=R)
    RINGS["long"] = house(m, 34.5, 86, 5.4, D(34.5) - 0.3, 7.7, fore=0.2, aft=0.3, side=0.3, c=0.4, roof=R)
    RINGS["aft2"] = house(m, 46, 74.5, 4.0, 7.7, 10.2, fore=0.3, aft=0.3, side=0.3, c=0.4, roof=R)
    # forward: the house the bridge stands on, narrower deck by deck
    RINGS["fore"] = house(m, 84, 110.5, 6.1, D(84) - 0.3, 9.0, fore=0.5, aft=0.2, side=0.35, c=0.6, w1=3.6, roof=R)
    RINGS["fore2"] = house(m, 88, 108.5, 5.2, 9.0, 11.6, fore=0.4, aft=0.3, side=0.3, c=0.9, w1=3.4, roof=R)
    br = RINGS["bridge"] = house(m, 95.5, 107, 4.6, 11.6, 14.3, fore=0.4, aft=0.3, side=0.15, c=1.2, w1=3.4, roof=R)
    RINGS["top"] = house(m, 95.8, 102.5, 2.7, 14.3, 16.2, fore=0.3, aft=0.2, side=0.2, c=0.5, roof=R)
    m.use(P["glass"])
    windows(m, br, 0.52, 0.82, pane=0.9, gap=0.18)
    for key, y0, y1, where in (
        ("mag", D(25), 6.9, ((0, 0.6), (4, 0.6))),
        ("long", D(60), 7.7, ((0, 0.15), (0, 0.4), (0, 0.7), (4, 0.15), (4, 0.4), (4, 0.7))),
        ("aft2", 7.7, 10.2, ((0, 0.3), (0, 0.8), (4, 0.3), (4, 0.8), (6, 0.5))),
        ("fore", D(98), 9.0, ((0, 0.25), (0, 0.7), (4, 0.25), (4, 0.7))),
        ("fore2", 9.0, 11.6, ((0, 0.2), (4, 0.2), (6, 0.6))),
        ("bridge", 11.6, 14.3, ((6, 0.3), (6, 0.7))),
    ):
        for i, t in where:
            door(m, RINGS[key], i, t, y0, y1)
    # the two funnels, upright and square-shouldered, the after one at the foot of the great aerial
    S = [stack(m, P, 62.5, 70, 2.3, 10.1, 19.6, fore=0.9, aft=0.1, side=0.35), stack(m, P, 85.0, 91.5, 2.3, 11.5, 20.6, fore=0.9, aft=0.1, side=0.35)]
    wings(m, R, P, 104.0, 12.1, 5.0, 0.9)
    m.obj("hull.houses", sharp=30)
    roofs(R, "hull.roofs")
    points("stack", S)


def build_weapons():
    clear(["hull.weapons", "mount_"])
    P = paints()
    m = Mesh()
    g = [single(m, P, 117.5, D(117.5) + 0.1), single(m, P, 41.0, 7.75, 180)]
    a = arms(m, P, 25.5, 6.95, 180)
    rockets(m, P, (78.5, 7.7, 0))
    # what points them: the guns' sight over the bridge, two dishes that look aft
    sight(m, P, (99.5, 16.2, 0))
    director(m, P, (57.0, 10.2, 0), 1.25, 180)
    m.use(P["hull"])
    m.tube((50.5, 10.2, 0), (50.5, 12.4, 0), 1.3, 1.1, n=12)
    director(m, P, (50.5, 12.4, 0), 1.25, 180)
    for sg in (1, -1):
        tubes(m, P, (81.0, 7.7, sg * 3.9), sg)
    m.obj("hull.weapons", sharp=30)
    points("gun", g)
    points("cell", a)


def build_mast():
    clear(["hull.mast", "radar"])
    P = paints()
    m = Mesh()
    T = MASTS["main"] = truss(m, P, 94.0, 11.6, 30.0, a=1.9, b=0.6, lean=1.2, yard=4.4, high=3.3)
    # the after mast: a short tower ahead of the second funnel for the great aerial
    A = MASTS["aft"] = truss(m, P, 73.0, 10.1, 21.5, a=1.5, b=0.8, lean=0.0, bays=3, yard=2.6, pole=False)
    if NEAR:
        for sg in (1, -1):
            whip(m, P, (105.0, 14.3, sg * 2.8), 7.0, (1.0, 0, sg * 0.8))
            whip(m, P, (89.0, 11.6, sg * 4.6), 8.0, (-1.2, 0, sg * 0.8))
            whip(m, P, (47.5, 10.2, sg * 3.4), 9.0, (-0.6, 0, sg * 2.2))
            light(m, P, (105.6, 14.3, sg * 2.0), sg * 40)
    m.obj("hull.mast", sharp=30)
    frame_radar("radar1", P, (73.0, A["top"][1] - 4.6, 0), 5.6, 4.6, foot=0.9, bend=0.3)
    frame_radar("radar2", P, T["high"], 5.4, 1.7, foot=0.6, bend=0.7)
    radar("radar3", P, T["low"], 1.8, bar=True, foot=0.9)
    point("mast", vadd(T["top"], (0, 0.1, 0)), "lamp")
    point("port", (104.0, 12.4, -5.9), "lamp")
    point("starboard", (104.0, 12.4, 5.9), "lamp")
    point("stern", (0.2, D(0) + 1.2, 0), "lamp")


def build_bits():
    clear(["hull.bits"])
    P = paints()
    m = Mesh()
    for sg in (1, -1):
        boat(m, P, (69.0, 7.7, sg * 4.6), 7.0, sg)
        rafts(m, P, 48.0, 7.7, sg * 4.75, 2)
        rafts(m, P, 89.5, 9.0, sg * 5.4, 2)
    anchors(m, P, H, 126.0, 6.2)
    breakwater(m, P, H, 121.5, 123.6)
    staffs(m, P, H)
    m.use(P["plate"])
    for x, y, z, a, b, c in ((8.0, D(8), 0, 1.4, 0.4, 0.9), (12.5, D(12.5), 2.2, 0.7, 0.4, 0.7), (36.0, 7.7, 3.2, 0.7, 0.6, 0.9), (59.8, 10.2, 2.4, 0.9, 0.5, 0.8), (93.0, 11.6, -3.2, 0.8, 0.6, 0.6)):
        m.box((x, y + b, z), a, b, c)
    if NEAR:
        tackle(m, P, H, 126.0, 1.2)
        lockers = ((37.0, 1.0), (52.0, 1.4), (63.0, 0.9), (76.0, 1.3), (92.0, 0.8), (99.0, 1.1))
        vents = ((44.5, 7.7, 3.8), (55.0, 7.7, 4.6), (60.0, 7.7, 4.6), (75.5, 7.7, 4.4), (86.5, 9.0, 5.0), (93.5, 9.0, 5.0), (109.4, 9.0, 1.9))
        deck_gear(m, P, H, (2.5, 16.0, 36.0, 58.0, 84.0, 113.0, 122.0, 128.0), lockers, vents)
    m.obj("hull.bits", sharp=30)


def build_names():
    names(NUMBER, NAME, 117.5, 3.0, 2.7, stern=(2.3, 0.7))


def build_rails():
    m, done = rails_mesh()
    side_rails(m, H, 0.4, 131.0)
    stern_rails(m, H)
    for key in ("mag", "long", "aft2", "fore", "fore2", "bridge"):
        roof_rails(m, RINGS[key])
    wing_rails(m, 104.0, 12.1, 5.0, 0.9)
    ladder_on(m, RINGS["long"], 6, 0.25)
    ladder_on(m, RINGS["aft2"], 6, 0.75)
    ladder_on(m, RINGS["fore"], 6, 0.8)
    ladder_on(m, RINGS["fore2"], 6, 0.2)
    ladder_on(m, RINGS["bridge"], 6, 0.5)
    done()


def build_finish():
    bake()


def build_paint():
    steel_skin(H, 36.0, (4.2, 4.8, 5.8, 7.0, 8.4), (6.9, 7.7, 9.0, 10.2, 11.6, 14.3, 16.2, 19.6, 20.6), seed=31)
