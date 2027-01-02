// The models, without a page: the mesher and the airframe are pure and run in Node; a model's file is read as it is
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const { test, expect } = require('@playwright/test');
const root = path.resolve(__dirname, '..');

function load() {
  const names = ['DEG', 'TYPES', 'MESH', 'MODELS'],
    code = ['core', 'types', 'mesh', 'airframes'].map(f => fs.readFileSync(path.join(root, `js/${f}.js`), 'utf8'));
  return vm.runInNewContext(code.join('\n') + `\n;({ ${names.join(', ')} })`, { Math, Float32Array, Map, Number });
}

test('the models know nothing of the page', () => {
  for (const f of ['mesh', 'airframes']) {
    const code = fs.readFileSync(path.join(root, `js/${f}.js`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code, f).not.toMatch(/\b(document|window|performance|requestAnimationFrame|Math\.random|Date|THREE)\b/);
  }
});

test('the F/A-18E: the size the rules give it, whole skins, parts that turn about a pivot', () => {
  const { MODELS, TYPES } = load(),
    M = MODELS.fa18e(),
    T = TYPES.fa18e,
    size = M.hi.map((v, i) => v - M.lo[i]);
  /* as long and as wide as the deck's rules take it to be, standing on its wheels */
  expect(Math.abs(size[0] - T.len)).toBeLessThan(0.4);
  expect(Math.abs(size[2] - T.span)).toBeLessThan(0.3);
  expect(size[1]).toBeGreaterThan(4.6);
  expect(size[1]).toBeLessThan(5.0);
  expect(Math.abs(M.lo[1])).toBeLessThan(0.02);
  expect(Math.abs(M.hi[0] - T.len / 2)).toBeLessThan(0.05);
  expect(M.tris).toBeGreaterThan(15000);
  expect(M.tris).toBeLessThan(60000);
  const names = M.parts.map(p => p.name);
  for (const n of [
    'wingL',
    'wingR',
    'flapL',
    'flapR',
    'ailL',
    'stabR',
    'rudL',
    'canopy',
    'noseGear',
    'gearL',
    'bar',
    'hook',
    'pilot',
    'tank',
  ])
    expect(names).toContain(n);
  for (const p of M.parts) {
    expect(Math.abs(Math.hypot(...p.axis) - 1), p.name).toBeLessThan(1e-6);
    if (p.parent) expect(names).toContain(p.parent);
    for (const g of p.groups) {
      expect(g.pos.length % 9).toBe(0);
      expect(g.nrm.length).toBe(g.pos.length);
      for (let i = 0; i < g.pos.length; i += 3) {
        const n = Math.hypot(g.nrm[i], g.nrm[i + 1], g.nrm[i + 2]);
        if (!(Math.abs(n - 1) < 1e-3) || !(g.col[i] >= 0 && g.col[i] <= 1))
          throw new Error(`${p.name}/${g.mat} at ${i}`);
      }
    }
  }
  /* the two sides mirror each other: as many triangles, the same pivots across */
  const L = M.parts.find(p => p.name === 'wingL'),
    R = M.parts.find(p => p.name === 'wingR');
  expect(L.groups.map(g => g.pos.length)).toEqual(R.groups.map(g => g.pos.length));
  expect([L.pivot[0], L.pivot[1], -L.pivot[2]]).toEqual(R.pivot);
  /* folded, it is as wide as the rules say: the hinge and what stands on it */
  expect(Math.abs(R.pivot[2] * 2 + 0.5 - T.folded)).toBeLessThan(0.3);
  /* every pose names kinds of parts that exist */
  const kinds = new Set(names.map(n => n.replace(/[LR]$/, '')));
  for (const k in M.poses) for (const part in M.poses[k]) expect(kinds.has(part), k + ': ' + part).toBe(true);
});

/* a model made in Blender (tools/blender), as the file says it: nodes by name with where each stands in the
   aircraft, the box of its points at rest, its triangles */
function file(name) {
  const code = fs.readFileSync(path.join(root, 'js/glb.js'), 'utf8'),
    GLB = vm.runInNewContext(code + '\n;GLB', { DataView, Uint8Array, TextDecoder, JSON, Math, Array }),
    raw = fs.readFileSync(path.join(root, 'assets/models', name)),
    g = GLB.parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
    J = g.json,
    nodes = {},
    lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  let tris = 0;
  const walk = (i, at, parent) => {
    const n = J.nodes[i],
      t = n.translation || [0, 0, 0],
      here = at.map((v, k) => v + t[k]),
      prims = n.mesh === undefined ? [] : J.meshes[n.mesh].primitives;
    nodes[n.name] = { node: n, at: here, parent, extras: n.extras || {}, prims };
    for (const p of prims) {
      const a = J.accessors[p.attributes.POSITION];
      tris += J.accessors[p.indices].count / 3;
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], a.min[k] + here[k]);
        hi[k] = Math.max(hi[k], a.max[k] + here[k]);
      }
    }
    for (const c of n.children || []) walk(c, here, n.name);
  };
  for (const i of J.scenes[J.scene || 0].nodes) walk(i, [0, 0, 0], null);
  const scene = J.scenes[J.scene || 0].extras || {};
  /* an accessor's numbers, read out of the file */
  const floats = i => {
    const a = J.accessors[i],
      v = J.bufferViews[a.bufferView],
      n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type],
      at = g.bin.slice((v.byteOffset || 0) + (a.byteOffset || 0)).slice(0, n * 4);
    return new Float32Array(at);
  };
  const whole = i => {
    const a = J.accessors[i],
      v = J.bufferViews[a.bufferView],
      K = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType],
      at = g.bin.slice((v.byteOffset || 0) + (a.byteOffset || 0));
    return new K(at.slice(0, a.count * K.BYTES_PER_ELEMENT));
  };
  return { GLB, J, bin: g.bin, bytes: raw.length, nodes, lo, hi, tris, scene, poses: scene.poses, floats, whole };
}

/* the part `names` as GLB.write takes it — the uv of its plates, read out of the file — and what a word shows:
   the sign in each of its places, by the cell of the picture the place's plate looks at */
function words(F) {
  const E = F.nodes.names.extras,
    uv = F.floats(F.nodes.names.prims[0].attributes.TEXCOORD_0),
    attr = {
      count: uv.length / 2,
      getX: i => uv[i * 2],
      getY: i => uv[i * 2 + 1],
      setXY(i, x, y) {
        uv[i * 2] = x;
        uv[i * 2 + 1] = y;
      },
    },
    mesh = { isMesh: true, geometry: { attributes: { uv: attr } } },
    g = { extras: { names: E }, nodes: { names: { traverse: fn => fn(mesh) } } };
  const shown = word => {
    const W = E.words[word],
      out = Array(W.slots).fill('?'),
      seen = Array(W.slots).fill(0);
    for (let i = 0; i < attr.count; i++) {
      const u = uv[i * 2],
        v = uv[i * 2 + 1],
        slot = Math.floor(u);
      if (-Math.floor(v) !== W.index) continue;
      const row = Math.floor((v - Math.floor(v)) * E.grid[1]),
        sign = E.glyphs[row * E.grid[0] + Math.floor((u - slot) * E.grid[0])];
      /* every corner of a place's plates looks at the same sign */
      if (seen[slot]++ && out[slot] !== sign) throw new Error(word + ': a plate in two cells');
      out[slot] = sign;
    }
    return out.join('');
  };
  return { E, g, shown };
}

test('the F/A-18E made in Blender: the same size, the same parts by name, an axis on each that turns', () => {
  const { MODELS, TYPES } = load(),
    F = file('fa18e.glb'),
    T = TYPES.fa18e,
    N = F.nodes,
    size = F.hi.map((v, i) => v - F.lo[i]);
  /* the file is small enough to be fetched and to live in git */
  expect(F.bytes).toBeLessThan(8e6);
  expect(F.J.buffers.length).toBe(1);
  /* at rest (wings spread, nothing turned) it is the aircraft the deck's rules know, in the same frame */
  expect(Math.abs(size[0] - T.len)).toBeLessThan(0.4);
  /* nothing hangs on it in the file: with a missile on each tip's rail it is as wide as the rules say */
  expect(size[2]).toBeGreaterThan(13.1);
  expect(Math.abs(2 * (N.tipR.at[2] + 0.13) - T.span)).toBeLessThan(0.3);
  expect(size[1]).toBeGreaterThan(4.6);
  expect(size[1]).toBeLessThan(5.0);
  expect(Math.abs(F.lo[1])).toBeLessThan(0.02);
  expect(Math.abs(F.hi[0] - T.len / 2)).toBeLessThan(0.05);
  expect(F.tris).toBeGreaterThan(15000);
  expect(F.tris).toBeLessThan(80000);
  /* every part of the model written as formulas is here, under the same parent (what is fixed is one `body`);
     its tank is a store now, hung on a hard point */
  const M = MODELS.fa18e();
  for (const p of M.parts) {
    if (/^body/.test(p.name) || p.name === 'tank') continue;
    expect(N[p.name], p.name).toBeTruthy();
    if (p.parent && p.parent !== 'body') expect(N[p.name].parent, p.name).toBe(p.parent);
  }
  for (const k in N) {
    const { node, extras, prims } = N[k];
    /* nothing is turned or scaled in the file: a pose is an angle about the part's own axis and no more */
    expect(node.rotation, k).toBeUndefined();
    expect(node.scale, k).toBeUndefined();
    /* a hard point is a place and no more */
    expect(prims.length > 0, k).toBe(!extras.hard);
    for (const p of prims) {
      /* the exporter keeps uv only where the material has a picture to put on them */
      const pic = F.J.materials[p.material].pbrMetallicRoughness.baseColorTexture;
      for (const a of pic ? ['POSITION', 'NORMAL', 'TEXCOORD_0'] : ['POSITION', 'NORMAL'])
        expect(p.attributes[a], k).toBeDefined();
    }
    if (extras.axis) expect(Math.abs(Math.hypot(...extras.axis) - 1), k).toBeLessThan(1e-4);
  }
  /* whatever a pose turns has an axis to turn about, on both sides; the two sides mirror each other */
  const kind = n => n.replace(/[LR]$/, ''),
    turned = new Set();
  expect(F.poses).toEqual(JSON.parse(JSON.stringify(M.poses)));
  for (const k in F.poses) for (const part in F.poses[k]) turned.add(part);
  for (const part of turned) {
    const of = Object.keys(N).filter(n => kind(n) === part);
    expect(of.length, part).toBeGreaterThan(0);
    for (const n of of) expect(N[n].extras.axis, n).toBeDefined();
  }
  for (const k in N) {
    if (!/R$/.test(k)) continue;
    const R = N[k],
      L = N[k.slice(0, -1) + 'L'];
    expect(L, k).toBeTruthy();
    for (let i = 0; i < 3; i++) expect(Math.abs(L.at[i] - R.at[i] * (i === 2 ? -1 : 1)), k).toBeLessThan(1e-3);
  }
  /* folded, it is as wide as the rules say: the hinge's fairing is its widest then */
  expect(Math.abs(N.wingR.at[2] * 2 + 0.1 - T.folded)).toBeLessThan(0.3);
  whole(F, 'fa18e', file('ordnance.glb'));
  /* eleven hard points: the wingtips' fold with the wing and hold from the side */
  expect(F.scene.hard.length).toBe(11);
  expect(N.tipR.parent).toBe('wingR');
  expect(N.tipR.extras.roll).toBe(-90);
  expect(N.tipL.extras.roll).toBe(90);
  expect(N.center.at[2]).toBe(0);
  expect(Object.keys(F.scene.loadouts)).toEqual(['fighter', 'strike', 'tanker', 'clean']);
  /* the words: the game writes its own into them, and writes the old ones back */
  const W = words(F);
  expect(W.shown('number')).toBe('207');
  expect(W.shown('squadron').trim()).toBe('PETRELS');
  expect(W.shown('ship').trim()).toBe('MERIDIAN');
  expect(F.GLB.number(W.g, 315)).toBe(true);
  expect(F.GLB.write(W.g, 'squadron', 'night owls 2')).toBe(true);
  expect(W.shown('number')).toBe('315');
  expect(W.shown('squadron')).toBe('NIGHT OWL');
  expect(W.shown('ship').trim()).toBe('MERIDIAN');
  for (let i = 0; i < 40; i++) F.GLB.number(W.g, (i * 137) % 1000);
  F.GLB.number(W.g, 7);
  expect(W.shown('number')).toBe(' 7 ');
  expect(F.GLB.write(W.g, 'nothing', 'x')).toBe(false);
  const mat = F.J.materials[N.names.prims[0].material];
  expect(mat.pbrMetallicRoughness.baseColorTexture).toBeDefined();
  expect(mat.alphaMode).toBe('BLEND');
});

test('the F/A-18F and the EA-18G: the same aircraft with a second seat; the G has pods where the rails were', () => {
  const E = file('fa18e.glb'),
    ord = file('ordnance.glb');
  for (const [name, hard, sets] of [
    ['fa18f', 11, ['fighter', 'strike', 'tanker', 'clean']],
    ['ea18g', 9, ['jamming', 'escort', 'clean']],
  ]) {
    const F = file(name + '.glb'),
      N = F.nodes;
    whole(F, name, ord);
    /* the same frame, the same length, the same parts that move — and one more to sit in */
    for (let i = 0; i < 2; i++) expect(Math.abs(F.hi[i] - E.hi[i]), name).toBeLessThan(0.05);
    expect(Math.abs(F.lo[0] - E.lo[0]), name).toBeLessThan(0.05);
    for (const k in E.nodes) if (!/^tip/.test(k)) expect(N[k], name + ' ' + k).toBeTruthy();
    expect(F.poses).toEqual(E.poses);
    expect(N.wso, name).toBeTruthy();
    expect(E.nodes.wso).toBeUndefined();
    expect(F.scene.show).toEqual(['pilot', 'wso', 'canopy']);
    /* the canopy is hinged a seat further aft */
    expect(E.nodes.canopy.at[0] - N.canopy.at[0], name).toBeGreaterThan(1);
    expect(F.scene.hard.length, name).toBe(hard);
    expect(Object.keys(F.scene.loadouts), name).toEqual(sets);
    expect(words(F).shown('number'), name).toMatch(/^\d{3}$/);
  }
  /* the pods on the G's wingtips make it wider than the bare wing, and nothing is hung there */
  const G = file('ea18g.glb');
  expect(G.nodes.tipR).toBeUndefined();
  expect(G.hi[2] - E.hi[2]).toBeGreaterThan(0.1);
});

/* a part's points as a pose leaves them: turned about its own axis, where the part stands */
function posed(F, name, deg) {
  const n = F.nodes[name],
    out = [];
  for (const p of n.prims) {
    const a = F.floats(p.attributes.POSITION);
    for (let i = 0; i < a.length; i += 3) {
      out.push(turned([a[i], a[i + 1], a[i + 2]], [0, 0, 0], n.extras.axis, deg).map((v, k) => v + n.at[k]));
    }
  }
  return out;
}

test('the E-2D and the F-35C: their sizes, wings that fold their own ways, what turns', () => {
  const ord = file('ordnance.glb'),
    E = file('e2d.glb'),
    C = file('f35c.glb'),
    size = F => F.hi.map((v, i) => v - F.lo[i]),
    span = (pts, k) => [Math.min(...pts.map(q => q[k])), Math.max(...pts.map(q => q[k]))];
  whole(E, 'e2d', ord);
  whole(C, 'f35c', ord);
  /* the E-2D: 17.6 m long, 24.6 m across, 5.6 m to the top of its dish; the middle of its length at x = 0 */
  expect(Math.abs(size(E)[0] - 17.6)).toBeLessThan(0.2);
  expect(Math.abs(size(E)[2] - 24.56)).toBeLessThan(0.3);
  expect(Math.abs(E.hi[1] - 5.6)).toBeLessThan(0.15);
  expect(Math.abs(E.hi[0] + E.lo[0])).toBeLessThan(0.2);
  expect(E.tris).toBeLessThan(20000);
  /* the dish turns about its mast and is the highest thing on it; the propellers turn about their shafts and
     clear the fuselage and the deck */
  expect(E.nodes.dome.extras.axis).toEqual([0, 1, 0]);
  expect(Math.abs(E.nodes.dome.at[2])).toBeLessThan(1e-6);
  expect(E.nodes.dome.at[1]).toBeGreaterThan(4.9);
  for (const k of ['propL', 'propR']) expect(Math.abs(E.nodes[k].extras.axis[0]), k).toBeGreaterThan(0.999);
  const blades = posed(E, 'propR', 0),
    reach = Math.max(...blades.map(q => Math.hypot(q[1] - E.nodes.propR.at[1], q[2] - E.nodes.propR.at[2])));
  expect(reach).toBeGreaterThan(1.9);
  expect(E.nodes.propR.at[2] - reach).toBeGreaterThan(1.1);
  expect(E.nodes.propR.at[1] - reach).toBeGreaterThan(0.4);
  for (const k of ['wingR', 'flapR', 'ailR', 'gearR', 'noseGear', 'hook']) expect(E.nodes[k], k).toBeTruthy();
  expect(E.nodes.flapR.parent).toBe('wingR');
  expect(E.nodes.ailR.parent).toBe('wingR');
  /* folded, an outer panel lies aft along the fuselage, on its leading edge: beside it and not through it, under
     the dish's height, and the aircraft is less than half as wide (the propellers are then its widest) */
  const back = posed(E, 'wingR', E.poses.parked.wing),
    out = posed(E, 'wingR', 0);
  expect(span(out, 2)[1]).toBeGreaterThan(12.2);
  expect(span(back, 2)[0]).toBeGreaterThan(3.3);
  expect(span(back, 2)[1]).toBeLessThan(5.0);
  expect(span(back, 0)[0]).toBeLessThan(-6.5);
  expect(span(back, 0)[1]).toBeLessThan(1.5);
  expect(span(back, 1)[0]).toBeGreaterThan(1.0);
  expect(span(back, 1)[1]).toBeLessThan(5.0);
  expect(words(E).shown('number')).toBe('600');

  /* the F-35C: 15.7 m long, 13.1 m across, 4.5 m to the fins' tips */
  expect(Math.abs(size(C)[0] - 15.7)).toBeLessThan(0.2);
  expect(Math.abs(size(C)[2] - 13.1)).toBeLessThan(0.3);
  expect(C.hi[1]).toBeGreaterThan(4.2);
  expect(C.hi[1]).toBeLessThan(4.6);
  expect(C.tris).toBeLessThan(20000);
  const parts = ['wing', 'slat', 'slat2', 'flap', 'ail', 'stab', 'rud', 'gear'];
  for (const k of parts) for (const side of 'LR') expect(C.nodes[k + side], k + side).toBeTruthy();
  for (const k of ['noseGear', 'hook', 'pylons', 'names']) expect(C.nodes[k], k).toBeTruthy();
  for (const k of ['ailR', 'slat2R', 'outR']) expect(C.nodes[k].parent, k).toBe('wingR');
  /* folded, its outer panels stand up: 9.5 m across, and no higher than the fins */
  const up = posed(C, 'wingR', C.poses.parked.wing);
  expect(span(up, 2)[1]).toBeLessThan(5.0);
  expect(span(up, 1)[1]).toBeGreaterThan(3.2);
  expect(span(up, 1)[1]).toBeLessThan(C.hi[1]);
  /* it flies clean unless something is hung: the pylons come off, the outer hard points fold with the wing */
  expect(C.scene.show).toEqual(['pylons']);
  expect(C.scene.hard).toEqual(['inL', 'inR', 'midL', 'midR', 'outL', 'outR']);
  expect(Object.keys(C.scene.loadouts)).toEqual(['clean', 'missiles', 'strike']);
  expect(words(C).shown('number')).toBe('410');
});

test('the F-4B: its size, outer wings that fold up, two seats, stores of its own time', () => {
  const ord = file('ordnance60.glb'),
    F = file('f4b.glb'),
    N = F.nodes,
    size = F.hi.map((v, i) => v - F.lo[i]),
    span = (pts, k) => [Math.min(...pts.map(q => q[k])), Math.max(...pts.map(q => q[k]))];
  whole(F, 'f4b', ord);
  /* 17.75 m long, 11.71 m across, 4.96 m to the fin's tip; the middle of its length at x = 0 */
  expect(Math.abs(size[0] - 17.75)).toBeLessThan(0.2);
  expect(Math.abs(size[2] - 11.71)).toBeLessThan(0.3);
  expect(Math.abs(F.hi[1] - 4.96)).toBeLessThan(0.15);
  expect(Math.abs(F.hi[0] + F.lo[0])).toBeLessThan(0.2);
  expect(F.tris).toBeLessThan(25000);
  for (const k of ['wing', 'slat', 'slat2', 'flap', 'ail', 'stab', 'gear']) {
    for (const side of 'LR') expect(N[k + side], k + side).toBeTruthy();
  }
  const one = ['rud', 'noseGear', 'hook', 'canopy', 'canopy2', 'pilot', 'rio', 'pylons', 'names'];
  for (const k of one) expect(N[k], k).toBeTruthy();
  /* the outer panels are parts of their own, from 4.06 m out, each with its leading edge's flap; folded they
     stand up: 8.2 m across, and no higher than the fin */
  expect(N.slat2R.parent).toBe('wingR');
  expect(Math.abs(N.wingR.at[2] - 4.06)).toBeLessThan(0.05);
  const out = posed(F, 'wingR', 0),
    up = posed(F, 'wingR', F.scene.poses.parked.wing);
  expect(span(out, 2)[0]).toBeGreaterThan(4.0);
  expect(span(out, 2)[1]).toBeGreaterThan(5.8);
  /* spread, they lean up */
  expect(span(out, 1)[1] - span(out, 1)[0]).toBeGreaterThan(0.3);
  expect(span(up, 2)[1]).toBeLessThan(4.6);
  expect(span(up, 1)[1]).toBeGreaterThan(2.8);
  expect(span(up, 1)[1]).toBeLessThan(F.hi[1]);
  /* the tailplane leans down and turns whole about an axis that leans with it */
  expect(N.stabR.extras.axis[1]).toBeLessThan(-0.3);
  expect(N.stabR.extras.axis[2]).toBeGreaterThan(0.9);
  const tail = posed(F, 'stabR', 0);
  expect(span(tail, 1)[1] - span(tail, 1)[0]).toBeGreaterThan(0.8);
  /* the wheels fold inward, the nose wheel aft; the hook lies under the tail */
  expect(N.gearR.extras.axis).toEqual([1, 0, 0]);
  expect(Math.abs(N.gearR.at[2] - 2.6)).toBeLessThan(0.3);
  expect(F.scene.poses.flight.noseGear).toBeLessThan(-80);
  expect(N.hook.at[0]).toBeLessThan(-4.5);
  /* two canopies, one behind the other, each on its own hinge; two aboard */
  expect(N.canopy2.at[0]).toBeLessThan(N.canopy.at[0] - 1);
  expect(N.canopy.extras.axis).toEqual([0, 0, 1]);
  expect(F.scene.show).toEqual(['pilot', 'rio', 'canopy', 'canopy2', 'pylons']);
  /* what hangs under it is of its own time: the file names its armory; four wells under the body, a rail on
     either side of each inner pylon, which holds from the side */
  expect(F.scene.armory).toBe('ordnance60');
  const hard = ['center', 'cheekL', 'cheekR', 'inL', 'inR', 'outL', 'outR', 'rail1L', 'rail1R', 'rail2L', 'rail2R'];
  expect(F.scene.hard).toEqual([...hard, 'wellL', 'wellR']);
  expect(Object.keys(F.scene.loadouts)).toEqual(['fighter', 'strike', 'ferry', 'clean']);
  expect(N.rail1R.extras.roll).toBe(90);
  expect(N.rail2R.extras.roll).toBe(-90);
  expect(N.rail1L.extras.roll).toBe(-90);
  expect(N.wellR.at[0]).toBeLessThan(N.cheekR.at[0] - 3);
  for (const k of ['sparrow', 'winder', 'mk82', 'bombs3', 'tank370', 'tank600', 'jampod', 'buddy60', 'torpedo']) {
    expect(ord.nodes[k].extras.hang, k).toHaveLength(2);
    expect(ord.nodes[k].extras.axis, k).toEqual([1, 0, 0]);
  }
  expect(ord.scene.show).toEqual([
    'sparrow',
    'winder',
    'mk82',
    'bombs3',
    'tank370',
    'tank600',
    'jampod',
    'buddy60',
    'torpedo',
  ]);
  /* nothing of them moves: they lie in their cradles, on the deck */
  expect(ord.tris).toBeLessThan(6600);
  expect(ord.bytes).toBeLessThan(5e5);
  expect(Math.abs(ord.lo[1])).toBeLessThan(0.02);
  expect(ord.nodes.tank600.parent).toBe('stand');
  expect(words(F).shown('number')).toBe('204');
  expect(words(F).shown('squadron').trim()).toBe('SKUAS');
});

test('the A-6A: its size, outer wings that fold up and inward, two seats side by side, a canopy that slides', () => {
  const ord = file('ordnance60.glb'),
    F = file('a6a.glb'),
    N = F.nodes,
    size = F.hi.map((v, i) => v - F.lo[i]),
    span = (pts, k) => [Math.min(...pts.map(q => q[k])), Math.max(...pts.map(q => q[k]))];
  whole(F, 'a6a', ord);
  /* 16.69 m long, 16.15 m across, 4.93 m to the fin's tip; the middle of its length at x = 0 */
  expect(Math.abs(size[0] - 16.69)).toBeLessThan(0.2);
  expect(Math.abs(size[2] - 16.15)).toBeLessThan(0.3);
  expect(Math.abs(F.hi[1] - 4.93)).toBeLessThan(0.15);
  expect(Math.abs(F.hi[0] + F.lo[0])).toBeLessThan(0.2);
  expect(F.tris).toBeLessThan(25000);
  for (const k of ['wing', 'slat', 'slat2', 'flap', 'flap2', 'brakeUp', 'brakeDn', 'stab', 'gear']) {
    for (const side of 'LR') expect(N[k + side], k + side).toBeTruthy();
  }
  for (const k of ['rud', 'noseGear', 'bar', 'hook', 'canopy', 'pilot', 'bn', 'pylons', 'names'])
    expect(N[k], k).toBeTruthy();
  /* it rolled by spoilers: no ailerons. The outer panels are parts of their own, from 3.86 m out, and carry
     their own slat, flap and the two leaves of the brake at the tip */
  expect(N.ailR).toBeUndefined();
  for (const k of ['slat2R', 'flap2R', 'brakeUpR', 'brakeDnR']) expect(N[k].parent, k).toBe('wingR');
  expect(Math.abs(N.wingR.at[2] - 3.86)).toBeLessThan(0.05);
  /* folded they lean in over the body: 7.7 m across, and higher than the fin */
  const out = posed(F, 'wingR', 0),
    up = posed(F, 'wingR', F.scene.poses.parked.wing);
  expect(span(out, 2)[1]).toBeGreaterThan(8);
  expect(span(up, 2)[1]).toBeLessThan(4.1);
  expect(span(up, 2)[0]).toBeGreaterThan(1.2);
  expect(span(up, 2)[0]).toBeLessThan(2.6);
  expect(span(up, 1)[1]).toBeGreaterThan(F.hi[1]);
  /* the brake's leaves open away from each other */
  expect(F.scene.poses.landing.brakeUp).toBeLessThan(-30);
  expect(F.scene.poses.landing.brakeDn).toBeGreaterThan(30);
  const leaf = posed(F, 'brakeUpR', F.scene.poses.landing.brakeUp),
    flat = posed(F, 'brakeUpR', 0);
  expect(span(leaf, 1)[1]).toBeGreaterThan(span(flat, 1)[1] + 0.3);
  /* the canopy slides aft along the body, which stands nose high on deck: its pose is meters */
  expect(N.canopy.extras.slide).toBeTruthy();
  expect(N.canopy.extras.axis[0]).toBeLessThan(-0.99);
  expect(N.canopy.extras.axis[1]).toBeLessThan(-0.02);
  expect(N.canopy.extras.axis[1]).toBeGreaterThan(-0.06);
  expect(Math.abs(N.canopy.extras.axis[2])).toBeLessThan(1e-6);
  /* nose high: the nose leg is a long one, and the wing's fold leans with the body */
  expect(N.noseGear.at[1]).toBeGreaterThan(1.05);
  expect(N.wingR.extras.axis[1]).toBeLessThan(-0.02);
  expect(F.scene.poses.open.canopy).toBeGreaterThan(1);
  expect(F.scene.poses.open.canopy).toBeLessThan(2);
  /* two aboard, side by side: the pilot to port */
  const seat = k => {
    const a = F.J.accessors[N[k].prims[0].attributes.POSITION];
    return (a.min[2] + a.max[2]) / 2 + N[k].at[2];
  };
  expect(seat('pilot')).toBeLessThan(-0.25);
  expect(seat('bn')).toBeGreaterThan(0.25);
  expect(F.scene.show).toEqual(['pilot', 'bn', 'canopy', 'pylons']);
  /* launched by its nose wheel: the bar is the nose leg's; in flight the wheels are not seen */
  expect(N.bar.parent).toBe('noseGear');
  expect(F.scene.poses.launch.bar).toBeGreaterThan(10);
  expect(F.scene.hidden.flight).toEqual(['noseGear', 'bar', 'gearL', 'gearR']);
  expect(Math.abs(N.gearR.extras.axis[1])).toBeGreaterThan(0.3);
  /* five places for stores: two under each inner wing, inside the fold, and one under the body */
  expect(F.scene.armory).toBe('ordnance60');
  expect(F.scene.hard).toEqual(['center', 'inL', 'inR', 'outL', 'outR']);
  expect(Object.keys(F.scene.loadouts)).toEqual(['strike', 'heavy', 'ferry', 'clean']);
  expect(N.outR.at[2]).toBeGreaterThan(N.inR.at[2] + 0.8);
  expect(N.outR.at[2]).toBeLessThan(3.86);
  expect(Math.abs(N.center.at[2])).toBeLessThan(1e-6);
  expect(words(F).shown('number')).toBe('504');
  expect(words(F).shown('squadron').trim()).toBe('BITTERNS');
});

test('the EA-6A: the A-6A with a pod on its fin, pods of its own trade and another squadron', () => {
  const ord = file('ordnance60.glb'),
    A = file('a6a.glb'),
    F = file('ea6a.glb'),
    N = F.nodes,
    size = F.hi.map((v, i) => v - F.lo[i]);
  whole(F, 'ea6a', ord);
  /* the pod stands on the fin's top and reaches aft of the tail: 16.9 m long, 5.25 m high; as wide as the A-6A */
  expect(Math.abs(size[0] - 16.9)).toBeLessThan(0.2);
  expect(Math.abs(size[2] - 16.15)).toBeLessThan(0.3);
  expect(F.hi[1]).toBeGreaterThan(A.hi[1] + 0.2);
  expect(F.hi[1]).toBeLessThan(5.3);
  expect(Math.abs(F.hi[0] + F.lo[0])).toBeLessThan(0.2);
  expect(F.tris).toBeLessThan(25000);
  /* the same parts on the same places (its middle is 0.1 m further aft, as it is longer), the same poses */
  expect(Object.keys(N).sort()).toEqual(Object.keys(A.nodes).sort());
  for (const k of Object.keys(N)) {
    expect(N[k].parent, k).toBe(A.nodes[k].parent);
    const dx = N[k].at[0] - A.nodes[k].at[0];
    /* (a part with no pivot of its own stands at the model's middle in both) */
    expect(Math.min(Math.abs(dx - 0.105), Math.abs(dx)), k).toBeLessThan(1e-3);
    for (const i of [1, 2]) expect(Math.abs(N[k].at[i] - A.nodes[k].at[i]), k).toBeLessThan(1e-3);
  }
  expect(Object.keys(F.scene.poses)).toEqual(Object.keys(A.scene.poses));
  for (const [name, pose] of Object.entries(F.scene.poses)) {
    expect(Object.keys(pose), name).toEqual(Object.keys(A.scene.poses[name]));
    for (const k of Object.keys(pose))
      expect(Math.abs(pose[k] - A.scene.poses[name][k]), name + ' ' + k).toBeLessThan(0.01);
  }
  expect(F.scene.hidden).toEqual(A.scene.hidden);
  expect(F.scene.show).toEqual(A.scene.show);
  expect(F.scene.hard).toEqual(A.scene.hard);
  /* it carries no bombs: pods that jam and tanks, out of the same file */
  expect(F.scene.armory).toBe('ordnance60');
  expect(Object.keys(F.scene.loadouts)).toEqual(['jamming', 'escort', 'clean']);
  for (const set of Object.values(F.scene.loadouts)) {
    for (const k of Object.values(set)) expect(['jampod', 'tank370']).toContain(k);
  }
  expect(words(F).shown('number')).toBe('613');
  expect(words(F).shown('squadron').trim()).toBe('WRYNECKS');
});

test('the A-4E: its size, a wing that does not fold, slats that slide, and long legs that stand it nose high', () => {
  const ord = file('ordnance60.glb'),
    F = file('a4e.glb'),
    N = F.nodes,
    P = F.scene.poses,
    size = F.hi.map((v, i) => v - F.lo[i]),
    span = (pts, k) => [Math.min(...pts.map(q => q[k])), Math.max(...pts.map(q => q[k]))];
  whole(F, 'a4e', ord);
  /* 12.22 m long with its probe 0.7 m ahead of the nose: as it stands, nose up, 13.26 m from the probe's tip to
     the fin's; 8.38 m across, 4.57 m to the fin's top */
  expect(Math.abs(size[0] - 13.26)).toBeLessThan(0.2);
  expect(Math.abs(size[2] - 8.38)).toBeLessThan(0.1);
  expect(Math.abs(F.hi[1] - 4.57)).toBeLessThan(0.1);
  expect(Math.abs(F.hi[0] + F.lo[0])).toBeLessThan(0.3);
  expect(F.tris).toBeLessThan(25000);
  for (const k of ['wing', 'slat', 'flap', 'ail', 'stab', 'brake', 'gear']) {
    for (const side of 'LR') expect(N[k + side], k + side).toBeTruthy();
  }
  for (const k of ['rud', 'noseGear', 'hook', 'canopy', 'pilot', 'pylons', 'names']) expect(N[k], k).toBeTruthy();
  /* the wing is a part of its own from the body's side out, with what moves on it, and no pose folds it */
  expect(Math.abs(N.wingR.at[2] - 0.62)).toBeLessThan(0.01);
  for (const k of ['slatR', 'flapR', 'ailR']) expect(N[k].parent, k).toBe('wingR');
  for (const k in P) expect(P[k].wing, k).toBeUndefined();
  /* the slats hang open on deck: they slide forward, down and out along the leading edge's normal; shut in flight */
  for (const [k, out] of [
    ['slatR', 1],
    ['slatL', -1],
  ]) {
    expect(N[k].extras.slide, k).toBeTruthy();
    expect(N[k].extras.axis[0], k).toBeGreaterThan(0.6);
    expect(N[k].extras.axis[1], k).toBeLessThan(-0.15);
    expect(N[k].extras.axis[2] * out, k).toBeGreaterThan(0.5);
  }
  expect(P.parked.slat).toBeGreaterThan(0.05);
  expect(P.parked.slat).toBeLessThan(0.3);
  expect(P.flight.slat).toBeUndefined();
  /* a split flap goes down, a brake opens out of the body's side, the canopy opens upward about its rear */
  const low = k => span(posed(F, 'flapR', k), 1)[0];
  expect(low(P.landing.flap)).toBeLessThan(low(0) - 0.25);
  const wide = k => span(posed(F, 'brakeR', k), 2)[1];
  expect(wide(P.landing.brake)).toBeGreaterThan(wide(0) + 0.4);
  const port = k => span(posed(F, 'brakeL', k), 2)[0];
  expect(port(P.landing.brake)).toBeLessThan(port(0) - 0.4);
  const high = k => span(posed(F, 'canopy', k), 1)[1];
  expect(high(P.open.canopy)).toBeGreaterThan(high(0) + 0.4);
  /* it stands nose high, turned whole about its main wheels: the rudder's hinge leans aft, the nose leg is a
     long one, and every hard point says how far a store's nose is lifted */
  expect(N.rud.extras.axis[0]).toBeLessThan(-0.1);
  expect(N.rud.extras.axis[0]).toBeGreaterThan(-0.13);
  expect(N.rud.extras.axis[1]).toBeGreaterThan(0.99);
  expect(N.noseGear.at[1]).toBeGreaterThan(1.4);
  expect(N.noseGear.at[1]).toBeGreaterThan(N.gearR.at[1] + 0.25);
  for (const k of F.scene.hard) expect(Math.abs(N[k].extras.pitch - 6.5), k).toBeLessThan(0.01);
  /* a bridle launched it: no bar. In flight the wheels are not seen */
  expect(N.bar).toBeUndefined();
  expect(F.scene.hidden.flight).toEqual(['noseGear', 'gearL', 'gearR']);
  expect(F.scene.show).toEqual(['pilot', 'canopy', 'pylons']);
  /* five places for stores, and the 1960s' own stores: as a tanker it carries the pod on its center line */
  expect(F.scene.armory).toBe('ordnance60');
  expect(F.scene.hard).toEqual(['center', 'inL', 'inR', 'outL', 'outR']);
  expect(Object.keys(F.scene.loadouts)).toEqual(['strike', 'bombs', 'tanker', 'clean']);
  for (const set of Object.values(F.scene.loadouts)) {
    for (const k of Object.values(set)) expect(ord.nodes[k], k).toBeTruthy();
  }
  expect(F.scene.loadouts.tanker.center).toBe('buddy60');
  expect(N.outR.at[2]).toBeGreaterThan(N.inR.at[2] + 1);
  expect(Math.abs(N.center.at[2])).toBeLessThan(1e-6);
  expect(words(F).shown('number')).toBe('307');
  expect(words(F).shown('squadron').trim()).toBe('PLOVERS');
});

test('the E-1B: its size, a fixed radome, wings that fold aft beside the fins, propellers of three blades', () => {
  const ord = file('ordnance60.glb'),
    F = file('e1b.glb'),
    N = F.nodes,
    P = F.scene.poses,
    size = F.hi.map((v, i) => v - F.lo[i]),
    span = (pts, k) => [Math.min(...pts.map(q => q[k])), Math.max(...pts.map(q => q[k]))];
  whole(F, 'e1b', ord);
  /* 13.56 m long along its own line: as it stands, nose up, 13.65 m from the nose to the fins; 22.04 m across,
     5.05 m to the radome's top; the middle of its length at x = 0 */
  expect(Math.abs(size[0] - 13.65)).toBeLessThan(0.15);
  expect(Math.abs(size[2] - 22.04)).toBeLessThan(0.15);
  expect(Math.abs(F.hi[1] - 5.05)).toBeLessThan(0.12);
  expect(Math.abs(F.hi[0] + F.lo[0])).toBeLessThan(0.15);
  expect(F.tris).toBeLessThan(25000);
  for (const k of ['wing', 'flap', 'ail', 'prop', 'gear']) {
    for (const side of 'LR') expect(N[k + side], k + side).toBeTruthy();
  }
  for (const k of ['radome', 'noseGear', 'hook', 'names']) expect(N[k], k).toBeTruthy();
  expect(N.flapR.parent).toBe('wingR');
  expect(N.ailR.parent).toBe('wingR');
  /* the radome is a part of its own that nothing turns (the aerial turns inside it), of a material of its own:
     no skin paints it */
  expect(N.radome.extras.axis).toBeUndefined();
  for (const k in P) expect(P[k].radome, k).toBeUndefined();
  for (const p of N.radome.prims) expect(F.J.materials[p.material].name).toBe('dome');
  /* it stands nose high, turned whole about its main wheels: the propellers' shafts point a little upward. Three
     blades each, clear of the fuselage and of the deck */
  for (const k of ['propL', 'propR']) {
    const [ax, ay] = N[k].extras.axis;
    expect(Math.abs(ax), k).toBeGreaterThan(0.99);
    expect(ay / ax, k).toBeGreaterThan(0.05);
    expect(ay / ax, k).toBeLessThan(0.08);
  }
  const blades = posed(F, 'propR', 0),
    reach = Math.max(...blades.map(q => Math.hypot(q[1] - N.propR.at[1], q[2] - N.propR.at[2])));
  expect(reach).toBeGreaterThan(1.55);
  expect(reach).toBeLessThan(1.75);
  expect(N.propR.at[2] - reach).toBeGreaterThan(1.0);
  expect(N.propR.at[1] - reach).toBeGreaterThan(0.4);
  const third = posed(F, 'propR', 120);
  for (const k of [1, 2]) {
    for (const i of [0, 1]) expect(Math.abs(span(third, k)[i] - span(blades, k)[i]), 'blades ' + k).toBeLessThan(0.02);
  }
  /* folded, an outer panel lies aft along the fuselage on its leading edge: beside it and not through it, its
     tip by the fins and higher than its root, under the radome's top; the aircraft is then 9.4 m wide */
  const back = posed(F, 'wingR', P.parked.wing),
    out = posed(F, 'wingR', 0);
  expect(span(out, 2)[1]).toBeGreaterThan(10.95);
  expect(Math.abs(N.wingR.at[2] - 4.2)).toBeLessThan(0.01);
  expect(span(back, 2)[0]).toBeGreaterThan(3.3);
  expect(span(back, 2)[1]).toBeLessThan(4.8);
  expect(span(back, 0)[0]).toBeLessThan(-5.0);
  expect(span(back, 0)[0]).toBeGreaterThan(F.lo[0]);
  expect(span(back, 1)[1]).toBeGreaterThan(4.3);
  expect(span(back, 1)[1]).toBeLessThan(F.hi[1]);
  expect(span(back, 1)[0]).toBeGreaterThan(1.4);
  /* in flight the wheels are not seen; it carries nothing under its wings */
  expect(F.scene.hidden.flight).toEqual(['noseGear', 'gearL', 'gearR']);
  expect((F.scene.hard || []).length).toBe(0);
  expect(Object.keys(F.scene.loadouts || {}).length).toBe(0);
  expect(words(F).shown('number')).toBe('711');
  expect(words(F).shown('squadron').trim()).toBe('LAPWINGS');
});

test('the KA-3B: its size, wings that fold over its back, a fin that folds, slats that slide', () => {
  const F = file('ka3b.glb'),
    N = F.nodes,
    P = F.scene.poses,
    size = F.hi.map((v, i) => v - F.lo[i]),
    span = (pts, k) => [Math.min(...pts.map(q => q[k])), Math.max(...pts.map(q => q[k]))];
  whole(F, 'ka3b');
  /* 23.3 m from the probe's tip to the fin as it stands, nose up; 22.1 m across, 7.0 m to the fin's top; the
     middle of its length at x = 0 */
  expect(Math.abs(size[0] - 23.3)).toBeLessThan(0.2);
  expect(Math.abs(size[2] - 22.1)).toBeLessThan(0.1);
  expect(Math.abs(F.hi[1] - 6.98)).toBeLessThan(0.1);
  expect(Math.abs(F.hi[0] + F.lo[0])).toBeLessThan(0.05);
  expect(F.tris).toBeLessThan(25000);
  for (const k of ['wing', 'slat', 'slat2', 'flap', 'ail', 'brake', 'gear']) {
    for (const side of 'LR') expect(N[k + side], k + side).toBeTruthy();
  }
  for (const k of ['fin', 'rud', 'noseGear', 'hook', 'glass', 'pilot', 'bn', 'names']) expect(N[k], k).toBeTruthy();
  expect(N.slat2R.parent).toBe('wingR');
  expect(N.ailR.parent).toBe('wingR');
  expect(N.rud.parent).toBe('fin');
  /* the outer panels are parts of their own: their hinge runs aft and inboard, square to the swept leading edge,
     and folded a panel lies over the inner wing, its tip near the fuselage and well above it, under the fin's top;
     the aircraft is then two thirds as wide */
  const [ax, ay, az] = N.wingR.extras.axis;
  expect(ax).toBeLessThan(-0.75);
  expect(az).toBeLessThan(-0.5);
  expect(Math.abs(ay)).toBeLessThan(0.1);
  const out = posed(F, 'wingR', 0),
    over = posed(F, 'wingR', P.parked.wing);
  expect(span(out, 2)[1]).toBeGreaterThan(11.0);
  expect(span(out, 2)[0]).toBeGreaterThan(6.2);
  expect(span(over, 2)[0]).toBeGreaterThan(2.0);
  expect(span(over, 2)[0]).toBeLessThan(3.0);
  expect(span(over, 2)[1]).toBeLessThan(7.5);
  expect(span(over, 1)[1]).toBeGreaterThan(5.0);
  expect(span(over, 1)[1]).toBeLessThan(5.8);
  expect(span(over, 1)[0]).toBeGreaterThan(span(out, 1)[0] + 0.3);
  /* the fin folds to starboard about a hinge along the fuselage, and lies over the tailplane; the rudder goes
     with it. The aircraft is then no higher than its folded wings */
  expect(N.fin.extras.axis[0]).toBeGreaterThan(0.99);
  expect(P.stowed.fin).toBeGreaterThan(60);
  expect(P.parked.fin).toBeUndefined();
  const up = posed(F, 'fin', 0),
    down = posed(F, 'fin', P.stowed.fin);
  expect(span(up, 1)[1]).toBeGreaterThan(6.9);
  expect(span(down, 1)[1]).toBeLessThan(4.8);
  expect(span(down, 2)[1]).toBeGreaterThan(2.8);
  expect(span(down, 2)[0]).toBeGreaterThan(-0.2);
  /* the slats hang open on deck: they slide forward, down and out along the leading edge's normal; shut in flight */
  for (const [k, side] of [
    ['slatR', 1],
    ['slatL', -1],
    ['slat2R', 1],
    ['slat2L', -1],
  ]) {
    expect(N[k].extras.slide, k).toBeTruthy();
    expect(N[k].extras.axis[0], k).toBeGreaterThan(0.6);
    expect(N[k].extras.axis[1], k).toBeLessThan(-0.15);
    expect(N[k].extras.axis[2] * side, k).toBeGreaterThan(0.5);
  }
  expect(P.parked.slat).toBeGreaterThan(0.05);
  expect(P.parked.slat2).toBe(P.parked.slat);
  expect(P.flight.slat).toBeUndefined();
  /* a flap goes down, a brake opens out of the body's side, the hook comes down */
  const low = (k, deg) => span(posed(F, k, deg), 1)[0];
  expect(low('flapR', P.landing.flap)).toBeLessThan(low('flapR', 0) - 0.25);
  expect(low('hook', P.landing.hook)).toBeLessThan(low('hook', 0) - 0.8);
  expect(span(posed(F, 'brakeR', P.landing.brake), 2)[1]).toBeGreaterThan(span(posed(F, 'brakeR', 0), 2)[1] + 1);
  expect(span(posed(F, 'brakeL', P.landing.brake), 2)[0]).toBeLessThan(span(posed(F, 'brakeL', 0), 2)[0] - 1);
  /* it stands nose high, turned whole about its main wheels: the fin's hinge leans up toward the nose */
  expect(N.fin.extras.axis[1] / N.fin.extras.axis[0]).toBeGreaterThan(0.07);
  expect(N.fin.extras.axis[1] / N.fin.extras.axis[0]).toBeLessThan(0.09);
  /* a bridle launched it: no bar. In flight the wheels are not seen; it carries nothing under its wings */
  expect(N.bar).toBeUndefined();
  expect(F.scene.hidden.flight).toEqual(['noseGear', 'gearL', 'gearR']);
  expect(F.scene.show).toEqual(['pilot', 'bn']);
  expect((F.scene.hard || []).length).toBe(0);
  expect(Object.keys(F.scene.loadouts || {}).length).toBe(0);
  expect(words(F).shown('number')).toBe('610');
  expect(words(F).shown('squadron').trim()).toBe('FULMARS');
});

test('a skin in layers: the livery is a picture of its own, and another can take its place', () => {
  const be = (raw, i) => ((raw[i] << 24) | (raw[i + 1] << 16) | (raw[i + 2] << 8) | raw[i + 3]) >>> 0,
    size = raw => [be(raw, 16), be(raw, 20)],
    other = /glass|window|canopy|rubber|hub|blade|spinner|dome|marks|lamp/,
    show = fs.readFileSync(path.join(root, 'js/show.js'), 'utf8');
  for (const name of [
    'fa18e',
    'fa18f',
    'ea18g',
    'f35c',
    'e2d',
    'f4b',
    'a6a',
    'ea6a',
    'a4e',
    'e1b',
    'sh3a',
    'ka3b',
    'mh60s',
  ]) {
    const F = file(name + '.glb'),
      paint = F.J.materials.filter(m => m.name === 'paint');
    expect(paint.length, name).toBe(1);
    /* the base color's picture is the paint alone; the wear it is multiplied by is the occlusion's picture,
       and the material says how strong it is */
    const base = paint[0].pbrMetallicRoughness.baseColorTexture,
      wear = paint[0].occlusionTexture;
    expect(base, name).toBeDefined();
    expect(wear, name).toBeDefined();
    expect(F.J.textures[base.index].source, name).not.toBe(F.J.textures[wear.index].source);
    expect(paint[0].extras.wear, name).toBeGreaterThan(1);
    /* nothing else is in the skin's pictures: glass, wheels, propellers, the dish, the words have materials of
       their own, so a skin changes the paint and no more */
    for (const k in F.nodes) {
      for (const p of F.nodes[k].prims) {
        const m = F.J.materials[p.material];
        if (other.test(m.name)) expect(m === paint[0], name + ' ' + m.name).toBe(false);
      }
    }
    /* the livery as a file, for whoever paints another: a square PNG */
    const png = fs.readFileSync(path.join(root, 'assets/skins', name + '.png'));
    expect([png[1], png[2], png[3]], name).toEqual([80, 78, 71]);
    expect(size(png)[0], name).toBe(size(png)[1]);
    expect(size(png)[0], name).toBeGreaterThan(1023);
  }
  /* every skin the showroom offers is a file of the same size as the model's own livery */
  const offered = show.match(/assets\/skins\/\w+\.png/g) || [];
  expect(offered.length).toBeGreaterThan(0);
  for (const at of offered) {
    const own = fs.readFileSync(path.join(root, 'assets/skins', at.replace(/.*\/|_\w+\.png$/g, '') + '.png')),
      its = fs.readFileSync(path.join(root, at));
    expect(size(its), at).toEqual(size(own));
  }
});

/* what every file made in Blender keeps to, whatever it shows: the showroom and the game read no more than this */
function whole(F, name, ord) {
  const N = F.nodes,
    kind = n => n.replace(/[LR]$/, ''),
    S = F.scene;
  expect(F.bytes, name).toBeLessThan(4e6);
  expect(F.J.buffers.length, name).toBe(1);
  /* it stands on the deck */
  expect(Math.abs(F.lo[1]), name).toBeLessThan(0.02);
  for (const k in N) {
    const { node, extras, prims } = N[k];
    expect(node.rotation, k).toBeUndefined();
    expect(node.scale, k).toBeUndefined();
    expect(prims.length > 0, k).toBe(!extras.hard);
    for (const p of prims) {
      expect(p.attributes.POSITION, k).toBeDefined();
      expect(p.attributes.NORMAL, k).toBeDefined();
    }
    if (extras.axis) expect(Math.abs(Math.hypot(...extras.axis) - 1), k).toBeLessThan(1e-4);
  }
  /* a pose names parts that are there — by the kind or by the whole name — and each has an axis */
  expect(Object.keys(S.poses).length, name).toBeGreaterThan(0);
  for (const k in S.poses) {
    for (const part in S.poses[k]) {
      const of = Object.keys(N).filter(n => n === part || kind(n) === part);
      expect(of.length, name + ' ' + part).toBeGreaterThan(0);
      for (const n of of) expect(N[n].extras.axis, n).toBeDefined();
    }
  }
  for (const k in S.hidden || {}) {
    for (const n of S.hidden[k]) expect(N[n], name + ' ' + n).toBeTruthy();
  }
  for (const n of S.show || []) expect(N[n], name + ' ' + n).toBeTruthy();
  /* a color to choose is six hex digits, for a material the file has */
  for (const m in S.tints || {}) {
    expect(
      F.J.materials.some(q => q.name === m),
      name + ' ' + m
    ).toBe(true);
    for (const c in S.tints[m]) expect(S.tints[m][c], c).toMatch(/^[0-9a-f]{6}$/);
  }
  /* the two sides mirror each other */
  for (const k in N) {
    if (!/R$/.test(k)) continue;
    const R = N[k],
      L = N[k.slice(0, -1) + 'L'];
    expect(L, k).toBeTruthy();
    for (let i = 0; i < 3; i++) expect(Math.abs(L.at[i] - R.at[i] * (i === 2 ? -1 : 1)), k).toBeLessThan(1e-3);
  }
  /* the words it shows: each has its own number, its text fits its places, and its signs are in the picture —
     which holds every sign in its grid; the plates show what the file says they show */
  if (N.names) {
    const W = words(F),
      E = W.E;
    expect(E.glyphs.length, name).toBeLessThan(E.grid[0] * E.grid[1] + 1);
    expect(E.glyphs[0], name).toBe(' ');
    const all = Object.keys(E.words);
    expect(new Set(all.map(k => E.words[k].index)).size, name).toBe(all.length);
    for (const k of all) {
      expect(E.words[k].text.length, name + ' ' + k).toBe(E.words[k].slots);
      expect(W.shown(k), name + ' ' + k).toBe(E.words[k].text);
    }
  }
  /* what can hang under it: every hard point is a node, every set names hard points — by the kind or by the
     whole name — and stores the weapons' file has */
  for (const h of S.hard || []) expect(N[h] && N[h].extras.hard, name + ' ' + h).toBeTruthy();
  for (const set in S.loadouts || {}) {
    for (const at in S.loadouts[set]) {
      const of = (S.hard || []).filter(h => h === at || kind(h) === at);
      expect(of.length, name + ' ' + set + ' ' + at).toBeGreaterThan(0);
      expect(ord.nodes[S.loadouts[set][at]].extras.hang, name + ' ' + set + ' ' + at).toBeDefined();
    }
  }
}

/* a point turned about an axis through a pivot, degrees */
function turned(p, pivot, axis, deg) {
  const a = (deg * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    v = p.map((x, i) => x - pivot[i]),
    d = v[0] * axis[0] + v[1] * axis[1] + v[2] * axis[2],
    x = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]];
  return v.map((q, i) => pivot[i] + q * c + x[i] * s + axis[i] * d * (1 - c));
}

test('the MH-60S: the mast where the rules have it, rotors that turn, doors that slide', () => {
  const { TYPES } = load(),
    F = file('mh60s.glb'),
    T = TYPES.mh60,
    N = F.nodes;
  whole(F, 'mh60s');
  expect(F.tris).toBeGreaterThan(8000);
  expect(F.tris).toBeLessThan(60000);
  /* the frame is the game's: the mast at the origin, the tail as far behind it as the type's length leaves */
  expect(Math.hypot(N.rotor.at[0], N.rotor.at[2])).toBeLessThan(1e-3);
  expect(N.rotor.extras.axis).toEqual([0, 1, 0]);
  expect(F.lo[0]).toBeGreaterThan(-(T.len - T.rotor) - 0.2);
  expect(F.lo[0]).toBeLessThan(-(T.len - T.rotor) + 0.8);
  expect(F.hi[1]).toBeGreaterThan(4.6);
  expect(F.hi[1]).toBeLessThan(5.3);
  /* at rest the four blades stand at 45° to the fuselage: each reaches 0.7 of the rotor's radius ahead or astern
     and abeam. Each is a part of the rotor on a hinge of its own, and folded its tip lies aft beside the tail */
  const fold = F.scene.poses.folded;
  for (let k = 1; k <= 4; k++) {
    const B = N['blade' + k],
      box = B.prims.map(p => F.J.accessors[p.attributes.POSITION]),
      tip = [0, 1, 2].map(i => {
        const lo = Math.min(...box.map(a => a.min[i])),
          hi = Math.max(...box.map(a => a.max[i]));
        return B.at[i] + (-lo > hi ? lo : hi);
      });
    expect(B.parent, 'blade' + k).toBe('rotor');
    for (const i of [0, 2]) {
      expect(Math.abs(tip[i]) / T.rotor, 'blade' + k).toBeGreaterThan(0.67);
      expect(Math.abs(tip[i]) / T.rotor, 'blade' + k).toBeLessThan(0.76);
    }
    expect(fold['blade' + k], 'blade' + k).toBeGreaterThan(20);
    const far = turned([tip[0], B.at[1], tip[2]], B.at, B.extras.axis, fold['blade' + k]);
    expect(far[0], 'blade' + k).toBeLessThan(-5);
    expect(Math.abs(far[2]), 'blade' + k).toBeLessThan(2.6);
    expect(Math.abs(far[1] - B.at[1]), 'blade' + k).toBeLessThan(0.5);
  }
  /* the tail rotor stands on the pylon's starboard side, tilted; the doors slide aft, both the same way */
  expect(N.tailRotor.at[0]).toBeLessThan(-9);
  expect(N.tailRotor.at[2]).toBeGreaterThan(0.2);
  expect(N.tailRotor.extras.axis[1]).toBeGreaterThan(0.2);
  for (const d of ['doorL', 'doorR']) {
    expect(N[d].extras.slide, d).toBeTruthy();
    expect(N[d].extras.axis, d).toEqual([-1, 0, 0]);
  }
  expect(F.scene.poses.open.door).toBeGreaterThan(1);
  for (const k of ['glass', 'crew', 'stab', 'names']) expect(N[k], k).toBeTruthy();
  /* the cabin's door begins at the main leg, as the UH-60's does (the wheel stands 1.16 m ahead of the mast, the
     leg's top under the gunner's window just ahead of the door): closed, the door's front edge is within a step
     of the wheel, and open it has slid aft */
  const door = F.J.accessors[N.doorR.prims[0].attributes.POSITION];
  expect(N.doorR.at[0] + door.max[0]).toBeLessThan(1.4);
  expect(N.doorR.at[0] + door.max[0]).toBeGreaterThan(1.0);
  expect(words(F).shown('number')).toBe('61');
});

test('the SH-3A: the mast at the origin, five blades and a tail that fold, a door that slides', () => {
  const F = file('sh3a.glb'),
    N = F.nodes,
    P = F.scene.poses,
    span = (pts, k) => [Math.min(...pts.map(q => q[k])), Math.max(...pts.map(q => q[k]))],
    still = name => {
      const out = [];
      for (const p of N[name].prims) {
        const a = F.floats(p.attributes.POSITION);
        for (let i = 0; i < a.length; i += 3) out.push([0, 1, 2].map(k => a[i + k] + N[name].at[k]));
      }
      return out;
    };
  whole(F, 'sh3a', file('ordnance60.glb'));
  expect(F.tris).toBeLessThan(25000);
  /* the frame is a helicopter's: the mast at the origin, its shaft leaning a little forward. 16.69 m of
     fuselage, the nose 5.09 m ahead of the mast; 5.13 m to the top of the rotor head's dome */
  expect(Math.hypot(N.rotor.at[0], N.rotor.at[2])).toBeLessThan(1e-3);
  expect(N.rotor.extras.axis[0]).toBeGreaterThan(0.03);
  expect(N.rotor.extras.axis[1]).toBeGreaterThan(0.99);
  const nose = span(still('body'), 0)[1],
    tail = span(still('pylon'), 0)[0];
  expect(Math.abs(nose - 5.09)).toBeLessThan(0.05);
  expect(Math.abs(nose - tail - 16.69)).toBeLessThan(0.15);
  expect(Math.abs(span(still('rotor'), 1)[1] - 5.13)).toBeLessThan(0.1);
  /* the tail rotor stands higher still: its tip is the top of the whole aircraft */
  expect(F.hi[1]).toBeGreaterThan(5.3);
  expect(F.hi[1]).toBeLessThan(5.9);
  /* five blades of a rotor 18.9 m across, each a part of the rotor on a hinge of its own; the first stands aft
     over the tail and stays there, the other four fold back to lie beside it, over the boom */
  const fold = P.folded;
  expect(fold.blade1).toBeUndefined();
  for (let k = 1; k <= 5; k++) {
    const B = N['blade' + k],
      box = B.prims.map(p => F.J.accessors[p.attributes.POSITION]),
      tip = [0, 1, 2].map(i => {
        const lo = Math.min(...box.map(a => a.min[i])),
          hi = Math.max(...box.map(a => a.max[i]));
        return B.at[i] + (-lo > hi ? lo : hi);
      });
    expect(B.parent, 'blade' + k).toBe('rotor');
    /* the corner of a blade's box: a little further out than its tip, by its chord */
    expect(Math.abs(Math.hypot(tip[0], tip[2]) - 9.5), 'blade' + k).toBeLessThan(0.25);
    const far = k > 1 ? turned([tip[0], B.at[1], tip[2]], B.at, B.extras.axis, fold['blade' + k]) : tip;
    if (k > 1) expect(fold['blade' + k], 'blade' + k).toBeGreaterThan(20);
    /* the two whose hinges are ahead of the mast end that much short of the others */
    expect(far[0], 'blade' + k).toBeLessThan(-7.8);
    expect(Math.abs(far[2]), 'blade' + k).toBeLessThan(1.3);
    expect(far[1], 'blade' + k).toBeGreaterThan(3.9);
  }
  /* the tail folds too: the pylon turns forward to starboard about an upright hinge 14.43 m aft of the nose,
     with the tail rotor — which is on its port side — and the tailplane on it. Folded, nothing is aft of the
     blades' tips: 14.4 m in all */
  expect(N.pylon.extras.axis).toEqual([0, 1, 0]);
  expect(Math.abs(nose - N.pylon.at[0] - 14.43)).toBeLessThan(0.02);
  expect(N.pylon.at[2]).toBeGreaterThan(0.1);
  expect(N.tailRotor.parent).toBe('pylon');
  expect(N.tailRotor.at[2]).toBeLessThan(-0.3);
  expect(N.tailRotor.extras.axis).toEqual([0, 0, -1]);
  expect(fold.pylon).toBeGreaterThan(120);
  const away = posed(F, 'pylon', fold.pylon);
  expect(span(away, 0)[0]).toBeGreaterThan(N.pylon.at[0] - 0.5);
  /* the tailplane's tip comes round over the boom to port */
  expect(span(away, 2)[0]).toBeGreaterThan(-1.2);
  expect(span(away, 2)[1]).toBeGreaterThan(1);
  /* the cargo door is to starboard and slides aft; the main legs swing aft and up into the floats, 3.96 m
     apart; the small wheel under the hull's step stays down */
  expect(N.door.extras.slide).toBeTruthy();
  expect(N.door.extras.axis).toEqual([-1, 0, 0]);
  expect(N.door.at[2]).toBeGreaterThan(1);
  expect(P.open.door).toBeGreaterThan(1);
  expect(Math.abs(N.gearR.at[2] - 1.98)).toBeLessThan(0.01);
  for (const side of 'LR') expect(Math.abs(N['gear' + side].extras.axis[2]), side).toBeGreaterThan(0.999);
  const low = k => span(posed(F, 'gearR', k), 1)[0],
    fore = k => span(posed(F, 'gearR', k), 0)[1];
  expect(low(0)).toBeLessThan(0.02);
  expect(low(P.flight.gear)).toBeGreaterThan(0.3);
  expect(fore(P.flight.gear)).toBeLessThan(fore(0) - 0.1);
  expect(span(still('body'), 1)[0]).toBeLessThan(0.02);
  for (const k of ['glass', 'crew', 'names']) expect(N[k], k).toBeTruthy();
  expect(F.scene.show).toEqual(['crew']);
  /* a torpedo under either stub, when it hunts */
  expect(F.scene.hard).toEqual(['strutL', 'strutR']);
  expect(F.scene.loadouts.torpedo).toEqual({ strut: 'torpedo' });
  expect(F.scene.armory).toBe('ordnance60');
  expect(words(F).shown('number')).toBe('52');
  expect(words(F).shown('squadron').trim()).toBe('DIPPERS');
});

test('what stands about in the hangar: inside it, clear of the bays, the lane and the doors', () => {
  const F = file('hangar.glb'),
    N = F.nodes;
  expect(F.bytes).toBeLessThan(4e6);
  expect(Object.keys(N).sort()).toEqual(['marks', 'stores', 'truck', 'walls', 'works']);
  /* the hangar is x 52 … 250, z −15 … 15, its deck at −10.5 (tools/blender/ship.py) */
  expect(F.lo[0]).toBeGreaterThan(51.8);
  expect(F.hi[0]).toBeLessThan(250.2);
  expect(F.lo[1]).toBeGreaterThan(-10.6);
  expect(F.hi[1]).toBeLessThan(-3.6);
  expect(F.lo[2]).toBeGreaterThan(-15.1);
  expect(F.hi[2]).toBeLessThan(15.1);
});

test('the hangar of the 1960s’ ship: its furniture inside it, clear of the doors and the middle elevator', () => {
  const F = file('hangar60.glb'),
    S = file('ship60.glb').scene,
    D = JSON.parse(fs.readFileSync(path.join(root, 'tools/blender/deck60.json'), 'utf8')),
    N = F.nodes;
  expect(F.bytes).toBeLessThan(4e6);
  expect(F.tris).toBeLessThan(40000);
  /* the same parts as the first hangar's file: the game shows either with the same code */
  expect(Object.keys(N).sort()).toEqual(Object.keys(file('hangar.glb').nodes).sort());
  /* her hangar is x 40 … 222, z −13.5 … 13.5 (tools/blender/ship60.py), its deck where her file says */
  expect(F.lo[0]).toBeGreaterThan(39.8);
  expect(F.hi[0]).toBeLessThan(222.2);
  expect(F.lo[1]).toBeGreaterThan(S.hangar - 0.1);
  expect(F.lo[1]).toBeLessThan(S.hangar + 0.1);
  expect(F.hi[1]).toBeLessThan(S.hangar + 6.4);
  expect(F.lo[2]).toBeGreaterThan(-13.6);
  expect(F.hi[2]).toBeLessThan(13.6);
  /* nothing but paint lies where the middle elevator comes down, or before a door of the two at her sides */
  const pos = (F, n) => {
    const out = [];
    for (const p of n.prims) {
      const f = F.floats(p.attributes.POSITION);
      for (let i = 0; i < f.length; i += 3) out.push([f[i] + n.at[0], f[i + 1] + n.at[1], f[i + 2] + n.at[2]]);
    }
    return out;
  };
  const mid = D.lifts.find(l => l.y0 < 0 && l.y1 > 0),
    doors = D.lifts.filter(l => l !== mid);
  expect(doors.length).toBe(2);
  /* (one `expect` for all of them: one for each corner took minutes) */
  const wrong = [];
  for (const k of ['walls', 'stores', 'works', 'truck'])
    for (const [x, y, z] of pos(F, N[k])) {
      const inPit = x > mid.x0 && x < mid.x1 && z > mid.y0 && z < mid.y1,
        low = y < S.hangar + 3.5,
        atDoor = doors.some(l => x > l.x0 + 0.3 && x < l.x1 - 0.3 && (l.y1 < 0 ? z < -12.6 : z > 12.6));
      if (inPit || (low && atDoor)) wrong.push(`${k} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  expect(wrong.slice(0, 5)).toEqual([]);
});

test('the tractor, the deck crew, the weapons: their sizes, their parts, their colors', () => {
  const tractor = file('tractor.glb'),
    crew = file('crew.glb'),
    ord = file('ordnance.glb');
  whole(tractor, 'tractor');
  whole(crew, 'crew');
  whole(ord, 'ordnance');

  /* the tractor: low enough to pass under a wing, four wheels on two axles, the bar behind it */
  let N = tractor.nodes;
  const wheels = ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR'];
  for (const w of wheels) {
    expect(N[w], w).toBeTruthy();
    expect(N[w].extras.axis, w).toEqual([0, 0, 1]);
    expect(Math.abs(Math.abs(N[w].at[2]) - 0.74), w).toBeLessThan(0.1);
  }
  expect(N.wheelFL.at[0] - N.wheelRL.at[0]).toBeGreaterThan(1.8);
  const box = [0, 0, 0];
  for (const p of N.body.prims) {
    const a = tractor.J.accessors[p.attributes.POSITION];
    for (let i = 0; i < 3; i++) box[i] = Math.max(box[i], a.max[i] - a.min[i]);
  }
  expect(box[0]).toBeGreaterThan(2.8);
  expect(box[0]).toBeLessThan(3.8);
  expect(box[1]).toBeLessThan(1.4);
  expect(box[2]).toBeLessThan(1.8);
  expect(N.bar.at[0]).toBeLessThan(-1.5);
  expect(tractor.lo[0]).toBeLessThan(-5);
  expect(tractor.scene.show).toEqual(['bar', 'driver']);
  expect(words(tractor).shown('number')).toBe('07');

  /* one of the deck's people: a person's height, limbs that bend, a shirt of every color the deck has */
  N = crew.nodes;
  expect(crew.hi[1]).toBeGreaterThan(1.7);
  expect(crew.hi[1]).toBeLessThan(1.9);
  expect(crew.tris).toBeLessThan(6000);
  for (const k of ['body', 'armL', 'armR', 'legL', 'legR']) expect(N[k].parent, k).toBe(null);
  expect(N.foreL.parent).toBe('armL');
  expect(N.shinR.parent).toBe('legR');
  const shirts = Object.keys(crew.scene.tints.shirt).sort();
  expect(shirts).toEqual(['blue', 'brown', 'green', 'purple', 'red', 'white', 'yellow']);
  for (const k of ['stand', 'walk', 'work', 'signal']) expect(crew.scene.poses[k], k).toBeTruthy();

  /* the weapons: each on its cart, and each a part of its own, to be hung under a wing */
  N = ord.nodes;
  for (const k of ['bomb1', 'bomb2', 'handle']) expect(N[k].parent, k).toBe('skid');
  for (const k of ['aam', 'aam2']) expect(N[k].parent, k).toBe('rack');
  const long = k => {
    const xs = N[k].prims.map(p => ord.J.accessors[p.attributes.POSITION]);
    return Math.max(...xs.map(a => a.max[0])) - Math.min(...xs.map(a => a.min[0]));
  };
  expect(long('bomb1')).toBeGreaterThan(3);
  expect(long('bomb1')).toBeLessThan(3.6);
  expect(long('aam')).toBeGreaterThan(3.5);
  expect(long('aam')).toBeLessThan(3.8);
  expect(long('aam2')).toBeGreaterThan(2.8);
  expect(long('aam2')).toBeLessThan(3.1);
  for (const k of ['tank', 'buddy', 'jammer', 'harm']) expect(N[k].parent, k).toBe('stand');
  expect(long('tank')).toBeGreaterThan(5.3);
  expect(long('tank')).toBeLessThan(5.8);
  expect(long('harm')).toBeGreaterThan(4);
  expect(long('harm')).toBeLessThan(4.3);
  const stores = ['bomb1', 'bomb2', 'aam', 'aam2', 'tank', 'buddy', 'jammer', 'harm'];
  expect(ord.scene.show).toEqual(stores);
  /* each says where it is held: a point on its own top, within its length */
  for (const k of stores) {
    const H = N[k].extras.hang;
    expect(H.length, k).toBe(2);
    expect(Math.abs(H[0]), k).toBeLessThan(long(k) / 4);
    expect(H[1], k).toBeGreaterThan(0.05);
    expect(H[1], k).toBeLessThan(0.4);
  }
});

/* COLOR_0 of a part, as numbers 0…1: the shadows baked into its corners */
function shades(F, name) {
  const out = [];
  for (const p of F.nodes[name].prims) {
    const a = F.J.accessors[p.attributes.COLOR_0],
      v = F.J.bufferViews[a.bufferView],
      at = (v.byteOffset || 0) + (a.byteOffset || 0),
      n = a.count * 4,
      T = { 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array }[a.componentType],
      raw = new T(F.bin.slice(at, at + n * T.BYTES_PER_ELEMENT)),
      k = a.componentType === 5126 ? 1 : a.componentType === 5123 ? 65535 : 255;
    for (let i = 0; i < n; i += 4) out.push(raw[i] / k, raw[i + 1] / k, raw[i + 2] / k);
  }
  return out;
}

test('the words a model shows are not in the baked shadows', () => {
  /* a plate lies a few millimeters off the skin, and the bake once found every one of them in the dark: the
     F-35C's light number read as nearly black */
  const escorts = ['destroyer', 'cruiser', 'frigate', 'supply'].flatMap(k => [k, k + '_near', k + '60', k + '60_near']),
    all = [
      'fa18e',
      'fa18f',
      'ea18g',
      'f35c',
      'e2d',
      'f4b',
      'a6a',
      'ea6a',
      'a4e',
      'e1b',
      'sh3a',
      'ka3b',
      'mh60s',
      'tractor',
      'ship',
      'ship60',
      ...escorts,
    ];
  for (const name of all) {
    const c = shades(file(name + '.glb'), 'names');
    expect(c.length, name).toBeGreaterThan(0);
    expect(c.reduce((a, b) => a + b, 0) / c.length, name).toBeGreaterThan(0.6);
  }
});

test('the ship: the deck as the rules have it, elevators that go below, deflectors that rise', () => {
  const { DECK } = require('./support/pure.js')(),
    deckJson = require('../tools/deck_json.js'),
    F = file('ship.glb'),
    N = F.nodes,
    S = F.scene,
    near = (a, b, eps, what) => expect(Math.abs(a - b), what).toBeLessThan(eps),
    box = k => {
      const lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity];
      for (const p of N[k].prims) {
        const a = F.J.accessors[p.attributes.POSITION];
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], a.min[i] + N[k].at[i]);
          hi[i] = Math.max(hi[i], a.max[i] + N[k].at[i]);
        }
      }
      return { lo, hi };
    };
  /* the model is built from the deck as a file of numbers: that file is the deck as it is now */
  const made = JSON.parse(JSON.stringify(deckJson.make({ DECK })));
  expect(JSON.parse(fs.readFileSync(deckJson.file, 'utf8'))).toEqual(made);
  /* … and that of the 1960s, which tools/deck60.py writes, is the deck js/ship-60.js has */
  const old = JSON.parse(fs.readFileSync(path.join(root, 'tools/blender/deck60.json'), 'utf8'));
  expect(JSON.parse(JSON.stringify(deckJson.make({ DECK }, '60')))).toEqual(old);
  DECK.use();

  expect(F.bytes).toBeLessThan(4e6);
  expect(F.J.buffers.length).toBe(1);
  expect(F.tris).toBeLessThan(40000);
  for (const k in N) {
    expect(N[k].node.rotation, k).toBeUndefined();
    expect(N[k].node.scale, k).toBeUndefined();
    if (N[k].extras.axis) near(Math.hypot(...N[k].extras.axis), 1, 1e-4, k);
  }
  for (const k in S.poses) for (const part in S.poses[k]) expect(N[part] && N[part].extras.axis, part).toBeTruthy();

  /* she lies in the deck's own frame: the stern at x = 0, the bow at 333, the flight deck on y = 0, the sea
     well below it and the keel below the sea */
  const deck = box('deck');
  near(deck.lo[0], 0, 0.01, 'stern');
  near(deck.hi[0], DECK.BOW, 0.01, 'bow');
  near(deck.lo[1], 0, 1e-4, 'flat');
  near(deck.hi[1], 0, 1e-4, 'flat');
  near(deck.lo[2], Math.min(...DECK.PORT.map(p => p[1])), 0.01, 'port');
  near(deck.hi[2], Math.max(...DECK.STARBOARD.map(p => p[1])), 0.01, 'starboard');
  expect(S.sea).toBeLessThan(-15);
  expect(S.hangar).toBeGreaterThan(S.sea);
  expect(S.hangar).toBeLessThan(-8);
  expect(F.lo[1]).toBeLessThan(S.sea - 5);
  /* … but for the nets at her two ends, which reach out past the deck */
  near(F.lo[0], 0, 2, 'her length');
  near(F.hi[0], DECK.BOW, 2, 'her length');

  /* the deck is one layer worn by one picture: uv of its own for the wear, and paint that is a color times it */
  for (const p of N.deck.prims) expect(p.attributes.TEXCOORD_1, 'deck').toBeDefined();
  const M = name => F.J.materials.find(q => q.name === name);
  expect(M('deck').occlusionTexture.texCoord).toBe(1);
  expect(M('deck').extras.wear).toBeGreaterThan(1);
  expect(M('deck').pbrMetallicRoughness.baseColorTexture).toBeDefined();
  for (const k of ['white', 'yellow', 'red', 'track']) {
    expect(M(k).extras.wear, k).toBeGreaterThan(1);
    expect(M(k).occlusionTexture.texCoord, k).toBe(1);
    expect(M(k).pbrMetallicRoughness.baseColorTexture, k).toBeUndefined();
  }

  /* her sides and the island are skins in layers, as an aircraft's paint is: the paint, the wear it is multiplied
     by, the relief of the plates. What is too thin to model — rails, ladders, the nets along the deck's edge —
     is one part of flat faces with a see-through picture, seen from both sides */
  for (const k of ['hull', 'island']) {
    expect(M(k).extras.wear, k).toBeGreaterThan(1);
    expect(M(k).pbrMetallicRoughness.baseColorTexture, k).toBeDefined();
    expect(M(k).occlusionTexture, k).toBeDefined();
    expect(M(k).normalTexture, k).toBeDefined();
  }
  expect(M('rails').alphaMode).toBe('BLEND');
  expect(M('rails').doubleSided).toBe(true);
  for (const p of N.rails.prims) expect(p.attributes.TEXCOORD_0, 'rails').toBeDefined();
  const lace = F.J.textures[M('rails').pbrMetallicRoughness.baseColorTexture.index];
  expect(F.J.images[lace.source].mimeType).toBe('image/png');

  /* an elevator is the platform the rules have, flush with the deck, and slides straight down to the hangar */
  for (const id in DECK.lifts) {
    const L = DECK.lifts[id],
      k = 'lift' + id,
      b = box(k);
    expect(N[k], k).toBeTruthy();
    expect(N[k].extras.slide, k).toBe(true);
    expect(N[k].extras.axis, k).toEqual([0, -1, 0]);
    near(b.lo[0], L.x0, 0.2, k);
    near(b.hi[0], L.x1, 0.2, k);
    near(b.lo[2], L.y0, 0.2, k);
    near(b.hi[2], L.y1, 0.2, k);
    near(b.hi[1], 0, 1e-3, k);
    near(S.poses.below[k], -S.hangar, 1e-6, k);
  }

  /* a catapult: its deflector lies behind its point across the track and rises on a hinge, its shuttle slides
     along the track and stays on it */
  for (const id in DECK.cats) {
    const c = DECK.cats[id],
      u = [Math.cos(c.h), 0, Math.sin(c.h)],
      J = N['jbd' + id],
      Sh = N['shuttle' + id];
    expect(J && Sh, id).toBeTruthy();
    near(J.extras.axis[1], 0, 1e-6, id);
    near(J.extras.axis[0] * u[0] + J.extras.axis[2] * u[2], 0, 1e-4, id);
    const back = (J.at[0] - c.x) * u[0] + (J.at[2] - c.y) * u[2],
      side = -(J.at[0] - c.x) * u[2] + (J.at[2] - c.y) * u[0];
    expect(back, id).toBeLessThan(-9);
    expect(back, id).toBeGreaterThan(-11);
    near(side, 0, 0.01, id);
    /* its far edge, 4 m behind the hinge, is well off the deck when it is up */
    const far = turned([J.at[0] - 4 * u[0], 0, J.at[2] - 4 * u[2]], J.at, J.extras.axis, S.poses.launch['jbd' + id]);
    expect(far[1], id).toBeGreaterThan(2.5);
    expect(Sh.extras.slide, id).toBe(true);
    for (let i = 0; i < 3; i++) near(Sh.extras.axis[i], u[i], 1e-4, id);
    const ahead = (Sh.at[0] - c.x) * u[0] + (Sh.at[2] - c.y) * u[2];
    expect(ahead, id).toBeGreaterThan(0);
    expect(ahead + S.poses.stroke['shuttle' + id], id).toBeLessThan(c.len);
  }

  /* the island stands on the place the deck keeps for it; its aerials turn about the mast's line */
  const I = DECK.island;
  expect(N.island.at[0]).toBeGreaterThan(I.x0);
  expect(N.island.at[0]).toBeLessThan(I.x1);
  expect(N.island.at[2]).toBeGreaterThan(I.y0);
  expect(N.island.at[2]).toBeLessThan(I.y1);
  expect(box('island').hi[1]).toBeGreaterThan(30);
  for (const k of ['radar', 'radar2']) {
    expect(N[k].parent, k).toBe('island');
    expect(N[k].extras.axis, k).toEqual([0, 1, 0]);
  }
  for (let i = 1; i <= DECK.LA.wires.length; i++) near(N['wire' + i].at[0], DECK.LA.wires[i - 1], 0.01, 'wire ' + i);

  /* her number and her name are words the game writes */
  const W = words(F);
  expect(W.shown('number')).toBe('97');
  expect(W.shown('ship').trim()).toBe('MERIDIAN');
  expect(F.GLB.write(W.g, 'ship', 'albatross')).toBe(true);
  expect(W.shown('ship').trim()).toBe('ALBATROSS');
  expect(F.GLB.number(W.g, 12)).toBe(true);
  expect(W.shown('number')).toBe('12');
  /* her close-in guns are parts that turn about an upright axis, in the order js/ship-now.js has them, over the water; in
     the file they look out over her side */
  const guns = DECK.ship('now').three.guns;
  expect(Object.keys(N).filter(k => /^gun\d$/.test(k))).toHaveLength(guns.length);
  guns.forEach(([sgn, x], i) => {
    const k = 'gun' + (i + 1),
      e = N[k].extras,
      b = box(k);
    expect(e.axis, k).toEqual([0, 1, 0]);
    expect(S.poses.ready[k], k).toBe(0);
    near(N[k].at[0], x, 0.01, k);
    expect(Math.sign(N[k].at[2]), k).toBe(sgn);
    expect(-sgn * e.bearing, k).toBeGreaterThan(60);
    expect(-sgn * e.bearing, k).toBeLessThan(90);
    expect(sgn > 0 ? b.hi[2] - N[k].at[2] : N[k].at[2] - b.lo[2], k).toBeGreaterThan(1.9);
    near(b.lo[1], N[k].at[1], 0.05, k);
  });
});

test('the ship of the 1960s: built on her own deck’s numbers, an elevator in the middle of the deck', () => {
  /* her deck is a file of numbers the model and the rules are both built on (tools/deck60.py writes it) */
  const D = JSON.parse(fs.readFileSync(path.join(root, 'tools/blender/deck60.json'), 'utf8')),
    now = JSON.parse(fs.readFileSync(path.join(root, 'tools/blender/deck.json'), 'utf8')),
    F = file('ship60.glb'),
    N = F.nodes,
    S = F.scene,
    near = (a, b, eps, what) => expect(Math.abs(a - b), what).toBeLessThan(eps),
    box = k => {
      const lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity];
      for (const p of N[k].prims) {
        const a = F.J.accessors[p.attributes.POSITION];
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], a.min[i] + N[k].at[i]);
          hi[i] = Math.max(hi[i], a.max[i] + N[k].at[i]);
        }
      }
      return { lo, hi };
    };
  /* the file says of the deck what today's deck's file says, in the same words */
  expect(Object.keys(D).sort()).toEqual(Object.keys(now).sort());
  for (const k of ['LA', 'island']) expect(Object.keys(D[k]).sort(), k).toEqual(Object.keys(now[k]).sort());
  for (const k of ['cats', 'lifts']) expect(Object.keys(D[k][0]).sort(), k).toEqual(Object.keys(now[k][0]).sort());
  /* a smaller ship: three catapults, one of them on the angle; three elevators */
  expect(D.BOW).toBeLessThan(now.BOW - 30);
  expect(D.cats.map(c => c.waist)).toEqual([false, false, true]);
  expect(D.lifts.length).toBe(3);
  /* every way joins two nodes there are; a place is of a kind the rules know */
  const ids = new Set(D.nodes.map(n => n[0]));
  expect(ids.size).toBe(D.nodes.length);
  for (const [a, b] of D.edges) expect(ids.has(a) && ids.has(b), a + '-' + b).toBe(true);
  for (const n of D.nodes) expect(['lane', 'spot', 'pack', 'hold', 'cat', 'bow', 'lift', 'trap'], n[0]).toContain(n[3]);
  for (const c of D.cats) expect(ids.has(c.id), c.id).toBe(true);
  for (const l of D.lifts) expect(ids.has(l.id), l.id).toBe(true);

  expect(F.bytes).toBeLessThan(4e6);
  expect(F.J.buffers.length).toBe(1);
  expect(F.tris).toBeLessThan(40000);
  for (const k in N) {
    expect(N[k].node.rotation, k).toBeUndefined();
    expect(N[k].node.scale, k).toBeUndefined();
    if (N[k].extras.axis) near(Math.hypot(...N[k].extras.axis), 1, 1e-4, k);
  }
  for (const k in S.poses) for (const part in S.poses[k]) expect(N[part] && N[part].extras.axis, part).toBeTruthy();

  /* she lies in her deck's own frame: the stern at x = 0, the flight deck on y = 0; she is lower than today's
     ship, and her waterline is her own */
  const deck = box('deck');
  near(deck.lo[0], 0, 0.01, 'stern');
  near(deck.hi[0], D.BOW, 0.01, 'bow');
  near(deck.lo[1], 0, 1e-4, 'flat');
  near(deck.hi[1], 0, 1e-4, 'flat');
  near(deck.lo[2], Math.min(...D.PORT.map(p => p[1])), 0.01, 'port');
  near(deck.hi[2], Math.max(...D.STARBOARD.map(p => p[1])), 0.01, 'starboard');
  const today = file('ship.glb').scene;
  expect(S.sea).toBeLessThan(-14);
  expect(S.sea).toBeGreaterThan(today.sea);
  expect(S.hangar).toBeGreaterThan(S.sea);
  expect(S.hangar).toBeLessThan(-8);
  expect(F.lo[1]).toBeLessThan(S.sea - 5);
  expect(S.waterline.stem).toBeLessThan(D.BOW);
  expect(S.waterline.stem).toBeGreaterThan(D.BOW - 20);
  const beam = W => Math.max(...W.outline.map(p => p[1]));
  expect(beam(S.waterline)).toBeLessThan(beam(today.waterline));

  /* the same materials as today's ship: a worn deck, skins in layers on her sides and island, rails as a picture */
  const M = name => F.J.materials.find(q => q.name === name);
  for (const p of N.deck.prims) expect(p.attributes.TEXCOORD_1, 'deck').toBeDefined();
  expect(M('deck').occlusionTexture.texCoord).toBe(1);
  for (const k of ['hull', 'island']) {
    expect(M(k).extras.wear, k).toBeGreaterThan(1);
    expect(M(k).pbrMetallicRoughness.baseColorTexture, k).toBeDefined();
    expect(M(k).normalTexture, k).toBeDefined();
  }
  expect(M('rails').alphaMode).toBe('BLEND');
  expect(M('rails').doubleSided).toBe(true);

  /* an elevator is the platform her deck has, flush with it, and slides straight down to the hangar */
  let amid = 0;
  for (const L of D.lifts) {
    const k = 'lift' + L.id,
      b = box(k);
    expect(N[k], k).toBeTruthy();
    expect(N[k].extras.slide, k).toBe(true);
    expect(N[k].extras.axis, k).toEqual([0, -1, 0]);
    near(b.lo[0], L.x0, 0.2, k);
    near(b.hi[0], L.x1, 0.2, k);
    near(b.lo[2], L.y0, 0.2, k);
    near(b.hi[2], L.y1, 0.2, k);
    near(b.hi[1], 0, 1e-3, k);
    near(S.poses.below[k], -S.hangar, 1e-6, k);
    if (L.y0 < 0 && L.y1 > 0) {
      /* the one in the middle of the deck: the deck lies all round it, and it is a thin slab that goes down a
         well — as large as the largest aircraft of her wing, the KA-3B with its wings folded */
      amid++;
      expect(L.y1, k).toBeLessThan(Math.min(...D.STARBOARD.map(p => p[1])));
      expect(b.lo[1], k).toBeGreaterThan(-1.5);
      const big = file('ka3b.glb');
      expect(L.x1 - L.x0, k).toBeGreaterThan(big.hi[0] - big.lo[0] + 1);
      expect(L.y1 - L.y0, k).toBeGreaterThan(14.7 + 1);
    }
  }
  expect(amid).toBe(1);

  /* a catapult: its deflector lies behind its point across the track and rises on a hinge, clear of whoever
     waits behind it; its shuttle slides along the track */
  const at = Object.fromEntries(D.nodes.map(n => [n[0], n]));
  for (const c of D.cats) {
    const u = [Math.cos(c.h), 0, Math.sin(c.h)],
      J = N['jbd' + c.id],
      Sh = N['shuttle' + c.id];
    expect(J && Sh, c.id).toBeTruthy();
    near(J.extras.axis[1], 0, 1e-6, c.id);
    near(J.extras.axis[0] * u[0] + J.extras.axis[2] * u[2], 0, 1e-4, c.id);
    const back = (J.at[0] - c.x) * u[0] + (J.at[2] - c.y) * u[2];
    expect(back, c.id).toBeLessThan(-9);
    expect(back, c.id).toBeGreaterThan(-11);
    const edge = [J.at[0] - 3.5 * u[0], 0, J.at[2] - 3.5 * u[2]],
      far = turned(edge, J.at, J.extras.axis, S.poses.launch['jbd' + c.id]);
    expect(far[1], c.id).toBeGreaterThan(2.2);
    expect(Sh.extras.slide, c.id).toBe(true);
    for (let i = 0; i < 3; i++) near(Sh.extras.axis[i], u[i], 1e-4, c.id);
    const ahead = (Sh.at[0] - c.x) * u[0] + (Sh.at[2] - c.y) * u[2];
    expect(ahead + S.poses.stroke['shuttle' + c.id], c.id).toBeLessThan(c.len);
    /* the nose of an F-4B in the hold is short of the deflector's pit */
    const hold = at['H' + c.n];
    if (hold) expect(hold[1] + 17.75 / 2, c.id).toBeLessThan(box('jbd' + c.id).lo[0]);
  }

  /* the island of her time stands on the place her deck keeps for it: a funnel, a mast, two aerials that turn */
  const I = D.island,
    isle = box('island');
  expect(N.island.at[0]).toBeGreaterThan(I.x0);
  expect(N.island.at[0]).toBeLessThan(I.x1);
  expect(N.island.at[2]).toBeGreaterThan(I.y0);
  expect(N.island.at[2]).toBeLessThan(I.y1);
  expect(isle.hi[1]).toBeGreaterThan(35);
  expect(M('stack'), 'the funnel’s black cap').toBeTruthy();
  for (const k of ['radar', 'radar2']) {
    expect(N[k].parent, k).toBe('island');
    expect(N[k].extras.axis, k).toEqual([0, 1, 0]);
  }
  for (let i = 1; i <= D.LA.wires.length; i++) near(N['wire' + i].at[0], D.LA.wires[i - 1], 0.01, 'wire ' + i);
  /* a horn runs on from each bow catapult's track over the bow and down, to catch the bridle: the deck ends at
     the bow, her hull does not */
  const hull = box('hull');
  expect(hull.hi[0]).toBeGreaterThan(D.BOW + 5);
  expect(hull.hi[0]).toBeLessThan(D.BOW + 9);
  for (const c of D.cats) if (!c.waist) expect(c.ex, c.id).toBeGreaterThan(D.BOW - 5);

  /* her guns and her crane are parts of their own that turn about an upright axis: a gun stands outboard of the
     deck's edge and under it, built looking at the bow — a pose's number is its bearing —, and every pose trains
     it out over the sea; the crane stands on its post at the starboard edge, its jib laid forward */
  const side = (x, pts) => {
    const i = pts.findIndex(p => p[0] >= x),
      a = pts[i - 1],
      b = pts[i];
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  };
  const guns = Object.keys(N).filter(k => /^gun\d$/.test(k));
  expect(guns.length).toBe(6);
  for (const k of [...guns, 'crane']) {
    expect(N[k].parent, k).toBe('hull');
    expect(N[k].extras.axis, k).toEqual([0, 1, 0]);
    expect(N[k].extras.slide, k).toBeFalsy();
  }
  for (const k of guns) {
    const at = N[k].at,
      b = box(k),
      out = at[2] > 0 ? at[2] - side(at[0], D.STARBOARD) : side(at[0], D.PORT) - at[2];
    expect(out, k).toBeGreaterThan(1);
    expect(at[1], k).toBeLessThan(-4);
    /* looking at the bow: the barrel reaches further ahead of the ring than the house does behind it */
    expect(b.hi[0] - at[0], k).toBeGreaterThan(5);
    expect(at[0] - b.lo[0], k).toBeLessThan(2.5);
    for (const pose in S.poses) {
      const deg = S.poses[pose][k],
        aim = turned([at[0] + 1, at[1], at[2]], at, [0, 1, 0], deg);
      expect((aim[2] - at[2]) * Math.sign(at[2]), k + ' ' + pose).toBeGreaterThan(0.5);
    }
  }
  expect(N.crane.at[2]).toBeGreaterThan(side(N.crane.at[0], D.STARBOARD) - 5);
  expect(N.crane.at[1]).toBeGreaterThan(4);
  expect(box('crane').hi[0] - N.crane.at[0]).toBeGreaterThan(12);
  expect(S.poses.ready.crane || 0).toBe(0);
  expect(Math.abs(S.poses.turn.crane)).toBeGreaterThan(30);

  /* her number and her name are words the game writes */
  const W = words(F);
  expect(W.shown('number')).toBe('54');
  expect(W.shown('ship').trim()).toBe('HALVARD');
  expect(F.GLB.write(W.g, 'ship', 'albatross')).toBe(true);
  expect(W.shown('ship').trim()).toBe('ALBATROSS');
});

/* A face that a build left out is a hole one sees the sea through (the user saw one under the forward elevator) */
test('the hulls of both carriers are closed, but for what the deck lies on', () => {
  for (const name of ['ship.glb', 'ship60.glb']) {
    const F = file(name),
      H = F.nodes.hull,
      edges = new Map();
    for (const p of H.prims) {
      const pos = F.floats(p.attributes.POSITION),
        idx = F.whole(p.indices),
        at = i => [0, 1, 2].map(k => Math.round((pos[i * 3 + k] + H.at[k]) * 1000)).join();
      for (let i = 0; i < idx.length; i += 3) {
        const c = [at(idx[i]), at(idx[i + 1]), at(idx[i + 2])];
        if (new Set(c).size < 3) continue;
        for (let k = 0; k < 3; k++) {
          const e = [c[k], c[(k + 1) % 3]].sort().join(' ');
          edges.set(e, (edges.get(e) || 0) + 1);
        }
      }
    }
    const open = [...edges].filter(([, n]) => n === 1).map(([e]) => e.split(' ').map(c => c.split(',').map(Number)));
    expect(open.length, name).toBeGreaterThan(100);
    /* (all of it at the deck's own height, so that there is no slit under the deck either) */
    expect(
      open.filter(e => e.some(c => c[1] !== 0)),
      name
    ).toEqual([]);
  }
});

/* A closed skin that is inside out is seen through: the game draws the fronts of faces alone (the blades of the MH-60S were, and the hoses of
   the supply ships; what is no larger than a lamp is let pass). Skins are told apart where more than two faces meet, or one alone ends. → what is turned the wrong way, and how large */
function insideOut(name) {
  const F = file(name),
    bad = [];
  for (const part in F.nodes) {
    const ids = new Map(),
      at = [],
      tris = [],
      edges = new Map();
    for (const p of F.nodes[part].prims) {
      const pos = F.floats(p.attributes.POSITION),
        idx = F.whole(p.indices),
        id = i => {
          const c = [0, 1, 2].map(k => pos[i * 3 + k]),
            key = c.map(v => Math.round(v * 1e4)).join();
          if (!ids.has(key)) (ids.set(key, at.length), at.push(c));
          return ids.get(key);
        };
      for (let i = 0; i < idx.length; i += 3) {
        const t = [id(idx[i]), id(idx[i + 1]), id(idx[i + 2])];
        if (new Set(t).size < 3) continue;
        for (let k = 0; k < 3; k++) {
          const a = t[k],
            b = t[(k + 1) % 3],
            e = Math.min(a, b) * 1e6 + Math.max(a, b);
          if (!edges.has(e)) edges.set(e, []);
          edges.get(e).push(tris.length);
        }
        tris.push(t);
      }
    }
    const near = tris.map(() => []),
      open = new Set();
    for (const list of edges.values())
      if (list.length === 2) (near[list[0]].push(list[1]), near[list[1]].push(list[0]));
      else if (list.length === 1) open.add(list[0]);
    const seen = new Uint8Array(tris.length);
    for (let s = 0; s < tris.length; s++) {
      if (seen[s]) continue;
      seen[s] = 1;
      const skin = [s];
      for (let i = 0; i < skin.length; i++) for (const n of near[skin[i]]) if (!seen[n]) ((seen[n] = 1), skin.push(n));
      if (skin.length < 4 || skin.some(t => open.has(t))) continue;
      const mid = [0, 1, 2].map(k => skin.reduce((m, t) => m + at[tris[t][0]][k], 0) / skin.length);
      let vol = 0;
      for (const t of skin) {
        const [a, b, c] = tris[t].map(i => at[i].map((v, k) => v - mid[k]));
        vol +=
          a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
      }
      if (vol < -6e-4)
        bad.push(
          `${name} ${part}: ${skin.length} faces at ${mid.map((v, k) => (v + F.nodes[part].at[k]).toFixed(2))}, ${(-vol / 6).toExponential(1)} m3`
        );
    }
  }
  return bad;
}
test('no closed skin of any model is inside out', () => {
  const all = fs.readdirSync(path.join(root, 'assets/models')).filter(f => f.endsWith('.glb'));
  expect(all.length).toBeGreaterThan(35);
  /* (the cabins of the two helicopters are linings: they look inward, and their near side is there to be looked through) */
  const bad = all.flatMap(insideOut);
  expect(bad.filter(b => !/^(mh60s|sh3a)\.glb body: \d{3,} faces/.test(b))).toEqual([]);
  expect(bad.length).toBe(2);
});

/* (the user saw those of the 1960s' carrier go through the mast and the funnel; seven more ships had the same) */
test('the aerials of every ship turn clear of all that stands', () => {
  const SHIPS = ['destroyer', 'cruiser', 'frigate', 'supply'].flatMap(n => [n, n + '60']);
  for (const ship of ['ship', 'ship60', ...SHIPS, ...SHIPS.map(n => n + '_near')]) clear(ship);
});
function clear(ship) {
  const F = file(ship + '.glb'),
    whole = n => {
      const at = [0, 0, 0];
      for (; n; n = F.nodes[n.parent]) n.at.forEach((v, k) => (at[k] += v));
      return at;
    },
    /* every triangle of a part that comes near the axis, as cells of 0.1 m: how far from it, how high */
    cells = (name, c, reach, lo, hi) => {
      const N = F.nodes[name],
        o = whole(N),
        out = new Set();
      for (const p of N.prims) {
        const pos = F.floats(p.attributes.POSITION),
          idx = F.whole(p.indices);
        for (let i = 0; i < idx.length; i += 3) {
          const t = [0, 1, 2].map(j => [0, 1, 2].map(k => pos[idx[i + j] * 3 + k] + o[k] - (k === 1 ? 0 : c[k]))),
            span = k => [Math.min(...t.map(v => v[k])), Math.max(...t.map(v => v[k]))];
          if ([0, 2].some(k => span(k)[0] > reach || span(k)[1] < -reach) || span(1)[0] > hi || span(1)[1] < lo)
            continue;
          const side = Math.max(...[0, 1, 2].map(j => Math.hypot(...t[j].map((v, k) => v - t[(j + 1) % 3][k])))),
            n = Math.ceil(side / 0.07);
          for (let u = 0; u <= n; u++)
            for (let v = 0; v <= n - u; v++) {
              const q = t[0].map((w, k) => w + ((t[1][k] - w) * u + (t[2][k] - w) * v) / n),
                r = Math.hypot(q[0], q[2]);
              /* (the foot it turns on is round) */
              if (r > 0.5 && r < reach && q[1] > lo && q[1] < hi)
                out.add(Math.floor(r * 10) + ' ' + Math.floor(q[1] * 10));
            }
        }
      }
      return out;
    };
  const aerials = Object.keys(F.nodes).filter(n => /^radar\d?$/.test(n));
  expect(aerials.length, ship).toBeGreaterThan(1);
  for (const name of aerials) {
    const c = whole(F.nodes[name]),
      own = cells(name, c, 9, c[1] - 1, c[1] + 9),
      far = Math.max(...[...own].map(k => Number(k.split(' ')[0]))) / 10 + 0.1;
    expect(own.size).toBeGreaterThan(5);
    for (const still of Object.keys(F.nodes).filter(n => F.nodes[n].prims.length && !aerials.includes(n)))
      expect(
        [...cells(still, c, far, c[1] - 1, c[1] + 9)].filter(k => own.has(k)),
        `${ship}: ${name} and ${still}`
      ).toEqual([]);
  }
}

test('the escorts: the water on y = 0, aerials that turn, the places they fire from and are lit at', () => {
  /* a ship → her length, her number and name, how many main guns, close-in guns, missile cells and funnels she
     says. Each is two files: as she is seen from afar, and (`_near`) as she is seen lying in port */
  const SHIPS = {
      destroyer: [155, '31', 'TARSK', 1, 2, 8, 2],
      cruiser: [173, '58', 'KELVARY', 2, 2, 8, 2],
      frigate: [135, '74', 'MERROW', 1, 1, 4, 1],
      supply: [230, '12', 'ORLEN', 0, 2, 0, 1],
      /* those of the 1960s have no close-in gun; a cell is an arm of a launcher */
      destroyer60: [133, '22', 'HOLLIN', 2, 0, 2, 2],
      cruiser60: [163, '19', 'ASTREY', 0, 0, 4, 2],
      frigate60: [119, '84', 'WENDRY', 2, 0, 0, 2],
      supply60: [200, '43', 'BRISKA', 0, 0, 0, 1],
    },
    said = {};
  for (const name of Object.keys(SHIPS).flatMap(k => [k, k + '_near'])) {
    const near = name.endsWith('_near'),
      kind = name.replace('_near', ''),
      [len, no, called, guns, ciws, cells, stacks] = SHIPS[kind],
      F = file(name + '.glb'),
      N = F.nodes,
      S = F.scene,
      close = (a, b, eps, what) => expect(Math.abs(a - b), name + ': ' + what).toBeLessThan(eps),
      of = what =>
        Object.keys(N)
          .filter(k => N[k].extras.point === what)
          .sort(),
      row = (what, n) => Array.from({ length: n }, (_, i) => what + (i + 1));
    /* from afar light enough for a telephone, plain colors and no picture but the signs'; from near by a skin
       for her sides and walls, and rails */
    expect(F.bytes, name).toBeLessThan(near ? 3e6 : 1e6);
    expect(F.J.buffers.length, name).toBe(1);
    expect(F.tris, name).toBeGreaterThan(near ? 12000 : 4000);
    expect(F.tris, name).toBeLessThan(near ? 24000 : 8000);
    const mats = F.J.materials.map(m => m.name);
    expect(mats.includes('e_hull'), name).toBe(!near);
    for (const m of F.J.materials.filter(m => /^e_(side|wall)$/.test(m.name))) {
      expect(m.pbrMetallicRoughness.baseColorTexture, m.name).toBeTruthy();
      expect(m.occlusionTexture, m.name).toBeTruthy();
      expect(m.extras.wear, m.name).toBeGreaterThan(1);
    }
    expect(mats.filter(m => /^e_(side|wall)$/.test(m)).length, name).toBe(near ? 2 : 0);
    for (const k in N) {
      expect(N[k].node.rotation, k).toBeUndefined();
      expect(N[k].node.scale, k).toBeUndefined();
    }
    /* her own frame: the stern at x = 0, the bow at her length, the water on y = 0, as wide to port as to
       starboard */
    close(F.lo[0], 0, 0.06, 'the stern');
    close(F.hi[0], len, 0.06, 'the bow');
    expect(F.lo[1], name).toBeLessThan(-4);
    expect(F.hi[1], name).toBeGreaterThan(25);
    close(F.lo[2], -F.hi[2], 0.05, 'the two sides');
    expect(S.sea, name).toBe(0);
    expect(S.kind, name).toBe(kind);
    expect(S.length, name).toBe(len);
    close(S.beam, F.hi[2] - F.lo[2], 3.5, 'her beam');
    /* her waterline, for the sea's wash and wake: it ends short of the bow, which hangs over the water */
    const W = S.waterline,
      last = W.outline[W.outline.length - 1];
    expect(W.stern, name).toBe(W.outline[0][0]);
    expect(W.stem, name).toBe(last[0]);
    expect(W.stem, name).toBeLessThan(len - 3);
    W.outline.forEach(([x, half], i) => {
      if (i) expect(x, name).toBeGreaterThan(W.outline[i - 1][0]);
      expect(half, name).toBeGreaterThan(0);
      expect(half, name).toBeLessThan(S.beam / 2 + 0.01);
    });
    /* what is a part: everything fixed, the aerials that turn about their posts, her number */
    const parts = Object.keys(N)
      .filter(k => N[k].prims.length)
      .sort();
    const fixed = parts.filter(k => !/^(radar|mount_(gun|ciws|cell))\d$/.test(k));
    expect(fixed, name).toEqual(near ? ['hull', 'names', 'rails'] : ['hull', 'names']);
    if (near) {
      const R = F.J.materials[N.rails.prims[0].material];
      expect(R.alphaMode, name).toBe('BLEND');
      expect(R.doubleSided, name).toBe(true);
    }
    expect(parts.length, name).toBeGreaterThan(2);
    for (const k of parts.filter(k => /^radar/.test(k))) {
      expect(N[k].extras.axis, k).toEqual([0, 1, 0]);
      expect(S.poses.turn[k], k).toBeGreaterThan(0);
      expect(N[k].at[1], k).toBeGreaterThan(12);
    }
    /* the places with no shape: whoever fires, smokes or is lit */
    expect(of('gun'), name).toEqual(row('gun', guns));
    expect(of('ciws'), name).toEqual(row('ciws', ciws));
    expect(of('cell'), name).toEqual(row('cell', cells));
    expect(of('stack'), name).toEqual(row('stack', stacks));
    expect(of('lamp'), name).toEqual(['mast', 'port', 'starboard', 'stern']);
    /* what aims turns about an upright axis at its foot: a mount for every gun, and for the two arms of a launcher one
       (the cells of today's ships are let into the deck). In the file it lies as it is stowed: `bearing` says which way,
       and the points it carries are ahead of it there */
    const mounts = parts.filter(k => /^mount_/.test(k)),
      arms = kind.endsWith('60') ? cells / 2 : 0;
    expect(mounts, name).toEqual([
      ...Array.from({ length: arms }, (_, i) => 'mount_cell' + (2 * i + 1)),
      ...row('mount_ciws', ciws),
      ...row('mount_gun', guns),
    ]);
    for (const k of mounts) {
      const { axis, bearing, carries } = N[k].extras,
        [x, y, z] = N[k].at,
        t = (bearing * Math.PI) / 180;
      expect(axis, k).toEqual([0, 1, 0]);
      expect('mount_' + carries[0], k).toBe(k);
      expect(carries.length, k).toBe(k.startsWith('mount_cell') ? 2 : 1);
      for (const c of carries) {
        const [a, b, d] = N[c].at,
          along = (a - x) * Math.cos(t) - (d - z) * Math.sin(t),
          across = (a - x) * Math.sin(t) + (d - z) * Math.cos(t);
        expect(N[c].extras.point, c).toBeTruthy();
        expect(along, `${name}: ${c}`).toBeGreaterThan(1.5);
        expect(Math.abs(across), `${name}: ${c}`).toBeLessThan(1.6);
        expect(b, `${name}: ${c}`).toBeGreaterThan(y);
      }
      /* nothing of it is below its foot, or it would turn through the deck */
      for (const q of N[k].prims)
        expect(F.J.accessors[q.attributes.POSITION].min[1], `${name}: ${k}`).toBeGreaterThan(-0.06);
    }
    for (const k in N) {
      if (!N[k].extras.point) continue;
      expect(N[k].prims.length, k).toBe(0);
      expect(N[k].at[0], k).toBeGreaterThan(-0.1);
      expect(N[k].at[0], k).toBeLessThan(len + 0.1);
      expect(N[k].at[1], k).toBeGreaterThan(3);
      expect(Math.abs(N[k].at[2]), k).toBeLessThan(S.beam / 2 + 0.5);
    }
    expect(N.port.at[2], name).toBeLessThan(-5);
    close(N.port.at[2], -N.starboard.at[2], 0.01, 'the side lamps');
    expect(N.stern.at[0], name).toBeLessThan(2);
    for (const k in N) if (k !== 'mast') expect(N[k].at[1], k).toBeLessThan(N.mast.at[1] + 0.01);
    /* her skin is outside out: a side looks away from the middle line, the deck up (one hull came out inside out
       and was seen through) */
    for (const p of N.hull.prims) {
      const m = F.J.materials[p.material].name,
        k = /^e_(hull|side|boot|foul)$/.test(m) ? 2 : m === 'e_deck' ? 1 : 0;
      if (!k) continue;
      const P = F.floats(p.attributes.POSITION),
        I = F.whole(p.indices);
      let right = 0,
        wrong = 0;
      for (let i = 0; i < I.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map(q => P.subarray(I[i + q] * 3, I[i + q] * 3 + 3)),
          [s, t] = [(k + 1) % 3, (k + 2) % 3],
          area = (b[s] - a[s]) * (c[t] - a[t]) - (b[t] - a[t]) * (c[s] - a[s]),
          out = k === 1 ? area : area * (a[2] + b[2] + c[2]);
        if (out > 0) right += Math.abs(area);
        else wrong += Math.abs(area);
      }
      expect(wrong / (right + wrong), `${name}: ${m} is inside out`).toBeLessThan(0.1);
    }
    /* a gun's muzzle is ahead of everything that stands on her but the bow itself; the supply ship has none */
    if (guns && cells) expect(N.gun1.at[0], name).toBeGreaterThan(N.cell1.at[0]);
    /* her number and her name are the game's to write */
    const T = words(F);
    expect(T.shown('number'), name).toBe(no);
    expect(T.shown('ship').trim(), name).toBe(called);
    expect(F.GLB.number(T.g, 7), name).toBe(true);
    expect(T.shown('number').trim(), name).toBe('7');
    expect(F.GLB.write(T.g, 'ship', 'orlen'), name).toBe(true);
    expect(T.shown('ship').trim(), name).toBe('ORLEN');
    /* the two files say the same of her: the same places at the same points, the same poses and waterline */
    const says = {
      places: Object.keys(N)
        .filter(k => N[k].extras.point)
        .sort()
        .map(k => [k, N[k].extras.point, ...N[k].at.map(v => +v.toFixed(3))]),
      turns: parts
        .filter(k => /^(radar|mount_)/.test(k))
        .map(k => [k, N[k].extras.bearing, N[k].extras.carries, ...N[k].at.map(v => +v.toFixed(3))]),
      poses: S.poses,
      waterline: W,
      length: S.length,
      beam: S.beam,
    };
    if (said[kind]) expect(says, name).toEqual(said[kind]);
    said[kind] = says;
  }
});

test('the port: the ship’s own frame, a quay clear of her side, a berth for every escort, lamps, cranes', () => {
  const F = file('port.glb'),
    N = F.nodes,
    S = F.scene,
    ship = file('ship.glb'),
    box = k => {
      const lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity];
      for (const p of N[k].prims) {
        const a = F.J.accessors[p.attributes.POSITION];
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], a.min[i] + N[k].at[i]);
          hi[i] = Math.max(hi[i], a.max[i] + N[k].at[i]);
        }
      }
      return { lo, hi };
    };
  expect(F.bytes).toBeLessThan(3e6);
  expect(F.J.buffers.length).toBe(1);
  expect(F.tris).toBeGreaterThan(12000);
  expect(F.tris).toBeLessThan(35000);
  /* plain colors and baked shadows: the one picture is the concrete's tile */
  expect((F.J.images || []).length).toBeLessThan(2);
  for (const k in N) {
    expect(N[k].node.rotation, k).toBeUndefined();
    expect(N[k].node.scale, k).toBeUndefined();
  }
  /* her frame: the water where her own file has it, the quays a little over it, their walls down in it */
  expect(S.kind).toBe('port');
  /* (it is no ship: a build once left the last ship's waterline in it, and the sea made a wake for the quay) */
  expect(S.waterline).toBeUndefined();
  expect(S.length).toBeUndefined();
  expect(S.sea).toBe(ship.scene.sea);
  expect(S.quay).toBeGreaterThan(S.sea + 2);
  expect(S.quay).toBeLessThan(S.sea + 5);
  expect(F.lo[1]).toBeLessThan(S.sea - 3);
  /* she lies starboard side to: the quay's face is beyond her waterline, and no further than a brow reaches */
  const half = Math.max(...ship.scene.waterline.outline.map(p => p[1]));
  expect(S.face).toBeGreaterThan(half + 1.5);
  expect(S.face).toBeLessThan(half + 5);
  const parts = Object.keys(N)
    .filter(k => N[k].prims.length)
    .sort();
  expect(parts).toEqual(['brows', 'crane1', 'crane2', 'crane3', 'ground', 'port']);
  /* the cranes' tops turn about their posts; the two on her quay stand clear of her deck's edge */
  for (const k of ['crane1', 'crane2', 'crane3']) {
    expect(N[k].extras.axis, k).toEqual([0, 1, 0]);
    expect(Math.abs(S.poses.turn[k]), k).toBeGreaterThan(0);
    expect(N[k].at[1], k).toBeGreaterThan(S.quay + 8);
  }
  expect(N.crane1.at[2]).toBeGreaterThan(40);
  expect(N.crane2.at[2]).toBeGreaterThan(40);
  /* the stairs to her hangar can be taken off; their bridges end at her side, under the flight deck */
  expect(S.show).toEqual(['brows']);
  const brows = box('brows');
  expect(brows.lo[2]).toBeGreaterThan(half);
  expect(brows.lo[2]).toBeLessThan(half + 1);
  expect(brows.hi[1]).toBeLessThan(-5);
  /* the berths: where the stern is, the way the bow looks, the way the water is, how long a ship it takes */
  const B = Object.keys(N)
      .filter(k => N[k].extras.point === 'berth')
      .sort(),
    lies = [{ lo: [0, -45], hi: [ship.hi[0], 40] }];
  expect(B).toEqual(['berth1', 'berth2', 'berth3', 'berth4']);
  for (const k of B) {
    const E = N[k].extras,
      at = N[k].at,
      /* the room a ship of that length takes there, were she as broad as the broadest of them */
      ends = [
        [at[0], at[2]],
        [at[0] + E.head[0] * E.room + E.out[0] * 32, at[2] + E.head[1] * E.room + E.out[1] * 32],
      ],
      room = {
        lo: [0, 1].map(i => Math.min(ends[0][i], ends[1][i])),
        hi: [0, 1].map(i => Math.max(ends[0][i], ends[1][i])),
      };
    expect(N[k].prims.length, k).toBe(0);
    expect(at[1], k).toBe(S.sea);
    expect(Math.hypot(...E.head), k).toBeCloseTo(1, 6);
    expect(Math.hypot(...E.out), k).toBeCloseTo(1, 6);
    expect(E.head[0] * E.out[0] + E.head[1] * E.out[1], k).toBeCloseTo(0, 6);
    /* nobody lies where another does, or where the ship is */
    for (const o of lies)
      expect(
        [0, 1].some(i => room.lo[i] >= o.hi[i] || room.hi[i] <= o.lo[i]),
        k
      ).toBe(true);
    lies.push(room);
  }
  /* each of her escorts has a berth long enough */
  const escorts = ['destroyer', 'cruiser', 'frigate', 'supply'].map(k => file(k + '.glb').scene.length),
    lens = escorts.sort((a, b) => a - b),
    rooms = B.map(k => N[k].extras.room).sort((a, b) => a - b);
  lens.forEach((len, i) => expect(rooms[i], 'the berth for ' + len + ' m').toBeGreaterThan(len + 4));
  /* the lamps: numbered from 1, over the quays */
  const L = Object.keys(N).filter(k => N[k].extras.point === 'lamp');
  expect(L.length).toBeGreaterThan(11);
  L.forEach((k, i) => {
    expect(N['lamp' + (i + 1)], 'lamp' + (i + 1)).toBeTruthy();
    expect(N[k].prims.length, k).toBe(0);
    expect(N[k].at[1], k).toBeGreaterThan(S.quay + 6);
  });
});

test('the game’s own numbers for the types are the models’: how long they are, where a tug has them, their outlines', () => {
  const { TYPES } = require('./support/pure')();
  for (const [name, t, wheel] of [
    ['fa18e', 'fa18e', true],
    ['fa18f', 'fa18f', true],
    ['ea18g', 'ea18g', true],
    ['f35c', 'f35c', true],
    ['e2d', 'e2d', true],
    ['mh60s', 'mh60s', false],
    ['f4b', 'f4b', true],
    ['a4e', 'a4e', true],
    ['a6a', 'a6a', true],
    ['ea6a', 'ea6a', true],
    ['e1b', 'e1b', true],
    ['ka3b', 'ka3b', true],
    ['sh3a', 'sh3a', false],
  ]) {
    const F = file(name + '.glb'),
      T = TYPES[t],
      off = T.mast || 0,
      xs = T.plan.map(p => p[0] - off),
      along = n => {
        const all = n.prims.map(p => F.J.accessors[p.attributes.POSITION]);
        return [Math.min(...all.map(a => a.min[0])) + n.at[0], Math.max(...all.map(a => a.max[0])) + n.at[0]];
      },
      /* (without a helicopter's rotor) */
      [aft, fore] = wheel ? [F.lo[0], F.hi[0]] : along(F.nodes.body);
    /* (a fueling probe that reaches ahead of the nose is a line of its own; a tail that folds is not in the outline) */
    const probe = (T.lines || []).map(l => l[0] - off);
    expect(Math.abs(Math.max(...xs, ...(wheel ? probe : [])) - fore), t).toBeLessThan(0.15);
    if (t !== 'sh3a') expect(Math.abs(Math.min(...xs) - aft), t).toBeLessThan(0.6);
    /* the boxes the ways are planned with hold the outline, folded and spread */
    for (const open of [false, true]) {
      const half = ps => Math.max(...ps.map(p => p[1])),
        boxes = open && T.open ? T.open.map(b => b[2]) : T.boxes.map(b => (open ? b[3] || b[2] : b[2]));
      expect(Math.max(...boxes), `${t} ${open}`).toBeGreaterThan(
        half((open && T.planOpen) || (open ? T.plan : [[0, T.folded / 2]])) - 0.35
      );
    }
    if (!wheel) continue;
    const [lo, hi] = along(F.nodes.noseGear);
    expect(T.wheel, t).toBeGreaterThan(lo);
    expect(T.wheel, t).toBeLessThan(hi);
    expect(Math.abs(T.wheel - (lo + hi) / 2), t).toBeLessThan(0.35);
  }
});
