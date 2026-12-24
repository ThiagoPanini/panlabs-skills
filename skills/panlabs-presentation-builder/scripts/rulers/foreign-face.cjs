// Ruler: a letter painted by another face (#285). A slide paints in the two faces the
// deck embeds, Inter and Paper Mono (assets/kit/fonts/faces.json names them), so any letter
// painted in a face of the machine, or in a face the deck embeds besides those two, is a
// FAILURE. It covers a font-family the author wrote by hand -- a serif of the system, a
// bare sans-serif -- and an embedded face that never loaded.
//
// The face is asked of the painting, not of the CSS: getComputedStyle only says which
// faces were asked for. The ruler measures each letter on a canvas, which matches faces
// the way the page does, three times: in the element's own font-family, and in a loaded
// face backed once by serif and once by monospace. When the two backed widths agree, the
// face has the letter itself; when they also agree with the element's width, that face
// is what painted it. A letter no loaded face accounts for was painted by the machine.
// Faces are tried in the element's own font-family order first, so two faces with the
// same glyphs are told apart by the name the element asked for.
//
// A character outside the faces' repertoire is missing-glyph's, and only its (#316): the
// ruler tells the letters the faces do have. Telling the arrow typed in Inter here too
// made a second entry whose repair, «drop the font-family written by hand», sent the
// session after a font-family nobody wrote. The repertoire is faces.json's, read in judge.
//
// It reads what a text node does not hold: the marker of a list item, in the face of the
// item, a string of list-style-type or the content of ::marker; and the value of an <input>
// that shows text, or its placeholder, which a form control paints in the face it asks.
//
// One kind of text is drawn, not set, and is left out: an SVG text whose length the
// drawing fixes (textLength with lengthAdjust="spacingAndGlyphs"), stretched to the
// width the picture gives it whatever the face. The approved slide 9 of the kit-examples deck
// draws a generic slide that way, its title in Arial on purpose -- the default font is
// one of the five signs it depicts -- and the ruler first accused it.
const fs = require('fs');
const path = require('path');

const FACES = path.join(__dirname, '..', '..', 'assets', 'kit', 'fonts', 'faces.json');
// The one threshold, how far apart two canvas widths of a letter may be and still be one
// face, is inSlide's `same`: the function runs in the page, where nothing of this module
// reaches it. Below is only how much an entry shows.
const LIMITS = {
  // How many places of one face on one slide an entry names before counting the rest.
  shown: 3,
};

function embedded() {
  return JSON.parse(fs.readFileSync(FACES, 'utf8')).faces.map((f) => f.family);
}

function repertoire() {
  return new Set([...JSON.parse(fs.readFileSync(FACES, 'utf8')).repertoire]);
}

module.exports = {
  output: 'failure',
  repair: "set the text in var(--sans) or var(--mono), the embedded Inter and Paper Mono, and drop the font-family written by hand -- a face of the machine is not in the file, and paints differently on every other one; a form control (<button>, <input>, <select>, <textarea>) has no font-family written by hand to drop, it takes the machine's own: give it font: inherit, or draw the box with a <div> (<code>, <kbd>, <pre> and <samp> the kit already sets in Paper Mono)",

  // In the page: for each face that painted a letter on this slide, the places it did,
  // the font-family they asked for and the letters it painted. The system face is ''.
  // `same` is the threshold, in px: widths closer than it are one face.
  inSlide: function (slide, n, same = 0.01) {
    const ctx = document.createElement('canvas').getContext('2d');
    const unquote = (f) => f.trim().replace(/^["']|["']$/g, '');
    const loaded = [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => unquote(f.family)))];
    const width = (font, ch) => { ctx.font = font; return ctx.measureText(ch).width; };
    const cache = new Map();
    const faceOf = (style, ch) => {
      const base = `${style.fontStyle === 'italic' ? 'italic' : 'normal'} ${style.fontWeight} ${style.fontSize}`;
      const key = `${base}|${style.fontFamily}|${ch}`;
      if (cache.has(key)) return cache.get(key);
      const asked = style.fontFamily.split(',').map(unquote);
      const order = [...asked.filter((f) => loaded.includes(f)), ...loaded.filter((f) => !asked.includes(f))];
      const painted = width(`${base} ${style.fontFamily}`, ch);
      let face = '';
      for (const family of order) {
        const serif = width(`${base} "${family}", serif`, ch);
        const mono = width(`${base} "${family}", monospace`, ch);
        if (Math.abs(serif - mono) < same && Math.abs(serif - painted) < same) { face = family; break; }
      }
      cache.set(key, face);
      return face;
    };
    const label = (el) => {
      const name = el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
      const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
      return text ? `${name} "${text.slice(0, 32)}${text.length > 32 ? '…' : ''}"` : name;
    };
    const faces = {};
    const tell = (text, style, place) => {
      if (!style || parseFloat(style.fontSize) < 1) return;
      const byFace = {};
      for (const ch of new Set(text)) {
        if (/\s/.test(ch)) continue;
        const face = faceOf(style, ch);
        byFace[face] = (byFace[face] || '') + ch;
      }
      for (const [face, chars] of Object.entries(byFace)) {
        const f = faces[face] || (faces[face] = { places: [] });
        if (f.places.length < 200) f.places.push({ place, asked: style.fontFamily, chars });
      }
    };
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || !node.textContent.trim() || parent.closest('script,style,template,noscript,.notes')) continue;
      const drawn = parent.closest('svg text');
      if (drawn && drawn.getAttribute('textLength') && drawn.getAttribute('lengthAdjust') === 'spacingAndGlyphs') continue;
      tell(node.textContent, getComputedStyle(parent), label(parent));
    }
    for (const el of slide.querySelectorAll('*')) {
      if (el.closest('script,style,template,noscript,.notes')) continue;
      for (const pseudo of ['::before', '::after']) {
        const style = getComputedStyle(el, pseudo);
        const text = [...String(style.content || '').matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).join('');
        if (text.trim()) tell(text, style, `${label(el)}${pseudo}`);
      }
      // The marker of a list item takes the face of the item: the content of ::marker, else the string of list-style-type.
      const own = getComputedStyle(el);
      if (own.display === 'list-item') {
        const marker = getComputedStyle(el, '::marker');
        const quoted = /"/.test(marker.content || '') ? marker.content : own.listStyleType;
        const text = [...String(quoted || '').matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, '$1')).join('');
        if (text.trim()) tell(text, marker, `${label(el)}::marker`);
      }
      if (el.tagName === 'INPUT' && ['text', 'search', 'url', 'email', 'tel', 'number', 'button', 'submit', 'reset'].includes(el.type)) {
        const text = el.value || el.placeholder || '';
        if (text.trim()) tell(text, own, label(el));
      }
    }
    return faces;
  },

  judge({ slides }) {
    const allowed = embedded();
    const has = repertoire();
    const entries = [];
    for (const { n, measured } of slides) {
      for (const [face, { places }] of Object.entries(measured || {})) {
        if (allowed.includes(face)) continue;
        // The letters the faces lack are missing-glyph's; what is left is what a face of the machine painted by choice.
        const mine = places.map((p) => ({ ...p, chars: [...p.chars].filter((ch) => has.has(ch)).join('') })).filter((p) => p.chars);
        if (!mine.length) continue;
        const painter = face ? `the face "${face}", which is not ${allowed.join(' nor ')}` : 'a face of the machine';
        for (const { place, asked, chars } of mine.slice(0, LIMITS.shown)) {
          entries.push({ slide: n, place, measure: `"${chars.slice(0, 24)}" painted in ${painter} (font-family: ${asked})` });
        }
        if (mine.length > LIMITS.shown) entries.push({ slide: n, place: mine[LIMITS.shown].place, measure: `and ${mine.length - LIMITS.shown} more place(s) painted in ${painter}` });
      }
    }
    return entries;
  },
};
