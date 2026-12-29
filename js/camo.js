'use strict';
/* Camouflage (stage 9.7.1): where the second color lies on an aircraft or on the ship. A pattern is drawn once, in
   meters: s along the length, u across it — on an aircraft out from its middle line and down its side, so that a patch
   runs on from the back to the side —, and laid on every view a model's picture has.
   `CAMO.mask(id, w, h, views)` → a canvas, white where the second color goes. A view: { x, y, w, h: its part of the picture
   in pixels, k: [pixels a meter along, across], s, u: the meters at its corner, low: from which u on the lower color of
   `two` begins (none: all of it is upper, 0: all of it is lower), anew: it lies over another one }; `size`: how many times larger than on an aircraft.
   `CAMO.url(id, a, b)` → a small picture for the menu. Our own patterns, copied from nobody. */
const CAMO = (() => {
  /* the piece of plane a pattern is drawn on, m: from, to along; from, to across */
  const S0 = -3,
    S1 = 25,
    U0 = -3,
    U1 = 14;
  const soft = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  /* a smooth noise, 0 … 1: `seed` is another one */
  function noise(seed) {
    const q = { rs: seed },
      N = 64,
      T = Float32Array.from({ length: N * N }, () => chance(q)),
      at = (i, j) => T[(j & (N - 1)) * N + (i & (N - 1))];
    return (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        a = soft(0, 1, x - i),
        b = soft(0, 1, y - j);
      return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
    };
  }
  /* several of them on one another, each twice as fine */
  const cloud = (n, x, y, o) => {
    let v = 0,
      k = 0.5,
      sum = 0;
    for (let i = 0; i < o; i++, k /= 2, x = x * 2.03 + 7.1, y = y * 2.03 + 3.7) {
      v += n(x, y) * k;
      sum += k;
    }
    return v / sum;
  };
  /* a picture of a formula f(s, u) → 0 … 1: w × h points from (s, u) on, `fine` of them a meter */
  function points(f, w, h, s, u, fine) {
    const cv = document.createElement('canvas'),
      x = cv.getContext('2d'),
      I = x.createImageData((cv.width = w), (cv.height = h)),
      D = I.data.fill(255);
    for (let j = 0, i = 3; j < h; j++)
      for (let q = 0; q < w; q++, i += 4) D[i] = 255 * clamp(f(s + (q + 0.5) / fine, u + (j + 0.5) / fine), 0, 1);
    x.putImageData(I, 0, 0);
    return cv;
  }
  /* a pattern that is a formula; `hard`: its points stay squares. The picture of it is made when it is first wanted: the
     menu asks the formula itself */
  function formula(f, fine, hard) {
    let cv = null;
    const draw = c => {
      cv = cv || points(f, Math.round((S1 - S0) * fine), Math.round((U1 - U0) * fine), S0, U0, fine);
      c.imageSmoothingEnabled = !hard;
      c.drawImage(cv, S0, U0, S1 - S0, U1 - U0);
    };
    draw.f = f;
    return draw;
  }
  const shape = (c, list) => {
    c.beginPath();
    for (const [s, u] of list) c.lineTo(s, u);
    c.closePath();
  };

  const DRAW = {
    /* large patches with a sprayed edge */
    soft() {
      const n = noise(11);
      return formula((s, u) => soft(0.5, 0.535, cloud(n, s * 0.42, u * 0.55, 2)), 30);
    },
    /* splinters: long shapes with straight edges, every other one leaning the other way */
    splinter() {
      const q = { rs: 23 },
        r = (a, b) => lerp(a, b, chance(q)),
        all = [];
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 11; i++) {
          const s = S0 + (i + 0.5 * (j & 1)) * 2.7 + r(-0.4, 0.4),
            u = U0 + j * 2.2 + r(-0.35, 0.35),
            a = ((i + j) & 1 ? 0.62 : -0.75) + r(-0.25, 0.25),
            l = r(1.5, 2.3),
            b = r(0.5, 0.95),
            c = Math.cos(a),
            d = Math.sin(a);
          all.push(
            [
              [-l, r(-0.2, 0.3) * b],
              [r(-0.5, 0) * l, -b],
              [r(0.3, 0.7) * l, -b * r(0.5, 1)],
              [l, r(-0.3, 0.3) * b],
              [r(0, 0.4) * l, b],
              [r(-0.7, -0.4) * l, b * r(0.4, 0.9)],
            ].map(([x, y]) => [s + x * c - y * d, u + x * d + y * c])
          );
        }
      return c => {
        for (const p of all) {
          shape(c, p);
          c.fill();
        }
      };
    },
    /* long swells that run into one another */
    waves() {
      const n = noise(37);
      return formula((s, u) => {
        const v = u * 1.05 + 0.55 * Math.sin(s * 0.62 + 0.8) + 1.5 * cloud(n, s * 0.24, u * 0.5, 2);
        return soft(-0.06, 0.06, Math.sin(v * Math.PI) - 0.62 * (cloud(n, s * 0.33 + 20, u * 0.9, 1) - 0.42));
      }, 40);
    },
    /* squares, small ones along the edges of large ones */
    digital() {
      const n = noise(53),
        cell = 0.16;
      return formula(
        (s, u) => {
          const i = Math.floor(s / cell),
            j = Math.floor(u / cell),
            big = cloud(n, Math.floor(i / 3) * 0.23, Math.floor(j / 2) * 0.24, 2),
            small = n(i * 0.71 + 9, j * 0.83 + 4) - 0.5;
          return big + small * 0.17 > 0.515 ? 1 : 0;
        },
        1 / cell,
        true
      );
    },
    /* stripes across the back that end in points on the sides */
    tiger() {
      const n = noise(71);
      return formula((s, u) => {
        const v = s * 0.92 + 0.42 * u + 1.25 * cloud(n, s * 0.32, u * 0.62, 2),
          k = Math.floor(v),
          /* (how far down each one goes, and how wide it is there) */
          to = 2.4 + 5.2 * n(k * 3.7 + 0.5, 8.5),
          wide = 0.31 * soft(0, 1, 1 - Math.max(0, u) / to) * (0.75 + 0.5 * cloud(n, s * 0.9 + 5, u * 1.1, 1));
        return soft(0.03, -0.03, Math.abs(v - k - 0.5) - wide);
      }, 40);
    },
    /* a whitewash that the weather has worn off again */
    winter() {
      const n = noise(89);
      return formula((s, u) => {
        const worn = cloud(n, s * 0.6, u * 0.9, 3),
          scratch = cloud(n, s * 1.7 + 30, u * 9, 3);
        return soft(0.33, 0.47, worn * 0.62 + scratch * 0.38 + 0.02) * 0.94;
      }, 60);
    },
    /* the stripes of the first war's ships: every piece of the length has its own, and none agrees with the next */
    dazzle() {
      const q = { rs: 107 },
        r = (a, b) => lerp(a, b, chance(q)),
        zones = [];
      let s = S0 - 6,
        lean = 1;
      while (s < S1 + 6) {
        const w = r(2.2, 4),
          next = r(0.25, 0.75) * (zones.length & 1 ? -1 : 1);
        zones.push({ s, w, lean, next, a: r(0.35, 1.15) * (zones.length & 1 ? 1 : -1), step: r(0.95, 1.5) });
        s += w;
        lean = next;
      }
      return c => {
        for (const z of zones) {
          const edge = (at, k) => [at + k * (U0 - 4), at + k * (U1 - 4)],
            [a0, a1] = edge(z.s, z.lean),
            [b0, b1] = edge(z.s + z.w, z.next);
          c.save();
          shape(c, [
            [a0, U0],
            [b0, U0],
            [b1, U1],
            [a1, U1],
          ]);
          c.clip();
          c.translate(z.s + z.w / 2, 4);
          c.rotate(z.a);
          for (let v = -26; v < 26; v += z.step) c.fillRect(-40, v, 80, z.step * 0.52);
          c.restore();
        }
      };
    },
  };
  const made = {};
  const drawn = id => made[id] || (made[id] = DRAW[id]());

  function mask(id, w, h, views, size) {
    const cv = document.createElement('canvas'),
      x = cv.getContext('2d'),
      k = size || 1;
    cv.width = w;
    cv.height = h;
    x.fillStyle = '#fff';
    for (const v of views) {
      x.save();
      x.beginPath();
      x.rect(v.x, v.y, v.w, v.h);
      x.clip();
      if (v.anew) x.clearRect(v.x, v.y, v.w, v.h);
      if (id === 'two') {
        if (v.low !== undefined) {
          const at = v.y + (v.low - v.u) * v.k[1],
            f = 0.09 * k * v.k[1];
          if (v.low > v.u) {
            const g = x.createLinearGradient(0, at - f, 0, at + f);
            g.addColorStop(0, 'rgba(255,255,255,0)');
            g.addColorStop(1, '#fff');
            x.fillStyle = g;
          }
          x.fillRect(v.x, v.y, v.w, v.h);
        }
      } else {
        x.translate(v.x, v.y);
        x.scale(v.k[0] * k, v.k[1] * k);
        x.translate(-v.s / k, -v.u / k);
        drawn(id)(x);
      }
      x.restore();
    }
    return cv;
  }

  /* a small picture of it, for the menu: colors as the page writes them */
  const small = {};
  function url(id, a, b) {
    const key = [id, a, b].join();
    if (small[key]) return small[key];
    const cv = document.createElement('canvas'),
      x = cv.getContext('2d'),
      W = 92,
      H = 64;
    cv.width = W;
    cv.height = H;
    x.fillStyle = a;
    x.fillRect(0, 0, W, H);
    if (id !== 'none') {
      const f = id !== 'two' && drawn(id).f,
        m = f
          ? points(f, W, H, 5, 0, 13)
          : mask(id, W, H, [{ x: 0, y: 0, w: W, h: H, k: [13, 13], s: 5, u: 0, low: 2.5 }]),
        c = m.getContext('2d');
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = b;
      c.fillRect(0, 0, W, H);
      x.drawImage(m, 0, 0);
    }
    return (small[key] = cv.toDataURL());
  }
  return { mask, url, ALL: ['two', ...Object.keys(DRAW)] };
})();
