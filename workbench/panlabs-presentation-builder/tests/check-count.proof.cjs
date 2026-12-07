#!/usr/bin/env node
// The proof of check-count (#284): each plant is a copy of the skill's count.py with one
// defect written into it, and check-count, pointed at the copy, must go red with a message
// that names the repair -- then green, once, on the real counter. The planted source and
// the approved decks are never touched, and the copies live in a scratch folder outside
// the repository.
//
// One plant per claim the check makes: a limit that misses the long title, one that points
// at the subtitle sitting exactly at 95, the note's words counted as the slide's, the two
// spans of a stack read as one word, a quoted formula taken for a use, a contrast pattern
// wide enough to point at the kit-examples deck's slide 08, a hint that moves the exit code, a slide
// entry out of check.json's shape, and a count that gives up when no browser is found.
//
// And the claims of #333: the formula read as the browser paints it -- a <br> a hard break, the
// title and the subtitle two thoughts, two sibling statements two, the English forms unknown, a
// «mas» followed by a verb taken for the formula -- and the word read as the browser paints it:
// a tag that cuts a word, a <wbr>, the text that is not painted (hidden, display:none, noscript,
// an svg's title and desc), a box of the kit's (.tag) glued to its neighbour and a tag the kit paints as a block.
//
// And the claims of the review of #333: the kit's `.rows > *` is a child, not a descendant (the b inside a
// cell of a .rows runs on with its text); a style attribute that says display:block paints a block; the
// English formula takes an article after «but» only, and «and» does not link it; «mais que 40» and «more
// than 40» are a quantity, not the formula.
const fs = require('fs');
const path = require('path');
const { proofCase, conclude, SKILL } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-count.cjs');
const real = path.join(SKILL, 'count.py');

// A plant whose line moved plants nothing; assertion 1 of the driver then says so. The
// copy takes rulers/slide-words.json and kit/kit.css with it: count.py reads its words line
// and the kit's boxes there.
function rewrite(from, to) {
  return (dir) => {
    const planted = path.join(dir, 'count.py');
    const source = fs.readFileSync(real, 'utf8');
    fs.writeFileSync(planted, source.split(from).join(to));
    fs.mkdirSync(path.join(dir, 'rulers'), { recursive: true });
    fs.copyFileSync(path.join(SKILL, 'rulers', 'slide-words.json'), path.join(dir, 'rulers', 'slide-words.json'));
    fs.mkdirSync(path.join(dir, 'kit'), { recursive: true });
    fs.copyFileSync(path.join(SKILL, 'kit', 'kit.css'), path.join(dir, 'kit', 'kit.css'));
    return planted;
  };
}

const PLANTS = [
  {
    defect: 'the title limit sits at 60, and the 49-character title goes unseen',
    plant: rewrite('TITLE_MAX = 44', 'TITLE_MAX = 60'),
    fix: /make count\.py point title-length at slide 2/,
  },
  {
    defect: 'a subtitle of exactly 95 characters is pointed at',
    plant: rewrite('if len(subtitle) > SUBTITLE_MAX:', 'if len(subtitle) >= SUBTITLE_MAX:'),
    fix: /make count\.py leave these alone: subtitle-length · slide 1 /,
  },
  {
    defect: 'the presenter note is counted among the slide\'s words',
    plant: rewrite("        if 'notes' in parts:\n            written.append(slide['notes'])\n", "        if 'notes' in parts:\n            written.append(slide['notes'])\n            written.append(slide['shown'])\n"),
    fix: /make count\.py leave these alone: slide-words · slide 4 /,
  },
  {
    defect: 'two spans of a stack are read as one word, where the browser paints two lines',
    plant: rewrite("flat(raw['shown'], edge=' ')", "flat(raw['shown'])"),
    fix: /make count\.py point slide-words at slide 5/,
  },
  {
    defect: 'count.py draws a words line of its own, 120, where the render ruler draws 110',
    plant: rewrite("WORDS_MAX = json.loads(", "WORDS_MAX = 120 or json.loads("),
    fix: /make count\.py point slide-words at slide 5/,
  },
  {
    defect: 'a quoted formula is taken for a use of it',
    plant: rewrite("bare = QUOTED.sub(' ', text) if cut is None else text", 'bare = text'),
    // The kit-examples deck's slide 10 quoted the formula in its body until #282 declared that chart;
    // the label now lives in the chart's JSON, which the count never reads.
    fix: /make count\.py leave these alone: ready-contrast · slide 10 · body «Não é X, é Y»/,
  },
  {
    defect: 'the contrast pattern takes any «… é X. … é Y», and points at the kit-examples deck\'s slide 08',
    plant: rewrite('READY_CONTRAST = [\n', "READY_CONTRAST = [\n    re.compile(r'\\bé\\s[^\\n!?;:]{1,80}?\\.\\s*\\w+\\s+é\\b', re.I),\n"),
    fix: /make count\.py leave the kit-examples deck's slide 08 alone/,
  },
  {
    defect: 'a <br> is a hard break, and the formula it parts is read as two thoughts',
    plant: rewrite("        if tag == 'br':\n            self.text(' ')\n        elif tag != 'wbr':", "        if tag != 'wbr':"),
    fix: /make count\.py point ready-contrast at slide 11/,
  },
  {
    defect: 'the title and the subtitle are read as two thoughts, never as one formula',
    plant: rewrite("        if head and sub:", "        if False:"),
    fix: /make count\.py point ready-contrast at slide 13/,
  },
  {
    defect: 'two sibling statements are two thoughts',
    plant: rewrite("        joined = STATEMENT in classes and self.after_statement == len(self.open)", "        joined = False"),
    fix: /make count\.py point ready-contrast at slide 17/,
  },
  {
    defect: 'the English formula is unknown: no pronoun answers «it\'s not»',
    plant: rewrite('EN_PRON = r"(?:it|this|that|they|these|those|we|you|he|she|there)"', 'EN_PRON = r"(?!)"'),
    fix: /make count\.py point at slide 19 once/,
  },
  {
    defect: 'a «mas» followed by a verb is taken for the formula, and points at «não é lento, mas mede tudo»',
    plant: rewrite("NOUN_PHRASE = r'(?:um|uma|uns|umas|o|a|os|as|de|do|da|dos|das|sobre|para|como)'", "NOUN_PHRASE = r'\\w+'"),
    fix: /make count\.py leave these alone: [^\n]*slide 10 · body «Não é lento, mas mede tudo\./,
  },
  {
    defect: 'a tag that cuts a word with no space parts it in two, where the browser paints one run',
    plant: rewrite("            if box or not self.tail or self.tail.isspace() or self.tail == EDGE:\n                self.text(EDGE)", "            self.text(EDGE)"),
    fix: /make count\.py leave these alone: slide-words · slide 20 /,
  },
  {
    defect: 'an optional break parts a word in two',
    plant: rewrite("        elif tag != 'wbr':\n            self.text('\\n')", "        else:\n            self.text('\\n')"),
    fix: /make count\.py leave these alone: slide-words · slide 23 /,
  },
  {
    defect: 'hidden and display:none text is counted, though the browser paints none of it',
    plant: rewrite("'hidden' in attrs or NOT_PAINTED.search(attrs.get('style') or '')", 'False'),
    fix: /make count\.py leave these alone: slide-words · slide 21 /,
  },
  {
    defect: 'a noscript is counted, though the browser paints none of it',
    plant: rewrite("UNREAD = {'script', 'style', 'template', 'noscript'}", "UNREAD = {'script', 'style', 'template'}"),
    fix: /make count\.py leave these alone: slide-words · slide 21 /,
  },
  {
    defect: 'an svg\'s title and desc are counted, though the browser paints none of it',
    plant: rewrite("(tag in ('title', 'desc') and any(o[0] == 'svg' for o in self.open))", 'False'),
    fix: /make count\.py leave these alone: slide-words · slide 22 /,
  },
  {
    defect: 'a box of the kit\'s, glued to the word beside it, is one word with it',
    plant: rewrite("        box = inline and (", "        box = False and ("),
    fix: /make count\.py point slide-words at slide 25/,
  },
  {
    defect: 'a tag the kit paints as a block (the small of a .node) runs on into the text before it',
    plant: rewrite("        return not any((not t or t == tag) and c <= here and a <= above and p <= parent for t, c, a, p in BLOCKS)", "        return True"),
    fix: /make count\.py point slide-words at slide 26/,
  },
  {
    defect: 'the kit\'s `.rows > *` is read as a descendant: the b inside a cell of a .rows is a block, and the formula and the word break',
    plant: rewrite("c <= here and a <= above and p <= parent for t, c, a, p in BLOCKS", "c <= here and a <= above for t, c, a, p in BLOCKS"),
    fix: /make count\.py point ready-contrast at slide 27[\s\S]*make count\.py leave these alone: slide-words · slide 28 /,
  },
  {
    defect: 'a span with display:block in its style attribute runs on into the text beside it, where the browser paints a line of its own',
    plant: rewrite("lined = tag in INLINE and bool(BLOCK_DISPLAY.search(attrs.get('style') or ''))", "lined = False"),
    fix: /make count\.py point slide-words at slide 29/,
  },
  {
    defect: 'a span with display:block in its style attribute parts the two-tone statement in two thoughts, where a br keeps one',
    plant: rewrite("        if lined:\n            self.text(' ')\n        elif inline:", "        if lined:\n            self.text('\\n')\n        elif inline:"),
    fix: /make count\.py point ready-contrast at slide 32/,
  },
  {
    defect: 'the English formula takes an article after the comma with no «but», and «and» as the link: a condition is pointed at',
    plant: rewrite('|but\\s+(?:about|an?|the|rather|instead|actually)\\b|(?:rather|instead)\\b)', '|(?:but\\s+)?(?:about|an?|the|rather|instead|actually)\\b)'),
    fix: /make count\.py leave these alone: [^\n]*slide 30 · body «build is not green, the deploy stops\./,
  },
  {
    defect: 'the English «but» gives no Y of its own, so «It\'s not a deck, but an argument.» goes unseen',
    plant: rewrite('|but\\s+(?:about|an?|the|rather|instead|actually)\\b|', '|'),
    fix: /make count\.py point ready-contrast at slide 31/,
  },
  {
    defect: '«mais que 40» is read as the formula «mais que X, é Y»',
    plant: rewrite("que\\s(?!\\d)' + CLAUSE", "que\\s' + CLAUSE"),
    fix: /make count\.py leave these alone: [^\n]*slide 30 · body «(?:Mais que 40|More than 40)/,
  },
  {
    defect: 'the title and subtitle repairs promise one line, which the render holds at about 55 and 105 characters',
    plant: rewrite(', the density of the approved slides; whether it holds one line is for the render check to say', ', so it holds one line'),
    fix: /make the repair of title-length and subtitle-length say 44 and 95 are the density/,
  },
  {
    defect: 'a hint moves the exit code, as if it were a failure',
    plant: rewrite("    report(result, out / 'count.json')\n    return 0\n", "    report(result, out / 'count.json')\n    return 1 if hints else 0\n"),
    fix: /make count\.py exit 0 whenever it counted: a hint never moves the exit code/,
  },
  {
    defect: 'a slide entry carries no failures list, out of check.json\'s shape',
    plant: rewrite("slides.append({'n': n, 'failures': [], 'hints': hints,", "slides.append({'n': n, 'hints': hints,"),
    fix: /give count\.json the shape of check\.json[\s\S]*slide 1 is not \{ n, failures, hints \}/,
  },
  {
    defect: 'the count gives up on a machine where no browser is found',
    plant: rewrite('    source_path = Path(argv[0])\n',
      "    source_path = Path(argv[0])\n    if not Path.home().joinpath('.cache', 'ms-playwright').is_dir():\n        print('no browser: install one', file=sys.stderr)\n        return 3\n"),
    fix: /make count\.py run on a machine with no browser/,
  },
];

const failures = [];
PLANTS.forEach(({ defect, plant, fix }, i) => {
  failures.push(...proofCase({ ruler, real, defect, plant, fix, green: i === PLANTS.length - 1 }));
});
conclude('check-count', failures);
