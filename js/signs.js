'use strict';
/* What an aircraft shows over itself on deck, the same in both views: a sign, a time, bars. Reads a state of SIM;
   draws nothing. `SIGNS.of(S, a)` → { icon, tone: '' | 'ok' | 'wait' | 'bad', time, part, bars, pilot }: `part` how
   far the work is (0 … 1), `bars` its fuel and weapons when it lacks some, `pilot` false when it wants one.
   `SIGNS.serves(S, a, P)`: would what this aircraft wants be done at the place P — true, false; null: it wants
   nothing. */
const SIGNS = (() => {
  const KINDS = { spot: 1, pack: 1, bow: 1, hold: 1 };
  const left = s => clockText(Math.max(0, Math.ceil(s)));
  function of(S, a) {
    const K = SIM.K,
      air = a.state === 'inbound' || a.state === 'final' || a.state === 'hover',
      cat = (a.state === 'hookup' || a.state === 'ready') && !a.order,
      sign = (icon, tone, time, more) => ({
        icon,
        tone: tone || '',
        time: time || '',
        part: null,
        bars: null,
        pilot: true,
        ...more,
      }),
      flies = !!(a.event || a.spare);
    if (a.helo) return sign('helo', '', S.helo ? left(S.helo.until - S.t) : '');
    if (a.burn) return sign('fire', 'bad', left(S.fire ? S.fire.t0 + K.SPREAD - S.t : 0).replace('0:00', ''));
    if (air) return sign(a.emerg ? 'fuel' : '', a.emerg ? 'bad' : '', left(a.eta - S.t));
    if (a.state === 'hangar') {
      if (a.down) return sign('fix', 'bad', left(a.down.left));
      if (a.call || a.order)
        return sign('lift', a.call ? '' : 'wait', DECK.lifts[a.call] ? String(DECK.lifts[a.call].n) : '');
      return flies && !SIM.fit(a) ? sign('up', 'wait') : sign('');
    }
    if (a.state === 'spool' || a.state === 'settle')
      return sign('helo', '', '', {
        part: clamp(1 - ((a.until - S.t) * SIM.weather(S).work) / (a.state === 'spool' ? K.SPOOL : K.SETTLE), 0, 1),
      });
    if (SIM.fetching(S, a) > 1) return sign('tug', '', left(SIM.fetching(S, a)));
    if (a.state === 'trapped' && a.dead) return sign('tire', 'bad', left(a.until - S.t));
    if (cat && a.dead) return sign('engine', 'bad');
    if (a.hung > 0) return sign('arm', 'bad', '', a.hung < 1 ? { part: 1 - a.hung } : null);
    if (cat && a.spray) return sign('snow', '', left(a.spray.to - S.t));
    if (cat && a.state === 'hookup')
      return sign('cat', '', '', {
        part: clamp(1 - ((a.until - S.t) * SIM.weather(S).work * SIM.speed(S, 'cat')) / K.HOOKUP, 0, 1),
      });
    if (cat) return a.why ? sign('hold', 'wait') : sign('check', 'ok');
    if (a.down)
      return sign('fix', 'bad', S.crew.fix.some(m => m.ac === a.id && S.t >= m.until) ? left(a.down.left) : '');
    if (a.order && a.state !== 'moving')
      return sign(
        a.order.hold ? 'hold' : a.order.why === 'tractor' ? 'tug' : a.order.why === 'occupied' ? 'clock' : 'block',
        'wait'
      );
    if (a.state !== 'parked') return sign('');
    if (!a.at) return sign('hold', 'wait');
    if (!flies) return sign('');
    if (!SIM.fit(a)) return sign('', '', '', { bars: [a.fuel / K.FULL, a.arm] });
    if (SIM.heli(a) && /rotor/.test(a.why)) return sign('block', 'wait');
    return a.pilot ? sign('check', 'ok') : sign('', '', '', { pilot: false });
  }
  function serves(S, a, P) {
    if (a.helo) return null;
    if (a.hung > 0) return P.kind === 'spot';
    if (a.down && a.down.kind === 'major') return P.kind === 'lift';
    if (!a.down && !((a.event || a.spare) && !SIM.fit(a))) return null;
    if (S.fire && Math.hypot(P.x - S.ac[S.fire.ac].x, P.y - S.ac[S.fire.ac].y) < SIM.K.NEAR) return false;
    return !!KINDS[P.kind];
  }
  /* the launch it is listed for, when that is not the one the deck works for now but a later one; else 0 (an alert is
     always now) */
  function later(S, a) {
    const ev = a.event && S.events[a.event - 1];
    return ev && !ev.alert && !ev.hold && SIM.role(a) === 'launch' && a.event > S.plan.n ? SIM.no(ev) : 0;
  }
  /* does it carry ice that will have to be sprayed off: a small flake beside whatever else it shows */
  const ice = (S, a) => !a.helo && !a.spray && SIM.onDeck(a) && SIM.iced(a);
  return DECK.bound({
    ice,
    later,
    of,
    serves,
  });
})();
