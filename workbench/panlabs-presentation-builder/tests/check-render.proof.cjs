// The proof of check-render (#275), and of the three promises of the render check's
// frame that no deck can plant. Each plant lives in scratch, outside the repository.
//
//   1 A DECK THAT FAILS. Slide 3 of the smoke deck shows an image fetched over https:,
//     and check-render goes red quoting the failure and its repair (proof_driver's prove).
//   2 A NEW RULER IS ONE FILE, FOUND BY SCAN, AND A HINT NEVER MOVES THE EXIT CODE. A
//     scratch copy of the skill gets one file more, a hint ruler, and nothing else; the
//     check finds it, lists what it points at under hints, and still exits 0. Its other
//     half, the proof beside it, is found the same way: run.sh lists tests/rulers/.
//   3 NO BROWSER IS ITS OWN CONDITION. With no Chrome or Chromium findable, the check
//     exits 3 -- not 1, it is not a failure -- writes no verdict, and names what it
//     looked for.
//   4 THE STEPS ARE COUNTED AS THE DECK BUILDS THEM (#283): an expected.json that names
//     another slide built by steps reddens the deck, naming both counts.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { prove, proofCase, rulerCase, conclude, plantInSlide, SKILL, SMOKE } = require('./proof_driver.cjs');

const scratch = () => fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'check-render-proof-'));

// 1
prove({
  ruler: path.join(__dirname, 'check-render.cjs'),
  real: SMOKE,
  defect: 'slide 3 of the smoke deck shows an image fetched over https:',
  plant: (dir) => {
    const deck = path.join(dir, 'smoke');
    fs.mkdirSync(deck);
    fs.copyFileSync(path.join(path.dirname(SMOKE), 'expected.json'), path.join(deck, 'expected.json'));
    const planted = plantInSlide(fs.readFileSync(SMOKE, 'utf8'), 3, '<img class="planted" src="https://example.invalid/planted.png" alt="">');
    fs.writeFileSync(path.join(deck, 'source.html'), planted);
    return path.join(deck, 'source.html');
  },
  fix: /failure · remote-request · slide 3 · [^\n]*https:\/\/example\.invalid\/planted\.png[\s\S]*→ repair what each failure names/,
});

const failures = [];
const check = (ok, message, repair) => {
  console.log(ok ? `   ✓ ${message}` : `   ✗ ${message}\n     → ${repair}`);
  if (!ok) failures.push(message);
};

// 2
const HINT_RULER = `// A hint ruler planted by check-render.proof.cjs: points at any slide carrying data-planted-hint.
module.exports = {
  output: 'hint',
  repair: 'nothing to repair: this ruler only exists inside the proof',
  inSlide: function (slide) { return Boolean(slide.querySelector('[data-planted-hint]')); },
  judge: ({ slides }) => slides.filter((s) => s.measured).map((s) => ({ slide: s.n, place: '[data-planted-hint]', measure: 'planted' })),
};
`;
const files = (root) => fs.readdirSync(root, { recursive: true }).filter((f) => fs.statSync(path.join(root, f)).isFile()).sort();
const copy = path.join(scratch(), 'skill');
fs.cpSync(SKILL, copy, { recursive: true });
fs.writeFileSync(path.join(copy, 'rulers', 'planted-hint.cjs'), HINT_RULER);
const added = files(copy).filter((f) => !files(SKILL).includes(f));
const touched = files(SKILL).filter((f) => !fs.readFileSync(path.join(SKILL, f)).equals(fs.readFileSync(path.join(copy, f))));
check(added.length === 1 && added[0] === path.join('rulers', 'planted-hint.cjs') && !touched.length,
  'a new ruler is one file: the copy of the skill differs by rulers/planted-hint.cjs alone',
  `keep the plant to one added file (added: ${added.join(', ') || 'none'}; changed: ${touched.join(', ') || 'none'})`);
failures.push(...rulerCase({
  skill: copy,
  ruler: 'planted-hint',
  output: 'hints',
  defect: 'slide 2 carries the mark the planted hint ruler points at',
  plant: (source) => plantInSlide(source, 2, '<span data-planted-hint></span>'),
  expect: { slide: 2, measure: /^planted$/ },
}));

// 3
const bare = scratch();
fs.writeFileSync(path.join(bare, 'source.html'), fs.readFileSync(SMOKE));
const built = spawnSync('python3', [path.join(SKILL, 'assemble.py'), path.join(bare, 'source.html')], { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
const home = path.join(bare, 'empty-home');
fs.mkdirSync(home);
const blind = spawnSync(process.execPath, [path.join(SKILL, 'check.cjs'), path.join(bare, 'deck.html')],
  { encoding: 'utf8', env: { PATH: path.join(bare, 'no-bin'), HOME: home, CHROME_BIN: '' } });
const said = `${blind.stdout || ''}${blind.stderr || ''}`;
check(built.status === 0 && blind.status === 3 && !fs.existsSync(path.join(bare, 'photos', 'check.json')),
  `no browser: the check exits ${blind.status} (expected 3, never 1) and writes no verdict`,
  'make check.cjs exit 3 before photographing when findChrome() finds nothing -- the deck is not reviewed, which is not a failure');
check(/not reviewed: no Chrome or Chromium[\s\S]*CHROME_BIN[\s\S]*PATH[\s\S]*cache/.test(said),
  'no browser: the message names what it looked for and found missing',
  `make the no-browser message name CHROME_BIN, the PATH and the browser caches it searched (it said: ${said.trim().slice(0, 160)})`);

// 4 (#283) THE STEPS ARE COUNTED AS THE DECK BUILDS THEM. The smoke deck's expected.json
// names slide 3 where the deck builds slide 5 by steps, and check-render goes red saying
// both counts and how to correct either.
failures.push(...proofCase({
  ruler: path.join(__dirname, 'check-render.cjs'),
  real: path.join(path.dirname(SMOKE), 'expected.json'),
  defect: 'the smoke deck\'s expected.json names slide 3 built by steps, where the deck builds slide 5',
  plant: (dir) => {
    const deck = path.join(dir, 'smoke');
    fs.mkdirSync(deck);
    fs.copyFileSync(SMOKE, path.join(deck, 'source.html'));
    const expected = JSON.parse(fs.readFileSync(path.join(path.dirname(SMOKE), 'expected.json'), 'utf8'));
    expected.steps = { 2: 2, 3: 2 };
    fs.writeFileSync(path.join(deck, 'expected.json'), `${JSON.stringify(expected, null, 2)}\n`);
    return path.join(deck, 'expected.json');
  },
  args: (target) => [path.join(path.dirname(target), 'source.html')],
  fix: /check\.json counts steps on slides 2 \(2\), 5 \(2\), expected\.json on slides 2 \(2\), 3 \(2\)[\s\S]*correct "steps" in expected\.json/,
  green: false,
}));

conclude('check-render', failures);
