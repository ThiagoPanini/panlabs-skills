#!/usr/bin/env python3
"""The assembler (#274, from the #269 prototype): one deck source in, one offline HTML file out.

    python3 scripts/assemble.py <deck>/source.html               writes <deck>/deck.html
    python3 scripts/assemble.py <deck>/source.html --fragment    writes <deck>/deck.fragment.html

The source is an HTML fragment: a <title> with the deck's name -- and, in its lang, the
deck's language (or the lang of an <html> around it), pt-BR when it names none -- and one
<section class="slide"> per slide, in order. The assembler writes the header strip and the
page counter, inlines every icon cited by name, draws every declared chart with charts.py
(#278), moves each presenter note to the notes panel, and joins the embedded fonts, the
kit's CSS and the stage runtime into a single file saved beside the source. --fragment
writes the same deck without doctype, html, head or body, for a host page that supplies
its own shell. The deck's language goes on <html> and on the stage, where the stage
runtime reads it to write the key list (the review of #271), and it goes to charts.py,
which writes the numbers, the tooltip's context line and the accessible label of every
chart in it (#324).

It validates no vocabulary and refuses no markup. What it cannot do -- an icon name the
skill does not carry, a chart declaration the drawer cannot draw, a <section> that is not
closed or has no class="slide", something written outside every slide -- it prints as a
warning that says what to change and leaves visible on the slide, and the assembly still
finishes. It reads the source as HTML reads it where that matters: a comment is not read,
a > inside a quoted attribute ends no tag, a <section> used as a block does not end
the slide (#319), and an attribute is read in either quote, bare, in any case -- an icon by
its data-icon, an arrow, a chart and a note by their class, whatever else the tag carries
(#321). Everything it reads lives inside this skill, found from this file's own
folder.
"""
import base64
import html
import json
import re
import sys
from decimal import Decimal
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
KIT = SCRIPTS.parent / 'assets' / 'kit'
FONTS = KIT / 'fonts'
ICONS = KIT / 'icons' / 'lucide-icon-nodes.json'

# The chart drawer sits beside this file. Importing it must leave no __pycache__ in the skill.
sys.dont_write_bytecode = True
sys.path.insert(0, str(SCRIPTS))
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


# A tag's attributes up to its closing >, stepping over a quoted value: a > inside "..." or
# '...' is HTML like any other and ends nothing (#319). Every pattern that reads a tag is
# built on it.
ATTRS = r'''(?:"[^"]*"|'[^']*'|[^>"'])*'''
SECTION_TAG = re.compile(r'<(/?)section\b(%s)>' % ATTRS, re.I)
# What a source may hold outside its slides and lose nothing visible: the document shell.
SHELL = re.compile(r'<!doctype\b[^>]*>|</?(?:html|head|body)\b%s>|<meta\b%s>' % (ATTRS, ATTRS), re.I)
# One attribute of a tag, read the way HTML reads it (#321): the name in any case, and a value
# in double quotes, in single quotes or bare -- or none at all.
ATTR_PAIR = re.compile(r'''([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?''')


def attr(tag, name):
    """The value of an attribute of a tag: None when the tag has no such attribute, and an
    empty string when it has it with no value."""
    for found in ATTR_PAIR.finditer(tag):
        if found.group(1).lower() == name:
            return next((value for value in found.groups()[1:] if value is not None), '')
    return None


def classes(opening):
    """The class names of an opening tag, in either quote or bare."""
    return (attr(opening, 'class') or '').split()


def without_comments(source):
    """The source as HTML reads it: a comment is no markup. A <!-- never closed swallows the
    rest of the page in a browser, and here too -- with a warning, for it was never meant."""
    source = re.sub(r'<!--.*?-->', '', source, flags=re.S)
    opened = source.find('<!--')
    if opened != -1:
        warnings.append('the source has a <!-- that is never closed with -->: everything after it was read as part of the '
                        'comment, and left out of the deck -- close it')
        source = source[:opened]
    return source


def read_sections(source):
    """The slides of the source as (opening tag, inside) pairs, and the text outside them.

    The tags are walked with a depth, so a <section> used as a block inside a slide closes
    with its own </section> and does not end the slide. A <section class="slide"> met while a
    slide is open means that slide was never closed: the assembler closes it there, and says
    so, which keeps every later slide a slide. A slide still open at the end of the source is
    closed there, and warned."""
    slides, outside = [], []
    current = None  # [opening tag, where its inside begins, depth]
    outside_from = 0

    def end_slide(inner_end):
        opening, inner_from, depth = current
        slides.append((opening, source[inner_from:inner_end] + '</section>' * (depth - 1)))

    for tag in SECTION_TAG.finditer(source):
        closing = tag.group(1)
        if current is None:
            if not closing:
                outside.append(source[outside_from:tag.start()])
                current = [tag.group(0), tag.end(), 1]
        elif not closing:
            if 'slide' in classes(tag.group(0)):
                warnings.append('slide %d: no </section> before the <section> of slide %d -- the assembler closed it there: '
                                'write the </section>' % (len(slides) + 1, len(slides) + 2))
                end_slide(tag.start())
                current = [tag.group(0), tag.end(), 1]
            else:
                current[2] += 1
        else:
            current[2] -= 1
            if not current[2]:
                end_slide(tag.start())
                outside_from, current = tag.end(), None
    if current is not None:
        warnings.append('slide %d: no </section> at the end of the source -- the assembler closed it there: '
                        'write the </section>' % (len(slides) + 1))
        end_slide(len(source))
    else:
        outside.append(source[outside_from:])
    return slides, outside


def warn_outside(pieces):
    """The assembler writes the <section>s and the <title> and nothing else of the source:
    whatever else sits outside a slide is dropped, so it is said (#319)."""
    left = re.sub(r'<title\b%s>.*?</title>' % ATTRS, '', ' '.join(pieces), flags=re.S | re.I)
    left = ' '.join(SHELL.sub('', left).split())
    if left:
        warnings.append('outside any <section>: "%s" was dropped -- the assembler writes only the <section>s and the <title>; '
                        'put it inside a slide, with the style inline and colour and font from the kit tokens'
                        % (left if len(left) <= 60 else left[:60] + '...'))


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


def rewrite_attr(opening, name, change):
    """The opening tag with one attribute rewritten as change(its value, or None when it has none):
    one attribute, in whatever quote it was written, never a second one the browser would ignore."""
    for found in ATTR_PAIR.finditer(opening):
        if found.group(1).lower() == name:
            old = next((value for value in found.groups()[1:] if value is not None), '')
            return '%s%s="%s"%s' % (opening[:found.start()], name, change(old).replace('"', '&quot;'), opening[found.end():])
    body, close = (opening[:-2], '/>') if opening.endswith('/>') else (opening[:-1], '>')
    return '%s %s="%s"%s' % (body.rstrip(), name, change(None).replace('"', '&quot;'), close)


def with_class(opening, name):
    """The opening tag with one more class."""
    return rewrite_attr(opening, 'class', lambda old: '%s %s' % (old, name) if old else name)


def with_style(opening, declarations):
    """The opening tag with declarations added to the style it has, or in a style of its own."""
    return rewrite_attr(opening, 'style', lambda old: '%s;%s' % (old.strip().rstrip(';'), declarations) if old and old.strip() else declarations)


# A chart's declaration is the <script> of a figure whose type is application/json, in either
# quote and with any other attribute; a <figcaption> may sit beside it (#321).
SCRIPT = re.compile(r'<script\b(%s)>(.*?)</script\s*>' % ATTRS, re.S | re.I)
FIGCAPTION = re.compile(r'<figcaption\b%s>.*?</figcaption\s*>' % ATTRS, re.S | re.I)


def clip(text, size=60):
    text = ' '.join(text.split())
    return text if len(text) <= size else text[:size] + '...'


def declaration(body):
    """The JSON of the figure's declaration, and what the figure holds before and after it."""
    for script in SCRIPT.finditer(body):
        if (attr(script.group(1), 'type') or '').strip().lower() == 'application/json':
            return script.group(2), body[:script.start()], body[script.end():]
    return None


FIGURE = re.compile(r'(<figure\b%s>)(.*?)</figure\s*>' % ATTRS, re.S | re.I)


def draw_figures(inner, number, lang=LANG):
    """The chart figures of a slide drawn, wherever they stand. A <figure> that is no chart (a card
    with a caption, say) is passed over by its opening and looked into: its first </figure> is the
    end of the chart inside it, so the chart is read from there and not lost in a figure that is
    not drawn (the review of #271)."""
    out, at = [], 0
    while True:
        found = FIGURE.search(inner, at)
        if not found:
            return ''.join(out) + inner[at:]
        if 'chart' in classes(found.group(1)):
            out.append(inner[at:found.start()] + draw_figure(found, number, lang))
            at = found.end()
        else:
            out.append(inner[at:found.end(1)])
            at = found.end(1)


def draw_figure(match, number, lang=LANG):
    """Every <figure> whose class names chart, whatever else it carries: drawn from its
    JSON declaration, kept as it stands when it already holds an <svg>, and marked and
    warned when it holds neither -- a chart never leaves the slide silently."""
    opening, body = match.group(1), match.group(2)
    if 'chart' not in classes(opening):
        return match.group(0)
    found = declaration(body)
    if found:
        return draw_chart(opening, found[0], number, found[1], found[2], lang)
    if '<svg' in body:
        return match.group(0)
    held = clip(body)
    warnings.append('slide %d: chart not drawn: the figure holds no <script type="application/json"> '
                    'declaration%s -- put the chart\'s JSON inside it, and nothing else' % (number, ' (it holds "%s")' % held if held else ''))
    return '%s%s</figure>' % (with_class(opening, 'assembly-warning'), 'gráfico sem declaração')


def draw_chart(opening, raw, number, before='', after='', lang=LANG):
    """A declared chart is drawn by charts.py into its own figure, in the deck's language (#324),
    with what stood beside the declaration kept beside the drawing. One that cannot be drawn
    stays marked at the size it declared, and the warning says what to change. One that is drawn
    but with a number, a name or a part left out, or a number tied to its part by a hairline, is
    warned too, one line for each kind of loss (#328)."""
    try:
        spec = json.loads(raw, parse_float=Decimal)
    except json.JSONDecodeError as error:
        spec, reason = {}, 'its spec is not JSON: %s -- write the declaration as one JSON object' % error
    else:
        try:
            svg, left_out = charts.draw(spec, lang)
        except charts.SpecError as error:  # the drawer's message names what to change
            reason = str(error)
        except Exception as error:  # a drawer defect must not stop the deck: it stays visible
            reason = 'the drawer broke (%s: %s) -- declare the chart another way, or report it' % (type(error).__name__, error)
        else:
            for note in charts.unread_notes(spec) + charts.advice(spec) + left_out:
                warnings.append('slide %d: chart drawn, but %s' % (number, note))
            extra = clip(FIGCAPTION.sub('', before + after))
            if extra:
                warnings.append('slide %d: the chart\'s figure holds more than its declaration ("%s") -- it stays beside the drawing: '
                                'a figure holds the chart\'s JSON and, at most, a <figcaption>' % (number, extra))
            return '%s%s%s%s</figure>' % (opening, before, svg, after)
    spec = spec if isinstance(spec, dict) else {}
    warnings.append('slide %d: chart not drawn (form: %s): %s' % (number, spec.get('form'), reason))
    marked = with_class(opening, 'assembly-warning')
    box = [spec.get('width'), spec.get('height')]
    if all(isinstance(side, (int, float, Decimal)) and charts._finite(side) for side in box):   # a NaN has no size to mark
        marked = with_style(marked, 'width:%dpx;height:%dpx' % tuple(box))
    form = spec.get('form') if isinstance(spec.get('form'), str) else 'sem forma'
    return '%sgráfico não desenhado · %s</figure>' % (marked, html.escape(form))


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


def has_own_strip(inner):
    """The slide begins with a strip the author wrote: its first element carries class head.
    Only the first one counts -- a block of the author's that happens to be called head,
    deeper in the slide, is no strip (#319)."""
    first = re.match(r'\s*<[a-zA-Z][a-zA-Z0-9]*\b(%s)>' % ATTRS, inner)
    return bool(first) and 'head' in classes(first.group(1))


def flag_unread(inner, number):
    """What the source writes in a form the assembler does not read is warned with the form it
    does, and marked on the slide where it can be: an icon or an arrow on a tag it cannot draw
    in, a chart in anything but a <figure>. The reading is by name and class, never by the exact
    text, so nothing of these is dropped without a word (#321)."""
    def look(tag):
        name, here = tag.group(1).lower(), tag.group(2)
        icon = attr(here, 'data-icon')
        if icon is not None:
            warnings.append('slide %d: data-icon="%s" sits on a tag the assembler cannot turn into an icon: write it as '
                            '<i data-icon="%s"></i>, with nothing inside' % (number, icon, icon) if icon else
                            'slide %d: a data-icon with no name sits on a <%s>: write it as <i data-icon="search"></i>, '
                            'with the name of the icon and nothing inside' % (number, name))
        own = classes(here)
        if 'arrow' in own and not re.match(r'\s*<svg\b', tag.string[tag.end():], re.I):
            warnings.append('slide %d: <%s class="arrow"> %s, so no arrow is drawn in it: write it as <i class="arrow"></i>, '
                            'with nothing inside' % (number, name, 'holds something' if name == 'i' else 'is not an <i>'))
        if 'chart' in own and name != 'figure':
            warnings.append('slide %d: <%s class="chart"> is not a <figure>, so no chart is drawn in it: write it as '
                            '<figure class="chart"><script type="application/json">...</script></figure>' % (number, name))
            return '%sgráfico não desenhado · não é um <figure>' % with_class(tag.group(0), 'assembly-warning')
        return tag.group(0)
    return re.sub(r'<([a-zA-Z][a-zA-Z0-9]*)\b(%s)>' % ATTRS, look, inner)


def flag_steps(inner, number):
    """The numbers of data-step are warned when the stage would count them wrong (#330). The stage
    reads each one as Number(value) || 1 and takes the highest as the advances the slide has, so a
    value that is no whole number from 1 up (0, a word, nothing) is read as 1 and hides its block
    until the first advance, and a gap in the numbering (1 and 3, or a lone 3) is an advance that
    shows nothing. A value that is no whole number counts as step 1 here, as the stage counts it,
    so it is told once and not again as a gap."""
    given, bad = [], []
    for tag in re.finditer(r'<[a-zA-Z][a-zA-Z0-9]*\b(%s)>' % ATTRS, inner):
        value = attr(tag.group(1), 'data-step')
        if value is None:
            continue
        if re.fullmatch(r'0*[1-9][0-9]*', value.strip()):
            given.append(int(value))
        else:
            given.append(1)
            if value not in bad:
                bad.append(value)
    for value in bad:
        warnings.append('slide %d: data-step="%s" is not a whole number from 1 up, so the stage cannot count it -- a 0, a word '
                        'or nothing is read as 1 and hides the block until the first advance: write 1, 2, 3 in the order the '
                        'blocks come in, and no data-step on a block that is on the slide from the start' % (number, value))
    missing = [step for step in range(1, max(given, default=0) + 1) if step not in given]
    if missing:
        warnings.append('slide %d: data-step skips %s, and the stage counts %d advances all the same -- an advance at a missing '
                        'step shows nothing: number the steps 1 to %d with none left out'
                        % (number, ', '.join(str(step) for step in missing), max(given), max(given)))


def build_slide(opening, inner, number, total, notes, lang=LANG):
    if 'slide' not in classes(opening):
        had = classes(opening)
        warnings.append('slide %d: the <section> %s, so the stage will not show it and the spoken line of every later slide '
                        'shifts -- write class="slide"' % (number, 'has class="%s"' % ' '.join(had) if had else 'has no class'))

    # Presenter notes leave the slide: they are spoken, not shown. The <aside> is the one whose
    # class names notes, in either quote and with any other attribute (#321). The line goes in a
    # <div>, which holds whatever block the author wrote, and its NN / NN in a class of its own,
    # so nothing of the author's is taken for the label.
    taken = []

    def take_note(match):
        if 'notes' not in classes(match.group(1)):
            return match.group(0)
        taken.append(number)
        notes.append('<div data-note-for="%d" hidden><span class="note-count">%02d / %02d</span>%s</div>'
                     % (number, number, total, match.group(2).strip()))
        return ''
    inner = re.sub(r'<aside\b(%s)>(.*?)</aside\s*>' % ATTRS, take_note, inner, flags=re.S | re.I)
    if not taken:
        other = re.search(r'<aside\b%s>' % ATTRS, inner, re.I)
        warnings.append('slide %d: no presenter note%s' % (number, (
            ' -- the slide holds %s, which is not read as one: write the spoken line in an <aside class="notes">' % clip(other.group(0), 40))
            if other else ''))
    if not has_own_strip(inner) and attr(opening, 'data-head') != 'none':
        left = attr(opening, 'data-head') or ''
        right = attr(opening, 'data-head-right') or '%02d / %02d' % (number, total)
        inner = '\n<header class="head"><span>%s</span><span>%s</span></header>%s' % (left, right, inner)
    inner = draw_figures(inner, number, lang)
    for entrance in re.findall(r'\bdata-step-in="([^"]*)"', inner):
        if entrance in RENAMED_ENTRANCES:
            warnings.append('slide %d: data-step-in="%s" is now "%s" -- the block rises until it is renamed'
                            % (number, entrance, RENAMED_ENTRANCES[entrance]))
        elif entrance not in ENTRANCES:
            warnings.append('slide %d: unknown step entrance data-step-in="%s" -- write "light" or "focus", or drop '
                            'the attribute for the default, which rises' % (number, entrance))
    flag_steps(inner, number)
    # An icon is an empty <i>, closed or self-closed, and so is an arrow: the icon is the one that
    # names data-icon, the arrow the one whose class names arrow, which keeps every other attribute
    # it carries (KIT.md gives the arrow that arrives at a node the node's data-step). One that
    # holds something, or is no <i>, stays as written, and is warned: left open, the browser would
    # carry the rest of the slide, and every slide after it, inside it.
    def draw_empty(match):
        if attr(match.group(1), 'data-icon') is not None:
            return inline_icon(match.group(0), number)
        if 'arrow' in classes(match.group(1)):
            return '<i%s>%s</i>' % (match.group(1), FLOW_ARROW)
        return match.group(0)
    inner = re.sub(r'<i\b(%s)(?:/>|>\s*</i\s*>)' % ATTRS, draw_empty, inner, flags=re.I)
    inner = flag_unread(inner, number)
    return '%s%s</section>' % (opening, inner)


def assemble(source, fragment=False):
    source = without_comments(source)
    title = re.search(r'<title\b(%s)>(.*?)</title>' % ATTRS, source, re.S | re.I)
    page = re.search(r'<html\b(%s)>' % ATTRS, source, re.I)
    # The deck's language: the <title>'s lang, else the <html>'s of a source that is a whole
    # document, else pt-BR. pt_BR is the tag it means, pt-BR (#321).
    lang = ((attr(title.group(1), 'lang') if title else None) or (attr(page.group(1), 'lang') if page else None) or LANG).strip().replace('_', '-')
    # The title is HTML as the author wrote it, &amp; and all: it is written escaped once.
    title = html.escape(html.unescape(title.group(2).strip() if title else 'Deck'))
    sections, outside = read_sections(source)
    if not sections:
        raise SystemExit('no <section class="slide"> in the source: write one section per slide')
    warn_outside(outside)
    notes = []
    slides = [build_slide(opening, inner, number, len(sections), notes, lang) for number, (opening, inner) in enumerate(sections, 1)]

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
        return '\n'.join(['<title>%s</title>' % title,
                          '<style>', ':root{color-scheme:dark}', fonts, kit_css, stage_css, WARNING_CSS, '</style>']
                         + body + ['']), len(sections)
    return '\n'.join([
        '<!doctype html>',
        '<html lang="%s">' % html.escape(lang, quote=True),
        '<head>',
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>%s</title>' % title,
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
