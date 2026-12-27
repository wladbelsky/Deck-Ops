"""The ship's paint and what is too thin to model: plating with its seams and the dishing between the frames,
streaks and rust on her sides and on the island; rails, ladders and the nets along the deck's edge as flat
faces with a see-through picture.

Run after ship.py and ship_island.py in the same namespace.

Her sides are one picture (`hull_px`: starboard above, port under it, both seen from abeam at 12 px a metre;
what looks fore or aft at the foot) and the island another (`island_px`: its four walls side by side at 20 px a
metre, the roofs beside them). Each is a skin in layers, as an aircraft's paint is: the colour (grey, repainted
patches, rust), the wear it is multiplied by (seams, grime, streaks), the relief (the seams and the plates'
dishing). The part `rails` has one material whose picture is three bands, each a tile that repeats along u:
a rail on its stanchions, a net in its frame, a ladder lying on its side."""

HULL_TEX = (4096, 1024)
HULL_K = HULL_TEX[0] / 341.0
ISLE_TEX = (2048, 512)
ISLE_K = 20.0
ISLE_AT = (IS["x0"] - 2.0, IS["y0"] - 3.0, 21.5)
RUST = 0x6B4634


def hull_px(p, n):
    """Where a point of her skin lies in the hull's picture (column, row), by where it is and how it looks."""
    x, y, z = p
    if abs(n[0]) > 0.75:
        return (z + 48) * 8 + (0 if n[0] < 0 else 800), 768 + max(2 - y, 0) * 8
    return (x + 4) * HULL_K, (0 if n[2] >= 0 else 384) + max(2 - y, 0) * 12


def island_px(p, n):
    x, y, z = p
    x0, z0, top = ISLE_AT
    row = max(top - y, 0) * ISLE_K
    if abs(n[1]) > 0.7:
        return 1700 + (x - x0) * 11, 20 + (z - z0) * 11
    if abs(n[0]) > abs(n[2]):
        return (1040 if n[0] > 0 else 1360) + (z - z0) * ISLE_K, row
    return (0 if n[2] < 0 else 520) + (x - x0) * ISLE_K, row


def skin_uv(ob, fn, size, only):
    """The uv of a part's faces painted with the material `only`: the picture is laid on them by `fn`."""
    me = ob.data
    mw = ob.matrix_world
    layer = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
    mine = [i for i, s in enumerate(me.materials) if s and s.name == only]
    for poly in me.polygons:
        if poly.material_index not in mine:
            continue
        nn = (poly.normal[0], poly.normal[2], -poly.normal[1])
        for li in poly.loop_indices:
            v = mw @ me.vertices[me.loops[li].vertex_index].co
            c, r = fn((v[0], v[2], -v[1]), nn)
            layer.data[li].uv = (c / size[0], 1 - r / size[1])
    layer.active_render = True
    me.uv_layers.active = layer


def plating(w, h, k, seed, x0, top, base, lines=(), strake=3.0, butt=12.0, frame=1.2, n=260, salt=None, deep=11.0):
    """Painted steel, w by h pixels at k px a metre from (x0, top) down: its colour, its wear (1 is clean) and
    its height (for the relief). `lines`: the heights streaks run down from; `salt`: the waterline."""
    rng = np.random.default_rng(seed)
    X = (x0 + (np.arange(w, dtype=np.float32) + 0.5) / k)[None, :]
    Y = (top - (np.arange(h, dtype=np.float32) + 0.5) / k)[:, None]
    X, Y = np.broadcast_arrays(X, Y)
    t1, t2, t3 = lattice(seed + 1), lattice(seed + 2), lattice(seed + 3)
    tone = 0.94 + 0.1 * vn(X / 23, Y / 9, t1)
    # patches painted over at another time
    for _ in range(max(2, n // 9)):
        a, b = int(rng.uniform(0, w)), int(rng.uniform(0, h))
        tone[b : b + int(rng.uniform(1.5, 7) * k), a : a + int(rng.uniform(2, 14) * k)] *= rng.uniform(0.95, 1.05)
    # rain runs down her: fine streaks everywhere, grime in broader stains
    wear = (0.93 + 0.11 * vn(X / 0.33, Y / 7, t2)) * (0.94 + 0.1 * vn(X / 3.1, Y / 3.1, t3))
    # the plates' seams: strakes along her, their butts staggered from one strake to the next
    down = top - Y
    seam = ((down % strake) < 1.3 / k) | (((X + (np.floor(down / strake) % 2) * butt / 2) % butt) < 1.3 / k)
    wear = wear * np.where(seam, 0.9, 1.0)
    # between the frames a plate dishes in a little
    dish = np.abs(np.sin(math.pi * X / frame)) ** 0.7 * np.abs(np.sin(math.pi * down / (strake / 2))) ** 0.5
    hgt = 0.3 * dish - 0.7 * seam
    rust = np.zeros((h, w), np.float32)
    for _ in range(n):
        xs = rng.uniform(x0, x0 + w / k)
        y0 = rng.choice(lines) if len(lines) and rng.random() < 0.6 else rng.uniform(top - h / k + 2, top)
        ln, wid, s = rng.uniform(2, deep), rng.uniform(0.07, 0.42), rng.uniform(0.08, 0.26)
        i0, i1 = max(0, int((xs - 3 * wid - x0) * k)), min(w, int((xs + 3 * wid - x0) * k) + 1)
        j0, j1 = max(0, int((top - y0) * k)), min(h, int((top - y0 + ln) * k) + 1)
        if i1 <= i0 or j1 <= j0:
            continue
        t = (y0 - Y[j0:j1, i0:i1]) / ln
        g = np.exp(-(((X[j0:j1, i0:i1] - xs) / wid) ** 2)) * np.clip(1 - t, 0, 1) ** 1.5 * np.clip(t * 9, 0, 1)
        wear[j0:j1, i0:i1] *= 1 - s * g
        if rng.random() < 0.28:
            rust[j0:j1, i0:i1] = np.maximum(rust[j0:j1, i0:i1], g * s * 1.8)
    if salt is not None:
        # above the black band: salt dried white, and rust where the sea works at her
        band = np.clip((salt + 3.4 - Y) / 3.4, 0, 1) * (Y > salt)
        rust = np.maximum(rust, 0.4 * band**2 * vn(X / 0.7, Y / 0.45, t1))
        wear = wear * (1 + 0.09 * band * vn(X / 1.9, Y / 0.6, t2))
    r = np.clip(rust, 0, 0.55)[..., None]
    col = srgb(base)[None, None, :] * tone[..., None] * (1 - r) + srgb(RUST)[None, None, :] * r
    return col, wear, hgt


def skin_images(name, parts, size):
    """A skin's pictures from pieces of plating: parts = [(column, row, (colour, wear, height))…]."""
    w, h = size
    col = np.empty((h, w, 3), np.float32)
    col[:] = srgb(0x878F95)
    wear = np.ones((h, w), np.float32)
    hgt = np.zeros((h, w), np.float32)
    for c0, r0, (c, wr, hg) in parts:
        hh, ww = min(c.shape[0], h - r0), min(c.shape[1], w - c0)
        col[r0 : r0 + hh, c0 : c0 + ww] = c[:hh, :ww]
        wear[r0 : r0 + hh, c0 : c0 + ww] = wr[:hh, :ww]
        hgt[r0 : r0 + hh, c0 : c0 + ww] = hg[:hh, :ww]
    gx = np.zeros_like(hgt)
    gy = np.zeros_like(hgt)
    gx[:, 1:-1] = (hgt[:, 2:] - hgt[:, :-2]) / 2
    gy[1:-1] = (hgt[2:] - hgt[:-2]) / 2
    nrm = np.stack([-gx * 0.9, gy * 0.9, np.ones_like(hgt)], axis=-1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    orm = np.empty((8, 8, 3), np.float32)
    orm[:] = (1.0, 0.62, 0.0)
    g = np.clip(wear / WEAR, 0.2, 1)
    return (
        image(name + "_paint", col, True),
        image(name + "_orm", orm, False),
        image(name + "_nrm", nrm * 0.5 + 0.5, False),
        image(name + "_wear", np.stack([g, g, g], axis=-1), False),
    )


def hull_skin():
    grey = 0x878F95
    lines = (0.0, EDGE, -1.6, -7.5, -12.4)
    sides = [plating(HULL_TEX[0], 384, 12.0, sd, -4.0, 2.0, grey, lines, n=620, salt=SEA + 0.6) for sd in (21, 31)]
    ends = plating(1600, 256, 8.0, 41, -48.0, 2.0, grey, (0.0, EDGE, -8.6), n=120, salt=SEA + 0.6, butt=6.0)
    pics = skin_images("hull", [(0, 0, sides[0]), (0, 384, sides[1]), (0, 768, ends)], HULL_TEX)
    skin_material(mat("hull"), *pics)
    for ob in coll(COLL).objects:
        if ob.type == "MESH" and "hull" in [s.name for s in ob.data.materials if s]:
            skin_uv(ob, hull_px, HULL_TEX, "hull")


def island_skin():
    grey = 0x8A9298
    k = ISLE_K
    lines = (21.3, 17.5, 13.65, 10.0, 15.2, 11.6)
    walls = [(0, 520, 51), (520, 520, 52), (1040, 320, 53), (1360, 320, 54)]
    parts = [(c0, 0, plating(w, 440, k, sd, 0.0, ISLE_AT[2], grey, lines, 2.5, 6.0, 1.0, 40, None, 5.0)) for c0, w, sd in walls]
    # the roofs: plain, weathered
    roof = plating(340, 240, 11.0, 55, 0.0, 0.0, 0x6F767B, (), 4.0, 6.0, 2.0, 0)
    pics = skin_images("island", parts + [(1690, 10, roof)], ISLE_TEX)
    skin_material(mat("island"), *pics)
    skin_uv(bpy.data.objects["island"], island_px, ISLE_TEX, "island")


def build_paint():
    hull_skin()
    island_skin()


# ---------------------------------------------------------------- rails, nets, ladders
BANDS = 3


def rails_image(w=512, hb=256):
    """Three bands, each a tile along u: a rail (1.1 m high, a stanchion a tile), a net in its frame, a ladder
    on its side. Opaque where there is steel or cord."""
    a = np.zeros((hb * BANDS, w), np.float32)
    xx, yy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(hb, dtype=np.float32))
    # the rail: the band's rows 24…232 are its height; three wires and the stanchion in the tile's middle
    rail = np.zeros((hb, w), np.float32)
    for row, th in ((26, 5), (100, 3), (170, 3)):
        rail[row : row + th] = 1
    rail[24:232, w // 2 - 3 : w // 2 + 3] = 1
    rail[226:232, w // 2 - 14 : w // 2 + 14] = 1
    # the net: a frame round the tile, cords crossed inside it
    net = np.zeros((hb, w), np.float32)
    cords = (((xx + yy) % 32) < 4.5) | (((xx - yy) % 32) < 4.5)
    net[24:232] = np.where(cords[24:232], 0.9, 0)
    net[24:33] = net[223:232] = 1
    net[24:232, :6] = net[24:232, w - 6 :] = 1
    net[24:232, w // 2 - 4 : w // 2 + 4] = 1
    # the ladder, lying along u: its two sides and a rung every eighth of the tile
    lad = np.zeros((hb, w), np.float32)
    lad[60:70] = lad[186:196] = 1
    for i in range(8):
        c = int((i + 0.5) * w / 8)
        lad[60:196, c - 4 : c + 4] = 1
    for i, band in enumerate((rail, net, lad)):
        a[i * hb : (i + 1) * hb] = band
    px = np.empty((hb * BANDS, w, 3), np.float32)
    px[:] = srgb(0x7E858A)
    # the cords are darker than the steel
    px[hb : 2 * hb][(net > 0) & (net < 1)] = srgb(0x4A4F53)
    return image("rails", px, True, a)


def fence(m, p, q, band, tile, hgt, lean=(0, 0, 0)):
    """A flat face from p to q (model points at its foot), `hgt` high, its head moved by `lean`: one band of
    the rails' picture along it, a tile every `tile` m."""
    ln = vlen(vsub(q, p))
    if ln < 0.05:
        return
    up = vadd((0, hgt, 0), lean)
    v1, v0 = 1 - (band + 24 / 256) / BANDS, 1 - (band + 232 / 256) / BANDS
    n = max(1, round(ln / tile))
    m.add([p, q, vadd(q, up), vadd(p, up)], [(0, 1, 2, 3)], uv=[[(0, v0), (n, v0), (n, v1), (0, v1)]])


def ladder(m, foot, hgt, across, tile=2.4):
    """A ladder standing up from `foot`, 0.45 m wide along `across`: the band's u runs up it."""
    a, b = vadd(foot, vmul(across, -0.225)), vadd(foot, vmul(across, 0.225))
    v0, v1 = 1 - (2 + 200 / 256) / BANDS, 1 - (2 + 56 / 256) / BANDS
    n = hgt / tile
    m.add([a, b, vadd(b, (0, hgt, 0)), vadd(a, (0, hgt, 0))], [(0, 1, 2, 3)], uv=[[(0, v0), (0, v1), (n, v1), (n, v0)]])


def round_fence(m, c, r, y, n=10, hgt=1.0):
    """Rails round a round platform about (x, z) = c."""
    ps = [(c[0] + r * math.cos(a), y, c[1] + r * math.sin(a)) for a in ang(n)]
    for i in range(n):
        fence(m, ps[i], ps[(i + 1) % n], 0, 1.4, hgt)


def ring_fence(m, x0, x1, z0, z1, y, band=0, tile=2.0, hgt=1.1, skip=()):
    """Rails round a flat roof or ledge; `skip`: the sides left open, of 'aft', 'fore', 'port', 'starboard'."""
    sides = {"port": ((x0, y, z0), (x1, y, z0)), "fore": ((x1, y, z0), (x1, y, z1)), "starboard": ((x1, y, z1), (x0, y, z1)), "aft": ((x0, y, z1), (x0, y, z0))}
    for name, (p, q) in sides.items():
        if name not in skip:
            fence(m, p, q, band, tile, hgt)


def build_rails():
    clear(["rails"])
    R = decal_material("rails", rails_image(), 0.6)
    # seen from both sides
    R.use_backface_culling = False
    m = Mesh()
    m.use(R)
    # the island: round every ledge and roof, ladders from tier to tier and up the mast
    ring_fence(m, IX0 - 0.1, IX1 + 1.3, IZ0 - 0.9, IZ1 + 0.1, 10.25)
    ring_fence(m, IX0 + 1.1, IX1 + 1.7, IZ0 - 1.2, IZ1, 13.9, skip=("aft",))
    ring_fence(m, IX0 + 1.4, IX1 + 1.4, IZ0 - 0.8, IZ1 - 0.1, 17.7)
    ring_fence(m, IX0 - 0.8, IX0 + 6.5, IZ0 - 3.0, IZ0 + 0.8, 17.5, skip=("starboard",))
    ring_fence(m, IX0 + 5.4, IX1 - 2.9, IZ0 + 2.0, IZ1 - 2.0, 20.4)
    ladder(m, (IX0 - 0.42, 0.2, IZ1 - 2.5), 10.1, (0, 0, 1))
    ladder(m, (IX0 + 0.15, 10.3, IZ1 - 4.0), 3.5, (0, 0, 1))
    ladder(m, (IX0 + 1.45, 13.95, IZ1 - 2.6), 3.6, (0, 0, 1))
    ladder(m, (IX0 + 4.85, 17.75, IZ1 - 4.5), 2.7, (0, 0, 1))
    ladder(m, (MAST[0] - 1.0, 20.5, MAST[1]), 14.4, (0, 0, 1))
    for y, r in ((25.2, 2.2), (30.2, 1.8), (35.2, 1.2)):
        round_fence(m, MAST, r, y)
    # the nets along the deck's edge: out from the catwalk's wall and a little up
    for sgn in (1, -1):
        for run in runs(sgn):
            if len(run) < 2 or run[-1][0] - run[0][0] < 2:
                continue
            a, b = offset(run, sgn * 1.45), offset(run, sgn * 2.95)
            for i in range(len(run) - 1):
                p, q = (a[i][0], -0.5, a[i][1]), (a[i + 1][0], -0.5, a[i + 1][1])
                fence(m, p, q, 1, 2.0, 0.35, (b[i][0] - a[i][0], 0, b[i][1] - a[i][1]))
    # … across the bow and the stern, where there is no catwalk
    for x, dx in ((BOW, 1.5), (0.0, -1.5)):
        fence(m, (x, -0.4, -edge(-1, x) + 0.5), (x, -0.4, edge(1, x) - 0.5), 1, 2.0, 0.35, (dx, 0, 0))
    # … round the two platforms at the port edge: where the landing signal officers stand, where the lens is
    for x, half, wide, y in ((24.2, 2.3, 1.7, -0.42), (112.0, 2.6, 2.2, -0.62)):
        z0, z1 = -(edge(-1, x) + 2 * wide), -(edge(-1, x) + 0.1)
        fence(m, (x - half, y, z0), (x + half, y, z0), 0, 1.3, 1.1)
        fence(m, (x - half, y, z0), (x - half, y, z1), 0, 1.3, 1.1)
        if x > 50:
            fence(m, (x + half, y, z0), (x + half, y, z1), 0, 1.3, 1.1)
    # … and round the platforms her guns stand on
    for sgn, x, half, z0, z1, y in SPONSONS:
        a, b = sgn * (z0 + 0.3), sgn * (z1 - 0.05)
        fence(m, (x - half, y, a), (x - half, y, b), 0, 1.3, 1.1)
        fence(m, (x - half, y, b), (x + half, y, b), 0, 1.3, 1.1)
        fence(m, (x + half, y, b), (x + half, y, a), 0, 1.3, 1.1)
    m.obj("rails", sharp=30, merge=0, recalc=False)


def build_bits():
    """Small things that are solid: the rafts in their canisters along the catwalks, pipes, lockers and lamps
    on the island."""
    clear(["hull.bits", "island.bits"])
    m = Mesh()
    m.use(mat("dome"))
    for sgn, xs in ((1, (50, 132, 164, 252, 288)), (-1, (42, 92, 142, 182, 244, 290))):
        for x in xs:
            for i in range(5):
                xc = x + i * 1.7
                z = sgn * (edge(sgn, xc) + 1.78)
                m.tube((xc - 0.62, -1.15, z), (xc + 0.62, -1.15, z), 0.3, 0.3, 8)
    m.use(mat("dark"))
    for sgn, xs in ((1, (50, 132, 164, 252, 288)), (-1, (42, 92, 142, 182, 244, 290))):
        for x in xs:
            z = sgn * (edge(sgn, x + 3.4) + 1.6)
            m.box((x + 3.4, -1.5, z), 4.3, 0.04, 0.2)
    m.obj("hull.bits", sharp=32)
    m = Mesh()
    m.use(mat("mast"))
    # trunks up the island's aft wall, a pair of lamps on the bridge's wings, a horn
    for dz in (1.6, 2.5, 3.4):
        m.tube((IX0 - 0.22, 0.6, IZ0 + dz), (IX0 - 0.05, 10.0, IZ0 + dz), 0.2, 0.2, 8)
    for z in (IZ0 - 0.9, IZ1 - 0.5):
        m.tube((IX1 + 1.0, 17.75, z), (IX1 + 1.0, 18.3, z), 0.08, 0.08, 6)
        m.tube((IX1 + 0.85, 18.45, z), (IX1 + 1.3, 18.45, z), 0.2, 0.24, 10)
    m.tube((IX1 - 3.0, 20.5, IZ0 + 2.6), (IX1 - 2.2, 20.7, IZ0 + 2.6), 0.12, 0.22, 8)
    m.use(mat("island"))
    # lockers and a hose reel's box at its foot, a shelter on the roof
    for x, w in ((IX0 + 6.2, 1.1), (IX0 + 12.4, 1.6), (IX0 + 19.0, 0.9)):
        m.box((x, 0.65, IZ0 - 0.35), w, 0.65, 0.35)
    m.use(mat("dome"))
    for x in (IX0 + 2.0, IX0 + 3.3, IX0 + 4.6):
        m.tube((x - 0.5, 10.55, IZ1 + 0.55), (x + 0.5, 10.55, IZ1 + 0.55), 0.28, 0.28, 8)
    m.obj("island.bits", sharp=32)
    # `join` puts what it joins on the model's origin: the island keeps its own
    isle = bpy.data.objects["island"]
    pivot = list(isle["pivot"])
    join("island")
    place(isle, pivot)
