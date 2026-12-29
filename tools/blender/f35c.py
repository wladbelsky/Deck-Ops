"""The F-35C, the air wing's newest: one engine, two canted fins, a wide flat body with the intakes at its sides.

15.7 m long, 13.1 m across the wings (9.47 folded), 4.5 m to the fins' tips; the middle of its length at x = 0,
the wheels on y = 0. Stations run aft of the nose. Its lines are a three-view's (Wikimedia Commons, "F-35C
three-view.PNG", public domain), laid over the model from the side, from above and from ahead.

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
SPAN, FOLD, ROOT = 6.55, 4.735, 1.8
# where the intakes' faces stand, where the body ends and the nozzle begins
INTAKE, END = 4.7, 13.2
# how far the fins lean outward, how long one is along itself, its foot (height, meters out)
CANT, HF, FIN_Y, FIN_Z = 21.0, 2.59, 2.05, 1.42
# the wing's height; the tailplane's root, tip and height
W_Y = 1.9
STAB = (1.4, 4.3, 2.0)
POSES = {
    "parked": {"wing": 100, "flap": 20, "ail": 0, "slat": 8, "slat2": 8, "stab": -6},
    "spread": {"flap": 20, "slat": 8, "slat2": 8, "stab": -6},
    "launch": {"flap": 28, "ail": 12, "slat": 18, "slat2": 18, "stab": -12},
    "landing": {"flap": 34, "ail": 16, "slat": 20, "slat2": 20, "stab": -8, "hook": 38},
    "flight": {"gear": 92, "noseGear": 100},
    "rest": {},
}
HIDDEN = {"flight": ("noseGear", "gearL", "gearR")}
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
F_top = C([[0, 1.66], [0.3, 1.78], [1, 2.02], [1.53, 2.17], [1.85, 2.27], [3, 2.38], [4, 2.5], [4.7, 2.58], [6, 2.6], [8, 2.56], [10, 2.5], [12, 2.42], [13.2, 2.36]])
SPINE = 3.75
S_top = C([[3.75, 2.8], [4.2, 2.88], [4.63, 2.91], [5.0, 2.87], [6.0, 2.84], [7, 2.75], [8, 2.72], [10, 2.68], [12, 2.6], [13.2, 2.46]])
S_drop = C([[4.63, 0.0], [7, 0.3], [10, 0.55], [13.2, 0.6]])
S_hw = C([[3.75, 0.4], [4.2, 0.5], [4.63, 0.56], [6, 0.66], [8, 0.78], [10, 0.84], [12, 0.78], [13.2, 0.68]])
F_bot = C([[0, 1.62], [0.3, 1.5], [1, 1.31], [2, 1.26], [3, 1.17], [4, 1.03], [5, 0.97], [6, 0.86], [7, 0.82], [9, 0.81], [11, 0.8], [12, 0.85], [12.6, 0.95], [13.2, 1.1]])
F_hw = C([[0, 0.03], [0.3, 0.16], [1, 0.44], [2, 0.56], [3, 0.69], [4, 0.83], [4.7, 1.0], [9, 1.0], [12, 0.9], [13.2, 0.72]])
F_wl = C([[0, 1.64], [2, 1.7], [4.3, 1.8], [13.2, 1.8]])
# how square: a diamond at the nose, a flat belly under the bays
F_nu = C([[0, 1.6], [1.5, 1.7], [3, 1.95], [4.5, 2.1], [7, 2.5], [12, 2.3], [13.2, 2.0]])
F_nd = C([[0, 1.7], [3, 1.9], [5, 3.2], [11, 3.2], [12.6, 2.3], [13.2, 2.0]])
T_cz = C([[4.7, 1.1], [6, 1.1], [11, 1.12], [12.2, 1.1], [13.2, 1.1]])
T_a = C([[4.7, 0.5], [6, 0.58], [7.2, 0.62], [11, 0.64], [12.2, 0.62], [13.2, 0.42]])
T_cy = C([[4.7, 1.66], [6, 1.6], [11, 1.6], [12.2, 1.72], [13.2, 1.9]])
T_bu = C([[4.7, 0.42], [6, 0.54], [11, 0.54], [12.2, 0.48], [13.2, 0.3]])
T_bd = C([[4.7, 0.47], [5.2, 0.6], [6, 0.74], [10, 0.76], [11, 0.74], [12.2, 0.6], [13.2, 0.3]])
# the trunks lean: degrees a trunk's top stands outboard of its foot (the front view has the sides so)
T_ln = C([[4.7, 14.0], [11, 14.0], [12.2, 8.0], [13.2, 0.0]])
# the keel under the engine, where the hook lies: the lowest of the body
KEEL = (10.0, 12.7)
K_bot = C([[10.0, 0.8], [10.6, 0.72], [11.2, 0.63], [11.6, 0.61], [12.1, 0.72], [12.7, 0.95]])


def f_prims(s, trunks=True):
    wl = float(F_wl(s))
    pr = [(wl, 0.0, float(F_hw(s)), float(F_top(s)) - wl, wl - float(F_bot(s)), float(F_nu(s)), float(F_nd(s)))]
    if trunks and s >= INTAKE:
        pr.append((float(T_cy(s)), float(T_cz(s)), float(T_a(s)), float(T_bu(s)), float(T_bd(s)), 3.0, 2.0, float(T_ln(s))))
    if s >= SPINE:
        # at the canopy's end the spine is the canopy's own half-ellipse; aft its middle sinks, so that its
        # sides lean out and run into the shoulders
        cy = float(F_top(s)) - CAN_BASE - float(S_drop(s))
        pr.append((cy, 0.0, float(S_hw(s)), float(S_top(s)) - cy, 0.4, 2.0, 2.0))
    if KEEL[0] <= s <= KEEL[1]:
        pr.append((1.0, 0.0, 0.34, 0.2, 1.0 - float(K_bot(s)), 2.0, 2.0))
    return pr


# how far an intake's lip reaches ahead of its face at its outer corner
LIP = 0.44


def trunk_ring(k, rake, s=None, n=56):
    """The starboard trunk's own outline at its face, scaled k about its middle. With `rake` the lip: its
    outer corner stands ahead of the face and a little inboard, its top, its foot and its inboard side on it."""
    s = INTAKE if s is None else s
    cy, cz, a, bu, bd = (float(f(INTAKE)) for f in (T_cy, T_cz, T_a, T_bu, T_bd))
    lc, ls = math.cos(float(T_ln(INTAKE)) * DEG), math.sin(float(T_ln(INTAKE)) * DEG)
    out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        c, s_ = math.cos(t), math.sin(t)
        e = 3.0 if s_ >= 0 else 2.0
        ly = (bu if s_ >= 0 else bd) * math.copysign(abs(s_) ** (2 / e), s_)
        lz = a * math.copysign(abs(c) ** (2 / e), c)
        y, z = cy + ly * lc - lz * ls, cz + lz * lc + ly * ls
        u = min(1.0, max(0.0, (z - 1.05) / 0.55)) * max(0.0, 1 - abs(y - 1.8) / 0.42)
        out.append((X(s - rake * LIP * u), cy + k * (y - cy), cz + k * (z - cz) - rake * 0.1 * u))
    return out


def back(s):
    """The height of the body's back on the center line."""
    return max(float(F_top(s)), float(S_top(s))) if s >= SPINE else float(F_top(s))


# the canopy: a bubble on the body's back — how high over the shoulders, how wide. It does not close at its
# rear: it runs into the spine, and the glass ends there in a point on the center line (the user: from above it
# is a triangle, not a straight cut — a shallow one, five times as wide as long). CAN_TRI: where the glass begins to
# narrow and where its point is.
CAN = (1.85, 4.63)
CAN_TRI = (4.54, 4.72)
CAN_BASE = 0.22
CAN_h = C([[1.85, 0.0], [2.1, 0.12], [2.53, 0.4], [2.89, 0.54], [3.1, 0.58], [3.53, 0.55], [4.0, 0.48], [4.63, 0.345]])
CAN_hw = C([[1.85, 0.05], [2.2, 0.3], [2.9, 0.45], [3.6, 0.52], [4.2, 0.55], [4.63, 0.56]])


def wst(z):
    """The wing's section z meters out: the leading edge runs back, the trailing edge forward."""
    k = (z - ROOT) / (SPAN - ROOT)
    return dict(le=(X(wing_le(z)), W_Y, z), chord=wing_te(z) - wing_le(z), t=0.05 - 0.012 * k, up=UP)


def wing_le(z):
    return 5.985 + 0.671 * z


def wing_te(z):
    return 13.41 - 0.246 * z


def stab_le(z):
    return 12.73 + 0.665 * (z - 1.98)


def stab_te(z):
    return 15.64 - 0.246 * (z - 1.02)


def tst(z):
    """The tailplane's section: its edges run as the wing's do. Inboard of its root, behind the boom's end,
    its after part runs on toward the nozzle."""
    return dict(le=(X(stab_le(z)), STAB[2], z), chord=stab_te(z) - stab_le(z), t=0.04, up=UP)


def fin_le(y):
    return 11.48 + 0.885 * (y - 2.02)


def fin_te(y):
    return 13.91 + 0.483 * (y - 2.07)


def fst(h):
    """A fin's section h meters up it: it leans outward. Its edges are said by the height, as the side view
    has them."""
    c = CANT * DEG
    y = FIN_Y + h * math.cos(c)
    return dict(le=(X(fin_le(y)), y, FIN_Z + h * math.sin(c)), chord=fin_te(y) - fin_le(y), t=0.045, up=(0, -math.sin(c), math.cos(c)))


# the pylons under the inner wing: (the hard point's kind, meters out, the stations it runs between, how deep)
PYLONS = (("in", 2.9, 8.6, 11.3, 0.34, 9.7), ("mid", 3.85, 9.2, 11.4, 0.34, 10.0))
OUT = (5.3, 10.5)


def under(z, s):
    """The height of the wing's lower skin at z, station s."""
    st = wst(z)
    return onchord(st, (s - wing_le(z)) / st["chord"], -1)[1]


# ---------------------------------------------------------------- the body
FRONT = [0.03, 0.1, 0.25, 0.5, 0.8, 1.2, 1.7, 2.3, 2.9, 3.4, 3.75, 4.1, 4.45, 4.75]
AFT = [4.7, 4.9, 5.3, 5.8, 6.4, 7.0, 7.8, 8.6, 9.4, 10.0, 10.6, 11.2, 11.6, 12.1, 12.7, 13.0, 13.2]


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
    # the booms that carry the tail, beside the nozzle
    for sgn in (1, -1):
        m.loft([[(X(s), 1.95 + h * y, sgn * (1.15 + w * z)) for y, z in ((1, -1), (1, 1), (-1, 1), (-1, -1))][:: sgn] for s, w, h in ((13.1, 0.38, 0.27), (13.8, 0.33, 0.2), (14.25, 0.2, 0.09))])
    # the nozzle
    m.use(mat("nozzle", 0x4A4743, 0.45, metal=0.8))
    m.spin((X(END - 0.2), 1.8, 0), (-1, 0, 0), [(0, 0.66), (0.5, 0.63), (1.0, 0.52), (0.98, 0.47), (0.3, 0.55)], 18, capA=False, capB=False)
    m.use(mat("dark"))
    m.spin((X(END + 0.1), 1.8, 0), (-1, 0, 0), [(0, 0.55), (0.01, 0.55)], 14)
    m.obj("body")

    def lip(m):
        """An intake: a lip that leans back from its outer corner, dark inside."""
        m.use(P)
        m.loft([trunk_ring(1.004, 0, INTAKE + 0.03), trunk_ring(1.004, 1)], capA=True, capB=False)
        # the lip's own edge is lighter, as every leading edge of this aircraft
        m.use(mat("edge", 0x6B7379, 0.5))
        m.loft([trunk_ring(1.004, 1), trunk_ring(0.93, 1, INTAKE + 0.012)], capA=False, capB=False)
        m.use(mat("dark"))
        m.loft([trunk_ring(0.93, 1, INTAKE + 0.012), trunk_ring(0.9, 0, INTAKE - 0.01)], capA=False, capB=True)

    for sgn, side in SIDES:
        sided("body.intake" + side, sgn, lip)

    # the canopy: tinted gold and dark, with the bow inside it seen as a band
    k = Mesh()
    k.use(mat("canopy", 0x2E2A1F, 0.08, metal=0.6))

    def dims(s, lift=0.015):
        """The canopy's half-ellipse at s: its middle's height, how high, how wide. From 5.0 aft it runs into the
        spine's own section, a finger over it."""
        cy = float(F_top(s)) - CAN_BASE - float(S_drop(s))
        h, w = float(CAN_h(s)) + CAN_BASE, float(CAN_hw(s))
        if s > 4.02:
            t = min(1.0, (s - 4.02) / 0.61)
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
    glass = [arc(s) for s in (1.86, 1.97, 2.2, 2.53, 2.87, 3.2, 3.53, 3.85, 4.22)] + [arc(s, -edge(s), edge(s)) for s in tri]
    k.loft(glass, capA=False, capB=False, closed=False)
    k.use(P)
    k.loft([arc(2.88, grow=1.012), arc(2.97, grow=1.012)], capA=False, capB=False, closed=False)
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
        hp = (X(10.2), W_Y + 0.05, FOLD)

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
        R0, R, T = tst(0.92), tst(STAB[0]), tst(STAB[1])
        sided("stab" + side, sgn, lambda m: (m.use(P), panel(m, [R, T], 0, 1, 9), panel(m, [R0, R], 0.57, 1, 5)), onchord(R, 0.35), (0, 0, 1))
        A, B, Cf, D = fst(-0.15), fst(0.15), fst(HF - 0.2), fst(HF)
        sided("body.fin" + side, sgn, lambda m: (m.use(P), panel(m, [A, B, Cf, D], 0, 0.7), panel(m, [A, B], 0.7, 1, 4), panel(m, [Cf, D], 0.7, 1, 4)))
        B2, C2 = fst(0.165), fst(HF - 0.215)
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
        z = MAIN[1] - 0.5
        m.plate([(X(8.6), 1.0, z), (X(10.0), 1.0, z), (X(9.95), 0.52, z - 0.1), (X(8.65), 0.52, z - 0.1)], (0, 0, 0.014))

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
    a, b = (X(11.85), 0.6, 0), (X(13.3), 1.04, 0)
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
    # a faceted window, as a cut stone
    m.loft([[(X(s), float(F_bot(s)) + 0.04 - d * (y > 0), w * z) for y, z in ((0, -1), (0, 1), (1, 0.7), (1, -0.7))] for s, w, d in ((1.18, 0.07, 0.03), (1.42, 0.16, 0.21), (1.8, 0.16, 0.23), (2.0, 0.08, 0.05))])
    for s, up in ((7.6, 1), (9.2, -1)):
        y = back(s) - 0.02 if up > 0 else float(F_bot(s)) + 0.02
        m.plate([(X(s), y, -0.008), (X(s + 0.3), y, -0.008), (X(s + 0.26), y + 0.2 * up, -0.008), (X(s + 0.12), y + 0.2 * up, -0.008)], (0, 0, 0.016))
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(14.26), 1.95, 1.15), 0.04, 0.04, 0.04, 8)
    m.ball((X(14.26), 1.95, -1.15), 0.04, 0.04, 0.04, 8)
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
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 9, 12.56, 2.9, 0.15)
        words["ship"] = letters(body, out, sgn, 2, SHIP, 10, 12.3, 2.72, 0.11)
    words_obj("names", out, m, words)
    pose(was)


# ---------------------------------------------------------------- the paint
FRAMES = [1.2, 2.3, 3.5, 4.7, 5.8, 7.0, 8.2, 9.4, 10.6, 11.8, 12.8]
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
        pl(ln, tr, [((stab_le(z) + stab_te(z)) / 2, z) for z in (STAB[0], STAB[1])], 1.1, 0.7)
    # from above: the doors over the engine and the lift fan's bay, the gun's fairing
    saw(ln, t_top, 6.5, 8.3, 0.05, 0.5)
    saw(ln, t_top, 8.6, 11.5, 0.05, 0.6)
    pl(ln, t_top, [(s, float(S_hw(s)) + 0.03) for s in np.arange(4.8, 13.2, 0.4)], 1.1, 0.7)
    saw(ln, t_top, 6.6, 9.6, 1.0, 1.6)
    saw(ln, t_top, 10.4, 12.4, 0.9, 1.5)
    # from below: the two weapons bays, the wheel wells
    saw(ln, t_bot, 6.0, 10.2, 0.28, 0.98, 1.3, 0.95)
    pl(ln, t_bot, [(6.0, 0.63), (10.2, 0.63)], 1.1, 0.8)
    saw(ln, t_bot, 8.5, 10.0, 1.2, 1.9)
    saw(ln, t_bot, 2.9, 4.2, 0.04, 0.3)
    # from the side: the chine's line, the doors, the fins' rudders
    pl(ln, t_side, [(s, float(F_wl(s))) for s in np.arange(0.3, 4.7, 0.4)], 1.2, 0.8)
    for s in FRAMES:
        pl(ln, t_side, [(s, float(F_bot(s)) - 0.02), (s, back(s) + 0.02)], 1.15, 0.8)
    pl(ln, t_side, [(s, float(F_top(s)) + 0.03) for s in np.arange(4.8, 13.0, 0.4)], 1.1, 0.7)
    saw(ln, t_side, 5.4, 6.8, 1.25, 2.15)
    saw(ln, t_side, 7.4, 9.0, 1.2, 2.1)
    saw(ln, t_side, 9.6, 11.4, 1.25, 2.1)
    for h in (0.85, 1.7):
        st = fst(h)
        pl(ln, t_side, [(L / 2 - st["le"][0], st["le"][1]), (L / 2 - st["le"][0] + st["chord"], st["le"][1])], 1.1, 0.6)
    pl(ln, t_side, [(L / 2 - fst(h)["le"][0] + 0.71 * fst(h)["chord"], fst(h)["le"][1]) for h in (0.15, HF - 0.2)], 1.2, 0.85)


def build_paint():
    sk = skin_begin(35, 0x4F565C, draw_lines)
    EDGE = 0x6B7379
    # the lighter edges: along the wing's and the tail's leading edges, round the intakes' lips, the fins' tips
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, [(wing_le(z) - 0.03, z) for z in (ROOT, SPAN)] + [(wing_le(z) + 0.16, z) for z in (SPAN, ROOT)], EDGE, 0.9)
        skin_mark(sk, tr, [(stab_le(z) - 0.03, z) for z in (STAB[0], STAB[1])] + [(stab_le(z) + 0.12, z) for z in (STAB[1], STAB[0])], EDGE, 0.9)
    fle, fte = fin_le, fin_te
    skin_mark(sk, t_side, [(fle(2.3) - 0.02, 2.3), (fle(4.4) - 0.02, 4.4), (fle(4.4) + 0.14, 4.4), (fle(2.3) + 0.14, 2.3)], EDGE, 0.9)
    # the nose's cone, a shade apart
    skin_mark(sk, t_side, [(0, 1.3), (1.2, 1.3), (1.2, 2.2), (0, 2.2)], 0x586066, 0.8)
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, [(0, 0), (1.2, 0), (1.2, 0.6), (0, 0.6)], 0x586066, 0.8)
    # our own marks, low in contrast: the ring and the diamond on the wings, a band and a chevron on the fins
    MARK = 0x7F878D
    skin_emblem(sk, t_top, 10.3, 3.5, 0.4, MARK)
    skin_mark(sk, t_side, [(fle(4.12), 4.12), (fte(4.12), 4.12), (fte(4.3), 4.3), (fle(4.3), 4.3)], MARK, 0.9)
    skin_mark(sk, t_side, [(13.1, 3.62), (13.5, 3.88), (13.9, 3.62), (13.9, 3.5), (13.5, 3.76), (13.1, 3.5)], MARK, 0.9)
    # the red one: keep clear of the intake
    skin_mark(sk, t_side, [(3.45, 1.9), (3.95, 1.72), (3.45, 1.54), (3.58, 1.72)], 0x9C3A33, 0.9)
    # soot round the nozzle
    S_ = (np.arange(TEX, dtype=np.float32) / KX)[None, :]
    soot = sm(12.5, 13.3, S_) * (0.5 + 0.5 * noise(sk[3], 120, 14))
    sk[5] *= 1 - 0.3 * soot
    sk[1] += 0.15 * soot
    return skin_end(sk)
