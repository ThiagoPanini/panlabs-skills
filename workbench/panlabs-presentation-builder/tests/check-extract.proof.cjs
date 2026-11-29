#!/usr/bin/env node
// The proof of check-extract (#279): each plant is a copy of the skill's extract.py with
// one defect written into it, and check-extract, pointed at the copy, must go red with a
// message that names the repair -- then green on the real reader. The material is never
// touched, and the copies live in a scratch folder outside the repository.
//
// One plant per family the check claims: a sheet that loses its name, a damaged file that
// exits 0, a missing pypdf that is not named, a pdf of pictures that is handed back as
// text, a caption file whose cue ids and timecodes leak, and the old provenance wrapped
// around the text.
const fs = require('fs');
const path = require('path');
const { prove, SKILL } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-extract.cjs');
const real = path.join(SKILL, 'extract.py');

function rewrite(from, to) {
  return (dir) => {
    const planted = path.join(dir, 'extract.py');
    fs.writeFileSync(planted, fs.readFileSync(real, 'utf8').split(from).join(to));
    return planted;
  };
}

prove({
  ruler,
  real,
  defect: 'the spreadsheet comes out without the names of its sheets',
  plant: rewrite('f"## {title}"', '""'),
  fix: /make extract\.py read it out of fila\.xlsx: the text lacks «## Notas»/,
});

prove({
  ruler,
  real,
  defect: 'a damaged file exits 0, as if what came out were the whole file',
  plant: rewrite('        print(f"extract: {e}", file=sys.stderr)\n        return FILE_PROBLEM',
    '        print(f"extract: {e}", file=sys.stderr)\n        return 0'),
  fix: /make extract\.py exit 1 and name the damage on stderr when ata\.docx is cut in half/,
});

prove({
  ruler,
  real,
  defect: 'a machine without pypdf is not told that pypdf is what it lacks',
  plant: rewrite('    except ImportError:\n        raise Absent(', '    except ImportError:\n        return ""\n        raise Absent('),
  fix: /make extract\.py exit 3 and name pypdf as the tool this machine lacks/,
});

prove({
  ruler,
  real,
  defect: 'a pdf that is only pictures is handed back as if it had text',
  plant: rewrite('    if not any(pages):', '    if False:'),
  fix: /make extract\.py exit 3 on escaneado\.pdf, print nothing on stdout and say «has no text layer»/,
});

prove({
  ruler,
  real,
  defect: 'a caption file keeps its cue ids and timecodes in the text',
  plant: rewrite('for row in rows[timing + 1:]:', 'for row in rows:'),
  fix: /make extract\.py drop «3f1c9a2e»: it is the format's furniture/,
});

prove({
  ruler,
  real,
  defect: 'the text comes wrapped in the old provenance: a source id heading before it',
  plant: rewrite('sys.stdout.write(text + "\\n")', 'sys.stdout.write(f"# F1 · {args[0]}\\n\\n" + text + "\\n")'),
  fix: /make extract\.py print the text without a source id or a sources block/,
});
