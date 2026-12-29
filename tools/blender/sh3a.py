"""The SH-3A, the sub hunter of the 1960s' wing: a boat's hull under five blades.

Its frame is the game's, as the MH-60S's is: the rotor's mast stands at x = 0, the wheels on y = 0. Stations run
aft of the nose, which is 5.09 m ahead of the mast. 16.69 m of fuselage, a rotor of 18.9 m, 5.13 m to the top of
the rotor head's dome. Its lines are read off a three-view of the real aircraft (it has no printed dimensions:
the scale is the fuselage's length, and it fits the published wheel base); the wheels are drawn there hanging in
flight, so the body is set 0.2 m lower on them, which gives the published heights.

Parts: `rotor` and `tailRotor` turn about their shafts (the game spins them); `blade1`…`blade5` are the rotor's
blades, each on its own hinge — folded, they lie aft over the tail; `pylon` is the tail from station 14.43, which
folds forward to starboard with the tail rotor on it and the tailplane over the boom; `door` is the cargo door to
starboard, which slides aft (a pose gives meters); `gearL` and `gearR` swing aft and up into the floats; `glass` is the
cockpit's glazing, `crew` the two pilots, `names` the squadron's name and the side number (words the game can
write anew)."""

COLL = "sh3a"
L = 10.18
STAGES = ["body", "top", "tail", "rotors", "gear", "inside", "bits", "finish", "marks", "paint"]
# our own: no real unit's
SQUADRON, NUMBER = "DIPPERS", "52"
FIRST, SECOND = 0x24508F, 0xE8E8E2
# where the tail folds
FOLD = 14.43
PYLON_TURN = 150.0
# along the sides: the crew's door to port, the cabin's windows, the cargo door to starboard
PDOOR = (2.08, 3.07)
WIN_A, WIN_B = (3.89, 4.54), (5.74, 6.37)
WIN_Y = (1.68, 2.43)
DOOR = (4.95, 6.65)
DOOR_Y = (1.0, 2.62)
SLIDE = 1.5
# the rotor: its shaft leans forward
TILT = 2.5 * DEG
UPH = (math.sin(TILT), math.cos(TILT), 0.0)
FWH = (math.cos(TILT), -math.sin(TILT), 0.0)
HUB = (0.0, 4.58, 0.0)
# a blade's hinge is this far out from the mast
HINGE, RAD, CHORD = 0.75, 9.45, 0.46
BLADES = 5
# folded: how far to starboard each blade's tip lies, and how far the blade is rolled leading edge down — the
# first stays where it is, over the tail; the two beside it swing in, the two ahead go round outside them
LANES = ((0.0, 0.0), (-0.38, 78.0), (-0.74, 78.0), (0.74, 78.0), (0.38, 78.0))
TAIL = (5.09 - 16.29, 4.08, -0.47)
TAIL_AX = (0.0, 0.0, -1.0)
# the wheels: the main ones under the floats, the small one under the hull's step
TRACK, MAIN_S, R_MAIN = 1.98, 3.71, 0.24
TAILW_S, R_TAILW = 10.85, 0.17
# a main leg swings aft and up about its head, and its wheels lie half sunk in the float's bottom
GEAR_PIVOT = (3.69, 0.76)
BRACE = (4.42, 0.62)
FLOAT_Z = 1.96


def hub_dir(a):
    """A blade that stands at a (degrees round from the nose toward starboard): the way it points and the way
    its leading edge looks, in the plane of the rotor."""
    c, s = math.cos(a * DEG), math.sin(a * DEG)
    return vadd(vmul(FWH, c), (0, 0, s)), vadd(vmul(FWH, s), (0, 0, -c))


def blade_at(k):
    return 180.0 + 360.0 / BLADES * k


def blade_fold(k):
    """Blade k: its hinge, and the one turn — an axis and degrees — that lays it folded. One turn about a
    leaning axis both swings it aft and rolls it on edge."""
    along, lead = hub_dir(blade_at(k))
    pivot = vadd(HUB, vmul(along, HINGE))
    lane, roll = LANES[k]
    if not roll:
        return pivot, UPH, 0.0
    b = math.pi - math.asin((lane - pivot[2]) / (RAD - HINGE))
    al1, side = hub_dir(b / DEG)
    roll *= DEG
    ld1 = vadd(vmul(side, math.cos(roll)), vmul(UPH, -math.sin(roll)))
    up1 = vadd(vmul(UPH, math.cos(roll)), vmul(side, math.sin(roll)))
    F0 = np.array([along, lead, UPH], float).T
    F1 = np.array([al1, ld1, up1], float).T
    R = F1 @ F0.T
    ang_ = math.acos(max(-1.0, min(1.0, (np.trace(R) - 1) / 2)))
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * math.sin(ang_))
    return pivot, tuple(float(v) for v in ax), ang_ / DEG


POSES = {
    "parked": {},
    "folded": dict({"pylon": PYLON_TURN}, **{"blade%d" % (k + 1): blade_fold(k)[2] for k in range(1, BLADES)}),
    "open": {"door": SLIDE},
    "flight": {"gear": -80},
    "rest": {},
}
GHOSTS = ("glass", "names")
SHOW = ("crew",)
# what it hunts with: a torpedo under either stub, between the hull and the float. The gap is 0.45 m where the float
# is widest and a torpedo 0.32 m thick, so it hangs in the middle of it, under the cargo door's sill, clear of the
# wheels in every pose. Its stores are a file of its time (ordnance60.py)
RACK_S, RACK_Y, RACK_Z = 4.4, 0.835, 1.313
LOADOUTS = {"torpedo": {"strut": "torpedo"}, "clean": {}}
EXTRA = {"armory": "ordnance60"}
# the atlas: 120 px a meter, the side view 5.2 m high
KX = KY = 120.0
ROW_TOP, ROW_BOT, ROW_SIDE = 0, 300, 600
Y_TOP = 5.2

# ---- the fuselage's sections, heights as it stands: the crown, the chine and the keel under it, the half
# width, where it is widest, how square it is above and below
H_top = C([[0, 1.31], [0.04, 1.52], [0.16, 1.73], [0.3, 1.91], [0.48, 2.06], [0.75, 2.42], [1.0, 2.74], [1.22, 2.91], [1.56, 3.01], [2.4, 3.04], [7.0, 3.04], [7.5, 3.2], [7.9, 3.37], [11.0, 3.3], [14.43, 3.22]])
H_keel = C([[0, 1.29], [0.02, 1.16], [0.07, 1.0], [0.18, 0.84], [0.31, 0.69], [0.45, 0.58], [0.63, 0.49], [0.8, 0.43], [0.98, 0.4], [10.65, 0.42], [10.97, 1.24], [14.43, 2.0]])
H_chine = C([[0, 1.3], [0.18, 1.16], [0.3, 1.09], [0.43, 0.91], [0.53, 0.81], [0.61, 0.74], [0.71, 0.68], [0.84, 0.62], [0.99, 0.57], [1.15, 0.55], [1.33, 0.54], [10.5, 0.54], [10.8, 0.94], [10.97, 1.25], [14.43, 2.0]])
H_hw = C([[0, 0.3], [0.02, 0.36], [0.1, 0.54], [0.22, 0.71], [0.35, 0.83], [0.44, 0.88], [0.54, 0.92], [0.96, 1.05], [1.21, 1.09], [8.5, 1.09], [8.98, 0.96], [9.46, 0.8], [9.9, 0.63], [10.35, 0.47], [14.43, 0.24]])
H_wl = C([[0, 1.3], [1.0, 1.3], [8.5, 1.35], [10.35, 1.6], [10.97, 2.2], [14.43, 2.62]])
H_eu = C([[0, 2], [0.5, 2.4], [1.0, 3.2], [1.56, 5], [2.4, 7], [7.5, 7], [9, 4], [10.5, 2.8], [14.43, 2.6]])
H_ed = C([[0, 2], [0.5, 2.6], [1.0, 4.5], [1.6, 8], [9.0, 8], [10.3, 4], [11, 2.6], [14.43, 2.6]])
# the glazing: the sill of the windscreen and of the cockpit's side windows, and their top
H_sill = C([[0.44, 2.05], [0.5, 2.02], [0.63, 1.98], [0.9, 1.88], [1.95, 1.88]])
GLASS = (0.5, 1.86)
BROW = 2.7
# the windscreen is three panes: this far out are the posts of the one in the middle
POST = 0.21
STATIONS = [0.02, 0.05, 0.1, 0.18, 0.3, 0.4, 0.5, 0.63, 0.8, 0.98, 1.02, 1.1, 1.3, 1.56, 1.86, 1.95, 2.2, 2.6, 3.2, 3.9, 4.6, 5.3, 6.0, 6.7, 7.3, 7.6, 7.9, 8.5, 8.98, 9.46, 9.9, 10.35, 10.65, 10.82, 10.97, 11.4, 12.2, 13.0, 13.8, FOLD]
# a half ring from the keel to the crown in five bands: the bottom, the chine, the side, the glazing's, the roof
SEG = (3, 3, 4, 5, 3)


def h_pt(s, t):
    """(y, z) of the section at station s: t from -90° (the keel) to 90° (the crown), on the starboard side."""
    c, sn = max(0.0, math.cos(t)), math.sin(t)
    hw, wl = H_hw(s), H_wl(s)
    if sn >= 0:
        e = H_eu(s)
        return (wl + (H_top(s) - wl) * sn ** (2 / e), hw * c ** (2 / e))
    e = H_ed(s)
    ch = H_chine(s)
    k = c ** (2 / e)
    # a boat's bottom: from the chine's height it falls to the keel in a shallow V
    return (wl - (wl - ch) * (-sn) ** (2 / e) - max(0.0, ch - H_keel(s)) * (1 - k), hw * k)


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
    if 0.44 < s < 1.95:
        hi = H_top(s) - 0.03
        # the windscreen's side panes run up to the posts of the pane in the middle; the side windows to the
        # roof's edge
        g_sill = t_at(s, min(hi - 0.04, H_sill(s)))
        post = math.acos(min(1.0, POST / H_hw(s)) ** (H_eu(s) / 2))
        roof = t_at(s, min(hi, BROW))
        g_brow = max(g_sill + 0.05, post + (roof - post) * float(sm(0.98, 1.02, s)))
        k = float(sm(0.44, 0.5, s) * sm(1.95, 1.86, s))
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
    if g == 4:
        return s0 >= GLASS[0] - 0.01 and s1 <= 0.99
    return g == 3 and s0 >= GLASS[0] - 0.01 and s1 <= GLASS[1] + 0.01


def side_slab(m, s0, s1, y0, y1, d0, d1, sgn=1, ns=6, ny=6):
    """A slab that follows the fuselage's side between two stations and two heights, from d0 to d1 outside
    the skin: a door, a window, a frame."""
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


def roof_y(s, z):
    """How high the section's upper half is, z out from the middle."""
    e = H_eu(s)
    c = min(1.0, abs(z) / H_hw(s)) ** (e / 2)
    wl = H_wl(s)
    return wl + (H_top(s) - wl) * math.sqrt(max(0.0, 1 - c * c)) ** (2 / e)


def roof_slab(m, s0, s1, z0, z1, d, sgn=1, ns=4, nz=3):
    """A thin slab that lies on the roof between two stations, from z0 to z1 out: a window overhead."""
    def grid(dd):
        return [[(X(s), roof_y(s, z) + dd, z * sgn) for s in [s0 + (s1 - s0) * a / ns for a in range(ns + 1)]] for z in [z0 + (z1 - z0) * b / nz for b in range(nz + 1)]]

    top, low = grid(d), grid(-0.02)
    for b in range(nz):
        for a in range(ns):
            q = [top[b][a], top[b][a + 1], top[b + 1][a + 1], top[b + 1][a]]
            m.add(q if sgn < 0 else q[::-1], [(0, 1, 2, 3)])
    edge = top[0] + [r[-1] for r in top[1:]] + top[-1][-2::-1] + [r[0] for r in top[-2:0:-1]]
    foot = low[0] + [r[-1] for r in low[1:]] + low[-1][-2::-1] + [r[0] for r in low[-2:0:-1]]
    n = len(edge)
    for i in range(n):
        k = (i + 1) % n
        q = [edge[i], edge[k], foot[k], foot[i]]
        m.add(q if sgn < 0 else q[::-1], [(0, 1, 2, 3)])


def blade(m, root, along, lead, up, r0, r1, chord, thick=0.095, droop=0.0, tip=0.0, n=7):
    """A rotor's blade from r0 to r1 out along `along`, its leading edge toward `lead`; it hangs `droop` at the
    tip, and the last `tip` meters are painted."""
    def sect(r, c):
        f = (r - r0) / (r1 - r0)
        o = vadd(vadd(root, vmul(along, r)), vmul(up, -droop * f * f))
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
    m.loft([sect(r0 - 0.02, chord * 0.5)] + [sect(r, chord) for r in rs], capB=not tip)
    if tip:
        m.use(mat("tip", 0xD9B23A, 0.6))
        m.loft([sect(r1 - tip, chord), sect(r1 - 0.03, chord), sect(r1, chord * 0.8)], capA=False)


def build_body():
    clear()
    P = mat("paint", 0xA4A8A0, 0.5, vcol=True)
    G = mat("glass", 0x35424A, 0.06, alpha=0.5)
    GL = mat("glare", 0x202326, 0.85)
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
            # the nose's top ahead of the windscreen is flat black, a material of its own: painted in the
            # skin, it ran in streaks down faces that look ahead
            skin.use(GL if band(j) == 4 and 0.04 < STATIONS[i] and STATIONS[i + 1] <= GLASS[0] + 0.01 else P)
            (glass if glazed(STATIONS[i], STATIONS[i + 1], band(j)) else skin).add(q, [(0, 1, 2, 3)])
    skin.use(P)
    # the nose's end, and the wall where the tail folds
    for r, c, fwd in ((rings[0], (X(0), 1.3, 0), True), (rings[-1], (X(FOLD), H_wl(FOLD), 0), False)):
        for j in range(n):
            k = (j + 1) % n
            skin.add([c, r[k], r[j]] if fwd else [c, r[j], r[k]], [(0, 1, 2)])
    skin.obj("body", recalc=False)
    glass.obj("glass", recalc=False, sharp=50)

    # the cockpit's lining: the same rings a little smaller, seen from within; its rear wall
    sh = Mesh()
    sh.use(mat("cockpit"))
    inner = [s for s in STATIONS if 0.39 < s < 2.3]
    lr = [h_ring(s, 0.94, 0.955) for s in inner]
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


def cowl(m, rows, e=2.8):
    """A fairing on the fuselage's back: (station, top, half width) by rows, each a boxy arch sunk into the
    roof."""
    rings = []
    for s, top, hw in rows:
        y0 = H_top(s) - 0.2
        rings.append(
            [(X(s), y0 + (top - y0) * max(0, math.sin(t)) ** (2 / e), hw * abs(math.cos(t)) ** (2 / e) * (1 if math.cos(t) >= 0 else -1)) for t in [math.pi * i / 16 for i in range(17)]]
            + [(X(s), y0, -hw * 0.5), (X(s), y0, hw * 0.5)]
        )
    m.loft(rings)


def build_top():
    clear(["body.top"])
    P = mat("paint")
    m = Mesh()
    m.use(P)
    # the two engines side by side over the cockpit's back, then the gearbox's hump behind them
    cowl(m, ((2.43, 3.6, 0.7), (2.52, 3.67, 0.75), (3.0, 3.72, 0.77), (3.6, 3.75, 0.78), (4.33, 3.77, 0.78), (4.5, 3.77, 0.74)))
    cowl(m, ((4.27, 3.8, 0.6), (4.33, 4.04, 0.66), (4.6, 4.11, 0.68), (5.07, 4.2, 0.69), (5.5, 4.25, 0.7), (6.0, 4.27, 0.7), (6.4, 4.23, 0.68), (6.7, 4.14, 0.64), (6.9, 4.03, 0.6), (7.14, 3.78, 0.53), (7.28, 3.58, 0.47), (7.67, 3.53, 0.38), (7.82, 3.36, 0.3)), 2.5)
    # the mast's fairing
    m.spin(vadd(HUB, vmul(UPH, -0.42)), UPH, [(0, 0.32), (0.08, 0.24), (0.16, 0.19)], 16)
    for sgn, _ in SIDES:
        # an engine's intake with the bullet in it
        c = (X(2.43), 3.4, 0.37 * sgn)
        m.use(P)
        m.spin(c, (-1, 0, 0), [(-0.12, 0.2), (-0.14, 0.23), (-0.08, 0.26), (0.06, 0.27)], 16, capA=False, capB=False)
        m.use(mat("dark"))
        m.spin(vadd(c, (0.02, 0, 0)), (-1, 0, 0), [(0, 0.21), (0.01, 0.21)], 14)
        m.spin(vadd(c, (0.125, 0, 0)), (-1, 0, 0), [(0, 0.2), (0.11, 0.205)], 14, capA=False, capB=False)
        m.use(mat("steel"))
        m.spin(vadd(c, (0.16, 0, 0)), (-1, 0, 0), [(0, 0.005), (0.07, 0.06), (0.16, 0.085)], 12)
        # its exhaust out of the cowl's side, ahead of the gearbox
        m.use(mat("nozzle", 0x4A443E, 0.45, metal=0.8))
        e0 = (X(4.13), 3.31, 0.66 * sgn)
        d = (-0.25, -0.05, sgn)
        m.spin(e0, d, [(0, 0.27), (0.22, 0.26), (0.26, 0.25), (0.25, 0.22), (0.02, 0.23)], 16, capA=False, capB=False)
        m.use(mat("dark"))
        m.spin(vadd(e0, vmul(vunit(d), 0.04)), d, [(0, 0.23), (0.01, 0.23)], 12)
    # the oil cooler's grille in the step of the hump
    m.use(mat("dark"))
    for z in (-0.32, -0.12, 0.12, 0.32):
        m.box((X(4.33) + 0.006, 3.9, z), 0.006, 0.1, 0.07)
    m.obj("body.top")


def fin_ring(y, le, te, w, blunt):
    """The tail pylon at one height: pointed ahead where it is a fin, cut square where it meets the boom."""
    us = (0, 0.08, 0.3, 0.62, 1)
    hs = [a + (b - a) * blunt for a, b in zip((0.05, 0.62, 1, 0.75, 0.06), (1, 1, 1, 0.78, 0.06))]
    c = te - le
    return [(X(le + c * u), y, w * h) for u, h in zip(us, hs)] + [(X(le + c * u), y, -w * h) for u, h in reversed(list(zip(us, hs)))]


def build_tail():
    clear(["pylon"])
    P = mat("paint")
    m = Mesh()
    m.use(P)
    # the pylon: the boom's end, then a fin swept up and aft, the tail rotor's gearbox near its top
    rows = ((2.03, FOLD, 14.68, 0.08, 1), (2.2, FOLD, 15.03, 0.19, 1), (2.5, FOLD, 15.47, 0.235, 1), (2.9, FOLD, 15.85, 0.225, 1), (3.15, FOLD, 16.09, 0.17, 1), (3.24, 14.6, 16.17, 0.16, 0.3))
    rows += ((3.34, 15.12, 16.27, 0.15, 0), (3.5, 15.3, 16.42, 0.14, 0), (3.8, 15.63, 16.66, 0.125, 0), (3.95, 15.79, 16.68, 0.12, 0), (4.15, 16.01, 16.58, 0.1, 0), (4.3, 16.12, 16.47, 0.08, 0), (4.38, 16.22, 16.37, 0.03, 0))
    m.loft([fin_ring(*r) for r in rows])
    m.ball((TAIL[0], TAIL[1], -0.16), 0.3, 0.2, 0.2, 12)
    m.use(mat("steel"))
    m.tube((TAIL[0], TAIL[1], -0.2), vadd(TAIL, (0, 0, 0.02)), 0.07, 0.06, 10)
    # the tailplane, out to starboard: folded, it lies over the boom
    m.use(P)
    rings = []
    for z, le, te, t in ((0.08, 15.3, 16.4, 0.045), (1.0, 15.36, 16.3, 0.04), (1.96, 15.42, 16.21, 0.032), (2.04, 15.5, 16.12, 0.02)):
        c = te - le
        rings.append([(X(le + c * u), 3.6 + t * h, z) for u, h in ((0, 0), (0.08, 0.7), (0.3, 1), (0.65, 0.6), (1, 0.05))] + [(X(le + c * u), 3.6 - t * h, z) for u, h in ((1, 0.05), (0.65, 0.6), (0.3, 1), (0.08, 0.7))])
    m.loft(rings)
    m.use(mat("steel"))
    m.tube((X(15.75), 3.05, 0.2), (X(15.8), 3.57, 1.05), 0.022, 0.022, 6)
    m.obj("pylon", (X(FOLD), 2.6, 0.24), (0, 1, 0))


def build_rotors():
    clear(["blade", "rotor", "tailRotor"])
    ST, GR = mat("steel"), mat("gear")
    # ---- the main rotor: the head between its plates, the dome over it, five blades that hang a little at rest
    m = Mesh()
    m.use(ST)
    m.spin(vadd(HUB, vmul(UPH, -0.3)), UPH, [(0, 0.2), (0.02, 0.46), (0.09, 0.46), (0.11, 0.2)], 18)
    m.spin(vadd(HUB, vmul(UPH, -0.4)), UPH, [(0, 0.1), (0.3, 0.1)], 10, capA=False, capB=False)
    m.use(GR)
    m.spin(vadd(HUB, vmul(UPH, -0.14)), UPH, [(0, 0.2), (0.04, 0.3), (0.24, 0.3), (0.28, 0.2)], 18)
    m.spin(vadd(HUB, vmul(UPH, 0.12)), UPH, [(0, 0.3), (0.02, 0.42), (0.07, 0.42), (0.09, 0.2), (0.2, 0.16)], 18)
    m.use(mat("paint"))
    m.spin(vadd(HUB, vmul(UPH, 0.25)), UPH, [(0, 0.47), (0.03, 0.48), (0.12, 0.43), (0.2, 0.35), (0.27, 0.22), (0.31, 0.08)], 20)
    for k in range(BLADES):
        along, lead = hub_dir(blade_at(k))
        m.use(GR)
        # the arm out to the hinge, the damper beside it, the rod that sets the blade's pitch
        m.tube(vadd(HUB, vmul(along, 0.24)), vadd(HUB, vmul(along, HINGE - 0.08)), 0.085, 0.07, 10)
        m.use(mat("trim"))
        m.tube(vadd(vadd(HUB, vmul(along, 0.3)), vmul(lead, -0.17)), vadd(vadd(HUB, vmul(along, HINGE)), vmul(lead, -0.13)), 0.035, 0.035, 8)
        m.use(ST)
        m.tube(vadd(vadd(HUB, vmul(along, 0.36)), vadd(vmul(lead, 0.2), vmul(UPH, -0.24))), vadd(vadd(HUB, vmul(along, 0.66)), vadd(vmul(lead, 0.2), vmul(UPH, -0.02))), 0.016, 0.016, 6)
    rotor = m.obj("rotor", HUB, UPH)
    # each blade on its hinge: the pin, the sleeve it is bolted in, then the blade
    for k in range(BLADES):
        along, lead = hub_dir(blade_at(k))
        pivot, axis, _ = blade_fold(k)
        m = Mesh()
        m.use(ST)
        m.tube(vadd(pivot, vmul(UPH, -0.1)), vadd(pivot, vmul(UPH, 0.1)), 0.045, 0.045, 10)
        m.tube(vadd(pivot, vmul(along, -0.06)), vadd(pivot, vmul(along, 0.4)), 0.06, 0.05, 10)
        blade(m, HUB, along, lead, UPH, HINGE + 0.36, RAD, CHORD, droop=0.3, tip=0.3, n=8)
        m.obj("blade%d" % (k + 1), pivot, axis, rotor)

    # ---- the tail rotor: five blades on the pylon's port side
    m = Mesh()
    u = (1.0, 0.0, 0.0)
    w = vcross(TAIL_AX, u)
    m.use(ST)
    m.tube(vadd(TAIL, vmul(TAIL_AX, -0.05)), vadd(TAIL, vmul(TAIL_AX, 0.12)), 0.09, 0.07, 10)
    for k in range(5):
        a = (90 + 72 * k) * DEG
        along = vadd(vmul(u, math.cos(a)), vmul(w, math.sin(a)))
        lead = vcross(TAIL_AX, along)
        blade(m, vadd(TAIL, vmul(TAIL_AX, 0.05)), along, lead, TAIL_AX, 0.13, 1.615, 0.26, thick=0.1, tip=0.14, n=3)
    m.obj("tailRotor", TAIL, TAIL_AX, bpy.data.objects["pylon"])


# a float under each side: (station, top, bottom, half width)
FLOAT = ((3.19, 1.18, 1.18, 0.0), (3.24, 1.36, 1.02, 0.14), (3.34, 1.48, 0.92, 0.25), (3.5, 1.56, 0.8, 0.35), (3.8, 1.57, 0.7, 0.41), (4.2, 1.5, 0.62, 0.42), (4.7, 1.38, 0.55, 0.38), (5.2, 1.22, 0.5, 0.3), (5.65, 1.09, 0.44, 0.2), (6.05, 1.02, 0.38, 0.1), (6.42, 0.95, 0.34, 0.015))


def float_ring(s, top, bot, hw, z):
    # its tail toes in toward the hull
    z -= 0.12 * float(sm(4.2, 6.42, s))
    mid = bot + (top - bot) * 0.55
    out = []
    for i in range(14):
        t = 2 * math.pi * i / 14
        c, sn = math.cos(t), math.sin(t)
        y = mid + (top - mid) * sn if sn >= 0 else mid + (mid - bot) * sn * abs(sn) ** 0.3
        out.append((X(s), y, z + hw * (abs(c) ** 0.8) * (1 if c >= 0 else -1)))
    return out


def build_gear():
    clear(["body.floats", "body.gear", "gear"])
    P, W, ST, TR = mat("paint"), mat("gear"), mat("steel"), mat("trim")
    m = Mesh()

    def one(sgn, side):
        m.use(P)
        m.loft([float_ring(s, t, b, max(hw, 0.004), FLOAT_Z) for s, t, b, hw in FLOAT])
        # the stub that carries it, and the strut up to the cabin's side
        rings = []
        for zz, le, te, th, y in ((0.98, 3.33, 5.39, 0.17, 1.04), (1.7, 3.45, 5.2, 0.15, 1.04)):
            c = te - le
            rings.append([(X(le + c * u), y + th * h, zz) for u, h in ((0, 0), (0.06, 0.7), (0.3, 1), (0.65, 0.7), (1, 0.05))] + [(X(le + c * u), y - th * h, zz) for u, h in ((1, 0.05), (0.65, 0.7), (0.3, 1), (0.06, 0.7))])
        m.loft(rings)
        a, b = (X(3.81), 1.5, 1.78), (X(3.88), 2.62, 1.02)
        d = vunit(vsub(b, a))
        across = vunit(vcross(d, (1, 0, 0)))
        m.loft([[vadd(vadd(p, (dx, 0, 0)), vmul(across, dn)) for dx, dn in ((0.13, 0), (0.02, 0.045), (-0.13, 0), (0.02, -0.045))] for p in (a, b)])
        # the rack a torpedo hangs from: a slim box up into the stub, its hooks, the pads that steady what hangs there
        rings = []
        for u, h, w in ((-0.5, 0.05, 0.01), (-0.42, 0.012, 0.045), (0.36, 0.012, 0.045), (0.5, 0.06, 0.01)):
            y0, y1 = RACK_Y + h, 1.0
            rings.append([(X(RACK_S + u), y0, RACK_Z - w), (X(RACK_S + u), y0, RACK_Z + w), (X(RACK_S + u), y1, RACK_Z + w), (X(RACK_S + u), y1, RACK_Z - w)])
        m.loft(rings)
        m.use(TR)
        for du in (-0.3, 0.3):
            for w in (-1, 1):
                m.tube((X(RACK_S + du), RACK_Y + 0.045, RACK_Z + 0.03 * w), (X(RACK_S + du), RACK_Y - 0.012, RACK_Z + 0.09 * w), 0.013, 0.013, 6)

    m.mirror(one)
    m.obj("body.floats", recalc=False)
    for sgn, side in SIDES:
        hard("strut" + side, (X(RACK_S), RACK_Y, RACK_Z * sgn))
    # a main leg under each float: two wheels on one axle, the brace it swings up on
    for sgn, side in SIDES:
        def leg(m):
            hub = (X(MAIN_S), R_MAIN, TRACK)
            m.use(W)
            m.tube((X(GEAR_PIVOT[0]), GEAR_PIVOT[1], TRACK), (hub[0], hub[1] + 0.02, TRACK), 0.05, 0.045, 10)
            m.tube((X(BRACE[0]), BRACE[1], TRACK), (hub[0] - 0.03, hub[1] + 0.05, TRACK), 0.035, 0.03, 8)
            m.use(ST)
            m.tube((hub[0], hub[1], TRACK - 0.2), (hub[0], hub[1], TRACK + 0.2), 0.035, 0.035, 8)
            for dz in (-0.19, 0.19):
                wheel(m, (hub[0], hub[1], TRACK + dz), R_MAIN, 0.14, 22)

        sided("gear" + side, sgn, leg, (X(GEAR_PIVOT[0]), GEAR_PIVOT[1], TRACK), (0, 0, 1))
    # the tail wheel in its fork, under the hull's step
    m = Mesh()
    hub = (X(TAILW_S), R_TAILW, 0)
    m.use(W)
    m.tube((X(10.62), 0.62, 0), (X(10.7), 0.44, 0), 0.06, 0.05, 10)
    for sgn in (1, -1):
        m.plate([(X(10.64), 0.46, 0.075 * sgn), (X(10.76), 0.46, 0.075 * sgn), (hub[0] - 0.04, hub[1] - 0.03, 0.075 * sgn), (hub[0] + 0.06, hub[1] - 0.02, 0.075 * sgn)], (0, 0, 0.012 * sgn))
    m.box((X(10.7), 0.46, 0), 0.07, 0.03, 0.085)
    wheel(m, hub, R_TAILW, 0.11, 18)
    m.obj("body.gear")


SEAT_S, FLOOR = 1.5, 1.14


def build_inside():
    clear(["body.cockpit", "crew"])
    m = Mesh()
    m.use(mat("cockpit"))
    # the floor, the panel under its shield, the console between the seats, the wall behind
    m.box((X(1.35), FLOOR - 0.02, 0), 0.9, 0.02, 0.95)
    m.plate([(X(0.62), FLOOR, -0.75), (X(0.62), FLOOR, 0.75), (X(0.72), 1.98, 0.75), (X(0.72), 1.98, -0.75)], (-0.06, 0, 0))
    m.plate([(X(0.56), 2.0, -0.8), (X(0.56), 2.0, 0.8), (X(0.9), 2.06, 0.8), (X(0.9), 2.06, -0.8)], (0, 0.03, 0))
    m.box((X(1.2), FLOOR + 0.2, 0), 0.4, 0.2, 0.13)
    m.box((X(2.16), 2.0, 0), 0.02, 0.9, 0.95)
    m.use(mat("screen", 0x39403A, 0.5))
    for z in (-0.45, 0.45):
        m.plate([(X(0.785), 1.5, z - 0.22), (X(0.785), 1.5, z + 0.22), (X(0.81), 1.92, z + 0.22), (X(0.81), 1.92, z - 0.22)], (-0.01, 0, 0))
    for sgn, _ in SIDES:
        # a seat each, the stick, the lever at its side
        m.use(mat("seat", 0x4B4F47, 0.85))
        z = 0.46 * sgn
        m.box((X(SEAT_S - 0.06), FLOOR + 0.4, z), 0.24, 0.05, 0.23)
        m.plate([(X(SEAT_S + 0.16), FLOOR + 0.36, z - 0.23), (X(SEAT_S + 0.16), FLOOR + 0.36, z + 0.23), (X(SEAT_S + 0.28), FLOOR + 1.3, z + 0.21), (X(SEAT_S + 0.28), FLOOR + 1.3, z - 0.21)], (-0.07, 0, 0))
        m.use(mat("trim"))
        m.path([(X(SEAT_S - 0.4), FLOOR, z), (X(SEAT_S - 0.37), FLOOR + 0.3, z), (X(SEAT_S - 0.33), FLOOR + 0.42, z)], 0.015, 6)
        m.path([(X(SEAT_S + 0.02), FLOOR + 0.3, z - 0.29 * sgn), (X(SEAT_S - 0.18), FLOOR + 0.5, z - 0.29 * sgn)], 0.015, 6)
    m.obj("body.cockpit")
    # the two who fly it
    m = Mesh()
    for sgn, _ in SIDES:
        fig_baked(m, (X(SEAT_S), FLOOR + 0.48 - 0.9, 0.46 * sgn), 0, {"leg": 82, "shin": -72, "arm": 34, "fore": 50}, "pilot", lean=-4)
    m.obj("crew")


def build_bits():
    clear(["body.bits", "body.windows", "door"])
    P, ST, TR = mat("paint"), mat("steel"), mat("trim")
    m = Mesh()
    # the posts of the cockpit's glazing, laid over the glass: beside the windscreen, behind the side windows
    m.use(P)
    for sgn, _ in SIDES:
        side_slab(m, 1.0, 1.07, 1.9, 2.62, -0.004, 0.012, sgn, 1, 5)
        # the windscreen's two posts, up from the sill to the roof
        m.path([(X(s), h_pt(s, h_cuts(s)[4])[0], h_pt(s, h_cuts(s)[4])[1] * sgn) for s in (0.5, 0.63, 0.8, 0.98)], 0.022, 6)
        side_slab(m, 1.3, 1.86, BROW - 0.03, BROW + 0.04, -0.004, 0.012, sgn, 3, 1)
    for sgn, _ in SIDES:
        m.use(ST)
        # the pitot tubes on the nose, the wipers
        m.tube((X(0.3), H_top(0.3) - 0.05, 0.3 * sgn), (X(0.3), H_top(0.3) + 0.1, 0.3 * sgn), 0.012, 0.012, 6)
        m.tube((X(0.32), H_top(0.3) + 0.1, 0.3 * sgn), (X(0.05), H_top(0.3) + 0.1, 0.3 * sgn), 0.012, 0.006, 6)
        m.use(TR)
        m.path([(X(0.52), 2.13, 0.3 * sgn), (X(0.75), 2.4, 0.34 * sgn), (X(0.95), 2.62, 0.38 * sgn)], 0.008, 4)
        # the lights: green to starboard, red to port, on the floats' noses
        col = 0x2FA052 if sgn > 0 else 0xB5302A
        m.use(mat("lamp_%x" % col, col, 0.3, emit=1.5))
        m.ball((X(3.6), 1.22, (FLOAT_Z + 0.42) * sgn), 0.04, 0.025, 0.02, 8)
    # the cargo door's rails, the hoist over its forward edge
    m.use(ST)
    mid, half = (DOOR[0] + DOOR[1] + SLIDE) / 2, (DOOR[1] + SLIDE - DOOR[0]) / 2 + 0.05
    for y in (DOOR_Y[1] + 0.05, DOOR_Y[0] - 0.04):
        m.box((X(mid), y, H_hw(6.0) + 0.02), half, 0.015, 0.015)
    m.use(P)
    h0 = DOOR[0] + 0.1
    m.plate([(X(h0), 2.78, 1.0), (X(h0 + 0.5), 2.78, 1.0), (X(h0 + 0.45), 2.92, 1.36), (X(h0 + 0.1), 2.92, 1.36)], (0, 0.09, 0))
    m.use(ST)
    m.tube((X(h0 + 0.12), 2.95, 1.36), (X(h0 + 0.42), 2.95, 1.36), 0.09, 0.09, 12)
    m.use(TR)
    m.tube((X(h0 + 0.27), 2.86, 1.39), (X(h0 + 0.27), 2.7, 1.39), 0.012, 0.012, 5)
    m.ball((X(h0 + 0.27), 2.66, 1.39), 0.035, 0.045, 0.035, 8)
    # aerials: a blade under the hull and one on the boom, the long wire's posts along the port side, a whip
    m.use(P)
    for s, up in ((8.9, 1), (11.9, 1), (11.7, -1)):
        y = H_top(s) - 0.02 if up > 0 else H_keel(s) + 0.02
        rings = []
        for h, c0, c1, w in ((-0.03, 0, 0.36, 0.014), (0.14, 0.05, 0.35, 0.01), (0.26, 0.17, 0.34, 0.004)):
            rings.append([(X(s + c0), y + h * up, 0), (X(s + (c0 + c1) / 2), y + h * up, w), (X(s + c1), y + h * up, 0), (X(s + (c0 + c1) / 2), y + h * up, -w)])
        m.loft(rings)
    m.use(ST)
    posts = [(s, H_top(s) - 0.1, -(H_hw(s) * 0.75 + 0.16)) for s in (8.3, 10.2, 12.2, 14.0)]
    m.path([(X(s), y, z) for s, y, z in posts], 0.008, 5)
    for s, y, z in posts:
        m.tube((X(s), y, z + 0.17), (X(s), y, z), 0.01, 0.008, 5)
    # the hook for a slung load, the lamp under the nose, the red beacons on the boom and under the hull
    m.use(TR)
    m.box((X(5.1), H_keel(5.1) - 0.03, 0), 0.1, 0.05, 0.07)
    m.use(mat("lamp", 0xE9E6D8, 0.2, emit=2.0))
    m.tube((X(0.75), 0.52, 0.32), (X(0.75), 0.45, 0.32), 0.07, 0.07, 10)
    for p in ((X(9.6), H_top(9.6) + 0.02, 0), (X(6.9), H_keel(6.9) - 0.03, 0)):
        m.use(mat("lamp_red", 0xB5302A, 0.3, emit=1.5))
        m.ball(p, 0.045, 0.05, 0.045, 8)
    m.obj("body.bits")

    # the windows: the cabin's, the crew door's, the low ones in the nose and the ones over the pilots' heads;
    # and under the cargo door the dark of the cabin that shows when it slides away
    m = Mesh()
    m.use(mat("dark"))
    side_slab(m, DOOR[0] + 0.06, DOOR[1] - 0.06, DOOR_Y[0] + 0.06, DOOR_Y[1] - 0.06, 0.002, 0.008, 1, 4, 4)
    m.use(mat("window"))
    side_slab(m, WIN_A[0], WIN_A[1], WIN_Y[0], WIN_Y[1], 0.002, 0.012, 1, 3, 3)
    for w in (WIN_A, WIN_B):
        side_slab(m, w[0], w[1], WIN_Y[0], WIN_Y[1], 0.002, 0.012, -1, 3, 3)
    side_slab(m, PDOOR[0] + 0.17, PDOOR[1] - 0.18, 2.14, 2.56, 0.002, 0.012, -1, 3, 3)
    for sgn, _ in SIDES:
        side_slab(m, 0.26, 0.84, 1.38, 1.74, -0.03, 0.022, sgn, 6, 5)
        roof_slab(m, 1.24, 1.84, 0.3, 0.78, 0.012, sgn)
    m.obj("body.windows")
    # the cargo door, to starboard: it slides aft, and a pose gives it meters
    m = Mesh()
    m.use(P)
    side_slab(m, DOOR[0], DOOR[1], DOOR_Y[0], DOOR_Y[1], 0.012, 0.045, 1, 6, 6)
    m.use(mat("window"))
    side_slab(m, DOOR[0] + 0.55, DOOR[0] + 1.18, WIN_Y[0], WIN_Y[1], 0.04, 0.052, 1, 3, 3)
    m.use(TR)
    m.box((X(DOOR[0] + 0.16), 1.6, H_hw(5.0) + 0.06), 0.07, 0.02, 0.012)
    ob = m.obj("door", (X((DOOR[0] + DOOR[1]) / 2), 1.8, 1.1), (-1, 0, 0))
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
        words["number"] = letters(body, out, sgn, 0, NUMBER, 2, 1.08, 1.16, 0.5)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 8, 11.55, 2.5, 0.27)
    words_obj("names", out, m, words)


# ---------------------------------------------------------------- the paint
FRAMES = [0.5, 0.98, 2.08, 3.07, 3.9, 4.95, 5.8, 6.65, 7.6, 8.5, 9.46, 10.35, 11.4, 12.2, 13.0, 13.8]


def roofline(s):
    """Above this the side is white: the cowls, and a strip along the boom's back."""
    return np.where(s < 7.8, 2.97, H_top(np.clip(s, 0, FOLD)) - 0.2)


def draw_lines(ln):
    for tr in (t_top, t_bot):
        for s in FRAMES:
            pl(ln, tr, [(s, 0), (s, H_hw(s) + 0.02)], 1.15, 0.85)
        pl(ln, tr, [(s, 0.45 * H_hw(s)) for s in np.arange(0.5, FOLD, 0.4)], 1.1, 0.6)
        # the tailplane: its spar, ribs
        pl(ln, tr, [(15.7, 0.1), (15.72, 2.0)], 1.1, 0.8)
        for z in (0.7, 1.4):
            pl(ln, tr, [(15.36, z), (16.32, z)], 1.1, 0.7)
        # the floats: a seam along each
        pl(ln, tr, [(3.3, FLOAT_Z), (6.1, FLOAT_Z)], 1.1, 0.7)
    # the top: the cowlings' doors, the gearbox's covers, the fold of the tail
    for s0, s1, z0, z1 in ((2.6, 3.4, 0.05, 0.7), (3.5, 4.25, 0.05, 0.7), (4.5, 5.3, 0.05, 0.62), (5.4, 6.6, 0.05, 0.62), (6.7, 7.5, 0.05, 0.4)):
        box(ln, t_top, s0, s1, z0, z1)
    # the bottom: the hatch the sonar goes down through, the hull's keel
    box(ln, t_bot, 6.05, 6.75, 0.0, 0.36, 1.3, 0.95)
    pl(ln, t_bot, [(0.4, 0.02), (10.6, 0.02)], 1.4, 0.9)
    # the side: frames, the crew's door in two halves, the cargo door, the cowlings, the chine's rail
    for s in FRAMES:
        pl(ln, t_side, [(s, H_keel(s) - 0.02), (s, H_top(s) + 0.02)], 1.15, 0.85)
    box(ln, t_side, PDOOR[0], PDOOR[1], 1.0, 2.74, 1.3, 0.95)
    pl(ln, t_side, [(PDOOR[0], 1.88), (PDOOR[1], 1.88)], 1.2, 0.9)
    box(ln, t_side, DOOR[0] + 0.03, DOOR[1] - 0.03, DOOR_Y[0] + 0.03, DOOR_Y[1] - 0.03, 1.2, 0.8)
    for w in (WIN_A, WIN_B):
        box(ln, t_side, w[0] - 0.04, w[1] + 0.04, WIN_Y[0] - 0.04, WIN_Y[1] + 0.04, 1.1, 0.7)
    for s0, s1, y0, y1 in ((2.6, 3.4, 3.1, 3.62), (3.5, 4.25, 3.1, 3.62), (4.5, 5.3, 3.1, 3.95), (5.4, 6.6, 3.1, 4.05), (6.7, 7.4, 3.1, 3.6), (0.15, 0.55, 1.2, 1.55)):
        box(ln, t_side, s0, s1, y0, y1)
    pl(ln, t_side, [(s, float(H_chine(s)) + 0.05) for s in np.arange(1.3, 10.6, 0.3)], 1.3, 0.8)
    pl(ln, t_side, [(5.42, 1.12), (8.78, 1.15), (10.43, 1.2), (10.99, 1.26)], 1.3, 0.8)
    for dy in (-0.25, 0.3):
        pl(ln, t_side, [(s, float(H_wl(s)) + dy) for s in np.arange(11.2, FOLD, 0.4)], 1.1, 0.65)
    # where the tail folds, its hinges; the pylon's spar and ribs
    pl(ln, t_side, [(FOLD, 2.0), (FOLD, 3.24)], 1.6, 1.0)
    pl(ln, t_side, [(15.2, 2.6), (16.3, 4.2)], 1.1, 0.8)
    for y in (2.9, 3.4, 3.9):
        pl(ln, t_side, [(14.5 + max(0, y - 3.2) * 1.05, y), (15.49 + (y - 2.52) * 0.95, y)], 1.1, 0.7)


def build_paint():
    GRAY, WHITE = 0xA4A8A0, 0xE6E6E0
    sk = skin_begin(63, GRAY, draw_lines)
    col, rough, rng = sk[0], sk[1], sk[3]
    rows = np.arange(TEX, dtype=np.float32)[:, None]
    S_ = (np.arange(TEX, dtype=np.float32) / KX)[None, :]
    top, side = rows < ROW_BOT - 3, rows >= ROW_SIDE - 3
    Zt = rows / KX
    Ys = Y_TOP - (rows - ROW_SIDE) / KY
    # white from above: the fuselage's back, the cowls, the boom's back — the floats and the tailplane stay gray
    white = np.where(top, (Zt < 1.1) * 1.0, np.where(side, sm(-0.02, 0.02, Ys - roofline(S_)), 0.0)) * np.ones((TEX, TEX), np.float32)
    col += (srgb(WHITE) - col) * white[..., None]
    # the engines' soot back along the hump and the boom
    soot = sm(4.1, 4.5, S_) * sm(9.5, 6.0, S_) * np.where(side, sm(3.0, 3.2, Ys) * sm(3.9, 3.5, Ys), np.where(top, sm(0.3, 0.6, Zt) * sm(1.1, 0.8, Zt), 0))
    soot = soot * (0.5 + 0.5 * noise(rng, 120, 14))
    sk[5] *= 1 - 0.4 * soot
    rough += 0.2 * soot

    def mark(tr, pts, color, a=1.0, r=None):
        skin_mark(sk, tr, pts, color, a, r)

    # the walkways beside the cowls
    mark(t_top, [(2.5, 0.84), (7.4, 0.84), (7.4, 1.04), (2.5, 1.04)], 0x6F7578, 0.7, 0.95)
    # our own marks: the ring and the diamond on the cabin's side, the squadron's colors on the pylon's top
    skin_emblem(sk, t_side, 9.1, 2.3, 0.3, 0x5C6266)
    mark(t_side, [(15.9, 4.02), (16.66, 4.02), (16.6, 4.14), (16.48, 4.3), (16.3, 4.4), (16.12, 4.32), (16.0, 4.16)], FIRST, 0.95)
    mark(t_side, [(15.76, 3.9), (16.69, 3.9), (16.66, 4.02), (15.9, 4.02)], SECOND, 0.95)
    # the yellow band round the boom ahead of the tail rotor: keep clear
    for tr, a0, a1 in ((t_side, 1.7, 3.4), (t_top, 0, 0.4), (t_bot, 0, 0.4)):
        mark(tr, [(13.45, a0), (13.75, a0), (13.75, a1), (13.45, a1)], 0xD9B23A, 0.92)
    return skin_end(sk)
