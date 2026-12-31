'use strict';
/* The escorts in 3D (stage 7.8): the ships that sail with the carrier, each on its station, with foam round it, its lamps at
   night, its guns and missiles when the ship is attacked — and the one that a missile meant for the carrier has hit.
   Who they are is said in the carrier's own file (`three.escorts`). How many there are and where they stand is `MISSION.fleet` (js/mission.js); the models say of themselves where their
   guns, cells, funnels and lamps are (`extras.point`). For js/deck3d.js.
   `FLEET.make(scene, level)`; every frame `FLEET.draw(S, h, now, dt, T, sec)` — h: how far the carrier is off the flying
   course —, then `FLEET.lamps()`; `FLEET.company`: what may fire now, for js/raid.js; `FLEET.few(n)`: at most so many. */
const FLEET = (() => {
  /* whom the ship in use sails with (`three.escorts` in its file: js/ship-now.js) */
  const mine = () => DECK.era.three.escorts;
  /* the wake: m astern it is drawn, a row every so many (as the sea keeps the carrier's track); m/s of them all; s from the
     hit until she goes down, and that it takes; s a fire burns on one that stays afloat */
  const WAKE = { far: 700, step: 50 },
    WAY = 10,
    SINK = { wait: 12, take: 55 },
    BURN = 100;
  const FIRE = { life: 1, hex: 0x1c1a19, a: 1, heat: 0.85, rough: 1 },
    SMOKE = { life: 6, hex: 0x35312e, a: 0.6, rough: 1 };
  let scene = null,
    level = 0,
    most = 8,
    run = 0,
    foam = null;
  const read = {},
    /* those of each kind of carrier, by its id, and the ones that are seen now */
    fleets = {},
    company = [];
  let ships = [];

  /* the far haze is the sea's own: a ship stands in it as the water round her does */
  function haze(m) {
    const { positionWorld, cameraPosition, exp, mix, vec4, output, float } = THREE.TSL,
      U = SEA.U,
      d = positionWorld.sub(cameraPosition).length(),
      k = float(1).sub(exp(d.div(U.mist).pow(SEA.MIST[1]).negate()));
    m.fog = false;
    m.outputNode = vec4(mix(output.rgb, U.haze, k), output.a);
  }
  /* the carrier's own height over the water is another: another ship */
  const sink = sea => (level = sea);
  /* they lie still about one that goes down (js/loss.js) */
  let calm = false;
  function make(where, sea) {
    scene = where;
    level = sea;
    const S3 = THREE.TSL,
      U = SEA.U,
      T = SEA.T;
    /* one material for every wake: lace that lies still on the water while the ship runs on over it */
    foam = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    foam.userData.run = S3.uniform(0);
    const at = S3.attribute('at', 'vec4'),
      /* m along, m across, how strong, 0 … 1 across from the middle */
      p = S3.vec2(at.x.add(foam.userData.run), at.y),
      soft = S3.texture(T.soft, p.mul(1 / 90)),
      grain = S3.texture(T.fine, p.mul(1 / 13)),
      lace = S3.texture(T.fine, p.mul(1 / 34))
        .g.mul(0.8)
        .add(grain.b.mul(0.45)),
      /* (its edges wander; whole only where it is thick, a net full of holes where it thins) */
      out = at.w.add(soft.g.sub(0.5).mul(0.9)).add(grain.r.sub(0.5).mul(0.25)),
      band = S3.smoothstep(0.4, 1, out).oneMinus(),
      thick = at.z.mul(band),
      white = S3.smoothstep(0.45, 1.05, thick.mul(lace.add(0.25)).mul(soft.r.mul(1.1).add(0.45))),
      /* the water under it is pale with air for longer than there is foam on it */
      pale = thick.sqrt().mul(0.42);
    foam.colorNode = S3.mix(U.milk, U.foam, white);
    foam.opacityNode = S3.max(white.mul(0.9), pale).clamp(0, 0.92);
    haze(foam);
    foam.outputNode = S3.vec4(foam.outputNode.rgb, S3.output.a);
  }
  /* her foam: a strip from ahead of her stem to far astern, as wide as she is and wider; its rows astern are moved every
     frame to where her track lies — all of them steam as the carrier does, so it is the carrier's track */
  function strip(W, len) {
    const rows = [],
      beam = x => {
        const P = W.outline;
        for (let i = 1; i < P.length; i++)
          if (x <= P[i][0])
            return lerp(P[i - 1][1], P[i][1], clamp((x - P[i - 1][0]) / Math.max(0.1, P[i][0] - P[i - 1][0]), 0, 1));
        return 0;
      },
      wide = Math.max(...W.outline.map(q => q[1]));
    for (let i = 0; i <= 12; i++) {
      const f = i / 12,
        x = lerp(len + 4, 0, f);
      rows.push({ x, half: beam(x) + 2 + 7 * Math.sqrt(f), k: i ? 1.5 - 0.9 * f : 0 });
    }
    for (let s = WAKE.step / 2; s <= WAKE.far; s += WAKE.step / 2)
      rows.push({
        x: -s,
        half: wide * (1 + 0.075 * Math.sqrt(s)),
        k: (1.5 * Math.exp(-s / 130) + 0.55 * Math.exp(-s / 420)) * (1 - s / WAKE.far),
      });
    const n = rows.length,
      pos = new Float32Array(n * 9),
      at = new Float32Array(n * 12),
      ix = [];
    rows.forEach((r, i) => {
      for (let k = 0; k < 3; k++) {
        const z = (k - 1) * r.half;
        pos.set([r.x, 0.25, z], (i * 3 + k) * 3);
        at.set([r.x, z, r.k, Math.abs(k - 1)], (i * 3 + k) * 4);
        if (i && k) {
          const a = (i - 1) * 3 + k - 1,
            b = i * 3 + k - 1;
          ix.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('at', new THREE.BufferAttribute(at, 4));
    g.setIndex(ix);
    const mesh = new THREE.Mesh(g, foam);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    return { mesh, rows };
  }
  /* m off her middle line her track lies, s m astern (SEA.off has it every so many) */
  function bent(s) {
    const u = s / SEA.TRAIL.step,
      i = Math.min(SEA.TRAIL.n - 2, Math.floor(u));
    return lerp(SEA.off[i] || 0, SEA.off[i + 1] || 0, Math.min(1, u - i));
  }

  /* the i-th ship, once her file has been read */
  function ship(i) {
    const E = mine(),
      [kind, name, no] = E.ships[i],
      url = E.far[kind];
    if (!read[url]) {
      read[url] = { g: null };
      GLB.load(url).then(
        g => {
          for (const k in g.materials) for (const m of g.materials[k]) haze(m);
          read[url].g = g;
        },
        e => console.warn('no ' + kind, e)
      );
    }
    const file = read[url].g;
    if (!file) return null;
    if (ships[i]) return ships[i];
    const g = GLB.copy(file, { own: ['names'] }),
      at = { gun: [], ciws: [], cell: [], stack: [], lamp: {} };
    GLB.number(g, no);
    GLB.write(g, 'ship', name);
    g.root.updateMatrixWorld(true);
    const points = {};
    for (const k in g.extras) {
      const what = g.extras[k] && g.extras[k].point;
      if (!what) continue;
      const p = (points[k] = g.nodes[k].getWorldPosition(new THREE.Vector3()).toArray());
      if (what === 'lamp') at.lamp[k] = p;
      else if (at[what]) at[what].push(p);
    }
    /* what aims: { node, bearing (rad, as it lies in the file: 0 the bow, more to port), carries: [[a point, where it is from the axis at rest]], turn } */
    const mounts = Object.keys(g.nodes)
      .filter(k => /^mount_/.test(k))
      .map(k => {
        const node = g.nodes[k],
          o = node.getWorldPosition(new THREE.Vector3());
        return {
          node,
          cell: /cell/.test(k),
          rate: /ciws/.test(k) ? RATE.near : RATE.far,
          arc: /gun/.test(k) ? ARC.far : ARC.near,
          bearing: g.extras[k].bearing * DEG,
          x: o.x,
          z: o.z,
          turn: 0,
          carries: g.extras[k].carries.map(n => [points[n], points[n][0] - o.x, points[n][2] - o.z]),
        };
      });
    g.root.traverse(o => o.isMesh && (o.castShadow = o.receiveShadow = false));
    g.root.rotation.order = 'YZX';
    const len = file.scene.length,
      up = (E.arms || 0) * DEG,
      w = strip(file.scene.waterline, len);
    scene.add(g.root, w.mesh);
    /* (a missile on the arm of an open launcher leaves along it: up and away from the middle of the ship) */
    if (up) at.aim = at.cell.map(p => [Math.sign(p[0] - len / 2) * Math.cos(up), Math.sin(up), 0]);
    return (ships[i] = { g, at, mounts, up, len, wake: w, i, x: 0, y: 0, z: 0, roll: 0 });
  }

  /* ---- the guns, the close-in guns and the launchers turn at what comes ---- */
  /* rad a second; how far a main gun and what stands higher turn from where they are stowed (behind that is the ship's own house) */
  const RATE = { near: 100 * DEG, far: 40 * DEG },
    ARC = { near: 150 * DEG, far: 118 * DEG };
  /* the missiles there are now (js/mission.js), and where the escorts' own two go when they meet a threat alone (js/raid.js, `sail`) */
  function threats(S, now) {
    const R = S.raid,
      out = [];
    if (R && R.told)
      R.shots.forEach((s, i) => {
        const p = s.torp ? null : MISSION.missile(R, i, now);
        if (p) out.push(p);
      });
    return out;
  }
  function aim(s, list, S, now, sec) {
    const shot = S.fleet && S.fleet.shot,
      alone = shot !== undefined && shot !== null && now > shot - 5 && now < shot + 6;
    let q = null,
      best = Infinity;
    for (const p of list) {
      const d = Math.hypot(p.x - s.x - s.len / 2, p.z - s.z);
      if (d < best) {
        best = d;
        q = p;
      }
    }
    for (const m of s.mounts) {
      const x = s.x + m.x,
        z = s.z + m.z,
        to = q || (m.cell && alone ? { x: x + 550, z: z + 800 } : null),
        off = to ? wrap(-Math.atan2(to.z - z, to.x - x) - m.bearing) : 0,
        can = !!to && Math.abs(off) < m.arc,
        want = can ? off : 0,
        step = m.rate * sec,
        was = m.turn;
      m.turn = Math.abs(want - was) <= step ? want : was + Math.sign(want - was) * step;
      const on = can && Math.abs(want - m.turn) < 0.12;
      for (const c of m.carries) c[0].on = on;
      if (m.turn === was) continue;
      m.node.rotation.y = m.turn;
      const c = Math.cos(m.turn),
        k = Math.sin(m.turn);
      for (const [p, ox, oz] of m.carries) {
        p[0] = m.x + ox * c + oz * k;
        p[2] = m.z - ox * k + oz * c;
        /* (a missile leaves along the arm) */
        const n = m.cell && s.at.aim ? s.at.cell.indexOf(p) : -1;
        if (n >= 0) {
          const b = m.bearing + m.turn;
          s.at.aim[n] = [Math.cos(b) * Math.cos(s.up), Math.sin(s.up), -Math.sin(b) * Math.cos(s.up)];
        }
      }
    }
  }
  /* dt: s of what moves by itself; sec: of the game, for smoke */
  function draw(S, h, now, dt, T, sec) {
    const hers = (fleets[DECK.era.id] = fleets[DECK.era.id] || []);
    if (hers !== ships) {
      /* (another carrier: hers stay where they are, unseen) */
      for (const s of ships) if (s) s.g.root.visible = s.wake.mesh.visible = false;
      ships = hers;
    }
    run += dt * WAY;
    foam.userData.run.value = run % 16830;
    const coming = threats(S, now),
      list = MISSION.fleet(S, h).slice(0, most),
      here = new Set();
    company.length = 0;
    for (const q of list) {
      const s = ship(q.i);
      if (!s) continue;
      const since = q.hit === null ? -1 : now - q.hit,
        down = q.sunk ? clamp((since - SINK.wait) / SINK.take, 0, 1) : 0;
      if (down >= 1) continue;
      here.add(q.i);
      const R = s.g.root,
        /* one that is lost stops, and the others leave her astern */
        back = q.sunk && since > 0 ? (since * since * WAY) / (since + 14) : 0,
        sway = Math.sin(now * 0.55 + q.i * 2.1) * 0.011 * SEA.amp;
      s.x = q.x - s.len / 2 - back;
      s.y = level + 0.22 * Math.sin(now * 0.7 + q.i) * SEA.amp - 27 * down * down;
      s.z = q.z;
      s.roll = sway + 0.55 * down * (q.i % 2 ? 1 : -1);
      R.visible = true;
      R.position.set(s.x, s.y, s.z);
      R.rotation.set(s.roll, 0, 0.004 * Math.sin(now * 0.43 + q.i) - 0.16 * down);
      for (let k = 1; s.g.nodes['radar' + k]; k++) s.g.nodes['radar' + k].rotation.y = now * (k % 2 ? 1.3 : -2.1) + q.i;
      const W = s.wake,
        P = W.mesh.geometry.attributes.position;
      W.mesh.visible = !calm && !(q.sunk && since > 0);
      W.mesh.position.set(s.x, level, s.z);
      W.rows.forEach((r, i) => {
        const off = r.x < 0 ? bent(-r.x) : 0;
        for (let k = 0; k < 3; k++) P.array[(i * 3 + k) * 3 + 2] = (k - 1) * r.half + off;
      });
      P.needsUpdate = true;
      if (!(q.sunk && since > 0)) aim(s, coming, S, now, sec);
      /* (`on`: it is trained on what comes; one that does not turn always is) */
      const X = p => Object.assign([s.x + p[0], s.y + p[1], s.z + p[2]], { on: p.on !== false });
      if (!(q.sunk && since > 0))
        company.push({
          i: q.i,
          x: q.x,
          z: q.z,
          guns: s.at.gun.map(X),
          ciws: s.at.ciws.map(X),
          cells: s.at.cell.map(X),
          aim: s.at.aim || null,
        });
      /* the fire on one that was hit, and what comes out of the funnels of the others */
      if (since > 0 && sec && (q.sunk || since < BURN)) burn(s, q, since, down, sec, T);
    }
    ships.forEach((s, i) => {
      if (!s || here.has(i)) return;
      s.g.root.visible = s.wake.mesh.visible = false;
    });
  }
  function burn(s, q, since, down, dt, T) {
    const x = s.x + s.len * 0.42,
      y = Math.max(level + 1, s.y + 11),
      k = (q.sunk ? 1 : 1 - since / BURN) * (1 - 0.6 * down);
    for (let n = 30 * k * dt + T.rnd(); n >= 1; n--) {
      const u = (T.rnd() - 0.5) * 24;
      FIRE.life = 0.5 + 0.7 * T.rnd();
      SMOKE.life = 6 + 5 * T.rnd();
      T.puff(x + u, y, s.z + (T.rnd() - 0.5) * 9, -2, 4 + 3 * T.rnd(), 0, 2.6, 1.4, FIRE);
      if (T.rnd() < 0.6) T.puff(x + u, y + 5, s.z, -7 - 3 * T.rnd(), 5 + 3 * T.rnd(), T.rnd() - 0.5, 4.5, 3.4, SMOKE);
    }
    T.glow(x, y + 3, s.z, 60 * k, 0xff7020, 0.6);
  }
  /* at night: a white one on the mast and one astern, red to port, green to starboard. Large, or they would be nothing at
     that distance */
  /* (`at`: where a point of the world is seen from the carrier's deck) */
  function lamps(at) {
    const HUE = { mast: 0xfff4dc, stern: 0xfff4dc, port: 0xff2a1a, starboard: 0x38ff8a };
    for (const s of ships) {
      if (!s || !s.g.root.visible) continue;
      for (const k in s.at.lamp) {
        const p = s.at.lamp[k];
        const q = at(s.x + p[0], s.y + p[1], s.z + p[2]);
        LAMPS.dot(q.x, q.y, q.z, k === 'mast' ? 5 : 3.4, HUE[k] || HUE.mast, 2);
      }
    }
  }
  return {
    get SHIPS() {
      return mine().ships;
    },
    company,
    set calm(v) {
      calm = v;
    },
    haze,
    make,
    sink,
    draw,
    lamps,
    few: n => (most = n),
    /* for the tests: those that are seen, and where */
    seen: () => ships.filter(s => s && s.g.root.visible).map(s => ({ i: s.i, x: s.x + s.len / 2, y: s.y, z: s.z })),
  };
})();
