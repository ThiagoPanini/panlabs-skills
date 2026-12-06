#!/usr/bin/env node
// The proof of check-journey (#289): a SKILL.md that lost step 4 of the journey, and one that
// cites the assembler under a wrong name, must each turn the ruler red with a message that
// names the repair, and the real SKILL.md must keep it green. The refusal family (#318) plants
// the refusal of a look outside the kit missing from each step that carries it: step 4, step 6,
// the delivery list of step 7 (absent, and out of its place) and step 8. The critique family
// (#341) plants the round of a critique missing what the next session resumes from: the work
// note and the photos kept in vN/, the note updated before the source (absent, and after it), the
// facts read again, the old number beside the new, "sem slide" for the gap the cut took, the
// critique in the divergence item, and the version inside the ceiling. Each plant is written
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

// Rewrites each line of step <n> through <change(line)>; a line it returns unchanged stays.
function editInStep(n, change) {
  return rewrite((text) => {
    let at = null;
    let fenced = false;
    return text.split('\n').map((line) => {
      if (/^\s*```/.test(line)) fenced = !fenced;
      else if (!fenced && /^## /.test(line)) at = Number((line.match(/^## (\d+)\./) || [])[1]) || null;
      return at === n ? change(line) : line;
    }).join('\n');
  });
}

// Swaps, inside step <n>, the first numbered item that matches <first> with the first that matches <second>.
function swapInStep(n, first, second) {
  return rewrite((text) => {
    const lines = text.split('\n');
    let at = null;
    const found = { first: -1, second: -1 };
    lines.forEach((line, i) => {
      if (/^## /.test(line)) at = Number((line.match(/^## (\d+)\./) || [])[1]) || null;
      if (at !== n || !/^\d+\.\s/.test(line)) return;
      if (found.first < 0 && first.test(line)) found.first = i;
      else if (found.second < 0 && second.test(line)) found.second = i;
    });
    if (found.first < 0 || found.second < 0) return text;
    [lines[found.first], lines[found.second]] = [lines[found.second].replace(/^\d+/, lines[found.first].match(/^\d+/)[0]),
      lines[found.first].replace(/^\d+/, lines[found.second].match(/^\d+/)[0])];
    return lines.join('\n');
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
  {
    defect: 'step 8 saves only the source and the deck in v1/, and the round rewrites the work note over the old one',
    plant: editInStep(8, (line) => (/v1\//.test(line) ? line.replace(/`work-note\.md`/g, 'o resto').replace(/`photos\/?`/g, 'o resto') : line)),
    fix: /step 8 does not keep the work note and the photos beside the source in vN\/ -- name `work-note\.md` and `photos\/`/,
  },
  {
    defect: 'step 8 never updates the work note, so the critique that changes the audience leaves the note of the first round',
    plant: withoutInStep(8, /^\d+\.\s.*nota de trabalho/i),
    fix: /step 8 does not update the work note before the source -- add an item before "Edite a fonte"/,
  },
  {
    defect: 'step 8 updates the work note only after the source is edited',
    plant: swapInStep(8, /nota de trabalho/i, /edite a fonte/i),
    fix: /step 8 does not update the work note before the source -- add an item before "Edite a fonte"/,
  },
  {
    defect: 'step 8 never reads the facts of a rewritten fala against the list of facts',
    plant: editInStep(8, (line) => line.replace(/lista de fatos/gi, 'lista')),
    fix: /step 8 does not read the facts again after the edit -- say in the item that looks again[\s\S]*lista de fatos/,
  },
  {
    defect: 'step 8 gives the reordered slide its new number and nothing beside it',
    plant: editInStep(8, (line) => line.replace(/\d+,\s*antes\s+\d+/g, 'o número novo')),
    fix: /step 8 gives no form to a round that changes the order -- say in the closing that the new number comes with the old one beside it/,
  },
  {
    defect: 'the delivery list of step 7 has no form for the gap whose slide the cut took',
    plant: editInStep(7, (line) => line.replace(/sem slide/gi, 'sem lugar')),
    fix: /a gap whose slide the cut took has no place -- say in step 8 that the cut does not erase it, and add «sem slide»/,
  },
  {
    defect: 'the divergence item of step 7 covers the material and never the critique',
    plant: editInStep(7, (line) => (/^\d+\.\s.*diverge/i.test(line) ? line.replace(/crítica/gi, 'nota') : line)),
    fix: /step 8 does not say what wins when the critique states a fact the research denies -- add that the fact passes through the research of step 2/,
  },
  {
    defect: 'step 8 lets the ceiling of steps beat the explicit request of the critique, with no version offered inside it',
    plant: editInStep(8, (line) => line.replace(/dentro do teto/gi, 'no limite')),
    fix: /step 8 does not say what wins when the critique asks for more than a ceiling -- add that the explicit request wins/,
  },
];

const failures = [];
PLANTS.forEach(({ defect, plant, fix }, i) => {
  failures.push(...proofCase({ ruler, real, defect, plant, fix, green: i === PLANTS.length - 1 }));
});
conclude('check-journey', failures);
