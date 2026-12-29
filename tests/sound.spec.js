// What is heard on deck (js/sound.js): when it may sound at all, what sounds for what, and that every file is named
const fs = require('fs'),
  path = require('path');
const { test, expect } = require('@playwright/test');
const root = path.resolve(__dirname, '..'),
  AUDIO = path.join(root, 'assets', 'audio');

const open = async (page, query) => {
  await page.goto('/index.html?noloop&seed=1&view=board&' + query);
  await page.waitForFunction(() => window.__t);
};
/* the first touch, and a shift that has begun */
const begin = async page => {
  await page.mouse.click(5, 5);
  await page.evaluate(() => {
    __t.G.card = null;
    __t.G.paused = false;
    __t.G.speed = 1;
  });
};

test('every sound has its file, and every file its source and license', () => {
  const list = fs.readFileSync(path.join(root, 'js/sounds.js'), 'utf8'),
    names = [...list.matchAll(/^ {2}(\w+): \{/gm)].map(m => m[1]),
    files = fs.readdirSync(AUDIO).filter(f => f.endsWith('.mp3')),
    said = fs.readFileSync(path.join(AUDIO, 'SOURCES.md'), 'utf8');
  expect(names.length).toBeGreaterThan(15);
  expect(files.map(f => f.slice(0, -4)).sort()).toEqual([...names].sort());
  for (const n of names) expect(said, n).toContain('`' + n + '`');
  const size = files.reduce((s, f) => s + fs.statSync(path.join(AUDIO, f)).size, 0);
  expect(size / 1e6, 'MB').toBeLessThan(5);
});

test('not under automation unless asked, nothing before the first touch, no file before it is heard', async ({
  page,
}) => {
  const asked = [];
  page.on('request', r => /\.mp3/.test(r.url()) && asked.push(r.url()));
  await open(page, '');
  await begin(page);
  expect(await page.evaluate(() => (SOUND.frame(__t.G, false), SOUND.state))).toBe('off');
  await open(page, 'sound=1');
  expect(await page.evaluate(() => (SOUND.frame(__t.G, false), SOUND.state))).toBe('waits');
  expect(asked).toEqual([]);
  await begin(page);
  await page.evaluate(() => SOUND.frame(__t.G, false));
  await expect.poll(() => page.evaluate(() => SOUND.state)).toBe('running');
  await expect.poll(() => asked.length).toBeGreaterThan(1);
  expect(asked.every(u => /\?v=\d+$/.test(u))).toBe(true);
  /* what is not heard on the plan is not asked for */
  expect(asked.some(u => /hangar|masts/.test(u))).toBe(false);
});

test('nearer is louder and brighter, and it is heard from its side', async ({ page }) => {
  await open(page, 'sound=1');
  const r = await page.evaluate(() => {
    /* (as if the deck were seen in 3D: from the port side amidships, looking to starboard) */
    const far = { x: 170, y: 0, z: 0 },
      C = DECK3D.C;
    C.tgt = C.tgt || { x: 0, y: 0, z: 0 };
    Object.assign(C.tgt, { x: 170, y: 0, z: 0 });
    Object.assign(C, { az: -Math.PI / 2, el: 0.2, d: 400 });
    SOUND.listen(true);
    const a = SOUND.heard(far, 50);
    C.d = 60;
    SOUND.listen(true);
    const b = SOUND.heard(far, 50),
      bow = SOUND.heard({ x: 250, y: 0, z: 0 }, 50),
      stern = SOUND.heard({ x: 90, y: 0, z: 0 }, 50);
    SOUND.listen(false);
    return { a, b, bow, stern, plan: [SOUND.heard({ x: 20 }, 50), SOUND.heard({ x: 300 }, 50)] };
  });
  expect(r.b.gain).toBeGreaterThan(r.a.gain * 2);
  expect(r.b.cut).toBeGreaterThan(r.a.cut);
  /* looking to starboard, the bow is on the left hand */
  expect(r.bow.pan).toBeLessThan(-0.3);
  expect(r.stern.pan).toBeGreaterThan(0.3);
  expect(r.plan[0].gain).toBe(r.plan[1].gain);
  expect(r.plan[0].pan).toBeLessThan(r.plan[1].pan);
});

test('a day played: every launch and every landing is heard, and little sounds at once', async ({ page }) => {
  test.setTimeout(90000);
  await open(page, 'sound=1&events=2&hard=0');
  await begin(page);
  const r = await page.evaluate(async () => {
    const G = __t.G,
      n = { launched: 0, landed: 0, most: 0 },
      kinds = new Set(),
      was = new Map(),
      single = Object.keys(SOUNDS).filter(k => !SOUNDS[k].loop);
    /* (they are read as the deck begins to be heard, before the first of them is wanted) */
    SOUND.frame(G, false);
    for (let i = 0; i < 100 && SOUND.files.filter(f => f.ok && single.includes(f.name)).length < single.length; i++)
      await new Promise(r => setTimeout(r, 50));
    for (let i = 0; i < 9000 && !G.S.over; i++) {
      if (i % 5 === 0) HANDLER.play(G.S);
      SIM.tick(G.S);
      for (const a of G.S.ac) {
        const o = was.get(a.id);
        if (a.type !== 'mh60s' && o !== a.state) {
          if (a.state === 'stroke') n.launched++;
          if (a.state === 'rollout') n.landed++;
        }
        was.set(a.id, a.state);
      }
      SOUND.frame(G, false);
      const now = SOUND.now;
      n.most = Math.max(n.most, now.length);
      for (const v of now) kinds.add(v.name);
      if (i % 200 === 0) await new Promise(r => setTimeout(r, 0));
    }
    return {
      n,
      kinds: [...kinds],
      once: SOUND.played,
      bolters: G.S.score.bolters,
      bad: SOUND.files.filter(f => f.bad),
      S: G.S.t,
    };
  });
  expect(r.n.launched).toBeGreaterThan(4);
  expect(r.n.landed).toBeGreaterThan(4);
  expect(r.bad).toEqual([]);
  /* once for each, no more and no less (one that misses the wires has a landing's sound as well) */
  const O = r.once;
  expect(O.stroke).toBe(r.n.launched);
  expect(O.steam).toBe(r.n.launched);
  expect((O.trap || 0) + (O.trap35 || 0)).toBe(r.n.landed + r.bolters);
  expect(O.flyby || 0).toBe(r.bolters);
  expect(O.chain).toBeGreaterThan(5);
  for (const k of ['idle', 'power', 'tug', 'sea', 'wind']) expect(r.kinds, k).toContain(k);
  /* (16 of the deck's and four beds; what is replaced is still fading) */
  expect(r.n.most).toBeLessThan(22);
});

test('paused, at 4x, under a card or turned off the deck is still', async ({ page }) => {
  await open(page, 'sound=1&events=2&hard=0');
  await begin(page);
  const r = await page.evaluate(async () => {
    const G = __t.G,
      works = () => SOUND.now.filter(v => !['sea', 'way', 'wind', 'masts', 'hangar'].includes(v.name)).length,
      /* an aircraft with its engines running */
      a = G.S.ac.find(a => a.state === 'parked' && a.type === 'fa18e');
    a.pilot = true;
    a.dead = false;
    SOUND.frame(G, false);
    for (let i = 0; i < 50 && !works(); i++) {
      await new Promise(r => setTimeout(r, 60));
      SOUND.frame(G, false);
    }
    const out = { on: works() };
    const look = (k, o, back) => {
      Object.assign(G, o);
      SOUND.frame(G, false);
      out[k] = works();
      Object.assign(G, back);
      SOUND.frame(G, false);
    };
    look('paused', { paused: true }, { paused: false });
    look('fast', { speed: 4 }, { speed: 1 });
    look('card', { card: 'pause' }, { card: null });
    out.again = works();
    PREFS.now.deck = 0;
    SOUND.frame(G, false);
    out.off = SOUND.now.length;
    return out;
  });
  expect(r.on).toBeGreaterThan(0);
  expect(r).toMatchObject({ paused: 0, fast: 0, card: 0, off: 0 });
  expect(r.again).toBeGreaterThan(0);
});

test('the settings have a row for the deck, and it is kept', async ({ page }) => {
  await open(page, '');
  await page.evaluate(() => __t.menu('settings'));
  await page.locator('.pick', { hasText: 'Deck sounds' }).getByRole('button', { name: 'Quiet' }).click();
  expect(await page.evaluate(() => PREFS.now.deck)).toBe(0.35);
  await page.reload();
  expect(await page.evaluate(() => PREFS.now.deck)).toBe(0.35);
});
