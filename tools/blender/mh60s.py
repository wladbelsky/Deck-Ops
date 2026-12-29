"""The MH-60S, the helicopter that brings supplies.

Its frame is the game's (`TYPES.mh60`): the rotor's mast stands at x = 0, the wheels on y = 0. Stations run aft
of the nose, which is 4.66 m ahead of the mast. 15.44 m of fuselage, a rotor of 16.36 m, 3.76 m to the top of the
rotor's head, 5.13 m to the top of the tail rotor's circle.

Its lines are the UH-60's, whose airframe it has: the side view with printed dimensions out of the U.S. Army's
operator's manual TM 1-1520-237-10 (Wikimedia Commons, "Sikorsky UH-60 Black Hawk dimensions.png", public domain),
48.4 px a meter, every height taken 0.08 m higher than drawn (its printed clearances say so) and the rotor's head
at its printed height; what lies across from the plan of a three-view of the SH-60B (Commons, "Sikorsky SH-60B
Seahawk orthographical image.svg" by FOX 52, CC BY-SA 4.0), which has the same body and boom.

Parts: `rotor` and `tailRotor` turn about their shafts (the game spins them); `blade1`…`blade4` are the rotor's
blades, each on its own hinge — folded, they lie aft along the tail; `stab` is the tailplane, `doorL` and
`doorR` slide aft (a pose gives meters), `glass` is the cockpit's glazing, `crew` the two pilots, `names` the
squadron's name and the side number (words the game can write anew)."""

COLL = "mh60s"
L = 9.32
STAGES = ["body", "top", "tail", "rotors", "gear", "inside", "bits", "finish", "marks", "paint"]
# our own: no real unit's
SQUADRON, NUMBER = "TERNS", "61"
# along the side: the gunner's window, then the cabin's door, whose front edge is at the main leg
GUN_WIN = (2.76, 3.38)
DOOR = (3.42, 5.62)
SLIDE = 1.5
# the blades' plane: the head's top is 0.26 m over it, the printed 3.76 m
HUB = (0.0, 3.5, 0.0)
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
# the atlas: 130 px a meter, the side view 4.45 m high
KX = KY = 130.0
ROW_TOP, ROW_BOT, ROW_SIDE = 0, 310, 620
Y_TOP = 4.45

# ---- the fuselage's sections: the crown, the keel, the half width, where it is widest, how square it is
H_top = C([[0, 1.02], [0.05, 1.1], [0.15, 1.21], [0.3, 1.29], [0.5, 1.35], [0.75, 1.48], [1.0, 1.6], [1.3, 1.87], [1.6, 2.05], [1.9, 2.22], [2.1, 2.25], [6.4, 2.25], [7.2, 2.27], [7.6, 2.33], [8.0, 2.28], [8.5, 2.15], [9.0, 2.01], [9.5, 1.95], [10, 1.88], [10.5, 1.82], [11, 1.75], [11.5, 1.7], [12, 1.65], [12.4, 1.61], [12.8, 1.5], [13.2, 1.4], [13.6, 1.3], [14.0, 1.2], [14.12, 1.13]])
H_bot = C([[0, 0.98], [0.05, 0.87], [0.15, 0.74], [0.3, 0.66], [0.5, 0.58], [0.75, 0.53], [1.0, 0.51], [1.3, 0.48], [1.6, 0.47], [7.5, 0.47], [8.0, 0.51], [8.5, 0.53], [9.0, 0.57], [9.5, 0.6], [10.5, 0.64], [11.0, 0.65], [11.5, 0.69], [12.0, 0.75], [12.4, 0.77], [12.8, 0.82], [13.2, 0.89], [13.6, 0.95], [14.0, 1.01], [14.12, 1.07]])
H_hw = C([[0, 0.05], [0.05, 0.32], [0.15, 0.52], [0.4, 0.82], [1.0, 1.05], [1.6, 1.14], [2.2, 1.18], [6.2, 1.18], [6.9, 1.09], [7.5, 0.84], [7.9, 0.58], [8.2, 0.44], [9.5, 0.36], [11, 0.3], [12.4, 0.24], [13.2, 0.19], [14.0, 0.1], [14.12, 0.04]])
H_wl = C([[0, 1.0], [0.3, 0.98], [1.0, 1.05], [2.2, 1.2], [6.2, 1.3], [7.2, 1.45], [8.0, 1.5], [8.5, 1.45], [9.5, 1.33], [11, 1.22], [12.4, 1.2], [13.2, 1.15], [14.12, 1.1]])
H_eu = C([[0, 2], [0.4, 2.3], [1.2, 2.6], [1.9, 3.4], [2.6, 4], [6.2, 3.8], [7.2, 2.8], [8, 2.5], [14.12, 2.4]])
H_ed = C([[0, 2], [0.4, 2.5], [1.2, 3.2], [1.9, 3.6], [6.2, 3.6], [7.2, 2.8], [8, 2.5], [14.12, 2.3]])
# the glazing: the sill of the windscreen and of the cockpit's doors
H_sill = C([[0.8, 1.52], [0.95, 1.45], [1.3, 1.32], [2.3, 1.32]])
# the window by a pilot's feet, on the nose's side: its lower and upper edges
CHIN_LO = C([[0.3, 0.86], [0.45, 0.78], [1.05, 0.68]])
CHIN_HI = C([[0.3, 0.96], [0.45, 1.12], [0.6, 1.25], [1.05, 1.3]])
# the top of the cockpit doors' windows
BROW = 2.05
STATIONS = [0.02, 0.06, 0.1, 0.15, 0.22, 0.3, 0.375, 0.45, 0.525, 0.6, 0.7, 0.8, 0.88, 0.96, 1.05, 1.15, 1.26, 1.34, 1.55, 1.75, 1.92, 2.12, 2.3, 2.6, 3.0, 3.4, 4.0, 4.75, 5.5, 6.2, 6.6, 7.0, 7.4, 7.8, 8.2, 8.8, 9.6, 10.4, 11.2, 12.0, 12.4, 12.8, 13.2, 13.6, 13.95, 14.1]
# a half ring from the keel to the crown in five bands: the keel, the chin, the side, the glazing's, the roof
SEG = (4, 3, 4, 5, 3)
TAIL = (4.66 - 14.565, 3.555, 0.4)
CANT = 20 * DEG
# the tailplane's height
STAB_Y = 1.5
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


def t_wide(s, z):
    """The t, above the widest point, at which the section is z out from the middle."""
    return math.acos(min(1.0, z / H_hw(s)) ** (H_eu(s) / 2))


def glass_cuts(s):
    """The sill and the brow of the cockpit's glass at a station, as t."""
    hi = H_top(s) - 0.04
    # ahead of the cockpit's doors the glass runs up to a post on the crown; from the doors aft to a roof's edge
    g_sill = t_at(s, min(hi - 0.05, H_sill(s)))
    post = t_wide(s, 0.07)
    roof = t_at(s, min(hi, BROW))
    return g_sill, max(g_sill + 0.05, post + (roof - post) * float(sm(1.75, 1.92, s)))


# the windscreen begins here; ahead of it lies the anti-glare panel, whose edge runs into the windscreen's foot
SCREEN = 0.88
GLARE = None


def glare_hw(s):
    """Half the breadth of the anti-glare panel on the nose's top."""
    global GLARE
    if GLARE is None:
        GLARE = C([[0.02, 0.1], [0.15, 0.36], [0.3, 0.46], [0.6, 0.6], [SCREEN, h_pt(SCREEN, glass_cuts(SCREEN)[0])[1]]])
    return min(GLARE(s), 0.78 * H_hw(s))


def h_cuts(s):
    """Where the five bands of a half ring begin and end, as t. On the nose the fourth band is the anti-glare
    panel's half and the fifth the strip on the crown that becomes the windscreen's post: nothing is twisted
    where the glass begins."""
    sill, brow = 12 * DEG, 55 * DEG
    if s < SCREEN - 0.001:
        sill, brow = t_wide(s, glare_hw(s)), t_wide(s, 0.07)
    elif s < 2.3:
        g_sill, g_brow = glass_cuts(s)
        k = float(sm(2.3, 2.14, s))
        sill, brow = sill + (g_sill - sill) * k, brow + (g_brow - brow) * k
    lo, chin = -62 * DEG, -24 * DEG
    # the window by the feet: its band comes to it over several rings, ahead of it and behind it
    k = float(sm(0.04, 0.3, s) * sm(1.9, 1.05, s))
    if k > 0:
        lo = lo + (t_at(s, CHIN_LO(s)) - lo) * k
        chin = chin + (t_at(s, CHIN_HI(s)) - chin) * k
        sill = max(sill, chin + 3 * DEG)
        brow = max(brow, sill + 3 * DEG)
    return [-math.pi / 2, lo, chin, sill, brow, math.pi / 2]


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
    if g == 3 and ((s0 >= 0.87 and s1 <= 1.27) or (s0 >= 1.33 and s1 <= 2.13)):
        return True
    return g == 1 and s0 >= 0.29 and s1 <= 1.06


def glare(s0, s1, g):
    """Is it the anti-glare panel?"""
    return g >= 3 and s0 >= 0.14 and s1 <= SCREEN + 0.01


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
    tip, and the last `tip` meters are swept back and painted."""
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
    # the anti-glare panel is a material of its own: painted in the skin, its edge was a stair where the top view
    # and the side view meet on the nose's round
    GL = mat("glare", 0x24282C, 0.9)
    skin, glass, black = Mesh(), Mesh(), Mesh()
    skin.use(P)
    glass.use(G)
    black.use(GL)
    for i in range(len(rings) - 1):
        for j in range(n):
            k = (j + 1) % n
            q = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]]
            g = band(j)
            to = glass if glazed(STATIONS[i], STATIONS[i + 1], g) else black if glare(STATIONS[i], STATIONS[i + 1], g) else skin
            to.add(q, [(0, 1, 2, 3)])
    # the nose's and the boom's ends
    for r, c, fwd in ((rings[0], (X(0), 1.0, 0), True), (rings[-1], (X(14.13), H_wl(14.1), 0), False)):
        for j in range(n):
            k = (j + 1) % n
            skin.add([c, r[k], r[j]] if fwd else [c, r[j], r[k]], [(0, 1, 2)])
    skin.obj("body", recalc=False)
    black.obj("body.glare", recalc=False)
    glass.obj("glass", recalc=False, sharp=50)

    # the cockpit's lining: the same rings a little smaller, seen from within; its floor and its rear wall
    sh = Mesh()
    sh.use(mat("cockpit"))
    inner = [s for s in STATIONS if 0.29 < s < 2.4]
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
    for s, top, hw in ((1.92, 2.3, 0.3), (2.2, 2.4, 0.5), (2.6, 2.55, 0.62), (3.0, 2.62, 0.7), (3.5, 2.7, 0.76), (4.0, 2.77, 0.78), (4.66, 2.81, 0.78), (5.2, 2.82, 0.76), (5.8, 2.78, 0.72), (6.4, 2.75, 0.66), (7.0, 2.64, 0.56), (7.5, 2.46, 0.42), (8.0, 2.3, 0.26)):
        y0 = H_top(s) - 0.2
        e = 2 / 2.8
        rings.append(
            [(X(s), y0 + (top - y0) * max(0, math.sin(t)) ** e, hw * abs(math.cos(t)) ** e * (1 if math.cos(t) >= 0 else -1)) for t in [math.pi * i / 16 for i in range(17)]]
            + [(X(s), y0, -hw * 0.5), (X(s), y0, hw * 0.5)]
        )
    m.loft(rings)
    # the mast's fairing
    m.spin((0, 2.76, 0), (0, 1, 0), [(0, 0.3), (0.2, 0.24), (0.4, 0.17), (0.44, 0.12)], 16)
    for sgn, _ in SIDES:
        # an engine each side: its intake with the cone in it, the cowling, the exhaust turned outward
        c = (X(4.05), 2.44, 0.84 * sgn)
        m.use(P)
        m.spin(c, (-1, 0, 0), [(0, 0.2), (0.03, 0.25), (0.2, 0.31), (0.7, 0.34), (1.7, 0.34), (2.2, 0.32), (2.4, 0.28)], 18, capA=False, capB=False)
        m.use(mat("dark"))
        m.spin(vadd(c, (-0.12, 0, 0)), (-1, 0, 0), [(0, 0.21), (0.01, 0.21)], 14)
        m.spin(vadd(c, (0.02, 0, 0)), (-1, 0, 0), [(0, 0.2), (0.14, 0.205)], 14, capA=False, capB=False)
        m.use(mat("steel"))
        m.spin(vadd(c, (0.1, 0, 0)), (-1, 0, 0), [(0, 0.005), (0.08, 0.07), (0.2, 0.1)], 12)
        m.use(mat("nozzle", 0x4A443E, 0.45, metal=0.8))
        e0 = vadd(c, (-2.4, 0, 0))
        m.spin(e0, (-1, 0.1, 0.42 * sgn), [(0, 0.28), (0.3, 0.26), (0.42, 0.24), (0.41, 0.21), (0.02, 0.23)], 16, capA=False, capB=False)
        m.use(mat("dark"))
        m.spin(vadd(e0, (-0.05, 0, 0.02 * sgn)), (-1, 0.1, 0.42 * sgn), [(0, 0.22), (0.01, 0.22)], 12)
    m.obj("body.top")


def pylon_le(y):
    """The station of the pylon's leading edge at a height."""
    return 12.55 + (y - 1.58) * 1.03


PYLON_TE = C([[1.3, 14.15], [1.63, 14.37], [1.88, 14.56], [2.1, 14.72], [2.5, 14.73], [2.68, 14.85], [3.08, 15.15], [3.48, 15.47]])


def pylon_te(y):
    """Its trailing edge, which steps back half way up."""
    return float(PYLON_TE(y))


def build_tail():
    clear(["body.pylon", "stab"])
    P = mat("paint")
    m = Mesh()
    m.use(P)
    # the pylon: swept up from the boom's end at 45°, the tail rotor's gearbox in its top
    rings = []
    for y, le, te, w in (
        (1.3, pylon_le(1.3), 14.2, 0.16),
        (1.6, pylon_le(1.6), pylon_te(1.6), 0.2),
        (1.88, pylon_le(1.88), pylon_te(1.88), 0.2),
        (2.1, pylon_le(2.1), pylon_te(2.1), 0.2),
        (2.5, pylon_le(2.5), pylon_te(2.5), 0.19),
        (2.68, pylon_le(2.68), pylon_te(2.68), 0.19),
        (3.1, pylon_le(3.1), pylon_te(3.1), 0.17),
        (3.46, 14.34, 15.46, 0.16),
        (3.54, 14.38, 15.3, 0.14),
        (3.62, 14.42, 15.1, 0.1),
        (3.68, 14.55, 14.9, 0.04),
    ):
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
    for z, le, te, t in ((-2.19, 13.63, 14.5, 0.035), (-2.1, 13.58, 14.55, 0.05), (0, 13.5, 14.58, 0.07), (2.1, 13.58, 14.55, 0.05), (2.19, 13.63, 14.5, 0.035)):
        c = te - le
        rings.append([(X(le + c * u), STAB_Y + t * h, z) for u, h in ((0, 0), (0.08, 0.7), (0.3, 1), (0.65, 0.6), (1, 0.05))] + [(X(le + c * u), STAB_Y - t * h, z) for u, h in ((1, 0.05), (0.65, 0.6), (0.3, 1), (0.08, 0.7))])
    m.loft(rings)
    m.obj("stab", (X(13.95), STAB_Y, 0), (0, 0, 1))


def build_rotors():
    clear(["blade", "rotor", "tailRotor"])
    ST = mat("steel")
    # ---- the main rotor: the head, four blades that hang a little at rest
    m = Mesh()
    m.use(mat("gear"))
    m.spin(vadd(HUB, (0, -0.2, 0)), (0, 1, 0), [(0, 0.13), (0.06, 0.3), (0.16, 0.33), (0.24, 0.24), (0.34, 0.14), (0.44, 0.12), (0.46, 0.05)], 16)
    # the swashplate under it
    m.use(ST)
    m.spin(vadd(HUB, (0, -0.31, 0)), (0, 1, 0), [(0, 0.2), (0.02, 0.36), (0.07, 0.36), (0.09, 0.2)], 16)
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
        top = vadd(HUB, (0, 0.2, 0))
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
        blade(m, vadd(HUB, (0, -0.03, 0)), along, lead, (0, 1, 0), HINGE + 0.1, 8.18, 0.53, droop=0.6, tip=0.5, n=8)
        m.obj("blade%d" % (k + 1), pivot, axis, rotor)

    # ---- the tail rotor: two crossed pairs on the pylon's starboard side, tilted 20°; at rest one blade stands up
    m = Mesh()
    u = (1.0, 0.0, 0.0)
    w = vcross(TAIL_AX, u)
    m.use(ST)
    m.tube(vadd(TAIL, vmul(TAIL_AX, -0.05)), vadd(TAIL, vmul(TAIL_AX, 0.1)), 0.09, 0.07, 10)
    for k in range(4):
        a = 90 * k * DEG
        along = vadd(vmul(u, math.cos(a)), vmul(w, math.sin(a)))
        lead = vcross(TAIL_AX, along)
        off = vadd(TAIL, vmul(TAIL_AX, 0.03 if k % 2 else 0.07))
        blade(m, off, along, lead, TAIL_AX, 0.12, 1.68, 0.25, thick=0.1, tip=0.16, n=3)
    m.obj("tailRotor", TAIL, TAIL_AX)


MAIN = (3.5, 1.35)
TAILWHEEL = 12.36


def build_gear():
    clear(["body.gear"])
    W, ST, TR = mat("gear"), mat("steel"), mat("trim")
    m = Mesh()
    for sgn, _ in SIDES:
        hub = (X(MAIN[0]), 0.33, MAIN[1] * sgn)
        # the arm that trails from the fuselage's side, the shock strut up to the sill of the gunner's window
        m.use(W)
        m.tube((X(2.1), 0.7, 1.04 * sgn), (hub[0], hub[1] + 0.03, hub[2] - 0.16 * sgn), 0.07, 0.06, 10)
        m.tube((hub[0], hub[1], hub[2] - 0.2 * sgn), (hub[0], hub[1], hub[2]), 0.045, 0.045, 8)
        m.tube((X(3.32), 1.14, 1.15 * sgn), (X(3.42), 0.86, 1.17 * sgn), 0.06, 0.06, 10)
        m.use(ST)
        m.tube((X(3.41), 0.9, 1.17 * sgn), (hub[0], hub[1] + 0.06, hub[2] - 0.17 * sgn), 0.04, 0.04, 8)
        m.use(TR)
        m.path([(X(3.3), 1.1, 1.21 * sgn), (X(3.36), 0.86, 1.22 * sgn), (hub[0] + 0.05, hub[1] + 0.12, hub[2] - 0.14 * sgn)], 0.008, 5)
        wheel(m, hub, 0.33, 0.22, 26)
        # the fairing where the strut meets the side
        m.use(mat("paint"))
        m.ball((X(3.3), 1.12, 1.12 * sgn), 0.14, 0.16, 0.12, 10)
    # the tail wheel in its fork, on an arm that trails from under the boom
    hub = (X(TAILWHEEL), 0.19, 0)
    m.use(W)
    m.tube((X(12.08), 0.84, 0), (X(12.23), 0.56, 0), 0.07, 0.06, 10)
    m.use(ST)
    m.tube((X(11.4), 0.72, 0), (X(12.2), 0.6, 0), 0.03, 0.03, 8)
    m.use(W)
    for sgn in (1, -1):
        m.plate([(X(12.17), 0.6, 0.085 * sgn), (X(12.29), 0.6, 0.085 * sgn), (hub[0] - 0.04, hub[1] - 0.02, 0.085 * sgn), (hub[0] + 0.05, hub[1] - 0.02, 0.085 * sgn)], (0, 0, 0.012 * sgn))
    m.box((X(12.23), 0.6, 0), 0.07, 0.03, 0.095)
    wheel(m, hub, 0.19, 0.13, 20)
    m.obj("body.gear")


SEAT = 1.7


def build_inside():
    clear(["body.cockpit", "crew"])
    m = Mesh()
    m.use(mat("cockpit"))
    # the floor, the panel under its shield, the console between the seats
    m.box((X(1.5), 0.62, 0), 0.8, 0.02, 0.9)
    m.plate([(X(0.8), 0.82, -0.62), (X(0.8), 0.82, 0.62), (X(0.88), 1.3, 0.62), (X(0.88), 1.3, -0.62)], (-0.06, 0, 0))
    m.plate([(X(0.74), 1.3, -0.64), (X(0.74), 1.3, 0.64), (X(1.06), 1.38, 0.64), (X(1.06), 1.38, -0.64)], (0, 0.03, 0))
    m.box((X(1.32), 0.98, 0), 0.42, 0.14, 0.14)
    # the screens
    m.use(mat("screen", 0x2A4A55, 0.3, emit=0.8))
    for z in (-0.45, -0.18, 0.18, 0.45):
        m.plate([(X(0.94), 0.98, z - 0.11), (X(0.94), 0.98, z + 0.11), (X(0.965), 1.22, z + 0.11), (X(0.965), 1.22, z - 0.11)], (-0.01, 0, 0))
    for sgn, _ in SIDES:
        # an armored seat each, the stick, the lever at its side
        m.use(mat("seat", 0x4B4F47, 0.85))
        z = 0.5 * sgn
        m.box((X(SEAT), 1.0, z), 0.24, 0.06, 0.24)
        m.plate([(X(SEAT + 0.2), 0.94, z - 0.24), (X(SEAT + 0.2), 0.94, z + 0.24), (X(SEAT + 0.32), 1.86, z + 0.22), (X(SEAT + 0.32), 1.86, z - 0.22)], (-0.08, 0, 0))
        for d in (-0.27, 0.27):
            m.plate([(X(SEAT - 0.18), 0.9, z + d), (X(SEAT + 0.32), 0.9, z + d), (X(SEAT + 0.38), 1.62, z + d), (X(SEAT + 0.12), 1.18, z + d)], (0, 0, 0.02 if d > 0 else -0.02))
        m.use(mat("trim"))
        m.path([(X(SEAT - 0.33), 0.88, z), (X(SEAT - 0.3), 1.18, z), (X(SEAT - 0.26), 1.3, z)], 0.015, 6)
        m.path([(X(SEAT + 0.07), 0.9, z - 0.3 * sgn), (X(SEAT - 0.13), 1.1, z - 0.3 * sgn)], 0.015, 6)
    m.obj("body.cockpit")
    # the two who fly it
    m = Mesh()
    for sgn, _ in SIDES:
        fig_baked(m, (X(SEAT + 0.06), 1.08 - 0.9, 0.5 * sgn), 0, {"leg": 82, "shin": -72, "arm": 34, "fore": 50}, "pilot", lean=-4)
    m.obj("crew")


def on_top(s, z):
    """The height of the skin's upper side at station s, z out from the middle."""
    a, b = 0.0, math.pi / 2
    for _ in range(40):
        c = (a + b) / 2
        if h_pt(s, c)[1] > z:
            a = c
        else:
            b = c
    return h_pt(s, (a + b) / 2)[0]


def build_bits():
    clear(["body.bits", "body.windows", "door"])
    P, ST, TR = mat("paint"), mat("steel"), mat("trim")
    m = Mesh()
    for sgn, _ in SIDES:
        m.use(ST)
        # the pitot tubes over the cockpit, the wipers
        y = on_top(2.15, 0.42)
        m.tube((X(2.15), y - 0.02, 0.42 * sgn), (X(2.15), y + 0.12, 0.42 * sgn), 0.012, 0.012, 6)
        m.tube((X(2.18), y + 0.12, 0.42 * sgn), (X(1.85), y + 0.12, 0.42 * sgn), 0.012, 0.006, 6)
        m.use(TR)
        m.path([(X(s), on_top(s, z) + 0.015, z * sgn) for s, z in ((0.92, 0.3), (1.1, 0.34), (1.26, 0.38))], 0.008, 4)
        # the rails the cabin's doors run on
        m.use(ST)
        z = H_hw(5.0) + 0.02
        mid, half = (DOOR[0] + DOOR[1] + SLIDE) / 2, (DOOR[1] + SLIDE - DOOR[0]) / 2 + 0.05
        m.box((X(mid), 2.1, z * sgn), half, 0.015, 0.015)
        m.box((X(mid), 0.76, (z - 0.03) * sgn), half, 0.012, 0.015)
        # the steps under the cockpit's doors, the hand holds above
        m.use(TR)
        m.box((X(1.8), 0.7, 1.16 * sgn), 0.16, 0.012, 0.05)
        m.path([(X(2.3), 2.12, 1.06 * sgn), (X(2.3), 2.16, 1.14 * sgn), (X(2.55), 2.16, 1.14 * sgn), (X(2.55), 2.12, 1.06 * sgn)], 0.008, 4)
        # the lights: green to starboard, red to port
        col = 0x2FA052 if sgn > 0 else 0xB5302A
        m.use(mat("lamp_%x" % col, col, 0.3, emit=1.5))
        m.ball((X(2.5), 1.0, 1.23 * sgn), 0.04, 0.025, 0.02, 8)
    # the hoist over the starboard door
    m.use(P)
    h0 = DOOR[0] + 0.2
    m.plate([(X(h0), 2.2, 0.95), (X(h0 + 0.55), 2.2, 0.95), (X(h0 + 0.5), 2.38, 1.3), (X(h0 + 0.1), 2.38, 1.3)], (0, 0.1, 0))
    m.use(ST)
    m.tube((X(h0 + 0.15), 2.4, 1.3), (X(h0 + 0.45), 2.4, 1.3), 0.1, 0.1, 12)
    m.use(TR)
    m.tube((X(h0 + 0.3), 2.3, 1.33), (X(h0 + 0.3), 2.14, 1.33), 0.012, 0.012, 5)
    m.ball((X(h0 + 0.3), 2.1, 1.33), 0.035, 0.045, 0.035, 8)
    # aerials: a blade under the boom and one on it, the long wire's posts along the port side, a whip on the pylon
    m.use(P)
    for s, y, up in ((8.9, H_bot(8.9), -1), (9.6, H_top(9.6), 1), (5.2, 0.47, -1)):
        rings = []
        for h, c0, c1, w in ((-0.03, 0, 0.36, 0.014), (0.14, 0.05, 0.35, 0.01), (0.26, 0.17, 0.34, 0.004)):
            rings.append([(X(s + c0), y + h * up, 0), (X(s + (c0 + c1) / 2), y + h * up, w), (X(s + c1), y + h * up, 0), (X(s + (c0 + c1) / 2), y + h * up, -w)])
        m.loft(rings)
    m.use(ST)
    posts = [(s, H_top(s) - 0.12, -(H_hw(s) * 0.7 + 0.16)) for s in (8.3, 9.6, 10.9, 12.2)]
    m.path([(X(s), y, z) for s, y, z in posts], 0.008, 5)
    for s, y, z in posts:
        m.tube((X(s), y, z + 0.17), (X(s), y, z), 0.01, 0.008, 5)
    m.tube((X(14.62), 3.66, 0), (X(14.8), 4.2, 0), 0.008, 0.004, 5)
    # the wire cutters over the cockpit and under the nose, the hook for a slung load, the lamp under the nose
    m.use(TR)
    m.plate([(X(2.3), 2.38, 0), (X(2.62), 2.5, 0), (X(2.26), 2.6, 0)], (0, 0, 0.012))
    m.plate([(X(1.25), 0.56, 0), (X(1.55), 0.5, 0), (X(1.05), 0.22, 0)], (0, 0, 0.012))
    m.box((X(4.7), 0.42, 0), 0.1, 0.05, 0.07)
    m.use(mat("lamp", 0xE9E6D8, 0.2, emit=2.0))
    m.tube((X(1.35), 0.52, 0.3), (X(1.35), 0.44, 0.3), 0.07, 0.07, 10)
    for p, col in (((X(14.75), 3.7, 0), 0xB5302A), ((X(5.6), 0.44, 0), 0xB5302A)):
        m.use(mat("lamp_red", col, 0.3, emit=1.5))
        m.ball(p, 0.04, 0.045, 0.04, 8)
    m.obj("body.bits")

    # the gunner's window, and under each door the dark of the cabin that shows when it slides away
    m = Mesh()
    for sgn, _ in SIDES:
        m.use(mat("dark"))
        side_slab(m, DOOR[0] + 0.06, DOOR[1] - 0.06, 0.84, 2.02, 0.002, 0.008, sgn, 4, 4)
        m.use(mat("window"))
        side_slab(m, GUN_WIN[0], GUN_WIN[1], 1.33, 1.9, 0.002, 0.012, sgn, 3, 3)
    m.obj("body.windows")
    for sgn, side in SIDES:
        def door(m):
            m.use(P)
            side_slab(m, DOOR[0], DOOR[1], 0.78, 2.07, 0.012, 0.045, 1, 6, 6)
            m.use(mat("window"))
            for s0, s1 in ((DOOR[0] + 0.14, DOOR[0] + 1.1), (DOOR[0] + 1.4, DOOR[0] + 2.07)):
                side_slab(m, s0, s1, 1.33, 1.9, 0.04, 0.052, 1, 3, 3)
            m.use(mat("trim"))
            m.box((X(DOOR[0] + 0.12), 1.15, H_hw(4.2) + 0.06), 0.07, 0.02, 0.012)

        ob = sided("door" + side, sgn, door, (X((DOOR[0] + DOOR[1]) / 2), 1.4, 1.2), (-1, 0, 0))
        # a door slides: the same way on both sides, and a pose gives it meters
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
        words["number"] = letters(body, out, sgn, 0, NUMBER, 2, 1.38, 0.84, 0.32)
        words["squadron"] = letters(body, out, sgn, 1, SQUADRON, 8, 9.1, 1.2, 0.24)
    words_obj("names", out, m, words)


# ---------------------------------------------------------------- the paint
FRAMES = [0.35, 0.6, 1.28, 2.2, 2.74, 3.4, 5.64, 6.3, 7.2, 8.79, 9.9, 11.0, 12.35]


def draw_lines(ln):
    for tr in (t_top, t_bot):
        for s in FRAMES:
            pl(ln, tr, [(s, 0), (s, H_hw(s) + 0.02)], 1.15, 0.85)
        pl(ln, tr, [(s, 0.45 * H_hw(s)) for s in np.arange(0.5, 14.0, 0.4)], 1.1, 0.6)
        # the tailplane: its spar, ribs
        pl(ln, tr, [(13.85, 0.05), (13.9, 2.15)], 1.1, 0.8)
        for z in (0.7, 1.45):
            pl(ln, tr, [(13.6, z), (14.52, z)], 1.1, 0.7)
    # the top: the cowlings' doors, the gearbox's covers
    for s0, s1, z0, z1 in ((4.1, 5.1, 0.5, 1.1), (5.2, 6.2, 0.5, 1.1), (2.5, 3.4, 0.05, 0.5), (3.6, 4.4, 0.05, 0.45), (5.0, 6.4, 0.05, 0.45)):
        box(ln, t_top, s0, s1, z0, z1)
    for s0, s1, z0, z1 in ((2.4, 3.2, 0.1, 0.9), (4.9, 6.1, 0.15, 0.9), (1.1, 1.9, 0.05, 0.6)):
        box(ln, t_bot, s0, s1, z0, z1)
    # the side: frames, the cockpit's door, the cabin door's own lines, the cowlings, the boom's stringers
    for s in FRAMES:
        pl(ln, t_side, [(s, H_bot(s) - 0.02), (s, H_top(s) + 0.02)], 1.15, 0.85)
    box(ln, t_side, 1.24, 2.18, 0.7, 2.12, 1.3, 0.95)
    box(ln, t_side, GUN_WIN[0] - 0.03, GUN_WIN[1] + 0.03, 1.3, 1.93, 1.2, 0.8)
    box(ln, t_side, DOOR[0] + 0.03, DOOR[1] - 0.03, 0.8, 2.05, 1.2, 0.8)
    box(ln, t_side, 0.12, 0.55, 0.75, 1.25)
    for s0, s1, y0, y1 in ((4.0, 5.0, 2.2, 2.75), (5.1, 6.3, 2.2, 2.75), (2.6, 3.7, 2.3, 2.65), (6.5, 7.5, 2.25, 2.6), (2.3, 2.7, 0.7, 1.2), (6.0, 6.9, 0.9, 1.5)):
        box(ln, t_side, s0, s1, y0, y1)
    for dy in (-0.3, 0.25):
        pl(ln, t_side, [(s, H_wl(s) + dy) for s in np.arange(8.8, 12.4, 0.4)], 1.1, 0.65)
    # the pylon: its spar and ribs
    pl(ln, t_side, [(13.3, 1.75), (14.85, 3.5)], 1.1, 0.8)
    for y in (2.0, 2.5, 3.0):
        pl(ln, t_side, [(pylon_le(y), y), (pylon_te(y), y)], 1.1, 0.7)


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
    # (the nose's top is as light as its sides: the two views meet on its round, and a step of tone showed there)
    t = np.where(top, sm(1.5, 2.1, S_), np.where(bot, 0.0, sm(2.15, 2.4, Ys) * 0.7)) * np.ones((H, W), np.float32)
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
    soot = sm(6.3, 6.9, S_) * sm(11.5, 8.0, S_) * np.where(side, sm(1.7, 2.0, Ys) * sm(2.85, 2.5, Ys), np.where(top, sm(0.1, 0.4, Zt) * sm(1.2, 0.8, Zt), 0))
    soot = soot * (0.5 + 0.5 * noise(rng, 120, 14))
    drip = bot * sm(3.0, 5.0, S_) * sm(8.0, 6.5, S_) * np.clip(noise(rng, 400, 5) * 1.8 - 0.8, 0, 1)
    # all of that is the wear, a picture of its own: the livery under it stays the paint alone
    tone *= (1 - 0.16 * grime) * (1 - 0.45 * soot) * (1 - 0.25 * drip)
    sk = [col, rough, ln, rng, None, tone]
    rough += 0.2 * soot + 0.1 * grime + 0.12 * (noise(rng, 50, 50) - 0.5)

    def mark(tr, pts, color, a=1.0, r=None):
        skin_mark(sk, tr, pts, color, a, r)

    # the walkways beside the gearbox (the anti-glare panel on the nose is a material of its own)
    mark(t_top, [(2.5, 0.28), (6.2, 0.28), (6.2, 0.62), (2.5, 0.62)], 0x454C53, 0.85, 0.95)
    # our own marks: the ring and the diamond on the cabin's side, a band and a chevron on the pylon
    def emblem(tr, s, a, r, color):
        skin_emblem(sk, tr, s, a, r, color)

    emblem(t_side, 6.5, 1.35, 0.3, 0x4C555D)
    mark(t_side, [(pylon_le(3.1), 3.1), (pylon_te(3.1), 3.1), (pylon_te(3.3), 3.3), (pylon_le(3.3) - 0.1, 3.3)], 0x2F343A, 0.95)
    mark(t_side, [(13.75, 2.3), (14.12, 2.58), (14.5, 2.3), (14.5, 2.17), (14.12, 2.45), (13.75, 2.17)], 0x2F343A, 0.92)
    # the red band round the boom ahead of the tail rotor: keep clear
    for tr, a0, a1 in ((t_side, 0.6, 1.75), (t_top, 0, 0.45), (t_bot, 0, 0.45)):
        mark(tr, [(11.9, a0), (12.12, a0), (12.12, a1), (11.9, a1)], 0x9C3A33, 0.9)

    return skin_end(sk)
