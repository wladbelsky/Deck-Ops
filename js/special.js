'use strict';
/* The special liveries (stage 9.7.2): what one aircraft of a squadron wears, or all of them. js/home.js says which there are
   and what opens them; here they are painted, on a type's picture as js/paint.js has it (`FIN`), in flat colors under the
   model's own wear. They nod to display teams, to history and to flight games by their colors alone: names, crests and
   letters are ours.
   `SPECIAL.BASE[id]` → { tone, over: { pattern, tone } }: the color of all of it, and a camouflage on that;
   `SPECIAL.draw(id, x, F, B)` paints the rest on the canvas context x; F: the type's numbers, B: its shape (`BODY`);
   `SPECIAL.url(id, type)` → a small picture for the menu; `SPECIAL.SIDE[id]`: a color for one side only: where the picture is
   half seen through, the model has that color to starboard (the two sides share their picture) */
const SPECIAL = (() => {
  /* a type's shape in meters: the wing from station a to b, out from `root` to `tip`; the tailplane the same; `nose`: how
     long it is; `line`: the height of a stripe along the side; `end`: where that stops */
  const HORNET = { wing: [7.2, 13.9, 1.75, 6.8], tail: [14.2, 18.3, 1.4, 3.45], nose: 1.55, line: 2.2, end: 14 },
    BODY = {
      fa18e: HORNET,
      fa18f: HORNET,
      ea18g: HORNET,
      f35c: { wing: [5.5, 12.2, 2.1, 6.55], tail: [12.2, 15.7, 1.6, 3.6], nose: 1.35, line: 2, end: 12 },
      e2d: { wing: [5.4, 10.4, 1.5, 12.3], tail: [14.8, 17.7, 0.6, 4.1], nose: 1, line: 2.25, end: 15 },
      mh60s: { wing: null, tail: [13.6, 15.4, 0.4, 2.3], nose: 1.1, line: 1.75, end: 12.4 },
    };
  const RED = '#9c1c1a',
    BLUE = '#1c4a9b',
    YELLOW = '#dca514',
    WHITE = '#d3d7da',
    ORANGE = '#cf5a16';
  const BASE = {
    lone: { tone: 0x939ba1 },
    blue: { tone: 0x9aa2a8 },
    ribbon: { tone: 0xa4acb2 },
    yellow: { tone: 0xa09c8b, over: { pattern: 'splinter', tone: 0x7f7c6c } },
    ghost: { tone: 0x1f2125 },
    claws: { tone: 0x41474d },
    king: { tone: 0x393d43, over: { pattern: 'soft', tone: 0x282b30 } },
    airshow: { tone: 0x14275f },
    stars: { tone: 0xd3d7da },
    red: { tone: 0xa3201d },
    free: { tone: 0xd3d7da },
    black: { tone: 0x191a1d },
    skull: { tone: 0x8f979d },
    pacific: { tone: 0x263a56, over: { pattern: 'two', tone: 0xced3d5 } },
    bands: { tone: 0x868e94 },
    gull: { tone: 0xa5aaa6, over: { pattern: 'two', tone: 0xd6d9da } },
    test: { tone: 0xd6d9da },
    gold: { tone: 0x222428 },
  };
  const SIDE = { lone: 0x9c1c1a };

  const css = hex => '#' + hex.toString(16).padStart(6, '0');
  /* what a livery is painted with: pieces in meters. `both`: on the back and on the belly alike */
  function brush(x, F, B) {
    const kx = F.k[0],
      ky = F.k[1],
      poly = (list, at) => {
        x.beginPath();
        for (const [s, v] of list) x.lineTo(...at(s, v));
        x.closePath();
        x.fill();
      },
      top = (s, z) => [s * kx, z * kx],
      low = (s, z) => [s * kx, F.low + z * kx],
      side = (s, y) => [s * kx, F.row + (F.top - y) * ky];
    /* (each view is a strip of the picture: nothing may run over into the next) */
    const strip = (y, h, f) => {
      x.save();
      x.beginPath();
      x.rect(0, y, x.canvas.width, h);
      x.clip();
      f();
      x.restore();
    };
    const me = {
      ink(c) {
        x.fillStyle = c;
      },
      top: list => strip(0, F.low, () => poly(list, top)),
      under: list => strip(F.low, F.row - F.low, () => poly(list, low)),
      side: list => strip(F.row, x.canvas.height - F.row, () => poly(list, side)),
      both(list) {
        me.top(list);
        me.under(list);
      },
      /* across the wing from z0 to z1, as shares of what sticks out of the body */
      wing(a, b) {
        if (!B.wing) return;
        const [s0, s1, z0, z1] = B.wing,
          at = k => lerp(z0, z1 + 0.15, k);
        me.both(box(s0, s1, at(a), at(b)));
      },
      tail(a, b) {
        const [s0, s1, z0, z1] = B.tail,
          at = k => lerp(z0, z1 + 0.15, k);
        me.both(box(s0, s1, at(a), at(b)));
      },
      /* the fins from the share a of their height to b */
      fin(a, b) {
        const [p, q, r, o] = F.fin,
          at = k => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)],
          u = at(a),
          v = at(b);
        me.side([u, v, [r[0], v[1]], [o[0], u[1]]]);
      },
      /* a fin but for its edge: d m wide ahead, less where the fin is small */
      inner(d) {
        const [p, q, r, o] = F.fin,
          e = Math.min(d, (o[0] - p[0]) * 0.09);
        me.side([
          [p[0] + e, p[1]],
          [q[0] + e * 0.9, q[1] - e * 0.5],
          [r[0] - e * 0.4, r[1] - e * 0.5],
          [o[0] - e * 0.4, o[1]],
        ]);
      },
      nose(s) {
        me.both(box(-1, s, 0, 3));
        me.side(box(-1, s, -1, F.top));
      },
      spine(half, from, to) {
        me.top([
          [from, 0],
          [from + 1.2, half],
          [to - 0.6, half],
          [to, 0],
        ]);
      },
      /* a stripe along the side, a point at its fore end */
      stripe(y, wide, from, to) {
        me.side([
          [from, y],
          [from + 2.4, y + wide / 2],
          [to, y + wide / 2],
          [to, y - wide / 2],
          [from + 2.4, y - wide / 2],
        ]);
      },
      /* around the body, between two stations: over the back, the belly and the sides, not on the fins */
      ring(s0, s1) {
        const z = B.wing ? B.wing[2] + 0.1 : 1.3;
        me.both(box(s0, s1, 0, z));
        me.side(box(s0, s1, -1, F.fin[0][1] - 0.12));
      },
      /* a star of five points, r m, on the wing at the share k of it, or on the fin */
      star(k, r, onFin) {
        const p = [],
          [f0, f1, f2, f3] = F.fin,
          s = onFin
            ? (lerp(f0[0], f1[0], k) + lerp(f3[0], f2[0], k)) / 2
            : B.wing
              ? lerp(B.wing[0], B.wing[1], 0.52)
              : 0,
          v = onFin ? lerp(f0[1], f1[1], k) : B.wing ? lerp(B.wing[2], B.wing[3], k) : 0;
        if (!onFin && !B.wing) return;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU,
            q = i & 1 ? r * 0.4 : r;
          p.push([s - Math.cos(a) * q, v + Math.sin(a) * q]);
        }
        if (onFin) me.side(p);
        else me.both(p);
      },
      /* squares, black and white, n along and 2 across, from (s, v) on */
      checks(s, v, n, d, onSide) {
        for (let i = 0; i < n; i++)
          for (let j = 0; j < 2; j++) {
            me.ink((i + j) & 1 ? '#e2e5e6' : '#17181a');
            const q = box(s + i * d, s + (i + 1) * d, v + j * d, v + (j + 1) * d);
            if (onSide) me.side(q);
            else me.top(q);
          }
      },
      B,
      F,
    };
    return me;
  }
  const box = (s0, s1, a, b) => [
    [s0, a],
    [s1, a],
    [s1, b],
    [s0, b],
  ];

  const DRAW = {
    /* gray, and one wing red */
    lone(P, x) {
      /* (half seen through: there the material puts the color of `SIDE`, on one side) */
      x.save();
      x.globalCompositeOperation = 'destination-out';
      P.ink('rgba(0,0,0,0.5)');
      P.wing(0.02, 1);
      x.restore();
      P.ink('#5b636a');
      P.fin(0.8, 1);
    },
    /* gray, both wings blue from the fold outward */
    blue(P) {
      P.ink(BLUE);
      P.wing(0.4, 1);
      P.tail(0.5, 1);
      P.fin(0.62, 1);
      P.ink(WHITE);
      P.wing(0.37, 0.4);
      P.fin(0.58, 0.62);
    },
    /* a blue ribbon from the nose over the back and round the wings */
    ribbon(P) {
      P.ink('#2257ad');
      P.spine(0.42, P.B.nose + 2.6, P.B.end + 1);
      P.stripe(P.B.line, 0.34, P.B.nose, P.B.end);
      P.wing(0.6, 0.74);
      P.wing(0.79, 0.83);
      P.tail(0.55, 0.8);
      P.fin(0.18, 0.62);
      P.ink(WHITE);
      P.fin(0.62, 0.67);
    },
    /* a camouflage with a yellow nose and yellow tips */
    yellow(P) {
      P.ink(YELLOW);
      P.nose(P.B.nose);
      P.wing(0.78, 1);
      P.tail(0.62, 1);
      P.fin(0.76, 1);
    },
    /* black, lined with red */
    ghost(P) {
      P.ink('#a31a18');
      P.nose(0.75);
      P.wing(0.78, 0.86);
      P.tail(0.68, 0.8);
      P.fin(0.78, 0.9);
      P.stripe(P.B.line, 0.1, P.B.nose, P.B.end);
      P.spine(0.12, P.B.nose + 3.6, P.B.end);
    },
    /* three strokes over each fin */
    claws(P) {
      const [p, q, r, o] = P.F.fin,
        at = (u, v) => [lerp(lerp(p[0], o[0], u), lerp(q[0], r[0], u), v), lerp(p[1], q[1], v)];
      P.ink('#d0d5d8');
      for (const u of [0.46, 0.63, 0.8])
        P.side([at(u, 0.98), at(u + 0.07, 0.95), at(u + 0.16, 0.12), at(u + 0.1, 0.32)]);
    },
    /* dark, with the wings and the fins ending in orange */
    king(P) {
      P.ink(ORANGE);
      P.wing(0.7, 1);
      P.tail(0.55, 1);
      P.fin(0.68, 1);
      P.both(box(P.B.nose + 0.1, P.B.nose + 0.42, 0, 3));
      P.side(box(P.B.nose + 0.1, P.B.nose + 0.42, -1, P.F.top));
    },
    /* a display team: deep blue and yellow */
    airshow(P) {
      P.ink(YELLOW);
      P.wing(0.86, 1);
      P.tail(0.72, 1);
      P.fin(0.8, 1);
      P.stripe(P.B.line + 0.12, 0.3, P.B.nose - 0.5, P.B.end + 0.6);
      if (P.B.wing) {
        const [s0, s1, z0, z1] = P.B.wing,
          m = lerp(z0, z1, 0.86);
        P.under([
          [s0 + 0.4, z0],
          [lerp(s0, s1, 0.62), m],
          [s1, m],
          [s1, z0],
        ]);
      }
    },
    /* another: white, with wedges of red and blue */
    stars(P) {
      const { B, F } = P;
      if (B.wing) {
        const [s0, s1, z0, z1] = B.wing,
          n = 6,
          w = (z1 + 0.15 - z0) / n;
        for (let i = 0; i < n; i++) {
          P.ink(i & 1 ? BLUE : RED);
          P.both([
            [s0, z0 + i * w],
            [lerp(s0, s1, 0.86), z0 + (i + 0.5) * w],
            [s0, z0 + (i + 1) * w],
          ]);
        }
      }
      P.ink(RED);
      P.nose(B.nose);
      P.fin(0.76, 1);
      P.stripe(B.line + 0.1, 0.24, B.nose, B.end);
      P.ink(BLUE);
      P.fin(0, 0.34);
      P.tail(0.5, 1);
      P.stripe(B.line - 0.32, 0.4, B.nose + 0.6, B.end);
      P.under(box(B.nose, F.half * 1.7, 0, 0.7));
    },
    /* a display team in red, with a white arrow over the wings */
    red(P) {
      const { B } = P;
      P.ink('#e0e3e4');
      P.stripe(B.line + 0.05, 0.32, B.nose + 0.3, B.end + 0.8);
      if (B.wing) {
        const [s0, s1, z0, z1] = B.wing,
          m = (s0 + s1) / 2;
        P.both([
          [m - 1.6, z0],
          [m - 0.6, z0],
          [s1 + 0.2, z1 + 0.15],
          [s1 - 1.1, z1 + 0.15],
        ]);
      }
      P.fin(0.5, 0.72);
      P.ink(BLUE);
      P.fin(0.72, 1);
    },
    /* the colors of 1976: blue with stars, red and white stripes */
    free(P) {
      const { B } = P;
      P.ink(RED);
      for (const k of [0.02, 0.24, 0.46]) P.wing(k, k + 0.11);
      P.ink(BLUE);
      P.wing(0.62, 1);
      P.tail(0, 1);
      P.nose(B.nose + 0.5);
      P.fin(0, 1);
      P.ink(RED);
      P.stripe(B.line - 0.02, 0.2, B.nose + 1.2, B.end + 1);
      P.stripe(B.line - 0.5, 0.2, B.nose + 1.2, B.end + 1);
      P.ink('#eceeee');
      P.fin(0.86, 0.94);
      P.star(0.76, 0.42);
      P.star(0.9, 0.3);
    },
    /* all black, a white line along it */
    black(P) {
      const { B } = P;
      P.ink('#e4e7e8');
      P.stripe(B.line + 0.02, 0.2, B.nose, B.end + 0.6);
      P.fin(0.9, 0.97);
      P.wing(0.94, 0.98);
    },
    /* gray, its fins black with a yellow edge */
    skull(P) {
      const { B } = P;
      P.ink(YELLOW);
      P.fin(0, 1);
      P.ink('#141518');
      P.inner(0.34);
      P.spine(0.4, B.nose + 3, B.end + 1.4);
      P.tail(0.7, 1);
      P.ink(YELLOW);
      P.tail(0.64, 0.7);
    },
    /* the carriers of 1944: sea blue above, white below, a lighter blue between */
    pacific(P) {
      const { B, F } = P;
      P.ink('#5b7894');
      P.side(box(-1, F.half * 2, F.waist - 0.05, F.waist + 0.42));
      P.ink('#d9dcdd');
      P.star(0.62, B.wing ? Math.min(0.75, (B.wing[3] - B.wing[2]) * 0.16) : 0);
    },
    /* the bands of June 1944 round the wings and the body */
    bands(P) {
      const { B } = P,
        n = 5,
        w = 0.42,
        from = B.end - n * w - 0.3;
      for (let i = 0; i < n; i++) {
        P.ink(i & 1 ? '#17181a' : '#dfe2e3');
        P.wing(0.2 + i * 0.075, 0.2 + (i + 1) * 0.075);
        P.ring(from + i * w, from + (i + 1) * w);
      }
      P.ink('#5b636a');
      P.fin(0.82, 1);
    },
    /* the sixties: gull gray over white, a bright fin, a black nose */
    gull(P) {
      const { B } = P;
      P.ink('#17181a');
      P.nose(B.nose);
      P.ink(RED);
      P.fin(0.3, 1);
      P.wing(0.93, 1);
      P.ink('#eceeee');
      P.fin(0.66, 0.8);
      P.star(0.48, 0.24, true);
    },
    /* a prototype: white and orange, with the squares that cameras measure by */
    test(P) {
      const { B } = P;
      P.ink('#e0590f');
      P.nose(B.nose + 0.25);
      P.wing(0.66, 1);
      P.tail(0.4, 1);
      P.fin(0.44, 1);
      P.stripe(B.line - 0.1, 0.16, B.nose + 0.6, B.end);
      P.checks(B.nose + 2.3, B.line - 0.75, 6, 0.24, true);
      if (B.wing) P.checks(B.wing[1] - 1.5, B.wing[2] + 0.5, 4, 0.3);
    },
    /* dark, lined with gold */
    gold(P) {
      const { B } = P;
      P.ink('#c9992b');
      P.nose(B.nose);
      P.spine(0.2, B.nose + 3, B.end + 1.2);
      P.stripe(B.line, 0.16, B.nose + 0.3, B.end + 0.6);
      P.wing(0.9, 1);
      P.wing(0.8, 0.84);
      P.tail(0.76, 1);
      P.fin(0, 1);
      P.ink(css(BASE.gold.tone));
      P.inner(0.26);
    },
  };
  const draw = (id, x, F, B) => DRAW[id](brush(x, F, B), x);

  /* ---- a small picture: the aircraft from above, a fin beside it ---- */
  const small = {};
  function url(id, type, F) {
    const key = id + type;
    if (small[key]) return small[key];
    const W = 132,
      H = 92,
      k = 0.14,
      cv = document.createElement('canvas'),
      f = { ...F, k: F.k.map(v => v * k), row: F.row * k, low: F.low * k },
      B = BODY[type],
      b = BASE[id];
    cv.width = cv.height = Math.round(2048 * k);
    const x = cv.getContext('2d');
    x.fillStyle = css(b.tone);
    x.fillRect(0, 0, cv.width, cv.height);
    if (b.over) {
      const m = CAMO.mask(b.over.pattern, cv.width, cv.height, PAINT.views(f, cv.width, cv.height)),
        c = m.getContext('2d');
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = css(b.over.tone);
      c.fillRect(0, 0, m.width, m.height);
      x.drawImage(m, 0, 0);
    }
    draw(id, x, f, B);
    const out = document.createElement('canvas'),
      o = out.getContext('2d');
    out.width = W;
    out.height = H;
    /* the nose up, both sides out of the one picture */
    const list = TYPES.outline(type, 1),
      T = TYPES[type],
      m = Math.min(84 / T.len, 96 / Math.max(T.span || 8, 8));
    o.translate(52, H / 2);
    const shape = () => {
      o.beginPath();
      for (let i = 0; i < list.length; i += 2) o.lineTo(list[i + 1] * m, -list[i] * m);
      o.closePath();
    };
    shape();
    o.save();
    o.clip();
    if (SIDE[id]) {
      o.fillStyle = css(SIDE[id]);
      o.fillRect(0, -H, W, 2 * H);
      o.fillStyle = css(b.tone);
      o.fillRect(-W, -H, W, 2 * H);
    }
    for (const s of [1, -1]) {
      o.save();
      o.scale(s, 1);
      o.rotate(Math.PI / 2);
      o.scale(m / f.k[0], -m / f.k[0]);
      o.translate(-F.half * f.k[0], 0);
      o.beginPath();
      o.rect(-9, 0, 9999, f.low);
      o.clip();
      o.drawImage(cv, 0, 0);
      o.restore();
    }
    o.restore();
    shape();
    o.strokeStyle = 'rgba(0,0,0,0.55)';
    o.lineWidth = 1;
    o.stroke();
    /* the fin, twice as large */
    const [s0, y0] = F.fin[0],
      q = Math.min(24 / (F.fin[1][1] - y0), 34 / (F.fin[3][0] - s0));
    o.save();
    o.translate(W - 88, H / 2 - 5);
    o.beginPath();
    for (const [s, y] of F.fin) o.lineTo((s - s0) * q, -(y - y0) * q);
    o.closePath();
    o.save();
    o.clip();
    o.scale(q / f.k[0], q / f.k[1]);
    o.drawImage(cv, -s0 * f.k[0], -(f.row + (F.top - y0) * f.k[1]));
    o.restore();
    o.stroke();
    o.restore();
    return (small[key] = out.toDataURL());
  }
  return { BASE, SIDE, BODY, draw, url, ALL: Object.keys(DRAW) };
})();
