// Ruler: a presenter note too long to say in passing (#287). NARRATIVE.md § 8: the note is
// one or two sentences, up to 30 words, that say what the slide does not show. A note
// over WORDS_MAX words or over SENTENCES_MAX sentences is a HINT on its slide; the
// self-review judges whether it is a script read aloud.
//
// The note is what the assembler moved to the notes panel for this slide, without the
// «NN / NN» it heads it with (the .note-count; a <b> of the author's is the author's), and
// with a space wherever a <br> or a block breaks it. A word is a run that starts with a letter or a digit, the
// count of the other word rulers. A sentence ends at . ! ? or … followed by a space or
// the end, a closing quote or bracket allowed in between, AND by a capital letter or a digit
// (#333): «3.5» and «Ex.:» end none, nor does «p. ex. o caso, etc. e segue», «e daí?» before
// a lowercase word or «Bem... o número». An abbreviation that never ends a sentence («p.»,
// «ex.», «cf.», «dr.») is no stop even before a capital.
// A slide with no note is not this ruler's: the note's absence is a failure of its own.
const WORDS_MAX = 30;
const SENTENCES_MAX = 2;

module.exports = {
  output: 'hint',
  repair: `cut the note to ${SENTENCES_MAX} sentences and ${WORDS_MAX} words or fewer: say what the slide does not show, and leave the rest unsaid`,
  WORDS_MAX,
  SENTENCES_MAX,

  // In the page: the note of slide n, counted.
  inSlide: function (slide, n) {
    const notes = [...document.querySelectorAll(`.stage-notes [data-note-for="${n}"]`)];
    if (!notes.length) return null;
    const text = notes.map((note) => {
      const copy = note.cloneNode(true);
      copy.querySelectorAll('.note-count').forEach((count) => count.remove());
      // textContent writes no space where the author broke a line or closed a block.
      copy.querySelectorAll('br, p, li, ul, ol, div, blockquote, h1, h2, h3, h4, h5, h6').forEach((el) => {
        if (el.tagName === 'BR') el.replaceWith(' ');
        else { el.before(' '); el.after(' '); }
      });
      return copy.textContent;
    }).join(' ').replace(/\s+/g, ' ').trim();
    // The cuts a stop allows, kept only where the next sentence begins like one: a capital letter
    // or a digit, after an opening quote or bracket. This runs in the page, so it names its own
    // constants.
    const abbreviation = /(?:^|[\s(«"“'])(?:p|ex|cf|vs|dr|dra|sr|sra|prof|profa|art|fig|aprox|obs|e\.g|i\.e|approx|mr|mrs|ms)\.[)"'”»]*$/i;
    const opens = /^[("'“«¿¡[]*[\p{Lu}\p{N}]/u;
    const pieces = text.split(/(?<=[.!?…][)"'”»]*)\s+/u);
    const sentences = [];
    pieces.forEach((piece, i) => {
      const last = sentences.length - 1;
      if (i > 0 && !(opens.test(piece) && !abbreviation.test(pieces[i - 1]))) sentences[last] += ` ${piece}`;
      else sentences.push(piece);
    });
    return {
      words: (text.match(/[\p{L}\p{N}][\p{L}\p{N}.,:×%-]*/gu) || []).length,
      sentences: sentences.filter((s) => /[\p{L}\p{N}]/u.test(s)).length,
      opening: text.slice(0, 48),
    };
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      if (!measured) continue;
      const over = [];
      if (measured.words > WORDS_MAX) over.push(`${measured.words} words, over ${WORDS_MAX}`);
      if (measured.sentences > SENTENCES_MAX) over.push(`${measured.sentences} sentences, over ${SENTENCES_MAX}`);
      if (over.length) entries.push({ slide: n, place: `the presenter note «${measured.opening}${measured.opening.length === 48 ? '…' : ''}»`, measure: over.join('; ') });
    }
    return entries;
  },
};
