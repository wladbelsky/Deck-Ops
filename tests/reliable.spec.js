// What must not go wrong with the player's game: an update that is broken off, graphics that are taken away, a save that
// cannot be written or read, a screen that goes dark
const fs = require('fs'),
  path = require('path'),
  http = require('http');
const { test, expect } = require('@playwright/test');
const root = path.resolve(__dirname, '..'),
  TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/json' };

/* the game on a server of its own: its version, how late the page is, files that do not come */
async function host(o) {
  const srv = http.createServer((q, r) => {
    const url = new URL(q.url, 'http://x'),
      f = url.pathname === '/' ? '/index.html' : url.pathname;
    if (o.broken && o.broken.test(q.url)) return q.socket.destroy();
    fs.readFile(path.join(root, f), (err, data) => {
      if (err) return (r.writeHead(404), r.end());
      if (f === '/index.html') data = String(data).replace(/((?:js\/|style)[^"]+\?v=)\d+/g, '$1' + o.v);
      setTimeout(
        () => {
          r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
          r.end(data);
        },
        f === '/index.html' && o.late ? o.late : 0
      );
    });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { at: `http://127.0.0.1:${srv.address().port}/?noloop&view=board&sw`, close: () => srv.close() };
}
const kept = page =>
  page.evaluate(async () => {
    const c = await caches.open('deck-ops'),
      html = await (await c.match('/')).text(),
      v = [...new Set([...html.matchAll(/js\/\w[^"]*\?v=(\d+)/g)].map(m => m[1]))],
      urls = (await c.keys()).map(q => q.url.replace(location.origin, ''));
    return {
      v: v.join(),
      scripts: [...new Set(urls.filter(u => /^\/js\//.test(u)).map(u => u.split('v=')[1]))].join(),
    };
  });
const plays = page => page.evaluate(() => typeof __t === 'object' && __t.G.S.ac.length > 10);

test('an update that comes late or is broken off never leaves half a game behind', async ({ page, context }) => {
  test.setTimeout(3 * 60 * 1000);
  const o = { v: 1001 },
    h = await host(o);
  await page.goto(h.at);
  await expect.poll(() => kept(page).catch(() => null), { timeout: 40000 }).toEqual({ v: '1001', scripts: '1001' });
  /* the page takes longer than one waits for it: the old game now, the new one the next time, and that a whole one */
  Object.assign(o, { v: 1002, late: 5000 });
  await page.goto(h.at);
  expect(await page.evaluate(() => document.querySelector('script[src*="core.js"]').src)).toContain('v=1001');
  await expect.poll(() => kept(page), { timeout: 40000 }).toEqual({ v: '1002', scripts: '1002' });
  await context.setOffline(true);
  await page.goto(h.at);
  expect(await plays(page)).toBe(true);
  await context.setOffline(false);
  /* the network goes in the middle of the next one: what was there still plays */
  Object.assign(o, { v: 1003, late: 0, broken: /js\/(sim|main|music)\.js\?v=1003/ });
  await page.goto(h.at);
  await page.waitForTimeout(1500);
  expect((await kept(page)).v).toBe('1002');
  await context.setOffline(true);
  await page.goto(h.at);
  expect(await plays(page)).toBe(true);
  await context.setOffline(false);
  /* … and it is made good as soon as it can be */
  o.broken = null;
  await page.goto(h.at);
  expect(await plays(page)).toBe(true);
  await expect.poll(() => kept(page), { timeout: 40000 }).toEqual({ v: '1003', scripts: '1003' });
  h.close();
});

test('when the browser takes the graphics away the game goes on in the plan, and a new page has 3D and the shift', async ({
  page,
}) => {
  test.setTimeout(5 * 60 * 1000);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/index.html?view=board&gl=webgl2&seed=5&missions=0');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    MENU.open('new');
    document.getElementById('card-go').click();
    __t.G.paused = false;
  });
  await page.waitForFunction(() => __t.G.S.t > 2);
  await page.evaluate(() => {
    __t.G.paused = true;
    __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.has('now') && __t.G.three, null, { timeout: 120000 });
  /* one picture for each image of the ship's file, however often it is named */
  expect(
    await page.evaluate(() => {
      const wide = new Set();
      DECK3D.scene.traverse(q => {
        for (const m of [q.material].flat())
          for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap'])
            if (m && m[k] && m[k].image && m[k].image.width === 4096) wide.add(m[k].uuid);
      });
      return wide.size;
    })
  ).toBeLessThan(4);
  const lose = () =>
    page.evaluate(() =>
      document.getElementById('deck3d').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
    );
  const t = await page.evaluate(() => __t.G.S.t);
  await lose();
  await expect(page.locator('#notice')).toBeVisible();
  await expect(page.locator('#notice h2')).toHaveText('The 3D view has stopped');
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#deck3d')).toBeHidden();
  /* on in the plan: the clock runs; 3D asked for again says the same */
  await page.click('#notice-no');
  await expect(page.locator('#notice')).toBeHidden();
  await page.keyboard.press('Space');
  await page.waitForFunction(t => __t.G.S.t > t + 1, t);
  await page.keyboard.press('KeyV');
  await expect(page.locator('#notice')).toBeVisible();
  const was = await page.evaluate(() => __t.G.S.t);
  await page.click('#notice-yes');
  await page.waitForFunction(() => window.__t && DECK3D.has('now') && __t.G.three && !MENU.page, null, {
    timeout: 150000,
  });
  expect(await page.evaluate(() => __t.G.S.t)).toBeGreaterThanOrEqual(was);
  await expect(page.locator('#deck3d')).toBeVisible();
  expect(errors).toEqual([]);
});

test('progress that cannot be kept is said, once', async ({ page }) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (window.fullUp) throw new DOMException('full', 'QuotaExceededError');
      set.call(this, k, v);
    };
  });
  await page.goto('/index.html?noloop&view=board&seed=1');
  await page.click('#card-go');
  await page.evaluate(() => {
    __t.step(3);
    if (!__t.keep()) throw new Error('not kept');
    window.fullUp = true;
    __t.keep();
  });
  await expect(page.locator('#notice h2')).toHaveText('Progress is not being saved');
  await page.keyboard.press('Escape');
  await expect(page.locator('#notice')).toBeHidden();
  await page.evaluate(() => __t.keep());
  await expect(page.locator('#notice')).toBeHidden();
});

test('a ship or a deployment that cannot be read is set aside: the game begins, and takes it back once it can', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/index.html?noloop&view=board');
  const good = await page.evaluate(() => {
    const H = HOME.commission(null, { name: 'MERIDIAN', number: 97, era: 'now' });
    H.funds = 777;
    localStorage.setItem('deckops.ship', '{}');
    localStorage.setItem('deckops.deployment', JSON.stringify({ rules: 1, C: { state: 'running' } }));
    return JSON.stringify(H);
  });
  await page.goto('/index.html?view=board');
  await expect(page.locator('#notice h2')).toHaveText('Your ship and deployment cannot be loaded');
  await page.click('#notice-no');
  await expect(page.locator('#menu')).toBeVisible();
  expect(await page.evaluate(() => [SAVE.ship(), SAVE.tour(), localStorage.getItem('deckops.ship.bad')])).toEqual([
    null,
    null,
    '{}',
  ]);
  /* (a later version can read it) */
  await page.evaluate(good => localStorage.setItem('deckops.ship.bad', good), good);
  await page.reload();
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#notice')).toBeHidden();
  expect(await page.evaluate(() => [SAVE.ship().funds, localStorage.getItem('deckops.ship.bad')])).toEqual([777, null]);
  expect(errors).toEqual([]);
});

test('the screen stays on during a shift, not in the menu', async ({ page }) => {
  await page.addInitScript(() => {
    window.held = 0;
    Object.defineProperty(navigator, 'wakeLock', {
      value: {
        request: async () => {
          held++;
          const l = new EventTarget();
          l.release = async () => (held--, l.dispatchEvent(new Event('release')));
          return l;
        },
      },
    });
  });
  await page.goto('/index.html?view=board&seed=5');
  await page.waitForFunction(() => window.__t);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => held)).toBe(0);
  await page.evaluate(() => {
    MENU.open('new');
    document.getElementById('card-go').click();
    __t.G.paused = false;
  });
  await expect.poll(() => page.evaluate(() => held)).toBe(1);
  await page.evaluate(() => __t.menu('main'));
  await expect.poll(() => page.evaluate(() => held)).toBe(0);
});

test('progress goes into a file and comes back on another device; a file of something else is refused', async ({
  page,
  browser,
}) => {
  await page.goto('/index.html?noloop&view=board');
  await page.evaluate(() => {
    const H = HOME.commission(null, { name: 'MERIDIAN', number: 97, era: 'now' });
    H.funds = 777;
    SAVE.ship(H, 'now');
    PREFS.set('text', 1.3);
  });
  await page.goto('/index.html?view=board');
  await page.click('[data-do="settings"]');
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-do="backup"]')]);
  expect(file.suggestedFilename()).toMatch(/^deck-ops-progress-\d{4}-\d\d-\d\d\.json$/);
  const at = await file.path(),
    kept = JSON.parse(fs.readFileSync(at, 'utf8'));
  expect(Object.keys(kept.data)).toContain('deckops.ship');
  expect(Object.keys(kept.data)).not.toContain('deckops.settings');
  /* another device */
  const other = await (await browser.newContext()).newPage();
  await other.goto(page.url().replace(/\?.*/, '?view=board'));
  await other.evaluate(() => localStorage.setItem('deckops.stats', '{"mine":1}'));
  await other.evaluate(() => (document.getElementById('offer').hidden = true) && MENU.open('settings'));
  const load = async f => {
    const [pick] = await Promise.all([other.waitForEvent('filechooser'), other.click('[data-do="bring"]')]);
    await pick.setFiles(f);
  };
  await load({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await expect(other.locator('#notice h2')).toHaveText('This is not a Deck Ops save');
  await other.click('#notice-no');
  await load(at);
  await expect(other.locator('#notice p')).toContainText('MERIDIAN');
  await Promise.all([other.waitForEvent('load'), other.click('#notice-yes')]);
  await other.waitForFunction(() => window.__t);
  expect(
    await other.evaluate(() => [SAVE.ship().funds, PREFS.now.text, localStorage.getItem('deckops.stats')])
  ).toEqual([777, 1, null]);
  await other.context().close();
});
