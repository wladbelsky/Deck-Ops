"""The E-1B Tracer, the eyes of a 1960s air wing: two radial engines, a great fixed radome on its back, twin
fins.

13.56 m long along its own line (13.65 m from nose to fins as it stands), 22.04 m across the wings (9.4 m
folded), 5.05 m to the radome's top; the middle of its length at x = 0, the wheels on y = 0. Stations run aft
of the nose's point.

Everything is written with the body level — heights over the line through the nose's point along the fuselage
(`lvl`), which is `HB` over the ground at the main wheels — and the last stage, `stance`, turns it nose up
about the main wheels' axle, as it stands on deck (the A-4E's way).

Parts: `wingL`/`wingR` are the outer panels — they fold aft about one leaning hinge, to lie along the fuselage
with the leading edge down and outboard — and carry `flapL`/`flapR` and `ailL`/`ailR`; `propL`/`propR` turn
about their shafts; `radome` is the antenna's housing, which does not turn (the antenna turns inside it);
`noseGear`, `gearL`/`gearR` (they go aft, the main ones into the nacelles; not drawn in flight), `hook`;
`names` the side number, the squadron and the ship (words the game can write anew). The cockpit's glass is
dark: nobody is seen in it. It carries no stores."""

COLL = "e1b"
L = 13.56
STAGES = ["body", "wings", "tail", "dome", "engines", "gear", "bits", "finish", "marks", "paint", "stance"]
# our own: no real unit's
SQUADRON, NUMBER, SHIP = "LAPWINGS", "711", "HALVARD"
# half the span, where the outer panel begins, the outer wing's dihedral in degrees
SPAN, FOLD, DIH = 11.02, 4.2, 5.0
# how high the fuselage's line is over the ground at the main wheels, level; degrees nose up as it stands
HB, THETA = 1.445, 3.76
# turned nose up its tail reaches further aft: so much forward, that the middle of its length stays at x = 0
SHIFT = 0.14
# a nacelle's line (its height over the fuselage's line, how far out), the propellers' plane, a blade's length
NAC = (0.6, 2.82)
PROP_S, PROP_R = 2.54, 1.65
# the main wheels (the station, how far out) and the nose wheels' station; their radii
MAIN, NOSE_S = (5.14, 2.82), 0.64
R_MAIN, R_NOSE = 0.43, 0.23
# the tailplane: the height of its middle, its dihedral, where the fins stand on it
TAIL_H, TAIL_D, ZJ = 1.53, 10.2, 3.81
# the atlas: the top view takes the wing whole, so both of the wing's skins share it and only the fuselage's
# belly (this far out from the middle) has rows of its own
KX, KY = 120.0, 110.0
ROW_TOP, ROW_BOT, ROW_SIDE = 0, 1340, 1470
Y_TOP = 5.2
BELLY = 1.0
POSED = "rest"


def lvl(pts):
    """A line of the side view, given as heights over the fuselage's line: as heights of the level body."""
    f = C(pts)
    return lambda s: f(s) + HB


# ---- the fuselage's sections: the crown, the keel, the half width, where it is widest
E_top = lvl([[0, 0.2], [0.1, 0.47], [0.3, 0.63], [0.6, 0.76], [0.73, 0.8], [0.96, 1.2], [1.26, 1.4], [1.61, 1.49], [2.0, 1.54], [2.62, 1.575], [3.12, 1.585], [3.93, 1.56], [4.6, 1.52], [5.5, 1.44], [6.25, 1.36], [8.0, 1.15], [10.72, 0.83], [12.0, 0.68], [13.0, 0.56], [13.35, 0.5]])
E_bot = lvl([[0, 0.1], [0.05, -0.12], [0.15, -0.3], [0.35, -0.41], [0.76, -0.575], [1.1, -0.66], [1.6, -0.76], [2.1, -0.825], [2.6, -0.875], [3.6, -0.9], [4.6, -0.875], [6.25, -0.81], [7.93, -0.64], [9.6, -0.48], [10.72, -0.34], [11.6, -0.12], [12.4, 0.1], [13.35, 0.42]])
E_hw = C([[0, 0.04], [0.1, 0.3], [0.3, 0.48], [0.45, 0.57], [1.0, 0.72], [1.5, 0.84], [2.0, 0.87], [3.0, 0.88], [6.5, 0.88], [8.0, 0.8], [10, 0.56], [11.5, 0.36], [12.6, 0.2], [13.35, 0.08]])
E_wl = lvl([[0, 0.15], [1.0, 0.2], [2.0, 0.3], [10, 0.3], [12, 0.38], [13.35, 0.46]])
# how square: rounder at the nose and the tail, flatter-sided where the crew sits
E_n = C([[0, 2.0], [1.0, 2.2], [2.5, 2.5], [8, 2.4], [11, 2.1], [13.35, 2.0]])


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


# ---- the wing: straight edges, the leading one a little aft toward the tip, the trailing one forward
Y_W = HB + 1.2


def wing_le(z):
    return 3.87 + 0.059 * z


def wing_te(z):
    return 6.87 - 0.105 * z


def wst(z):
    """The wing's section z meters out: 3.1 m of chord in the middle, 1.3 at the tip; level between the
    nacelles, rising from them out."""
    y = Y_W + max(0.0, z - NAC[1]) * math.tan(DIH * DEG)
    return dict(le=(X(wing_le(z)), y, z), chord=wing_te(z) - wing_le(z), t=0.19 - 0.004 * z, up=UP)


# the chord shares where the flap and the aileron begin; where the flap ends and the aileron begins, out
U_FLAP, U_AIL, Z_AIL = 0.8, 0.72, 9.42


# the folded panel as the drawing has it, by three of its corners (station, height over the fuselage's line, how
# far out): the trailing edge at the root and at the tip, the leading edge at the root
FOLD_TO = ((5.12, 2.03, 3.40), (12.03, 3.43, 3.68), (5.70, -0.03, 4.54))


def wing_fold():
    """The starboard outer panel's hinge: a point, an axis, and the degrees that lay it folded. One turn about
    a leaning axis swings the panel aft and stands it on its leading edge beside the fuselage, its upper skin
    outward, its tip beside the fin and higher than its root. The turn is the one that takes three corners of
    the spread panel to where the drawing has them folded; the hinge is where its axis meets the fold's rib —
    on the upper skin, some way behind the middle of the chord."""
    at = lambda s, y, z: np.array((X(s), y, z), float)
    y0, y1 = wst(FOLD)["le"][1], wst(SPAN)["le"][1]
    spread = (at(wing_te(FOLD), y0, FOLD), at(wing_te(SPAN), y1, SPAN), at(wing_le(FOLD), y0, FOLD))
    folded = [at(s, HB + h, z) for s, h, z in FOLD_TO]

    def frame(a, b, c):
        e1 = (c - a) / np.linalg.norm(c - a)
        e2 = (b - a) - e1 * float((b - a) @ e1)
        e2 /= np.linalg.norm(e2)
        return np.array([e1, e2, np.cross(e1, e2)]).T

    R = frame(*folded) @ frame(*spread).T
    a = math.acos(max(-1.0, min(1.0, (np.trace(R) - 1) / 2)))
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * math.sin(a))
    c = np.linalg.lstsq(np.eye(3) - R, folded[0] - R @ spread[0], rcond=None)[0]
    c = c + ax * ((FOLD - c[2]) / ax[2])
    return tuple(float(v) for v in c), tuple(float(v) for v in ax), a / DEG


def tst(z):
    """The tailplane's section z meters out: it rises toward its tips, its trailing edge straight across."""
    d = TAIL_D * DEG
    le = 11.45 + 0.205 * z
    return dict(le=(X(le), HB + TAIL_H + z * math.tan(d), z), chord=13.09 - le, t=0.1, up=(0, math.cos(d), -math.sin(d)))


# a fin stands square to the tailplane on its tip: [(how far up it, the leading edge's station, the chord)]
FIN = ((-1.47, 12.75, 0.55), (-1.38, 12.4, 1.0), (-1.13, 12.1, 1.36), (-0.25, 11.77, 1.7), (0.0, 11.72, 1.75), (1.23, 12.13, 1.34), (1.34, 12.3, 1.12), (1.39, 12.55, 0.72))
# the fin in the middle, which carries the tailplane and the radome's tail: (height, leading edge, chord)
MID = ((0.55, 9.95, 3.2), (1.5, 10.33, 2.78), (1.62, 10.38, 1.5), (2.09, 10.58, 0.56))

FOLDED = wing_fold()[2]
POSES = {
    "parked": {"wing": FOLDED},
    "spread": {},
    "launch": {"flap": 20},
    "landing": {"flap": 35, "hook": 35},
    "flight": {"gear": -92, "noseGear": -100},
    "rest": {},
}
HIDDEN = {"flight": ("noseGear", "gearL", "gearR")}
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
STATIONS = [0.02, 0.05, 0.1, 0.18, 0.3, 0.45, 0.6, 0.73, 0.85, 0.96, 1.1, 1.26, 1.45, 1.61, 1.8, 2.0, 2.3, 2.62, 3.12, 3.6]
STATIONS += [float(v) for v in np.arange(4.1, 13.0, 0.5)] + [13.15, 13.35]


def build_body():
    clear()
    P = mat("paint", 0xA4A8A0, 0.55, vcol=True)
    mat("window", 0x14181C, 0.1)
    mat("dark", 0x101214, 0.8)
    mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    mat("gear", 0xD9DAD6, 0.35)
    mat("trim", 0x15171A, 0.6)
    m = Mesh()
    m.use(P)
    m.loft(hull(STATIONS, e_prims, lambda s: float(E_wl(s)), 14, 12))
    body = m.obj("body")
    bpy.context.evaluated_depsgraph_get().update()

    # the cockpit's glass: the windscreen, a pane beside it, the side window and the one over it
    w = Mesh()
    w.use(mat("window"))

    def panes(sgn, side):
        pane(w, body, 0.8, 1.2, 5, 42, 4, 8)
        pane(w, body, 0.92, 1.16, 48, 68, 2, 4)
        pane(w, body, 1.3, 1.93, 40, 73, 3, 7)
        pane(w, body, 1.42, 1.9, 14, 34, 3, 5)
        # the round window of those who watch the screens
        pane(w, body, 3.2, 3.5, 60, 74, 2, 2)

    w.mirror(panes)
    w.obj("body.windows", recalc=False)


# ---------------------------------------------------------------- the wings
def build_wings():
    clear(["body.wing", "wing", "flap", "ail"])
    P = mat("paint")
    piv, ax, _ = wing_fold()
    for sgn, side in SIDES:
        A, N, B = wst(0.3), wst(NAC[1]), wst(FOLD - 0.015)
        Co, M, D = wst(FOLD + 0.015), wst(Z_AIL), wst(SPAN - 0.14)
        M1, M2 = wst(Z_AIL - 0.015), wst(Z_AIL + 0.015)
        # the tip is rounded off
        t1, t2 = wst(SPAN - 0.04), wst(SPAN)
        t1 = dict(t1, le=vadd(t1["le"], (-0.07, 0, 0)), chord=t1["chord"] * 0.9, t=t1["t"] * 0.8)
        t2 = dict(t2, le=vadd(t2["le"], (-0.22, 0, 0)), chord=t2["chord"] * 0.68, t=t2["t"] * 0.4)

        def inner(m):
            m.use(P)
            panel(m, [A, N, B], 0, 1, 10)
            # the fairing over the fold's hinge, on the fixed wing's end
            top = onchord(wst(FOLD - 0.22), 0.45, 1)
            m.ball((top[0], top[1] - 0.05, FOLD - 0.24), 1.15, 0.24, 0.2, 10)

        sided("body.wing" + side, sgn, inner)

        def outer(m):
            m.use(P)
            panel(m, [Co, M], 0, U_FLAP, 9)
            panel(m, [M, D], 0, U_AIL, 9)
            panel(m, [D, t1, t2], 0, 1, 9)
            m.use(mat("lamp_green" if sgn > 0 else "lamp_red", 0x1F9A4F if sgn > 0 else 0xB5302A, 0.3, emit=1.5))
            m.box(vadd(onchord(t2, 0.3), (0, 0, 0.004)), 0.08, 0.025, 0.012)

        w = sided("wing" + side, sgn, outer, piv, ax)
        sided("flap" + side, sgn, lambda m: (m.use(P), panel(m, [Co, M1], U_FLAP, 1, 4, True)), onchord(Co, U_FLAP), hinge(Co, M1, U_FLAP), w)
        sided("ail" + side, sgn, lambda m: (m.use(P), panel(m, [M2, D], U_AIL, 1, 4, True)), onchord(M2, U_AIL), hinge(M2, D, U_AIL), w)


# ---------------------------------------------------------------- the tail: a tailplane, a fin at either tip
def build_tail():
    clear(["body.tail", "body.fin"])
    P = mat("paint")
    d = TAIL_D * DEG
    up, nrm = (0, math.cos(d), -math.sin(d)), (0, math.sin(d), math.cos(d))
    yj = tst(ZJ)["le"][1]

    def tail(m):
        m.use(P)
        panel(m, [tst(0.0), tst(ZJ)], 0, 1, 7)
        panel(m, [dict(le=(X(s), yj + h * up[1], ZJ + h * up[2]), chord=c, t=0.085, up=nrm) for h, s, c in FIN], 0, 1, 6)

    for sgn, side in SIDES:
        sided("body.tail" + side, sgn, tail)
    m = Mesh()
    m.use(P)
    panel(m, [dict(le=(X(s), HB + h, 0), chord=c, t=0.075, up=(0, 0, 1)) for h, s, c in MID], 0, 1, 6)
    m.obj("body.fin")


# ---------------------------------------------------------------- the radome and what holds it
# its lines: the top, the underside, the height of its edge, half its width
R_top = lvl([[1.73, 2.53], [1.85, 2.85], [2.1, 3.1], [2.45, 3.25], [2.77, 3.35], [3.43, 3.49], [4.1, 3.55], [5.1, 3.58], [6.1, 3.51], [6.77, 3.43], [7.5, 3.26], [8.05, 3.08], [8.77, 2.87], [9.5, 2.64], [10.1, 2.43], [10.6, 2.26], [11.14, 2.1]])
R_bot = lvl([[1.73, 2.53], [1.85, 2.38], [2.1, 2.27], [2.5, 2.17], [3.0, 2.1], [3.5, 2.07], [11.14, 2.08]])
R_edge = lvl([[1.73, 2.53], [2.8, 2.5], [7.0, 2.34], [11.14, 2.09]])
R_hw = C([[1.73, 0.0], [1.83, 0.55], [2.1, 1.3], [2.54, 1.86], [3.05, 2.32], [3.56, 2.59], [4.07, 2.75], [5.09, 2.9], [5.6, 2.93], [6.1, 2.87], [7.12, 2.76], [8.14, 2.59], [9.15, 2.22], [10.17, 1.66], [10.68, 1.2], [10.98, 0.75], [11.14, 0.0]])
R_S = [1.74, 1.79, 1.87, 2.0, 2.15, 2.3, 2.54, 2.8, 3.05, 3.56, 4.07, 4.6, 5.2, 5.8, 6.4, 7.1, 7.8, 8.5, 9.15, 9.7, 10.17, 10.5, 10.75, 10.95, 11.07, 11.13]


def blade_col(m, s0, s1, z, hw, y0, y1, n=10):
    """A post shaped as a blade: from station s0 to s1, hw thick at its middle, between two heights."""
    c, r = (s0 + s1) / 2, (s1 - s0) / 2
    ring = lambda y, k: [(X(c) + r * k * math.cos(a), y, z + hw * k * math.sin(a) * (0.6 + 0.4 * abs(math.sin(a)))) for a in ang(n)]
    m.loft([ring(y0, 1.0), ring(y1, 0.92)])


def build_dome():
    clear(["radome", "body.pylon"])
    m = Mesh()
    # a plain color of its own: the radome is not in the skin's picture, so no skin has to paint it
    m.use(mat("dome", 0xD9DAD4, 0.45))
    rings = []
    for s in R_S:
        w, e = max(0.03, float(R_hw(s))), float(R_edge(s))
        t, b = max(e + 0.02, float(R_top(s))), min(e - 0.02, float(R_bot(s)))
        rings.append([(X(s), e + ((t - e) if math.cos(a) >= 0 else (e - b)) * math.cos(a), w * math.sin(a)) for a in ang(28)])
    m.loft(rings)
    m.obj("radome")
    m = Mesh()
    m.use(mat("paint"))
    # the long fairing under its middle, which stands on the fuselage's back by a post at either end and two
    # braces, and a post over either nacelle's inner side
    blade_col(m, 3.87, 8.13, 0, 0.42, HB + 1.84, HB + 2.14, 14)
    blade_col(m, 4.15, 4.6, 0, 0.09, HB + 1.45, HB + 1.9, 8)
    blade_col(m, 7.88, 8.1, 0, 0.06, float(E_top(8.0)) - 0.05, HB + 1.9, 8)
    for sgn in (1, -1):
        blade_col(m, 4.94, 5.22, 2.42 * sgn, 0.06, HB + 1.4, HB + 2.14, 8)
        m.tube((X(5.3), HB + 1.48, 0.45 * sgn), (X(7.2), HB + 1.88, 0.2 * sgn), 0.03, 0.03, 6)
    m.obj("body.pylon")


# ---------------------------------------------------------------- the engines and their propellers
# a nacelle's sections: (station, half width, up, down, the height of its line over the fuselage's)
NACELLE = (
    (2.73, 0.54, 0.54, 0.54, 0.62),
    (2.85, 0.66, 0.66, 0.66, 0.62),
    (3.1, 0.69, 0.7, 0.69, 0.62),
    (3.9, 0.73, 0.76, 0.72, 0.62),
    (4.6, 0.74, 0.82, 0.74, 0.62),
    (5.6, 0.7, 0.7, 0.74, 0.62),
    (6.5, 0.56, 0.5, 0.72, 0.62),
    (7.0, 0.46, 0.36, 0.7, 0.6),
    (7.5, 0.3, 0.24, 0.62, 0.55),
    (8.0, 0.13, 0.16, 0.5, 0.45),
    (8.38, 0.03, 0.04, 0.1, 0.33),
)
BLADES = 3
# a blade's sections: (how far out, the chord, the thickness, the pitch in degrees)
BLADE = ((0.22, 0.14, 0.09, 62), (0.55, 0.27, 0.05, 46), (1.0, 0.31, 0.035, 35), (1.4, 0.28, 0.022, 28), (PROP_R, 0.2, 0.012, 24))


def build_engines():
    clear(["body.nacelle", "prop"])
    P = mat("paint")
    hub = (X(PROP_S), HB + NAC[0], NAC[1])

    def nacelle(m):
        m.use(P)
        m.loft([[(X(s), HB + cy + (bu if math.cos(t) >= 0 else bd) * math.cos(t), NAC[1] + a * math.sin(t)) for t in ang(16)] for s, a, bu, bd, cy in NACELLE])
        # the engine behind the cowl's mouth, the exhaust on the outer side
        m.use(mat("dark"))
        m.tube((X(2.7), HB + 0.62, NAC[1]), (X(2.76), HB + 0.62, NAC[1]), 0.49, 0.49, 16)
        m.use(mat("nozzle", 0x4A4743, 0.45, metal=0.8))
        m.tube((X(3.75), HB + NAC[0] + 0.5, NAC[1] + 0.45), (X(4.5), HB + NAC[0] + 0.56, NAC[1] + 0.5), 0.085, 0.085, 8)

    def prop(m):
        m.use(mat("spinner", 0x6F7477, 0.4, metal=0.6))
        m.spin(vadd(hub, (0.36, 0, 0)), (-1, 0, 0), [(0, 0.03), (0.05, 0.1), (0.2, 0.13), (0.5, 0.16), (0.56, 0.2)], 12)
        m.use(mat("blade", 0x1B1D20, 0.5))
        for k in range(BLADES):
            # one blade straight up, as they were stopped on deck
            f = 2 * math.pi * k / BLADES
            er, et = (0, math.cos(f), math.sin(f)), (0, -math.sin(f), math.cos(f))
            rings = []
            for r, c, t, b in BLADE:
                b *= DEG
                ch = vadd(vmul(et, math.cos(b)), (math.sin(b), 0, 0))
                th = vadd(vmul(et, -math.sin(b)), (math.cos(b), 0, 0))
                o = vadd(hub, vmul(er, r))
                sec = ((0.5, 0), (0.17, 0.5), (-0.25, 0.4), (-0.5, 0), (-0.25, -0.4), (0.17, -0.5))
                rings.append([vadd(o, vadd(vmul(ch, c * u), vmul(th, t * v))) for u, v in sec])
            m.loft(rings)

    for sgn, side in SIDES:
        sided("body.nacelle" + side, sgn, nacelle)
        sided("prop" + side, sgn, prop, hub, (1, 0, 0))


# ---------------------------------------------------------------- the undercarriage and the hook
def nose_axle():
    """The height of the nose wheels' axle with the body level: so much that they stand on the deck once the
    aircraft has been turned nose up about the main wheels' axle."""
    t = THETA * DEG
    return R_MAIN + (R_NOSE - R_MAIN - (X(NOSE_S) - X(MAIN[0])) * math.sin(t)) / math.cos(t)


def build_gear():
    clear(["gear", "noseGear", "hook", "body.skid"])
    W, ST, TR = mat("gear"), mat("steel"), mat("trim")
    z = MAIN[1]
    top = (X(MAIN[0] - 0.12), HB - 0.02, z)

    def leg(m):
        m.use(W)
        m.tube((top[0], top[1] + 0.1, z - 0.2), (X(MAIN[0]), R_MAIN + 0.3, z - 0.2), 0.07, 0.06, 10)
        m.tube((X(MAIN[0] - 0.85), top[1] + 0.02, z - 0.2), (X(MAIN[0] - 0.03), R_MAIN + 0.55, z - 0.2), 0.035, 0.035, 8)
        m.use(ST)
        m.tube((X(MAIN[0]), R_MAIN + 0.36, z - 0.2), (X(MAIN[0]), R_MAIN, z - 0.2), 0.05, 0.05, 8)
        m.tube((X(MAIN[0]), R_MAIN, z - 0.24), (X(MAIN[0]), R_MAIN, z), 0.045, 0.045, 8)
        wheel(m, (X(MAIN[0]), R_MAIN, z), R_MAIN, 0.25, 20)
        # the doors that hang under the nacelle, a long one at either side
        m.use(mat("paint"))
        for dz in (-0.46, 0.46):
            m.plate([(X(4.45), HB - 0.06, z + dz), (X(6.86), HB - 0.06, z + dz), (X(6.8), HB - 0.55, z + dz * 1.15), (X(4.5), HB - 0.55, z + dz * 1.15)], (0, 0, 0.014))

    for sgn, side in SIDES:
        sided("gear" + side, sgn, leg, top, (0, 0, 1))

    m = Mesh()
    m.use(W)
    ya = nose_axle()
    piv = (X(0.42), float(E_bot(0.42)) + 0.06, 0)
    m.tube(piv, (X(NOSE_S), ya + 0.3, 0), 0.055, 0.05, 10)
    m.tube((X(0.95), float(E_bot(0.95)) + 0.05, 0), (X(NOSE_S - 0.02), ya + 0.45, 0), 0.028, 0.028, 8)
    m.use(ST)
    m.tube((X(NOSE_S), ya + 0.34, 0), (X(NOSE_S), ya, 0), 0.04, 0.04, 8)
    m.tube((X(NOSE_S), ya, -0.2), (X(NOSE_S), ya, 0.2), 0.03, 0.03, 8)
    for dz in (-0.16, 0.16):
        wheel(m, (X(NOSE_S), ya, dz), R_NOSE, 0.13, 16)
    m.use(mat("paint"))
    for dz in (-0.22, 0.22):
        m.plate([(X(0.25), piv[1] - 0.02, dz), (X(1.0), piv[1] - 0.12, dz), (X(0.98), piv[1] - 0.45, dz * 1.3), (X(0.3), piv[1] - 0.36, dz * 1.3)], (0, 0, 0.012))
    m.obj("noseGear", piv, (0, 0, 1))

    # the hook lies under the tail, its point aft
    m = Mesh()
    m.use(TR)
    a, b = (X(11.5), float(E_bot(11.5)) - 0.05, 0), (X(12.85), float(E_bot(12.85)) - 0.12, 0)
    m.tube(a, b, 0.032, 0.028, 8)
    m.use(ST)
    m.box((b[0] - 0.05, b[1] - 0.02, 0), 0.07, 0.035, 0.04)
    m.obj("hook", a, (0, 0, 1))

    # the small wheel under the tail, which keeps it off the deck
    m = Mesh()
    m.use(mat("paint"))
    yb = float(E_bot(11.0))
    m.ball((X(10.95), yb - 0.02, 0), 0.5, 0.1, 0.12, 8)
    m.use(W)
    m.tube((X(10.95), yb - 0.05, 0), (X(11.17), HB - 0.74, 0), 0.03, 0.03, 8)
    m.use(TR)
    m.tube((X(11.17), HB - 0.78, -0.05), (X(11.17), HB - 0.78, 0.05), 0.1, 0.1, 12)
    m.obj("body.skid")


# ---------------------------------------------------------------- the small things
def build_bits():
    clear(["body.bits"])
    m = Mesh()
    # the aerial's housing under the nose
    m.use(mat("paint"))
    yb = float(E_bot(1.5))
    m.loft([[(X(s), yb + 0.08 - d * (0.5 + 0.5 * abs(math.cos(a))) * max(0.0, -math.cos(a)) + 0.06 * max(0.0, math.cos(a)), w * math.sin(a)) for a in ang(10)] for s, w, d in ((1.18, 0.12, 0.2), (1.3, 0.24, 0.42), (1.75, 0.24, 0.42), (1.88, 0.12, 0.2))])
    m.use(mat("trim"))
    # blade aerials under the belly and on the back
    for s, up in ((2.9, -1), (4.2, -1), (7.2, -1), (8.9, 1)):
        y = float(E_bot(s)) + 0.02 if up < 0 else float(E_top(s)) - 0.02
        m.plate([(X(s), y, -0.008), (X(s + 0.3), y, -0.008), (X(s + 0.26), y + 0.26 * up, -0.008), (X(s + 0.12), y + 0.26 * up, -0.008)], (0, 0, 0.016))
    m.use(mat("steel"))
    for sgn in (1, -1):
        p = skin_at(0.5, 105)
        m.tube((p[0], p[1], (p[2] - 0.02) * sgn), (p[0] + 0.28, p[1], (p[2] + 0.05) * sgn), 0.012, 0.006, 5)
    # the lights: the beacon under the belly, the tail's white one
    m.use(mat("lamp_b5302a", 0xB5302A, 0.25, emit=1.5))
    m.ball((X(6.2), float(E_bot(6.2)) - 0.02, 0), 0.06, 0.05, 0.05, 8)
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(13.36), float(E_wl(13.35)), 0), 0.05, 0.05, 0.05, 8)
    m.obj("body.bits")


def build_finish():
    join("body")
    pose("parked")


# ---------------------------------------------------------------- the marks that read
def build_marks():
    clear(["names"])
    m = decal_material("marks", glyph_image(COLL + "_marks", 0x16181B))
    was = POSED
    pose("rest")
    body = bpy.data.objects["body"]
    bpy.context.evaluated_depsgraph_get().update()
    out = ([], [], [])
    words = {}
    for sgn, _ in SIDES:
        words["number"] = letters(body, out, sgn, 0, NUMBER, 3, 1.0, HB - 0.42, 0.3, na=3, nb=3)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 9, 8.62, HB + 0.56, 0.17)
        words["ship"] = letters(body, out, sgn, 2, SHIP, 10, 8.72, HB + 0.36, 0.11)
    words_obj("names", out, m, words)
    pose(was)


# ---------------------------------------------------------------- the paint
FRAMES = [0.3, 0.73, 1.26, 2.0, 2.62, 3.6, 4.6, 5.6, 6.6, 7.6, 8.6, 9.6, 10.6, 11.6, 12.6]
RIBS = [1.0, 2.1, 3.56, FOLD, 5.1, 6.0, 6.9, 7.8, 8.6, Z_AIL, 10.2]
GRAY, WHITE, BOOT = 0xA4A8A0, 0xE6E6E0, 0x1C1F22
# the squadron's own colors, on the fins
FIRST, SECOND = 0x1F5A3A, 0xE0B62A


def t_belly(s, z):
    return (s * KX, ROW_BOT + z * KX)


def fin_le(h):
    """The station of a fin's leading edge at a level height: straight from row to row of `FIN`."""
    yj = HB + TAIL_H + ZJ * math.tan(TAIL_D * DEG)
    k = (h - yj) / math.cos(TAIL_D * DEG)
    for (h0, s0, _), (h1, s1, _) in zip(FIN, FIN[1:]):
        if k <= h1:
            return s0 + (s1 - s0) * max(0.0, (k - h0) / (h1 - h0))
    return FIN[-1][1]


def draw_lines(ln):
    # from above: the fuselage's frames, the wing's spars and ribs, the tailplane's, the nacelles' cowls
    for s in FRAMES:
        pl(ln, t_top, [(s, 0), (s, float(E_hw(s)) + 0.02)], 1.15, 0.85)
        pl(ln, t_belly, [(s, 0), (s, float(E_hw(s)) + 0.02)], 1.15, 0.85)
        pl(ln, t_side, [(s, float(E_bot(s)) - 0.02), (s, float(E_top(s)) + 0.02)], 1.15, 0.85)
    for u in (0.14, 0.62):
        pl(ln, t_top, [(wing_le(z) + u * (wing_te(z) - wing_le(z)), z) for z in (0.9, FOLD, SPAN)], 1.2, 0.85)
    for z in RIBS:
        pl(ln, t_top, [(wing_le(z), z), (wing_te(z), z)], 1.6 if z == FOLD else 1.1, 0.9 if z == FOLD else 0.65)
    # the flaps of the inner wing, the slot along the outer wing's leading edge
    for z0, z1 in ((0.95, 2.05), (3.6, FOLD - 0.05)):
        box(ln, t_top, wing_le(z0) + U_FLAP * (wing_te(z0) - wing_le(z0)), wing_te(z1) - 0.02, z0, z1)
    pl(ln, t_top, [(wing_le(z) + 0.2, z) for z in (8.4, 10.8)], 1.6, 0.95)
    pl(ln, t_top, [(11.45 + 0.205 * z + 0.6 * (1.64 - 0.205 * z), z) for z in (0.15, ZJ)], 1.2, 0.85)
    for z in (0.9, 1.9, 2.9):
        pl(ln, t_top, [(11.45 + 0.205 * z, z), (13.09, z)], 1.1, 0.65)
    for s0, s1 in ((2.85, 3.5), (3.6, 4.3)):
        box(ln, t_top, s0, s1, NAC[1] - 0.5, NAC[1] + 0.5)
    for s0, s1, z0, z1 in ((0.3, 1.0, 0.03, 0.2), (2.6, 3.4, 0.1, 0.7), (7.6, 8.8, 0.1, 0.6)):
        box(ln, t_belly, s0, s1, z0, z1)
    pl(ln, t_belly, [(s, 0.5 * float(E_hw(s))) for s in np.arange(0.5, 12.8, 0.5)], 1.1, 0.6)
    # from the side: the stringers, the door, the nacelle's cowls, the rudders
    for dy in (-0.5, 0.55):
        pl(ln, t_side, [(s, float(E_wl(s)) + dy) for s in np.arange(0.5, 11.2, 0.5)], 1.1, 0.6)
    pl(ln, t_side, [(0.3, float(E_bot(0.3))), (0.3, float(E_top(0.3)))], 1.5, 0.95)
    box(ln, t_side, 7.3, 8.0, HB - 0.5, HB + 0.75, 1.3, 0.95)
    for s in (2.86, 3.5, 4.3):
        pl(ln, t_side, [(s, HB + NAC[0] - 0.7), (s, HB + NAC[0] + 0.7)], 1.1, 0.7)
    yj = HB + TAIL_H + ZJ * math.tan(TAIL_D * DEG)
    pl(ln, t_side, [(12.86, yj - 1.3), (12.86, yj + 1.25)], 1.3, 0.9)
    for dy in (-0.8, 0.0, 0.8):
        pl(ln, t_side, [(fin_le(yj + dy), yj + dy), (13.47, yj + dy)], 1.1, 0.6)


def build_paint():
    sk = skin_begin(31, GRAY, draw_lines)
    quad = lambda s0, s1, a0, a1: [(s0, a0), (s1, a0), (s1, a1), (s0, a1)]
    # gray over white: the belly, and the sides below a line that rises aft
    skin_mark(sk, t_belly, quad(0, L, 0, BELLY), WHITE)
    skin_mark(sk, t_side, [(0.0, HB - 1.2), (L, HB - 1.2), (L, HB + 0.5), (11.0, HB + 0.25), (0.3, HB + 0.0), (0.0, HB + 0.0)], WHITE)
    # the anti-glare panel ahead of the windscreen
    skin_mark(sk, t_top, [(0.3, 0), (0.3, 0.27), (0.74, 0.4), (0.74, 0)], 0x2B3035, 0.95, 0.85)
    # the boots along the leading edges: the wing's, the tailplane's, the fins'
    skin_mark(sk, t_top, [(wing_le(z) - 0.03, z) for z in (0.9, SPAN)] + [(wing_le(z) + 0.14, z) for z in (SPAN, 0.9)], BOOT, 0.95, 0.75)
    skin_mark(sk, t_top, [(11.42 + 0.205 * z, z) for z in (0.3, ZJ)] + [(11.54 + 0.205 * z, z) for z in (ZJ, 0.3)], BOOT, 0.95, 0.75)
    yj = HB + TAIL_H + ZJ * math.tan(TAIL_D * DEG)
    # (not on a fin's foot: the fin in the middle shares that piece of the picture)
    hs = [yj - 0.7 + k * 0.2 for k in range(0, 11)]
    skin_mark(sk, t_side, [(fin_le(h) - 0.03, h) for h in hs] + [(fin_le(h) + 0.1, h) for h in hs[::-1]], BOOT, 0.95, 0.75)
    skin_mark(sk, t_side, [(9.9, HB + 0.55), (10.62, HB + 2.22), (10.74, HB + 2.22), (10.04, HB + 0.55)], BOOT, 0.95, 0.75)
    # keep clear of the propellers: a red line round the fuselage in their plane
    for tr, a0, a1 in ((t_side, HB - 1.0, HB + 1.7), (t_top, 0, 0.95), (t_belly, 0, 0.95)):
        skin_mark(sk, tr, quad(PROP_S - 0.05, PROP_S + 0.05, a0, a1), 0x9C3A33, 0.9)
    # our own marks: the ring and the diamond aft of the names, the squadron's colors across the fins' tops
    skin_emblem(sk, t_side, 10.3, HB + 0.2, 0.26, 0x2F3F66)
    skin_mark(sk, t_side, quad(11.9, 13.55, yj + 1.0, yj + 1.45), FIRST, 0.95)
    skin_mark(sk, t_side, quad(11.9, 13.55, yj + 0.88, yj + 1.0), SECOND, 0.95)
    # soot behind the exhausts, over the nacelle's outer side and the wing behind it
    S_ = (np.arange(TEX, dtype=np.float32) / KX)[None, :]
    rows = np.arange(TEX, dtype=np.float32)[:, None]
    Zt = rows / KX
    soot = (rows < ROW_BOT - 3) * sm(4.4, 4.8, S_) * sm(7.2, 5.4, S_) * sm(NAC[1] + 0.25, NAC[1] + 0.45, Zt) * sm(NAC[1] + 1.0, NAC[1] + 0.6, Zt) * (0.5 + 0.5 * noise(sk[3], 120, 14))
    sk[5] *= 1 - 0.4 * soot
    sk[1] += 0.2 * soot
    return skin_end(sk)


# ---------------------------------------------------------------- as it stands
def build_stance():
    """Turn the whole aircraft nose up about the main wheels' axle: every part's points, its pivot and its
    axis, once; and move it `SHIFT` forward."""
    t = THETA * DEG
    c, sn = math.cos(t), math.sin(t)
    x0, y0 = X(MAIN[0]), R_MAIN
    turn = lambda p: (SHIFT + x0 + (p[0] - x0) * c - (p[1] - y0) * sn, y0 + (p[0] - x0) * sn + (p[1] - y0) * c, p[2])
    rot = lambda v: (v[0] * c - v[1] * sn, v[0] * sn + v[1] * c, v[2])
    was = POSED
    pose("rest")
    obs = [ob for ob in coll(COLL).objects if not ob.get("stood")]
    for ob in obs:
        p = list(ob["pivot"])
        own = any(abs(v) > 1e-9 for v in p)
        if ob.type == "MESH":
            # a part with no pivot of its own keeps its origin: its points are turned about the axle
            for v in ob.data.vertices:
                q = (rot if own else turn)((v.co.x, v.co.z, -v.co.y))
                v.co = (q[0], -q[2], q[1])
            ob.data.update()
        if own:
            ob["pivot"] = [float(v) for v in turn(p)]
        if "axis" in ob:
            ob["axis"] = [float(v) for v in vunit(rot(ob["axis"]))]
        ob["stood"] = True
    for ob in obs:
        ob.location = to_b(vsub(ob["pivot"], ob.parent["pivot"] if ob.parent else (0, 0, 0)))
    pose(was)
