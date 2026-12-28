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
      back[0].tire = true;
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
  await play(296, '32-burst-tire');
  await play(34, '33-alert');
  await play(120, '34-hung-weapon-rain');
  for (let i = 0; i < 12; i++) {
    /* (the fire starts when somebody is being fueled: look for it) */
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
  /* (some forty pictures, the ship's four seconds each: more than the two minutes a test has) */
  test.setTimeout(8 * 60 * 1000);
  const shot = async (name, pose, az, el, d, y = 2.2, x = null, z = null) => {
    await page.evaluate(
      ([pose, az, el, d, y, x, z]) => {
        __show.set(pose);
        __show.cam(az, el, d, y, x === null ? undefined : x, z === null ? undefined : z);
        __show.frame();
      },
      [pose, az, el, d, y, x, z]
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
  /* the same aircraft made in Blender (assets/models/fa18e.glb), from the same places */
  await page.evaluate(() => __show.show('fa18e_b'));
  await page.waitForFunction(() => __show.S.shown === 'fa18e_b', null, { timeout: 60000 });
  await shot('55-fa18e-blender-parked', 'parked', -40, 12, 24);
  await shot('56-fa18e-blender-spread', 'spread', -150, 14, 26);
  await shot('57-fa18e-blender-side', 'launch', -90, 3, 27, 2.4);
  await shot('58-fa18e-blender-above', 'spread', -90, 88, 32);
  await shot('59-fa18e-blender-front', 'parked', -8, 6, 17);
  /* the other models made in Blender: the helicopter, the tractor, one of the deck's people, the weapons */
  const next = async name => {
    await page.evaluate(n => __show.show(n), name);
    await page.waitForFunction(n => __show.S.shown === n, name, { timeout: 60000 });
  };
  await next('mh60s');
  await shot('60-mh60s-parked', 'parked', -40, 12, 27);
  await shot('61-mh60s-open', 'open', 60, 8, 14, 1.8);
  await shot('62-mh60s-above', 'flight', -90, 88, 34);
  await next('tractor');
  await shot('63-tractor', 'straight', -40, 16, 11, 0.6);
  await shot('64-tractor-bar', 'turn', 140, 22, 9, 0.6);
  await next('crew');
  await shot('65-crew-yellow', 'signal', -30, 8, 6, 0.95);
  await page.evaluate(() => __show.tint('shirt', 'red'));
  await shot('66-crew-red', 'work', -30, 8, 6, 0.95);
  await next('ordnance');
  await shot('67-weapons', 'parked', -40, 22, 13, 0.4);
  /* the helicopter with its blades folded; the two-seat aircraft; sets of stores; words written anew */
  await next('mh60s');
  await shot('68-mh60s-folded', 'folded', -130, 24, 30);
  await next('fa18f');
  await shot('70-fa18f-fighter', 'parked', -40, 12, 24);
  await page.evaluate(() => (__show.arm('strike'), __show.write('number', 112), __show.write('squadron', 'ospreys')));
  await shot('71-fa18f-strike', 'launch', -70, 2, 20, 1.8);
  await page.evaluate(() => __show.arm('tanker'));
  await shot('72-fa18f-tanker', 'spread', -160, -4, 22, 1.6);
  await next('ea18g');
  await shot('73-ea18g-jamming', 'spread', -35, 8, 24);
  await shot('74-ea18g-front', 'launch', -8, 2, 18, 1.8);
  /* the rest of the air wing: the E-2D with its wings out and folded, the F-35C clean and with stores */
  await next('e2d');
  await shot('75-e2d-spread', 'spread', -40, 14, 36, 2.6);
  await shot('76-e2d-folded', 'parked', -140, 20, 30, 2.6);
  await shot('77-e2d-side', 'landing', -90, 3, 30, 2.6);
  await next('f35c');
  await shot('78-f35c-parked', 'parked', -40, 12, 22, 2.0);
  await page.evaluate(() => __show.arm('strike'));
  await shot('79-f35c-strike', 'launch', -150, 14, 24, 2.0);
  /* another livery on the same aircraft: only the paint's picture is changed */
  await next('fa18e_b');
  await page.evaluate(() => __show.skin('cag'));
  await shot('80-fa18e-skin', 'parked', -140, 14, 24);
  await shot('81-fa18e-skin-above', 'spread', -90, 70, 30);
  /* the ship in the sea: the whole of her, her bows, the island, a catapult made ready, an elevator below */
  await next('ship');
  await shot('82-ship', 'ready', -142, 17, 400, 0, 150, 0);
  await shot('83-ship-bows', 'ready', 30, 6, 300, 4, 200, 0);
  await shot('84-ship-above', 'ready', -90, 88, 560, 0, 166, -5);
  await shot('85-ship-island', 'turn', -120, 16, 70, 2, 150, 8);
  await shot('86-ship-catapults', 'launch', -155, 14, 75, 1, 222, 0);
  await shot('87-ship-elevator', 'below', 62, 10, 95, -5, 186, 28);
  await shot('88-ship-landing-area', 'ready', -172, 9, 110, 1, 60, -6);
  /* her paint and what is a picture: the island's rails, the nets at the deck's edge, her side, her wake */
  await shot('89-ship-rails', 'ready', 40, 12, 26, 14, 152, 27);
  await shot('90-ship-nets', 'ready', -100, 30, 9, -0.6, 44, -27);
  await shot('91-ship-side', 'ready', 35, 5, 120, -8, 250, 10);
  await shot('92-ship-wake', 'ready', 175, 8, 160, -10, -40, 0);
});

test('the deck in 3D: the same day, drawn by js/deck3d.js', async ({ page }) => {
  test.setTimeout(5 * 60 * 1000);
  const shot = async (name, az, el, d, x, z) => {
    await page.evaluate(
      ([az, el, d, x, z]) => {
        DECK3D.cam(az, el, d, x, z);
        __t.render();
      },
      [az, el, d, x, z]
    );
    await page.waitForTimeout(300);
    await page.screenshot({ path: out(name) });
  };
  /* the handler plays until `until` says so (at most `limit` s) */
  const play = (until, limit) =>
    page.evaluate(
      ([until, limit]) => {
        const S = __t.G.S,
          done = new Function('S', 'return ' + until),
          end = S.t + limit;
        for (let i = 0; S.t < end && !S.over && !done(S); i++) {
          if (i % 5 === 0) HANDLER.play(S);
          SIM.tick(S);
        }
        __t.G.paused = false;
      },
      [until, limit]
    );
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/index.html?noloop&gl=webgl2&seed=' + (process.env.SEED || 1));
  await page.click('#card-go');
  await page.evaluate(() => __t.view(true));
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 120000 });
  /* (the line that says how the camera is moved fades in three seconds) */
  await page.waitForTimeout(3200);
  /* the whole deck as the day begins; the pack; the teams and the tractors by the island */
  await shot('93-deck3d', -128, 24, 330, 170, 0);
  await shot('94-deck3d-pack', -125, 24, 110, 120, 5);
  await shot('95-deck3d-island', -60, 14, 38, 140, 12);
  /* an aircraft chosen: the places it can be sent to, and the way to the one under the pointer */
  await page.evaluate(() => {
    DECK3D.cam(-125, 40, 150, 110, 0);
    __t.render();
  });
  await page.mouse.click(...(await page.evaluate(() => __t.at3(DECK.nodes.K2.x, DECK.nodes.K2.y))));
  await page.mouse.move(...(await page.evaluate(() => __t.at3(DECK.nodes.F87.x, DECK.nodes.F87.y))));
  await shot('99-deck3d-orders', -125, 40, 150, 110, 0);
  await page.keyboard.press('Escape');
  /* one on a catapult with the deflector up behind it; one a second before the wires; one riding an elevator */
  await play("S.ac.some(a => a.state === 'ready' && a.at === 'C1')", 600);
  await shot('96-deck3d-catapult', 100, 14, 75, 236, 0);
  await play("S.ac.some(a => a.state === 'final' && a.eta - S.t < 1.2)", 900);
  await shot('97-deck3d-landing', -75, 6, 70, 10, 4);
  await play("Object.values(S.lift).some(l => l.phase === 'lower' && l.ac !== null && l.until - S.t < 8)", 900);
  await shot('98-deck3d-day', -128, 24, 330, 170, 0);
  /* the ship has come into the wind since the day began: the sun and the sea's run stand otherwise (her wake
     bends only by the page's own clock, which these pictures do not run) */
  await shot('100-deck3d-wake', -150, 38, 900, 0, 0);
});

test('the deck in 3D: what moves — a launch, a landing, the teams at their work', async ({ page }) => {
  test.setTimeout(5 * 60 * 1000);
  /* a picture of the point (x, z) of the deck — given as the text of an expression of S, the state */
  const shot = async (name, az, el, d, at) => {
    await page.evaluate(
      ([az, el, d, at]) => {
        const p = new Function('S', 'return ' + at)(__t.G.S);
        DECK3D.cam(az, el, d, p[0], p[1]);
        __t.render();
      },
      [az, el, d, at]
    );
    await page.waitForTimeout(300);
    await page.screenshot({ path: out(name) });
  };
  /* the handler plays until `until` says so (at most `limit` s), with nothing drawn … */
  const play = (until, limit) =>
    page.evaluate(
      ([until, limit]) => {
        const S = __t.G.S,
          done = new Function('S', 'return ' + until),
          end = S.t + limit;
        for (let i = 0; S.t < end && !S.over && !done(S); i++) {
          if (i % 5 === 0) HANDLER.play(S);
          SIM.tick(S);
        }
        __t.G.paused = false;
      },
      [until, limit]
    );
  /* … and for `sec` s frame by frame: what flies away is drawn from where it was last seen */
  const roll = sec =>
    page.evaluate(sec => {
      const S = __t.G.S;
      for (let i = 0; i < sec * 10; i++) {
        if (i % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
        if (i % 2) __t.render();
      }
    }, sec);
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/index.html?noloop&gl=webgl2&seed=' + (process.env.SEED || 1));
  await page.click('#card-go');
  await page.evaluate(() => __t.view(true));
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 120000 });
  await page.waitForTimeout(3200);
  /* on the stroke — full power, steam out of the track — and off the bow */
  await play("S.ac.some(a => a.state === 'stroke' && a.at === 'C1')", 600);
  await roll(1.6);
  await shot('101-deck3d-stroke', -65, 9, 70, "[S.ac.find(a => a.state === 'stroke').x - 8, 9]");
  await roll(2.6);
  await shot('102-deck3d-airborne', -25, 6, 150, '[380, 9]');
  /* in the wires: the one its hook took is pulled out behind it */
  await play("S.ac.some(a => a.state === 'final' && a.eta - S.t < 0.5)", 900);
  await roll(2.6);
  await shot('103-deck3d-wire', 175, 16, 75, '[105, -14]');
  /* the purple shirts with their hose and the red ones with their cart, each at a place round the aircraft */
  const busy = k => `S.crew.${k}.some(m => m.ac !== null && S.t > m.until + 3)`;
  await play(busy('fuel') + ' && ' + busy('arm'), 900);
  await roll(1);
  const of = k => `(a => [a.x, a.y])(S.ac[S.crew.${k}.find(m => m.ac !== null && S.t > m.until).ac])`;
  await shot('104-deck3d-fuel', -40, 22, 34, of('fuel'));
  await shot('105-deck3d-weapons', -125, 24, 34, of('arm'));
  /* the deck cut away over the hangar; one that needs a tractor, waiting for it */
  await page.evaluate(() => ((__t.G.below = true), __t.render()));
  await shot('106-deck3d-hangar', 75, 40, 90, '[100, 2]');
  await page.evaluate(() => ((__t.G.below = false), __t.render()));
  await play('S.ac.some(a => SIM.fetching(S, a) > 1.5 && SIM.fetching(S, a) < 3)', 900);
  await roll(1);
  await shot('107-deck3d-tractor', -100, 55, 60, '(a => [a.x, a.y])(S.ac.find(a => a.tug))');
});

test('the deck in 3D at night: the floodlights, a launch, a landing', async ({ page }) => {
  test.setTimeout(5 * 60 * 1000);
  const shot = async (name, az, el, d, x, z) => {
    await page.evaluate(
      ([az, el, d, x, z]) => {
        DECK3D.cam(az, el, d, x, z);
        __t.render();
      },
      [az, el, d, x, z]
    );
    await page.waitForTimeout(300);
    await page.screenshot({ path: out(name) });
  };
  const play = until =>
    page.evaluate(until => {
      const S = __t.G.S,
        done = new Function('S', 'return ' + until),
        end = S.t + 1500;
      for (let i = 0; S.t < end && !S.over && !done(S); i++) {
        if (i % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
      }
      __t.G.paused = false;
    }, until);
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/index.html?noloop&night&gl=webgl2&seed=' + (process.env.SEED || 1));
  await page.click('#card-go');
  await page.evaluate(() => __t.view(true));
  await page.waitForFunction(() => DECK3D.ready, null, { timeout: 120000 });
  await page.waitForTimeout(3200);
  await shot('108-night-ship', -125, 32, 420, 166, 0);
  await play("S.ac.some(a => a.state === 'stroke' && a.at === 'C1' && S.t - a.t0 > 0.8)");
  await shot('109-night-launch', -150, 14, 85, 262, 9);
  await play("S.ac.some(a => a.state === 'final' && a.eta - S.t < 4)");
  await shot('110-night-landing', 8, 10, 190, 60, -20);
  await shot('111-night-pack', -60, 22, 110, 90, 0);
});

test('the deck in 3D in the rain, by day and at night', async ({ page }) => {
  test.setTimeout(5 * 60 * 1000);
  await page.setViewportSize({ width: 1600, height: 900 });
  for (const [when, n] of [
    ['', 112],
    ['&night', 114],
  ]) {
    await page.goto('/index.html?noloop&rain&gl=webgl2&seed=' + (process.env.SEED || 1) + when);
    await page.click('#card-go');
    await page.evaluate(async () => {
      const S = __t.G.S;
      for (let i = 0; S.t < 420 && !S.over; i++) {
        if (i % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
      }
      __t.G.paused = false;
      await __t.view(true);
    });
    await page.waitForTimeout(3200);
    for (const [k, name, az, el, d, x, z] of [
      [0, 'low', 178, 6, 70, 205, 4],
      [1, 'pack', -60, 22, 110, 90, 0],
    ]) {
      await page.evaluate(
        ([az, el, d, x, z]) => {
          DECK3D.cam(az, el, d, x, z);
          __t.render();
        },
        [az, el, d, x, z]
      );
      await page.waitForTimeout(300);
      await page.screenshot({ path: out(`${n + k}-rain-${when ? 'night' : 'day'}-${name}`) });
    }
  }
});

test('the loading screen, the main menu with its pages, a paused shift', async ({ page }) => {
  test.setTimeout(5 * 60 * 1000);
  await page.setViewportSize({ width: 1600, height: 900 });
  const snap = name => page.screenshot({ path: out(name) });
  await page.goto('/index.html?noloop&seed=1&gl=webgl2');
  await page.evaluate(() => (LOADING.show(), LOADING.step(5, 8, 'the aircraft')));
  await page.waitForTimeout(1200);
  await snap('116-loading');
  await page.evaluate(() => (LOADING.hide(true), __t.view(true)));
  /* the shift behind the menu, run by hand to a shot of this kind and `sec` s into it */
  const reel = (kind, sec) =>
    page.evaluate(
      ([kind, sec]) => {
        const skip = () => {},
          show = (S, V) => DECK3D.draw(S, V);
        for (let i = 0; i < 20000 && !(REEL.shot && REEL.shot.kind === kind && !REEL.shot.old); i++)
          REEL.frame(0.1, false, skip);
        REEL.shot.old = true;
        for (let i = 0; i < sec * 10; i++) REEL.frame(0.1, true, show);
      },
      [kind, sec]
    );
  await page.evaluate(() => (MENU.close(), __t.menu('main')));
  await reel('launch', 5);
  await snap('117-menu');
  await reel('landing', 9);
  await page.evaluate(() => MENU.open('new'));
  await snap('118-menu-new');
  await page.evaluate(() => (MENU.close(), __t.menu('main'), MENU.open('settings')));
  await snap('119-menu-settings');
  await page.evaluate(() => (MENU.close(), __t.menu('main'), MENU.open('rules')));
  const leaves = await page.evaluate(() => LESSONS.all.length);
  for (let i = 0; i < leaves; i++) {
    await page.waitForTimeout(2200);
    await page.locator('#menu .side').screenshot({ path: out('12' + i + '-rules') });
    if (i < leaves - 1) await page.click('[data-leaf="1"]');
  }
  await page.evaluate(() => (MENU.close(), __t.menu('new')));
  await page.click('#card-go');
  await page.evaluate(() => (__t.step(30), __t.menu('pause')));
  await snap('130-menu-pause');
});

test('the panels of a shift with everything wrong at once, on three screens and in 3D', async ({ page }) => {
  test.setTimeout(5 * 60 * 1000);
  const worst = pick =>
    page.evaluate(pick => {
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
      if (air[1]) air[1].emerg = true;
      if (air[2]) air[2].after = 'F87';
      S.wx = { night: false, sea: 1, squalls: [{ from: 900, to: 1200 }] };
      const a =
        pick === 'air' ? air[0] : pick === 'down' ? on[2] : S.ac.find(a => a.event === 2 && SIM.onDeck(a) && !a.down);
      if (pick) {
        G.sel = a.id;
        G.group = [a.id];
      }
      G.rev++;
      __t.render();
    }, pick);
  for (const [n, w, h, pick] of [
    [140, 1280, 720, 'down'],
    [141, 1600, 900, 'work'],
    [142, 1920, 1080, ''],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/index.html?noloop&hard=3&seed=1');
    await page.click('#card-go');
    await worst(pick);
    await page.screenshot({ path: out(`${n}-panels-${w}`) });
  }
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/index.html?noloop&hard=3&seed=1&gl=webgl2');
  await page.click('#card-go');
  await worst('air');
  await page.evaluate(() => __t.view(true));
  await page.waitForTimeout(3300);
  await page.evaluate(() => __t.render());
  await page.screenshot({ path: out('143-panels-3d') });
  /* nearer: the signs over the aircraft; with one chosen that wants fuel, the places where it gets it are filled */
  await page.evaluate(() => {
    const G = __t.G,
      a = G.S.ac.find(a => a.event === 2 && SIM.onDeck(a) && !a.down && !a.burn);
    G.sel = a.id;
    G.group = [a.id];
    G.S.fire = null;
    for (const o of G.S.ac) o.burn = false;
    G.rev++;
    DECK3D.cam(-118, 27, 150, 190, 8);
    __t.render();
  });
  await page.waitForTimeout(3200);
  await page.screenshot({ path: out('144-signs-3d') });
});

/* missions (stage 9.1): the launch by missions, the map, the end card; then an attack on the ship */
const missions = async (page, query, t) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/index.html?noloop&' + query);
  await page.click('#card-go');
  await page.evaluate(t => {
    const S = __t.G.S;
    for (let i = 0; S.t < t && !S.over; i++) {
      if (i % 5 === 0) HANDLER.play(S);
      SIM.tick(S);
    }
    __t.G.rev++;
  }, t);
};
test('missions: the launch list, the map, the end card', async ({ page }) => {
  await missions(page, 'seed=2&hard=3', 40);
  await page.evaluate(() => {
    const S = __t.G.S,
      a = S.ac.find(a => !a.event && !a.down && SIM.onDeck(a) && a.at);
    __t.G.sel = a.id;
    __t.G.group = [a.id];
    __t.render();
  });
  await page.screenshot({ path: out('150-missions') });
  await missions(page, 'seed=4&hard=3&events=3', 640);
  await page.keyboard.press('m');
  await page.evaluate(() => __t.render());
  await page.screenshot({ path: out('151-map') });
  await missions(page, 'seed=4&hard=3', 99999);
  await page.evaluate(() => __t.render());
  await page.screenshot({ path: out('152-missions-end') });
});
for (const [name, night, cam, s] of [
  ['153-raid-guns', 0, [55, 12, 260, 150, -20], -2.6],
  ['154-raid-missile', 0, [130, 8, 330, 230, -60], -8.2],
  ['155-raid-hit', 0, [160, 14, 200, 190, -30], 5.4],
  ['156-raid-night', 1, [150, 16, 330, 170, -40], -1.2],
])
  test(`an attack on the ship: ${name}`, async ({ page }) => {
    test.setTimeout(3 * 60 * 1000);
    await missions(page, 'seed=2&hard=3&gl=webgl2', 300);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.evaluate(night => {
      const S = __t.G.S;
      S.wx.night = !!night;
      S.wx.squalls = [];
      S.missions.calls.length = 0;
      MISSION.raid(S, S.t + 16, 4);
      /* two stopped, two that hit, whatever chance said */
      const R = (window.R0 = S.raid);
      R.side = -1;
      R.shots.forEach((s, i) => {
        s.sam = i % 2 === 0;
        s.hit = i > 1;
        s.t = s.hit ? s.at : s.at - (s.sam ? 1250 : 420) / 270;
      });
      R.shots.sort((a, b) => a.t - b.t);
    }, night);
    await page.evaluate(() => __t.view(true));
    await page.waitForFunction(() => DECK3D.ready, null, { timeout: 120000 });
    await page.evaluate(
      ([c, s]) => {
        const S = __t.G.S,
          e = R0.t + s;
        __t.G.paused = false;
        document.querySelectorAll('#side, #trouble, #radio').forEach(x => (x.style.visibility = 'hidden'));
        DECK3D.cam(...c);
        while (S.t < e - 0.01) {
          SIM.tick(S);
          if (S.t > e - 1.8) __t.render();
        }
        __t.render();
      },
      [cam, s]
    );
    await page.screenshot({ path: out(name), timeout: 60000 });
  });

/* the other types (stage 9.2): the wing on deck, an E-2D on a catapult, a helicopter that starts its rotor */
for (const [name, query, until, type] of [
  ['157-types-deck', 'seed=3&hard=2', 'S.t > 20', ''],
  ['158-types-e2d', 'seed=3&hard=2', "S.ac.some(a => a.type === 'e2d' && a.state === 'ready' && a.spread)", 'e2d'],
  ['159-types-helicopter', 'seed=3&hard=1', "S.ac.some(a => SIM.heli(a) && a.state === 'spool')", 'mh60s'],
])
  test(`the air wing: ${name}`, async ({ page }) => {
    test.setTimeout(3 * 60 * 1000);
    await missions(page, query + '&gl=webgl2', 1);
    await page.evaluate(
      ([until, type]) => {
        const S = __t.G.S,
          done = new Function('S', 'return ' + until);
        S.wx = { night: false, sea: 0, squalls: [] };
        for (let i = 0; !S.over && !done(S); i++) {
          if (i % 5 === 0) HANDLER.play(S);
          SIM.tick(S);
        }
        __t.G.paused = false;
        const a = type && S.ac.find(a => a.type === type && ['ready', 'spool'].includes(a.state));
        window.CAM = a ? [-60, 18, 46, a.x, a.y] : [-125, 26, 150, 140, 5];
      },
      [until, type]
    );
    await page.evaluate(() => __t.view(true));
    await page.waitForFunction(() => DECK3D.ready, null, { timeout: 120000 });
    await page.waitForTimeout(3200);
    await page.evaluate(() => {
      DECK3D.cam(...window.CAM);
      __t.render();
    });
    await page.screenshot({ path: out(name), timeout: 60000 });
  });

/* a deployment (stage 9.3): the operations, a briefing, the end of a shift, the way home, the last page */
test('a deployment in pictures', async ({ page }) => {
  test.setTimeout(2 * 60 * 1000);
  await page.setViewportSize({ width: 1600, height: 900 });
  const shot = async name => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: out(name) });
  };
  const play = t =>
    page.evaluate(t => {
      const S = __t.G.S;
      for (let i = 0; S.t < t && !S.over; i++) {
        if (i % 5 === 0) HANDLER.play(S);
        SIM.tick(S);
      }
    }, t);
  await page.goto('/index.html?view=board&seed=5');
  await page.click('[data-do="tour"]');
  await shot('167-new-ship');
  await page.click('[data-do="launch"]');
  await shot('160-port');
  await page.click('[data-do="orders"]');
  await page.click('[data-level="2"]');
  await shot('161-operations');
  await page.click('[data-op="1"]');
  await page.click('[data-do="sail"]');
  await page.waitForTimeout(600);
  await play(1e5);
  await shot('162-deployment-shift-over');
  await page.click('#card-tour');
  await shot('163-briefing');
  /* (the others are not played: their points are given) */
  await page.evaluate(() => {
    const C = SAVE.tour();
    while (C.state === 'running') {
      const S = SIM.create(CAMPAIGN.shift(C));
      Object.assign(S.score, { points: 600 + 100 * (C.at % 4), max: 1000 });
      CAMPAIGN.close(C, S);
    }
    SAVE.tour(C);
  });
  await page.goto('/index.html?view=board&seed=5');
  await page.click('[data-do="tour"]');
  await shot('164-the-way-home');
  await page.click('[data-do="sail"]');
  await page.waitForTimeout(600);
  await play(1200);
  await shot('165-coming-aboard');
  await play(1e5);
  await page.waitForTimeout(300);
  await page.click('#card-tour');
  await shot('166-deployment-over');
});
