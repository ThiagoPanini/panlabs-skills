// The proof of the slide-words ruler (#287): a slide over the words is a hint on that
// slide, and the check still exits 0.
//
// Two plants of the same slide, a one-word title over a paragraph of filler, on either
// side of the line the ruler exports: one word over it is pointed at, exactly the line is
// silent. The approved decks put the line itself to the test: decks/context-economy's
// slide 11 shows 110 words, and approvedClean holds it clean.
//
// WHAT A WORD IS, TO THE BROWSER (#333). The ruler counts by text box, not by innerText: a tag
// that cuts a word with no space (35<span>k</span>) leaves one word, an optional break
// (micro<wbr>serviço) too, text the browser does not paint (hidden, display:none,
// visibility:hidden, noscript, an svg's title and desc) none, and boxes side by side with no
// space between them -- the kit's .tag, innerText glues them into one word -- are as many words
// as boxes. Each is a plant of its own, and the two instruments that count words, this ruler on
// the painted slide and count.py on the source, are held to the same number on every slide with
// no chart of a deck of those plants beside the smoke deck, as their headers promise.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { rulerCase, conclude, renderCheck, entriesOf, reporter, SKILL, SMOKE } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, quietCase, plantsCase, withSlide, slideOf, filler, limit } = require('../hint_driver.cjs');

const WORDS_MAX = limit('slide-words', 'WORDS_MAX');

const wordsSlide = (title, body) => slideOf({ title, subtitle: null, body: `<div class="body">${body}</div>` });
// The title is one word; the plants add up to WORDS_MAX exactly, or one over.
const PLANTS = [
  { says: 'twelve .tag boxes with no space between them are twelve words, and the slide 111', measure: new RegExp(`^${WORDS_MAX + 1} words, over ${WORDS_MAX}$`),
    html: wordsSlide('Palavras.', `<p class="p-20">${filler(WORDS_MAX - 12)}</p><div>${'<span class="tag">a</span>'.repeat(12)}</div>`) },
  { says: 'ten «35<span>k</span>» are ten words, not twenty', quiet: true,
    html: wordsSlide('Palavras.', `<p class="p-20">${filler(WORDS_MAX - 11)}${' 35<span class="mute">k</span>'.repeat(10)}</p>`) },
  { says: 'hidden, display:none, visibility:hidden and noscript text are not words', quiet: true,
    html: wordsSlide('Palavras.', `<p class="p-20">${filler(WORDS_MAX - 1)}</p><p hidden>${filler(5)}</p><p style="display:none">${filler(5)}</p><p style="visibility:hidden">${filler(5)}</p><noscript>${filler(5)}</noscript>`) },
  { says: 'an svg\'s title and desc are not words, and two tspan of one text are one', quiet: true,
    html: wordsSlide('Palavras.', `<p class="p-20">${filler(WORDS_MAX - 6)}</p><svg width="400" height="60" viewBox="0 0 400 60"><title>${filler(5)}</title><desc>${filler(5)}</desc><text x="0" y="30" font-size="20" fill="#8F8F8F">rótulo visível</text><text x="200" y="30" font-size="20" fill="#8F8F8F"><tspan>35</tspan><tspan fill="#FFFFFF">k</tspan></text><text x="300" y="30" font-size="20" fill="#8F8F8F">a b</text></svg>`) },
  { says: 'ten «micro<wbr>serviço» are ten words, not twenty', quiet: true,
    html: wordsSlide('Palavras.', `<p class="p-20">${filler(WORDS_MAX - 11)}${' micro<wbr>serviço'.repeat(10)}</p>`) },
  // The review of #333: count.py reads the kit's `.rows > *` as a child (the b inside a cell runs on, and the slide
  // stays at the line), and a style attribute of display:block as a line of its own (six words, the slide one over).
  { says: 'the <b> inside a cell of a .rows runs on with its text: «Prazo: <b>30</b>d» is two words', quiet: true,
    html: wordsSlide('Palavras.', `<p class="p-20">${filler(WORDS_MAX - 3)}</p><div class="rows"><div><span class="p-22">Prazo: <b>30</b>d</span></div></div>`) },
  { says: 'a span with display:block is a line of its own: «Custo» and «R$ 4 mil por mês» are six words', measure: new RegExp(`^${WORDS_MAX + 1} words, over ${WORDS_MAX}$`),
    html: wordsSlide('Palavras.', `<p class="p-20">${filler(WORDS_MAX - 6)}</p><div class="card"><span class="t-20" style="display:block">Custo</span>R$ 4 mil por mês</div>`) },
];

// The deck of the plants beside the smoke deck, checked with the ceiling at 0 so that the ruler
// says every slide's count, and counted from its source by count.py of the same copy of the skill.
function agreement() {
  const { failures, check } = reporter();
  const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'slide-words-agree-'));
  const copy = path.join(dir, 'skill');
  fs.cpSync(SKILL, copy, { recursive: true });
  const ceiling = path.join(copy, 'rulers', 'slide-words.json');
  fs.writeFileSync(ceiling, JSON.stringify({ about: 'the ceiling at 0, so that every slide is told', WORDS_MAX: 0 }));
  const smoke = fs.readFileSync(SMOKE, 'utf8');
  const expected = JSON.parse(fs.readFileSync(path.join(path.dirname(SMOKE), 'expected.json'), 'utf8'));
  const source = `${smoke.trimEnd()}\n${PLANTS.map((p) => p.html).join('\n')}\n`;
  console.log('   counting the smoke deck and the plants twice: the ruler on the painted slide, count.py on the source');
  const run = renderCheck(copy, path.join(dir, 'deck'), source);
  if (!check(run.result && run.code === 0, `agreement: the smoke deck and the plants are checked, exit ${run.code}`, `make check.cjs finish on the plants: ${run.out.trim().split('\n').slice(-1)[0]}`)) return failures;
  const painted = new Map(entriesOf(run.result, 'hints').filter((e) => e.ruler === 'slide-words')
    .map((e) => [e.slide, Number((/^(\d+) words/.exec(e.measure) || [])[1])]));
  const counted = spawnSync('python3', ['-I', path.join(copy, 'count.py'), path.join(dir, 'deck', 'source.html'), path.join(dir, 'count')], { encoding: 'utf8' });
  const json = path.join(dir, 'count', 'count.json');
  if (!check(counted.status === 0 && fs.existsSync(json), 'agreement: count.py counts the same source', `make count.py count the plants: ${(counted.stderr || '').trim()}`)) return failures;
  const slides = JSON.parse(fs.readFileSync(json, 'utf8')).slides;
  const charts = new Set(Object.keys(expected.charts || {}).map(Number));
  const differ = slides.filter((s) => !charts.has(s.n) && s.counted.words !== (painted.get(s.n) || 0))
    .map((s) => `slide ${s.n}: source ${s.counted.words}, painted ${painted.get(s.n) || 0}`);
  check(slides.length === run.result.count && !differ.length,
    `agreement: count.py and the slide-words ruler count the same words on the ${slides.length - charts.size} slides with no chart`,
    differ.length ? `make count.py and rulers/slide-words.cjs count a word alike (${differ.join('; ')}): the headers of both promise it` : `make count.py read all ${run.result.count} slides`);
  return failures;
}

conclude('slide-words', [
  ...rulerCase(family('slide-words')),
  ...quietCase({
    ruler: 'slide-words',
    defect: `slide 8 shows exactly ${WORDS_MAX} words`,
    plant: (source) => withSlide(source, 8, slideOf({ title: 'Palavras.', subtitle: null, body: `<div class="body"><p class="p-20">${filler(WORDS_MAX - 1)}</p></div>` })),
    slide: 8,
  }),
  ...plantsCase({
    ruler: 'slide-words',
    defect: 'what a word is to the browser: boxes, runs of text, and what is not painted',
    plants: PLANTS,
  }),
  ...agreement(),
  ...approvedClean('slide-words'),
  ...familyCase('slide-words'),
]);
