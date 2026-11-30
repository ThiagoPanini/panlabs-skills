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
    for (const name of [...classes].sort()) if (!hasClass(name)) missing.push({ sheet, what: `class .${name}`, name: `.${name}`, fix: `\`.${name}\`` });
    for (const name of [...attributes].sort()) if (!hasAttribute(name)) missing.push({ sheet, what: `attribute [${name}]`, name, fix: `\`${name}\`` });
  }

  const sheetNames = sheets.map((s) => path.basename(s)).join(', ');
  if (missing.length) {
    const lines = [];
    for (const m of missing) {
      lines.push(`   ✗ ${path.basename(m.sheet)}: ${m.what} is named nowhere in the code of ${path.basename(catalog)}`);
      lines.push(`     → document ${m.name} in KIT.md, in code (${m.fix}), beside the piece it belongs to -- or delete it from ${path.basename(m.sheet)} if no slide writes it`);
    }
    lines.push(`   ${missing.length} name(s) of ${sheetNames} undocumented`);
    fail(lines);
  }
  console.log(`   ✓ ${classCount} class(es) and ${attributeCount} attribute(s) of ${sheetNames}, every one named in the code of ${path.basename(catalog)}`);
  console.log('check-catalog: green');
}

main();
