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
//   5 THE CHECK IS A CONTRACT (#329), SIX PROMISES ITS SKILL TEXT MAKES:
//     5a  a Node without a WebSocket is NOT REVIEWED (exit 3), and the message says Node 22
//     5b  a slide that hangs the page is NO VERDICT (exit 4) inside a minute, naming the slide
//     5c  a data: image whose text holds http:// (an svg's xmlns) loads, and is not blocked
//     5d  a request that would leave the machine never reaches it: a local server hears nothing
//     5e  check.json carries the repair on every entry, and a resource that fails to load is
//         placed on the slide that names it
//     5f  the exit codes SKILL.md lists are the ones check.cjs emits
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { prove, proofCase, rulerCase, conclude, plantInSlide, renderCheck, entriesOf, gist, SKILL, SMOKE } = require('./proof_driver.cjs');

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

// 5a (#329) A NODE WITHOUT A WEBSOCKET. Node 22 ships the global the check drives Chrome
// through; with the flag below Node 24 behaves as the Node before it. The check must say so
// before it opens a browser, and as NOT REVIEWED (3), the one condition the SKILL.md sends a
// session to hand the deck over for: broken for a reason no fix of the deck changes.
const oldNode = spawnSync(process.execPath, ['--no-experimental-websocket', path.join(SKILL, 'check.cjs'), path.join(bare, 'deck.html'), path.join(bare, 'photos-old-node')],
  { encoding: 'utf8', timeout: 90000, killSignal: 'SIGTERM' });
const oldSaid = `${oldNode.stdout || ''}${oldNode.stderr || ''}`;
check(oldNode.status === 3 && /Node 22/.test(oldSaid) && !fs.existsSync(path.join(bare, 'photos-old-node', 'check.json')),
  `no WebSocket in Node: the check exits ${oldNode.status} (expected 3) and names Node 22`,
  `make check.cjs test typeof WebSocket before it launches Chrome, and exit 3 with a message that says Node 22 or newer (it said: ${gist(oldSaid)})`);

// 5b (#329) A SLIDE THAT HANGS THE PAGE. A script that never returns on slide 2 stops the
// page, and Chrome stops answering. The check used to wait forever, silent; it must give up
// inside a minute with exit 4 and say which slide stopped the page.
const stuck = scratch();
fs.writeFileSync(path.join(stuck, 'source.html'), plantInSlide(fs.readFileSync(SMOKE, 'utf8'), 2, '<script>while (true) {}</script>'));
spawnSync('python3', [path.join(SKILL, 'assemble.py'), path.join(stuck, 'source.html')], { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
const hangStart = Date.now();
const hung = spawnSync(process.execPath, [path.join(SKILL, 'check.cjs'), path.join(stuck, 'deck.html')], { encoding: 'utf8', timeout: 90000, killSignal: 'SIGTERM' });
const hungFor = (Date.now() - hangStart) / 1000;
const hungSaid = `${hung.stdout || ''}${hung.stderr || ''}`;
check(hung.status === 4 && hungFor < 60,
  `a slide that hangs the page: the check exits ${hung.status} (expected 4) after ${hungFor.toFixed(0)} s (expected under 60)`,
  'give every command to Chrome a deadline in cdp.cjs, and make check.cjs turn the expired one into exit 4 -- a check that never answers is worse than one that says it broke');
check(/slide 2\b/.test(hungSaid) && /no verdict/.test(hungSaid),
  'a slide that hangs the page: the message says no verdict and names slide 2',
  `make the message name the slide the page stopped on (it said: ${gist(hungSaid)})`);

// 5c (#329) A DATA: IMAGE WITH http:// IN ITS TEXT. An svg written as text carries its
// xmlns, and the old blocklist matched "http://" anywhere in a URL: the image was blocked
// without a word and the photo showed it broken. Hidden, so the plant moves nothing else.
const SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Crect width='40' height='40' fill='%23c00'/%3E%3C/svg%3E";
const loaded = renderCheck(SKILL, path.join(scratch(), 'data-image'), plantInSlide(fs.readFileSync(SMOKE, 'utf8'), 3,
  `<img src="${SVG}" alt="" style="display:none" onload="if (!this.naturalWidth) console.error('planted: the data image has no width')" onerror="console.error('planted: the data image did not load')">`));
const brokenImage = entriesOf(loaded.result, 'failures').filter((e) => /planted: the data image/.test(String(e.measure)));
check(loaded.result && !brokenImage.length && loaded.code === 0,
  `a data: image whose text holds http:// loads on the photographed page (check exit ${loaded.code})`,
  `make check.cjs let data: URLs through whatever they contain: block by scheme (Fetch.enable with patterns that start at the scheme), not Network.setBlockedURLs, which matches http:// anywhere in the URL (${brokenImage.map((e) => e.measure).join(' | ') || 'no check.json'})`);

// 5d (#329) A REQUEST THAT WOULD LEAVE THE MACHINE NEVER DOES. A server on this machine
// stands for the network; the deck asks it for an image and for a script's fetch, and the
// check must list the request and block it before it arrives.
const heard = path.join(scratch(), 'heard.log');
const portFile = `${heard}.port`;
const server = spawn(process.execPath, ['-e', `
  const fs = require('fs');
  const http = require('http');
  const s = http.createServer((q, r) => { fs.appendFileSync(process.argv[1], q.url + '\\n'); r.end('x'); });
  s.listen(0, '127.0.0.1', () => fs.writeFileSync(process.argv[2], String(s.address().port)));
`, heard, portFile], { stdio: 'ignore' });
for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
const port = fs.existsSync(portFile) ? fs.readFileSync(portFile, 'utf8').trim() : null;
let sent;
try {
  sent = renderCheck(SKILL, path.join(scratch(), 'blocked'), plantInSlide(fs.readFileSync(SMOKE, 'utf8'), 3,
    `<img src="http://127.0.0.1:${port}/planted.png" alt="" style="display:none"><script>fetch('http://127.0.0.1:${port}/planted-fetch').catch(() => {});</script>`));
} finally {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
  server.kill();
}
const arrived = fs.existsSync(heard) ? fs.readFileSync(heard, 'utf8').trim() : '';
const listed = entriesOf(sent && sent.result, 'failures').filter((e) => e.ruler === 'remote-request' && /planted\.png/.test(String(e.measure)));
check(port && sent && sent.result && listed.length === 1 && !arrived,
  `a request out of the deck is listed and never arrives (listed ${listed.length}, the server heard ${arrived ? JSON.stringify(arrived) : 'nothing'})`,
  `make check.cjs block every http, https, ws, wss and ftp request before it leaves, and keep listing it for the remote-request ruler`);

// 5e (#329) THE REPAIR ON EVERY ENTRY, THE SLIDE ON EVERY RESOURCE. The SKILL.md says each
// entry carries the repair; check.json carried it once per ruler. And an image that is
// missing was placed on "the deck": the entry now names the slide whose markup asks for it.
const missing = renderCheck(SKILL, path.join(scratch(), 'missing'), plantInSlide(fs.readFileSync(SMOKE, 'utf8'), 4,
  '<img src="planted-missing.png" alt="" style="display:none">'));
const absent = entriesOf(missing.result, 'failures').filter((e) => e.ruler === 'script-error' && /planted-missing\.png/.test(`${e.place} ${e.measure}`));
check(missing.result && absent.length === 1 && absent[0].slide === 4,
  `an image that fails to load is placed on slide ${absent[0] ? absent[0].slide : 'none'} (expected 4)`,
  'make check.cjs find the slide whose markup holds the file name of a resource that failed to load, as slideOfLine does for a script error');
const unrepaired = [];
let judged = 0;
for (const { result } of [sent, missing]) {
  for (const list of ['failures', 'hints']) {
    for (const e of entriesOf(result, list)) {
      judged += 1;
      const ruler = result.rulers.find((r) => r.name === e.ruler);
      if (!ruler || e.repair !== ruler.repair) unrepaired.push(`${e.ruler} slide ${e.slide}`);
    }
  }
}
check(judged > 0 && !unrepaired.length,
  `check.json carries the repair on every one of its ${judged} entries, the ruler's own`,
  `copy the ruler's repair into each entry check.cjs writes to slides[].failures and hints and to document (without one: ${unrepaired.join(', ') || 'no entry to judge'})`);

// 5f (#329) THE EXIT CODES SKILL.md LISTS. check-render.cjs reads check.cjs's own
// process.exit calls against the sentence in SKILL.md § Checar o render; the plant is a copy
// of the skill whose sentence forgot code 2, which check.cjs emits when the deck is missing.
failures.push(...proofCase({
  ruler: path.join(__dirname, 'check-render.cjs'),
  real: path.join(SKILL, 'SKILL.md'),
  defect: 'the sentence of exit codes in SKILL.md forgets the code 2',
  plant: (dir) => {
    const copy = path.join(dir, 'skill');
    fs.cpSync(SKILL, copy, { recursive: true });
    const text = fs.readFileSync(path.join(copy, 'SKILL.md'), 'utf8');
    const planted = text.replace(/; 2 [^;.]*/, '');
    fs.writeFileSync(path.join(copy, 'SKILL.md'), planted);
    return path.join(copy, 'SKILL.md');
  },
  args: (target) => [SMOKE, path.dirname(target)],
  fix: /check\.cjs exits with 0, 1, 2, 3, 4 and SKILL\.md[\s\S]*lists 0, 1, 3, 4[\s\S]*add 2/,
  green: false,
}));

conclude('check-render', failures);
