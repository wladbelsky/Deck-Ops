'use strict';
/* The port in 3D (stage 7.9), seen behind the menu's pages about it: the quay the ship lies at, her escorts at their berths,
   the hills. The model's frame is the ship's own (x from her stern, the flight deck on y = 0), so she is simply there.
   `HARBOR.draw(on, n, now, dt)` every frame — on: is it seen; n: how many escorts sail with her; `HARBOR.ready`.
   `HARBOR.sink(sea, half)`: another ship lies there — where the water is in her frame, half her breadth.
   Nothing is read before it is wanted (port.glb, 2.2 MB, and a near model of 2 MB for each kind of escort). */
const HARBOR = (() => {
  const PORT = 'assets/models/port.glb?v=3';
  /* m between her side and the quay, for the rafts */
  const GAP = 2.6;
  /* the harbor's water: how high its waves are, of the open sea's */
  const CALM = 0.35;
  /* her lines to the quay: from a point of her side (its share of her length, how high) to a bollard, [x, y, z] */
  const LINES = [
    [12, 60],
    [30, -14],
    [70, 104],
    [250, 214],
    [292, 338],
    [312, 262],
  ].map(([x, to]) => [
    [x / 333, -9],
    [to, -16, 24.2],
  ]);
  let scene = null,
    group = null,
    port = null,
    was = false,
    asked = false,
    way = 0,
    open = 1,
    ropes = null,
    level = null,
    half = 0;
  const near = {};
  /* those at the pier, for each kind of carrier; and now */
  const piers = {};
  let berthed = [];

  function make(where) {
    scene = where;
  }
  function read() {
    asked = true;
    GLB.load(PORT).then(
      g => {
        port = g;
        group = new THREE.Group();
        group.add(g.root);
        for (const k in g.materials) for (const m of g.materials[k]) FLEET.haze(m);
        ropes = new THREE.LineSegments(
          new THREE.BufferGeometry(),
          new THREE.LineBasicNodeMaterial({ color: 0xc9bfa4 })
        );
        group.add(ropes);
        settle();
        scene.add(group);
      },
      e => console.warn('no port', e)
    );
  }
  /* the port is moved to the ship, not she to it: its water to hers, its quay as near to her side as it is to today's */
  function settle() {
    if (!group) return;
    const up = level === null ? 0 : level - port.scene.sea,
      pts = [];
    const near = half ? half + GAP - port.scene.face : 0;
    group.position.set(0, up, near);
    /* (her side is where it is, the quay has moved) */
    for (const [a, b] of LINES)
      for (let i = 0; i < 8; i++)
        for (const u of [i / 8, (i + 1) / 8])
          pts.push(
            lerp(a[0] * DECK.BOW, b[0], u),
            lerp(a[1] - up, b[1], u) - 1.6 * Math.sin(Math.PI * u),
            lerp(half - 0.9 - near, b[2], u)
          );
    ropes.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  }
  function sink(sea, breadth) {
    level = sea;
    half = breadth;
    settle();
  }
  /* who lies at the i-th berth: the i-th that sails with her */
  function moor(i) {
    const [kind, name, no] = FLEET.SHIPS[i],
      url = DECK.era.three.escorts.near[kind],
      at = port.nodes['berth' + (i + 1)];
    if (!at || berthed[i]) return;
    if (!near[url]) {
      near[url] = { g: null };
      GLB.load(url).then(
        g => {
          for (const k in g.materials) for (const m of g.materials[k]) FLEET.haze(m);
          near[url].g = g;
        },
        e => console.warn('no ' + kind, e)
      );
    }
    const file = near[url].g;
    if (!file) return;
    const g = GLB.copy(file, { own: ['names'] }),
      B = port.extras['berth' + (i + 1)],
      half = file.scene.beam / 2,
      level = port.scene.sea - (file.scene.sea || 0);
    GLB.number(g, no);
    GLB.write(g, 'ship', name);
    g.root.position.set(at.position.x + B.out[0] * half, level, at.position.z + B.out[1] * half);
    g.root.rotation.y = Math.atan2(-B.head[1], B.head[0]);
    group.add(g.root);
    berthed[i] = g;
  }
  function draw(on, n, now) {
    if (on && !asked) read();
    const seen = on && !!port;
    if (seen !== was) {
      was = seen;
      if (group) group.visible = seen;
      /* (nobody steams in here) */
      if (seen) way = SEA.hull.speed;
      if (seen) {
        open = SEA.amp;
        SEA.amp = CALM;
      } else SEA.amp = open;
      SEA.ship({ speed: seen ? 0 : way });
    }
    if (!seen) return;
    /* (another scene laid behind it sets the sea anew) */
    if (SEA.amp !== CALM) SEA.amp = CALM;
    const hers = (piers[DECK.era.id] = piers[DECK.era.id] || []);
    if (hers !== berthed) {
      for (const g of berthed) if (g) g.root.visible = false;
      berthed = hers;
    }
    for (let i = 0; i < 4; i++) {
      if (i + 1 <= n) moor(i);
      if (berthed[i]) berthed[i].root.visible = i + 1 <= n;
    }
    /* the cranes swing over the quay and back */
    ['crane1', 'crane2', 'crane3'].forEach((k, i) => {
      if (port.nodes[k]) port.nodes[k].rotation.y = 0.55 * Math.sin(now * 0.06 + i * 2.2);
    });
  }
  return {
    make,
    draw,
    sink,
    get ready() {
      return !!port;
    },
    get seen() {
      return was;
    },
    /* for the tests: how many lie at the pier */
    moored: () => berthed.filter(g => g && g.root.visible).length,
  };
})();
