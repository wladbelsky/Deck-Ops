'use strict';
/* The player's colors on the models (stage 9.5.3; js/home.js says which there are). A model's livery is a picture of flat
   colors: here it is painted anew on a canvas and put back under the model's own wear (`GLB.skin`).
   `PAINT.wear(T, planes, H)`: T — the files read by js/deck3d.js, planes — the aircraft there are, H — the ship. What has
   not changed is not painted again. → a promise */
const PAINT = (() => {
  /* Where things are on a type's picture and on its body, in meters: s aft of the nose, y up from the deck (the scripts in
     tools/blender say the same). half: the nose is so far ahead of the model's middle; k: pixels a meter along and up;
     row, top: the row where the side view begins and the height there; fin: the fins and all that is behind them at
     that height; band: the stripe across them; old: the marks the file has, to be painted over; code: the middle of the
     two letters, how high they are; emblem: the crest's middle and how wide it is; low: the row where the view from below
     begins; turn: the height where the back turns into the side; waist: where the lower color of a two-tone one begins */
  const lead = (s0, y0, k) => y => s0 + (y - y0) * k;
  /* (the edges of each fin, as the models have them since they were made to drawings: a station at a height) */
  const hornet = [lead(12.6, 2.47, 0.946), lead(15.75, 2.47, 0.27)],
    f35 = [lead(11.48, 2.02, 0.885), lead(14.01, 2.07, 0.483)],
    e2d = [y => 15.62 + (y > 3.55 ? 0.394 * (y - 3.55) : 0.359 * (3.55 - y)), () => 17.65],
    heli = [
      lead(12.55, 1.58, 1.03),
      y => (y < 2.1 ? 14.42 + (y - 1.63) * 0.75 : y < 2.5 ? 14.8 : 14.8 + (y - 2.5) * 0.77),
    ];
  /* what lies between them from one height to another, as [station, height] points */
  const quad = ([le, te], y0, y1) => {
    const out = [],
      n = 6;
    for (let i = 0; i <= n; i++) out.push([le(lerp(y0, y1, i / n)), lerp(y0, y1, i / n)]);
    for (let i = n; i >= 0; i--) out.push([te(lerp(y0, y1, i / n)), lerp(y0, y1, i / n)]);
    return out;
  };
  const HORNET = {
    half: 9.15,
    k: [110, 104],
    row: 1520,
    top: 5,
    fin: quad(hornet, 2.95, 4.95),
    band: quad(hornet, 4.48, 4.7),
    old: [14.2, 3.22, 15.3, 4.08],
    code: [14.35, 3.25, 0.62],
    emblem: [14.7, 3.9, 0.62],
    spine: true,
    low: 760,
    turn: 2.6,
    waist: 1.88,
  };
  const FIN = {
    fa18e: HORNET,
    fa18f: HORNET,
    ea18g: HORNET,
    f35c: {
      half: 7.85,
      k: [110, 104],
      row: 1520,
      top: 5,
      fin: quad(f35, 2.5, 4.55),
      band: quad(f35, 4.12, 4.3),
      old: [12.95, 3.42, 14.05, 3.96],
      code: [14.08, 3.5, 0.46],
      emblem: [13.36, 3.5, 0.58],
      low: 760,
      turn: 2.4,
      waist: 1.7,
    },
    e2d: {
      half: 8.8,
      k: [110, 91],
      row: 1520,
      top: 5.8,
      fin: quad(e2d, 1.4, 4.95),
      band: quad(e2d, 4.5, 4.72),
      old: [16.1, 3.72, 17.25, 4.32],
      code: [17.08, 4.0, 0.46],
      emblem: [16.4, 4.0, 0.58],
      low: 1370,
      turn: 2.9,
      waist: 1.9,
    },
    mh60s: {
      half: 4.66,
      k: [130, 130],
      row: 620,
      top: 4.45,
      fin: quad(heli, 1.75, 3.75),
      band: quad(heli, 3.1, 3.3),
      old: [13.6, 2.1, 14.65, 2.66],
      code: [14.1, 2.28, 0.48],
      emblem: [14.42, 2.8, 0.46],
      low: 310,
      turn: 2.4,
      waist: 1.2,
    },
  };
  const FILE = { mh60s: 'mh60' };
  /* how light the gray is that a color takes the place of: what is lighter or darker than that stays so */
  const GRAY = { paint: 0.45, hull: 0, island: 0 };
  const done = {},
    pixels = {},
    made = {};
  const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
  function read(img) {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    return x.getImageData(0, 0, c.width, c.height);
  }
  const parts = hex => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];

  /* → a canvas: `base` with its grays in the color `tone` (null: left as they are) */
  function tinted(base, tone, gray) {
    const cv = document.createElement('canvas'),
      x = cv.getContext('2d', { willReadFrequently: true });
    cv.width = base.width;
    cv.height = base.height;
    if (tone === null) {
      x.putImageData(base, 0, 0);
      return cv;
    }
    const out = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height),
      D = out.data,
      B = base.data,
      c = parts(tone);
    let mean = gray;
    if (!mean) {
      let n = 0;
      for (let i = 0; i < B.length; i += 4096) {
        mean += lum(B[i], B[i + 1], B[i + 2]);
        n++;
      }
      mean /= n;
    }
    for (let i = 0; i < B.length; i += 4) {
      const r = B[i],
        g = B[i + 1],
        b = B[i + 2];
      /* (rust, and the red warnings, stay what they are) */
      if (Math.max(r, g, b) - Math.min(r, g, b) > 60) continue;
      const k = lum(r, g, b) / mean;
      D[i] = c[0] * k;
      D[i + 1] = c[1] * k;
      D[i + 2] = c[2] * k;
    }
    x.putImageData(out, 0, 0);
    return cv;
  }
  function textured(cv) {
    const tex = new THREE.CanvasTexture(cv);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }
  const css = hex => '#' + hex.toString(16).padStart(6, '0');
  /* a second color over the first, where the pattern has it: `cv` is painted on */
  function over(cv, second, where) {
    const x = second.getContext('2d');
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(where, 0, 0);
    cv.getContext('2d').drawImage(second, 0, 0);
    return cv;
  }
  /* the three views of an aircraft's picture, as a pattern sees them (js/camo.js) */
  const views = (F, w, h) => [
    { x: 0, y: 0, w, h: F.low, k: [F.k[0], F.k[0]], s: 0, u: 0 },
    { x: 0, y: F.low, w, h: F.row - F.low, k: [F.k[0], F.k[0]], s: 0, u: 0, low: 0 },
    /* (down the side it goes on from where the back ends, a meter out) */
    { x: 0, y: F.row, w, h: h - F.row, k: F.k, s: 0, u: 1 + F.turn - F.top, low: 1 + F.turn - F.waist },
  ];
  /* the ship's sides, 12 px a meter in a picture 4096 wide: starboard, port, and the two ends; the island's four walls, 20
     in one 2048 wide (tools/blender/ship_paint.py) */
  const HULL = { size: 13, wide: 4096, low: 10 },
    ISLE = { size: 5, wide: 2048 };
  const sides = {
    hull: k => [
      { x: 0, y: 0, w: 4096 * k, h: 384 * k, k: [12 * k, 12 * k], s: 0, u: 0, low: HULL.low },
      { x: 0, y: 384 * k, w: 4096 * k, h: 384 * k, k: [12 * k, 12 * k], s: 5, u: 9, low: HULL.low + 9 },
      { x: 0, y: 768 * k, w: 1600 * k, h: 256 * k, k: [8 * k, 8 * k], s: 60, u: 0, low: HULL.low },
    ],
    island: k =>
      [0, 520, 1040, 1360].map((x, i) => ({
        x: x * k,
        y: 0,
        w: (i < 2 ? 520 : 320) * k,
        h: 440 * k,
        k: [20 * k, 20 * k],
        s: i * 24,
        u: i * 4,
      })),
  };
  /* an aircraft's livery: its paint, its camouflage, its fins, the stripe → { cv, ink }: `ink` — what is written on the
     fins with, light on dark and dark on light unless it is the stripe's color */
  function livery(type, base, q) {
    const F = FIN[type],
      cv = tinted(base, hexOf('paint', q.paint), GRAY.paint),
      camo = q.camo && q.camo !== 'none' ? HOME.colors('camo')[q.camo] : null,
      x = cv.getContext('2d', { willReadFrequently: true }),
      at = (s, y) => [s * F.k[0], F.row + (F.top - y) * F.k[1]],
      area = list => {
        x.beginPath();
        for (const p of list) x.lineTo(...at(...p));
        x.closePath();
        x.fill();
      },
      tail = hexOf('tail', q.tail);
    if (camo)
      over(
        cv,
        /* (seen from below everything is lighter: there the second color is to be what it says) */
        tinted(base, camo.only || hexOf('paint', q.second), q.camo === 'two' ? 0.56 : GRAY.paint),
        CAMO.mask(q.camo, cv.width, cv.height, views(F, cv.width, cv.height))
      );
    /* what the letters stand on, taken together */
    const p = mean(x, at(F.old[0], F.old[3]), at(F.old[2], F.old[1])),
      dark = tail === null ? lum(p[0], p[1], p[2]) < 0.36 : lum(...parts(tail)) < 0.36,
      ink =
        tail === null
          ? dark
            ? 0xb4bcc1
            : 0x2f343a
          : hexOf('stripe', q.stripe) === null
            ? dark
              ? 0x8a949b
              : 0x4c555d
            : hexOf('stripe', q.stripe);
    if (tail !== null) {
      x.fillStyle = css(tail);
      area(F.fin);
      if (F.spine) {
        x.beginPath();
        for (const [s, z] of [
          [5.9, 0],
          [6.4, 0.3],
          [14.2, 0.3],
          [14.6, 0],
        ])
          x.lineTo(s * F.k[0], z * F.k[0]);
        x.closePath();
        x.fill();
      }
      x.fillStyle = css(ink);
      area(F.band);
    }
    return { cv, ink };
  }

  /* ---- the two letters and the crest on the fins ----
     Both sides of a model share its picture, so what reads has a plate of its own on either side: a small grid laid on
     the fin's outer face, point by point, by a ray from the side. One shape for a type, one material */
  const codes = {};
  function plate(type, g, [s, y, h], w, N, M) {
    const F = FIN[type],
      pos = [],
      uv = [],
      ix = [],
      ray = new THREE.Raycaster(),
      from = new THREE.Vector3(),
      dir = new THREE.Vector3(),
      skin = [];
    g.root.updateMatrixWorld(true);
    g.root.traverse(o => {
      if (!o.isMesh) return;
      for (let q = o; q; q = q.parent) if (q === g.nodes.names || q === g.nodes.tailRotor) return;
      skin.push(o);
    });
    for (const side of [1, -1]) {
      const row = [],
        base = pos.length / 3;
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const px = F.half - s + w * (i / N - 0.5),
            py = y + h * (j / M - 0.5);
          from.set(px, py, side * 12);
          dir.set(0, 0, -side);
          ray.set(from, dir);
          const q = ray.intersectObjects(skin, false)[0];
          row.push([px, py, q ? q.point.z : null]);
          /* (it reads from the bow to the stern on neither side: from the reader's left) */
          uv.push(side > 0 ? i / N : 1 - i / N, j / M);
        }
      const seen = row.filter(p => p[2] !== null);
      if (!seen.length) return null;
      const mean = seen.reduce((n, p) => n + p[2], 0) / seen.length;
      for (const p of row) pos.push(p[0], p[1], (p[2] === null ? mean : p[2]) + side * 0.014);
      for (let j = 0; j < M; j++)
        for (let i = 0; i < N; i++) {
          const a = base + j * (N + 1) + i,
            b = a + 1,
            c = a + N + 1,
            d = c + 1;
          ix.push(...(side > 0 ? [a, b, d, a, d, c] : [a, d, b, a, c, d]));
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    return geo;
  }
  /* the letters, white: the material gives them their color */
  const slate = { cv: null, tex: null, text: '' };
  function letters(text) {
    if (!slate.cv) {
      slate.cv = document.createElement('canvas');
      slate.cv.width = 384;
      slate.cv.height = 256;
      slate.tex = new THREE.CanvasTexture(slate.cv);
      slate.tex.anisotropy = 8;
    }
    if (slate.text === text) return slate.tex;
    slate.text = text;
    const x = slate.cv.getContext('2d');
    x.clearRect(0, 0, 384, 256);
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.font = 'bold 300px Bahnschrift, "DIN Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';
    [...text].forEach((c, i) => {
      x.save();
      x.translate(98 + i * 188, 236);
      /* (every letter as wide as the next, whatever the font) */
      x.scale(Math.min(1, 168 / x.measureText(c).width), 1);
      x.fillText(c, 0, 0);
      x.restore();
    });
    slate.tex.needsUpdate = true;
    return slate.tex;
  }
  function coded(type, g, ink, special) {
    const key = special ? type + '!' : type;
    let q = codes[key];
    if (!q) {
      const { texture, uniform } = THREE.TSL,
        [s, y, h] = FIN[type].code,
        geo = codes[type] ? codes[type].geo : plate(type, g, [s, y, h], h * 1.5, 6, 3);
      if (!geo) return;
      const m = new THREE.MeshStandardNodeMaterial({
        transparent: true,
        roughness: 0.6,
        metalness: 0,
        depthWrite: false,
      });
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = -2;
      const color = uniform(new THREE.Color());
      m.colorNode = color;
      m.opacityNode = texture(slate.tex).a.mul(0.94);
      q = codes[key] = { geo, m, color };
    }
    q.color.value.setHex(ink);
  }

  /* the squadron's crest (js/crests.js): a shape for each type, and a picture for each number of stars that is worn */
  const crests = {};
  function crest(type, g, q) {
    let c = crests[type];
    const key = [q.emblem, q.name, q.tail, q.stripe].join('|');
    if (c && c.key === key) return;
    if (!c) {
      const at = FIN[type].emblem,
        geo = plate(type, g, at, at[2], 6, 6);
      if (!geo) return;
      c = crests[type] = { geo, by: [] };
    }
    c.key = key;
    c.q = { ...q };
    for (const n in c.by) stitch(c, n);
  }
  function stitch(c, n) {
    const { m, tex, cv } = c.by[n],
      x = cv.getContext('2d');
    m.visible = c.q.emblem !== 'none';
    if (!m.visible) return;
    x.clearRect(0, 0, 512, 512);
    CREST.draw(x, c.q.emblem, c.q.name, CREST.of(c.q), 512, +n);
    tex.needsUpdate = true;
  }
  /* → the material of a crest with n stars */
  function worn(c, n) {
    if (c.by[n]) return c.by[n].m;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const m = new THREE.MeshStandardNodeMaterial({
      map: tex,
      transparent: true,
      roughness: 0.6,
      metalness: 0,
      depthWrite: false,
    });
    m.polygonOffset = true;
    m.polygonOffsetFactor = m.polygonOffsetUnits = -2;
    c.by[n] = { m, tex, cv };
    stitch(c, n);
    return m;
  }

  const hexOf = (part, id) => {
    const c = HOME.colors(part)[id];
    return c ? c.hex : null;
  };
  function put(g, tex, name, key) {
    GLB.skin(g, tex, name);
    if (made[key]) made[key].dispose();
    made[key] = tex;
  }
  /* the color of a piece of a picture, on the whole */
  function mean(x, a, b) {
    const D = x.getImageData(Math.round(a[0]), Math.round(a[1]), Math.round(b[0] - a[0]), Math.round(b[1] - a[1])).data,
      c = [0, 0, 0];
    for (let i = 0; i < D.length; i += 28) for (let k = 0; k < 3; k++) c[k] += D[i + k];
    return c.map(v => (v * 28) / D.length);
  }
  /* an aircraft's own picture without the marks the file has on its fins: painted over with what is beside them */
  function bare(type, base) {
    if (!base) return null;
    const F = FIN[type],
      [s0, y0, s1, y1] = F.old,
      px = (s, y) => [Math.round(s * F.k[0]), Math.round(F.row + (F.top - y) * F.k[1])],
      D = base.data,
      W = base.width,
      [ox, oy] = px(s0 - 0.08, y0 + 0.1),
      o = (oy * W + ox) * 4,
      [ax, ay] = px(s0, y1),
      [bx, by] = px(s1, y0);
    for (let y = ay; y <= by; y++)
      for (let x = ax; x <= bx; x++) for (let k = 0, i = (y * W + x) * 4; k < 3; k++) D[i + k] = D[o + k];
    return base;
  }
  /* the file's own picture of a material */
  function own(g, name) {
    const m = (g.materials[name] || []).find(m => m.userData.own);
    return m ? read(m.userData.own.image) : null;
  }

  /* The special livery (js/special.js) of a type: a picture and materials of its own, over those the type shares. It is worn
     by the squadron's lead, or by all of it; low graphics have it half as large */
  const fancy = {};
  function special(type, g, base, q) {
    const id = q.special && q.special !== 'none' ? q.special : '',
      small = PREFS.now.quality === 'low',
      f = fancy[type] || (fancy[type] = { key: '', id: '', tex: null, mats: new Map() }),
      key = id && id + small;
    if (f.key === key) return false;
    f.key = key;
    f.id = id;
    for (const m of f.mats.values()) m.dispose();
    f.mats.clear();
    if (f.tex) f.tex.dispose();
    f.tex = null;
    if (!id) return true;
    const F = FIN[type],
      B = SPECIAL.BASE[id];
    let cv = tinted(base, B.tone, GRAY.paint);
    if (B.over)
      over(
        cv,
        tinted(base, B.over.tone, B.over.pattern === 'two' ? 0.56 : GRAY.paint),
        CAMO.mask(B.over.pattern, cv.width, cv.height, views(F, cv.width, cv.height))
      );
    const x = cv.getContext('2d', { willReadFrequently: true });
    SPECIAL.draw(id, x, F, SPECIAL.BODY[type]);
    /* (the letters: light on dark, dark on light) */
    const [s, y, h] = F.code,
      at = (s, y) => [s * F.k[0], F.row + (F.top - y) * F.k[1]],
      p = mean(x, at(s - h * 0.7, y + h / 2), at(s + h * 0.7, y - h / 2));
    coded(type, g, lum(p[0], p[1], p[2]) < 0.42 ? 0xd6dadd : 0x23272b, true);
    if (small) {
      const half = document.createElement('canvas');
      half.width = cv.width / 2;
      half.height = cv.height / 2;
      half.getContext('2d').drawImage(cv, 0, 0, half.width, half.height);
      cv = half;
    }
    f.tex = textured(cv);
    const side = SPECIAL.SIDE[id];
    if (side !== undefined) GLB.across(g);
    for (const m of g.materials.paint || []) {
      if (!m.userData.coat) continue;
      const c = GLB.recoat(m, f.tex, side);
      RAIN.soak([c], null, false, 'craft');
      f.mats.set(m, c);
    }
    return true;
  }
  /* an aircraft in its squadron's paint or in the special one */
  function clad(p, H) {
    const q = H.look.sq[p.type],
      f = fancy[p.type],
      on = !!(q && f && f.id && (q.all || p.lead));
    p.g.root.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material.userData.of || o.material;
      if (!m.userData.coat) return;
      o.material = (on && f.mats.get(m)) || m;
    });
    return on;
  }
  let runs = 0;
  async function wear(T, planes, H) {
    const L = H.look,
      run = ++runs;
    letters(HOME.code(H));
    for (const type in L.sq) {
      const g = T[FILE[type] || type],
        q = L.sq[type],
        key = [q.paint, q.camo, q.camo === 'none' ? '' : q.second, q.tail, q.tail === 'none' ? '' : q.stripe].join('|');
      if (!g) continue;
      crest(type, g, q);
      const base = pixels[type] || (pixels[type] = bare(type, own(g, 'paint')));
      if (!base) continue;
      if (special(type, g, base, q)) {
        await new Promise(r => setTimeout(r, 0));
        if (run !== runs) return;
      }
      if (done[type] === key) continue;
      done[type] = key;
      const { cv, ink } = livery(type, base, q);
      put(g, textured(cv), 'paint', type);
      coded(type, g, ink);
      /* (six pictures of four million points: the page has to breathe between them) */
      await new Promise(r => setTimeout(r, 0));
      /* (painted again meanwhile: the later one does what is left, with the later colors) */
      if (run !== runs) return;
    }
    for (const name of ['hull', 'island']) {
      /* (two-tone is the hull's: dark below, as ships were painted once; the island stays as it is) */
      const camo = L.pattern && L.pattern !== 'none' && !(name === 'island' && L.pattern === 'two') ? L.pattern : '',
        key = [L[name], camo, camo && L.shade].join('|');
      if (done[name] === key) continue;
      const first = done[name] === undefined,
        tone = hexOf(name, L[name]);
      done[name] = key;
      if (tone === null && !camo) {
        if (!first) put(T.ship, null, name, name);
        continue;
      }
      const base = own(T.ship, name);
      if (!base) continue;
      const cv = tinted(base, tone, 0),
        by = name === 'hull' ? HULL : ISLE;
      if (camo)
        over(
          cv,
          tinted(base, hexOf('shade', L.shade), 0),
          CAMO.mask(camo, cv.width, cv.height, sides[name](cv.width / by.wide), by.size)
        );
      put(T.ship, textured(cv), name, name);
    }
    if (done.lines !== L.lines) {
      done.lines = L.lines;
      lines(T.ship, hexOf('lines', L.lines));
    }
    words(T.ship, H);
    for (const p of planes.values()) name(p, H);
  }
  /* the yellow of the deck's marks: a color in the material itself (js/glb.js multiplies it by the deck's wear) */
  function lines(g, hex) {
    for (const m of g.materials.yellow || []) if (m.userData.tint) m.userData.tint(hex);
  }
  function words(g, H) {
    GLB.write(g, 'ship', H.name);
    GLB.write(g, 'number', String(H.number).padStart(2, '0'));
  }
  /* an aircraft's words: its squadron, and the ship it flies from */
  function name(p, H) {
    const q = H.look.sq[p.type];
    if (q) GLB.write(p.g, 'squadron', q.name);
    GLB.write(p.g, 'ship', H.name);
    const put = (key, geo, m) => {
      if (p[key]) return void (p[key].material = m);
      p[key] = new THREE.Mesh(geo, m);
      p[key].receiveShadow = true;
      p.g.root.add(p[key]);
    };
    const c = codes[clad(p, H) ? p.type + '!' : p.type],
      e = crests[p.type];
    if (c) put('code', c.geo, c.m);
    if (e) put('crest', e.geo, worn(e, p.stars || 0));
  }
  return { wear, name, views, FIN };
})();
