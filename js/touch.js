'use strict';
/* Fingers (stage T1). The mouse keeps its own ways: nothing here hears it.
   `TOUCH.watch(el, on)` — what fingers do on an element, told as gestures: `tap(x, y)`, `hold(x, y)` (a finger that
   stays, no tap comes of it), `drag(dx, dy)` (one finger), `pinch(f, x, y, dx, dy)` (two: so many times further apart,
   about that point, which has gone so far). x, y: CSS pixels from the element's corner. `on.click`: the element's own
   clicks still count (a map with things to click).
   `TOUCH.tips(el)` — a finger that stays on something with a `title` shows what it says: there is no hovering.
   `TOUCH.used` — a finger has touched the page; `TOUCH.able` — it may come to that (`?touch` says so anywhere).
   `TOUCH.shape()` puts on the body what the styles go by: `fingers`, and `phone` when the page is as low as a telephone's;
   `TOUCH.phone`, `TOUCH.upright` — a telephone, and one that is held upright. */
const TOUCH = (() => {
  /* px a finger may wander and still tap; ms until it is a finger that stays */
  const NEAR = 10,
    LONG = 430;
  const finger = e => e.pointerType === 'touch' || e.pointerType === 'pen';
  const me = {
    used: false,
    able: matchMedia('(pointer: coarse)').matches || /[?&]touch\b/.test(location.search),
    phone: false,
    upright: false,
    watch,
    tips,
    shape,
  };
  /* (a telephone's shorter side, CSS px: a tablet's is 700 and more) */
  const LOW = 520;
  function shape() {
    const on = me.able || me.used;
    me.phone = on && Math.min(innerWidth, innerHeight) <= LOW;
    me.upright = me.phone && innerHeight > innerWidth;
    document.body.classList.toggle('fingers', on);
    document.body.classList.toggle('phone', me.phone);
    document.body.classList.toggle('upright', me.upright);
  }
  /* the first finger on a page that was not known to be touched */
  const first = () => {
    if (me.used) return;
    me.used = true;
    shape();
    if (me.change) me.change();
  };

  function watch(el, on) {
    const at = new Map();
    /* 'tap' until it is something else: 'drag', 'pinch', 'done' (nothing more comes of these fingers) */
    let what = '',
      timer = 0,
      last = null;
    const spot = e => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const two = () => {
      const [a, b] = [...at.values()];
      return { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    const over = e => {
      const p = at.get(e.pointerId);
      if (!p) return;
      clearTimeout(timer);
      at.delete(e.pointerId);
      if (what === 'tap' && e.type === 'pointerup' && on.tap) on.tap(p.x, p.y);
      /* (one finger left of two: it neither turns nor taps) */
      what = at.size ? 'done' : '';
    };
    el.addEventListener('pointerdown', e => {
      if (!finger(e)) return;
      first();
      const [x, y] = spot(e);
      at.set(e.pointerId, { x, y, x0: x, y0: y });
      /* (told of a finger that leaves the element, too) */
      if (!on.click) el.setPointerCapture(e.pointerId);
      clearTimeout(timer);
      if (at.size === 1) {
        what = 'tap';
        timer = setTimeout(() => {
          if (what !== 'tap' || !on.hold) return;
          what = 'done';
          if (navigator.vibrate) navigator.vibrate(15);
          on.hold(x, y);
        }, LONG);
      } else if (at.size === 2) {
        what = 'pinch';
        last = two();
      } else what = 'done';
    });
    el.addEventListener('pointermove', e => {
      const p = at.get(e.pointerId);
      if (!p) return;
      const [x, y] = spot(e),
        dx = x - p.x,
        dy = y - p.y;
      if (what === 'tap') {
        if (Math.hypot(x - p.x0, y - p.y0) < NEAR) return;
        clearTimeout(timer);
        what = 'drag';
      }
      p.x = x;
      p.y = y;
      if (what === 'drag' && on.drag) on.drag(dx, dy);
      else if (what === 'pinch') {
        const now = two();
        if (on.pinch) on.pinch(now.d / last.d, now.x, now.y, now.x - last.x, now.y - last.y);
        last = now;
      }
    });
    el.addEventListener('pointerup', over);
    el.addEventListener('pointercancel', over);
    /* no mouse is played after the fingers: no click, no pointer left hovering */
    el.addEventListener('touchend', e => (!on.click || moved) && e.cancelable && e.preventDefault(), {
      passive: false,
    });
    let moved = false;
    el.addEventListener('pointerdown', e => finger(e) && at.size === 1 && (moved = false));
    el.addEventListener('pointermove', () => (moved = moved || what === 'drag' || what === 'pinch'));
  }

  function tips(root) {
    const tip = document.createElement('div');
    tip.id = 'tip';
    tip.hidden = true;
    root.append(tip);
    let timer = 0,
      from = null,
      over = null,
      shown = 0;
    const words = t => {
      for (let e = t; e && e !== root && e.getAttribute; e = e.parentNode) {
        const own =
          e.getAttribute('data-tip') ||
          e.getAttribute('title') ||
          [...e.children].filter(c => c.tagName === 'title').map(c => c.textContent)[0];
        if (own) return own;
      }
      return '';
    };
    const hide = () => {
      clearTimeout(timer);
      tip.hidden = true;
      tip.classList.remove('hover');
    };
    root.addEventListener(
      'pointerdown',
      e => {
        hide();
        me.tipped = false;
        if (!finger(e)) return;
        first();
        const text = words(e.target);
        if (!text) return;
        from = [e.clientX, e.clientY];
        timer = setTimeout(() => {
          /* (the keys are no use to a finger) */
          tip.textContent = text.replace(/ \((?:Space|Esc|[A-Z0-9])\)$/, '');
          tip.hidden = false;
          me.tipped = true;
          shown = performance.now();
          const r = tip.getBoundingClientRect();
          tip.style.left = clamp(from[0] - r.width / 2, 8, innerWidth - r.width - 8) + 'px';
          tip.style.top = (from[1] - r.height - 26 > 8 ? from[1] - r.height - 26 : from[1] + 34) + 'px';
        }, LONG);
      },
      true
    );
    root.addEventListener(
      'pointermove',
      e => finger(e) && from && tip.hidden && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > NEAR && hide(),
      true
    );
    /* a mouse over a sign with no words (`data-tip`): the same, a moment later */
    root.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse') return;
      const b = e.target.closest && e.target.closest('[data-tip]');
      if (!b) return tip.classList.contains('hover') && hide();
      if (tip.classList.contains('hover') && !tip.hidden && over === b) return;
      hide();
      over = b;
      timer = setTimeout(() => {
        tip.textContent = b.dataset.tip;
        tip.hidden = false;
        tip.classList.add('hover');
        const r = tip.getBoundingClientRect(),
          q = b.getBoundingClientRect();
        tip.style.left = clamp(q.left + q.width / 2 - r.width / 2, 8, innerWidth - r.width - 8) + 'px';
        tip.style.top = q.bottom + 8 + 'px';
      }, 250);
    });
    /* it stays for as long as the finger does, and a little longer to be read */
    for (const k of ['pointerup', 'pointercancel'])
      root.addEventListener(
        k,
        () => {
          clearTimeout(timer);
          if (!tip.hidden) timer = setTimeout(hide, Math.max(400, 1600 - (performance.now() - shown)));
        },
        true
      );
    /* a finger that has read what a button says has not pressed it */
    root.addEventListener(
      'click',
      e => {
        if (!me.tipped) return;
        me.tipped = false;
        e.preventDefault();
        e.stopPropagation();
      },
      true
    );
    root.addEventListener('contextmenu', e => me.used && e.preventDefault());
  }
  return me;
})();
