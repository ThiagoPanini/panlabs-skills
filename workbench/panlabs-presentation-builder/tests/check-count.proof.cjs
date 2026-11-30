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
const fs = require('fs');
const path = require('path');
const { proofCase, conclude, SKILL } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-count.cjs');
const real = path.join(SKILL, 'count.py');

// A plant whose line moved plants nothing; assertion 1 of the driver then says so. The
// copy takes rulers/slide-words.json with it: count.py reads its words line there.
function rewrite(from, to) {
  return (dir) => {
    const planted = path.join(dir, 'count.py');
    fs.writeFileSync(planted, fs.readFileSync(real, 'utf8').split(from).join(to));
    fs.mkdirSync(path.join(dir, 'rulers'), { recursive: true });
    fs.copyFileSync(path.join(SKILL, 'rulers', 'slide-words.json'), path.join(dir, 'rulers', 'slide-words.json'));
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
    plant: rewrite("            slide['notes'].append(data)\n            return\n", "            slide['notes'].append(data)\n"),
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
    plant: rewrite("bare = QUOTED.sub(' ', text)", 'bare = text'),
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
