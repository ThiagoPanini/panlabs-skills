#!/usr/bin/env node
// The proof of check-journey (#289): a SKILL.md that lost step 4 of the journey, and one that
// cites the assembler under a wrong name, must each turn the ruler red with a message that
// names the repair, and the real SKILL.md must keep it green. Each plant is written to a
// scratch copy of SKILL.md; the tracked file is never touched, and the commands of every
// case run from the real skill folder.
const fs = require('fs');
const path = require('path');
const { proofCase, conclude, SKILL } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-journey.cjs');
const real = path.join(SKILL, 'SKILL.md');

function rewrite(change) {
  return (dir) => {
    const planted = path.join(dir, 'SKILL.md');
    fs.writeFileSync(planted, change(fs.readFileSync(real, 'utf8')));
    return planted;
  };
}

const PLANTS = [
  {
    defect: 'step 4 of the journey, the vision conflict, cut out of SKILL.md',
    plant: rewrite((text) => {
      const from = text.search(/^## 4\. /m);
      const to = text.search(/^## 5\. /m);
      return from < 0 || to < from ? text : text.slice(0, from) + text.slice(to);
    }),
    fix: /step 4 \(the vision conflict\) has no section -- put it back as "## 4\. …"/,
  },
  {
    defect: 'the assembler cited as asemble.py',
    plant: rewrite((text) => text.split('python3 assemble.py').join('python3 asemble.py')),
    fix: /`python3 asemble\.py [^`]*` exited 2 against the smoke deck[\s\S]*fix the command in SKILL\.md/,
  },
];

const failures = [];
PLANTS.forEach(({ defect, plant, fix }, i) => {
  failures.push(...proofCase({ ruler, real, defect, plant, fix, green: i === PLANTS.length - 1 }));
});
conclude('check-journey', failures);
