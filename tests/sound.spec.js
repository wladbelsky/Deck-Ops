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
  expect(size / 1e6, 'MB').toBeLessThan(8);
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
      n = { launched: 0, landed: 0, most: 0, props: [0, 0] },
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
          if (a.type === 'e2d' && a.state === 'stroke') n.props[0]++;
          if (a.type === 'e2d' && a.state === 'rollout') n.props[1]++;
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
  expect(O.stroke + O.strokeProps).toBe(r.n.launched);
  expect(O.steam).toBe(r.n.launched);
  expect((O.trap || 0) + (O.trap35 || 0) + (O.trapProps || 0)).toBe(r.n.landed + r.bolters);
  expect((O.flyby || 0) + (O.flybyProps || 0)).toBe(r.bolters);
  /* the one with propellers does not sound like a jet, neither off the catapult nor in the wires */
  expect(O.strokeProps).toBe(r.n.props[0]);
  expect(O.trapProps || 0).toBe(r.n.props[1]);
  expect(r.n.props[0]).toBeGreaterThan(0);
  expect(O.chain).toBeGreaterThan(5);
  for (const k of ['idle', 'power', 'tug', 'sea', 'wind', 'way']) expect(r.kinds, k).toContain(k);
  /* (16 of the deck's and four beds; what is replaced is still fading) */
  expect(r.n.most).toBeLessThan(22);
});

test('paused, at 4x, under a card or turned off the deck is still', async ({ page }) => {
  await open(page, 'sound=1&events=2&hard=0');
  await begin(page);
  const r = await page.evaluate(async () => {
    const BEDS = ['sea', 'rough', 'wash', 'way', 'wind', 'masts', 'rain', 'hangar'],
      G = __t.G,
      works = () => SOUND.now.filter(v => !BEDS.includes(v.name)).length,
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

test('an attack on the ship: her guns, missiles, every blast once, and the alarm though the clock has stopped', async ({
  page,
}) => {
  await open(page, 'sound=1&events=2&hard=0');
  await begin(page);
  const r = await page.evaluate(async () => {
    const G = __t.G,
      S = G.S,
      kinds = new Set(),
      single = Object.keys(SOUNDS).filter(k => !SOUNDS[k].loop && !/thunder/.test(k)),
      read = n => SOUND.files.filter(f => f.ok && n.includes(f.name)).length === n.length;
    SOUND.frame(G, false);
    for (let i = 0; i < 100 && !read(single); i++) await new Promise(r => setTimeout(r, 50));
    const once = { ...SOUND.played },
      shot = (t, hit, sam) => ({ at: t, t, hit, sam, dx: 0, b: 0.1, what: '', name: '', id: '' });
    S.raid = {
      t: S.t + 30,
      side: 1,
      x: 166,
      shots: [shot(S.t + 30, false, true), shot(S.t + 33, false, false), shot(S.t + 36, true, false)],
      told: false,
      i: 0,
    };
    SOUND.frame(G, false);
    for (let i = 0; i < 100 && !read(['power']); i++) await new Promise(r => setTimeout(r, 50));
    for (let i = 0; i < 480; i++) {
      SIM.tick(S);
      SOUND.frame(G, false);
      for (const v of SOUND.now) kinds.add(v.name);
      if (i % 20 === 0) await new Promise(r => setTimeout(r, 0));
    }
    const n = {};
    for (const k in SOUND.played) n[k] = SOUND.played[k] - (once[k] || 0);
    /* a collision and a man overboard: the page has stopped the clock in the same frame */
    G.paused = true;
    S.alarm++;
    S.log.push({ t: S.t, text: 'MAN OVERBOARD: no launches', tone: 'bad' });
    S.score.crunches++;
    const before = { ...SOUND.played };
    SOUND.frame(G, false);
    SOUND.frame(G, false);
    return {
      n,
      kinds: [...kinds],
      alarm: S.alarm,
      still: { buzz: SOUND.played.buzz - (before.buzz || 0), crash: SOUND.played.crash - (before.crash || 0) },
    };
  });
  expect(r.n).toMatchObject({ sam: 1, boom: 2, blast: 1, whoop: 1 });
  expect(r.n.gun).toBeGreaterThan(1);
  expect(r.kinds).toContain('power');
  expect(r.still).toEqual({ buzz: 1, crash: 1 });
});

test('an urgent mission is called in Morse code, on each ship by a radio of its time; an emergency has a buzzer', async ({
  page,
}) => {
  await open(page, 'sound=1');
  await begin(page);
  for (const [era, call] of [
    ['now', 'call'],
    ['60', 'call60'],
  ]) {
    const played = await page.evaluate(async era => {
      const G = __t.G,
        S = SIM.create(SCENARIO.day(3, 2, 0, era)),
        /* (each file is read when it is first asked for) */
        told = async text => {
          const was = { ...SOUND.played };
          for (let i = 0; i < 60; i++) {
            S.alarm++;
            S.log.push({ t: S.t, text, tone: 'bad' });
            SOUND.frame(G, false);
            const n = Object.keys(SOUND.played).filter(k => SOUND.played[k] > (was[k] || 0));
            if (n.length) return n;
            await new Promise(r => setTimeout(r, 50));
          }
          return [];
        };
      Object.assign(G, { S, card: null, paused: true });
      SOUND.frame(G, false);
      return [
        DECK.of(S) && DECK.era.id,
        await told('INTERCEPT: two aircraft'),
        await told('EMERGENCY FUEL: 204 lands'),
      ];
    }, era);
    expect(played).toEqual([era, [call], ['buzz']]);
  }
});

test('the ship of the 1960s has single guns and no missiles of her own; a torpedo is heard only where it hits', async ({
  page,
}) => {
  await open(page, 'sound=1&events=2&hard=0&ship=60');
  await begin(page);
  const r = await page.evaluate(async () => {
    const G = __t.G,
      S = G.S,
      read = () => SOUND.files.filter(f => f.ok && /^(round|blast|boom)/.test(f.name)).length;
    SOUND.frame(G, false);
    for (let i = 0; i < 100 && read() < 7; i++) await new Promise(r => setTimeout(r, 50));
    const once = { ...SOUND.played },
      shot = (t, hit, o) => ({ at: t, t, hit, dx: 0, b: 0.1, what: '', name: '', id: '', ...o });
    S.raid = {
      t: S.t + 14,
      side: 1,
      x: DECK.BOW / 2,
      shots: [
        shot(S.t + 14, false, { sam: true }),
        shot(S.t + 17, false, { torp: true }),
        shot(S.t + 20, true, { torp: true }),
      ],
      told: true,
      i: 0,
    };
    for (let i = 0; i < 300; i++) {
      SIM.tick(S);
      SOUND.frame(G, false);
      if (i % 20 === 0) await new Promise(r => setTimeout(r, 0));
    }
    const n = {};
    for (const k in SOUND.played) n[k] = SOUND.played[k] - (once[k] || 0);
    return { n, bow: DECK.BOW, turrets: DECK.era.three.turrets };
  });
  expect(r.turrets).toBe(true);
  expect(r.n.cannon).toBeGreaterThan(0);
  expect(r.n.gun || 0).toBe(0);
  expect(r.n.sam || 0).toBe(0);
  /* one missile that was stopped, one torpedo of two that hit */
  expect(r.n.boom).toBe(1);
  expect(r.n.torpedo).toBe(1);
  expect(r.n.blast || 0).toBe(0);
});

test('a fire burns where the aircraft stands until it is out; a button clicks unless the clicks are off', async ({
  page,
}) => {
  await open(page, 'sound=1&events=2&hard=0');
  await begin(page);
  const r = await page.evaluate(async () => {
    const G = __t.G,
      a = G.S.ac.find(a => a.state === 'parked'),
      burning = () => SOUND.now.filter(v => v.name === 'fire').length;
    SOUND.frame(G, false);
    G.S.fire = { ac: a.id, t0: G.S.t, left: 30, spread: false };
    for (let i = 0; i < 60 && !burning(); i++) {
      await new Promise(r => setTimeout(r, 50));
      SOUND.frame(G, false);
    }
    const on = burning();
    G.S.fire = null;
    SOUND.frame(G, false);
    return { on, out: burning() };
  });
  expect(r).toEqual({ on: 1, out: 0 });
  const clicks = () => page.evaluate(() => (SOUND.frame(__t.G, false), SOUND.played.click || 0));
  await expect.poll(() => page.evaluate(() => SOUND.files.some(f => f.name === 'click1' && f.ok))).toBe(true);
  const n = await clicks();
  await page.evaluate(() => document.getElementById('pause').click());
  expect(await clicks()).toBe(n + 1);
  await page.evaluate(() => (PREFS.now.alarms = 0));
  await page.evaluate(() => document.getElementById('pause').click());
  expect(await clicks()).toBe(n + 1);
});

test('the volumes are sliders: kept, and heard once as they are let go, as loud as they stand', async ({ page }) => {
  await open(page, 'sound=1');
  await page.evaluate(() => {
    __t.menu('settings');
    window.heard = [];
    SOUND.heed = (name, gain) => heard.push([name, gain]);
  });
  const heard = () => page.evaluate(() => heard.splice(0)),
    deck = page.getByLabel('Deck sounds'),
    /* a press somewhere on the line, and the lever dragged on to another place */
    drag = async (slider, from, to) => {
      const b = await slider.boundingBox(),
        at = k => [b.x + 7 + (b.width - 14) * k, b.y + b.height / 2];
      await page.mouse.move(...at(from));
      await page.mouse.down();
      for (const k of [0.25, 0.5, 0.75, 1]) await page.mouse.move(...at(from + (to - from) * k));
      const now = await page.evaluate(() => PREFS.now.deck);
      await page.mouse.up();
      return now;
    };
  /* it is set while it is moved, and nothing is played before it is let go */
  expect(await drag(deck, 0.7, 0.3)).toBeCloseTo(0.3, 5);
  await expect.poll(() => page.evaluate(() => heard.length)).toBe(1);
  const quiet = await heard();
  expect(quiet[0][0]).toBe('rotor');
  expect(await page.locator('.slide output').first().textContent()).toBe('30%');
  /* louder */
  await drag(deck, 0.3, 1);
  await expect.poll(() => page.evaluate(() => heard.length)).toBe(1);
  expect((await heard())[0][1] / quiet[0][1]).toBeCloseTo(1 / 0.3, 1);
  /* the alarms have the menu's own click; by the keys as well */
  const alarms = page.getByLabel('Alarms, clicks');
  await alarms.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => page.evaluate(() => heard.length)).toBe(1);
  expect((await heard())[0][0]).toBe('click2');
  expect(await page.evaluate(() => PREFS.now.alarms)).toBeCloseTo(0.65, 5);
  /* turned off, nothing */
  await page.keyboard.press('Home');
  expect(await page.evaluate(() => PREFS.now.alarms)).toBe(0);
  await page.waitForTimeout(200);
  expect(await heard()).toEqual([]);
  expect(await page.locator('output[for="loud-alarms"]').textContent()).toBe('Off');
  /* the keys up and down go on to the next line */
  await page.keyboard.press('ArrowUp');
  expect(await page.evaluate(() => document.activeElement.dataset.loud)).toBe('deck');
  await page.reload();
  expect(await page.evaluate(() => [PREFS.now.deck, PREFS.now.alarms])).toEqual([1, 0]);
});

test('the film of a lost ship: its fires, every blast, its aircraft and the water; nothing of it goes on afterwards', async ({
  page,
}) => {
  await open(page, 'sound=1');
  await begin(page);
  /* (looked at from off its side, without a picture) */
  await page.evaluate(() => (DECK3D.C.tgt = DECK3D.C.tgt || { x: 0, y: 0, z: 0 }) && DECK3D.cam(...LOSS.eye(10)));
  const at = { x: 100, y: 0, z: 0 },
    film = (t, fires, news) =>
      page.evaluate(
        ([t, fires, news]) => SOUND.film(t, { fires, news }),
        [t, fires, news.map(what => ({ what, p: at }))]
      ),
    now = () => page.evaluate(() => SOUND.now.map(v => v.name).sort());
  const fires = [0.6, 1, 0.8].map((k, i) => ({ i, k, p: at }));
  /* (its files are asked for as it begins) */
  await expect
    .poll(async () => {
      await film(0, fires, []);
      return page.evaluate(() =>
        SOUND.files.filter(f => /blast|boom|steam|wave|fire|sea|wind/.test(f.name)).every(f => f.ok)
      );
    })
    .toBe(true);
  await film(5, fires, ['blast']);
  /* two of its fires, the sea and the wind */
  expect(await now()).toEqual(['fire', 'fire', 'sea', 'wind']);
  await film(15, fires, ['splash', 'splash']);
  await film(19, fires, ['deep']);
  /* all of it goes under, and the water closes over it */
  await expect
    .poll(async () => {
      await film(30, [], []);
      return now();
    })
    .toEqual(['rough', 'sea', 'wash', 'wind']);
  await film(31, [], ['hiss']);
  const played = await page.evaluate(() => SOUND.played);
  /* (of two in the same moment one is heard) */
  expect(played).toMatchObject({ blast: 1, boom: 1, splash: 1, torpedo: 1, hiss: 1 });
  await film(43, [], []);
  expect(await now()).toEqual(['sea', 'wind']);
  /* turned off it is silent */
  await page.evaluate(() => (PREFS.now.deck = 0));
  await film(44, fires, ['blast']);
  expect(await now()).toEqual([]);
  expect(await page.evaluate(() => SOUND.played.blast)).toBe(1);
});

/* (its speakers give nothing of what is low, and all the sounds decoded whole took 130 MB) */
test.describe('on a telephone', () => {
  test.use({
    viewport: { width: 794, height: 357 },
    screen: { width: 794, height: 357 },
    hasTouch: true,
    isMobile: true,
  });
  test('what is quiet is louder than elsewhere, and the sounds are kept at a lower rate', async ({ page }) => {
    await page.addInitScript(() => {
      const decode = BaseAudioContext.prototype.decodeAudioData;
      window.rates = [];
      BaseAudioContext.prototype.decodeAudioData = function (...a) {
        return decode.apply(this, a).then(b => (window.rates.push(b.sampleRate), b));
      };
    });
    await open(page, 'sound=1');
    await begin(page);
    await page.evaluate(() => {
      const on = () => (SOUND.frame(__t.G, false), setTimeout(on, 30));
      on();
    });
    await page.waitForFunction(() => window.rates.length > 10 && SOUND.now.length, null, { timeout: 15000 });
    const r = await page.evaluate(() => ({
      rates: [...new Set(window.rates)],
      small: SOUND.small,
      phone: PREFS.phone,
    }));
    expect(r.phone).toBe(true);
    expect(r.rates).toEqual([24000]);
    for (const k of ['music', 'air', 'voices', 'alarms']) expect(r.small[k], k).toBeGreaterThan(1);
  });
});
