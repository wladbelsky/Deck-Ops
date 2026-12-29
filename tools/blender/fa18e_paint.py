"""The F/A-18E's paint: one 2048 atlas for every painted skin, drawn here (lib.py has the atlas's three views
and the tools to draw with), and shadows kept in the corners' colors.

Drawn: the two grays, panel lines, patches of fresher paint, streaks and soot, the non-skid walkways, the
anti-glare panel, our own squadron's marks."""


def body_hw(s):
    w = F_hw(s)
    if s >= D_S0:
        w = max(w, D_hw(s))
    if LEX_S0 <= s <= 9.4:
        w = max(w, LEX_hw(s))
    if s >= N_S0:
        w = max(w, N_zc(s) + N_hw(s))
    return w


# our mark's places: on the wing (station, meters out) and on the nacelle's side (station, height); the station
# of the fin's chevrons
EMB, CHEV = (12.0, 5.5, 9.5, 1.78), 14.75
FRAMES = [0.9, 1.62, 2.3, 3.0, 3.55, 4.5, 5.6, 6.6, 7.4, 8.3, 9.2, 10.2, 11.3, 12.4, 13.45, 14.6, 15.6, 16.4]
RIBS = [1.9, 2.45, 3.0, 3.5, 4.05, FOLD, 5.2, 5.8, 6.2]


def draw_lines(ln):
    """The panel lines of the three views."""
    for tr in (t_top, t_bot):
        # the frames across the body, the seams along it
        for s in FRAMES:
            pl(ln, tr, [(s, 0), (s, body_hw(s) + 0.02)], 1.3 if s == 1.62 else 1.15, 1.0 if s == 1.62 else 0.85)
        for z, s0, s1 in ((0.28, 8.6, 16.4), (0.9, 9.2, 16.4)):
            pl(ln, tr, [(s0, z), (s1, z)], 1.1, 0.75)
        pl(ln, tr, [(s, 0.62 * LEX_hw(s)) for s in np.arange(4.9, 9.01, 0.2)], 1.1, 0.7)
        # the wing: spars along it, ribs across, the fold
        for u in (0.16, 0.42, 0.7):
            pl(ln, tr, [(wing_le(z) + (wing_te(z) - wing_le(z)) * u, z) for z in (FLAP0, FOLD - 0.01)], 1.1, 0.8)
            pl(ln, tr, [(wing_le(z) + (wing_te(z) - wing_le(z)) * u, z) for z in (FOLD + 0.01, TIP)], 1.1, 0.8)
        for z in RIBS:
            w = 1.6 if z == FOLD else 1.1
            pl(ln, tr, [(wing_le(z) + 0.04, z), (wing_te(z) - 0.04, z)], w, 0.95 if z == FOLD else 0.75)
        # the tailplane: its spars and ribs, the plate over its pivot
        (z0, a0, b0), (z1, a1, b1) = STAB[0], STAB[1]
        for u in (0.3, 0.62):
            pl(ln, tr, [(a0 + (b0 - a0) * u, z0 + 0.2), (a1 + (b1 - a1) * u, z1)], 1.1, 0.8)
        for f in (0.3, 0.62):
            z = z0 + (z1 - z0) * f
            pl(ln, tr, [(a0 + (a1 - a0) * f + 0.05, z), (b0 + (b1 - b0) * f - 0.05, z)], 1.1, 0.7)
    # the top's doors: the gun's bay, the spine's bays
    for s0, s1, z0, z1 in ((2.35, 3.2, 0.05, 0.3), (7.5, 8.2, 0.04, 0.26), (8.35, 9.1, 0.04, 0.26), (10.4, 11.2, 0.04, 0.26), (11.6, 12.3, 0.35, 0.85), (12.6, 13.3, 0.35, 0.85)):
        box(ln, t_top, s0, s1, z0, z1)
    for s0, s1, z0, z1 in ((10.0, 10.6, 2.0, 2.6), (11.1, 11.9, 2.9, 3.5), (10.9, 11.5, 3.7, 4.2), (11.8, 12.5, 1.9, 2.4)):
        box(ln, t_top, s0, s1, z0, z1, a=0.65)
        box(ln, t_bot, s0, s1, z0, z1, a=0.65)
    # the belly's: the engines' doors, the bays between
    for s0, s1, z0, z1 in ((12.1, 13.6, 0.3, 1.2), (13.8, 15.6, 0.25, 1.15), (6.6, 7.6, 0.05, 0.5), (7.9, 9.4, 0.05, 0.5), (2.4, 3.4, 0.04, 0.34)):
        box(ln, t_bot, s0, s1, z0, z1)
    # the side: frames, the seams along the nose and the nacelle, the doors, the fin
    for s in FRAMES:
        # down to the nacelles' underside where there is one, and not up into the fin, which shares this view
        lo = min(F_bot(s), N_yc(s) - N_hh(s)) if s > 9.6 else F_bot(s)
        pl(ln, t_side, [(s, lo - 0.05), (s, (F_top(s) if s < 12.3 else 2.5) + 0.02)], 1.3 if s == 1.62 else 1.15, 0.85)
    pl(ln, t_side, [(s, F_wl(s) - 0.02) for s in np.arange(1.62, 8.21, 0.3)], 1.1, 0.7)
    pl(ln, t_side, [(s, N_yc(s) + 0.05) for s in np.arange(8.6, END, 0.4)], 1.1, 0.7)
    pl(ln, t_side, [(s, N_yc(s) - 0.33) for s in np.arange(10.2, END, 0.4)], 1.1, 0.6)
    for s0, s1, y0, y1 in ((2.4, 3.35, 1.85, 2.33), (3.6, 4.4, 1.8, 2.28), (5.7, 6.5, 1.7, 2.2), (9.6, 10.4, 1.5, 2.0), (11.9, 13.3, 1.4, 2.0), (13.6, 15.4, 1.55, 2.1)):
        box(ln, t_side, s0, s1, y0, y1)
    for u in (0.12, 0.4):
        pl(ln, t_side, [(fin_le(y) + (fin_te(y) - fin_le(y)) * u, y) for y in (2.6, 4.84)], 1.1, 0.8)
    for y in (3.0, 3.6, 4.2):
        pl(ln, t_side, [(fin_le(y) + 0.05, y), (fin_te(y) - 0.03, y)], 1.1, 0.7)


def build_paint():
    rng = np.random.default_rng(18)
    H = W = TEX
    rows = np.arange(H, dtype=np.float32)[:, None]
    S_ = (np.arange(W, dtype=np.float32) / KX)[None, :]
    top, bot, side = rows < ROW_BOT - 3, (rows >= ROW_BOT - 3) & (rows < ROW_SIDE - 3), rows >= ROW_SIDE - 3
    Zt = np.where(top, rows / KX, (rows - ROW_BOT) / KX)
    Ys = Y_TOP - (rows - ROW_SIDE) / KY
    up, lo = srgb(0x69747D), srgb(0x8C979E)

    # ---- the two grays: the top, the bottom; on the side the line between them runs under the extensions
    t = np.where(top, 1.0, np.where(bot, 0.0, sm(2.0, 2.3, Ys))) * np.ones((H, W), np.float32)
    col = lo[None, None, :] + (up - lo)[None, None, :] * t[..., None]
    rough = np.full((H, W), 0.56, np.float32)
    rad = (S_ < 1.62) * np.ones((H, W), np.float32)
    col += (srgb(0x7A8085) - col) * (0.7 * rad)[..., None]
    rough += 0.08 * rad

    # ---- wear: mottling, streaks along the air, patches of fresher paint, grime in the lines, soot aft
    tone = 1 + 0.07 * (noise(rng, 170, 170) - 0.5) + 0.05 * (noise(rng, 36, 36) - 0.5) + 0.07 * (noise(rng, 320, 9) - 0.5)
    for _ in range(90):
        x, y = rng.integers(0, W - 80), rng.integers(0, H - 50)
        w, h = rng.integers(18, 90), rng.integers(10, 44)
        tone[y : y + h, x : x + w] *= 1 + rng.uniform(-0.055, 0.055)
    ln = np.zeros((H, W), np.float32)
    draw_lines(ln)
    grime = np.clip(blur(ln, 4) * 2.2, 0, 1) * (0.4 + 0.6 * noise(rng, 60, 20))
    aft = sm(15.1, 16.6, S_) * np.where(side, sm(2.7, 2.3, Ys), sm(1.7, 1.3, Zt))
    # streaks down the belly behind the wells and the engines' doors
    drip = bot * sm(10, 12.5, S_) * sm(1.5, 1.1, Zt) * np.clip(noise(rng, 400, 5) * 1.8 - 0.75, 0, 1)
    # the gun's gases over the nose
    gun = top * sm(1.45, 1.7, S_) * sm(3.6, 2.2, S_) * sm(0.22, 0.02, Zt) * (0.5 + 0.5 * noise(rng, 90, 6))
    # all of that is the wear, a picture of its own: the livery under it stays the paint alone
    tone *= (1 - 0.16 * grime) * (1 - 0.42 * aft) * (1 - 0.3 * drip) * (1 - 0.3 * gun)
    rough += 0.2 * aft + 0.1 * grime + 0.12 * (noise(rng, 50, 50) - 0.5)
    sk = [col, rough, ln, rng, None, tone]

    def mark(tr, pts, color, a=1.0, r=None):
        skin_mark(sk, tr, pts, color, a, r)

    # ---- the anti-glare panel ahead of the windscreen, the non-skid walkways on the extensions
    mark(t_top, [(1.9, 0), (1.9, 0.15), (2.7, 0.27), (3.35, 0.3), (3.35, 0)], 0x30353A, 0.95, 0.8)
    walk = [(s, 0.66) for s in np.arange(5.2, 9.01, 0.2)]
    walk += [(s, min(1.7, LEX_hw(s) - 0.15)) for s in np.arange(9.0, 5.19, -0.2)]
    mark(t_top, walk, 0x4E565D, 0.9, 0.95)
    # ---- our own marks, low in contrast: a ring with a diamond on the wings and the nacelles, the fin's band
    #      and chevrons
    def emblem(tr, s, a, r, color):
        skin_emblem(sk, tr, s, a, r, color)

    emblem(t_top, EMB[0], EMB[1], 0.42, 0x4C555D)
    emblem(t_bot, EMB[0], EMB[1], 0.42, 0x6F797F)
    emblem(t_side, EMB[2], EMB[3], 0.28, 0x6F797F)
    band = [(fin_le(4.48) - 0.06, 4.48), (fin_te(4.48) + 0.06, 4.48), (fin_te(4.7) + 0.06, 4.7), (fin_le(4.7) - 0.06, 4.7)]
    mark(t_side, band, 0x2F343A, 0.95)
    chev = [[(CHEV - 0.45, y), (CHEV, y + 0.3), (CHEV + 0.45, y), (CHEV + 0.45, y - 0.14), (CHEV, y + 0.16), (CHEV - 0.45, y - 0.14)] for y in (3.72, 3.42)]
    for c in chev:
        mark(t_side, c, 0x2F343A, 0.92)
    # ---- the red ones: keep clear of the intake, the seat's warning under the canopy
    mark(t_side, [(7.6, 2.02), (8.17, 1.8), (7.6, 1.58), (7.75, 1.8)], 0x9C3A33, 0.9)
    mark(t_side, [(4.9, 2.82), (5.16, 2.82), (5.03, 2.62)], 0x9C3A33, 0.9)
    if TWO:
        mark(t_side, [(6.32, 2.98), (6.58, 2.98), (6.45, 2.78)], 0x9C3A33, 0.9)

    # ---- another skin, to show how one is made: the air wing commander's aircraft — dark fins and spine,
    #      the band and the chevrons in yellow. Only the livery differs; the wear and the lines stay
    cag = [col.copy(), rough.copy()]
    NAVY, GOLD = 0x1B2A45, 0xD6A51E
    skin_mark(cag, t_side, [(fin_le(2.95) - 0.08, 2.95), (fin_le(4.95) - 0.08, 4.95), (fin_te(4.95) + 0.08, 4.95), (fin_te(2.95) + 0.08, 2.95)], NAVY)
    skin_mark(cag, t_top, [(5.9, 0), (6.4, 0.3), (14.2, 0.3), (14.6, 0)], NAVY)
    skin_mark(cag, t_side, band, GOLD)
    for c in chev:
        skin_mark(cag, t_side, c, GOLD)
    skin_emblem(cag, t_top, EMB[0], EMB[1], 0.42, NAVY)
    skin_emblem(cag, t_side, EMB[2], EMB[3], 0.28, NAVY)

    # ---- the lines go into the wear, the roughness and the relief
    return skin_end(sk, {"cag": cag[0]})
