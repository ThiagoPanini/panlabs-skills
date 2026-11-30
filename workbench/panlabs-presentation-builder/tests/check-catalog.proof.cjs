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
// tell the class from the word.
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
    defect: 'the catalog names .zone only in prose, never in code',
    plant: rewrite(CATALOG, '`.zone`', 'a classe zone'),
    fix: /document \.zone in KIT\.md, in code/,
  },
];

const failures = [];
PLANTS.forEach(({ real, defect, plant, fix }, i) => {
  failures.push(...proofCase({ ruler, real, defect, plant, fix, args: argsWith(real), green: i === PLANTS.length - 1 }));
});
conclude('check-catalog', failures);
