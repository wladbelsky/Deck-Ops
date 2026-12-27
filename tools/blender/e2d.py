"""The E-2D Hawkeye, the air wing's eyes: two turboprops, a radar dish on its back, four fins.

17.6 m long, 24.56 m across the wings, 5.6 m to the top of the dish; the middle of its length at x = 0, the
wheels on y = 0. Stations run aft of the nose.

Parts: `wingL`/`wingR` are the outer panels — they fold aft about one leaning hinge, to lie along the fuselage
with the leading edge down — and carry `flapL`/`flapR` and `ailL`/`ailR`; `propL`/`propR` turn about their
shafts and `dome` about its mast (the game spins them); `noseGear`, `gearL`/`gearR` (they go forward into the
nacelles), `hook`; `names` the side number, the squadron and the ship (words the game can write anew). The
cockpit's glass is dark: nobody is seen in it."""

COLL = "e2d"
L = 17.6
STAGES = ["body", "wings", "tail", "dome", "engines", "gear", "bits", "finish", "marks", "paint"]
# our own: no real unit's
SQUADRON, NUMBER, SHIP = "CURLEWS", "600", "MERIDIAN"
# half the span, and where the outer panel begins
SPAN, FOLD = 12.28, 4.25
# a nacelle's line (its height, how far out), the station of the propellers' plane, a blade's length
NAC = (2.72, 3.3)
PROP_S, PROP_R = 3.75, 2.05
# the dish: its station, the height of its middle, its radius
DOME = (10.2, 5.2, 3.65)
DIHEDRAL = 11.0
# the atlas: the top view takes the wing whole, so both of the wing's skins share it and only the fuselage's
# belly (this far out from the middle) has rows of its own
KX, KY = 110.0, 91.0
ROW_TOP, ROW_BOT, ROW_SIDE = 0, 1370, 1520
Y_TOP = 5.8
BELLY = 1.25

# ---- the fuselage's sections: the crown, the keel, the half width, where it is widest
E_top = C([[0, 1.82], [0.1, 2.12], [0.35, 2.36], [0.9, 2.56], [1.6, 2.68], [1.95, 2.72], [2.5, 3.27], [2.62, 3.34], [3.2, 3.42], [10.2, 3.42], [12, 3.32], [14, 3.18], [16, 3.02], [17.2, 2.94]])
E_bot = C([[0, 1.74], [0.1, 1.46], [0.35, 1.26], [0.9, 1.1], [2.0, 1.02], [3.2, 0.98], [9.2, 0.98], [10.5, 1.1], [12, 1.46], [14, 1.98], [16, 2.42], [17.2, 2.66]])
E_hw = C([[0, 0.05], [0.1, 0.36], [0.35, 0.62], [0.9, 0.86], [2.0, 1.02], [3.0, 1.07], [9.2, 1.07], [11, 0.95], [13, 0.72], [15, 0.47], [16.5, 0.3], [17.2, 0.14]])
E_wl = C([[0, 1.78], [1.0, 1.83], [2.0, 1.95], [3.2, 2.15], [9.2, 2.15], [12, 2.4], [14, 2.6], [17.2, 2.8]])
# how square: rounder at the nose and the tail, flatter-sided where the crew sits
E_n = C([[0, 2.0], [1.0, 2.2], [2.6, 2.7], [9.0, 2.6], [12, 2.3], [17.2, 2.0]])


def e_prims(s):
    wl = float(E_wl(s))
    n = float(E_n(s))
    return [(wl, 0.0, float(E_hw(s)), float(E_top(s)) - wl, wl - float(E_bot(s)), n, n)]


def skin_at(s, deg):
    """The fuselage's skin at station s, `deg` round from the crown toward starboard."""
    pr, oy, th = e_prims(s), float(E_wl(s)), deg * DEG
    lo, hi = 0.0, 3.0
    for _ in range(36):
        mid = (lo + hi) / 2
        if field(np.array([oy + math.cos(th) * mid]), np.array([math.sin(th) * mid]), pr)[0] >= 0:
            lo = mid
        else:
            hi = mid
    return (X(s), oy + math.cos(th) * lo, math.sin(th) * lo)


def pane(m, skin, s0, s1, t0, t1, ns=2, nt=3, lift=0.018):
    """A window: the skin between two stations and two angles, lifted a little off it. Its corners are found on
    the mesh itself (`skin`, the object), so the skin's own facets never come through it."""
    verts = []
    for i in range(ns + 1):
        s = s0 + (s1 - s0) * i / ns
        for j in range(nt + 1):
            t = t0 + (t1 - t0) * j / nt
            p, c, sn = skin_at(s, t), math.cos(t * DEG), math.sin(t * DEG)
            hit, loc, nrm, _ = skin.ray_cast(Vector(to_b((p[0], p[1] + 0.5 * c, p[2] + 0.5 * sn))), Vector(to_b((0, -c, -sn))))
            assert hit, "a window misses the skin at s = %g" % s
            q = loc + nrm * lift
            verts.append((q[0], q[2], -q[1]))
    k = nt + 1
    m.add(verts, [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(ns) for j in range(nt)])


def wst(z):
    """The wing's section z metres out: 3.9 m of chord in the middle, 1.35 at the tip, the leading edge nearly
    straight."""
    return dict(le=(X(6.0 + 0.0733 * z), 3.44 + 0.02 * z, z), chord=3.9 - 0.2077 * z, t=0.15 - 0.0025 * z, up=UP)


def wing_le(z):
    return 6.0 + 0.0733 * z


def wing_te(z):
    return wing_le(z) + 3.9 - 0.2077 * z


def wing_fold():
    """The starboard outer panel's hinge: a point, an axis, and the degrees that lay it folded. One turn about
    a leaning axis swings the panel aft and stands it on its leading edge, its upper skin outward."""
    pivot = onchord(wst(FOLD), 0.7, 1)
    d = 2.5 * DEG
    F0 = np.array([(0, 0, 1), (1, 0, 0), (0, 1, 0)], float).T
    F1 = np.array([(-math.cos(d), 0, math.sin(d)), (0, -1, 0), (math.sin(d), 0, math.cos(d))], float).T
    R = F1 @ F0.T
    a = math.acos(max(-1.0, min(1.0, (np.trace(R) - 1) / 2)))
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * math.sin(a))
    return pivot, tuple(float(v) for v in ax), a / DEG


def tst(z):
    """The tailplane's section z metres out: it rises toward its tips."""
    d = DIHEDRAL * DEG
    return dict(le=(X(15.35 + 0.1125 * z), 3.05 + z * math.tan(d), z), chord=1.95 - 0.125 * z, t=0.09, up=(0, math.cos(d), -math.sin(d)))


# the fins stand square to the tailplane: [(how far up it, the leading edge's station, the chord)]
FIN_OUT = ((-0.95, 16.05, 1.2), (0.0, 15.8, 1.8), (1.2, 16.4, 1.1))
FIN_IN = ((0.02, 15.6, 1.9), (1.25, 16.23, 1.2))
FIN_Z = (4.0, 1.95)

FOLDED = wing_fold()[2]
POSES = {
    "parked": {"wing": FOLDED},
    "spread": {},
    "launch": {"flap": 20},
    "landing": {"flap": 30, "hook": 40},
    "flight": {"gear": 92, "noseGear": -98},
    "rest": {},
}
GHOSTS = ("names",)


def uv_of(p, n):
    """Where a face's corner lies in this model's atlas: the top view also serves whatever looks down, except
    the fuselage's belly."""
    s = L / 2 - p[0]
    if abs(n[1]) >= 0.6:
        row = (ROW_BOT if n[1] < 0 and abs(p[2]) <= BELLY else ROW_TOP) + abs(p[2]) * KX
    else:
        row = ROW_SIDE + (Y_TOP - p[1]) * KY
    return (s * KX / TEX, 1 - row / TEX)


# ---------------------------------------------------------------- the fuselage
STATIONS = [0.03, 0.08, 0.16, 0.28, 0.45, 0.7, 1.0, 1.3, 1.6, 1.85, 1.95, 2.05, 2.25, 2.45, 2.55, 2.65, 2.9, 3.2]
STATIONS += [float(v) for v in np.arange(3.8, 9.3, 0.6)] + [float(v) for v in np.arange(9.8, 17.0, 0.5)] + [17.2]


def build_body():
    clear()
    P = mat("paint", 0x8A949B, 0.55, vcol=True)
    mat("window", 0x14181C, 0.1)
    mat("dark", 0x101214, 0.8)
    mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    mat("gear", 0xD9DAD6, 0.35)
    mat("trim", 0x15171A, 0.6)
    m = Mesh()
    m.use(P)
    m.loft(hull(STATIONS, e_prims, lambda s: float(E_wl(s)), 14, 12))
    # the cooler's scoop on the back, behind the cockpit: its mouth looks forward
    def scoop(s, w, h):
        y = float(E_top(s)) - 0.06
        return [(X(s), y, -w), (X(s), y + h * 0.75, -w), (X(s), y + h, -w * 0.7), (X(s), y + h, w * 0.7), (X(s), y + h * 0.75, w), (X(s), y, w)]

    m.loft([scoop(3.75, 0.4, 0.34), scoop(4.1, 0.46, 0.42), scoop(5.3, 0.46, 0.42), scoop(5.95, 0.3, 0.12)])
    m.use(mat("dark"))
    m.box((X(3.74), float(E_top(3.75)) + 0.14, 0), 0.006, 0.12, 0.3)
    body = m.obj("body")
    bpy.context.evaluated_depsgraph_get().update()

    # the cockpit's glass: two panes ahead, two down each side
    w = Mesh()
    w.use(mat("window"))

    def panes(sgn, side):
        pane(w, body, 2.03, 2.5, 4, 41, 4, 9)
        pane(w, body, 2.2, 2.6, 47, 71, 3, 7)
        pane(w, body, 2.7, 3.25, 46, 70, 2, 7)
        # the round windows of those who watch the screens
        for s in (6.9, 11.2):
            pane(w, body, s - 0.14, s + 0.14, 62, 76, 2, 2)

    w.mirror(panes)
    w.obj("body.windows", recalc=False)


# ---------------------------------------------------------------- the wings
def build_wings():
    clear(["body.wing", "wing", "flap", "ail"])
    P = mat("paint")
    piv, ax, _ = wing_fold()
    for sgn, side in SIDES:
        A, B = wst(0.3), wst(FOLD - 0.015)
        Co, M1, M2, D = wst(FOLD + 0.015), wst(7.6), wst(7.63), wst(SPAN)
        sided("body.wing" + side, sgn, lambda m: (m.use(P), panel(m, [A, B], 0, 1, 10)))

        def outer(m):
            m.use(P)
            panel(m, [Co, D], 0, 0.7, 9)
            m.use(mat("lamp_green" if sgn > 0 else "lamp_red", 0x1F9A4F if sgn > 0 else 0xB5302A, 0.3, emit=1.5))
            m.box(vadd(onchord(D, 0.3), (0, 0, 0.012)), 0.09, 0.03, 0.012)

        w = sided("wing" + side, sgn, outer, piv, ax)
        sided("flap" + side, sgn, lambda m: (m.use(P), panel(m, [Co, M1], 0.7, 1, 5, True)), onchord(Co, 0.7), hinge(Co, M1, 0.7), w)
        sided("ail" + side, sgn, lambda m: (m.use(P), panel(m, [M2, D], 0.7, 1, 5, True)), onchord(M2, 0.7), hinge(M2, D, 0.7), w)


# ---------------------------------------------------------------- the tail: a tailplane and four fins
def fin(m, z, shape):
    d = DIHEDRAL * DEG
    y = tst(z)["le"][1]
    up, nrm = (0, math.cos(d), -math.sin(d)), (0, math.sin(d), math.cos(d))
    panel(m, [dict(le=(X(s), y + h * up[1], z + h * up[2]), chord=c, t=0.085, up=nrm) for h, s, c in shape], 0, 1, 6)


def build_tail():
    clear(["body.tail"])
    P = mat("paint")

    def tail(m):
        m.use(P)
        panel(m, [tst(0.0), tst(FIN_Z[0])], 0, 1, 7)
        fin(m, FIN_Z[0], FIN_OUT)
        fin(m, FIN_Z[1], FIN_IN)

    for sgn, side in SIDES:
        sided("body.tail" + side, sgn, tail)


# ---------------------------------------------------------------- the dish and what holds it
def build_dome():
    clear(["dome", "body.pylon"])
    s, y, r = DOME
    m = Mesh()
    # a plain colour of its own: the dish is not in the skin's picture, so no skin has to paint it
    m.use(mat("dome", 0x8D969C, 0.5))
    m.spin((X(s), y - 0.38, 0), (0, 1, 0), [(0, 0.5), (0.05, 1.9), (0.2, 3.2), (0.38, r), (0.56, 3.2), (0.71, 1.9), (0.76, 0.5)], 36)
    m.obj("dome", (X(s), y, 0), (0, 1, 0))
    m = Mesh()
    m.use(mat("paint"))

    # the pylon: a blade of a column, longer than it is thick
    def col(yy, cx, tz):
        return [(X(s) + cx * math.cos(a), yy, tz * math.sin(a) * (0.6 + 0.4 * abs(math.sin(a)))) for a in ang(10)]

    m.loft([col(3.3, 0.95, 0.26), col(4.1, 0.75, 0.2), col(y - 0.3, 0.62, 0.18)])
    for sgn in (1, -1):
        m.tube((X(8.7), 3.36, 0.55 * sgn), (X(9.35), y - 0.25, 0.85 * sgn), 0.06, 0.05, 8)
        m.tube((X(11.9), 3.28, 0.5 * sgn), (X(11.05), y - 0.25, 0.85 * sgn), 0.06, 0.05, 8)
    m.obj("body.pylon")


# ---------------------------------------------------------------- the engines and their propellers
# a nacelle's sections: (station, half width, up, down, the height of its line)
NACELLE = (
    (3.86, 0.34, 0.34, 0.42, 2.72),
    (4.25, 0.5, 0.47, 0.62, 2.72),
    (5.4, 0.56, 0.52, 0.78, 2.72),
    (7.6, 0.56, 0.5, 0.8, 2.72),
    (8.8, 0.46, 0.46, 0.6, 2.74),
    (9.6, 0.3, 0.4, 0.34, 2.82),
    (10.15, 0.08, 0.2, 0.1, 2.95),
)
BLADES = 8
# a blade's sections: (how far out, the chord, the thickness, the pitch in degrees)
BLADE = ((0.28, 0.17, 0.07, 62), (0.7, 0.3, 0.05, 50), (1.2, 0.34, 0.035, 40), (1.7, 0.3, 0.022, 32), (PROP_R, 0.15, 0.012, 27))


def build_engines():
    clear(["body.nacelle", "prop"])
    P = mat("paint")
    hub = (X(PROP_S), NAC[0], NAC[1])

    def nacelle(m):
        m.use(P)
        m.loft([[(X(s), cy + (bu if math.cos(t) >= 0 else bd) * math.cos(t), NAC[1] + a * math.sin(t)) for t in ang(14)] for s, a, bu, bd, cy in NACELLE])
        # the intake under the spinner, the exhaust at the tail
        m.use(mat("dark"))
        m.ball((X(3.87), NAC[0] - 0.27, NAC[1]), 0.03, 0.09, 0.19, 8)
        m.use(mat("nozzle", 0x4A4743, 0.45, metal=0.8))
        m.tube((X(9.5), NAC[0] + 0.02, NAC[1] + 0.2), (X(10.3), NAC[0] + 0.1, NAC[1] + 0.34), 0.17, 0.15, 10)

    def prop(m):
        m.use(mat("spinner", 0x3A3E42, 0.45))
        m.spin(vadd(hub, (0.62, 0, 0)), (-1, 0, 0), [(0, 0.01), (0.1, 0.13), (0.3, 0.24), (0.55, 0.3), (0.72, 0.31)], 14)
        m.use(mat("blade", 0x1B1D20, 0.5))
        for k in range(BLADES):
            # half a step round, so that no blade lies level: the aircraft is narrower so
            f = 2 * math.pi * (k + 0.5) / BLADES
            er, et = (0, math.cos(f), math.sin(f)), (0, -math.sin(f), math.cos(f))
            rings = []
            for r, c, t, b in BLADE:
                b *= DEG
                ch = vadd(vmul(et, math.cos(b)), (math.sin(b), 0, 0))
                th = vadd(vmul(et, -math.sin(b)), (math.cos(b), 0, 0))
                # a scimitar: the tip lies back along the chord
                o = vadd(vadd(hub, vmul(er, r)), vmul(ch, -0.22 * max(0.0, (r - 0.8) / 1.25) ** 2))
                sec = ((0.5, 0), (0.17, 0.5), (-0.25, 0.4), (-0.5, 0), (-0.25, -0.4), (0.17, -0.5))
                rings.append([vadd(o, vadd(vmul(ch, c * u), vmul(th, t * v))) for u, v in sec])
            m.loft(rings)

    for sgn, side in SIDES:
        sided("body.nacelle" + side, sgn, nacelle)
        sided("prop" + side, sgn, prop, hub, (1, 0, 0))


# ---------------------------------------------------------------- the undercarriage and the hook
MAIN_S, NOSE_S = 7.6, 2.35


def build_gear():
    clear(["gear", "noseGear", "hook", "body.doors"])
    W, ST, TR = mat("gear"), mat("steel"), mat("trim")
    top = (X(MAIN_S), 1.98, NAC[1])

    def leg(m):
        m.use(W)
        m.tube((top[0], top[1] + 0.25, NAC[1] - 0.22), (X(MAIN_S), 0.62, NAC[1] - 0.22), 0.075, 0.065, 10)
        m.tube((X(MAIN_S - 0.75), top[1] + 0.1, NAC[1] - 0.22), (X(MAIN_S - 0.03), 1.0, NAC[1] - 0.22), 0.04, 0.04, 8)
        m.use(ST)
        m.tube((X(MAIN_S), 0.75, NAC[1] - 0.22), (X(MAIN_S), 0.46, NAC[1] - 0.22), 0.05, 0.05, 8)
        m.tube((X(MAIN_S), 0.46, NAC[1] - 0.26), (X(MAIN_S), 0.46, NAC[1]), 0.045, 0.045, 8)
        wheel(m, (X(MAIN_S), 0.46, NAC[1]), 0.46, 0.3, 20)

    def doors(m):
        m.use(mat("paint"))
        for z in (NAC[1] - 0.5, NAC[1] + 0.5):
            m.plate([(X(6.75), 1.96, z), (X(8.35), 2.0, z), (X(8.3), 1.42, z + (z - NAC[1]) * 0.3), (X(6.85), 1.42, z + (z - NAC[1]) * 0.3)], (0, 0, 0.015))

    for sgn, side in SIDES:
        sided("gear" + side, sgn, leg, top, (0, 0, 1))
        sided("body.doors" + side, sgn, doors)

    m = Mesh()
    m.use(W)
    y0 = float(E_bot(NOSE_S)) + 0.08
    m.tube((X(NOSE_S), y0, 0), (X(NOSE_S + 0.02), 0.5, 0), 0.06, 0.055, 10)
    m.tube((X(NOSE_S + 0.55), y0, 0), (X(NOSE_S + 0.04), 0.62, 0), 0.03, 0.03, 8)
    m.use(ST)
    m.tube((X(NOSE_S + 0.02), 0.56, 0), (X(NOSE_S + 0.03), 0.25, 0), 0.04, 0.04, 8)
    m.tube((X(NOSE_S + 0.03), 0.25, -0.2), (X(NOSE_S + 0.03), 0.25, 0.2), 0.03, 0.03, 8)
    # the launch bar, lying forward
    m.use(TR)
    m.tube((X(NOSE_S - 0.02), 0.34, 0), (X(NOSE_S - 0.62), 0.13, 0), 0.028, 0.022, 6)
    m.box((X(NOSE_S - 0.64), 0.12, 0), 0.03, 0.03, 0.07)
    for z in (-0.17, 0.17):
        wheel(m, (X(NOSE_S + 0.03), 0.25, z), 0.25, 0.13, 16)
    m.obj("noseGear", (X(NOSE_S), y0, 0), (0, 0, 1))

    m = Mesh()
    m.use(TR)
    a, b = (X(14.5), float(E_bot(14.5)) - 0.04, 0), (X(16.45), float(E_bot(16.45)) - 0.05, 0)
    m.tube(a, b, 0.035, 0.03, 8)
    m.use(ST)
    m.box((b[0] - 0.05, b[1] - 0.02, 0), 0.07, 0.035, 0.04)
    m.obj("hook", a, (0, 0, 1))

    m = Mesh()
    m.use(mat("paint"))
    for z in (-0.3, 0.3):
        m.plate([(X(NOSE_S - 0.45), y0 - 0.06, z), (X(NOSE_S + 0.75), y0 - 0.06, z), (X(NOSE_S + 0.7), y0 - 0.42, z * 1.25), (X(NOSE_S - 0.4), y0 - 0.42, z * 1.25)], (0, 0, 0.012))
    m.obj("body.noseDoors")


# ---------------------------------------------------------------- the small things
def build_bits():
    clear(["body.bits"])
    m = Mesh()
    m.use(mat("trim"))
    # blade aerials under the belly and on the back
    for s, up in ((4.6, -1), (6.4, -1), (8.6, -1), (12.2, 1), (13.4, 1)):
        y = float(E_bot(s)) + 0.02 if up < 0 else float(E_top(s)) - 0.02
        m.plate([(X(s), y, -0.008), (X(s + 0.3), y, -0.008), (X(s + 0.26), y + 0.26 * up, -0.008), (X(s + 0.12), y + 0.26 * up, -0.008)], (0, 0, 0.016))
    m.use(mat("steel"))
    for sgn in (1, -1):
        p = skin_at(1.2, 100)
        m.tube((p[0], p[1], (p[2] - 0.02) * sgn), (p[0] + 0.3, p[1], (p[2] + 0.06) * sgn), 0.012, 0.006, 5)
    # the lights: the beacon under the belly, the tail's white one
    m.use(mat("lamp_b5302a", 0xB5302A, 0.25, emit=1.5))
    m.ball((X(9.0), float(E_bot(9.0)) - 0.02, 0), 0.06, 0.05, 0.05, 8)
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(17.2), float(E_wl(17.2)), 0), 0.05, 0.05, 0.05, 8)
    m.obj("body.bits")


def build_finish():
    join("body")
    pose("parked")


# ---------------------------------------------------------------- the marks that read
def build_marks():
    clear(["names"])
    m = decal_material("marks", glyph_image(COLL + "_marks"))
    was = POSED
    pose("rest")
    body = bpy.data.objects["body"]
    bpy.context.evaluated_depsgraph_get().update()
    out = ([], [], [])
    words = {}
    for sgn, _ in SIDES:
        words["number"] = letters(body, out, sgn, 0, NUMBER, 3, 1.12, 1.68, 0.36, na=3, nb=3)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 9, 12.1, 2.62, 0.22)
        words["ship"] = letters(body, out, sgn, 2, SHIP, 10, 12.25, 2.36, 0.13)
    words_obj("names", out, m, words)
    pose(was)


# ---------------------------------------------------------------- the paint
FRAMES = [0.7, 1.95, 3.3, 4.4, 5.5, 6.6, 7.7, 8.8, 9.9, 11.0, 12.1, 13.2, 14.3, 15.3, 16.3]
RIBS = [1.3, 2.4, FOLD, 4.9, 5.8, 6.7, 7.6, 8.5, 9.4, 10.3, 11.2]


def t_belly(s, z):
    return (s * KX, ROW_BOT + z * KX)


def draw_lines(ln):
    # from above: the fuselage's frames, the wing's spars and ribs, the tailplane's, the nacelles' cowls
    for s in FRAMES:
        pl(ln, t_top, [(s, 0), (s, float(E_hw(s)) + 0.02)], 1.15, 0.85)
        pl(ln, t_belly, [(s, 0), (s, float(E_hw(s)) + 0.02)], 1.15, 0.85)
        pl(ln, t_side, [(s, float(E_bot(s)) - 0.02), (s, float(E_top(s)) + 0.02)], 1.15, 0.85)
    for u in (0.16, 0.7):
        pl(ln, t_top, [(wing_le(z) + u * (wing_te(z) - wing_le(z)), z) for z in (1.05, FOLD, SPAN)], 1.2, 0.85)
    for z in RIBS:
        pl(ln, t_top, [(wing_le(z), z), (wing_te(z), z)], 1.6 if z == FOLD else 1.1, 0.9 if z == FOLD else 0.65)
    pl(ln, t_top, [(15.35 + 0.1125 * z + 0.62 * (1.95 - 0.125 * z), z) for z in (0.1, 4.0)], 1.2, 0.85)
    for z in (0.9, 1.95, 3.0):
        pl(ln, t_top, [(15.35 + 0.1125 * z, z), (17.3 - 0.0125 * z, z)], 1.1, 0.65)
    for s0, s1 in ((4.3, 5.3), (5.45, 6.2)):
        box(ln, t_top, s0, s1, NAC[1] - 0.4, NAC[1] + 0.4)
    box(ln, t_top, 3.8, 5.9, 0.02, 0.44)
    for s0, s1, z0, z1 in ((1.9, 2.9, 0.05, 0.32), (4.6, 6.0, 0.1, 0.8), (9.9, 11.0, 0.1, 0.7)):
        box(ln, t_belly, s0, s1, z0, z1)
    pl(ln, t_belly, [(s, 0.5 * float(E_hw(s))) for s in np.arange(0.7, 16.4, 0.5)], 1.1, 0.6)
    # from the side: the stringers, the door, the nacelle's cowls, the fins' rudders
    for dy in (-0.55, 0.5):
        pl(ln, t_side, [(s, float(E_wl(s)) + dy) for s in np.arange(0.7, 16.4, 0.5)], 1.1, 0.6)
    box(ln, t_side, 10.5, 11.25, 1.35, 2.75, 1.3, 0.95)
    box(ln, t_side, 12.3, 13.0, 1.75, 2.3)
    pl(ln, t_side, [(4.25, 1.9), (4.25, 3.24)], 1.1, 0.7)
    pl(ln, t_side, [(5.4, 1.92), (5.4, 3.26)], 1.1, 0.7)
    pl(ln, t_side, [(16.95, 2.95), (16.95, 5.0)], 1.2, 0.85)
    for y in (3.4, 4.0, 4.5):
        pl(ln, t_side, [(15.85 + (y - 3.83) * 0.3, y), (17.5, y)], 1.1, 0.6)
    box(ln, t_side, 9.6, 10.8, 3.5, 4.6)


def build_paint():
    sk = skin_begin(23, 0x8A949B, draw_lines)
    # the anti-glare panel ahead of the windscreen
    skin_mark(sk, t_top, [(0.5, 0), (0.5, 0.36), (1.93, 0.5), (1.93, 0)], 0x2B3035, 0.95, 0.85)
    # the boots along the leading edges: the wing's, the tailplane's, the fins'
    BOOT = 0x1C1F22
    skin_mark(sk, t_top, [(wing_le(z) - 0.03, z) for z in (1.0, SPAN)] + [(wing_le(z) + 0.13, z) for z in (SPAN, 1.0)], BOOT, 0.95, 0.75)
    skin_mark(sk, t_side, [(5.9, 3.31), (6.98, 3.31), (6.98, 3.95), (5.9, 3.95)], BOOT, 0.95, 0.75)
    skin_mark(sk, t_top, [(15.32 + 0.1125 * z, z) for z in (0.5, 4.02)] + [(15.44 + 0.1125 * z, z) for z in (4.02, 0.5)], BOOT, 0.95, 0.75)
    skin_mark(sk, t_side, [(15.56, 3.45), (16.38, 5.02), (16.5, 5.02), (15.68, 3.45)], BOOT, 0.95, 0.75)
    # keep clear of the propellers: a red line round the fuselage in their plane
    for tr, a0, a1 in ((t_side, 0.9, 3.5), (t_top, 0, 1.1), (t_belly, 0, 1.1)):
        skin_mark(sk, tr, [(PROP_S - 0.06, a0), (PROP_S + 0.06, a0), (PROP_S + 0.06, a1), (PROP_S - 0.06, a1)], 0x9C3A33, 0.9)
    # our own marks: the ring and the diamond aft of the wing, a band and a chevron on the fins
    skin_emblem(sk, t_side, 11.65, 2.2, 0.3, 0x4C555D)
    skin_mark(sk, t_side, [(16.2, 4.52), (17.62, 4.52), (17.62, 4.74), (16.32, 4.74)], 0x2F343A, 0.95)
    skin_mark(sk, t_side, [(16.25, 3.95), (16.7, 4.25), (17.15, 3.95), (17.15, 3.82), (16.7, 4.12), (16.25, 3.82)], 0x2F343A, 0.92)
    # the walkways on the wing beside the fuselage
    skin_mark(sk, t_top, [(6.5, 1.1), (9.2, 1.1), (9.2, 1.6), (6.6, 1.6)], 0x5A6268, 0.8, 0.95)
    # soot behind the exhausts, over the wing's trailing edge and the nacelle's tail
    S_ = (np.arange(TEX, dtype=np.float32) / KX)[None, :]
    rows = np.arange(TEX, dtype=np.float32)[:, None]
    Zt = rows / KX
    soot = (rows < ROW_BOT - 3) * sm(9.3, 9.8, S_) * sm(11.4, 10.2, S_) * sm(NAC[1] - 0.15, NAC[1] + 0.15, Zt) * sm(NAC[1] + 0.85, NAC[1] + 0.45, Zt) * (0.5 + 0.5 * noise(sk[3], 120, 14))
    sk[5] *= 1 - 0.4 * soot
    sk[1] += 0.2 * soot
    return skin_end(sk)
