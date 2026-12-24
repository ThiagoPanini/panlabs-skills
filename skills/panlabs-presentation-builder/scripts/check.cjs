#!/usr/bin/env node
// The render check (#275, grown from #274's photographer): opens an assembled deck in
// the machine's Chrome or Chromium at 1280 x 720, photographs every slide, lets every
// ruler measure, lays the photos out on contact sheets, and returns a verdict.
//
//   node scripts/check.cjs <deck>/deck.html [<out-dir>]    default <deck>/photos/
//
// TWO OUTPUTS. A FAILURE keeps its slide from being handed over as ready. A HINT only
// points at a slide and a place, and the self-review judges it. A hint never moves the
// exit code:
//   0  no failure, hints or not
//   1  at least one failure
//   2  usage: no deck at that path
//   3  NOT REVIEWED: no Chrome or Chromium on this machine, or no Node 22 or newer to
//      drive it with. It is not a failure -- the deck goes out declared as not reviewed,
//      and the message says what was missing
//   4  NO VERDICT: the check itself broke (Chrome died, a ruler threw). Not the same as 3:
//      the deck is not handed over as not reviewed -- the session fixes what the message
//      points at and checks again, or says that the check broke and what to do (the
//      review of #271)
//
// THE CHECK NEVER EDITS THE DECK. It reads deck.html and writes only into <out-dir>:
// NN.png per slide, NN-0.png beside it for a slide built by steps (its beat zero),
// sheet-N.png contact sheets (nine slides each, numbered, the label red on a slide with a
// failure and amber on one with a hint), and check.json -- per slide its failures and its
// hints, every entry naming the ruler, the slide, the place, the measure and the repair, its steps
// and the photo of its beat zero (null without steps), plus `document` for what belongs
// to no single slide.
//
// THE COMPOSITION REPORT (#331) is the one thing the check says that is not a verdict: per
// slide, in `slides[].composition` and printed before the verdict, what the browser painted
// as text -- the vertical bands, each block that wraps and where, the rows whose blocks run
// different lengths (compose.cjs). The self-review reads it beside the contact sheet where it
// used to open every slide at full size.
//
// A RULER IS ONE FILE in the rulers folder beside this one, found by listing that
// folder: adding a ruler adds a file and touches nothing shared. A ruler exports
//   output   'failure' or 'hint' -- the one list it speaks in
//   repair   one imperative line, printed under its entries: how to fix what it found
//   inSlide  optional, a plain function the check runs IN THE PAGE once per slide as
//            inSlide(slideElement, n), after the slide settles; it returns JSON
//   judge    (seen) => [{ slide, place, measure }], with seen =
//            { count, slides: [{ n, steps, measured, zero }], requests: [{ url, slide }],
//              errors: [{ text, place, slide }] }
//            `measured` is what this ruler's inSlide returned on that slide in its final
//            state; `steps` is how many advances the slide takes to show whole, and on a
//            slide with steps `zero` is what inSlide returned at beat zero -- the slide
//            as it first appears -- null otherwise. `slide` on
//            a request or an error is the slide on screen when it happened -- for an
//            error thrown while the deck loads, the slide whose <section> holds the
//            line that threw -- and null when no slide owns it; an entry with slide null
//            belongs to the deck as a whole.
//
// The deck opens with ?still, the stage's frozen mode: no entrance motion and every step
// revealed, so each photo is the slide's final state. A slide built by steps is measured
// twice (#283): then the stage's deck.beat(0) puts it back at beat zero, still frozen, and
// it is photographed and measured again. Every request outside data: is
// recorded, and every one that would leave the machine is blocked first: measuring a
// deck never touches the network.
const fs = require('fs');
const path = require('path');
const { fileURLToPath, pathToFileURL } = require('url');
const { launch, findChrome } = require('./cdp.cjs');
const compose = require('./compose.cjs');

const WIDTH = 1280;
const HEIGHT = 720;
const RULERS = path.join(__dirname, 'rulers');
// What would leave the machine is blocked by its scheme. A request the page's loader makes
// is paused by Fetch.enable, whose patterns start at the first character of the URL: an svg
// written as text is a data: URL with an xmlns -- "http://www.w3.org/2000/svg" -- inside it,
// and Network.setBlockedURLs, which matches anywhere in a URL, blocked that image without a
// word (#329). A socket does not go through the loader, so it keeps the older list.
const LEAVING = ['http://*', 'https://*', 'ftp://*'];
const SOCKETS = ['ws://*', 'wss://*'];
const SHEET = { per: 9, cols: 3, tileW: 640, tileH: 360, gap: 12 };

class NotReviewed extends Error {}

// What the session reads when the connection to Chrome closed under the check: Chrome killed, most
// often by the machine for want of memory. It is no script of the deck, so the message does not send
// the session to hunt one, and it is no reason to touch the source: the check runs again (#271).
const wentAway = (at, said) => `Chrome went away ${at} (${said}), most often killed by the machine for want of memory, and nothing says the deck is at fault: run the check again, alone on the machine, before touching the source`;

function loadRulers() {
  const names = fs.existsSync(RULERS) ? fs.readdirSync(RULERS).filter((f) => f.endsWith('.cjs')).sort() : [];
  return names.map((file) => {
    const name = path.basename(file, '.cjs');
    const ruler = require(path.join(RULERS, file));
    if (!['failure', 'hint'].includes(ruler.output) || typeof ruler.judge !== 'function' || typeof ruler.repair !== 'string') {
      throw new NotReviewed(`the ruler ${name} must export output ('failure' or 'hint'), repair (one line) and judge(seen)`);
    }
    return { name, ...ruler };
  });
}

// A ruler's inSlide, as an expression the page can call. Method shorthand
// (`inSlide(slide) {}`) is not an expression, so it gets the `function` keyword.
function pageCall(fn, n) {
  const src = fn.toString();
  const expr = /^(async\s+)?(function\b|\(|[\w$]+\s*=>)/.test(src) ? src : `function ${src}`;
  return `() => (${expr})(document.querySelector('.stage > .slide.is-current'), ${n})`;
}

// Runs in the page: what the current slide laid out, in viewport pixels.
function measureSlide() {
  const slide = document.querySelector('.stage > .slide.is-current');
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
  return {
    icons: [...slide.querySelectorAll('svg.icon')].map(box),
    warnings: [...slide.querySelectorAll('.assembly-warning')].map(box),
    // A drawn chart, and how many of its data marks carry what the tooltip reads.
    charts: [...slide.querySelectorAll('figure.chart > svg')].map((svg) => {
      const marks = [...svg.querySelectorAll('[data-tip]')];
      const told = marks.filter((m) => m.getAttribute('data-tip').trim() && (m.getAttribute('data-tip-context') || '').trim());
      return { ...box(svg), marks: marks.length, told: told.length };
    }),
  };
}

// Runs in a blank page: one contact sheet, drawn on a canvas, returned as base64 PNG.
function drawSheet(tiles, { cols, tileW, tileH, gap }) {
  return (async () => {
    const rows = Math.ceil(tiles.length / cols);
    const canvas = document.createElement('canvas');
    canvas.width = gap + cols * (tileW + gap);
    canvas.height = gap + rows * (tileH + gap);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < tiles.length; i++) {
      const img = new Image();
      img.src = `data:image/png;base64,${tiles[i].b64}`;
      await img.decode();
      const x = gap + (i % cols) * (tileW + gap);
      const y = gap + Math.floor(i / cols) * (tileH + gap);
      ctx.drawImage(img, x, y, tileW, tileH);
      ctx.font = '16px monospace';
      const w = ctx.measureText(tiles[i].label).width + 12;
      ctx.fillStyle = tiles[i].tone;
      ctx.fillRect(x, y + tileH - 24, w, 24);
      ctx.fillStyle = '#fff';
      ctx.fillText(tiles[i].label, x + 6, y + tileH - 7);
    }
    return canvas.toDataURL('image/png').split(',')[1];
  })();
}

// A script that throws while the deck loads runs from somewhere in the file: the slide
// whose <section> holds that line is the one the error belongs to. Lines are 0-based, as
// the protocol reports them.
function slideOfLine(deck, count) {
  const text = fs.readFileSync(deck, 'utf8');
  const lineAt = (index) => text.slice(0, index).split('\n').length - 1;
  const spans = [...text.matchAll(/<section class="slide\b[^>]*>[\s\S]*?<\/section>/g)]
    .map((m) => [lineAt(m.index), lineAt(m.index + m[0].length)]);
  if (spans.length !== count) return () => null;
  return (line) => {
    const i = spans.findIndex(([from, to]) => line >= from && line <= to);
    return i < 0 ? null : i + 1;
  };
}

// A resource that fails to load -- an image that is not there -- is reported by the browser
// with its URL and no line. The slides whose markup names that file are the ones it belongs
// to (#329): the file's path from the deck's folder, as written or percent-encoded, between
// the characters that would make it the tail of another name.
function slidesOfFile(deck, count) {
  const text = fs.readFileSync(deck, 'utf8');
  const sections = [...text.matchAll(/<section class="slide\b[^>]*>[\s\S]*?<\/section>/g)].map((m) => m[0]);
  if (sections.length !== count) return () => [];
  const escape = (name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (url) => {
    let file;
    try { file = fileURLToPath(url); } catch (_) { return []; }
    const rel = path.relative(path.dirname(deck), file).split(path.sep).join('/');
    const spellings = [rel, `./${rel}`, rel.split('/').map(encodeURIComponent).join('/')];
    const named = new RegExp(`(?<![\\w%.\\-/])(?:${spellings.map(escape).join('|')})(?![\\w%\\-]|\\.\\w)`);
    return sections.flatMap((section, i) => (named.test(section) ? [i + 1] : []));
  };
}

// The slides whose markup runs a script of its own -- not a chart's JSON declaration: where
// to look when the page stops answering while the deck loads, which the page cannot say,
// being stuck (#329).
function slidesWithScripts(deck) {
  const text = fs.readFileSync(deck, 'utf8');
  const runs = (section) => [...section.matchAll(/<script\b([^>]*)>/g)].some((m) => !/\btype\s*=\s*["']?[^"'\s>]*json/i.test(m[1]));
  return [...text.matchAll(/<section class="slide\b[^>]*>[\s\S]*?<\/section>/g)].flatMap((m, i) => (runs(m[0]) ? [i + 1] : []));
}

function where(url, line, col) {
  if (!url) return 'the console';
  const name = url.startsWith('file:') ? path.basename(url.split(/[?#]/)[0]) : url.slice(0, 80);
  return line === undefined ? name : `${name}:${line + 1}:${(col || 0) + 1}`;
}

async function check(deckPath, outDir) {
  const deck = path.resolve(deckPath);
  const page = pathToFileURL(deck).href;
  const rulers = loadRulers();
  fs.mkdirSync(outDir, { recursive: true });
  for (const old of fs.readdirSync(outDir)) {
    if (/^\d+(-0)?\.png$/.test(old) || /^sheet-\d+\.png$/.test(old) || old === 'check.json') fs.rmSync(path.join(outDir, old));
  }

  const browser = await launch({ width: WIDTH, height: HEIGHT });
  const requests = [];
  const errors = [];
  let watching = true;
  let current = null;
  try {
    browser.onAny(({ method, params }) => {
      if (method === 'Fetch.requestPaused') {
        browser.send('Fetch.failRequest', { requestId: params.requestId, errorReason: 'BlockedByClient' }).catch(() => { /* the page is gone */ });
        return;
      }
      if (!watching) return;
      if (method === 'Network.requestWillBeSent') {
        const { url } = params.request;
        if (!url.startsWith('data:') && url.split(/[?#]/)[0] !== page) requests.push({ url, slide: current });
      } else if (method === 'Runtime.exceptionThrown') {
        const d = params.exceptionDetails;
        const text = ((d.exception && d.exception.description) || d.text || 'uncaught exception').split('\n')[0];
        const inDeck = d.url && d.url.split(/[?#]/)[0] === page;
        errors.push({ text, place: where(d.url, d.lineNumber, d.columnNumber), slide: current, line: inDeck ? d.lineNumber : undefined });
      } else if (method === 'Runtime.consoleAPICalled' && (params.type === 'error' || params.type === 'assert')) {
        const text = params.args.map((a) => (a.value !== undefined ? String(a.value) : a.description || a.type)).join(' ');
        const frame = params.stackTrace && params.stackTrace.callFrames[0];
        const inDeck = frame && frame.url.split(/[?#]/)[0] === page;
        errors.push({ text: `console.${params.type}: ${text}`, place: frame ? where(frame.url, frame.lineNumber, frame.columnNumber) : 'the console', slide: current, line: inDeck ? frame.lineNumber : undefined });
      } else if (method === 'Log.entryAdded' && params.entry.level === 'error') {
        const { entry } = params;
        // The requests this check blocked are its own doing; the remote-request ruler
        // reports the request itself.
        if (/ERR_BLOCKED_BY_CLIENT/.test(entry.text)) return;
        errors.push({ text: entry.text, place: where(entry.url, entry.lineNumber), slide: current, resource: entry.url });
      }
    });
    await browser.send('Network.enable');
    await browser.send('Fetch.enable', { patterns: LEAVING.map((urlPattern) => ({ urlPattern })) });
    await browser.send('Network.setBlockedURLs', { urls: SOCKETS });
    await browser.send('Log.enable');
    await browser.goto(`${page}?still#1`);

    const count = await browser.evaluate("() => window.deck ? window.deck.count : document.querySelectorAll('.stage > .slide').length");
    // How many advances each slide takes; none when the stage cannot show a beat.
    const steps = await browser.evaluate('() => (window.deck && window.deck.steps && window.deck.beat ? window.deck.steps : [])');
    const slides = [];
    const measured = Object.fromEntries(rulers.map((r) => [r.name, []]));
    const settled = (call) => `() => new Promise((done) => { if (window.deck) window.deck.${call}; requestAnimationFrame(() => requestAnimationFrame(done)); })`;
    const measureAll = async (n) => {
      const out = {};
      for (const r of rulers) {
        if (typeof r.inSlide !== 'function') continue;
        try {
          out[r.name] = await browser.evaluate(pageCall(r.inSlide, n));
        } catch (error) {
          // A page that stopped answering, or a Chrome that went, is the slide's or the machine's,
          // not the ruler's: its code goes up to the catch below, as the report's does (#271).
          if (error.code === 'PAGE_STUCK' || error.code === 'CHROME_GONE') throw error;
          throw new NotReviewed(`the ruler ${r.name} broke measuring slide ${n}: ${error.message}`);
        }
      }
      return out;
    };
    for (let i = 0; i < count; i++) {
      const n = i + 1;
      current = n;
      await browser.evaluate(settled(`show(${i}, 0)`));
      const final = await measureAll(n);
      let composition;
      try {
        composition = compose.lines(await browser.evaluate(pageCall(compose.inSlide, n)));
      } catch (error) {
        if (error.code === 'PAGE_STUCK' || error.code === 'CHROME_GONE') throw error;
        throw new NotReviewed(`the composition report broke measuring slide ${n}: ${error.message}`);
      }
      const boxes = await browser.evaluate(measureSlide.toString());
      const png = `${String(n).padStart(2, '0')}.png`;
      fs.writeFileSync(path.join(outDir, png), Buffer.from(await browser.shot(), 'base64'));
      const built = steps[i] || 0;
      let zero = null;
      let first = {};
      if (built) {
        await browser.evaluate(settled('beat(0)'));
        first = await measureAll(n);
        zero = `${String(n).padStart(2, '0')}-0.png`;
        fs.writeFileSync(path.join(outDir, zero), Buffer.from(await browser.shot(), 'base64'));
      }
      for (const name of Object.keys(final)) measured[name].push({ n, measured: final[name], zero: built ? first[name] : null });
      slides.push({ n, png, steps: built, zero, failures: [], hints: [], composition, ...boxes });
    }
    const fonts = await browser.evaluate("() => [...document.fonts].map((f) => ({ family: f.family.replace(/[\"']/g, ''), weight: f.weight, status: f.status }))");
    watching = false;
    const lineToSlide = slideOfLine(deck, count);
    const slidesOf = slidesOfFile(deck, count);
    const alsoNamed = [];
    for (const e of errors) {
      if (e.slide === null && e.line !== undefined) e.slide = lineToSlide(e.line);
      else if (e.slide === null && e.resource) {
        // The same file named on several slides fails on each of them.
        const [first, ...rest] = slidesOf(e.resource);
        if (first) e.slide = first;
        for (const n of rest) alsoNamed.push({ ...e, slide: n });
      }
      delete e.line;
    }
    for (const e of [...errors, ...alsoNamed]) delete e.resource;
    errors.push(...alsoNamed);

    const document = { failures: [], hints: [] };
    for (const r of rulers) {
      const mine = measured[r.name];
      const seen = {
        count, requests, errors,
        slides: slides.map((s, i) => ({ n: s.n, steps: s.steps, measured: mine.length ? mine[i].measured : null, zero: mine.length ? mine[i].zero : null })),
      };
      let found;
      try {
        found = r.judge(seen) || [];
      } catch (error) {
        throw new NotReviewed(`the ruler ${r.name} broke judging: ${error.message}`);
      }
      const list = r.output === 'failure' ? 'failures' : 'hints';
      for (const e of found) {
        const slide = Number.isInteger(e.slide) && e.slide >= 1 && e.slide <= count ? e.slide : null;
        const entry = { ruler: r.name, slide, place: String(e.place || 'the slide'), measure: e.measure, repair: r.repair };
        (slide ? slides[slide - 1] : document)[list].push(entry);
      }
    }

    const sheets = [];
    await browser.goto('about:blank');
    for (let start = 0; start < count; start += SHEET.per) {
      const tiles = slides.slice(start, start + SHEET.per).map((s) => ({
        b64: fs.readFileSync(path.join(outDir, s.png)).toString('base64'),
        label: `${s.n}${s.failures.length ? ` · ${s.failures.length} failure(s)` : ''}${s.hints.length ? ` · ${s.hints.length} hint(s)` : ''}`,
        tone: s.failures.length ? '#b3261e' : s.hints.length ? '#9a6700' : '#000',
      }));
      const name = `sheet-${sheets.length + 1}.png`;
      const b64 = await browser.evaluate(`() => (${drawSheet.toString()})(${JSON.stringify(tiles)}, ${JSON.stringify(SHEET)})`);
      fs.writeFileSync(path.join(outDir, name), Buffer.from(b64, 'base64'));
      sheets.push(name);
    }

    const all = (list) => [...document[list], ...slides.flatMap((s) => s[list])];
    const result = {
      deck, width: WIDTH, height: HEIGHT, count,
      verdict: { failures: all('failures').length, hints: all('hints').length },
      rulers: rulers.map((r) => ({ name: r.name, output: r.output, repair: r.repair })),
      document, slides, sheets, requests, errors, fonts,
    };
    fs.writeFileSync(path.join(outDir, 'check.json'), `${JSON.stringify(result, null, 2)}\n`);
    return result;
  } catch (error) {
    if (error.code === 'CHROME_GONE') throw new Error(wentAway(current ? `on slide ${current}` : 'while the deck loads', error.message));
    if (error.code !== 'PAGE_STUCK') throw error;
    // The page stopped answering: a script on it never returns. While the slides are being
    // photographed the slide on screen is the one; while the deck loads, the slides that
    // run a script are the places to look.
    const owners = slidesWithScripts(deck).map((n) => `slide ${n}`);
    const at = current ? `on slide ${current}` : `while the deck loads, at a script ${owners.length ? `on ${owners.join(' or ')}` : 'outside the slides'}`;
    throw new Error(`the page stopped answering ${at} (${error.message}): a script that never returns, such as a loop with no end, runs there -- find it in the source and fix it`);
  } finally {
    await browser.close();
  }
}

function report(result, outDir) {
  console.log(`${outDir}: ${result.count} slides photographed at ${WIDTH} x ${HEIGHT}, ${result.sheets.length} contact sheet(s), ${result.rulers.length} ruler(s)`);
  for (const list of ['failures', 'hints']) {
    const entries = [...result.document[list], ...result.slides.flatMap((s) => s[list])];
    for (const r of result.rulers) {
      const mine = entries.filter((e) => e.ruler === r.name);
      if (!mine.length) continue;
      for (const e of mine) console.log(`${list === 'failures' ? 'failure' : 'hint'} · ${e.ruler} · ${e.slide ? `slide ${e.slide}` : 'the deck'} · ${e.place} · ${e.measure}`);
      console.log(`  → ${r.repair}`);
    }
  }
  console.log('composition, as the browser painted it:');
  for (const s of result.slides) {
    const [first, ...rest] = s.composition;
    console.log(`  slide ${s.n}: ${first}`);
    for (const line of rest) console.log(`    ${line}`);
  }
  const { failures, hints } = result.verdict;
  console.log(failures
    ? `verdict: ${failures} failure(s), ${hints} hint(s) -- a slide with a failure is not ready to hand over; check.json lists each by slide`
    : `verdict: no failure, ${hints} hint(s) -- look at the contact sheets before handing the deck over`);
}

async function main() {
  const [deckPath, outArg] = process.argv.slice(2);
  if (!deckPath || !fs.existsSync(deckPath)) {
    console.error('usage: node scripts/check.cjs <deck>/deck.html [<out-dir>] -- name an assembled deck that exists');
    process.exit(2);
  }
  // Node 22 is the first to ship the global WebSocket the check drives Chrome through (#329).
  // Without it the check would launch Chrome, break on its first line, and say "run the
  // check again", which never passes: the machine, not the deck, is what is missing.
  if (typeof WebSocket !== 'function') {
    console.error(`not reviewed: the check needs Node 22 or newer, and this is Node ${process.versions.node}, which has no global WebSocket to drive Chrome with. `
      + 'Install Node 22 or newer (https://nodejs.org); until then the deck goes out declared as not reviewed');
    process.exit(3);
  }
  if (!findChrome()) {
    console.error('not reviewed: no Chrome or Chromium on this machine. Looked at CHROME_BIN '
      + `(${process.env.CHROME_BIN ? `${process.env.CHROME_BIN}, not an executable` : 'unset'}), at google-chrome, chromium and chrome on the PATH, `
      + 'and in the Playwright and Puppeteer caches under ~/.cache. Install one (npx playwright install chromium) or point CHROME_BIN at its binary; '
      + 'until then the deck goes out declared as not reviewed');
    process.exit(3);
  }
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(signal === 'SIGINT' ? 130 : 143));
  const outDir = path.resolve(outArg || path.join(path.dirname(deckPath), 'photos'));
  const result = await check(deckPath, outDir);
  report(result, outDir);
  process.exit(result.verdict.failures ? 1 : 0);
}

if (require.main === module) {
  main().catch((error) => {
    if (error.code === 'NO_CHROME') {
      console.error(`not reviewed: the check could not run -- ${error.message}`);
      process.exit(3);
    }
    const said = error.code === 'CHROME_GONE' ? wentAway('while it started', error.message) : error.message;
    console.error(`no verdict: the check broke -- ${said}. Fix what this points at, if it is the deck, and run the check again; `
      + 'do not hand the deck over as ready, nor as not reviewed, until it passes');
    process.exit(4);
  });
}

module.exports = { check };
