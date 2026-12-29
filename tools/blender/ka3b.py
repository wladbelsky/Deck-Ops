"""The KA-3B Skywarrior, the tanker of a 1960s air wing and the largest aircraft of its deck: a long deep
fuselage with a high swept wing, an engine in a pod under either wing, a tall swept fin with the tailplane on it,
a greenhouse over a cabin of three and a long fueling probe along the port side of the nose.

21.44 m from the nose's point to the fuselage's end, 23.12 m from the probe's tip to the tailplane's tips, 22.1 m
across the wings; the middle of its length at x = 0, the wheels on y = 0. Stations run aft of the nose's point
(the probe reaches ahead of it).

Everything is written with the body level — heights over the line through the nose's point along the fuselage
(`lvl`), which is `HB` over the ground at the main wheels — and the last stage, `stance`, turns it nose up
about the main wheels' axle, as it stands on deck (the A-4E's way). Runs after fa18e_cockpit.py, for the glass,
the seats and the two who are seen in them.

Parts: `wingL`/`wingR` are the outer panels — the joint runs from the leading edge 7.3 m out, aft and inboard to
the flap's line 6.35 m out, and then straight aft; they fold up and over, to lie above the inner wing —
and carry `slat2` and `ail`; `slatL/R` (two pieces a side: they slide, a pose gives meters) and `flapL/R` on the
inner wing; `fin` — all of it above the tailplane, folding to starboard — with `rud`; `brakeL/R` on the rear
fuselage's sides; `noseGear`, `gearL/R` (not drawn in flight), `hook`; `glass`, `pilot` to port and `bn` beside
him; `names`. It carries no stores: the fuel it gives is in its bomb bay, the hose comes out under its belly."""

COLL = "ka3b"
# the station of the middle of its length (from the probe's tip to the tailplane's tips): x = MID - station
MID = 10.43
L = 2 * MID
STAGES = ["body", "wings", "tail", "engines", "cockpit", "gear", "bits", "finish", "marks", "paint", "stance"]
# our own: no real unit's
SQUADRON, NUMBER, SHIP = "FULMARS", "610", "HALVARD"
SPAN = 11.05
# how high the fuselage's line is over the ground at the main wheels, level; degrees nose up as it stands
HB, THETA = 1.94, 4.5
# the main wheels (the station, how far out) and the nose wheel's station; their radii
MAIN, NOSE_S = (12.02, 1.52), 4.0
R_MAIN, R_NOSE = 0.52, 0.37
# the wing, out from the middle: where the inner slat begins, the pylon's gap in it, where it ends; where the
# flap ends; the joint's line aft of the hinge; where the aileron begins; where the hinge meets the leading
# edge; where the outer slat begins, and where it and the aileron end
ZA, ZB, ZC, ZD, ZF, ZJ, ZG, ZH, ZK, ZT = 1.15, 3.5, 4.75, 7.0, 6.28, 6.35, 6.4, 7.3, 7.5, 10.65
# the shares of the chord: the slats', and where the flap and the aileron begin
U_S, U_F = 0.15, 0.78
# how far the outer panels turn to lie folded, and the fin; how far a slat hangs out on deck, m
FOLD_DEG, FIN_DEG, SLAT = 157, 80, 0.12
# the fin folds at this height over the fuselage's line
FOLD_F = 2.66
# a pod: how far out, how much narrower than high, and its sections — (station, half its height, the height of
# its middle over the fuselage's line)
POD_Z, POD_W = 4.15, 0.94
POD = ((6.9, 0.47, -0.29), (6.97, 0.54, -0.29), (7.12, 0.6, -0.3), (7.71, 0.67, -0.31), (8.41, 0.7, -0.31), (9.89, 0.7, -0.31), (10.39, 0.63, -0.35), (11.18, 0.51, -0.39), (11.72, 0.41, -0.41))
# the atlas: the top view takes the wing whole at 92 px a meter; the fuselage's belly has rows of its own; what
# else looks down — the wing's and the tailplane's undersides, the pods' — lies smaller (`KU`) in the corner the
# top view leaves empty beside the nose
KX, KY = 92.0, 118.0
ROW_TOP, ROW_BOT, ROW_SIDE = 0, 1024, 1132
Y_TOP = 7.8
BELLY, KU = 1.1, 40.0
POSED = "rest"
POSES = {
    "parked": {"wing": FOLD_DEG, "slat": SLAT, "slat2": SLAT},
    "stowed": {"wing": FOLD_DEG, "fin": FIN_DEG, "slat": SLAT, "slat2": SLAT},
    "spread": {"slat": SLAT, "slat2": SLAT},
    "launch": {"slat": SLAT, "slat2": SLAT, "flap": 20},
    "landing": {"slat": SLAT, "slat2": SLAT, "flap": 36, "hook": 35, "brake": 45},
    "flight": {"gear": 95, "noseGear": 95},
    "rest": {},
}
HIDDEN = {"flight": ("noseGear", "gearL", "gearR")}
GHOSTS = ("glass", "names")
# the brakes lie shut on the body when the shadows are baked: their insides would be black
UNSHADED = ("brakeL", "brakeR")
SHOW = ("pilot", "bn")


def lvl(pts):
    """A line of the side view, given as heights over the fuselage's line: as heights of the level body."""
    f = C(pts)
    return lambda s: f(s) + HB


# ---- the fuselage's sections, read off the drawing: the crown (under the glass: the sill), the keel, the half
# width, where it is widest, how square
A_top = lvl([[0, 0.1], [0.1, 0.27], [0.25, 0.36], [0.49, 0.51], [0.99, 0.7], [1.48, 0.87], [1.98, 1.02], [2.47, 1.01], [2.97, 1.04], [3.61, 0.96], [4.15, 1.04], [4.45, 1.13], [4.95, 1.3], [5.24, 1.34], [5.54, 1.36], [6.92, 1.4], [12.86, 1.4], [15.82, 1.39], [18.79, 1.4], [20.74, 1.44], [21.26, 1.4], [21.44, 1.27]])
A_bot = lvl([[0, 0.1], [0.1, -0.06], [0.25, -0.2], [0.49, -0.35], [0.99, -0.49], [1.48, -0.6], [1.98, -0.69], [2.97, -0.82], [3.96, -0.87], [4.95, -0.91], [5.93, -0.93], [7.42, -0.96], [8.9, -0.97], [10.88, -0.95], [12.86, -0.93], [13.85, -0.88], [14.84, -0.8], [15.82, -0.75], [17.8, -0.63], [19.78, -0.46], [20.77, -0.3], [20.97, -0.1], [21.19, 0.08], [21.31, 0.66], [21.44, 1.17]])
A_hw = C([[0, 0.03], [0.1, 0.1], [0.25, 0.17], [0.49, 0.26], [0.66, 0.29], [0.99, 0.4], [1.38, 0.51], [2.3, 0.69], [3.21, 0.8], [4.13, 0.88], [5.04, 0.93], [5.93, 0.97], [6.53, 0.99], [7.91, 1.0], [11.57, 1.0], [12.86, 0.98], [14.84, 0.88], [16.81, 0.76], [17.51, 0.71], [18.79, 0.5], [19.98, 0.3], [20.77, 0.14], [21.44, 0.04]])
A_wl = lvl([[0, 0.1], [0.99, 0.12], [1.98, 0.2], [2.97, 0.28], [4.95, 0.3], [13.85, 0.3], [16.81, 0.41], [18.79, 0.49], [19.78, 0.51], [20.77, 0.56], [21.19, 0.76], [21.31, 1.01], [21.44, 1.22]])
A_n = C([[0, 2.1], [1.58, 2.4], [2.18, 5], [4.85, 5], [5.54, 3.0], [6.92, 2.8], [18.79, 2.8], [21.44, 2.2]])
END = 21.44


def a_prims(s):
    wl = float(A_wl(s))
    n = float(A_n(s))
    return [(wl, 0.0, float(A_hw(s)), float(A_top(s)) - wl, wl - float(A_bot(s)), n, n)]


def side_z(s, y):
    """Half the fuselage's breadth at a station and a height."""
    cy, _, a, bu, bd, nu, nd = a_prims(s)[0]
    b, n = (bu, nu) if y >= cy else (bd, nd)
    return a * max(0.0, 1 - (abs(y - cy) / b) ** n) ** (1 / n)


# ---- the glass: its half width, and the height of its top and of the fairing that runs it into the back
CAN_hw = C([[1.98, 0.06], [2.27, 0.33], [2.62, 0.52], [3.16, 0.66], [4.45, 0.68], [4.95, 0.6], [5.19, 0.45], [5.54, 0.25]])
TOPLINE = lvl([[1.98, 1.01], [2.27, 1.22], [2.62, 1.4], [2.97, 1.48], [3.16, 1.51], [3.66, 1.52], [4.15, 1.51], [4.65, 1.44], [5.14, 1.35], [5.54, 1.36]])
# the windscreen, the glass behind it, and where the fairing ends; the frames across the glass
WS, C1, FAIR = (1.98, 2.62), (2.62, 4.6), 5.54
BOWS = (3.07, 3.91)
# where the two sit, and how far either side of the middle
SEAT, SEAT_Z = 3.35, 0.33
SEAT0, SEAT_E = 5.85, 0.17


def CAN_sill(s):
    """The height at which the body is as wide as the glass: the glass stands on it."""
    wl, a, n = float(A_wl(s)), float(A_hw(s)), float(A_n(s))
    k = min(0.98, float(CAN_hw(s)) / a)
    return wl + (float(A_top(s)) - wl) * (1 - k**n) ** (1 / n) - 0.015


def CAN_h(s):
    return max(0.012, float(TOPLINE(s)) - CAN_sill(s))


# ---- the wing: straight edges, 36 degrees of sweep at a quarter of the chord, set high and drooping to the tips
def wing_le(z):
    return 6.04 + 0.8 * z


def wing_te(z):
    return 11.012 + 0.5 * z


def wing_c(z):
    return wing_te(z) - wing_le(z)


def wing_y(z):
    """The height of the chord's line: level inside the body, sinking from its side out."""
    return HB + 1.1 - 0.05 * max(0.0, z - 1.0)


def wst(z):
    """The wing's section z meters out; the tip is rounded off."""
    r = 0.35 * (1 - math.sqrt(1 - max(0.0, (z - ZT) / (SPAN - ZT)) ** 2))
    return dict(le=(X(wing_le(z) + r), wing_y(z), z), chord=wing_c(z) - 1.8 * r, t=0.1 - 0.02 * z / SPAN, up=UP)


def u_h(z):
    """The chord's share of the hinge's line at z: from the leading edge at `ZH` to the flap's line at `ZJ`."""
    a = wing_le(ZH) + (wing_le(ZJ) + U_F * wing_c(ZJ) - wing_le(ZH)) * (ZH - z) / (ZH - ZJ)
    return (a - wing_le(z)) / wing_c(z)


def rings(zs, u0, u1, n=8, nose=False):
    """The wing's sections at `zs` over a share of the chord: a number, or what it is at z."""
    f = lambda u, z: u(z) if callable(u) else u
    return [wsect(wst(z), f(u0, z), f(u1, z), n, nose) for z in zs]


def under(z, s):
    """The height of the wing's lower skin at z, station s."""
    st = wst(z)
    return onchord(st, (s - wing_le(z)) / st["chord"], -1)[1]


# the hinge lies square to the leading edge, a little off the joint's own line: the way it runs aft and inboard
HINGE = (0.809, -0.588)


def wing_hinge():
    """The starboard panel's hinge: a point of it and its axis. It begins on the upper skin where the joint
    meets the leading edge and runs aft and inboard in the wing's plane; folded, the panel's leading edge runs
    forward and inboard from there, as the drawing has it."""
    p = onchord(wst(ZH), 0.02, 1)
    ax = vunit((-HINGE[0], -0.05 * HINGE[1], HINGE[1]))
    return vadd(p, vmul(ax, 0.9)), ax


# ---- the tail: the fin's edges by height over the fuselage's line, the rudder's hinge, the tailplane
FIN_LE = C([[1.32, 12.36], [1.4, 12.76], [1.62, 13.85], [1.92, 14.84], [2.23, 15.82], [2.7, 16.81], [3.12, 17.31], [4.3, 18.79], [5.1, 19.78], [5.57, 20.37], [5.74, 20.62], [5.8, 20.97]])
FIN_TE = C([[1.32, 20.68], [1.46, 20.71], [3.46, 21.3], [5.46, 21.81], [5.6, 21.83], [5.74, 21.79], [5.8, 21.61]])
RUD = (2.7, 5.3)
TAIL_H, TAIL_D, TAIL_Z = 2.21, 9.7, 3.8


def rud_s(h):
    return 19.633 + 0.452 * (h - 1.44)


def fst(h):
    """The fin's section at a height over the fuselage's line: a thin blade, also where it is a long fillet."""
    le, c = float(FIN_LE(h)), float(FIN_TE(h)) - float(FIN_LE(h))
    return dict(le=(X(le), HB + h, 0), chord=c, t=min(0.065, 0.22 / c), up=(0, 0, 1))


def u_rud(h):
    st = fst(h)
    return (rud_s(h) - float(FIN_LE(h))) / st["chord"]


def tst(z):
    """The tailplane's section z meters out: it rises toward its tips, which are rounded off."""
    d = TAIL_D * DEG
    r = 0.3 * (1 - math.sqrt(1 - max(0.0, (z - 3.4) / (TAIL_Z - 3.4)) ** 2))
    le = 17.23 + 0.972 * z + r
    return dict(le=(X(le), HB + TAIL_H + z * math.tan(d), z), chord=19.9 + 0.58 * z - le - 0.6 * r, t=0.08, up=(0, math.cos(d), -math.sin(d)))


def t_under(s, z):
    """Where the undersides lie in the atlas: the wing's and the pods', and the tailplane's under them."""
    return ((s - 6.0) * KU, 130 + (z - 1.0) * KU) if s < 16.9 else ((s - 16.9) * KU, 560 + z * KU)


def uv_of(p, n):
    """Where a face's corner lies in this model's atlas."""
    s, z = L / 2 - p[0], abs(p[2])
    if abs(n[1]) < 0.6:
        col, row = s * KX, ROW_SIDE + (Y_TOP - p[1]) * KY
    elif n[1] > 0:
        col, row = s * KX, ROW_TOP + z * KX
    elif z <= BELLY:
        col, row = s * KX, ROW_BOT + z * KX
    else:
        col, row = t_under(s, z)
    return (col / TEX, 1 - row / TEX)


# ---------------------------------------------------------------- the fuselage
STATIONS = [0.02, 0.05, 0.1, 0.17, 0.25, 0.36, 0.49, 0.65, 0.82, 0.99, 1.2, 1.48, 1.75, 1.98, 2.2, 2.47, 2.75, 2.97, 3.3, 3.61, 3.9, 4.15, 4.45, 4.7, 4.95, 5.24, 5.54, 5.93]
STATIONS += [float(v) for v in np.arange(6.5, 19.6, 0.6)] + [19.78, 20.2, 20.5, 20.77, 20.97, 21.1, 21.19, 21.31, 21.4, END]


def build_body():
    clear()
    P = mat("paint", 0xA4A8A0, 0.55, vcol=True)
    mat("dark", 0x101214, 0.8)
    mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    mat("gear", 0xD9DAD6, 0.35)
    mat("trim", 0x15171A, 0.6)
    m = Mesh()
    m.use(P)
    m.loft(hull(STATIONS, a_prims, lambda s: float(A_wl(s)), 14, 10))
    m.obj("body")


# ---------------------------------------------------------------- the wings
def build_wings():
    clear(["body.wing", "wing", "slat", "flap", "ail"])
    P = mat("paint")
    g = 0.012
    m = Mesh()
    m.use(P)

    def inner(sgn, side):
        m.loft(rings((0.35, 1.0, ZA), 0, 1, 10))
        m.loft(rings((ZA, ZB), U_S, U_F, 8))
        m.loft(rings((ZB, ZC), 0, U_F, 10))
        m.loft(rings((ZC, ZF), U_S, U_F, 8))
        m.loft(rings((ZF, ZJ), U_S, 1, 8))
        # ahead of the hinge the wing stays: a wedge that ends in a point at the leading edge
        m.loft(rings((ZJ, 6.5, 6.7, 6.85, ZD), U_S, u_h, 8))
        m.loft(rings((ZD, 7.1, 7.2, 7.26, ZH - 0.01), 0, u_h, 8))

    m.mirror(inner)
    m.obj("body.wing")
    slide = vunit((0.74, -0.32, 0.59))
    piv, ax = wing_hinge()
    for sgn, side in SIDES:
        s0 = wst(ZA + g)

        def slat(m):
            m.use(P)
            m.loft(rings((ZA + g, ZB - g), 0, U_S - 0.004, 6))
            m.loft(rings((ZC + g, ZD - g), 0, U_S - 0.004, 6))

        sl = sided("slat" + side, sgn, slat, onchord(s0, U_S))
        sl["axis"] = [float(v) for v in PZ(slide, sgn)]
        sl["slide"] = True
        fa, fb = wst(ZA + g), wst(ZF - g)
        sided("flap" + side, sgn, lambda m: (m.use(P), m.loft(rings((ZA + g, ZF - g), U_F + 0.004, 1, 5, True))), onchord(fa, U_F), hinge(fa, fb, U_F))

        def outer(m):
            m.use(P)
            uh = lambda z: max(0.004, u_h(z))
            m.loft(rings((ZJ + 0.02, 6.5, 6.7, 6.9, 7.05, 7.18, 7.26, ZH), uh, U_F, 8))
            m.loft(rings((ZJ, ZG), U_F, 1, 4))
            m.loft(rings((ZH, ZK), 0, U_F, 10))
            m.loft(rings((ZK, ZT), U_S, U_F, 8))
            m.loft(rings((ZT, 10.83, 10.96, 11.03, SPAN - 0.002), 0, 1, 10))
            m.use(mat("lamp_green" if sgn > 0 else "lamp_red", 0x1F9A4F if sgn > 0 else 0xB5302A, 0.3, emit=1.5))
            st = wst(SPAN - 0.06)
            m.box(vadd(onchord(st, 0.35), (0, 0, 0.05)), 0.07, 0.022, 0.012)

        w = sided("wing" + side, sgn, outer, piv, ax)
        s2 = wst(ZK + g)
        sl = sided("slat2" + side, sgn, lambda m: (m.use(P), m.loft(rings((ZK + g, ZT - g), 0, U_S - 0.004, 6))), onchord(s2, U_S), None, w)
        sl["axis"] = [float(v) for v in PZ(slide, sgn)]
        sl["slide"] = True
        aa, ab = wst(ZG + g), wst(ZT - g)
        sided("ail" + side, sgn, lambda m: (m.use(P), m.loft(rings((ZG + g, ZT - g), U_F + 0.004, 1, 5, True))), onchord(aa, U_F), hinge(aa, ab, U_F), w)
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("slat", "slat2", "flap", "ail"):
            bevel(ob)


# ---------------------------------------------------------------- the tail
def build_tail():
    clear(["body.fin", "body.tail", "fin", "rud", "brake"])
    P = mat("paint")
    m = Mesh()
    m.use(P)
    panel(m, [fst(h) for h in (1.32, 1.45, 1.62, 1.92, 2.23, 2.45, FOLD_F - 0.008)], 0, 1, 8)
    m.mirror(lambda sgn, side: panel(m, [tst(z) for z in (0.05, 3.4, 3.58, 3.7, 3.77, TAIL_Z)], 0, 1, 7))
    m.obj("body.fin")
    # all of the fin above the tailplane folds to starboard, its rudder with it
    lo, hi = RUD
    m = Mesh()
    m.use(P)
    m.loft([wsect(fst(h), 0, u_rud(h), 9) for h in (FOLD_F + 0.008, 3.12, 3.71, 4.3, 5.1, hi)])
    panel(m, [fst(h) for h in (hi, 5.57, 5.7, 5.76, 5.795)], 0, 1, 9)
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(float(FIN_TE(5.6)) + 0.01), HB + 5.6, 0), 0.05, 0.04, 0.04, 8)
    fin = m.obj("fin", (X(18.0), HB + FOLD_F, 0.09), (1, 0, 0))
    m = Mesh()
    m.use(P)
    m.loft([wsect(fst(h), u_rud(h) + 0.006 / fst(h)["chord"], 1, 4, True) for h in (lo + 0.012, 3.5, 4.4, hi - 0.012)])
    m.obj("rud", (X(rud_s(lo)), HB + lo, 0), (X(rud_s(hi)) - X(rud_s(lo)), hi - lo, 0), fin)
    for ob in coll(COLL).objects:
        if kind_of(ob.name) == "rud":
            bevel(ob)
    # the brakes on the rear fuselage's sides: each a curved plate hinged at its forward edge
    s0, s1, y0, y1 = 16.32, 18.99, HB - 0.18, HB + 0.56
    for sgn, side in SIDES:

        def plate(m):
            m.use(P)
            rs = []
            for s in [s0 + (s1 - s0) * i / 6 for i in range(7)]:
                ys = [y0 + (y1 - y0) * j / 4 for j in range(5)]
                rs.append([(X(s), y, side_z(s, y) + 0.016) for y in ys] + [(X(s), y, side_z(s, y) + 0.003) for y in reversed(ys)])
            m.loft(rs)

        sided("brake" + side, sgn, plate, (X(s0), (y0 + y1) / 2, side_z(s0, (y0 + y1) / 2)), (0, 1, 0))


# ---------------------------------------------------------------- the engines: a pod under either wing
def pod_top(s):
    f = lambda i: C([[p[0], p[i]] for p in POD])(s)
    return HB + f(2) + f(1)


def build_engines():
    clear(["body.pod"])
    P = mat("paint")
    ring = lambda s, r, cb, n=16: [(X(s), HB + cb + r * math.cos(t), POD_Z + POD_W * r * math.sin(t)) for t in ang(n)]

    def pod(m):
        m.use(P)
        # one skin: from inside the intake forward round the lip, aft along the pod and into the nozzle
        s0, r0, c0 = POD[0]
        s1, r1, c1 = POD[-1]
        rs = [ring(s0 + 0.22, r0 - 0.09, c0), ring(s0 + 0.04, r0 - 0.06, c0), ring(s0 - 0.015, r0 - 0.03, c0)]
        rs += [ring(*p) for p in POD]
        rs += [ring(s1 - 0.01, r1 - 0.035, c1), ring(s1 - 0.25, r1 - 0.05, c1)]
        m.loft(rs)
        m.use(mat("dark"))
        m.tube((X(s0 + 0.2), HB + c0, POD_Z), (X(s0 + 0.21), HB + c0, POD_Z), r0 - 0.09, r0 - 0.09, 16)
        m.tube((X(s1 - 0.23), HB + c1, POD_Z), (X(s1 - 0.24), HB + c1, POD_Z), r1 - 0.05, r1 - 0.05, 16)
        m.use(mat("steel"))
        m.spin((X(s0 + 0.02), HB + c0, POD_Z), (-1, 0, 0), [(0, 0.02), (0.07, 0.1), (0.19, 0.15)], 10)
        # the pylon: it leans forward, from the wing's leading edge down to the pod
        m.use(P)
        rs = []
        for k, w in ((0, 0.012), (0.1, 0.07), (0.5, 0.1), (0.88, 0.06), (1, 0.012)):
            sb, st = 7.81 + 2.38 * k, 9.2 + 1.38 * k
            yb, yt = pod_top(sb) - 0.06, under(POD_Z, st) + 0.06
            rs.append([(X(sb), yb, POD_Z - w), (X(st), yt, POD_Z - w), (X(st), yt, POD_Z + w), (X(sb), yb, POD_Z + w)])
        m.loft(rs)

    for sgn, side in SIDES:
        sided("body.pod" + side, sgn, pod)


# ---------------------------------------------------------------- the cabin under its greenhouse
def build_cockpit():
    clear(["body.canopy", "body.cockpit", "glass", "pilot", "bn"])
    P = mat("paint")
    trim = mat("trim")
    mat("seat", 0x2A2D2F, 0.8)
    m = Mesh()
    glass(m, WS[0] + 0.05, C1[1])
    m.obj("glass")
    # the frames: round the windscreen, across the glass, along its middle and its sills; and the back behind
    # the glass, which begins inside the last frame's thickness and is closed there by a wall
    m = Mesh()
    bow(m, WS[0], WS[0] + 0.12)
    for s in (WS[1],) + BOWS + (C1[1] - 0.03,):
        bow(m, s - 0.03, s + 0.03)
    for sgn in (1, -1):
        rs = []
        for s in [WS[0] + 0.1 + (C1[1] - WS[0] - 0.1) * i / 12 for i in range(13)]:
            arc = can_arc(s, 1.012, 16)
            p, q = arc[8], arc[8 + sgn]
            rs.append([(p[0], p[1] - 0.012, p[2]), (p[0], p[1] + 0.012, p[2]), (q[0], q[1] + 0.012, q[2] * 0.3), (q[0], q[1] - 0.012, q[2] * 0.3)][::sgn])
        m.use(P)
        m.loft(rs)
        rs = []
        for s in [WS[1] + (C1[1] - WS[1]) * i / 6 for i in range(7)]:
            y, z = CAN_sill(s), float(CAN_hw(s))
            rs.append([(X(s), y - 0.02, z - 0.02), (X(s), y + 0.05, z - 0.03), (X(s), y + 0.05, z + 0.012), (X(s), y - 0.02, z + 0.018)])
        m.loft([[PZ(p, sgn) for p in (r if sgn > 0 else r[::-1])] for r in rs])
    m.use(P)
    s0 = C1[1] - 0.03
    ss = [s0 + (FAIR - s0) * i / 10 for i in range(11)]
    m.loft([can_arc(s, 0.985, 14) for s in ss], capA=False, capB=False, closed=False)
    m.plate(can_arc(s0, 0.98, 14), (-0.02, 0, 0))
    m.obj("body.canopy")

    # what is under the glass, fixed: a dark deck, the two seats, the hood over the panels
    m = Mesh()
    m.use(mat("cockpit", 0x1B1D1F, 0.85))
    ss = [2.1 + (4.58 - 2.1) * i / 10 for i in range(11)]
    m.loft([[(X(s), float(A_top(s)) + 0.012, -float(CAN_hw(s)) + 0.06), (X(s), float(A_top(s)) + 0.012, float(CAN_hw(s)) - 0.06)] for s in ss], capA=False, capB=False, closed=False)
    for z in (-SEAT_Z, SEAT_Z):
        v0 = len(m.v)
        seat_at(m, SEAT - SEAT0, SEAT_E)
        m.move((0, 0, z), v0)
    y = float(A_top(SEAT - 0.8))
    m.use(trim)
    prof(m, [(SEAT - 1.0, y + 0.02), (SEAT - 0.62, y + 0.2), (SEAT - 0.56, y + 0.16), (SEAT - 0.94, y)], 0.5)
    m.obj("body.cockpit", sharp=25)
    for name, z in (("pilot", -SEAT_Z), ("bn", SEAT_Z)):
        m = Mesh()
        crewman(m, SEAT - SEAT0, True, SEAT_E)
        m.move((0, 0, z))
        m.obj(name)


# ---------------------------------------------------------------- the undercarriage and the hook
def nose_axle():
    """The height of the nose wheel's axle with the body level: so much that it stands on the deck once the
    aircraft has been turned nose up about the main wheels' axle."""
    t = THETA * DEG
    return R_MAIN + (R_NOSE - R_MAIN - (X(NOSE_S) - X(MAIN[0])) * math.sin(t)) / math.cos(t)


def build_gear():
    clear(["gear", "noseGear", "hook"])
    W, ST, TR = mat("gear"), mat("steel"), mat("trim")
    s, z = MAIN
    top = (X(s - 0.05), HB - 0.2, 1.02)

    def leg(m):
        knee = (X(s), R_MAIN + 0.1, z - 0.24)
        m.use(W)
        m.tube(top, vmix(top, knee, 0.62), 0.085, 0.075, 10)
        m.tube((X(s + 1.0), HB - 0.1, 1.0), vmix(top, knee, 0.5), 0.04, 0.04, 8)
        m.tube((X(s), HB - 0.6, 0.9), vmix(top, knee, 0.6), 0.035, 0.035, 8)
        m.use(ST)
        m.tube(vmix(top, knee, 0.56), knee, 0.055, 0.055, 8)
        m.tube((X(s), R_MAIN, z - 0.27), (X(s), R_MAIN, z), 0.05, 0.05, 8)
        wheel(m, (X(s), R_MAIN, z), R_MAIN, 0.34, 22)
        # the well's door: hinged along its top, it stands out from the body's side like a small wing
        m.use(mat("paint"))
        sec = ((0.99, 0.31), (1.35, 0.37), (1.75, 0.36), (2.12, 0.27))
        m.loft([[(X(a), HB + y, zz) for zz, y in sec] + [(X(a), HB + y - 0.03, zz) for zz, y in reversed(sec)] for a in (11.75, 12.4, 13.1, 13.72)])

    for sgn, side in SIDES:
        sided("gear" + side, sgn, leg, top, (0, 0, -1))

    m = Mesh()
    ya = nose_axle()
    piv = (X(NOSE_S - 0.12), float(A_bot(NOSE_S - 0.12)) + 0.06, 0)
    m.use(W)
    m.tube(piv, (X(NOSE_S - 0.02), ya + 0.52, 0), 0.07, 0.06, 10)
    m.tube((X(NOSE_S + 0.75), float(A_bot(NOSE_S + 0.75)) + 0.05, 0), (X(NOSE_S - 0.05), ya + 0.75, 0), 0.032, 0.032, 8)
    m.use(ST)
    m.tube((X(NOSE_S - 0.02), ya + 0.56, 0), (X(NOSE_S), ya + 0.36, 0), 0.045, 0.045, 8)
    # a fork over one wheel
    for dz in (-0.14, 0.14):
        m.tube((X(NOSE_S), ya + 0.4, dz), (X(NOSE_S), ya, dz), 0.03, 0.03, 8)
    m.tube((X(NOSE_S), ya + 0.4, -0.14), (X(NOSE_S), ya + 0.4, 0.14), 0.035, 0.035, 8)
    m.tube((X(NOSE_S), ya, -0.15), (X(NOSE_S), ya, 0.15), 0.028, 0.028, 8)
    wheel(m, (X(NOSE_S), ya, 0), R_NOSE, 0.2, 18)
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(NOSE_S - 0.12), ya + 0.8, 0), 0.05, 0.06, 0.06, 8)
    m.use(mat("paint"))
    # the long doors that hang ahead of the leg
    for dz in (-0.3, 0.3):
        m.plate([(X(2.15), float(A_bot(2.15)) + 0.02, dz), (X(3.95), float(A_bot(3.95)) + 0.02, dz), (X(3.95), HB - 1.21, dz * 1.12), (X(2.15), HB - 1.08, dz * 1.12)], (0, 0, 0.012))
    m.obj("noseGear", piv, (0, 0, 1))

    # the hook lies under the rear fuselage, its point aft
    m = Mesh()
    m.use(TR)
    a, b = (X(14.9), float(A_bot(14.9)) - 0.04, 0), (X(16.9), float(A_bot(16.9)) - 0.07, 0)
    m.tube(a, b, 0.045, 0.035, 8)
    m.use(ST)
    m.box((b[0] - 0.06, b[1] - 0.02, 0), 0.08, 0.04, 0.045)
    m.obj("hook", a, (0, 0, 1))


# ---------------------------------------------------------------- the small things
def build_bits():
    clear(["body.bits"])
    m = Mesh()
    # the probe it is fueled through itself: a long pipe along the port side of the nose, held by a bracket
    y, z = HB + 0.43, -1.05
    m.use(mat("gear"))
    m.path([(X(5.7), y, -0.9), (X(4.9), y, z), (X(1.9), y, z), (X(-0.95), y, z)], [0.05, 0.05, 0.05, 0.045], 8)
    m.tube((X(1.9), y, z), (X(2.05), y - 0.05, -side_z(2.05, y - 0.05) + 0.03), 0.03, 0.03, 6)
    m.tube((X(3.6), y, z), (X(3.7), y - 0.05, -side_z(3.7, y - 0.05) + 0.03), 0.03, 0.03, 6)
    m.use(mat("steel"))
    m.tube((X(-0.95), y, z), (X(-1.13), y, z), 0.04, 0.055, 8)
    # the tanker's own: the fairing under the belly the hose comes out of, and the basket's rim in its mouth
    yb = float(A_bot(13.4))
    m.use(mat("paint"))
    m.loft([[(X(s), yb + 0.06 - d * max(0.0, -math.cos(a)) + 0.05 * max(0.0, math.cos(a)), w * math.sin(a)) for a in ang(10)] for s, w, d in ((12.75, 0.1, 0.05), (13.0, 0.24, 0.22), (13.6, 0.27, 0.3), (13.95, 0.26, 0.3))])
    m.use(mat("dark"))
    m.tube((X(13.94), yb - 0.1, 0), (X(13.96), yb - 0.1, 0), 0.17, 0.17, 12)
    m.use(mat("steel"))
    m.spin((X(13.95), yb - 0.1, 0), (-1, 0, 0), [(0, 0.1), (0.1, 0.15), (0.11, 0.13), (0.01, 0.08)], 10, capA=False, capB=False)
    # the bumper under the tail
    m.use(mat("trim"))
    m.ball((X(19.6), float(A_bot(19.6)) - 0.01, 0), 0.35, 0.07, 0.07, 8)
    # blade aerials on the back and under the belly
    for s, up in ((6.3, 1), (9.4, 1), (5.6, -1), (9.8, -1)):
        yy = float(A_top(s)) - 0.02 if up > 0 else float(A_bot(s)) + 0.02
        m.plate([(X(s), yy, -0.008), (X(s + 0.34), yy, -0.008), (X(s + 0.3), yy + 0.24 * up, -0.008), (X(s + 0.14), yy + 0.24 * up, -0.008)], (0, 0, 0.016))
    # the lights: the beacons on the back and under the belly, the tail's white one
    m.use(mat("lamp_red", 0xB5302A, 0.3, emit=1.5))
    m.ball((X(11.3), float(A_top(11.3)) - 0.01, 0), 0.07, 0.05, 0.06, 8)
    m.ball((X(6.6), float(A_bot(6.6)) + 0.01, 0), 0.07, 0.05, 0.06, 8)
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(END), HB + 0.9, 0), 0.04, 0.05, 0.04, 8)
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
        words["number"] = letters(body, out, sgn, 0, NUMBER, 3, 5.75, HB - 0.2, 0.42, na=3, nb=3)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 9, 14.05, HB + 0.74, 0.22)
        words["ship"] = letters(body, out, sgn, 2, SHIP, 10, 14.1, HB + 0.5, 0.14)
    words_obj("names", out, m, words)
    pose(was)


# ---------------------------------------------------------------- the paint
FRAMES = [1.05, 1.98, 2.62, 4.6, 5.54, 6.9, 8.2, 9.5, 10.8, 12.1, 13.4, 14.7, 16.0, 17.3, 18.6, 19.9, 20.9]
RIBS = [1.6, 2.6, 3.6, 4.8, 5.6, ZF, 7.0, 8.4, 9.6, ZT]
GRAY, WHITE, BLACK, METAL = 0xA4A8A0, 0xE6E6E0, 0x1E1F21, 0x6E6C67
# the squadron's own colors, on the fin
FIRST, SECOND = 0x4A2F6B, 0xE0B62A


def draw_lines(ln):
    ua = lambda z, u: wing_le(z) + u * wing_c(z)
    for s in FRAMES:
        pl(ln, t_top, [(s, 0), (s, float(A_hw(s)) + 0.02)], 1.15, 0.85)
        pl(ln, t_bot, [(s, 0), (s, float(A_hw(s)) + 0.02)], 1.15, 0.85)
        pl(ln, t_side, [(s, float(A_bot(s)) - 0.02), (s, float(A_top(s)) + 0.02)], 1.15, 0.85)
    # the wing from above and from below: the spars, the ribs, the joint the outer panel folds at, the spoilers
    joint = [(wing_le(ZH), ZH), (ua(ZJ, U_F), ZJ), (wing_te(ZJ), ZJ)]
    for tr, k in ((t_top, 1.0), (t_under, 0.6)):
        for u in (U_S, U_F):
            pl(ln, tr, [(ua(z, u), z) for z in (1.05, ZT)], 1.2 * k, 0.85)
        for z in RIBS:
            pl(ln, tr, [(wing_le(z), z), (wing_te(z), z)], 1.1 * k, 0.65)
        pl(ln, tr, joint, 1.7 * k, 0.95)
        q = [(ua(z, u), z) for z, u in ((2.0, 0.62), (6.0, 0.62), (6.0, U_F), (2.0, U_F))]
        pl(ln, tr, q + q[:1], 1.1 * k, 0.7)
        # the tailplane: the elevator's hinge, the ribs
        pl(ln, tr, [(19.23, 0.2), (21.62, 3.62)], 1.3 * k, 0.9)
        for z in (1.0, 2.0, 3.0):
            pl(ln, tr, [(17.23 + 0.972 * z, z), (19.9 + 0.58 * z, z)], 1.1 * k, 0.6)
    # from above: the hatch over the cabin, the doors on the back
    box(ln, t_top, 5.6, 6.5, 0.0, 0.35)
    box(ln, t_top, 12.4, 13.6, 0.0, 0.4)
    # from below: the bomb bay's doors, the hatch the crew climbs in by, the nose wheel's well
    box(ln, t_bot, 7.1, 11.9, 0.0, 0.78, 1.3, 0.9)
    pl(ln, t_bot, [(7.1, 0.02), (11.9, 0.02)], 1.2, 0.8)
    box(ln, t_bot, 2.5, 3.95, 0.0, 0.3, 1.2, 0.9)
    box(ln, t_bot, 4.5, 5.6, 0.0, 0.36)
    # from the side: stringers, the main wheels' wells, doors, the pods' cowls
    for dy in (-0.55, 0.6):
        pl(ln, t_side, [(s, float(A_wl(s)) + dy) for s in np.arange(1.2, 20.0, 0.5)], 1.1, 0.55)
    box(ln, t_side, 11.72, 13.75, HB - 0.86, HB + 0.33, 1.3, 0.9)
    box(ln, t_side, 5.7, 6.4, HB - 0.3, HB + 0.7)
    for s in (7.3, 8.5, 10.3):
        pl(ln, t_side, [(s, HB - 1.05), (s, HB + 0.4)], 1.0, 0.5)
    # the fin: where it folds, its ribs, the rudder with the part of it under the fold
    pl(ln, t_side, [(float(FIN_LE(FOLD_F)), HB + FOLD_F), (float(FIN_TE(FOLD_F)), HB + FOLD_F)], 1.6, 0.95)
    for h in (3.4, 4.1, 4.8, 5.4):
        pl(ln, t_side, [(float(FIN_LE(h)), HB + h), (float(FIN_TE(h)), HB + h)], 1.1, 0.6)
    pl(ln, t_side, [(rud_s(h), HB + h) for h in (1.5, FOLD_F)], 1.3, 0.9)


def build_paint():
    sk = skin_begin(47, GRAY, draw_lines)
    quad = lambda s0, s1, a0, a1: [(s0, a0), (s1, a0), (s1, a1), (s0, a1)]
    ua = lambda z, u: wing_le(z) + u * wing_c(z)
    # gray over white: all that looks down, and the sides below a line that rises aft
    skin_mark(sk, t_bot, quad(0, 22.3, 0, BELLY + 0.05), WHITE)
    skin_mark(sk, t_under, quad(6.0, 16.85, 1.0, SPAN + 0.1), WHITE)
    skin_mark(sk, t_under, quad(16.95, 22.2, 0.0, 4.0), WHITE)
    skin_mark(sk, t_side, [(0.0, HB - 1.3), (22.2, HB - 1.3), (22.2, HB + 0.95), (20.9, HB + 0.6), (17.0, HB + 0.2), (1.0, HB - 0.02), (0.0, HB - 0.02)], WHITE)
    # white too: the flaps and the ailerons from above, the elevators, the rudder
    skin_mark(sk, t_top, [(ua(z, U_F + 0.004), z) for z in (ZA, ZT)] + [(wing_te(z) + 0.03, z) for z in (ZT, ZA)], WHITE)
    skin_mark(sk, t_top, [(19.23, 0.2), (21.62, 3.62), (22.2, 3.62), (20.1, 0.2)], WHITE)
    hs = [RUD[0] + (RUD[1] - RUD[0]) * i / 6 for i in range(7)]
    skin_mark(sk, t_side, [(rud_s(h), HB + h) for h in hs] + [(float(FIN_TE(h)) + 0.03, HB + h) for h in hs[::-1]], WHITE)
    # the radome, black as it was then, and the panel that keeps the glare off the windscreen
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, quad(0, 1.05, 0, 0.6), BLACK, 1.0, 0.42)
    skin_mark(sk, t_side, quad(0, 1.05, HB - 0.8, HB + 0.95), BLACK, 1.0, 0.42)
    skin_mark(sk, t_top, [(1.05, 0), (1.05, 0.24), (1.98, 0.34), (1.98, 0)], 0x2B3035, 0.95, 0.85)
    # soot behind the engines, under the wing
    skin_mark(sk, t_under, quad(11.6, 13.3, POD_Z - 0.5, POD_Z + 0.5), METAL, 0.5, 0.5)
    # the squadron's colors: the fin's cap, and a line under it
    for h0, h1, c in ((5.3, 5.86, FIRST), (5.16, 5.27, SECOND)):
        skin_mark(sk, t_side, [(float(FIN_LE(h0)) - 0.05, HB + h0), (float(FIN_TE(h0)) + 0.05, HB + h0), (22.0, HB + h1), (float(FIN_LE(min(h1, 5.8))) - 0.4, HB + h1)], c)
    # our own mark: on the wings from above, on the body ahead of the names
    skin_emblem(sk, t_top, ua(8.9, 0.45), 8.9, 0.62, 0x23324A)
    skin_emblem(sk, t_side, 13.4, HB + 0.62, 0.27, 0x23324A)
    # where they walk, on the wing's roots
    skin_mark(sk, t_top, [(ua(1.2, 0.2), 1.2), (ua(1.2, 0.7), 1.2), (ua(2.2, 0.7), 2.2), (ua(2.2, 0.2), 2.2)], 0x6F736F, 0.85, 0.85)
    return skin_end(sk)


# ---------------------------------------------------------------- as it stands on deck
def build_stance():
    """Turn the whole aircraft nose up about the main wheels' axle: every part's points, its pivot and its
    axis, once; then move it along, so that the middle of its length as it stands is at x = 0 again."""
    t = THETA * DEG
    c, sn = math.cos(t), math.sin(t)
    x0, y0 = X(MAIN[0]), R_MAIN
    was = POSED
    pose("rest")
    obs = [ob for ob in coll(COLL).objects if not ob.get("stood")]
    if not obs:
        return
    # where its ends come to: every point of every part, turned
    xs = []
    for ob in obs:
        if ob.type == "MESH":
            p = ob["pivot"]
            xs += [x0 + (p[0] + v.co.x - x0) * c - (p[1] + v.co.z - y0) * sn for v in ob.data.vertices[:: max(1, len(ob.data.vertices) // 4000)]]
    shift = -(min(xs) + max(xs)) / 2
    turn = lambda p: (shift + x0 + (p[0] - x0) * c - (p[1] - y0) * sn, y0 + (p[0] - x0) * sn + (p[1] - y0) * c, p[2])
    rot = lambda v: (v[0] * c - v[1] * sn, v[0] * sn + v[1] * c, v[2])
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
