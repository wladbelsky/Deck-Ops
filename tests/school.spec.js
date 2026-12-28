const { test, expect } = require('@playwright/test');
const load = require('./support/pure.js');
const { SIM, SCHOOL, SAVE } = load({ fast: true });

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
    const s = SCHOOL.step(R),
      m = (s.mark && s.mark(S, { sel, speed: 1 })) || {},
      a = S.ac.find(x => x.modex === sel);
    if (t % 2 === 0 && !(slip && slip(R, S))) {
      if (m.ac) sel = m.ac;
      else if (m.to && a) {
        SIM.order(S, a.id, m.to);
        sel = 0;
      } else if (m.ui === 'hold') {
        SIM.hold(S, a.id);
        sel = 0;
      } else if (m.ui === 'wind') SIM.steer(S, true);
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
  SCHOOL.LIST.forEach((L, i) => {
    const r = pupil(i);
    expect([L.id, r.over, r.n, r.seen]).toEqual([L.id, true, L.steps.length, []]);
    expect(r.S.score.crunches).toBe(0);
    /* (short: a few minutes of the deck's time) */
    expect(r.t).toBeLessThan(600);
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
            if (x > c.left && y < c.bottom) out.push(where + ' on the deck');
            for (const p of document.querySelectorAll('#coach p, #coach small, #coach button'))
              if (p.scrollWidth > p.clientWidth + 1) out.push(where + ' runs out');
          }
        });
        return out;
      });
      expect(bad).toEqual([]);
      expect(errors).toEqual([]);
    });
  });
