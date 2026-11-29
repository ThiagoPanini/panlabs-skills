// Ruler: content out of the frame or cut (#285). Three ways a slide loses what it shows,
// each a FAILURE:
//
//   escapes  a box that reaches past the 1280 x 720 frame -- the slide clips it, so the
//            audience sees part of it or none
//   clips    a box that cuts its own content: overflow other than visible on an axis,
//            and more content on that axis than the box holds
//   leaks    an SVG text that reaches past its own <svg>, MEASURED ON THE INK: the
//            glyphs, not the line box. A 72 px figure at the top of a chart has its line
//            box above the svg and every glyph inside (four false alarms on the proof
//            deck, measured on the line box)
//
// The ink is read on a canvas in the text's own face, size and weight: how far its glyphs
// rise above and fall below the baseline, placed on the baseline the browser laid out
// (getStartPositionOfChar), at the svg's scale. Across, the text's own box is used: its
// advance is wider than its ink by the side bearings only. Each <tspan> with text of its
// own is one more line, measured alone. Elements inside an svg are not held to the frame
// box by box: the svg is, and its text is held to it.
const LIMITS = {
  // How far, in px, a box may pass the frame, or content the box that clips it, or ink
  // the svg it is set in, before it counts: rounding, not composition.
  escape: 1,
  clip: 1,
  leak: 1,
};

module.exports = {
  output: 'failure',
  repair: 'bring what is out of the frame or cut back inside its box -- shorten the text, shrink or move the piece -- and never widen the box past the frame',

  // In the page: every box past the frame, every box with more content than it holds,
  // and every SVG text whose ink passes its svg, each with how far.
  inSlide: function (slide) {
    const round = (v) => Math.round(v * 10) / 10;
    const label = (el) => {
      const name = el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
      const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
      return text ? `${name} "${text.slice(0, 32)}${text.length > 32 ? '…' : ''}"` : name;
    };
    const found = { escapes: [], clips: [], leaks: [] };
    const frame = slide.getBoundingClientRect(); // the slide is the 1280 x 720 frame
    for (const el of slide.querySelectorAll('*')) {
      if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const over = Math.max(frame.left - r.left, frame.top - r.top, r.right - frame.right, r.bottom - frame.bottom);
      if (over > 0) found.escapes.push({ place: label(el), over: round(over), box: [r.left - frame.left, r.top - frame.top, r.width, r.height].map(Math.round) });
      const style = getComputedStyle(el);
      const across = style.overflowX !== 'visible' ? el.scrollWidth - el.clientWidth : 0;
      const down = style.overflowY !== 'visible' ? el.scrollHeight - el.clientHeight : 0;
      if (across > 0 || down > 0) found.clips.push({ place: label(el), over: Math.max(across, down), scroll: [el.scrollWidth, el.scrollHeight], box: [el.clientWidth, el.clientHeight] });
    }
    const ctx = document.createElement('canvas').getContext('2d');
    for (const text of slide.querySelectorAll('svg text')) {
      const svg = text.closest('svg').getBoundingClientRect();
      const ctm = text.getScreenCTM();
      if (!ctm) continue;
      const scale = Math.hypot(ctm.a, ctm.b);
      const own = [...text.childNodes].some((c) => c.nodeType === Node.TEXT_NODE && c.textContent.trim());
      const lines = [...(own ? [text] : []), ...[...text.querySelectorAll('tspan')].filter((t) => [...t.childNodes].some((c) => c.nodeType === Node.TEXT_NODE && c.textContent.trim()))];
      for (const line of lines) {
        const content = line === text ? [...text.childNodes].filter((c) => c.nodeType === Node.TEXT_NODE).map((c) => c.textContent).join('') : line.textContent;
        if (!content.trim() || line.getNumberOfChars() === 0) continue;
        const style = getComputedStyle(line);
        ctx.font = `${style.fontStyle === 'italic' ? 'italic' : 'normal'} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const ink = ctx.measureText(content.trim());
        const start = line.getStartPositionOfChar(0);
        const baseline = new DOMPoint(start.x, start.y).matrixTransform(line.getScreenCTM()).y;
        const r = line.getBoundingClientRect();
        const top = baseline - ink.actualBoundingBoxAscent * scale;
        const bottom = baseline + ink.actualBoundingBoxDescent * scale;
        const over = Math.max(svg.left - r.left, r.right - svg.right, svg.top - top, bottom - svg.bottom);
        if (over > 0) found.leaks.push({ place: `svg text "${content.trim().slice(0, 32)}"`, over: round(over) });
      }
    }
    return found;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      const { escapes = [], clips = [], leaks = [] } = measured || {};
      for (const e of escapes) {
        if (e.over > LIMITS.escape) entries.push({ slide: n, place: e.place, measure: `${e.over} px past the 1280 x 720 frame (box at ${e.box[0]},${e.box[1]} ${e.box[2]}x${e.box[3]}; limit ${LIMITS.escape})` });
      }
      for (const c of clips) {
        if (c.over > LIMITS.clip) entries.push({ slide: n, place: c.place, measure: `cuts its content: ${c.scroll[0]}x${c.scroll[1]} in a box of ${c.box[0]}x${c.box[1]} (limit ${LIMITS.clip} px)` });
      }
      for (const l of leaks) {
        if (l.over > LIMITS.leak) entries.push({ slide: n, place: l.place, measure: `ink ${l.over} px past its svg (limit ${LIMITS.leak})` });
      }
    }
    return entries;
  },
};
