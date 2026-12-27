"""The MH-60S, the helicopter that brings supplies.

Its frame is the game's (`TYPES.mh60`): the rotor's mast stands at x = 0, the wheels on y = 0. Stations run aft
of the nose, which is 4.7 m ahead of the mast. 15.3 m of fuselage, a rotor of 16.4 m, 5.1 m to the top of the
tail rotor's circle.

Parts: `rotor` and `tailRotor` turn about their shafts (the game spins them); `blade1`…`blade4` are the rotor's
blades, each on its own hinge — folded, they lie aft along the tail; `stab` is the tailplane, `doorL` and
`doorR` slide aft (a pose gives metres), `glass` is the cockpit's glazing, `crew` the two pilots, `names` the
squadron's name and the side number (words the game can write anew)."""

COLL = "mh60s"
L = 9.4
STAGES = ["body", "top", "tail", "rotors", "gear", "inside", "bits", "finish", "marks", "paint"]
# our own: no real unit's
SQUADRON, NUMBER = "TERNS", "61"
# along the side: the gunner's window, the cabin's door behind the main leg, the window aft of it
GUN_WIN = (3.14, 3.7)
DOOR = (4.05, 5.55)
AFT_WIN = (5.78, 6.22)
SLIDE = 1.35
HUB = (0.0, 3.62, 0.0)
# a blade's hinge is this far out from the mast
HINGE = 1.15
# folded: where each blade's tip lies, as (the way it points round from the nose toward starboard, how far it is
# rolled leading edge down) — the two that stand aft swing in beside the tail, the two ahead go round outside them
FOLDED = ((171.0, 78.0), (184.0, 8.0), (-184.0, 8.0), (-171.0, 78.0))


def blade_fold(k):
    """Blade k (it stands at 45° + 90° k at rest): its hinge, and the one turn — an axis and degrees — that lays
    it folded. One turn about a leaning axis both swings it aft and rolls it on edge."""
    a = (45 + 90 * k) * DEG
    along, lead, up = (math.cos(a), 0, math.sin(a)), (math.sin(a), 0, -math.cos(a)), (0, 1, 0)
    b, roll = FOLDED[k][0] * DEG, FOLDED[k][1] * DEG
    # the side a blade's leading edge looks to once it lies aft, then rolled down about its length
    al1 = (math.cos(b), 0, math.sin(b))
    side = (math.sin(b), 0, -math.cos(b))
    ld1 = vadd(vmul(side, math.cos(roll)), vmul(up, -math.sin(roll)))
    up1 = vadd(vmul(up, math.cos(roll)), vmul(side, math.sin(roll)))
    F0 = np.array([along, lead, up], float).T
    F1 = np.array([al1, ld1, up1], float).T
    R = F1 @ F0.T
    ang_ = math.acos(max(-1.0, min(1.0, (np.trace(R) - 1) / 2)))
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * math.sin(ang_))
    pivot = vadd(vadd(HUB, (0, -0.03, 0)), vmul(along, HINGE))
    return pivot, tuple(float(v) for v in ax), ang_ / DEG


POSES = {
    "parked": {"stab": 34},
    "open": {"stab": 34, "door": SLIDE},
    "folded": dict({"stab": 34}, **{"blade%d" % (k + 1): blade_fold(k)[2] for k in range(4)}),
    "flight": {"stab": 2},
    "rest": {},
}
GHOSTS = ("glass", "names")
SHOW = ("crew",)
# the atlas: 130 px a metre, the side view 4.45 m high
KX = KY = 130.0
ROW_TOP, ROW_BOT, ROW_SIDE = 0, 310, 620
Y_TOP = 4.45

# ---- the fuselage's sections: the crown, the keel, the half width, where it is widest, how square it is
H_top = C([[0, 1.32], [0.15, 1.56], [0.5, 1.76], [1.0, 1.93], [1.5, 2.2], [2.0, 2.4], [3.0, 2.42], [6.2, 2.4], [7.0, 2.33], [8.0, 2.25], [9.5, 2.2], [11, 2.15], [12.6, 2.12], [13.6, 2.12]])
H_bot = C([[0, 1.28], [0.15, 0.98], [0.5, 0.74], [1.0, 0.58], [1.6, 0.5], [2.2, 0.47], [6.0, 0.47], [6.6, 0.56], [7.2, 0.8], [8.0, 1.08], [9.5, 1.3], [11, 1.44], [12.6, 1.54], [13.6, 1.62]])
H_hw = C([[0, 0.04], [0.15, 0.4], [0.5, 0.7], [1.0, 0.94], [1.6, 1.1], [2.2, 1.16], [3.0, 1.18], [6.0, 1.18], [6.6, 1.08], [7.2, 0.86], [8.0, 0.6], [9.5, 0.42], [11, 0.36], [12.6, 0.32], [13.6, 0.26]])
H_wl = C([[0, 1.3], [1.0, 1.34], [2.2, 1.42], [6.2, 1.5], [7.2, 1.75], [8.0, 1.85], [13.6, 1.86]])
H_eu = C([[0, 2], [0.5, 2.3], [1.5, 2.6], [2.2, 3.4], [3, 4], [6.2, 3.8], [7.2, 2.8], [8, 2.4], [13.6, 2.3]])
H_ed = C([[0, 2], [0.5, 2.5], [1.5, 3.2], [2.2, 3.6], [6.2, 3.6], [7.2, 2.6], [8, 2.3], [13.6, 2.2]])
# the glazing: the sill of the windscreen and of the cockpit's doors, the top of the doors' windows
H_sill = C([[0.9, 1.9], [1.1, 1.72], [1.5, 1.58], [3.1, 1.58]])
STATIONS = [0.02, 0.06, 0.15, 0.3, 0.45, 0.6, 0.8, 0.97, 1.2, 1.45, 1.7, 1.96, 2.1, 2.4, 2.7, 3.02, 3.3, 4.0, 4.75, 5.5, 6.2, 6.6, 7.0, 7.4, 8.0, 8.8, 9.6, 10.4, 11.2, 12.0, 12.8, 13.6]
# a half ring from the keel to the crown in five bands: the keel, the chin, the side, the glazing's, the roof
SEG = (3, 3, 4, 5, 3)
TAIL = (4.7 - 14.63, 3.55, 0.4)
CANT = 20 * DEG
TAIL_AX = (0.0, math.sin(CANT), math.cos(CANT))


def h_pt(s, t):
    """(y, z) of the section at station s: t from -90° (the keel) to 90° (the crown), on the starboard side."""
    c, sn = max(0.0, math.cos(t)), math.sin(t)
    if sn >= 0:
        e = H_eu(s)
        return (H_wl(s) + (H_top(s) - H_wl(s)) * sn ** (2 / e), H_hw(s) * c ** (2 / e))
    e = H_ed(s)
    return (H_wl(s) - (H_wl(s) - H_bot(s)) * (-sn) ** (2 / e), H_hw(s) * c ** (2 / e))


def t_at(s, y):
    """The t at which the section is y high."""
    a, b = -math.pi / 2, math.pi / 2
    for _ in range(40):
        m = (a + b) / 2
        if h_pt(s, m)[0] < y:
            a = m
        else:
            b = m
    return (a + b) / 2


def h_cuts(s):
    """Where the five bands of a half ring begin and end, as t."""
    sill, brow = 12 * DEG, 55 * DEG
    if 0.9 < s < 3.2:
        hi = H_top(s) - 0.04
        # ahead of the cockpit's doors the glass runs up to a post on the crown; from the doors aft to a roof's edge
        g_sill = t_at(s, min(hi - 0.05, H_sill(s)))
        post = math.acos(min(1.0, 0.07 / H_hw(s)) ** (H_eu(s) / 2))
        roof = t_at(s, min(hi, 2.24))
        g_brow = max(g_sill + 0.05, post + (roof - post) * float(sm(1.96, 2.1, s)))
        k = float(sm(0.9, 0.97, s) * sm(3.2, 3.1, s))
        sill, brow = sill + (g_sill - sill) * k, brow + (g_brow - brow) * k
    return [-math.pi / 2, -62 * DEG, -24 * DEG, sill, brow, math.pi / 2]


def h_ring(s, k=1.0, kz=None):
    """The whole ring: starboard from the keel up, then port from the crown down. `k` shrinks it about its
    middle (the cockpit's lining)."""
    cuts = h_cuts(s)
    half = []
    for g, n in enumerate(SEG):
        for i in range(n):
            half.append(h_pt(s, cuts[g] + (cuts[g + 1] - cuts[g]) * i / n))
    half.append(h_pt(s, math.pi / 2))
    wl = H_wl(s)
    kz = k if kz is None else kz
    pts = [(X(s), wl + (y - wl) * k, z * kz) for y, z in half]
    return pts + [(p[0], p[1], -p[2]) for p in reversed(pts[1:-1])]


def band(j):
    """Which of the five bands a segment of the ring lies in."""
    n = sum(SEG)
    j = j if j < n else 2 * n - 1 - j
    for g, k in enumerate(SEG):
        if j < k:
            return g
        j -= k


def glazed(s0, s1, g):
    """Is the skin between two stations, in band g, glass?"""
    if g == 3 and ((s0 >= 0.96 and s1 <= 1.97) or (s0 >= 2.09 and s1 <= 3.03)):
        return True
    return g == 1 and s0 >= 0.44 and s1 <= 0.98


def side_slab(m, s0, s1, y0, y1, d0, d1, sgn=1, ns=6, ny=6):
    """A slab that follows the fuselage's side between two stations and two heights, from d0 to d1 outside
    the skin: a door, a window, an opening."""
    def grid(d):
        rows = []
        for b in range(ny + 1):
            y = y0 + (y1 - y0) * b / ny
            rows.append([(X(s), y, h_pt(s, t_at(s, y))[1] + d) for s in [s0 + (s1 - s0) * a / ns for a in range(ns + 1)]])
        return rows

    o, i = grid(d1), grid(d0)
    v0 = len(m.v)
    verts = [p for r in o for p in r] + [p for r in i for p in r]
    n1 = ns + 1
    off = n1 * (ny + 1)
    faces = []
    for b in range(ny):
        for a in range(ns):
            k = b * n1 + a
            faces.append((k, k + n1, k + n1 + 1, k + 1))
            faces.append((off + k, off + k + 1, off + k + n1 + 1, off + k + n1))
    for a in range(ns):
        faces.append((a, a + 1, off + a + 1, off + a))
        k = ny * n1 + a
        faces.append((k + 1, k, off + k, off + k + 1))
    for b in range(ny):
        k = b * n1
        faces.append((k + n1, k, off + k, off + k + n1))
        k = b * n1 + ns
        faces.append((k, k + n1, off + k + n1, off + k))
    m.add(verts, faces)
    if sgn < 0:
        for q in range(v0, len(m.v)):
            p = m.v[q]
            m.v[q] = (p[0], p[1], -p[2])
        for q in range(len(m.f) - len(faces), len(m.f)):
            m.f[q] = tuple(reversed(m.f[q]))


def blade(m, root, along, lead, up, r0, r1, chord, thick=0.095, droop=0.0, tip=0.0, n=7):
    """A rotor's blade from r0 to r1 out along `along`, its leading edge toward `lead`; it hangs `droop` at the
    tip, and the last `tip` metres are swept back and painted."""
    def sect(r, c, back=0.0):
        f = (r - r0) / (r1 - r0)
        o = vadd(vadd(root, vmul(along, r)), vmul(up, -droop * f * f))
        o = vadd(o, vmul(lead, -back))
        h = c * thick / 2
        return [
            vadd(o, vmul(lead, 0.25 * c)),
            vadd(vadd(o, vmul(lead, 0.12 * c)), vmul(up, h * 0.85)),
            vadd(vadd(o, vmul(lead, -0.1 * c)), vmul(up, h)),
            vadd(vadd(o, vmul(lead, -0.45 * c)), vmul(up, h * 0.55)),
            vadd(o, vmul(lead, -0.75 * c)),
            vadd(vadd(o, vmul(lead, -0.45 * c)), vmul(up, -h * 0.4)),
            vadd(vadd(o, vmul(lead, -0.1 * c)), vmul(up, -h * 0.8)),
            vadd(vadd(o, vmul(lead, 0.12 * c)), vmul(up, -h * 0.75)),
        ]

    rs = [r0 + (r1 - tip - r0) * i / n for i in range(n + 1)]
    m.use(mat("blade", 0x25282B, 0.7))
    m.loft([sect(r0 - 0.02, chord * 0.5)] + [sect(r, chord) for r in rs])
    if tip:
        m.use(mat("tip", 0xD9B23A, 0.6))
        m.loft([sect(r1 - tip, chord), sect(r1 - tip * 0.4, chord * 0.9, tip * 0.2), sect(r1, chord * 0.62, tip * 0.5)])


def build_body():
    clear()
    P = mat("paint", 0x7E8890, 0.55, vcol=True)
    G = mat("glass", 0x35424A, 0.06, alpha=0.5)
    mat("dark", 0x101214, 0.8)
    mat("cockpit", 0x2B2F33, 0.8)
    mat("window", 0x14181C, 0.1)
    mat("steel", 0xB9BCBD, 0.3, metal=1.0)
    mat("gear", 0xD9DAD6, 0.35)
    mat("trim", 0x15171A, 0.6)
    rings = [h_ring(s) for s in STATIONS]
    n = len(rings[0])
    skin, glass = Mesh(), Mesh()
    skin.use(P)
    glass.use(G)
    for i in range(len(rings) - 1):
        for j in range(n):
            k = (j + 1) % n
            q = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]]
            (glass if glazed(STATIONS[i], STATIONS[i + 1], band(j)) else skin).add(q, [(0, 1, 2, 3)])
    # the nose's and the boom's ends
    for r, c, fwd in ((rings[0], (X(0), 1.3, 0), True), (rings[-1], (X(13.62), H_wl(13.6), 0), False)):
        for j in range(n):
            k = (j + 1) % n
            skin.add([c, r[k], r[j]] if fwd else [c, r[j], r[k]], [(0, 1, 2)])
    skin.obj("body", recalc=False)
    glass.obj("glass", recalc=False, sharp=50)

    # the cockpit's lining: the same rings a little smaller, seen from within; its floor and its rear wall
    sh = Mesh()
    sh.use(mat("cockpit"))
    inner = [s for s in STATIONS if 0.44 < s < 3.1]
    lr = [h_ring(s, 0.93, 0.95) for s in inner]
    for i in range(len(lr) - 1):
        for j in range(n):
            k = (j + 1) % n
            sh.add([lr[i][j], lr[i + 1][j], lr[i + 1][k], lr[i][k]], [(0, 1, 2, 3)])
    for r, s, fwd in ((lr[0], inner[0], False), (lr[-1], inner[-1], True)):
        c = (X(s), H_wl(s), 0)
        for j in range(n):
            k = (j + 1) % n
            sh.add([c, r[k], r[j]] if fwd else [c, r[j], r[k]], [(0, 1, 2)])
    sh.obj("body.lining", recalc=False)


def build_top():
    clear(["body.top"])
    P = mat("paint")
    m = Mesh()
    m.use(P)
    # the fairing over the gearbox, from above the cockpit to the boom
    rings = []
    for s, top, hw in ((1.95, 2.46, 0.34), (2.4, 2.8, 0.55), (3.0, 3.0, 0.62), (3.6, 3.08, 0.66), (4.7, 3.1, 0.66), (6.0, 3.05, 0.62), (7.0, 2.86, 0.5), (7.9, 2.46, 0.3)):
        y0 = H_top(s) - 0.2
        e = 2 / 2.8
        rings.append(
            [(X(s), y0 + (top - y0) * max(0, math.sin(t)) ** e, hw * abs(math.cos(t)) ** e * (1 if math.cos(t) >= 0 else -1)) for t in [math.pi * i / 16 for i in range(17)]]
            + [(X(s), y0, -hw * 0.5), (X(s), y0, hw * 0.5)]
        )
    m.loft(rings)
    # the mast's fairing
    m.spin((0, 3.02, 0), (0, 1, 0), [(0, 0.3), (0.2, 0.24), (0.42, 0.17), (0.46, 0.12)], 16)
    for sgn, _ in SIDES:
        # an engine each side: its intake with the cone in it, the cowling, the exhaust turned outward
        c = (X(3.95), 2.72, 0.8 * sgn)
        m.use(P)
        m.spin(c, (-1, 0, 0), [(0, 0.21), (0.03, 0.26), (0.2, 0.33), (0.7, 0.37), (1.7, 0.37), (2.3, 0.34), (2.5, 0.3)], 18, capA=False, capB=False)
        m.use(mat("dark"))
        m.spin(vadd(c, (-0.12, 0, 0)), (-1, 0, 0), [(0, 0.22), (0.01, 0.22)], 14)
        m.spin(vadd(c, (0.02, 0, 0)), (-1, 0, 0), [(0, 0.21), (0.14, 0.215)], 14, capA=False, capB=False)
        m.use(mat("steel"))
        m.spin(vadd(c, (0.1, 0, 0)), (-1, 0, 0), [(0, 0.005), (0.08, 0.07), (0.2, 0.1)], 12)
        m.use(mat("nozzle", 0x4A443E, 0.45, metal=0.8))
        e0 = vadd(c, (-2.5, 0, 0))
        m.spin(e0, (-1, 0.1, 0.42 * sgn), [(0, 0.3), (0.3, 0.27), (0.42, 0.25), (0.41, 0.22), (0.02, 0.24)], 16, capA=False, capB=False)
        m.use(mat("dark"))
        m.spin(vadd(e0, (-0.05, 0, 0.02 * sgn)), (-1, 0.1, 0.42 * sgn), [(0, 0.24), (0.01, 0.24)], 12)
    m.obj("body.top")


def build_tail():
    clear(["body.pylon", "stab"])
    P = mat("paint")
    m = Mesh()
    m.use(P)
    # the pylon: swept up from the boom's end, the tail rotor's gearbox near its top
    rings = []
    for y, le, te, w in ((1.72, 12.85, 13.95, 0.2), (2.05, 12.95, 14.25, 0.2), (2.6, 13.25, 14.62, 0.19), (3.2, 13.6, 14.9, 0.17), (3.8, 13.92, 15.05, 0.15), (4.12, 14.1, 15.05, 0.12), (4.2, 14.25, 14.95, 0.05)):
        c = te - le
        rings.append([(X(le + c * u), y, w * h) for u, h in ((0, 0), (0.06, 0.6), (0.25, 1), (0.6, 0.75), (1, 0.06))] + [(X(le + c * u), y, -w * h) for u, h in ((1, 0.06), (0.6, 0.75), (0.25, 1), (0.06, 0.6))])
    m.loft(rings)
    m.ball((TAIL[0], TAIL[1], 0.14), 0.3, 0.22, 0.2, 12)
    m.use(mat("steel"))
    m.tube((TAIL[0], TAIL[1] - 0.09, 0.15), vadd(TAIL, vmul(TAIL_AX, -0.04)), 0.07, 0.06, 10)
    m.obj("body.pylon")

    # the tailplane, all of it moving
    m = Mesh()
    m.use(P)
    rings = []
    for z, le, te, t in ((-2.19, 14.05, 14.9, 0.035), (-2.1, 13.98, 14.95, 0.05), (0, 13.82, 14.98, 0.07), (2.1, 13.98, 14.95, 0.05), (2.19, 14.05, 14.9, 0.035)):
        c = te - le
        rings.append([(X(le + c * u), 1.98 + t * h, z) for u, h in ((0, 0), (0.08, 0.7), (0.3, 1), (0.65, 0.6), (1, 0.05))] + [(X(le + c * u), 1.98 - t * h, z) for u, h in ((1, 0.05), (0.65, 0.6), (0.3, 1), (0.08, 0.7))])
    m.loft(rings)
    m.obj("stab", (X(14.3), 1.98, 0), (0, 0, 1))


def build_rotors():
    clear(["blade", "rotor", "tailRotor"])
    ST = mat("steel")
    # ---- the main rotor: the head, four blades that hang a little at rest
    m = Mesh()
    m.use(mat("gear"))
    m.spin(vadd(HUB, (0, -0.2, 0)), (0, 1, 0), [(0, 0.13), (0.06, 0.3), (0.16, 0.33), (0.24, 0.24), (0.34, 0.14), (0.44, 0.12), (0.46, 0.05)], 16)
    # the swashplate under it
    m.use(ST)
    m.spin(vadd(HUB, (0, -0.33, 0)), (0, 1, 0), [(0, 0.2), (0.02, 0.36), (0.07, 0.36), (0.09, 0.2)], 16)
    for k in range(4):
        a = (45 + 90 * k) * DEG
        along = (math.cos(a), 0, math.sin(a))
        lead = (math.sin(a), 0, -math.cos(a))
        m.use(mat("gear"))
        # the arm out to the hinge, the rod that sets the blade's pitch, the damper beside it
        m.tube(vadd(HUB, vmul(along, 0.25)), vadd(HUB, vmul(along, 0.98)), 0.085, 0.07, 10)
        m.use(ST)
        m.tube(vadd(vadd(HUB, vmul(along, HINGE)), (0, -0.14, 0)), vadd(vadd(HUB, vmul(along, HINGE)), (0, 0.08, 0)), 0.045, 0.045, 10)
        m.tube(vadd(vadd(HUB, vmul(along, 0.3)), vadd(vmul(lead, 0.2), (0, -0.27, 0))), vadd(vadd(HUB, vmul(along, 0.7)), vadd(vmul(lead, 0.2), (0, -0.03, 0))), 0.016, 0.016, 6)
        m.use(mat("trim"))
        m.tube(vadd(vadd(HUB, vmul(along, 0.4)), vmul(lead, -0.16)), vadd(vadd(HUB, vmul(along, 0.95)), vmul(lead, -0.13)), 0.035, 0.035, 8)
    # the vibration absorber on top: four arms with a weight at the end of each
    m.use(ST)
    for k in range(4):
        a = 90 * k * DEG
        d = (math.cos(a), 0, math.sin(a))
        top = vadd(HUB, (0, 0.27, 0))
        m.tube(top, vadd(top, vmul(d, 0.42)), 0.03, 0.025, 6)
        m.tube(vadd(top, vadd(vmul(d, 0.42), (0, -0.04, 0))), vadd(top, vadd(vmul(d, 0.42), (0, 0.04, 0))), 0.06, 0.06, 8)
    rotor = m.obj("rotor", HUB, (0, 1, 0))
    # each blade on its hinge: the cuff it is bolted in, then the blade
    for k in range(4):
        a = (45 + 90 * k) * DEG
        along = (math.cos(a), 0, math.sin(a))
        lead = (math.sin(a), 0, -math.cos(a))
        pivot, axis, _ = blade_fold(k)
        m = Mesh()
        m.use(ST)
        c = vadd(HUB, vmul(along, HINGE))
        for dy, t in ((0.0, 0.07), (-0.1, 0.03)):
            m.plate([vadd(vadd(vadd(c, (0, dy, 0)), vmul(along, da)), vmul(lead, dl)) for da, dl in ((-0.1, -0.14), (0.3, -0.14), (0.3, 0.12), (-0.1, 0.12))], (0, t, 0))
        blade(m, vadd(HUB, (0, -0.03, 0)), along, lead, (0, 1, 0), HINGE + 0.1, 8.18, 0.53, droop=0.45, tip=0.5, n=8)
        m.obj("blade%d" % (k + 1), pivot, axis, rotor)

    # ---- the tail rotor: two crossed pairs on the pylon's starboard side, tilted 20°
    m = Mesh()
    u = (1.0, 0.0, 0.0)
    w = vcross(TAIL_AX, u)
    m.use(ST)
    m.tube(vadd(TAIL, vmul(TAIL_AX, -0.05)), vadd(TAIL, vmul(TAIL_AX, 0.1)), 0.09, 0.07, 10)
    for k in range(4):
        a = (45 + 90 * k) * DEG
        along = vadd(vmul(u, math.cos(a)), vmul(w, math.sin(a)))
        lead = vcross(TAIL_AX, along)
        off = vadd(TAIL, vmul(TAIL_AX, 0.03 if k % 2 else 0.07))
        blade(m, off, along, lead, TAIL_AX, 0.12, 1.68, 0.25, thick=0.1, tip=0.16, n=3)
    m.obj("tailRotor", TAIL, TAIL_AX)


def build_gear():
    clear(["body.gear"])
    W, ST, TR = mat("gear"), mat("steel"), mat("trim")
    m = Mesh()
    for sgn, _ in SIDES:
        hub = (X(3.85), 0.33, 1.35 * sgn)
        # the arm that trails from the fuselage's side, the shock strut up to it
        m.use(W)
        m.tube((X(3.15), 0.82, 1.02 * sgn), (hub[0], hub[1] + 0.03, hub[2] - 0.16 * sgn), 0.07, 0.06, 10)
        m.tube((hub[0], hub[1], hub[2] - 0.2 * sgn), (hub[0], hub[1], hub[2]), 0.045, 0.045, 8)
        m.tube((X(3.88), 1.5, 1.14 * sgn), (X(3.86), 0.92, 1.17 * sgn), 0.06, 0.06, 10)
        m.use(ST)
        m.tube((X(3.86), 0.95, 1.17 * sgn), (hub[0], hub[1] + 0.06, hub[2] - 0.17 * sgn), 0.04, 0.04, 8)
        m.use(TR)
        m.path([(X(3.9), 1.4, 1.2 * sgn), (X(3.92), 0.9, 1.22 * sgn), (hub[0] + 0.05, hub[1] + 0.12, hub[2] - 0.14 * sgn)], 0.008, 5)
        wheel(m, hub, 0.33, 0.22, 26)
        # the fairing where the strut meets the side
        m.use(mat("paint"))
        m.ball((X(3.88), 1.5, 1.1 * sgn), 0.14, 0.2, 0.12, 10)
    # the tail wheel in its fork
    hub = (X(12.63), 0.19, 0)
    m.use(W)
    m.tube((X(12.35), 1.56, 0), (X(12.5), 0.62, 0), 0.07, 0.06, 10)
    m.use(ST)
    m.tube((X(11.7), 1.5, 0), (X(12.46), 0.8, 0), 0.03, 0.03, 8)
    m.use(W)
    for sgn in (1, -1):
        m.plate([(X(12.44), 0.66, 0.085 * sgn), (X(12.56), 0.66, 0.085 * sgn), (hub[0] - 0.04, hub[1] - 0.02, 0.085 * sgn), (hub[0] + 0.05, hub[1] - 0.02, 0.085 * sgn)], (0, 0, 0.012 * sgn))
    m.box((X(12.5), 0.66, 0), 0.07, 0.03, 0.095)
    wheel(m, hub, 0.19, 0.13, 20)
    m.obj("body.gear")


def build_inside():
    clear(["body.cockpit", "crew"])
    m = Mesh()
    m.use(mat("cockpit"))
    # the floor, the panel under its shield, the console between the seats
    m.box((X(2.2), 0.7, 0), 0.9, 0.02, 0.9)
    m.plate([(X(1.02), 1.0, -0.8), (X(1.02), 1.0, 0.8), (X(1.12), 1.66, 0.8), (X(1.12), 1.66, -0.8)], (-0.06, 0, 0))
    m.plate([(X(0.95), 1.68, -0.84), (X(0.95), 1.68, 0.84), (X(1.32), 1.74, 0.84), (X(1.32), 1.74, -0.84)], (0, 0.03, 0))
    m.box((X(1.75), 1.12, 0), 0.5, 0.14, 0.14)
    # the screens
    m.use(mat("screen", 0x2A4A55, 0.3, emit=0.8))
    for z in (-0.52, -0.2, 0.2, 0.52):
        m.plate([(X(1.185), 1.3, z - 0.12), (X(1.185), 1.3, z + 0.12), (X(1.21), 1.56, z + 0.12), (X(1.21), 1.56, z - 0.12)], (-0.01, 0, 0))
    for sgn, _ in SIDES:
        # an armoured seat each, the stick, the lever at its side
        m.use(mat("seat", 0x4B4F47, 0.85))
        z = 0.5 * sgn
        m.box((X(2.18), 1.12, z), 0.24, 0.06, 0.24)
        m.plate([(X(2.38), 1.06, z - 0.24), (X(2.38), 1.06, z + 0.24), (X(2.5), 2.02, z + 0.22), (X(2.5), 2.02, z - 0.22)], (-0.08, 0, 0))
        for d in (-0.27, 0.27):
            m.plate([(X(2.0), 1.02, z + d), (X(2.5), 1.02, z + d), (X(2.56), 1.75, z + d), (X(2.3), 1.3, z + d)], (0, 0, 0.02 if d > 0 else -0.02))
        m.use(mat("trim"))
        m.path([(X(1.85), 1.0, z), (X(1.88), 1.3, z), (X(1.92), 1.42, z)], 0.015, 6)
        m.path([(X(2.25), 1.02, z - 0.3 * sgn), (X(2.05), 1.22, z - 0.3 * sgn)], 0.015, 6)
    m.obj("body.cockpit")
    # the two who fly it
    m = Mesh()
    for sgn, _ in SIDES:
        fig_baked(m, (X(2.24), 1.2 - 0.9, 0.5 * sgn), 0, {"leg": 82, "shin": -72, "arm": 34, "fore": 50}, "pilot", lean=-4)
    m.obj("crew")


def build_bits():
    clear(["body.bits", "body.windows", "door"])
    P, ST, TR = mat("paint"), mat("steel"), mat("trim")
    m = Mesh()
    for sgn, _ in SIDES:
        m.use(ST)
        # the pitot tubes over the cockpit, the wipers
        m.tube((X(2.05), 2.44, 0.42 * sgn), (X(2.05), 2.56, 0.42 * sgn), 0.012, 0.012, 6)
        m.tube((X(2.08), 2.56, 0.42 * sgn), (X(1.75), 2.56, 0.42 * sgn), 0.012, 0.006, 6)
        m.use(TR)
        m.path([(X(1.0), 1.95, 0.32 * sgn), (X(1.35), 2.16, 0.36 * sgn), (X(1.6), 2.3, 0.4 * sgn)], 0.008, 4)
        # the rails the cabin's doors run on
        m.use(ST)
        z = H_hw(5.0) + 0.02
        mid, half = (DOOR[0] + DOOR[1] + SLIDE) / 2, (DOOR[1] + SLIDE - DOOR[0]) / 2 + 0.05
        m.box((X(mid), 2.3, z * sgn), half, 0.015, 0.015)
        m.box((X(mid), 0.76, (z - 0.03) * sgn), half, 0.012, 0.015)
        # the steps under the cockpit's doors, the hand holds above
        m.use(TR)
        m.box((X(2.55), 0.72, 1.17 * sgn), 0.16, 0.012, 0.05)
        m.path([(X(2.2), 2.34, 1.1 * sgn), (X(2.2), 2.38, 1.16 * sgn), (X(2.45), 2.38, 1.16 * sgn), (X(2.45), 2.34, 1.1 * sgn)], 0.008, 4)
        # the lights: green to starboard, red to port
        col = 0x2FA052 if sgn > 0 else 0xB5302A
        m.use(mat("lamp_%x" % col, col, 0.3, emit=1.5))
        m.ball((X(3.4), 1.2, 1.24 * sgn), 0.04, 0.025, 0.02, 8)
    # the hoist over the starboard door
    m.use(P)
    h0 = DOOR[0]
    m.plate([(X(h0), 2.42, 0.95), (X(h0 + 0.55), 2.42, 0.95), (X(h0 + 0.5), 2.6, 1.3), (X(h0 + 0.1), 2.6, 1.3)], (0, 0.1, 0))
    m.use(ST)
    m.tube((X(h0 + 0.15), 2.62, 1.3), (X(h0 + 0.45), 2.62, 1.3), 0.1, 0.1, 12)
    m.use(TR)
    m.tube((X(h0 + 0.3), 2.52, 1.33), (X(h0 + 0.3), 2.36, 1.33), 0.012, 0.012, 5)
    m.ball((X(h0 + 0.3), 2.32, 1.33), 0.035, 0.045, 0.035, 8)
    # aerials: a blade under the boom and one on it, the long wire's posts along the port side, a whip on the pylon
    m.use(P)
    for s, y, up in ((8.6, H_bot(8.6), -1), (9.6, H_top(9.6), 1), (5.2, 0.47, -1)):
        rings = []
        for h, c0, c1, w in ((-0.03, 0, 0.36, 0.014), (0.14, 0.05, 0.35, 0.01), (0.26, 0.17, 0.34, 0.004)):
            rings.append([(X(s + c0), y + h * up, 0), (X(s + (c0 + c1) / 2), y + h * up, w), (X(s + c1), y + h * up, 0), (X(s + (c0 + c1) / 2), y + h * up, -w)])
        m.loft(rings)
    m.use(ST)
    posts = [(s, H_top(s) - 0.08, -(H_hw(s) * 0.7 + 0.16)) for s in (7.9, 9.6, 11.3, 12.7)]
    m.path([(X(s), y, z) for s, y, z in posts], 0.008, 5)
    for s, y, z in posts:
        m.tube((X(s), y, z + 0.17), (X(s), y, z), 0.01, 0.008, 5)
    m.tube((X(14.5), 4.18, 0), (X(14.75), 4.8, 0), 0.008, 0.004, 5)
    # the wire cutters over the cockpit and under the nose, the hook for a slung load, the lamp under the nose
    m.use(TR)
    m.plate([(X(1.98), 2.4, 0), (X(2.3), 2.44, 0), (X(1.9), 2.82, 0)], (0, 0, 0.012))
    m.plate([(X(1.25), 0.56, 0), (X(1.55), 0.5, 0), (X(1.05), 0.22, 0)], (0, 0, 0.012))
    m.box((X(4.7), 0.42, 0), 0.1, 0.05, 0.07)
    m.use(mat("lamp", 0xE9E6D8, 0.2, emit=2.0))
    m.tube((X(1.35), 0.52, 0.3), (X(1.35), 0.44, 0.3), 0.07, 0.07, 10)
    for p, col in (((X(14.55), 4.24, 0), 0xB5302A), ((X(5.6), 0.44, 0), 0xB5302A)):
        m.use(mat("lamp_red", col, 0.3, emit=1.5))
        m.ball(p, 0.04, 0.045, 0.04, 8)
    m.obj("body.bits")

    # the windows of the cabin, and under each door the dark of the cabin that shows when it slides away
    m = Mesh()
    for sgn, _ in SIDES:
        m.use(mat("dark"))
        side_slab(m, DOOR[0] + 0.06, DOOR[1] - 0.06, 0.86, 2.2, 0.002, 0.008, sgn, 4, 4)
        m.use(mat("window"))
        side_slab(m, AFT_WIN[0], AFT_WIN[1], 1.5, 2.05, 0.002, 0.012, sgn, 3, 3)
        side_slab(m, GUN_WIN[0], GUN_WIN[1], 1.52, 2.12, 0.002, 0.012, sgn, 3, 3)
    m.obj("body.windows")
    for sgn, side in SIDES:
        def door(m):
            m.use(P)
            side_slab(m, DOOR[0], DOOR[1], 0.8, 2.26, 0.012, 0.045, 1, 6, 6)
            m.use(mat("window"))
            for s0 in (DOOR[0] + 0.17, DOOR[0] + 0.83):
                side_slab(m, s0, s0 + 0.5, 1.48, 2.08, 0.04, 0.052, 1, 3, 3)
            m.use(mat("trim"))
            m.box((X(DOOR[0] + 0.16), 1.3, H_hw(4.2) + 0.06), 0.07, 0.02, 0.012)

        ob = sided("door" + side, sgn, door, (X((DOOR[0] + DOOR[1]) / 2), 1.5, 1.2), (-1, 0, 0))
        # a door slides: the same way on both sides, and a pose gives it metres
        ob["axis"] = [-1.0, 0.0, 0.0]
        ob["slide"] = True


def build_finish():
    join("body")
    pose("parked")


# ---------------------------------------------------------------- the marks that read
def build_marks():
    clear(["names"])
    m = decal_material("marks", glyph_image(COLL + "_marks"))
    body = bpy.data.objects["body"]
    bpy.context.evaluated_depsgraph_get().update()
    out = ([], [], [])
    words = {}
    for sgn, _ in SIDES:
        words["number"] = letters(body, out, sgn, 0, NUMBER, 2, 1.22, 1.02, 0.34)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 8, 9.1, 1.72, 0.24)
    words_obj("names", out, m, words)


# ---------------------------------------------------------------- the paint
FRAMES = [0.5, 0.95, 2.05, 3.1, 4.0, 5.62, 6.3, 7.2, 8.4, 9.6, 10.8, 12.0, 12.9]


def draw_lines(ln):
    for tr in (t_top, t_bot):
        for s in FRAMES:
            pl(ln, tr, [(s, 0), (s, H_hw(s) + 0.02)], 1.15, 0.85)
        pl(ln, tr, [(s, 0.45 * H_hw(s)) for s in np.arange(0.5, 13.5, 0.4)], 1.1, 0.6)
        # the tailplane: its spar, ribs
        pl(ln, tr, [(14.15, 0.05), (14.2, 2.15)], 1.1, 0.8)
        for z in (0.7, 1.45):
            pl(ln, tr, [(13.9, z), (14.92, z)], 1.1, 0.7)
    # the top: the cowlings' doors, the gearbox's covers
    for s0, s1, z0, z1 in ((4.1, 5.1, 0.5, 1.1), (5.2, 6.2, 0.5, 1.1), (2.5, 3.4, 0.05, 0.5), (3.6, 4.4, 0.05, 0.45), (5.0, 6.4, 0.05, 0.45)):
        box(ln, t_top, s0, s1, z0, z1)
    for s0, s1, z0, z1 in ((2.4, 3.2, 0.1, 0.9), (4.9, 6.1, 0.15, 0.9), (1.1, 1.9, 0.05, 0.6)):
        box(ln, t_bot, s0, s1, z0, z1)
    # the side: frames, the cockpit's door, the cabin door's own lines, the cowlings, the boom's stringers
    for s in FRAMES:
        pl(ln, t_side, [(s, H_bot(s) - 0.02), (s, H_top(s) + 0.02)], 1.15, 0.85)
    box(ln, t_side, 2.07, 3.06, 0.82, 2.32, 1.3, 0.95)
    box(ln, t_side, GUN_WIN[0] - 0.03, GUN_WIN[1] + 0.03, 1.49, 2.15, 1.2, 0.8)
    box(ln, t_side, DOOR[0] + 0.03, DOOR[1] - 0.03, 0.84, 2.22, 1.2, 0.8)
    box(ln, t_side, 0.2, 0.9, 0.95, 1.6)
    for s0, s1, y0, y1 in ((4.0, 5.0, 2.45, 3.0), (5.1, 6.3, 2.45, 3.0), (2.5, 3.6, 2.5, 2.95), (6.5, 7.6, 2.4, 2.8), (2.2, 3.0, 0.9, 1.4), (6.5, 7.1, 1.0, 1.6)):
        box(ln, t_side, s0, s1, y0, y1)
    for dy in (-0.22, 0.2):
        pl(ln, t_side, [(s, H_wl(s) + dy) for s in np.arange(7.4, 13.5, 0.4)], 1.1, 0.65)
    # the pylon: its spar and ribs
    pl(ln, t_side, [(13.3, 2.1), (14.45, 4.15)], 1.1, 0.8)
    for y in (2.6, 3.2, 3.8):
        pl(ln, t_side, [(12.9 + (y - 1.72) * 0.5, y), (14.3 + (y - 1.72) * 0.3, y)], 1.1, 0.7)


def build_paint():
    rng = np.random.default_rng(60)
    H = W = TEX
    rows = np.arange(H, dtype=np.float32)[:, None]
    S_ = (np.arange(W, dtype=np.float32) / KX)[None, :]
    top, bot, side = rows < ROW_BOT - 3, (rows >= ROW_BOT - 3) & (rows < ROW_SIDE - 3), rows >= ROW_SIDE - 3
    Zt = np.where(top, rows / KX, (rows - ROW_BOT) / KX)
    Ys = Y_TOP - (rows - ROW_SIDE) / KY
    up, lo = srgb(0x66717A), srgb(0x858F97)
    # darker from above, lighter on the sides and the belly
    t = np.where(top, 1.0, np.where(bot, 0.0, sm(2.3, 2.6, Ys) * 0.7)) * np.ones((H, W), np.float32)
    col = lo[None, None, :] + (up - lo)[None, None, :] * t[..., None]
    rough = np.full((H, W), 0.58, np.float32)

    tone = 1 + 0.07 * (noise(rng, 170, 170) - 0.5) + 0.05 * (noise(rng, 36, 36) - 0.5) + 0.06 * (noise(rng, 300, 9) - 0.5)
    for _ in range(80):
        x, y = rng.integers(0, W - 80), rng.integers(0, H - 50)
        w, h = rng.integers(18, 90), rng.integers(10, 44)
        tone[y : y + h, x : x + w] *= 1 + rng.uniform(-0.05, 0.05)
    ln = np.zeros((H, W), np.float32)
    draw_lines(ln)
    grime = np.clip(blur(ln, 4) * 2.2, 0, 1) * (0.4 + 0.6 * noise(rng, 60, 20))
    # the engines' soot back along the fairing and the boom
    soot = sm(6.3, 6.9, S_) * sm(11.5, 8.0, S_) * np.where(side, sm(1.9, 2.2, Ys) * sm(3.1, 2.7, Ys), np.where(top, sm(0.1, 0.4, Zt) * sm(1.2, 0.8, Zt), 0))
    soot = soot * (0.5 + 0.5 * noise(rng, 120, 14))
    drip = bot * sm(3.0, 5.0, S_) * sm(8.0, 6.5, S_) * np.clip(noise(rng, 400, 5) * 1.8 - 0.8, 0, 1)
    # all of that is the wear, a picture of its own: the livery under it stays the paint alone
    tone *= (1 - 0.16 * grime) * (1 - 0.45 * soot) * (1 - 0.25 * drip)
    sk = [col, rough, ln, rng, None, tone]
    rough += 0.2 * soot + 0.1 * grime + 0.12 * (noise(rng, 50, 50) - 0.5)

    def mark(tr, pts, colour, a=1.0, r=None):
        skin_mark(sk, tr, pts, colour, a, r)

    # the anti-glare panel on the nose, the walkways beside the gearbox
    mark(t_top, [(0.3, 0), (0.3, 0.5), (0.95, 0.72), (0.95, 0)], 0x2B3035, 0.95, 0.85)
    mark(t_top, [(2.5, 0.28), (6.2, 0.28), (6.2, 0.62), (2.5, 0.62)], 0x454C53, 0.85, 0.95)
    # our own marks: the ring and the diamond on the cabin's side, a band and a chevron on the pylon
    def emblem(tr, s, a, r, colour):
        skin_emblem(sk, tr, s, a, r, colour)

    emblem(t_side, 6.75, 1.72, 0.3, 0x4C555D)
    mark(t_side, [(13.72, 3.55), (14.98, 3.55), (15.02, 3.78), (13.85, 3.78)], 0x2F343A, 0.95)
    mark(t_side, [(13.55, 2.75), (13.95, 3.05), (14.35, 2.75), (14.35, 2.62), (13.95, 2.92), (13.55, 2.62)], 0x2F343A, 0.92)
    # the red band round the boom ahead of the tail rotor: keep clear
    for tr, a0, a1 in ((t_side, 1.4, 2.3), (t_top, 0, 0.45), (t_bot, 0, 0.45)):
        mark(tr, [(12.2, a0), (12.42, a0), (12.42, a1), (12.2, a1)], 0x9C3A33, 0.9)

    return skin_end(sk)
