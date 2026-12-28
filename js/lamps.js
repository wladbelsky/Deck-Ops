'use strict';
/* The lights of a night shift, for js/deck3d.js: what is lit on the ship, a pool for what moves, and the glow that is
   seen of each. Axes as there: x from the stern to the bow, y up from the flight deck, z to starboard.
   With WebGPU three.js's clustered lighting (`LAMPS.lighting()`, put on the renderer before it draws) sorts them
   into tiles of the screen, so they come and go for nothing. WebGL 2 has no such thing: there the set of lights is
   fixed for the night, a few of them, and the strongest that are asked for win.
   `make(scene, clustered)` once; `night(on)`; every frame `begin(eye)`, any number of `point`, `beam` and `dot`, and
   `end()`. By day nothing is lit and nothing is asked for. */
const LAMPS = (() => {
  /* The floodlights on the island and her mast: from, to (x, y, z), how wide (rad) and how strong. They fall off as
     d^-1.5, and their strengths were worked out together, so that the deck is as evenly lit as eleven lamps on one
     side of it can make it: move one and the others want working out again (a shorter reach for each saved nothing
     on the UHD 770). LIGHT: how light the deck is where they do as they should (the sun by day is 3.2) */
  const LIGHT = 3,
    FLOODS = [
      { at: [153.2, 31, 25.6], to: [290, 0, 0], angle: 0.26, power: 3957 },
      { at: [153.2, 31, 25.6], to: [236, 0, 2], angle: 0.36, power: 961 },
      { at: [153.2, 31, 25.6], to: [200, 0, -10], angle: 0.5, power: 461 },
      { at: [152, 31, 25.6], to: [176, 0, -24], angle: 0.62, power: 564 },
      { at: [151, 31, 25.6], to: [134, 0, -22], angle: 0.62, power: 420 },
      { at: [149.8, 31, 25.6], to: [108, 0, -10], angle: 0.5, power: 545 },
      { at: [149.8, 31, 25.6], to: [72, 0, 0], angle: 0.36, power: 793 },
      { at: [149.8, 31, 25.6], to: [28, 0, 2], angle: 0.27, power: 3258 },
      { at: [161.4, 17, 27], to: [190, 0, 22], angle: 0.8, power: 220 },
      { at: [137.5, 17, 27], to: [108, 0, 22], angle: 0.8, power: 225 },
      { at: [149, 17, 20.5], to: [149, 0, 8], angle: 1.05, power: 84 },
    ];
  const HEX = { flood: 0xffd8a0, edge: 0x3f78ff, line: 0xfff1d0, side: 0xffc56a, stern: 0xff5a2a, green: 0x3cff86 };
  /* how many may move: of points and of beams, with clusters and without; how many glows are seen at once */
  const POOL = { clustered: [48, 14], fixed: [6, 2] },
    DOTS = 700;
  /* the lamps along the deck's edge: m between two, and how far each lights the deck about it */
  const EDGE = { step: 12, reach: 10, power: 9 };
  let scene = null,
    many = false,
    lit = false,
    floods = [],
    edges = [],
    points = [],
    beams = [],
    glow = null,
    mist = null,
    fixed = 0,
    asked = [],
    shone = [];
  const eye = { x: 0, y: 0, z: 0 },
    hue = {};
  const rgb = hex => hue[hex] || (hue[hex] = new THREE.Color(hex));

  /* the lamps that stand still, as they are seen: { x, y, z, r, hex, k } */
  function layout() {
    const out = [],
      o = DECK.outline;
    let left = 4;
    for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) {
      const dx = o[i] - o[j],
        dy = o[i + 1] - o[j + 1],
        len = Math.hypot(dx, dy);
      for (; left < len; left += EDGE.step)
        out.push({
          x: o[j] + (dx * left) / len,
          y: 0.25,
          z: o[j + 1] + (dy * left) / len,
          r: 0.35,
          hex: HEX.edge,
          k: 1.6,
          edge: true,
        });
      left -= len;
    }
    /* the landing area: its middle line, its two sides, and the line that hangs down the stern */
    const LA = DECK.LA,
      nx = -Math.sin(LA.h),
      nz = Math.cos(LA.h);
    for (let x = 4; x < LA.x1; x += 12) {
      out.push({ x, y: 0.12, z: LA.y(x), r: 0.22, hex: HEX.line, k: 1.5 });
      for (const s of [-1, 1])
        out.push({
          x: x + nx * LA.half * s,
          y: 0.12,
          z: LA.y(x) + nz * LA.half * s,
          r: 0.2,
          hex: HEX.side,
          k: 1.1,
        });
    }
    /* (one that would hang over the water beside the deck is not there) */
    const on = out.filter(d => d.edge || GEOM.inside(DECK.outline, d.x, d.z));
    for (let i = 1; i < 7; i++) on.push({ x: -0.6, y: -i * 1.6, z: LA.y(0), r: 0.25, hex: HEX.stern, k: 1.6 });
    /* the lamps that give the light, and the red ones on the mast's head */
    for (const f of FLOODS) on.push({ x: f.at[0], y: f.at[1], z: f.at[2] - 0.2, r: 0.8, hex: HEX.flood, k: 2.2 });
    on.push({ x: 151.5, y: 47.2, z: 27.6, r: 0.5, hex: 0xff2a1a, k: 2 });
    return on;
  }

  /* the glow of every lamp: a square that faces the eye, never smaller than it can be seen from afar */
  function glowMake() {
    const T = THREE.TSL;
    mist = T.uniform(0);
    const g = new THREE.InstancedBufferGeometry(),
      at = new THREE.InstancedBufferAttribute(new Float32Array(DOTS * 4), 4),
      col = new THREE.InstancedBufferAttribute(new Float32Array(DOTS * 3), 3);
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    at.setUsage(THREE.DynamicDrawUsage);
    col.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('lampAt', at);
    g.setAttribute('lampHue', col);
    const m = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      q = T.attribute('lampAt', 'vec4'),
      v = T.cameraViewMatrix.mul(T.vec4(q.xyz, 1)),
      far = v.z.negate(),
      /* (a little nearer to the eye than it is: a lamp in the deck is not cut by the deck) */
      p = v.xyz.mul(T.float(1).sub(T.float(0.6).div(far.max(1.2)))),
      r = q.w.max(far.mul(0.0016)).mul(mist.mul(0.9).add(1)),
      d = T.varying(T.positionGeometry.xy).length().oneMinus().clamp(0, 1);
    m.vertexNode = T.cameraProjectionMatrix.mul(T.vec4(p.add(T.vec3(T.positionGeometry.xy.mul(r), 0)), 1));
    /* a small bright middle in a wide faint ring */
    m.colorNode = T.varying(T.attribute('lampHue', 'vec3'));
    m.opacityNode = d
      .pow(6)
      .mul(1.4)
      .add(d.mul(d).mul(mist.mul(0.3).add(0.22)))
      .min(1);
    m.fog = false;
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    mesh.visible = false;
    scene.add(mesh);
    glow = { mesh, g, at, col, n: 0 };
  }
  function write(x, y, z, r, hex, k) {
    if (glow.n >= DOTS) return;
    const i = glow.n++,
      c = rgb(hex);
    glow.at.array.set([x, y, z, r], i * 4);
    glow.col.array.set([c.r * k, c.g * k, c.b * k], i * 3);
  }

  function make(where, clustered) {
    scene = where;
    many = clustered;
    glowMake();
    for (const f of FLOODS) {
      const l = new THREE.SpotLight(HEX.flood, f.power * LIGHT, 420, f.angle, 1, 1.5);
      l.position.fromArray(f.at);
      l.target.position.fromArray(f.to);
      floods.push(l);
    }
    for (const d of layout()) {
      write(d.x, d.y, d.z, d.r, d.hex, d.k);
      if (!d.edge || !many) continue;
      const l = new THREE.PointLight(d.hex, EDGE.power, EDGE.reach, 2);
      l.position.set(d.x, 0.7, d.z);
      edges.push(l);
    }
    fixed = glow.n;
    const n = many ? POOL.clustered : POOL.fixed;
    for (let i = 0; i < n[0]; i++) points.push(new THREE.PointLight(0xffffff, 0, 10, 2));
    for (let i = 0; i < n[1]; i++) beams.push(new THREE.SpotLight(0xffffff, 0, 10, 0.5, 0.8, 2));
    for (const l of [...floods, ...edges, ...points, ...beams]) {
      l.visible = false;
      scene.add(l);
      if (l.target) scene.add(l.target);
    }
  }
  function night(on) {
    lit = on;
    for (const l of [...floods, ...edges]) l.visible = on;
    /* (without clusters a light that comes or goes would have every material compiled again) */
    for (const l of [...points, ...beams]) {
      l.intensity = 0;
      l.visible = on && !many;
    }
    glow.mesh.visible = on;
  }

  /* rain, 0 … 1: every lamp has a halo in it */
  function haze(k) {
    mist.value = k;
  }

  /* ---- what is asked for in a frame ---- */
  function begin(from) {
    eye.x = from.x;
    eye.y = from.y;
    eye.z = from.z;
    asked.length = shone.length = 0;
    glow.n = fixed;
  }
  /* (how much of it reaches where the eye looks: what is near counts for more) */
  const worth = q => q.power / (3000 + (q.x - eye.x) ** 2 + (q.y - eye.y) ** 2 + (q.z - eye.z) ** 2);
  /* a lamp that shines all round, `reach` m far */
  function point(x, y, z, hex, power, reach) {
    if (lit) asked.push({ x, y, z, hex, power, reach });
  }
  /* one that shines from (x, y, z) at (tx, ty, tz), `angle` rad to each side */
  function beam(x, y, z, tx, ty, tz, hex, power, reach, angle) {
    if (lit) shone.push({ x, y, z, tx, ty, tz, hex, power, reach, angle });
  }
  /* only what is seen of a lamp: its glow, r m across, k times as bright */
  function dot(x, y, z, r, hex, k) {
    if (lit) write(x, y, z, r, hex, k === undefined ? 1.6 : k);
  }
  function deal(pool, want) {
    if (want.length > pool.length) want.sort((a, b) => worth(b) - worth(a));
    pool.forEach((l, i) => {
      const q = want[i];
      l.intensity = q ? q.power : 0;
      if (many) l.visible = !!q;
      if (!q) return;
      l.position.set(q.x, q.y, q.z);
      l.color.copy(rgb(q.hex));
      l.distance = q.reach;
      if (q.angle === undefined) return;
      l.angle = q.angle;
      l.target.position.set(q.tx, q.ty, q.tz);
    });
  }
  function end() {
    if (!lit) return;
    deal(points, asked);
    deal(beams, shone);
    glow.at.needsUpdate = glow.col.needsUpdate = true;
    glow.g.instanceCount = glow.n;
  }

  return {
    HEX,
    make,
    night,
    haze,
    begin,
    point,
    beam,
    dot,
    end,
    /* lights at most, px a tile, slices of the depth, lights a cluster */
    lighting: () => new THREE.ClusteredLighting(192, 32, 24, 32),
    get lit() {
      return lit;
    },
    /* for the tests: how many lights burn and how many glows are seen */
    get count() {
      const on = l => l.visible && l.intensity > 0;
      return {
        lights: [...floods, ...edges, ...points, ...beams].filter(on).length,
        moving: [...points, ...beams].filter(on).length,
        dots: lit ? glow.n : 0,
      };
    },
  };
})();
