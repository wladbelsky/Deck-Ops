"""The A-4E Skyhawk, the light attack aircraft of the 1960s: a small delta wing that does not fold, a short nose,
an intake on either shoulder behind the cockpit, a tall fin with the tailplane half way up it, and long legs —
it stands nose high on deck.

12.22 m long without its probe, 8.38 m across, 4.57 m to the fin's tip as it stands; the wheels on y = 0.
Stations run aft of the nose. Runs after fa18e_cockpit.py, for the glass, the seat and whoever sits in it.

Parts: `wingL/R` — the whole wing outboard of the body's side; it does not fold, but it is a part of its own so
that it can be painted apart — each with `slat` (it hangs open on deck and slides: a pose gives meters), `flap`
(a split flap: only the lower skin goes down) and `ail`; `stabL/R` turn whole, `rud` on the fin; `brakeL/R` open
out of the body's sides; `canopy` opens upward about its rear, `pilot`; `noseGear`, `gearL/R`, `hook`;
`pylons`; `names`. Hard points: `inL/R`, `outL/R` under the wing, `center` under the body; each says its
`pitch`, for whatever hangs there leans with the aircraft.

Everything is written with the body level, its belly `HB` over the ground at the main wheels; the last stage
(`stance`) turns the whole aircraft nose up about the main wheels' axle, by `THETA` degrees. A true turn, not
the A-6A's shear: at six degrees and a half a shear would show."""

COLL = "a4e"
L = 12.22
STAGES = ["body", "wings", "tail", "cockpit", "gear", "stores", "bits", "finish", "marks", "paint", "stance"]
# our own: no real unit's and no real ship's
SQUADRON, NUMBER, SHIP = "PLOVERS", "307", "HALVARD"
# half the span; where the body's side is; where the slat begins, where the flap ends and the aileron begins,
# where both end and the tip's round begins
SPAN, SIDE, ZS, ZF, ZT = 4.19, 0.62, 1.95, 2.46, 3.88
# the belly's line over the ground at the main wheels with the body level, and how far it stands nose up
HB, THETA = 1.02, 6.5
# the main wheels: the station, half the track, where the leg stands — outboard of its wheel; the wheels' radii;
# the nose wheel's station and its leg's hinge
MAIN, LEG_Z = (6.95, 1.185), 1.37
R_MAIN, R_NOSE = 0.30, 0.22
NOSE_S, NOSE_PIVOT = 2.62, 2.75
# the intakes: the lip's foot, where the trunk has sunk into the body, the body's end (the tailpipe's)
LIP, T_END, END = 4.0, 7.6, 11.68
# the mouth leans forward: its top is this many degrees ahead of its foot
RAKE = 10.0
# how far a slat hangs out, m
SLAT = 0.13
# the atlas: a small aircraft, so more pixels a meter; the fin's top stands over 5 m with the body level
KX = 150.0
KY, Y_TOP = 115.0, 5.3
POSES = {
    "parked": {"slat": SLAT},
    "spread": {"slat": SLAT},
    "launch": {"slat": SLAT, "flap": 25, "stab": -8},
    "landing": {"slat": SLAT, "flap": 50, "stab": -6, "hook": 38, "brake": 50},
    "flight": {"gear": 95, "noseGear": 100},
    "open": {"slat": SLAT, "canopy": 42},
    "rest": {},
}
HIDDEN = {"flight": ("noseGear", "gearL", "gearR")}
GHOSTS = ("canopy", "names")
# the brakes lie shut on the body when the shadows are baked: their insides would be black
UNSHADED = ("brakeL", "brakeR")
SHOW = ("pilot", "canopy", "pylons")
LOADOUTS = {
    "strike": {"in": "tank370", "out": "mk82", "center": "bombs3"},
    "bombs": {"in": "bombs3", "out": "mk82", "center": "bombs3"},
    "tanker": {"in": "tank370", "center": "buddy60"},
    "clean": {},
}
# its stores are the 1960s' own (ordnance60.py)
EXTRA = {"armory": "ordnance60"}


def lvl(pts):
    """A line of the side view, given as heights over the belly's line: as heights of the level body."""
    f = C(pts)
    return lambda s: f(s) + HB


# ---- the body, measured off a three-view of the real aircraft (a U.S. Navy drawing) and laid over it in every
# view: a short nose whose top runs straight up to the windscreen, a flat belly as far as the wing's trailing
# edge and an underside that rises from there to the tailpipe, a back that is level behind the glass and climbs
# a little to the fin
F_wl = lvl([[0, 0.30], [0.5, 0.33], [2.0, 0.5], [4.0, 0.75], [6.0, 0.9], [8.0, 1.0], [9.0, 1.1], [10.0, 1.25], [11.0, 1.48], [12.0, 1.68], [12.22, 1.7]])
F_top = lvl([[0, 0.325], [0.05, 0.40], [0.12, 0.45], [0.25, 0.51], [0.52, 0.59], [1.0, 0.75], [1.8, 1.0], [2.03, 1.08], [2.3, 1.13], [3.0, 1.21], [3.9, 1.30], [4.2, 1.42], [4.6, 1.59], [5.0, 1.675], [6.0, 1.73], [7.0, 1.84], [7.95, 1.96], [8.82, 2.02], [10.5, 2.03], [12.0, 2.0], [12.22, 2.0]])
F_bot = lvl([[0, 0.275], [0.05, 0.21], [0.12, 0.15], [0.25, 0.09], [0.5, 0.035], [0.8, 0.0], [6.5, 0.0], [7.2, 0.06], [8.0, 0.2], [8.8, 0.40], [10.0, 0.60], [10.75, 0.75], [11.3, 1.02], [11.8, 1.36], [12.0, 1.4], [12.22, 1.42]])
F_hw = C([[0, 0.02], [0.05, 0.09], [0.12, 0.15], [0.25, 0.22], [0.54, 0.31], [1.0, 0.39], [1.82, 0.48], [2.6, 0.53], [3.49, 0.58], [4.5, 0.6], [7.0, 0.6], [8.7, 0.58], [10.5, 0.51], [11.5, 0.40], [11.8, 0.35], [12.0, 0.33], [12.22, 0.33]])
# how square the body's shoulders are: a box under the glass, so that it stands on the body's edges
F_nu = C([[0, 2.0], [1.6, 2.2], [2.1, 5.0], [2.4, 6.5], [3.8, 6.5], [4.4, 3.5], [5.0, 2.4], [12.22, 2.2]])
F_nd = C([[0, 2.0], [1.0, 2.4], [4.0, 2.6], [8.0, 2.4], [12.22, 2.1]])
# the intakes' trunks: a half round scoop on either shoulder that sinks into the body's side under the fin's root
T_cy = lvl([[LIP, 1.17], [5.0, 1.2], [6.5, 1.22], [T_END, 1.25]])
T_cz = C([[LIP, 0.62], [4.6, 0.6], [5.5, 0.52], [6.5, 0.4], [T_END, 0.28]])
T_a = C([[LIP, 0.31], [4.6, 0.33], [5.5, 0.31], [6.5, 0.28], [T_END, 0.24]])
T_b = C([[LIP, 0.43], [4.6, 0.47], [5.5, 0.47], [6.5, 0.44], [T_END, 0.38]])


def f_prims(s, trunks=False):
    wl = float(F_wl(s))
    pr = [(wl, 0.0, float(F_hw(s)), float(F_top(s)) - wl, wl - float(F_bot(s)), float(F_nu(s)), float(F_nd(s)))]
    if trunks:
        pr.append((float(T_cy(s)), float(T_cz(s)), float(T_a(s)), float(T_b(s)), float(T_b(s)), 2.2, 2.2))
    return pr


def side_z(s, y):
    """Half the body's breadth at a station and a height (the trunks apart)."""
    cy, _, a, bu, bd, nu, nd = f_prims(s)[0]
    b, n = (bu, nu) if y >= cy else (bd, nd)
    return a * max(0.0, 1 - (abs(y - cy) / b) ** n) ** (1 / n)


def body_hw(s):
    """Half the breadth of all of it at a station, the trunks too."""
    if not LIP <= s <= T_END:
        return float(F_hw(s))
    return max(float(F_hw(s)), float(T_cz(s)) + float(T_a(s)))


# ---- the glass, narrower than the body, and the fairing that carries its line aft into the back: a long one,
# five quarters of a meter. `TOPLINE` is the height of both; the glass's own height is what is left over the sill
CAN_hw = C([[2.03, 0.10], [2.2, 0.27], [2.6, 0.39], [3.2, 0.42], [3.9, 0.41], [4.3, 0.36], [4.7, 0.25], [5.0, 0.15]])
TOPLINE = lvl([[2.03, 1.10], [2.3, 1.36], [2.6, 1.56], [2.9, 1.72], [3.18, 1.79], [3.5, 1.80], [3.9, 1.75], [4.4, 1.685], [4.85, 1.67], [5.0, 1.675]])
WS, C1, FAIR = (2.05, 2.62), (2.62, 3.9), 5.0
# where the pilot sits, and how fa18e_cockpit.py's seat is moved there
SEAT = 3.27
SEAT0, SEAT_E = 5.85, -0.47


def CAN_h(s):
    return max(0.012, float(TOPLINE(s)) - CAN_sill(s))


def CAN_sill(s):
    """The height at which the body is as wide as the glass: the glass stands on it."""
    wl, a, n = float(F_wl(s)), float(F_hw(s)), float(F_nu(s))
    k = min(0.98, float(CAN_hw(s)) / a)
    return wl + (float(F_top(s)) - wl) * (1 - k**n) ** (1 / n) - 0.015


# ---- the wing: a delta whose leading edge is swept 41.6 degrees and whose trailing edge is nearly straight,
# low on the body, the tips rounded; it rises a little toward the tips
Y_W, DIH = HB + 0.22, 0.047


def tip(z):
    """How much of the tip's round is reached at z: 0 inboard of it, 1 at the tip."""
    t = min(1.0, max(0.0, (z - ZT) / (SPAN - ZT)))
    return 1 - math.sqrt(1 - t * t)


def wing_le(z):
    return 3.783 + 0.887 * z + 0.62 * tip(z)


def wing_te(z):
    return 8.64 - 0.03 * z - 0.05 * tip(z)


def wing_c(z):
    return wing_te(z) - wing_le(z)


def wst(z):
    return dict(le=(X(wing_le(z)), Y_W + DIH * z, z), chord=wing_c(z), t=0.08 - 0.03 * z / SPAN, up=UP)


def under(z, s):
    """The height of the wing's lower skin at z, station s."""
    st = wst(z)
    return onchord(st, (s - wing_le(z)) / st["chord"], -1)[1]


def u_slat(z):
    """The slat's share of the chord: it is nearly as deep at the tip as at its root."""
    return (0.36 - 0.04 * (z - ZS) / (ZT - ZS)) / wing_c(z)


def u_flap(z):
    return 1 - 0.70 / wing_c(z)


def u_ail(z):
    return 1 - 0.48 / wing_c(z)


def tst(k):
    """The tailplane's section, k from its root (0) to its tip (1): on the fin, over the tailpipe."""
    r = 0.25 * (1 - math.sqrt(1 - max(0.0, (k - 0.88) / 0.12) ** 2))
    return dict(le=(X(10.1 + 1.52 * k + r), HB + 2.05, 0.06 + 1.74 * k), chord=2.12 - 1.54 * k - r, t=0.05, up=UP)


# ---- the fin: its leading edge a straight line, its trailing edge upright, the top cut level
FIN_TOP, FTE, RUD_S = 4.15, 12.19, 11.69


def fle(h):
    """The station of the fin's leading edge at a height over the belly's line."""
    t = min(1.0, max(0.0, (h - 3.95) / (FIN_TOP - 3.95)))
    return 6.62 + 1.143 * h + 0.4 * (1 - math.sqrt(1 - t * t))


def fte(h):
    """Its trailing edge: upright where the rudder is, and under the rudder it runs forward to the tailpipe."""
    return FTE if h >= 2.52 else END + 0.17 + (FTE - END - 0.17) * max(0.0, (h - 2.0) / 0.52)


def fst(h):
    return dict(le=(X(fle(h)), HB + h, 0), chord=fte(h) - fle(h), t=0.045, up=(0, 0, 1))


def u_rud(h):
    return (RUD_S - fle(h)) / (FTE - fle(h))


# the pylons under the wing: meters out, the stations each runs between, how deep, the hard point's station
PYLONS = {"in": (1.92, 5.7, 7.3, 0.2, 6.2), "out": (3.08, 6.75, 7.95, 0.16, 7.25)}
CENTER = 5.9

# ---------------------------------------------------------------- the body
FRONT = [0.012, 0.03, 0.07, 0.13, 0.22, 0.34, 0.5, 0.7, 0.95, 1.25, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6, LIP]
MIDDLE = [LIP, 4.15, 4.4, 4.8, 5.3, 5.9, 6.5, 7.1, T_END]
AFT = [T_END, 8.2, 8.8, 9.4, 10.0, 10.6, 11.0, 11.35, END]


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
    m.loft(hull(FRONT, f_prims, wl, 18, 16))
    m.loft(hull(MIDDLE, lambda s: f_prims(s, True), wl, 24, 18))
    m.loft(hull(AFT, f_prims, wl, 16, 14))

    def side(sgn, _):
        # the intake: a tall oval on the body's shoulder, half of it in the body's side, whose mouth leans
        # forward — its top ahead of its foot; a lip round the dark mouth
        cy, cz, a, b = float(T_cy(LIP)), float(T_cz(LIP)), float(T_a(LIP)), float(T_b(LIP))
        rk = math.tan(RAKE * DEG)

        def oval(d, k, rake=1.0):
            out = []
            for t in ang(24):
                u, v = k * b * math.sin(t), k * a * math.cos(t)
                out.append((X(LIP + d) + rake * (u + b) * rk, cy + u, cz + v))
            return out

        # red, as a warning: a material of its own — painted in the skin, the body's side beside it was red too.
        # It begins on the trunk's own first frame, a hair wider than that (the A-6A's lesson)
        m.use(mat("lip", 0x9C3A33, 0.5))
        m.loft([oval(0.004, 1.012, 0.0), oval(0.0, 1.012), oval(-0.05, 1.0), oval(-0.065, 0.97), oval(-0.06, 0.93), oval(-0.02, 0.9)], capA=False, capB=False)
        m.use(mat("dark"))
        m.plate(oval(-0.025, 0.915), (-0.01, 0, 0))

    m.mirror(side)
    # the tailpipe
    c = (X(END - 0.03), (float(F_top(END)) + float(F_bot(END))) / 2, 0)
    m.use(mat("nozzle", 0x4A4743, 0.45, metal=0.8))
    m.spin(c, (-1, 0, 0), [(0, 0.34), (0.2, 0.31), (0.19, 0.27), (0.02, 0.295)], 16, capA=False, capB=False)
    m.use(mat("dark"))
    m.spin((c[0] - 0.05, c[1], c[2]), (-1, 0, 0), [(0, 0.28), (0.01, 0.28)], 14)
    m.obj("body")


# ---------------------------------------------------------------- the wing
def rings(zs, u0, u1, n, nose=False):
    """Sections of the wing at `zs`, each over its own shares of the chord (`u0`, `u1`: numbers, or of z)."""
    f = lambda u, z: u(z) if callable(u) else u
    return [wsect(wst(z), f(u0, z), f(u1, z), n, nose) for z in zs]


def build_wings():
    clear(["body.wing", "wing", "slat", "flap", "ail"])
    P = mat("paint")
    m = Mesh()
    m.use(P)
    m.mirror(lambda sgn, side: m.loft(rings((0, SIDE + 0.01), 0, 1, 10)))
    m.obj("body.wing")
    # a hair off the chord's own line, so that what moves does not lie in what stands
    gap = lambda u, d: (lambda z: u(z) + d / wing_c(z))
    slide = vunit((0.748, -0.33, 0.663))
    for sgn, side in SIDES:

        def outer(m):
            m.use(P)
            m.loft(rings((SIDE, ZS), 0, 1, 10))
            m.loft(rings((ZS, ZF), u_slat, 1, 8))
            m.loft(rings((ZF, ZT), u_slat, u_ail, 8))
            m.loft(rings((ZT, 3.97, 4.05, 4.11, 4.155, SPAN - 0.004), 0, 1, 10))
            # the fairing the main leg lies in, under the wing ahead of the wheel
            m.ball((X(6.2), under(LEG_Z - 0.05, 6.2) - 0.02, LEG_Z - 0.05), 1.35, 0.085, 0.13, 10)
            m.use(mat("lamp_green" if sgn > 0 else "lamp_red", 0x1F9A4F if sgn > 0 else 0xB5302A, 0.3, emit=1.5))
            st = wst(SPAN - 0.03)
            m.box(vadd(onchord(st, 0.4), (0, 0, 0.02)), 0.06, 0.02, 0.012)

        a = wst(SIDE)
        w = sided("wing" + side, sgn, outer, onchord(a, 0.4), (-1, 0, 0))
        # the slat: it hangs out and down on its tracks by its own weight, and the air pushes it home
        s0 = wst(ZS + 0.012)
        sl = sided("slat" + side, sgn, lambda m: (m.use(P), m.loft(rings((ZS + 0.012, ZT - 0.012), 0, gap(u_slat, -0.006), 6))), onchord(s0, u_slat(ZS)), None, w)
        sl["axis"] = [float(v) for v in PZ(slide, sgn)]
        sl["slide"] = True

        # the flap is split: only the lower skin goes down
        def flap(m):
            m.use(P)
            za, zb = SIDE + 0.03, ZF - 0.015
            q = [onchord(wst(z), u, -1) for z, u in ((za, u_flap(za) + 0.002), (za, 0.995), (zb, 0.995), (zb, u_flap(zb) + 0.002))]
            m.plate(q, (0, -0.02, 0))

        fa, fb = wst(SIDE + 0.03), wst(ZF - 0.015)
        hf = vunit(vsub(onchord(fb, u_flap(ZF - 0.015), -1), onchord(fa, u_flap(SIDE + 0.03), -1)))
        sided("flap" + side, sgn, flap, onchord(fa, u_flap(SIDE + 0.03), -1), hf, w)
        aa, ab = wst(ZF + 0.012), wst(ZT - 0.012)
        ha = vunit(vsub(onchord(ab, u_ail(ZT - 0.012)), onchord(aa, u_ail(ZF + 0.012))))
        sided("ail" + side, sgn, lambda m: (m.use(P), m.loft(rings((ZF + 0.012, ZT - 0.012), gap(u_ail, 0.006), 1, 5, True))), onchord(aa, u_ail(ZF + 0.012)), ha, w)
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("slat", "ail"):
            bevel(ob)


# ---------------------------------------------------------------- the tail
def build_tail():
    clear(["body.fin", "stab", "rud"])
    P = mat("paint")
    for sgn, side in SIDES:
        sided("stab" + side, sgn, lambda m: (m.use(P), panel(m, [tst(k) for k in (0, 0.88, 0.94, 0.98, 1.0)], 0, 1, 8)), onchord(tst(0), 0.5), (0, 0, 1))
    m = Mesh()
    m.use(P)
    lo, hi = 2.52, 4.0
    panel(m, [fst(h) for h in (1.7, 2.0, 2.26, lo)], 0, 1, 9)
    m.loft([wsect(fst(h), 0, u_rud(h), 9) for h in (lo, hi)])
    panel(m, [fst(h) for h in (hi, 4.07, 4.12, FIN_TOP)], 0, 1, 9)
    # the fairing where the tailplane meets the fin
    m.ball((X(11.1), HB + 2.04, 0), 0.9, 0.11, 0.17, 10)
    m.obj("body.fin")
    m = Mesh()
    m.use(P)
    m.loft([wsect(fst(h), u_rud(h) + 0.006 / fst(h)["chord"], 1, 4, True) for h in (lo + 0.015, hi - 0.015)])
    m.obj("rud", (X(RUD_S), HB + lo, 0), (0, 1, 0))
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("rud", "stab"):
            bevel(ob)
    # the brakes on the body's sides, behind the wing: each a curved plate hinged at its forward edge
    s0, s1, y0, y1 = 8.85, 10.0, HB + 0.70, HB + 1.23
    for sgn, side in SIDES:

        def plate(m):
            m.use(P)
            rs = []
            for s in [s0 + (s1 - s0) * i / 5 for i in range(6)]:
                ys = [y0 + (y1 - y0) * j / 4 for j in range(5)]
                rs.append([(X(s), y, side_z(s, y) + 0.014) for y in ys] + [(X(s), y, side_z(s, y) + 0.002) for y in reversed(ys)])
            m.loft(rs)

        sided("brake" + side, sgn, plate, (X(s0), (y0 + y1) / 2, side_z(s0, (y0 + y1) / 2)), (0, 1, 0))


# ---------------------------------------------------------------- the cockpit
def build_cockpit():
    clear(["body.cockpit", "body.windscreen", "canopy", "pilot"])
    P = mat("paint")
    trim = mat("trim")
    mat("seat", 0x2A2D2F, 0.8)
    m = Mesh()
    glass(m, WS[0], WS[1])
    bow(m, WS[1] - 0.07, WS[1] + 0.005)
    # the back behind the glass begins inside the last frame's thickness and is closed there by a wall
    m.use(P)
    s0 = C1[1] - 0.03
    ss = [s0 + (FAIR - s0) * i / 12 for i in range(13)]
    m.loft([can_arc(s, 0.985, 12) for s in ss], capA=False, capB=False, closed=False)
    m.plate(can_arc(s0, 0.98, 12), (-0.02, 0, 0))
    m.obj("body.windscreen")

    a, b = C1
    m = Mesh()
    glass(m, a + 0.06, b - 0.06)
    bow(m, a, a + 0.07)
    bow(m, b - 0.07, b)
    for sgn, _ in SIDES:
        rs = []
        for s in [a + (b - a) * i / 6 for i in range(7)]:
            y, z = CAN_sill(s), float(CAN_hw(s))
            rs.append([(X(s), y - 0.02, z - 0.02), (X(s), y + 0.06, z - 0.03), (X(s), y + 0.06, z + 0.012), (X(s), y - 0.02, z + 0.018)])
        m.use(P)
        m.loft([[PZ(p, sgn) for p in (r if sgn > 0 else r[::-1])] for r in rs])
    # it opens upward about its rear
    m.obj("canopy", (X(b), CAN_sill(b) + CAN_h(b) * 0.8, 0), (0, 0, 1))

    # what is under the glass, fixed: a dark deck, the seat, the hood over the panel
    m = Mesh()
    m.use(mat("cockpit", 0x1B1D1F, 0.85))
    ss = [2.18 + (3.88 - 2.18) * i / 8 for i in range(9)]
    m.loft([[(X(s), float(F_top(s)) + 0.012, -float(CAN_hw(s)) + 0.05), (X(s), float(F_top(s)) + 0.012, float(CAN_hw(s)) - 0.05)] for s in ss], capA=False, capB=False, closed=False)
    seat_at(m, SEAT - SEAT0, SEAT_E)
    y = float(F_top(SEAT - 0.75))
    m.use(trim)
    prof(m, [(SEAT - 0.98, y + 0.02), (SEAT - 0.62, y + 0.2), (SEAT - 0.56, y + 0.16), (SEAT - 0.92, y)], 0.3)
    m.obj("body.cockpit", sharp=25)
    m = Mesh()
    crewman(m, SEAT - SEAT0, True, SEAT_E)
    m.obj("pilot")


# ---------------------------------------------------------------- the undercarriage and the hook
def nose_axle():
    """The height of the nose wheel's axle with the body level: so much that the wheel stands on the deck once
    the aircraft has been turned nose up about the main wheels' axle."""
    t = THETA * DEG
    return R_MAIN + (R_NOSE - R_MAIN - (X(NOSE_S) - X(MAIN[0])) * math.sin(t)) / math.cos(t)


def build_gear():
    clear(["gear", "noseGear", "hook"])
    W, ST, TR = mat("gear"), mat("steel"), mat("trim")
    top = (X(MAIN[0]), under(LEG_Z, MAIN[0]) + 0.04, LEG_Z)
    hub = (X(MAIN[0]), R_MAIN, MAIN[1])

    def leg(m):
        knee = (top[0], R_MAIN, LEG_Z)
        m.use(W)
        m.tube(top, vmix(top, knee, 0.55), 0.06, 0.055, 10)
        m.tube((X(MAIN[0] - 0.6), top[1] - 0.01, LEG_Z), vmix(top, knee, 0.45), 0.028, 0.028, 8)
        # the door that hangs inboard of the wheel
        z = MAIN[1] - 0.22
        yw = under(z, 6.3) - 0.01
        m.plate([(X(5.85), yw, z), (X(6.9), yw, z), (X(6.88), yw - 0.4, z - 0.03), (X(6.0), yw - 0.4, z - 0.03)], (0, 0, 0.012))
        m.use(ST)
        m.tube(vmix(top, knee, 0.5), knee, 0.042, 0.042, 8)
        m.tube(knee, hub, 0.035, 0.035, 8)
        wheel(m, hub, R_MAIN, 0.16, 20)

    for sgn, side in SIDES:
        sided("gear" + side, sgn, leg, top, (0, 0, 1))

    # the nose leg: a long one, raked a little forward, with one wheel in a fork
    m = Mesh()
    yn = nose_axle()
    piv = (X(NOSE_PIVOT), HB + 0.1, 0)
    axle = (X(NOSE_S), yn, 0)
    mid = vmix(piv, axle, 0.6)
    m.use(W)
    m.tube(piv, mid, 0.055, 0.05, 10)
    m.tube((X(NOSE_PIVOT + 0.75), HB + 0.04, 0), vmix(piv, axle, 0.42), 0.026, 0.026, 8)
    # its doors: two leaves that hang open beside it
    for z in (-0.12, 0.12):
        m.plate([(X(NOSE_PIVOT - 0.05), HB - 0.005, z), (X(1.7), HB - 0.005, z), (X(1.75), HB - 0.26, z * 1.25), (X(NOSE_PIVOT - 0.1), HB - 0.26, z * 1.25)], (0, 0, 0.01 if z > 0 else -0.01))
    m.use(ST)
    m.tube(mid, vadd(axle, (0, 0.3, 0)), 0.038, 0.038, 8)
    m.path([vadd(axle, (0, 0.3, 0)), vadd(axle, (0, 0.27, 0.09)), vadd(axle, (0, 0, 0.09))], 0.028, 8)
    m.tube(vadd(axle, (0, 0, 0.1)), vadd(axle, (0, 0, -0.03)), 0.022, 0.022, 8)
    wheel(m, axle, R_NOSE, 0.12, 16)
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball(vadd(mid, (0.07, 0.05, 0)), 0.045, 0.05, 0.05, 8)
    m.obj("noseGear", piv, (0, 0, 1))

    # the hook lies along the belly behind the wing
    m = Mesh()
    m.use(TR)
    a, b = (X(8.85), float(F_bot(8.85)) - 0.03, 0), (X(10.72), float(F_bot(10.72)) - 0.05, 0)
    m.tube(a, b, 0.04, 0.03, 8)
    m.use(ST)
    m.box((b[0] - 0.05, b[1] - 0.02, 0), 0.07, 0.035, 0.04)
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
        m.mirror(lambda sgn, side: m.loft([[(X(s), yy, z + w) for yy, w in ((y + 0.1, -t), (y + 0.1, t), (y - d, t * 0.7), (y - d, -t * 0.7))] for s, t, d in ((s0, 0.012, 0.03), (s0 + 0.4, 0.045, dep), (s1 - 0.4, 0.045, dep), (s1, 0.012, 0.04))]))
    yc = float(F_bot(CENTER))
    m.loft([[(X(s), yy, w) for yy, w in ((yc + 0.05, -t), (yc + 0.05, t), (yc - d, t * 0.7), (yc - d, -t * 0.7))] for s, t, d in ((CENTER - 0.8, 0.012, 0.02), (CENTER - 0.4, 0.05, 0.12), (CENTER + 0.7, 0.05, 0.12), (CENTER + 1.1, 0.012, 0.02))])
    m.obj("pylons")
    for sgn, side in SIDES:
        for k in PYLONS:
            hard(k + side, PZ(at[k], sgn))
    hard("center", (X(CENTER), yc - 0.125, 0))


# ---------------------------------------------------------------- the small things
def build_bits():
    clear(["body.bits"])
    m = Mesh()
    # the probe it is fueled through in the air: fixed, a long straight pipe along the starboard side of the nose
    m.use(mat("gear"))
    foot = (X(3.3), HB + 0.47, side_z(3.3, HB + 0.47) - 0.02)
    m.path([foot, (X(2.7), HB + 0.45, 0.59), (X(1.0), HB + 0.41, 0.56), (X(-0.6), HB + 0.38, 0.55)], [0.034, 0.032, 0.03, 0.028], 8)
    for s in (0.95, 2.0):
        y = HB + 0.41
        m.tube((X(s + 0.12), y, side_z(s + 0.12, y) - 0.02), (X(s), y, 0.56), 0.016, 0.016, 6)
    m.use(mat("steel"))
    m.tube((X(-0.6), HB + 0.38, 0.55), (X(-0.72), HB + 0.38, 0.55), 0.028, 0.042, 8)
    # the two guns in the wing's roots
    m.use(mat("trim"))
    for z in (-0.74, 0.74):
        y = Y_W + DIH * 0.74
        m.tube((X(wing_le(0.74) + 0.25), y, z), (X(wing_le(0.74) - 0.3), y, z), 0.022, 0.022, 8)
    # the aerials on its back and under the nose
    for s, up in ((5.7, 1), (1.3, -1), (9.6, -1)):
        y = float(F_top(s)) - 0.02 if up > 0 else float(F_bot(s)) + 0.02
        m.plate([(X(s), y, -0.008), (X(s + 0.3), y, -0.008), (X(s + 0.27), y + 0.16 * up, -0.008), (X(s + 0.15), y + 0.16 * up, -0.008)], (0, 0, 0.016))
    # the lamps: on the fin's top, on the back
    m.use(mat("lamp", 0xE8E6DA, 0.25, emit=1.5))
    m.ball((X(FTE - 0.02), HB + FIN_TOP - 0.25, 0), 0.035, 0.035, 0.035, 8)
    m.use(mat("lamp_red", 0xB5302A, 0.3, emit=1.5))
    m.ball((X(6.6), float(F_top(6.6)) - 0.02, 0), 0.055, 0.045, 0.055, 8)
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
        words["number"] = letters(body, out, sgn, 0, NUMBER, 3, 0.85, HB + 0.2, 0.24, na=2, nb=3)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 9, 8.95, HB + 1.36, 0.16)
        words["ship"] = letters(body, out, sgn, 2, SHIP, 10, 10.15, HB + 1.05, 0.11)
    words_obj("names", out, m, words)
    pose(was)


# ---------------------------------------------------------------- the paint
FRAMES = [0.52, 1.8, 2.62, 3.9, 4.6, 5.6, 6.6, 7.95, 8.82, 9.8, 10.75, 11.4]
RIBS = [SIDE, 1.25, ZS, ZF, 3.2, ZT]
GRAY, WHITE, BLACK, METAL, RADOME = 0xA4A8A0, 0xE6E6E0, 0x1B1C1E, 0x6E6C67, 0x1E1F21
# the squadron's own colors, on the fin
FIRST, SECOND = 0xC2571A, 0x1B1C1E


def draw_lines(ln):
    for tr in (t_top, t_bot):
        for s in FRAMES:
            pl(ln, tr, [(s, 0), (s, body_hw(s) + 0.02)], 1.15, 0.8)
        pl(ln, tr, [(wing_le(z) + u_slat(z) * wing_c(z), z) for z in (ZS, ZT)], 1.2, 0.85)
        pl(ln, tr, [(wing_le(z) + u_ail(z) * wing_c(z), z) for z in (ZF, ZT)], 1.2, 0.85)
        for z in RIBS:
            pl(ln, tr, [(wing_le(z), z), (wing_te(z), z)], 1.1, 0.6)
        # the tailplane: its elevator and two ribs
        pl(ln, tr, [(11.86, 0.1), (11.86, 1.74)], 1.2, 0.85)
        for k in (0.35, 0.7):
            st = tst(k)
            pl(ln, tr, [(L / 2 - st["le"][0], st["le"][2]), (L / 2 - st["le"][0] + st["chord"], st["le"][2])], 1.1, 0.6)
    # from above: the spoilers ahead of the flaps, the doors on the back
    q = [(wing_le(z) + u * wing_c(z), z) for z, u in ((SIDE, 0.7), (ZF, 0.62), (ZF, u_flap(ZF)), (SIDE, u_flap(SIDE)))]
    pl(ln, t_top, q + q[:1], 1.1, 0.7)
    box(ln, t_top, 5.2, 6.4, 0.0, 0.3)
    # from below: the flap, the wheels' wells and the legs' troughs, the nose wheel's doors, the engine's doors
    pl(ln, t_bot, [(wing_le(z) + u_flap(z) * wing_c(z), z) for z in (SIDE, ZF)], 1.2, 0.85)
    box(ln, t_bot, 4.9, 6.1, 0.7, 1.3, 1.3, 0.9)
    box(ln, t_bot, 6.1, 7.0, LEG_Z - 0.12, LEG_Z + 0.08, 1.2, 0.9)
    box(ln, t_bot, 0.55, 1.65, 0.0, 0.2, 1.2, 0.9)
    box(ln, t_bot, 1.65, NOSE_PIVOT, 0.0, 0.08, 1.2, 0.9)
    box(ln, t_bot, 7.3, 8.7, 0.0, 0.42)
    # from the side: the frames, the doors, the brake, the fin's ribs, the rudder with its ribs outside
    for s in FRAMES:
        pl(ln, t_side, [(s, float(F_bot(s)) - 0.02), (s, float(F_top(s)) + 0.02)], 1.15, 0.8)
    pl(ln, t_side, [(s, float(F_wl(s))) for s in np.arange(0.6, 11.6, 0.4)], 1.1, 0.5)
    box(ln, t_side, 0.9, 1.7, HB + 0.1, HB + 0.5)
    box(ln, t_side, 4.9, 7.6, HB + 0.5, HB + 1.1)
    box(ln, t_side, 8.85, 10.0, HB + 0.70, HB + 1.23, 1.3, 0.9)
    for h in (2.6, 3.1, 3.6):
        pl(ln, t_side, [(fle(h), HB + h), (RUD_S, HB + h)], 1.1, 0.6)
    pl(ln, t_side, [(RUD_S, HB + 2.52), (RUD_S, HB + 4.0), (FTE, HB + 4.0)], 1.3, 0.9)
    for i in range(9):
        h = 2.62 + 0.16 * i
        pl(ln, t_side, [(RUD_S + 0.05, HB + h), (FTE - 0.02, HB + h)], 1.6, 0.7)


def build_paint():
    sk = skin_begin(47, GRAY, draw_lines)
    quad = lambda s0, s1, a0, a1: [(s0, a0), (s1, a0), (s1, a1), (s0, a1)]
    # gray over white: all that looks down, the body's sides below a line that rises aft — along the trunks it
    # runs above their undersides, which look down and are white: lower, the line was a row of steps there
    skin_mark(sk, t_bot, quad(-0.2, L + 0.2, 0, 4.4), WHITE)
    skin_mark(sk, t_side, [(0.3, HB - 0.3), (L, HB - 0.3), (L, HB + 1.5), (10.0, HB + 1.1), (8.0, HB + 0.95), (4.0, HB + 0.95), (3.6, HB + 0.62), (0.3, HB + 0.28)], WHITE)
    # white too: the ailerons and the elevators from above, the rudder
    skin_mark(sk, t_top, [(wing_le(z) + u_ail(z) * wing_c(z) + 0.01, z) for z in (ZF, ZT)] + [(wing_te(z) + 0.03, z) for z in (ZT, ZF)], WHITE)
    skin_mark(sk, t_top, quad(11.86, L + 0.05, 0.1, 1.85), WHITE)
    skin_mark(sk, t_side, quad(RUD_S, FTE + 0.03, HB + 2.53, HB + 3.99), WHITE)
    # the radome dark; a dark panel ahead of the windscreen, against the glare
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, quad(0, 0.52, 0, 0.4), RADOME, 1.0, 0.42)
    skin_mark(sk, t_side, quad(0, 0.52, HB - 0.1, HB + 0.7), RADOME, 1.0, 0.42)
    skin_mark(sk, t_top, [(0.52, 0), (0.52, 0.16), (2.0, 0.24), (2.0, 0)], BLACK, 0.9, 0.8)
    # bare metal round the tailpipe
    skin_mark(sk, t_side, quad(11.4, END + 0.05, HB + 1.1, HB + 2.02), METAL, 0.9, 0.4)
    for tr in (t_top, t_bot):
        skin_mark(sk, tr, quad(11.4, END + 0.05, 0, 0.45), METAL, 0.9, 0.4)
    # the squadron's colors: the fin's cap, a line under it, and a band across the rudder
    for h0, h1, c in ((3.72, FIN_TOP + 0.03, FIRST), (3.62, 3.69, SECOND)):
        skin_mark(sk, t_side, [(fle(h0) - 0.03, HB + h0), (FTE + 0.03, HB + h0), (FTE + 0.03, HB + h1), (fle(h1) - 0.03, HB + h1)], c)
    skin_mark(sk, t_side, quad(RUD_S, FTE + 0.03, HB + 3.1, HB + 3.3), FIRST)
    # our own mark: on the wings from above and from below, on the body under the fin
    for tr in (t_top, t_bot):
        skin_emblem(sk, tr, wing_le(2.9) + 1.0, 2.9, 0.42, 0x23324A)
    skin_emblem(sk, t_side, 8.3, HB + 1.42, 0.2, 0x23324A)
    # where they walk, on the wing's root
    skin_mark(sk, t_top, [(wing_le(0.7) + 0.6, 0.7), (wing_le(0.7) + 3.4, 0.7), (wing_le(1.3) + 2.8, 1.3), (wing_le(1.3) + 0.6, 1.3)], 0x6F736F, 0.85, 0.85)
    return skin_end(sk)


# ---------------------------------------------------------------- as it stands on deck
def build_stance():
    """Turn the whole aircraft nose up about the main wheels' axle: every part's points, its pivot and its
    axis, once. The hard points are told the angle (`pitch`): what hangs there leans with it."""
    t = THETA * DEG
    c, sn = math.cos(t), math.sin(t)
    x0, y0 = X(MAIN[0]), R_MAIN
    turn = lambda p: (x0 + (p[0] - x0) * c - (p[1] - y0) * sn, y0 + (p[0] - x0) * sn + (p[1] - y0) * c, p[2])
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
        if ob.get("hard"):
            ob["pitch"] = float(THETA)
        ob["stood"] = True
    for ob in obs:
        ob.location = to_b(vsub(ob["pivot"], ob.parent["pivot"] if ob.parent else (0, 0, 0)))
    pose(was)
