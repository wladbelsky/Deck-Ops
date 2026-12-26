// The game in a page: it boots without an error, an order given with the mouse is carried out, the keys work, a
// shift ends with its score.
const { test, expect } = require('@playwright/test');

const open = async (page, query) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/index.html?' + (query || 'noloop&seed=1'));
  await expect(page.locator('#card-go')).toBeVisible();
  return errors;
};
/* where a place is on the page */
const at = (page, id) => page.evaluate(id => __t.at(DECK.nodes[id].x, DECK.nodes[id].y), id);
const state = (page, place) =>
  page.evaluate(place => {
    const a = __t.G.S.ac.find(a => a.at === place);
    return a ? { id: a.id, state: a.state, order: a.order && a.order.to } : null;
  }, place);

test('the page boots: the card, the board, the lists', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('#card-body')).toContainText('Deck Ops');
  await page.click('#card-go');
  await expect(page.locator('#card')).toBeHidden();
  await expect(page.locator('#paused')).toBeVisible();
  await expect(page.locator('#launch-list li')).toHaveCount(6);
  await expect(page.locator('#recover-list li')).toHaveCount(6);
  await expect(page.locator('#timeline .land')).toHaveCount(6);
  await expect(page.locator('#clock')).toHaveText('0:00');
  /* the deck is drawn: the canvas is not one colour */
  const colours = await page.evaluate(() => {
    const c = document.getElementById('board'),
      d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
      seen = new Set();
    for (let i = 0; i < d.length; i += 4 * 997) seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
    return seen.size;
  });
  expect(colours).toBeGreaterThan(8);
  expect(errors).toEqual([]);
});

test('click an aircraft, click a place: it goes there; a blocked order waits and says so', async ({ page }) => {
  const errors = await open(page);
  await page.click('#card-go');
  /* the second of the pack is shut in by the first */
  const k2 = await state(page, 'K2');
  await page.mouse.click(...(await at(page, 'K2')));
  expect(await page.evaluate(() => __t.G.sel)).toBe(k2.id);
  await page.mouse.move(...(await at(page, 'C1')));
  await page.evaluate(() => __t.render());
  await expect(page.locator('#info')).toContainText('to launch');
  await page.mouse.click(...(await at(page, 'C1')));
  await page.evaluate(() => __t.render());
  expect(await state(page, 'K2')).toEqual({ id: k2.id, state: 'parked', order: 'C1' });
  await expect(page.locator('#flash')).toContainText('the way is blocked');
  await expect(page.locator('#launch-list li.warn')).toHaveCount(1);
  /* the head of the pack is sent out of the way */
  const k1 = await state(page, 'K1');
  await page.mouse.click(...(await at(page, 'K1')));
  await page.mouse.click(...(await at(page, 'S221')));
  expect(await page.evaluate(id => __t.G.S.ac[id].state, k1.id)).toBe('moving');
  expect(await page.evaluate(() => __t.G.sel)).toBeNull();
  await page.evaluate(() => (__t.step(200), __t.render()));
  expect((await state(page, 'S221')).id).toBe(k1.id);
  expect(await page.evaluate(id => __t.G.S.ac[id].state, k2.id)).toBe('airborne');
  await expect(page.locator('#launch-list li.gone')).toHaveCount(1);
  await expect(page.locator('#log-list')).toContainText('airborne off catapult 1');
  expect(errors).toEqual([]);
});

test('a returning aircraft is promised a place from the list, and goes there once it is down', async ({ page }) => {
  const errors = await open(page);
  await page.click('#card-go');
  /* clear the landing area the quick way: the test owns the state */
  await page.evaluate(() => {
    const S = __t.G.S;
    for (const a of S.ac)
      if (a.group !== 'recover' && DECK.onLA(TYPES.foot(a.type, a.x, a.y, a.h, 0, 0))) a.state = 'airborne';
  });
  await page.locator('#recover-list li').first().click();
  const id = await page.evaluate(() => __t.G.sel);
  expect(id).not.toBeNull();
  await page.mouse.click(...(await at(page, 'B4')));
  expect(await page.evaluate(id => __t.G.S.ac[id].after, id)).toBe('B4');
  await page.evaluate(() => (__t.step(540), __t.render()));
  expect(await page.evaluate(id => __t.G.S.ac[id].at, id)).toBe('B4');
  expect(errors).toEqual([]);
});

test('the clock runs with Space, at the speed chosen; the shift ends with its score', async ({ page }) => {
  const errors = await open(page, 'seed=2');
  await page.click('#card-go');
  await page.keyboard.press('Digit3');
  await page.waitForFunction(() => __t.G.S.t > 3);
  expect(await page.evaluate(() => [__t.G.speed, __t.G.paused])).toEqual([4, false]);
  await page.keyboard.press('Space');
  const t = await page.evaluate(() => __t.G.S.t);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => __t.G.S.t)).toBe(t);
  await expect(page.locator('#paused')).toBeVisible();
  await page.click('#end');
  await expect(page.locator('#card-body')).toContainText('Shift over');
  await expect(page.locator('#card-body')).toContainText('never launched');
  await page.click('#card-next');
  expect(await page.evaluate(() => [__t.G.seed, __t.G.S.t, __t.G.S.over])).toEqual([3, 0, false]);
  expect(errors).toEqual([]);
});
