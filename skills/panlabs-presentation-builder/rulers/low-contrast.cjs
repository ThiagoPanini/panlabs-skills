// Ruler: text that does not read against what it is painted on (#335). On the orange ground
// the kit swaps --accent for #0A0A0A and used to leave --on-accent at #0A0A0A too, so a .tag,
// a .card.is-accent and a .node.is-accent painted black text on a black block: 1.00 to 1, in
// the browser, and the check said nothing, because no ruler measured colour against colour.
// The kit promises that a ground of exception "redefines the tokens and every piece follows";
// this is the ruler that holds a slide to it, and holds the hand-written colour to the same.
//
// Measured on what the browser painted, not on the tokens: for every run of visible text, the
// colour it is filled with, composed with its own alpha and with the opacity of every ancestor,
// against the ground behind it, which is the background colours of the ancestors composed from
// the first opaque one up to the text -- and, for an svg text, the filled shapes of its own svg
// that are drawn before it and hold its centre, composed on top (the approved slides write the
// label of a circle's overlap in --bg over a shape in the accent). The ratio is WCAG's (relative
// luminance, 0.05 of flare on both sides).
//
// THE FLOOR IS 2.5 TO 1, NOT WCAG'S 3 (#335). The kit's own accent on the white ground is 2.64
// to 1 -- a chart value in the accent on white, in the smoke deck -- and the pairs below AA the
// palette itself has are a decision of the palette (C-131), not of a slide. A floor at 3 would
// fail the kit's own pieces on slides that are right; at 2.5 it fails what nobody can make out,
// text on its own ground at 1 to 1. What lies between 2.5 and AA is the eye's, in the photo.
//
// What it leaves alone: text on a ground it cannot know (a gradient or an image behind it --
// the gradient ruler points at those), text that paints nothing (a transparent fill, an svg
// fill that is a url or none), a run that is hidden, empty or in the presenter's note.
const LIMITS = {
  // The lowest ratio of text to ground that is not a failure. inSlide takes it as a
  // parameter's default (its `min`), because the page cannot see this module.
  ratio: 2.5,
  // How many places of one slide an entry names before counting the rest.
  shown: 4,
};

module.exports = {
  output: 'failure',
  repair: 'repaint the text or the ground until they read, 2.5 to 1 at the least and the more the better: text on a ground in the accent takes var(--on-accent), text on the slide ground takes var(--ink) or var(--mute), and the kit\'s own pieces (.tag, .card.is-accent, .node.is-accent) already follow the ground they are on -- a colour written by hand over them is what broke it',

  // In the page: the runs of text whose colour against its ground is under `min` to 1, in
  // slide order, each with the two colours that were measured.
  inSlide: function (slide, n, min = 2.5) {
    const parse = (css) => {
      const m = /^(?:rgba?|color)\(\s*(?:srgb\s+)?([^)]*)\)$/.exec(String(css || '').trim());
      if (!m) return null;
      const parts = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      if (parts.length < 3 || parts.some(Number.isNaN)) return null;
      const scale = /^color\(/.test(String(css).trim()) ? 255 : 1;
      return { r: parts[0] * scale, g: parts[1] * scale, b: parts[2] * scale, a: parts.length > 3 ? parts[3] : 1 };
    };
    const over = (top, under) => {
      const a = top.a + under.a * (1 - top.a);
      if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
      const mix = (t, u) => (t * top.a + u * under.a * (1 - top.a)) / a;
      return { r: mix(top.r, under.r), g: mix(top.g, under.g), b: mix(top.b, under.b), a };
    };
    const lum = (c) => {
      const lin = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
    };
    const hex = (c) => `#${[c.r, c.g, c.b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    const label = (el) => {
      const name = el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
      const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
      return text ? `${name} "${text.slice(0, 32)}${text.length > 32 ? '…' : ''}"` : name;
    };
    // The ground behind an element: the backgrounds of its ancestors, composed from the first
    // opaque one up. Null when something on the way is an image or a gradient.
    const ground = (el) => {
      const layers = [];
      for (let at = el; at; at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.backgroundImage && style.backgroundImage !== 'none') return null;
        const c = parse(style.backgroundColor);
        if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
        if (at === slide) break;
      }
      if (!layers.length || layers[layers.length - 1].a < 1) return null;
      return layers.reduceRight((under, layer) => over(layer, under));
    };
    // The ground of an svg text: what its own svg has filled under its centre, before it in
    // the drawing order, composed over the ground the ancestors give.
    const underSvg = (text, base) => {
      const svg = text.ownerSVGElement;
      const at = text.getScreenCTM();
      if (!svg || !at) return base;
      let box;
      try { box = text.getBBox(); } catch (error) { return base; }
      const centre = new DOMPoint(box.x + box.width / 2, box.y + box.height / 2).matrixTransform(at);
      let under = base;
      for (const shape of svg.querySelectorAll('path, circle, ellipse, rect, polygon, polyline')) {
        if (!(shape.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING) || shape.closest('defs, clipPath, mask, marker, pattern, symbol')) continue;
        const style = getComputedStyle(shape);
        const fill = parse(style.fill);
        const there = shape.getScreenCTM();
        if (!fill || !fill.a || !there) continue;
        let inside = false;
        try { inside = shape.isPointInFill(centre.matrixTransform(there.inverse())); } catch (error) { inside = false; }
        if (inside) under = over({ ...fill, a: fill.a * parseFloat(style.fillOpacity) * parseFloat(style.opacity) }, under);
      }
      return under;
    };
    const faded = (el) => {
      let product = 1;
      for (let at = el; at; at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.visibility === 'hidden' || style.display === 'none') return 0;
        product *= parseFloat(style.opacity);
        if (at === slide) break;
      }
      return product;
    };
    const found = [];
    const seen = new Set();
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || seen.has(el) || !node.textContent.trim() || el.closest('script,style,template,noscript,.notes')) continue;
      seen.add(el);
      const opacity = faded(el);
      if (!opacity) continue;
      const style = getComputedStyle(el);
      const drawn = el.closest('svg') && el.closest('text');
      let paint;
      if (drawn) {
        const fill = parse(style.fill);
        if (!fill) continue;
        paint = { ...fill, a: fill.a * parseFloat(style.fillOpacity) };
      } else {
        paint = parse(style.webkitTextFillColor || style.color);
      }
      if (!paint || paint.a === 0) continue;
      let behind = ground(el);
      if (!behind) continue;
      if (drawn) behind = underSvg(el.closest('text'), behind);
      const ink = over({ ...paint, a: paint.a * opacity }, behind);
      const [hi, lo] = [lum(ink), lum(behind)].sort((a, b) => b - a);
      const ratio = (hi + 0.05) / (lo + 0.05);
      if (ratio < min) found.push({ place: label(el), ink: hex(ink), ground: hex(behind), ratio: Math.round(ratio * 100) / 100 });
    }
    return found;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      const list = measured || [];
      for (const { place, ink, ground, ratio } of list.slice(0, LIMITS.shown)) {
        entries.push({ slide: n, place, measure: `text ${ink} on ${ground} is ${ratio.toFixed(2)} to 1, under the ${LIMITS.ratio} to 1 floor` });
      }
      if (list.length > LIMITS.shown) {
        entries.push({ slide: n, place: list[LIMITS.shown].place, measure: `and ${list.length - LIMITS.shown} more place(s) under ${LIMITS.ratio} to 1 against their ground` });
      }
    }
    return entries;
  },
};
