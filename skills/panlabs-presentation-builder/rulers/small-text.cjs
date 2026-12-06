// Ruler: text too small to read from the back of the room (#287). A HINT: it points at the
// slide and the element, and the self-review judges whether the line can grow or go.
//
// Every visible text run on the slide is read at its size in the slide's own px: an HTML
// run at its font size times the scale of every transform and every zoom between it and the
// slide, a run of an svg -- a chart's labels, a drawing's -- at its font size times the
// svg's scale on screen, over the stage's scale, and an HTML run in a foreignObject at its
// own transforms and zoom times the scale of the foreignObject on screen (#314: the viewBox
// of the svg that holds it is part of it). The text a stylesheet writes with a ::before or
// an ::after is no text node, and is read too, at the computed size of the pseudo-element.
// One entry per slide: the smallest run, and how many more sit under the floor with it.
const MIN_PX = 12;

module.exports = {
  output: 'hint',
  repair: `set the text at ${MIN_PX} px or more, or cut it -- what the back of the room cannot read is not on the slide`,
  MIN_PX,

  // In the page: every element that owns visible text, at its size in the slide's px.
  inSlide: function (slide) {
    const stageScale = slide.getBoundingClientRect().width / slide.offsetWidth || 1;
    const label = (el) => el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const scaleOf = (value) => {
      const m = /^matrix(3d)?\(([^)]+)\)$/.exec(value || '');
      if (!m) return 1;
      const v = m[2].split(',').map(Number);
      const [a, b, c, d] = m[1] ? [v[0], v[1], v[4], v[5]] : v;
      return Math.sqrt(Math.abs(a * d - b * c)) || 1;
    };
    // The scale every CSS transform and zoom from el up to `stop` (the slide, or the
    // foreignObject that holds el) applies to what el paints.
    const htmlScale = (el, stop = slide) => {
      let k = (el.currentCSSZoom || 1) / (stop.currentCSSZoom || 1);
      for (let at = el; at && at !== stop; at = at.parentElement) {
        const s = getComputedStyle(at);
        k *= scaleOf(s.transform);
        const own = (s.scale || 'none').split(/\s+/).map(Number).filter((x) => !Number.isNaN(x));
        if (own.length) k *= Math.sqrt(Math.abs(own[0] * (own.length > 1 ? own[1] : own[0])));
      }
      return k;
    };
    const screenScale = (el) => {
      const m = el.getScreenCTM();
      return m ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) / stageScale : 1;
    };
    const scaleFor = (el) => {
      if (el instanceof SVGElement) return screenScale(el);
      const frame = el.closest('foreignObject');
      return frame ? htmlScale(el, frame) * screenScale(frame) : htmlScale(el);
    };
    const runs = new Map();
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || !node.textContent.trim() || el.closest('script, style')) continue;
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      if (runs.has(el)) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      runs.set(el, { px: Math.round(size * scaleFor(el) * 100) / 100, place: `${label(el)} "${node.textContent.trim().slice(0, 32)}"` });
    }
    // The generated text: a string for the content of ::before or ::after, at its own size.
    const generated = [];
    for (const el of [slide, ...slide.querySelectorAll('*')]) {
      if (el instanceof SVGElement || el.closest('script, style')) continue;
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      for (const which of ['::before', '::after']) {
        const cs = getComputedStyle(el, which);
        const text = [...String(cs.content || '').matchAll(/"((?:[^"\\]|\\.)*)"|attr\(([^)]+)\)/g)]
          .map((m) => (m[2] === undefined ? m[1].replace(/\\(.)/g, '$1') : el.getAttribute(m[2].trim()) || '')).join('');
        if (!text.trim() || cs.display === 'none') continue;
        const px = parseFloat(cs.fontSize) * scaleOf(cs.transform) * scaleFor(el);
        generated.push({ px: Math.round(px * 100) / 100, place: `${label(el)}${which} "${text.trim().slice(0, 32)}"` });
      }
    }
    return [...runs.values(), ...generated];
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      const small = (measured || []).filter((r) => r.px < MIN_PX).sort((a, b) => a.px - b.px);
      if (!small.length) continue;
      const more = small.length - 1;
      entries.push({
        slide: n,
        place: small[0].place,
        measure: `${small[0].px} px, under ${MIN_PX}${more ? ` -- and ${more} more run(s) under ${MIN_PX} px on this slide` : ''}`,
      });
    }
    return entries;
  },
};
