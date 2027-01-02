// The game in a page: it boots without an error, an order given with the mouse is carried out (to a place, to the
// hangar and back up), an aircraft is held with a key, a collision stops the clock, a shift ends with its score.
const { test, expect } = require('@playwright/test');

const open = async (page, query) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  /* (under ?noloop the page opens with the menu's new shift. Stage 2's shift, where the wind is always right: what these tests are about is the deck) */
  /* (… and most are about it without missions: those have tests of their own) */
  await page.goto(
    '/index.html?' + (query || 'noloop&seed=1&shift=cycle') + (/missions/.test(query || '') ? '' : '&missions=0')
  );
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
  await expect(page.locator('#menu-body')).toContainText('New shift');
  await page.click('#card-go');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#paused')).toBeVisible();
  await expect(page.locator('#launch-list li')).toHaveCount(6);
  await expect(page.locator('#recover-list li')).toHaveCount(6);
  await expect(page.locator('#timeline .land')).toHaveCount(6);
  await expect(page.locator('#clock')).toHaveText('0:00');
  /* the whole cycle is the shift: two launches to look at, the crews, the elevators */
  await expect(page.locator('#launch-head button')).toHaveCount(2);
  await page.click('#launch-head button[data-ev="2"]');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#launch-list li')).toHaveCount(6);
  /* what stands below unfueled says where it has to go, and so do the teams that have nothing to do */
  await expect(page.locator('#launch-list')).toContainText('In hangar');
  await expect(page.locator('#crew-list li.idle[title*="in the hangar"]')).toHaveCount(4);
  await expect(page.locator('#crew-list li')).toHaveCount(8);
  await expect(page.locator('#crew-list')).toContainText('3/3');
  await expect(page.locator('#crew-list .lifts b')).toHaveText(['1', '2', '3', '4']);
  await expect(page.locator('#score')).toContainText('of 1800');
  /* the deck is drawn: the canvas is not one color */
  const colors = await page.evaluate(() => {
    const c = document.getElementById('board'),
      d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
      seen = new Set();
    for (let i = 0; i < d.length; i += 4 * 997) seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
    return seen.size;
  });
  expect(colors).toBeGreaterThan(8);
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
  await expect(page.locator('#info')).toContainText('Launch 1');
  await page.mouse.click(...(await at(page, 'C1')));
  await page.evaluate(() => __t.render());
  expect(await state(page, 'K2')).toEqual({ id: k2.id, state: 'parked', order: 'C1' });
  await expect(page.locator('#flash')).toContainText('the path is blocked');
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
  /* (the radio's last words; a click shows more of them) */
  await page.click('#log-list');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#log-list')).toContainText('launched from catapult 1');
  expect(errors).toEqual([]);
});

test('a returning aircraft is promised a place from the list, and goes there once it is down', async ({ page }) => {
  const errors = await open(page);
  await page.click('#card-go');
  /* clear the landing area the quick way: the test owns the state */
  await page.evaluate(() => {
    const S = __t.G.S;
    for (const a of S.ac)
      if (a.state === 'parked' && DECK.onLA(TYPES.foot(a.type, a.x, a.y, a.h, 0, 0))) a.state = 'airborne';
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
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/index.html?seed=2&view=board');
  await page.click('[data-do="new"]');
  await page.click('#card-go');
  await expect(page.locator('#menu')).toBeHidden();
  await page.keyboard.press('Digit3');
  await page.waitForFunction(() => __t.G.S.t > 3);
  expect(await page.evaluate(() => [__t.G.speed, __t.G.paused])).toEqual([4, false]);
  await page.keyboard.press('Space');
  const t = await page.evaluate(() => __t.G.S.t);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => __t.G.S.t)).toBe(t);
  await expect(page.locator('#paused')).toBeVisible();
  await page.click('#open-menu');
  await page.click('[data-do="end"]');
  await expect(page.locator('#card-body')).toContainText('Shift over');
  await expect(page.locator('#card-body')).toContainText('not launched');
  await page.click('#card-next');
  expect(await page.evaluate(() => [__t.G.seed, __t.G.S.t, __t.G.S.over])).toEqual([3, 0, false]);
  expect(errors).toEqual([]);
});

test('the short shift of stage 1 is still there', async ({ page }) => {
  const errors = await open(page, 'noloop&seed=1&shift=first');
  await expect(page.locator('#menu-body')).toContainText('First shift');
  await page.click('#card-go');
  await expect(page.locator('#launch-head button')).toHaveCount(0);
  await expect(page.locator('#launch-list li')).toHaveCount(6);
  await expect(page.locator('#score')).toContainText('of 1200');
  expect(errors).toEqual([]);
});

test('to the hangar and back: click the hangar to send one below, click one below and an elevator to bring it up', async ({
  page,
}) => {
  const errors = await open(page);
  await page.click('#card-go');
  const p = await state(page, 'S98');
  await page.mouse.click(...(await at(page, 'S98')));
  await page.mouse.click(...(await page.evaluate(() => __t.at('HANGAR'))));
  expect(await page.evaluate(id => [__t.G.S.ac[id].state, __t.G.S.ac[id].below], p.id)).toEqual(['moving', true]);
  await page.evaluate(() => (__t.step(120), __t.render()));
  expect(await page.evaluate(id => __t.G.S.ac[id].state, p.id)).toBe('hangar');
  await expect(page.locator('#log-list')).toContainText('is in the hangar');
  /* one that stands below: chosen in its bay, sent to an elevator */
  const h = await page.evaluate(() => __t.G.S.ac.find(a => a.state === 'hangar' && a.event).id);
  await page.mouse.click(...(await page.evaluate(id => __t.ac(id), h)));
  expect(await page.evaluate(() => __t.G.sel)).toBe(h);
  await page.evaluate(() => __t.render());
  await expect(page.locator('#info')).toContainText('Bring it up');
  await page.mouse.click(...(await at(page, 'E2')));
  expect(await page.evaluate(id => __t.G.S.ac[id].call, h)).toBe('E2');
  await page.evaluate(() => (__t.step(45), __t.render()));
  expect(await page.evaluate(id => [__t.G.S.ac[id].state, __t.G.S.ac[id].at], h)).toEqual(['parked', 'E2']);
  expect(errors).toEqual([]);
});

test('Shift+click: several aircraft chosen together, and an order for after', async ({ page }) => {
  const errors = await open(page);
  await page.click('#card-go');
  const a = await state(page, 'S98'),
    b = await state(page, 'F56');
  await page.mouse.click(...(await at(page, 'S98')));
  await page.keyboard.down('Shift');
  await page.mouse.click(...(await at(page, 'F56')));
  await page.keyboard.up('Shift');
  expect(await page.evaluate(() => __t.G.group)).toEqual([a.id, b.id]);
  await page.evaluate(() => __t.render());
  await expect(page.locator('#info')).toContainText('2 aircraft');
  /* the hangar takes them all */
  await page.mouse.click(...(await page.evaluate(() => __t.at('HANGAR'))));
  expect(await page.evaluate(ids => ids.map(id => __t.G.S.ac[id].below), [a.id, b.id])).toEqual([true, true]);
  expect(await page.evaluate(() => [__t.G.sel, __t.G.group])).toEqual([null, []]);
  /* nobody sits in them: each is towed, and the panel counts the tractors */
  await page.evaluate(() => __t.render());
  await expect(page.locator('#crew-list')).toContainText(/[012]\/3/);
  expect(await page.evaluate(() => SIM.tugsFree(__t.G.S))).toBeLessThan(3);
  /* an order for after: the head of the pack to the edge, and then ahead of the catapult (once the one from the
     street is below: their ways would meet) */
  await page.evaluate(() => (__t.step(150), __t.render()));
  expect(await page.evaluate(id => __t.G.S.ac[id].state, a.id)).toBe('hangar');
  const k1 = (await state(page, 'K1')).id;
  await page.mouse.click(...(await at(page, 'K1')));
  await page.mouse.click(...(await at(page, 'S221')));
  await page.evaluate(() => (__t.step(5), __t.render()));
  await page.mouse.click(...(await page.evaluate(id => __t.ac(id), k1)));
  await page.keyboard.down('Shift');
  await page.mouse.click(...(await at(page, 'B4')));
  await page.keyboard.up('Shift');
  expect(await page.evaluate(id => __t.G.S.ac[id].queue, k1)).toEqual(['B4']);
  await expect(page.locator('#flash')).toContainText('queued, Bow 4');
  await page.evaluate(() => (__t.step(260), __t.render()));
  expect(await page.evaluate(id => [__t.G.S.ac[id].at, __t.G.S.ac[id].queue], k1)).toEqual(['B4', []]);
  expect(errors).toEqual([]);
});

test('H holds an aircraft where it is and lets it go again; a collision stops the clock', async ({ page }) => {
  const errors = await open(page);
  await page.click('#card-go');
  const k1 = (await state(page, 'K1')).id,
    of = id => page.evaluate(id => [__t.G.S.ac[id].state, __t.G.S.ac[id].at], id);
  await page.mouse.click(...(await at(page, 'K1')));
  await page.mouse.click(...(await at(page, 'S221')));
  await page.evaluate(() => (__t.step(12), __t.render()));
  await page.mouse.click(...(await page.evaluate(id => __t.ac(id), k1)));
  await page.keyboard.press('KeyH');
  expect(await of(k1)).toEqual(['parked', null]);
  await page.evaluate(() => (__t.step(5), __t.render()));
  await expect(page.locator('#flash')).toContainText('stopped');
  await expect(page.locator('#info')).toContainText('Stopped by your order');
  await page.click('#info [data-act="hold"]');
  expect((await of(k1))[0]).toBe('moving');
  /* (a minute and a little: it waited for its tractor before it first set off) */
  await page.evaluate(() => (__t.step(90), __t.render()));
  expect(await of(k1)).toEqual(['parked', 'S221']);

  /* two ways that meet, and nobody held: the warning, then the collision — and the clock stops for it */
  await page.evaluate(() => {
    const S = __t.G.S,
      id = at => S.ac.find(a => a.at === at).id;
    SIM.order(S, id('K2'), 'C1');
    SIM.order(S, id('P119'), 'C2');
    __t.G.paused = false;
    __t.step(4);
    __t.render();
  });
  await expect(page.locator('#alarm')).toBeVisible();
  await expect(page.locator('#alarm')).toContainText('COLLISION IN');
  await page.evaluate(() => (__t.step(40), __t.render()));
  expect(await page.evaluate(() => [__t.G.S.score.crunches, __t.G.paused])).toEqual([1, true]);
  await expect(page.locator('#alarm')).toBeHidden();
  await expect(page.locator('#why b')).toHaveText('COLLISION ON DECK');
  await expect(page.locator('#launch-list li.bad')).toHaveCount(2);
  await page.click('#log-list');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#log-list')).toContainText('COLLISION');
  await page.click('#open-menu');
  await page.click('[data-do="end"]');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#card-body')).toContainText('collision');
  expect(errors).toEqual([]);
});

test('a day: the bridge is asked for the wind, the air plan is on the time line, the card tells every launch', async ({
  page,
}) => {
  const errors = await open(page, 'noloop&seed=1&hard=0');
  await expect(page.locator('#menu-body')).toContainText('about 26 minutes');
  await expect(page.locator('#bridge')).toBeHidden();
  /* a longer day, dealt from the same seed */
  await page.click('#menu-body [data-events="3"]');
  expect(await page.evaluate(() => [__t.G.S.events.length, __t.G.S.score.max])).toEqual([3, 3600]);
  await page.click('#menu-body [data-events="2"]');
  await page.click('#card-go');
  await expect(page.locator('#score')).toContainText('of 2400');
  await expect(page.locator('#timeline .win')).toHaveCount(2);
  await expect(page.locator('#timeline .rec')).toHaveText('landings 1');
  await expect(page.locator('#bridge .wod')).toContainText('No wind');
  await expect(page.locator('#recover-head [title="No tanker with fuel in the air"]')).toHaveCount(1);
  /* on the catapult, and it does not go */
  const id = await page.evaluate(() => {
    const S = __t.G.S;
    for (const a of S.ac)
      for (const cat of ['C1', 'C2', 'C3', 'C4'])
        if (a.event === 1 && SIM.check(S, a.id, cat).to === cat) return (SIM.order(S, a.id, cat), a.id);
  });
  await page.evaluate(() => (__t.step(90), __t.render()));
  expect(await page.evaluate(id => [__t.G.S.ac[id].state, __t.G.S.ac[id].why], id)).toEqual([
    'ready',
    'no wind over the deck',
  ]);
  await expect(page.locator('#launch-list li[title*="no wind over the deck"]')).toHaveCount(1);
  /* W asks the bridge; the turn takes a while, then it goes */
  await page.keyboard.press('KeyW');
  expect(await page.evaluate(() => __t.G.S.ship.fox)).toBe(true);
  await page.evaluate(() => __t.render());
  await expect(page.locator('#bridge')).toContainText('Turning');
  await expect(page.locator('#steer')).toContainText('Turn away');
  await page.evaluate(() => (__t.step(80), __t.render()));
  await expect(page.locator('#bridge')).toContainText('Wind OK');
  expect(await page.evaluate(id => __t.G.S.ac[id].state, id)).toBe('airborne');
  await page.click('#steer');
  expect(await page.evaluate(() => __t.G.S.ship.fox)).toBe(false);
  /* the event before is in the stack: D puts it in the holding pattern — nobody comes nearer, and it is listed
     with how long the one with the least fuel can hold — and D again calls it in */
  await page.keyboard.press('KeyD');
  await expect(page.locator('#flash')).toContainText('Landings on hold');
  const held = await page.evaluate(() => {
    const S = __t.G.S,
      gap = () => Math.min(...S.ac.filter(a => a.state === 'inbound').map(a => a.eta - S.t)),
      before = gap();
    __t.step(30);
    __t.render();
    return [S.marshal, Math.abs(gap() - before) < 0.2];
  });
  expect(held).toEqual([true, true]);
  await expect(page.locator('#trouble')).toContainText('Landings on hold');
  await expect(page.locator('#trouble')).toContainText('is lowest on fuel');
  await expect(page.locator('#delta')).toContainText('Resume landings');
  await page.keyboard.press('KeyD');
  await expect(page.locator('#flash')).toContainText('Landings resumed');
  expect(await page.evaluate(() => __t.G.S.marshal)).toBe(false);
  await page.keyboard.press('KeyT');
  await expect(page.locator('#flash')).toContainText('Select an aircraft waiting to land');
  await page.evaluate(() => __t.render());
  await expect(page.locator('[data-act="tank"]')).toHaveCount(0);
  await page.evaluate(() => (__t.step(240), __t.render()));
  await expect(page.locator('#recover-list li')).toHaveCount(6);
  /* those that come back are small aircraft at the side: chosen there too, in either view */
  await page.locator('#stack li').first().click();
  await page.evaluate(() => __t.render());
  await expect(page.locator('#info')).toContainText('Click a spot to park after landing');
  await expect(page.locator('#stack li.sel')).toHaveCount(1);
  await page.keyboard.press('KeyD');
  expect(await page.evaluate(() => [__t.G.S.score.deltas, __t.G.S.marshal])).toEqual([2, true]);
  await page.click('#open-menu');
  await page.click('[data-do="end"]');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#card-body table.events tr')).toHaveCount(3);
  await expect(page.locator('#card-body')).toContainText('launch: 1 on time');
  await expect(page.locator('#bridge')).toBeHidden();
  expect(errors).toEqual([]);
});

test('what goes wrong is chosen on the card, listed while it lasts, and stops the clock when it cannot wait', async ({
  page,
}) => {
  const errors = await open(page, 'noloop&seed=2');
  /* "a little" is the day the page opens with; the same day is dealt again with more, or with nothing */
  expect(await page.evaluate(() => [__t.G.hard, __t.G.S.troubles.length > 0 || !!__t.G.S.wx])).toEqual([1, true]);
  await page.click('#menu-body [data-hard="0"]');
  expect(await page.evaluate(() => [__t.G.S.troubles.length, __t.G.S.wx])).toEqual([0, null]);
  await page.click('#menu-body [data-hard="3"]');
  const dealt = await page.evaluate(() => __t.G.S.troubles.map(T => T.kind));
  expect(dealt.length).toBeGreaterThan(2);
  await page.click('#menu-body [data-hard="0"]');
  await page.click('#card-go');
  await expect(page.locator('#stack li')).toHaveCount(6);
  /* a quiet day, with what goes wrong put in by hand: a catapult, an elevator, rain at night */
  await page.evaluate(() => {
    const S = __t.G.S;
    S.troubles.push(
      { kind: 'cat', t: 2, cat: 'C2', for: 100, done: false },
      { kind: 'lift', t: 2, lift: 'E3', for: 100, done: false }
    );
    S.wx = { night: true, sea: 1, squalls: [{ from: 0, to: 200 }] };
    __t.G.paused = false;
    __t.step(4);
    __t.render();
  });
  await expect(page.locator('#trouble')).toContainText('Cat 2 out of order');
  await expect(page.locator('#trouble')).toContainText('Elevator 3 out of order');
  await expect(page.locator('#crew-list .lifts b.bad')).toHaveText('3');
  await expect(page.locator('#bridge .sky')).toHaveAttribute(
    'title',
    /Night, moderate sea, rain\. Deck crews work at 55% speed/
  );
  await expect(page.locator('#bridge .sky svg')).toHaveCount(3);
  await expect(page.locator('body')).toHaveClass(/night/);
  expect(await page.evaluate(() => __t.G.paused), 'none of these stops the clock').toBe(false);
  /* a man overboard does */
  await page.evaluate(() => {
    __t.G.S.troubles.push({ kind: 'mob', t: 5, for: 60, done: false });
    __t.step(2);
    __t.render();
  });
  expect(await page.evaluate(() => __t.G.paused)).toBe(true);
  await expect(page.locator('#why b')).toHaveText('MAN OVERBOARD');
  await expect(page.locator('#trouble li.bad')).toContainText('Only helicopters can fly');
  /* one that will not start says so in its line and when it is chosen */
  const id = await page.evaluate(() => {
    const S = __t.G.S;
    S.troubles.push({ kind: 'dud', t: 0, event: 1, nth: 1, done: false });
    for (const a of S.ac)
      for (const cat of ['C1', 'C3', 'C4'])
        if (a.event === 1 && SIM.check(S, a.id, cat).to === cat) {
          SIM.order(S, a.id, cat);
          __t.step(120);
          __t.render();
          return a.id;
        }
  });
  expect(await page.evaluate(id => [__t.G.S.ac[id].state, __t.G.S.ac[id].dead], id)).toEqual(['ready', true]);
  await expect(page.locator('#trouble')).toContainText('Engine fault');
  await page.click(`#launch-list li[data-id="${id}"]`);
  await page.evaluate(() => __t.render());
  await expect(page.locator('#info')).toContainText('Tow it to a parking spot');
  expect(errors).toEqual([]);
});

test("the handler: Q shows what it would do, E does it, and the end card sets its day against the player's", async ({
  page,
}) => {
  const errors = await open(page, 'noloop&seed=2&hard=1');
  /* no "Watch": the handler advises, it does not play for the player */
  await expect(page.locator('#card-watch, #auto')).toHaveCount(0);
  await page.click('#card-go');
  await expect(page.locator('#hints')).toBeHidden();
  await page.keyboard.press('q');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#hints')).toContainText('Hints');
  const said = await page.locator('#hints li').allInnerTexts();
  expect(said.length).toBeGreaterThan(0);
  await expect(page.locator('#hints li b').first()).toBeVisible();
  expect(await page.evaluate(() => __t.G.S.ac.filter(a => a.state === 'moving' || a.order).length)).toBe(0);
  await page.keyboard.press('e');
  await page.evaluate(() => {
    __t.step(4);
    __t.render();
  });
  expect(await page.evaluate(() => __t.G.S.ac.filter(a => a.state === 'moving').length)).toBeGreaterThan(0);
  /* A is no key any more */
  await page.keyboard.press('a');
  const end = await page.evaluate(() => {
    const S = __t.G.S;
    for (let i = 0; i < 6000 && !S.over; i++) {
      HANDLER.play(S);
      __t.step(0.5);
    }
    __t.render();
    return { over: S.over, c: S.score };
  });
  expect(end.over).toBe(true);
  expect(end.c.crunches).toBe(0);
  expect(end.c.points).toBeGreaterThan(0.7 * end.c.max);
  /* the player gave orders (E): the handler's own score of the same day is on the card */
  await expect(page.locator('#card-body .par')).toContainText('Calculating the computer');
  await page.evaluate(() => __t.par());
  await expect(page.locator('#card-body .par')).toContainText(/score for this shift: \d+\. You (are|matched)/);
  expect(errors).toEqual([]);
});

test('V shows the deck in 3D — the same state and the same clicks — and V again the board', async ({ page }) => {
  /* (drawn without a graphics card: over a minute when the other tests run beside it) */
  test.setTimeout(4 * 60 * 1000);
  /* (a day that begins with the pack in the landing area: K2) */
  await open(page, 'noloop&seed=2&gl=webgl2');
  await page.click('#card-go');
  await expect(page.locator('#deck3d')).toBeHidden();
  await page.keyboard.press('v');
  await expect(page.locator('#view')).toHaveAttribute('data-tip', 'Plan (V)');
  /* (its files are read when it is first asked for: the board is drawn until then) */
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 90000 });
  await expect(page.locator('#deck3d')).toBeVisible();
  await expect(page.locator('#board')).toBeHidden();
  /* an aircraft stands where the rules have it — the deck's y is the scene's z — and one below is under the deck */
  const at = await page.evaluate(() => {
    const S = __t.G.S,
      up = S.ac.find(a => a.state === 'parked'),
      below = S.ac.find(a => a.state === 'hangar');
    return { up: [up.x, up.y], on: DECK3D.where(S, up), under: DECK3D.where(S, below) };
  });
  expect([at.on.x, at.on.z, at.on.y]).toEqual([at.up[0], at.up[1], 0]);
  expect(at.under.y).toBeLessThan(-8);
  /* by day no lamp is lit */
  expect(await page.evaluate(() => [LAMPS.lit, LAMPS.count])).toEqual([false, { lights: 0, moving: 0, dots: 0 }]);
  /* the same clicks as on the board: an aircraft, then a place — found on the page where the scene has them */
  const k2 = await page.evaluate(() => {
    DECK3D.cam(-90, 60, 120, 87, 5);
    __t.render();
    const a = __t.G.S.ac.find(a => a.at === 'K2');
    return { id: a.id, no: String(a.modex), at: __t.at3(a.x, a.y), to: __t.at3(DECK.nodes.F87.x, DECK.nodes.F87.y) };
  });
  await page.mouse.click(...k2.at);
  expect(await page.evaluate(() => __t.G.sel)).toBe(k2.id);
  await page.mouse.move(...k2.to);
  expect(await page.evaluate(() => __t.G.hover)).toEqual({ place: 'F87' });
  await page.mouse.click(...k2.to);
  expect(await page.evaluate(id => __t.G.S.ac[id].move.to, k2.id)).toBe('F87');
  /* every aircraft on deck has its number written over it */
  await page.evaluate(() => __t.render());
  expect(await page.locator('#tags .tag:visible b').allTextContents()).toContain(k2.no);
  /* the hangar is under the deck: a button sends the chosen one below … */
  await page.mouse.click(...k2.at);
  await page.evaluate(() => __t.render());
  await expect(page.locator('#strike')).toHaveClass('ok');
  await page.click('#strike');
  expect(await page.evaluate(id => __t.G.S.ac[id].below, k2.id)).toBe(true);
  /* … and another cuts the deck away: one that stands there is chosen by a click, and an elevator brings it up */
  await page.evaluate(() => __t.render());
  await page.click('#below');
  const h = await page.evaluate(() => {
    __t.render();
    DECK3D.cam(90, 60, 130, 113, 5);
    __t.render();
    const r = document.getElementById('deck3d').getBoundingClientRect(),
      a = __t.G.S.ac.find(a => a.state === 'hangar'),
      p = DECK3D.at(a.id),
      s = DECK3D.screen(p.x, p.y + 1.5, p.z);
    return { id: a.id, at: [r.left + s[0], r.top + s[1]], to: __t.at3(DECK.nodes.E3.x, DECK.nodes.E3.y) };
  });
  await page.mouse.click(...h.at);
  expect(await page.evaluate(() => __t.G.sel)).toBe(h.id);
  await page.evaluate(() => __t.render());
  await expect(page.locator('#strike')).toHaveClass('note');
  await page.mouse.click(...h.to);
  expect(await page.evaluate(id => (o => o.call || o.order.to)(__t.G.S.ac[id]), h.id)).toBe('E3');
  await page.keyboard.press('g');
  expect(await page.evaluate(() => (DECK3D.cam(-90, 60, 120, 87, 5), __t.render(), __t.G.below))).toBe(false);
  /* a press that turns the camera is no click: nothing is chosen by it */
  const m = await page.evaluate(() => __t.at3(DECK.nodes.K1.x, DECK.nodes.K1.y));
  await page.mouse.move(...m);
  await page.mouse.down();
  await page.mouse.move(m[0] + 60, m[1] + 10, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate(() => [__t.G.sel, DECK3D.C.az !== -Math.PI / 2])).toEqual([null, true]);
  /* the day goes on under it: whoever the handler sends off has moved in the scene too */
  const moved = await page.evaluate(() => {
    const S = __t.G.S,
      was = S.ac.map(a => DECK3D.where(S, a));
    HANDLER.play(S);
    __t.step(30);
    __t.render();
    const gone = (a, i) => (was[i] && a.state === 'moving' ? Math.abs(DECK3D.where(S, a).x - was[i].x) : 0);
    return Math.max(...S.ac.map(gone));
  });
  expect(moved).toBeGreaterThan(5);
  /* what the rules do not follow is drawn all the same: one that has left its catapult is seen climbing away */
  const off = await page.evaluate(() => {
    const S = __t.G.S;
    let a = null;
    for (let i = 0; i < 6000 && !a; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
      a = S.ac.find(a => a.state === 'stroke');
    }
    if (!a) return null;
    const seen = [],
      cat = a.at;
    let crew = [];
    for (let i = 0; i < 60; i++) {
      SIM.tick(S);
      if (i % 5 === 4) {
        __t.render();
        seen.push(DECK3D.at(a.id));
        if (i === 9) crew = CATCREW.seen(cat);
      }
    }
    return { state: a.state, seen, crew };
  });
  expect(off.state).toBe('airborne');
  expect(off.seen[off.seen.length - 1].y).toBeGreaterThan(3);
  /* and its catapult's officer has given the signal, down on a knee with an arm along the track */
  const officer = off.crew.find(q => q.who === 'officer');
  expect(officer.armR).toBeGreaterThan(80);
  expect(officer.y).toBeLessThan(-0.15);
  await page.keyboard.press('v');
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#deck3d')).toBeHidden();
});

test('a night shift has its lamps: those of the ship, and those of what moves; the set of lights never changes', async ({
  page,
}) => {
  test.setTimeout(4 * 60 * 1000);
  await open(page, 'noloop&night&seed=1&gl=webgl2');
  await page.click('#card-go');
  const seen = await page.evaluate(async () => {
    await __t.view(true);
    const S = __t.G.S,
      /* the lights the materials are compiled for: with WebGL 2 one more or one less is seconds of waiting */
      set = () => {
        let n = 0;
        DECK3D.scene.traverseVisible(o => (n += o.isLight ? 1 : 0));
        return n;
      };
    __t.render();
    const still = { ...LAMPS.count, set: set() };
    let a = null;
    for (let i = 0; i < 9000 && !a; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
      a = S.ac.find(a => a.state === 'stroke');
    }
    __t.step(0.5);
    __t.render();
    return { lit: LAMPS.lit, still, stroke: { ...LAMPS.count, set: set() } };
  });
  expect(seen.lit).toBe(true);
  /* the floodlights, and the glow of every lamp along the deck's edge and on the landing area */
  expect(seen.still.lights).toBeGreaterThanOrEqual(10);
  expect(seen.still.dots).toBeGreaterThan(100);
  /* an aircraft at full power lights the deck, and wears its own lamps */
  expect(seen.stroke.moving).toBeGreaterThan(0);
  expect(seen.stroke.dots).toBeGreaterThan(seen.still.dots + 5);
  expect(seen.stroke.set).toBe(seen.still.set);
});

test('a squall in 3D: the drops, the closed sky, the wet deck — and nothing of it before and after', async ({
  page,
}) => {
  test.setTimeout(4 * 60 * 1000);
  const errors = await open(page, 'noloop&seed=1&gl=webgl2');
  await page.click('#card-go');
  const seen = await page.evaluate(async () => {
    await __t.view(true);
    const S = __t.G.S,
      out = [],
      look = () => {
        __t.render();
        return { drops: RAIN.now === 'rain', mist: SEA.U.mist.value };
      };
    S.wx = { night: false, sea: 0, squalls: [{ from: 100, to: 200 }] };
    for (let i = 0; i < 4; i++) look();
    out.push(look());
    S.t = 160;
    out.push(look());
    S.t = 700;
    out.push(look());
    return out;
  });
  expect(seen.map(s => s.drops)).toEqual([false, true, false]);
  expect(seen[1].mist).toBeLessThan(1000);
  expect(seen[2].mist).toBeGreaterThan(2500);
  if (Array.isArray(errors)) expect(errors).toEqual([]);
});

/* ---- the menu ---- */
test('the main menu: a shift is dealt as it is asked for, paused, left and gone on with after the page was closed', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/index.html?view=board&seed=3');
  await expect(page.locator('#menu .item')).toHaveText([
    /Deployment/,
    /Single shift/,
    'Lessons',
    /Achievements/,
    'Statistics',
    /How to play/,
    /Settings/,
  ]);
  await expect(page.locator('#panels')).toBeHidden();
  /* behind it another shift plays by itself, and the player's own waits */
  await page.waitForFunction(() => REEL.S && REEL.S.t > 53);
  expect(await page.evaluate(() => __t.G.S.t)).toBe(0);
  await page.click('[data-do="new"]');
  await page.click('#menu-body [data-events="3"]');
  await page.click('#menu-body [data-sky="night"]');
  await page.click('#menu-body [data-rain="rain"]');
  await page.click('#card-go');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#panels')).toBeVisible();
  const was = await page.evaluate(() => {
    const w = SIM.weather(__t.G.S);
    __t.step(75);
    __t.G.S.ac[0].modex = 777;
    return { n: __t.G.S.events.length, night: w.night, rain: w.rain, seed: __t.G.seed };
  });
  expect(was).toEqual({ n: 3, night: true, rain: true, seed: 3 });
  /* Esc: the clock waits; the main menu keeps the shift */
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toContainText('Paused');
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeHidden();
  await page.keyboard.press('Escape');
  await page.click('[data-do="leave"]');
  await expect(page.locator('#menu .item').first()).toContainText('Continue');
  await page.goto('/index.html?view=board');
  await expect(page.locator('#menu .item').first()).toContainText('1:15');
  await page.click('[data-do="continue"]');
  await expect(page.locator('#paused')).toBeVisible();
  expect(
    await page.evaluate(() => [Math.round(__t.G.S.t), __t.G.S.ac[0].modex, __t.G.S.events.length, __t.G.seed])
  ).toEqual([75, 777, 3, 3]);
  /* a shift that is over is kept no more */
  await page.click('#open-menu');
  await page.click('[data-do="end"]');
  await expect(page.locator('#card-body')).toContainText('Shift over');
  await page.click('#card-menu');
  await expect(page.locator('#menu .item').first()).toContainText('Deployment');
  expect(errors).toEqual([]);
});

test('the settings hold: the text, the limit of the frame rate, the view the game opens in', async ({ page }) => {
  await page.goto('/index.html?view=board');
  await page.click('[data-do="settings"]');
  await page.click('[data-text="1.3"]');
  await page.click('[data-fps="30"]');
  await page.click('[data-quality="low"]');
  await page.reload();
  expect(await page.evaluate(() => PREFS.now)).toEqual({
    quality: 'low',
    fps: 30,
    view: '3d',
    text: 1.3,
    hints: false,
    taps: 2,
    deck: 0.7,
    alarms: 0.7,
    voices: 0.7,
    music: 0.6,
    tips: true,
    ask: true,
    whole: false,
  });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--zoom'))).toBe('1.3');
  /* frames are drawn no oftener than the limit says */
  const drawn = await page.evaluate(
    () =>
      new Promise(done => {
        const real = REEL.frame;
        let n = 0;
        REEL.frame = function (...a) {
          n++;
          return real.apply(REEL, a);
        };
        setTimeout(() => done(n), 2000);
      })
  );
  expect(drawn).toBeGreaterThan(5);
  expect(drawn).toBeLessThan(66);
});

test('behind the menu: launches and landings, one shot after another', async ({ page }) => {
  await page.goto('/index.html?noloop&seed=1');
  const kinds = await page.evaluate(() => {
    const seen = [];
    for (let i = 0; i < 9000 && seen.length < 14; i++) {
      REEL.frame(0.1, false, () => {});
      if (REEL.shot && seen[seen.length - 1] !== REEL.shot) seen.push(REEL.shot);
    }
    return seen.map(s => s.kind);
  });
  expect(kinds.length).toBe(14);
  expect(kinds).toContain('launch');
  expect(kinds).toContain('landing');
  expect(kinds.filter(k => k === 'ship' || k === 'crew').length).toBeGreaterThan(3);
});

test('how to play: every leaf has a picture that moves, and few words', async ({ page }) => {
  await page.goto('/index.html?view=board');
  await page.click('[data-do="rules"]');
  /* the first one moves at once (it stood still for five seconds: the user) */
  const where = () =>
    page.evaluate(() => [...document.querySelectorAll('.lesson .j')].map(j => (m => [m.e, m.f])(j.getCTM())));
  await expect(page.locator('.lesson')).toBeVisible();
  const was = await where();
  await page.waitForTimeout(700);
  const now = await where();
  expect(Math.max(...now.map((p, i) => Math.hypot(p[0] - was[i][0], p[1] - was[i][1])))).toBeGreaterThan(3);
  const n = await page.evaluate(() => LESSONS.all.length);
  for (let i = 0; i < n; i++) {
    if (i < n - 1)
      expect(
        await page.evaluate(() => document.querySelector('.leaf').getAnimations({ subtree: true }).length)
      ).toBeGreaterThan(1);
    const words = await page.evaluate(
      () =>
        [...document.querySelectorAll('.leaf p')]
          .map(p => p.textContent)
          .join(' ')
          .split(/\s+/).length
    );
    expect(words).toBeLessThan(32);
    if (i < n - 1) await page.click('[data-leaf="1"]');
  }
  await expect(page.locator('.keys kbd')).toHaveCount(16);
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu .item').first()).toContainText('Deployment');
});

/* everything goes wrong at once, on a deck in the middle of its work */
const worst = page =>
  page.evaluate(() => {
    const G = __t.G,
      S = G.S;
    for (let i = 0; S.t < 430 && !S.over; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
    const on = S.ac.filter(a => SIM.onDeck(a) && !a.move && a.at),
      air = S.ac.filter(a => a.state === 'inbound');
    S.fire = { ac: on[0].id, t0: S.t, left: SIM.K.FIRE, spread: false };
    on[0].burn = true;
    on[1].hung = 1;
    on[2].down = { kind: 'major', left: 150, what: 'hydraulic failure' };
    S.catDown.C2 = S.t + 200;
    S.lift.E3.down = S.t + 180;
    S.mob = S.t + 60;
    S.marshal = true;
    if (air[1]) air[1].emerg = true;
    if (air[2]) air[2].after = 'F87';
    S.wx = { night: true, sea: 2, squalls: [{ from: 0, to: 900 }] };
    G.sel = on[2].id;
    G.group = [on[2].id];
    G.rev++;
    __t.render();
  });
for (const [w, h] of [
  [1280, 720],
  [1600, 900],
  [1920, 1080],
])
  test(`no word is cut and no panel lies on another, with everything wrong at once: ${w} × ${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page, 'noloop&seed=1&hard=3');
    await page.click('#card-go');
    await worst(page);
    await expect(page.locator('#trouble li')).toHaveCount(8);
    const bad = await page.evaluate(() => {
      const out = [],
        seen = el => el.getClientRects().length > 0;
      /* cut: wider or higher than the box that hides what does not fit */
      for (const el of document.querySelectorAll(
        '#panels *, #side *, #trouble *, #crew *, #radio *, #below, #top button'
      )) {
        if (!seen(el) || el.closest('svg')) continue;
        const c = getComputedStyle(el);
        if (c.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1)
          out.push(`cut: ${el.tagName} ${el.className} "${el.textContent}"`);
      }
      for (const el of document.querySelectorAll('.panel')) {
        const p = el.getBoundingClientRect();
        for (const k of el.querySelectorAll('*'))
          if (seen(k) && !k.closest('svg')) {
            const r = k.getBoundingClientRect();
            if (r.right > p.right + 1 || r.bottom > p.bottom + 1)
              out.push(`out of its panel: ${k.tagName} "${k.textContent}"`);
          }
      }
      const boxes = ['bridge', 'stack', 'trouble', 'crew-list', 'log-list', 'paused', 'panels', 'top']
        .map(id => document.getElementById(id))
        .filter(seen)
        .map(el => [el.id, el.getBoundingClientRect()]);
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++) {
          const [a, p] = boxes[i],
            [b, q] = boxes[j];
          if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1)
            out.push(`${a} over ${b}`);
        }
      return out;
    });
    expect(bad).toEqual([]);
  });

test('no word is cut through whole days with everything going wrong, whoever is chosen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, 'noloop&seed=1&hard=3');
  await page.click('#card-go');
  const cut = await page.evaluate(() => {
    const out = new Set(),
      G = __t.G;
    for (const seed of [1, 2, 3, 4]) {
      /* (every other of them with missions) */
      G.S = SIM.create(seed % 2 ? SCENARIO.day(seed, 2, 3) : SCENARIO.tasks(SCENARIO.day(seed, 2, 3)));
      G.rev++;
      const S = G.S;
      for (let i = 0; i < 15000 && !S.over; i++) {
        if (i % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
        if (i % 100) continue;
        /* (the words are those of a game, plain and short: no dashes, none of the old turns) */
        for (const l of S.log)
          if (/—|\bmend|trapped|\bramp\b|\bstack\b|fouled|overhead/.test(l.text)) out.add('odd: ' + l.text);
        G.sel = (i / 100) % S.ac.length;
        G.group = [G.sel];
        G.tab = (i / 100) % 3;
        G.rev++;
        __t.render();
        for (const el of document.querySelectorAll('#panels *, #side *, #trouble *, #crew *, #radio *')) {
          if (el.closest('svg') || !el.clientWidth) continue;
          if (getComputedStyle(el).overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1)
            out.add('cut: ' + el.textContent);
        }
        for (const el of document.querySelectorAll('#panels, #trouble, #side, #crew, [title]')) {
          const t = (el.title || '') + ' ' + (el.title ? '' : el.innerText);
          if (/—|\bmend|trapped|\bramp\b|\bstack\b|fouled|overhead|undefined|NaN/.test(t)) out.add('odd: ' + t);
        }
        const p = document.getElementById('info').getBoundingClientRect();
        for (const k of document.querySelectorAll('#info *')) {
          const r = k.getBoundingClientRect();
          if (!k.closest('svg') && r.width && (r.right > p.right + 1 || r.bottom > p.bottom + 1))
            out.add('out of the card: ' + document.getElementById('info').innerText);
        }
      }
    }
    return [...out];
  });
  expect(cut).toEqual([]);
});

test('in 3D no label lies on another or under a panel, from wherever one looks, with everything wrong at once', async ({
  page,
}) => {
  test.setTimeout(4 * 60 * 1000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, 'noloop&seed=1&hard=3&gl=webgl2');
  await page.click('#card-go');
  await worst(page);
  await page.evaluate(() => __t.view(true));
  for (const cam of [
    [-131, 23, 330, 170, 0],
    [-90, 12, 200, 120, 10],
    [178, 8, 90, 205, 4],
    [60, 60, 240, 150, 0],
  ]) {
    const seen = await page.evaluate(cam => {
      DECK3D.cam(...cam);
      __t.render();
      const box = el => el.getBoundingClientRect(),
        tags = [...document.querySelectorAll('#tags .tag')]
          .filter(el => el.style.visibility === 'visible')
          .map(el => [el.textContent, box(el)]),
        walls = [...document.querySelectorAll('#bridge, #stack li, #trouble li, #crew-list, #log-list, #below')]
          .filter(el => box(el).width)
          .map(el => [el.id || el.textContent, box(el)]),
        on = (p, q) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1,
        bad = [];
      tags.forEach(([a, p], i) => {
        for (const [b, q] of [...tags.slice(i + 1), ...walls]) if (on(p, q)) bad.push(`${a} on ${b}`);
      });
      const a = __t.G.S.ac[__t.G.sel],
        at = __t.at3(a.x, a.y),
        c = box(document.getElementById('deck3d')),
        there = !!at && at[0] > c.left + 20 && at[0] < c.right - 20 && at[1] > c.top + 60 && at[1] < c.bottom - 20;
      return { n: tags.length, bad, sel: !there || tags.some(([t]) => t.includes(String(a.modex))) };
    }, cam);
    expect(seen.bad).toEqual([]);
    expect(seen.n).toBeGreaterThan(4);
    expect(seen.sel, 'the chosen one is named wherever it is in sight').toBe(true);
  }
});

/* ---- missions (stage 9.1) ---- */
const until = (page, t) =>
  page.evaluate(t => {
    const S = __t.G.S;
    for (let i = 0; S.t < t && !S.over; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
    __t.G.rev++;
    __t.render();
  }, t);

test('missions: a launch is listed by them, and a click puts the selected aircraft on one', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = await open(page, 'noloop&seed=2&hard=2&missions=1');
  await page.click('#card-go');
  await page.evaluate(() => __t.render());
  const flights = page.locator('#launch-list .flight');
  expect(await flights.count()).toBeGreaterThan(1);
  await expect(flights.first()).toContainText('Tanker');
  /* everybody listed for the launch stands under one mission */
  const listed = await page.evaluate(() => {
    const S = __t.G.S;
    return [
      S.ac.filter(a => a.event === S.plan.n).map(a => a.id),
      [...document.querySelectorAll('#launch-list [data-id]')].map(e => Number(e.dataset.id)).sort((a, b) => a - b),
    ];
  });
  expect(listed[1]).toEqual(listed[0]);
  /* one that has no mission takes the place of another */
  const [id, mid] = await page.evaluate(() => {
    const S = __t.G.S,
      a = S.ac.find(a => !a.event && !a.down && SIM.onDeck(a) && a.at),
      m = S.missions.list.find(m => m.ev === S.plan.n && m.kind !== 'tanker');
    __t.G.sel = a.id;
    __t.G.group = [a.id];
    __t.G.rev++;
    __t.render();
    return [a.id, m.id];
  });
  await page.click(`#launch-list [data-mission="${mid}"]`);
  await page.evaluate(() => __t.render());
  expect(await page.evaluate(m => MISSION.get(__t.G.S, m).ac, mid)).toContain(id);
  await expect(page.locator('#flash')).toContainText('assigned');
  await expect(page.locator(`#launch-list .one.sel`)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('the tactical map: missions, flights on their way and a threat; its marks do not lie on each other', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = await open(page, 'noloop&seed=1&hard=3&events=3&missions=1');
  await page.click('#card-go');
  await expect(page.locator('#map')).toBeHidden();
  await page.keyboard.press('m');
  await until(page, 200);
  await expect(page.locator('#map')).toBeVisible();
  expect(await page.locator('#map .jet').count()).toBeGreaterThan(0);
  const seen = { threat: 0, over: [] };
  for (const t of [400, 650, 760, 900, 1200, 1600]) {
    await until(page, t);
    const r = await page.evaluate(() => {
      const marks = [...document.querySelectorAll('#map .aim circle:first-child')].map(e => [
          e.getAttribute('cx') / 1,
          e.getAttribute('cy') / 1,
        ]),
        over = [];
      marks.forEach((a, i) =>
        marks.slice(i + 1).forEach(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < 14 && over.push([a, b]))
      );
      const out = marks.filter(m => Math.abs(m[0]) > 140 || Math.abs(m[1]) > 92);
      return {
        threat: document.querySelectorAll('#map .threat').length,
        over: over.concat(out),
        html: document.getElementById('map').innerHTML,
      };
    });
    seen.threat += r.threat;
    seen.over.push(...r.over);
    expect(r.html).not.toMatch(/NaN|undefined/);
  }
  expect(seen.threat).toBeGreaterThan(0);
  expect(seen.over).toEqual([]);
  /* a mission clicked: its launch is listed */
  const ev = await page.evaluate(() => {
    const b = document.querySelector('#map .aim');
    b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return [MISSION.get(__t.G.S, Number(b.dataset.mission)).ev, __t.G.tab];
  });
  expect(ev[1]).toBe(ev[0]);
  /* (what has stopped the game is told below it: the map can still be closed) */
  await page.evaluate(() => {
    __t.G.S.alarm++;
    SIM.say(__t.G.S, 'MAN OVERBOARD: only helicopters can fly', 'bad');
    __t.render();
  });
  await expect(page.locator('#why')).toBeVisible();
  await page.click('#map button', { timeout: 5000 });
  await page.evaluate(() => __t.render());
  await expect(page.locator('#map')).toBeHidden();
  expect(errors).toEqual([]);
});

test('missions on the end card: each says how it went', async ({ page }) => {
  const errors = await open(page, 'noloop&seed=2&hard=2&missions=1');
  await page.click('#card-go');
  await until(page, 99999);
  await expect(page.locator('#card')).toContainText('Shift over');
  const rows = page.locator('#card .tasks tr');
  expect(await rows.count()).toBeGreaterThan(1);
  for (const t of await rows.allInnerTexts()) expect(t).toMatch(/successful|failed/);
  expect(errors).toEqual([]);
});

test('an attack on the ship in 3D: tracers, a missile, a fire where it hit, and a lost crew is gone', async ({
  page,
}) => {
  test.setTimeout(4 * 60 * 1000);
  await page.setViewportSize({ width: 800, height: 500 });
  const errors = await open(page, 'noloop&seed=2&hard=3&gl=webgl2&missions=1');
  await page.click('#card-go');
  await until(page, 300);
  await page.evaluate(() => {
    const S = __t.G.S;
    PREFS.set('quality', 'low');
    S.missions.calls.length = 0;
    MISSION.raid(S, S.t + 16, 2);
    S.raid.side = -1;
    S.raid.shots.forEach(s => Object.assign(s, { hit: true, sam: false, t: s.at }));
    /* (the second one is met by a missile of the ship's own) */
    Object.assign(S.raid.shots[1], { hit: false, sam: true, t: S.raid.shots[1].at - 1250 / 270 });
    window.R0 = S.raid;
  });
  await page.evaluate(() => __t.view(true));
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 90000 });
  const at = (s, n) =>
    page.evaluate(
      ([s, n]) => {
        const S = __t.G.S;
        while (S.t < R0.t + s - 0.01) {
          SIM.tick(S);
          if (S.t > R0.t + s - n * 0.1) __t.render();
        }
        __t.render();
        return RAID.count();
      },
      [s, n]
    );
  /* the guns open up as soon as they see something, before it has met anything; the ship's own missile leaves its box with
     fire and smoke */
  expect(await page.evaluate(() => RAID.open)).toBeGreaterThan(2000);
  const first = await page.evaluate(() => R0.shots[0].at - R0.t - RAID.open / 270);
  expect((await at(first + 0.6, 5)).rounds).toBeGreaterThan(5);
  const up = await page.evaluate(() => R0.shots[1].t - 5.5 - R0.t);
  expect((await at(up + 0.4, 3)).shots).toBe(1);
  const near = await at(-1.5, 8);
  expect(near.rounds).toBeGreaterThan(20);
  expect(near.bodies).toBeGreaterThan(0);
  /* what aims has turned at it: the escorts' guns, and the ship's own on that side alone */
  const aimed = await page.evaluate(() => {
    const turned = [];
    DECK3D.scene.traverse(
      o =>
        /^(mount_|gun\d)/.test(o.name) &&
        o.children.some(c => c.isMesh) &&
        turned.push([o.name, o.position.z, 2 * Math.asin(o.quaternion.y)])
    );
    return {
      far: turned.filter(q => q[0][0] === 'm' && Math.abs(q[2]) > 0.15).length,
      own: turned.filter(q => q[0][0] === 'g').map(q => [q[1] < 0, Math.abs(q[2]) > 0.02]),
      on: FLEET.company.flatMap(c => [...c.guns, ...c.ciws]).filter(p => p.on).length,
    };
  });
  /* (two escorts sail with a single shift) */
  expect(aimed.far).toBeGreaterThan(1);
  expect(aimed.on).toBeGreaterThan(0);
  expect(aimed.own.length).toBe(4);
  expect(aimed.own.some(q => q[0] && q[1])).toBe(true);
  expect(aimed.own.every(q => q[0] || !q[1])).toBe(true);
  const hit = await at(1, 12);
  expect(hit.embers).toBeGreaterThan(0);
  expect(await page.evaluate(() => __t.G.S.score.hits)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('no escort fires over the carrier: a round goes clear of her for as far as it flies, and there is fire enough left', async ({
  page,
}) => {
  const errors = await open(page, 'noloop&seed=1&hard=0&view=board&missions=1');
  const got = await page.evaluate(() => {
    const S = __t.G.S,
      out = { was: 0, is: 0, through: 0, before: 0 };
    for (let n = 1; n <= 30; n++) {
      S.missions.rs = n * 977;
      S.raid = null;
      MISSION.raid(S, S.t + 5, 1 + (n % 3));
      const all = MISSION.fleet(S, 0);
      for (let t = S.t; t < S.raid.shots[0].at; t += 0.5) {
        const q = MISSION.missile(S.raid, 0, t);
        for (const c of q ? all : []) {
          const p = [c.x - 60, -8, c.z],
            way = Math.hypot(c.x - q.x, c.z - q.z);
          if (way > 1300) continue;
          /* where its rounds go, step by step: over her deck? */
          const s = way / 1220,
            x = q.x + Math.cos(q.h) * 270 * s - p[0],
            z = q.z + Math.sin(q.h) * 270 * s - p[2],
            l = Math.hypot(x, z);
          let over = false;
          for (let m = 0; m < 1400; m += 5) {
            const at = [p[0] + (x / l) * m, p[2] + (z / l) * m];
            over =
              over || (at[0] > 0 && at[0] < DECK.BOW && at[1] > DECK.edge(-1, at[0]) && at[1] < DECK.edge(1, at[0]));
          }
          const free = RAID.free(p, q);
          out.was++;
          out.is += free;
          out.before += over;
          out.through += over && free;
        }
      }
    }
    /* straight away from her, straight at her, and along her side at a distance */
    const at = (x, z, h) => ({ x, z, h, y: -14 });
    out.one = [
      RAID.free([166, -8, 700], at(166, 1500, -Math.PI / 2)),
      RAID.free([166, -8, 700], at(166, -900, Math.PI / 2)),
      RAID.free([166, -8, 1200], at(166, 600, -Math.PI / 2)),
      RAID.free([-400, -8, 600], at(500, 600, Math.PI)),
    ];
    return out;
  });
  expect(got.one).toEqual([true, false, false, true]);
  expect(got.before).toBeGreaterThan(20);
  expect(got.through).toBe(0);
  expect(got.is).toBeGreaterThan(got.was * 0.4);
  expect(errors).toEqual([]);
});

test('paused, nothing moves in 3D: the sea stands still, and goes on with the game', async ({ page }) => {
  test.setTimeout(2 * 60 * 1000);
  await page.setViewportSize({ width: 700, height: 450 });
  const errors = await open(page, 'noloop&seed=1&hard=0&gl=webgl2&missions=1');
  await page.click('#card-go');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    /* (the tests' own page has a sea that never moves: here it goes as it does in the game) */
    const start = DECK3D.start;
    DECK3D.start = (c, o) => start(c, { ...o, still: false });
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 90000 });
  const [was, still, on] = await page.evaluate(async () => {
    let n = 0;
    const step = SEA.step;
    SEA.step = dt => ((n += dt), step.call(SEA, dt));
    const at = [];
    __t.render();
    at.push(n);
    /* (frames go by, the game's clock does not) */
    for (let i = 0; i < 3; i++) {
      await new Promise(r => setTimeout(r, 60));
      __t.render();
    }
    at.push(n);
    SIM.tick(__t.G.S);
    __t.render();
    at.push(n);
    return at;
  });
  expect(still).toBe(was);
  expect(on).toBeGreaterThan(still);
  expect(errors).toEqual([]);
});

test('a deployment: an operation is chosen, its shifts are played one after another, and what is left is kept', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const cut = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('#menu-body *')]
        .filter(
          e => !e.closest('svg') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible'
        )
        .map(e => e.textContent)
        .concat($side().scrollHeight > $side().clientHeight + 1 ? ['the page does not fit'] : [])
    );
  await page.addInitScript(() => (window.$side = () => document.querySelector('#menu .side')));
  await page.goto('/index.html?view=board&seed=5');
  await page.click('[data-do="tour"]');
  /* the first time a ship has to be made */
  await expect(page.locator('[data-write="name"]')).toHaveValue('MERIDIAN');
  expect(await cut()).toEqual([]);
  await page.click('[data-do="launch"]');
  await expect(page.locator('#menu .money')).toContainText('150');
  expect(await cut()).toEqual([]);
  await page.click('[data-port="buy"][data-id="fa18e"]');
  await expect(page.locator('#menu .money')).toContainText('90');
  await expect(page.locator('[data-port="buy"][data-id="f35c"]')).toBeDisabled();
  await page.click('[data-do="orders"]');
  for (const n of [0, 1, 2, 3]) {
    await page.click(`[data-level="${n}"]`);
    await expect(page.locator('#menu [data-op]')).toHaveCount(3);
    expect(await cut()).toEqual([]);
  }
  await page.click('[data-level="1"]');
  const name = await page.locator('[data-op="1"] b').innerText();
  await page.click('[data-op="1"]');
  await expect(page.locator('#menu h2')).toContainText(new RegExp(name, 'i'));
  await expect(page.locator('#menu .stop.now')).toHaveCount(1);
  expect(await cut()).toEqual([]);
  await page.click('[data-do="sail"]');
  await expect(page.locator('#menu')).toBeHidden();
  /* left in the middle: the shift is there again, and so is the deployment */
  await page.evaluate(() => {
    const S = __t.G.S;
    for (let i = 0; S.t < 300; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
  });
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-do="restart"]')).toHaveCount(0);
  await page.click('[data-do="leave"]');
  await page.goto('/index.html?view=board');
  await expect(page.locator('[data-do="tour"]')).toContainText('shift 1 of');
  await page.click('[data-do="tour"]');
  await expect(page.locator('#menu .left')).toContainText('5:00');
  await page.click('[data-do="sail"]');
  await expect(page.locator('#menu')).toBeHidden();
  expect(await page.evaluate(() => __t.G.S.t)).toBeGreaterThanOrEqual(300);
  await page.evaluate(() => {
    const S = __t.G.S;
    for (let i = 0; !S.over; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
  });
  await expect(page.locator('#card .scales .ready')).toHaveCount(2);
  await page.click('#card-tour');
  await expect(page.locator('#menu h3')).toContainText('Shift 2 of');
  expect(await cut()).toEqual([]);
  /* a single shift beside it takes nothing from it */
  await page.click('[data-do="back"]');
  await page.click('[data-do="new"]');
  await expect(page.locator('#menu h2')).toContainText('New shift');
  expect(await page.evaluate(() => __t.G.C)).toBeNull();
  await page.click('#menu [data-do="back"]');
  /* to its end: the way home, and the last page */
  await page.evaluate(() => {
    const C = SAVE.tour();
    while (C.state === 'running') {
      const S = SIM.create(CAMPAIGN.shift(C));
      Object.assign(S.score, { points: 700, max: 1000 });
      CAMPAIGN.close(C, S);
    }
    /* (this wing is too small for it: it would be won now) */
    if (C.state === 'won') C.state = 'transit';
    SAVE.tour(C);
  });
  await page.click('[data-do="tour"]');
  await expect(page.locator('#menu h3')).toContainText('The way home');
  await page.click('[data-do="sail"]');
  await expect(page.locator('#launch-list .goal')).toHaveCount(4);
  await page.evaluate(() => SIM.end(__t.G.S));
  await page.click('#card-tour');
  await expect(page.locator('#menu .verdict')).toBeVisible();
  await page.click('[data-do="finish"]');
  await expect(page.locator('#menu .crew')).toHaveCount(13);
  expect(await cut()).toEqual([]);
  await page.click('[data-do="back"]');
  await expect(page.locator('[data-do="tour"]')).not.toContainText('shift');
  /* the ship is kept, with what happened */
  expect(await page.evaluate(() => [SAVE.ship().log.length, SAVE.ship().log[0].state, SAVE.tour()])).toEqual([
    1,
    'won',
    null,
  ]);
  await page.click('[data-do="tour"]');
  await expect(page.locator('#menu h2')).toContainText(/meridian/i);
  expect(errors).toEqual([]);
});

test('the crews: experience is spent in the menu, and what they do by themselves is switched on deck', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/index.html?view=board&seed=5');
  await page.click('[data-do="tour"]');
  await page.click('[data-do="launch"]');
  await page.click('[data-do="orders"]');
  await page.click('[data-op="0"]');
  await expect(page.locator('#menu .learn b')).toHaveText('2');
  await page.click('[data-do="crews"]');
  await expect(page.locator('#menu .crew')).toHaveCount(12);
  await page.click('[data-learn="strike"]');
  await expect(page.locator('[data-assign="strike"]')).toHaveText('On');
  await expect(page.locator('#menu .buy:not(:disabled)')).toHaveCount(0);
  /* (given: enough for three) */
  await page.evaluate(() => {
    __t.G.C.xp = 20;
    MENU.draw();
  });
  for (const k of ['park', 'launch', 'tug', 'fuel']) await page.click(`[data-learn="${k}"]`);
  await expect(page.locator('[data-assign="launch"]')).toHaveText('Off');
  expect(
    await page.evaluate(() => {
      const s = document.querySelector('#menu .side');
      return s.scrollHeight - s.clientHeight;
    })
  ).toBeLessThanOrEqual(1);
  await page.click('[data-do="back"]');
  await page.click('[data-do="sail"]');
  await expect(page.locator('#menu')).toBeHidden();
  const on = page.locator('#crew-list .help.on');
  await expect(page.locator('#crew-list .help')).toHaveCount(3);
  await expect(on).toHaveCount(2);
  await page.click('[data-help="launch"]');
  await expect(page.locator('#flash')).toContainText('at a time');
  await page.click('[data-help="park"]');
  await expect(on).toHaveCount(1);
  await page.click('[data-help="launch"]');
  await expect(on).toHaveCount(2);
  expect(await page.evaluate(() => [__t.G.S.skill.tug, SAVE.tour().help])).toEqual([
    1,
    { strike: true, park: false, launch: true },
  ]);
  /* they work: somebody is sent to a catapult without a word from the player; whom the player sends is theirs */
  const [sent, mine] = await page.evaluate(() => {
    const S = __t.G.S;
    __t.step(40);
    const a = S.ac.find(a => a.move && (DECK.cats[a.move.to] || DECK.nodes[a.move.to].kind === 'hold'));
    __t.G.sel = S.ac.find(b => b.state === 'parked' && b.at === 'S98').id;
    __t.G.group = [__t.G.sel];
    __t.G.rev++;
    return [!!a, __t.G.sel];
  });
  expect(sent).toBe(true);
  const spot = await page.evaluate(() => __t.at(DECK.nodes.S221.x, DECK.nodes.S221.y));
  await page.mouse.click(...(Array.isArray(spot) ? spot : [spot.x, spot.y]));
  expect(await page.evaluate(id => __t.G.S.ac[id].mine, mine)).toBe(true);
  await page.evaluate(id => {
    __t.G.sel = id;
    __t.G.group = [id];
    __t.G.rev++;
    __t.render();
  }, mine);
  await page.click('[data-act="crews"]');
  expect(await page.evaluate(id => [__t.G.S.ac[id].mine, __t.G.sel], mine)).toEqual([false, null]);
  expect(errors).toEqual([]);
});

test('colors: the ship and the squadrons are painted and named, and wear it in 3D', async ({ page }) => {
  test.setTimeout(2 * 60 * 1000);
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = await open(page, 'noloop&seed=5&gl=webgl2&missions=1');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 90000 });
  /* what is on the models: a texture's color near its middle, and a word */
  await page.evaluate(() => {
    MENU.open('main');
    MENU.open('looks');
  });
  await page.locator('[data-write="name"]').fill('orca-7');
  await page.locator('[data-write="name"]').press('Enter');
  await page.locator('[data-write="number"]').fill('12');
  await page.locator('[data-write="number"]').press('Enter');
  await expect(page.locator('#menu .hull')).toHaveText('12');
  await expect(page.locator('.dye button:disabled').first()).toHaveAttribute('title', /Unlocks when you/);
  await page.click('[data-part="fa18e"]');
  await page.locator('[data-write="name"]').fill('Sea Foxes');
  await page.locator('[data-write="name"]').press('Enter');
  await expect(page.locator('.dye')).toHaveCount(5);
  await page.click('[data-dye="tail"][data-color="red"]');
  await expect(page.locator('.dye')).toHaveCount(6);
  await expect(page.locator('[data-color="ace"]')).toHaveAttribute('title', /200 successful missions/);
  await page.click('[data-dye="emblem"][data-color="serpent"]');
  await page.click('[data-dye="paint"][data-color="dark"]');
  /* a pattern has a second color; the locked ones say what opens them */
  await expect(page.locator('[data-dye="camo"][data-color="tiger"]')).toHaveAttribute('title', /five stars/);
  await page.click('[data-dye="camo"][data-color="two"]');
  await expect(page.locator('.dye')).toHaveCount(7);
  await page.click('[data-dye="second"][data-color="light"]');
  expect(
    await page.evaluate(() => {
      const s = document.querySelector('#menu .side');
      return s.scrollHeight - s.clientHeight;
    })
  ).toBeLessThanOrEqual(1);
  await page.waitForTimeout(900);
  const seen = await page.evaluate(() => {
    REEL.studio('fa18e');
    REEL.frame(0.05, true, (S, v) => DECK3D.draw(S, v));
    /* of all the liveries painted anew the one with the red fins; and the letters on either side of the aircraft */
    const all = new Set();
    let plate = null,
      crest = null;
    DECK3D.scene.traverse(o => {
      const l = o.isMesh && o.material.userData && o.material.userData.livery;
      if (l && l.value.image instanceof HTMLCanvasElement) all.add(l.value.image);
      if (o.isMesh && o.material.polygonOffset && o.geometry.attributes.uv.count === 56) plate = o;
      if (o.isMesh && o.material.polygonOffset && o.geometry.attributes.uv.count === 98) crest = o;
    });
    let out = null;
    for (const cv of all) {
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data,
        q = { reds: 0, dark: 0, all: 0 };
      for (let i = 0; i < d.length; i += 4 * 97) {
        q.all++;
        if (d[i] > 120 && d[i + 1] < 60 && d[i + 2] < 60) q.reds++;
        else if (d[i] < 125 && Math.abs(d[i] - d[i + 2]) < 30) q.dark++;
      }
      if (!out || q.reds > out.reds) out = q;
    }
    const P = plate && plate.geometry.attributes.position.array;
    out.plate = P && [Math.min(...P.filter((v, i) => i % 3 === 2)), Math.max(...P.filter((v, i) => i % 3 === 2))];
    /* how many colors the crest on the fins has: it is a picture, not a sign */
    const D = crest && crest.material.map.image.getContext('2d').getImageData(0, 0, 512, 512).data,
      hues = new Set();
    for (let i = 0; D && i < D.length; i += 4 * 31)
      if (D[i + 3] === 255) hues.add((D[i] << 16) | (D[i + 1] << 8) | D[i + 2]);
    out.crest = hues.size;
    return out;
  });
  expect(seen).not.toBeNull();
  expect(seen.reds / seen.all).toBeGreaterThan(0.01);
  /* (dark above, light below) */
  expect(seen.dark / seen.all).toBeGreaterThan(0.35);
  expect(seen.dark / seen.all).toBeLessThan(0.7);
  expect(seen.plate[0]).toBeLessThan(-1.2);
  expect(seen.plate[1]).toBeGreaterThan(1.2);
  expect(seen.crest).toBeGreaterThan(6);
  expect(await page.evaluate(() => [SAVE.ship().name, SAVE.ship().number, SAVE.ship().look.sq.fa18e])).toEqual([
    'ORCA-7',
    12,
    {
      name: 'SEA FOXES',
      paint: 'dark',
      camo: 'two',
      second: 'light',
      tail: 'red',
      stripe: 'yellow',
      emblem: 'serpent',
      special: 'none',
      all: false,
      lead: 0,
    },
  ]);
  expect(errors).toEqual([]);
});

test('every emblem has its picture, and none is like another', async ({ page }) => {
  await open(page, 'noloop&view=board');
  const seen = await page.evaluate(() => {
    const q = HOME.create().look.sq.fa18e,
      ids = Object.keys(HOME.colors('emblem')).filter(id => id !== 'none');
    return {
      ids,
      art: ids.filter(id => (CREST.ART[id] || []).length > 5),
      spare: Object.keys(CREST.ART).filter(id => !ids.includes(id)),
      urls: new Set(ids.map(id => CREST.url(q, id, 96))).size,
    };
  });
  expect(seen.ids.length).toBe(17);
  expect(seen.art).toEqual(seen.ids);
  expect(seen.spare).toEqual([]);
  expect(seen.urls).toBe(17);
});

test('permadeath: a ship that sinks is gone, a new one is made, and its colors and deeds stay', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const spare = () =>
    page.evaluate(() => {
      const s = document.querySelector('#menu .side');
      return s.scrollHeight - s.clientHeight;
    });
  await page.goto('/index.html?view=board&seed=5');
  await page.click('[data-do="tour"]');
  await page.locator('[data-write="name"]').fill('orca-7');
  await page.locator('[data-write="name"]').press('Enter');
  await page.locator('[data-write="number"]').fill('12');
  await page.locator('[data-write="number"]').press('Enter');
  await page.click('[data-perma="true"]');
  await expect(page.locator('#menu .by-perma em')).toContainText('sinks for good');
  await expect(page.locator('[data-write="name"]')).toHaveValue('ORCA-7');
  await page.click('[data-do="launch"]');
  await expect(page.locator('#menu h2')).toContainText('ORCA-7');
  await expect(page.locator('#menu .perma')).toHaveCount(1);
  await page.click('[data-do="orders"]');
  await page.click('[data-op="0"]');
  /* the last hit */
  await page.evaluate(() => {
    const H = SAVE.ship(),
      C = SAVE.tour(),
      S = SIM.create(CAMPAIGN.shift(C));
    H.deeds.win = true;
    H.look.sq.fa18e.name = 'SEA FOXES';
    H.look.sq.fa18e.paint = 'sand';
    SAVE.ship(H);
    C.hull = 1;
    S.score.hits = 3;
    CAMPAIGN.close(C, S);
    SAVE.tour(C);
  });
  await page.goto('/index.html?view=board&seed=5');
  await page.click('[data-do="tour"]');
  await expect(page.locator('#menu .verdict')).toHaveText('Lost at sea');
  expect(await spare()).toBeLessThanOrEqual(1);
  await page.click('[data-do="finish"]');
  await expect(page.locator('#menu h2')).toContainText('New ship');
  await expect(page.locator('#menu .news')).toContainText('ORCA-7 is lost');
  await expect(page.locator('#menu .fleet .sunk')).toContainText('ORCA-7 12');
  expect(await spare()).toBeLessThanOrEqual(1);
  /* there is no way round it */
  await page.click('[data-do="back"]');
  await page.click('[data-do="tour"]');
  await expect(page.locator('#menu h2')).toContainText('New ship');
  await page.click('[data-do="launch"]');
  await expect(page.locator('#menu .money')).toContainText('150');
  await expect(page.locator('#menu .perma')).toHaveCount(0);
  /* it can be turned on in port, and not off again */
  await page.click('[data-do="harden"]');
  await page.click('#menu-body .item[data-do="back"]');
  await expect(page.locator('#menu .perma')).toHaveCount(0);
  await page.click('[data-do="harden"]');
  await page.click('[data-do="hardened"]');
  await expect(page.locator('#menu .perma')).toHaveCount(1);
  await expect(page.locator('[data-do="harden"]')).toHaveCount(0);
  expect(await spare()).toBeLessThanOrEqual(1);
  expect(
    await page.evaluate(() => {
      const H = SAVE.ship();
      return [H.name, H.perma, H.deeds.win, H.look.sq.fa18e.name, H.look.sq.fa18e.paint, H.fleet.length, H.log.length];
    })
  ).toEqual(['MERIDIAN', true, true, 'SEA FOXES', 'sand', 1, 0]);
  expect(errors).toEqual([]);
});

test('the loading screen names the ship: the first one, or the one the player has', async ({ page }) => {
  await page.goto('/index.html?noloop&view=board');
  const head = () =>
    page.evaluate(() => {
      const el = document.getElementById('loading');
      LOADING.show();
      const t = el.querySelector('.head p').textContent;
      LOADING.hide();
      return t;
    });
  expect(await head()).toBe('Flight deck Meridian · 97');
  await page.evaluate(() => SAVE.ship(HOME.commission(null, { name: 'ORCA', number: 7 })));
  await page.reload();
  expect(await head()).toBe('Flight deck ORCA · 7');
});

test('the escorts in 3D: as many as there are, where the rules have them, and one that is lost goes down', async ({
  page,
}) => {
  test.setTimeout(4 * 60 * 1000);
  const errors = await open(page, 'noloop&seed=5&gl=webgl2&missions=1');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 90000 });
  const seen = () => page.evaluate(() => (__t.render(), FLEET.seen()));
  await page.evaluate(() => (__t.G.S.fleet.n = 3));
  /* (their files are read between two frames, which are slow while other 3D tests run beside it) */
  await expect.poll(async () => (await seen()).length, { timeout: 100000 }).toBe(3);
  const off = await page.evaluate(() => {
    const S = __t.G.S,
      want = MISSION.fleet(S, (S.ship.h - S.wind.from) * DEG);
    return FLEET.seen().map(s => Math.hypot(s.x - want[s.i].x, s.z - want[s.i].z));
  });
  for (const d of off) expect(d).toBeLessThan(2);
  /* they say where they fire from */
  expect(await page.evaluate(() => FLEET.company.every(c => c.ciws.length > 0))).toBe(true);
  const was = await seen();
  await page.evaluate(() => {
    const S = __t.G.S;
    S.fleet.hits.push({ i: 1, t: S.t, sunk: true });
    __t.step(45);
  });
  const now = await seen(),
    one = l => l.find(s => s.i === 1);
  expect(one(now).y).toBeLessThan(one(was).y - 4);
  /* (she has stopped: the others leave her astern) */
  expect(one(now).x).toBeLessThan(one(was).x - 100);
  expect(await page.evaluate(() => FLEET.company.length)).toBe(2);
  await page.evaluate(() => __t.step(40));
  expect((await seen()).map(s => s.i)).toEqual([0, 2]);
  expect(errors).toEqual([]);
});

test('in port: the quay behind the menu, with the escorts there are and her own aircraft; at sea it is gone', async ({
  page,
}) => {
  /* (its files are large, and without a graphics card a frame of it takes a second) */
  test.setTimeout(5 * 60 * 1000);
  const errors = await open(page, 'noloop&seed=5&gl=webgl2');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 90000 });
  const frame = () =>
    page.evaluate(() => {
      const d = (S, v) => {
        window.seen = S;
        DECK3D.draw(S, v);
      };
      REEL.frame(0.05, true, d);
      return { port: HARBOR.seen, moored: HARBOR.moored(), way: SEA.hull.speed, ac: seen.ac.map(a => a.type) };
    });
  await page.evaluate(() => {
    const H = HOME.create();
    H.escorts = 1;
    H.wing.push({ type: 'f35c', modex: 700, shifts: 0, sorties: 0 });
    SAVE.ship(H);
    MENU.open('main');
    MENU.open('port');
  });
  await expect.poll(async () => (await frame()).moored, { timeout: 110000 }).toBe(1);
  const at = await frame();
  expect(at).toMatchObject({ port: true, way: 0 });
  /* one of every kind she has is on deck */
  for (const t of ['fa18e', 'fa18f', 'ea18g', 'e2d', 'mh60s', 'f35c']) expect(at.ac).toContain(t);
  /* another escort is bought: it lies there, too */
  await page.evaluate(() => {
    const H = SAVE.ship();
    H.escorts = 2;
    SAVE.ship(H);
    MENU.draw();
  });
  await expect.poll(async () => (await frame()).moored, { timeout: 110000 }).toBe(2);
  /* its colors are looked at there, the ship's and an aircraft's (the user found it strange that it put to sea for that) */
  await page.evaluate(() => MENU.open('looks'));
  expect(await frame()).toMatchObject({ port: true, moored: 2 });
  await page.click('[data-part="e2d"]');
  const one = await frame();
  expect(one).toMatchObject({ port: true, way: 0 });
  expect(one.ac[0]).toBe('e2d');
  /* the film behind the main menu is at sea */
  await page.evaluate(() => MENU.open('main'));
  await expect.poll(async () => (await frame()).port, { timeout: 60000 }).toBe(false);
  expect((await frame()).way).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});

test('what the camera says never lies under the menu: every page, small and tall windows, small and large words', async ({
  page,
}) => {
  await page.goto('/index.html?noloop&view=board&seed=5');
  await page.evaluate(() => SAVE.ship(HOME.create()));
  let seen = 0;
  for (const [width, height] of [
    [1280, 720],
    [1600, 900],
    [1920, 1080],
    [2560, 1307],
    [1500, 1300],
  ]) {
    await page.setViewportSize({ width, height });
    for (const text of [1, 1.3]) {
      const bad = await page.evaluate(async text => {
        PREFS.set('text', text);
        document.documentElement.style.setProperty('--zoom', text);
        const out = [];
        for (const p of ['main', 'new', 'settings', 'rules', 'port', 'offer', 'crews', 'commission', 'looks']) {
          MENU.open('main');
          if (p !== 'main') MENU.open(p);
          const cam = document.getElementById('menu-cam').getBoundingClientRect(),
            deck = document.querySelector('#menu > .deck').getBoundingClientRect();
          if (!cam.width) continue;
          out.push([p, Math.round(cam.left - deck.right), Math.round(innerWidth - cam.right)]);
        }
        return out;
      }, text);
      for (const [p, gap, right] of bad) {
        seen++;
        expect(gap, `${p} at ${width} × ${height}, text ${text}`).toBeGreaterThan(0);
        expect(right).toBeGreaterThan(0);
      }
    }
  }
  expect(seen).toBeGreaterThan(60);
});

test('the speed test plays its scenes, keeps the report and puts back what there was', async ({ page }) => {
  await open(page, 'noloop&view=board');
  await page.evaluate(() => {
    /* (the 3D view is not drawn here: the plan is enough) */
    SPEED.SCENES.length = 1;
    MENU.open('main');
    MENU.open('settings');
  });
  await page.click('[data-do="speed"]');
  await expect(page.locator('#menu-body')).toContainText('about a minute');
  await expect(page.locator('[data-do="copy"]')).toHaveCount(0);
  const was = await page.evaluate(() => (window.__was = __t.G.S).t);
  await page.click('[data-do="measure"]');
  await expect(page.locator('#speed')).toBeVisible();
  await expect(page.locator('#speed p')).toContainText('1 of 1');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('[data-do="copy"]')).toBeVisible({ timeout: 40000 });
  await expect(page.locator('#speed')).toBeHidden();
  expect(await page.evaluate(() => [__t.G.S === __was, __t.G.S.t, __t.G.card, MENU.page])).toEqual([
    true,
    was,
    'menu',
    'speed',
  ]);
  const R = await page.evaluate(() => SAVE.read('deckops.speed'));
  expect(R.scenes.length).toBe(1);
  expect(R.scenes[0].fps).toBeGreaterThan(1);
  expect(R.stopped).toBe(false);
  /* stopped by hand: there is nothing measured yet, and the report there was is not lost */
  await page.click('[data-do="measure"]');
  await page.click('#speed button');
  await expect(page.locator('[data-do="copy"]')).toBeVisible();
  /* not over a shift that waits */
  await page.evaluate(() => (MENU.close(), __t.menu('pause'), MENU.open('settings')));
  await expect(page.locator('[data-do="speed"]')).toHaveCount(0);
});

test('a ship that is lost is seen to go down; the film can be left, and the shift there was is as it was', async ({
  page,
}) => {
  /* (drawn without a graphics card: a small picture, and time for it) */
  test.setTimeout(4 * 60 * 1000);
  await page.setViewportSize({ width: 640, height: 360 });
  const errors = await open(page, 'noloop&view=board&gl=webgl2&sound=1');
  await page.mouse.click(5, 5);
  await page.evaluate(() => {
    window.__H = HOME.create('now');
    window.__was = [__t.G.S, __t.G.card, __t.G.three];
    window.__done = null;
    __t.founder({ ...__H, escorts: 2 }).then(r => (window.__done = r));
  });
  await expect(page.locator('#film')).toBeVisible({ timeout: 90000 });
  await expect(page.locator('#menu')).toBeHidden();
  /* (it lies over) */
  await page.waitForFunction(() => DECK3D.scene.children.some(o => o.rotation && o.rotation.x < -0.05), null, {
    timeout: 90000,
  });
  /* (it is heard to burn) */
  await page.waitForFunction(() => SOUND.now.some(v => v.name === 'fire'), null, { timeout: 90000 });
  await page.keyboard.press('Escape');
  await expect(page.locator('#film')).toBeHidden();
  await page.waitForFunction(() => window.__done !== null);
  expect(
    await page.evaluate(() => [__done, __t.G.S === __was[0], __t.G.card === __was[1], __t.G.three === __was[2]])
  ).toEqual([true, true, true, true]);
  /* … and the ship floats again */
  const upright = await page.evaluate(() => {
    DECK3D.draw(__t.G.S, { part: 1, group: [], foul: [] });
    return DECK3D.scene.children.every(o => !o.rotation || o.name || Math.abs(o.rotation.x) < 0.05 || !o.isGroup);
  });
  expect(upright).toBe(true);
  expect(errors).toEqual([]);
});

test('a landing has no jerk: from the approach to the roll, in the wires and past them', async ({ page }) => {
  const errors = await open(page, 'noloop&view=board&gl=webgl2');
  const seen = await page.evaluate(async () => {
    await DECK3D.start(document.getElementById('deck3d'), { era: 'now', still: true, webgl: true });
    document.getElementById('deck3d').hidden = false;
    /* (a hundred frames of which only the numbers are wanted: nothing is drawn. In a heap they kept the browser busy for two minutes after
       this test, and the next one could not open its page) */
    DECK3D.scene.visible = false;
    const out = {};
    /* (the second one's hook misses the wires; the wheels are down between two steps of the rules) */
    for (const [name, miss] of [
      ['lands', false],
      ['bolts', true],
    ]) {
      const S = SIM.create(SCENARIO.day(3, 2, 0, 'now')),
        next = () => S.ac.filter(a => a.state === 'inbound' || a.state === 'final').sort((p, q) => p.eta - q.eta)[0],
        step = () => {
          if (Math.round(S.t * 10) % 5 === 0) HANDLER.play(S);
          SIM.tick(S);
        };
      let a = null;
      while (!a || a.eta - S.t > 2) {
        step();
        a = next();
      }
      a.miss = miss;
      a.bolted = 0;
      a.eta += 0.05;
      const way = [];
      for (let i = 0; i < 50; i++) {
        step();
        DECK3D.draw(S, { part: 1, group: [], foul: [] });
        const at = DECK3D.at(a.id);
        way.push([at.x, at.y, ...DECK3D.wheels(a.id)]);
      }
      out[name] = { way, state: a.state, T: DECK.nodes.T.x };
    }
    return out;
  });
  const { lands, bolts } = seen,
    /* m/s along the deck */
    speed = w => w.slice(1).map((q, i) => (q[0] - w[i][0]) * 10);
  expect(['rollout', 'trapped']).toContain(lands.state);
  for (const { way } of [lands, bolts]) {
    /* no wheel goes into the deck, and the main ones stay on it once they are down */
    for (const q of way) expect(Math.min(q[2], q[3])).toBeGreaterThan(-0.06);
    const down = way.findIndex(q => q[2] < 0.06);
    expect(down).toBeGreaterThan(5);
    for (const q of way.slice(down, down + 12)) expect(Math.abs(q[2])).toBeLessThan(0.06);
    /* the nose comes down after them */
    expect(way[down][3]).toBeGreaterThan(0.4);
    /* nothing stands still or leaps as they touch: what changes from one tenth of a second to the next is small */
    const v = speed(way);
    for (let i = 1; i < v.length; i++) expect(Math.abs(v[i] - v[i - 1])).toBeLessThan(4);
  }
  /* it stands where the rules have it; the other goes on as fast as it came */
  expect(lands.way[49][0]).toBeCloseTo(lands.T, 1);
  expect(Math.min(...speed(bolts.way))).toBeGreaterThan(51);
  expect(errors).toEqual([]);
});

test('the 3D deck keeps the aircraft of a shift that is over for the next one: nothing piles up', async ({ page }) => {
  const errors = await open(page, 'noloop&view=board&gl=webgl2');
  const seen = await page.evaluate(async () => {
    await DECK3D.start(document.getElementById('deck3d'), { era: 'now', still: true, webgl: true });
    document.getElementById('deck3d').hidden = false;
    const all = new Set(),
      out = [];
    for (const seed of [3, 4, 3, 4]) {
      const S = SIM.create(SCENARIO.day(seed, 2, 0, 'now'));
      DECK3D.draw(S, { part: 1, group: [], foul: [] });
      DECK3D.scene.traverse(o => o.isMesh && all.add(o.uuid));
      const one = S.ac.find(a => SIM.onDeck(a)),
        p = DECK3D.at(one.id);
      out.push([all.size, Math.hypot(p.x - one.x, p.z - one.y) < 3]);
    }
    return out;
  });
  expect(seen[2][0]).toBe(seen[1][0]);
  expect(seen[3][0]).toBe(seen[1][0]);
  expect(seen.every(q => q[1])).toBe(true);
  expect(errors).toEqual([]);
});

test('many of the same are drawn at once: a model in a few shapes with nothing lost, each copy with its own place and color', async ({
  page,
}) => {
  const errors = await open(page, 'noloop&view=board&gl=webgl2');
  const got = await page.evaluate(async () => {
    const of = g => {
      let meshes = 0,
        tris = 0;
      g.root.traverse(o => {
        if (!o.isMesh) return;
        meshes++;
        tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      });
      return { meshes, tris, names: Object.keys(g.materials), nodes: Object.keys(g.nodes).length };
    };
    const out = {};
    for (const [k, url, opt] of [
      ['crew', 'assets/models/crew.glb', { dye: 'shirt' }],
      ['jet', DECK.eras.now.three.craft.fa18e, { dry: /lamp/ }],
      ['stores', 'assets/models/ordnance.glb', { each: true }],
    ]) {
      const g = await GLB.load(url),
        was = of(g),
        J = HERD.join(g, opt);
      out[k] = { was, is: of(J), after: of(g), parts: J.parts && J.parts.length };
    }
    /* the deck with a shift on it */
    await DECK3D.start(document.getElementById('deck3d'), { era: 'now', still: true, webgl: true });
    document.getElementById('deck3d').hidden = false;
    const S = SIM.create(SCENARIO.day(3, 2, 0, 'now')),
      look = () => (DECK3D.draw(S, { part: 1, group: [], foul: [] }), DECK3D.told().calls);
    DECK3D.cam(-125, 32, 420, 166, 0);
    out.calls = look();
    out.n = HERD.count();
    const on = S.ac.filter(a => SIM.onDeck(a)).length;
    /* nobody stands out at sea: there nothing is drawn of them */
    DECK3D.cam(90, 8, 30, -400, 600);
    look();
    out.away = HERD.count();
    out.on = on;
    return out;
  });
  const { crew, jet, stores } = got;
  for (const q of [crew, jet, stores]) {
    expect(q.is.tris).toBe(q.was.tris);
    expect(q.is.nodes).toBe(q.was.nodes);
    /* (the file as it was read is left alone: js/paint.js measures it) */
    expect(q.after).toEqual(q.was);
  }
  expect(crew.is).toMatchObject({ meshes: 1, names: ['shirt'] });
  expect(crew.parts).toBe(9);
  /* paint, hubs, the rest; its glass and its number stay what they are */
  expect(jet.is.names.sort()).toEqual(['glass', 'hub', 'marks', 'paint', 'plain']);
  expect(jet.is.meshes).toBeLessThan(8);
  expect(jet.was.meshes).toBeGreaterThan(50);
  expect(got.on).toBeGreaterThan(5);
  expect(got.n.seen).toBeGreaterThan(got.on * 3);
  expect(got.calls).toBeLessThan(450);
  expect(got.away.seen).toBe(0);
  expect(errors).toEqual([]);
});

test('the signs in the bar say what they are when the mouse is over them, and lead where they show', async ({
  page,
}) => {
  await open(page, 'noloop&view=board&missions=1');
  await page.evaluate(() => {
    MENU.close();
    __t.G.card = null;
    __t.render();
  });
  const tip = page.locator('#tip');
  for (const [id, words] of [
    ['open-map', 'Tactical map (M)'],
    ['view', '3D view (V)'],
    ['open-menu', 'Menu (Esc)'],
  ]) {
    await expect(page.locator(`#${id} svg`)).toBeVisible();
    await page.hover('#' + id);
    await expect(tip).toHaveText(words);
    await expect(tip).toBeVisible();
    const at = await tip.boundingBox();
    expect(at.x + at.width).toBeLessThanOrEqual(1600);
  }
  await page.mouse.move(400, 400);
  await expect(tip).toBeHidden();
  await page.click('#open-map');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#map')).toBeVisible();
});

test('lamps sorted into tiles light a picture moved aside as they light any other', async ({ page }) => {
  await page.goto('/index.html?noloop&view=board&seed=5');
  const off = await page.evaluate(async () => {
    const W = 640,
      H = 320,
      floor = new THREE.Mesh(
        new THREE.PlaneGeometry(400, 400),
        new THREE.MeshStandardNodeMaterial({ color: 0x888888 })
      );
    floor.rotation.x = -Math.PI / 2;
    /* → the picture: `tiles` — by clusters; `aside` — how far it is moved, a share of its width */
    const shot = async (tiles, aside) => {
      const r = new THREE.WebGPURenderer({ canvas: document.createElement('canvas'), forceWebGL: true });
      if (tiles) r.lighting = LAMPS.lighting();
      await r.init();
      r.setSize(W, H, false);
      const scene = new THREE.Scene(),
        cam = new THREE.PerspectiveCamera(32, W / H, 2, 9000);
      scene.add(floor);
      for (const [x, z] of [
        [-60, -30],
        [-25, 20],
        [10, -20],
        [45, 25],
        [70, -35],
      ]) {
        const l = new THREE.SpotLight(0xffffff, 4000, 60, 0.5, 1, 1.5);
        l.position.set(x, 30, z);
        l.target.position.set(x, 0, z + 1);
        scene.add(l, l.target);
      }
      cam.position.set(0, 90, 190);
      cam.lookAt(0, 0, 0);
      if (aside) cam.setViewOffset(W, H, -aside * W, aside * 0.4 * H, W, H);
      const to = new THREE.RenderTarget(W, H);
      r.setRenderTarget(to);
      /* (the tiles are sorted before the picture is drawn: the second one has them for certain) */
      for (let i = 0; i < 2; i++) r.render(scene, cam);
      const px = await r.readRenderTargetPixelsAsync(to, 0, 0, W, H);
      r.dispose();
      return px;
    };
    const out = [];
    for (const aside of [0, 0.19, 0.29]) {
      const a = await shot(false, aside),
        b = await shot(true, aside);
      let lit = 0,
        wrong = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (a[i] > 8) lit++;
        if (Math.abs(a[i] - b[i]) > 6) wrong++;
      }
      out.push({ aside, lit, wrong });
    }
    return out;
  });
  for (const q of off) {
    expect(q.lit, JSON.stringify(q)).toBeGreaterThan(8000);
    expect(q.wrong, JSON.stringify(q)).toBeLessThan(q.lit * 0.002);
  }
});

test('the deck crews move their legs for as long as they walk', async ({ page }) => {
  test.setTimeout(90000);
  /* (small pictures of the empty sea, and time to draw them: without a graphics card a hundred and forty of the whole deck
     in one go were still being drawn when the next test wanted its page, and it waited two minutes for it) */
  await page.setViewportSize({ width: 320, height: 200 });
  await page.goto('/index.html?noloop&gl=webgl2&seed=5&shift=cycle');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    MENU.close();
    __t.G.card = null;
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 60000 });
  const seen = await page.evaluate(async () => {
    const S = __t.G.S,
      out = { moved: 0, slid: 0, stood: 0, kicked: 0 },
      /* (a leg looked at ten times a second may be met twice at one angle, on its way out and back: not three times) */
      still = {};
    DECK3D.cam(180, 10, 8, 900, 0);
    DECK3D.scene.traverse(o => o.isDirectionalLight && (o.shadow.autoUpdate = false));
    /* until a team is on its way (the aircraft that stand on deck want nothing at first) */
    const wants = S.ac.find(a => a.state === 'parked' && a.event && !a.down);
    wants.fuel = 2;
    for (let i = 0; i < 140; i++) {
      const was = ['fuel0', 'fuel1'].map(k => DECK3D.walkers(k));
      if (i % 5 === 0) await new Promise(requestAnimationFrame);
      SIM.tick(S);
      DECK3D.draw(S, { group: [], foul: [], sel: null, hover: null });
      ['fuel0', 'fuel1'].forEach((k, t) =>
        DECK3D.walkers(k).forEach((f, j) => {
          const b = was[t][j];
          if (!b) return;
          const way = Math.hypot(f.x - b.x, f.z - b.z),
            turned = Math.abs(f.leg - b.leg);
          still[k + j] = way > 0.1 && turned < 0.5 ? (still[k + j] || 0) + 1 : 0;
          if (way > 0.1 && way < 1) out[still[k + j] > 1 ? 'slid' : 'moved']++;
          else if (way === 0) out[turned > 0.5 ? 'kicked' : 'stood']++;
        })
      );
    }
    return out;
  });
  expect(seen.moved, JSON.stringify(seen)).toBeGreaterThan(30);
  expect(seen.slid, JSON.stringify(seen)).toBeLessThan(seen.moved * 0.05);
  expect(seen.kicked, JSON.stringify(seen)).toBeLessThan(20);
});

test('every pattern has room for both colors, on every view, and is another than the rest', async ({ page }) => {
  await page.goto('/index.html?noloop&view=board&seed=5');
  const seen = await page.evaluate(() =>
    CAMO.ALL.map(id => {
      const views = [
          { x: 0, y: 0, w: 512, h: 190, k: [27.5, 27.5], s: 0, u: 0 },
          { x: 0, y: 190, w: 512, h: 190, k: [27.5, 27.5], s: 0, u: 0, low: 0 },
          { x: 0, y: 380, w: 512, h: 132, k: [27.5, 26], s: 0, u: -1.4, low: 1.72 },
        ],
        c = CAMO.mask(id, 512, 512, views).getContext('2d'),
        share = v => {
          const d = c.getImageData(v.x, v.y, v.w, v.h).data;
          let n = 0;
          for (let i = 3; i < d.length; i += 4) n += d[i];
          return n / (255 * v.w * v.h);
        };
      return { id, share: views.map(share), url: CAMO.url(id, '#98a1a6', '#2c3f5e') };
    })
  );
  const known = await page.evaluate(() => [
    Object.keys(HOME.colors('camo')).filter(k => k !== 'none'),
    Object.keys(HOME.colors('pattern')).filter(k => k !== 'none'),
  ]);
  expect(known[0].sort()).toEqual(seen.map(q => q.id).sort());
  for (const k of known[1]) expect(known[0]).toContain(k);
  expect(new Set(seen.map(q => q.url)).size).toBe(seen.length);
  for (const { id, share } of seen) {
    if (id === 'two') {
      expect(share[0]).toBe(0);
      expect(share[1]).toBe(1);
      expect(share[2]).toBeGreaterThan(0.2);
      expect(share[2]).toBeLessThan(0.6);
    } else
      for (const v of share) {
        expect(v, id + ' ' + share).toBeGreaterThan(0.12);
        expect(v, id + ' ' + share).toBeLessThan(0.88);
      }
  }
});

test('an aircraft that is painted again while it is being painted has the later colors', async ({ page }) => {
  test.setTimeout(100000);
  await page.goto('/index.html?noloop&gl=webgl2&seed=5&missions=1');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 80000 });
  const seen = await page.evaluate(async () => {
    /* (the aircraft are there once they have been drawn) */
    MENU.close();
    __t.G.card = null;
    __t.render();
    const H = HOME.create(),
      dress = (paint, camo) => {
        const N = JSON.parse(JSON.stringify(H));
        Object.assign(N.look.sq.mh60s, { paint, camo, second: 'black' });
        Object.assign(N.look, { hull: paint === 'crimson' ? 'white' : 'gray', pattern: 'dazzle', shade: 'black' });
        return DECK3D.dress(N);
      };
    await Promise.all([dress('gray', 'none'), dress('crimson', 'splinter')]);
    let red = 0,
      dark = 0;
    const out = { hull: null },
      met = new Set();
    DECK3D.scene.traverse(o => {
      const l = o.isMesh && o.material.userData && o.material.userData.livery,
        cv = l && l.value.image;
      /* (each picture once: read anew for every part that wears it they took gigabytes, and the browser died) */
      if (!(cv instanceof HTMLCanvasElement) || met.has(cv)) return;
      met.add(cv);
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let r = 0,
        k = 0,
        w = 0,
        n = 0;
      for (let i = 0; i < d.length; i += 4 * 211, n++) {
        if (d[i] > 70 && d[i + 1] < d[i] * 0.45) r++;
        if (d[i] < 75 && d[i + 2] < 80) k++;
        if (d[i] > 160 && d[i + 2] > 160) w++;
      }
      if (cv.width / cv.height === 4 && cv.width > 2500) out.hull = [k / n, w / n];
      if (r / n > red) [red, dark] = [r / n, k / n];
    });
    return { ...out, red, dark };
  });
  expect(seen.red, JSON.stringify(seen)).toBeGreaterThan(0.25);
  expect(seen.dark, JSON.stringify(seen)).toBeGreaterThan(0.15);
  /* the ship in black and white stripes */
  expect(seen.hull, JSON.stringify(seen)).not.toBeNull();
  for (const share of seen.hull) expect(share, JSON.stringify(seen)).toBeGreaterThan(0.2);
});

test('when the game stops by itself it says why in large letters, until it goes on', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, 'noloop&view=board&seed=5&missions=1');
  await page.evaluate(() => {
    MENU.close();
    __t.G.card = null;
    BOARD.fit();
    __t.render();
  });
  const why = page.locator('#why'),
    call = kind =>
      page.evaluate(kind => {
        __t.G.paused = false;
        MISSION.call(__t.G.S, { kind, n: 1, for: 300 });
        __t.render();
      }, kind);
  await expect(why).toBeHidden();
  await expect(page.locator('#paused')).toBeVisible();
  await call('medevac');
  await expect(why.locator('b')).toHaveText('MEDEVAC');
  await expect(why).toContainText('A patient must go ashore. Launch 62');
  await expect(page.locator('#paused')).toBeHidden();
  /* large, and clear of the panels */
  const seen = await page.evaluate(() => {
    const box = id => document.getElementById(id).getBoundingClientRect(),
      el = document.getElementById('why'),
      w = box('why'),
      cross = id => {
        const r = box(id);
        return r.width && r.left < w.right && w.left < r.right && r.top < w.bottom && w.top < r.bottom;
      };
    return {
      size: parseFloat(getComputedStyle(el.querySelector('b')).fontSize),
      over: ['side', 'trouble', 'top', 'crew'].filter(cross),
      /* (and the bridge's own buttons do not stand out of it) */
      out: Math.max(
        ...[...document.querySelectorAll('#bridge button')].map(
          b => b.getBoundingClientRect().right - document.getElementById('bridge').getBoundingClientRect().right
        )
      ),
      cut: el.scrollWidth - el.clientWidth,
    };
  });
  expect(seen).toMatchObject({ over: [], cut: 0 });
  expect(seen.size).toBeGreaterThan(24);
  expect(seen.out).toBeLessThan(0);
  /* its button selects the aircraft; the game still waits */
  await why.getByText('Select 62').click();
  await page.evaluate(() => __t.render());
  await expect(why).toBeHidden();
  expect(await page.evaluate(() => [__t.G.S.ac[__t.G.sel].type, __t.G.paused])).toEqual(['mh60s', true]);
  /* Space goes on, and it is gone */
  await call('cas');
  await expect(why.locator('b')).toHaveText('CAS');
  await page.keyboard.press('Space');
  await page.evaluate(() => __t.render());
  await expect(why).toBeHidden();
  expect(await page.evaluate(() => __t.G.paused)).toBe(false);
  /* paused by the player: nothing to explain */
  await page.keyboard.press('Space');
  await page.evaluate(() => __t.render());
  await expect(why).toBeHidden();
  await expect(page.locator('#paused')).toBeVisible();
});

test('what is under the mouse stays the same element while the times run at 8×', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, 'noloop&view=board&seed=5&missions=1');
  const seen = await page.evaluate(() => {
    MENU.close();
    const G = __t.G;
    G.card = null;
    G.paused = false;
    G.sel = G.S.ac.find(a => a.state === 'parked' && a.event).id;
    G.group = [G.sel];
    __t.render();
    const marks = {},
      find = () => ({
        stack: document.querySelector('#stack li'),
        launch: document.querySelector('#launch-list li'),
        wind: document.querySelector('#steer'),
        act: document.querySelector('#info [data-act]'),
      });
    Object.assign(marks, find());
    const first = marks.stack.textContent;
    /* (a frame at 8×: 0.13 s of the game) */
    for (let i = 0; i < 60; i++) {
      __t.step(0.2);
      G.paused = false;
      __t.render();
    }
    const now = find(),
      out = { first, last: now.stack.textContent };
    for (const k in marks) out[k] = !!marks[k] && marks[k] === now[k];
    /* the whole of it is what it would be if it were written anew */
    const el = document.getElementById('stack'),
      copy = document.createElement('div');
    copy.innerHTML = el._html;
    out.same = copy.innerHTML === el.innerHTML;
    /* a list that grows, shrinks and changes its kind */
    const box = document.createElement('ul');
    for (const html of [
      '<li class="a" title="x">1</li>',
      '<li>1<b>2</b></li><li>3</li>',
      'words <svg viewBox="0 0 2 2"><path d="M0 0"/></svg>',
      '<li>4</li>',
      '',
    ]) {
      UI.set(box, html);
      copy.innerHTML = html;
      if (box.innerHTML !== copy.innerHTML) out.same = [box.innerHTML, copy.innerHTML];
    }
    return out;
  });
  expect(seen.first).not.toBe(seen.last);
  expect(seen).toMatchObject({ stack: true, launch: true, wind: true, act: true, same: true });
});

test('the lead aircraft wears the special livery, or its whole squadron; one wing is red on one side only', async ({
  page,
}) => {
  test.setTimeout(3 * 60 * 1000);
  await page.goto('/index.html?noloop&gl=webgl2&seed=5&missions=1');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 120000 });
  const seen = await page.evaluate(async () => {
    MENU.close();
    __t.G.card = null;
    __t.render();
    const H = HOME.create(),
      S = __t.G.S,
      es = S.ac.filter(a => a.type === 'fa18e' && a.at),
      /* the pictures the F/A-18Es on deck wear, by how many wear each */
      worn = async (special, all, lead) => {
        const N = JSON.parse(JSON.stringify(H));
        Object.assign(N.look.sq.fa18e, { special, all });
        await DECK3D.dress({ ...N, leads: { fa18e: lead } });
        __t.render();
        const by = new Map();
        DECK3D.scene.traverse(o => {
          const l = o.isMesh && o.name !== 'x' && (o.material.userData || {}).of;
          if (l)
            by.set(
              o.material.userData.livery.value,
              (by.get(o.material.userData.livery.value) || new Set()).add(o.material)
            );
        });
        let planes = 0;
        for (const a of es) {
          const at = DECK3D.at(a.id);
          let mine = false;
          DECK3D.scene.traverse(o => {
            if (!o.isMesh || !(o.material.userData || {}).of) return;
            let r = o;
            while (r.parent && r.parent !== DECK3D.scene) r = r.parent;
            if (Math.hypot(r.position.x - at.x, r.position.z - at.z) < 0.5) mine = true;
          });
          if (mine) planes++;
        }
        return { pictures: by.size, planes };
      };
    const out = { es: es.length };
    out.none = await worn('none', false, es[1].modex);
    out.lead = await worn('ghost', false, es[1].modex);
    out.all = await worn('ghost', true, es[1].modex);
    out.lone = await worn('lone', false, es[2].modex);
    /* the red one: every point of the painted parts knows its side; half of the picture's wing is seen through */
    let across = null,
      cv = null;
    DECK3D.scene.traverse(o => {
      if (!o.isMesh || !(o.material.userData || {}).of) return;
      cv = o.material.userData.livery.value.image;
      const A = o.geometry.attributes.across;
      if (!across) across = [Infinity, -Infinity];
      for (const v of A.array) across = [Math.min(across[0], v), Math.max(across[1], v)];
    });
    out.across = across;
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let half = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 200) half++;
    out.half = half / (d.length / 4);
    out.wide = cv.width;
    out.gone = await worn('none', false, es[1].modex);
    return out;
  });
  expect(seen.es).toBeGreaterThan(2);
  expect(seen.none).toEqual({ pictures: 0, planes: 0 });
  expect(seen.lead).toEqual({ pictures: 1, planes: 1 });
  expect(seen.all).toEqual({ pictures: 1, planes: seen.es });
  expect(seen.lone).toEqual({ pictures: 1, planes: 1 });
  expect(seen.across[0]).toBeLessThan(-6);
  expect(seen.across[1]).toBeGreaterThan(6);
  expect(seen.half).toBeGreaterThan(0.05);
  expect(seen.half).toBeLessThan(0.4);
  /* (low graphics: half as large) */
  expect(seen.wide).toBe(1024);
  expect(seen.gone).toEqual({ pictures: 0, planes: 0 });
});

test('the page of special liveries: what is open can be worn, what is not says how it is opened', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/index.html?noloop&view=board&seed=5');
  await page.evaluate(() => {
    const H = HOME.create();
    H.deeds.veteran = true;
    H.tally.intercept = 7;
    H.wing[4].sorties = 36;
    SAVE.ship(H);
    MENU.open('main');
    MENU.open('looks');
  });
  /* (all the achievements are seen at once, on a page of their own) */
  const over = () =>
    page.evaluate(() => {
      const s = document.querySelector('#menu .side');
      return s.scrollHeight - s.clientHeight;
    });
  await page.evaluate(() => (MENU.open('main'), MENU.open('deeds')));
  await expect(page.locator('.deeds li')).toHaveCount(25);
  expect(await over()).toBeLessThanOrEqual(1);
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('.deeds li')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)
    )
  ).toEqual([]);
  await expect(page.locator('.deeds li').first()).toContainText('Paint: Sand');
  await expect(page.locator('.deeds .ok')).toHaveCount(1);
  await page.evaluate(() => (MENU.open('main'), MENU.open('looks')));
  await page.click('[data-part="fa18e"]');
  await page.click('[data-fancy="true"]');
  await expect(page.locator('.liveries button')).toHaveCount(19);
  await page.click('[data-peek="ribbon"]');
  await expect(page.locator('.aim.what')).toContainText('Unlocks when you complete 25 intercepts (7 of 25)');
  await page.click('[data-color="blue"]');
  await expect(page.locator('.aim.what')).toContainText('gray, with blue wings');
  const lead = await page.evaluate(() => SAVE.ship().wing[4].modex);
  await expect(page.locator('.who .is')).toContainText(String(lead));
  const other = page.locator('[data-lead]').nth(3),
    no = Number(await other.getAttribute('data-lead'));
  await other.click();
  expect(await page.evaluate(() => SAVE.ship().look.sq.fa18e)).toMatchObject({ special: 'blue', all: false, lead: no });
  expect(
    await page.evaluate(() => {
      const s = document.querySelector('#menu .side');
      return s.scrollHeight - s.clientHeight;
    })
  ).toBeLessThanOrEqual(1);
  await page.click('[data-all="true"]');
  await expect(page.locator('[data-lead]')).toHaveCount(0);
  expect(await page.evaluate(() => SAVE.ship().look.sq.fa18e.all)).toBe(true);
  /* a helicopter has fewer */
  await page.click('[data-part="mh60s"]');
  await expect(page.locator('.liveries button')).toHaveCount(17);
  /* each has a picture of its own */
  const urls = await page.locator('.liveries img').evaluateAll(l => l.map(e => e.src));
  expect(new Set(urls).size).toBe(16);
  await page.click('[data-fancy="false"]');
  await expect(page.locator('[data-write="name"]')).toHaveValue('TERNS');
});

test('with nothing left to launch or land a button skips to what comes up, or ends the shift', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, 'noloop&view=board&seed=5&missions=1');
  const skip = page.locator('#skip');
  await page.evaluate(() => {
    MENU.close();
    __t.G.card = null;
    __t.render();
  });
  await expect(skip).toBeHidden();
  /* everybody has flown; one call is still to come */
  await page.evaluate(() => {
    const S = __t.G.S;
    for (const a of S.ac) {
      if (a.state === 'inbound') a.state = 'lost';
      a.event = 0;
      a.plan = null;
    }
    S.troubles = [];
    S.missions.calls = [{ kind: 'cas', t: 700, n: 1, for: 300, done: false }];
    __t.render();
  });
  await expect(skip).toContainText('Skip ahead');
  await skip.click();
  await page.evaluate(() => __t.render());
  expect(await page.evaluate(() => [Math.round(__t.G.S.t), __t.G.paused, __t.G.S.over])).toEqual([700, true, false]);
  await expect(page.locator('#why b')).toHaveText('CAS');
  await expect(skip).toBeHidden();
  await page.evaluate(() => {
    const S = __t.G.S;
    S.missions.calls = [];
    for (const m of S.missions.list) m.state = 'done';
    for (const a of S.ac) a.event = 0;
    __t.G.why = null;
    __t.render();
  });
  await expect(skip).toContainText('End shift');
  await skip.click();
  await page.evaluate(() => __t.render());
  expect(await page.evaluate(() => __t.G.S.over)).toBe(true);
  await expect(page.locator('#card')).toBeVisible();
});

test('a shift in the snow: chosen in the menu, flakes and a white deck in 3D, ice sprayed off on a catapult', async ({
  page,
}) => {
  test.setTimeout(3 * 60 * 1000);
  const errors = await open(page, 'noloop&seed=2&gl=webgl2&missions=1');
  await page.click('[data-rain="snow"]');
  await expect(page.locator('#menu')).toContainText('day, snow');
  await page.click('#card-go');
  await expect(page.locator('#timeline .rain.snow')).toHaveCount(1);
  await expect(page.locator('#bridge .sky')).toHaveAttribute('title', /snow\. Deck crews work at 70% speed/);
  /* iced: a sign on its label and in its panel */
  await page.evaluate(() => {
    const S = __t.G.S;
    for (const a of S.ac) if (SIM.onDeck(a) && !SIM.heli(a)) a.ice = 200;
    __t.G.sel = S.ac.find(a => a.at === 'K2').id;
    __t.G.group = [__t.G.sel];
    __t.G.rev++;
    __t.render();
  });
  await expect(page.locator('#info i.iced svg')).toBeVisible();
  await expect(page.locator('#info')).toContainText('Ready, but iced: the launch takes longer');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 120000 });
  const seen = await page.evaluate(() => {
    const S = __t.G.S,
      a = S.ac.find(a => a.at === 'K2'),
      P = DECK.nodes.C1,
      crew = () => {
        let n = 0;
        DECK3D.scene.traverse(o => {
          if (
            o.visible &&
            o.parent === DECK3D.scene &&
            Math.abs(Math.hypot(o.position.x - P.x, o.position.z - P.y) - 11) < 1.6
          )
            n++;
        });
        return n;
      };
    DECK3D.cam(40, 20, 60, a.x, a.y);
    for (let i = 0; i < 4; i++) __t.render();
    const out = { now: RAIN.now, tags: document.querySelectorAll('#tags .frost').length, before: crew() };
    Object.assign(a, { at: 'C1', x: P.x, y: P.y, h: P.h, state: 'hookup', spread: 1, until: S.t + 40 });
    a.spray = { from: S.t, to: S.t + 20 };
    __t.render();
    out.spraying = crew();
    return out;
  });
  expect(seen.now).toBe('snow');
  expect(seen.tags).toBeGreaterThan(2);
  expect(seen.spraying - seen.before).toBeGreaterThanOrEqual(2);
  expect(errors).toEqual([]);
});

test('the north in 3D: ice goes by and keeps out of the way of the ship, the lights are seen on a clear night', async ({
  page,
}) => {
  test.setTimeout(3 * 60 * 1000);
  const errors = await open(page, 'noloop&seed=2&gl=webgl2&missions=1');
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    MENU.close();
    __t.G.card = null;
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 120000 });
  const seen = await page.evaluate(() => {
    const S = __t.G.S,
      wx = more => ({ night: false, snow: false, north: true, sea: 0, squalls: [], ...more }),
      out = {},
      look = w => {
        S.wx = w;
        for (let i = 0; i < 2; i++) __t.render();
        return NORTH.count;
      },
      /* where the floes are: [x, z, half across] */
      floes = () => {
        const list = [],
          m = new THREE.Matrix4(),
          p = new THREE.Vector3(),
          q = new THREE.Quaternion(),
          k = new THREE.Vector3();
        DECK3D.scene.traverse(o => {
          if (!o.isInstancedMesh || !o.at || o.at.length < 50) return;
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m);
            m.decompose(p, q, k);
            if (k.x > 0.5) list.push([p.x, p.z, k.z]);
          }
        });
        return list;
      };
    out.south = look(wx({ north: false }));
    out.day = look(wx());
    const a = floes();
    /* (in the ship's own lane there is none, from the stem to well astern) */
    out.near = a.filter(([x, z, r]) => x > -900 && x < 330 && Math.abs(z) < 28 + r * 0.9).length;
    out.all = a.length;
    /* ten seconds on they have gone by, about a hundred meters aft */
    SEA.step(10);
    __t.render();
    const b = floes();
    const way = a
      .map(([x, z]) =>
        Math.min(
          ...b
            .filter(q => Math.abs(q[1] - z) < 1)
            .map(q => x - q[0])
            .filter(d => d > 20 && d < 200)
        )
      )
      .filter(Number.isFinite)
      .sort((x, y) => x - y);
    out.gone = way[Math.floor(way.length / 2)];
    out.speed = SEA.hull.speed * 10;
    out.night = look(wx({ night: true }));
    out.snowy = look(wx({ night: true, snow: true, squalls: [{ from: -500, to: 1e5 }] }));
    return out;
  });
  expect(seen.south).toEqual({ floes: 0, lights: false });
  expect(seen.day.floes).toBeGreaterThan(60);
  expect(seen.day.lights).toBe(false);
  expect(seen.near).toBe(0);
  expect(seen.gone).toBeGreaterThan(seen.speed * 0.8);
  expect(seen.gone).toBeLessThan(seen.speed * 1.2);
  expect(seen.night.lights).toBe(true);
  expect(seen.snowy.lights).toBe(false);
  expect(errors).toEqual([]);
});

test('an operation in the north has a flake on its card', async ({ page }) => {
  await page.goto('/index.html?noloop&view=board&seed=5');
  const at = await page.evaluate(() => {
    for (let seed = 1; ; seed++) {
      const three = OPERATION.offer(seed, 1),
        i = three.findIndex(o => o.north);
      if (i >= 0 && three.filter(o => o.north).length === 1) return [seed, i];
    }
  });
  await page.goto('/index.html?noloop&view=board&seed=' + at[0]);
  await page.evaluate(() => {
    SAVE.ship(HOME.create());
    MENU.open('main');
    MENU.open('offer');
  });
  await expect(page.locator('#menu .ops button')).toHaveCount(3);
  await expect(page.locator('#menu .ops .cold')).toHaveCount(1);
  await expect(page.locator(`#menu [data-op="${at[1]}"] .cold`)).toHaveAttribute('title', /In the north/);
});

/* (the user's telephone hung, and nobody could say where: the way of the supply helicopter, which has no speed, never ended) */
test('nothing the game meets stops it for good, and what happened can be sent', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('/index.html?seed=1&view=board');
  await page.waitForFunction(() => window.__t && !document.getElementById('menu').hidden);
  await page.evaluate(() => {
    __t.menu('new');
    document.getElementById('card-go').click();
  });
  await page.waitForFunction(() => __t.G.card === null);
  const press = async () =>
    page.mouse.click(...(await page.evaluate(() => __t.ac(__t.G.S.ac.find(a => a.state === 'parked').id))));
  const kept = k => page.evaluate(k => localStorage.getItem('deckops.' + k) !== null, k);
  /* a press is remembered, and forgotten when all is well */
  await press();
  expect(await kept('box')).toBe(true);
  await expect.poll(() => kept('box')).toBe(false);
  expect(await kept('report')).toBe(false);
  /* an error: said, the frames go on, nothing is selected */
  await page.evaluate(() => {
    __t.G.paused = false;
    const was = SIM.reach;
    SIM.reach = () => {
      SIM.reach = was;
      throw new Error('a test');
    };
    __t.G.sel = 0;
    __t.G.rev++;
  });
  await expect(page.locator('#flash')).toContainText('Error: a test');
  const t = await page.evaluate(() => [__t.G.sel, __t.G.S.t]);
  expect(t[0]).toBe(null);
  await expect.poll(() => page.evaluate(() => __t.G.S.t)).toBeGreaterThan(t[1]);
  expect(await page.evaluate(() => SAVE.report().about.error)).toContain('a test');
  /* a page that hung: what it was about to do is there when it is opened again, and can be saved as a file */
  await page.evaluate(() => {
    localStorage.removeItem('deckops.report');
    addEventListener('pagehide', () => SAVE.box({ sel: 3 }, __t.G.S));
  });
  await page.reload();
  await page.waitForFunction(() => window.__t && !document.getElementById('menu').hidden);
  expect(await kept('box')).toBe(false);
  await page.evaluate(() => __t.menu('settings'));
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-do="report"]')]);
  expect(file.suggestedFilename()).toBe('deck-ops-report.txt');
  expect(await page.evaluate(() => SAVE.unpack(SAVE.report().state).ac.length)).toBeGreaterThan(5);
  expect(errors).toEqual([]);
});

test('a deployment left with an earlier version of the game goes on from the menu', async ({ page }) => {
  const errors = [],
    old = require('./support/old-shift.json');
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/index.html?noloop&view=board');
  await page.evaluate(old => {
    const S = SAVE.unpack(old.state);
    SAVE.tour(old.C);
    SAVE.keep(S, {
      events: 2,
      hard: 1,
      sky: 'dealt',
      rain: 'dealt',
      seed: 4,
      played: true,
      tour: true,
      t: S.t,
      points: 0,
    });
  }, old);
  await page.goto('/index.html?view=board');
  await page.click('#menu [data-do="tour"]');
  await page.click('#card-go');
  await page.waitForFunction(() => __t.G.card === null && __t.G.S.t > 400);
  const n = await page.evaluate(() => {
    const { S } = __t.G;
    __t.step(200);
    __t.render();
    return S.score.traps;
  });
  expect(n).toBeGreaterThan(0);
  await page.waitForTimeout(300);
  await expect(page.locator('#flash')).not.toContainText('Error');
  expect(errors).toEqual([]);
});

/* (the user: "one of the aircraft flies without a target") */
test('on the map every flight goes to something, all through a day', async ({ page }) => {
  await page.goto('/index.html?noloop&view=board&seed=1&missions=1');
  const seen = await page.evaluate(() => {
    const lost = [],
      kinds = new Set();
    let flights = 0;
    for (const [seed, n, hard] of [
      [1, 2, 0],
      [4, 2, 1],
      [6, 3, 2],
      [9, 3, 3],
    ]) {
      const S = SIM.create(SCENARIO.tasks(SCENARIO.day(seed, n, hard)));
      for (let i = 0; !S.over; i++) {
        if (i % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
        if (i % 150) continue;
        MAP.show(S, true, null);
        const svg = document.querySelector('#map svg'),
          num = (e, k) => Number(e.getAttribute(k)),
          signs = [...svg.querySelectorAll('.aim circle:first-child')].map(e => [num(e, 'cx'), num(e, 'cy')]),
          /* (a threat that comes in: they meet it somewhere on its way) */
          threat = [...svg.querySelectorAll('.line.bad')].map(e =>
            e
              .getAttribute('d')
              .match(/-?[\d.]+/g)
              .map(Number)
          );
        for (const e of svg.querySelectorAll('.jet')) {
          const [, , x, y] = e.previousElementSibling
              .getAttribute('d')
              .match(/-?[\d.]+/g)
              .map(Number),
            name = e.textContent.split(':')[0];
          flights++;
          kinds.add(name);
          if (signs.some(q => Math.hypot(q[0] - x, q[1] - y) < 0.2)) continue;
          if (threat.some(q => Math.abs(q[0] * y - q[1] * x) / Math.max(1, Math.hypot(q[0], q[1])) < 1)) continue;
          lost.push(`${seed}: ${name} at ${clockText(S.t)}`);
        }
      }
    }
    return { lost: lost.slice(0, 8), n: lost.length, flights, kinds: [...kinds].sort() };
  });
  expect(seen.flights).toBeGreaterThan(500);
  expect(seen.kinds.length, seen.kinds.join()).toBeGreaterThan(6);
  expect(seen.lost, `${seen.n} of ${seen.flights}`).toEqual([]);
});

test('another ship: its own deck and hangar on the plan, an order is carried out', async ({ page }) => {
  const errors = await open(page, 'noloop&seed=1&hard=0&ship=60');
  await page.click('#card-go');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#crew-list .lifts b')).toHaveText(['1', '2', '3']);
  /* S88 is this ship's alone: an aircraft there is taken by a click and sent to the elevator in the middle of the deck */
  expect(await page.evaluate(() => [__t.G.S.era, DECK.BOW, __t.G.S.bays])).toEqual(['60', 295, 7]);
  const from = await at(page, 'S88'),
    a = await state(page, 'S88'),
    box = await page.locator('#board').boundingBox();
  expect(from[0]).toBeLessThan(box.x + box.width);
  await page.mouse.click(...from);
  expect(await page.evaluate(() => __t.G.sel)).toBe(a.id);
  await page.mouse.click(...(await at(page, 'E1')));
  await page.evaluate(() => __t.step(120));
  expect((await state(page, 'E1')).id).toBe(a.id);
  expect(errors).toEqual([]);
});

test('another ship in 3D: its own ship, hangar and aircraft, and today’s in turn with it', async ({ page }) => {
  test.setTimeout(240000);
  const errors = await open(page, 'noloop&seed=2&hard=0&ship=60&gl=webgl2&missions=1');
  await page.setViewportSize({ width: 800, height: 500 });
  await page.click('#card-go');
  await page.evaluate(() => __t.view(true));
  await expect(page.locator('#deck3d')).toBeVisible();
  /* the plan on the loading screen is the ship's that was read, and nothing of today's is */
  expect(await page.evaluate(() => [DECK3D.has('60'), DECK3D.has('now')])).toEqual([true, false]);
  await expect(page.locator('#loading')).toContainText('Halvard');
  const look = () =>
    page.evaluate(() => {
      const S = __t.G.S,
        found = {},
        /* a part by its name that is seen: every parent of it is, too */
        seen = name => {
          let n = 0;
          DECK3D.scene.traverseVisible(o => (n += o.name === name ? 1 : 0));
          return n;
        };
      for (const k of ['liftE4', 'crane', 'jbdC1', 'radome', 'dome']) found[k] = seen(k);
      return {
        found,
        at: S.ac.filter(a => SIM.onDeck(a) && DECK3D.at(a.id)).length,
        on: S.ac.filter(SIM.onDeck).length,
      };
    });
  const old = await look();
  expect(old.found).toEqual({ liftE4: 0, crane: 1, jbdC1: 1, radome: 1, dome: 0 });
  expect(old.at).toBe(old.on);
  /* every type of its wing can be drawn, on deck and below, armed for each of its missions */
  const drawn = await page.evaluate(() => {
    const sc = SCENARIO.tasks(SCENARIO.day(1, 2, 0, '60')),
      S = SIM.create(sc),
      V = { group: [], foul: [], sel: null, hover: null },
      loads = new Set();
    for (const load of ['fighter', 'strike', 'ship', 'guns', 'harm', 'tanker', 'torpedo']) {
      for (const a of S.ac) Object.assign(a, { load, arm: 1 });
      DECK3D.draw(S, { ...V, below: load === 'strike' });
      loads.add(load);
    }
    let under = 0;
    DECK3D.scene.traverse(o => (under += o.name === 'strutL:torpedo' ? 1 : 0));
    return {
      gone: S.ac.filter(a => (SIM.onDeck(a) || a.state === 'hangar') && !DECK3D.at(a.id)).map(a => a.type),
      under,
    };
  });
  expect(drawn.gone).toEqual([]);
  /* (the last of them: a torpedo under its helicopter) */
  expect(drawn.under).toBeGreaterThan(0);
  /* today's ship is read beside it: the two take turns, one of them in the scene at a time, each on its own waterline */
  const turns = await page.evaluate(async () => {
    await DECK3D.start(document.getElementById('deck3d'), { era: 'now' });
    const V = { group: [], foul: [], sel: null, hover: null },
      N = SIM.create(SCENARIO.day(1, 2, 0)),
      out = [];
    for (const S of [N, __t.G.S, N]) {
      SIM.tick(S);
      DECK3D.draw(S, V);
      let ships = 0,
        cranes = 0,
        sea = 0;
      DECK3D.scene.traverseVisible(o => {
        if (o.name === 'jbdC1') ships++;
        if (o.name === 'crane') cranes++;
      });
      /* (the sea hangs in what is tilted when she rolls) */
      DECK3D.scene.traverse(o => {
        if (o.isMesh && o.position.x === 166 && o.position.y < -10) sea = o.position.y;
      });
      out.push([S.era, ships, cranes, sea]);
    }
    return out;
  });
  expect(turns).toEqual([
    ['now', 1, 0, -19.5],
    ['60', 1, 1, -16.5],
    ['now', 1, 0, -19.5],
  ]);
  expect(errors).toEqual([]);
});
test('a torpedo in 3D: a wake on the water, a column of it where it hits, and no gun fires at it', async ({ page }) => {
  test.setTimeout(150000);
  const errors = await open(page, 'noloop&seed=2&hard=1&ship=60&gl=webgl2&missions=1');
  await page.setViewportSize({ width: 700, height: 420 });
  await page.click('#card-go');
  await page.evaluate(() => __t.view(true));
  const [near, hit] = await page.evaluate(() => {
    const S = __t.G.S,
      V = { group: [], foul: [], sel: null, hover: null },
      on = until => {
        while (S.t < until) {
          SIM.tick(S);
          if (Math.round(S.t * 10) % 3 === 0) DECK3D.draw(S, V);
        }
      };
    MISSION.raid(S, S.t + 28, 1, null, true);
    Object.assign(S.raid.shots[0], { hit: true, off: null });
    const end = S.raid.shots[0].t;
    while (S.t < end - 5) SIM.tick(S);
    on(end - 1);
    const near = [RAID.count().rounds, S.raid.shots.map(s => s.torp)];
    on(end + 1);
    return [near, S.score.hits];
  });
  expect(near).toEqual([0, [true]]);
  expect(hit).toBe(1);
  expect(errors).toEqual([]);
});

test('two ships: a second one is made while the first is at sea, each has its own deployment, port and shift that was left', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const spare = () =>
      page.evaluate(() => {
        const s = document.querySelector('#menu .side');
        return s.scrollHeight - s.clientHeight;
      }),
    title = page.locator('#menu h2'),
    ship = id => page.locator(`#menu .ships [data-ship="${id}"]`);
  await page.goto('/index.html?view=board&seed=5');
  /* the first one: today's, or the other kind */
  await page.click('[data-do="tour"]');
  await expect(page.locator('#menu .ships')).toHaveCount(0);
  await expect(page.locator('#menu [data-era]')).toHaveCount(2);
  await page.click('[data-era="60"]');
  await expect(page.locator('[data-write="name"]')).toHaveValue('HALVARD');
  await page.click('[data-era="now"]');
  await expect(page.locator('[data-write="name"]')).toHaveValue('MERIDIAN');
  await page.click('[data-do="launch"]');
  await expect(title).toContainText('MERIDIAN');
  expect(await spare()).toBeLessThanOrEqual(1);
  await page.click('[data-do="orders"]');
  await page.click('[data-op="0"]');
  await expect(ship('now')).toContainText('shift 1 of');
  expect(await spare()).toBeLessThanOrEqual(1);
  await page.click('[data-do="sail"]');
  await expect(page.locator('#menu')).toBeHidden();
  await page.evaluate(() => (__t.step(200), __t.keep()));
  await page.goto('/index.html?view=board&seed=5');
  await page.click('[data-do="tour"]');
  /* the second: the other kind is offered. The one at sea cannot be given up */
  await page.click('[data-do="commission"]');
  await expect(page.locator('#menu [data-era="60"]')).toHaveClass(/on/);
  await expect(page.locator('#menu .aim')).toContainText('MERIDIAN stays yours');
  expect(await spare()).toBeLessThanOrEqual(1);
  await page.click('[data-era="now"]');
  await expect(page.locator('#menu .aim')).toContainText('is on a deployment');
  await expect(page.locator('#card-go')).toBeDisabled();
  await page.click('[data-era="60"]');
  await page.locator('[data-write="name"]').fill('osprey');
  await page.locator('[data-write="name"]').press('Enter');
  await page.click('[data-do="launch"]');
  await expect(title).toContainText('OSPREY');
  await expect(page.locator('#menu .crew', { hasText: 'KA-3B' })).toHaveCount(1);
  await expect(page.locator('#menu .crew', { hasText: 'F/A-18' })).toHaveCount(0);
  expect(await spare()).toBeLessThanOrEqual(1);
  await expect(page.locator('#menu > .deck .hull, #menu .hull').first()).toHaveText('54');
  await page.click('[data-port="buy"][data-id="a4e"]');
  await page.click('[data-do="orders"]');
  await page.click('[data-op="0"]');
  expect(await page.evaluate(() => [__t.G.C.era, __t.G.S.era, SAVE.tour(undefined, 'now').era])).toEqual([
    '60',
    '60',
    'now',
  ]);
  await page.click('[data-do="sail"]');
  await expect(page.locator('#menu')).toBeHidden();
  await page.evaluate(() => (__t.step(60), __t.keep()));
  /* the page is opened again: the ship in hand is the last one, the other is a click away, with its own shift */
  await page.goto('/index.html?view=board&seed=5');
  await expect(page.locator('[data-do="tour"]')).toContainText('OSPREY');
  await page.click('[data-do="tour"]');
  await expect(page.locator('#menu .left')).toContainText('1:00');
  await ship('now').click();
  await expect(page.locator('#menu .left')).toContainText('3:20');
  await page.click('[data-do="sail"]');
  await expect(page.locator('#menu')).toBeHidden();
  expect(await page.evaluate(() => [__t.G.S.era, __t.G.S.t >= 200, DECK.of(__t.G.S).id])).toEqual(['now', true, 'now']);
  await page.goto('/index.html?view=board&seed=5');
  await page.click('[data-do="tour"]');
  await ship('60').click();
  /* one comes home, the other stays where it is */
  await page.click('[data-do="abandon"]');
  await page.click('[data-do="scuttle"]');
  await expect(title).toContainText('OSPREY');
  await expect(ship('60')).toContainText('in port');
  await expect(ship('now')).toContainText('shift 1 of');
  expect(await page.evaluate(() => SAVE.ship().wing.filter(w => w.type === 'a4e').length)).toBe(6);
  /* what one has achieved, the other has too */
  await page.evaluate(() => {
    const H = SAVE.ship();
    H.deeds.hard = true;
    SAVE.ship(H);
  });
  await ship('now').click();
  expect(await page.evaluate(() => HOME.mend(SAVE.ship(), [SAVE.ship(undefined, '60')]).deeds.hard)).toBe(true);
  /* a single shift is played on either */
  await page.click('[data-do="back"]');
  await page.click('[data-do="new"]');
  for (const id of ['60', 'now', '60']) {
    await page.click(`#menu [data-era="${id}"]`);
    expect(await page.evaluate(() => __t.G.S.era)).toBe(id);
  }
  expect(await spare()).toBeLessThanOrEqual(1);
  await page.click('[data-do="go"]');
  await expect(page.locator('#menu')).toBeHidden();
  expect(await page.evaluate(() => [__t.G.S.era, __t.G.C])).toEqual(['60', null]);
  expect(errors).toEqual([]);
});

test('the colors of another ship in 3D: its own squadrons, name and number; letters go with a fin that folds; today’s ship keeps its own', async ({
  page,
}) => {
  test.setTimeout(3 * 60 * 1000);
  await page.setViewportSize({ width: 640, height: 400 });
  const errors = await open(page, 'noloop&seed=5&gl=webgl2&ship=60&missions=1');
  const got = await page.evaluate(async () => {
    PREFS.set('quality', 'low');
    const A = HOME.create('now'),
      B = HOME.create('60');
    A.look.sq.fa18e.paint = 'dark';
    HOME.rename(B, '', 'orca');
    HOME.renumber(B, 12);
    HOME.rename(B, 'f4b', 'sea foxes');
    Object.assign(B.look.sq.f4b, { paint: 'dark', tail: 'red' });
    Object.assign(B.look.sq.ka3b, { special: 'king', all: true });
    B.look.hull = 'dark';
    SAVE.ship(A, 'now');
    SAVE.board('60');
    SAVE.ship(B);
    await __t.view(true);
    /* (painted twice at once, one ship and the other: neither stops the other) */
    await Promise.all([DECK3D.dress({ ...A, leads: {} }), DECK3D.dress({ ...B, leads: HOME.leads(B, B.wing) })]);
    __t.render();
    const plates = [];
    DECK3D.scene.traverse(o => o.isMesh && o.material.polygonOffset && plates.push(o.parent.name));
    return {
      fins: plates.filter(n => n === 'fin').length,
      tails: plates.filter(n => n === 'pylon').length,
      ac: __t.G.S.ac.map(a => a.type),
    };
  });
  expect(got.ac).toContain('ka3b');
  expect(got.fins).toBeGreaterThan(0);
  expect(got.tails).toBeGreaterThan(0);
  /* what is on the page of its colors is its own */
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => (MENU.open('main'), MENU.open('looks')));
  await expect(page.locator('#menu .tabs button')).toHaveCount(8);
  await page.click('[data-part="ka3b"]');
  await expect(page.locator('[data-write="name"]')).toHaveValue('FULMARS');
  await page.click('[data-dye="tail"][data-color="green"]');
  expect(await page.evaluate(() => [SAVE.ship().look.sq.ka3b.tail, SAVE.ship(undefined, 'now').look.sq.ka3b])).toEqual([
    'green',
    undefined,
  ]);
  expect(errors).toEqual([]);
});

test('the escorts of another ship in 3D: of its time, a missile runs along its launcher first; today’s are gone with today’s ship', async ({
  page,
}) => {
  test.setTimeout(4 * 60 * 1000);
  await page.setViewportSize({ width: 640, height: 400 });
  const errors = await open(page, 'noloop&seed=5&gl=webgl2&missions=1&ship=60');
  await page.click('#card-go');
  await page.evaluate(() => (PREFS.set('quality', 'low'), __t.view(true)));
  await page.evaluate(() => ((__t.G.S.fleet.n = 3), (__t.G.S.missions.calls.length = 0)));
  const seen = () =>
    page.evaluate(() => (__t.render(), FLEET.company.map(c => [c.i, c.ciws.length, c.guns.length, c.cells.length])));
  /* a missile destroyer, an old one with guns, a cruiser; none has a close-in gun */
  await expect.poll(seen, { timeout: 100000 }).toEqual([
    [0, 0, 2, 2],
    [1, 0, 2, 0],
    [2, 0, 0, 4],
  ]);
  /* one that the ship has no missile for: an escort's goes up, off its arm, which has turned to where that comes from */
  const way = await page.evaluate(() => {
    const S = __t.G.S,
      out = [];
    while (S.t < 5) SIM.tick(S);
    MISSION.raid(S, S.t + 14, 1);
    const s = S.raid.shots[0];
    Object.assign(s, { hit: false, sam: false, off: null, t: s.at - 1250 / 270 });
    while (S.t < s.t - 0.2) {
      SIM.tick(S);
      if (S.t < s.t - 5.7) continue;
      __t.render();
      out.push(RAID.count());
    }
    const c = FLEET.company[0],
      p = MISSION.missile(S.raid, 0, S.t);
    return {
      shots: Math.max(...out.map(q => q.shots)),
      bodies: Math.max(...out.map(q => q.bodies)),
      aim: c.aim[0],
      to: [p.x - c.cells[0][0], p.z - c.cells[0][2]],
    };
  });
  expect(way.shots).toBe(1);
  expect(way.bodies).toBeGreaterThan(1);
  const far = Math.hypot(...way.to) * Math.hypot(way.aim[0], way.aim[2]);
  expect((way.aim[0] * way.to[0] + way.aim[2] * way.to[1]) / far).toBeGreaterThan(0.9);
  expect(way.aim[1]).toBeGreaterThan(0.25);
  expect(errors).toEqual([]);
});

test('statistics: a shift that is over is on the page of the main menu, once', async ({ page }) => {
  const errors = await open(page, 'noloop&seed=3&hard=0&view=board&missions=1');
  await page.evaluate(() => (MENU.open('main'), MENU.open('stats')));
  await expect(page.locator('#menu .hello')).toContainText('Finish a shift');
  await page.evaluate(() => (MENU.open('main'), MENU.open('new')));
  await page.click('#card-go');
  const S = await page.evaluate(() => {
    const S = __t.G.S;
    for (let n = 0; !S.over && n < 40000; n++) {
      if (n % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
    for (let i = 0; i < 4; i++) __t.render();
    return { off: S.score.onTime + S.score.late, landed: S.score.traps };
  });
  await expect(page.locator('#card')).toContainText('Shift over');
  await page.evaluate(() => MENU.open('main'));
  await page.click('[data-do="stats"]');
  await expect(page.locator('.stats .big li').nth(0)).toHaveText('1shift');
  await expect(page.locator('.stats .big li').nth(2)).toHaveText(S.off + 'launches');
  await expect(page.locator('.stats .big li').nth(3)).toHaveText(S.landed + 'landings');
  await expect(page.locator('.stats .bars u')).toHaveCount(1);
  /* (one kind of ship was sailed: there is nothing to choose) */
  await expect(page.locator('[data-stat]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the daily shift: today's is played beside the own choices, kept, compared with the handler and counted", async ({
  page,
}) => {
  const errors = await open(page, 'noloop&seed=9&hard=0&view=board&missions=1&day=20817');
  await page.evaluate(() => {
    SAVE.ship(HOME.create('now'));
    MENU.open('main');
  });
  await expect(page.locator('[data-do="new"]')).toContainText('new daily shift');
  await page.click('[data-do="new"]');
  await page.click('[data-events="4"]');
  await page.click('[data-mode="daily"]');
  await expect(page.locator('.daily h3')).toHaveText('Wednesday, December 30');
  const said = await page.evaluate(() => {
    const q = DAILY.of(20817),
      S = __t.G.S;
    return [S.era === q.era, S.events.filter(e => !e.alert).length === q.events, __t.G.seed === q.seed];
  });
  expect(said).toEqual([true, true, true]);
  await page.click('#card-go');
  /* left in the middle, it is still the shift of that day */
  await page.evaluate(() => {
    __t.step(60);
    __t.keep();
    __t.menu('main');
  });
  await expect(page.locator('[data-do="continue"]')).toContainText('daily shift');
  await page.click('[data-do="continue"]');
  expect(await page.evaluate(() => __t.G.daily)).toBe(20817);
  const end = () =>
    page.evaluate(() => {
      SIM.end(__t.G.S);
      __t.G.S.score.traps = __t.G.S.score.traps || 1;
      __t.render();
      __t.par();
      __t.render();
      return { day: SAVE.daily().days[20817], last: SAVE.stats().last.map(q => q.mode), H: SAVE.ship().daily };
    });
  const one = await end();
  expect(one.day.tries).toBe(1);
  expect(one.day.par).toBeGreaterThan(0);
  expect(one.last).toEqual(['daily']);
  expect(one.H).toEqual({ done: 1, beat: 0 });
  await expect(page.locator('#card')).toContainText('Daily shift, Wednesday, December 30');
  await expect(page.locator('#card .tries')).toContainText('Computer');
  /* again: the first try stays */
  await page.locator('#card-again').click();
  const two = await end();
  expect([two.day.tries, two.day.first]).toEqual([2, one.day.first]);
  expect(two.H.done).toBe(1);
  await page.locator('#card-days').click();
  await expect(page.locator('.week li')).toHaveCount(7);
  await expect(page.locator('.week .now')).not.toHaveClass(/none/);
  /* the player's own choices are as they were */
  await page.click('[data-mode="shift"]');
  expect(await page.evaluate(() => [__t.G.seed, __t.G.events, __t.G.hard, __t.G.daily])).toEqual([9, 4, 0, null]);
  await page.evaluate(() => MENU.open('main'));
  await expect(page.locator('[data-do="new"]')).not.toContainText('daily');
  expect(errors).toEqual([]);
});

test('surge: chosen beside the other shifts, played, left and gone on with, and its record kept', async ({ page }) => {
  const errors = await open(page, 'noloop&seed=6&view=board');
  await page.evaluate(() => {
    SAVE.ship(HOME.create('now'));
    MENU.open('main');
  });
  await page.click('[data-do="new"]');
  await page.click('[data-mode="surge"]');
  await expect(page.locator('.surge h3')).toContainText('as many aircraft as you can');
  await page.click('#card-go');
  await expect(page.locator('#score')).toContainText('0 launched');
  await expect(page.locator('#score .strikes i')).toHaveCount(3);
  await page.evaluate(() => {
    const S = __t.G.S;
    for (let i = 0; S.t < 700; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
    __t.keep();
    __t.menu('main');
  });
  await expect(page.locator('[data-do="continue"]')).toContainText(/launched · Surge/);
  await page.click('[data-do="continue"]');
  const n = await page.evaluate(() => {
    const S = __t.G.S;
    S.events[1].score.missed = 3;
    for (let i = 0; i < 10; i++) SIM.tick(S);
    __t.render();
    __t.render();
    return SURGE.launched(S);
  });
  expect(n).toBeGreaterThan(3);
  await expect(page.locator('#card h1')).toHaveText('3 aircraft missed their launch');
  expect(await page.evaluate(() => [STATS.surge(SAVE.stats()), SAVE.ship().surge])).toEqual([n, n]);
  /* another one; and the player's own shift is there as it was */
  await page.click('#card-next');
  expect(await page.evaluate(() => [!!__t.G.S.surge, __t.G.S.t])).toEqual([true, 0]);
  await page.evaluate(() => (__t.menu('main'), MENU.open('new')));
  await expect(page.locator('.surge .tries')).toContainText(String(n));
  await page.click('[data-mode="shift"]');
  expect(await page.evaluate(() => [!!__t.G.S.surge, __t.G.seed])).toEqual([false, 6]);
  expect(errors).toEqual([]);
});

test('the sandbox: its aircraft are chosen, its buttons work, and nothing of it is counted', async ({ page }) => {
  const errors = await open(page, 'noloop&seed=6&view=board');
  await page.evaluate(() => MENU.open('main'));
  await page.click('[data-do="new"]');
  await page.click('[data-mode="box"]');
  await expect(page.locator('.by-wing small')).toHaveText('20 of 24');
  await page.click('[data-less="fa18f"]');
  await page.click('[data-more="f35c"]');
  await page.click('[data-more="f35c"]');
  await expect(page.locator('.by-wing small')).toHaveText('21 of 24');
  await page.click('#card-go');
  expect(await page.evaluate(() => __t.G.S.ac.filter(a => a.type === 'f35c').length)).toBe(2);
  await expect(page.locator('#score')).toContainText('Sandbox');
  const names = await page.locator('#launch-list.box button').count();
  expect(names).toBe(await page.evaluate(() => Object.keys(SANDBOX.ACTS).length));
  /* (no name is cut) */
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('#launch-list.box button')]
        .filter(b => b.scrollWidth > b.clientWidth + 1)
        .map(b => b.textContent)
    )
  ).toEqual([]);
  await page.evaluate(() => (__t.step(2), __t.render()));
  await page.click('[data-box="fire"]');
  expect(await page.evaluate(() => [!!__t.G.S.fire, !!__t.G.why])).toEqual([true, false]);
  await page.click('[data-box="clear"]');
  expect(await page.evaluate(() => !!__t.G.S.fire)).toBe(false);
  /* a planned launch has a tab beside the buttons */
  await page.click('[data-box="plan"]');
  await page.click('#launch-head [data-ev]:nth-of-type(2)');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#launch-list .flight').first()).toBeVisible();
  await page.click('#launch-head [data-ev="0"]');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#launch-list.box')).toBeVisible();
  await page.evaluate(() => (__t.keep(), __t.menu('main')));
  await expect(page.locator('[data-do="continue"]')).toContainText('sandbox');
  await page.click('[data-do="continue"]');
  expect(await page.evaluate(() => [!!__t.G.S.box, __t.G.box])).toEqual([true, true]);
  await page.evaluate(() => {
    SIM.end(__t.G.S);
    __t.render();
  });
  expect(await page.evaluate(() => SAVE.stats())).toEqual({ ships: {}, last: [] });
  expect(errors).toEqual([]);
});

test('at sea she rolls and pitches, the deck stays where it is clicked, and all of it stands still with the clock', async ({
  page,
}) => {
  test.setTimeout(4 * 60 * 1000);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.setViewportSize({ width: 900, height: 560 });
  await page.addInitScript(() =>
    localStorage.setItem('deckops.settings', JSON.stringify({ quality: 'low', view: 'board', fps: 30 }))
  );
  await page.goto('/index.html?view=board&gl=webgl2&seed=4&hard=0');
  await page.evaluate(() => {
    MENU.open('new');
    document.getElementById('card-go').click();
  });
  await page.waitForFunction(() => !__t.G.card);
  await page.evaluate(() => {
    __t.G.S.wx = { night: false, sea: 2, squalls: [] };
    __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.has('now') && __t.G.three, null, { timeout: 150000 });
  /* (it comes on slowly) */
  await page.evaluate(() => (__t.G.paused = false));
  await page.waitForFunction(() => Math.abs(DECK3D.sway.roll) > 0.004, null, { timeout: 60000 });
  const lies = () => page.evaluate(() => DECK3D.sway);
  await page.evaluate(() => (__t.G.paused = true));
  await page.waitForTimeout(400);
  const was = await lies();
  await page.waitForTimeout(600);
  expect(await lies()).toEqual(was);
  /* well over to one side: an aircraft is still where it is drawn, and the horizon is level */
  const r = await page.evaluate(() => {
    DECK3D.lie({ roll: 0.06, pitch: 0.01, heave: 1 });
    __t.render();
    const S = __t.G.S,
      out = [];
    for (const a of S.ac) {
      if (!SIM.onDeck(a) || a.helo) continue;
      const p = DECK3D.at(a.id),
        q = p && DECK3D.screen(p.x, p.y + 1.6, p.z),
        hit = q && DECK3D.pick(S, q[0], q[1]);
      if (hit) out.push(hit.ac !== undefined);
    }
    return { n: out.length, ok: out.filter(Boolean).length };
  });
  expect(r.n).toBeGreaterThan(4);
  expect(r.ok).toBe(r.n);
  /* a turn made while the plan was looked at: back in 3D she has not gone over (the user: by 45°) */
  const heel = await page.evaluate(async () => {
    DECK3D.lie(null);
    __t.G.paused = false;
    await __t.view(false);
    __t.G.S.ship.h += 120;
    __t.step(2);
    await __t.view(true);
    let most = 0;
    for (let i = 0; i < 25; i++) {
      await new Promise(r => setTimeout(r, 60));
      most = Math.max(most, Math.abs(DECK3D.sway.heel), Math.abs(DECK3D.sway.roll));
    }
    return most;
  });
  /* (3° of heel and a rough sea's 1.8° of roll) */
  expect(heel).toBeLessThan(0.09);
  /* an attack: she lies still, what flies about her is reckoned round the ship */
  await page.evaluate(() => {
    DECK3D.lie(null);
    __t.G.S.raid = { told: false, side: 1, shots: [] };
    __t.G.speed = 8;
    __t.G.paused = false;
  });
  await page.waitForFunction(() => DECK3D.sway.roll === 0 || !__t.G.S.raid, null, { timeout: 30000 });
  expect(errors).toEqual([]);
});
