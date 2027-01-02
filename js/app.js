'use strict';
/* The game as an app: installed from the browser, it opens on the whole screen and plays without a network (sw.js,
   manifest.webmanifest). `APP.can` — the browser would install it now; `APP.install()` asks the player; `APP.on` — this
   is the installed one; `APP.changed` — called when that is another; `APP.awake(want)` — the screen stays on. Only over https: at home, from the project's own
   folder, nothing may be kept (`?sw` does it there for the tests). */
const APP = (() => {
  let ask = null;
  /* The screen stays on while `awake(true)` is said each frame: a shift is watched, and thought over, without a touch */
  let lock = null,
    asked = 0;
  function awake(want) {
    if (!navigator.wakeLock) return;
    if (!want) {
      if (lock) lock.release().catch(() => {});
      lock = null;
      return;
    }
    /* (it may be refused: a battery nearly empty) */
    if (lock || document.hidden || performance.now() < asked) return;
    asked = performance.now() + 10000;
    navigator.wakeLock.request('screen').then(
      l => {
        lock = l;
        /* (the browser lets go of it when the page is put away: asked for again when it is back) */
        l.addEventListener('release', () => {
          if (lock === l) lock = null;
          asked = 0;
        });
      },
      () => {}
    );
  }
  const me = {
    awake,
    changed: null,
    get can() {
      return !!ask;
    },
    get on() {
      return (
        matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches && !document.fullscreenElement
      );
    },
    async install() {
      if (!ask) return;
      const a = ask;
      ask = null;
      await a.prompt();
      tell();
    },
  };
  const tell = () => me.changed && me.changed();
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    ask = e;
    tell();
  });
  /* the 3D models, the sounds and some of the music are kept too, once it is an app */
  const models = () =>
    navigator.serviceWorker.ready.then(
      r => r.active && r.active.postMessage({ all: [...SOUND.offline(), ...VOICE.offline(), ...MUSIC.offline()] })
    );
  window.addEventListener('appinstalled', () => {
    ask = null;
    if (navigator.serviceWorker) models();
    tell();
  });
  if (navigator.serviceWorker && (location.protocol === 'https:' || /[?&]sw\b/.test(location.search)))
    window.addEventListener('load', () =>
      navigator.serviceWorker
        .register('sw.js', { updateViaCache: 'none' })
        .then(() => me.on && models())
        .catch(e => console.warn('No play without a network', e))
    );
  return me;
})();
