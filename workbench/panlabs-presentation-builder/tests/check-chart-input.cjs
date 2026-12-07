#!/usr/bin/env node
// check-chart-input -- the layer-5 ruler of panlabs-presentation-builder that reads what the
// chart drawer does with a declaration it cannot draw as written (#334): a session pastes a
// JSON it computed, with a NaN in it, a decimals of -1, a column that does not fit its box,
// and the drawer must answer with a line that says what to change -- never a traceback, never
// a loop that does not return, never a drawing with "nan" in it, never a field ignored in
// silence. No browser: the drawer is run as a session runs it, the CLI (charts.py --check, in
// a process of its own, with a time limit) and the assembler (a one-slide deck), and what
// is judged is the exit code, the line printed and the warning the assembler writes.
//
//   node check-chart-input.cjs [--skill <folder>] [--only <case>,...]
//
// --skill names another copy of the skill (the proof hands it one with a fix put back), and
// --only runs some cases alone.
//
//   slope-narrow    a slope whose values do not fit the box at 12 px is refused, and returns   (C-088)
//   decimals        "decimals" is a whole number from 0 to 10: -1, 1.5, "abc", 20 and 10^9 are refused  (C-089)
//   wrong-type      a field of the wrong type is refused by name, not by an exception          (C-089)
//   types-sweep     one field at a time of each form set to 17 wrong values, 4,000 in all: a drawing or a
//                   SpecError, never another exception and never a hang; and a drawer defect no check
//                   foresaw still ends in exit 2 and one line (the safety net of main)         (C-089)
//   non-finite      NaN, Infinity and 1e999 are refused, in the CLI and in the assembler        (C-090)
//   ignored         a field the form does not read, a context it does not draw, and a row's
//                   unknown field are said, by the assembler and by --check                    (C-092, C-093)
//   null            line and spark draw a gap and the tooltip says «sem dado»; any other form
//                   refuses a null and says to drop the row                                    (C-091)
//   left-out        a name of a line and the notes of a range that the drawer gives up are said, by
//                   the assembler and by --check, and a note is never written under 12 px   (#328, the review of #271)
//   percent         the share of the total in a tooltip never says 100% of a part that is not the
//                   whole, and says it with the decimals the share writes on the slide      (#324, the review of #271)
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');
const CORPUS = path.resolve(__dirname, '..', 'charts', 'source.html');
const SWEEP = path.join(__dirname, 'chart_input_sweep.py');
const LIMIT = 6000; // ms: a drawing takes tens of ms and the assembler about a second; a loop never returns

// What a refusal must never contain: Python's own words about a value a session never wrote.
const PYTHONISH = /Traceback|the drawer broke|\bNone\b|\bTrue\b|\bFalse\b|\bnan\b|\binf\b|\bdecimal\./;

const J = JSON.stringify;
const bars = (rows, extra = {}) => J({ form: 'bars', width: 560, height: 300, data: rows, ...extra });
// A line the way Python writes one it computed: the text is kept, so NaN and Infinity can be in it.
// Three lines whose ends run together, so each name is written inside the plot, where there is room for two of them.
const lineNames = () => J({ form: 'line', series: [{ name: 'Margem bruta', values: [49, 64, 64, 85] }, { name: 'Clientes ativos', values: [29, 32, 47, 39] }, { name: 'Custo fixo', values: [46, 28, 52, 38] }], x: ['2010', '2011', '2012', '2013'], highlight: 'Margem bruta' });
// A range whose rows each carry a note, in the default box: at 7 and 8 rows the notes shrink, at 10 they do not fit.
const rangeNotes = (n) => J({ form: 'range', data: Array.from({ length: n }, (_, i) => ({ label: `Faixa ${i + 1}`, from: 10 + i, to: 40 + 3 * i, note: 'fonte: estudo' })) });
const rawLine = (values) => `{"form": "line", "width": 560, "height": 300, "x": ["a", "b", "c"], "values": ${values}}`;

const CASES = [
  {
    name: 'slope-narrow',
    defect: 'a slope whose values do not fit the box is refused with a line, in the CLI and in the assembler, and it returns',
    fix: 'make charts.py leave the width loop of the slope when the names are gone and the size is at its 12 px floor, and refuse the box with a SpecError that says it is too narrow for the values: a wider box, a shorter unit or fewer digits',
    specs: [
      J({ form: 'slope', width: 300, height: 170, unit: 'pessoas atendidas', columns: ['2024', '2025'], data: [['Norte', 125, 47], ['Sul', 47, 233]] }),
      J({ form: 'slope', width: 280, height: 170, unit: 'pessoas', data: [['Norte', 1250, 4700], ['Sul', 4700, 2330]] }),
      J({ form: 'slope', width: 120, height: 72, unit: '%', data: [['A', 12, 47], ['B', 47, 33]] }),
    ],
    refuses: /slope: the box is too narrow for these values/,
  },
  {
    name: 'decimals',
    defect: '"decimals" that is no whole number from 0 to 10 is refused, naming the field',
    fix: 'make Plan read "decimals" as a whole number from 0 to 10 and refuse any other with a SpecError that names the field and says what to write',
    specs: [-1, 1.5, '"abc"', '[]', 20, 1000000000].map((d) => bars([['A', 1234.5], ['B', 6]], {}).replace(/}$/, `, "decimals": ${d}}`)),
    refuses: /"decimals" is a whole number from 0 to 10/,
  },
  {
    name: 'wrong-type',
    defect: 'a field of the wrong type is refused by name, with the line that says what to write',
    fix: 'make charts.py check the type of that field where it reads it, and refuse with a SpecError that names the field and what it holds',
    specs: [
      [bars([['A', 1], ['B', 2]], { references: 5 }), /"references" must be a list/],
      [bars([['A', 1], ['B', 2]], { reference: 5 }), /"reference" is written/],
      [J({ form: ['bars'], data: [['A', 1]] }), /"form" must be the name of a form/],
      [J({ form: 'line', x: ['a', 'b', 'c'], values: [1, 2, 3], axes: 'abc' }), /"axes" must be/],
      [J({ form: 'line', x: ['a', 'b', 'c'], values: [1, 2, 3], groups: 'abc' }), /"groups" must be a list/],
      [J({ form: 'line', x: 5, values: [1, 2, 3] }), /"x" must be a list of names/],
      [J({ form: 'line', x: ['a', 'b'], values: [1, 2, 3] }), /"x" has 2 labels for 3 values/],
      [J({ form: 'line', values: 5 }), /"values" must be a list/],
      [J({ form: 'spark', values: [1, 2, 3], x: 'abc' }), /"x" must be a list/],
      [J({ form: 'spark', values: [1, 2, 3, 4], x: ['a', 'b'] }), /"x" has 2 labels for 4 values/],
      [J({ form: 'diverging', sides: 5, data: [['A', 1, 2]] }), /"sides" must be a list/],
      [J({ form: 'slope', columns: 5, data: [['A', 1, 2]] }), /"columns" must be a list/],
      [J({ form: 'bars', data: [['A', true]] }), /data\[0\]: expected a number, got true/],
    ],
  },
  {
    name: 'non-finite',
    defect: 'NaN, Infinity and a number no float holds are refused as not finite, in the CLI and in the assembler',
    fix: 'make _number refuse a value that is not finite with a SpecError that names where it stands and says to write a finite number or leave the row out, and make the read of the box refuse an infinite width the same way',
    specs: [
      `{"form": "bars", "data": [["A", NaN], ["B", 3]]}`,
      `{"form": "bars", "data": [["A", Infinity], ["B", 3]]}`,
      `{"form": "bars", "data": [["A", -Infinity], ["B", 3]]}`,
      `{"form": "columns", "data": [["A", 1e999], ["B", 3]]}`,
      `{"form": "range", "data": [{"label": "A", "from": 1, "to": Infinity}]}`,
      `{"form": "bars", "data": [["A", 5]], "reference": {"value": NaN, "label": "meta"}}`,
      rawLine('[1, NaN, 3]'),
      `{"form": "spark", "values": [1, 2, Infinity]}`,
      [`{"form": "bars", "width": Infinity, "data": [["A", 5]]}`, /"width" and "height" must be numbers of pixels/],
      // both sides of the box declared: the marked figure takes the declared size, which no NaN or Infinity can give (the review of #271)
      [`{"form": "bars", "width": NaN, "height": 400, "data": [["A", 5]]}`, /"width" and "height" must be numbers of pixels/],
      [`{"form": "bars", "width": 560, "height": Infinity, "data": [["A", 5]]}`, /"width" and "height" must be numbers of pixels/],
    ],
    refuses: /not a finite number/,
  },
  {
    name: 'ignored',
    defect: 'a field the form does not read, a context it does not draw and an unknown field of a row are said',
    fix: 'make unread() look at the form (FORM_FIELDS, ROW_FIELDS), make columns and diverging refuse a context they do not draw, and make --check print what the assembler warns',
    // [declaration, the warning the assembler writes once, the line --check prints, --check's exit code]
    ignored: [
      [bars([['A', 1], ['B', 2]], { sides: ['x', 'y'] }), /chart drawn, but a bars chart does not read sides \(only diverging does\)/, /^chart drawn, but a bars chart does not read sides \(only diverging does\)/, 1],
      [bars([['A', 1], ['B', 2]], { from_zero: false, area: true, total: 'Total' }),
        /chart drawn, but a bars chart does not read area \(only line does\), from_zero \(only line, slope, range do\), total \(only waterfall does\)/,
        /a bars chart does not read area \(only line does\), from_zero \(only line, slope, range do\), total \(only waterfall does\)/, 1],
      [J({ form: 'columns', width: 560, height: 300, reference: { value: 5, label: 'a meta' }, data: [['A', 6], ['B', 3]] }), /chart drawn, but a columns chart does not read reference \(only bars, line, slope do\)/, /a columns chart does not read reference \(only bars, line, slope do\)/, 1],
      [bars([{ label: 'A', value: 1, color: 'red' }, { label: 'B', value: 2 }]), /chart drawn, but no form reads data\[0\]\.color/, /no form reads data\[0\]\.color/, 1],
      [bars([{ label: 'A', value: 1, note: 'fonte' }, { label: 'B', value: 2 }]), /chart drawn, but a bars chart does not read data\[0\]\.note \(only diverging, range do\)/, /a bars chart does not read data\[0\]\.note \(only diverging, range do\)/, 1],
      [J({ form: 'bars', data: [['A', 1], ['B', 2]], color: 'red', x0: 1 }), /chart drawn, but no form reads color, x0/, /no form reads color, x0/, 1],
      [J({ form: 'columns', width: 560, height: 300, context: 'reference', reference: { value: 5, label: 'a meta' }, data: [['A', 6], ['B', 3]] }),
        /chart not drawn \(form: columns\): "context" of a columns is "mean" or "total"; got "reference"/, /^"context" of a columns is "mean" or "total"; got "reference"/, 2],
      [J({ form: 'diverging', width: 560, height: 300, context: 'mean', data: [['A', 1, 2], ['B', 3, 4]] }),
        /chart not drawn \(form: diverging\): "context" of a diverging is "total"; got "mean"/, /^"context" of a diverging is "total"; got "mean"/, 2],
      // highlight_point marks a point of the highlighted series, so it needs several series; highlight_label
      // writes the text beside the one point of a single series (the review of #271).
      [J({ form: 'line', width: 560, height: 300, x: ['a', 'b', 'c'], values: [1, 2, 3], highlight_point: 'b' }),
        /chart drawn, but a line chart with one series does not read highlight_point/, /a line chart with one series does not read highlight_point/, 1],
      [J({ form: 'line', width: 560, height: 300, x: ['a', 'b', 'c'], series: [{ name: 'A', values: [1, 2, 3] }, { name: 'B', values: [3, 2, 1] }], highlight: 'A', highlight_label: 'o texto' }),
        /chart drawn, but a line chart with several series does not read highlight_label/, /a line chart with several series does not read highlight_label/, 1],
    ],
  },
  {
    name: 'null',
    defect: 'line and spark draw a gap at a null and the tooltip says «sem dado»; every other form refuses it and says to drop the row',
    fix: 'make _line and _spark break the line at a null and give the missing point a tooltip that says «sem dado», and make every other form refuse it with a SpecError that says null is not valid there and to drop the row',
    specs: [
      [`{"form": "bars", "data": [["A", 1], ["B", null]]}`, /data\[1\]: null is not valid in bars: only line and spark leave a gap for a missing value -- drop the row/],
      [`{"form": "columns", "data": [["A", 1], ["B", null]]}`, /null is not valid in columns/],
      [`{"form": "share", "data": [["A", 1], ["B", null]]}`, /null is not valid in share/],
      [`{"form": "waterfall", "data": [["A", 1], ["B", null]]}`, /null is not valid in waterfall/],
      [`{"form": "diverging", "data": [{"label": "A", "values": [1, null]}]}`, /null is not valid in diverging/],
      [`{"form": "range", "data": [{"label": "A", "from": null, "to": 3}]}`, /null is not valid in range/],
      [`{"form": "slope", "data": [{"label": "A", "values": [null, 3]}]}`, /null is not valid in slope/],
      [`{"form": "bars", "data": [["A", 1]], "reference": {"value": null}}`, /null is not a number/],
    ],
    draws: [
      {
        spec: `{"form": "line", "width": 560, "height": 300, "x": ["2022", "2023", "2024", "2025", "2026"], "values": [10, 20, null, 40, 50]}`,
        says: [/data-tip-label="2024" data-tip="sem dado"/],
        gap: true,
      },
      {
        spec: `{"form": "spark", "values": [3, 5, null, 4, 9]}`,
        says: [/data-tip-label="3" data-tip="sem dado"/],
        gap: true,
      },
      {
        spec: `{"form": "line", "width": 560, "height": 300, "x": ["a", "b", "c"], "values": [10, null, 30]}`,
        args: ['--lang', 'en'],
        says: [/data-tip="no data"/],
      },
    ],
  },
  {
    name: 'left-out',
    defect: 'a name of a line or the notes of a range that the drawer gives up are said, not dropped in silence, and a note is never written under 12 px',
    fix: 'make charts.py call Canvas.leave_out where a line finds no room inside the plot for the name of a series ("series") and where a range gives up its notes ("note"), and keep the note of a range at 12 px or more, as every size of the drawer is',
    // [declaration, the warning the assembler writes once, the line --check prints, --check's exit code]
    ignored: [
      [lineNames(), /chart drawn, but the name "Clientes ativos" is not written: .* -- give the chart a wider or taller box, or draw fewer lines/,
        /^the name "Clientes ativos" is not written/, 1],
      [rangeNotes(10), /chart drawn, but the notes of "Faixa 1", "Faixa 2".* are not written under their names: the rows stand too close/,
        /^the notes of "Faixa 1", "Faixa 2".* are not written under their names/, 1],
    ],
    draws: [
      { spec: rangeNotes(8), says: [/<text[^>]*font-size="(?:1[2-9]|[2-9]\d)(?:\.\d+)?"[^>]*>fonte: estudo<\/text>/] },
      { spec: rangeNotes(7), says: [/<text[^>]*font-size="(?:1[2-9]|[2-9]\d)(?:\.\d+)?"[^>]*>fonte: estudo<\/text>/] },
    ],
  },
  {
    name: 'percent',
    defect: 'the tooltip of a part says «100% do total» of a part that is 99.5%, and 33% of a share the slide writes 33,3%',
    fix: 'make _percent keep a decimal where the whole number would read 100% for a part that is not the whole, and make the share ask for the one decimal its own labels write',
    draws: [
      { spec: J({ form: 'share', width: 560, height: 300, data: [['Aprovados', 199], ['Reprovados', 1]] }),
        says: [/data-tip-label="Aprovados"[^>]*data-tip-context="99,5% do total"/, /data-tip-label="Reprovados"[^>]*data-tip-context="0,5% do total"/] },
      { spec: J({ form: 'share', width: 560, height: 300, data: [['A', 1], ['B', 1], ['C', 1]] }),
        says: [/data-tip-label="A"[^>]*data-tip-context="33,3% do total"/] },
      { spec: bars([['Aprovados', 199], ['Reprovados', 1]], { context: 'total' }),
        says: [/data-tip-label="Aprovados"[^>]*data-tip-context="99,5% do total"/] },
    ],
  },
];

function parseArgs(argv) {
  const out = { skill: SKILL, only: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--skill') out.skill = path.resolve(argv[++i] || '');
    else if (argv[i] === '--only') out.only = (argv[++i] || '').split(',');
    else { console.error(`unknown argument '${argv[i]}': check-chart-input takes --skill <folder> and --only <case>,...`); process.exit(2); }
  }
  return out;
}

const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
const run = (cmd, args, input) => {
  const r = spawnSync(cmd, args, { input, encoding: 'utf8', env, timeout: LIMIT, killSignal: 'SIGKILL' });
  return { code: r.status, out: r.stdout || '', err: r.stderr || '', hung: Boolean(r.error && r.error.code === 'ETIMEDOUT') };
};
const lines = (text) => text.split('\n').filter(Boolean);
const gist = (text, n = 110) => (text.length > n ? `${text.slice(0, n)}...` : text);

// The declaration as the assembler reads it: a one-slide deck, the figure holding the JSON as written.
function assemble(skill, dir, spec) {
  fs.mkdirSync(dir, { recursive: true });
  const source = path.join(dir, 'source.html');
  fs.writeFileSync(source, '<title>Entrada do desenhador</title>\n\n<section class="slide" data-head="Rótulo">\n<h2 class="title">Gráfico</h2>\n'
    + `<figure class="chart"><script type="application/json">\n${spec}\n</script></figure>\n<aside class="notes">Fala.</aside>\n</section>\n`);
  const r = run('python3', [path.join(skill, 'assemble.py'), source]);
  return { ...r, warnings: lines(r.out).filter((l) => l.startsWith('warning: ')).map((l) => l.slice('warning: '.length)) };
}

// The points a series path walks, as the x of each vertex, so a gap can be looked for.
function vertices(svg) {
  const xs = new Set();
  for (const d of svg.matchAll(/<path d="([^"]+)"[^>]*stroke-linejoin/g)) {
    for (const m of d[1].matchAll(/[ML]\s*(-?[\d.]+)[ ,]/g)) xs.add(Math.round(Number(m[1])));
  }
  return [...xs];
}

async function main() {
  const { skill, only } = parseArgs(process.argv.slice(2));
  const charts = path.join(skill, 'charts.py');
  if (!fs.existsSync(charts)) { console.error(`no charts.py at ${charts}`); process.exit(2); }
  const cases = only ? CASES.filter((c) => only.includes(c.name)) : CASES;
  const known = [...CASES.map((c) => c.name), 'types-sweep'];
  if (only && only.some((n) => !known.includes(n))) { console.error(`no case named ${only.filter((n) => !known.includes(n)).join(', ')}: they are ${known.join(', ')}`); process.exit(2); }
  const scratch = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'check-chart-input-'));
  const failures = [];
  const check = (ok, message) => { console.log(ok ? `   ✓ ${message}` : `   ✗ ${message}`); if (!ok) failures.push(message); };
  const cli = (spec, args = []) => run('python3', [charts, '--check', ...args], spec);
  let at = 0;

  // A refusal: the CLI exits 2 with one clean line that matches; the assembler warns «chart not drawn» with the same line.
  const refusal = (spec, re) => {
    const shown = gist(spec.replace(/\s+/g, ' '), 70);
    const r = cli(spec);
    const one = lines(r.err);
    check(!r.hung && r.code === 2 && one.length === 1 && re.test(one[0]) && !PYTHONISH.test(r.err) && !r.out,
      `${shown} -> the CLI refuses, exit 2 and one line (${r.hung ? `no answer in ${LIMIT / 1000} s` : `exit ${r.code}: ${gist(one.join(' | ') || '<nothing on stderr>')}`})`);
    if (r.hung) {
      // The assembler runs the same drawer: waiting out its limit too would only say the same again.
      check(false, `${shown} -> the assembler warns «chart not drawn» once (not tried: the drawer did not return in the CLI)`);
      return;
    }
    const a = assemble(skill, path.join(scratch, `deck-${at++}`), spec);
    const said = a.warnings.filter((w) => /chart not drawn/.test(w));
    check(!a.hung && a.code === 0 && said.length === 1 && re.test(said[0]) && !PYTHONISH.test(said[0]) && a.warnings.length === 1,
      `${shown} -> the assembler warns «chart not drawn» once (${a.hung ? `no answer in ${LIMIT / 1000} s` : gist(a.warnings.join(' | ') || '<no warning>')})`);
  };

  for (const c of cases) {
    console.log(`\n ${c.name}: ${c.defect}`);
    const before = failures.length;
    for (const item of c.specs || []) {
      const [spec, re] = Array.isArray(item) ? item : [item, c.refuses];
      refusal(spec, re);
    }
    for (const [spec, warned, said, code] of c.ignored || []) {
      const shown = gist(spec.replace(/\s+/g, ' '), 70);
      const a = assemble(skill, path.join(scratch, `deck-${at++}`), spec);
      check(!a.hung && a.warnings.filter((w) => warned.test(w)).length === 1,
        `${shown} -> the assembler warns once ${warned} (${gist(a.warnings.join(' | ') || '<no warning>')})`);
      const r = cli(spec);
      check(!r.hung && r.code === code && lines(r.err).some((l) => said.test(l.replace(/^charts\.py: /, ''))) && !PYTHONISH.test(r.err),
        `${shown} -> --check says it too, exit ${code} (${r.hung ? 'no answer' : `exit ${r.code}: ${gist(lines(r.err).join(' | ') || '<nothing on stderr>')}`})`);
    }
    for (const d of c.draws || []) {
      const r = cli(d.spec, d.args || []);
      const drawn = /^<svg/.test(r.out) && !/\bnan\b/.test(r.out) && [0, 1].includes(r.code);
      check(!r.hung && drawn && !PYTHONISH.test(r.err), `${gist(d.spec.replace(/\s+/g, ' '), 70)} -> drawn (exit ${r.code}: ${gist(lines(r.err).join(' | ') || 'quiet')})`);
      for (const re of d.says) check(re.test(r.out), `... and the drawing holds ${re}`);
      if (d.gap) {
        // The line is broken at the missing point: its path starts again after it, and no vertex stands there.
        const missing = [...r.out.matchAll(/<circle cx="([\d.]+)"[^>]*data-tip="(?:sem dado|no data)"/g)].map((m) => Math.round(Number(m[1])));
        const strokes = [...r.out.matchAll(/<path d="([^"]+)"[^>]*stroke-linejoin/g)].map((m) => m[1]);
        check(missing.length === 1 && strokes.some((st) => (st.match(/M/g) || []).length >= 2) && !vertices(r.out).includes(missing[0]),
          'the line is broken at the missing point: its path starts again after it, and no vertex stands there');
      }
    }
    if (failures.length > before) console.log(`     → ${c.fix}`);
  }

  if (!only || only.includes('types-sweep')) {
    console.log('\n types-sweep: one field at a time of each form set to a wrong value, in one process');
    const before = failures.length;
    const r = run('python3', [SWEEP, skill, CORPUS], '');
    let found = null;
    try { found = JSON.parse(r.out); } catch (error) { /* said below */ }
    if (!found) check(false, `the sweep gave no verdict (exit ${r.code}: ${gist(r.err || r.out)})`);
    else {
      const shown = (list) => list.slice(0, 3).map((x) => `${x[0]} "${x[1]}" = ${J(x[2])}${x[3] ? ` (${gist(x[3], 60)})` : ''}`).join('; ');
      check(!found.crashes.length, `${found.tried} wrong declarations: none ends in a raw exception${found.crashes.length ? ` -- ${found.crashes.length} do: ${shown(found.crashes)}` : ''}`);
      check(!found.hangs.length, `... and none fails to return${found.hangs.length ? ` -- ${found.hangs.length} do: ${shown(found.hangs)}` : ''}`);
      check(found.net && found.net.code === 2 && lines(found.net.err).length === 1 && /charts\.py: the drawer broke \(RuntimeError: planted defect\)/.test(found.net.err) && !/Traceback/.test(found.net.err),
        `a defect no check foresaw still ends in exit 2 and one line (${found.net ? `exit ${found.net.code}: ${gist(lines(found.net.err).join(' | ') || '<nothing on stderr>')}` : 'no verdict'})`);
    }
    if (failures.length > before) {
      console.log('     → make charts.py refuse each wrong field with a SpecError that names the field (Plan, _rows, _series, _references and the forms read it), and make main catch every other exception of the drawing and exit 2 with one line');
    }
  }

  fs.rmSync(scratch, { recursive: true, force: true });
  if (failures.length) {
    console.log(`\ncheck-chart-input: RED -- ${failures.length} declaration(s) the drawer cannot draw are not answered with a line that says what to change`);
    process.exit(1);
  }
  console.log('\ncheck-chart-input: green -- every declaration the drawer cannot draw as written is answered with a line that says what to change');
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`check-chart-input broke: ${error.message}`);
    process.exit(4);
  });
}

module.exports = { CASES };
