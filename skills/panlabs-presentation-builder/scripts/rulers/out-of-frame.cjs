// Ruler: content out of the frame or cut (#285, #312). Five ways a slide loses what it
// shows, each a FAILURE:
//
//   escapes  a box that reaches past the 1280 x 720 frame -- the slide clips it, so the
//            audience sees part of it or none. An svg piece (a shape, a text) counts too
//            when its svg does not cut it: the kit's .wires has overflow visible, so a
//            wire drawn past the host leaves the frame without a box that says so
//   clips    a box that cuts its own content: overflow other than visible on an axis,
//            and more content on that axis than the box holds. The slide is one of them:
//            overflow hidden is what cuts at the frame, and it speaks only when nothing
//            more precise did
//   spills   a line or a piece that runs out of the box that holds it: a nowrap .source, a
//            word without a break, a big number wider than its column (sideways, measured
//            on the layout: scrollWidth against clientWidth), and text that falls out of
//            the card or the node that paints a box around it, given a height that holds
//            less than the text (down or up, measured on the lines). The box does not
//            grow with it, so no box-by-box measure sees it, and what it runs into need
//            not be text
//   leaks    an SVG text that reaches past its own <svg>, MEASURED ON THE INK: the
//            glyphs, not the line box. A 72 px figure at the top of a chart has its line
//            box above the svg and every glyph inside (four false alarms on the proof
//            deck, measured on the line box)
//   shapes   an SVG shape (rect, circle, path...) larger than the svg that cuts it
//
// The ink is read on a canvas in the text's own face, size and weight: how far its glyphs
// rise above and fall below the baseline, laid on the baseline the browser laid out
// (getStartPositionOfChar to getEndPositionOfChar), the four corners carried to the screen
// through the text's own matrix, so a label turned -90 deg is measured turned. Each
// <tspan> with text of its own is one more line, measured alone. A shape is read through
// getBoundingClientRect, which comes turned and scaled already.
//
// GENERATED TEXT (#314). A ::before or ::after with a string for its content is no text
// node and no element: querySelectorAll does not list it and a Range does not reach it,
// so a label the stylesheet writes could leave the frame, or fall out of its card, and
// nothing said so but the slide's own scroll. A span of the pseudo-element's computed
// style stands in its place for a moment and is read as one more line: held to the frame
// (an escape that names the pseudo-element) and to the box that paints around it.
//
// SIDEWAYS, a spill is read on the layout, scrollWidth against clientWidth, and only the
// innermost box that spills speaks, since each box around it carries the same overflow. A
// spill that stays in the slide's own margin is left to text-margin (a hint, #327): a box
// that already reaches the margin edge and content that stops inside the frame. DOWNWARD it
// is read on the lines of text, never on scrollHeight: a tight line-height puts a line's
// content area past its line box, and scrollHeight counts it, so every display line would
// accuse (the first version failed 26 slides of the smoke deck on it). Each line is then
// cut back to its line box, and held to the nearest box around it that paints something (a
// fill: a card, a node), not to a box that only lays out, whose content is free to pass it.
const LIMITS = {
  // How far, in px, a box may pass the frame, or content the box that clips or holds it,
  // or ink the svg it is set in, before it counts: rounding, not composition.
  escape: 1,
  clip: 1,
  // 4 px: the approved decks hold one step label 2 px past its box, with nothing near it.
  // The page reads this same number as SPILL below: it cannot see this object.
  spill: 4,
  leak: 1,
};

module.exports = {
  output: 'failure',
  repair: 'bring what is out of the frame or cut back inside its box -- shorten the text, shrink or move the piece, give the box room -- and never widen the box past the frame',

  // In the page: every box past the frame, every box with more content than it holds, every
  // line or piece that runs out of the box that holds it, and every SVG piece that passes
  // its svg or the frame, each with how far.
  inSlide: function (slide) {
    const round = (v) => Math.round(v * 10) / 10;
    const label = (el) => {
      const name = el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
      const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
      return text ? `${name} "${text.slice(0, 32)}${text.length > 32 ? '…' : ''}"` : name;
    };
    // This function is sent to the page as text and cannot see LIMITS: ESCAPE and SPILL
    // are the same px as LIMITS.escape and LIMITS.spill.
    const ESCAPE = 1;
    const SPILL = 4;
    const found = { escapes: [], clips: [], spills: [], leaks: [] };
    const frame = slide.getBoundingClientRect(); // the slide is the 1280 x 720 frame
    const pad = getComputedStyle(slide);
    const marginRight = frame.right - parseFloat(pad.paddingRight);
    const sideways = new Map();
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
      // Content past the side of a box that does not cut it, from the end of the content.
      const runs = style.overflowX === 'visible' && el.tagName.toLowerCase() !== 'svg' ? el.scrollWidth - el.clientWidth : 0;
      if (runs <= SPILL) continue;
      const end = r.left + el.clientLeft + el.scrollWidth;
      // Into the slide's margin and still inside the frame: text-margin's, not ours.
      if (r.right >= marginRight - ESCAPE && end <= frame.right + ESCAPE) continue;
      sideways.set(el, { place: label(el), over: runs, box: [el.clientWidth, el.clientHeight, r.left - frame.left, r.top - frame.top].map(Math.round), frame: round(Math.max(0, end - frame.right)) });
    }
    // One entry per spill: the innermost box, the one whose own content is what spills.
    const spilled = new Map();
    for (const [el, spill] of sideways) {
      if (![...sideways.keys()].some((other) => other !== el && el.contains(other))) spilled.set(el, spill);
    }

    // Text that falls out of a box that paints around it. Each line is cut back to its line
    // box (the content area of a tight line passes it on both sides), and held to the
    // nearest box up the tree that has a fill of its own: the box that clips is the clip's,
    // the one positioned by hand is its own, and the one that only lays out is not a wall.
    const alpha = (c) => {
      if (c === 'transparent') return 0;
      const slash = c.split('/');
      if (slash.length > 1) return parseFloat(slash[1]);
      const m = c.match(/^rgba\(([^)]*)\)/);
      return m ? parseFloat(m[1].split(',')[3]) : 1;
    };
    const fills = (s) => alpha(s.backgroundColor) > 0 || s.backgroundImage !== 'none';
    // One line of text, or several, set in `parent` whose line height is `lineHeight`: does
    // it fall out of the box that paints around it? The body is the same for a text node and
    // for the text a stylesheet writes.
    const falls = (parent, lines, lineHeight) => {
      const trim = (q) => (lineHeight && q.height > lineHeight ? (q.height - lineHeight) / 2 : 0);
      const top = Math.min(...lines.map((q) => q.top + trim(q)));
      const bottom = Math.max(...lines.map((q) => q.bottom - trim(q)));
      let wall = null;
      for (let at = parent; at && at !== slide; at = at.parentElement) {
        const s = getComputedStyle(at);
        if (s.visibility === 'hidden' || parseFloat(s.opacity) === 0) break;
        if (s.overflowX !== 'visible' || s.overflowY !== 'visible') break;
        if (fills(s)) { wall = at; break; }
        if (s.position === 'absolute' || s.position === 'fixed') break;
      }
      if (!wall) return;
      const w = wall.getBoundingClientRect();
      const over = Math.max(bottom - w.bottom, w.top - top);
      if (over <= SPILL) return;
      const before = spilled.get(wall);
      if (before) before.over = Math.max(before.over, round(over));
      else spilled.set(wall, { place: label(wall), over: round(over), box: [w.width, w.height, w.left - frame.left, w.top - frame.top].map(Math.round), frame: 0 });
    };
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!node.textContent.trim() || !parent || parent.closest('svg')) continue;
      range.selectNodeContents(node);
      const lines = [...range.getClientRects()].filter((q) => q.width > 0 && q.height > 0);
      if (!lines.length) continue;
      falls(parent, lines, parseFloat(getComputedStyle(parent).lineHeight)); // NaN for "normal"
    }
    // The text a stylesheet writes (#314): a ::before or an ::after with a string for its
    // content is no text node, so a Range reaches nothing of it. A span of the pseudo's own
    // computed style stands in its place for a moment, and what it paints is held to the
    // frame and to the box around it like any other line.
    const hide = document.createElement('style');
    hide.textContent = '[data-probe="before"]::before,[data-probe="after"]::after{content:none!important}';
    document.head.appendChild(hide);
    try {
      for (const el of [slide, ...slide.querySelectorAll('*')]) {
        if (el instanceof SVGElement || el.closest('script,style') || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
        for (const which of ['before', 'after']) {
          const cs = getComputedStyle(el, `::${which}`);
          const text = [...String(cs.content || '').matchAll(/"((?:[^"\\]|\\.)*)"|attr\(([^)]+)\)/g)]
            .map((m) => (m[2] === undefined ? m[1].replace(/\\(.)/g, '$1') : el.getAttribute(m[2].trim()) || '')).join('');
          if (!text.trim() || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
          const lineHeight = parseFloat(cs.lineHeight);
          const probe = document.createElement('span');
          for (const prop of cs) if (prop !== 'content' && !/^(animation|transition)/.test(prop)) probe.style.setProperty(prop, cs.getPropertyValue(prop));
          probe.textContent = text;
          el.setAttribute('data-probe', which);
          el.insertBefore(probe, which === 'before' ? el.firstChild : null);
          range.selectNodeContents(probe);
          const lines = [...range.getClientRects()].filter((q) => q.width > 0 && q.height > 0);
          if (lines.length) {
            const trim = (q) => (lineHeight && q.height > lineHeight ? (q.height - lineHeight) / 2 : 0);
            const ink = {
              left: Math.min(...lines.map((q) => q.left)), right: Math.max(...lines.map((q) => q.right)),
              top: Math.min(...lines.map((q) => q.top + trim(q))), bottom: Math.max(...lines.map((q) => q.bottom - trim(q))),
            };
            const out = Math.max(frame.left - ink.left, frame.top - ink.top, ink.right - frame.right, ink.bottom - frame.bottom);
            const name = `${el.tagName.toLowerCase()}${el.classList.length ? `.${[...el.classList].join('.')}` : ''}::${which} "${text.trim().slice(0, 32)}${text.trim().length > 32 ? '…' : ''}"`;
            if (out > 0) found.escapes.push({ place: name, over: round(out), box: [ink.left - frame.left, ink.top - frame.top, ink.right - ink.left, ink.bottom - ink.top].map(Math.round) });
            falls(el, lines, lineHeight);
          }
          probe.remove();
          el.removeAttribute('data-probe');
        }
      }
    } finally {
      hide.remove();
    }
    found.spills.push(...spilled.values());

    const ctx = document.createElement('canvas').getContext('2d');
    const cuts = (svg) => getComputedStyle(svg).overflowX !== 'visible' || getComputedStyle(svg).overflowY !== 'visible';
    // How far a screen rectangle passes `box`, and the frame for what no svg cuts.
    const passes = (r, box) => Math.max(box.left - r.left, r.right - box.right, box.top - r.top, r.bottom - box.bottom);
    const hold = (svg, r, place, what) => {
      const past = passes(r, svg.getBoundingClientRect());
      if (past > 0 && (what === 'shape' ? cuts(svg) : true)) {
        found.leaks.push({ place, over: round(past), what });
        return;
      }
      // An svg that does not cut lets its pieces reach as far as the frame: the kit's .wires.
      const out = passes(r, frame);
      if (!cuts(svg) && out > 0) found.escapes.push({ place, over: round(out), box: [r.left - frame.left, r.top - frame.top, r.right - r.left, r.bottom - r.top].map(Math.round) });
    };
    for (const text of slide.querySelectorAll('svg text')) {
      const svg = text.ownerSVGElement;
      if (!svg || !text.getScreenCTM()) continue;
      const own = [...text.childNodes].some((c) => c.nodeType === Node.TEXT_NODE && c.textContent.trim());
      const lines = [...(own ? [text] : []), ...[...text.querySelectorAll('tspan')].filter((t) => [...t.childNodes].some((c) => c.nodeType === Node.TEXT_NODE && c.textContent.trim()))];
      for (const line of lines) {
        const content = line === text ? [...text.childNodes].filter((c) => c.nodeType === Node.TEXT_NODE).map((c) => c.textContent).join('') : line.textContent;
        const count = line.getNumberOfChars();
        if (!content.trim() || count === 0) continue;
        const style = getComputedStyle(line);
        ctx.font = `${style.fontStyle === 'italic' ? 'italic' : 'normal'} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const ink = ctx.measureText(content.trim());
        // The ink as a rectangle on the baseline, in the line's own space: from where it
        // starts to where it ends, up by what its glyphs rise and down by what they fall.
        // The line's own matrix carries the four corners to the screen, turned as it is.
        const start = line.getStartPositionOfChar(0);
        const end = line.getEndPositionOfChar(count - 1);
        const along = Math.hypot(end.x - start.x, end.y - start.y);
        if (along === 0) continue;
        const ux = (end.x - start.x) / along;
        const uy = (end.y - start.y) / along;
        const matrix = line.getScreenCTM();
        const corners = [[start, ink.actualBoundingBoxAscent], [end, ink.actualBoundingBoxAscent], [end, -ink.actualBoundingBoxDescent], [start, -ink.actualBoundingBoxDescent]]
          .map(([p, up]) => new DOMPoint(p.x + uy * up, p.y - ux * up).matrixTransform(matrix));
        const xs = corners.map((c) => c.x);
        const ys = corners.map((c) => c.y);
        hold(svg, { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }, `svg text "${content.trim().slice(0, 32)}"`, 'ink');
      }
    }
    // The shapes: each one is held to the svg that cuts it, or to the frame when none does.
    // What a mask or a clip-path hides on purpose, and what only defines (a marker, a
    // pattern, a gradient), is not drawn where it is written.
    for (const shape of slide.querySelectorAll('svg :is(rect, circle, ellipse, line, polyline, polygon, path, image)')) {
      if (shape.closest('defs, clipPath, mask, marker, pattern, symbol, [clip-path], [mask]')) continue;
      const svg = shape.ownerSVGElement;
      const r = shape.getBoundingClientRect();
      if (!svg || (r.width === 0 && r.height === 0)) continue;
      const gist = shape.getAttribute('d') || shape.getAttribute('points')
        || ['x', 'y', 'width', 'height', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2'].filter((a) => shape.hasAttribute(a)).map((a) => `${a}=${shape.getAttribute(a)}`).join(' ');
      hold(svg, r, `svg ${shape.tagName.toLowerCase()}${gist ? ` "${gist.slice(0, 36)}${gist.length > 36 ? '…' : ''}"` : ''}`, 'shape');
    }
    // The slide cuts at the frame: more content than 1280 x 720 and nothing above said so
    // (a pseudo-element's text, a piece nothing else measures).
    const acrossSlide = slide.scrollWidth - slide.clientWidth;
    const downSlide = slide.scrollHeight - slide.clientHeight;
    if ((acrossSlide > 0 || downSlide > 0) && !found.escapes.length && !found.spills.length && !found.clips.length) {
      found.clips.push({ place: 'the slide', over: Math.max(acrossSlide, downSlide), scroll: [slide.scrollWidth, slide.scrollHeight], box: [slide.clientWidth, slide.clientHeight] });
    }
    return found;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      const { escapes = [], clips = [], spills = [], leaks = [] } = measured || {};
      for (const e of escapes) {
        if (e.over > LIMITS.escape) entries.push({ slide: n, place: e.place, measure: `${e.over} px past the 1280 x 720 frame (box at ${e.box[0]},${e.box[1]} ${e.box[2]}x${e.box[3]}; limit ${LIMITS.escape})` });
      }
      for (const c of clips) {
        if (c.over > LIMITS.clip) entries.push({ slide: n, place: c.place, measure: `cuts its content: ${c.scroll[0]}x${c.scroll[1]} in a box of ${c.box[0]}x${c.box[1]} (limit ${LIMITS.clip} px)` });
      }
      for (const s of spills) {
        if (s.over > LIMITS.spill) entries.push({ slide: n, place: s.place, measure: `runs ${s.over} px past its box${s.frame > LIMITS.escape ? `, ${s.frame} px past the 1280 x 720 frame` : ''} (box ${s.box[0]}x${s.box[1]} at ${s.box[2]},${s.box[3]}; limit ${LIMITS.spill})` });
      }
      for (const l of leaks) {
        if (l.over > LIMITS.leak) entries.push({ slide: n, place: l.place, measure: `${l.what === 'shape' ? 'shape' : 'ink'} ${l.over} px past its svg (limit ${LIMITS.leak})` });
      }
    }
    return entries;
  },
};
