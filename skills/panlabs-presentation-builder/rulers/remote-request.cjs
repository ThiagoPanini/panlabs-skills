// Ruler: a resource fetched from outside the file (#275, #337). A deck is one file that
// opens offline and travels alone, so a slide that points at anything but a data: URI, a
// blob:, about: or the deck itself is a FAILURE: over the network (https:, ftp:) and from
// the disk beside the deck (a file: path, a local image) alike. The second looks fine
// where it was made -- the image paints, the check used to pass -- and breaks the moment
// the deck is copied or sent alone. The check blocks what would leave the machine before
// it leaves, so measuring a deck never reaches the network.
//
// Judged twice, so neither door is left open: every request the page made, and every URL
// a slide names in a src, poster, href, srcset or CSS url() whether the browser asked for
// it or not (a <video preload="none"> never asks).
//
// The place is whatever asked: the element whose src, poster, href or CSS url() names
// the URL, or the @font-face whose family a line on the slide is set in. A request no
// slide claims is placed on the slide on screen when it was made, or on the deck as a
// whole when it was made while loading. The deck pointing at itself (a <use href="#id">)
// asks for nothing: check.cjs leaves the deck's own page out of the requests, and inSlide
// leaves it out of what a slide names.
const ALLOWED = /^(data|blob|about):/i;

module.exports = {
  output: 'failure',
  repair: 'embed what the slide points at as a data: URI, or drop it -- the deck travels as one file and fetches nothing, and a path beside it (a local image) counts as fetching',

  // In the page: every URL this slide's elements and faces point at, outside data: and
  // outside the deck itself.
  inSlide: function (slide) {
    const found = [];
    const self = location.href.split(/[?#]/)[0];
    const label = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '')
      + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const add = (raw, place, base) => {
      if (!raw || /^data:/i.test(raw)) return;
      try {
        const url = new URL(raw, base || document.baseURI).href;
        if (url.split(/[?#]/)[0] !== self) found.push({ url, place });
      } catch (e) { /* not a URL */ }
    };
    // The URL of each candidate of a srcset, as the browser reads it: a run with no space, never cut
    // at a comma inside it (a data: URI holds one), where a comma that ends the run is the separator
    // and one after the descriptors, outside parentheses, is too (#271).
    const candidates = (srcset) => {
      const text = String(srcset || '');
      const out = [];
      for (let i = 0; i < text.length;) {
        while (i < text.length && /[\s,]/.test(text[i])) i += 1;
        let end = i;
        while (end < text.length && !/\s/.test(text[end])) end += 1;
        const run = text.slice(i, end);
        if (run) out.push(run.replace(/,+$/, ''));
        i = end;
        if (run.endsWith(',')) continue;
        for (let depth = 0; i < text.length && !(text[i] === ',' && depth <= 0); i += 1) {
          if (text[i] === '(') depth += 1;
          else if (text[i] === ')') depth -= 1;
        }
      }
      return out;
    };
    const urlsIn = (value) => [...String(value || '').matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)].map((m) => m[2]);
    const props = ['background-image', 'mask-image', '-webkit-mask-image', 'list-style-image', 'border-image-source', 'content', 'cursor'];
    const families = new Set();
    for (const el of [slide, ...slide.querySelectorAll('*')]) {
      const tag = el.tagName.toLowerCase();
      for (const attr of ['src', 'poster']) add(el.getAttribute(attr), label(el));
      if (tag === 'object') add(el.getAttribute('data'), label(el));
      if (['link', 'use', 'image', 'feimage'].includes(tag)) add(el.getAttribute('href') || el.getAttribute('xlink:href'), label(el));
      for (const url of candidates(el.getAttribute('srcset'))) add(url, label(el));
      for (const pseudo of [null, '::before', '::after']) {
        const style = getComputedStyle(el, pseudo);
        for (const prop of props) for (const u of urlsIn(style.getPropertyValue(prop))) add(u, `${label(el)}${pseudo || ''} ${prop}`);
      }
      for (const f of getComputedStyle(el).fontFamily.split(',')) families.add(f.trim().replace(/^["']|["']$/g, '').toLowerCase());
    }
    const walk = (rules, base) => {
      for (const rule of rules) {
        if (rule.type === CSSRule.FONT_FACE_RULE) {
          const family = rule.style.getPropertyValue('font-family').trim().replace(/^["']|["']$/g, '');
          if (families.has(family.toLowerCase())) for (const u of urlsIn(rule.style.getPropertyValue('src'))) add(u, `@font-face "${family}"`, base);
        } else if (rule.cssRules) walk(rule.cssRules, base);
      }
    };
    for (const sheet of document.styleSheets) {
      try { walk(sheet.cssRules, sheet.href || document.baseURI); } catch (e) { /* a sheet the page cannot read */ }
    }
    return found;
  },

  judge({ slides, requests }) {
    const entries = [];
    const said = new Set();
    const bare = (url) => url.split('#')[0];
    const say = (slide, place, url) => {
      const key = `${slide}|${place}|${bare(url)}`;
      if (!said.has(key)) { said.add(key); entries.push({ slide, place, measure: url }); }
    };
    // Every request but the deck's own page reaches here (check.cjs leaves that one out),
    // so a file: request is a path beside the deck, and judged like any other.
    for (const { url, slide } of requests) {
      if (ALLOWED.test(url)) continue;
      const claims = slides.flatMap((s) => (s.measured || []).filter((m) => bare(m.url) === bare(url)).map((m) => ({ n: s.n, place: m.place })));
      if (claims.length) claims.forEach((c) => say(c.n, c.place, url));
      else say(slide, slide ? 'the slide on screen' : 'the deck while loading', url);
    }
    // What a slide names and the browser never asked for: a <video preload="none"> or an
    // <img loading="lazy"> far below the fold.
    for (const s of slides) for (const m of s.measured || []) if (!ALLOWED.test(m.url)) say(s.n, m.place, m.url);
    return entries;
  },
};
