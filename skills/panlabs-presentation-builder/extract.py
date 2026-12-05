#!/usr/bin/env python3
"""The material reader (#279, from the old skill's extractor): one file in, its text out.

    python3 extract.py <file>        the text on stdout; > to keep it in a file

Whoever asks for a deck points at files about the subject, and some of them are not text:
a Word document, a spreadsheet, a PDF, the captions of a recorded meeting or a video. This
reads .docx, .xlsx, .pdf, .vtt and .srt into plain text, so the session reads the material
without anyone converting it first. The text is the document's own words and nothing
else: no header, no source id, no instructions around it.

  .docx   one paragraph per line; a table row as its cells joined by " | "
  .xlsx   every sheet as "## <sheet name>" ("## <name> [hidden sheet]" when the sheet is hidden
          or very hidden), then its rows with the cells joined by " | ", each cell in its own
          column and holding the value the cell shows: the number to 15 digits, the
          percentage with its %, the amount with its currency symbol, the number the format
          scales by a thousand (a trailing comma) already scaled, the date as YYYY-MM-DD, the
          time of day and the duration as hours:minutes and, when the format shows them,
          :seconds, the result of a formula. A formula the file never calculated -- saved
          with no result, or in a workbook that asks to be recalculated on load, as
          XlsxWriter does with a 0 in each one -- prints as "=<formula>"
  .pdf    the text of every page, a blank line between pages; a page with no text in it
          is named in its place, so a page that is a picture is never silently missing
  .vtt    the words of every cue, without cue ids, timecodes or tags; a speaker's name
  .srt    opens their turn, and a caption repeated by the next cue is said once

THE STANDARD LIBRARY READS ALL OF IT BUT THE PDF. A .docx and an .xlsx are zips of XML,
and the captions are text. A PDF's text needs pypdf, and nothing else is ever installed.

IT NEVER HANDS BACK PART OF A FILE AS THE WHOLE. When it cannot read a file, it prints
nothing on stdout, says on stderr what is wrong and what to do, and exits non-zero:

    0   the text was printed
    1   the file is the problem: a format this does not read, damaged, protected, or with
        no text in it
    2   usage: no file at that path, or not one path given -- the code count.py and check.cjs
        give the same case (the review of #271)
    3   the machine is the problem: pypdf is missing, or the PDF is only pictures and
        reading them needs an OCR this machine does not have

A file that reads but cannot be vouched for in part is printed all the same, and says on
stderr what the part is (exit 0): the formulas of an .xlsx that carries no result for them.

Links are not read here: the session reads a web page or a video with its own tools.
Nothing is ever written, inside this skill or anywhere else.
"""
import decimal
import html
import logging
import os
import re
import sys
import unicodedata
import zipfile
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
    except (zipfile.BadZipFile, zipfile.LargeZipFile, EOFError, OSError) as e:
        raise damaged(path, f"its {member} cannot be unpacked: {e}")
    except ET.ParseError as e:
        raise damaged(path, f"its {member} is not well-formed XML: {e}")


# ── .docx ────────────────────────────────────────────────────────────────────
# THE WORDS OF A WORD DOCUMENT ARE IN <w:t> RUNS that split mid-word wherever the editor
# changed a property, so a paragraph is every run inside it joined. The properties, the
# deleted text of a tracked change, the field codes and the fallback copy of a text box
# carry no words the reader sees, and are skipped whole.
W_SKIP = frozenset(("pPr", "rPr", "tblPr", "tblPrEx", "tblGrid", "trPr", "tcPr", "sectPr",
                    "delText", "instrText", "Fallback"))


def _w_words(el, out):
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
        else:
            _w_words(child, out)


def _w_blocks(el, lines):
    for child in el:
        tag = _local(child.tag)
        if tag in W_SKIP:
            continue
        if tag == "p":
            words = []
            _w_words(child, words)
            lines.append(_said("".join(words)))
        elif tag == "tbl":
            for row in child:
                if _local(row.tag) != "tr":
                    continue
                cells = []
                for cell in row:
                    if _local(cell.tag) == "tc":
                        inside = []
                        _w_blocks(cell, inside)
                        cells.append(_said(" ".join(inside)))
                lines.append(" | ".join(cells))
        else:
            _w_blocks(child, lines)


def _docx(path, warn):
    with _open_zip(path, ".docx") as z:
        root = _part(z, "word/document.xml", path)
    body = next((el for el in root if _local(el.tag) == "body"), None)
    if body is None:
        raise damaged(path, "its word/document.xml has no body")
    lines = []
    _w_blocks(body, lines)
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


def _shown(code):
    """What the first section of a format code makes of a number, or None when nothing."""
    core, symbol, unit = [], "", ""
    for token in FORMAT_TOKEN.finditer(code):
        kind, text = token.lastgroup, token.group()
        if kind == "char" and text == ";":
            break
        if kind == "char":
            if unicodedata.category(text) == "Sc":
                symbol = symbol or text
            else:
                core.append(text)
        elif kind == "quoted" and any(unicodedata.category(c) == "Sc" for c in text):
            symbol = symbol or text[1:-1].strip()
        elif kind == "escaped" and unicodedata.category(text[1]) == "Sc":
            symbol = symbol or text[1]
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
        return Shown("number", percent=percent, scale=scale, symbol=symbol)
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


def _child(el, name):
    return next((c for c in el if _local(c.tag) == name), None)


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


def _member(target):
    """Where a workbook relationship's target is inside the zip: absolute or relative to xl/."""
    if target.startswith("/"):
        return target.lstrip("/")
    return os.path.normpath(os.path.join("xl", target)).replace(os.sep, "/")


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


# ── .pdf ─────────────────────────────────────────────────────────────────────

def _pdf(path, warn):
    try:
        from pypdf import PdfReader
    except ImportError:
        raise Absent(
            "pypdf is not on this machine, and a PDF's text is not something the standard "
            "library can read: install it (pip install pypdf) and run this again, or copy "
            "the passage you need by hand"
        )
    # pypdf narrates the repairs it makes to a slightly broken file; the text is the answer.
    logging.getLogger("pypdf").setLevel(logging.ERROR)
    name = os.path.basename(path)
    try:
        reader = PdfReader(path)
        if reader.is_encrypted and not reader.decrypt(""):
            raise Refused(f"{name} is password-protected: ask for a copy without a password, "
                          "or for the passage you need")
        pages = [_tidy(page.extract_text() or "") for page in reader.pages]
    except (Refused, Absent):
        raise
    except Exception as e:  # noqa: BLE001 -- whatever pypdf raises, the file did not read
        if type(e).__name__ == "DependencyError":
            raise Absent(f"{name} is encrypted, and pypdf needs a library this machine does "
                         f"not have to open it: {e}")
        raise damaged(path, f"pypdf could not read it: {type(e).__name__}: {e}")
    if not any(pages):
        raise Absent(
            f"{name} has no text layer: its {len(pages)} page(s) are images, and reading them "
            "needs an OCR this machine does not have. Copy the passage you need by hand, or "
            "ask for the document in a format that carries its own text"
        )
    total = len(pages)
    return "\n\n".join(
        text or f"[page {n} of {total} has no text: it is an image, and this reader does not read images]"
        for n, text in enumerate(pages, start=1)
    )


# ── .vtt and .srt ────────────────────────────────────────────────────────────
# A CAPTION FILE IS BLOCKS SEPARATED BY BLANK LINES, and a cue is the block with a timecode
# line: what comes before that line is the cue's id (a number in .srt, anything in .vtt,
# a long hash in a meeting transcript), and what comes after is the words.
CAPTION_FURNITURE = re.compile(r"^(WEBVTT|NOTE|STYLE|REGION)\b")
CAPTION_VOICE = re.compile(r"<v(?:\.[^\s>]+)?\s+([^>]+)>")
CAPTION_TAG = re.compile(r"<[^>]*>")


def _decoded(path):
    """A text file's characters: UTF-8 or UTF-16 by its mark, else UTF-8, else Windows-1252."""
    with open(path, "rb") as fh:
        raw = fh.read()
    if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
        return raw.decode("utf-16", "replace")
    try:
        return raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        return raw.decode("cp1252", "replace")


def _captions(path, warn):
    blocks = re.split(r"\n[ \t]*\n", _decoded(path).replace("\r\n", "\n").replace("\r", "\n"))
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
            # AUTO-CAPTIONS REPEAT EVERY LINE, once as the cue that scrolls in and once as
            # the cue that scrolls out; a line equal to the one before it is said once.
            if not said or said == last:
                continue
            last = said
            name = _said(speaker.group(1)) if speaker else None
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
READERS = {".docx": _docx, ".xlsx": _xlsx, ".pdf": _pdf, ".vtt": _captions, ".srt": _captions}


def read(where, warn=lambda message: None):
    """The text of one file, or Nowhere / Refused / Absent saying why there is none."""
    if "://" in where:
        raise Refused(f"read {where} with the session's own web tools: this reader takes a "
                      "file on disk. For a video, save its captions as .vtt or .srt and point here")
    if not os.path.isfile(where):
        raise Nowhere(f"point at a file that is there: {where} is not, or is a directory")
    extension = os.path.splitext(where)[1].lower()
    if extension not in READERS:
        raise Refused(
            f'read "{extension or os.path.basename(where)}" some other way: this reader takes '
            ".docx, .xlsx, .pdf, .vtt and .srt, and a text file (.md, .txt, .csv, .html) is "
            "read as it is, with no reader in between"
        )
    try:
        text = READERS[extension](where, warn)
    except OSError as e:
        raise Refused(f"open {os.path.basename(where)} some other way: {e.strerror or e}")
    if not text:
        raise Refused(f"{os.path.basename(where)} has no text in it: point at the file that "
                      "carries the material")
    return text


def main(argv=None):
    args = sys.argv[1:] if argv is None else argv
    if len(args) != 1 or args[0].startswith("-"):
        print("usage: python3 extract.py <file>   (.docx, .xlsx, .pdf, .vtt or .srt; the text "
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
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stdout.write(text + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
