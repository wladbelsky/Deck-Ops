// A plain handler that plays a shift by itself, for the tests: call it every half second of the game.
//  - whoever is not flying and stands on the landing area goes to a place at the edge, off it;
//  - every aircraft of the launch is sent to the catapult with the shorter queue;
//  - every returning aircraft, once it has stopped, goes to the farthest place on the bow it can reach.
const BOW = ['B4', 'B8', 'B3', 'B7', 'B2', 'B6', 'B1', 'B5'],
  SIDE = ['S221', 'F66', 'S210', 'S200', 'S168', 'S128', 'S98', 'F87', 'F77', 'F56', 'F45'];

module.exports = function bot(G, S) {
  const { SIM, DECK } = G,
    launch = S.ac.filter(a => a.group === 'launch'),
    promised = new Set();
  for (const a of S.ac) {
    if (a.order) promised.add(a.order.to);
    if (a.after) promised.add(a.after);
    if (a.move) promised.add(a.move.to);
    if (a.at) promised.add(a.at);
  }
  for (const a of S.ac) {
    if (a.group !== 'stay' || a.state !== 'parked' || a.order) continue;
    const P = DECK.nodes[a.at];
    if (P.kind !== 'pack' && P.id[0] !== 'P') continue;
    const r = SIM.reach(S, a.id),
      to = SIDE.find(p => r[p] && r[p].ok && !promised.has(p));
    if (to) {
      SIM.order(S, a.id, to);
      promised.add(to);
    }
  }
  for (const a of launch) {
    if (a.state !== 'parked' || a.order) continue;
    const queue = c =>
      S.ac.filter(o => {
        const to = (o.order && o.order.to) || (o.move && o.move.to) || o.at;
        return to === c || (to === DECK.cats[c].hold && o.order && o.order.to === c);
      }).length;
    SIM.order(S, a.id, queue('C1') <= queue('C2') ? 'C1' : 'C2');
  }
  for (const a of S.ac) {
    if (a.group !== 'recover' || a.state !== 'parked' || a.at !== 'T') continue;
    if (a.order && a.order.why !== 'blocked') continue;
    const r = SIM.reach(S, a.id),
      to = BOW.find(p => r[p] && r[p].ok && !promised.has(p));
    if (to && !(a.order && a.order.to === to)) {
      SIM.order(S, a.id, to);
      promised.add(to);
    }
  }
};
