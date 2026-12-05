// The render check's frame, judged on a tracked deck (#275).
//
//   node check-render.cjs <deck>/source.html [<skill-dir>]      expected.json beside it
//
// <skill-dir> is the skill tree to run, the real one by default; a proof that plants a
// defect in the skill's own text passes a scratch copy of it.
//
// Runs the seam the skill runs -- assemble the source, then the skill's check.cjs on the
// deck -- in a scratch folder under OUTPUT_DIR, never beside the tracked source, and
// measures what the check promises whatever its rulers say:
//   - the check exits 0 with no failure: a reference deck hands over clean. The red quotes
//     each failure as the check printed it (ruler, slide, place, measure) and its repair
//   - check.json carries one entry per slide, numbered in order, each with its failures
//     and its hints, as many as expected.json's "slides"
//   - the contact sheets sit beside the photos: one sheet-N.png per nine slides, each a
//     PNG three tiles wide
//   - (#283) the slides check.json counts as built by steps, with their advances, are the
//     ones expected.json's "steps" names (none when it names none), and each carries the
//     photo of its beat zero beside the photos
//   - the deck is byte-identical after the check: the check never edits it
//   - (#329) the exit codes SKILL.md's "Checar o render" lists are the ones check.cjs
//     exits with: a code the check emits and the sentence does not list is a code a
//     session meets with no instruction
//
// Deliberately not measured here: what any one ruler finds. Each ruler's proof, under
// tests/rulers/, plants its own defect and owns that.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { renderCheck, entriesOf, SKILL } = require('./proof_driver.cjs');

const SHEET_WIDTH = 12 + 3 * (640 + 12);
let reds = 0;
const pass = (message) => console.log(`   ✓ ${message}`);
const red = (message, fix) => { reds += 1; console.log(`   ✗ ${message}\n     → ${fix}`); };
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

function pngSize(file) {
  const b = fs.readFileSync(file);
  if (b.length < 24 || b.toString('latin1', 1, 4) !== 'PNG') return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

// The exit codes check.cjs emits, read from its own process.exit calls (a code from 100 up
// is a signal's, not the check's), against the ones SKILL.md lists after "veredito:".
function exitCodes(skill) {
  const emitted = new Set();
  for (const m of fs.readFileSync(path.join(skill, 'check.cjs'), 'utf8').matchAll(/process\.exit\(([^;]*)\);/g)) {
    for (const n of m[1].match(/\b\d+\b/g) || []) if (Number(n) < 100) emitted.add(Number(n));
  }
  const section = (fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8').split(/^### Checar o render$/m)[1] || '').split(/^### /m)[0];
  const line = section.split('\n').find((l) => l.includes('O código de saída é o veredito:'));
  const listed = new Set(line ? line.split('veredito:')[1].split(';').map((p) => (p.trim().match(/^\d+/) || [])[0]).filter(Boolean).map(Number) : []);
  return { emitted: [...emitted].sort(), listed: [...listed].sort() };
}

function main() {
  const arg = process.argv[2];
  if (!arg || !fs.existsSync(arg)) {
    console.log('usage: node check-render.cjs <deck>/source.html -- name a deck source that exists, with expected.json beside it');
    process.exit(2);
  }
  const source = path.resolve(arg);
  const skill = process.argv[3] ? path.resolve(process.argv[3]) : SKILL;
  const name = path.basename(path.dirname(source));
  const expected = JSON.parse(fs.readFileSync(path.join(path.dirname(source), 'expected.json'), 'utf8'));
  const work = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `check-render-${name}-`));

  const codes = exitCodes(skill);
  const unlisted = codes.emitted.filter((c) => !codes.listed.includes(c));
  if (unlisted.length || codes.listed.some((c) => !codes.emitted.includes(c))) {
    red(`check.cjs exits with ${codes.emitted.join(', ')} and SKILL.md's "Checar o render" lists ${codes.listed.join(', ') || 'none'}`,
      `make the sentence "O código de saída é o veredito: ..." in SKILL.md § Checar o render list every code check.cjs exits with, each as "N <when>" between semicolons${unlisted.length ? ` -- add ${unlisted.join(', ')}` : ''}`);
    return finish(name);
  }
  pass(`the exit codes SKILL.md lists are the ones check.cjs emits (${codes.emitted.join(', ')})`);

  let before = null;
  const run = renderCheck(skill, work, fs.readFileSync(source, 'utf8'), { onAssembled: (deck) => { before = sha(deck); } });
  const { result } = run;
  if (!result) {
    red(`the check wrote no check.json (exit ${run.code}): ${run.out.trim().split('\n').slice(-2).join(' | ')}`,
      'make check.cjs photograph the deck and write photos/check.json beside the photos');
    return finish(name);
  }

  // A deck plants warning boxes on purpose when expected.json's "marks" names them (#329):
  // the assembly-warning ruler fails exactly those, slide by slide, and nothing else fails.
  const failed = entriesOf(result, 'failures');
  const marks = expected.marks || {};
  const boxes = {};
  for (const e of failed.filter((f) => f.ruler === 'assembly-warning')) boxes[e.slide] = (boxes[e.slide] || 0) + 1;
  const tally = (counts) => JSON.stringify(Object.entries(counts).filter(([, n]) => n).sort((a, b) => a[0] - b[0]));
  const planted = Object.values(marks).some((n) => n);
  const failing = run.out.split('\n').filter((l) => /^failure · |^ {2}→ /.test(l));
  if (run.code !== (planted ? 1 : 0) || failed.some((f) => f.ruler !== 'assembly-warning') || tally(boxes) !== tally(planted ? marks : {})) {
    red(`the check failed the deck with ${result.verdict.failures} failure(s), exit ${run.code}${planted ? `, expected.json marks warning boxes on ${tally(marks)}` : ''}:\n${failing.map((l) => `       ${l}`).join('\n')}`,
      planted ? 'the only failure this deck may carry is the assembly-warning on each slide expected.json marks, as many as it marks -- repair the rest, or correct "marks" if the deck changed on purpose'
        : 'repair what each failure names, at its slide and place -- a reference deck hands over clean');
  } else pass(planted ? `exit 1, and the only failures are the warning boxes expected.json marks (${failed.length})` : `no failure, exit 0 (${result.verdict.hints} hint(s))`);

  const numbered = result.slides.every((s, i) => s.n === i + 1 && Array.isArray(s.failures) && Array.isArray(s.hints));
  if (result.slides.length !== expected.slides || !numbered) {
    red(`check.json carries ${result.slides.length} slide entr(ies)${numbered ? '' : ' out of order or without failures and hints lists'}, expected ${expected.slides}`,
      'make check.cjs write one entry per slide, in order, each with its failures and its hints');
  } else pass(`one entry per slide, ${expected.slides} in order`);

  const photos = path.join(work, 'photos');
  const told = (pairs) => (pairs.length ? `slides ${pairs.map(([n, k]) => `${n} (${k})`).join(', ')}` : 'no slide');
  const counted = result.slides.filter((s) => s.steps).map((s) => [String(s.n), s.steps]);
  const declared = Object.entries(expected.steps || {}).sort((a, b) => a[0] - b[0]);
  if (JSON.stringify(counted) !== JSON.stringify(declared)) {
    red(`check.json counts steps on ${told(counted)}, expected.json on ${told(declared)}`,
      'make check.cjs record each slide\'s advances from the stage\'s deck.steps -- or, if the deck changed on purpose, correct "steps" in expected.json');
  } else pass(`steps counted as expected.json names them (${told(counted)})`);
  const unshot = result.slides.filter((s) => s.steps && !(s.zero && fs.existsSync(path.join(photos, s.zero))));
  if (unshot.length) {
    red(`slide(s) ${unshot.map((s) => s.n).join(', ')} built by steps carry no photo of beat zero beside the photos`,
      'make check.cjs put a slide built by steps back at beat zero with the stage\'s deck.beat(0), and photograph it as NN-0.png beside NN.png');
  } else if (counted.length) pass(`a photo of beat zero beside each slide built by steps (${result.slides.filter((s) => s.steps).map((s) => s.zero).join(', ')})`);

  const sheets = fs.readdirSync(photos).filter((f) => /^sheet-\d+\.png$/.test(f)).sort();
  const want = Math.ceil(expected.slides / 9);
  const sizes = sheets.map((f) => pngSize(path.join(photos, f)));
  if (sheets.length !== want || sizes.some((s) => !s || s.width !== SHEET_WIDTH)) {
    red(`${sheets.length} contact sheet(s) beside the photos (${sheets.join(', ') || 'none'}), expected ${want}, each ${SHEET_WIDTH} px wide`,
      'make check.cjs lay the photos out nine to a sheet, three across, and write each sheet-N.png beside them');
  } else pass(`${want} contact sheet(s) beside the photos`);

  if (before !== sha(run.deck)) {
    red('the deck changed while the check ran', 'make check.cjs only read deck.html and write into its photos folder');
  } else pass('the deck is byte-identical after the check');
  return finish(name);
}

function finish(name) {
  if (reds) {
    console.log(`check-render ${name}: RED (${reds})`);
    process.exit(1);
  }
  console.log(`check-render ${name}: green`);
}

main();
