"""A cruiser of our own: 173 m, a gun at either end, two fields of missile cells, two masts of three legs, the
flat aerials on her bridge's corners. Runs after escort.py; built twice, as the destroyer is."""

COLL = "cruiser_near" if NEAR else "cruiser"
STAGES = ["hull", "houses", "weapons", "mast", "bits", "names"] + (["rails", "finish", "paint"] if NEAR else ["finish"])
# of our own: the game writes others
NUMBER, NAME = "58", "KELVARY"
POSES = {"turn": {"radar1": 70, "radar2": 200, "radar3": 130}, "rest": {}}
H = Hull(
    173,
    deck=[[0, 8.8], [18, 10.2], [50, 10.6], [100, 10.6], [130, 9.0], [152, 5.6], [165, 2.4], [173, 0.25]],
    wl=[[0, 8.0], [22, 9.4], [55, 9.8], [98, 9.7], [124, 7.8], [144, 4.6], [157, 2.0], [165, 0.15]],
    sheer=[[0, 5.4], [50, 5.5], [105, 6.6], [145, 8.6], [173, 10.6]],
    keel=[[0, -0.7], [14, -3.5], [34, -6.0], [52, -6.9], [134, -6.9], [154, -5.8], [161, -3.2], [165, 0.0]]
    + [[168.5, 4.9], [171.5, 8.9], [173, 10.5]],
)
D = H.deck
RINGS = {}
# her two masts, said by the stage that builds them
MASTS = {}


def build_hull():
    clear()
    sea_stage()
    H.extra("cruiser")
    m = Mesh()
    H.build(m, paints())
    m.obj("hull", sharp=30)


def build_houses():
    clear(["hull.houses", "hull.roofs"])
    P = paints()
    m, R = Mesh(), Mesh()
    R.use(P["deck"])
    m.use(P["hull"])
    # aft: one long deck from the hangar to the after funnel, the hangar standing on it
    RINGS["aft"] = house(m, 44, 92, 9.2, D(44) - 0.3, 8.7, fore=0.5, aft=0.3, side=0.5, w1=9.3, roof=R)
    RINGS["hangar"] = house(m, 44.3, 62, 8.4, 8.7, 11.9, fore=0.5, aft=0.25, side=0.45, c=0.5, roof=R)
    hangar_doors(m, P, 44.0, 0.55, D(44), 11.9, (-4.1, 4.1), 3.2)
    # forward: two decks, a tall bridge with its cut corners, a house under the mast
    m.use(P["hull"])
    RINGS["fore"] = house(m, 100, 136.5, 9.3, D(100) - 0.3, 10.6, fore=0.9, aft=0.3, side=0.5, c=0.6, w1=8.6, roof=R)
    RINGS["fore2"] = house(m, 110, 132.5, 8.5, 10.6, 13.9, fore=0.7, aft=0.3, side=0.4, c=1.0, w1=8.1, roof=R)
    br = RINGS["bridge"] = house(m, 113, 130, 7.8, 13.9, 18.0, fore=1.3, aft=0.3, side=0.5, c=2.6, roof=R)
    RINGS["top"] = house(m, 114, 123.5, 3.8, 18.0, 20.2, fore=0.5, aft=0.2, side=0.35, c=0.6, roof=R)
    m.use(P["glass"])
    windows(m, br, 0.66, 0.86)
    # the flat aerials: on the bridge's four corners, and two that look aft from the hangar
    m.use(P["plate"])
    for i in (1, 3, 5, 7):
        panel(m, br, i, 0.33, 2.7)
    for t in (0.22, 0.78):
        panel(m, RINGS["hangar"], 6, 0.52, 2.2, t=t)
    for key, y0, y1, where in (
        ("aft", D(60), 8.7, ((0, 0.25), (0, 0.6), (0, 0.9), (4, 0.25), (4, 0.6), (4, 0.9), (2, 0.5))),
        ("hangar", 8.7, 11.9, ((0, 0.8), (4, 0.8))),
        ("fore", D(118), 10.6, ((0, 0.2), (0, 0.6), (4, 0.2), (4, 0.6), (6, 0.3))),
        ("fore2", 10.6, 13.9, ((0, 0.15), (4, 0.15), (6, 0.7))),
        ("bridge", 13.9, 18.0, ((6, 0.25), (6, 0.75))),
    ):
        for i, t in where:
            door(m, RINGS[key], i, t, y0, y1)
    S = [stack(m, P, 80, 88, 2.9, 8.6, 17.8), stack(m, P, 101.5, 109, 3.0, 10.5, 19.8, fore=1.0, aft=0.9)]
    wings(m, R, P, 126.0, 14.95, 8.8, 0.9)
    m.obj("hull.houses", sharp=30)
    roofs(R, "hull.roofs")
    points("stack", S)


def build_weapons():
    clear(["hull.weapons", "mount_"])
    P = paints()
    m = Mesh()
    g = [gun(m, P, 153.0, D(153) + 0.1), gun(m, P, 9.5, D(9.5) + 0.1, 180)]
    c = [ciws(m, P, (134.3, 10.6, 0), 0), ciws(m, P, (47.6, 11.9, 0), 180)]
    fore = cells(m, P, 139.5, 148.0, 4.5, D(139.5) - 0.3, D(148) + 0.35, 4, 4)
    aft = cells(m, P, 64.0, 77.0, 4.8, 8.6, 9.05, 4, 7)
    canisters(m, P, (96.0, D(96) - 0.1, 0))
    for sg in (1, -1):
        tubes(m, P, (93.0, D(93), sg * 7.2), sg)
    m.obj("hull.weapons", sharp=30)
    points("gun", g)
    points("ciws", c)
    points("cell", fore + aft)


def build_mast():
    clear(["hull.mast", "radar"])
    P = paints()
    m = Mesh()
    T = MASTS["fore"] = tripod(m, P, 120.0, 20.2, 36.0, low=3.0)
    A = MASTS["aft"] = tripod(m, P, 59.0, 11.9, 27.0, lean=1.2, spread=2.3, yard=3.6, low=2.5)
    dome(m, P, T["high"], 0.6, 0.15)
    dome(m, P, A["high"], 0.5, 0.15)
    for sg in (1, -1):
        dome(m, P, (53.0, 11.9, sg * 5.6), 1.0)
        dome(m, P, (126.6, 18.0, sg * 4.6), 0.8, 0.3)
    if NEAR:
        for sg in (1, -1):
            whip(m, P, (128.0, 18.0, sg * 5.6), 7.5, (1.2, 0, sg * 0.8))
            whip(m, P, (111.5, 13.9, sg * 6.6), 8.0, (-1.4, 0, sg * 0.6))
            whip(m, P, (78.5, 8.7, sg * 7.8), 9.0, (0, 0, sg * 2.4))
            light(m, P, (128.6, 18.0, sg * 3.4), sg * 40)
        whip(m, P, (50.5, 11.9, -6.8), 8.0, (-1.5, 0, -1.2))
    m.obj("hull.mast", sharp=30)
    radar("radar1", P, T["low"], 4.4, 1.6)
    radar("radar2", P, A["low"], 3.4, 1.3)
    radar("radar3", P, (127.4, 18.0, 0), 2.2, bar=True, foot=1.1)
    point("mast", vadd(T["top"], (0, 0.1, 0)), "lamp")
    point("port", (126.0, 15.2, -9.8), "lamp")
    point("starboard", (126.0, 15.2, 9.8), "lamp")
    point("stern", (0.2, D(0) + 1.2, 0), "lamp")


def build_bits():
    clear(["hull.bits"])
    P = paints()
    m = Mesh()
    pad(m, P, H, 17.0, 43.0)
    for sg in (1, -1):
        boat(m, P, (97.0, D(97), sg * 7.7), 7.0, sg)
        rafts(m, P, 64.5, 8.7, sg * 8.2)
        rafts(m, P, 111.0, 10.6, sg * 8.3, 2)
    anchors(m, P, H, 164.2, 6.9)
    breakwater(m, P, H, 158.5, 161.2)
    staffs(m, P, H)
    # what stands about on her roofs
    m.use(P["plate"])
    for x, y, z, a, b, c in ((70.5, 9.05, 0, 0.6, 0.3, 0.6), (90.0, 8.7, 0, 0.9, 0.6, 2.4), (98.5, D(98.5), 0, 0.8, 0.7, 2.8), (112.0, 13.9, 5.4, 1.0, 0.5, 0.8), (112.0, 13.9, -5.4, 1.0, 0.5, 0.8)):
        m.box((x, y + b, z), a, b, c)
    if NEAR:
        tackle(m, P, H, 164.0)
        lockers = ((50.0, 1.4), (58.0, 0.9), (72.0, 1.6), (86.0, 1.0), (106.0, 1.2), (120.0, 1.4), (131.0, 0.8))
        vents = ((56.0, 11.9, 3.2), (79.0, 8.7, 7.2), (90.5, 8.7, 6.0), (103.5, 10.6, 7.4), (134.5, 10.6, 4.6), (116.0, 13.9, 7.2), (124.5, 18.0, 5.6))
        deck_gear(m, P, H, (2.5, 46.0, 70.0, 96.0, 136.0, 155.5, 165.5), lockers, vents)
        # the lamps the helicopter is brought in by, a crane for the boats
        m.use(P["dark"])
        for z in (-2.0, 0.0, 2.0):
            m.box((44.9, 12.05, z), 0.12, 0.14, 0.3)
        m.use(P["hull"])
        m.tube((94.0, D(94), 0), (94.0, D(94) + 4.2, 0), 0.3, n=8)
        m.path([(94.0, D(94) + 4.0, 0), (98.5, D(94) + 5.4, 0)], 0.16, n=6)
    m.obj("hull.bits", sharp=30)


def build_names():
    names(NUMBER, NAME, 146.5, 3.9, 3.2)


def build_rails():
    m, done = rails_mesh()
    side_rails(m, H, 44.0, 170.5)
    side_rails(m, H, 0.4, 17.0)
    stern_rails(m, H)
    pad_nets(m, H, 17.0, 43.5)
    roof_rails(m, RINGS["aft"], skip=(6,))
    for key in ("hangar", "fore", "fore2", "bridge"):
        roof_rails(m, RINGS[key])
    roof_rails(m, RINGS["top"], skip=(6,))
    wing_rails(m, 126.0, 14.95, 8.8, 0.9)
    ladder_on(m, RINGS["aft"], 2, 0.2)
    ladder_on(m, RINGS["hangar"], 2, 0.8)
    ladder_on(m, RINGS["fore"], 6, 0.75)
    ladder_on(m, RINGS["fore2"], 6, 0.25)
    ladder_on(m, RINGS["bridge"], 6, 0.5)
    done()


def build_finish():
    bake()


def build_paint():
    steel_skin(H, 38.8, (5.4, 6.2, 7.2, 8.4, 9.6), (8.7, 10.6, 11.9, 13.9, 18.0, 20.2, 17.8, 19.8), seed=27)
