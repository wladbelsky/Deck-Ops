"""What the escorts of the 1960s have that today's do not: masts of open lattice, guns in turrets of their time,
launchers with two arms that stand on the deck, dishes that point a missile's way, wide aerials of open frames.
Runs after escort.py. Nothing on them is a close-in gun: there was none."""


def ports(m, P, ring, i, k, step=2.4, r=0.24):
    """A row of round ports along a house's wall, seen only from near by."""
    if not NEAR:
        return
    a, j, n = ring(k), (i + 1) % 8, wall(ring, i)
    ln = vlen(vsub(a[j], a[i]))
    m.use(P["glass"])
    for q in range(1, int(ln / step)):
        c = vmix(a[i], a[j], q * step / ln)
        m.tube(vadd(c, vmul(n, -0.05)), vadd(c, vmul(n, 0.04)), r, n=8)


def truss(m, P, x, y0, y1, a=2.2, b=0.7, lean=0.8, bays=5, yard=4.2, low=2.2, high=2.2, pole=True):
    """A mast of four legs, braced, leaning aft by `lean`; two platforms ahead of it, a yard, a pole at its head.
    Gives { low, high, top }, as `tripod` does, and asks as it does how far ahead a platform holds its aerial. `pole`: not
    under an aerial that turns on the mast's own head."""
    r = 0.17
    at = lambda k, sx, sz: (x - lean * k + sx * lerp(a, b, k), lerp(y0, y1, k), sz * lerp(a * 0.9, b, k))
    m.use(P["hull"])
    legs = ((1, 1), (1, -1), (-1, -1), (-1, 1))
    for sx, sz in legs:
        m.tube(at(0, sx, sz), at(1, sx, sz), r, r * 0.7, n=6 if NEAR else 5)
    for i in range(bays):
        k0, k1 = i / bays, (i + 1) / bays
        for j in range(4):
            p, q = legs[j], legs[(j + 1) % 4]
            m.path([at(k1, *p), at(k1, *q)], 0.08, n=4)
            m.path([at(k0, *(p if (i + j) % 2 else q)), at(k1, *(q if (i + j) % 2 else p))], 0.07, n=4)
            if NEAR:
                m.path([at(k0, *(q if (i + j) % 2 else p)), at(k1, *(p if (i + j) % 2 else q))], 0.07, n=4)
    out = {}
    for name, k, hw, d in (("low", 0.56, 1.6, low), ("high", 0.99, 1.2, high)):
        c = (x - lean * k, lerp(y0, y1, k), 0.0)
        m.box((c[0] + d / 2, c[1], 0), (d + 2.4) / 2, 0.1, hw)
        m.path([(c[0] + d + 0.8, c[1] - 0.1, 0), (c[0] + 0.7, c[1] - 1.9 * math.sqrt(d / 2.2), 0)], 0.1, n=5)
        out[name] = (c[0] + d, c[1] + 0.1, 0.0)
    k = 0.8
    c = (x - lean * k, lerp(y0, y1, k), 0.0)
    m.box((c[0] - 0.6, c[1], 0), 0.13, 0.11, yard)
    for sg in (1, -1):
        m.path([(c[0] - 0.6, c[1] - 1.8, sg * 0.7), (c[0] - 0.6, c[1], sg * yard * 0.75)], 0.07, n=4)
        if NEAR:
            m.use(P["plate"])
            for q in (0.45, 0.72, 0.95):
                m.tube((c[0] - 0.6, c[1] + 0.1, sg * yard * q), (c[0] - 0.6, c[1] + 0.75, sg * yard * q), 0.1, n=5)
            m.use(P["hull"])
    h = (x - lean - 0.6, y1, 0.0)
    if pole:
        m.tube(h, vadd(h, (0, 4.6, 0)), 0.12, 0.05, n=6)
    out["top"] = vadd(h, (0, 4.7, 0))
    return out


def single(m, P, x, y, turn=0.0):
    """One large gun in a round-shouldered house with a bubble on either side; gives its muzzle."""
    footing(m, P, x, y, turn, 2.3, 0.3)
    q = Mesh()
    q.use(P["hull"])
    house(q, -2.7, 1.9, 1.75, 0.3, 2.35, fore=0.8, aft=0.35, side=0.25, c=0.75)
    q.box((-0.7, 2.45, 0), 1.2, 0.14, 0.9)
    q.use(P["glass"])
    for sg in (1, -1):
        q.ball((0.2, 2.35, sg * 1.0), 0.5, 0.42, 0.42, n=8)
    q.use(P["dark"])
    q.box((1.35, 1.35, 0), 0.45, 0.55, 0.32)
    muzzle = (7.6, 2.2, 0.0)
    q.use(P["plate"])
    q.tube((1.5, 1.35, 0), (3.4, 1.62, 0), 0.24, 0.17, n=8)
    q.tube((3.3, 1.6, 0), muzzle, 0.14, 0.1, n=8)
    return _set(q, muzzle, x, y, turn)


def twin(m, P, x, y, turn=0.0):
    """Two guns in one house with straight walls and a sloping front; gives the starboard one's muzzle."""
    footing(m, P, x, y, turn, 2.4, 0.3)
    q = Mesh()
    q.use(P["hull"])
    house(q, -2.9, 2.3, 2.15, 0.3, 2.75, fore=1.3, aft=0.15, side=0.12, c=0.4)
    q.box((-1.5, 2.85, 0.9), 0.5, 0.2, 0.4)
    q.use(P["dark"])
    for sg in (1, -1):
        q.box((1.7, 1.5, sg * 0.75), 0.4, 0.55, 0.3)
        q.tube((1.6, 1.5, sg * 0.75), (6.0, 2.45, sg * 0.75), 0.16, 0.1, n=8)
    return _set(q, (6.0, 2.45, 0.75), x, y, turn)


def _set(q, muzzle, x, y, turn):
    """The house and its barrels: a part that turns (`mount`)."""
    q.v.append(muzzle)
    q.turn((0, 0, 0), (0, 1, 0), turn)
    q.move((x, y, 0))
    p = q.v.pop()
    mount("gun", q, (x, y + 0.3, 0), turn, 1)
    return p


def arms(m, P, x, y, turn=0.0, up=18.0, loaded=True):
    """A launcher with two arms on a drum, a white missile on each; gives the two places a missile leaves from."""
    footing(m, P, x, y, turn, 2.1, 0.45)
    q = Mesh()
    q.use(P["hull"])
    q.tube((0, 0.4, 0), (0, 2.0, 0), 1.0, 0.8, n=12)
    q.box((0, 2.35, 0), 0.7, 0.5, 1.15)
    v0, ends = len(q.v), []
    for sg in (1, -1):
        q.use(P["hull"])
        q.box((0.5, 2.5, sg * 1.45), 2.4, 0.2, 0.2)
        if loaded:
            q.use(P["white"])
            z, yy = sg * 1.45, 3.02
            q.tube((-2.4, yy, z), (3.2, yy, z), 0.2, n=8)
            q.tube((3.2, yy, z), (4.2, yy, z), 0.2, 0.03, n=8)
            for a, b, w in ((-2.4, -1.7, 0.55), (0.2, 1.3, 0.42)):
                q.box(((a + b) / 2, yy, z), (b - a) / 2, 0.02, w)
                q.box(((a + b) / 2, yy, z), (b - a) / 2, w * 0.72, 0.02)
        ends.append((4.2, 3.02, sg * 1.45))
    q.v.extend(ends)
    q.turn((0, 2.4, 0), (0, 0, 1), up, v0)
    q.turn((0, 0, 0), (0, 1, 0), turn)
    q.move((x, y, 0))
    b, a = q.v.pop(), q.v.pop()
    mount("cell", q, (x, y + 0.45, 0), turn, 2)
    return [a, b]


def magazine(m, P, x0, x1, w0, w1, y0, y1, doors=True):
    """The low house a launcher is fed from: it slopes to its two doors (at x1, or at x0 when x0 is the launcher's)."""
    m.use(P["hull"])
    a, b = (x0, x1) if x0 < x1 else (x1, x0)
    s = 1 if x1 > x0 else -1
    pts = [(x0, y0, w0), (x0, y0, -w0), (x0, y1, -w0 * 0.9), (x0, y1, w0 * 0.9)]
    end = [(x1, y0, w1), (x1, y0, -w1), (x1, lerp(y0, y1, 0.62), -w1 * 0.9), (x1, lerp(y0, y1, 0.62), w1 * 0.9)]
    m.loft([pts, end])
    if doors:
        m.use(P["dark"])
        for sg in (1, -1):
            m.box((x1 + s * 0.02, lerp(y0, y1, 0.34), sg * w1 * 0.45), 0.05, (y1 - y0) * 0.22, w1 * 0.3)


def rockets(m, P, at, turn=0.0):
    """A box of eight anti-submarine rockets on its stand, lying level across or along."""
    q = Mesh()
    q.use(P["plate"])
    q.tube((0, 0, 0), (0, 0.7, 0), 1.3, n=12)
    q.use(P["hull"])
    for i in range(4):
        q.box((0, 1.75, (i - 1.5) * 0.92), 2.6, 1.0, 0.43)
    q.use(P["dark"])
    for i in range(4):
        for j in (0, 1):
            q.box((2.61, 1.27 + j * 0.96, (i - 1.5) * 0.92), 0.03, 0.4, 0.34)
    q.turn((0, 0.9, 0), (0, 0, 1), 6)
    q.turn((0, 0, 0), (0, 1, 0), turn)
    q.move(at)
    m.take(q)


def director(m, P, at, r=1.2, turn=0.0, up=12.0):
    """What points a missile: a drum with a dish on a yoke."""
    q = Mesh()
    q.use(P["plate"])
    q.tube((0, 0, 0), (0, 1.1, 0), r * 0.75, r * 0.6, n=12)
    q.use(P["hull"])
    for sg in (1, -1):
        q.box((0, 1.1 + r * 0.55, sg * r * 0.72), r * 0.34, r * 0.6, 0.12)
    v0 = len(q.v)
    c = 1.1 + r * 0.95
    q.box((-0.35 * r, c, 0), 0.4 * r, 0.42 * r, 0.52 * r)
    q.use(P["white"])
    n = 14 if NEAR else 10
    q.tube((0.1 * r, c, 0), (0.42 * r, c, 0), 0.45 * r, 1.0 * r, n=n)
    q.use(P["plate"])
    q.tube((0.42 * r, c, 0), (0.95 * r, c, 0), 0.07 * r, n=6)
    q.turn((0, c, 0), (0, 0, 1), up, v0)
    q.turn((0, 0, 0), (0, 1, 0), turn)
    q.move(at)
    m.take(q)


def sight(m, P, at, turn=0.0):
    """The guns' director: a round-shouldered box with a dish on its roof."""
    q = Mesh()
    q.use(P["plate"])
    q.tube((0, 0, 0), (0, 0.9, 0), 1.2, n=12)
    q.use(P["hull"])
    house(q, -1.7, 1.5, 1.4, 0.9, 2.9, fore=0.35, aft=0.25, side=0.2, c=0.45)
    q.use(P["white"])
    q.tube((0.2, 3.7, 0), (0.5, 3.8, 0), 0.35, 0.95, n=10)
    q.use(P["plate"])
    q.tube((0, 2.8, 0), (0, 3.6, 0), 0.3, n=8)
    q.turn((0, 0, 0), (0, 1, 0), turn)
    q.move(at)
    m.take(q)


def frame_radar(name, P, at, w, h, foot=0.8, bend=0.5):
    """A wide aerial of an open frame of bars, bowed: a part of its own that turns about its post."""
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    q = Mesh()
    q.use(P["plate"])
    q.tube((0, 0, 0), (0, foot + 0.2, 0), 0.3, n=8)
    q.box((-0.45, foot + h * 0.4, 0), 0.4, h * 0.26, 0.5)
    q.use(P["hull"])
    n = 8 if NEAR else 6
    at_z = lambda i: (i / n - 0.5) * w
    dent = lambda z: bend * (2 * z / w) ** 2
    rows = 6 if NEAR else 4
    for j in range(rows + 1):
        y = foot + h * j / rows
        k = 1 - 0.45 * abs(2 * j / rows - 1) ** 3
        q.path([(dent(at_z(i) * k), y, at_z(i) * k) for i in range(n + 1)], 0.07 if j in (0, rows) else 0.045, n=4)
    for i in range(n + 1):
        z = at_z(i)
        q.path([(dent(z * 0.55), foot, z * 0.55), (dent(z), foot + h * 0.3, z), (dent(z), foot + h * 0.7, z), (dent(z * 0.55), foot + h, z * 0.55)], 0.05, n=4)
    q.path([(0.1, foot + h * 0.1, 0), (1.5, foot + h * 0.45, 0)], 0.06, n=4)
    q.box((1.55, foot + h * 0.46, 0), 0.16, 0.2, 0.35)
    q.move(at)
    return q.obj(name, at, (0, 1, 0), sharp=30)


def mack(m, P, x0, x1, w, y0, y1, pole, yard=4.0, low=0.3):
    """A funnel and a mast in one: a tall tapering house whose smoke leaves at the back of its head, with a pole and
    its yard ahead of it. Gives { smoke, low, top }: a platform for an aerial (`low`: how far ahead of the house's
    head, so that it turns clear of the pole), and the pole's head."""
    m.use(P["hull"])
    ring = house(m, x0, x1, w, y0, y1, fore=1.0, aft=0.8, side=w * 0.38, c=0.6)
    top = ring(1)
    a, b = top[7][0], top[2][0]
    m.use(P["dark"])
    for sg in (1, -1):
        m.tube((a + 0.9, y1 - 0.1, sg * w * 0.26), (a + 0.3, y1 + 1.0, sg * w * 0.26), 0.55, n=8)
    louver(m, ring, 0, 0.12, 0.3)
    louver(m, ring, 4, 0.12, 0.3)
    m.use(P["hull"])
    m.box((b + (low - 1.1) / 2, y1 + 0.1, 0), (low + 3.7) / 2, 0.12, 1.6)
    m.path([(b + low + 1.2, y1, 0), (b - 0.2, y1 - 2.0 - 0.5 * (low - 0.3), 0)], 0.12, n=5)
    p = (b - 1.9, y1, 0.0)
    m.tube(p, vadd(p, (0, pole, 0)), 0.3, 0.14, n=8)
    for k, q in ((0.55, yard), (0.82, yard * 0.6)):
        c = vadd(p, (0, pole * k, 0))
        m.box(c, 0.13, 0.11, q)
        for sg in (1, -1):
            m.path([vadd(c, (0, -1.4, 0)), vadd(c, (0, 0, sg * q * 0.7))], 0.07, n=4)
            if NEAR:
                m.tube(vadd(c, (0, 0.1, sg * q * 0.85)), vadd(c, (0, 0.7, sg * q * 0.85)), 0.1, n=5)
    return {"smoke": (a + 0.3, y1 + 1.3, 0.0), "low": (b + low, y1 + 0.2, 0.0), "top": vadd(p, (0, pole + 0.1, 0))}
