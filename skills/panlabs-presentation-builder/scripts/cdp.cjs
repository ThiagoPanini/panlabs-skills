// The browser client the render check drives (#274, #275): a minimal Chrome DevTools
// Protocol client with zero npm dependencies. Node >= 22 ships a global
// WebSocket and a global fetch, so the only thing it needs is a Chrome or
// Chromium binary on the machine, never a node_modules tree.
//
// Carried from the old skill's render gate, where it was written (#93, #157,
// #208) without knowing anything about any deck's markup -- which is why it
// survived the restart. What changed here is only where it looks for the
// browser: the binary the person names first, then the PATH, then the
// browser caches Playwright and Puppeteer leave behind.
//
// Navigation is caller-driven: the caller bakes into the URL whatever query
// the stage understands, and moves between slides through the stage's own
// API. There is no key-press navigation here -- walking a deck with
// ArrowRight and hoping the compositor kept up is the mechanism #105 found
// broken.
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ON_PATH = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome'];

// Version directories rot the moment either tool updates; globbing the
// version-numbered directory instead of pinning one exact string is what
// keeps this working after `npx puppeteer browsers install` bumps a patch.
const CACHES = [
  [path.join(os.homedir(), '.cache', 'ms-playwright'), /^chromium-\d+$/],
  [path.join(os.homedir(), '.cache', 'puppeteer', 'chrome'), /^linux-[\d.]+$/],
];

function findChrome() {
  const candidates = [];
  if (process.env.CHROME_BIN) candidates.push(process.env.CHROME_BIN);
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    if (dir) for (const name of ON_PATH) candidates.push(path.join(dir, name));
  }
  for (const [base, re] of CACHES) {
    if (!fs.existsSync(base)) continue;
    for (const name of fs.readdirSync(base).sort().reverse()) {
      if (re.test(name)) candidates.push(path.join(base, name, 'chrome-linux64', 'chrome'));
    }
  }
  for (const c of candidates) {
    if (c && fs.existsSync(c)) {
      try { fs.accessSync(c, fs.constants.X_OK); return c; } catch (_) { /* not executable */ }
    }
  }
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// How long Chrome may take to answer one command before the page is taken for stuck (#329).
// A script that never returns stops the page's one thread, and Chrome then answers nothing:
// a command without a deadline waits for ever, and the check with it, silent. Twenty
// seconds is far above what any command of this client takes on a page that is alive.
const ANSWER_MS = 20000;

// Chrome puts its singleton socket under TMPDIR, and a Unix socket path holds at most
// 107 bytes: under a long TMPDIR -- a session's scratch folder is 120 characters --
// Chrome never opens its debugging port (#275). The profile and Chrome's TMPDIR go under
// a short base instead: the inherited one when it is short, else /tmp.
const SHORT_TMP = 48;
function shortTmp() {
  const inherited = os.tmpdir();
  if (inherited.length <= SHORT_TMP) return inherited;
  try { fs.accessSync('/tmp', fs.constants.W_OK); return '/tmp'; } catch (_) { /* no /tmp */ }
  throw new Error(`TMPDIR is ${inherited.length} characters long and /tmp is not writable: Chrome cannot make its socket under a path that long -- run with TMPDIR pointing at a short writable folder`);
}

// Chromium's headless shell keeps its own font defaults (#280): whole-pixel glyph advances,
// which is how the approved reference captures of the maintainer's suite were taken. These
// two flags would turn the shell to sub-pixel glyph positions, and every line of text would
// drift from those captures; the full browser keeps them as it always had them.
function fontFlags(bin) {
  return path.basename(bin) === 'chrome-headless-shell' ? [] : ['--disable-lcd-text', '--font-render-hinting=none'];
}

// `flags` are more of Chrome's own command-line switches. What the protocol cannot change
// after launch goes there -- a headless Chrome has no pointer that hovers, and its media
// emulation ignores hover, so a mouse is given with --blink-settings (#281).
async function launch({ width = 1600, height = 900, flags = [] } = {}) {
  const bin = findChrome();
  if (!bin) throw Object.assign(new Error('no-chrome'), { code: 'NO_CHROME' });
  const base = shortTmp();
  const dir = fs.mkdtempSync(path.join(base, 'panlabs-presentation-builder-'));
  const proc = spawn(bin, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`,
    '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--force-device-scale-factor=1', ...fontFlags(bin), ...flags,
    `--window-size=${width},${height}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, TMPDIR: base } });
  // Read stderr as it comes: an unread pipe fills, and Chrome blocks writing to it.
  let stderr = '';
  proc.stderr.on('data', (chunk) => { stderr = `${stderr}${chunk}`.slice(-2000); });
  // A Chrome outliving its caller keeps rendering beside the next one; reap it on exit.
  const reap = () => { try { proc.kill('SIGKILL'); } catch (_) { /* already gone */ } };
  process.once('exit', reap);

  let port = null;
  const portFile = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 200 && port === null; i++) {
    await sleep(50);
    if (fs.existsSync(portFile)) {
      const line = fs.readFileSync(portFile, 'utf8').split('\n')[0];
      if (line && line.trim()) port = Number(line.trim());
    }
  }
  if (!port) {
    reap();
    const said = stderr.trim().split('\n').filter((l) => /error|fatal/i.test(l)).slice(-2).join(' | ');
    throw new Error(`chrome (${bin}) did not open a debugging port within 10 s${said ? `: ${said}` : ''}`);
  }

  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const target = list.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let nextId = 0;
  const persistent = [];
  const pending = new Map();
  const events = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id); pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    } else if (m.method) {
      persistent.forEach((f) => f(m));
      if (events.has(m.method)) {
        events.get(m.method).forEach((f) => f(m.params));
        events.set(m.method, []);
      }
    }
  };
  // A command Chrome does not answer in time rejects with code PAGE_STUCK, naming the
  // command; a connection Chrome closes rejects every command still waiting, at once, with
  // the code CHROME_GONE -- Chrome killed or out of memory, not a page that hangs -- and so
  // does every command sent after it (#271).
  let closed = false;
  const gone = () => Object.assign(new Error('Chrome closed the connection'), { code: 'CHROME_GONE' });
  const send = (method, params = {}, ms = ANSWER_MS) => new Promise((res, rej) => {
    if (closed) { rej(gone()); return; }
    const id = ++nextId;
    const timer = setTimeout(() => {
      pending.delete(id);
      rej(Object.assign(new Error(`Chrome did not answer ${method} within ${ms / 1000} s`), { code: 'PAGE_STUCK' }));
    }, ms);
    pending.set(id, { res: (v) => { clearTimeout(timer); res(v); }, rej: (e) => { clearTimeout(timer); rej(e); } });
    ws.send(JSON.stringify({ id, method, params }));
  });
  ws.onclose = () => {
    closed = true;
    for (const { rej } of [...pending.values()]) rej(gone());
    pending.clear();
  };
  const once = (method) => new Promise((res) => {
    if (!events.has(method)) events.set(method, []);
    events.get(method).push(res);
  });

  await send('Page.enable');
  await send('DOM.enable');
  await send('CSS.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride',
    { width, height, deviceScaleFactor: 1, mobile: false });

  const api = {
    send, once, bin,
    onAny(fn) { persistent.push(fn); },
    async gotoWatched(fileUrl, onRequest) {
      await send('Network.enable');
      persistent.push((m) => {
        if (m.method === 'Network.requestWillBeSent') onRequest(m.params.request.url);
      });
      return api.goto(fileUrl);
    },
    async goto(fileUrl) {
      const loaded = once('Page.loadEventFired');
      await send('Page.navigate', { url: fileUrl });
      // The timer is cleared once the load fires: left armed, it held every caller's
      // process alive 15 s past its last line (#275).
      let timer;
      await Promise.race([loaded, new Promise((r) => { timer = setTimeout(r, 15000); })]);
      clearTimeout(timer);
      // Measuring before the embedded font decodes measures the fallback
      // face on a page nobody will ever see rendered that way (#99).
      await send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });
      await sleep(250);
    },
    async evaluate(fnSource) {
      const r = await send('Runtime.evaluate',
        { expression: `(${fnSource})()`, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) {
        // Only the first line of the description: the rest is the page's stack, which points into
        // injected code and pushes the message off the one line a session reads (#271).
        const desc = r.exceptionDetails.exception && r.exceptionDetails.exception.description;
        throw new Error(`${r.exceptionDetails.text} ${(desc || '').split('\n')[0]}`.trim());
      }
      return r.result.value;
    },
    async shot(clip) {
      const params = { format: 'png' };
      if (clip) params.clip = { ...clip, scale: 1 };
      const r = await send('Page.captureScreenshot', params);
      return r.data;
    },
    // The one thing page JS cannot answer: which platform face actually
    // painted, and how many glyphs of it. getComputedStyle only ever
    // reports what CSS asked for.
    async platformFontsAll(selector) {
      const doc = await send('DOM.getDocument', { depth: 1 });
      const r = await send('DOM.querySelectorAll', { nodeId: doc.root.nodeId, selector });
      const out = [];
      for (const nodeId of r.nodeIds) {
        try {
          const f = await send('CSS.getPlatformFontsForNode', { nodeId });
          out.push(f.fonts);
        } catch (_) { out.push(null); }
      }
      return out;
    },
    async close() {
      try { ws.close(); } catch (_) { /* already closed */ }
      reap();
      process.removeListener('exit', reap);
      await sleep(80);
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) { /* best effort */ }
    },
  };
  return api;
}

module.exports = { launch, findChrome };
