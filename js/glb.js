'use strict';
/* ===== GLB: a model kept as a file (glTF binary), read into three.js objects =====
   It reads what our own files hold and no more (they are written by Blender's exporter, tools/blender): one buffer,
   meshes with positions, normals, uv, colors and indices, a tree of named nodes, metallic-roughness materials with
   their pictures, and `extras` — where a part keeps the axis it turns about, and the scene its poses.
   GLB.load(url) → Promise<{ root, nodes: { name: Object3D }, extras: { name: {…} }, materials: { name: [ … ] },
     scene: {…}, tris, lo, hi }>
   GLB.write(g, word, text) — a word the model shows, written anew (its part `names`: `number`, `squadron`, `ship`);
     GLB.number(g, n) is the side number
   GLB.hang(g, point, armory, store) — a store out of another file hung on a hard point; GLB.arm(g, armory, set)
     a whole set of them
   GLB.skin(g, livery) — another livery (a texture, or an address: then a promise) under the model's own wear, panel
     lines and shadows; nothing gives the file's own back
   GLB.tint(g, name, hex) — the color of the material of that name (a shirt): for every mesh of this model
   GLB.copy(g, { own, mats }) — one more of the same model, sharing its geometry and materials but for the parts
     and the materials named */
const GLB = (() => {
  const COMP = {
    5120: Int8Array,
    5121: Uint8Array,
    5122: Int16Array,
    5123: Uint16Array,
    5125: Uint32Array,
    5126: Float32Array,
  };
  const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

  /* the file's two chunks: the description and the numbers */
  function parse(buf) {
    const dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB file');
    const g = { json: null, bin: null };
    let off = 12;
    while (off < dv.byteLength) {
      const len = dv.getUint32(off, true);
      const type = dv.getUint32(off + 4, true);
      if (type === 0x4e4f534a) g.json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len)));
      else if (type === 0x004e4942) g.bin = buf.slice(off + 8, off + 8 + len);
      off += 8 + len;
    }
    return g;
  }

  function accessor(g, i) {
    const a = g.json.accessors[i];
    const v = g.json.bufferViews[a.bufferView];
    const T = COMP[a.componentType];
    const n = SIZE[a.type];
    if (v.byteStride && v.byteStride !== n * T.BYTES_PER_ELEMENT) throw new Error('interleaved buffers are not read');
    const array = new T(g.bin, (v.byteOffset || 0) + (a.byteOffset || 0), a.count * n);
    return { array, size: n, normalized: !!a.normalized };
  }

  /* a picture out of the buffer; colors are sRGB, everything else is numbers */
  function texture(g, i, srgb) {
    const key = i + (srgb ? 's' : 'n');
    if (g.tex[key]) return g.tex[key];
    const img = g.json.images[g.json.textures[i].source];
    const v = g.json.bufferViews[img.bufferView];
    const blob = new Blob([new Uint8Array(g.bin, v.byteOffset || 0, v.byteLength)], { type: img.mimeType });
    const tex = new THREE.Texture();
    tex.flipY = false;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    g.wait.push(
      createImageBitmap(blob).then(bmp => {
        tex.image = bmp;
        tex.needsUpdate = true;
      })
    );
    return (g.tex[key] = tex);
  }

  /* a material, once with the mesh's own colors and once without */
  function material(g, i, colors) {
    const key = i + (colors ? 'c' : '');
    if (g.mat[key]) return g.mat[key];
    const m = g.json.materials[i] || {};
    const p = m.pbrMetallicRoughness || {};
    const ext = m.extensions || {};
    const base = p.baseColorFactor || [1, 1, 1, 1];
    const clear = m.alphaMode === 'BLEND';
    const o = {
      name: m.name || '',
      color: new THREE.Color().setRGB(base[0], base[1], base[2]),
      roughness: p.roughnessFactor === undefined ? 1 : p.roughnessFactor,
      metalness: p.metallicFactor === undefined ? 1 : p.metallicFactor,
      vertexColors: colors,
      side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    };
    if (clear) Object.assign(o, { transparent: true, opacity: base[3], depthWrite: false });
    if (m.alphaMode === 'MASK') o.alphaTest = m.alphaCutoff === undefined ? 0.5 : m.alphaCutoff;
    if (p.baseColorTexture) o.map = texture(g, p.baseColorTexture.index, true);
    if (p.metallicRoughnessTexture) {
      o.roughnessMap = o.metalnessMap = texture(g, p.metallicRoughnessTexture.index, false);
    }
    if (m.normalTexture) {
      o.normalMap = texture(g, m.normalTexture.index, false);
      const k = m.normalTexture.scale === undefined ? 1 : m.normalTexture.scale;
      o.normalScale = new THREE.Vector2(k, k);
    }
    /* a skin in layers (tools/blender/lib.py, `skin_material`): the base color's picture is the livery, the
       paint alone, and the occlusion's picture is the wear it is multiplied by — `wear` times as strong. A deck's
       paint is worn the same way with no picture of its own, and its wear has uv of its own (one picture over
       the whole deck: tools/blender/ship.py) */
    const worn = m.extras && m.extras.wear && m.occlusionTexture;
    if (m.occlusionTexture && !worn) o.aoMap = texture(g, m.occlusionTexture.index, false);
    if (m.emissiveFactor) {
      const e = m.emissiveFactor;
      const power = ext.KHR_materials_emissive_strength;
      o.emissive = new THREE.Color().setRGB(e[0], e[1], e[2]);
      o.emissiveIntensity = power ? power.emissiveStrength : 1;
      if (m.emissiveTexture) o.emissiveMap = texture(g, m.emissiveTexture.index, true);
    }
    const made = clear ? new THREE.MeshPhysicalNodeMaterial(o) : new THREE.MeshStandardNodeMaterial(o);
    if (worn) {
      const T = THREE.TSL;
      const livery = o.map ? T.texture(o.map) : null;
      const wear = T.texture(texture(g, m.occlusionTexture.index, false), T.uv(m.occlusionTexture.texCoord || 0));
      /* (a plain color may be another one: js/paint.js) */
      const plain = livery ? null : T.uniform(o.color.clone());
      const paint = livery ? livery.rgb : plain;
      made.colorNode = T.vec4(paint.mul(wear.r.mul(m.extras.wear)), 1);
      if (plain) {
        const was = o.color.clone();
        made.userData.tint = hex => (hex === null ? plain.value.copy(was) : plain.value.setHex(hex));
      }
      if (livery) {
        made.userData.livery = livery;
        made.userData.own = o.map;
        made.userData.coat = {
          wear: texture(g, m.occlusionTexture.index, false),
          uv: m.occlusionTexture.texCoord || 0,
          k: m.extras.wear,
        };
      }
    }
    return (g.mat[key] = made);
  }

  function geometry(g, prim) {
    const geo = new THREE.BufferGeometry();
    const A = prim.attributes;
    const put = (name, key) => {
      if (A[key] === undefined) return;
      const a = accessor(g, A[key]);
      geo.setAttribute(name, new THREE.BufferAttribute(a.array, a.size, a.normalized));
    };
    put('position', 'POSITION');
    put('normal', 'NORMAL');
    put('uv', 'TEXCOORD_0');
    put('uv1', 'TEXCOORD_1');
    put('color', 'COLOR_0');
    put('tangent', 'TANGENT');
    if (prim.indices !== undefined) {
      const ix = accessor(g, prim.indices).array;
      /* WebGPU has no indices of one byte */
      geo.setIndex(new THREE.BufferAttribute(ix instanceof Uint8Array ? new Uint16Array(ix) : ix, 1));
    }
    return geo;
  }

  function build(g) {
    const out = { root: new THREE.Group(), nodes: {}, extras: {}, materials: {}, scene: {}, tris: 0 };
    const make = i => {
      const n = g.json.nodes[i];
      const o = new THREE.Group();
      o.name = n.name || 'node' + i;
      if (n.translation) o.position.fromArray(n.translation);
      if (n.rotation) o.quaternion.fromArray(n.rotation);
      if (n.scale) o.scale.fromArray(n.scale);
      if (n.mesh !== undefined) {
        for (const prim of g.json.meshes[n.mesh].primitives) {
          const geo = geometry(g, prim);
          const mat = material(g, prim.material, prim.attributes.COLOR_0 !== undefined);
          const mesh = new THREE.Mesh(geo, mat);
          const same = out.materials[mat.name] || (out.materials[mat.name] = []);
          if (!same.includes(mat)) same.push(mat);
          mesh.castShadow = !mat.transparent;
          mesh.receiveShadow = true;
          if (mat.transparent) mesh.renderOrder = 2;
          out.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
          o.add(mesh);
        }
      }
      for (const c of n.children || []) o.add(make(c));
      out.nodes[o.name] = o;
      out.extras[o.name] = n.extras || {};
      return o;
    };
    const scene = g.json.scenes[g.json.scene || 0];
    out.scene = scene.extras || {};
    for (const i of scene.nodes) out.root.add(make(i));
    out.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(out.root);
    out.lo = box.min.toArray();
    out.hi = box.max.toArray();
    return out;
  }

  function read(buf) {
    const g = Object.assign(parse(buf), { tex: {}, mat: {}, wait: [] });
    const out = build(g);
    return Promise.all(g.wait).then(() => out);
  }

  function load(url) {
    return fetch(url)
      .then(r => {
        if (!r.ok) throw new Error(url + ': ' + r.status);
        return r.arrayBuffer();
      })
      .then(read);
  }

  /* ---- words written anew: the side number, the squadron's and the ship's names ----
     The part `names` has a plate for every sign of every word, and its picture is a grid of all the signs
     (tools/blender/lib.py, `letters`). A plate's uv say which plate it is: the whole part of u is its place in the
     word, the whole part of v the word's number (downward, as a file has v) — the picture repeats, so it does not
     see them — and the rest is the cell of the sign it shows. To show another sign its uv move by whole cells.
     Every mesh that shares the geometry shows the same words: an aircraft of its own number needs its own copy */
  const fit = (text, slots) => {
    const t = String(text).toUpperCase().slice(0, slots);
    const left = Math.floor((slots - t.length) / 2);
    return ' '.repeat(left) + t + ' '.repeat(slots - t.length - left);
  };
  function write(g, word, text, part) {
    const name = part || 'names';
    const E = g.extras[name];
    const W = E && E.words && E.words[word];
    if (!W || !g.nodes[name]) return false;
    const cols = E.grid[0];
    const rows = E.grid[1];
    const want = fit(text, W.slots);
    g.nodes[name].traverse(o => {
      const uv = o.isMesh && o.geometry.attributes.uv;
      if (!uv) return;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i);
        const v = uv.getY(i);
        const slot = Math.floor(u);
        if (-Math.floor(v) !== W.index || slot < 0 || slot >= W.slots) continue;
        const at = Math.max(0, E.glyphs.indexOf(want[slot]));
        const col = Math.floor((u - slot) * cols);
        const row = Math.floor((v - Math.floor(v)) * rows);
        uv.setXY(i, u + ((at % cols) - col) / cols, v + (Math.floor(at / cols) - row) / rows);
      }
      uv.needsUpdate = true;
    });
    W.text = want;
    return true;
  }
  const number = (g, n) => write(g, 'number', String(n));

  /* ---- what hangs under an aircraft ----
     An aircraft's file has hard points: nodes with no shape (`scene.hard` names them; a point's `roll`, degrees,
     turns what hangs there about its length — a rail that holds from the side; its `pitch`, degrees, lifts the
     store's nose — an aircraft that stands nose high on its wheels, as the A-4E does). The stores are parts of another
     file, the armory (assets/models/ordnance.glb), and each says where it is held (`hang`: along and up from its
     origin). A copy that shares the store's geometry is hung; no store takes off what hangs there */
  /* (what has hung there once is kept: point → { store: … }) */
  const hung = new WeakMap();
  function hang(g, point, armory, store) {
    const at = g.nodes[point];
    if (!at) return null;
    for (const c of at.children.filter(c => c.userData.store)) at.remove(c);
    const from = store && armory && armory.nodes[store];
    if (!from) return null;
    if (!hung.has(at)) hung.set(at, new Map());
    const kept = hung.get(at);
    if (kept.has(from)) {
      at.add(kept.get(from));
      return kept.get(from);
    }
    const H = armory.extras[store].hang || [0, 0];
    const held = new THREE.Group();
    held.name = point + ':' + store;
    held.userData.store = store;
    /* rolled about its own length first, then leaned with the aircraft */
    held.rotation.order = 'ZYX';
    held.rotation.x = ((g.extras[point].roll || 0) * Math.PI) / 180;
    held.rotation.z = ((g.extras[point].pitch || 0) * Math.PI) / 180;
    for (const m of from.children) {
      if (!m.isMesh) continue;
      const copy = new THREE.Mesh(m.geometry, m.material);
      copy.castShadow = m.castShadow;
      copy.receiveShadow = true;
      copy.position.set(-H[0], -H[1], 0);
      held.add(copy);
    }
    at.add(held);
    kept.set(from, held);
    return held;
  }
  /* a whole set: { a hard point, or its kind (the name without its side): the store } */
  function arm(g, armory, set) {
    for (const p of g.scene.hard || []) {
      const s = set[p] !== undefined ? set[p] : set[p.replace(/[LR]$/, '')];
      hang(g, p, armory, s || null);
    }
  }

  function tint(g, name, hex) {
    for (const m of g.materials[name] || []) m.color.setHex(hex);
  }

  /* ---- another skin ----
     A model whose paint is in layers shows any livery under its own wear, lines and shadows: `picture` is a
     texture, an address (the answer is then a promise) or nothing — the file's own livery again. A livery is
     painted over assets/skins/<model>.png. Every mesh that shares the material changes with it */
  function picture(url) {
    const tex = new THREE.Texture();
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return fetch(url)
      .then(r => {
        if (!r.ok) throw new Error(url + ': ' + r.status);
        return r.blob();
      })
      .then(b => createImageBitmap(b))
      .then(bmp => {
        tex.image = bmp;
        tex.needsUpdate = true;
        return tex;
      });
  }
  /* A material like `m` (one whose paint is in layers) with a livery of its own, for one aircraft among others of its type.
     `side`: a color (hex) for the starboard side alone, where the livery is half seen through — both sides share the
     picture; the geometry then wants `across` (GLB.across) */
  function recoat(m, tex, side) {
    const T = THREE.TSL,
      W = m.userData.coat,
      keep = m.userData;
    /* (what is kept there holds pictures: a clone would write them out as text) */
    m.userData = {};
    const c = m.clone();
    m.userData = keep;
    const livery = T.texture(tex);
    let paint = livery.rgb;
    if (side !== undefined) {
      const hue = new THREE.Color(side),
        there = livery.a
          .oneMinus()
          .mul(2)
          .clamp(0, 1)
          .mul(T.step(0, T.varying(T.attribute('across', 'float'))));
      paint = T.mix(paint, T.vec3(hue.r, hue.g, hue.b), there);
    }
    c.map = tex;
    c.colorNode = T.vec4(paint.mul(T.texture(W.wear, T.uv(W.uv)).r.mul(W.k)), 1);
    c.roughnessNode = c.normalNode = null;
    c.userData = { livery, of: m };
    return c;
  }
  /* how far to starboard every point of the painted parts is, in the model as it was read: once for all that share it */
  function across(g) {
    const v = new THREE.Vector3(),
      back = new THREE.Matrix4();
    g.root.updateMatrixWorld(true);
    back.copy(g.root.matrixWorld).invert();
    g.root.traverse(o => {
      if (!o.isMesh || !o.material.userData.coat || o.geometry.attributes.across) return;
      const P = o.geometry.attributes.position,
        out = new Float32Array(P.count);
      for (let i = 0; i < P.count; i++)
        out[i] = v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(back).z;
      o.geometry.setAttribute('across', new THREE.BufferAttribute(out, 1));
    });
  }
  function skin(g, livery, name) {
    const mats = (g.materials[name || 'paint'] || []).filter(m => m.userData.livery);
    const put = tex => {
      for (const m of mats) {
        m.userData.livery.value = m.map = tex || m.userData.own;
      }
      return mats.length > 0;
    };
    return typeof livery === 'string' ? picture(livery).then(put) : put(livery);
  }

  /* ---- fewer pieces ----
     A model has a mesh for every material of every part: a wheel is a tire, a hub, steel, paint. Those with nothing but a color
     are made one mesh a part, with one material for the whole model: the color, how rough and how metal it is and what it
     glows go into the corners. It looks the same and is drawn (and drawn into the shadows) in half the calls or fewer.
     `opt.dye`: the material that is given another color later (GLB.tint): the common one bears its name, and only its corners
     take the color; `opt.dry`: names (a RegExp) of what does not get wet (js/rain.js); `opt.but`: parts left as they are */
  function fuse(g, opt) {
    const T = THREE.TSL,
      { dye, dry, but } = { but: [], ...opt },
      plain = m =>
        m.isMeshStandardNodeMaterial &&
        !m.isMeshPhysicalNodeMaterial &&
        !m.transparent &&
        !m.alphaTest &&
        m.side === THREE.FrontSide &&
        !['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'colorNode'].some(k => m[k]),
      parts = [];
    const walk = o => {
      if (but.includes(o.name)) return;
      const all = o.children.filter(c => c.isMesh && plain(c.material));
      if (all.length) parts.push([o, all]);
      for (const c of o.children) if (!c.isMesh) walk(c);
    };
    walk(g.root);
    if (!parts.length) return g;
    const glows = parts.some(([, all]) => all.some(m => m.material.emissive.getHex() && m.material.emissiveIntensity)),
      one = new THREE.MeshStandardNodeMaterial({ name: dye || 'plain' }),
      kind = T.varying(T.attribute('kind', 'vec4')),
      tone = T.varying(T.attribute('tone', 'vec3'));
    /* (kind: rough, metal, does it get wet, does it take the color) */
    one.colorNode = T.vec4(dye ? tone.mul(T.mix(T.vec3(1), T.materialColor, kind.w)) : tone, 1);
    one.roughnessNode = kind.x;
    one.metalnessNode = kind.y;
    if (glows) one.emissiveNode = T.varying(T.attribute('glow', 'vec3'));
    one.userData.wets = kind.z;
    for (const [o, all] of parts) {
      let n = 0,
        k = 0;
      for (const m of all) {
        n += m.geometry.attributes.position.count;
        k += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
      }
      const at = new Float32Array(n * 3),
        normal = new Float32Array(n * 3),
        color = new Float32Array(n * 3),
        glow = glows && new Float32Array(n * 3),
        what = new Uint8Array(n * 4),
        index = n > 65535 ? new Uint32Array(k) : new Uint16Array(k);
      let v = 0,
        i = 0;
      for (const mesh of all) {
        const { position: P, normal: N, color: C } = mesh.geometry.attributes,
          ix = mesh.geometry.index,
          m = mesh.material,
          dyed = !!dye && m.name === dye,
          own = dyed ? [1, 1, 1] : m.color.toArray(),
          light = m.emissive.toArray().map(c => c * m.emissiveIntensity),
          q = [m.roughness, m.metalness, dry && dry.test(m.name) ? 0 : 1, dyed ? 1 : 0].map(c => Math.round(c * 255));
        if (dyed) one.color.copy(m.color);
        for (let j = 0; j < (ix ? ix.count : P.count); j++) index[i++] = v + (ix ? ix.getX(j) : j);
        for (let j = 0; j < P.count; j++, v++) {
          at.set([P.getX(j), P.getY(j), P.getZ(j)], v * 3);
          normal.set([N.getX(j), N.getY(j), N.getZ(j)], v * 3);
          color.set(m.vertexColors && C ? [own[0] * C.getX(j), own[1] * C.getY(j), own[2] * C.getZ(j)] : own, v * 3);
          if (glow) glow.set(light, v * 3);
          what.set(q, v * 4);
        }
        o.remove(mesh);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
      geo.setAttribute('tone', new THREE.BufferAttribute(color, 3));
      geo.setAttribute('kind', new THREE.BufferAttribute(what, 4, true));
      if (glow) geo.setAttribute('glow', new THREE.BufferAttribute(glow, 3));
      geo.setIndex(new THREE.BufferAttribute(index, 1));
      const mesh = new THREE.Mesh(geo, one);
      mesh.castShadow = mesh.receiveShadow = true;
      o.add(mesh);
    }
    g.materials = {};
    g.root.traverse(o => {
      if (!o.isMesh) return;
      const same = g.materials[o.material.name] || (g.materials[o.material.name] = []);
      if (!same.includes(o.material)) same.push(o.material);
    });
    return g;
  }

  /* ---- one more of the same ----
     A copy with a tree of its own that shares the file's geometry and materials: twenty aircraft of one type
     are one file read once. `own` names the parts whose geometry is copied too (`names`: an aircraft of its
     own number), `mats` the materials copied (a shirt of its own color). Whatever hangs on the model that is
     copied hangs on the copy; the one copied is left as it is */
  function copy(g, opt) {
    const own = (opt && opt.own) || [];
    const mats = (opt && opt.mats) || [];
    const out = {
      root: g.root.clone(true),
      nodes: {},
      extras: Object.assign({}, g.extras),
      materials: {},
      scene: g.scene,
      tris: g.tris,
      lo: g.lo,
      hi: g.hi,
    };
    const made = new Map();
    /* (a word written anew is remembered in the part's own notes) */
    for (const k of own) if (g.extras[k]) out.extras[k] = JSON.parse(JSON.stringify(g.extras[k]));
    out.root.traverse(o => {
      if (!o.isMesh) {
        if (g.nodes[o.name]) out.nodes[o.name] = o;
        return;
      }
      if (mats.includes(o.material.name)) {
        if (!made.has(o.material)) made.set(o.material, o.material.clone());
        o.material = made.get(o.material);
      }
      const same = out.materials[o.material.name] || (out.materials[o.material.name] = []);
      if (!same.includes(o.material)) same.push(o.material);
    });
    for (const k of own) {
      if (!out.nodes[k]) continue;
      out.nodes[k].traverse(o => {
        if (o.isMesh) o.geometry = o.geometry.clone();
      });
    }
    return out;
  }

  return {
    recoat,
    across,
    load,
    read,
    parse,
    write,
    number,
    hang,
    arm,
    tint,
    skin,
    fuse,
    copy,
  };
})();
