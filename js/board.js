'use strict';
/* The board: the deck from above and, under it, the hangar, drawn on a 2D canvas. It draws a state of SIM and says
   what is under the pointer; it changes nothing. Bow to the right, starboard down. */
const BOARD = (() => {
  /* m of the world the board shows: the deck, astern of it the last minute of the approach, below it the hangar */
  const VIEW = { x0: -80, x1: 341, y0: -52, y1: 76 };
  const BAY = 26.8;
  /* the hangar as the board shows it: a strip of bays, an aircraft in each, nose up */
  const HANGAR = { x0: 30, x1: 303, y0: 49, y1: 73, y: 61.5 };
  /* the i-th bay on the strip under the deck: closer together when there are more than the ship was built with */
  const bay = (S, i) =>
    S.bays > DECK.era.hangar.bays
      ? HANGAR.x0 + 13 + (i * (HANGAR.x1 - HANGAR.x0 - 26)) / (S.bays - 1)
      : HANGAR.x0 + 16 + i * BAY;
  /* how long the deck and the strip are: each ship's own (true: another ship than before) */
  let ship = null;
  function sized() {
    if (ship === DECK.era.id) return false;
    ship = DECK.era.id;
    VIEW.x1 = DECK.BOW + 8;
    HANGAR.x1 = HANGAR.x0 + DECK.era.hangar.bays * BAY + 5;
    return true;
  }
  const COL = {
    mark: '#7fd4ff',
    sea: '#0d1a24',
    deck: '#3a4148',
    edge: '#59636d',
    paint: '#c9ced3',
    launch: '#e9b13c',
    /* listed for a later launch: hollow, in the same yellow */
    later: '#4a3f22',
    stay: '#8496aa',
    spare: '#b9a57a',
    recover: '#4fc4b4',
    ok: '#5fd38a',
    wait: '#e9b13c',
    bad: '#ec5f55',
    ink: '#0d1319',
    text: '#e8edf2',
    dim: '#9aa6b2',
    /* the shirts: fuel, weapons, repairs */
    fuel: '#a884e0',
    arm: '#e0655a',
    fix: '#58c06c',
    hangar: '#58c06c',
    /* a tractor */
    tug: '#f2f2ee',
    /* the helicopter with supplies; the deck and the sea at night */
    helo: '#d3dae1',
    fire: '#ff9a3c',
    nightDeck: '#272c32',
    nightSea: '#060b11',
    /* what the handler would do */
    hint: '#7fd4ff',
  };
  let cv,
    g,
    flame = null,
    k = 1,
    ox = 0,
    oy = 0,
    W = 0,
    H = 0;
  const sx = x => ox + x * k,
    sy = y => oy + y * k;

  function fit() {
    const r = cv.getBoundingClientRect(),
      dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(50, r.width);
    H = Math.max(50, r.height);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* (the panels at the right side and along the foot are kept clear of the deck) */
    const z = PREFS.now.text,
      B = document.body.classList,
      /* (a lesson: what it says stands over the deck, on a telephone beside it — js/coach.js) */
      L = !!document.body.dataset.school,
      /* (a telephone: its bar above, its buttons at the left, what is selected below — js/touch.js) */
      [l, t, r1, b] = B.contains('phone')
        ? [62, 48, L ? 216 : 10, 60]
        : L
          ? [0, 150 * z, 200 * z, 8]
          : B.contains('fingers')
            ? [0, 0, 200 * z, 62 * z]
            : /* (with larger text the panel at the right comes further down and in: it lay over the bow) */
              [0, 0, 200 * z + 520 * (z - 1), 46 * z],
      w = W - l - r1,
      h = H - t - b;
    base = Math.min(w / (VIEW.x1 - VIEW.x0), h / (VIEW.y1 - VIEW.y0));
    at0 = [
      l + (w - base * (VIEW.x1 - VIEW.x0)) / 2 - VIEW.x0 * base,
      t + (h - base * (VIEW.y1 - VIEW.y0)) / 2 - VIEW.y0 * base,
    ];
    place();
  }
  /* The plan enlarged (two fingers): `zoom` times, `off` px beside where it would stand; 1 — the whole of it. It is not
     moved further than its own edge to the middle of what is seen */
  let base = 1,
    zoom = 1,
    at0 = [0, 0],
    off = [0, 0];
  function place() {
    k = base * zoom;
    if (zoom === 1) off = [0, 0];
    const cx = W / 2,
      cy = H / 2;
    ox = clamp(at0[0] + off[0], cx - VIEW.x1 * k, cx - VIEW.x0 * k);
    oy = clamp(at0[1] + off[1], cy - VIEW.y1 * k, cy - VIEW.y0 * k);
    off = [ox - at0[0], oy - at0[1]];
  }
  function move(dx, dy) {
    if (zoom === 1) return;
    off = [off[0] + dx, off[1] + dy];
    place();
  }
  /* f times larger; what was under (x − dx, y − dy) is under (x, y) then */
  function grow(f, x, y, dx, dy) {
    const deck = [(x - dx - ox) / k, (y - dy - oy) / k];
    zoom = clamp(zoom * f, 1, 7);
    off = [x - deck[0] * base * zoom - at0[0], y - deck[1] * base * zoom - at0[1]];
    place();
  }

  /* px of the smallest words on the plan */
  const least = () => 9 * PREFS.now.text;
  function path(flat, open) {
    g.beginPath();
    for (let i = 0; i < flat.length; i += 2) {
      if (i) g.lineTo(sx(flat[i]), sy(flat[i + 1]));
      else g.moveTo(sx(flat[i]), sy(flat[i + 1]));
    }
    if (!open) g.closePath();
  }
  function label(text, x, y, size, color, align, bold) {
    g.font = (bold ? '600 ' : '') + size + 'px system-ui, "Segoe UI", sans-serif';
    g.textAlign = align || 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text, x, y);
  }

  /* a small round plate with a sign on it, r px */
  const signs = {};
  function plate(x, y, r, icon, color) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fillStyle = '#121a20';
    g.fill();
    g.save();
    g.translate(x, y);
    g.scale(r / 13.5, r / 13.5);
    g.lineWidth = 2.4;
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = color;
    g.stroke(signs[icon] || (signs[icon] = new Path2D(ICON.path(icon))));
    g.restore();
  }

  /* a sign with a time beside it on one dark plate: it reads over an aircraft, the deck and the hangar alike, also where
     the whole deck is no wider than a telephone (`size`: px of the figures) */
  function told(x, y, size, icon, time, color) {
    g.font = '600 ' + size + 'px system-ui, "Segoe UI", sans-serif';
    const r = size * 0.62,
      w = g.measureText(time).width + r * 2 + size * 0.62,
      h = size * 1.42;
    g.beginPath();
    g.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
    g.fillStyle = '#121a20';
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = color;
    g.stroke();
    plate(x - w / 2 + r + size * 0.12, y, r, icon, color);
    label(time, x + r + size * 0.02, y, size, COL.text, 'center', true);
  }
  const shapes = {};
  /* an aircraft's outline at a pose, as the current path */
  function shape(type, x, y, h, spread, scale) {
    const key = type + (spread ? '+' : '-'),
      o = shapes[key] || (shapes[key] = TYPES.outline(type, spread)),
      c = Math.cos(h) * (scale || 1),
      s = Math.sin(h) * (scale || 1);
    g.beginPath();
    for (let i = 0; i < o.length; i += 2) {
      const px = sx(x + o[i] * c - o[i + 1] * s),
        py = sy(y + o[i] * s + o[i + 1] * c);
      if (i) g.lineTo(px, py);
      else g.moveTo(px, py);
    }
    g.closePath();
  }

  /* what tells its type on that outline: a dish, propellers, blades (js/types.js) */
  function marks(type, x, y, h, spread, color) {
    const M = TYPES.marks(type, spread);
    if (!M) return;
    const c = Math.cos(h),
      s = Math.sin(h),
      X = (u, v) => sx(x + u * c - v * s),
      Y = (u, v) => sy(y + u * s + v * c);
    g.lineCap = 'round';
    for (const r of M.rings) {
      g.beginPath();
      g.ellipse(X(r[0], r[1]), Y(r[0], r[1]), (r[3] || r[2]) * k, r[2] * k, h, 0, TAU);
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = COL.ink;
      g.stroke();
    }
    for (const l of M.lines)
      for (const wide of [1, 0]) {
        g.beginPath();
        g.moveTo(X(l[0], l[1]), Y(l[0], l[1]));
        g.lineTo(X(l[2], l[3]), Y(l[2], l[3]));
        g.lineWidth = Math.max(1, k * 0.26 * l[4]) + (wide ? 1.6 : 0);
        g.strokeStyle = wide ? COL.ink : color || '#e4ebf0';
        g.stroke();
      }
    g.lineCap = 'butt';
  }

  /* where an aircraft in the air is shown: on the line of the approach, astern, by the time it has left */
  function approach(S, a, out) {
    const left = Math.max(0, a.eta - S.t),
      x = left <= 6 ? DECK.LA.touch - 12 * left : -10 - (left - 6) * 0.95;
    out.x = x;
    out.y = DECK.LA.y(x);
    out.h = DECK.LA.h;
    out.left = left;
    return out;
  }
  const shown = (S, a) =>
    a.state === 'hover'
      ? !!a.after && a.eta - S.t < 25
      : (a.state === 'inbound' || a.state === 'final') && a.eta - S.t < 78;
  /* where an aircraft is drawn: on deck, on the approach, in its bay; null: nowhere */
  function pose(S, a, out) {
    if (a.state === 'hangar') {
      out.x = bay(S, a.bay);
      out.y = HANGAR.y;
      out.h = -Math.PI / 2;
      out.spread = 0;
      return out;
    }
    if (shown(S, a) && a.state === 'hover') {
      /* over the spot it is to land on */
      const P = DECK.nodes[a.after];
      out.x = P.x;
      out.y = P.y;
      out.h = P.h;
      out.spread = 1;
      return out;
    }
    if (shown(S, a)) {
      approach(S, a, out);
      out.spread = 1;
      return out;
    }
    if (!SIM.onDeck(a) && a.state !== 'lift') return null;
    out.x = a.x;
    out.y = a.y;
    out.h = a.h;
    out.spread = a.spread;
    return out;
  }

  function drawDeck(S, V) {
    const night = SIM.weather(S).night,
      deck = night ? COL.nightDeck : COL.deck;
    g.fillStyle = night ? COL.nightSea : COL.sea;
    g.fillRect(0, 0, W, H);
    /* the elevators' platforms: those at the edge reach out over the water */
    for (const id in DECK.lifts) {
      const l = DECK.lifts[id];
      g.fillStyle = deck;
      g.fillRect(sx(l.x0), sy(l.y0), (l.x1 - l.x0) * k, (l.y1 - l.y0) * k);
    }
    path(DECK.outline);
    g.fillStyle = deck;
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = COL.edge;
    g.stroke();

    /* the landing area, tinted by whether the next landing would find it clear */
    g.save();
    path(DECK.outline);
    g.clip();
    path(DECK.LA.poly);
    g.fillStyle = V.landing
      ? V.foul.length
        ? 'rgba(236,95,85,0.20)'
        : V.leaving
          ? 'rgba(242,182,74,0.14)'
          : 'rgba(95,211,138,0.13)'
      : 'rgba(255,255,255,0.045)';
    g.fill();
    g.setLineDash([k * 4, k * 3]);
    g.lineWidth = 1.2;
    g.strokeStyle = V.landing ? (V.foul.length ? COL.bad : V.leaving ? COL.wait : COL.ok) : 'rgba(201,206,211,0.55)';
    g.stroke();
    g.setLineDash([k * 6, k * 6]);
    path([DECK.LA.x0, DECK.LA.y(DECK.LA.x0), DECK.LA.x1, DECK.LA.y(DECK.LA.x1)], true);
    g.strokeStyle = 'rgba(201,206,211,0.35)';
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = 'rgba(201,206,211,0.5)';
    for (const x of DECK.LA.wires) {
      const y = DECK.LA.y(x),
        nx = -Math.sin(DECK.LA.h) * 11,
        ny = Math.cos(DECK.LA.h) * 11;
      path([x + nx, y + ny, x - nx, y - ny], true);
      g.stroke();
    }
    g.restore();

    /* the elevators: a dark hole while the platform is below */
    for (const id in DECK.lifts) {
      const l = DECK.lifts[id],
        L = S.lift[id],
        away = L.phase !== 'idle',
        x = sx(l.x0),
        y = sy(l.y0),
        w = (l.x1 - l.x0) * k,
        h = (l.y1 - l.y0) * k;
      if (away) {
        g.fillStyle = '#141a20';
        g.fillRect(x, y, w, h);
      }
      /* out of order: it stays up, and takes nobody below */
      const out = L.down > S.t;
      if (out) {
        g.fillStyle = 'rgba(236,95,85,0.16)';
        g.fillRect(x, y, w, h);
      }
      g.setLineDash(away || out ? [] : [3, 3]);
      g.lineWidth = away || out ? 1.5 : 1;
      g.strokeStyle = out ? COL.bad : away ? COL.wait : 'rgba(201,206,211,0.4)';
      g.strokeRect(x, y, w, h);
      g.setLineDash([]);
      const text = {
        idle: l.name,
        lower: l.name + ' ▼',
        raise: l.name + ' ▲',
        stow: l.name + ' at the hangar',
        load: l.name + ' at the hangar',
      };
      label(
        out ? `${l.name} OUT ${clockText(Math.ceil(L.down - S.t))}` : text[L.phase],
        x + w / 2,
        l.y0 < 0 ? y + Math.max(7, k * 2) : y + h - Math.max(7, k * 2),
        Math.max(least(), k * 2.2),
        out ? COL.bad : away ? COL.wait : COL.dim,
        'center',
        out
      );
    }
    const I = DECK.island;
    g.fillStyle = '#20262c';
    g.fillRect(sx(I.x0), sy(I.y0), (I.x1 - I.x0) * k, (I.y1 - I.y0) * k);
    g.strokeStyle = COL.edge;
    g.lineWidth = 1;
    g.strokeRect(sx(I.x0), sy(I.y0), (I.x1 - I.x0) * k, (I.y1 - I.y0) * k);
    label('ISLAND', sx((I.x0 + I.x1) / 2), sy((I.y0 + I.y1) / 2), Math.max(least(), k * 2.2), COL.dim);

    /* the catapults: the track, red while it is made ready for the next one; behind it the blast deflector, up
       while an aircraft is on it */
    for (const id in DECK.cats) {
      const c = DECK.cats[id],
        down = S.catDown[id] > S.t,
        busy = S.cat[id] > S.t || down,
        ux = Math.cos(c.h),
        uy = Math.sin(c.h),
        on = S.ac.some(a => a.at === id && (a.state === 'hookup' || a.state === 'ready' || a.state === 'stroke')),
        /* the label: outboard of the bow tracks, between the waist ones and the deck's edge */
        side = c.waist ? (c.n === 3 ? 1 : -1) : c.y > 0 ? 1 : -1,
        off = c.waist ? 5 : 7.5;
      path([c.x - 8 * ux, c.y - 8 * uy, c.ex, c.ey], true);
      g.lineWidth = Math.max(2, k * 0.7);
      g.strokeStyle = busy ? COL.bad : 'rgba(201,206,211,0.6)';
      if (down) g.setLineDash([k * 2.5, k * 2]);
      g.stroke();
      g.setLineDash([]);
      const bx = c.x - 11.5 * ux,
        by = c.y - 11.5 * uy;
      path([bx - 5.5 * -uy, by - 5.5 * ux, bx + 5.5 * -uy, by + 5.5 * ux], true);
      g.lineWidth = on ? Math.max(3, k * 1.1) : 1;
      g.strokeStyle = on ? COL.wait : 'rgba(201,206,211,0.35)';
      g.stroke();
      g.lineWidth = 1;
      label(
        'CAT ' + c.n + (down ? ' OUT ' + clockText(Math.ceil(S.catDown[id] - S.t)) : ''),
        sx(c.x + (down ? 20 : 14) * ux - side * off * uy),
        sy(c.y + (down ? 20 : 14) * uy + side * off * ux),
        Math.max(least(), k * 2.4),
        busy ? COL.bad : COL.dim,
        'center',
        down
      );
    }
    label('LANDING AREA', sx(22), sy(DECK.LA.y(22) - 9), Math.max(least(), k * 2.3), 'rgba(201,206,211,0.5)');
  }

  function drawHangar(S, V) {
    const r = V.reach && V.reach.HANGAR,
      hot = V.hover && V.hover.place === 'HANGAR',
      n = S.ac.filter(a => a.state === 'hangar').length,
      x = sx(HANGAR.x0),
      y = sy(HANGAR.y0),
      w = (HANGAR.x1 - HANGAR.x0) * k,
      h = (HANGAR.y1 - HANGAR.y0) * k;
    g.fillStyle = r && hot ? (r.ok ? 'rgba(95,211,138,0.16)' : 'rgba(236,95,85,0.14)') : '#161e26';
    g.fillRect(x, y, w, h);
    g.lineWidth = r ? 2 : 1;
    g.strokeStyle = r ? (r.ok ? COL.ok : COL.bad) : COL.edge;
    g.strokeRect(x, y, w, h);
    label(
      `HANGAR  ${n} of ${S.bays}` +
        (r ? (r.ok ? `, ${TOUCH.used ? 'tap' : 'click'} to send it here` : ', full') : ', repairs only'),
      x + 6,
      y - Math.max(7, k * 2.2),
      Math.max(1.1 * least(), k * 2.6),
      r ? (r.ok ? COL.ok : COL.bad) : COL.dim,
      'left'
    );
    for (let i = 0; i < S.bays; i++) {
      shape(DECK.era.wing.plan, bay(S, i), HANGAR.y, -Math.PI / 2, 0);
      g.globalAlpha = 0.18;
      g.strokeStyle = COL.paint;
      g.lineWidth = 1;
      g.setLineDash([3, 4]);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    }
  }

  function drawPlaces(S, V) {
    const taken = {},
      one = V.sel === null || V.sel === undefined ? null : S.ac[V.sel];
    for (const a of S.ac) if (a.at) taken[a.at] = 1;
    for (const P of DECK.places) {
      if (P.kind === 'trap') continue;
      const r = V.reach && V.reach[P.id],
        hot = V.hover && V.hover.place === P.id;
      if (taken[P.id] && !(r && hot)) continue;
      if (P.kind === 'lift' && S.lift[P.id].phase !== 'idle' && !r) continue;
      shape(DECK.era.wing.plan, P.x, P.y, P.h, 0);
      if (r) {
        /* (filled: what it wants — fuel, weapons, repair — is done there; an outline alone: it is not) */
        const c = r.ok ? COL.ok : r.wait ? COL.wait : COL.bad,
          does = one ? SIGNS.serves(S, one, P) : null;
        g.globalAlpha = hot ? 0.45 : does === false ? 0 : (does ? 1.9 : 1) * (r.ok ? 0.16 : 0.07);
        g.fillStyle = c;
        g.fill();
        g.globalAlpha = hot ? 1 : r.ok ? 0.8 : 0.45;
        g.strokeStyle = c;
        g.lineWidth = hot ? 2 : 1.2;
        g.setLineDash(r.ok ? [] : [4, 3]);
        g.stroke();
      } else {
        g.globalAlpha = 0.22;
        g.strokeStyle = COL.paint;
        g.lineWidth = 1;
        g.setLineDash([3, 4]);
        g.stroke();
      }
      g.setLineDash([]);
      g.globalAlpha = 1;
      if (hot || (V.reach && r && P.kind !== 'spot' && P.kind !== 'lift'))
        label(P.name, sx(P.x), sy(P.y), Math.max(least(), k * 2.1), COL.text);
    }
    /* who has been promised a place for when it is down or up */
    for (const a of S.ac)
      if (a.after && a.after !== 'HANGAR') {
        const P = DECK.nodes[a.after];
        shape(DECK.era.wing.plan, P.x, P.y, P.h, 0);
        g.strokeStyle = COL.recover;
        g.globalAlpha = 0.7;
        g.setLineDash([2, 3]);
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
        label(String(a.modex), sx(P.x), sy(P.y), Math.max(least(), k * 2.1), COL.recover);
      }
  }

  /* what a lesson points at: it beats, whatever the clock does */
  function drawMark(S, V) {
    const m = V.mark;
    if (!m) return;
    const f = (V.clock % 1.2) / 1.2,
      a = m.ac !== null && pose(S, S.ac[m.ac], {}),
      P = m.place && DECK.nodes[m.place],
      ringAt = q => {
        for (const [r, al] of [
          [11, 1],
          [11 + 7 * f, 1 - f],
        ]) {
          g.beginPath();
          g.arc(sx(q.x), sy(q.y), r * k, 0, TAU);
          g.globalAlpha = al;
          g.lineWidth = 3;
          g.strokeStyle = COL.mark;
          g.stroke();
        }
        g.globalAlpha = 1;
      };
    if (a) ringAt(a);
    if (!P) return;
    ringAt(P);
    label(P.name, sx(P.x), sy(P.y), Math.max(11, k * 2.4), COL.text);
  }

  function drawWays(S, V) {
    g.lineJoin = 'round';
    /* the orders kept for later: a faint chain from where the aircraft will be to each place in turn */
    for (const a of S.ac) {
      if (!a.queue.length) continue;
      const first = a.order ? a.order.to : a.move ? a.move.to : a.after,
        F = first && first !== 'HANGAR' ? DECK.nodes[first] : null,
        chain = F ? [F.x, F.y] : [a.x, a.y];
      for (const to of a.queue) {
        if (to === 'HANGAR') chain.push((HANGAR.x0 + HANGAR.x1) / 2, HANGAR.y0);
        else chain.push(DECK.nodes[to].x, DECK.nodes[to].y);
      }
      if (a.state === 'hangar' && !F) continue;
      path(chain, true);
      g.strokeStyle = COL[SIM.role(a)];
      g.globalAlpha = 0.5;
      g.setLineDash([1, 5]);
      g.lineWidth = 2;
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    }
    for (const a of S.ac) {
      if (a.state === 'moving') {
        const tr = ROUTE.trace(a.move),
          P = DECK.nodes[a.move.to];
        path(tr, true);
        g.strokeStyle = COL[SIM.role(a)];
        g.globalAlpha = 0.35;
        g.lineWidth = 1.5;
        g.stroke();
        backs(a.move, COL[SIM.role(a)]);
        g.strokeStyle = COL[SIM.role(a)];
        g.lineWidth = 1.5;
        shape(a.type, P.x, P.y, P.h, 0);
        g.setLineDash([3, 3]);
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
      } else if (a.order && SIM.onDeck(a)) {
        const P = DECK.nodes[a.order.to];
        path([a.x, a.y, P.x, P.y], true);
        g.strokeStyle = COL.wait;
        g.globalAlpha = 0.6;
        g.setLineDash([2, 5]);
        g.lineWidth = 1.5;
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
      }
    }
    /* the way the chosen aircraft would take to the place under the pointer */
    const pv = V.preview;
    if (pv && pv.mv) {
      const c = !pv.ok ? COL.bad : pv.meet || pv.noTug || pv.round ? COL.wait : COL.ok;
      path(ROUTE.trace(pv.mv), true);
      g.strokeStyle = c;
      g.lineWidth = 2.5;
      g.setLineDash(pv.ok ? [] : [6, 5]);
      g.stroke();
      g.setLineDash([]);
      backs(pv.mv, c);
      for (const o of pv.meet ? [pv.meet.with] : pv.round ? pv.round.by : pv.by) {
        shape(o.type, o.x, o.y, o.h, o.spread, 1.18);
        g.strokeStyle = c;
        g.lineWidth = 2.5;
        g.stroke();
      }
      if (pv.meet || pv.noTug || (pv.round && pv.round.by.length)) {
        const tr = ROUTE.trace(pv.mv),
          size = Math.max(11, k * 2.8),
          text = pv.meet
            ? `may hit ${pv.meet.with.modex} in ${clockText(Math.ceil(pv.meet.t))}`
            : pv.noTug
              ? 'no free tug: it would wait'
              : pv.round.stays
                ? `long way around ${pv.round.by[0].modex}`
                : `it would wait for ${pv.round.by[0].modex}`;
        g.font = '600 ' + size + 'px system-ui, "Segoe UI", sans-serif';
        const w = g.measureText(text).width + 12,
          x = sx(tr[tr.length - 2]),
          y = sy(tr[tr.length - 1]) - size * 1.9;
        g.fillStyle = COL.wait;
        g.fillRect(x - w / 2, y - size * 0.75, w, size * 1.5);
        label(text, x, y, size, COL.ink, 'center', true);
      }
    }
  }

  /* where a way turns right round and comes back along itself: an arrow that goes round, or the line only seems to end there */
  function backs(mv, color) {
    for (const t of ROUTE.turns(mv)) {
      const q = ROUTE.loop(t, Math.max(7 / k, 3.2));
      path(q.arc, true);
      g.strokeStyle = color;
      g.lineWidth = 2.5;
      g.stroke();
      path(q.head);
      g.fillStyle = color;
      g.fill();
    }
  }

  /* a bar under an aircraft: how far a job has got */
  function bar(cx, cy, w, f, color) {
    g.fillStyle = COL.ink;
    g.fillRect(cx - w / 2, cy - 2, w, 4);
    g.fillStyle = color;
    g.fillRect(cx - w / 2, cy - 2, w * clamp(f, 0, 1), 4);
  }

  function drawAircraft(S, V) {
    /* (no smaller than can be read, with larger text larger, and no wider than two that stand side by side leave room for) */
    const size = Math.max(9, k * 2.9, Math.min(10 * PREFS.now.text, k * 3.7)),
      p = {},
      work = SIM.weather(S).work,
      blink = Math.floor(V.clock * 3) % 2 === 0,
      warned = {},
      teams = {};
    for (const w of S.warn) warned[w.a] = warned[w.b] = 1;
    /* (the deck's teams are drawn as figures where they are; the hangar's as a dot at its aircraft) */
    for (const t of S.crew.hangar) if (t.ac !== null) (teams[t.ac] = teams[t.ac] || []).push('hangar');
    for (const a of S.ac) {
      const at = pose(S, a, p);
      if (!at) continue;
      const air = shown(S, a),
        sel = V.sel === a.id || (V.group && V.group.includes(a.id)),
        role = SIM.role(a),
        after = SIGNS.later(S, a),
        body = after ? COL.later : COL[role],
        words = after ? COL.launch : COL.ink,
        foul = V.landing && V.foul.includes(a),
        hot = warned[a.id] && blink;
      /* by the fire: it blinks until it is taken away */
      const scorch = !!S.fire && !a.burn && !air && a.state !== 'hangar' && SIM.nearFire(S, a) && blink,
        red = foul || hot || a.down || a.hung > 0 || scorch;
      if (a.helo || (SIM.heli(a) && at.spread)) {
        /* the rotor turns: that is the room it takes */
        const off = TYPES[a.type].mast || 0,
          R = TYPES[a.type].rotor,
          n = TYPES[a.type].blades || 4,
          mx = at.x + off * Math.cos(at.h),
          my = at.y + off * Math.sin(at.h);
        g.beginPath();
        g.arc(sx(mx), sy(my), R * k, 0, TAU);
        g.fillStyle = COL[role];
        g.globalAlpha = 0.13;
        g.fill();
        g.globalAlpha = 1;
        g.setLineDash([3, 3]);
        g.lineWidth = 1;
        g.strokeStyle = COL[role];
        g.stroke();
        g.setLineDash([]);
        for (let i = 0; i < n; i++) {
          const b = V.run * 5 + (i * TAU) / n;
          path([mx, my, mx + Math.cos(b) * R, my + Math.sin(b) * R], true);
          g.strokeStyle = COL[role];
          g.globalAlpha = 0.6;
          g.stroke();
          g.globalAlpha = 1;
        }
      }
      const heli = a.helo || SIM.heli(a);
      shape(a.type, at.x, at.y, at.h, at.spread);
      g.globalAlpha = air ? 0.75 : a.state === 'lift' ? 0.45 : 1;
      g.fillStyle = body;
      g.fill();
      g.lineWidth = sel ? 3 : red ? 2.5 : after ? 1.5 : 1;
      g.strokeStyle = sel ? '#ffffff' : red ? COL.bad : after ? COL.launch : COL.ink;
      g.stroke();
      g.globalAlpha = 1;
      g.globalAlpha = air ? 0.75 : a.state === 'lift' ? 0.45 : 1;
      /* (a helicopter's blades cover most of it: they carry its color, too) */
      marks(a.type, at.x, at.y, at.h, at.spread, heli ? COL[role] : '');
      g.globalAlpha = 1;
      const ch = Math.cos(at.h),
        sh = Math.sin(at.h);
      if (a.pilot && !air && a.state !== 'hangar' && !a.helo) {
        /* somebody sits in it */
        g.beginPath();
        g.arc(sx(at.x + 5.6 * ch), sy(at.y + 5.6 * sh), Math.max(1.6, k * 0.55), 0, TAU);
        g.fillStyle = COL.text;
        g.fill();
        g.lineWidth = 1;
        g.strokeStyle = COL.ink;
        g.stroke();
      }
      const no = a.helo ? 'HELO' : String(a.modex);
      if (heli || size > k * 2.95) {
        /* (its body is narrower than its number: that stands on a plate of its color; so do all on a small plan, where a number
           ran off the folded wings and 408 looked like 407) */
        const m = heli ? (TYPES[a.type].mast || 0) + 0.6 : TYPES[a.type].label || 0,
          nx = sx(at.x + m * ch),
          ny = sy(at.y + m * sh);
        g.font = '600 ' + size + 'px system-ui, "Segoe UI", sans-serif';
        const w = g.measureText(no).width + size * 0.5,
          h = size * 1.24;
        g.beginPath();
        g.roundRect(nx - w / 2, ny - h / 2, w, h, h * 0.3);
        g.fillStyle = body;
        g.fill();
        g.lineWidth = sel ? 2 : red ? 2 : 1;
        g.strokeStyle = sel ? '#ffffff' : red ? COL.bad : after ? COL.launch : COL.ink;
        g.stroke();
        label(no, nx, ny, size, words, 'center', true);
      } else {
        /* (where it is wide enough) */
        const m = TYPES[a.type].label || 0;
        label(no, sx(at.x + m * ch), sy(at.y + m * sh), size, words, 'center', true);
      }
      if (after) {
        /* which launch it is for: a small number at its nose */
        const r = Math.max(5.2, k * 1.7),
          nose = TYPES[a.type].len / 2 + (heli ? 2.4 : 0) - 1,
          nx = sx(at.x + nose * ch),
          ny = sy(at.y + nose * sh);
        g.beginPath();
        g.arc(nx, ny, r, 0, TAU);
        g.fillStyle = COL.launch;
        g.fill();
        g.lineWidth = 1;
        g.strokeStyle = COL.ink;
        g.stroke();
        label(String(after), nx, ny + 0.5, r * 1.5, COL.ink, 'center', true);
      }
      const cx = sx(at.x),
        cy = sy(at.y) + size * 1.05,
        w = k * 8,
        small = size * 0.75;
      /* its sign, as the 3D deck shows it too (js/signs.js) */
      const T = SIGNS.of(S, a);
      if (a.burn) {
        /* (the fire has a plate of its own) */
      } else if (air) {
        label(T.time, cx, sy(at.y) - k * 9, size, foul || a.emerg ? COL.bad : COL.text);
        if (T.icon) plate(cx - size * 1.9, sy(at.y) - k * 9, size * 0.62, T.icon, COL.bad);
      } else if (T.bars) {
        bar(cx, cy - 3, w, T.bars[0], COL.fuel);
        bar(cx, cy + 3, w, T.bars[1], COL.arm);
      } else if (T.icon || !T.pilot) {
        const c = { ok: COL.ok, wait: COL.wait, bad: COL.bad }[T.tone] || COL.text,
          py = cy + small * 0.35;
        if (T.time) told(cx, py, Math.max(small, 9.5), T.icon || 'pilot', T.time, c);
        else plate(cx, py, small * 0.78, T.icon || 'pilot', c);
        if (T.part !== null) bar(cx, py + small * 1.15, w, T.part, c);
      }
      if (SIGNS.ice(S, a)) plate(cx + w * 0.5 + small * 0.5, cy - small * 0.6, small * 0.62, 'snow', '#bfe3f7');
      /* ice is sprayed off: one at either side, the spray over the wings */
      if (a.spray) {
        const u = clamp((S.t - a.spray.from) / (a.spray.to - a.spray.from), 0, 1),
          along = lerp(-7, 6, u);
        for (const d of [1, -1]) {
          const X = v => a.x + along * ch - d * v * sh,
            Y = v => a.y + along * sh + d * v * ch;
          g.beginPath();
          g.moveTo(sx(X(9)), sy(Y(9)));
          g.lineTo(sx(X(2)), sy(Y(2)));
          g.setLineDash([3, 4]);
          g.lineDashOffset = ((V.clock || 0) * 30) % 7;
          g.lineWidth = Math.max(2, k * 0.9);
          g.strokeStyle = 'rgba(200, 232, 248, 0.8)';
          g.stroke();
          g.setLineDash([]);
          g.beginPath();
          g.arc(sx(X(9.6)), sy(Y(9.6)), Math.max(2.2, k * 0.6), 0, TAU);
          g.fillStyle = '#e6e6e0';
          g.fill();
        }
      }
      /* the teams that work on it, in the colors of their shirts */
      const ts = teams[a.id];
      if (ts)
        ts.forEach((kind, i) => {
          g.beginPath();
          g.arc(cx + (i - (ts.length - 1) / 2) * 9, sy(at.y) - size * 1.15, 3.5, 0, TAU);
          g.fillStyle = COL[kind];
          g.fill();
          g.lineWidth = 1;
          g.strokeStyle = COL.ink;
          g.stroke();
        });
    }
    /* the tractors: on a nose wheel, on their way, or at home by the island */
    for (let i = 0; i < S.tugs; i++) {
      const on = S.ac.find(a => a.tug && a.tow === i),
        at = SIM.tugAt(S, i, p);
      path(GEOM.box(0, 0, 1.7, 1.2, at.x, at.y, on ? on.h : 0));
      g.fillStyle = COL.tug;
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = COL.ink;
      g.stroke();
    }
    /* the deck's teams: three figures in the color of their shirts, where they stand, walk or work */
    for (const kind in S.crew)
      for (const t of S.crew[kind]) {
        const at = SIM.teamAt(S, t, p);
        if (!at) continue;
        const r = Math.max(1.8, k * 0.5),
          working = t.ac !== null && S.t >= t.t1;
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.arc(sx(at.x + (i - 1) * 1.5), sy(at.y + (i === 1 ? -0.9 : 0.6)), r, 0, TAU);
          g.fillStyle = COL[kind];
          g.globalAlpha = t.ac === null ? 0.55 : 1;
          g.fill();
          g.globalAlpha = 1;
          g.lineWidth = working ? 1.5 : 1;
          g.strokeStyle = working ? COL.text : COL.ink;
          g.stroke();
        }
      }
    /* the fire: flames on the aircraft, and the ring inside which whatever stands is scorched */
    if (S.fire) {
      const f = S.ac[S.fire.ac],
        x = sx(f.x),
        y = sy(f.y),
        left = S.fire.t0 + SIM.K.SPREAD - S.t,
        /* (a sign like the others of the plan: a flame on a round plate, at the aircraft's shoulder) */
        r = Math.max(9, 3.6 * k) * (1 + 0.05 * Math.sin(V.clock * 6)),
        bx = x + 5.5 * k,
        by = y - 6.5 * k;
      g.beginPath();
      g.arc(x, y, SIM.K.NEAR * k, 0, TAU);
      g.fillStyle = 'rgba(236,95,85,0.10)';
      g.fill();
      g.setLineDash([5, 4]);
      g.lineWidth = 1.5;
      g.strokeStyle = COL.bad;
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(bx, by, r, 0, TAU);
      g.fillStyle = '#1a1210';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = COL.bad;
      g.stroke();
      g.save();
      g.translate(bx, by);
      g.scale(r / 13, r / 13);
      g.fillStyle = COL.fire;
      g.fill(flame || (flame = new Path2D(ICON.path('fire'))));
      g.restore();
      if (left > 0)
        label(clockText(Math.ceil(left)), x, y - (SIM.K.NEAR + 2.5) * k, size * 1.2, COL.bad, 'center', true);
    }
    /* the attack on the ship: each missile (or torpedo) and its way, the guns' fire, and a sign where one has hit */
    const R = S.raid;
    if (R)
      R.shots.forEach((s, i) => {
        const m = MISSION.missile(R, i, S.t);
        if (m) {
          g.strokeStyle = COL.bad;
          g.lineWidth = 1.5;
          g.setLineDash([4, 5]);
          path([m.x, m.z, R.x + s.dx, R.side * 31], true);
          g.stroke();
          g.setLineDash([]);
          for (const [x, , z] of m.d < RAID.open && !s.torp ? RAID.guns() : []) {
            if (z * R.side < 0) continue;
            g.strokeStyle = blink ? '#ffd08a' : 'rgba(255,208,138,0.35)';
            path([x, z, m.x, m.z], true);
            g.stroke();
          }
          const c = Math.cos(m.h),
            n = Math.sin(m.h);
          path([
            m.x + 6 * c,
            m.z + 6 * n,
            m.x - 4 * c - 2.6 * n,
            m.z - 4 * n + 2.6 * c,
            m.x - 4 * c + 2.6 * n,
            m.z - 4 * n - 2.6 * c,
          ]);
          g.fillStyle = COL.bad;
          g.fill();
        } else if (S.t >= s.t && S.t < s.t + (s.hit ? 12 : 1.5)) {
          const e = MISSION.missile(R, i, s.t - 0.01),
            n = s.id && DECK.nodes[s.id];
          if (s.hit) plate(sx(n ? n.x : e.x), sy(n ? n.y : e.z), Math.max(11, 4 * k), 'raid', COL.bad);
          else if (!s.torp) {
            g.beginPath();
            g.arc(sx(e.x), sy(e.z), (S.t - s.t) * 16 * k, 0, TAU);
            g.strokeStyle = '#ffd08a';
            g.lineWidth = 2;
            g.stroke();
          }
        }
      });
    /* where the helicopter is coming down, and when */
    const Hc = S.helo;
    if (Hc && Hc.told && Hc.state === 'due') {
      const P = DECK.nodes[Hc.place],
        late = Hc.late;
      g.beginPath();
      g.arc(sx(P.x), sy(P.y), TYPES[DECK.era.wing.supply].rotor * k, 0, TAU);
      g.fillStyle = late ? 'rgba(236,95,85,0.14)' : 'rgba(233,177,60,0.10)';
      g.fill();
      g.setLineDash([5, 4]);
      g.lineWidth = 1.5;
      g.strokeStyle = late ? COL.bad : COL.wait;
      g.stroke();
      g.setLineDash([]);
      label(
        late
          ? 'HELO WAITS ' + clockText(Math.ceil(Hc.at + SIM.K.HELOWAIT - S.t))
          : 'HELO ' + clockText(Math.max(0, Math.ceil(Hc.at - S.t))),
        sx(P.x),
        sy(P.y) - (TYPES[DECK.era.wing.supply].rotor + 2) * k,
        size * 0.85,
        late ? COL.bad : COL.wait,
        'center',
        true
      );
    }
    /* what the handler would do now: a dashed line from each aircraft to where it would send it */
    if (V.hints)
      for (const h of V.hints) {
        if (h.kind !== 'order') continue;
        const at = pose(S, S.ac[h.id], p),
          to = h.to === 'HANGAR' ? { x: at ? at.x : 0, y: HANGAR.y0 } : DECK.nodes[h.to];
        if (!at) continue;
        path([at.x, at.y, to.x, to.y], true);
        g.setLineDash([6, 5]);
        g.lineWidth = 2;
        g.strokeStyle = COL.hint;
        g.stroke();
        g.setLineDash([]);
        g.beginPath();
        g.arc(sx(to.x), sy(to.y), Math.max(4, k * 1.6), 0, TAU);
        g.fillStyle = COL.hint;
        g.fill();
      }
    /* collisions seen coming: the two, tied by a red line, and the seconds left */
    for (const w of S.warn) {
      const a = S.ac[w.a],
        b = S.ac[w.b];
      path([a.x, a.y, b.x, b.y], true);
      g.strokeStyle = COL.bad;
      g.lineWidth = 2;
      g.setLineDash([4, 3]);
      g.stroke();
      g.setLineDash([]);
      const x = sx((a.x + b.x) / 2),
        y = sy((a.y + b.y) / 2),
        text = '! ' + Math.ceil(w.in) + ' s';
      g.font = '600 ' + size + 'px system-ui, "Segoe UI", sans-serif';
      const tw = g.measureText(text).width + 10;
      g.fillStyle = COL.bad;
      g.fillRect(x - tw / 2, y - size * 0.75, tw, size * 1.5);
      label(text, x, y, size, '#ffffff', 'center', true);
    }
  }

  /* rain: streaks across the whole board */
  function drawRain(V) {
    g.beginPath();
    for (let i = 0; i < 150; i++) {
      const u = (i * 0.6180339887) % 1,
        v = (i * 0.7548776662 + V.run * (0.9 + (i % 5) * 0.09)) % 1,
        x = u * (W + 80) - 20 - v * 46,
        y = v * (H + 40) - 20;
      g.moveTo(x, y);
      g.lineTo(x - 5, y + 15);
    }
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(170,200,230,0.25)';
    g.stroke();
  }

  /* (the next landing and what is wrong right now are written by the page, at the board's top left) */
  function drawNotes(S) {
    /* (a telephone has its buttons there) */
    if (document.body.classList.contains('phone')) return;
    const size = Math.max(1.1 * least(), k * 2.6),
      x = 14,
      rows = [],
      z = PREFS.now.text;
    rows.push(
      ['launch', 'to launch'],
      ...(S.ac.some(a => SIGNS.later(S, a)) ? [['later', 'a later launch']] : []),
      ['recover', 'returning'],
      ['spare', 'spare'],
      ['stay', 'not flying'],
      ...(S.helo ? [['helo', 'helicopter']] : [])
    );
    /* (the crews' colors are those of the strip under it) */
    let y = H - 58 * z - rows.length * size * 1.45;
    for (const [key, text] of rows) {
      g.fillStyle = COL[key];
      g.fillRect(x, y - size / 2, size, size);
      if (key === 'later') {
        g.lineWidth = 1.5;
        g.strokeStyle = COL.launch;
        g.strokeRect(x + 0.75, y - size / 2 + 0.75, size - 1.5, size - 1.5);
      }
      label(text, x + size * 1.4, y, size, COL.dim, 'left');
      y += size * 1.45;
    }
  }

  return DECK.bound({
    VIEW,
    HANGAR,
    init(canvas) {
      cv = canvas;
      sized();
      g = cv.getContext('2d');
      fit();
      /* (panels come and go round it) */
      new ResizeObserver(() => cv.clientWidth && fit()).observe(cv);
    },
    fit,
    /* fingers: the plan moved by px, or made f times larger about a point; the whole of it again; how large it is */
    move,
    grow,
    whole() {
      zoom = 1;
      place();
    },
    get zoom() {
      return zoom;
    },
    /* V: { sel, group, hover: { ac } | { place }, reach, preview, next, foul, landing, clock } — what the game has
       worked out; `group`: the ids chosen together; `clock`: seconds of the page's own time, for what blinks */
    draw(S, V) {
      if (sized()) fit();
      drawDeck(S, V);
      drawHangar(S, V);
      drawPlaces(S, V);
      drawWays(S, V);
      drawAircraft(S, V);
      drawMark(S, V);
      if (SIM.weather(S).rain) drawRain(V);
      drawNotes(S);
    },
    /* what is at a point of the canvas (CSS pixels from its corner): { ac: id }, { place: id | 'HANGAR' } or null */
    pick(S, px, py) {
      const x = (px - ox) / k,
        y = (py - oy) / k,
        p = {};
      for (const a of S.ac) {
        if (a.state === 'lift') continue;
        const at = pose(S, a, p);
        if (!at) continue;
        for (const poly of TYPES.foot(a.type, at.x, at.y, at.h, at.spread, 0.6))
          if (GEOM.inside(poly, x, y)) return { ac: a.id };
      }
      if (x >= HANGAR.x0 && x <= HANGAR.x1 && y >= HANGAR.y0 && y <= HANGAR.y1) return { place: 'HANGAR' };
      let best = null,
        bd = 11 * 11;
      for (const P of DECK.places) {
        if (P.kind === 'trap') continue;
        const d = (P.x - x) * (P.x - x) + (P.y - y) * (P.y - y);
        if (d < bd) {
          bd = d;
          best = P;
        }
      }
      return best ? { place: best.id } : null;
    },
    /* the aircraft nearest to a point of the canvas and no further than r px from it, or null */
    near(S, px, py, r) {
      let best = null;
      for (const a of S.ac) {
        const at = a.state === 'lift' ? null : pose(S, a, {});
        if (!at) continue;
        const d = Math.hypot(sx(at.x) - px, sy(at.y) - py);
        if (d < r) [best, r] = [a.id, d];
      }
      return best;
    },
    /* a point of the deck on the canvas, in CSS pixels from its corner */
    screen: (x, y) => [sx(x), sy(y)],
    /* where an aircraft is drawn, in the board's meters (the hangar's bays too): { x, y } or null */
    where(S, a) {
      return pose(S, a, {});
    },
  });
})();
