// Ruler: a resource fetched from outside the file (#275). A deck is one file that
// opens offline, so any request whose scheme is not file:, data:, blob: or about: is a
// FAILURE. The check blocks those requests before they leave, so measuring a deck never
// reaches the network.
//
// The place is whatever asked: the element whose src, poster, href or CSS url() names
// the URL, or the @font-face whose family a line on the slide is set in. A request no
// slide claims is placed on the slide on screen when it was made, or on the deck as a
// whole when it was made while loading.
const ALLOWED = /^(file|data|blob|about):/i;

module.exports = {
  output: 'failure',
  repair: 'embed what the deck fetches as a data: URI, or drop it -- the deck travels as one file and fetches nothing',

  // In the page: every URL this slide's elements and faces point at, outside data:.
  inSlide: function (slide) {
    const found = [];
    const label = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '')
      + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const add = (raw, place, base) => {
      if (!raw || /^data:/i.test(raw)) return;
      try { found.push({ url: new URL(raw, base || document.baseURI).href, place }); } catch (e) { /* not a URL */ }
    };
    const urlsIn = (value) => [...String(value || '').matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)].map((m) => m[2]);
    const props = ['background-image', 'mask-image', '-webkit-mask-image', 'list-style-image', 'border-image-source', 'content', 'cursor'];
    const families = new Set();
    for (const el of [slide, ...slide.querySelectorAll('*')]) {
      const tag = el.tagName.toLowerCase();
      for (const attr of ['src', 'poster']) add(el.getAttribute(attr), label(el));
      if (tag === 'object') add(el.getAttribute('data'), label(el));
      if (['link', 'use', 'image', 'feimage'].includes(tag)) add(el.getAttribute('href') || el.getAttribute('xlink:href'), label(el));
      for (const part of (el.getAttribute('srcset') || '').split(',')) add(part.trim().split(/\s+/)[0], label(el));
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
    const say = (slide, place, url) => {
      const key = `${slide}|${place}|${url}`;
      if (!said.has(key)) { said.add(key); entries.push({ slide, place, measure: url }); }
    };
    const bare = (url) => url.split('#')[0];
    for (const { url, slide } of requests) {
      if (ALLOWED.test(url)) continue;
      const claims = slides.flatMap((s) => (s.measured || []).filter((m) => bare(m.url) === bare(url)).map((m) => ({ n: s.n, place: m.place })));
      if (claims.length) claims.forEach((c) => say(c.n, c.place, url));
      else say(slide, slide ? 'the slide on screen' : 'the deck while loading', url);
    }
    return entries;
  },
};
