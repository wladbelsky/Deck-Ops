// The deck as the ship's model needs it: tools/blender/ship*.py read tools/blender/deck.json, which this writes
// from js/deck.js. Run it with `node tools/deck_json.js` inside the image after any change to the deck;
// tests/models.spec.js fails while the file is not what the deck is now.
const fs = require('fs'),
  path = require('path');
const file = path.resolve(__dirname, 'blender', 'deck.json');

/* numbers to a tenth of a millimeter: the file is the same whoever writes it */
const r = v => Math.round(v * 1e4) / 1e4;

/* `era`: whose deck (none: today's ship) */
function make({ DECK }, era) {
  DECK.use(era);
  const D = DECK;
  return {
    BOW: D.BOW,
    STARBOARD: D.STARBOARD.map(p => p.map(r)),
    PORT: D.PORT.map(p => p.map(r)),
    LA: {
      x0: D.LA.x0,
      x1: D.LA.x1,
      half: D.LA.half,
      h: r(D.LA.h),
      y0: r(D.LA.y(0)),
      slope: r(D.LA.y(1) - D.LA.y(0)),
      touch: D.LA.touch,
      wires: D.LA.wires,
      poly: D.LA.poly.map(r),
    },
    island: D.island,
    cats: Object.values(D.cats).map(c => ({
      id: c.id,
      n: c.n,
      x: r(c.x),
      y: r(c.y),
      h: r(c.h),
      len: r(c.len),
      ex: r(c.ex),
      ey: r(c.ey),
      waist: c.waist,
    })),
    lifts: Object.values(D.lifts).map(l => ({ id: l.id, n: l.n, x0: r(l.x0), x1: r(l.x1), y0: r(l.y0), y1: r(l.y1) })),
    nodes: Object.values(D.nodes).map(n => [n.id, r(n.x), r(n.y), n.kind, r(n.h)]),
    edges: D.edges,
  };
}

module.exports = { make, file };

if (require.main === module) {
  const load = require('../tests/support/pure.js');
  fs.writeFileSync(file, JSON.stringify(make(load()), null, 1) + '\n');
  console.log('written', file);
}
