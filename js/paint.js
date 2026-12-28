'use strict';
/* The player's colours on the models (stage 9.5.3; js/home.js says which there are). A model's livery is a picture of flat
   colours: here it is painted anew on a canvas and put back under the model's own wear (`GLB.skin`).
   `PAINT.wear(T, planes, H)`: T — the files read by js/deck3d.js, planes — the aircraft there are, H — the ship. What has
   not changed is not painted again. → a promise */
const PAINT = (() => {
  /* Where things are on a type's picture and on its body, in metres: s aft of the nose, y up from the deck (the scripts in
     tools/blender say the same). half: the nose is so far ahead of the model's middle; k: pixels a metre along and up;
     row, top: the row where the side view begins and the height there; fin: the fins and all that is behind them at
     that height; band: the stripe across them; old: the marks the file has, to be painted over; code: the middle of the
     two letters, how high they are; emblem: the crest's middle and how wide it is */
  const lead = (s0, y0, k) => y => s0 + (y - y0) * k;
  const hornet = lead(11.3, 2.42, 0.951),
    f35 = lead(10.7, 2.12, 0.905);
  const quad = (le, y0, y1, aft) => [
    [le(y0), y0],
    [le(y1), y1],
    [aft, y1],
    [aft, y0],
  ];
  const HORNET = {
    half: 9.15,
    k: [110, 104],
    row: 1520,
    top: 5,
    fin: quad(hornet, 2.95, 4.95, 14.95),
    band: quad(hornet, 4.48, 4.7, 14.95),
    old: [13.05, 3.22, 14.15, 4.08],
    code: [13.1, 3.25, 0.62],
    emblem: [13.42, 3.88, 0.62],
    spine: true,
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
      fin: quad(f35, 2.5, 4.6, 14.4),
      band: quad(f35, 4.12, 4.3, 14.3),
      old: [12.4, 3.42, 13.4, 3.92],
      code: [13.36, 3.5, 0.5],
      emblem: [12.62, 3.52, 0.62],
    },
    e2d: {
      half: 8.8,
      k: [110, 91],
      row: 1520,
      top: 5.8,
      fin: quad(lead(15.56, 3.45, 0.522), 3.35, 5.12, 17.7),
      band: quad(lead(15.56, 3.45, 0.522), 4.52, 4.74, 17.7),
      old: [16.15, 3.76, 17.25, 4.32],
      code: [17.14, 3.98, 0.46],
      emblem: [16.46, 4.0, 0.58],
    },
    mh60s: {
      half: 4.7,
      k: [130, 130],
      row: 620,
      top: 4.45,
      fin: quad(lead(13.05, 2.3, 0.56), 2.3, 3.95, 15.2),
      band: quad(lead(13.05, 2.3, 0.56), 3.55, 3.78, 15.2),
      old: [13.45, 2.56, 14.45, 3.12],
      code: [14.02, 2.72, 0.5],
      emblem: [14.18, 3.26, 0.48],
    },
  };
  const FILE = { mh60s: 'mh60' };
  /* how light the grey is that a colour takes the place of: what is lighter or darker than that stays so */
  const GREY = { paint: 0.45, hull: 0, island: 0 };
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

  /* → a canvas: `base` with its greys in the colour `tone` (null: left as they are) */
  function tinted(base, tone, grey) {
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
    let mean = grey;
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
  /* an aircraft's livery: its paint, its fins, the stripe → { cv, ink }: `ink` — what is written on the
     fins with, light on dark and dark on light unless it is the stripe's colour */
  function livery(type, base, q) {
    const F = FIN[type],
      cv = tinted(base, hexOf('paint', q.paint), GREY.paint),
      x = cv.getContext('2d', { willReadFrequently: true }),
      at = (s, y) => [s * F.k[0], F.row + (F.top - y) * F.k[1]],
      area = list => {
        x.beginPath();
        for (const p of list) x.lineTo(...at(...p));
        x.closePath();
        x.fill();
      },
      tail = hexOf('tail', q.tail),
      /* the paint beside the old marks */
      p = x.getImageData(...at(F.old[0] - 0.08, F.old[1] + 0.1).map(Math.round), 1, 1).data,
      under = tail === null ? css((p[0] << 16) | (p[1] << 8) | p[2]) : css(tail),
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
    x.fillStyle = under;
    if (tail === null) {
      const [s0, y0, s1, y1] = F.old,
        [ax, ay] = at(s0, y1),
        [bx, by] = at(s1, y0);
      x.fillRect(ax, ay, bx - ax, by - ay);
    } else {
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
  /* the letters, white: the material gives them their colour */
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
  function coded(type, g, ink) {
    let q = codes[type];
    if (!q) {
      const { texture, uniform } = THREE.TSL,
        [s, y, h] = FIN[type].code,
        geo = plate(type, g, [s, y, h], h * 1.5, 6, 3);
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
      q = codes[type] = { geo, m, color };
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
  /* the file's own picture of a material */
  function own(g, name) {
    const m = (g.materials[name] || []).find(m => m.userData.own);
    return m ? read(m.userData.own.image) : null;
  }

  async function wear(T, planes, H) {
    const L = H.look;
    letters(HOME.code(H));
    for (const type in L.sq) {
      const g = T[FILE[type] || type],
        q = L.sq[type],
        key = [q.paint, q.tail, q.tail === 'none' ? '' : q.stripe].join('|');
      if (!g) continue;
      crest(type, g, q);
      if (done[type] === key) continue;
      done[type] = key;
      const base = pixels[type] || (pixels[type] = own(g, 'paint'));
      if (!base) continue;
      const { cv, ink } = livery(type, base, q);
      put(g, textured(cv), 'paint', type);
      coded(type, g, ink);
      /* (six pictures of four million points: the page has to breathe between them) */
      await new Promise(r => setTimeout(r, 0));
    }
    for (const name of ['hull', 'island']) {
      if (done[name] === L[name]) continue;
      const first = done[name] === undefined,
        tone = hexOf(name, L[name]);
      done[name] = L[name];
      if (tone === null) {
        if (!first) put(T.ship, null, name, name);
        continue;
      }
      const base = own(T.ship, name);
      if (base) put(T.ship, textured(tinted(base, tone, 0)), name, name);
    }
    if (done.lines !== L.lines) {
      done.lines = L.lines;
      lines(T.ship, hexOf('lines', L.lines));
    }
    words(T.ship, H);
    for (const p of planes.values()) name(p, H);
  }
  /* the yellow of the deck's marks: a colour in the material itself (js/glb.js multiplies it by the deck's wear) */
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
      if (p[key]) return;
      p[key] = new THREE.Mesh(geo, m);
      p[key].receiveShadow = true;
      p.g.root.add(p[key]);
    };
    const c = codes[p.type],
      e = crests[p.type];
    if (c) put('code', c.geo, c.m);
    if (e) put('crest', e.geo, worn(e, p.stars || 0));
  }
  return { wear, name };
})();
