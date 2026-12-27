// The models, without a page: the mesher and the airframe are pure and run in Node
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
