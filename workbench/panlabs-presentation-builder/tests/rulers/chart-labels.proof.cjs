// The proof of the chart-labels ruler (#328): what a drawn chart does to its labels, and no
// other ruler measures, is a hint on the chart, and the check still exits 0.
//
// One plant per kind the ruler speaks in, each a chart written by hand as an <svg> in its
// figure (the assembler keeps a figure that already holds one, as it stands), so the defect
// is exactly the one named and no later change of the drawer moves it: a name painted nowhere
// (dropped), a value on the other side of its bar from the others (side), a value two hundred
// px from its bar (adrift), two texts of one row four px apart (crowded), two bars with
// nothing between them (gap), a number tied to its share by a hairline (adrift again, on the
// share), and a line whose numbers sit some above and some below their points (side again).
// A control with every label where it belongs must stay quiet, and so must the 58 approved
// slides -- the entry rule of the spec: a hint ruler is calibrated on them.
const { conclude } = require('../proof_driver.cjs');
const { approvedClean, hintCase, quietCase, withSlide, slideOf } = require('../hint_driver.cjs');

const RULER = 'chart-labels';
const open = (form, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-label="${form}: um gráfico plantado" style="display:block">`;
const figure = (svg) => `<div class="body center"><figure class="chart">${svg}</svg></figure></div>`;
const mark = (tag, geometry, label, value, extra = '') => `<${tag} ${geometry} style="fill:var(--bar)${extra}" data-tip-label="${label}" data-tip="${value}" data-tip-context="40% do total"></${tag}>`;
const text = (x, y, s, anchor = 'start') => `<text x="${x}" y="${y}" font-size="20"${anchor === 'start' ? '' : ` text-anchor="${anchor}"`} style="fill:var(--ink)">${s}</text>`;

// Three bars, the names at the left and each value after its bar, 66 px apart: the clean chart.
const ROWS = [['Primeira', 80], ['Segunda', 60], ['Terceira', 40]];
function bars({ names = ROWS.map(([n]) => n), values = null, extra = '', rows = ROWS, pitch = 66, height = 230 }) {
  let inner = '';
  rows.forEach(([name, value], i) => {
    const cy = 40 + pitch * i;
    if (names[i]) inner += text(0, cy + 7, names[i]);
    inner += mark('rect', `x="260" y="${cy - 15}" width="${value * 5}" height="30"`, name, String(value));
    inner += values ? values(i, cy, value) : text(260 + value * 5 + 14, cy + 7, String(value));
  });
  return figure(open('Gráfico de barras', 1000, height) + inner + extra);
}

const SHARE = (valueAt, hair = '') => figure(open('Gráfico de participação', 1000, 170)
  + mark('rect', 'x="0" y="100" width="800" height="40"', 'Primeira', '48') + mark('rect', 'x="803" y="100" width="197" height="40"', 'Segunda', '12')
  + text(0, 80, '48') + text(valueAt, 80, '12') + text(0, 164, 'Primeira') + text(803, 164, 'Segunda') + hair);

const LINE = (below) => {
  const xs = [100, 330, 560, 790];
  const ys = [140, 100, 120, 60];
  const vals = ['20', '35', '28', '50'];
  let inner = '<path d="M100 140L330 100L560 120L790 60" style="stroke:var(--ink)" stroke-width="3"></path>';
  xs.forEach((x, i) => { inner += mark('circle', `cx="${x}" cy="${ys[i]}" r="6"`, `T${i + 1}`, vals[i], ';stroke:none'); });
  xs.forEach((x, i) => { inner += text(x, below === i ? ys[i] + 30 : ys[i] - 18, vals[i], 'middle'); });
  return figure(open('Gráfico de linha', 1000, 220) + inner);
};

const slideWith = (title, body) => (source) => withSlide(source, 2, slideOf({ title, subtitle: 'O gráfico plantado carrega um defeito de rótulo.', body }));

conclude(RULER, [
  ...hintCase({
    ruler: RULER,
    defect: 'slide 2 has a bar chart whose second bar has no name painted',
    plant: slideWith('Um nome que sumiu.', bars({ names: ['Primeira', '', 'Terceira'] })),
    expect: { slide: 2, measure: /^1 name\(s\) not painted or cut to a stub: Segunda$/ },
  }),
  ...hintCase({
    ruler: RULER,
    defect: 'slide 2 has a bar chart whose second value sits before its bar while the others sit after',
    plant: slideWith('Um valor do outro lado.', bars({ values: (i, cy, value) => (i === 1 ? text(252, cy + 7, String(value), 'end') : text(260 + value * 5 + 14, cy + 7, String(value))) })),
    expect: { slide: 2, measure: /^1 value\(s\) in their bar while 2 sit out: «60»$/ },
  }),
  ...hintCase({
    ruler: RULER,
    defect: 'slide 2 has a bar chart whose first value sits 240 px from its bar',
    plant: slideWith('Um valor solto.', bars({ values: (i, cy, value) => text(i === 0 ? 900 : 260 + value * 5 + 14, cy + 7, String(value)) })),
    expect: { slide: 2, measure: /^«80» 2\d\d(\.\d)? px from its bar \(\d+\.\d em; limit 3 em\)$/ },
  }),
  ...hintCase({
    ruler: RULER,
    defect: 'slide 2 has a bar chart whose first value has a word four px after it on the same row',
    plant: slideWith('Dois textos encostados.', bars({ values: (i, cy, value) => (i === 0 ? text(700, cy + 7, String(value), 'end') + text(704, cy + 7, 'mil') : text(260 + value * 5 + 14, cy + 7, String(value))) })),
    expect: { slide: 2, measure: /^«80» and «mil» 4 px apart on one row \(0\.20 em; limit 0\.5 em\)$/ },
  }),
  ...hintCase({
    ruler: RULER,
    defect: 'slide 2 has a bar chart of two bars 230 px apart with nothing between them',
    plant: slideWith('Duas barras soltas.', bars({ rows: ROWS.slice(0, 2), pitch: 230, height: 330 })),
    expect: { slide: 2, measure: /^\d+(\.\d)? px of empty band between two bars of 30 px \(\d+\.\d thicknesses; limit 1\.5; gap 200 px\)$/ },
  }),
  ...hintCase({
    ruler: RULER,
    defect: 'slide 2 has a share whose second number sits far from its part, tied by a hairline',
    plant: slideWith('Um número preso por fio.', SHARE(600, '<path d="M601 85L900 98" style="stroke:var(--rule-strong)"></path>')),
    expect: { slide: 2, measure: /^1 of 2 part\(s\) tied to their numbers by a hairline: «12» \(Segunda\)$/ },
  }),
  ...hintCase({
    ruler: RULER,
    defect: 'slide 2 has a line whose third number is written below its point and the others above',
    plant: slideWith('Um número do outro lado.', LINE(2)),
    expect: { slide: 2, measure: /^1 point value\(s\) below their point while 3 sit above: «28» \(T3\)$/ },
  }),
  ...quietCase({
    ruler: RULER,
    defect: 'slide 2 has a bar chart with every name and every value where it belongs, a share with its numbers over their parts and a line with every number above its point',
    plant: slideWith('Tudo no lugar.', bars({})),
    slide: 2,
  }),
  ...quietCase({
    ruler: RULER,
    defect: 'slide 2 has a share with its numbers over their parts',
    plant: slideWith('Participação no lugar.', SHARE(803)),
    slide: 2,
  }),
  ...quietCase({
    ruler: RULER,
    defect: 'slide 2 has a line with every number above its point',
    plant: slideWith('Linha no lugar.', LINE(-1)),
    slide: 2,
  }),
  ...approvedClean(RULER),
]);
