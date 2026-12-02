#!/usr/bin/env node
// check-journey -- layer 9 of panlabs-presentation-builder's suite (#289): SKILL.md read the
// way the session that follows it reads it, from the brief to the delivery note. Three families:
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
//   node check-journey.cjs [<SKILL.md>]
//
// With no argument it reads the skill's SKILL.md. The commands always run from the real skill
// folder: a planted copy of SKILL.md changes the text, never the scripts.
//
// WHAT IT DELIBERATELY DOES NOT MEASURE: the wording of a step beyond the key words of the
// refusal family (reword any other paragraph and it stays green), the ceilings and the other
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

const target = path.resolve(process.argv[2] || path.join(SKILL, 'SKILL.md'));
if (!fs.existsSync(target)) fail([`no SKILL.md at ${target} -- pass the path of the skill's SKILL.md`]);
const { headings, commands } = read(fs.readFileSync(target, 'utf8'));
const reds = [...judgeSteps(headings), ...judgeRefusal(sections(fs.readFileSync(target, 'utf8'))), ...judgeCommands(commands)];
if (reds.length) fail(reds);
console.log(`check-journey: green -- the eight steps in order, the refusal of a look outside the kit in place, ${commands.length} command(s) ran against the smoke deck`);
