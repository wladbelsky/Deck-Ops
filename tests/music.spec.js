// The music (js/music.js): its files, what a shift wants to hear, and one piece taking over from another on the same bar of the tune
const fs = require('fs'),
  path = require('path');
const { test, expect } = require('@playwright/test');
const DIR = path.resolve(__dirname, '../assets/music');

const open = async (page, query) => {
  await page.goto('/index.html?noloop&sound=1&seed=1&view=board&' + (query || ''));
  await page.waitForFunction(() => window.__t);
};
/* the page's frames, for the music alone: `menu` and the shift are as window.m says */
const run = page =>
  page.evaluate(() => {
    __t.G.card = null;
    __t.G.paused = false;
    window.m = { menu: false };
    window.heard = [];
    setInterval(() => {
      MUSIC.frame(__t.G, window.m.menu);
      const n = MUSIC.now;
      if (n && heard[heard.length - 1] !== n.mood) heard.push(n.mood);
    }, 16);
  });
const now = page => page.evaluate(() => ({ ...MUSIC.now, last: MUSIC.last, heard: window.heard }));

test('every piece has its file, its line in the list of sources and its bars', async ({ page }) => {
  await open(page);
  const { of, grid } = await page.evaluate(() => ({
      of: [...new Set(Object.values(MUSIC.MOOD).flatMap(m => m.of))],
      grid: MUSIC.GRID,
    })),
    files = fs.readdirSync(DIR).filter(f => f.endsWith('.mp3')),
    said = fs.readFileSync(path.join(DIR, 'SOURCES.md'), 'utf8');
  expect(files.map(f => f.slice(0, -4)).sort()).toEqual([...of].sort());
  for (const f of files) expect(said, f).toContain('`' + f + '`');
  expect(files.reduce((s, f) => s + fs.statSync(path.join(DIR, f)).size, 0) / 1e6, 'MB').toBeLessThan(30);
  /* all but the film's piece are the same tune on the same bars */
  expect(Object.keys(grid).sort()).toEqual(of.filter(n => n !== 'lost').sort());
  /* another joins at the same bar, or near the end at the same place of its phrase, with time to be begun before it */
  const r = await page.evaluate(() => {
    const out = [];
    for (const n in MUSIC.GRID)
      for (const b of [0, 0.25, 7.5, 31, 47.75, 53, 57.5]) {
        const to = MUSIC.fit(n, b);
        out.push([(((to - b) % 4) + 4) % 4, to, MUSIC.second(n, to), Math.abs(MUSIC.bar(n, MUSIC.second(n, to)) - to)]);
      }
    return out;
  });
  for (const [off, to, sec, back] of r) {
    expect(Math.min(off, 4 - off)).toBeLessThan(1e-6);
    expect(to).toBeLessThan(49);
    expect(sec).toBeGreaterThan(1);
    expect(back).toBeLessThan(1e-9);
  }
});

test('what a shift wants: calm, faster for a fire or an emergency, a battle when the ship is attacked', async ({
  page,
}) => {
  await open(page, 'events=2&hard=0');
  const r = await page.evaluate(() => {
    const S = __t.G.S,
      ask = o => {
        const was = {};
        for (const k in o) ((was[k] = S[k]), (S[k] = o[k]));
        const w = MUSIC.wish(S);
        Object.assign(S, was);
        return w;
      },
      a = S.ac.find(a => a.state === 'inbound') || S.ac[0],
      had = { state: a.state, emerg: a.emerg };
    const out = {
      calm: ask({}),
      fire: ask({ fire: { ac: 0, t0: 0, left: 30 } }),
      mob: ask({ mob: S.t + 60 }),
      /* (an attack that nobody knows of yet is not given away) */
      hidden: ask({ raid: { told: false, shots: [] } }),
      raid: ask({ raid: { told: true, shots: [] }, fire: { ac: 0, t0: 0, left: 30 } }),
    };
    Object.assign(a, { state: 'inbound', emerg: true });
    out.fuel = ask({});
    Object.assign(a, had);
    return out;
  });
  expect(r).toEqual({ calm: 'calm', fire: 'fast', mob: 'fast', hidden: 'calm', raid: 'battle', fuel: 'fast' });
});

test('one piece takes over from another at the same bar of the tune, at once going up and late coming down', async ({
  page,
}) => {
  await open(page, 'events=2&hard=0');
  const asked = [];
  page.on('request', r => /music\/.*\.mp3/.test(r.url()) && asked.push(r.url()));
  await run(page);
  /* nothing before the first touch */
  await page.waitForTimeout(300);
  expect(asked).toEqual([]);
  await page.mouse.click(5, 5);
  await expect.poll(async () => (await now(page)).at || 0, { timeout: 15000 }).toBeGreaterThan(2);
  const calm = await now(page);
  expect(calm).toMatchObject({ mood: 'calm', playing: true });
  expect(asked.every(u => /\?v=\d+$/.test(u))).toBe(true);
  /* a fire */
  const joined = async (mood, from) => {
    await expect.poll(async () => (await now(page)).heard.at(-1), { timeout: 12000 }).toBe(mood);
    await page.waitForFunction(m => MUSIC.last && MUSIC.MOOD[m].of.includes(MUSIC.last.to), mood);
    const { last } = await now(page);
    expect(last.from).toBe(from);
    /* a bar is 1.7 to 3.4 s */
    expect(Math.abs(last.was - last.is), JSON.stringify(last)).toBeLessThan(0.06);
    return last;
  };
  await page.evaluate(() => (__t.G.S.fire = { ac: 0, t0: 0, left: 30 }));
  const fast = await joined('fast', calm.name);
  await expect.poll(async () => (await now(page)).gain).toBeGreaterThan(0.5);
  /* the attack comes while it burns */
  await page.evaluate(() => (__t.G.S.raid = { told: true, shots: [] }));
  const battle = await joined('battle', fast.to);
  /* over: it does not fall back at once … */
  await page.evaluate(() => {
    __t.G.S.raid = __t.G.S.fire = null;
  });
  await page.waitForTimeout(1500);
  expect((await now(page)).mood).toBe('battle');
  /* … but when it has been quiet for a while */
  await page.evaluate(() => Object.assign(MUSIC.HOLD, { battle: 0, low: 0.5 }));
  await joined('calm', battle.to);
  /* turned off: silence, and nothing more is read */
  await page.evaluate(() => PREFS.set('music', 0));
  await expect.poll(() => page.evaluate(() => MUSIC.now)).toBeNull();
});

test('a piece that cannot be read stops nothing: the other goes on, the page has no error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/music\/(fast|battle)\d\.mp3/, r => r.abort());
  await open(page, 'events=2&hard=0');
  await run(page);
  await page.mouse.click(5, 5);
  await expect.poll(async () => (await now(page)).at || 0, { timeout: 15000 }).toBeGreaterThan(1);
  const { name, at } = await now(page);
  await page.evaluate(() => (__t.G.S.fire = { ac: 0, t0: 0, left: 30 }));
  await page.waitForTimeout(2500);
  const n = await now(page);
  expect(n).toMatchObject({ mood: 'fast', name, playing: true });
  expect(n.at).toBeGreaterThan(at + 2);
  expect(n.gain).toBeGreaterThan(0.2);
  /* none of it at all */
  await page.route(/music\/.*\.mp3/, r => r.abort());
  await open(page, 'events=2&hard=0');
  await run(page);
  await page.mouse.click(5, 5);
  await page.waitForTimeout(1000);
  expect((await now(page)).playing).toBe(false);
  await page.evaluate(() => __t.step(2));
  expect(errors).toEqual([]);
});

test('the menu has the main theme; Settings has a slider for the music', async ({ page }) => {
  await open(page);
  await run(page);
  await page.evaluate(() => (window.m.menu = true));
  await page.mouse.click(5, 5);
  await expect.poll(async () => (await now(page)).at || 0, { timeout: 15000 }).toBeGreaterThan(0.5);
  expect(await now(page)).toMatchObject({ name: 'main', playing: true });
  await page.evaluate(() => __t.menu('settings'));
  const s = page.locator('[data-loud="music"]');
  await expect(s).toBeVisible();
  await s.fill('30');
  expect(await page.evaluate(() => PREFS.now.music)).toBe(0.3);
});

test('whatever stops a piece, it goes on by itself: a restart after that is not silent (the user)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.els = [];
    const A = window.Audio;
    window.Audio = function () {
      const e = new A();
      els.push(e);
      return e;
    };
  });
  await open(page, 'events=2&hard=0');
  await run(page);
  await page.mouse.click(5, 5);
  const plays = async () => {
    const was = await now(page);
    await page.waitForTimeout(400);
    const is = await now(page);
    return !!is.playing && (is.name !== was.name || is.at > was.at);
  };
  await expect.poll(plays, { timeout: 15000 }).toBe(true);
  /* a call, another program's sound */
  await page.evaluate(() => els.forEach(e => e.pause()));
  await expect.poll(plays, { timeout: 8000 }).toBe(true);
  /* the page is hidden just as one piece takes over from another */
  await page.evaluate(async () => {
    const hide = on => {
      Object.defineProperty(document, 'hidden', { get: () => on, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    __t.G.S.fire = { ac: 0, t0: 0, left: 30 };
    while (els.filter(e => !e.paused).length < 2) await new Promise(r => setTimeout(r, 5));
    hide(true);
    await new Promise(r => setTimeout(r, 900));
    hide(false);
  });
  await expect.poll(async () => (await plays()) && (await now(page)).gain > 0.3, { timeout: 12000 }).toBe(true);
  await page.evaluate(() => __t.G.S.fire === null || __t.menu('pause'));
  await page.evaluate(() => (document.querySelector('[data-do="restart"]').click(), els.forEach(e => e.pause())));
  await expect.poll(plays, { timeout: 8000 }).toBe(true);
});

test('the menu has the main theme round and round, its beginning over its own last chord: no silence (the user)', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.els = [];
    const A = window.Audio;
    window.Audio = function () {
      const e = new A();
      els.push(e);
      return e;
    };
  });
  await page.route(/music\/calm2\.mp3/, r => r.abort());
  await open(page);
  await run(page);
  await page.evaluate(() => (window.m.menu = true));
  await page.mouse.click(5, 5);
  await expect.poll(async () => (await now(page)).at || 0, { timeout: 15000 }).toBeGreaterThan(0.3);
  /* near its end, and how loud it is from then on until the next has been heard for a while */
  const round = () =>
    page.evaluate(async () => {
      const ear = SOUND.ctx.createAnalyser(),
        x = new Float32Array((ear.fftSize = 8192)),
        el = els.find(e => !e.paused),
        t0 = performance.now(),
        r = { low: 1, both: false };
      SOUND.way.connect(ear);
      el.currentTime = MUSIC.second('main', MUSIC.OUT.main) - 3;
      await new Promise(r => setTimeout(r, 1000));
      for (let end = 0; performance.now() - t0 < 20000 && !(end && performance.now() > end);) {
        await new Promise(r => setTimeout(r, 50));
        ear.getFloatTimeDomainData(x);
        r.low = Math.min(r.low, Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length));
        r.both = r.both || els.filter(e => !e.paused).length > 1;
        if (!end && MUSIC.now && MUSIC.now.at < 10) end = performance.now() + 5000;
      }
      return { ...r, last: MUSIC.last, now: MUSIC.now };
    });
  for (let i = 0; i < 2; i++) {
    const r = await round();
    expect(r.last).toEqual({ from: 'main', to: 'main', flow: true });
    expect(r.both).toBe(true);
    expect(r.now).toMatchObject({ name: 'main', mood: 'menu', playing: true });
    /* (the theme lies at about 0.05 to 0.1) */
    expect(r.low).toBeGreaterThan(0.015);
  }
  /* a next one (the fourth) that cannot be read: this one plays to its end, and the one after it comes */
  await page.evaluate(() => (MUSIC.MOOD.menu.of = ['main', 'calm2']));
  const r = await round();
  expect(r.both).toBe(false);
  expect(r.now).toMatchObject({ name: 'main', playing: true });
  expect(errors).toEqual([]);
});
