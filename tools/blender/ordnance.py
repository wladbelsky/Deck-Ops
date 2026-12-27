"""What hangs under an aircraft, and what the red shirts bring it on.

Every store is a part of its own that lies along x through its own origin, nose to +x: `bomb1`, `bomb2` (on the
`skid`, whose tow handle `handle` turns up), `aam` (the longer missile) and `aam2` (on the `rack`), and on the
`stand` beside them `tank`, `buddy` (the tanker's refuelling pod), `jammer` (the pod a jamming aircraft carries)
and `harm` (the missile it fires at radars). A store says where it is held: `hang` = (along, up) of the point,
in its own frame, that comes to an aircraft's hard point (`hard()` in lib.py, `GLB.hang` in the game). The game
takes what it needs: a cart with or without its load, or a store by itself to hang under a wing."""

COLL = "ordnance"
L = 0.0
STAGES = ["skid", "bombs", "rack", "stand", "finish"]
POSES = {"parked": {"handle": 68}, "towed": {"handle": 12}, "rest": {}}
SHOW = ("bomb1", "bomb2", "aam", "aam2", "tank", "buddy", "jammer", "harm")
RACK = (0.0, 0.0, 1.7)
STAND = (0.0, 0.0, -1.5)


def store(name, fn, at, parent, hang):
    """A store as a part: built about the origin, then stood at `at`."""
    m = Mesh()
    fn(m)
    m.move(at)
    ob = m.obj(name, at, (1, 0, 0), parent)
    ob["hang"] = [float(hang[0]), float(hang[1])]
    return ob


def cart(m, hx, hz, y, wheels_at, r=0.12):
    """A low frame on four small wheels: two rails, cross members."""
    m.use(mat("paint", 0xD6A51E, 0.5))
    for sg in (1, -1):
        m.box((0, y, hz * sg), hx, 0.035, 0.03)
    for x in (-hx + 0.05, 0, hx - 0.05):
        m.box((x, y, 0), 0.03, 0.03, hz)
    for x in wheels_at:
        for sg in (1, -1):
            m.use(mat("steel"))
            m.tube((x, y - 0.03, (hz + 0.02) * sg), (x, r, (hz + 0.02) * sg), 0.018, 0.018, 6)
            wheel(m, (x, r, (hz + 0.075) * sg), r, 0.07, 14)


def saddle(m, x, y, z, r, w=0.05):
    """A cradle a round store lies in: a block with a hollow of radius r."""
    m.use(mat("trim"))
    pts = [(r * 1.15 * math.cos(a), -r * math.sin(a)) for a in [math.pi * i / 8 for i in range(9)]]
    prof = [(z + p[0], y + r + p[1]) for p in pts] + [(z - r * 1.15, y - 0.02), (z + r * 1.15, y - 0.02)]
    m.plate([(x - w, py, pz) for pz, py in reversed(prof)], (2 * w, 0, 0))


def fins(m, x0, x1, r, span, n=4, sweep=0.0, at=45.0, t=0.006):
    """n thin fins round a body that lies along x: from x0 back to x1, `span` out from radius r."""
    for k in range(n):
        q = Mesh()
        q.mats, q.cur = list(m.mats), m.cur
        q.plate([(x0, r * 0.9, -t), (x1, r * 0.9, -t), (x1, r + span, -t), (x0 - sweep, r + span, -t)], (0, 0, 2 * t))
        q.turn((0, 0, 0), (1, 0, 0), at + 360.0 * k / n)
        m.take(q)


def bomb(m):
    """A guided bomb of the 500 lb class, 3.3 m with its kit, lying along x through the origin."""
    m.use(mat("olive", 0x4E5340, 0.7))
    m.spin((1.25, 0, 0), (-1, 0, 0), [(0, 0.06), (0.1, 0.1), (0.35, 0.13), (0.7, 0.1365), (2.2, 0.1365), (2.55, 0.11), (2.9, 0.09), (2.92, 0.02)], 18)
    # the seeker on its neck, the small wings that steer, the tail kit's fins
    m.use(mat("steel"))
    m.spin((1.65, 0, 0), (-1, 0, 0), [(0, 0.002), (0.04, 0.035), (0.1, 0.045), (0.14, 0.045), (0.16, 0.03), (0.4, 0.035), (0.41, 0.06)], 12)
    m.use(mat("gear"))
    fins(m, 1.42, 1.28, 0.05, 0.16, sweep=0.06)
    m.use(mat("olive"))
    fins(m, -1.0, -1.62, 0.09, 0.2, sweep=0.3)
    # the yellow band of a live one
    m.use(mat("band", 0xD9B23A, 0.6))
    m.spin((0.83, 0, 0), (-1, 0, 0), [(0, 0.1368), (0.07, 0.1378), (0.071, 0.136)], 18, capA=False, capB=False)


def missile(m, length, r, wings, tail):
    """An air-to-air missile lying along x through the origin: (x0, x1, span) of its wings and of its tail."""
    h = length / 2
    m.use(mat("gear"))
    m.spin((h, 0, 0), (-1, 0, 0), [(0, 0.002), (0.05, r * 0.45), (0.14, r * 0.8), (0.3, r), (length - 0.03, r), (length, r * 0.8)], 14)
    m.use(mat("trim"))
    m.spin((h - length + 0.005, 0, 0), (-1, 0, 0), [(0, r * 0.7), (0.01, r * 0.7)], 10)
    m.use(mat("steel"))
    m.spin((h - 0.3, 0, 0), (-1, 0, 0), [(0, r * 1.01), (0.06, r * 1.01)], 14, capA=False, capB=False)
    fins(m, wings[0], wings[1], r, wings[2], sweep=(wings[0] - wings[1]) * 0.5)
    fins(m, tail[0], tail[1], r, tail[2], sweep=(tail[0] - tail[1]) * 0.4)
    m.use(mat("band", 0xD9B23A, 0.6))
    m.spin((h - 0.75, 0, 0), (-1, 0, 0), [(0, r * 1.012), (0.05, r * 1.012)], 14, capA=False, capB=False)


def prop(m, c, r, n=4):
    """A small windmill on a pod's nose: it drives the pod's own pump or generator."""
    m.use(mat("steel"))
    m.spin(c, (1, 0, 0), [(-0.04, r * 0.3), (0.04, r * 0.28), (0.12, 0.004)], 10)
    m.use(mat("trim"))
    for k in range(n):
        q = Mesh()
        q.mats, q.cur = list(m.mats), m.cur
        q.plate([(c[0] - 0.012, c[1] + r * 0.2, c[2] - 0.035), (c[0] + 0.012, c[1] + r * 0.2, c[2] + 0.035), (c[0] + 0.012, c[1] + r, c[2] + 0.025), (c[0] - 0.012, c[1] + r, c[2] - 0.025)], (0.008, 0, 0))
        q.turn(c, (1, 0, 0), 360.0 * k / n + 20)
        m.take(q)


def tank(m):
    """A drop tank, 5.56 m."""
    m.use(mat("store", 0x8C979E, 0.5))
    m.spin((2.78, 0, 0), (-1, 0, 0), [(0, 0.001), (0.05, 0.05), (0.15, 0.1), (0.45, 0.2), (1.0, 0.31), (1.7, 0.365), (3.6, 0.365), (4.5, 0.31), (5.2, 0.17), (5.5, 0.06), (5.56, 0.001)], 24)
    m.use(mat("trim"))
    m.spin((1.9, 0, 0), (-1, 0, 0), [(0, 0.345), (0.03, 0.352), (0.031, 0.34)], 24, capA=False, capB=False)


def buddy(m):
    """The refuelling pod a tanker carries on its centre line: a tank with a windmill on its nose and the
    hose's drogue in its tail."""
    m.use(mat("store", 0x8C979E, 0.5))
    m.spin((2.35, 0, 0), (-1, 0, 0), [(0, 0.06), (0.1, 0.14), (0.4, 0.25), (0.9, 0.33), (3.3, 0.33), (4.0, 0.27), (4.45, 0.17), (4.5, 0.13), (4.3, 0.12)], 24, capB=False)
    m.use(mat("dark", 0x0C0D0E, 0.8))
    m.spin((-1.9, 0, 0), (-1, 0, 0), [(0, 0.125), (0.01, 0.125)], 16)
    # the drogue's basket, stowed in the tail
    m.use(mat("gear"))
    m.spin((-2.02, 0, 0), (-1, 0, 0), [(0, 0.03), (0.02, 0.05), (0.12, 0.105), (0.13, 0.105), (0.03, 0.045)], 12, capB=False)
    m.use(mat("band", 0xD9B23A, 0.6))
    m.spin((-0.9, 0, 0), (-1, 0, 0), [(0, 0.3315), (0.12, 0.3315)], 24, capA=False, capB=False)
    prop(m, (2.36, 0, 0), 0.14)


def jammer(m):
    """A jamming pod, 4.6 m: deeper than it is wide, a windmill on its nose."""
    m.use(mat("store", 0x8C979E, 0.5))
    rings = []
    for x, hw, hh in ((2.3, 0.02, 0.03), (2.2, 0.1, 0.14), (1.9, 0.18, 0.25), (1.3, 0.21, 0.3), (-1.3, 0.21, 0.3), (-1.9, 0.18, 0.26), (-2.2, 0.1, 0.15), (-2.3, 0.02, 0.03)):
        rings.append([(x, hh * math.copysign(abs(math.sin(t)) ** 0.6, math.sin(t)), hw * math.copysign(abs(math.cos(t)) ** 0.6, math.cos(t))) for t in ang(20)])
    m.loft(rings)
    # the panels its aerials look through, fore and aft
    m.use(mat("radome", 0x6F6A5C, 0.6))
    for x0, x1 in ((0.5, 1.4), (-1.4, -0.5)):
        for sg in (1, -1):
            m.plate([(x0, -0.2, 0.213 * sg), (x1, -0.2, 0.213 * sg), (x1, 0.14, 0.213 * sg), (x0, 0.14, 0.213 * sg)], (0, 0, 0.004 * sg))
    prop(m, (2.3, 0.1, 0), 0.2, 2)


def harm(m):
    """A missile against radars, 4.17 m: big wings at its middle, small fins at the tail."""
    missile(m, 4.17, 0.127, (0.55, -0.35, 0.3), (-1.55, -2.0, 0.2))


def build_skid():
    clear()
    mat("paint", 0xD6A51E, 0.5)
    mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    mat("gear", 0xD9DAD6, 0.35)
    mat("trim", 0x15171A, 0.6)
    m = Mesh()
    cart(m, 1.15, 0.36, 0.3, (-0.9, 0.9))
    for x in (-0.55, 0.55):
        for z in (-0.2, 0.2):
            saddle(m, x, 0.335, z, 0.1365)
        m.use(mat("paint"))
        m.box((x, 0.31, 0), 0.06, 0.025, 0.36)
    skid = m.obj("skid")
    m = Mesh()
    m.use(mat("paint"))
    m.tube((1.15, 0.3, 0), (2.0, 0.3, 0), 0.022, 0.022, 8)
    m.tube((2.0, 0.3, -0.16), (2.0, 0.3, 0.16), 0.018, 0.018, 8)
    m.use(mat("trim"))
    for sg in (1, -1):
        m.tube((2.0, 0.3, 0.07 * sg), (2.0, 0.3, 0.16 * sg), 0.022, 0.022, 8)
    m.obj("handle", (1.15, 0.3, 0), (0, 0, 1), skid)


def build_bombs():
    clear(["bomb"])
    skid = bpy.data.objects["skid"]
    for name, z in (("bomb1", 0.2), ("bomb2", -0.2)):
        store(name, bomb, (0, 0.335 + 0.1365, z), skid, (0.1, 0.1365))


def build_rack():
    clear(["rack", "aam"])
    m = Mesh()
    cart(m, 1.5, 0.26, 0.42, (-1.2, 1.2))
    for x in (-0.9, 0.9):
        saddle(m, x, 0.455, 0.14, 0.089)
        saddle(m, x - 0.25, 0.455, -0.14, 0.0635)
    m.use(mat("paint"))
    m.tube((1.5, 0.42, 0), (1.95, 0.75, 0), 0.02, 0.02, 8)
    m.tube((1.95, 0.75, -0.14), (1.95, 0.75, 0.14), 0.018, 0.018, 8)
    m.move(RACK)
    rack = m.obj("rack", RACK)
    for name, z, length, r, wings, tail in (
        ("aam", 0.14, 3.65, 0.089, (0.2, -0.35, 0.22), (-1.4, -1.78, 0.2)),
        ("aam2", -0.14, 2.9, 0.0635, (1.15, 1.0, 0.11), (-0.95, -1.42, 0.17)),
    ):
        c = vadd(RACK, (-0.1 if name == "aam2" else 0, 0.455 + r, z))
        store(name, lambda m: missile(m, length, r, wings, tail), c, rack, (-0.15 if name == "aam" else 0.0, r))


def build_stand():
    clear(["stand", "tank", "buddy", "jammer", "harm"])
    # (the store, how it is made, where its row is, the cradle's radius, its middle's height, its hanging point)
    rows = (
        ("tank", tank, 0.0, 0.365, 0.47, (0.0, 0.36)),
        ("buddy", buddy, -1.0, 0.33, 0.43, (0.2, 0.325)),
        ("jammer", jammer, -1.95, 0.3, 0.4, (0.0, 0.3)),
        ("harm", harm, -2.75, 0.127, 0.4, (-0.3, 0.127)),
    )
    m = Mesh()
    for name, fn, z, r, y, hang in rows:
        for x in (-0.9, 0.9):
            saddle(m, x, y - r, z, r if name != "jammer" else 0.22, 0.06)
            m.use(mat("paint", 0xD6A51E, 0.5))
            m.box((x, (y - r - 0.02) / 2, z), 0.07, (y - r - 0.02) / 2, r * 0.9 + 0.05)
    m.move(STAND)
    stand = m.obj("stand", STAND)
    for name, fn, z, r, y, hang in rows:
        store(name, fn, vadd(STAND, (0, y, z)), stand, hang)


def build_finish():
    shade(64, 0.75)
    pose("parked")
