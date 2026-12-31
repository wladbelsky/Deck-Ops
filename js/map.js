'use strict';
/* The tactical map (key M): the sea round the ship with north up, the coast, where each mission goes, its flight on
   the way out and back, and a threat that comes in. Only looks at the state; where things are is `MISSION.spot`. */
const MAP = (() => {
  const R = 100;
  let el = null;
  const xy = (b, r) => [R * r * Math.sin(b), -R * r * Math.cos(b)];
  const f1 = v => v.toFixed(1);
  const sign = (name, x, y, s, cls) =>
    `<path class="sign ${cls}" transform="translate(${f1(x)} ${f1(y)}) scale(${s})" d="${ICON.path(name)}"/>`;

  /* the coast: a ragged line across the bearing `b`, and all that lies behind it */
  function coast(S) {
    const b = MISSION.coast(S),
      o = { rs: ((S.missions.seed | 0) * 7919 + 13) | 0 },
      c = Math.cos(b),
      s = Math.sin(b),
      pts = [];
    for (let i = -14; i <= 14; i++) {
      const u = i * 14,
        v = 52 + 9 * chance(o) + 7 * Math.sin(i * 0.9 + b * 3) + 0.0016 * u * u;
      pts.push([u, v]);
    }
    pts.push([200, 260], [-200, 260]);
    return 'M' + pts.map(([u, v]) => `${f1(v * s + u * c)} ${f1(-v * c + u * s)}`).join('L') + 'Z';
  }
  let land = '',
    owner = null;

  /* Where each mission's sign stands: at its target, or beside it if an earlier one is there already (it is asked of
     all there are, so that a sign never moves once it is there); support goes to the target of the flight it
     supports, and a threat is where it is */
  let spots = {};
  function lay(S) {
    spots = {};
    const taken = [];
    /* (a threat that has been met leaves its sign where that was: it makes room for the others) */
    const threat = m => !!MISSION.KINDS[m.kind].threat,
      list = S.missions.list.filter(m => !m.with && m.kind !== 'alert5');
    for (const m of [...list.filter(m => !threat(m)), ...list.filter(m => threat(m) && m.state === 'done')]) {
      const p = MISSION.spot(S, m);
      /* (one tanker and one E-2D are shown: theirs are the same place) */
      const same = taken.find(q => q.kind === m.kind && (m.kind === 'tanker' || m.kind === 'aew'));
      if (same) {
        spots[m.id] = same.at;
        continue;
      }
      let at = xy(p.b, p.r);
      for (let i = 1; i < 14 && taken.some(q => Math.hypot(q.at[0] - at[0], q.at[1] - at[1]) < 24); i++)
        at = xy(p.b + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.18, p.r);
      spots[m.id] = at;
      taken.push({ kind: m.kind, at });
    }
  }
  const spot = (S, m) => {
    if (spots[m.with || m.id]) return spots[m.with || m.id];
    const p = MISSION.spot(S, m);
    return xy(p.b, p.r);
  };

  /* where a flight is now: { x, y, h (deg, 0 is up), back } or null when none of it is out */
  function flightAt(S, m) {
    if (!m.gone.length || !m.gone.some(([i]) => S.ac[i].state === 'airborne')) return null;
    const [tx, ty] = spot(S, m),
      t0 = m.gone[0][1],
      at = m.state === 'planned' ? S.t + 200 : m.at,
      home = S.events[m.ev - 1].back,
      end = home === null ? at + 420 : Math.max(home, at + 60);
    const out = S.t < at,
      k = out ? clamp((S.t - t0) / Math.max(1, at - t0), 0, 1) : 1 - clamp((S.t - at) / (end - at), 0, 1);
    if (!out && k <= 0.02) return null;
    return { x: tx * k, y: ty * k, h: (Math.atan2(out ? tx : -tx, out ? -ty : ty) * 180) / Math.PI, back: !out };
  }

  function draw(S, sel) {
    if (owner !== S) {
      owner = S;
      land = coast(S);
    }
    const M = S.missions.list,
      out = [];
    lay(S);
    out.push(`<path class="land" d="${land}"/>`);
    for (const r of [0.33, 0.66, 1]) out.push(`<circle class="ring" r="${R * r}"/>`);
    out.push('<path class="ring" d="M-150 0H150M0 -110V110"/><text class="north" y="-98">N</text>');
    const mine = sel === null ? null : MISSION.of(S, S.ac[sel]),
      flights = [];
    /* Where somebody flies there is a sign, for as long as they do (the user saw an aircraft on its way to nothing: the E-2D of a
       launch that was over). `heads`: the missions flown to, those that are supported among them. One tanker and one E-2D are
       enough: the present launch's, or whichever is out */
    const heads = new Set(),
      one = {};
    for (const m of M) {
      if (m.kind === 'alert5') continue;
      const out = flightAt(S, m);
      if (out) heads.add(m.with || m.id);
      if (m.kind === 'tanker' || m.kind === 'aew')
        if (m.ev === S.plan.n || (out && (one[m.kind] || m).ev !== S.plan.n)) one[m.kind] = m;
    }
    for (const m of M) {
      if (m.kind === 'alert5') continue;
      const k = MISSION.KINDS[m.kind],
        ev = S.events[m.ev - 1],
        [x, y] = spot(S, m),
        now = m.ev === S.plan.n || k.urgent || m === mine,
        fly = flightAt(S, m);
      if (fly) flights.push([m, fly, x, y]);
      /* support goes where the flight it supports goes: that one carries the sign */
      if ((m.kind === 'tanker' || m.kind === 'aew') && one[m.kind] !== m) continue;
      if (m.with || (m.state === 'done' && !heads.has(m.id) && S.t > (m.gone.length ? m.at : ev.close) + 90)) continue;
      const tone =
        m.state === 'done' ? { success: 'ok', partial: 'warn', failed: 'bad' }[m.result] : k.urgent ? 'bad' : '';
      const says =
        m.state === 'done'
          ? { success: 'successful', partial: 'partly', failed: 'failed' }[m.result]
          : k.threat
            ? ''
            : m.state === 'flying'
              ? clockText(m.at)
              : S.t < ev.open
                ? `opens ${clockText(ev.open)}`
                : `by ${clockText(m.by)}`;
      /* a threat comes nearer all the time: it is drawn where it is */
      if (k.threat && m.state !== 'done') {
        const q = MISSION.threat(S, m),
          [ax, ay] = xy(q.b, q.r);
        out.push(
          `<path class="line bad" d="M${f1(ax)} ${f1(ay)}L0 0"/>` +
            `<path class="threat" transform="translate(${f1(ax)} ${f1(ay)}) rotate(${f1((q.b * 180) / Math.PI + 180)})" d="M0 -5L4 5L0 3L-4 5Z"/>` +
            `<text class="bad" x="${f1(ax)}" y="${f1(ay - 8)}">${{ boats: 'Boats', sub: 'Submarine' }[m.kind] || 'Threat'} ${clockText(Math.max(0, m.hit - S.t))}</text>`
        );
        continue;
      }
      const need = (m.sam ? 'sead ' : '') + (m.cap ? 'escort' : '');
      out.push(
        `<g class="aim ${now ? '' : 'later'}" data-mission="${m.id}"><circle class="${tone}" cx="${f1(x)}" cy="${f1(y)}" r="7"/>` +
          sign(m.kind, x, y, 0.45, tone) +
          need
            .trim()
            .split(' ')
            .filter(Boolean)
            .map((n, i) => sign(n, x + 11 + i * 8, y, 0.3, m.state === 'done' ? '' : 'bad'))
            .join('') +
          `<text x="${f1(x)}" y="${f1(y + 13)}" class="${tone}">${MISSION.name(m)}</text>` +
          `<text x="${f1(x)}" y="${f1(y + 19)}" class="dim">${says}</text></g>`
      );
    }
    for (const [m, q, x, y] of flights) {
      /* those that fly together go side by side */
      const n = flights.filter(o => o[0].ev === m.ev && o[2] === x && o[3] === y),
        i = n.findIndex(o => o[0] === m) - (n.length - 1) / 2,
        a = (q.h * Math.PI) / 180,
        px = q.x + 7 * i * Math.cos(a),
        py = q.y + 7 * i * Math.sin(a);
      out.push(
        `<path class="line ${q.back ? 'home' : ''}" d="M0 0L${f1(x)} ${f1(y)}"/>` +
          `<path class="jet ${q.back ? 'home' : ''} ${m === mine ? 'mine' : ''}" transform="translate(${f1(px)} ${f1(py)}) rotate(${f1(q.h)})" d="M0 -5L1.2 -1L5 2.4H1.2L0 4.6L-1.2 2.4H-5L-1.2 -1Z"><title>${MISSION.name(m)}: ${m.gone.map(g => S.ac[g[0]].modex).join(', ')}</title></path>`
      );
    }
    if (S.raid) {
      const b = ((S.ship ? S.ship.h : 0) + S.raid.side * 90) * DEG,
        [ax, ay] = xy(b, 0.14);
      out.push(`<path class="line bad hot" d="M${f1(ax)} ${f1(ay)}L0 0"/><circle class="bad hot" r="9"/>`);
    }
    /* the ships that sail with her, in a ring round her */
    const head = (S.ship ? S.ship.h : 0) * DEG;
    for (const q of MISSION.fleet(S, S.ship && S.wind ? head - S.wind.from * DEG : 0)) {
      if (q.sunk) continue;
      const f = q.x - 166,
        /* (nearer in than they are: the map's edge is far away) */
        [ex, ey] = xy(head + Math.atan2(q.z, f), 0.075 + (0.05 * Math.hypot(f, q.z)) / 1400);
      out.push(`<circle class="escort" cx="${f1(ex)}" cy="${f1(ey)}" r="1.4"/>`);
    }
    out.push(`<path class="ship" transform="rotate(${f1(S.ship ? S.ship.h : 0)})" d="M0 -7L2 -3V6H-2V-3Z"/>`);
    return `<svg viewBox="-150 -106 300 212">${out.join('')}</svg>`;
  }

  /* enlarged by fingers: `z` times, `off` px beside its place */
  let z = 1,
    off = [0, 0];
  function put() {
    const box = el.firstElementChild,
      w = box.offsetWidth,
      h = box.offsetHeight;
    off = [clamp(off[0], w * (1 - z), 0), clamp(off[1], h * (1 - z), 0)];
    box.style.transformOrigin = '0 0';
    box.style.transform = z === 1 ? '' : `translate(${f1(off[0])}px, ${f1(off[1])}px) scale(${z.toFixed(3)})`;
  }
  return DECK.bound({
    get zoom() {
      return z;
    },
    move(dx, dy) {
      off = [off[0] + dx, off[1] + dy];
      put();
    },
    grow(f, x, y, dx, dy) {
      const n = clamp(z * f, 1, 5);
      off = [x - ((x - dx - off[0]) * n) / z, y - ((y - dy - off[1]) * n) / z];
      z = n;
      put();
    },
    /* `on`: is it open. Drawn again only when it looks different */
    show(S, on, sel) {
      el = el || document.getElementById('map');
      on = on && !!S.missions;
      if (el.hidden === on) {
        el.hidden = !on;
        z = 1;
        put();
      }
      if (!on) return;
      const html = draw(S, sel);
      UI.set(el.firstElementChild, html);
    },
  });
})();
