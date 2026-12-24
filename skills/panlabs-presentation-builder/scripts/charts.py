#!/usr/bin/env python3
# charts.py -- the chart drawer of the presentation kit (#278, carried whole from the
# #269 prototype).
#
# Responsibility: turn a declared chart (data, form, highlight) into one
# self-contained <svg> element. The model that composes a deck never types a
# coordinate, a font size or a colour: it writes a small JSON spec, and this
# file does the arithmetic -- scales, label placement, collision handling.
# The assembler calls draw() for every <figure class="chart"> declared in a
# deck source; unread() names the fields a declaration carries that no form
# reads, and advice() what a chart that draws fine deserves a word about, so the
# assembler can warn about both. What the drawing gives up -- a number it cannot
# write, a name it drops, a number it ties to its part by a hairline -- comes back
# beside the SVG, one sentence each, and the assembler warns about those too (#328).
#
#   draw(spec: dict, lang) -> (str, list)
#                                    one <svg>...</svg>, sized as requested, in the deck's
#                                    language, and a sentence for each thing it left out
#   unread(spec: dict) -> list       the spec's fields, and the keys of its rows, that its form does not read
#   unread_notes(spec: dict) -> list one sentence for what unread() finds, the one the assembler warns with
#   advice(spec: dict) -> list       one sentence for each thing the drawing hides (#323)
#   python3 scripts/charts.py [--lang en] < spec.json
#                                    prints the SVG
#   python3 scripts/charts.py --check < spec.json
#                                    also audits the drawing (text outside the box, text touching
#                                    text, what it left out, a field it ignores) on stderr, exit 1
#
# Rules this file keeps:
#   * Colours only through the page's custom properties, inside `style`.
#   * No <style>, no id: two charts can live in the same document.
#   * Inter is inherited from the page; mono is `font-family:var(--mono)`.
#   * Everything the drawer writes by itself is in the deck's language (#324): Portuguese
#     for a lang that starts with pt -- numbers as 1.234,5, «do total», «Gráfico de barras»
#     --, English for any other -- 1,234.5, «of total», «Bar chart» --, as the stage's key
#     list is (see WORDS). A declared suffix is glued to the number before the unit, so
#     125 with "k" is "125k" (#282), and so is a "k", "M" or "B" declared as the unit.
#   * Every size floors at 12 px: TYPE on a small box (#282), and the shrinking that
#     crowding forces -- many labels in a narrow box -- stops there too (the review of
#     #271); a label that still does not fit is clipped or dropped.
#   * Text never leaves the SVG box nor touches other text. There is no
#     browser at draw time, so width is estimated from measured advances
#     (see ADVANCES below) and collisions are solved here: a label is moved,
#     shrunk, clipped with an ellipsis or, when it is secondary, dropped.
#   * Nothing is dropped in silence (#328): wherever a form gives up a text -- a part, a
#     number, a name, a note -- or ties a number to its part by a hairline, the Canvas
#     keeps it (leave_out) and draw() hands the sentences back (see UNSAID).
#   * Every data mark carries the stage's tooltip in three attributes: data-tip-label,
#     data-tip (the value) and data-tip-context, one sum over the chart's own data --
#     never a fact the declaration does not hold (see CONTEXTS).
#
# Forms: bars, columns, line, share, slope, waterfall, diverging, range, spark.
# The spec of each form is documented in references/CHARTS.md.

import json
import math
import os
import re
import sys
from decimal import Decimal

DEFAULT_SIZE = (1152, 400)
# CHARTS_DEBUG=1 writes the estimated width on every text (data-est), so a
# measurement in the browser can compare the estimate with the painted width.
DEBUG = os.environ.get("CHARTS_DEBUG") == "1"
FORM_SIZE = {"spark": (320, 80)}

# The tooltip's context line (#281, the review of #271): the sums a declaration may pick in
# "context", per form; the first one is the form's default.
#   total      the mark's share of the sum of its own marks: "40% do total" -- a sum that
#              exists only when the marks are the parts of one whole, so a declaration
#              asks for it: rates, prices and years are no parts, and a share of them
#              would be a number the data never held (#324)
#   mean       the gap to the mean of its own marks: "12 mil acima da média"
#   change     the gap to the value before it: "+5 sobre 2024", "+2,8 desde antes"
#   reference  the gap to the first declared reference: "58 kB abaixo de um deck inteiro"
#   span       the width of an interval: "amplitude de 1,25 h"
CONTEXTS = {
    "bars": ("mean", "total", "reference"),
    "columns": ("mean", "total"),
    "share": ("total", "mean"),
    "waterfall": ("total", "mean"),
    "diverging": ("total",),
    "line": ("mean", "change", "reference"),
    "spark": ("mean", "change"),
    "slope": ("change", "mean"),
    "range": ("span",),
}
# The names a spark's "highlight" once took in Portuguese, and the one each is now.
SPARK_RENAMED = {"último": "last", "ultimo": "last", "primeiro": "first", "máximo": "max", "maximo": "max",
                 "mínimo": "min", "minimo": "min"}

# -- tokens ------------------------------------------------------------------

INK = "var(--ink)"
MUTE = "var(--mute)"
DATA2 = "var(--data-2)"
DIM = "var(--dim)"
ACCENT = "var(--accent)"
BG = "var(--bg)"
RULE = "var(--rule)"
RULE_WEAK = "var(--rule-weak)"
RULE_STRONG = "var(--rule-strong)"
SURFACE_UP = "var(--surface-up)"
BAR = "var(--bar)"

# Type sizes, in px: (on a full 1152 x 400 box, floor on a small box). The five names that
# stand beside the slide's own text sit 3 px under the scale they were drawn at, as the kit's
# inner roles do (#336); the floors, the ticks, captions and the hero number are as they were.
TYPE = {
    "label": (19, 15),    # a category name
    "sub": (17, 14),      # a category name under a column or a share
    "strong": (21, 15),   # a medium-weight name or a value at a point
    "slope": (23, 15),    # the name-and-value at each end of a slope
    "value": (17, 13),    # a value at a mark, mono
    "tick": (15, 12),     # an axis tick, mono
    "cap": (14, 12),      # a column header, a reference caption, mono
    "note": (13, 12),     # a sub-label, mono; floor 12, as every size here (#282)
    "small": (16, 12),    # a sub-label, Inter
    "hero": (72, 30),     # the one number the chart exists to deliver
}


# What the drawer gives up, by kind (#328): the sentence when one name is left out, when
# several are, and the way out. A form calls `Canvas.leave_out(kind, name)` where it gives
# up, and `draw` returns one sentence per kind, naming each of them in double quotes -- the
# assembler prints it after "chart drawn, but", so the author learns that the drawing
# holds less than the declaration, and what to change.
UNSAID = {
    "touch": ('the text {} is not written: it would touch another text',
              'the texts {} are not written: they would touch other texts',
              'give the chart a wider or taller box, or write less in it'),
    "part": ('the part {} is not on the slide, only in its tooltip: the parts do not fit side by side',
             'the parts {} are not on the slide, only in their tooltips: the parts do not fit side by side',
             'give the chart a wider box, draw fewer parts, or join the smallest ones into one'),
    "named": ('the name and the percent of {} are not written, only its number: the box is too narrow for them',
              'the names and the percents of {} are not written, only their numbers: the box is too narrow for them',
              'give the chart a wider box, or draw fewer parts'),
    "tied": ('the number of {} cannot sit over its part, so a hairline ties it to the part',
             'the numbers of {} cannot sit over their parts, so a hairline ties each one to its part',
             'give the chart a wider box, or draw fewer parts'),
    "series": ('the name {} is not written: its line runs with the others, and no place inside the plot is clear of them',
               'the names {} are not written: their lines run with the others, and no place inside the plot is clear of them',
               'give the chart a wider or taller box, or draw fewer lines'),
    "point": ('the value of the point {} is not written: there is no room for it beside the line',
              'the values of the points {} are not written: there is no room for them beside the line',
              'give the chart a wider box, or declare fewer points'),
    "slope_names": ('the name {} is not written, only its values: the box is too narrow for the names',
                    'the names {} are not written, only their values: the box is too narrow for the names',
                    'give the chart a wider box, shorter names or fewer rows'),
    "diverging_values": ('the number of {} is not written: the box leaves no column for the numbers',
                         'the numbers of {} are not written: the box leaves no column for the numbers',
                         'give the chart a wider box, or shorter names'),
    "note": ('the note of {} is not written under its name: the rows stand too close',
             'the notes of {} are not written under their names: the rows stand too close',
             'give the chart a taller box, or drop the notes'),
    "head": ('the heading {} is not written: there is no room for it above the bars',
             'the headings {} are not written: there is no room for them above the bars',
             'give the chart a wider box, or shorter headings'),
    "range_value": ('the value of {} is not written: there is no room for it beside its mark',
                    'the values of {} are not written: there is no room for them beside their marks',
                    'give the chart a wider box, or shorter names'),
}


# The thickest a bar of the side layout of `bars` grows, and the share of its row it takes
# (#323): past this the rows keep their pitch and the block is centred.
SIDE_BAR_MAX, SIDE_BAR_FRAC = 56.0, 0.55
# The same for `diverging`: a bar takes 47% of its row up to 38 px.
DIVERGING_BAR_MAX, DIVERGING_BAR_FRAC = 38.0, 0.47


class SpecError(ValueError):
    """The spec cannot be drawn; the message says what to change."""


# -- text width --------------------------------------------------------------
#
# ADVANCES: measured once in the browser, in the #269 prototype, in
# 1/1000 em. Inter has an optical-size axis (14 to 32 px) and a linear weight
# axis, so four corners describe every size and weight used here. Paper Mono
# is fixed-pitch. The headless Chromium that captures the decks rounds each
# glyph advance to a whole pixel; a desktop browser does not. The estimate is
# the larger of the two, so it holds in both.

MONO_ADVANCE = 0.6055
_CHARS = (
    ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNO'
    'PQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~á'
    'àâãäéêèíïóôõöúüçñÁÀÂÃÉÊÍÓÔÕÚÜÇÑ×·–—«»↑↓−°±…ºª€£'
)
_INTER = {
    (400, 14): (
        281, 288, 466, 633, 642, 982, 644, 300, 365, 365, 645, 662, 288, 460, 288, 360, 631, 407, 610, 618, 646, 593, 582, 566,
        619, 582, 288, 302, 662, 662, 662, 511, 966, 690, 654, 730, 722, 601, 590, 746, 743, 269, 571, 672, 565, 903, 753, 765,
        639, 765, 644, 642, 645, 744, 690, 985, 682, 679, 629, 365, 360, 365, 471, 490, 323, 612, 612, 571, 612, 583, 370, 613,
        591, 242, 242, 549, 242, 876, 591, 600, 612, 612, 392, 528, 342, 591, 572, 818, 546, 572, 552, 426, 332, 426, 662, 612,
        612, 612, 612, 613, 583, 583, 615, 242, 278, 600, 600, 600, 612, 591, 591, 571, 591, 690, 690, 690, 690, 601, 601, 269,
        765, 765, 765, 744, 744, 730, 753, 662, 288, 500, 1000, 582, 582, 834, 834, 662, 456, 662, 864, 482, 454, 666, 611,
    ),
    (400, 32): (
        250, 220, 403, 600, 614, 844, 608, 254, 299, 299, 612, 628, 220, 429, 220, 325, 613, 362, 561, 599, 618, 577, 574, 516,
        582, 574, 220, 223, 628, 628, 628, 524, 974, 653, 638, 722, 689, 580, 554, 730, 708, 232, 535, 634, 535, 857, 710, 749,
        612, 749, 632, 614, 610, 703, 653, 949, 646, 643, 613, 299, 325, 299, 438, 454, 241, 566, 565, 523, 565, 536, 306, 565,
        547, 206, 206, 507, 206, 839, 547, 549, 565, 565, 313, 475, 316, 547, 521, 752, 507, 521, 479, 385, 296, 385, 628, 566,
        566, 566, 566, 613, 536, 536, 615, 206, 278, 549, 549, 549, 612, 547, 547, 523, 547, 653, 653, 653, 653, 580, 580, 232,
        749, 749, 749, 703, 703, 722, 710, 628, 220, 500, 1000, 523, 523, 803, 803, 628, 423, 628, 659, 446, 422, 634, 582,
    ),
    (600, 14): (
        252, 321, 523, 644, 650, 1004, 663, 326, 373, 373, 664, 673, 319, 465, 319, 379, 660, 423, 623, 636, 666, 612, 604, 576,
        640, 604, 319, 329, 673, 673, 673, 544, 999, 728, 659, 737, 722, 605, 588, 749, 746, 277, 580, 703, 565, 922, 759, 769,
        645, 773, 652, 650, 660, 736, 728, 1020, 720, 713, 652, 373, 379, 373, 481, 515, 351, 624, 624, 583, 624, 591, 389, 626,
        612, 262, 262, 569, 262, 900, 612, 609, 624, 624, 413, 549, 369, 612, 598, 839, 569, 600, 566, 455, 359, 455, 673, 624,
        624, 624, 624, 675, 591, 591, 678, 262, 343, 609, 609, 609, 687, 612, 612, 583, 612, 728, 728, 728, 728, 605, 605, 277,
        769, 769, 769, 736, 736, 737, 759, 673, 319, 500, 1000, 634, 634, 881, 881, 673, 458, 673, 956, 487, 460, 679, 629,
    ),
    (600, 32): (
        226, 238, 449, 617, 640, 906, 634, 266, 321, 321, 637, 646, 236, 439, 236, 351, 638, 380, 586, 613, 644, 592, 590, 539,
        604, 590, 236, 239, 646, 646, 646, 553, 996, 693, 643, 725, 697, 599, 572, 734, 715, 250, 553, 668, 550, 882, 720, 748,
        625, 748, 644, 640, 627, 704, 688, 981, 680, 674, 627, 321, 351, 321, 455, 468, 277, 586, 587, 544, 587, 553, 349, 587,
        573, 232, 233, 536, 232, 869, 573, 570, 587, 587, 353, 505, 354, 573, 553, 796, 527, 553, 508, 421, 330, 421, 646, 586,
        586, 586, 586, 675, 553, 553, 678, 232, 343, 570, 570, 570, 687, 573, 573, 544, 573, 693, 693, 693, 693, 599, 599, 250,
        748, 748, 748, 704, 704, 725, 720, 646, 236, 500, 1000, 586, 586, 856, 856, 646, 432, 646, 709, 459, 437, 652, 601,
    ),
}
_INDEX = {ch: i for i, ch in enumerate(_CHARS)}
_UNKNOWN = 720


def _clamp(v, lo, hi):
    return max(lo, min(hi, v))


def text_width(text, size, weight=400, mono=False, spacing=0.0):
    """Estimated width in px of `text`; `spacing` is letter-spacing in px."""
    text = str(text)
    if not text:
        return 0.0
    if mono:
        advances = [MONO_ADVANCE] * len(text)
    else:
        fo = _clamp((size - 14) / 18.0, 0.0, 1.0)
        fw = _clamp((weight - 400) / 200.0, 0.0, 1.0)
        a, b, c, d = _INTER[(400, 14)], _INTER[(400, 32)], _INTER[(600, 14)], _INTER[(600, 32)]
        advances = []
        for ch in text:
            i = _INDEX.get(ch)
            if i is None:
                advances.append(_UNKNOWN / 1000.0)
                continue
            light = a[i] + (b[i] - a[i]) * fo
            heavy = c[i] + (d[i] - c[i]) * fo
            advances.append((light + (heavy - light) * fw) / 1000.0)
    exact = sum(advances) * size
    if mono:
        hinted = sum(math.floor(v * size + 0.5) for v in advances)
    else:
        # The hinter may push a glyph to the next whole pixel, never further.
        hinted = sum(math.ceil(v * size - 0.05) for v in advances)
    gaps = len(text) if spacing >= 0 else len(text) - 1
    return max(exact, hinted) + spacing * gaps


# A name the drawer cuts keeps this many letters at least (#322): «N…» for «Norte» says
# nothing, so a box that cannot hold three letters of a name refuses the drawing instead.
NAME_KEEP = 3


def clip(text, max_w, size, weight=400, mono=False, spacing=0.0, keep=1):
    """`text`, cut with an ellipsis when it is wider than `max_w`; `keep` letters stay at least."""
    text = str(text)
    if text_width(text, size, weight, mono, spacing) <= max_w:
        return text
    while len(text) > keep and text_width(text.rstrip() + "…", size, weight, mono, spacing) > max_w:
        text = text[:-1]
    return text.rstrip(" ,;:·-–") + "…"


def clip_middle(text, max_w, size, weight=400, mono=False, spacing=0.0):
    """`text`, cut in the middle: its start and its end stay, the ellipsis stands for the rest."""
    text = str(text)
    if text_width(text, size, weight, mono, spacing) <= max_w:
        return text
    head, tail = len(text) // 2, len(text) - len(text) // 2
    while head + tail > 2:
        cut = text[:head].rstrip() + "…" + text[len(text) - tail:].lstrip()
        if text_width(cut, size, weight, mono, spacing) <= max_w:
            return cut
        if head >= tail:
            head -= 1
        else:
            tail -= 1
    return text[:1] + "…"


def clip_all(texts, max_w, size, weight=400, mono=False, spacing=0.0, keep=1):
    """Each text cut to its width (a number, or one per text), no two different names alike (#322).

    Names that differ only at the end come out of `clip` as the same text, so the ones that
    collide are cut in the middle instead, where the end that tells them apart stays. When
    even that leaves two alike, the drawing is refused: the names need to be shorter.
    """
    texts = [str(t) for t in texts]
    widths = list(max_w) if isinstance(max_w, (list, tuple)) else [max_w] * len(texts)
    out = [clip(t, w, size, weight, mono, spacing, keep) for t, w in zip(texts, widths)]
    seen = {}
    for i, cut in enumerate(out):
        if cut.endswith("…"):
            seen.setdefault(cut, []).append(i)
    for idx in seen.values():
        if len({texts[i] for i in idx}) > 1:
            for i in idx:
                out[i] = clip_middle(texts[i], widths[i], size, weight, mono, spacing)
    shown = {}
    for i, cut in enumerate(out):
        if cut.endswith("…") and shown.setdefault(cut, i) != i and texts[shown[cut]] != texts[i]:
            raise SpecError(f'the names "{texts[shown[cut]]}" and "{texts[i]}" read the same once cut to fit; give them shorter names')
    return out


def wrap(text, max_w, size, weight=400, max_lines=2):
    """Greedy word wrap into at most `max_lines` lines."""
    words = str(text).split()
    lines, cur = [], ""
    for word in words:
        trial = (cur + " " + word).strip()
        if not cur or text_width(trial, size, weight) <= max_w:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[: max_lines - 1] + [" ".join(lines[max_lines - 1:])]
    return lines


def fit_lines(text, max_w, size, floor, weight=400, max_lines=2, keep=1, middle=False):
    """Wrap, then shrink, then clip: returns (lines, size). `middle` cuts the last line in the middle."""
    while True:
        lines = wrap(text, max_w, size, weight, max_lines)
        if all(text_width(line, size, weight) <= max_w for line in lines) or size <= floor:
            break
        size = max(floor, size - 1)
    last = clip_middle(lines[-1], max_w, size, weight) if middle else clip(lines[-1], max_w, size, weight, keep=keep)
    return [clip(line, max_w, size, weight, keep=keep) for line in lines[:-1]] + [last], size


def name_lines(form, labels, room, size, floor, weight=400):
    """The wrapped names under the columns of `form`, held to what a reader needs (#322).

    A name that is cut keeps three letters, and a box that cannot hold them refuses the
    drawing and says the way out; two different names never come out as the same lines.
    """
    fitted = [fit_lines(lab, room, size, floor, weight, keep=NAME_KEEP) for lab in labels]
    size = min(sz for _lines, sz in fitted)
    lines = [fit_lines(lab, room, size, size, weight, keep=NAME_KEEP)[0] for lab in labels]
    for lab, ls in zip(labels, lines):
        if any(text_width(line, size, weight) > room + 0.5 for line in ls):
            raise SpecError(f'{form}: the name "{lab}" does not fit its column at {size:g} px, the smallest size '
                            f'({room:.0f} px of room); draw it in a wider box, with "bars" in place of "{form}", '
                            'or with fewer categories')
    seen = {}
    for i, ls in enumerate(lines):
        if ls[-1].endswith("…"):
            seen.setdefault(tuple(ls), []).append(i)
    for idx in seen.values():
        if len({labels[i] for i in idx}) > 1:
            for i in idx:
                lines[i] = fit_lines(labels[i], room, size, size, weight, middle=True)[0]
    shown = {}
    for i, ls in enumerate(lines):
        if ls[-1].endswith("…") and shown.setdefault(tuple(ls), i) != i and labels[shown[tuple(ls)]] != labels[i]:
            raise SpecError(f'{form}: the names "{labels[shown[tuple(ls)]]}" and "{labels[i]}" read the same once cut to fit; '
                            'give them shorter names')
    return lines, size


# -- the deck's language (#324) -----------------------------------------------
#
# Every mark and word the drawer writes by itself comes from one of these two tables: the
# decimal and thousands marks, the connector of a range, the tooltip's context line, the
# form's name in the accessible label. The table is the deck's language, chosen as
# assets/kit/stage.js chooses its key list: Portuguese for a lang that starts with pt (pt, pt-BR,
# pt-PT), English for any other. What the author wrote -- labels, `about`, `text`, notes --
# stays as written. The assembler hands the deck's lang to draw(); a spec drawn on its
# own is in the language of a deck that names none, pt-BR.
LANG = "pt-BR"

WORDS = {
    "pt": {
        "decimal": ",", "group": ".",
        "to": "a",                            # «0,75 a 2,00 h»
        "pp": "p.p.",                         # a gap between two percentages, in points
        "lower_phrases": True,                # a column name set mid-sentence goes down
        "of_total": "{p} do total", "total_zero": "o total é zero",
        "above_mean": "acima da média", "below_mean": "abaixo da média", "at_mean": "na média",
        "above_ref": "acima da referência", "below_ref": "abaixo da referência", "at_ref": "na referência",
        "above_named": "acima de {name}", "below_named": "abaixo de {name}", "equal_named": "igual a {name}",
        "series_start": "início da série",
        "no_data": "sem dado", "no_data_context": "a linha se interrompe aqui",
        "from_x": "{d} sobre {x}", "from_previous": "{d} sobre o ponto anterior",
        "same_as_x": "igual a {x}", "same_as_previous": "igual ao ponto anterior",
        "rest": "Restante", "rest_context": "o que falta para 100%",
        "slope_to": "até {end}", "slope_to_second": "até a segunda ponta",
        "slope_since": "desde {end}", "slope_since_first": "desde a primeira ponta",
        "no_change": "sem variação",
        "parts_sum": "soma das {n} parcelas", "and_start": " e do início", "start_point": "o ponto de partida",
        "part_of": "{p} de {whole}",
        "span": "amplitude de {w}", "no_span": "sem amplitude",
        "forms": {
            "bars": "Gráfico de barras", "columns": "Gráfico de colunas", "line": "Gráfico de linha",
            "share": "Gráfico de participação", "slope": "Gráfico de inclinação", "waterfall": "Gráfico em cascata",
            "diverging": "Gráfico divergente", "range": "Gráfico de faixas", "spark": "Minigráfico",
            "area": "Gráfico de área",
        },
        "in_unit": ", em {unit}", "reference": "Referência:", "and": " e ",
        "points": "{n} pontos, de {lo} a {hi}", "from_to": "de {a} para {b}",
    },
    "en": {
        "decimal": ".", "group": ",",
        "to": "to",
        "pp": "pp",
        "lower_phrases": False,
        "of_total": "{p} of total", "total_zero": "the total is zero",
        "above_mean": "above the mean", "below_mean": "below the mean", "at_mean": "at the mean",
        "above_ref": "above the reference", "below_ref": "below the reference", "at_ref": "at the reference",
        "above_named": "above {name}", "below_named": "below {name}", "equal_named": "equal to {name}",
        "series_start": "start of the series",
        "no_data": "no data", "no_data_context": "the line is broken here",
        "from_x": "{d} from {x}", "from_previous": "{d} from the previous point",
        "same_as_x": "same as {x}", "same_as_previous": "same as the previous point",
        "rest": "Rest", "rest_context": "what is left of 100%",
        "slope_to": "to {end}", "slope_to_second": "to the second end",
        "slope_since": "since {end}", "slope_since_first": "since the first end",
        "no_change": "no change",
        "parts_sum": "sum of the {n} parts", "and_start": " and the start", "start_point": "the starting point",
        "part_of": "{p} of {whole}",
        "span": "range of {w}", "no_span": "no range",
        "forms": {
            "bars": "Bar chart", "columns": "Column chart", "line": "Line chart",
            "share": "Share chart", "slope": "Slope chart", "waterfall": "Waterfall chart",
            "diverging": "Diverging chart", "range": "Range chart", "spark": "Sparkline",
            "area": "Area chart",
        },
        "in_unit": ", in {unit}", "reference": "Reference:", "and": " and ",
        "points": "{n} points, from {lo} to {hi}", "from_to": "from {a} to {b}",
    },
}


def words_for(lang):
    """The table of the deck's language: Portuguese for pt, English for any other (#324)."""
    return WORDS["pt" if re.match(r"pt(?![a-z0-9])", str(lang or ""), re.I) else "en"]


# -- numbers -----------------------------------------------------------------

# The most decimals a value is written with when the declaration gives no "decimals": the
# ones of the value written with most, up to this many (#324). Three cut 0.0004 down to
# «0,000» under a bar of its own height.
MAX_DECIMALS = 6
# The most places a declared "decimals" may ask for: a double holds some 15 digits, so more is no precision (#334).
MAX_DECLARED_DECIMALS = 10
# A unit that is a multiplier is glued to the number, as a declared "suffix" is: "46k".
MULTIPLIERS = ("k", "M", "B")

PREFIX_UNITS = {"R$": "R$ ", "US$": "US$ ", "$": "$", "€": "€", "£": "£"}


def _decimals_of(v):
    if isinstance(v, bool) or isinstance(v, int):
        return 0
    if isinstance(v, Decimal):
        return max(0, -v.as_tuple().exponent)
    r = repr(float(v))
    if "e" in r or "." not in r:
        return 0
    return min(MAX_DECIMALS, len(r.split(".")[1]))


def format_number(v, decimals=0, words=WORDS["pt"]):
    """1234.5 -> '1.234,5' in Portuguese and '1,234.5' in English; the minus is the real minus sign."""
    v = float(v)
    s = f"{abs(v):,.{decimals}f}".replace(",", "\x00").replace(".", words["decimal"]).replace("\x00", words["group"])
    is_zero = not any(ch in "123456789" for ch in s)
    return ("−" + s) if (v < 0 and not is_zero) else s


def with_unit(text, unit):
    if not unit:
        return text
    if unit in PREFIX_UNITS:
        return PREFIX_UNITS[unit] + text
    if unit[0] in "%×°":
        return text + unit
    return text + " " + unit


# -- svg ---------------------------------------------------------------------

def esc(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def num(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s


def crisp(v):
    """A coordinate that puts a 1 px line on the pixel grid."""
    return math.floor(v) + 0.5


def seg_hits_box(x0, y0, x1, y1, box, pad=0.0):
    """Does the segment cross the box (Liang-Barsky)?"""
    bx0, by0, bx1, by1 = box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad
    dx, dy = x1 - x0, y1 - y0
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, x0 - bx0), (dx, bx1 - x0), (-dy, y0 - by0), (dy, by1 - y0)):
        if p == 0:
            if q < 0:
                return False
        else:
            r = q / p
            if p < 0:
                if r > t1:
                    return False
                t0 = max(t0, r)
            else:
                if r < t0:
                    return False
                t1 = min(t1, r)
    return t0 <= t1


def spread(wants, gap, lo, hi):
    """Positions as close to `wants` as possible, `gap` apart, within lo..hi."""
    n = len(wants)
    if n == 0:
        return []
    if n > 1:
        gap = min(gap, max(0.0, hi - lo) / (n - 1))
    order = sorted(range(n), key=lambda i: wants[i])
    pos = [wants[i] for i in order]
    clusters = []
    for k in range(n):
        clusters.append([k, 1, pos[k]])
        while len(clusters) > 1:
            a, b = clusters[-2], clusters[-1]
            if a[2] + a[1] * gap <= b[2] + 1e-9:
                break
            cnt = a[1] + b[1]
            start = sum(pos[j] - (j - a[0]) * gap for j in range(a[0], a[0] + cnt)) / cnt
            clusters[-2:] = [[a[0], cnt, start]]
    out = [0.0] * n
    for first, cnt, start in clusters:
        start = _clamp(start, lo, max(lo, hi - (cnt - 1) * gap))
        for j in range(cnt):
            out[first + j] = start + j * gap
    for k in range(1, n):
        out[k] = max(out[k], out[k - 1] + gap)
    out[-1] = min(out[-1], hi)
    for k in range(n - 2, -1, -1):
        out[k] = min(out[k], out[k + 1] - gap)
    res = [0.0] * n
    for k, i in enumerate(order):
        res[i] = out[k]
    return res


def nice_ticks(lo, hi, target=4):
    span = hi - lo
    if span <= 0:
        return [lo]
    raw = span / target
    mag = 10 ** math.floor(math.log10(raw))
    step = mag
    for m in (1, 2, 2.5, 5, 10):
        step = m * mag
        if span / step <= target + 0.5:
            break
    start = math.floor(lo / step + 1e-9) * step
    ticks = []
    v = start
    while v <= hi + step * 1e-6:
        ticks.append(round(v, 10))
        v += step
    if ticks[-1] < hi - step * 1e-6:
        ticks.append(round(ticks[-1] + step, 10))
    return ticks


class Canvas:
    """Collects the SVG pieces and remembers where every text was put."""

    def __init__(self, w, h):
        self.w, self.h = w, h
        self.parts = []
        self.boxes = []      # (x0, y0, x1, y1, text): estimated text boxes
        self.blocks = []     # other boxes a secondary label must keep off
        self.unsaid = {}     # kind of UNSAID -> the names left out, in the order they were (#328)

    def leave_out(self, kind, name):
        """A form gives up a text, or ties it to its mark: the sentence of `kind` will name it."""
        names = self.unsaid.setdefault(kind, [])
        if str(name) not in names:
            names.append(str(name))

    def said(self):
        """One sentence for each kind of thing left out, each naming what was, in double quotes."""
        out = []
        for kind, names in self.unsaid.items():
            one, many, fix = UNSAID[kind]
            quoted = ", ".join(f'"{n}"' for n in names)
            out.append(f"{(one if len(names) == 1 else many).format(quoted)} -- {fix}")
        return out

    def add(self, s):
        self.parts.append(s)

    @staticmethod
    def _tip(tip):
        """tip is (label, value, context): the tooltip's three lines, in that order."""
        if not tip:
            return ""
        label, value, context = tip
        return f' data-tip-label="{esc(label)}" data-tip="{esc(value)}" data-tip-context="{esc(context)}"'

    def rect(self, x, y, w, h, fill, rx=0, tip=None):
        r = f' rx="{num(rx)}"' if rx else ""
        self.add(f'<rect x="{num(x)}" y="{num(y)}" width="{num(max(w, 0))}" height="{num(max(h, 0))}"{r}'
                 f' style="fill:{fill}"{self._tip(tip)}></rect>')

    def frame(self, x, y, w, h, stroke, width=2, opacity=None, tip=None):
        op = f";stroke-opacity:{opacity}" if opacity is not None else ""
        self.add(f'<rect x="{num(x)}" y="{num(y)}" width="{num(max(w, 0))}" height="{num(max(h, 0))}"'
                 f' stroke-width="{num(width)}" style="stroke:{stroke}{op}"'
                 f' pointer-events="all"{self._tip(tip)}></rect>')

    def path(self, d, stroke=None, fill=None, width=1, dash=None, opacity=None, cap=None, tip=None):
        style = []
        if fill:
            style.append(f"fill:{fill}")
        if stroke:
            style.append(f"stroke:{stroke}")
        if opacity is not None:
            style.append(f"stroke-opacity:{opacity}")
        attrs = ""
        if stroke and width != 1:
            attrs += f' stroke-width="{num(width)}"'
        if dash:
            attrs += f' stroke-dasharray="{dash}"'
        if cap:
            attrs += ' stroke-linecap="round" stroke-linejoin="round"'
        self.add(f'<path d="{d}"{attrs} style="{";".join(style)}"{self._tip(tip)}></path>')

    def hline(self, x0, x1, y, stroke, dash=None, opacity=None):
        self.path(f"M{num(x0)} {num(crisp(y))}H{num(x1)}", stroke=stroke, dash=dash, opacity=opacity)

    def vline(self, x, y0, y1, stroke, dash=None, opacity=None):
        self.path(f"M{num(crisp(x))} {num(y0)}V{num(y1)}", stroke=stroke, dash=dash, opacity=opacity)

    def dot(self, cx, cy, r, fill, tip=None):
        self.add(f'<circle cx="{num(cx)}" cy="{num(cy)}" r="{num(r)}" style="fill:{fill}"{self._tip(tip)}></circle>')

    def hit(self, cx, cy, r, tip):
        """An invisible mark: it only carries the tooltip of a point."""
        self.add(f'<circle cx="{num(cx)}" cy="{num(cy)}" r="{num(r)}" fill="none" pointer-events="all"'
                 f'{self._tip(tip)}></circle>')

    @staticmethod
    def box(x, y, w, size, anchor="start"):
        if anchor == "end":
            x0 = x - w
        elif anchor == "middle":
            x0 = x - w / 2.0
        else:
            x0 = x
        return (x0, y - 0.76 * size, x0 + w, y + 0.22 * size)

    def inside(self, box, pad=0.0):
        return box[0] >= -pad and box[1] >= -pad and box[2] <= self.w + pad and box[3] <= self.h + pad

    def free(self, box, pad=3.0):
        """Is the box inside the canvas and clear of every text and block?"""
        if not self.inside(box, 0.5):
            return False
        for b in self.boxes + self.blocks:
            if box[0] < b[2] + pad and b[0] < box[2] + pad and box[1] < b[3] + pad and b[1] < box[3] + pad:
                return False
        return True

    def text(self, x, y, s, size, fill, weight=400, anchor="start", mono=False, spacing=0.0, halo=False,
             soft=False):
        """Draw text with its baseline at y; returns the estimated box.

        The last line of defence of the layout: a text wider than the canvas
        is clipped, a text that would leave the canvas is pushed back in, and
        a `soft` (secondary) text that would touch another one is not drawn.
        """
        s = str(s)
        w = text_width(s, size, weight, mono, spacing)
        if w > self.w - 2:
            s = clip(s, self.w - 2, size, weight, mono, spacing)
            w = text_width(s, size, weight, mono, spacing)
        box = self.box(x, y, w, size, anchor)
        dx = max(0.0, -box[0]) - max(0.0, box[2] - self.w)
        dy = max(0.0, -box[1]) - max(0.0, box[3] - self.h)
        if dx or dy:
            x, y = x + dx, y + dy
            box = (box[0] + dx, box[1] + dy, box[2] + dx, box[3] + dy)
        if soft and not self.free(box, 2):
            self.leave_out("touch", s)
            return None
        self.boxes.append(box + (s,))
        attrs = f' x="{num(x)}" y="{num(y)}" font-size="{num(size)}"'
        if weight != 400:
            attrs += f' font-weight="{weight}"'
        if anchor != "start":
            attrs += f' text-anchor="{anchor}"'
        if spacing:
            attrs += f' letter-spacing="{spacing:.2f}"'
        style = f"fill:{fill}"
        if mono:
            style = "font-family:var(--mono);" + style
        if DEBUG:
            attrs += f' data-est="{w:.1f}"'
        if halo:
            attrs += ' stroke-width="7" stroke-linejoin="round" paint-order="stroke"'
            style += f";stroke:{BG}"
        self.add(f'<text{attrs} style="{style}">{esc(s)}</text>')
        return box

    def audit(self):
        """Layout problems by the estimate: a list of plain sentences."""
        problems = []
        for i, a in enumerate(self.boxes):
            if not self.inside(a[:4], 0.5):
                problems.append(f'text "{a[4]}" leaves the box')
            for b in self.boxes[i + 1:]:
                if a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]:
                    problems.append(f'text "{a[4]}" touches "{b[4]}"')
        return problems


# -- the spec, read ----------------------------------------------------------

def _same(a, b):
    return str(a).strip().casefold() == str(b).strip().casefold()


def _said(v):
    """A value as the JSON the session wrote it -- null, true, "abc" -- and not as Python spells it
    (None, True, 'abc'): an error message quotes what the author typed (#334)."""
    def plain(x):
        return float(x) if isinstance(x, Decimal) else str(x)
    try:
        text = json.dumps(v, ensure_ascii=False, default=plain)
    except (TypeError, ValueError):
        text = str(v)
    return text if len(text) <= 40 else text[:37] + "..."


def _finite(v):
    """A number a coordinate can be made of: not NaN, not Infinity, and not one no float holds (1e999)."""
    try:
        return math.isfinite(float(v))
    except OverflowError:
        return False


def _number(v, where, form=None):
    """A value that must be a finite number. `form` is the chart it stands in, which only line and
    spark may leave a gap in: a null there is a missing point, anywhere else it is refused (#334)."""
    if v is None:
        if form:
            raise SpecError(f"{where}: null is not valid in {form}: only line and spark leave a gap for a missing value "
                            f"-- drop the row")
        raise SpecError(f"{where}: null is not a number -- write the value, or leave it out")
    if isinstance(v, bool) or not isinstance(v, (int, float, Decimal)):
        raise SpecError(f"{where}: expected a number, got {_said(v)}")
    if not _finite(v):
        raise SpecError(f"{where}: {_said(v)} is not a finite number -- write a number, or leave the row out "
                        f"(NaN and Infinity cannot be drawn)")
    return v


def _decimals(declared):
    """The "decimals" a declaration asks for: None, or a whole number from 0 to MAX_DECLARED_DECIMALS."""
    if declared is None:
        return None
    try:
        whole = isinstance(declared, (int, float, Decimal)) and not isinstance(declared, bool) and declared == int(declared)
    except (ValueError, OverflowError):
        whole = False
    if not whole or not 0 <= declared <= MAX_DECLARED_DECIMALS:
        raise SpecError(f'"decimals" is a whole number from 0 to {MAX_DECLARED_DECIMALS}, the places a number is written '
                        f"with; got {_said(declared)}")
    return int(declared)


def _names(spec, key):
    """A list of names the spec gives under `key` ("x", "sides", "columns"): [] when absent."""
    raw = spec.get(key)
    if not raw:
        return []
    if not isinstance(raw, list):
        raise SpecError(f'"{key}" must be a list of names; got {_said(raw)}')
    return [str(x) for x in raw]


def _x_labels(spec, n):
    """`x`: the label of each of the n points of a line or a spark, or none."""
    xs = _names(spec, "x")
    if xs and len(xs) != n:
        raise SpecError(f'"x" has {len(xs)} labels for {n} values')
    return xs


class Plan:
    """The common fields of a spec, and the choices every form shares."""

    def __init__(self, spec, canvas, lang=LANG):
        self.spec = spec
        self.canvas = canvas
        self.words = words_for(lang)
        self.W, self.H = canvas.w, canvas.h
        # How far the box has grown from a small one (0, every size at its floor) to a full
        # one (1, every size at its base): what type_size() interpolates by.
        self.growth = _clamp((min(self.W / 640.0, self.H / 330.0) - 0.6) / 0.4, 0.0, 1.0)
        self.unit = str(spec.get("unit") or "")
        self.suffix = str(spec.get("suffix") or "")
        if self.unit in MULTIPLIERS and not self.suffix:
            # "unit": "k" is what "suffix": "k" means: a multiplier is glued to the number, «46k»,
            # and never set apart from it as a unit is, «46 k» (#324).
            self.unit, self.suffix = "", self.unit
        self.accent_on = spec.get("accent", True) is not False
        declared = spec.get("highlight")
        if declared is None or declared == "":
            self.highlights = []
        elif isinstance(declared, (list, tuple)):
            self.highlights = [str(h) for h in declared]
        else:
            self.highlights = [str(declared)]
        self.decimals = _decimals(spec.get("decimals"))
        self._seen = 0

    def type_size(self, name, factor=1.0):
        base, floor = TYPE[name]
        return round((floor + (base - floor) * self.growth) * factor * 2) / 2.0

    def learn(self, values):
        """Decimals are the most any value was written with, unless declared (up to MAX_DECIMALS).
        A value that even those would write as zero is refused: «0,000000» under a bar is no number."""
        for v in values:
            self._seen = max(self._seen, min(_decimals_of(v), MAX_DECIMALS))
            if self.decimals is None and float(v) != 0 and round(float(v), MAX_DECIMALS) == 0:
                raise SpecError(f'{v} is too small to write with {MAX_DECIMALS} decimals, the most the drawer writes unless '
                                f'"decimals" says more: give the chart a smaller unit, or declare "decimals"')

    def fmt(self, v, unit=True, decimals=None):
        d = self.decimals if self.decimals is not None else self._seen
        if decimals is not None:
            d = decimals
        s = format_number(v, int(d), self.words) + self.suffix
        return with_unit(s, self.unit) if unit else s

    def fmt_ref(self, v, unit=True):
        """A reference keeps its own decimals without lending them to the data."""
        d = self.decimals if self.decimals is not None else min(max(self._seen, _decimals_of(v)), MAX_DECIMALS)
        return self.fmt(v, unit=unit, decimals=d)

    def say(self, key, **parts):
        """A phrase of the deck's language, with its blanks filled."""
        return self.words[key].format(**parts)

    def diff(self, x, places):
        """How far apart two values are, in the chart's unit; between two percentages, in points."""
        if self.unit == "%":
            return f'{self.fmt(x, unit=False, decimals=places)} {self.words["pp"]}'
        return self.fmt(x, decimals=places)

    def between(self, a, b):
        """«a a b»: a prefixed unit, a currency, stands before both numbers; any other, once, after the second."""
        if self.unit in PREFIX_UNITS:
            return f'{self.fmt(a)} {self.words["to"]} {self.fmt(b)}'
        return f'{self.fmt(a, unit=False)} {self.words["to"]} {self.fmt(b)}'

    def mid_sentence(self, name):
        """A column name set after «até» or «desde». Portuguese writes a phrase in lower case there:
        the capital that only opened it goes down («janeiro a outubro de 2026»). A single word, which
        may be a place or a person, and a name with another capital in it, stay as written (#324)."""
        name = str(name)
        if (self.words["lower_phrases"] and len(name.split()) > 1 and name[0].isupper() and name[1:2].islower()
                and not any(ch.isupper() for ch in name[1:])):
            return name[0].lower() + name[1:]
        return name

    def context(self, form, default=None):
        """The sum the tooltip's context line makes: the declared one, or the form's default."""
        allowed = CONTEXTS[form]
        pick = self.spec.get("context")
        if pick is None:
            pick = default or allowed[0]
        elif pick not in allowed:
            raise SpecError(f'"context" of a {form} is ' + " or ".join(f'"{a}"' for a in allowed) + f"; got {_said(pick)}")
        if pick == "reference" and not _references(self.spec):
            raise SpecError('"context": "reference" needs a "reference" to measure against')
        return pick

    def _places(self, v):
        """The decimals a gap of size v is written with: the data's, or one more when those
        round it to zero."""
        d = int(self.decimals if self.decimals is not None else self._seen)
        return min(d + 1, MAX_DECIMALS) if v and round(v, d) == 0 else d

    def gap(self, d, above, below, level):
        """A gap as words: "12 mil acima da média", or `level` when it rounds to nothing."""
        places = self._places(abs(d))
        if round(abs(d), places) == 0:
            return level
        return f"{self.diff(abs(d), places)} {above if d > 0 else below}"

    def signed(self, d):
        """A change with its sign, "+5" or "−2,8"; empty when it rounds to nothing."""
        places = self._places(abs(d))
        if round(abs(d), places) == 0:
            return ""
        return ("+" if d > 0 else "−") + self.diff(abs(d), places)

    def against(self, kind, v, pool, places=None):
        """The context line of the value v among pool, the values of the marks it is one of. `places`
        is the decimals of the percent when the slide writes the same percent itself (the share)."""
        w = self.words
        if kind == "total":
            whole = sum(pool)
            return self.say("of_total", p=_percent(v / whole * 100, w, places)) if whole else w["total_zero"]
        if kind == "mean":
            return self.gap(v - sum(pool) / len(pool), w["above_mean"], w["below_mean"], w["at_mean"])
        if kind == "reference":
            rv, rl = _references(self.spec)[0]
            if rl:
                return self.gap(v - float(rv), self.say("above_named", name=rl), self.say("below_named", name=rl),
                                self.say("equal_named", name=rl))
            return self.gap(v - float(rv), w["above_ref"], w["below_ref"], w["at_ref"])
        raise SpecError(f'"context" {_said(kind)} does not apply here')

    def tones(self, labels, what="label"):
        """'first' for the highlight, 'other' for further highlights, else 'rest'."""
        out = ["rest"] * len(labels)
        for k, h in enumerate(self.highlights):
            hits = [i for i, lab in enumerate(labels) if _same(lab, h)]
            if not hits:
                known = ", ".join(f'"{lab}"' for lab in labels)
                raise SpecError(f'highlight "{h}" matches no {what}; the {what}s are: {known}')
            for i in hits:
                out[i] = "first" if k == 0 else "other"
        return out

    def mark(self, tone, rest=BAR):
        if tone == "first":
            return ACCENT if self.accent_on else INK
        if tone == "other":
            return INK
        return rest

    def ink(self, tone, rest=MUTE):
        """Text colour of a name: the highlight reads in ink."""
        return INK if tone in ("first", "other") else rest

    def tint(self, tone, rest=MUTE):
        """Text colour of a value: the highlight reads in the accent, as its mark does."""
        return self.mark(tone, rest)


def _percent(p, words=WORDS["pt"], places=None):
    """A share in percent: whole from 10 up, one decimal under it -- and one decimal too for a part
    that the whole number would round up to 100%, which only the whole is (the review of #271).
    `places` is the decimals the slide itself writes the percent with, when the form writes them."""
    if places is None:
        places = 0 if abs(p) >= 10 and not (abs(p) < 100 <= round(abs(p))) else 1
    return format_number(p, places, words) + "%"


def _rows(spec, need=("value",)):
    """`data` as a list of dicts; a row may be written [label, value...]."""
    data = spec.get("data")
    if not isinstance(data, list) or not data:
        raise SpecError('"data" must be a non-empty list of rows')
    rows = []
    for i, item in enumerate(data):
        where = f"data[{i}]"
        if isinstance(item, dict):
            row = dict(item)
        elif isinstance(item, (list, tuple)) and len(item) >= 2:
            row = {"label": item[0]}
            rest = list(item[1:])
            if len(rest) == 1:
                row["value"] = rest[0]
            else:
                row["values"] = rest
        else:
            raise SpecError(f'{where}: write a row as {{"label": ..., "value": ...}} or [label, value]')
        if "label" not in row:
            raise SpecError(f'{where}: a row needs a "label"')
        row["label"] = str(row["label"])
        for key in need:
            if key not in row:
                raise SpecError(f'{where} ("{row["label"]}"): missing "{key}"')
        if "value" in row:
            _number(row["value"], where, spec.get("form"))
        if "values" in row:
            if not isinstance(row["values"], (list, tuple)):
                raise SpecError(f'{where}: "values" must be a list')
            for v in row["values"]:
                _number(v, where, spec.get("form"))
        rows.append(row)
    return rows


def _references(spec):
    """`reference` (one) or `references` (several): [(value, label)]."""
    refs = []
    one = spec.get("reference")
    many = spec.get("references") or []
    if not isinstance(many, list):
        raise SpecError('"references" must be a list of {"value": number, "label": "what it is"}; got ' + _said(many))
    for i, r in enumerate(([one] if one else []) + many):
        if not isinstance(r, dict) or "value" not in r:
            raise SpecError('"reference" is written {"value": number, "label": "what it is"}; got ' + _said(r))
        refs.append((_number(r["value"], "reference"), str(r.get("label") or "")))
    return refs


def _top_of_scale(spec, reached):
    """The top of the scale of a bars or columns: the "max" the declaration gives, or the
    largest value it reaches (#323). A scale that stops at the largest value draws a 47% as
    the whole box; a share of a whole declares "max": 100."""
    if spec.get("max") is None:
        return reached
    top = float(_number(spec["max"], '"max"'))
    if top <= 0:
        raise SpecError('"max" is the top of the scale and must be above zero')
    if reached > top:
        raise SpecError(f'"max" is {format_number(top, _decimals_of(spec["max"]))}, and the data reach '
                        f'{format_number(reached, 0 if reached == int(reached) else min(3, _decimals_of(reached)))}: raise "max" to hold every value, or drop it')
    return top


def _round_right(x, y, w, h, r):
    r = min(r, w, h / 2.0)
    return (f"M{num(x)} {num(y)}H{num(x + w - r)}Q{num(x + w)} {num(y)} {num(x + w)} {num(y + r)}"
            f"V{num(y + h - r)}Q{num(x + w)} {num(y + h)} {num(x + w - r)} {num(y + h)}H{num(x)}Z")


def _round_left(x, y, w, h, r):
    r = min(r, w, h / 2.0)
    return (f"M{num(x + w)} {num(y)}H{num(x + r)}Q{num(x)} {num(y)} {num(x)} {num(y + r)}"
            f"V{num(y + h - r)}Q{num(x)} {num(y + h)} {num(x + r)} {num(y + h)}H{num(x + w)}Z")


# -- bars --------------------------------------------------------------------

def _bars(plan):
    c, spec, W, H = plan.canvas, plan.spec, plan.W, plan.H
    rows = _rows(spec)
    n = len(rows)
    labels = [r["label"] for r in rows]
    vals = [float(r["value"]) for r in rows]
    refs = _references(spec)[:1]
    plan.learn([r["value"] for r in rows])
    tones = plan.tones(labels)
    any_hl = any(t != "rest" for t in tones)
    vtxt = [plan.fmt(r["value"]) for r in rows]
    kind = plan.context(spec.get("form"))
    ctx = [plan.against(kind, v, vals) for v in vals]

    f_lab, f_val, f_cap = plan.type_size("label"), plan.type_size("value"), plan.type_size("cap")
    band = round(f_cap * 1.3 + 14) if refs else 0
    area = H - band
    lo = min([0.0] + vals + [float(r[0]) for r in refs])
    hi = _top_of_scale(spec, max([0.0] + vals + [float(r[0]) for r in refs]))
    if hi == lo:
        hi = lo + 1.0

    lab_w = max(text_width(lab, f_lab, 500) for lab in labels)
    side = lab_w + 2.2 * f_lab <= 0.36 * W
    col_max = 0.36 * W
    if not side and area / (n * (1.25 * f_lab + 37) + (n - 1) * 10.0) < 0.85:
        side = True          # no room for a name line over each bar
        col_max = 0.44 * W

    def stacked_fit():
        """Sizes of the stacked layout: the name over its bar, the bars thinned until the gap
        from a bar to the next name is twice the gap from a name to its own bar (#322)."""
        ideal = 1.25 * f_lab + 9 + 28
        q = min(1.0, area / (n * ideal + (n - 1) * 10.0))
        f_l = max(12.0, f_lab * max(q, 0.6))
        f_v = max(12.0, min(f_val, f_l) * (1.0 if q >= 1 else max(q, 0.7)))
        line_h = 1.25 * f_l
        gap1 = max(3.0, 9 * q)
        fit = (area - n * (line_h + gap1) - (n - 1) * 2 * gap1) / n
        return f_l, f_v, line_h, gap1, min(28.0, fit), fit >= 6.0

    if not side and not stacked_fit()[5]:
        side = True          # the bars would have to be thinner than 6 px: the names go beside them
        col_max = 0.44 * W

    def name_ink(i):
        return INK if (tones[i] != "rest" or not any_hl) else MUTE

    def value_ink(i):
        return INK if tones[i] != "rest" else MUTE

    def ref_line(x0, s, cuts=()):
        if not refs:
            return
        rv, rl = refs[0]
        xr = x0 + (float(rv) - 0.0) * s
        # The line is cut behind a label it crosses, 3 px clear of the text (#322).
        y = 2.0
        for y0, y1 in sorted(cuts):
            if y0 - 3 > y:
                c.vline(xr, y, y0 - 3, INK, dash="3 3", opacity=0.75)
            y = max(y, y1 + 3)
        c.vline(xr, y, H, INK, dash="3 3", opacity=0.75)
        txt = (rl + ": " if rl else "") + plan.fmt_ref(rv)
        tw = text_width(txt, f_cap, mono=True, spacing=0.04 * f_cap)
        if xr + 11 + tw <= W:
            c.text(xr + 11, f_cap, clip(txt, W, f_cap, mono=True), f_cap, INK, mono=True, spacing=0.04 * f_cap)
        else:
            txt = clip(txt, xr - 13, f_cap, mono=True, spacing=0.04 * f_cap)
            c.text(xr - 11, f_cap, txt, f_cap, INK, anchor="end", mono=True, spacing=0.04 * f_cap)

    if side:
        # Past the pitch where the bar stops growing (56 px) the rows stop spreading: the rest of
        # the height goes around the block, never between two bars (#323).
        pitch = min(area / n, SIDE_BAR_MAX / SIDE_BAR_FRAC)
        top = band + (area - n * pitch) / 2.0
        f_lab = max(12.0, min(f_lab, pitch / 1.3))
        while f_lab > 15 and max(text_width(lab, f_lab, 500) for lab in labels) + 2.2 * f_lab > col_max:
            f_lab -= 0.5
        f_val = max(12.0, min(f_val, f_lab))
        gap_lab = 2.2 * f_lab
        lab_w = max(text_width(lab, f_lab, 500) for lab in labels)
        labcol = round(min(lab_w + gap_lab, col_max))
        shown = clip_all(labels, labcol - 0.8 * f_lab, f_lab, 500)
        thick = _clamp(pitch * SIDE_BAR_FRAC, 3.0, SIDE_BAR_MAX)
        gapv = 0.7 * f_val
        sp = 0.02 * f_val
        vw = [text_width(t, f_val, mono=True, spacing=sp) for t in vtxt]
        need = (max([w for v, w in zip(vals, vw) if v < 0] + [-gapv]) + gapv
                + max([w for v, w in zip(vals, vw) if v >= 0] + [-gapv]) + gapv + 0.06 * W)
        if labcol + need > W:
            labcol = round(max(0.12 * W, W - need))
            shown = clip_all(labels, labcol - 0.8 * f_lab, f_lab, 500)
        avail = W - labcol

        def layout(s):
            """Where the zero sits and where each value is written, at scale s."""
            left = max([(-v) * s + gapv + w for v, w in zip(vals, vw) if v < 0] + [0.0])
            xr = (float(refs[0][0]) * s) if refs else None
            spots, right = [], 0.0
            for v, w in zip(vals, vw):
                if v < 0:
                    spots.append(None)
                    continue
                x = max(v * s, 4.0) + gapv
                if xr is not None and x - gapv - 3 <= xr <= x + w + 6 and xr + gapv - max(v * s, 4.0) <= 2.5 * gapv:
                    x = xr + gapv        # a short jump over the line; a longer one leaves the label at its bar
                spots.append(x)
                right = max(right, x + w)
            if xr is not None:
                right = max(right, xr + 2)
            return left, right, spots

        s_lo, s_hi = 0.0, avail / (hi - lo)
        for _ in range(48):
            mid = (s_lo + s_hi) / 2.0
            left, right, _spots = layout(mid)
            if left + right <= avail:
                s_lo = mid
            else:
                s_hi = mid
        s = s_lo
        left, right, spots = layout(s)
        x0 = math.floor(labcol + left)
        c.vline(x0 - 1, top, top + n * pitch, RULE_STRONG)
        cuts = []
        for i in range(n):
            cy = top + pitch * (i + 0.5)
            tone = tones[i]
            c.text(0, cy + 0.36 * f_lab, shown[i], f_lab, name_ink(i), weight=500 if tone != "rest" else 400)
            length = max(abs(vals[i]) * s, 4.0)
            tip = (labels[i], vtxt[i], ctx[i])
            if vals[i] < 0:
                c.rect(x0 - 1 - length, cy - thick / 2, length, thick, plan.mark(tone), tip=tip)
                c.text(x0 - 1 - length - gapv, cy + 0.36 * f_val, vtxt[i], f_val, value_ink(i),
                       anchor="end", mono=True, spacing=sp, soft=True)
            else:
                c.rect(x0, cy - thick / 2, length, thick, plan.mark(tone), tip=tip)
                box = c.text(x0 + spots[i], cy + 0.36 * f_val, vtxt[i], f_val, value_ink(i), mono=True, spacing=sp,
                             soft=True)
                if box and refs and box[0] - 3 <= x0 + float(refs[0][0]) * s <= box[2] + 3:
                    cuts.append((box[1], box[3]))
        ref_line(x0, s, cuts)
        return

    # Stacked: the name and the value on a line, the bar under them.
    f_lab, f_val, line_h, gap1, thick, _fits = stacked_fit()
    block = line_h + gap1 + thick
    row_gap = (area - n * block) / (n - 1) if n > 1 else 0.0
    if row_gap > block * 0.6:              # few rows in a tall box: thicker bars, not a void
        thick = min(44.0, thick + (row_gap - block * 0.6))
        block = line_h + gap1 + thick
        row_gap = (area - n * block) / (n - 1)
    # The bars stop growing at 44 px: what is left of the height goes above and below the
    # block, never between two rows (#323).
    row_gap = max(0.0, min(row_gap, block * 0.6))
    used = n * block + (n - 1) * row_gap
    y = band + max(0.0, (area - used) / 2.0)
    s = W / (hi - lo)
    x0 = (0.0 - lo) * s
    if lo < 0:
        c.vline(x0, y, y + used, RULE_STRONG)
    sp = 0
    names = clip_all(labels, [max(W - text_width(t, f_val, mono=True) - 16, 0.3 * W) for t in vtxt], f_lab, 500)
    for i in range(n):
        tone = tones[i]
        name = names[i]
        base = y + line_h * 0.5 + 0.36 * f_lab
        c.text(0, base, name, f_lab, name_ink(i), weight=500 if tone != "rest" else 400)
        c.text(W, base, vtxt[i], f_val, value_ink(i), anchor="end", mono=True, soft=True)
        length = max(abs(vals[i]) * s, 4.0)
        by = y + line_h + gap1
        tip = (labels[i], vtxt[i], ctx[i])
        if vals[i] < 0:
            c.path(_round_left(x0 - length, by, length, thick, 4), fill=plan.mark(tone), tip=tip)
        else:
            c.path(_round_right(x0, by, length, thick, 4), fill=plan.mark(tone), tip=tip)
        y += block + row_gap
    ref_line(x0, s)


# -- columns -----------------------------------------------------------------

def _columns(plan):
    c, spec, W, H = plan.canvas, plan.spec, plan.W, plan.H
    rows = _rows(spec)
    n = len(rows)
    labels = [r["label"] for r in rows]
    vals = [float(r["value"]) for r in rows]
    plan.learn([r["value"] for r in rows])
    tones = plan.tones(labels)
    any_hl = any(t != "rest" for t in tones)
    vtxt = [plan.fmt(r["value"]) for r in rows]
    kind = plan.context(spec.get("form"))
    ctx = [plan.against(kind, v, vals) for v in vals]
    hero = n <= 3

    pad = min(28.0, W * 0.025) if hero else min(16.0, W * 0.014)
    g = 0.19 if hero else 0.4
    colw = (W - 2 * pad) / (n + (n - 1) * g)
    pitch = colw * (1 + g)

    f_lab = plan.type_size("sub")
    lab_room = (W - 2 * pad) if n == 1 else min(pitch - 12, colw + (pad if hero else 2 * pad))
    fitted, f_lab = name_lines("columns", labels, lab_room, f_lab, 12.0)
    n_lines = max(len(lines) for lines in fitted)
    band = 14 + n_lines * 1.3 * f_lab

    if hero:
        f_v, weight, sp_em = min(plan.type_size("hero"), H * 0.2), 600, -0.04
    else:
        f_v, weight, sp_em = plan.type_size("strong"), 500, 0.0
    while f_v > 12 and max(text_width(t, f_v, weight, spacing=sp_em * f_v) for t in vtxt) > (colw if hero else pitch - 8):
        f_v = max(12.0, f_v - 1)       # in steps of one, and never under the 12 px floor (#323)
    vgap = (12 + 0.14 * f_v) if hero else 10.0
    room = 0.76 * f_v + vgap + (6 if hero else 3)

    lo, hi = min([0.0] + vals), _top_of_scale(spec, max([0.0] + vals))
    if hi == lo:
        hi = lo + 1.0
    top = room if hi > 0 else 2.0
    bottom = H - band - (room if lo < 0 else 0.0)
    s = (bottom - top) / (hi - lo)
    zero = top + hi * s
    c.hline(0, W, zero, RULE_STRONG)
    order = sorted(range(n), key=lambda i: tones[i] == "rest")       # the highlight is written first
    for i in order:
        x = pad + i * pitch
        tone = tones[i]
        height = max(abs(vals[i]) * s, 2.0)
        tip = (labels[i], vtxt[i], ctx[i])
        tx, anchor = (x, "start") if hero else (x + colw / 2.0, "middle")
        if vals[i] < 0:
            c.rect(x, zero, colw, height, plan.mark(tone), tip=tip)
            vy = zero + height + vgap + 0.74 * f_v
        else:
            c.rect(x, zero - height, colw, height, plan.mark(tone), tip=tip)
            vy = zero - height - vgap
        c.text(tx, vy, vtxt[i], f_v, plan.tint(tone), weight=weight, anchor=anchor, spacing=sp_em * f_v,
               soft=(tone == "rest"))
        for k, line in enumerate(fitted[i]):
            c.text(tx, H - band + 14 + (k + 0.76) * 1.3 * f_lab, line, f_lab,
                   INK if (tone != "rest" or not any_hl) else MUTE, anchor=anchor, soft=(tone == "rest"))


# -- line --------------------------------------------------------------------

def _series(spec):
    if "series" in spec:
        raw = spec["series"]
        if not isinstance(raw, list) or not raw:
            raise SpecError('"series" must be a non-empty list')
        out = []
        for i, s in enumerate(raw):
            if not isinstance(s, dict) or "values" not in s:
                raise SpecError(f'series[{i}]: write a series as {{"name": ..., "values": [...]}}')
            if not isinstance(s["values"], list):
                raise SpecError(f'series[{i}]: "values" must be a list of numbers; got {_said(s["values"])}')
            out.append({"name": str(s.get("name") or ""), "values": list(s["values"]),
                        "reference": bool(s.get("reference"))})
    elif "values" in spec:
        if not isinstance(spec["values"], list):
            raise SpecError(f'"values" must be a list of numbers; got {_said(spec["values"])}')
        out = [{"name": str(spec.get("name") or ""), "values": list(spec["values"]), "reference": False}]
    else:
        raise SpecError('a line needs "values" (one series) or "series" (several)')
    n = len(out[0]["values"])
    for s in out:
        if len(s["values"]) != n:
            raise SpecError("every series must have the same number of values")
        for v in s["values"]:
            if v is not None:        # a null is a missing point: line and spark leave a gap (#334)
                _number(v, "values")
    if n < 2:
        raise SpecError("a line needs at least two values")
    for s in out:
        if sum(v is not None for v in s["values"]) < 2:
            raise SpecError(f'"values"{" of " + chr(34) + s["name"] + chr(34) if s["name"] else ""} has fewer than two numbers: '
                            f"a line needs two points to join, and a null is no point")
    return out


def _filled(values):
    """The series as floats, each missing point given the value the line would have there: between
    its neighbours, or the nearest number at an end. The layout reads these, so it keeps working
    on numbers; what is drawn skips the missing points (#334)."""
    out = [None if v is None else float(v) for v in values]
    real = [j for j, v in enumerate(out) if v is not None]
    for j, v in enumerate(out):
        if v is None:
            before, after = [k for k in real if k < j], [k for k in real if k > j]
            if before and after:
                a, b = before[-1], after[0]
                out[j] = out[a] + (out[b] - out[a]) * (j - a) / (b - a)
            else:
                out[j] = out[before[-1] if before else after[0]]
    return out


def _runs(n, missing):
    """The stretches of consecutive points that have a value, as index lists: [[0, 1], [3, 4, 5]]."""
    runs, run = [], []
    for j in range(n):
        if j in missing:
            if run:
                runs.append(run)
            run = []
        else:
            run.append(j)
    if run:
        runs.append(run)
    return runs


def _groups(spec):
    """`groups` of a line: [{"label": ..., "count": whole number}], or none."""
    raw = spec.get("groups") or []
    if not isinstance(raw, list) or not all(isinstance(g, dict) for g in raw):
        raise SpecError('"groups" must be a list of {"label": "...", "count": number of points}; got ' + _said(raw))
    for i, g in enumerate(raw):
        count = g.get("count", 0)
        if not isinstance(count, (int, Decimal)) or isinstance(count, bool) or count != int(count) or count < 0:
            raise SpecError(f'groups[{i}]: "count" must be a whole number of points; got {_said(count)}')
    return raw


def _axes(spec):
    """`axes` of a line: {"x": name, "y": name}, as text, or none."""
    raw = spec.get("axes") or {}
    if not isinstance(raw, dict):
        raise SpecError('"axes" must be {"x": "name", "y": "name"}; got ' + _said(raw))
    return {k: str(raw[k]) for k in ("x", "y") if raw.get(k)}


def _line(plan):
    c, spec, W, H = plan.canvas, plan.spec, plan.W, plan.H
    series = _series(spec)
    m, n = len(series), len(series[0]["values"])
    multi = m > 1
    xs = _x_labels(spec, n)
    refs = _references(spec)
    groups = _groups(spec)
    if groups and sum(int(g.get("count", 0)) for g in groups) != n:
        raise SpecError(f'the "count" of the groups must add up to the {n} values')
    axes = _axes(spec)
    area = bool(spec.get("area"))
    plan.learn([v for s in series for v in s["values"] if v is not None])
    vals = [_filled(s["values"]) for s in series]
    gaps = [{j for j, v in enumerate(s["values"]) if v is None} for s in series]
    runs = [_runs(n, g) for g in gaps]
    names = [s["name"] for s in series]

    # What is highlighted: a series when there are several, a point when one.
    hp = None
    if multi:
        tones = plan.tones(names, "series")
        point = spec.get("highlight_point")
        if point is not None:
            hits = [j for j, x in enumerate(xs) if _same(x, point)]
            if not hits:
                raise SpecError(f'highlight_point "{point}" matches no "x" label')
            hp = hits[0]
        hs = tones.index("first") if "first" in tones else None
    else:
        tones = ["rest"]
        hs = 0
        if plan.highlights:
            if not xs:
                raise SpecError('to highlight a point, give the "x" labels and name one of them')
            ptones = plan.tones(xs, "x label")
            hp = ptones.index("first")

    if hp is not None and hp in gaps[hs if hs is not None else 0]:
        raise SpecError(f'the highlighted point "{xs[hp]}" is a missing point (null): highlight one that has a value')

    f_tick, f_pt, f_lab, f_cap = plan.type_size("tick"), plan.type_size("strong"), plan.type_size("label"), plan.type_size("note")
    f_hero = plan.type_size("hero", 80 / 72.0)
    accent = ACCENT if plan.accent_on else INK

    ptxt = ["" if v is None else plan.fmt(v) for v in series[0]["values"]]
    pw = [text_width(t, f_pt, 500) for t in ptxt]
    labeled = (not multi) and n <= 8 and max(pw) + 14 <= (W * 0.86) / (n - 1)

    has_band = bool(xs) or bool(groups) or bool(axes.get("x"))
    bottom = round(f_tick * 2.67) if has_band else 6
    base = H - bottom
    half_x = max([text_width(x, f_tick, mono=True) for x in xs] + [0.0]) / 2.0
    if labeled:
        inset_l = inset_r = max(0.07 * W, max(pw) / 2.0 + 4, half_x + 2)
    else:
        inset_l = inset_r = max(0.035 * W, 10.0)
    if axes.get("y"):
        inset_l = max(inset_l, text_width(axes["y"], f_cap, mono=True) + 12)
        inset_r = max(0.05 * W, 12.0)

    flat = [v for vs in vals for v in vs] + [float(r[0]) for r in refs]
    lo, hi = min(flat), max(flat)
    zero_based = spec.get("from_zero", True) is not False
    if zero_based:
        lo, hi = min(lo, 0.0), max(hi, 0.0)
    if hi == lo:
        hi = lo + 1.0
    foot = 0.0 if zero_based else 0.12
    lift = 0.0       # px kept free under the lowest value, when a value would otherwise find no place (#322)

    def geom(top, gutter=0.0):
        x0, x1 = inset_l, W - inset_r - gutter
        X = [x0 + j * (x1 - x0) / (n - 1) for j in range(n)]
        plot_h = (base - top) * (1 - foot) - lift

        def Y(v):
            return top + (hi - v) / (hi - lo) * plot_h
        return X, Y

    def segments(X, Y):
        segs = []
        for vs, run in zip(vals, runs):
            for part in run:
                for j in part[:-1]:
                    segs.append((X[j], Y(vs[j]), X[j + 1], Y(vs[j + 1])))
        return segs

    def clear(box, segs, pad):
        return not any(seg_hits_box(a, b, cc, d, box, pad) for a, b, cc, d in segs)

    y_cap = None
    if axes.get("y"):
        y_cap = (inset_l - 6, f_cap + 1, clip(str(axes["y"]), inset_l - 6, f_cap, mono=True))
        c.blocks.append(c.box(y_cap[0], y_cap[1], text_width(y_cap[2], f_cap, mono=True), f_cap, "end"))

    # -- choose the head room: the smallest that lets the highlight be written
    hero_txt = None
    hero_at = None
    if labeled:
        tops = [0.76 * f_pt + 22 + 4]
        if hp is not None:
            hero_txt = str(spec.get("highlight_label") or ptxt[hp])
            hero_sp = -0.044 * f_hero
            hero_w = text_width(hero_txt, f_hero, 600, spacing=hero_sp)
            tops.append(0.76 * f_hero + 36)
    elif multi:
        tops = [max(14.0, 0.085 * H)]
    else:
        tops = [max(0.76 * f_lab + 30, 0.14 * H) if hp is not None else max(12.0, 0.06 * H)]

    def reach(X, Y, xa, xb):
        """Highest and lowest y the line touches between xa and xb."""
        vs = vals[0]
        ys = [Y(vs[j]) for j in range(n) if xa <= X[j] <= xb]
        for xq in (xa, xb):
            t = (_clamp(xq, X[0], X[-1]) - X[0]) / (X[1] - X[0])
            j = min(int(t), n - 2)
            ys.append(Y(vs[j]) + (Y(vs[j + 1]) - Y(vs[j])) * (t - j))
        return min(ys), max(ys)

    def hero_spots(X, Y, size, w):
        """Places for the big number, best first: over the line, by the point."""
        x, y = X[hp], Y(vals[0][hp])
        dx, r = 30.0 * size / 80.0, 9.0 * f_pt / 21.0
        hang = 10.0 if not any(ch in hero_txt for ch in ",;gjpqyç$") else 8 + 0.16 * size
        # The places the other points' numbers take above them: the big number stays out of
        # their way, so no neighbour has to go under the line (#322).
        segs_h = segments(X, Y)
        held = [hb for hb in (c.box(X[j], Y(vals[0][j]) - 22 * f_pt / 24.0, pw[j], f_pt, "middle")
                              for j in range(n) if j != hp) if hb[1] >= 0 and clear(hb, segs_h, 3)]

        def apart(b):
            return not any(hb[0] < b[2] + 4 and b[0] < hb[2] + 4 and hb[1] < b[3] + 4 and b[1] < hb[3] + 4 for hb in held)
        found = []
        tries = [("end", x - dx), ("middle", _clamp(x, w / 2 + 2, W - w / 2 - 2)), ("end", W - 2.0),
                 ("start", x + dx), ("start", 2.0)]
        for rank, (anchor, ax) in enumerate(tries):
            b = c.box(ax, 0, w, size, anchor)
            if b[0] < 1.5 or b[2] > W - 1.5:
                continue
            high, low = reach(X, Y, b[0] - 6, b[2] + 6)
            over = b[0] - r <= x <= b[2] + r
            by = min(high - hang, y - r - 12) if over else high - hang
            if by - 0.76 * size >= 0 and c.free((b[0], by - 0.76 * size, b[2], by + 2), 3) \
                    and apart((b[0], by - 0.76 * size, b[2], by + 0.22 * size)):
                found.append((abs(y - by) + 6 * rank, anchor, ax, by))
            by = (max(low + 10, y + r + 12) if over else low + 10) + 0.74 * size
            if by + 2 <= base - 2 and c.free((b[0], by - 0.76 * size, b[2], by + 2), 3) \
                    and apart((b[0], by - 0.76 * size, b[2], by + 0.22 * size)):
                found.append((abs(by - 0.74 * size - y) + 6 * rank + 0.3 * size, anchor, ax, by))
        return sorted(found)

    hero_init = (f_hero, hero_sp, hero_w) if (labeled and hp is not None) else None

    def place_hero():
        """The head room and the highlight's place, at the geometry as it stands."""
        nonlocal f_hero, hero_sp, hero_w, hero_at
        top = tops[0]
        if labeled and hp is not None:
            f_hero, hero_sp, hero_w = hero_init
            hero_at = None
            for shrink in (1.0, 0.8, 0.64, 0.5):
                size = max(f_pt * 1.2, f_hero * shrink)
                w = text_width(hero_txt, size, 600, spacing=-0.044 * size)
                for t in ([tops[0]] if shrink < 1 else []) + [0.76 * size + 36]:
                    found = hero_spots(*geom(t), size, w)
                    if found:
                        top, hero_at = t, found[0][1:]
                        f_hero, hero_sp, hero_w = size, -0.044 * size, w
                        break
                if hero_at:
                    break
            if not hero_at:
                top = 0.76 * f_hero + 36
                X, Y = geom(top)
                hero_at = ("middle", _clamp(X[hp], hero_w / 2 + 2, W - hero_w / 2 - 2), 0.76 * f_hero + 2)
        return top

    top = place_hero()

    # -- several series: where the names go decides the right gutter
    f_ser = f_lab
    name_w = [text_width(nm, f_ser) for nm in names] if multi else []
    ends = None
    if multi and any(names):
        gutter = min(max(name_w) + 16, 0.24 * W)
        X, Y = geom(top, gutter)
        wants = [Y(vs[-1]) for vs in vals]
        gap = 1.2 * f_ser
        while gap * (m - 1) > (base - top) and f_ser > 12:
            f_ser = max(12.0, f_ser - 1)
            gap = 1.2 * f_ser
        got = spread(wants, gap, top + 0.3 * f_ser, base - 0.6 * f_ser)
        ends = (gutter, got)
        if m <= 4 and max(abs(a - b) for a, b in zip(got, wants)) > 0.45 * f_ser:
            ends = None      # the ends run together: the names go inside the plot
    gutter = ends[0] if ends else 0.0
    X, Y = geom(top, gutter)
    segs = segments(X, Y)
    pitch = X[1] - X[0]

    def place_values(X, Y, segs):
        """Where each point's number is written, as {point: baseline} (#322).

        One side for the whole series: every number above its point, else every number below,
        at the nearest distance where all of them fit; only when no single side holds them does
        each point take the first place that fits. A point with no place is missing. The second
        value says whether the numbers all stand on one side.
        """
        k = f_pt / 24.0
        mark_b, mark_t = len(c.blocks), len(c.boxes)
        if hp is not None:        # the highlight is not drawn yet: its dot and its number still take room
            y = Y(vals[0][hp])
            c.blocks.append((X[hp] - 9 * k, y - 9 * k, X[hp] + 9 * k, y + 9 * k))
            anchor, hx, hy = hero_at
            c.boxes.append(c.box(hx, hy, hero_w, f_hero, anchor) + (hero_txt,))
        try:
            def spot(j, below, off):
                y = Y(vals[0][j])
                by = y + off + 0.72 * f_pt if below else y - off
                box = c.box(X[j], by, pw[j], f_pt, "middle")
                return by if (box[3] <= base - 2 and c.free(box, 4) and clear(box, segs, 3)) else None
            others = [j for j in range(n) if j != hp and j not in gaps[0]]
            rungs = (22 * k, 28 * k, 34 * k)
            for below in (False, True):
                for off in rungs:
                    got = {j: spot(j, below, off) for j in others}
                    if all(by is not None for by in got.values()):
                        return got, True
            got = {}
            for j in others:
                for below in (False, True):
                    by = next((b for b in (spot(j, below, off) for off in rungs) if b is not None), None)
                    if by is not None:
                        got[j] = by
                        break
            return got, False
        finally:
            del c.blocks[mark_b:]
            del c.boxes[mark_t:]

    written = {}
    if labeled:
        written, one_side = place_values(X, Y, segs)
        if not one_side and lift == 0.0:
            # No single side holds the numbers: keep a line of room under the lowest value and lay
            # the line out again; the second layout stays only if it does better than the first.
            lift = 22 * f_pt / 24.0 + 0.94 * f_pt + 4
            top2 = place_hero()
            X2, Y2 = geom(top2, gutter)
            segs2 = segments(X2, Y2)
            written2, one_side2 = place_values(X2, Y2, segs2)
            if one_side2 or len(written2) > len(written):
                top, X, Y, segs, written, pitch = top2, X2, Y2, segs2, written2, X2[1] - X2[0]
            else:
                lift = 0.0
                top = place_hero()

    # -- frame
    if area:
        k = hs if hs is not None else 0
        for part in runs[k]:
            d = "M" + "L".join(f"{num(X[j])} {num(Y(vals[k][j]))}" for j in part)
            c.path(d + f"V{num(Y(max(lo, 0.0)) if lo < 0 else base)}H{num(X[part[0]])}Z", fill=SURFACE_UP)
    if axes.get("y"):
        c.path(f"M{num(crisp(X[0]))} {num(min(top - 6, 2 * f_cap))}V{num(crisp(base))}H{num(W - inset_r + 6)}",
               stroke=RULE_STRONG)
    else:
        c.hline(0, W, base, RULE_STRONG if lo >= 0 else RULE)
    if lo < 0 < hi:
        c.hline(X[0], X[-1], Y(0.0), RULE_STRONG)
    bounds = []
    if groups:
        j = 0
        for g in groups[:-1]:
            j += int(g.get("count", 0))
            bounds.append((X[j - 1] + X[j]) / 2.0)
        for bx in bounds:
            c.vline(bx, max(0, top - 0.1 * H), base, RULE)
    for rv, _rl in refs:
        c.hline(X[0], X[-1], Y(float(rv)), RULE_STRONG, dash="5 6")

    # -- the lines
    order = [i for i in range(m) if i != hs] + ([hs] if hs is not None else [])
    for i in order:
        # One stroke for each stretch that has values: a missing point breaks the line (#334).
        d = "".join("M" + "L".join(f"{num(X[j])} {num(Y(vals[i][j]))}" for j in part) for part in runs[i] if len(part) > 1)
        alone = [part[0] for part in runs[i] if len(part) == 1]      # a point with no neighbour is a dot, not a stroke
        if multi:
            is_hl = tones[i] != "rest"
            stroke = accent if tones[i] == "first" else (INK if tones[i] == "other" else DATA2)
            width = 3 if is_hl else 2
            if d:
                c.path(d, stroke=stroke, width=width, cap=True, dash="5 6" if series[i]["reference"] else None)
        else:
            stroke, width = INK, 3 if n <= 20 else 2.5
            if d:
                c.path(d, stroke=stroke, width=width, cap=True)
        for j in alone:
            c.dot(X[j], Y(vals[i][j]), width, stroke)

    ty = base + round(f_tick * 1.87)
    if axes.get("x"):
        c.text(W - inset_r + 6, ty - 3, str(axes["x"]), f_cap, MUTE, anchor="end", mono=True)
    if y_cap:
        c.text(y_cap[0], y_cap[1], y_cap[2], f_cap, MUTE, anchor="end", mono=True)

    kind = plan.context("line")

    def tip_of(i, j):
        where = xs[j] if xs else str(j + 1)
        label = f"{names[i]} · {where}" if (multi and names[i]) else where
        if j in gaps[i]:
            return (label, plan.words["no_data"], plan.words["no_data_context"])
        return (label, plan.fmt(series[i]["values"][j]), _along(plan, kind, vals[i], j, xs, gaps[i]))

    # -- points and what is written at them
    if labeled:
        k = f_pt / 24.0
        for j in range(n):
            y = Y(vals[0][j])
            if j in gaps[0]:
                c.hit(X[j], y, _clamp(pitch / 2.0, 3.0, 12.0), tip_of(0, j))
            elif j == hp:
                c.dot(X[j], y, 9 * k, accent, tip=tip_of(0, j))
                c.blocks.append((X[j] - 9 * k, y - 9 * k, X[j] + 9 * k, y + 9 * k))
            else:
                c.dot(X[j], y, 6 * k, INK, tip=tip_of(0, j))
        if hp is not None:
            anchor, hx, hy = hero_at
            c.text(hx, hy, hero_txt, f_hero, accent, weight=600, anchor=anchor, spacing=hero_sp)
        for j in range(n):
            if j in gaps[0]:
                continue
            if j in written:
                c.text(X[j], written[j], ptxt[j], f_pt, MUTE, weight=500, anchor="middle")
            elif j != hp:
                c.leave_out("point", xs[j] if xs else str(j + 1))
    else:
        r_hit = _clamp(pitch / 2.0, 3.0, 12.0)
        for i in range(m):
            for j in range(n):
                c.hit(X[j], Y(vals[i][j]), r_hit, tip_of(i, j))
        if hp is not None and hs is not None:
            x, y = X[hp], Y(vals[hs][hp])
            r = 7.0 * _clamp(f_lab / 19.0, 0.75, 1.0)
            c.dot(x, y, r, accent, tip=tip_of(hs, hp))
            c.blocks.append((x - r - 2, y - r - 2, x + r + 2, y + r + 2))
            keep_off = (x - r - 16, y - r - 12, x + r + 16, y + r + 12)     # only the highlight is named by the dot
            if not multi:
                note = str(spec.get("highlight_label") or
                           ((xs[hp] + ": ") if xs else "") + ptxt[hp])
                note = clip(note, W - 8, f_lab, 500)
                w = text_width(note, f_lab, 500)
                nx = _clamp(x, w / 2 + 2, W - w / 2 - 2)
                spots = [(nx, y - r - 9), (nx, y + r + 9 + 0.74 * f_lab)]
                best, fits = spots[0], False
                for sx, sy in spots:
                    box = c.box(sx, sy, w, f_lab, "middle")
                    if box[1] >= 0 and box[3] <= base - 2 and clear(box, segs, 3) and c.free(box, 3):
                        best, fits = (sx, sy), True
                        break
                c.text(best[0], best[1], note, f_lab, accent, weight=500, anchor="middle", halo=True, soft=not fits)

    # -- names of the series
    if multi and any(names):
        def name_ink(i):
            return accent if tones[i] == "first" else (INK if tones[i] == "other" else MUTE)

        if ends:
            for i in order[::-1]:
                if not names[i]:
                    continue
                ly = ends[1][i]
                txt = clip(names[i], gutter - 14, f_ser)
                if abs(ly - Y(vals[i][-1])) > 3:
                    c.path(f"M{num(X[-1] + 3)} {num(Y(vals[i][-1]))}L{num(X[-1] + 10)} {num(ly)}", stroke=RULE_STRONG)
                c.text(X[-1] + 14, ly + 0.36 * f_ser, txt, f_ser, name_ink(i))
        else:
            # The ends run together: write each name inside the plot, where
            # its line is farthest from the others and nothing is crossed.
            for i in order[::-1]:
                if not names[i]:
                    continue
                if i != hs and hp is not None and hs is not None and keep_off not in c.blocks:
                    c.blocks.append(keep_off)
                w = text_width(names[i], f_ser)
                gap = 0.55 * f_ser
                spots = []
                if i == hs and hp is not None:
                    x, y = X[hp], Y(vals[i][hp])
                    spots += [("start", x + 14, y + 0.36 * f_ser), ("start", x + 14, y + 0.7 * f_ser),
                              ("start", x + 16, y + 1.0 * f_ser), ("start", x + 14, y - 0.2 * f_ser),
                              ("end", x - 14, y - 0.1 * f_ser)]

                def clearance(j, i=i):
                    return min([abs(Y(vals[i][j]) - Y(vals[o][j])) for o in range(m) if o != i] or [0.0])
                picks = sorted(range(1, n - 1), key=lambda j: (-round(clearance(j) / 4.0), abs(j - n / 2.0)))
                step = max(1, len(picks) // 14)
                for j in picks[::step]:
                    x, y = X[j], Y(vals[i][j])
                    spots += [("start", x + gap, y + gap + 0.74 * f_ser), ("end", x - gap, y - gap),
                              ("start", x + gap, y - gap), ("end", x - gap, y + gap + 0.74 * f_ser)]
                for anchor, sx, sy in spots:
                    box = c.box(sx, sy, w, f_ser, anchor)
                    if box[3] <= base - 2 and box[1] >= 0 and c.free(box, 4) and clear(box, segs, 3):
                        c.text(sx, sy, names[i], f_ser, name_ink(i), anchor=anchor)
                        break
                else:
                    c.leave_out("series", names[i])

    # -- reference captions: the corner where the fewest lines pass
    for rv, rl in refs:
        txt = (rl + ": " if rl else "") + plan.fmt_ref(rv)
        txt = clip(txt, X[-1] - X[0], f_cap, mono=True)
        w = text_width(txt, f_cap, mono=True)
        y = Y(float(rv))
        spots = [("end", X[-1], y - 7), ("start", X[0], y - 7),
                 ("end", X[-1], y + 7 + 0.74 * f_cap), ("start", X[0], y + 7 + 0.74 * f_cap)]
        scored = []
        for anchor, sx, sy in spots:
            box = c.box(sx, sy, w, f_cap, anchor)
            hits = sum(1 for a, b, cc, d in segs if seg_hits_box(a, b, cc, d, box, 2))
            blocked = 0 if (c.free(box, 2) and box[3] <= base - 1) else 1000
            scored.append((hits + blocked, len(scored), anchor, sx, sy))
        score, _k, anchor, sx, sy = min(scored)
        if score < 1000:
            c.text(sx, sy, txt, f_cap, MUTE, anchor=anchor, mono=True, halo=True)

    # -- the band under the axis
    if groups:
        edges = [X[0] - pitch / 2.0] + bounds + [X[-1] + pitch / 2.0]
        for g, a, b in zip(groups, edges, edges[1:]):
            lab = str(g.get("label") or "")
            if not lab:
                continue
            a2, b2 = max(a, 0.0), min(b, float(W))
            lab = clip(lab, b2 - a2 - 10, f_cap, mono=True)
            box = c.box((a2 + b2) / 2.0, ty, text_width(lab, f_cap, mono=True), f_cap, "middle")
            if len(lab) > 1 and c.free(box, 3):
                c.text((a2 + b2) / 2.0, ty, lab, f_cap, MUTE, anchor="middle", mono=True)
    elif xs and spec.get("ticks", True) is not False:
        need = 2 * half_x + 14
        step = max(1, int(math.ceil(need / pitch)))
        # Prefer a step that lands on the last point too (0, 20, ... 100).
        for cand in range(step, min(2 * step, n - 1) + 1):
            if (n - 1) % cand == 0:
                step = cand
                break
        picks = ([hp] if (hp is not None and not multi) else []) + list(range(0, n, step))
        if (n - 1) % step:
            picks.insert(1 if picks and picks[0] == hp else 0, n - 1)
        seen = set()
        for j in picks:
            if j in seen:
                continue
            seen.add(j)
            w = text_width(xs[j], f_tick, mono=True)
            x = _clamp(X[j], w / 2.0 + 1, W - w / 2.0 - 1)
            box = c.box(x, ty, w, f_tick, "middle")
            if c.free(box, 5):
                c.text(x, ty, xs[j], f_tick, INK if (j == hp and not multi) else MUTE, anchor="middle", mono=True)


# -- share -------------------------------------------------------------------

def _along(plan, kind, vals, j, xs, missing=()):
    """The context line of point j of a series: against the series' own values, the points that
    have one, and the change against the last of them before it (#334)."""
    real = [k for k in range(len(vals)) if k not in missing]
    if kind != "change":
        return plan.against(kind, vals[j], [vals[k] for k in real])
    before = [k for k in real if k < j]
    if not before:
        return plan.words["series_start"]
    p = before[-1]
    d = plan.signed(vals[j] - vals[p])
    if d:
        return plan.say("from_x", d=d, x=xs[p]) if xs else plan.say("from_previous", d=d)
    return plan.say("same_as_x", x=xs[p]) if xs else plan.words["same_as_previous"]


# A share in "%" whose parts add up to 100 within this much is complete: data rounded to
# whole or tenth percents sums to 99 or 101 (#323).
SHARE_ROUNDING = 1.0
# The part a share in "%" draws for what its data leave of 100: no name on the slide, and
# its name and its context line in the tooltip (WORDS: "rest" and "rest_context").
# How high above its baseline the ink of a big number rises, in em: the digits stay under
# 0.76, the «$» of "R$" and "US$" goes to 0.83 (#323).
INK_RISE = 0.76
INK_RISE_DOLLAR = 0.84


def _share_rest(spec):
    """What a share written in "%" leaves of the whole, or 0.0: the parts add up to 100, or to
    a bit more or less than that by the rounding of the data. More than that is no share of one
    whole (#323)."""
    if str(spec.get("unit") or "") != "%":
        return 0.0
    total = sum(float(r["value"]) for r in _rows(spec))
    rest = 100.0 - total
    if rest < -SHARE_ROUNDING:
        raise SpecError(f'a share in "%" adds up to {format_number(total, 0 if total == int(total) else 1)}, more than 100: its parts are the parts of one '
                        'whole -- for answers that overlap (a multiple-choice survey) draw "bars", and for counts drop the "%" '
                        'unit and let the drawer work the percentages out')
    return round(rest, 6) if rest > SHARE_ROUNDING else 0.0


def _share(plan):
    c, spec, W, H = plan.canvas, plan.spec, plan.W, plan.H
    rows = _rows(spec)
    n = len(rows)
    labels = [r["label"] for r in rows]
    vals = [float(r["value"]) for r in rows]
    if min(vals) < 0:
        raise SpecError("a share takes no negative value")
    total = sum(vals)
    if total <= 0:
        raise SpecError("the values of a share must add up to more than zero")
    plan.learn([r["value"] for r in rows])
    tones = plan.tones(labels)
    in_pct = plan.unit == "%"
    big = [plan.fmt(r["value"]) for r in rows]
    pct = ["" if in_pct else format_number(v / total * 100, 1, plan.words) + "%" for v in vals]
    kind = plan.context("share", default="mean" if in_pct else None)
    rest = _share_rest(spec)
    ctx = [plan.against(kind, v, vals + [rest] if kind == "total" else vals, places=1) for v in vals]
    if rest:
        # The data leave part of the 100% unsaid: it is drawn, with no name, as what is left (#323).
        labels, vals, tones = labels + [""], vals + [rest], tones + ["rest"]
        big, pct, ctx = big + [plan.fmt(rest)], pct + [""], ctx + [plan.words["rest_context"]]
        total, n = 100.0, n + 1

    gap = 3.0
    widths = [(W - gap * (n - 1)) * v / total for v in vals]
    xs, x = [], 0.0
    for w in widths:
        xs.append(x)
        x += w + gap

    f_big, f_lab, f_pct = min(plan.type_size("hero"), H * 0.27), plan.type_size("sub"), plan.type_size("tick")
    sp_pct = 0.04 * f_pct
    rise = INK_RISE_DOLLAR if any("$" in t for t in big) else INK_RISE
    def pad():
        """The gap between two parts' texts: half the number's size at least (#322), 18 px at the least."""
        return max(18.0, 0.6 * f_big)

    shown = set(range(n))           # the parts written at all
    named = set(range(n))           # of those, the parts that keep their name and percent
    victims = sorted(range(n), key=lambda i: (tones[i] != "rest", vals[i]))

    def number_w(i):
        return text_width(big[i], f_big, 600, spacing=-0.04 * f_big)

    def need(i):
        if i not in named:
            return number_w(i)
        return max(number_w(i), text_width(labels[i], f_lab), text_width(pct[i], f_pct, mono=True, spacing=sp_pct))

    # Shrink, then let the smallest unhighlighted parts go of their name and percent, then shrink
    # the numbers to the size of a value, and only then take a whole part off the slide (#323).
    while sum(need(i) for i in shown) + pad() * (len(shown) - 1) > W:
        if f_big > 26 or f_lab > 13:
            f_big, f_lab = max(26.0, f_big * 0.92), max(13.0, f_lab * 0.96)
            continue
        wide = next((i for i in victims if i in shown and i in named and need(i) > number_w(i)), None)
        if wide is not None:
            named.discard(wide)     # its number stays, tied to the part; name and percent keep the tooltip
            continue
        if f_big > 20:
            f_big = max(20.0, f_big - 2)
            continue
        victim = next((i for i in victims if i in shown), None)
        if victim is None or len(shown) == 1:
            break
        shown.discard(victim)       # the smallest unhighlighted part keeps only its tooltip

    def rows_y():
        big_base = rise * f_big + 1
        lab_base = big_base + 0.136 * f_big + 8 + 1.02 * f_lab
        bar_top = lab_base + 0.28 * f_lab + 18
        below = 0.0 if in_pct else 14 + 1.35 * f_pct
        return big_base, lab_base, bar_top, H - bar_top - below

    big_base, lab_base, bar_top, bar_h = rows_y()
    while bar_h < min(28.0, H * 0.18) and f_big > 20:
        f_big -= 2
        big_base, lab_base, bar_top, bar_h = rows_y()
    bar_h = max(bar_h, 6.0)

    def called(i):
        return labels[i] or plan.words["rest"]
    for i in range(n):
        if i not in shown:
            c.leave_out("part", called(i))
        elif i not in named and (labels[i] or pct[i]):
            c.leave_out("named", called(i))

    idx = sorted(shown)
    gap_t = pad()
    pos, cur = {}, 0.0
    for i in idx:
        pos[i] = max(xs[i], cur)
        cur = pos[i] + need(i) + gap_t
    limit = float(W)
    for i in reversed(idx):
        pos[i] = max(0.0, min(pos[i], limit - need(i)))
        limit = pos[i] - gap_t

    rest_fill = [DATA2, BAR, DIM]
    k = 0
    for i in range(n):
        if i == n - 1 and rest:
            fill = DIM                  # what the data leave unsaid is the quietest part
        elif tones[i] == "rest":
            fill = rest_fill[k % 3]
            k += 1
        else:
            fill = plan.mark(tones[i])
        tip = (labels[i] or plan.words["rest"], big[i], ctx[i])
        c.rect(xs[i], bar_top, max(widths[i], 1.0), bar_h, fill, tip=tip)
    for i in idx:
        tone = tones[i]
        if pos[i] > xs[i] + max(widths[i], 1.0) - 4 or pos[i] < xs[i] - 4:
            # The text could not sit over its part: a hairline ties them, and the author is told.
            c.leave_out("tied", called(i))
            c.path(f"M{num(pos[i] + 1)} {num(bar_top - 13)}L{num(xs[i] + widths[i] / 2.0)} {num(bar_top - 2)}",
                   stroke=RULE_STRONG)
        c.text(pos[i], big_base, big[i], f_big, plan.tint(tone), weight=600, spacing=-0.04 * f_big)
        if i in named and labels[i]:
            c.text(pos[i], lab_base, clip(labels[i], W - pos[i], f_lab), f_lab, plan.ink(tone))
        if pct[i] and i in named:
            c.text(pos[i], bar_top + bar_h + 14 + 0.95 * f_pct, pct[i], f_pct, plan.ink(tone), mono=True, spacing=sp_pct)


# -- slope -------------------------------------------------------------------

def _slope(plan):
    c, spec, W, H = plan.canvas, plan.spec, plan.W, plan.H
    rows = _rows(spec, need=("values",))
    n = len(rows)
    for r in rows:
        if len(r["values"]) != 2:
            raise SpecError(f'slope: "{r["label"]}" needs exactly two values (before, after); use "line" for more')
    cols = _names(spec, "columns")
    if cols and len(cols) != 2:
        raise SpecError('"columns" names the two moments: ["before", "after"]')
    refs = _references(spec)[:1]
    labels = [r["label"] for r in rows]
    tones = plan.tones(labels)
    plan.learn([v for r in rows for v in r["values"]])
    a = [float(r["values"][0]) for r in rows]
    b = [float(r["values"][1]) for r in rows]
    kind = plan.context("slope")
    if kind == "change":
        # Each end says the change from where it stands: the first toward the second, the
        # second since the first.
        onward = plan.say("slope_to", end=plan.mid_sentence(cols[1])) if cols else plan.words["slope_to_second"]
        since = plan.say("slope_since", end=plan.mid_sentence(cols[0])) if cols else plan.words["slope_since_first"]
        ctx_a = [f"{plan.signed(b[i] - a[i])} {onward}" if plan.signed(b[i] - a[i]) else plan.words["no_change"] for i in range(n)]
        ctx_b = [f"{plan.signed(b[i] - a[i])} {since}" if plan.signed(b[i] - a[i]) else plan.words["no_change"] for i in range(n)]
    else:
        ctx_a, ctx_b = [plan.against(kind, v, a) for v in a], [plan.against(kind, v, b) for v in b]

    f, f_head = plan.type_size("slope"), plan.type_size("cap")
    head = round(f_head + 26) if cols else 8
    bottom = H - max(18.0, 0.06 * H)
    top = head + 25.0 * f / 26.0
    f = max(12.0, min(f, (bottom - top + 0.6 * f) / (n * 1.15)))
    step = 1.5 * f if n * 1.5 * f <= (bottom - top + 0.6 * f) else 1.15 * f

    cap_w = 0.34 * W
    min_span = max(60.0, 0.16 * W)
    named = True
    ends = [(plan.fmt(r["values"][0]), plan.fmt(r["values"][1])) for r in rows]
    while True:
        left, right = [], []
        rooms = [max(cap_w - 22 - text_width(" " + max(va, vb, key=len), f, 500), 3 * f) for va, vb in ends]
        shorts = clip_all(labels, rooms, f, 500) if named else [""] * n
        for (va, vb), short in zip(ends, shorts):
            left.append(f"{short} {va}".strip())
            right.append(f"{vb} {short}".strip())
        gl = max(text_width(t, f, 500) for t in left) + 22
        gr = max(text_width(t, f, 500) for t in right) + 22
        if gl + gr <= W - min_span:
            break
        if f > 12:
            f = max(12.0, f - 1)
        elif named:
            named = False        # only the values fit; the names stay in the tooltips
        else:
            # The size is at its 12 px floor and the names are gone: nothing is left to give up, and
            # trying again would never end (#334). Say what to change instead.
            raise SpecError("slope: the box is too narrow for these values at 12 px -- give the chart a wider box, "
                            "a shorter unit or fewer digits")
    step = 1.5 * f if n * 1.5 * f <= (bottom - top + 0.6 * f) else 1.15 * f
    span = min(W - gl - gr, 1.5 * (bottom - head))
    span = max(span, min(W - gl - gr, 80.0))
    x0 = gl + (W - gl - gr - span) / 2.0
    x1 = x0 + span

    flat = a + b + [float(r[0]) for r in refs]
    lo, hi = min(flat), max(flat)
    if spec.get("from_zero") is True or (spec.get("from_zero") is None and 0 <= lo <= 0.35 * hi):
        lo = 0.0
    else:
        lo -= 0.08 * (hi - lo)
    if hi == lo:
        hi = lo + 1.0

    def Y(v):
        return top + (hi - v) / (hi - lo) * (bottom - 4 - top)

    c.vline(x0, head, bottom, RULE)
    c.vline(x1, head, bottom, RULE)
    for rv, _rl in refs:
        c.path(f"M{num(x0)} {num(Y(float(rv)))}H{num(x1)}", stroke=RULE_STRONG, dash="5 6")
    order = sorted(range(n), key=lambda i: {"rest": 0, "other": 1, "first": 2}[tones[i]])
    r_dot = 6.0 * _clamp(f / 23.0, 0.6, 1.0)
    for i in order:
        stroke = plan.mark(tones[i], rest=DATA2)
        c.path(f"M{num(x0)} {num(Y(a[i]))}L{num(x1)} {num(Y(b[i]))}", stroke=stroke, width=3 if f >= 18 else 2, cap=True)
    for i in order:
        fill = plan.mark(tones[i], rest=DATA2)
        c.dot(x0, Y(a[i]), r_dot, fill, tip=(labels[i] + (" · " + cols[0] if cols else ""), plan.fmt(rows[i]["values"][0]), ctx_a[i]))
        c.dot(x1, Y(b[i]), r_dot, fill, tip=(labels[i] + (" · " + cols[1] if cols else ""), plan.fmt(rows[i]["values"][1]), ctx_b[i]))

    if not named:
        for label in labels:
            c.leave_out("slope_names", label)
    ya = spread([Y(v) for v in a], step, head + 0.5 * f, bottom)
    yb = spread([Y(v) for v in b], step, head + 0.5 * f, bottom)
    for i in sorted(range(n), key=lambda i: tones[i] == "rest"):
        ink = plan.tint(tones[i])
        c.text(x0 - 22, ya[i] + 0.31 * f, left[i], f, ink, weight=500, anchor="end", soft=(tones[i] == "rest"))
        c.text(x1 + 22, yb[i] + 0.31 * f, right[i], f, ink, weight=500, soft=(tones[i] == "rest"))

    if cols:
        sp = 0.057 * f_head
        mid = (x0 + x1) / 2.0
        heads = [clip(cols[0].upper(), mid - 12, f_head, mono=True, spacing=sp),
                 clip(cols[1].upper(), W - mid - 12, f_head, mono=True, spacing=sp)]
        w0 = text_width(heads[0], f_head, mono=True, spacing=sp)
        w1 = text_width(heads[1], f_head, mono=True, spacing=sp)
        e0 = max(w0, min(x0 + w0 / 2.0, mid - 12))
        s1 = min(W - w1, max(x1 - w1 / 2.0, mid + 12))
        c.text(e0, f_head + 6, heads[0], f_head, MUTE, anchor="end", mono=True, spacing=sp)
        c.text(s1, f_head + 6, heads[1], f_head, MUTE, mono=True, spacing=sp)

    for rv, rl in refs:
        txt = clip((rl + ": " if rl else "") + plan.fmt_ref(rv), span - 16, f_head, mono=True)
        w = text_width(txt, f_head, mono=True)
        y = Y(float(rv))
        segs = [(x0, Y(a[i]), x1, Y(b[i])) for i in range(n)]
        mid = (x0 + x1) / 2.0
        best = None
        for sy in (y + 24.0 * f_head / 14.0, y - 9):
            box = c.box(mid, sy, w, f_head, "middle")
            hits = sum(1 for s in segs if seg_hits_box(*s, box, 2))
            ok = c.free(box, 2) and box[3] <= H
            score = hits + (0 if ok else 1000)
            if best is None or score < best[0]:
                best = (score, sy)
        if best[0] < 1000:
            c.text(mid, best[1], txt, f_head, MUTE, anchor="middle", mono=True, halo=True)


# -- waterfall ---------------------------------------------------------------

def _waterfall(plan):
    c, spec, W, H = plan.canvas, plan.spec, plan.W, plan.H
    rows = _rows(spec)
    plan.learn([r["value"] for r in rows])
    slots, cum = [], 0.0
    start = spec.get("start")
    if start:
        if not isinstance(start, dict) or "value" not in start:
            raise SpecError('"start" is written {"label": ..., "value": number}')
        plan.learn([_number(start["value"], "start")])
        cum = float(start["value"])
        slots.append({"label": str(start.get("label") or ""), "a": 0.0, "b": cum, "kind": "start", "value": cum})
    for r in rows:
        v = float(r["value"])
        slots.append({"label": r["label"], "a": cum, "b": cum + v, "kind": "step", "value": v})
        cum += v
    total = spec.get("total", "Total")
    if total not in (False, None, ""):
        slots.append({"label": str(total), "a": 0.0, "b": cum, "kind": "total", "value": cum})
    k = len(slots)
    tones = plan.tones([s["label"] for s in slots])
    kind = plan.context("waterfall")
    parts = [s["value"] for s in slots if s["kind"] == "step"]
    ctx = []
    for s_ in slots:
        if s_["kind"] == "total":
            ctx.append(plan.say("parts_sum", n=len(parts)) + (plan.words["and_start"] if start else ""))
        elif kind == "total":
            ctx.append(plan.against("total", s_["value"], [cum]))
        elif s_["kind"] == "start":
            ctx.append(plan.words["start_point"])
        else:
            ctx.append(plan.against("mean", s_["value"], parts))
    any_hl = any(t != "rest" for t in tones)

    f_val, f_lab = plan.type_size("value", 1.1), plan.type_size("strong")
    pad = 0.035 * W
    pitch = (W - 2 * pad) / (k - 0.234)
    colw = pitch * 0.766
    lab_room = min(pitch - 10, colw + 2 * pad)
    fitted, f_lab = name_lines("waterfall", [s["label"] for s in slots], lab_room, f_lab, 12.0, weight=500)
    n_lines = max(len(lines) for lines in fitted)
    band = round(f_lab * 2.08 + (n_lines - 1) * 1.2 * f_lab)

    def said(s):
        if s["kind"] == "step":
            return ("+" if (s["value"] > 0 and any(o["value"] < 0 for o in slots)) else "") + plan.fmt(s["value"], unit=False)
        return plan.fmt(s["value"])
    texts = [said(s) for s in slots]
    while f_val > 12 and max(text_width(t, f_val, mono=True) for t in texts) > pitch - 6:
        f_val = max(12.0, f_val - 1)
    lift = 15.0 * f_val / 22.0
    top = f_val + lift + 0.062 * H
    levels = [s["a"] for s in slots] + [s["b"] for s in slots] + [0.0]
    lo, hi = min(levels), max(levels)
    if hi == lo:
        hi = lo + 1.0
    floor_y = H - band
    scale = (floor_y - top) / (hi - lo)

    def Y(v):
        return top + (hi - v) * scale

    c.hline(0, W, Y(0.0), RULE_STRONG)
    order = sorted(range(k), key=lambda i: (tones[i] == "rest", slots[i]["kind"] != "total"))
    for i in order:
        s = slots[i]
        x = pad + i * pitch
        y0, y1 = Y(max(s["a"], s["b"])), Y(min(s["a"], s["b"]))
        tone = tones[i]
        tip = (s["label"], plan.fmt(s["value"]), ctx[i])
        primary = tone != "rest" or s["kind"] == "total"
        if i + 1 < k:
            c.path(f"M{num(x + colw)} {num(Y(s['b']))}H{num(x + pitch)}", stroke=RULE_STRONG, dash="4 5")
        if s["kind"] == "total" and tone == "rest":
            c.frame(x + 1, y0 + 1, colw - 2, max(y1 - y0 - 2, 1), INK, width=2, opacity=0.6, tip=tip)
        else:
            c.rect(x, y0, colw, max(y1 - y0, 2.0), plan.mark(tone, rest=BAR if s["value"] >= 0 else DATA2), tip=tip)
        ink = plan.tint(tone, rest=INK if s["kind"] == "total" else MUTE)
        c.text(x + colw / 2.0, y0 - lift, texts[i], f_val, ink, anchor="middle", mono=True, soft=(tone == "rest"))
        name_ink = INK if (primary or not any_hl) else MUTE
        for j, line in enumerate(fitted[i]):
            c.text(x + colw / 2.0, H - band + 34.0 * f_lab / 24.0 + j * 1.2 * f_lab, line, f_lab, name_ink,
                   weight=500, anchor="middle", soft=not primary)


# -- diverging ---------------------------------------------------------------

def _diverging(plan):
    c, spec, W, H = plan.canvas, plan.spec, plan.W, plan.H
    rows = _rows(spec, need=())
    n = len(rows)
    labels = [r["label"] for r in rows]
    notes = [str(r.get("note") or "") for r in rows]
    sides = _names(spec, "sides")
    if sides and len(sides) != 2:
        raise SpecError('"sides" names the two directions: ["left", "right"]')
    plan.context("diverging")
    tones = plan.tones(labels)
    L, R, texts = [], [], []
    for r in rows:
        if "values" in r:
            if len(r["values"]) != 2 or min(float(v) for v in r["values"]) < 0:
                raise SpecError(f'diverging: "{r["label"]}" needs two values, left and right, neither negative')
        elif "value" not in r:
            raise SpecError(f'diverging: "{r["label"]}" needs "values": [left, right] or a signed "value"')
        plan.learn(r.get("values") or [r["value"]])
    for r in rows:
        if "values" in r:
            lv, rv = float(r["values"][0]), float(r["values"][1])
            texts.append(f"{plan.fmt(r['values'][1])} {plan.words['to']} {plan.fmt(r['values'][0])}")
        else:
            v = float(r["value"])
            lv, rv = (-v, 0.0) if v < 0 else (0.0, v)
            texts.append(("+" if v > 0 else "") + plan.fmt(r["value"]))
        L.append(lv)
        R.append(rv)

    f_lab, f_note, f_val, f_head = plan.type_size("strong"), plan.type_size("small"), plan.type_size("value", 0.95), plan.type_size("note")
    head = round(f_head + 12) if sides else 0
    # Past the pitch where the bar stops growing the rows stop spreading: the rest of the
    # height goes around the block, with the sides' heads, never between two bars (#323).
    pitch = min((H - head) / n, DIVERGING_BAR_MAX / DIVERGING_BAR_FRAC)
    top = (H - head - n * pitch) / 2.0
    with_notes = any(notes)
    block = 1.2 * f_lab + ((2 + 1.2 * f_note) if with_notes else 0)
    if block > pitch - 4:
        q = (pitch - 4) / block
        f_lab, f_note = max(12.0, f_lab * q), max(12.0, f_note * q)
        if 1.2 * f_lab + 2 + 1.2 * f_note > pitch - 1:
            with_notes = False
            f_lab = max(12.0, min(f_lab / q, (pitch - 2) / 1.2))
            for i in range(n):
                if notes[i]:
                    c.leave_out("note", labels[i])
    f_val = min(f_val, max(12.0, f_lab))
    bar = _clamp(pitch * DIVERGING_BAR_FRAC, 3.0, DIVERGING_BAR_MAX)
    seg = min(pitch - 2, bar * 1.74)

    lab_w = max([text_width(lab, f_lab, 500) for lab in labels] +
                [text_width(nt, f_note) for nt in notes if with_notes])
    labcol = round(min(lab_w + 36, 0.36 * W))
    vw = max(text_width(t, f_val, mono=True) for t in texts)
    # A signed negative value is written at the left tip of its own bar (#322), so the left
    # side keeps room for the widest of them; the positive ones stay in the column at the right.
    negs = [i for i, r in enumerate(rows) if "values" not in r and float(r["value"]) < 0]
    while f_val > 12 and W - labcol - (vw + 28) < 0.25 * W:
        f_val = max(12.0, f_val - 1)
        vw = max(text_width(t, f_val, mono=True) for t in texts)
    written = True
    if W - labcol - (vw + 28) < 0.25 * W:
        labcol = round(max(0.2 * W, W - (vw + 28) - 0.25 * W))
        if W - labcol - (vw + 28) < 0.2 * W:
            written, vw = False, -28.0      # no room for the numbers: they stay in the tooltips
            for label in labels:
                c.leave_out("diverging_values", label)
    plot = W - labcol - (vw + 28)
    max_l, max_r = max(L), max(R)
    if max_l + max_r == 0:
        max_r = 1.0
    sp = 0.06 * f_head
    need_l = (text_width(sides[0].upper(), f_head, mono=True, spacing=sp) + 12) if sides else 0.0
    need_r = (text_width(sides[1].upper(), f_head, mono=True, spacing=sp) + 12) if sides else 0.0
    neg_w = (max(text_width(texts[i], f_val, mono=True) for i in negs) + 0.7 * f_val) if (negs and written) else 0.0
    scale = (plot - neg_w) / (max_l + max_r)
    left_w = max(max_l * scale + neg_w, min(need_l, plot * 0.4))
    scale = min(scale, (plot - left_w) / max_r if max_r else scale,
                (left_w - neg_w) / max_l if max_l else scale)
    ax = math.floor(labcol + left_w)

    if sides:
        heads = [clip(sides[0].upper(), ax - 12, f_head, mono=True, spacing=sp),
                 clip(sides[1].upper(), W - ax - 12, f_head, mono=True, spacing=sp)]
        if min(len(h) for h in heads) >= 3:
            c.text(ax - 10, top + f_head, heads[0], f_head, MUTE, anchor="end", mono=True, spacing=sp, soft=True)
            c.text(ax + 11, top + f_head, heads[1], f_head, MUTE, mono=True, spacing=sp, soft=True)
        else:
            for side in sides:
                c.leave_out("head", side)
    names = clip_all(labels, labcol - 12, f_lab, 500)
    for i in range(n):
        cy = top + head + pitch * (i + 0.5)
        tone = tones[i]
        c.vline(ax, cy - seg / 2, cy + seg / 2, RULE_STRONG)
        single = "value" in rows[i] and "values" not in rows[i]
        name_l = labels[i] + (" · " + sides[0] if sides else "")
        name_r = labels[i] + (" · " + sides[1] if sides else "")
        whole = (L[i] + R[i]) if not single else sum(abs(float(r["value"])) for r in rows if "values" not in r)
        ctx_l = plan.say("part_of", p=_percent(L[i] / whole * 100, plan.words), whole=plan.fmt(whole)) if whole else plan.words["total_zero"]
        ctx_r = plan.say("part_of", p=_percent(R[i] / whole * 100, plan.words), whole=plan.fmt(whole)) if whole else plan.words["total_zero"]
        if L[i] > 0:
            fill = plan.mark(tone, rest=DATA2) if single else DATA2
            raw = rows[i]["value"] if single else rows[i]["values"][0]
            c.rect(ax - max(L[i] * scale, 2.0), cy - bar / 2, max(L[i] * scale, 2.0), bar, fill, tip=(name_l, plan.fmt(raw), ctx_l))
        if R[i] > 0:
            raw = rows[i]["value"] if single else rows[i]["values"][1]
            c.rect(ax + 1, cy - bar / 2, max(R[i] * scale, 2.0), bar, plan.mark(tone, rest=INK), tip=(name_r, plan.fmt(raw), ctx_r))
        name = names[i]
        if with_notes and notes[i]:
            c.text(0, cy - 2.0 * f_lab / 24.0, name, f_lab, INK, weight=500)
            c.text(0, cy + 1.3 * f_note, clip(notes[i], labcol - 12, f_note), f_note, MUTE)
        else:
            c.text(0, cy + 0.36 * f_lab, name, f_lab, INK, weight=500)
        if written and i in negs:
            tip_x = ax - max(L[i] * scale, 2.0) - 0.7 * f_val
            c.text(tip_x, cy + 0.36 * f_val, texts[i], f_val, plan.tint(tone, rest=INK), anchor="end", mono=True)
        elif written:
            c.text(W, cy + 0.36 * f_val, texts[i], f_val, plan.tint(tone, rest=INK), anchor="end", mono=True)


# -- range -------------------------------------------------------------------

def _range(plan):
    c, spec, W, H = plan.canvas, plan.spec, plan.W, plan.H
    rows = _rows(spec, need=())
    n = len(rows)
    labels = [r["label"] for r in rows]
    notes = [str(r.get("note") or "") for r in rows]
    tones = plan.tones(labels)
    spans = []
    for r in rows:
        if "values" in r and len(r["values"]) == 2:
            r["from"], r["to"] = r["values"]
        if "from" in r and "to" in r:
            lo_v, hi_v = _number(r["from"], r["label"], "range"), _number(r["to"], r["label"], "range")
            if float(lo_v) > float(hi_v):
                lo_v, hi_v = hi_v, lo_v
            spans.append((lo_v, hi_v))
        elif "value" in r:
            spans.append((r["value"], r["value"]))
        else:
            raise SpecError(f'range: "{r["label"]}" needs "from" and "to", or a single "value"')
        plan.learn(spans[-1])

    f_lab, f_note, f_tick, f_hero = plan.type_size("label"), plan.type_size("note"), plan.type_size("tick"), plan.type_size("hero")
    band = round(f_tick * 3.2)
    area = H - band
    pitch = area / n
    with_notes = any(notes)
    if with_notes:
        q = pitch / (1.25 * f_lab + 1.6 * f_note + 10)
        if q < 1:
            f_lab, f_note = max(12.0, f_lab * q), max(12.0, f_note * q)
    f_lab = max(12.0, min(f_lab, pitch / 1.35))
    # The name sits above the middle of its row and the note below it (see where they are written
    # below): when the two lines, each at 12 px at the least, do not fit the row, the notes go, and
    # each one is said (#328, the review of #271).
    if with_notes and max(0.942 * f_lab, 0.3 * f_lab + 1.27 * f_note) > pitch / 2 - 1:
        with_notes = False
        for i in range(n):
            if notes[i]:
                c.leave_out("note", labels[i])
    f_val = f_lab
    sp_note = 0.046 * f_note
    lab_w = max([text_width(lab, f_lab) for lab in labels] +
                [text_width(nt, f_note, mono=True, spacing=sp_note) for nt in notes if with_notes])
    labcol = round(min(lab_w + 2 * f_lab, 0.44 * W))

    def said(i):
        r = rows[i]
        if r.get("text"):
            return str(r["text"])
        a, b = spans[i]
        if float(a) == float(b):
            return plan.fmt(a)
        return plan.between(a, b)
    texts = [said(i) for i in range(n)]

    lo = min(float(a) for a, _b in spans)
    hi = max(float(b) for _a, b in spans)
    if spec.get("from_zero") is True or (spec.get("from_zero") is None and 0 <= lo <= 0.5 * hi):
        lo = 0.0
    if hi == lo:
        hi = lo + 1.0
    ticks = nice_ticks(lo, hi, 4)
    d0, d1 = min(ticks[0], lo), max(ticks[-1], hi)
    tstep = ticks[1] - ticks[0] if len(ticks) > 1 else 1.0
    tdec = 0
    while tdec < 3 and abs(tstep * 10 ** tdec - round(tstep * 10 ** tdec)) > 1e-9:
        tdec += 1
    tick_txt = [plan.fmt(t, unit=(t != 0), decimals=tdec) for t in ticks]
    rp = max(text_width(tick_txt[-1], f_tick, mono=True) / 2.0 + 4, 0.028 * W)
    x0, x1 = labcol, W - rp

    def X(v):
        return x0 + (float(v) - d0) / (d1 - d0) * (x1 - x0)

    # The values of the rows that are not the highlight are written to the right of their marks.
    # When one does not fit there, the scale gives up width until every one does (#322); the row
    # that reaches the end of the scale used to write on the left, and the others on the right.
    bar_h = _clamp(pitch * 0.32, 5.0, 28.0)
    val_w = [text_width(t, f_val, 500) for t in texts]

    def text_end(i):
        a, b = spans[i]
        m1 = X(a) + 11.0 * bar_h / 28.0 if float(a) == float(b) else max(X(b), max(X(a), x0 + 5) + 12)
        return m1 + 14 + val_w[i]

    x1_wide = x1
    for _ in range(300):
        over = max([text_end(i) - (W - 2) for i in range(n) if tones[i] != "first"] + [0.0])
        if over <= 0:
            break
        x1 -= max(over, 1.0)
        if x1 - x0 < 0.5 * (x1_wide - x0):
            x1 = x1_wide         # too narrow a scale is worse: the labels go where they fit, as before
            break

    crosses = d0 < 0 < d1          # the strong rule is the zero, wherever it falls
    for t in ticks:
        if X(t) > x0 + 2 and not (crosses and t == 0):
            c.vline(X(t), 0, area, RULE_WEAK)
    for i in range(1, n):
        c.hline(0, W, pitch * i, RULE_WEAK)
    c.vline(X(0.0) if crosses else x0, 0, area, RULE_STRONG)
    if crosses:
        c.vline(x0, 0, area, RULE_WEAK)
    c.hline(0, W, area, RULE_STRONG)

    hl_ends = [float(spans[i][1]) for i in range(n) if tones[i] == "first"]
    for t, txt in zip(ticks, tick_txt):
        w = text_width(txt, f_tick, mono=True)
        x = _clamp(X(t), w / 2.0, W - w / 2.0)
        box = c.box(x, area + 1.87 * f_tick, w, f_tick, "middle")
        if c.free(box, 4):
            c.text(x, area + 1.87 * f_tick, txt, f_tick, INK if any(abs(t - h) < 1e-9 for h in hl_ends) else MUTE,
                   anchor="middle", mono=True)

    plan.context("range")
    ctx = [plan.say("span", w=plan.fmt(float(b) - float(a))) if float(a) != float(b) else plan.words["no_span"]
           for a, b in spans]
    names = clip_all(labels, labcol - 0.8 * f_lab, f_lab)
    for i in range(n):
        cy = pitch * (i + 0.5)
        tone = tones[i]
        name = names[i]
        if with_notes and notes[i]:
            c.text(0, cy - 4.0 * f_lab / 22.0, name, f_lab, INK)
            c.text(0, cy + 0.3 * f_lab + 1.05 * f_note, clip(notes[i], labcol - 12, f_note, mono=True, spacing=sp_note),
                   f_note, MUTE, mono=True, spacing=sp_note)
        else:
            c.text(0, cy + 0.36 * f_lab, name, f_lab, INK)
        a, b = spans[i]
        tip = (labels[i], texts[i], ctx[i])
        fill = plan.mark(tone, rest=INK)
        if float(a) == float(b):
            r = 11.0 * bar_h / 28.0
            c.dot(X(a), cy, r, fill, tip=tip)
            m0, m1 = X(a) - r, X(a) + r
        else:
            m0 = max(X(a), x0 + 5)
            m1 = max(X(b), m0 + 12)
            c.rect(m0, cy - bar_h / 2, m1 - m0, bar_h, fill, rx=3, tip=tip)
        if tone == "first":
            size = min(f_hero, pitch * 0.82)
            while True:
                sp = -0.042 * size
                w = text_width(texts[i], size, 600, spacing=sp)
                off = max(14.0, 19.0 * size / 72.0)
                if m0 - off - w >= x0 + 8:
                    c.text(m0 - off, cy + 0.36 * size, texts[i], size, plan.tint(tone), weight=600, anchor="end", spacing=sp)
                    break
                if m1 + off + w <= W - 2:
                    c.text(m1 + off, cy + 0.36 * size, texts[i], size, plan.tint(tone), weight=600, spacing=sp)
                    break
                if size <= f_val:
                    c.leave_out("range_value", labels[i])
                    break
                size = max(f_val, size * 0.85)
        else:
            w = text_width(texts[i], f_val, 500)
            ink = INK if tone == "other" else MUTE
            if m1 + 14 + w <= W - 2:
                c.text(m1 + 14, cy + 0.36 * f_val, texts[i], f_val, ink, weight=500)
            elif m0 - 14 - w >= x0 + 6:
                c.text(m0 - 14, cy + 0.36 * f_val, texts[i], f_val, ink, weight=500, anchor="end")
            else:
                c.leave_out("range_value", labels[i])


# -- spark -------------------------------------------------------------------

def _spark(plan):
    c, spec, W, H = plan.canvas, plan.spec, plan.W, plan.H
    series = _series(spec)
    raw = series[0]["values"]
    vals = _filled(raw)
    n = len(vals)
    gap = {j for j, v in enumerate(raw) if v is None}
    real = [j for j in range(n) if j not in gap]
    plan.learn([v for v in raw if v is not None])
    xs = _x_labels(spec, n)
    pick = (plan.highlights[0] if plan.highlights else "last").strip().casefold()
    words = {"last": real[-1], "first": real[0], "max": max(real, key=lambda j: vals[j]), "min": min(real, key=lambda j: vals[j])}
    hits = [j for j, x in enumerate(xs) if _same(x, pick)]
    if pick in words:
        at = words[pick]
    elif hits:
        at = hits[0]
        if at in gap:
            raise SpecError(f'spark: "highlight" "{xs[at]}" is a missing point (null): highlight one that has a value')
    elif pick in SPARK_RENAMED:
        raise SpecError(f'spark: "highlight": "{pick}" is now "{SPARK_RENAMED[pick]}" -- write the English name')
    else:
        raise SpecError('spark: "highlight" is "last", "first", "max", "min" or one of the "x" labels')
    kind = plan.context("spark")
    accent = ACCENT if plan.accent_on else INK
    txt = plan.fmt(raw[at])
    f = _clamp(H * 0.42, 12.0, 44.0)
    sp = -0.03 * f
    w = text_width(txt, f, 600, spacing=sp)
    r = _clamp(H * 0.06, 2.5, 5.0)
    labelled = w + 14 + 4 * r <= 0.6 * W
    x0, x1 = r + 1, (W - w - 12 - r) if labelled else (W - r - 1)
    lo, hi = min(vals), max(vals)
    pad = r + 2

    def Y(v):
        if hi == lo:
            return H / 2.0
        return pad + (hi - v) / (hi - lo) * (H - 2 * pad)
    X = [x0 + j * (x1 - x0) / (n - 1) for j in range(n)]
    stroke = _clamp(H * 0.03, 1.5, 2.5)
    parts = _runs(n, gap)
    joined = "".join("M" + "L".join(f"{num(X[j])} {num(Y(vals[j]))}" for j in part) for part in parts if len(part) > 1)
    if joined:
        c.path(joined, stroke=INK, width=stroke, cap=True)
    for part in parts:
        if len(part) == 1 and part[0] != at:      # a point with no neighbour is a dot, not a stroke
            c.dot(X[part[0]], Y(vals[part[0]]), stroke, INK)
    r_hit = _clamp((X[1] - X[0]) / 2.0, 2.0, 10.0)
    for j in range(n):
        if j in gap:
            tip = (xs[j] if xs else str(j + 1), plan.words["no_data"], plan.words["no_data_context"])
        else:
            tip = (xs[j] if xs else str(j + 1), plan.fmt(raw[j]), _along(plan, kind, vals, j, xs, gap))
        if j == at:
            c.dot(X[j], Y(vals[j]), r, accent, tip=tip)
        else:
            c.hit(X[j], Y(vals[j]), r_hit, tip)
    if labelled:
        y = Y(vals[at]) if at == n - 1 else H / 2.0
        # Set 2 px in from the edge: the ink of a glyph like «k» and the letter-spacing the browser
        # keeps after the last letter run past an end anchor set flush at W (#323).
        c.text(W - 2.0, _clamp(y + 0.36 * f, 0.76 * f + 1, H - 0.22 * f - 1), txt, f, accent, weight=600, anchor="end",
               spacing=sp)


# -- the forms, the description, the entry points ------------------------------

FORMS = {
    "bars": _bars,
    "columns": _columns,
    "line": _line,
    "share": _share,
    "slope": _slope,
    "waterfall": _waterfall,
    "diverging": _diverging,
    "range": _range,
    "spark": _spark,
}

# The fields each form reads at the top of a spec, and the keys of a row of its `data` (#334).
# Nothing here is a coordinate, a font size or a colour: those belong to this file and to the
# slide's tokens. A field the form does not read is ignored, so unread() says it: read by
# another form, or by none.
_COMMON = frozenset(("form", "width", "height", "highlight", "accent", "unit", "suffix", "decimals", "about", "context"))
FORM_FIELDS = {
    "bars": _COMMON | {"data", "reference", "references", "max"},
    "columns": _COMMON | {"data", "max"},
    "line": _COMMON | {"values", "series", "name", "x", "area", "highlight_point", "highlight_label", "groups", "axes",
                       "from_zero", "ticks", "reference", "references"},
    "share": _COMMON | {"data"},
    "slope": _COMMON | {"data", "columns", "reference", "references", "from_zero"},
    "waterfall": _COMMON | {"data", "start", "total"},
    "diverging": _COMMON | {"data", "sides"},
    "range": _COMMON | {"data", "from_zero"},
    "spark": _COMMON | {"values", "series", "name", "x"},
}
# "text" replaces a row's value in the accessible label of every form, so every form reads it.
ROW_FIELDS = {
    "bars": frozenset(("label", "value", "text")),
    "columns": frozenset(("label", "value", "text")),
    "share": frozenset(("label", "value", "text")),
    "waterfall": frozenset(("label", "value", "text")),
    "slope": frozenset(("label", "values", "text")),
    "diverging": frozenset(("label", "value", "values", "note", "text")),
    "range": frozenset(("label", "value", "from", "to", "note", "text")),
}


# What a line reads only with one count of series: (whether it is read with several, what to write
# instead) -- the review of #271. `highlight_point` marks a point of the highlighted series, so it
# needs several, and with one series `highlight` already names the point; `highlight_label`
# rewrites the text beside the one highlighted point, which a chart of several series does not write.
LINE_BY_SERIES = {
    "highlight_point": (True, 'name the point in "highlight"'),
    "highlight_label": (False, "it rewrites the text beside the highlighted point of a line with one series"),
}


def _several(spec):
    """Whether a line declares several series, as the drawer counts them."""
    return isinstance(spec.get("series"), list) and len(spec["series"]) > 1


def unread(spec):
    """The fields of a spec that its form does not read, sorted -- each one is ignored -- and the
    keys of a row of `data` it does not read, as `data[0].color` (the first row that has it)."""
    form = spec.get("form") if isinstance(spec, dict) else None
    if not isinstance(form, str) or form not in FORM_FIELDS:
        return []
    out = sorted(k for k in spec if k not in FORM_FIELDS[form])
    if form == "line":
        out = sorted(out + [k for k, (several, _) in LINE_BY_SERIES.items() if k in spec and several != _several(spec)])
    rows = spec.get("data")
    if isinstance(rows, list) and form in ROW_FIELDS:
        first = {}
        for i, row in enumerate(rows):
            if isinstance(row, dict):
                for key in row:
                    if key not in ROW_FIELDS[form]:
                        first.setdefault(key, i)
        out += [f"data[{i}].{key}" for key, i in sorted(first.items())]
    return out


def unread_notes(spec):
    """One sentence for what unread() finds, to follow «chart drawn, but »: a field that no form
    reads is dropped, and one that another form reads says which, so the author may change the form."""
    form = spec["form"]
    nobody, elsewhere, count = [], [], []
    for name in unread(spec):
        if name.startswith("data["):
            readers = [f for f in FORMS if name.split(".", 1)[1] in ROW_FIELDS.get(f, ())]
        else:
            readers = [f for f in FORMS if name in FORM_FIELDS[f]]
        if form in readers:
            count.append(name)          # this form reads it, only with the other count of series
        elif readers:
            elsewhere.append(f'{name} (only {", ".join(readers)} {"does" if len(readers) == 1 else "do"})')
        else:
            nobody.append(name)
    notes = []
    if nobody:
        notes.append(f"no form reads {', '.join(nobody)} -- drop it: a declaration is data, form and highlight, and colour, "
                     f"coordinates and type size come from the kit")
    if elsewhere:
        notes.append(f"a {form} chart does not read {', '.join(elsewhere)} -- drop it, or declare the chart in the form that reads it")
    for name in count:
        notes.append(f"a line chart with {'several series' if _several(spec) else 'one series'} does not read {name} -- "
                     f"{LINE_BY_SERIES[name][1]}")
    return notes


# The months a category label may name, in Portuguese, for `advice`.
MONTHS = {"jan": 1, "fev": 2, "mar": 3, "abr": 4, "mai": 5, "jun": 6, "jul": 7, "ago": 8, "set": 9, "out": 10,
          "nov": 11, "dez": 12}


def _when(label):
    """The moment a category label names: ("year", 2019) for "2019", ("month", 24246) for
    "dez/2020", "12/2020" or "2020-12" (the months since year 0); None for any other label."""
    text = str(label).strip().casefold()
    if re.fullmatch(r"(1[5-9]|2[0-9])\d\d", text):
        return "year", int(text)
    for pattern, year, month in ((r"([a-zç]{3})[./ -]+(\d{4})", 2, 1), (r"(\d{1,2})[./-](\d{4})", 2, 1), (r"(\d{4})-(\d{1,2})", 1, 2)):
        m = re.fullmatch(pattern, text)
        if m:
            raw = m.group(month)
            number = MONTHS.get(raw) if not raw.isdigit() else int(raw)
            if number and 1 <= number <= 12:
                return "month", int(m.group(year)) * 12 + number - 1
    return None


def advice(spec):
    """What a declaration that draws fine still deserves a word about, one sentence each, and
    never a refusal (#323). Today: columns or a line whose categories are years, or months,
    at unequal steps -- the form draws them at equal ones, so seven years and one look alike."""
    notes = []
    try:
        if spec.get("form") == "columns":
            labels = [str(r["label"]) for r in _rows(spec)]
        elif spec.get("form") == "line":
            labels = _names(spec, "x")
        else:
            labels = []
    except SpecError:
        labels = []
    moments = [_when(label) for label in labels]
    if len(moments) >= 3 and None not in moments and len({grain for grain, _ in moments}) == 1:
        at = [value for _, value in moments]
        steps = [b - a for a, b in zip(at, at[1:])]
        if len(set(steps)) > 1:
            unit = "years" if moments[0][0] == "year" else "months"
            notes.append(f'its {unit} {", ".join(labels)} are {", ".join(str(abs(d)) for d in steps)} {unit} apart and the form draws '
                         f'them at equal steps, so a long gap reads like a short one -- declare the series as "bars", which reads as a '
                         f'list and not as a scale, or say in the title that the intervals differ')
    return notes


def describe(spec, lang=LANG):
    """The aria-label: the form, what is measured, and the data in words, in the deck's language."""
    plan = Plan(spec, Canvas(1, 1), lang)
    w = plan.words
    name = w["forms"][spec.get("form")]
    parts = []
    try:
        if spec.get("form") in ("line", "spark"):
            series = _series(spec)
            xs = _x_labels(spec, len(series[0]["values"]))
            plan.learn([v for s in series for v in s["values"] if v is not None])
            for s in series:
                vs = s["values"]
                if len(vs) <= 8:
                    body = ", ".join((f"{xs[j]} " if xs else "") + (w["no_data"] if v is None else plan.fmt(v, unit=False))
                                     for j, v in enumerate(vs))
                else:
                    have = [v for v in vs if v is not None]
                    body = plan.say("points", n=len(vs), lo=plan.fmt(min(have), unit=False), hi=plan.fmt(max(have), unit=False))
                parts.append((s["name"] + ": " if s["name"] else "") + body)
        else:
            for r in _rows(spec, need=()):
                nums = [r[k] for k in ("value", "from", "to") if k in r] + list(r.get("values") or [])
                plan.learn(nums)
            for r in _rows(spec, need=()):
                if "text" in r:
                    body = str(r["text"])
                elif "from" in r and "to" in r:
                    body = f"{plan.fmt(r['from'], unit=False)} {w['to']} {plan.fmt(r['to'], unit=False)}"
                elif "values" in r and spec.get("form") == "slope" and len(r["values"]) == 2:
                    body = plan.say("from_to", a=plan.fmt(r['values'][0], unit=False), b=plan.fmt(r['values'][1], unit=False))
                elif "values" in r:
                    body = w["and"].join(plan.fmt(v, unit=False) for v in r["values"])
                elif "value" in r:
                    body = plan.fmt(r["value"], unit=False)
                else:
                    body = ""
                parts.append(f"{r['label']} {body}".strip())
    except SpecError:
        raise
    if spec.get("form") == "share" and _share_rest(spec):
        parts.append(f"{w['rest']} {plan.fmt(_share_rest(spec), unit=False)}")
    if spec.get("form") == "line" and spec.get("area"):
        name = w["forms"]["area"]
    head = name
    about = str(spec.get("about") or "")
    if about:
        head += ", " + about[0].lower() + about[1:]
    if plan.unit:
        head += plan.say("in_unit", unit=plan.unit)
    text = head + ": " + "; ".join(parts)
    if spec.get("form") == "waterfall" and spec.get("total", "Total") not in (False, None, ""):
        rows = _rows(spec)
        end = sum(float(r["value"]) for r in rows) + float((spec.get("start") or {}).get("value", 0))
        text += f"; {spec.get('total', 'Total')} {plan.fmt(end, unit=False)}"
    if "reference" in FORM_FIELDS[spec["form"]]:       # the label names the lines the chart draws, and no others (#334)
        for rv, rl in _references(spec):
            text += f". {w['reference']} {rl + ' ' if rl else ''}{plan.fmt_ref(rv, unit=False)}"
    return text


def render(spec, lang=LANG):
    """Draw and return (svg, canvas); the canvas keeps the layout audit. Every text the drawer
    writes is in `lang`, the deck's (#324)."""
    if not isinstance(spec, dict):
        raise SpecError("the spec must be a JSON object")
    form = spec.get("form")
    if not isinstance(form, str):
        raise SpecError(f'"form" must be the name of a form, one of: {", ".join(FORMS)}; got {_said(form)}')
    if form not in FORMS:
        raise SpecError(f'unknown form {form!r}; the forms are: {", ".join(FORMS)}')
    dw, dh = FORM_SIZE.get(form, DEFAULT_SIZE)
    try:
        W, H = int(spec.get("width") or dw), int(spec.get("height") or dh)
    except (TypeError, ValueError, OverflowError):
        raise SpecError('"width" and "height" must be numbers of pixels')
    if W < 80 or H < 24:
        raise SpecError("the box is too small to draw in")
    canvas = Canvas(W, H)
    FORMS[form](Plan(spec, canvas, lang))
    aria = describe(spec, lang)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" fill="none"'
           f' role="img" aria-label="{esc(aria)}" style="display:block">' + "".join(canvas.parts) + "</svg>")
    return svg, canvas


def draw(spec, lang=LANG):
    """The declared chart as (one <svg> element, written in the deck's language, and a sentence for
    each kind of thing the drawing gave up -- a part, a number, a name, a note, or a number tied to
    its part by a hairline -- that the assembler warns about, #328)."""
    svg, canvas = render(spec, lang)
    return svg, canvas.said()


def main(argv):
    check = "--check" in argv
    lang = argv[argv.index("--lang") + 1] if "--lang" in argv and argv.index("--lang") + 1 < len(argv) else LANG
    try:
        spec = json.loads(sys.stdin.read(), parse_float=Decimal)
        svg, canvas = render(spec, lang)
    except (SpecError, json.JSONDecodeError) as err:
        sys.stderr.write(f"charts.py: {err}\n")
        return 2
    except Exception as err:  # a defect no check foresaw: one line and exit 2, never a traceback (#334)
        sys.stderr.write(f"charts.py: the drawer broke ({type(err).__name__}: {' '.join(str(err).split())}) "
                         f"-- declare the chart another way, or report it\n")
        return 2
    sys.stdout.write(svg + "\n")
    if check:
        # What the assembler would warn about, and what the audit finds: a drawing with anything to
        # say exits 1, so a field ignored or a number left out is not quiet here either (#334).
        problems = canvas.audit() + canvas.said() + [f"chart drawn, but {n}" for n in unread_notes(spec) + advice(spec)]
        for p in problems:
            sys.stderr.write(f"charts.py: {p}\n")
        return 1 if problems else 0
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
