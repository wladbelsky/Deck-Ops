"""Painted steel and what is too thin to model, for every ship: plating with its seams, the dishing between
the frames, streaks and rust (`plating`, put together into a skin's pictures by `skin_images` and laid on a
part's faces by `skin_uv`); rails, nets and ladders as flat faces with a see-through picture (`rails_image`,
`fence`, `ladder`, `round_fence`, `ring_fence`).

Run after lib.py and before a ship's own files, in the same namespace."""

RUST = 0x6B4634


def lattice(seed, n=256):
    return np.random.default_rng(seed).random((n, n)).astype(np.float32)


def vn(u, v, tab):
    """Smooth noise 0…1 at the points (u, v), one cell a unit."""
    n = tab.shape[0]
    iu, iv = np.floor(u).astype(int), np.floor(v).astype(int)
    fu, fv = u - iu, v - iv
    fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
    a, b = tab[iv % n, iu % n], tab[iv % n, (iu + 1) % n]
    c, d = tab[(iv + 1) % n, iu % n], tab[(iv + 1) % n, (iu + 1) % n]
    return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv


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
    """Painted steel, w by h pixels at k px a meter from (x0, top) down: its color, its wear (1 is clean) and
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
    """A skin's pictures from pieces of plating: parts = [(column, row, (color, wear, height))…]."""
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
