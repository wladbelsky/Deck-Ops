'use strict';
/* ===== The showroom (models.html): every model on its own, built by the same code as in the game =====
   Drag to turn, the wheel to come nearer, the right button (or Shift) to move the point looked at.
   ?m=fa18e &pose=parked|spread|launch|flight &az= &el= &d= &y= &hour= &gl=webgl2 &off=tank,pilot
   `window.__show` for the tests: { ready, model, set(pose), cam(az, el, d, y) }. */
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
      ready: false,
    };
  let renderer, scene, camera, sun, root, model, groups;

  /* sRGB → linear, as the renderer wants its vertex colours */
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
    const P = model.poses[name] || {};
    for (const k in groups) {
      const { node, part } = groups[k],
        deg = P[kind(k)] || 0;
      node.quaternion.setFromAxisAngle(new THREE.Vector3(...part.axis), deg * DEG);
      node.visible = !S.off.has(kind(k)) && !(name === 'flight' && /gear|bar/i.test(k));
    }
    menu();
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
    const dome = new THREE.Mesh(sky, new THREE.MeshBasicNodeMaterial({ vertexColors: true, side: THREE.BackSide }));
    scene.add(dome);
    try {
      const env = new THREE.Scene();
      env.add(dome.clone());
      scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env).texture;
      scene.environmentIntensity = 1;
    } catch (e) {
      console.warn('no environment map', e);
    }
    scene.add(new THREE.HemisphereLight(0xc7d9ea, 0x3a3d40, scene.environment ? 0.9 : 1.8));
    sun = new THREE.DirectionalLight(0xfff3df, 3.2);
    const hour = num('hour', 10),
      a = ((hour - 12) / 12) * Math.PI,
      h = Math.max(0.15, Math.cos(a) * 0.9);
    sun.position.set(Math.sin(a) * 60 + 45, h * 70, -40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 220 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    /* the deck: dark non-skid, a few painted lines to give the size (they are 10 m apart) */
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardNodeMaterial({ color: 0x33373b, roughness: 0.93, metalness: 0 })
    );
    deck.rotation.x = -Math.PI / 2;
    deck.receiveShadow = true;
    scene.add(deck);
    const line = new THREE.MeshStandardNodeMaterial({ color: 0xb9b7ad, roughness: 0.85 });
    for (const z of [-10, 10]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.3), line);
      l.rotation.x = -Math.PI / 2;
      l.position.set(0, 0.004, z);
      l.receiveShadow = true;
      scene.add(l);
    }
  }
  function show(name) {
    if (root) scene.remove(root);
    S.m = name;
    model = MODELS[name]();
    root = build(model);
    scene.add(root);
    pose(model.poses[S.pose] ? S.pose : Object.keys(model.poses)[0]);
    document.getElementById('i').textContent =
      `${TYPES[name].name} · ${model.tris.toLocaleString('en')} triangles · ` +
      model.lo.map((v, i) => (model.hi[i] - v).toFixed(2)).join(' × ') +
      ' m';
  }
  function menu() {
    const el = document.getElementById('n'),
      b = (k, v, on, text) => `<button data-${k}="${v}" class="${on ? 'on' : ''}">${text}</button>`;
    el.innerHTML =
      '<h4>MODEL</h4>' +
      Object.keys(MODELS)
        .map(k => b('m', k, k === S.m, TYPES[k].name))
        .join('') +
      '<h4>POSE</h4>' +
      Object.keys(model.poses)
        .map(k => b('pose', k, k === S.pose, k))
        .join('') +
      '<h4>SHOW</h4>' +
      ['pilot', 'tank', 'canopy']
        .filter(k => groups[k])
        .map(k => b('part', k, !S.off.has(k), k))
        .join('');
  }
  document.getElementById('n').addEventListener('click', e => {
    const d = e.target.dataset;
    if (d.m) show(d.m);
    else if (d.pose) pose(d.pose);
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
    S.d = clamp(S.d, 2, 200);
    camera.position.set(
      S.tgt.x + S.d * Math.cos(S.el) * Math.cos(S.az),
      Math.max(0.15, S.tgt.y + S.d * Math.sin(S.el)),
      S.tgt.z + S.d * Math.cos(S.el) * Math.sin(S.az)
    );
    camera.lookAt(S.tgt);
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
      S.tgt.y = clamp(S.tgt.y + dy * k * Math.cos(S.el), 0, 8);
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
    const frame = () => {
      look();
      renderer.render(scene, camera);
      S.ready = true;
    };
    if (QS.has('noloop')) frame();
    else renderer.setAnimationLoop(frame);
    window.__show = {
      S,
      get model() {
        return model;
      },
      set: pose,
      frame,
      cam(az, el, d, y) {
        Object.assign(S, { az: az * DEG, el: el * DEG, d });
        if (y !== undefined) S.tgt.y = y;
      },
    };
  });
})();
