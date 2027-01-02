'use strict';
/* ===== DECK3D: the game drawn in 3D =====
   The same state of SIM the board draws, as the ship at sea with the models made in Blender standing where the
   rules have them. It draws, and says what is under the pointer; it changes nothing: the page gives the orders.

   DECK3D.start(canvas, { era, webgl, still, progress, tags }) → a promise: the renderer, the sky, the sun and the sea
     are made and the models' files read — once; asked again, the same promise. `era`: whose ship and aircraft (js/deck.js; none:
     today's); each ship's are read when it is first asked for, and stand in the scene while a shift of hers is drawn (`aboard`);
     DECK3D.has(era) — are they there. `webgl`: WebGL 2 in place of
     WebGPU; `still`: nothing moves by the page's own clock (the tests: the sea stands, every part is where it
     belongs at once); `progress(done, of, what)` is told of every step as it is finished (the page's loading
     screen); `tags`: an element over the canvas, for the words (none: no words)
   DECK3D.draw(S, V) — a frame: S the state, V what the page has worked out ({ sel, group, hover, reach,
     preview, hints, part, below }; `part`: how much of the rules' next step has gone by, 0 … 1; `below`: the
     hangar is looked into); false: nothing drawn
   DECK3D.pick(S, px, py) → { ac: id } | { place: id } | null — what is at a point of the canvas (CSS pixels
     from its corner), as BOARD.pick says it; DECK3D.dragged() — the last press of the mouse moved the camera
     (so it was no click); DECK3D.screen(x, y, z) → where a point of the scene is on the canvas, or null
   DECK3D.ready; DECK3D.C — the camera ({ az, el, d, tgt }); DECK3D.cam(az, el, d, x, z) sets it (degrees, m;
     x, z: the point of the deck looked at); DECK3D.where(S, a) — where the rules have an aircraft, in the scene;
     DECK3D.at(id) → { x, y, z, h } — where it is drawn (null: it is not): the same, and what the rules do not
     follow — the climb off a catapult, a pass that came to nothing
   The scene's frame is the ship's file's, which is the deck's: x from the stern to the bow, z the deck's y
   (starboard positive), y up with the flight deck on y = 0.

   What is shown
   - the ship (her elevators where the rules have them, a deflector up behind a catapult that is in use, the
     shuttle down the track with a launch, her radars turning), in the sea, steaming at 20 knots — and turning:
     on another course the sun, the sea's run and her wake are where that course puts them (`course`);
   - every aircraft on deck, on an elevator, in the hangar and on the last of the approach: wings folded or
     spread, the launch bar down on a catapult, flaps, wheels and hook down to land; its pilot when one sits in
     it, its side number, its stores once it is armed; the helicopter with its rotor turning;
   - **what the rules do not follow, drawn by the clock** (stage 7.6): off the catapult under full power with
     steam out of the track, then climbing away and turning clear with its wheels coming up; the wire a hook
     has taken pulled out behind it and running back; one that was waved off or missed the wires going round
     again; an aircraft rolled between an elevator and its bay below; the helicopter coming to a hover over
     its place, down, and away; flames and smoke over one that burns;
   - a tractor on the nose wheel of whatever is towed, by a bar that bends at both its ends as a lorry's does;
     it drives to its work and back to its place along the island by itself (js/tow.js says how);
   - **the hangar, when the page asks for it** (V.below): the deck over it is cut away, what stands on the deck
     there is only an outline, and the aircraft below, their team and the hangar's furniture are seen;
   - the deck's teams as three figures each in their shirts, walking to their work and at it — each at a place
     of its own round the aircraft, the red shirts with their cart, the purple with a hose from the deck's
     edge; a catapult's officer in yellow beside whoever is hooked up;
   - **between two steps of the rules** (ten a second) everything is drawn on its way from the one to the
     other (`glide`): a step late, and smoothly;
   - **what the board paints for the player**, flat on the deck (`ink`): a ring under what is chosen and under
     whoever is about to collide, the places the chosen aircraft can be sent to (green: now; amber: it would
     wait; red: no), the way to the place under the pointer and who is in it, the ways of those under way, the
     orders that wait, the handler's hints, the fire's ring; and **words over the scene** (`tags`): every
     aircraft's number and what it is doing or lacks.
   Fingers: `turn(dx, dy)`, `pan(dx, dy)`, `nearer(f)`, called by the page (js/touch.js tells it the gestures).
   The mouse: a click is the page's (choose, send); drag to look round, drag with the right button (or with
   Shift) to move over the deck, the wheel to come nearer. */
const DECK3D = (() => {
  /* What every ship has. Its own files — itself, its hangar, its aircraft and their weapons — and whatever else is a ship's or a
     type's are in the ship's file (`three`, js/ship-now.js; the showroom, js/show.js, names the same files) */
  const COMMON = {
      tractor: 'assets/models/tractor.glb?v=4',
      crew: 'assets/models/crew.glb?v=3',
      ordnance: 'assets/models/ordnance.glb?v=4',
    },
    /* what a file is, said while it is read */
    WHAT = { tractor: 'tractors', crew: 'deck crew', ordnance: 'weapons' };
  const what = type => {
    const q = TYPES[type] || {};
    return q.heli || q.rotor
      ? 'helicopter'
      : q.give
        ? 'tanker'
        : type === DECK.era.wing.eyes
          ? 'early warning aircraft'
          : 'aircraft';
  };
  /* the ship's way through the sea, m/s (20 knots) */
  const WAY = 20 * 0.5144;
  /* the sky, the sun and the light the sea and the sky throw back, by day and on a night shift (a night's own
     lights are js/lamps.js: this is the moon) */
  const SKY = {
    day: { top: 0x3f6fa6, mid: 0xb9cfe0, low: 0x56626c, sun: 0xfff3df, power: 3.2, hemi: 1.53, env: 1 },
    night: { top: 0x04070d, mid: 0x0f1722, low: 0x04060a, sun: 0x93a8cc, power: 0.9, hemi: 0.5, env: 0.3 },
    /* … and the same under a squall */
    dayRain: { top: 0x69747d, mid: 0x98a3aa, low: 0x4f5a61, sun: 0xe6ecef, power: 0.6, hemi: 1.7, env: 0.95 },
    nightRain: { top: 0x030508, mid: 0x0a0e14, low: 0x030406, sun: 0x93a8cc, power: 0.3, hemi: 0.42, env: 0.22 },
    daySnow: { top: 0xa6b0b8, mid: 0xc6cdd2, low: 0x868f96, sun: 0xeef3f8, power: 0.75, hemi: 1.75, env: 0.95 },
    nightSnow: { top: 0x0a0d12, mid: 0x161b22, low: 0x070a0e, sun: 0xa7b6cc, power: 0.32, hemi: 0.5, env: 0.26 },
  };
  /* a clear sky in the north: the sun is low, and the light warm at the horizon */
  Object.assign(SKY, {
    dayNorth: { top: 0x5583ad, mid: 0xbfd0da, low: 0x5a6872, sun: 0xffe0b8, power: 3, hemi: 1.45, env: 1 },
    nightNorth: { top: 0x050b14, mid: 0x11202a, low: 0x050a0e, sun: 0x9db4d6, power: 0.95, hemi: 0.55, env: 0.32 },
  });
  /* morning and evening (14.5.6): the sun stands low, warm where it is and blue away from it (`stage`: the glow round it) */
  Object.assign(SKY, {
    dayLow: { top: 0x587da6, mid: 0xc9bfb4, low: 0x625f63, sun: 0xffbf85, power: 4.1, hemi: 1.5, env: 0.95 },
    nightLow: { top: 0x04070d, mid: 0x0f1722, low: 0x04060a, sun: 0x93a8cc, power: 0.9, hemi: 0.5, env: 0.3 },
  });
  /* the color of the drops, by day and at night */
  const DROP = { day: 0xd3dce1, night: 0x8f8c84, daySnow: 0xf6f9fb, nightSnow: 0xbdbcb8 };
  /* what no rain wets, by the material's name: it is under glass, or gives light itself */
  const DRY = /hangar|lamp|glass|screen|cockpit|seat|visor|strip|well|duct|skin|lips/,
    /* of the ship: what lies flat on the deck, or shines, or is under water throws no shadow that is seen */
    NOSHADE = /^(white|yellow|red|plate|track|pit|slot|cable|antifoul|boot|hangar_deck|lamp.*|glass.*)$/,
    /* the flight deck's own: water stands on them */
    FLAT = ['deck', 'white', 'yellow', 'red', 'plate', 'track', 'pit', 'slot'];
  /* the last of the approach: s before the wires from which an aircraft is seen, its speed over the deck (m/s:
     what the rules' run-out begins with), the slope it comes down (3.5°) and how far its nose is up (rad) */
  const APPROACH = { from: 45, speed: 53, slope: 0.061, nose: 0.14 };
  /* The wheels take the deck (the user: from flight to the roll along the deck it was too abrupt): the legs give way and come back (`spring`
     rad/s, `damp` a s: the fall of the approach ends in them, not in one frame), the nose comes down in `nose` s, the run goes on as fast as
     it was until the hook has its wire, and is braked with the force coming and going over `ease` of that time; meanwhile the nose dips (rad) */
  const TOUCH = { spring: 6.5, damp: 5, nose: 0.75, ease: 0.2, dip: 0.018 };
  /* flying away — off a catapult, or round again after a wave-off or a bolter: for how many s it is seen, the
     climb (m/s) it comes to in about `ease` s, how it gathers way (m/s²), its nose (rad), the turn clear of the
     ship's course (m/s² to the side) with its bank (rad), how long one that missed the wires runs on along the
     deck, and when the wheels are up; `round`: the climb of one that goes round again (it passes low over the
     deck) */
  const FLY = { for: 15, climb: 10, round: 5, ease: 1.6, acc: 6, nose: 0.2, turn: 2.2, bank: 0.3, deck: 2.6, gear: 3 };
  /* the helicopter with the supplies: `in` s on its way to a hover `hover` m over its place, where it is `over`
     s before the rules have it down; it comes down `sink` m/s, gathers way `acc` m/s² and rises `rise` m a meter
     flown; the courses it comes on and leaves on (rad), and for how long it is seen leaving */
  const HELO = { in: 26, over: 4, hover: 12, sink: 2.5, acc: 2.5, rise: 0.06, from: 0.45, to: -0.5, for: 24 };
  /* the wires: how high one lies, how fast one that was
     let go runs back (m/s), and the first of the three a hook can reach from where the rules put it down */
  const WIRE = { y: 0.1, back: 34, first: 2, thick: 0.09 };
  /* flaps, wheels and hook down */
  const LANDING = { flap: 38, ail: 30, slat: 16, slat2: 16, stab: -6, hook: 52 };
  /* m/s an aircraft is rolled between an elevator and its bay */
  const ROLL = 3.5;
  /* a tractor's wheels' radius, m */
  const WHEEL = 0.38;
  /* the sun as it stands when the ship heads into the wind; the point of her middle line she turns about */
  const SUN = [15, 54.6, -40],
    /* how high it stands in the north */
    LOW = 19,
    /* … and of a morning or an evening */
    DUSK = 12,
    PIVOT = 100;
  /* the board's colors, for what is painted on the deck and written over it */
  const COL = {
    ok: 0x5fd38a,
    wait: 0xe9b13c,
    bad: 0xff4a3d,
    hint: 0x7fd4ff,
    mark: 0x7fd4ff,
    white: 0xffffff,
    launch: 0xe9b13c,
    stay: 0x8496aa,
    spare: 0xb9a57a,
    recover: 0x4fc4b4,
  };
  /* what is painted on the deck: how many corners it may have, and how far above the deck it lies */
  const INK = { max: 90000, y: 0.07 };
  /* the shirts (the board's colors are lighter: these are cloth in the sun) */
  const SHIRT = { fuel: 0x7c52b4, arm: 0xc63a30, fix: 0x3c8c4c };
  /* where the three of a team stand about its place: m ahead and to the right */
  const TRIO = [
    [0, 0],
    [0.9, 0.8],
    [-0.7, 1.1],
  ];
  /* how fast parts go to where they belong: degrees a second (a wing, a deflector, a figure's limbs), m/s (a
     shuttle coming back) */
  const RATE = { part: 40, jbd: 22, limb: 260, gait: 720, shuttle: 25 };
  /* A team at its work, in the aircraft's own frame (m ahead of its middle, m to starboard — the rules send the
     fuel to its right side, the weapons to its left, the repair to its nose): where each of the three stands,
     and what each does there (a pose of the figure's file) */
  const WORK = {
    fuel: [
      [3.2, 2.5],
      [4.6, 3.2],
      [1.5, 4.5],
    ],
    arm: [
      [2.6, -2.6],
      [3.9, -4],
      [1.2, -5.4],
    ],
    fix: [
      [7, 2.5],
      [9.9, 0.5],
      [6.2, -2.3],
    ],
  };
  /* the same team at a fire: well off its nose, two with a hose each and one who points; what comes out of the hoses */
  const FIGHT = [
      [15, 4.2],
      [14, -5],
      [18, -0.6],
    ],
    LANCE = { armL: 58, armR: 66, foreL: 30, foreR: 14, legL: 14, shinL: -16, legR: -12, shinR: -6 },
    WATER = { life: 1, hex: 0xdce8f0, a: 0.36, rough: 0.35, fall: 9.8, rate: 120 },
    /* How they stand while they wait: not all alike, and not for ever the same (degrees by the part, as a pose of the file) */
    IDLE = [
      { arm: 4, fore: 8 },
      /* hands on his hips */
      { arm: -24, fore: 74, legL: 5, legR: -5 },
      /* arms folded */
      { arm: 30, fore: 98, legR: 4 },
      /* a hand at his headset */
      { armR: 58, foreR: 122, armL: 6, foreL: 12, legL: -5 },
      /* one foot ahead */
      { armL: -8, foreL: 20, armR: 12, foreR: 24, legL: 12, shinL: -14, legR: -4 },
      /* he looks at his watch */
      { armL: 38, foreL: 92, armR: 3, foreR: 8 },
    ];
  const JOB = { fuel: ['work', 'work', 'stand'], arm: ['work', 'work', 'point'], fix: ['work', 'work', 'work'] };
  /* the weapons' cart beside the aircraft, how far behind its team it is pulled */
  const CART = { at: [5.9, -4.7], behind: 2.4 };
  /* steam, smoke and flames: how many puffs there may be at once, and what each kind is — its color, how thick
     it is, for how long it lasts (s; set anew for each), and whether it gives light itself */
  const PUFF = { max: 2800 },
    STEAM = { life: 3, hex: 0xf2f5f7, a: 0.32, rough: 0.5 },
    TIRES = { life: 2, hex: 0x9ea6ae, a: 0.32 },
    FIRE = { life: 1, hex: 0x19191b, a: 1, heat: 0.8, rough: 1 },
    SMOKE = { life: 5, hex: 0x45413e, a: 0.42, rough: 1 };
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
    /* the renderer and what every ship has, once they are asked for; the ships that were read, by their ids; the one that is in the
       scene, and what its file says of it (`three`) */
    base = null,
    laid = false,
    kit = null,
    M = null,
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
    moved = false,
    /* the sea's level and the hangar's deck, m under the flight deck: the ship's file says */
    level = -19.5,
    deep = 10.5;
  const kits = {};
  const kind = name => name.replace(/[LR]$/, '');
  const toward = (v, to, step) => (Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step);
  const smooth = u => u * u * (3 - 2 * u);
  /* (chance for what is only looked at: the game's own stream is the rules') */
  let dice = 20261227;
  const rnd = () => (dice = (dice * 1664525 + 1013904223) >>> 0) / 4294967296;
  const puffs = [],
    edge = {};
  let xray = false,
    aim = null,
    fog = null,
    cable = null,
    flame = null,
    rubber = null,
    /* how light the smoke is: less on a night shift */
    lit = 1,
    burning = 0,
    frameSec = 0,
    clustered = false,
    air = null,
    drip = 0;

  /* ---- the place: the sky, the sun, the sea ---- */
  const hues = { top: 0, mid: 0, low: 0, sun: 0 };
  /* between two skies, k of the way: → `out` */
  function blend(a, b, k, out) {
    for (const n of ['top', 'mid', 'low', 'sun'])
      (out[n] = out[n] || new THREE.Color()).set(a[n]).lerp(hue.set(b[n]), k);
    for (const n of ['power', 'hemi', 'env']) out[n] = lerp(a[n], b[n], k);
    return out;
  }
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
  /* the sky's colors are at its corners (`paint`); over them thin clouds, stars on a clear night, and the glow round a low sun */
  let above = null;
  function heaven() {
    const S = THREE.TSL,
      m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false }),
      soft = SEA.tex().soft,
      d = S.positionLocal.normalize(),
      up = d.y.max(0),
      /* (on a flat layer over the ship: they crowd together toward the horizon) */
      q = d.xz.div(up.add(0.14)).mul(0.16),
      n = S.texture(soft, q)
        .r.mul(0.5)
        .add(S.texture(soft, q.mul(2.7).add(0.31)).g.mul(0.32))
        .add(S.texture(soft, q.mul(6.9).add(0.67)).b.mul(0.18));
    above = {
      cloud: S.uniform(0),
      tint: S.uniform(new THREE.Color(1, 1, 1)),
      stars: S.uniform(0),
      glow: S.uniform(0),
      warm: S.uniform(new THREE.Color(1, 0.6, 0.3)),
      sun: S.uniform(new THREE.Vector3(0, 1, 0)),
    };
    const veil = S.smoothstep(0.47, 0.7, n)
        .mul(S.smoothstep(0.015, 0.2, up))
        .mul(above.cloud),
      cell = d.mul(150),
      id = cell.floor(),
      h = S.fract(S.sin(id.dot(S.vec3(12.9898, 78.233, 37.719))).mul(43758.5453)),
      star = S.smoothstep(0.972, 1, h)
        .mul(S.smoothstep(0.34, 0.06, cell.fract().sub(0.5).length()))
        .mul(S.smoothstep(0.03, 0.2, up))
        .mul(above.stars),
      near = d.dot(above.sun).max(0),
      glow = near.pow(5).mul(0.45).add(near.pow(60).mul(0.9)).mul(above.glow);
    let c = S.attribute('color', 'vec3');
    c = S.mix(c, above.warm, glow.min(0.85));
    c = S.mix(c, above.tint.add(above.warm.mul(glow).mul(0.5)), veil.mul(0.62));
    m.colorNode = S.vec4(c.add(S.vec3(0.85, 0.92, 1).mul(star).mul(veil.oneMinus())), 1);
    return m;
  }
  function stage() {
    scene = new THREE.Scene();
    /* (js/herd.js does it) */
    scene.matrixWorldAutoUpdate = false;
    camera = new THREE.PerspectiveCamera(32, 1, 2, 9000);
    const sky = new THREE.SphereGeometry(6300, 32, 16);
    sky.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sky.attributes.position.count * 3), 3));
    dome = new THREE.Mesh(sky, heaven());
    dome.position.set(166, 0, 0);
    paint(SKY.day);
    scene.add(world);
    world.add(dome);
    try {
      const place = new THREE.Scene(),
        gen = new THREE.PMREMGenerator(renderer);
      place.add(dome.clone());
      air = { gen, place, map: gen.fromScene(place), k: 0 };
      scene.environment = air.map.texture;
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
    sun.shadow.mapSize.setScalar(FINE[level3].shadow);
    Object.assign(sun.shadow.camera, { left: -208, right: 208, top: 208, bottom: -208, near: 1, far: 1344 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.25;
    scene.add(sun);
  }
  /* the sea she stands in (js/sea.js): her file says where her waterline runs and how far below the deck it is */
  function ocean(K) {
    hullOf(K);
    sea = SEA.mesh({ sky: SKY.day, sun: sunDir, light: sun.color });
    /* (she asks the lights only for the sun's shadow: the lamps on deck are nothing to her) */
    sea.material.lightsNode = THREE.TSL.lights([sun]);
    sea.position.set(166, level, 0);
    /* (the sea after the ship, the sky after the sea: what is hidden is not worked out) */
    sea.renderOrder = 0.5;
    dome.renderOrder = 0.6;
    world.add(sea);
  }
  function hullOf(K) {
    const sc = K.file.scene,
      W = sc.waterline;
    if (sc.sea !== undefined) level = sc.sea;
    if (sc.hangar !== undefined) deep = -sc.hangar;
    SEA.ship({ outline: W.outline, stern: W.stern, stem: W.stem, speed: WAY });
  }
  /* another ship than the last: hers is what stands in the scene now, on her own waterline, with her own lamps */
  function aboard(K) {
    if (kit === K) return;
    if (xray) open(false);
    for (const q of Object.values(kits)) {
      if (!q.ready) continue;
      q.thing.g.root.visible = q === K;
      for (const m of Object.values(q.sprayers).flat()) m.g.root.visible = false;
      for (const r of [...(q.arrest.run || []), ...Object.values(q.bridles).flat()]) r.visible = false;
    }
    kit = K;
    M = K.M;
    ship = K.thing;
    hullOf(K);
    sea.position.y = level;
    FLEET.sink(level);
    NORTH.sink(level);
    RAID.sink(level);
    HARBOR.sink(level, Math.max(...K.file.scene.waterline.outline.map(p => p[1])));
    LAMPS.rig(M.lamps);
    cable = null;
    helm.h = undefined;
  }
  /* what shines is shone on by the sky there is: written anew as it closes, in eight steps (a night's is the
     day's, faint: `env`) */
  function mirror(gloom, snow, style) {
    const k = Math.round(gloom * 8) / 8,
      key = k + (snow ? 's' : '') + style;
    if (!air || air.k === key) return;
    air.k = key;
    paint(blend(SKY['day' + style], snow ? SKY.daySnow : SKY.dayRain, k, {}));
    air.gen.fromScene(air.place, 0, 0.1, 9000, { renderTarget: air.map });
  }
  /* day, or a night shift; gloom: how far a squall has closed the sky, 0 … 1 */
  const under = { night: null, gloom: 0, snow: false, north: false, low: false };
  function mood(night, gloom, snow, north, low) {
    const n = night ? 'night' : 'day',
      style = north ? 'North' : low ? 'Low' : '',
      sky = blend(SKY[n + style], SKY[n + (snow ? 'Snow' : 'Rain')], gloom, hues);
    above.cloud.value = (1 - gloom) * (night ? 0.5 : 1);
    above.tint.value.copy(sky.mid).lerp(hue.set(night ? 0x26303c : low ? 0xf0d3b8 : 0xf2f5f8), 0.75);
    above.stars.value = night ? (1 - gloom) ** 2 : 0;
    above.glow.value = low && !night ? 1 - gloom : 0;
    mirror(gloom, snow, style);
    paint(sky);
    sun.color.set(sky.sun);
    sun.intensity = sky.power;
    hemi.intensity = sky.hemi * (scene.environment ? 1 : 2);
    scene.environmentIntensity = sky.env;
    SEA.sky(sky.top, sky.mid);
    SEA.light(sunDir, sky.sun, (night ? 0.12 : 1) * (1 - 0.85 * gloom));
    lit = (night ? 0.3 : 1) * (1 - 0.3 * gloom);
    SEA.cold = north ? 1 : 0;
    SEA.dusk(night ? 0.12 : 1 - 0.35 * gloom);
    if (under.night !== night) LAMPS.night(night);
    under.night = night;
    under.gloom = gloom;
    under.snow = snow;
    if (under.north !== north || under.low !== low) {
      under.north = north;
      under.low = low;
      sunlight();
    }
  }

  /* ---- the weather: the squall's sky, the rain, the wet deck (js/rain.js) ---- */
  function wetting(K, names) {
    const own = K.file.materials;
    for (const name in own) {
      if (DRY.test(name)) continue;
      if (FLAT.includes(name))
        RAIN.soak(own[name], SEA.T.soft, false, false, { thin: /^(white|yellow|red)$/.test(name) ? 0.3 : 1 });
      else RAIN.soak(own[name], null, name === 'hull' || name === 'boot', true, { grain: SEA.T.soft });
    }
    K.file.root.traverse(o => {
      if (o.isMesh && NOSHADE.test(o.material.name)) o.castShadow = false;
    });
    /* (snow lies on an aircraft as it has caught it) */
    for (const k of names)
      for (const g of [T[k].herd, T[k]])
        for (const name in g.materials)
          if (!DRY.test(name))
            RAIN.soak(g.materials[name], null, false, TYPES[k] ? 'craft' : false, { grain: SEA.T.soft });
  }
  /* two shifts in five are flown in the morning or the evening: by what the day was dealt, so that it is the same each time. It is only
     looked at: no rule knows of it. (`over`: for the tests) */
  let over = null;
  const dusk = S =>
    over !== null
      ? over
      : !!S.wind && !S.box && chance({ rs: (S.wind.from * 7919 + S.limit * 13 + S.wind.kt) | 0 }) < 0.4;
  function weather(S) {
    const W = RAIN.at(S.wx, now),
      night = !!(S.wx && S.wx.night),
      north = !!(S.wx && S.wx.north),
      low = !night && !north && dusk(S);
    /* (the sky is painted anew only when it can be seen to have changed) */
    const end = W.gloom === 0 || W.gloom === 1;
    if (
      under.night !== night ||
      under.snow !== W.snow ||
      under.north !== north ||
      under.low !== low ||
      Math.abs(W.gloom - under.gloom) > (end ? 0 : 0.01)
    )
      mood(night, W.gloom, W.snow, north, low);
    /* it rains no faster when the game runs fast, and hangs in the air while it is paused */
    drip = still ? now : drip + (gdt > 0 ? frameSec : 0);
    RAIN.show(W, hues.mid, hue.set(DROP[(night ? 'night' : 'day') + (W.snow ? 'Snow' : '')]), drip, night);
    LAMPS.haze(W.fall);
    SEA.mist(1 / lerp(1 / SEA.MIST[0], 1 / RAIN.seen(W), Math.sqrt(W.fall)));
  }

  /* ---- a model that stands in the scene ---- */
  /* one more of a model that was read: a tree of its own, where its parts rest and where they are now */
  function thing(tpl, opt) {
    const of = tpl.herd || tpl,
      g = opt === null ? tpl : GLB.copy(of, opt),
      rest = {};
    HERD.adopt(g, of);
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
  /* An aircraft that is taken off the scene is kept for the next one of its kind. (three.js never lets go of a mesh whose material is
     shared with others: every shift, those behind the main menu too, left 2 to 4 MB behind) */
  const spare = {};
  function gone(p) {
    scene.remove(p.g.root);
    (spare[p.like] = spare[p.like] || []).push(p);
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
    const f = clamp((L.until - t) / (L.sec || SIM.K.LIFT), 0, 1);
    return L.phase === 'idle' ? 0 : L.phase === 'lower' ? 1 - f : L.phase === 'raise' ? f : 1;
  }
  /* where a type's wheels stand in its model: m ahead of its middle, the main ones and the nose one's (read off the file, once) */
  const feet = {};
  function feetOf(type) {
    const k = M.model[type] || type;
    if (feet[k]) return feet[k];
    const N = T[k] && T[k].nodes,
      out = { main: 0, nose: 0 },
      v = new THREE.Vector3();
    if (!N || !N.gearL || !N.noseGear) return out;
    for (const [name, leg] of [
      ['main', N.gearL],
      ['nose', N.noseGear],
    ]) {
      let low = Infinity,
        sum = 0,
        n = 0;
      for (const count of [false, true])
        leg.traverse(o => {
          if (!o.isMesh) return;
          o.updateWorldMatrix(true, false);
          const A = o.geometry.attributes.position;
          for (let i = 0; i < A.count; i++) {
            v.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld);
            if (!count) low = Math.min(low, v.y);
            else if (v.y < low + 0.03) {
              sum += v.x;
              n++;
            }
          }
        });
      out[name] = n ? sum / n : 0;
    }
    return (feet[k] = out);
  }
  /* how far the legs have given way tau s after the wheels took the deck, m */
  const squat = tau =>
    tau > 0
      ? ((APPROACH.speed * APPROACH.slope) / TOUCH.spring) * Math.exp(-TOUCH.damp * tau) * Math.sin(TOUCH.spring * tau)
      : 0;
  const soft = u => {
    u = clamp(u, 0, 1);
    return u * u * u * (10 - 15 * u + 6 * u * u);
  };
  /* the wire (1 … 4, from the stern) its hook takes */
  const wireOf = a => WIRE.first + ((a.id + a.passes) % 3);
  /* the run-out tau s on: [how far it has run, m, how hard it is braked, 0 … 1]; len: m in all */
  function runOut(a, tau, len) {
    const v = APPROACH.speed,
      e = TOUCH.ease,
      to = ((DECK.LA.wires || [])[wireOf(a) - 1] || DECK.LA.touch) - DECK.LA.touch + M.points[a.type].hook,
      /* (at its wire — and it stands before the rules have it stand) */
      free = clamp(to / v, 0.05, 0.55),
      all = 2 * (len / v - free),
      w = clamp((tau - free) / all, 0, 1),
      /* m/s lost, as a share, summed over the way: a force that grows, holds and lets go */
      lost = q =>
        q < e
          ? (q * q * q) / (6 * e * (1 - e))
          : ((q - e / 2) * (q - e / 2)) / (2 * (1 - e)) + (e * e) / (24 * (1 - e)),
      sum = w > 1 - e ? w - 0.5 + lost(1 - w) : lost(w);
    return [v * Math.min(tau, free) + v * all * (w - sum), tau < free ? 0 : clamp(Math.min(w, 1 - w) / e, 0, 1)];
  }
  /* where the rules have an aircraft: { x, y, z, h, pitch } — on deck, on an elevator, in its bay, on the last
     of the approach; null: nowhere to be seen. t: the time it is asked for (the rules' own if none is given) */
  function where(S, a, out, t) {
    out = out || {};
    if (t === undefined) t = S.t;
    out.pitch = out.roll = 0;
    out.y = 0;
    if (a.state === 'hangar') {
      out.x = SIM.bays(S).first + a.bay * SIM.bays(S).step;
      out.y = -deep;
      const B = berth(S, a);
      out.z = B.z;
      out.h = B.h;
      return out;
    }
    if (a.state === 'inbound' || a.state === 'final') {
      const left = a.eta - t;
      if (!(left < APPROACH.from)) return null;
      const d = Math.max(0, left) * APPROACH.speed;
      out.x = DECK.LA.touch - Math.cos(DECK.LA.h) * d;
      out.z = DECK.LA.y(out.x);
      out.h = DECK.LA.h;
      out.pitch = APPROACH.nose;
      /* (it is the main wheels that come down to the deck) */
      out.y = d * APPROACH.slope - feetOf(a.type).main * Math.sin(APPROACH.nose);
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
  /* flying away from (x, z) at the height y on the heading h, at v m/s over the deck and vy up, tau s on. side:
     which way it turns clear (starboard 1, port −1, 0: straight on); wait: s it stays on the deck first; nose:
     how its nose is up as it begins; rate: the climb it comes to, m/s */
  function climb(out, x, z, y, h, v, vy, tau, side, wait, nose, rate) {
    const k = FLY.ease,
      tc = Math.max(0, tau - wait),
      d = v * tau + 0.5 * FLY.acc * tau * tau,
      ts = Math.max(0, tau - 1.2),
      lat = side * FLY.turn * ts * ts;
    out.x = x + Math.cos(h) * d - Math.sin(h) * lat;
    out.z = z + Math.sin(h) * d + Math.cos(h) * lat;
    out.y = Math.max(0, y + vy * k * (1 - Math.exp(-tau / k)) + rate * (tc - k * (1 - Math.exp(-tc / k))));
    out.h = h + Math.atan2(2 * side * FLY.turn * ts, v + FLY.acc * tau);
    out.pitch = lerp(nose, FLY.nose, 1 - Math.exp(-tc / 0.8));
    out.roll = side * FLY.bank * clamp(ts / 2, 0, 1);
    return out;
  }
  /* on the stroke and off the end of the track: by the clock, as the rules throw it — and then on its own wings,
     which the rules do not follow (false: it is out of sight) */
  function thrown(p, out) {
    const c = DECK.cats[p.cat],
      len = Math.hypot(c.ex - c.x, c.ey - c.y),
      tau = now - p.shot - SIM.K.STROKE;
    if (tau > FLY.for) return false;
    if (tau <= 0) {
      const f = clamp(1 + tau / SIM.K.STROKE, 0, 1);
      out.x = lerp(c.x, c.ex, f * f);
      out.z = lerp(c.y, c.ey, f * f);
      out.y = out.pitch = out.roll = 0;
      out.h = c.h;
      return true;
    }
    /* (the bow catapults turn away from each other, the waist ones to port, off the ship's course) */
    climb(out, c.ex, c.ey, 0, c.h, (2 * len) / SIM.K.STROKE, 0, tau, c.y > 0 ? 1 : -1, 0, 0, FLY.climb);
    return true;
  }
  /* The helicopter with the supplies. The rules have it away, then down on its place, then away: it is shown
     coming in over the port quarter to a hover over the place, coming down when the rules have it down (a few
     seconds after them: until then it hangs over a place that is already taken by it), and leaving over the
     port bow. */
  function hover(S, a, p) {
    const H = S.helo;
    if (a.state === 'parked') return sunk(a, p);
    if (H.state === 'due') return coming(p, DECK.nodes[H.place], H.at - HELO.over - now);
    /* it is off again (or was never let down) */
    return leaving(p);
  }
  /* the player's own: down on deck, taking off, away, or back and hovering over the spot it will land on */
  function own(S, a, p) {
    if (a.state === 'airborne') return p.left || now - a.t0 < 2 ? leaving(p) : null;
    if (a.state === 'hover') return coming(p, DECK.nodes[a.above || DECK.era.pads[0]], a.eta - HELO.over - now);
    return sunk(a, p);
  }
  /* on deck, or coming down the last meters to it */
  function sunk(a, p) {
    const at = p.at;
    at.pitch = at.roll = 0;
    at.x = a.x;
    at.z = a.y;
    at.h = a.h;
    p.alt = at.y = p.alt === undefined || still ? 0 : Math.max(0, p.alt - HELO.sink * gdt);
    p.left = null;
    return at;
  }
  /* in over the port quarter to a hover over P; tau: s until it is there — then it waits, if the spot is not clear */
  function coming(p, P, tau) {
    const at = p.at;
    if (tau > HELO.in) return ((p.pad = p.slip = null), null);
    /* (sent to another spot while it is near: it flies over there, as long as the rules give it: SIM.K.OVER) */
    if (p.pad !== P) {
      const B = p.base,
        O = SIM.K.OVER;
      p.slip = p.pad && p.seen && B ? { ...B, t0: now, for: O.s + Math.hypot(B.x - P.x, B.y - P.y) / O.by } : null;
      p.pad = P;
    }
    if (p.slip) {
      const L = p.slip,
        k = smooth(clamp((now - L.t0) / L.for, 0, 1));
      P = { x: lerp(L.x, P.x, k), y: lerp(L.y, P.y, k), h: L.h + wrap(P.h - L.h) * k };
    }
    p.base = { x: P.x, y: P.y, h: P.h };
    const t = Math.max(0, tau),
      d = (HELO.acc / 2) * t * t,
      u = smooth(clamp(t / 6, 0, 1));
    at.h = lerp(P.h, HELO.from, u);
    at.x = P.x - Math.cos(HELO.from) * d;
    at.z = P.y - Math.sin(HELO.from) * d;
    p.alt = at.y = HELO.hover + d * HELO.rise + (tau < 0 ? Math.sin(now * 1.3) * 0.25 : 0);
    at.pitch = 0.1 * u * clamp((HELO.in - t) / 6, 0, 1);
    at.roll = 0;
    p.left = null;
    return at;
  }
  /* up, round to its course, and away over the port bow */
  function leaving(p) {
    const at = p.at;
    if (!p.left) {
      if (!p.seen) return null;
      p.left = { t0: now, x: at.x, y: p.alt || 0, z: at.z, h: at.h };
    }
    const L = p.left,
      tau = now - L.t0;
    if (tau < 0 || tau > HELO.for) return null;
    const t = Math.max(0, tau - 3),
      d = (HELO.acc / 2) * t * t,
      u = smooth(clamp(t / 5, 0, 1));
    at.h = L.h + wrap(HELO.to - L.h) * u;
    at.x = L.x + Math.cos(HELO.to) * d;
    at.z = L.z + Math.sin(HELO.to) * d;
    p.alt = at.y = L.y + Math.max(0, HELO.hover - L.y) * smooth(clamp(tau / 4, 0, 1)) + d * HELO.rise;
    at.pitch = -0.1 * u;
    at.roll = 0;
    return at;
  }
  /* The way below between the elevator `id` and a bay: over the lane along the starboard side, its corners
     rounded → { len, at(f, out) }, f = 0 on the elevator, 1 in the bay */
  /* … how it stands in it: turned the more the closer together the bays are; one that is too long for that, straight across */
  function berth(S, a) {
    const H = M.hangar;
    if (H.long && TYPES[a.type].len > 20) return H.long;
    return { z: H.z, h: H.h - Math.max(0, S.bays - DECK.era.hangar.bays) * 3.8 * DEG };
  }
  function rollWay(S, a, id, bay) {
    const B = berth(S, a),
      rolls = kit.rolls,
      lane = M.hangar.lane,
      key = [id, bay, S.bays, B.h].join('|');
    if (rolls[key]) return rolls[key];
    const E = DECK.nodes[id],
      x = SIM.bays(S).first + bay * SIM.bays(S).step,
      far = Math.abs(x - E.x) > 26,
      back = x < E.x ? -1 : 1,
      pts = [
        [E.x, E.y, E.h],
        /* (off one in the middle of the deck straight on, the way its nose looks) */
        Math.abs(E.y) < 8 ? [E.x + 14 * Math.cos(E.h), lane * 0.5, E.h] : [E.x, E.y > 0 ? lane + 4 : B.z - 3, E.h],
      ];
    if (far && Math.abs(E.y) < 8) pts.push([x - back * 12, lane, E.h]);
    else if (far) pts.push([E.x + back * 8, lane, 0], [x - back * 9, lane, 0]);
    pts.push([x, B.z, B.h]);
    /* every half meter, then the mean of those near it: no corners */
    let P = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2)),
        turn = wrap(b[2] - a[2]);
      for (let k = i > 1 ? 1 : 0; k <= n; k++)
        P.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), a[2] + (turn * k) / n]);
    }
    for (let pass = 0; pass < 2; pass++)
      P = P.map((_, i) => {
        const k = Math.min(8, i, P.length - 1 - i),
          m = [0, 0, 0];
        for (let j = i - k; j <= i + k; j++) for (let c = 0; c < 3; c++) m[c] += P[j][c] / (2 * k + 1);
        return m;
      });
    return (rolls[key] = {
      len: P.length / 2,
      at(f, out) {
        const g = clamp(f, 0, 1) * (P.length - 1),
          i = Math.min(P.length - 2, Math.floor(g));
        out.x = lerp(P[i][0], P[i + 1][0], g - i);
        out.z = lerp(P[i][1], P[i + 1][1], g - i);
        out.h = lerp(P[i][2], P[i + 1][2], g - i);
      },
    });
  }
  /* One that is below: standing in its bay, or rolled to or from an elevator. The rules give it K.STOW to be off
     the platform or on it; here it takes the time it needs, begun with the platform's coming down when it goes
     up, and ended in its bay when the platform is long gone. */
  function rolled(S, a, p, at) {
    const K = SIM.K;
    let L = null;
    for (const id in S.lift) if (S.lift[id].ac === a.id) L = S.lift[id];
    if (a.state === 'hangar') p.bay = a.bay;
    let to = 0,
      bay = p.bay,
      end = 0;
    if (a.state === 'lift' && L && L.phase === 'stow') {
      to = 1;
      if (!p.roll || p.roll.to !== 1) bay = SIM.freeBay(S, L.id);
      else bay = p.roll.bay;
    } else if (a.state === 'lift' && L && L.phase === 'load') {
      to = -1;
      end = L.until;
    } else if (a.state === 'hangar' && a.call && L && L.phase === 'lower') {
      to = -1;
      end = L.until + K.STOW;
    } else if (a.state === 'hangar' && p.roll && p.roll.to === 1) {
      to = 1;
      if (p.roll.bay !== a.bay) return (p.roll = null);
    }
    if (!to || bay === undefined || bay < 0) return (p.roll = null);
    if (!p.roll || p.roll.to !== to) {
      const way = rollWay(S, a, L.id, bay),
        sec = Math.max(K.STOW, way.len / ROLL),
        t0 = to > 0 ? L.until - K.STOW : Math.max(now, end - sec);
      p.roll = { to, bay, way, t0, sec: to > 0 ? sec : Math.max(0.1, end - t0) };
    }
    const f = (now - p.roll.t0) / p.roll.sec;
    if (to > 0 && f >= 1 && a.state === 'hangar') return (p.roll = null);
    const u = smooth(clamp(f, 0, 1));
    p.roll.way.at(to > 0 ? u : 1 - u, at);
  }
  /* … and where it is shown: the same, on its way between two steps of the rules — and what the rules do not
     follow at all: the climb away from a catapult and from a pass that came to nothing, the run-out by the
     clock, the way between an elevator and a bay below, the helicopter's flight */
  function shown(S, a, p) {
    const K = SIM.K,
      out = p.at;
    if (p.helo && S.helo && S.helo.ac === a.id) return hover(S, a, p);
    if (p.heli && ['airborne', 'hover', 'settle', 'spool'].includes(a.state)) return own(S, a, p);
    if (a.state === 'stroke' && DECK.cats[a.at]) {
      p.cat = a.at;
      p.shot = a.t0;
    }
    if (p.cat) {
      if ((a.state === 'stroke' || a.state === 'airborne') && thrown(p, out)) return out;
      p.cat = null;
    }
    if (p.away) {
      const tau = now - p.away.t0,
        W = p.away,
        /* (one that had its wheels on the deck missed the wires: it runs on along the deck and off its end) */
        foot = feetOf(a.type).main * Math.sin(W.nose),
        low = W.y + foot < 1.5,
        /* s until its wheels are on the deck */
        hit = low ? Math.max(0, W.y + foot) / (APPROACH.speed * APPROACH.slope) : 0,
        v = APPROACH.speed,
        vy = low ? 0 : -v * APPROACH.slope,
        wait = low ? FLY.deck + hit : 0;
      if (tau >= 0 && tau < FLY.for && !p.air && !SIM.onDeck(a)) {
        climb(out, W.x, W.z, low ? 0 : W.y, DECK.LA.h, v, vy, tau, 0, wait, low ? 0.05 : W.nose, FLY.round);
        if (low) {
          out.pitch = lerp(W.nose, out.pitch, soft((tau - hit) / TOUCH.nose));
          out.legs = tau >= hit && out.y < 0.02;
          out.y +=
            Math.max(0, hit - tau) * APPROACH.speed * APPROACH.slope -
            feetOf(a.type).main * Math.sin(out.pitch) -
            squat(tau - hit);
        }
        return out;
      }
      p.away = null;
    }
    if (a.state === 'rollout') {
      /* the wire stops it: by the clock, from and to where the rules have it. (They look ten times a second: its wheels took the deck
         a moment before they saw it, and what is drawn is a step late — so it may still be coming in) */
      const LA = DECK.LA,
        tau = now - (a.t0 >= a.eta && a.t0 - a.eta < 0.11 ? a.eta : a.t0);
      out.h = LA.h;
      out.roll = 0;
      if (tau < 0) {
        out.x = LA.touch + Math.cos(LA.h) * APPROACH.speed * tau;
        out.pitch = APPROACH.nose;
        out.y = -tau * APPROACH.speed * APPROACH.slope - feetOf(a.type).main * Math.sin(out.pitch);
      } else {
        const [gone, hard] = runOut(a, tau, (DECK.nodes.T.x - LA.touch) / Math.cos(LA.h));
        out.x = LA.touch + Math.cos(LA.h) * gone;
        out.pitch = APPROACH.nose * (1 - soft(tau / TOUCH.nose)) - TOUCH.dip * hard;
        out.y = -feetOf(a.type).main * Math.sin(out.pitch) - squat(tau);
        out.legs = true;
      }
      out.z = LA.y(out.x);
      p.tr.t1 = undefined;
      return out;
    }
    const at = where(S, a, out, now);
    if (!at) return null;
    if (a.state === 'lift' || a.state === 'hangar') rolled(S, a, p, at);
    if (!SIM.onDeck(a)) {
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

  /* the player's ships as they are to look (js/home.js, js/paint.js), by their kinds: kept until there is something to paint */
  const coats = {};
  /* … each one's alone. (`paint` in the ship's file: where it goes, js/paint.js) */
  const mine = K => !!K && !!K.M.paint && !!coats[K.id];
  /* who leads its squadron: the one with the lead's number; where nobody has it (a single shift), the first of its type */
  function lead(a) {
    const no = mine(kit) && coats[kit.id].leads && coats[kit.id].leads[a.type],
      all = state ? state.ac.filter(o => o.type === a.type && !o.helo && o.state !== 'lost') : [];
    return all.some(o => o.modex === no) ? a.modex === no : !!all[0] && all[0].id === a.id && !state.bare;
  }
  function dress(H) {
    coats[H.era] = H;
    for (const [id, p] of planes) if (state && state.ac[id]) p.lead = lead(state.ac[id]);
    const K = kits[H.era];
    return K && K.ready && mine(K) ? painted(K) : Promise.resolve();
  }

  const painted = K => PAINT.wear({ ...T, ship: K.file }, K === kit ? planes : new Map(), coats[K.id]);

  /* ---- the aircraft ---- */
  function plane(a) {
    let p = planes.get(a.id);
    if (p) return p;
    const like = [kit.id, a.type, mine(kit) ? 'own' : '', a.modex === undefined ? '' : 'no'].join(),
      old = spare[like] && spare[like].pop();
    if (old) {
      /* (nothing of the one it was but its shapes) */
      const { g, rest, flame, code, crest } = old;
      p = { g, rest, cur: {}, ...(flame && { flame }), ...(code && { code }), ...(crest && { crest }) };
      for (const m of [...(flame || []), code, crest]) if (m) m.visible = false;
      scene.add(g.root);
    } else p = thing(T[M.model[a.type] || a.type], { own: ['names'] });
    p.like = like;
    p.helo = !!a.helo;
    /* (the player's own: js/sim.js has it take off and land) */
    p.heli = SIM.heli(a);
    p.rev = 0;
    /* (it rolls about its own length, then lifts its nose, then is turned to its heading) */
    p.g.root.rotation.order = 'YZX';
    p.pitch = 0;
    p.load = null;
    p.spin = 0;
    p.at = {};
    p.tr = {};
    p.seen = false;
    /* (a helicopter has room for two signs) */
    if (a.modex !== undefined) GLB.number(p.g, p.heli ? a.modex % 100 : a.modex);
    /* (what the snow on it is asked by: js/rain.js) */
    p.frost = 0;
    p.g.root.traverse(o => o.isMesh && (o.userData.host = p));
    p.type = a.type;
    p.stars = a.stars;
    p.lead = lead(a);
    if (mine(kit)) PAINT.name(p, coats[kit.id]);
    planes.set(a.id, p);
    return p;
  }
  /* the flames of full power in the two nozzles: on the stroke and flying away */
  function burner(p, on) {
    if (!p.flame) {
      if (!on || !M.points[p.type].nozzle) return;
      if (!flame) {
        /* a cone that thins and fades aft, its mouth at x = 0 */
        const g = new THREE.CylinderGeometry(0.05, 0.36, 5, 10, 5, true);
        g.rotateZ(Math.PI / 2);
        g.translate(-2.5, 0, 0);
        const n = g.attributes.position.count,
          col = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) {
          const u = clamp(-g.attributes.position.getX(i) / 5, 0, 1);
          col.set([1.7, lerp(1.4, 0.7, u), lerp(1, 0.25, u), 0.9 * (1 - u) ** 1.5], i * 4);
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 4));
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
        flame = { g, m };
      }
      p.flame = [-1, 1].map(side => {
        const f = new THREE.Mesh(flame.g, flame.m);
        const at = M.points[p.type].nozzle;
        f.position.set(at[0], at[1], side * at[2]);
        f.renderOrder = 3;
        p.g.root.add(f);
        return f;
      });
    }
    for (const f of p.flame) {
      f.visible = on;
      if (on && gdt) f.scale.set(0.8 + 0.35 * rnd(), 1, 1);
    }
  }
  /* whoever sits in it, by the names of the files */
  const ABOARD = ['pilot', 'wso', 'rio', 'bn'];
  function aircraft(S, dt) {
    const K = SIM.K;
    /* (through the opening of an elevator that is down the hangar is seen) */
    let inside = false;
    for (const id in S.lift) if (S.lift[id].phase !== 'idle') inside = true;
    for (const a of S.ac) {
      /* (one that is nowhere to be seen and never was has no model yet) */
      const H = a.helo && S.helo && S.helo.ac === a.id ? S.helo : null,
        due = H && H.state === 'due' && now > H.at - HELO.over - HELO.in;
      if (!planes.has(a.id) && !due && a.state !== 'hover' && !where(S, a, tmp, now)) continue;
      const p = plane(a),
        N = p.g.nodes,
        poses = p.g.scene.poses,
        air = (a.state === 'inbound' || a.state === 'final') && a.eta - now < APPROACH.from;
      /* it was coming in, and now it is neither coming nor down: it was waved off or missed the wires, and goes
         round — from where it was last seen */
      if (p.seen && p.air && !air && !p.helo && !SIM.onDeck(a))
        p.away = { t0: p.when, x: p.at.x, y: p.at.y, z: p.at.z, nose: p.pitch };
      p.air = air;
      /* (when it was last seen coming in: it goes on from there, and does not stand still for a frame) */
      if (air) p.when = now;
      p.at.legs = false;
      const at = shown(S, a, p);
      if (!at) {
        p.g.root.visible = p.seen = false;
        p.tr.t1 = undefined;
        continue;
      }
      /* (one that was out of sight is as it should be at once: nobody saw its wings unfold) */
      /* the snow it has caught: gone from the tail forward as it is sprayed */
      p.frost = clamp((a.ice || 0) / SIM.K.ICE.after, 0, 1);
      if (a.spray) p.frost *= clamp((a.spray.to - now) / (a.spray.to - a.spray.from), 0, 1);
      if (at.y > 0.3 && !SIM.onDeck(a)) aloft(at);
      const seen = p.seen;
      /* (a helicopter's model stands about its mast, which is ahead of where the rules have it) */
      p.off = TYPES[a.type].mast || 0;
      put(p, at.x + p.off * Math.cos(at.h), at.y, at.z + p.off * Math.sin(at.h), at.h);
      p.seen = true;
      /* (over the hangar when it is looked into it would be in the way: its outline is painted instead; one
         that is below is drawn only while somebody can see it) */
      p.cut = overCut(at);
      if (p.cut || (a.state === 'hangar' && !xray && !inside)) p.g.root.visible = false;
      /* (its nose comes down as the wheels take the deck, not between two frames) */
      p.pitch = seen && dt && !at.legs ? toward(p.pitch, at.pitch, 0.5 * dt) : at.pitch;
      p.g.root.rotation.z = p.pitch;
      p.g.root.rotation.x = at.roll;
      if (p.helo) {
        pose(p, at.y > 0.5 && poses.flight ? poses.flight : poses.parked, RATE.part, seen ? dt : 0);
        /* the rotor turns while it is on deck: that is the room it takes */
        p.spin += dt * 21;
        N.rotor.quaternion.setFromAxisAngle(axis.fromArray(p.g.extras.rotor.axis), p.spin);
        N.tailRotor.quaternion.setFromAxisAngle(axis.fromArray(p.g.extras.tailRotor.axis), p.spin * 4.6);
        continue;
      }
      if (p.heli) {
        /* its rotor turns when it is spread, from its start to its landing; standing, its blades are folded back */
        const flies = a.state === 'airborne' || a.state === 'hover',
          want = flies || a.state === 'spool' || (a.state === 'settle' && a.until - now > 12) ? 1 : 0;
        p.rev = seen && dt ? toward(p.rev, want, dt / (want ? 14 : 7)) : want;
        const turns = p.rev > 0.01;
        if (turns) p.spin = (p.spin + dt * 21 * p.rev) % TAU;
        else if (p.spin) p.spin = dt ? toward(p.spin, 0, dt * 2) : 0;
        pose(
          p,
          turns || p.spin || a.state === 'spool' ? (at.y > 0.5 ? poses.flight : poses.parked) : poses.folded,
          RATE.part,
          seen ? dt : 0
        );
        N.rotor.quaternion.setFromAxisAngle(axis.fromArray(p.g.extras.rotor.axis), p.spin);
        N.tailRotor.quaternion.setFromAxisAngle(axis.fromArray(p.g.extras.tailRotor.axis), p.spin * 4);
        if (N.crew) N.crew.visible = !!a.pilot;
        if (p.g.scene.hard) laden(S, a, p);
        continue;
      }
      /* s since it left the catapult's track (−1: it has not) */
      const up = p.cat && a.state === 'airborne' ? Math.max(0, now - p.shot - K.STROKE) : -1,
        away = !!p.away,
        cat = a.state === 'hookup' || a.state === 'ready' || a.state === 'stroke',
        clean = up > FLY.gear,
        P =
          air || away || a.state === 'rollout'
            ? poses.landing || LANDING
            : clean
              ? poses.flight
              : (cat && (a.spread || TYPES[a.type].jet)) || up >= 0
                ? poses.launch
                : a.spread
                  ? poses.spread
                  : /* (below and on an elevator its fin is folded, too, if it is too high) */
                    (poses.stowed && (a.state === 'hangar' || a.state === 'lift') && poses.stowed) || poses.parked;
      pose(p, P, RATE.part, seen ? dt : 0);
      /* the wheels are up once it is well off the bow (the file says what a flying one does not show) */
      if (clean !== p.clean) {
        p.clean = clean;
        for (const k of (p.g.scene.hidden && p.g.scene.hidden.flight) || []) if (N[k]) N[k].visible = !clean;
      }
      if (N.propL) {
        /* an E-2D: its propellers turn while somebody sits in it, its dish always */
        if (a.pilot || air || away || up >= 0) p.spin = (p.spin + dt * 34) % TAU;
        for (const k of ['propL', 'propR'])
          N[k].quaternion.setFromAxisAngle(axis.fromArray(p.g.extras[k].axis), p.spin);
        if (a.pilot || up >= 0 || air) p.dish = ((p.dish || 0) + dt * 0.6) % TAU;
        if (N.dome) N.dome.quaternion.setFromAxisAngle(axis.fromArray(p.g.extras.dome.axis), p.dish || 0);
      } else burner(p, a.state === 'stroke' || up >= 0 || away);
      if (a.state === 'stroke' && gdt) {
        /* steam out of the track behind the shuttle, blown aft: all along what it has run since the last frame,
           in puffs of every size (it read as a row of round balls) */
        const c = Math.cos(at.h),
          s = Math.sin(at.h),
          ran = ((2 * DECK.cats[a.at].len * (now - a.t0)) / K.STROKE ** 2) * gdt;
        for (p.em = (p.em || 0) + 90 * gdt; p.em >= 1; p.em--) {
          const d = 1 + (6 + ran) * rnd(),
            z = at.z - s * d + 1.6 * (rnd() - 0.5);
          STEAM.life = 1.4 + 2.6 * rnd();
          const up = 0.4 + 1.6 * rnd(),
            r = 0.4 + 0.9 * rnd();
          puff(at.x - c * d, 0.3, z, -1 - 6 * rnd(), up, rnd() - 0.5, r, 1 + 1.4 * rnd(), STEAM);
        }
      }
      if (at.legs && a.state === 'rollout' && p.down !== a.t0) {
        /* the tires' smoke where it came down */
        p.down = a.t0;
        for (let i = 0; i < 10; i++) {
          const x = at.x - 2 + rnd() * 3,
            z = at.z + (rnd() - 0.5) * 5;
          TIRES.life = 1.5 + rnd();
          puff(x, 0.4, z, -5 - 4 * rnd(), 0.5 + rnd(), rnd() - 0.5, 0.7, 1.8, TIRES);
        }
      }
      if (at.legs || p.legs) {
        /* its legs: the wheels stay on the deck whatever the aircraft does over them */
        p.legs = at.legs;
        const F = feetOf(a.type),
          up = f => (at.legs ? clamp(-at.y - f * Math.sin(at.pitch), -0.05, 0.45) : 0);
        for (const [k, f] of [
          ['gearL', F.main],
          ['gearR', F.main],
          ['noseGear', F.nose],
        ])
          if (N[k]) N[k].position.y = p.rest[k].y + up(f);
      }
      for (const k of ABOARD) if (N[k]) N[k].visible = !!a.pilot;
      laden(S, a, p);
    }
  }

  /* what hangs under it: nothing until the red shirts have armed it; a tanker carries tanks and the pod */
  function laden(S, a, p) {
    const ev = S.events && S.events[a.event - 1],
      has = a.arm >= 1 || a.hung > 0,
      /* (a day without missions says nothing of it: by its number) */
      job = S.missions ? a.load : ev && ev.tanker === a.id ? 'tanker' : a.id % 3 ? 'strike' : 'fighter',
      /* what a type carries for it, where that is not the usual */
      own = M.stores[a.type],
      load = !has ? 'clean' : own ? own[job] || own.else : job;
    if (load !== p.load) {
      const sets = p.g.scene.loadouts || {};
      if (p.g.nodes.pylons || Object.keys(sets).length)
        GLB.arm(p.g, T[kit.armory].herd, sets[load] || M.stores.all[load] || {});
      p.load = load;
    }
  }

  /* ---- steam, smoke, flames: puffs that face the eye, one mesh written anew every frame ---- */
  function fogMake() {
    const { attribute, texture, uv: at, float, vec2, vec3, mix, smoothstep, positionWorld } = THREE.TSL,
      g = new THREE.BufferGeometry(),
      pos = new THREE.BufferAttribute(new Float32Array(PUFF.max * 18), 3),
      col = new THREE.BufferAttribute(new Float32Array(PUFF.max * 24), 4),
      info = new THREE.BufferAttribute(new Float32Array(PUFF.max * 24), 4),
      uv = new Float32Array(PUFF.max * 12),
      m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      c = attribute('color', 'vec4'),
      /* what one is like: a number of its own, its age (0 … 1), how hot it began, how ragged it is */
      q = attribute('info', 'vec4'),
      p = at(),
      d = p.sub(0.5).length().mul(2),
      /* (soft: thick in its middle and nothing at its rim) */
      k = d.oneMinus().clamp(0, 1),
      n = texture(SEA.T.soft, p.mul(0.16).add(vec2(q.x, q.x.mul(1.7))))
        .r.mul(0.55)
        .add(texture(SEA.T.soft, p.mul(0.5).add(vec2(q.x.mul(3.1), q.y.mul(0.12)))).g.mul(0.45))
        .sub(0.5)
        .mul(2.6)
        .add(0.5)
        .clamp(0, 1),
      /* ragged: the noise eats it from the rim inwards, the more the older it is */
      torn = smoothstep(
        0,
        0.42,
        d
          .mul(d)
          .oneMinus()
          .sub(n.mul(q.y.mul(0.55).add(0.5)))
      ),
      /* a flame cools from white over yellow and orange to its own soot, its thin places first */
      hot = q.z.mul(q.y.mul(1.25).oneMinus()).sub(n.sub(0.35).mul(0.55).mul(q.z)).clamp(0, 1),
      /* (smoke is lighter above than below) */
      soot = c.rgb.mul(mix(float(1), p.y.mul(0.9).add(0.45).mul(n.mul(0.7).add(0.65)), q.w)),
      ramp = [
        [0.12, 0.34, vec3(1.1, 0.16, 0.025)],
        [0.32, 0.55, vec3(2.6, 0.8, 0.12)],
        [0.52, 0.78, vec3(4.6, 2.5, 0.7)],
        [0.8, 1, vec3(7, 5.8, 4)],
      ].reduce((was, [a, b, v]) => mix(was, v, smoothstep(a, b, hot)), soot);
    for (let i = 0; i < PUFF.max; i++) uv.set([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], i * 12);
    for (const b of [pos, col, info]) b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pos);
    g.setAttribute('color', col);
    g.setAttribute('info', info);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    m.colorNode = ramp;
    /* (where one goes through the deck it thins out: it was cut off in steps) */
    m.opacityNode = c.a.mul(mix(k.mul(k), torn, q.w)).mul(smoothstep(0, 1.6, positionWorld.y.abs()));
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.visible = false;
    scene.add(mesh);
    fog = { mesh, pos, col, info };
  }
  /* one more puff at (x, y, z), going (vx, vy, vz) m/s, r m across and growing `grow` m/s; o: { life (s), hex,
     a (how thick), glow (it gives light itself), heat (0 … 1: a flame, which cools to the soot `hex`), rough (0 soft …
     1 ragged), drag (a second: how soon it is slowed), quick (it is there at once), tall (a tongue: so many times as high as it is wide, and it
     stands on its point), fall (water: m/s² it comes down) } */
  function puff(x, y, z, vx, vy, vz, r, grow, o) {
    if (puffs.length >= PUFF.max) return;
    hue.set(o.hex);
    const k = o.glow ? 1.6 : lit,
      q = { x, y, z, vx, vy, vz, r, grow, t: 0, life: o.life, a: o.a };
    q.heat = o.heat || 0;
    q.rough = o.rough || 0;
    q.drag = o.drag || 0;
    q.quick = o.quick ? 30 : 6;
    q.tall = o.tall || 0;
    q.fall = o.fall || 0;
    q.n = rnd() * 17;
    q.cr = hue.r * k;
    q.cg = hue.g * k;
    q.cb = hue.b * k;
    puffs.push(q);
  }
  const CORNER = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1];
  function fogDraw(dt) {
    const e = camera.matrixWorld.elements,
      P = fog.pos.array,
      K = fog.col.array,
      I = fog.info.array;
    let n = 0;
    for (let i = puffs.length - 1; i >= 0; i--) {
      const q = puffs[i];
      q.t += dt;
      if (q.t >= q.life) {
        puffs.splice(i, 1);
        continue;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      q.vy -= q.fall * dt;
      q.r += q.grow * dt;
      if (q.drag) {
        const k = Math.exp(-q.drag * dt);
        q.vx *= k;
        q.vy *= k;
        q.vz *= k;
        q.grow *= Math.sqrt(k);
      }
      /* (how far off, along the look: those behind are drawn first) */
      q.d = q.x * e[8] + q.y * e[9] + q.z * e[10];
    }
    puffs.sort((a, b) => a.d - b.d);
    for (const q of puffs) {
      /* (it comes quickly and goes slowly) */
      const f = q.t / q.life,
        al = q.a * Math.min(1, f * q.quick) * (q.rough ? 1 - f * f : 1 - f);
      const high = q.tall ? q.r * q.tall : 0;
      for (let c = 0; c < 6; c++) {
        const sx = CORNER[c * 2] * q.r,
          sy = high ? 0 : CORNER[c * 2 + 1] * q.r,
          i = n * 6 + c;
        P[i * 3] = q.x + e[0] * sx + e[4] * sy;
        P[i * 3 + 1] = q.y + e[1] * sx + e[5] * sy + (high ? (CORNER[c * 2 + 1] + 0.8) * high : 0);
        P[i * 3 + 2] = q.z + e[2] * sx + e[6] * sy;
        K[i * 4] = q.cr;
        K[i * 4 + 1] = q.cg;
        K[i * 4 + 2] = q.cb;
        K[i * 4 + 3] = al;
        I[i * 4] = q.n;
        I[i * 4 + 1] = f;
        I[i * 4 + 2] = q.heat;
        I[i * 4 + 3] = q.rough;
      }
      n++;
    }
    fog.pos.needsUpdate = fog.col.needsUpdate = fog.info.needsUpdate = n > 0;
    fog.mesh.geometry.setDrawRange(0, n * 6);
    fog.mesh.visible = n > 0;
  }
  /* what an attack is drawn with (js/raid.js); a hit shakes the eye for a moment */
  let hitAt = -9;
  const fight = {
    puff,
    /* where the muzzle of the ship's n-th gun is now: [x, y, z], out of where it is with the gun at rest */
    muzzle(n, p) {
      const k = 'gun' + (n + 1),
        o = ship.rest[k],
        E = ship.g.extras[k];
      if (!o || !E || E.bearing === undefined) return p;
      const a = (ship.cur[k] || 0) * DEG,
        c = Math.cos(a),
        s = Math.sin(a);
      return [o.x + (p[0] - o.x) * c + (p[2] - o.z) * s, p[1], o.z - (p[0] - o.x) * s + (p[2] - o.z) * c];
    },
    rnd: () => rnd(),
    point: (x, y, z, hex, power, reach) => flashes.push([x, y, z, hex, power, reach]),
    /* the glare round a fire at night, r m across, k times as bright: by day nobody sees one */
    glow: (x, y, z, r, hex, k) => glares.push([x, y, z, r, hex, k]),
    night: () => LAMPS.lit,
    shake: () => (hitAt = performance.now() / 1000),
    eye: null,
  };
  const flashes = [],
    glares = [];
  /* a fire: flames over the aircraft that burns, and its smoke blown aft */
  function blaze(S) {
    const F = S.fire,
      p = F && planes.get(F.ac);
    if (!p || !p.seen || !gdt) return;
    /* how much of it is left: it sinks as the water does its work, and steams */
    const left = clamp(F.left / SIM.K.FIRE, 0, 1),
      k = 0.3 + 0.7 * left;
    for (burning += 60 * gdt; burning >= 1; burning--) {
      const x = p.at.x + (rnd() - 0.5) * 9 * (0.5 + 0.5 * left),
        z = p.at.z + (rnd() - 0.5) * 5 * (0.5 + 0.5 * left);
      if (rnd() < k) {
        FIRE.life = (0.5 + 0.5 * rnd()) * (0.6 + 0.4 * left);
        puff(x, 1.2 + rnd() * 2, z, -1.5, (3 + 2 * rnd()) * k, 0, 1.1 * k, 0.9, FIRE);
      }
      if (rnd() < 0.3) puff(x, 3.5, z, -5 - 2 * rnd(), 3 + rnd(), rnd() - 0.5, 1.6, 2.4, SMOKE);
      if (rnd() < 0.45 * (1 - left)) {
        STEAM.life = 2 + 2 * rnd();
        puff(x, 1.5 + rnd(), z, -3 - 2 * rnd(), 2.5 + 1.5 * rnd(), rnd() - 0.5, 1.2, 2.1, STEAM);
      }
    }
  }

  /* ---- the wires: the one a hook has taken is pulled out after it, and runs back when it is let go ---- */
  function gear(K) {
    const arrest = K.arrest,
      h = DECK.LA.h,
      box = new THREE.Box3();
    let mat = null;
    K.thing.g.root.updateMatrixWorld(true);
    for (let n = 1; n <= 4; n++) {
      const node = K.thing.g.nodes['wire' + n];
      if (!node) continue;
      /* (it lies across the landing area: its two ends are where it runs out of the deck) */
      box.setFromObject(node);
      const cx = (box.min.x + box.max.x) / 2,
        cz = (box.min.z + box.max.z) / 2,
        half = (box.max.z - box.min.z) / 2 / Math.cos(h),
        px = -Math.sin(h) * half,
        pz = Math.cos(h) * half;
      arrest[n] = { node, cx, cz, ends: [cx - px, cz - pz, cx + px, cz + pz] };
      node.traverse(m => {
        if (m.isMesh) mat = m.material;
      });
    }
    const g = new THREE.BoxGeometry(1, WIRE.thick, WIRE.thick);
    g.translate(0.5, 0, 0);
    arrest.run = [0, 1].map(() => {
      const m = new THREE.Mesh(g, mat || new THREE.MeshStandardNodeMaterial({ color: 0x2a2a2c }));
      m.visible = false;
      scene.add(m);
      return m;
    });
    arrest.rope = { g, mat };
  }
  function wires(S) {
    const K = SIM.K,
      arrest = kit.arrest,
      a = S.ac.find(a => a.state === 'rollout' || (a.state === 'trapped' && now < a.until - K.FOLD + 1.5)),
      p = a && planes.get(a.id);
    let held = false;
    if (p && p.seen) {
      const n = wireOf(a),
        w = arrest[n],
        hx = p.at.x - Math.cos(p.at.h) * M.points[a.type].hook,
        hz = p.at.z - Math.sin(p.at.h) * M.points[a.type].hook;
      /* (the hook has it once it is past where the wire lies) */
      if (w && (hx - w.cx) * Math.cos(DECK.LA.h) + (hz - w.cz) * Math.sin(DECK.LA.h) > 0) {
        cable = { n, x: hx, z: hz };
        held = true;
      }
    }
    if (cable && !held) {
      const w = arrest[cable.n],
        d = Math.hypot(w.cx - cable.x, w.cz - cable.z),
        step = still ? Infinity : WIRE.back * gdt;
      if (d <= step) cable = null;
      else {
        cable.x += ((w.cx - cable.x) / d) * step;
        cable.z += ((w.cz - cable.z) / d) * step;
      }
    }
    for (let n = 1; n <= 4; n++) if (arrest[n]) arrest[n].node.visible = !cable || cable.n !== n;
    (arrest.run || []).forEach((m, i) => {
      m.visible = !!cable;
      if (!cable) return;
      const e = arrest[cable.n].ends,
        dx = cable.x - e[i * 2],
        dz = cable.z - e[i * 2 + 1];
      m.position.set(e[i * 2], WIRE.y, e[i * 2 + 1]);
      m.rotation.y = -Math.atan2(dz, dx);
      m.scale.x = Math.hypot(dx, dz);
    });
  }

  /* ---- looking into the hangar ---- */
  /* The deck over the hangar is cut away (the user: "an x-ray by the hangar's button: the deck is cut and the
     aircraft inside are shown"): every material of the ship leaves out what lies in that box, a frame closes the
     cut, and what stands on the deck there is not drawn. */
  function cutMake(K) {
    const { positionWorld: w, uniform } = THREE.TSL,
      B = K.M.hangar.cut,
      cut = (K.cut = uniform(0));
    const keep = cut
      .lessThan(0.5)
      .or(w.y.lessThan(B.y))
      .or(w.x.lessThan(B.x0))
      .or(w.x.greaterThan(B.x1))
      .or(w.z.lessThan(B.z0))
      .or(w.z.greaterThan(B.z1));
    for (const name in K.file.materials) for (const m of K.file.materials[name]) m.maskNode = keep;
    const g = new THREE.BoxGeometry(B.x1 - B.x0, -B.y, B.z1 - B.z0),
      steel = new THREE.MeshStandardNodeMaterial({ color: 0x7d3a22, roughness: 0.8, side: THREE.BackSide }),
      none = new THREE.MeshBasicNodeMaterial({ visible: false });
    const frame = (K.frame = new THREE.Mesh(g, [steel, steel, none, none, steel, steel]));
    frame.position.set((B.x0 + B.x1) / 2, B.y / 2, (B.z0 + B.z1) / 2);
    frame.visible = false;
    scene.add(frame);
    /* the hangar's own lamps, lit only while it is open: elsewhere nobody pays for them */
    for (let i = 0; i < 5; i++) {
      const l = new THREE.PointLight(0xffedd0, 260, 46, 1.6);
      l.position.set(B.x0 + 20 + (i * (B.x1 - B.x0 - 40)) / 4, B.y - 0.6, 1);
      l.visible = false;
      scene.add(l);
      K.lamps.push(l);
    }
  }
  /* is this over the hangar, on the deck, while the hangar is looked into */
  function overCut(at) {
    const B = M.hangar.cut;
    return xray && at.y > -2 && at.y < 12 && at.x > B.x0 && at.x < B.x1 && at.z > B.z0 && at.z < B.z1;
  }
  /* open it or close it. The eye goes up to where it sees in, unless it is there already */
  function open(on) {
    if (!ready || on === xray) return;
    xray = on;
    kit.cut.value = on ? 1 : 0;
    kit.frame.visible = on;
    if (kit.decor) kit.decor.root.visible = on;
    for (const l of kit.lamps) l.visible = on;
    aim = on
      ? {
          el: Math.max(C.el, 0.95),
          d: clamp(C.d, 90, 280),
          x: clamp(C.tgt.x, M.hangar.cut.x0 + 33, M.hangar.cut.x1 - 35),
          z: clamp(C.tgt.z, -4, 4),
        }
      : null;
    if (aim && still) steady(1);
  }
  function steady(k) {
    C.el = lerp(C.el, aim.el, k);
    C.d = lerp(C.d, aim.d, k);
    C.tgt.x = lerp(C.tgt.x, aim.x, k);
    C.tgt.z = lerp(C.tgt.z, aim.z, k);
    if (k >= 1 || (Math.abs(C.el - aim.el) < 0.004 && Math.abs(C.d - aim.d) < 0.5)) aim = null;
  }
  /* the hangar's own team, seen only there: three green shirts round what they mend */
  const menders = [];
  /* how much nearer together than at an F/A-18 they stand along it */
  const size = a => (a && M.points[a.type] && M.points[a.type].work) || 1;
  function below(S, dt) {
    (S.crew.hangar || []).forEach((team, i) => {
      const a = team.ac === null ? null : S.ac[team.ac],
        p = a && a.state === 'hangar' && xray ? planes.get(a.id) : null;
      let trio = menders[i];
      if (!trio) {
        if (!p) return;
        trio = menders[i] = TRIO.map(() => {
          const f = thing(T.crew);
          f.g.hue = new THREE.Color(SHIRT.fix);
          return f;
        });
      }
      trio.forEach((f, j) => {
        f.g.root.visible = !!p;
        if (!p) return;
        const k = [WORK.fix[j][0] * size(a), WORK.fix[j][1]],
          c = Math.cos(p.at.h),
          s = Math.sin(p.at.h),
          x = p.at.x + k[0] * c - k[1] * s,
          z = p.at.z + k[0] * s + k[1] * c;
        put(f, x, p.at.y, z, Math.atan2(p.at.z + 6 * s - z, p.at.x + 6 * c - x));
        pose(f, f.g.scene.poses.work, RATE.limb, dt);
      });
    });
  }

  /* ---- tractors: one on the nose wheel of each aircraft that is towed, the others along the island ---- */
  /* The rules say which tractor has which aircraft, when it has to be there (the aircraft waits for it) and where
     it was let go; js/tow.js says what way it drives and how it stands before what it tows. Here it is put there. */
  function tractors(S) {
    const n = S.tugs || 0,
      K = SIM.K.TUG;
    while (tugs.length < n) {
      const t = thing(T.tractor, { own: ['names'] });
      GLB.number(t.g, tugs.length + 1);
      t.roll = 0;
      tugs.push(t);
    }
    tugs.forEach((t, i) => {
      if (i >= n) return (t.g.root.visible = false);
      const home = { ...SIM.tugHome(i), h: 0 },
        a = S.ac.find(a => a.tug && a.tow === i && a.move && planes.has(a.id));
      if (!t.at) {
        const p = SIM.tugAt(S, i);
        t.at = { x: p.x, y: p.y, h: a ? a.h : 0, bar: 0 };
        t.mv = t.way = null;
      }
      const at = t.at,
        x0 = at.x,
        y0 = at.y;
      let y = 0,
        rolled = null;
      if (a) {
        const mv = a.move,
          wait = mv.fetch ? mv.fetch.wait : 0,
          tau = now - mv.t0,
          q = planes.get(a.id).at;
        if (t.mv !== mv) {
          const tr = (t.track = TOW.track(mv, TYPES[a.type].wheel)),
            goal = TOW.pose(tr, wait, a.x, a.y, a.h);
          t.way = null;
          /* told to go elsewhere with its tractor on: it stays on, and comes round to the new way */
          t.was = t.of === a.id && t.on ? { bar: at.h - at.bar - a.h, tug: at.h - a.h } : null;
          if (!t.was && Math.hypot(goal.x - at.x, goal.y - at.y) > 0.5) {
            t.way = TOW.drive({ x: at.x, y: at.y, h: at.h }, goal, { walls: walls(S, a), on: DECK.outline });
            t.run = 0;
          }
          t.mv = mv;
          t.of = a.id;
          t.goal = goal;
        }
        t.on = !t.way || tau >= wait - K.hook;
        if (!t.on) {
          t.way.at(tau / Math.max(0.1, wait - K.hook), at);
          at.bar = 0;
          rolled = at.run - t.run;
          t.run = at.run;
        } else {
          const e = smooth(clamp(tau / Math.max(0.1, wait), 0, 1));
          TOW.pose(t.track, Math.max(tau, wait), q.x, q.z, q.h, at);
          if (t.was && e < 1) {
            const bar = at.h - at.bar - q.h,
              tug = at.h - q.h;
            TOW.stand(lerp(t.was.bar, bar, e), lerp(t.was.tug, tug, e), q.x, q.z, q.h, at, t.track.wheel);
          } else if (t.way) at.bar *= clamp((tau - wait + K.hook) / (K.hook * 0.7), 0, 1);
          y = q.y;
        }
      } else {
        if (t.mv) {
          /* let go: it stands there for a while, in case it is wanted again, and drives home */
          t.mv = t.way = null;
          t.on = false;
          t.of = null;
          t.go = S.pool[i].t + K.stay;
        }
        if (!t.way && now >= (t.go || 0) && Math.hypot(home.x - at.x, home.y - at.y) > 0.5) {
          t.way = TOW.drive({ x: at.x, y: at.y, h: at.h }, home, { walls: walls(S, null), on: DECK.outline });
          /* (as long as the rules have it on its way: they send it out again from where they think it is) */
          t.t0 = now;
          t.sec = Math.max(3, (Math.hypot(home.x - at.x, home.y - at.y) * K.round) / K.slow);
          t.run = 0;
        }
        if (t.way) {
          const f = (now - t.t0) / t.sec;
          t.way.at(f, at);
          rolled = at.run - t.run;
          t.run = at.run;
          if (f >= 1) t.way = null;
        }
        at.bar = toward(at.bar, 0, still ? 9 : gdt);
      }
      if (rolled === null) rolled = (at.x - x0) * Math.cos(at.h) + (at.y - y0) * Math.sin(at.h);
      t.roll = (t.roll - rolled / WHEEL / DEG) % 360;
      put(t, at.x, y, at.y, at.h);
      if (overCut({ x: at.x, y, z: at.y })) t.g.root.visible = false;
      ease(t, 'bar', at.bar / DEG);
      for (const w of ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR']) if (t.g.nodes[w]) ease(t, w, t.roll);
    });
  }
  /* what a tractor drives round: whatever stands on deck (the aircraft it goes to it may come close to), the
     island, an elevator that is not up */
  function walls(S, own) {
    const out = [],
      I = DECK.island,
      box = (b, d) => [b.x0 - d, b.y0 - d, b.x1 + d, b.y0 - d, b.x1 + d, b.y1 + d, b.x0 - d, b.y1 + d];
    out.push(box(I, 0.6));
    for (const id in S.lift) if (S.lift[id].phase !== 'idle') out.push(box(DECK.lifts[id], 1));
    for (const a of S.ac)
      if (SIM.onDeck(a)) out.push(...TYPES.foot(a.type, a.x, a.y, a.h, a.spread, a === own ? 0.5 : 1.2));
    return out;
  }

  /* ---- the deck's teams: three figures each, where the rules have the team ---- */
  /* the point of the deck's edge nearest to (x, y) → out { x, y }: where a fuel hose comes up */
  function edgeNear(x, y, out) {
    const o = DECK.outline;
    let bd = Infinity;
    for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) {
      const dx = o[i] - o[j],
        dy = o[i + 1] - o[j + 1],
        u = clamp(((x - o[j]) * dx + (y - o[j + 1]) * dy) / (dx * dx + dy * dy || 1), 0, 1),
        px = o[j] + dx * u,
        py = o[j + 1] + dy * u,
        d = Math.hypot(x - px, y - py);
      if (d < bd) {
        bd = d;
        out.x = px;
        out.y = py;
      }
    }
    return out;
  }
  /* a fuel hose: from the deck's edge over the deck to the aircraft's side, and up to where it is put on */
  /* (`to`: [x, y, z] of a man who holds its end, or none: it ends at the aircraft's own point) */
  function hoseTo(at, turn, type, to) {
    const HOSE = M.points[type].hose;
    const c = Math.cos(at.h),
      s = Math.sin(at.h),
      fx = to ? to[0] : at.x + HOSE[0] * c - HOSE[2] * s,
      fz = to ? to[2] : at.z + HOSE[0] * s + HOSE[2] * c,
      gx = to ? fx - Math.cos(to[3]) * 1.6 : fx - s * 0.5,
      gz = to ? fz - Math.sin(to[3]) * 1.6 : fz + c * 0.5,
      e = edgeNear(to ? fx : at.x, to ? fz : at.z, edge),
      len = Math.hypot(gx - e.x, gz - e.y) || 1,
      /* (it does not lie straight: it was dragged there) */
      bow = len * 0.07 * turn,
      nx = (-(gz - e.y) / len) * bow,
      nz = ((gx - e.x) / len) * bow,
      pts = [
        [e.x, -0.4, e.y],
        [lerp(e.x, gx, 0.04), 0.05, lerp(e.y, gz, 0.04)],
        [lerp(e.x, gx, 0.35) + nx, 0.05, lerp(e.y, gz, 0.35) + nz],
        [lerp(e.x, gx, 0.7) - nx, 0.05, lerp(e.y, gz, 0.7) - nz],
        [gx, 0.05, gz],
        [fx, to ? to[1] : HOSE[1], fz],
      ].map(v => new THREE.Vector3(v[0], v[1], v[2])),
      way = new THREE.CatmullRomCurve3(pts),
      point = way.getPoint;
    /* (a curve through these points dips under the deck before it rises: there it lies on it) */
    way.getPoint = function (u, out) {
      const v = point.call(this, u, out);
      if (u > 1 / (pts.length - 1)) v.y = Math.max(v.y, 0.05);
      return v;
    };
    if (!rubber) rubber = new THREE.MeshStandardNodeMaterial({ color: 0x24211d, roughness: 0.85 });
    const m = new THREE.Mesh(new THREE.TubeGeometry(way, 48, 0.05, 5), rubber);
    m.castShadow = true;
    scene.add(m);
    return m;
  }
  /* One who walks, `f` steps from where they set out (the user saw them slide with their legs still: two poses changed by
     the clock, each reached long before the next was due). The legs go by the way that was gone, so they move for as long
     as the figure does. → degrees by the part's name, as a pose is */
  const STEP = 0.9;
  function gait(f) {
    const P = {};
    for (const [leg, arm, q] of [
      ['R', 'L', f * Math.PI],
      ['L', 'R', (f + 1) * Math.PI],
    ]) {
      P['leg' + leg] = 3 + 27 * Math.sin(q);
      /* (the knee bends as the foot leaves the deck and comes forward) */
      P['shin' + leg] = -8 - 46 * Math.max(0, Math.cos(q + 0.5));
      P['arm' + arm] = 3 + 23 * Math.sin(q);
      P['fore' + arm] = 17 + 7 * Math.sin(q);
    }
    return P;
  }
  function crews(S, dt) {
    for (const trade of ['fuel', 'arm', 'fix']) {
      /* (a crew that was lost is not there any more) */
      for (let i = (S.crew[trade] || []).length; teams.has(trade + i); i++) {
        const lost = teams.get(trade + i);
        for (const f of lost) f.g.root.visible = false;
        if (lost.cart) lost.cart.g.root.visible = false;
        if (lost.hose) lost.hose.visible = false;
        for (const m of lost.lines || []) m.visible = false;
      }
      (S.crew[trade] || []).forEach((team, i) => {
        /* (where it is at the time shown: a team walks by the clock, not by the rules' steps) */
        const key = trade + i,
          at = SIM.teamAt(clock, team, tmp);
        let trio = teams.get(key);
        if (!at) {
          if (trio) {
            for (const f of trio) f.g.root.visible = false;
            if (trio.cart) trio.cart.g.root.visible = false;
            if (trio.hose) trio.hose.visible = false;
          }
          return;
        }
        if (!trio) {
          trio = TRIO.map(() => {
            const f = thing(T.crew);
            f.g.hue = new THREE.Color(SHIRT[trade]);
            return f;
          });
          Object.assign(trio, { h: 0, w: 0, ax: 0, az: 0, ah: 0, job: null, load: 2, hose: null, tied: null, size: 1 });
          if (trade === 'arm') {
            /* the red shirts bring the weapons on a cart (the armory's file: its skid with two bombs) */
            trio.cart = thing(T.ordnance, {});
            for (const k of ['rack', 'stand']) if (trio.cart.g.nodes[k]) trio.cart.g.nodes[k].visible = false;
          }
          teams.set(key, trio);
        }
        const walks = now < team.t1,
          a = team.ac === null ? null : S.ac[team.ac],
          p = a ? planes.get(a.id) : null,
          on = p && p.seen ? p.at : null,
          works = !!on && !walks,
          fights = trade === 'fix' && !!a && !!a.burn,
          poses = trio[0].g.scene.poses,
          x = at.x,
          z = at.y;
        /* it looks where it goes, and at its aircraft once it is there */
        if (walks) trio.h = Math.atan2(team.y - team.fy, team.x - team.fx);
        else if (on) trio.h = Math.atan2(on.z - z, on.x - x);
        /* at its aircraft the three go to their own places round it, and come together again when it is done */
        trio.w = still ? +works : toward(trio.w, +works, dt / 1.2);
        if (on) {
          trio.ax = on.x;
          trio.az = on.z;
          trio.ah = on.h;
          trio.size = size(a);
        }
        const w = smooth(trio.w),
          busy = walks || (trio.w > 0 && trio.w < 1),
          c = Math.cos(trio.h),
          s = Math.sin(trio.h),
          ca = Math.cos(trio.ah),
          sa = Math.sin(trio.ah),
          hid = overCut({ x, y: 0, z });
        trio.forEach((f, j) => {
          const o = TRIO[j],
            k = fights ? FIGHT[j] : [WORK[trade][j][0] * trio.size, WORK[trade][j][1]],
            /* (they do not stand in a square: each a little off, and turned to the others) */
            slack = busy || works ? 0 : 1,
            who = i * 3 + j + (trade === 'arm' ? 7 : trade === 'fix' ? 13 : 0),
            offX = slack * 0.45 * Math.sin(who * 2.4),
            offZ = slack * 0.5 * Math.cos(who * 3.7),
            wx = trio.ax + k[0] * ca - k[1] * sa,
            wz = trio.az + k[0] * sa + k[1] * ca,
            /* (at its work it looks at the aircraft: across to its middle line, or back along it from ahead) */
            lx = Math.min(k[0], 7 * trio.size),
            fh =
              w > 0.5
                ? fights
                  ? Math.atan2(trio.az - wz, trio.ax - wx)
                  : Math.atan2(trio.az + lx * sa - wz, trio.ax + lx * ca - wx)
                : trio.h + slack * (0.9 * Math.sin(who * 1.9) + 0.25 * Math.sin(now * 0.13 + who)),
            px = lerp(x + o[0] * c - o[1] * s + offX, wx, w),
            pz = lerp(z + o[0] * s + o[1] * c + offZ, wz, w),
            at0 = f.g.root.position,
            /* (never so much of a step in a frame that the legs seem to go backward: at 8×) */
            way = f.steps === undefined ? 0 : Math.min(0.35, Math.hypot(px - at0.x, pz - at0.z) / STEP);
          /* (they do not walk in step) */
          f.steps = f.steps === undefined ? j * 0.74 : (f.steps + way) % 2;
          const P = busy
            ? gait(f.steps)
            : works
              ? fights
                ? j < 2
                  ? LANCE
                  : poses.point
                : poses[JOB[trade][j]]
              : IDLE[(who + Math.floor(now / 17 + who * 0.37)) % IDLE.length];
          put(f, px, 0, pz, fh);
          if (hid) f.g.root.visible = false;
          pose(f, P, busy ? RATE.gait : RATE.limb, dt);
          /* the water: in a bow from the lance onto the flames */
          if (fights && works && j < 2 && trio.w > 0.9 && gdt) {
            const far = Math.hypot(trio.ax - px, trio.az - pz) - 1.5;
            for (f.owed = (f.owed || 0) + gdt * WATER.rate; f.owed >= 1; f.owed--) {
              const t = WATER.life * (0.85 + 0.2 * rnd()),
                v = fh + (rnd() - 0.5) * 0.14,
                go = far / t;
              puff(
                px + Math.cos(fh) * 0.9,
                1.35,
                pz + Math.sin(fh) * 0.9,
                Math.cos(v) * go,
                4.3 + 0.8 * rnd(),
                Math.sin(v) * go,
                0.12,
                0.7,
                WATER
              );
            }
          }
        });
        if (trade === 'fix') {
          const tied = fights && works && trio.w > 0.9 && !hid ? 'fire' + a.id : null;
          if (tied !== trio.tied) {
            trio.tied = tied;
            for (const m of trio.lines || []) {
              scene.remove(m);
              m.geometry.dispose();
            }
            trio.lines = tied
              ? [0, 1].map(j => {
                  const r = trio[j].g.root;
                  return hoseTo(on, j ? -1 : 1, a.type, [r.position.x, 1.15, r.position.z, -r.rotation.y]);
                })
              : [];
          }
        }
        if (trio.cart) {
          /* the cart is pulled behind them, and stands by the aircraft while they hang what was on it */
          const N = trio.cart.g.nodes,
            ahead = CART.at[0] * trio.size,
            wx = trio.ax + ahead * ca - CART.at[1] * sa,
            wz = trio.az + ahead * sa + CART.at[1] * ca;
          put(
            trio.cart,
            lerp(x - c * CART.behind, wx, w),
            0,
            lerp(z - s * CART.behind, wz, w),
            w > 0.5 ? trio.ah : trio.h
          );
          /* (it sets out with two; one that is made safe gives its weapon back) */
          if (team.ac !== trio.job) {
            trio.job = team.ac;
            if (a) trio.load = a.hung > 0 ? 0 : 2;
          }
          if (works) trio.load = a.hung > 0 ? (a.hung < 0.5 ? 1 : 0) : a.arm < 0.5 ? 2 : a.arm < 1 ? 1 : 0;
          if (hid) trio.cart.g.root.visible = false;
          if (N.bomb1) N.bomb1.visible = trio.load > 1;
          if (N.bomb2) N.bomb2.visible = trio.load > 0;
        }
        if (trade === 'fuel') {
          /* the hose lies from the deck's edge to the aircraft while they pump (nobody fuels below: it is seen) */
          const tied = works && !a.burn ? a.id + ':' + Math.round(on.x) + ':' + Math.round(on.z) : null;
          if (tied !== trio.tied) {
            trio.tied = tied;
            if (trio.hose) {
              scene.remove(trio.hose);
              trio.hose.geometry.dispose();
              trio.hose = null;
            }
            if (tied) trio.hose = hoseTo(on, i & 1 ? -1 : 1, a.type);
          }
          if (trio.hose) trio.hose.visible = trio.w > 0.7 && !hid;
        }
      });
    }
  }

  /* ---- ice is sprayed off on a catapult: two of its crew, one at either side, walk from the tail to the nose and spray ---- */
  const SPRAY = { shirt: 0xe6e6e0, side: 9.4, from: -7, to: 6, rate: 70 },
    MIST = { life: 1, hex: 0xeef5f9, a: 0.5, rough: 0.5 };
  function deice(S, dt) {
    const sprayers = kit.sprayers;
    for (const id in DECK.cats) {
      const a = S.ac.find(o => o.at === id && o.spray && now < o.spray.to);
      let two = sprayers[id];
      if (!a) {
        if (two) for (const f of two) f.g.root.visible = false;
        continue;
      }
      if (!two)
        two = sprayers[id] = [1, -1].map(side => {
          const f = thing(T.crew);
          f.g.hue = new THREE.Color(SPRAY.shirt);
          f.side = side;
          f.steps = side > 0 ? 0 : 0.6;
          return f;
        });
      const u = clamp((now - a.spray.from) / (a.spray.to - a.spray.from), 0, 1),
        L = TYPES[a.type].len / 18,
        wide = TYPES[a.type].jet ? SPRAY.side : 7,
        c = Math.cos(a.h),
        s = Math.sin(a.h);
      for (const f of two) {
        const along = lerp(SPRAY.from, SPRAY.to, u) * L,
          x = a.x + along * c - f.side * wide * s,
          z = a.y + along * s + f.side * wide * c,
          to = Math.atan2(a.y + along * s - z, a.x + along * c - x),
          was = f.g.root.position,
          way = f.g.root.visible ? Math.min(0.35, Math.hypot(x - was.x, z - was.z) / STEP) : 0;
        f.steps = (f.steps + way) % 2;
        put(f, x, 0, z, to);
        if (overCut({ x, y: 0, z })) f.g.root.visible = false;
        /* (the legs walk sideways, both arms hold the lance) */
        const P = { ...gait(f.steps), armL: 62, armR: 70, foreL: 26, foreR: 12 };
        pose(f, P, RATE.gait, dt);
        /* the jet: from the lance up over the wing and the back, falling as mist */
        f.owed = (f.owed || 0) + dt * SPRAY.rate;
        while (f.owed > 1) {
          f.owed -= 1;
          const k = 7 + 4 * rnd(),
            v = to + (rnd() - 0.5) * 0.5;
          puff(
            x + Math.cos(to) * 0.9,
            1.5,
            z + Math.sin(to) * 0.9,
            Math.cos(v) * k,
            2.2 + 2.4 * rnd(),
            Math.sin(v) * k,
            0.22,
            1.7,
            MIST
          );
        }
      }
    }
  }
  /* ---- the ship's own parts ---- */
  /* An aircraft without a launch bar is thrown by a wire rope, the bridle: from the shuttle back to two points under it. At the end of
     the track it lets go, flies on ahead of the bow and falls into the sea */
  const loose = {};
  function bridle(id, on) {
    const at = on && M.points[on.type].bridle,
      p = at && planes.get(on.id),
      key = kit.id + id;
    let two = kit.bridles[id];
    if (!two) {
      if (!at) return;
      const { g, mat } = kit.arrest.rope;
      two = kit.bridles[id] = [-1, 1].map(() => {
        const m = new THREE.Mesh(g, mat);
        scene.add(m);
        return m;
      });
    }
    const L = loose[key];
    if (!on && L) {
      if (L.t === null) L.t = now;
      const u = now - L.t,
        /* (the wind and the water have it soon) */
        run = L.v * (u - 0.12 * u * u),
        y = 0.6 + 1.5 * u - 4.9 * u * u;
      if (u >= 0 && u < 4 && y > level) {
        two.forEach((m, i) => {
          const a = (i ? 3.4 : 2.7) * u,
            back = L.len * Math.cos(a),
            up = L.len * Math.sin(a);
          m.visible = true;
          lay(
            m,
            L.x + run * Math.cos(L.h),
            y,
            L.z + run * Math.sin(L.h),
            L.h,
            -back,
            up,
            (i ? 1 : -1) * (L.side + 0.6 * u)
          );
        });
        return;
      }
      if (u >= 0 && u < 4 && gdt)
        for (let i = 0; i < 9; i++)
          puff(
            L.x + run * Math.cos(L.h) + 2 * rnd(),
            level + 0.4,
            L.z + run * Math.sin(L.h) + 2 * rnd(),
            2 * rnd() - 1,
            3 + 4 * rnd(),
            2 * rnd() - 1,
            0.5,
            1.2,
            STEAM
          );
      delete loose[key];
    } else if (on) delete loose[key];
    const seen = !!p && p.seen && Math.abs(p.at.y) < 0.2 && !overCut(p.at);
    two.forEach((m, i) => {
      m.visible = seen;
      if (!seen) return;
      const c = Math.cos(p.at.h),
        s = Math.sin(p.at.h),
        from = M.points[on.type].bar;
      lay(m, p.at.x + from * c, 0.2, p.at.z + from * s, p.at.h, at[0] - from, at[1] - 0.2, (i ? 1 : -1) * at[2]);
    });
    if (seen && on.state === 'stroke')
      loose[key] = {
        t: null,
        x: p.at.x + M.points[on.type].bar * Math.cos(p.at.h),
        z: p.at.z + M.points[on.type].bar * Math.sin(p.at.h),
        h: p.at.h,
        v: (2 * DECK.cats[id].len) / SIM.K.STROKE,
        len: Math.hypot(at[0] - M.points[on.type].bar, at[1]),
        side: at[2],
      };
  }
  /* a rope from (x, y, z) to so far ahead, up and to starboard of it, for one that heads h */
  function lay(m, x, y, z, h, ahead, up, side) {
    const c = Math.cos(h),
      s = Math.sin(h),
      len = Math.hypot(ahead, up, side);
    m.position.set(x, y, z);
    spot.set(ahead * c - side * s, up, ahead * s + side * c).divideScalar(len);
    m.quaternion.setFromUnitVectors(AHEAD, spot);
    m.scale.x = len;
  }
  const AHEAD = new THREE.Vector3(1, 0, 0);
  /* guns that turn: at whatever comes in on their side, else as they are stowed (a pose's number is the bearing, port positive) */
  function turrets(S, dt) {
    const poses = ship.g.scene.poses.ready || {},
      R = S.raid;
    let q = null;
    if (R && R.told)
      R.shots.forEach((s, i) => {
        const p = s.torp ? null : MISSION.missile(R, i, now);
        if (p && (!q || p.d < q.d)) q = p;
      });
    for (let n = 1; ship.g.nodes['gun' + n]; n++) {
      const at = ship.rest['gun' + n],
        aims = q && q.z * at.z > 0,
        /* (a file may say how it lies there: `bearing`, else it is the bow's) */
        lies = ship.g.extras['gun' + n].bearing,
        want = aims ? wrap(-Math.atan2(q.z - at.z, q.x - at.x) - (lies || 0) * DEG) / DEG : poses['gun' + n] || 0;
      ease(ship, 'gun' + n, want, lies === undefined ? 45 : 100, dt);
    }
  }
  /* what comes out of the funnel, blown aft */
  const HAZE = { life: 6, hex: 0x55514d, a: 0.15, rough: 0.9 };
  let owed = 0;
  function funnel() {
    const [x, y, z] = M.smoke;
    for (owed = Math.min(8, owed + 8 * gdt); owed >= 1; owed--) {
      HAZE.life = 4 + 4 * rnd();
      puff(x + rnd() - 0.5, y, z + rnd() - 0.5, -8 - 2 * rnd(), 2 + rnd(), rnd() - 0.5, 1.1, 1.1, HAZE);
    }
  }
  /* what js/catcrew.js wants of here */
  const GANG = {
    make(shirt) {
      const f = thing(T.crew);
      f.g.hue = new THREE.Color(shirt);
      return f;
    },
    gait,
    cut: overCut,
    get eye() {
      return camera.position;
    },
    bar: type => M.points[type].bar,
  };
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
        run = at ? Math.hypot(at.x - cat.x, at.z - cat.y) : -1,
        /* (it comes back as far as the launch bar of whoever stands there) */
        rest = on && M.points[on.type].bar ? M.points[on.type].bar - M.shuttle : 0;
      if (run >= 0) ease(ship, 'shuttle' + id, Math.min(far, run + rest));
      else ease(ship, 'shuttle' + id, rest, RATE.shuttle, dt);
      bridle(id, on);
    }
    turrets(S, dt);
    if (M.smoke && gdt) funnel();
    if (lost) CATCREW.clear();
    else CATCREW.draw(S, now, dt, GANG);
    deice(S, dt);
    turned += dt;
    ease(ship, 'radar', (turned * 36) % 360);
    ease(ship, 'radar2', (turned * 90) % 360);
  }

  /* ---- a ship that goes down (js/loss.js): it turns about where it floats, the water is still ---- */
  let lost = null;
  const under3 = new THREE.Vector3();
  function founder(L) {
    const r = ship.g.root;
    if (!L) {
      if (lost) {
        r.position.set(0, 0, 0);
        r.rotation.set(0, 0, 0);
        r.visible = true;
        SEA.ship({ speed: WAY });
        FLEET.calm = false;
        lost = adrift = null;
      }
      return;
    }
    if (!lost || L.t < lost.t) {
      SEA.ship({ speed: 0 });
      adrift = null;
    }
    FLEET.calm = true;
    lost = L;
    const q = LOSS.pose(L.t),
      x = DECK.BOW * 0.45;
    r.visible = !q.gone;
    r.rotation.set(q.roll, 0, q.pitch);
    under3.set(x, level, 0).applyEuler(r.rotation);
    r.position.set(x - under3.x, level + q.y - under3.y, -under3.z);
    r.updateMatrixWorld(true);
  }
  /* its aircraft: on the deck as that lies, down it, and over the side. (They have been put on an upright deck just before: `aircraft`) */
  let adrift = null;
  const face = new THREE.Quaternion(),
    UP3 = new THREE.Vector3(0, 1, 0),
    OVER = new THREE.Vector3(1, 0, 0),
    ACROSS = new THREE.Vector3(0, 0, 1);
  function overboard(S) {
    adrift = adrift || LOSS.wing(S);
    LOSS.sweep(adrift, lost.t, gdt, { at: aboard3, sea: level, T: fight });
    const lies = ship.g.root.quaternion;
    for (const a of adrift) {
      const p = planes.get(a.id);
      if (!p) continue;
      const r = p.g.root;
      r.visible = a.mode !== 'gone';
      r.position.set(a.p.x, a.p.y, a.p.z);
      face.setFromAxisAngle(UP3, -a.h);
      if (a.mode === 'stands' || a.mode === 'slides') a.lies = lies.clone();
      r.quaternion.copy(a.lies).multiply(face);
      /* (its nose is its own +x) */
      if (a.dip) r.quaternion.multiply(face.setFromAxisAngle(ACROSS, -a.dip));
      /* (it goes over in the air, about the ship's length) */
      if (a.spin) r.quaternion.premultiply(face.setFromAxisAngle(OVER, -a.spin));
    }
  }
  const aboard3 = (x, y, z) => r3.set(x, y, z).applyMatrix4(ship.g.root.matrixWorld),
    r3 = new THREE.Vector3();

  /* ---- she rolls and pitches on the waves, and heels in a turn (14.5.6; the user: without it "it looks a little strange") ----
     The deck is what everything is reckoned in and clicked on, so it stays where it is, and **the world is tilted against it**: `world`
     holds the sea, the sky, the escorts and the ice, and the eye is tilted with it (`look`). What flies is on the deck near the ship
     and in the world farther off (`aloft`). In port, in the film and under an attack she lies still: missiles and tracers are
     reckoned about the ship */
  const SWAY = {
    /* by the sea's state: degrees she rolls and pitches, m she rises and falls */
    roll: [0.4, 1, 1.8],
    pitch: [0.14, 0.32, 0.6],
    heave: [0.12, 0.35, 0.8],
    /* rad of heel for each rad a second she turns, outward; s it takes to come */
    heel: 1.5,
    ease: 3.5,
  };
  const world = new THREE.Group(),
    tilt = new THREE.Quaternion(),
    sway = { t: 0, on: 0, roll: 0, pitch: 0, heave: 0, heel: 0, h: undefined, set: null },
    turnBack = new THREE.Euler(),
    pivot3 = new THREE.Vector3(),
    calmly = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  world.matrixAutoUpdate = false;
  function swing(S, V) {
    const q = sway,
      quiet = still || calmly || lost || (V && V.port) || S.raid,
      h = helm.h || 0,
      /* (no faster than she can turn: coming back from the plan, the whole turn that was made meanwhile lay in one frame, and she went
         over by 45° — the user) */
      most = SIM.K.TURN * DEG,
      rate = q.h === undefined || !gdt ? 0 : clamp(wrap(h - q.h) / gdt, -most, most);
    q.h = h;
    /* (at eight times the speed she does not roll eight times as fast) */
    const dt = Math.min(gdt, frameSec * 2);
    q.t += dt;
    q.on = quiet ? toward(q.on, 0, lost || (V && V.port) || still ? 1 : gdt / 4) : toward(q.on, 1, dt / 4);
    q.heel += (-rate * SWAY.heel - q.heel) * (1 - Math.exp(-gdt / SWAY.ease));
    const sea = clamp((S.wx && S.wx.sea) || 0, 0, 2),
      two = (a, b, k) => 0.68 * Math.sin((TAU * q.t) / a) + 0.32 * Math.sin((TAU * q.t) / b + k);
    q.roll = q.on * (SWAY.roll[sea] * DEG * two(19, 12.7, 1.1) + q.heel);
    q.pitch = q.on * SWAY.pitch[sea] * DEG * two(9.3, 14.1, 0.4);
    q.heave = q.on * SWAY.heave[sea] * two(11.7, 7.9, 2.2);
    if (q.set) Object.assign(q, q.set);
    /* (the world goes the other way, about the middle of her waterline) */
    tilt.setFromEuler(turnBack.set(q.roll, 0, q.pitch)).invert();
    pivot3.set(DECK.BOW * 0.47, level, 0);
    world.quaternion.copy(tilt);
    world.position.copy(pivot3).negate().applyQuaternion(tilt).add(pivot3);
    world.position.y -= q.heave;
    world.updateMatrix();
  }
  /* a point of the world, where it is seen from the deck */
  const out3 = new THREE.Vector3(),
    outside = (x, y, z) => out3.set(x, y, z).applyMatrix4(world.matrix);
  /* what flies, `at`: near the ship it goes with the deck, from 220 m off with the world */
  function aloft(at) {
    if (at.y < 0.3) return;
    const k = smooth(clamp(Math.max(-at.x, at.x - DECK.BOW, Math.abs(at.z) - 45, 0) / 220, 0, 1));
    if (!k) return;
    outside(at.x, at.y, at.z);
    at.x = lerp(at.x, out3.x, k);
    at.y = Math.max(0.3, lerp(at.y, out3.y, k));
    at.z = lerp(at.z, out3.z, k);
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
    sunlight();
  }
  function sunlight() {
    const r = Math.hypot(SUN[0], SUN[2]),
      az = Math.atan2(SUN[2], SUN[0]) - (helm.h || 0);
    sunDir.set(Math.cos(az) * r, under.north ? LOW : under.low ? DUSK : SUN[1], Math.sin(az) * r).normalize();
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 672);
    SEA.light(sunDir);
    /* (the dome hangs in the world) */
    if (above) above.sun.value.copy(sunDir);
  }

  /* ---- what is painted on the deck for the player: one mesh, written anew every frame ---- */
  function inkMake() {
    const g = new THREE.BufferGeometry(),
      pos = new THREE.BufferAttribute(new Float32Array(INK.max * 3), 3),
      col = new THREE.BufferAttribute(new Float32Array(INK.max * 4), 4),
      m = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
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
  /* the color and how solid it is, for what is painted next; y: how far it lies above the flight deck */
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

  /* where a way turns right round: an arrow that goes round */
  function backs(mv, w) {
    for (const t of ROUTE.turns(mv)) {
      const q = ROUTE.loop(t, 3.4);
      line(q.arc, w);
      tri(...q.head);
    }
  }

  /* ---- words over the scene: a layer of the page over the canvas ---- */
  /* where a point of the scene is on the canvas, in CSS pixels from its corner; null: behind the eye */
  function screen(x, y, z) {
    spot.set(x, y, z).project(camera);
    if (spot.z > 1 || spot.z < -1) return null;
    return [(spot.x * 0.5 + 0.5) * canvas.clientWidth, (0.5 - spot.y * 0.5) * canvas.clientHeight];
  }
  /* a word at a point of the scene; cls: how it looks (the page's style sheet), html: what it says */
  /* what is to be written this frame: { id, rank, cls, html, x, y } — x, y on the canvas, the foot of the label.
     rank: 0 comes first; whoever comes later makes room */
  const asked = [],
    tags = new Map();
  let shut = [],
    shutAt = -1;
  function tag(x, y, z, cls, html, o) {
    if (!layer) return;
    const at = screen(x, y, z),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!at || at[0] < -10 || at[1] < 0 || at[0] > w + 10 || at[1] > h + 10) return;
    const id = (o && o.id) || cls + ':' + html.replace(/\d+/g, '');
    asked.push({ id, rank: o ? o.rank : cls.startsWith('note') ? 1 : 6, cls, html, x: at[0], y: at[1] });
  }
  /* the panels that lie over the deck: nothing is written under them (looked at twice a second) */
  function panels() {
    const t = performance.now();
    if (t - shutAt < 500 && !still) return shut;
    shutAt = t;
    const c = canvas.getBoundingClientRect();
    shut = [];
    for (const el of document.querySelectorAll(
      '#bridge, #stack li, #trouble li, #crew-list, #log-list, #below, #strike, #hints, #paused, #why, #skip, #alarm, #hand, #dock button, .phone .panel'
    )) {
      const r = el.getBoundingClientRect();
      if (r.width) shut.push([r.left - c.left, r.top - c.top, r.right - c.left, r.bottom - c.top]);
    }
    return shut;
  }
  /* Labels do not lie on one another: the one that matters more stays where its aircraft is, another goes up over
     it — a thin line down to its own aircraft — and, with no room in four steps, is left out. */
  function settle() {
    if (!layer) return;
    const put = panels().slice(),
      free = r => put.every(q => r[0] >= q[2] || q[0] >= r[2] || r[1] >= q[3] || q[1] >= r[3]);
    asked.sort((a, b) => a.rank - b.rank || (a.id < b.id ? -1 : 1));
    for (const el of tags.values()) el.used = false;
    for (const q of asked) {
      let el = tags.get(q.id);
      if (el && el.used) continue;
      if (!el) {
        el = document.createElement('div');
        el.className = 'tag off';
        layer.appendChild(el);
        tags.set(q.id, el);
      }
      if (el.says !== q.html || el.kind !== q.cls) {
        UI.set(el, (el.says = q.html));
        el.className = 'tag ' + q.cls;
        el.kind = q.cls;
        el.w = el.offsetWidth;
        el.h = el.offsetHeight;
      }
      const step = el.h + 3;
      let up = -1;
      /* (a place's name is written where the place is or not at all) */
      for (let i = 0; i < (q.rank > 5 ? 1 : 5) && up < 0; i++) {
        const y1 = q.y - i * step;
        if (free([q.x - el.w / 2 - 1, y1 - el.h, q.x + el.w / 2 + 1, y1])) up = i;
      }
      /* (what is chosen or burns is written whatever it lies on) */
      if (up < 0 && q.rank > 1) continue;
      if (up < 0) {
        up = 0;
        /* (… but beside a panel, not under it: on the side the deck is) */
        for (const s of shut)
          if (q.x - el.w / 2 < s[2] && s[0] < q.x + el.w / 2 && q.y - el.h < s[3] && s[1] < q.y)
            q.x = s[0] + s[2] < canvas.clientWidth ? s[2] + el.w / 2 + 3 : s[0] - el.w / 2 - 3;
      }
      const y = q.y - up * step;
      el.box = [q.x - el.w / 2, y - el.h, q.x + el.w / 2, y];
      put.push([q.x - el.w / 2 - 1, y - el.h, q.x + el.w / 2 + 1, y]);
      el.used = true;
      if (el.shown !== true) {
        el.style.visibility = 'visible';
        el.shown = true;
      }
      if (el.up !== up) {
        el.up = up;
        el.style.setProperty('--line', up * step + 'px');
      }
      el.style.transform = `translate(${Math.round(q.x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
    }
    for (const [id, el] of tags) {
      if (el.used) el.idle = 0;
      else if (el.shown !== false) {
        el.style.visibility = 'hidden';
        el.shown = false;
      } else if ((el.idle = (el.idle || 0) + 1) > 600) {
        el.remove();
        tags.delete(id);
      }
    }
    asked.length = 0;
  }
  /* the picture moved aside, a share of its width: the menu stands on the left of it */
  let aside = 0;
  function shift(k) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      key = k ? k * w + ':' + w + ':' + h : 0;
    if (key === aside) return;
    aside = key;
    if (k) camera.setViewOffset(w, h, -k * w, 0, w, h);
    else camera.clearViewOffset();
  }
  function marks(S, V) {
    ink.n = 0;
    asked.length = 0;
    V = V || {};
    /* (behind the menu nothing is painted and nothing written) */
    if (V.bare) {
      ink.mesh.visible = false;
      settle();
      return;
    }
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
      /* (filled: what it wants — fuel, weapons, repair — is done there; an outline alone: it is not) */
      const does = r && V.sel !== null && V.sel !== undefined ? SIGNS.serves(S, S.ac[V.sel], P) : null;
      tint(
        c,
        !r
          ? 0.12
          : hot
            ? 0.5
            : xray && P.kind !== 'lift'
              ? 0.03
              : does === false
                ? 0
                : (does ? 1.7 : 1) * (r.ok ? 0.2 : 0.08)
      );
      if (does !== false || hot) fill(sh);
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
        tag(P.x, 0.3, P.y, 'place recover', String(a.modex));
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
        backs(a.move, 0.35);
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
      const c = !pv.ok ? COL.bad : pv.meet || pv.noTug || pv.round ? COL.wait : COL.ok,
        tr = ROUTE.trace(pv.mv);
      tint(c, 0.95);
      line(tr, 0.6, false, pv.ok ? null : [2, 1.6]);
      backs(pv.mv, 0.6);
      for (const o of pv.meet ? [pv.meet.with] : pv.round ? pv.round.by : pv.by || [])
        line(outline(o.type, o.spread, o.x, o.y, o.h, 1.18).pts, 0.5, true);
      if ((pv.meet || pv.noTug || (pv.round && pv.round.by.length)) && tr.length > 1)
        tag(
          tr[tr.length - 2],
          3,
          tr[tr.length - 1],
          'note wait',
          pv.meet
            ? `${ICON('warn')}${pv.meet.with.modex} ${clockText(Math.ceil(pv.meet.t))}`
            : pv.noTug
              ? ICON('tug') + 'No free tug'
              : ICON('warn') + (pv.round.stays ? 'Long way around ' : 'Waits for ') + pv.round.by[0].modex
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
      tag((a.x + b.x) / 2, 4, (a.z + b.z) / 2, 'note bad', ICON('warn') + clockText(Math.ceil(w.in)));
    }
    /* the fire: the ring inside which whatever stands is scorched */
    if (S.fire) {
      const f = S.ac[S.fire.ac],
        left = S.fire.t0 + SIM.K.SPREAD - S.t;
      tint(COL.bad, 1);
      circle(f.x, f.y, SIM.K.NEAR, 0.5, [2, 1.5]);
    }
    /* what a lesson points at: it beats, whatever the clock does */
    const mark = V.mark;
    if (mark) {
      const f = (V.clock % 1.2) / 1.2,
        p = mark.ac !== null ? at(mark.ac) : null,
        P = mark.place && DECK.nodes[mark.place],
        ringAt = (x, z, y) => {
          tint(COL.mark, 1, y);
          circle(x, z, 11, 0.8);
          tint(COL.mark, 1 - f, y);
          circle(x, z, 11 + 7 * f, 0.8);
        };
      if (p) ringAt(p.x, p.z, p.y);
      if (P) {
        ringAt(P.x, P.y);
        tag(P.x, 0.3, P.y, 'place mark', P.name, { id: 'mark', rank: 0 });
      }
    }
    /* where the helicopter is coming down, and when */
    const Hc = S.helo;
    if (Hc && Hc.told && Hc.state === 'due') {
      const P = DECK.nodes[Hc.place],
        late = Hc.late;
      tint(late ? COL.bad : COL.wait, 0.9);
      circle(P.x, P.y, TYPES.mh60.rotor, 0.4, [2, 1.5]);
      tag(
        P.x,
        3,
        P.y,
        'note ' + (late ? 'bad' : 'wait'),
        late
          ? ICON('helo') + clockText(Math.ceil(Hc.at + SIM.K.HELOWAIT - S.t))
          : ICON('helo') + clockText(Math.max(0, Math.ceil(Hc.at - S.t)))
      );
    }

    /* every aircraft: a ring under what is chosen and under whoever is about to collide, its number over it
       and — near by, or when it matters — what it is doing or lacks */
    for (const a of S.ac) {
      const p = at(a.id);
      /* (one that is leaving — off the bow, or round again — has nothing to say) */
      if (!p || a.state === 'airborne' || planes.get(a.id).away) continue;
      /* (nor one that has gone below, unless the hangar is looked into: its label hung over the deck) */
      if (p.y < -1.5 && !xray) continue;
      if (planes.get(a.id).cut) {
        tint(COL[SIM.role(a)] || COL.stay, 0.8);
        line(outline(a.type, a.spread, p.x, p.z, p.h).pts, 0.25, true);
      }
      const air = a.state === 'inbound' || a.state === 'final' || a.state === 'hover',
        sel = chosen.includes(a.id),
        hot = red.has(a.id),
        over = hover.ac === a.id;
      if (!air && (sel || hot || over)) {
        tint(hot ? COL.bad : COL.white, sel || hot ? 0.95 : 0.45, p.y);
        circle(p.x, p.z, 9.9, sel || hot ? 0.6 : 0.35);
      }
      const T = SIGNS.of(S, a),
        tone = T.tone,
        full = near || sel || over || hot || tone === 'bad' || air;
      /* (from far off the numbers would lie on one another: only those that matter are written) */
      if (C.d > 520 && !(sel || over || hot || tone === 'bad')) continue;
      const after = SIGNS.later(S, a);
      let html = `<b>${a.helo ? '' : a.modex}</b>${after ? `<em>${after}</em>` : ''}`;
      if (SIGNS.ice(S, a)) html += ICON('snow', 'frost');
      if (full && T.icon) html += ICON(T.icon);
      if (full && !T.pilot) html += ICON('pilot');
      if (full && T.time) html += `<time>${T.time}</time>`;
      const bars = T.bars || (T.part === null ? null : [T.part]);
      if (full && bars)
        html += `<u>${bars.map((f, i) => `<i class="${T.bars ? ['fuel', 'arm'][i] : ''}" style="--f:${Math.round(clamp(f, 0, 1) * 100)}%"></i>`).join('')}</u>`;
      tag(
        p.x,
        p.y + 6.2,
        p.z,
        [SIM.role(a), after ? 'later' : '', tone, sel ? 'sel' : ''].join(' ').replace(/ +/g, ' ').trim(),
        html,
        {
          id: 'a' + a.id,
          rank:
            sel || over || hot
              ? 0
              : a.burn
                ? 1
                : tone === 'bad'
                  ? 2
                  : tone === 'wait'
                    ? 3
                    : air
                      ? 3
                      : full && (T.icon || T.bars)
                        ? 4
                        : 5,
        }
      );
    }
    settle();

    ink.pos.needsUpdate = ink.col.needsUpdate = true;
    ink.mesh.geometry.setDrawRange(0, ink.n);
    ink.mesh.visible = ink.n > 0;
  }

  /* ---- what is under the pointer ---- */
  /* As BOARD.pick: { ac: id } — an aircraft (its model under the pointer, or its room on the deck there),
     { place: id } — the place nearest to the point of the deck, or null. px, py: CSS pixels of the canvas. */
  function pick(S, px, py) {
    if (!ready || !canvas.clientWidth) return null;
    /* (what is written over an aircraft is that aircraft: from afar it is the easiest thing to point at) */
    for (const [id, el] of tags)
      if (
        el.used &&
        id[0] === 'a' &&
        el.box &&
        px >= el.box[0] &&
        px <= el.box[2] &&
        py >= el.box[1] &&
        py <= el.box[3]
      ) {
        const a = S.ac[Number(id.slice(1))];
        if (a && a.state !== 'airborne') return { ac: a.id };
      }
    ndc.set((px / canvas.clientWidth) * 2 - 1, 1 - (py / canvas.clientHeight) * 2);
    caster.setFromCamera(ndc, camera);
    const ray = caster.ray;
    let best = null,
      bd = Infinity;
    for (const a of S.ac) {
      const p = planes.get(a.id);
      if (!p || !p.seen || p.away || a.state === 'lift' || a.state === 'airborne') continue;
      if (p.cut || (a.state === 'hangar' && !xray)) continue;
      /* (first whether the ray comes anywhere near it: its triangles are asked only then) */
      if (ray.distanceSqToPoint(spot.set(p.at.x, p.at.y + 2.4, p.at.z)) > 144) continue;
      /* (its shapes, and what is still a mesh of its own: glass, words) */
      const hit = caster.intersectObject(p.g.root, true)[0],
        far = Math.min(HERD.hit(caster, p.g), hit ? hit.distance : Infinity);
      if (far < bd) {
        bd = far;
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

  /* as BOARD.near */
  function closest(S, px, py, r) {
    let best = null;
    for (const a of S.ac) {
      const p = planes.get(a.id);
      if (!p || !p.seen || p.away || p.cut || a.state === 'lift' || a.state === 'airborne') continue;
      const q = screen(p.at.x, p.at.y + 2, p.at.z),
        d = q ? Math.hypot(q[0] - px, q[1] - py) : Infinity;
      if (d < r) [best, r] = [a.id, d];
    }
    return best;
  }

  /* another shift: nothing of the last one is left standing */
  function fresh(S) {
    aboard(kits[S.era]);
    state = S;
    for (const p of planes.values()) gone(p);
    planes.clear();
    for (const t of tugs) {
      t.at = null;
      t.of = null;
      t.on = false;
      t.go = 0;
    }
    CATCREW.clear();
    puffs.length = 0;
    RAID.clear();
    hitAt = -9;
    cable = null;
    helm.t1 = undefined;
    under.night = null;
    /* (the sea's state is the day's) */
    SEA.amp = 1 + 0.3 * ((S.wx && S.wx.sea) || 0);
    course(S, true);
  }

  /* ---- what a frame takes, for the speed test (js/speed.js) ---- */
  /* drawn so large whatever the window is: [w, h] in pixels, or null */
  let fixed = null;
  function fix(size) {
    if (!size && !fixed) return;
    fixed = size;
    if (!renderer || size) return;
    renderer.setPixelRatio(ratio());
    camera.aspect = 0;
  }
  function timed(on) {
    const b = renderer && renderer.backend;
    if (b && b.isWebGPUBackend) b.trackTimestamp = on && renderer.hasFeature('timestamp-query');
  }
  /* → ms of the graphics card for the last frame it has finished, or null. Where it has no clock: how long it took to finish */
  async function gpu() {
    const b = renderer && renderer.backend;
    if (!b || !b.isWebGPUBackend) return null;
    if (b.trackTimestamp) {
      const [a, c] = await Promise.all(['render', 'compute'].map(k => renderer.resolveTimestampsAsync(k)));
      return a ? a + (c || 0) : null;
    }
    const t = performance.now();
    await b.device.queue.onSubmittedWorkDone();
    return performance.now() - t;
  }
  /* The frames the graphics card has not finished yet. When it is slower than the screen they pile up: two are shown at once and
     then none for a while, which looks slower than it is. So the next one waits (js/main.js) */
  let flying = 0,
    sent = 0;
  const landed = () => (flying = Math.max(0, flying - 1)),
    /* (a card that says nothing for half a second is not waited for) */
    late = () => flying > 1 && performance.now() - sent < 500;
  /* what the last frame was made of, and with what */
  function told() {
    if (!renderer) return {};
    const b = renderer.backend,
      i = renderer.info.render,
      about = (b.device && b.device.adapterInfo) || {},
      gl = b.gl && b.gl.getExtension('WEBGL_debug_renderer_info');
    return {
      calls: i.drawCalls,
      tris: i.triangles,
      /* (shapes and pictures the card holds: they must not grow from shift to shift) */
      held: [renderer.info.memory.geometries, renderer.info.memory.textures],
      size: [canvas.width, canvas.height],
      api: b.isWebGPUBackend ? 'WebGPU' : 'WebGL 2',
      card: gl
        ? b.gl.getParameter(gl.UNMASKED_RENDERER_WEBGL)
        : [about.vendor, about.architecture, about.description].filter(Boolean).join(' '),
    };
  }

  /* ---- the camera ---- */
  function look() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return false;
    if (fixed) {
      if (canvas.width !== fixed[0] || canvas.height !== fixed[1]) {
        renderer.setPixelRatio(1);
        renderer.setSize(...fixed, false);
        camera.aspect = fixed[0] / fixed[1];
        camera.updateProjectionMatrix();
      }
    } else if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || camera.aspect !== w / h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    if (aim) steady(1 - Math.exp(-7 * Math.min(0.1, frameSec)));
    C.el = clamp(C.el, 0.03, 1.55);
    C.d = clamp(C.d, 8, 1400);
    /* (as far as the nearer escorts) */
    C.tgt.x = clamp(C.tgt.x, -500, 900);
    C.tgt.z = clamp(C.tgt.z, -700, 700);
    camera.position.set(
      C.tgt.x + C.d * Math.cos(C.el) * Math.cos(C.az),
      C.tgt.y + C.d * Math.sin(C.el),
      C.tgt.z + C.d * Math.cos(C.el) * Math.sin(C.az)
    );
    /* (round about the deck, but upright in the world: it is the ship that rolls) */
    camera.position.sub(C.tgt).applyQuaternion(tilt).add(C.tgt);
    camera.up.set(0, 1, 0).applyQuaternion(tilt);
    camera.lookAt(C.tgt);
    const shook = performance.now() / 1000 - hitAt;
    if (shook < 1.2 && !still) {
      const k = 0.012 * (1 - shook / 1.2) ** 2;
      camera.rotateX(k * Math.sin(shook * 61));
      camera.rotateY(k * Math.sin(shook * 47));
    }
    /* the near plane goes out with the eye: left close, faces a few centimeters apart flicker through each
       other from a kilometer off. Never further than the water under the eye is */
    const near = clamp(Math.min((C.d - 150) * 0.05, (camera.position.y - level) * 0.5), 1, 80);
    if (Math.abs(near - camera.near) > 0.01) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    return true;
  }
  /* the eye goes round by so many pixels of a hand's way; the deck goes with the hand: a pixel is so many meters where
     the eye looks; f times nearer */
  function turn(dx, dy) {
    aim = null;
    C.az += dx * 0.005;
    C.el += dy * 0.005;
  }
  function pan(dx, dy) {
    aim = null;
    const k = (2 * C.d * Math.tan((camera.fov * DEG) / 2)) / canvas.clientHeight,
      ca = Math.cos(C.az),
      sa = Math.sin(C.az),
      on = (dy * k) / Math.max(0.25, Math.sin(C.el));
    C.tgt.x += -sa * dx * k - ca * on;
    C.tgt.z += ca * dx * k - sa * on;
  }
  function nearer(f) {
    aim = null;
    C.d = clamp(C.d / f, 8, 1400);
  }
  function mouse() {
    let drag = null;
    canvas.addEventListener('pointerdown', e => {
      /* (fingers are js/touch.js's) */
      if (e.pointerType !== 'mouse') return;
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
      aim = null;
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (drag.pan) pan(dx, dy);
      else turn(dx, dy);
    });
    canvas.addEventListener('pointerup', () => (drag = null));
    canvas.addEventListener('pointercancel', () => (drag = null));
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        aim = null;
        C.d *= Math.exp(e.deltaY * 0.001);
      },
      { passive: false }
    );
  }

  /* how fine it is drawn: pixels of the picture to one of the screen (at most; `phone`: there three or four of its own are one), the shadows' picture, the drops, how many
     escorts are seen */
  const FINE = {
    low: { ratio: 0.7, phone: 1, shadow: 1024, drops: 0.35, ships: 4, ice: 0.35, crew: 2 },
    medium: { ratio: 1, phone: 1.5, shadow: 2048, drops: 0.7, ships: 8, ice: 0.7, crew: 4 },
    high: { ratio: 2, phone: 2, shadow: 4096, drops: 1, ships: 8, ice: 1, crew: 4 },
  };
  let level3 = 'high';
  const ratio = () => {
    const most = PREFS.phone ? FINE[level3].phone : FINE[level3].ratio;
    return Math.min(most, (window.devicePixelRatio || 1) * Math.min(1, most));
  };
  function quality(name) {
    if (!FINE[name] || name === level3) return;
    level3 = name;
    if (!renderer) return;
    renderer.setPixelRatio(ratio());
    if (sun) sun.shadow.mapSize.setScalar(FINE[name].shadow);
    if (ready) {
      RAIN.share(FINE[name].drops);
      FLEET.few(FINE[name].ships);
      CATCREW.few(FINE[name].crew);
      NORTH.share(FINE[name].ice);
    }
  }

  /* the browser has taken the graphics away: nothing brings them back but another page */
  let dead = false;
  /* the renderer, and the files every ship wants: once */
  function begin(cv, o, tell) {
    canvas = cv;
    still = !!o.still;
    layer = o.tags || null;
    C.tgt = new THREE.Vector3(170, 0, 0);
    try {
      renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: !!o.webgl });
    } catch (e) {
      return Promise.reject(e);
    }
    /* (three.js's own does no more than draw nothing from then on) */
    const own = renderer.onDeviceLost;
    renderer.onDeviceLost = e => {
      own.call(renderer, e);
      if (dead) return;
      dead = true;
      if (o.lost) o.lost();
    };
    renderer.setPixelRatio(ratio());
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    return renderer.init().then(() => {
      /* (three.js's clustered lights are for WebGPU alone: js/lamps.js) */
      clustered = !!renderer.backend.isWebGPUBackend;
      if (clustered) renderer.lighting = LAMPS.lighting();
      tell('graphics');
    });
  }
  const files = {};
  /* a file, read once whoever asks for it */
  const read = (k, url) =>
    files[k] ||
    (files[k] = GLB.load(url).then(g => {
      /* (the ship's parts are found by their materials: js/paint.js, js/rain.js) */
      if (!/^ship/.test(k))
        g.herd = HERD.join(g, { dry: DRY, dye: k === 'crew' ? 'shirt' : '', each: /^(ordnance|weapons)/.test(k) });
      return (T[k] = g);
    }));
  function start(cv, o) {
    o = o || {};
    const id = o.era || 'now';
    if (dead) return Promise.reject(new Error('the page has to be reloaded'));
    if (kits[id]) return kits[id].coming;
    const era = DECK.eras[id],
      Q = era.three,
      K = {
        id,
        M: Q,
        ready: false,
        sprayers: {},
        bridles: {},
        arrest: {},
        rolls: {},
        lamps: [],
        decor: null,
      },
      /* what has to be read for it: [what it is known by, the file, what is said] */
      list = [
        ['ship ' + id, Q.ship, 'ship'],
        ...Object.keys(Q.craft).map(k => [k, Q.craft[k], DECK.use(id) && what(k)]),
        ...Object.keys(COMMON).map(k => [k, COMMON[k], WHAT[k]]),
      ];
    if (Q.armory) list.push(['weapons ' + id, Q.armory, 'weapons']);
    K.armory = Q.armory ? 'weapons ' + id : 'ordnance';
    const wanted = list.filter(q => !files[q[0]]),
      of = wanted.length + (base ? 1 : 2);
    let done = 0;
    const tell = what => o.progress && o.progress(++done, of, what);
    kits[id] = K;
    base = base || begin(cv, o, tell);
    K.coming = base
      .then(() =>
        Promise.all(list.map(([k, url, says]) => read(k, url).then(() => wanted.some(q => q[0] === k) && tell(says))))
      )
      .then(() => {
        DECK.use(id);
        K.file = T['ship ' + id];
        delete T['ship ' + id];
        if (!laid) {
          /* (the sea's pictures are made for the ship there is, and the sky's clouds are out of one of them) */
          hullOf(K);
          stage();
          ocean(K);
        }
        /* (there is one of her: her file's own tree stands in the scene) */
        K.thing = thing(K.file, null);
        K.thing.g.root.visible = false;
        cutMake(K);
        gear(K);
        if (!laid) {
          inkMake();
          fogMake();
          LAMPS.make(scene, clustered, Q.lamps);
        }
        wetting(
          K,
          list.map(q => q[0]).filter(k => T[k])
        );
        if (!laid) {
          RAIN.make(scene);
          RAIN.share(FINE[level3].drops);
          RAID.make(scene, T.ordnance.nodes.harm);
          FLEET.make(world, level);
          NORTH.make(world, sun, hemi, level, FLEET.haze);
          NORTH.share(FINE[level3].ice);
          HARBOR.make(scene);
          FLEET.few(FINE[level3].ships);
          CATCREW.few(FINE[level3].crew);
          fight.eye = camera.position;
          mood(false, 0);
          mouse();
        }
        K.ready = ready = true;
        if (!laid) aboard(K);
        laid = true;
        if (mine(K)) painted(K);
        tell('sea');
        /* what stands about in the hangar: read when all else is there, and shown only when it is looked into */
        GLB.load(Q.decor).then(
          g => {
            K.decor = g;
            g.root.visible = xray && kit === K;
            scene.add(g.root);
          },
          e => console.warn('no hangar', e)
        );
      });
    /* (what could not be read is asked for anew the next time) */
    K.coming.catch(() => {
      delete kits[id];
      for (const q of list) if (!T[q[0]]) delete files[q[0]];
    });
    return K.coming;
  }

  /* ---- a night shift: what carries a lamp of its own asks for it (js/lamps.js) ---- */
  function lanterns(S) {
    LAMPS.begin(camera.position);
    const lit3 = flashes.splice(0),
      seen3 = glares.splice(0);
    if (!LAMPS.lit) return;
    FLEET.lamps(outside);
    for (const q of lit3) LAMPS.point(...q);
    for (const q of seen3) LAMPS.dot(...q);
    const H = LAMPS.HEX;
    for (const a of S.ac) {
      const p = planes.get(a.id);
      if (!p || !p.seen || p.cut || !p.g.root.visible) continue;
      const at = p.at,
        /* (their red beacons do not flash in step) */
        blink = (now + a.id * 0.37) % 1.1 < 0.16,
        c = Math.cos(at.h),
        s = Math.sin(at.h),
        up = Math.sin(p.pitch || 0),
        /* a point of the aircraft: m ahead, up, to starboard → where it is */
        X = (f, r) => at.x + (f + (p.off || 0)) * c - r * s,
        Z = (f, r) => at.z + (f + (p.off || 0)) * s + r * c,
        Y = (f, h) => at.y + h + f * up,
        coming = p.air || a.state === 'rollout';
      if (p.heli && p.rev < 0.02) continue;
      if (p.helo || p.heli) {
        LAMPS.dot(X(1.3, -1.25), Y(1.3, 1.2), Z(1.3, -1.25), 0.4, 0xff2a1a);
        LAMPS.dot(X(1.3, 1.25), Y(1.3, 1.2), Z(1.3, 1.25), 0.4, H.green);
        if (blink) LAMPS.dot(X(-10.6, 0), Y(-10.6, 3.8), Z(-10.6, 0), 0.9, 0xff2a1a, 2.4);
        LAMPS.beam(X(3.3, 0), Y(3.3, 0.4), Z(3.3, 0), X(9, 0), Y(9, -9), Z(9, 0), 0xf4f0e4, 500, 45, 0.5);
        continue;
      }
      const flames = p.flame && p.flame[0].visible,
        Q = M.points[a.type];
      if (flames) LAMPS.point(X(-11, 0), Y(-11, 2.2), Z(-11, 0), 0xff8a3c, 650 + 120 * Math.sin(now * 47), 60);
      /* its own lamps burn once somebody sits in it: red to port, green to starboard, white astern */
      if (!a.pilot && !coming) continue;
      if (a.spread || coming || flames) {
        const [f, h, r] = Q.tip;
        LAMPS.dot(X(f, -r), Y(f, h), Z(f, -r), 0.4, 0xff2a1a);
        LAMPS.dot(X(f, r), Y(f, h), Z(f, r), 0.4, H.green);
      }
      const own = ([f, h, r], ...more) => LAMPS.dot(X(f, r), Y(f, h), Z(f, r), ...more);
      own(Q.tail, 0.3, 0xfff4dc, 1.1);
      if (blink) own(Q.fin, 0.8, 0xff2a1a, 2.4);
      if (coming) {
        /* on the approach its lamp is what is seen of it from afar */
        LAMPS.dot(X(Q.lamp, 0), Y(Q.lamp, 1), Z(Q.lamp, 0), 2.6, 0xfff4dc, 4);
        LAMPS.beam(X(Q.lamp, 0), Y(Q.lamp, 1), Z(Q.lamp, 0), X(30, 0), Y(30, -2), Z(30, 0), 0xfff4dc, 900, 70, 0.3);
      }
    }
    for (const t of tugs) {
      const g = t.g.root;
      if (!g.visible || !(t.on || t.way)) continue;
      const c = Math.cos(t.at.h),
        s = Math.sin(t.at.h),
        x = g.position.x,
        y = g.position.y,
        z = g.position.z;
      for (const k of [-0.55, 0.55]) {
        LAMPS.dot(x + 1.65 * c - k * s, y + 0.64, z + 1.65 * s + k * c, 0.35, 0xfff1d6);
        LAMPS.dot(x - 1.65 * c - k * s, y + 0.64, z - 1.65 * s + k * c, 0.2, 0xff2a1a);
      }
      LAMPS.beam(x + 1.8 * c, y + 0.9, z + 1.8 * s, x + 9 * c, y, z + 9 * s, 0xfff1d6, 170, 28, 0.55);
    }
    /* a team at its work has a lamp with it */
    for (const trio of teams.values()) {
      const g = trio[0].g.root;
      if (!g.visible || trio.w < 0.5) continue;
      const x = lerp(g.position.x, trio.ax, -0.25),
        z = lerp(g.position.z, trio.az, -0.25);
      LAMPS.dot(x, 2.1, z, 0.35, 0xeaf2ff, 1.3);
      LAMPS.point(x, 2.2, z, 0xeaf2ff, 9 * trio.w, 11);
    }
    CATCREW.wands(LAMPS.dot);
    /* light out of the hangar where an elevator is down */
    for (const id in S.lift) {
      const f = down(S.lift[id], now),
        L = DECK.lifts[id];
      if (f < 0.1) continue;
      LAMPS.point((L.x0 + L.x1) / 2, -4, (L.y0 + L.y1) / 2, 0xffe2b0, 90 * f, 24);
    }
    const p = S.fire && planes.get(S.fire.ac);
    if (p && p.seen) {
      const f = 1 + 0.22 * Math.sin(now * 23) + 0.16 * Math.sin(now * 41);
      LAMPS.point(p.at.x, 6, p.at.z, 0xff7a24, 5200 * f, 150);
      LAMPS.dot(p.at.x, 9, p.at.z, 24, 0xff8a38, 0.3 * f);
    }
  }

  /* smoke and light of the escorts: said where they are in the world */
  const afar = {
    ...fight,
    puff: (x, y, z, ...more) => (outside(x, y, z), fight.puff(out3.x, out3.y, out3.z, ...more)),
    glow: (x, y, z, ...more) => (outside(x, y, z), fight.glow(out3.x, out3.y, out3.z, ...more)),
  };
  function draw(S, V) {
    if (dead || !kits[S.era] || !kits[S.era].ready) return false;
    const real = performance.now() / 1000,
      idle = still || last === undefined ? 0 : Math.min(0.1, real - last);
    frameSec = idle;
    last = real;
    /* the time shown: a step of the rules behind, and on by as much of the next as has gone by */
    const part = still || !V || V.part === undefined ? 1 : clamp(V.part, 0, 1),
      t = S.t - SIM.DT * (1 - part);
    /* (the clock has jumped with nothing drawn: the tractors are where the rules have them, not on their way) */
    if (S === state && t - now > 2) for (const q of tugs) q.at = null;
    gdt = S === state ? clamp(t - now, 0, 1) : 0;
    now = clock.t = t;
    /* What moves by itself — the sea past the ship, wings, radars, limbs — goes by the game's clock, at whatever
       speed (she turns by it: a sea that ran by another clock would not fit her track), and stands still with it:
       a paused game looks paused (the user, 2026-12-28). Only the camera goes on. */
    const dt = still ? 0 : gdt;
    if (S !== state) fresh(S);
    else course(S);
    weather(S);
    open(!!(V && V.below));
    founder((V && V.lost) || null);
    swing(S, V);
    aircraft(S, dt);
    vessel(S, dt);
    wires(S);
    tractors(S);
    crews(S, dt);
    below(S, dt);
    blaze(S);
    HARBOR.draw(!!(V && V.port), (V && V.port) || 0, now);
    FLEET.draw(S, helm.h || 0, now, dt, afar, gdt);
    /* (the lights are seen on a clear night) */
    NORTH.draw(under.north && !HARBOR.seen, under.night ? (1 - under.gloom) ** 2 : 0, now);
    RAID.draw(S, now, gdt, fight);
    if (lost) {
      LOSS.smoke(fight, aboard3, lost.t, gdt, level);
      overboard(S);
    }
    if (dt) SEA.step(dt);
    if (!look()) return false;
    shift((V && V.aside) || 0);
    camera.updateMatrixWorld();
    marks(S, V);
    fogDraw(gdt);
    lanterns(S);
    LAMPS.end();
    HERD.muster(scene, camera);
    renderer.render(scene, camera);
    if (clustered && !still) {
      flying++;
      sent = performance.now();
      renderer.backend.device.queue.onSubmittedWorkDone().then(landed, landed);
    }
    return true;
  }

  return DECK.bound({
    start,
    draw,
    where,
    at(id) {
      const p = planes.get(id);
      return p && p.seen ? { x: p.at.x, y: p.at.y, z: p.at.z, h: p.at.h } : null;
    },
    /* for the tests: how high over the deck its main wheels and its nose wheel are, as they are drawn */
    wheels(id) {
      const p = planes.get(id),
        N = p.g.nodes,
        F = feetOf(p.type),
        up = (f, k) => p.at.y + f * Math.sin(p.pitch) + N[k].position.y - p.rest[k].y;
      return [up(F.main, 'gearL'), up(F.nose, 'noseGear')];
    },
    /* for the tests: a team's figures — where each stands and how its right leg is turned */
    walkers: key =>
      (teams.get(key) || []).map(f => ({ x: f.g.root.position.x, z: f.g.root.position.z, leg: f.cur.legR })),
    pick,
    near: closest,
    screen,
    dragged: () => moved,
    C,
    get ready() {
      return ready && !dead;
    },
    has: era => !dead && !!kits[era] && kits[era].ready,
    get lost() {
      return dead;
    },
    /* for the tests: is it a morning or an evening (null: as the day was dealt) */
    over(v) {
      over = v;
    },
    /* for the tests: how she lies ({ roll, pitch, heave }), or null: as the sea has it */
    lie(q) {
      sway.set = q;
    },
    get sway() {
      return { roll: sway.roll, pitch: sway.pitch, heave: sway.heave, heel: sway.heel };
    },
    quality,
    fix,
    timed,
    late,
    gpu,
    told,
    dress,
    turn,
    pan,
    nearer,
    /* look at a place on deck, from no further than where it can be seen well */
    look(x, z) {
      aim = { el: Math.max(C.el, 0.35), d: Math.min(C.d, 170), x, z };
    },
    /* the camera as a shift begins */
    home() {
      aim = null;
      Object.assign(C, { az: -2.3, el: 0.4, d: DECK.BOW - 3 });
      C.tgt.set(DECK.BOW / 2 + 3.5, 0, 0);
    },
    get scene() {
      return scene;
    },
    cam(az, el, d, x, z) {
      aim = null;
      Object.assign(C, { az: az * DEG, el: el * DEG, d });
      if (x !== undefined) C.tgt.x = x;
      if (z !== undefined) C.tgt.z = z;
    },
  });
})();
