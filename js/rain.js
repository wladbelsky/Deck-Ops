'use strict';
/* Rain over the deck, for js/deck3d.js. `RAIN.at(wx, t)` is pure: what the weather is at a time of the day, out of
   its squalls — so a clock that has jumped finds the deck as wet as it should be. The rest is drawn: `soak(mats,
   deck)` once for the materials that get wet, `make(scene, noise)` once for the drops, `show(W, …)` every frame.
   Axes as in the scene: x from the stern to the bow, y up from the flight deck, z to starboard. */
const RAIN = (() => {
  /* s: how long a squall's sky takes to close before its rain and to open after it, the rain to come on and to
     stop, the deck to be soaked and to dry */
  const T = { close: 45, open: 70, on: 8, off: 14, soak: 50, dry: 260 };
  /* … and for snow to lie on the deck, and to go again */
  const LIE = { pile: 210, stay: 60, melt: 500 };
  /* the drops: how many streaks, the box about the eye they fall through (m), how fast they fall and how fast they
     are blown aft (m/s; the wind over the deck is the ship's), how long a streak is (s of its way) and how wide (m) */
  const DROPS = { n: 3600, box: [46, 26, 46], fall: 9, aft: 13, long: 0.055, wide: 0.011, a: 0.34 };
  /* how far one sees in the thick of it, m */
  const SEEN = 900,
    /* … of snow */
    WHITE = 600;
  /* the flakes: slower and larger, blown about on their way */
  const FLAKES = { n: 9000, box: [34, 20, 34], fall: 1.7, aft: 6.5, r: 0.026, a: 0.95 };
  const smooth = u => u * u * (3 - 2 * u);
  const ramp = (t, from, to) => smooth(clamp((t - from) / (to - from), 0, 1));

  /* (snow: `wx.snow`; `lie`: how much of it lies on the deck, which stays dry) */
  /* → { fall: how hard it rains, wet: how wet the deck is, gloom: how far the sky has closed }, each 0 … 1 */
  function at(wx, t) {
    const snow = !!(wx && wx.snow);
    let fall = 0,
      wet = 0,
      lie = 0,
      gloom = 0;
    for (const q of (wx && wx.squalls) || []) {
      fall = Math.max(fall, ramp(t, q.from, q.from + T.on) * (1 - ramp(t, q.to - 2, q.to + T.off)));
      gloom = Math.max(gloom, ramp(t, q.from - T.close, q.from + 5) * (1 - ramp(t, q.to, q.to + T.open)));
      if (snow) {
        const piled = ramp(Math.min(t, q.to), q.from, q.from + LIE.pile);
        lie = Math.max(lie, t <= q.to ? piled : piled * (1 - ramp(t, q.to + LIE.stay, q.to + LIE.stay + LIE.melt)));
        continue;
      }
      /* (it is as wet as it had time to become, and dries from that) */
      const soaked = ramp(Math.min(t, q.to), q.from, q.from + T.soak);
      wet = Math.max(wet, t <= q.to ? soaked : soaked * (1 - ramp(t, q.to + 10, q.to + 10 + T.dry)));
    }
    return { fall, wet, gloom, lie, snow };
  }

  let U = null,
    mesh = null,
    flakes = null,
    warm = 0;
  function uniforms() {
    const { uniform } = THREE.TSL;
    return (
      U ||
      (U = {
        wet: uniform(0),
        lie: uniform(0),
        fall: uniform(0),
        time: uniform(0),
        fog: uniform(new THREE.Color(0x000000)),
        thick: uniform(0),
        light: uniform(new THREE.Color(0xffffff)),
        dark: uniform(0),
      })
    );
  }

  /* ---- what gets wet ----
     Everything out in the open is darker and shinier; the deck besides has water lying on it in its low places,
     where it is a mirror that the drops ring (`noise`: a tiling picture that says where they are). What is below the
     deck stays dry, though its materials are the same — but for what is `outside` wherever it is: the hull */
  /* Snow lies on it, too: on the deck in drifts, more of it toward the edges, less where they land, none on the catapults,
     which are warm; on what is `cold` — true: the ship — on all that looks up; on an aircraft ('craft') as much as it has
     caught (`userData.host.frost` of its meshes: one material is shared by all of a type) */
  /* `thin`: the paint of a line, on which only so much of the snow stays: it has to be read. `grain`: the picture the snow on what is
     `cold` lies in patches by */
  function soak(mats, noise, outside, cold, { thin = 1, grain = null } = {}) {
    const S = THREE.TSL,
      u = uniforms(),
      p = S.positionWorld,
      wet = outside ? u.wet : u.wet.mul(S.smoothstep(-3, -1, p.y));
    let pool = null,
      ring = null,
      white = null,
      each = null;
    if (noise) {
      const q = p.xz,
        n = S.texture(noise, q.div(53))
          .r.mul(0.5)
          .add(S.texture(noise, q.div(11.3).add(0.37)).g.mul(0.3))
          .add(S.texture(noise, q.div(2.9).add(0.71)).b.mul(0.2)),
        /* (the more it has rained the more of it stands) */
        lies = S.mix(S.float(0.72), S.float(0.47), wet);
      /* (a soft edge: with a hard one the pools looked like camouflage) */
      pool = S.smoothstep(lies.sub(0.12), lies.add(0.34), n).mul(wet);
      /* the drops' rings: one to a cell of the deck, each at its own time and place, seen only from near */
      const cell = q.div(0.42),
        id = cell.floor(),
        h = S.vec3(
          S.fract(S.sin(id.dot(S.vec2(12.9898, 78.233))).mul(43758.5453)),
          S.fract(S.sin(id.dot(S.vec2(39.346, 11.135))).mul(24634.6345)),
          S.fract(S.sin(id.dot(S.vec2(73.156, 52.235))).mul(17654.2831))
        ),
        age = S.fract(u.time.mul(1.7).add(h.x)),
        off = cell.fract().sub(0.5).sub(h.yz.sub(0.5).mul(0.5)),
        d = off.length().max(0.001),
        wave = S.sin(d.sub(age.mul(0.42)).mul(46).clamp(-3.1416, 3.1416)),
        near = S.smoothstep(42, 8, S.positionView.z.negate()),
        k = wave.mul(age.oneMinus()).mul(u.fall).mul(near).mul(pool.mul(0.75).add(0.1)).mul(0.5);
      ring = off.div(d).mul(k);
      /* (how far it is to the nearest catapult's track, and to the landing area's middle line) */
      const path = (x, y, ex, ey) => {
        const a = S.vec2(x, y),
          b = S.vec2(ex - x, ey - y),
          h = q.sub(a).dot(b).div(b.dot(b)).clamp(0, 1);
        return q.sub(a).sub(b.mul(h)).length();
      };
      const warm = Object.values(DECK.cats)
          .map(c => path(c.x, c.y, c.ex, c.ey))
          .reduce((a, b) => a.min(b)),
        LA = DECK.LA,
        mid = path(0, LA.y(0), LA.x1, LA.y(LA.x1)),
        side = S.smoothstep(18, 34, p.z.abs()).mul(0.22),
        edge = S.mix(S.float(1.05), S.float(0.5), u.lie).sub(side);
      const ragged = n.add(
        S.texture(noise, q.div(S.vec2(5.3, 3.7)).add(0.19))
          .r.sub(0.5)
          .mul(0.13)
      );
      white = S.smoothstep(edge.sub(0.16), edge.add(0.1), ragged)
        .mul(S.smoothstep(1.2, 4.5, warm))
        .mul(S.mix(S.float(0.35), S.float(1), S.smoothstep(2, 11, mid)))
        .mul(u.lie.mul(1.8).min(1))
        .mul(0.8 * thin);
    } else if (cold) {
      /* In patches that grow together, on what faces up, never quite whole: an aircraft that turned white altogether looked painted (the
         user). They keep to the aircraft as it rolls: the picture lies in the part's own frame */
      const craft = cold === 'craft',
        up = craft ? S.smoothstep(0.6, 0.95, S.normalWorld.y) : S.smoothstep(0.35, 0.85, S.normalWorld.y),
        q = craft ? S.positionGeometry.xz : p.xz,
        n = grain
          ? S.texture(grain, q.div(7.3))
              .r.mul(0.56)
              .add(S.texture(grain, q.div(2.6).add(0.31)).g.mul(0.34))
              .add(S.texture(grain, q.div(0.83).add(0.67)).b.mul(0.1))
          : null,
        patch = much => {
          if (!n) return much;
          const edge = S.mix(S.float(1), S.float(craft ? 0.36 : 0.22), much);
          return S.smoothstep(edge.sub(0.17), edge.add(0.2), n).mul(much.mul(3).min(1));
        },
        lies = much =>
          up
            .mul(patch(much))
            .mul(S.smoothstep(-3, -1, p.y))
            .mul(0.86),
        much =
          cold === 'craft'
            ? S.uniform(0).onObjectUpdate(({ object }) => {
                const h = object.userData.host;
                return h && h.frost ? h.frost : 0;
              })
            : u.lie;
      white = lies(much);
      if (cold === 'craft') each = lies;
    }
    for (const m of mats) {
      if (m.transparent || m.userData.soaked) continue;
      m.userData.soaked = true;
      const base = m.colorNode || S.materialColor,
        /* (a model whose plain parts are one says at every corner whether it gets wet, and of many drawn at once each has its own snow: js/herd.js) */
        its = m.userData.wets,
        own = m.roughnessNode || S.materialRoughness,
        damp = its ? wet.mul(its) : wet,
        snow = each && m.userData.frost ? each(m.userData.frost) : white,
        lying = snow && its ? snow.mul(its) : snow,
        /* (what is rough drinks it and goes dark; what shines already hardly changes) */
        drinks = S.smoothstep(0.35, 0.85, own);
      let dark = damp.mul(drinks).mul(0.42),
        rough = S.mix(own, own.mul(0.36).add(0.03), damp);
      if (pool) {
        dark = dark.add(pool.mul(0.16));
        rough = S.mix(rough, S.float(0.24), pool);
        const flat = S.mix(S.materialNormal, S.normalView, pool.mul(0.96)),
          lean = S.cameraViewMatrix.mul(S.vec4(ring.x, 0, ring.y, 0)).xyz;
        m.normalNode = flat.add(lean).normalize();
      }
      let color = S.vec4(base).rgb.mul(dark.oneMinus());
      if (noise) color = color.mul(u.dark.mul(damp).mul(0.5).oneMinus());
      if (lying) {
        color = S.mix(color, cold === 'craft' ? S.vec3(0.88, 0.92, 0.96) : S.vec3(0.7, 0.75, 0.8), lying);
        rough = S.mix(rough, S.float(0.92), lying);
      }
      m.colorNode = S.vec4(color, 1);
      /* (under the floodlights a wet deck was a white hole) */
      m.roughnessNode = noise ? S.mix(rough, own.mul(0.85).max(0.68), u.dark.mul(damp)) : rough;
      m.needsUpdate = true;
    }
  }

  /* ---- the drops: streaks in a box about the eye, moved in the shader; and the veil that hides what is far ---- */
  function make(scene) {
    const S = THREE.TSL,
      u = uniforms(),
      D = DROPS,
      g = new THREE.InstancedBufferGeometry(),
      seed = new Float32Array(D.n * 4),
      o = { rs: 20261228 };
    for (let i = 0; i < seed.length; i++) seed[i] = chance(o);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('drop', new THREE.InstancedBufferAttribute(seed, 4));
    g.instanceCount = D.n;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      box = S.vec3(...D.box),
      s = S.attribute('drop', 'vec4'),
      /* (no two fall quite alike) */
      v = S.vec3(-D.aft, -D.fall, 0.6).mul(s.w.mul(0.3).add(0.85)),
      /* the box goes with the eye and the drops do not: each is where it falls, taken back into the box */
      at = s.xyz.mul(box).add(v.mul(u.time)).sub(S.cameraPosition),
      p = at.sub(at.div(box).floor().mul(box)).sub(box.mul(0.5)),
      far = p.length(),
      along = v.mul(D.long),
      side = along.cross(p).normalize(),
      e = S.positionGeometry,
      /* (never thinner than can be seen) */
      w = far.mul(0.0007).max(D.wide),
      world = S.cameraPosition.add(p).add(along.mul(e.y)).add(side.mul(e.x).mul(w)),
      edge = S.varying(S.smoothstep(D.box[0] * 0.5, D.box[0] * 0.32, far).mul(S.smoothstep(0.8, 2.5, far))),
      a = S.varying(e.x),
      b = S.varying(e.y),
      deck = S.varying(world.y);
    m.vertexNode = S.cameraProjectionMatrix.mul(S.cameraViewMatrix).mul(S.vec4(world, 1));
    m.colorNode = u.light;
    m.opacityNode = a.abs().oneMinus().mul(b.mul(b.oneMinus()).mul(4)).mul(edge).mul(u.fall).mul(D.a);
    /* (none falls below the sea's level, and none into the deck: the depth sees to that) */
    m.maskNode = deck.greaterThan(-19);
    m.fog = false;
    mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    mesh.visible = false;
    scene.add(mesh);
    scene.add((flakes = snowMake()));
    const d = S.positionView.length().mul(u.thick);
    scene.fogNode = S.fog(u.fog, d.mul(d).negate().exp().oneMinus());
  }

  /* W: what `at` says; veil: the color of what is too far to be seen; light: of the drops; time: s, only for the
     drops and the rings */
  /* the flakes: as the drops, in a box about the eye, but each a soft round that faces the eye and sways as it falls */
  function snowMake() {
    const S = THREE.TSL,
      u = uniforms(),
      D = FLAKES,
      g = new THREE.InstancedBufferGeometry(),
      seed = new Float32Array(D.n * 4),
      o = { rs: 20261229 };
    for (let i = 0; i < seed.length; i++) seed[i] = chance(o);
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('drop', new THREE.InstancedBufferAttribute(seed, 4));
    g.instanceCount = D.n;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      box = S.vec3(...D.box),
      s = S.attribute('drop', 'vec4'),
      v = S.vec3(-D.aft, -D.fall, 0.5).mul(s.w.mul(0.5).add(0.75)),
      at = s.xyz.mul(box).add(v.mul(u.time)).sub(S.cameraPosition),
      sway = S.vec3(
        S.sin(u.time.mul(s.w.add(0.9)).add(s.x.mul(60))),
        S.sin(u.time.mul(s.x.add(0.7)).add(s.y.mul(60))).mul(0.4),
        S.sin(u.time.mul(s.y.add(0.8)).add(s.z.mul(60)))
      ).mul(0.45),
      p = at.sub(at.div(box).floor().mul(box)).sub(box.mul(0.5)).add(sway),
      far = p.length(),
      right = p.cross(S.vec3(0, 1, 0)).normalize(),
      over = right.cross(p).normalize(),
      e = S.positionGeometry,
      r = far.mul(0.0021).max(s.w.mul(0.7).add(0.65).mul(D.r)),
      world = S.cameraPosition.add(p).add(right.mul(e.x).mul(r)).add(over.mul(e.y).mul(r)),
      edge = S.varying(S.smoothstep(D.box[0] * 0.5, D.box[0] * 0.3, far).mul(S.smoothstep(0.7, 2, far))),
      c = S.varying(e.xy),
      deck = S.varying(world.y);
    m.vertexNode = S.cameraProjectionMatrix.mul(S.cameraViewMatrix).mul(S.vec4(world, 1));
    m.colorNode = u.light;
    m.opacityNode = c.length().oneMinus().clamp(0, 1).pow(0.7).mul(edge).mul(u.fall).mul(D.a);
    m.maskNode = deck.greaterThan(-19);
    m.fog = false;
    const f = new THREE.Mesh(g, m);
    f.frustumCulled = false;
    f.renderOrder = 6;
    f.visible = false;
    return f;
  }
  /* how far one sees in it, m */
  const seen = W => (W.snow ? WHITE : SEEN);
  function show(W, veil, light, time, night) {
    U.dark.value = night ? 1 : 0;
    U.wet.value = W.wet;
    U.fall.value = W.fall;
    U.time.value = time % 3600;
    U.fog.value.copy(veil);
    U.light.value.copy(light);
    U.thick.value = Math.sqrt(W.fall) / seen(W);
    U.lie.value = W.lie;
    /* (drawn a few times at the start with nothing to be seen of it: its shader is made then, not when the rain comes) */
    const first = warm++ < 3;
    mesh.visible = (W.fall > 0.01 && !W.snow) || first;
    flakes.visible = (W.fall > 0.01 && W.snow) || first;
  }
  /* how many of the drops are drawn, 0 … 1 (a slower computer) */
  function share(k) {
    if (mesh) mesh.geometry.instanceCount = Math.round(DROPS.n * k);
    if (flakes) flakes.geometry.instanceCount = Math.round(FLAKES.n * k);
  }
  return {
    T,
    LIE,
    SEEN,
    seen,
    at,
    soak,
    make,
    show,
    share,
    /* for the tests: is it flakes or drops that are drawn */
    get now() {
      return flakes && flakes.visible ? 'snow' : mesh && mesh.visible ? 'rain' : '';
    },
  };
})();
