// Repository consistency: the cache-buster, the script order documented in CLAUDE.md, the comment rule, the formatting
const fs = require('fs'),
  path = require('path');
const { test, expect } = require('@playwright/test');
const root = path.resolve(__dirname, '..'),
  read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('every script and stylesheet carries the same cache-buster, the one CLAUDE.md names', () => {
  const html = read('index.html'),
    tags = [...html.matchAll(/(?:src|href)="((?:js\/|style)[^"]+)"/g)].map(m => m[1]),
    vs = tags.map(t => (t.match(/\?v=(\d+)$/) || [])[1]);
  expect(tags.length).toBeGreaterThan(5);
  expect(vs.every(Boolean), 'every tag has ?v=N: ' + tags.join(' ')).toBe(true);
  expect(new Set(vs).size, 'one version on all tags').toBe(1);
  expect(read('CLAUDE.md')).toContain('Current: `v=' + vs[0] + '`');
});
test('CLAUDE.md lists the scripts in the order index.html loads them', () => {
  const order = [...read('index.html').matchAll(/src="js\/([\w./-]+)\.js/g)].map(m => m[1]);
  expect(read('CLAUDE.md')).toContain('`' + order.join(' → ') + '`');
});
test('the rules know nothing of the page', () => {
  for (const f of [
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
    'stats',
    'daily',
    'tow',
  ]) {
    /* (what is only said does not count: an operation may be called Closed Window) */
    const code = read(`js/${f}.js`)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
    expect(code, f).not.toMatch(
      /\b(document|(?<!launch )window|performance|requestAnimationFrame|Math\.random|Date)\b/
    );
  }
});
/* A ship is a file (js/ship-*.js): the rest asks it. What is left is today's ship's own: the shifts of the first two
   stages, the lessons, the studio's one aircraft */
test('no place of a ship is named outside its own file', () => {
  const NAME = /'(?:[BCEFHKPS]\d{1,3}|T\d{2,3})'/,
    files = fs.readdirSync(path.join(root, 'js')).filter(f => !/^(ship-|school|coach|lessons|icons)/.test(f)),
    bad = [];
  for (const f of files)
    read('js/' + f)
      .replace(/\n  (first|cycle)\(seed\) \{[\s\S]*?\n  \},/g, m => m.replace(/[^\n]/g, ''))
      .split(/\r?\n/)
      .forEach((l, i) => NAME.test(l) && !/at: 'K1',$/.test(l) && bad.push(`${f}:${i + 1} ${l.trim()}`));
  expect(bad).toEqual([]);
});
/* A `// note` put in the middle of a line hides the rest of it from the interpreter (the sibling projects lost code so
   some ten times). A comment goes on a line of its own, or at a line's end. */
test('no statement is hidden behind a line comment', () => {
  const bad = [],
    files = ['js', 'tests', 'tests/support', 'tools'].flatMap(d =>
      fs
        .readdirSync(path.join(root, d))
        .filter(f => f.endsWith('.js'))
        .map(f => d + '/' + f)
    );
  for (const f of files) {
    read(f)
      .split('\n')
      .forEach((l, n) => {
        const t = l.trim();
        if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
        for (const m of l.matchAll(/(?<![:'"`/])\/\/[ \t]/g)) {
          const tail = l.slice(m.index + m[0].length);
          if (
            /;\s*(const |let |if \(|for \(|this\.|return |[A-Za-z_.]+\([^)]*\);)/.test(tail) ||
            /(\b(if|for|while) \(|[A-Za-z_\]\)] [-+*\/]?= ).*;\s*$/.test(tail) ||
            /\b(await )?[A-Za-z_$][\w$.]*\(.*\)\s*;\s*$/.test(tail) ||
            /\b(continue|break)\s*;/.test(tail) ||
            /\b(const|let) [A-Za-z_$][\w$]* = /.test(tail)
          ) {
            bad.push(`${f}:${n + 1}`);
            break;
          }
        }
      });
  }
  expect(bad).toEqual([]);
});
/* the code is formatted by Prettier: tools/format.ps1 puts a file right */
test('every script is formatted as tools/format.ps1 leaves it', async () => {
  const prettier = require('prettier'),
    dirs = ['js', 'tests', 'tests/support', 'tools'],
    files = [
      ...dirs.flatMap(d => fs.readdirSync(path.join(root, d)).map(f => d + '/' + f)),
      'playwright.config.js',
      'sw.js',
    ],
    bad = [];
  for (const f of files.filter(f => f.endsWith('.js'))) {
    const file = path.join(root, f);
    if ((await prettier.getFileInfo(file, { ignorePath: path.join(root, '.prettierignore') })).ignored) continue;
    const options = await prettier.resolveConfig(file);
    if (!(await prettier.check(read(f), { ...options, filepath: file }))) bad.push(f);
  }
  expect(bad, 'run tools/format.ps1').toEqual([]);
});

test('American spelling everywhere: the game, its code and its documents', () => {
  /* (written so that this file does not find itself) */
  const british =
    /colou[r]|gre[y]|centr[e]|(?:kilo|centi|milli|\b)metr[e]|armou[r]|harbou[r]|neighbou[r]|behaviou[r]|favou[r]|honou[r]|defenc[e]|licenc[e]|\btyr[e]|fuell[ei]|modell[ei]|levell[ei]|cancell[ei]|travell[ei]|labell[ei]|signall[ei]|learn[t]\b|burn[t]\b|toward[s]\b|(?:organ|real|recogn|custom|util|optim)is[ei]/i;
  const found = [];
  const look = dir => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const name = path.posix.join(dir, e.name);
      if (e.isDirectory()) {
        if (!/^(\.|node_modules|lib|assets|review|test-results|playwright-report)/.test(e.name)) look(name);
      } else if (/\.(js|css|html|md|py|ps1)$/.test(e.name))
        fs.readFileSync(path.join(root, name), 'utf8')
          .split('\n')
          .forEach((line, i) => british.test(line) && found.push(`${name}:${i + 1} ${line.match(british)[0]}`));
    }
  };
  look('.');
  expect(found).toEqual([]);
});

/* (the loading screen once said "${H.name}" to the player) */
test('nothing to be filled in stands in a plain string', () => {
  const found = [];
  for (const f of fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'))) {
    /* what is left of a line without its templates (they may hold strings, and those templates again) */
    read('js/' + f)
      .split('\n')
      .forEach((l, i) => {
        if (/^\s*'[^'`]*\$\{[^'`]*'\s*[+,;)]?\s*$/.test(l)) found.push(`${f}:${i + 1}`);
      });
  }
  expect(found).toEqual([]);
});
