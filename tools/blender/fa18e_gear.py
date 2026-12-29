"""The undercarriage and the hook."""


def well_inside(m, s0, s1, y1, z0, z1, outer=True):
    """What is seen up a wheel well: frames across the roof and down the walls, stringers, pipes along the roof."""
    m.use(mat("well"))
    n = max(2, int((s1 - s0) / 0.42))
    for i in range(1, n):
        s = s0 + (s1 - s0) * i / n
        m.box((X(s), y1 - 0.02, (z0 + z1) / 2), 0.012, 0.02, (z1 - z0) / 2 - 0.002)
        for z in (z0 + 0.015, z1 - 0.015)[: 2 if outer else 1]:
            m.box((X(s), y1 - 0.17, z), 0.012, 0.15, 0.015)
    # two pipes along the roof, straight: nobody looks up there for long
    for f, r, material in ((0.2, 0.012, "steel"), (0.8, 0.014, "steel")):
        z = z0 + (z1 - z0) * f
        m.use(mat(material))
        m.tube((X(s0 + 0.03), y1 - 0.06, z), (X(s1 - 0.03), y1 - 0.06, z), r, r, 5, caps=False)
    # a box of valves on the roof
    m.use(mat("gear"))
    m.box((X(s0 + (s1 - s0) * 0.72), y1 - 0.08, z0 + (z1 - z0) * 0.35), 0.09, 0.05, 0.05)


# the stations of the nose wheels' axle and of the main wheels' (the three-view's), how much the nose leg is
# drawn out above its oleo, and where the hook hangs
NOSE_S, MAIN_S, NOSE_K, HOOK_S = 5.55, 11.3, 1.7, 14.2


def build_gear():
    clear(["noseGear", "bar", "gear", "hook", "body.wells"])
    P = mat("paint", 0x69747D, 0.55, vcol=True)
    W = mat("gear", 0xD9DAD6, 0.35)
    ST = mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    TR = mat("trim", 0x15171A, 0.6)

    # ---- the wells' insides (the wells themselves are cut out of the body)
    m = Mesh()
    well_inside(m, WELL0[0], WELL0[1], WELL0[2], -0.27, 0.27)
    for sgn, _ in SIDES:
        k = Mesh()
        well_inside(k, WELL1[0], WELL1[1], WELL1[2], WELL1[3], 1.32, outer=False)
        if sgn < 0:
            k.flip()
        m.take(k)
    m.obj("body.wells")

    # ---- the nose leg: written for a lower body, and drawn out above its oleo to reach this one's
    m = Mesh()
    sx = NOSE_S - 0.06
    ax = (X(sx + 0.06), 0.28, 0)
    m.use(W)
    m.tube((X(sx - 0.1), 1.3, 0), (X(sx), 0.62, 0), 0.075, 0.075, 14)
    m.tube((X(sx - 0.02), 0.72, 0), (X(sx - 0.02), 0.6, 0), 0.09, 0.09, 14)
    m.use(ST)
    m.tube((X(sx), 0.66, 0), (X(sx + 0.04), 0.36, 0), 0.05, 0.05, 12)
    m.use(W)
    m.tube((ax[0], ax[1], -0.23), (ax[0], ax[1], 0.23), 0.045, 0.045, 10)
    m.tube((X(sx + 0.02), 0.42, 0), (ax[0], ax[1], 0), 0.06, 0.055, 10)
    # the drag brace aft, the torque links ahead, the steering unit
    m.path([(X(sx - 0.02), 0.74, 0), (X(sx + 0.45), 0.96, 0), (X(sx + 0.9), 1.2, 0)], 0.035, 8)
    m.path([(X(sx - 0.07), 0.9, 0), (X(sx - 0.24), 0.64, 0), (X(sx - 0.02), 0.4, 0)], 0.02, 6)
    m.box((X(sx - 0.1), 0.86, 0), 0.07, 0.07, 0.1)
    # the jack that folds the leg forward, the lines down it, the rings the chains hook into
    m.use(W)
    m.tube((X(sx - 0.06), 1.02, 0.1), (X(sx - 0.62), 1.28, 0.12), 0.028, 0.028, 8)
    m.use(ST)
    m.tube((X(sx - 0.3), 1.13, 0.11), (X(sx - 0.62), 1.28, 0.12), 0.018, 0.018, 8)
    m.use(TR)
    for z in (-0.05, 0.05):
        m.path([(X(sx - 0.1), 1.28, z), (X(sx - 0.09), 0.8, z * 1.6), (X(sx - 0.07), 0.64, z * 1.6), (X(sx + 0.01), 0.36, z * 2.4)], 0.007, 5)
    m.use(ST)
    for z in (-0.1, 0.1):
        m.path([(X(sx - 0.02), 0.7, z * 0.9), (X(sx - 0.02), 0.66, z * 1.35), (X(sx - 0.02), 0.62, z * 0.9)], 0.008, 5)
    # the catapult's holdback fitting aft of the leg
    m.use(ST)
    m.path([(X(sx + 0.08), 0.5, 0), (X(sx + 0.3), 0.36, 0)], 0.022, 6)
    # the lights on the leg: landing and approach
    m.use(mat("lamp", 0xE9E6D8, 0.2, emit=2.0))
    m.ball((X(sx - 0.12), 1.0, 0), 0.03, 0.055, 0.055, 10)
    for y, col in ((1.14, 0x2FA052), (1.19, 0xC9A227), (1.24, 0xB5302A)):
        m.use(mat("lamp_%x" % col, col, 0.3, emit=1.0))
        m.box((X(sx - 0.19), y, 0), 0.012, 0.018, 0.03)
    m.v = [(x, y if y < 0.66 else 0.66 + (y - 0.66) * NOSE_K, z) for x, y, z in m.v]
    for sgn, _ in SIDES:
        wheel(m, (ax[0], ax[1], 0.17 * sgn), 0.28, 0.15)
    # the doors: one ahead, two at the sides
    m.use(P)
    s0, s1, y1 = WELL0
    for sgn, _ in SIDES:
        m.plate(
            [PZ(p, sgn) for p in ((X(s0 + 0.43), y1 - 0.4, 0.29), (X(s1 - 0.02), y1 - 0.48, 0.29), (X(s1 - 0.07), y1 - 0.95, 0.36), (X(s0 + 0.48), y1 - 0.9, 0.36))],
            (0, 0, 0.015 * sgn),
        )
    m.plate([(X(s0 - 0.02), y1 - 0.3, -0.22), (X(s0 - 0.02), y1 - 0.3, 0.22), (X(s0 - 0.08), y1 - 0.75, 0.2), (X(s0 - 0.08), y1 - 0.75, -0.2)], (0.015, 0, 0))
    nose = m.obj("noseGear")
    paint(nose, body_paint)

    # the launch bar: lowered to the shuttle on the catapult
    m = Mesh()
    m.use(ST)
    m.tube((X(sx - 0.05), 0.5, 0), (X(sx - 0.62), 0.42, 0), 0.03, 0.025, 8)
    m.box((X(sx - 0.66), 0.42, 0), 0.05, 0.03, 0.075)
    m.obj("bar", (X(sx - 0.05), 0.5, 0), (0, 0, -1), nose)

    # ---- the main legs: a trailing arm each
    for sgn, side in SIDES:

        def leg(m):
            hub = (X(MAIN_S), 0.405, 1.56)
            knee = (X(MAIN_S - 0.45), 0.74, 1.4)
            top = (X(MAIN_S - 0.55), 1.38, 1.1)
            m.use(W)
            m.tube(top, knee, 0.085, 0.075, 14)
            m.tube(knee, (hub[0], hub[1], hub[2] - 0.16), 0.065, 0.055, 12)
            m.ball(knee, 0.095, 0.095, 0.095, 12)
            m.tube((hub[0], hub[1], hub[2] - 0.22), hub, 0.05, 0.05, 10)
            m.tube(vmix(top, knee, 0.55), (X(MAIN_S - 0.5), 1.33, 0.8), 0.035, 0.035, 8)
            m.use(ST)
            # the shock strut, and the brace up into the well
            m.tube((X(MAIN_S - 0.13), 0.52, 1.42), (X(MAIN_S - 0.3), 1.3, 1.18), 0.04, 0.04, 10)
            m.tube((X(MAIN_S - 0.13), 0.52, 1.42), (X(MAIN_S - 0.22), 0.87, 1.31), 0.052, 0.052, 10)
            wheel(m, (hub[0], hub[1], hub[2] + 0.02), 0.405, 0.26, 32)
            # the brake behind the wheel, its line down the leg, the links that keep the arm square
            m.use(TR)
            m.tube((hub[0], hub[1], hub[2] - 0.15), (hub[0], hub[1], hub[2] - 0.11), 0.2, 0.2, 18)
            m.path([vadd(top, (0, 0, 0.07)), vadd(knee, (0.02, 0.02, 0.08)), (hub[0] + 0.1, hub[1] + 0.12, hub[2] - 0.2), (hub[0], hub[1] + 0.16, hub[2] - 0.14)], 0.008, 5)
            m.use(ST)
            m.path([vmix(top, knee, 0.3), (X(MAIN_S - 0.73), 0.88, 1.33), vmix(knee, hub, 0.25)], 0.018, 6)
            m.path([(X(MAIN_S - 0.13), 0.52, 1.42), (X(MAIN_S + 0.05), 0.62, 1.38), (hub[0], hub[1], hub[2] - 0.2)], 0.02, 6)
            m.use(W)
            m.tube(vmix(top, knee, 0.2), (X(MAIN_S + 0.15), 1.36, 1.18), 0.03, 0.03, 8)
            m.use(P)
            s0, s1 = WELL1[0], WELL1[1]
            m.plate([(X(s0 - 0.05), 1.14, 1.37), (X(s1), 1.14, 1.37), (X(s1 - 0.1), 0.74, 1.52), (X(s0 + 0.05), 0.74, 1.52)], (0, 0, 0.015))
            m.plate([(X(s0), 1.08, 0.98), (X(s1 - 0.05), 1.08, 0.98), (X(s1 - 0.1), 0.82, 0.95), (X(s0 + 0.05), 0.82, 0.95)], (0, 0, 0.015))

        paint(sided("gear" + side, sgn, leg), body_paint)

    # ---- the hook, between the engines
    m = Mesh()
    m.use(mat("hook", 0xCFD0CC, 0.4))
    m.tube((X(HOOK_S), 1.39, 0), (X(HOOK_S + 2.5), 1.54, 0), 0.05, 0.04, 12)
    # black bands along it
    m.use(mat("trim", 0x15171A, 0.6))
    for i in range(5):
        s = HOOK_S + 0.35 + i * 0.42
        y = 1.39 + (s + 0.1 - HOOK_S) * 0.06
        m.tube((X(s + 0.05), y - 0.0035, 0), (X(s + 0.15), y + 0.0035, 0), 0.052, 0.05, 12)
    m.use(mat("steel"))
    prof(m, [(HOOK_S + 2.45, 1.5), (HOOK_S + 2.65, 1.48), (HOOK_S + 2.71, 1.54), (HOOK_S + 2.65, 1.59), (HOOK_S + 2.45, 1.58)], 0.06)
    m.obj("hook", (X(HOOK_S), 1.39, 0), (0, 0, 1))
