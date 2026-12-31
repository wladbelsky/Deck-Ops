'use strict';
/* The deployment's pages in the menu (js/menu.js shows them): the three operations to choose from, the briefing before
   every shift — what it is for, the way so far, the wing, the next shift —, and how it ended. Only words and
   drawings, from C (js/campaign.js); each returns html. */
const VOYAGE = (() => {
  const W = 300,
    H = 92;
  /* what an operation looks like: the sign of what it is about */
  const SIGN = {
    landing: 'cover',
    rescuers: 'medevac',
    convoy: 'antiship',
    nofly: 'patrol',
    blind: 'sead',
    fleet: 'flagship',
    truce: 'escort',
    pirates: 'boats',
    crew: 'rescue',
    retreat: 'cas',
    blockade: 'antiship',
    hunt: 'sub',
  };
  /* the signs of the crews, and of what they do by themselves */
  const CREW = { fuel: 'fuel', arm: 'arm', fix: 'fix', tug: 'tug', cat: 'cat', land: 'down' },
    JOB = { strike: 'hangar', park: 'park', bring: 'up', bridge: 'wind', launch: 'cat', hold: 'go' };
  /* … of the ship's parts */
  const PART = { guns: 'escort', dam: 'fix', radar: 'aew', cats: 'cat', lift: 'lift', hangar: 'hangar' };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const f1 = v => v.toFixed(1);
  const mark = (name, x, y, s, cls) =>
    `<path class="${cls || ''}" transform="translate(${f1(x)} ${f1(y)}) scale(${s})" d="${ICON.path(name)}"/>`;
  /* the way of the ship: a point for every shift, and home at the end of it */
  function track(C) {
    const o = { rs: (C.op.seed | 0) + 5 },
      n = C.shifts.length,
      pts = [],
      port = [14, H - 15];
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / (n + 0.4);
      pts.push([port[0] + 268 * u, port[1] - 34 * Math.sin(u * 2.5) - 10 * u + 9 * (chance(o) - 0.5)]);
    }
    /* the coast they work off: ragged, across the top */
    let land = `M0 0H${W}V${f1(16 + 8 * chance(o))}`;
    for (let i = 24; i >= 0; i--)
      land += `L${f1((W * i) / 24)} ${f1(13 + 8 * chance(o) + 6 * Math.sin(i * 0.6 + C.op.seed))}`;
    const way = (list, cls) => `<path class="${cls}" d="M${list.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')}"/>`,
      done = C.at,
      last = pts[n - 1];
    return (
      `<svg class="track" viewBox="0 0 ${W} ${H}"><path class="land" d="${land}Z"/>` +
      `<text class="place" x="${W / 2}" y="6.5">${cap(OPERATION.where(C.op))}</text>` +
      way([port, ...pts], 'way') +
      (done ? way([port, ...pts.slice(0, Math.min(n, done + (C.state === 'running' ? 1 : 0)))], 'way been') : '') +
      `<path class="way home ${C.state === 'transit' || C.state === 'won' ? 'been' : ''}" d="M${f1(last[0])} ${f1(last[1])}C${f1(last[0])} ${H - 4} 110 ${H + 6} ${port[0]} ${port[1]}"/>` +
      mark('anchor', port[0], port[1], 0.55, 'port') +
      C.shifts
        .map((s, i) => {
          const [x, y] = pts[i],
            r = s.result,
            f = r ? r.points / Math.max(1, r.max) : 0,
            cls = r ? (f > 0.8 ? 'ok' : f > 0.55 ? 'warn' : 'bad') : i === C.at && C.state === 'running' ? 'now' : '';
          return (
            `<g class="stop ${cls}"><title>Shift ${i + 1}: ${r ? Math.round(100 * f) + '% of the points' : s.n + (s.n > 1 ? ' launches' : ' launch')}${s.special ? ', special task' : ''}</title>` +
            (s.special ? mark('star', x, y, 0.62, 'star') : `<circle cx="${f1(x)}" cy="${f1(y)}" r="3.4"/>`) +
            `<text x="${f1(x)}" y="${f1(y + 10.5)}">${i + 1}</text></g>`
          );
        })
        .join('') +
      '</svg>'
    );
  }
  const bar = (name, v, tip) =>
    `<div class="ready ${v > 60 ? 'ok' : v > 30 ? 'warn' : 'bad'}" title="${tip}"><label>${name}</label><u><s style="width:${v}%"></s></u><b>${v}%</b></div>`;
  const scales = C =>
    '<div class="scales">' +
    bar(
      'Ship condition',
      C.hull,
      `Hits, fires and collisions lower it. At 0% the ship ${C.perma ? 'sinks, for good' : 'is out of action'}`
    ) +
    bar(
      'Command confidence',
      C.trust,
      'Failed missions and losses lower it, good shifts win it back. At 0% the ship is called home'
    ) +
    '</div>';
  const perma = H =>
    H.perma
      ? '<small class="perma" title="At 0% condition the ship sinks for good">' + ICON('skull') + 'Permadeath</small>'
      : '';
  const wing = C => {
    const s = CAMPAIGN.strength(C);
    return (
      `<div class="wing"><label>Air wing</label><span>${ICON('jet')}${s.fit} ready</span>` +
      (s.hurt ? `<span class="warn">${ICON('fix')}${s.hurt} damaged</span>` : '') +
      (s.lost ? `<span class="bad">${ICON('cancel')}${s.lost} lost</span>` : '') +
      '</div>'
    );
  };

  /* a ship from above: her deck, catapults, elevators and island */
  function hull(era) {
    const was = DECK.era.id;
    DECK.use(era);
    const o = DECK.outline,
      I = DECK.island,
      box = (q, c) =>
        `<rect class="${c}" x="${f1(q.x0)}" y="${f1(q.y0)}" width="${f1(q.x1 - q.x0)}" height="${f1(q.y1 - q.y0)}"/>`;
    let d = '';
    for (let i = 0; i < o.length; i += 2) d += (i ? 'L' : 'M') + f1(o[i]) + ' ' + f1(o[i + 1]);
    const out =
      `<svg class="hull" viewBox="-4 -46 342 92" aria-hidden="true"><path class="edge" d="${d}Z"/>` +
      `<path class="area" d="M${f1(DECK.LA.x0 + 4)} ${f1(DECK.LA.y(DECK.LA.x0 + 4))}L${f1(DECK.LA.x1 - 6)} ${f1(DECK.LA.y(DECK.LA.x1 - 6))}"/>` +
      Object.values(DECK.lifts)
        .map(l => box(l, 'lift'))
        .join('') +
      Object.values(DECK.cats)
        .map(c => `<path class="cat" d="M${f1(c.x)} ${f1(c.y)}L${f1(c.ex)} ${f1(c.ey)}"/>`)
        .join('') +
      box(I, 'isle') +
      '</svg>';
    DECK.use(was);
    return out;
  }
  /* what opens a thing, and how far it is */
  const locked = (H, k) => {
    const d = HOME.DEEDS[k];
    return `Unlocks when you ${d.name[0].toLowerCase() + d.name.slice(1)}${d.of ? ` (${Math.min(d.far(H), d.of)} of ${d.of})` : ''}`;
  };
  /* the special liveries of a squadron: which one, on whom */
  function pictures(H, what, peek) {
    const L = H.look.sq[what],
      wing = H.wing.filter(w => w.type === what).sort((a, b) => b.sorties - a.sorties || a.modex - b.modex),
      no = HOME.leads(H, H.wing)[what],
      heli = TYPES[what].heli,
      list = Object.entries(HOME.colors('special')).filter(([, c]) => !(heli && c.wing)),
      now = HOME.colors('special')[L.special],
      /* (one that is not open yet was asked about) */
      shut = peek && !HOME.open(H, 'special', peek, what) ? HOME.colors('special')[peek] : null,
      low = t => t[0].toLowerCase() + t.slice(1),
      star = w => '★'.repeat(CAMPAIGN.stars(w.sorties));
    return (
      '<h2>Colors</h2>' +
      `<div class="tabs"><button data-part="ship">Ship</button>` +
      HOME.squads(H.era)
        .map(t => `<button data-part="${t}" class="${t === what ? 'on' : ''}">${TYPES[t].name}</button>`)
        .join('') +
      '</div>' +
      `<h3 class="bar">Special livery<button class="learn" data-fancy="false">Squadron colors</button></h3>` +
      (shut
        ? `<p class="aim what"><b>${shut.name}</b>: ${low(shut.says)}. ${locked(H, shut.deed)}</p>`
        : L.special === 'none'
          ? `<p class="aim what">Worn by one aircraft, or by the whole squadron. Achievements unlock them</p>`
          : `<p class="aim what"><b>${now.name}</b>: ${low(now.says)}</p>`) +
      '<div class="liveries">' +
      list
        .map(([id, c]) => {
          const can = HOME.open(H, 'special', id, what);
          return (
            `<button ${can ? `data-dye="special" data-color="${id}"` : `data-peek="${id}"`} class="${L.special === id ? 'on' : ''}${can ? '' : ' shut'}${peek === id ? ' peek' : ''}" title="${c.says || 'Squadron colors'}${can ? '' : '. ' + locked(H, c.deed)}">` +
            (id === 'none' ? '<i></i>' : `<img src="${SPECIAL.url(id, what, PAINT.FIN[what])}" alt="">`) +
            `<b>${can ? '' : ICON('lock')}${c.name}</b></button>`
          );
        })
        .join('') +
      '</div>' +
      (L.special === 'none'
        ? ''
        : `<div class="dye"><label>Worn by</label><div class="tabs who"><button data-all="false" class="${L.all ? '' : 'on'}">Lead aircraft</button><button data-all="true" class="${L.all ? 'on' : ''}">Whole squadron</button></div></div>` +
          (L.all || !wing.length
            ? ''
            : `<div class="dye"><label>Lead</label><div class="tabs who"><button data-lead="0" class="${L.lead ? '' : 'on'}" title="The aircraft that has flown the most">Most sorties</button>` +
              wing
                .slice(0, 12)
                .map(
                  w =>
                    `<button data-lead="${w.modex}" class="${L.lead === w.modex ? 'on' : w.modex === no ? 'is' : ''}" title="${w.sorties} ${plural(w.sorties, 'sortie')}">${w.modex}${star(w) ? ` <u>${star(w)}</u>` : ''}</button>`
                )
                .join('') +
              '</div></div>'))
    );
  }
  return {
    SIGN,
    skull: () => ICON('skull'),
    track,
    /* The player's ships, for the top of their pages. all: [{ era, H, far }], at: the kind of the one in hand */
    ships: (all, at) =>
      !all.some(q => q.H)
        ? ''
        : '<div class="tabs ships">' +
          all
            .filter(q => q.H)
            .map(
              q =>
                `<button data-ship="${q.era}" class="${q.era === at ? 'on' : ''}"><b>${q.H.name}</b>${q.far || (q.H.sunk ? 'lost' : 'in port')}</button>`
            )
            .join('') +
          `<button data-do="commission" class="more">${ICON('plus')}New ship</button></div>`,
    /* the port: what there is, and what can be had for money (H: js/home.js) */
    port(H, news) {
      const F = n => `${ICON('funds')}${n}`,
        buy = (what, id, n, no) =>
          `<button class="buy" data-port="${what}" data-id="${id}"${n > H.funds || no ? ' disabled' : ''}${no ? ` title="${no}"` : ''}>${F(n)}</button>`,
        full = HOME.room(H) < 1 ? 'No room aboard' : '',
        crowd = HOME.crowd(H),
        few = HOME.jets(H.wing) <= HOME.least(H),
        fix = HOME.mending(H),
        E = DECK.ship(H.era),
        /* (the radar aircraft and the tanker have signs of their own) */
        sign = t => (E.wing.extra.find(x => x.type === t && x.kind) || {}).kind || (TYPES[t].heli ? 'helo' : 'jet');
      return (
        `<h2>${H.name}${perma(H)}<small class="money">${F(H.funds)}</small></h2>` +
        (news && news.length
          ? `<ul class="news">${news.map(n => `<li class="${n.tone}">${n.text}</li>`).join('')}</ul>`
          : '') +
        `<div class="state">${bar('Ship condition', H.hull, H.perma ? 'Repair the ship before it sails: at 0% it sinks for good' : 'Repair the ship before it sails: at 0% a deployment is lost')}` +
        (fix
          ? `<button class="buy wide" data-port="repair" data-id=""${H.funds < 2 ? ' disabled' : ''}>Repair ${F(Math.min(fix, H.funds))}</button>`
          : '') +
        `<button class="learn" data-do="looks">${E.three.paint ? 'Colors' : 'Ship'}</button>` +
        `<button class="learn next ${H.xp ? 'some' : ''}" data-do="crews">Crews${H.xp ? `<b>${H.xp}</b>` : ''}</button></div>` +
        (crowd
          ? `<p class="crowd">${ICON('warn')}${H.wing.length} aircraft crowd the deck. ${HOME.step(H, 'hangar') ? 'Upgrade the hangar or sell ' + crowd : 'Sell ' + crowd}</p>`
          : '') +
        `<div class="crews"><div><h3>Air wing<small>${H.wing.length} of ${HOME.room(H) + H.wing.length}</small></h3>` +
        Object.entries(E.port.price)
          .map(([t, n]) => {
            const have = H.wing.filter(w => w.type === t).length,
              T = TYPES[t];
            return (
              `<div class="crew"><i>${ICON(sign(t))}</i><div><b>${T.name}</b><span>${E.port.jobs[t]}</span></div><strong>${have}</strong>` +
              `<button class="sell" data-port="sell" data-id="${t}" title="Sell one for ${Math.round(n / 2)}"${!have || (T.jet && few) ? ' disabled' : ''}>${ICON('minus')}</button>` +
              buy('buy', t, n, full) +
              '</div>'
            );
          })
          .join('') +
        `<div class="crew"><i>${ICON('ship')}</i><div><b>Escorts</b><span>Help stop threats and missiles</span></div><strong>${H.escorts}</strong>` +
        (HOME.escort(H) ? buy('hire', '', HOME.escort(H)) : '<small>Most</small>') +
        '</div></div><div><h3>The ship</h3>' +
        Object.entries(HOME.UP)
          .map(([k, u]) => {
            const n = HOME.step(H, k),
              has = H.up[k] || 0;
            return (
              `<div class="crew"><i>${ICON(PART[k])}</i><div><b>${u.name}</b><span>${u.says}</span></div>` +
              `<em>${Array.from({ length: u.most }, (_, i) => `<u class="${has > i ? 'on' : ''}"></u>`).join('')}</em>${n ? buy('improve', k, n) : '<small>Best</small>'}</div>`
            );
          })
          .join('') +
        '</div></div>'
      );
    },
    /* the paint shop: `what` — 'ship', or a type; behind the page it is seen in 3D as it is painted */
    looks(H, what, fancy, peek) {
      if (fancy && what !== 'ship') return pictures(H, what, peek);
      const ship = what === 'ship',
        /* (there is paint for it: js/ship-now.js) */
        paint = DECK.ship(H.era).three.paint,
        Q = ship ? null : HOME.squad(what),
        L = ship ? H.look : H.look.sq[what],
        row = (label, part) =>
          `<div class="dye"><label>${label}</label><div>${Object.entries(HOME.colors(part))
            .map(([id, c]) => {
              const can = HOME.open(H, part, id, what),
                hex =
                  c.hex === null
                    ? part === 'lines'
                      ? '#c7951c'
                      : part === 'tail'
                        ? ''
                        : '#7d868c'
                    : '#' + c.hex.toString(16).padStart(6, '0');
              return `<button data-dye="${part}" data-color="${id}" class="${L[part] === id ? 'on' : ''}${hex ? '' : ' none'}"${can ? '' : ' disabled'} style="--c:${hex || 'transparent'}" title="${c.name}${can ? '' : '. ' + locked(H, c.deed)}">${can ? '' : ICON('lock')}</button>`;
            })
            .join('')}</div></div>`,
        /* camouflage: a small picture of each in the two colors there are */
        gray = '#7d868c',
        tone = part => {
          const c = HOME.colors(part)[L[part]];
          return c.hex === null ? gray : '#' + c.hex.toString(16).padStart(6, '0');
        },
        camo = (part, first, second) =>
          `<div class="dye"><label>Pattern</label><div>${Object.entries(HOME.colors(part))
            .map(([id, c]) => {
              const can = HOME.open(H, part, id, what),
                b = c.only ? '#' + c.only.toString(16) : tone(second);
              return `<button data-dye="${part}" data-color="${id}" class="camo${L[part] === id ? ' on' : ''}"${can ? '' : ' disabled'} title="${c.name}${can ? '' : '. ' + locked(H, c.deed)}"><img src="${CAMO.url(id, tone(first), b)}" alt="${c.name}">${can ? '' : ICON('lock')}</button>`;
            })
            .join('')}</div></div>` +
          (L[part] === 'none' || HOME.colors(part)[L[part]].only ? '' : row('Second color', second)),
        /* the emblems: opened by the squadron's own missions */
        badges = () =>
          `<div class="dye"><label>Emblem</label><div>${Object.entries(HOME.colors('emblem'))
            .map(([id, e]) => {
              const can = HOME.open(H, 'emblem', id, what);
              return `<button data-dye="emblem" data-color="${id}" class="badge${id === 'none' ? ' none' : ''}${L.emblem === id ? ' on' : ''}"${can ? '' : ' disabled'} title="${e.name}${can ? '' : e.deed ? '. ' + locked(H, e.deed) : `. Unlocks after ${HOME.need(what, id)} successful missions by the squadron, ${H.merits[what] || 0} so far`}">${id === 'none' ? '' : `<img src="${CREST.url(L, id, 96)}" alt="${e.name}">`}</button>`;
            })
            .join('')}</div></div>`,
        /* the squadron itself: its crest as large as the page has room for, and how far the next one is */
        crest = () => {
          const n = H.merits[what] || 0,
            next = Object.entries(HOME.colors('emblem')).find(([id]) => HOME.need(what, id) > n),
            top = HOME.best(H, what),
            has = top ? CAMPAIGN.stars(top.sorties) : 0;
          return (
            '<div class="crest">' +
            (L.emblem === 'none' ? '' : `<img src="${CREST.url(L, L.emblem, 320, has)}" alt="">`) +
            `<div><b>${L.name}</b><p>${n} successful mission${n === 1 ? '' : 's'}</p>` +
            (next
              ? `<i><u style="width:${Math.round((100 * n) / HOME.need(what, next[0]))}%"></u></i><p>Next emblem: ${next[1].name}, after ${HOME.need(what, next[0])}</p>`
              : '<p>All mission emblems unlocked</p>') +
            (top
              ? `<p>${top.modex} has flown the most: ${top.sorties} sortie${top.sorties === 1 ? '' : 's'}${has < 5 ? `, next star after ${CAMPAIGN.RANKS[has]}` : ''}</p>`
              : '') +
            '</div></div>'
          );
        },
        text = (label, key, value, most, more) =>
          `<div class="dye"><label for="w-${key}">${label}</label><div class="line"><input id="w-${key}" data-write="${key}" value="${value}" maxlength="${most}" autocomplete="off" spellcheck="false">${more || ''}</div></div>`;
      return (
        `<h2>${paint ? 'Colors' : 'Ship'}</h2>` +
        (paint
          ? `<div class="tabs"><button data-part="ship" class="${ship ? 'on' : ''}">Ship</button>` +
            HOME.squads(H.era)
              .map(t => `<button data-part="${t}" class="${t === what ? 'on' : ''}">${TYPES[t].name}</button>`)
              .join('') +
            '</div>'
          : '') +
        (ship
          ? text(
              'Name',
              'name',
              H.name,
              10,
              `<label class="also" for="w-number">Number</label><input id="w-number" data-write="number" value="${H.number}" maxlength="2" autocomplete="off" spellcheck="false">` +
                (paint
                  ? `<label class="also" for="w-code">Code</label><input id="w-code" data-write="code" value="${HOME.code(H)}" maxlength="2" autocomplete="off" spellcheck="false">`
                  : '')
            ) +
            (paint
              ? row('Hull', 'hull') +
                row('Island', 'island') +
                camo('pattern', 'hull', 'shade') +
                row('Deck lines', 'lines')
              : '')
          : text(
              'Squadron',
              'name',
              L.name,
              Q.most,
              '<button class="learn" data-fancy="true">Special livery</button>'
            ) +
            row('Paint', 'paint') +
            camo('camo', 'paint', 'second') +
            row('Tail', 'tail') +
            (L.tail === 'none' ? '' : row('Stripes', 'stripe')) +
            badges()) +
        (ship ? '<button class="learn" data-do="deeds">Achievements</button>' : crest())
      );
    },
    /* the achievements: common to all the player's ships. Each says how far it is and what it unlocks; the ones that are done come last */
    deeds(H) {
      const all = Object.entries(HOME.DEEDS),
        done = all.filter(([k]) => H.deeds[k]);
      return (
        `<h2>Achievements<small>${done.length} of ${all.length}</small></h2>` +
        '<p class="aim">Unless they name another mode, achievements are earned in deployments.</p><ul class="deeds">' +
        all
          .filter(([k]) => !H.deeds[k])
          .concat(done)
          .map(([k, d]) => {
            const ok = H.deeds[k],
              n = d.of ? Math.min(d.far(H), d.of) : 0,
              what = HOME.opens(k)
                .map(([kind, names]) => `${kind}: ${names.join(', ')}`)
                .join('. ');
            return (
              `<li class="${ok ? 'ok' : ''}">${ICON(ok ? 'check' : 'lock')}<div><b>${d.name}</b>` +
              (!ok && d.of
                ? `<i title="${n} of ${d.of}"><u style="width:${(100 * n) / d.of}%"></u></i><em>${n}/${d.of}</em>`
                : '') +
              `<span>${what}</span></div></li>`
            );
          })
          .join('') +
        '</ul>'
      );
    },
    /* a new ship is made: D — what is written so far { era, name, number, perma }; all: [{ era, H, far }], the player's ships */
    commission(all, D, news) {
      const input = (label, key, most) =>
          `<div class="dye"><label for="w-${key}">${label}</label><input id="w-${key}" data-write="${key}" value="${D[key]}" maxlength="${most}" autocomplete="off" spellcheck="false"></div>`,
        mine = all.find(q => q.era === D.era),
        stay = all.filter(q => q.H && !q.H.sunk && q !== mine).map(q => q.H.name);
      return (
        '<h2>New ship</h2>' +
        (news && news.length
          ? `<ul class="news">${news.map(n => `<li class="${n.tone}">${n.text}</li>`).join('')}</ul>`
          : '') +
        '<div class="ops kinds">' +
        all
          .map(({ era }) => {
            const E = DECK.ship(era);
            return `<button data-era="${era}" class="${era === D.era ? 'on' : ''}">${hull(era)}<b>${E.name}</b><p>${E.port.says}</p></button>`;
          })
          .join('') +
        '</div>' +
        (mine.H && mine.far
          ? `<p class="aim bad">${mine.H.name} is on a deployment. It can be replaced once it is back in port.</p>`
          : mine.H && !mine.H.sunk
            ? `<p class="aim">${mine.H.name} is retired with its aircraft, crews, funds and upgrades. Achievements, colors and emblems carry over.</p>`
            : stay.length
              ? `<p class="aim">${stay.join(' and ')} stays yours. Each ship has its own port, funds and deployment. Achievements are shared.</p>`
              : mine.H
                ? '<p class="aim">Achievements, colors and emblems carry over.</p>'
                : '') +
        input('Name', 'name', 10) +
        input('Number', 'number', 2)
      );
    },
    fleet: H =>
      H && H.fleet.length
        ? `<h3>Earlier ships</h3><ul class="fleet">${H.fleet
            .slice(0, 5)
            .map(
              f =>
                `<li class="${f.end}"><b>${f.name} ${f.number}</b><span>${f.end === 'sunk' ? `lost in ${f.op}` : 'retired'}, ${f.won} of ${f.tours} deployment${f.tours === 1 ? '' : 's'} won</span></li>`
            )
            .join('')}</ul>`
        : '',
    /* the ship that is to sail: H (js/home.js) */
    ship(H) {
      const n = t => H.wing.filter(w => w.type === t).length;
      return (
        `<p class="own"><b>${H.name}</b>${perma(H)} ${ICON('jet')}${H.wing.length} aircraft: ` +
        Object.keys(DECK.ship(H.era).port.wing)
          .filter(n)
          .map(t => `${n(t)} ${TYPES[t].name}`)
          .join(', ') +
        '</p>'
      );
    },
    /* three to choose from */
    offer: list =>
      '<div class="ops">' +
      list
        .map(
          (op, i) =>
            `<button data-op="${i}"><i>${ICON(SIGN[op.kind])}</i><b>${op.name.replace('Operation ', '')}${op.north ? `<u class="cold" title="In the north: snow, ice, and more shifts at night">${ICON('snow')}</u>` : ''}</b><em>${op.aim}</em>` +
            `<p>${op.text.join(' ')}</p><span>${ICON('star')}${op.task.name}</span></button>`
        )
        .join('') +
      '</div>',
    /* before a shift; S: the shift as it is dealt; t: it was left at this time */
    brief(C, S, t) {
      const s = C.shifts[C.at],
        wx = S.wx,
        sky =
          (wx && wx.night ? 'night' : 'day') +
          (wx && wx.squalls.length ? (wx.snow ? ', snow' : ', rain') : '') +
          (wx && wx.sea ? (wx.sea > 1 ? ', rough sea' : ', moderate sea') : ''),
        L = C.last,
        home = C.state === 'transit';
      return (
        `<h2>${C.op.name}</h2><p class="aim">${C.op.text.join(' ')}</p>` +
        track(C) +
        `<div class="state">${scales(C)}${wing(C)}<button class="learn ${C.xp ? 'some' : ''}" data-do="crews">Crews${C.xp ? `<b>${C.xp}</b>` : ''}</button></div>` +
        (L && L.news && L.news.length
          ? `<ul class="news">${L.news
              .slice(0, 4)
              .map(n => `<li class="${n.tone}">${n.text}</li>`)
              .join('')}</ul>`
          : '') +
        (home
          ? '<h3>The way home</h3><p>No launches. The rest of the air wing lands, one aircraft after another. Find room for all of them and keep a fighter ready on a bow catapult.</p>'
          : `<h3>Shift ${C.at + 1} of ${C.shifts.length}<small>${s.n} ${s.n > 1 ? 'launches' : 'launch'}, ${sky}, about ${Math.round(S.limit / 60) - 6} minutes</small></h3>` +
            (s.special ? `<p class="task">${ICON('star')}<b>${C.op.task.name}.</b> ${C.op.task.says}</p>` : '')) +
        (t !== undefined && t !== null ? `<p class="left">You left this shift at ${clockText(t)}</p>` : '')
      );
    },
    /* the crews: what they have learned, and what they do without being told */
    crews(C) {
      const buy = what => {
        const n = CAMPAIGN.price(C, what);
        return n
          ? `<button class="buy" data-learn="${what}"${n > C.xp ? ' disabled' : ''}>${ICON('star')}${n}</button>`
          : '';
      };
      return (
        `<h2>Crews</h2><p class="xp">Experience: <b>${C.xp}</b> to spend. Every shift earns more, and good shifts earn the most.</p>` +
        '<div class="crews"><div><h3>Training</h3>' +
        Object.entries(CAMPAIGN.CREWS)
          .map(
            ([k, c]) =>
              `<div class="crew"><i class="c-${k}">${ICON(CREW[k])}</i><div><b>${c.name}</b><span>${cap(c.says)}</span></div>` +
              `<em>${[1, 2, 3].map(i => `<u class="${C.skill[k] >= i ? 'on' : ''}"></u>`).join('')}</em>${buy(k) || '<small>Best</small>'}</div>`
          )
          .join('') +
        `</div><div><h3>Initiative<small>${CAMPAIGN.MOST} at a time</small></h3>` +
        Object.entries(CAMPAIGN.HELP)
          .map(([k, h]) => {
            const on = C.help[k];
            return (
              `<div class="crew ${on ? 'on' : ''}"><i>${ICON(JOB[k])}</i><div><b>${h.name}</b><span>${h.says}</span></div>` +
              (on === undefined
                ? buy(k)
                : `<button class="switch ${on ? 'on' : ''}" data-assign="${k}">${on ? 'On' : 'Off'}</button>`) +
              '</div>'
            );
          })
          .join('') +
        `<p class="note">You can turn these on and off during a shift ${TOUCH.phone ? 'in the crews panel' : 'with the buttons at the bottom left'}. Your own orders always come first.</p></div></div>`
      );
    },
    JOB,
    /* it is over */
    over(C) {
      const T = C.total,
        won = C.state === 'won',
        L = C.last,
        row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
      return (
        `<h2>${C.op.name}</h2><p class="verdict ${won ? 'ok' : 'bad'}">${won ? CAMPAIGN.grade(C) : C.cause === 'hull' ? (C.perma ? 'Lost at sea' : 'Out of action') : 'Called home'}</p>` +
        `<p class="aim">${won ? 'The deployment is complete. The ship is heading home.' : C.cause === 'hull' ? (C.perma ? 'The fires could not be stopped, and the ship sank. The crew was saved.' : 'Too badly damaged to go on. The ship is towed to port.') : 'Command has recalled the ship. Another ship takes over.'}</p>` +
        (won || !CAMPAIGN.causes(C).length
          ? ''
          : `<p class="toll">What cost the most: ${CAMPAIGN.causes(C)
              .map(([text, n]) => `${text} <b>-${n}%</b>`)
              .join(', ')}</p>`) +
        track(C) +
        '<table>' +
        row('Shifts', `${C.shifts.filter(s => s.result).length} of ${C.shifts.length}`) +
        row('Points', `${T.points} of ${T.max}`) +
        row('Missions', `${T.done} of ${T.missions} successful`) +
        row('Aircraft lost', T.lost) +
        row('Hits on the ship', T.hits) +
        row('Funds earned', `${C.earned || 0}${CAMPAIGN.bonus(C) ? ` and ${CAMPAIGN.bonus(C)} for the success` : ''}`) +
        row('Ship condition', C.hull + '%') +
        row('Command confidence', C.trust + '%') +
        '</table>' +
        (L && L.goals
          ? `<ul class="news">${L.goals.map(g => `<li class="${g.ok ? 'ok' : 'bad'}">${g.name}</li>`).join('')}</ul>`
          : '')
      );
    },
    /* what a shift has done to it: for the end card */
    after(C) {
      const L = C.last;
      if (!L || L.transit) return '';
      return (
        '<table class="events after">' +
        L.lines
          .map(
            l =>
              `<tr class="${l.n > 0 ? 'ok' : 'bad'}"><td>${l.n > 0 ? '+' : ''}${l.n}%</td><td>${cap(l.text)}</td><td>${l.to === 'hull' ? 'Ship' : 'Command'}</td></tr>`
          )
          .join('') +
        (L.xp ? `<tr class="ok"><td>+${L.xp}</td><td>Experience</td><td>Crews</td></tr>` : '') +
        (L.fund ? `<tr class="ok"><td>+${L.fund}</td><td>Funds</td><td>Port</td></tr>` : '') +
        `</table>${scales(C)}`
      );
    },
  };
})();
