// What the game sounds like, recorded out of the page itself in real time, to be listened to:
//   node tools/sound/record.js <out folder> [scene ...]
// VIDEO=1: the picture as well, the 3D deck alone, without the page's panels — of the game as it is played: under ?noloop,
// which the others use, the sea stands still. One scene at a time, or the picture jerks. Then, for any player:
//   ffmpeg -i raid.webm -vf fps=30,scale=1280:720,setsar=1 -c:v libx264 -profile:v main -g 30 -pix_fmt yuv420p
//     -c:a aac -movflags +faststart raid.mp4
// Each scene is a page of its own, and they run at the same time. Writes <scene>.webm (sound only) and <scene>.png.
const fs = require('fs'),
  path = require('path'),
  { chromium } = require('@playwright/test');
const [out, ...want] = process.argv.slice(2),
  BASE = process.env.BASE || 'http://127.0.0.1:8789';
/* what is waited for, how long before it and after it, and where one stands: cam(az, el, d, x, z) */
const SCENES = {
  launch: {
    wait: S => S.ac.find(a => a.state === 'hookup' && a.until - S.t < 11 && a.type !== 'e2d'),
    sec: 26,
    cam: [-125, 14, 70, 190, -10],
  },
  landing: {
    wait: S => S.ac.find(a => a.state === 'inbound' && a.eta - S.t < 12),
    sec: 26,
    cam: [-115, 10, 60, 95, 0],
  },
  /* the one with propellers */
  hawkeye: {
    wait: S => S.ac.find(a => a.state === 'inbound' && a.eta - S.t < 12 && a.type === 'e2d'),
    sec: 21,
    cam: [-115, 10, 60, 95, 0],
  },
  deck: { wait: S => S.t > 150 && S.ac.some(a => a.tug), sec: 24, cam: [-140, 22, 150, 190, 0] },
  /* nobody moves: the sea, the wind and the ship alone, from where a shift begins */
  sea: { wait: () => true, still: true, sec: 20, cam: [-132, 23, 330, 170, 0] },
  side: { wait: () => true, still: true, sec: 20, cam: [-60, 4, 60, 300, -30] },
  /* an attack on the ship, seen from over the deck; a night's fire is the same sound */
  rain: {
    wait: S => S.t > 60,
    query: '&rain',
    act: S => (S.wx.sea = 2),
    still: true,
    sec: 20,
    cam: [-125, 14, 70, 190, -10],
  },
  raid: {
    wait: S => S.t > 5,
    act: S => {
      /* (stopped where the rules stop them: 1250 m off by a missile, 420 m by the guns) */
      const shot = (s, hit, sam) => ({
        at: S.t + s,
        t: S.t + s - (hit ? 0 : sam ? 4.63 : 1.56),
        hit,
        sam,
        dx: 0,
        b: 0.2,
        what: '',
        name: '',
        id: '',
      });
      S.raid = {
        t: S.t + 15,
        side: 1,
        x: 200,
        shots: [shot(15, false, true), shot(19, false, false), shot(23, true, false)],
        told: false,
        i: 0,
      };
    },
    still: true,
    sec: 32,
    cam: [-120, 12, 150, 190, 0],
  },
  /* … and from off her starboard bow, where the guns and the missiles of that side are */
  side_raid: {
    wait: S => S.t > 5,
    act: S => {
      /* (stopped where the rules stop them: 1250 m off by a missile, 420 m by the guns) */
      const shot = (s, hit, sam) => ({
        at: S.t + s,
        t: S.t + s - (hit ? 0 : sam ? 4.63 : 1.56),
        hit,
        sam,
        dx: 0,
        b: 0.2,
        what: '',
        name: '',
        id: '',
      });
      S.raid = {
        t: S.t + 15,
        side: 1,
        x: 200,
        shots: [shot(15, false, true), shot(19, false, false), shot(23, true, false)],
        told: false,
        i: 0,
      };
    },
    still: true,
    sec: 32,
    cam: [48, 7, 190, 200, 20],
  },
  /* … on the ship of the 1960s: her guns are single and large; the last of the three is a torpedo */
  raid60: {
    query: '&ship=60',
    wait: S => S.t > 5,
    act: S => {
      /* (stopped where the rules stop them: 1250 m off by a missile, 420 m by the guns) */
      const shot = (s, hit, sam) => ({
        at: S.t + s,
        t: S.t + s - (hit ? 0 : sam ? 4.63 : 1.56),
        hit,
        sam,
        dx: 0,
        b: 0.2,
        torp: hit,
        what: '',
        name: '',
        id: '',
      });
      S.raid = {
        t: S.t + 15,
        side: 1,
        x: 200,
        shots: [shot(15, false, true), shot(19, false, false), shot(23, true, false)],
        told: false,
        i: 0,
      };
    },
    still: true,
    sec: 32,
    cam: [-120, 12, 150, 190, 0],
  },
  fire: {
    wait: S => S.t > 5,
    act: S => {
      const a = S.ac.find(a => a.state === 'parked' && a.at && a.x > 100);
      DECK3D.cam(-130, 14, 45, a.x, a.y);
      S.fire = { ac: a.id, t0: S.t, left: 99, spread: false };
      S.alarm++;
      S.log.push({ t: S.t, text: 'FIRE ON DECK: move nearby aircraft away', tone: 'bad' });
    },
    still: true,
    sec: 16,
    cam: [-130, 14, 60, 128, 30],
  },
  /* the music under it: calm, a fire at 14 s, an attack at 26 s, quiet again from 50 s (sooner than in the game) */
  music: {
    wait: S => S.t > 5,
    music: true,
    act: S => {
      const at = (s, f) => setTimeout(f, s * 1000);
      Object.assign(MUSIC.HOLD, { battle: 0, low: 1 });
      at(13, () => {
        const a = S.ac.find(a => a.state === 'parked');
        S.fire = { ac: a.id, t0: S.t, left: 500 };
        S.alarm++;
        SIM.say(S, `FIRE ON DECK: ${a.modex} at ${a.at}. Move nearby aircraft away`, 'bad');
      });
      at(25, () => {
        const shot = (s, hit, sam) => ({
          at: S.t + s,
          t: S.t + s - (hit ? 0 : sam ? 4.63 : 1.56),
          hit,
          sam,
          dx: 0,
          b: 0.2,
          what: '',
          name: '',
          id: '',
        });
        S.fire = null;
        S.raid = {
          t: S.t + 12,
          side: 1,
          x: 200,
          shots: [shot(12, false, true), shot(16, false, false), shot(20, true, false)],
          told: true,
          i: 0,
        };
      });
      at(49, () => (S.raid = S.fire = null));
    },
    sec: 72,
    cam: [-120, 12, 150, 190, 0],
  },
  /* the voices over all the rest, music and all: landings, and then an attack */
  talk: {
    wait: S => S.ac.find(a => a.state === 'inbound' && a.eta - S.t < 24 && a.type !== 'e2d'),
    music: true,
    act: S => {
      const shot = (s, hit, sam) => ({
        ...{ at: S.t + s, t: S.t + s - (hit ? 0 : sam ? 4.63 : 1.56), hit, sam },
        ...{ dx: 0, b: 0.2, what: '', name: '', id: '' },
      });
      setTimeout(() => {
        S.raid = {
          ...{ t: S.t + 16, side: 1, x: 200, told: false, i: 0 },
          shots: [shot(16, false, true), shot(20, false, false), shot(24, true, false)],
        };
      }, 48000);
    },
    sec: 86,
    cam: [-115, 14, 120, 120, 0],
  },
  plan: { wait: S => S.ac.find(a => a.state === 'ready' && !a.why), sec: 24, board: true },
};

async function record(browser, name) {
  const Q = SCENES[name],
    video = !!process.env.VIDEO && !Q.board,
    page = await browser.newPage({ viewport: video ? { width: 1600, height: 1130 } : { width: 1280, height: 720 } });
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
    `${BASE}/index.html?${video ? '' : 'noloop&'}sound=1&seed=3&hard=0&events=2&gl=webgl2&view=${Q.board ? 'board' : '3d'}${Q.query || ''}`
  );
  await page.waitForFunction(b => window.__t && (b || DECK3D.ready), !!Q.board, { timeout: 60000 });
  if (video) {
    await page.evaluate(() => __t.menu('new'));
    await page.click('#card-go');
    await page.waitForFunction(() => !__t.G.card, null, { timeout: 20000 });
  } else await page.mouse.click(5, 5);
  const data = await page.evaluate(
    async ([wait, sec, cam, still, act, video, music]) => {
      const G = __t.G,
        ready = eval('(' + wait + ')');
      Object.assign(G, { card: null, paused: false, speed: 1 });
      const play = n => {
        for (let i = 0; i < n; i++) {
          if (!still && Math.round(G.S.t * 10) % 5 === 0) HANDLER.play(G.S);
          SIM.tick(G.S);
        }
      };
      for (let i = 0; i < 20000 && !ready(G.S); i++) play(1);
      if (cam) DECK3D.cam(...cam);
      document.body.classList.remove('menu');
      let last = performance.now(),
        owed = 0,
        stopped = 0,
        end = false;
      const loop = () => {
        if (end) return;
        const now = performance.now();
        owed += Math.min(0.5, (now - last) / 1000);
        last = now;
        while (owed >= SIM.DT) {
          if (!video) play(1);
          owed -= SIM.DT;
        }
        if (!video) G.part = owed / SIM.DT;
        if (!video) __t.render();
        /* (an alarm stops the clock: the player reads it, and goes on) */
        if (!G.paused) stopped = now;
        else if (now - stopped > 1300) G.paused = false;
        if (!video) SOUND.frame(G, false);
        if (!video) VOICE.frame(G, false);
        if (!video && music) {
          MUSIC.frame(G, false);
          const l = MUSIC.last;
          if (l && l !== window.__last) (window.__turns = window.__turns || []).push((window.__last = l));
        }
        setTimeout(loop, 15);
      };
      loop();
      /* (the files are read) */
      await new Promise(r => setTimeout(r, 1500));
      const seen = video ? document.getElementById('deck3d').captureStream(30).getVideoTracks() : [],
        rec = new MediaRecorder(new MediaStream([...seen, ...window.__tap.getAudioTracks()]), {
          audioBitsPerSecond: 192000,
          videoBitsPerSecond: 14000000,
        }),
        parts = [];
      rec.ondataavailable = e => parts.push(e.data);
      rec.start();
      const t0 = performance.now(),
        diary = [];
      SOUND.heed = (name, gain) =>
        diary.push(`${((performance.now() - t0) / 1000).toFixed(1)} ${name} ${gain.toFixed(2)}`);
      const since = SOUND.ctx.currentTime;
      if (act) setTimeout(() => eval('(' + act + ')')(G.S), 1000);
      await new Promise(r => setTimeout(r, sec * 1000));
      await new Promise(r => ((rec.onstop = r), rec.stop()));
      end = true;
      const b = new Uint8Array(await new Blob(parts).arrayBuffer());
      let s = '';
      for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
      return {
        sound: btoa(s),
        once: SOUND.played,
        said: VOICE.spoken.map(
          s => `${(s.t - since).toFixed(1)}-${(s.end - since).toFixed(1)} ${s.who}.${s.key}${s.n || ''}`
        ),
        diary,
        turns: music && window.__turns,
        now: SOUND.now.map(v => `${v.name} ${v.gain.toFixed(2)}`),
        bad: SOUND.files.filter(f => f.bad),
      };
    },
    [String(Q.wait), Q.sec, Q.cam, Q.still, Q.act ? String(Q.act) : '', video, !!Q.music]
  );
  fs.writeFileSync(path.join(out, name + '.webm'), Buffer.from(data.sound, 'base64'));
  await page.screenshot({ path: path.join(out, name + '.png') });
  console.log(name, data.diary.join(' | '));
  if (data.said.length) console.log(name, 'SAID', data.said.join(' | '));
  if (data.turns) console.log(name, 'one piece for another (bars):', JSON.stringify(data.turns));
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
