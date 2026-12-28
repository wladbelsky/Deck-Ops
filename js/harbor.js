'use strict';
/* The port in 3D (stage 7.9), seen behind the menu's pages about it: the quay the ship lies at, her escorts at their berths,
   the hills. The model's frame is the ship's own (x from her stern, the flight deck on y = 0), so she is simply there.
   `HARBOR.draw(on, n, now, dt)` every frame — on: is it seen; n: how many escorts sail with her; `HARBOR.ready`.
   Nothing is read before it is wanted (port.glb, 2.2 MB, and a near model of 2 MB for each kind of escort). */
const HARBOR = (() => {
  const PORT = 'assets/models/port.glb?v=3',
    NEAR = {
      destroyer: 'assets/models/destroyer_near.glb?v=1',
      cruiser: 'assets/models/cruiser_near.glb?v=1',
      frigate: 'assets/models/frigate_near.glb?v=1',
      supply: 'assets/models/supply_near.glb?v=1',
    };
  /* the harbor's water: how high its waves are, of the open sea's */
  const CALM = 0.35;
  /* her lines to the quay: from a point of her side to a bollard, [x, y, z] each */
  const LINES = [
    [12, 60],
    [30, -14],
    [70, 104],
    [250, 214],
    [292, 338],
    [312, 262],
  ].map(([x, to]) => [
    [x, -9, 19.5],
    [to, -16, 24.2],
  ]);
  let scene = null,
    group = null,
    port = null,
    was = false,
    asked = false,
    way = 0,
    open = 1;
  const near = {},
    berthed = [];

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
        const pts = [];
        for (const [a, b] of LINES)
          for (let i = 0; i < 8; i++)
            for (const u of [i / 8, (i + 1) / 8])
              pts.push(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 1.6 * Math.sin(Math.PI * u), lerp(a[2], b[2], u));
        const lines = new THREE.BufferGeometry();
        lines.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        group.add(new THREE.LineSegments(lines, new THREE.LineBasicNodeMaterial({ color: 0xc9bfa4 })));
        scene.add(group);
      },
      e => console.warn('no port', e)
    );
  }
  /* who lies at the i-th berth: the i-th that sails with her */
  function moor(i) {
    const [kind, name, no] = FLEET.SHIPS[i],
      at = port.nodes['berth' + (i + 1)];
    if (!at || berthed[i]) return;
    if (!near[kind]) {
      near[kind] = { g: null };
      GLB.load(NEAR[kind]).then(
        g => {
          for (const k in g.materials) for (const m of g.materials[k]) FLEET.haze(m);
          near[kind].g = g;
        },
        e => console.warn('no ' + kind, e)
      );
    }
    const file = near[kind].g;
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
    for (let i = 0; i < 4; i++) {
      if (i < n) moor(i);
      if (berthed[i]) berthed[i].root.visible = i < n;
    }
    /* the cranes swing over the quay and back */
    ['crane1', 'crane2', 'crane3'].forEach((k, i) => {
      if (port.nodes[k]) port.nodes[k].rotation.y = 0.55 * Math.sin(now * 0.06 + i * 2.2);
    });
  }
  return {
    make,
    draw,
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
