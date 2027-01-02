// Fingers (js/touch.js): a page with a touch screen, two fingers by the browser's own protocol
const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });

async function open(page, query, seed) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`/index.html?noloop&seed=${seed || 5}&${query}`);
  await page.evaluate(() => {
    MENU.close();
    __t.G.card = null;
    /* (the panels are there now: the plan is as large as it will be) */
    BOARD.fit();
    __t.render();
  });
  const cdp = await page.context().newCDPSession(page),
    send = (type, list) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([x, y], id) => ({ x, y, id })) });
  return {
    errors,
    tap: async (x, y) => {
      await send('touchStart', [[x, y]]);
      await send('touchEnd', []);
      await page.evaluate(() => __t.render());
    },
    hold: async (x, y, ms = 600) => {
      await send('touchStart', [[x, y]]);
      await page.waitForTimeout(ms);
      await send('touchEnd', []);
      await page.evaluate(() => __t.render());
    },
    /* fingers from their places to others, in ten steps */
    move: async (from, to) => {
      await send('touchStart', from);
      for (let i = 1; i <= 10; i++)
        await send(
          'touchMove',
          from.map(([x, y], n) => [x + ((to[n][0] - x) * i) / 10, y + ((to[n][1] - y) * i) / 10])
        );
      await send('touchEnd', []);
      await page.evaluate(() => __t.render());
    },
    /* a place or an aircraft on the page */
    at: what =>
      page.evaluate(what => {
        const r = document.getElementById('board').getBoundingClientRect(),
          P = typeof what === 'number' ? BOARD.where(__t.G.S, __t.G.S.ac[what]) : DECK.nodes[what],
          [x, y] = BOARD.screen(P.x, P.y);
        return [r.left + x, r.top + y];
      }, what),
    now: () =>
      page.evaluate(() => {
        const G = __t.G;
        return { sel: G.sel, group: G.group.length, aim: G.aim, queue: G.queue, many: G.many };
      }),
  };
}
/* aircraft on deck that can be sent somewhere, and a free spot at the bow */
const parked = page =>
  page.evaluate(() => __t.G.S.ac.filter(a => a.state === 'parked' && !a.helo && !SIM.heli(a)).map(a => a.id));

test('fingers on the plan: the first tap on a spot shows the way, the second sends', async ({ page }) => {
  const T = await open(page, 'view=board'),
    [one, two] = await parked(page);
  await T.tap(...(await T.at(one)));
  expect(await T.now()).toMatchObject({ sel: one, group: 1, aim: null });
  await expect(page.locator('#hand')).toBeVisible();
  await T.tap(...(await T.at('B3')));
  expect(await T.now()).toMatchObject({ sel: one, aim: 'B3' });
  await expect(page.locator('[data-hand="send"]')).toContainText('Send: Bow 3');
  expect(await page.evaluate(id => __t.G.S.ac[id].order || __t.G.S.ac[id].move, one)).toBeNull();
  /* another spot: that one is shown */
  await T.tap(...(await T.at('B2')));
  expect((await T.now()).aim).toBe('B2');
  await T.tap(...(await T.at('B2')));
  expect(await T.now()).toMatchObject({ sel: null, aim: null });
  expect(await page.evaluate(id => __t.G.S.ac[id].order || __t.G.S.ac[id].move, one)).toMatchObject({ to: 'B2' });
  /* (nothing is selected any more: what can be done now is to take it back) */
  await expect(page.locator('#hand button')).toHaveCount(1);
  await expect(page.locator('#hand [data-hand="undo"]')).toBeVisible();
  /* the button does what the second tap does; what is queued leaves the aircraft selected */
  await T.tap(...(await T.at(two)));
  await page.tap('[data-hand="queue"]');
  await T.tap(...(await T.at('B6')));
  await page.evaluate(() => __t.render());
  await page.tap('[data-hand="send"]');
  await page.evaluate(() => __t.render());
  expect(await T.now()).toMatchObject({ sel: two, queue: true, aim: null });
  /* beside the ship: let go */
  await T.tap(60, 300);
  expect(await T.now()).toMatchObject({ sel: null, queue: false });
  expect(T.errors).toEqual([]);
});

test('fingers: a long press selects several; with one tap set, one tap sends', async ({ page }) => {
  const T = await open(page, 'view=board'),
    [one, two, three] = await parked(page);
  await T.hold(...(await T.at(one)));
  expect(await T.now()).toMatchObject({ sel: one, many: true });
  await T.tap(...(await T.at(two)));
  await T.tap(...(await T.at(three)));
  expect((await T.now()).group).toBe(3);
  await T.tap(...(await T.at(two)));
  expect((await T.now()).group).toBe(2);
  await expect(page.locator('#hand b')).toHaveText('2 aircraft');
  await page.tap('[data-hand="none"]');
  expect(await T.now()).toMatchObject({ sel: null, group: 0, many: false });
  await page.evaluate(() => PREFS.set('taps', 1));
  await T.tap(...(await T.at(one)));
  await T.tap(...(await T.at('B2')));
  expect(await page.evaluate(id => __t.G.S.ac[id].order || __t.G.S.ac[id].move, one)).toMatchObject({ to: 'B2' });
  expect(T.errors).toEqual([]);
});

test('two fingers enlarge the plan about the point between them and move it; one moves it then', async ({ page }) => {
  const T = await open(page, 'view=board'),
    [x, y] = await T.at('B3');
  /* one finger on the whole plan moves nothing, and selects nothing */
  await T.move([[x, y]], [[x + 80, y + 40]]);
  expect(await T.at('B3')).toEqual([x, y]);
  expect((await T.now()).sel).toBeNull();
  await T.move(
    [
      [x - 40, y],
      [x + 40, y],
    ],
    [
      [x - 120, y],
      [x + 120, y],
    ]
  );
  expect(await page.evaluate(() => BOARD.zoom)).toBeCloseTo(3, 1);
  const near = await T.at('B3');
  expect(Math.hypot(near[0] - x, near[1] - y)).toBeLessThan(6);
  await T.move([[600, 300]], [[500, 340]]);
  const on = await T.at('B3');
  expect(on[0] - near[0]).toBeCloseTo(-100, 0);
  expect(on[1] - near[1]).toBeCloseTo(40, 0);
  /* what is under a finger is still what is drawn there */
  const [one] = await parked(page);
  /* (nobody taps in the same hundredth of a second: the browser takes that for the drag's end) */
  await page.waitForTimeout(300);
  await page.tap('#whole');
  await page.evaluate(() => __t.render());
  expect(await T.at('B3')).toEqual([x, y]);
  await expect(page.locator('#whole')).toBeHidden();
  const a = await T.at(one);
  await T.move(
    [
      [a[0] - 30, a[1]],
      [a[0] + 30, a[1]],
    ],
    [
      [a[0] - 90, a[1]],
      [a[0] + 90, a[1]],
    ]
  );
  await T.tap(...(await T.at(one)));
  expect((await T.now()).sel).toBe(one);
  /* however hard it is pulled, some of the deck is seen */
  for (let i = 0; i < 6; i++) await T.move([[1100, 400]], [[60, 80]]);
  expect(await page.evaluate(() => BOARD.screen(341, 76)[0])).toBeGreaterThan(300);
  expect(T.errors).toEqual([]);
});

test('a finger that stays on a button reads what it says and does not press it', async ({ page }) => {
  const T = await open(page, 'view=board'),
    box = await page.locator('#pause').boundingBox(),
    at = [box.x + box.width / 2, box.y + box.height / 2],
    was = await page.evaluate(() => __t.G.paused);
  await T.hold(...at);
  await expect(page.locator('#tip')).toHaveText('Pause');
  expect(await page.evaluate(() => __t.G.paused)).toBe(was);
  await expect(page.locator('#tip')).toBeHidden({ timeout: 4000 });
  await T.tap(...at);
  expect(await page.evaluate(() => __t.G.paused)).toBe(!was);
  expect(T.errors).toEqual([]);
});

test('fingers on the map: it is enlarged and moved, and a mission is still tapped', async ({ page }) => {
  const T = await open(page, 'view=board&missions=1');
  await page.tap('#open-map');
  await page.evaluate(() => __t.render());
  const b = await page.locator('#map').boundingBox(),
    x = b.x + b.width / 2,
    y = b.y + b.height / 2,
    wide = () => page.evaluate(() => document.querySelector('#map svg').getBoundingClientRect().width);
  const was = await wide();
  await T.move(
    [
      [x - 30, y],
      [x + 30, y],
    ],
    [
      [x - 60, y],
      [x + 60, y],
    ]
  );
  expect((await wide()) / was).toBeCloseTo(2, 1);
  const spot = await page.evaluate(() => {
    const m = document.getElementById('map').getBoundingClientRect();
    for (const e of document.querySelectorAll('#map [data-mission] circle')) {
      const r = e.getBoundingClientRect(),
        p = [r.x + r.width / 2, r.y + r.height / 2];
      if (p[0] > m.left + 5 && p[0] < m.right - 40 && p[1] > m.top + 40 && p[1] < m.bottom - 5)
        return [...p, Number(e.closest('[data-mission]').dataset.mission)];
    }
    return null;
  });
  expect(spot).not.toBeNull();
  await page.evaluate(() => (__t.G.tab = -1));
  await T.tap(spot[0], spot[1]);
  expect(await page.evaluate(id => __t.G.tab !== -1 && !!MISSION.get(__t.G.S, id), spot[2])).toBe(true);
  /* closed and opened again: the whole of it */
  await page.evaluate(() => {
    __t.G.map = false;
    __t.render();
    __t.G.map = true;
    __t.render();
  });
  expect(await wide()).toBeCloseTo(was, 0);
  expect(T.errors).toEqual([]);
});

test('fingers in 3D: one turns, two come nearer and move, a tap selects and shows the way', async ({ page }) => {
  test.setTimeout(2 * 60 * 1000);
  /* (a day with nobody on the bow) */
  const T = await open(page, 'gl=webgl2', 2);
  await page.evaluate(() => {
    PREFS.set('quality', 'low');
    return __t.view(true);
  });
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 90000 });
  await page.evaluate(() => {
    DECK3D.cam(-1.6, 0.9, 260, 160, 0);
    __t.render();
  });
  const C = () => page.evaluate(() => ({ az: DECK3D.C.az, d: DECK3D.C.d, x: DECK3D.C.tgt.x }));
  let was = await C();
  await T.move([[500, 300]], [[600, 300]]);
  let now = await C();
  expect(now.az - was.az).toBeCloseTo(0.5, 1);
  expect(now.d).toBeCloseTo(was.d, 5);
  was = now;
  await T.move(
    [
      [450, 300],
      [550, 300],
    ],
    [
      [420, 300],
      [620, 300],
    ]
  );
  now = await C();
  expect(was.d / now.d).toBeCloseTo(2, 1);
  expect(Math.abs(now.x - was.x)).toBeGreaterThan(1);
  await page.evaluate(() => {
    DECK3D.cam(-1.6, 1.1, 260, 160, 0);
    __t.render();
    __t.render();
  });
  const [one] = await parked(page),
    /* (a point of the deck on the page) */
    at = await page.evaluate(id => {
      const a = __t.G.S.ac[id],
        p = __t.at3(a.x, a.y);
      return Array.isArray(p) ? p : [p.x, p.y];
    }, one);
  await T.tap(...at);
  expect((await T.now()).sel).toBe(one);
  const to = await page.evaluate(() => {
    const P = DECK.nodes.B2,
      p = __t.at3(P.x, P.y);
    return Array.isArray(p) ? p : [p.x, p.y];
  });
  await T.tap(...to);
  expect(await T.now()).toMatchObject({ sel: one, aim: 'B2' });
  await page.screenshot({ path: 'review/touch-3d.png' });
  expect(T.errors).toEqual([]);
});

/* whatever is pressed is as large as a finger, nothing runs out of its panel, nothing lies on something else */
const small = page =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'button, #stack li, #trouble li, .rows li:not(.flight), .flight .for, .flight .one, #crew-list li'
      ),
    ]
      .filter(e => e.offsetParent)
      .map(e => [e.id || e.className || e.textContent, e.getBoundingClientRect()])
      .filter(([, r]) => Math.min(r.width, r.height) < 39.5)
      .map(([n, r]) => `${n} ${Math.round(r.width)}×${Math.round(r.height)}`)
  );
const boxes = (page, list) =>
  page.evaluate(
    list =>
      list
        .map(q => [q, document.querySelector(q)])
        .filter(([, e]) => e && e.offsetParent && e.getBoundingClientRect().width)
        .map(([q, e]) => {
          const r = e.getBoundingClientRect();
          return [q, r.left, r.top, r.right, r.bottom];
        }),
    list
  );
const crossed = list => {
  const out = [];
  list.forEach((a, i) =>
    list
      .slice(i + 1)
      .forEach(
        b => a[1] < b[3] - 1 && b[1] < a[3] - 1 && a[2] < b[4] - 1 && b[2] < a[4] - 1 && out.push(a[0] + ' on ' + b[0])
      )
  );
  return out;
};
const wrong = page =>
  page.evaluate(() => {
    const S = __t.G.S;
    S.help = { park: true, launch: false };
    __t.step(280);
    S.catDown.C1 = S.t + 200;
    S.lift.E1.down = S.t + 90;
    __t.G.sel = S.ac.find(a => a.state === 'parked' && a.event).id;
    __t.G.group = [__t.G.sel];
    TOUCH.used = true;
    __t.G.rev++;
    __t.render();
  });

for (const [w, h] of [
  [1180, 820],
  [1024, 768],
]) {
  test.describe(() => {
    test.use({ viewport: { width: w, height: h } });
    test(`a tablet, ${w} × ${h}: everything is as large as a finger, and there is a button for every key`, async ({
      page,
    }) => {
      const T = await open(page, 'view=board&missions=1');
      await wrong(page);
      expect(await small(page)).toEqual([]);
      expect(
        crossed(await boxes(page, ['#top', '#bridge', '#stack', '#trouble', '#hand', '#crew-list', '#panels']))
      ).toEqual([]);
      expect(await page.evaluate(() => [...document.querySelectorAll('kbd')].filter(e => e.offsetParent).length)).toBe(
        0
      );
      expect(
        await page.evaluate(
          () => document.getElementById('info').scrollHeight - document.getElementById('info').clientHeight
        )
      ).toBeLessThan(2);
      await page.tap('#hint');
      await page.evaluate(() => __t.render());
      await expect(page.locator('#hints')).toBeVisible();
      expect(T.errors).toEqual([]);
    });
  });
}
for (const [w, h] of [
  [932, 420],
  [800, 360],
]) {
  test.describe(() => {
    test.use({ viewport: { width: w, height: h } });
    test(`a telephone on its side, ${w} × ${h}: the deck has the screen, the panels slide out one at a time`, async ({
      page,
    }) => {
      const T = await open(page, 'view=board&missions=1');
      await wrong(page);
      const free = ['#top', '#dock', '#hand', '#trouble'];
      expect(await small(page)).toEqual([]);
      expect(crossed(await boxes(page, free))).toEqual([]);
      /* the whole deck and the hangar, clear of the bars */
      const deck = await page.evaluate(() => [...BOARD.screen(0, -40), ...BOARD.screen(333, 73)]),
        [top, dock, hand] = await boxes(page, ['#top', '#dock', '#hand']);
      expect(deck[0]).toBeGreaterThan(dock[3]);
      expect(deck[1]).toBeGreaterThan(top[4]);
      expect(deck[2]).toBeLessThan(w);
      expect(deck[3]).toBeLessThan(hand[2]);
      expect(deck[2] - deck[0]).toBeGreaterThan(w * 0.65);
      for (const [name, q] of [
        ['launch', '.panel:nth-child(1)'],
        ['land', '.panel:nth-child(2)'],
        ['crews', '#crew'],
        ['wind', '#side'],
        ['radio', '#radio'],
      ]) {
        await page.tap(`[data-drawer="${name}"]`);
        await page.evaluate(() => __t.render());
        await expect(page.locator(q)).toBeVisible();
        expect(await small(page), name).toEqual([]);
        const all = await boxes(page, ['.panel:nth-child(1)', '.panel:nth-child(2)', '#crew', '#side', '#radio']);
        expect(all.length, name).toBe(1);
        expect(all[0][4]).toBeLessThanOrEqual(h);
        expect(
          await page.evaluate(q => {
            const e = document.querySelector(q);
            return e.scrollWidth - e.clientWidth;
          }, q),
          name
        ).toBeLessThan(2);
      }
      /* the crews say in words what they do; one of their own jobs is switched on there */
      await page.tap('[data-drawer="crews"]');
      await page.evaluate(() => __t.render());
      await page.tap('[data-help="launch"]');
      expect(await page.evaluate(() => __t.G.S.help.launch)).toBe(true);
      /* a tap on the deck shuts the panel */
      await T.tap(w - 30, h / 2 + 40);
      expect(await page.evaluate(() => [__t.G.drawer, document.body.dataset.drawer])).toEqual(['', '']);
      /* one button for the speeds */
      for (const v of [2, 4, 8, 1]) {
        await page.tap('#pace');
        expect(await page.evaluate(() => __t.G.speed)).toBe(v);
      }
      expect(T.errors).toEqual([]);
    });
  });
}
test.describe(() => {
  test.use({ viewport: { width: 420, height: 932 } });
  test('a telephone held upright asks to be turned, and the game waits', async ({ page }) => {
    await open(page, 'view=board');
    await expect(page.locator('#turn')).toBeVisible();
    await page.evaluate(() => (__t.G.paused = false));
    await page.setViewportSize({ width: 932, height: 420 });
    await expect(page.locator('#turn')).toBeHidden();
    await page.setViewportSize({ width: 420, height: 932 });
    await expect(page.locator('#turn')).toBeVisible();
    expect(await page.evaluate(() => __t.G.paused)).toBe(true);
  });
  test('a telephone begins with medium graphics, 30 frames and the plan; what is chosen holds', async ({ page }) => {
    await page.goto('/index.html?noloop');
    expect(await page.evaluate(() => [PREFS.now.quality, PREFS.now.fps, PREFS.now.view])).toEqual([
      'medium',
      30,
      'board',
    ]);
    await page.evaluate(() => PREFS.set('quality', 'high'));
    await page.reload();
    expect(await page.evaluate(() => [PREFS.now.quality, PREFS.now.fps])).toEqual(['high', 30]);
  });
});
for (const [w, h] of [
  [794, 357],
  [760, 260],
]) {
  test.describe(() => {
    test.use({ viewport: { width: w, height: h } });
    test(`a telephone, ${w} × ${h}: what is painted has room beside the colors`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto('/index.html?noloop&view=board&seed=5');
      await page.evaluate(() => {
        SAVE.ship(HOME.create());
        MENU.open('main');
        MENU.open('looks');
      });
      for (const part of ['ship', 'fa18e', 'mh60s']) {
        await page.tap(`[data-part="${part}"]`);
        const seen = await page.evaluate(() => {
          const s = document.querySelector('#menu .side');
          return {
            edge: document.querySelector('#menu > .deck').getBoundingClientRect().right / innerWidth,
            cut: s.scrollWidth - s.clientWidth,
            wide: Math.max(
              ...[...s.querySelectorAll('button:not(.back), input')].map(e => e.getBoundingClientRect().right)
            ),
            side: s.getBoundingClientRect().right,
          };
        });
        expect(seen.edge, part).toBeLessThan(0.63);
        expect(seen.cut, part).toBeLessThan(2);
        expect(seen.wide, part).toBeLessThanOrEqual(seen.side);
      }
      expect(errors).toEqual([]);
    });
  });
}

test('the full screen is offered whenever it is lost, until the player wants no more of it', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    window.asked = 0;
    Element.prototype.requestFullscreen = function () {
      window.asked++;
      return Promise.resolve();
    };
  });
  const offer = page.locator('#offer'),
    back = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))),
    asked = () => page.evaluate(() => window.asked);
  await page.goto('/index.html?view=board&seed=5');
  await expect(offer).toBeVisible();
  await expect(page.locator('#offer-app')).toBeHidden();
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = async () => {};
    window.dispatchEvent(e);
  });
  await expect(page.locator('#offer-app')).toBeVisible();
  await page.tap('#offer-no');
  await expect(offer).toBeHidden();
  /* a shift does not take it all the same */
  await page.tap('[data-do="new"]');
  await page.tap('#card-go');
  await expect(page.locator('#menu')).toBeHidden();
  expect(await asked()).toBe(0);
  /* the browser was put away and is seen again: asked again, and the game waits */
  await page.evaluate(() => (__t.G.paused = false));
  await back();
  await expect(offer).toBeVisible();
  expect(await page.evaluate(() => __t.G.paused)).toBe(true);
  await page.tap('#offer-yes');
  expect(await asked()).toBe(1);
  await expect(offer).toBeHidden();
  /* it was lost */
  await page.evaluate(() => document.dispatchEvent(new Event('fullscreenchange')));
  await expect(offer).toBeVisible();
  await page.tap('#offer-never');
  await back();
  await expect(offer).toBeHidden();
  await page.goto('/index.html?view=board&seed=5');
  await page.waitForTimeout(200);
  await expect(offer).toBeHidden();
  /* turned on in Settings: from then on it is offered again */
  await page.tap('[data-do="settings"]');
  await page.tap('[data-full="true"]');
  expect(await asked()).toBe(1);
  expect(await page.evaluate(() => PREFS.now.ask)).toBe(true);
  await page.evaluate(() => document.dispatchEvent(new Event('fullscreenchange')));
  await expect(offer).toBeVisible();
  expect(errors).toEqual([]);
});

for (const [w, h] of [
  [794, 357],
  [760, 260],
]) {
  test.describe(() => {
    test.use({ viewport: { width: w, height: h } });
    test(`the menu on a telephone, ${w} × ${h}: each page fits across, and is pressed with a finger`, async ({
      page,
    }) => {
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      await page.goto('/index.html?view=board&seed=5');
      await page.tap('#offer-no');
      const look = async name => {
        const got = await page.evaluate(() => {
          const s = document.querySelector('#menu .side'),
            seen = q =>
              [...document.querySelectorAll(q)].filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed'),
            box = e => e.getBoundingClientRect(),
            top = [...seen('#menu-body h2 .money, #menu-body > .go'), ...seen('#menu-body .back[data-do="back"]')].map(
              box
            );
          return {
            across: s.scrollWidth - s.clientWidth,
            at: s.scrollTop,
            small: seen('#menu-body button, #menu-body input')
              .map(e => [e.textContent || e.id, box(e)])
              .filter(([, r]) => Math.min(r.width, r.height) < 39.5)
              .map(([t, r]) => `${t} ${Math.round(r.width)}×${Math.round(r.height)}`),
            /* what stands at the top of the page, side by side */
            over: top.some((a, i) => top.some((b, k) => k > i && a.left < b.right - 1 && b.left < a.right - 1)),
          };
        });
        expect(got, name).toEqual({ across: 0, at: 0, small: [], over: false });
      };
      const go = async (what, wait) => {
        await page.tap(what);
        await page.waitForSelector(wait);
      };
      await go('[data-do="settings"]', '[data-taps]');
      await look('settings');
      await go('[data-do="back"]', '[data-do="new"]');
      await go('[data-do="new"]', '#card-go');
      await look('new');
      await page.tap('[data-mode="daily"]');
      await look('the daily shift');
      await page.tap('[data-mode="surge"]');
      await look('surge');
      await page.tap('[data-mode="box"]');
      await look('the sandbox');
      await page.tap('[data-mode="shift"]');
      await go('[data-do="back"]', '[data-do="rules"]');
      await go('[data-do="rules"]', '.leaf');
      for (let i = 0; i < 13; i++) {
        await look('leaf ' + i);
        if (await page.locator('[data-leaf="1"]').isDisabled()) break;
        await page.tap('[data-leaf="1"]');
        await page.evaluate(() => (document.querySelector('#menu .side').scrollTop = 0));
      }
      await go('[data-do="back"]', '[data-do="tour"]');
      await go('[data-do="deeds"]', '.deeds');
      await look('achievements');
      await go('[data-do="back"]', '[data-do="tour"]');
      await page.evaluate(() => {
        const o = () => ({
            shifts: 14,
            time: 91000,
            points: 41000,
            max: 60000,
            onTime: 140,
            late: 12,
            missed: 7,
            landed: 151,
            best: 100,
            most: 26,
            row: 44,
            tasks: 88,
            done: 61,
            types: {},
          }),
          T = { ships: { now: o(), 60: o() }, last: [] };
        for (const [id, all] of [
          ['now', DECK.ship('now')],
          ['60', DECK.ship('60')],
        ])
          for (const t in all.port.wing) T.ships[id].types[t] = 12;
        for (let i = 0; i < 20; i++)
          T.last.push({
            era: i % 2 ? '60' : 'now',
            mode: i % 3 ? 'shift' : 'tour',
            hard: i % 4,
            points: 210 * i,
            max: 4200,
            off: 12,
          });
        SAVE.stats(T);
      });
      await go('[data-do="stats"]', '.stats');
      await look('statistics');
      await page.tap('[data-stat="60"]');
      await look('statistics of one ship');
      await go('[data-do="back"]', '[data-do="tour"]');
      await look('main');
      await go('[data-do="tour"]', '[data-do="launch"]');
      await look('new ship');
      await page.locator('[data-write="name"]').fill('ALBATROSS');
      await page.locator('[data-write="name"]').press('Enter');
      await page.tap('[data-perma="true"]');
      await go('[data-do="launch"]', '.money');
      await page.evaluate(() => {
        const H = SAVE.ship();
        H.funds = 1850;
        SAVE.ship(H);
        MENU.draw();
      });
      await look('port');
      await go('[data-do="orders"]', '[data-op]');
      await look('operations');
      await go('[data-op="2"]', '[data-do="sail"]');
      await look('briefing');
      await go('[data-do="crews"]', '[data-learn]');
      await look('crews');
      /* a second ship beside the one at sea, and the row of both */
      await go('[data-do="back"]', '[data-do="sail"]');
      await go('.ships [data-do="commission"]', '[data-do="launch"]');
      await look('second ship');
      await go('[data-do="launch"]', '.money');
      await look('port of the second ship');
      await go('[data-ship="now"]', '[data-do="sail"]');
      expect(errors).toEqual([]);
    });
  });
}

test.describe(() => {
  test.use({ viewport: { width: 794, height: 357 }, deviceScaleFactor: 2 });
  test('a helicopter on the plan shows by its color what it is for, on a small screen as well', async ({ page }) => {
    await open(page, 'view=board&missions=1');
    /* how much of its place on the picture is in the color of those that are to launch */
    const share = event =>
      page.evaluate(event => {
        const S = __t.G.S,
          h = S.ac.find(a => a.state === 'parked' && SIM.heli(a) && !a.helo);
        h.event = event;
        __t.render();
        const p = BOARD.where(S, h),
          [x, y] = BOARD.screen(p.x, p.y),
          cv = document.getElementById('board'),
          k = cv.width / cv.clientWidth,
          r = 14 * k,
          d = cv.getContext('2d').getImageData(x * k - r / 2, y * k - r, r, 2 * r).data;
        let yellow = 0,
          drawn = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 200 && d[i + 1] > 140 && d[i + 1] < 200 && d[i + 2] < 100) yellow++;
          else if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) drawn++;
        }
        return { yellow: yellow / (d.length / 4), white: drawn / (d.length / 4) };
      }, event);
    const to = await share(1),
      no = await share(0);
    expect(to.yellow).toBeGreaterThan(0.2);
    expect(to.yellow).toBeGreaterThan(to.white * 3);
    expect(no.yellow).toBeLessThan(0.02);
  });
});

test.describe(() => {
  test.use({ viewport: { width: 794, height: 357 }, deviceScaleFactor: 2 });
  test('how long a repair takes is read on the whole plan, without enlarging it', async ({ page }) => {
    await open(page, 'view=board');
    const seen = await page.evaluate(() => {
      const S = __t.G.S,
        a = S.ac.find(a => a.state === 'hangar'),
        said = [],
        /* every word that is written, with its color and size */
        g = document.getElementById('board').getContext('2d'),
        write = g.fillText;
      a.down = { kind: 'major', left: 90, what: 'radio failure' };
      g.fillText = function (t, x, y) {
        said.push([t, this.fillStyle, parseFloat(this.font.replace('600 ', ''))]);
        return write.call(this, t, x, y);
      };
      __t.render();
      g.fillText = write;
      return said.filter(q => q[0] === '1:30');
    });
    expect(seen.length).toBeGreaterThan(0);
    for (const [, color, size] of seen) {
      expect(color).toBe('#e8edf2');
      expect(size).toBeGreaterThanOrEqual(9.5);
    }
  });
});

for (const [w, h] of [
  [794, 357],
  [760, 260],
])
  test.describe(`${w} × ${h}`, () => {
    test.use({ viewport: { width: w, height: h } });
    test(`the button that ends the shift is in the bar and covers nothing, ${w} × ${h}`, async ({ page }) => {
      await page.goto('/index.html?noloop&seed=1&view=board&touch&missions=1');
      const seen = await page.evaluate(() => {
        MENU.close();
        const { G } = __t;
        G.card = null;
        G.S.score.points = 12850;
        G.S.score.max = 13550;
        SIM.quiet = () => 'end';
        __t.render();
        const box = q => document.querySelector(q).getBoundingClientRect(),
          b = box('#skip'),
          clear = q => {
            const r = box(q);
            return r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom;
          },
          mid = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        G.map = true;
        __t.render();
        const m = box('#skip');
        return {
          over: ['#score', '#open-map', '#pace', '#dock'].filter(q => !clear(q)),
          bar: b.bottom <= box('#top').bottom + 1,
          tall: b.height,
          pressed: !!mid.closest('#skip'),
          stays: m.top === b.top && m.left === b.left,
        };
      });
      expect(seen).toEqual({ over: [], bar: true, tall: 40, pressed: true, stays: true });
    });
  });

test('a telephone: "Cancel order" stops one under way, "Serve first" is seen to be on, and both say so', async ({
  page,
}) => {
  await page.setViewportSize({ width: 854, height: 384 });
  const { errors, tap } = await open(page, 'view=board&touch&hard=0'),
    /* the middle of a button of the strip, with whatever lies over it */
    press = async what => {
      const b = page.locator(`#hand [data-act="${what}"]`);
      await b.scrollIntoViewIfNeeded();
      const r = await b.boundingBox();
      await tap(r.x + r.width / 2, r.y + r.height / 2);
    };
  /* one that wants fuel */
  const id = await page.evaluate(() => {
    const G = __t.G,
      a = G.S.ac.find(a => a.state === 'parked' && a.at && a.event && !a.helo);
    a.fuel = 1;
    TOUCH.used = true;
    TOUCH.shape();
    G.sel = a.id;
    G.group = [a.id];
    __t.render();
    return a.id;
  });
  await press('first');
  expect(await page.evaluate(id => __t.G.S.ac[id].first, id)).toBe(true);
  await expect(page.locator('#hand [data-act="first"]')).toHaveClass(/go/);
  await expect(page.locator('#flash')).toHaveText(/served first/);
  await press('first');
  expect(await page.evaluate(id => __t.G.S.ac[id].first, id)).toBe(false);
  await expect(page.locator('#flash')).toHaveText(/in turn/);
  /* it rolls to another spot: its order is canceled on the way, with the one after it */
  await page.evaluate(id => {
    const S = __t.G.S,
      free = DECK.places.filter(p => p.kind === 'spot' && SIM.check(S, id, p.id).ok);
    SIM.order(S, id, free[free.length - 1].id);
    SIM.order(S, id, free[0].id, { then: true });
    for (let i = 0; i < 400 && S.ac[id].state !== 'moving'; i++) SIM.tick(S);
    __t.step(12);
    __t.render();
  }, id);
  expect(await page.evaluate(id => __t.G.S.ac[id].state, id)).toBe('moving');
  await press('cancel');
  await expect(page.locator('#flash')).toHaveText(/order canceled/);
  const where = () =>
    page.evaluate(id => {
      const a = __t.G.S.ac[id];
      return [a.state, a.order, a.queue.length, a.x, a.y];
    }, id);
  const at = await where();
  expect(at.slice(0, 3)).toEqual(['parked', null, 0]);
  await page.evaluate(() => __t.step(20));
  expect(await where()).toEqual(at);
  /* (there is nothing left to cancel) */
  await expect(page.locator('#hand [data-act="cancel"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

/* (the user, 2027-01-02) */
test.describe(() => {
  test.use({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2 });
  test('a telephone: where a helicopter lands is chosen, for the one with supplies and for your own', async ({
    page,
  }) => {
    const T = await open(page, 'view=board');
    const [sup, own] = await page.evaluate(() => {
      const S = (__t.G.S = SIM.create({
        seed: 3,
        hard: 2,
        open: true,
        events: [{ open: 5000, close: 5300, end: 5450, back: null }],
        aircraft: [
          { modex: 201, at: 'B2', pilot: true, event: 0 },
          { modex: 610, type: 'mh60s', at: 'H1', pilot: true, event: 0 },
        ],
        missions: [],
        limit: 6000,
        troubles: [{ kind: 'helo', t: 200, place: 'B2', for: 60 }],
      }));
      for (let i = 0; i < 300; i++) SIM.tick(S);
      /* (the player's own, on its way back) */
      Object.assign(S.ac[1], { state: 'hover', at: null, eta: S.t + 140, spread: 1, fuel: 4 });
      __t.G.rev++;
      __t.render();
      return [S.helo.ac, 1];
    });
    const sign = text => page.locator('#trouble li', { hasText: text }),
      fresh = () => page.evaluate(() => __t.render());
    /* by the alarm */
    await sign('choose another').tap();
    await fresh();
    expect((await T.now()).sel).toBe(sup);
    await expect(page.locator('#hand')).toContainText('Tap a spot');
    await T.tap(...(await T.at('S168')));
    await expect(page.locator('[data-hand="send"]')).toHaveClass('ok');
    await T.tap(...(await T.at('S168')));
    expect(await page.evaluate(() => __t.G.S.helo.place)).toBe('S168');
    await expect(sign('Helicopter · Street 3')).toHaveCount(1);
    /* and back, as with any order */
    await page.locator('[data-hand="undo"]').tap();
    expect(await page.evaluate(() => __t.G.S.helo.place)).toBe('B2');
    /* your own: a telephone has no list of those who come back */
    await fresh();
    await sign('610 · Choose spot').tap();
    await fresh();
    expect((await T.now()).sel).toBe(own);
    for (let i = 0; i < 2; i++) await T.tap(...(await T.at('S128')));
    expect(await page.evaluate(() => __t.G.S.ac[1].after)).toBe('S128');
    await expect(sign('610')).toHaveCount(0);
    expect(T.errors).toEqual([]);
  });
});

test('with fingers no text of the lessons or of How to play is built round a key', async ({ page }) => {
  await page.goto('/index.html?noloop&view=board&seed=1');
  await page.waitForFunction(() => window.__t);
  const r = await page.evaluate(() => {
    const leaves = LESSONS.all.map(L => LESSONS.name(L) + L.draw() + LESSONS.says(L).join(' ')),
      steps = [true, false].flatMap(phone => {
        const w = SCHOOL.words(true, true, phone);
        return SCHOOL.LIST.flatMap(L => L.steps.map(s => s.says(w) + (s.note ? s.note(w) : '')));
      });
    return {
      n: leaves.length + steps.length,
      keys: leaves.concat(steps).filter(t => /<kbd|\b[Cc]lick\b|\b[Pp]ress\b(?! ?")/.test(t)),
    };
  });
  expect(r.n).toBeGreaterThan(80);
  expect(r.keys).toEqual([]);
});

test('however many launches there are to choose from, the time of the one shown is seen (the user)', async ({
  page,
}) => {
  for (const [width, height] of [
    [740, 340],
    [915, 412],
    [1180, 760],
  ]) {
    await page.setViewportSize({ width, height });
    const t = await open(page, 'view=board&hard=3&events=4', 4);
    const r = await page.evaluate(() => {
      const G = __t.G,
        S = G.S,
        urgent = () => S.events.filter(e => e.alert && !e.over && S.t <= e.end).length,
        out = [],
        look = () => {
          __t.render();
          const h = document.getElementById('launch-head'),
            box = e => e.getBoundingClientRect(),
            H = box(h),
            T = box(h.querySelector('em')),
            B = [...h.querySelectorAll('button')].map(box);
          out.push({
            n: B.length,
            seen: T.width > 60 && T.left >= H.left && T.right <= H.right + 1,
            apart: B.every(b => b.right <= T.left || b.top >= T.bottom - 1),
            inside: B.every(b => b.left >= H.left - 1 && b.right <= H.right + 1),
            wide: Math.min(...B.map(b => b.width)),
          });
        };
      if (TOUCH.phone) G.drawer = 'launch';
      look();
      for (let i = 0; urgent() < 3 && !S.over && i < 40000; i++) {
        if (i % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
      }
      /* one of the urgent ones, and a launch far off: the longest time */
      for (const tab of [0, 4]) {
        G.tab = tab;
        look();
      }
      return out;
    });
    expect(r[0].n).toBe(4);
    expect(r[1].n).toBeGreaterThan(6);
    for (const q of r) {
      expect(q, `${width}: ${JSON.stringify(q)}`).toMatchObject({ seen: true, apart: true, inside: true });
      expect(q.wide).toBeGreaterThan(38);
    }
    expect(t.errors).toEqual([]);
  }
});
