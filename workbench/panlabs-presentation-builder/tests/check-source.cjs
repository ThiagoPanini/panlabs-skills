#!/usr/bin/env node
// check-source -- the layer-1 ruler of panlabs-presentation-builder that reads the
// assembler's reading of a source (#319): a deck source written the way a session writes
// one -- slightly wrong -- must come out as the deck its author meant, or say, in a warning,
// what the assembler could not do. It never swallows something and keeps quiet.
//
//   node check-source.cjs [--assembler <assemble.py>] [--only <case>,...]
//
// Each case plants one way a hand-written source goes wrong, assembles it with the skill's
// own assemble.py in a scratch folder under OUTPUT_DIR, and opens the single file in the
// skill's own browser client. What is judged is what the stage painted -- how many slides
// it shows, whose title and whose spoken line each one carries, the strip at its head, the
// icons and charts drawn -- and the warnings the assembler printed, never the markup it
// wrote. --assembler names another assemble.py (it finds the kit from its own folder, so
// the copy sits inside a copy of the skill), and --only runs some cases alone: the proof
// uses both, handing a copy of the assembler with one reading put back to the case that
// must catch it.
//
//   wrong-class      a <section> whose class is not slide: warned, the stage cannot show it  (C-094)
//   self-closed      <i data-icon="x" /> is an icon, and a data-icon left unread is warned   (C-095)
//   unclosed-last    the last <section> without </section>: warned, and still a slide        (C-096)
//   unclosed-middle  one in the middle: warned, and the next slide stays a slide             (C-096)
//   commented        what an HTML comment holds is not in the deck                           (C-097)
//   outside          what sits outside every <section> is warned, never dropped in silence   (C-098)
//   wrapped          a document shell around the sections loses nothing and warns nothing    (C-098)
//   head-class       a block of the author's with class="head" does not take the strip       (C-099)
//   attr-gt          a > inside an attribute value breaks no tag the assembler reads         (C-100)
//   nested-section   a <section> used as a block does not end the slide                      (C-101)
//   icon-forms       an icon in either quote, any case or unquoted is drawn; one on another tag is warned  (C-102)
//   arrow-forms      an arrow keeps its data-step and is drawn; one with something inside is warned        (C-102)
//   chart-forms      a figure in either quote, a figcaption and a <script> with attributes are read; a chart outside a <figure> is warned  (C-102)
//   notes-forms      a spoken line in an <aside> of either quote or with other attributes is a note; any other aside says so  (C-102)
//   lang-single      <title lang='en'> and an &amp; in the title: the lang is read and the title is not escaped twice  (C-103)
//   lang-html        the lang of an <html> in a whole-document source is the deck's          (C-103)
//   lang-underscore  lang="pt_BR" is written pt-BR and the key list stays in Portuguese       (C-103)
//   note-markup      a <p>, a <ul> or a <b> in the spoken line stays in its note and is no label  (C-104)
//   chart-style      a chart not drawn keeps the size it declared next to a style of its own     (C-106)
//   chart-nested     a chart inside a <figure> of another kind (a card, a framed caption) is drawn, and
//                    the figure around it is kept                                            (the review of #271)
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');
const { launch } = require(path.join(SKILL, 'cdp.cjs'));

// A slide the way a session writes it: head label, title, a spoken line, and what the case adds.
const slide = (n, { attrs = ' data-head="Rótulo"', body = '', note = `Fala ${n}.` } = {}) => (
  `<section class="slide"${attrs}>\n<h2 class="title">Slide ${n}</h2>\n${body}\n<aside class="notes">${note}</aside>\n</section>`);
const deck = (...parts) => `<title>Fonte malformada</title>\n\n${parts.join('\n\n')}\n`;
const stripOf = (n, total, left = 'Rótulo') => [left, `${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`];
const chart = '<figure class="chart" data-note="a > b"><script type="application/json">{ "form": "bars", "width": 400, "height": 200, "data": [["Um", 3], ["Dois", 5]] }</script></figure>';

const CASES = [
  {
    name: 'wrong-class',
    defect: 'the second <section> has class="slid", the third none',
    source: deck(
      slide(1),
      slide(2).replace('class="slide"', 'class="slid"'),
      slide(3).replace('class="slide"', ''),
      slide(4)),
    warnings: [/slide 2: .*class="slid".*class="slide"/, /slide 3: .*no class.*class="slide"/],
    fix: 'make assemble.py warn, naming the slide and the class it has, when a <section> does not carry class="slide": the stage shows only .slide, and the number and the spoken line of every slide after it would drift',
  },
  {
    name: 'self-closed',
    defect: 'slide 1 writes its icon as <i data-icon="search" data-size="40" />, slide 2 puts text inside an icon',
    source: deck(
      slide(1, { body: '<div class="body"><i data-icon="search" data-size="40" /><p>Um ícone autofechado.</p></div>' }),
      slide(2, { body: '<div class="body"><i data-icon="search">texto</i></div>' }),
      slide(3)),
    warnings: [/slide 2: .*data-icon/],
    count: 3,
    slides: [{ icons: 1 }, { icons: 0 }, { icons: 0 }],
    fix: 'make assemble.py read <i data-icon="x" /> as the icon it is, and warn every data-icon it could not turn into one: an unclosed <i> would pull every later slide off the stage',
  },
  {
    name: 'unclosed-last',
    defect: 'the last <section> has no </section>',
    source: deck(slide(1), slide(2), slide(3)).replace(/<\/section>\n$/, ''),
    warnings: [/slide 3: .*no <\/section>/],
    count: 3,
    slides: [{ title: 'Slide 1' }, { title: 'Slide 2' }, { title: 'Slide 3', note: ['Fala 3.'] }],
    fix: 'make assemble.py keep a <section> that is never closed as the slide it is, and warn naming the slide: dropping it loses the last slide and its spoken line with no sign',
  },
  {
    name: 'unclosed-middle',
    defect: 'the second <section> has no </section>',
    source: deck(slide(1), slide(2).replace(/<\/section>$/, ''), slide(3)),
    warnings: [/slide 2: .*no <\/section>.*slide 3/],
    count: 3,
    slides: [{ title: 'Slide 1' }, { title: 'Slide 2', note: ['Fala 2.'] }, { title: 'Slide 3', note: ['Fala 3.'] }],
    fix: 'make assemble.py close the slide that was left open where the next <section class="slide"> begins, and warn naming both slides: otherwise slide 3 is read as part of slide 2',
  },
  {
    name: 'commented',
    defect: 'a slide, a spoken line and an icon sit inside <!-- -->',
    source: deck(
      slide(1),
      '<!--\n' + slide(9, { note: 'Fala do slide tirado.' }) + '\n-->',
      slide(2, { body: '<!-- <aside class="notes">Fala fantasma.</aside> -->' }),
      slide(3, { body: '<div class="body"><!-- <i data-icon="nao-existe"></i> --></div>' })),
    warnings: [],
    count: 3,
    slides: [
      { title: 'Slide 1', head: stripOf(1, 3) },
      { title: 'Slide 2', note: ['Fala 2.'], head: stripOf(2, 3) },
      { title: 'Slide 3', note: ['Fala 3.'], head: stripOf(3, 3) },
    ],
    fix: 'make assemble.py take every <!-- --> out of the source before any pattern reads it: a slide the author commented out is not a slide, and count.py already numbers it that way',
  },
  {
    name: 'outside',
    defect: 'a <style> above the first slide and a paragraph between two slides',
    source: deck('<style>.mine{color:red}</style>', slide(1), '<p>solto entre slides</p>', slide(2)),
    warnings: [/outside any <section>.*<style>/],
    count: 2,
    fix: 'make assemble.py warn, quoting the start of it, what the source holds outside every <section> that is not a comment, the <title> or a document shell: it writes only the sections and the title, and the rest was being dropped in silence',
  },
  {
    name: 'wrapped',
    defect: 'the sections sit inside <!doctype html><html><head><title></title></head><body>',
    source: `<!doctype html>\n<html>\n<head>\n<title>Fonte malformada</title>\n</head>\n<body>\n${slide(1)}\n\n${slide(2)}\n</body>\n</html>\n`,
    warnings: [],
    count: 2,
    fix: 'make assemble.py let a bare document shell around the sections pass without a warning: nothing visible is lost with it',
  },
  {
    name: 'head-class',
    defect: 'slide 2 has a block of its own with class="head" in the body, and slide 3 writes its own strip first',
    source: deck(
      slide(1),
      slide(2, { body: '<div class="body"><div class="head">Cabeça de um cartão</div></div>' }),
      slide(3, { attrs: '' }).replace('<h2 class="title">', '<header class="head"><span>Minha faixa</span><span>09</span></header>\n<h2 class="title">')),
    warnings: [],
    count: 3,
    slides: [{ head: stripOf(1, 3) }, { head: stripOf(2, 3), heads: 2 }, { head: ['Minha faixa', '09'], heads: 1 }],
    fix: 'make assemble.py skip the strip only when the slide already begins with a <header class="head"> of its own: the text class="head" anywhere in the slide took the strip from a slide that had none',
  },
  {
    name: 'attr-gt',
    defect: 'data-head="Custo > 100k", a title="a > b" on an icon and a data-note="a > b" on a chart',
    source: deck(
      slide(1),
      slide(2, { attrs: ' data-head="Custo > 100k"', body: `<div class="body"><i data-icon="search" title="a > b"></i>${chart}</div>` }),
      slide(3)),
    warnings: [],
    count: 3,
    slides: [{ head: stripOf(1, 3) }, { head: stripOf(2, 3, 'Custo > 100k'), heads: 1, icons: 1, charts: 1 }, { head: stripOf(3, 3) }],
    fix: 'make every tag pattern in assemble.py step over a quoted attribute value, so a > inside one does not end the tag: the strip was written in the middle of the attribute',
  },
  {
    name: 'nested-section',
    defect: 'slide 2 uses <section class="card"> as a block, with its spoken line after it',
    source: deck(
      slide(1),
      slide(2, { body: '<div class="body grid cols-2"><section class="card">Antes</section><section class="card">Depois</section></div>' }),
      slide(3)),
    warnings: [],
    count: 3,
    slides: [{ title: 'Slide 1' }, { title: 'Slide 2', note: ['Fala 2.'] }, { title: 'Slide 3', note: ['Fala 3.'] }],
    fix: 'make assemble.py close a slide at the </section> that matches its own <section>, counting the depth: a <section> used as a block closed the slide early, and slide 3 was read as part of it',
  },
  {
    name: 'icon-forms',
    defect: 'an icon written with single quotes, in capitals, without quotes; a data-icon on a <span>; a data-icon with no name',
    source: deck(
      slide(1, { body: "<div class=\"body\"><i data-icon='search'></i></div>" }),
      slide(2, { body: '<div class="body"><I DATA-ICON="search"></I></div>' }),
      slide(3, { body: '<div class="body"><i data-icon=search data-size=32></i></div>' }),
      slide(4, { body: '<div class="body"><span data-icon="search"></span></div>' }),
      slide(5, { body: '<div class="body"><i data-icon>lupa</i></div>' })),
    warnings: [/slide 4: .*data-icon="search".*<i data-icon="search"><\/i>/, /slide 5: .*data-icon.*no name/],
    count: 5,
    slides: [{ icons: 1 }, { icons: 1 }, { icons: 1 }, { icons: 0 }, { icons: 0 }],
    fix: 'make assemble.py read an icon by its data-icon attribute whatever the quote, the case or the lack of quotes, and warn every data-icon it could not turn into one -- the one on a <span>, the one with no name: nothing is drawn and nothing is said otherwise',
  },
  {
    name: 'arrow-forms',
    defect: 'an arrow with data-step (as KIT.md asks), with single quotes and in capitals; an arrow with text in it and an arrow on a <span>',
    source: deck(
      slide(1, { body: "<div class=\"body\"><div class=\"flow\"><div class=\"node\">A</div><i class=\"arrow\" data-step=\"1\"></i><div class=\"node\">B</div><i class='arrow'></i><div class=\"node\">C</div><I CLASS=\"arrow\"></I><div class=\"node\">D</div></div></div>" }),
      slide(2, { body: '<div class="body"><div class="flow"><div class="node">A</div><i class="arrow">vai</i><div class="node">B</div><span class="arrow"></span><div class="node">C</div></div></div>' }),
      slide(3)),
    warnings: [/slide 2: <i class="arrow"> holds something/, /slide 2: <span class="arrow"> is not an <i>/],
    count: 3,
    slides: [{ arrows: 3, stepped: 1 }, { arrows: 0 }, { arrows: 0 }],
    fix: 'make assemble.py draw every empty <i> whose class names arrow, keeping the attributes it carries (KIT.md gives the arrow that arrives at a node the same data-step as the node), and warn an arrow it left undrawn',
  },
  {
    name: 'chart-forms',
    defect: 'a figure with single quotes, a <script> with an id and a <figcaption>; a chart in a <div>; a figure with a stray paragraph; a figure with only text',
    source: deck(
      slide(1, { body: `<div class="body"><figure class='chart'><script type='application/json' id="c1">{ "form": "bars", "width": 400, "height": 200, "data": [["Um", 3], ["Dois", 5]] }</script><figcaption>Fonte: relatório</figcaption></figure></div>` }),
      slide(2, { body: '<div class="body"><div class="chart"><script type="application/json">{ "form": "bars", "width": 400, "height": 200, "data": [["Um", 3]] }</script></div></div>' }),
      slide(3, { body: '<div class="body"><figure class="chart"><script type="application/json">{ "form": "bars", "width": 400, "height": 200, "data": [["Um", 3]] }</script><p>Um parágrafo solto</p></figure></div>' }),
      slide(4, { body: '<div class="body"><figure class="chart">Texto solto</figure></div>' })),
    warnings: [
      /slide 2: .*<div class="chart">.*<figure class="chart">/,
      /slide 3: .*holds more than.*Um parágrafo solto/,
      /slide 4: chart not drawn: the figure holds no <script type="application\/json"> declaration.*Texto solto/,
    ],
    count: 4,
    slides: [{ charts: 1, captions: 1 }, { charts: 0 }, { charts: 1 }, { charts: 0 }],
    fix: 'make assemble.py read a chart declaration whatever the quote and the attributes of its <script>, keep a <figcaption> beside the drawing, warn a chart that sits in anything but a <figure>, and say in the warning what the figure holds instead of the declaration',
  },
  {
    name: 'notes-forms',
    defect: 'the spoken line in an <aside> with single quotes, with data-x, with lang; and one in an <aside class="note">',
    source: deck(
      slide(1).replace('<aside class="notes">', "<aside class='notes'>"),
      slide(2).replace('<aside class="notes">', '<aside class="notes" data-x="1">'),
      slide(3).replace('<aside class="notes">', '<aside class="notes" lang="pt-BR">'),
      slide(4).replace('<aside class="notes">', '<aside class="note">')),
    warnings: [/slide 4: no presenter note.*<aside class="note">.*<aside class="notes">/],
    count: 4,
    slides: [{ note: ['Fala 1.'] }, { note: ['Fala 2.'] }, { note: ['Fala 3.'] }, { note: [] }],
    fix: 'make assemble.py take the <aside> whose class names notes to the notes panel whatever its quotes and other attributes, and say, when a slide has no note, the class of the <aside> it did not read',
  },
  {
    name: 'lang-single',
    defect: "<title lang='en'>Q&amp;A</title>",
    source: deck(slide(1), slide(2)).replace('<title>Fonte malformada</title>', "<title lang='en'>Q&amp;A</title>"),
    warnings: [],
    doc: { title: 'Q&A', lang: 'en', stage: 'en', keys: 'en' },
    fix: 'make assemble.py read the lang of the <title> in either quote and write the title once-escaped: an English deck came out pt-BR, and the tab read "Q&amp;A"',
  },
  {
    name: 'lang-html',
    defect: 'a whole-document source whose <html> carries the lang',
    source: `<!doctype html>\n<html lang="en">\n<head>\n<title>Fonte malformada</title>\n</head>\n<body>\n${slide(1)}\n\n${slide(2)}\n</body>\n</html>\n`,
    warnings: [],
    doc: { lang: 'en', stage: 'en', keys: 'en' },
    fix: 'make assemble.py take the lang of the <html> of a whole-document source when the <title> names none, and let an <html>, <head> or <body> with attributes pass as the shell it is: the <html lang> was warned as dropped',
  },
  {
    name: 'lang-underscore',
    defect: 'lang="pt_BR" on the <title>',
    source: deck(slide(1), slide(2)).replace('<title>Fonte malformada</title>', '<title lang="pt_BR">A &amp; B</title>'),
    warnings: [],
    doc: { title: 'A & B', lang: 'pt-BR', stage: 'pt-BR', keys: 'pt' },
    fix: 'make assemble.py write pt_BR as the valid tag pt-BR, and the stage write the key list in Portuguese for it: the list came out in English in a Portuguese deck',
  },
  {
    name: 'note-markup',
    defect: 'a spoken line with two <p>, one with a <ul>, one with a <b>',
    source: deck(
      slide(1, { note: '<p>Primeira.</p>\n<p>Segunda.</p>' }),
      slide(2, { note: '<ul><li>Um</li><li>Dois</li></ul>' }),
      slide(3, { note: 'Fala com <b>destaque</b> aqui.' })),
    warnings: [],
    count: 3,
    slides: [
      { note: ['Primeira.\nSegunda.'] },
      { note: ['UmDois'] },
      { note: ['Fala com destaque aqui.'] },
    ],
    doc: { strays: 0, boldDisplay: 'inline', labels: 3 },
    fix: 'make assemble.py write each spoken line inside a <div data-note-for> with its NN / NN in an element of its own, class note-count: a <p> or <ul> of the line closed the <p> that held it and spilled into the panel of every slide, and the author\'s <b> was styled as the label',
  },
  {
    name: 'chart-style',
    defect: 'a chart that cannot be drawn declares 640 x 380 and the figure has a style of its own',
    source: deck(
      slide(1, { body: '<div class="body"><figure class="chart" style="flex:none;align-self:center"><script type="application/json">{ "form": "pizza", "width": 640, "height": 380, "data": [["Um", 3]] }</script></figure></div>' }),
      slide(2, { body: '<div class="body"><figure class="chart"><script type="application/json">{ "form": "pizza", "width": 640, "height": 380, "data": [["Um", 3]] }</script></figure></div>' })),
    warnings: [/slide 1: chart not drawn \(form: pizza\)/, /slide 2: chart not drawn \(form: pizza\)/],
    count: 2,
    slides: [{ marked: [[640, 380]] }, { marked: [[640, 380]] }],
    fix: 'make assemble.py merge the declared width and height into the style a chart not drawn already has, instead of writing a second style attribute that the browser ignores',
  },
  {
    name: 'chart-nested',
    defect: 'a chart in a <figure class="card"> that has a <figcaption> of its own, next to a chart that stands alone',
    source: deck(
      slide(1, { body: '<div class="body"><figure class="card"><figure class="chart"><script type="application/json">{ "form": "bars", "width": 400, "height": 200, "data": [["Um", 3], ["Dois", 5]] }</script></figure><figcaption>Fonte: relatório</figcaption></figure></div>' }),
      slide(2, { body: `<div class="body"><figure class="card"><p>Antes</p>${chart}</figure>${chart}</div>` })),
    warnings: [],
    count: 2,
    slides: [{ charts: 1, captions: 1 }, { charts: 2 }],
    fix: 'make assemble.py look inside a <figure> that is not a chart: the first </figure> after it is the end of the chart it holds, and a chart it never read stays in the deck as an unread declaration, with no warning',
  },
];

// What the stage painted, read in the page.
const FACTS = `() => {
  const slides = [...document.querySelectorAll('.stage > .slide')];
  const notes = [...document.querySelectorAll('.stage-notes [data-note-for]')].map((p) => {
    const copy = p.cloneNode(true);
    const label = copy.querySelector('.note-count');
    if (label) label.remove();
    return { slide: Number(p.dataset.noteFor), text: copy.textContent.trim() };
  });
  const panel = document.querySelector('.stage-notes');
  const help = (document.querySelector('.stage-help') || { textContent: '' }).textContent;
  const bold = panel && panel.querySelector('b:not(.note-count)');
  return {
    count: slides.length,
    doc: {
      title: document.title,
      lang: document.documentElement.lang,
      stage: (document.querySelector('.stage') || { lang: null }).lang,
      keys: /avança/.test(help) ? 'pt' : /next/.test(help) ? 'en' : 'none',
      strays: panel ? [...panel.children].filter((e) => !e.hasAttribute('data-note-for')).length : null,
      boldDisplay: bold ? getComputedStyle(bold).display : null,
      labels: panel ? panel.querySelectorAll('.note-count').length : null,
    },
    slides: slides.map((s, i) => ({
      title: (s.querySelector('.title') || { textContent: null }).textContent,
      note: notes.filter((x) => x.slide === i + 1).map((x) => x.text),
      head: [...s.querySelectorAll(':scope > .head > span')].map((x) => x.textContent),
      heads: s.querySelectorAll('.head').length,
      icons: s.querySelectorAll('svg.icon').length,
      charts: s.querySelectorAll('figure.chart svg').length,
      captions: s.querySelectorAll('figure.chart figcaption').length,
      arrows: s.querySelectorAll('i.arrow > svg').length,
      stepped: s.querySelectorAll('i.arrow[data-step="1"]').length,
      marked: [...s.querySelectorAll('figure.assembly-warning')].map((f) => [f.offsetWidth, f.offsetHeight]),
    })),
  };
}`;

function parseArgs(argv) {
  const out = { assembler: path.join(SKILL, 'assemble.py'), only: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--assembler') out.assembler = path.resolve(argv[++i] || '');
    else if (argv[i] === '--only') out.only = (argv[++i] || '').split(',');
    else { console.error(`unknown argument '${argv[i]}': check-source takes --assembler <assemble.py> and --only <case>,...`); process.exit(2); }
  }
  return out;
}

const text = (value) => JSON.stringify(value);

async function main() {
  const { assembler, only } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(assembler)) { console.error(`no assembler at ${assembler}`); process.exit(2); }
  const cases = only ? CASES.filter((c) => only.includes(c.name)) : CASES;
  if (!cases.length) { console.error(`no case named ${only.join(', ')}: they are ${CASES.map((c) => c.name).join(', ')}`); process.exit(2); }
  const scratch = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'check-source-'));
  const failures = [];
  const check = (ok, message) => {
    console.log(ok ? `   ✓ ${message}` : `   ✗ ${message}`);
    if (!ok) failures.push(message);
  };

  let browser;
  try {
    browser = await launch({ width: 1280, height: 720 });
  } catch (error) {
    if (error.code === 'NO_CHROME') { console.error(`not compared: no Chrome or Chromium on this machine (${error.message})`); process.exit(3); }
    throw error;
  }
  try {
    for (const c of cases) {
      console.log(`\n ${c.name}: ${c.defect}`);
      const before = failures.length;
      const dir = path.join(scratch, c.name);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'source.html'), c.source);
      const built = spawnSync('python3', [assembler, path.join(dir, 'source.html')], { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
      if (built.status !== 0) {
        check(false, `the assembler finished (exit ${built.status}: ${(built.stderr || built.stdout || '').trim().split('\n').slice(-1)[0]})`);
      } else {
        const printed = built.stdout.split('\n').filter((l) => l.startsWith('warning: ')).map((l) => l.slice('warning: '.length));
        const unmatched = c.warnings.filter((re) => printed.filter((w) => re.test(w)).length !== 1);
        const extra = printed.filter((w) => !c.warnings.some((re) => re.test(w)));
        check(!unmatched.length && !extra.length,
          `warnings: ${c.warnings.length ? `each of ${c.warnings.map(String).join(', ')} said once` : 'none'}, and nothing else`
            + (unmatched.length || extra.length ? ` (the assembler said ${text(printed)})` : ''));
        if (c.count !== undefined || c.slides || c.doc) {
          await browser.goto(`file://${path.join(dir, 'deck.html')}?still#1`);
          const seen = await browser.evaluate(FACTS);
          if (c.count !== undefined) check(seen.count === c.count, `the stage shows ${seen.count} slide(s), expected ${c.count}`);
          for (const [key, value] of Object.entries(c.doc || {})) {
            check(text(seen.doc[key]) === text(value), `the page's ${key}: ${text(seen.doc[key])}, expected ${text(value)}`);
          }
          (c.slides || []).forEach((want, i) => {
            const got = seen.slides[i];
            for (const [key, value] of Object.entries(want)) {
              check(got !== undefined && text(got[key]) === text(value),
                `slide ${i + 1} ${key}: ${got === undefined ? 'no such slide on the stage' : text(got[key])}, expected ${text(value)}`);
            }
          });
        }
      }
      // Every ✗ of a case has the same fix: said once, under the case.
      if (failures.length > before) console.log(`     → ${c.fix}`);
    }
  } finally {
    await browser.close();
    fs.rmSync(scratch, { recursive: true, force: true });
  }
  if (failures.length) {
    console.log(`\ncheck-source: RED -- ${failures.length} reading(s) of a hand-written source lose something or say nothing`);
    process.exit(1);
  }
  console.log('\ncheck-source: green -- every malformed source comes out as its author meant, or is warned');
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`check-source broke: ${error.message}`);
    process.exit(4);
  });
}

module.exports = { CASES };
