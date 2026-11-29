#!/usr/bin/env node
// The proof of check-charts (#278): a copy of the chart corpus whose first slide also
// carries a drawn chart with one label running past the right edge of its box must turn
// the ruler red with a message that says how the drawer keeps a text inside, and the real
// corpus must keep it green. The plant is written to a scratch copy; the tracked corpus is
// never touched.
const fs = require('fs');
const path = require('path');
const { prove, plantInSlide } = require('./proof_driver.cjs');

const CORPUS = path.resolve(__dirname, '..', 'charts', 'source.html');

// A 400 x 240 chart: one mark that carries its value and context, and a label that starts
// 20 px before the right edge and runs some 100 px past it.
const LEAKING = '<figure class="chart" data-spec="planted-leak">'
  + '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240" fill="none">'
  + '<rect x="0" y="80" width="300" height="40" style="fill:var(--bar)" data-tip="12" data-tip-context="planted"></rect>'
  + '<text x="380" y="40" font-size="20" style="fill:var(--ink)">vazou da caixa</text>'
  + '</svg></figure>';

prove({
  ruler: path.join(__dirname, 'check-charts.cjs'),
  real: CORPUS,
  defect: 'a chart in the corpus copy paints a label past the right edge of its box',
  plant(dir) {
    const planted = path.join(dir, 'source.html');
    fs.writeFileSync(planted, plantInSlide(fs.readFileSync(CORPUS, 'utf8'), 1, LEAKING));
    return planted;
  },
  fix: /planted-leak[^\n]*"vazou da caixa"[^\n]*outside its box[\s\S]*shrink it, clip it with an ellipsis or drop the secondary label/,
});
