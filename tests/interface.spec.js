// What a look over the interface found (14.5.2): alarms that cannot be thrown away by a reflex, news that is seen, labels that
// can be clicked, a plan that is enlarged with the wheel, an order that can be taken back
const { test, expect } = require('@playwright/test');

const begin = async (page, query, o = {}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.setViewportSize({ width: o.w || 1366, height: o.h || 768 });
  await page.goto('/index.html?' + (query || 'noloop&view=board&seed=4'));
  await page.evaluate(() => {
    MENU.open('new');
    document.getElementById('card-go').click();
  });
  /* (the menu folds first) */
  await page.waitForFunction(() => !__t.G.card);
  await page.evaluate(() => __t.render());
  return errors;
};
const parked = page =>
  page.evaluate(() => {
    const S = __t.G.S,
      a = S.ac.find(a => a.state === 'parked' && !a.helo && !SIM.heli(a) && a.at && DECK.nodes[a.at].kind !== 'cat');
    return { id: a.id, at: a.at, modex: a.modex };
  });

test('a pause pressed the moment the game stops itself does not throw the alarm away', async ({ page }) => {
  await begin(page, 'view=board&seed=4');
  await page.evaluate(() => (__t.G.paused = false));
  await page.waitForFunction(() => __t.G.S.t > 1);
  await page.evaluate(() => {
    __t.G.S.log.push({ t: __t.G.S.t, text: 'FIRE: 103 is burning', tone: 'bad' });
    __t.G.S.alarm++;
  });
  await expect(page.locator('#why')).toBeVisible();
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  await expect(page.locator('#why')).toBeVisible();
  expect(await page.evaluate(() => __t.G.paused)).toBe(true);
  await page.waitForTimeout(800);
  await page.keyboard.press('Space');
  await expect(page.locator('#why')).toBeHidden();
  expect(await page.evaluate(() => __t.G.paused)).toBe(false);
});

test('an alarm about a helicopter of the 1960s has its Select, too', async ({ page }) => {
  await begin(page, 'noloop&view=board&seed=4&ship=60');
  await page.evaluate(() => {
    const S = __t.G.S;
    S.log.push({
      t: S.t,
      text: 'SUBMARINE: a submarine is closing in on the ship. Launch 52 within 6:40',
      tone: 'bad',
    });
    S.alarm++;
    __t.render();
  });
  await page.click('#why button:has-text("Select 52")');
  expect(await page.evaluate(() => __t.G.S.ac[__t.G.sel].modex)).toBe(52);
});

test('helicopters stand in the list of those who come back: a click on one, a click on a spot', async ({ page }) => {
  const errors = await begin(page);
  await page.evaluate(() => {
    const S = (__t.G.S = SIM.create({
      seed: 3,
      hard: 2,
      open: true,
      events: [{ open: 5000, close: 5300, end: 5450, back: null }],
      aircraft: [
        { modex: 201, at: 'B2', pilot: true, event: 0 },
        { modex: 620, type: 'mh60s', at: 'H1', pilot: true, event: 0 },
      ],
      missions: [],
      limit: 6000,
      troubles: [{ kind: 'helo', t: 200, place: 'B2', for: 60 }],
    }));
    for (let i = 0; i < 300; i++) SIM.tick(S);
    Object.assign(S.ac[1], { state: 'hover', at: null, eta: S.t + 140, spread: 1, fuel: 4 });
    __t.G.rev++;
    __t.render();
  });
  const li = id => page.locator(`#stack li[data-id="${id}"]`),
    press = async id => {
      const [x, y] = await page.evaluate(id => {
        const r = document.getElementById('board').getBoundingClientRect(),
          [x, y] = BOARD.screen(DECK.nodes[id].x, DECK.nodes[id].y);
        return [r.left + x, r.top + y];
      }, id);
      await page.mouse.click(x, y);
      await page.evaluate(() => __t.render());
    };
  await expect(li(1)).toContainText('Choose spot');
  await expect(li(2)).toContainText('Bow 2');
  await li(1).click();
  await press('S128');
  await li(2).click();
  await press('S168');
  await expect(li(1)).toContainText('Street 2');
  await expect(li(2)).toContainText('Street 3');
  expect(await page.evaluate(() => [__t.G.S.ac[1].after, __t.G.S.helo.place, __t.G.sel])).toEqual([
    'S128',
    'S168',
    null,
  ]);
  expect(errors).toEqual([]);
});

test('an order is taken back: as it was while the clock stands, else back to what it had been told', async ({
  page,
}) => {
  const errors = await begin(page);
  /* (one whose way to two places at the bow is clear) */
  const a = await page.evaluate(() => {
    const S = __t.G.S;
    for (const a of S.ac) {
      if (a.state !== 'parked' || a.helo || SIM.heli(a)) continue;
      const to = DECK.places.filter(P => P.kind === 'bow' && SIM.check(S, a.id, P.id).ok).map(P => P.id);
      if (to.length > 1) return { id: a.id, to: [to[0], to[to.length - 1]] };
    }
  });
  const to = a.to;
  await page.evaluate(id => {
    window.sent = to => {
      choose(id);
      const [x, y] = __t.at(DECK.nodes[to].x, DECK.nodes[to].y);
      return [x, y];
    };
    window.choose = id => {
      __t.G.sel = id;
      __t.G.group = [id];
      __t.G.rev++;
      __t.render();
    };
  }, a.id);
  const send = async to => page.mouse.click(...(await page.evaluate(to => sent(to), to)));
  const was = await page.evaluate(() => SAVE.pack(__t.G.S));
  await send(to[0]);
  expect(await page.evaluate(id => __t.G.S.ac[id].state !== 'parked' || !!__t.G.S.ac[id].order, a.id)).toBe(true);
  await page.keyboard.press('Control+KeyZ');
  expect(await page.evaluate(() => SAVE.pack(__t.G.S))).toBe(was);
  /* what was chosen is chosen again: the right order can be given at once */
  expect(await page.evaluate(() => __t.G.sel)).toBe(a.id);
  /* the clock runs: told to go to one place, then to another, and that is taken back */
  await send(to[0]);
  await page.evaluate(() => __t.step(6));
  await send(to[1]);
  await page.evaluate(() => __t.step(1));
  const goal = id =>
    page.evaluate(id => {
      const a = __t.G.S.ac[id];
      return a.order ? a.order.to : a.after || (a.move && a.state === 'moving' ? a.move.to : a.at);
    }, id);
  await page.evaluate(() => {
    __t.G.sel = null;
    __t.G.group = [];
  });
  await page.keyboard.press('KeyX');
  expect(await goal(a.id)).toBe(to[0]);
  await page.evaluate(() => {
    __t.step(150);
    __t.render();
  });
  expect(await page.evaluate(id => __t.G.S.ac[id].at, a.id)).toBe(to[0]);
  /* only once */
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+KeyZ');
  await expect(page.locator('#flash')).toHaveText('No order to undo');
  expect(errors).toEqual([]);
});

test('one press sends a ready aircraft to the best catapult, several to different ones', async ({ page }) => {
  const errors = await begin(page);
  const a = await page.evaluate(() => {
    const S = __t.G.S,
      a = S.ac.find(
        a =>
          a.event === 1 &&
          a.state === 'parked' &&
          !SIM.heli(a) &&
          Object.keys(DECK.cats).some(c => SIM.check(S, a.id, c).ok)
      );
    Object.assign(__t.G, { sel: a.id, group: [a.id] });
    __t.G.rev++;
    __t.render();
    return a.id;
  });
  await page.click('#info [data-act="cat"]');
  const to = id =>
    page.evaluate(id => {
      const a = __t.G.S.ac[id];
      return (a.order && a.order.to) || (a.move && a.move.to);
    }, id);
  const first = await to(a);
  expect(await page.evaluate(c => !!DECK.cats[c] || Object.values(DECK.cats).some(q => q.hold === c), first)).toBe(
    true
  );
  /* by the key, all that are chosen: they are shared out, and it is taken back like any other order */
  await page.keyboard.press('Control+KeyZ');
  expect(await page.evaluate(id => __t.G.S.ac[id].state, a)).toBe('parked');
  const three = await page.evaluate(() => {
    const S = __t.G.S,
      ids = S.ac
        .filter(a => a.event === 1 && a.state === 'parked' && !SIM.heli(a))
        .slice(0, 3)
        .map(a => a.id);
    Object.assign(__t.G, { sel: ids[2], group: ids });
    return ids;
  });
  await page.keyboard.press('KeyC');
  const all = await page.evaluate(
    ids =>
      ids.map(id => {
        const a = __t.G.S.ac[id],
          to = (a.order && a.order.to) || (a.move && a.move.to);
        return DECK.cats[to] ? to : Object.keys(DECK.cats).find(c => DECK.cats[c].hold === to);
      }),
    three
  );
  expect(all.every(Boolean), all.join()).toBe(true);
  expect(new Set(all).size).toBeGreaterThan(1);
  /* none works: it is said */
  await page.evaluate(() => {
    const S = __t.G.S;
    for (const c in DECK.cats) S.catDown[c] = S.t + 300;
    const a = S.ac.find(a => a.state === 'parked' && !SIM.heli(a) && !a.helo);
    Object.assign(__t.G, { sel: a.id, group: [a.id] });
  });
  await page.keyboard.press('KeyC');
  await expect(page.locator('#flash')).toHaveText('All catapults are out of order');
  expect(errors).toEqual([]);
});

test('a paused game that is not touched is drawn a few times a second, and at once in full when it is', async ({
  page,
}) => {
  await begin(page, 'view=board&seed=4');
  await page.evaluate(() => {
    const draw = BOARD.draw;
    window.drawn = 0;
    BOARD.draw = (...a) => (drawn++, draw(...a));
  });
  const rate = async ms => {
    const was = await page.evaluate(() => drawn);
    await page.waitForTimeout(ms);
    return ((await page.evaluate(() => drawn)) - was) / (ms / 1000);
  };
  await page.evaluate(() => (__t.G.paused = true));
  await page.mouse.move(500, 300);
  await page.waitForTimeout(3200);
  const still = await rate(1500);
  expect(still).toBeGreaterThan(3);
  expect(still).toBeLessThan(12);
  await page.mouse.move(520, 300);
  expect(await rate(1000)).toBeGreaterThan(still * 1.8);
  await page.evaluate(() => (__t.G.paused = false));
  await page.waitForTimeout(3000);
  expect(await rate(1000)).toBeGreaterThan(still * 1.8);
});

test('the wheel enlarges the plan and the map, a drag moves them and is no click', async ({ page }) => {
  await begin(page, 'noloop&view=board&seed=4&missions');
  const a = await parked(page),
    [x, y] = await page.evaluate(id => __t.ac(id), a.id);
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -500);
  await page.evaluate(() => __t.render());
  const z = await page.evaluate(() => BOARD.zoom);
  expect(z).toBeGreaterThan(1.5);
  /* (about the pointer: the aircraft is still under it) */
  const now = await page.evaluate(id => __t.ac(id), a.id);
  expect(Math.hypot(now[0] - x, now[1] - y)).toBeLessThan(2);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 30, { steps: 4 });
  await page.mouse.up();
  await page.evaluate(() => __t.render());
  const then = await page.evaluate(id => __t.ac(id), a.id);
  expect(Math.hypot(then[0] - x - 60, then[1] - y - 30)).toBeLessThan(3);
  expect(await page.evaluate(() => __t.G.sel)).toBe(null);
  await page.mouse.click(...then);
  expect(await page.evaluate(() => __t.G.sel)).toBe(a.id);
  await page.click('#whole');
  expect(await page.evaluate(() => BOARD.zoom)).toBe(1);
  await page.keyboard.press('KeyM');
  await page.evaluate(() => __t.render());
  await expect(page.locator('#map')).toBeVisible();
  const box = await page.locator('#map').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -500);
  expect(await page.evaluate(() => MAP.zoom)).toBeGreaterThan(1.5);
});

test('numbers and names on the plan are large enough to read, and larger with larger text', async ({ page }) => {
  await begin(page);
  const sizes = () =>
    page.evaluate(() => {
      const P = CanvasRenderingContext2D.prototype,
        was = P.fillText,
        out = [];
      P.fillText = function (t, ...r) {
        out.push([String(t), parseFloat(this.font.match(/([\d.]+)px/)[1])]);
        return was.call(this, t, ...r);
      };
      BOARD.fit();
      __t.render();
      P.fillText = was;
      const no = out.filter(q => /^\d{3}$/.test(q[0])).map(q => q[1]);
      return { all: Math.min(...out.filter(q => /[A-Za-z]{3}/.test(q[0])).map(q => q[1])), no: Math.min(...no) };
    });
  const was = await sizes();
  expect(was.no).toBeGreaterThanOrEqual(9.4);
  expect(was.all).toBeGreaterThanOrEqual(9);
  await page.evaluate(() => PREFS.set('text', 1.3));
  const now = await sizes();
  expect(now.all).toBeGreaterThan(was.all * 1.25);
});

for (const [w, h, text] of [
  [1366, 768, 1],
  [1366, 768, 1.3],
  [1600, 900, 1.3],
])
  test(`${w} × ${h}, text ${text}: all that can be asked of an aircraft is reached, no number lies on another`, async ({
    page,
  }) => {
    await page.addInitScript(
      text => localStorage.setItem('deckops.settings', JSON.stringify({ text, view: 'board' })),
      text
    );
    await begin(page, 'noloop&view=board&seed=4&hard=3&events=3', { w, h });
    const a = await parked(page);
    const r = await page.evaluate(id => {
      __t.step(120);
      const G = __t.G,
        x = G.S.ac.find(a => a.state === 'moving') || G.S.ac[id];
      G.sel = x.id;
      G.group = [x.id];
      G.rev++;
      __t.render();
      const el = document.getElementById('info'),
        box = el.getBoundingClientRect(),
        out = [];
      for (const b of el.querySelectorAll('button')) {
        b.scrollIntoView({ block: 'nearest' });
        const q = b.getBoundingClientRect();
        if (q.bottom > box.bottom + 1 || q.top < box.top - 1) out.push(b.title);
      }
      const land = [...document.querySelectorAll('#timeline .land')]
        .filter(e => e.textContent)
        .map(e => e.getBoundingClientRect());
      land.sort((a, b) => a.left - b.left);
      return {
        out,
        buttons: el.querySelectorAll('button').length,
        lie: land.filter((q, i) => i && q.left < land[i - 1].right - 1).length,
        page: document.documentElement.scrollHeight <= innerHeight,
      };
    }, a.id);
    expect(r.buttons).toBeGreaterThan(0);
    expect(r).toMatchObject({ out: [], lie: 0, page: true });
  });

test('in 3D what is written over an aircraft is that aircraft', async ({ page }) => {
  test.setTimeout(4 * 60 * 1000);
  await page.addInitScript(() => localStorage.setItem('deckops.settings', JSON.stringify({ quality: 'low' })));
  await begin(page, 'noloop&view=board&seed=4&gl=webgl2', { w: 1000, h: 620 });
  await page.evaluate(() => __t.view(true));
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 150000 });
  await page.waitForTimeout(3200);
  await page.evaluate(() => __t.render());
  const tags = await page.evaluate(() => {
    const r = document.getElementById('deck3d').getBoundingClientRect();
    return [...document.querySelectorAll('#tags .tag')]
      .filter(e => e.style.visibility === 'visible' && !/place|note/.test(e.className) && e.querySelector('b'))
      .map(e => {
        const q = e.getBoundingClientRect(),
          no = Number(e.querySelector('b').textContent),
          p = DECK3D.pick(__t.G.S, (q.left + q.right) / 2 - r.left, (q.top + q.bottom) / 2 - r.top);
        return [
          no,
          p && p.ac !== undefined ? __t.G.S.ac[p.ac].modex : null,
          (q.left + q.right) / 2,
          (q.top + q.bottom) / 2,
        ];
      });
  });
  expect(tags.length).toBeGreaterThan(4);
  for (const [no, got] of tags) expect(got).toBe(no);
  await page.mouse.click(tags[1][2], tags[1][3]);
  expect(await page.evaluate(() => __t.G.S.ac[__t.G.sel].modex)).toBe(tags[1][0]);
});

test.describe('on a telephone', () => {
  test.use({ hasTouch: true, isMobile: true });
  const phone = { w: 915, h: 412 };

  test('what goes wrong without stopping the clock is said, and counted on the radio until it is read', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('deckops.settings', JSON.stringify({ view: 'board' })));
    await begin(page, 'noloop&view=board&seed=4', phone);
    await page.touchscreen.tap(400, 200);
    await page.evaluate(() => {
      const S = __t.G.S;
      __t.render();
      S.log.push({ t: S.t, text: '106 waved off: the landing area is blocked', tone: 'bad' });
      S.log.push({ t: S.t, text: '210 has landed', tone: 'ok' });
      S.log.push({ t: S.t, text: '107 waved off: the landing area is blocked', tone: 'bad' });
      __t.render();
    });
    await expect(page.locator('#flash')).toHaveText('107 waved off: the landing area is blocked');
    await expect(page.locator('#dock [data-drawer="radio"] span')).toHaveText('2');
    await page.tap('#dock [data-drawer="radio"]');
    await page.evaluate(() => __t.render());
    await expect(page.locator('#dock [data-drawer="radio"] span')).toHaveText('');
  });

  test('a tap beside an aircraft is meant for it; an order just given has its Undo', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('deckops.settings', JSON.stringify({ view: 'board', taps: 1 }))
    );
    await begin(page, 'noloop&view=board&seed=4', phone);
    /* the one that stands furthest from any other */
    const q = await page.evaluate(() => {
      const S = __t.G.S,
        at = S.ac.filter(a => SIM.onDeck(a) && !a.helo).map(a => [a.id, ...__t.ac(a.id)]),
        far = a => Math.min(...at.filter(b => b !== a).map(b => Math.hypot(a[1] - b[1], a[2] - b[2])));
      return at.sort((a, b) => far(b) - far(a))[0];
    });
    await page.touchscreen.tap(q[1] + 15, q[2] + 12);
    expect(await page.evaluate(() => __t.G.sel)).toBe(q[0]);
    const was = await page.evaluate(() => {
        __t.render();
        return SAVE.pack(__t.G.S);
      }),
      to = await page.evaluate(() => {
        const P = DECK.places.find(P => P.kind === 'bow' && SIM.free(__t.G.S, P.id));
        return __t.at(P.x, P.y);
      });
    await page.touchscreen.tap(...to);
    await page.evaluate(() => __t.render());
    await expect(page.locator('#hand [data-hand="undo"]')).toBeVisible();
    await page.tap('#hand [data-hand="undo"]');
    expect(await page.evaluate(() => SAVE.pack(__t.G.S))).toBe(was);
  });

  test('the buttons of the end card stand on a bar of their own', async ({ page }) => {
    await begin(page, 'noloop&view=board&seed=4&hard=3', phone);
    await page.evaluate(() => {
      const S = __t.G.S;
      for (let i = 0; !S.over; i++) {
        if (i % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
      }
      __t.render();
      __t.par();
    });
    await expect(page.locator('#card')).toBeVisible();
    const r = await page.evaluate(() => {
      const f = document.querySelector('#card-body footer'),
        q = f.getBoundingClientRect(),
        B = [...f.querySelectorAll('button')].map(b => b.getBoundingClientRect()),
        on = (x, y) => f.contains(document.elementFromPoint(x, y));
      return {
        seen: q.bottom <= innerHeight + 1,
        color: getComputedStyle(f).backgroundColor,
        between: on((B[0].right + B[1].left) / 2, B[0].top + 10) && on(q.right - 8, B[0].top + 10),
      };
    });
    expect(r).toMatchObject({ seen: true, between: true });
    expect(r.color).not.toMatch(/, 0(\.\d+)?\)$/);
  });
});

/* ---- the title: the first touch brings the menu in, and the sound with it ---- */
test.describe('the title', () => {
  const box = page => page.evaluate(() => document.querySelector('#menu .mark').getBoundingClientRect().toJSON());
  const state = page => page.evaluate(() => MENU.title);

  test('the name stands in the middle; a click takes it to its place, and the menu works', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/index.html?view=board&title');
    await expect(page.locator('#gate')).toContainText('Click or press any key');
    /* (nothing of the menu can be reached yet) */
    await expect(page.locator('#menu [data-do="settings"]')).toBeHidden();
    const a = await box(page);
    expect(Math.abs(a.x + a.width / 2 - 800)).toBeLessThan(3);
    /* (it stays in the middle of another window) */
    await page.setViewportSize({ width: 1200, height: 700 });
    await expect.poll(async () => Math.abs((b => b.x + b.width / 2 - 600)(await box(page)))).toBeLessThan(3);
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.mouse.click(1300, 200);
    await expect.poll(() => state(page)).toBe('');
    await expect(page.locator('#gate')).toBeHidden();
    /* … and ends where the menu has it without a title */
    const b = await box(page);
    await page.click('#menu [data-do="settings"]');
    await expect(page.locator('#menu-body h2')).toHaveText('Settings');
    await page.goto('/index.html?view=board');
    expect(await state(page)).toBe('');
    const c = await box(page);
    for (const k of ['x', 'y', 'height']) expect(Math.abs(b[k] - c[k]), k).toBeLessThan(1);
    expect(errors).toEqual([]);
  });

  test('any key does it too, and chooses nothing; a key for the browser does not', async ({ page }) => {
    await page.goto('/index.html?view=board&title');
    for (const k of ['Shift', 'Control', 'F2']) await page.keyboard.press(k);
    expect(await state(page)).toBe('gate');
    /* (Enter held down: the item that is offered is not taken by it) */
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await expect.poll(() => state(page)).toBe('');
    expect(await page.evaluate(() => MENU.page)).toBe('main');
    expect(await page.evaluate(() => document.activeElement.className)).toContain('first');
  });

  test('the address alone opens with it, and a way back to the menu does not', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('deckops.settings', JSON.stringify({ view: 'board' })));
    await page.goto('/index.html');
    expect(await state(page)).toBe('gate');
    await page.keyboard.press('Space');
    await expect.poll(() => state(page)).toBe('');
    await page.evaluate(() => (MENU.close(), __t.menu('main')));
    expect(await state(page)).toBe('');
  });
});

test('nobody at the menu for two minutes: the title is back, and a touch brings the menu in again', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/index.html?view=board');
  const title = () => page.evaluate(() => MENU.title);
  await page.mouse.move(900, 400);
  await page.clock.runFor(1000);
  const a = await page.evaluate(() => document.querySelector('#menu .mark').getBoundingClientRect().x);
  await page.clock.fastForward(100000);
  await page.clock.runFor(100);
  expect(await title()).toBe('');
  /* (a hand on the mouse is somebody) */
  await page.mouse.move(950, 400);
  await page.clock.fastForward(100000);
  await page.clock.runFor(100);
  expect(await title()).toBe('');
  /* another page is read for as long as one likes */
  await page.evaluate(() => MENU.open('rules'));
  await page.clock.fastForward(130000);
  await page.clock.runFor(100);
  expect(await title()).toBe('');
  await page.evaluate(() => (MENU.close(), __t.menu('main')));
  await page.clock.runFor(100);
  expect(await title()).toBe('gate');
  await page.clock.runFor(1500);
  await expect(page.locator('#menu [data-do="settings"]')).toBeHidden();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const r = document.querySelector('#menu .mark').getBoundingClientRect();
        return Math.abs(r.x + r.width / 2 - 800);
      })
    )
    .toBeLessThan(3);
  await page.mouse.click(1200, 300);
  await page.clock.runFor(1500);
  expect(await title()).toBe('');
  await expect(page.locator('#menu [data-do="settings"]')).toBeVisible();
  await expect
    .poll(() => page.evaluate(a => Math.abs(document.querySelector('#menu .mark').getBoundingClientRect().x - a), a))
    .toBeLessThan(1);
});

test.describe('the title on a telephone', () => {
  test.use({ viewport: { width: 873, height: 393 }, hasTouch: true, isMobile: true });
  for (const first of [false, true])
    test(first ? 'somebody new comes to the welcome' : 'the full screen is offered after it', async ({ page }) => {
      await page.addInitScript(first => first && localStorage.clear(), first);
      await page.goto('/index.html?view=board&title');
      await expect(page.locator('#gate')).toContainText('Tap anywhere');
      await expect(page.locator('#offer')).toBeHidden();
      await page.touchscreen.tap(430, 200);
      await expect(page.locator('#offer')).toBeVisible();
      expect(await state(page)).toBe('');
      await page.click('#offer-no');
      await expect(page.locator('#menu-body')).toContainText(first ? 'Welcome' : 'Deployment');
    });
  test('whoever has played in the full screen has it with the first touch', async ({ page }) => {
    await page.addInitScript(() => {
      window.asked = 0;
      Element.prototype.requestFullscreen = async function () {
        window.asked++;
        Object.defineProperty(document, 'fullscreenElement', {
          configurable: true,
          get: () => document.documentElement,
        });
      };
    });
    await page.goto('/index.html?view=board&title');
    await page.touchscreen.tap(430, 200);
    await expect(page.locator('#offer')).toBeVisible();
    expect(await page.evaluate(() => window.asked)).toBe(0);
    await page.click('#offer-yes');
    await expect.poll(() => page.evaluate(() => PREFS.now.whole)).toBe(true);
    await page.goto('/index.html?view=board&title');
    await page.touchscreen.tap(430, 200);
    await expect.poll(() => state(page)).toBe('');
    expect(await page.evaluate(() => window.asked)).toBe(1);
    await expect(page.locator('#offer')).toBeHidden();
    /* (turned off in Settings: nothing takes it by itself any more) */
    await page.evaluate(() => (MENU.open('settings'), document.querySelector('[data-full="false"]').click()));
    expect(await page.evaluate(() => PREFS.now.whole)).toBe(false);
  });
  const state = page => page.evaluate(() => MENU.title);
});
