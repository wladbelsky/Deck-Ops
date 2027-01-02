'use strict';
/* ===== The showroom (models.html): every model on its own, built by the same code as in the game =====
   Drag to turn, the wheel to come nearer, the right button (or Shift) to move the point looked at.
   ?m=fa18e|fa18e_b|fa18f|ea18g|f35c|e2d|f4b|a6a|ea6a|a4e|e1b|sh3a|ka3b|mh60s|tractor|crew|ordnance|ordnance60|ship|ship60 &pose=parked|spread|launch|flight|…
   &az= &el= &d= &y= &x= &z= (the point looked at) &alone (a port without its ships) &hour= &gl=webgl2 &off=pilot,canopy &tint=red (a shirt's color) &load=strike (what hangs under it)
   &no=315 &squadron=… &ship=… (the words a model shows, by their names; `no` is the side number)
   &skin=cag (another livery of the model: one of those its entry in FILES names, or a picture's address)
   A model is written as formulas (MODELS) or kept as a file made in Blender (FILES, read by GLB). A file says of
   itself what the showroom offers: its poses (degrees by the kind of part or by its whole name; meters for a part
   that slides), what a pose hides, what can be taken off, which materials can be painted anew, the words it
   shows, and the sets of stores for its hard points — the stores themselves are parts of the weapons' file.
   `window.__show` for the tests: { S, model, set(pose), show(name), tint(group, name), arm(set), write(word, text),
   skin(name) → a promise, frame(), scene, cam(az, el, d, y, x, z) };
   `S.shown` is the model that stands there now (a file takes a moment to come).
   The ship stands in the sea, not on the piece of deck: her file says how far below her deck the sea is. */
(() => {
  const QS = new URLSearchParams(location.search),
    num = (k, d) => (QS.has(k) ? Number(QS.get(k)) : d),
    canvas = document.getElementById('c'),
    S = {
      m: QS.get('m') || 'fa18e',
      pose: QS.get('pose') || 'parked',
      az: num('az', -38) * DEG,
      el: num('el', 14) * DEG,
      d: num('d', 30),
      tgt: new THREE.Vector3(0, num('y', 2.2), 0),
      off: new Set((QS.get('off') || '').split(',').filter(Boolean)),
      tint: {},
      load: null,
      skin: null,
      ready: false,
      shown: null,
      /* how far the camera may go, how low it may come and the heights the point looked at keeps to: set anew
         with every model (a ship is not looked at as an aircraft is) */
      lim: { d: 200, floor: 0.15, y0: 0, y1: 8 },
    };
  /* the models that are files */
  const FILES = {
    fa18e_b: {
      name: 'F/A-18E (Blender)',
      url: 'assets/models/fa18e.glb?v=10',
      skins: { cag: 'assets/skins/fa18e_cag.png?v=3' },
    },
    fa18f: { name: 'F/A-18F', url: 'assets/models/fa18f.glb?v=6', skins: { cag: 'assets/skins/fa18f_cag.png?v=3' } },
    ea18g: { name: 'EA-18G', url: 'assets/models/ea18g.glb?v=6', skins: { cag: 'assets/skins/ea18g_cag.png?v=3' } },
    f35c: { name: 'F-35C', url: 'assets/models/f35c.glb?v=5' },
    e2d: { name: 'E-2D', url: 'assets/models/e2d.glb?v=3' },
    /* the wing of the 1960s, and what hung under it */
    f4b: { name: 'F-4B', url: 'assets/models/f4b.glb?v=4' },
    a6a: { name: 'A-6A', url: 'assets/models/a6a.glb?v=8' },
    ea6a: { name: 'EA-6A', url: 'assets/models/ea6a.glb?v=6' },
    a4e: { name: 'A-4E', url: 'assets/models/a4e.glb?v=1' },
    e1b: { name: 'E-1B', url: 'assets/models/e1b.glb?v=1' },
    sh3a: { name: 'SH-3A', url: 'assets/models/sh3a.glb?v=3' },
    ka3b: { name: 'KA-3B', url: 'assets/models/ka3b.glb?v=1' },
    ordnance60: { name: 'Weapons, 1960s', url: 'assets/models/ordnance60.glb?v=5' },
    mh60s: { name: 'MH-60S', url: 'assets/models/mh60s.glb?v=6' },
    tractor: { name: 'Tug', url: 'assets/models/tractor.glb?v=4' },
    crew: { name: 'Deck crew', url: 'assets/models/crew.glb?v=3' },
    ordnance: { name: 'Weapons', url: 'assets/models/ordnance.glb?v=4' },
    ship: { name: 'Ship', url: 'assets/models/ship.glb?v=9' },
    /* the ship of the 1960s: the same scripts make her, from a deck of her own (tools/blender/deck60.json) */
    ship60: { name: 'Ship, 1960s', url: 'assets/models/ship60.glb?v=4' },
    destroyer: { name: 'Destroyer', url: 'assets/models/destroyer.glb?v=6' },
    destroyer_near: { name: 'Destroyer (near)', url: 'assets/models/destroyer_near.glb?v=5' },
    cruiser: { name: 'Cruiser', url: 'assets/models/cruiser.glb?v=3' },
    cruiser_near: { name: 'Cruiser (near)', url: 'assets/models/cruiser_near.glb?v=3' },
    frigate: { name: 'Frigate', url: 'assets/models/frigate.glb?v=2' },
    frigate_near: { name: 'Frigate (near)', url: 'assets/models/frigate_near.glb?v=2' },
    supply: { name: 'Supply ship', url: 'assets/models/supply.glb?v=4' },
    supply_near: { name: 'Supply ship (near)', url: 'assets/models/supply_near.glb?v=4' },
    /* … and of the 1960s: two missile ships, an old gun destroyer in the frigate's place, an oiler */
    destroyer60: { name: 'Missile destroyer, 1960s', url: 'assets/models/destroyer60.glb?v=3' },
    destroyer60_near: { name: 'Missile destroyer, 1960s (near)', url: 'assets/models/destroyer60_near.glb?v=3' },
    cruiser60: { name: 'Missile cruiser, 1960s', url: 'assets/models/cruiser60.glb?v=3' },
    cruiser60_near: { name: 'Missile cruiser, 1960s (near)', url: 'assets/models/cruiser60_near.glb?v=3' },
    frigate60: { name: 'Gun destroyer, 1960s', url: 'assets/models/frigate60.glb?v=3' },
    frigate60_near: { name: 'Gun destroyer, 1960s (near)', url: 'assets/models/frigate60_near.glb?v=3' },
    supply60: { name: 'Oiler, 1960s', url: 'assets/models/supply60.glb?v=3' },
    supply60_near: { name: 'Oiler, 1960s (near)', url: 'assets/models/supply60_near.glb?v=3' },
    /* the port is shown with the ship at its quay and an escort at every berth (`&alone`: without them) */
    port: {
      name: 'Port',
      url: 'assets/models/port.glb?v=3',
      guests: ['ship', 'cruiser_near', 'destroyer_near', 'supply_near', 'frigate_near'],
    },
  };
  /* the weapons' file once more, as the store whose parts are hung under an aircraft: read when first needed */
  /* a file may name stores of its own (its scene's `armory`: the aircraft of the 1960s) */
  const armories = {};
  const stores = g => {
    const k = FILES[g.scene.armory] ? g.scene.armory : 'ordnance';
    return (armories[k] || (armories[k] = GLB.load(FILES[k].url))).then(a => ((g.armory = a), g));
  };
  /* what a model written as formulas does not say of itself */
  const TAKEN_OFF = ['pilot', 'tank', 'canopy'];
  const title = k => (FILES[k] ? FILES[k].name : TYPES[k].name);
  let renderer, scene, camera, sun, root, model, groups, dome, ground, sea, hemi;
  const sunDir = new THREE.Vector3();
  let first = true;

  /* sRGB → linear, as the renderer wants its vertex colors */
  const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const MATS = {};
  function material(kind) {
    if (MATS[kind]) return MATS[kind];
    const std = o => new THREE.MeshStandardNodeMaterial(Object.assign({ vertexColors: true }, o)),
      m =
        kind === 'glass'
          ? new THREE.MeshPhysicalNodeMaterial({
              vertexColors: true,
              transparent: true,
              opacity: 0.38,
              roughness: 0.04,
              metalness: 0,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          : kind === 'gloss'
            ? std({ roughness: 0.32, metalness: 0.05 })
            : kind === 'metal'
              ? std({ roughness: 0.42, metalness: 0.85 })
              : kind === 'rubber'
                ? std({ roughness: 0.92, metalness: 0 })
                : kind === 'dark'
                  ? std({ roughness: 0.8, metalness: 0 })
                  : kind === 'light'
                    ? std({ roughness: 0.4, metalness: 0, emissive: 0x30321c })
                    : std({ roughness: 0.56, metalness: 0.12 });
    return (MATS[kind] = m);
  }

  /* a model from MESH.close → a tree of groups, one a part, turning about its pivot */
  function build(M) {
    const g = new THREE.Group(),
      by = {};
    for (const p of M.parts) {
      const node = new THREE.Group();
      node.name = p.name;
      by[p.name] = { node, part: p };
      for (const q of p.groups) {
        const geo = new THREE.BufferGeometry(),
          pos = new Float32Array(q.pos.length),
          col = new Float32Array(q.col.length);
        for (let i = 0; i < pos.length; i++) {
          pos[i] = q.pos[i] - p.pivot[i % 3];
          col[i] = lin(q.col[i]);
        }
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(q.nrm, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const mesh = new THREE.Mesh(geo, material(q.mat));
        mesh.castShadow = q.mat !== 'glass';
        mesh.receiveShadow = true;
        if (q.mat === 'glass') mesh.renderOrder = 2;
        node.add(mesh);
      }
    }
    for (const k in by) {
      const { node, part } = by[k],
        up = part.parent && by[part.parent];
      (up ? up.node : g).add(node);
      node.position.set(...part.pivot);
      if (up) node.position.sub(new THREE.Vector3(...up.part.pivot));
    }
    groups = by;
    return g;
  }
  const kind = name => name.replace(/[LR]$/, '');
  function pose(name) {
    S.pose = name;
    const P = model.poses[name] || {},
      gone = new Set(model.hidden ? model.hidden[name] || [] : []);
    for (const k in groups) {
      const { node, part } = groups[k],
        v = P[k] !== undefined ? P[k] : P[kind(k)] || 0,
        axis = new THREE.Vector3(...part.axis);
      /* a part turns about its axis, or slides along it */
      if (part.slide) node.position.copy(part.at).addScaledVector(axis, v);
      else node.quaternion.setFromAxisAngle(axis, v * DEG);
      /* a model written as formulas has its wheels up in flight */
      if (!model.hidden && name === 'flight' && /gear|bar/i.test(k)) gone.add(k);
      node.visible = !S.off.has(k) && !S.off.has(kind(k)) && !gone.has(k);
    }
    menu();
  }
  /* a material painted anew: a shirt's color */
  function tint(group, name) {
    const T = model.tints && model.tints[group];
    if (!T || T[name] === undefined || !model.file) return;
    S.tint[group] = name;
    GLB.tint(model.file, group, parseInt(T[name], 16));
    if (groups) menu();
  }

  /* a set of stores on the hard points; a word written anew */
  function arm(name) {
    if (!model.loadouts || !model.loadouts[name]) return;
    S.load = name;
    GLB.arm(model.file, model.file.armory, model.loadouts[name]);
  }
  function write(word, text) {
    return !!model.file && GLB.write(model.file, word, text);
  }
  /* another livery under the same wear and lines: one the model's entry names, a picture's address, or its own */
  function skin(name) {
    const known = (FILES[S.shown] || {}).skins || {};
    if (!model.file) return Promise.resolve(false);
    S.skin = name && name !== 'own' ? name : null;
    return Promise.resolve(GLB.skin(model.file, S.skin ? known[S.skin] || S.skin : null)).then(ok => {
      if (groups) menu();
      if (QS.has('noloop')) frame();
      return ok;
    });
  }

  /* ---- the place it stands in: a piece of deck, the sky, the sun ---- */
  function stage() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, 0.3, 2000);
    const sky = new THREE.SphereGeometry(900, 32, 16),
      c = new Float32Array(sky.attributes.position.count * 3),
      top = new THREE.Color(0x3f6fa6),
      mid = new THREE.Color(0xb9cfe0),
      low = new THREE.Color(0x56626c),
      t = new THREE.Color();
    for (let i = 0; i < c.length / 3; i++) {
      const y = sky.attributes.position.getY(i) / 900;
      if (y >= 0) t.lerpColors(mid, top, Math.min(1, y * 1.6) ** 0.6);
      else t.lerpColors(mid, low, Math.min(1, -y * 6));
      c.set([t.r, t.g, t.b], i * 3);
    }
    sky.setAttribute('color', new THREE.BufferAttribute(c, 3));
    dome = new THREE.Mesh(sky, new THREE.MeshBasicNodeMaterial({ vertexColors: true, side: THREE.BackSide }));
    scene.add(dome);
    try {
      const env = new THREE.Scene();
      env.add(dome.clone());
      scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env).texture;
      scene.environmentIntensity = 1;
    } catch (e) {
      console.warn('no environment map', e);
    }
    hemi = new THREE.HemisphereLight(0xc7d9ea, 0x3a3d40, scene.environment ? 0.9 : 1.8);
    hemi.userData.power = hemi.intensity;
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff3df, 3.2);
    const hour = num('hour', 10),
      a = ((hour - 12) / 12) * Math.PI,
      h = Math.max(0.15, Math.cos(a) * 0.9);
    sun.position.set(Math.sin(a) * 60 + 45, h * 70, -40);
    sunDir.copy(sun.position).normalize();
    scene.add(sun.target);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 220 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    /* the deck: dark non-skid, a few painted lines to give the size (they are 10 m apart) */
    ground = new THREE.Group();
    scene.add(ground);
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardNodeMaterial({ color: 0x33373b, roughness: 0.93, metalness: 0 })
    );
    deck.rotation.x = -Math.PI / 2;
    deck.receiveShadow = true;
    ground.add(deck);
    const line = new THREE.MeshStandardNodeMaterial({ color: 0xb9b7ad, roughness: 0.85 });
    for (const z of [-10, 10]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.3), line);
      l.rotation.x = -Math.PI / 2;
      l.position.set(0, 0.004, z);
      l.receiveShadow = true;
      ground.add(l);
    }
    sea = ocean(top, mid);
    scene.add(sea);
  }
  /* the sea a ship stands in (js/sea.js): she steams through it at 20 knots, so it runs past her with her wash
     along her side and her wake astern; it mirrors this sky and takes this sun. It runs with the clock
     (`frame`), and stands still where the page leaves the clock to the tests. Her waterline is her file's to
     say (`waterline`: `fit` tells the sea); until a ship is shown the sea has a hull of no size */
  function ocean(top, mid) {
    SEA.ship({
      outline: [
        [0, 0.1],
        [1, 0.1],
      ],
      speed: 20 * 0.5144,
    });
    const mesh = SEA.mesh({ sky: { top, mid }, sun: sunDir, light: sun.color });
    mesh.visible = false;
    return mesh;
  }
  /* a model from a file: its nodes are the parts, each keeps the axis it turns about */
  function fromFile(name, g) {
    const by = {};
    for (const k in g.nodes) {
      const E = g.extras[k],
        node = g.nodes[k];
      by[k] = { node, part: { axis: E.axis || [0, 0, 1], slide: !!E.slide, at: node.position.clone() } };
    }
    groups = by;
    const sc = g.scene;
    return {
      poses: sc.poses || { rest: {} },
      hidden: sc.hidden || {},
      show: sc.show || [],
      tints: sc.tints || {},
      words: (g.extras.names && g.extras.names.words) || null,
      loadouts: (sc.hard || []).length && sc.loadouts ? sc.loadouts : null,
      file: g,
      tris: g.tris,
      lo: g.lo,
      hi: g.hi,
    };
  }
  /* the camera stands off by the model's size, unless the address said where; the sun's shadows and the sky
     reach as far as the model does, and a ship has the sea under her in place of the piece of deck */
  function fit() {
    const mid = model.lo.map((v, i) => (v + model.hi[i]) / 2),
      size = Math.max(...model.lo.map((v, i) => model.hi[i] - v)),
      level = model.file ? model.file.scene.sea : undefined,
      big = size > 100;
    S.lim = big
      ? { d: size * 4, floor: (level === undefined ? 0 : level) + 1.5, y0: model.lo[1], y1: model.hi[1], big }
      : { d: 200, floor: 0.15, y0: 0, y1: 8 };
    /* far enough for its length, and for its height when it is a thing that stands */
    /* (the address's own distance is taken here: before the model came the camera's limits were an aircraft's) */
    if (!first || !QS.has('d')) S.d = clamp(Math.max(size * 1.65, model.hi[1] * 3.4), 3, big ? S.lim.d : 80);
    else S.d = clamp(num('d', 30), 3, S.lim.d);
    S.tgt.set(
      first ? num('x', mid[0]) : mid[0],
      !first || !QS.has('y') ? (big ? 0 : model.hi[1] * 0.45) : S.tgt.y,
      first ? num('z', mid[2]) : mid[2]
    );
    first = false;
    /* a ship steams through the sea; a port, and whoever lies in it, stands still in it */
    const W = model.file && model.file.scene.waterline,
      none = [
        [-9000, 0.1],
        [-8999, 0.1],
      ];
    if (W) SEA.ship({ outline: W.outline, stern: W.stern, stem: W.stem, speed: 20 * 0.5144 });
    else if (level !== undefined) SEA.ship({ outline: none, stern: -9000, stem: -8999, speed: 0 });
    /* the water of a harbor is quieter than the open sea */
    SEA.amp = W || level === undefined ? 1 : 0.35;
    ground.visible = level === undefined;
    sea.visible = level !== undefined;
    sea.position.set(mid[0], level || 0, mid[2]);
    /* the sea throws more light back up a ship's side than a dark deck does under an aircraft */
    hemi.groundColor.set(level === undefined ? 0x3a3d40 : 0x6f8ea3);
    hemi.intensity = hemi.userData.power * (level === undefined ? 1 : 1.7);
    dome.scale.setScalar(big ? 7 : 1);
    dome.position.set(mid[0], 0, mid[2]);
    Object.assign(camera, { near: big ? 2 : 0.3, far: big ? 9000 : 2000 });
    camera.updateProjectionMatrix();
    const r = Math.max(16, size * 0.62),
      c = sun.shadow.camera;
    sun.target.position.set(mid[0], 0, mid[2]);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, big ? size * 2 : 115);
    Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: big ? size * 4 : 220 });
    c.updateProjectionMatrix();
    sun.shadow.normalBias = big ? 0.25 : 0.03;
    /* (the renderer sizes the map to this before it draws it: one thrown away by hand was still in use) */
    sun.shadow.mapSize.setScalar(big ? 4096 : 2048);
  }
  function put(name, made, g) {
    if (root) scene.remove(root);
    model = made || fromFile(name, g);
    root = made ? build(made) : g.root;
    scene.add(root);
    S.shown = name;
    S.tint = {};
    S.load = null;
    S.skin = null;
    fit();
    for (const k in model.tints || {}) if (QS.has('tint')) tint(k, QS.get('tint'));
    if (model.loadouts) arm(model.loadouts[QS.get('load')] ? QS.get('load') : Object.keys(model.loadouts)[0]);
    if (QS.has('skin')) skin(QS.get('skin'));
    if (QS.has('no')) write('number', QS.get('no'));
    for (const w in model.words || {}) if (QS.has(w)) write(w, QS.get(w));
    pose(model.poses[S.pose] ? S.pose : Object.keys(model.poses)[0]);
    document.getElementById('i').textContent =
      `${title(name)} · ${model.tris.toLocaleString('en')} triangles · ` +
      model.lo.map((v, i) => (model.hi[i] - v).toFixed(2)).join(' × ') +
      ' m';
    if (QS.has('noloop')) frame();
  }
  /* who lies in a port: the first of its guests is the ship, whose frame the port's is; the others go to its
     berths, one each — a berth says where the stern is, the way the bow looks and the way the water is */
  function guests(name, g) {
    const list = QS.has('alone') ? [] : FILES[name].guests || [],
      berths = Object.keys(g.nodes)
        .filter(k => g.extras[k].point === 'berth')
        .sort();
    return Promise.all(list.map(k => GLB.load(FILES[k].url))).then(all => {
      all.forEach((h, i) => {
        const B = i ? g.extras[berths[i - 1]] : null;
        if (i && !B) return;
        if (B) {
          const at = g.nodes[berths[i - 1]].position,
            half = h.scene.beam / 2;
          h.root.position.set(at.x + B.out[0] * half, g.scene.sea - h.scene.sea, at.z + B.out[1] * half);
          h.root.rotation.y = Math.atan2(-B.head[1], B.head[0]);
        }
        g.root.add(h.root);
      });
      return g;
    });
  }
  function show(name) {
    S.m = name;
    if (!FILES[name]) return put(name, MODELS[name]());
    GLB.load(FILES[name].url)
      .then(g => ((g.scene.hard || []).length ? stores(g) : g))
      .then(g => (FILES[name].guests ? guests(name, g) : g))
      .then(
        g => S.m === name && put(name, null, g),
        e => (document.getElementById('i').textContent = String(e))
      );
  }
  let was;
  function frame(ms) {
    /* the sea runs with the loop's own clock; a frame asked for by hand (the tests) leaves it where it is */
    if (ms !== undefined) {
      if (was !== undefined && sea.visible) SEA.step(Math.min(0.1, (ms - was) / 1000));
      was = ms;
    }
    look();
    renderer.render(scene, camera);
    S.ready = true;
  }
  function menu() {
    const el = document.getElementById('n'),
      skins = (FILES[S.shown] || {}).skins,
      b = (k, v, on, text) => `<button data-${k}="${v}" class="${on ? 'on' : ''}">${text}</button>`;
    el.innerHTML =
      '<h4>MODEL</h4>' +
      Object.keys(MODELS)
        .concat(Object.keys(FILES))
        .map(k => b('m', k, k === S.m, title(k)))
        .join('') +
      '<h4>POSE</h4>' +
      Object.keys(model.poses)
        .map(k => b('pose', k, k === S.pose, k))
        .join('') +
      '<h4>SHOW</h4>' +
      (model.show || TAKEN_OFF)
        .filter(k => groups[k])
        .map(k => b('part', k, !S.off.has(k), k))
        .join('') +
      Object.keys(model.tints || {})
        .map(
          g =>
            `<h4>${g.toUpperCase()}</h4>` +
            Object.keys(model.tints[g])
              .map((k, i) => b('tint', g + ':' + k, S.tint[g] ? S.tint[g] === k : !i, k))
              .join('')
        )
        .join('') +
      (model.loadouts ? '<h4>STORES</h4>' : '') +
      Object.keys(model.loadouts || {})
        .map(k => b('load', k, k === S.load, k))
        .join('') +
      (skins ? '<h4>SKIN</h4>' : '') +
      (skins ? ['own'].concat(Object.keys(skins)) : []).map(k => b('skin', k, k === (S.skin || 'own'), k)).join('') +
      (model.words ? '<h4>WORDS</h4>' : '') +
      Object.keys(model.words || {})
        .map(k => {
          const W = model.words[k];
          return `<input data-word="${k}" title="${k}" maxlength="${W.slots}" value="${W.text.trim()}" />`;
        })
        .join('');
  }
  document.getElementById('n').addEventListener('input', e => {
    const w = e.target.dataset.word;
    if (w) write(w, e.target.value);
  });
  document.getElementById('n').addEventListener('click', e => {
    const d = e.target.dataset;
    if (d.m) show(d.m);
    else if (d.pose) pose(d.pose);
    else if (d.tint) tint(...d.tint.split(':'));
    else if (d.load) {
      arm(d.load);
      menu();
    } else if (d.skin) skin(d.skin);
    else if (d.part) {
      if (S.off.has(d.part)) S.off.delete(d.part);
      else S.off.add(d.part);
      pose(S.pose);
    }
  });

  function look() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || camera.aspect !== w / h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    S.el = clamp(S.el, -0.25, 1.55);
    S.d = clamp(S.d, 2, S.lim.d);
    camera.position.set(
      S.tgt.x + S.d * Math.cos(S.el) * Math.cos(S.az),
      Math.max(S.lim.floor, S.tgt.y + S.d * Math.sin(S.el)),
      S.tgt.z + S.d * Math.cos(S.el) * Math.sin(S.az)
    );
    camera.lookAt(S.tgt);
    /* A great thing seen from afar: the near plane goes out with the eye. Left at 2 m, the depth 1.3 km off was
       told apart only by 5 cm, and faces nearer than that to one another (a deflector in its pit, a word on a
       wall) flickered through each other. Never further than the water under the eye is. */
    if (S.lim.big) {
      const over = camera.position.y - S.lim.floor,
        near = clamp(Math.min((S.d - 150) * 0.05, over * 0.5), 2, 80);
      if (Math.abs(near - camera.near) > 0.01) {
        camera.near = near;
        camera.updateProjectionMatrix();
      }
    }
  }
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.pan) {
      const k = S.d * 0.0012;
      S.tgt.x += (Math.sin(S.az) * dx + Math.cos(S.az) * Math.sin(S.el) * dy) * -k * -1;
      S.tgt.z += (-Math.cos(S.az) * dx + Math.sin(S.az) * Math.sin(S.el) * dy) * -k * -1;
      S.tgt.y = clamp(S.tgt.y + dy * k * Math.cos(S.el), S.lim.y0, S.lim.y1);
    } else {
      S.az += dx * 0.006;
      S.el += dy * 0.005;
    }
  });
  canvas.addEventListener('pointerup', () => (drag = null));
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    S.d *= Math.exp(e.deltaY * 0.001);
  });

  renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: QS.get('gl') === 'webgl2' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.init().then(() => {
    stage();
    show(S.m);
    if (QS.has('noloop')) frame();
    else renderer.setAnimationLoop(frame);
    window.__show = {
      S,
      get model() {
        return model;
      },
      set: pose,
      show,
      tint,
      arm,
      write,
      skin,
      frame,
      get scene() {
        return scene;
      },
      cam(az, el, d, y, x, z) {
        Object.assign(S, { az: az * DEG, el: el * DEG, d });
        if (y !== undefined) S.tgt.y = y;
        if (x !== undefined) S.tgt.x = x;
        if (z !== undefined) S.tgt.z = z;
      },
    };
  });
})();
