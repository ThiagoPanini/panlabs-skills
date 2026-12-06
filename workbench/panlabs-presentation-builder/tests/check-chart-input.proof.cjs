#!/usr/bin/env node
// The proof of check-chart-input (#334): each plant is a copy of the skill whose charts.py has one
// fix put back the way it was -- the width loop of the slope that cannot leave, a "decimals" read
// as it came, a list read without looking at its type, a number taken whether or not it is finite,
// a field the form ignores in silence, a null refused everywhere -- and check-chart-input, pointed
// at the copy and at the one case that fix belongs to, must go red with a message that names the
// repair. Then green, once, on the real skill, with every case. The tracked skill is never touched,
// and the copies live in a scratch folder outside the repository.
//
// One plant per thing a case claims. The slope plant is the real regression of #271 (the exit of the
// loop compared with 11 where the floor is 12), so the ruler goes red by the time limit and not by a
// message that was never written; the sweep has three, for what it claims -- a list read unchecked, a
// drawer defect that no check foresaw reaching the user as a traceback, and the same in `groups`.
const fs = require('fs');
const path = require('path');
const { proofCase, conclude, SKILL } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-chart-input.cjs');
const real = path.join(SKILL, 'charts.py');
const text = fs.readFileSync(real, 'utf8');

// The copy of the skill that holds the planted charts.py. A plant whose line moved plants nothing:
// assertion 1 of the driver then says so.
function revert(from, to) {
  return (dir) => {
    const copy = path.join(dir, 'panlabs-presentation-builder');
    fs.cpSync(SKILL, copy, { recursive: true });
    const planted = path.join(copy, 'charts.py');
    fs.writeFileSync(planted, text.split(from).join(to));
    return planted;
  };
}

const PLANTS = [
  {
    only: 'slope-narrow',
    defect: 'the width loop of the slope leaves only at 11 px, below the 12 px floor, so for a box that does not fit it never leaves',
    plant: revert(
      [
        '        if gl + gr <= W - min_span:',
        '            break',
        '        if f > 12:',
        '            f = max(12.0, f - 1)',
        '        elif named:',
        '            named = False        # only the values fit; the names stay in the tooltips',
        '        else:',
      ].join('\n'),
      [
        '        if gl + gr <= W - min_span or (f <= 11 and not named):',
        '            break',
        '        if f > 12:',
        '            f = max(12.0, f - 1)',
        '        elif True:',
        '            named = False        # only the values fit; the names stay in the tooltips',
        '        else:',
      ].join('\n'),
    ),
    fix: /make charts\.py leave the width loop of the slope when the names are gone/,
  },
  {
    only: 'decimals',
    defect: '"decimals" is read as it came: -1 reaches the formatter, 10^9 asks for a billion places',
    plant: revert('self.decimals = _decimals(spec.get("decimals"))', 'self.decimals = spec.get("decimals")'),
    fix: /make Plan read "decimals" as a whole number from 0 to 10/,
  },
  {
    only: 'wrong-type',
    defect: 'a list of names ("x", "sides", "columns") is read without looking at its type',
    plant: revert(
      ['    if not isinstance(raw, list):', "        raise SpecError(f'\"{key}\" must be a list of names; got {_said(raw)}')", '    return [str(x) for x in raw]'].join('\n'),
      '    return [str(x) for x in raw]',
    ),
    fix: /make charts\.py check the type of that field where it reads it/,
  },
  {
    only: 'types-sweep',
    defect: '"groups" of a line is read without looking at its type: a string is no list of groups',
    plant: revert('    groups = _groups(spec)\n', '    groups = spec.get("groups") or []\n'),
    fix: /make charts\.py refuse each wrong field with a SpecError that names the field/,
  },
  {
    only: 'types-sweep',
    defect: 'a drawer defect no check foresaw reaches the user as a traceback: main catches only the errors it expects',
    plant: revert('    except Exception as err:  # a defect no check foresaw: one line and exit 2, never a traceback (#334)', '    except ZeroDivisionError as err:'),
    fix: /make main catch every other exception of the drawing and exit 2 with one line/,
  },
  {
    only: 'non-finite',
    defect: 'a number is taken whether or not it is finite: NaN and Infinity reach the coordinates',
    plant: revert('    if not _finite(v):', '    if False:'),
    fix: /make _number refuse a value that is not finite/,
  },
  {
    only: 'ignored',
    defect: 'a field is ignored in silence unless no form at all reads it: sides in a bars chart passes',
    plant: revert('out = sorted(k for k in spec if k not in FORM_FIELDS[form])', 'out = sorted(k for k in spec if not any(k in f for f in FORM_FIELDS.values()))'),
    fix: /make unread\(\) look at the form/,
  },
  {
    only: 'ignored',
    defect: 'a columns chart accepts a "reference" context and draws no reference line',
    plant: revert('    "columns": ("mean", "total"),', '    "columns": ("mean", "total", "reference"),'),
    fix: /make columns and diverging refuse a context they do not draw/,
  },
  {
    only: 'ignored',
    defect: 'a diverging chart never asks for its context, so "mean" is ignored',
    plant: revert('    plan.context("diverging")\n', ''),
    fix: /make columns and diverging refuse a context they do not draw/,
  },
  {
    only: 'ignored',
    defect: '--check does not print the field the assembler warns about',
    plant: revert('[f"chart drawn, but {n}" for n in unread_notes(spec) + advice(spec)]', '[f"chart drawn, but {n}" for n in advice(spec)]'),
    fix: /make --check print what the assembler warns/,
  },
  {
    only: 'null',
    defect: 'a line refuses a null as every other form does',
    plant: revert('            if v is not None:        # a null is a missing point: line and spark leave a gap (#334)', '            if True:'),
    fix: /make _line and _spark break the line at a null/,
  },
  {
    only: 'null',
    defect: 'a null is refused with «not a number», and no word about only line and spark leaving a gap',
    plant: revert('    if v is None:\n        if form:', '    if v is None:\n        if False:'),
    fix: /make every other form refuse it with a SpecError that says null is not valid there/,
  },
  {
    only: 'null',
    defect: 'a line is drawn through the missing point as if it had a value',
    plant: revert('    runs = [_runs(n, g) for g in gaps]', '    runs = [[list(range(n))] for g in gaps]'),
    fix: /make _line and _spark break the line at a null/,
  },
];

const failures = [];
PLANTS.forEach(({ only, defect, plant, fix }, i) => {
  failures.push(...proofCase({
    ruler, real, defect, plant, fix,
    // The plants run their one case; the real skill runs all of them, once, at the end.
    args: (target) => ['--skill', path.dirname(target), ...(target === real ? [] : ['--only', only])],
    green: i === PLANTS.length - 1,
  }));
});
conclude('check-chart-input', failures);
