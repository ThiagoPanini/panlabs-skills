#!/usr/bin/env node
// check-count -- the layer-7 ruler of panlabs-presentation-builder (#284): the count reads a
// deck source before it is assembled, opens no browser, and points slide by slide at what
// the text alone can count -- a title over 44 characters, a subtitle over 95, a slide over
// 110 words, and the ready contrast («não é X, é Y») in title, subtitle, body or note.
// Everything it finds is a hint, and its exit code never says failure.
//
//   node check-count.cjs [<count.py>]        default: the skill's own count.py
//
// THE SEAM IS THE COMMAND. `python3 count.py <source.html> <out-dir>` prints one line per
// hint and writes <out-dir>/count.json in the shape of the render check's check.json.
// Nothing here imports the counter: it is run the way the skill runs it.
//
// WHAT IT MEASURES:
//   - PLANTED, the source written below by hand: a title, a subtitle and a slide over their
//     limits and the formula in each of the four places are pointed at, each at its slide
//     with its excerpt, and nothing else is -- not the slides sitting exactly at 44, 95
//     and 110, not the words of a note or of a chart declaration, not a quoted formula, not
//     a plain negation, not two cards read as one sentence, not the kit-examples deck's slide 08
//     contrast. The slide one word over reaches 111 only if the two spans of a stack count
//     as two words, as the browser paints them. The words line is the render ruler's
//     WORDS_MAX (rulers/slide-words.json, drawn once for both): the two slides sit at it
//     and one over it, so a count.py that draws a line of its own goes red here;
//   - THE FORMULA AS THE READER SEES IT (#333): broken by a <br>, split between the title and the
//     subtitle, said in two sibling statements, with «e sim», «mas um», «não se trata de», «como
//     também» or «mais do que», and in English («It's not X, it's Y», «More than X, they are Y»,
//     «Not only X, but also Y») -- each pointed at once; a «mas» followed by a verb, two cards and
//     two rows are not the formula;
//   - THE WORD AS THE BROWSER PAINTS IT (#333): a tag that cuts a word (35<span>k</span>), a <wbr>,
//     hidden, display:none, visibility:hidden, noscript and an svg's title and desc leave the slide
//     at the line, quiet; boxes glued in the source (twelve .tag, a .tag beside text, the small of a
//     .node, which the kit paints as a block) are as many words as boxes, and the slide one over. The render ruler's own proof holds the two counts to
//     each other on a painted deck (rulers/slide-words.proof.cjs); the title and subtitle repairs
//     call 44 and 95 a density, and leave the line to the render check;
//   - THE REVIEW OF #333: the kit's `.rows > *` is a child, so the <b> inside a cell of a .rows runs on
//     with its text (the formula is pointed at, «Prazo: <b>30</b>d» stays two words); a span with
//     display:block in its style attribute is a line of its own, never glued to the text beside it
//     (the slide one over), yet one thought, as a <br> is (the two-tone statement keeps its formula);
//     in English an article opens the Y only after «but» («If the build is not green, the deploy
//     stops», «This is not optional, and the auditors will check it» are quiet), and «mais que 40»
//     and «more than 40» are a quantity;
//   - the exit code is 0 with hints, and the result has check.json's shape: deck, count,
//     verdict, rulers, document and slides, every entry naming ruler, slide, place and
//     measure, and failures always empty;
//   - with the browser hidden from the process (PATH holding only python3, HOME empty,
//     CHROME_BIN unset) the count still runs and finds the same hints -- and the render
//     check, run under that same environment, must say it found no browser (exit 3), or
//     the browser was not hidden and the case proves nothing;
//   - the two decks the owner approved count clean: the kit-examples deck, joined from the skill's
//     kit/examples by compose-kit-examples.cjs, and decks/context-economy. An approved slide
//     pointed at means the limit or the pattern is wrong, not the slide.
// For each approved deck it prints the longest title, subtitle and slide, with the slide
// that holds it: the margin the limits keep over what was approved.
//
// IT RUNS NO BROWSER, so it can be run by hand beside a suite that renders.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');
const WORKBENCH = path.resolve(__dirname, '..');
const COUNTER = path.resolve(process.argv[2] || path.join(SKILL, 'count.py'));
const RENDER_CHECK = path.join(SKILL, 'check.cjs');
const RULERS = ['title-length', 'subtitle-length', 'slide-words', 'ready-contrast'];
// The line the render check's slide-words draws: count.py must draw the same one.
const { WORDS_MAX } = require(path.join(SKILL, 'rulers', 'slide-words.cjs'));

const words = (n) => Array.from({ length: n }, (_, i) => ['a', 'sessão', 'lê', 'o', 'arquivo'][i % 5]).join(' ');

// One slide per case. The texts at the limits were measured: 44, 95 and 110 exactly.
const PLANTED = `<title>A contagem plantada</title>
<section class="slide" data-head="01 · No limite">
<h2 class="title">Delegando, a mediana caiu de 145k para 104k.</h2>
<p class="subtitle">Antes de editar, a sessão explora: lê arquivos, roda comandos e só decide o que ler em seguida.</p>
<div class="body"><p>O título tem 44 caracteres e o subtítulo, 95.</p></div>
<aside class="notes">Os dois estão no limite, e o limite não aponta.</aside>
</section>
<section class="slide" data-head="02 · Título longo">
<h2 class="title">A primeira linha chega com 125k <span class="accent">tokens</span> na janela.</h2>
<div class="body"><p>Corpo curto.</p></div>
<aside class="notes">O título passa de 44.</aside>
</section>
<section class="slide" data-head="03 · Subtítulo longo">
<h2 class="title">A sessão explora.</h2>
<p class="subtitle">Antes de editar, a sessão explora na própria janela: lê arquivos, roda comandos e decide o que ler a seguir.</p>
<aside class="notes">O subtítulo passa de 95.</aside>
</section>
<section class="slide" data-head="04 · Cento e dez">
<div class="body"><p>${words(WORDS_MAX)}</p></div>
<figure class="chart"><script type="application/json">
{"form": "bars", "about": "Palavras da declaração do gráfico, que o montador desenha e esta contagem não lê", "data": [["Uma barra com rótulo comprido", 1], ["Outra barra com rótulo comprido", 2]]}
</script></figure>
<aside class="notes">${words(25)}</aside>
</section>
<section class="slide" data-head="05 · Cento e onze">
<div class="body"><p>${words(WORDS_MAX - 3)}</p><div class="stack gap-8"><span class="t-26">Cento e dez</span><span class="p-20 mute">palavras.</span></div></div>
<aside class="notes">Uma palavra acima do limite: duas peças de uma pilha são duas linhas, e «dez» e «palavras» duas palavras.</aside>
</section>
<section class="slide" data-head="06 · No título">
<h2 class="title">O prazo não é o problema. É a fila.</h2>
<aside class="notes">A fórmula no título.</aside>
</section>
<section class="slide" data-head="07 · No subtítulo">
<h2 class="title">O relatório da sessão.</h2>
<p class="subtitle">É mais do que um relatório, é um mapa da sessão.</p>
<aside class="notes">A fórmula no subtítulo.</aside>
</section>
<section class="slide" data-head="08 · No corpo">
<h2 class="title">O que a medição cobre.</h2>
<div class="body"><div class="card"><p>Não só mede o gasto, mas também a janela.</p></div></div>
<aside class="notes">A fórmula no corpo.</aside>
</section>
<section class="slide" data-head="09 · Na fala">
<h2 class="title">O ganho veio do método.</h2>
<aside class="notes">Não é sobre a ferramenta, é sobre o método.</aside>
</section>
<section class="slide" data-head="10 · O que não é a fórmula">
<p class="t-statement">O slide é a parte fácil. <span class="tone-2">Difícil é ter uma história que ele prove.</span></p>
<div class="body"><span>O tique «Não é X, é Y» aparece 3 vezes mais.</span><span>A suíte não é rápida, mas mede tudo.</span></div>
<div class="body"><div>Isto não é</div><div>é outro card</div></div>
<div class="body"><span>Não é lento, mas mede tudo.</span><span>It's not slow, but it measures everything.</span><span>Mais de 40 equipes usam, é verdade.</span></div>
<aside class="notes">Um contraste que diz algo do assunto fica.</aside>
</section>
<section class="slide" data-head="11 · Quebra no meio">
<div class="body bare center"><h1 class="t-statement">Não é o modelo.<br>É o contexto.</h1></div>
<aside class="notes">A fórmula partida por um br.</aside>
</section>
<section class="slide" data-head="12 · E sim">
<h2 class="title">Não é um deck, e sim um argumento.</h2>
<div class="body"><p>x</p></div>
<aside class="notes">A fórmula com «e sim».</aside>
</section>
<section class="slide" data-head="13 · Título e subtítulo">
<h2 class="title">Não é sobre velocidade.</h2>
<p class="subtitle">É sobre custo.</p>
<div class="body"><p>x</p></div>
<aside class="notes">A fórmula partida entre o título e o subtítulo.</aside>
</section>
<section class="slide" data-head="14 · Mas">
<h2 class="title">Não é um deck, mas um argumento.</h2>
<div class="body"><p>x</p></div>
<aside class="notes">A fórmula com «mas» e o substantivo.</aside>
</section>
<section class="slide" data-head="15 · Não se trata">
<h2 class="title">Não se trata de velocidade, mas de custo.</h2>
<div class="body"><p>x</p></div>
<aside class="notes">A fórmula com «não se trata de».</aside>
</section>
<section class="slide" data-head="16 · Como também">
<h2 class="title">Não só corta custo, como também acelera.</h2>
<div class="body"><p>x</p></div>
<aside class="notes">A fórmula com «como também».</aside>
</section>
<section class="slide" data-head="17 · Duas afirmações">
<div class="body bare center"><div class="t-statement">Não é o modelo.</div><div class="t-statement tone-2">É o contexto.</div></div>
<aside class="notes">A fórmula em duas afirmações irmãs.</aside>
</section>
<section class="slide" data-head="18 · Mais do que">
<h2 class="title">Mais do que um deck, é um argumento.</h2>
<div class="body"><p>x</p></div>
<aside class="notes">A fórmula sem o verbo antes do «mais».</aside>
</section>
<section class="slide" data-head="19 · Em inglês">
<h2 class="title">It's not about speed, it's about trust.</h2>
<p class="subtitle">This isn't just a login change, it's a security shift.</p>
<div class="body"><p>Passkeys are more than a feature, they are a platform.</p><p>Not only safer, but also faster.</p></div>
<aside class="notes">It's not a password problem. It's a phishing problem.</aside>
</section>
<section class="slide" data-head="20 · Palavra colada por tag">
<div class="body"><p>${words(WORDS_MAX - 11)} <span class="num">1</span>.slide${' 35<span class="mute">k</span>'.repeat(10)}</p></div>
<aside class="notes">Uma palavra que uma tag inline corta é uma palavra só, como o navegador pinta: no limite, calada.</aside>
</section>
<section class="slide" data-head="21 · Texto que não se pinta">
<div class="body"><p>${words(WORDS_MAX)}</p><p hidden>${words(5)}</p><p style="display:none">${words(5)}</p><p style="visibility: hidden">${words(5)}</p><noscript>${words(5)}</noscript></div>
<aside class="notes">Escondido, display none, visibility hidden e noscript não se pintam: no limite, calada.</aside>
</section>
<section class="slide" data-head="22 · Svg">
<div class="body"><p>${words(WORDS_MAX - 5)}</p><svg width="400" height="60" viewBox="0 0 400 60"><title>${words(5)}</title><desc>${words(5)}</desc><text x="0" y="30" font-size="20" fill="#8F8F8F">rótulo visível</text><text x="200" y="30" font-size="20" fill="#8F8F8F"><tspan>35</tspan><tspan fill="#FFFFFF">k</tspan></text><text x="300" y="30" font-size="20" fill="#8F8F8F">a b</text></svg></div>
<aside class="notes">O título e a descrição de um svg não se pintam, e dois tspan de um texto são uma palavra: no limite, calada.</aside>
</section>
<section class="slide" data-head="23 · Quebra opcional">
<div class="body"><p>${words(WORDS_MAX - 10)}${' micro<wbr>serviço'.repeat(10)}</p></div>
<aside class="notes">Um wbr não parte a palavra: no limite, calada.</aside>
</section>
<section class="slide" data-head="24 · Etiquetas coladas">
<div class="body"><p>${words(WORDS_MAX - 11)}</p><div>${'<span class="tag">a</span>'.repeat(12)}</div></div>
<aside class="notes">Doze etiquetas coladas na fonte são doze caixas pintadas, e doze palavras: uma acima do limite.</aside>
</section>
<section class="slide" data-head="25 · Caixa colada ao texto">
<div class="body"><p>${words(WORDS_MAX - 1)} <span class="tag">1</span>.slide</p></div>
<aside class="notes">Uma caixa do kit (inline-block) não corre junto do texto que a toca: «1» e «.slide» são duas palavras, e o slide, uma acima do limite.</aside>
</section>
<section class="slide" data-head="26 · Bloco do kit na linha">
<div class="body"><div class="node">${words(WORDS_MAX - 1)} fim<small>já</small></div></div>
<aside class="notes">O kit pinta o small de um .node como bloco: «fim» e «já» não se colam, e o slide fica uma acima do limite.</aside>
</section>
<section class="slide" data-head="27 · Ênfase numa célula de .rows">
<div class="body"><div class="rows"><div><span class="p-22">Não é <b>ferramenta</b>, é processo.</span></div></div></div>
<aside class="notes">A regra do kit é .rows > *: só o filho direto é bloco, e o b dentro da célula corre com o texto, como no card.</aside>
</section>
<section class="slide" data-head="28 · Palavra com ênfase numa célula de .rows">
<div class="body"><p>${words(WORDS_MAX - 2)}</p><div class="rows"><div><span class="p-22">Prazo: <b>30</b>d</span></div></div></div>
<aside class="notes">«30» e «d» não se partem: «Prazo:» e «30d», duas palavras, e o slide no limite, calado.</aside>
</section>
<section class="slide" data-head="29 · Bloco por estilo inline">
<div class="body"><p>${words(WORDS_MAX - 5)}</p><div class="card"><span class="t-20" style="display:block">Custo</span>R$ 4 mil por mês</div></div>
<aside class="notes">Um span com display:block pinta uma linha própria: «Custo» e «R» não se colam, são seis palavras, e o slide, uma acima do limite.</aside>
</section>
<section class="slide" data-head="30 · Inglês e português que não são a fórmula">
<div class="body"><p>If the build is not green, the deploy stops.</p><p>When the cache is not warm, a request takes 2 s.</p><p>This is not new, the first version shipped in 2019.</p><p>This is not optional, and the auditors will check it.</p><p>More than 40 teams use it, it's the default now.</p><p>Mais que 40 equipes usam, é o padrão.</p><p>Se o build não é verde, o deploy para.</p></div>
<aside class="notes">A condicional, o aposto e a contagem não são o contraste pronto: sem «but» o artigo não abre o Y, e «and» não o liga.</aside>
</section>
<section class="slide" data-head="31 · Em inglês, com but">
<h2 class="title">It's not a deck, but an argument.</h2>
<div class="body"><p>x</p></div>
<aside class="notes">O «but» com artigo é a fórmula em inglês.</aside>
</section>
<section class="slide" data-head="32 · Afirmação em dois tons, com a segunda em bloco">
<div class="body bare center"><p class="t-statement">Não é o modelo. <span class="tone-2" style="display:block">É o contexto.</span></p></div>
<aside class="notes">Uma quebra de linha por estilo parte a afirmação em duas linhas, como um br, e a fórmula segue sendo a fórmula.</aside>
</section>
`;

// What the planted source must yield, written by hand from the slides above.
const EXPECTED = [
  { slide: 2, ruler: 'title-length', place: 'A primeira linha chega com 125k tokens na janela.', measure: /\b49 characters\b/ },
  { slide: 3, ruler: 'subtitle-length', place: 'Antes de editar, a sessão explora na própria janela: lê arquivos, roda comandos e decide o que ler a seguir.', measure: /\b108 characters\b/ },
  { slide: 5, ruler: 'slide-words', place: 'the slide', measure: new RegExp(`\\b${WORDS_MAX + 1} words\\b`) },
  { slide: 24, ruler: 'slide-words', place: 'the slide', measure: new RegExp(`\\b${WORDS_MAX + 1} words\\b`) },
  { slide: 25, ruler: 'slide-words', place: 'the slide', measure: new RegExp(`\\b${WORDS_MAX + 1} words\\b`) },
  { slide: 26, ruler: 'slide-words', place: 'the slide', measure: new RegExp(`\\b${WORDS_MAX + 1} words\\b`) },
  { slide: 6, ruler: 'ready-contrast', place: 'não é o problema. É a fila.', where: 'title' },
  { slide: 7, ruler: 'ready-contrast', place: 'É mais do que um relatório, é um mapa da sessão.', where: 'subtitle' },
  { slide: 8, ruler: 'ready-contrast', place: 'Não só mede o gasto, mas também a janela.', where: 'body' },
  { slide: 9, ruler: 'ready-contrast', place: 'Não é sobre a ferramenta, é sobre o método.', where: 'notes' },
  { slide: 11, ruler: 'ready-contrast', place: 'Não é o modelo. É o contexto.', where: 'body' },
  { slide: 12, ruler: 'ready-contrast', place: 'Não é um deck, e sim um argumento.', where: 'title' },
  { slide: 13, ruler: 'ready-contrast', place: 'Não é sobre velocidade. É sobre custo.', where: 'title and subtitle' },
  { slide: 14, ruler: 'ready-contrast', place: 'Não é um deck, mas um argumento.', where: 'title' },
  { slide: 15, ruler: 'ready-contrast', place: 'Não se trata de velocidade, mas de custo.', where: 'title' },
  { slide: 16, ruler: 'ready-contrast', place: 'Não só corta custo, como também acelera.', where: 'title' },
  { slide: 17, ruler: 'ready-contrast', place: 'Não é o modelo. É o contexto.', where: 'body' },
  { slide: 18, ruler: 'ready-contrast', place: 'Mais do que um deck, é um argumento.', where: 'title' },
  // The formula in English (#333): the same five forms the Portuguese table lists, one hint each.
  { slide: 19, ruler: 'ready-contrast', place: "It's not about speed, it's about trust.", where: 'title' },
  { slide: 19, ruler: 'ready-contrast', place: "This isn't just a login change, it's a security shift.", where: 'subtitle' },
  { slide: 19, ruler: 'ready-contrast', place: 'Passkeys are more than a feature, they are a platform.', where: 'body' },
  { slide: 19, ruler: 'ready-contrast', place: 'Not only safer, but also faster.', where: 'body' },
  { slide: 19, ruler: 'ready-contrast', place: "It's not a password problem. It's a phishing problem.", where: 'notes' },
  // The ready contrast with an emphasis in the cell of a .rows (the kit's rule is .rows > *: a child, not a descendant),
  // a block painted by a style attribute, and the English «but» with an article.
  { slide: 27, ruler: 'ready-contrast', place: 'Não é ferramenta, é processo.', where: 'body' },
  { slide: 29, ruler: 'slide-words', place: 'the slide', measure: new RegExp(`\\b${WORDS_MAX + 1} words\\b`) },
  { slide: 31, ruler: 'ready-contrast', place: "It's not a deck, but an argument.", where: 'title' },
  { slide: 32, ruler: 'ready-contrast', place: 'Não é o modelo. É o contexto.', where: 'body' },
];

const failures = [];
function verdict(ok, message, repair) {
  console.log(ok ? `   ✓ ${message}` : `   ✗ ${message}\n     → ${repair}`);
  if (!ok) failures.push(message);
  return ok;
}

if (!fs.existsSync(COUNTER)) {
  console.log(`   ✗ no counter at ${COUNTER}\n     → put count.py in the skill, or point this check at one`);
  console.log('check-count: RED');
  process.exit(1);
}
const scratch = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'check-count-'));

function count(source, { python = 'python3', env = process.env } = {}) {
  const out = fs.mkdtempSync(path.join(scratch, 'out-'));
  const r = spawnSync(python, [COUNTER, source, out], { encoding: 'utf8', env });
  const file = path.join(out, 'count.json');
  let result = null;
  try { result = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* reported below */ }
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}`, result };
}

function entries(result, list) {
  return [...result.document[list], ...result.slides.flatMap((s) => s[list])];
}

const show = (e) => `${e.ruler} · slide ${e.slide} · ${e.place} · ${e.measure}`;
const sameKeys = (o, keys) => o && typeof o === 'object' && keys.every((k) => k in o);

// THE SHAPE: what check.cjs writes into check.json and what its reader walks.
function shaped(result) {
  const problems = [];
  if (!sameKeys(result, ['deck', 'count', 'verdict', 'rulers', 'document', 'slides'])) return ['the top level lacks deck, count, verdict, rulers, document or slides'];
  if (!sameKeys(result.verdict, ['failures', 'hints'])) problems.push('verdict lacks failures or hints');
  if (!sameKeys(result.document, ['failures', 'hints'])) problems.push('document lacks failures or hints');
  if (!Array.isArray(result.slides) || result.slides.length !== result.count) problems.push(`slides has ${result.slides && result.slides.length} entries for count ${result.count}`);
  if (problems.length) return problems;
  result.slides.forEach((s, i) => {
    if (s.n !== i + 1 || !Array.isArray(s.failures) || !Array.isArray(s.hints)) problems.push(`slide ${i + 1} is not { n, failures, hints }`);
  });
  for (const r of result.rulers) {
    if (!sameKeys(r, ['name', 'output', 'repair']) || r.output !== 'hint' || !String(r.repair).trim()) problems.push(`ruler ${r.name} is not { name, output: 'hint', repair }`);
  }
  const names = result.rulers.map((r) => r.name);
  for (const want of RULERS) if (!names.includes(want)) problems.push(`no ruler named ${want}`);
  const all = entries(result, 'hints');
  for (const e of all) {
    const keys = Object.keys(e).sort().join(',');
    if (keys !== 'measure,place,ruler,slide') problems.push(`an entry has keys ${keys}`);
    if (!names.includes(e.ruler)) problems.push(`an entry names ruler ${e.ruler}, absent from rulers`);
  }
  result.slides.forEach((s) => s.hints.forEach((e) => { if (e.slide !== s.n) problems.push(`slide ${s.n} holds an entry for slide ${e.slide}`); }));
  if (entries(result, 'failures').length || result.verdict.failures !== 0) problems.push('a failure was listed: the count only hints');
  if (result.verdict.hints !== all.length) problems.push(`verdict says ${result.verdict.hints} hint(s), the lists hold ${all.length}`);
  return problems;
}

function planted(run, label, repair) {
  if (!verdict(run.code === 0, `${label}: exit 0 with hints (exit ${run.code})`,
    `${repair}${run.out ? `\n       it said: ${run.out.trim().split('\n').slice(-3).join(' | ')}` : ''}`)) return;
  if (!verdict(run.result, `${label}: count.json written`, 'make count.py write count.json into the out-dir it is given')) return;
  const problems = shaped(run.result);
  if (!verdict(!problems.length, `${label}: count.json has check.json's shape`,
    `give count.json the shape of check.json -- deck, count, verdict, rulers, document, slides[{ n, failures, hints }], every entry { ruler, slide, place, measure }: ${problems.slice(0, 4).join('; ')}`)) return;
  // The 44 and the 95 are the longest the owner approved, not the line the render holds (it holds about
  // 55 and 105, by the text): the repair must not promise a line, which only the render check measures (#333).
  const limits = run.result.rulers.filter((r) => ['title-length', 'subtitle-length'].includes(r.name));
  verdict(limits.length === 2 && limits.every((r) => !/so it holds one line/.test(r.repair) && /render check/.test(r.repair)),
    `${label}: the title and subtitle repairs call the limit a density, and leave the line to the render check`,
    'make the repair of title-length and subtitle-length say 44 and 95 are the density of the approved slides, and that whether a line holds is for the render check (title-one-line) to say, never «so it holds one line»');
  const found = entries(run.result, 'hints');
  // A slide may hold several hints of one ruler (the English slide holds five): each want is
  // matched by its slide, its ruler, where it sits and its excerpt, and must be told once.
  const matches = (e, w) => e.slide === w.slide && e.ruler === w.ruler && e.place.includes(w.place)
    && (!w.where || e.place.startsWith(w.where)) && (!w.measure || w.measure.test(e.measure));
  for (const want of EXPECTED) {
    const hit = found.filter((e) => e.slide === want.slide && e.ruler === want.ruler);
    const what = want.where ? `the formula in the ${want.where}` : want.ruler;
    const located = found.filter((e) => matches(e, want));
    verdict(located.length === 1, `${label}: slide ${want.slide} · ${what} pointed at, with its excerpt`,
      hit.length
        ? `make count.py point at slide ${want.slide} once, its place carrying ${want.where ? `«${want.where}» and ` : ''}«${want.place}»${want.measure ? ` and its measure ${want.measure}` : ''}; it gave ${hit.map(show).join(' | ')}`
        : `make count.py point ${want.ruler} at slide ${want.slide}: ${want.where ? `«${want.place}» in the ${want.where} is the ready contrast` : `«${want.place}» is over the limit`}`);
  }
  const extra = found.filter((e) => !EXPECTED.some((w) => matches(e, w)));
  verdict(!extra.length, `${label}: nothing else pointed at -- not 44, 95 or 110 exactly, not a note's or a chart's words, not a quoted formula, a plain negation, two cards or the slide-08 contrast`,
    `make count.py leave these alone: ${extra.map(show).join(' | ')}`);
  const lines = run.out.split('\n').filter((l) => l.startsWith('hint · '));
  verdict(lines.length === found.length && EXPECTED.every((w) => lines.some((l) => l.includes(`slide ${w.slide}`) && l.includes(w.place))),
    `${label}: the terminal prints every hint with its slide and excerpt`,
    'make count.py print each hint as check.cjs does -- «hint · <ruler> · slide N · <place> · <measure>», with the repair below each ruler');
}

// The machine without a browser: only python3 on the PATH, an empty HOME, no CHROME_BIN.
function withoutBrowser() {
  const bare = fs.mkdtempSync(path.join(scratch, 'no-browser-'));
  const bin = path.join(bare, 'bin');
  const home = path.join(bare, 'home');
  fs.mkdirSync(bin);
  fs.mkdirSync(home);
  const python = spawnSync('python3', ['-c', 'import sys; print(sys.executable)'], { encoding: 'utf8' }).stdout.trim();
  fs.symlinkSync(python, path.join(bin, 'python3'));
  return { python: path.join(bin, 'python3'), env: { PATH: bin, HOME: home, LANG: 'C.UTF-8', TMPDIR: os.tmpdir() } };
}

console.log('── the planted source');
const source = path.join(scratch, 'planted', 'source.html');
fs.mkdirSync(path.dirname(source));
fs.writeFileSync(source, PLANTED);
planted(count(source), 'planted',
  'make count.py exit 0 whenever it counted: a hint never moves the exit code, and only a missing source (2) or a broken count (4) may');

console.log('── the planted source, with the browser hidden from the process');
const bare = withoutBrowser();
const control = spawnSync(process.execPath, [RENDER_CHECK, source], { encoding: 'utf8', env: bare.env });
if (verdict(control.status === 3, `hidden: the render check, in the same environment, finds no browser (exit ${control.status})`,
  'hide the browser from the environment this check builds: the render check still found one, so this case proves nothing')) {
  planted(count(source, bare), 'no browser',
    'make count.py run on a machine with no browser: it reads the source and nothing else, and looks for no Chrome');
}

console.log('── the approved decks');
const kitExamples = path.join(scratch, 'kit-examples');
const composed = spawnSync(process.execPath, [path.join(__dirname, 'compose-kit-examples.cjs'), kitExamples], { encoding: 'utf8' });
const approved = [['decks/context-economy', path.join(WORKBENCH, 'decks', 'context-economy', 'source.html')]];
if (verdict(composed.status === 0, 'the kit-examples deck joined from kit/examples', `fix compose-kit-examples.cjs first: ${(composed.stdout || '').trim().split('\n').slice(-2).join(' | ')}`)) {
  approved.unshift(['decks/kit-examples', path.join(kitExamples, 'source.html')]);
}
for (const [name, file] of approved) {
  const run = count(file);
  if (!verdict(run.code === 0 && run.result && !shaped(run.result).length, `${name}: counted, exit 0, count.json in check.json's shape`,
    `make count.py count ${name} and write count.json (exit ${run.code}): ${run.out.trim().split('\n').slice(-2).join(' | ')}`)) continue;
  const found = entries(run.result, 'hints');
  verdict(!found.length, `${name}: ${run.result.count} approved slides, no hint`,
    `make count.py count ${name} clean -- an approved slide pointed at means the limit or the pattern is wrong: raise the limit to the approved value and say which slide set it, or narrow the pattern to the formula. It gave: ${found.map(show).join(' | ')}`);
  if (name === 'decks/kit-examples') {
    const eight = run.result.slides[7];
    verdict(eight && !eight.hints.length, 'decks/kit-examples: slide 08, «O slide é a parte fácil. Difícil é ter uma história que ele prove.», not pointed at',
      'make count.py leave the kit-examples deck\'s slide 08 alone: its contrast says something of the subject, and the formula is «não é X, é Y»');
  }
  const longest = (key) => run.result.slides.reduce((best, s) => ((s.counted && s.counted[key]) > (best.counted ? best.counted[key] || 0 : 0) ? s : best), {});
  const margin = ['title', 'subtitle', 'words'].map((key) => {
    const s = longest(key);
    return s.n ? `${key} ${s.counted[key]} (slide ${String(s.n).padStart(2, '0')})` : `${key} none`;
  });
  console.log(`     longest: ${margin.join(', ')} -- limits 44, 95, 110`);
}

fs.rmSync(scratch, { recursive: true, force: true });

if (failures.length) {
  console.log(`check-count: RED -- ${failures.length} failed`);
  process.exit(1);
}
console.log('check-count: green -- the source counted without a browser, every hint at its slide, the approved decks clean');
