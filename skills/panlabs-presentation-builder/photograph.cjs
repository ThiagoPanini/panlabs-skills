#!/usr/bin/env node
// The photographer (#274): opens an assembled deck in the machine's Chrome or
// Chromium at 1280 x 720 and writes one PNG per slide, so what the audience
// will see is looked at, never guessed from the markup.
//
//   node photograph.cjs <deck>/deck.html [<out-dir>]    default <deck>/photos/
//
// The deck opens with ?still, the stage's frozen mode: no entrance motion and
// every step revealed, so each photo is the slide's final state. Beside the
// PNGs it writes photos.json -- per slide, the boxes of the icons and of the
// assembler's warning marks as laid out, plus every request the page made
// outside itself and the state of each embedded face. The render check grows
// from here (#275); this file only photographs and reports what it saw.
const fs = require('fs');
const path = require('path');
const { launch, findChrome } = require('./cdp.cjs');

const WIDTH = 1280;
const HEIGHT = 720;

// Runs in the page: what the current slide laid out, in viewport pixels.
function measureSlide() {
  const slide = document.querySelector('.stage > .slide.is-current');
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
  return {
    icons: [...slide.querySelectorAll('svg.icon')].map(box),
    warnings: [...slide.querySelectorAll('.assembly-warning')].map(box),
  };
}

async function photograph(deckPath, outDir) {
  const deck = path.resolve(deckPath);
  const page = `file://${deck}`;
  fs.mkdirSync(outDir, { recursive: true });
  for (const old of fs.readdirSync(outDir)) {
    if (/^\d+\.png$/.test(old) || old === 'photos.json') fs.rmSync(path.join(outDir, old));
  }
  const browser = await launch({ width: WIDTH, height: HEIGHT });
  const requests = [];
  try {
    await browser.gotoWatched(`${page}?still#1`, (url) => {
      if (!url.startsWith('data:') && url.split(/[?#]/)[0] !== page) requests.push(url);
    });
    const count = await browser.evaluate("() => window.deck ? window.deck.count : document.querySelectorAll('.stage > .slide').length");
    const slides = [];
    for (let i = 0; i < count; i++) {
      await browser.evaluate(`() => new Promise((done) => { if (window.deck) window.deck.show(${i}, 0); requestAnimationFrame(() => requestAnimationFrame(done)); })`);
      const measured = await browser.evaluate(measureSlide.toString());
      const png = `${String(i + 1).padStart(2, '0')}.png`;
      fs.writeFileSync(path.join(outDir, png), Buffer.from(await browser.shot(), 'base64'));
      slides.push({ n: i + 1, png, ...measured });
    }
    const fonts = await browser.evaluate("() => [...document.fonts].map((f) => ({ family: f.family.replace(/[\"']/g, ''), weight: f.weight, status: f.status }))");
    const manifest = { deck, width: WIDTH, height: HEIGHT, count, requests, fonts, slides };
    fs.writeFileSync(path.join(outDir, 'photos.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    return manifest;
  } finally {
    await browser.close();
  }
}

async function main() {
  const [deckPath, outArg] = process.argv.slice(2);
  if (!deckPath || !fs.existsSync(deckPath)) {
    console.error('usage: node photograph.cjs <deck>/deck.html [<out-dir>] -- name an assembled deck that exists');
    process.exit(2);
  }
  if (!findChrome()) {
    console.error('no Chrome or Chromium found: install one (npx playwright install chromium) or point CHROME_BIN at its binary');
    process.exit(3);
  }
  const outDir = path.resolve(outArg || path.join(path.dirname(deckPath), 'photos'));
  const manifest = await photograph(deckPath, outDir);
  console.log(`${outDir}: ${manifest.count} slides photographed at ${WIDTH} x ${HEIGHT}`);
  for (const url of manifest.requests) console.log(`warning: the deck asked for something outside itself: ${url}`);
}

if (require.main === module) {
  main().catch((error) => { console.error(`photograph failed: ${error.message}`); process.exit(1); });
}

module.exports = { photograph };
