#!/usr/bin/env node
// check-reference -- the comparison slide by slide (#280): a reference deck is assembled and
// photographed through the skill's own seam, and every photo is compared with the capture
// the owner approved for that slide.
//
//   node check-reference.cjs <deck>/source.html [<approved dir>]    default <deck>/approved/
//
// The approved folder holds NN.png, one 1280 x 720 capture per slide, and ceilings.json:
//
//   { "<n>": { "percent": 1.68, "why": "what makes slide n differ, and who removes it" } }
//
// A pixel differs when any of its three channels is more than 24 of 255 from the approved
// capture's. A slide passes when the share of its area that differs is at most its ceiling:
// zero for every slide ceilings.json does not name.
//
// WHAT IT MEASURES:
//   - the deck assembles, and the render check writes one photo per approved capture
//   - each photo is the approved capture's size
//   - each slide differs on no more of its area than its ceiling; the red names the slide,
//     the share and the box holding every pixel that differs
//   - a ceiling is still owed: every entry carries its "why", and a slide that matches its
//     capture exactly goes red until its entry leaves ceilings.json
//
// THE PHOTOGRAPHER IS THE ONE THAT TOOK THE CAPTURES. They were taken by Chromium's
// headless shell with its own font defaults, whole-pixel glyph advances; the full browser's
// new headless mode places glyphs at sub-pixel positions, and every line of text drifts
// from the captures -- 1 to 6% of every slide, measured on the kit-examples deck. So this ruler
// photographs through the newest headless shell in Playwright's cache, whatever CHROME_BIN
// or the PATH would pick, and exits 3 (not compared) on a machine without one.
//
// WHAT IT DELIBERATELY DOES NOT MEASURE: whether the render check finds failures --
// check-render owns that -- nor anything an approved capture does not show (the stage, the
// steps, the hover).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { renderCheck, SKILL } = require('./proof_driver.cjs');
const { readPng } = require('./png.cjs');

const TOLERANCE = 24;

const reds = [];
const pass = (message) => console.log(`   ✓ ${message}`);
const red = (slide, message, fix) => { reds.push(slide); console.log(`   ✗ ${message}\n     → ${fix}`); };
const pct = (share) => `${share === 0 || share >= 0.01 ? +share.toFixed(2) : +share.toPrecision(1)}%`;

function headlessShell() {
  const base = path.join(os.homedir(), '.cache', 'ms-playwright');
  if (!fs.existsSync(base)) return null;
  const versions = fs.readdirSync(base).filter((n) => /^chromium_headless_shell-\d+$/.test(n));
  for (const name of versions.sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))) {
    const bin = path.join(base, name, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
    if (fs.existsSync(bin)) return bin;
  }
  return null;
}

// The share of the area where a channel is more than TOLERANCE away, and the box around it.
function compare(photo, approved) {
  const w = photo.width; const h = photo.height;
  let changed = 0; let left = w; let top = h; let right = -1; let bottom = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * photo.channels; const j = (y * w + x) * approved.channels;
      if (Math.abs(photo.data[i] - approved.data[j]) > TOLERANCE
        || Math.abs(photo.data[i + 1] - approved.data[j + 1]) > TOLERANCE
        || Math.abs(photo.data[i + 2] - approved.data[j + 2]) > TOLERANCE) {
        changed++;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  return { share: (changed * 100) / (w * h), changed, box: `x ${left}-${right}, y ${top}-${bottom}` };
}

function main() {
  const arg = process.argv[2];
  if (!arg || !fs.existsSync(arg)) {
    console.log('usage: node check-reference.cjs <deck>/source.html [<approved dir>] -- name a deck source that exists, with approved/ beside it');
    process.exit(2);
  }
  const source = path.resolve(arg);
  const name = path.basename(path.dirname(source));
  const approvedDir = path.resolve(process.argv[3] || path.join(path.dirname(source), 'approved'));
  const captures = fs.existsSync(approvedDir) ? fs.readdirSync(approvedDir).filter((f) => /^\d+\.png$/.test(f)).sort() : [];
  const ceilingsFile = path.join(approvedDir, 'ceilings.json');
  if (!captures.length || !fs.existsSync(ceilingsFile)) {
    console.log(`   ✗ ${approvedDir} holds ${captures.length} capture(s) and ${fs.existsSync(ceilingsFile) ? 'a' : 'no'} ceilings.json`);
    console.log('     → put the approved NN.png captures and a ceilings.json ({} when every slide must match) in the approved folder');
    return finish(name, ['approved']);
  }
  const ceilings = JSON.parse(fs.readFileSync(ceilingsFile, 'utf8'));
  for (const [n, entry] of Object.entries(ceilings)) {
    if (!entry || typeof entry.percent !== 'number' || !String(entry.why || '').trim()) {
      red(n, `ceilings.json gives slide ${n} a ceiling with no reason`,
        `write in "why" what makes slide ${n} differ from its capture, and give "percent" as a number -- a ceiling nobody can explain is a defect with a licence`);
    }
  }

  const shell = headlessShell();
  if (!shell) {
    console.log("   ✗ not compared: no Chromium headless shell under ~/.cache/ms-playwright, the browser that took the approved captures");
    console.log('     → install it with `npx playwright install chromium-headless-shell`: the full browser draws text at other positions, and every slide would differ');
    console.log(`check-reference ${name}: NOT COMPARED`);
    process.exit(3);
  }
  process.env.CHROME_BIN = shell;
  const work = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `check-reference-${name}-`));
  const run = renderCheck(SKILL, work, fs.readFileSync(source, 'utf8'));
  const photos = path.join(work, 'photos');
  const painted = fs.existsSync(photos) ? fs.readdirSync(photos).filter((f) => /^\d+\.png$/.test(f)).sort() : [];
  if (painted.length !== captures.length) {
    red('count', `the deck painted ${painted.length} slide(s) against ${captures.length} approved capture(s) (exit ${run.code}): ${run.out.trim().split('\n').slice(-2).join(' | ')}`,
      'make the deck paint one slide per approved capture -- or, if the deck changed on purpose, recapture the approved folder whole');
    return finish(name, reds);
  }

  let identical = 0;
  for (const file of captures) {
    const n = String(Number(file.slice(0, -4)));
    const photo = readPng(path.join(photos, file));
    const approved = readPng(path.join(approvedDir, file));
    if (!photo.data || !approved.data || photo.width !== approved.width || photo.height !== approved.height) {
      red(n, `slide ${n} photo is ${photo.width} x ${photo.height}, approved/${file} is ${approved.width} x ${approved.height}`,
        'compare like with like: an 8-bit RGB or RGBA PNG of the same size on both sides');
      continue;
    }
    const { share, changed, box } = compare(photo, approved);
    const ceiling = ceilings[n] ? ceilings[n].percent : 0;
    if (share > ceiling) {
      red(n, `slide ${n} differs from approved/${file} on ${pct(share)} of its area (ceiling ${pct(ceiling)}), inside ${box}`,
        `restore what changed inside that box -- or, if the change is meant, replace approved/${file} with the new photo (${path.join(photos, file)}) and register the reason in ceilings.json`);
    } else if (!changed && ceilings[n]) {
      red(n, `slide ${n} matches approved/${file} exactly, yet ceilings.json gives it ${pct(ceiling)}`,
        `drop slide ${n} from ceilings.json: whatever made it differ is gone`);
    } else if (changed) {
      pass(`slide ${n} differs on ${pct(share)} inside ${box}, within its ceiling ${pct(ceiling)}: ${ceilings[n].why}`);
    } else identical++;
  }
  pass(`${identical} of ${captures.length} slide(s) match their approved capture within ${TOLERANCE}/255 per channel`);
  console.log(`   photos: ${photos}`);
  return finish(name, reds);
}

function finish(name, failed) {
  if (failed.length) {
    console.log(`check-reference ${name}: RED -- slide(s) ${[...new Set(failed)].join(', ')}`);
    process.exit(1);
  }
  console.log(`check-reference ${name}: green`);
}

main();
