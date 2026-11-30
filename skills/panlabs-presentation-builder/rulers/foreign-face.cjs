// Ruler: a letter painted by another face (#285). A slide paints in the two faces the
// deck embeds, Inter and Paper Mono (kit/fonts/faces.json names them), so any letter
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
// A letter the faces lack is also missing-glyph's; an emoji is told only there, since
// every family falls back to the same emoji face for it.
//
// One kind of text is drawn, not set, and is left out: an SVG text whose length the
// drawing fixes (textLength with lengthAdjust="spacingAndGlyphs"), stretched to the
// width the picture gives it whatever the face. The approved slide 9 of the kit-examples deck
// draws a generic slide that way, its title in Arial on purpose -- the default font is
// one of the five signs it depicts -- and the ruler first accused it.
const fs = require('fs');
const path = require('path');

const FACES = path.join(__dirname, '..', 'kit', 'fonts', 'faces.json');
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

module.exports = {
  output: 'failure',
  repair: "set the text in var(--sans) or var(--mono), the embedded Inter and Paper Mono, and drop the font-family written by hand -- a face of the machine is not in the file, and paints differently on every other one",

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
        const f = faces[face] || (faces[face] = { count: 0, places: [] });
        f.count += 1;
        if (f.places.length < 8) f.places.push({ place, asked: style.fontFamily, chars });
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
    }
    return faces;
  },

  judge({ slides }) {
    const allowed = embedded();
    const entries = [];
    for (const { n, measured } of slides) {
      for (const [face, { count, places }] of Object.entries(measured || {})) {
        if (allowed.includes(face)) continue;
        const painter = face ? `the face "${face}", which is not ${allowed.join(' nor ')}` : 'a face of the machine';
        for (const { place, asked, chars } of places.slice(0, LIMITS.shown)) {
          entries.push({ slide: n, place, measure: `"${chars.slice(0, 24)}" painted in ${painter} (font-family: ${asked})` });
        }
        if (count > LIMITS.shown) entries.push({ slide: n, place: places[LIMITS.shown].place, measure: `and ${count - LIMITS.shown} more place(s) painted in ${painter}` });
      }
    }
    return entries;
  },
};
