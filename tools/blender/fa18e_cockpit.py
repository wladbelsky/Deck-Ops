"""The cockpit: the windscreen and the canopy (glass in frames), the seats, the panels and whoever sits there."""

WS_END = 4.5
CAN_E = 2.3


def can_arc(s, k=1.0, n=16, drop=0.0):
    """The glass's section at s, from the port sill over the top to the starboard sill."""
    y0, hw, h = CAN_sill(s), CAN_hw(s) * k, CAN_h(s) * k
    out = []
    for i in range(n + 1):
        t = math.pi * (1 - i / n)
        c, sn = math.cos(t), math.sin(t)
        out.append((X(s), y0 - drop + h * abs(sn) ** (2 / CAN_E), hw * math.copysign(abs(c) ** (2 / CAN_E), c)))
    return out


def glass(m, a, b):
    k = max(2, round((b - a) / 0.24))
    ss = [a + (b - a) * i / k for i in range(k + 1)]
    m.use(mat("glass", 0x8FA19D, 0.05, alpha=0.38))
    m.loft([can_arc(s) for s in ss], capA=False, capB=False, closed=False)


def bow(m, a, b, k0=0.992, k1=1.024):
    """A frame over the glass between two stations: an arch with thickness."""
    m.use(mat("paint"))
    m.loft(
        [can_arc(a, k0, drop=0.02), can_arc(a, k1, drop=0.02), can_arc(b, k1, drop=0.02), can_arc(b, k0, drop=0.02)],
        capA=False,
        capB=False,
        closed=False,
    )
    m.loft([can_arc(b, k0, drop=0.02), can_arc(a, k0, drop=0.02)], capA=False, capB=False, closed=False)


def prof(m, pts, w, z=0.0):
    """A side view's outline [(station, height)] pushed w to each side of z."""
    m.plate([(X(s), y, z - w) for s, y in pts], (0, 0, 2 * w))


# the second seat stands this far aft of the first and this much lower under the canopy's falling line; its
# panel stands this far aft of the first one's
SEAT2, LOW2, PANEL2 = 1.42, -0.18, 1.68


def seat_at(m, d=0.0, e=0.0):
    """A seat: its back leaning aft, the head rest, the pan, the rails behind, the handle between the knees."""
    m.use(mat("seat"))
    prof(m, [(5.93 + d, 2.02), (6.1 + d, 2.02), (6.2 + d, 3.02 + e), (6.07 + d, 3.02 + e)], 0.2)
    prof(m, [(6.02 + d, 2.98 + e), (6.2 + d, 2.98 + e), (6.21 + d, 3.22 + e), (6.06 + d, 3.22 + e)], 0.12)
    prof(m, [(5.48 + d, 2.3 + e), (6.0 + d, 2.26 + e), (6.0 + d, 2.4 + e), (5.48 + d, 2.44 + e)], 0.2)
    m.use(mat("trim"))
    for z in (-0.17, 0.17):
        prof(m, [(6.16 + d, 2.02), (6.26 + d, 2.02), (6.36 + d, 3.25 + e), (6.27 + d, 3.25 + e)], 0.025, z)
    m.use(mat("yellow", 0xD6B21C, 0.5))
    prof(m, [(5.46 + d, 2.36 + e), (5.49 + d, 2.36 + e), (5.49 + d, 2.47 + e), (5.46 + d, 2.47 + e)], 0.045)


def panel_at(m, d=0.0):
    """The instrument panel and its three displays."""
    m.use(mat("trim"))
    prof(m, [(4.66 + d, 2.0), (4.8 + d, 2.0), (4.88 + d, 2.7), (4.76 + d, 2.7)], 0.36)
    m.use(mat("screen", 0x1F5A3A, 0.25, emit=1.2))
    for z, w in ((-0.2, 0.075), (0.2, 0.075), (0, 0.065)):
        y0 = 2.5 if z else 2.36
        m.plate(
            [(X(4.868 + d), y0 - 0.075, z - w), (X(4.868 + d), y0 - 0.075, z + w), (X(4.885 + d), y0 + 0.075, z + w), (X(4.885 + d), y0 + 0.075, z - w)],
            (-0.004, 0, 0),
        )


def crewman(m, d=0.0, rear=False, e=0.0):
    """Whoever sits in a seat: the pilot's hands on the stick and the throttle, the other's on the two grips at
    the sides, with the legs drawn up short of the panel."""
    m.use(mat("suit", 0x5D6652, 0.85))
    m.loft(
        [
            [(X(5.85 + d) + dx, y, z) for dx, z in ((0.1, -w), (0.1, w), (-0.1, w), (-0.1, -w))]
            for y, w in ((2.4 + e, 0.17), (2.62 + e, 0.19), (2.84 + e, 0.21), (2.9 + e, 0.12))
        ]
    )
    for sgn, _ in SIDES:
        m.ball((X(5.88 + d), 2.84 + e, 0.21 * sgn), 0.075, 0.07, 0.07, 8)
        if rear:
            hand = (X(5.3 + d), 2.52 + e, 0.3 * sgn)
            knee, foot = (X(5.5 + d), 2.53 + e, 0.13 * sgn), (X(5.26 + d), 2.16 + e, 0.13 * sgn)
        else:
            hand = (X(5.25), 2.46 + e, 0.02) if sgn > 0 else (X(5.27), 2.46 + e, -0.3)
            knee, foot = (X(5.4), 2.52 + e, 0.13 * sgn), (X(5.12), 2.2 + e, 0.13 * sgn)
        elbow = (X(5.62 + d), 2.5 + e, 0.27 * sgn)
        m.path([(X(5.88 + d), 2.84 + e, 0.22 * sgn), elbow, hand], [0.06, 0.05, 0.04], 6)
        m.path([(X(5.82 + d), 2.47 + e, 0.1 * sgn), knee, foot], [0.085, 0.07, 0.055], 6)
    m.use(mat("survival", 0x3F4A33, 0.9))
    m.box((X(5.8 + d), 2.68 + e, 0), 0.03, 0.14, 0.15)
    m.use(mat("helmet", 0xC9CBC8, 0.25))
    m.ball((X(5.84 + d), 3.05 + e, 0), 0.135, 0.14, 0.125, 12)
    m.use(mat("visor", 0x0E1012, 0.08))
    m.ball((X(5.76 + d), 3.035 + e, 0), 0.075, 0.08, 0.105, 10)
    m.use(mat("trim"))
    m.ball((X(5.72 + d), 2.97 + e, 0), 0.05, 0.05, 0.045, 8)
    m.tube((X(5.73 + d), 2.94 + e, 0.02), (X(5.8 + d), 2.72 + e, 0.1), 0.014, 0.014, 6)


def build_cockpit():
    clear(["body.cockpit", "body.windscreen", "canopy", "pilot", "wso"])
    P = mat("paint", 0x69747D, 0.55, vcol=True)
    seat = mat("seat", 0x2A2D2F, 0.8)
    trim = mat("trim", 0x15171A, 0.6)

    # ---- the windscreen: one piece, fixed, with its bow
    m = Mesh()
    glass(m, CAN_S0, WS_END)
    bow(m, WS_END - 0.06, WS_END + 0.005)
    bow(m, CAN_S0, CAN_S0 + 0.14)
    m.obj("body.windscreen", recalc=True)

    # ---- the canopy: hinged at its rear; over two seats it has a bow between them
    m = Mesh()
    g1 = CAN_END - CAN_FAIR + 0.03
    glass(m, WS_END + 0.02, g1)
    bow(m, WS_END + 0.02, WS_END + 0.1)
    if TWO:
        bow(m, 6.3, 6.36)
    # the rear fairing: closed, painted
    m.use(P)
    ss = [CAN_END - CAN_FAIR + CAN_FAIR * i / 6 for i in range(7)]
    m.loft([can_arc(s, 1.024, drop=0.02) for s in ss], capA=False, capB=False, closed=False)
    m.loft([can_arc(ss[0], 1.024, drop=0.02), can_arc(ss[0], 0.9, drop=0.02)], capA=False, capB=False, closed=False)
    # (its forward end is a wall: one looked through the glass into an empty shell)
    m.plate(can_arc(ss[0], 0.98), (-0.02, 0, 0))
    # the sills along both sides

    def sill(m_, sgn):
        rings = []
        k = 12 if TWO else 8
        for s in [WS_END + 0.02 + i * (g1 + 0.02 - WS_END - 0.02) / k for i in range(k + 1)]:
            y, z = CAN_sill(s), CAN_hw(s)
            rings.append([(X(s), y - 0.04, z - 0.025), (X(s), y + 0.055, z - 0.035), (X(s), y + 0.055, z + 0.014), (X(s), y - 0.04, z + 0.022)])
        rings = [[PZ(p, sgn) for p in (r if sgn > 0 else r[::-1])] for r in rings]
        m_.loft(rings)

    for sgn, _ in SIDES:
        sill(m, sgn)
    m.obj("canopy", (X(CAN_END - 0.05), float(CAN_sill(CAN_END - 0.05)), 0), (0, 0, 1))

    # ---- what is under the glass, fixed
    m = Mesh()
    seat_at(m)
    # the side consoles, the panel under its hood, the stick and the throttle
    m.use(trim)
    for z in (-0.33, 0.33):
        prof(m, [(4.85, 2.0), (6.0, 2.0), (6.0, 2.4), (4.85, 2.4)], 0.07, z)
    prof(m, [(4.3, 2.6), (4.9, 2.69), (4.9, 2.73), (4.3, 2.64)], 0.4)
    m.tube((X(5.3), 2.02, 0), (X(5.22), 2.42, 0), 0.016, 0.016, 8)
    m.ball((X(5.22), 2.45, 0), 0.03, 0.045, 0.03, 8)
    m.box((X(5.25), 2.43, -0.31), 0.06, 0.035, 0.03)
    panel_at(m)
    # the sight on the hood: two glasses in a frame
    m.use(trim)
    prof(m, [(4.36, 2.63), (4.52, 2.65), (4.52, 2.72), (4.36, 2.72)], 0.09)
    m.use(mat("glass"))
    for d in (0, 0.07):
        m.plate(
            [(X(4.36 + d), 2.73, -0.085), (X(4.36 + d), 2.73, 0.085), (X(4.44 + d), 2.93, 0.085), (X(4.44 + d), 2.93, -0.085)],
            (0.006, 0, 0),
        )
    if TWO:
        # the second cockpit: its seat, its panel behind the first seat under a small hood, the consoles with a
        # grip on each
        seat_at(m, SEAT2, LOW2)
        panel_at(m, PANEL2)
        m.use(trim)
        prof(m, [(4.64 + PANEL2, 2.69), (4.92 + PANEL2, 2.71), (4.92 + PANEL2, 2.75), (4.64 + PANEL2, 2.73)], 0.37)
        for z in (-0.33, 0.33):
            prof(m, [(6.45, 2.0), (6.0 + SEAT2, 2.0), (6.0 + SEAT2, 2.4), (6.45, 2.4)], 0.07, z)
            m.tube((X(5.32 + SEAT2), 2.4, z * 0.92), (X(5.3 + SEAT2), 2.5, z * 0.92), 0.014, 0.014, 6)
            m.ball((X(5.3 + SEAT2), 2.52, z * 0.92), 0.025, 0.035, 0.025, 8)
    # all of it is written for a lower cockpit: this one's floor is CAB_Y higher
    m.move((0, CAB_Y, 0))
    m.obj("body.cockpit", sharp=25)

    # ---- the pilot, and in a two-seater whoever sits behind: parts of their own, shown when somebody sits there
    m = Mesh()
    crewman(m)
    m.move((0, CAB_Y, 0))
    m.obj("pilot")
    if TWO:
        m = Mesh()
        crewman(m, SEAT2, True, LOW2)
        m.move((0, CAB_Y, 0))
        m.obj("wso")
