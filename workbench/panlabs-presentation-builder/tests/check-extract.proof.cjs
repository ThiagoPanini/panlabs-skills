#!/usr/bin/env node
// The proof of check-extract (#279): each plant is a copy of the skill's extract.py with
// one defect written into it, and check-extract, pointed at the copy, must go red with a
// message that names the repair -- then green on the real reader. The material is never
// touched, and the copies live in a scratch folder outside the repository.
//
// One plant per family the check claims: a sheet that loses its name, a damaged file that
// exits 0, a missing pypdf that is not named, a pdf of pictures that is handed back as
// text, a caption file whose cue ids and timecodes leak, the old provenance wrapped
// around the text, and a path with no file that exits 1 instead of the usage code 2.
//
// And one per way the spreadsheet reader used to hand back a number that looks right and
// is not (#325): a time that loses its seconds, a duration past a day read as a date, a
// percentage printed as its fraction, a thousands separator taken for a scale, a formula
// the file never calculated printed as its cached 0 or without a word, a hidden sheet
// printed as an ordinary one, a currency that drops its symbol, and the 17 digits a
// double is saved with (or the exponent that 15 digits could bring) reaching the text.
//
// And one per way the Word reader used to lose or scramble what gives a number its meaning
// (#338): a merged cell that shifts the header, a check mark that is a blank, a header, a
// footer, a note or a comment that is not there, a list that lost its numbers (or its restart,
// or the number its style gives), a table in a cell flattened with the same separator, a text
// box glued to its sentence, and text moved or deleted by a tracked change printed as well.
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

prove({
  ruler,
  real,
  defect: 'a path with no file exits 1, the file code, where count.py and check.cjs exit 2',
  plant: rewrite('        raise Nowhere(f"point at a file', '        raise Refused(f"point at a file'),
  fix: /make extract\.py exit 2 when there is no file at the path, as count\.py and check\.cjs do/,
});

// ── the spreadsheet reader (#325) ────────────────────────────────────────────

prove({
  ruler,
  real,
  defect: 'a time shown with seconds (mm:ss) is printed with hours and minutes only: 05:32 reads 00:05',
  plant: rewrite('return Shown("date", seconds="s" in code.lower())', 'return Shown("date", seconds=False)'),
  fix: /make extract\.py read it out of duration-mmss\.xlsx: the text lacks «Cartografia \| 08:30 \| 00:05:32/,
});

prove({
  ruler,
  real,
  defect: 'an elapsed-time format ([h]:mm) is not told from a clock, so 37:30 reads as a date in 1899',
  plant: rewrite('elif ELAPSED_UNIT.fullmatch(inner):', 'elif False:'),
  fix: /make extract\.py read it out of duration-hours\.xlsx: the text lacks «Julho \| 37:30 \| 37 \| 37:30:00 \| 62:05»/,
});

prove({
  ruler,
  real,
  defect: 'a percentage format is not read, so 12.5% is printed as 0.125',
  plant: rewrite('percent = "%" in code', 'percent = False'),
  fix: /make extract\.py read it out of percent-and-scale\.xlsx: the text lacks «Cartografia \| 12\.5% \| 40% \| 1234\.567/,
});

prove({
  ruler,
  real,
  defect: 'the scaling comma is not read, so 1.235 under "R$ mil" is printed as 1234567',
  plant: rewrite('scale = len(scaling.group(1)) if scaling else 0', 'scale = 0'),
  fix: /make extract\.py read it out of percent-and-scale\.xlsx: the text lacks «Cartografia \| 12\.5% \| 40% \| 1234\.567/,
});

prove({
  ruler,
  real,
  defect: 'the thousands separator is taken for a scaling comma, so every #,##0 is divided by a thousand',
  plant: rewrite('SCALING_COMMAS = re.compile(r"[0#?](,+)(?![0#?,])")', 'SCALING_COMMAS = re.compile(r"(,+)")'),
  fix: /make extract\.py read it out of percent-and-scale\.xlsx: the text lacks «Cartografia \| 12\.5% \| 40% \| 1234\.567 \| 1234567/,
});

prove({
  ruler,
  real,
  defect: 'a workbook that asks to be recalculated on load has its cached 0 printed as the result of each formula',
  plant: rewrite('(said is None or book.recalculates)', '(said is None)'),
  fix: /make extract\.py read it out of formulas-xlsxwriter\.xlsx: the text lacks «Cartografia \| R\$ 1200 \| R\$ 800 \| =B2-C2/,
});

prove({
  ruler,
  real,
  defect: 'a formula printed as itself says nothing on stderr, so the session reads =SUM(...) as a figure',
  plant: rewrite('    if workbook.unsure:\n', '    if False:\n'),
  fix: /make extract\.py warn on stderr, beside the text, with «10 cells hold a formula»/,
});

prove({
  ruler,
  real,
  defect: 'a workbook that asks to be recalculated on load is refused whole, though it holds no formula, as every pandas export does',
  plant: rewrite('        out = []\n        for sheet in book.iter():',
    '        out = []\n        if recalculates:\n            raise Refused("recalculate")\n        for sheet in book.iter():'),
  fix: /make extract\.py read duration-mmss\.xlsx: /,
});

prove({
  ruler,
  real,
  defect: 'a hidden sheet is printed as an ordinary one',
  plant: rewrite('(" [hidden sheet]" if sheet.get("state") in ("hidden", "veryHidden") else "")', '""'),
  fix: /make extract\.py read it out of hidden-sheets\.xlsx: the text lacks «## Rascunho antigo \[hidden sheet\]»/,
});

prove({
  ruler,
  real,
  defect: 'a very hidden sheet is printed as an ordinary one',
  plant: rewrite('in ("hidden", "veryHidden")', '== "hidden"'),
  fix: /make extract\.py read it out of hidden-sheets\.xlsx: the text lacks «## Parâmetros \[hidden sheet\]»/,
});

prove({
  ruler,
  real,
  defect: 'the currency symbol of a format code is dropped, so R$ 1234.5 is printed as 1234.5',
  plant: rewrite('    if shown.symbol:\n', '    if False:\n'),
  fix: /make extract\.py read it out of currency\.xlsx: the text lacks «Notebook \| R\$ 1234\.5 \| \$99\.9/,
});

prove({
  ruler,
  real,
  defect: 'a number keeps the 17 digits it was saved with, so 99.9 is printed as 99.90000000000001',
  plant: rewrite('DIGITS = decimal.Context(prec=15)', 'DIGITS = decimal.Context(prec=17)'),
  fix: /make extract\.py read it out of currency\.xlsx: the text lacks «Notebook \| R\$ 1234\.5 \| \$99\.9/,
});

prove({
  ruler,
  real,
  defect: 'a number of 16 digits is printed in scientific notation',
  plant: rewrite('text = format(number, "f")', 'text = format(number, "g")'),
  fix: /make extract\.py read it out of currency\.xlsx: the text lacks «Notebook \| R\$ 1234\.5 \| \$99\.9 \| €15\.5 \| 0\.07 \| 1234567890123460»/,
});

// ── the Word reader (#338) ───────────────────────────────────────────────────

prove({
  ruler,
  real,
  defect: 'a merged cell is one cell, so the header of a merged table has fewer cells than its rows and 2º tri sits on the first quarter',
  plant: rewrite('            cells.extend([""] * (_w_span(cell) - 1))\n', ''),
  fix: /make extract\.py read it out of docx-merged-cells\.docx: the text lacks «Região \| 1º tri \|  \| 2º tri \|»/,
});

prove({
  ruler,
  real,
  defect: 'a symbol inserted with Insert > Symbol is read as no text, so done and not done come out the same',
  plant: rewrite('        elif tag == "sym":', '        elif tag == "no-such-tag":'),
  fix: /make extract\.py read it out of docx-symbol\.docx: the text lacks «Discador novo \| ✓»/,
});

prove({
  ruler,
  real,
  defect: 'the checked box of Wingdings (F0FE) is read as the crossed one',
  plant: rewrite('0xF0FE: "☑"', '0xF0FE: "☒"'),
  fix: /make extract\.py read it out of docx-symbol\.docx: the text lacks «Treinamento \| ☑»/,
});

prove({
  ruler,
  real,
  defect: 'a symbol the reader cannot name is dropped, as if the cell were empty',
  plant: rewrite('        return chr(code)\n    return "[symbol]"', '        return chr(code)\n    return ""'),
  fix: /make extract\.py read it out of docx-symbol\.docx: the text lacks «Roteiro \| \[symbol\]»/,
});

prove({
  ruler,
  real,
  defect: 'the headers and footers of the document are never read',
  plant: rewrite('                    if kind == label and member not in members:', '                    if False:'),
  fix: /make extract\.py read it out of docx-notes\.docx: the text lacks «\[header\] Confidencial – uso interno»/,
});

prove({
  ruler,
  real,
  defect: 'the header every section repeats is printed once for each section',
  plant: rewrite('                if said and said not in seen:', '                if said:'),
  fix: /make extract\.py print «Confidencial – uso interno» once -- it came out 2 times/,
});

prove({
  ruler,
  real,
  defect: 'the footnotes and endnotes are never read, so a note that restricts the figure is gone',
  plant: rewrite('notes = {"footnote": load("footnotes"), "endnote": load("endnotes")}',
    'notes = {"footnote": None, "endnote": None}'),
  fix: /make extract\.py read it out of docx-notes\.docx: the text lacks «\[note 1\] Exclui a operação da Argentina, vendida em agosto\.»/,
});

prove({
  ruler,
  real,
  defect: 'the place where the text refers to a note carries no mark, so the note is not tied to what it qualifies',
  plant: rewrite('            out.append(doc.note_mark(tag[:-len("Reference")], _w_attr(child, "id")))', '            pass'),
  fix: /make extract\.py read it out of docx-notes\.docx: the text lacks «A receita cresceu 12%\[note 1\] no trimestre/,
});

prove({
  ruler,
  real,
  defect: 'the comments are never read, so the correction of a figure is gone',
  plant: rewrite('comments = load("comments")', 'comments = None'),
  fix: /make extract\.py read it out of docx-notes\.docx: the text lacks «\[comment 1, Bruno\] Esse número está desatualizado/,
});

prove({
  ruler,
  real,
  defect: 'a resolved comment is printed as an open one',
  plant: rewrite('                marks.append("resolved")', '                pass'),
  fix: /make extract\.py print the document's own text alone, with nothing after it -- it ends with «\[comment 2, Ana\] Meta já ajustada/,
});

prove({
  ruler,
  real,
  defect: 'a numbered list loses its numbers, so "action 2" has no referent',
  plant: rewrite('_Numbering(load("numbering"), load("styles"))', '_Numbering(None, None)'),
  fix: /make extract\.py read it out of docx-numbering\.docx: the text lacks «1\. Contratar analistas\n2\. Rever a fila noturna/,
});

prove({
  ruler,
  real,
  defect: 'a heading numbered by its style comes out without its number',
  plant: rewrite('        num = style_num if num is None else num\n', '        num = num\n'),
  fix: /make extract\.py read it out of docx-numbering\.docx: the text lacks «1\. Contexto\n1\.1 Cenário atual/,
});

prove({
  ruler,
  real,
  defect: 'a list restarted at 1 goes on from where the one before it stopped',
  plant: rewrite('        if at in starts and (num, at) not in self.restarted:', '        if False:'),
  fix: /make extract\.py read it out of docx-numbering\.docx: the text lacks «1\. Atraso na contratação/,
});

prove({
  ruler,
  real,
  defect: 'two lists of one definition are counted apart, so the second starts again at 1 where Word goes on',
  plant: rewrite('counts = self.counts.setdefault(abstract, {})', 'counts = self.counts.setdefault(num, {})'),
  fix: /make extract\.py read it out of docx-numbering\.docx: the text lacks «Itens avulsos:\n1\) Alfa\n2\) Beta\n3\) Gama»/,
});

prove({
  ruler,
  real,
  defect: 'a multilevel number is cut to its first level, so clause 1.2 reads as 1.%2',
  plant: rewrite('re.sub(r"%([1-9])", shown, level.text)', 're.sub(r"%(1)", shown, level.text)'),
  fix: /make extract\.py read it out of docx-numbering\.docx: the text lacks «1\. Contexto\n1\.1 Cenário atual/,
});

prove({
  ruler,
  real,
  defect: 'a table inside a cell is flattened into the cell with the same separator, so the outer row looks like it has more columns',
  plant: rewrite('_w_blocks(cell, inside, doc, below, depth + 1)', '_w_blocks(cell, inside, doc)'),
  fix: /make extract\.py read it out of docx-nested-table\.docx: the text lacks «Externa esquerda \| Externa direita\n> Interna A1/,
});

prove({
  ruler,
  real,
  defect: 'a text box is joined to the sentence it is anchored in',
  plant: rewrite('            _w_blocks(child, boxes, doc)', '            _w_words(child, out, doc, boxes)'),
  fix: /make extract\.py read it out of docx-text-box-and-move\.docx: the text lacks «O gráfico ao lado resume a meta\. Fim do parágrafo âncora\.\nMeta 2027/,
});

prove({
  ruler,
  real,
  defect: 'the fallback copy of a text box is read as well, so the box is printed twice',
  plant: rewrite('"delText", "instrText", "Fallback", "del", "moveFrom"', '"delText", "instrText", "del", "moveFrom"'),
  fix: /make extract\.py print «Meta 2027: 95%» once -- it came out 2 times/,
});

prove({
  ruler,
  real,
  defect: 'a sentence moved with the changes on is printed where it was and where it went',
  plant: rewrite('"Fallback", "del", "moveFrom"', '"Fallback", "del"'),
  fix: /make extract\.py print «Frase movida do início\.» once -- it came out 2 times/,
});

prove({
  ruler,
  real,
  defect: 'text deleted by a tracked change is printed beside what replaced it, whole runs and not only their delText',
  plant: rewrite('"Fallback", "del", "moveFrom"', '"Fallback", "moveFrom"'),
  fix: /make extract\.py print the document's own text alone, with nothing after it -- it ends with «Contrato \| ✓✗»/,
});
