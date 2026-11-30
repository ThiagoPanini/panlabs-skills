// Ruler: a gradient on the slide (#287). The kit paints flat (kit/KIT.md, «Fundo
// chapado»), so any gradient is a HINT that names the element and what paints it; the
// self-review judges it.
//
// Two ways a gradient reaches a slide: a CSS gradient function in the computed style of
// an element or of its ::before or ::after -- background, mask, border image, list
// marker --, and an svg shape whose fill or stroke is a <linearGradient> or a
// <radialGradient>. An svg paint that is a <pattern> -- the kit's hatch and dots -- is
// not a gradient. One entry per element and property.
module.exports = {
  output: 'hint',
  repair: 'paint it flat: one colour of the kit, the accent once -- a gradient is the first sign of a slide nobody designed',

  // In the page: every gradient something on the slide paints with.
  inSlide: function (slide) {
    const found = [];
    const label = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '')
      + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const props = ['background-image', 'mask-image', '-webkit-mask-image', 'border-image-source', 'list-style-image'];
    const paint = /\b((?:repeating-)?(?:linear|radial|conic)-gradient)\(/;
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
        }
      }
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
