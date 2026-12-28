"""The wings, the fins and the tailplanes: true sections, cut into what is fixed and what turns."""


FOLD, TIP = 4.4, 6.5
# where the leading-edge flap begins: outboard of the extension's corner
SLAT0 = 2.45


def wst(z, dog=0.0):
    """The wing's section z meters out: the leading edge runs back 0.51 m a meter, the trailing 0.16 forward."""
    le = 8.3 + (z - 1.55) * 0.51 - dog
    te = 13.45 - (z - 1.55) * 0.16
    return dict(le=(X(le), 2.38 - (z - 1.2) * 0.05, z), chord=te - le, t=max(0.032, 0.05 - 0.004 * (z - 1.2)), up=UP)


def build_wings():
    clear(["body.wing", "body.fin", "wing", "slat", "flap", "ail", "rud", "stab", "tip"])
    P = mat("paint", 0x69747D, 0.55, vcol=True)
    for sgn, side in SIDES:
        A, Bf, B = wst(1.2), wst(1.72), wst(FOLD - 0.015)
        S0 = wst(SLAT0)
        Co, D = wst(FOLD + 0.015, 0.14), wst(TIP, 0.14)

        # ---- the inner panel: its box, and what does not move at the root
        def inner(m):
            m.use(P)
            panel(m, [A, B], 0.16, 0.69)
            panel(m, [A, wst(SLAT0 - 0.012)], 0, 0.16)
            panel(m, [A, wst(1.72 - 0.012)], 0.69, 1, 6)
            # the fold's fairing over the hinge
            hp = (X(11.0), wst(FOLD)["le"][1] + 0.045, FOLD)
            m.spin(vadd(hp, (1.35, 0, 0)), (-1, 0, 0), [(0, 0.012), (0.12, 0.04), (2.55, 0.04), (2.7, 0.012)], 10)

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
        hp = (X(11.0), wst(FOLD)["le"][1] + 0.06, FOLD)

        def outer(m):
            m.use(P)
            panel(m, [Co, D], 0.16, 0.69)
            yt = D["le"][1]
            lamp = mat("lamp_green" if sgn > 0 else "lamp_red", 0x1F9A4F if sgn > 0 else 0xB5302A, 0.3, emit=1.5)
            if VARIANT == "G":
                # the receivers' pod on the tip, in place of the launcher: its two ends see through their caps
                c = (X(10.0), yt, TIP + 0.1)
                m.spin(c, (-1, 0, 0), [(0.36, 0.135), (2.7, 0.135)], 14, capA=False, capB=False)
                m.use(mat("radome", 0x6F6A5C, 0.6))
                m.spin(c, (-1, 0, 0), [(0, 0.002), (0.08, 0.07), (0.36, 0.135)], 14, capB=False)
                m.spin(c, (-1, 0, 0), [(2.7, 0.135), (3.0, 0.08), (3.12, 0.002)], 14, capA=False)
                m.use(lamp)
                m.box((X(10.9), yt, TIP + 0.236), 0.1, 0.03, 0.006)
                return
            # the launcher's rail at the tip: what it holds is hung on the hard point `tip`
            m.plate(
                [
                    (X(10.35), yt - 0.05, TIP - 0.01),
                    (X(13.0), yt - 0.05, TIP - 0.01),
                    (X(13.05), yt + 0.045, TIP - 0.01),
                    (X(10.6), yt + 0.045, TIP - 0.01),
                ],
                (0, 0, 0.1),
            )
            m.use(lamp)
            m.box((X(10.9), yt, TIP + 0.094), 0.1, 0.03, 0.006)

        w = sided("wing" + side, sgn, outer, hp, (-1, 0, 0))
        if VARIANT != "G":
            # the missile lies outboard of the rail, held from its side
            hard("tip" + side, PZ((X(11.3), D["le"][1], TIP + 0.095), sgn), w, -90 * sgn)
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
        lean = 20 * DEG
        out = (0, math.cos(lean), math.sin(lean))
        up = (0, -math.sin(lean), math.cos(lean))
        span = (4.86 - 2.42) / math.cos(lean)
        root = dict(le=(X(11.3), 2.42, 1.02), chord=3.55, t=0.045, up=up)
        tip = dict(le=vadd((X(13.62), 2.42, 1.02), vmul(out, span)), chord=1.25, t=0.04, up=up)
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
        R = dict(le=(X(14.7), 2.03, 1.05), chord=3.1, t=0.04, up=UP)
        T = dict(le=(X(16.95), 1.95, 3.4), chord=1.35, t=0.035, up=UP)
        sided("stab" + side, sgn, lambda m: (m.use(P), panel(m, [R, T], 0, 1, 12)), onchord(R, 0.55), (0, 0, 1))

    # the edges of what moves are chamfered: the ends of the flaps, the rudders' and the tailplanes' tips
    for ob in coll(COLL).objects:
        if kind_of(ob.name) in ("slat", "slat2", "flap", "ail", "rud", "stab"):
            bevel(ob)
