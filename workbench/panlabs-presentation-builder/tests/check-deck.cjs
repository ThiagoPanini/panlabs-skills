#!/usr/bin/env node
// check-deck -- the layer-1 ruler of panlabs-presentation-builder (#274): one deck source
// goes in, the single file comes out beside it, and what the browser painted is judged.
//
//   node check-deck.cjs <workbench deck>/source.html
//
// The expectations sit beside the source, in expected.json, written by hand from what the
// deck is meant to show -- never derived from a run of the code under test:
//
//   slides        how many slides the deck paints
//   background    the slide colour, and backgrounds {n: colour} for the exception slides
//   icons         {n: count} of drawn icons per slide (every other slide expects none)
//   marks         {n: count} of visible warning marks per slide (every other slide none)
//   charts        {n: count} of charts drawn per slide (every other slide none)
//   warnings      substrings of the warnings the assembler must print, one per warning
//
// WHAT IT MEASURES, on the photographs and on what the browser reports it laid out:
//   - the assembler finishes, writes deck.html beside the source, and prints exactly the
//     warnings expected.json lists;
//   - the render check (check.cjs) passes and writes one 1280 x 720 PNG per expected slide;
//   - each photo's background, sampled on the PNG, is the colour expected.json names;
//   - every icon and every warning mark expected on a slide is laid out inside the slide
//     and has ink in the photo;
//   - every chart expected on a slide is drawn as an svg inside the slide, has ink in the
//     photo, and each of its data marks carries a value and a context line (#278);
//   - deck.html copied ALONE to an empty folder asks for nothing outside itself, loads both
//     embedded faces and paints byte-identical photos;
//   - the fragment mode has no doctype and no body element, and still paints every slide.
//
// WHAT IT DELIBERATELY DOES NOT MEASURE: layout, overflow, collisions, the writing rules
// and the contact sheets -- the render check's rulers and check-render (#275) own those --,
// the stage's keys and steps (#277), and how a chart is laid out inside its own box --
// check-charts (#278) measures that.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');
const ASSEMBLE = path.join(SKILL, 'assemble.py');
const CHECK = path.join(SKILL, 'check.cjs');
const WIDTH = 1280;
const HEIGHT = 720;
const MIN_INK = 20; // pixels that stand out from the box's own ground: a drawn mark, not a blank

const reds = [];
let assertions = 0;
function pass(message) { assertions++; console.log(`   ✓ ${message}`); }
function red(message, fix) { assertions++; reds.push(message); console.log(`   ✗ ${message}\n     → ${fix}`); }

function run(command, args) {
  const r = spawnSync(command, args, { encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}${r.error ? r.error.message : ''}` };
}
const tail = (text) => text.trim().split('\n').slice(-3).join(' | ');

// A PNG reader small enough to keep the suite free of npm: 8-bit RGB or RGBA, the five
// scanline filters, nothing else -- which is all Page.captureScreenshot ever writes.
function readPng(file) {
  const buf = fs.readFileSync(file);
  let pos = 8; let width = 0; let height = 0; let depth = 0; let colorType = 0;
  const idat = [];
  while (pos < buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + length);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); depth = data[8]; colorType = data[9]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + length;
  }
  const channels = { 2: 3, 6: 4 }[colorType];
  if (depth !== 8 || !channels) return { width, height, pixel: null };
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? px[y * stride + x - channels] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= channels && y > 0 ? px[(y - 1) * stride + x - channels] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[y * stride + x] = v & 0xff;
    }
  }
  return { width, height, pixel: (x, y) => { const i = y * stride + x * channels; return [px[i], px[i + 1], px[i + 2]]; } };
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const far = (p, q, t) => Math.max(...p.map((v, i) => Math.abs(v - q[i]))) > t;
const hexOf = (p) => `#${p.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;

// Ink is counted against the box's own most frequent colour, not the slide's: an icon on an
// accent card stands out from the accent, and a blank box has no ink whatever its ground.
function ink(png, box) {
  const x0 = Math.max(0, Math.floor(box.x)); const y0 = Math.max(0, Math.floor(box.y));
  const x1 = Math.min(png.width, Math.ceil(box.x + box.width)); const y1 = Math.min(png.height, Math.ceil(box.y + box.height));
  const counts = new Map(); const seen = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) { const p = png.pixel(x, y); seen.push(p); const k = p.join(); counts.set(k, (counts.get(k) || 0) + 1); }
  }
  if (!seen.length) return 0;
  const ground = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
  return seen.filter((p) => far(p, ground, 48)).length;
}

function photograph(deck, out) {
  const r = run('node', [CHECK, deck, out]);
  const manifestPath = path.join(out, 'check.json');
  if (r.code !== 0 || !fs.existsSync(manifestPath)) {
    red(`the render check did not pass ${path.basename(deck)} (exit ${r.code}): ${tail(r.out)}`,
      'make check.cjs open the file in a local Chrome or Chromium (or point CHROME_BIN at one), write one PNG per slide plus check.json, and find no failure');
    return null;
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.files = fs.readdirSync(out).filter((f) => /^\d+\.png$/.test(f)).sort();
  return manifest;
}

function judgePhotos(manifest, out, expected) {
  const painted = manifest.files.length;
  if (painted !== expected.slides) {
    red(`the deck painted ${painted} slide(s), expected ${expected.slides}`,
      'put back the <section class="slide"> the source lost -- or, if the deck changed on purpose, set "slides" in expected.json to the new count');
  } else pass(`${painted} slides photographed`);
  manifest.slides.forEach((slide, i) => {
    const n = i + 1;
    const png = readPng(path.join(out, slide.png));
    if (png.width !== WIDTH || png.height !== HEIGHT || !png.pixel) {
      red(`slide ${n} photo is ${png.width} x ${png.height}, not an 8-bit ${WIDTH} x ${HEIGHT} PNG`,
        `make check.cjs open a ${WIDTH} x ${HEIGHT} viewport and capture it whole`);
      return;
    }
    const want = (expected.backgrounds || {})[n] || expected.background;
    const samples = [png.pixel(4, HEIGHT / 2), png.pixel(WIDTH - 5, HEIGHT / 2)];
    const off = samples.find((p) => far(p, rgb(want), 4));
    if (off) {
      red(`slide ${n} paints ${hexOf(off)} at its edge where expected.json asks ${want}`,
        `give slide ${n} the background expected.json names (class="slide on-accent" or "slide on-white" for an exception), or correct expected.json`);
    } else pass(`slide ${n} background ${want}`);
    for (const [kind, key, what] of [['icons', 'icons', 'icon'], ['marks', 'warnings', 'warning mark'], ['charts', 'charts', 'chart']]) {
      const boxes = slide[key] || [];
      const count = (expected[kind] || {})[n] || 0;
      if (boxes.length !== count) {
        red(`slide ${n} lays out ${boxes.length} ${what}(s), expected ${count}`,
          {
            icons: 'cite each icon as <i data-icon="name"> with a Lucide name the skill carries, or correct "icons" in expected.json',
            marks: 'make the assembler leave one visible mark per thing it could not do, or correct "marks" in expected.json',
            charts: 'declare each chart as <figure class="chart"><script type="application/json">{...}</script></figure> with a form charts.py draws, or correct "charts" in expected.json',
          }[kind]);
        continue;
      }
      boxes.forEach((box, j) => {
        const inside = box.width > 0 && box.height > 0 && box.x >= 0 && box.y >= 0 && box.x + box.width <= WIDTH + 0.5 && box.y + box.height <= HEIGHT + 0.5;
        const drawn = ink(png, box);
        if (!inside || drawn < MIN_INK) {
          red(`slide ${n} ${what} ${j + 1} is ${inside ? `blank in the photo (${drawn} px of ink)` : 'outside the slide'}`,
            `make the ${what} paint inside the 1280 x 720 slide, visible against its ground`);
        } else if (kind === 'charts' && (!box.marks || box.told !== box.marks)) {
          red(`slide ${n} chart ${j + 1} has ${box.marks} data mark(s), ${box.told} of them with a value and a context line`,
            'make charts.py give every data mark data-tip and data-tip-context: the stage\'s tooltip reads them');
        } else if (count) pass(`slide ${n} ${what} ${j + 1} painted (${drawn} px of ink)${kind === 'charts' ? `, ${box.marks} mark(s) with value and context` : ''}`);
      });
      if (!count && !boxes.length) assertions++;
    }
  });
}

function main() {
  const arg = process.argv[2];
  if (!arg || !fs.existsSync(arg)) {
    console.log('usage: node check-deck.cjs <deck>/source.html -- name a deck source that exists, with expected.json beside it');
    process.exit(2);
  }
  const source = path.resolve(arg);
  const name = path.basename(path.dirname(source));
  const expected = JSON.parse(fs.readFileSync(path.join(path.dirname(source), 'expected.json'), 'utf8'));
  const work = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `check-deck-${name}-`));
  const here = path.join(work, 'deck');
  fs.mkdirSync(here);
  fs.copyFileSync(source, path.join(here, 'source.html'));

  const built = run('python3', [ASSEMBLE, path.join(here, 'source.html')]);
  const deck = path.join(here, 'deck.html');
  if (built.code !== 0 || !fs.existsSync(deck)) {
    red(`the assembler did not write deck.html beside the source (exit ${built.code}): ${tail(built.out)}`,
      'make assemble.py finish on this source and write deck.html in the source\'s own folder');
    return finish(name, work);
  }
  pass('assembled deck.html beside the source');
  const printed = built.out.split('\n').filter((line) => line.startsWith('warning: '));
  const unmatched = expected.warnings.filter((w) => !printed.some((line) => line.includes(w)));
  if (printed.length !== expected.warnings.length || unmatched.length) {
    red(`the assembler printed ${printed.length} warning(s), expected ${expected.warnings.length}${unmatched.length ? ` (missing: ${unmatched.join('; ')})` : ''}: ${printed.join(' | ') || 'none'}`,
      'make the assembler print one "warning: ..." line per thing it could not do, and nothing else -- or correct "warnings" in expected.json');
  } else pass(`${printed.length} warning(s) printed as expected`);

  const photos = path.join(work, 'photos');
  const first = photograph(deck, photos);
  if (!first) return finish(name, work);
  judgePhotos(first, photos, expected);

  const alone = path.join(work, 'alone');
  fs.mkdirSync(alone);
  fs.copyFileSync(deck, path.join(alone, 'deck.html'));
  const second = photograph(path.join(alone, 'deck.html'), path.join(work, 'alone-photos'));
  if (second) {
    const asked = [...first.requests, ...second.requests].map((r) => r.url);
    if (asked.length) {
      red(`the single file asks for ${asked.length} resource(s) outside itself: ${[...new Set(asked)].slice(0, 3).join(', ')}`,
        'embed every font, stylesheet, icon and script in deck.html -- nothing may be fetched by path or URL');
    } else pass('the single file asks for nothing outside itself');
    const faces = second.fonts.filter((f) => f.status === 'loaded').map((f) => f.family);
    const lacking = ['Inter Variable', 'Paper Mono'].filter((family) => !faces.includes(family));
    if (lacking.length) {
      red(`the copy alone did not load ${lacking.join(' and ')}`, 'embed both faces in deck.html as data: URLs');
    } else pass('the copy alone loads Inter Variable and Paper Mono');
    const differing = first.files.filter((f) => !second.files.includes(f)
      || !fs.readFileSync(path.join(photos, f)).equals(fs.readFileSync(path.join(work, 'alone-photos', f))));
    if (differing.length || first.files.length !== second.files.length) {
      red(`the copy alone paints differently on ${differing.join(', ') || 'the slide count'}`,
        'make deck.html carry everything it paints, so the file alone paints what it paints beside its source');
    } else pass('the copy alone paints byte-identical photos');
  }

  const frag = run('python3', [ASSEMBLE, path.join(here, 'source.html'), '--fragment']);
  const fragment = path.join(here, 'deck.fragment.html');
  if (frag.code !== 0 || !fs.existsSync(fragment)) {
    red(`the fragment mode did not write deck.fragment.html (exit ${frag.code}): ${tail(frag.out)}`,
      'make assemble.py --fragment write deck.fragment.html beside the source');
    return finish(name, work);
  }
  const text = fs.readFileSync(fragment, 'utf8');
  if (/<!doctype/i.test(text) || /<body[\s>]/i.test(text)) {
    red('the fragment carries a doctype or a body element', 'drop the document shell from the --fragment output: the host page supplies it');
  } else pass('the fragment has no doctype and no body element');
  const third = photograph(fragment, path.join(work, 'fragment-photos'));
  if (third) {
    if (third.files.length !== expected.slides) {
      red(`the fragment painted ${third.files.length} slide(s), expected ${expected.slides}`,
        'make the fragment carry the same slides, kit and stage as the full file');
    } else pass(`the fragment paints ${third.files.length} slides`);
  }
  return finish(name, work);
}

function finish(name, work) {
  console.log(`   photos: ${work}`);
  if (reds.length) {
    console.log(`check-deck · ${name}: RED -- ${reds.length} of ${assertions} assertion(s) failed`);
    process.exit(1);
  }
  console.log(`check-deck · ${name}: green -- ${assertions} assertion(s)`);
  process.exit(0);
}

main();
