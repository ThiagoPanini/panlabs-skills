#!/usr/bin/env node
// check-catalog -- layer 8 of panlabs-presentation-builder's suite (#288): the kit's CSS
// crossed with its catalog. Every class and every attribute that a selector of the kit's
// stylesheets names must be written in KIT.md, in code, or the session composing a deck
// meets a piece nobody told it about: the proof deck's session (#269) guessed at a dozen.
//
//   node check-catalog.cjs [<KIT.md> [<stylesheet> ...]]
//
// With no argument it reads the skill's kit/KIT.md; with no stylesheet, every *.css beside
// the catalog. Comments are stripped before the selectors are read, so a file name in a
// comment ("CHARTS.md") is no class; quoted values inside an attribute selector are no
// class either. A class is documented when the catalog's code -- inline `…` and fenced
// blocks -- carries `.name` (alone or chained, `.card.is-accent`) or name inside a
// class="…"; an attribute, when the code carries its name as a word (`data-step`,
// data-step-in="focus").
//
// THE OTHER DIRECTION (#326). The catalog also teaches classes, and a class it teaches that no
// stylesheet selects is a word with no effect: KIT.md once told the session to draw an arrow
// with `.to`, and the nodes came out stuck together, with no arrow. So every class the
// catalog writes as a selector -- an inline span that opens with a dot (`.card.is-accent`,
// `.p-24 .mute`) -- and every class="…" inside its code must be selected by one of the
// stylesheets.
//
// THE MONO RANGE (#326). The catalog promises Paper Mono "de 12 a 15 px", and a rule that sets
// the mono face at another size -- `.code`, at 18 -- breaks the promise unless the Paper Mono
// line of KIT.md names it as the exception. So every rule of the stylesheets that sets the
// mono face (var(--mono) or 'Paper Mono') at a pixel size outside 12..15 must have a class
// of its selector written, in code, on that line.
//
// THE EXAMPLES' COUNTS (#326). The 46 examples are the deck that presents this skill, and
// they copy into a deck as they are: a count they write about the skill must be the skill's.
// «Seis passos» (slide 13) stood over a SKILL.md that numbers eight, and «Dez formas de
// gráfico» (slide 31) over a CHARTS.md that draws nine. So a count written in words before
// «passos» is the last numbered section of SKILL.md's journey ("## 8."), and one before
// «formas de gráfico» is the number of "## `form`" sections of CHARTS.md. The examples sit in
// examples/ beside the catalog, SKILL.md and CHARTS.md one folder up.
//
// THE TYPE SPECIMEN (review of #336). Example 23 is the kit's own sheet of type: each row sets a
// sample beside a mono label that says its size, and the sizes are the kit's. #336 lowered the
// text of the kit by 3 px and the sheet went on saying 24, 21 and 18 to 24, over a kit that
// paints 21, 18 and 14 to 19. So each row, found by the words of its sample, must say in its label
// the size, or the range («N a M»), that the stylesheets paint for the selectors of that role, and
// its sample must be painted inside that range, by its style attribute or by its class.
//
// WHAT IT DELIBERATELY DOES NOT MEASURE: the custom properties (the tokens), whether the
// prose around a class says anything true about it, the CSS the assembler writes by
// itself (the warning mark), and the paths the catalog cites -- the structure gate's
// references family (scripts/check-skills.sh) owns those.
const fs = require('fs');
const path = require('path');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');

function fail(lines) {
  for (const line of lines) console.log(line);
  console.log('check-catalog: RED');
  process.exit(1);
}

// The selector text of every rule, at any depth: what stands before a '{', minus at-rule
// preludes (@media, @supports, @keyframes) and the keyframe steps inside them.
function selectorsOf(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const out = [];
  let start = 0;
  const stack = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '{') {
      const prelude = text.slice(start, i).trim();
      const isAt = prelude.startsWith('@');
      const inKeyframes = stack.includes('keyframes');
      if (!isAt && !inKeyframes && prelude) out.push(prelude);
      stack.push(isAt && /^@(-\w+-)?keyframes\b/.test(prelude) ? 'keyframes' : isAt ? 'at' : 'rule');
      start = i + 1;
    } else if (c === '}') {
      stack.pop();
      start = i + 1;
    } else if (c === ';' && (stack.length === 0 || stack[stack.length - 1] !== 'rule')) {
      start = i + 1; // an @import or @charset line, never a selector
    }
  }
  return out;
}

function namesOf(selectors) {
  const classes = new Set();
  const attributes = new Set();
  for (const selector of selectors) {
    for (const m of selector.matchAll(/\[\s*([A-Za-z_][\w-]*)/g)) attributes.add(m[1]);
    const bare = selector.replace(/\[[^\]]*\]/g, ' ').replace(/"[^"]*"|'[^']*'/g, ' ');
    for (const m of bare.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) classes.add(m[1]);
  }
  return { classes, attributes };
}

// The catalog's code: every fenced block and every inline span, joined.
function codeOf(markdown) {
  const parts = [];
  const unfenced = markdown.replace(/^(```|~~~)[^\n]*\n([\s\S]*?)^\1[ \t]*$/gm, (_, __, body) => {
    parts.push(body);
    return ' ';
  });
  for (const m of unfenced.matchAll(/(`+)([\s\S]*?[^`])\1(?!`)/g)) parts.push(m[2]);
  return parts.join('\n');
}

// Every rule that sets the mono face at a pixel size outside the promised range, from the
// `font-family` and `font-size` longhands or from the `font` shorthand.
const MONO_MIN = 12;
const MONO_MAX = 15;
function monoOutOfRange(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const out = [];
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim();
    const body = m[2];
    if (!selector || selector.startsWith('@')) continue;
    if (!/font(?:-family)?\s*:[^;]*(?:var\(\s*--mono\s*\)|Paper Mono)/.test(body)) continue;
    const size = body.match(/font-size\s*:\s*([\d.]+)px/) || body.match(/font\s*:[^;]*?\b([\d.]+)px/);
    if (!size) continue;
    const px = parseFloat(size[1]);
    if (px < MONO_MIN || px > MONO_MAX) out.push({ selector, px, classes: [...selector.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((c) => c[1]) });
  }
  return out;
}

// The classes the catalog teaches: the dotted names of an inline span that is a selector
// (it opens with a dot), and every class="…" token of its code, fenced or inline.
function taughtClasses(markdown) {
  const unfenced = markdown.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, ' ');
  const taught = new Set();
  for (const m of unfenced.matchAll(/(`+)([\s\S]*?[^`])\1(?!`)/g)) {
    if (!/^\.[A-Za-z_-]/.test(m[2])) continue;
    for (const c of m[2].matchAll(/(?<![\w-])\.(-?[A-Za-z_][\w-]*)/g)) taught.add(c[1]);
  }
  for (const m of codeOf(markdown).matchAll(/class="([^"]*)"/g)) for (const t of m[1].split(/\s+/)) if (t) taught.add(t);
  return taught;
}

// The counts an example writes in words about the skill, against the skill's own.
const NUMBER_WORDS = { um: 1, uma: 1, dois: 2, duas: 2, 'três': 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15 };
const CLAIMS = [
  { noun: 'passos', source: 'SKILL.md', fixing: 'the last numbered section of the journey' },
  { noun: 'formas de gráfico', source: 'CHARTS.md', fixing: 'the number of "## `form`" sections' },
];
function skillCounts(skillDir) {
  const read = (f) => (fs.existsSync(path.join(skillDir, f)) ? fs.readFileSync(path.join(skillDir, f), 'utf8') : '');
  const journey = [...read('SKILL.md').matchAll(/^##\s+(\d+)\./gm)].map((m) => Number(m[1]));
  return { passos: journey.length ? Math.max(...journey) : null, 'formas de gráfico': [...read('CHARTS.md').matchAll(/^##\s+`[a-z]+`/gm)].length || null };
}
function wrongCounts(examplesDir, skillDir) {
  if (!fs.existsSync(examplesDir)) return [];
  const bears = skillCounts(skillDir);
  const wrong = [];
  const seen = new Set();
  for (const file of fs.readdirSync(examplesDir).filter((f) => f.endsWith('.html')).sort()) {
    const text = fs.readFileSync(path.join(examplesDir, file), 'utf8').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' ');
    for (const { noun, source } of CLAIMS) {
      if (!bears[noun]) continue;
      for (const m of text.matchAll(new RegExp(`(?<![\\p{L}\\d])(${Object.keys(NUMBER_WORDS).join('|')})\\s+${noun}(?![\\p{L}\\d])`, 'giu'))) {
        const said = NUMBER_WORDS[m[1].toLowerCase()];
        const key = `${file}|${m[0].toLowerCase()}`;
        if (said !== bears[noun] && !seen.has(key)) { seen.add(key); wrong.push({ file, said: m[0], bears: bears[noun], source }); }
      }
    }
  }
  return wrong;
}

// The rows of example 23's sheet of type: the words of the sample, the role it shows, and the
// selectors of the kit whose font-size the label states.
const SPECIMEN_FILE = '23-showcase-type.html';
const SPECIMEN_ROWS = [
  { sample: '469', role: 'a number in a card', selectors: ['.t-num'] },
  { sample: 'Título do slide', role: 'the slide title', selectors: ['.title'] },
  { sample: 'Título de bloco', role: 'a block title', selectors: ['.t-40', '.t-34', '.t-26', '.t-24'] },
  { sample: 'Rótulo de caixa de diagrama', role: 'a diagram box label', selectors: ['.node'] },
  { sample: 'Texto de apoio', role: 'the supporting text', selectors: ['.p-22', '.p-20', '.p-17'] },
  { sample: 'Paper Mono', role: 'the Paper Mono labels', selectors: ['.label', '.label-caps', '.meta', '.kicker'] },
];
function wrongSpecimen(examplesDir, sheets) {
  const file = path.join(examplesDir, SPECIMEN_FILE);
  if (!fs.existsSync(file)) return [];
  const css = sheets.map((sheet) => fs.readFileSync(sheet, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ')).join('\n');
  const sizeOf = (selector) => {
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!m[1].split(',').some((one) => one.trim() === selector)) continue;
      const px = m[2].match(/(?:^|[;\s])font-size\s*:\s*([\d.]+)px/);
      if (px) return parseFloat(px[1]);
    }
    return null;
  };
  const rows = [...fs.readFileSync(file, 'utf8').matchAll(/<span\b([^>]*)>([^<]*)<\/span>\s*<span class="mono mute"[^>]*>([^<]*)<\/span>/g)];
  const wrong = [];
  for (const row of SPECIMEN_ROWS) {
    const sizes = row.selectors.map(sizeOf).filter((px) => px !== null);
    if (!sizes.length) continue;
    const [min, max] = [Math.min(...sizes), Math.max(...sizes)];
    const wants = min === max ? `${min}` : `${min} a ${max}`;
    const found = rows.find((m) => m[2].includes(row.sample));
    if (!found) { wrong.push({ ...row, wants, absent: true }); continue; }
    const said = found[3].match(/^(?:[^\d·]*·\s*)?(\d+(?:[.,]\d+)?)(?:\s+a\s+(\d+(?:[.,]\d+)?))?/);
    const label = said ? (said[2] ? `${said[1]} a ${said[2]}` : said[1]) : found[3].trim();
    const inline = found[1].match(/font-size\s*:\s*([\d.]+)px/);
    const byClass = (found[1].match(/class="([^"]*)"/) || [, ''])[1].split(/\s+/).map((c) => (c ? sizeOf(`.${c}`) : null)).find((px) => px !== null);
    const painted = inline ? parseFloat(inline[1]) : byClass;
    const off = painted !== undefined && painted !== null && (painted < min || painted > max);
    if (label !== wants || off) wrong.push({ ...row, wants, label, painted: off ? painted : null });
  }
  return wrong;
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function main() {
  const [catalogArg, ...sheetArgs] = process.argv.slice(2);
  const catalog = path.resolve(catalogArg || path.join(SKILL, 'kit', 'KIT.md'));
  if (!fs.existsSync(catalog)) {
    fail([`   ✗ no catalog at ${catalog}`, '     → point check-catalog at the kit\'s KIT.md']);
  }
  const sheets = sheetArgs.length
    ? sheetArgs.map((s) => path.resolve(s))
    : fs.readdirSync(path.dirname(catalog)).filter((f) => f.endsWith('.css')).sort().map((f) => path.join(path.dirname(catalog), f));
  if (!sheets.length) fail([`   ✗ no stylesheet beside ${catalog}`, '     → name the kit\'s stylesheets after the catalog']);

  const code = codeOf(fs.readFileSync(catalog, 'utf8'));
  const classTokens = new Set();
  for (const m of code.matchAll(/class="([^"]*)"/g)) for (const t of m[1].split(/\s+/)) if (t) classTokens.add(t);
  const hasClass = (name) => classTokens.has(name) || new RegExp(`\\.${escape(name)}(?![\\w-])`).test(code);
  const hasAttribute = (name) => new RegExp(`(?<![\\w-])${escape(name)}(?![\\w-])`).test(code);

  const missing = [];
  const drawn = new Set();
  let classCount = 0;
  let attributeCount = 0;
  for (const sheet of sheets) {
    const selectors = selectorsOf(fs.readFileSync(sheet, 'utf8'));
    if (!selectors.length) {
      fail([`   ✗ ${path.basename(sheet)}: no selector read`, `     → fix check-catalog's reader, or point it at the kit's stylesheet instead of ${sheet}`]);
    }
    const { classes, attributes } = namesOf(selectors);
    classCount += classes.size;
    attributeCount += attributes.size;
    for (const name of classes) drawn.add(name);
    for (const name of [...classes].sort()) if (!hasClass(name)) missing.push({ sheet, what: `class .${name}`, name: `.${name}`, fix: `\`.${name}\`` });
    for (const name of [...attributes].sort()) if (!hasAttribute(name)) missing.push({ sheet, what: `attribute [${name}]`, name, fix: `\`${name}\`` });
  }

  const ghosts = [...taughtClasses(fs.readFileSync(catalog, 'utf8'))].filter((name) => !drawn.has(name)).sort();

  // The Paper Mono line of the catalog: the code spans of the list item that names the face.
  const monoLine = fs.readFileSync(catalog, 'utf8').split('\n').find((l) => /^\s*[-*]\s.*Paper Mono/.test(l)) || '';
  const monoCode = codeOf(monoLine);
  const monoBreaks = [];
  for (const sheet of sheets) {
    for (const rule of monoOutOfRange(fs.readFileSync(sheet, 'utf8'))) {
      const named = rule.classes.some((name) => new RegExp(`\\.${escape(name)}(?![\\w-])`).test(monoCode));
      if (!named) monoBreaks.push({ sheet, ...rule });
    }
  }

  const counts = wrongCounts(path.join(path.dirname(catalog), 'examples'), path.dirname(path.dirname(catalog)));
  const specimen = wrongSpecimen(path.join(path.dirname(catalog), 'examples'), sheets);

  const sheetNames = sheets.map((s) => path.basename(s)).join(', ');
  if (missing.length || ghosts.length || monoBreaks.length || counts.length || specimen.length) {
    const lines = [];
    for (const m of missing) {
      lines.push(`   ✗ ${path.basename(m.sheet)}: ${m.what} is named nowhere in the code of ${path.basename(catalog)}`);
      lines.push(`     → document ${m.name} in KIT.md, in code (${m.fix}), beside the piece it belongs to -- or delete it from ${path.basename(m.sheet)} if no slide writes it`);
    }
    for (const name of ghosts) {
      lines.push(`   ✗ ${path.basename(catalog)}: class .${name} is taught, but no stylesheet of the kit selects it`);
      lines.push(`     → change KIT.md to the class the kit draws (see the selectors of ${sheetNames}) -- or draw .${name} in the kit's stylesheet: a slide that writes a class the kit does not draw gets no effect`);
    }
    for (const b of monoBreaks) {
      const name = b.classes.length ? `.${b.classes[b.classes.length - 1]}` : b.selector;
      lines.push(`   ✗ ${path.basename(b.sheet)}: ${b.selector} sets Paper Mono at ${b.px} px, outside the ${MONO_MIN} to ${MONO_MAX} px the catalog promises`);
      lines.push(`     → name ${name} as the exception in the Paper Mono line of KIT.md, in code (\`${name}\`, ${b.px}) -- or set it back to ${MONO_MIN}-${MONO_MAX} px in ${path.basename(b.sheet)}`);
    }
    for (const c of counts) {
      lines.push(`   ✗ ${c.file}: says «${c.said.toLowerCase()}», and ${c.source} bears ${c.bears}`);
      lines.push(`     → write ${c.bears} in ${c.file} -- or say it without a count: the examples are the deck that presents this skill, and a number that ${c.source} does not bear out is a falsehood on the screen`);
    }
    for (const w of specimen) {
      lines.push(w.absent
        ? `   ✗ ${SPECIMEN_FILE}: no row for ${w.role} («${w.sample}»), and the kit paints it at ${w.wants} px`
        : `   ✗ ${SPECIMEN_FILE}: the row «${w.sample}» says «${w.label}»${w.painted === null ? '' : ` and sets its sample at ${w.painted} px`}, and the kit paints ${w.role} at ${w.wants} px (${w.selectors.join(', ')})`);
      lines.push(`     → write «${w.wants}» in the label of the row «${w.sample}» of ${SPECIMEN_FILE}, and set its sample at a size inside it: the sheet of type is where a session reads what size each role is painted at, and a scale change leaves it saying the old one`);
    }
    if (missing.length) lines.push(`   ${missing.length} name(s) of ${sheetNames} undocumented`);
    if (ghosts.length) lines.push(`   ${ghosts.length} class(es) of ${path.basename(catalog)} drawn by no stylesheet`);
    if (counts.length) lines.push(`   ${counts.length} count(s) of the examples that the skill does not bear out`);
    if (specimen.length) lines.push(`   ${specimen.length} row(s) of ${SPECIMEN_FILE} that state a size the kit does not paint`);
    if (monoBreaks.length) lines.push(`   ${monoBreaks.length} Paper Mono rule(s) outside ${MONO_MIN}-${MONO_MAX} px that the catalog does not name`);
    fail(lines);
  }
  console.log(`   ✓ ${classCount} class(es) and ${attributeCount} attribute(s) of ${sheetNames}, every one named in the code of ${path.basename(catalog)}, every class it teaches drawn by one of them, and every Paper Mono size outside ${MONO_MIN}-${MONO_MAX} px named as an exception, and every count the examples write in words borne out by the skill, and every size the sheet of type states painted by the kit`);
  console.log('check-catalog: green');
}

main();
