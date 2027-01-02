'use strict';
/* The first time something happens in a usual shift, or a page of the menu is opened, a line or two say what it is and what to
   do about it; never again after that (`deckops.firsts`: the ids that were told), and not at all with `PREFS.now.tips` off.
   `LIST` = [{ id, when(S), says(touch) }]; `update(G)` every frame shows one at a time (`#first`), not over what has stopped the
   game; `page(name)` → the line for a page of the menu, or ''. */
const FIRSTS = (() => {
  const KEY = 'deckops.firsts',
    /* s it stays unless it is put away */
    STAYS = 25,
    onDeck = (S, f) => S.ac.some(a => SIM.onDeck(a) && f(a));
  const LIST = [
    {
      id: 'tight',
      when: S => !!DECK.of(S).handler.tight && S.t > 3,
      says: () =>
        'This deck is small. The path to the spots at the stern crosses the landing area, so move aircraft there between landings.',
    },
    {
      id: 'sub',
      when: S => !!S.missions && S.missions.list.some(m => m.state === 'planned' && m.kind === 'sub'),
      says: () =>
        'Send a helicopter to hunt the submarine. Arm it with torpedoes first. If the submarine gets away, it fires at the ship.',
    },
    {
      id: 'dark',
      when: S =>
        !!S.missions &&
        S.missions.list.some(m => m.state === 'planned' && m.ev === S.plan.n && MISSION.dark(S, m.kind)),
      says: () => 'At night and in rain, targets are hard to find. The A-6A has the radar for it.',
    },
    {
      id: 'urgent',
      when: S => !!S.missions && S.missions.list.some(m => m.state === 'planned' && S.events[m.ev - 1].alert),
      says: touch =>
        `An urgent mission has a launch of its own. To change who flies it, select an aircraft${TOUCH.phone ? ', open the launches and tap the mission' : touch ? ' and tap the mission in the launch list' : ' and click the mission in the launch list'}.`,
    },
    {
      id: 'spare',
      when: S => !!S.named,
      says: () =>
        'A free aircraft was made the spare. On a catapult, it replaces an aircraft that is not ready. You can choose another spare.',
    },
    {
      id: 'hung',
      when: S => onDeck(S, a => a.hung > 0 && a.state === 'parked'),
      says: () =>
        'Hung weapon: it did not release. Park the aircraft at the deck edge, and the weapons crew makes it safe.',
    },
    {
      id: 'tire',
      when: S => S.ac.some(a => a.dead && a.state === 'trapped'),
      says: () => 'Burst tire: the aircraft cannot taxi. Give it a spot, and a tug takes it there.',
    },
    {
      id: 'cat',
      when: S => Object.keys(S.catDown).length > 0,
      says: () => 'A catapult is out of order. Send its aircraft to another one or wait until it works again.',
    },
    {
      id: 'lift',
      when: S => Object.values(S.lift).some(L => L.down),
      says: () => 'An elevator is out of order. Use another one.',
    },
    {
      id: 'major',
      when: S => onDeck(S, a => a.down && a.down.kind === 'major' && !a.burn && a.state === 'parked'),
      says: () => 'Heavy damage can only be repaired in the hangar. Select the aircraft and send it there.',
    },
    {
      id: 'ice',
      when: S => S.ac.some(a => SIM.iced(a)),
      says: () =>
        `Aircraft on deck are icing up. The catapult crew sprays the ice off, so the launch takes longer. In the hangar the ice melts.`,
    },
    {
      id: 'bolter',
      when: S => S.score.bolters > 0,
      says: () => 'Bolter: the hook missed the wires. The aircraft goes around and tries again. It is just bad luck.',
    },
    {
      id: 'helo',
      when: S => !!S.helo && S.helo.told && S.helo.state === 'due',
      says: () =>
        'A helicopter brings supplies. Keep its spot clear, or select the helicopter and choose another. If it cannot land, the supplies are lost.',
    },
    {
      id: 'rotor',
      when: S => S.ac.some(a => a.state === 'hover' && !a.after),
      says: () =>
        'A helicopter is coming back. Select it and choose where it lands. If you do not, it takes a free spot by itself.',
    },
    {
      id: 'room',
      when: S => !!S.ship && S.ship.fox && S.ship.room < 120,
      says: () =>
        'Sea room is running out. The ship has to turn away from the wind soon, and only helicopters can fly until it turns back.',
    },
  ];
  const PAGES = {
    port: 'Deployments earn funds. Spend them here on repairs, aircraft, upgrades and escorts.',
    crews: 'Trained crews work faster. They can also do up to two jobs on their own, so you give fewer orders.',
    /* (a part of the page of the single shift: js/menu.js) */
    daily:
      'One shift a day, the same for everybody. Play it as often as you like: the row of days shows your first try.',
  };
  const told = () => (Array.isArray(SAVE.read(KEY)) ? SAVE.read(KEY) : []),
    tell = id => SAVE.write(KEY, [...told(), id]);
  let known = null,
    now = null,
    looked = 0,
    open = '';
  function update(G) {
    const el = document.getElementById('first'),
      s = performance.now() / 1000,
      quiet = G.card || G.why || G.school || G.S.over || G.S.warn.length || !PREFS.now.tips;
    if (now && s > now.till) now = null;
    if (!now && !quiet && s - looked > 0.5) {
      looked = s;
      known = known || new Set(told());
      const next = LIST.find(q => !known.has(q.id) && q.when(G.S));
      if (next) {
        known.add(next.id);
        tell(next.id);
        now = { q: next, till: s + STAYS };
        UI.set(
          el,
          `${ICON('hint')}<p>${next.says(TOUCH.used)}</p><button data-first title="Tips can be turned off in Settings">Got it</button>`
        );
      }
    }
    const on = !!now && !quiet;
    if (el.hidden === on) el.hidden = !on;
  }
  /* (a page is drawn again with every click on it: the line stays until another page is opened) */
  function page(name) {
    if (open !== name) {
      open = '';
      if (PAGES[name] && PREFS.now.tips && !told().includes(name)) {
        tell(name);
        open = name;
      }
    }
    return open === name && PAGES[name] ? `<p class="first-time">${ICON('hint')}${PAGES[name]}</p>` : '';
  }
  return { LIST, PAGES, update, page, close: () => (now = null) };
})();
