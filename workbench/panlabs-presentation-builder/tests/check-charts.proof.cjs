#!/usr/bin/env node
// The proof of check-charts (#278, #282): a copy of the chart corpus whose first slide also
// carries one planted chart must turn the ruler red with a message that says how the drawer
// fixes it, and the real corpus must keep it green. Five plants, each in its own copy: a
// label running past the right edge of its box, a sub-label set at 11 px, a value drawn
// as "125 k" where the figure's data-expect-text asks for "125k", a mark whose context
// line is its label again (what the drawer wrote before the review of #271), and a
// tooltip that is not the one the figure's data-expect-tip pins. The plants are written
// to scratch copies; the tracked corpus is never touched. Seven plants more (#322), one for
// each measurement the review of #271 asked of the drawer's labels: a name cut to one
// letter, two cut names that read alike, two big numbers closer than half their size, names
// set over their bars with no more room above than below, value labels on both sides of
// their marks, a value written far from its own mark, and a box too narrow for its names
// (the drawer refuses it, and the ruler reports what the assembler said). Two plants more
// (#324): a deck in English whose chart writes a decimal comma, a «do total» and «Gráfico de»
// (the English corpus is the real one there, and must stay green), and an accessible label
// that is not the one the figure's data-expect-aria gives. Two plants more (#328): a mark whose
// value is written nowhere with nothing said by the assembler, and a figure that pins a sentence
// the assembler does not print (the real corpus, green, is what pins the sentences it does).
const fs = require('fs');
const path = require('path');
const { proofCase, plantInSlide, conclude } = require('./proof_driver.cjs');

const RULER = path.join(__dirname, 'check-charts.cjs');
const CORPUS = path.resolve(__dirname, '..', 'charts', 'source.html');
const CORPUS_EN = path.resolve(__dirname, '..', 'charts', 'source-en.html');

// A 400 x 240 chart: one mark that carries its label, value and context, and the planted text.
function chart(name, text, attrs = '', tip = 'data-tip-label="Um" data-tip="12" data-tip-context="40% do total"') {
  return `<figure class="chart" data-spec="${name}"${attrs}>`
    + '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240" fill="none">'
    + `<rect x="0" y="80" width="300" height="40" style="fill:var(--bar)" ${tip}></rect>`
    + `${text}</svg></figure>`;
}

// A 400 x 240 chart built by hand: the marks and texts it is given, nothing else.
function drawn(name, attrs, inner) {
  return `<figure class="chart" data-spec="${name}"${attrs}>`
    + '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240" fill="none">'
    + `${inner}</svg></figure>`;
}
const mark = (tag, geometry, label, value) => `<${tag} ${geometry} style="fill:var(--ink)" data-tip-label="${label}" data-tip="${value}" data-tip-context="40% do total"></${tag}>`;
const ink = (x, y, size, text, extra = '') => `<text x="${x}" y="${y}" font-size="${size}"${extra} style="fill:var(--ink)">${text}</text>`;

// Sixteen regions in 560 x 300: the names cannot keep three letters, and the drawer says so.
const CROWDED = ['Norte', 'Sul', 'Leste', 'Oeste', 'Centro', 'Litoral', 'Serra', 'Vale', 'Planalto', 'Campos', 'Agreste', 'Sertão',
  'Pampa', 'Cerrado', 'Mata', 'Delta'].map((name, i) => `["${name}", ${10 + 3 * i}]`).join(', ');

function plantChart(html, corpus = CORPUS) {
  return (dir) => {
    const planted = path.join(dir, 'source.html');
    fs.writeFileSync(planted, plantInSlide(fs.readFileSync(corpus, 'utf8'), 1, html));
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
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy writes its label again as the context line, as the drawer did before the review of #271',
    plant: plantChart(chart('planted-echo', '', '', 'data-tip-label="sem subagente" data-tip="142 mil" data-tip-context="sem subagente"')),
    fix: /planted-echo[^\n]*repeat the label or the value as the context line[^\n]*\n\s+→ make charts.py write in data-tip-context a sum over the chart's own data/,
  }),
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy writes a context sum other than the one its data-expect-tip works out',
    plant: plantChart(chart('planted-tip', '', ' data-expect-tip="Um|12|40% do total"', 'data-tip-label="Um" data-tip="12" data-tip-context="25% do total"')),
    fix: /planted-tip[^\n]*no mark's tooltip reads "Um\|12\|40% do total", which data-expect-tip asks for \(the first mark reads "Um \| 12 \| 25% do total"\)\n\s+→ make charts.py write the tooltip the declaration gives/,
  }),
  // #322: a name the drawer cut to one letter («N…» for «Norte»).
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy paints a name cut down to one letter',
    plant: plantChart(drawn('planted-stub', '', mark('rect', 'x="0" y="80" width="300" height="40"', 'Norte', '10') + ink(20, 40, 20, 'N…'))),
    fix: /planted-stub[^\n]*the name "N…" keeps 1 letter\(s\) once cut\n\s+→ make charts.py keep three letters of every name it cuts, and refuse the drawing \(SpecError\)/,
  }),
  // #322: two names that differ only at the end, cut to the same text.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy paints two cut names that read alike',
    plant: plantChart(drawn('planted-twins', '', mark('rect', 'x="0" y="80" width="300" height="40"', 'Um', '10')
      + ink(100, 160, 14, 'Manutenção corretiva de…', ' text-anchor="middle"') + ink(300, 160, 14, 'Manutenção corretiva de…', ' text-anchor="middle"'))),
    fix: /planted-twins[^\n]*the cut names "Manutenção corretiva de…" and "Manutenção corretiva de…" read alike\n\s+→ make charts.py tell the cut names apart/,
  }),
  // #322: «152» and «5.334» set 10 px apart at 72 px.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy paints two big numbers closer than half their size',
    plant: plantChart(drawn('planted-crowded-numbers', '', mark('rect', 'x="0" y="150" width="300" height="40"', 'Um', '152')
      + ink(140, 100, 72, '152', ' text-anchor="end"') + ink(150, 100, 72, '5.334'))),
    fix: /planted-crowded-numbers[^\n]*the big numbers "152" and "5.334"[^\n]*closer than half their size\n\s+→ make charts.py separate numbers set side by side by at least half their size/,
  }),
  // #322: the name of the second bar sits 6.8 px under the first bar and 9.6 px over its own.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy sets the name of a bar nearer the bar above than its own',
    plant: plantChart(drawn('planted-squeezed', '', mark('rect', 'x="0" y="30" width="300" height="28"', 'Um', '12') + ink(0, 22, 20, 'Um')
      + mark('rect', 'x="0" y="94" width="200" height="28"', 'Dois', '8') + ink(0, 80, 20, 'Dois'))),
    fix: /planted-squeezed[^\n]*"Dois" is [\d.]+ px from its own bar and [\d.]+ px from the bar above\n\s+→ make charts.py leave the gap from a bar to the next name at twice the gap from a name to its own bar/,
  }),
  // #322: two numbers over their points and one under, in a figure that asks for one side.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy writes its value labels on both sides of the points',
    plant: plantChart(drawn('planted-sides', ' data-expect-one-side', mark('circle', 'cx="60" cy="120" r="6"', 'a', '12')
      + mark('circle', 'cx="160" cy="120" r="6"', 'b', '18') + mark('circle', 'cx="260" cy="120" r="6"', 'c', '25')
      + ink(60, 92, 24, '12', ' text-anchor="middle"') + ink(160, 92, 24, '18', ' text-anchor="middle"') + ink(260, 160, 24, '25', ' text-anchor="middle"'))),
    fix: /planted-sides[^\n]*the value labels sit on both sides of their marks, 2 above \(12, 18\) against 1 below \(25\), and data-expect-one-side asks for one\n\s+→ make charts.py choose one side for every value label of the chart/,
  }),
  // #322: a value written 200 px from its bar, as when a reference line pushed it away.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy writes a value far from its own mark',
    plant: plantChart(drawn('planted-far', ' data-expect-near="10,6 mil"', mark('rect', 'x="0" y="60" width="100" height="40"', 'Voltar em 36 meses', '10,6 mil')
      + ink(300, 88, 20, '10,6 mil'))),
    fix: /planted-far[^\n]*the value "10,6 mil" is [\d.]+ px from its mark \(\d+ px at most\)\n\s+→ keep each value label beside its own mark/,
  }),
  // #323: a big «R$ 470» whose line box stays inside the svg (its top is 0.5 px under the edge)
  // and whose «$» rises 3 px above it.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy sets a big number whose «$» rises past the top of the box',
    plant: plantChart(drawn('planted-ink', '', mark('rect', 'x="0" y="120" width="300" height="40"', 'Um', 'R$ 470') + ink(20, 40, 52, 'R$ 470'))),
    fix: /planted-ink[^\n]*"R\$ 470" spans[^\n]*outside its box\n\s+→ make charts.py keep the ink of every text inside the box[^\n]*shrink it, clip it with an ellipsis or drop the secondary label/,
  }),
  // #323: two bars 40 px thick with 120 px of nothing between them.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy draws two bars with three thicknesses of nothing between them',
    plant: plantChart(drawn('planted-apart', '', mark('rect', 'x="0" y="20" width="300" height="40"', 'Um', '12') + mark('rect', 'x="0" y="180" width="200" height="40"', 'Dois', '8'))),
    fix: /planted-apart[^\n]*\d+ px with nothing in it between two bars 40 px thick \([\d.]+ thicknesses\), and 1\.5 thicknesses is the most\n\s+→ make charts.py hold the bars no further apart than 1\.5 times their thickness/,
  }),
  // #323: a mark that spans half the chart for a value that says 30%.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy draws a mark half as wide as the box for a value that says 30%',
    plant: plantChart(drawn('planted-span', ' data-expect-span="Sim|30"', mark('rect', 'x="0" y="80" width="200" height="40"', 'Sim', '30%'))),
    fix: /planted-span[^\n]*the mark "Sim" spans 50% of the chart's width, and 30% is what its value says \(data-expect-span\)\n\s+→ make charts.py draw each mark as long as its value says/,
  }),
  // #323: percents that add up to 185 are no parts of one whole: the drawer refuses the chart.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart declared in the corpus copy is a share in "%" whose parts add up to 185',
    plant: plantChart('<figure class="chart" data-spec="planted-overshoot"><script type="application/json">{"form": "share", "width": 1152, "height": 268, "unit": "%", "data": [["Sim", 80], ["Não", 60], ["Talvez", 45]]}</script></figure>'),
    fix: /did not draw a declared chart -- slide 1: chart not drawn \(form: share\): a share in "%" adds up to 185, more than 100[^\n]*\n\s+→ change the declaration as the warning says/,
  }),
  // #322: sixteen columns in a box that holds no name with three letters: the drawer refuses
  // the drawing, and the ruler passes on what the assembler said.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart declared in the corpus copy asks for sixteen columns in a box too narrow for their names',
    plant: plantChart(`<figure class="chart" data-spec="planted-narrow"><script type="application/json">{"form": "columns", "width": 560, "height": 300, "data": [${CROWDED}]}</script></figure>`),
    fix: /did not draw a declared chart -- slide 1: chart not drawn \(form: columns\): columns: the name "Norte" does not fit its column at 12 px[^\n]*\n\s+→ change the declaration as the warning says/,
  }),
  // #324: a chart in a deck whose lang is English, drawn as the Portuguese drawer wrote it before.
  ...proofCase({
    ruler: RULER,
    real: CORPUS_EN,
    defect: 'a chart in the English corpus copy writes a decimal comma, «do total» and «Gráfico de»',
    plant: plantChart('<figure class="chart" data-spec="planted-portuguese">'
      + '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240" fill="none" role="img" aria-label="Gráfico de barras, hours waiting, em h: Payments 1.234,50">'
      + '<rect x="0" y="80" width="300" height="40" style="fill:var(--bar)" data-tip-label="Payments" data-tip="1.234,50 h" data-tip-context="47% do total"></rect>'
      + '<text x="20" y="40" font-size="20" style="fill:var(--ink)">1.234,50 h</text></svg></figure>', CORPUS_EN),
    fix: /planted-portuguese[^\n]*the deck is in "en" and the chart writes Portuguese in it: "1\.234,50 h" \(text\)[^\n]*\n\s+→ make charts.py write every text of the chart in the deck's language/,
  }),
  // #324: the accessible label the figure pins is not the one the svg carries.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy carries an aria-label other than the one its data-expect-aria gives',
    plant: plantChart('<figure class="chart" data-spec="planted-aria" data-expect-aria="Bar chart, hours, in h: Payments 12">'
      + '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240" fill="none" role="img" aria-label="Gráfico de barras, hours, em h: Payments 12">'
      + '<rect x="0" y="80" width="300" height="40" style="fill:var(--bar)" data-tip-label="Payments" data-tip="12 h" data-tip-context="3 h above the mean"></rect></svg></figure>'),
    fix: /planted-aria[^\n]*the accessible label reads "Gráfico de barras, hours, em h: Payments 12", and data-expect-aria asks for "Bar chart, hours, in h: Payments 12"\n\s+→ make charts.py write the aria-label as the declaration gives it/,
  }),
  // #328: a value the drawing wrote nowhere, and the assembler said nothing about it -- the chart is
  // written by hand, so no "chart drawn, but ..." line can exist for it.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy has a mark whose value is written nowhere and the assembler says nothing',
    plant: plantChart(drawn('planted-unsaid', '', mark('rect', 'x="0" y="20" width="300" height="40"', 'Um', '12') + mark('rect', 'x="0" y="100" width="200" height="40"', 'Dois', '8')
      + ink(320, 48, 20, '12'))),
    fix: /planted-unsaid[^\n]*1 of 2 mark\(s\) have their value written nowhere in the chart, and the assembler said nothing about them: "Dois" = 8\n\s+→ make charts.py call Canvas.leave_out wherever a form gives up a value/,
  }),
  // #328: a figure that pins what the assembler must say, and the assembler says nothing.
  ...proofCase({
    ruler: RULER,
    real: CORPUS,
    green: false,
    defect: 'a chart in the corpus copy pins, in data-expect-said, a sentence the assembler does not print',
    plant: plantChart(drawn('planted-said', ` data-expect-said='the numbers of "Norte" are not written'`, mark('rect', 'x="0" y="20" width="300" height="40"', 'Um', '12') + ink(320, 48, 20, '12'))),
    fix: /planted-said[^\n]*the assembler did not say "the numbers of "Norte" are not written" about this chart, which data-expect-said asks for \(it said: nothing\)\n\s+→ make charts.py leave out the text it gives up/,
  }),
]);
