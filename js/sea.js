'use strict';
/* ===== The sea =====
   One sheet of water for the showroom now and for the game later (stage 7.5): `SEA.mesh()` is the sea that is
   drawn, `SEA.height(x, z)` the same sea asked from JavaScript, `SEA.ship()` the ship that steams through it.
   - **One table of waves for JS and for the shader** (`WAVES` → `comps`): a dozen sines drawn from a seed, their
     lengths in no simple ratio and their bearings to both sides of `DIR`, so they run in groups that do not come
     twice the same. The phases are worked out here (`sync`) and handed to the shader, wrapped. The first `geo`
     of them are true to the table wherever a pixel is less than a meter or two of water — they are what
     `height` answers with; the shorter ones, and far off the long ones too, are bent and grouped by a noise in
     the shader, so the sea is not a lattice.
   - **The scene is the ship's frame, and the sea runs past it.** `at` is where the scene's origin is in the
     sea's own frame and `head` how the scene is turned in it; `step(dt)` moves the origin on by the ship's way.
     Nothing in the shader grows with the time or the distance run: the phases take the origin in, and every
     noise has an offset of its own (`tile`), the origin as a fraction of that noise's tile.
   - **The sheet is flat** (the waves are in its shading only): the showroom's ship does not move, and a sea that
     rose and fell would climb her side.
   - **The material does its own lighting**: the water's color modeled by the waves' slope against the sun
     (`relief`), the sky mirrored by Fresnel, the sun's path, foam where crests pile up — along the short waves'
     crest lines, torn by a lace, older foam trailing behind — and the haze of the distance. Everything keyed to
     "how big is a pixel here" asks the screen (`px`, from the derivatives of the place), never the camera: a
     wave fades as a pixel outgrows it. The sun's shadows are taken from the scene's lights (`Shade`), so the
     ship's shadow lies on the water.
   - **The ship's own water is written, not drawn into a map** (`wake`): she is one ship, so
     all of it is a function of the place in her frame — the wash along her waterline (her half breadth by x is
     a row of a small picture), the bow wave thrown off her stem and the foam it leaves, the churned water
     astern that widens and thins, the slick it leaves, and the waves she makes: the two systems of a Kelvin
     wake, from her stem and weaker from her stern, by their true phase.
   - **She may turn** (`turn(head, pivot)`): the scene is turned in the sea's frame about a point of her middle
     line, and the water under that point stays where it was. Her track is kept (`trail`: where her stern has
     been) and told to the shader as how far it lies off her middle line by the distance astern (`TRAIL`,
     `track`): everything astern of her is written about that line, so her wake bends away as she turns. It is a
     function of the distance astern — where she has turned so far that her track comes back alongside, the
     wake ends there (`live`).
   Needs `chance`, `clamp`, `lerp`, `TAU` (js/core.js); `THREE` only where a mesh is made. */
const SEA = {
  G: 9.81,
  // how much the crests are sharpened in the shading, 0 (sines) … 1
  Q: 0.8,
  // where the sea runs to, radians from +x round to +z in the sea's own frame: from ahead, a little to port
  DIR: 2.9,
  /* the waves' making. n waves from L[0] m down to L[1], evenly spaced by ratio and each nudged; the steepness
     k·A of the longest and of the shortest (each ± a quarter); how far off DIR the longest bear and the
     shortest; the first `geo` of them are true at every place (`height`) */
  WAVES: { seed: 0x5ea, n: 12, geo: 3, L: [118, 3.1], steep: [0.05, 0.046], spread: [0.3, 0.75] },
  // how much the crests must pile up before they break, at `amp` 1
  FOAM: 0.235,
  // how much of a higher sea's piling the water carries before it breaks (1: the foam never grows)
  CARRY: 0.72,
  // the small ripples' and the foam's own drift downwind, tiles a second
  DRIFT: 0.02,
  // the lowest a mirrored ray points: one under the horizon is one that met another wave
  SKY_MIN: 0.03,
  // the haze: m over which it takes most of what is seen, how late it begins; where the sheet ends in it
  MIST: [2600, 1.3],
  FAR: [4200, 5900],
  SIZE: 14000,
  /* the shading. rip: the small ripples' strength; relief: how hard the sun models the waves; patch: how much
     of a breaking patch is foam off the crest lines; old: how much of the lace of older foam shows; veil: how
     much of the water old foam covers where a pixel is too large to show its lace; heart: how much higher
     than where it begins to break the water is all foam, seen from afar (from, to); unseen: how much of its
     height a wave too short for the pixels still adds to the piling; film: how white the ship's foam is where
     it is thinnest; milk: how much of the water's color the air beaten into it takes; path: the
     sun's path; shade: how dark the water's own color is in a shadow; gust: how much less of the sky ruffled
     water mirrors than slack water; lines: the components foam lies along (from, to) and how narrow a band of
     each */
  LOOK: {
    rip: 1,
    relief: 3.4,
    patch: 0.22,
    old: 1,
    veil: 0.3,
    heart: [0.05, 0.1],
    unseen: 0.3,
    film: 0.5,
    milk: 0.5,
    path: 1,
    shade: 0.5,
    gust: 0.5,
    lines: [5, 8, 7],
  },
  // the water's own color, the light that comes through a crest, water full of air, foam in the sun
  COL: { deep: 0x0b3048, through: 0x1a6a74, milk: 0x5b9aa6, foam: 0xdde5e8 },
  // … and in the north; `cold`: how much of that it is, 0 … 1
  COLD: { deep: 0x0c222c, through: 0x2c5c63, milk: 0x86a9ad, foam: 0xe4ebee },
  cold: 0,
  /* the ship's water. FULL: the way (m/s) at which it is as written here, less of it slower. SKIRT: the wash
     along her side, m wide at the stem and at the stern; SIDE: how much of it is left abaft her shoulders.
     WIDE: the churned water's half breadth astern, × hers — at the stern, and more by the root of the distance
     over WIDEN m. LEN: m over which the solid foam, the lace after it and the slick fade; FOAM: how much of
     the first two. STEEP: the slope of the waves she makes, transverse and diverging; DECAY: m over which they
     lose height; REACH: where they are let go; AFT: the stern's own, × the stem's; BOW: m over which the crests
     off her stem break. ARM: her bow wave — how fast its ridge stands off her track by the distance abaft the
     stem, its half breadth at the stem and how fast that grows, m over which the ridge is spent and over which
     the foam it leaves thins, how much of that foam there is. STREAK: the churn's own grain astern, m along
     and across. PAD: m of the outline's picture beyond her ends */
  WAKE: {
    FULL: 10.3,
    SKIRT: [4, 7],
    SIDE: 0.62,
    WIDE: [0.95, 0.8],
    WIDEN: 300,
    LEN: [60, 700, 1500],
    FOAM: [0.18, 0.44],
    STEEP: [0.16, 0.34],
    DECAY: 140,
    REACH: 1500,
    AFT: 0.5,
    BOW: 220,
    ARM: [0.33, 2, 0.06, 120, 260, 0.8],
    STREAK: [160, 28],
    PAD: 8,
  },
  /* her track astern, for a wake that bends: `n` values `step` m apart say how far off her middle line it lies
     (the first is at her stern); a point of it is kept every `keep` m she runs */
  TRAIL: { n: 24, step: 50, keep: 12 },
  trail: [], // where her stern has been, in the sea's frame, oldest first
  off: [], // the track by the distance astern, as the shader is told it
  live: 1e5, // m astern over which the track still runs away from her
  comps: [], // the table worked out: [{ L, A, k, w, dx, dz, kA, ph0 }]
  ph: [], // the phases now
  t: 0, // the sea's clock, s
  at: { x: 0, z: 0 }, // the scene's origin in the sea's frame
  head: 0, // the scene's +x in the sea's frame, rad
  run: 0, // m the ship has run
  amp: 1, // the sea's state: 1 a moderate sea
  hull: null, // the ship: { pts, x0, x1, b, speed }
  U: null,
  T: null,
  tiles: [],

  gen(o) {
    const r = { rs: o.seed },
      rows = [];
    for (let i = 0; i < o.n; i++) {
      const t = i / (o.n - 1),
        len = o.L[0] * Math.pow(o.L[1] / o.L[0], t) * (0.93 + 0.14 * chance(r)),
        kA = lerp(o.steep[0], o.steep[1], t) * (0.75 + 0.5 * chance(r)),
        // (to one side and the other in turn: the sea as a whole runs along DIR)
        off = (i % 2 ? -1 : 1) * lerp(o.spread[0], o.spread[1], t) * (0.2 + 0.8 * chance(r));
      rows.push([len, (kA * len) / TAU, off, chance(r) * TAU]);
    }
    return rows;
  },
  init() {
    this.comps = this.gen(this.WAVES).map(([L, A, off, ph0]) => {
      const k = TAU / L,
        a = this.DIR + off;
      return { L, A, k, w: Math.sqrt(this.G * k), dx: Math.cos(a), dz: Math.sin(a), kA: k * A, ph0 };
    });
    this.sync();
  },
  /* the phases as the clock and the place have them; and, once there is a mesh, everything the shader is told */
  sync() {
    const o = this.at,
      frac = v => v - Math.floor(v);
    for (let i = 0; i < this.comps.length; i++) {
      const c = this.comps[i];
      this.ph[i] = frac((c.ph0 + c.w * this.t - c.k * (c.dx * o.x + c.dz * o.z)) / TAU) * TAU;
    }
    const U = this.U;
    if (!U) return;
    for (let i = 0; i < U.ph.length; i++) {
      const j = i * 4;
      U.ph[i].value.set(this.ph[j] || 0, this.ph[j + 1] || 0, this.ph[j + 2] || 0, this.ph[j + 3] || 0);
    }
    U.turn.value.set(Math.cos(this.head), Math.sin(this.head));
    U.amp.value = this.amp;
    // (a sea twice as high is not twice as white: part of the rise is carried)
    U.foamAt.value = this.FOAM * (1 + this.CARRY * (this.amp - 1));
    const d = this.DRIFT * this.t,
      dx = Math.cos(this.DIR) * d,
      dz = Math.sin(this.DIR) * d;
    for (const { m, rate, off, u } of this.tiles)
      u.value.set(frac(m[0] * o.x + m[1] * o.z + off + dx * rate), frac(m[2] * o.x + m[3] * o.z + off + dz * rate));
    const H = this.hull,
      v = H ? H.speed : 0;
    if (H) U.hull.value.set(H.x0, H.x1, H.b, 0);
    U.way.value = clamp(v / this.WAKE.FULL, 0, 1.3);
    // (the waves she makes are as long as her way is fast; one that barely moves makes none, not endless short ones)
    U.k0.value = this.G / Math.max(v, 3) ** 2;
    U.run.value.set(frac(this.run / this.WAKE.STREAK[0]), 0);
    this.track();
    for (let i = 0; i < U.off.length; i++) {
      const j = i * 4,
        f = this.off;
      U.off[i].value.set(f[j] || 0, f[j + 1] || 0, f[j + 2] || 0, f[j + 3] || 0);
    }
    U.live.value = this.live;
  },
  /* her track as the shader takes it: how far off her middle line it lies every TRAIL.step m astern of her
     stern. Beyond what is kept of it she is taken to have come straight; where it stops going astern (she has
     turned through a right angle since) it ends, and `live` says how far astern that is */
  track() {
    const T = this.TRAIL,
      H = this.hull,
      out = this.off,
      co = Math.cos(this.head),
      si = Math.sin(this.head),
      sx = this.at.x + co * (H ? H.x0 : 0),
      sz = this.at.z + si * (H ? H.x0 : 0);
    let X0 = 0,
      Z0 = 0,
      slope = 0,
      j = 1,
      ends = false;
    out[0] = 0;
    for (let i = this.trail.length - 1; i >= 0 && j < T.n && !ends; i--) {
      const dx = this.trail[i].x - sx,
        dz = this.trail[i].z - sz,
        X1 = -(dx * co + dz * si),
        Z1 = dz * co - dx * si;
      if (X1 < X0 + 0.5) {
        // (the newest point is where she is: nothing to say yet)
        ends = X1 < X0 - 1;
        continue;
      }
      slope = (Z1 - Z0) / (X1 - X0);
      for (; j < T.n && j * T.step <= X1; j++) out[j] = Z0 + slope * (j * T.step - X0);
      X0 = X1;
      Z0 = Z1;
    }
    this.live = ends ? X0 : 1e5;
    for (; j < T.n; j++) out[j] = Z0 + (ends ? 0 : slope * (j * T.step - X0));
  },
  /* The scene on another heading in the sea's frame (`head`, rad: the ship has turned), about the point of her
     middle line x = pivot — the water under that point stays where it is. `anew`: she is put there with no
     track behind her (another day). */
  turn(head, pivot, anew) {
    const P = pivot || 0;
    this.at.x += (Math.cos(this.head) - Math.cos(head)) * P;
    this.at.z += (Math.sin(this.head) - Math.sin(head)) * P;
    this.head = head;
    if (anew) this.trail.length = 0;
    this.sync();
  },
  /* the clock goes on by dt s, and the ship by her way: the sea runs past the scene */
  step(dt) {
    const v = this.hull ? this.hull.speed : 0;
    this.t += dt;
    this.run += v * dt;
    this.at.x += Math.cos(this.head) * v * dt;
    this.at.z += Math.sin(this.head) * v * dt;
    if (this.hull) {
      // where her stern is now: a point of her track, every so many meters
      const T = this.TRAIL,
        L = this.trail,
        x = this.at.x + Math.cos(this.head) * this.hull.x0,
        z = this.at.z + Math.sin(this.head) * this.hull.x0,
        was = L[L.length - 1];
      if (!was || Math.hypot(x - was.x, z - was.z) >= T.keep) L.push({ x, z });
      if (L.length > (T.n * T.step) / T.keep + 8) L.shift();
    }
    this.sync();
  },
  /* the sea's height at a place of the scene, m over its level: the long waves, as the shader has them */
  height(x, z) {
    const co = Math.cos(this.head),
      si = Math.sin(this.head),
      qx = x * co - z * si,
      qz = x * si + z * co;
    let h = 0;
    for (let i = 0; i < this.WAVES.geo; i++) {
      const c = this.comps[i];
      h += c.A * Math.sin(c.k * (c.dx * qx + c.dz * qz) - this.ph[i]);
    }
    return h * this.amp;
  },
  /* the ship: `outline` — her waterline as [x, half breadth] from the stern to the stem, in the scene's frame
     (she heads along +x, her middle line on z = 0); `stern`, `stem` — where it ends, if not at the first and the
     last of them; `speed`, m/s. Any of them alone changes that alone. To be called before the mesh is made:
     a sea made with no ship has no wake in its shader. */
  ship(o) {
    const H = this.hull || (this.hull = { pts: [], x0: 0, x1: 1, b: 1, speed: 0 });
    if (o.outline) {
      H.pts = o.outline.map(p => [p[0], p[1]]);
      H.b = Math.max(...H.pts.map(p => p[1]));
    }
    if (o.outline || o.stern !== undefined) H.x0 = o.stern !== undefined ? o.stern : H.pts[0][0];
    if (o.outline || o.stem !== undefined) H.x1 = o.stem !== undefined ? o.stem : H.pts[H.pts.length - 1][0];
    if (o.speed !== undefined) H.speed = o.speed;
    if (this.T && this.T.hull) this.outline(this.T.hull);
    this.sync();
    return H;
  },
  /* her half breadth at the waterline, m; nothing beyond her ends */
  beam(x) {
    const H = this.hull,
      P = H ? H.pts : [];
    if (!H || x < H.x0 || x > H.x1 || !P.length) return 0;
    for (let i = 1; i < P.length; i++)
      if (x <= P[i][0]) return lerp(P[i - 1][1], P[i][1], clamp((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), 0, 1));
    return P[P.length - 1][1];
  },
  /* … as a row of a picture for the shader: from PAD m astern of her to PAD m ahead, 1 her greatest */
  outline(tex) {
    const H = this.hull,
      d = tex.image.data,
      n = tex.image.width,
      pad = this.WAKE.PAD,
      span = H.x1 - H.x0 + 2 * pad;
    for (let i = 0; i < n; i++) {
      const v = Math.round((this.beam(H.x0 - pad + ((i + 0.5) / n) * span) / H.b) * 255);
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
      d[i * 4 + 3] = 255;
    }
    tex.needsUpdate = true;
  },
  /* the sky the water mirrors (up the sky and at the horizon) and the haze the distance ends in: colors as
     THREE.Color takes them. The sun: where it stands (a vector toward it) and its light. */
  sky(top, mid) {
    this.U.skyTop.value.set(top);
    this.U.skyMid.value.set(mid);
    this.U.haze.value.set(mid);
  },
  light(dir, color, power) {
    this.U.sun.value.copy(dir).normalize();
    if (color !== undefined) this.U.light.value.set(color).multiplyScalar(power === undefined ? 1 : power);
  },
  /* how far one sees over the water, m (nothing given: a fine day) */
  mist(m) {
    this.U.mist.value = m || this.MIST[0];
  },
  /* how much light there is on the water, 1 by day: its own colors and its foam are as dark as the night is
     (the churned water astern more so: it glowed) */
  dusk(k) {
    for (const n of ['deep', 'through', 'milk', 'foam'])
      this.U[n].value
        .set(this.COL[n])
        .lerp(new THREE.Color(this.COLD[n]), this.cold)
        .multiplyScalar(n === 'milk' ? k ** 1.5 : k);
  },

  /* a field of soft noise that tiles: N × N numbers 0…1, `octaves` lattices from `base` cells a side, seeded */
  field(N, seed, base, octaves) {
    const out = new Float32Array(N * N),
      r = { rs: seed };
    let amp = 1,
      sum = 0;
    for (let o = 0; o < octaves; o++) {
      const P = base << o,
        lat = new Float32Array(P * P),
        cell = N / P;
      for (let i = 0; i < lat.length; i++) lat[i] = chance(r);
      for (let y = 0; y < N; y++) {
        const fy = y / cell,
          y0 = Math.floor(fy),
          ty = fy - y0,
          sy = ty * ty * (3 - 2 * ty),
          ya = (y0 % P) * P,
          yb = ((y0 + 1) % P) * P;
        for (let x = 0; x < N; x++) {
          const fx = x / cell,
            x0 = Math.floor(fx),
            tx = fx - x0,
            sx = tx * tx * (3 - 2 * tx),
            xa = x0 % P,
            xb = (x0 + 1) % P,
            a = lat[ya + xa] + (lat[ya + xb] - lat[ya + xa]) * sx,
            b = lat[yb + xa] + (lat[yb + xb] - lat[yb + xa]) * sx;
          out[y * N + x] += (a + (b - a) * sy) * amp;
        }
      }
      sum += amp;
      amp *= 0.5;
    }
    for (let i = 0; i < out.length; i++) out[i] /= sum;
    return out;
  },
  /* foam's lace, a field that tiles: bright along the walls between n × n cells scattered from a seed, dark
     inside them; w: how thin the walls are, p: how sharply they fall off. Not a net: three soft fields push
     the walls about and make them thick here and thin there, so strands wander, swell and break. */
  cells(N, seed, n, w, p) {
    const r = { rs: seed },
      px = new Float32Array(n * n),
      py = new Float32Array(n * n),
      out = new Float32Array(N * N),
      wx = this.field(N, seed + 1, 4, 4),
      wy = this.field(N, seed + 2, 4, 4),
      fat = this.field(N, seed + 3, 8, 3);
    for (let i = 0; i < n * n; i++) {
      px[i] = chance(r);
      py[i] = chance(r);
    }
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const at = y * N + x,
          fx = (x / N) * n + (wx[at] - 0.5) * 2.4,
          fy = (y / N) * n + (wy[at] - 0.5) * 2.4,
          cx = Math.floor(fx),
          cy = Math.floor(fy);
        // the nearest of the cells' middles, and the next: on a wall they are as far
        let d1 = 9,
          d2 = 9;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const gx = cx + i,
              gy = cy + j,
              k = ((gy + n) % n) * n + ((gx + n) % n),
              d = Math.hypot(gx + px[k] - fx, gy + py[k] - fy);
            if (d < d1) {
              d2 = d1;
              d1 = d;
            } else if (d < d2) d2 = d;
          }
        out[at] = Math.pow(1 - clamp((d2 - d1) * w * (0.25 + 2.6 * fat[at] * fat[at]), 0, 1), p);
      }
    return out;
  },
  /* four fields as one picture that repeats, with mipmaps, as data */
  picture(w, h, chan) {
    const d = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++)
      for (let c = 0; c < 4; c++) d[i * 4 + c] = clamp(Math.round(chan[c][i] * 255), 0, 255);
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
    t.wrapS = t.wrapT = h > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.minFilter = h > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = h > 1;
    // (the sea is mostly seen at a low angle: without this its grain is gone a few meters from the eye)
    t.anisotropy = h > 1 ? 8 : 1;
    t.colorSpace = THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
  },
  /* The noises, made once from the seeded stream (no file, the same at every start):
       soft    r g b: three large soft fields   a: a fourth, finer
       fine    r: fine grain (foam's breakup)   g: lace — thin bright lines round dark cells   b: a coarser lace
               a: grain again, another seed
       ripple  r g: the slope of a small-wave height field (0.5 = level)   b: that height   a: a lace
       hull    the ship's half breadth by x (`outline`) */
  tex() {
    if (this.T) return this.T;
    const N = 256,
      f = (seed, base, oct) => this.field(N, seed, base, oct),
      stretch = (a, lo, hi) => a.map(v => clamp((v - lo) / (hi - lo), 0, 1)),
      lace = (seed, n) => this.cells(N, seed, n, 2.2, 1.6),
      soft = seed => stretch(f(seed, 4, 6), 0.2, 0.8),
      h = f(53, 8, 5),
      sx = new Float32Array(N * N),
      sz = new Float32Array(N * N);
    // the slope of the small waves' height field, by central differences across the wrap
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = y * N + x;
        sx[i] = 0.5 + (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * 9;
        sz[i] = 0.5 + (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * 9;
      }
    this.T = {
      soft: this.picture(N, N, [soft(11), soft(23), soft(31), stretch(f(43, 8, 5), 0.2, 0.8)]),
      fine: this.picture(N, N, [
        stretch(f(37, 32, 3), 0.15, 0.85),
        lace(41, 14),
        lace(67, 6),
        stretch(f(71, 32, 3), 0.15, 0.85),
      ]),
      ripple: this.picture(N, N, [sx, sz, stretch(h, 0.2, 0.8), lace(79, 7)]),
      hull: null,
    };
    if (this.hull) {
      const row = new Float32Array(N);
      this.T.hull = this.picture(N, 1, [row, row, row, row]);
      this.outline(this.T.hull);
    }
    return this.T;
  },
  uniforms() {
    if (this.U) return this.U;
    const { uniform } = THREE.TSL,
      col = hex => uniform(new THREE.Color(hex)),
      ph = [];
    for (let i = 0; i < this.comps.length; i += 4) ph.push(uniform(new THREE.Vector4()));
    const off = [];
    for (let i = 0; i < this.TRAIL.n; i += 4) off.push(uniform(new THREE.Vector4()));
    this.U = {
      ph, // the components' phases, four to each
      turn: uniform(new THREE.Vector2(1, 0)), // the scene in the sea's frame: cos and sin of `head`
      amp: uniform(1),
      foamAt: uniform(this.FOAM),
      deep: col(this.COL.deep),
      through: col(this.COL.through),
      milk: col(this.COL.milk),
      foam: col(this.COL.foam),
      light: col(0xffffff), // the sun's light on the water
      sun: uniform(new THREE.Vector3(0.3, 0.8, -0.5).normalize()), // and where it stands
      reliefK: uniform(1), // how strongly that light models the waves
      skyTop: col(0x3f6fa6),
      skyMid: col(0xb9cfe0),
      haze: col(0xb9cfe0),
      mist: uniform(this.MIST[0]), // m over which the haze takes most of what is seen
      hull: uniform(new THREE.Vector4(0, 1, 1, 0)), // the ship: her stern's x, her stem's, her half breadth
      way: uniform(0), // her way, 1 at WAKE.FULL
      k0: uniform(1), // g / v²: the wave number of the waves that keep up with her
      run: uniform(new THREE.Vector2()), // how far she has run, in tiles of the churn's grain
      off, // her track astern: how far off her middle line, four values to each
      live: uniform(1e5), // and how far astern it runs on
    };
    return this.U;
  },
  /* a noise is read at the place in the sea's frame plus where the scene is in it — as a fraction of the
     noise's tile, worked out in doubles (`sync`), so nothing the shader adds up grows with the distance run.
     m = [a, b, c, d]: uv = (a·x + b·z, c·x + d·z); rate: its drift downwind, × DRIFT; off: where it starts */
  tile(m, rate, off) {
    const u = THREE.TSL.uniform(new THREE.Vector2());
    this.tiles.push({ m, rate: rate || 0, off: off || 0, u });
    return u;
  },

  /* What the ship does to the sea at a place p of the scene (a pixel of px m; wob: a soft noise, 0…1):
     foam, air (water beaten full of it), calm (the slick: ripples and whitecaps ironed out), the slope of the
     waves she makes (sx, sz) and their height as a slope's worth (lift). */
  wake(p, px, wob) {
    const { texture, vec2, float, mix, abs, sin, cos, exp, sqrt, sign, smoothstep: ss } = THREE.TSL,
      U = this.U,
      W = this.WAKE,
      one = v => float(1).sub(v),
      gone = (v, len) => exp(v.div(len).negate()),
      x = p.x,
      x0 = U.hull.x,
      /* astern of her everything is written about her track, not about her middle line run on: the track's
         offset there, read between the values the shader is given (a row of tents) */
      T = this.TRAIL,
      tk = x0
        .sub(x)
        .max(0)
        .div(T.step)
        .min(T.n - 1);
    let bent = float(0);
    for (let i = 1; i < T.n; i++) bent = bent.add(U.off[i >> 2]['xyzw'[i & 3]].mul(one(abs(tk.sub(i))).max(0)));
    const z = p.y.sub(bent),
      alive = one(ss(U.live.mul(0.25), U.live, x0.sub(x))),
      y = abs(z),
      side = sign(z),
      x1 = U.hull.y,
      B = U.hull.z,
      len = x1.sub(x0),
      way = U.way,
      /* along her side: the wash against the hull, most at the stem, wider and thinner aft */
      full = len.add(2 * W.PAD),
      hu = x.sub(x0).add(W.PAD).div(full),
      hb = texture(this.T.hull, vec2(hu, 0.5)).r.mul(B),
      d = y.sub(hb).max(0),
      aft = x1.sub(x).div(len).clamp(0, 1),
      beside = ss(-4, 4, x.sub(x0)).mul(one(ss(-1, 3, x.sub(x1)))),
      wide = mix(float(W.SKIRT[0]), float(W.SKIRT[1]), sqrt(aft)),
      thin = mix(float(1), float(W.SIDE), ss(0.02, 0.3, aft)),
      skirt = gone(d, wide).mul(thin).mul(beside),
      /* astern: the churned water, as wide as she is and slowly wider, its edges wandering; solid, then a
         lace, then only the slick */
      X = x0.sub(x),
      Xp = X.max(0),
      half = B.mul(sqrt(Xp.div(W.WIDEN)).mul(W.WIDE[1]).add(W.WIDE[0])),
      u = y.div(half).add(wob.sub(0.5).mul(0.3)),
      astern = ss(-2, 4, X),
      band = one(ss(0.6, 1.05, u)),
      // (the foam off her quarters: a line down either edge)
      e = u.sub(0.82).div(0.13),
      rim = exp(e.mul(e).negate()).mul(0.35),
      solid = gone(Xp, W.LEN[0]).mul(W.FOAM[0]),
      laced = gone(Xp, W.LEN[1]).mul(W.FOAM[1]),
      churned = band.add(rim).mul(solid.add(laced)).mul(astern),
      within = one(ss(0.75, 1.3, u)),
      calm = within.mul(gone(Xp, W.LEN[2])).mul(astern);
    /* The waves she makes: at a place X m astern of where they start and y m off her track there are two — a
       transverse one and a diverging one — each the wave that keeps up with her while running at an angle to
       her course whose tangent t solves 2·(y/X)·t² − t + y/X = 0; its phase there is
       k0·(X − y·t)·√(1 + t²) and its length 2π / (k0·(1 + t²)). Past y/X = 1/√8 (19.5° either side) there
       are none. */
    const kelvin = (from, gain) => {
      const Xk = from.sub(x),
        Xc = Xk.max(1),
        s = y.div(Xc),
        ins = one(s.mul(s).mul(8)),
        r = sqrt(ins.max(0)),
        s4 = s.max(0.02).mul(4),
        reach = ss(0, 25, Xk).mul(one(ss(W.REACH * 0.5, W.REACH, Xk))),
        fall = Xc.div(W.DECAY).add(1).pow(-0.4),
        // (a soft outer edge: the wedge does not end in a line)
        all = ss(-0.3, 0.1, ins).mul(reach).mul(fall).mul(gain).mul(way),
        out = { sx: float(0), sz: float(0), lift: float(0), crest: float(0), X: Xc };
      for (const div of [false, true]) {
        const t = (div ? r.add(1) : one(r)).div(s4),
          qq = sqrt(t.mul(t).add(1)),
          ph = Xk.sub(y.mul(t)).mul(qq).mul(U.k0),
          lam = float(TAU).div(U.k0.mul(qq).mul(qq)),
          seen = one(ss(0.2, 0.5, px.div(lam))),
          // (the diverging ones are hers toward the wedge's edge; near her track they are too short to live)
          lives = ss(2.5, 9, lam),
          part = div ? s.mul(2.83).min(1).mul(lives).mul(W.STEEP[1]) : float(W.STEEP[0]),
          a = all.mul(seen).mul(part),
          sn = sin(ph).mul(a).div(qq);
        out.sx = out.sx.add(sn);
        out.sz = out.sz.add(sn.mul(t).mul(side));
        out.lift = out.lift.add(cos(ph).mul(a));
        if (div) out.crest = cos(ph).mul(a).div(W.STEEP[1]);
      }
      return out;
    };
    const bow = kelvin(x1.sub(4), 1),
      stern = kelvin(x0.add(10), W.AFT),
      // the crests off her stem break, the first of them white
      breaks = gone(bow.X, W.BOW).mul(way),
      curl = ss(0.25, 0.7, bow.crest).mul(breaks),
      /* and her bow wave itself: a ridge of white water thrown off the stem to either side, further out and
         wider the further aft, and soon spent. The foam it leaves stays where it fell — in her frame it runs
         straight aft from where the ridge was when it made it (Xm m abaft the stem), thinning as it goes. */
      Xb = x1.sub(x).max(0),
      ya = Xb.mul(W.ARM[0]).add(W.ARM[1]),
      wa = Xb.mul(W.ARM[2]).add(W.ARM[1]),
      eb = y.sub(ya).div(wa),
      ahead = ss(0, 6, x1.sub(x)),
      ridge = exp(eb.mul(eb).negate()).mul(gone(Xb, W.ARM[3]).mul(1.25).min(1)),
      Xm = y.sub(W.ARM[1]).max(0).div(W.ARM[0]),
      since = Xb.sub(Xm).max(0),
      inside = one(ss(-1, 0, eb)),
      lasts = gone(since, W.ARM[4]).mul(inside),
      left = gone(Xm, W.ARM[3]).mul(lasts).mul(W.ARM[5]),
      arm = ridge.max(left).mul(ahead).mul(way).mul(way),
      wash = skirt.mul(way.mul(0.75).add(0.25)),
      boil = churned.mul(way.min(1)),
      foam = wash.max(boil).max(curl).max(arm),
      // the water she has beaten full of air: pale long after its foam has gone
      air = within.mul(gone(Xp, W.LEN[1])).mul(astern).mul(way.min(1)).max(foam.min(1));
    return {
      foam: foam.mul(alive),
      air: air.mul(alive),
      calm: calm.mul(alive),
      sx: bow.sx.add(stern.sx).mul(alive),
      sz: bow.sz.add(stern.sz).mul(alive),
      lift: bow.lift.add(stern.lift).mul(alive),
    };
  },

  /* the sea's material; `shadows`: it takes the shadows of the scene's lights */
  material(shadows) {
    const { Fn, texture, positionWorld, cameraPosition, output, vec2, vec3, vec4, float, mix, dot, pow } = THREE.TSL,
      { max, min, abs, sin, cos, exp, length, normalize, reflect, dFdx, dFdy, smoothstep: ss } = THREE.TSL,
      U = this.uniforms(),
      X = this.tex(),
      K = this.LOOK,
      C = this.comps,
      GEO = this.WAVES.geo,
      LAG = 0.95,
      lagC = Math.cos(LAG),
      lagS = Math.sin(LAG),
      di = [Math.cos(this.DIR), Math.sin(this.DIR)],
      one = v => float(1).sub(v),
      sq = (k, rate, off) => this.tile([1 / k, 0, 0, 1 / k], rate, off),
      PH = U.ph.flatMap(u => [u.x, u.y, u.z, u.w]);
    /* the color of the water at this pixel; lit: how much of the sun reaches it (1: all of it) */
    const water = lit => {
      const p = positionWorld.xz,
        // the place in the sea's own frame (the phases and the noises' offsets carry where the scene is in it)
        q = vec2(p.x.mul(U.turn.x).sub(p.y.mul(U.turn.y)), p.x.mul(U.turn.y).add(p.y.mul(U.turn.x))),
        // how much water a pixel covers here: a wave shorter than a few pixels is not drawn, it only roughens
        px = max(length(dFdx(p)), length(dFdy(p))),
        // (… and the lesser side of it: seen low over the water a pixel is long and narrow, and the foam's grain
        // still shows across it)
        pn = min(length(dFdx(p)), length(dFdy(p))),
        /* The sea is not a lattice: the short waves run in groups (stronger here, weaker there) and their
           crests wander — one soft noise bends where they are, another how high; each at two scales that
           share no period. Near the eye only the short ones: the long ones stay true to the table (`height`). */
        nA = texture(X.soft, q.mul(1 / 977).add(sq(977))),
        nB = texture(X.soft, q.mul(1 / 163).add(sq(163, 0.15, 0.4))),
        bend = nA.rg.sub(0.5).mul(30).add(nB.rg.sub(0.5).mul(10)),
        wk = this.hull ? this.wake(p, px, nB.a) : null,
        calm = wk ? wk.calm.clamp(0, 1) : float(0),
        // (in her wake the short waves are beaten flat)
        beaten = one(calm.mul(0.6)),
        group = nA.b.mul(0.75).add(nB.b.mul(0.55)).add(0.3).mul(beaten),
        qb = q.add(bend),
        /* … and far off the long ones are bent and grouped too: there nothing floats that could tell, and a few
           true waves seen low over the water are ruled lines from here to the horizon */
        farK = ss(1.2, 5, px),
        qf = q.add(bend.mul(farK)),
        groupF = mix(float(1), group, farK),
        sx = float(0).toVar(), // the slope, in the sea's frame
        sz = float(0).toVar(),
        lx = float(0).toVar(), // the slope the relief takes: the longer waves' above all
        lz = float(0).toVar(),
        pile = float(0).toVar(), // crests on crests: where the water breaks
        past = float(0).toVar(), // the same, a little behind the crest
        line = float(0).toVar(); // the short waves' crest lines: where in a breaking patch the foam lies
      for (let i = 0; i < C.length; i++) {
        const c = C[i],
          at = i < GEO ? qf : qb,
          kx = c.k * c.dx,
          kz = c.k * c.dz,
          ph = PH[i],
          big = clamp((c.L - 6) / 14, 0, 1),
          rel = 0.25 + 0.75 * big * big * (3 - 2 * big),
          f = one(ss(c.L / 7, c.L / 2.5, px)),
          // (a wave a few pixels long cannot say where it breaks: its crests were a static of dashes one pixel
          // wide. It still lifts the water it rides on, by its mean — the longer waves say where the foam is)
          fb = one(ss(c.L / 7, c.L / 3.5, px)),
          th = at.x.mul(kx).add(at.y.mul(kz)).sub(ph),
          s = sin(th),
          k = cos(th),
          a = (i < GEO ? groupF : group).mul(c.kA),
          ka = k.mul(f).mul(a);
        sx.addAssign(ka.mul(c.dx));
        sz.addAssign(ka.mul(c.dz));
        lx.addAssign(ka.mul(c.dx * rel));
        lz.addAssign(ka.mul(c.dz * rel));
        pile.addAssign(mix(float(K.unseen), s, fb).mul(a));
        past.addAssign(mix(float(K.unseen), s.mul(lagC).add(k.mul(lagS)), fb).mul(a));
        if (i >= K.lines[0] && i <= K.lines[1]) line.assign(max(line, pow(s.mul(0.5).add(0.5), K.lines[2]).mul(fb)));
      }
      // small ripples from a picture, two layers crossing; their mipmaps let them go by themselves far off
      const r1 = texture(X.ripple, q.mul(1 / 13).add(sq(13, 1))),
        r2 = texture(X.ripple, q.mul(1 / 5.3).add(sq(5.3, -1.7, 0.31))),
        // (the wind comes in patches: ruffled here, slack there)
        gust = nA.a,
        still = one(calm.mul(0.8)).mul(gust.add(0.5)),
        rip = r1.rg.sub(0.5).mul(0.5).add(r2.rg.sub(0.5).mul(0.3)).mul(still).mul(K.rip),
        amp = U.amp,
        tall = wk ? pile.mul(amp).add(wk.lift.mul(0.6)) : pile.mul(amp),
        // the slopes in the scene's frame again, with the ship's own waves
        back = (ax, az) => [ax.mul(U.turn.x).add(az.mul(U.turn.y)), az.mul(U.turn.x).sub(ax.mul(U.turn.y))],
        [gx, gz] = back(sx.mul(amp), sz.mul(amp)),
        [hx, hz] = back(lx.mul(amp), lz.mul(amp)),
        [rx, rz] = back(rip.x, rip.y),
        wx = wk ? gx.add(wk.sx) : gx,
        wz = wk ? gz.add(wk.sz) : gz,
        vx = wk ? hx.add(wk.sx) : hx,
        vz = wk ? hz.add(wk.sz) : hz,
        ny = one(tall.mul(this.Q)).max(0.3),
        N = normalize(vec3(wx.add(rx).negate(), ny, wz.add(rz).negate())),
        toEye = cameraPosition.sub(positionWorld),
        dist = length(toEye),
        V = toEye.div(dist),
        R0 = reflect(V.negate(), N),
        // a mirror never shows what is under the horizon
        R = normalize(vec3(R0.x, abs(R0.y).add(this.SKY_MIN), R0.z)),
        facing = max(dot(N, V), 0),
        // (ruffled water mirrors less of the sky than slack water does)
        ruffle = one(gust.sub(0.5).mul(K.gust)),
        fres = pow(one(facing), 5).mul(0.98).add(0.02).mul(ruffle);
      /* the water itself. Relief: a face turned to the sun is brighter, one turned away darker — measured
         against level water, with the sun taken lower than it is, so that the waves read from straight above
         too. The light comes through where crests stand up; churned water is full of air, paler and greener. */
      const low = normalize(vec3(U.sun.x, 0.3, U.sun.z)),
        // (the longer waves' slope above all: the short ones' would be a corduroy, the ripples' a grain)
        Nw = normalize(vec3(vx.add(rx.mul(0.25)).negate(), 1, vz.add(rz.mul(0.25)).negate())),
        relief = dot(Nw, low).sub(low.y).mul(K.relief).clamp(-0.55, 0.9),
        up = ss(0.06, 0.26, tall),
        green = wk ? max(up.mul(0.35), wk.foam.clamp(0, 1).mul(0.6)) : up.mul(0.35),
        slick = mix(U.deep, U.through, calm.mul(0.16)),
        shade = lit.mul(K.shade).add(1 - K.shade),
        body = mix(slick, U.through, green).mul(relief.mul(U.reliefK).add(1)).mul(shade),
        // what it mirrors, and the sun's path: narrow near, wider where the sea blurs into the distance
        sky = mix(U.skyMid, U.skyTop, pow(R.y.mul(1.6).min(1), 0.6)),
        rough = ss(0.4, 6, px),
        gl = max(dot(R, U.sun), 0),
        sharp = pow(gl, mix(float(900), float(90), rough)).mul(mix(float(7), float(0.9), rough)),
        path = sharp.add(pow(gl, 24).mul(0.06).mul(rough)),
        c = mix(body, sky, fres).toVar();
      c.addAssign(U.light.mul(path).mul(lit).mul(K.path));
      /* foam. Where crests pile up past what the sea can carry, it breaks; in such a patch the foam lies along
         the short waves' crests, torn by a lace of holes — streaks, not blobs. Behind the crest older foam
         trails as lace alone. */
      // (the lace's holes are long the way the crests lie: the foam tears into streaks along them)
      const along = vec2(q.x.mul(di[0]).add(q.y.mul(di[1])), q.y.mul(di[0]).sub(q.x.mul(di[1]))),
        laceAt = this.tile([di[0] / 24, di[1] / 24, -di[1] / 90, di[0] / 90], 0.4),
        lace = texture(X.fine, along.mul(vec2(1 / 24, 1 / 90)).add(laceAt)).g,
        fn = texture(X.fine, q.mul(1 / 5.1).add(sq(5.1, -1))),
        grain = fn.r,
        churn = fn.g,
        at = U.foamAt,
        tip = tall.add(grain.sub(0.5).mul(0.08)).sub(calm.mul(0.12)),
        breaking = ss(at, at.add(0.09), tip),
        // (crisp edges: foam is there or it is not; only its thickness is soft)
        hatch = ss(0.36, 0.46, line.mul(lace.mul(0.8).add(0.5)).add(breaking.mul(K.patch))),
        // (from afar those crest lines are a hatching, a static of dashes: there a whitecap is the heart of its
        // patch, whole, with a torn edge)
        // (… thick in its middle, thinner to its rim)
        rim = ss(at.add(K.heart[1]), at.add(K.heart[1] * 2.5), tip)
          .mul(0.4)
          .add(0.6),
        heart = ss(at.add(K.heart[0]), at.add(K.heart[1]), tip.add(lace.sub(0.5).mul(0.07))).mul(rim),
        cap = mix(breaking.mul(hatch), heart, ss(0.22, 0.9, px)),
        oldAt = at.mul(0.75),
        trail = ss(oldAt, oldAt.add(0.12), past.mul(amp)),
        // (far off the lace is finer than a pixel, and cut by a threshold it was a static of dashes: there old
        // foam is a veil over the water, not lines)
        veil = ss(0.35, 1.6, px),
        holes = mix(ss(0.42, 0.58, lace.mul(r1.a.mul(0.5).add(0.6)).mul(K.old)), float(K.veil), veil),
        // seen from near, a whitecap is solid only along its crests: between them the same fine lace tears it
        rag = ss(0.46, 0.54, breaking.mul(churn.add(0.38)).add(line.mul(0.12))),
        torn = mix(rag, float(1), ss(0.1, 0.45, pn)),
        fresh = cap.mul(torn).mul(grain.mul(0.3).add(0.8)),
        older = trail.mul(holes).mul(grain.mul(0.4).add(0.3)),
        sea = max(fresh, older).mul(one(ss(4, 16, px)));
      let white = sea;
      if (wk) {
        /* the ship's foam: solid where it is fresh, torn as it thins — by a grain of its own that runs aft with
           the water, long the way she goes, and near the eye by the fine lace too */
        const S = this.WAKE.STREAK,
          st = texture(X.fine, vec2(p.x.div(S[0]), p.y.div(S[1])).add(U.run)),
          rough2 = st.g.mul(0.45).add(st.b.mul(0.3)).add(churn.mul(0.25)).add(nB.a.mul(0.4)),
          thick = ss(0.36, 0.6, wk.foam.mul(rough2.mul(0.9).add(0.5))).mul(grain.mul(0.25).add(0.8)),
          // (… which from afar is only a paler white)
          frayed = mix(ss(0.3, 0.5, wk.foam.mul(churn.add(0.45))), float(1), ss(0.1, 0.45, pn)),
          // (… and not one flat white: whole only where it is thick, a film over the pale water where it thins)
          film = ss(0.45, 1.15, wk.foam.mul(rough2.add(0.55)))
            .mul(1 - K.film)
            .add(K.film);
        white = max(sea, thick.mul(frayed).mul(film));
        // under it the water is milky with air, and mirrors little
        c.assign(mix(c, U.milk.mul(relief.mul(0.3).add(1)).mul(shade), wk.air.mul(K.milk)));
      }
      const whiteK = white.clamp(0, 1),
        foam = U.foam.mul(relief.mul(0.25).add(1)).mul(lit.mul(0.45).add(0.55));
      c.assign(mix(c, foam, whiteK));
      // the haze of the distance: the color the sky has at the horizon; far off the sheet ends in it
      const haze = one(exp(dist.div(U.mist).pow(this.MIST[1]).negate())),
        edge = ss(this.FAR[0], this.FAR[1], dist);
      return mix(c, U.haze, max(haze, edge));
    };
    const m = new THREE.NodeMaterial();
    m.fog = false;
    // (nothing of the scene's own lighting: no environment is read for it)
    m.setupEnvironment = () => null;
    if (!shadows) {
      m.colorNode = Fn(() => water(float(1)))();
      return m;
    }
    /* The scene's lights are asked for one thing only: how much of each is shadowed here — that is all the
       lighting gives out, and the material's output makes the color of it. Not in the lighting model itself:
       a uniform met only there is written once and never again (three r187), and the sea stood still. */
    class Shade extends THREE.LightingModel {
      constructor() {
        super();
        this.lit = float(1).toVar('seaLit');
      }
      direct({ lightNode }) {
        if (lightNode.shadowNode) this.lit.mulAssign(lightNode.shadowNode);
      }
      finish({ context }) {
        context.outgoingLight.rgb.assign(vec3(this.lit));
      }
    }
    m.lights = true;
    /* The ship's shadow lies on waves: its edge is broken by them (it was a polygon drawn with a ruler). With low graphics it stays so */
    if (typeof PREFS !== 'object' || PREFS.now.quality !== 'low') {
      const at = k => vec2(positionWorld.x.div(k), positionWorld.z.div(k)).add(U.run),
        far = texture(X.fine, at(61)).gb.sub(0.5).mul(22),
        near = texture(X.fine, at(17)).bg.sub(0.5).mul(9),
        by = far.add(near);
      m.receivedShadowPositionNode = positionWorld.add(vec3(by.x, 0, by.y));
    }
    m.setupLightingModel = () => new Shade();
    m.outputNode = Fn(() => vec4(water(output.r), 1))();
    return m;
  },
  /* the sea as a mesh, level at its own y = 0 (put it where the sea is). o: { sky: { top, mid }, sun: a vector
     toward it, light: its color, power: × that, shadows: false for none, size: m across } */
  mesh(o) {
    o = o || {};
    const shadows = o.shadows !== false,
      size = o.size || this.SIZE,
      mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), this.material(shadows));
    if (o.sky) this.sky(o.sky.top, o.sky.mid);
    if (o.sun) this.light(o.sun, o.light, o.power);
    this.sync();
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = shadows;
    return mesh;
  },
};
SEA.init();
