// Ruler: a slide with nothing to say (#285). Every slide carries the line the presenter
// speaks over it, so a slide whose presenter note is missing or empty is a FAILURE.
//
// The assembler takes each <aside class="notes"> out of its slide and writes it into the
// stage's hidden notes as <div data-note-for="N"><span class="note-count">NN / TT</span>the
// line</div>. An aside with nothing in it still gets that <div>, holding only the slide
// number, so the ruler reads the text after the number -- the .note-count, and nothing the
// author wrote: none at all is an empty note, no <div> is no note.
//
// A long note is not this ruler's: it is a hint, and the hints are #287's.
const LIMITS = {
  // The fewest letters or digits a spoken line must have.
  spoken: 1,
};

module.exports = {
  output: 'failure',
  repair: 'write what the presenter says over the slide in its <aside class="notes"> -- a slide with no spoken line leaves the presenter with nothing to say',

  // In the page: this slide's notes, as the text the presenter would read.
  inSlide: function (slide, n) {
    const notes = [...document.querySelectorAll(`.stage-notes [data-note-for="${n}"]`)];
    return notes.map((note) => {
      const copy = note.cloneNode(true);
      const count = copy.querySelector('.note-count');
      if (count) count.remove();
      return copy.textContent.trim();
    });
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      const notes = measured || [];
      const spoken = notes.map((text) => (text.match(/[\p{L}\p{N}]/gu) || []).length);
      if (!notes.length) entries.push({ slide: n, place: 'the presenter notes', measure: 'no presenter note' });
      else if (Math.max(...spoken) < LIMITS.spoken) entries.push({ slide: n, place: 'the presenter notes', measure: 'empty presenter note' });
    }
    return entries;
  },
};
