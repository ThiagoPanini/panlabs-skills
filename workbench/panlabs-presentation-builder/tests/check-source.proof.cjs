#!/usr/bin/env node
// The proof of check-source (#319): each plant is a copy of the skill whose assemble.py has
// one reading of a hand-written source put back the way it was before -- a comment read as
// markup, a tag pattern that stops at the first >, a section closed at the first </section>
// -- and check-source, pointed at the copy and at the one case that reading belongs to, must
// go red with a message that names the repair. Then green, once, on the real assembler, with
// every case. The tracked skill is never touched, and the copies live in a scratch folder
// outside the repository.
//
// One plant per case, and two for the icon, which makes two claims: the self-closed form is
// an icon, and a data-icon the assembler could not read is warned.
const fs = require('fs');
const path = require('path');
const { proofCase, conclude, SKILL } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-source.cjs');
const real = path.join(SKILL, 'assemble.py');
const text = fs.readFileSync(real, 'utf8');

// The copy of the skill that holds the planted assemble.py. A plant whose line moved plants
// nothing: assertion 1 of the driver then says so.
function revert(from, to) {
  return (dir) => {
    const copy = path.join(dir, 'panlabs-presentation-builder');
    fs.cpSync(SKILL, copy, { recursive: true });
    const planted = path.join(copy, 'assemble.py');
    fs.writeFileSync(planted, text.split(from).join(to));
    return planted;
  };
}

const PLANTS = [
  {
    only: 'wrong-class',
    defect: 'a <section> whose class is not slide is not warned',
    plant: revert("if 'slide' not in classes(opening):", 'if False:'),
    fix: /make assemble\.py warn, naming the slide and the class it has/,
  },
  {
    only: 'self-closed',
    defect: 'an <i data-icon="x" /> is not an icon',
    plant: revert(String.raw`<i\b(%s)(?:/>|>\s*</i>)`, String.raw`<i\b(%s)(?:>\s*</i>)`),
    fix: /make assemble\.py read <i data-icon="x" \/> as the icon it is/,
  },
  {
    only: 'self-closed',
    defect: 'a data-icon on a tag the assembler cannot read is not warned',
    plant: revert("if attr(tag.group(1), 'data-icon') is not None:\n            warnings", 'if False:\n            warnings'),
    fix: /warn every data-icon it could not turn into one/,
  },
  {
    only: 'unclosed-last',
    defect: 'a last <section> that is never closed is dropped',
    plant: revert('        end_slide(len(source))\n', '        pass\n'),
    fix: /make assemble\.py keep a <section> that is never closed as the slide it is/,
  },
  {
    only: 'unclosed-middle',
    defect: 'a <section class="slide"> met inside an open slide does not close it',
    plant: revert("if 'slide' in classes(tag.group(0)):", 'if False:'),
    fix: /make assemble\.py close the slide that was left open where the next <section class="slide"> begins/,
  },
  {
    only: 'commented',
    defect: 'the comments of the source are read as markup',
    plant: revert('    source = without_comments(source)\n', '    pass\n'),
    fix: /make assemble\.py take every <!-- --> out of the source before any pattern reads it/,
  },
  {
    only: 'outside',
    defect: 'what sits outside every <section> is dropped without a warning',
    plant: revert('    warn_outside(outside)\n', '    pass\n'),
    fix: /make assemble\.py warn, quoting the start of it, what the source holds outside every <section>/,
  },
  {
    only: 'wrapped',
    defect: 'a bare document shell around the sections is warned as if it were lost',
    plant: revert("left = ' '.join(SHELL.sub('', left).split())", "left = ' '.join(left.split())"),
    fix: /make assemble\.py let a bare document shell around the sections pass without a warning/,
  },
  {
    only: 'head-class',
    defect: 'the text class="head" anywhere in a slide takes its strip',
    plant: revert("return bool(first) and 'head' in classes(first.group(1))", "return 'class=\"head\"' in inner"),
    fix: /make assemble\.py skip the strip only when the slide already begins with a <header class="head"> of its own/,
  },
  {
    only: 'attr-gt',
    defect: 'a tag pattern stops at the first > even inside a quoted value',
    plant: revert(`ATTRS = r'''(?:"[^"]*"|'[^']*'|[^>"'])*'''`, "ATTRS = r'[^>]*'"),
    fix: /make every tag pattern in assemble\.py step over a quoted attribute value/,
  },
  {
    only: 'nested-section',
    defect: 'a <section> used as a block does not count its depth, and closes the slide early',
    plant: revert('current[2] += 1', 'pass'),
    fix: /make assemble\.py close a slide at the <\/section> that matches its own <section>, counting the depth/,
  },
];

const failures = [];
PLANTS.forEach(({ only, defect, plant, fix }, i) => {
  failures.push(...proofCase({
    ruler, real, defect, plant, fix,
    // The plants run their one case; the real assembler runs all of them, once, at the end.
    args: (target) => (target === real ? ['--assembler', target] : ['--assembler', target, '--only', only]),
    green: i === PLANTS.length - 1,
  }));
});
conclude('check-source', failures);
