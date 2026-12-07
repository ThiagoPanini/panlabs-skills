#!/usr/bin/env node
// check-extract -- the layer-3 ruler of panlabs-presentation-builder (#279): the material
// reader turns a file into its text, names what is wrong when it cannot, and never hands
// back part of a file as if it were the whole.
//
//   node check-extract.cjs [<extract.py>]        default: the skill's own extract.py
//
// THE SEAM IS THE COMMAND. `python3 extract.py <file>` either prints the document's text on
// stdout and exits 0, or prints nothing on stdout, names the problem on stderr and exits
// 1 (the file is the problem), 2 (no file at that path: the usage code count.py and
// check.cjs give it too, the review of #271) or 3 (this machine lacks the tool the format
// needs). Nothing here imports the reader: it is run the way the skill runs it.
//
// THE MATERIAL is ../material/: the docx, the xlsx and the two pdfs were made by Word and
// Excel, so the reader is held to real bytes, not to a generator that agrees with it by
// construction; the two caption files are written by hand in the shapes a meeting
// transcript (.vtt) and a subtitle file (.srt) arrive in. The six docx-*.docx of #338 are
// written by hand in the OOXML Word writes, one per way the Word reader lost what gives a
// number its meaning, and Word itself opened each one and said what it shows (the number of
// every list item, the footnotes in the order it numbers them, the comments and whether each
// is resolved, the headers of each section), which is what expected.json holds the reader to.
// The three pdf-*.pdf of #339 are made with reportlab, one per way the pdf reader lost where a
// number or a page came from (a table with empty cells, three plain pages, a scan with a stamp
// of text on it and a page with a small logo), and the four captions-*: written byte by byte,
// because the bytes are what they measure (a speaker said the same word twice, one byte of
// Windows-1252 in a UTF-8 file, UTF-16 with no mark, and a file that is all Windows-1252).
// The pptx-deck.pptx of #340 is made with python-pptx and was opened in PowerPoint, which showed
// what each of its six slides says (the hidden one, the notes, the table, the text in a group, a
// chart and a blank slide); ata.docm and fila.xlsm are ata.docx and fila.xlsx with the content
// type Word and Excel give a macro-enabled file; the two *-password files are the same documents
// encrypted with a password (msoffcrypto-tool, the way Office does it: a zip inside an OLE
// container); renamed-pdf.docx and renamed-docx.pdf are a file under the other's name, and
// docx-bad-deflate.docx is ata.docx with 20 bytes of its compressed text inverted, the zip
// directory intact; xlsx-big.xlsx is 2,400 rows of orders, made with XlsxWriter.
// scale-literal.xlsx (the review of #271) is four number formats that divide by a thousand or a
// million and write what the number now counts after it ("k", " mi", " M", \x), made with openpyxl.
// pdf-columns-table.pdf (the review of #271) is written by hand, in Helvetica: a title, two columns of
// prose side by side and a four-column table under them, so the order the page reads in and the cells of the table are both known.
// pptx-chartex.pptx (the review of #271) is written by hand too: two slides with the same title, the first
// holding a waterfall-family chart (the uri ending in chartex, in an AlternateContent) and the second a classic one.
// Beside them, expected.json, written by hand from what each file shows when opened:
//
//   first      the document's first line: the text starts with it, nothing before
//   last       the document's last line: the text ends with it, nothing after
//   contains   sentences, numbers and sheet names that must be in the text, verbatim
//   absent     furniture of the format that must not be (cue ids, timecodes)
//   once       phrases that must be in the text exactly once (#338: a moved sentence, a text
//              box, a header every section repeats), because `contains` cannot see a
//              sentence that came out twice
//   warns      words stderr must carry beside the text (#325: a formula the file never
//              calculated prints as itself, and says so); a file with no `warns` must
//              leave stderr empty, so a warning never rides on a file that earns none
//   exit/says  a file the reader must refuse: the exit code, and words the error carries
//
// WHAT IT MEASURES:
//   - every readable file prints its text: first line first, last line last, every
//     expected phrase in it, nothing absent in it, and no source id or sources block of
//     the old provenance machinery anywhere;
//   - every file expected.json refuses exits with its code, says why, prints nothing;
//   - every docx, xlsx, pptx and pdf (and the macro-enabled twins) cut in half, and a caption file with no cue in it, exits 1
//     naming the damage and printing nothing on stdout;
//   - every pdf, on a machine without pypdf, exits 3 naming pypdf;
//   - a path with no file at it exits 2, as it does in count.py and check.cjs;
//   - (#340) a format outside the list is refused saying how to get it read (a .pptx is read,
//     an old .doc, .xls and .ppt are to be saved as the new format, a picture is looked at, a
//     video is read by its captions); a file under another's extension, or one that is an
//     OLE container (a password, or the old format), is named for what it is; a zlib error in
//     a part is a damaged file and not a traceback; a text over 30 kB says its size on stderr;
//     a reader that closes the pipe early (| head) leaves no traceback and exit 0; and a
//     python3 -I, which hides the user's own site-packages, is told apart from a machine that
//     lacks pypdf.
//
// WHAT IT DELIBERATELY DOES NOT MEASURE: links and research, which the composing session
// does with its own tools, and how the session uses the text.
//
// IT RUNS NO BROWSER, so it can be run by hand beside a suite that renders.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SKILL = path.resolve(__dirname, '..', '..', '..', 'skills', 'panlabs-presentation-builder');
const MATERIAL = path.resolve(__dirname, '..', 'material');
const READER = path.resolve(process.argv[2] || path.join(SKILL, 'extract.py'));
const BINARY = new Set(['.docx', '.xlsx', '.pptx', '.docm', '.xlsm', '.pdf']);
const CAPTIONS = new Set(['.vtt', '.srt']);
// The shapes the old provenance machinery wrapped every text in: the `# F1 · where`
// heading, the `<li data-…>` fragment, the paste instructions and the text's own heading.
const PROVENANCE = /^#\s*F\d+\b|<li\b|<\/?ol\b|\bdata-source\b|^## O texto$|^Cole o `/m;

const failures = [];
function verdict(ok, message, repair) {
  console.log(ok ? `   ✓ ${message}` : `   ✗ ${message}\n     → ${repair}`);
  if (!ok) failures.push(message);
  return ok;
}

function read(file, env = {}, flags = []) {
  const r = spawnSync('python3', [...flags, READER, file], {
    encoding: 'utf8',
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1', ...env },
    timeout: 120000,
  });
  return { code: r.status, out: r.stdout || '', err: (r.stderr || '').trim() };
}

const quote = (s) => `«${s.length > 70 ? `${s.slice(0, 67)}...` : s}»`;
const firstLine = (s) => s.trim().split('\n')[0] || '';
const lastLine = (s) => s.trim().split('\n').pop() || '';

function readable(name, want) {
  const got = read(path.join(MATERIAL, name));
  if (!verdict(got.code === 0, `${name}: read, exit 0 (exit ${got.code})`,
    `make extract.py read ${name}: ${got.err.split('\n').pop() || 'it printed nothing'}`)) return;
  const text = got.out.trim();
  verdict(firstLine(text) === want.first, `${name}: the text starts with ${quote(want.first)}`,
    `make extract.py print the document's own text alone, with nothing before it -- it starts with ${quote(firstLine(text))}`);
  verdict(lastLine(text) === want.last, `${name}: the text ends with ${quote(want.last)}`,
    `make extract.py print the document's own text alone, with nothing after it -- it ends with ${quote(lastLine(text))}`);
  for (const phrase of want.contains || []) {
    verdict(text.includes(phrase), `${name}: the text has ${quote(phrase)}`,
      `make extract.py read it out of ${name}: the text lacks ${quote(phrase)}, and expected.json says the file carries it`);
  }
  for (const phrase of want.once || []) {
    const times = text.split(phrase).length - 1;
    verdict(times === 1, `${name}: the text has ${quote(phrase)} once`,
      `make extract.py print ${quote(phrase)} once -- it came out ${times} times: the text is what the reader sees, and a deleted or duplicated copy is not`);
  }
  for (const furniture of want.absent || []) {
    verdict(!text.includes(furniture), `${name}: the text has no ${quote(furniture)}`,
      `make extract.py drop ${quote(furniture)}: it is the format's furniture, not the document's words`);
  }
  const warns = want.warns || [];
  for (const phrase of warns) {
    verdict(got.err.includes(phrase), `${name}: stderr says ${quote(phrase)}`,
      `make extract.py warn on stderr, beside the text, with ${quote(phrase)} -- it said ${quote(got.err.split('\n').pop() || 'nothing')}`);
  }
  if (!warns.length) {
    verdict(got.err === '', `${name}: nothing on stderr`,
      `make extract.py keep stderr empty for ${name}, which has nothing to warn about -- it said ${quote(got.err.split('\n').pop())}`);
  }
  const leak = text.match(PROVENANCE);
  verdict(!leak, `${name}: no source id and no sources block in the text`,
    `make extract.py print the text without a source id or a sources block -- found ${quote(leak ? leak[0] : '')}`);
}

function refused(name, want) {
  const got = read(path.join(MATERIAL, name));
  verdict(got.code === want.exit && got.out.trim() === '' && got.err.includes(want.says),
    `${name}: refused, exit ${want.exit}, saying ${quote(want.says)} (exit ${got.code})`,
    `make extract.py exit ${want.exit} on ${name}, print nothing on stdout and say ${quote(want.says)} on stderr -- it said ${quote(got.err.split('\n').pop() || got.out.trim())}`);
  verdict(!/Traceback/.test(got.err), `${name}: the refusal is a message, not a traceback`,
    `make extract.py catch what ${name} raises and name it on stderr: it ended in ${quote(got.err.split('\n').pop())}`);
}

function damaged(name, scratch) {
  const ext = path.extname(name).toLowerCase();
  const copy = path.join(scratch, name);
  let how;
  if (BINARY.has(ext)) {
    const bytes = fs.readFileSync(path.join(MATERIAL, name));
    fs.writeFileSync(copy, bytes.subarray(0, Math.floor(bytes.length / 2)));
    how = 'cut in half';
  } else if (CAPTIONS.has(ext)) {
    // bytes, not characters: a UTF-16 file (nulls between its letters) and one with a stray
    // Windows-1252 byte (#339) must come back as they were, minus their timecode lines
    const bytes = fs.readFileSync(path.join(MATERIAL, name));
    const wide = bytes.includes(0) ? 'utf16le' : 'latin1';
    fs.writeFileSync(copy, Buffer.from(bytes.toString(wide).replace(/^.*-->.*$/gm, ''), wide));
    how = 'with no cue';
  } else return;
  const got = read(copy);
  verdict(got.code === 1 && got.out.trim() === '', `${name} ${how}: exit 1, nothing on stdout (exit ${got.code}, ${got.out.trim().length} chars on stdout)`,
    `make extract.py exit 1 and name the damage on stderr when ${name} is ${how} -- never hand back part of a file as the whole`);
  verdict(!/Traceback/.test(got.err), `${name} ${how}: a message, not a traceback`,
    `make extract.py catch what ${name} raises when it is ${how} and say it is damaged: it ended in ${quote(got.err.split('\n').pop())}`);
  verdict(/damaged/.test(got.err) && got.err.includes(name), `${name} ${how}: the error names the file and the damage`,
    `make extract.py's error name ${name} and say it is damaged -- it said ${quote(got.err.split('\n').pop() || '')}`);
}

function withoutPypdf(name, scratch) {
  const shadow = path.join(scratch, 'no-pypdf');
  fs.mkdirSync(path.join(shadow, 'pypdf'), { recursive: true });
  fs.writeFileSync(path.join(shadow, 'pypdf', '__init__.py'), 'raise ImportError("no pypdf on this machine")\n');
  const got = read(path.join(MATERIAL, name), { PYTHONPATH: shadow });
  verdict(got.code === 3 && got.out.trim() === '' && /pypdf/.test(got.err),
    `${name} without pypdf: exit 3 naming pypdf (exit ${got.code})`,
    `make extract.py exit 3 and name pypdf as the tool this machine lacks -- it said ${quote(got.err.split('\n').pop() || got.out.trim())}`);
  // THE WAY OUT IS ONE (the owner, 07/12/2026): uv, which installs nothing, and with no uv a word to
  // whoever asked -- never pip, never --user, never --break-system-packages. Both machines are made
  // here, a PATH with a uv on it and a PATH with Python alone, so the check does not depend on this one.
  const python = spawnSync('python3', ['-c', 'import sys; print(sys.executable)'], { encoding: 'utf8' }).stdout.trim();
  const machine = (label, withUv) => {
    const bin = path.join(scratch, `${label}-${name}-bin`);
    fs.mkdirSync(bin, { recursive: true });
    fs.symlinkSync(python, path.join(bin, 'python3'));
    if (withUv) fs.writeFileSync(path.join(bin, 'uv'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    return read(path.join(MATERIAL, name), { PYTHONPATH: shadow, PATH: bin });
  };
  const installs = /\bpip\b|--user|--break-system-packages/;
  const withUv = machine('with-uv', true);
  verdict(withUv.code === 3 && /uv run --with pypdf python3 extract\.py/.test(withUv.err) && !installs.test(withUv.err),
    `${name} without pypdf, with uv on the machine: it points at uv run --with pypdf and at nothing that installs`,
    `make extract.py point a machine without pypdf to uv run --with pypdf python3 extract.py <file>, and to no pip, no --user and no --break-system-packages -- it said ${quote(withUv.err.split('\n').pop() || withUv.out.trim())}`);
  const noUv = machine('no-uv', false);
  verdict(noUv.code === 3 && /uv is not on this machine/.test(noUv.err) && /tell whoever asked/.test(noUv.err)
      && !installs.test(noUv.err) && !/uv run/.test(noUv.err),
    `${name} without pypdf and without uv: it says uv is missing and that whoever asked is told, with nothing to install`,
    `make extract.py say, when uv is not on the machine either, that uv is missing and that whoever asked for the file is told it could not be read, with nothing to install and no uv run to try -- it said ${quote(noUv.err.split('\n').pop() || noUv.out.trim())}`);
}

function nowhere(scratch) {
  const got = read(path.join(scratch, 'not-there.docx'));
  verdict(got.code === 2 && got.out.trim() === '' && /not-there\.docx/.test(got.err),
    `a path with no file: exit 2, naming the path (exit ${got.code})`,
    `make extract.py exit 2 when there is no file at the path, as count.py and check.cjs do -- 1 says the file is the problem, and there is no file -- it said ${quote(got.err.split('\n').pop() || got.out.trim())}`);
}

// A FORMAT OUTSIDE THE LIST is refused with the way to get it read (#340, C-153): the session
// has no other way of its own to read a .pptx or an old .doc, so "some other way" is no help.
const OTHER_WAYS = [
  ['.doc', 'save it as .docx'],
  ['.odt', 'save it as .docx'],
  ['.xls', 'save it as .xlsx'],
  ['.ppt', 'save it as .pptx'],
  ['.PNG', 'look at it with the session'],
  ['.jpg', 'look at it with the session'],
  ['.mp4', '.vtt'],
  ['.zip', '.pptx'],
];

function otherWays(scratch) {
  for (const [ext, says] of OTHER_WAYS) {
    const file = path.join(scratch, `legacy${ext}`);
    fs.writeFileSync(file, 'x');
    const got = read(file);
    verdict(got.code === 1 && got.out.trim() === '' && got.err.includes(says) && !/some other way/.test(got.err),
      `${path.basename(file)}: refused, saying ${quote(says)} (exit ${got.code})`,
      `make extract.py say what to do with a ${ext} file: ${quote(says)} -- it said ${quote(got.err.split('\n').pop() || got.out.trim())}`);
  }
}

// THE SAME ZIP UNDER ANOTHER NAME (#340): a template, a macro-enabled file and a slide show
// are the zip of XML their plain format is, and read as it; a Word file under .xlsx is named.
const SAME_ZIP = [
  ['ata.docx', ['.dotx']],
  ['fila.xlsx', ['.xltx']],
  ['pptx-deck.pptx', ['.pptm', '.ppsx']],
];

function sameZip(scratch) {
  for (const [name, exts] of SAME_ZIP) {
    const want = read(path.join(MATERIAL, name));
    for (const ext of exts) {
      const copy = path.join(scratch, `copy${ext}`);
      fs.copyFileSync(path.join(MATERIAL, name), copy);
      const got = read(copy);
      verdict(got.code === 0 && got.out === want.out,
        `${ext} read as ${name} is read (exit ${got.code})`,
        `make extract.py read a ${ext} as it reads ${path.extname(name)}: it is the same zip of XML -- it said ${quote(got.err.split('\n').pop() || 'nothing')}`);
    }
  }
  const wrong = path.join(scratch, 'ata-as-sheet.xlsx');
  fs.copyFileSync(path.join(MATERIAL, 'ata.docx'), wrong);
  const got = read(wrong);
  verdict(got.code === 1 && got.out.trim() === '' && got.err.includes('is a Word document'),
    `a Word file named .xlsx: refused, saying it is a Word document (exit ${got.code})`,
    `make extract.py look inside a zip and say what it is when its extension says another -- it said ${quote(got.err.split('\n').pop() || got.out.trim())}`);
}

// python3 -I HIDES THE USER'S SITE-PACKAGES, and pypdf lives there on this machine (#340,
// C-152): the reader said "not on this machine" of a library that is on it. HOME is the one
// thing -I does not ignore, so the user site is planted under a scratch HOME.
function isolated(name, scratch) {
  const home = path.join(scratch, 'home');
  const env = { ...process.env, HOME: home, PYTHONDONTWRITEBYTECODE: '1' };
  const site = spawnSync('python3', ['-c', 'import site; print(site.getusersitepackages())'],
    { encoding: 'utf8', env }).stdout.trim();
  fs.mkdirSync(path.join(site, 'pypdf'), { recursive: true });
  fs.writeFileSync(path.join(site, 'pypdf', '__init__.py'), 'class PdfReader:\n    pass\n');
  // a machine whose own site-packages carries pypdf shows it to -I too: -S hides that as well
  const seen = spawnSync('python3', ['-I', '-c', 'import pypdf'], { env }).status === 0;
  const flags = seen ? ['-I', '-S'] : ['-I'];
  const got = read(path.join(MATERIAL, name), { HOME: home }, flags);
  verdict(got.code === 3 && got.out.trim() === '' && got.err.includes('-I') && got.err.includes(site),
    `${name} under python3 ${flags.join(' ')}, pypdf in the user's site: exit 3, naming -I and where pypdf is (exit ${got.code})`,
    `make extract.py say, when pypdf is in the user's site and this Python runs isolated, that -I hides it and where it is (${quote(site)}) -- it said ${quote(got.err.split('\n').pop() || got.out.trim())}`);
  verdict(!/not on this machine/.test(got.err), `${name} under python3 ${flags.join(' ')}: it does not say pypdf is not on this machine`,
    `make extract.py stop saying "pypdf is not on this machine" when it is: the Python is isolated, and the user's site is hidden from it`);
}

// A READER THAT LEAVES (| head, #340 C-157): the text was asked for by someone who stopped
// reading, and a traceback with exit 1 says the file is the problem.
function pipeClosed(name) {
  const script = 'python3 "$0" "$1" 2>"$2" | true; echo ${PIPESTATUS[0]}';
  const errFile = path.join(os.tmpdir(), `check-extract-pipe-${process.pid}.err`);
  const r = spawnSync('bash', ['-c', script, READER, path.join(MATERIAL, name), errFile], { encoding: 'utf8' });
  const err = fs.existsSync(errFile) ? fs.readFileSync(errFile, 'utf8') : '';
  fs.rmSync(errFile, { force: true });
  verdict(r.stdout.trim() === '0' && !/Traceback|BrokenPipe/.test(err),
    `${name} piped into a reader that leaves: exit 0, no traceback (exit ${r.stdout.trim()})`,
    `make extract.py catch BrokenPipeError when stdout is closed early and exit 0: it ended in ${quote(err.trim().split('\n').pop() || 'exit ' + r.stdout.trim())}`);
}

if (!fs.existsSync(READER)) {
  console.log(`   ✗ no reader at ${READER}\n     → put extract.py in the skill, or point this check at one`);
  process.exit(1);
}
const expected = JSON.parse(fs.readFileSync(path.join(MATERIAL, 'expected.json'), 'utf8'));
const scratch = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'check-extract-'));
try {
  for (const [name, want] of Object.entries(expected)) {
    if (want.exit !== undefined) refused(name, want);
    else readable(name, want);
  }
  for (const name of Object.keys(expected)) {
    if (expected[name].exit !== undefined) continue;
    damaged(name, scratch);
    if (path.extname(name).toLowerCase() === '.pdf') withoutPypdf(name, scratch);
  }
  nowhere(scratch);
  otherWays(scratch);
  sameZip(scratch);
  isolated('pdf-pages.pdf', scratch);
  pipeClosed('xlsx-big.xlsx');
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}

if (failures.length) {
  console.log(`check-extract: RED -- ${failures.length} failed`);
  process.exit(1);
}
console.log('check-extract: green -- every file read, every damage named');
