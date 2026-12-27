'use strict';
/* ===== DECK3D: the game drawn in 3D =====
   The same state of SIM the board draws, as the ship at sea with the models made in Blender standing where the
   rules have them. It draws, and says what is under the pointer; it changes nothing: the page gives the orders.

   DECK3D.start(canvas, { webgl, still, progress, tags }) → a promise: the renderer, the sky, the sun and the sea
     are made and the models' files read — once; asked again, the same promise. `webgl`: WebGL 2 in place of
     WebGPU; `still`: nothing moves by the page's own clock (the tests: the sea stands, every part is where it
     belongs at once); `progress(done, of, what)` is told of every step as it is finished (the page's loading
     screen); `tags`: an element over the canvas, for the words (none: no words)
   DECK3D.draw(S, V) — a frame: S the state, V what the page has worked out ({ sel, group, hover, reach,
     preview, hints, part }; `part`: how much of the rules' next step has gone by, 0 … 1); false: nothing drawn
   DECK3D.pick(S, px, py) → { ac: id } | { place: id } | null — what is at a point of the canvas (CSS pixels
     from its corner), as BOARD.pick says it; DECK3D.dragged() — the last press of the mouse moved the camera
     (so it was no click); DECK3D.screen(x, y, z) → where a point of the scene is on the canvas, or null
   DECK3D.ready; DECK3D.C — the camera ({ az, el, d, tgt }); DECK3D.cam(az, el, d, x, z) sets it (degrees, m;
     x, z: the point of the deck looked at); DECK3D.where(S, a) — where the rules have an aircraft, in the scene
   The scene's frame is the ship's file's, which is the deck's: x from the stern to the bow, z the deck's y
   (starboard positive), y up with the flight deck on y = 0.

   What is shown
   - the ship (her elevators where the rules have them, a deflector up behind a catapult that is in use, the
     shuttle down the track with a launch, her radars turning), in the sea, steaming at 20 knots — and turning:
     on another course the sun, the sea's run and her wake are where that course puts them (`course`);
   - every aircraft on deck, on an elevator, in the hangar and on the last of the approach: wings folded or
     spread, the launch bar down on a catapult, flaps, wheels and hook down to land; its pilot when one sits in
     it, its side number, its stores once it is armed; the helicopter with its rotor turning;
   - a tractor on the nose wheel of whatever is towed, by a bar that bends at both its ends as a lorry's does
     (those nobody needs stand along the island);
   - the deck's teams as three figures each in their shirts, walking to their work and at it;
   - **between two steps of the rules** (ten a second) everything is drawn on its way from the one to the
     other (`glide`): a step late, and smoothly;
   - **what the board paints for the player**, flat on the deck (`ink`): a ring under what is chosen and under
     whoever is about to collide, the places the chosen aircraft can be sent to (green: now; amber: it would
     wait; red: no), the way to the place under the pointer and who is in it, the ways of those under way, the
     orders that wait, the handler's hints, the fire's ring; and **words over the scene** (`tags`): every
     aircraft's number and what it is doing or lacks.
   The mouse: a click is the page's (choose, send); drag to look round, drag with the right button (or with
   Shift) to move over the deck, the wheel to come nearer. */
const DECK3D = (() => {
  /* the models' files (the showroom, js/show.js, names the same ones) */
  const FILES = {
    ship: 'assets/models/ship.glb?v=5',
    fa18e: 'assets/models/fa18e.glb?v=7',
    mh60: 'assets/models/mh60s.glb?v=4',
    tractor: 'assets/models/tractor.glb?v=4',
    crew: 'assets/models/crew.glb?v=2',
    ordnance: 'assets/models/ordnance.glb?v=3',
  };
  /* what a file is, said while it is read */
  const WHAT = {
    ship: 'the ship',
    fa18e: 'the aircraft',
    mh60: 'the helicopter',
    tractor: 'the tractors',
    crew: 'the deck crew',
    ordnance: 'the weapons',
  };
  /* the ship's way through the sea, m/s (20 knots) */
  const WAY = 20 * 0.5144;
  /* the sky, the sun and the light the sea and the sky throw back, by day and on a night shift (a night's own
     lights are stage 7.7: until then it is a deck under the moon) */
  const SKY = {
    day: { top: 0x3f6fa6, mid: 0xb9cfe0, low: 0x56626c, sun: 0xfff3df, power: 3.2, hemi: 1.53, env: 1 },
    night: { top: 0x04070d, mid: 0x0f1722, low: 0x04060a, sun: 0x93a8cc, power: 0.9, hemi: 0.5, env: 0.3 },
  };
  /* the last of the approach: s before the wires from which an aircraft is seen, its speed (m/s), the slope it
     comes down (3.5°) and how far its nose is up (rad) */
  const APPROACH = { from: 45, speed: 68, slope: 0.061, nose: 0.14 };
  /* flaps, wheels and hook down */
  const LANDING = { flap: 38, ail: 30, slat: 16, slat2: 16, stab: -6, hook: 52 };
  /* the hangar: where the first bay is and how far apart they are, along the ship */
  const HANGAR = { first: 64, step: 19 };
  /* A tractor. `nose`: the nose wheel it holds, m ahead of the aircraft's middle; `bar`: the tow bar's length and
     `hook` how far behind the tractor's own middle it is hinged; `wheel`: its wheels' radius; `bend`: how far
     the tractor may be turned from the aircraft, degrees — the bar stands half way between them — and `rate`
     how fast it comes round, degrees a second of the game. `home`: where those nobody needs stand, in a row
     along the island's inboard wall, `step` m apart (clear of every parking place and of the street) */
  const TUG = { nose: 4.4, bar: 4.5, hook: 1.74, wheel: 0.38, bend: 60, rate: 70, home: [159, 19.9], step: -7.7 };
  /* the sun as it stands when the ship heads into the wind; the point of her middle line she turns about */
  const SUN = [15, 54.6, -40],
    PIVOT = 100;
  /* the board's colours, for what is painted on the deck and written over it */
  const COL = {
    ok: 0x5fd38a,
    wait: 0xe9b13c,
    bad: 0xff4a3d,
    hint: 0x7fd4ff,
    white: 0xffffff,
    launch: 0xe9b13c,
    stay: 0x8496aa,
    spare: 0xb9a57a,
    recover: 0x4fc4b4,
  };
  /* what is painted on the deck: how many corners it may have, and how far above the deck it lies */
  const INK = { max: 90000, y: 0.07 };
  /* the shirts (the board's colours are lighter: these are cloth in the sun) */
  const SHIRT = { fuel: 0x7c52b4, arm: 0xc63a30, fix: 0x3c8c4c };
  /* where the three of a team stand about its place: m ahead and to the right */
  const TRIO = [
    [0, 0],
    [0.9, 0.8],
    [-0.7, 1.1],
  ];
  /* how fast parts go to where they belong: degrees a second (a wing, a deflector, a figure's limbs), m/s (a
     shuttle coming back) */
  const RATE = { part: 40, jbd: 22, limb: 260, shuttle: 25 };
  const C = { az: -2.3, el: 0.4, d: 330, tgt: null };
  const T = {},
    planes = new Map(),
    teams = new Map(),
    tugs = [],
    tmp = {},
    clock = { t: 0 },
    shapes = {},
    helm = {},
    axis = new THREE.Vector3(),
    spot = new THREE.Vector3(),
    ndc = new THREE.Vector2(),
    hue = new THREE.Color(),
    caster = new THREE.Raycaster(),
    sunDir = new THREE.Vector3();
  let canvas,
    renderer,
    scene,
    camera,
    sun,
    hemi,
    dome,
    sea,
    ship,
    starting = null,
    ready = false,
    still = false,
    state = null,
    last,
    turned = 0,
    /* the game's time as it is shown (a step of the rules behind, and running on between two of them), and how
       much of it has gone by since the last frame */
    now = 0,
    gdt = 0,
    ink = null,
    layer = null,
    tagN = 0,
    moved = false,
    /* the sea's level and the hangar's deck, m under the flight deck: the ship's file says */
    level = -19.5,
    deep = 10.5;
  const kind = name => name.replace(/[LR]$/, '');

  /* ---- the place: the sky, the sun, the sea ---- */
  function paint(sky) {
    const g = dome.geometry,
      c = g.attributes.color,
      top = new THREE.Color(sky.top),
      mid = new THREE.Color(sky.mid),
      low = new THREE.Color(sky.low),
      t = new THREE.Color();
    for (let i = 0; i < c.count; i++) {
      const y = g.attributes.position.getY(i) / 6300;
      if (y >= 0) t.lerpColors(mid, top, Math.min(1, y * 1.6) ** 0.6);
      else t.lerpColors(mid, low, Math.min(1, -y * 6));
      c.setXYZ(i, t.r, t.g, t.b);
    }
    c.needsUpdate = true;
  }
  function stage() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, 2, 9000);
    const sky = new THREE.SphereGeometry(6300, 32, 16);
    sky.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sky.attributes.position.count * 3), 3));
    dome = new THREE.Mesh(sky, new THREE.MeshBasicNodeMaterial({ vertexColors: true, side: THREE.BackSide }));
    dome.position.set(166, 0, 0);
    paint(SKY.day);
    scene.add(dome);
    try {
      const env = new THREE.Scene();
      env.add(dome.clone());
      scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env).texture;
    } catch (e) {
      console.warn('no environment map', e);
    }
    /* (the sea throws light back up her sides and under the wings) */
    hemi = new THREE.HemisphereLight(0xc7d9ea, 0x6f8ea3, 1);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff3df, 3.2);
    sunDir.fromArray(SUN).normalize();
    sun.target.position.set(166, 0, 0);
    scene.add(sun.target);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 672);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(4096);
    Object.assign(sun.shadow.camera, { left: -208, right: 208, top: 208, bottom: -208, near: 1, far: 1344 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.25;
    scene.add(sun);
  }
  /* the sea she stands in (js/sea.js): her file says where her waterline runs and how far below the deck it is */
  function ocean() {
    const sc = T.ship.scene,
      W = sc.waterline;
    if (sc.sea !== undefined) level = sc.sea;
    if (sc.hangar !== undefined) deep = -sc.hangar;
    SEA.ship({ outline: W.outline, stern: W.stern, stem: W.stem, speed: WAY });
    sea = SEA.mesh({ sky: SKY.day, sun: sunDir, light: sun.color });
    sea.position.set(166, level, 0);
    scene.add(sea);
  }
  /* day, or a night shift */
  function mood(night) {
    const sky = night ? SKY.night : SKY.day;
    paint(sky);
    sun.color.set(sky.sun);
    sun.intensity = sky.power;
    hemi.intensity = sky.hemi * (scene.environment ? 1 : 2);
    scene.environmentIntensity = sky.env;
    SEA.sky(sky.top, sky.mid);
    SEA.light(sunDir, sky.sun, night ? 0.12 : 1);
    SEA.dusk(night ? 0.2 : 1);
  }

  /* ---- a model that stands in the scene ---- */
  /* one more of a model that was read: a tree of its own, where its parts rest and where they are now */
  function thing(tpl, opt) {
    const g = opt === null ? tpl : GLB.copy(tpl, opt),
      rest = {};
    for (const k in g.nodes) rest[k] = g.nodes[k].position.clone();
    scene.add(g.root);
    return { g, rest, cur: {} };
  }
  /* a part to `want` — degrees about its axis, or m along it when it slides — at `rate` a second; at once when
     no rate is given, when it has not been put anywhere yet and when the page stands still */
  function ease(o, k, want, rate, dt) {
    const was = o.cur[k];
    if (was === want) return;
    const e = o.g.extras[k],
      node = o.g.nodes[k],
      step = rate && dt && was !== undefined ? rate * dt : Infinity,
      v = was === undefined || Math.abs(want - was) <= step ? want : was + Math.sign(want - was) * step;
    o.cur[k] = v;
    axis.fromArray(e.axis);
    if (e.slide) node.position.copy(o.rest[k]).addScaledVector(axis, v);
    else node.quaternion.setFromAxisAngle(axis, v * DEG);
  }
  /* every part to what a pose says of it, by its name or by its kind (the name without its side) */
  function pose(o, P, rate, dt) {
    for (const k in o.g.nodes) {
      const e = o.g.extras[k];
      if (e && e.axis) ease(o, k, P[k] !== undefined ? P[k] : P[kind(k)] || 0, rate, dt);
    }
  }
  function gone(o) {
    scene.remove(o.g.root);
    /* (the plates of its words are its own: the rest is the file's) */
    if (o.g.nodes.names)
      o.g.nodes.names.traverse(m => {
        if (m.isMesh) m.geometry.dispose();
      });
  }
  function put(o, x, y, z, h) {
    const r = o.g.root;
    r.visible = true;
    r.position.set(x, y, z);
    r.rotation.set(0, -h, 0);
  }

  /* ---- where things are ---- */
  /* The rules move things ten times a second: drawn as they have them, an aircraft goes in jerks (the user saw
     it at 1×). So what they step is shown on its way from where the step before last left it to where the last
     one did — a step late, and smoothly. tr: what is kept of it ({ t0, t1, a, b }); v: the numbers as the rules
     have them now, given back as they are to be shown; turn: which of them is an angle (rad); far: more than
     that between two steps is no way gone but a new place (it is there at once) */
  function glide(tr, S, v, turn, far) {
    let anew = tr.t1 === undefined || S.t < tr.t1 || S.t - tr.t1 > 2;
    if (!anew && S.t !== tr.t1) {
      tr.a = tr.b;
      tr.t0 = tr.t1;
      tr.b = v.slice();
      tr.t1 = S.t;
      anew = far !== undefined && Math.hypot(tr.b[0] - tr.a[0], tr.b[1] - tr.a[1]) > far * (tr.t1 - tr.t0) + 1;
    }
    if (anew) {
      tr.a = tr.b = v.slice();
      tr.t0 = tr.t1 = S.t;
    }
    const u = tr.t1 > tr.t0 ? clamp((now - tr.t0) / (tr.t1 - tr.t0), 0, 1) : 1;
    for (let i = 0; i < v.length; i++)
      v[i] = i === turn ? tr.a[i] + wrap(tr.b[i] - tr.a[i]) * u : lerp(tr.a[i], tr.b[i], u);
    return v;
  }
  /* how far down an elevator is at the time t, 0 … 1 */
  function down(L, t) {
    const f = clamp((L.until - t) / SIM.K.LIFT, 0, 1);
    return L.phase === 'idle' ? 0 : L.phase === 'lower' ? 1 - f : L.phase === 'raise' ? f : 1;
  }
  /* where the rules have an aircraft: { x, y, z, h, pitch } — on deck, on an elevator, in its bay, on the last
     of the approach; null: nowhere to be seen. t: the time it is asked for (the rules' own if none is given) */
  function where(S, a, out, t) {
    out = out || {};
    if (t === undefined) t = S.t;
    out.pitch = 0;
    out.y = 0;
    if (a.state === 'hangar') {
      out.x = HANGAR.first + a.bay * HANGAR.step;
      out.y = -deep;
      out.z = 0;
      out.h = -Math.PI / 2;
      return out;
    }
    if (a.state === 'inbound' || a.state === 'final') {
      const left = a.eta - t;
      if (!(left < APPROACH.from)) return null;
      const d = Math.max(0, left) * APPROACH.speed;
      out.x = DECK.LA.touch - Math.cos(DECK.LA.h) * d;
      out.z = DECK.LA.y(out.x);
      out.y = d * APPROACH.slope;
      out.h = DECK.LA.h;
      out.pitch = APPROACH.nose;
      return out;
    }
    if (!SIM.onDeck(a) && a.state !== 'lift' && a.state !== 'stroke') return null;
    out.x = a.x;
    out.z = a.y;
    out.h = a.h;
    if (a.state === 'lift') {
      for (const id in S.lift) if (S.lift[id].ac === a.id) out.y = -down(S.lift[id], t) * deep;
    }
    return out;
  }
  /* … and where it is shown: the same, on its way between two steps of the rules */
  function shown(S, a, p) {
    const at = where(S, a, p.at, now);
    if (!at) return null;
    if (!SIM.onDeck(a) && a.state !== 'stroke') {
      /* (in its bay, on an elevator, in the air: the time says where, and nothing is stepped) */
      p.tr.t1 = undefined;
      return at;
    }
    const v = glide(p.tr, S, [at.x, at.z, at.h], 2, 150);
    at.x = v[0];
    at.z = v[1];
    at.h = v[2];
    return at;
  }

  /* ---- the aircraft ---- */
  function plane(a) {
    let p = planes.get(a.id);
    if (p) return p;
    p = thing(a.type === 'mh60' ? T.mh60 : T.fa18e, { own: ['names'] });
    p.helo = a.type === 'mh60';
    p.load = null;
    p.spin = 0;
    p.at = {};
    p.tr = {};
    p.seen = false;
    if (a.modex !== undefined) GLB.number(p.g, a.modex);
    planes.set(a.id, p);
    return p;
  }
  function aircraft(S, dt) {
    for (const a of S.ac) {
      /* (one that is nowhere to be seen and never was has no model yet) */
      if (!planes.has(a.id) && !where(S, a, tmp, now)) continue;
      const p = plane(a),
        at = shown(S, a, p),
        N = p.g.nodes,
        poses = p.g.scene.poses;
      if (!at) {
        p.g.root.visible = p.seen = false;
        p.tr.t1 = undefined;
        continue;
      }
      /* (one that was out of sight is as it should be at once: nobody saw its wings unfold) */
      const seen = p.seen;
      put(p, at.x, at.y, at.z, at.h);
      p.seen = true;
      p.g.root.rotation.z = at.pitch;
      if (p.helo) {
        pose(p, poses.parked, RATE.part, seen ? dt : 0);
        /* the rotor turns while it is on deck: that is the room it takes */
        p.spin += dt * 21;
        N.rotor.quaternion.setFromAxisAngle(axis.fromArray(p.g.extras.rotor.axis), p.spin);
        N.tailRotor.quaternion.setFromAxisAngle(axis.fromArray(p.g.extras.tailRotor.axis), p.spin * 4.6);
        continue;
      }
      const air = a.state === 'inbound' || a.state === 'final',
        cat = a.state === 'hookup' || a.state === 'ready' || a.state === 'stroke',
        P = air || a.state === 'rollout' ? LANDING : cat ? poses.launch : a.spread ? poses.spread : poses.parked;
      pose(p, P, RATE.part, seen ? dt : 0);
      if (N.pilot) N.pilot.visible = !!a.pilot;
      /* what hangs under it: nothing until the red shirts have armed it; a tanker carries tanks and the pod */
      const ev = S.events && S.events[a.event - 1],
        load =
          a.arm >= 1 || a.hung > 0
            ? ev && ev.tanker === a.id
              ? 'tanker'
              : a.id % 3
                ? 'strike'
                : 'fighter'
            : 'clean';
      if (load !== p.load) {
        GLB.arm(p.g, T.ordnance, p.g.scene.loadouts[load] || {});
        p.load = load;
      }
    }
  }

  /* ---- tractors: one on the nose wheel of each aircraft that is towed, the others along the island ---- */
  /* The rules move the aircraft; the tractor is drawn to fit. It holds the nose wheel by its bar, which is
     hinged at both ends: the tractor turns the way the nose wheel goes — to the side when the aircraft is
     turned on the spot — as far as the bar lets it, and the bar stands half way between the two. */
  function tractors(S) {
    const n = S.tugs || 0;
    while (tugs.length < n) {
      const t = thing(T.tractor, { own: ['names'] });
      GLB.number(t.g, tugs.length + 1);
      t.of = null;
      tugs.push(t);
    }
    const tows = a => a && a.tug && planes.has(a.id) && planes.get(a.id).seen;
    /* a tractor stays with the aircraft it has; a free one takes the next that needs one */
    for (const t of tugs) if (t.of !== null && !tows(S.ac[t.of])) t.of = null;
    for (const a of S.ac) {
      if (!tows(a) || tugs.some(t => t.of === a.id)) continue;
      const t = tugs.find((t, i) => i < n && t.of === null);
      if (!t) break;
      t.of = a.id;
      t.bend = t.roll = 0;
      t.px = undefined;
    }
    tugs.forEach((t, i) => {
      if (i >= n) return (t.g.root.visible = false);
      if (t.of === null) {
        put(t, TUG.home[0] + i * TUG.step, 0, TUG.home[1], 0);
        return ease(t, 'bar', 0);
      }
      const at = planes.get(t.of).at,
        nx = at.x + Math.cos(at.h) * TUG.nose,
        nz = at.z + Math.sin(at.h) * TUG.nose;
      if (t.px !== undefined && gdt > 0) {
        const way = Math.hypot(nx - t.px, nz - t.pz);
        if (way > 0.3 * gdt) {
          /* which way the nose wheel goes, seen from the aircraft: ahead, to a side, or astern (it is pushed
             back, and the tractor backs with it) */
          let to = wrap(Math.atan2(nz - t.pz, nx - t.px) - at.h);
          const back = Math.abs(to) > Math.PI / 2;
          if (back) to = wrap(to + Math.PI);
          const want = clamp(to / DEG, -TUG.bend, TUG.bend),
            step = TUG.rate * gdt;
          t.bend = Math.abs(want - t.bend) <= step ? want : t.bend + Math.sign(want - t.bend) * step;
          t.roll += ((back ? way : -way) / TUG.wheel / DEG) % 360;
        }
      }
      t.px = nx;
      t.pz = nz;
      const h = at.h + t.bend * DEG,
        b = at.h + (t.bend / 2) * DEG;
      put(
        t,
        nx + Math.cos(b) * TUG.bar + Math.cos(h) * TUG.hook,
        at.y,
        nz + Math.sin(b) * TUG.bar + Math.sin(h) * TUG.hook,
        h
      );
      ease(t, 'bar', t.bend / 2);
      for (const w of ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR']) if (t.g.nodes[w]) ease(t, w, t.roll);
    });
  }

  /* ---- the deck's teams: three figures each, where the rules have the team ---- */
  function crews(S, dt) {
    for (const trade of ['fuel', 'arm', 'fix']) {
      (S.crew[trade] || []).forEach((team, i) => {
        /* (where it is at the time shown: a team walks by the clock, not by the rules' steps) */
        const key = trade + i,
          at = SIM.teamAt(clock, team, tmp);
        let trio = teams.get(key);
        if (!at) {
          if (trio) for (const f of trio) f.g.root.visible = false;
          return;
        }
        if (!trio) {
          trio = TRIO.map(() => {
            const f = thing(T.crew, { mats: ['shirt'] });
            GLB.tint(f.g, 'shirt', SHIRT[trade]);
            return f;
          });
          trio.h = 0;
          teams.set(key, trio);
        }
        const walks = now < team.t1,
          a = team.ac === null ? null : S.ac[team.ac],
          poses = trio[0].g.scene.poses,
          x = at.x,
          z = at.y;
        /* it looks where it goes, and at its aircraft once it is there */
        if (walks) trio.h = Math.atan2(team.y - team.fy, team.x - team.fx);
        else if (a) trio.h = Math.atan2(a.y - z, a.x - x);
        const c = Math.cos(trio.h),
          s = Math.sin(trio.h),
          stride = Math.floor(now / 0.42) % 2;
        trio.forEach((f, j) => {
          const o = TRIO[j],
            /* (they do not walk in step) */
            P = walks ? (stride ^ (j & 1) ? poses.walk : poses.walk2) : a ? poses.work : poses.stand;
          put(f, x + o[0] * c - o[1] * s, 0, z + o[0] * s + o[1] * c, trio.h);
          pose(f, P, RATE.limb, dt);
        });
      });
    }
  }

  /* ---- the ship's own parts ---- */
  function vessel(S, dt) {
    const poses = ship.g.scene.poses;
    for (const id in S.lift) if (ship.g.nodes['lift' + id]) ease(ship, 'lift' + id, down(S.lift[id], now) * deep);
    for (const id in DECK.cats) {
      const cat = DECK.cats[id],
        on = S.ac.find(a => a.at === id && (a.state === 'hookup' || a.state === 'ready' || a.state === 'stroke')),
        far = poses.stroke['shuttle' + id] || cat.len;
      if (ship.g.nodes['jbd' + id]) ease(ship, 'jbd' + id, on ? poses.launch['jbd' + id] : 0, RATE.jbd, dt);
      if (!ship.g.nodes['shuttle' + id]) continue;
      /* the shuttle goes down the track with the aircraft it throws, and comes back for the next */
      const at = on && on.state === 'stroke' && planes.has(on.id) ? planes.get(on.id).at : null,
        run = at ? Math.hypot(at.x - cat.x, at.z - cat.y) : -1;
      if (run >= 0) ease(ship, 'shuttle' + id, Math.min(far, run));
      else ease(ship, 'shuttle' + id, 0, RATE.shuttle, dt);
    }
    turned += dt;
    ease(ship, 'radar', (turned * 36) % 360);
    ease(ship, 'radar2', (turned * 90) % 360);
  }

  /* ---- the ship's course: the sun, the sea's run and her wake are where it puts them ---- */
  /* The scene is the ship's frame, so a ship that turns is a world that turns about her (the user: "when she
     turns into the wind she does not turn in 3D"). The sea runs from where the wind blows, and the sun stands
     where it stands: on the flying course both are as the scene was made, on any other they are turned by as
     much as she is off the wind. `anew`: another day — she is there, with no track astern. */
  function course(S, anew) {
    const sh = S.ship,
      h = sh ? glide(helm, S, [((sh.h - S.wind.from) % 360) * DEG], 0)[0] : 0;
    if (!anew && h === helm.h) return;
    helm.h = h;
    SEA.turn(h, PIVOT, anew);
    const r = Math.hypot(SUN[0], SUN[2]),
      az = Math.atan2(SUN[2], SUN[0]) - h;
    sunDir.set(Math.cos(az) * r, SUN[1], Math.sin(az) * r).normalize();
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 672);
    SEA.light(sunDir);
  }

  /* ---- what is painted on the deck for the player: one mesh, written anew every frame ---- */
  function inkMake() {
    const g = new THREE.BufferGeometry(),
      pos = new THREE.BufferAttribute(new Float32Array(INK.max * 3), 3),
      col = new THREE.BufferAttribute(new Float32Array(INK.max * 4), 4),
      m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      c = THREE.TSL.attribute('color', 'vec4');
    pos.setUsage(THREE.DynamicDrawUsage);
    col.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pos);
    g.setAttribute('color', col);
    m.colorNode = c.rgb;
    m.opacityNode = c.a;
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    scene.add(mesh);
    ink = { mesh, pos, col, n: 0, y: INK.y, a: 1 };
  }
  /* the colour and how solid it is, for what is painted next; y: how far it lies above the flight deck */
  function tint(hex, alpha, y) {
    hue.set(hex);
    ink.a = alpha;
    ink.y = (y || 0) + INK.y;
  }
  function tri(ax, az, bx, bz, cx, cz) {
    if (ink.n + 3 > INK.max) return;
    const P = ink.pos.array,
      K = ink.col.array;
    for (const [x, z] of [
      [ax, az],
      [bx, bz],
      [cx, cz],
    ]) {
      const i = ink.n++;
      P[i * 3] = x;
      P[i * 3 + 1] = ink.y;
      P[i * 3 + 2] = z;
      K[i * 4] = hue.r;
      K[i * 4 + 1] = hue.g;
      K[i * 4 + 2] = hue.b;
      K[i * 4 + 3] = ink.a;
    }
  }
  /* a line w m wide through the points [x0, z0, x1, z1, …]; closed: back to the first; dash: [on, off] m */
  function line(pts, w, closed, dash) {
    const n = pts.length / 2,
      on = dash ? dash[0] : Infinity,
      per = dash ? dash[0] + dash[1] : Infinity;
    let run = 0;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n,
        x0 = pts[i * 2],
        z0 = pts[i * 2 + 1],
        dx = pts[j * 2] - x0,
        dz = pts[j * 2 + 1] - z0,
        len = Math.hypot(dx, dz);
      if (len < 1e-6) continue;
      const ux = dx / len,
        uz = dz / len,
        px = (-uz * w) / 2,
        pz = (ux * w) / 2;
      /* (a whole line's pieces reach half its width past their ends: the corners are filled) */
      for (let d = dash ? -(run % per) : -w / 2; d < len; d += per) {
        const a = Math.max(d, dash ? 0 : -w / 2),
          b = Math.min(d + on, dash ? len : len + w / 2);
        if (b <= a) continue;
        const ax = x0 + ux * a,
          az = z0 + uz * a,
          bx = x0 + ux * b,
          bz = z0 + uz * b;
        tri(ax + px, az + pz, bx + px, bz + pz, bx - px, bz - pz);
        tri(ax + px, az + pz, bx - px, bz - pz, ax - px, az - pz);
      }
      run += len;
    }
  }
  function circle(x, z, r, w, dash) {
    const pts = [];
    for (let i = 0; i < 48; i++) pts.push(x + Math.cos((i / 48) * TAU) * r, z + Math.sin((i / 48) * TAU) * r);
    line(pts, w, true, dash);
  }
  /* an aircraft's outline as the rules have it, where one would stand: its corners, and the triangles that
     fill it (worked out once for each) */
  function outline(type, spread, x, z, h, scale) {
    const key = type + (spread ? '+' : '-');
    if (!shapes[key]) {
      const o = TYPES.outline(type, spread),
        v = [];
      for (let i = 0; i < o.length; i += 2) v.push(new THREE.Vector2(o[i], o[i + 1]));
      shapes[key] = { o, tris: THREE.ShapeUtils.triangulateShape(v, []) };
    }
    const { o, tris } = shapes[key],
      c = Math.cos(h) * (scale || 1),
      s = Math.sin(h) * (scale || 1),
      pts = [];
    for (let i = 0; i < o.length; i += 2) pts.push(x + o[i] * c - o[i + 1] * s, z + o[i] * s + o[i + 1] * c);
    return { pts, tris };
  }
  function fill(sh) {
    const p = sh.pts;
    for (const [a, b, c] of sh.tris) tri(p[a * 2], p[a * 2 + 1], p[b * 2], p[b * 2 + 1], p[c * 2], p[c * 2 + 1]);
  }

  /* ---- words over the scene: a layer of the page over the canvas ---- */
  /* where a point of the scene is on the canvas, in CSS pixels from its corner; null: behind the eye */
  function screen(x, y, z) {
    spot.set(x, y, z).project(camera);
    if (spot.z > 1 || spot.z < -1) return null;
    return [(spot.x * 0.5 + 0.5) * canvas.clientWidth, (0.5 - spot.y * 0.5) * canvas.clientHeight];
  }
  /* a word at a point of the scene; cls: how it looks (the page's style sheet), html: what it says */
  function tag(x, y, z, cls, html) {
    if (!layer) return;
    const at = screen(x, y, z),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!at || at[0] < -60 || at[1] < -30 || at[0] > w + 60 || at[1] > h + 30) return;
    let el = layer.children[tagN];
    if (!el) {
      el = document.createElement('div');
      layer.appendChild(el);
    }
    tagN++;
    if (el.says !== html) el.innerHTML = el.says = html;
    if (el.className !== 'tag ' + cls) el.className = 'tag ' + cls;
    el.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px) translate(-50%, -100%)`;
  }
  /* what an aircraft is doing or lacks, in a word, as the board says it under each: [the word, how it is meant
     ('' | 'ok' | 'wait' | 'bad'), bars: [fuel, weapons] as shares when that is what it lacks] */
  function word(S, a) {
    const air = a.state === 'inbound' || a.state === 'final',
      cat = (a.state === 'hookup' || a.state === 'ready') && !a.order,
      left = t => clockText(Math.ceil(t - S.t));
    if (a.helo) return [S.helo ? left(S.helo.until) : '', ''];
    if (a.burn) return ['ON FIRE', 'bad'];
    if (a.state === 'trapped' && a.dead) return ['TYRE ' + left(a.until), 'bad'];
    if (cat && a.dead) return ['NO START', 'bad'];
    if (a.hung > 0 && !air) return ['HUNG WEAPON', 'bad'];
    if (cat && a.state === 'hookup') return ['HOOKING UP', ''];
    if (cat) return a.why ? ['HOLD', 'wait'] : ['READY', 'ok'];
    if (air) return [(a.emerg ? 'EMERGENCY FUEL ' : '') + left(a.eta), a.emerg ? 'bad' : ''];
    if (a.down) return ['DOWN', 'bad'];
    if (a.order && a.state !== 'moving' && a.state !== 'hangar') {
      const why = a.order.why,
        said = a.order.hold ? 'HELD' : why === 'occupied' ? 'WAITS' : why === 'tractor' ? 'NO TRACTOR' : 'BLOCKED';
      return [said, 'wait'];
    }
    if (a.state === 'parked' && !a.at) return ['STOPPED', 'wait'];
    if ((a.event || a.spare) && a.state === 'parked' && !SIM.fit(a))
      return ['', '', [clamp((a.fuel - 2) / (SIM.K.FULL - 2), 0, 1), clamp(a.arm, 0, 1)]];
    return ['', ''];
  }

  /* ---- everything the player is told on the deck and over it ---- */
  function marks(S, V) {
    ink.n = tagN = 0;
    V = V || {};
    const one = V.sel !== null && V.sel !== undefined ? [V.sel] : [],
      chosen = V.group && V.group.length ? V.group : one,
      red = new Set(),
      hover = V.hover || {},
      near = C.d < 260,
      at = id => (planes.has(id) && planes.get(id).seen ? planes.get(id).at : null);
    for (const w of S.warn || []) red.add(w.a).add(w.b);

    /* the places the chosen aircraft can be sent to; with nothing chosen, the one under the pointer */
    const taken = {};
    for (const a of S.ac) if (a.at) taken[a.at] = 1;
    for (const P of DECK.places) {
      if (P.kind === 'trap') continue;
      const r = V.reach && V.reach[P.id],
        hot = hover.place === P.id;
      if ((!r && !hot) || (taken[P.id] && !(r && hot))) continue;
      if (P.kind === 'lift' && S.lift[P.id].phase !== 'idle' && !r) continue;
      const sh = outline('fa18e', 0, P.x, P.y, P.h),
        c = !r ? COL.white : r.ok ? COL.ok : r.wait ? COL.wait : COL.bad;
      /* (with nothing chosen the place under the pointer is only hinted at) */
      tint(c, !r ? 0.12 : hot ? 0.5 : r.ok ? 0.2 : 0.08);
      fill(sh);
      tint(c, !r ? 0.6 : hot ? 1 : r.ok ? 0.85 : 0.5);
      line(sh.pts, hot ? 0.5 : 0.3, true, r && !r.ok ? [1.4, 1] : null);
      if (hot || (r && near && P.kind !== 'spot' && P.kind !== 'lift')) tag(P.x, 0.3, P.y, 'place', P.name);
    }
    /* who has been promised a place for when it is down or up */
    for (const a of S.ac)
      if (a.after && a.after !== 'HANGAR') {
        const P = DECK.nodes[a.after];
        tint(COL.recover, 0.7);
        line(outline('fa18e', 0, P.x, P.y, P.h).pts, 0.3, true, [0.8, 1]);
        tag(P.x, 0.3, P.y, 'place recover', 'for ' + a.modex);
      }

    /* the ways: of those under way, of the orders that wait, of the orders kept for after */
    for (const a of S.ac) {
      const p = at(a.id),
        role = COL[SIM.role(a)] || COL.stay;
      if (!p || !SIM.onDeck(a)) continue;
      if (a.state === 'moving' && a.move) {
        const P = DECK.nodes[a.move.to];
        tint(role, 0.4);
        line(ROUTE.trace(a.move), 0.35);
        if (P) line(outline(a.type, 0, P.x, P.y, P.h).pts, 0.25, true, [1, 1]);
      } else if (a.order && DECK.nodes[a.order.to]) {
        const P = DECK.nodes[a.order.to];
        tint(COL.wait, 0.6);
        line([p.x, p.z, P.x, P.y], 0.35, false, [1, 1.6]);
      }
      if (a.queue && a.queue.length) {
        const first = a.order ? a.order.to : a.move ? a.move.to : null,
          F = first && DECK.nodes[first],
          chain = F ? [F.x, F.y] : [p.x, p.z];
        for (const to of a.queue) if (DECK.nodes[to]) chain.push(DECK.nodes[to].x, DECK.nodes[to].y);
        tint(role, 0.55);
        line(chain, 0.3, false, [0.4, 1.4]);
      }
    }
    /* the way the chosen aircraft would take to the place under the pointer, and who is in it */
    const pv = V.preview;
    if (pv && pv.mv) {
      const c = !pv.ok ? COL.bad : pv.meet || pv.noTug ? COL.wait : COL.ok,
        tr = ROUTE.trace(pv.mv);
      tint(c, 0.95);
      line(tr, 0.6, false, pv.ok ? null : [2, 1.6]);
      for (const o of pv.meet ? [pv.meet.with] : pv.by || [])
        line(outline(o.type, o.spread, o.x, o.y, o.h, 1.18).pts, 0.5, true);
      if ((pv.meet || pv.noTug) && tr.length > 1)
        tag(
          tr[tr.length - 2],
          3,
          tr[tr.length - 1],
          'note wait',
          pv.meet
            ? `would meet ${pv.meet.with.modex} in ${clockText(Math.ceil(pv.meet.t))}`
            : 'no tractor free: it would wait'
        );
    }
    /* what the handler would do now */
    for (const h of V.hints || []) {
      const p = h.kind === 'order' ? at(h.id) : null,
        P = p && (h.to === 'HANGAR' ? DECK.nodes[S.ac[h.id].below] : DECK.nodes[h.to]);
      if (!p) continue;
      tint(COL.hint, 0.9, p.y);
      if (P) {
        line([p.x, p.z, P.x, P.y], 0.4, false, [2, 1.6]);
        circle(P.x, P.y, 1.2, 1.2);
      } else circle(p.x, p.z, 11, 0.4, [2, 1.6]);
    }
    /* collisions seen coming: the two tied by a red line, and the seconds left */
    for (const w of S.warn || []) {
      const a = at(w.a),
        b = at(w.b);
      if (!a || !b) continue;
      tint(COL.bad, 1);
      line([a.x, a.z, b.x, b.z], 0.5, false, [1.2, 0.9]);
      tag((a.x + b.x) / 2, 4, (a.z + b.z) / 2, 'note bad', '! ' + Math.ceil(w.in) + ' s');
    }
    /* the fire: the ring inside which whatever stands is scorched */
    if (S.fire) {
      const f = S.ac[S.fire.ac],
        left = S.fire.t0 + SIM.K.SPREAD - S.t;
      tint(COL.bad, 1);
      circle(f.x, f.y, SIM.K.NEAR, 0.5, [2, 1.5]);
      tag(f.x, 9, f.y, 'note bad', left > 0 ? 'FIRE — clear this ring: ' + clockText(Math.ceil(left)) : 'FIRE');
    }
    /* where the helicopter is coming down, and when */
    const Hc = S.helo;
    if (Hc && Hc.told && Hc.state === 'due') {
      const P = DECK.nodes[Hc.place],
        late = S.t >= Hc.at;
      tint(late ? COL.bad : COL.wait, 0.9);
      circle(P.x, P.y, TYPES.mh60.rotor, 0.4, [2, 1.5]);
      tag(
        P.x,
        3,
        P.y,
        'note ' + (late ? 'bad' : 'wait'),
        late
          ? 'HELO WAITS ' + clockText(Math.ceil(Hc.at + SIM.K.HELOWAIT - S.t))
          : 'HELO ' + clockText(Math.ceil(Hc.at - S.t))
      );
    }

    /* every aircraft: a ring under what is chosen and under whoever is about to collide, its number over it
       and — near by, or when it matters — what it is doing or lacks */
    for (const a of S.ac) {
      const p = at(a.id);
      if (!p || a.state === 'hangar') continue;
      const air = a.state === 'inbound' || a.state === 'final',
        sel = chosen.includes(a.id),
        hot = red.has(a.id),
        over = hover.ac === a.id;
      if (!air && (sel || hot || over)) {
        tint(hot ? COL.bad : COL.white, sel || hot ? 0.95 : 0.45, p.y);
        circle(p.x, p.z, 9.9, sel || hot ? 0.6 : 0.35);
      }
      const [said, tone, bars] = word(S, a),
        full = near || sel || over || hot || tone === 'bad' || air;
      /* (from far off the numbers would lie on one another: only those that matter are written) */
      if (C.d > 520 && !(sel || over || hot || tone === 'bad')) continue;
      let html = `<b>${a.helo ? 'HELO' : a.modex}</b>`;
      if (full && said) html += `<span>${said}</span>`;
      if (full && bars)
        for (const [i, k] of ['fuel', 'arm'].entries())
          html += `<i class="${k}" style="--f:${Math.round(bars[i] * 100)}%"></i>`;
      tag(p.x, p.y + 6.2, p.z, [SIM.role(a), tone, sel ? 'sel' : ''].join(' ').trim(), html);
    }

    ink.pos.needsUpdate = ink.col.needsUpdate = true;
    ink.mesh.geometry.setDrawRange(0, ink.n);
    ink.mesh.visible = ink.n > 0;
    if (layer) for (let i = tagN; i < layer.children.length; i++) layer.children[i].className = 'tag off';
  }

  /* ---- what is under the pointer ---- */
  /* As BOARD.pick: { ac: id } — an aircraft (its model under the pointer, or its room on the deck there),
     { place: id } — the place nearest to the point of the deck, or null. px, py: CSS pixels of the canvas. */
  function pick(S, px, py) {
    if (!ready || !canvas.clientWidth) return null;
    ndc.set((px / canvas.clientWidth) * 2 - 1, 1 - (py / canvas.clientHeight) * 2);
    caster.setFromCamera(ndc, camera);
    const ray = caster.ray;
    let best = null,
      bd = Infinity;
    for (const a of S.ac) {
      const p = planes.get(a.id);
      if (!p || !p.seen || a.state === 'lift' || a.state === 'hangar') continue;
      /* (first whether the ray comes anywhere near it: its triangles are asked only then) */
      if (ray.distanceSqToPoint(spot.set(p.at.x, p.at.y + 2.4, p.at.z)) > 144) continue;
      const hit = caster.intersectObject(p.g.root, true)[0];
      if (hit && hit.distance < bd) {
        bd = hit.distance;
        best = a.id;
      }
    }
    if (best !== null) return { ac: best };
    if (ray.direction.y > -1e-4) return null;
    const k = -ray.origin.y / ray.direction.y,
      x = ray.origin.x + ray.direction.x * k,
      y = ray.origin.z + ray.direction.z * k;
    for (const a of S.ac) {
      const p = planes.get(a.id);
      if (!p || !p.seen || !SIM.onDeck(a)) continue;
      for (const poly of TYPES.foot(a.type, p.at.x, p.at.z, p.at.h, a.spread, 0.6))
        if (GEOM.inside(poly, x, y)) return { ac: a.id };
    }
    let place = null;
    bd = 11 * 11;
    for (const P of DECK.places) {
      if (P.kind === 'trap') continue;
      const d = (P.x - x) * (P.x - x) + (P.y - y) * (P.y - y);
      if (d < bd) {
        bd = d;
        place = P;
      }
    }
    return place ? { place: place.id } : null;
  }

  /* another shift: nothing of the last one is left standing */
  function fresh(S) {
    state = S;
    for (const p of planes.values()) gone(p);
    planes.clear();
    for (const t of tugs) t.of = null;
    helm.t1 = undefined;
    mood(!!(S.wx && S.wx.night));
    course(S, true);
  }

  /* ---- the camera ---- */
  function look() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return false;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || camera.aspect !== w / h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    C.el = clamp(C.el, 0.03, 1.55);
    C.d = clamp(C.d, 8, 1400);
    C.tgt.x = clamp(C.tgt.x, -250, 580);
    C.tgt.z = clamp(C.tgt.z, -330, 330);
    camera.position.set(
      C.tgt.x + C.d * Math.cos(C.el) * Math.cos(C.az),
      C.tgt.y + C.d * Math.sin(C.el),
      C.tgt.z + C.d * Math.cos(C.el) * Math.sin(C.az)
    );
    camera.lookAt(C.tgt);
    /* the near plane goes out with the eye: left close, faces a few centimetres apart flicker through each
       other from a kilometre off. Never further than the water under the eye is */
    const near = clamp(Math.min((C.d - 150) * 0.05, (camera.position.y - level) * 0.5), 1, 80);
    if (Math.abs(near - camera.near) > 0.01) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    return true;
  }
  function mouse() {
    let drag = null;
    canvas.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, pan: e.button !== 0 || e.shiftKey, far: 0 };
      moved = false;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      /* (a press that hardly moves is a click, and the page's: the camera stays where it is) */
      drag.far += Math.abs(dx) + Math.abs(dy);
      if (drag.far < 5 && !moved) return;
      moved = true;
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (!drag.pan) {
        C.az += dx * 0.005;
        C.el += dy * 0.005;
        return;
      }
      /* the deck goes with the pointer: a pixel is so many metres where the eye looks */
      const k = (2 * C.d * Math.tan((camera.fov * DEG) / 2)) / canvas.clientHeight,
        ca = Math.cos(C.az),
        sa = Math.sin(C.az),
        on = (dy * k) / Math.max(0.25, Math.sin(C.el));
      C.tgt.x += -sa * dx * k - ca * on;
      C.tgt.z += ca * dx * k - sa * on;
    });
    canvas.addEventListener('pointerup', () => (drag = null));
    canvas.addEventListener('pointercancel', () => (drag = null));
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        C.d *= Math.exp(e.deltaY * 0.001);
      },
      { passive: false }
    );
  }

  function start(cv, o) {
    if (starting) return starting;
    canvas = cv;
    still = !!(o && o.still);
    layer = (o && o.tags) || null;
    C.tgt = new THREE.Vector3(170, 0, 0);
    try {
      renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: !!(o && o.webgl) });
    } catch (e) {
      return (starting = Promise.reject(e));
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    /* the steps: the renderer, every file, the scene */
    const files = Object.keys(FILES),
      of = files.length + 2;
    let done = 0;
    const tell = what => o && o.progress && o.progress(++done, of, what);
    const read = k =>
      GLB.load(FILES[k]).then(g => {
        T[k] = g;
        tell(WHAT[k]);
      });
    starting = renderer
      .init()
      .then(() => {
        tell('the renderer');
        return Promise.all(files.map(read));
      })
      .then(() => {
        stage();
        ocean();
        /* (there is one ship: her file's own tree stands in the scene) */
        ship = thing(T.ship, null);
        inkMake();
        mood(false);
        mouse();
        ready = true;
        tell('the sea');
      });
    return starting;
  }

  function draw(S, V) {
    if (!ready) return false;
    const real = performance.now() / 1000,
      idle = still || last === undefined ? 0 : Math.min(0.1, real - last);
    last = real;
    /* the time shown: a step of the rules behind, and on by as much of the next as has gone by */
    const part = still || !V || V.part === undefined ? 1 : clamp(V.part, 0, 1),
      t = S.t - SIM.DT * (1 - part);
    gdt = S === state ? clamp(t - now, 0, 1) : 0;
    now = clock.t = t;
    /* What moves by itself — the sea past the ship, wings, radars, limbs — goes by the game's clock while that
       runs, at whatever speed (she turns by it: a sea that ran by another clock would not fit her track), and
       by the page's own while the game is paused: the sea does not stop with it. */
    const dt = still ? 0 : gdt > 0 ? gdt : idle;
    if (S !== state) fresh(S);
    else course(S);
    aircraft(S, dt);
    vessel(S, dt);
    tractors(S);
    crews(S, dt);
    if (dt) SEA.step(dt);
    if (!look()) return false;
    camera.updateMatrixWorld();
    marks(S, V);
    renderer.render(scene, camera);
    return true;
  }

  return {
    start,
    draw,
    where,
    pick,
    screen,
    dragged: () => moved,
    C,
    get ready() {
      return ready;
    },
    get scene() {
      return scene;
    },
    cam(az, el, d, x, z) {
      Object.assign(C, { az: az * DEG, el: el * DEG, d });
      if (x !== undefined) C.tgt.x = x;
      if (z !== undefined) C.tgt.z = z;
    },
  };
})();
