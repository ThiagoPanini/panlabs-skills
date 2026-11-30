// The proof driver of panlabs-presentation-builder's suite (#274): the four assertions
// every check-<x>.proof makes, written once and imported, never copied.
//
//   prove({ ruler, real, defect, plant, fix })
//
//   ruler   the check-<x>.cjs under proof, run as a command -- the same seam run.sh uses
//   real    the tracked corpus file the ruler is green on
//   defect  one line saying what the plant breaks
//   plant   (dir) => path of a planted copy written inside dir, a scratch folder outside
//           the repository; the real corpus is never touched
//   fix     a RegExp the red output must match: the message that names the repair
//
// The four assertions, in order, each one meaningless without the one before:
//   1 planted   the planted copy really differs from the real corpus
//   2 red       the ruler exits non-zero on the planted copy
//   3 named     the red output names its own fix (matches `fix`)
//   4 green     the ruler exits zero on the real corpus
//
// Two options serve a ruler whose corpus is the skill itself, not a deck (check-stage,
// #277): args (target) => the ruler's argv, default [target], so the target can be a
// file of a scratch copy of the skill and the ruler run on that copy; and green: false,
// which leaves assertion 4 to one case when a proof plants several defects with the same
// real corpus. proofCase(opts) makes the assertions and returns what failed; prove(opts)
// makes them and exits with the verdict.
//
// THE RENDER CHECK'S RULERS (#275) live in the skill, one file each under its rulers/
// folder, and each one's proof lives here, tests/rulers/<name>.proof.cjs, with the same
// name. A ruler proof plants through the seam the skill itself uses -- assemble the
// source, then check the deck -- and makes the same four assertions in the check's terms:
//
//   proveRuler({ ruler, output, defect, plant, expect, skill })
//
//   ruler   the ruler's name: its file name under the skill's rulers/, without .cjs
//   output  'failures' or 'hints' -- the one list the ruler must accuse in
//   defect  one line saying what the plant breaks
//   plant   (source) => the smoke deck's source text with the defect planted in it
//   expect  { slide, measure }: the slide the entry must name (null for the deck as a
//           whole) and a RegExp the entry's measure must match
//   skill   the skill tree to run; default the real one. A proof that plants a RULER, not
//           a deck, passes a scratch copy of the skill with the ruler written into it
//
//   1 planted   the planted source really differs from the smoke deck's
//   2 accused   on the planted deck the check lists the ruler in `output` and never in the
//               other list, and exits 1 for a failure, 0 for a hint: a hint never moves
//               the exit code
//   3 named     the entry names the expected slide, a place and a matching measure, and
//               the printed report carries the ruler's repair
//   4 clean     on the smoke deck itself the check lists nothing from the ruler, exit 0
//
// rulerCase(opts) makes the four assertions and returns what failed; proveRuler(opts)
// makes them and exits with the verdict. clean: false leaves assertion 4 out, for a ruler
// the smoke deck itself earns (hint_driver's hintCase). plantInSlide(source, n, html) is
// the usual plant; changeSlide(source, n, change) is what it and hint_driver's withSlide
// and withNote are made of. reporter() and gist(out) are the check and the quoted line
// every case here prints with, exported so a driver beside this one does not copy them.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');
const SMOKE = path.resolve(__dirname, '..', 'decks', 'smoke', 'source.html');

function runRuler(ruler, args) {
  const r = spawnSync('node', [ruler, ...args], { encoding: 'utf8', env: process.env });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}

// One assertion printed, ✓ or ✗ with its repair; `failures` collects the ✗.
function reporter() {
  const failures = [];
  const check = (ok, message, repair) => {
    console.log(ok ? `   ✓ ${message}` : `   ✗ ${message}\n     → ${repair}`);
    if (!ok) failures.push(message);
    return ok;
  };
  return { failures, check };
}

function proofCase({ ruler, real, defect, plant, fix, args = (target) => [target], green = true }) {
  const name = path.basename(ruler, '.cjs');
  const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `${name}-proof-`));
  const { failures, check } = reporter();

  console.log(`   planting: ${defect}`);
  const planted = plant(dir);
  const differs = fs.existsSync(planted) && !fs.readFileSync(planted).equals(fs.readFileSync(real));
  if (check(differs, 'planted: the copy carries the defect', `make the plant in ${name}.proof.cjs change the copy it writes`)) {
    const reddened = runRuler(ruler, args(planted));
    if (check(reddened.code !== 0 && reddened.code !== null, `red: ${name} fails on the planted copy (exit ${reddened.code})`,
      `make ${name} fail when ${defect}`)) {
      check(fix.test(reddened.out), `named: the red says how to repair it (${fix})`,
        `make ${name}'s red message match ${fix}, naming the repair in the imperative`);
    }
  }
  if (green) {
    const clean = runRuler(ruler, args(real));
    check(clean.code === 0, `green: ${name} passes on the real corpus (exit ${clean.code})`,
      `make ${name} pass on ${path.basename(path.dirname(real))}/${path.basename(real)}: ${clean.out.trim().split('\n').filter((l) => l.includes('✗')).join(' | ')}`);
  }
  return failures;
}

function prove(opts) {
  conclude(path.basename(opts.ruler, '.cjs'), proofCase(opts));
}

// Assembles <dir>/source.html with the skill's assembler, then runs the skill's render
// check on the deck it wrote. The photos and check.json land in <dir>/photos/.
// onAssembled(deck), when given, runs between the two.
function renderCheck(skill, dir, sourceText, { onAssembled } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const source = path.join(dir, 'source.html');
  fs.writeFileSync(source, sourceText);
  const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
  const built = spawnSync('python3', [path.join(skill, 'assemble.py'), source], { encoding: 'utf8', env });
  const deck = path.join(dir, 'deck.html');
  if (built.status !== 0 || !fs.existsSync(deck)) {
    return { code: null, out: `the assembler did not write deck.html: ${built.stdout || ''}${built.stderr || ''}`, result: null, deck };
  }
  if (onAssembled) onAssembled(deck);
  const r = spawnSync('node', [path.join(skill, 'check.cjs'), deck], { encoding: 'utf8', env });
  const json = path.join(dir, 'photos', 'check.json');
  const result = fs.existsSync(json) ? JSON.parse(fs.readFileSync(json, 'utf8')) : null;
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}`, result, deck };
}

// Every entry the check listed under `list` ('failures' or 'hints'), the deck-wide ones
// and the per-slide ones alike.
function entriesOf(result, list) {
  if (!result) return [];
  return [...((result.document || {})[list] || []), ...(result.slides || []).flatMap((s) => s[list] || [])];
}

// The deck source with its n-th <section class="slide"> passed through change(slide).
function changeSlide(source, n, change) {
  let seen = 0;
  const at = source.replace(/<section class="slide[^"]*"[^>]*>[\s\S]*?<\/section>/g, (slide) => {
    seen += 1;
    return seen === n ? change(slide) : slide;
  });
  if (seen < n) throw new Error(`the source has ${seen} slide(s), none numbered ${n} to plant in`);
  return at;
}

// Puts `html` at the end of the n-th <section class="slide"> of a deck source.
function plantInSlide(source, n, html) {
  return changeSlide(source, n, (slide) => slide.replace(/<\/section>$/, `${html}\n</section>`));
}

// The line of a failed run worth quoting: the error, not the tail of a stack.
const gist = (out) => (out.split('\n').find((l) => /error|cannot|could not|no chrome|not reviewed|no verdict/i.test(l))
  || out.trim().split('\n').slice(-1)[0] || '').trim();

// The smoke deck checked once per skill tree and process: every case of a proof reads
// the same clean run.
const cleanRuns = new Map();

function rulerCase({ ruler, output, defect, plant, expect, skill = SKILL, clean: cleanOnSmoke = true }) {
  const other = output === 'failures' ? 'hints' : 'failures';
  const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `${ruler}-proof-`));
  const { failures, check } = reporter();
  const real = fs.readFileSync(SMOKE, 'utf8');
  const mine = (list, run) => entriesOf(run.result, list).filter((e) => e.ruler === ruler);

  console.log(`   planting: ${defect}`);
  const planted = plant(real);
  if (check(planted !== real, 'planted: the source carries the defect', `make the plant in ${ruler}.proof.cjs change the source it returns`)) {
    const run = renderCheck(skill, path.join(dir, 'planted'), planted);
    const accused = mine(output, run);
    const wantCode = output === 'failures' ? 1 : 0;
    if (check(run.result && accused.length > 0 && !mine(other, run).length && run.code === wantCode,
      `accused: ${ruler} lists the plant under ${output}, and the check exits ${run.code} (expected ${wantCode})`,
      !run.result ? `make check.cjs finish and write photos/check.json: ${gist(run.out)}`
        : accused.length && !mine(other, run).length
          ? `make check.cjs exit ${wantCode} here: ${output === 'hints' ? 'a hint never moves the exit code' : 'a failure exits 1'}`
          : `make rulers/${ruler}.cjs export output '${output.slice(0, -1)}' and return an entry for the planted slide`)) {
      const hit = accused.find((e) => e.slide === expect.slide && typeof e.place === 'string' && e.place && expect.measure.test(String(e.measure)));
      check(Boolean(hit) && run.out.includes(ruler) && run.out.includes('→'),
        `named: the entry says slide ${expect.slide === null ? 'none (the deck)' : expect.slide}, a place, and a measure matching ${expect.measure}`,
        `make rulers/${ruler}.cjs name the slide, the place and the measure of what it found (it said: ${JSON.stringify(accused.slice(0, 2))}), and export the repair the check prints`);
    }
  }
  if (!cleanOnSmoke) return failures;
  if (!cleanRuns.has(skill)) cleanRuns.set(skill, renderCheck(skill, path.join(dir, 'real'), real));
  const clean = cleanRuns.get(skill);
  const noise = [...mine('failures', clean), ...mine('hints', clean)];
  check(clean.result && !noise.length && clean.code === 0,
    `clean: on the smoke deck itself ${ruler} lists nothing and the check exits ${clean.code}`,
    clean.result
      ? `recalibrate rulers/${ruler}.cjs: it accuses an approved deck (${noise.slice(0, 2).map((e) => `slide ${e.slide} ${e.place} ${e.measure}`).join('; ')})`
      : `make check.cjs finish on the smoke deck: ${gist(clean.out)}`);
  return failures;
}

function conclude(name, failures) {
  if (failures.length) {
    console.log(`${name}.proof: RED -- the ruler does not measure what it claims (${failures.length} failed)`);
    process.exit(1);
  }
  console.log(`${name}.proof: green -- the ruler measures`);
}

function proveRuler(opts) {
  conclude(opts.ruler, rulerCase(opts));
}

module.exports = {
  prove, proofCase, proveRuler, rulerCase, conclude, renderCheck, entriesOf, plantInSlide, changeSlide, reporter, gist, SKILL, SMOKE,
};
