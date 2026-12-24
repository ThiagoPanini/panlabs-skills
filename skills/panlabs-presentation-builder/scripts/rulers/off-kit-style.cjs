// Ruler: a style the kit forbids and no other ruler reads (#316). Rule 4 of assets/kit/KIT.md says
// «sem sombra, sem itálico, peso máximo 600», and a browser draws all three without a word:
// it synthesises an italic over a face that has none, a bold over Inter's 100 to 600, and a
// shadow wherever one is asked. So what the kit forbids is a HINT that names the element and
// the property, and the self-review judges it.
//
// It reads the COMPUTED style of what the slide paints, as the browser resolved it:
//   - font-style other than normal -- italic or oblique, from a style or from <em>, <i>,
//     <cite> -- and font-weight above 600 -- 800 written, or the 700 of <b> and <strong> --,
//     on an element that owns text, and on a ::before or ::after that writes some;
//   - text-shadow on an element that owns text;
//   - box-shadow on any element and on a ::before or ::after, inset or not: a wide inset
//     shadow is a glow, a shadow all the same;
//   - filter with blur() or drop-shadow(), or one that points at an svg <filter> holding an
//     feGaussianBlur or an feDropShadow: the glow of a circle is a shadow before it is a blur.
//
// One entry per slide and property, naming the first place and counting the rest. The 58
// approved slides pass with none: the kit sets weights from 400 to 600, no italic, no shadow.
module.exports = {
  output: 'hint',
  repair: 'set it the kit\'s way: font-style normal, a weight of 600 or under, no shadow and no blurred glow -- depth is a fill or a rule, flat',

  // In the page: each forbidden style the slide paints, with the first place and how many.
  inSlide: function (slide) {
    const found = new Map();
    const label = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '')
      + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const note = (key, measure, place) => {
      if (found.has(key)) found.get(key).count += 1;
      else found.set(key, { measure, place, count: 1 });
    };
    const ownsText = (el) => [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    // The style of what is painted: the element, or its ::before or ::after when they write.
    const read = (style, el, place, writesText) => {
      if (writesText) {
        if (style.fontStyle !== 'normal') note('font-style', `font-style: ${style.fontStyle}`, place);
        if (parseInt(style.fontWeight, 10) > 600) note(`font-weight ${style.fontWeight}`, `font-weight: ${style.fontWeight}`, place);
        if (style.textShadow !== 'none') note('text-shadow', `text-shadow: ${style.textShadow.slice(0, 48)}`, place);
      }
      if (style.boxShadow !== 'none') note('box-shadow', `box-shadow: ${style.boxShadow.slice(0, 48)}`, place);
      const filter = style.filter;
      if (filter && filter !== 'none') {
        const plain = /\b(blur|drop-shadow)\(/.exec(filter);
        const ref = /url\(\s*["']?[^"')]*#([^"')]+)["']?\s*\)/.exec(filter);
        const server = ref && document.getElementById(ref[1]);
        const inside = server && server.querySelector('feGaussianBlur, feDropShadow');
        if (plain) note(`filter ${plain[1]}`, `filter: ${filter.slice(0, 48)}`, place);
        else if (inside) note(`filter ${inside.tagName}`, `filter: url(#${ref[1]}), a ${inside.tagName === 'feDropShadow' ? 'drop shadow' : 'blur'}`, place);
      }
    };
    for (const el of [slide, ...slide.querySelectorAll('*')]) {
      if (el.closest('script,style,template,noscript,.notes')) continue;
      if (!el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })) continue;
      read(getComputedStyle(el), el, label(el), ownsText(el));
      for (const pseudo of ['::before', '::after']) {
        const style = getComputedStyle(el, pseudo);
        if (style.content === 'none' || style.content === 'normal') continue;
        read(style, el, `${label(el)}${pseudo}`, style.content !== '""' && /"[^"]/.test(style.content));
      }
    }
    return [...found.values()];
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      for (const { measure, place, count } of measured || []) {
        const why = /^font-weight/.test(measure) ? " -- the kit's heaviest is 600"
          : /^font-style/.test(measure) ? ' -- the kit sets no italic'
            : ' -- the kit sets no shadow, and a blur is a glow';
        entries.push({ slide: n, place, measure: `${measure}${why}${count > 1 ? `, at ${count} places on this slide` : ''}` });
      }
    }
    return entries;
  },
};
