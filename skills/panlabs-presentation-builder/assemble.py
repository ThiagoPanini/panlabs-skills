#!/usr/bin/env python3
"""The assembler (#274, from the #269 prototype): one deck source in, one offline HTML file out.

    python3 assemble.py <deck>/source.html               writes <deck>/deck.html
    python3 assemble.py <deck>/source.html --fragment    writes <deck>/deck.fragment.html

The source is an HTML fragment: a <title> with the deck's name -- and, in its lang, the
deck's language, pt-BR when it names none -- and one <section class="slide"> per slide, in
order. The assembler writes the header strip and the
page counter, inlines every icon cited by name, draws every declared chart with charts.py
(#278), moves each presenter note to the notes panel, and joins the embedded fonts, the
kit's CSS and the stage runtime into a single file saved beside the source. --fragment
writes the same deck without doctype, html, head or body, for a host page that supplies
its own shell. The deck's language goes on <html> and on the stage, where the stage
runtime reads it to write the key list (the review of #271).

It validates no vocabulary and refuses no markup. What it cannot do -- an icon name the
skill does not carry, a chart declaration the drawer cannot draw -- it prints as a warning
that says what to change and leaves visible on the slide, and the assembly still finishes.
Everything it reads lives inside this skill, found from this file's own folder.
"""
import base64
import html
import json
import re
import sys
from decimal import Decimal
from pathlib import Path

SKILL = Path(__file__).resolve().parent
KIT = SKILL / 'kit'
FONTS = KIT / 'fonts'
ICONS = KIT / 'icons' / 'lucide-icon-nodes.json'

# The chart drawer sits beside this file. Importing it must leave no __pycache__ in the skill.
sys.dont_write_bytecode = True
sys.path.insert(0, str(SKILL))
import charts  # noqa: E402

ARROW_MARKER = (
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
    '<marker id="kit-arrow" orient="auto" markerWidth="5" markerHeight="5" refX="2" refY="2" overflow="visible">'
    '<path d="M0 0 L4 2 L0 4 Z" style="stroke:none;fill:#8F8F8F;fill:context-stroke"></path></marker>'
    '</defs></svg>'
)
# The gap's hatch (#288): the clip path through which .missing::before in kit.css paints
# the ground's --missing-hatch -- the approved slide 16's hatch, lines at 45 degrees, 10 px
# apart and 1.5 px thick, over any box up to the slide's size. Written only into a deck that
# uses the piece. A clip path in the document paints in the frame the piece paints in; an
# image, even a data: one, decodes after it, and the render check's photo misses it.
HATCH_STEP, HATCH_THICK = 10 * 2 ** 0.5, 1.5 * 2 ** 0.5
GAP_HATCH = (
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
    '<clipPath id="kit-hatch"><path d="%s"></path></clipPath></defs></svg>'
    % ''.join('M%.2f 720l720-720h%.2fl-720 720z' % (-720 + k * HATCH_STEP, HATCH_THICK)
              for k in range(int(2000 / HATCH_STEP) + 2))
)
FLOW_ARROW = (
    '<svg width="40" height="12" viewBox="0 0 40 12" aria-hidden="true" style="fill:none;stroke:currentColor;'
    'stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round"><path d="M1 6H34"></path>'
    '<path d="M33 2.5L39 6L33 9.5Z" style="fill:currentColor;stroke:none"></path></svg>'
)
# The language a deck is written in when its <title> names none.
LANG = 'pt-BR'
# The entrances a block built by steps takes in data-step-in (#283), and the Portuguese
# names they once had (the review of #271): an old or unknown one is warned, and the block
# rises, the default entrance.
ENTRANCES = ('light', 'focus')
RENAMED_ENTRANCES = {'acende': 'light', 'foco': 'focus'}
# What the assembler could not do stays on the slide as a dashed, labelled box in the
# mono face -- seen in the photo and on the projector, never silently dropped.
WARNING_CSS = (
    '.assembly-warning{display:inline-flex;align-items:center;justify-content:center;gap:8px;'
    'padding:6px 10px;border:1px dashed var(--rule-strong);border-radius:4px;'
    'font-family:var(--mono);font-size:13px;letter-spacing:0.04em;color:var(--mute)}'
    'span.assembly-warning{align-self:flex-start}'
    'figure.assembly-warning{display:flex;box-sizing:border-box;max-width:100%}'
)

warnings = []
_icon_nodes = None


def attr(tag, name):
    found = re.search(r'\b%s="([^"]*)"' % re.escape(name), tag)
    return found.group(1) if found else None


def icon_nodes():
    global _icon_nodes
    if _icon_nodes is None:
        _icon_nodes = json.loads(ICONS.read_text(encoding='utf-8'))
    return _icon_nodes


def inline_icon(tag, number):
    name, size = attr(tag, 'data-icon') or '', attr(tag, 'data-size') or '24'
    nodes = icon_nodes().get(name)
    if nodes is None:
        warnings.append('slide %d: unknown icon: %s' % (number, name))
        return '<span class="assembly-warning">ícone desconhecido: %s</span>' % html.escape(name)
    body = ''.join(
        '<%s%s></%s>' % (element, ''.join(' %s="%s"' % (key, html.escape(str(value), quote=True)) for key, value in attrs.items()), element)
        for element, attrs in nodes
    )
    return '<svg class="icon" width="%s" height="%s" viewBox="0 0 24 24" aria-hidden="true">%s</svg>' % (
        html.escape(size, quote=True), html.escape(size, quote=True), body)


def with_class(opening, name):
    """The opening tag with one more class."""
    return re.sub(r'\bclass="([^"]*)"', lambda m: 'class="%s %s"' % (m.group(1), name), opening, count=1)


def draw_figure(match, number):
    """Every <figure> whose class names chart, whatever else it carries: drawn from its
    JSON declaration, kept as it stands when it already holds an <svg>, and marked and
    warned when it holds neither -- a chart never leaves the slide silently."""
    opening, body = match.group(1), match.group(2)
    if not re.search(r'\bclass="(?:[^"]*\s)?chart(?:\s[^"]*)?"', opening):
        return match.group(0)
    declared = re.fullmatch(r'\s*<script type="application/json">(.*?)</script>\s*', body, re.S)
    if declared:
        return draw_chart(opening, declared.group(1), number)
    if '<svg' in body:
        return match.group(0)
    warnings.append('slide %d: chart not drawn: the figure holds no <script type="application/json"> '
                    'declaration -- put the chart\'s JSON inside it, and nothing else' % number)
    return '%s%s</figure>' % (with_class(opening, 'assembly-warning'), 'gráfico sem declaração')


def draw_chart(opening, raw, number):
    """A declared chart is drawn by charts.py into its own figure. One that cannot be drawn
    stays marked at the size it declared, and the warning says what to change."""
    try:
        spec = json.loads(raw, parse_float=Decimal)
    except json.JSONDecodeError as error:
        spec, reason = {}, 'its spec is not JSON: %s -- write the declaration as one JSON object' % error
    else:
        try:
            svg = charts.draw(spec)
        except charts.SpecError as error:  # the drawer's message names what to change
            reason = str(error)
        except Exception as error:  # a drawer defect must not stop the deck: it stays visible
            reason = 'the drawer broke (%s: %s) -- declare the chart another way, or report it' % (type(error).__name__, error)
        else:
            ignored = charts.unread(spec)
            if ignored:
                warnings.append('slide %d: chart drawn, but no form reads %s -- drop it: a declaration is data, form and '
                                'highlight, and colour, coordinates and type size come from the kit' % (number, ', '.join(ignored)))
            return '%s%s</figure>' % (opening, svg)
    spec = spec if isinstance(spec, dict) else {}
    warnings.append('slide %d: chart not drawn (form: %s): %s' % (number, spec.get('form'), reason))
    size = ''
    if isinstance(spec.get('width'), (int, float, Decimal)) and isinstance(spec.get('height'), (int, float, Decimal)):
        size = ' style="width:%dpx;height:%dpx"' % (spec['width'], spec['height'])
    form = spec.get('form') if isinstance(spec.get('form'), str) else 'sem forma'
    return '%s>gráfico não desenhado · %s</figure>' % (with_class(opening, 'assembly-warning')[:-1] + size, html.escape(form))


def font_faces():
    manifest = json.loads((FONTS / 'faces.json').read_text(encoding='utf-8'))
    rules = []
    for face in manifest['faces']:
        data = base64.b64encode((FONTS / face['file']).read_bytes()).decode('ascii')
        rules.append(
            "@font-face{font-family:'%s';src:url(data:font/woff2;base64,%s) format('woff2');"
            "font-weight:%s;font-style:%s;font-display:block}" % (face['family'], data, face['weight'], face['style'])
        )
    return '\n'.join(rules)


def build_slide(section, number, total, notes):
    opening = re.match(r'<section\b[^>]*>', section).group(0)
    inner = section[len(opening):-len('</section>')]

    # Presenter notes leave the slide: they are spoken, not shown.
    def take_note(match):
        notes.append('<p data-note-for="%d" hidden><b>%02d / %02d</b>%s</p>' % (number, number, total, match.group(1).strip()))
        return ''
    inner, taken = re.subn(r'<aside class="notes">(.*?)</aside>', take_note, inner, flags=re.S)
    if not taken:
        warnings.append('slide %d: no presenter note' % number)
    if 'class="head"' not in inner and attr(opening, 'data-head') != 'none':
        left = attr(opening, 'data-head') or ''
        right = attr(opening, 'data-head-right') or '%02d / %02d' % (number, total)
        inner = '\n<header class="head"><span>%s</span><span>%s</span></header>%s' % (left, right, inner)
    inner = re.sub(r'(<figure\b[^>]*>)(.*?)</figure>', lambda m: draw_figure(m, number), inner, flags=re.S)
    for entrance in re.findall(r'\bdata-step-in="([^"]*)"', inner):
        if entrance in RENAMED_ENTRANCES:
            warnings.append('slide %d: data-step-in="%s" is now "%s" -- the block rises until it is renamed'
                            % (number, entrance, RENAMED_ENTRANCES[entrance]))
        elif entrance not in ENTRANCES:
            warnings.append('slide %d: unknown step entrance data-step-in="%s" -- write "light" or "focus", or drop '
                            'the attribute for the default, which rises' % (number, entrance))
    inner = re.sub(r'<i\b[^>]*\bdata-icon="[^"]*"[^>]*>\s*</i>', lambda m: inline_icon(m.group(0), number), inner)
    inner = re.sub(r'<i class="arrow">\s*</i>', '<i class="arrow">%s</i>' % FLOW_ARROW, inner)
    return '%s%s</section>' % (opening, inner)


def assemble(source, fragment=False):
    title = re.search(r'<title\b([^>]*)>(.*?)</title>', source, re.S)
    lang = (attr(title.group(1), 'lang') if title else None) or LANG
    title = title.group(2).strip() if title else 'Deck'
    sections = re.findall(r'<section\b[^>]*>.*?</section>', source, re.S)
    if not sections:
        raise SystemExit('no <section class="slide"> in the source: write one section per slide')
    notes = []
    slides = [build_slide(section, number, len(sections), notes) for number, section in enumerate(sections, 1)]

    kit_css = (KIT / 'kit.css').read_text(encoding='utf-8')
    stage_css = (KIT / 'stage.css').read_text(encoding='utf-8')
    stage_js = (KIT / 'stage.js').read_text(encoding='utf-8')
    fonts = font_faces()
    uses_gap = any(re.search(r'class="[^"]*\bmissing\b', s) for s in slides)
    body = [
        ARROW_MARKER + (GAP_HATCH if uses_gap else ''),
        '<main class="stage" lang="%s">' % html.escape(lang, quote=True), '\n'.join(slides), '</main>',
        '<aside class="stage-notes" hidden>', '\n'.join(notes), '</aside>',
        '<pre class="stage-help" hidden></pre>',
        '<div class="stage-tip" hidden></div>',
        '<script>', stage_js, '</script>',
    ]
    if fragment:
        # The host wraps the page in its own shell and may pin a light colour scheme.
        return '\n'.join(['<title>%s</title>' % html.escape(title),
                          '<style>', ':root{color-scheme:dark}', fonts, kit_css, stage_css, WARNING_CSS, '</style>']
                         + body + ['']), len(sections)
    return '\n'.join([
        '<!doctype html>',
        '<html lang="%s">' % html.escape(lang, quote=True),
        '<head>',
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>%s</title>' % html.escape(title),
        '<style>', fonts, kit_css, stage_css, WARNING_CSS, '</style>',
        '</head>',
        '<body>',
    ] + body + ['</body>', '</html>', '']), len(sections)


def main(argv):
    fragment = '--fragment' in argv
    args = [a for a in argv if a != '--fragment']
    if len(args) != 1:
        raise SystemExit(__doc__)
    source_path = Path(args[0])
    out_path = source_path.with_name('deck.fragment.html' if fragment else 'deck.html')
    page, total = assemble(source_path.read_text(encoding='utf-8'), fragment)
    out_path.write_text(page, encoding='utf-8')
    print('%s: %d slides, %.1f kB' % (out_path, total, len(page.encode()) / 1000))
    for warning in warnings:
        print('warning: %s' % warning)


if __name__ == '__main__':
    main(sys.argv[1:])
