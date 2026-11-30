#!/usr/bin/env node
// The proof of check-reference (#280), three plants on scratch copies of the proof deck,
// context-economy -- the tracked deck and its approved captures are never touched:
//   1 one token's colour swapped on slide 2 (the accent, which paints its big number):
//     the comparison goes red naming slide 2 alone, the share of its area and the box
//   2 a ceiling registered for a slide that measures zero: red, saying to drop the entry
//   3 a ceiling registered without its reason: red, saying to write the reason
// and the real deck stays green against its approved captures. Then, without a plant, a
// machine without the headless shell (HOME pointed at an empty folder, so Playwright's
// cache is not there): the comparison does not run and says so out loud -- exit 3, NOT
// COMPARED, the command that installs the shell -- and run.sh turns that exit red (the
// review of #271: a layer that cannot run never passes in silence).
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { proofCase, conclude } = require('./proof_driver.cjs');

const RULER = path.join(__dirname, 'check-reference.cjs');
const DECK = path.resolve(__dirname, '..', 'decks', 'context-economy');
const SOURCE = path.join(DECK, 'source.html');
const APPROVED = path.join(DECK, 'approved');
const CEILINGS = path.join(APPROVED, 'ceilings.json');

// A planted approved folder: the real captures, with ceilings.json replaced.
function plantCeilings(dir, ceilings) {
  const approved = path.join(dir, 'approved');
  fs.mkdirSync(approved);
  for (const f of fs.readdirSync(APPROVED)) {
    if (f.endsWith('.png')) fs.copyFileSync(path.join(APPROVED, f), path.join(approved, f));
  }
  const planted = path.join(approved, 'ceilings.json');
  fs.writeFileSync(planted, `${JSON.stringify(ceilings, null, 2)}\n`);
  return planted;
}

const failures = [
  ...proofCase({
    ruler: RULER,
    real: SOURCE,
    defect: 'slide 2 paints with the accent token swapped for a blue',
    args: (target) => [target, APPROVED],
    plant(dir) {
      const source = fs.readFileSync(SOURCE, 'utf8');
      const second = source.indexOf('<section class="slide"', source.indexOf('<section class="slide"') + 1);
      const planted = path.join(dir, 'source.html');
      fs.writeFileSync(planted, `${source.slice(0, second)}<section style="--accent:#4F8DF7" class="slide"${source.slice(second + '<section class="slide"'.length)}`);
      return planted;
    },
    fix: /slide 2 differs from approved\/02\.png on [\d.]+% of its area \(ceiling 0%\), inside x \d+-\d+, y \d+-\d+\n\s+→ restore what changed inside that box[\s\S]*RED -- slide\(s\) 2$/m,
  }),
  ...proofCase({
    ruler: RULER,
    real: CEILINGS,
    defect: 'ceilings.json keeps a ceiling for slide 1, which matches its capture exactly',
    args: (target) => [SOURCE, path.dirname(target)],
    green: false,
    plant: (dir) => plantCeilings(dir, { ...JSON.parse(fs.readFileSync(CEILINGS, 'utf8')), 1: { percent: 0.5, why: 'a stale reason' } }),
    fix: /slide 1 matches approved\/01\.png exactly, yet ceilings\.json gives it 0\.5%\n\s+→ drop slide 1 from ceilings\.json/,
  }),
  ...proofCase({
    ruler: RULER,
    real: CEILINGS,
    defect: 'ceilings.json gives slide 2 a ceiling without saying why',
    args: (target) => [SOURCE, path.dirname(target)],
    green: false,
    plant: (dir) => plantCeilings(dir, { ...JSON.parse(fs.readFileSync(CEILINGS, 'utf8')), 2: { percent: 5 } }),
    fix: /ceilings\.json gives slide 2 a ceiling with no reason\n\s+→ write in "why" what makes slide 2 differ/,
  }),
];

console.log('   planting: a machine without the headless shell the captures were taken with');
const home = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'check-reference-home-'));
const bare = spawnSync('node', [RULER, SOURCE], { encoding: 'utf8', env: { ...process.env, HOME: home } });
const said = `${bare.stdout || ''}${bare.stderr || ''}`;
const loud = bare.status === 3 && /NOT COMPARED/.test(said) && /npx playwright install chromium-headless-shell/.test(said);
console.log(loud ? '   ✓ no shell: exit 3, NOT COMPARED, naming the command that installs it'
  : `   ✗ no shell: exit ${bare.status}, ${said.trim().split('\n').pop()}\n     → make check-reference exit 3 and print NOT COMPARED with \`npx playwright install chromium-headless-shell\` when ~/.cache/ms-playwright has no headless shell`);
if (!loud) failures.push('no shell');
conclude('check-reference', failures);
