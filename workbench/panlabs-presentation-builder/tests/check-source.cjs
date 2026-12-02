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
];

// What the stage painted, read in the page.
const FACTS = `() => {
  const slides = [...document.querySelectorAll('.stage > .slide')];
  const notes = [...document.querySelectorAll('.stage-notes [data-note-for]')].map((p) => {
    const copy = p.cloneNode(true);
    const number = copy.querySelector('b');
    if (number) number.remove();
    return { slide: Number(p.dataset.noteFor), text: copy.textContent.trim() };
  });
  return {
    count: slides.length,
    slides: slides.map((s, i) => ({
      title: (s.querySelector('.title') || { textContent: null }).textContent,
      note: notes.filter((x) => x.slide === i + 1).map((x) => x.text),
      head: [...s.querySelectorAll(':scope > .head > span')].map((x) => x.textContent),
      heads: s.querySelectorAll('.head').length,
      icons: s.querySelectorAll('svg.icon').length,
      charts: s.querySelectorAll('figure.chart svg').length,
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
        if (c.count !== undefined || c.slides) {
          await browser.goto(`file://${path.join(dir, 'deck.html')}?still#1`);
          const seen = await browser.evaluate(FACTS);
          if (c.count !== undefined) check(seen.count === c.count, `the stage shows ${seen.count} slide(s), expected ${c.count}`);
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
