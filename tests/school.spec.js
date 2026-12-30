const { test, expect } = require('@playwright/test');
const load = require('./support/pure.js');
const { SIM, SCHOOL, SAVE, MISSION, HOME } = load({ fast: true });

const LONG = 1800;
/* A pupil who does only what is pointed at, a second after it is: every lesson can be played to its end so */
function pupil(i, slip) {
  const L = SCHOOL.LIST[i],
    R = SCHOOL.run(i),
    seen = [];
  let S = SIM.create(L.deal()),
    sel = 0,
    back = '';
  const next = () => {
    SCHOOL.enter(R, S);
    if (!R.over) back = SAVE.pack(S);
  };
  next();
  for (let t = 0; t < LONG * 2 && !R.over; t++) {
    const m = SCHOOL.points(R, S, { sel, speed: 1, touch: false, queue: false }),
      a = S.ac.find(x => x.modex === sel);
    if (t % 2 === 0 && !(slip && slip(R, S))) {
      if (m.ac) sel = m.ac;
      else if (m.to && a) {
        SIM.order(S, a.id, m.to, m.then ? { then: true } : undefined);
        sel = 0;
      } else if (m.ui === 'hold') {
        SIM.hold(S, a.id);
        sel = 0;
      } else if (m.ui === 'wind') SIM.steer(S, true);
      else if (m.ui === 'delta') SIM.marshal(S, !S.marshal);
      else if (m.ui === 'first') SIM.prefer(S, a.id);
      else if (m.ui === 'below') SIM.order(S, a.id, 'HANGAR');
      else if (m.ui === 'strike') MISSION.assign(S, a.id, 1);
      else if (m.ui === 'spare') SIM.spare(S, a.id);
    }
    for (let k = 0; k < 5; k++) SIM.tick(S);
    const r = SCHOOL.check(R, S, { sel, speed: 1 });
    if (r === 'fail') {
      seen.push(`${R.n}: ${R.fail}`);
      if (seen.length > 3) break;
      S = SAVE.unpack(back);
      R.fail = '';
      R.crashes = S.score.crunches;
      sel = 0;
      slip = null;
    } else if (r) next();
  }
  return { over: R.over, n: R.n, seen, t: S.t, S };
}

test('every lesson can be played by doing what it points at, with no collision', () => {
  /* (the achievement asks for all there are) */
  expect(HOME.DEEDS.school.of).toBe(SCHOOL.LIST.length);
  SCHOOL.LIST.forEach((L, i) => {
    const r = pupil(i);
    expect([L.id, r.over, r.n, r.seen]).toEqual([L.id, true, L.steps.length, []]);
    expect(r.S.score.crunches).toBe(0);
    /* (short: a few minutes of the deck's time) */
    expect(r.t).toBeLessThan(L.id === 'cycle' ? 1500 : 720);
  });
});

test('a lesson: a mistake is said, and its step can be tried again from where it began', () => {
  /* nobody stops 102: the two collide, and it is taken back */
  const r = pupil(0, R => R.n === 4);
  expect(r.seen).toEqual(['4: The aircraft collided.']);
  expect(r.over).toBe(true);
  /* the last two are never sent: the window closes */
  const w = pupil(0, R => R.n === 10);
  expect(w.seen).toEqual(['10: The launch window has closed.']);
  expect(w.over).toBe(true);
});

test('the lessons speak of the mouse or of fingers, shortly', () => {
  for (const L of SCHOOL.LIST)
    for (const s of L.steps) {
      const mouse = SCHOOL.words(false, false),
        hand = SCHOOL.words(true, true),
        all = w => s.says(w) + ' ' + (s.note ? s.note(w) : '');
      expect(all(hand)).not.toMatch(/<kbd>|[Cc]lick/);
      expect(all(mouse)).not.toMatch(/\b[Tt]ap\b/);
      expect(all(hand)).not.toMatch(/—|–/);
      expect(
        all(hand)
          .replace(/<[^>]+>/g, '')
          .split(/\s+/).length
      ).toBeLessThan(36);
    }
});

/* ---- on the page ---- */
const open = async (page, q) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/index.html?noloop&seed=3&' + q);
  return errors;
};
const step = page => page.evaluate(() => __t.G.school.n);
/* so many seconds of the deck's time, looked at twice a second as the page does */
const play = (page, sec, until) =>
  page.evaluate(
    ([sec, until]) => {
      const R = __t.G.school,
        n = R.n;
      for (let i = 0; i < sec * 2 && (until ? R.n === n && !R.fail : true); i++) {
        __t.step(0.5);
        COACH.update(__t.G);
      }
      __t.render();
      return [R.n, R.fail];
    },
    [sec, until]
  );
const clickAt = async (page, what) => {
  const [x, y] = await page.evaluate(w => {
    const { G } = __t;
    return typeof w === 'number'
      ? __t.ac(G.S.ac.find(a => a.modex === w).id)
      : __t.at(DECK.nodes[w].x, DECK.nodes[w].y);
  }, what);
  await page.mouse.move(x, y);
  await page.mouse.click(x, y);
  /* (the panel first, then the ring round its button) */
  await page.evaluate(() => (__t.render(), __t.render()));
};

test('the first lesson on the page: by the mouse and the keys, a collision taken back, nothing of it kept', async ({
  page,
}) => {
  const errors = await open(page, 'view=board');
  /* a shift that was left stays what it was */
  const kept = await page.evaluate(() => {
    MENU.close();
    __t.G.card = null;
    __t.step(30);
    __t.keep();
    __t.menu('main');
    return localStorage.getItem('deckops.shift');
  });
  await page.locator('#menu [data-do="school"]').click();
  await expect(page.locator('#menu .school button')).toHaveCount(await page.evaluate(() => SCHOOL.LIST.length));
  await page.locator('#menu [data-lesson="0"]').click();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#coach')).toContainText('Click aircraft 201');
  await expect(page.locator('#score')).toBeHidden();
  await clickAt(page, 201);
  expect(await step(page)).toBe(1);
  await clickAt(page, 'S200');
  expect(await step(page)).toBe(2);
  await expect(page.locator('#coach-ring')).toBeVisible();
  await page.locator('#speeds [data-speed="4"]').click();
  expect((await play(page, 120, true))[0]).toBe(3);
  expect((await play(page, 60, true))[0]).toBe(4);
  expect(await page.evaluate(() => __t.G.paused)).toBe(true);
  /* nobody stops them: they collide, and the step begins again where it began */
  const t = await page.evaluate(() => __t.G.S.t);
  expect(await play(page, 30, true)).toEqual([4, 'The aircraft collided.']);
  await expect(page.locator('#why')).toBeHidden();
  await page.locator('#coach [data-coach="retry"]').click();
  await page.evaluate(() => __t.render());
  expect(await page.evaluate(() => [__t.G.S.t, __t.G.S.score.crunches, __t.G.paused])).toEqual([t, 0, true]);
  await clickAt(page, 102);
  /* what is pointed at is the button for it */
  const ring = await page.locator('#coach-ring').boundingBox(),
    stop = await page.locator('#info [data-act="hold"]').boundingBox();
  expect(Math.abs(ring.x + ring.width / 2 - stop.x - stop.width / 2)).toBeLessThan(3);
  await page.keyboard.press('h');
  await page.evaluate(() => __t.render());
  expect(await step(page)).toBe(5);
  await page.evaluate(() => (__t.G.sel = null));
  expect((await play(page, 40, false))[0]).toBe(5);
  await clickAt(page, 102);
  await page.keyboard.press('h');
  await page.evaluate(() => __t.render());
  expect((await play(page, 20, true))[0]).toBe(6);
  await page.keyboard.press('w');
  await page.evaluate(() => __t.render());
  expect(await step(page)).toBe(7);
  /* out through the menu: nothing is kept of it, and the shift that was left still is */
  await page.evaluate(() => (__t.G.sel = null));
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu [data-do="restart"]')).toContainText('Restart lesson');
  await page.locator('#menu [data-do="leave"]').click();
  expect(await page.evaluate(() => localStorage.getItem('deckops.shift'))).toBe(kept);
  await page.locator('#menu [data-do="continue"]').click();
  await page.evaluate(() => __t.render());
  await expect(page.locator('#coach')).toBeHidden();
  await expect(page.locator('#score')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a step that is taken again does not bring back a wrong order: only what the lesson asked for goes on', async ({
  page,
}) => {
  const errors = await open(page, 'view=board');
  await page.evaluate(() => {
    __t.lesson(0);
    const G = __t.G,
      by = n => G.S.ac.find(a => a.modex === n);
    /* played as told up to the wind, a step that begins with nobody under way */
    const points = () => SCHOOL.points(G.school, G.S, { sel: G.sel === null ? 0 : G.S.ac[G.sel].modex, speed: 1 });
    for (let i = 0; i < 900 && G.school.n < 9; i++) {
      const m = points();
      if (m.ac) G.sel = by(m.ac).id;
      else if (m.to && G.sel !== null) {
        SIM.order(G.S, G.sel, m.to);
        G.sel = null;
      } else if (m.ui === 'hold') {
        SIM.hold(G.S, G.sel);
        G.sel = null;
      } else if (m.ui === 'wind') SIM.steer(G.S, true);
      G.paused = false;
      __t.step(0.5);
      COACH.update(G);
    }
    return G.school.n;
  });
  /* 201 and 202 are on their way to the catapult, as told. A wrong order of the player's from before the step: */
  const again = () =>
    page.evaluate(() => {
      const G = __t.G;
      G.S.score.crunches++;
      COACH.update(G);
      __t.render();
      const said = G.school.fail;
      document.querySelector('#coach [data-coach="retry"]').click();
      return [
        said,
        G.school.n,
        G.S.ac.filter(a => a.state === 'moving' || a.order || a.queue.length).map(a => a.modex),
      ];
    });
  await page.evaluate(() => {
    const G = __t.G;
    /* (the ninth step begins anew with it) */
    G.school.n = 8;
    SIM.order(G.S, G.S.ac.find(a => a.modex === 203).id, 'K1');
    for (let i = 0; i < 10; i++) SIM.tick(G.S);
    COACH.update(G);
  });
  expect(await page.evaluate(() => __t.G.school.n)).toBe(9);
  const first = await again();
  expect(first.slice(0, 2)).toEqual(['The aircraft collided.', 9]);
  expect(first[2]).not.toContain(203);
  expect(first[2].every(n => [201, 202, 102].includes(n))).toBe(true);
  /* the same step fails once more: nobody at all goes by itself */
  expect((await again())[2]).toEqual([]);
  expect(errors).toEqual([]);
});

test('a lesson that is played to its end is ticked in the menu', async ({ page }) => {
  const errors = await open(page, 'view=board');
  await page.evaluate(() => {
    __t.lesson(0);
    __t.G.school.n = SCHOOL.LIST[0].steps.length - 1;
    for (const a of __t.G.S.ac) if (a.event) a.state = 'airborne';
    __t.render();
    __t.render();
  });
  await expect(page.locator('#coach')).toContainText('Lesson complete');
  await page.locator('#coach [data-coach="leave"]').click();
  await expect(page.locator('#menu .school .ok')).toHaveCount(1);
  expect(errors).toEqual([]);
});

/* (with the page's own frames: behind the main menu they draw nothing of the shift, and the panel once stayed there) */
test('a lesson that is left leaves nothing on the main menu', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/index.html?seed=3&view=board');
  await page.waitForFunction(() => window.__t && !document.getElementById('menu').hidden);
  for (const how of ['complete', 'paused']) {
    await page.evaluate(done => {
      __t.lesson(0);
      if (!done) return;
      __t.G.school.n = SCHOOL.LIST[0].steps.length - 1;
      for (const a of __t.G.S.ac) if (a.event) a.state = 'airborne';
    }, how === 'complete');
    await expect(page.locator('#coach')).toBeVisible();
    if (how === 'complete') await page.locator('#coach [data-coach="leave"]').click();
    else {
      await page.locator('#open-menu').click();
      await page.locator('#menu [data-do="leave"]').click();
    }
    await expect(page.locator('body')).toHaveClass(/menu/);
    await expect(page.locator('#coach')).toBeHidden();
    await expect(page.locator('#coach-ring')).toBeHidden();
    expect(await page.evaluate(() => [__t.G.school, document.body.dataset.school])).toEqual([null, '']);
  }
  expect(errors).toEqual([]);
});

test('all lessons done: an achievement of the ship, also of one made later, and an emblem', async ({ page }) => {
  const errors = await open(page, 'view=board');
  const got = await page.evaluate(() => {
    const end = i => {
      __t.lesson(i);
      __t.G.school.n = SCHOOL.LIST[i].steps.length;
      __t.G.school.n--;
      const s = SCHOOL.LIST[i].steps[__t.G.school.n],
        was = s.done;
      s.done = () => true;
      __t.render();
      s.done = was;
      return document.getElementById('coach').textContent.includes('Achievement');
    };
    SAVE.ship(HOME.create());
    const said = SCHOOL.LIST.map((_, i) => end(i)),
      H = HOME.mend(SAVE.ship());
    return [said, H.deeds.school, HOME.open(H, 'emblem', 'boss', 'fa18e'), end(5)];
  });
  expect(got).toEqual([[false, false, false, false, false, true], true, true, false]);
  /* there was no ship yet: the first one has it */
  await page.evaluate(() => localStorage.removeItem('deckops.ship'));
  await page.evaluate(() => __t.menu('commission'));
  await page.locator('#card-go').click();
  expect(await page.evaluate(() => HOME.mend(SAVE.ship()).deeds.school)).toBe(true);
  expect(errors).toEqual([]);
});

test('the last lesson points at nothing until the player is stuck', async ({ page }) => {
  await open(page, 'view=board');
  const seen = await page.evaluate(() => {
    __t.lesson(5);
    const { G } = __t,
      ring = () => (__t.render(), __t.render(), document.getElementById('coach-ring').hidden),
      out = [ring()];
    G.paused = false;
    for (let t = 0; t < 20; t++) (__t.step(1), COACH.update(G));
    out.push(ring());
    for (let t = 0; t < 14; t++) (__t.step(1), COACH.update(G));
    out.push(ring(), document.getElementById('coach').textContent.includes('Need a hand?'));
    /* it does what it is shown: the help goes */
    SIM.steer(G.S, true);
    out.push(ring());
    return out;
  });
  expect(seen).toEqual([true, true, false, true, true]);
});

/* ---- the first time ---- */
test.describe('somebody new', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('the first lesson is offered once', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/index.html?view=board');
    await expect(page.locator('#menu')).toContainText('Welcome');
    await page.locator('#menu [data-do="home"]').click();
    await expect(page.locator('#menu [data-do="tour"]')).toBeVisible();
    await page.goto('/index.html?view=board');
    await expect(page.locator('#menu [data-do="tour"]')).toBeVisible();
    await page.evaluate(() => localStorage.clear());
    await page.goto('/index.html?view=board');
    await page.locator('#menu [data-do="hello"]').click();
    await expect(page.locator('#coach')).toContainText('201');
    expect(errors).toEqual([]);
  });
});

test('what happens for the first time is explained once, and not over an alarm; it can be turned off', async ({
  page,
}) => {
  const errors = await open(page, 'view=board&firsts');
  const first = page.locator('#first');
  await page.evaluate(() => {
    MENU.close();
    __t.G.card = null;
    __t.render();
  });
  await expect(first).toBeHidden();
  const wait = () => page.waitForTimeout(600).then(() => page.evaluate(() => __t.render()));
  await page.evaluate(() => (__t.G.S.catDown.C1 = __t.G.S.t + 500));
  await wait();
  await expect(first).toContainText('A catapult is out of order');
  await page.evaluate(() => {
    __t.G.why = [{ head: 'FIRE', text: 'x', ac: null }];
    COACH.update(__t.G);
    FIRSTS.update(__t.G);
  });
  await expect(first).toBeHidden();
  await page.evaluate(() => ((__t.G.why = null), __t.render()));
  await first.locator('button').click();
  await wait();
  await expect(first).toBeHidden();
  /* another thing: off, then on */
  await page.evaluate(() => (PREFS.set('tips', false), (__t.G.S.score.bolters = 1)));
  await wait();
  await expect(first).toBeHidden();
  await page.evaluate(() => PREFS.set('tips', true));
  await wait();
  await expect(first).toContainText('Bolter');
  /* a page of the menu: under its title, until another is opened */
  await page.evaluate(() => (SAVE.ship(HOME.create()), __t.menu('port')));
  await expect(page.locator('.first-time')).toContainText('funds');
  await page.evaluate(() => MENU.draw());
  await expect(page.locator('.first-time')).toHaveCount(1);
  await page.evaluate(() => (__t.menu('settings'), __t.menu('port')));
  await expect(page.locator('.first-time')).toHaveCount(0);
  expect(errors).toEqual([]);
});

/* every line can come up, reads shortly and carries no dash */
test('the tips are short, and each one comes up for what it is about', async ({ page }) => {
  await open(page, 'view=board');
  const all = await page.evaluate(() => [
    FIRSTS.LIST.map(q => [q.id, q.when(__t.G.S)]).filter(q => q[1]),
    [...FIRSTS.LIST.flatMap(q => [q.says(true), q.says(false)]), ...Object.values(FIRSTS.PAGES)],
  ]);
  expect(all[0]).toEqual([]);
  for (const t of all[1]) {
    expect(t).not.toMatch(/—|–|undefined/);
    expect(t.split(' ').length, t).toBeLessThan(32);
  }
  /* a day with everything: which of them come */
  const met = await page.evaluate(() => {
    const seen = new Set();
    for (const seed of [3, 5, 8]) {
      const sc = SCENARIO.tasks(SCENARIO.day(seed, 3, 3));
      if (seed === 5) sc.wx = { night: false, sea: 0, snow: true, squalls: [{ from: 0, to: 2000 }] };
      const S = SIM.create(sc);
      for (let i = 0; !S.over; i++) {
        if (i % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
        if (i % 10 === 0) for (const q of FIRSTS.LIST) if (!seen.has(q.id) && q.when(S)) seen.add(q.id);
      }
    }
    return [...seen].sort();
  });
  expect(met.length).toBeGreaterThan(6);
  console.log(met.join(' '));
});

/* The same pupil on the page: what is to be pressed is pressed where the ring is, and nowhere else */
for (const [name, q, width, height] of [
  ['a mouse', 'view=board', 1280, 720],
  ['a telephone', 'view=board&touch', 794, 357],
])
  test.describe(name, () => {
    test.use({ viewport: { width, height }, hasTouch: name !== 'a mouse' });
    test(`every lesson on the page with ${name}: the ring is round what has to be pressed`, async ({ page }) => {
      const errors = await open(page, q);
      const seen = await page.evaluate(async touch => {
        const out = [];
        for (let i = 0; i < SCHOOL.LIST.length; i++) {
          __t.lesson(i);
          TOUCH.used = touch;
          const { G } = __t,
            pressed = new Set();
          for (let k = 0; k < 1500; k++) {
            const R = G.school;
            if (R.over || R.fail) break;
            const a = G.sel === null ? null : G.S.ac[G.sel],
              u = { sel: a ? a.modex : 0, speed: G.speed, touch, queue: G.queue },
              s = SCHOOL.step(R),
              m = SCHOOL.points(R, G.S, u),
              who = m.ac && G.S.ac.find(x => x.modex === m.ac);
            if (m.ui || (who && who.state === 'inbound' && G.sel !== who.id)) {
              __t.render();
              __t.render();
              const r = document.getElementById('coach-ring');
              if (r.hidden) return `${i}/${R.n}: nothing is ringed for ${m.ui || m.ac}`;
              const c = r.getBoundingClientRect(),
                b = document
                  .elementsFromPoint(c.left + c.width / 2, c.top + c.height / 2)
                  .map(e => e.closest('button, [data-id], [data-mission]'))
                  .find(Boolean);
              if (!b) return `${i}/${R.n}: nothing to press in the ring`;
              b.click();
              pressed.add(m.ui || 'line');
              G.drawer = b.dataset.drawer || '';
            } else if (m.ac && G.sel !== who.id) Object.assign(G, { sel: who.id, group: [who.id] });
            else if (m.to && a) {
              SIM.order(G.S, a.id, m.to, m.then ? { then: true } : undefined);
              Object.assign(G, { sel: null, group: [], queue: false });
            } else __t.step(1);
            G.rev++;
            COACH.update(G);
          }
          out.push([G.school.n === SCHOOL.LIST[i].steps.length, G.school.fail, [...pressed].join(' ')]);
        }
        return out;
      }, name !== 'a mouse');
      expect(seen).toEqual([
        [true, '', 'speed hold wind'],
        [true, '', 'line delta'],
        [true, '', name === 'a mouse' ? 'first below' : 'queue first below'],
        [true, '', 'line delta'],
        [true, '', 'strike spare'],
        [true, '', 'wind below'],
      ]);
      expect(errors).toEqual([]);
    });
  });

for (const [width, height] of [
  [794, 357],
  [760, 260],
])
  test.describe(`a telephone, ${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: true });
    test('the lesson lies on nothing one has to touch', async ({ page }) => {
      const errors = await open(page, 'view=board&touch');
      const bad = await page.evaluate(() => {
        const out = [],
          box = el => el.getBoundingClientRect(),
          over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        TOUCH.used = true;
        SCHOOL.LIST.forEach((L, i) => {
          __t.lesson(i);
          const R = __t.G.school;
          for (let n = 0; n <= L.steps.length; n++) {
            R.n = n;
            R.over = n === L.steps.length;
            __t.G.sel = R.over ? null : 0;
            __t.G.group = R.over ? [] : [0];
            /* (only its look is asked for: the step must not be over at once) */
            const check = SCHOOL.check;
            SCHOOL.check = () => '';
            __t.render();
            SCHOOL.check = check;
            const c = box(document.getElementById('coach')),
              where = `${L.id} ${n}`;
            if (c.bottom > innerHeight - 2) out.push(where + ' is cut');
            for (const id of ['hand', 'dock', 'top'])
              if (!document.getElementById(id).hidden && over(c, box(document.getElementById(id))))
                out.push(`${where} on ${id}`);
            const [x, y] = __t.at(333, -20);
            if (!R.over && x > c.left && y < c.bottom) out.push(where + ' on the deck');
            for (const p of document.querySelectorAll('#coach p, #coach small, #coach button, #coach footer'))
              if (p.scrollWidth > p.clientWidth + 1) out.push(where + ' runs out');
          }
        });
        return out;
      });
      expect(bad).toEqual([]);
      expect(errors).toEqual([]);
    });
  });
