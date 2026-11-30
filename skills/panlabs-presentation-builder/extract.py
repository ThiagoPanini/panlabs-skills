#!/usr/bin/env python3
"""The material reader (#279, from the old skill's extractor): one file in, its text out.

    python3 extract.py <file>        the text on stdout; > to keep it in a file

Whoever asks for a deck points at files about the subject, and some of them are not text:
a Word document, a spreadsheet, a PDF, the captions of a recorded meeting or a video. This
reads .docx, .xlsx, .pdf, .vtt and .srt into plain text, so the session reads the material
without anyone converting it first. The text is the document's own words and nothing
else: no header, no source id, no instructions around it.

  .docx   one paragraph per line; a table row as its cells joined by " | "
  .xlsx   every sheet as "## <sheet name>", then its rows with the cells joined by " | ",
          each cell in its own column and holding the value the cell shows: the number,
          the date as YYYY-MM-DD, the result of a formula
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

Links are not read here: the session reads a web page or a video with its own tools.
Nothing is ever written, inside this skill or anywhere else.
"""
import html
import logging
import os
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta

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


def _docx(path):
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
# once in the shared string table and the cell points into it; a date is a count of days
# that only its number format says is a date; a formula's value is the one the program
# cached when it saved. Read without those three, a sheet comes back as a grid of small
# integers that look exactly like data.

# The built-in number formats that show a date or a time (ECMA-376, 18.8.30).
DATE_FORMATS = frozenset((14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47))
# What a custom format code says literally rather than as a date part: quoted text,
# escaped characters, and bracketed colours, conditions and locales.
FORMAT_LITERAL = re.compile(r'"[^"]*"|\\.|\[[^\]]*\]')
CELL_COLUMN = re.compile(r"^([A-Z]+)")


def _date_styles(z, names, path):
    """The style indexes whose number format shows a date or a time."""
    if "xl/styles.xml" not in names:
        return frozenset()
    styles = _part(z, "xl/styles.xml", path)
    custom = {}
    for fmt in styles.iter():
        if _local(fmt.tag) == "numFmt" and (fmt.get("numFmtId") or "").isdigit():
            custom[int(fmt.get("numFmtId"))] = fmt.get("formatCode") or ""
    dated = set()
    for group in styles:
        if _local(group.tag) != "cellXfs":
            continue
        for n, xf in enumerate(x for x in group if _local(x.tag) == "xf"):
            fmt = int(xf.get("numFmtId") or 0)
            code = FORMAT_LITERAL.sub("", custom.get(fmt, ""))
            if fmt in DATE_FORMATS or re.search(r"[dmyhs]", code, re.I):
                dated.add(n)
    return frozenset(dated)


def _as_date(serial, epoch):
    """A spreadsheet's day count as the date it shows, with the time only when it has one."""
    moment = epoch + timedelta(days=serial)
    if serial < 1:
        return moment.strftime("%H:%M")
    if moment.hour or moment.minute or moment.second:
        return moment.strftime("%Y-%m-%d %H:%M")
    return moment.strftime("%Y-%m-%d")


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


def _cell_value(cell, shared, dated, epoch, sheet, path):
    kind = cell.get("t") or "n"
    value = _child(cell, "v")
    said = value.text if value is not None and value.text is not None else None
    if kind == "inlineStr":
        inline = _child(cell, "is")
        return "".join(t.text or "" for t in inline.iter() if _local(t.tag) == "t") if inline is not None else ""
    if said is None:
        formula = _child(cell, "f")
        # A formula saved without its value: the formula is all the file knows.
        return f"={formula.text}" if formula is not None and formula.text else ""
    if kind == "s":
        try:
            return shared[int(said)]
        except (ValueError, IndexError):
            raise damaged(path, f"a cell of the sheet «{sheet}» points at shared string "
                                f"{said}, and the table has {len(shared)}")
    if kind == "b":
        return "TRUE" if said.strip() == "1" else "FALSE"
    if kind == "n" and int(cell.get("s") or 0) in dated:
        try:
            return _as_date(float(said), epoch)
        except (ValueError, OverflowError):
            return said
    return said


def _sheet_rows(root, shared, dated, epoch, sheet, path):
    grid = []
    for row in root.iter():
        if _local(row.tag) != "row":
            continue
        cells, at = {}, 0
        for cell in row:
            if _local(cell.tag) != "c":
                continue
            at = _column(cell.get("r")) or at + 1
            said = _said(_cell_value(cell, shared, dated, epoch, sheet, path))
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


def _xlsx(path):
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
        dated = _date_styles(z, names, path)
        props = next((el for el in book.iter() if _local(el.tag) == "workbookPr"), None)
        in_1904 = props is not None and (props.get("date1904") or "").lower() in ("1", "true")
        epoch = datetime(1904, 1, 1) if in_1904 else datetime(1899, 12, 30)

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
            rows = _sheet_rows(_part(z, member, path), shared, dated, epoch, title, path)
            out.append("\n\n".join([f"## {title}", "\n".join(rows)]) if rows else f"## {title}")
    return _tidy("\n\n".join(out))


# ── .pdf ─────────────────────────────────────────────────────────────────────

def _pdf(path):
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


def _captions(path):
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

READERS = {".docx": _docx, ".xlsx": _xlsx, ".pdf": _pdf, ".vtt": _captions, ".srt": _captions}


def read(where):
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
        text = READERS[extension](where)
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
    try:
        text = read(args[0])
    except Refused as e:
        print(f"extract: {e}", file=sys.stderr)
        return FILE_PROBLEM
    except Nowhere as e:
        print(f"extract: {e}", file=sys.stderr)
        return USAGE
    except Absent as e:
        print(f"extract: {e}", file=sys.stderr)
        return MACHINE_PROBLEM
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stdout.write(text + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
