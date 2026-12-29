"""What hung under an aircraft in the 1960s. Runs after ordnance.py, for what makes a store.

Every store is a part of its own that lies along x through its own origin, nose to +x, and says where it is
held (`hang`, as in ordnance.py): `sparrow` (the long missile, carried half sunk in a well under the body),
`winder` (the short one, on a rail), `mk82` (a plain bomb of 500 lb), `bombs3` (three of them on a rack that
hangs from one pylon), `tank370` (a wing's drop tank), `tank600` (the great one on the center line), `jampod`
(the pod that jams radars, with a windmill on its nose), `buddy60` (the pod a tanker fuels others from) and
`torpedo` (what a helicopter drops on a submarine, with its parachute packed on its tail).
They lie in cradles on one `stand`. An aircraft whose stores these are says so: its scene's `armory` is this file's
name."""

COLL = "ordnance60"
L = 0.0
STAGES = ["stand", "finish"]
POSES = {"rest": {}}
SHOW = ("sparrow", "winder", "mk82", "bombs3", "tank370", "tank600", "jampod", "buddy60", "torpedo")
R82 = 0.1365
R_TORP = 0.162


def mk82(m):
    """A low-drag bomb of 500 lb, 2.21 m: an olive body, a yellow band at its nose, four fins."""
    m.use(mat("olive", 0x4E5340, 0.7))
    m.spin((1.1, 0, 0), (-1, 0, 0), [(0, 0.018), (0.06, 0.06), (0.28, 0.112), (0.6, R82), (1.05, R82), (1.6, 0.1), (2.15, 0.045), (2.21, 0.04)], 14)
    fins(m, -0.62, -1.1, 0.05, 0.145, sweep=0.3)
    m.use(mat("band", 0xD9B23A, 0.6))
    m.spin((0.78, 0, 0), (-1, 0, 0), [(0, 0.118), (0.07, 0.126)], 14, capA=False, capB=False)
    m.use(mat("steel"))
    m.spin((1.13, 0, 0), (-1, 0, 0), [(0, 0.012), (0.03, 0.02)], 8)


def bombs3(m):
    """Three bombs on a rack: the rack's back is the origin, one bomb under it and one on each shoulder."""
    m.use(mat("gear"))
    m.box((0.0, -0.07, 0), 0.85, 0.07, 0.055)
    for x, r in ((0.85, 0.07), (-0.85, 0.07)):
        m.spin((x, -0.07, 0), (1 if x > 0 else -1, 0, 0), [(0, 0.075), (0.18, 0.03), (0.2, 0.002)], 8)
    for at in ((0.05, -0.3, 0.0), (0.05, -0.115, 0.225), (0.05, -0.115, -0.225)):
        q = Mesh()
        q.mats, q.cur = list(m.mats), m.cur
        mk82(q)
        q.move(at)
        m.take(q)


def tank370(m):
    """A wing's drop tank, 5.3 m."""
    m.use(mat("store60", 0xDADBD5, 0.45))
    m.spin((2.65, 0, 0), (-1, 0, 0), [(0, 0.001), (0.05, 0.05), (0.2, 0.12), (0.6, 0.22), (1.3, 0.31), (2.0, 0.33), (3.3, 0.33), (4.2, 0.27), (4.9, 0.14), (5.25, 0.04), (5.3, 0.001)], 20)
    m.use(mat("trim"))
    m.spin((1.6, 0, 0), (-1, 0, 0), [(0, 0.322), (0.03, 0.326)], 20, capA=False, capB=False)


def tank600(m):
    """The center line's tank, 7.1 m: it reaches from behind the nose wheel to the engines' end."""
    m.use(mat("store60", 0xDADBD5, 0.45))
    m.spin((3.55, 0, 0), (-1, 0, 0), [(0, 0.001), (0.06, 0.06), (0.3, 0.16), (0.9, 0.29), (1.8, 0.38), (2.6, 0.4), (4.6, 0.4), (5.7, 0.33), (6.5, 0.18), (7.0, 0.05), (7.1, 0.001)], 22)
    m.use(mat("trim"))
    for x in (1.2, -1.0):
        m.spin((x, 0, 0), (-1, 0, 0), [(0, 0.385), (0.03, 0.392)], 22, capA=False, capB=False)


def jampod(m):
    """The pod that jams radars, 4.1 m: a white body, dark caps its aerials look through, a windmill that
    drives it."""
    r = 0.25
    m.use(mat("store60", 0xDADBD5, 0.45))
    m.spin((1.45, 0, 0), (-1, 0, 0), [(0, r * 0.8), (0.3, r), (2.7, r), (3.0, r * 0.82)], 16, capA=False, capB=False)
    m.use(mat("radome60", 0x2A2B2C, 0.55))
    m.spin((2.0, 0, 0), (-1, 0, 0), [(0, 0.05), (0.1, r * 0.4), (0.3, r * 0.65), (0.55, r * 0.8)], 16, capB=False)
    m.spin((-1.55, 0, 0), (-1, 0, 0), [(0, r * 0.82), (0.3, r * 0.62), (0.5, r * 0.3), (0.55, 0.01)], 16, capA=False)
    prop(m, (2.02, 0, 0), 0.17)


def buddy60(m):
    """The pod a tanker fuels others from, 4.3 m: a white tank with a windmill on its nose and the hose's
    drogue in its tail. A small attack aircraft carried it on its center line."""
    m.use(mat("store60", 0xDADBD5, 0.45))
    m.spin((2.15, 0, 0), (-1, 0, 0), [(0, 0.05), (0.1, 0.13), (0.4, 0.22), (0.9, 0.28), (3.1, 0.28), (3.8, 0.23), (4.25, 0.15), (4.3, 0.12), (4.12, 0.11)], 20, capB=False)
    m.use(mat("dark", 0x0C0D0E, 0.8))
    m.spin((-1.9, 0, 0), (-1, 0, 0), [(0, 0.115), (0.01, 0.115)], 14)
    # the drogue's basket, stowed in the tail
    m.use(mat("gear"))
    m.spin((-2.0, 0, 0), (-1, 0, 0), [(0, 0.03), (0.02, 0.05), (0.12, 0.1), (0.13, 0.1), (0.03, 0.045)], 12, capB=False)
    m.use(mat("band", 0xD9B23A, 0.6))
    m.spin((-0.8, 0, 0), (-1, 0, 0), [(0, 0.2815), (0.1, 0.2815)], 20, capA=False, capB=False)
    prop(m, (2.16, 0, 0), 0.13)


def torpedo(m):
    """A light torpedo of the time, 2.59 m and 0.324 m thick: a blunt nose, a body the color of old brass, a bare
    tail with four fins; on the tail the parachute it comes down by, in a canvas pack 0.36 m long."""
    r = R_TORP
    m.use(mat("nose60", 0x33373A, 0.6))
    m.spin((1.295, 0, 0), (-1, 0, 0), [(0, 0.001), (0.004, 0.07), (0.03, 0.118), (0.09, 0.148), (0.18, 0.16), (0.26, r)], 18, capB=False)
    m.use(mat("brass60", 0x8C7A3A, 0.5))
    m.spin((1.035, 0, 0), (-1, 0, 0), [(0, r), (1.6, r)], 18, capA=False, capB=False)
    # the joints between its lengths, the band that says it is live
    m.use(mat("trim"))
    for x in (0.52, -0.18):
        m.spin((x, 0, 0), (-1, 0, 0), [(0, r * 1.012), (0.02, r * 1.012)], 18, capA=False, capB=False)
    m.use(mat("band", 0xD9B23A, 0.6))
    m.spin((0.98, 0, 0), (-1, 0, 0), [(0, r * 1.01), (0.06, r * 1.01)], 18, capA=False, capB=False)
    m.use(mat("steel"))
    m.spin((-0.565, 0, 0), (-1, 0, 0), [(0, r), (0.18, 0.156), (0.42, 0.122), (0.64, 0.075), (0.7, 0.07)], 18, capA=False)
    # (the fins reach out no further than a body's width and a little: they hang between the hull and the float)
    fins(m, -0.84, -1.13, 0.085, 0.13, sweep=0.12, t=0.008)
    m.use(mat("canvas60", 0xC9C4B2, 0.9))
    m.spin((-1.2, 0, 0), (-1, 0, 0), [(0, 0.1), (0.03, 0.142), (0.32, 0.142), (0.36, 0.11)], 16)
    m.use(mat("strap60", 0xA8322A, 0.8))
    for x in (-1.27, -1.45):
        m.spin((x, 0, 0), (-1, 0, 0), [(0, 0.145), (0.035, 0.145)], 16, capA=False, capB=False)


def sparrow(m):
    """The long missile, 3.66 m: wings at its middle, fins at its tail."""
    missile(m, 3.66, 0.1015, (0.3, -0.42, 0.3), (-1.38, -1.8, 0.2))


def winder(m):
    """The short one, 2.83 m: small fins on its nose, wide ones at its tail."""
    missile(m, 2.83, 0.0635, (1.08, 0.94, 0.11), (-0.88, -1.4, 0.2))


def build_stand():
    clear()
    mat("paint", 0xD6A51E, 0.5)
    mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    mat("gear", 0xD9DAD6, 0.35)
    mat("trim", 0x15171A, 0.6)
    # (the store, how it is made, its row, the radius of what lies in the cradle, the height of that one's
    # middle, how far below the store's origin it is, half the way between the cradles, its hanging point)
    rows = (
        ("sparrow", sparrow, 2.6, 0.1015, 0.36, 0.0, 0.9, (-0.1, 0.035)),
        ("winder", winder, 2.0, 0.0635, 0.33, 0.0, 0.75, (0.0, 0.0635)),
        ("mk82", mk82, 1.35, R82, 0.36, 0.0, 0.3, (0.1, R82)),
        ("bombs3", bombs3, 0.4, R82, 0.36, 0.3, 0.3, (0.0, 0.0)),
        ("tank370", tank370, -0.85, 0.33, 0.47, 0.0, 0.9, (0.2, 0.33)),
        ("tank600", tank600, -2.15, 0.4, 0.54, 0.0, 1.1, (0.0, 0.4)),
        ("jampod", jampod, -3.3, 0.25, 0.4, 0.0, 0.8, (0.1, 0.25)),
        ("buddy60", buddy60, -4.3, 0.28, 0.43, 0.0, 0.8, (0.2, 0.28)),
        ("torpedo", torpedo, -5.15, R_TORP, 0.34, 0.0, 0.5, (0.05, R_TORP)),
    )
    m = Mesh()
    for name, fn, z, r, y, drop, dx, hang in rows:
        x0 = 0.3 if name in ("mk82", "bombs3") else 0.0
        for x in (x0 - dx, x0 + dx):
            saddle(m, x, y - r, z, r, 0.06)
            m.use(mat("paint"))
            m.box((x, (y - r - 0.02) / 2, z), 0.07, (y - r - 0.02) / 2, r * 0.9 + 0.05)
    stand = m.obj("stand")
    for name, fn, z, r, y, drop, dx, hang in rows:
        store(name, fn, (0, y + drop, z), stand, hang)


def build_finish():
    shade(64, 0.8)
