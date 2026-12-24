// Ruler: a gradient on the slide (#287, #316). The kit paints flat (assets/kit/KIT.md, «Fundo
// chapado»), so any gradient is a HINT that names the element and what paints it; the
// self-review judges it.
//
// Three ways a gradient reaches a slide: a CSS gradient function in the computed style of
// an element or of its ::before or ::after -- background, mask, border image, list
// marker --, the standard ones and the legacy -webkit-gradient() with the prefixed
// -webkit-linear-gradient() alike; an svg shape whose fill or stroke is a <linearGradient>
// or a <radialGradient>; and a picture that holds one, an svg in a data: URI that a
// background-image or an <img> shows, opened and searched for the two elements. An svg
// paint that is a <pattern> -- the kit's hatch and dots -- is not a gradient. One entry per
// element and property.
//
// Not measured: the pixels of a raster image, which have no element to name; the glow of
// a shadow or a blur, which is off-kit-style's.
module.exports = {
  output: 'hint',
  repair: 'paint it flat: one colour of the kit, the accent once -- a gradient is the first sign of a slide nobody designed',

  // In the page: every gradient something on the slide paints with.
  inSlide: function (slide) {
    const found = [];
    const label = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '')
      + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const props = ['background-image', 'mask-image', '-webkit-mask-image', 'border-image-source', 'list-style-image'];
    const paint = /(?<![\w-])(?:(?:-webkit-|-moz-|-o-)?(?:repeating-)?(?:linear|radial|conic)-gradient|-webkit-gradient)\(/;
    // A picture a url() or an <img> shows, opened when it is an svg in a data: URI, and searched
    // for a gradient element: the picture is a gradient the computed style does not name.
    const pictures = (value) => [...String(value || '').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/g)].map((m) => m[1] || m[2] || m[3]);
    const holdsGradient = (src) => {
      const m = /^data:image\/svg\+xml(;[^,]*)?,([\s\S]*)$/i.exec(String(src || '').trim());
      if (!m) return false;
      let text = m[2];
      try { text = /;base64/i.test(m[1] || '') ? atob(text) : decodeURIComponent(text); } catch (e) { /* read it as it is */ }
      return /<(?:linear|radial)Gradient\b/i.test(text);
    };
    // What an svg paints with is read on the shapes, not on the groups they inherit it from.
    const shapes = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'use']);
    const servers = new Map();
    for (const el of [slide, ...slide.querySelectorAll('*')]) {
      for (const pseudo of [null, '::before', '::after']) {
        const style = getComputedStyle(el, pseudo);
        if (pseudo && (style.content === 'none' || style.content === 'normal')) continue;
        for (const prop of props) {
          const value = style.getPropertyValue(prop);
          const m = paint.exec(value);
          if (m) found.push({ place: `${label(el)}${pseudo || ''} ${prop}`, measure: value.slice(m.index, m.index + 72) });
          else if (pictures(value).some(holdsGradient)) found.push({ place: `${label(el)}${pseudo || ''} ${prop}`, measure: 'an svg image with a <linearGradient> or <radialGradient> in it' });
        }
      }
      const src = el.tagName === 'IMG' ? el.currentSrc || el.src : el instanceof SVGElement && el.tagName === 'image' ? el.getAttribute('href') || el.getAttribute('xlink:href') : null;
      if (holdsGradient(src)) found.push({ place: `${label(el)} src`, measure: 'an svg image with a <linearGradient> or <radialGradient> in it' });
      if (!(el instanceof SVGElement) || !shapes.has(el.tagName.toLowerCase())) continue;
      const style = getComputedStyle(el);
      for (const prop of ['fill', 'stroke']) {
        const m = /url\(\s*["']?[^"')]*#([^"')]+)["']?\s*\)/.exec(style.getPropertyValue(prop));
        const server = m && document.getElementById(m[1]);
        if (!server || !/gradient$/i.test(server.tagName)) continue;
        const key = `${prop}|${m[1]}`;
        if (servers.has(key)) servers.get(key).shapes += 1;
        else servers.set(key, { place: `${label(el)} ${prop}`, id: m[1], tag: server.tagName, shapes: 1 });
      }
    }
    for (const s of servers.values()) {
      found.push({ place: s.place, measure: `url(#${s.id}), a <${s.tag}>${s.shapes > 1 ? ` painting ${s.shapes} shapes` : ''}` });
    }
    return found;
  },

  judge({ slides }) {
    return slides.flatMap(({ n, measured }) => (measured || []).map((f) => ({ slide: n, place: f.place, measure: f.measure })));
  },
};
