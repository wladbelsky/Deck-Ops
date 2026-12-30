'use strict';
/* Many of the same, drawn at once (stage 14.1). A model from a file is a tree of parts, each part a few meshes: an aircraft had up to a
   hundred, and every one of them costs the processor a draw call, and one more for the shadows. Here a model is made into a few
   shapes, one for every material (`HERD.join`): each corner says which part it belongs to, and where the parts are stands in a picture
   of numbers that is written anew every frame. All the aircraft of a type are then one call for each material, all the people one.
   The trees stay as they were: js/deck3d.js turns and hides the nodes, js/paint.js changes the materials. What stands in the tree in place of the
   meshes are stand-ins, which nothing draws by themselves: `HERD.muster(scene, camera)`, just before a frame is drawn, looks for those that can be seen
   and has them drawn together.
   `join(g, { dry, dye, each })` → a model like `g` to make copies of (GLB.copy); `g` itself is left as it was read. dry: names (a RegExp)
   of what does not get wet (js/rain.js); dye: the material that every copy has in a color of its own (`g.hue` of the copy); each: every
   part is a shape of its own (stores, which are hung one by one).
   `hit(caster, g)`: where a ray meets a copy (a click). `adopt(g)`: a copy is made ready (js/deck3d.js, `thing`). Glass and words stay meshes: they are see-through, or each its own. */
const HERD = (() => {
  /* numbers of the picture: four a point; a block is one point of what is said of the whole (color, snow), then three a part */
  const W = 1024,
    H = 16;
  let data = null,
    tex = null,
    used = 0,
    frame = 0,
    nodes = null;
  /* shape → material → what is drawn: { mesh, who, n } */
  const packs = new Map();

  function make() {
    data = new Float32Array(W * H * 4);
    tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
    tex.needsUpdate = true;
    const T = THREE.TSL,
      who = T.attribute('who', 'float'),
      row = n => {
        const i = T.int(n);
        return T.textureLoad(tex, T.ivec2(i.mod(T.int(W)), i.div(T.int(W))));
      },
      head = T.varying(row(who));
    nodes = {
      hue: head.xyz,
      frost: head.w,
      /* where the corner is, and which way it looks */
      place: T.Fn(() => {
        const at = who.add(1).add(T.attribute('part', 'float').mul(3)),
          a = row(at).toVar(),
          b = row(at.add(1)).toVar(),
          c = row(at.add(2)).toVar(),
          p = T.vec4(T.positionGeometry, 1),
          n = T.normalGeometry;
        T.normalLocal.assign(T.vec3(a.xyz.dot(n), b.xyz.dot(n), c.xyz.dot(n)));
        return T.vec3(a.dot(p), b.dot(p), c.dot(p));
      })(),
    };
  }
  /* a material whose shapes are placed from here */
  function drive(m) {
    m.positionNode = nodes.place;
    m.userData.frost = nodes.frost;
    return m;
  }

  /* ---- a model in a few shapes ---- */
  const plain = m =>
      m.isMeshStandardNodeMaterial &&
      !m.alphaTest &&
      m.side === THREE.FrontSide &&
      !['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'colorNode'].some(k => m[k]),
    joins = m => m.isMeshStandardNodeMaterial && !m.transparent && !m.alphaTest;
  /* what has nothing but a color: one material for all of it — the color, how rough and how metal it is and what it glows are in the corners */
  function common(dye, glows) {
    const T = THREE.TSL,
      m = new THREE.MeshStandardNodeMaterial({ name: dye || 'plain' }),
      /* (rough, metal, does it get wet, does it take the color) */
      kind = T.varying(T.attribute('kind', 'vec4')),
      tone = T.varying(T.attribute('tone', 'vec3'));
    m.colorNode = T.vec4(dye ? tone.mul(T.mix(T.vec3(1), nodes.hue, kind.w)) : tone, 1);
    m.roughnessNode = kind.x;
    m.metalnessNode = kind.y;
    if (glows) m.emissiveNode = T.varying(T.attribute('glow', 'vec3'));
    m.userData.wets = kind.z;
    return drive(m);
  }
  /* all: [[mesh, the number of its part, its matrix in the model at rest]]; with a picture (the materials are one), or plain */
  function shape(all, o) {
    let n = 0,
      k = 0;
    for (const [m] of all) {
      n += m.geometry.attributes.position.count;
      k += (m.geometry.index || m.geometry.attributes.position).count;
    }
    const geo = new THREE.BufferGeometry(),
      index = n > 65535 ? new Uint32Array(k) : new Uint16Array(k),
      out = {},
      put = (name, size, make) => (out[name] = [make || new Float32Array(n * size), size]),
      /* what a mesh has of an attribute, corner after corner */
      copy = (name, A, v) => {
        const [to, size] = out[name];
        for (let j = 0; j < A.count; j++) for (let c = 0; c < size; c++) to[(v + j) * size + c] = A.getComponent(j, c);
      };
    const first = all[0][0].geometry.attributes,
      same = o.plain ? ['position', 'normal'] : Object.keys(first).filter(a => a !== 'across');
    for (const a of same) put(a, first[a].itemSize);
    put('part', 1);
    if (o.plain) {
      put('tone', 3);
      put('kind', 4, new Uint8Array(n * 4));
      if (o.glows) put('glow', 3);
    }
    if (o.across) put('across', 1);
    let v = 0,
      i = 0;
    const at = new THREE.Vector3();
    for (const [mesh, part, rest] of all) {
      const A = mesh.geometry.attributes,
        ix = mesh.geometry.index,
        m = mesh.material,
        count = A.position.count;
      for (let j = 0; j < (ix ? ix.count : count); j++) index[i++] = v + (ix ? ix.getX(j) : j);
      for (const a of same) copy(a, A[a], v);
      out.part[0].fill(part, v, v + count);
      if (o.plain) {
        const dyed = !!o.dye && m.name === o.dye,
          own = dyed ? [1, 1, 1] : m.color.toArray(),
          light = m.emissive.toArray().map(c => c * m.emissiveIntensity),
          q = [m.roughness, m.metalness, o.dry && o.dry.test(m.name) ? 0 : 1, dyed ? 1 : 0].map(c =>
            Math.round(c * 255)
          ),
          C = m.vertexColors && A.color;
        for (let j = v; j < v + count; j++) {
          for (let c = 0; c < 3; c++) out.tone[0][j * 3 + c] = own[c] * (C ? C.getComponent(j - v, c) : 1);
          out.kind[0].set(q, j * 4);
          if (o.glows) out.glow[0].set(light, j * 3);
        }
      }
      /* (how far to starboard: a special livery asks it, js/glb.js `recoat`) */
      if (o.across)
        for (let j = 0; j < count; j++)
          out.across[0][v + j] = at.fromBufferAttribute(A.position, j).applyMatrix4(rest).z;
      v += count;
    }
    for (const a in out) geo.setAttribute(a, new THREE.BufferAttribute(out[a][0], out[a][1], a === 'kind'));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    return geo;
  }
  function join(g, opt) {
    if (!data) make();
    const { dry, dye, each } = opt || {},
      out = GLB.copy(g),
      parts = [],
      found = [];
    g.root.updateMatrixWorld(true);
    /* (the words' plates are written anew for every copy: they stay) */
    const walk = (o, to) => {
      if (o.name === 'names') return;
      const mine = to.children.filter(c => c.isMesh);
      o.children
        .filter(c => c.isMesh)
        .forEach((mesh, i) => {
          if (!joins(mesh.material)) return;
          if (!parts.includes(to)) parts.push(to);
          found.push([mesh, parts.indexOf(to), mesh.matrixWorld]);
          to.remove(mine[i]);
        });
      const from = o.children.filter(c => !c.isMesh),
        into = to.children.filter(c => !c.isMesh);
      from.forEach((c, i) => walk(c, into[i]));
    };
    walk(g.root, out.root);
    const glow = m => m.emissive.getHex() && m.emissiveIntensity,
      glows = found.some(([m]) => plain(m.material) && glow(m.material)),
      one = common(dye, glows),
      stand = (all, material, o, on) => {
        const geo = shape(all, o),
          mesh = new THREE.Mesh(geo, material);
        geo.userData.herd = true;
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.layers.disableAll();
        on.add(mesh);
      },
      /* one shape for every material of what is given */
      sort = (list, on) => {
        const by = new Map();
        for (const q of list) {
          const m = plain(q[0].material) ? one : q[0].material;
          if (!by.has(m)) by.set(m, []);
          by.get(m).push(q);
        }
        for (const [m, all] of by)
          if (m === one) stand(all, one, { plain: true, dry, dye, glows }, on);
          else stand(all, drive(m), { across: !!m.userData.coat }, on);
      };
    if (each)
      parts.forEach((p, i) =>
        sort(
          found.filter(q => q[1] === i).map(q => [q[0], 0, q[2]]),
          p
        )
      );
    else {
      sort(found, out.root);
      out.parts = parts.map(p => p.name);
      out.solid = found.map(([m, i]) => [m.geometry, m.material, i]);
    }
    out.materials = {};
    out.root.traverse(o => {
      if (!o.isMesh) return;
      const same = out.materials[o.material.name] || (out.materials[o.material.name] = []);
      if (!same.includes(o.material)) same.push(o.material);
    });
    return out;
  }
  /* a copy of a model that was joined: its stand-ins know whose they are */
  function adopt(g, of) {
    if (!of.parts) return;
    const team = { g, list: of.parts.map(n => g.nodes[n] || g.root), at: -1, who: -1, solid: of.solid };
    g.team = team;
    for (const o of g.root.children) if (o.isMesh && o.geometry.userData.herd) o.team = team;
  }

  /* where a ray meets a copy, m from its origin (Infinity: nowhere): the shapes know nothing of where their parts are, so the pieces of
     the file are asked, each where its part is now */
  let piece = null;
  function hit(caster, g) {
    if (!g.team) return Infinity;
    piece = piece || new THREE.Mesh();
    const out = [];
    for (const [geometry, material, i] of g.team.solid) {
      const n = g.team.list[i];
      if (!shown(n, g.root)) continue;
      piece.geometry = geometry;
      piece.material = material;
      piece.matrixWorld.copy(n.matrixWorld);
      piece.raycast(caster, out);
    }
    return out.reduce((d, q) => Math.min(d, q.distance), Infinity);
  }
  const shown = (n, root) => {
    for (let q = n; q && q !== root; q = q.parent) if (!q.visible) return false;
    return true;
  };

  /* ---- a frame ---- */
  function point(a, b, c, d) {
    data[used * 4] = a;
    data[used * 4 + 1] = b;
    data[used * 4 + 2] = c;
    data[used * 4 + 3] = d;
    used++;
  }
  function matrix(m) {
    const e = m.elements;
    point(e[0], e[4], e[8], e[12]);
    point(e[1], e[5], e[9], e[13]);
    point(e[2], e[6], e[10], e[14]);
  }
  /* where the block of numbers of a stand-in begins (−1: there is no room) */
  function block(o) {
    const team = o.team,
      host = o.userData.host,
      frost = (host && host.frost) || 0;
    if (!team) {
      if (used + 4 > W * H) return -1;
      const who = used;
      point(1, 1, 1, frost);
      matrix(o.matrixWorld);
      return who;
    }
    if (team.at === frame) return team.who;
    team.at = frame;
    if (used + 1 + 3 * team.list.length > W * H) return (team.who = -1);
    team.who = used;
    const hue = team.g.hue,
      root = team.g.root;
    point(hue ? hue.r : 1, hue ? hue.g : 1, hue ? hue.b : 1, frost);
    for (const n of team.list) {
      if (shown(n, root)) matrix(n.matrixWorld);
      else for (let i = 0; i < 3; i++) point(0, 0, 0, 0);
    }
    return team.who;
  }
  function pack(scene, geo, material) {
    let by = packs.get(geo);
    if (!by) packs.set(geo, (by = new Map()));
    let q = by.get(material);
    if (q) return q;
    q = { mesh: null, who: null, n: 0, room: 0 };
    by.set(material, q);
    room(q, geo, material, scene, 16);
    /* (a livery that is painted anew: js/paint.js) */
    material.addEventListener('dispose', () => {
      scene.remove(q.mesh);
      by.delete(material);
    });
    return q;
  }
  function room(q, geo, material, scene, n) {
    const g = new THREE.InstancedBufferGeometry();
    for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
    g.setIndex(geo.index);
    const who = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    who.setUsage(THREE.DynamicDrawUsage);
    if (q.who) who.array.set(q.who.array);
    g.setAttribute('who', who);
    if (!q.mesh) {
      q.mesh = new THREE.Mesh(g, material);
      q.mesh.castShadow = q.mesh.receiveShadow = true;
      /* (they stand all over the deck) */
      q.mesh.frustumCulled = false;
      q.mesh.matrixAutoUpdate = false;
      scene.add(q.mesh);
    } else q.mesh.geometry = g;
    q.who = who;
    q.room = n;
  }
  /* Who stands well out of the picture is left out: as far as its shadow could reach into it, m (the sun is 30° up or more) */
  const REACH = 28;
  const seen = [];
  let sight = null,
    ball = null;
  function find(o) {
    if (!o.visible) return;
    if (o.isMesh && o.geometry.userData.herd) {
      ball.center.setFromMatrixPosition((o.team ? o.team.g.root : o).matrixWorld);
      if (sight.intersectsSphere(ball)) seen.push(o);
    }
    for (const c of o.children) find(c);
  }
  /* (the scene's matrices are worked out here: js/deck3d.js tells the renderer not to do it again) */
  function muster(scene, camera) {
    scene.updateMatrixWorld();
    if (!data) return;
    if (!sight) {
      sight = new THREE.Frustum();
      ball = new THREE.Sphere(new THREE.Vector3(), REACH);
    }
    camera.updateMatrixWorld();
    sight.setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      camera.coordinateSystem,
      camera.reversedDepth
    );
    frame++;
    used = 0;
    seen.length = 0;
    find(scene);
    for (const by of packs.values()) for (const q of by.values()) q.n = 0;
    for (const o of seen) {
      const who = block(o);
      if (who < 0) continue;
      const q = pack(scene, o.geometry, o.material);
      if (q.n === q.room) room(q, o.geometry, o.material, scene, q.room * 2);
      q.who.array[q.n++] = who;
    }
    for (const by of packs.values())
      for (const q of by.values()) {
        q.mesh.visible = q.n > 0;
        q.mesh.geometry.instanceCount = q.n;
        q.who.needsUpdate = q.n > 0;
      }
    tex.needsUpdate = true;
  }
  return { join, adopt, hit, muster, W, H, count: () => ({ seen: seen.length, used, packs: packs.size }) };
})();
