// What the game sounds like, recorded out of the page itself in real time, to be listened to:
//   node tools/sound/record.js <out folder> [scene ...]
// Each scene is a page of its own, and they run at the same time. Writes <scene>.webm (sound only) and <scene>.png.
const fs = require('fs'),
  path = require('path'),
  { chromium } = require('@playwright/test');
const [out, ...want] = process.argv.slice(2),
  BASE = process.env.BASE || 'http://127.0.0.1:8789';
/* what is waited for, how long before it and after it, and where one stands: cam(az, el, d, x, z) */
const SCENES = {
  launch: {
    wait: S => S.ac.find(a => a.state === 'ready' && !a.why && a.type !== 'e2d'),
    sec: 26,
    cam: [-125, 14, 70, 190, -10],
  },
  landing: {
    wait: S => S.ac.find(a => a.state === 'inbound' && a.eta - S.t < 12),
    sec: 26,
    cam: [-115, 10, 60, 95, 0],
  },
  deck: { wait: S => S.t > 150 && S.ac.some(a => a.tug), sec: 24, cam: [-140, 22, 150, 190, 0] },
  plan: { wait: S => S.ac.find(a => a.state === 'ready' && !a.why), sec: 24, board: true },
};

async function record(browser, name) {
  const Q = SCENES[name],
    page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => console.log(name, 'ERROR', e.message));
  /* whatever goes to the loudspeakers goes to a recorder as well */
  await page.addInitScript(() => {
    const join = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to === this.context.destination) {
        const tap = this.context.createMediaStreamDestination();
        join.call(this, tap);
        window.__tap = tap.stream;
      }
      return join.call(this, to, ...rest);
    };
  });
  await page.goto(
    `${BASE}/index.html?noloop&sound=1&seed=3&hard=0&events=2&gl=webgl2&view=${Q.board ? 'board' : '3d'}`
  );
  await page.waitForFunction(b => window.__t && (b || DECK3D.ready), !!Q.board, { timeout: 60000 });
  await page.mouse.click(5, 5);
  const data = await page.evaluate(
    async ([wait, sec, cam]) => {
      const G = __t.G,
        ready = eval('(' + wait + ')');
      Object.assign(G, { card: null, paused: false, speed: 1 });
      const play = n => {
        for (let i = 0; i < n; i++) {
          if (Math.round(G.S.t * 10) % 5 === 0) HANDLER.play(G.S);
          SIM.tick(G.S);
        }
      };
      for (let i = 0; i < 20000 && !ready(G.S); i++) play(1);
      if (cam) DECK3D.cam(...cam);
      document.body.classList.remove('menu');
      let last = performance.now(),
        owed = 0,
        end = false;
      const loop = () => {
        if (end) return;
        const now = performance.now();
        owed += Math.min(0.5, (now - last) / 1000);
        last = now;
        while (owed >= SIM.DT) {
          play(1);
          owed -= SIM.DT;
        }
        G.part = owed / SIM.DT;
        __t.render();
        SOUND.frame(G, false);
        setTimeout(loop, 15);
      };
      loop();
      /* (the files are read) */
      await new Promise(r => setTimeout(r, 1500));
      const rec = new MediaRecorder(window.__tap, { audioBitsPerSecond: 160000 }),
        parts = [];
      rec.ondataavailable = e => parts.push(e.data);
      rec.start();
      await new Promise(r => setTimeout(r, sec * 1000));
      await new Promise(r => ((rec.onstop = r), rec.stop()));
      end = true;
      const b = new Uint8Array(await new Blob(parts).arrayBuffer());
      let s = '';
      for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
      return {
        sound: btoa(s),
        once: SOUND.played,
        now: SOUND.now.map(v => `${v.name} ${v.gain.toFixed(2)}`),
        bad: SOUND.files.filter(f => f.bad),
      };
    },
    [String(Q.wait), Q.sec, Q.cam]
  );
  fs.writeFileSync(path.join(out, name + '.webm'), Buffer.from(data.sound, 'base64'));
  await page.screenshot({ path: path.join(out, name + '.png') });
  console.log(name, JSON.stringify(data.once), data.now.join(', '), JSON.stringify(data.bad));
  await page.close();
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--use-angle=d3d11', '--enable-gpu', '--mute-audio'],
  });
  await Promise.all(
    (want.length ? want : Object.keys(SCENES)).map(n =>
      record(browser, n).catch(e => console.log(n, 'FAILED', e.message))
    )
  );
  await browser.close();
})();
