#!/usr/bin/env python3
"""The material reader (#279, from the old skill's extractor): one file in, its text out.

    python3 scripts/extract.py <file>        the text on stdout; > to keep it in a file

Whoever asks for a deck points at files about the subject, and some of them are not text:
a Word document, a spreadsheet, a deck, a PDF, the captions of a recorded meeting or a video.
This reads .docx, .xlsx, .pptx, .pdf, .vtt and .srt into plain text (and the .docm, .dotx,
.xlsm, .xltx, .pptm and .ppsx twins, the same zip of XML), so the session reads the material
without anyone converting it first. The text is the document's own words and nothing
else: no header, no source id, no instructions around it.

  .docx   one paragraph per line, the text of a tracked change as accepted (what was deleted or
          moved away is left out); the number of a list item in front of its paragraph ("3.",
          "2.1", "b)", "III.", "- " for a bullet), also when a style gives it; a symbol
          (Insert > Symbol) as the character it draws, "[symbol]" when it cannot tell which;
          a text box as lines of its own after the paragraph it is anchored in. A table row
          is its cells joined by " | ", a merged cell followed by one empty cell for each
          column it covers, so a cell is a column; a table inside a cell comes as rows of its
          own right after that row, each marked with ">" (">>" one level further down).
          What Word keeps outside the body comes after it, a line each, labelled: "[header]"
          and "[footer]" (each different one once), "[note 1]" and "[endnote 1]" (the number
          is the one "[note 1]" shows in the text, where the note is called), and
          "[comment 1, Ana]", an annotation and not the document's words ("[comment 1, Ana,
          resolved]" when the thread is closed)
  .xlsx   every sheet as "## <sheet name>" ("## <name> [hidden sheet]" when the sheet is hidden
          or very hidden), then its rows with the cells joined by " | ", each cell in its own
          column and holding the value the cell shows: the number to 15 digits, the
          percentage with its %, the amount with its currency symbol, the number the format
          scales by a thousand (a trailing comma) already scaled and followed by the unit the
          format writes after it ("125k", "2.5 mi"), the date as YYYY-MM-DD, the time of day
          and the duration as hours:minutes and, when the format shows them, :seconds, the
          result of a formula. A formula the file never calculated -- saved
          with no result, or in a workbook that asks to be recalculated on load, as
          XlsxWriter does with a 0 in each one -- prints as "=<formula>"
  .pptx   every slide under its own mark, "[slide 2 of 6]" ("[slide 4 of 6, hidden]" when the
          slide is hidden), in the order the deck shows them: the words of its shapes in the order
          they are drawn, a group's shapes included, a table as rows with " | " between the cells;
          the speaker notes after the slide, a line each, as "[notes] ..."; a slide with no
          words is named in its place; a chart or a diagram (SmartArt) is named on stderr, its
          words being in a part this does not read; the slide number and the date are left out
  .pdf    every page under its own mark, "[page 2 of 5]", a blank line between pages; a page
          with no text in it is named in its place, and so is a page that is a picture with a
          stamp of text on it ("[page 2 of 5 is mostly an image: ...]", then the text it had),
          so a page that is a picture is never silently missing; a table (three or more rows
          of cells on shared columns) as rows with " | " between the cells, an empty cell
          as nothing, and a warning that the columns are read by position; the prose around
          it stays in the order the page was written, columns of it one after the other
  .vtt    the words of every cue, without cue ids, timecodes or tags; a speaker's name
  .srt    opens their turn, and a caption repeated by the next cue from the same speaker is
          said once (the same words from another speaker are a line of their own); UTF-8,
          UTF-16 (with or without a mark) or Windows-1252, and a byte that is not UTF-8 in a
          UTF-8 file is read as Windows-1252

THE STANDARD LIBRARY READS ALL OF IT BUT THE PDF. A .docx, an .xlsx and a .pptx are zips of
XML, and the captions are text. A PDF's text needs pypdf, and nothing else is ever installed.
pypdf is usually in the user's own site-packages, which python3 -I (and -s, -S) does not read:
under -I the reader says so and says where pypdf is, and does not say it is missing.

IT NEVER HANDS BACK PART OF A FILE AS THE WHOLE. When it cannot read a file, it prints
nothing on stdout, says on stderr what is wrong and what to do, and exits non-zero:

    0   the text was printed
    1   the file is the problem: a format this does not read (the message says how to get it
        read: a .doc is saved as .docx, a picture is looked at), damaged (a zip cut short, a
        compressed stream broken in the middle), protected (a password turns an Office file
        into an OLE container, which is named as such) or under the extension of another
        format (a PDF called .docx), or with no text in it
    2   usage: no file at that path, or not one path given -- the code count.py and check.cjs
        give the same case (the review of #271)
    3   the machine is the problem: pypdf is missing, or the PDF is only pictures and
        reading them needs an OCR this machine does not have

A file that reads but cannot be vouched for in part is printed all the same, and says on
stderr what the part is (exit 0): the formulas of an .xlsx that carries no result for them,
the tables of a .pdf (their columns are a reading by position), the lines of a caption file
that were not UTF-8, the charts and diagrams of a .pptx. A text over 30 kB says its size
and its lines on stderr ("extract: note: ..."), because it comes whole and is for a file,
and a reader that closes the pipe early (| head) is left alone: no traceback, exit 0.

Links are not read here: the session reads a web page or a video with its own tools.
Nothing is ever written, inside this skill or anywhere else.
"""
import collections
import decimal
import html
import importlib.machinery
import logging
import os
import re
import shutil
import site
import sys
import unicodedata
import zipfile
import zlib
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from typing import NamedTuple

FILE_PROBLEM = 1
USAGE = 2
MACHINE_PROBLEM = 3


class Refused(Exception):
    """The file is the problem, and the message says what to do about it."""


class Nowhere(Exception):
    """There is no file at the path: a usage problem, not the file's."""


class Absent(Exception):
    """This machine lacks what the format needs, and the message names it."""


def damaged(path, detail):
    return Refused(
        f"{os.path.basename(path)} is damaged ({detail}): open it in the program that made "
        "it and save it again, or ask for a fresh copy"
    )


def _tidy(text):
    """The text with trailing spaces off, runs of blank lines collapsed, the edges trimmed."""
    out = []
    for line in text.replace("\r\n", "\n").split("\n"):
        line = line.rstrip()
        if line or (out and out[-1]):
            out.append(line)
    return "\n".join(out).strip()


def _said(text):
    """One line of words, whatever whitespace the format wrote between them."""
    return " ".join(text.split())


def _local(tag):
    """A tag's name without its namespace: OOXML is matched by name, not by prefix."""
    return tag.rsplit("}", 1)[-1] if isinstance(tag, str) else ""


def _child(el, name):
    return next((c for c in el if _local(c.tag) == name), None)


def _open_zip(path, kind):
    try:
        return zipfile.ZipFile(path)
    except zipfile.BadZipFile:
        raise damaged(path, f"it is not a zip, and every {kind} is one")


def _part(z, member, path):
    """One XML part of the zip, parsed: a part that does not parse is a damaged file."""
    try:
        return ET.fromstring(z.read(member))
    except KeyError:
        raise damaged(path, f"it has no {member} inside it")
    except (zipfile.BadZipFile, zipfile.LargeZipFile, EOFError, OSError, zlib.error) as e:
        # zlib.error is what a compressed stream broken in the middle raises, and it is no
        # BadZipFile: the zip's directory can be whole while the text inside it is not (#340)
        raise damaged(path, f"its {member} cannot be unpacked: {e}")
    except ET.ParseError as e:
        raise damaged(path, f"its {member} is not well-formed XML: {e}")


# ── .docx ────────────────────────────────────────────────────────────────────
# THE WORDS OF A WORD DOCUMENT ARE IN <w:t> RUNS that split mid-word wherever the editor
# changed a property, so a paragraph is every run inside it joined. The properties, the
# text a tracked change deleted or moved away (the view is "changes accepted"), the field
# codes and the fallback copy of a text box carry no words the reader sees, and are skipped
# whole.
W_SKIP = frozenset(("pPr", "rPr", "tblPr", "tblPrEx", "tblGrid", "trPr", "tcPr", "sectPr",
                    "delText", "instrText", "Fallback", "del", "moveFrom"))

# BUT A PARAGRAPH IS NOT ALL THE DOCUMENT SAYS. The number of a list item lives in
# numbering.xml (and in styles.xml, for a numbered heading) and the paragraph only points at
# it; a footnote, an endnote, a comment, a header and a footer are parts of their own, which
# the body points at with a mark that has no text; and a symbol is a font and a code. Read
# without them, "the action 2" has no action 2, the check mark is a blank, and the note that
# says the figure leaves out Argentina is gone, with nothing to say it was ever there.
#
# The symbol fonts' codes (w:sym writes 0xF000 + the font's own code) that draw a check mark
# or a box, read off the font itself: Wingdings F0FE is a CHECKED box and F0FD a crossed one.
# Another symbol font has another map, so what is not here prints as "[symbol]".
WINGDINGS = {0xF0FC: "✓", 0xF0FB: "✗", 0xF0FE: "☑", 0xF0FD: "☒", 0xF0A8: "☐", 0xF06F: "☐"}
# A table's grid cannot be wider than this (Word's own limit): a gridSpan past it is garbage.
MAX_GRID = 63
ROMAN = ((1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"), (50, "L"),
         (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I"))
NOTE_LABELS = {"footnote": "note", "endnote": "endnote"}


def _w_attr(el, name):
    """An attribute of a WordprocessingML element by its name, whatever its prefix."""
    return next((v for k, v in el.attrib.items() if _local(k) == name), None)


def _w_val(el, name):
    """The w:val of the child of `el` named `name`, or None when there is no such child."""
    child = _child(el, name)
    return _w_attr(child, "val") if child is not None else None


def _int(text, default, base=10):
    try:
        return int(text, base)
    except (TypeError, ValueError):
        return default


def _w_numpr(props):
    """The (ilvl, numId) a paragraph's or a style's properties carry, None for each it does not."""
    numpr = _child(props, "numPr") if props is not None else None
    if numpr is None:
        return None, None
    return _w_val(numpr, "ilvl"), _w_val(numpr, "numId")


def _numeral(n, kind):
    """The number n as a level's format writes it: 3, c, III, 03 (Word doubles a letter past z: aa, bb)."""
    if n < 1:
        return str(n)
    if kind in ("lowerLetter", "upperLetter"):
        letters = chr(97 + (n - 1) % 26) * ((n - 1) // 26 + 1)
        return letters.upper() if kind == "upperLetter" else letters
    if kind in ("lowerRoman", "upperRoman"):
        roman = ""
        for value, glyph in ROMAN:
            while n >= value:
                roman, n = roman + glyph, n - value
        return roman.lower() if kind == "lowerRoman" else roman
    if kind == "decimalZero":
        return str(n).zfill(2)
    return "" if kind == "none" else str(n)


class _Level(NamedTuple):
    start: int
    kind: str    # the numFmt: decimal, lowerLetter, upperRoman, bullet...
    text: str    # the lvlText: "%1.", "%1.%2", "(%3)"


class _Numbering:
    """The number each list paragraph shows: numbering.xml, and the numbering the styles carry."""

    def __init__(self, numbering, styles):
        self.levels = {}       # abstractNumId -> {ilvl: _Level}
        self.nums = {}         # numId -> (abstractNumId, {ilvl: startOverride})
        self.styles = {}       # styleId -> (basedOn, ilvl, numId)
        self.counts = {}       # abstractNumId -> {ilvl: the number the last item of that level showed}
        self.restarted = set()  # (numId, ilvl) whose startOverride has been used
        for el in numbering if numbering is not None else ():
            tag = _local(el.tag)
            if tag == "abstractNum":
                self.levels[_w_attr(el, "abstractNumId")] = {
                    _int(_w_attr(lvl, "ilvl"), 0): _Level(
                        _int(_w_val(lvl, "start"), 1), _w_val(lvl, "numFmt") or "decimal",
                        _w_val(lvl, "lvlText") or "")
                    for lvl in el if _local(lvl.tag) == "lvl"}
            elif tag == "num":
                starts = {_int(_w_attr(over, "ilvl"), 0): _int(_w_val(over, "startOverride"), 1)
                          for over in el if _local(over.tag) == "lvlOverride"
                          and _w_val(over, "startOverride") is not None}
                self.nums[_w_attr(el, "numId")] = (_w_val(el, "abstractNumId"), starts)
        for style in styles if styles is not None else ():
            if _local(style.tag) == "style":
                ilvl, num = _w_numpr(_child(style, "pPr"))
                self.styles[_w_attr(style, "styleId")] = (_w_val(style, "basedOn"), ilvl, num)

    def _of_style(self, style):
        """The (ilvl, numId) a paragraph style gives: its own, else the one of the style it is based on."""
        ilvl = num = None
        seen = set()
        while style in self.styles and style not in seen:
            seen.add(style)
            style, own_ilvl, own_num = self.styles[style]
            ilvl = own_ilvl if ilvl is None else ilvl
            num = own_num if num is None else num
        return ilvl, num

    def prefix(self, paragraph):
        """The number a list paragraph shows, with the space after it; "" when it is not a list item."""
        props = _child(paragraph, "pPr")
        if props is None:
            return ""
        ilvl, num = _w_numpr(props)
        style_ilvl, style_num = self._of_style(_w_val(props, "pStyle"))
        ilvl = style_ilvl if ilvl is None else ilvl
        num = style_num if num is None else num
        abstract, starts = self.nums.get(num, (None, {}))
        levels = self.levels.get(abstract, {})
        at = _int(ilvl, 0)
        if at not in levels:
            return ""
        counts = self.counts.setdefault(abstract, {})
        if at in starts and (num, at) not in self.restarted:
            self.restarted.add((num, at))
            counts[at] = starts[at]
        else:
            counts[at] = counts[at] + 1 if at in counts else levels[at].start
        # A deeper level starts again after an item of a shallower one.
        for deeper in [k for k in counts if k > at]:
            del counts[deeper]
        level = levels[at]
        if level.kind == "bullet":
            return "- "

        def shown(mark):
            """The number of the level that "%2" names, as that level writes it."""
            n = int(mark.group(1)) - 1
            other = levels.get(n, level)
            return _numeral(counts.get(n, other.start), other.kind)

        text = re.sub(r"%([1-9])", shown, level.text)
        return text + " " if text else ""


class _Docx:
    """What the marks in a paragraph point to: its numbering, its notes and its comments."""

    def __init__(self, numbering, comment_ids):
        self.numbering = numbering
        self.comment_numbers = {ident: n for n, ident in enumerate(comment_ids, start=1)}
        self.noted = {"footnote": [], "endnote": []}    # ids, in the order the text refers to them

    def note_mark(self, kind, ident):
        """The mark that stands where the text refers to a note: the notes are numbered in the order of the references."""
        ids = self.noted[kind]
        if ident not in ids:
            ids.append(ident)
        return f"[{NOTE_LABELS[kind]} {ids.index(ident) + 1}]"


def _w_symbol(sym):
    """What a w:sym draws: the check mark or box of a symbol font, or the character a text font writes."""
    code = _int(_w_attr(sym, "char"), None, 16)
    if code is None:
        return "[symbol]"
    if (_w_attr(sym, "font") or "").lower() == "wingdings" and code in WINGDINGS:
        return WINGDINGS[code]
    # A text font writes the code point itself; a symbol font writes its own code in the
    # private-use area, which means nothing outside that font.
    if not 0xE000 <= code <= 0xF8FF and code <= 0x10FFFF and chr(code).isprintable():
        return chr(code)
    return "[symbol]"


def _w_words(el, out, doc, boxes):
    for child in el:
        tag = _local(child.tag)
        if tag in W_SKIP:
            continue
        if tag == "t":
            out.append(child.text or "")
        elif tag in ("tab", "br", "cr"):
            out.append(" ")
        elif tag == "noBreakHyphen":
            out.append("-")
        elif tag == "sym":
            out.append(_w_symbol(child))
        elif tag in ("footnoteReference", "endnoteReference"):
            out.append(doc.note_mark(tag[:-len("Reference")], _w_attr(child, "id")))
        elif tag == "commentReference":
            n = doc.comment_numbers.get(_w_attr(child, "id"))
            if n:
                out.append(f"[comment {n}]")
        elif tag == "txbxContent":
            # A TEXT BOX IS BLOCKS OF ITS OWN, anchored in the middle of a paragraph: joined to
            # the paragraph it reads "the goal.Goal 2027: 95%", so it goes on lines after it.
            _w_blocks(child, boxes, doc)
        else:
            _w_words(child, out, doc, boxes)


def _w_span(cell):
    """How many columns of the grid a cell covers: its w:gridSpan, 1 when it has none."""
    props = _child(cell, "tcPr")
    span = _w_val(props, "gridSpan") if props is not None else None
    return min(max(_int(span, 1), 1), MAX_GRID)


def _w_table(table, out, doc, depth):
    """A table as a line a row, the cells joined by " | ". A merged cell is followed by an empty cell
    for each column it covers, so the cells of a row are its columns; a table inside a cell comes as
    rows of its own right after the row it is in, marked with one ">" for each level it is down."""
    mark = ">" * depth + " " if depth else ""
    for row in table:
        if _local(row.tag) != "tr":
            continue
        cells, below = [], []
        for cell in row:
            if _local(cell.tag) != "tc":
                continue
            inside = []
            _w_blocks(cell, inside, doc, below, depth + 1)
            cells.append(_said(" ".join(inside)))
            cells.extend([""] * (_w_span(cell) - 1))
        out.append(mark + " | ".join(cells))
        out.extend(below)


def _w_blocks(el, lines, doc, side=None, depth=0):
    for child in el:
        tag = _local(child.tag)
        if tag in W_SKIP:
            continue
        if tag == "p":
            number = doc.numbering.prefix(child)
            words, boxes = [], []
            _w_words(child, words, doc, boxes)
            said = _said("".join(words))
            lines.append(number + said if said else "")
            lines.extend(boxes)
        elif tag == "tbl":
            _w_table(child, lines if side is None else side, doc, depth)
        else:
            _w_blocks(child, lines, doc, side, depth)


def _w_text(el, doc):
    """The text of a note or a comment on one line."""
    lines = []
    _w_blocks(el, lines, doc)
    return _said(" ".join(lines))


def _rels_of(z, names, path, part):
    """The relationships of one part: Id -> (kind, member), the kind being the last word of the type."""
    folder, name = part.rsplit("/", 1)
    rels = f"{folder}/_rels/{name}.rels"
    if rels not in names:
        return {}
    found = {}
    for rel in _part(z, rels, path).iter():
        if _local(rel.tag) == "Relationship" and rel.get("Id") and rel.get("Target") \
                and rel.get("TargetMode") != "External":
            found[rel.get("Id")] = (rel.get("Type", "").rsplit("/", 1)[-1], _member(rel.get("Target"), folder))
    return found


def _docx(path, warn):
    with _open_zip(path, ".docx") as z:
        names = set(z.namelist())
        root = _part(z, "word/document.xml", path)
        body = next((el for el in root if _local(el.tag) == "body"), None)
        if body is None:
            raise damaged(path, "its word/document.xml has no body")
        rels = _rels_of(z, names, path, "word/document.xml")

        def load(kind):
            member = next((m for k, m in rels.values() if k == kind), None)
            return _part(z, member, path) if member else None

        notes = {"footnote": load("footnotes"), "endnote": load("endnotes")}
        comments = load("comments")
        comment_list = [c for c in comments if _local(c.tag) == "comment"] if comments is not None else []
        doc = _Docx(_Numbering(load("numbering"), load("styles")), [_w_attr(c, "id") for c in comment_list])
        lines = []
        _w_blocks(body, lines, doc)

        # What Word keeps outside the body comes after it, each line labelled: a header and a
        # footer once however many sections repeat them, then the notes in the order the text
        # refers to them, then the comments, which are annotations and not the author's words.
        tail = []
        for label in ("header", "footer"):
            seen, members = set(), []
            for sect in root.iter():
                if _local(sect.tag) != "sectPr":
                    continue
                for ref in sect:
                    kind, member = rels.get(_w_attr(ref, "id"), (None, None))
                    if kind == label and member not in members:
                        members.append(member)
            for member in members:
                said = []
                _w_blocks(_part(z, member, path), said, doc)
                said = tuple(line for line in said if line)
                if said and said not in seen:
                    seen.add(said)
                    tail.extend(f"[{label}] {line}" for line in said)
        for kind, part in notes.items():
            found = {_w_attr(n, "id"): n for n in part if _local(n.tag) == kind} if part is not None else {}
            for n, ident in enumerate(doc.noted[kind], start=1):
                if ident in found:
                    said = _w_text(found[ident], doc)
                    if said:
                        tail.append(f"[{NOTE_LABELS[kind]} {n}] {said}")
        extended = load("commentsExtended")
        threads = {}    # a comment's paragraph id -> (it is resolved, the paragraph id of the comment it answers)
        for ex in extended if extended is not None else ():
            if _local(ex.tag) == "commentEx":
                threads[_w_attr(ex, "paraId")] = ((_w_attr(ex, "done") or "").lower() in ("1", "true"),
                                                  _w_attr(ex, "paraIdParent"))

        def closed(paragraph_id):
            """Whether the comment is resolved, or is an answer in a thread that is."""
            resolved, parent = threads.get(paragraph_id, (False, None))
            return resolved or threads.get(parent, (False, None))[0]

        for n, comment in enumerate(comment_list, start=1):
            said = _w_text(comment, doc)
            if not said:
                continue
            marks = [f"comment {n}"]
            if _w_attr(comment, "author"):
                marks.append(_w_attr(comment, "author"))
            ids = [_w_attr(p, "paraId") for p in comment.iter() if _local(p.tag) == "p"]
            if any(closed(i) for i in ids):
                marks.append("resolved")
            tail.append(f"[{', '.join(marks)}] {said}")
        if tail:
            lines.append("")
            lines.extend(tail)
    return _tidy("\n".join(lines))


# ── .xlsx ────────────────────────────────────────────────────────────────────
# A CELL HOLDS AN INDEX, A NUMBER OR A FORMULA, never the text a person sees. Text lives
# once in the shared string table and the cell points into it; a date, a duration, a
# percentage or an amount of money is a bare number that only its number format says what
# it is; a formula's value is the one the program cached when it saved. Read without those
# three, a sheet comes back as a grid of small integers that look exactly like data, and
# 05:32 as 00:05, 12.5% as 0.125, "1.235" under "R$ mil" as 1234567.

# The built-in number formats a file may use without writing their code (ECMA-376, 18.8.30):
# the ones that show a percentage, a date or a time.
BUILTIN_FORMATS = {
    9: "0%", 10: "0.00%",
    14: "mm-dd-yy", 15: "d-mmm-yy", 16: "d-mmm", 17: "mmm-yy",
    18: "h:mm AM/PM", 19: "h:mm:ss AM/PM", 20: "h:mm", 21: "h:mm:ss", 22: "m/d/yy h:mm",
    45: "mm:ss", 46: "[h]:mm:ss", 47: "mm:ss.0",
}
# One piece of a format code, in the order it is read: quoted text, an escaped character, a
# bracket (a colour, a condition, a locale, a currency or an elapsed-time unit), a padding
# or fill pair (_x, *x), or a plain character.
FORMAT_TOKEN = re.compile(
    r'(?P<quoted>"[^"]*")|(?P<escaped>\\.)|(?P<bracket>\[[^\]]*\])|(?P<skip>[_*].)|(?P<char>.)',
    re.S,
)
ELAPSED_UNIT = re.compile(r"(h+|m+|s+)", re.I)
# A comma that follows the last digit placeholder scales by a thousand each; a comma between
# placeholders ("#,##0") is only the thousands separator and scales nothing.
SCALING_COMMAS = re.compile(r"[0#?](,+)(?![0#?,])")
CELL_COLUMN = re.compile(r"^([A-Z]+)")
# What a number is printed with: the 15 significant digits a spreadsheet keeps, and no more.
DIGITS = decimal.Context(prec=15)


class Shown(NamedTuple):
    """What a number format makes of the number in a cell: how the cell prints it."""
    kind: str                # "date" (a date and/or a time of day), "duration" or "number"
    seconds: bool = False    # the format shows seconds
    unit: str = ""           # duration: the elapsed unit the format counts in, "h", "mm", "s"...
    minutes: bool = False    # duration in hours: the format shows the minutes after them
    percent: bool = False    # number: the format multiplies by 100 and shows a %
    scale: int = 0           # number: how many scaling commas, each a division by 1000
    symbol: str = ""         # number: the currency the format writes
    suffix: str = ""         # number: the literal text written after the digits ("k", " mi"), kept only with a scale


def _shown(code):
    """What the first section of a format code makes of a number, or None when nothing."""
    core, symbol, unit, suffix, gap = [], "", "", "", ""
    for token in FORMAT_TOKEN.finditer(code):
        kind, text = token.lastgroup, token.group()
        if kind == "char" and text == ";":
            break
        if kind == "char":
            if unicodedata.category(text) == "Sc":
                symbol = symbol or text
            else:
                core.append(text)
                gap = gap + text if text == " " and any(c in "0#?" for c in core) else ""
        elif kind == "quoted" and any(unicodedata.category(c) == "Sc" for c in text):
            symbol = symbol or text[1:-1].strip()
        elif kind == "escaped" and unicodedata.category(text[1]) == "Sc":
            symbol = symbol or text[1]
        elif kind in ("quoted", "escaped") and any(c in "0#?" for c in core):
            # Text written after the digits ("k", " mi", \M): with a scaling comma it is the unit
            # that says what the divided number counts, so it travels with the number.
            suffix += gap + (text[1:-1] if kind == "quoted" else text[1])
            gap = ""
        elif kind == "bracket":
            inner = text[1:-1]
            if inner.startswith("$"):
                # [$R$-416]: the currency, a hyphen, the locale. [$-409] is a locale alone.
                symbol = symbol or inner[1:].split("-")[0]
            elif ELAPSED_UNIT.fullmatch(inner):
                # The first elapsed unit counts the whole time; the letters after it are parts.
                core.append(inner.lower() if unit else "\0")
                unit = unit or inner.lower()
    code = "".join(core)
    if unit:
        tail = code.split("\0", 1)[1].lower()
        return Shown("duration", seconds="s" in tail, unit=unit, minutes="m" in tail)
    if re.search(r"[dmyhs]", code, re.I):
        return Shown("date", seconds="s" in code.lower())
    scaling = SCALING_COMMAS.search(code)
    percent = "%" in code
    scale = len(scaling.group(1)) if scaling else 0
    if percent or scale or symbol:
        return Shown("number", percent=percent, scale=scale, symbol=symbol, suffix=suffix if scale else "")
    return None


def _styles(z, names, path):
    """What each cell style makes of a number, by style index; a style that changes nothing is left out."""
    if "xl/styles.xml" not in names:
        return {}
    styles = _part(z, "xl/styles.xml", path)
    custom = {}
    for fmt in styles.iter():
        if _local(fmt.tag) == "numFmt" and (fmt.get("numFmtId") or "").isdigit():
            custom[int(fmt.get("numFmtId"))] = fmt.get("formatCode") or ""
    found = {}
    for group in styles:
        if _local(group.tag) != "cellXfs":
            continue
        for n, xf in enumerate(x for x in group if _local(x.tag) == "xf"):
            fmt = int(xf.get("numFmtId") or 0)
            shown = _shown(custom.get(fmt) or BUILTIN_FORMATS.get(fmt, ""))
            if shown:
                found[n] = shown
    return found


def _as_date(serial, epoch, seconds):
    """A spreadsheet's day count as the date it shows, with the time only when it has one."""
    # Whole seconds: a day count is a float, and 08:30 can be saved as 08:29:59.999999.
    moment = epoch + timedelta(seconds=round(serial * 86400))
    clock = "%H:%M:%S" if seconds else "%H:%M"
    if serial < 1:
        return moment.strftime(clock)
    if moment.hour or moment.minute or moment.second:
        return moment.strftime(f"%Y-%m-%d {clock}")
    return moment.strftime("%Y-%m-%d")


def _as_duration(serial, shown):
    """An elapsed time as its [h], [m] or [s] format counts it: 37:30 is 37 hours and 30 minutes."""
    total = round(serial * 86400)
    sign, total = ("-", -total) if total < 0 else ("", total)
    if shown.unit[0] == "h":
        parts = [total // 3600]
        if shown.minutes or shown.seconds:
            parts.append(total % 3600 // 60)
        if shown.seconds:
            parts.append(total % 60)
    elif shown.unit[0] == "m":
        parts = [total // 60] + ([total % 60] if shown.seconds else [])
    else:
        parts = [total]
    return sign + ":".join(str(p).zfill(len(shown.unit) if i == 0 else 2) for i, p in enumerate(parts))


def _digits(said, shift=0):
    """A number as the digits a person reads: 15 significant at most, no exponent, no 99.90000000000001."""
    try:
        number = DIGITS.plus(decimal.Decimal(said).scaleb(shift))
    except decimal.InvalidOperation:
        return said
    if not number.is_finite():
        return said
    text = format(number, "f")
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return "0" if text == "-0" else text


def _as_number(said, shown):
    """A number as its format shows it: the percentage with its %, the scaled one scaled, the amount with its currency."""
    if shown is None:
        return _digits(said)
    digits = _digits(said, (2 if shown.percent else 0) - 3 * shown.scale)
    sign, digits = ("-", digits[1:]) if digits.startswith("-") else ("", digits)
    digits += shown.suffix
    if shown.percent:
        digits += "%"
    if shown.symbol:
        digits = shown.symbol + ("" if len(shown.symbol) == 1 else " ") + digits
    return sign + digits


def _column(ref):
    found = CELL_COLUMN.match(ref or "")
    if not found:
        return None
    n = 0
    for letter in found.group(1):
        n = n * 26 + ord(letter) - 64
    return n


class _Workbook:
    """What a cell needs of the workbook around it, and the formulas the file cannot vouch for."""

    def __init__(self, shared, styles, epoch, recalculates):
        self.shared = shared
        self.styles = styles
        self.epoch = epoch
        self.recalculates = recalculates
        self.unsure = []    # "Sheet!A1" of every formula cell printed as the formula


def _cell_value(cell, book, sheet, path):
    kind = cell.get("t") or "n"
    value = _child(cell, "v")
    said = value.text if value is not None and value.text is not None else None
    if kind == "inlineStr":
        inline = _child(cell, "is")
        return "".join(t.text or "" for t in inline.iter() if _local(t.tag) == "t") if inline is not None else ""
    formula = _child(cell, "f")
    # THE FILE DOES NOT VOUCH FOR THE RESULT OF A FORMULA when it saved none, or when it asks
    # to be recalculated on load: XlsxWriter writes a 0 in every formula and says so, and
    # that 0 is not the margin. The formula is all the file knows, and it is printed as is.
    if formula is not None and (said is None or book.recalculates):
        book.unsure.append(f"{sheet}!{cell.get('r') or '?'}")
        return f"={formula.text}" if formula.text else "=(shared formula)"
    if said is None:
        return ""
    if kind == "s":
        try:
            return book.shared[int(said)]
        except (ValueError, IndexError):
            raise damaged(path, f"a cell of the sheet «{sheet}» points at shared string "
                                f"{said}, and the table has {len(book.shared)}")
    if kind == "b":
        return "TRUE" if said.strip() == "1" else "FALSE"
    if kind != "n":
        return said
    shown = book.styles.get(int(cell.get("s") or 0))
    try:
        if shown and shown.kind == "date":
            return _as_date(float(said), book.epoch, shown.seconds)
        if shown and shown.kind == "duration":
            return _as_duration(float(said), shown)
    except (ValueError, OverflowError):
        return said
    return _as_number(said, shown)


def _sheet_rows(root, book, sheet, path):
    grid = []
    for row in root.iter():
        if _local(row.tag) != "row":
            continue
        cells, at = {}, 0
        for cell in row:
            if _local(cell.tag) != "c":
                continue
            at = _column(cell.get("r")) or at + 1
            said = _said(_cell_value(cell, book, sheet, path))
            if said:
                cells[at] = said
        if cells:
            grid.append(cells)
    if not grid:
        return []
    # A table that starts in column C reads the same as one that starts in column A.
    first = min(min(cells) for cells in grid)
    return [" | ".join(cells.get(c, "") for c in range(first, max(cells) + 1)) for cells in grid]


def _member(target, folder="xl"):
    """Where a relationship's target is inside the zip: absolute, or relative to the part's folder."""
    if target.startswith("/"):
        return target.lstrip("/")
    return os.path.normpath(os.path.join(folder, target)).replace(os.sep, "/")


def _xlsx(path, warn):
    with _open_zip(path, ".xlsx") as z:
        names = set(z.namelist())
        book = _part(z, "xl/workbook.xml", path)
        rels = {}
        for rel in _part(z, "xl/_rels/workbook.xml.rels", path).iter():
            if _local(rel.tag) == "Relationship" and rel.get("Id") and rel.get("Target"):
                rels[rel.get("Id")] = _member(rel.get("Target"))
        shared = []
        if "xl/sharedStrings.xml" in names:
            for item in _part(z, "xl/sharedStrings.xml", path):
                if _local(item.tag) != "si":
                    continue
                # The phonetic guide of East Asian text is a reading aid, not the text.
                words = []
                for part in item:
                    if _local(part.tag) == "t":
                        words.append(part.text or "")
                    elif _local(part.tag) == "r":
                        words.extend(t.text or "" for t in part if _local(t.tag) == "t")
                shared.append("".join(words))
        props = next((el for el in book.iter() if _local(el.tag) == "workbookPr"), None)
        in_1904 = props is not None and (props.get("date1904") or "").lower() in ("1", "true")
        calc = next((el for el in book.iter() if _local(el.tag) == "calcPr"), None)
        recalculates = calc is not None and (calc.get("fullCalcOnLoad") or "").lower() in ("1", "true")
        workbook = _Workbook(shared, _styles(z, names, path),
                             datetime(1904, 1, 1) if in_1904 else datetime(1899, 12, 30), recalculates)

        out = []
        for sheet in book.iter():
            if _local(sheet.tag) != "sheet":
                continue
            title = sheet.get("name") or ""
            rid = next((v for k, v in sheet.attrib.items() if k.endswith("}id")), "")
            member = rels.get(rid)
            if member not in names:
                raise damaged(path, f"its sheet «{title}» is declared in the workbook and "
                                    "missing from the file")
            rows = _sheet_rows(_part(z, member, path), workbook, title, path)
            # A HIDDEN SHEET IS PRINTED, because "Parâmetros" may carry the very parameters the
            # figures rest on, and MARKED, because "Total (versão descartada)" is not a total.
            heading = f"## {title}" + (" [hidden sheet]" if sheet.get("state") in ("hidden", "veryHidden") else "")
            out.append("\n\n".join([heading, "\n".join(rows)]) if rows else heading)
    if workbook.unsure:
        n = len(workbook.unsure)
        warn(f"{os.path.basename(path)}: {n} {'cell holds' if n == 1 else 'cells hold'} a formula whose "
             f"result the file does not carry (the first is {workbook.unsure[0]}), so "
             f"{'it prints' if n == 1 else 'they print'} as the formula and not as a number: open the "
             "file in Excel or LibreOffice, save it again and read the copy, or ask for the figures as values")
    return _tidy("\n\n".join(out))


# ── .pptx ────────────────────────────────────────────────────────────────────
# A DECK IS A ZIP OF XML, as a .docx is, and a slide is printed under its own mark,
# "[slide 2 of 6]", as a page of a pdf is: the number the audience counts, in the order the
# deck shows them (the list in ppt/presentation.xml, not the order of the files). The words
# are the <a:t> runs of the shapes in the order they are drawn, a group's shapes and a
# table's cells (a row is its cells joined by " | ") included; the slide number and the date
# are placeholders that hold a field and not words, and are left out. A hidden slide is
# printed and marked, as a hidden sheet is. The speaker notes come after the slide, a line
# each, as "[notes] ...". A chart or a diagram (SmartArt) draws its words in a part this does
# not read, so the slide that holds one is named on stderr, and a slide with no words at all
# is named in its place, so a slide that is a picture is never silently missing.
P_FIELD_PLACEHOLDERS = frozenset(("sldNum", "dt"))
PPT_DRAWN = {"chart": "a chart", "diagram": "a diagram (SmartArt)"}
# The charts Office 2016 added (waterfall, funnel, treemap, histogram, sunburst, box and whisker)
# are drawn from another part, under the uri ".../2014/chartex": for the slide they are a chart.
PPT_ALIAS = {"chartex": "chart"}


def _a_words(el):
    """The words of one <a:p> or <a:txBody>: its runs joined, a line break as a space."""
    out = []
    for run in el.iter():
        tag = _local(run.tag)
        if tag == "t":
            out.append(run.text or "")
        elif tag == "br":
            out.append(" ")
    return _said("".join(out))


def _a_paragraphs(body):
    return [words for p in body if _local(p.tag) == "p" for words in [_a_words(p)] if words]


def _a_cell(cell):
    body = _child(cell, "txBody")
    return " ".join(_a_paragraphs(body)) if body is not None else ""


def _p_placeholder(shape):
    """The kind of placeholder a shape is ("sldNum", "body"...), or "" when it is not one."""
    ph = next((el for el in shape.iter() if _local(el.tag) == "ph"), None)
    return (ph.get("type") or "obj") if ph is not None else ""


def _p_shapes(tree, lines, drawn):
    """The text of a shape tree in the order it is drawn; drawn collects the charts and diagrams."""
    for el in tree:
        tag = _local(el.tag)
        if tag == "sp":
            if _p_placeholder(el) in P_FIELD_PLACEHOLDERS:
                continue
            body = _child(el, "txBody")
            if body is not None:
                lines.extend(_a_paragraphs(body))
        elif tag == "grpSp":
            _p_shapes(el, lines, drawn)
        elif tag == "AlternateContent":
            # A choice and its fallback are one shape drawn twice: the choice is the one read
            kept = next((c for c in el if _local(c.tag) == "Choice"), None)
            _p_shapes(kept if kept is not None else el, lines, drawn)
        elif tag == "graphicFrame":
            for data in el.iter():
                if _local(data.tag) != "graphicData":
                    continue
                kind = (data.get("uri") or "").rsplit("/", 1)[-1]
                kind = PPT_ALIAS.get(kind, kind)
                if kind == "table":
                    for row in data.iter():
                        if _local(row.tag) == "tr":
                            cells = [_a_cell(c) for c in row if _local(c.tag) == "tc"]
                            if any(cells):
                                lines.append(" | ".join(cells))
                elif kind in PPT_DRAWN:
                    drawn.setdefault(kind, True)


def _pptx(path, warn):
    with _open_zip(path, ".pptx") as z:
        names = set(z.namelist())
        deck = _part(z, "ppt/presentation.xml", path)
        rels = _rels_of(z, names, path, "ppt/presentation.xml")
        order = [next((v for k, v in el.attrib.items() if k.endswith("}id")), "")
                 for el in deck.iter() if _local(el.tag) == "sldId"]
        if not order:
            raise damaged(path, "its ppt/presentation.xml lists no slide")
        total = len(order)
        out, where = [], {}
        for n, rid in enumerate(order, start=1):
            member = rels.get(rid, ("", ""))[1]
            if member not in names:
                raise damaged(path, f"slide {n} is listed in the deck and missing from the file")
            slide = _part(z, member, path)
            tree = next((el for el in slide.iter() if _local(el.tag) == "spTree"), None)
            lines, drawn = [], {}
            if tree is not None:
                _p_shapes(tree, lines, drawn)
            for kind in drawn:
                where.setdefault(kind, []).append(n)
            notes = []
            link = next((m for k, m in _rels_of(z, names, path, member).values() if k == "notesSlide"), None)
            if link in names:
                for shape in _part(z, link, path).iter():
                    body = _child(shape, "txBody") if _local(shape.tag) == "sp" else None
                    if body is not None and _p_placeholder(shape) == "body":
                        notes.extend(f"[notes] {words}" for words in _a_paragraphs(body))
            label = f"slide {n} of {total}" + (", hidden" if slide.get("show") in ("0", "false") else "")
            if lines:
                out.append("\n".join([f"[{label}]", *lines, *notes]))
            else:
                out.append("\n".join([f"[{label} has no text: it is blank or only pictures, and this "
                                      "reader does not read images]", *notes]))
    name = os.path.basename(path)
    for kind, slides in where.items():
        many = len(slides) > 1
        warn(f"{name}: slide{'s' if many else ''} {', '.join(map(str, slides))} "
             f"{'hold' if many else 'holds'} {PPT_DRAWN[kind]}, and the words and numbers drawn in "
             f"{'them' if many else 'it'} are not read here: ask for them as a table or as text, or "
             "read them in the original, before they go in a slide")
    return _tidy("\n\n".join(out))


# ── .pdf ─────────────────────────────────────────────────────────────────────
# A PAGE IS PRINTED UNDER ITS OWN MARK, "[page 2 of 3]", so the session can say where a
# sentence came from; the mark of a page that carries no text, or whose text is a stamp on
# a picture, says that instead. A TABLE is read from where its cells sit on the page: the
# plain reading hands back one cell a line and loses the empty ones, so the 70 of the
# "Real" column reads as the "Meta" one.
PICTURE_COVER = 0.4      # a picture over this share of the page is the page's content...
PICTURE_TEXT = 300       # ...unless the page carries more text than this (a photo behind a slide)
CELL = re.compile(r"\S+(?: {1,2}\S+)*")     # words up to two spaces apart are one cell
CELL_WIDE = 24           # a cell longer than this (the median one) is prose, and prose in columns is not a table
TABLE_ON_COLUMNS = 0.75  # the share of cells that must sit on a column edge the rows share
TABLE_MOST_COLUMNS = 12  # cells to a row, on average, past which the rows are words and not cells


def _resolved(value):
    return value.get_object() if hasattr(value, "get_object") else value


def _is_picture(xobject, form_depth=2):
    """Whether this drawing resource is a picture, or a form that holds one."""
    if xobject.get("/Subtype") == "/Image":
        return True
    inside = _resolved((_resolved(xobject.get("/Resources")) or {}).get("/XObject")) if form_depth else None
    return bool(inside) and any(_is_picture(_resolved(v), form_depth - 1) for v in inside.values())


def _aligned(edges):
    """The positions (one list of edges per row) that three or more rows, and half the rows at
    least, share give or take one character: the columns a table is drawn on."""
    need = max(3, (len(edges) + 1) // 2)
    seen = sorted(p for row in edges for p in set(row))
    shared, last = [], None
    for p in seen:
        if last is None or p > last + 1:
            if sum(any(abs(p - q) <= 1 for q in row) for row in edges) >= need:
                shared.append(p)
            last = p
    return shared


def _drawn_as_table(run, cells):
    """Whether these rows sit on columns: three shared left or right edges, and nearly every
    cell on one of them (prose with wide gaps and a figure's labels land where they land)."""
    left = _aligned([[c[0] for c in cells[i]] for i in run])
    right = _aligned([[c[1] for c in cells[i]] for i in run])
    if max(len(left), len(right)) < 3:
        return False
    found = [c for i in run for c in cells[i]]
    on = sum(any(abs(c[0] - a) <= 1 for a in left) or any(abs(c[1] - a) <= 1 for a in right) for c in found)
    wide = sorted(len(c[2]) for c in found)
    return (on >= len(found) * TABLE_ON_COLUMNS and len(found) <= len(run) * TABLE_MOST_COLUMNS
            and wide[len(wide) // 2] <= CELL_WIDE)


def _table_page(layout):
    """(the tables, the page's lines), or None when the page has no table. A table is its rows,
    each the list of its cells (an empty cell is nothing between two bars, as in an .xlsx);
    the lines are the page's layout reading with each table's rows as cells joined by " | ".

    A table is a run of three or more rows, each with two or more cells (words three spaces or
    more apart; two columns of prose are two cells on every line) and half of them with three
    or more, drawn on columns (`_drawn_as_table`). A cell goes to the column of the widest
    row whose left edge, right edge or middle it lines up with, else to the last column that
    starts before it."""
    rows = [line.rstrip() for line in layout.split("\n")]
    cells = [[(m.start(), m.end(), _said(m.group())) for m in CELL.finditer(line)] for line in rows]
    runs, run = [], []
    for i, found in enumerate(cells):
        ahead = next((c for c in cells[i + 1:] if c), [])
        if len(found) >= 2 or (len(found) == 1 and run and len(ahead) >= 2):
            run.append(i)
        elif run:
            runs.append(run)
            run = []
    runs.append(run)
    tables = [r for r in runs if len(r) >= 3 and sum(len(cells[i]) >= 3 for i in r) * 2 >= len(r)
              and _drawn_as_table(r, cells)]
    if not tables:
        return None
    out, found = {}, []
    for r in tables:
        columns = max((cells[i] for i in r), key=len)
        found.append([])
        for i in r:
            row = [""] * len(columns)
            for start, end, said in cells[i]:
                col = next((j for j, (a, b, _) in enumerate(columns)
                            if abs(start - a) <= 1 or abs(end - b) <= 1
                            or abs(start + end - a - b) <= 2), None)
                if col is None:
                    col = max((j for j, (a, _, _) in enumerate(columns) if a <= start + 1), default=0)
                row[col] = f"{row[col]} {said}".strip()
            while row and not row[-1]:     # a row ends at its last cell, as an .xlsx row does
                row.pop()
            found[-1].append(row)
            out[i] = " | ".join(row)
    return found, [out[i] if i in out else _said(line) for i, line in enumerate(rows)]


def _with_tables(plain, tables):
    """The page's plain reading, which comes in the order the page was written (two columns of
    prose one after the other, where the layout reading sets each line of one beside a line of
    the other), with the lines of each table swapped for its rows. None when a table's words
    are not an unbroken run of those lines, say a cell on the same line as prose, and the layout
    reading has to stand."""
    items = plain.split("\n")
    for rows in tables:
        want = collections.Counter(w for row in rows for cell in row for w in cell.split())
        total = sum(want.values())
        for a, first in enumerate(items):
            if not isinstance(first, str) or not first.split():
                continue
            have, seen, end = collections.Counter(), 0, None
            for b in range(a, len(items)):
                words = items[b].split() if isinstance(items[b], str) else None
                if words is None:
                    break
                have.update(words)
                seen += len(words)
                if any(have[w] > want[w] for w in words):
                    break
                if seen == total:
                    end = b + 1
                    break
            if end:
                items[a:end] = [tuple(" | ".join(row) for row in rows)]
                break
        else:
            return None
    return _tidy("\n".join(line for item in items for line in ((item,) if isinstance(item, str) else item)))


def _pdf_page(page):
    """(text, share of the page a picture covers, whether the text holds a table)."""
    area = abs(float(page.mediabox.width) * float(page.mediabox.height)) or 1.0
    share = [0.0]
    try:
        xobjects = _resolved(_resolved(page["/Resources"])["/XObject"])
    except (KeyError, TypeError):
        xobjects = {}

    def drawn(operator, operands, cm, tm):
        # a picture is drawn as `q <width> 0 0 <height> <x> <y> cm /Name Do Q`: the cm is its size
        if operator == b"Do" and operands and operands[0] in xobjects:
            try:
                if _is_picture(_resolved(xobjects[operands[0]])):
                    share.append(abs(cm[0] * cm[3] - cm[1] * cm[2]) / area)
            except Exception:  # noqa: BLE001 -- what a picture covers is a note on the page, not the page
                pass

    plain = _tidy(page.extract_text(visitor_operand_before=drawn) or "")
    try:
        found = _table_page(page.extract_text(extraction_mode="layout") or "")
    except Exception:  # noqa: BLE001 -- the layout reading is a second opinion; the plain one stands
        found = None
    if not found:
        return plain, max(share), False
    tables, lines = found
    return _with_tables(plain, tables) or _tidy("\n".join(lines)), max(share), True


def _pdf(path, warn):
    try:
        from pypdf import PdfReader
    except ImportError:
        # -I (and -s, -S) keeps the user's own site-packages out of the path, and the machine's
        # pypdf is usually there: saying it is not on the machine would be false, and the
        # session would install a second copy (#340)
        isolated = sys.flags.isolated or sys.flags.no_user_site or sys.flags.no_site
        user_site = site.getusersitepackages() if isolated else ""
        if user_site and importlib.machinery.PathFinder.find_spec("pypdf", [user_site]):
            raise Absent(
                f"pypdf is installed in {user_site}, which this Python does not read because it "
                "runs isolated (-I, -s and -S keep the user's own packages out): run this again "
                "without the flag, as python3 scripts/extract.py <file>"
            )
        # the one way to read it is uv, which installs nothing; without uv the session reports
        # that it could not read the file, and installs nothing either
        if shutil.which("uv"):
            how = ("read it through uv, which installs nothing on the machine: "
                   "uv run --with pypdf python3 scripts/extract.py <file>" + (", without -I, -s or -S" if isolated else ""))
        else:
            how = ("uv is not on this machine either, so nothing here can read the PDF: install nothing, "
                   "and tell whoever asked for the file that its text could not be read")
        if isolated:
            raise Absent(
                f"pypdf cannot be imported by this Python ({sys.executable}), which runs isolated "
                f"(-I, -s and -S keep the user's own packages out): {how}"
            )
        raise Absent(
            f"pypdf cannot be imported by this Python ({sys.executable}), and a PDF's text is not "
            f"something the standard library can read: {how}"
        )
    # pypdf narrates the repairs it makes to a slightly broken file; the text is the answer.
    logging.getLogger("pypdf").setLevel(logging.ERROR)
    name = os.path.basename(path)
    try:
        reader = PdfReader(path)
        if reader.is_encrypted and not reader.decrypt(""):
            raise Refused(f"{name} is password-protected: ask for a copy without a password, "
                          "or for the passage you need")
        pages = [_pdf_page(page) for page in reader.pages]
    except (Refused, Absent):
        raise
    except Exception as e:  # noqa: BLE001 -- whatever pypdf raises, the file did not read
        if type(e).__name__ == "DependencyError":
            raise Absent(f"{name} is encrypted, and pypdf needs a library this machine does "
                         f"not have to open it: {e}")
        raise damaged(path, f"pypdf could not read it: {type(e).__name__}: {e}")
    if not any(text for text, _, _ in pages):
        raise Absent(
            f"{name} has no text layer: its {len(pages)} page(s) are images, and reading them "
            "needs an OCR this machine does not have. Copy the passage you need by hand, or "
            "ask for the document in a format that carries its own text"
        )
    total = len(pages)
    out, tables = [], []
    for n, (text, picture, table) in enumerate(pages, start=1):
        if not text:
            out.append(f"[page {n} of {total} has no text: it is an image, and this reader does not read images]")
        elif picture >= PICTURE_COVER and len(text) < PICTURE_TEXT:
            # A STAMP ON A SCAN is the only text of a page that is a picture: it is kept, and
            # the page says that what the picture shows is not here.
            out.append(f"[page {n} of {total} is mostly an image: only the text below is text, "
                       f"and this reader does not read images]\n{text}")
        else:
            out.append(f"[page {n} of {total}]\n{text}")
        if table:
            tables.append(n)
    if tables:
        many = len(tables) > 1
        warn(f"{name}: page{'s' if many else ''} {', '.join(map(str, tables))} "
             f"{'hold' if many else 'holds'} a table, so its cells are read by where they sit on the "
             "page and printed as rows with \" | \" between them, an empty cell as nothing between two "
             "bars: the position is a guess, so check each number from it against the original "
             "before it goes in a slide")
    return _tidy("\n\n".join(out))


# ── .vtt and .srt ────────────────────────────────────────────────────────────
# A CAPTION FILE IS BLOCKS SEPARATED BY BLANK LINES, and a cue is the block with a timecode
# line: what comes before that line is the cue's id (a number in .srt, anything in .vtt,
# a long hash in a meeting transcript), and what comes after is the words.
CAPTION_FURNITURE = re.compile(r"^(WEBVTT|NOTE|STYLE|REGION)\b")
CAPTION_VOICE = re.compile(r"<v(?:\.[^\s>]+)?\s+([^>]+)>")
CAPTION_TAG = re.compile(r"<[^>]*>")


def _decoded(path, warn):
    """A text file's characters: UTF-16 by its mark or by its alternating nulls, else UTF-8, and
    Windows-1252 for each byte that is not UTF-8 (all of the file when none of it is)."""
    with open(path, "rb") as fh:
        raw = fh.read()
    if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
        return raw.decode("utf-16", "replace")
    # UTF-16 WITHOUT A MARK is text whose every other byte is a null (the high byte of a
    # Latin letter); UTF-8 never has one, and neither has Windows-1252.
    half = len(raw) // 2
    if half and raw[1::2].count(0) > half * 0.3 and raw[0::2].count(0) < half * 0.05:
        return raw.decode("utf-16-le", "replace")
    if half and raw[0::2].count(0) > half * 0.3 and raw[1::2].count(0) < half * 0.05:
        return raw.decode("utf-16-be", "replace")
    text = raw[3:].decode("utf-8", "surrogateescape") if raw.startswith(b"\xef\xbb\xbf") else raw.decode("utf-8", "surrogateescape")
    stray = [ch for ch in text if "\udc80" <= ch <= "\udcff"]
    if not stray:
        return text
    if all(ch < "\x80" or ch in stray for ch in text):
        # not one UTF-8 letter anywhere: a Windows-1252 file, the way Windows writes one
        return raw.decode("cp1252", "replace")
    # A FILE THAT IS UTF-8 WITH A FEW WINDOWS-1252 BYTES in it (a line pasted from another
    # file): the bytes that are not UTF-8 are read as Windows-1252, so the rest keeps its
    # accents, and the lines are named, because what was pasted may be what is wrong.
    lines = [n for n, line in enumerate(text.split("\n"), start=1)
             if any("\udc80" <= ch <= "\udcff" for ch in line)]
    warn(f"{os.path.basename(path)}: line{'s' if len(lines) > 1 else ''} "
         f"{', '.join(map(str, lines[:5]))}{' and more' if len(lines) > 5 else ''} "
         f"{'are' if len(lines) > 1 else 'is'} not UTF-8 while the rest of the file is, so "
         f"{'they were' if len(lines) > 1 else 'it was'} read as Windows-1252: check "
         f"{'their' if len(lines) > 1 else 'its'} accents against the original")
    return "".join(bytes([ord(ch) - 0xDC00]).decode("cp1252", "replace") if ch in stray else ch
                   for ch in text)


def _captions(path, warn):
    blocks = re.split(r"\n[ \t]*\n", _decoded(path, warn).replace("\r\n", "\n").replace("\r", "\n"))
    lines, last, voice, cues = [], None, None, 0
    for block in blocks:
        rows = [row.strip() for row in block.strip().split("\n") if row.strip()]
        if not rows or CAPTION_FURNITURE.match(rows[0]):
            continue
        timing = next((i for i, row in enumerate(rows) if "-->" in row), None)
        if timing is None:
            continue
        cues += 1
        for row in rows[timing + 1:]:
            speaker = CAPTION_VOICE.search(row)
            said = _said(html.unescape(CAPTION_TAG.sub("", row)))
            name = _said(speaker.group(1)) if speaker else None
            # AUTO-CAPTIONS REPEAT EVERY LINE, once as the cue that scrolls in and once as
            # the cue that scrolls out; a line equal to the one before it, from the same
            # speaker, is said once. The speaker is who is speaking (the tag, or the voice
            # the cue before set), so "Concordo." from the next person is a line of its own.
            if not said or (name or voice, said) == last:
                continue
            last = (name or voice, said)
            if name and name != voice:
                if lines:
                    lines.append("")
                said, voice = f"{name}: {said}", name
            lines.append(said)
    if not cues:
        raise damaged(path, "it has no cue in it: no line carries a timecode with -->")
    return _tidy("\n".join(lines))


# ── the command ──────────────────────────────────────────────────────────────

# A reader is (path, warn) -> text; warn(message) is how it says, beside the text, what it
# printed without being able to vouch for it (an .xlsx formula the file never calculated).
# The three Office kinds also read their macro-enabled, template and slide-show twins, the
# same zip of XML under another content type (#340).
KINDS = {
    "word": (".docx", ".docm", ".dotx"),
    "sheet": (".xlsx", ".xlsm", ".xltx"),
    "slides": (".pptx", ".pptm", ".ppsx"),
    "pdf": (".pdf",),
}
KIND_READERS = {"word": _docx, "sheet": _xlsx, "slides": _pptx, "pdf": _pdf}
KIND_OF = {ext: kind for kind, exts in KINDS.items() for ext in exts}
KIND_EXT = {kind: exts[0] for kind, exts in KINDS.items()}
READERS = {ext: KIND_READERS[kind] for ext, kind in KIND_OF.items()} | {".vtt": _captions, ".srt": _captions}
KIND_NAMES = {"word": "a Word document (.docx)", "sheet": "an Excel workbook (.xlsx)",
              "slides": "a PowerPoint deck (.pptx)", "pdf": "a PDF"}
KIND_MARK = {"word": "word/document.xml", "sheet": "xl/workbook.xml", "slides": "ppt/presentation.xml"}
OLE_HEAD = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"

# A FORMAT THIS DOES NOT READ comes back with the way to get it read: the session has no other
# reader of its own for an old .doc or a .pptx, so "read it some other way" is no help (#340).
OTHER_WAYS = (
    ((".doc", ".dot", ".rtf", ".odt", ".pages"),
     "open it in Word (or LibreOffice) and save it as .docx, or ask for it that way"),
    ((".xls", ".xlt", ".ods", ".numbers"),
     "open it in Excel (or LibreOffice) and save it as .xlsx, or ask for it that way"),
    ((".ppt", ".pps", ".odp", ".key"),
     "open it in PowerPoint and save it as .pptx, or export it as a PDF, or ask for it that way"),
    ((".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".tif", ".tiff", ".heic"),
     "this reader reads text and not pictures: look at it with the session's own image tool, and "
     "if it is a scan of a document, ask for the document itself"),
    ((".mp3", ".m4a", ".wav", ".mp4", ".mov", ".mkv", ".webm"),
     "this reader reads captions and not sound or video: save the captions as .vtt or .srt "
     "and point here"),
)
TAKES = ".docx, .xlsx, .pptx, .pdf, .vtt and .srt (and the .docm, .dotx, .xlsm, .xltx, .pptm and .ppsx twins)"


def _other_way(where, extension):
    name = os.path.basename(where)
    for extensions, way in OTHER_WAYS:
        if extension in extensions:
            return f"{name} is not a format this reads ({extension}): {way}"
    return (f'{name} is not a format this reads ("{extension or name}"): it takes {TAKES}, and a text '
            "file (.md, .txt, .csv, .html) is read as it is, with no reader in between. Ask for it "
            "saved as one of those, or as a PDF")


def _sniffed(where):
    """What the file is by its first bytes and its zip directory: a kind, "ole", or "" when unsure."""
    with open(where, "rb") as fh:
        head = fh.read(1024)
    if head.startswith(OLE_HEAD):
        return "ole"
    if b"%PDF-" in head:
        return "pdf"
    if head.startswith(b"PK"):
        try:
            with zipfile.ZipFile(where) as z:
                names = set(z.namelist())
        except (zipfile.BadZipFile, zipfile.LargeZipFile, EOFError, OSError):
            return ""
        return next((kind for kind, member in KIND_MARK.items() if member in names), "")
    return ""


def _is_what_it_says(where, extension):
    """Refuse a file that is not what its extension says it is, naming what it is (#340)."""
    claimed = KIND_OF.get(extension)
    if not claimed:
        return
    found = _sniffed(where)
    name = os.path.basename(where)
    if found == "ole":
        raise Refused(
            f"{name} is not {KIND_NAMES[claimed]}: it has a password, or it is in the old Office "
            "format (.doc, .xls, .ppt), and this reader opens neither. Ask for a copy without a "
            "password, saved as .docx, .xlsx or .pptx"
        )
    if found and found != claimed:
        raise Refused(
            f"{name} is {KIND_NAMES[found]}, not {KIND_NAMES[claimed]}: its extension is wrong: "
            f"point this reader at a copy named {KIND_EXT[found]}"
        )


def read(where, warn=lambda message: None):
    """The text of one file, or Nowhere / Refused / Absent saying why there is none."""
    if "://" in where:
        raise Refused(f"read {where} with the session's own web tools: this reader takes a "
                      "file on disk. For a video, save its captions as .vtt or .srt and point here")
    if not os.path.isfile(where):
        raise Nowhere(f"point at a file that is there: {where} is not, or is a directory")
    extension = os.path.splitext(where)[1].lower()
    if extension not in READERS:
        raise Refused(_other_way(where, extension))
    try:
        _is_what_it_says(where, extension)
        text = READERS[extension](where, warn)
    except OSError as e:
        raise Refused(f"open {os.path.basename(where)} some other way: {e.strerror or e}")
    if not text:
        raise Refused(f"{os.path.basename(where)} has no text in it: point at the file that "
                      "carries the material")
    return text


LONG_TEXT = 30_000   # bytes: past this a text is not read whole in a terminal, and the size is said


def main(argv=None):
    args = sys.argv[1:] if argv is None else argv
    if len(args) != 1 or args[0].startswith("-"):
        print("usage: python3 scripts/extract.py <file>   (.docx, .xlsx, .pptx, .pdf, .vtt or .srt; the text "
              "goes to stdout)", file=sys.stderr)
        return USAGE
    warnings = []
    try:
        text = read(args[0], warnings.append)
    except Refused as e:
        print(f"extract: {e}", file=sys.stderr)
        return FILE_PROBLEM
    except Nowhere as e:
        print(f"extract: {e}", file=sys.stderr)
        return USAGE
    except Absent as e:
        print(f"extract: {e}", file=sys.stderr)
        return MACHINE_PROBLEM
    for message in warnings:
        print(f"extract: warning: {message}", file=sys.stderr)
    size = len((text + "\n").encode("utf-8"))
    if size > LONG_TEXT:
        # THE SIZE IS SAID, because the text comes whole and a terminal is no place for it (#340)
        print(f"extract: note: the text is {size} bytes in {text.count(chr(10)) + 1} lines, too long to read "
              "whole: keep it in a file (python3 scripts/extract.py <file> > <name>.txt), see its size with "
              "wc -c, and read it in slices (sed -n 1,200p <name>.txt), or only the part the deck needs",
              file=sys.stderr)
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        sys.stdout.write(text + "\n")
        sys.stdout.flush()
    except BrokenPipeError:
        # THE READER OF THE PIPE LEFT (| head): what it asked for it has, and the file is not the
        # problem. stdout goes to nowhere so the flush at exit does not raise it again (#340)
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
