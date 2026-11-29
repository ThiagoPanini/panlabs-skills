#!/usr/bin/env node
// The proof of check-deck (#274): a smoke source that lost its last slide must turn the
// ruler red with a message that says to put the slide back, and the real smoke deck must
// keep it green. The plant is written to a scratch copy; the tracked deck is never touched.
const fs = require('fs');
const path = require('path');
const { prove } = require('./proof_driver.cjs');

const SMOKE = path.resolve(__dirname, '..', 'decks', 'smoke');

prove({
  ruler: path.join(__dirname, 'check-deck.cjs'),
  real: path.join(SMOKE, 'source.html'),
  defect: 'the smoke source has one slide fewer than expected.json asks',
  plant(dir) {
    const source = fs.readFileSync(path.join(SMOKE, 'source.html'), 'utf8');
    const cut = source.lastIndexOf('<section');
    const planted = path.join(dir, 'source.html');
    fs.writeFileSync(planted, source.slice(0, cut));
    fs.copyFileSync(path.join(SMOKE, 'expected.json'), path.join(dir, 'expected.json'));
    return planted;
  },
  fix: /painted 10 slide\(s\), expected 11[\s\S]*put back the <section class="slide">/,
});
