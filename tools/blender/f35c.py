"""The F-35C, the air wing's newest: one engine, two canted fins, a wide flat body with the intakes at its sides.

15.7 m long, 13.1 m across the wings (9.47 folded), 4.5 m to the fins' tips; the middle of its length at x = 0,
the wheels on y = 0. Stations run aft of the nose.

Parts: `wingL`/`wingR` are the outer panels, which fold up, with `ailL`/`ailR` and `slat2L`/`slat2R` on them;
`flapL`/`flapR` and `slatL`/`slatR` on the inner wing; `stabL`/`stabR` turn whole, `rudL`/`rudR` on the fins;
`noseGear` with its launch bar, `gearL`/`gearR`, `hook`; `pylons` — the four under the inner wing, taken off
when it flies clean; `names` the side number, the squadron and the ship (words the game can write anew). Hard
points: `inL/R`, `midL/R` at the pylons' feet, `outL/R` on the folding panels. The canopy is tinted dark:
nobody is seen under it."""

COLL = "f35c"
L = 15.7
STAGES = ["body", "wings", "tail", "gear", "stores", "bits", "finish", "marks", "paint"]
# our own: no real unit's
SQUADRON, NUMBER, SHIP = "MERLINS", "410", "MERIDIAN"
# half the span, where the outer panel begins, where the wing leaves the body
SPAN, FOLD, ROOT = 6.55, 4.735, 1.95
# where the intakes' faces stand, where the body ends and the nozzle begins
INTAKE, END = 4.7, 14.5
CANT = 25.0
POSES = {
    "parked": {"wing": 100, "flap": 20, "ail": 0, "slat": 8, "slat2": 8, "stab": -6},
    "spread": {"flap": 20, "slat": 8, "slat2": 8, "stab": -6},
    "launch": {"flap": 28, "ail": 12, "slat": 18, "slat2": 18, "stab": -12},
    "landing": {"flap": 34, "ail": 16, "slat": 20, "slat2": 20, "stab": -8, "hook": 38},
    "flight": {"gear": 92, "noseGear": 100},
    "rest": {},
}
GHOSTS = ("names",)
SHOW = ("pylons",)
LOADOUTS = {
    "clean": {},
    "missiles": {"out": "aam"},
    "strike": {"out": "aam", "mid": "bomb1", "in": "bomb1"},
}

# ---- the body's sections: a core down the middle, a trunk on each side from the intake's face aft, and on its
#      back a spine — a rounded hump as wide as the canopy that carries the canopy's line aft to the nozzle
#      (the user: the first one was too flat on top). F_top is the shoulders' height beside it.
F_top = C([[0, 1.74], [0.3, 1.86], [1, 2.03], [2.3, 2.28], [3.5, 2.44], [5.0, 2.6], [5.8, 2.64], [7, 2.64], [10, 2.56], [13, 2.42], [14.5, 2.3]])
SPINE = 4.7
S_top = C([[4.7, 2.88], [5.3, 3.0], [5.75, 3.03], [6.5, 3.03], [8, 2.97], [10, 2.85], [12, 2.68], [13.5, 2.55], [14.5, 2.47]])
S_drop = C([[5.75, 0.0], [8, 0.3], [11, 0.55], [14.5, 0.6]])
S_hw = C([[4.7, 0.42], [5.3, 0.5], [5.75, 0.54], [7, 0.68], [9, 0.8], [11, 0.84], [13, 0.76], [14.5, 0.68]])
F_bot = C([[0, 1.7], [0.3, 1.56], [1, 1.38], [2.5, 1.14], [4.5, 1.0], [11, 1.0], [13, 1.14], [14.5, 1.3]])
F_hw = C([[0, 0.03], [0.3, 0.2], [1, 0.46], [2, 0.72], [3, 0.9], [4.5, 1.0], [9, 1.0], [12, 0.9], [13.5, 0.78], [14.5, 0.68]])
F_wl = C([[0, 1.72], [3, 1.72], [6, 1.8], [14.5, 1.8]])
# how square: a diamond at the nose, a flat belly under the bays
F_nu = C([[0, 1.6], [2, 1.65], [4.5, 2.0], [7, 2.5], [12, 2.3], [14.5, 2.0]])
F_nd = C([[0, 1.7], [3, 1.9], [5, 3.2], [11, 3.2], [13.5, 2.3], [14.5, 2.0]])
T_cz = C([[4.7, 1.05], [6, 1.15], [11, 1.15], [13, 1.05], [14.5, 1.0]])
T_a = C([[4.7, 0.5], [6, 0.78], [11, 0.8], [13, 0.76], [14.5, 0.72]])
T_cy = C([[4.7, 1.78], [7, 1.72], [11, 1.72], [13, 1.84], [14.5, 1.9]])
T_bu = C([[4.7, 0.5], [6, 0.66], [9, 0.68], [11, 0.54], [13, 0.32], [14.5, 0.26]])
T_bd = C([[4.7, 0.66], [6, 0.7], [11, 0.7], [12.5, 0.5], [13.5, 0.32], [14.5, 0.26]])


def f_prims(s, trunks=True):
    wl = float(F_wl(s))
    pr = [(wl, 0.0, float(F_hw(s)), float(F_top(s)) - wl, wl - float(F_bot(s)), float(F_nu(s)), float(F_nd(s)))]
    if trunks and s >= INTAKE:
        pr.append((float(T_cy(s)), float(T_cz(s)), float(T_a(s)), float(T_bu(s)), float(T_bd(s)), 3.0, 3.0))
        # at the canopy's end the spine is the canopy's own half-ellipse; aft its middle sinks, so that its
        # sides lean out and run into the shoulders
        cy = float(F_top(s)) - CAN_BASE - float(S_drop(s))
        pr.append((cy, 0.0, float(S_hw(s)), float(S_top(s)) - cy, 0.4, 2.0, 2.0))
    return pr


def back(s):
    """The height of the body's back on the center line."""
    return max(float(F_top(s)), float(S_top(s))) if s >= SPINE else float(F_top(s))


# the canopy: a bubble on the body's back — how high over the shoulders, how wide. It does not close at its
# rear: it runs into the spine, and the glass ends there in a point on the center line (the user: from above it
# is a triangle, not a straight cut — a shallow one, five times as wide as long). CAN_TRI: where the glass begins to
# narrow and where its point is.
CAN = (2.35, 5.75)
CAN_TRI = (5.64, 5.86)
CAN_BASE = 0.16
CAN_h = C([[2.35, 0.0], [2.8, 0.26], [3.5, 0.51], [4.2, 0.575], [5.0, 0.47], [5.75, 0.415]])
CAN_hw = C([[2.35, 0.05], [2.8, 0.34], [3.6, 0.47], [4.5, 0.51], [5.2, 0.545], [5.75, 0.565]])


def wst(z):
    """The wing's section z meters out: the leading edge runs back, the trailing edge forward."""
    k = (z - ROOT) / (SPAN - ROOT)
    return dict(le=(X(6.1 + 3.0 * k), 1.96, z), chord=5.8 - 4.2 * k, t=0.05 - 0.012 * k, up=UP)


def wing_le(z):
    return 6.1 + 3.0 * (z - ROOT) / (SPAN - ROOT)


def wing_te(z):
    return wing_le(z) + 5.8 - 4.2 * (z - ROOT) / (SPAN - ROOT)


def tst(z):
    """The tailplane's section: it stands on the boom, 1.55 m out."""
    k = (z - 1.55) / 2.45
    return dict(le=(X(12.4 + 1.8 * k), 1.9, z), chord=3.3 - 2.2 * k, t=0.04, up=UP)


def fst(h):
    """A fin's section h meters up it: it leans outward."""
    c = CANT * DEG
    return dict(le=(X(10.7 + 2.05 * h / 2.5), 2.12 + h * math.cos(c), 1.45 + h * math.sin(c)), chord=3.0 - 1.8 * h / 2.5, t=0.045, up=(0, -math.sin(c), math.cos(c)))


# the pylons under the inner wing: (the hard point's kind, meters out, the stations it runs between, how deep)
PYLONS = (("in", 2.9, 7.6, 10.3, 0.34, 8.6), ("mid", 3.85, 8.2, 10.4, 0.34, 9.0))
OUT = (5.3, 9.35)


def under(z, s):
    """The height of the wing's lower skin at z, station s."""
    st = wst(z)
    return onchord(st, (s - wing_le(z)) / st["chord"], -1)[1]


# ---------------------------------------------------------------- the body
FRONT = [0.03, 0.1, 0.25, 0.5, 0.8, 1.2, 1.7, 2.3, 2.9, 3.5, 4.1, 4.75]
AFT = [4.7, 4.9, 5.3, 5.8, 6.4, 7.0, 7.8, 8.6, 9.4, 10.2, 11.0, 11.8, 12.5, 13.1, 13.6, 14.1, 14.5]


def build_body():
    clear()
    P = mat("paint", 0x4F565C, 0.5, vcol=True)
    mat("dark", 0x101214, 0.8)
    mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    mat("gear", 0xD9DAD6, 0.35)
    mat("trim", 0x15171A, 0.6)
    m = Mesh()
    m.use(P)
    wl = lambda s: float(F_wl(s))
    # the nose is one skin, the body with its trunks another: where they meet is the intakes' face
    m.loft(hull(FRONT, lambda s: f_prims(s, False), wl, 14, 12))
    m.loft(hull(AFT, f_prims, wl, 26, 16))
    # the booms that carry the tail, out beyond the nozzle
    for sgn in (1, -1):
        m.loft([[(X(s), 1.9 + h * y, sgn * (1.42 + w * z)) for y, z in ((1, -1), (1, 1), (-1, 1), (-1, -1))][:: sgn] for s, w, h in ((13.9, 0.3, 0.24), (14.8, 0.26, 0.2), (15.35, 0.12, 0.08))])
    # the intakes' mouths, dark, on the faces of the trunks
    m.use(mat("dark"))
    for sgn in (1, -1):
        m.plate([(X(INTAKE - 0.012), y, z * sgn) for y, z in ((1.3, 1.03), (1.22, 1.45), (1.75, 1.52), (2.2, 1.44), (2.16, 0.98))][::sgn], (-0.01, 0, 0))
    # the nozzle
    m.use(mat("nozzle", 0x4A4743, 0.45, metal=0.8))
    m.spin((X(END - 0.2), 1.8, 0), (-1, 0, 0), [(0, 0.66), (0.5, 0.63), (1.0, 0.52), (0.98, 0.47), (0.3, 0.55)], 18, capA=False, capB=False)
    m.use(mat("dark"))
    m.spin((X(END + 0.1), 1.8, 0), (-1, 0, 0), [(0, 0.55), (0.01, 0.55)], 14)
    m.obj("body")

    # the canopy: tinted gold and dark, with the bow inside it seen as a band
    k = Mesh()
    k.use(mat("canopy", 0x2E2A1F, 0.08, metal=0.6))

    def dims(s, lift=0.015):
        """The canopy's half-ellipse at s: its middle's height, how high, how wide. From 5.0 aft it runs into the
        spine's own section, a finger over it."""
        cy = float(F_top(s)) - CAN_BASE - float(S_drop(s))
        h, w = float(CAN_h(s)) + CAN_BASE, float(CAN_hw(s))
        if s > 5.0:
            t = min(1.0, (s - 5.0) / 0.75)
            t = t * t * (3 - 2 * t)
            h += t * (float(S_top(s)) + lift - cy - h)
            w += t * (float(S_hw(s)) + lift - w)
        return cy, h, w

    def arc(s, a0=-90.0, a1=90.0, n=10, grow=1.0, lift=0.015):
        cy, h, w = dims(s, lift)
        ang = [(a0 + (a1 - a0) * i / n) * DEG for i in range(n + 1)]
        return [(X(s), cy + h * grow * math.cos(a), w * grow * math.sin(a)) for a in ang]

    def edge(s):
        """How far round the glass reaches at s, degrees from the top: from above its rear is a triangle."""
        z = dims(CAN_TRI[0])[2] * (CAN_TRI[1] - s) / (CAN_TRI[1] - CAN_TRI[0])
        return math.degrees(math.asin(min(1.0, max(0.0, z / dims(s)[2]))))

    tri = [CAN_TRI[0] + (CAN_TRI[1] - CAN_TRI[0]) * i / 4 for i in range(5)]
    glass = [arc(s) for s in (2.36, 2.5, 2.8, 3.2, 3.6, 4.0, 4.4, 4.8, 5.25)] + [arc(s, -edge(s), edge(s)) for s in tri]
    k.loft(glass, capA=False, capB=False, closed=False)
    k.use(P)
    k.loft([arc(3.34, grow=1.012), arc(3.44, grow=1.012)], capA=False, capB=False, closed=False)
    # the skin beside the triangle, in the canopy's own surface, and a hand's width of it behind the point
    for sgn in (1, -1):
        side = [arc(s, sgn * edge(s), sgn * 90, 6) for s in tri]
        side.append(arc(CAN_TRI[1] + 0.14, 0, sgn * 90, 6))
        k.loft(side, capA=False, capB=False, closed=False)
    k.obj("body.canopy")


# ---------------------------------------------------------------- the wings
def build_wings():
    clear(["body.wing", "wing", "slat", "flap", "ail"])
    P = mat("paint")
    for sgn, side in SIDES:
        A, B = wst(1.5), wst(FOLD - 0.012)
        Co, D = wst(FOLD + 0.012), wst(SPAN)
        S0, F0 = wst(ROOT + 0.1), wst(ROOT + 0.1)
        sided("body.wing" + side, sgn, lambda m: (m.use(P), panel(m, [A, B], 0.14, 0.74), panel(m, [A, S0], 0, 0.14), panel(m, [A, F0], 0.74, 1, 5)))
        sided("slat" + side, sgn, lambda m: (m.use(P), panel(m, [wst(ROOT + 0.112), B], 0, 0.135)), onchord(S0, 0.14), vmul(hinge(S0, B, 0.14), -1))
        sided("flap" + side, sgn, lambda m: (m.use(P), panel(m, [wst(ROOT + 0.112), B], 0.75, 1, 5, True)), onchord(F0, 0.75), hinge(F0, B, 0.75))
        hp = (X(9.0), 1.96 + 0.05, FOLD)

        def outer(m):
            m.use(P)
            panel(m, [Co, D], 0.14, 0.74)
            m.use(mat("lamp_green" if sgn > 0 else "lamp_red", 0x1F9A4F if sgn > 0 else 0xB5302A, 0.3, emit=1.5))
            m.box(vadd(onchord(D, 0.3), (0, 0, 0.01)), 0.08, 0.02, 0.01)

        w = sided("wing" + side, sgn, outer, hp, (-1, 0, 0))
        sided("slat2" + side, sgn, lambda m: (m.use(P), panel(m, [Co, D], 0, 0.135)), onchord(Co, 0.14), vmul(hinge(Co, D, 0.14), -1), w)
        sided("ail" + side, sgn, lambda m: (m.use(P), panel(m, [Co, D], 0.75, 1, 5, True)), onchord(Co, 0.75), hinge(Co, D, 0.75), w)
        hard("out" + side, PZ((X(OUT[1]), under(OUT[0], OUT[1]) - 0.06, OUT[0]), sgn), w)
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("slat", "slat2", "flap", "ail"):
            bevel(ob)


# ---------------------------------------------------------------- the tail
def build_tail():
    clear(["body.fin", "stab", "rud"])
    P = mat("paint")
    for sgn, side in SIDES:
        R, T = tst(1.55), tst(4.0)
        sided("stab" + side, sgn, lambda m: (m.use(P), panel(m, [R, T], 0, 1, 9)), onchord(R, 0.5), (0, 0, 1))
        A, B, Cf, D = fst(-0.1), fst(0.15), fst(2.3), fst(2.5)
        sided("body.fin" + side, sgn, lambda m: (m.use(P), panel(m, [A, B, Cf, D], 0, 0.7), panel(m, [A, B], 0.7, 1, 4), panel(m, [Cf, D], 0.7, 1, 4)))
        B2, C2 = fst(0.165), fst(2.285)
        sided("rud" + side, sgn, lambda m: (m.use(P), panel(m, [B2, C2], 0.71, 1, 5, True)), onchord(B2, 0.71), hinge(B2, C2, 0.71))
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("rud", "stab"):
            bevel(ob)


# ---------------------------------------------------------------- the undercarriage and the hook
MAIN = (9.4, 1.95)
NOSE_S = 3.55


def build_gear():
    clear(["gear", "noseGear", "hook", "body.doors"])
    W, ST, TR = mat("gear"), mat("steel"), mat("trim")
    top = (X(MAIN[0]), 1.1, MAIN[1] - 0.25)

    def leg(m):
        m.use(W)
        m.tube(vadd(top, (0, 0.15, 0)), (X(MAIN[0]), 0.6, MAIN[1] - 0.25), 0.075, 0.065, 10)
        m.tube((X(MAIN[0] - 0.6), 1.12, MAIN[1] - 0.25), (X(MAIN[0] - 0.03), 0.78, MAIN[1] - 0.25), 0.04, 0.04, 8)
        m.use(ST)
        m.tube((X(MAIN[0]), 0.7, MAIN[1] - 0.25), (X(MAIN[0]), 0.42, MAIN[1] - 0.25), 0.05, 0.05, 8)
        m.tube((X(MAIN[0]), 0.42, MAIN[1] - 0.29), (X(MAIN[0]), 0.42, MAIN[1]), 0.045, 0.045, 8)
        wheel(m, (X(MAIN[0]), 0.42, MAIN[1]), 0.42, 0.27, 20)

    def doors(m):
        m.use(mat("paint"))
        z = MAIN[1] + 0.28
        m.plate([(X(8.5), 1.12, z), (X(10.0), 1.12, z), (X(9.95), 0.62, z + 0.2), (X(8.55), 0.62, z + 0.2)], (0, 0, 0.014))

    for sgn, side in SIDES:
        sided("gear" + side, sgn, leg, top, (0, 0, 1))
        sided("body.doors" + side, sgn, doors)

    m = Mesh()
    m.use(W)
    y0 = float(F_bot(NOSE_S)) + 0.08
    m.tube((X(NOSE_S), y0, 0), (X(NOSE_S + 0.02), 0.56, 0), 0.065, 0.058, 10)
    m.tube((X(NOSE_S - 0.5), y0, 0), (X(NOSE_S), 0.68, 0), 0.03, 0.03, 8)
    m.use(ST)
    m.tube((X(NOSE_S + 0.02), 0.62, 0), (X(NOSE_S + 0.03), 0.28, 0), 0.042, 0.042, 8)
    m.tube((X(NOSE_S + 0.03), 0.28, -0.2), (X(NOSE_S + 0.03), 0.28, 0.2), 0.03, 0.03, 8)
    # the launch bar, lying forward
    m.use(TR)
    m.tube((X(NOSE_S - 0.02), 0.36, 0), (X(NOSE_S - 0.6), 0.14, 0), 0.028, 0.022, 6)
    m.box((X(NOSE_S - 0.62), 0.13, 0), 0.03, 0.03, 0.07)
    for z in (-0.17, 0.17):
        wheel(m, (X(NOSE_S + 0.03), 0.28, z), 0.28, 0.14, 16)
    m.obj("noseGear", (X(NOSE_S), y0, 0), (0, 0, 1))

    m = Mesh()
    m.use(TR)
    a, b = (X(12.6), float(F_bot(12.6)) - 0.04, 0), (X(14.35), float(F_bot(14.35)) - 0.06, 0)
    m.tube(a, b, 0.04, 0.032, 8)
    m.use(ST)
    m.box((b[0] - 0.05, b[1] - 0.02, 0), 0.07, 0.035, 0.045)
    m.obj("hook", a, (0, 0, 1))

    m = Mesh()
    m.use(mat("paint"))
    for z in (-0.3, 0.3):
        m.plate([(X(NOSE_S - 0.6), y0 - 0.06, z), (X(NOSE_S + 0.7), y0 - 0.06, z), (X(NOSE_S + 0.65), y0 - 0.42, z * 1.3), (X(NOSE_S - 0.55), y0 - 0.42, z * 1.3)], (0, 0, 0.012))
    m.obj("body.noseDoors")


# ---------------------------------------------------------------- the pylons and their hard points
def build_stores():
    clear(["pylons", "in", "mid"])
    m = Mesh()
    m.use(mat("paint"))

    def four(sgn, side):
        for _, z, s0, s1, dep, _ in PYLONS:
            y = min(under(z, s0 + 0.3), under(z, s1 - 0.3))
            m.loft([[(X(s), yy, z + w) for yy, w in ((y + 0.06, -t), (y + 0.06, t), (y - d, t * 0.7), (y - d, -t * 0.7))] for s, t, d in ((s0, 0.01, 0.02), (s0 + 0.45, 0.05, dep), (s1 - 0.5, 0.05, dep), (s1, 0.01, 0.04))])

    m.mirror(four)
    m.obj("pylons")
    for sgn, side in SIDES:
        for name, z, s0, s1, dep, sh in PYLONS:
            y = min(under(z, s0 + 0.3), under(z, s1 - 0.3))
            hard(name + side, PZ((X(sh), y - dep - 0.005, z), sgn))


# ---------------------------------------------------------------- the small things
def build_bits():
    clear(["body.bits"])
    m = Mesh()
    m.use(mat("trim"))
    # the sensor's window under the nose, the aerials on the back and the belly
    m.box((X(1.75), float(F_bot(1.75)) - 0.02, 0), 0.22, 0.05, 0.14)
    for s, up in ((7.6, 1), (11.2, -1)):
        y = back(s) - 0.02 if up > 0 else float(F_bot(s)) + 0.02
        m.plate([(X(s), y, -0.008), (X(s + 0.3), y, -0.008), (X(s + 0.26), y + 0.2 * up, -0.008), (X(s + 0.12), y + 0.2 * up, -0.008)], (0, 0, 0.016))
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(15.36), 1.9, 1.42), 0.04, 0.04, 0.04, 8)
    m.ball((X(15.36), 1.9, -1.42), 0.04, 0.04, 0.04, 8)
    m.obj("body.bits")


def build_finish():
    join("body")
    pose("parked")


# ---------------------------------------------------------------- the marks that read
def build_marks():
    clear(["names"])
    m = decal_material("marks", glyph_image(COLL + "_marks", 0x8B9399))
    was = POSED
    pose("rest")
    body = bpy.data.objects["body"]
    bpy.context.evaluated_depsgraph_get().update()
    out = ([], [], [])
    words = {}
    for sgn, _ in SIDES:
        words["number"] = letters(body, out, sgn, 0, NUMBER, 3, 5.25, 1.42, 0.36, na=2, nb=3)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 9, 11.78, 2.95, 0.17)
        words["ship"] = letters(body, out, sgn, 2, SHIP, 10, 11.7, 2.72, 0.11)
    words_obj("names", out, m, words)
    pose(was)


# ---------------------------------------------------------------- the paint
FRAMES = [1.2, 2.3, 3.5, 4.7, 5.8, 7.0, 8.2, 9.4, 10.6, 11.8, 13.0, 14.1]
RIBS = [2.6, 3.3, 4.0, FOLD, 5.4, 6.0]


def body_hw(s):
    return float(T_cz(s) + T_a(s)) if s >= INTAKE else float(F_hw(s))


def saw(ln, tr, s0, s1, a0, a1, w=1.1, a=0.8):
    """A panel whose ends are cut in teeth, as this aircraft's are."""
    mid = (a0 + a1) / 2
    d = 0.12 * (1 if s1 > s0 else -1)
    pl(ln, tr, [(s0, a0), (s0 - d, mid), (s0, a1), (s1, a1), (s1 + d, mid), (s1, a0)], w, a, True)


def draw_lines(ln):
    for tr in (t_top, t_bot):
        for s in FRAMES:
            pl(ln, tr, [(s, 0), (s, body_hw(s) + 0.02)], 1.15, 0.8)
        for u in (0.14, 0.75):
            pl(ln, tr, [(wing_le(z) + u * (wing_te(z) - wing_le(z)), z) for z in (ROOT, SPAN)], 1.2, 0.85)
        for z in RIBS:
            pl(ln, tr, [(wing_le(z), z), (wing_te(z), z)], 1.6 if z == FOLD else 1.1, 0.9 if z == FOLD else 0.6)
        pl(ln, tr, [(12.4 + 1.8 * k + 0.5 * (3.3 - 2.2 * k), 1.55 + 2.45 * k) for k in (0, 1)], 1.1, 0.7)
    # from above: the doors over the engine and the lift fan's bay, the gun's fairing
    saw(ln, t_top, 6.5, 8.3, 0.05, 0.5)
    saw(ln, t_top, 8.6, 11.5, 0.05, 0.6)
    pl(ln, t_top, [(s, float(S_hw(s)) + 0.03) for s in np.arange(5.8, 14.5, 0.4)], 1.1, 0.7)
    saw(ln, t_top, 6.6, 9.6, 1.0, 1.6)
    saw(ln, t_top, 10.4, 12.6, 0.9, 1.5)
    # from below: the two weapons bays, the wheel wells
    saw(ln, t_bot, 6.0, 10.2, 0.28, 0.98, 1.3, 0.95)
    pl(ln, t_bot, [(6.0, 0.63), (10.2, 0.63)], 1.1, 0.8)
    saw(ln, t_bot, 8.5, 10.0, 1.2, 1.9)
    saw(ln, t_bot, 2.9, 4.2, 0.04, 0.3)
    # from the side: the chine's line, the doors, the fins' rudders
    pl(ln, t_side, [(s, float(F_wl(s))) for s in np.arange(0.3, 4.7, 0.4)], 1.2, 0.8)
    for s in FRAMES:
        pl(ln, t_side, [(s, float(F_bot(s)) - 0.02), (s, back(s) + 0.02)], 1.15, 0.8)
    pl(ln, t_side, [(s, float(F_top(s)) + 0.03) for s in np.arange(5.8, 13.4, 0.4)], 1.1, 0.7)
    saw(ln, t_side, 5.4, 6.8, 1.25, 2.15)
    saw(ln, t_side, 7.4, 9.0, 1.2, 2.1)
    saw(ln, t_side, 9.6, 11.4, 1.25, 2.1)
    for h in (0.8, 1.6):
        st = fst(h)
        pl(ln, t_side, [(L / 2 - st["le"][0], st["le"][1]), (L / 2 - st["le"][0] + st["chord"], st["le"][1])], 1.1, 0.6)
    pl(ln, t_side, [(L / 2 - fst(h)["le"][0] + 0.71 * fst(h)["chord"], fst(h)["le"][1]) for h in (0.15, 2.3)], 1.2, 0.85)


def build_paint():
    sk = skin_begin(35, 0x4F565C, draw_lines)
    EDGE = 0x6B7379
    # the lighter edges: along the wing's and the tail's leading edges, round the intakes' lips, the fins' tips
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, [(wing_le(z) - 0.03, z) for z in (ROOT, SPAN)] + [(wing_le(z) + 0.16, z) for z in (SPAN, ROOT)], EDGE, 0.9)
        skin_mark(sk, tr, [(12.37 + 1.8 * k, 1.55 + 2.45 * k) for k in (0, 1)] + [(12.52 + 1.8 * k, 1.55 + 2.45 * k) for k in (1, 0)], EDGE, 0.9)
        skin_mark(sk, tr, [(INTAKE - 0.02, 0.95), (INTAKE + 0.2, 0.95), (INTAKE + 0.2, 1.62), (INTAKE - 0.02, 1.62)], EDGE, 0.9)
    skin_mark(sk, t_side, [(INTAKE - 0.02, 1.1), (INTAKE + 0.2, 1.1), (INTAKE + 0.2, 2.3), (INTAKE - 0.02, 2.3)], EDGE, 0.9)
    fle = lambda y: 10.7 + (y - 2.12) / math.cos(CANT * DEG) * 2.05 / 2.5
    skin_mark(sk, t_side, [(fle(2.3) - 0.02, 2.3), (fle(4.4) - 0.02, 4.4), (fle(4.4) + 0.14, 4.4), (fle(2.3) + 0.14, 2.3)], EDGE, 0.9)
    # the nose's cone, a shade apart
    skin_mark(sk, t_side, [(0, 1.3), (1.2, 1.3), (1.2, 2.2), (0, 2.2)], 0x586066, 0.8)
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, [(0, 0), (1.2, 0), (1.2, 0.6), (0, 0.6)], 0x586066, 0.8)
    # our own marks, low in contrast: the ring and the diamond on the wings, a band and a chevron on the fins
    MARK = 0x7F878D
    skin_emblem(sk, t_top, 9.3, 3.5, 0.4, MARK)
    skin_mark(sk, t_side, [(fle(4.12), 4.12), (14.3, 4.12), (14.3, 4.3), (fle(4.3), 4.3)], MARK, 0.9)
    skin_mark(sk, t_side, [(12.5, 3.62), (12.9, 3.88), (13.3, 3.62), (13.3, 3.5), (12.9, 3.76), (12.5, 3.5)], MARK, 0.9)
    # the red one: keep clear of the intake
    skin_mark(sk, t_side, [(4.05, 1.86), (4.55, 1.68), (4.05, 1.5), (4.18, 1.68)], 0x9C3A33, 0.9)
    # soot round the nozzle
    S_ = (np.arange(TEX, dtype=np.float32) / KX)[None, :]
    soot = sm(13.6, 14.6, S_) * (0.5 + 0.5 * noise(sk[3], 120, 14))
    sk[5] *= 1 - 0.3 * soot
    sk[1] += 0.15 * soot
    return skin_end(sk)
