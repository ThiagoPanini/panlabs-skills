// The proof of the out-of-frame ruler (#285, #312): what passes the 1280 x 720 frame, what
// a box cuts, what runs out of the box that holds it, and what an svg cuts or lets out of
// the frame are failures that name the slide and the piece.
//
// THE FOUR FIRST CASES (#285), one per measure: a box on slide 2 that runs past the
// frame's right edge, a box on slide 3 one line tall holding three, and an SVG text on
// slide 4 set below its own svg. And one case that must stay clean, the reason the text is
// measured on the ink: a 72 px figure at the top of an svg on slide 6, its line box above
// the svg and every glyph inside.
//
// THREE MORE PLANTS (#314, C-021) carry the text a stylesheet writes, which is no node and no
// element: a ::after label that runs past the frame (slide 15), one placed under its card (16), and a
// ::before label inside its card and inside the frame, which stays quiet (17).
//
// THE CROWD (#312, C-016 and C-035): a box's own size says nothing about the text it
// holds, nor about what an svg draws. One deck carries a plant per slide, rendered once:
// the lines and words that pass the frame or their own box (a .source line, a nowrap
// paragraph, a long identifier in a card, a card and a flow node with a height that
// holds less than their text, a big number wider than its column), and the svg's
// pieces (a label turned -90 deg, a shape larger than its svg, a wire that leaves the
// frame). After them, slides that must stay quiet: a line that passes its box only into
// the slide margin (text-margin's, a hint), and an svg whose turned label, shapes and
// wire all stay in.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { rulerCase, conclude, plantInSlide, changeSlide, reporter, renderCheck, entriesOf, gist, SKILL, SMOKE } = require('../proof_driver.cjs');

// The case that must not accuse: planted, checked, and nothing from the ruler on its
// slide, with the check exiting 0.
function quietCase({ ruler, defect, plant, slide }) {
  const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `${ruler}-quiet-`));
  const failures = [];
  const check = (ok, message, repair) => {
    console.log(ok ? `   ✓ ${message}` : `   ✗ ${message}\n     → ${repair}`);
    if (!ok) failures.push(message);
    return ok;
  };
  const real = fs.readFileSync(SMOKE, 'utf8');
  console.log(`   planting, to stay quiet: ${defect}`);
  const planted = plant(real);
  if (check(planted !== real, 'planted: the source carries the case', `make the plant in ${ruler}.proof.cjs change the source it returns`)) {
    const run = renderCheck(SKILL, path.join(dir, 'planted'), planted);
    const noise = [...entriesOf(run.result, 'failures'), ...entriesOf(run.result, 'hints')].filter((e) => e.ruler === ruler && e.slide === slide);
    check(run.result && !noise.length && run.code === 0,
      `quiet: ${ruler} lists nothing on slide ${slide}, and the check exits ${run.code}`,
      run.result
        ? `measure rulers/${ruler}.cjs on the ink, not the line box: it accused ${noise.slice(0, 2).map((e) => `${e.place} ${e.measure}`).join('; ')}`
        : `make check.cjs finish and write photos/check.json: ${String(run.out).trim().split('\n').slice(-3).join(' | ')}`);
  }
  return failures;
}

// One slide of the crowd deck: slide n of the smoke deck with its body replaced by `html`
// (its opening tag, so its ground, stays), or, past the last one, a slide added at the end.
function crowdSlide(source, n, html) {
  const body = `\n${html}\n<aside class="notes">Fala de teste.</aside>\n</section>`;
  const count = (source.match(/<section class="slide/g) || []).length;
  if (n > count) return `${source}\n<section class="slide" data-head="Planta ${n}">${body}\n`;
  return changeSlide(source, n, (slide) => slide.replace(/(<section[^>]*>)[\s\S]*<\/section>$/, (_, open) => `${open}${body}`));
}

const CARDS = '<div class="card"><span class="t-34">Um</span></div><div class="card"><span class="t-34">Dois</span></div><div class="card"><span class="t-34">Três</span></div>';
const LAST_DIGIT = 'Eletrificados leves emplacados, por marca e modelo · ABVE, via A Tarde, Mecânica Online e eixos · lido em 30.11.2026 · e mais um trecho';
const WORD = 'check_render_proof_plants_the_defect_and_asserts_the_red_names_its_fix';

// One plant per slide, in slide order. `measure` is what the entry must say; a plant with
// `quiet` must draw no entry from the ruler at all; `place`, when given, is the box that
// must be named.
const CROWD = [
  { slide: 2, defect: 'a .source line of 190 characters, nowrap by the kit, runs off the right of the frame',
    html: `<h2 class="title">Linha de fonte longa.</h2><div class="body grid cols-3">${CARDS}</div><p class="source">Fonte · Relatório anual de engenharia de plataforma, edição revista e ampliada, com os números do terceiro trimestre de 2026 conferidos contra o painel interno e contra a planilha do time de dados</p>`,
    measure: /runs \d+(\.\d)? px past its box, \d+(\.\d)? px past the 1280 x 720 frame/ },
  { slide: 3, defect: 'a p.nowrap sentence passes the frame',
    html: '<h2 class="title">Parágrafo numa linha só.</h2><div class="body center"><p class="p-22 nowrap">A sessão típica lia o fluxo de trabalho inteiro, os dois arquivos da skill, os dois roteiros de teste e a especificação inteira antes de escrever a primeira linha de código do ticket.</p></div>',
    measure: /runs \d+(\.\d)? px past its box, \d+(\.\d)? px past the 1280 x 720 frame/ },
  { slide: 4, defect: 'a mono identifier without a break crosses its card into the next',
    html: `<h2 class="title">Identificador sem quebra.</h2><div class="body grid cols-3"><div class="card"><span class="t-34">Prova</span><span class="p-17 mono">${WORD}</span></div><div class="card"><span class="t-34">Régua</span></div><div class="card"><span class="t-34">Deck</span></div></div>`,
    measure: /runs \d+(\.\d)? px past its box \(/ },
  { slide: 5, defect: 'a card given a height holds less than its text, which falls out of its bottom',
    html: '<h2 class="title">Texto que não cabe no card.</h2><div class="body center"><div class="grid cols-3" style="height:120px"><div class="card"><span class="t-24">Reconhecimento</span><span class="p-17 mute">O reconhecimento sai da janela principal e volta como um resumo curto, com teto declarado, de modo que a sessão só lê em fatia estreita o que o resumo nomeia e deixa de fora todo o resto do repositório, que antes entrava inteiro antes da primeira linha escrita pela sessão.</span></div><div class="card"><span class="t-24">Leitura</span></div><div class="card"><span class="t-24">Escrita</span></div></div></div>',
    measure: /runs \d+(\.\d)? px past its box \(/, place: /^div\.card/ },
  { slide: 6, defect: 'a flow node of a fixed height holds less than its text',
    html: '<h2 class="title">Texto que não cabe no nó.</h2><div class="body center"><div class="flow" style="height:48px"><div class="node">Ler o material inteiro que o pedido aponta e separar o que é fato do que é opinião de quem escreveu</div><i class="arrow"></i><div class="node">Decidir</div><i class="arrow"></i><div class="node">Construir</div></div></div>',
    measure: /runs \d+(\.\d)? px past its box \(/, place: /^div\.node/ },
  { slide: 7, defect: 'the third of three big numbers is wider than its column',
    html: '<h2 class="title">Número maior que a coluna.</h2><div class="body center"><div class="figures"><div><div class="t-num-xl nowrap" style="font-size:128px">12</div><p class="p-20 mute">um</p></div><div><div class="t-num-xl nowrap" style="font-size:128px">48</div><p class="p-20 mute">dois</p></div><div><div class="t-num-xl nowrap accent" style="font-size:128px">2.600</div><p class="p-20 mute">três</p></div></div></div>',
    measure: /runs \d+(\.\d)? px past its box \(/ },
  { slide: 8, defect: 'a 90-character word in the last card of four passes the frame',
    html: `<h2 class="title">Palavra sem ponto de quebra.</h2><div class="body grid cols-4"><div class="card"><span class="t-34">Um</span></div><div class="card"><span class="t-34">Dois</span></div><div class="card"><span class="t-34">Três</span></div><div class="card"><span class="p-17">${WORD}_and_a_few_more_words_to_pass_ninety</span></div></div>`,
    measure: /runs \d+(\.\d)? px past its box, \d+(\.\d)? px past the 1280 x 720 frame/ },
  { slide: 9, defect: 'an axis label turned -90 deg is longer than the svg is tall',
    html: '<h2 class="title">Rótulo girado num svg.</h2><div class="body center"><svg width="300" height="200" viewBox="0 0 300 200" style="border:1px solid var(--rule)"><text transform="rotate(-90 40 190)" x="40" y="190" font-size="20" fill="currentColor">rótulo do eixo comprido demais</text></svg></div>',
    measure: /ink \d+(\.\d)? px past its svg/ },
  { slide: 10, defect: 'a bar and a circle are larger than the svg that cuts them',
    html: '<h2 class="title">Barra maior que o svg.</h2><div class="body center"><svg width="300" height="200" viewBox="0 0 300 200" style="border:1px solid var(--rule)"><rect x="40" y="-80" width="60" height="280" fill="var(--bar)"></rect><rect x="140" y="60" width="60" height="140" fill="var(--bar)"></rect><circle cx="290" cy="100" r="40" fill="var(--accent)"></circle></svg></div>',
    measure: /shape \d+(\.\d)? px past its svg/ },
  { slide: 11, defect: 'a wire runs to x 1260 of a diagram that sits against the margin, and leaves the frame',
    html: '<h2 class="title">Ligação que sai do quadro.</h2><div class="body center"><div class="diagram" style="width:1152px;height:300px"><svg class="wires" aria-hidden="true"><path class="arrowhead" d="M900 60 H1260 V240 H900"></path></svg><div class="node" style="left:700px;top:20px;width:200px;height:80px">Origem</div><div class="node" style="left:700px;top:200px;width:200px;height:80px">Destino</div></div></div>',
    measure: /\d+(\.\d)? px past the 1280 x 720 frame/ },
  { slide: 12, defect: 'the source line of a real critique (K2 slide 04): it ends a few px past the frame, cutting its last digit, and the check once said 0 failures',
    html: `<h2 class="title">Linha de fonte no fio do quadro.</h2><div class="body grid cols-3">${CARDS}</div><p class="source">${LAST_DIGIT}</p>`,
    measure: /runs \d+(\.\d)? px past its box, [1-9](\.\d)? px past the 1280 x 720 frame/ },
  { slide: 13, quiet: true, defect: 'a source line about 22 px past its box, into the slide margin and inside the frame (text-margin points at it, a hint)',
    html: `<h2 class="title">Linha na margem.</h2><div class="body grid cols-3">${CARDS}</div><p class="source">Fonte · Relatório anual de engenharia de plataforma, edição revista e ampliada, com os números de 2026 conferidos no painel interno</p>` },
  { slide: 14, quiet: true, defect: 'a label turned -90 deg, bars and a circle that sit inside their svg, and a wire inside the frame',
    html: '<h2 class="title">Svg que cabe.</h2><div class="body center"><svg width="300" height="200" viewBox="0 0 300 200" style="border:1px solid var(--rule)"><text transform="rotate(-90 24 150)" x="24" y="150" font-size="16" fill="currentColor">rótulo curto</text><rect x="60" y="40" width="60" height="160" fill="var(--bar)"></rect><rect x="140" y="80" width="60" height="120" fill="var(--bar)"></rect><circle cx="250" cy="100" r="40" fill="var(--accent)"></circle></svg><div class="diagram" style="width:600px;height:120px"><svg class="wires" aria-hidden="true"><path class="arrowhead" d="M200 60 H400"></path></svg><div class="node" style="left:0;top:20px;width:200px;height:80px">A</div><div class="node" style="left:400px;top:20px;width:200px;height:80px">B</div></div></div>' },
  { slide: 15, defect: 'a ::after label of 22 px, nowrap and generated by the stylesheet, runs past the right of the frame: no node and no element to measure, only the slide scrolls (#314)',
    html: '<h2 class="title">Texto gerado que sai do quadro.</h2><div class="body grid cols-3">' + CARDS + '</div><style>.pl-after{position:absolute;left:1000px;top:420px;width:10px;height:10px}.pl-after::after{position:absolute;left:0;top:0;content:"rótulo gerado que passa da borda direita do quadro";font-size:22px;white-space:nowrap}</style><div class="pl-after"></div>',
    measure: /\d+(\.\d)? px past the 1280 x 720 frame/, place: /^div\.pl-after::after "rótulo gerado/ },
  { slide: 16, defect: 'a ::after line of 20 px, generated and placed 30 px under its card of 200 px, falls out of the bottom of it (#314)',
    html: '<h2 class="title">Texto gerado que cai do card.</h2><div class="body center"><div class="grid cols-3" style="height:200px"><div class="card" style="position:relative"><span class="t-24">Reconhecimento</span><style>.pl-fall::after{content:"linha gerada que cai para fora do card";position:absolute;left:24px;top:230px;font-size:20px;white-space:nowrap}</style><span class="pl-fall"></span></div><div class="card"><span class="t-24">Dois</span></div><div class="card"><span class="t-24">Três</span></div></div></div>',
    measure: /runs \d+(\.\d)? px past its box \(/, place: /^div\.card/ },
  { slide: 17, quiet: true, defect: 'a ::before label generated inside its card and inside the frame: generated text that stays where it belongs is not an accusation (#314)',
    html: '<h2 class="title">Texto gerado dentro do card.</h2><div class="body grid cols-3"><div class="card"><span class="t-34">Um</span><style>.pl-in::before{content:"01 · gerado dentro do card"}</style><span class="pl-in p-17 mute"></span></div><div class="card"><span class="t-34">Dois</span></div><div class="card"><span class="t-34">Três</span></div></div>' },
];

// All the plants in one deck, rendered once; each slide is held to its own plant.
function crowdCase() {
  const { failures, check } = reporter();
  const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'out-of-frame-crowd-'));
  let source = fs.readFileSync(SMOKE, 'utf8');
  for (const plant of CROWD) source = crowdSlide(source, plant.slide, plant.html);
  console.log(`   planting ${CROWD.filter((p) => !p.quiet).length} defects and ${CROWD.filter((p) => p.quiet).length} cases that stay quiet, on slides ${CROWD[0].slide} to ${CROWD[CROWD.length - 1].slide}`);
  const run = renderCheck(SKILL, dir, source);
  if (!check(Boolean(run.result), 'rendered: the crowd deck is assembled and checked', `make check.cjs finish and write photos/check.json: ${gist(run.out)}`)) return failures;
  const mine = entriesOf(run.result, 'failures').filter((e) => e.ruler === 'out-of-frame');
  for (const plant of CROWD) {
    const here = mine.filter((e) => e.slide === plant.slide);
    if (plant.quiet) {
      check(!here.length, `quiet, slide ${plant.slide}: ${plant.defect}`,
        `keep rulers/out-of-frame.cjs quiet here -- it accused ${here.slice(0, 2).map((e) => `${e.place} ${e.measure}`).join('; ')}`);
    } else {
      check(here.some((e) => plant.measure.test(String(e.measure)) && (!plant.place || plant.place.test(e.place))), `accused, slide ${plant.slide}: ${plant.defect}`,
        `make rulers/out-of-frame.cjs fail this slide with a measure matching ${plant.measure} (it said: ${JSON.stringify(here.slice(0, 2).map((e) => e.measure))})`);
    }
  }
  check(run.code === 1, `the check exits ${run.code} (expected 1: the plants are failures)`, 'make check.cjs exit 1 when out-of-frame fails a slide');
  return failures;
}

const failures = [
  ...rulerCase({
    ruler: 'out-of-frame',
    output: 'failures',
    defect: "a box on slide 2 runs past the frame's right edge",
    plant: (source) => plantInSlide(source, 2, '<div style="position:absolute; left:1200px; top:300px; width:160px; height:40px; background:currentColor"></div>'),
    expect: { slide: 2, measure: /\d+(\.\d)? px past the 1280 x 720 frame/ },
  }),
  ...rulerCase({
    ruler: 'out-of-frame',
    output: 'failures',
    defect: 'a box on slide 3 one line tall holds three',
    plant: (source) => plantInSlide(source, 3, '<div style="width:300px; height:24px; overflow:hidden"><p class="p-17">primeira linha<br>segunda linha<br>terceira linha</p></div>'),
    expect: { slide: 3, measure: /cuts its content: \d+x\d+ in a box of 300x24/ },
  }),
  ...rulerCase({
    ruler: 'out-of-frame',
    output: 'failures',
    defect: 'an SVG text on slide 4 is set below its own svg',
    plant: (source) => plantInSlide(source, 4, '<svg width="300" height="60" viewBox="0 0 300 60"><text x="0" y="110" font-size="20" fill="currentColor">vazou do svg</text></svg>'),
    expect: { slide: 4, measure: /ink \d+(\.\d)? px past its svg/ },
  }),
  ...quietCase({
    ruler: 'out-of-frame',
    defect: 'a 72 px figure at the top of an svg on slide 6, its line box above the svg and its ink inside',
    plant: (source) => plantInSlide(source, 6, '<svg width="400" height="120" viewBox="0 0 400 120"><text x="4" y="56" font-size="72" font-weight="600" fill="currentColor">125k</text></svg>'),
    slide: 6,
  }),
  ...crowdCase(),
];
conclude('out-of-frame', failures);
