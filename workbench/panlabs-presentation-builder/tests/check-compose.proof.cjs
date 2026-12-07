#!/usr/bin/env node
// The proof of check-compose (#331): the composition report that replaces the photo of every
// slide must say what the eye caught, and it must be the check that says it. Each plant is a
// scratch copy of the skill with one piece of the report cut out, and check-compose must go
// red naming the repair: the wrapped blocks unlisted, the rows unnamed, the vertical bands
// gone, the lines never written to check.json, and the report never printed. The real skill
// keeps check-compose green. Nothing tracked is touched.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { reporter, conclude, SKILL } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-compose.cjs');
const { failures, check } = reporter();

// A scratch copy of the skill whose file <name> has <from> replaced by <to>, exactly once.
function planted(name, from, to) {
  const copy = path.join(fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'check-compose-proof-')), 'skill');
  fs.cpSync(SKILL, copy, { recursive: true });
  const file = path.join(copy, name);
  const text = fs.readFileSync(file, 'utf8');
  if (text.split(from).length !== 2) throw new Error(`the plant for ${name} needs ${JSON.stringify(from)} exactly once in the file`);
  fs.writeFileSync(file, text.replace(from, () => to));
  return copy;
}

const run = (skill) => {
  const r = spawnSync('node', [ruler, skill], { encoding: 'utf8', env: process.env });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
};

const PLANTS = [
  {
    defect: 'the report reads a block whose words painted no line, so a textarea\'s text breaks it and the check has no verdict',
    file: 'compose.cjs',
    from: '.filter(([, words]) => words.length)',
    to: '',
    fix: /the check wrote no check\.json \(exit 4\)[\s\S]*the composition report broke measuring slide 2[\s\S]*left out of the report, never read/,
  },
  {
    defect: 'the report never lists a block that wraps, so the break before «de vaga» is invisible',
    file: 'compose.cjs',
    from: 'for (const b of m.wrapped.slice(0, WRAPPED_MAX)) {',
    to: 'for (const b of []) {',
    fix: /the report does not say how the planted paragraph breaks[\s\S]*make compose\.cjs list each block of two lines or more/,
  },
  {
    defect: 'the report never names a row whose blocks run different lengths, so the card a line longer passes',
    file: 'compose.cjs',
    from: 'for (const r of m.rows) out.push(',
    to: 'for (const r of []) out.push(',
    fix: /the report does not name the row of blocks that run 1, 3 and 1 lines[\s\S]*make compose\.cjs name each row of same-class blocks/,
  },
  {
    defect: 'the report never says where the head ends, so a body hanging far under the subtitle passes',
    file: 'compose.cjs',
    from: 'if (m.headEnd !== null) parts.push(`head ends y${m.headEnd}`);',
    to: '',
    fix: /the report does not give the vertical bands[\s\S]*make compose\.cjs say where the head ends/,
  },
  {
    defect: 'check.json never carries the composition lines, so the session has nothing to read but the photos',
    file: 'check.cjs',
    from: 'failures: [], hints: [], composition, ...boxes',
    to: 'failures: [], hints: [], ...boxes',
    fix: /carry no composition lines in check\.json[\s\S]*make check\.cjs write slides\[\]\.composition on every slide/,
  },
  {
    defect: 'the terminal never prints the report, so the session reads check.json to see it',
    file: 'check.cjs',
    from: "console.log('composition, as the browser painted it:');",
    to: '',
    fix: /the terminal does not carry the report before the verdict[\s\S]*make check\.cjs print "composition, as the browser painted it:"/,
  },
];

for (const one of PLANTS) {
  console.log(`   planting: ${one.defect}`);
  const copy = planted(one.file, one.from, one.to);
  const r = run(copy);
  if (check(r.code !== 0 && r.code !== null, `red: check-compose fails on the planted copy (exit ${r.code})`, `make check-compose fail when ${one.defect}`)) {
    check(one.fix.test(r.out), `named: the red says how to repair it (${one.fix})`, `make check-compose's red message match ${one.fix}, naming the repair in the imperative`);
  }
}

const clean = run(SKILL);
check(clean.code === 0, `green: check-compose passes on the real skill (exit ${clean.code})`,
  `make check-compose pass on the skill: ${clean.out.trim().split('\n').filter((l) => l.includes('✗')).join(' | ')}`);
conclude('check-compose', failures);
