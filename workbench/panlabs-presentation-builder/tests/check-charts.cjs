#!/usr/bin/env node
// check-charts -- the layer-5 ruler of panlabs-presentation-builder (#278): every chart a
// deck source declares is drawn by the skill's own assembler, the deck is opened in the
// browser, and the text the browser painted inside each chart is measured.
//
//   node check-charts.cjs <deck>/source.html
//
// The corpus is charts/source.html, beside this folder: the 40 specs of the #269
// prototype, one declared chart per slide, named in data-spec -- 12 from the approved
// slides (s*) and 28 stress cases (x-*) -- a 41st, x-bars-suffix (#282), which pins
// the glued suffix through data-expect-text, and five x-crowded-* (the review of #271):
// many categories in a narrow box, the crowding that once shrank a label to 11 px. Any deck source can be measured: the smoke deck
// carries the same chart on the dark, the orange and the white ground, and a figure that
// already holds an <svg> is measured as it stands.
//
// WHAT IT MEASURES, per chart, on what the browser laid out:
//   - every declared chart is drawn: the assembler prints no "chart not drawn", and the
//     deck paints one <figure class="chart"> holding an <svg> per declaration;
//   - no text leaves the chart's own box, the svg viewBox, by more than 1 px: Chrome rounds
//     glyph advances to whole pixels, so a label the drawer sets flush against the edge
//     can paint half a pixel past it (x-diverging-single-nine does, at 1152.5 of 1152);
//   - no text touches another text of the same chart. A text's box is its painted width,
//     and around its baseline 0.76 em above and 0.22 em below -- the drawer's own model of
//     a line (charts.py, Canvas.box), so the browser and the drawer judge the same box;
//   - every data mark carries the three lines the stage's tooltip reads: its label, its
//     value and its context line (data-tip-label, data-tip, data-tip-context), and the
//     context line is not the label nor the value written again -- it is a sum over the
//     chart's own data (the review of #271: the drawer once wrote the label there);
//   - a figure's data-expect-tip ("label|value|context", several split by ||) is the
//     tooltip of one of its marks, line for line: how the corpus pins the sum each form
//     writes, worked out by hand from the declaration;
//   - no colour is a literal: fill, stroke and colour only as var(--token), so a slide on
//     the orange or the white ground repaints the chart through its tokens;
//   - every data mark that paints stands apart from the slide's ground: its colour, laid
//     over the ground at its opacity, moves some channel by 40 or more of 255. A token the
//     orange or the white ground forgot to redefine paints a mark the eye cannot see;
//   - no text is set under 12 px in the slide's own px -- its font size times the scale
//     the svg is laid out at (#282). A small box drew its sub-labels at 11;
//   - every text a figure names in data-expect-text ("125k", several split by |) is painted
//     as a whole text of its chart: how the corpus pins the spelling of a value (#282).
//
// WHAT IT DELIBERATELY DOES NOT MEASURE: how far the width charts.py estimates is from the
// painted one when nothing leaves or touches, the look of each form (the photos and the
// self-review own it), and the tooltip's behaviour on the stage (#281).
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');
const ASSEMBLE = path.join(SKILL, 'assemble.py');
const { launch, findChrome } = require(path.join(SKILL, 'cdp.cjs'));

const reds = [];
let assertions = 0;
function pass(message) { assertions++; console.log(`   ✓ ${message}`); }
function red(message, fix) { assertions++; reds.push(message); console.log(`   ✗ ${message}\n     → ${fix}`); }

// Runs IN THE PAGE on the slide on screen: one entry per chart figure that holds an svg.
function measureCharts() {
  const slide = document.querySelector('.stage > .slide.is-current') || document.querySelector('.slide');
  const tokenOnly = (v) => !v || /^(none|currentcolor|transparent|inherit)$/i.test(v.trim()) || /^var\(--[\w-]+\)$/.test(v.trim());
  return [...slide.querySelectorAll('figure.chart > svg')].map((svg, k) => {
    const W = svg.viewBox.baseVal.width || svg.width.baseVal.value;
    const H = svg.viewBox.baseVal.height || svg.height.baseVal.value;
    // One viewBox unit in the slide's own px: the svg as laid out, over the stage's scale.
    const sr = slide.getBoundingClientRect();
    const unit = (svg.getBoundingClientRect().width / W) / (sr.width / slide.offsetWidth);
    const texts = [...svg.querySelectorAll('text')].map((t) => {
      const b = t.getBBox();
      const fs = parseFloat(t.getAttribute('font-size')) || parseFloat(getComputedStyle(t).fontSize);
      const y = t.hasAttribute('y') ? parseFloat(t.getAttribute('y')) : b.y + 0.76 * fs;
      return { s: t.textContent, px: Math.round(fs * unit * 100) / 100, x0: b.x, x1: b.x + b.width, y0: y - 0.76 * fs, y1: y + 0.22 * fs };
    });
    const small = texts.filter((t) => t.px < 12).map((t) => `"${t.s}" at ${t.px} px`);
    const expected = (svg.parentElement.dataset.expectText || '').split('|').map((s) => s.trim()).filter(Boolean);
    const missing = expected.filter((want) => !texts.some((t) => t.s.trim() === want));
    const span = (a, b) => `${Math.round(a * 10) / 10} to ${Math.round(b * 10) / 10}`;
    const outside = texts.filter((t) => t.x0 < -1 || t.x1 > W + 1 || t.y0 < -1 || t.y1 > H + 1)
      .map((t) => `"${t.s}" spans x ${span(t.x0, t.x1)}, y ${span(t.y0, t.y1)}`);
    const touching = [];
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i]; const b = texts[j];
        if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) touching.push(`"${a.s}" and "${b.s}"`);
      }
    }
    const literals = [];
    for (const el of svg.querySelectorAll('*')) {
      for (const p of ['fill', 'stroke', 'color', 'stop-color']) {
        for (const v of [el.getAttribute(p), el.style.getPropertyValue(p)]) {
          if (!tokenOnly(v)) literals.push(`<${el.tagName}> ${p}: ${v}`);
        }
      }
    }
    const marks = [...svg.querySelectorAll('[data-tip]')];
    const lines = (m) => ['data-tip-label', 'data-tip', 'data-tip-context'].map((a) => (m.getAttribute(a) || '').trim());
    const tips = marks.map(lines);
    const wantTips = (svg.parentElement.dataset.expectTip || '').split('||').map((s) => s.trim()).filter(Boolean);
    // What a mark paints, laid over the slide's ground: a mark the eye cannot tell from the
    // ground is a token this ground forgot to redefine. A mark that paints nothing (a hit
    // area that only carries the tooltip) is skipped.
    const rgba = (c) => {
      const m = /rgba?\(([^)]+)\)/.exec(c || '');
      if (!m) return null;
      const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return { rgb: v.slice(0, 3), a: v.length > 3 ? v[3] : 1 };
    };
    const groundColour = getComputedStyle(slide).backgroundColor;
    const ground = rgba(groundColour);
    const faint = [];
    for (const m of marks) {
      const cs = getComputedStyle(m);
      const [paint, opacity] = cs.fill !== 'none' ? [cs.fill, +cs.fillOpacity] : [cs.stroke, +cs.strokeOpacity];
      const c = rgba(paint);
      if (paint === 'none' || !c || !ground) continue;
      const a = c.a * opacity * +cs.opacity;
      const apart = Math.max(...c.rgb.map((v, i) => Math.abs(a * v + (1 - a) * ground.rgb[i] - ground.rgb[i])));
      if (apart < 40) faint.push(`"${m.getAttribute('data-tip')}" paints ${paint} on ${groundColour}`);
    }
    return {
      name: svg.parentElement.dataset.spec || `chart ${k + 1}`,
      W, H, texts: texts.length, outside, touching, small, missing, literals: [...new Set(literals)], faint,
      marks: marks.length,
      bare: tips.filter((t) => t.some((line) => !line)).length,
      echo: tips.filter(([l, v, c]) => c && (c === l || c === v)).map(([l, , c]) => `"${l}" carries "${c}"`),
      tipless: wantTips.filter((want) => !tips.some((t) => t.join('|') === want.split('|').map((x) => x.trim()).join('|'))),
      firstTip: tips.length ? tips[0].join(' | ') : '',
    };
  });
}

function judge(chart, n) {
  const where = `slide ${n} · ${chart.name} (${chart.W} x ${chart.H})`;
  let ok = true;
  for (const s of chart.outside) {
    ok = false;
    red(`${where}: the text ${s}, outside its box`,
      'make charts.py keep every text inside the box: shrink it, clip it with an ellipsis or drop the secondary label, in that order');
  }
  for (const pair of chart.touching) {
    ok = false;
    red(`${where}: the texts ${pair} touch`,
      'make charts.py move, shrink, clip or drop one of the two so they no longer touch -- its width estimate (ADVANCES) may be short of what the browser paints');
  }
  for (const s of chart.small) {
    ok = false;
    red(`${where}: the text ${s}, under the 12 px floor`,
      'keep every chart text at 12 px or more: give the chart a larger box, or raise that size\'s floor in charts.py (TYPE) and drop the secondary label it no longer fits');
  }
  for (const want of chart.missing) {
    ok = false;
    red(`${where}: no text reads "${want}", which data-expect-text asks for`,
      'make charts.py spell the value as the declaration does -- the number, the suffix glued to it, then the unit');
  }
  if (!chart.marks || chart.bare) {
    ok = false;
    red(`${where}: ${chart.marks ? `${chart.bare} of ${chart.marks} data mark(s) lack` : 'no data mark carries'} a label, a value and a context line`,
      'give every data mark data-tip-label, data-tip and data-tip-context in charts.py -- the stage\'s tooltip reads the three');
  }
  if (chart.echo.length) {
    ok = false;
    red(`${where}: ${chart.echo.length} data mark(s) repeat the label or the value as the context line -- ${chart.echo.slice(0, 2).join('; ')}`,
      'make charts.py write in data-tip-context a sum over the chart\'s own data -- the share of the total, the gap to the mean (CONTEXTS) -- never the label again');
  }
  for (const want of chart.tipless) {
    ok = false;
    red(`${where}: no mark's tooltip reads "${want}", which data-expect-tip asks for (the first mark reads "${chart.firstTip}")`,
      'make charts.py write the tooltip the declaration gives: the label, the value, and the context sum the form picks');
  }
  if (chart.faint.length) {
    ok = false;
    red(`${where}: ${chart.faint.length} data mark(s) cannot be told from the ground -- ${chart.faint.slice(0, 2).join('; ')}`,
      'redefine on this ground every token the chart paints with (--bar, --data-2, --rule-weak...) in kit.css, as .slide.on-accent and .slide.on-white do for the text');
  }
  for (const l of chart.literals) {
    ok = false;
    red(`${where}: a literal colour, ${l}`,
      'write every colour in charts.py as var(--token): the orange and the white slides repaint a chart only through the tokens');
  }
  if (ok) pass(`${where}: ${chart.texts} text(s) inside, apart and 12 px or more, ${chart.marks} mark(s) with label, value and context, seen on the ground, colours by token`);
}

async function main() {
  const arg = process.argv[2];
  if (!arg || !fs.existsSync(arg) || !fs.statSync(arg).isFile()) {
    console.log('usage: node check-charts.cjs <deck>/source.html -- name a deck source that declares charts');
    process.exit(2);
  }
  const source = fs.readFileSync(arg, 'utf8');
  const declared = (source.match(/<figure class="chart"/g) || []).length;
  const work = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'check-charts-'));
  fs.writeFileSync(path.join(work, 'source.html'), source);

  const built = spawnSync('python3', [ASSEMBLE, path.join(work, 'source.html')],
    { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
  const out = `${built.stdout || ''}${built.stderr || ''}`;
  const deck = path.join(work, 'deck.html');
  if (built.status !== 0 || !fs.existsSync(deck)) {
    red(`the assembler did not write deck.html (exit ${built.status}): ${out.trim().split('\n').slice(-2).join(' | ')}`,
      'make assemble.py finish on this source and write deck.html beside it');
    return finish();
  }
  const undrawn = out.split('\n').filter((line) => /^warning: .*chart not drawn/.test(line));
  for (const line of undrawn) {
    red(`the assembler did not draw a declared chart -- ${line.replace(/^warning: /, '')}`,
      'change the declaration as the warning says, or make charts.py draw it');
  }
  if (!undrawn.length) pass(`the assembler drew the ${declared} declared chart(s)`);

  if (!findChrome()) {
    red('no Chrome or Chromium on this machine', 'install one, or point CHROME_BIN at its binary: the corpus is measured in a browser');
    return finish();
  }
  const browser = await launch({ width: 1280, height: 720 });
  let charts = [];
  try {
    await browser.goto(`file://${deck}?still#1`);
    const count = await browser.evaluate("() => window.deck ? window.deck.count : document.querySelectorAll('.stage > .slide').length");
    for (let i = 0; i < count; i++) {
      await browser.evaluate(`() => new Promise((done) => { if (window.deck) window.deck.show(${i}, 0); requestAnimationFrame(() => requestAnimationFrame(done)); })`);
      const seen = await browser.evaluate(measureCharts.toString());
      charts = charts.concat(seen.map((chart) => ({ ...chart, n: i + 1 })));
    }
  } finally {
    await browser.close();
  }
  if (charts.length !== declared) {
    red(`the deck paints ${charts.length} chart(s) as svg, and the source declares ${declared}`,
      'make the assembler draw every <figure class="chart"> declaration into an <svg> in its figure');
  } else pass(`${charts.length} chart(s) painted as svg`);
  for (const chart of charts) judge(chart, chart.n);
  return finish();
}

function finish() {
  if (reds.length) {
    console.log(`check-charts: RED -- ${reds.length} of ${assertions} assertion(s) failed`);
    process.exit(1);
  }
  console.log(`check-charts: green -- ${assertions} assertion(s)`);
  process.exit(0);
}

main().catch((error) => {
  console.log(`   ✗ the measurement broke: ${error.message}\n     → run it again alone on the machine; if it breaks again, the browser client (cdp.cjs) is what to look at`);
  console.log('check-charts: RED -- the measurement broke');
  process.exit(1);
});
