#!/usr/bin/env node
// check-journey -- layer 9 of panlabs-presentation-builder's suite (#289): SKILL.md read the
// way the session that follows it reads it, from the brief to the delivery note. IT OPENS A BROWSER:
// the commands it runs include the render check (`check.cjs`), so it renders -- run it through
// `scripts/render-queue.sh`, alone, never beside another render. Nine families:
//
//   steps     the journey's eight steps stand as numbered sections, "## 1." to "## 8.", in
//             the order the spec gives them (#271 § A jornada): read, research, the central
//             message, the vision conflict, compose, assemble-measure-look, deliver, and the
//             critique. Each step is found by a key word of its heading; a step cut out,
//             renumbered or moved out of order goes red.
//   commands  every command SKILL.md cites -- each line of a code fence that is not data
//             (html, json, text ...), and every inline `python3 ...` or `node ...` of the
//             prose -- runs as written, in the order the file gives them, from the skill
//             folder, against a scratch copy of the smoke deck, and exits 0. The placeholders
//             stand for that copy: <pasta> is the deck folder, <saída> a fresh output folder,
//             <arquivo> a subtitle file of the material corpus. A wrong script name, a flag
//             the script refuses, a command cited before the one that makes its input, or a
//             placeholder this check cannot stand in for goes red.
//   refusal   a look the kit does not carry (a green, a gradient, a serif) is refused, and the
//             refusal has a place (#318): step 4 says a requested look is not a conflict of
//             vision, step 6 says a hint from a kit rule is fixed and never kept by request,
//             step 7's delivery list has the fixed item "Pedido não atendido" after the
//             central message, and step 8 says the critique cannot change the look either and
//             that the round says so in that item. Each is found by its key word, never by
//             its wording: the sentence stays the author's.
//
//   critique  the round of a critique keeps what the next session resumes from (#341): step 8 keeps
//             the work note and the photos in vN/ beside the source, updates the note before it
//             edits the source, reads the facts again after the edit, gives the new number with the
//             old one beside it when the order changes, and says where a gap goes when the cut
//             takes its slide ("sem slide"); a fact the critique states passes through the
//             research (step 7's divergence item names the critique too), and a ceiling a request
//             explicitly passes is offered back inside the ceiling. Each is found by its key
//             word, never by its wording.
//
//   facts     the check of facts reaches what a number says, where it was read and what it fills (#342):
//             step 1 notes each fact with its recorte and the trecho of the source, marks a conta as
//             conta (never filling the lacuna the deck declares) and says which of two disagreeing
//             files wins; step 2 gives each fact a class (na página, via um veículo, só no resumo da
//             busca, conta nossa); step 5 gives the source line «via» and «conta nossa» and writes a
//             slide with a lacuna as if the block were there; step 6 reads title and fala against the
//             recorte and a general claim against the other slides; step 7 has the item of números com
//             ressalva and the divergence of two files; NARRATIVE.md § 10 carries both readings. Each is
//             found by its key word, never by its wording.
//
//   choices   the delivery note says what the deck decided alone (#343): step 7 has the item "Escolhas do
//             deck" after the central message, carrying the reading chosen for a vague request, each slide
//             that leaves the request, each slide that proposes what the request does not bring, and the side a
//             critique puts the presenter on; the example of the note carries its line; step 4 sends the
//             choice there and not only to the work note; step 8 sends a critique that changes the audience or
//             the purpose there; the divergence item covers a number the primary source itself revised.
//
//   size      minutes become slides (#343): step 3 gives one slide per minute, the cover and the closing
//             counting, and a floor below 8; step 8 converts and cuts a critique of time by the same rule;
//             NARRATIVE.md § 2 says which question stays when the time cannot hold the chain and where the
//             cut one goes (the fala); NARRATIVE.md § 7 leaves no number of slides between the deck without
//             parts and the deck with them. Each is found by a key word, never by its wording; the last is
//             read from the two numbers the section states.
//
//   look      the look of the self-review is the contact sheet and the text report, never the photo of
//             every slide at full size (#331): step 6 names the composition report, keeps the
//             full-size photo (`NN.png`) for the slide a ruler pointed or the sheet raised, says the
//             new look of each pass is the whole sheet, says a clean first check and sheet end the
//             loop with no pass, and sends the defect only the eye saw, left at the ceiling, to the
//             delivery note (step 7's item of the hint that was left); step 8 looks at the whole sheet
//             and, at full size, the slide that changed; step 5 sends the session to the examples by
//             the text index, never to the sheets first. Each is found by its key word, never
//             by its wording.
//
//   hints     a hint is a line of the delivery note, never a gate (#332): step 6 says a hint does not open a
//             pass (only a failure or the look does), says it is corrected only inside a pass already open and
//             that otherwise it goes to one line of the delivery note, and keeps the hint of a kit rule
//             (gradient, off-accent-hue, off-kit-style) as the exception that is fixed with no pass of its own, asked
//             for or not (07/12/2026); step 7's item of
//             the hint that was left takes one line per slide, with the reason only when the hint was judged
//             and kept on purpose; and (review of #332) the reading of facts, narrative and jargon opens a pass
//             as the failure and the look do, and the ready contrast and the long note the machine points at are
//             defects once the reading confirms them. Each is found by its key word, never by its wording.
//
//   node check-journey.cjs [<SKILL.md>]
//
// With no argument it reads the skill's SKILL.md (and the NARRATIVE.md beside it). The commands always run from the real skill
// folder: a planted copy of SKILL.md changes the text, never the scripts.
//
// WHAT IT DELIBERATELY DOES NOT MEASURE: the wording of a step beyond the key words of the
// refusal, critique and facts families (reword any other paragraph and it stays green), the ceilings and the other
// parts of the delivery note (read, not matched), what a command prints, and the paths SKILL.md cites -- the structure gate's references family
// (scripts/check-skills.sh) owns those. It opens a browser through check.cjs, so it stands on
// the render check of layers 1 and 2.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');
const WORKBENCH = path.resolve(__dirname, '..');
const SMOKE = path.join(WORKBENCH, 'decks', 'smoke', 'source.html');
const MATERIAL = path.join(WORKBENCH, 'material', 'reuniao.vtt');

// [what the message calls the step, the key word its heading carries]
const STEPS = [
  ['read', /^ler\b/i],
  ['research', /^pesquisar\b/i],
  ['the central message', /mensagem central/i],
  ['the vision conflict', /conflito/i],
  ['compose', /^compor\b/i],
  ['assemble, measure and look', /^montar\b/i],
  ['deliver', /^entregar\b/i],
  ['the critique', /crítica/i],
];

// Fence languages that show data, not a command; any other language, or none, is a command.
const DATA_FENCE = new Set(['json', 'yaml', 'yml', 'xml', 'toml', 'csv', 'ini', 'html', 'markdown',
  'md', 'css', 'svg', 'text', 'txt', 'js', 'javascript']);
const COMMAND = /^(python3?|node|bash|sh|\.\/)\s/;
const PLACES = ['pasta', 'saída', 'arquivo'];

function fail(lines) {
  for (const line of lines) console.log(line);
  console.log('check-journey: RED');
  process.exit(1);
}

// One pass over the file, in its order: the numbered headings and the inline commands of the
// prose, and the command lines of every fence that is not data.
function read(text) {
  const headings = [];
  const commands = [];
  let fence = null;
  for (const line of text.split('\n')) {
    const f = line.match(/^\s*```\s*([\w-]*)/);
    if (f) {
      fence = fence === null ? f[1].toLowerCase() : null;
      continue;
    }
    if (fence !== null) {
      if (DATA_FENCE.has(fence)) continue;
      const command = line.replace(/(^|\s)#.*$/, '').trim();
      if (command) commands.push(command);
      continue;
    }
    const h = line.match(/^## (\d+)\.\s+(.+?)\s*$/);
    if (h) headings.push({ n: Number(h[1]), text: h[2] });
    for (const m of line.matchAll(/`([^`\n]+)`/g)) if (COMMAND.test(m[1])) commands.push(m[1].trim());
  }
  return { headings, commands: [...new Set(commands)] };
}

function judgeSteps(headings) {
  const out = [];
  let last = -1;
  STEPS.forEach(([label, key], i) => {
    const n = i + 1;
    const at = headings.findIndex((h) => key.test(h.text));
    if (at < 0) {
      const where = n === 1 ? 'as the first step' : n === STEPS.length ? `after step ${n - 1}` : `between step ${n - 1} and step ${n + 1}`;
      out.push(`steps: step ${n} (${label}) has no section -- put it back as "## ${n}. …", ${where}`);
      return;
    }
    const h = headings[at];
    if (h.n !== n) out.push(`steps: step ${n} (${label}) is numbered "## ${h.n}. ${h.text}" -- number it ${n}`);
    if (at < last) out.push(`steps: step ${n} (${label}) stands before an earlier step -- keep the eight in order`);
    last = Math.max(last, at);
  });
  return out;
}

// The body of each numbered section, keyed by its number: the lines between "## N. …" and the
// next "## " heading, fences included.
function sections(text) {
  const bodies = new Map();
  let at = null;
  let fenced = false;
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) fenced = !fenced;
    else if (!fenced && /^## /.test(line)) {
      const h = line.match(/^## (\d+)\./);
      at = h ? Number(h[1]) : null;
      if (at !== null) bodies.set(at, []);
      continue;
    }
    if (at !== null) bodies.get(at).push(line);
  }
  return bodies;
}

// A look the kit does not carry is refused, and the refusal has a place (#318).
function judgeRefusal(bodies) {
  const body = (n) => (bodies.get(n) || []).join('\n');
  const out = [];
  if (!/aparência/i.test(body(4))) {
    out.push('refusal: step 4 (the vision conflict) never says that a look the request asks for is not a conflict -- ' +
      'add a line to "## 4." saying the look is the kit\'s, the deck leaves in the kit, and the refusal goes to the work note');
  }
  if (!/gradient/.test(body(6)) || !/off-accent-hue/.test(body(6))) {
    out.push('refusal: step 6 (assemble, measure and look) does not say that a hint from a kit rule (gradient, off-accent-hue) ' +
      'is fixed and never kept because the request asked for it -- add that line to "### Corrigir e repetir"');
  }
  const items = (bodies.get(7) || []).filter((line) => /^\d+\.\s/.test(line));
  const refused = items.findIndex((line) => /pedido não atendido/i.test(line));
  const central = items.findIndex((line) => /mensagem central/i.test(line));
  if (refused < 0) {
    out.push('refusal: step 7 (deliver) has no "Pedido não atendido" item in the delivery note\'s list -- ' +
      'add it right after the central message, as "Pedido não atendido: <o quê>, porque <regra>"');
  } else if (central >= 0 && refused < central) {
    out.push('refusal: step 7 (deliver) lists "Pedido não atendido" before the central message -- move it right after the central message');
  }
  if (!/aparência/i.test(body(8)) || !/pedido não atendido/i.test(body(8))) {
    out.push('refusal: step 8 (the critique) never says that the look stays the kit\'s when the critique asks for another -- ' +
      'add a sentence to "## 8." saying that request is not met, the deck does not change, and the round says so in the "Pedido não atendido" item');
  }
  return out;
}

// The round of a critique keeps what the next session resumes from (#341). Step 8's numbered
// items are the round's order: keep the version, update the note, edit the source, read, close.
function judgeCritique(bodies) {
  const body = (n) => (bodies.get(n) || []).join('\n');
  const items = (bodies.get(8) || []).filter((line) => /^\d+\.\s/.test(line));
  const out = [];
  const kept = items.find((line) => /v1\//.test(line) || /guarde/i.test(line)) || '';
  if (!/work-note\.md/.test(kept) || !/photos/.test(kept)) {
    out.push('critique: step 8 does not keep the work note and the photos beside the source in vN/ -- ' +
      'name `work-note.md` and `photos/` in the item that saves the previous version, next to `source.html` and `deck.html`');
  }
  const updated = items.findIndex((line) => /nota de trabalho/i.test(line));
  const edited = items.findIndex((line) => /edit[ea] a fonte/i.test(line));
  if (updated < 0 || (edited >= 0 && updated > edited)) {
    out.push('critique: step 8 does not update the work note before the source -- add an item before "Edite a fonte" that puts ' +
      'the audience, the chain of questions and the fact the critique brings (who asked, and the date) in the nota de trabalho');
  }
  if (!/lista de fatos/i.test(body(8))) {
    out.push('critique: step 8 does not read the facts again after the edit -- say in the item that looks again that each slide and ' +
      'each fala that changed is read against the lista de fatos, and that the closing says the reading ran');
  }
  if (!/\d+,\s*antes\s+\d+/.test(body(8))) {
    out.push('critique: step 8 gives no form to a round that changes the order -- say in the closing that the new number comes with ' +
      'the old one beside it, as «02, antes 08»');
  }
  const gapItem = (bodies.get(7) || []).find((line) => /^\d+\.\s.*lacuna/i.test(line)) || '';
  if (!/sem slide/i.test(gapItem) || !/sem slide/i.test(body(8))) {
    out.push('critique: a gap whose slide the cut took has no place -- say in step 8 that the cut does not erase it, and add «sem slide» ' +
      'to the delivery list\'s item of gaps in step 7');
  }
  const diverges = (bodies.get(7) || []).find((line) => /^\d+\.\s.*diverge/i.test(line)) || '';
  if (!/pesquisa/i.test(body(8)) || !/crítica/i.test(diverges)) {
    out.push('critique: step 8 does not say what wins when the critique states a fact the research denies -- add that the fact passes ' +
      'through the research of step 2, the slide keeps what was read, and the divergence goes in step 7\'s item "Diverge do material ou da crítica"');
  }
  if (!/dentro do teto/i.test(body(8))) {
    out.push('critique: step 8 does not say what wins when the critique asks for more than a ceiling -- add that the explicit request wins, ' +
      'the hint stays with its reason in the round\'s note, and the version inside the ceiling is offered');
  }
  return out;
}

// The check of facts reaches what the number says, where it was read and what it fills (#342).
// Each rule is found by a key word in the step that carries it, never by its wording.
function judgeFacts(bodies, narrative) {
  const lines = (n) => bodies.get(n) || [];
  const body = (n) => lines(n).join('\n');
  const find = (n, pattern) => lines(n).find((line) => pattern.test(line)) || '';
  const out = [];
  const note = find(1, /^Anote enquanto lê/);
  if (!/recorte/i.test(note) || !/trecho/i.test(note)) {
    out.push('facts: step 1 does not make each fact carry its recorte and the trecho of the source -- say in "Anote enquanto lê" that every ' +
      'fact is noted with the recorte of its measure (whom it counts, what, where, when, under what condition) and the trecho of the source, in its language, beside the paraphrase');
  }
  const account = find(1, /^Conta\b/);
  if (!/fórmula/i.test(account) || !/lacuna/i.test(account)) {
    out.push('facts: step 1 has no class of conta that never fills a lacuna -- add a paragraph "Conta é …" saying a conta goes in the list ' +
      'marked as conta, with its fórmula and entries, and never fills the lacuna the deck declares, in title, subtitle or fala');
  }
  const discord = find(1, /discord/i);
  if (!/mais firme/i.test(discord) || !/nota de entrega/i.test(discord)) {
    out.push('facts: step 1 does not say what wins when two files of the material disagree -- add a paragraph saying the registro de origem ' +
      'mais firme wins, the work note keeps both values, the slide that touches it shows the value used, and the divergence goes to the nota de entrega');
  }
  const found = find(2, /^Cada fato achado/);
  if (!/classe/i.test(found) || !/\bvia\b/i.test(found) || !/resumo da busca/i.test(found) || !/conta nossa/i.test(found)) {
    out.push('facts: step 2 gives the facts it finds no class -- say each fact of the list carries how it was read: na página da fonte, ' +
      'via um veículo, só no resumo da busca, or conta nossa, and that the class follows it to the source line and the delivery note');
  }
  const source = find(5, /^- Linha de fonte/);
  if (!/\bvia\b/i.test(source) || !/conta nossa/i.test(source)) {
    out.push('facts: step 5 gives the source line no form for a fact read through a veículo or computed by us -- add «via <veículo>» and «conta nossa» to the "Linha de fonte" item');
  }
  const gap = find(5, /^- Lacuna/);
  if (!/subtítulo/i.test(gap) || !/\bfala\b/i.test(gap) || !/nota de entrega/i.test(gap)) {
    out.push('facts: step 5 does not say how a slide with a lacuna is written -- add to the "Lacuna" item that title, subtitle and fala are written as if ' +
      'the block were there, and that the warning of what is missing goes only under the label and in the nota de entrega');
  }
  const facts = find(6, /^- Fatos/);
  if (!/recorte/i.test(facts) || !/trecho/i.test(facts)) {
    out.push('facts: step 6 reads the facts for their value and never for their reach -- add to the "Fatos" item that title and fala say no more ' +
      'than the recorte of the number, and that the paraphrase is read against the trecho of the source');
  }
  if (!/conta/i.test(facts) || !/lacuna/i.test(facts)) {
    out.push('facts: step 6 does not check the conta and the lacuna -- add to the "Fatos" item that a conta and a number read via a veículo are ' +
      'read against their class, and that no title, subtitle or fala gives the lacuna the deck declares a number');
  }
  if (!/afirmação geral/i.test(find(6, /^- Narrativa/))) {
    out.push('facts: step 6 does not read a general claim of a slide against the other slides -- add to the "Narrativa" item that every afirmação geral ' +
      'of a slide (em cada etapa, sempre, ninguém) agrees with what the others show');
  }
  const items = lines(7).filter((line) => /^\d+\.\s/.test(line));
  const reserve = items.find((line) => /ressalva/i.test(line)) || '';
  if (!/\bvia\b/i.test(reserve) || !/conta/i.test(reserve) || !/slide/i.test(reserve)) {
    out.push('facts: step 7 has no item of números com ressalva -- add one to the delivery list, slide by slide: the numbers read via a veículo or ' +
      'only in the search summary, and the contas nossas with their fórmula');
  }
  const diverges = items.find((line) => /diverge/i.test(line)) || '';
  if (!/discord/i.test(diverges) || !/mostra/i.test(diverges)) {
    out.push('facts: the divergence item of step 7 covers the material and the critique, and never two files of the material that disagree -- ' +
      'add that case, with the value the deck used and the slide that shows it');
  }
  if (!/afirmação geral/i.test(narrative)) {
    out.push('facts: NARRATIVE.md § 10 does not make the reading check a general claim against the other slides -- ' +
      'add an item saying every afirmação geral of a slide (em cada etapa, sempre, ninguém) agrees with what the others show');
  }
  if (!/recorte/i.test(narrative)) {
    out.push('facts: NARRATIVE.md § 10 does not make the reading check the reach of a number -- ' +
      'add an item saying title and fala say no more than the recorte of the number the body shows');
  }
  return out;
}

// What the deck decided alone reaches the delivery note (#343). The item has a place, a content and a
// line in the example; step 4 and step 8 send the choice there. Each rule is found by a key word.
function judgeChoices(bodies) {
  const lines = (n) => bodies.get(n) || [];
  const body = (n) => lines(n).join('\n');
  const items = lines(7).filter((line) => /^\d+\.\s/.test(line));
  const chosen = items.findIndex((line) => /escolhas do deck/i.test(line));
  const central = items.findIndex((line) => /mensagem central/i.test(line));
  const out = [];
  if (chosen < 0) {
    out.push('choices: step 7 has no "Escolhas do deck" item in the delivery note\'s list -- add it right after "Pedido não atendido", in one line: ' +
      'the reading chosen, each slide that leaves the request, each slide that proposes what the request does not bring, and the lado of a critique');
  } else {
    const item = items[chosen];
    if (central >= 0 && chosen < central) out.push('choices: step 7 lists "Escolhas do deck" before the central message -- move it right after "Pedido não atendido"');
    if (!/leitura/i.test(item)) {
      out.push('choices: the "Escolhas do deck" item of step 7 never names the reading chosen -- say it carries the reading the deck chose when the request does not say the audience or the purpose');
    }
    if (!/sai do pedido/i.test(item)) {
      out.push('choices: the "Escolhas do deck" item of step 7 never names where the deck leaves the request -- say it carries each slide that leaves the request, with the reason');
    }
    if (!/propõe/i.test(item)) {
      out.push('choices: the "Escolhas do deck" item of step 7 never names what the deck proposes -- say it carries each slide that proposes what the request does not bring');
    }
    if (!/lado/i.test(item)) {
      out.push('choices: the "Escolhas do deck" item of step 7 never says which side a critique puts the presenter on -- say a critique that makes the deck ask for a decision names the lado');
    }
  }
  if (!/^Escolhas do deck:/m.test(body(7))) {
    out.push('choices: the example of the delivery note in step 7 has no "Escolhas do deck:" line -- add it right after the "Pedido não atendido:" line');
  }
  if (!/escolhas do deck/i.test(body(4))) {
    out.push('choices: step 4 sends the choice made for a vague request to the work note only -- say it goes to the "Escolhas do deck" item of step 7 too');
  }
  if (!/escolhas do deck/i.test(body(8))) {
    out.push('choices: step 8 does not send a critique that changes the audience or the purpose to the "Escolhas do deck" item -- say the round names the new reading and the lado');
  }
  const diverges = items.find((line) => /diverge/i.test(line)) || '';
  if (!/revis/i.test(diverges)) {
    out.push('choices: the divergence item of step 7 never covers a number the primary source itself revised -- add that case, with the old value, the new one and the date');
  }
  return out;
}

// Minutes become slides (#343). The rule has to be where the session reads the size, where a critique of
// time reads it again, and in the doctrine that says which question stays when the time cannot hold them all.
function judgeSize(bodies, chain, parts) {
  const lines = (n) => bodies.get(n) || [];
  const size = lines(3).find((line) => /^O tamanho vem do pedido/.test(line)) || '';
  const out = [];
  if (!/minuto/i.test(size) || !/capa/i.test(size) || !/fecho/i.test(size)) {
    out.push('size: step 3 does not say how the minutes of a request become slides -- say one slide per minute, the cover and the closing counting');
  }
  if (!/abaixo de 8/i.test(size) || !/piso/i.test(size)) {
    out.push('size: step 3 does not say how far a request of time can take the deck below 8 slides -- give the floor (the cover, one argument and the closing)');
  }
  if (!/minuto/i.test(lines(8).join('\n')) || !/§ 2/.test(lines(8).join('\n'))) {
    out.push('size: step 8 does not say what a critique of time does -- add that the minutes convert as in step 3 and the cut follows NARRATIVE.md § 2');
  }
  if (!/cort/i.test(chain) || !/fala/i.test(chain)) {
    out.push('size: NARRATIVE.md § 2 has no rule for the question the time cannot hold -- add that the questions without which the audience does not approve ' +
      'the message stay, and each cut one goes to the fala of the neighbouring slide');
  }
  const upTo = Number((parts.match(/Até (\d+) slides/) || [])[1]);
  const from = Number((parts.match(/A partir de (\d+) slides/) || [])[1]);
  if (!upTo || !from) {
    out.push('size: NARRATIVE.md § 7 no longer says up to how many slides the deck has no parts and from how many it has -- keep "Até N slides" and "A partir de M slides"');
  } else if (upTo >= from) {
    out.push(`size: NARRATIVE.md § 7 gives ${from} slides both no parts and parts -- the deck without parts ends before the one with parts starts`);
  } else if (from - upTo > 1) {
    const left = Array.from({ length: from - upTo - 1 }, (_, i) => upTo + 1 + i).join(' and ');
    out.push(`size: NARRATIVE.md § 7 leaves ${left} slides with no rule: the deck without parts ends at ${upTo} and the one with parts starts at ${from} -- close the gap`);
  }
  return out;
}

// The look of the self-review is the sheet and the text report, and the photo is for what points (#331).
// Each rule is found by a key word in the step that carries it, never by its wording.
function judgeLook(bodies) {
  const lines = (n) => bodies.get(n) || [];
  const body = (n) => lines(n).join('\n');
  const out = [];
  if (!/relatório de composição/i.test(body(6)) || !/\.composition\b/.test(body(6))) {
    out.push('look: step 6 never names the composition report -- say in "Checar o render" that check.cjs prints it before the verdict and writes it ' +
      'to `slides[].composition`, and in "Olhar" that the look reads it beside the sheet');
  }
  const photo = lines(6).find((line) => /NN\.png/.test(line)) || '';
  if (!/(^|[^\p{L}])só([^\p{L}]|$)/iu.test(photo) || !/apont/i.test(photo) || !/folha/i.test(photo)) {
    out.push('look: step 6 opens every slide at full size -- make the sheet the look, and the photo `NN.png` only for the slide a ruler pointed ' +
      'or the sheet or the report left in doubt, in the paragraph of "Olhar"');
  }
  if (!lines(6).some((line) => /^- /.test(line) && /folha inteira/i.test(line))) {
    out.push('look: step 6 leaves the new look of a pass to the slide that changed -- say in "Corrigir e repetir" that the look of each pass is the ' +
      'whole sheet, because the repair of one slide breaks the neighbour');
  }
  if (!lines(6).some((line) => /^- /.test(line) && /sem reprovação/i.test(line) && /acaba/i.test(line) && /sem passe/i.test(line))) {
    out.push('look: step 6 never ends the loop at a clean first check -- say in "Corrigir e repetir" that a first check with no failure, ' +
      'and a sheet and a report that raise nothing, end the loop with no pass');
  }
  const kept = lines(6).find((line) => /^- /.test(line) && /Reprovação se corrige/.test(line)) || '';
  const left = lines(7).find((line) => /^\d+\.\s.*indício que sobrou/i.test(line)) || '';
  if (!/olho/i.test(kept) || !/olho/i.test(left)) {
    out.push('look: the defect only the eye saw, left at the ceiling, has no place -- say in "Corrigir e repetir" that it goes to the delivery note, ' +
      'and add it to the item of step 7 that lists the hint that was left');
  }
  if (!lines(8).some((line) => /^\d+\.\s/.test(line) && /passo 6/i.test(line) && /folha/i.test(line) && /tamanho real/i.test(line))) {
    out.push('look: step 8 does not say what the round looks at -- say in the item that runs the loop of step 6 that it looks at the whole sheet ' +
      'and, at full size, each slide that changed');
  }
  const examples = lines(5).find((line) => /kit\/examples\/INDEX\.md/.test(line)) || '';
  if (/olhe a folha/i.test(examples) || !/índice/i.test(examples) || !/folha/i.test(examples)) {
    out.push('look: step 5 sends the session to the sheets of the examples before their source -- say it picks the model by the index in text ' +
      'and opens its source, and opens at most the one sheet that holds the chosen number');
  }
  return out;
}

// A hint is a line of the delivery note, never a gate (#332). Each rule is found by a key word in the step that
// carries it, never by its wording.
function judgeHints(bodies) {
  const lines = (n) => bodies.get(n) || [];
  const bullets = lines(6).filter((line) => /^- /.test(line));
  const out = [];
  if (!bullets.some((line) => /indício não abre (um )?passe/i.test(line))) {
    out.push('hints: step 6 lets a hint open a pass -- say in "Corrigir e repetir" that a hint does not open a pass: only a failure or the look ' +
      'opens one, and the hint is corrected only inside a pass already open');
  }
  if (!bullets.some((line) => /indício/i.test(line) && /(^|[^\p{L}])linha([^\p{L}]|$)/iu.test(line) && /nota de entrega/i.test(line))) {
    out.push('hints: step 6 never says where a hint that opened no pass goes -- say in "Corrigir e repetir" that it goes to one line of the delivery note');
  }
  const kit = bullets.find((line) => /gradient/.test(line)) || '';
  if (!/exceção/i.test(kit) || !/passe/i.test(kit)) {
    out.push('hints: the hint of a kit rule (gradient, off-accent-hue) waits for the delivery note like the others -- say in "Corrigir e repetir" ' +
      'that it is the exception to "indício não abre passe": it is fixed even when no failure and no look opened a pass');
  }
  // The reading opens a pass like the failure and the look do (review of #332): «Só a reprovação e o olhar abrem um
  // passe» left the reading of facts, narrative and jargon with no pass to correct what it finds, and sent a clean
  // first check straight to the delivery with a ready contrast or a long note as a line of the delivery note.
  const subject = ((bullets.find((line) => /abrem um passe/i.test(line)) || '').match(/^-\s*([^:]*abrem um passe)/i) || [])[1] || '';
  if (!/leitura/i.test(subject)) {
    out.push('hints: step 6 leaves the reading with no pass -- say in "Corrigir e repetir" that the failure, the look and the reading open a pass: ' +
      'what the reading of facts, narrative and jargon finds is a defect to fix, and a first check with no failure sends the deck to the reading, not straight to the delivery');
  }
  const machine = bullets.find((line) => /contraste pronto|ready-contrast/i.test(line)) || '';
  if (!/leitura/i.test(machine) || !/defeito/i.test(machine)) {
    out.push('hints: the ready contrast and the long note that the machine points at are hints only to the machine -- say in "Corrigir e repetir" that ' +
      'the reading of jargon and narrative confirms them, and that what it confirms is a defect that opens a pass, not only a line of the delivery note');
  }
  // The owner's decision of 07/12/2026: every hint of a kit rule opens a pass, asked for or not, the style
  // the session wrote itself included (off-kit-style).
  if (!/off-kit-style/.test(kit) || !/sem pedido/i.test(kit)) {
    out.push('hints: every hint of a kit rule opens a pass, asked for or not -- say in "Corrigir e repetir" that gradient, off-accent-hue and off-kit-style are ' +
      'fixed with a request or without one, the style the session wrote itself included');
  }
  const left = lines(7).find((line) => /^\d+\.\s.*indício que sobrou/i.test(line)) || '';
  if (!/(^|[^\p{L}])linha([^\p{L}]|$)/iu.test(left) || !/só quando/i.test(left)) {
    out.push('hints: step 7 asks a reason for every hint that was left -- say in the item of the hint that was left that it takes one line per slide, ' +
      'with the measure and, only when the hint was judged and kept on purpose, the reason');
  }
  return out;
}

const quote = (p) => `'${p.replace(/'/g, `'\\''`)}'`;

function judgeCommands(commands) {
  const base = process.env.OUTPUT_DIR || os.tmpdir();
  const root = fs.mkdtempSync(path.join(base, 'check-journey-'));
  const deck = path.join(root, 'deck');
  fs.mkdirSync(deck);
  fs.copyFileSync(SMOKE, path.join(deck, 'source.html'));
  let outputs = 0;
  const fresh = () => {
    const dir = path.join(root, `out-${++outputs}`);
    fs.mkdirSync(dir);
    return dir;
  };
  const out = [];
  if (!commands.length) out.push('commands: SKILL.md cites no command -- the journey runs on the skill\'s scripts, cite them in a ```bash fence');
  for (const command of commands) {
    const unknown = [...command.matchAll(/<(\p{L}[\p{L}-]*)>/gu)].map((m) => m[1]).filter((p) => !PLACES.includes(p));
    if (unknown.length) {
      out.push(`commands: \`${command}\` uses <${unknown[0]}>, which this check cannot stand in for -- ` +
        `write the command with ${PLACES.map((p) => `<${p}>`).join(', ')}`);
      continue;
    }
    const line = command
      .replace(/<pasta>/g, quote(deck))
      .replace(/<saída>/g, () => quote(fresh()))
      .replace(/<arquivo>/g, quote(MATERIAL));
    const run = spawnSync('bash', ['-c', line], { cwd: SKILL, encoding: 'utf8', timeout: 180000 });
    if (run.status === 0) {
      console.log(`ran: ${command}`);
      continue;
    }
    const said = `${run.stderr || ''}\n${run.stdout || ''}`.trim().split('\n').filter(Boolean);
    const why = run.error ? run.error.message : said.length ? said[said.length - 1].trim() : `signal ${run.signal}`;
    out.push(`commands: \`${command}\` exited ${run.status} against the smoke deck (${why}) -- ` +
      'fix the command in SKILL.md so it runs as written from the skill folder');
  }
  if (!process.env.OUTPUT_DIR) fs.rmSync(root, { recursive: true, force: true });
  return out;
}

// Section <n> of NARRATIVE.md, up to the next numbered section: the one beside the SKILL.md being read, or the
// skill's own when the copy under test carries none. Section 10 is the list the reading of the deck checks (#342),
// section 2 the chain of questions and section 7 the parts (#343).
function narrativeSection(skillMd, n) {
  const beside = path.join(path.dirname(skillMd), 'NARRATIVE.md');
  const file = fs.existsSync(beside) ? beside : path.join(SKILL, 'NARRATIVE.md');
  const text = fs.readFileSync(file, 'utf8');
  const from = text.search(new RegExp(`^## ${n}\\. `, 'm'));
  if (from < 0) return '';
  const next = text.slice(from + 1).search(/^## \d+\. /m);
  return next < 0 ? text.slice(from) : text.slice(from, from + 1 + next);
}

const target = path.resolve(process.argv[2] || path.join(SKILL, 'SKILL.md'));
if (!fs.existsSync(target)) fail([`no SKILL.md at ${target} -- pass the path of the skill's SKILL.md`]);
const { headings, commands } = read(fs.readFileSync(target, 'utf8'));
const bodies = sections(fs.readFileSync(target, 'utf8'));
const reds = [...judgeSteps(headings), ...judgeRefusal(bodies), ...judgeCritique(bodies), ...judgeFacts(bodies, narrativeSection(target, 10)), ...judgeChoices(bodies),
  ...judgeSize(bodies, narrativeSection(target, 2), narrativeSection(target, 7)), ...judgeLook(bodies), ...judgeHints(bodies), ...judgeCommands(commands)];
if (reds.length) fail(reds);
console.log(`check-journey: green -- the eight steps in order, the refusal of a look outside the kit, the round of a critique, the check of facts, what the deck decided alone, the minutes turned into slides, the look of the self-review and the hint that is a line of the note in place, ${commands.length} command(s) ran against the smoke deck`);
