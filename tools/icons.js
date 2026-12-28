// The game's own icon as pictures: assets/icons/*.png. Inside the Playwright image (tools/test.ps1 has its name):
//   node tools/icons.js
// An F/A-18 (js/types.js has its outline) on a piece of the deck, the landing area's red and white line beside it.
const { chromium } = require('@playwright/test'),
  path = require('path'),
  root = path.resolve(__dirname, '..');

/* `room`: how much of the picture is left free round the drawing (one that is cut to a circle by the telephone needs it) */
const draw = (size, room, round) => {
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = c.height = size;
  document.body.replaceChildren(c);
  g.scale(size / 512, size / 512);
  g.beginPath();
  g.roundRect(0, 0, 512, 512, round);
  g.clip();
  const deck = g.createLinearGradient(0, 0, 0, 512);
  deck.addColorStop(0, '#2c3840');
  deck.addColorStop(1, '#10181e');
  g.fillStyle = deck;
  g.fillRect(0, 0, 512, 512);
  /* the tie-downs */
  for (let y = 40; y < 512; y += 108)
    for (let x = 40; x < 512; x += 108) {
      g.beginPath();
      g.arc(x, y, 8, 0, 7);
      g.fillStyle = '#0a1014';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#46545e';
      g.stroke();
    }
  g.translate(256, 256);
  g.scale(1 - room, 1 - room);
  g.rotate(-0.62);
  /* the line of the landing area, and the catapult's track the aircraft stands on */
  for (let i = -7; i < 7; i++) {
    g.fillStyle = i % 2 ? '#e9edf0' : '#c33d31';
    g.fillRect(i * 66, 148, 66, 24);
  }
  g.fillStyle = '#e9b13c';
  g.fillRect(-460, -6, 920, 12);
  const o = TYPES.outline('fa18e', 1),
    k = 22;
  g.beginPath();
  for (let i = 0; i < o.length; i += 2) g.lineTo(o[i] * k + 6, o[i + 1] * k);
  g.closePath();
  g.shadowColor = 'rgba(0,0,0,.65)';
  g.shadowBlur = 26;
  g.shadowOffsetY = 16;
  g.fillStyle = '#f2f5f7';
  g.fill();
  g.shadowColor = 'transparent';
  g.lineWidth = 7;
  g.lineJoin = 'round';
  g.strokeStyle = '#10181e';
  g.stroke();
};

(async () => {
  const browser = await chromium.launch(),
    page = await browser.newPage();
  await page.setContent('<style>body{margin:0;background:none}canvas{display:block}</style>');
  for (const f of ['core', 'geom', 'types']) await page.addScriptTag({ path: path.join(root, 'js', f + '.js') });
  for (const [name, size, room, round] of [
    ['icon-192', 192, 0.05, 92],
    ['icon-512', 512, 0.05, 92],
    ['mask-512', 512, 0.24, 0],
    ['apple-180', 180, 0.1, 0],
  ]) {
    await page.setViewportSize({ width: size, height: size });
    await page.evaluate(`(${draw})(${size}, ${room}, ${round})`);
    await page
      .locator('canvas')
      .screenshot({ path: path.join(root, 'assets/icons', name + '.png'), omitBackground: true });
  }
  await browser.close();
})();
