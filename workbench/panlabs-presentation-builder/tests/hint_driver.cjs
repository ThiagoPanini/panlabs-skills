// The driver of the hint family's proofs (#287): what the seven rulers that only point --
// small-text, underfilled-area, long-note, slide-words, gradient, off-accent-hue, off-kit-style -- prove
// alike, written once beside proof_driver.cjs and imported by each of their proofs under
// tests/rulers/. The four assertions of a ruler proof stay in proof_driver's rulerCase,
// and so do its reporter, its quoted line and its slide plant: this imports them and adds
// what a HINT ruler owes on top (the review of #271 found them copied here).
//
//   approvedClean(ruler)  THE ENTRY RULE of the spec (#271, A checagem de render): the 46
//                         slides of the kit-examples deck and the 12 of decks/context-economy pass
//                         clean -- the ruler lists nothing on any of them, in either list.
//                         rulerCase's clean is the smoke deck, a deck of pieces, not of
//                         approved slides; a hint ruler is calibrated on these 58
//   quietCase(opts)       a plant on the line's own side, which the ruler must leave
//                         alone: 110 words, a note of 30 words in two sentences, the
//                         terracotta and the greys. { ruler, defect, plant, slide }: the
//                         check finishes, exits 0, and the ruler says nothing on the slide
//   hintCase(opts)        rulerCase with clean: false -- planted, accused, named -- for a
//                         ruler the smoke deck itself earns: underfilled-area points at the
//                         smoke's slide 4, a centred strip of numbers in a body three times
//                         its height. The options of rulerCase, output aside
//   plantsCase(opts)      MANY PLANTS ON ONE DECK (#316): { ruler, defect, plants: [{ says,
//                         html, measure, place, quiet }] }, a plant per slide from slide 2 on,
//                         the deck rendered once. measure is a RegExp -- or a list of them, all
//                         of which must be told on the slide --, place an optional RegExp for
//                         the entry's place, quiet: true a plant on the line's own side that
//                         the ruler must leave alone. The check exits 0 with no failure
//   familyCase(ruler)     THE FAMILY AT ONCE: the smoke deck with every family plant, one
//                         per slide, checks with no failure and exits 0, and this ruler
//                         points at its own slide there -- a hint never moves the exit
//                         code, however many speak
//   family(ruler)         rulerCase's options for the ruler's family plant, the one the
//                         family at once carry
//
// and the pieces a plant is made of:
//   withSlide(source, n, html)  the smoke source with its n-th slide replaced whole
//   withNote(source, n, text)   the smoke source with the n-th slide's note replaced
//   slideOf({ title, subtitle, body, note })  a well-formed slide; subtitle null drops it
//   cards(odd)                  a body of three cards that fills, the second holding `odd`
//   filler(count)               count words of filler, no punctuation
//   limit(ruler, name)          the line a ruler exports, to plant on either side of it
//
// A PLANT IS A WELL-FORMED SLIDE. The defect it carries is a hint, so the check must exit
// 0 on it: a plant that overflows, collides or loses its note would trip a failure ruler
// (#285, #286) and turn this family's proofs red for a reason that is not theirs. So a
// plant replaces a whole slide of the smoke deck with a kit slide -- title, subtitle, a
// body that fills, a note -- holding the one defect.
//
// THE APPROVED DECKS AND THE FAMILY AT ONCE ARE CHECKED ONCE PER SUITE RUN. Under run.sh,
// OUTPUT_DIR is the run's own scratch folder: the first proof of the family to ask checks
// them into OUTPUT_DIR/hint-family/ and the ones after it read that verdict. Run by hand,
// with no OUTPUT_DIR, a proof checks them itself in a scratch folder of its own.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { renderCheck, entriesOf, rulerCase, changeSlide, reporter, gist, SKILL, SMOKE } = require('./proof_driver.cjs');

const DECKS = path.resolve(__dirname, '..', 'decks');
// The line a ruler draws, read from the ruler itself: a threshold is named once, there.
function limit(ruler, name) {
  const file = path.join(SKILL, 'rulers', `${ruler}.cjs`);
  const value = fs.existsSync(file) ? require(file)[name] : undefined;
  if (typeof value !== 'number') throw new Error(`rulers/${ruler}.cjs must export ${name}, the line it draws: name it once there and the proof plants on either side of it`);
  return value;
}

const shared = process.env.OUTPUT_DIR ? path.join(process.env.OUTPUT_DIR, 'hint-family') : fs.mkdtempSync(path.join(os.tmpdir(), 'hint-family-'));

const said = (entries) => entries.slice(0, 3).map((e) => `slide ${e.slide} ${e.place} ${e.measure}`).join('; ');

// One check of one deck source, kept in the shared folder: checked once, read after.
function checkedOnce(name, sourceText) {
  const dir = path.join(shared, name);
  const kept = path.join(dir, 'run.json');
  if (fs.existsSync(kept)) return JSON.parse(fs.readFileSync(kept, 'utf8'));
  const run = renderCheck(SKILL, dir, sourceText);
  const record = { code: run.code, out: run.out, result: run.result };
  if (run.result) fs.writeFileSync(kept, JSON.stringify(record));
  return record;
}

// ── The plants ─────────────────────────────────────────────────────────────────────────

function slideOf({ title = 'Um slide plantado.', subtitle = 'O defeito mora no corpo.', body, note = 'Fala de teste.' }) {
  return `<section class="slide" data-head="Plantado">\n<h2 class="title">${title}</h2>\n${subtitle ? `<p class="subtitle">${subtitle}</p>\n` : ''}`
    + `${body}\n<aside class="notes">${note}</aside>\n</section>`;
}

const withSlide = (source, n, html) => changeSlide(source, n, () => html);
const withNote = (source, n, text) => changeSlide(source, n,
  (slide) => slide.replace(/<aside class="notes">[\s\S]*?<\/aside>/, `<aside class="notes">${text}</aside>`));

// Three cards in a row, one of them carrying `odd`: a body that fills.
const cards = (odd) => '<div class="body grid cols-3">'
  + '<div class="card"><span class="t-34">Um</span><span class="p-17 mute">a primeira peça</span></div>'
  + `<div class="card"><span class="t-34">Dois</span>${odd}</div>`
  + '<div class="card"><span class="t-34">Três</span><span class="p-17 mute">a terceira peça</span></div></div>';

// `count` words of plain filler, no punctuation.
const filler = (count) => Array.from({ length: count }, (_, i) => ['o', 'deck', 'conta', 'cada', 'palavra', 'que', 'mostra'][i % 7]).join(' ');

const FAMILY = {
  'underfilled-area': () => ({
    slide: 2,
    defect: 'slide 2 holds one low card at the top of a body three times its height',
    html: slideOf({ title: 'Um bloco baixo.', subtitle: 'O resto da área fica vazio.', body: '<div class="body"><div class="card" style="height:160px"><span class="t-34">Sozinho</span></div></div>' }),
    measure: /height/,
  }),
  'small-text': () => {
    const MIN_PX = limit('small-text', 'MIN_PX');
    return {
      slide: 3,
      defect: `slide 3 sets a line of its second card at ${MIN_PX - 1} px`,
      html: slideOf({ title: 'Texto pequeno.', body: cards(`<span class="mute" style="font-size:${MIN_PX - 1}px">miúdo demais para a sala</span>`) }),
      measure: new RegExp(`^${MIN_PX - 1} px, under ${MIN_PX}\\b`),
    };
  },
  gradient: () => ({
    slide: 4,
    defect: 'slide 4 paints its second card with a linear-gradient',
    html: slideOf({ title: 'Um gradiente.', body: cards('<span class="p-17 mute">fundo em degradê</span>').replace('<div class="card"><span class="t-34">Dois', '<div class="card" style="background:linear-gradient(90deg, #1C1C1C, #3A3A3A)"><span class="t-34">Dois') }),
    measure: /linear-gradient/,
  }),
  'off-accent-hue': () => ({
    slide: 6,
    defect: 'slide 6 paints its second card green',
    html: slideOf({ title: 'Um fundo verde.', body: cards('<span class="p-17" style="color:var(--bg)">fundo fora do acento</span>').replace('<div class="card"><span class="t-34">Dois', '<div class="card" style="background:#2E9E4F"><span class="t-34">Dois') }),
    measure: /rgb\(46, 158, 79\)/,
  }),
  'long-note': () => {
    const WORDS_MAX = limit('long-note', 'WORDS_MAX');
    return {
      slide: 7,
      defect: `the note of slide 7 runs ${WORDS_MAX + 1} words in one sentence`,
      html: slideOf({ title: 'Uma fala longa.', body: cards('<span class="p-17 mute">a fala passa do teto</span>'), note: `${filler(WORDS_MAX + 1)}.` }),
      measure: new RegExp(`^${WORDS_MAX + 1} words, over ${WORDS_MAX}\\b`),
    };
  },
  'slide-words': () => {
    const WORDS_MAX = limit('slide-words', 'WORDS_MAX');
    return {
      slide: 8,
      defect: `slide 8 shows ${WORDS_MAX + 1} words`,
      html: slideOf({ title: 'Palavras.', subtitle: null, body: `<div class="body"><p class="p-20">${filler(WORDS_MAX)}</p></div>` }),
      measure: new RegExp(`^${WORDS_MAX + 1} words, over ${WORDS_MAX}$`),
    };
  },
  'off-kit-style': () => ({
    slide: 9,
    defect: 'slide 9 sets a line of its second card in italic',
    html: slideOf({ title: 'Um itálico.', body: cards('<span class="p-17 mute" style="font-style:italic">fala em itálico</span>') }),
    measure: /^font-style: italic/,
  }),
};

function family(ruler) {
  const plant = FAMILY[ruler]();
  return { ruler, output: 'hints', defect: plant.defect, plant: (source) => withSlide(source, plant.slide, plant.html), expect: { slide: plant.slide, measure: plant.measure } };
}

// ── The cases ──────────────────────────────────────────────────────────────────────────

function approvedClean(ruler) {
  const { failures, check } = reporter();
  const composed = path.join(shared, 'kit-examples-source');
  if (!fs.existsSync(path.join(composed, 'source.html'))) {
    const r = spawnSync('node', [path.join(__dirname, 'compose-kit-examples.cjs'), composed], { encoding: 'utf8' });
    if (r.status !== 0) {
      check(false, 'approved: the kit-examples deck composes from the kit\'s examples', `make compose-kit-examples.cjs green first: ${gist(`${r.stdout}${r.stderr}`)}`);
      return failures;
    }
  }
  const decks = [
    { name: 'kit-examples', source: path.join(composed, 'source.html'), expected: path.join(DECKS, 'kit-examples', 'expected.json') },
    { name: 'context-economy', source: path.join(DECKS, 'context-economy', 'source.html'), expected: path.join(DECKS, 'context-economy', 'expected.json') },
  ];
  for (const deck of decks) {
    const { slides } = JSON.parse(fs.readFileSync(deck.expected, 'utf8'));
    const run = checkedOnce(deck.name, fs.readFileSync(deck.source, 'utf8'));
    const mine = [...entriesOf(run.result, 'hints'), ...entriesOf(run.result, 'failures')].filter((e) => e.ruler === ruler);
    check(run.result && run.result.count === slides && !mine.length,
      `approved: on the ${slides} slides of decks/${deck.name} ${ruler} lists nothing`,
      !run.result ? `make check.cjs finish on decks/${deck.name}: ${gist(run.out)}`
        : run.result.count !== slides ? `check all ${slides} slides of decks/${deck.name} (the check saw ${run.result.count})`
          : `recalibrate rulers/${ruler}.cjs: it points at an approved slide (${said(mine)}) -- a ruler that accuses an approved slide is recalibrated or leaves`);
  }
  return failures;
}

function quietCase({ ruler, defect, plant, slide }) {
  const { failures, check } = reporter();
  const real = fs.readFileSync(SMOKE, 'utf8');
  console.log(`   planting, on the line's own side: ${defect}`);
  const planted = plant(real);
  if (!check(planted !== real, 'planted: the source carries the plant', `make the plant in ${ruler}.proof.cjs change the source it returns`)) return failures;
  const run = renderCheck(SKILL, fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `${ruler}-quiet-`)), planted);
  const mine = [...entriesOf(run.result, 'hints'), ...entriesOf(run.result, 'failures')].filter((e) => e.ruler === ruler && e.slide === slide);
  check(run.result && run.code === 0 && !mine.length,
    `quiet: ${ruler} says nothing on slide ${slide}, and the check exits ${run.code}`,
    !run.result ? `make check.cjs finish on the planted deck: ${gist(run.out)}`
      : mine.length ? `make rulers/${ruler}.cjs leave this alone, it is inside the line: ${defect} (it said: ${said(mine)})`
        : `make the plant a well-formed slide: the check exits ${run.code} on it (${said(entriesOf(run.result, 'failures'))})`);
  return failures;
}

function hintCase(opts) {
  return rulerCase({ ...opts, output: 'hints', clean: false });
}

// A deck of plants, one per slide, and one render for all of them (#316): a ruler that reads
// many properties proves each one on its own slide without a render apiece.
function plantsCase({ ruler, defect, plants, first = 2 }) {
  const { failures, check } = reporter();
  let source = fs.readFileSync(SMOKE, 'utf8');
  console.log(`   planting: ${defect}`);
  plants.forEach((p, i) => { source = withSlide(source, first + i, p.html); });
  const run = renderCheck(SKILL, fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `${ruler}-plants-`)), source);
  const failed = entriesOf(run.result, 'failures');
  if (!check(run.result && run.code === 0 && !failed.length,
    `built: the ${plants.length} plants are well-formed slides, and the check exits ${run.code} with no failure`,
    !run.result ? `make check.cjs finish and write photos/check.json: ${gist(run.out)}`
      : `make the plants in ${ruler}.proof.cjs well-formed kit slides: they trip a failure or the exit code (${said(failed)})`)) return failures;
  const mine = entriesOf(run.result, 'hints').filter((e) => e.ruler === ruler);
  plants.forEach((p, i) => {
    const slide = first + i;
    const here = mine.filter((e) => e.slide === slide);
    if (p.quiet) {
      check(!here.length, `quiet: ${ruler} says nothing on slide ${slide} -- ${p.says}`,
        `make rulers/${ruler}.cjs leave this alone, it is inside the line: ${p.says} (it said: ${said(here)})`);
      return;
    }
    const wanted = Array.isArray(p.measure) ? p.measure : [p.measure];
    const missing = wanted.filter((re) => !here.some((e) => re.test(String(e.measure)) && (!p.place || p.place.test(String(e.place)))));
    check(!missing.length, `accused: ${ruler} points at slide ${slide} -- ${p.says}`,
      `make rulers/${ruler}.cjs name ${missing.map(String).join(' and ')}${p.place ? ` at a place matching ${p.place}` : ''} (it said: ${said(here) || 'nothing'})`);
  });
  check(run.out.includes(ruler) && run.out.includes('→'), `named: the report prints ${ruler} and its repair`,
    `make rulers/${ruler}.cjs export the repair the check prints under its entries`);
  return failures;
}

function familyCase(ruler) {
  const { failures, check } = reporter();
  let source = fs.readFileSync(SMOKE, 'utf8');
  const plants = Object.values(FAMILY).map((make) => make());
  for (const p of plants) source = withSlide(source, p.slide, p.html);
  const run = checkedOnce('family-at-once', source);
  const mine = FAMILY[ruler]();
  const hit = entriesOf(run.result, 'hints').find((e) => e.ruler === ruler && e.slide === mine.slide && mine.measure.test(String(e.measure)));
  const failed = entriesOf(run.result, 'failures');
  check(run.result && run.code === 0 && !failed.length && Boolean(hit),
    `family at once: with the ${plants.length} family plants in one deck the check exits ${run.code} with no failure, and ${ruler} points at slide ${mine.slide}`,
    !run.result ? `make check.cjs finish on the family plants at once: ${gist(run.out)}`
      : failed.length ? `make the family plants in hint_driver.cjs well-formed slides: they trip a failure (${said(failed)})`
        : run.code !== 0 ? `make check.cjs exit 0 when only hints speak (it exited ${run.code})`
          : `make rulers/${ruler}.cjs point at its plant on slide ${mine.slide} beside the other five (it said: ${said(entriesOf(run.result, 'hints').filter((e) => e.ruler === ruler))})`);
  return failures;
}

module.exports = { approvedClean, quietCase, hintCase, plantsCase, familyCase, family, withSlide, withNote, slideOf, cards, filler, limit };
