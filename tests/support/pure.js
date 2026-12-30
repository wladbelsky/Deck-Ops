// The game's rules run in Node, without a page: → { DECK, TYPES, GEOM, ROUTE, SIM, SCENARIO, … }.
// Math.random and Date throw there: the rules have their own stream of chance and their own clock.
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const root = path.resolve(__dirname, '..', '..', 'js'),
  FILES = [
    'core',
    'geom',
    'types',
    'types-60',
    'deck',
    'ship-now',
    'ship-60',
    'route',
    'sim',
    'mission',
    'operation',
    'surge',
    'sandbox',
    'scenario',
    'school',
    'campaign',
    'home',
    'handler',
    'tow',
    'rain',
    'save',
    'stats',
    'daily',
    'speed',
    'icons',
    'signs',
    'catcrew',
    'loss',
  ],
  NAMES = [
    'DEG',
    'wrap',
    'chance',
    'clockText',
    'GEOM',
    'TYPES',
    'DECK',
    'ROUTE',
    'SIM',
    'SURGE',
    'SANDBOX',
    'SCENARIO',
    'SCHOOL',
    'HANDLER',
    'TOW',
    'RAIN',
    'SAVE',
    'STATS',
    'DAILY',
    'SPEED',
    'ICON',
    'SIGNS',
    'CATCREW',
    'LOSS',
    'MISSION',
    'OPERATION',
    'CAMPAIGN',
    'HOME',
  ];

/* load({ fast: true }): in Node's own context, with its own Math and Date — several times faster (in a bare context
   every `Math.…` is looked up through the context's global), for the tools that play thousands of days */
const source = () =>
  FILES.map(f => fs.readFileSync(path.join(root, f + '.js'), 'utf8').replace(/^'use strict';/, '')).join('\n;');

module.exports = function load(opt) {
  if (opt && opt.fast) return new Function(`'use strict'; ${source()}\n; return { ${NAMES.join(', ')} };`)();
  const math = Object.create(Math);
  math.random = () => {
    throw new Error('Math.random in a pure file');
  };
  const ctx = vm.createContext({
      console,
      Math: math,
      Date: function () {
        throw new Error('Date in a pure file');
      },
    }),
    code = source();
  return vm.runInContext(`(() => { 'use strict'; ${code}\n; return { ${NAMES.join(', ')} }; })()`, ctx);
};
