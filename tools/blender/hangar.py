"""What stands about in the hangar: seen when the game cuts the deck away to look inside (js/deck3d.js, `open`),
and at no other time.

It is in the ship's own frame (ship.py): x from the stern, z to starboard, y = 0 the flight deck, so it needs no
placing. The hangar runs from x 52 to 250 and from z -15 to 15, its deck at -10.5. The aircraft stand slantwise
to port in bays 17 m apart from x = 84 on (`SIM.K.BAY`, `HANGAR` in js/deck3d.js) and are rolled along a lane to
starboard: so things stand only in a strip along the port wall, hang on the starboard one, and fill the aft end.

Parts: `marks` (lines on the deck), `walls` (frames, pipes, lamps, hoses, lockers), `stores` (tanks on racks,
crates, bottles, tires), `works` (engines on their stands, benches, tool chests, steps, jacks), `truck` (a fork
lift). Runs after ordnance.py, whose drop tank it uses.

Another ship's hangar is furnished by the same code: a file that runs before this one says `ROOM` (hangar60.py) —
the collection's name, the deck's and the frames' heights, the room (from, to, half its width), the elevators'
doors, where the bays are, the lockers, and `pit`: where an elevator in the middle of the deck comes down."""

ROOM = globals().get("ROOM", {})
COLL = ROOM.get("coll", "hangar")
STAGES = ["marks", "walls", "stores", "works", "truck", "finish"]
POSES = {"parked": {}, "rest": {}}
SHOW = ()
HIDDEN = {}
LOADOUTS = {}
UNSHADED = ("marks",)
FLOOR, TOP = ROOM.get("heights", (-10.5, -3.75))
X0, X1, HALF = ROOM.get("room", (52, 250, 15.0))
# where an elevator's door is: nothing stands before it or hangs there. (side, from, to)
DOORS = ROOM.get("doors", ((1, 225, 242), (1, 177.5, 194.5), (1, 104.5, 121.5), (-1, 58, 75)))
BAYS = ROOM.get("bays", [84 + 17 * i for i in range(10)])
LOCKERS = ROOM.get("lockers", ((82, 3), (89, 4), (127, 4), (134, 3), (152, 4), (166, 3), (200, 4), (212, 3), (246, 2)))
# (from, to, port, starboard) of the platform of an elevator in the middle of the deck, where it stands when down
PIT = ROOM.get("pit")
# how far from the after end the first hose hangs on a wall (one every 12 m from there)
HUNG = ROOM.get("hung", 5)


# the numbers below were written for the first hangar (x 52 … 250, 30 m wide): by its after end, by its forward
# end, along a wall, and across its middle
def AFT(x):
    return X0 + (x - 52)


def FORE(x):
    return X1 + (x - 250)


def WALL(z):
    return z - math.copysign(15 - HALF, z)


def MID(z):
    return z * (HALF / 15)


class Plain(Mesh):
    """The same mesher with rounder things made of half as many faces: all this is seen from above, from afar."""

    def spin(self, c, axis, prof, n=24, capA=True, capB=True):
        Mesh.spin(self, c, axis, prof, max(6, round(n * 0.5)), capA, capB)


def door(sg, x, w=0.6):
    return any(s == sg and a - w < x < b + w for s, a, b in DOORS)


def stand(m, fn, x, z, deg=0.0, y=FLOOR):
    """Something built about the origin on y = 0, stood on the hangar's deck and turned."""
    q = Plain()
    fn(q)
    q.turn((0, 0, 0), (0, 1, 0), deg)
    q.move((x, y, z))
    m.take(q)


def stripe(m, a, b, w=0.12):
    """A painted line from a to b (x, z): a sliver just over the deck."""
    d = math.hypot(b[0] - a[0], b[1] - a[1])
    nx, nz = -(b[1] - a[1]) / d * w / 2, (b[0] - a[0]) / d * w / 2
    y = FLOOR + 0.02
    m.plate([(a[0] + nx, y, a[1] + nz), (b[0] + nx, y, b[1] + nz), (b[0] - nx, y, b[1] - nz), (a[0] - nx, y, a[1] - nz)], (0, 0.012, 0))


def build_marks():
    m = Mesh()
    white, yellow, red = mat("h_white", 0xC9CCC8, 0.8), mat("h_yellow", 0xD0A426, 0.75), mat("h_red", 0xA83A2C, 0.8)
    # the lane to starboard, and the slant lines between the bays
    m.use(yellow)
    x = AFT(60.0)
    while x < (PIT[0] - 2 if PIT else FORE(246)):
        stripe(m, (x, MID(4.6)), (x + 3, MID(4.6)), 0.16)
        x += 5
    m.use(white)
    c, s = math.cos(math.radians(40)), math.sin(math.radians(40))
    for b in BAYS + [BAYS[-1] + 17]:
        x0 = b - 8.5
        if x0 > FORE(243):
            break
        stripe(m, (x0 - 8.5 * c, MID(-5.2) + 8.5 * s), (x0 + 8.5 * c, MID(-5.2) - 8.5 * s))
        # where the nose wheel stops
        if b != BAYS[-1] + 17:
            stripe(m, (b + 4.4 * c - 0.7 * s, MID(-5.2) - 4.4 * s - 0.7 * c), (b + 4.4 * c + 0.7 * s, MID(-5.2) - 4.4 * s + 0.7 * c), 0.2)
    # red and yellow before every door
    for sg, a, b in DOORS:
        n = 0
        x = a + 1.0
        while x < b - 1.0:
            m.use(red if n % 2 else yellow)
            stripe(m, (x, (HALF - 1.1) * sg), (min(x + 1.2, b - 1.0), (HALF - 1.1) * sg), 0.45)
            x += 1.2
            n += 1
    # … and round the place an elevator in the middle of the deck comes down on
    if PIT:
        a, b, z0, z1 = PIT
        ring = [(a - 0.5, z0 - 0.5), (b + 0.5, z0 - 0.5), (b + 0.5, z1 + 0.5), (a - 0.5, z1 + 0.5)]
        n = 0
        for i in range(4):
            p, q = ring[i], ring[(i + 1) % 4]
            d = math.hypot(q[0] - p[0], q[1] - p[1])
            k = round(d / 1.2)
            at = lambda f: (p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f)
            for j in range(k):
                m.use(red if n % 2 else yellow)
                stripe(m, at(j / k), at((j + 1) / k), 0.45)
                n += 1
    m.obj("marks")


def extinguisher(m):
    m.use(mat("h_red_gloss", 0xB02A20, 0.4))
    m.spin((0, 0, 0), (0, 1, 0), [(0, 0.09), (0.5, 0.09), (0.58, 0.04), (0.64, 0.03)], 10)
    m.use(mat("trim"))
    m.box((0, 0.68, 0), 0.07, 0.03, 0.03)


def locker(m, n=3, color=0x6F7C86):
    """n tall lockers side by side, their doors to +z."""
    m.use(mat("h_locker", color, 0.6))
    m.box((0, 0.95, 0), 0.31 * n, 0.95, 0.25)
    m.use(mat("trim"))
    for i in range(n + 1):
        m.box((-0.31 * n + 0.62 * i, 0.95, 0.253), 0.008, 0.9, 0.006)
    for i in range(n):
        m.box((-0.31 * n + 0.62 * i + 0.5, 1.0, 0.26), 0.015, 0.07, 0.015)


def reel(m):
    """A hose on its reel, its axis along z, hung on a wall behind it."""
    m.use(mat("h_red_gloss"))
    for z in (-0.13, 0.13):
        m.spin((0, 0, z - 0.012), (0, 0, 1), [(0, 0.42), (0.024, 0.42)], 18)
    m.use(mat("h_hose", 0x2A2724, 0.85))
    m.spin((0, 0, -0.11), (0, 0, 1), [(0, 0.33), (0.05, 0.36), (0.17, 0.36), (0.22, 0.33)], 18)


def build_walls():
    m = Mesh()
    steel, pipe = mat("h_frame", 0x9AA19F, 0.7), mat("h_pipe", 0x7F8A90, 0.5)
    lamp = mat("h_lamp", 0xFFF1D6, 0.5, emit=2.2)
    for sg in (1, -1):
        w = HALF * sg
        x = AFT(54.0)
        while x < FORE(249):
            if not door(sg, x):
                m.use(steel)
                m.box((x, (FLOOR + TOP) / 2, w - 0.13 * sg), 0.07, (TOP - FLOOR) / 2, 0.13)
            if not door(sg, x + 3, 1.6):
                m.use(lamp)
                m.box((x + 3, TOP - 0.85, w - 0.16 * sg), 0.9, 0.07, 0.08)
            x += 6.0
        # pipes and a cable tray along the wall, over the doors
        for y, r, col in ((TOP - 0.4, 0.1, pipe), (TOP - 0.65, 0.06, mat("h_red_gloss")), (TOP - 1.3, 0.05, mat("h_blue", 0x36608A, 0.5))):
            if y < TOP - 0.75:
                # (the lowest stops at the doors)
                cuts = sorted((a, b) for s, a, b in DOORS if s == sg)
                x0 = X0 + 0.2
                for a, b in cuts + [(X1 - 0.2, None)]:
                    m.use(col)
                    m.tube((x0, y, w - 0.3 * sg), (a - 0.2, y, w - 0.3 * sg), r, r, 8)
                    x0 = None if b is None else b + 0.2
            else:
                m.use(col)
                m.tube((X0 + 0.2, y, w - 0.34 * sg), (X1 - 0.2, y, w - 0.34 * sg), r, r, 8)
        # what hangs on it: hoses, extinguishers, a box of switches
        for i, x in enumerate(range(int(X0) + HUNG, int(X1) - 2, 12)):
            if door(sg, x, 1.0):
                continue
            q = Plain()
            reel(q)
            q.move((x, FLOOR + 1.7, w - 0.35 * sg))
            m.take(q)
            for dx in (0.9, 1.25):
                stand(m, extinguisher, x + dx, w - 0.4 * sg, y=FLOOR + 0.9)
            m.use(mat("h_box", 0xB7BDB9, 0.55))
            m.box((x - 1.1, FLOOR + 1.6, w - 0.3 * sg), 0.3, 0.42, 0.1)
    # lockers along the starboard wall, thin enough for the lane
    for x, col in LOCKERS:
        stand(m, lambda q, n=col: locker(q, n), x, WALL(14.55), 180)
    m.obj("walls")


def crate(m, w, h, d, col=0x7A6A48):
    """A wooden crate with its battens."""
    m.use(mat("h_wood_%06x" % col, col, 0.85))
    m.box((0, h / 2 + 0.06, 0), w / 2, h / 2, d / 2)
    m.use(mat("h_batten", 0x5E5136, 0.85))
    for x in (-w / 2 + 0.06, w / 2 - 0.06):
        for z in (-d / 2, d / 2):
            m.box((x, h / 2 + 0.06, z), 0.06, h / 2, 0.025)
    m.box((0, 0.03, 0), w / 2, 0.03, d / 2)


def case(m, w, h, d, col=0x55604C):
    """A steel case with ribs."""
    m.use(mat("h_case_%06x" % col, col, 0.6))
    m.box((0, h / 2, 0), w / 2, h / 2, d / 2)
    for x in (-w * 0.3, 0, w * 0.3):
        m.box((x, h / 2, 0), 0.03, h / 2 + 0.02, d / 2 + 0.02)


def bottles(m):
    """Four gas bottles on a two-wheeled cart."""
    m.use(mat("trim"))
    m.box((0, 0.16, 0), 0.6, 0.03, 0.3)
    m.tube((-0.6, 0.1, -0.3), (-0.6, 1.3, -0.3), 0.02, 0.02, 6)
    m.tube((-0.6, 0.1, 0.3), (-0.6, 1.3, 0.3), 0.02, 0.02, 6)
    m.tube((-0.6, 1.3, -0.3), (-0.6, 1.3, 0.3), 0.02, 0.02, 6)
    for z in (-0.36, 0.36):
        wheel(m, (0.1, 0.18, z), 0.18, 0.08, 14)
    for i, col in enumerate((0x3F7A58, 0x3F7A58, 0xB9BDB8, 0x36608A)):
        m.use(mat("h_bottle%d" % i, col, 0.45))
        m.spin((-0.4 + 0.27 * i, 0.19, 0), (0, 1, 0), [(0, 0.12), (1.2, 0.12), (1.34, 0.05), (1.42, 0.03)], 12)


def tires(m):
    """A rack of spare wheels."""
    m.use(mat("h_yellow"))
    for x in (-1.1, 1.1):
        for z in (-0.35, 0.35):
            m.box((x, 0.75, z), 0.03, 0.75, 0.03)
    for y in (0.25, 1.0):
        for z in (-0.2, 0.2):
            m.box((0, y, z), 1.1, 0.025, 0.025)
        for i in range(5):
            q = Plain()
            wheel(q, (0, 0, 0), 0.36, 0.22, 16)
            q.turn((0, 0, 0), (0, 1, 0), 90)
            q.move((-0.85 + 0.42 * i, y + 0.33, 0))
            m.take(q)


def tank_rack(m):
    """Drop tanks, two over three, on a frame."""
    m.use(mat("h_yellow"))
    for x in (-1.4, 1.4):
        for z in (-1.45, 1.45):
            m.box((x, 0.95, z), 0.05, 0.95, 0.05)
        for y in (0.2, 1.12):
            m.box((x, y, 0), 0.05, 0.05, 1.45)
    for y, zs in ((0.64, (-0.92, 0, 0.92)), (1.56, (-0.5, 0.5))):
        for z in zs:
            q = Plain()
            tank(q)
            q.move((0, y, z))
            m.take(q)


def build_stores():
    m = Mesh()
    # the aft end: tanks on racks, crates and cases stacked, with a way left between them
    stand(m, tank_rack, AFT(55.6), MID(11.4))
    stand(m, tank_rack, AFT(55.6), MID(7.4))
    for x, z, w, h, d, t in ((54.0, 3.6, 1.6, 1.2, 1.2, 4), (55.9, 3.7, 1.4, 0.9, 1.2, -6), (54.1, 2.0, 1.4, 1.0, 1.0, 0), (54.0, 3.5, 1.2, 0.8, 0.9, 12)):
        y = FLOOR + 1.27 if (x, z) == (54.0, 3.5) else FLOOR
        stand(m, lambda q, a=(w, h, d): crate(q, *a), AFT(x), MID(z), t, y)
    for x, z, w, h, d, t in ((53.9, -0.6, 2.2, 0.8, 0.9, 90), (55.3, -0.6, 2.2, 0.8, 0.9, 90), (54.6, -0.6, 2.0, 0.6, 0.8, 90)):
        stand(m, lambda q, a=(w, h, d): case(q, *a), AFT(x), MID(z), t, FLOOR + (0.82 if x == 54.6 else 0))
    stand(m, tires, AFT(54.0), WALL(-13.9))
    # beside the place an elevator in the middle of the deck comes down on: tanks to port, crates to starboard
    if PIT:
        a, b = PIT[0], PIT[1]
        stand(m, tank_rack, a + 6.0, -(HALF - 2.2))
        stand(m, lambda q: crate(q, 1.6, 1.2, 1.2), a + 11.4, -(HALF - 1.3), -5)
        stand(m, tires, a + 14.2, -(HALF - 1.1))
        stand(m, lambda q: crate(q, 1.5, 1.1, 1.1), a + 2.6, HALF - 1.3, 4)
        stand(m, lambda q: crate(q, 1.2, 0.8, 0.9, 0x86754F), a + 4.3, HALF - 1.2, -7)
        stand(m, lambda q: case(q, 2.2, 0.8, 0.9, 0x6A6F72), b - 3.4, HALF - 1.1)
        stand(m, lambda q: case(q, 1.6, 0.6, 0.8), b - 3.5, HALF - 1.1, 5, FLOOR + 0.82)
        stand(m, bottles, b - 0.9, HALF - 1.0, 90)
    # the port wall, in the gaps between the noses
    for i, b in enumerate(BAYS):
        x = b + 14.4 if i < len(BAYS) - 1 else b + 11
        k = i % 4
        if k == 0:
            stand(m, lambda q: crate(q, 1.5, 1.1, 1.1), x - 7.5, WALL(-14.1), 3)
            stand(m, lambda q: crate(q, 1.1, 0.8, 0.9, 0x86754F), x - 9.0, WALL(-14.2), -8)
        elif k == 1:
            stand(m, tires, x - 7.4, WALL(-14.2))
        elif k == 2:
            stand(m, bottles, x - 7.6, WALL(-14.0), 10)
            stand(m, lambda q: case(q, 1.8, 0.7, 0.8), x - 9.6, WALL(-14.2))
        else:
            stand(m, lambda q: case(q, 2.2, 0.8, 0.9, 0x6A6F72), x - 7.8, WALL(-14.1))
            stand(m, lambda q: case(q, 1.6, 0.6, 0.8), x - 7.9, WALL(-14.1), 4, FLOOR + 0.82)
    m.obj("stores")


def engine(m):
    """A turbofan on its stand, lying along x: the fan's case forward, the afterburner and its nozzle aft."""
    y = 1.25
    m.use(mat("h_engine", 0x8B8F8C, 0.4, 0.7))
    m.spin((2.0, y, 0), (-1, 0, 0), [(0, 0.40), (0.05, 0.46), (0.7, 0.46), (0.9, 0.40), (1.5, 0.36), (2.0, 0.42), (3.3, 0.43)], 22)
    m.use(mat("nozzle", 0x4A4643, 0.5, 0.6))
    m.spin((-1.3, y, 0), (-1, 0, 0), [(0, 0.43), (0.35, 0.44), (0.8, 0.33), (0.79, 0.29), (0.3, 0.36)], 22, capB=True)
    m.use(mat("trim"))
    m.spin((2.02, y, 0), (-1, 0, 0), [(0, 0.38), (0.03, 0.38)], 22)
    m.spin((2.12, y, 0), (-1, 0, 0), [(0, 0.01), (0.12, 0.13)], 12)
    # pipes and boxes about it
    m.use(mat("steel"))
    for a, x0, x1 in ((35, 1.2, -1.0), (75, 0.9, -1.2), (120, 1.3, -0.6), (200, 1.0, -1.1), (250, 1.2, -0.9), (320, 0.8, -1.1)):
        c, s = math.cos(math.radians(a)) * 0.47, math.sin(math.radians(a)) * 0.47
        m.path([(x0, y + s * 0.95, c * 0.95), (x0 - 0.2, y + s, c), (x1 + 0.2, y + s, c), (x1, y + s * 0.95, c * 0.95)], 0.02, 6)
    m.use(mat("gear"))
    m.box((0.35, y - 0.5, 0), 0.4, 0.1, 0.2)
    m.use(mat("h_yellow"))
    for z in (-0.62, 0.62):
        m.box((0, 0.42, z), 1.9, 0.05, 0.05)
        for x in (-0.9, 1.3):
            m.box((x, 0.82, z), 0.04, 0.42, 0.04)
            m.box((x, y - 0.02, z * 0.86), 0.05, 0.05, 0.13)
    for x in (-1.8, 1.8):
        m.box((x, 0.42, 0), 0.05, 0.05, 0.62)
        for z in (-0.55, 0.55):
            m.use(mat("steel"))
            m.tube((x, 0.4, z), (x, 0.2, z), 0.03, 0.03, 6)
            wheel(m, (x, 0.16, z), 0.16, 0.08, 14)
            m.use(mat("h_yellow"))


def chest(m, col=0xA5322A):
    """A mechanic's chest of drawers on castors."""
    m.use(mat("h_chest_%06x" % col, col, 0.4))
    m.box((0, 0.58, 0), 0.5, 0.45, 0.27)
    m.use(mat("steel"))
    for i in range(5):
        m.box((0, 0.25 + 0.165 * i, 0.275), 0.42, 0.012, 0.012)
    m.use(mat("trim"))
    m.box((0, 1.04, 0), 0.5, 0.015, 0.27)
    for x in (-0.4, 0.4):
        for z in (-0.2, 0.2):
            m.spin((x, 0.065, z - 0.02), (0, 0, 1), [(0, 0.065), (0.04, 0.065)], 10)


def bench(m):
    """A work bench with a vice, a lamp and what lies on it."""
    m.use(mat("h_bench", 0x5C666D, 0.6))
    m.box((0, 0.9, 0), 1.3, 0.035, 0.38)
    for x in (-1.22, 1.22):
        for z in (-0.32, 0.32):
            m.box((x, 0.44, z), 0.035, 0.44, 0.035)
    m.box((0, 0.3, 0), 1.2, 0.02, 0.32)
    m.box((0.75, 0.66, 0), 0.4, 0.2, 0.32)
    m.use(mat("h_blue"))
    m.box((-0.95, 1.02, 0.15), 0.1, 0.08, 0.13)
    m.use(mat("h_red_gloss"))
    m.box((-0.2, 1.02, 0), 0.28, 0.09, 0.14)
    m.use(mat("trim"))
    m.box((0.5, 0.96, -0.05), 0.2, 0.03, 0.15)
    m.box((-0.5, 0.42, 0), 0.4, 0.1, 0.25)


def steps(m):
    """A work platform: a deck 2.2 m up with a rail, and steps to it."""
    m.use(mat("h_yellow"))
    for x in (-0.7, 0.7):
        for z in (-0.5, 0.5):
            m.box((x, 1.1, z), 0.03, 1.1, 0.03)
            m.box((x, 2.75, z), 0.02, 0.55, 0.02)
        m.box((x, 3.3, 0), 0.02, 0.02, 0.5)
    m.box((0, 3.3, -0.5), 0.7, 0.02, 0.02)
    m.box((0, 2.78, -0.5), 0.7, 0.02, 0.02)
    m.use(mat("steel"))
    m.box((0, 2.2, 0), 0.74, 0.03, 0.54)
    for i in range(7):
        m.box((0.85 + 0.2 * i, 1.95 - 0.28 * i, 0), 0.12, 0.015, 0.38)
    m.use(mat("h_yellow"))
    for z in (-0.4, 0.4):
        m.plate([(0.7, 2.2, z - 0.02), (0.82, 2.2, z - 0.02), (2.32, 0.05, z - 0.02), (2.2, 0.05, z - 0.02)], (0, 0, 0.04))
        m.tube((0.75, 3.2, z), (2.3, 1.0, z), 0.018, 0.018, 6)
        m.tube((2.3, 1.0, z), (2.26, 0.05, z), 0.018, 0.018, 6)


def jack(m):
    """A tripod jack an aircraft is lifted on."""
    m.use(mat("h_blue"))
    m.spin((0, 0.25, 0), (0, 1, 0), [(0, 0.11), (0.95, 0.11), (1.0, 0.07)], 12)
    for k in range(3):
        a = 2 * math.pi * k / 3
        c, s = math.cos(a), math.sin(a)
        m.tube((c * 0.62, 0.06, s * 0.62), (c * 0.08, 1.1, s * 0.08), 0.028, 0.028, 6)
        m.tube((c * 0.62, 0.06, s * 0.62), (0, 0.3, 0), 0.022, 0.022, 6)
        m.spin((c * 0.62, 0, s * 0.62), (0, 1, 0), [(0, 0.09), (0.05, 0.09)], 10)
    m.use(mat("steel"))
    m.spin((0, 1.2, 0), (0, 1, 0), [(0, 0.05), (0.35, 0.05), (0.4, 0.02)], 10)


def build_works():
    m = Mesh()
    # engines on their stands at the aft end, one with its steps beside it
    stand(m, engine, AFT(55.4), MID(-4.2), 90)
    stand(m, engine, AFT(55.4), MID(-9.4), 90)
    stand(m, chest, AFT(53.0), MID(-6.8), 90)
    # along the port wall between the noses
    for i, b in enumerate(BAYS):
        x = b + 14.4 if i < len(BAYS) - 1 else b + 11
        k = i % 3
        if i == len(BAYS) - 1:
            stand(m, bench, FORE(247.6), WALL(-14.3))
            stand(m, chest, FORE(245.6), WALL(-14.4), 0)
            continue
        if k == 0:
            stand(m, bench, x - 4.6, WALL(-14.35))
            stand(m, lambda q: chest(q), x - 2.4, WALL(-14.45))
        elif k == 1:
            stand(m, steps, x - 4.8, WALL(-14.2))
            stand(m, jack, x - 1.6, WALL(-14.1))
        else:
            stand(m, lambda q: chest(q, 0x2F5F92), x - 5.0, WALL(-14.45))
            stand(m, lambda q: chest(q), x - 3.7, WALL(-14.45))
            stand(m, jack, x - 2.3, WALL(-14.1), 30)
            stand(m, jack, x - 0.9, WALL(-14.0), 70)
    m.obj("works")


def build_truck():
    """A fork lift, standing by the crates."""
    m = Mesh()

    def lift(q):
        q.use(mat("paint", 0xD6A51E, 0.5))
        q.box((-0.35, 0.62, 0), 0.85, 0.3, 0.52)
        q.box((-1.05, 0.85, 0), 0.22, 0.5, 0.5)
        q.use(mat("trim"))
        q.box((-0.45, 1.0, 0), 0.25, 0.08, 0.25)
        q.box((-0.72, 1.3, 0), 0.05, 0.28, 0.25)
        for x, z in ((-0.95, 0.45), (-0.95, -0.45), (0.35, 0.45), (0.35, -0.45)):
            q.box((x, 1.5, z), 0.03, 0.65, 0.03)
        q.box((-0.3, 2.15, 0), 0.72, 0.03, 0.5)
        q.use(mat("steel"))
        for z in (-0.3, 0.3):
            q.box((0.72, 1.15, z), 0.05, 1.05, 0.05)
            q.box((1.28, 0.1, z), 0.55, 0.025, 0.06)
            q.box((0.78, 0.35, z), 0.03, 0.27, 0.06)
        for y in (0.3, 1.2, 2.15):
            q.box((0.72, y, 0), 0.04, 0.04, 0.3)
        q.tube((0.2, 0.9, 0), (0.0, 1.25, 0), 0.02, 0.02, 6)
        for x, r in ((0.35, 0.3), (-0.95, 0.24)):
            for z in (-0.5, 0.5):
                wheel(q, (x, r, z), r, 0.2, 16)

    stand(m, lift, AFT(58.6), MID(2.9), 170)
    m.obj("truck")


def build_finish():
    shade(48, 0.6)
    pose("parked")
