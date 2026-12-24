// Ruler: a colour whose hue is not the accent's (#287, #316). The kit paints in greys and one
// accent, the terracotta (assets/kit/KIT.md: «sem verde»), so a saturated colour of any other
// hue is a HINT that names the element, the property and the colour; it catches the green.
//
// It reads the COMPUTED style of everything on the slide, as the browser resolved it --
// the protocol's measure was the source markup (spec #271, the hypothesis at the end of
// «A checagem de render»): text colour on an element that owns text, its text-fill colour
// and its decoration, the background -- colour, and the colours of a gradient in a
// background-image or a border-image --, the borders and outline that are drawn, shadows,
// ::before and ::after, the background of the outer <svg>, the accent-color of a native
// control, and on svg the fill and stroke of each shape and the stop colours of the
// gradients a shape paints with (a gradient nothing paints with paints nothing).
//
// WHAT IS MEASURED IS WHAT IS PAINTED (#316). A translucent colour is composed over what
// lies under it -- the backgrounds of the ancestors, down to the slide -- before its
// chroma, the largest channel minus the smallest, is read, so a card tinted green at an
// alpha of .15 is measured as the dark green the screen shows. A chroma of CHROMA_MIN of
// 255 or more on that composite is a colour; the greys and the translucent whites and
// blacks of the kit have none. Its hue is the accent's when it lies within HUE_SPAN degrees
// of the hue of ACCENT, so a translucent or lighter terracotta is still the accent.
//
// Two things turn colour without naming one, and are told as what they are: a filter that
// turns hue (hue-rotate, sepia) over whatever is under it, and a native <progress>, <meter>,
// checkbox, radio or range whose accent-color is auto, painted in the system's own blue.
//
// Not measured: the pixels of an embedded image. One entry per slide and colour.
const ACCENT = '#F77C55';
// The least chroma, in 255ths, that a painted colour must have to be a colour. A card tinted
// at an alpha of .1 to .15 over the kit's near-black measures 19 to 26, a navy ground 21: the
// line sits under all of them and over the faint tints (a #12141A has 8) nobody sees.
const CHROMA_MIN = 12;
const HUE_SPAN = 8;

const hueOf = ([r, g, b]) => {
  const max = Math.max(r, g, b);
  const c = max - Math.min(r, g, b);
  if (!c) return null;
  const h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return (h * 60 + 360) % 360;
};
const ACCENT_HUE = hueOf([1, 3, 5].map((i) => parseInt(ACCENT.slice(i, i + 2), 16)));

module.exports = {
  output: 'hint',
  repair: `paint it grey, or with the accent ${ACCENT} where the slide's one point is -- the kit has no other hue; take out the filter that turns hue, and set a native control's accent-color to the accent`,
  ACCENT,
  CHROMA_MIN,
  HUE_SPAN,

  // In the page: every colour that is not grey, with the first place that paints it and what
  // lies under it, and the places that turn colour without naming one.
  inSlide: function (slide) {
    const colours = new Map();
    const shifts = [];
    const label = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '')
      + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    // A computed colour is rgb() or rgba(), unless it was written in another space --
    // oklch(), color(), color-mix() -- and then one pixel painted with it says its sRGB.
    const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const srgb = (token) => {
      const m = /^rgba?\(([^)]+)\)$/.exec(token);
      if (m) {
        const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
        return [r, g, b, a];
      }
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = 'rgba(0, 0, 0, 0)';
      pixel.fillStyle = token;
      pixel.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
      return [r, g, b, Math.round((a / 255) * 1000) / 1000];
    };
    // What lies under an element: the backgrounds of its ancestors composed from the page down,
    // and, when the paint is the element's own text, its own background too.
    const under = (el, own) => {
      const chain = [];
      for (let n = own ? el : el.parentElement; n; n = n.parentElement) chain.unshift(n);
      let rgb = [255, 255, 255];
      for (const n of chain) {
        const [r, g, b, a] = srgb(getComputedStyle(n).backgroundColor);
        if (a > 0) rgb = [r * a + rgb[0] * (1 - a), g * a + rgb[1] * (1 - a), b * a + rgb[2] * (1 - a)];
      }
      return rgb.map(Math.round);
    };
    const add = (value, place, el, own) => {
      for (const m of String(value || '').matchAll(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^)]*\)/g)) {
        const [r, g, b, a] = srgb(m[0]);
        if (!a || r === g && g === b) continue;
        const key = `${r},${g},${b},${a}`;
        if (colours.has(key)) colours.get(key).count += 1;
        else colours.set(key, { rgba: [r, g, b, a], under: a < 1 ? under(el, own) : null, place, count: 1 });
      }
    };
    // The colours a gradient names, not the pictures a url() points at.
    const inks = (value) => String(value || '').replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, '');
    const ownsText = (el) => [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    const drawn = (s, side) => parseFloat(s[`border${side}Width`]) > 0 && !['none', 'hidden'].includes(s[`border${side}Style`]);
    const shapes = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'use']);
    const IMAGES = ['background-image', 'border-image-source', 'list-style-image'];
    // The gradients something paints with: the url(#id) in the fill or stroke of a shape, and
    // the gradient it takes its stops from by href.
    const used = new Set();
    for (const el of slide.querySelectorAll('*')) {
      if (!(el instanceof SVGElement) || !shapes.has(el.tagName.toLowerCase())) continue;
      const s = getComputedStyle(el);
      for (const value of [s.fill, s.stroke]) {
        const m = /url\(\s*["']?[^"')]*#([^"')]+)["']?\s*\)/.exec(value);
        if (m) used.add(m[1]);
      }
    }
    for (let grew = true; grew;) {
      grew = false;
      for (const id of [...used]) {
        const server = document.getElementById(id);
        const via = server && (server.getAttribute('href') || server.getAttribute('xlink:href') || '').replace(/^.*#/, '');
        if (via && !used.has(via)) { used.add(via); grew = true; }
      }
    }
    for (const el of [slide, ...slide.querySelectorAll('*')]) {
      const tag = el.tagName.toLowerCase();
      const s = getComputedStyle(el);
      const where = label(el);
      if (tag === 'stop') {
        if (el.parentElement && used.has(el.parentElement.id)) add(s.stopColor, `${where} stop-color`, el);
        continue;
      }
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      if (s.filter && s.filter !== 'none') {
        add(s.filter, `${where} filter`, el);
        const turn = /hue-rotate\(\s*(-?[\d.]+)(deg|grad|rad|turn)?\s*\)/.exec(s.filter);
        const turned = turn ? ((parseFloat(turn[1]) * { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 }[turn[2] || 'deg']) % 360 + 360) % 360 : 0;
        const sepia = /sepia\(\s*([\d.]+)(%?)\s*\)/.exec(s.filter);
        if (turned > 0.5 && turned < 359.5) shifts.push({ place: `${where} filter`, measure: `filter: ${turn[0]} turns the hue of everything under it by ${Math.round(turned)}°` });
        else if (sepia && parseFloat(sepia[1]) / (sepia[2] ? 100 : 1) > 0) shifts.push({ place: `${where} filter`, measure: `filter: ${sepia[0]} tints everything under it brown` });
      }
      // An outer <svg> is a box in the page, with a background and borders of its own; inside it,
      // only the shapes and the text paint.
      if (el instanceof SVGElement && !(tag === 'svg' && !el.ownerSVGElement)) {
        if (!shapes.has(tag)) continue;
        if (tag !== 'line' && s.fill !== 'none') add(s.fill, `${where} fill`, el);
        if (s.stroke !== 'none' && parseFloat(s.strokeWidth) > 0) add(s.stroke, `${where} stroke`, el);
        continue;
      }
      if (ownsText(el)) {
        add(s.color, `${where} color`, el, true);
        if (s.webkitTextFillColor !== s.color) add(s.webkitTextFillColor, `${where} text-fill-color`, el, true);
        if (s.textDecorationLine !== 'none') add(s.textDecorationColor, `${where} text-decoration`, el, true);
        add(s.textShadow, `${where} text-shadow`, el, true);
      }
      add(s.backgroundColor, `${where} background`, el);
      for (const prop of IMAGES) add(inks(s.getPropertyValue(prop)), `${where} ${prop}`, el);
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (drawn(s, side)) add(s[`border${side}Color`], `${where} border-${side.toLowerCase()}`, el);
      if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) add(s.outlineColor, `${where} outline`, el);
      add(s.boxShadow, `${where} box-shadow`, el);
      // A native control paints in the system's accent unless it is told another.
      if (s.appearance !== 'none' && (tag === 'progress' || tag === 'meter' || (tag === 'input' && ['range', 'checkbox', 'radio'].includes(el.type)))) {
        if (s.accentColor === 'auto') shifts.push({ place: where, measure: `a native <${tag}> paints in the system's accent colour (accent-color: auto), not the kit's` });
        else add(s.accentColor, `${where} accent-color`, el);
      }
      for (const pseudo of ['::before', '::after']) {
        const p = getComputedStyle(el, pseudo);
        if (p.content === 'none' || p.content === 'normal') continue;
        add(p.backgroundColor, `${where}${pseudo} background`, el);
        for (const prop of IMAGES) add(inks(p.getPropertyValue(prop)), `${where}${pseudo} ${prop}`, el);
        if (p.content !== '""') add(p.color, `${where}${pseudo} color`, el, true);
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (drawn(p, side)) add(p[`border${side}Color`], `${where}${pseudo} border-${side.toLowerCase()}`, el);
      }
    }
    return { colours: [...colours.values()], shifts };
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      const { colours = [], shifts = [] } = measured || {};
      for (const { rgba: [r, g, b, a], under, place, count } of colours) {
        // What the screen shows: the colour composed over what lies under it.
        const paint = under ? [r, g, b].map((v, i) => Math.round(v * a + under[i] * (1 - a))) : [r, g, b];
        const chroma = Math.max(...paint) - Math.min(...paint);
        const hue = hueOf(paint);
        if (chroma < CHROMA_MIN || hue === null) continue;
        const off = Math.abs(((hue - ACCENT_HUE + 540) % 360) - 180);
        if (off <= HUE_SPAN) continue;
        const colour = a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
        entries.push({
          slide: n,
          place,
          measure: `${colour} at hue ${Math.round(hue)}°, ${Math.round(off)}° off the accent's ${Math.round(ACCENT_HUE)}°${a === 1 ? '' : `, painted as rgb(${paint.join(', ')})`}${count > 1 ? ` -- painted ${count} times on this slide` : ''}`,
        });
      }
      for (const { place, measure } of shifts) entries.push({ slide: n, place, measure });
    }
    return entries;
  },
};
