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
// many categories in a narrow box, the crowding that once shrank a label to 11 px, in the
// widest box where a name still keeps three letters (narrower, the drawer refuses the
// chart). The review of #271 added fifteen more (#322), each the declaration where a label
// went wrong -- the line that swapped sides, the V with no number at its lowest point,
// the stacked bars with no room between rows, the share's numbers set 18 px apart, the twin
// cut names, the range that wrote on both sides, the bar a reference line pushed its number
// away from, the negative that went to the wrong edge. And #334 added the narrowest box the slope
// still draws, x-slope-card (300 x 170 with «pessoas»; narrower, the drawer refuses it and
// check-chart-input holds that), and the line and the spark with a missing point, the six x-*-gap
// cases: the line breaks there and the tooltip of the place says «sem dado» (C-091). Any deck
// source can be measured: the
// smoke deck carries the same chart on the dark, the orange and the white ground, and a
// figure that already holds an <svg> is measured as it stands.
//
// WHAT IT MEASURES, per chart, on what the browser laid out:
//   - every declared chart is drawn: the assembler prints no "chart not drawn", and the
//     deck paints one <figure class="chart"> holding an <svg> per declaration;
//   - no text leaves the chart's own box, the svg viewBox, by more than 1 px: Chrome rounds
//     glyph advances to whole pixels, so a label the drawer sets flush against the edge
//     can paint half a pixel past it (x-diverging-single-nine does, at 1152.5 of 1152). The
//     box is that of the INK as well as the line box (#323): a «$» rises to 0.83 em, where
//     the drawer's line box stops at 0.76, and the render check's out-of-frame ruler holds
//     the same ink to the same limit;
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
//   - a name the drawer cut with an ellipsis keeps three letters at least, and no two cut
//     names read alike (#322: «N…» for «Norte», and «Manutenção corretiva de…» twice);
//   - two numbers set big (48 px or more) on one baseline stand half their size apart
//     (#322: «152 5.334» read as one number);
//   - names set over their bars (the stacked bars) leave the gap from a bar to the next
//     name at 1.5 times the gap from that name to its own bar, at least (#322);
//   - a figure's data-expect-one-side: the value labels of the same size sit on one side of
//     their marks, all above or all below, all right or all left (#322: the line that
//     swapped sides point by point, the range whose widest row wrote on the left);
//   - a figure's data-expect-near ("15,8 mil|10,6 mil"): each value it names is written
//     beside its own mark, not further than two sizes of that text (#322: the label
//     that jumped the reference line and landed 87 px from its bar);
//   - bars that stand one above the other (rect or path marks of one thickness, in two
//     bands or more, all hung from one vertical axis) leave no stretch with nothing in it
//     wider than 1.5 thicknesses (#323: two bars 44 px thick drawn 168 px apart in a tall box);
//   - a figure's data-expect-span ("Sim|30||Não|20"): the mark of each label spans that
//     percent of the chart's width, to within two points (#323: «30%» that filled half the
//     bar, and the 47% that filled the whole box).
//
//   - a value the drawing gave up is said (#328): every mark the eye can see has its value
//     written in a text of its chart, or the assembler printed, for that slide, a "chart drawn,
//     but ..." line naming the mark -- the parts, numbers, names and notes the drawer left out
//     (charts.py, UNSAID), and the numbers it tied to their parts by a hairline. The sparkline
//     writes no value by design, and a line that writes none either. A figure's data-expect-said
//     ("phrase||phrase") is what the assembler must print about it, each phrase inside one line:
//     how the corpus pins the sentence of each kind of loss;
//
//   - the chart is written in the deck's language (#324): in a deck whose lang is not
//     Portuguese no text of a chart, no value or context line of its tooltip and no
//     accessible label carries a decimal comma or one of the Portuguese phrases the drawer
//     writes by itself («do total», «acima da média», «Gráfico de», «Referência:»...), and a
//     figure's data-expect-aria is the whole aria-label of its svg, word for word. The
//     English corpus (charts/source-en.html) is the deck that pins both, and its
//     data-expect-text and data-expect-tip pin the English spelling of each form.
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
    // The ink of a text (#323): the glyphs, not the line box -- a «$» rises to 0.83 em where the
    // drawer's model stops at 0.76. Read on a canvas in the text's own face, size and weight,
    // placed on the baseline the browser laid out, as the render check's out-of-frame does.
    const canvas = document.createElement('canvas').getContext('2d');
    const inkOf = (t, b) => {
      const style = getComputedStyle(t);
      if (!t.getNumberOfChars()) return { ix0: b.x, ix1: b.x + b.width, iy0: b.y, iy1: b.y + b.height };
      canvas.font = `${style.fontStyle === 'italic' ? 'italic' : 'normal'} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const m = canvas.measureText(t.textContent.trim());
      const at = t.getStartPositionOfChar(0);
      const r = t.getBoundingClientRect();
      const sr = svg.getBoundingClientRect();
      const k = sr.width / W;
      return { ix0: Math.min(b.x, (r.left - sr.left) / k), ix1: Math.max(b.x + b.width, (r.right - sr.left) / k),
        iy0: at.y - m.actualBoundingBoxAscent, iy1: at.y + m.actualBoundingBoxDescent };
    };
    const texts = [...svg.querySelectorAll('text')].map((t) => {
      const b = t.getBBox();
      const fs = parseFloat(t.getAttribute('font-size')) || parseFloat(getComputedStyle(t).fontSize);
      const y = t.hasAttribute('y') ? parseFloat(t.getAttribute('y')) : b.y + 0.76 * fs;
      return { s: t.textContent, px: Math.round(fs * unit * 100) / 100, x0: b.x, x1: b.x + b.width, y0: y - 0.76 * fs, y1: y + 0.22 * fs,
        ...inkOf(t, b), fs, base: y, anchor: t.getAttribute('text-anchor') || 'start' };
    });
    const small = texts.filter((t) => t.px < 12).map((t) => `"${t.s}" at ${t.px} px`);
    const expected = (svg.parentElement.dataset.expectText || '').split('|').map((s) => s.trim()).filter(Boolean);
    const missing = expected.filter((want) => !texts.some((t) => t.s.trim() === want));
    const span = (a, b) => `${Math.round(a * 10) / 10} to ${Math.round(b * 10) / 10}`;
    const outside = texts.filter((t) => t.ix0 < -1 || t.ix1 > W + 1 || t.iy0 < -1 || t.iy1 > H + 1 || t.y0 < -1 || t.y1 > H + 1)
      .map((t) => `"${t.s}" spans x ${span(Math.min(t.x0, t.ix0), Math.max(t.x1, t.ix1))}, y ${span(Math.min(t.y0, t.iy0), Math.max(t.y1, t.iy1))}`);
    const touching = [];
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i]; const b = texts[j];
        if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) touching.push(`"${a.s}" and "${b.s}"`);
      }
    }
    // Names cut with an ellipsis (#322): what stays of the name once a leading number (the
    // slope writes «13 Nome…») is set aside, and the texts that stand in the same place.
    const stemOf = (s) => {
      const i = s.indexOf('…');
      return i < 0 ? null : s.slice(0, i).replace(/^[-+−]?[\d.,]+\S*\s+(?=\S)/, '').trim();
    };
    const cut = texts.map((t) => ({ t, stem: stemOf(t.s) })).filter((x) => x.stem !== null);
    const stubs = cut.filter((x) => x.stem.length < 3).map((x) => `"${x.t.s}" keeps ${x.stem.length} letter(s)`);
    const twins = [];
    const seenStem = new Map();
    for (const x of cut) {
      const key = `${x.t.anchor}|${x.stem}`;
      if (seenStem.has(key)) twins.push(`"${seenStem.get(key)}" and "${x.t.s}"`);
      else seenStem.set(key, x.t.s);
    }
    // Numbers set big on one baseline stand half their size apart (#322).
    const crowded = [];
    const bigs = texts.filter((t) => t.fs >= 48);
    for (let i = 0; i < bigs.length; i++) {
      for (let j = i + 1; j < bigs.length; j++) {
        const a = bigs[i]; const b = bigs[j];
        if (Math.abs(a.base - b.base) >= 2) continue;
        const gap = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1);
        const want = 0.5 * Math.min(a.fs, b.fs);
        if (gap >= 0 && gap < want) crowded.push(`"${a.s}" and "${b.s}" ${Math.round(gap * 10) / 10} px apart at ${Math.round(Math.min(a.fs, b.fs))} px`);
      }
    }
    // The marks, as boxes, to pair them with the text written for them.
    const markBox = (m) => { const b = m.getBBox(); return { x0: b.x, x1: b.x + b.width, y0: b.y, y1: b.y + b.height }; };
    const boxes = [...svg.querySelectorAll('[data-tip]')].map((m) => ({ ...markBox(m), tip: m.getAttribute('data-tip'), label: m.getAttribute('data-tip-label') || '' }));
    const mid = (a, b) => (a + b) / 2;
    const dist = (t, m) => Math.hypot(mid(t.x0, t.x1) - mid(m.x0, m.x1), mid(t.y0, t.y1) - mid(m.y0, m.y1));
    const markOf = (t) => boxes.filter((m) => m.tip === t.s.trim()).sort((p, q) => dist(t, p) - dist(t, q))[0];
    // Names set over their bars: the gap from a bar to the next name against the gap from
    // that name to its own bar (#322).
    const stacked = [];
    for (const m of boxes) {
      const name = texts.filter((t) => (t.s === m.label || (t.s.endsWith('…') && m.label.startsWith(t.s.slice(0, -1))))
        && Math.abs(t.x0 - m.x0) <= 3 && t.y1 <= m.y0 + 1 && m.y0 - t.y1 < 60)
        .sort((p, q) => q.y1 - p.y1)[0];
      if (name) stacked.push({ m, name });
    }
    // Only bars that stand one above the other count: the share's parts stand side by side.
    const columns = {};
    for (const row of stacked) (columns[Math.round(row.m.x0)] = columns[Math.round(row.m.x0)] || []).push(row);
    const squeezed = [];
    for (const rows of Object.values(columns)) {
      rows.sort((p, q) => p.m.y0 - q.m.y0);
      for (let i = 0; i + 1 < rows.length; i++) {
        const own = rows[i + 1].m.y0 - rows[i + 1].name.y1;
        const next = rows[i + 1].name.y0 - rows[i].m.y1;
        if (own > 0 && next < 1.5 * own) squeezed.push(`"${rows[i + 1].name.s}" is ${Math.round(own * 10) / 10} px from its own bar and ${Math.round(next * 10) / 10} px from the bar above`);
      }
    }
    // Bars that stand one above the other (#323): the stretch between two of them with no
    // text in it, in bar thicknesses. The bars are the rect and path marks of one thickness
    // that all hang from one vertical axis, the zero, one end of each touching it (the floating
    // bars of the range, the columns and the steps of the waterfall have no such axis); a band
    // is the bars that share a stretch of height (the diverging's two sides).
    const bands = [];
    const rowBoxes = [...svg.querySelectorAll('rect[data-tip], path[data-tip]')].map(markBox).sort((p, q) => p.y0 - q.y0);
    for (const m of rowBoxes) {
      const last = bands[bands.length - 1];
      if (last && m.y0 < last.y1 - 0.5) { last.y1 = Math.max(last.y1, m.y1); last.y0 = Math.min(last.y0, m.y0); } else bands.push({ y0: m.y0, y1: m.y1 });
    }
    const thicks = bands.map((b) => b.y1 - b.y0);
    const hung = rowBoxes.some((a) => [a.x0, a.x1].some((x) => rowBoxes.every((m) => Math.abs(m.x0 - x) <= 2 || Math.abs(m.x1 - x) <= 2)));
    const apart = [];
    if (hung && bands.length >= 2 && Math.max(...thicks) - Math.min(...thicks) <= 2) {
      const thick = thicks.reduce((a, b) => a + b, 0) / thicks.length;
      for (let i = 0; i + 1 < bands.length; i++) {
        const lo = bands[i].y1; const hi = bands[i + 1].y0;
        const covers = texts.filter((t) => t.y1 > lo && t.y0 < hi).map((t) => [Math.max(t.y0, lo), Math.min(t.y1, hi)]).sort((p, q) => p[0] - q[0]);
        let free = 0; let at = lo;
        for (const [a, z] of covers) { free = Math.max(free, a - at); at = Math.max(at, z); }
        free = Math.max(free, hi - at);
        if (free > 1.5 * thick) apart.push(`${Math.round(free)} px with nothing in it between two bars ${Math.round(thick)} px thick (${Math.round(free / thick * 10) / 10} thicknesses)`);
      }
    }
    // data-expect-span ("Sim|30||Não|20"): the width of the mark of each label, in percent of
    // the chart's width, to within two points (#323).
    const spans = [];
    for (const want of (svg.parentElement.dataset.expectSpan || '').split('||').map((x) => x.trim()).filter(Boolean)) {
      const [label, percent] = want.split('|').map((x) => x.trim());
      const m = boxes.find((b) => b.label === label);
      if (!m) { spans.push(`no mark is named "${label}"`); continue; }
      const got = (m.x1 - m.x0) / W * 100;
      if (Math.abs(got - parseFloat(percent)) > 2) spans.push(`the mark "${label}" spans ${Math.round(got * 10) / 10}% of the chart's width, and ${percent}% is what its value says`);
    }
    // data-expect-one-side: the value labels of the smallest size, on which side of their marks.
    const sides = {};
    if (svg.parentElement.hasAttribute('data-expect-one-side')) {
      const pairs = texts.map((t) => ({ t, m: markOf(t) })).filter((p) => p.m);
      const small = Math.min(...pairs.map((p) => p.t.fs));
      for (const { t, m } of pairs.filter((p) => p.t.fs === small)) {
        const overlap = t.x0 < m.x1 && m.x0 < t.x1;
        const side = overlap ? (mid(t.y0, t.y1) < mid(m.y0, m.y1) ? 'above' : 'below') : (mid(t.x0, t.x1) > mid(m.x0, m.x1) ? 'right' : 'left');
        (sides[side] = sides[side] || []).push(t.s.trim());
      }
    }
    const bothSides = Object.keys(sides).length > 1
      ? Object.entries(sides).map(([k, v]) => `${v.length} ${k} (${v.slice(0, 3).join(', ')})`).join(' against ') : '';
    // data-expect-near: each named value written beside its own mark.
    const far = [];
    for (const want of (svg.parentElement.dataset.expectNear || '').split('|').map((x) => x.trim()).filter(Boolean)) {
      const t = texts.find((x) => x.s.trim() === want);
      const m = t && markOf(t);
      if (!t || !m) { far.push(`"${want}" is not written beside a mark`); continue; }
      const gap = t.x0 >= m.x1 ? t.x0 - m.x1 : (t.x1 <= m.x0 ? m.x0 - t.x1 : 0);
      if (gap > 2.1 * t.fs) far.push(`"${want}" is ${Math.round(gap * 10) / 10} px from its mark (${Math.round(2.1 * t.fs)} px at most)`);
    }
    // The values nobody wrote (#328): every mark the eye can see holds its value in a text of its
    // chart -- the numbers of the value, digit for digit, among those the texts hold -- unless its
    // form writes none by design: the sparkline (a line and one number) and the line that names no
    // point value (several series, or nine points or more: the highlight's dot only names the series).
    // A value painted nowhere is what the drawer gave up in silence, and the assembler must have said
    // so (see judge).
    const digitsOf = (s) => (String(s).match(/\d[\d.,]*\d|\d/g) || []).map((t) => t.replace(/\D/g, ''));
    const painted = new Set(texts.flatMap((t) => digitsOf(t.s)));
    let unwritten = [];
    let seen = 0;
    const formName = svg.getAttribute('aria-label') || '';
    if (!/^(Minigr[aá]fico|Sparkline)/i.test(formName)) {
      for (const m of svg.querySelectorAll('[data-tip]')) {
        const cs = getComputedStyle(m);
        if (cs.fill === 'none' && cs.stroke === 'none') continue;     // a hit area: it only carries the tooltip
        const want = digitsOf(m.getAttribute('data-tip') || '');
        if (!want.length) continue;
        seen += 1;
        if (!want.every((d) => painted.has(d))) unwritten.push({ label: m.getAttribute('data-tip-label') || '', value: m.getAttribute('data-tip') || '' });
      }
      // a line that writes no point value at all is by design; one that writes some owes the rest
      if (/^(Gr[aá]fico de (linha|[aá]rea)|Line chart|Area chart)/i.test(formName) && unwritten.length === seen) unwritten = [];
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
    // The deck's language (#324): the stage's lang, the one the assembler puts on it. Outside
    // Portuguese the drawer writes English, and none of what it writes may stay Portuguese:
    // the comma as the decimal mark, and the phrases it uses for the tooltip's context line,
    // the key of the form and the accessible label. This runs in the page, so it names no
    // constant of the module.
    const lang = (slide.closest('[lang]') || document.documentElement).getAttribute('lang') || 'pt';
    const portuguese = /^pt(?![a-z0-9])/i.test(lang);
    const aria = svg.getAttribute('aria-label') || '';
    const foreign = [];
    if (!portuguese) {
      const comma = /\d,\d{1,2}(?!\d)/;
      const phrase = /do total|da média|na média|da referência|na referência|acima de|abaixo de|igual a|ponto anterior|desde a |até a |início da série|sem variação|sem amplitude|amplitude de|parcelas|ponto de partida|o que falta|Restante|Gráfico|Referência/i;
      const seen = (what, s) => { if (comma.test(s) || phrase.test(s)) foreign.push(`"${s}" (${what})`); };
      for (const t of texts) seen('text', t.s.trim());
      for (const m of marks) { seen('tooltip value', m.getAttribute('data-tip') || ''); seen('tooltip context', m.getAttribute('data-tip-context') || ''); }
      seen('aria-label', aria);
    }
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
      stubs, twins, crowded, squeezed, bothSides, far, apart, spans, unwritten,
      wantSaid: (svg.parentElement.dataset.expectSaid || '').split('||').map((x) => x.trim()).filter(Boolean),
      lang, foreign: [...new Set(foreign)], aria, wantAria: svg.parentElement.dataset.expectAria || '',
      marks: marks.length,
      bare: tips.filter((t) => t.some((line) => !line)).length,
      echo: tips.filter(([l, v, c]) => c && (c === l || c === v)).map(([l, , c]) => `"${l}" carries "${c}"`),
      tipless: wantTips.filter((want) => !tips.some((t) => t.join('|') === want.split('|').map((x) => x.trim()).join('|'))),
      firstTip: tips.length ? tips[0].join(' | ') : '',
    };
  });
}

function judge(chart, n, said = []) {
  const where = `slide ${n} · ${chart.name} (${chart.W} x ${chart.H})`;
  let ok = true;
  // A value painted nowhere is announced by the assembler, on this slide, naming the mark by its
  // label or its value in double quotes (#328): the drawer's "chart drawn, but ..." lines.
  const silent = chart.unwritten.filter((m) => !said.some((line) => [m.label, m.label.split(' · ')[0], m.value].some((name) => name && line.includes(`"${name}"`))));
  if (silent.length) {
    ok = false;
    red(`${where}: ${silent.length} of ${chart.marks} mark(s) have their value written nowhere in the chart, and the assembler said nothing about them: ${silent.slice(0, 4).map((m) => `"${m.label}" = ${m.value}`).join('; ')}${silent.length > 4 ? ` (${silent.length} in all)` : ''}`,
      'make charts.py call Canvas.leave_out wherever a form gives up a value, so assemble.py warns the author of what the drawing holds less than the declaration, and with the way out');
  }
  for (const want of chart.wantSaid) {
    if (said.some((line) => line.includes(want))) continue;
    ok = false;
    red(`${where}: the assembler did not say "${want}" about this chart, which data-expect-said asks for (it said: ${said.map((l) => l.replace(/^warning: slide \d+: chart drawn, but /, '')).join(' | ') || 'nothing'})`,
      'make charts.py leave out the text it gives up (Canvas.leave_out, with a sentence of UNSAID) where this form gives it up, and assemble.py print it after "chart drawn, but"');
  }
  for (const s of chart.outside) {
    ok = false;
    red(`${where}: the text ${s}, outside its box`,
      'make charts.py keep the ink of every text inside the box -- the glyphs, not the line box: a «$» rises above it, so a big number that holds one needs room above -- shrink it, clip it with an ellipsis or drop the secondary label, in that order');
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
  for (const s of chart.stubs) {
    ok = false;
    red(`${where}: the name ${s} once cut`,
      'make charts.py keep three letters of every name it cuts, and refuse the drawing (SpecError) where the box holds fewer -- the message names the way out: a wider box, bars instead of columns, fewer categories');
  }
  for (const pair of chart.twins) {
    ok = false;
    red(`${where}: the cut names ${pair} read alike`,
      'make charts.py tell the cut names apart: cut the ones that collide in the middle, so the end that differs stays, or refuse the drawing and ask for shorter names');
  }
  for (const pair of chart.crowded) {
    ok = false;
    red(`${where}: the big numbers ${pair}, closer than half their size`,
      'make charts.py separate numbers set side by side by at least half their size (the pad of _share follows the size of the number), and shrink the numbers before they touch');
  }
  for (const s of chart.squeezed) {
    ok = false;
    red(`${where}: ${s}`,
      'make charts.py leave the gap from a bar to the next name at twice the gap from a name to its own bar: thin the bars first and, when they do not fit, put the names beside the bars');
  }
  for (const s of chart.apart) {
    ok = false;
    red(`${where}: ${s}, and 1.5 thicknesses is the most`,
      'make charts.py hold the bars no further apart than 1.5 times their thickness: thicken them up to the cap, then keep the rows at their own pitch and centre the block in the box, instead of handing the rest of the height to the gaps');
  }
  for (const s of chart.spans) {
    ok = false;
    red(`${where}: ${s} (data-expect-span)`,
      'make charts.py draw each mark as long as its value says -- a share of a whole in percent over that whole, a bar over the "max" the declaration gives -- and never over the largest value alone');
  }
  if (chart.foreign.length) {
    ok = false;
    red(`${where}: the deck is in "${chart.lang}" and the chart writes Portuguese in it: ${chart.foreign.slice(0, 3).join('; ')}${chart.foreign.length > 3 ? ` (${chart.foreign.length} in all)` : ''}`,
      'make charts.py write every text of the chart in the deck\'s language -- the decimal and thousands marks, the tooltip\'s context line, the form\'s name and the rest of the accessible label -- from the lang assemble.py hands to charts.draw');
  }
  if (chart.wantAria && chart.aria !== chart.wantAria) {
    ok = false;
    red(`${where}: the accessible label reads "${chart.aria}", and data-expect-aria asks for "${chart.wantAria}"`,
      'make charts.py write the aria-label as the declaration gives it: the form\'s name, what the chart measures, the unit and the data, then the reference, in the deck\'s language');
  }
  if (chart.bothSides) {
    ok = false;
    red(`${where}: the value labels sit on both sides of their marks, ${chart.bothSides}, and data-expect-one-side asks for one`,
      'make charts.py choose one side for every value label of the chart -- all above or all below, all right or all left -- and only then shrink the labels or drop one');
  }
  for (const s of chart.far) {
    ok = false;
    red(`${where}: the value ${s}`,
      'keep each value label beside its own mark, within about two sizes of it: where a reference line crosses the label, cut the line behind the label instead of moving the label past the line');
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

  // A time limit (#334): a declaration the drawer loops on (the slope that did not fit its box) must
  // turn this ruler red, not hang the suite.
  const built = spawnSync('python3', [ASSEMBLE, path.join(work, 'source.html')],
    { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }, timeout: 120000, killSignal: 'SIGKILL' });
  const out = `${built.stdout || ''}${built.stderr || ''}`;
  const deck = path.join(work, 'deck.html');
  if (built.error && built.error.code === 'ETIMEDOUT') {
    red('the assembler did not return in 120 s: a declaration sent the drawer into a loop',
      'make charts.py refuse the declaration it cannot fit (a SpecError that says what to change) instead of retrying for ever: run check-chart-input.cjs for the declaration that loops');
    return finish();
  }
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
  const said = (n) => out.split('\n').filter((line) => line.startsWith(`warning: slide ${n}: chart drawn, but `));
  for (const chart of charts) judge(chart, chart.n, said(chart.n));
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
