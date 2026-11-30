#!/usr/bin/env node
// compose-kit-examples -- the kit-examples deck is the kit's examples, in order (#280). Its source is
// never tracked as a deck of its own: a change to an example IS a change to the kit-examples deck,
// with nothing to regenerate and no copy to drift. This writes the composed source, with
// the tracked expected.json beside it, into a scratch folder, and from there every ruler
// takes it as it takes any other deck.
//
//   node compose-kit-examples.cjs <out dir>    writes <out dir>/source.html and expected.json
//
// The examples are the skill's kit/examples/NN-<model>.html, one <section class="slide">
// each, joined by number under the kit-examples deck's title. Red when the numbers do not run from
// 01 to the count expected.json asks, with no gap and no repeat, or when a file is not
// exactly one slide.
const fs = require('fs');
const path = require('path');
const { SKILL } = require('./proof_driver.cjs');

const EXAMPLES = path.join(SKILL, 'kit', 'examples');
const DECK = path.resolve(__dirname, '..', 'decks', 'kit-examples');
const TITLE = 'Um pedido, um deck';

function fail(message, fix) {
  console.log(`   ✗ ${message}\n     → ${fix}`);
  console.log('compose-kit-examples: RED');
  process.exit(1);
}

function main() {
  const out = process.argv[2];
  if (!out) {
    console.log('usage: node compose-kit-examples.cjs <out dir> -- name the scratch folder to write the kit-examples deck into');
    process.exit(2);
  }
  const expected = JSON.parse(fs.readFileSync(path.join(DECK, 'expected.json'), 'utf8'));
  const files = fs.readdirSync(EXAMPLES).filter((f) => /^\d\d-[a-z0-9-]+\.html$/.test(f)).sort();
  const numbers = files.map((f) => Number(f.slice(0, 2)));
  const runs = numbers.length === expected.slides && numbers.every((n, i) => n === i + 1);
  if (!runs) {
    fail(`kit/examples/ numbers its examples ${numbers.join(', ') || '(none)'}, expected 01 to ${expected.slides}`,
      `number the examples 01 to ${expected.slides} with no gap and no repeat -- or, if an example joined or left on purpose, set "slides" in decks/kit-examples/expected.json and recapture decks/kit-examples/approved/`);
  }
  const slides = files.map((f) => fs.readFileSync(path.join(EXAMPLES, f), 'utf8'));
  const loose = files.filter((f, i) => (slides[i].match(/<section class="slide/g) || []).length !== 1);
  if (loose.length) {
    fail(`${loose.join(', ')} is not exactly one <section class="slide">`,
      'keep one slide per example file: the index, the contact sheets and the comparison all count by file');
  }
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'source.html'), `<title>${TITLE}</title>\n${slides.join('')}`);
  fs.copyFileSync(path.join(DECK, 'expected.json'), path.join(out, 'expected.json'));
  console.log(`   ✓ ${files.length} examples joined into ${path.join(out, 'source.html')}`);
  console.log('compose-kit-examples: green');
}

main();
