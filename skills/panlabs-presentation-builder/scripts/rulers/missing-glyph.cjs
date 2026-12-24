// Ruler: a character the embedded faces do not have (#285). Inter and Paper Mono are
// embedded as subsets, and the subset's repertoire is in assets/kit/fonts/faces.json. Any
// character a slide paints outside that repertoire is a FAILURE: the browser paints it
// in some face of the machine, or as a box. An emoji is one; so is a typed sideways
// arrow -- the repertoire has the up and down ones only, and the stage's own help is
// the one place the sideways ones are painted (faces.json's stageOnly, not a slide's).
//
// What a slide paints: every text node in it, SVG text included; the text of a
// ::before or ::after; the marker of a list item, a string of list-style-type or the content
// of ::marker; the value of an <input> that shows text, or its placeholder when the value is
// empty (#316) -- a form control paints it, and it is no text node; and the tooltip the stage
// paints from a mark's data-tip, data-tip-label and data-tip-context. Whitespace and the characters that paint
// nothing (soft hyphen, zero-width joiners and spaces) are left out. The presenter
// note is not painted on a slide, so it is not read.
const fs = require('fs');
const path = require('path');

// The threshold is the repertoire itself, read from the one file the assembler embeds
// the faces from: a single character outside it counts.
const FACES = path.join(__dirname, '..', '..', 'assets', 'kit', 'fonts', 'faces.json');
const LIMITS = {
  // How many of a slide's characters outside the repertoire one entry names.
  shown: 12,
};

function repertoire() {
  return new Set([...JSON.parse(fs.readFileSync(FACES, 'utf8')).repertoire]);
}

module.exports = {
  output: 'failure',
  repair: 'rewrite each character the embedded faces lack with one they have, or draw it (an arrow is .arrow or .wires, a mark is an icon) -- the faces are subsets, and an emoji is never one',

  // In the page: every character this slide paints, each with the first place it is in.
  inSlide: function (slide) {
    const first = {};
    const label = (el) => {
      const name = el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
      const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
      return text ? `${name} "${text.slice(0, 32)}${text.length > 32 ? '…' : ''}"` : name;
    };
    const mono = (el) => getComputedStyle(el).fontFamily.includes('Paper Mono');
    const add = (text, place) => {
      for (const ch of text) if (!(ch in first)) first[ch] = place;
    };
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || parent.closest('script,style,template,noscript,.notes')) continue;
      add(node.textContent, { place: label(parent), mono: mono(parent) });
    }
    for (const el of [slide, ...slide.querySelectorAll('*')]) {
      if (el.closest('script,style,template,noscript,.notes')) continue;
      for (const pseudo of ['::before', '::after']) {
        const content = getComputedStyle(el, pseudo).content;
        for (const m of String(content || '').matchAll(/"((?:[^"\\]|\\.)*)"/g)) add(m[1].replace(/\\(.)/g, '$1'), { place: `${label(el)}${pseudo}`, mono: mono(el) });
      }
      // The marker of a list item: the content of ::marker if it has one, else the string of list-style-type.
      const style = getComputedStyle(el);
      if (style.display === 'list-item') {
        const marker = getComputedStyle(el, '::marker').content;
        const quoted = /"/.test(marker || '') ? marker : style.listStyleType;
        for (const m of String(quoted || '').matchAll(/"((?:[^"\\]|\\.)*)"/g)) add(m[1].replace(/\\(.)/g, '$1'), { place: `${label(el)}::marker`, mono: mono(el) });
      }
      if (el.tagName === 'INPUT' && ['text', 'search', 'url', 'email', 'tel', 'number', 'button', 'submit', 'reset'].includes(el.type)) {
        add(el.value || el.placeholder || '', { place: label(el), mono: mono(el) });
      }
      for (const attr of ['data-tip-label', 'data-tip', 'data-tip-context']) {
        const value = el.getAttribute(attr);
        if (value) add(value, { place: `the tooltip of ${label(el)}`, mono: false });
      }
    }
    return first;
  },

  judge({ slides }) {
    const has = repertoire();
    const silent = /[\s­͏᠎​-‏⁠-⁤︀-️﻿]/u;
    const entries = [];
    for (const { n, measured } of slides) {
      const byPlace = new Map();
      for (const [ch, at] of Object.entries(measured || {})) {
        if (has.has(ch) || silent.test(ch)) continue;
        const code = `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
        if (!byPlace.has(at.place)) byPlace.set(at.place, []);
        byPlace.get(at.place).push(`${ch} (${code}${at.mono ? ', mono' : ''})`);
      }
      for (const [place, chars] of byPlace) {
        const shown = chars.slice(0, LIMITS.shown).join(' ') + (chars.length > LIMITS.shown ? ` and ${chars.length - LIMITS.shown} more` : '');
        entries.push({ slide: n, place, measure: `outside the embedded faces: ${shown}` });
      }
    }
    return entries;
  },
};
