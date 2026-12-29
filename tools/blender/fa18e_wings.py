"""The wings, the fins and the tailplanes: true sections, cut into what is fixed and what turns."""


# the fold and the tip's rail, meters out; the outer panel's leading edge is a step (DOG) ahead of the inner one's
FOLD, TIP, DOG = 4.6, 6.47, 0.28
# where the leading-edge flap begins: outboard of the extension's corner; where the trailing flap does
SLAT0, FLAP0 = 2.15, 1.55
# the wing's edges on the middle line, and how far they run back a meter out (read off the three-view: the
# drawing's planform gives the real wing's area)
W_LE, W_SW, W_TE, W_TS = 8.03, 0.595, 13.71, -0.065
# the wing's height at the root, and its droop a meter out
W_Y, W_AN = 2.45, 0.022


def wing_le(z, dog=None):
    return W_LE + z * W_SW - ((DOG if z > FOLD else 0.0) if dog is None else dog)


def wing_te(z):
    return W_TE + z * W_TS


def wing_y(z):
    return W_Y - (z - 1.4) * W_AN


def wst(z, dog=0.0):
    """The wing's section z meters out."""
    le = wing_le(z, dog)
    return dict(le=(X(le), wing_y(z), z), chord=wing_te(z) - le, t=max(0.032, 0.05 - 0.004 * (z - 1.2)), up=UP)


# ---- the fin: its foot inside the body, leaning out 20 degrees; stations of its edges by height
FIN_Y0, FIN_Y1, FIN_Z0, FIN_LEAN = 2.47, 4.87, 1.14, 20


def fin_le(y):
    return 12.6 + (y - FIN_Y0) * 0.946


def fin_te(y):
    return 15.65 + (y - FIN_Y0) * 0.27


# ---- the tailplane: [meters out, the leading edge's station, the trailing edge's], its tip cut off aft
STAB = ((1.1, 14.25, 17.1), (3.1, 16.47, 18.28), (3.56, 16.98, 17.98))
STAB_Y = 1.99


def build_wings():
    clear(["body.wing", "body.fin", "wing", "slat", "flap", "ail", "rud", "stab", "tip"])
    P = mat("paint", 0x69747D, 0.55, vcol=True)
    for sgn, side in SIDES:
        A, Bf, B = wst(1.2), wst(FLAP0), wst(FOLD - 0.015)
        S0 = wst(SLAT0)
        Co, D = wst(FOLD + 0.015, DOG), wst(TIP, DOG)

        # ---- the inner panel: its box, and what does not move at the root
        def inner(m):
            m.use(P)
            panel(m, [A, B], 0.16, 0.69)
            panel(m, [A, wst(SLAT0 - 0.012)], 0, 0.16)
            panel(m, [A, wst(FLAP0 - 0.012)], 0.69, 1, 6)
            # the fold's fairing over the hinge
            hp = (X(12.0), wst(FOLD)["le"][1] + 0.045, FOLD)
            m.spin(vadd(hp, (1.1, 0, 0)), (-1, 0, 0), [(0, 0.012), (0.12, 0.04), (2.2, 0.04), (2.35, 0.012)], 10)

        sided("body.wing" + side, sgn, inner)

        sided(
            "slat" + side,
            sgn,
            lambda m: (m.use(P), panel(m, [S0, B], 0, 0.155)),
            onchord(S0, 0.17),
            vmul(hinge(S0, B, 0.17), -1),
        )
        sided(
            "flap" + side,
            sgn,
            lambda m: (m.use(P), panel(m, [Bf, B], 0.71, 1, 6, True)),
            onchord(Bf, 0.71),
            hinge(Bf, B, 0.71),
        )

        # ---- the outer panel folds up about a line along the fuselage
        hp = (X(12.0), wst(FOLD)["le"][1] + 0.06, FOLD)

        def outer(m):
            m.use(P)
            panel(m, [Co, D], 0.16, 0.69)
            yt = D["le"][1]
            lamp = mat("lamp_green" if sgn > 0 else "lamp_red", 0x1F9A4F if sgn > 0 else 0xB5302A, 0.3, emit=1.5)
            if VARIANT == "G":
                # the receivers' pod on the tip, in place of the launcher: its two ends see through their caps
                c = (X(10.3), yt, TIP + 0.1)
                m.spin(c, (-1, 0, 0), [(0.36, 0.135), (2.7, 0.135)], 14, capA=False, capB=False)
                m.use(mat("radome", 0x6F6A5C, 0.6))
                m.spin(c, (-1, 0, 0), [(0, 0.002), (0.08, 0.07), (0.36, 0.135)], 14, capB=False)
                m.spin(c, (-1, 0, 0), [(2.7, 0.135), (3.0, 0.08), (3.12, 0.002)], 14, capA=False)
                m.use(lamp)
                m.box((X(11.2), yt, TIP + 0.236), 0.1, 0.03, 0.006)
                return
            # the launcher's rail at the tip: what it holds is hung on the hard point `tip`
            m.plate(
                [
                    (X(10.5), yt - 0.05, TIP - 0.01),
                    (X(13.3), yt - 0.05, TIP - 0.01),
                    (X(13.35), yt + 0.045, TIP - 0.01),
                    (X(10.75), yt + 0.045, TIP - 0.01),
                ],
                (0, 0, 0.1),
            )
            m.use(lamp)
            m.box((X(11.2), yt, TIP + 0.094), 0.1, 0.03, 0.006)

        w = sided("wing" + side, sgn, outer, hp, (-1, 0, 0))
        if VARIANT != "G":
            # the missile lies outboard of the rail, held from its side
            hard("tip" + side, PZ((X(11.7), D["le"][1], TIP + 0.095), sgn), w, -90 * sgn)
        sided(
            "slat2" + side,
            sgn,
            lambda m: (m.use(P), panel(m, [Co, D], 0, 0.155)),
            onchord(Co, 0.17),
            vmul(hinge(Co, D, 0.17), -1),
            w,
        )
        sided(
            "ail" + side,
            sgn,
            lambda m: (m.use(P), panel(m, [Co, D], 0.71, 1, 6, True)),
            onchord(Co, 0.71),
            hinge(Co, D, 0.71),
            w,
        )

        # ---- the fin leans out 20°
        lean = FIN_LEAN * DEG
        out = (0, math.cos(lean), math.sin(lean))
        up = (0, -math.sin(lean), math.cos(lean))
        span = (FIN_Y1 - FIN_Y0) / math.cos(lean)
        root = dict(le=(X(fin_le(FIN_Y0)), FIN_Y0, FIN_Z0), chord=fin_te(FIN_Y0) - fin_le(FIN_Y0), t=0.045, up=up)
        tip = dict(le=vadd((X(fin_le(FIN_Y1)), FIN_Y0, FIN_Z0), vmul(out, span)), chord=fin_te(FIN_Y1) - fin_le(FIN_Y1), t=0.04, up=up)
        at = lambda f: between(root, tip, f)

        def fin(m):
            m.use(P)
            panel(m, [at(-0.06), at(1)], 0, 0.69)
            panel(m, [at(-0.06), at(0.04)], 0.69, 1, 5)
            panel(m, [at(0.71), at(1)], 0.69, 1, 5)
            # the tip's cap and the formation light
            m.use(mat("strip", 0xB9C08A, 0.4, emit=0.6))
            q = onchord(at(0.9), 0.4)
            m.plate(
                [vadd(vadd(q, p), vmul(up, -0.036)) for p in ((0.2, -0.3, 0), (-0.2, -0.3, 0), (-0.2, 0.05, 0), (0.2, 0.05, 0))],
                vmul(up, 0.072),
            )

        sided("body.fin" + side, sgn, fin)
        sided(
            "rud" + side,
            sgn,
            lambda m: (m.use(P), panel(m, [at(0.05), at(0.7)], 0.71, 1, 5, True)),
            onchord(at(0.05), 0.71),
            hinge(at(0.05), at(0.7), 0.71),
        )

        # ---- the tailplane: all of it turns
        R, M_, T = [dict(le=(X(a), STAB_Y, z), chord=b - a, t=t_, up=UP) for (z, a, b), t_ in zip(STAB, (0.04, 0.036, 0.034))]
        sided("stab" + side, sgn, lambda m: (m.use(P), panel(m, [R, M_, T], 0, 1, 12)), onchord(R, 0.55), (0, 0, 1))

    # the edges of what moves are chamfered: the ends of the flaps, the rudders' and the tailplanes' tips
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("slat", "slat2", "flap", "ail", "rud", "stab"):
            bevel(ob)
