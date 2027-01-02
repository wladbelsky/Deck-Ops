"""An old destroyer of the 1960s, of our own: 119 m, built in the last war and rebuilt since — a house with two guns at
either end, two raked funnels, a low freeboard aft, a small hangar for a helicopter without a pilot. Her proportions
are those of the war's last destroyers after their rebuilding (a side view in a manual of the U.S. Navy). Runs after
escort.py and escort60.py; in the game's lists she takes the frigate's place."""

COLL = "frigate60_near" if NEAR else "frigate60"
STAGES = ["hull", "houses", "weapons", "mast", "bits", "names"] + (["rails", "finish", "paint"] if NEAR else ["finish"])
NUMBER, NAME = "84", "WENDRY"
POSES = {"turn": {"radar1": 70, "radar2": 200, "radar3": 130}, "rest": {}}
H = Hull(
    119,
    deck=[[0, 4.6], [10, 5.6], [30, 6.15], [62, 6.2], [84, 5.4], [102, 3.4], [112, 1.6], [119, 0.2]],
    wl=[[0, 4.2], [12, 5.4], [34, 6.0], [60, 5.95], [80, 4.8], [97, 2.8], [108, 1.1], [114.5, 0.12]],
    sheer=[[0, 3.0], [35, 3.3], [70, 4.6], [100, 6.3], [119, 7.6]],
    keel=[[0, -0.4], [9, -2.2], [24, -3.9], [36, -4.3], [94, -4.3], [107, -3.7], [111.5, -2.0], [114.5, 0.0]]
    + [[116.3, 3.4], [117.9, 6.1], [119, 7.5]],
)
D = H.deck
RINGS, MASTS = {}, {}


def build_hull():
    clear()
    sea_stage()
    H.extra("frigate60")
    m = Mesh()
    H.build(m, paints())
    outside_out(m.obj("hull", sharp=30))


def build_houses():
    clear(["hull.houses", "hull.roofs"])
    P = paints()
    m, R = Mesh(), Mesh()
    R.use(P["deck"])
    m.use(P["hull"])
    # aft: the small hangar with its deck on the house's roof; the block between the funnels; the bridge
    RINGS["aft"] = house(m, 27, 46.5, 4.3, D(27) - 0.3, 6.4, fore=0.2, aft=0.3, side=0.25, c=0.4, roof=R)
    RINGS["hangar"] = house(m, 38, 46.5, 3.9, 6.4, 9.8, fore=0.2, aft=0.15, side=0.2, c=0.35, roof=R)
    hangar_doors(m, P, 38.0, 0.1, 6.4, 9.8, (0.0,), 2.4)
    m.use(P["hull"])
    RINGS["mid"] = house(m, 47, 66, 4.4, D(47) - 0.3, 7.0, fore=0.2, aft=0.2, side=0.25, c=0.4, roof=R)
    RINGS["fore"] = house(m, 64.5, 84, 5.3, D(64.5) - 0.3, 7.7, fore=0.4, aft=0.2, side=0.3, c=0.5, w1=4.2, roof=R)
    RINGS["fore2"] = house(m, 66.5, 81.5, 4.6, 7.7, 10.2, fore=0.3, aft=0.3, side=0.25, c=0.7, w1=4.1, roof=R)
    br = RINGS["bridge"] = house(m, 70.5, 81, 4.2, 10.2, 12.8, fore=0.3, aft=0.3, side=0.1, c=1.3, roof=R)
    m.use(P["glass"])
    windows(m, br, 0.5, 0.82, pane=0.85, gap=0.18)
    m.use(P["hull"])
    RINGS["low"] = house(m, 85, 90, 3.0, D(85) - 0.2, D(88) + 2.4, fore=0.3, aft=0.2, side=0.2, c=0.4, roof=R)
    for key, y0, y1, where in (
        ("aft", D(36), 6.4, ((0, 0.25), (0, 0.75), (4, 0.25), (4, 0.75))),
        ("mid", D(56), 7.0, ((0, 0.3), (0, 0.75), (4, 0.3), (4, 0.75))),
        ("fore", D(74), 7.7, ((0, 0.25), (0, 0.7), (4, 0.25), (4, 0.7))),
        ("fore2", 7.7, 10.2, ((0, 0.2), (4, 0.2), (6, 0.6))),
        ("bridge", 10.2, 12.8, ((6, 0.3), (6, 0.7))),
    ):
        for i, t in where:
            door(m, RINGS[key], i, t, y0, y1)
    # two slim funnels that lean aft
    S = [stack(m, P, 47.0, 51.8, 1.7, 6.9, 14.6, fore=1.3, aft=-0.9, side=0.2, c=0.7), stack(m, P, 61.0, 66.0, 1.75, 6.9, 15.4, fore=1.4, aft=-1.0, side=0.2, c=0.7)]
    wings(m, R, P, 78.5, 10.7, 5.0, 0.8)
    m.obj("hull.houses", sharp=30)
    roofs(R, "hull.roofs")
    points("stack", S)


def build_weapons():
    clear(["hull.weapons", "mount_"])
    P = paints()
    m = Mesh()
    g = [twin(m, P, 94.5, D(94.5) + 0.1), twin(m, P, 21.0, D(21) + 0.1, 180)]
    rockets(m, P, (56.5, 7.0, 0))
    sight(m, P, (75.0, 12.8, 0))
    for sg in (1, -1):
        tubes(m, P, (87.5, D(87.5), sg * 3.9), sg)
        # the racks for depth charges at her stern
        m.use(P["plate"])
        m.box((2.6, D(2.6) + 0.55, sg * 2.6), 2.0, 0.5, 0.45)
    m.obj("hull.weapons", sharp=30)
    points("gun", g)


def build_mast():
    clear(["hull.mast", "radar"])
    P = paints()
    m = Mesh()
    T = MASTS["main"] = truss(m, P, 69.0, 10.1, 26.5, a=1.7, b=0.55, lean=0.9, yard=4.0, low=3.3)
    # a short pole on the hangar with its aerials
    m.use(P["hull"])
    m.tube((44.0, 9.8, 0), (43.8, 16.5, 0), 0.22, 0.1, n=8)
    m.box((43.9, 14.0, 0), 0.1, 0.09, 1.9)
    if NEAR:
        for sg in (1, -1):
            whip(m, P, (79.5, 12.8, sg * 3.2), 7.0, (1.0, 0, sg * 0.8))
            whip(m, P, (45.5, 9.8, sg * 3.2), 8.0, (-0.8, 0, sg * 1.4))
            light(m, P, (80.0, 12.8, sg * 2.2), sg * 40)
    m.obj("hull.mast", sharp=30)
    frame_radar("radar1", P, T["high"], 4.8, 2.6, foot=0.6, bend=0.6)
    frame_radar("radar2", P, T["low"], 2.8, 1.0, foot=0.5, bend=0.4)
    radar("radar3", P, (79.2, 12.8, 0), 1.6, bar=True, foot=0.9)
    point("mast", vadd(T["top"], (0, 0.1, 0)), "lamp")
    point("port", (78.5, 11.0, -5.7), "lamp")
    point("starboard", (78.5, 11.0, 5.7), "lamp")
    point("stern", (0.2, D(0) + 1.2, 0), "lamp")


def build_bits():
    clear(["hull.bits"])
    P = paints()
    m = Mesh()
    for sg in (1, -1):
        boat(m, P, (69.5, 7.7, sg * 4.3) if sg > 0 else (53.0, 7.0, sg * 3.7), 6.5, sg)
        rafts(m, P, 40.5, 9.8, sg * 3.2, 3)
        rafts(m, P, 60.5, 7.0, sg * 3.9, 2)
    anchors(m, P, H, 113.0, 4.9)
    breakwater(m, P, H, 98.5, 100.4, 1.0)
    staffs(m, P, H)
    m.use(P["plate"])
    for x, y, z, a, b, c in ((10.0, D(10), 0, 1.2, 0.4, 0.8), (13.5, D(13.5), -2.0, 0.6, 0.4, 0.6), (49.0, 7.0, 2.6, 0.7, 0.5, 0.6), (68.0, 7.7, -3.4, 0.7, 0.5, 0.6), (104.0, D(104), 0, 0.8, 0.35, 0.6)):
        m.box((x, y + b, z), a, b, c)
    if NEAR:
        tackle(m, P, H, 112.0, 1.0)
        lockers = ((30.0, 0.9), (42.0, 1.2), (55.0, 1.0), (72.0, 1.2), (80.0, 0.8))
        vents = ((33.0, 6.4, 3.2), (36.0, 6.4, 3.2), (54.0, 7.0, 3.6), (59.5, 7.0, 3.2), (66.5, 7.7, 4.4), (83.0, 7.7, 2.6))
        deck_gear(m, P, H, (2.0, 14.0, 26.0, 48.0, 66.0, 84.0, 101.0, 114.0), lockers, vents)
    m.obj("hull.bits", sharp=30)


def build_names():
    names(NUMBER, NAME, 103.0, 2.4, 2.3, stern=(1.5, 0.6))


def build_rails():
    m, done = rails_mesh()
    side_rails(m, H, 0.4, 117.0)
    stern_rails(m, H)
    for key in ("aft", "hangar", "mid", "fore", "fore2", "bridge"):
        roof_rails(m, RINGS[key])
    wing_rails(m, 78.5, 10.7, 5.0, 0.8)
    ladder_on(m, RINGS["aft"], 6, 0.25)
    ladder_on(m, RINGS["hangar"], 2, 0.8)
    ladder_on(m, RINGS["fore2"], 6, 0.25)
    ladder_on(m, RINGS["bridge"], 6, 0.5)
    done()


def build_finish():
    bake()


def build_paint():
    steel_skin(H, 32.0, (3.1, 3.7, 4.6, 5.7, 6.8), (6.4, 7.0, 7.7, 9.8, 10.2, 12.8, 14.6, 15.4), seed=41)
