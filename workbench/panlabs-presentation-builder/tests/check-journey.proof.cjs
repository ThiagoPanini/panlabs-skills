#!/usr/bin/env node
// The proof of check-journey (#289): a SKILL.md that lost step 4 of the journey, and one that
// cites the assembler under a wrong name, must each turn the ruler red with a message that
// names the repair, and the real SKILL.md must keep it green. The refusal family (#318) plants
// the refusal of a look outside the kit missing from each step that carries it: step 4, step 6,
// the delivery list of step 7 (absent, and out of its place) and step 8. The critique family
// (#341) plants the round of a critique missing what the next session resumes from: the work
// note and the photos kept in vN/, the note updated before the source (absent, and after it), the
// facts read again, the old number beside the new, "sem slide" for the gap the cut took, the
// critique in the divergence item, and the version inside the ceiling. The facts family (#342)
// plants the check of facts missing what it reaches: the recorte and the trecho noted with each fact,
// the conta that never fills a lacuna, the file of firmer origin that wins, the class of a researched
// fact, «via» and «conta nossa» on the source line, the slide with a lacuna written as if the block
// were there, the title and fala read against the recorte, the general claim read against the other
// slides, the item of números com ressalva, the divergence of two files, and the two readings of
// NARRATIVE.md § 10 (planted in a scratch NARRATIVE.md beside a copy of SKILL.md). The choices
// family (#343) plants the delivery note missing what the deck decided alone: the item "Escolhas do
// deck" (absent, and before the central message), its four contents (the reading chosen, where the deck
// leaves the request, what it proposes, the side of a critique), its line in the example, the pointer
// from step 4 and from step 8, and the number the primary source itself revised. The size family (#343)
// plants the minutes that never become slides: step 3 without the conversion (and without the cover and
// the closing counting, and without the floor below 8), step 8 without the critique of time, NARRATIVE.md
// § 2 without the rule of the question that is cut, and NARRATIVE.md § 7 with a gap between the deck
// without parts and the deck with them. Each plant is written to a scratch copy of SKILL.md; the tracked
// file is never touched, and the commands of every case run from the real skill folder.
// The look family (#331) plants the self-review looking at every slide at full size again: the composition
// report unnamed, the photo for every slide, the new look of a pass left to the slide that changed, the loop
// that never ends at a clean check, the defect only the eye saw with no place in the note, the critique round
// without the sheet, and the examples read by their sheets first.
// The hints family (#332) plants a hint that is a gate again: the sentence "Indício não abre passe" cut out of step 6, the
// hint left with no line of the delivery note to go to, the hint of a kit rule that waits for the note with the others, the
// hint of a kit rule fixed only when a request asked for it, and the item of step 7 that asks a reason for every hint that was left.
// And, from the review of #332, the reading with no pass of its own (step 6 gives the pass to the failure and the look only) and
// the ready contrast and the long note that stay a line of the note once the reading has confirmed them.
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

// A scratch directory with a copy of the real SKILL.md and a NARRATIVE.md that lost every line matching <pattern>
// from its section 10; the NARRATIVE.md is the planted file, and the ruler reads the SKILL.md beside it.
function narrativeWithout(pattern) {
  return (dir) => {
    const text = fs.readFileSync(path.join(SKILL, 'NARRATIVE.md'), 'utf8');
    const from = text.search(/^## 10\. /m);
    const kept = text.slice(0, from) + text.slice(from).split('\n').filter((line) => !pattern.test(line)).join('\n');
    fs.writeFileSync(path.join(dir, 'SKILL.md'), fs.readFileSync(real, 'utf8'));
    fs.writeFileSync(path.join(dir, 'NARRATIVE.md'), kept);
    return path.join(dir, 'NARRATIVE.md');
  };
}

// A scratch directory with a copy of the real SKILL.md and a NARRATIVE.md whose section <n> went through <change(text)>;
// the NARRATIVE.md is the planted file, and the ruler reads the SKILL.md beside it.
function narrativeSectionChanged(n, change) {
  return (dir) => {
    const text = fs.readFileSync(path.join(SKILL, 'NARRATIVE.md'), 'utf8');
    const from = text.search(new RegExp(`^## ${n}\\. `, 'm'));
    const next = text.slice(from + 1).search(/^## \d+\. /m);
    const to = next < 0 ? text.length : from + 1 + next;
    fs.writeFileSync(path.join(dir, 'SKILL.md'), fs.readFileSync(real, 'utf8'));
    fs.writeFileSync(path.join(dir, 'NARRATIVE.md'), text.slice(0, from) + change(text.slice(from, to)) + text.slice(to));
    return path.join(dir, 'NARRATIVE.md');
  };
}

// The ruler takes a SKILL.md; a NARRATIVE.md under proof stands beside the one it is read with.
const besideSkill = (target) => [path.join(path.dirname(target), 'SKILL.md')];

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
  {
    defect: 'step 1 notes each fact with its origin and never the trecho of the source',
    plant: editInStep(1, (line) => (/^Anote enquanto lê/.test(line) ? line.replace(/trecho/gi, 'resumo') : line)),
    fix: /step 1 does not make each fact carry its recorte and the trecho of the source -- say in "Anote enquanto lê"/,
  },
  {
    defect: 'step 1 has no class of conta, so a conta fills the lacuna the deck declares',
    plant: withoutInStep(1, /^Conta é/),
    fix: /step 1 has no class of conta that never fills a lacuna -- add a paragraph "Conta é …"/,
  },
  {
    defect: 'step 1 never says which of two disagreeing files of the material wins',
    plant: withoutInStep(1, /discordam/),
    fix: /step 1 does not say what wins when two files of the material disagree -- add a paragraph saying the registro de origem mais firme wins/,
  },
  {
    defect: 'step 2 gives the facts it finds no class, so a number read in a newspaper is named as the source',
    plant: editInStep(2, (line) => (/^Cada fato achado/.test(line) ? line.replace(/só no resumo da busca/g, 'só na busca') : line)),
    fix: /step 2 gives the facts it finds no class -- say each fact of the list carries how it was read/,
  },
  {
    defect: 'step 5 gives the source line no «conta nossa»',
    plant: editInStep(5, (line) => (/^- Linha de fonte/.test(line) ? line.replace(/conta nossa/g, 'conta') : line)),
    fix: /step 5 gives the source line no form for a fact read through a veículo or computed by us -- add «via <veículo>» and «conta nossa»/,
  },
  {
    defect: 'step 5 lets the subtitle of a slide with a lacuna announce what is missing',
    plant: editInStep(5, (line) => (/^- Lacuna/.test(line) ? line.replace(/subtítulo/g, 'texto') : line)),
    fix: /step 5 does not say how a slide with a lacuna is written -- add to the "Lacuna" item that title, subtitle and fala are written as if the block were there/,
  },
  {
    defect: 'step 6 reads the facts for their value and never for their recorte',
    plant: editInStep(6, (line) => (/^- Fatos/.test(line) ? line.replace(/recorte/g, 'valor') : line)),
    fix: /step 6 reads the facts for their value and never for their reach -- add to the "Fatos" item that title and fala say no more than the recorte/,
  },
  {
    defect: 'step 6 lets a conta or a hypothesis fill the lacuna in a title or a fala',
    plant: editInStep(6, (line) => (/^- Fatos/.test(line) ? line.replace(/lacuna/gi, 'falta') : line)),
    fix: /step 6 does not check the conta and the lacuna -- add to the "Fatos" item that a conta and a number read via a veículo are read against their class/,
  },
  {
    defect: 'step 6 never reads a general claim of a slide against the other slides',
    plant: editInStep(6, (line) => (/^- Narrativa/.test(line) ? line.replace(/afirmação geral/gi, 'frase') : line)),
    fix: /step 6 does not read a general claim of a slide against the other slides -- add to the "Narrativa" item that every afirmação geral/,
  },
  {
    defect: 'the delivery list of step 7 has no item for the numbers read through a veículo or computed by us',
    plant: withoutInStep(7, /^\d+\.\s.*ressalva/i),
    fix: /step 7 has no item of números com ressalva -- add one to the delivery list, slide by slide/,
  },
  {
    defect: 'the divergence item of step 7 never covers two files of the material that disagree',
    plant: editInStep(7, (line) => (/^\d+\.\s.*diverge/i.test(line) ? line.replace(/discord\w*/gi, 'se contradizem') : line)),
    fix: /the divergence item of step 7 covers the material and the critique, and never two files of the material that disagree/,
  },
  {
    defect: 'NARRATIVE.md § 10 never makes the reading check a general claim against the other slides',
    plant: narrativeWithout(/afirmação geral/i),
    real: path.join(SKILL, 'NARRATIVE.md'),
    args: besideSkill,
    fix: /NARRATIVE\.md § 10 does not make the reading check a general claim against the other slides -- add an item/,
    green: false,
  },
  {
    defect: 'NARRATIVE.md § 10 never makes the reading check the reach of a number',
    plant: narrativeWithout(/recorte/i),
    real: path.join(SKILL, 'NARRATIVE.md'),
    args: besideSkill,
    fix: /NARRATIVE\.md § 10 does not make the reading check the reach of a number -- add an item/,
    green: false,
  },
  {
    defect: 'step 7 lists the numbers with ressalva with no slide, so the author cannot find them in the deck',
    plant: editInStep(7, (line) => (/^\d+\.\s.*ressalva/i.test(line) ? line.replace(/slide/gi, 'lugar') : line)),
    fix: /step 7 has no item of números com ressalva -- add one to the delivery list, slide by slide/,
  },
  {
    defect: 'the delivery list of step 7 has no item for what the deck decided alone',
    plant: withoutInStep(7, /^\d+\.\s.*escolhas do deck/i),
    fix: /step 7 has no "Escolhas do deck" item in the delivery note's list -- add it right after "Pedido não atendido"/,
  },
  {
    defect: 'the "Escolhas do deck" item stands before the central message',
    plant: swapInStep(7, /mensagem central/i, /escolhas do deck/i),
    fix: /step 7 lists "Escolhas do deck" before the central message -- move it right after "Pedido não atendido"/,
  },
  {
    defect: 'the "Escolhas do deck" item never names the reading the deck chose for a vague request',
    plant: editInStep(7, (line) => (/^\d+\.\s.*escolhas do deck/i.test(line) ? line.replace(/leitura/gi, 'opção') : line)),
    fix: /the "Escolhas do deck" item of step 7 never names the reading chosen -- say it carries the reading the deck chose when the request does not say the audience or the purpose/,
  },
  {
    defect: 'the "Escolhas do deck" item never names where the deck leaves the request',
    plant: editInStep(7, (line) => (/^\d+\.\s.*escolhas do deck/i.test(line) ? line.replace(/sai do pedido/gi, 'foge') : line)),
    fix: /the "Escolhas do deck" item of step 7 never names where the deck leaves the request -- say it carries each slide that leaves the request/,
  },
  {
    defect: 'the "Escolhas do deck" item never names what the deck proposes that the request does not bring',
    plant: editInStep(7, (line) => (/^\d+\.\s.*escolhas do deck/i.test(line) ? line.replace(/propõe/gi, 'faz') : line)),
    fix: /the "Escolhas do deck" item of step 7 never names what the deck proposes -- say it carries each slide that proposes what the request does not bring/,
  },
  {
    defect: 'the "Escolhas do deck" item never says which side a critique puts the presenter on',
    plant: editInStep(7, (line) => (/^\d+\.\s.*escolhas do deck/i.test(line) ? line.replace(/lado/gi, 'ponto') : line)),
    fix: /the "Escolhas do deck" item of step 7 never says which side a critique puts the presenter on -- say a critique that makes the deck ask for a decision names the lado/,
  },
  {
    defect: 'the example of the delivery note in step 7 has no "Escolhas do deck" line',
    plant: withoutInStep(7, /^Escolhas do deck:/),
    fix: /the example of the delivery note in step 7 has no "Escolhas do deck:" line -- add it right after the "Pedido não atendido:" line/,
  },
  {
    defect: 'step 4 sends the reading chosen for a vague request to the work note and nowhere else',
    plant: editInStep(4, (line) => line.replace(/Escolhas do deck/g, 'nota')),
    fix: /step 4 sends the choice made for a vague request to the work note only -- say it goes to the "Escolhas do deck" item of step 7 too/,
  },
  {
    defect: 'step 8 never says that a critique that changes the audience or the purpose reaches the "Escolhas do deck" item',
    plant: editInStep(8, (line) => line.replace(/Escolhas do deck/g, 'nota')),
    fix: /step 8 does not send a critique that changes the audience or the purpose to the "Escolhas do deck" item -- say the round names the new reading and the lado/,
  },
  {
    defect: 'the divergence item of step 7 never covers a number the primary source itself revised',
    plant: editInStep(7, (line) => (/^\d+\.\s.*diverge/i.test(line) ? line.replace(/revis\w*/gi, 'mudou') : line)),
    fix: /the divergence item of step 7 never covers a number the primary source itself revised -- add that case, with the old value, the new one and the date/,
  },
  {
    defect: 'step 3 gives no way from the minutes of a request to slides',
    plant: editInStep(3, (line) => (/^O tamanho vem do pedido/.test(line) ? line.replace(/minuto/gi, 'hora') : line)),
    fix: /step 3 does not say how the minutes of a request become slides -- say one slide per minute, the cover and the closing counting/,
  },
  {
    defect: 'step 3 lets the cover and the closing stand outside the count of slides per minute',
    plant: editInStep(3, (line) => (/^O tamanho vem do pedido/.test(line) ? line.replace(/fecho/gi, 'fim') : line)),
    fix: /step 3 does not say how the minutes of a request become slides -- say one slide per minute, the cover and the closing counting/,
  },
  {
    defect: 'step 3 never says how far a request of time can take the deck below 8 slides',
    plant: editInStep(3, (line) => (/^O tamanho vem do pedido/.test(line) ? line.replace(/piso/gi, 'chão') : line)),
    fix: /step 3 does not say how far a request of time can take the deck below 8 slides -- give the floor/,
  },
  {
    defect: 'step 8 never says that a critique of time converts the minutes and cuts by the same rule',
    plant: editInStep(8, (line) => line.replace(/minuto/gi, 'hora')),
    fix: /step 8 does not say what a critique of time does -- add that the minutes convert as in step 3 and the cut follows NARRATIVE\.md § 2/,
  },
  {
    defect: 'NARRATIVE.md § 2 has no rule for the question the time cannot hold',
    plant: narrativeSectionChanged(2, (section) => section.split('\n').filter((line) => !/cort/i.test(line)).join('\n')),
    real: path.join(SKILL, 'NARRATIVE.md'),
    args: besideSkill,
    fix: /NARRATIVE\.md § 2 has no rule for the question the time cannot hold -- add that the questions without which the audience does not approve the message stay, and each cut one goes to the fala/,
    green: false,
  },
  {
    defect: 'NARRATIVE.md § 7 leaves 13 and 14 slides with no rule: no parts up to 12, parts from 15',
    plant: narrativeSectionChanged(7, (section) => section.replace(/Até 14 slides/, 'Até 12 slides')),
    real: path.join(SKILL, 'NARRATIVE.md'),
    args: besideSkill,
    fix: /NARRATIVE\.md § 7 leaves 13 and 14 slides with no rule: the deck without parts ends at 12 and the one with parts starts at 15 -- close the gap/,
  },
  {
    defect: 'step 6 never names the composition report, so the look has nothing in text to read beside the sheet',
    plant: editInStep(6, (line) => line.replace(/relatório de composição/gi, 'resumo')),
    fix: /look: step 6 never names the composition report -- say in "Checar o render" that check\.cjs prints it before the verdict/,
  },
  {
    defect: 'step 6 opens every slide at full size on every pass, as the self-review did before #331',
    plant: editInStep(6, (line) => (/NN\.png/.test(line) ? line.replace(/apont\w*/gi, 'quis') : line)),
    fix: /look: step 6 opens every slide at full size -- make the sheet the look, and the photo `NN\.png` only for the slide a ruler pointed/,
  },
  {
    defect: 'step 6 leaves the new look of a pass to the slide that changed, so the repair that breaks the neighbour passes',
    plant: editInStep(6, (line) => line.replace(/folha inteira/gi, 'folha')),
    fix: /look: step 6 leaves the new look of a pass to the slide that changed -- say in "Corrigir e repetir" that the look of each pass is the whole sheet/,
  },
  {
    defect: 'step 6 never ends the loop at a clean first check, so a clean deck still pays three passes of the eye',
    plant: editInStep(6, (line) => line.replace(/sem reprovação/gi, 'sem nada')),
    fix: /look: step 6 never ends the loop at a clean first check -- say in "Corrigir e repetir" that a first check with no failure, and a sheet/,
  },
  {
    defect: 'the defect only the eye saw has no place in the delivery note of step 7',
    plant: editInStep(7, (line) => line.replace(/[,;] e o defeito que só o olho viu[^.]*/gi, '')),
    fix: /look: the defect only the eye saw, left at the ceiling, has no place -- say in "Corrigir e repetir" that it goes to the delivery note/,
  },
  {
    defect: 'step 8 looks again at the changed slides without the sheet, so the repair that breaks the neighbour passes',
    plant: editInStep(8, (line) => line.replace(/olhe a folha inteira de novo e, em tamanho real,/gi, 'olhe')),
    fix: /look: step 8 does not say what the round looks at -- say in the item that runs the loop of step 6 that it looks at the whole sheet/,
  },
  {
    defect: 'step 5 sends the session to the sheets of the examples before their source, six sheets read for one model',
    plant: editInStep(5, (line) => line.replace(/Escolha o modelo pelo índice, em texto, e abra a fonte dele; só se faltar a aparência, abra a única folha que traz o número escolhido, nunca todas\./, 'Olhe a folha do modelo antes de abrir a fonte dele.')),
    fix: /look: step 5 sends the session to the sheets of the examples before their source -- say it picks the model by the index in text/,
  },
  {
    defect: 'step 6 lets a hint open a pass, as it did before #332, so a deck clean of failures pays a pass for a line of the note',
    plant: editInStep(6, (line) => line.replace(/indício não abre passe/gi, 'indício abre passe')),
    fix: /hints: step 6 lets a hint open a pass -- say in "Corrigir e repetir" that a hint does not open a pass: only a failure or the look opens one/,
  },
  {
    defect: 'step 6 sends the hint that opened no pass nowhere, so the session fixes it or drops it',
    plant: editInStep(6, (line) => (/indício/i.test(line) ? line.replace(/nota de entrega/gi, 'conversa') : line)),
    fix: /hints: step 6 never says where a hint that opened no pass goes -- say in "Corrigir e repetir" that it goes to one line of the delivery note/,
  },
  {
    defect: 'step 6 leaves the hint of a kit rule (a gradient) to the delivery note with the others, so a look outside the kit ships',
    plant: editInStep(6, (line) => (/gradient/.test(line) ? line.replace(/exceção/gi, 'regra') : line)),
    fix: /hints: the hint of a kit rule \(gradient, off-accent-hue\) waits for the delivery note like the others -- say in "Corrigir e repetir" that it is the exception/,
  },
  {
    defect: 'step 6 gives the pass to the failure and the look only, so what the reading finds has no pass and a clean first check goes to the delivery',
    plant: editInStep(6, (line) => line.replace('Só a reprovação, o olhar e a leitura abrem um passe', 'Só a reprovação e o olhar abrem um passe')),
    fix: /hints: step 6 leaves the reading with no pass -- say in "Corrigir e repetir" that the failure, the look and the reading open a pass/,
  },
  {
    defect: 'step 6 never says that the ready contrast and the long note the machine points at are defects once the reading confirms them, so a title with the formula leaves as a line of the note',
    plant: withoutInStep(6, /^- O contraste pronto que a contagem aponta/),
    fix: /hints: the ready contrast and the long note that the machine points at are hints only to the machine -- say in "Corrigir e repetir" that the reading of jargon and narrative confirms them/,
  },
  {
    defect: 'step 6 fixes the hint of a kit rule only when a request asked for it, so the forbidden style the session wrote itself ships',
    plant: editInStep(6, (line) => (/gradient/.test(line) ? line.replace(/`off-kit-style`/g, '`gradient`').replace(/ou sem pedido/gi, '') : line)),
    fix: /hints: every hint of a kit rule opens a pass, asked for or not -- say in "Corrigir e repetir" that gradient, off-accent-hue and off-kit-style are fixed with a request or without one/,
  },
  {
    defect: 'step 7 asks a reason for every hint that was left, so the session fixes it to avoid writing the reason',
    plant: editInStep(7, (line) => (/indício que sobrou/i.test(line) ? line.replace(/uma linha por slide/gi, 'slide a slide').replace(/só quando/gi, 'sempre, com') : line)),
    fix: /hints: step 7 asks a reason for every hint that was left -- say in the item of the hint that was left that it takes one line per slide/,
  },
];

const failures = [];
PLANTS.forEach((one, i) => {
  const { defect, plant, fix } = one;
  failures.push(...proofCase({ ruler, real: one.real || real, defect, plant, fix, args: one.args, green: one.green === undefined ? i === PLANTS.length - 1 : one.green }));
});
conclude('check-journey', failures);
