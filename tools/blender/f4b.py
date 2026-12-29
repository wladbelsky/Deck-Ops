"""The F-4B Phantom II, the fleet's fighter of the 1960s: two seats one behind the other, two engines side by
side under a tail that runs on over their nozzles, outer wings that lean up and a tailplane that leans down.

17.75 m long, 11.71 m across the wings (8.2 folded), 5.0 m to the fin's tip; the middle of its length at
x = 0, the wheels on y = 0. Stations run aft of the nose. Runs after fa18e_cockpit.py, for the glass, the
seats and whoever sits in them.

Its lines are read off a drawing and were laid over the model from the side, from above and from ahead
(2026-12-29): the three-view with dimensions out of the U.S. Air Force's manual of the F-4C (Wikimedia Commons,
"McDonnell F-4C Phantom II 3-view line drawing.png", public domain), which the Navy's F-4B was alike in all
that is modeled. Its scan is stretched: 61.9 px a meter along, 59.7 up, 60 across.

Parts: `wingL`/`wingR` are the outer panels, which fold up, each with `slat2` on it; `slatL/R`, `flapL/R`,
`ailL/R` on the inner wing (which is the body's: it meets the body 1.22 m out, at stations 6.0 to 12.0);
`stabL/R` turn whole, `rud` on the fin; `canopy` and `canopy2` open, `pilot` and `rio` sit under them;
`noseGear`, `gearL/R` (they fold inward), `hook`; `pylons` come off; `names` the side number, the squadron and
the ship. Hard points: `center`, `cheekL/R` and `wellL/R` (the four wells under the body, a missile half sunk
in each), `inL/R` at the inner pylons' feet with `rail1L/R` and `rail2L/R` at their sides, `outL/R`."""

COLL = "f4b"
L = 17.75
STAGES = ["body", "wings", "tail", "cockpit", "gear", "stores", "bits", "finish", "marks", "paint"]
# our own: no real unit's and no real ship's
SQUADRON, NUMBER, SHIP = "SKUAS", "204", "HALVARD"
# half the span, where the outer panel begins, where the wing leaves the body, where the flap ends and the aileron begins
SPAN, FOLD, ROOT, MID = 5.855, 4.06, 1.22, 2.62
# the wing's plane, the outer panels' lean up, the tailplane's lean down, how far the outer panel's edge stands
# forward at the fold (less toward the tip)
Y_W, DI, AN, TOOTH = 1.52, 10.5, 23.25, 0.33
# where the intakes' faces stand, where the engines end
INTAKE, END = 4.85, 13.3
POSES = {
    "parked": {"wing": 80},
    "spread": {},
    "launch": {"flap": 30, "slat": 22, "slat2": 22, "stab": -14},
    "landing": {"flap": 55, "ail": 16, "slat": 28, "slat2": 28, "stab": -8, "hook": 40},
    "flight": {"gear": 88, "noseGear": -96},
    "open": {"wing": 80, "canopy": 38, "canopy2": 38},
    "rest": {},
}
GHOSTS = ("canopy", "canopy2", "names")
SHOW = ("pilot", "rio", "canopy", "canopy2", "pylons")
LOADOUTS = {
    "fighter": {"cheek": "sparrow", "well": "sparrow", "rail1": "winder", "rail2": "winder", "center": "tank600"},
    "strike": {"cheek": "sparrow", "in": "bombs3", "out": "bombs3", "center": "tank600"},
    "ferry": {"cheek": "sparrow", "out": "tank370", "center": "tank600"},
    "clean": {},
}
# its stores are the 1960s' own (ordnance60.py)
EXTRA = {"armory": "ordnance60"}
# how far a rail stands off its pylon's middle
RAIL = 0.19

# ---- the body's sections: a core from the nose to the tail's end, and from the intakes aft a trunk on each
#      side that becomes an engine
F_wl = C([[0, 1.66], [1, 1.82], [2.5, 2.0], [5, 2.1], [9, 2.1], [12, 2.15], [13.3, 2.25]])
# under the glass the top is the cockpits' floor; behind it the back rises to the canopy's own height and runs on
# level to the fin and under it
F_top = C([[0, 1.69], [0.25, 1.82], [0.5, 1.93], [1.0, 2.11], [1.6, 2.35], [2.0, 2.43], [2.44, 2.525], [3.0, 2.62], [4.0, 2.72], [5.5, 2.78], [5.9, 2.86], [6.3, 3.1], [6.7, 3.25], [7.3, 3.28], [12.7, 3.27], [16.2, 3.22], [17.0, 3.2], [17.5, 3.17], [17.72, 3.14]])
F_bot = C([[0, 1.63], [0.25, 1.52], [0.5, 1.44], [1.0, 1.31], [1.5, 1.22], [1.8, 1.2], [2.2, 1.26], [2.6, 1.33], [3.5, 1.34], [4.5, 1.31], [6, 1.3], [10, 1.29], [12.5, 1.3], [13.3, 1.32]])
F_hw = C([[0, 0.03], [0.2, 0.12], [0.5, 0.25], [1.0, 0.41], [1.5, 0.54], [2.2, 0.58], [3.0, 0.6], [4.0, 0.66], [5.0, 0.69], [6, 0.72], [7, 0.76], [10, 0.78], [12, 0.74], [13.3, 0.7], [14.0, 0.64], [14.9, 0.46], [16, 0.34], [17.2, 0.2], [17.55, 0.1], [17.72, 0.04]])
F_nd = C([[0, 2.0], [2, 2.1], [5, 2.8], [12, 2.8], [13.3, 2.2]])
# a trunk's middle is as far out as leaves the body its drawn breadth: widest just behind the intakes, a waist
# over the wing
T_cz = C([[4.85, 1.0], [5.5, 1.05], [6.2, 0.98], [7, 0.88], [8, 0.8], [9, 0.78], [10, 0.77], [11, 0.75], [12, 0.74], [13.3, 0.64]])
T_a = C([[4.85, 0.34], [5.5, 0.35], [6.2, 0.36], [7, 0.38], [8, 0.4], [9, 0.42], [10, 0.46], [11, 0.5], [13.3, 0.5]])
T_cy = C([[4.85, 2.05], [7, 2.02], [9, 1.96], [11, 1.86], [13.3, 1.79]])
T_bu = C([[4.85, 0.69], [7, 0.74], [8.6, 0.78], [10.9, 0.77], [12.5, 0.6], [13.3, 0.5]])
T_bd = C([[4.85, 0.67], [7, 0.72], [9, 0.66], [11, 0.56], [13.3, 0.48]])
T_n = C([[4.85, 3.0], [6.5, 3.4], [9, 3.4], [12, 2.4], [13.3, 2.1]])
# the tail over the nozzles: its middle and its underside, which rises to the cone at its end
B_cy = C([[13.1, 2.65], [15.5, 2.8], [17.72, 3.1]])
B_bot = C([[13.1, 2.2], [13.44, 2.3], [14.04, 2.44], [15.5, 2.47], [16.5, 2.56], [17.2, 2.75], [17.6, 2.95], [17.72, 3.05]])
NU = 2.2


def f_prims(s, trunks=True):
    wl = float(F_wl(s))
    pr = [(wl, 0.0, float(F_hw(s)), float(F_top(s)) - wl, wl - float(F_bot(s)), NU, float(F_nd(s)))]
    if trunks:
        pr.append((float(T_cy(s)), float(T_cz(s)), float(T_a(s)), float(T_bu(s)), float(T_bd(s)), float(T_n(s)), float(T_n(s))))
    return pr


def b_prims(s):
    cy = float(B_cy(s))
    return [(cy, 0.0, float(F_hw(s)), float(F_top(s)) - cy, cy - float(B_bot(s)), NU, 2.4)]


def body_hw(s):
    return max(float(F_hw(s)), float(T_cz(s) + T_a(s)) if INTAKE <= s <= END else 0.0)


# ---- the glass: two canopies one behind the other, on the body's shoulders
# behind the second seat the glass ends, and its line runs on as a ridge down the back, lower and narrower
# all the way to the fin (the user found a short fairing abrupt, as on the F/A-18F)
CAN_hw = C([[2.44, 0.08], [2.9, 0.34], [3.3, 0.42], [4.2, 0.45], [5.4, 0.45], [6.0, 0.43], [6.5, 0.36], [7.0, 0.25], [7.5, 0.12]])
# the line of the glass's top and of the ridge behind it, which runs into the back: the back is as high
TOPLINE = C([[2.44, 2.53], [3.0, 2.83], [3.38, 3.03], [3.9, 3.24], [4.5, 3.34], [5.1, 3.385], [5.7, 3.385], [6.0, 3.36], [6.6, 3.3], [7.0, 3.29], [7.5, 3.283]])
WS, C1, C2, FAIR = (2.44, 3.38), (3.4, 4.6), (4.8, 6.0), 7.5
# where the two sit (the stations of their backs), and how far that is from where the seat's maker puts one
SEATS = (3.9, 5.26)
SEAT0 = 5.85


def CAN_sill(s):
    """The height at which the body is as wide as the glass: the glass stands on it."""
    wl, a = float(F_wl(s)), float(F_hw(s))
    k = min(0.98, float(CAN_hw(s)) / a)
    return wl + (float(F_top(s)) - wl) * (1 - k**NU) ** (1 / NU) - 0.015


def CAN_h(s):
    """How high the glass stands over its sill."""
    return max(0.012, float(TOPLINE(s)) - CAN_sill(s))


# ---- the wing: the inner part flat, the outer panels leaning up, their leading edge a step forward
def wing_le(z):
    return 4.5 + 1.25 * z


def wing_te(z):
    return 11.69 + 0.236 * z


def wing_c(z):
    return wing_te(z) - wing_le(z)


def tooth(z):
    """How far the outer panel's leading edge stands ahead of the inner wing's line."""
    return TOOTH * (1 - 0.8 * (z - FOLD) / (SPAN - FOLD))


def wst(z):
    return dict(le=(X(wing_le(z)), Y_W, z), chord=wing_c(z), t=0.064 - 0.03 * z / SPAN, up=UP)


def ost(z):
    """A section of the outer panel."""
    d = z - FOLD
    return dict(le=(X(wing_le(z) - tooth(z)), Y_W + d * math.tan(DI * DEG), z), chord=wing_c(z) + tooth(z), t=0.04, up=(0, math.cos(DI * DEG), -math.sin(DI * DEG)))


def under(z, s):
    """The height of the wing's lower skin at z, station s."""
    st = wst(z)
    return onchord(st, (s - wing_le(z)) / st["chord"], -1)[1]


def tst(k):
    """The tailplane's section, k from its root (0: 0.4 m out) to its tip (1: 2.5 m out): it leans down."""
    d = 2.285 * k
    c, sn = math.cos(AN * DEG), math.sin(AN * DEG)
    return dict(le=(X(14.86 + 2.1 * k), 2.74 - d * sn, 0.4 + d * c), chord=2.42 - 1.84 * k, t=0.04, up=(0, c, sn))


# the fin stands on the back: its foot's height, how high it is, the rudder's share of its chord and the heights
# over the foot the rudder runs between
FIN_Y, FIN_H, RUD_U, RUD_Y = 3.27, 1.715, 0.795, (0.05, 1.4)


def fle(y):
    """The station of the fin's leading edge at a height: straight to 4.86, then round to the top."""
    if y <= 4.86:
        return 12.68 + 2.21 * (y - FIN_Y)
    k = min(1.0, (y - 4.86) / 0.125)
    return 16.19 + 2.21 * (y - 4.86) + 0.32 * k * k


def fte(y):
    return 17.45 + 0.04 * (y - FIN_Y)


def fst(h):
    return dict(le=(X(fle(FIN_Y + h)), FIN_Y + h, 0), chord=fte(FIN_Y + h) - fle(FIN_Y + h), t=0.036, up=(0, 0, 1))


# the pylons under the inner wing: (the hard point's kind, meters out, the stations it runs between, how deep,
# the hard point's station)
PYLONS = (("in", 2.07, 7.6, 10.15, 0.4, 8.8), ("out", 3.36, 9.0, 10.85, 0.3, 9.85))
# the missiles' wells under the body: (kind, station, meters out)
WELLS = (("cheek", 7.2, 0.62), ("well", 11.1, 0.66))

# ---------------------------------------------------------------- the body
FRONT = [0.03, 0.1, 0.22, 0.4, 0.65, 0.95, 1.3, 1.6, 1.9, 2.2, 2.6, 3.0, 3.5, 4.0, 4.5, 4.9]
AFT = [4.85, 5.0, 5.4, 5.9, 6.3, 6.7, 7.2, 7.8, 8.5, 9.2, 9.9, 10.6, 11.3, 11.9, 12.4, 12.9, 13.3]
BOOM = [13.1, 13.5, 14.0, 14.6, 15.2, 15.8, 16.4, 16.9, 17.3, 17.58, 17.72]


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
    # the nose is one skin, the body with its trunks another — where they meet is the intakes' face — and the
    # tail over the nozzles a third
    m.loft(hull(FRONT, lambda s: f_prims(s, False), wl, 14, 12))
    m.loft(hull(AFT, f_prims, wl, 26, 18))
    m.loft(hull(BOOM, b_prims, lambda s: float(B_cy(s)), 10, 8))
    # the plates that stand off the body ahead of the intakes, and the intakes' mouths behind them
    for sgn in (1, -1):
        z = float(T_cz(INTAKE) - T_a(INTAKE)) + 0.03
        m.use(P)
        m.plate([(X(s), y, z * sgn) for s, y in ((4.06, 2.7), (5.2, 2.7), (5.2, 1.46), (4.24, 1.46))][::sgn], (0, 0, 0.018 * sgn))
        m.use(mat("dark"))
        # the mouth is the trunk's own section, a little smaller: straight against the plate, round outboard
        cy, cz, ta, n = float(T_cy(INTAKE)), float(T_cz(INTAKE)), float(T_a(INTAKE)), float(T_n(INTAKE))
        y0, y1 = cy - float(T_bd(INTAKE)) + 0.07, cy + float(T_bu(INTAKE)) - 0.07
        arc = []
        for i in range(11):
            t = math.radians(-90 + 18 * i)
            b = float(T_bu(INTAKE)) if t > 0 else float(T_bd(INTAKE))
            arc.append((cy + (b - 0.07) * math.copysign(abs(math.sin(t)) ** (2 / n), math.sin(t)), cz + (ta - 0.05) * abs(math.cos(t)) ** (2 / n)))
        m.plate([(X(INTAKE - 0.012), y, zz * sgn) for y, zz in [(y0, z + 0.05)] + arc + [(y1, z + 0.05)]][::sgn], (-0.01, 0, 0))
    # the nozzles, side by side under the tail
    for sgn in (1, -1):
        c = (X(END - 0.15), float(T_cy(END)), sgn * float(T_cz(END)))
        m.use(mat("nozzle", 0x4A4743, 0.45, metal=0.8))
        m.spin(c, (-1, 0, 0), [(0, 0.5), (0.35, 0.49), (0.7, 0.41), (0.68, 0.37), (0.2, 0.43)], 16, capA=False, capB=False)
        m.use(mat("dark"))
        m.spin((c[0] - 0.25, c[1], c[2]), (-1, 0, 0), [(0, 0.44), (0.01, 0.44)], 12)
    m.obj("body")


# ---------------------------------------------------------------- the wings
def build_wings():
    clear(["body.wing", "wing", "slat", "flap", "ail"])
    P = mat("paint")
    for sgn, side in SIDES:
        A, M0, M1, B = wst(0.9), wst(MID - 0.012), wst(MID + 0.012), wst(FOLD - 0.012)
        F0 = wst(ROOT + 0.1)
        Co, D = ost(FOLD + 0.012), ost(SPAN)
        sided("body.wing" + side, sgn, lambda m: (m.use(P), panel(m, [A, B], 0.14, 0.74), panel(m, [A, M0], 0, 0.14), panel(m, [A, F0], 0.74, 1, 5)))
        sided("slat" + side, sgn, lambda m: (m.use(P), panel(m, [M1, B], 0, 0.135)), onchord(M1, 0.14), vmul(hinge(M1, B, 0.14), -1))
        sided("flap" + side, sgn, lambda m: (m.use(P), panel(m, [wst(ROOT + 0.112), M0], 0.75, 1, 5, True)), onchord(F0, 0.75), hinge(F0, M0, 0.75))
        sided("ail" + side, sgn, lambda m: (m.use(P), panel(m, [M1, B], 0.75, 1, 5, True)), onchord(M1, 0.75), hinge(M1, B, 0.75))
        hp = (X(11.3), Y_W + 0.06, FOLD)

        def outer(m):
            m.use(P)
            panel(m, [Co, D], 0.14, 1.0)
            m.use(mat("lamp_green" if sgn > 0 else "lamp_red", 0x1F9A4F if sgn > 0 else 0xB5302A, 0.3, emit=1.5))
            m.box(vadd(onchord(D, 0.25), (0, 0, 0.01)), 0.08, 0.02, 0.01)

        w = sided("wing" + side, sgn, outer, hp, (-1, 0, 0))
        sided("slat2" + side, sgn, lambda m: (m.use(P), panel(m, [Co, D], 0, 0.135)), onchord(Co, 0.14), vmul(hinge(Co, D, 0.14), -1), w)
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("slat", "slat2", "flap", "ail"):
            bevel(ob)


# ---------------------------------------------------------------- the tail
def build_tail():
    clear(["body.fin", "stab", "rud"])
    P = mat("paint")
    for sgn, side in SIDES:
        # its root runs on inboard to the tail, which narrows aft
        R0, R, T = tst(-0.1), tst(0), tst(1)
        sided("stab" + side, sgn, lambda m: (m.use(P), panel(m, [R0, T], 0, 1, 9)), onchord(R, 0.5), (0, -math.sin(AN * DEG), math.cos(AN * DEG)))
    A, B, Cf = fst(-0.12), fst(RUD_Y[0] - 0.012), fst(RUD_Y[1] + 0.012)
    TOP = [fst(h) for h in (1.59, 1.66, 1.7, FIN_H)]
    m = Mesh()
    m.use(P)
    panel(m, [A, B, Cf] + TOP, 0, RUD_U - 0.005)
    panel(m, [A, B], RUD_U - 0.005, 1, 4)
    panel(m, [Cf] + TOP, RUD_U - 0.005, 1, 4)
    m.obj("body.fin")
    B2, C2 = fst(RUD_Y[0]), fst(RUD_Y[1])
    m = Mesh()
    m.use(P)
    panel(m, [B2, C2], RUD_U, 1, 5, True)
    m.obj("rud", onchord(B2, RUD_U), hinge(B2, C2, RUD_U))
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("rud", "stab"):
            bevel(ob)


# ---------------------------------------------------------------- the cockpits
def build_cockpit():
    clear(["body.cockpit", "body.windscreen", "canopy", "pilot", "rio"])
    P = mat("paint")
    trim = mat("trim")
    mat("seat", 0x2A2D2F, 0.8)
    m = Mesh()
    glass(m, WS[0], WS[1])
    bow(m, WS[1] - 0.06, WS[1] + 0.005)
    bow(m, WS[0], WS[0] + 0.1)
    # the frame that stands between the two canopies, and the fairing that runs the glass into the spine
    bow(m, C1[1] + 0.005, C2[0] - 0.005)
    m.use(P)
    # it begins inside the last frame's thickness — a slit showed between the two when it began behind it — and
    # is closed there by a wall, seen when the canopy is open
    s0 = C2[1] - 0.03
    ss = [s0 + (FAIR - s0) * i / 14 for i in range(15)]
    m.loft([can_arc(s, 1.0, 12) for s in ss], capA=False, capB=False, closed=False)
    m.plate(can_arc(s0, 0.995, 12), (-0.02, 0, 0))
    m.obj("body.windscreen")

    for name, (a, b) in (("canopy", C1), ("canopy2", C2)):
        m = Mesh()
        glass(m, a + 0.06, b - 0.06)
        bow(m, a, a + 0.07)
        bow(m, b - 0.07, b)

        def sill(m_, sgn):
            rings = []
            for s in [a + (b - a) * i / 6 for i in range(7)]:
                y, z = CAN_sill(s), float(CAN_hw(s))
                rings.append([(X(s), y - 0.02, z - 0.02), (X(s), y + 0.06, z - 0.03), (X(s), y + 0.06, z + 0.012), (X(s), y - 0.02, z + 0.018)])
            m_.loft([[PZ(p, sgn) for p in (r if sgn > 0 else r[::-1])] for r in rings])

        for sgn, _ in SIDES:
            sill(m, sgn)
        m.obj(name, (X(b), CAN_sill(b) + float(CAN_h(b)) * 0.8, 0), (0, 0, 1))

    # what is under the glass, fixed: a dark floor at the shoulders' height, the seats' heads, the hoods
    m = Mesh()
    m.use(mat("cockpit", 0x1B1D1F, 0.85))
    ss = [2.8 + (6.3 - 2.8) * i / 14 for i in range(15)]
    m.loft([[(X(s), float(F_top(s)) + 0.004, -float(CAN_hw(s)) + 0.03), (X(s), float(F_top(s)) + 0.004, float(CAN_hw(s)) - 0.03)] for s in ss], capA=False, capB=False, closed=False)
    for s in SEATS:
        seat_at(m, s - SEAT0, 0.03)
        m.use(trim)
        prof(m, [(s - 1.0, 2.72), (s - 0.62, 2.86), (s - 0.58, 2.82), (s - 0.96, 2.7)], 0.34)
    # the sight on the first hood
    m.use(mat("glass"))
    m.plate([(X(SEATS[0] - 0.74), 2.84, -0.07), (X(SEATS[0] - 0.74), 2.84, 0.07), (X(SEATS[0] - 0.68), 3.0, 0.07), (X(SEATS[0] - 0.68), 3.0, -0.07)], (0.006, 0, 0))
    m.obj("body.cockpit", sharp=25)
    for name, s in zip(("pilot", "rio"), SEATS):
        m = Mesh()
        crewman(m, s - SEAT0, True, 0.03)
        m.obj(name)


# ---------------------------------------------------------------- the undercarriage and the hook
MAIN = (10.04, 2.73)
NOSE_S = 2.95


def build_gear():
    clear(["gear", "noseGear", "hook", "body.noseDoors"])
    W, ST, TR = mat("gear"), mat("steel"), mat("trim")
    zl = MAIN[1] - 0.2
    top = (X(MAIN[0]), under(zl, MAIN[0]) + 0.04, zl)

    def leg(m):
        m.use(W)
        m.tube(top, (X(MAIN[0]), 0.72, zl), 0.075, 0.065, 10)
        m.tube((X(MAIN[0]), top[1] - 0.06, zl - 0.6), (X(MAIN[0]), 0.86, zl - 0.02), 0.035, 0.035, 8)
        m.use(ST)
        m.tube((X(MAIN[0]), 0.8, zl), (X(MAIN[0]), 0.38, zl), 0.05, 0.05, 8)
        m.tube((X(MAIN[0]), 0.38, zl - 0.02), (X(MAIN[0]), 0.38, MAIN[1]), 0.045, 0.045, 8)
        wheel(m, (X(MAIN[0]), 0.38, MAIN[1]), 0.38, 0.2, 20)
        # the door that goes with the leg
        m.use(mat("paint"))
        m.plate([(X(MAIN[0] - 0.42), top[1] - 0.04, zl + 0.5), (X(MAIN[0] + 0.42), top[1] - 0.04, zl + 0.5), (X(MAIN[0] + 0.36), 0.52, zl + 0.56), (X(MAIN[0] - 0.36), 0.52, zl + 0.56)], (0, 0, 0.014))

    for sgn, side in SIDES:
        sided("gear" + side, sgn, leg, top, (1, 0, 0))

    m = Mesh()
    m.use(W)
    y0 = float(F_bot(NOSE_S)) + 0.08
    m.tube((X(NOSE_S), y0, 0), (X(NOSE_S), 0.56, 0), 0.07, 0.06, 10)
    m.tube((X(NOSE_S + 0.55), y0, 0), (X(NOSE_S + 0.02), 0.72, 0), 0.03, 0.03, 8)
    m.use(ST)
    m.tube((X(NOSE_S), 0.62, 0), (X(NOSE_S), 0.23, 0), 0.045, 0.045, 8)
    m.tube((X(NOSE_S), 0.23, -0.19), (X(NOSE_S), 0.23, 0.19), 0.03, 0.03, 8)
    for z in (-0.15, 0.15):
        wheel(m, (X(NOSE_S), 0.23, z), 0.23, 0.13, 16)
    # the lamps on the leg, and the door that hangs ahead of it
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(NOSE_S - 0.09), 0.9, 0), 0.05, 0.06, 0.06, 8)
    m.use(mat("paint"))
    m.plate([(X(NOSE_S - 0.16), y0 - 0.04, -0.15), (X(NOSE_S - 0.16), y0 - 0.04, 0.15), (X(NOSE_S - 0.13), 0.72, 0.12), (X(NOSE_S - 0.13), 0.72, -0.12)], (0.012, 0, 0))
    m.obj("noseGear", (X(NOSE_S), y0, 0), (0, 0, 1))

    # the hook lies up under the tail, between the nozzles
    m = Mesh()
    m.use(TR)
    a, b = (X(13.98), 1.42, 0), (X(15.85), 2.2, 0)
    m.tube(a, b, 0.045, 0.035, 8)
    m.use(ST)
    m.box((b[0] - 0.06, b[1] - 0.02, 0), 0.08, 0.04, 0.05)
    m.obj("hook", a, (0, 0, 1))

    m = Mesh()
    m.use(mat("paint"))
    for z in (-0.24, 0.24):
        m.plate([(X(NOSE_S + 0.05), y0 - 0.06, z), (X(NOSE_S + 0.95), y0 - 0.06, z), (X(NOSE_S + 0.9), y0 - 0.26, z * 1.2), (X(NOSE_S + 0.1), y0 - 0.26, z * 1.2)], (0, 0, 0.012))
    m.obj("body.noseDoors")


# ---------------------------------------------------------------- the pylons and the hard points
def belly(s, z):
    """The height of the body's underside at a station, z out: found on the skin by a ray."""
    hit, loc, _, _ = bpy.data.objects["body"].ray_cast(Vector((X(s), -z, -3)), Vector((0, 0, 1)))
    assert hit, "nothing over (%g, %g)" % (s, z)
    return loc[2]


def build_stores():
    clear(["pylons", "in", "out", "rail", "cheek", "well", "center"])
    bpy.context.evaluated_depsgraph_get().update()
    m = Mesh()
    m.use(mat("paint"))

    sh_of = lambda kind: [p[5] for p in PYLONS if p[0] == kind][0]

    def both(sgn, side):
        for _, z, s0, s1, dep, _sh in PYLONS:
            y = min(under(z, s0 + 0.3), under(z, s1 - 0.3))
            m.loft([[(X(s), yy, z + w) for yy, w in ((y + 0.07, -t), (y + 0.07, t), (y - d, t * 0.7), (y - d, -t * 0.7))] for s, t, d in ((s0, 0.012, 0.03), (s0 + 0.5, 0.055, dep), (s1 - 0.5, 0.055, dep), (s1, 0.012, 0.05))])
            if _ == "in":
                # the rails at the inner pylon's sides, each on its arm
                for w in (-1, 1):
                    m.box((X(sh_of("in") - 0.2), y - dep * 0.6 + 0.03, z + w * (RAIL - 0.02)), 1.0, 0.03, 0.035)
                    for s in (-0.55, 0.45):
                        m.box((X(sh_of("in") - 0.2 + s), y - dep * 0.6 + 0.05, z + w * RAIL * 0.6), 0.09, 0.025, RAIL * 0.4)

    m.mirror(both)
    m.obj("pylons")
    for sgn, side in SIDES:
        for name, z, s0, s1, dep, sh in PYLONS:
            y = min(under(z, s0 + 0.3), under(z, s1 - 0.3))
            hard(name + side, PZ((X(sh), y - dep - 0.005, z), sgn))
            if name == "in":
                # a rail on each side of the inner pylon holds a missile from the side
                hard("rail1" + side, PZ((X(sh - 0.2), y - dep * 0.6, z + RAIL), sgn), None, 90 * sgn)
                hard("rail2" + side, PZ((X(sh - 0.2), y - dep * 0.6, z - RAIL), sgn), None, -90 * sgn)
        for name, s, z in WELLS:
            hard(name + side, PZ((X(s), belly(s, z), z), sgn))
    hard("center", (X(9.0), belly(9.0, 0) - 0.005, 0))


# ---------------------------------------------------------------- the small things
def build_bits():
    clear(["body.bits"])
    m = Mesh()
    # the seeker's fairing under the radome
    m.use(mat("trim"))
    m.ball((X(0.88), 1.27, 0), 0.62, 0.11, 0.13, 10)
    # the aerials on the back and under the nose, the probe on the fin
    for s, up in ((10.9, 1), (4.3, -1)):
        y = float(F_top(s)) - 0.02 if up > 0 else float(F_bot(s)) + 0.02
        m.plate([(X(s), y, -0.008), (X(s + 0.34), y, -0.008), (X(s + 0.3), y + 0.24 * up, -0.008), (X(s + 0.14), y + 0.24 * up, -0.008)], (0, 0, 0.016))
    m.use(mat("steel"))
    m.tube((X(fle(4.66)), 4.66, 0), (X(fle(4.66) - 0.55), 4.66, 0), 0.02, 0.008, 6)
    # the cover at the tail's end, and the lamps
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(17.72), float(B_cy(17.72)), 0), 0.05, 0.05, 0.05, 8)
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
        words["number"] = letters(body, out, sgn, 0, NUMBER, 3, 2.12, 1.74, 0.4, na=2, nb=3)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 9, 5.3, 2.0, 0.2)
        words["ship"] = letters(body, out, sgn, 2, SHIP, 10, 11.55, 1.85, 0.13)
    words_obj("names", out, m, words)
    pose(was)


# ---------------------------------------------------------------- the paint
FRAMES = [1.62, 2.44, 3.38, 4.7, 6.0, 6.9, 8.0, 9.2, 10.4, 11.6, 12.5, 13.3, 14.2, 15.4, 16.6]
# where the radome ends
RADOME = 1.62
RIBS = [2.07, MID, 3.36, FOLD, 5.0]
GRAY, WHITE, BLACK, METAL = 0xA4A8A0, 0xE6E6E0, 0x1B1C1E, 0x8B8982
# the squadron's own colors, on the fin's cap
FIRST, SECOND = 0x1F3F7A, 0xE2B93B


def draw_lines(ln):
    for tr in (t_top, t_bot):
        for s in FRAMES:
            pl(ln, tr, [(s, 0), (s, body_hw(s) + 0.02)], 1.15, 0.8)
        for u in (0.14, 0.75):
            pl(ln, tr, [(wing_le(z) + u * wing_c(z), z) for z in (ROOT, FOLD)], 1.2, 0.85)
        pl(ln, tr, [(wing_le(z) - tooth(z) + 0.14 * (wing_c(z) + tooth(z)), z) for z in (FOLD, SPAN)], 1.2, 0.85)
        for z in RIBS:
            pl(ln, tr, [(wing_le(z), z), (wing_te(z), z)], 1.7 if z == FOLD else 1.1, 0.9 if z == FOLD else 0.6)
        for k in (0.3, 0.65):
            st = tst(k)
            pl(ln, tr, [(L / 2 - st["le"][0], st["le"][2]), (L / 2 - st["le"][0] + st["chord"], st["le"][2])], 1.1, 0.6)
    # from above: the doors over the engines, the line down the back
    for a0, a1 in ((0.08, 0.6), (0.7, 1.25)):
        box(ln, t_top, 7.5, 9.5, a0, a1)
        box(ln, t_top, 9.8, 11.9, a0, a1)
    pl(ln, t_top, [(s, 0.3) for s in np.arange(7.0, 17.0, 0.5)], 1.1, 0.6)
    # from below: the wells of the missiles and of the wheels, the doors under the engines
    for _, s, z in WELLS:
        box(ln, t_bot, s - 1.9, s + 1.8, z - 0.13, z + 0.13, 1.3, 0.95)
    box(ln, t_bot, MAIN[0] - 0.5, MAIN[0] + 0.5, 1.5, MAIN[1] + 0.3, 1.3, 0.9)
    box(ln, t_bot, NOSE_S - 0.1, NOSE_S + 1.0, 0.0, 0.3, 1.2, 0.9)
    box(ln, t_bot, 11.0, 13.0, 0.2, 1.05)
    # from the side: the frames, the doors on the nose and the engines, the fin's ribs and its rudder
    for s in FRAMES:
        pl(ln, t_side, [(s, float(F_bot(s)) - 0.02), (s, float(F_top(s)) + 0.02)], 1.15, 0.8)
    pl(ln, t_side, [(s, float(F_wl(s))) for s in np.arange(0.4, 5.0, 0.4)], 1.1, 0.6)
    box(ln, t_side, 1.8, 2.4, 1.5, 2.2)
    box(ln, t_side, 5.2, 6.4, 1.55, 2.5)
    box(ln, t_side, 8.8, 10.8, 1.75, 2.35)
    box(ln, t_side, 11.0, 12.7, 1.35, 2.2)
    for y in (3.7, 4.1, 4.5):
        pl(ln, t_side, [(fle(y), y), (fte(y), y)], 1.1, 0.6)
    rl = lambda y: fle(y) + RUD_U * (fte(y) - fle(y))
    pl(ln, t_side, [(rl(FIN_Y + h), FIN_Y + h) for h in RUD_Y], 1.3, 0.9)
    pl(ln, t_side, [(rl(FIN_Y + RUD_Y[1]), FIN_Y + RUD_Y[1]), (fte(FIN_Y + RUD_Y[1]), FIN_Y + RUD_Y[1])], 1.3, 0.9)


def build_paint():
    sk = skin_begin(47, GRAY, draw_lines)
    quad = lambda s0, s1, a0, a1: [(s0, a0), (s1, a0), (s1, a1), (s0, a1)]
    # gray over white: all that looks down, the body's sides below the wing's line
    skin_mark(sk, t_bot, quad(0, L, 0, 6.6), WHITE)
    skin_mark(sk, t_side, [(RADOME, 0.8), (END, 0.8), (END, 1.6), (11.9, 1.6), (6.3, 1.56), (4.9, 1.66), (RADOME, 1.7)], WHITE)
    # white too: the flaps and the ailerons from above, the rudder
    skin_mark(sk, t_top, [(wing_le(z) + 0.75 * wing_c(z), z) for z in (ROOT + 0.1, FOLD)] + [(wing_te(z) + 0.03, z) for z in (FOLD, ROOT + 0.1)], WHITE)
    rl = lambda y: fle(y) + RUD_U * (fte(y) - fle(y))
    r0, r1 = FIN_Y + RUD_Y[0] + 0.01, FIN_Y + RUD_Y[1] - 0.01
    skin_mark(sk, t_side, [(rl(r0), r0), (fte(r0) + 0.03, r0), (fte(r1) + 0.03, r1), (rl(r1), r1)], WHITE)
    # the black nose and the panel ahead of the glass
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, quad(0, RADOME, 0, 0.8), BLACK, 1.0, 0.4)
    skin_mark(sk, t_side, quad(0, RADOME, 1.0, 2.7), BLACK, 1.0, 0.4)
    skin_mark(sk, t_top, [(RADOME, 0), (2.5, 0), (2.5, 0.2), (RADOME, 0.3)], BLACK, 0.95)
    # bare metal: round the nozzles, under the tail, the tailplane's roots
    skin_mark(sk, t_side, quad(12.7, END + 0.05, 1.15, 2.3), METAL, 0.95, 0.38)
    skin_mark(sk, t_side, [(13.1, 2.1), (15.5, 2.4), (L, 2.7), (L, 2.98), (15.5, 2.62), (13.1, 2.5)], METAL, 0.95, 0.38)
    skin_mark(sk, t_bot, quad(12.7, L, 0, 1.2), METAL, 0.95, 0.38)
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, [(14.75, 0.3), (17.3, 0.3), (17.38, 1.1), (15.55, 1.1)], METAL, 0.95, 0.38)
    # the squadron's colors: the fin's cap and a line under it
    top = FIN_Y + FIN_H
    edge = [(fle(y) - 0.03, y) for y in (top - 0.36, top - 0.2, top - 0.12, top - 0.06, top - 0.02)] + [(fle(top) - 0.03, top + 0.03)]
    skin_mark(sk, t_side, edge + [(fte(top) + 0.03, top + 0.03), (fte(top - 0.36) + 0.03, top - 0.36)], FIRST)
    skin_mark(sk, t_side, [(fle(top - 0.46) - 0.03, top - 0.46), (fte(top - 0.46) + 0.03, top - 0.46), (fte(top - 0.39) + 0.03, top - 0.39), (fle(top - 0.39) - 0.03, top - 0.39)], SECOND)
    # our own mark: on the wings from above and from below, on the body behind the intake
    for tr in (t_top, t_bot):
        skin_emblem(sk, tr, 10.2, 3.25, 0.55, 0x23324A)
    skin_emblem(sk, t_side, 7.6, 2.05, 0.3, 0x23324A)
    # the red ones: keep clear of the intake; the line a turbine would throw its blades along
    skin_mark(sk, t_side, [(3.55, 2.2), (3.97, 2.02), (3.55, 1.84), (3.67, 2.02)], 0x9C3A33, 0.9)
    skin_mark(sk, t_side, quad(10.0, 10.07, 1.35, 2.3), 0x9C3A33, 0.8)
    # where they walk, on the wing's roots
    skin_mark(sk, t_top, [(wing_le(1.4) + 0.5, 1.4), (wing_le(1.4) + 3.4, 1.4), (wing_le(2.0) + 3.4, 2.0), (wing_le(2.0) + 0.5, 2.0)], 0x6F736F, 0.85, 0.85)
    # soot behind the nozzles, on the tail's underside
    S_ = (np.arange(TEX, dtype=np.float32) / KX)[None, :]
    soot = sm(13.2, 14.5, S_) * (0.5 + 0.5 * noise(sk[3], 120, 14))
    rows = np.zeros((TEX, 1), np.float32)
    rows[ROW_SIDE:] = 1
    rows[ROW_BOT:ROW_SIDE] = 0.7
    sk[5] *= 1 - 0.28 * soot * rows
    sk[1] += 0.12 * soot * rows
    return skin_end(sk)
