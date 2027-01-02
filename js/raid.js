'use strict';
/* The attack on the ship as it is seen in 3D (js/mission.js has the rules: `S.raid`): missiles low over the sea, the
   ship's guns and her own missiles against them, what is stopped and what hits. For js/deck3d.js.
   The carrier's guns are where her model has them (`RAID.guns()`, in the deck's frame). The escorts that sail with her are in `FLEET.company` (js/fleet.js). */
const RAID = (() => {
  /* (tools/blender/ship_island.py: a platform out of her side, a gun's muzzle over it, a box of missiles) */
  const gun = (sgn, x, out) => [x + 0.3, -4.9, DECK.edge(sgn, x) + sgn * (out - 2.3)],
    box = (sgn, x, out) => [x + 1, -4.3, DECK.edge(sgn, x) + sgn * (out - 4.3)];
  /* the guns and the missiles of the ship in use (`three` in its file) → { guns, boxes: [[x, y, z]], turrets }; what turns stands on
     its platform's edge and its muzzle is well out over the side */
  const mine = {};
  function battery() {
    const id = DECK.era.id,
      M = DECK.era.three;
    return (
      mine[id] ||
      (mine[id] = {
        turrets: !!M.turrets,
        guns: M.guns.map(([sgn, x, out]) => (M.turrets ? [x, -4.4, DECK.edge(sgn, x) + sgn * 6] : gun(sgn, x, out))),
        boxes: M.boxes.map(q => box(...q)),
      })
    );
  }
  /* tracers: at most so many, m/s, s they burn, m long, m wide, a gun's rounds a second; m at which guns open up: as soon as a missile
     is seen, not when her own has met it already (the user, 2026-12-29); js/sound.js and js/board.js read it, too */
  const TR = { max: 760, v: 950, life: 1.5, long: 26, wide: 0.16, rate: 55, open: 2400 };
  /* how long her own missile takes to its target, s */
  const SAM = 5.5;
  const FIRE = { life: 1, hex: 0x1c1a19, a: 1, heat: 0.8, rough: 1 },
    WHITE = { life: 0.5, hex: 0xfff1c8, a: 1, glow: 1, quick: 1 },
    /* an explosion: its ball, the soot it leaves, the ring it drives over the deck and the water */
    BALL = { life: 1, hex: 0x1c1a19, a: 1, heat: 1, rough: 1, drag: 3.2, quick: 1 },
    SOOT = { life: 7, hex: 0x4a443f, a: 0.6, rough: 1, drag: 1.1 },
    RING = { life: 1, hex: 0xd9dcdd, a: 0.4, rough: 0.8, drag: 3.5, quick: 1 },
    SMOKE = { life: 5, hex: 0x3f3b38, a: 0.5, rough: 1 },
    /* what a missile leaves where it was fired: flames out of the box, a white cloud over that side of the deck */
    JET = { life: 0.4, hex: 0x8a7f78, a: 1, heat: 1, rough: 0.8, drag: 2, quick: 1 },
    CLOUD = { life: 7, hex: 0xeceeee, a: 0.62, rough: 0.8, drag: 1.5 },
    TRAIL = { life: 2.2, hex: 0xe4e6e8, a: 0.45, rough: 0.6 };
  let mesh = null,
    /* the water, m under the flight deck */
    level = -19.5,
    pos = null,
    col = null,
    bodies = [],
    tpl = null,
    own = null,
    raid = null,
    /* which of its shots have had their end drawn, and where a missile of hers was last */
    seen = {};
  const rounds = [],
    embers = [],
    /* what is thrown out burning, with its smoke; explosions still to come; the light of those there are */
    bits = [],
    later = [],
    lights = [],
    /* missiles that have just left: { x, y, z, out (to which side it looks; 0: straight up), k (how large), t } */
    shots = [];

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
    const S3 = THREE.TSL,
      w = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
      d = S3.uv().sub(0.5).length().mul(2).oneMinus().clamp(0, 1),
      /* (broken by the waves) */
      n = S3.texture(SEA.T.soft, S3.uv().mul(7))
        .r.mul(S3.texture(SEA.T.soft, S3.uv().mul(23)).g)
        .mul(3.2);
    sheen.k = S3.uniform(0);
    w.colorNode = S3.vec3(1, 0.42, 0.13);
    w.opacityNode = d.mul(d).mul(d).mul(n).mul(sheen.k).min(0.9);
    sheen.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), w);
    sheen.mesh.rotation.x = -Math.PI / 2;
    sheen.mesh.renderOrder = 1;
    sheen.mesh.visible = false;
    scene.add(sheen.mesh);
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
  /* An explosion, r m across: a flash, a ball of fire that cools to soot and rises, a ring driven outwards (`low`:
     there is something under it), sparks, and bits that fly off burning with their smoke behind them. */
  function burst(T, x, y, z, r, low) {
    const R = T.rnd,
      round = () => R() * TAU;
    WHITE.life = 0.16;
    T.puff(x, y + r * 0.2, z, 0, 0, 0, r * 1.5, r * 5, WHITE);
    lights.push({ x, y: y + r, z, r, t: 0 });
    for (let i = 0; i < 34; i++) {
      const a = round(),
        up = (low ? 0.1 : -0.8) + R() * (low ? 1.1 : 1.8),
        v = r * (1.2 + 3.4 * R()),
        c = Math.sqrt(Math.max(0.05, 1 - Math.min(1, up * up)));
      BALL.life = 0.7 + 1.1 * R();
      BALL.heat = 0.8 + 0.2 * R();
      T.puff(x, y, z, Math.cos(a) * c * v, up * v + 2, Math.sin(a) * c * v, r * (0.18 + 0.2 * R()), r * 0.8, BALL);
    }
    for (let i = 0; i < 16; i++) {
      const a = round(),
        v = r * (0.4 + 0.9 * R());
      SOOT.life = 4 + 5 * R();
      T.puff(x, y + r * 0.3 * R(), z, Math.cos(a) * v - 4, 3 + r * 0.7 * R(), Math.sin(a) * v, r * 0.35, r * 0.3, SOOT);
    }
    if (low)
      for (let i = 0; i < 30; i++) {
        const a = (TAU * (i + R())) / 30,
          v = r * (5 + R());
        RING.life = 0.7 + 0.5 * R();
        T.puff(x, y - r * 0.1, z, Math.cos(a) * v, 0.6, Math.sin(a) * v, r * 0.16, r * 0.5, RING);
      }
    for (let i = 0; i < 26 && rounds.length < TR.max; i++) {
      const a = round(),
        u = r * (3 + 6 * R());
      rounds.push({
        x,
        y,
        z,
        vx: Math.cos(a) * u,
        vy: u * (0.2 + R()),
        vz: Math.sin(a) * u,
        t: 0,
        tail: 0.07,
        life: 0.8 + 1.4 * R(),
      });
    }
    for (let i = 0; i < Math.round(r * 0.8); i++) {
      const a = round(),
        u = r * (1.4 + 2 * R());
      bits.push({
        x,
        y,
        z,
        vx: Math.cos(a) * u,
        vy: u * (0.7 + 0.8 * R()),
        vz: Math.sin(a) * u,
        t: 0,
        life: 2 + 1.5 * R(),
      });
    }
  }
  /* The light a fire throws on the water at night (the sea's own material takes none but the moon's): one soft disc,
     where the strongest fire is. */
  const sheen = { mesh: null, k: null, best: 0 };
  function shine(x, z, r, k) {
    if (k * r <= sheen.best) return;
    sheen.best = k * r;
    sheen.mesh.position.set(x, level + 0.9, z);
    sheen.mesh.scale.set(r, r, 1);
    sheen.k.value = k;
  }
  /* A missile leaves its box (out: the side it looks to) or its cell in an escort's deck (0): a second of flame, a cloud that
     stands there for some seconds after, and at night the light of it on the hull */
  const LIT = 1.4;
  /* (`aim`: an open launcher's arm: the flames go back along it) */
  const fired = (key, now, at, x, y, z, out, k, aim) => {
    if (seen[key]) return;
    seen[key] = 1;
    /* (come back to after a jump of the clock: it is over) */
    if (now - at < LIT) shots.push({ x, y, z, out, k, aim, t: 0 });
  };
  function flare(T, dt) {
    const R = T.rnd;
    for (let i = shots.length - 1; i >= 0; i--) {
      const q = shots[i],
        first = q.t === 0 && dt > 0,
        k = q.k;
      q.t += dt;
      if (q.t > LIT) {
        shots.splice(i, 1);
        continue;
      }
      const f = 1 - q.t / LIT;
      if (first) {
        WHITE.life = 0.2;
        T.puff(q.x, q.y + k, q.z + q.out * k, 0, 0, 0, 3 * k, 8 * k, WHITE);
      }
      /* the flame: with the missile, and back out of the box over the deck's edge */
      for (let n = 120 * f * dt + R(); n >= 1; n--) {
        const back = R() < 0.45 ? -1 : 1;
        JET.life = 0.25 + 0.35 * R();
        const v = 12 + 16 * R(),
          a = q.aim;
        T.puff(
          q.x + (R() - 0.5) * k - (a ? 6 * a[0] : 0),
          q.y + 0.5 * k - (a ? 6 * a[1] : 0),
          q.z + q.out * back * 1.2 * k,
          (R() - 0.5) * 6 * k - (a ? a[0] * v * k : 0),
          (a ? 2 * R() : q.out ? 5 + 5 * R() : 12 + 12 * R()) * k,
          (q.out * back * (12 + 16 * R()) + (R() - 0.5) * 5) * k,
          (0.8 + 0.9 * R()) * k,
          3.2 * k,
          JET
        );
      }
      /* the cloud: thick at once, rolls out to all sides and hangs there */
      for (let n = (first ? 5 : 0) + 26 * (0.3 + q.t) * dt + R(); n >= 1; n--) {
        const a = R() * TAU,
          v = (3 + 9 * R()) * k;
        CLOUD.life = 4.5 + 4.5 * R();
        T.puff(
          q.x + (R() - 0.5) * 2 * k,
          q.y + R() * 2 * k,
          q.z + (R() - 0.5) * 2 * k,
          Math.cos(a) * v - 2,
          (2 + 7 * R()) * k,
          Math.sin(a) * v + q.out * 2 * k,
          (1.2 + 1.2 * R()) * k,
          2.6 * k,
          CLOUD
        );
      }
      T.point(q.x, q.y + 3 * k, q.z + q.out * 3 * k, 0xffc080, 5200 * k * f * (0.8 + 0.4 * R()), 110 * k);
      T.glow(q.x, q.y + 2 * k, q.z + q.out * k, 16 * k, 0xffb060, 1.5 * f);
      shine(q.x, q.z + q.out * 12 * k, 46 * k, 0.6 * f);
    }
  }
  /* From an open launcher a missile runs along the arm first and turns to where it is to go after that: at = where it would be
     from a box, u: 0 … 1 of its way */
  function along(aim, from, u, at) {
    if (!aim) return at;
    const w = clamp((u - 0.07) / 0.4, 0, 1),
      k = w * w * (3 - 2 * w),
      run = 14 * u * 10 + 1500 * u * u;
    return at.map((v, i) => lerp(from[i] + aim[i] * run, v, k));
  }
  /* … its nose the way it flies */
  const head = (b, p, q) =>
    stand(b, ...p, Math.atan2(q[2] - p[2], q[0] - p[0]), Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])));
  /* what explosions have left in the air */
  function after(T, now, dt) {
    for (let i = later.length - 1; i >= 0; i--) {
      const q = later[i];
      if (now < q.at && now > q.at - 5) continue;
      if (q.soot) {
        SOOT.life = 4;
        for (let k = 0; k < 5; k++) T.puff(q.x, q.y, q.z, 4 * (T.rnd() - 0.5), 1, 4 * (T.rnd() - 0.5), 1.6, 1.8, SOOT);
      } else if (now < q.at + 1 && now >= q.at) burst(T, q.x, q.y, q.z, q.r, q.low);
      later.splice(i, 1);
    }
    for (let i = lights.length - 1; i >= 0; i--) {
      const q = lights[i];
      q.t += dt;
      if (q.t > 2.4) {
        lights.splice(i, 1);
        continue;
      }
      const f = Math.exp(-q.t * 2.4);
      T.point(q.x, q.y + 4, q.z, 0xffa055, 1300 * q.r * q.r * f, 45 * q.r);
      T.glow(q.x, q.y, q.z, 11 * q.r, 0xffa050, 1.5 * f);
      shine(q.x, q.z, 16 * q.r, 1.1 * f);
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const q = bits[i];
      q.t += dt;
      if (q.t > q.life || q.y < -19) {
        bits.splice(i, 1);
        continue;
      }
      /* (its way since the last frame is filled, however long that was) */
      const n = Math.min(8, Math.ceil(dt * 40));
      for (let k = 0; k < n; k++) {
        const h = dt / n;
        q.x += q.vx * h;
        q.y += q.vy * h;
        q.z += q.vz * h;
        q.vy -= 9.8 * h;
        if (T.rnd() < 0.75) {
          SOOT.life = 1 + 1.4 * T.rnd();
          T.puff(q.x, q.y, q.z, T.rnd() - 0.5, 0.5, T.rnd() - 0.5, 0.35, 0.8, SOOT);
        }
      }
      FIRE.life = 0.22;
      T.puff(q.x, q.y, q.z, 0, 0, 0, 0.8, 0.4, FIRE);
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
      const near = [],
        B = battery();
      R.shots.forEach((s, i) => {
        const p = MISSION.missile(R, i, now);
        if (s.torp) return torpedo(s, i, p, R, now, dt, T);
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
        /* one of hers goes up against every other that is stopped, one of an escort's against the rest */
        const sam = s.sam && B.boxes.length > 0,
          by = sam ? null : escort(i);
        if (!s.hit && (sam || by)) {
          const u = (now - (s.t - SAM)) / SAM;
          if (u > 0 && u < 1) {
            const c = by ? i % by.cells.length : 0,
              /* (as the arm lay when it left: it turns on meanwhile) */
              [from, aim] = held('f' + i, () => (by ? [by.cells[c], by.aim && by.aim[c]] : [side(R, B.boxes), null])),
              to = MISSION.missile(R, i, s.t - 0.01);
            if (to) fired('l' + i, now, s.t - SAM, ...from, by ? 0 : R.side, by ? 1.5 : 1.2, aim);
            if (to) {
              const way = u => {
                  const v = u * u * (0.35 + 0.65 * u);
                  return along(aim, from, u, [
                    lerp(from[0], to.x, v),
                    lerp(from[1], to.y, v) + 150 * Math.sin(Math.PI * Math.min(1, u * 1.02)) * (1 - 0.3 * u),
                    lerp(from[2], to.z, v),
                  ]);
                },
                [x, y, z] = way(u);
              if (aim) head(body(used++), [x, y, z], way(Math.min(1, u + 0.01)));
              else
                stand(body(used++), x, y, z, Math.atan2(to.z - from[2], to.x - from[0]), 1.2 * Math.cos(Math.PI * u));
              /* its smoke, a puff every few meters since the last frame */
              const o = seen['s' + i] || from,
                /* (close together while it is slow and near by) */
                n = dt ? Math.min(14, Math.ceil(Math.hypot(x - o[0], y - o[1], z - o[2]) / (u < 0.4 ? 2 : 5))) : 0;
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
            if (e && s.off) {
              /* (an escort's: she burns as long as js/fleet.js says) */
              burst(T, e.x, e.y + 4, e.z, 11, true);
              for (let k = 0; k < 3; k++)
                later.push({
                  at: now + 0.4 + 0.7 * k,
                  x: e.x + 40 * (T.rnd() - 0.5),
                  y: e.y + 6,
                  z: e.z + 8 * (T.rnd() - 0.5),
                  r: 5 + 4 * T.rnd(),
                  low: false,
                });
            } else if (e && s.hit) {
              burst(T, e.x, e.y + 3, e.z, 10, true);
              /* what it has set off: smaller ones a moment later */
              for (let k = 0; k < 3; k++)
                later.push({
                  at: now + 0.25 + 0.4 * k + 0.3 * T.rnd(),
                  x: e.x + 16 * (T.rnd() - 0.5),
                  y: e.y + 2 + 4 * T.rnd(),
                  z: e.z + 5 * (T.rnd() - 0.5),
                  r: 4 + 3 * T.rnd(),
                  low: false,
                });
              T.shake(1);
              embers.push({ x: e.x, y: e.y, z: e.z, r: 2.6, until: now + 26 });
              const at = place(S, s);
              if (at) {
                later.push({ at: now + 0.15, x: at.x, y: 1.5, z: at.z, r: 4.5, low: true });
                embers.push({ x: at.x, y: 0.5, z: at.z, r: 1.3, until: now + 14 });
              }
            } else if (e) burst(T, e.x, e.y + 3, e.z, 6.5, false);
          }
        }
      });
      /* the guns on the side it comes from, at the nearest of them */
      if (dt && near.length) {
        near.sort((a, b) => a.d - b.d);
        const q = near[0];
        escorts(q, now, dt, T);
        if (q.d < TR.open)
          B.guns.forEach((g, n) => {
            const [x, y, z] = T.muzzle(n, g);
            if (z * R.side < 0) return;
            /* (single guns of a larger caliber: a shot now and then, with a flash and smoke) */
            if (B.turrets) shell([x, y, z], q, R, now, dt, T);
            else {
              for (let n = TR.rate * dt + T.rnd(); n >= 1; n--) {
                if (rounds.length >= TR.max) break;
                rounds.push(tracer([x, y, z], q, dt, T));
              }
              WHITE.life = 0.06;
              T.puff(x + 0.5, y, z + R.side * 0.8, 0, 0, 0, 0.7 + 0.5 * T.rnd(), 0, WHITE);
              T.point(x, y + 1, z + R.side * 2, 0xffd08a, 60 + 60 * T.rnd(), 26);
            }
          });
      }
    }
    used = sail(S, now, dt, T, used);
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
    sheen.best = 0;
    for (const e of embers) {
      const f = 1 + 0.25 * Math.sin(now * 19 + e.x) + 0.15 * Math.sin(now * 37);
      T.point(e.x, e.y + 6, e.z, 0xff7a24, 1500 * e.r * f, 60 * e.r);
      T.glow(e.x, e.y + 2, e.z, 11 * e.r, 0xff7020, 0.45 * f);
      shine(e.x, e.z, 32 * e.r, 0.4 * f);
    }
    after(T, now, dt);
    flare(T, dt);
    sheen.mesh.visible = T.night() && sheen.best > 0;
    trace(dt, T.eye);
  }
  /* a gun that fires a round at a time, about one in 1.3 s; near its target the round goes off in a black puff */
  function shell(p, q, R, now, dt, T) {
    if (T.rnd() > dt / 1.3 || rounds.length >= TR.max) return;
    const o = tracer(p, q, dt, T);
    o.life = Math.min(2.2, Math.hypot(q.x - p[0], q.z - p[2]) / (TR.v + 270));
    rounds.push(o);
    WHITE.life = 0.12;
    T.puff(p[0], p[1], p[2] + R.side, 0, 0, 0, 2.6, 6, WHITE);
    SOOT.life = 2.5;
    for (let k = 0; k < 4; k++)
      T.puff(p[0], p[1], p[2] + R.side * (1 + 2 * k), -3, 1, R.side * (7 - k), 1.3, 1.9, SOOT);
    T.point(p[0], p[1] + 2, p[2] + R.side * 2, 0xffc070, 900, 70);
    later.push({ at: now + o.life, soot: true, x: q.x, y: q.y + 4 + 6 * T.rnd(), z: q.z });
  }
  /* A torpedo: nothing is seen of it but its wake, a white line on the water that comes at the ship; where it hits, a column of water
     stands up beside her. One that misses is gone astern */
  const FOAM = { life: 7, hex: 0xe6eef0, a: 0.5, rough: 0.7 },
    SPOUT = { life: 3, hex: 0xe9f0f2, a: 0.75, rough: 0.8, drag: 0.9 };
  function torpedo(s, i, p, R, now, dt, T) {
    const top = level + 0.25;
    if (p && dt) {
      const n = Math.min(8, 1 + Math.floor(dt * 30 + T.rnd()));
      for (let k = 0; k < n; k++) {
        const b = (dt * 24 * (k + T.rnd())) / n;
        FOAM.life = 5 + 4 * T.rnd();
        T.puff(p.x - Math.cos(p.h) * b, top, p.z - Math.sin(p.h) * b, 0, 0, 0, 0.5 + 0.4 * T.rnd(), 0.28, FOAM);
      }
      T.point(p.x, top + 1, p.z, 0xbfe8ff, 14, 14);
    }
    if (now < s.t || seen[i]) return;
    seen[i] = 1;
    if (now - s.t > 1.5 || !(s.hit || s.off)) return;
    const e = MISSION.missile(R, i, s.t - 0.01);
    if (!e) return;
    lights.push({ x: e.x, y: top + 4, z: e.z, r: 5, t: 0 });
    for (let k = 0; k < 70; k++) {
      const a = T.rnd() * TAU,
        v = 1 + 4 * T.rnd();
      SPOUT.life = 2 + 2.4 * T.rnd();
      T.puff(
        e.x + Math.cos(a) * 2,
        top + 2 * T.rnd(),
        e.z + Math.sin(a) * 2 + R.side * 2,
        Math.cos(a) * v - 2,
        10 + 32 * T.rnd() ** 1.4,
        Math.sin(a) * v + R.side * 3,
        1.6 + 1.8 * T.rnd(),
        2.6,
        SPOUT
      );
    }
    for (let k = 0; k < 14; k++) {
      const a = T.rnd() * TAU;
      SOOT.life = 4 + 3 * T.rnd();
      T.puff(e.x, top + 5, e.z + R.side * 2, Math.cos(a) * 4, 8 + 8 * T.rnd(), Math.sin(a) * 4, 2.5, 3, SOOT);
    }
    if (!s.off) T.shake(1);
  }
  /* the ship that sends a missile up against the i-th of them: those that have any, in turn */
  function escort(i) {
    const all = FLEET.company.filter(c => c.cells.length);
    return all.length ? all[i % all.length] : null;
  }
  /* Nobody fires over the carrier or into her (the user saw it in the trailer, 2027-01-02: "the friendly destroyer hits the carrier"): is the
     way of a round from p to the missile q, and on for as far as it flies, clear of her by KEEP m? Seen from above: a missile on its last
     kilometer is as low as she is */
  const KEEP = 60;
  function free(p, q) {
    const [dx, dz] = lead(p, q),
      k = Math.max(1, (TR.v * TR.life) / (Math.hypot(dx, dz) || 1));
    let from = 0,
      to = 1;
    for (const [at, d, lo, hi] of [
      [p[0], dx * k, -KEEP, DECK.BOW + KEEP],
      [p[2], dz * k, DECK.edge(-1, DECK.BOW / 2) - KEEP, DECK.edge(1, DECK.BOW / 2) + KEEP],
    ]) {
      if (Math.abs(d) < 1e-6) {
        if (at < lo || at > hi) return true;
        continue;
      }
      const a = (lo - at) / d,
        b = (hi - at) / d;
      from = Math.max(from, Math.min(a, b));
      to = Math.min(to, Math.max(a, b));
    }
    return from > to;
  }
  /* The escorts' guns: the close-in ones of whoever the missile passes near by, and now and then a round of a main gun */
  function escorts(q, now, dt, T) {
    const all = FLEET.company
      .map(c => [Math.hypot(c.x - q.x, c.z - q.z), c])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3);
    for (const [d, c] of all) {
      if (d < 1300)
        for (const p of c.ciws) {
          if (!p.on || !free(p, q)) continue;
          for (let n = 24 * dt + T.rnd(); n >= 1 && rounds.length < TR.max; n--) rounds.push(tracer(p, q, dt, T));
          WHITE.life = 0.07;
          T.puff(p[0], p[1], p[2], 0, 0, 0, 1.6 + T.rnd(), 0, WHITE);
          T.point(p[0], p[1] + 2, p[2], 0xffd08a, 260, 60);
        }
      if (d < 4000)
        for (const p of c.guns) {
          if (!p.on || T.rnd() > dt / 1.6 || !free(p, q)) continue;
          WHITE.life = 0.14;
          T.puff(p[0], p[1], p[2], 0, 0, 0, 4, 9, WHITE);
          SOOT.life = 3;
          for (let k = 0; k < 4; k++)
            T.puff(p[0], p[1], p[2], 8 * (T.rnd() - 0.5), 2, 8 * (T.rnd() - 0.5), 2.4, 2.5, SOOT);
          T.point(p[0], p[1] + 3, p[2], 0xffc070, 2600, 160);
          /* (before there were close-in guns: their rounds go off in black puffs round it) */
          if (!c.ciws.length)
            later.push({
              at: now + 1 + T.rnd(),
              soot: true,
              x: q.x + 60 * (T.rnd() - 0.5),
              y: q.y + 12 * T.rnd(),
              z: q.z + 60 * (T.rnd() - 0.5),
            });
        }
    }
  }
  /* from p to where the missile q will be when a round is there: m along x and z */
  function lead(p, q) {
    const t = Math.hypot(q.x - p[0], q.z - p[2]) / (TR.v + 270);
    return [q.x + Math.cos(q.h) * 270 * t - p[0], q.z + Math.sin(q.h) * 270 * t - p[2]];
  }
  /* a round that leaves p for there */
  function tracer(p, q, dt, T) {
    const [ax, az] = lead(p, q),
      ay = q.y - p[1],
      d = Math.hypot(ax, ay, az) || 1,
      w = 0.012;
    return {
      x: p[0],
      y: p[1],
      z: p[2],
      vx: (ax / d + (T.rnd() - 0.5) * w) * TR.v,
      vy: (ay / d + (T.rnd() - 0.4) * w) * TR.v,
      vz: (az / d + (T.rnd() - 0.5) * w) * TR.v,
      t: T.rnd() * dt,
    };
  }
  /* The escorts have met a threat that nobody else went for (js/mission.js): two missiles out of one of them, up and away */
  const AWAY = 9;
  function sail(S, now, dt, T, used) {
    const at = S.fleet && S.fleet.shot,
      by = at === undefined || at === null || now < at || now > at + AWAY + 2 ? null : escort(0);
    if (!by) return used;
    for (let k = 0; k < 2; k++) {
      const u = (now - at - 1.8 * k) / AWAY;
      if (u <= 0 || u >= 1) continue;
      const c = (k * 3) % by.cells.length,
        [from, aim] = held('o' + at + k, () => [by.cells[c], by.aim && by.aim[c]]),
        out = by.aim ? 1 : Math.sign(from[2] || 1),
        way = u => {
          const far = 3800 * u * u;
          return along(aim, from, u * 1.5, [
            from[0] + far * 0.55,
            from[1] + 60 * Math.min(1, u * 5) + 620 * u * u,
            from[2] + out * far * 0.8,
          ]);
        },
        [x, y, z] = way(u),
        n = dt ? Math.min(10, Math.ceil((40 + 900 * u) * dt * 0.6)) : 0;
      fired('w' + at + k, now, at + 1.8 * k, ...from, 0, 1.6, aim);
      if (aim) head(body(used++), [x, y, z], way(u + 0.01));
      else stand(body(used++), x, y, z, Math.atan2(out * 0.8, 0.55), u < 0.12 ? 1.4 : 0.35);
      for (let i = 0; i < n; i++) {
        TRAIL.life = 4 + 3 * T.rnd();
        T.puff(x - 3 * i, y - i, z - 3 * out * i, T.rnd() - 0.5, 0, T.rnd() - 0.5, 3, 2.4, TRAIL);
      }
      T.point(x, y, z, 0xffc88a, 900, 160);
    }
    return used;
  }
  const held = (key, f) => seen[key] || (seen[key] = f());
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
    /* (js/loss.js) */
    blast: (T, x, y, z, r) => burst(T, x, y, z, r, true),
    guns: () => battery().guns,
    /* m from the ship at which its guns open up */
    open: TR.open,
    /* may an escort's gun at p fire at the missile q? (js/sound.js asks the same) */
    free,
    sink: y => (level = y),
    make,
    draw,
    /* (for the tests) */
    count: () => ({
      rounds: rounds.length,
      embers: embers.length,
      bodies: bodies.filter(b => b.visible).length,
      shots: shots.length,
    }),
    /* another day: nothing of the last one flies on */
    clear() {
      rounds.length = embers.length = bits.length = later.length = lights.length = shots.length = 0;
      raid = null;
      for (const b of bodies) b.visible = false;
    },
  };
})();
