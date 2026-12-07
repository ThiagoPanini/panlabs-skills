// The proof of the remote-request ruler (#275, #337): a deck is one file, so anything it
// fetches from outside the file -- over the network or from a path beside it -- is a
// failure that names the slide and the URL.
//
// Two plants of #275, the two ways a deck reaches out over the network: an image on slide
// 3 and a face on slide 5, each fetched over https:. The domain is .invalid, so even a
// check that forgot to block the network would not reach anyone.
//
// Two plants of #337, the two ways the ruler used to let a deck out of the file in silence:
//   - a path beside the deck (<img src="local.png"> and background-image:url(local.png),
//     with the PNG really there): file: was allowed, the image painted, the check was green,
//     and the deck copied alone pinned a broken image. The plant puts the PNG beside the
//     deck, so the only thing that can accuse it is the ruler.
//   - a <video preload="none"> that names an https: URL: the browser never asks for it
//     during the check, so a ruler that judged only the requests made never saw it.
// And one guard against the cure being worse than the disease: a deck in a folder with a
// space in its name, with a <use href="#id"> inside it, is the deck pointing at itself and
// stays clean.
//
// And one from the review of the code (#271): a srcset carries a data: image as the repair of
// this very ruler asks. The URI holds a comma (`data:image/png;base64,iVBOR...`), so a srcset
// cut at every comma left the base64 tail as a path beside the deck, and the ruler accused the
// image that was already embedded. The plant holds the embedded candidates -- in an <img> and in
// a <picture> -- beside one candidate that really is remote, after a data: one: only that one
// is accused, with its own URL.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { rulerCase, conclude, plantInSlide, renderCheck, entriesOf, reporter, gist, SKILL, SMOKE } = require('../proof_driver.cjs');

// A 1 x 1 PNG: small enough to sit in the proof, real enough for the browser to decode.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

const mine = (run) => entriesOf(run.result, 'failures').filter((e) => e.ruler === 'remote-request');

// The image and the background beside the deck, on slide 3, with the PNG written next to
// deck.html once the assembler has made it.
function besideTheDeck() {
  const { failures, check } = reporter();
  const root = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'remote-request-proof-'));
  const real = fs.readFileSync(SMOKE, 'utf8');
  console.log('   planting: slide 3 shows an image and a background named by a path beside the deck, the PNG there');
  const planted = plantInSlide(real, 3,
    '<img class="planted" src="local.png" alt="" width="40" height="40">'
    + '<div class="planted" style="background-image:url(local.png);width:40px;height:40px"></div>');
  const run = renderCheck(SKILL, path.join(root, 'beside'), planted, {
    onAssembled: (deck) => fs.writeFileSync(path.join(path.dirname(deck), 'local.png'), PNG),
  });
  const accused = mine(run);
  const loaded = run.result && !entriesOf(run.result, 'failures').some((e) => e.ruler === 'script-error' && /local\.png/.test(String(e.measure)));
  check(planted !== real && loaded,
    'planted: the PNG is beside the deck and the browser loaded it (the plant is the silent one)',
    `make the plant write local.png next to deck.html (the check said: ${run.result ? 'a script-error names local.png' : gist(run.out)})`);
  check(run.result && run.code === 1 && accused.length >= 2
    && accused.every((e) => e.slide === 3 && /^file:\/\/\/.*\/local\.png$/.test(String(e.measure))),
  `accused: remote-request lists the image and the background on slide 3, and the check exits ${run.code} (expected 1)`,
  `make rulers/remote-request.cjs fail a file: URL that is not the deck itself, in the requests made and in the src and url() the slide names (it said: ${JSON.stringify(accused.slice(0, 2))})`);
  check(accused.some((e) => /background-image/.test(String(e.place))) && accused.some((e) => /^img/.test(String(e.place))) && run.out.includes('→'),
    'named: one entry puts the image on the <img> and another puts the background on its element, and the report carries the repair',
    'make rulers/remote-request.cjs name the element and the property that point outside the file, and export the repair the check prints');
  return failures;
}

// A deck whose folder has a space in its name, with <use href="#id"> inside it: the deck
// pointing at itself, nothing fetched.
function theDeckItself() {
  const { failures, check } = reporter();
  const root = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'remote-request-proof-'));
  const real = fs.readFileSync(SMOKE, 'utf8');
  console.log('   guarding: a <use href="#id"> inside a deck in a folder with a space in its name points at the deck itself');
  const planted = plantInSlide(real, 3,
    '<svg class="planted" width="40" height="40" viewBox="0 0 10 10"><defs><symbol id="planted-shape" viewBox="0 0 10 10"><rect width="10" height="10"/></symbol></defs>'
    + '<use href="#planted-shape"/></svg>');
  const run = renderCheck(SKILL, path.join(root, 'a folder with a space'), planted);
  const accused = mine(run);
  check(planted !== real && run.result && !accused.length && run.code === 0,
    `clean: the deck pointing at itself is not accused (${accused.length} entries) and the check exits ${run.code} (expected 0)`,
    run.result
      ? `make rulers/remote-request.cjs (and the page URL in check.cjs) know the deck itself, percent-encoded as the browser writes it: it accused ${JSON.stringify(accused.slice(0, 2))}`
      : `make check.cjs finish on a deck in a folder with a space: ${gist(run.out)}`);
  return failures;
}

// A srcset whose candidates are data: images, the commas of their URIs inside them, beside one
// remote candidate after them.
function embeddedSrcset() {
  const { failures, check } = reporter();
  const root = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'remote-request-proof-'));
  const real = fs.readFileSync(SMOKE, 'utf8');
  const data = `data:image/png;base64,${PNG.toString('base64')}`;
  console.log('   planting: slide 3 embeds its srcset candidates as data: images, and names one remote candidate after them');
  const planted = plantInSlide(real, 3,
    `<img class="planted" src="${data}" srcset="${data} 2x" alt="" width="40" height="40">`
    + `<picture><source srcset="${data} 1x, ${data} 2x"><img class="planted" src="${data}" alt="" width="40" height="40"></picture>`
    + `<img class="planted" src="${data}" srcset="${data} 1x, https://example.invalid/planted.png 2x" alt="" width="40" height="40">`);
  const run = renderCheck(SKILL, path.join(root, 'srcset'), planted);
  const accused = mine(run);
  check(planted !== real && run.result,
    'planted: the srcsets carry the embedded candidates and one remote one',
    `make check.cjs finish on the planted deck: ${gist(run.out)}`);
  check(run.result && accused.length === 1 && accused[0].slide === 3 && accused[0].measure === 'https://example.invalid/planted.png' && run.code === 1,
    `accused: only the remote candidate, by its own URL, and the check exits ${run.code} (expected 1)`,
    `make rulers/remote-request.cjs read a srcset as the browser does -- the URL of a candidate is the run without a space, so the comma inside a data: URI is not a separator, and a candidate after one is still read (it said: ${JSON.stringify(accused.slice(0, 3))})`);
  return failures;
}

const failures = [
  ...rulerCase({
    ruler: 'remote-request',
    output: 'failures',
    defect: 'slide 3 shows an image fetched over https:',
    plant: (source) => plantInSlide(source, 3, '<img class="planted" src="https://example.invalid/planted.png" alt="" width="40" height="40">'),
    expect: { slide: 3, measure: /^https:\/\/example\.invalid\/planted\.png$/ },
  }),
  ...rulerCase({
    ruler: 'remote-request',
    output: 'failures',
    defect: 'slide 5 sets a line in a face fetched over https:',
    plant: (source) => plantInSlide(source, 5,
      '<style>@font-face { font-family: "Planted Face"; src: url("https://example.invalid/planted.woff2") format("woff2"); }</style>'
      + '<p style="font-family: \'Planted Face\', sans-serif">planted</p>'),
    expect: { slide: 5, measure: /^https:\/\/example\.invalid\/planted\.woff2$/ },
  }),
  ...rulerCase({
    ruler: 'remote-request',
    output: 'failures',
    defect: 'slide 4 holds a <video preload="none"> that names an https: URL the browser never asks for',
    plant: (source) => plantInSlide(source, 4, '<video class="planted" preload="none" src="https://example.invalid/planted.mp4" width="40" height="40"></video>'),
    expect: { slide: 4, measure: /^https:\/\/example\.invalid\/planted\.mp4$/ },
  }),
  ...besideTheDeck(),
  ...theDeckItself(),
  ...embeddedSrcset(),
];
conclude('remote-request', failures);
