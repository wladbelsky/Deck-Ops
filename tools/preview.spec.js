// Pictures to look at: the handler plays a shift in the page, and the page is photographed along the way.
const path = require('path');
const { test } = require('@playwright/test');
const out = name => path.resolve(__dirname, '..', 'review', name + '.png');

test('a shift in pictures', async ({ page }) => {
  await page.goto('/index.html?noloop&seed=' + (process.env.SEED || 1));
  await page.screenshot({ path: out('00-card') });
  await page.click('#card-go');
  /* a blocked order, with who is in the way */
  await page.evaluate(() => {
    __t.G.sel = __t.G.S.ac.find(a => a.at === 'K2').id;
    __t.G.hover = { place: 'C1' };
    __t.render();
  });
  await page.screenshot({ path: out('01-blocked') });
  await page.evaluate(() => {
    __t.G.sel = __t.G.hover = null;
  });
  const play = (sec, name) =>
    page
      .evaluate(sec => {
        const S = __t.G.S,
          n = Math.round(sec / SIM.DT);
        for (let i = 0; i < n && !S.over; i++) {
          if (i % 5 === 0) HANDLER.play(S);
          SIM.tick(S);
        }
        __t.G.paused = false;
        __t.render();
      }, sec)
      .then(() => page.screenshot({ path: out(name) }));
  await play(25, '02-moving-off');
  await play(60, '03-first-on-the-catapults');
  await play(90, '04-launching');
  await play(215, '05-first-on-final');
  await play(8, '06-in-the-wires');
  await play(100, '07-recovery');
  await play(120, '08-turnaround');
  await play(150, '09-before-the-second-launch');
  await play(120, '10-second-launch');
  await play(330, '11-recovery-of-the-first-launch');
  await play(900, '12-score');
});

test('several chosen together, an order for after, a tractor', async ({ page }) => {
  await page.goto('/index.html?noloop&seed=' + (process.env.SEED || 1));
  await page.click('#card-go');
  await page.evaluate(() => {
    const S = __t.G.S,
      id = at => S.ac.find(a => a.at === at).id;
    const k1 = id('K1'),
      k3 = id('K3'),
      k4 = id('K4');
    SIM.order(S, k1, 'S221');
    SIM.order(S, k1, 'B4', { then: true });
    __t.step(16);
    SIM.order(S, id('K2'), 'C3');
    __t.step(22);
    __t.G.group = [k3, k4];
    __t.G.sel = k4;
    __t.G.hover = { place: 'C4' };
    __t.render();
  });
  await page.screenshot({ path: out('13-group-after-tractor') });
});

test('a collision in pictures', async ({ page }) => {
  await page.goto('/index.html?noloop&seed=' + (process.env.SEED || 1));
  await page.click('#card-go');
  await page.evaluate(() => {
    const S = __t.G.S,
      id = at => S.ac.find(a => a.at === at).id;
    SIM.order(S, id('K1'), 'S221');
    __t.step(14);
    SIM.order(S, id('K2'), 'C1');
    /* the way that would meet it, as the player sees it before the order */
    __t.G.sel = id('P119');
    __t.G.hover = { place: 'C2' };
    __t.render();
  });
  await page.screenshot({ path: out('20-would-meet') });
  await page.evaluate(() => {
    const S = __t.G.S;
    SIM.order(S, __t.G.sel, 'C2');
    __t.G.sel = __t.G.hover = null;
    __t.G.paused = false;
    __t.step(5);
    __t.render();
  });
  await page.screenshot({ path: out('21-warning') });
  await page.evaluate(() => (__t.step(30), __t.render()));
  await page.screenshot({ path: out('22-collision') });
});

test('what goes wrong, in pictures', async ({ page }) => {
  await page.goto('/index.html?noloop&seed=' + (process.env.SEED || 1) + '&hard=3&events=3');
  await page.screenshot({ path: out('30-card-everything') });
  /* a day of its own: one of everything, at times that suit the pictures */
  await page.evaluate(
    seed => {
      const sc = SCENARIO.day(seed, 2, 0),
        back = sc.aircraft.filter(d => d.eta).sort((a, b) => a.eta - b.eta);
      back[0].tyre = true;
      back[2].hung = true;
      sc.troubles = [
        { kind: 'cat', t: 20, cat: 'C2', for: 200 },
        { kind: 'dud', t: 0, event: 1, nth: 2 },
        { kind: 'lift', t: 30, lift: 'E3', for: 240 },
        { kind: 'fire', t: 560 },
        { kind: 'helo', t: 700, place: 'B6', for: 150 },
        { kind: 'mob', t: 760, for: 100 },
        { kind: 'alert', t: 420, ac: [sc.aircraft.findIndex(d => d.at === 'S98')], n: 1, for: 300 },
      ];
      sc.wx = { night: true, sea: 1, squalls: [{ from: 380, to: 620 }] };
      __t.G.S = SIM.create(sc);
      __t.G.rev++;
    },
    Number(process.env.SEED || 1)
  );
  await page.click('#card-go');
  const play = (sec, name) =>
    page
      .evaluate(sec => {
        const S = __t.G.S,
          n = Math.round(sec / SIM.DT);
        for (let i = 0; i < n && !S.over; i++) {
          if (i % 5 === 0) HANDLER.play(S);
          SIM.tick(S);
        }
        __t.G.paused = false;
        __t.render();
      }, sec)
      .then(() => page.screenshot({ path: out(name) }));
  await play(110, '31-catapult-down-no-start');
  await play(296, '32-burst-tyre');
  await play(34, '33-alert');
  await play(120, '34-hung-weapon-rain');
  for (let i = 0; i < 12; i++) {
    /* (the fire starts when somebody is being fuelled: look for it) */
    await play(10, '35-fire');
    if (await page.evaluate(() => !!__t.G.S.fire)) break;
  }
  await play(12, '35-fire');
  const t = await page.evaluate(() => __t.G.S.t);
  await play(Math.max(5, 640 - t), '36-helicopter-due');
  await play(75, '37-helicopter-down');
  await play(60, '38-man-overboard');
});

test('the handler: a hint, and its score on the end card', async ({ page }) => {
  await page.goto('/index.html?noloop&hard=1&seed=' + (process.env.SEED || 1));
  await page.click('#card-go');
  await page.keyboard.press('q');
  await page.evaluate(() => __t.render());
  await page.screenshot({ path: out('41-hint') });
  await page.keyboard.press('e');
  await page.evaluate(() => {
    const S = __t.G.S;
    for (let i = 0; i < 6000 && !S.over; i++) {
      HANDLER.play(S);
      __t.step(0.5);
    }
    __t.render();
    __t.par();
  });
  await page.screenshot({ path: out('42-end-card-par') });
});

test('the models, in the showroom', async ({ page }) => {
  const shot = async (name, pose, az, el, d, y = 2.2) => {
    await page.evaluate(
      ([pose, az, el, d, y]) => {
        __show.set(pose);
        __show.cam(az, el, d, y);
        __show.frame();
      },
      [pose, az, el, d, y]
    );
    await page.waitForTimeout(300);
    await page.screenshot({ path: out(name) });
  };
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/models.html?gl=webgl2');
  await page.waitForFunction(() => window.__show && __show.S.ready, null, { timeout: 60000 });
  await shot('50-fa18e-parked', 'parked', -40, 12, 24);
  await shot('51-fa18e-spread', 'spread', -150, 14, 26);
  await shot('52-fa18e-side', 'launch', -90, 3, 27, 2.4);
  await shot('53-fa18e-above', 'spread', -90, 88, 32);
  await shot('54-fa18e-front', 'parked', -8, 6, 17);
});
