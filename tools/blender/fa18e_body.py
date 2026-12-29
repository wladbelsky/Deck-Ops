"""The fuselage as one skin.

Every station's section is the smooth union of a few rounded boxes (the core, the deck between the engines, the
two nacelles, the leading-edge extension), found along rays from a point inside and laid out again by length and
curvature — so the nacelles, the extensions and the spine run into the body with fillets and not with creases.
Then Blender's booleans cut what is hollow: the cockpit and the wheels' wells. An intake is a box of its own."""

# ---- the core: the nose, the cockpit's section, the spine. Stations (meters aft of the nose's point) and heights
# over the deck are read off a three-view of the F/A-18F and laid over the model again (CLAUDE.md says which);
# the single-seater's back behind its shorter canopy has no drawing of its own
END = 16.6
F_top = C(
    [
        [0, 1.89],
        [0.25, 2.06],
        [0.75, 2.24],
        [1.25, 2.39],
        [2, 2.57],
        [2.5, 2.7],
        [3, 2.8],
        [3.25, 2.86],
        # under the glass: a hand's breadth over the canopy's sill, where the body is as wide as the glass
        [3.5, 2.93],
        [4.45, 3.0],
        [5.8, 3.17],
        [6.5, 3.26],
    ]
    # behind the glass the canopy's line runs down into the spine: a seat further aft on a two-seater
    + ([[7.6, 3.3], [8.0, 3.27], [8.5, 3.18], [9, 3.15]] if TWO else [[6.9, 3.31], [7.15, 3.34], [7.4, 3.35], [8.0, 3.27], [8.5, 3.2], [9, 3.15]])
    + [
        [9.5, 3.09],
        [10, 3.07],
        [11, 3.02],
        [12, 2.94],
        [13, 2.81],
        [14, 2.72],
        [15, 2.63],
        [16, 2.54],
        [END, 2.47],
    ]
)
F_bot = C(
    [
        [0, 1.89],
        [0.25, 1.74],
        [0.5, 1.7],
        [1, 1.63],
        [1.5, 1.59],
        [2, 1.58],
        [3.6, 1.57],
        [7.2, 1.53],
        # the keel deepens between the intakes
        [7.9, 1.38],
        [9, 1.34],
        [13, 1.3],
        [15, 1.4],
        [END, 1.55],
    ]
)
F_wl = C([[0, 1.89], [0.8, 1.96], [2.8, 2.15], [4.6, 2.3], [7.0, 2.35], [9.0, 2.4], [13, 2.3], [END, 2.1]])
F_hw = C(
    [
        [0, 0.002],
        [0.25, 0.15],
        [0.5, 0.26],
        [0.75, 0.33],
        [1, 0.41],
        [1.5, 0.48],
        [2, 0.5],
        [3, 0.52],
        [4, 0.55],
        [4.6, 0.57],
        [9.5, 0.57],
        [11, 0.55],
        [13, 0.5],
        [15, 0.42],
        [END, 0.35],
    ]
)
F_eu = C([[0, 2], [2.6, 2], [3.6, 3.2], [7.8 if TWO else 6.7, 3.4], [9.3 if TWO else 8.2, 2.3], [END, 2.2]])
F_ed = C([[0, 2], [2.5, 2.1], [4.5, 2.7], [END, 2.6]])

# ---- the deck between the spine, the engines and the wings: it begins behind the intakes' lips
D_S0 = 8.6
D_hw = C([[8.6, 0.5], [9.2, 1.3], [9.8, 1.45], [13.5, 1.4], [15, 1.25], [END, 1.02]])


def D_y(s):
    return 2.36 - 0.12 * float(sm(13, END, s))


# ---- the nacelles, from the intakes' lips to the nozzles: a box under the extension at the lip, round at the end.
# The body's one skin takes a nacelle in from N_U on; ahead of that the intake is a box of its own (`intake`)
N_S0, N_S1, N_U = 8.2, END, 10.38
N_zc = C([[8.2, 1.06], [9.2, 0.98], [10.5, 0.8], [12, 0.72], [14.4, 0.68], [15.5, 0.6], [END, 0.55]])
N_yc = C([[8.2, 1.82], [8.5, 1.8], [9.1, 1.75], [9.7, 1.7], [13, 1.7], [14, 1.77], [15, 1.835], [16, 1.92], [END, 1.98]])
N_hw = C([[8.2, 0.34], [9.2, 0.38], [10.5, 0.5], [12, 0.55], [14.4, 0.57], [15.5, 0.52], [END, 0.47]])
N_hh = C([[8.2, 0.47], [8.5, 0.5], [9.1, 0.55], [9.7, 0.6], [13, 0.6], [14, 0.55], [15, 0.525], [16, 0.5], [END, 0.47]])
N_e = C([[8.2, 7], [9.4, 6], [10.5, 4.5], [12, 3.4], [14, 2.7], [15.5, 2.2], [END, 2]])
# the lip is raked two ways: its lower edge lies 0.85 m further aft than its upper one, its outer end 0.3 m
# further aft than its inner one; the skin behind it is drawn back with it and comes true by RAKE_END
RAKE_END = 10.4

# ---- the leading-edge extensions: thin, sharp at the edge, from beside the cockpit to the wing
LEX_S0, LEX_S1 = 4.45, 10.6
LEX_hw = C(
    [
        [4.45, 0.45],
        [4.6, 0.57],
        [5.0, 0.76],
        [6.0, 1.2],
        [7.0, 1.53],
        [8.0, 1.77],
        [9.0, 1.86],
        [9.3, 1.92],
        [9.6, 2.0],
        [10.0, 1.85],
        # its end is inside the wing and the deck
        [10.6, 1.3],
    ]
)


def LEX_y(s):
    """The extension's plane: it rises a little beside the cockpit and comes down onto the wing's upper skin."""
    return 2.54 + 0.06 * float(sm(4.5, 8, s)) - 0.07 * float(sm(8.8, 9.9, s))


def prims(s):
    """The section at station s: [(cy, cz, a, bu, bd, nu, nd)] — a rounded box each, mirrored if off the middle."""
    wl = F_wl(s)
    out = [(wl, 0, F_hw(s), F_top(s) - wl, wl - F_bot(s), F_eu(s), F_ed(s))]
    if D_S0 <= s:
        # square shoulders while the wing stands against them: the wing's skin meets a wall, not a rounding
        out.append((D_y(s), 0, D_hw(s), 0.28, 0.3 - 0.1 * float(sm(11, 14, s)), 7 - 2.5 * float(sm(13.2, 15, s)), 4.5 - 1.5 * float(sm(12, 15, s))))
    if s >= N_U:
        out.append((N_yc(s), N_zc(s), N_hw(s), N_hh(s), N_hh(s), N_e(s), N_e(s)))
    if LEX_S0 <= s <= LEX_S1:
        # thin beside the cockpit, deep where it takes the wing's leading edge in
        out.append((LEX_y(s), 0, LEX_hw(s), 0.06, 0.05 + 0.13 * float(sm(7.6, 9.0, s)), 1.5, 1.5))
    return out


def origin_y(s):
    """Where the rays start: inside every section, and on the extension's plane while there is one."""
    if s < LEX_S0:
        return F_wl(s) + (LEX_y(s) - F_wl(s)) * float(sm(3.2, LEX_S0, s))
    return LEX_y(s) + (2.0 - LEX_y(s)) * float(sm(LEX_S1, 13, s))


def outline(s, nr=420):
    """The starboard half of the section, densely: [(y, z)] from the top's middle to the bottom's."""
    return outline_of(prims(s), origin_y(s), nr)


def rake(u, y, z):
    """How far aft a point of the intake's box is pushed: the lip lies in one leaning plane, the lower and the
    outer edges further aft, and the box behind it comes square by RAKE_END."""
    f = max(0.0, 1 - (u - N_S0) / (RAKE_END - N_S0))
    top = N_yc(N_S0) + N_hh(N_S0)
    zin = N_zc(N_S0) - N_hw(N_S0)
    return f * (0.95 * (top - y) + 0.44 * (z - zin))


KU, KL = 28, 26


def body_rings():
    ss = [0.03, 0.07, 0.13, 0.22, 0.35, 0.5, 0.7, 0.9]
    ss += [float(v) for v in np.arange(1.15, END - 0.1, 0.3) if abs(v - N_U) > 0.1]
    ss += [N_U - 0.002, N_U, END]
    ss.sort()
    rings = []
    mid = NTH // 2
    arcs = []
    for s in ss:
        o = outline(s)
        arcs.append((resample(o[: mid + 1], KU), resample(o[mid:], KL)))
    # the lines along the body are calmed apart on each side of the intakes' lips, where the section jumps
    cut = ss.index(N_U)
    for part in (0, 1):
        U = np.array([a[part][2] for a in arcs])
        U = np.vstack([calm(U[:cut]), calm(U[cut:])])
        for i, a in enumerate(arcs):
            arcs[i] = a[:part] + ((a[part][0], a[part][1], U[i]),) + a[part + 1 :]
    halves = []
    for s, (up, lo) in zip(ss, arcs):
        half = np.vstack([along(*up), along(*lo)[1:]])
        half[0, 1] = half[-1, 1] = 0
        halves.append(half)
    for s, half in zip(ss, halves):
        st = [(X(s), y, z) for y, z in half]
        rings.append(st + [(p[0], p[1], -p[2]) for p in reversed(st[1:-1])])
    return ss, rings


def sect(p, n=28, k=1.0):
    """A rounded box's own outline: [(y, z)], n points, scaled k about its middle."""
    cy, cz, a, bu, bd, nu, nd = p
    out = []
    for t in ang(n):
        c, s_ = math.cos(t), math.sin(t)
        e = nu if s_ >= 0 else nd
        b = bu if s_ >= 0 else bd
        out.append(
            (
                cy + k * b * math.copysign(abs(s_) ** (2 / e), s_),
                cz + k * a * math.copysign(abs(c) ** (2 / e), c),
            )
        )
    return out


def nac(s):
    return (N_yc(s), N_zc(s), N_hw(s), N_hh(s), N_hh(s), N_e(s), N_e(s))


def intake(m):
    """An intake's box, the starboard one: from its leaning lip back to where the body's skin takes the nacelle
    in; the duct light inside, dark at its end."""

    def ring(u, k):
        return [(X(u + rake(u, y, z)), y, z) for y, z in sect(nac(u), 36, k)]

    duct = [ring(u, k) for u, k in ((9.6, 0.84), (9.3, 0.87), (9.0, 0.89), (8.6, 0.9), (N_S0, 0.9))]
    m.use(mat("dark"))
    m.loft([duct[0]], capA=True, capB=False)
    m.use(mat("duct"))
    m.loft(duct, capA=False, capB=False)
    m.use(mat("paint"))
    m.loft([duct[-1]] + [ring(u, 1.004) for u in (N_S0, 8.5, 8.8, 9.2, 9.6, 10.0, RAKE_END)], capA=False, capB=True)


# ---- the cockpit: the canopy's sill and width (the glass is in fa18e_cockpit.py)
# the windscreen begins as a long shallow wedge out of the nose's top line (the user found a steeper one abrupt):
# about 24 degrees in the side view, a pointed arch from above. The glass is low and wide: 0.58 m over its sill
CAN_S0 = 3.2
CAN_NOSE_SILL = [[CAN_S0, 2.85], [3.5, 2.87], [4.45, 2.92], [5.8, 3.09], [6.5, 3.18]]
CAN_NOSE_W = [[CAN_S0, 0.03], [3.4, 0.22], [3.7, 0.33], [4.0, 0.39], [4.45, 0.43], [5.5, 0.48]]
CAN_NOSE_H = [[CAN_S0, 0.02], [3.5, 0.09], [4.0, 0.27], [4.45, 0.475], [5.0, 0.55], [5.5, 0.58]]
# how much higher the cockpit's furniture and whoever sits there are than fa18e_cockpit.py writes them
CAB_Y = 0.3
if TWO:
    # one long low line, as the drawing has it: down over the second seat and into the spine
    CAN_END, CAN_FAIR, TUB_S1 = 8.5, 0.75, 7.7
    CAN_sill = C(CAN_NOSE_SILL + [[7.6, 3.22], [8.0, 3.22], [8.5, 3.16]])
    CAN_hw = C(CAN_NOSE_W + [[6.5, 0.48], [7.3, 0.44], [7.8, 0.38], [8.1, 0.27], [8.5, 0.1]])
    CAN_h = C(CAN_NOSE_H + [[5.8, 0.57], [6.25, 0.49], [6.75, 0.4], [7.25, 0.29], [7.65, 0.2], [8.0, 0.1], [8.5, 0.02]])
    TUB_floor = C([[4.0, 2.4], [5.0, 2.3], [6.0, 2.3], [7.4, 2.3], [7.7, 2.42]])
else:
    CAN_END, CAN_FAIR, TUB_S1 = 7.4, 0.5, 6.85
    CAN_sill = C(CAN_NOSE_SILL + [[6.9, 3.24], [7.15, 3.29], [7.4, 3.33]])
    CAN_hw = C(CAN_NOSE_W + [[6.2, 0.46], [6.7, 0.38], [7.1, 0.24], [7.4, 0.08]])
    CAN_h = C(CAN_NOSE_H + [[5.8, 0.56], [6.25, 0.46], [6.6, 0.34], [6.9, 0.22], [7.15, 0.12], [7.4, 0.03]])
    TUB_floor = C([[4.0, 2.4], [5.0, 2.3], [6.0, 2.3], [6.6, 2.3], [6.85, 2.42]])
TUB_S0 = 4.02


def tub_cutter():
    m = Mesh()
    m.use(mat("cockpit"))
    rings = []
    for s in np.linspace(TUB_S0, TUB_S1, 18 if TWO else 12):
        w = max(0.12, CAN_hw(s) - 0.07)
        f = TUB_floor(s)
        rings.append([(X(s), 4.1, -w), (X(s), 4.1, w), (X(s), f, w * 0.86), (X(s), f, -w * 0.86)])
    m.loft(rings)
    return m.obj("_tub", sharp=20)


# the wheel wells: [station from, to, the roof's height], and the main ones' sides
WELL0 = (4.75, 6.45, 1.85)
WELL1 = (10.5, 11.95, 1.42, 1.0, 1.85)


def well_cutters():
    """The wheel wells: the nose leg's under the cockpit, the main legs' in the nacelles' lower outer corners."""
    out = []
    m = Mesh()
    m.use(mat("well"))
    s0, s1, y1 = WELL0
    m.plate([(X(s0), 0.6, -0.27), (X(s1), 0.6, -0.27), (X(s1), y1, -0.27), (X(s0), y1, -0.27)], (0, 0, 0.54))
    out.append(m.obj("_well0", sharp=20))
    s0, s1, y1, z0, z1 = WELL1
    for sgn in (1, -1):
        m = Mesh()
        m.use(mat("well"))
        m.plate(
            [PZ(p, sgn) for p in ((X(s0), 0.6, z0), (X(s1), 0.6, z0), (X(s1), y1, z0), (X(s0), y1, z0))],
            (0, 0, (z1 - z0) * sgn),
        )
        out.append(m.obj("_well%d" % sgn, sharp=20))
    return out


UPPER, LOWER, RADOME, WALK = hexc(0x69747D), hexc(0x8C979E), hexc(0x7A8085), hexc(0x4B5258)
SOOT = hexc(0x3C3D3D)


def body_paint(p, n):
    """Two grays by where a face looks, the radome, the walkways on the extensions, soot round the nozzles."""
    s = L / 2 - p[0]
    az = abs(p[2])
    t = float(sm(-0.45, -0.05, n[1] + (p[1] - 2.0) * 0.25))
    c = vmix(LOWER, UPPER, t)
    if s < 2.25:
        c = vmix(c, RADOME, 0.7)
    if 5.3 < s < 9.0 and 0.7 < az < 1.8 and n[1] > 0.85 and 2.44 < p[1] < 2.7:
        c = WALK
    if s > 15.4 and az < 1.3:
        c = vmix(c, SOOT, 0.55 * float(sm(15.4, 16.8, s)))
    return c


def build_body():
    clear(["body", "_"])
    ss, rings = body_rings()
    m = Mesh()
    m.use(mat("paint", 0x69747D, 0.55, vcol=True))
    nose = (X(0), float(F_top(0)), 0)
    n = len(rings[0])
    # the nose's tip: a fan to the first ring
    m.add([nose] + rings[0], [(0, 1 + (j + 1) % n, 1 + j) for j in range(n)])
    m.loft(rings, capA=False, capB=True)
    ob = m.obj("body")
    mat("duct", 0xC4C7C6, 0.35)
    mat("dark", 0x0C0D0E, 0.8)
    mat("cockpit", 0x2A2D2F, 0.7)
    mat("well", 0xBFC2C0, 0.5)
    boolean(ob, tub_cutter())
    for c in well_cutters():
        boolean(ob, c)
    finish(ob.data)
    paint(ob, body_paint)
    for sgn, side in SIDES:
        paint(sided("body.intake" + side, sgn, intake, sharp=30), body_paint)
    return ob
