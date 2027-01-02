// The game as an app: what a browser needs to install it, and playing without a network (sw.js)
const fs = require('fs'),
  path = require('path');
const { test, expect } = require('@playwright/test');
const root = path.resolve(__dirname, '..');

test('the manifest names the game, and its icons are there and as large as it says', () => {
  const M = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  expect(M).toMatchObject({ name: 'Deck Ops', display: 'fullscreen', orientation: 'landscape', start_url: './' });
  expect(M.icons.map(i => i.purpose)).toContain('maskable');
  for (const i of M.icons) {
    const b = fs.readFileSync(path.join(root, i.src));
    expect(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.src).toBe(i.sizes);
  }
});

test('once opened it opens without a network, and at home nothing is kept', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/index.html?noloop&view=board');
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  await page.goto('/?noloop&view=board&sw');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  const kept = () =>
    page.evaluate(async () =>
      (await (await caches.open('deck-ops')).keys()).map(q => q.url.replace(location.origin, ''))
    );
  await expect.poll(async () => (await kept()).includes('/'), { timeout: 30000 }).toBe(true);
  const files = await kept();
  expect(files.filter(f => /^\/js\/.*\?v=\d+$/.test(f)).length).toBe(
    await page.evaluate(() => document.querySelectorAll('script[src^="js/"]').length)
  );
  expect(files.some(f => f.startsWith('/lib/three.min.js'))).toBe(true);
  expect(files.some(f => /\.glb/.test(f))).toBe(false);
  await context.setOffline(true);
  await page.goto('/?noloop&view=board&seed=7&sw');
  expect(await page.evaluate(() => [__t.G.seed, __t.G.S.ac.length > 10])).toEqual([7, true]);
  await context.setOffline(false);
  /* an older version of a file goes when the page has come with all it wants */
  await page.evaluate(async () => {
    const c = await caches.open('deck-ops');
    await c.put('/js/core.js?v=1', new Response('old'));
  });
  await page.goto('/?noloop&view=board&sw');
  await expect.poll(async () => (await kept()).filter(f => f.startsWith('/js/core.js')).length).toBe(1);
  expect(errors).toEqual([]);
});

test('installed, it keeps the 3D models, the sounds and some of the music as well', async ({ page }) => {
  await page.goto('/?noloop&view=board&sw');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  const want = ['js/deck3d.js', 'js/ship-now.js'].flatMap(f =>
    [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(/'(assets\/models\/[^']+)'/g)]
      .map(m => '/' + m[1])
      /* (what is seen in port alone is read when it is) */
      .filter(f => !f.includes('_near'))
  );
  expect(want.length).toBeGreaterThan(8);
  /* the sounds, and a piece or two of each kind of music */
  want.push(
    ...(await page.evaluate(() => [...SOUND.offline(), ...VOICE.offline(), ...MUSIC.offline()].map(f => '/' + f)))
  );
  for (const f of want) expect(fs.existsSync(path.join(root, f.split('?')[0])), f).toBe(true);
  await expect
    .poll(
      () =>
        page.evaluate(async want => {
          const urls = (await (await caches.open('deck-ops')).keys()).map(q => q.url.replace(location.origin, ''));
          return want.filter(w => !urls.includes(w));
        }, want),
      { timeout: 60000 }
    )
    .toEqual([]);
});

test('Settings offers to install it where the browser does', async ({ page }) => {
  await page.goto('/index.html?view=board');
  /* (a mouse is not offered the full screen) */
  await expect(page.locator('#offer')).toBeHidden();
  await page.click('[data-do="settings"]');
  await expect(page.locator('[data-do="install"]')).toHaveCount(0);
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = async () => (window.asked = true);
    window.dispatchEvent(e);
  });
  await page.click('[data-do="install"]');
  expect(await page.evaluate(() => window.asked)).toBe(true);
  await expect(page.locator('[data-do="install"]')).toHaveCount(0);
});
