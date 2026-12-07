#!/usr/bin/env node
// The proof of check-source (#319): each plant is a copy of the skill whose assemble.py has
// one reading of a hand-written source put back the way it was before -- a comment read as
// markup, a tag pattern that stops at the first >, a section closed at the first </section>
// -- and check-source, pointed at the copy and at the one case that reading belongs to, must
// go red with a message that names the repair. Then green, once, on the real assembler, with
// every case. The tracked skill is never touched, and the copies live in a scratch folder
// outside the repository.
//
// One plant per case, and two for the icon, which makes two claims: the self-closed form is
// an icon, and a data-icon the assembler could not read is warned. The cases of #321 have one
// plant for each thing they claim -- an attribute read in either quote, a class read by name, a
// piece warned when it is not read -- and the language of the page, which the assembler and the
// stage runtime each get right, two.
const fs = require('fs');
const path = require('path');
const { proofCase, conclude, SKILL } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-source.cjs');
const real = path.join(SKILL, 'assemble.py');
const text = fs.readFileSync(real, 'utf8');

// The copy of the skill that holds the planted assemble.py. A plant whose line moved plants
// nothing: assertion 1 of the driver then says so.
function revert(from, to) {
  return (dir) => {
    const copy = path.join(dir, 'panlabs-presentation-builder');
    fs.cpSync(SKILL, copy, { recursive: true });
    const planted = path.join(copy, 'assemble.py');
    fs.writeFileSync(planted, text.split(from).join(to));
    return planted;
  };
}

// The copy of the skill whose assemble.py and kit/stage.js each have one reading put back.
function revertBoth(assemble, stage) {
  return (dir) => {
    const copy = path.join(dir, 'panlabs-presentation-builder');
    fs.cpSync(SKILL, copy, { recursive: true });
    const planted = path.join(copy, 'assemble.py');
    fs.writeFileSync(planted, text.split(assemble[0]).join(assemble[1]));
    const runtime = path.join(copy, 'kit', 'stage.js');
    fs.writeFileSync(runtime, fs.readFileSync(runtime, 'utf8').split(stage[0]).join(stage[1]));
    return planted;
  };
}

const PLANTS = [
  {
    only: 'wrong-class',
    defect: 'a <section> whose class is not slide is not warned',
    plant: revert("if 'slide' not in classes(opening):", 'if False:'),
    fix: /make assemble\.py warn, naming the slide and the class it has/,
  },
  {
    only: 'self-closed',
    defect: 'an <i data-icon="x" /> is not an icon',
    plant: revert(String.raw`(?:/>|>\s*</i\s*>)`, String.raw`(?:>\s*</i\s*>)`),
    fix: /make assemble\.py read <i data-icon="x" \/> as the icon it is/,
  },
  {
    only: 'self-closed',
    defect: 'a data-icon on a tag the assembler cannot read is not warned',
    plant: revert('        if icon is not None:\n', '        if False:\n'),
    fix: /warn every data-icon it could not turn into one/,
  },
  {
    only: 'unclosed-last',
    defect: 'a last <section> that is never closed is dropped',
    plant: revert('        end_slide(len(source))\n', '        pass\n'),
    fix: /make assemble\.py keep a <section> that is never closed as the slide it is/,
  },
  {
    only: 'unclosed-middle',
    defect: 'a <section class="slide"> met inside an open slide does not close it',
    plant: revert("if 'slide' in classes(tag.group(0)):", 'if False:'),
    fix: /make assemble\.py close the slide that was left open where the next <section class="slide"> begins/,
  },
  {
    only: 'commented',
    defect: 'the comments of the source are read as markup',
    plant: revert('    source = without_comments(source)\n', '    pass\n'),
    fix: /make assemble\.py take every <!-- --> out of the source before any pattern reads it/,
  },
  {
    only: 'outside',
    defect: 'what sits outside every <section> is dropped without a warning',
    plant: revert('    warn_outside(outside)\n', '    pass\n'),
    fix: /make assemble\.py warn, quoting the start of it, what the source holds outside every <section>/,
  },
  {
    only: 'wrapped',
    defect: 'a bare document shell around the sections is warned as if it were lost',
    plant: revert("left = ' '.join(SHELL.sub('', left).split())", "left = ' '.join(left.split())"),
    fix: /make assemble\.py let a bare document shell around the sections pass without a warning/,
  },
  {
    only: 'head-class',
    defect: 'the text class="head" anywhere in a slide takes its strip',
    plant: revert("return bool(first) and 'head' in classes(first.group(1))", "return 'class=\"head\"' in inner"),
    fix: /make assemble\.py skip the strip only when the slide already begins with a <header class="head"> of its own/,
  },
  {
    only: 'attr-gt',
    defect: 'a tag pattern stops at the first > even inside a quoted value',
    plant: revert(`ATTRS = r'''(?:"[^"]*"|'[^']*'|[^>"'])*'''`, "ATTRS = r'[^>]*'"),
    fix: /make every tag pattern in assemble\.py step over a quoted attribute value/,
  },
  {
    only: 'nested-section',
    defect: 'a <section> used as a block does not count its depth, and closes the slide early',
    plant: revert('current[2] += 1', 'pass'),
    fix: /make assemble\.py close a slide at the <\/section> that matches its own <section>, counting the depth/,
  },
  {
    only: 'icon-forms',
    defect: 'an attribute is read only between double quotes',
    plant: revert("            return next((value for value in found.groups()[1:] if value is not None), '')", '            return found.group(2)'),
    fix: /read an icon by its data-icon attribute whatever the quote/,
  },
  {
    only: 'icon-forms',
    defect: 'a data-icon on a tag the assembler cannot read, or with no name, is not warned',
    plant: revert('        if icon is not None:\n', '        if False:\n'),
    fix: /warn every data-icon it could not turn into one/,
  },
  {
    only: 'arrow-forms',
    defect: 'an arrow is drawn only when it is written as <i class="arrow"></i>',
    plant: revert("if 'arrow' in classes(match.group(1)):", "if match.group(1) == ' class=\"arrow\"':"),
    fix: /draw every empty <i> whose class names arrow, keeping the attributes it carries/,
  },
  {
    only: 'arrow-forms',
    defect: 'an arrow that is not drawn is not warned',
    plant: revert("if 'arrow' in own and not re.match(", "if False and 'arrow' in own and not re.match("),
    fix: /warn an arrow it left undrawn/,
  },
  {
    only: 'chart-forms',
    defect: 'a chart declaration is read only in a <script type="application/json"> with no other attribute',
    plant: revert("== 'application/json':", '== "application/json" and script.group(1) == \' type="application/json"\':'),
    fix: /read a chart declaration whatever the quote and the attributes of its <script>/,
  },
  {
    only: 'chart-forms',
    defect: 'a <figcaption> beside the declaration is taken for something stray',
    plant: revert("extra = clip(FIGCAPTION.sub('', before + after))", 'extra = clip(before + after)'),
    fix: /keep a <figcaption> beside the drawing/,
  },
  {
    only: 'chart-forms',
    defect: 'a chart class on anything but a <figure> is not warned',
    plant: revert("if 'chart' in own and name != 'figure':", 'if False:'),
    fix: /warn a chart that sits in anything but a <figure>/,
  },
  {
    only: 'chart-forms',
    defect: 'the warning of a figure with no declaration does not say what the figure holds',
    plant: revert(`' (it holds "%s")' % held if held else ''`, "''"),
    fix: /say in the warning what the figure holds instead of the declaration/,
  },
  {
    only: 'notes-forms',
    defect: 'a spoken line is taken only from <aside class="notes"> written exactly so',
    plant: revert("if 'notes' not in classes(match.group(1)):", "if match.group(1) != ' class=\"notes\"':"),
    fix: /take the <aside> whose class names notes to the notes panel whatever its quotes and other attributes/,
  },
  {
    only: 'notes-forms',
    defect: 'a slide with no note does not say which <aside> it did not read',
    plant: revert("other = re.search(r'<aside\\b%s>' % ATTRS, inner, re.I)", 'other = None'),
    fix: /say, when a slide has no note, the class of the <aside> it did not read/,
  },
  {
    only: 'lang-single',
    defect: 'the lang of the <title> is read only between double quotes',
    plant: revert("            return next((value for value in found.groups()[1:] if value is not None), '')", '            return found.group(2)'),
    fix: /read the lang of the <title> in either quote/,
  },
  {
    only: 'lang-single',
    defect: 'a title that is already HTML is escaped a second time',
    plant: revert("title = html.escape(html.unescape(title.group(2).strip() if title else 'Deck'))", "title = html.escape(title.group(2).strip() if title else 'Deck')"),
    fix: /write the title once-escaped/,
  },
  {
    only: 'lang-html',
    defect: 'the lang of an <html> around the sections is not read',
    plant: revert("or (attr(page.group(1), 'lang') if page else None) ", ''),
    fix: /take the lang of the <html> of a whole-document source/,
  },
  {
    only: 'lang-html',
    defect: 'an <html> with attributes is warned as lost',
    plant: revert('</?(?:html|head|body)\\b%s>|<meta\\b%s>\' % (ATTRS, ATTRS)', '</?(?:html|head|body)\\s*>|<meta\\b%s>\' % ATTRS'),
    fix: /let an <html>, <head> or <body> with attributes pass as the shell it is/,
  },
  {
    only: 'lang-underscore',
    defect: 'pt_BR is written as it was, an invalid tag',
    plant: revert(".strip().replace('_', '-')", '.strip()'),
    fix: /write pt_BR as the valid tag pt-BR/,
  },
  {
    only: 'lang-underscore',
    defect: 'pt_BR is written as it was, and the stage takes it for another language than Portuguese',
    plant: revertBoth([".strip().replace('_', '-')", '.strip()'], ['/^pt(?![a-z0-9])/i', '/^pt\\b/i']),
    fix: /the stage write the key list in Portuguese for it/,
  },
  {
    only: 'note-markup',
    defect: 'a spoken line goes inside a <p> with its NN / NN in a <b>',
    plant: revert('<div data-note-for="%d" hidden><span class="note-count">%02d / %02d</span>%s</div>', '<p data-note-for="%d" hidden><b>%02d / %02d</b>%s</p>'),
    fix: /write each spoken line inside a <div data-note-for> with its NN \/ NN in an element of its own/,
  },
  {
    only: 'chart-style',
    defect: 'the declared size is written as a second style attribute',
    plant: revert("marked = with_style(marked, 'width:%dpx;height:%dpx' % tuple(box))", "marked = marked[:-1] + ' style=\"width:%dpx;height:%dpx\">' % tuple(box)"),
    fix: /merge the declared width and height into the style a chart not drawn already has/,
  },
  {
    only: 'chart-nested',
    defect: 'a <figure> that is no chart is taken whole, so the chart inside it is never looked at',
    plant: revert("    inner = draw_figures(inner, number, lang)\n",
      "    inner = re.sub(r'(<figure\\b%s>)(.*?)</figure\\s*>' % ATTRS, lambda m: draw_figure(m, number, lang), inner, flags=re.S | re.I)\n"),
    fix: /look inside a <figure> that is not a chart/,
  },
];

const failures = [];
PLANTS.forEach(({ only, defect, plant, fix }, i) => {
  failures.push(...proofCase({
    ruler, real, defect, plant, fix,
    // The plants run their one case; the real assembler runs all of them, once, at the end.
    args: (target) => (target === real ? ['--assembler', target] : ['--assembler', target, '--only', only]),
    green: i === PLANTS.length - 1,
  }));
});
conclude('check-source', failures);
