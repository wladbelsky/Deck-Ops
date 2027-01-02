// The voices (js/voice.js): their files, what of the radio's log is spoken and by whom, and that one speaks at a time
const fs = require('fs'),
  path = require('path');
const { test, expect } = require('@playwright/test');
const DIR = path.resolve(__dirname, '../assets/voices');

const open = async (page, query) => {
  await page.goto('/index.html?noloop&seed=1&view=board&' + (query || ''));
  await page.waitForFunction(() => window.__t);
};
/* the first touch, a shift that runs, and frames for the voices alone; `say(text)` writes a line into the radio's log */
const begin = async page => {
  await page.mouse.click(5, 5);
  await page.evaluate(() => {
    Object.assign(__t.G, { card: null, paused: false, speed: 1 });
    window.menu = false;
    window.say = text => __t.G.S.log.push({ t: __t.G.S.t, text, tone: '' });
    const frame = () => {
      VOICE.frame(__t.G, window.menu);
      setTimeout(frame, 16);
    };
    frame();
  });
  /* all nine are there */
  await page.waitForFunction(() => SOUND.ctx && SOUND.ctx.state === 'running');
  await page.evaluate(() => say('Sea room is available again'));
  await page.waitForFunction(() => VOICE.spoken.length === 1, null, { timeout: 15000 });
};
const said = page => page.evaluate(() => VOICE.spoken.map(s => s.who + ' ' + s.key + (s.n ? ' ' + s.n : '')));

test('every speaker has a file, a source, and each digit for each place in a number', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => ({ all: VOICES, ways: VOICE.WAYS, lines: VOICE.LINES.map(l => l.slice(1)) })),
    about = fs.readFileSync(path.join(DIR, 'SOURCES.md'), 'utf8'),
    files = fs.readdirSync(DIR).filter(f => f.endsWith('.mp3'));
  expect(files.map(f => f.slice(0, -4)).sort()).toEqual(Object.keys(r.all).sort());
  for (const f of files) expect(about).toContain('`' + f + '`');
  expect(files.reduce((s, f) => s + fs.statSync(path.join(DIR, f)).size, 0) / 1e6, 'MB').toBeLessThan(3);
  for (const who in r.ways)
    if (Object.keys(r.ways[who]).some(k => k.endsWith('#')))
      for (let d = 0; d < 10; d++)
        for (const place of [0, 1, 2]) expect(r.all[who], who).toHaveProperty(`d${d}${place}`);
  /* whatever may be said has been recorded */
  for (const [who, key] of r.lines)
    for (const w of who === 'pilot' ? ['young', 'woman', 'veteran'] : [who])
      for (const k of /^(cat|lift)/.test(key) ? [1, 2, 3, 4].map(n => key + n) : [key])
        expect(Object.keys(r.ways[w]), w).toContain(k);
});

test('a piece lies in its file where the list says', async ({ page }) => {
  await open(page);
  const bad = await page.evaluate(async () => {
    const out = [];
    for (const who in VOICES) {
      const b = await (await fetch(`assets/voices/${who}.mp3`)).arrayBuffer(),
        buf = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(b),
        x = buf.getChannelData(0),
        loud = (a, b) => {
          let s = 0;
          for (let i = Math.floor(a * 16000); i < b * 16000; i++) s += x[i] * x[i];
          return Math.sqrt(s / ((b - a) * 16000));
        };
      for (const name in VOICES[who]) {
        const [at, long] = VOICES[who][name];
        /* something is heard in it, and nothing in the silence before the next one */
        if (at + long > buf.duration) out.push(who + ' ' + name + ' is not there');
        else if (loud(at, at + long) < (name === 'bed' ? 0.001 : 0.03)) out.push(who + ' ' + name + ' is silent');
        else if (at + long + 0.1 < buf.duration && loud(at + long + 0.04, at + long + 0.08) > 0.006)
          out.push(who + ' ' + name + ' runs on');
      }
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('who says what of the log', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const of = text => {
      const m = VOICE.of(__t.G.S, { text });
      return m && [m.who, m.key, m.n, m.rank].join(' ');
    };
    return [
      '207 landed',
      '207 launched from catapult 2 (late)',
      '620 took off',
      'Landings on hold',
      'The ship is turning into the wind',
      '207 is refueling from tanker 210, lands at 9:10',
      '207 is low on fuel and has to land at 7:30',
      '208 is low on fuel and has to land at 7:30',
      '206 is low on fuel and has to land at 7:30',
      '206 is low on fuel: diverted ashore',
      '302 waved off: landing area blocked by 104, 105',
      'EMERGENCY FUEL: 302 lands at 7:30, fuel for one attempt',
      'MISSILES INBOUND: the ship is under attack',
      'MISSILE INBOUND: the ship is under attack',
      'Catapult 3 is out of order until 9:10',
      'Elevator 4 is working again',
      'Strike partly successful: no SEAD in time',
      'SEAD failed: not launched',
      'COMBAT RESCUE: launch 620 within 7:00 to pick up the pilot',
      'COMBAT RESCUE: launch 620 within 7:00 to pick up the crew',
      '204 is in the hangar',
      'Missile shot down',
    ].map(of);
  });
  expect(r).toEqual([
    /* (nothing that is plain to see, or that the player has asked for) */
    null,
    'young airborne# 207 1',
    'veteran airborne# 620 1',
    null,
    null,
    null,
    'young low# 207 2',
    'woman low# 208 2',
    'veteran low# 206 2',
    'marshal divert# 206 2',
    'paddles foul 0 2',
    'marshal emergency# 302 3',
    'combat missiles 0 3',
    'combat missile 0 3',
    'deck cat3 0 2',
    'deck liftok4 0 2',
    'combat strikepart 0 2',
    'combat seadbad 0 2',
    'combat rescue 0 3',
    'combat urgent 0 3',
    null,
    null,
  ]);
});

test('every kind of mission is told by its own name when it is over, on every ship', async ({ page }) => {
  await open(page);
  const mute = await page.evaluate(() => {
    const out = [];
    for (const id of DECK.list) {
      DECK.use(id);
      for (const kind in MISSION.KINDS) {
        const quiet = ['csar', 'aew', 'escort', 'tanker'].includes(kind);
        for (const how of quiet ? ['failed'] : ['successful', 'partly successful', 'failed']) {
          const text = `${MISSION.called(kind)} ${how}: a fuel depot`,
            m = VOICE.of(__t.G.S, { text });
          if (!m || m.who !== 'combat' || !VOICE.WAYS.combat[m.key]) out.push(text);
        }
      }
    }
    return out;
  });
  expect(mute).toEqual([]);
});

test('whatever stops the clock in whole days is spoken', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  const r = await page.evaluate(() => {
    const mute = new Set();
    let alarms = 0;
    for (const era of ['now', '60'])
      for (const seed of [3, 7]) {
        const S = SIM.create(SCENARIO.tasks(SCENARIO.day(seed, 3, 3, era)));
        for (let k = 0, was = 0, n = 0; !S.over && k < 40000; k++) {
          SIM.tick(S);
          if (k % 5 === 0) HANDLER.play(S);
          if (S.alarm > was) {
            const l = S.log.filter(l => l.tone === 'bad').slice(was - S.alarm);
            for (const q of l) {
              n = VOICE.of(S, q);
              alarms++;
              if (!n || n.rank < 3 || !VOICE.WAYS[n.who][n.key]) mute.add(q.text);
            }
          }
          was = S.alarm;
        }
      }
    return { alarms, mute: [...mute] };
  });
  expect(r.alarms).toBeGreaterThan(8);
  expect(r.mute).toEqual([]);
});

test('what nobody has asked for is told: the bridge that turns by itself, an aircraft that goes to the tanker by itself', async ({
  page,
}) => {
  await open(page);
  const r = await page.evaluate(() => {
    const S = __t.G.S,
      tell = (...all) => {
        for (const text of all) S.log.push({ t: S.t, text, tone: '' });
        const m = VOICE.of(S, S.log[S.log.length - 1]);
        return m && m.key;
      },
      turn = 'The ship is turning into the wind';
    const out = [tell(turn)];
    S.help = { bridge: true };
    S.ship.mine = false;
    out.push(tell(turn));
    S.ship.mine = true;
    out.push(tell(turn));
    out.push(tell('207 waved off: no wind over the deck', '207 is refueling from tanker 210, lands at 9:10'));
    return out;
  });
  expect(r).toEqual([null, 'into', null, 'tank#']);
});

test('the first of a group that comes in is told by the controller, the others by their pilots or the signal officer', async ({
  page,
}) => {
  test.setTimeout(90000);
  await open(page, 'sound=1');
  await begin(page);
  await page.evaluate(() => {
    /* three that come in a minute apart, and the clock ten times as fast as the voices need */
    const S = __t.G.S,
      some = S.ac.filter(a => TYPES[a.type].jet && a.state !== 'hangar').slice(0, 3);
    S.ac.forEach(a => ['inbound', 'final'].includes(a.state) && (a.state = 'airborne'));
    some.forEach((a, i) => Object.assign(a, { state: 'inbound', eta: S.t + 45 + 60 * i, passes: 0, fuel: 8 }));
    window.three = some.map(a => a.modex);
  });
  for (let i = 0; i < 3; i++) {
    await page.evaluate(i => (__t.G.S.t += i ? 60 : 10), i);
    await page.waitForFunction(
      i => VOICE.spoken.filter(s => /^(first|final)#$/.test(s.key)).length === i + 1 && !VOICE.on,
      i,
      { timeout: 15000 }
    );
  }
  const r = await page.evaluate(() => ({
    said: VOICE.spoken.filter(s => /^(first|final)#$/.test(s.key)).map(s => [s.who, s.key, s.n]),
    three,
  }));
  expect(r.said.map(s => s[2])).toEqual(r.three);
  expect(r.said[0].slice(0, 2)).toEqual(['marshal', 'first#']);
  for (const s of r.said.slice(1)) expect(s[1]).toBe('final#');
});

test('a number is put together of digits, one speaks at a time, and what stops the clock breaks in', async ({
  page,
}) => {
  await open(page, 'sound=1');
  await begin(page);
  /* (the first has the word; of two that wait the one that matters more goes first) */
  await page.evaluate(() => {
    say('415: weapon made safe');
    say('302 burst a tire on landing. A tug can move it in 0:40');
  });
  await page.waitForFunction(() => VOICE.spoken.length >= 2, null, { timeout: 15000 });
  expect((await said(page)).slice(0, 2)).toEqual(['bridge room', 'deck tire# 302']);
  const two = await page.evaluate(() => VOICE.spoken);
  expect(two[1].says.slice(0, 3)).toEqual(['d30', 'd01', 'd22']);
  expect(two[1].says[3]).toMatch(/^tire_\d$/);
  expect(two[1].t).toBeGreaterThan(two[0].end);
  await page.evaluate(() => say('FIRE ON DECK: 104 at Street 2. Move nearby aircraft away'));
  await page.waitForFunction(() => VOICE.spoken.some(s => s.key === 'fire'), null, { timeout: 5000 });
  const three = await page.evaluate(() => VOICE.spoken.find(s => s.key === 'fire').t);
  expect(three).toBeLessThan(two[1].end);
});

test('faster than 2x no take-offs and landings, with the clock stopped only alarms, in the menu and at no volume nothing', async ({
  page,
}) => {
  await open(page, 'sound=1');
  await begin(page);
  const quiet = () => page.waitForFunction(() => !VOICE.on, null, { timeout: 10000 });
  await quiet();
  const tell = async (how, text) => {
    await page.evaluate(
      ([how, text]) => {
        Object.assign(__t.G, { paused: false, speed: 1 }, how);
        say(text);
      },
      [how, text]
    );
    await page.waitForTimeout(700);
    return (await said(page)).length;
  };
  expect(await tell({ speed: 8 }, '207 launched from catapult 2')).toBe(1);
  expect(await tell({ speed: 8 }, 'Sea room is available again')).toBe(1);
  expect(await tell({ speed: 8 }, 'Catapult 3 is out of order until 9:10')).toBe(2);
  expect((await said(page))[1]).toBe('deck cat3');
  await quiet();
  expect(await tell({ paused: true }, '303 burst a tire on landing. A tug can move it in 0:40')).toBe(2);
  await page.evaluate(() => say('MAN OVERBOARD: only helicopters can fly until 9:10'));
  await page.waitForFunction(() => VOICE.spoken.length === 3, null, { timeout: 5000 });
  expect((await said(page))[2]).toBe('bridge overboard');
  await page.evaluate(() => (window.menu = true));
  await quiet();
  expect(await tell({}, 'FIRE ON DECK: 104 at Street 2. Move nearby aircraft away')).toBe(3);
  await page.evaluate(() => (window.menu = false));
  await page.evaluate(() => PREFS.set('voices', 0));
  expect(await tell({}, 'FIRE ON DECK: 105 at Street 3. Move nearby aircraft away')).toBe(3);
  /* (what was missed is not made up for) */
  await page.evaluate(() => PREFS.set('voices', 0.7));
  await page.waitForTimeout(1500);
  expect((await said(page)).length).toBe(3);
});

test('Settings has a slider for the voices, which says something as it is let go', async ({ page }) => {
  await open(page, 'sound=1');
  await page.mouse.click(5, 5);
  await page.evaluate(() => __t.menu('settings'));
  const s = page.locator('[data-loud="voices"]');
  await expect(s).toBeVisible();
  await s.fill('40');
  expect(await page.evaluate(() => PREFS.now.voices)).toBeCloseTo(0.4, 2);
  await page.waitForFunction(() => VOICE.spoken.length === 1, null, { timeout: 10000 });
});
