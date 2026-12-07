// The composition report, judged on a planted deck (#331).
//
//   node check-compose.cjs [<skill-dir>]       the real skill by default
//
// <skill-dir> is the skill tree to run; a proof that plants a defect in the report passes a
// scratch copy of it. It stands on the render check, so it runs under run.sh's lock.
//
// The self-review reads this report where it used to open every slide at full size, so the
// report must say, as the browser painted it, what the eye caught: where a block breaks, a
// row whose blocks run different lengths, and how far the body hangs from the head. The
// check plants ONE slide whose answer is known -- the breaks are hand-set with <br>, the
// row has three paragraphs of one, three and one lines (the three set with <br> too) -- assembles the smoke deck with it
// in place of slide 2 and checks it:
//   - slides[].composition is a non-empty list of lines on every slide of the deck
//   - the planted slide's report names the wrapped block, the word each line ends on and the
//     words of the last line («de vaga na pauta»)
//   - it names the row whose three blocks run 1/3/1 lines
//   - it gives the vertical bands: where the head ends and how far the body's ink sits under it
//   - it counts the blocks of one line, and says nothing of a verdict
//   - the terminal carries the report before the verdict, and the verdict stays the last line
//   - (#271, the review of the code) the same slide holds text the browser keeps and paints no
//     line of -- a <textarea>'s value, an <option> of a closed <select>, a <canvas>'s fallback --
//     and the report is still written: such a block has no line to report, so it is left out
//     of the report instead of breaking it (the check exited 4, with no verdict)
//
// Deliberately not measured: the thresholds of any ruler -- the report judges nothing -- and
// the wording past the key terms above.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { renderCheck, changeSlide, SKILL, SMOKE } = require('./proof_driver.cjs');
const { slideOf } = require('./hint_driver.cjs');

const skill = path.resolve(process.argv[2] || SKILL);
let reds = 0;
const pass = (message) => console.log(`   ✓ ${message}`);
const red = (message, fix) => { reds += 1; console.log(`   ✗ ${message}\n     → ${fix}`); };

const body = [
  '<div class="body row">',
  '<p class="p-24" style="width:420px">uma frase que termina em<br>de vaga na pauta</p>',
  '<p class="p-20" style="width:260px">Curto.</p>',
  '<p class="p-20" style="width:260px">Um texto que corre<br>por três linhas<br>nesta coluna.</p>',
  '<p class="p-20" style="width:260px">Curto.</p>',
  '</div>',
].join('\n');

// Text with no painted line, under the body, in a strip of its own that moves nothing above it.
const unpainted = '<div style="flex:none;height:44px;display:flex;gap:16px;overflow:hidden;margin-top:12px">'
  + '<textarea style="font:inherit;font-size:16px;width:360px;height:36px;resize:none">Um texto num campo de texto.</textarea>'
  + '<select style="font:inherit;font-size:16px"><option>Uma opção da lista</option></select>'
  + '<canvas width="200" height="36">Texto de reserva do canvas.</canvas></div>';

const source = changeSlide(fs.readFileSync(SMOKE, 'utf8'), 2, () => slideOf({ title: 'Um slide plantado.', subtitle: 'O relatório diz como ele quebra.', body: `${body}\n${unpainted}` }));
const scratch = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'check-compose-'));
const run = renderCheck(skill, scratch, source);
if (!run.result) {
  red(`the check wrote no check.json (exit ${run.code}): ${run.out.trim().split('\n').slice(-2).join(' | ')}`,
    'make check.cjs finish on the planted deck and write photos/check.json -- a block of text the browser paints no line of (a textarea, a canvas fallback) is left out of the report, never read');
  console.log('check-compose: RED (1)');
  process.exit(1);
}

const { slides } = run.result;
const bare = slides.filter((s) => !Array.isArray(s.composition) || !s.composition.length);
if (bare.length) {
  red(`slide(s) ${bare.map((s) => s.n).join(', ')} carry no composition lines in check.json`,
    'make check.cjs write slides[].composition on every slide: the lines the report reads, one entry per slide');
} else pass(`every one of the ${slides.length} slides carries its composition lines in check.json`);

const planted = (slides[1] && slides[1].composition) || [];
const text = planted.join('\n');
if (!/p\.p-24 24px: 2 lines, breaks after \[…em\], last «de vaga na pauta» \(4 words, \d+% of the widest\)/.test(text)) {
  red(`the report does not say how the planted paragraph breaks (${planted.find((l) => /p\.p-24/.test(l)) || 'no line for it'})`,
    'make compose.cjs list each block of two lines or more with its class and size, the word each line ends on, and the words of the last line');
} else pass('the report says where the planted paragraph breaks and what stays on its last line');

if (!/row of p\.p-20 at y\d+: lines 1\/3\/1/.test(text)) {
  red(`the report does not name the row of blocks that run 1, 3 and 1 lines (${planted.filter((l) => /row/.test(l)).join(' | ') || 'no row line'})`,
    'make compose.cjs name each row of same-class blocks that start at one height and run different numbers of lines, with the counts in order');
} else pass('the report names the row whose three blocks run 1, 3 and 1 lines');

if (!/head ends y\d+/.test(text) || !/body ink y\d+-\d+, \d+ px under the head, \d+ px above the bottom margin/.test(text)) {
  red(`the report does not give the vertical bands (${planted[0] || 'no line'})`,
    'make compose.cjs say where the head ends and where the body ink starts and ends, with the gap under the head and the room to the bottom margin');
} else pass('the report gives where the head ends and how far the body ink sits under it');

if (!/\d+ one-line blocks?$/m.test(text)) {
  red('the report does not count the blocks of one line', 'make compose.cjs end each slide with how many blocks are of a single line');
} else pass('the report counts the blocks of one line');

const lines = run.out.split('\n').filter(Boolean);
const at = lines.findIndex((l) => /^composition, as the browser painted it:/.test(l));
const verdict = lines.findIndex((l) => /^verdict: /.test(l));
if (at < 0 || verdict < at || verdict !== lines.length - 1 || !lines.some((l, i) => i > at && /^ {2}slide 2: head ends y\d+/.test(l))) {
  red(`the terminal does not carry the report before the verdict, or the verdict is not the last line (report at ${at}, verdict at ${verdict} of ${lines.length})`,
    'make check.cjs print "composition, as the browser painted it:" and each slide\'s lines before the verdict line, which stays last');
} else pass('the terminal carries the report before the verdict, and the verdict stays the last line');

if (reds) {
  console.log(`check-compose: RED (${reds})`);
  process.exit(1);
}
console.log('check-compose: green');
