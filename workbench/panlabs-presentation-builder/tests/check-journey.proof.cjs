#!/usr/bin/env node
// The proof of check-journey (#289): a SKILL.md that lost step 4 of the journey, and one that
// cites the assembler under a wrong name, must each turn the ruler red with a message that
// names the repair, and the real SKILL.md must keep it green. The refusal family (#318) plants
// the refusal of a look outside the kit missing from each step that carries it: step 4, step 6,
// the delivery list of step 7 (absent, and out of its place) and step 8. Each plant is written
// to a scratch copy of SKILL.md; the tracked file is never touched, and the commands of every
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

// Cuts from step <n> every line that matches <pattern>.
function withoutInStep(n, pattern) {
  return rewrite((text) => {
    let at = null;
    let fenced = false;
    return text.split('\n').filter((line) => {
      if (/^\s*```/.test(line)) fenced = !fenced;
      else if (!fenced && /^## /.test(line)) at = Number((line.match(/^## (\d+)\./) || [])[1]) || null;
      return at !== n || !pattern.test(line);
    }).join('\n');
  });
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
  {
    defect: 'step 4 never says that a look the request asks for is not a conflict of vision',
    plant: withoutInStep(4, /aparência/i),
    fix: /step 4 \(the vision conflict\) never says that a look the request asks for is not a conflict -- add a line to "## 4\."/,
  },
  {
    defect: 'step 6 lets a request keep a hint from a kit rule',
    plant: withoutInStep(6, /off-accent-hue/),
    fix: /step 6 \(assemble, measure and look\) does not say that a hint from a kit rule[\s\S]*add that line to "### Corrigir e repetir"/,
  },
  {
    defect: 'the delivery list of step 7 has no item for the request that was not met',
    plant: withoutInStep(7, /^\d+\.\s.*pedido não atendido/i),
    fix: /step 7 \(deliver\) has no "Pedido não atendido" item[\s\S]*add it right after the central message/,
  },
  {
    defect: 'the "Pedido não atendido" item stands before the central message',
    plant: rewrite((text) => {
      const refused = text.match(/^3\. Pedido não atendido.*\n/m);
      return refused ? text.replace(refused[0], '').replace(/^2\. A mensagem central/m, refused[0] + '2. A mensagem central') : text;
    }),
    fix: /step 7 \(deliver\) lists "Pedido não atendido" before the central message -- move it right after the central message/,
  },
  {
    defect: 'step 8 lets the critique change the look of the deck',
    plant: withoutInStep(8, /aparência/i),
    fix: /step 8 \(the critique\) never says that the look stays the kit's[\s\S]*add a sentence to "## 8\."/,
  },
];

const failures = [];
PLANTS.forEach(({ defect, plant, fix }, i) => {
  failures.push(...proofCase({ ruler, real, defect, plant, fix, green: i === PLANTS.length - 1 }));
});
conclude('check-journey', failures);
