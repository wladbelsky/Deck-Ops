"""The fuselage as one skin.

Every station's section is the smooth union of a few rounded boxes (the core, the deck between the engines, the
two nacelles, the leading-edge extension), found along rays from a point inside and laid out again by length and
curvature — so the nacelles, the extensions and the spine run into the body with fillets and not with creases.
Then Blender's booleans cut what is hollow: the intakes' ducts and the cockpit."""

# ---- the core: the nose, the cockpit's section, the spine (stations and heights as js/airframes.js has them)
F_top = C(
    [
        [0, 1.72],
        [0.15, 1.82],
        [0.8, 2.02],
        [1.8, 2.24],
        [2.8, 2.42],
        [3.6, 2.52],
        [4.6, 2.58],
        [5.6, 2.63],
    ]
    # the hump the canopy's rear sinks into: behind a second seat it is further aft and higher, and runs down
    # the spine more slowly
    + ([[6.9, 2.68], [7.6, 2.84], [8.2, 3.06], [8.8, 3.12], [9.6, 3.05]] if TWO else [[6.4, 2.78], [7.0, 2.98], [7.8, 3.03], [9.0, 2.97]])
    + [
        [11, 2.86],
        [13, 2.72],
        [15, 2.56],
        [16.3, 2.42],
        [16.9, 2.3],
    ]
)
F_bot = C(
    [
        [0, 1.72],
        [0.15, 1.63],
        [0.8, 1.5],
        [1.8, 1.36],
        [2.8, 1.24],
        [3.6, 1.16],
        [4.6, 1.1],
        [5.6, 1.05],
        [7.0, 1.02],
        [11, 1.03],
        [13, 1.1],
        [15, 1.32],
        [16.3, 1.6],
        [16.9, 1.78],
    ]
)
F_wl = C([[0, 1.72], [0.8, 1.75], [2.8, 1.84], [4.6, 1.91], [7.0, 2.05], [9.0, 2.15], [13, 2.2], [16.9, 2.06]])
F_hw = C(
    [
        [0, 0.002],
        [0.15, 0.095],
        [0.8, 0.26],
        [1.8, 0.44],
        [2.8, 0.56],
        [3.6, 0.64],
        [4.6, 0.72],
        [5.6, 0.78],
        [7.0, 0.8],
        [11, 0.78],
        [13, 0.7],
        [15, 0.5],
        [16.3, 0.36],
        [16.9, 0.3],
    ]
)
F_eu = C([[0, 2], [2.6, 2], [3.8, 3.4], [7.0, 3.4], [8.5, 2.3], [16.9, 2.2]])
F_ed = C([[0, 2], [2.5, 2.1], [4.5, 2.7], [16.9, 2.6]])

# ---- the deck between the spine, the engines and the wings
D_hw = C([[6.3, 0.3], [7.0, 0.9], [7.5, 1.6], [8.2, 1.74], [11, 1.72], [13.5, 1.54], [15, 1.3], [16.9, 0.95]])

# ---- the nacelles, from the intakes' lips to the nozzles
N_S0, N_S1 = 7.4, 16.9
N_zc = C([[7.4, 1.22], [8.4, 1.16], [10, 1.1], [12, 1.0], [14, 0.85], [15.5, 0.7], [16.9, 0.62]])
N_yc = C([[7.4, 1.47], [8.4, 1.5], [10, 1.6], [12, 1.7], [14, 1.8], [15.5, 1.86], [16.9, 1.9]])
N_hw = C([[7.4, 0.5], [8.4, 0.54], [10, 0.6], [12, 0.62], [14, 0.6], [15.5, 0.56], [16.9, 0.5]])
N_hh = C([[7.4, 0.5], [8.4, 0.52], [10, 0.58], [12, 0.62], [14, 0.6], [15.5, 0.56], [16.9, 0.5]])
N_e = C([[7.4, 7], [8.6, 6], [10, 4.5], [12, 3.4], [14, 2.7], [15.5, 2.2], [16.9, 2]])
# the lip is raked: its lower and outer edges lie further aft
N_rake = C([[7.4, 0.42], [8.2, 0.2], [9.0, 0]])

# ---- the leading-edge extensions: thin, sharp at the edge, from beside the windscreen to the wing
LEX_S0, LEX_S1 = 4.3, 10.6
LEX_hw = C(
    [
        [4.3, 0.45],
        [4.45, 0.6],
        [4.9, 0.92],
        [5.5, 1.2],
        [6.3, 1.5],
        [7.2, 1.82],
        [7.9, 2.04],
        [8.5, 2.22],
        [9.2, 2.5],
        [9.6, 2.5],
        [10.6, 1.5],
    ]
)


def LEX_y(s):
    return 2.33 + 0.05 * float(sm(4.45, 9.2, s))


def prims(s):
    """The section at station s: [(cy, cz, a, bu, bd, nu, nd)] — a rounded box each, mirrored if off the middle."""
    wl = F_wl(s)
    out = [(wl, 0, F_hw(s), F_top(s) - wl, wl - F_bot(s), F_eu(s), F_ed(s))]
    if 6.3 <= s:
        out.append((2.26, 0, D_hw(s), 0.22, 0.3 - 0.1 * float(sm(11, 14, s)), 4.5, 4.5 - 1.5 * float(sm(12, 15, s))))
    if s >= N_S0:
        out.append((N_yc(s), N_zc(s), N_hw(s), N_hh(s), N_hh(s), N_e(s), N_e(s)))
    if LEX_S0 <= s <= LEX_S1:
        out.append((LEX_y(s), 0, LEX_hw(s), 0.06, 0.05, 1.5, 1.5))
    return out


def origin_y(s):
    """Where the rays start: inside every section, and on the extension's plane while there is one."""
    if s < LEX_S0:
        return F_wl(s) + (LEX_y(s) - F_wl(s)) * float(sm(3.2, LEX_S0, s))
    return LEX_y(s) + (2.0 - LEX_y(s)) * float(sm(LEX_S1, 13, s))


def outline(s, nr=420):
    """The starboard half of the section, densely: [(y, z)] from the top's middle to the bottom's."""
    return outline_of(prims(s), origin_y(s), nr)


def rake(s, y, z):
    """How far aft a point of the intake's lip is pushed: the lower and the outer edges lie further aft."""
    if s < N_S0 or s > 9.0:
        return 0.0
    r = N_rake(s)
    top = N_yc(s) + N_hh(s)
    zin = N_zc(s) - N_hw(s)
    w = float(sm(zin - 0.02, zin + 0.15, z)) * float(sm(top + 0.08, top - 0.02, y))
    return r * w * max(0.0, (top - y) + 0.5 * (z - zin))


KU, KL = 28, 26


def body_rings():
    ss = [0.03, 0.07, 0.13, 0.22, 0.35, 0.5, 0.7, 0.9]
    ss += [float(v) for v in np.arange(1.15, 16.9, 0.3) if abs(v - N_S0) > 0.1]
    ss += [N_S0 - 0.002, N_S0, 16.9]
    ss.sort()
    rings = []
    mid = NTH // 2
    arcs = []
    for s in ss:
        o = outline(s)
        arcs.append((resample(o[: mid + 1], KU), resample(o[mid:], KL)))
    # the lines along the body are calmed apart on each side of the intakes' lips, where the section jumps
    cut = ss.index(N_S0)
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
    for i, (s, half) in enumerate(zip(ss, halves)):
        # the ring just ahead of the lips lies back with them, so the lips' face is raked and not a wedge
        lip = halves[i + 1] if i + 1 == cut else half
        st = [(X(s) - rake(ss[i + 1] if i + 1 == cut else s, q[0], q[1]), y, z) for (y, z), q in zip(half, lip)]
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


def duct_cutter(sgn):
    """What is taken out of a nacelle's front: the duct, white inside, dark at its end."""
    m = Mesh()
    m.use(mat("duct"))
    rings = []
    # ahead of the lip the cutter leans away from the fuselage's side, so as not to groove it
    for s, k, fwd, out in (
        (7.4, 0.9, 0.9, 0.25),
        (7.4, 0.9, 0, 0),
        (7.9, 0.9, 0, 0),
        (8.5, 0.88, 0, 0),
        (9.1, 0.84, 0, 0),
        (9.7, 0.8, 0, 0),
    ):
        rings.append([(X(s) - rake(s, y, z) + fwd, y - out * 0.6, sgn * (z + out)) for y, z in sect(nac(s), 32, k)])
    if sgn < 0:
        rings = [list(reversed(r)) for r in rings]
    m.loft(rings, capA=True, capB=False)
    m.use(mat("dark"))
    m.loft([rings[-1]], capA=False, capB=True)
    return m.obj("_duct", merge=1e-5)


# ---- the cockpit: the canopy's sill and width (the glass is in fa18e_cockpit.py)
# the windscreen begins as a long shallow wedge out of the nose's top line (the user found a steeper one abrupt):
# about 26 degrees in the side view, a pointed arch from above
CAN_S0 = 3.12
CAN_NOSE_W = [[CAN_S0, 0.03], [3.4, 0.2], [3.7, 0.3], [4.0, 0.37], [4.6, 0.45]]
CAN_NOSE_H = [[CAN_S0, 0.02], [3.5, 0.18], [3.9, 0.37], [4.3, 0.555], [4.6, 0.675], [5.0, 0.79]]
if TWO:
    # one long low line: no higher over the second seat than over the first, then down into the hump, which
    # has risen to meet it (the user: the first one was pot-bellied and ended abruptly)
    CAN_END, CAN_FAIR, TUB_S1 = 8.6, 0.6, 7.95
    CAN_sill = C([[CAN_S0, 2.42], [4.6, 2.47], [5.6, 2.51], [6.9, 2.56], [7.6, 2.7], [8.2, 2.92], [8.6, 3.06]])
    CAN_hw = C(CAN_NOSE_W + [[5.4, 0.48], [6.9, 0.48], [7.6, 0.43], [8.2, 0.3], [8.6, 0.1]])
    CAN_h = C(CAN_NOSE_H + [[5.4, 0.85], [6.4, 0.82], [7.2, 0.7], [7.8, 0.5], [8.2, 0.3], [8.6, 0.06]])
    TUB_floor = C([[4.0, 2.02], [5.0, 1.98], [6.0, 2.0], [7.5, 2.0], [7.95, 2.1]])
else:
    CAN_END, CAN_FAIR, TUB_S1 = 7.15, 0.4, 6.72
    CAN_sill = C([[CAN_S0, 2.42], [4.6, 2.47], [5.6, 2.51], [6.4, 2.66], [7.15, 2.92]])
    CAN_hw = C(CAN_NOSE_W + [[5.4, 0.48], [6.1, 0.45], [6.7, 0.34], [7.15, 0.08]])
    CAN_h = C(CAN_NOSE_H + [[5.4, 0.86], [6.0, 0.76], [6.7, 0.42], [7.15, 0.08]])
    TUB_floor = C([[4.0, 2.02], [5.0, 1.98], [6.0, 2.0], [6.75, 2.1]])
TUB_S0 = 4.02


def tub_cutter():
    m = Mesh()
    m.use(mat("cockpit"))
    rings = []
    for s in np.linspace(TUB_S0, TUB_S1, 18 if TWO else 12):
        w = max(0.12, CAN_hw(s) - 0.07)
        f = TUB_floor(s)
        rings.append([(X(s), 3.6, -w), (X(s), 3.6, w), (X(s), f, w * 0.86), (X(s), f, -w * 0.86)])
    m.loft(rings)
    return m.obj("_tub", sharp=20)


def well_cutters():
    """The wheel wells: the nose leg's under the cockpit, the main legs' in the nacelles' lower outer corners."""
    out = []
    m = Mesh()
    m.use(mat("well"))
    m.plate([(X(4.32), 0.6, -0.27), (X(6.02), 0.6, -0.27), (X(6.02), 1.42, -0.27), (X(4.32), 1.42, -0.27)], (0, 0, 0.54))
    out.append(m.obj("_well0", sharp=20))
    for sgn in (1, -1):
        m = Mesh()
        m.use(mat("well"))
        m.plate(
            [PZ(p, sgn) for p in ((X(9.8), 0.6, 1.0), (X(11.3), 0.6, 1.0), (X(11.3), 1.34, 1.0), (X(9.8), 1.34, 1.0))],
            (0, 0, 0.85 * sgn),
        )
        out.append(m.obj("_well%d" % sgn, sharp=20))
    return out


UPPER, LOWER, RADOME, WALK =hexc(0x69747D), hexc(0x8C979E), hexc(0x7A8085), hexc(0x4B5258)
SOOT = hexc(0x3C3D3D)


def body_paint(p, n):
    """Two greys by where a face looks, the radome, the walkways on the extensions, soot round the nozzles."""
    s = L / 2 - p[0]
    az = abs(p[2])
    t = float(sm(-0.45, -0.05, n[1] + (p[1] - 1.7) * 0.25))
    c = vmix(LOWER, UPPER, t)
    if s < 2.25:
        c = vmix(c, RADOME, 0.7)
    if 5.0 < s < 8.6 and 0.85 < az < 2.15 and n[1] > 0.85 and 2.25 < p[1] < 2.6:
        c = WALK
    if s > 15.6 and az < 1.3:
        c = vmix(c, SOOT, 0.55 * float(sm(15.6, 17, s)))
    return c


def build_body():
    clear(["body", "_"])
    ss, rings = body_rings()
    m = Mesh()
    m.use(mat("paint", 0x69747D, 0.55, vcol=True))
    nose = (X(0), 1.72, 0)
    n = len(rings[0])
    # the nose's tip: a fan to the first ring
    m.add([nose] + rings[0], [(0, 1 + (j + 1) % n, 1 + j) for j in range(n)])
    m.loft(rings, capA=False, capB=True)
    ob = m.obj("body")
    mat("duct", 0xC4C7C6, 0.35)
    mat("dark", 0x0C0D0E, 0.8)
    mat("cockpit", 0x2A2D2F, 0.7)
    mat("well", 0xBFC2C0, 0.5)
    for sgn in (1, -1):
        boolean(ob, duct_cutter(sgn))
    boolean(ob, tub_cutter())
    for c in well_cutters():
        boolean(ob, c)
    finish(ob.data)
    paint(ob, body_paint)
    return ob
