'use strict';
/* The game as an app: installed from the browser, it opens on the whole screen and plays without a network (sw.js,
   manifest.webmanifest). `APP.can` — the browser would install it now; `APP.install()` asks the player; `APP.on` — this
   is the installed one; `APP.changed` — called when that is another. Only over https: at home, from the project's own
   folder, nothing may be kept (`?sw` does it there for the tests). */
const APP = (() => {
  let ask = null;
  const me = {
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
  /* the 3D models are kept too, once it is an app */
  const models = () => navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage('models'));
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
