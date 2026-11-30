#!/usr/bin/env node
// check-journey -- layer 9 of panlabs-presentation-builder's suite (#289): SKILL.md read the
// way the session that follows it reads it, from the brief to the delivery note. Two families:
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
//
//   node check-journey.cjs [<SKILL.md>]
//
// With no argument it reads the skill's SKILL.md. The commands always run from the real skill
// folder: a planted copy of SKILL.md changes the text, never the scripts.
//
// WHAT IT DELIBERATELY DOES NOT MEASURE: the wording of a step (reword any paragraph and it
// stays green), the ceilings and the parts of the delivery note (read, not matched), what a
// command prints, and the paths SKILL.md cites -- the structure gate's references family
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
const reds = [...judgeSteps(headings), ...judgeCommands(commands)];
if (reds.length) fail(reds);
console.log(`check-journey: green -- the eight steps in order, ${commands.length} command(s) ran against the smoke deck`);
