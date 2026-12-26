'use strict';
/* The board: the deck from above, drawn on a 2D canvas. It draws a state of SIM and says what is under the pointer;
   it changes nothing. Bow to the right, starboard down. */
const BOARD = (() => {
  /* m of the world the board shows: the deck, and astern of it the last minute of the approach */
  const VIEW = { x0: -80, x1: 341, y0: -52, y1: 41 };
  const COL = {
    sea: '#0d1a24',
    deck: '#3a4148',
    edge: '#59636d',
    paint: '#c9ced3',
    launch: '#e9b13c',
    stay: '#8496aa',
    recover: '#4fc4b4',
    ok: '#5fd38a',
    wait: '#e9b13c',
    bad: '#ec5f55',
    ink: '#0d1319',
    text: '#e8edf2',
    dim: '#9aa6b2',
  };
  let cv,
    g,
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
    k = Math.min(W / (VIEW.x1 - VIEW.x0), H / (VIEW.y1 - VIEW.y0));
    ox = (W - k * (VIEW.x1 - VIEW.x0)) / 2 - VIEW.x0 * k;
    oy = (H - k * (VIEW.y1 - VIEW.y0)) / 2 - VIEW.y0 * k;
  }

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
  const shown = (S, a) => (a.state === 'inbound' || a.state === 'final') && a.eta - S.t < 78;

  function drawDeck(S, V) {
    g.fillStyle = COL.sea;
    g.fillRect(0, 0, W, H);
    path(DECK.outline);
    g.fillStyle = COL.deck;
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
        : 'rgba(95,211,138,0.13)'
      : 'rgba(255,255,255,0.045)';
    g.fill();
    g.setLineDash([k * 4, k * 3]);
    g.lineWidth = 1.2;
    g.strokeStyle = V.landing ? (V.foul.length ? COL.bad : COL.ok) : 'rgba(201,206,211,0.55)';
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

    for (const l of DECK.lifts) {
      g.setLineDash([3, 3]);
      g.strokeStyle = 'rgba(201,206,211,0.3)';
      g.strokeRect(sx(l.x0), sy(l.y0), (l.x1 - l.x0) * k, (l.y1 - l.y0) * k);
      g.setLineDash([]);
    }
    const I = DECK.island;
    g.fillStyle = '#20262c';
    g.fillRect(sx(I.x0), sy(I.y0), (I.x1 - I.x0) * k, (I.y1 - I.y0) * k);
    g.strokeStyle = COL.edge;
    g.strokeRect(sx(I.x0), sy(I.y0), (I.x1 - I.x0) * k, (I.y1 - I.y0) * k);
    label('ISLAND', sx((I.x0 + I.x1) / 2), sy((I.y0 + I.y1) / 2), Math.max(8, k * 2.2), COL.dim);

    /* the catapults: the track, red while it is made ready for the next one */
    for (const id in DECK.cats) {
      const c = DECK.cats[id],
        busy = S.cat[id] > S.t;
      path([c.x - 8, c.y, c.end, c.y], true);
      g.lineWidth = Math.max(2, k * 0.7);
      g.strokeStyle = busy ? COL.bad : 'rgba(201,206,211,0.6)';
      g.stroke();
      g.lineWidth = 1;
      label(
        'CAT ' + c.n,
        sx(c.x - 2),
        sy(c.y + (c.y > 0 ? 7.5 : -7.5)),
        Math.max(8, k * 2.4),
        busy ? COL.bad : COL.dim
      );
    }
    label('LANDING AREA', sx(22), sy(DECK.LA.y(22) - 9), Math.max(8, k * 2.3), 'rgba(201,206,211,0.5)');
  }

  function drawPlaces(S, V) {
    const taken = {};
    for (const a of S.ac) if (a.at) taken[a.at] = 1;
    for (const P of DECK.places) {
      if (P.kind === 'trap') continue;
      const r = V.reach && V.reach[P.id],
        hot = V.hover && V.hover.place === P.id;
      if (taken[P.id] && !(r && hot)) continue;
      shape('fa18e', P.x, P.y, P.h, 0);
      if (r) {
        const c = r.ok ? COL.ok : r.wait ? COL.wait : COL.bad;
        g.globalAlpha = hot ? 0.45 : r.ok ? 0.16 : 0.07;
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
      if (hot || (V.reach && r && P.kind !== 'spot')) label(P.name, sx(P.x), sy(P.y), Math.max(8, k * 2.1), COL.text);
    }
    /* who has been promised a place for when it is down */
    for (const a of S.ac)
      if (a.after) {
        const P = DECK.nodes[a.after];
        shape('fa18e', P.x, P.y, P.h, 0);
        g.strokeStyle = COL.recover;
        g.globalAlpha = 0.7;
        g.setLineDash([2, 3]);
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
        label('for ' + a.modex, sx(P.x), sy(P.y), Math.max(8, k * 2.1), COL.recover);
      }
  }

  function drawWays(S, V) {
    g.lineJoin = 'round';
    for (const a of S.ac) {
      if (a.state === 'moving') {
        const tr = ROUTE.trace(a.move),
          P = DECK.nodes[a.move.to];
        path(tr, true);
        g.strokeStyle = COL[a.group];
        g.globalAlpha = 0.35;
        g.lineWidth = 1.5;
        g.stroke();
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
      path(ROUTE.trace(pv.mv), true);
      g.strokeStyle = pv.ok ? COL.ok : COL.bad;
      g.lineWidth = 2.5;
      g.setLineDash(pv.ok ? [] : [6, 5]);
      g.stroke();
      g.setLineDash([]);
      for (const o of pv.by) {
        shape(o.type, o.x, o.y, o.h, o.spread, 1.18);
        g.strokeStyle = COL.bad;
        g.lineWidth = 2.5;
        g.stroke();
      }
    }
  }

  function drawAircraft(S, V) {
    const size = Math.max(9, k * 2.9),
      p = {};
    for (const a of S.ac) {
      const air = shown(S, a);
      if (!SIM.onDeck(a) && !air) continue;
      const at = air ? approach(S, a, p) : a,
        sel = V.sel === a.id,
        foul = V.landing && V.foul.includes(a);
      shape(a.type, at.x, at.y, at.h, air ? 1 : a.spread);
      g.globalAlpha = air ? 0.75 : 1;
      g.fillStyle = COL[a.group];
      g.fill();
      g.lineWidth = sel ? 3 : foul ? 2.5 : 1;
      g.strokeStyle = sel ? '#ffffff' : foul ? COL.bad : COL.ink;
      g.stroke();
      g.globalAlpha = 1;
      label(String(a.modex), sx(at.x), sy(at.y), size, COL.ink, 'center', true);
      const cx = sx(at.x),
        cy = sy(at.y) + size * 1.05;
      if (a.state === 'hookup') {
        const f = clamp(1 - (a.until - S.t) / SIM.K.HOOKUP, 0, 1),
          w = k * 8;
        g.fillStyle = COL.ink;
        g.fillRect(cx - w / 2, cy - 2, w, 4);
        g.fillStyle = COL.text;
        g.fillRect(cx - w / 2, cy - 2, w * f, 4);
      } else if (a.state === 'ready') label(a.why ? 'HOLD' : 'READY', cx, cy, size * 0.75, COL.ink, 'center', true);
      else if (air) label(clockText(Math.ceil(at.left)), cx, sy(at.y) - k * 9, size, foul ? COL.bad : COL.text);
      else if (a.order && a.state !== 'moving')
        label(a.order.why === 'occupied' ? 'WAITS' : 'BLOCKED', cx, cy, size * 0.75, COL.ink, 'center', true);
    }
  }

  function drawNotes(S, V) {
    const n = V.next;
    if (n) {
      const left = n.eta - S.t,
        x = sx(VIEW.x0 + 3),
        y = sy(VIEW.y0 + 5),
        size = Math.max(11, k * 3.2);
      label(`Next at the ramp: ${n.modex} in ${clockText(Math.ceil(left))}`, x, y, size, COL.text, 'left');
      if (V.landing)
        label(
          V.foul.length ? 'FOUL DECK — ' + V.foul.map(a => a.modex).join(', ') : 'CLEAR DECK',
          x,
          y + size * 1.5,
          size,
          V.foul.length ? COL.bad : COL.ok,
          'left',
          true
        );
    }
    const y = sy(VIEW.y1 - 4),
      size = Math.max(10, k * 2.6);
    let x = sx(VIEW.x0 + 3);
    for (const [key, text] of [
      ['launch', 'to launch'],
      ['stay', 'not flying'],
      ['recover', 'coming back'],
    ]) {
      g.fillStyle = COL[key];
      g.fillRect(x, y - size / 2, size, size);
      label(text, x + size * 1.4, y, size, COL.dim, 'left');
      x += size * 2.2 + g.measureText(text).width;
    }
  }

  return {
    VIEW,
    init(canvas) {
      cv = canvas;
      g = cv.getContext('2d');
      fit();
    },
    fit,
    /* V: { sel, hover: { ac } | { place }, reach, preview, next, foul, landing } — what the game has worked out */
    draw(S, V) {
      drawDeck(S, V);
      drawPlaces(S, V);
      drawWays(S, V);
      drawAircraft(S, V);
      drawNotes(S, V);
    },
    /* what is at a point of the canvas (CSS pixels from its corner): { ac: id }, { place: id } or null */
    pick(S, px, py) {
      const x = (px - ox) / k,
        y = (py - oy) / k,
        p = {};
      for (const a of S.ac) {
        const air = shown(S, a);
        if (!SIM.onDeck(a) && !air) continue;
        const at = air ? approach(S, a, p) : a;
        for (const poly of TYPES.foot(a.type, at.x, at.y, at.h, air ? 1 : a.spread, 0.6))
          if (GEOM.inside(poly, x, y)) return { ac: a.id };
      }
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
    /* a point of the deck on the canvas, in CSS pixels from its corner */
    screen: (x, y) => [sx(x), sy(y)],
  };
})();
