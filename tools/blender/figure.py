"""A person, in parts that turn or in one piece: the deck's crews, a tractor's driver, a helicopter's pilots.

Someone 1.78 m tall who stands at the origin and faces +x. The limbs hang straight down at rest and turn about
z: a positive angle swings an arm or a thigh forward and bends the elbow; the knee bends with a negative one."""

FIG = {
    "hip": (0.0, 0.93, 0.095),
    "knee": (0.0, 0.5, 0.095),
    "ankle": (0.0, 0.09, 0.095),
    "shoulder": (0.0, 1.455, 0.215),
    "elbow": (0.0, 1.165, 0.228),
    "wrist": (0.0, 0.905, 0.235),
}
# what each kit wears: the names of its materials
KITS = {
    # the deck: a jersey and a float coat of the shirt's color, the same on the helmet
    "crew": {"top": "shirt", "vest": "shirt", "helmet": "shirt", "legs": "trousers", "visor": "goggles"},
    # those who fly: a suit, a survival vest, a white helmet with its visor down
    "pilot": {"top": "suit", "vest": "survival", "helmet": "helmet", "legs": "suit", "visor": "visor"},
}


def fig_mats():
    mat("shirt", 0xE5B92A, 0.8)
    mat("trousers", 0x2B3140, 0.85)
    mat("boots", 0x16171A, 0.7)
    mat("skin", 0xB98A6E, 0.6)
    mat("gloves", 0x3A3B38, 0.8)
    mat("goggles", 0x1B1E22, 0.25)
    mat("tape", 0xC9CCC8, 0.45)
    mat("suit", 0x5E6648, 0.85)
    mat("survival", 0x4A5038, 0.85)
    mat("helmet", 0xD8D9D4, 0.35)
    mat("visor", 0x14171B, 0.12)


# the share of its sides a round thing keeps: less than 1 while a figure is made that is seen through glass
FIG_K = 1.0


def ell(y, a, b, x0=0.0, n=14):
    """A ring about the spine at height y: a deep, b wide."""
    return [(x0 + a * math.cos(t), y, b * math.sin(t)) for t in ang(max(6, round(n * FIG_K)))]


class Coarse(Mesh):
    """The mesher for somebody who sits in a cockpit or on a tractor: every round thing with fewer sides."""

    def tube(self, p0, p1, r0, r1=None, n=12, caps=True):
        Mesh.tube(self, p0, p1, r0, r1, max(5, round(n * FIG_K)), caps)

    def ball(self, c, rx, ry, rz, n=14):
        Mesh.ball(self, c, rx, ry, rz, max(6, round(n * FIG_K)))

    def path(self, pts, r, n=10):
        Mesh.path(self, pts, r, max(5, round(n * FIG_K)))


def fig_torso(m, kit):
    K = KITS[kit]
    m.use(mat(K["legs"]))
    m.loft([ell(0.84, 0.1, 0.15), ell(0.9, 0.115, 0.17), ell(0.98, 0.12, 0.175), ell(1.04, 0.112, 0.162)])
    m.use(mat(K["top"]))
    m.loft(
        [
            ell(1.03, 0.112, 0.162),
            ell(1.12, 0.105, 0.152),
            ell(1.28, 0.122, 0.175, 0.008),
            ell(1.4, 0.118, 0.19, 0.006),
            ell(1.475, 0.092, 0.168),
            ell(1.52, 0.06, 0.07),
        ]
    )
    # the coat over the chest, with its collar and the bright tape across it
    m.use(mat(K["vest"]))
    m.loft([ell(1.1, 0.125, 0.168, 0.004), ell(1.16, 0.14, 0.18, 0.008), ell(1.3, 0.148, 0.19, 0.012), ell(1.42, 0.13, 0.185, 0.008), ell(1.47, 0.1, 0.15)])
    m.loft([ell(1.46, 0.085, 0.1, -0.012, 12), ell(1.54, 0.09, 0.098, -0.02, 12), ell(1.55, 0.078, 0.086, -0.02, 12), ell(1.47, 0.07, 0.085, -0.012, 12)], False, False)
    if kit == "crew":
        m.use(mat("tape"))
        m.loft([ell(1.235, 0.151, 0.193, 0.011), ell(1.275, 0.152, 0.194, 0.012), ell(1.275, 0.135, 0.177, 0.012), ell(1.235, 0.134, 0.176, 0.011), ell(1.235, 0.151, 0.193, 0.011)], False, False)
    # the neck and the head: a face narrowing to the chin, a nose with a bridge — the helmet sits back on it
    m.use(mat("skin"))
    m.loft([ell(1.5, 0.052, 0.054, 0.0, 10), ell(1.585, 0.05, 0.052, 0.006, 10)])
    m.loft(
        [
            ell(1.562, 0.04, 0.036, 0.034, 12),
            ell(1.578, 0.062, 0.05, 0.026, 12),
            ell(1.602, 0.078, 0.062, 0.02, 12),
            ell(1.635, 0.086, 0.07, 0.016, 12),
            ell(1.67, 0.088, 0.073, 0.012, 12),
            ell(1.705, 0.088, 0.074, 0.008, 12),
            ell(1.74, 0.078, 0.068, 0.004, 12),
        ]
    )
    if kit == "crew":
        # the nose: from the bridge down to the tip, its wings at the sides; the lips under it
        bridge, tip, under, back = (0.094, 1.672, 0), (0.122, 1.636, 0), (0.1, 1.622, 0), (0.07, 1.645, 0)
        wr_, wl_ = (0.094, 1.63, 0.017), (0.094, 1.63, -0.017)
        m.add([bridge, tip, under, back, wr_, wl_], [(1, 0, 4), (1, 4, 2), (1, 2, 5), (1, 5, 0), (3, 4, 0), (3, 2, 4), (3, 5, 2), (3, 0, 5)])
        m.use(mat("lips", 0x9A6A58, 0.6))
        m.ball((0.0915, 1.606, 0), 0.008, 0.005, 0.02, 8)
    m.use(mat(K["helmet"]))
    m.ball((-0.016, 1.702, 0), 0.112, 0.106, 0.1, 16)
    for sgn in (1, -1):
        m.use(mat(K["helmet"] if kit == "pilot" else "goggles"))
        m.tube((0.0, 1.665, 0.07 * sgn), (0.0, 1.665, 0.108 * sgn), 0.05, 0.042, 12)
    m.use(mat(K["visor"]))
    if kit == "pilot":
        m.ball((0.035, 1.675, 0), 0.085, 0.06, 0.082, 12)
        # the mask and its hose
        m.use(mat("gloves"))
        m.ball((0.095, 1.615, 0), 0.04, 0.045, 0.045, 10)
        m.path([(0.1, 1.59, 0), (0.12, 1.5, 0.02), (0.11, 1.4, 0.05)], 0.016, 6)
    else:
        # the goggles: a band that follows the face from temple to temple, and its strap round the helmet
        def arc(y, out_, in_):
            ts = [(-78 + 156 * i / 10) * DEG for i in range(11)]
            a, b = 0.088, 0.074
            ring = [(0.012 + (a + out_) * math.cos(t), y, (b + out_) * math.sin(t)) for t in ts]
            return ring + [(0.012 + (a + in_) * math.cos(t), y, (b + in_) * math.sin(t)) for t in reversed(ts)]

        m.loft([arc(1.672, 0.016, -0.004), arc(1.682, 0.02, -0.004), arc(1.712, 0.02, -0.004), arc(1.72, 0.016, -0.004)])
        m.loft([ell(1.688, 0.1175, 0.105, -0.016, 16), ell(1.708, 0.118, 0.1055, -0.016, 16)])


def fig_limb(m, kit, part):
    """One of the starboard limbs: 'arm', 'fore', 'leg', 'shin'."""
    K = KITS[kit]
    if part == "arm":
        m.use(mat(K["top"]))
        m.ball(FIG["shoulder"], 0.062, 0.062, 0.062, 10)
        m.tube(FIG["shoulder"], FIG["elbow"], 0.054, 0.045, 10)
        m.ball(FIG["elbow"], 0.046, 0.046, 0.046, 8)
    elif part == "fore":
        m.use(mat(K["top"]))
        m.tube(FIG["elbow"], FIG["wrist"], 0.044, 0.035, 10)
        m.use(mat("gloves"))
        w = FIG["wrist"]
        m.tube((w[0], w[1] + 0.01, w[2]), (w[0], w[1] - 0.03, w[2]), 0.04, 0.04, 8)
        m.ball((w[0] + 0.01, w[1] - 0.075, w[2]), 0.036, 0.055, 0.028, 10)
    elif part == "leg":
        m.use(mat(K["legs"]))
        m.ball(FIG["hip"], 0.09, 0.09, 0.088, 10)
        m.tube(FIG["hip"], FIG["knee"], 0.09, 0.066, 12)
        m.ball(FIG["knee"], 0.066, 0.066, 0.066, 8)
    elif part == "shin":
        k, a = FIG["knee"], FIG["ankle"]
        m.use(mat(K["legs"]))
        m.tube(k, (a[0], a[1] + 0.09, a[2]), 0.064, 0.052, 12)
        m.use(mat("boots"))
        m.tube((a[0], a[1] + 0.12, a[2]), a, 0.056, 0.052, 10)
        m.loft(
            [
                [(-0.075, y, a[2] + z) for y, z in ((0.0, -0.048), (0.0, 0.048), (0.1, 0.045), (0.1, -0.045))],
                [(0.06, y, a[2] + z) for y, z in ((0.0, -0.052), (0.0, 0.052), (0.1, 0.048), (0.1, -0.048))],
                [(0.17, y, a[2] + z) for y, z in ((0.0, -0.05), (0.0, 0.05), (0.075, 0.042), (0.075, -0.042))],
                [(0.2, y, a[2] + z) for y, z in ((0.0, -0.035), (0.0, 0.035), (0.045, 0.03), (0.045, -0.03))],
            ]
        )


# the parts that turn: (name, the joint it turns about, its parent)
FIG_PARTS = (("arm", "shoulder", None), ("fore", "elbow", "arm"), ("leg", "hip", None), ("shin", "knee", "leg"))


def fig_objects(kit="crew"):
    """The person as objects: `body`, and on each side `arm` with `fore` on it, `leg` with `shin` on it."""
    fig_mats()
    m = Mesh()
    fig_torso(m, kit)
    out = {"body": m.obj("body")}
    for sgn, side in SIDES:
        for part, joint, parent in FIG_PARTS:
            up = out[parent + side] if parent else None
            out[part + side] = sided(part + side, sgn, lambda k: fig_limb(k, kit, part), FIG[joint], (0, 0, 1), up)
    return out


def fig_baked(m, at, heading=0.0, angles=None, kit="crew", lean=0.0, keep=0.62):
    """The person in one piece, in a pose, added to mesh m: `at` is where the feet's origin stands, `heading`
    degrees about y, `angles` by part ('arm', 'armL', …), `lean` degrees the whole of it tips forward about the
    hips. Whoever is made so sits in something, so the figure keeps only `keep` of its sides."""
    global FIG_K
    fig_mats()
    A = angles or {}
    FIG_K = keep
    k = Coarse()
    fig_torso(k, kit)
    for sgn, side in SIDES:
        for part, joint, parent in FIG_PARTS:
            q = Coarse()
            fig_limb(q, kit, part)
            q.turn(FIG[joint], (0, 0, 1), A.get(part + side, A.get(part, 0)))
            if parent:
                q.turn(FIG[dict((p, j) for p, j, _ in FIG_PARTS)[parent]], (0, 0, 1), A.get(parent + side, A.get(parent, 0)))
            if sgn < 0:
                q.flip()
            k.take(q)
    if lean:
        k.turn((0, FIG["hip"][1], 0), (0, 0, 1), -lean)
    k.turn((0, 0, 0), (0, 1, 0), heading)
    k.move(at)
    FIG_K = 1.0
    m.take(k)
