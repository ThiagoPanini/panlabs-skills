// The proof of the low-contrast ruler (#335): text that does not read against the ground it is
// painted on is a failure that names the slide, the place and the two colours.
//
// The defect the deep review found: on the orange ground the kit swapped --accent for #0A0A0A
// and left --on-accent at #0A0A0A, so a .tag, a .card.is-accent and a .node.is-accent painted
// black text on a black block, 1.00 to 1, and no ruler measured colour. The kit is fixed at the
// root, so what this proof plants is what stays a session's to get wrong: a colour written by
// hand that is the ground's own, a translucent white too faint to read, the accent word inside
// the accent block, an svg text filled in a near-black. Each is on its slide of one deck, the
// deck rendered once, and the check must exit 1 naming the ruler on exactly those.
//
// And the other side, which is the kit's own promise: the pieces of the kit on the two grounds
// of exception -- a .tag, a .card.is-accent, a .node.is-accent, the muted and the second tone --
// read on the orange and on the white, and the dimmest token on the dark ground (--dim) stays
// above the line. That slide is the one that was red on the orange before the kit followed its
// ground. The clean the ruler is calibrated on is the smoke deck and the 58 approved slides.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { conclude, renderCheck, entriesOf, reporter, gist, SKILL, SMOKE } = require('../proof_driver.cjs');
const { approvedClean, withSlide, slideOf, cards } = require('../hint_driver.cjs');

// A slide on a ground of exception, with the pieces of the kit that follow the ground.
const onGround = (ground, title) => `<section class="slide ${ground}" data-head="Plantado">\n<h2 class="title">${title}</h2>\n<p class="subtitle">As peças do kit seguem o fundo.</p>\n`
  + '<div class="body grid cols-3">'
  + '<div class="card"><span class="tag">Etiqueta</span><span class="t-34">Um</span><span class="p-17 mute">a primeira peça</span></div>'
  + '<div class="card is-accent"><span class="t-34">Dois</span><span class="p-17 mute">o card no acento</span></div>'
  + '<div class="card"><div class="node is-accent">Um nó de acento</div><span class="p-17 tone-2">o segundo tom</span></div></div>\n'
  + '<aside class="notes">Fala de teste.</aside>\n</section>';

const PLANTS = [
  {
    says: 'a line in the ground\'s own colour, #0A0A0A, inside a card',
    html: slideOf({ title: 'Texto na cor do fundo.', body: cards('<span class="p-17" style="color:#0A0A0A">texto sem leitura</span>') }),
    measure: /^text #0A0A0A on #[0-9A-F]{6} is 1\.\d\d to 1, under the 2.5 to 1 floor/,
  },
  {
    says: 'a line in rgba(255,255,255,0.12), a white too faint to read, composed over the card',
    html: slideOf({ title: 'Um branco transparente.', body: cards('<span class="p-17" style="color:rgba(255,255,255,0.12)">texto quase sem tinta</span>') }),
    measure: /^text #[0-9A-F]{6} on #[0-9A-F]{6} is 1\.\d\d to 1/,
  },
  {
    says: 'an .accent word inside the .card.is-accent: the accent on the accent, 1.00 to 1',
    html: slideOf({
      title: 'O acento dentro do acento.',
      body: '<div class="body grid cols-3">'
        + '<div class="card"><span class="t-34">Um</span><span class="p-17 mute">a primeira peça</span></div>'
        + '<div class="card is-accent"><span class="t-34">Dois</span><span class="p-17 accent">a palavra no acento</span></div>'
        + '<div class="card"><span class="t-34">Três</span><span class="p-17 mute">a terceira peça</span></div></div>',
    }),
    measure: /^text #F77C55 on #F77C55 is 1\.00 to 1/,
  },
  {
    says: 'an svg <text> filled #1A1A1A on the card, an svg text read by its fill',
    html: slideOf({
      title: 'Um texto de svg apagado.',
      body: cards('<svg width="240" height="48" viewBox="0 0 240 48"><text x="0" y="34" fill="#1A1A1A" font-size="28" font-family="Inter Variable">legenda sem leitura</text></svg>'),
    }),
    measure: /^text #1A1A1A on #[0-9A-F]{6} is 1\.\d\d to 1/,
  },
  {
    says: 'an svg <text> in the accent over a circle filled with the accent: the ground is the shape under it, 1.00 to 1',
    html: slideOf({
      title: 'Um rótulo no próprio acento.',
      body: cards('<svg width="240" height="120" viewBox="0 0 240 120"><circle cx="120" cy="60" r="56" style="fill:var(--accent)"></circle><text x="120" y="66" text-anchor="middle" font-size="20" font-weight="600" font-family="Inter Variable" style="fill:var(--accent)">no miolo</text></svg>'),
    }),
    measure: /^text #F77C55 on #F77C55 is 1\.00 to 1/,
  },
  {
    says: 'an svg <text> in --bg over a circle filled with the accent, the label of an overlap that approved slide 5 draws',
    html: slideOf({
      title: 'Um rótulo sobre o acento.',
      body: cards('<svg width="240" height="120" viewBox="0 0 240 120"><circle cx="120" cy="60" r="56" style="fill:var(--accent)"></circle><text x="120" y="66" text-anchor="middle" font-size="20" font-weight="600" font-family="Inter Variable" style="fill:var(--bg)">no miolo</text></svg>'),
    }),
    quiet: true,
  },
  {
    says: 'the kit\'s pieces on the orange ground: .tag, .card.is-accent, .node.is-accent, the muted and the second tone',
    html: onGround('on-accent', 'As peças no fundo laranja.'),
    quiet: true,
  },
  {
    says: 'the kit\'s pieces on the white ground',
    html: onGround('on-white', 'As peças no fundo branco.'),
    quiet: true,
  },
  {
    says: 'the dimmest tokens on the dark ground: --dim, --data-2 and --mute',
    html: slideOf({
      title: 'Os tons mais apagados.',
      body: cards('<span class="p-17" style="color:var(--dim)">o tom apagado</span><span class="p-17 tone-2">o segundo tom</span><span class="p-17 mute">o apoio</span>'),
    }),
    quiet: true,
  },
];

const { failures, check } = reporter();
const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'low-contrast-proof-'));
const real = fs.readFileSync(SMOKE, 'utf8');
const said = (list) => list.slice(0, 3).map((e) => `slide ${e.slide} ${e.place} ${e.measure}`).join('; ');
const mine = (run, list) => entriesOf(run.result, list).filter((e) => e.ruler === 'low-contrast');

console.log(`   planting: ${PLANTS.filter((p) => !p.quiet).length} texts that do not read, and ${PLANTS.filter((p) => p.quiet).length} slides on the kit's own side, one slide each`);
let planted = real;
PLANTS.forEach((p, i) => { planted = withSlide(planted, 2 + i, p.html); });
if (check(planted !== real, 'planted: the source carries the plants', 'make the plants in low-contrast.proof.cjs change the source they return')) {
  const run = renderCheck(SKILL, path.join(dir, 'planted'), planted);
  const failed = mine(run, 'failures');
  if (check(run.result && run.code === 1 && failed.length > 0 && !mine(run, 'hints').length,
    `accused: low-contrast lists the plants under failures, and the check exits ${run.code} (expected 1)`,
    !run.result ? `make check.cjs finish and write photos/check.json: ${gist(run.out)}`
      : 'make rulers/low-contrast.cjs export output \'failure\' and return an entry for each planted slide')) {
    PLANTS.forEach((p, i) => {
      const slide = 2 + i;
      const here = failed.filter((e) => e.slide === slide);
      if (p.quiet) {
        check(!here.length, `quiet: low-contrast says nothing on slide ${slide} -- ${p.says}`,
          `make the kit's pieces read on this ground (kit/kit.css: a ground of exception redefines --on-accent with --accent, so every piece follows), or recalibrate the ruler (it said: ${said(here)})`);
        return;
      }
      const hit = here.find((e) => typeof e.place === 'string' && e.place && p.measure.test(String(e.measure)));
      check(Boolean(hit), `accused: low-contrast names slide ${slide}, a place and a measure matching ${p.measure} -- ${p.says}`,
        `make rulers/low-contrast.cjs name the place and the two colours of the text it found (it said: ${said(here) || 'nothing'})`);
    });
    check(run.out.includes('low-contrast') && run.out.includes('→'), 'named: the report prints low-contrast and its repair',
      'make rulers/low-contrast.cjs export the repair the check prints under its entries');
  }
}

const clean = renderCheck(SKILL, path.join(dir, 'real'), real);
const noise = [...mine(clean, 'failures'), ...mine(clean, 'hints')];
check(clean.result && !noise.length && clean.code === 0,
  `clean: on the smoke deck itself low-contrast lists nothing and the check exits ${clean.code}`,
  clean.result ? `recalibrate rulers/low-contrast.cjs: it accuses the smoke deck (${said(noise)})` : `make check.cjs finish on the smoke deck: ${gist(clean.out)}`);

failures.push(...approvedClean('low-contrast'));
conclude('low-contrast', failures);
