#!/usr/bin/env node
// The proof of check-catalog (#288): each plant is a copy of one of the kit's files --
// kit.css, stage.css or KIT.md -- with one defect written into it, and check-catalog,
// pointed at the copy and at the real other two, must go red with a message that names
// the repair; then green, once, on the real kit. The kit is never touched, and the copies
// live in a scratch folder outside the repository.
//
// One plant per claim the check makes: a class no word of the catalog names, the same
// class reached only inside an @media block, a modifier chained onto a documented class,
// an attribute of stage.css the catalog never names, and a class the catalog names only
// in prose -- the catalog documents a class in code, or the session copying it cannot
// tell the class from the word. Then the two claims of #326: a class the catalog teaches
// that no stylesheet selects (the `.to` that drew no arrow), and a Paper Mono rule outside
// the 12 to 15 px the catalog promises that the catalog does not name as an exception (the
// `.code` at 21 px). And the third: a count an example writes about the skill, «seis passos»
// and «dez formas de gráfico», that the skill itself does not bear out. And the fourth, of the review of
// #336: a size the sheet of type (example 23) states for a role -- the box label at 21, the block title at
// 24 -- that the kit no longer paints, said by the label or by the sample.
const fs = require('fs');
const path = require('path');
const { proofCase, conclude, SKILL } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-catalog.cjs');
const KIT = path.join(SKILL, 'kit');
const CATALOG = path.join(KIT, 'KIT.md');
const KIT_CSS = path.join(KIT, 'kit.css');
const STAGE_CSS = path.join(KIT, 'stage.css');

// The ruler reads the catalog first, then every stylesheet it is given; a plant swaps
// one of the three for its copy.
const argsWith = (real) => (target) => [CATALOG, KIT_CSS, STAGE_CSS].map((f) => (f === real ? target : f));

// A plant whose anchor moved plants nothing; assertion 1 of the driver then says so.
function rewrite(real, from, to) {
  return (dir) => {
    const planted = path.join(dir, path.basename(real));
    fs.writeFileSync(planted, fs.readFileSync(real, 'utf8').split(from).join(to));
    return planted;
  };
}
function append(real, text) {
  return (dir) => {
    const planted = path.join(dir, path.basename(real));
    fs.writeFileSync(planted, `${fs.readFileSync(real, 'utf8')}\n${text}\n`);
    return planted;
  };
}

// A plant that changes an example copies what the ruler reads beside the catalog -- the
// examples, SKILL.md and CHARTS.md, one folder up -- into the scratch folder, and swaps one
// line of one example; the ruler, given the copy of the catalog, finds the rest beside it.
const EXAMPLES = path.join(KIT, 'examples');
function inExample(name, from, to) {
  return (dir) => {
    const tree = path.join(dir, 'skill');
    fs.mkdirSync(path.join(tree, 'kit'), { recursive: true });
    for (const f of ['SKILL.md', 'CHARTS.md']) fs.copyFileSync(path.join(SKILL, f), path.join(tree, f));
    for (const f of ['KIT.md', 'kit.css', 'stage.css']) fs.copyFileSync(path.join(KIT, f), path.join(tree, 'kit', f));
    fs.cpSync(EXAMPLES, path.join(tree, 'kit', 'examples'), { recursive: true });
    const planted = path.join(tree, 'kit', 'examples', name);
    fs.writeFileSync(planted, fs.readFileSync(planted, 'utf8').split(from).join(to));
    return planted;
  };
}
const argsInTree = (planted) => ['KIT.md', 'kit.css', 'stage.css'].map((f) => path.join(path.dirname(path.dirname(planted)), f));

const PLANTS = [
  {
    real: KIT_CSS,
    defect: 'kit.css gains a class, .planted-piece, that the catalog never names',
    plant: append(KIT_CSS, '.planted-piece { display: block; }'),
    fix: /\.planted-piece[\s\S]*document \.planted-piece in KIT\.md/,
  },
  {
    real: KIT_CSS,
    defect: 'the undocumented class is reached only inside an @media block',
    plant: append(KIT_CSS, '@media (hover: hover) {\n  .stage:not(.is-idle) .planted-hover:hover { opacity: 1; }\n}'),
    fix: /document \.planted-hover in KIT\.md/,
  },
  {
    real: KIT_CSS,
    defect: 'a modifier, .is-planted, is chained onto a documented class',
    plant: append(KIT_CSS, '.card.is-planted { border-color: var(--rule-strong); }'),
    fix: /document \.is-planted in KIT\.md/,
  },
  {
    real: STAGE_CSS,
    defect: 'stage.css gains an attribute selector, [data-planted], that the catalog never names',
    plant: append(STAGE_CSS, '.stage [data-planted] { opacity: 1; }'),
    fix: /\[data-planted\][\s\S]*document data-planted in KIT\.md/,
  },
  {
    real: CATALOG,
    defect: 'the catalog teaches a class, .planted-ghost, that no stylesheet of the kit selects (the .to of #326)',
    plant: append(CATALOG, 'Draw the link with `.planted-ghost`.'),
    fix: /\.planted-ghost[\s\S]*change KIT\.md to the class the kit draws/,
  },
  {
    real: KIT_CSS,
    defect: 'kit.css gains .planted-mono, Paper Mono at 21 px, beside the catalog\'s promise of 12 to 15 px (the .code of #326)',
    plant: append(KIT_CSS, '.planted-mono { font-family: var(--mono); font-size: 21px; }'),
    fix: /\.planted-mono[\s\S]*21 px[\s\S]*name \.planted-mono as the exception in the Paper Mono line of KIT\.md/,
  },
  {
    real: CATALOG,
    defect: 'the Paper Mono line of the catalog loses the exception it made for .code, which kit.css sets at 18 px',
    plant: rewrite(CATALOG, ', menos o código (`.code`, 18)', ''),
    fix: /\.code[\s\S]*18 px[\s\S]*name \.code as the exception in the Paper Mono line of KIT\.md/,
  },
  {
    real: path.join(EXAMPLES, '13-swimlanes.html'),
    defect: 'an example says «seis passos» (the #326 slide 13) while SKILL.md numbers its journey up to eight',
    plant: inExample('13-swimlanes.html', '</section>', '<p class="p-20">Seis passos, nenhuma entrevista.</p>\n</section>'),
    args: argsInTree,
    fix: /13-swimlanes\.html[\s\S]*«seis passos»[\s\S]*SKILL\.md[\s\S]*write 8 in 13-swimlanes\.html/,
  },
  {
    real: path.join(EXAMPLES, '31-showcase-charts.html'),
    defect: 'an example says «dez formas de gráfico» (the #326 slide 31) while CHARTS.md draws nine',
    plant: inExample('31-showcase-charts.html', '</section>', '<p class="p-20">São dez formas de gráfico.</p>\n</section>'),
    args: argsInTree,
    fix: /31-showcase-charts\.html[\s\S]*«dez formas de gráfico»[\s\S]*CHARTS\.md[\s\S]*write 9 in 31-showcase-charts\.html/,
  },
  {
    real: KIT_CSS,
    defect: 'kit.css paints the .node at 21 px, as before #336, and example 23 goes on saying 18 for the box label',
    plant: rewrite(KIT_CSS, 'font-size: 18px; line-height: 1.2; font-weight: 500;', 'font-size: 21px; line-height: 1.2; font-weight: 500;'),
    fix: /«Rótulo de caixa de diagrama» says «18»[\s\S]*paints a diagram box label at 21 px[\s\S]*write «21» in the label of the row/,
  },
  {
    real: path.join(EXAMPLES, '23-showcase-type.html'),
    defect: 'the sheet of type says «24 · 600» for the block title, which the kit paints at 21 to 37 px (the #336 sheet)',
    plant: inExample('23-showcase-type.html', '21 a 37 · 600', '24 · 600'),
    args: argsInTree,
    fix: /«Título de bloco» says «24»[\s\S]*paints a block title at 21 a 37 px[\s\S]*write «21 a 37» in the label of the row «Título de bloco»/,
  },
  {
    real: path.join(EXAMPLES, '23-showcase-type.html'),
    defect: 'the sample of the box label is set at 21 px, where the kit paints the .node at 18, and its label says 18',
    plant: inExample('23-showcase-type.html', '<span style="font-size:18px;font-weight:500">Rótulo', '<span style="font-size:21px;font-weight:500">Rótulo'),
    args: argsInTree,
    fix: /«Rótulo de caixa de diagrama» says «18» and sets its sample at 21 px[\s\S]*write «18» in the label of the row/,
  },
  {
    real: CATALOG,
    defect: 'the catalog names .zone only in prose, never in code',
    plant: rewrite(CATALOG, '`.zone`', 'a classe zone'),
    fix: /document \.zone in KIT\.md, in code/,
  },
];

const failures = [];
PLANTS.forEach(({ real, defect, plant, fix, args }, i) => {
  failures.push(...proofCase({ ruler, real, defect, plant, fix, args: args || argsWith(real), green: i === PLANTS.length - 1 }));
});
conclude('check-catalog', failures);
