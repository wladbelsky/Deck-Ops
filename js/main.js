'use strict';
/* The game as it runs in the page: the clock that drives SIM, what is chosen and pointed at, the keys and the clicks.
   ?seed=N picks the shift, ?shift=first the short one of stage 1; ?noloop leaves the clock to the tests
   (window.__t). */
const GAME = (() => {
  const query = new URLSearchParams(location.search),
    NOLOOP = query.has('noloop'),
    KIND = query.get('shift') === 'first' ? 'first' : 'cycle',
    SPEEDS = [1, 2, 4, 8];
  const G = {
    S: null,
    seed: 1,
    speed: 1,
    paused: true,
    /* the id of the chosen aircraft; what is under the pointer: { ac } | { place } */
    sel: null,
    hover: null,
    /* the launch the list shows: 0 — the one the deck works for */
    tab: 0,
    /* 'start' | 'end' | null */
    card: 'start',
    /* goes up with every order: what was worked out for the board is stale */
    rev: 0,
  };
  const V = { sel: null, hover: null, reach: null, preview: null, next: null, foul: [], landing: false, clock: 0 };
  let key = '',
    canvas,
    crunches = 0;

  function shift(seed) {
    G.seed = seed;
    G.S = SIM.create(SCENARIO[KIND](seed));
    G.paused = true;
    G.sel = G.hover = null;
    G.tab = 0;
    crunches = 0;
    G.rev++;
  }

  /* what the board needs beyond the state: worked out twice a second of the game, and when something is chosen */
  function view() {
    const S = G.S,
      place = G.hover && G.hover.place,
      k = [G.sel, place, Math.floor(S.t * 2), G.rev].join('|');
    V.sel = G.sel;
    V.hover = G.hover;
    V.clock = performance.now() / 1000;
    if (k === key) return V;
    key = k;
    V.reach = G.sel === null ? null : SIM.reach(S, G.sel);
    V.preview = G.sel !== null && place ? SIM.preview(S, G.sel, place) : null;
    V.next = SIM.next(S);
    V.foul = SIM.foul(S);
    V.landing = !!V.next && V.next.eta - S.t < 90;
    return V;
  }

  function render() {
    const S = G.S;
    if (G.sel !== null && ['airborne', 'diverted', 'stroke'].includes(S.ac[G.sel].state)) G.sel = null;
    /* a collision stops the clock: look at what has happened */
    if (S.score.crunches > crunches) {
      crunches = S.score.crunches;
      G.paused = true;
      UI.flash('Collision on deck — the clock is stopped');
    }
    if (S.over && !G.card) {
      G.card = 'end';
      UI.card('end', S);
    }
    BOARD.draw(S, view());
    UI.update(G);
  }

  function step(sec) {
    const n = Math.round(sec / SIM.DT);
    for (let i = 0; i < n && !G.S.over; i++) SIM.tick(G.S);
  }

  /* --- what the player does --- */
  function choose(id) {
    const a = G.S.ac[id];
    if (!a || a.state === 'airborne' || a.state === 'diverted' || a.state === 'lift') return;
    G.sel = G.sel === id ? null : id;
  }
  function send(place) {
    const a = G.S.ac[G.sel],
      r = SIM.order(G.S, G.sel, place);
    G.rev++;
    if (!r.ok) return UI.flash('Not possible: ' + r.why);
    if (a.order && a.state !== 'moving' && a.state !== 'hangar')
      UI.flash(`${a.modex} waits: ` + (a.order.why === 'occupied' ? 'the place is taken' : 'the way is blocked'));
    G.sel = null;
  }
  function click(px, py) {
    const p = BOARD.pick(G.S, px, py);
    if (p && p.ac !== undefined) choose(p.ac);
    else if (p && G.sel !== null) send(p.place);
    else G.sel = null;
  }
  function setSpeed(v) {
    G.speed = v;
    G.paused = false;
  }
  function holdSel() {
    const a = G.S.ac[G.sel],
      held = SIM.hold(G.S, G.sel);
    G.rev++;
    if (held) UI.flash(`${a.modex} is held — H again lets it go`);
    else if (a.state === 'moving') UI.flash(`${a.modex} goes on`);
    else if (a.order) UI.flash(`${a.modex} goes on once its way is clear`);
  }
  function closeCard(seed) {
    if (seed !== undefined) shift(seed);
    G.card = null;
    UI.card(null);
    render();
  }

  function wire() {
    const local = e => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    canvas.addEventListener('mousemove', e => (G.hover = BOARD.pick(G.S, ...local(e))));
    canvas.addEventListener('mouseleave', () => (G.hover = null));
    canvas.addEventListener('click', e => click(...local(e)));
    canvas.addEventListener('contextmenu', e => {
      e.preventDefault();
      G.sel = null;
    });
    window.addEventListener('resize', BOARD.fit);
    window.addEventListener('keydown', e => {
      if (G.card) {
        if (e.code === 'Enter' && G.card === 'start') closeCard();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        G.paused = !G.paused;
      } else if (/^Digit[1234]$/.test(e.code)) setSpeed(SPEEDS[Number(e.code[5]) - 1]);
      else if (e.code === 'Escape') G.sel = null;
      else if (G.sel === null) return;
      else if (e.code === 'KeyX') {
        SIM.cancel(G.S, G.sel);
        G.rev++;
      } else if (e.code === 'KeyH') holdSel();
      else if (e.code === 'KeyP') {
        SIM.prefer(G.S, G.sel);
        G.rev++;
      }
    });
    document.getElementById('pause').addEventListener('click', () => (G.paused = !G.paused));
    document.getElementById('speeds').addEventListener('click', e => {
      const b = e.target.closest('[data-speed]');
      if (b) setSpeed(Number(b.dataset.speed));
    });
    document.getElementById('end').addEventListener('click', () => SIM.end(G.S));
    document.getElementById('launch-head').addEventListener('click', e => {
      const b = e.target.closest('[data-ev]');
      if (b) G.tab = Number(b.dataset.ev) === G.S.plan.n ? 0 : Number(b.dataset.ev);
    });
    for (const id of ['launch-list', 'recover-list', 'crew-list'])
      document.getElementById(id).addEventListener('click', e => {
        const li = e.target.closest('li[data-id]');
        if (li) choose(Number(li.dataset.id));
      });
    document.getElementById('card').addEventListener('click', e => {
      if (e.target.id === 'card-go') closeCard();
      else if (e.target.id === 'card-again') closeCard(G.seed);
      else if (e.target.id === 'card-next') closeCard(G.seed + 1);
    });
  }

  function start() {
    canvas = document.getElementById('board');
    BOARD.init(canvas);
    shift(Number(query.get('seed')) || 1);
    wire();
    UI.card('start', G.S);
    render();
    if (NOLOOP) return;
    let last = performance.now(),
      owed = 0;
    const frame = now => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!G.paused && !G.card && !G.S.over) {
        owed += dt * G.speed;
        while (owed >= SIM.DT) {
          SIM.tick(G.S);
          owed -= SIM.DT;
          /* (a collision stops the clock at once, not a frame later) */
          if (G.S.score.crunches > crunches) owed = 0;
        }
      }
      render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  window.addEventListener('DOMContentLoaded', start);
  /* for the tests */
  window.__t = {
    G,
    step,
    render,
    /* where a place, the hangar ('HANGAR') or a point of the deck is on the page, in client pixels */
    at(x, y) {
      const r = canvas.getBoundingClientRect(),
        p =
          x === 'HANGAR'
            ? BOARD.screen((BOARD.HANGAR.x0 + BOARD.HANGAR.x1) / 2, BOARD.HANGAR.y1 - 2)
            : BOARD.screen(x, y);
      return [r.left + p[0], r.top + p[1]];
    },
    /* where an aircraft is drawn, in client pixels */
    ac(id) {
      const r = canvas.getBoundingClientRect(),
        w = BOARD.where(G.S, G.S.ac[id]),
        p = BOARD.screen(w.x, w.y);
      return [r.left + p[0], r.top + p[1]];
    },
  };
  return { G };
})();
