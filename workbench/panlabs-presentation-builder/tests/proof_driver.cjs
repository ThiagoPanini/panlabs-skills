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
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

function runRuler(ruler, target) {
  const r = spawnSync('node', [ruler, target], { encoding: 'utf8', env: process.env });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}

function prove({ ruler, real, defect, plant, fix }) {
  const name = path.basename(ruler, '.cjs');
  const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `${name}-proof-`));
  const failures = [];
  const check = (ok, message, repair) => {
    console.log(ok ? `   ✓ ${message}` : `   ✗ ${message}\n     → ${repair}`);
    if (!ok) failures.push(message);
    return ok;
  };

  console.log(`   planting: ${defect}`);
  const planted = plant(dir);
  const differs = fs.existsSync(planted) && !fs.readFileSync(planted).equals(fs.readFileSync(real));
  if (check(differs, 'planted: the copy carries the defect', `make the plant in ${name}.proof.cjs change the copy it writes`)) {
    const reddened = runRuler(ruler, planted);
    if (check(reddened.code !== 0 && reddened.code !== null, `red: ${name} fails on the planted copy (exit ${reddened.code})`,
      `make ${name} fail when ${defect}`)) {
      check(fix.test(reddened.out), `named: the red says how to repair it (${fix})`,
        `make ${name}'s red message match ${fix}, naming the repair in the imperative`);
    }
  }
  const green = runRuler(ruler, real);
  check(green.code === 0, `green: ${name} passes on the real corpus (exit ${green.code})`,
    `make ${name} pass on ${path.basename(path.dirname(real))}/${path.basename(real)}: ${green.out.trim().split('\n').filter((l) => l.includes('✗')).join(' | ')}`);

  if (failures.length) {
    console.log(`${name}.proof: RED -- the ruler does not measure what it claims (${failures.length} failed)`);
    process.exit(1);
  }
  console.log(`${name}.proof: green -- the ruler measures`);
}

module.exports = { prove };
