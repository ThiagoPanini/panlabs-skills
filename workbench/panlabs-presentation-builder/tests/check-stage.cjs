#!/usr/bin/env node
// check-stage -- the layer-3 ruler of panlabs-presentation-builder (#277): the stage runtime
// of the single file, driven by a script the way a presenter drives it, one step per
// behaviour, each step red when its behaviour breaks.
//
//   node check-stage.cjs <deck>/source.html [--skill <skill tree>] [--only <step>,...] [--lang <code>]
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
//   click       a click on the slide advances, wherever it lands -- its left quarter too
//   notes       n opens the presenter notes with the line of the slide in front, the
//               line follows the deck, n and Escape close them
//   overview    o shows every slide whole inside the window, side by side; the arrows
//               and Enter, or a click on a tile, lead to the chosen slide; Escape leaves;
//               (#320) Home and End take the focus to the first and the last tile, PgDn
//               and PgUp a row, ? h and f answer inside it as outside; the notes and the
//               list open before it leave the grid bare and come back when it leaves, so
//               no tile has a panel on its centre
//   help        ? and h open the key list, written in the deck's language (the lang of
//               the stage and of the page: Portuguese for pt, English otherwise; --lang
//               declares the deck in another one) and naming every command, every key
//               the stage answers (Enter, the overview's, included) and the click; ? and
//               Escape close it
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
//   hover       (#281) under the mouse each of the four pieces the kit makes react -- card,
//               diagram node (the decision's diamond too), row of a list or table, chart
//               mark -- goes one step up:
//               the surface for a block, #F98F6C for the accent block, the paint for a
//               mark; its border does not change, nor the background, paint or opacity of
//               anything else on the slide
//   tooltip     over a chart mark the tooltip shows the mark's label, value and line of
//               context, in that order, beside the pointer; off the mark it is gone
//   touch       with a pointer that cannot hover, nothing reacts under it
//   idle        a cursor parked for the stage's time disappears, and the piece under it
//               lets go of the highlight
//   reduced     the highlight has a transition, and with reduced motion (emulated) none
//   beats       (#283) the first slide built by steps opens at beat zero with its title
//               in view and something besides; → reveals one beat at a time and ← takes
//               one back; the dots beside the counter are one per advance, lit up to the
//               beat on screen; past the last beat → leaves the slide; and reached by ←
//               from the slide after it, the slide is whole; (#320) o and Enter, or a click
//               on its own tile, bring the slide back at the beat it was left at
//   entrances   surge waits hidden 10 px below its place, light waits as a colourless
//               ghost at 22%, focus waits like surge and dims to 38% once a later beat is
//               on screen; each is whole at its beat, and the beat takes 360 ms
//   beatHover   under the mouse a card built by steps keeps the hover's transition beside
//               the beat's own, the same as a card without steps
//   beatReduced the beat has a transition, and with reduced motion (emulated) none
//
// Headless Chrome starts with a pointer that cannot hover, and the protocol cannot change
// that: hover, tooltip and idle drive a second browser, started with a mouse on its
// command line (MOUSE); touch drives the first one. The chart mark is planted by the steps that need one: a small chart drawn the way the
// designer draws one (each mark painted with var(--bar) or var(--accent) and carrying
// data-tip-label, data-tip and data-tip-context), because what is measured here is the
// kit's reaction and the stage's tooltip, not the designer. The pieces are read on the
// dark ground, the one the approved values were judged on.
//
// The steps (#283) are read on the first block of each kind; still and print already read
// every step revealed. Deliberately not measured here: which slides a deck builds by
// steps, and how many -- that is the deck's, and the render check's step rulers judge it.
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
    lang: [(document.querySelector('.stage') || document.documentElement).getAttribute('lang') || '', document.documentElement.lang],
    tiles: slides.map((s) => { const r = s.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }),
    window: [innerWidth, innerHeight],
  };
}

// The slides whose centre is painted by something that is not the slide: a panel sits on
// the tile (#320). Slide numbers, 1-based.
function covered() {
  return [...document.querySelectorAll('.stage > .slide')].map((slide, i) => {
    const r = slide.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return hit && slide.contains(hit) ? 0 : i + 1;
  }).filter(Boolean);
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
    // An element with no box (display: none, as the beat dots are on the frozen stage) has
    // no place to keep.
    boxes: [...slide.querySelectorAll('*')].filter((el) => el.getClientRects().length).map((el) => {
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

// The first slide on the dark ground holding each selector; null asks for the first dark
// slide, where a chart is planted.
function located(selectors) {
  const dark = [...document.querySelectorAll('.stage > .slide')].map((s, i) => [s, i + 1])
    .filter(([s]) => !s.classList.contains('on-accent') && !s.classList.contains('on-white'));
  return selectors.map((sel) => (sel === null ? (dark[0] || [null, 0])[1] : (dark.find(([s]) => s.querySelector(sel)) || [null, 0])[1]));
}

// A small chart drawn the way the designer draws one, on the slide in front, over
// everything else there: three marks, the middle one on the accent.
function plantChart() {
  const slide = document.querySelector('.stage > .slide.is-current');
  if (slide.querySelector('.stage-probe-chart')) return true;
  const figure = document.createElement('figure');
  figure.className = 'chart stage-probe-chart';
  figure.style.cssText = 'position:absolute;right:64px;bottom:64px;margin:0;z-index:9;animation:none';
  const mark = (probe, x, height, paint, label, value, context) => `<rect data-probe="${probe}" x="${x}" y="${160 - height}" width="100" height="${height}"` +
    ` style="fill:var(${paint})" data-tip-label="${label}" data-tip="${value}" data-tip-context="${context}"></rect>`;
  figure.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="160" viewBox="0 0 360 160">' +
    mark('bar', 0, 60, '--bar', 'Reads', '12 slides', 'a quarter of the deck') +
    mark('accent', 130, 160, '--accent', 'Builds', '48 slides', 'four times the reads') +
    mark('bar-2', 260, 30, '--bar', 'Reviews', '6 slides', 'half the reads') + '</svg>';
  slide.appendChild(figure);
  return true;
}

// Every element of the slide in front as it is painted, and the piece `sel` names there:
// its centre, whether it waits for a step, and one step up on this slide's ground.
function looked(sel) {
  const slide = document.querySelector('.stage > .slide.is-current');
  const all = [...slide.querySelectorAll('*')];
  const el = slide.querySelector(sel);
  const probe = (value) => {
    const p = document.createElement('span');
    p.style.cssText = `position:absolute;animation:none;background:${value}`;
    slide.appendChild(p);
    const paint = getComputedStyle(p).backgroundColor;
    p.remove();
    return paint;
  };
  const name = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/)[0]}` : '');
  const r = el && el.getBoundingClientRect();
  const tip = document.querySelector('.stage-tip');
  const t = tip.getBoundingClientRect();
  return {
    at: all.indexOf(el),
    center: r ? [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)] : null,
    up: { surface: probe('var(--surface-up)'), bar: probe('var(--bar-up)'), decision: probe('rgba(255,255,255,0.14)') },
    paint: all.map((e) => {
      const s = getComputedStyle(e);
      return { name: name(e), background: s.backgroundColor, fill: s.fill, opacity: s.opacity,
        border: `${s.borderTopColor} ${s.borderRightColor} ${s.borderBottomColor} ${s.borderLeftColor} ${s.borderTopWidth}` };
    }),
    cursor: el ? getComputedStyle(el).cursor : '',
    tip: { shown: !tip.hidden && getComputedStyle(tip).display !== 'none' && t.width > 0, lines: [...tip.children].map((c) => c.textContent), box: [t.left, t.top, t.right, t.bottom] },
  };
}

// Resolves once every finite animation and transition has ended (at most 3 s), and two
// frames have been painted after.
function rest() {
  const finite = document.getAnimations().filter((a) => a.effect && Number.isFinite(a.effect.getComputedTiming().endTime));
  return Promise.race([Promise.all(finite.map((a) => a.finished.catch(() => null))), new Promise((done) => setTimeout(done, 3000))])
    .then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))));
}

// How long the cursor takes to disappear over the piece `sel`, the mouse left alone; -1
// when it has not after 6 s.
function parked(sel) {
  const el = document.querySelector(`.stage > .slide.is-current ${sel}`);
  const start = performance.now();
  return new Promise((done) => {
    const tick = () => {
      if (getComputedStyle(el).cursor === 'none') return done(Math.round(performance.now() - start));
      if (performance.now() - start > 6000) return done(-1);
      return setTimeout(tick, 50);
    };
    tick();
  });
}

// The transition, in ms, of the property that carries the highlight of the piece `sel`
// on slide `n`: 0 when it has none.
function timing([n, sel, property]) {
  const el = document.querySelectorAll('.stage > .slide')[n - 1].querySelector(sel);
  const s = getComputedStyle(el);
  const names = s.transitionProperty.split(',').map((x) => x.trim());
  const times = s.transitionDuration.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 1 : 1000));
  const i = names.findIndex((p) => p === 'all' || p === property || (property === 'background-color' && p === 'background'));
  return i < 0 ? 0 : times[i % times.length];
}

// The slide in front as a presenter sees its beats (#283): each block built by steps with
// its beat, its entrance and how it is painted -- its opacity along its ancestors, how far
// it sits below its place, whether it is drained of colour --, the title's opacity, how
// many elements with text of their own are painted besides the title and the head, and the
// dots beside the counter, lit or not by their paint.
function built() {
  const slide = [...document.querySelectorAll('.stage > .slide')].find((s) => getComputedStyle(s).visibility === 'visible');
  const shown = (el) => {
    let o = 1;
    for (let e = el; e && e !== slide.parentNode; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility !== 'visible') return 0;
      o *= Number(s.opacity);
    }
    return Math.round(o * 100) / 100;
  };
  const head = slide.querySelector('.head');
  const title = slide.querySelector('.title') || slide.querySelector('h1, h2');
  const own = (el) => [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
  return {
    blocks: [...slide.querySelectorAll('[data-step]')].map((el) => {
      const s = getComputedStyle(el);
      return { beat: Number(el.getAttribute('data-step')) || 1, entrance: el.getAttribute('data-step-in') || 'surge',
        opacity: shown(el), shift: s.transform === 'none' ? 0 : new DOMMatrix(s.transform).m42, grey: /grayscale\(1\)/.test(s.filter) };
    }),
    title: title ? shown(title) : null,
    besides: [...slide.querySelectorAll('*')].filter((el) => own(el) && !el.closest('.head, aside') && !(title && title.contains(el)) && shown(el) > 0.9).length,
    dots: head ? [...head.querySelectorAll('.stage-beats > *')].filter((el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0)
      .map((el) => ({ lit: Number(getComputedStyle(el).opacity) > 0.9 })) : [],
  };
}

// The first block entering by each of the three entrances (#283): its slide, its beat and
// its place among the slide's blocks built by steps; slide 0 when the deck has none.
function entering(kinds) {
  const slides = [...document.querySelectorAll('.stage > .slide')];
  return kinds.map((kind) => {
    for (let i = 0; i < slides.length; i++) {
      const blocks = [...slides[i].querySelectorAll('[data-step]')];
      const at = blocks.findIndex((el) => (el.getAttribute('data-step-in') || 'surge') === kind);
      if (at >= 0) return { kind, slide: i + 1, beat: Number(blocks[at].getAttribute('data-step')) || 1, at };
    }
    return { kind, slide: 0 };
  });
}

// The transition, in ms, of `property` on the block built by steps at place `at` of slide `n`.
function beatTiming([n, at, property]) {
  const el = document.querySelectorAll('.stage > .slide')[n - 1].querySelectorAll('[data-step]')[at];
  const s = getComputedStyle(el);
  const names = s.transitionProperty.split(',').map((x) => x.trim());
  const times = s.transitionDuration.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 1 : 1000));
  const i = names.findIndex((p) => p === 'all' || p === property);
  return i < 0 ? 0 : times[i % times.length];
}

// ---- the steps -------------------------------------------------------------------------
// Each one takes the drive (see drive() below) and judges its behaviour, opening the deck
// afresh first.

// The mouse (#281): the pieces that react, each with what carries its highlight, what one
// step up is, and the rule of the kit that raises it.
const KIT = 'kit/kit.css';
const ACCENT_UP = 'rgb(249, 143, 108)'; // #F98F6C: the accent block one step up (#267)
const AWAY = [4, 4]; // the slide's corner, over no piece
// Headless Chrome reports a pointer that cannot hover -- the touch step drives that one --
// and the protocol's media emulation ignores hover: the mouse a presenter holds is given
// on Chrome's command line, to a second browser.
const MOUSE = ['--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'];
const PIECES = [
  { name: 'card', sel: '.card:not(.is-accent)', paint: 'background', up: 'surface',
    rule: '.card:not(.is-accent):hover { background: var(--surface-up); }' },
  { name: 'accent card', sel: '.card.is-accent', paint: 'background', up: 'accent',
    rule: ':is(.card, .node).is-accent:hover { background: var(--accent-up); }, with --accent-up: #F98F6C' },
  { name: 'diagram node', sel: '.node:not(.is-accent):not(.decision)', paint: 'background', up: 'surface',
    rule: '.node:not(.is-accent):not(.decision):hover { background: var(--surface-up); }' },
  { name: 'decision node', sel: '.node.decision:not(.is-accent)', paint: 'background', up: 'decision',
    rule: '.node.decision:not(.is-accent):hover { background: rgba(255,255,255,0.14); } -- its diamond is 10% white, above --surface-up' },
  { name: 'accent node', sel: '.node.is-accent', paint: 'background', up: 'accent',
    rule: ':is(.card, .node).is-accent:hover { background: var(--accent-up); }, with --accent-up: #F98F6C' },
  { name: 'row', sel: '.rows > :not(.is-key)', paint: 'background', up: 'surface',
    rule: '.rows > :hover { background: var(--surface-up); }' },
  { name: 'chart mark', sel: '.chart [data-probe="bar"]', chart: true, paint: 'fill', up: 'bar',
    rule: '.chart [data-tip]:hover { --bar: var(--bar-up); --accent: var(--accent-up); }, with --bar-up one step above --bar' },
  { name: 'accent chart mark', sel: '.chart [data-probe="accent"]', chart: true, paint: 'fill', up: 'accent',
    rule: '.chart [data-tip]:hover { --bar: var(--bar-up); --accent: var(--accent-up); }, with --accent-up: #F98F6C' },
];
// What the planted chart's marks carry, in the order the tooltip shows it.
const TIPS = {
  bar: ['Reads', '12 slides', 'a quarter of the deck'],
  accent: ['Builds', '48 slides', 'four times the reads'],
};

// Runs a page function with one argument.
const run = (d, fn, arg) => d.browser.evaluate(arg === undefined ? fn.toString() : `() => (${fn})(${JSON.stringify(arg)})`);
// Every piece, with the slide it is read on (0: the deck has none on the dark ground).
async function locate(d) {
  const slides = await run(d, located, PIECES.map((p) => (p.chart ? null : p.sel)));
  return PIECES.map((p, i) => ({ ...p, slide: slides[i] }));
}
// The mouse moved to (x, y), and the slide left to rest.
async function point(d, [x, y]) {
  await d.browser.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await d.settle();
  await run(d, rest);
}
// A piece's slide in front with every step revealed, the chart planted when the piece is
// a mark, the mouse over no piece, and the slide at rest.
async function present(d, piece) {
  await d.browser.evaluate(`() => window.deck.show(${piece.slide - 1}, window.deck.steps[${piece.slide - 1}])`);
  if (piece.chart) await run(d, plantChart);
  await point(d, AWAY);
}
// Elements whose background, paint or opacity differ between two looks, but `skip`.
const changed = (before, after, skip) => after.paint
  .map((p, i) => (i !== skip && ['background', 'fill', 'opacity'].some((k) => before.paint[i] && before.paint[i][k] !== p[k]) ? p.name : null))
  .filter(Boolean);
// The drive whose browser has a mouse; null, red already said, when its stage never starts.
async function withMouse(d) {
  const m = await d.mouse();
  if (m && !(await m.browser.evaluate("() => matchMedia('(hover: hover)').matches"))) throw new Error(`Chrome started with ${MOUSE[0]} still reports no pointer that hovers`);
  return m;
}
// Resolves true once full screen is (or is not) on, as asked; false after 2 s.
const fullScreenIs = (d, want) => d.browser.evaluate(`() => new Promise((done) => {
  if (Boolean(document.fullscreenElement) === ${want}) return done(true);
  document.addEventListener('fullscreenchange', () => done(Boolean(document.fullscreenElement) === ${want}), { once: true });
  setTimeout(() => done(false), 2000);
})`);
const missing = (piece) => red(`the deck has no ${piece.name} on a dark slide, so how it meets the mouse is not measured`,
  'drive this step with a deck that has one of each piece on the dark ground -- the smoke deck has');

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
    await d.show(start);
    await d.click(Math.round(w * 0.1), Math.round(h / 2));
    s = await d.state();
    judge(s.front === start + 1, `a click on the left quarter advances too: slide ${start} to ${start + 1} (${d.where(s)})`,
      `make a click anywhere on the slide call next() in ${RUNTIME} -- the click advances, and going back is the keys'`);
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

    // (#320) The keys the key list names answer inside the overview too: the first and the
    // last tile, a row up and down, and the keys of the stage that are no deck move.
    const inOverview = async (...keys) => { await d.open(1); await d.press('o'); for (const key of keys) await d.press(key); return d.state(); };
    const across = (tiles) => tiles.filter(([, y]) => near(y, tiles[0][1], 1)).length;
    s = await inOverview('End', 'Enter');
    judge(s.front === d.count && s.painted.length === 1, `in the overview End takes the focus to the last tile and Enter opens it: slide ${d.count} (${d.where(s)})`,
      `make End in the overview of ${RUNTIME} move the focus to the last slide, and Home to the first, before Enter opens it`);
    s = await inOverview('End', 'Home', 'Enter');
    judge(s.front === 1 && s.painted.length === 1, `in the overview Home takes the focus back to the first tile: slide 1 (${d.where(s)})`,
      `make Home in the overview of ${RUNTIME} move the focus to the first slide, and End to the last`);
    await d.open(1);
    await d.press('o');
    const cols = across((await d.state()).tiles);
    await d.press('PageDown');
    await d.press('Enter');
    s = await d.state();
    const below = Math.min(d.count, 1 + cols);
    judge(s.front === below && s.painted.length === 1, `in the overview PgDn takes the focus down a row, ${cols} tiles across: slide ${below} (${d.where(s)})`,
      `make PgDn and PgUp in the overview of ${RUNTIME} move the focus a row, as ↓ and ↑ do`);
    await d.press('o');
    await d.press('PageUp');
    await d.press('Enter');
    s = await d.state();
    const above = Math.max(1, below - cols);
    judge(s.front === above && s.painted.length === 1, `in the overview PgUp takes the focus up a row: slide ${above} (${d.where(s)})`,
      `make PgDn and PgUp in the overview of ${RUNTIME} move the focus a row, as ↓ and ↑ do`);
    await d.open(1);
    await d.press('o');
    await d.press('?');
    s = await d.state();
    const listed = s.help !== null;
    await d.press('h');
    s = await d.state();
    judge(listed && s.help === null, `in the overview ? opens the key list and h closes it (${listed ? 'opened' : '? did nothing'}, ${s.help === null ? 'closed' : 'still open'})`,
      `leave ? and h to the KEYS table inside the overview of ${RUNTIME}: mark their line overview: true and let the overview's branch fall through to it`);
    await d.press('?');
    await d.press('Escape');
    s = await d.state();
    judge(s.painted.length === 1 && s.help === null, `Escape leaves the overview and the key list opened inside it (${s.painted.length} painted, ${s.help === null ? 'list closed' : 'list still open'})`,
      `make setOverview() in ${RUNTIME} give the panels back as they were before the overview, so the list opened inside it does not outlive it`);
    await d.open(1);
    await d.press('o');
    const entering = fullScreenIs(d, true);
    await d.press('f');
    const entered = await entering;
    const leaving = fullScreenIs(d, false);
    await d.press('f');
    const left = entered && await leaving;
    judge(entered && left, `in the overview f enters full screen and f leaves it (${entered ? 'entered' : 'never entered'}, ${left ? 'left' : 'never left'})`,
      `leave f to the KEYS table inside the overview of ${RUNTIME}: mark its line overview: true`);

    // (#320) Panels open before the overview do not sit on the grid: they are put away when
    // it opens and given back when it leaves, the note of the slide it leaves on. The window
    // is low, so the grid reaches down to where the notes panel sits.
    const noted = Math.max(1, d.notes.findIndex(Boolean) + 1);
    await d.resize(DRIVE[0], 300);
    try {
      await d.open(noted);
      await d.press('n');
      const before = await d.state();
      await d.press('o');
      s = await d.state();
      const under = await run(d, covered);
      judge(before.notes !== null && s.notes === null && !under.length,
        `with the notes open, the overview shows the grid bare: notes ${s.notes === null ? 'put away' : 'still painted on it'}, ${under.length ? `${under.length} of ${d.count} tiles have something on their centre (${under.slice(0, 6).join(', ')})` : `no tile of ${d.count} has anything on its centre`}`,
        `make setOverview(true) in ${RUNTIME} hide .stage-notes and .stage-help and remember them, so no panel sits over a tile`);
      await d.press('Escape');
      s = await d.state();
      judge(s.painted.length === 1 && s.notes !== null, `Escape leaves the overview and gives the notes back (${s.painted.length} painted, notes ${s.notes === null ? 'still closed' : 'open'})`,
        `make setOverview(false) in ${RUNTIME} open the notes again when they were open before the overview`);
    } finally {
      await d.resize(...DRIVE);
    }
  },

  async help(d) {
    // The words a key list uses for each command and each key the stage answers, in the
    // two languages it is written in (the review of #271: the list once left out PageUp,
    // PageDown, h and Escape, and was Portuguese whatever the deck's language).
    const WORDS = {
      pt: ['avança', 'volta', 'clique', 'primeiro', 'último', 'visão geral', 'notas', 'tela cheia', 'esta lista', 'espaço'],
      en: ['next', 'back', 'click', 'first', 'last', 'overview', 'notes', 'full screen', 'this list', 'space'],
    };
    const KEYNAMES = ['pgdn', 'pgup', 'backspace', 'esc', 'enter', '?'];
    const FOREIGN = {
      pt: /\b(next|previous|back|first|last|overview|notes|full ?screen|help|keys?|click|space)\b/gi,
      en: /(avança|volta|primeiro|último|visão|notas|tela cheia|clique|espaço|lista)/gi,
    };
    await d.open(1);
    await d.press('?');
    let s = await d.state();
    judge(s.help !== null, `? opens the key list (${s.help === null ? 'nothing painted' : `"${s.help.slice(0, 50)}..."`})`,
      `make ? and h toggle .stage-help in ${RUNTIME}`);
    const declared = d.lang || 'pt-BR';
    judge(s.lang.every((l) => l === declared), `the deck's language, ${declared}, is the lang of the stage and of the page (${s.lang.map((l) => l || 'none').join(', ')})`,
      'make assemble.py write the lang the source\'s <title> declares (pt-BR when it declares none) on <html> and on <main class="stage">');
    if (s.help !== null) {
      const language = /^pt\b/i.test(declared) ? 'pt' : 'en';
      const text = s.help.toLowerCase();
      const missing = [...WORDS[language], ...KEYNAMES].filter((word) => !text.includes(word));
      if (!/(^|\s)h(\s|$)/.test(text)) missing.push('h');
      const foreign = s.help.match(FOREIGN[language]) || [];
      judge(!missing.length && !foreign.length, `the key list is in the deck's language (${language}) and names every command, key and the click${missing.length ? ` (missing: ${missing.join(', ')})` : ''}${foreign.length ? ` (in another language: ${foreign.join(', ')})` : ''}`,
        `write the key list from the KEYS table of ${RUNTIME}, in the stage's lang: one line per command, with every key it answers and the click`);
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
    await d.open(1);
    const entering = fullScreenIs(d, true);
    await d.press('f');
    const entered = await entering;
    const leaving = fullScreenIs(d, false);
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

  async hover(plain) {
    const d = await withMouse(plain);
    if (!d) return;
    await d.open(1);
    const borders = [];
    const others = [];
    for (const piece of await locate(d)) {
      if (!piece.slide) { missing(piece); continue; }
      await present(d, piece);
      const before = await run(d, looked, piece.sel);
      await point(d, before.center);
      const after = await run(d, looked, piece.sel);
      const want = piece.up === 'accent' ? ACCENT_UP : before.up[piece.up];
      const was = before.paint[before.at][piece.paint];
      const now = after.paint[after.at][piece.paint];
      judge(now === want && was !== want, `under the mouse the ${piece.name} on slide ${piece.slide} goes one step up: ${piece.paint} ${was} to ${now} (one step up: ${want})`,
        `give ${KIT}, under @media (hover: hover), the rule ${piece.rule}`);
      if (before.paint[before.at].border !== after.paint[after.at].border) borders.push(`${piece.name}: ${before.paint[before.at].border} to ${after.paint[after.at].border}`);
      const moved = changed(before, after, after.at);
      if (moved.length) others.push(`${piece.name} raised, ${moved.length} other(s) changed: ${[...new Set(moved)].slice(0, 3).join(', ')}`);
    }
    judge(!borders.length, `the border of the piece under the mouse stays as it is${borders.length ? ` (${borders.slice(0, 2).join('; ')})` : ''}`,
      `leave the border of the piece under the mouse as it is: the hover rules in ${KIT} raise its background or paint, nothing else`);
    judge(!others.length, `nothing else on the slide changes background, paint or opacity while one piece is raised${others.length ? ` (${others.slice(0, 2).join('; ')})` : ''}`,
      `raise only the piece under the mouse: no hover rule in ${KIT} may touch the background or the opacity of its neighbours`);
  },

  async tooltip(plain) {
    const d = await withMouse(plain);
    if (!d) return;
    await d.open(1);
    const [bar, accent] = (await locate(d)).filter((p) => p.chart);
    if (!bar.slide) return missing(bar);
    await present(d, bar);
    for (const [piece, lines] of [[bar, TIPS.bar], [accent, TIPS.accent]]) {
      const at = (await run(d, looked, piece.sel)).center;
      await point(d, at);
      const { tip } = await run(d, looked, piece.sel);
      const [l, t, r, b] = tip.box;
      const gap = Math.hypot(Math.max(l - at[0], 0, at[0] - r), Math.max(t - at[1], 0, at[1] - b));
      judge(tip.shown && JSON.stringify(tip.lines) === JSON.stringify(lines) && gap <= 48,
        `over the ${piece.name} the tooltip shows label, value and context beside the pointer (${tip.shown ? `"${tip.lines.join(' | ')}", ${Math.round(gap)} px from it` : 'not shown'}; expected "${lines.join(' | ')}")`,
        `make the mousemove handler in ${RUNTIME} fill .stage-tip with the mark's data-tip-label, data-tip and data-tip-context, one line each in that order, and place it beside the pointer`);
    }
    await point(d, AWAY);
    const { tip } = await run(d, looked, bar.sel);
    judge(!tip.shown, `off the marks the tooltip is gone (${tip.shown ? `still showing "${tip.lines.join(' | ')}"` : 'hidden'})`,
      `make the mousemove handler in ${RUNTIME} hide .stage-tip whenever the pointer is not over a [data-tip] mark`);
  },

  // On the first browser, which headless Chrome starts with a pointer that cannot hover.
  async touch(d) {
    await d.open(1);
    if (!(await d.browser.evaluate("() => matchMedia('(hover: none)').matches"))) throw new Error('this Chrome reports a pointer that hovers by default: the touch step has no pointer that cannot hover to drive');
    const reacted = [];
    for (const piece of await locate(d)) {
      if (!piece.slide) { missing(piece); continue; }
      await present(d, piece);
      const before = await run(d, looked, piece.sel);
      await point(d, before.center);
      const after = await run(d, looked, piece.sel);
      const moved = changed(before, after, -1);
      if (moved.length) reacted.push(`${piece.name}: ${[...new Set(moved)].slice(0, 2).join(', ')} changed`);
      if (after.tip.shown) reacted.push(`${piece.name}: the tooltip opened`);
    }
    judge(!reacted.length, `with a pointer that cannot hover nothing reacts under it: no piece changes and no tooltip opens${reacted.length ? ` (${reacted.slice(0, 3).join('; ')})` : ''}`,
      `keep every hover rule in ${KIT} under @media (hover: hover), and open the tooltip in ${RUNTIME} only when matchMedia('(hover: hover)') matches`);
  },

  async idle(plain) {
    const d = await withMouse(plain);
    if (!d) return;
    await d.open(1);
    const [piece] = await locate(d);
    if (!piece.slide) return missing(piece);
    await present(d, piece);
    const before = await run(d, looked, piece.sel);
    await point(d, before.center);
    const raised = await run(d, looked, piece.sel);
    judge(raised.paint[raised.at].background !== before.paint[before.at].background, `the ${piece.name} under the mouse is raised before the cursor parks -- the idle step has a highlight to let go of`,
      `give ${KIT}, under @media (hover: hover), the rule ${piece.rule}`);
    const ms = await run(d, parked, piece.sel);
    await run(d, rest);
    const after = await run(d, looked, piece.sel);
    judge(ms >= 0, `parked over the ${piece.name}, the cursor disappears (${ms >= 0 ? `after ${(ms / 1000).toFixed(1)} s` : 'still there after 6 s'})`,
      `make the mousemove handler in ${RUNTIME} mark the stage .is-idle once the mouse rests, and ${STYLE} hide the cursor under .stage.is-idle`);
    judge(after.paint[after.at].background === before.paint[before.at].background,
      `with the cursor gone the ${piece.name} lets go of the highlight (${after.paint[after.at].background}, at rest ${before.paint[before.at].background})`,
      `prefix every hover rule in ${KIT} with .stage:not(.is-idle), so a parked cursor leaves no piece raised`);
  },

  async reduced(d) {
    const read = async () => {
      await d.open(1);
      const out = [];
      for (const piece of await locate(d)) {
        if (!piece.slide) { missing(piece); continue; }
        if (piece.chart) await present(d, piece);
        out.push([piece.name, await run(d, timing, [piece.slide, piece.sel, piece.paint === 'fill' ? 'fill' : 'background-color'])]);
      }
      return out;
    };
    const told = (list) => list.map(([name, ms]) => `${name} ${Math.round(ms)} ms`).join(', ');
    const moving = await read();
    const none = moving.filter(([, ms]) => !(ms > 0));
    judge(!none.length, `without reduced motion the highlight of every piece has a transition (${told(moving)})`,
      `give ${KIT} a transition on the background of .card, .node and .rows > * and on the fill of .chart [data-tip] -- with none, the reduced step measures nothing`);
    await d.browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    try {
      const left = (await read()).filter(([, ms]) => ms > 0);
      judge(!left.length, `with reduced motion the highlight of every piece swaps with no transition${left.length ? ` (still: ${told(left)})` : ''}`,
        `give ${KIT} an @media (prefers-reduced-motion: reduce) that sets transition: none on .card, .node, .rows > * and .chart [data-tip]`);
    } finally {
      await d.browser.send('Emulation.setEmulatedMedia', { features: [] });
    }
  },

  async beats(d) {
    const n = d.steps.findIndex((s) => s > 0) + 1;
    if (!n) {
      return red('the deck builds no slide by steps, so its beats are not driven',
        'drive this step with a deck that builds a slide by steps -- the smoke deck does');
    }
    const total = d.steps[n - 1];
    const look = async () => { await run(d, rest); return { s: await d.state(), b: await run(d, built) }; };
    // Revealed: painted above the ghost, in its place, in colour.
    const revealed = (x) => x.opacity > 0.3 && Math.abs(x.shift) < 0.5 && !x.grey;
    const at = (x, slide, k) => {
      const wrong = x.b.blocks.filter((blk) => revealed(blk) !== (blk.beat <= k));
      const lit = x.b.dots.filter((dot) => dot.lit).length;
      return {
        ok: d.counted(x.s, slide) && !wrong.length && x.b.dots.length === total && lit === k,
        told: `slide ${x.s.front}${x.s.counter ? ` "${x.s.counter}"` : ''}: ${x.b.blocks.length - wrong.length} of ${x.b.blocks.length} blocks as beat ${k} shows them, ${lit} of ${x.b.dots.length} dots lit`,
      };
    };

    await d.open(n);
    const zero = await look();
    judge(zero.b.title !== null && zero.b.title > 0.9 && zero.b.besides > 0,
      `slide ${n} opens at beat zero with its title in view and something besides (title ${zero.b.title === null ? 'missing' : `at ${Math.round(zero.b.title * 100)}%`}, ${zero.b.besides} element(s) with text painted besides)`,
      `leave the title and part of the content of slide ${n} without data-step: a slide never arrives empty`);
    const opened = at(zero, n, 0);
    judge(opened.ok, `at beat zero no block waits revealed and the counter carries one dot per advance, none lit (${opened.told}; ${total} advance(s))`,
      `make ${RUNTIME} put beside the counter of a slide built by steps one dot per advance, lit up to the beat on screen, and ${STYLE} paint them`);

    const walk = [];
    for (let k = 1; k <= total; k++) {
      await d.press('ArrowRight');
      walk.push(at(await look(), n, k));
    }
    judge(walk.every((w) => w.ok), `→ reveals one beat at a time (${walk.map((w) => w.told).join(' | ')})`,
      `make next() in ${RUNTIME} reveal the next beat of the slide in front before it leaves the slide, and light one dot more`);

    await d.press('ArrowLeft');
    const back = at(await look(), n, total - 1);
    judge(back.ok, `← takes one beat back (${back.told})`,
      `make prev() in ${RUNTIME} take the last beat back before it leaves the slide`);

    await d.press('ArrowRight');
    await d.press('ArrowRight');
    const past = await d.state();
    judge(d.counted(past, Math.min(d.count, n + 1)), `past the last beat → leaves slide ${n} (${d.where(past)})`,
      `make next() in ${RUNTIME} go to the next slide once every beat of this one is revealed`);

    if (n < d.count) {
      await d.show(n + 1);
      await d.press('ArrowLeft');
      const whole = at(await look(), n, total);
      judge(whole.ok, `reached by ← from slide ${n + 1}, slide ${n} is whole (${whole.told})`,
        `make prev() in ${RUNTIME} show the slide before at its last beat: a slide reached from behind is whole`);
    }

    // (#320) The overview does not undo the beats shown: back on the slide it left from, by
    // Enter or by a click on its own tile, the slide keeps its beat.
    await d.open(n);
    await d.press('ArrowRight');
    await d.press('o');
    await d.press('Enter');
    const entered = at(await look(), n, 1);
    judge(entered.ok, `o then Enter on the same slide keeps beat 1 of ${total} (${entered.told})`,
      `make setOverview(false, n) in ${RUNTIME} keep step when n is the slide in front, and show(n, 0) only for another slide`);
    await d.press('o');
    const [x, y, w, h] = (await d.state()).tiles[n - 1];
    await d.click(Math.round(x + w / 2), Math.round(y + h / 2));
    const clicked = at(await look(), n, 1);
    judge(clicked.ok, `o then a click on its own tile keeps beat 1 of ${total} (${clicked.told})`,
      `make a click on a tile in ${RUNTIME} leave the overview through setOverview(false, n), which keeps the beat when n is the slide in front`);
  },

  async entrances(d) {
    await d.open(1);
    const want = {
      surge: { before: [0, 10, false], told: 'hidden 10 px below its place' },
      light: { before: [0.22, 0, true], told: 'a colourless ghost at 22%' },
      focus: { before: [0, 10, false], told: 'hidden 10 px below its place' },
    };
    const looks = (x, [opacity, shift, grey]) => near(x.opacity, opacity, 0.02) && near(x.shift, shift) && x.grey === grey;
    const told = (x) => `${Math.round(x.opacity * 100)}%${x.shift ? `, ${x.shift.toFixed(0)} px low` : ''}${x.grey ? ', grey' : ''}`;
    const fixes = {
      surge: `give ${STYLE} [data-step]:not(.is-on) { opacity: 0; transform: translateY(10px); }`,
      light: `give ${STYLE} [data-step][data-step-in="light"]:not(.is-on) { opacity: 0.22; filter: grayscale(1); transform: none; }`,
      focus: `give ${STYLE} a rule that dims to 38% a [data-step-in="focus"] block whose beat has passed, and make ${RUNTIME} mark it`,
    };
    const blockAt = async (e, beat) => {
      await d.browser.evaluate(`() => window.deck.show(${e.slide - 1}, ${beat})`);
      await d.settle();
      await run(d, rest);
      return (await run(d, built)).blocks[e.at];
    };
    for (const e of await run(d, entering, Object.keys(want))) {
      if (!e.slide) {
        red(`the deck has no block entering by ${e.kind}, so that entrance is not measured`,
          'drive this step with a deck that has one block of each entrance -- the smoke deck has');
        continue;
      }
      const before = await blockAt(e, e.beat - 1);
      const after = await blockAt(e, e.beat);
      judge(looks(before, want[e.kind].before) && looks(after, [1, 0, false]),
        `${e.kind}: the block on slide ${e.slide} waits ${want[e.kind].told} before beat ${e.beat} (${told(before)}) and is whole at it (${told(after)})`,
        fixes[e.kind === 'focus' ? 'surge' : e.kind]);
      if (e.kind === 'focus') {
        const later = e.beat < d.steps[e.slide - 1] ? await blockAt(e, e.beat + 1) : null;
        judge(later && near(later.opacity, 0.38, 0.02),
          `focus: once beat ${e.beat + 1} is on screen the block of beat ${e.beat} on slide ${e.slide} dims to 38% (${later ? told(later) : 'no later beat to dim it'})`,
          fixes.focus);
      }
      const ms = await run(d, beatTiming, [e.slide, e.at, 'opacity']);
      judge(near(ms, 360, 1), `${e.kind}: the beat takes ${Math.round(ms)} ms (expected 360 ms on the kit's curve)`,
        `give the [data-step] rule of ${STYLE} transition: opacity 360ms var(--ease), transform 360ms var(--ease), filter 360ms var(--ease)`);
    }
  },

  async beatHover(plain) {
    const d = await withMouse(plain);
    if (!d) return;
    await d.open(1);
    const piece = { name: 'card built by steps', sel: '.card[data-step]:not(.is-accent)' };
    const bare = '.card:not([data-step]):not(.is-accent)';
    const [slide, bareSlide] = await run(d, located, [piece.sel, bare]);
    if (!slide || !bareSlide) {
      return red('the deck has no card built by steps, or none without, on a dark slide, so whether a step keeps the hover is not measured',
        'drive this step with a deck that has both -- the smoke deck has');
    }
    await present(d, { ...piece, slide });
    const where = await run(d, looked, piece.sel);
    await point(d, where.center);
    const hover = await run(d, timing, [slide, piece.sel, 'background-color']);
    const own = await run(d, timing, [slide, piece.sel, 'opacity']);
    const kit = await run(d, timing, [bareSlide, bare, 'background-color']);
    judge(hover > 0 && near(hover, kit, 1) && own > 0,
      `under the mouse the ${piece.name} on slide ${slide} keeps the hover's transition (background ${Math.round(hover)} ms, a card without steps ${Math.round(kit)} ms) beside the beat's own (opacity ${Math.round(own)} ms)`,
      `list the hover's transition, background 160ms var(--ease), in the [data-step] rule of ${STYLE}: two transition declarations on one block replace each other`);
  },

  async beatReduced(d) {
    const n = d.steps.findIndex((s) => s > 0) + 1;
    if (!n) {
      return red('the deck builds no slide by steps, so how a beat meets reduced motion is not measured',
        'drive this step with a deck that builds a slide by steps -- the smoke deck does');
    }
    const read = async () => { await d.open(n); return run(d, beatTiming, [n, 0, 'opacity']); };
    const moving = await read();
    judge(moving > 0, `without reduced motion the beat on slide ${n} has a transition (${Math.round(moving)} ms)`,
      `give the [data-step] rule of ${STYLE} a transition -- with none, this step measures nothing`);
    await d.browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    try {
      const left = await read();
      judge(!(left > 0), `with reduced motion the beat on slide ${n} swaps with no transition${left > 0 ? ` (still ${Math.round(left)} ms)` : ''}`,
        `give ${STYLE} an @media (prefers-reduced-motion: reduce) that sets transition: none on [data-step] and on the beat dots`);
    } finally {
      await d.browser.send('Emulation.setEmulatedMedia', { features: [] });
    }
  },
};

// ---- the drive -------------------------------------------------------------------------

function usage(message) {
  console.log(`usage: node check-stage.cjs <deck>/source.html [--skill <skill tree>] [--only ${Object.keys(STEPS).join(',')}] [--lang <code>] -- ${message}`);
  process.exit(2);
}

function parse(argv) {
  const opts = { skill: SKILL, only: Object.keys(STEPS), source: null, lang: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--skill') opts.skill = path.resolve(argv[++i] || '.');
    else if (argv[i] === '--only') opts.only = String(argv[++i] || '').split(',').filter(Boolean);
    else if (argv[i] === '--lang') opts.lang = String(argv[++i] || '') || usage('--lang takes a language code, as en');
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
  // --lang declares the deck in another language, on the scratch copy's <title>.
  const read = fs.readFileSync(source, 'utf8');
  const text = opts.lang ? read.replace(/<title\b[^>]*>/, `<title lang="${opts.lang}">`) : read;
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
  const errors = [];
  const browsers = [];
  // A browser whose exceptions are collected; `flags` are Chrome's own (see MOUSE).
  const start = async (flags) => {
    const browser = await launch({ width: DRIVE[0], height: DRIVE[1], flags });
    browsers.push(browser);
    browser.onAny(({ method, params }) => {
      if (method !== 'Runtime.exceptionThrown') return;
      const e = params.exceptionDetails;
      errors.push(((e.exception && e.exception.description) || e.text || 'uncaught exception').split('\n')[0]);
    });
    await browser.send('Browser.setPermission', { permission: { name: 'fullscreen', allowWithoutGesture: true }, setting: 'granted' });
    return browser;
  };
  let browser;
  try {
    browser = await start([]);
  } catch (error) {
    if (error.code !== 'NO_CHROME') throw error;
    console.log(`check-stage ${name}: not driven -- no Chrome or Chromium found; set CHROME_BIN to one and run again`);
    process.exit(3);
  }
  try {
    const d = await drive(browser, `file://${deck}`, notesOf(text));
    if (d) {
      // The steps that need a mouse get a second browser, started once, given one.
      let mouse = null;
      d.mouse = async () => mouse || (mouse = await drive(await start(MOUSE), `file://${deck}`, notesOf(text)));
      d.lang = opts.lang || ((text.match(/<title\b[^>]*\blang="([^"]+)"/) || [])[1]);
      for (const step of opts.only) await STEPS[step](d);
    }
  } finally {
    for (const b of browsers) await b.close();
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
