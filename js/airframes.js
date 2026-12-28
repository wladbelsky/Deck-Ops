'use strict';
/* ===== The aircraft as models =====
   `MODELS.fa18e()` → what MESH.close gives: parts with their triangles, and `poses` — how far each kind of part is
   turned (degrees) when the aircraft is parked, ready to launch, or flying.
   Model space: x forward, y up, z to starboard, meters; the middle of its length at x = 0 (as TYPES has it), the
   wheels on y = 0. Stations are written as `s`, meters aft of the nose. Pure. */
const MODELS = (() => {
  const { add, sub, mul, unit, mix } = MESH.v,
    C = MESH.curve;

  /* colors, sRGB */
  const UPPER = MESH.hex(0x69747d),
    LOWER = MESH.hex(0x8c979e),
    RADOME = MESH.hex(0x7a8085),
    WALK = MESH.hex(0x4b5258),
    TUB = MESH.hex(0x202326),
    WHITE = 0xd9dad6,
    DARK = 0x1d1f21,
    STEEL = 0x8b8e90,
    BURNED = 0x4a443e,
    STRIP = 0xb9c08a;
  const sm = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  function fa18e() {
    const L = TYPES.fa18e.len,
      X = s => L / 2 - s;
    MESH.open();

    /* ---- the paint: two grays, the radome, the cockpit's tub, the walkways, soot round the nozzles ---- */
    const paint = (p, n) => {
      const s = L / 2 - p[0],
        az = Math.abs(p[2]);
      if (s > 3.75 && s < 6.95 && az < 0.47 && p[1] > 2.42 && n[1] > 0.25) return TUB;
      let c = mix(LOWER, UPPER, sm(-0.45, -0.05, n[1] + (p[1] - 1.7) * 0.25));
      if (s < 2.25) c = mix(c, RADOME, 0.7);
      if (s > 5.0 && s < 8.6 && az > 0.85 && az < 2.15 && n[1] > 0.85 && p[1] > 2.25 && p[1] < 2.6) c = WALK;
      if (s > 15.6 && az < 1.3) c = mix(c, MESH.hex(0x3c3d3d), 0.55 * sm(15.6, 17, s));
      return c;
    };

    /* ================= the fuselage ================= */
    MESH.begin('body');
    const F = {
      top: C([
        [0, 1.72],
        [0.15, 1.82],
        [0.8, 2.02],
        [1.8, 2.24],
        [2.8, 2.42],
        [3.6, 2.52],
        [4.6, 2.58],
        [5.6, 2.63],
        [6.4, 2.78],
        [7.0, 2.98],
        [7.8, 3.03],
        [9.0, 2.97],
        [11, 2.86],
        [13, 2.72],
        [15, 2.56],
        [16.3, 2.42],
        [17.0, 2.26],
      ]),
      bot: C([
        [0, 1.72],
        [0.15, 1.63],
        [0.8, 1.5],
        [1.8, 1.36],
        [2.8, 1.24],
        [3.6, 1.16],
        [4.6, 1.1],
        [5.6, 1.05],
        [7.0, 1.02],
        [11, 1.03],
        [13, 1.1],
        [15, 1.32],
        [16.3, 1.62],
        [17.0, 1.9],
      ]),
      wl: C([
        [0, 1.72],
        [0.8, 1.75],
        [2.8, 1.84],
        [4.6, 1.91],
        [7.0, 2.05],
        [9.0, 2.15],
        [13, 2.2],
        [17.0, 2.08],
      ]),
      hw: C([
        [0, 0.002],
        [0.15, 0.095],
        [0.8, 0.26],
        [1.8, 0.44],
        [2.8, 0.56],
        [3.6, 0.64],
        [4.6, 0.72],
        [5.6, 0.78],
        [7.0, 0.8],
        [11, 0.78],
        [13, 0.7],
        [15, 0.5],
        [16.3, 0.3],
        [17.0, 0.1],
      ]),
      eu: C([
        [0, 2],
        [2.6, 2],
        [3.8, 3.4],
        [7.0, 3.4],
        [8.5, 2.3],
        [17, 2.2],
      ]),
      ed: C([
        [0, 2],
        [2.5, 2.1],
        [4.5, 2.7],
        [17, 2.6],
      ]),
    };
    const fus = s =>
      MESH.section(X(s), F.wl(s), 0, F.hw(s), F.top(s) - F.wl(s), F.wl(s) - F.bot(s), F.eu(s), F.ed(s), 36);
    {
      const ss = [0, 0.04, 0.1, 0.2, 0.35, 0.55, 0.8];
      for (let s = 1.1; s < 16.95; s += 0.3) ss.push(s);
      ss.push(17.0);
      MESH.loft(ss.map(fus));
    }
    /* the deck between the spine, the engines and the wings */
    {
      const hw = C([
          [7.0, 0.9],
          [7.5, 1.6],
          [8.2, 1.74],
          [11, 1.72],
          [13.5, 1.6],
          [15, 1.42],
          [16.5, 1.12],
        ]),
        ss = [];
      for (let s = 7.0; s <= 16.51; s += 0.5) ss.push(s);
      MESH.loft(ss.map(s => MESH.section(X(s), 2.26, 0, hw(s), 0.22, 0.3, 4.5, 4.5, 32)));
    }
    /* the engines' nacelles, from the intakes to the nozzles */
    const N = {
      zc: C([
        [7.4, 1.22],
        [8.4, 1.16],
        [10, 1.1],
        [12, 1.0],
        [14, 0.85],
        [15.5, 0.7],
        [16.9, 0.62],
      ]),
      yc: C([
        [7.4, 1.47],
        [8.4, 1.5],
        [10, 1.6],
        [12, 1.7],
        [14, 1.8],
        [15.5, 1.86],
        [16.9, 1.9],
      ]),
      hw: C([
        [7.4, 0.5],
        [8.4, 0.54],
        [10, 0.6],
        [12, 0.62],
        [14, 0.6],
        [15.5, 0.56],
        [16.9, 0.5],
      ]),
      hh: C([
        [7.4, 0.5],
        [8.4, 0.52],
        [10, 0.58],
        [12, 0.62],
        [14, 0.6],
        [15.5, 0.56],
        [16.9, 0.5],
      ]),
      e: C([
        [7.4, 7],
        [8.6, 6],
        [10, 4.5],
        [12, 3.4],
        [14, 2.7],
        [15.5, 2.2],
        [16.9, 2],
      ]),
      /* the lip is raked: its lower and outer edges lie further aft */
      rake: C([
        [7.4, 0.42],
        [8.2, 0.2],
        [9.0, 0],
      ]),
    };
    const nac = (s, k = 1) => {
      const top = N.yc(s) + N.hh(s),
        zin = N.zc(s) - N.hw(s),
        r = N.rake(s);
      return MESH.section(X(s), N.yc(s), N.zc(s), N.hw(s) * k, N.hh(s) * k, N.hh(s) * k, N.e(s), N.e(s), 28).map(p => [
        p[0] - r * (top - p[1]) - r * 0.5 * (p[2] - zin),
        p[1],
        p[2],
      ]);
    };
    MESH.both(() => {
      const ss = [];
      for (let s = 7.4; s < 16.85; s += 0.35) ss.push(s);
      ss.push(16.9);
      MESH.use('paint');
      MESH.loft([nac(7.43, 0.93)].concat(ss.map(s => nac(s))), { capA: false });
      /* the duct: white inside, dark at its end */
      MESH.use('gloss', 0xc4c7c6);
      MESH.loft([nac(9.6, 0.8), nac(8.4, 0.9), nac(7.43, 0.93)], { capA: false, capB: false, inside: true });
      MESH.use('dark', 0x0c0d0e);
      MESH.loft([nac(9.62, 0.8), nac(9.6, 0.8)], { capB: false });
      /* the nozzle: a ring of petals narrowing aft, dark within */
      const c = [X(16.88), 1.9, 0.62];
      MESH.use('metal', BURNED);
      MESH.spin(
        c,
        [-1, 0, 0],
        [
          [0, 0.5],
          [0.12, 0.505],
          [0.2, 0.49],
          [0.78, 0.37],
          [0.79, 0.345],
          [0.3, 0.4],
          [0.1, 0.4],
        ],
        30,
        { capA: false, capB: false }
      );
      MESH.use('dark', 0x0a0a0a);
      MESH.spin(
        add(c, [-0.1, 0, 0]),
        [-1, 0, 0],
        [
          [0, 0.4],
          [0.02, 0.4],
        ],
        30
      );
    });

    /* ---- the leading-edge extensions: thin plates from beside the cockpit to the wing ---- */
    MESH.both(() => {
      const edge = C([
          [4.45, 0.6],
          [4.9, 0.92],
          [5.5, 1.2],
          [6.3, 1.5],
          [7.2, 1.82],
          [7.9, 2.04],
          [8.5, 2.22],
          [9.2, 2.5],
        ]),
        rings = [];
      for (let s = 4.45; s <= 9.21; s += 0.25) {
        const z1 = edge(s),
          y = 2.33 + 0.05 * sm(4.45, 9.2, s),
          top = [],
          bot = [];
        for (let i = 0; i <= 6; i++) {
          const t = i / 6,
            z = 0.45 + (z1 - 0.45) * t,
            h = 0.004 + 0.085 * (1 - t) ** 0.8;
          top.push([X(s), y + h, z]);
          bot.push([X(s), y - h * 0.8, z]);
        }
        rings.push(top.concat(bot.reverse()));
      }
      MESH.use('paint');
      MESH.loft(rings);
    });

    /* ---- the spine's and the belly's small things ---- */
    MESH.use('paint');
    /* blade aerials */
    for (const [s, y, up] of [
      [8.3, 3.0, 1],
      [10.2, 2.88, 1],
      [6.3, 1.06, -1],
    ]) {
      MESH.plate(
        [
          [X(s), y - 0.03 * up, -0.012],
          [X(s + 0.42), y - 0.03 * up, -0.012],
          [X(s + 0.4), y + 0.3 * up, -0.012],
          [X(s + 0.22), y + 0.3 * up, -0.012],
        ],
        [0, 0, 0.024]
      );
    }
    /* the gun's port on the nose, the probes at its sides */
    MESH.use('dark', DARK);
    MESH.spin(
      [X(1.55), 2.19, 0],
      [-1, 0.22, 0],
      [
        [0, 0.001],
        [0.05, 0.045],
        [0.5, 0.05],
        [0.75, 0.001],
      ],
      10
    );
    MESH.both(() => {
      MESH.use('metal', STEEL);
      MESH.tube([X(2.0), 1.72, 0.47], [X(1.62), 1.7, 0.5], 0.012, 0.006, 6);
      MESH.tube([X(2.05), 1.72, 0.46], [X(2.0), 1.72, 0.47], 0.02, 0.012, 6);
      /* the strip lights: the nose, the fuselage behind the wing */
      MESH.use('light', STRIP);
      MESH.box([X(3.15), 1.98, 0.6], 0.34, 0.035, 0.012);
      MESH.box([X(14.4), 2.2, 1.5], 0.4, 0.035, 0.02);
    });

    /* ================= the cockpit ================= */
    const CAN = {
      sill: C([
        [3.5, 2.44],
        [4.6, 2.47],
        [5.6, 2.51],
        [6.4, 2.66],
        [7.15, 2.92],
      ]),
      hw: C([
        [3.5, 0.03],
        [3.9, 0.34],
        [4.6, 0.45],
        [5.4, 0.48],
        [6.1, 0.45],
        [6.7, 0.34],
        [7.15, 0.08],
      ]),
      h: C([
        [3.5, 0.03],
        [3.9, 0.36],
        [4.6, 0.7],
        [5.3, 0.86],
        [6.0, 0.76],
        [6.7, 0.42],
        [7.15, 0.08],
      ]),
    };
    const can = (s, k = 1) => MESH.section(X(s), CAN.sill(s), 0, CAN.hw(s) * k, CAN.h(s) * k, 0.03, 2.3, 2.3, 24);
    /* the seat, the coaming and the sight — under the glass, fixed */
    MESH.use('dark', 0x2a2d2f);
    MESH.box([X(6.02), 2.72, 0], 0.09, 0.4, 0.2);
    MESH.box([X(5.75), 2.42, 0], 0.26, 0.1, 0.22);
    MESH.box([X(6.0), 3.08, 0], 0.07, 0.1, 0.13);
    MESH.box([X(4.5), 2.62, 0], 0.28, 0.14, 0.36);
    MESH.use('glass', 0x9fb3b0);
    MESH.plate(
      [
        [X(4.32), 2.78, -0.1],
        [X(4.32), 2.78, 0.1],
        [X(4.4), 2.98, 0.1],
        [X(4.4), 2.98, -0.1],
      ],
      [0.012, 0, 0]
    );
    /* the pilot: a part of its own, shown when somebody sits in it */
    MESH.begin('pilot');
    MESH.use('dark', 0x5d6652);
    MESH.box([X(5.72), 2.68, 0], 0.13, 0.22, 0.21);
    MESH.use('gloss', 0xc9cbc8);
    MESH.ball([X(5.66), 3.03, 0], 0.135, 0.14, 0.125);
    MESH.use('dark', 0x16181a);
    MESH.ball([X(5.57), 3.0, 0], 0.07, 0.085, 0.1);
    /* the windscreen: fixed */
    MESH.begin('body2');
    const wsEnd = 4.5,
      glass = (a, b, part) => {
        const ss = [];
        for (let s = a; s < b - 0.01; s += 0.15) ss.push(s);
        ss.push(b);
        MESH.use('glass', 0x8fa19d);
        MESH.loft(
          ss.map(s => can(s)),
          { capA: part !== 'front', capB: part === 'front' }
        );
      },
      band = (a, b) => {
        MESH.use('paint');
        MESH.loft([can(a, 1.0), can(a, 1.022), can(b, 1.022), can(b, 1.0)], { capA: false, capB: false });
      };
    glass(3.5, wsEnd, 'front');
    band(wsEnd - 0.05, wsEnd + 0.01);
    band(3.5, 3.62);
    /* the canopy: hinged at its rear */
    MESH.begin('canopy', { pivot: [X(7.1), 2.95, 0], axis: [0, 0, 1] });
    glass(wsEnd + 0.02, 7.15, 'rear');
    band(wsEnd + 0.02, wsEnd + 0.1);
    band(6.75, 7.15);
    MESH.both(() => {
      MESH.use('paint');
      const ss = [];
      for (let s = wsEnd + 0.02; s <= 6.8; s += 0.3) ss.push(s);
      MESH.loft(
        ss.map(s => {
          const y = CAN.sill(s),
            z = CAN.hw(s);
          return [
            [X(s), y - 0.03, z - 0.02],
            [X(s), y + 0.05, z - 0.03],
            [X(s), y + 0.05, z + 0.012],
            [X(s), y - 0.03, z + 0.02],
          ];
        })
      );
    });

    /* ================= the wings ================= */
    const UP = [0, 1, 0],
      /* stations by z: the leading edge runs back 0.51 m a meter out, the trailing edge forward 0.16 */
      wst = (z, dog = 0) => {
        const le = 8.3 + (z - 1.55) * 0.51 - dog,
          te = 13.45 - (z - 1.55) * 0.16;
        return { le: [X(le), 2.38 - (z - 1.2) * 0.05, z], chord: te - le, t: 0.05 - 0.004 * (z - 1.2), up: UP };
      },
      FOLD = 4.4,
      TIP = 6.5,
      hinge = (A, B, u) => unit(sub(MESH.onChord(B, u), MESH.onChord(A, u))),
      /* an axis as it is on this side: the same angle then turns both sides alike */
      AX = (a, s) => [a[0] * s, a[1] * s, a[2]];
    MESH.both((s, side) => {
      const A = wst(1.2),
        Bf = wst(1.72),
        B = wst(FOLD - 0.015),
        Co = wst(FOLD + 0.015, 0.14),
        D = wst(TIP, 0.14);
      /* the inner panel: its box, and what does not move at the root */
      MESH.begin('body3' + side);
      MESH.use('paint');
      MESH.wing([A, B], 0.16, 0.69, 8);
      MESH.wing([A, wst(1.7)], 0, 0.16, 8);
      MESH.wing([A, Bf], 0.69, 1, 6);
      /* pylons under it */
      for (const [z, s0, s1] of [
        [2.45, 9.5, 12.1],
        [3.5, 10.0, 12.3],
      ]) {
        const y = 2.38 - (z - 1.2) * 0.05 - 0.05;
        MESH.plate(
          [
            [X(s0), y, z - 0.045],
            [X(s1), y, z - 0.045],
            [X(s1 + 0.05), y - 0.26, z - 0.045],
            [X(s0 + 0.5), y - 0.3, z - 0.045],
          ],
          [0, 0, 0.09]
        );
      }
      /* the leading-edge flap, the trailing-edge flap */
      MESH.begin('slat' + side, {
        pivot: MESH.P(MESH.onChord(wst(1.72), 0.17)),
        axis: AX(hinge(wst(1.72), B, 0.17), s),
      });
      MESH.wing([wst(1.72), B], 0, 0.155, 8);
      MESH.begin('flap' + side, { pivot: MESH.P(MESH.onChord(Bf, 0.71)), axis: AX(hinge(Bf, B, 0.71), s) });
      MESH.wing([wst(1.74), B], 0.7, 1, 6);
      /* the outer panel folds up about a line along the fuselage */
      const hp = [X(11), wst(FOLD).le[1] + 0.06, FOLD];
      MESH.begin('wing' + side, { pivot: MESH.P(hp), axis: AX([-1, 0, 0], s) });
      MESH.wing([Co, D], 0.16, 0.69, 8);
      /* the launcher's rail at the tip, and the missile on it */
      const yt = D.le[1];
      MESH.box([X(11.75), yt, TIP + 0.05], 1.25, 0.045, 0.05);
      MESH.use('light', s > 0 ? 0x1f9a4f : 0xb5302a);
      MESH.box([X(10.75), yt, TIP + 0.105], 0.1, 0.03, 0.012);
      const mz = TIP + 0.16;
      MESH.use('gloss', 0xb4b8b9);
      MESH.spin(
        [X(9.85), yt, mz],
        [-1, 0, 0],
        [
          [0, 0.001],
          [0.05, 0.04],
          [0.16, 0.0635],
          [2.95, 0.0635],
          [3.0, 0.05],
        ],
        12
      );
      MESH.use('dark', 0x101112);
      MESH.ball([X(9.9), yt, mz], 0.06, 0.05, 0.05, 8);
      MESH.use('gloss', 0xa9adae);
      for (let k = 0; k < 4; k++) {
        const a = (k + 0.5) * (Math.PI / 2),
          d = [0, Math.cos(a), Math.sin(a)],
          t = [0, -Math.sin(a) * 0.006, Math.cos(a) * 0.006],
          fin = (s0, s1, s2, r) =>
            MESH.plate(
              [
                add([X(s0), yt, mz], mul(d, 0.06)),
                add([X(s1), yt, mz], mul(d, 0.06)),
                add([X(s1), yt, mz], mul(d, r)),
                add([X(s2), yt, mz], mul(d, r)),
              ].map(p => sub(p, t)),
              mul(t, 2)
            );
        fin(12.25, 12.82, 12.6, 0.22);
        fin(10.2, 10.42, 10.36, 0.14);
      }
      MESH.use('paint');
      MESH.begin('slat2' + side, {
        parent: 'wing' + side,
        pivot: MESH.P(MESH.onChord(Co, 0.17)),
        axis: AX(hinge(Co, D, 0.17), s),
      });
      MESH.wing([Co, D], 0, 0.155, 8);
      MESH.begin('ail' + side, {
        parent: 'wing' + side,
        pivot: MESH.P(MESH.onChord(Co, 0.71)),
        axis: AX(hinge(Co, D, 0.71), s),
      });
      MESH.wing([Co, D], 0.7, 1, 6);
    });

    /* ================= the tail ================= */
    MESH.both((s, side) => {
      /* the fins lean out 20° */
      const lean = 20 * DEG,
        out = [0, Math.cos(lean), Math.sin(lean)],
        up = [0, -Math.sin(lean), Math.cos(lean)],
        span = (4.86 - 2.42) / Math.cos(lean),
        root = { le: [X(11.3), 2.42, 1.02], chord: 3.55, t: 0.045, up },
        tip = { le: add([X(13.62), 2.42, 1.02], mul(out, span)), chord: 1.25, t: 0.04, up },
        at = t => MESH.between(root, tip, t);
      MESH.begin('body4' + side);
      MESH.use('paint');
      MESH.wing([at(-0.06), at(1)], 0, 0.69, 8);
      MESH.wing([at(-0.06), at(0.04)], 0.69, 1, 5);
      MESH.wing([at(0.71), at(1)], 0.69, 1, 5);
      MESH.use('light', STRIP);
      {
        const q = MESH.onChord(at(0.9), 0.4);
        MESH.plate(
          [add(q, [0.2, -0.3, 0]), add(q, [-0.2, -0.3, 0]), add(q, [-0.2, 0.05, 0]), add(q, [0.2, 0.05, 0])].map(p =>
            add(p, mul(up, -0.035))
          ),
          mul(up, 0.07)
        );
      }
      MESH.begin('rud' + side, {
        pivot: MESH.P(MESH.onChord(at(0.05), 0.7)),
        axis: AX(hinge(at(0.05), at(0.7), 0.7), s),
      });
      MESH.use('paint');
      MESH.wing([at(0.05), at(0.7)], 0.7, 1, 5);
      /* the tailplane: all of it moves */
      const R = { le: [X(14.7), 2.03, 1.05], chord: 3.1, t: 0.04, up: UP },
        T = { le: [X(16.72), 1.95, 3.4], chord: 1.3, t: 0.035, up: UP };
      MESH.begin('stab' + side, { pivot: MESH.P(MESH.onChord(R, 0.55)), axis: AX([0, 0, 1], s) });
      MESH.wing([R, T], 0, 1, 10);
    });

    /* ================= the undercarriage ================= */
    const wheel = (c, r, w) => {
      MESH.use('rubber', 0x17181a);
      MESH.spin(
        [c[0], c[1], c[2] - w / 2],
        [0, 0, 1],
        [
          [0, r * 0.55],
          [0, r * 0.86],
          [w * 0.14, r * 0.97],
          [w * 0.3, r],
          [w * 0.7, r],
          [w * 0.86, r * 0.97],
          [w, r * 0.86],
          [w, r * 0.55],
        ],
        26,
        { capA: false, capB: false }
      );
      MESH.use('gloss', WHITE);
      MESH.spin(
        [c[0], c[1], c[2] - w / 2 - 0.004],
        [0, 0, 1],
        [
          [0, r * 0.2],
          [0.01, r * 0.57],
          [w * 0.25, r * 0.57],
          [w * 0.3, r * 0.3],
          [w * 0.7, r * 0.3],
          [w * 0.75, r * 0.57],
          [w - 0.002, r * 0.57],
          [w + 0.008, r * 0.2],
        ],
        18
      );
    };
    /* the nose leg */
    MESH.begin('noseGear');
    {
      const sx = 5.05,
        ax = [X(sx + 0.06), 0.28, 0];
      MESH.use('gloss', WHITE);
      MESH.tube([X(sx - 0.1), 1.2, 0], [X(sx), 0.62, 0], 0.075, 0.075, 12);
      MESH.use('metal', 0xb9bcbd);
      MESH.tube([X(sx), 0.66, 0], [X(sx + 0.04), 0.36, 0], 0.05, 0.05, 12);
      MESH.use('gloss', WHITE);
      MESH.tube([ax[0], ax[1], -0.23], [ax[0], ax[1], 0.23], 0.045, 0.045, 10);
      /* the drag brace aft, the torque links ahead */
      MESH.tube([X(sx - 0.02), 0.72, 0], [X(sx + 0.85), 1.12, 0], 0.035, 0.035, 8);
      MESH.tube([X(sx - 0.07), 0.9, 0], [X(sx - 0.22), 0.62, 0], 0.02, 0.02, 6);
      MESH.tube([X(sx - 0.22), 0.62, 0], [X(sx - 0.02), 0.4, 0], 0.02, 0.02, 6);
      /* the lights on the leg */
      MESH.use('light', 0xe9e6d8);
      MESH.ball([X(sx - 0.1), 0.98, 0], 0.03, 0.05, 0.05, 8);
      MESH.both(() => wheel([ax[0], ax[1], 0.17], 0.28, 0.15));
      /* the doors: one ahead, two at the sides */
      MESH.use('paint');
      MESH.both(() =>
        MESH.plate(
          [
            [X(4.75), 1.12, 0.3],
            [X(6.0), 1.07, 0.3],
            [X(5.95), 0.72, 0.36],
            [X(4.8), 0.76, 0.36],
          ],
          [0, 0, 0.015]
        )
      );
      MESH.plate(
        [
          [X(4.28), 1.13, -0.22],
          [X(4.28), 1.13, 0.22],
          [X(4.22), 0.74, 0.2],
          [X(4.22), 0.74, -0.2],
        ],
        [0.015, 0, 0]
      );
      /* the launch bar: lowered to the shuttle on the catapult */
      MESH.begin('bar', { parent: 'noseGear', pivot: [X(sx - 0.05), 0.5, 0], axis: [0, 0, -1] });
      MESH.use('metal', 0x9a9d9e);
      MESH.tube([X(sx - 0.05), 0.5, 0], [X(sx - 0.62), 0.42, 0], 0.03, 0.025, 8);
      MESH.box([X(sx - 0.66), 0.42, 0], 0.05, 0.03, 0.07);
    }
    /* the main legs: a trailing arm each */
    MESH.both((s, side) => {
      MESH.begin('gear' + side);
      const hub = [X(10.75), 0.39, 1.56],
        knee = [X(10.3), 0.72, 1.4],
        topp = [X(10.2), 1.25, 1.12];
      MESH.use('gloss', WHITE);
      MESH.tube(topp, knee, 0.085, 0.075, 12);
      MESH.tube(knee, [hub[0], hub[1], hub[2] - 0.16], 0.065, 0.055, 10);
      MESH.ball(knee, 0.095, 0.095, 0.095, 10);
      MESH.use('metal', 0xb9bcbd);
      /* the shock strut, and the side brace up into the well */
      MESH.tube([X(10.62), 0.52, 1.42], [X(10.45), 1.18, 1.2], 0.04, 0.04, 8);
      MESH.use('gloss', WHITE);
      MESH.tube(mix(topp, knee, 0.55), [X(10.25), 1.2, 0.72], 0.035, 0.035, 8);
      MESH.tube([hub[0], hub[1], hub[2] - 0.2], hub, 0.05, 0.05, 10);
      wheel([hub[0], hub[1], hub[2] + 0.02], 0.39, 0.26);
      MESH.use('paint');
      MESH.plate(
        [
          [X(9.75), 1.02, 1.74],
          [X(11.3), 1.02, 1.74],
          [X(11.2), 0.62, 1.86],
          [X(9.85), 0.62, 1.86],
        ],
        [0, 0, 0.015]
      );
    });
    /* the hook, between the engines */
    MESH.begin('hook', { pivot: [X(14.45), 1.33, 0], axis: [0, 0, 1] });
    MESH.use('gloss', 0xcfd0cc);
    MESH.tube([X(14.45), 1.33, 0], [X(16.95), 1.5, 0], 0.05, 0.04, 10);
    MESH.use('metal', 0x6d7072);
    MESH.box([X(17.05), 1.49, 0], 0.12, 0.05, 0.06);

    /* ================= what hangs under it ================= */
    MESH.begin('tank');
    MESH.use('paint');
    MESH.plate(
      [
        [X(9.4), 1.04, -0.05],
        [X(12.4), 1.04, -0.05],
        [X(12.3), 0.9, -0.05],
        [X(9.8), 0.9, -0.05],
      ],
      [0, 0, 0.1]
    );
    MESH.spin(
      [X(8.3), 0.6, 0],
      [-1, 0, 0],
      [
        [0, 0.001],
        [0.12, 0.09],
        [0.45, 0.2],
        [1.0, 0.31],
        [1.7, 0.365],
        [3.6, 0.365],
        [4.5, 0.31],
        [5.2, 0.17],
        [5.55, 0.03],
      ],
      24
    );

    const model = MESH.close(paint);
    /* degrees by the kind of part (its name without the side); what is not named stays at 0 */
    model.poses = {
      parked: { wing: 97, flap: 38, ail: 30, slat: 6, slat2: 6, stab: -9 },
      spread: { flap: 38, ail: 30, slat: 6, slat2: 6, stab: -9 },
      launch: { flap: 30, ail: 25, slat: 16, slat2: 16, stab: -14, rud: -30, bar: 22 },
      flight: { hook: 0 },
    };
    return model;
  }

  return { fa18e };
})();
