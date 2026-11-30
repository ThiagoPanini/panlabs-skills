// Ruler: a colour whose hue is not the accent's (#287). The kit paints in greys and one
// accent, the terracotta (kit/KIT.md: «sem verde»), so a saturated colour of any other
// hue is a HINT that names the element, the property and the colour; it catches the green.
//
// It reads the COMPUTED style of everything on the slide, as the browser resolved it --
// the protocol's measure was the source markup (spec #271, the hypothesis at the end of
// «A checagem de render»): text colour on an element that owns text, background, the
// borders and outline that are drawn, text decoration, shadows, ::before and ::after, and
// on svg the fill and stroke of each shape and the stop colours of gradients. A colour is
// saturated when its chroma -- the largest channel minus the smallest, times its alpha --
// reaches CHROMA_MIN of 255; the greys and the translucent whites and blacks of the kit
// have none. Its hue is the accent's when it lies within HUE_SPAN degrees of the hue of
// ACCENT, so a translucent or lighter terracotta is still the accent. Not measured: the
// pixels of an embedded image. One entry per slide and colour.
const ACCENT = '#F77C55';
const CHROMA_MIN = 26;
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
  repair: `paint it grey, or with the accent ${ACCENT} where the slide's one point is -- the kit has no other hue`,
  ACCENT,
  CHROMA_MIN,
  HUE_SPAN,

  // In the page: every colour that is not grey, with the first place that paints it.
  inSlide: function (slide) {
    const colours = new Map();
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
    const add = (value, place) => {
      for (const m of String(value || '').matchAll(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^)]*\)/g)) {
        const [r, g, b, a] = srgb(m[0]);
        if (!a || r === g && g === b) continue;
        const key = `${r},${g},${b},${a}`;
        if (colours.has(key)) colours.get(key).count += 1;
        else colours.set(key, { rgba: [r, g, b, a], place, count: 1 });
      }
    };
    const ownsText = (el) => [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    const drawn = (s, side) => parseFloat(s[`border${side}Width`]) > 0 && !['none', 'hidden'].includes(s[`border${side}Style`]);
    const shapes = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'use']);
    for (const el of [slide, ...slide.querySelectorAll('*')]) {
      const tag = el.tagName.toLowerCase();
      const s = getComputedStyle(el);
      const where = label(el);
      if (tag === 'stop') { add(s.stopColor, `${where} stop-color`); continue; }
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      if (el instanceof SVGElement) {
        if (!shapes.has(tag)) continue;
        if (tag !== 'line' && s.fill !== 'none') add(s.fill, `${where} fill`);
        if (s.stroke !== 'none' && parseFloat(s.strokeWidth) > 0) add(s.stroke, `${where} stroke`);
        continue;
      }
      if (ownsText(el)) {
        add(s.color, `${where} color`);
        if (s.textDecorationLine !== 'none') add(s.textDecorationColor, `${where} text-decoration`);
        add(s.textShadow, `${where} text-shadow`);
      }
      add(s.backgroundColor, `${where} background`);
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (drawn(s, side)) add(s[`border${side}Color`], `${where} border-${side.toLowerCase()}`);
      if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) add(s.outlineColor, `${where} outline`);
      add(s.boxShadow, `${where} box-shadow`);
      for (const pseudo of ['::before', '::after']) {
        const p = getComputedStyle(el, pseudo);
        if (p.content === 'none' || p.content === 'normal') continue;
        add(p.backgroundColor, `${where}${pseudo} background`);
        if (p.content !== '""') add(p.color, `${where}${pseudo} color`);
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (drawn(p, side)) add(p[`border${side}Color`], `${where}${pseudo} border-${side.toLowerCase()}`);
      }
    }
    return [...colours.values()];
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      for (const { rgba: [r, g, b, a], place, count } of measured || []) {
        const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) * a;
        const hue = hueOf([r, g, b]);
        if (chroma < CHROMA_MIN || hue === null) continue;
        const off = Math.abs(((hue - ACCENT_HUE + 540) % 360) - 180);
        if (off <= HUE_SPAN) continue;
        const colour = a === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a})`;
        entries.push({
          slide: n,
          place,
          measure: `${colour} at hue ${Math.round(hue)}°, ${Math.round(off)}° off the accent's ${Math.round(ACCENT_HUE)}°${count > 1 ? ` -- painted ${count} times on this slide` : ''}`,
        });
      }
    }
    return entries;
  },
};
