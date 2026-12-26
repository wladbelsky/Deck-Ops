// The game's rules run in Node, without a page: → { DECK, TYPES, GEOM, ROUTE, SIM, SCENARIO, … }.
// Math.random and Date throw there: the rules have their own stream of chance and their own clock.
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const root = path.resolve(__dirname, '..', '..', 'js'),
  FILES = ['core', 'geom', 'types', 'deck', 'route', 'sim', 'scenario'],
  NAMES = ['DEG', 'wrap', 'chance', 'clockText', 'GEOM', 'TYPES', 'DECK', 'ROUTE', 'SIM', 'SCENARIO'];

module.exports = function load() {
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
    code = FILES.map(f => fs.readFileSync(path.join(root, f + '.js'), 'utf8').replace(/^'use strict';/, '')).join(
      '\n;'
    );
  return vm.runInContext(`(() => { 'use strict'; ${code}\n; return { ${NAMES.join(', ')} }; })()`, ctx);
};
