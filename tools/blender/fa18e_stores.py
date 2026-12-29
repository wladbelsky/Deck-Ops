"""The nozzles, the pylons with their hard points, and the small things on its skin."""

# the pylons under a wing: (the hard point's kind, meters out, the stations it runs between, how deep it is, the
# station its store hangs at) — well forward, so that a tank's tail stays clear of the flap when that is down
PYLONS = (("in", 2.2, 9.5, 12.2, 0.42, 10.4), ("mid", 3.4, 10.0, 12.4, 0.42, 10.55), ("out", 4.05, 10.4, 12.5, 0.3, 10.9))
# under the fuselage: where the tank's middle hangs, and the station of the missile on a nacelle's corner
CENTER, CHEEK = (11.3, 1.12), 13.3
# a nozzle's middle where its petals begin: the station, the height, meters out
NOZ = (END, 1.98, 0.55)


def pylon_y(z):
    return wing_y(z) - 0.07


def petals(m, c, prof, n=12, gap=0.16, dip=0.012):
    """A ring of flat petals narrowing aft, a seal sunk between each two: prof = [(aft of c, radius)]."""
    rings = []
    w = 2 * math.pi / n
    for d, r in prof:
        ring = []
        for k in range(n):
            # a petal's two edges, then the middle of the seal after it
            for f, rr in ((gap / 2, r), (1 - gap / 2, r), (1, r - dip)):
                a = (k + f) * w
                ring.append((c[0] - d, c[1] + rr * math.cos(a), c[2] + rr * math.sin(a)))
        rings.append(ring)
    m.loft(rings, False, False)


def build_stores():
    clear(["body.nozzle", "body.pylon", "body.bits", "in", "mid", "out", "cheek", "center"])
    P = mat("paint", 0x69747D, 0.55, vcol=True)
    ST = mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    bpy.context.evaluated_depsgraph_get().update()

    # ---- the nozzles: a ring of petals narrowing aft, dark within
    for sgn, side in SIDES:

        def nozzle(m):
            c = (X(NOZ[0]), NOZ[1], NOZ[2])
            m.use(mat("nozzle", 0x4A443E, 0.42, metal=0.9))
            m.spin(c, (-1, 0, 0), [(0, 0.47), (0.12, 0.475), (0.2, 0.463)], 24, capA=False, capB=False)
            petals(m, c, [(0.2, 0.463), (0.5, 0.42), (0.87, 0.385), (0.882, 0.362), (0.5, 0.38), (0.3, 0.395), (0.1, 0.395)])
            # the ring the petals hang from, and the actuators' fairings round it
            m.spin(vadd(c, (-0.19, 0, 0)), (-1, 0, 0), [(0, 0.465), (0.012, 0.473), (0.05, 0.473), (0.062, 0.463)], 24, capA=False, capB=False)
            m.use(mat("dark"))
            m.spin(vadd(c, (-0.1, 0, 0)), (-1, 0, 0), [(0, 0.395), (0.02, 0.395)], 18)
            # the flame holder seen up the pipe: its cone; the spokes are not worth their triangles in the dark
            m.use(mat("nozzle"))
            m.spin(vadd(c, (-0.13, 0, 0)), (-1, 0, 0), [(0, 0.11), (0.05, 0.13), (0.07, 0.03)], 10)

        sided("body.nozzle" + side, sgn, nozzle, sharp=9)

        # ---- pylons under the wing, a hard point at the foot of each
        def pylons(m):
            m.use(P)
            for _, z, s0, s1, dep, _ in PYLONS:
                y = pylon_y(z)
                rings = []
                for s, w, d in ((s0, 0.006, 0.07), (s0 + 0.15, 0.04, 0.6), (s0 + 0.45, 0.05, 1.0), (s1 - 0.5, 0.05, 0.93), (s1, 0.02, 0.6), (s1 + 0.06, 0.004, 0.25)):
                    rings.append([(X(s), y, z - w), (X(s), y, z + w), (X(s + 0.05), y - d * dep, z + w * 0.7), (X(s + 0.05), y - d * dep, z - w * 0.7)])
                m.loft(rings)

        sided("body.pylon" + side, sgn, pylons)
        for name, z, s0, s1, dep, sh in PYLONS:
            hard(name + side, PZ((X(sh), pylon_y(z) - dep + 0.005, z), sgn))
        # ---- a missile lies half sunk in the nacelle's lower outer corner: found on the skin itself
        zc, yc = N_zc(CHEEK), N_yc(CHEEK)
        body = bpy.data.objects["body"]
        k = math.sqrt(0.5)
        hit, loc, _, _ = body.ray_cast(Vector((X(CHEEK), -sgn * (zc + 2), yc - 2)), Vector((0, sgn * k, k)))
        assert hit, "no skin at the nacelle's corner"
        hard("cheek" + side, (loc[0], loc[2] + 0.02, -loc[1] - 0.02 * sgn), None, -45 * sgn)

    # ---- the spine's and the belly's small things
    m = Mesh()
    m.use(P)
    # blade aerials
    aerials = [(9.4 if TWO else 8.3, 0, 1), (10.4 if TWO else 10.2, 0, 1), (6.9, 0, -1)]
    if VARIANT == "G":
        aerials += [(11.7, 0, 1), (13.1, 0, 1), (8.0, 0, -1), (12.6, 0, -1)]
    # those on the spine stand on it, wherever this aircraft's spine is, and those under it hang from its belly
    for s, y, up in [(s, F_bot(s) + 0.02 if up < 0 else F_top(s) - 0.02, up) for s, y, up in aerials]:
        rings = []
        for h, c0, c1, w in ((-0.03, 0, 0.42, 0.014), (0.16, 0.06, 0.41, 0.01), (0.3, 0.2, 0.4, 0.004)):
            rings.append([(X(s + c0), y + h * up, 0), (X(s + (c0 + c1) / 2), y + h * up, w), (X(s + c1), y + h * up, 0), (X(s + (c0 + c1) / 2), y + h * up, -w)])
        m.loft(rings)
    if VARIANT == "G":
        # no gun; a low dome on the spine for the link to the satellites
        m.ball((X(9.9), F_top(9.9) - 0.02, 0), 0.3, 0.07, 0.13, 12)
    else:
        # the gun's port on the nose
        m.use(mat("dark"))
        m.spin((X(1.55), float(F_top(1.55)) - 0.035, 0), (-1, 0.24, 0), [(0, 0.001), (0.05, 0.045), (0.5, 0.05), (0.75, 0.001)], 12)
    for sgn, _ in SIDES:
        m.use(ST)
        # the probes at the nose's sides, the vanes behind them
        m.tube(PZ((X(2.0), 2.05, 0.5), sgn), PZ((X(1.6), 2.03, 0.53), sgn), 0.012, 0.005, 8)
        m.tube(PZ((X(2.07), 2.05, 0.48), sgn), PZ((X(2.0), 2.05, 0.5), sgn), 0.022, 0.012, 8)
        m.tube(PZ((X(2.6), 2.2, 0.5), sgn), PZ((X(2.66), 2.2, 0.58), sgn), 0.012, 0.004, 6)
        # the strip lights: the nose, the fuselage behind the wing
        m.use(mat("strip", 0xB9C08A, 0.4, emit=0.6))
        m.box(PZ((X(3.15), 2.25, 0.53), sgn), 0.34, 0.035, 0.008)
        m.box(PZ((X(14.6), 2.05, 1.205), sgn), 0.4, 0.035, 0.012)
    m.obj("body.bits")

    # ---- the pylon on the center line
    m = Mesh()
    m.use(P)
    rings = []
    for s, w, y in ((9.5, 0.004, 1.3), (9.8, 0.05, 1.2), (10.6, 0.06, 1.115), (12.0, 0.06, 1.115), (12.6, 0.02, 1.15), (12.7, 0.004, 1.26)):
        rings.append([(X(s), 1.35, -w), (X(s), 1.35, w), (X(s + 0.03), y, w), (X(s + 0.03), y, -w)])
    m.loft(rings)
    m.obj("body.pylon0")
    hard("center", (X(CENTER[0]), CENTER[1], 0))
