// Pictures to look at: the tests' bot plays a shift in the page, and the page is photographed along the way.
const path = require('path');
const { test } = require('@playwright/test');
const out = name => path.resolve(__dirname, '..', 'review', name + '.png');

test('a shift in pictures', async ({ page }) => {
  await page.goto('/index.html?noloop&seed=' + (process.env.SEED || 1));
  await page.addScriptTag({ content: 'const module = {};' });
  await page.addScriptTag({ path: path.resolve(__dirname, '..', 'tests', 'support', 'bot.js') });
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
          if (i % 5 === 0) module.exports({ SIM, DECK }, S);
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
