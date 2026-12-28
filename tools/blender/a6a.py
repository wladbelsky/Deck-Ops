"""The A-6A Intruder, the all-weather attack aircraft of the 1960s: two seats side by side behind a great round
nose, an engine low on either side of the body with its intake under the cockpit and its nozzle under the wing,
a slender tail, and a long wing set at mid height that folds up and inward over the body.

16.69 m long, 16.15 m across the wings (7.72 folded), 4.93 m to the fin's tip; the middle of its length at
x = 0, the wheels on y = 0. Stations run aft of the nose. Runs after fa18e_cockpit.py, for the glass, the
seats and the two who sit in them.

Parts: `wingL`/`wingR` — the outer panels from 3.86 m out, folding up and inward — each with `slat2`, `flap2`
and the two halves of the brake at its tip (`brakeUp`, `brakeDn`: they open like a clam); `slatL/R` and
`flapL/R` on the inner wing; no ailerons — it rolled by spoilers. `stabL/R` turn whole, `rud` on the fin;
`canopy` slides aft (a pose gives meters); `pilot` on the port seat, `bn` beside him; `noseGear` with the
launch bar `bar` — this was the first aircraft launched by its nose wheel —, `gearL/R`, `hook`; `pylons`;
`names`. Hard points: `inL/R` and `outL/R` under the inner wing, `center` under the body.

One set of scripts makes two aircraft. `VARIANT` says which — ea6a.py sets it before this file runs: "A" the
A-6A, "E" the EA-6A, the same aircraft sent to jam radars: a long pod of receivers on the fin's top (it is
16.9 m long with it), pods of its own trade under the wings, another squadron."""

VARIANT = globals().get("VARIANT", "A")
EW = VARIANT == "E"
COLL = "ea6a" if EW else "a6a"
L = 16.9 if EW else 16.69
STAGES = ["body", "wings", "tail", "cockpit", "gear", "stores", "bits", "finish", "marks", "paint"]
# our own: no real unit's and no real ship's
SQUADRON, NUMBER, SHIP = ("WRYNECKS", "613", "HALVARD") if EW else ("BITTERNS", "504", "HALVARD")
# half the span, where the outer panel begins, where the body's side is, how much of the tip is the brake
SPAN, FOLD, SIDE, BRAKE = 8.075, 3.86, 0.86, 1.0
# the wing's plane, and the shares of the chord: the slat's, the flap's
Y_W, U_SLAT, U_FLAP = 2.35, 0.14, 0.72
# the engines' trunks: from the intake's lip to the nozzle
LIP, T_END, END = 2.75, 9.0, 16.66
# the intake's mouth leans back: its foot is this many degrees ahead of its top
RAKE = 20.0
# the main wheels: the station, half the track; where the leg is held; the way it folds — forward and in
MAIN = (7.35, 1.66)
LEG = (7.05, 1.55, 1.18)
STOWED = (1.0, 0.03, -0.24)


def turn_to(a, b):
    """The axis and the angle that turn the direction a into b."""
    n = vcross(a, b)
    return vunit(n), math.degrees(math.atan2(vlen(n), vdot(a, b)))


# a main leg, from its top down to the wheel's hub, and the turn that lays it forward into the body
GEAR_AXIS, GEAR_TURN = turn_to((LEG[0] - MAIN[0], 0.455 - LEG[1], MAIN[1] - LEG[2]), STOWED)
NOSE_S = 2.1
# it stands nose high on deck. Everything below is written with the body level, its belly 0.95 m up; the last
# step of the build leans it about the main wheels (`tilt`) — so the nose wheels are made that much lower
TILT = 0.035
DROP = TILT * (MAIN[0] - NOSE_S)


def lean(s, y):
    """A height of the level body at a station, as it stands on deck."""
    return y + TILT * (MAIN[0] - s)


# the atlas: the wing is too long for 110 px a meter, and the pod on the EA-6A's fin stands over 5 m
KX = 92.0
KY, Y_TOP = 98.0, 5.35
POSES = {
    "parked": {"wing": 118},
    "spread": {},
    "launch": {"flap": 30, "flap2": 30, "slat": 25, "slat2": 25, "stab": -10, "bar": 20},
    "landing": {"flap": 40, "flap2": 40, "slat": 27, "slat2": 27, "stab": -8, "hook": 40, "brakeUp": -55, "brakeDn": 55},
    "flight": {"gear": round(GEAR_TURN), "noseGear": -95},
    "open": {"wing": 118, "canopy": 1.3},
    "rest": {},
}
HIDDEN = {"flight": ("noseGear", "bar", "gearL", "gearR")}
GHOSTS = ("canopy", "names")
# the brake's leaves lie shut on each other when the shadows are baked: their insides would be black
UNSHADED = ("brakeUpL", "brakeUpR", "brakeDnL", "brakeDnR")
SHOW = ("pilot", "bn", "canopy", "pylons")
LOADOUTS = {
    "strike": {"in": "bombs3", "out": "bombs3", "center": "tank370"},
    "heavy": {"in": "bombs3", "out": "bombs3", "center": "bombs3"},
    "ferry": {"in": "tank370", "out": "tank370", "center": "tank370"},
    "clean": {},
}
if EW:
    LOADOUTS = {
        "jamming": {"in": "jampod", "out": "jampod", "center": "tank370"},
        "escort": {"in": "jampod", "out": "tank370", "center": "jampod"},
        "clean": {},
    }
# its stores are the 1960s' own (ordnance60.py)
EXTRA = {"armory": "ordnance60"}

# ---- the body, measured off drawings of the real aircraft (the user's, 2026-12-28) and laid over them in every
# view: the radome is an egg 1.7 m long whose point is below its middle; from there to the wing the body is
# wide above and a keel below (`F_nd`), with an engine's trunk leaning against the keel at either side; the body's
# edge under the glass (`F_top`) sinks from the windscreen's foot to station 2.8 and rises aft of it, so the
# glass is low; behind the glass it climbs into the back, which stays high to the fin; the underside rises
# to the tail
F_wl = C([[0, 1.74], [0.25, 1.8], [0.85, 2.0], [1.72, 2.0], [2.4, 2.1], [3.0, 2.3], [5, 2.3], [9, 2.15], [10, 2.22], [12, 2.33], [14.5, 2.45], [16.69, 2.56]])
F_top = C([[0, 1.77], [0.08, 1.96], [0.16, 2.02], [0.25, 2.1], [0.33, 2.18], [0.57, 2.37], [0.85, 2.53], [1.07, 2.59], [1.39, 2.65], [1.72, 2.705], [2.0, 2.655], [2.4, 2.565], [2.8, 2.47], [3.0, 2.5], [3.5, 2.73], [4.0, 2.95], [4.6, 3.2], [5.2, 3.4], [5.77, 3.44], [6.42, 3.33], [7.08, 3.19], [7.73, 3.11], [8.39, 3.08], [9.04, 3.05], [10, 3.03], [11, 3.0], [12, 2.98], [13, 2.95], [14.5, 2.88], [15.6, 2.78], [16.69, 2.68]])
F_bot = C([[0, 1.71], [0.08, 1.5], [0.16, 1.41], [0.25, 1.36], [0.33, 1.31], [0.57, 1.2], [0.85, 1.11], [1.07, 1.06], [1.39, 1.03], [1.72, 1.02], [7.0, 1.02], [7.5, 1.04], [8.06, 1.14], [8.72, 1.33], [9.04, 1.39], [9.7, 1.44], [10.36, 1.5], [11.67, 1.63], [12.32, 1.72], [12.98, 1.8], [13.96, 1.93], [14.62, 2.04], [15.6, 2.15], [16.26, 2.3], [16.69, 2.45]])
F_hw = C([[0, 0.03], [0.08, 0.2], [0.16, 0.29], [0.25, 0.34], [0.41, 0.42], [0.57, 0.48], [0.74, 0.56], [0.9, 0.61], [1.07, 0.67], [1.31, 0.72], [1.56, 0.78], [1.72, 0.81], [2.3, 0.88], [2.6, 0.92], [5, 0.92], [8, 0.88], [9.3, 0.8], [10, 0.78], [11, 0.7], [12, 0.6], [12.65, 0.52], [13.5, 0.42], [14.6, 0.3], [15.9, 0.14], [16.69, 0.05]])
# how square the body's shoulders are: a box under the glass, so that it stands on the body's edges
F_nu = C([[0, 2.1], [1.2, 2.3], [1.9, 5.0], [2.5, 8.0], [4.1, 8.0], [5.0, 3.2], [5.8, 2.4], [16.69, 2.3]])
# and how full it is below its widest: an egg at the radome, a keel from the windscreen to the wing's trailing
# edge, a half oval aft of the nozzles. Just ahead of an intake the keel's side is nearly flat — the body is
# scalloped there —, so that the whole lip stands clear of it: fuller, the lip's inboard side was 8 cm inside
# the nose (the user: "the intakes clip into the nose")
F_nd = C([[0, 2.0], [0.85, 1.8], [1.72, 1.55], [2.15, 1.22], [2.4, 1.12], [3.0, 1.12], [3.5, 1.5], [7.0, 1.5], [8.0, 1.9], [9.0, 2.3], [16.69, 2.3]])
# the engines' trunks: at the lip an oval 1.2 m long that leans 30 degrees against the keel, its foot under
# the keel; half a meter further aft a round lobe that hangs a little below the keel; under the wing its
# underside rises to the nozzle
T_cy = C([[LIP, 1.49], [3.1, 1.56], [3.5, 1.62], [4.5, 1.6], [6.0, 1.6], [7.0, 1.63], [8.0, 1.7], [T_END, 1.76]])
T_cz = C([[LIP, 0.86], [3.1, 0.77], [3.5, 0.68], [4.5, 0.66], [6.0, 0.66], [7.0, 0.68], [8.0, 0.78], [T_END, 0.86]])
T_a = C([[LIP, 0.27], [3.1, 0.42], [3.5, 0.55], [4.5, 0.58], [6.0, 0.58], [7.0, 0.55], [8.0, 0.42], [T_END, 0.33]])
T_b = C([[LIP, 0.6], [3.1, 0.68], [3.5, 0.72], [4.5, 0.74], [6.0, 0.74], [7.0, 0.7], [8.0, 0.52], [T_END, 0.36]])
T_n = C([[LIP, 2.0], [3.5, 2.3], [T_END, 2.3]])
T_lean = C([[LIP, 30], [3.1, 22], [3.5, 12], [4.5, 4], [5.5, 0], [T_END, 0]])


def f_prims(s, trunks=False):
    wl = float(F_wl(s))
    pr = [(wl, 0.0, float(F_hw(s)), float(F_top(s)) - wl, wl - float(F_bot(s)), float(F_nu(s)), float(F_nd(s)))]
    if trunks:
        pr.append((float(T_cy(s)), float(T_cz(s)), float(T_a(s)), float(T_b(s)), float(T_b(s)), float(T_n(s)), float(T_n(s)), float(T_lean(s))))
    return pr


def body_hw(s):
    """Half the breadth of all of it at a station, the trunks too."""
    if not LIP <= s <= T_END:
        return float(F_hw(s))
    t = float(T_lean(s)) * DEG
    return max(float(F_hw(s)), float(T_cz(s)) + math.hypot(float(T_b(s)) * math.sin(t), float(T_a(s)) * math.cos(t)))


# ---- the glass, as wide as the body and 0.9 m high at the most, and the fairing that carries its line aft
# into the back. `TOPLINE` is the height of both; the glass's own height is what is left of it over the sill
CAN_hw = C([[1.72, 0.12], [2.0, 0.52], [2.5, 0.8], [3.0, 0.87], [4.1, 0.87], [4.6, 0.72], [5.2, 0.48], [5.8, 0.25]])
TOPLINE = C([[1.72, 2.72], [2.0, 2.93], [2.49, 3.33], [2.81, 3.46], [3.47, 3.57], [3.8, 3.6], [4.13, 3.63], [4.45, 3.63], [4.78, 3.6], [5.11, 3.55], [5.77, 3.44], [6.42, 3.33], [7.08, 3.19], [7.73, 3.11], [8.39, 3.08], [9.04, 3.05], [9.6, 3.035]])
WS, C1, FAIR = (1.76, 2.62), (2.64, 4.08), 5.8
# where the pilot sits, to port; the other sits to starboard, a little aft and lower
SEAT, SEAT_Z = 3.3, 0.38
SEAT0, SEAT_E = 5.85, 0.05


def CAN_h(s):
    return max(0.012, float(TOPLINE(s)) - CAN_sill(s))


def CAN_sill(s):
    """The height at which the body is as wide as the glass: the glass stands on it."""
    wl, a, n = float(F_wl(s)), float(F_hw(s)), float(F_nu(s))
    k = min(0.98, float(CAN_hw(s)) / a)
    return wl + (float(F_top(s)) - wl) * (1 - k**n) ** (1 / n) - 0.015


# ---- the wing
# inboard of this the leading edge runs forward to the body: so many meters of station a meter
GLOVE, GLOVE_K = 2.1, 1.41


def wing_le(z):
    return 3.76 + 0.529 * z


def wing_c(z):
    return 4.78 - 3.27 * z / SPAN


def wing_te(z):
    return wing_le(z) + wing_c(z)


def wst(z):
    return dict(le=(X(wing_le(z)), Y_W, z), chord=wing_c(z), t=0.085 - 0.025 * z / SPAN, up=UP)


def under(z, s):
    """The height of the wing's lower skin at z, station s."""
    st = wst(z)
    return onchord(st, (s - wing_le(z)) / st["chord"], -1)[1]


def tst(k):
    """The tailplane's section, k from its root (0) to its tip (1)."""
    return dict(le=(X(12.85 + 1.85 * k), 2.5, 0.3 + 2.9 * k), chord=2.82 - 1.82 * k, t=0.05, up=UP)


FIN_Y, FIN_H = 2.95, 2.29


def fle(y):
    """The station of the fin's leading edge at a height."""
    return 12.78 + (y - FIN_Y) * 0.963


def fte(y):
    """Its trailing edge: nearly upright, the top a little forward."""
    return 16.6 - (y - FIN_Y) * 0.136


def fst(h):
    return dict(le=(X(fle(FIN_Y + h)), FIN_Y + h, 0), chord=fte(FIN_Y + h) - fle(FIN_Y + h), t=0.05, up=(0, 0, 1))


# the pylons under the inner wing: meters out, the stations each runs between, how deep, the hard point's station
PYLONS = {"in": (2.5, 5.6, 8.0, 0.3, 6.6), "out": (3.45, 6.0, 8.3, 0.3, 6.95)}
CENTER = 6.2

# ---------------------------------------------------------------- the body
FRONT = [0.015, 0.04, 0.08, 0.14, 0.22, 0.33, 0.48, 0.66, 0.88, 1.12, 1.4, 1.72, 2.05, 2.4, LIP]
MIDDLE = [LIP, 2.92, 3.12, 3.4, 3.8, 4.3, 4.9, 5.6, 6.4, 7.1, 7.7, 8.3, T_END]
AFT = [T_END, 9.5, 10.1, 10.8, 11.6, 12.4, 13.2, 14.0, 14.8, 15.5, 16.2, END]


def build_body():
    clear()
    P = mat("paint", 0xA4A8A0, 0.5, vcol=True)
    mat("dark", 0x101214, 0.8)
    mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    mat("gear", 0xE2E2DC, 0.35)
    mat("trim", 0x15171A, 0.6)
    m = Mesh()
    m.use(P)
    wl = lambda s: float(F_wl(s))
    m.loft(hull(FRONT, f_prims, wl, 20, 16))
    m.loft(hull(MIDDLE, lambda s: f_prims(s, True), wl, 22, 26))
    m.loft(hull(AFT, f_prims, wl, 18, 14))

    def side(sgn, _):
        # the intake: a tall oval that leans against the nose's keel, its top outboard, and leans back — its foot
        # ahead of its top; a thick lip round its dark mouth
        cy, cz, a, b = float(T_cy(LIP)), float(T_cz(LIP)), float(T_a(LIP)), float(T_b(LIP))
        c, sn, rk = math.cos(float(T_lean(LIP)) * DEG), math.sin(float(T_lean(LIP)) * DEG), math.tan(RAKE * DEG)

        def oval(d, k, rake=1.0):
            out = []
            for t in ang(24):
                u, v = k * b * math.sin(t), k * a * math.cos(t)
                out.append((X(LIP + d) + rake * (b - u) * rk, cy + u * c - v * sn, cz + u * sn + v * c))
            return out

        m.use(P)
        # it begins on the trunk's own first frame, a hair wider than that: begun 5 cm inside the trunk, the
        # two skins lay nearly in one another and showed a ragged seam
        m.loft([oval(0.004, 1.012, 0.0), oval(0.0, 1.012), oval(-0.13, 0.985), oval(-0.16, 0.93), oval(-0.15, 0.86), oval(-0.04, 0.82)], capA=False, capB=False)
        m.use(mat("dark"))
        m.plate(oval(-0.05, 0.84), (-0.01, 0, 0))
        # the nozzle, under the wing's trailing edge
        c = (X(T_END - 0.04), float(T_cy(T_END)), float(T_cz(T_END)))
        m.use(mat("nozzle", 0x4A4743, 0.45, metal=0.8))
        m.spin(c, (-1, 0, 0), [(0, 0.33), (0.3, 0.3), (0.29, 0.26), (0.03, 0.29)], 14, capA=False, capB=False)
        m.use(mat("dark"))
        m.spin((c[0] - 0.06, c[1], c[2]), (-1, 0, 0), [(0, 0.28), (0.01, 0.28)], 12)

    m.mirror(side)
    m.obj("body")


# ---------------------------------------------------------------- the wing
def build_wings():
    clear(["body.wing", "wing", "slat", "flap", "brake"])
    P = mat("paint")
    A, S0, F0, B = wst(0), wst(GLOVE + 0.02), wst(SIDE + 0.03), wst(FOLD - 0.012)
    Co, D = wst(FOLD + 0.012), wst(SPAN)
    S1, E0, E1 = wst(SPAN - 0.2), wst(SPAN - BRAKE - 0.012), wst(SPAN - BRAKE + 0.012)
    m = Mesh()
    m.use(P)

    def half(sgn, side):
        panel(m, [A, B], U_SLAT, U_FLAP)
        panel(m, [A, wst(GLOVE + 0.008)], 0, U_SLAT)
        panel(m, [A, wst(SIDE + 0.018)], U_FLAP, 1, 5)
        # the root's leading edge runs forward to the body over the engine's trunk
        rings = []
        for z in (0.8, 1.05, 1.3, 1.6, 1.85, GLOVE - 0.02):
            st = wst(z)
            le, up, dn = onchord(st, 0), onchord(st, 0.2, 1), onchord(st, 0.2, -1)
            x0 = X(wing_le(GLOVE) - GLOVE_K * (GLOVE - z))
            at = lambda q, f: (x0 + (q[0] - x0) * f, le[1] + (q[1] - le[1]) * math.sqrt(f), z)
            rings.append([at(up, 1), at(up, 0.6), at(up, 0.25), at(up, 0.06), (x0, le[1], z), at(dn, 0.06), at(dn, 0.25), at(dn, 0.6), at(dn, 1)])
        m.loft(rings, capA=False, capB=False, closed=False)

    m.mirror(half)
    m.obj("body.wing")
    for sgn, side in SIDES:
        sided("slat" + side, sgn, lambda m: (m.use(P), panel(m, [S0, B], 0, U_SLAT - 0.005)), onchord(S0, U_SLAT), vmul(hinge(S0, B, U_SLAT), -1))
        sided("flap" + side, sgn, lambda m: (m.use(P), panel(m, [F0, B], U_FLAP + 0.01, 1, 5, True)), onchord(F0, U_FLAP + 0.01), hinge(F0, B, U_FLAP + 0.01))

        def outer(m):
            m.use(P)
            panel(m, [Co, D], U_SLAT, U_FLAP)
            panel(m, [S1, D], 0, U_SLAT)
            m.use(mat("lamp_green" if sgn > 0 else "lamp_red", 0x1F9A4F if sgn > 0 else 0xB5302A, 0.3, emit=1.5))
            m.box(vadd(onchord(D, 0.3), (0, 0, 0.01)), 0.08, 0.025, 0.01)

        w = sided("wing" + side, sgn, outer, (X(wing_le(FOLD) + 0.45 * wing_c(FOLD)), Y_W + 0.09, FOLD), (-1, 0, 0))
        sided("slat2" + side, sgn, lambda m: (m.use(P), panel(m, [Co, S1], 0, U_SLAT - 0.005)), onchord(Co, U_SLAT), vmul(hinge(Co, S1, U_SLAT), -1), w)
        sided("flap2" + side, sgn, lambda m: (m.use(P), panel(m, [Co, E0], U_FLAP + 0.01, 1, 5, True)), onchord(Co, U_FLAP + 0.01), hinge(Co, E0, U_FLAP + 0.01), w)
        # the brake at the tip: the wing's trailing third there, split along the chord line
        for name, h in (("brakeUp", 1), ("brakeDn", -1)):

            def leaf(m, h=h):
                m.use(P)
                q = [onchord(E1, U_FLAP + 0.01, h), onchord(E1, 1, h), onchord(D, 1, h), onchord(D, U_FLAP + 0.01, h)]
                m.plate(q, (0, -0.018 * h, 0))

            sided(name + side, sgn, leaf, onchord(E1, U_FLAP + 0.01), hinge(E1, D, U_FLAP + 0.01), w)
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("slat", "slat2", "flap", "flap2"):
            bevel(ob)


# ---------------------------------------------------------------- the tail
def build_tail():
    clear(["body.fin", "stab", "rud"])
    P = mat("paint")
    for sgn, side in SIDES:
        R, T = tst(0), tst(1)
        sided("stab" + side, sgn, lambda m: (m.use(P), panel(m, [R, T], 0, 1, 9)), onchord(R, 0.5), (0, 0, 1))
    A, B, Cf, D = fst(-0.1), fst(0.25), fst(2.0), fst(FIN_H)
    m = Mesh()
    m.use(P)
    panel(m, [A, B, Cf, D], 0, 0.74)
    panel(m, [A, B], 0.74, 1, 4)
    panel(m, [Cf, D], 0.74, 1, 4)
    m.obj("body.fin")
    B2, C2 = fst(0.265), fst(1.985)
    m = Mesh()
    m.use(P)
    panel(m, [B2, C2], 0.75, 1, 5, True)
    m.obj("rud", onchord(B2, 0.75), hinge(B2, C2, 0.75))
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("rud", "stab"):
            bevel(ob)


# ---------------------------------------------------------------- the cockpit
def build_cockpit():
    clear(["body.cockpit", "body.windscreen", "canopy", "pilot", "bn"])
    P = mat("paint")
    trim = mat("trim")
    mat("seat", 0x2A2D2F, 0.8)
    m = Mesh()
    glass(m, WS[0], WS[1])
    bow(m, WS[1] - 0.07, WS[1] + 0.005)
    bow(m, WS[0], WS[0] + 0.1)
    # the back behind the glass begins inside the last frame's thickness and is closed there by a wall
    m.use(P)
    s0 = C1[1] - 0.03
    ss = [s0 + (FAIR - s0) * i / 14 for i in range(15)]
    m.loft([can_arc(s, 0.985, 14) for s in ss], capA=False, capB=False, closed=False)
    m.plate(can_arc(s0, 0.98, 14), (-0.02, 0, 0))
    m.obj("body.windscreen")

    a, b = C1
    m = Mesh()
    glass(m, a + 0.06, b - 0.06)
    bow(m, a, a + 0.07)
    bow(m, b - 0.07, b)
    # the frame along the middle of the glass, and the rails it slides on
    for sgn in (1, -1):
        rings = []
        for s in [a + (b - a) * i / 8 for i in range(9)]:
            arc = can_arc(s, 1.012, 16)
            p, q = arc[8], arc[8 + sgn]
            rings.append([(p[0], p[1] - 0.012, p[2]), (p[0], p[1] + 0.012, p[2]), (q[0], q[1] + 0.012, q[2] * 0.3), (q[0], q[1] - 0.012, q[2] * 0.3)][::sgn])
        m.use(P)
        m.loft(rings)
        rings = []
        for s in [a + (b - a) * i / 6 for i in range(7)]:
            y, z = CAN_sill(s), float(CAN_hw(s))
            rings.append([(X(s), y - 0.02, z - 0.02), (X(s), y + 0.06, z - 0.03), (X(s), y + 0.06, z + 0.012), (X(s), y - 0.02, z + 0.018)])
        m.loft([[PZ(p, sgn) for p in (r if sgn > 0 else r[::-1])] for r in rings])
    can = m.obj("canopy", (X(b), CAN_sill(b), 0), (-1, 0, 0))
    # it slides aft over the back: a pose gives it meters
    can["axis"] = [-1.0, 0.0, 0.0]
    can["slide"] = True

    # what is under the glass, fixed: a dark deck, the two seats, the hood over the panels
    m = Mesh()
    m.use(mat("cockpit", 0x1B1D1F, 0.85))
    ss = [2.1 + (4.02 - 2.1) * i / 10 for i in range(11)]
    m.loft([[(X(s), float(F_top(s)) + 0.012, -float(CAN_hw(s)) + 0.09), (X(s), float(F_top(s)) + 0.012, float(CAN_hw(s)) - 0.09)] for s in ss], capA=False, capB=False, closed=False)
    for z, d, e in ((-SEAT_Z, 0, 0), (SEAT_Z, 0.12, -0.05)):
        v0 = len(m.v)
        seat_at(m, SEAT + d - SEAT0, SEAT_E + e)
        m.move((0, 0, z), v0)
    y = float(F_top(SEAT - 0.8))
    m.use(trim)
    prof(m, [(SEAT - 1.1, y + 0.02), (SEAT - 0.66, y + 0.24), (SEAT - 0.6, y + 0.2), (SEAT - 1.04, y)], 0.66)
    m.obj("body.cockpit", sharp=25)
    for name, z, d, e in (("pilot", -SEAT_Z, 0, 0), ("bn", SEAT_Z, 0.12, -0.05)):
        m = Mesh()
        crewman(m, SEAT + d - SEAT0, True, SEAT_E + e)
        m.move((0, 0, z))
        m.obj(name)


# ---------------------------------------------------------------- the undercarriage and the hook
def build_gear():
    clear(["gear", "noseGear", "bar", "hook"])
    W, ST, TR = mat("gear"), mat("steel"), mat("trim")
    top = (X(LEG[0]), LEG[1], LEG[2])
    hub = (X(MAIN[0]), 0.455, MAIN[1])
    axis = GEAR_AXIS

    def leg(m):
        knee = (X(MAIN[0]), 0.5, MAIN[1] - 0.2)
        m.use(W)
        m.tube(top, vmix(top, knee, 0.6), 0.085, 0.075, 10)
        m.tube((X(LEG[0] - 0.55), LEG[1] + 0.02, LEG[2] - 0.05), vmix(top, knee, 0.5), 0.035, 0.035, 8)
        m.use(ST)
        m.tube(vmix(top, knee, 0.55), knee, 0.055, 0.055, 8)
        m.tube(knee, hub, 0.05, 0.05, 8)
        wheel(m, hub, 0.455, 0.27, 20)

    for sgn, side in SIDES:
        sided("gear" + side, sgn, leg, top, axis)

    m = Mesh()
    y0 = float(F_bot(NOSE_S)) + 0.06
    m.use(W)
    g = -DROP
    m.tube((X(NOSE_S), y0, 0), (X(NOSE_S), 0.52 + g, 0), 0.07, 0.06, 10)
    m.tube((X(NOSE_S + 0.5), y0, 0), (X(NOSE_S + 0.02), 0.62 + g, 0), 0.03, 0.03, 8)
    m.use(ST)
    m.tube((X(NOSE_S), 0.54 + g, 0), (X(NOSE_S), 0.26 + g, 0), 0.045, 0.045, 8)
    m.tube((X(NOSE_S), 0.26 + g, -0.17), (X(NOSE_S), 0.26 + g, 0.17), 0.03, 0.03, 8)
    for z in (-0.16, 0.16):
        wheel(m, (X(NOSE_S), 0.26 + g, z), 0.26, 0.11, 16)
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(NOSE_S - 0.09), 0.72 + g, 0), 0.05, 0.055, 0.055, 8)
    nose = m.obj("noseGear", (X(NOSE_S), y0, 0), (0, 0, 1))
    # the launch bar: lowered to the shuttle on the catapult
    m = Mesh()
    m.use(ST)
    m.tube((X(NOSE_S - 0.05), 0.5 + g, 0), (X(NOSE_S - 0.62), 0.43 + g, 0), 0.03, 0.025, 8)
    m.box((X(NOSE_S - 0.66), 0.43 + g, 0), 0.05, 0.03, 0.07)
    m.obj("bar", (X(NOSE_S - 0.05), 0.5 + g, 0), (0, 0, -1), nose)

    # the hook lies up under the tail
    m = Mesh()
    m.use(TR)
    a, b = (X(13.0), float(F_bot(13.0)) - 0.02, 0), (X(15.2), float(F_bot(15.2)) - 0.05, 0)
    m.tube(a, b, 0.045, 0.035, 8)
    m.use(ST)
    m.box((b[0] - 0.06, b[1] - 0.02, 0), 0.08, 0.04, 0.045)
    m.obj("hook", a, (0, 0, 1))


# ---------------------------------------------------------------- the pylons and the hard points
def build_stores():
    clear(["pylons", "in", "out", "center"])
    m = Mesh()
    m.use(mat("paint"))
    at = {}
    for k, (z, s0, s1, dep, sh) in PYLONS.items():
        y = min(under(z, s0 + 0.3), under(z, s1 - 0.3))
        at[k] = (X(sh), y - dep - 0.005, z)
        m.mirror(lambda sgn, side: m.loft([[(X(s), yy, z + w) for yy, w in ((y + 0.1, -t), (y + 0.1, t), (y - d, t * 0.7), (y - d, -t * 0.7))] for s, t, d in ((s0, 0.012, 0.03), (s0 + 0.5, 0.055, dep), (s1 - 0.5, 0.055, dep), (s1, 0.012, 0.05))]))
    yc = float(F_bot(CENTER))
    m.loft([[(X(s), yy, w) for yy, w in ((yc + 0.05, -t), (yc + 0.05, t), (yc - d, t * 0.7), (yc - d, -t * 0.7))] for s, t, d in ((CENTER - 1.0, 0.012, 0.02), (CENTER - 0.5, 0.06, 0.1), (CENTER + 0.6, 0.06, 0.1), (CENTER + 1.1, 0.012, 0.02))])
    m.obj("pylons")
    for sgn, side in SIDES:
        for k in PYLONS:
            hard(k + side, PZ(at[k], sgn))
    hard("center", (X(CENTER), yc - 0.105, 0))


# ---------------------------------------------------------------- the small things
def build_bits():
    clear(["body.bits"])
    m = Mesh()
    # the probe it is fueled through in the air: fixed, on the nose ahead of the glass
    m.use(mat("gear"))
    m.path([(X(1.68), float(F_top(1.68)) - 0.04, 0), (X(1.36), 3.08, 0), (X(1.02), 3.46, 0), (X(0.82), 3.55, 0), (X(0.5), 3.55, 0)], [0.065, 0.055, 0.045, 0.04, 0.038], 8)
    m.use(mat("steel"))
    m.tube((X(0.5), 3.55, 0), (X(0.32), 3.55, 0), 0.034, 0.05, 8)
    # the aerials on its back and under the body
    m.use(mat("trim"))
    for s, up in ((10.6, 1), (4.6, -1), (11.3, -1)) + (((3.2, -1), (11.4, 1)) if EW else ()):
        y = float(F_top(s)) - 0.02 if up > 0 else float(F_bot(s)) + 0.02
        m.plate([(X(s), y, -0.008), (X(s + 0.34), y, -0.008), (X(s + 0.3), y + 0.17 * up, -0.008), (X(s + 0.16), y + 0.17 * up, -0.008)], (0, 0, 0.016))
    # the fairing on the fin's leading edge, the lamps
    m.use(mat("paint"))
    m.ball((X(fle(FIN_Y + 1.5) + 0.05), FIN_Y + 1.5, 0), 0.3, 0.075, 0.06, 8)
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(fte(FIN_Y + FIN_H - 0.2)), FIN_Y + FIN_H - 0.2, 0), 0.04, 0.04, 0.04, 8)
    m.use(mat("lamp_red", 0xB5302A, 0.3, emit=1.5))
    m.ball((X(7.6), float(TOPLINE(7.6)) - 0.02, 0), 0.06, 0.05, 0.06, 8)
    if EW:
        # the receivers' pod on the fin's top: dark caps fore and aft
        y, r = FIN_Y + FIN_H + 0.02, 0.27
        a, b = fle(FIN_Y + FIN_H) - 0.55, L - 0.005
        m.use(mat("paint"))
        m.spin((X(a + 0.5), y, 0), (-1, 0, 0), [(0, r * 0.74), (0.35, r), (b - a - 1.2, r), (b - a - 1.0, r * 0.82)], 12, capA=False, capB=False)
        m.use(mat("trim"))
        m.spin((X(a), y, 0), (-1, 0, 0), [(0, 0.01), (0.08, r * 0.3), (0.28, r * 0.58), (0.5, r * 0.74)], 12, capB=False)
        m.spin((X(b - 0.5), y, 0), (-1, 0, 0), [(0, r * 0.82), (0.25, r * 0.6), (0.44, r * 0.3), (0.5, 0.01)], 12, capA=False)
    m.obj("body.bits")


def tilt():
    """Stand it as it stands on deck, nose high: lean everything about the main wheels. A shear — at two
    degrees it is a turn to within a millimeter — of every part, its pivot and its axis; once for each."""
    x0 = X(MAIN[0])
    obs = [ob for ob in coll(COLL).objects if not ob.get("leaned")]
    for ob in obs:
        p = list(ob["pivot"])
        own = any(abs(v) > 1e-9 for v in p)
        if ob.type == "MESH":
            # a part with no pivot of its own keeps its origin: its points carry all of the lean
            d = 0.0 if own else -x0
            for v in ob.data.vertices:
                v.co.z += TILT * (v.co.x + d)
            ob.data.update()
        if own:
            p[1] += TILT * (p[0] - x0)
            ob["pivot"] = p
        if "axis" in ob:
            a = ob["axis"]
            ob["axis"] = [float(v) for v in vunit((a[0], a[1] + TILT * a[0], a[2]))]
        ob["leaned"] = True
    for ob in obs:
        ob.location = to_b(vsub(ob["pivot"], ob.parent["pivot"] if ob.parent else (0, 0, 0)))


def build_finish():
    tilt()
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
        words["number"] = letters(body, out, sgn, 0, NUMBER, 3, 1.92, lean(2.4, 2.12), 0.26, na=2, nb=3)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 9, 5.0, lean(5.7, 2.9), 0.2)
        words["ship"] = letters(body, out, sgn, 2, SHIP, 10, 11.6, lean(12.2, 2.45), 0.13)
    words_obj("names", out, m, words)
    pose(was)


# ---------------------------------------------------------------- the paint
FRAMES = [1.75, 2.62, 3.3, 4.08, 5.2, 6.3, 7.4, 8.6, 9.8, 11.0, 12.2, 13.4, 14.6, 15.7]
RIBS = [SIDE, 2.5, 3.45, FOLD, 5.2, 6.4, SPAN - BRAKE]
GRAY, WHITE, BLACK, METAL, RADOME, HOLES = 0xA4A8A0, 0xE6E6E0, 0x1B1C1E, 0x6E6C67, 0x1E1F21, 0x5E625F
# the squadron's own colors, on the fin
FIRST, SECOND = (0x8A2230, 0xE6E6E0) if EW else (0x1F5D3A, 0xE2B93B)


def sd(pts):
    """Points of the side view, given on the level body, as it stands."""
    return [(s, lean(s, y)) for s, y in pts]


def draw_lines(ln):
    bx = lambda s0, s1, y0, y1, *a: box(ln, t_side, s0, s1, lean((s0 + s1) / 2, y0), lean((s0 + s1) / 2, y1), *a)
    for tr in (t_top, t_bot):
        for s in FRAMES:
            pl(ln, tr, [(s, 0), (s, body_hw(s) + 0.02)], 1.15, 0.8)
        for u in (U_SLAT, U_FLAP):
            pl(ln, tr, [(wing_le(z) + u * wing_c(z), z) for z in (SIDE, SPAN)], 1.2, 0.85)
        for z in RIBS:
            pl(ln, tr, [(wing_le(z), z), (wing_te(z), z)], 1.7 if z == FOLD else 1.1, 0.9 if z == FOLD else 0.6)
        # the spoilers it rolls by, ahead of the flaps
        for z0, z1 in ((1.6, 3.6), (4.1, 6.2)):
            q = [(wing_le(z) + u * wing_c(z), z) for z, u in ((z0, 0.58), (z1, 0.58), (z1, U_FLAP), (z0, U_FLAP))]
            pl(ln, tr, q + q[:1], 1.1, 0.7)
        for k in (0.3, 0.65):
            st = tst(k)
            pl(ln, tr, [(L / 2 - st["le"][0], st["le"][2]), (L / 2 - st["le"][0] + st["chord"], st["le"][2])], 1.1, 0.6)
    # from above: where the radome ends, the doors on the back
    box(ln, t_top, 4.6, 6.2, 0.0, 0.4)
    # from below: the wheels' wells, the doors under the engines, the brakes on the body's sides
    box(ln, t_bot, MAIN[0] - 1.5, MAIN[0] + 0.3, 0.75, 1.3, 1.3, 0.9)
    box(ln, t_bot, NOSE_S - 0.1, NOSE_S + 1.2, 0.0, 0.24, 1.2, 0.9)
    box(ln, t_bot, 3.2, 5.4, 0.55, 1.25, 1.2, 0.85)
    box(ln, t_bot, 9.3, 10.6, 0.1, 0.6)
    # from the side: the frames, the doors, the brake behind the nozzle, the fin's ribs and its rudder
    for s in FRAMES:
        pl(ln, t_side, sd([(s, float(F_bot(s)) - 0.02), (s, float(F_top(s)) + 0.02)]), 1.15, 0.8)
    pl(ln, t_side, sd([(s, float(F_wl(s))) for s in np.arange(1.5, 16.0, 0.4)]), 1.1, 0.5)
    bx(1.82, 2.3, 1.25, 1.95)
    bx(3.0, 5.2, 1.05, 1.95)
    bx(9.3, 10.5, 1.55, 2.25, 1.3, 0.9)
    bx(11.6, 13.0, 2.15, 2.8)
    for y in (3.6, 4.2, 4.8):
        pl(ln, t_side, sd([(fle(y), y), (fte(y), y)]), 1.1, 0.6)
    rl = lambda y: fle(y) + 0.75 * (fte(y) - fle(y))
    pl(ln, t_side, sd([(rl(FIN_Y + 0.25), FIN_Y + 0.25), (rl(FIN_Y + 2.0), FIN_Y + 2.0), (fte(FIN_Y + 2.0), FIN_Y + 2.0)]), 1.3, 0.9)


def build_paint():
    sk = skin_begin(61, GRAY, draw_lines)
    quad = lambda s0, s1, a0, a1: [(s0, a0), (s1, a0), (s1, a1), (s0, a1)]
    # gray over white: all that looks down, the body's sides below its middle, the engines
    skin_mark(sk, t_bot, quad(0, L, 0, 8.2), WHITE)
    skin_mark(sk, t_side, sd([(0.3, 0.2), (L, 0.2), (L, 2.5), (12, 2.1), (10, 1.75), (9, 1.45), (0.3, 1.45)]), WHITE)
    # white too: the flaps from above, the rudder
    skin_mark(sk, t_top, [(wing_le(z) + (U_FLAP + 0.01) * wing_c(z), z) for z in (SIDE, SPAN)] + [(wing_te(z) + 0.03, z) for z in (SPAN, SIDE)], WHITE)
    rl = lambda y: fle(y) + 0.75 * (fte(y) - fle(y))
    lo, hi = FIN_Y + 0.26, FIN_Y + 1.99
    skin_mark(sk, t_side, sd([(rl(lo), lo), (fte(lo) + 0.03, lo), (fte(hi) + 0.03, hi), (rl(hi), hi)]), WHITE)
    # the radome, black as it was then
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, quad(0, 1.75, 0, 0.9), RADOME, 1.0, 0.42)
    skin_mark(sk, t_side, quad(0, 1.75, 1.0, 3.02), RADOME, 1.0, 0.42)
    # the brake on the body's side behind the nozzle: a dark plate full of holes
    skin_mark(sk, t_side, sd(quad(9.3, 10.5, 1.55, 2.25)), HOLES, 0.85, 0.7)
    # soot behind the nozzles, on the body's sides and under it
    skin_mark(sk, t_side, sd([(T_END - 0.1, 1.42), (10.9, 1.62), (10.9, 2.0), (T_END - 0.1, 2.1)]), METAL, 0.85, 0.4)
    skin_mark(sk, t_bot, quad(T_END - 0.1, 10.7, 0.45, 1.2), METAL, 0.8, 0.4)
    # the squadron's colors: the fin's cap, a line under it, and a band across the rudder
    top = FIN_Y + FIN_H
    for y0, y1, c in ((top - 0.42, top + 0.03, FIRST), (top - 0.52, top - 0.45, SECOND)):
        skin_mark(sk, t_side, sd([(fle(y0) - 0.03, y0), (fte(y0) + 0.03, y0), (fte(y1) + 0.03, y1), (fle(y1) - 0.03, y1)]), c)
    y0, y1 = FIN_Y + 1.0, FIN_Y + 1.3
    skin_mark(sk, t_side, sd([(rl(y0), y0), (fte(y0) + 0.03, y0), (fte(y1) + 0.03, y1), (rl(y1), y1)]), FIRST)
    # our own mark: on the wings from above and from below, on the body between the two names
    for tr in (t_top, t_bot):
        skin_emblem(sk, tr, wing_le(5.6) + 1.15, 5.6, 0.6, 0x23324A)
    skin_emblem(sk, t_side, 10.6, lean(10.6, 2.45), 0.24, 0x23324A)
    # the red one: keep clear of the intake
    skin_mark(sk, t_side, sd([(3.85, 1.83), (3.3, 1.61), (3.85, 1.39), (3.72, 1.61)]), 0x9C3A33, 0.9)
    # where they walk, on the wing's root
    skin_mark(sk, t_top, [(wing_le(1.0) + 0.7, 1.0), (wing_le(1.0) + 3.0, 1.0), (wing_le(1.7) + 3.0, 1.7), (wing_le(1.7) + 0.7, 1.7)], 0x6F736F, 0.85, 0.85)
    return skin_end(sk)
