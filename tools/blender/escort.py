"""The ships that sail with the carrier: what all of them share. Ships of our own, with the proportions of
today's types; they are seen from some hundreds of meters, so they are plain colors and baked shadows.

A ship's frame: x from the stern (0) to the bow, z to starboard, y up with the WATERLINE on y = 0 (the carrier's
has the flight deck there). Her own file (destroyer.py, …) runs after this one and says what she is.

Each is built twice. As she is seen from afar (`destroyer`): plain colors, some 6 000 triangles. And as she is
seen from near by, lying in port (`destroyer_near`: near.py runs first and says `NEAR`): a finer hull, her
sides and walls a skin in layers as the carrier's are (steel.py: plating, streaks, rust), rails and ladders as
see-through pictures (the part `rails`), windows of their own, doors, more of everything that stands about.
Both files say the same of themselves: the same parts, places and words.

Parts (nodes of the file): `hull` — everything that does not move —, `radar1`… (they turn about their masts),
`mount_gun1`…, `mount_ciws1`…, `mount_cell1`… (what aims: a turret, a close-in gun, a launcher with arms; the ring or
the drum it stands on stays the hull's; `mount`),
`names` (her number on either bow and her name across the stern, which the game writes anew: `number`, 2
places; `ship`, 10), and from near by `rails`.

Places with no shape of their own (`point`; a node's `point` says its kind), for whoever fires or lights her:
`gun1`… (a main gun's muzzle), `ciws1`… (a close-in gun's muzzle), `cell1`… (where her missiles leave),
`stack1`… (where her smoke leaves), and her lamps `mast`, `port`, `starboard`, `stern`.

The scene says `sea` (0: where the water is), `waterline` (as the carrier's: for her wash and her wake), `kind`,
`length`, `beam`."""

SEA = 0.0
L = 0.0
NEAR = bool(globals().get("NEAR", False))
GHOSTS = ("names", "rails")
UNSHADED = ("rails",)
# the skin of her sides and walls, from near by: one picture, her sides above (starboard, then port, ROWS px
# each), her walls under them
SKIN = (2048, 1024)
ROWS = 256
POSES = {"turn": {"radar1": 70, "radar2": 200}, "rest": {}}
SHOW = ()
HIDDEN = {}
LOADOUTS = {}
EXTRA = {"sea": SEA}
# the black band at the waterline: from, to
BOOT = (-0.5, 0.45)


def lerp(a, b, t):
    return a + (b - a) * t


def s1(a, b, x):
    return float(sm(a, b, x))


def sea_stage():
    """For the pictures: the sea in place of the ground the other models stand on."""
    g = bpy.data.objects.get("Ground")
    if g:
        g.hide_render = g.hide_viewport = True
    if "Sea0" not in bpy.data.objects:
        me = bpy.data.meshes.new("Sea0")
        r = 6000
        me.from_pydata([to_b(p) for p in ((-r, SEA, -r), (r, SEA, -r), (r, SEA, r), (-r, SEA, r))], [], [(0, 3, 2, 1)])
        me.materials.append(mat("stage_sea", 0x16323F, 0.16))
        coll(STAGE).objects.link(bpy.data.objects.new("Sea0", me))
    sea = bpy.data.objects["Sea0"]
    sea.hide_render = sea.hide_viewport = False
    bpy.data.objects["ShotCam"].data.clip_end = 6000


def paints():
    """The fleet's colors: the carrier's own gray. `side` is the hull's sides and `hull` every wall and whatever
    else is gray: one plain material from afar, two that share a skin's pictures from near by."""
    return {
        "side": mat("e_side" if NEAR else "e_hull", 0x878F95, 0.62),
        "hull": mat("e_wall" if NEAR else "e_hull", 0x878F95, 0.62),
        "deck": mat("e_deck", 0x4A4F54, 0.88),
        "boot": mat("e_boot", 0x16181A, 0.6),
        "foul": mat("e_foul", 0x4B2623, 0.7),
        "glass": mat("e_glass", 0x0E141A, 0.22),
        "dark": mat("e_dark", 0x1E2023, 0.8),
        "white": mat("e_white", 0xD6D8D4, 0.55),
        "mark": mat("e_mark", 0xC9CCC8, 0.8),
        "plate": mat("e_plate", 0x6B7278, 0.7),
        "lid": mat("e_lid", 0x9AA1A6, 0.6),
        "boat": mat("e_boat", 0x2A2D30, 0.7),
    }


# ---------------------------------------------------------------- the hull
def outside_out(ob):
    """Turn a hull whose skin came out inside out: Blender guesses the outside from one face, and was wrong
    once. A side has to look away from the middle line."""
    me = ob.data
    s = 0.0
    for f in me.polygons:
        s += -f.normal.y * -f.center.y * f.area
    if s < 0:
        me.flip_normals()
    return ob


class Hull:
    """A hull by four lines along x — half the breadth at the deck and at the waterline, the deck's height, the
    keel with the stem's rake at its forward end (it comes out of the water where the waterline ends) — and by
    how full its frames are below the water (`full`) and how they flare above it (`flare`)."""

    def __init__(self, length, deck, wl, sheer, keel, full=3.2, flare=1.25, step=None, cols=None, more=()):
        step, cols = step or (1.5 if NEAR else 3.0), cols or (8 if NEAR else 6)
        # how many points a frame has above the black band, on each side
        self.above = 5 if NEAR else 3
        self.L = float(length)
        self.wl = wl
        self.DK, self.WL, self.SH, self.KE = C(deck), C(wl), C(sheer), C(keel)
        self.stern, self.stem = float(wl[0][0]), float(wl[-1][0])
        self.full, self.flare, self.cols = full, flare, cols
        xs = set(np.arange(0, self.L, step).tolist() + [self.L, self.stem] + list(more))
        xs |= set(float(p[0]) for p in keel if p[0] > self.stem)
        self.xs = []
        for x in sorted(xs):
            if not self.xs or x - self.xs[-1] > 0.3:
                self.xs.append(float(x))
        self.xs[-1] = self.L

    def deck(self, x):
        return self.SH(x)

    def beam(self, x):
        return self.DK(x)

    def half(self, x, y):
        """Half her breadth at x, at the height y."""
        yb, yd, db = self.KE(x), self.SH(x), self.DK(x)
        if y >= yd:
            return db
        if yb >= 0 or x >= self.stem or x < self.stern:
            t = min(max((y - yb) / max(yd - yb, 1e-6), 0), 1)
            return max(db * t**self.flare, min(db, 0.12))
        hb = self.WL(x)
        if y <= 0:
            t = min(max((y - yb) / -yb, 0), 1)
            n = lerp(self.full, 1.35, s1(0.52 * self.L, 0.93 * self.L, x))
            return max(hb * (1 - (1 - t) ** n) ** (1 / n), 0.0)
        return hb + (db - hb) * (y / yd) ** self.flare

    def side(self, x, y, sgn):
        return (x, y, sgn * self.half(x, y))

    def levels(self, x):
        yb, yd = self.KE(x), self.SH(x)
        lv = [lerp(yb, BOOT[0], 0.45), lerp(yb, BOOT[0], 0.82), BOOT[0], BOOT[1]]
        lv += [lerp(BOOT[1], yd, (i + 1) / self.above) for i in range(self.above - 1)]
        return [min(max(v, yb + 0.02 * (i + 1)), yd - 0.02 * (len(lv) - i)) for i, v in enumerate(lv)] + [yd]

    def frame(self, x):
        """The keel, starboard up to the deck's edge, port back down."""
        lv = self.levels(x)
        return [(x, self.KE(x), 0.0)] + [self.side(x, y, 1) for y in lv] + [self.side(x, y, -1) for y in reversed(lv)]

    def build(self, m, P):
        rings = [self.frame(x) for x in self.xs]
        n, top = len(rings[0]), 4 + self.above
        mats = {}
        for k in ("side", "boot", "foul", "deck"):
            m.use(P[k])
            mats[k] = m.cur

        def tone(pts):
            y = sum(p[1] for p in pts) / len(pts)
            return mats["foul"] if y < BOOT[0] + 0.01 else mats["boot"] if y < BOOT[1] + 0.01 else mats["side"]

        verts = [p for r in rings for p in r]
        faces, fm = [], []
        for i in range(len(rings) - 1):
            a, b = i * n, (i + 1) * n
            for j in range(n):
                if j == top:
                    continue
                k = (j + 1) % n
                faces.append((a + j, a + k, b + k, b + j))
                fm.append(tone([rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]]))
        # her ends, level by level: the transom, and what is left of the stem
        for i in (0, len(rings) - 1):
            a, r = i * n, rings[i]
            faces.append((a, a + 1, a + n - 1))
            fm.append(tone([r[0], r[1], r[n - 1]]))
            for j in range(1, top):
                faces.append((a + j, a + j + 1, a + n - 1 - j, a + n - j))
                fm.append(tone([r[j], r[j + 1]]))
        m.add(verts, faces, fm)
        # the deck: a grid, so that the shadows baked into its corners are fine enough
        c = self.cols
        verts, faces = [], []
        for i, x in enumerate(self.xs):
            y, w = self.SH(x), self.DK(x)
            verts += [(x, y, lerp(-w, w, k / c)) for k in range(c + 1)]
            if i:
                a, b = (i - 1) * (c + 1), i * (c + 1)
                faces += [(a + k, a + k + 1, b + k + 1, b + k) for k in range(c)]
        m.add(verts, faces, [mats["deck"]] * len(faces))

    def extra(self, kind):
        EXTRA["waterline"] = {"outline": [[float(a), float(b)] for a, b in self.wl], "stern": self.stern, "stem": self.stem}
        EXTRA["kind"] = kind
        EXTRA["length"] = self.L
        EXTRA["beam"] = round(2 * max(self.DK(x) for x in self.xs), 2)


# ---------------------------------------------------------------- what stands on her
def span(pts, x):
    """How far across (z from, to) a convex outline of points reaches at x."""
    zs = []
    for i, a in enumerate(pts):
        b = pts[(i + 1) % len(pts)]
        if abs(b[0] - a[0]) < 1e-9:
            if abs(a[0] - x) < 1e-6:
                zs += [a[2], b[2]]
        elif min(a[0], b[0]) - 1e-9 <= x <= max(a[0], b[0]) + 1e-9:
            zs.append(a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]))
    return min(zs), max(zs)


def lid(m, pts, cell=None):
    """A flat roof over an outline (port side first, then round by the front), looking up: a fan about its
    middle, or — `cell` m a side — a grid fine enough for the shadows baked into its corners."""
    n, y = len(pts), pts[0][1]
    if not cell:
        c = tuple(sum(p[i] for p in pts) / n for i in range(3))
        m.add(list(pts) + [c], [(n, (i + 1) % n, i) for i in range(n) if vlen(vsub(pts[i], pts[(i + 1) % n])) > 1e-6])
        return
    ends = sorted(set(round(p[0], 4) for p in pts))
    k = max(1, round((ends[-1] - ends[0]) / cell))
    xs = []
    for x in sorted(ends + [lerp(ends[0], ends[-1], i / k) for i in range(1, k)]):
        if not xs or x - xs[-1] > 0.25 or x in ends:
            xs.append(x)
    nz = max(1, round(max(b - a for a, b in (span(pts, x) for x in xs)) / cell))
    verts, faces = [], []
    for i, x in enumerate(xs):
        a, b = span(pts, x)
        verts += [(x, y, lerp(a, b, j / nz)) for j in range(nz + 1)]
        if i:
            o, q = (i - 1) * (nz + 1), i * (nz + 1)
            faces += [(o + j, o + j + 1, q + j + 1, q + j) for j in range(nz)]
    m.add(verts, faces)


def house(m, x0, x1, w, y0, y1, fore=0.0, aft=0.0, side=0.0, c=0.0, w1=None, roof=None):
    """A deckhouse from x0 (aft) to x1, `w` half as wide (`w1` at its forward end), from y0 up to y1; its walls
    lean in by `fore`, `aft` and `side` meters at the top; its corners are cut by `c`. `roof`: the mesh its
    roof goes to, in that mesh's material (a deck's; without one the roof is as the walls are). Gives its
    outline at any share of its height: ring(k, out) — eight points, port side first, then round by the
    front."""
    cut = c
    wa, wb = w, w if w1 is None else w1

    def ring(k, out=0.0):
        y = lerp(y0, y1, k)
        a, b = x0 + aft * k - out, x1 - fore * k + out
        p, q = wa - side * k + out, wb - side * k + out
        # (where it narrows to less than its corners are cut by — the head of a mast — they are cut by less, or its walls cross)
        c = min(cut, 0.8 * p, 0.8 * q)
        return [(a + c, y, -p), (b - c, y, -q), (b, y, -q + c), (b, y, q - c), (b - c, y, q), (a + c, y, p), (a, y, p - c), (a, y, -p + c)]

    m.loft([ring(0), ring(1)], capB=roof is None)
    if roof is not None:
        lid(roof, ring(1), 2.2 if NEAR else None)
    return ring


def band(m, ring, k0, k1, only=(0, 1, 2, 3, 4), out=0.05):
    """A strip round a house, a little proud of its walls (a bridge's windows): on the walls named — 0 the port
    side, 2 the front, 4 starboard, 6 the back, the odd ones the cut corners between them."""
    a, b = ring(k0, out), ring(k1, out)
    for i in only:
        j = (i + 1) % 8
        if vlen(vsub(a[i], a[j])) > 0.05:
            m.plate([a[i], a[j], b[j], b[i]], vmul(wall(ring, i), -0.04))


def windows(m, ring, k0, k1, only=(0, 1, 2, 3, 4), pane=1.15, gap=0.16):
    """A bridge's windows: from afar one dark strip, from near by a pane beside a pane."""
    if not NEAR:
        return band(m, ring, k0, k1, only)
    a, b = ring(k0, 0.02), ring(k1, 0.02)
    for i in only:
        j = (i + 1) % 8
        ln = vlen(vsub(a[i], a[j]))
        if ln < 0.6:
            continue
        n = max(1, round(ln / pane))
        g = gap / ln / 2
        out = vmul(wall(ring, i), 0.04)
        for q in range(n):
            s, e = q / n + g, (q + 1) / n - g
            m.plate([vmix(a[i], a[j], s), vmix(a[i], a[j], e), vmix(b[i], b[j], e), vmix(b[i], b[j], s)], out)


def door(m, ring, i, t, y0, y1, hgt=1.9, wide=0.8, sill=0.25):
    """A door on a house's wall, at the share t along it: only from near by."""
    if not NEAR:
        return
    lo, hi, j = ring(0), ring(1), (i + 1) % 8
    ln = vlen(vsub(lo[i], lo[j]))
    a, b = t - wide / ln / 2, t + wide / ln / 2
    k0, k1 = sill / (y1 - y0), (sill + hgt) / (y1 - y0)
    at = lambda s, k: vmix(vmix(lo[i], lo[j], s), vmix(hi[i], hi[j], s), k)
    m.plate([at(a, k0), at(b, k0), at(b, k1), at(a, k1)], vmul(wall(ring, i), 0.05))


def ladder_on(m, ring, i, t, k0=0.0, k1=1.0, off=0.07):
    """A ladder up a house's wall (the rails' picture: its third band), at the share t along it."""
    lo, hi, j = ring(k0), ring(k1), (i + 1) % 8
    n = vmul(wall(ring, i), off)
    u = vmul(vunit(vsub(lo[j], lo[i])), 0.225)
    foot, head = vadd(vmix(lo[i], lo[j], t), n), vadd(vmix(hi[i], hi[j], t), n)
    v0, v1 = 1 - (2 + 200 / 256) / BANDS, 1 - (2 + 56 / 256) / BANDS
    q = vlen(vsub(head, foot)) / 2.4
    m.add([vsub(foot, u), vadd(foot, u), vadd(head, u), vsub(head, u)], [(0, 1, 2, 3)], uv=[[(0, v0), (0, v1), (q, v1), (q, v0)]])


def roof_rails(m, ring, skip=(), inset=0.12, hgt=1.0):
    """Rails along the edges of a house's roof; `skip`: the walls left without (numbered as `band` does)."""
    r = ring(1, -inset)
    for i in range(8):
        if i not in skip:
            fence(m, r[i], r[(i + 1) % 8], 0, 1.5, hgt)


def side_rails(m, H, x0, x1, band=0, step=3.0, inset=0.15, hgt=1.0, lean=0.0, drop=0.0):
    """Rails along the deck's edge on both sides (or, leaning out, the nets of a helicopter's deck)."""
    xs = [x0]
    for x in H.xs:
        if x0 < x < x1 and x - xs[-1] >= step - 1e-6:
            xs.append(x)
    if x1 - xs[-1] < step / 2 and len(xs) > 1:
        xs.pop()
    xs.append(x1)
    for sg in (1, -1):
        for a, b in zip(xs, xs[1:]):
            p, q = (a, H.deck(a) - drop, sg * (H.beam(a) - inset)), (b, H.deck(b) - drop, sg * (H.beam(b) - inset))
            fence(m, p, q, band, 1.5 if band == 0 else 2.0, hgt, (0, 0, sg * lean))


def wall(ring, i, k=0.5):
    """The way a house's wall looks, outward."""
    a, b = ring(k), ring(k + 0.1)
    j = (i + 1) % 8
    n = vunit(vcross(vsub(a[j], a[i]), vsub(b[i], a[i])))
    mid = tuple(sum(p[q] for p in a) / 8 for q in range(3))
    return n if vdot(n, vsub(vmix(a[i], a[j], 0.5), mid)) > 0 else vmul(n, -1)


def panel(m, ring, i, k, size, thick=0.1, sides=8, tall=1.0, t=0.5):
    """A flat aerial on a house's wall: a plate of `sides` corners, `size` across, at the share k of the wall's
    height and t along it."""
    a, b = ring(k), ring(k + 0.1)
    j = (i + 1) % 8
    c = vmix(a[i], a[j], t)
    u = vunit(vsub(a[j], a[i]))
    n = wall(ring, i, k)
    v = vcross(n, u)
    r = size / 2
    poly = [
        vadd(c, vadd(vmul(u, r * math.cos(t + math.pi / sides)), vmul(v, r * tall * math.sin(t + math.pi / sides))))
        for t in ang(sides)
    ]
    m.plate(poly, vmul(n, thick))
    return vadd(c, vmul(n, thick))


def louver(m, ring, i, k0, k1, a=0.15, b=0.85, out=0.05):
    """A dark opening on a house's wall: from the share a to b along it, k0 to k1 of its height."""
    lo, hi, j = ring(k0), ring(k1), (i + 1) % 8
    m.plate([vmix(lo[i], lo[j], a), vmix(lo[i], lo[j], b), vmix(hi[i], hi[j], b), vmix(hi[i], hi[j], a)], vmul(wall(ring, i), out))


def stack(m, P, x0, x1, w, y0, y1, fore=1.2, aft=0.5, side=0.5, c=0.5):
    """A funnel with its dark top and the openings it breathes through; gives where its smoke leaves."""
    m.use(P["hull"])
    ring = house(m, x0, x1, w, y0, y1, fore, aft, side, c)
    for i in (0, 4):
        m.use(P["dark"])
        louver(m, ring, i, 0.3, 0.62)
        if NEAR:
            # the slats across each opening
            m.use(P["plate"])
            for k in (0.36, 0.42, 0.48, 0.54):
                louver(m, ring, i, k, k + 0.012, 0.15, 0.85, 0.09)
    top = ring(1)
    a, b = top[7][0], top[2][0]
    q = top[4][2] - 0.25
    m.use(P["dark"])
    house(m, a + 0.3, b - 0.3, q, y1 - 0.05, y1 + 0.55, 0.2, 0.2, 0.15, c * 0.6)
    # the pipes that stand out of it
    n = max(1, int((b - a - 1.2) // 1.5))
    for i in range(n):
        x = lerp(a + 0.9, b - 0.9, (i + 0.5) / n)
        m.tube((x, y1 + 0.5, 0), (x - 0.25, y1 + 1.25, 0), min(q * 0.55, 0.55), n=8)
    return ((a + b) / 2, y1 + 1.4, 0.0)


def mount(kind, q, at, turn, muzzles):
    """What aims is a part of its own, `mount_<kind><n>`: it turns about the upright axis at its foot. In the file it
    lies as it is stowed; `bearing` says which way that is (degrees about the axis, 0: the bow, more: to port) and
    `carries` which points go round with it — called after the first of them (a launcher's two arms are `cell1`
    and `cell2`: `mount_cell1`). It casts no baked shadow: what it would shade is not under it once it has turned."""
    global GHOSTS
    head = "mount_" + kind
    n = 1 + sum(len(ob["carries"]) for ob in coll(COLL).objects if ob.name.startswith(head))
    ob = q.obj("%s%d" % (head, n), at, (0, 1, 0), sharp=30)
    ob["bearing"] = float(turn % 360)
    ob["carries"] = ["%s%d" % (kind, n + i) for i in range(muzzles)]
    if ob.name not in GHOSTS:
        GHOSTS = tuple(GHOSTS) + (ob.name,)
    return ob


def footing(m, P, x, y, turn, r, top):
    """The ring a turret stands on: it stays the hull's."""
    q = Mesh()
    q.use(P["plate"])
    q.tube((0, -0.3, 0), (0, top, 0), r, n=16)
    q.turn((0, 0, 0), (0, 1, 0), turn)
    q.move((x, y, 0))
    m.take(q)


def gun(m, P, x, y, turn=0.0):
    """A main gun on its ring, looking forward (or turned about, in degrees); gives its muzzle."""
    footing(m, P, x, y, turn, 2.5, 0.25)
    q = Mesh()
    q.use(P["hull"])
    house(q, -2.3, 2.5, 1.9, 0.25, 2.55, fore=1.9, aft=0.5, side=0.55, c=0.55)
    q.use(P["dark"])
    q.tube((1.3, 1.45, 0), (2.4, 1.6, 0), 0.32, 0.2, n=8)
    muzzle = (8.3, 2.42, 0.0)
    q.tube((2.3, 1.58, 0), muzzle, 0.13, 0.1, n=8)
    q.v.append(muzzle)
    q.turn((0, 0, 0), (0, 1, 0), turn)
    q.move((x, y, 0))
    muzzle = q.v.pop()
    mount("gun", q, (x, y + 0.25, 0), turn, 1)
    return muzzle


def ciws(m, P, at, turn=0.0):
    """A close-in gun: a white drum on its mount, the barrels under it; `turn` degrees from dead ahead toward
    starboard. Gives its muzzle."""
    m.use(P["plate"])
    m.box(vadd(at, (0, 0.35, 0)), 0.95, 0.35, 0.95)
    q = Mesh()
    q.use(P["plate"])
    q.box((-0.1, 1.15, 0), 0.5, 0.5, 0.75)
    q.use(P["white"])
    q.tube((0.05, 1.5, 0), (0.05, 3.0, 0), 0.52, n=10)
    q.ball((0.05, 3.0, 0), 0.52, 0.52, 0.52, n=10)
    q.use(P["dark"])
    q.tube((0.3, 1.35, 0), (2.0, 1.55, 0), 0.14, n=6)
    q.v.append((2.0, 1.55, 0.0))
    q.turn((0, 0, 0), (0, 1, 0), -turn)
    q.move(at)
    muzzle = q.v.pop()
    mount("ciws", q, vadd(at, (0, 0.7, 0)), -turn, 1)
    return muzzle


def cells(m, P, x0, x1, hw, y0, y1, rows, cols):
    """A field of missile cells let into the deck: a plate with its lids. Gives four places among them."""
    m.use(P["plate"])
    m.box(((x0 + x1) / 2, (y0 + y1) / 2, 0), (x1 - x0) / 2, (y1 - y0) / 2, hw)
    if NEAR:
        rows, cols = rows * 2, cols * 2
    m.use(P["lid"])
    dx, dz = (x1 - x0 - 0.5) / cols, (2 * hw - 0.5) / rows
    for i in range(cols):
        for j in range(rows):
            m.box((x0 + 0.25 + dx * (i + 0.5), y1 + 0.02, -hw + 0.25 + dz * (j + 0.5)), dx / 2 - (0.07 if NEAR else 0.12), 0.03, dz / 2 - (0.07 if NEAR else 0.12))
    return [(lerp(x0, x1, a), y1 + 0.1, hw * b) for a, b in ((0.25, -0.5), (0.75, 0.5), (0.75, -0.5), (0.25, 0.5))]


def dome(m, P, at, r, foot=0.5):
    m.use(P["plate"])
    m.tube(at, vadd(at, (0, foot + r * 0.4, 0)), r * 0.5, n=8)
    m.use(P["white"])
    m.ball(vadd(at, (0, foot + r, 0)), r, r, r, n=14 if NEAR else 10)


def boat(m, P, at, length=7.0, sgn=1):
    """A boat in its cradle with the davit that lowers it."""
    x, y, z = at
    m.use(P["plate"])
    m.box((x, y + 0.2, z), length * 0.3, 0.2, 0.7)
    m.use(P["boat"])
    rings = []
    for t, w, h in ((0, 0.75, 0.55), (0.3, 1.2, 0.75), (0.75, 1.1, 0.7), (1, 0.2, 0.5)):
        cx = x - length / 2 + t * length
        rings.append([(cx, y + 0.45 + h * (1 + math.sin(a)) * 0.6, z + w * math.cos(a)) for a in ang(6)])
    m.loft(rings)
    m.use(P["hull"])
    m.path([(x + 0.4, y, z + sgn * 1.5), (x + 0.4, y + 3.4, z + sgn * 1.5), (x + 0.4, y + 3.9, z - sgn * 0.2)], 0.14, n=6)


def canisters(m, P, at, n=2, tilt=32.0, length=4.6):
    """Missiles in their tubes, athwart: `n` to either side."""
    x, y, z = at
    m.use(P["plate"])
    m.box((x, y + 0.35, z), 0.6 * n + 0.2, 0.35, 1.6)
    m.use(P["hull"])
    c, s = math.cos(tilt * DEG), math.sin(tilt * DEG)
    for sg in (1, -1):
        for i in range(n):
            xx = x + (i - (n - 1) / 2) * 1.1 + sg * 0.28
            foot = (xx, y + 0.8, z - sg * 1.2)
            m.tube(foot, vadd(foot, (0, s * length, sg * c * length)), 0.36, n=8)


def rafts(m, P, x, y, z, n=3, step=1.5):
    """Life rafts in their white drums, in a row along her side."""
    m.use(P["white"])
    for i in range(n):
        m.tube((x + i * step, y + 0.45, z), (x + i * step + 1.15, y + 0.45, z), 0.32, n=6)


def tubes(m, P, at, sgn):
    """Three torpedo tubes on their mount, looking out over her side."""
    x, y, z = at
    m.use(P["plate"])
    m.tube((x, y, z), (x, y + 0.7, z), 0.5, n=8)
    m.use(P["hull"])
    for i in (-1, 0, 1):
        m.tube((x + i * 0.62 - 0.5, y + 0.95 + abs(i) * -0.0, z - sgn * 1.3), (x + i * 0.62 + 0.3, y + 0.95, z + sgn * 2.0), 0.27, n=6)


def whip(m, P, at, hgt=7.0, lean=(0, 0, 0)):
    """A whip aerial on its foot."""
    m.use(P["plate"])
    m.tube(at, vadd(at, (0, 0.5, 0)), 0.11, n=6)
    m.use(P["dark"])
    m.tube(vadd(at, (0, 0.5, 0)), vadd(vadd(at, (0, hgt, 0)), lean), 0.045, 0.02, n=5)


def bitts(m, P, H, x, sg, inset=1.0):
    """A pair of posts a line is made fast to, at the deck's edge."""
    y, z = H.deck(x), sg * (H.beam(x) - inset)
    m.use(P["dark"])
    m.box((x, y + 0.05, z), 0.75, 0.05, 0.28)
    for dx in (-0.4, 0.4):
        m.tube((x + dx, y, z), (x + dx, y + 0.55, z), 0.17, n=8)
        m.tube((x + dx, y + 0.5, z), (x + dx, y + 0.6, z), 0.23, n=8)


def capstan(m, P, at):
    m.use(P["plate"])
    m.tube(at, vadd(at, (0, 0.15, 0)), 0.75, n=10)
    m.use(P["dark"])
    m.spin(at, (0, 1, 0), [(0.15, 0.45), (0.45, 0.32), (0.75, 0.42), (0.85, 0.5), (0.95, 0.3)], 10)


def vent(m, P, at, r=0.28, hgt=0.7):
    """A mushroom of a vent on a roof."""
    m.use(P["hull"])
    m.tube(at, vadd(at, (0, hgt, 0)), r * 0.6, n=8)
    m.spin(vadd(at, (0, hgt, 0)), (0, 1, 0), [(-0.12, r), (0.0, r), (0.18, r * 0.45)], 8)


def light(m, P, at, turn=0.0):
    """A searchlight on its post."""
    m.use(P["plate"])
    m.tube(at, vadd(at, (0, 0.9, 0)), 0.07, n=6)
    v0 = len(m.v)
    m.use(P["dark"])
    m.tube(vadd(at, (-0.22, 1.15, 0)), vadd(at, (0.22, 1.15, 0)), 0.26, 0.3, n=8)
    m.turn(at, (0, 1, 0), -turn, v0)


def hangar_doors(m, P, x, lean, y0, y1, zs, half):
    """A hangar's doors on the wall that looks aft: it stands at x at the height y0 and has leaned `lean`
    forward by y1; a door about each z of `zs`, `half` half as wide. From near by their slats are seen."""
    for z in zs:
        at = lambda k, s: (x + lean * k - 0.03, lerp(y0, y1, k), z + s * half)
        m.use(P["dark"])
        m.plate([at(0.03, -1), at(0.03, 1), at(0.9, 1), at(0.9, -1)], (-0.07, 0, 0))
        if NEAR:
            m.use(P["plate"])
            for i in range(7):
                k = 0.07 + i * 0.125
                m.plate([at(k, -1), at(k, 1), at(k + 0.02, 1), at(k + 0.02, -1)], (-0.13, 0, 0))


def tripod(m, P, x, y0, y1, lean=1.5, spread=2.6, r=0.42, yard=4.6, low=1.5, high=1.5):
    """A mast of three legs — the pole and two struts abaft it — with two platforms, a yard and a pole at its
    head. Gives where its platforms are and its head: { low, high, top }. `low`, `high`: how far ahead of the pole a
    platform holds what stands on it — an aerial that turns has to come round clear of the pole (a test)."""
    foot, head = (x, y0, 0.0), (x - lean, y1, 0.0)
    m.use(P["hull"])
    m.tube(foot, head, r, r * 0.6, n=8)
    for sg in (1, -1):
        m.tube((x - 4.2, y0, sg * spread), (x - lean * 0.8 - 0.3, lerp(y0, y1, 0.78), sg * 0.2), r * 0.6, n=6)
    out = {}
    for name, k, hw, d in (("low", 0.45, 1.7, low), ("high", 0.8, 1.25, high)):
        c = vmix(foot, head, k)
        m.box((c[0] + (d + 0.3) / 2, c[1], 0), (d + 2.1) / 2, 0.1, hw)
        m.path([(c[0] + d + 0.9, c[1] - 0.1, 0), (c[0] + 0.3, c[1] - 2.2 * math.sqrt(d / 1.5), 0)], 0.1, n=6)
        out[name] = (c[0] + d, c[1] + 0.1, 0.0)
    c = vmix(foot, head, 0.92)
    m.box(c, 0.15, 0.12, yard)
    m.tube(head, vadd(head, (0, 2.6, 0)), 0.1, 0.04, n=6)
    if NEAR:
        # lamps and small aerials along the yard, a ladder's worth of rungs is the rails' picture
        m.use(P["plate"])
        for sg in (1, -1):
            for q in (0.45, 0.9):
                m.tube((c[0], c[1] + 0.1, sg * yard * q), (c[0], c[1] + 0.7, sg * yard * q), 0.1, n=6)
    out["top"] = vadd(head, (0, 2.7, 0))
    return out


def kingpost(m, P, x, y, half, hgt=17.0):
    """A station she fuels another ship from, across her: two posts, the beam over them, an arm out over
    either side with the hose hung from it in bights, the winches' house at its foot."""
    m.use(P["plate"])
    m.box((x, y + 1.3, 0), 2.4, 1.3, half - 2.6)
    for sg in (1, -1):
        m.use(P["hull"])
        m.box((x, y + hgt / 2, sg * half), 0.6, hgt / 2, 0.6)
        m.path([(x, y + hgt - 1.2, sg * half), (x, y + hgt + 0.5, sg * (half + 4.6))], 0.3, n=6)
        m.path([(x, y + hgt * 0.55, sg * half), (x, y + hgt - 0.2, sg * (half + 3.0))], 0.16, n=6)
        m.use(P["dark"])
        bight = [(x, y + hgt - 2.6, sg * (half + 0.7)), (x, y + hgt * 0.5, sg * (half + 1.5)), (x, y + hgt - 2.0, sg * (half + 2.5))]
        bight += [(x, y + hgt * 0.56, sg * (half + 3.4)), (x, y + hgt, sg * (half + 4.2))]
        m.path(bight, 0.17, n=6)
        if NEAR:
            m.path([(x + 0.9, p[1], p[2]) for p in bight], 0.13, n=6)
            m.use(P["plate"])
            m.box((x, y + 0.6, sg * (half - 1.6)), 1.0, 0.6, 0.7)
    m.use(P["hull"])
    m.box((x, y + hgt, 0), 0.5, 0.5, half + 0.6)
    if NEAR:
        # the lamps under the beam that light the station's work
        m.use(P["dark"])
        for z in (-half * 0.5, 0.0, half * 0.5):
            m.box((x, y + hgt - 0.65, z), 0.25, 0.15, 0.4)


def crane(m, P, at, hgt=6.0, reach=11.0, turn=0.0, up=22.0):
    """A deck crane: its post, the cab, the jib (turned `turn` degrees from dead ahead toward starboard)."""
    v0 = len(m.v)
    m.use(P["hull"])
    m.tube(at, vadd(at, (0, hgt, 0)), 0.75, 0.6, n=10)
    m.box(vadd(at, (0.2, hgt + 0.9, 0)), 1.3, 0.9, 1.1)
    c, s = math.cos(up * DEG), math.sin(up * DEG)
    tip = vadd(at, (1.0 + reach * c, hgt + 1.2 + reach * s, 0))
    m.path([vadd(at, (1.0, hgt + 1.2, 0)), tip], [0.42, 0.2], n=6)
    m.path([vadd(at, (-0.6, hgt + 1.8, 0)), vadd(at, (-0.4, hgt + 3.6, 0)), tip], 0.07, n=5)
    m.use(P["dark"])
    m.tube(vadd(tip, (0, -0.1, 0)), vadd(tip, (0, -2.4, 0)), 0.06, n=5)
    m.box(vadd(tip, (0, -2.6, 0)), 0.2, 0.25, 0.2)
    m.turn(at, (0, 1, 0), -turn, v0)


def anchors(m, P, H, x, y):
    """Her anchors in their pockets, one on either bow."""
    m.use(P["dark"])
    for sg in (1, -1):
        a = H.side(x, y, sg)
        m.box((a[0], a[1], a[2] + sg * 0.1), 0.55, 0.7, 0.22)


def breakwater(m, P, H, x0, x1, hgt=1.2):
    """A wall across the forecastle that turns the sea aside."""
    m.use(P["hull"])
    w, y = H.beam(x0) - 0.3, H.deck((x0 + x1) / 2)
    for sg in (1, -1):
        m.plate([(x0, y - 0.2, sg * w), (x1, y - 0.2, sg * 0.1), (x1, y + hgt, sg * 0.1), (x0, y + hgt, sg * w)], (0.12, 0, 0))


def staffs(m, P, H, bow=3.0, stern=3.4):
    """The staffs at her ends; from near by the stern's lamp."""
    m.use(P["hull"])
    x = H.L - 0.8
    m.tube((x, H.deck(x), 0), (x + 0.2, H.deck(x) + bow, 0), 0.07, n=6)
    m.tube((0.5, H.deck(0), 0), (0.3, H.deck(0) + stern, 0), 0.07, n=6)
    if NEAR:
        m.use(P["white"])
        m.ball((0.3, H.deck(0) + stern + 0.05, 0), 0.09, 0.09, 0.09, n=6)


def tackle(m, P, H, x, zs=1.5):
    """From near by: the anchors' capstans, their chains over the deck, the pipes they go down."""
    for sg in (1, -1):
        capstan(m, P, (x, H.deck(x), sg * zs))
        m.use(P["dark"])
        stripe(m, H, (x + 0.6, sg * zs), (x + 4.6, sg * zs * 0.6), 0.2, 0.05)
        m.tube((x + 4.6, H.deck(x + 4.6), sg * zs * 0.6), (x + 4.6, H.deck(x + 4.6) + 0.25, sg * zs * 0.6), 0.32, n=8)


def deck_gear(m, P, H, xs, lockers=(), vents=()):
    """From near by, on either side: the posts her lines are made fast to at `xs`, lockers along the deck's
    edge [(x, half its length)], vents on her roofs [(x, y, z)]."""
    for sg in (1, -1):
        for x in xs:
            bitts(m, P, H, x, sg, 0.8)
        m.use(P["plate"])
        for x, w in lockers:
            m.box((x, H.deck(x) + 0.55, sg * (H.beam(x) - 0.55)), w, 0.55, 0.25)
        for x, y, z in vents:
            vent(m, P, (x, y, sg * z))


def wings(m, R, P, x, y, z, half=1.0):
    """The bridge's wings: a ledge out over either side, its floor a deck's."""
    for sg in (1, -1):
        m.use(P["hull"])
        m.box((x, y - 0.55, sg * z), 1.6, 0.55, half)
        za, zb = sorted((sg * (z - half), sg * (z + half)))
        R.plate([(x - 1.6, y - 0.01, za), (x + 1.6, y - 0.01, za), (x + 1.6, y - 0.01, zb), (x - 1.6, y - 0.01, zb)], (0, 0.02, 0))


def wing_rails(m, x, y, z, half=1.0):
    for sg in (1, -1):
        a, b = sg * (z - half + 0.4), sg * (z + half - 0.05)
        fence(m, (x - 1.6, y + 0.02, b), (x + 1.6, y + 0.02, b), 0, 1.5, 1.0)
        fence(m, (x - 1.6, y + 0.02, a), (x - 1.6, y + 0.02, b), 0, 1.5, 1.0)
        fence(m, (x + 1.6, y + 0.02, a), (x + 1.6, y + 0.02, b), 0, 1.5, 1.0)


def stern_rails(m, H):
    fence(m, (0.15, H.deck(0), -H.beam(0) + 0.2), (0.15, H.deck(0), H.beam(0) - 0.2), 0, 1.5, 1.0)


def pad_nets(m, H, x0, x1):
    """The nets along a helicopter's deck, leaning out: from near by, in place of rails there."""
    side_rails(m, H, x0, x1, band=1, inset=0.0, hgt=0.12, lean=1.35, drop=0.12)


def stripe(m, H, a, b, w=0.3, lift=0.03):
    """A painted line on her deck from a to b (x, z)."""
    d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
    nx, nz = -(b[1] - a[1]) / d * w / 2, (b[0] - a[0]) / d * w / 2
    ya, yb = H.deck(a[0]) + lift, H.deck(b[0]) + lift
    m.plate([(a[0] + nx, ya, a[1] + nz), (b[0] + nx, yb, b[1] + nz), (b[0] - nx, yb, b[1] - nz), (a[0] - nx, ya, a[1] - nz)], (0, 0.012, 0))


def pad(m, P, H, x0, x1, r=None):
    """A helicopter's deck: its edge, the circle, the line she is flown in along."""
    m.use(P["mark"])
    w0, w1 = H.beam(x0) - 0.7, H.beam(x1) - 0.7
    for a, b in (((x0, -w0), (x1, -w1)), ((x1, -w1), (x1, w1)), ((x1, w1), (x0, w0)), ((x0, w0), (x0, -w0))):
        stripe(m, H, a, b)
    cx = lerp(x0, x1, 0.55)
    r = r or min(w0, w1) * 0.62
    n = 16
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        stripe(m, H, (cx + r * math.cos(a), r * math.sin(a)), (cx + r * math.cos(b), r * math.sin(b)), 0.35)
    stripe(m, H, (x0 + 0.5, 0), (x1 - 0.5, 0), 0.4)
    stripe(m, H, (cx, -r * 0.55), (cx, r * 0.55), 0.3)
    # the nets along its edges, laid out level: from near by they are a picture (`side_rails`)
    m.use(P["boat"])
    for sg in () if NEAR else (1, -1):
        a, b = (x0 + 1.5, sg * (H.beam(x0 + 1.5) - 0.05)), (x1 - 1.5, sg * (H.beam(x1 - 1.5) - 0.05))
        m.plate([(a[0], H.deck(a[0]) - 0.15, a[1]), (b[0], H.deck(b[0]) - 0.15, b[1]), (b[0], H.deck(b[0]) - 0.1, b[1] + sg * 1.3), (a[0], H.deck(a[0]) - 0.1, a[1] + sg * 1.3)], (0, 0.06, 0))


def radar(name, P, at, w=4.6, h=1.7, lean=10.0, foot=0.9, bar=False):
    """An aerial that turns about the post it stands on: a part of its own."""
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    q = Mesh()
    q.use(P["plate"])
    q.tube((0, 0, 0), (0, foot, 0), 0.32 if not bar else 0.16, n=8)
    if bar:
        q.use(P["white"])
        q.box((0, foot + 0.14, 0), 0.16, 0.14, w / 2)
    else:
        v0 = len(q.v)
        q.use(P["hull"])
        q.box((0, foot + h / 2, 0), 0.12, h / 2, w / 2)
        q.use(P["dark"])
        q.box((0.14, foot + h / 2, 0), 0.03, h / 2 - 0.12, w / 2 - 0.12)
        q.use(P["plate"])
        q.box((-0.4, foot + h * 0.45, 0), 0.3, h * 0.3, 0.45)
        q.turn((0, foot, 0), (0, 0, 1), lean, v0)
    q.move(at)
    return q.obj(name, at, (0, 1, 0), sharp=30)


POINTS = []


def point(name, at, kind):
    """A place with no shape of its own, for the game: `kind` is what it is for."""
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = 1.0
    coll(COLL).objects.link(ob)
    place(ob, at)
    ob["point"] = kind
    return ob


def points(kind, places):
    for i, p in enumerate(places):
        point("%s%d" % (kind, i + 1), p, kind)


# ---------------------------------------------------------------- her number
def side_word(skin, out, sgn, index, text, slots, x0, y0, hgt, w=None, step=None, na=2, nb=2, lift=0.05):
    """A word's plates laid on the hull's side: the reader's left end at x0 (on the port side that is its
    forward end), the signs' feet at y0. As `letters` does it on an aircraft."""
    w = hgt * 0.63 if w is None else w
    step = w * 1.25 if step is None else step
    t = fit(text, slots)
    verts, faces, uvs = out
    for k, sign in enumerate(t):
        i = GLYPHS.index(sign) if sign in GLYPHS else 0
        col, row = i % G_COLS, i // G_COLS
        u0, u1 = (col + G_IN) / G_COLS, (col + 1 - G_IN) / G_COLS
        v0, v1 = 1 - (row + 1 - G_IN) / G_ROWS, 1 - (row + G_IN) / G_ROWS
        xl = x0 + sgn * k * step
        o = len(verts)
        for b in range(nb + 1):
            for a in range(na + 1):
                x, y = xl + sgn * w * a / na, y0 + hgt * b / nb
                hit, loc, nrm, _ = skin.ray_cast(Vector((x, -sgn * 80, y)), Vector((0, sgn, 0)))
                assert hit, "a number's plate misses the hull at x = %g, y = %g" % (x, y)
                verts.append(loc + nrm * lift)
                uvs.append((k + lerp(u0, u1, a / na), index + lerp(v0, v1, b / nb)))
        for b in range(nb):
            for a in range(na):
                q = o + b * (na + 1) + a
                faces.append((q, q + 1, q + na + 2, q + na + 1))
    return {"index": index, "slots": slots, "text": t}


def names(no, name, x0, y0, hgt, stern=(3.2, 0.75)):
    """Her number on either bow and her name across the stern, read from outside."""
    clear(["names"])
    hull = bpy.data.objects["hull"]
    out = ([], [], [])
    w = hgt * 0.63
    step = w * 1.25
    words = {"number": side_word(hull, out, 1, 0, no, 2, x0, y0, hgt, w, step)}
    side_word(hull, out, -1, 0, no, 2, x0 + step + w, y0, hgt, w, step)
    ys, hs = stern
    w, step = hs * 0.63, hs * 0.8
    words["ship"] = word(out, 1, name, 10, (-0.05, ys, -(9 * step + w) / 2), (0, 0, 1), (0, 1, 0), hs, w, step)
    words_obj("names", out, decal_material("names", glyph_image("glyphs", 0xDAD9D0, 1024 if NEAR else 512), 0.7), words)


def rails_mesh():
    """The mesh her rails, nets and ladders are gathered in (steel.py: `fence`), and its part when it is full."""
    clear(["rails"])
    R = decal_material("rails", rails_image(), 0.6)
    # seen from both sides
    R.use_backface_culling = False
    m = Mesh()
    m.use(R)
    return m, lambda: m.obj("rails", sharp=30, merge=0, recalc=False)


def roofs(R, name):
    """The roofs gathered in R become a part of the hull: wound to look up, so nothing turns them."""
    if R.f:
        R.obj(name, sharp=30, recalc=False)


def bake(keep=0.6):
    """Everything fixed becomes `hull`; the shadows are baked into its corners."""
    join("hull")
    sea = bpy.data.objects.get("Sea0")
    if sea:
        sea.hide_render = True
    shade(samples=48, keep=keep)
    if sea:
        sea.hide_render = False


def steel_skin(H, top, lines, walls, seed=21):
    """From near by her sides and her walls are a skin in layers, as the carrier's (steel.py): the color, the
    wear it is multiplied by, the relief. One picture for the two materials: her sides seen from abeam, her
    walls under them seen from abeam too (what looks fore or aft takes its columns from across her).
    `top`: the height the walls' part begins at; `lines`, `walls`: the heights streaks run down from."""
    k = SKIN[0] / (H.L + 5.0)
    head = max(H.deck(x) for x in H.xs) + 0.6

    def side_px(p, n):
        x, y, z = p
        row = max(head - y, 0) * k
        if abs(n[0]) > 0.75:
            return (z + 20) * k, row
        return (x + 2.5) * k, (0 if n[2] >= 0 else ROWS) + row

    def wall_px(p, n):
        x, y, z = p
        if abs(n[1]) > 0.7:
            return (x + 2.5) * k, 2 * ROWS + (z + 20) * k
        row = 2 * ROWS + max(top - y, 0) * k
        if abs(n[0]) > abs(n[2]):
            return (z + 20) * k + (0 if n[0] < 0 else 700), row
        return (x + 2.5) * k, row

    gray = 0x878F95
    sides = [plating(SKIN[0], ROWS, k, sd, -2.5, head, gray, lines, 2.4, 9.6, 1.2, 240, BOOT[1], 5.0) for sd in (seed, seed + 10)]
    house = plating(SKIN[0], SKIN[1] - 2 * ROWS, k, seed + 20, -2.5, top, gray, walls, 2.6, 7.8, 1.3, 170, None, 3.5)
    pics = skin_images(COLL, [(0, 0, sides[0]), (0, ROWS, sides[1]), (0, 2 * ROWS, house)], SKIN)
    for name, fn in (("e_side", side_px), ("e_wall", wall_px)):
        skin_material(mat(name), *pics)
        for ob in coll(COLL).objects:
            if ob.type == "MESH" and name in [q.name for q in ob.data.materials if q]:
                skin_uv(ob, fn, SKIN, name)
