'use strict';
/* The north (stage 7.10.2): ice on the water and the northern lights, for js/deck3d.js. The floes lie still in the sea's own
   frame (js/sea.js: `SEA.at`, `SEA.head`), so they go by as the ship steams and swing as it turns. It is one square of them
   that goes round and round; where the ship and its escorts go they are pushed aside, and the way stays open astern.
   `make(scene, sun, hemi, level, haze)` once; `draw(on, light, now)` every frame: is it the north, how clearly the lights
   are seen (0 … 1); `share(k)` — fewer of them on a slower computer; `count` for the tests.
   Axes as in the scene: x from the stern to the bow, z to starboard. */
const NORTH = (() => {
  /* the square, m; how many floes, how large (m, half across, most are small); bergs, how high, and how far off they keep */
  const FIELD = { size: 3500, n: 660, r: [4, 48], gone: [1420, 1720] },
    BERG = { n: 6, h: [14, 34], keep: [430, 620] },
    /* half the lane a ship breaks, from where ahead of its bow it begins (m) */
    LANE = { ship: 30, escort: 17, ahead: 70 };
  /* the lights: how far off, how high they hang and how high they reach, how much of the horizon they take (rad), how bright */
  const LIGHTS = { r: 5500, y: [90, 2900], arc: 5.2, power: 0.8, green: 0x2fe08a, violet: 0x7a4ad0 };
  let floes = [],
    bergs = null,
    lights = null,
    level = 0,
    part = 1,
    seen = 0,
    U = null;
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* a floe: a flat piece with a broken edge, snow on it and blue ice at its sides; about 1 across its half */
  function plate(seed) {
    const o = { rs: seed },
      n = 11,
      rim = Array.from({ length: n }, (_, i) => {
        const a = ((i + 0.6 * (chance(o) - 0.5)) / n) * TAU,
          r = 0.68 + 0.32 * chance(o);
        return [Math.cos(a) * r, Math.sin(a) * r];
      }).flatMap(([x, z], i, all) => {
        /* (broken once more between two corners: a smooth polygon looked cut out of paper) */
        const [u, v] = all[(i + 1) % n],
          k = 0.35 + 0.3 * chance(o),
          r = 0.86 + 0.2 * chance(o);
        return [
          [x, z],
          [(x + (u - x) * k) * r, (z + (v - z) * k) * r],
        ];
      }),
      pos = [],
      col = [],
      put = (p, c) => {
        pos.push(...p);
        col.push(...c);
      },
      snow = () => {
        const k = 0.8 + 0.12 * chance(o);
        return [k * 0.95, k * 0.985, k];
      },
      blue = [0.3, 0.52, 0.6],
      /* (a ridge where two pieces were driven together) */
      top = (x, z) => 0.05 + 0.07 * Math.max(0, 1 - Math.abs(x * 0.8 + z * 0.6 - 0.1) * 6);
    /* (a color to each corner, shared by the pieces that meet there: with one to a piece the fan they make was seen) */
    const heart = snow(),
      edge = rim.map(() => snow().map((c, k) => c * [0.86, 0.95, 1][k]));
    for (let i = 0; i < rim.length; i++) {
      const [x, z] = rim[i],
        [u, v] = rim[(i + 1) % rim.length],
        a = [x * 0.93, top(x, z), z * 0.93],
        b = [u * 0.93, top(u, v), v * 0.93];
      put([0, top(0, 0), 0], heart);
      put(b, edge[(i + 1) % rim.length]);
      put(a, edge[i]);
      for (const p of [a, b, [u, -0.05, v], a, [u, -0.05, v], [x, -0.05, z]])
        put(p, p[1] < 0 ? blue : [0.55, 0.75, 0.82]);
    }
    return solid(pos, col);
  }
  /* a berg: a broken block, 1 high */
  function block(seed) {
    const o = { rs: seed },
      n = 9,
      rings = [
        [1.25, -0.1],
        [1.1, 0.25],
        [0.8, 0.62],
        [0.3, 1],
      ].map(([r, y]) =>
        Array.from({ length: n }, (_, i) => {
          const a = ((i + 0.5 * (chance(o) - 0.5)) / n) * TAU,
            k = r * (0.72 + 0.5 * chance(o));
          return [Math.cos(a) * k * 1.5, y * (y > 0 ? 0.75 + 0.4 * chance(o) : 1), Math.sin(a) * k];
        })
      ),
      pos = [],
      col = [];
    const tri = (...list) => {
      const k = 0.62 + 0.26 * chance(o);
      for (const p of list) {
        pos.push(...p);
        col.push(k * 0.86, k * 0.96, k);
      }
    };
    for (let j = 0; j < rings.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const a = rings[j][i],
          b = rings[j][(i + 1) % n],
          c = rings[j + 1][i],
          d = rings[j + 1][(i + 1) % n];
        tri(a, c, b);
        tri(b, c, d);
      }
    const top = rings[rings.length - 1];
    for (let i = 0; i < n; i++) tri(top[i], [0, 0.95, 0], top[(i + 1) % n]);
    return solid(pos, col);
  }
  function solid(pos, col) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }

  /* the northern lights: curtains on a wall far off, brighter at their feet, in rays that wander */
  function curtains() {
    const T = THREE.TSL,
      L = LIGHTS,
      n = 48,
      pos = [],
      uv = [],
      ix = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < 2; j++) {
        const a = (i / n - 0.5) * L.arc;
        pos.push(Math.cos(a) * L.r, L.y[j], Math.sin(a) * L.r);
        uv.push(i / n, j);
        if (i < n && !j) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    const m = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
      u = T.uv(),
      t = U.time,
      soft = (x, y) => T.texture(SEA.T.soft, T.vec2(x, y));
    const curtain = (at, foot, wave, seed) => {
      const fold = soft(u.x.mul(at).add(t.mul(0.0021)).add(seed), t.mul(0.0032).add(seed)).r,
        d = u.y.sub(fold.mul(wave).add(foot)),
        rays = soft(u.x.mul(at * 13).add(t.mul(0.011)), t.mul(0.004).add(seed * 3)).g,
        patch = T.smoothstep(0.36, 0.66, soft(u.x.mul(at * 0.8).sub(t.mul(0.0028)), seed * 5).b);
      return {
        k: T.smoothstep(0, 0.035, d).mul(d.mul(-4.6).exp()).mul(rays.mul(1.5).sub(0.25).clamp(0.12, 1)).mul(patch),
        d,
      };
    };
    const a = curtain(1.7, 0, 0.3, 0.13),
      b = curtain(2.7, 0.08, 0.34, 0.61),
      hue = c => T.mix(T.color(LIGHTS.green), T.color(LIGHTS.violet), T.smoothstep(0.1, 0.5, c.d)).mul(c.k),
      ends = T.smoothstep(0, 0.12, u.x)
        .mul(T.smoothstep(1, 0.88, u.x))
        .mul(T.smoothstep(1, 0.75, u.y));
    m.colorNode = hue(a).add(hue(b).mul(0.6)).mul(ends).mul(U.lights).mul(LIGHTS.power);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(166, 0, 0);
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    mesh.visible = false;
    return mesh;
  }

  const sink = sea => (level = sea);
  function make(scene, sun, hemi, sea, haze) {
    const T = THREE.TSL,
      o = { rs: 71020 };
    level = sea;
    U = { time: T.uniform(0), lights: T.uniform(0) };
    const ice = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
    haze(ice);
    /* (the lamps on deck do not reach it, and it asks for none) */
    ice.lightsNode = T.lights([sun, hemi]);
    const each = Math.floor(FIELD.n / 3);
    floes = [5, 17, 29].map(seed => {
      const mesh = new THREE.InstancedMesh(plate(seed), ice, each);
      mesh.at = Array.from({ length: each }, () => {
        const k = chance(o) ** 2.4;
        return {
          x: chance(o) * FIELD.size,
          z: chance(o) * FIELD.size,
          r: lerp(FIELD.r[0], FIELD.r[1], k),
          turn: chance(o) * TAU,
          long: 0.7 + 0.6 * chance(o),
          ph: chance(o) * TAU,
        };
      });
      return mesh;
    });
    bergs = new THREE.InstancedMesh(block(43), ice, BERG.n);
    bergs.at = Array.from({ length: BERG.n }, () => ({
      x: chance(o) * FIELD.size,
      z: chance(o) * FIELD.size,
      r: lerp(BERG.h[0], BERG.h[1], chance(o)),
      turn: chance(o) * TAU,
      long: 0.8 + 0.5 * chance(o),
      ph: 0,
    }));
    for (const mesh of [...floes, bergs]) {
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.receiveShadow = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);
    }
    lights = curtains();
    scene.add(lights);
  }

  const at = { x: 0, z: 0 };
  /* where a floe of the field is in the scene now: the square goes round about the ship's middle */
  function where(q, c, s) {
    const S = FIELD.size,
      half = S / 2,
      wrap = v => ((((v + half) % S) + S) % S) - half,
      /* (the ship's middle in the sea's frame) */
      dx = wrap(q.x - SEA.at.x - 166 * c),
      dz = wrap(q.z - SEA.at.z - 166 * s);
    at.x = 166 + dx * c + dz * s;
    at.z = -dx * s + dz * c;
    return Math.hypot(dx, dz);
  }
  /* a lane `half` m to either side of a ship whose bow is at `bow`: the ice is pushed out of it, and stays out astern for
     `back` m */
  function aside(x, z, r, bow, mid, half, back) {
    if (x > bow + LANE.ahead || x < bow - back - 200) return z;
    const d = z - mid,
      k = smooth(bow + LANE.ahead, bow - 10, x) * smooth(bow - back - 200, bow - back, x),
      w = (half + r) * k;
    return Math.abs(d) > w * 3
      ? z
      : mid + (d < 0 ? -1 : 1) * Math.sqrt(d * d + w * w * (1 - Math.min(1, Math.abs(d) / (w * 3 + 1e-6))));
  }
  let tmp = null;
  function draw(on, light, now) {
    seen = 0;
    if (!lights) return;
    U.time.value = now % 5000;
    U.lights.value = on ? light : 0;
    lights.visible = on && light > 0.01;
    /* (as the sun does: the world turns about the ship) */
    lights.rotation.y = SEA.head + 1.2;
    for (const mesh of [...floes, bergs]) mesh.visible = on;
    if (!on) return;
    tmp = tmp || new THREE.Object3D();
    const c = Math.cos(SEA.head),
      s = Math.sin(SEA.head);
    for (const mesh of floes) {
      const n = Math.round(mesh.at.length * part);
      for (let i = 0; i < n; i++) {
        const q = mesh.at[i],
          d = where(q, c, s);
        let z = aside(at.x, at.z, q.r, 333, 0, LANE.ship, 1500);
        for (const e of FLEET.company) z = aside(at.x, z, q.r, e.x + 78, e.z, LANE.escort, 420);
        const k = 1 - smooth(FIELD.gone[0], FIELD.gone[1], d);
        tmp.position.set(at.x, level + 0.25 * Math.sin(now * 0.7 + q.ph) * SEA.amp, z);
        tmp.rotation.set(0.012 * Math.sin(now * 0.5 + q.ph), q.turn - SEA.head, 0.012 * Math.cos(now * 0.43 + q.ph));
        /* (a large one is not much thicker) */
        tmp.scale.set(q.r * q.long * k, (5 + q.r * 0.35) * k, q.r * k);
        if (k > 0.01) seen++;
        else tmp.scale.setScalar(1e-6);
        tmp.updateMatrix();
        mesh.setMatrixAt(i, tmp.matrix);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
    }
    bergs.at.forEach((q, i) => {
      const d = where(q, c, s),
        /* (one that would lie in the ship's way is not there) */
        k = (1 - smooth(FIELD.gone[0], FIELD.gone[1], d)) * smooth(BERG.keep[0], BERG.keep[1], Math.abs(at.z));
      tmp.position.set(at.x, level - 0.5, at.z);
      tmp.rotation.set(0, q.turn - SEA.head, 0);
      tmp.scale.setScalar(Math.max(1e-6, q.r * k));
      tmp.updateMatrix();
      bergs.setMatrixAt(i, tmp.matrix);
    });
    bergs.instanceMatrix.needsUpdate = true;
  }
  return {
    make,
    sink,
    draw,
    aside,
    share(k) {
      part = k;
    },
    get count() {
      return { floes: seen, lights: !!lights && lights.visible };
    },
  };
})();
