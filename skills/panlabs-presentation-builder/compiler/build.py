#!/usr/bin/env python3
"""THE DOCUMENTED COMMAND: a source and a theme in, one HTML file out.

    python3 compiler/build.py <source.deck.html> <output.html> [--theme base]
    python3 compiler/build.py <deck.storyboard.md> <output.html> --skeleton
    python3 compiler/build.py <source.deck.html> <output.md> --article

WHAT COMES OUT IS ONE FILE AND NOTHING ELSE. The theme is inlined, the script
is inline, and there is no external reference on the page -- which is the
whole of the promise that a deck opens on a corporate network with the cable
pulled. The output is byte-identical for the same source and theme: there is
no clock in it, so rebuilding after a one-word fix produces a diff of one
word.

THE AUDIT IS PRINTED ON EVERY RUN, GREEN OR RED, and everything this command
has to say goes to stdout on purpose: an agent that runs it reads one stream
and gets both the verdict and the path. The exit code is the verdict -- 0 the
file was written, 1 it was not.

A RED AUDIT WRITES NOTHING. Half a deck on disk is worse than no deck,
because it looks built.

THREE MODES, ONE SHAPE (#239), AND THAT IS WHY THEY ARE NOT THREE COMMANDS.
Input, output, verdict: the skeleton paints the storyboard of a deck that does
not exist yet, and the article writes the deck that does as prose -- and both
go through the reader, the header check, the theme and the audit this file
already has. A command of their own would have been a second copy of all four,
and #237 says so in as many words: "o esqueleto e o artigo são modos do mesmo
comando, com a mesma forma (entrada, saída, laudo), e não comandos novos".

THE ONE THING A MODE CHANGES IS WHICH RULERS ARE CHARGED. A skeleton is
audited by the DIALECT alone (`audit.DIALECT`): a placeholder is supposed to be
over budget and to repeat a shape, because every doctrine ruler measures
content and a skeleton exists precisely before there is any. A deck and an
article are both real content and are charged in full.
"""

import argparse
import html
import os
import re
import subprocess
import sys

# BEFORE THE SIBLING IMPORTS, OR IT IS SET TOO LATE. Importing `catalog`,
# `source`, `audit` and `icons` writes `compiler/__pycache__/` into the
# skill's own tree -- and the skill is usually a symlink to a checkout.
# `run.sh` and `install.sh` both set this in the environment because a ruler
# must not modify its subject; a human following SKILL.md sets nothing, so the
# command sets it for itself.
sys.dont_write_bytecode = True

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import article                                                  # noqa: E402
import charts                                                   # noqa: E402
import figures                                                  # noqa: E402
import fonts                                                    # noqa: E402
import icons                                                    # noqa: E402
import skeleton                                                 # noqa: E402
import storyboard                                               # noqa: E402
from audit import (DIALECT, RULERS, audit, moments_of,         # noqa: E402
                   report)
from catalog import (ARC_ATTR, DECK_FIELDS, EVIDENCE_TAGS, ICON,  # noqa: E402
                     MOTION_PROFILES, NOTES_TAG, SIGNATURE_CHOICE, SLOT_TAG,
                     STEP_ATTR, TONE_ATTR, chart_of, covers, figure_of,
                     group_of, is_table, role_of_element, signature_of,
                     slot_specs, tone_of)
from source import (Refused, fields_of, inline_markup,         # noqa: E402
                    plain_text, read, source_line, sources_of, texts_of)

THEMES = os.path.join(ROOT, "themes")
# THE THEME EVERY OTHER THEME IS A SHEET OF OVERRIDES OVER. `base` is not one
# theme among several: it is the structure -- stage, patterns, type scale,
# motion -- plus a complete unbranded set of values, and it is loaded under
# every build whatever `--theme` says.
BASE_THEME = "base"
# THE PAGE BEFORE ANYTHING IS IN IT. It is called the stage and not the
# skeleton: `compiler/skeleton.py` is a MODE of this command (#239), and a
# template sharing its name would be one word meaning two things in one file.
STAGE = os.path.join(HERE, "stage.html")
MARKER = re.compile(r"\{\{[A-Z_]+\}\}")


def refuse(*fixes):
    """Stop, and say what to do about it. Never a diagnosis on its own.

    It takes a LIST because a source with three mistakes in it should cost one
    build and not three. Failing on the first one and stopping is the shape
    that sends a reader round the loop once per typo.
    """
    for fix in fixes:
        print(f"REFUSED · {fix}")
    raise SystemExit(1)


# ── the header ───────────────────────────────────────────────────────────────

def check_header(deck):
    said = ", ".join(DECK_FIELDS)
    fixes = [
        f"drop {key}= from the <deck> — the header says {said}"
        for key in sorted(set(deck.header) - set(DECK_FIELDS))
    ]
    for key in DECK_FIELDS:
        if not deck.header.get(key, "").strip():
            # NOT `article`: that name is the module this command imports for
            # its third mode (#239), and a local shadowing it here would be one
            # word meaning two things inside one file.
            indefinite = "an" if key[0] in "aeiou" else "a"
            fixes.append(f"give the <deck> {indefinite} {key}= — the header says {said}")

    minutes = deck.header.get("minutes", "").strip()
    if minutes and (not minutes.isdigit() or int(minutes) < 1):
        fixes.append(
            f'write minutes= as a whole number of minutes, not "{minutes}" — '
            "it is what sizes the deck against the time on the agenda"
        )

    # THE PROFILE IS A NAME THE REGISTER CARRIES, AND THE STAGE ANSWERS IT
    # (#215). Anything else here would reach the built page as a `data-motion`
    # no stylesheet has a rule for, which is a deck that silently loses its
    # own art direction -- the one class of defect worth stopping a build for.
    motion = deck.header.get("motion", "").strip()
    if motion and motion not in MOTION_PROFILES:
        fixes.append(
            f'write motion= as one of {", ".join(MOTION_PROFILES)}, not '
            f'"{motion}" — the profile decides how a slide arrives and how a '
            "fragment enters, and the stage has a rule for each of the three"
        )
    if fixes:
        refuse(*fixes)


# ── the theme ────────────────────────────────────────────────────────────────

# Whatever is in a theme directory but not written by a human: a comment can
# say `--pd-radius: 16px` while quoting the sheet a snapshot came from, and a
# scan that counted it would have the theme declaring a token it never sets.
COMMENT = re.compile(r"/\*.*?\*/", re.S)
DECLARED = re.compile(r"(--[A-Za-z0-9_-]+)\s*:")


def sheets_of(name):
    """One theme's own stylesheets, concatenated, in a stable order."""
    directory = os.path.join(THEMES, name)
    sheets = []
    if os.path.isdir(directory):
        sheets = sorted(f for f in os.listdir(directory) if f.endswith(".css"))
    if not sheets:
        have = sorted(
            d for d in os.listdir(THEMES) if os.path.isdir(os.path.join(THEMES, d))
        )
        refuse(f'build with a theme this skill carries: {", ".join(have)} — "{name}" is not one')
    return "\n".join(
        open(os.path.join(directory, s), encoding="utf-8").read().rstrip()
        for s in sheets
    )


def tokens_declared(css):
    """Every custom property a sheet SETS, comments excluded."""
    return set(DECLARED.findall(COMMENT.sub("", css)))


def theme_sheets(name):
    """Everything the theme DECLARES: `base` plus its own overrides, no faces.

    IT IS `theme_css` WITHOUT THE EMBEDDED BYTES, and it exists because #239's
    article mode needs the token VALUES rather than a sheet to inline: Markdown
    carries no stylesheet, so a chart that travels beside an article has to
    carry the colours resolved into literals. Splitting the two is what keeps
    that reader from parsing two hundred kilobytes of base64 to find a
    hexadecimal, and keeps the stranger-token refusal below in one place for
    both of them.
    """
    base = sheets_of(BASE_THEME)
    if name == BASE_THEME:
        return base
    sheet = sheets_of(name)
    strangers = sorted(tokens_declared(sheet) - tokens_declared(base))
    if strangers:
        refuse(*[
            f'declare {token} in themes/{BASE_THEME}/tokens.css or drop it from '
            f"themes/{name}/ — a theme overrides the token vocabulary, it does "
            "not extend it, and no pattern paints with a name only one theme sets"
            for token in strangers
        ])
    return base + "\n" + sheet


def theme_css(name):
    """The whole sheet a deck is painted with: `base`, the theme, its faces.

    `BASE_THEME` GOES FIRST AND ALWAYS, AND THAT IS WHAT MAKES A THEME CHEAP.
    Every other theme is a sheet of OVERRIDES -- #207's "criar um tema custe
    uma folha de tokens, um par de fontes e motivos opcionais, com toda a
    estrutura herdada de `base`". The stage, the patterns, the type scale and
    the motion profiles are declared once, in `base`, and a theme that had to
    restate them to change a colour would be a theme that drifts from the
    engine the first time a pattern grows a rule.

    AND A THEME MAY NOT INVENT A TOKEN. `themes/base/tokens.css` says the list
    of names is closed on purpose: a theme that could add one would be a theme
    every pattern had to learn about one by one, and a name only one theme
    sets is a name the other themes paint nothing with. The refusal names each
    stranger, because the fix is either to spell an existing token or to add
    the new one to `base` -- where every theme can see it.

    The faces come FIRST and are not a sheet on disk: `fonts.py` builds them
    out of the theme's own manifest, so the bytes live beside their licence
    rather than inside a stylesheet nobody can read.
    """
    try:
        faces = fonts.faces(name)
    except fonts.Missing as e:
        refuse(str(e))
    sheets = theme_sheets(name)
    return "\n".join(part for part in (faces, sheets) if part)


# ── the slides ───────────────────────────────────────────────────────────────

def group_markup(container, group):
    """One <ul>/<ol> group, items in SOURCE order -- a series has no catalog
    order to fall back on the way a pattern's named slots do; the order the
    author wrote the items in is the only order there is."""
    items = []
    for item in container.elements():
        if item.tag != group.item:
            continue
        # THE REGISTER NAMES THE WORD AND THIS WRITES IT BACK OUT. `Group.flag`
        # is the one place the attribute is spelled (#213 generalised #212's
        # hard-coded "now"), and the stage reads the same word off the emitted
        # `<li>` -- `li[now]` in compiler/stage.html is the other end of it.
        flag = f" {group.flag}" if group.flag and group.flag in item.attrs else ""
        fields = fields_of(item)
        cells = "".join(
            f'<{SLOT_TAG} class="{f.name}" data-role="{f.role}">'
            f"{inline_markup(fields[f.name])}</{SLOT_TAG}>"
            for f in group.fields
            if f.name in fields
        )
        items.append(f"<{group.item}{flag}>{cells}</{group.item}>")
    return f'<{group.container}>{"".join(items)}</{group.container}>'


def table_markup(table):
    """One <table>, re-serialised so that only what the audit already passed
    -- <thead>/<tbody>/<tr>/<th>/<td>, inline markup inside a cell -- ever
    reaches the page, the same discipline `inline_markup` itself keeps."""
    thead = next(c for c in table.elements() if c.tag == "thead")
    tbody = next(c for c in table.elements() if c.tag == "tbody")
    head_row = next(c for c in thead.elements() if c.tag == "tr")
    ths = "".join(f"<th>{inline_markup(c)}</th>" for c in head_row.elements() if c.tag == "th")
    rows = []
    for tr in tbody.elements():
        if tr.tag != "tr":
            continue
        tds = "".join(f"<td>{inline_markup(c)}</td>" for c in tr.elements() if c.tag == "td")
        rows.append(f"<tr>{tds}</tr>")
    return f'<table><thead><tr>{ths}</tr></thead><tbody>{"".join(rows)}</tbody></table>'


def icons_used(deck):
    """Every Lucide name an ICON-role slot names, across the whole deck.

    Read after the audit has already run: `_icon_known` (audit.py) is what
    refuses a name this registry does not carry, so by the time this walks the
    deck every name it finds is one `icons.sprite()` can build a `<symbol>`
    for without a second check.
    """
    used = []
    for slide in deck.sections:
        pattern = slide.attrs["pattern"]
        for el in slide.elements():
            if role_of_element(pattern, el) == ICON:
                name = plain_text(el).strip()
                if name:
                    used.append(name)
    return used


def notes_markup(deck):
    """Every slide's speaker notes, as one block each, for the panel (#215).

    THEY ARE EMITTED OUTSIDE THE STAGE, AND THAT IS THE WHOLE POINT. A note
    written into the `<section>` would be one stylesheet mistake away from the
    projector -- #207 asks for the detail to stay with the presenter and off
    the audience's screen, and the cheapest way to keep a promise like that is
    for the text to never be inside the thing being projected. The panel is a
    sibling of the stage; what ties a block to its slide is the number it
    carries, read by the stage's own script.

    A SLIDE WITH NO NOTES GETS NO BLOCK. The panel says so itself rather than
    carrying an empty one per slide, which would put the deck's slide count
    into the page a second time, in a second place, to say nothing.
    """
    blocks = []
    for index, slide in enumerate(deck.sections, start=1):
        note = next((el for el in slide.elements() if el.tag == NOTES_TAG), None)
        if note is None:
            continue
        blocks.append(
            f'<div class="note" data-note-for="{index}" hidden>'
            f"{inline_markup(note)}</div>"
        )
    return "\n".join(blocks)


# ── the signature (#241) ─────────────────────────────────────────────────────
# WHAT A MOTIF NEEDS AND WHERE EACH PIECE COMES FROM. The chapter is the deck's
# own structure read back -- the title of the last `section-divider` before this
# slide -- the occasion is a header field, and the index is the slide's number.
# Every one of the five motifs paints some subset of the three, and which subset
# is `compiler/stage.html`'s business: the element carries all three on every
# slide and the stylesheet hides what its motif does not use.
#
# WHY ALL THREE TRAVEL EVEN WHEN A MOTIF SPENDS ONE. The alternative is this
# function knowing what `crop-marks` draws, which is the stylesheet's rule living
# half here and half there -- the exact two-ended contract this compiler spends
# its register avoiding. Three spans of furniture cost nothing on a page that
# embeds its own fonts.
DIVIDER = "section-divider"


def chapters_of(deck):
    """Which chapter each slide sits in, by slide, from the dividers themselves.

    THE CHAPTER IS NOT A FIELD ANYBODY TYPES. #207's deck already says where its
    stretches begin -- a `section-divider` with a name on it -- so asking the
    author to repeat that name per slide would be the same fact written twice and
    drifting once. A slide before the first divider is in no chapter, and its
    running head carries nothing on the left.
    """
    out = []
    chapter = ("", "")
    for node in deck.sections:
        if node.attrs.get("pattern") == DIVIDER:
            said = texts_of(node)
            # THE NUMERAL IS THE DIVIDER'S OWN, not a count kept here. A deck
            # numbering its stretches "01, 02, 03" and a deck numbering them
            # "I, II, III" both say so on the divider, and a signature printing
            # a tally of its own would disagree with the stage on the second one.
            chapter = (said.get("index", "").strip(),
                       said.get("title", "").strip())
        out.append(chapter)
    return out


def signature_markup(deck, index, chapter):
    """The signature element for one slide, or "" when this slide carries none.

    `chapter` IS THE PAIR `chapters_of` RETURNS: the numeral the divider wrote and
    the name it gave the stretch.

    TWO SLIDES CARRY NONE. A deck whose direction declares no signature -- the
    audit has already refused it, and a build that stopped here would print
    nothing at all -- and a cover under a motif whose `on_cover` is false.
    """
    said = texts_of(deck.direction) if deck.direction is not None else {}
    motif = signature_of(said.get(SIGNATURE_CHOICE, "").strip())
    if motif is None:
        return ""
    pattern = deck.sections[index].attrs.get("pattern", "")
    # THE COVER PATTERNS COME FROM THE REGISTER, never from two names spelled
    # here: the day a third cover lands it inherits this without a second edit.
    if not motif.on_cover and pattern in covers():
        return ""
    # `data-furniture` IS WHAT KEEPS THE RENDER GATE HONEST. Three spans of real
    # text land inside every slide, and `occupancy` measures how much of the stage
    # the slide's own content covers -- a signature counted as content would put
    # every slide over the floor and retire the ruler silently. `gate/render.cjs`
    # reads this attribute and leaves the furniture out of that one measurement,
    # exactly as it already leaves out the page number that lives outside.
    numeral, name = chapter
    parts = [
        ("numeral", numeral),
        ("chapter", name),
        ("occasion", deck.header.get("occasion", "").strip()),
        ("index", f"{index + 1:02d}"),
    ]
    spans = "".join(
        f'<span class="signature-{what}" data-furniture>{html.escape(text)}</span>'
        for what, text in parts if text
    )
    return (f'<div class="signature" data-signature="{html.escape(motif.name, quote=True)}"'
            f" data-furniture>{spans}</div>")


def slide_markup(slide, index, base, cited, signature=""):
    """One section, with its slots in the order the CATALOG declares them.

    Source order is what the author happened to type; catalog order is what
    the pattern IS. Emitting the second is what keeps composition the engine's
    job rather than a thing each deck re-decides.

    THE ROLE TRAVELS WITH THE SLOT, as `data-role=`. The stage styles a `meta`
    line by its role and not by a hand-kept list of slot names, so the pattern
    a later ticket adds inherits the treatment instead of restating it -- and
    the register stays the only place that decides what a slot IS. It appears
    on the built page and never in a source: the dialect's rule that a slot
    carries `class=` and nothing else is about what an author writes.

    A GROUP OR A TABLE COMES AFTER THE SLOTS, ALWAYS LAST (#212). Neither
    carries a `class=` of its own -- there is nothing for catalog order to
    place it by -- and every pattern that has one writes its evidence after
    the claim that frames it, never before.

    A CHART'S GROUP IS DRAWN, NOT PRINTED (#213). The same `<ul>` every other
    group reaches the page as goes to `compiler/charts.py` instead, and what
    lands is the SVG it returns -- the numbers are on the stage as marks and
    as the text beside them, and the list they were written in has no second
    job. The form travels onto the section as `data-chart=` for the same
    reason `data-pattern=` does: the built page should say what it is.

    AN ICON SLOT PRINTS NO TEXT, EVER. Its content is a Lucide name -- furniture
    for the sprite this same build already validated and embedded, never a
    sentence the audience reads -- so it renders as a `<use>` reference instead
    of the `<p>` every other slot gets.

    A CITING SLOT PRINTS SOMEBODY ELSE'S TEXT (#238), and it is the same rule one
    step over: what the author wrote is an id, and an id on a stage says nothing
    to a room. What lands is the line `compiler/source.py` assembles out of the
    cited source's own `what` and `when` -- so four charts reading one panel
    print one legend, written once in the header, and the day it is corrected it
    is corrected in one place.

    A FIGURE IS THE THIRD SHAPE OF EVIDENCE (#214), and the one whose bytes may
    live outside the source: a drawing is re-serialised against the register's
    own vocabulary, an image is read from disk and written back inline as a
    `data:` URI. `base` is the directory the source was read from, because that
    is where its author was writing the path from.

    A FRAGMENT'S NUMBER IS COUNTED HERE AND WRITTEN NOWHERE ELSE (#215). The
    source says only THAT a slot arrives late, with the bare `step`; the beat
    it arrives on is its place in the catalog's own reading order, which is
    the same order this function already emits in. Reordering the register
    therefore reorders the reveal, and there is no second ordering to fall out
    of step with the first. A PAIR SHARES ONE BEAT, because the register
    already says the two travel together -- an icon that arrives one advance
    after its own line is the "retrato vazio" #207 refuses, one beat wide.
    """
    pattern = slide.attrs["pattern"]
    written = {}
    container = None
    for el in slide.elements():
        cls = el.attrs.get("class", "").strip()
        if cls:
            written.setdefault(cls, el)
        elif el.tag in EVIDENCE_TAGS:
            container = el

    beats = {}
    beat = 0
    for slot in slot_specs(pattern):
        el = written.get(slot.name)
        if el is None or STEP_ATTR not in el.attrs or slot.name in beats:
            continue
        beats[slot.name] = beat
        pair = written.get(slot.pairs_with)
        if pair is not None and STEP_ATTR in pair.attrs:
            beats[slot.pairs_with] = beat
        beat += 1

    def one(slot):
        el = written[slot.name]
        step = f' data-fragment="{beats[slot.name]}"' if slot.name in beats else ""
        if slot.role == ICON:
            name = html.escape(plain_text(el).strip(), quote=True)
            return (
                f'<svg class="icon" data-role="icon"{step} aria-hidden="true" '
                f'focusable="false"><use href="#icon-{name}"></use></svg>'
            )
        if slot.cites:
            key = plain_text(el).strip()
            fields = cited.get(key)
            if fields is None:
                # THE SECOND LOCK, the same one `inline_markup` and the figure's
                # resolver keep. `source-known` already refused this source, so
                # reaching here means a ruler stopped being enforced -- and a
                # deck printing a raw "F2" where a legend belongs is a provenance
                # that looks like a typo instead of looking like the broken check
                # it is.
                raise Refused(
                    f'fix the source-known ruler — it passed a citation of "{key}", '
                    "which the deck's own provenance block does not declare, and "
                    "this compiler will not print an id where a source belongs"
                )
            return (
                f'<{SLOT_TAG} class="{slot.name}" data-role="{slot.role}"{step}>'
                f"{html.escape(source_line(fields), quote=False)}</{SLOT_TAG}>"
            )
        return (
            f'<{SLOT_TAG} class="{slot.name}" data-role="{slot.role}"{step}>'
            f"{inline_markup(el)}</{SLOT_TAG}>"
        )

    body = [one(slot) for slot in slot_specs(pattern) if slot.name in written]

    chart = chart_of(pattern)
    group = group_of(pattern)
    figure = figure_of(pattern)
    form = ""
    if container is not None:
        if figure:
            # THE CAPTION IS THE FIGURE'S ACCESSIBLE NAME, and the register
            # says which slot that is (`Figure.caption`). A drawing has no
            # words a screen reader could read in order and a picture has
            # none at all, while the slide already carries a line saying what
            # it shows -- asking the author for a second one, in a second
            # attribute, would be asking them to keep two copies in step.
            said = written.get(figure.caption)
            described = plain_text(said).strip() if said is not None else ""
            if container.tag == figure.drawn:
                body.append(figures.drawing(container, figure, described))
            else:
                resolved = figures.resolve(
                    figures.attribute(container, figure.path), base, figure)
                if resolved.fix:
                    # THE SECOND LOCK, same one `inline_markup` keeps. The
                    # `figure-asset` ruler already refused this source, so
                    # reaching here means a check stopped being enforced --
                    # and half a deck with a picture nobody can read is worse
                    # than no deck.
                    raise Refused(resolved.fix)
                body.append(figures.image(figure, resolved, described))
        elif chart:
            form = slide.attrs.get(chart.attribute, "").strip()
            body.append(charts.draw(form, charts.series(container, group)))
        elif group:
            body.append(group_markup(container, group))
        elif is_table(pattern):
            body.append(table_markup(container))

    current = " is-current" if index == 0 else ""
    drawn = f' data-chart="{html.escape(form, quote=True)}"' if form else ""
    # THE FUNCTION TRAVELS ONTO THE PAGE FOR THE SAME REASON THE PATTERN DOES
    # (#217): the built artifact should say what it is. Nothing on the stage
    # paints by it -- an arc function is narrative and not composition -- but a
    # deck opened six months later answers "what was slide 9 doing here" without
    # its source beside it.
    arc = slide.attrs.get(ARC_ATTR, "").strip()
    doing = f' data-arc="{html.escape(arc, quote=True)}"' if arc else ""
    # THE TONE TRAVELS AS AN ATTRIBUTE AND NOT AS A CLASS (#241), because the
    # stage paints by it and the page should say which beat it was: `data-tone`
    # is read by `compiler/stage.html` to repaint the whole slide, by the same
    # rule `data-pattern` is. A tone the register does not declare never reaches
    # here -- the audit refused the build.
    tone = slide.attrs.get(TONE_ATTR, "").strip()
    painted = f' data-tone="{html.escape(tone, quote=True)}"' if tone_of(tone) else ""
    return (
        f'<section class="slide{current}" data-pattern="{html.escape(pattern)}"'
        f'{drawn}{doing}{painted} aria-label="slide {index + 1}">\n'
        + "\n".join(body)
        + (("\n" + signature) if signature else "")
        + "\n</section>"
    )


# ── the stage ────────────────────────────────────────────────────────────────

def fill(stage, holes):
    """Fill every hole exactly once, and refuse anything else.

    A marker that appears zero times means the content vanished with no error
    anywhere; twice means half the page disagrees with the other half. Both
    ship something that looks built, which is the only kind of defect worth
    stopping a build over.
    """
    for name in holes:
        token = "{{" + name + "}}"
        found = stage.count(token)
        if found != 1:
            refuse(
                f"put {token} in compiler/stage.html exactly once — it is "
                f"there {found} times, and the page would be built around a hole"
            )

    def pick(match):
        name = match.group(0)[2:-2]
        if name not in holes:
            refuse(
                f"fill {match.group(0)} in compiler/stage.html or take it out "
                "— the built page would carry the marker instead of the content"
            )
        return holes[name]

    # ONE PASS, not one pass per hole. Substituting hole by hole re-reads what
    # the previous substitution just wrote, so a theme or a deck's own text
    # containing `{{SLIDES}}` would be filled a second time by a later round.
    return MARKER.sub(pick, stage)


# ── the render gate ─────────────────────────────────────────────────────────

def render_gate(output_path):
    """Hand the page just written to gate/render.cjs, best-effort (#209).

    NEVER CHANGES THIS COMMAND'S OWN EXIT CODE. This command's promise is "0
    the file was written, 1 it was not" -- a fact about the STATIC audit,
    settled before a single byte of the page exists to render. The render
    gate can only measure a page that already exists, so a render defect
    (or a missing Chromium) is printed for the reader to act on, never
    folded into the promise this exit code already makes.
    """
    gate = os.path.join(ROOT, "gate", "render.cjs")
    try:
        done = subprocess.run(
            ["node", gate, output_path],
            capture_output=True, text=True, timeout=120,
        )
        out = (done.stdout + done.stderr).strip()
        if out:
            print()
            print(out)
    except (OSError, subprocess.TimeoutExpired) as e:
        print()
        print(f"── render · SKIP — could not run the render gate ({e})")


# ── what every mode does the same way ────────────────────────────────────────

def text_of(path, what):
    """One file's text, or a refusal naming what could not be read."""
    try:
        return open(path, encoding="utf-8").read()
    except OSError as e:
        refuse(f"point at {what} this command can read — {e.strerror}: {path}")


def deck_of(text, base):
    """One source's tree, or a refusal from the reader."""
    try:
        return read(text, base=base)
    except Refused as e:
        refuse(str(e))


def judged(deck, theme, rulers):
    """Print the verdict and stop on a red. Nothing is written after one."""
    verdicts = audit(deck, theme, rulers=rulers)
    print(report(deck, theme, verdicts))
    if any(not v.ok for v in verdicts):
        raise SystemExit(1)


def page_of(deck, theme, css):
    """The whole built page for one deck in one theme.

    IT IS THE SAME PAGE FOR A DECK AND FOR A SKELETON (#239). A skeleton's
    source is a source -- the placeholders are in its slots, not in the engine
    -- so everything from the sprite to the notes panel is the deck's own path,
    and the rehearsal cannot drift from the thing it is rehearsing for.
    """
    try:
        cited = sources_of(deck)
        chapters = chapters_of(deck)
        slides = "\n".join(
            slide_markup(s, i, deck.base, cited,
                         signature_markup(deck, i, chapters[i]))
            for i, s in enumerate(deck.sections))
    except Refused as e:
        refuse(str(e))

    # The built page carries the header it was built from, field for field,
    # with `theme` resolved to the one actually used -- `--theme` may have
    # overridden what the source declared, and the artifact should say which
    # identity it is wearing rather than which one it asked for.
    header = dict(deck.header, theme=theme)
    attrs = " ".join(
        f'data-{k}="{html.escape(header[k], quote=True)}"' for k in DECK_FIELDS
    )
    return fill(
        open(STAGE, encoding="utf-8").read(),
        {
            "LANG": html.escape(deck.lang, quote=True),
            "TITLE": html.escape(deck.title),
            "THEME": css,
            "DECK_ATTRS": attrs,
            "ICONS": icons.sprite(icons_used(deck)),
            "SLIDES": slides,
            "NOTES": notes_markup(deck),
            "PAGE_TOTAL": str(len(deck.sections)),
        },
    )


def put(path, text):
    """Write one file, making the directory above it, and say where it went."""
    parent = os.path.dirname(os.path.abspath(path))
    os.makedirs(parent, exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)
    print(f"   wrote {path}")


def with_slides(deck):
    """Refuse a source whose `<deck>` holds no slide at all."""
    if not deck.sections:
        refuse(
            "add a <section pattern=…> — a deck with no slide compiles to a "
            "page with nothing on it"
        )
    return deck


# ── the three modes ──────────────────────────────────────────────────────────

def read_deck(args):
    """The source on disk, read, header-checked, and holding at least one slide.

    THE TWO MODES THAT TAKE A SOURCE OPEN THE SAME WAY, and they opened with the
    same four lines each until this function existed. What they do afterwards is
    all that differs: one paints a page, the other writes prose.
    """
    deck = with_slides(deck_of(
        text_of(args.source, "a source"),
        os.path.dirname(os.path.abspath(args.source)),
    ))
    check_header(deck)
    return deck


def deck_mode(args):
    """A source in, one self-contained page out, the storyboard beside it."""
    deck = read_deck(args)
    theme = args.theme or deck.theme
    css = theme_css(theme)
    judged(deck, theme, RULERS)
    put(args.output, page_of(deck, theme, css))

    # THE STORYBOARD GOES BESIDE THE DECK, AND ONLY AFTER IT (#217). #207 asks
    # for the story to stay "gravado ao lado do deck" so the next ask can be
    # about the arc rather than about slide seven -- and it is written second on
    # purpose: a storyboard with no deck beside it describes a page that does not
    # exist. A red audit has already returned above, so nothing here writes half
    # of anything.
    print(f"   wrote {storyboard.write(args.output, deck, theme, moments_of(deck))}")

    render_gate(args.output)
    return 0


def skeleton_mode(args):
    """A storyboard in, a placeholder deck out, the contact sheet beside it.

    NO STORYBOARD IS WRITTEN BESIDE THIS ONE, and that is the point rather than
    an omission: the storyboard is the INPUT. Writing a derived copy of it next
    to the output would be the second copy of the story `compiler/storyboard.py`
    exists to not have -- and the one a reader would then have to guess which of
    the two to correct.
    """
    try:
        plan = storyboard.read(args.source)
        painted = skeleton.source(plan)
    except Refused as e:
        refuse(str(e))

    rows = len(plan.rows)
    print(f'── skeleton · "{plan.header[storyboard.TITLE_FIELD]}" · '
          f'{rows} row(s) read from {args.source}')
    deck = with_slides(deck_of(painted, os.path.dirname(os.path.abspath(args.source))))
    check_header(deck)
    theme = args.theme or deck.theme
    css = theme_css(theme)
    judged(deck, theme, DIALECT)
    put(args.output, page_of(deck, theme, css))
    render_gate(args.output)
    return 0


def article_mode(args):
    """A source in, the deck as an article out, its drawings beside it."""
    deck = read_deck(args)
    theme = args.theme or deck.theme
    sheets = theme_sheets(theme)
    judged(deck, theme, RULERS)
    try:
        written = article.write(args.output, deck, theme, sheets)
    except Refused as e:
        refuse(str(e))
    for where in written:
        print(f"   wrote {where}")
    return 0


# ── the command ──────────────────────────────────────────────────────────────

def main(argv=None):
    ap = argparse.ArgumentParser(
        prog="build.py",
        description="Compile a deck source into one self-contained HTML file, "
                    "paint the skeleton of a storyboard, or write a deck as an "
                    "article.",
    )
    ap.add_argument("source",
                    help="the deck source, in the dialect — or the storyboard, "
                         "under --skeleton")
    ap.add_argument("output",
                    help="the .html file to write — or the .md file, under "
                         "--article")
    ap.add_argument(
        "--theme",
        default=None,
        help="override the theme the source's header declares",
    )
    ap.add_argument(
        "--skeleton",
        action="store_true",
        help="read a storyboard and paint the deck it plans, with sample "
             "content in every slot but the message",
    )
    ap.add_argument(
        "--article",
        action="store_true",
        help="write the deck as Markdown, with its drawings beside it",
    )
    args = ap.parse_args(argv)

    if args.skeleton and args.article:
        refuse(
            "pick one of --skeleton and --article — the first reads a "
            "storyboard and writes a page, the second reads a source and "
            "writes an article, and there is no input that is both"
        )
    if os.path.abspath(args.source) == os.path.abspath(args.output):
        refuse("write the deck somewhere other than over its own source")

    if args.skeleton:
        return skeleton_mode(args)
    if args.article:
        return article_mode(args)
    return deck_mode(args)


if __name__ == "__main__":
    raise SystemExit(main())
