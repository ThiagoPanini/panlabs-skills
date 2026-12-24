// Ruler: how a block of HTML text breaks into lines (#327). Six kinds, each a HINT: they
// are measures of how text reads, and the eye used to be the only one to catch them. Each
// is tuned on the 58 approved slides (context-economy and the kit's examples), where none
// of them fires. ORPHAN_SIZE and DASH_SIZE follow the kit's scale of #336, which took 3 px
// off the text inside cards, lists and tables: they sit 3 px under the sizes they were
// first tuned at (24 and 34), so the same roles stay measured (.t-26 now paints 23 px, and
// .t-34 31):
//   orphan   the last line of a block of text at ORPHAN_SIZE px or more holds one word, with
//            no <br> before it, in a block of ORPHAN_WORDS words or more. Below that size
//            the approved slides carry thirty-odd one-word last lines (the kit's 45, the
//            node captions of context-economy 06): the owner's reference, so it stays out
//   long     two measures, both for text at STATEMENT_SIZE px or more.
//            A .t-statement is judged by the kit's own word on how much it holds
//            (assets/kit/KIT.md, «Quanto texto cabe na afirmação»): six lines of 92 px on a slide with no
//            foot, STATEMENT_LINES, and five over the two-column foot, STATEMENT_LINES_UNDER_FOOT.
//            Every painted line of the statement counts, <br> included, and a second
//            block inside it (the tone-2 sentence set display:block) adds to the first,
//            because the room they share is the body's. At the kit's 92 px a statement
//            past that limit also fails body-overflow; this hint is for the statement set
//            smaller by hand, which still fits the body but not what the kit says it takes.
//            Any other block of that size (a quote, a closing, a cover, a part) is judged
//            by BLOCK_LINES: more than that many lines WRAPPED in a row. Lines the author
//            parts with <br> do not add up there: the approved closing stands in three
//            lines, one in the first block and two in the second. The kit says nothing of
//            how much these hold, and at their size two lines is what they are made for
//   number   a line that ends in a number, the next one starting with a unit or in lower
//            case, no <br> between: the number parted from what it counts («40 / unidades»)
//   dash     a dash glued between two letters at DASH_SIZE px or more («Viena–Roma»); a
//            range of numbers («100–400») is left alone
//   caps     a label in capitals broken BY HAND (a <br>) in the middle of a phrase: the line
//            before the break ends in a comma or in an article, preposition or conjunction.
//            Two facts on two lines («Turma de jornalistas / 15 minutos») end in neither,
//            and a label that wraps by itself in its column is not measured: kit example 43,
//            which the owner approved, carries one
//   phrase   a line of a block from PHRASE_SIZE px up to DISPLAY_SIZE that is not the last and
//            ends in a function word -- an article, a possessive, a preposition or a
//            conjunction («Pergunte com / quem ele está», «a sua / primeira»). The approved slides carried four, at 84 to 112 px, and were corrected
//            with the ruler (#327). From DISPLAY_SIZE up -- the cover at 196 px, the
//            transition at 232 -- the lines are broken by hand to fill the width, as
//            assets/kit/KIT.md asks of a cover, and the owner's approved cover is «Fora da /
//            janela.»: they stay with the eye, like a proper name parted in two
//
// A line is what the browser painted: each word's box is read, and the words that share a
// row are one line. The page only reads; judge holds the thresholds, so each is named here
// once, and exported for the proof to plant on either side of it.
const ORPHAN_SIZE = 21;
const ORPHAN_WORDS = 4;
const STATEMENT_SIZE = 84;
const STATEMENT_LINES = 6;
const STATEMENT_LINES_UNDER_FOOT = 5;
const BLOCK_LINES = 2;
const DASH_SIZE = 31;
const PHRASE_SIZE = 84;
const DISPLAY_SIZE = 150;
// What a line must not end on in large text: the articles, the possessives and
// demonstratives, the prepositions and the conjunctions of Portuguese and of English, in
// lower case, whole. A short list on purpose: every word on it is one a phrase cannot end on.
const FUNCTION_WORDS = new Set([
  'o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas',
  'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'por', 'pelo', 'pela', 'pelos', 'pelas',
  'para', 'pra', 'com', 'sem', 'sob', 'sobre', 'ao', 'aos', 'à', 'às', 'até', 'entre', 'e', 'ou', 'que', 'se',
  'meu', 'minha', 'meus', 'minhas', 'seu', 'sua', 'seus', 'suas', 'nosso', 'nossa', 'nossos', 'nossas',
  'este', 'esta', 'estes', 'estas', 'esse', 'essa', 'esses', 'essas', 'cada',
  'the', 'an', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from', 'and', 'or', 'but', 'into', 'than', 'as',
  'my', 'your', 'his', 'her', 'its', 'our', 'their', 'this', 'that', 'these', 'those', 'each',
]);
const UNIT = /^(%|mil|mi|bi|milhões|milhão|bilhões|k|km|kg|h|min|anos?|dias?|meses|pontos?|p\.p\.|unidades|pessoas|vezes|x)[.,;:]?$/i;

module.exports = {
  output: 'hint',
  repair: 'rewrite or re-measure the text so it breaks well: no word alone on the last line of a paragraph, a statement in at most six lines (five over a foot) and any other block of large text in two, the number on the line of what it counts, no dash glued between words, no line of large text ending on an article, a possessive, a preposition or a conjunction (tie it to the next word with a no-break space), and a capital label whole in one line',
  ORPHAN_SIZE,
  ORPHAN_WORDS,
  STATEMENT_SIZE,
  STATEMENT_LINES,
  STATEMENT_LINES_UNDER_FOOT,
  BLOCK_LINES,
  DASH_SIZE,
  PHRASE_SIZE,
  DISPLAY_SIZE,

  // In the page: each block of text on the slide with its lines -- the words of the line,
  // how many are words, whether a <br> opens it, and its size. A block inside a .t-statement
  // carries the number of that statement on the slide (statement), and the slide says
  // whether a foot sits under its body (foot): the kit's count of lines depends on both.
  inSlide: function (slide) {
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    const place = (r) => ({ l: (r.left - bound.left) / scale, r: (r.right - bound.left) / scale, t: (r.top - bound.top) / scale, b: (r.bottom - bound.top) / scale });
    const shown = (el) => {
      for (let at = el; at && at !== slide.parentElement; at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.visibility === 'hidden' || style.display === 'none' || parseFloat(style.opacity) === 0) return false;
      }
      return true;
    };
    const skip = (el) => !!el.closest('script,style,.notes,.head,svg');
    // The block that lays a piece of text out: the nearest ancestor that is not inline.
    const blockOf = (el) => {
      for (let at = el; at && at !== slide; at = at.parentElement) {
        const display = getComputedStyle(at).display;
        if (display !== 'inline' && display !== 'contents') return at;
      }
      return slide;
    };
    const label = (el) => el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    // A foot: something the slide lays out after its .body, other than the source line and
    // the note, as the two-column foot of kit example 08 is.
    const body = slide.querySelector(':scope > .body');
    const foot = !!body && [...slide.children].some((child) => (child.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_PRECEDING)
      && !child.matches('.notes,.source,script,style') && shown(child));
    const statements = [...slide.querySelectorAll('.t-statement')];

    // Every visible word of the slide's HTML text, with its box, in the block that holds it.
    const byBlock = new Map();
    const opened = new Set();
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === 'BR' && !skip(node)) opened.add(blockOf(node));
        continue;
      }
      const el = node.parentElement;
      if (!el || skip(el) || !node.textContent.trim() || !shown(el)) continue;
      const block = blockOf(el);
      if (!byBlock.has(block)) byBlock.set(block, []);
      for (const m of node.textContent.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
        if (!rects.length) continue;
        const first = place(rects[0]);
        const last = place(rects[rects.length - 1]);
        byBlock.get(block).push({ text: m[0], l: first.l, r: last.r, t: first.t, b: first.b, br: opened.has(block), size: parseFloat(getComputedStyle(el).fontSize) });
        opened.delete(block);
      }
    }

    const blocks = [];
    for (const [el, words] of byBlock) {
      // The words that share a row are a line: a word starts a new one when it sits below
      // the line's bottom, or back to the left of the word before it and lower than half
      // of it.
      const lines = [];
      for (const w of words) {
        const height = w.b - w.t;
        const line = lines[lines.length - 1];
        const prev = line && line.words[line.words.length - 1];
        const centre = (w.t + w.b) / 2;
        if (!line || centre > line.b || (w.l < prev.r - 0.5 && centre > line.centre + 0.25 * Math.min(height, line.height))) {
          lines.push({ words: [w], b: w.b, centre, height, br: w.br });
        } else {
          line.words.push(w);
          line.b = Math.max(line.b, w.b);
        }
      }
      const style = getComputedStyle(el);
      blocks.push({
        name: label(el),
        size: Math.max(...words.map((w) => w.size)),
        upper: style.textTransform === 'uppercase',
        words: words.length,
        statement: statements.indexOf(el.closest('.t-statement')),
        foot,
        lines: lines.map((line) => ({
          words: line.words.map((w) => w.text),
          // Only what has a letter or a digit is a word: a lone dash or bullet is not.
          count: line.words.filter((w) => /[\p{L}\p{N}]/u.test(w.text)).length,
          br: line.br,
          size: Math.max(...line.words.map((w) => w.size)),
        })),
      });
    }
    return blocks;
  },

  judge({ slides }) {
    const entries = [];
    const cut = (text) => (text.length > 40 ? `${text.slice(0, 40)}…` : text);
    const last = (list) => list[list.length - 1];
    const functional = (word) => FUNCTION_WORDS.has(word.toLowerCase());
    for (const { n, measured } of slides) {
      // A statement is judged whole: its blocks (the first sentence, the tone-2 one set as a
      // block of its own) share the room of the body, so their lines add up.
      const statements = new Map();
      for (const block of measured || []) {
        if (block.statement < 0) continue;
        const one = statements.get(block.statement) || { lines: [], size: 0, foot: false, name: block.name };
        one.lines.push(...block.lines.map((line) => line.words.join(' ')));
        one.size = Math.max(one.size, block.size);
        one.foot = block.foot;
        statements.set(block.statement, one);
      }
      for (const one of statements.values()) {
        const room = one.foot ? STATEMENT_LINES_UNDER_FOOT : STATEMENT_LINES;
        if (one.size >= STATEMENT_SIZE && one.lines.length > room) {
          entries.push({
            slide: n,
            place: `${one.name} "${cut(one.lines.join(' / '))}"`,
            measure: `long: ${one.lines.length} lines in one statement at ${one.size} px, ${one.foot ? 'with a foot under it' : 'with no foot'} (limit ${room}: the kit says a .t-statement takes ${STATEMENT_LINES} lines with no foot and ${STATEMENT_LINES_UNDER_FOOT} over one)`,
          });
        }
      }
      for (const block of measured || []) {
        const lines = block.lines.map((line) => ({ ...line, text: line.words.join(' ') }));
        const say = (kind, measure) => entries.push({
          slide: n,
          place: `${block.name} "${cut(lines.map((l) => l.text).join(' / '))}"`,
          measure: `${kind}: ${measure}`,
        });
        const end = lines[lines.length - 1];

        if (lines.length >= 2 && end.count === 1 && !end.br && block.words >= ORPHAN_WORDS && block.size >= ORPHAN_SIZE) {
          say('orphan', `the last of ${lines.length} lines is the single word "${end.text}" at ${block.size} px (limit: no word alone on the last line from ${ORPHAN_SIZE} px, in a block of ${ORPHAN_WORDS} words or more)`);
        }

        if (block.statement < 0) {
          let run = 0;
          let longest = 0;
          for (const line of lines) {
            run = line.br ? 1 : run + 1;
            longest = Math.max(longest, run);
          }
          if (block.size >= STATEMENT_SIZE && longest > BLOCK_LINES) {
            say('long', `${longest} lines wrapped in a row with no <br> between them, at ${block.size} px (limit ${BLOCK_LINES})`);
          }
        }

        lines.forEach((line, i) => {
          if (i === lines.length - 1) return;
          const next = lines[i + 1];
          const tail = last(line.words);
          const head = next.words[0];
          if (!next.br && /^(R\$|US\$|€|\$)?\d[\d.,]*%?$/.test(tail) && (UNIT.test(head) || /^\p{Ll}/u.test(head))) {
            say('number', `"${tail}" ends line ${i + 1} and "${head}" starts line ${i + 2}, the number parted from what it counts`);
          }
          if (line.size >= PHRASE_SIZE && line.size < DISPLAY_SIZE && functional(tail)) {
            say('phrase', `"${tail}" ends line ${i + 1} and "${head}" starts line ${i + 2}, a break in the middle of a phrase at ${line.size} px (limit: no function word -- article, possessive, preposition, conjunction -- at the end of a line from ${PHRASE_SIZE} to ${DISPLAY_SIZE} px)`);
          }
        });

        if (block.size >= DASH_SIZE) {
          for (const word of lines.flatMap((l) => l.words)) {
            if (/\p{L}[–—]\p{L}/u.test(word)) say('dash', `"${word}" has a dash glued between letters at ${block.size} px (limit: spaces around it from ${DASH_SIZE} px)`);
          }
        }

        const letters = lines.map((l) => l.text).join(' ').replace(/[^\p{L}]/gu, '');
        if (lines.length > 1 && (block.upper || (letters.length >= 3 && letters === letters.toUpperCase()))) {
          lines.forEach((line, i) => {
            if (!i || !line.br) return;
            const tail = last(lines[i - 1].words);
            if (/[,;]$/.test(tail) || functional(tail)) say('caps', `a label in capitals broken by hand after "${tail}", in the middle of a phrase (a <br> between two facts is left alone)`);
          });
        }
      }
    }
    return entries;
  },
};
