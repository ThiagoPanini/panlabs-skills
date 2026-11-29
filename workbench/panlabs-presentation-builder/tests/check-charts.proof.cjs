#!/usr/bin/env node
// The proof of check-charts (#278, #282): a copy of the chart corpus whose first slide also
// carries one planted chart must turn the ruler red with a message that says how the drawer
// fixes it, and the real corpus must keep it green. Three plants, each in its own copy: a
// label running past the right edge of its box, a sub-label set at 11 px, and a value
// drawn as "125 k" where the figure's data-expect-text asks for "125k". The plants are
// written to scratch copies; the tracked corpus is never touched.
const fs = require('fs');
const path = require('path');
const { proofCase, plantInSlide, conclude } = require('./proof_driver.cjs');

const RULER = path.join(__dirname, 'check-charts.cjs');
const CORPUS = path.resolve(__dirname, '..', 'charts', 'source.html');

// A 400 x 240 chart: one mark that carries its value and context, and the planted text.
function chart(name, text, attrs = '') {
  return `<figure class="chart" data-spec="${name}"${attrs}>`
    + '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240" fill="none">'
    + '<rect x="0" y="80" width="300" height="40" style="fill:var(--bar)" data-tip="12" data-tip-context="planted"></rect>'
    + `${text}</svg></figure>`;
}

function plantChart(html) {
  return (dir) => {
    const planted = path.join(dir, 'source.html');
    fs.writeFileSync(planted, plantInSlide(fs.readFileSync(CORPUS, 'utf8'), 1, html));
    return planted;
  };
}

conclude('check-charts', [
  // A label that starts 20 px before the right edge and runs some 100 px past it.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    defect: 'a chart in the corpus copy paints a label past the right edge of its box',
    plant: plantChart(chart('planted-leak', '<text x="380" y="40" font-size="20" style="fill:var(--ink)">vazou da caixa</text>')),
    fix: /planted-leak[^\n]*"vazou da caixa"[^\n]*outside its box[\s\S]*shrink it, clip it with an ellipsis or drop the secondary label/,
  }),
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy sets a sub-label at 11 px',
    plant: plantChart(chart('planted-small', '<text x="20" y="200" font-size="11" style="fill:var(--ink)">tempo</text>')),
    fix: /planted-small[^\n]*"tempo" at 11 px, under the 12 px floor\n\s+→ keep every chart text at 12 px or more: give the chart a larger box, or raise that size's floor/,
  }),
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy writes "125 k" where its figure expects "125k"',
    plant: plantChart(chart('planted-spelling', '<text x="20" y="40" font-size="20" style="fill:var(--ink)">125 k</text>', ' data-expect-text="125k"')),
    fix: /planted-spelling[^\n]*no text reads "125k", which data-expect-text asks for\n\s+→ make charts.py spell the value as the declaration does/,
  }),
]);
