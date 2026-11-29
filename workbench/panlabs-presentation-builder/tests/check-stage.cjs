#!/usr/bin/env node
// check-stage -- the layer-3 ruler of panlabs-presentation-builder (#277): the stage runtime
// of the single file, driven by a script the way a presenter drives it, one step per
// behaviour, each step red when its behaviour breaks.
//
//   node check-stage.cjs <deck>/source.html [--skill <skill tree>] [--only <step>,...]
//
// The source is assembled in a scratch folder under OUTPUT_DIR by the skill's own
// assemble.py, opened through the skill's own cdp.cjs, and driven with real input events:
// a key or a click reaches the page the way a keyboard or a mouse does. --skill names
// another skill tree, and --only drives some steps alone; the proof uses both, handing a
// copy of the skill with one behaviour switched off to the step that must catch it.
//
// What is read is what the browser painted, never the class the runtime toggled: the
// slide in front is the one under the window's centre, a panel is open when it is
// painted on top at its own centre, and the counter is the text of the slide in front.
// Every step opens the deck afresh, so one broken command reddens its own step only.
//
//   keys        every key the key list names moves to the slide it should, and the
//               address and the counter of the slide in front follow
//   click       a click on the slide advances; one on its left quarter goes back
//   notes       n opens the presenter notes with the line of the slide in front, the
//               line follows the deck, n and Escape close them
//   overview    o shows every slide whole inside the window, side by side; the arrows
//               and Enter, or a click on a tile, lead to the chosen slide; Escape leaves
//   help        ? and h open the key list, written in Portuguese and naming every
//               command; ? and Escape close it
//   fullscreen  f enters full screen and f leaves it (the browser is told to grant it:
//               a headless browser refuses full screen to every page by default)
//   still       outside ?still the entrance moves; under ?still, walked the way the
//               render check walks it, no element is in motion when the photo is taken
//               and every step is revealed
//   scale       in 1280 x 720, 16:9 (1600 x 900) and 16:10 (1440 x 900) windows every
//               slide fills the window in its 16:9 proportion, centred and whole, and
//               every element's box, measured in slide coordinates, is the one it has at
//               1280 x 720 -- the slide is scaled whole, never reflowed
//   print       printed, the deck is one page per slide, each page 1280 x 720 px (960 x
//               540 pt), and each slide is painted whole and unscaled on its page, with
//               every step revealed
//
// Deliberately not measured here: hover, the tooltip and the parked cursor (#281), and
// the steps inside a slide beyond what the walk crosses (#283).
//
// Exit 0 green, 1 red, 2 usage, 3 no browser (the deck is not driven, which is not a
// red), 4 the drive itself broke.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');
const RUNTIME = 'kit/stage.js';
const STYLE = 'kit/stage.css';

let reds = 0;
const pass = (message) => console.log(`   ✓ ${message}`);
const red = (message, fix) => { reds += 1; console.log(`   ✗ ${message}\n     → ${fix}`); };
const judge = (ok, message, fix) => (ok ? pass(message) : red(message, fix));
const near = (a, b, tolerance = 0.5) => Math.abs(a - b) <= tolerance;

// key -> [code, windowsVirtualKeyCode]: what a keyboard sends, so the page sees real keys.
const KEYS = {
  ArrowRight: ['ArrowRight', 39], ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38],
  ArrowDown: ['ArrowDown', 40], ' ': ['Space', 32], PageDown: ['PageDown', 34],
  PageUp: ['PageUp', 33], Backspace: ['Backspace', 8], Home: ['Home', 36], End: ['End', 35],
  Enter: ['Enter', 13], Escape: ['Escape', 27], o: ['KeyO', 79], n: ['KeyN', 78],
  h: ['KeyH', 72], f: ['KeyF', 70], '?': ['Slash', 191],
};
const SPOKEN = { ' ': 'space', ArrowRight: '→', ArrowLeft: '←', ArrowUp: '↑', ArrowDown: '↓' };
const spoken = (key) => SPOKEN[key] || key;

// The windows the scale step paints in: the slide's own size, then 16:9 and 16:10.
const WINDOWS = [['1280 x 720', 1280, 720], ['16:9, 1600 x 900', 1600, 900], ['16:10, 1440 x 900', 1440, 900]];
const DRIVE = [1600, 900];

// ---- what runs in the page -------------------------------------------------------------

// The state a presenter sees: the slide in front, the slides painted, the panels open.
function painted() {
  const slides = [...document.querySelectorAll('.stage > .slide')];
  const hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  const front = hit && hit.closest('.slide');
  const open = (el) => {
    if (!el || el.hidden) return null;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility !== 'visible') return null;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return top && el.contains(top) ? el.innerText.replace(/\s+/g, ' ').trim() : null;
  };
  const head = front && front.querySelector('.head');
  return {
    front: front ? slides.indexOf(front) + 1 : 0,
    painted: slides.map((s, i) => (getComputedStyle(s).visibility === 'visible' ? i + 1 : 0)).filter(Boolean),
    hash: location.hash,
    counter: head ? head.innerText.replace(/\s+/g, ' ').trim() : '',
    notes: open(document.querySelector('.stage-notes')),
    help: open(document.querySelector('.stage-help')),
    tiles: slides.map((s) => { const r = s.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }),
    window: [innerWidth, innerHeight],
  };
}

// The slide in front and every element in it, in slide coordinates.
function geometry() {
  const slide = [...document.querySelectorAll('.stage > .slide')].find((s) => getComputedStyle(s).visibility === 'visible');
  const s = slide.getBoundingClientRect();
  const k = s.width / 1280;
  const name = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : '');
  return {
    slide: [s.left, s.top, s.width, s.height],
    inner: [slide.offsetWidth, slide.offsetHeight],
    boxes: [...slide.querySelectorAll('*')].map((el) => {
      const r = el.getBoundingClientRect();
      return { name: name(el), box: [(r.left - s.left) / k, (r.top - s.top) / k, r.width / k, r.height / k] };
    }),
  };
}

// What moves, and which steps hide, on the slide in front.
function motion() {
  const slide = [...document.querySelectorAll('.stage > .slide')].find((s) => getComputedStyle(s).visibility === 'visible');
  const name = (el) => (el && el.tagName ? el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : '') : 'the document');
  return {
    moving: document.getAnimations().filter((a) => a.playState === 'running').map((a) => name(a.effect && a.effect.target)),
    hidden: [...slide.querySelectorAll('[data-step]')].filter((el) => getComputedStyle(el).opacity !== '1').map((el) => `[data-step="${el.getAttribute('data-step')}"]`),
  };
}

// Every slide as print lays it out.
function printed() {
  const slides = [...document.querySelectorAll('.stage > .slide')];
  const top = slides.length ? slides[0].getBoundingClientRect().top : 0;
  return {
    slides: slides.map((s, i) => {
      const r = s.getBoundingClientRect();
      const style = getComputedStyle(s);
      return {
        n: i + 1,
        box: [r.left, r.top - top, r.width, r.height],
        visible: style.visibility === 'visible' && style.display !== 'none',
        breaks: i === 0 || style.breakBefore === 'page' || getComputedStyle(slides[i - 1]).breakAfter === 'page',
        hidden: [...s.querySelectorAll('[data-step]')].filter((el) => getComputedStyle(el).opacity !== '1').length,
      };
    }),
    panels: ['.stage-notes', '.stage-help', '.stage-tip'].filter((sel) => {
      const el = document.querySelector(sel);
      return el && !el.hidden && getComputedStyle(el).display !== 'none';
    }),
  };
}

// ---- the steps -------------------------------------------------------------------------
// Each one takes the drive (see drive() below) and judges its behaviour, opening the deck
// afresh first.

const STEPS = {
  async keys(d) {
    const plain = d.steps.map((s, i) => (s ? 0 : i + 1)).filter(Boolean);
    const from = (n) => plain.find((p) => p >= n) || plain[0];
    const moves = [];
    if (d.count >= 3) {
      const a = from(Math.min(3, d.count - 1));
      const b = Math.min(d.count, a + 1);
      for (const key of ['ArrowRight', 'ArrowDown', ' ', 'PageDown']) moves.push([key, a, a + 1, 'advances', 'advance']);
      for (const key of ['ArrowLeft', 'ArrowUp', 'Backspace', 'PageUp']) moves.push([key, b, b - 1, 'goes back', 'go back']);
    }
    moves.push(['End', 1, d.count, 'jumps to the last slide', 'jump to the last slide'],
      ['Home', d.count, 1, 'jumps to the first slide', 'jump to the first slide']);
    await d.open(1);
    for (const [key, start, end, does, todo] of moves) {
      await d.show(start);
      await d.press(key);
      const s = await d.state();
      judge(d.counted(s, end), `${spoken(key)} ${does}: slide ${start} to ${end}, the address and the counter follow (${d.where(s)}${s.counter ? `, head "${s.counter}"` : ''})`,
        `make ${spoken(key)} ${todo} in the keydown handler of ${RUNTIME}, and show() write #n to the address`);
    }
  },

  async click(d) {
    await d.open(1);
    const [w, h] = DRIVE;
    const start = d.steps.findIndex((s, i) => i >= 1 && !s) + 1 || 1;
    await d.show(start);
    await d.click(Math.round(w * 0.6), Math.round(h / 2));
    let s = await d.state();
    judge(s.front === start + 1, `a click on the slide advances: slide ${start} to ${start + 1} (${d.where(s)})`,
      `make a click on the stage call next() in ${RUNTIME} -- a click moves the deck the way a clicker does`);
    await d.show(start + 1);
    await d.click(Math.round(w * 0.1), Math.round(h / 2));
    s = await d.state();
    judge(s.front === start, `a click on the left quarter goes back: slide ${start + 1} to ${start} (${d.where(s)})`,
      `make a click left of innerWidth / 4 call prev() in ${RUNTIME}`);
  },

  async notes(d) {
    const one = Math.min(3, d.count);
    const two = Math.min(d.count, one + 1);
    const says = (panel, n) => Boolean(panel) && panel.includes(d.label(n)) && panel.includes(d.notes[n - 1] || '');
    const quote = (panel) => (panel === null ? 'nothing painted' : `"${panel.slice(0, 60)}"`);
    await d.open(1);
    await d.show(one);
    await d.press('n');
    let s = await d.state();
    judge(says(s.notes, one), `n opens the presenter notes on the line of slide ${one} (${quote(s.notes)})`,
      `make n toggle .stage-notes in ${RUNTIME}, and paintNotes() unhide only the note of the slide in front`);
    if (two !== one) {
      await d.show(two);
      s = await d.state();
      judge(says(s.notes, two) && !s.notes.includes(d.label(one)), `the notes follow the deck: on slide ${two} they say its line, not slide ${one}'s (${quote(s.notes)})`,
        `make show() in ${RUNTIME} call paintNotes(), so the panel always says the line of the slide in front`);
    }
    await d.press('n');
    s = await d.state();
    judge(s.notes === null, 'n again closes the notes', `make n hide .stage-notes when it is open, in ${RUNTIME}`);
    await d.press('n');
    await d.press('Escape');
    s = await d.state();
    judge(s.notes === null, 'Escape closes the notes', `make Escape hide .stage-notes and .stage-help in ${RUNTIME}`);
  },

  async overview(d) {
    const start = Math.min(2, d.count);
    await d.open(1);
    await d.show(start);
    await d.press('o');
    let s = await d.state();
    const [vw, vh] = s.window;
    const whole = s.tiles.filter(([x, y, w, h]) => x >= -0.5 && y >= -0.5 && x + w <= vw + 0.5 && y + h <= vh + 0.5 && near(w / h, 16 / 9, 0.01)).length;
    let overlaps = 0;
    s.tiles.forEach(([x, y, w, h], i) => s.tiles.slice(i + 1).forEach(([x2, y2, w2, h2]) => {
      if (x < x2 + w2 - 0.5 && x2 < x + w - 0.5 && y < y2 + h2 - 0.5 && y2 < y + h - 0.5) overlaps += 1;
    }));
    judge(s.painted.length === d.count && whole === d.count && !overlaps,
      `o shows every slide whole inside the window: ${s.painted.length} of ${d.count} painted, ${whole} whole inside ${vw} x ${vh}, ${overlaps} overlapping`,
      `make o open the overview in ${RUNTIME}, and layoutOverview() pick the columns so every tile fits the window in both directions`);
    const chosen = Math.min(d.count, start + 2);
    for (let i = start; i < chosen; i++) await d.press('ArrowRight');
    await d.press('Enter');
    s = await d.state();
    judge(s.front === chosen && s.painted.length === 1, `in the overview → → and Enter lead to slide ${chosen} (${d.where(s)}, ${s.painted.length} painted)`,
      `make the arrows move the focus in the overview and Enter close it on the focused slide, in ${RUNTIME}`);
    await d.press('o');
    s = await d.state();
    const pick = Math.max(1, d.count - 1);
    const [x, y, w, h] = s.tiles[pick - 1];
    await d.click(Math.round(x + w / 2), Math.round(y + h / 2));
    s = await d.state();
    judge(s.front === pick && s.painted.length === 1, `in the overview a click on tile ${pick} leads to slide ${pick} (${d.where(s)}, ${s.painted.length} painted)`,
      `make a click on a tile in the overview close it on that slide, in ${RUNTIME}`);
    await d.press('o');
    await d.press('Escape');
    s = await d.state();
    judge(s.front === pick && s.painted.length === 1, `Escape leaves the overview on the slide it opened from, slide ${pick} (${d.where(s)})`,
      `make Escape close the overview without moving, in ${RUNTIME}`);
  },

  async help(d) {
    // The commands the spec names, in the words a Portuguese key list uses for them.
    const COMMANDS = ['avança', 'volta', 'primeiro', 'último', 'visão geral', 'notas', 'tela cheia'];
    await d.open(1);
    await d.press('?');
    let s = await d.state();
    judge(s.help !== null, `? opens the key list (${s.help === null ? 'nothing painted' : `"${s.help.slice(0, 50)}..."`})`,
      `make ? and h toggle .stage-help in ${RUNTIME}`);
    if (s.help !== null) {
      const missing = COMMANDS.filter((word) => !s.help.toLowerCase().includes(word));
      const english = s.help.match(/\b(next|previous|back|first|last|overview|notes|full ?screen|help|keys?)\b/gi) || [];
      judge(!missing.length && !english.length, `the key list is in Portuguese and names every command${missing.length ? ` (missing: ${missing.join(', ')})` : ''}${english.length ? ` (English: ${english.join(', ')})` : ''}`,
        'write HELP in assemble.py in Portuguese, one line per command: avança, volta, primeiro e último, visão geral, notas, tela cheia');
    }
    await d.press('?');
    s = await d.state();
    judge(s.help === null, '? again closes the key list', `make ? hide .stage-help when it is open, in ${RUNTIME}`);
    await d.press('h');
    s = await d.state();
    const byH = s.help !== null;
    await d.press('Escape');
    s = await d.state();
    judge(byH && s.help === null, `h opens the key list too, and Escape closes it (${byH ? 'opened' : 'h did nothing'}, ${s.help === null ? 'closed' : 'still open'})`,
      `make h toggle .stage-help and Escape hide it, in ${RUNTIME}`);
  },

  async fullscreen(d) {
    const wait = (want) => d.browser.evaluate(`() => new Promise((done) => {
      if (Boolean(document.fullscreenElement) === ${want}) return done(true);
      document.addEventListener('fullscreenchange', () => done(Boolean(document.fullscreenElement) === ${want}), { once: true });
      setTimeout(() => done(false), 2000);
    })`);
    await d.open(1);
    const entering = wait(true);
    await d.press('f');
    const entered = await entering;
    const leaving = wait(false);
    await d.press('f');
    const left = entered && await leaving;
    judge(entered && left, `f enters full screen and f leaves it (${entered ? 'entered' : 'never entered'}, ${left ? 'left' : 'never left'})`,
      `make f call document.documentElement.requestFullscreen() in ${RUNTIME}, and exitFullscreen() when the page is already full screen`);
  },

  async still(d) {
    const moving = d.steps.findIndex((s) => s > 0) + 1 || Math.min(2, d.count);
    await d.open(1);
    await d.show(moving);
    const live = await d.browser.evaluate(motion.toString());
    judge(live.moving.length > 0, `outside ?still slide ${moving} moves on entrance (${live.moving.length} animations running) -- the still step has something to stop`,
      `keep the entrance (kit-in) in ${STYLE}: with no motion outside ?still the still step measures nothing`);
    await d.resize(1280, 720);
    await d.open(1, true);
    const frozen = [];
    for (let n = 1; n <= d.count; n++) {
      await d.show(n);
      const m = await d.browser.evaluate(motion.toString());
      const parts = [];
      if (m.moving.length) parts.push(`${m.moving.length} in motion (${[...new Set(m.moving)].slice(0, 3).join(', ')})`);
      if (m.hidden.length) parts.push(`steps hidden (${m.hidden.slice(0, 3).join(', ')})`);
      if (parts.length) frozen.push(`slide ${n}: ${parts.join('; ')}`);
    }
    await d.resize(...DRIVE);
    judge(!frozen.length, `under ?still, walked the way the render check walks it, nothing is in motion when the photo is taken and every step is revealed${frozen.length ? ` (${frozen.slice(0, 3).join(' | ')})` : ''}`,
      `make ?still in ${RUNTIME} mark the stage .is-still, and ${STYLE} stop every entrance animation and step transition and reveal every [data-step] under .stage.is-still`);
  },

  // In still mode, so nothing is mid-entrance when the boxes are measured.
  async scale(d) {
    const base = [];
    for (const [title, ww, wh] of WINDOWS) {
      await d.resize(ww, wh);
      if (!base.length) await d.open(1, true);
      const unfit = [];
      const moved = [];
      for (let n = 1; n <= d.count; n++) {
        await d.show(n);
        const g = await d.browser.evaluate(geometry.toString());
        const [x, y, sw, sh] = g.slide;
        const fills = near(sw / sh, 16 / 9, 0.01) && (near(sw, ww, 1) || near(sh, wh, 1)) && x >= -0.5 && y >= -0.5 &&
          x + sw <= ww + 0.5 && y + sh <= wh + 0.5 && near(x, (ww - sw) / 2, 1) && near(y, (wh - sh) / 2, 1);
        if (!fills) unfit.push(`slide ${n} painted ${sw.toFixed(1)} x ${sh.toFixed(1)} at (${x.toFixed(1)}, ${y.toFixed(1)})`);
        if (!base[n - 1]) base[n - 1] = g;
        const reference = base[n - 1].boxes;
        if (g.inner[0] !== 1280 || g.inner[1] !== 720) {
          moved.push(`slide ${n} laid out at ${g.inner[0]} x ${g.inner[1]}`);
          continue;
        }
        const shift = g.boxes.length !== reference.length ? 0
          : g.boxes.findIndex((b, i) => b.box.some((v, j) => !near(v, reference[i].box[j])));
        if (shift >= 0) {
          const box = (b) => (b ? `${b.name} ${b.box.map((v) => v.toFixed(1)).join(',')}` : 'nothing');
          moved.push(`slide ${n}: ${box(g.boxes[shift])} against ${box(reference[shift])} at 1280 x 720`);
        }
      }
      judge(!unfit.length, `in a ${title} window every slide fills the window in 16:9, centred and whole${unfit.length ? ` (${unfit.slice(0, 2).join('; ')})` : ''}`,
        `make fit() in ${RUNTIME} set --scale to min(innerWidth / 1280, innerHeight / 720), and ${STYLE} scale the slide from its centre`);
      judge(!moved.length, `in a ${title} window every element keeps its 1280 x 720 box in slide coordinates${moved.length ? ` (${moved.slice(0, 2).join('; ')})` : ''}`,
        `scale the slide whole with transform: scale(var(--scale)) in ${STYLE} -- never resize it to the window, so the layout measured at 1280 x 720 is the one every screen shows`);
    }
    await d.resize(...DRIVE);
  },

  // From a deck opened on its first slide, with the steps of the slides ahead still hidden.
  async print(d) {
    await d.open(1);
    await d.browser.send('Emulation.setEmulatedMedia', { media: 'print' });
    await d.settle();
    const p = await d.browser.evaluate(printed.toString());
    await d.browser.send('Emulation.setEmulatedMedia', { media: '' });
    const bad = p.slides.filter((x) => !x.visible || !near(x.box[2], 1280) || !near(x.box[3], 720) || !near(x.box[1], (x.n - 1) * 720) || !x.breaks || x.hidden);
    const told = (x) => `slide ${x.n}: ${x.visible ? '' : 'not painted, '}${x.box.map((v) => v.toFixed(0)).join(',')}${x.breaks ? '' : ', no page break'}${x.hidden ? `, ${x.hidden} steps hidden` : ''}`;
    judge(!bad.length && !p.panels.length,
      `in print media every slide is painted whole and unscaled, 1280 x 720, one per page, every step revealed${bad.length ? ` (${bad.slice(0, 2).map(told).join('; ')})` : ''}${p.panels.length ? ` (printed too: ${p.panels.join(', ')})` : ''}`,
      `give ${STYLE} an @media print that shows every slide unscaled in the flow, break-before: page from the second on, every [data-step] revealed and the stage panels hidden`);
    const pdf = Buffer.from((await d.browser.send('Page.printToPDF', { preferCSSPageSize: true })).data, 'base64').toString('latin1');
    const pages = (pdf.match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
    const sizes = [...pdf.matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m) => [Number(m[3]) - Number(m[1]), Number(m[4]) - Number(m[2])]);
    const wrong = sizes.filter(([w, h]) => !near(w, 960, 1) || !near(h, 540, 1));
    judge(pages === d.count && sizes.length > 0 && !wrong.length,
      `printed, the deck is ${pages} page(s) for ${d.count} slides, each page ${sizes.length ? `${sizes[0][0]} x ${sizes[0][1]} pt` : 'of no size'} (expected 960 x 540 pt: 1280 x 720 px)`,
      `give ${STYLE} an @page of size 1280px 720px with no margin, so each printed page holds exactly one slide`);
  },
};

// ---- the drive -------------------------------------------------------------------------

function usage(message) {
  console.log(`usage: node check-stage.cjs <deck>/source.html [--skill <skill tree>] [--only ${Object.keys(STEPS).join(',')}] -- ${message}`);
  process.exit(2);
}

function parse(argv) {
  const opts = { skill: SKILL, only: Object.keys(STEPS), source: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--skill') opts.skill = path.resolve(argv[++i] || '.');
    else if (argv[i] === '--only') opts.only = String(argv[++i] || '').split(',').filter(Boolean);
    else if (!opts.source) opts.source = argv[i];
    else usage(`one deck source only (also got ${argv[i]})`);
  }
  if (!opts.source || !fs.existsSync(opts.source)) usage('name a deck source that exists');
  if (!fs.existsSync(path.join(opts.skill, 'assemble.py')) || !fs.existsSync(path.join(opts.skill, 'cdp.cjs'))) usage(`--skill must name a skill tree with assemble.py and cdp.cjs (got ${opts.skill})`);
  const unknown = opts.only.filter((s) => !STEPS[s]);
  if (unknown.length || !opts.only.length) usage(`--only takes step names (unknown: ${unknown.join(', ') || 'none given'})`);
  return opts;
}

function notesOf(source) {
  return [...source.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/g)].map((m) => {
    const note = m[1].match(/<aside class="notes">([\s\S]*?)<\/aside>/);
    return note ? note[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
  });
}

async function main() {
  const opts = parse(process.argv.slice(2));
  const source = path.resolve(opts.source);
  const name = path.basename(path.dirname(source));
  const text = fs.readFileSync(source, 'utf8');
  const work = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `check-stage-${name}-`));
  fs.writeFileSync(path.join(work, 'source.html'), text);
  const built = spawnSync('python3', [path.join(opts.skill, 'assemble.py'), path.join(work, 'source.html')],
    { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
  const deck = path.join(work, 'deck.html');
  if (built.status !== 0 || !fs.existsSync(deck)) {
    red(`the source does not assemble (exit ${built.status}): ${`${built.stdout}${built.stderr}`.trim().split('\n').pop()}`,
      'make assemble.py build the deck before its stage can be driven');
    return finish(name);
  }

  const { launch } = require(path.join(opts.skill, 'cdp.cjs'));
  let browser;
  try {
    browser = await launch({ width: DRIVE[0], height: DRIVE[1] });
  } catch (error) {
    if (error.code !== 'NO_CHROME') throw error;
    console.log(`check-stage ${name}: not driven -- no Chrome or Chromium found; set CHROME_BIN to one and run again`);
    process.exit(3);
  }
  const errors = [];
  try {
    browser.onAny(({ method, params }) => {
      if (method !== 'Runtime.exceptionThrown') return;
      const e = params.exceptionDetails;
      errors.push(((e.exception && e.exception.description) || e.text || 'uncaught exception').split('\n')[0]);
    });
    await browser.send('Browser.setPermission', { permission: { name: 'fullscreen', allowWithoutGesture: true }, setting: 'granted' });
    const d = await drive(browser, `file://${deck}`, notesOf(text));
    if (d) for (const step of opts.only) await STEPS[step](d);
  } finally {
    await browser.close();
  }
  judge(!errors.length, `the stage threw nothing while it was driven${errors.length ? ` (it threw: ${errors.slice(0, 2).join(' | ')})` : ''}`,
    `make ${RUNTIME} run without an exception: ${errors[0] || ''}`);
  return finish(name);
}

// The drive: the deck opened in the browser and the hands that move it. Returns null,
// red already said, when the stage never starts.
async function drive(browser, page, notes) {
  let visits = 0;
  const settle = () => browser.evaluate('() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))');
  const d = {
    browser, notes, settle,
    // A new query each time: a change of #hash alone would not reload the page.
    async open(slide, still = false) {
      visits += 1;
      await browser.goto(`${page}?${still ? 'still&' : ''}visit=${visits}#${slide}`);
      await settle();
    },
    async show(slide) { await browser.evaluate(`() => window.deck.show(${slide - 1}, 0)`); await settle(); },
    state: () => browser.evaluate(painted.toString()),
    async press(key) {
      const [code, vk] = KEYS[key];
      const text = key === 'Enter' ? '\r' : key.length === 1 ? key : undefined;
      const modifiers = key === '?' ? 8 : 0;
      await browser.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, text, modifiers });
      await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, modifiers });
      await settle();
    },
    async click(x, y) {
      await browser.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await browser.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
      await browser.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
      await settle();
    },
    async resize(width, height) {
      await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await settle();
    },
  };
  await d.open(1);
  d.count = await browser.evaluate('() => window.deck ? window.deck.count : 0');
  if (!d.count) {
    red('the stage did not start: window.deck is missing after the deck loaded',
      `make ${RUNTIME} run at the end of the single file and publish window.deck = { show, count, steps, at }`);
    return null;
  }
  d.steps = await browser.evaluate('() => window.deck.steps');
  const total = String(d.count).padStart(2, '0');
  d.label = (n) => `${String(n).padStart(2, '0')} / ${total}`;
  d.where = (s) => `slide ${s.front || 'none'} in front${s.hash ? `, address ${s.hash}` : ''}`;
  // In front, at its address, and its head's counter -- when it has one -- says so.
  d.counted = (s, n) => s.front === n && s.hash === `#${n}` && (!/\d\d \/ \d\d/.test(s.counter) || s.counter.includes(d.label(n)));
  return d;
}

function finish(name) {
  if (reds) {
    console.log(`check-stage ${name}: RED (${reds})`);
    process.exit(1);
  }
  console.log(`check-stage ${name}: green`);
}

main().catch((error) => {
  console.log(`check-stage: the drive broke -- ${error.stack || error.message}`);
  process.exit(4);
});
