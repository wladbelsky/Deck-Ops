'use strict';
/* The attack on the ship as it is seen in 3D (js/mission.js has the rules: `S.raid`): missiles low over the sea, the
   ship's guns and her own missiles against them, what is stopped and what hits. For js/deck3d.js.
   Whoever may fire is in `RAID.ships`: { guns: [[x, y, z]], boxes: [[x, y, z]] } in the deck's frame — the carrier's
   are where her model has them; an escort adds its own (stage 7.8). */
const RAID = (() => {
  const edge = (sgn, x) => {
    const C = sgn > 0 ? DECK.STARBOARD : DECK.PORT;
    for (let i = 1; i < C.length; i++)
      if (x <= C[i][0]) return lerp(C[i - 1][1], C[i][1], (x - C[i - 1][0]) / (C[i][0] - C[i - 1][0]));
    return C[C.length - 1][1];
  };
  /* (tools/blender/ship_island.py: a platform out of her side, a gun's muzzle over it, a box of missiles) */
  const gun = (sgn, x, out) => [x + 0.3, -4.9, edge(sgn, x) + sgn * (out - 2.3)],
    box = (sgn, x, out) => [x + 1, -4.3, edge(sgn, x) + sgn * (out - 4.3)];
  const ships = [
    {
      guns: [gun(-1, 17, 5.5), gun(1, 274, 4.6), gun(-1, 226, 4.5), gun(1, 92, 4.2)],
      boxes: [box(1, 15, 5), box(-1, 270, 4.6)],
    },
  ];
  /* tracers: at most so many, m/s, s they burn, m long, m wide, a gun's rounds a second; m at which guns open up */
  const TR = { max: 420, v: 950, life: 1.5, long: 26, wide: 0.16, rate: 55, open: 1500 };
  /* how long her own missile takes to its target, s */
  const SAM = 5.5;
  const FIRE = { life: 1, hex: 0xff8a2a, a: 0.95, glow: 1 },
    WHITE = { life: 0.5, hex: 0xfff1c8, a: 1, glow: 1 },
    SMOKE = { life: 5, hex: 0x1d1c1c, a: 0.6 },
    TRAIL = { life: 2.2, hex: 0xe4e6e8, a: 0.4 };
  let mesh = null,
    pos = null,
    col = null,
    bodies = [],
    tpl = null,
    own = null,
    raid = null,
    /* which of its shots have had their end drawn, and where a missile of hers was last */
    seen = {};
  const rounds = [],
    embers = [];

  function make(scene, missile) {
    tpl = missile;
    own = scene;
    const g = new THREE.BufferGeometry();
    pos = new THREE.BufferAttribute(new Float32Array(TR.max * 18), 3);
    col = new THREE.BufferAttribute(new Float32Array(TR.max * 24), 4);
    pos.setUsage(THREE.DynamicDrawUsage);
    col.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pos);
    g.setAttribute('color', col);
    const m = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
      c = THREE.TSL.attribute('color', 'vec4');
    m.colorNode = c.rgb;
    m.opacityNode = c.a;
    mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    mesh.visible = false;
    scene.add(mesh);
  }
  /* the i-th body there is: a missile out of the weapons' file */
  function body(i) {
    while (bodies.length <= i) {
      const b = new THREE.Group();
      if (tpl) for (const m of tpl.children) if (m.isMesh) b.add(new THREE.Mesh(m.geometry, m.material));
      b.rotation.order = 'YZX';
      b.visible = false;
      own.add(b);
      bodies.push(b);
    }
    return bodies[i];
  }
  function stand(b, x, y, z, h, pitch) {
    b.visible = true;
    b.position.set(x, y, z);
    b.rotation.set(0, -h, pitch || 0);
  }
  /* a burst of fire and smoke, r m across */
  function burst(T, x, y, z, r, many) {
    for (let i = 0; i < many; i++) {
      const a = T.rnd() * TAU,
        v = r * (0.4 + T.rnd());
      WHITE.life = 0.25 + 0.3 * T.rnd();
      FIRE.life = 0.5 + 0.9 * T.rnd();
      T.puff(
        x,
        y,
        z,
        Math.cos(a) * v,
        v * T.rnd(),
        Math.sin(a) * v,
        r * (0.16 + 0.3 * T.rnd()),
        r * 0.9,
        i % 3 ? FIRE : WHITE
      );
      if (i % 3 === 0 && rounds.length < TR.max) {
        /* bits that fly off burning */
        const u = r * (3 + 5 * T.rnd());
        rounds.push({
          x,
          y,
          z,
          vx: Math.cos(a) * u,
          vy: u * (0.3 + 0.9 * T.rnd()),
          vz: Math.sin(a) * u,
          t: 0,
          tail: 0.09,
          life: 1 + 1.4 * T.rnd(),
        });
      }
      if (i % 2)
        T.puff(
          x,
          y + r * 0.3,
          z,
          Math.cos(a) * v * 0.4 - 6,
          3 + 4 * T.rnd(),
          Math.sin(a) * v * 0.4,
          r * 0.5,
          r * 0.55,
          SMOKE
        );
    }
  }

  /* one frame: `now` the game's time shown, `dt` of it since the last; T: { puff, rnd, eye (the camera), point (a
     light at night), shake } */
  function draw(S, now, dt, T) {
    const R = S.raid;
    let used = 0;
    if (R !== raid) {
      raid = R;
      seen = {};
    }
    if (R) {
      const near = [];
      R.shots.forEach((s, i) => {
        const p = MISSION.missile(R, i, now);
        if (p) {
          stand(body(used++), p.x, p.y, p.z, p.h, 0);
          near.push(p);
          if (dt) {
            TRAIL.life = 1.2 + T.rnd();
            T.puff(p.x, p.y, p.z, 0, 0.4, 0, 0.5, 1.6, TRAIL);
            WHITE.life = 0.12;
            T.puff(p.x - Math.cos(p.h) * 2.4, p.y, p.z - Math.sin(p.h) * 2.4, 0, 0, 0, 0.9, 0, WHITE);
          }
          T.point(p.x, p.y + 2, p.z, 0xffb46a, 90, 40);
        }
        /* one of hers goes up against every other that is stopped */
        if (!s.hit && s.sam) {
          const u = (now - (s.t - SAM)) / SAM;
          if (u > 0 && u < 1) {
            const from = side(R, ships[0].boxes),
              to = MISSION.missile(R, i, s.t - 0.01);
            if (to) {
              const v = u * u * (0.35 + 0.65 * u),
                x = lerp(from[0], to.x, v),
                y = lerp(from[1], to.y, v) + 150 * Math.sin(Math.PI * Math.min(1, u * 1.02)) * (1 - 0.3 * u),
                z = lerp(from[2], to.z, v);
              stand(body(used++), x, y, z, Math.atan2(to.z - from[2], to.x - from[0]), 1.2 * Math.cos(Math.PI * u));
              /* its smoke, a puff every few metres since the last frame */
              const o = seen['s' + i] || from,
                n = dt ? Math.min(12, Math.ceil(Math.hypot(x - o[0], y - o[1], z - o[2]) / 5)) : 0;
              for (let k = 0; k < n; k++) {
                const f = (k + T.rnd()) / n;
                TRAIL.life = 2 + 1.5 * T.rnd();
                T.puff(
                  lerp(o[0], x, f),
                  lerp(o[1], y, f),
                  lerp(o[2], z, f),
                  T.rnd() - 0.5,
                  0,
                  T.rnd() - 0.5,
                  1.6,
                  1.3,
                  TRAIL
                );
              }
              seen['s' + i] = [x, y, z];
              T.point(x, y, z, 0xffc88a, 300, 60);
            }
          }
        }
        /* its end */
        if (now >= s.t && !seen[i]) {
          seen[i] = 1;
          /* (come back to after a jump of the clock: it is over) */
          if (now - s.t < 1.5) {
            const e = MISSION.missile(R, i, s.t - 0.01);
            if (e && s.hit) {
              burst(T, e.x, e.y + 2, e.z, 9, 46);
              T.shake(1);
              embers.push({ x: e.x, y: e.y, z: e.z, r: 2.2, until: now + 26 });
              const at = place(S, s);
              if (at) {
                burst(T, at.x, 1, at.z, 4, 16);
                embers.push({ x: at.x, y: 0.5, z: at.z, r: 1.3, until: now + 14 });
              }
            } else if (e) burst(T, e.x, e.y + 3, e.z, 6, 26);
          }
        }
      });
      /* the guns on the side it comes from, at the nearest of them */
      if (dt && near.length) {
        near.sort((a, b) => a.d - b.d);
        const q = near[0];
        if (q.d < TR.open)
          for (const ship of ships)
            for (const [x, y, z] of ship.guns) {
              if (z * R.side < 0) continue;
              for (let n = TR.rate * dt + T.rnd(); n >= 1; n--) {
                if (rounds.length >= TR.max) break;
                const t = Math.hypot(q.x - x, q.z - z) / (TR.v + 270),
                  ax = q.x + Math.cos(q.h) * 270 * t - x,
                  ay = q.y - y,
                  az = q.z + Math.sin(q.h) * 270 * t - z,
                  d = Math.hypot(ax, ay, az) || 1,
                  w = 0.012;
                rounds.push({
                  x,
                  y,
                  z,
                  vx: (ax / d + (T.rnd() - 0.5) * w) * TR.v,
                  vy: (ay / d + (T.rnd() - 0.4) * w) * TR.v,
                  vz: (az / d + (T.rnd() - 0.5) * w) * TR.v,
                  t: T.rnd() * dt,
                });
              }
              WHITE.life = 0.06;
              T.puff(x + 0.5, y, z + R.side * 0.8, 0, 0, 0, 0.7 + 0.5 * T.rnd(), 0, WHITE);
              T.point(x, y + 1, z + R.side * 2, 0xffd08a, 60 + 60 * T.rnd(), 26);
            }
      }
    }
    for (let i = used; i < bodies.length; i++) bodies[i].visible = false;
    if (dt)
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        if (now > e.until || now < e.until - 60) {
          embers.splice(i, 1);
          continue;
        }
        for (let n = 26 * dt + T.rnd(); n >= 1; n--) {
          FIRE.life = 0.4 + 0.5 * T.rnd();
          SMOKE.life = 3 + 3 * T.rnd();
          T.puff(
            e.x + (T.rnd() - 0.5) * e.r * 2,
            e.y,
            e.z + (T.rnd() - 0.5) * e.r,
            -2,
            3 + 2 * T.rnd(),
            0,
            e.r * 0.5,
            0.6,
            FIRE
          );
          T.puff(e.x, e.y + e.r, e.z, -6 - 3 * T.rnd(), 3.5 + 2 * T.rnd(), T.rnd() - 0.5, e.r * 0.9, 2.2, SMOKE);
        }
      }
    trace(dt, T.eye);
  }
  const side = (R, list) => list.find(p => p[2] * R.side > 0) || list[0];
  /* where on deck the hit is felt */
  function place(S, s) {
    const n = s.id && DECK.nodes[s.id];
    if (n) return { x: n.x, z: n.y };
    const a = s.ac === undefined ? null : S.ac[s.ac];
    return a && a.at ? { x: a.x, z: a.y } : null;
  }
  /* the tracers: thin quads along their way that face the eye */
  function trace(dt, eye) {
    const P = pos.array,
      K = col.array;
    let n = 0;
    for (let i = rounds.length - 1; i >= 0; i--) {
      const q = rounds[i];
      q.t += dt;
      const life = q.life || TR.life;
      if (q.t > life) {
        rounds.splice(i, 1);
        continue;
      }
      const x = q.x + q.vx * q.t,
        y = q.y + q.vy * q.t - 4.9 * q.t * q.t,
        z = q.z + q.vz * q.t,
        k = Math.min(q.tail || TR.long / TR.v, q.t),
        bx = x - q.vx * k,
        by = y - q.vy * k,
        bz = z - q.vz * k,
        ex = eye.x - x,
        ey = eye.y - y,
        ez = eye.z - z,
        d = Math.hypot(ex, ey, ez);
      let sx = q.vy * ez - q.vz * ey,
        sy = q.vz * ex - q.vx * ez,
        sz = q.vx * ey - q.vy * ex;
      const l = Math.hypot(sx, sy, sz) || 1,
        w = Math.max(TR.wide, d * 0.0009);
      sx *= w / l;
      sy *= w / l;
      sz *= w / l;
      const V = [bx - sx, by - sy, bz - sz, bx + sx, by + sy, bz + sz, x + sx, y + sy, z + sz];
      P.set(V, n * 18);
      P.set([V[0], V[1], V[2], V[6], V[7], V[8], x - sx, y - sy, z - sz], n * 18 + 9);
      const a = 1 - q.t / life;
      for (let c = 0; c < 6; c++) {
        const tail = c === 0 || c === 1 || c === 3;
        K.set([1.9, 1.05, 0.45, tail ? 0 : a], n * 24 + c * 4);
      }
      n++;
    }
    mesh.visible = n > 0;
    if (!n) return;
    pos.needsUpdate = col.needsUpdate = true;
    mesh.geometry.setDrawRange(0, n * 6);
  }
  return {
    ships,
    make,
    draw,
    /* (for the tests) */
    count: () => ({ rounds: rounds.length, embers: embers.length, bodies: bodies.filter(b => b.visible).length }),
    /* another day: nothing of the last one flies on */
    clear() {
      rounds.length = embers.length = 0;
      raid = null;
      for (const b of bodies) b.visible = false;
    },
  };
})();
