#!/usr/bin/env python3
"""The count without a browser (#284): reads a deck source before it is assembled and counts
what the text alone can count, slide by slide.

    python3 scripts/count.py <deck>/source.html               writes <deck>/count.json
    python3 scripts/count.py <deck>/source.html <out-dir>     writes <out-dir>/count.json

It serves twice. Before assembly it catches the long title the render would only show
after a correction pass; on a machine with no browser it is the only check there is, and
the deck goes out declared as neither rendered nor reviewed.

WHAT IT COUNTS, every finding a HINT -- a pointer for the self-review, never a failure:
  title-length     a <h2 class="title"> over 44 characters, the longest title the owner approved
  subtitle-length  a <p class="subtitle"> over 95 characters, the longest subtitle he approved
  slide-words      a slide over 110 words: what the slide shows -- title, subtitle, body,
                   source line -- not the presenter note nor a declared chart, whose words
                   the assembler draws and only the render check sees
  ready-contrast   the formula of NARRATIVE.md section 9, in Portuguese or in English -- «Não é X,
                   é Y», «Não é X, mas Y», «Não é X, e sim Y», «Não se trata de X, mas de Y», «É
                   mais do que um X, é um Y», «Não só X, como também Y»; «It's not X, it's Y»,
                   «More than X, it's Y», «Not only X, but also Y» -- in the title, the subtitle,
                   the body or the note. A formula broken by a <br>, split between the title and
                   the subtitle, or said in two sibling statements (.t-statement) is still the
                   formula; two cards, two paragraphs or two rows are not stitched together. A
                   contrast that says something of the subject is not the formula (the
                   kit-examples deck's slide 08: «O slide é a parte fácil. Difícil é ter uma
                   história que ele prove.», «Não é rápida, mas mede tudo», «Mais que 40 equipes
                   usam, é o padrão», «If the build is not green, the deploy stops»), and a quoted
                   formula is a mention, not a use. In English an article opens the Y only after
                   «but».
The title and subtitle limits are a DENSITY: the longest the owner approved, not the line the
render holds (it holds about 55 and 105 characters, by the text); whether a line broke is the
render check's title-one-line, by the painted width.
A word is what the render check's word count takes from the painted slide: a run that
starts with a letter or a digit. THE TWO COUNTS AGREE on every slide with no chart where
what the source says is what the browser paints: a tag that cuts a word with no space
(«35<span>k</span>») leaves one word, as does an optional break («<wbr>»); text the browser
does not paint -- hidden, display:none, visibility:hidden, noscript, an svg's title and desc --
is not counted; two elements side by side with no space between them are two words (a stack of
boxes), and so is an element the kit paints as a box inside the line (the .tag, the code's .ln,
read from assets/kit/kit.css) or as a block (the small of a .node or a .card, the code's .hl, a child of a
.rows -- a child, not a descendant: the b inside a cell is still inline -- read from the same file), or
as a line of its own by its style attribute (<span style="display:block">, a line inside one thought,
as a <br> is): the words around it do not glue to it. Where only the page's own stylesheet knows -- two inline spans with nothing between them, painted
as one run or as two boxes -- the source cannot tell, and the render check's count is the true one.

THE RESULT HAS THE SHAPE OF check.cjs's: deck, count, verdict { failures, hints }, rulers
[{ name, output, repair }], document { failures, hints } and slides [{ n, failures, hints,
counted }], every entry { ruler, slide, place, measure }; `failures` is always empty, and
`counted` holds the title and subtitle lengths and the word count of each slide.

THE EXIT CODE NEVER SAYS FAILURE:
  0  counted, hints or not
  2  usage: no source at that path, or no <section> in it
  4  the count itself broke
It opens no browser and reads the source, the words line in scripts/rulers/slide-words.json and the kit's
stylesheet in assets/kit/kit.css (the classes it paints as boxes): Python's standard library only.
"""
import html.parser
import json
import re
import sys
from pathlib import Path

TITLE_MAX = 44
SUBTITLE_MAX = 95
# The words-per-slide ceiling is the render ruler's, drawn once in scripts/rulers/slide-words.json.
WORDS_MAX = json.loads((Path(__file__).resolve().parent / 'rulers' / 'slide-words.json').read_text(encoding='utf-8'))['WORDS_MAX']

RULERS = [
    {'name': 'title-length', 'output': 'hint',
     'repair': 'cut the title to %d characters or fewer, the density of the approved slides; whether it holds one line is for the render check to say' % TITLE_MAX},
    {'name': 'subtitle-length', 'output': 'hint',
     'repair': 'cut the subtitle to %d characters or fewer, the density of the approved slides; whether it holds one line is for the render check to say' % SUBTITLE_MAX},
    {'name': 'slide-words', 'output': 'hint',
     'repair': 'cut the slide to %d words or fewer: keep what proves the title, move the rest to another slide or drop it' % WORDS_MAX},
    {'name': 'ready-contrast', 'output': 'hint',
     'repair': 'say only the Y, with the fact: the ready contrast is a mark of machine text (NARRATIVE.md section 9)'},
]

WORD = re.compile(r'[^\W_](?:[^\W_]|[.,:×%-])*')
# Inline elements run on inside a sentence; every other element ends a run of text, so a
# formula is never stitched together from two cards. Where an inline element touches text with
# no space (`35<span>k</span>`, `<span class="ln">1</span>.slide`) the browser paints one run,
# and the word is one; where it touches another element (`<span class="t-26">…</span><span
# class="p-20">…`, the kit's stacks) the browser paints two boxes, and they are two words; and an
# element the kit paints as a box inside the line (inline-block: the .tag, the code's .ln, read
# from assets/kit/kit.css) is a box wherever it sits, and one it paints as a block (the small of a .node,
# the code's .hl) is not an inline element at all. An svg's tspan only ever runs on.
EDGE = '\0'
JOIN = '\1'
INLINE = {'a', 'abbr', 'b', 'cite', 'code', 'em', 'i', 'kbd', 'mark', 'q', 's', 'small',
          'span', 'strong', 'sub', 'sup', 'time', 'tspan', 'u', 'var'}
RUNS_ON = {'tspan', 'textpath'}
VOID = {'area', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param',
        'source', 'track', 'wbr'}
UNREAD = {'script', 'style', 'template', 'noscript'}
NOT_PAINTED = re.compile(r'display\s*:\s*none|visibility\s*:\s*hidden', re.I)
INLINE_BOX = re.compile(r'display\s*:\s*inline-(?:block|flex|grid|table)', re.I)
KIT_CSS = Path(__file__).resolve().parent.parent / 'assets' / 'kit' / 'kit.css'


def kit_boxes():
    """The classes the kit paints as a box inside a line, read from its stylesheet; none when
    the skill has no kit beside it."""
    try:
        css = re.sub(r'/\*.*?\*/', '', KIT_CSS.read_text(encoding='utf-8'), flags=re.S)
    except OSError:
        return set()
    boxes = set()
    for selectors, body in re.findall(r'([^{}]+)\{([^{}]*)\}', css):
        if INLINE_BOX.search(body):
            for selector in selectors.split(','):
                boxes.update(re.findall(r'\.([\w-]+)', re.split(r'[\s>+~]+', selector.strip())[-1]))
    return boxes


BOXES = kit_boxes()

BLOCK_DISPLAY = re.compile(r'display\s*:\s*(?:block|flex|grid|table|list-item|flow-root)\b', re.I)


def kit_blocks():
    """What the kit paints as a block although its tag runs on inside a line (the `small` of a .node
    or a .card, the code's .hl, the .arrow, a child of a .rows), read from its stylesheet as (tag,
    classes, classes some ancestor must carry, classes the parent must carry) -- the tag empty when
    the rule names only a class, the parent's classes empty unless the rule says `>`: `.rows > *` is
    a child of a .rows, never a descendant. A sibling combinator names no ancestor, so such a rule is
    left out; none when the skill has no kit beside it."""
    try:
        css = re.sub(r'/\*.*?\*/', '', KIT_CSS.read_text(encoding='utf-8'), flags=re.S)
    except OSError:
        return []
    blocks = []
    for selectors, body in re.findall(r'([^{}]+)\{([^{}]*)\}', css):
        if not BLOCK_DISPLAY.search(body):
            continue
        for selector in selectors.split(','):
            if ':' in selector or '[' in selector:
                continue
            tokens = re.findall(r'[>+~]|[^\s>+~]+', selector.strip())
            if any(t in '+~' for t in tokens):
                continue
            parts = [t for t in tokens if t != '>']
            tag = re.match(r'[a-z][a-z0-9]*', parts[-1])
            parent = frozenset(re.findall(r'\.([\w-]+)', parts[-2])) if len(tokens) > 1 and tokens[-2] == '>' else frozenset()
            blocks.append((tag.group(0) if tag else '', frozenset(re.findall(r'\.([\w-]+)', parts[-1])),
                           frozenset(re.findall(r'\.([\w-]+)', ' '.join(parts[:-1]))), parent))
    return blocks


BLOCKS = kit_blocks()
STATEMENT = 't-statement'

QUOTED = re.compile(r'«[^»\n]*»|“[^”\n]*”|"[^"\n]*"')
VERB = r'(é|são|foi|era|será|seria|está|estão)'
# X of «não é X, é Y»: up to 80 characters, a comma allowed («Não é rápido, barato nem simples, é correto»).
CLAUSE = r'[^\n.!?;:—–]{1,80}?'
NOUN_PHRASE = r'(?:um|uma|uns|umas|o|a|os|as|de|do|da|dos|das|sobre|para|como)'
SENTENCE_START = r'(?:^|(?<=[.!?…]\s))'
# English: a subject, to be, not -- «It's not», «This isn't», «They are not» -- and the pronoun
# that answers it: «it's», «they are».
EN_PRON = r"(?:it|this|that|they|these|those|we|you|he|she|there)"
EN_BE = r"(?:['’](?:s|re)|\s+(?:is|are|was|were))"
EN_NOT = r"(?:" + EN_BE + r"\s+not|\s*(?:isn|aren|wasn|weren)['’]t)"
EN_YES = EN_PRON + EN_BE + r"\b"
READY_CONTRAST = [
    # «Não é X, é Y», «Não é sobre X, é sobre Y», «não é X. É Y», «Não é X, mas um Y», «Não é X, e sim Y»
    re.compile(r'\bnão\s+' + VERB + r'\s' + CLAUSE + r'[,;:.—–]\s*'
               r'(?:(?:mas\s+)?\1\b|(?:mas|e)\s+sim\b|mas\s+' + NOUN_PHRASE + r'\b)', re.I),
    # «Não se trata de X, mas de Y»
    re.compile(r'\bnão\s+se\s+trata\s+(?:de|do|da|dos|das)\s' + CLAUSE + r'[,;:.—–]\s*(?:mas|e\s+sim)\b', re.I),
    # «É mais do que um X, é um Y», «Mais do que um X, é um Y»; «mais que 40» is a quantity, not the formula
    re.compile(r'\b(é|são)\s+mais\s+(?:do\s+)?que\s(?!\d)' + CLAUSE + r'[,;:.—–]\s*\1\b', re.I),
    re.compile(SENTENCE_START + r'mais\s+(?:do\s+)?que\s(?!\d)' + CLAUSE + r'[,;:.—–]\s*(?:é|são)\b', re.I | re.M),
    # «Não só X, mas também Y», «não apenas X, mas Y», «Não só X, como também Y»
    re.compile(r'\bnão\s+(?:só|apenas|somente)\s[^\n.!?;:—–]{1,80}?\b(?:mas|como\s+também)\b', re.I),
    # «It's not X, it's Y», «This isn't just X, it's Y», «It's not X. It's Y», «It's not X, but Y». An article
    # opens the Y only after «but», as «mas um» does in Portuguese: «If the build is not green, the deploy
    # stops» is a condition, and «and» does not link the two halves.
    re.compile(r"\b\w+" + EN_NOT + r'\s' + CLAUSE + r'[,;:.—–]\s*'
               r"(?:(?:but\s+)?" + EN_YES + r"|but\s+(?:about|an?|the|rather|instead|actually)\b|(?:rather|instead)\b)", re.I),
    # «Passkeys are more than X, they are Y», «More than X, it's Y»
    re.compile(r"\b\w+" + EN_BE + r'\s+more\s+than\s(?!\d)' + CLAUSE + r'[,;:.—–]\s*' + EN_YES, re.I),
    re.compile(SENTENCE_START + r'more\s+than\s(?!\d)' + CLAUSE + r'[,;:.—–]\s*' + EN_YES, re.I | re.M),
    # «Not only X, but also Y», «Not just X, but Y»
    re.compile(r'\bnot\s+(?:only|just|merely|simply)\s[^\n.!?;:—–]{1,80}?\bbut\b', re.I),
]


class Slides(html.parser.HTMLParser):
    """Splits the source into its top-level <section>s, and each into the text of its title,
    subtitle, note and body, in the order the assembler numbers them."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.slides = []
        self.open = []          # (tag, part, is a .t-statement, is a box, its classes, runs on inside the line, is a line of its own inside the thought) of every element open inside the current slide
        self.tail = ''          # the last character the slide's text ended on, '' at a block edge
        self.pending = []       # the lists an inline end edge was just written to, until text follows
        self.after_statement = None   # the depth a .t-statement block just closed at, nothing between

    def runs_on(self, tag, classes):
        """Whether the element runs on inside its line: an inline tag the kit does not paint as a block."""
        if tag not in INLINE:
            return False
        here = set(classes)
        above = set().union(*[o[4] for o in self.open])
        parent = self.open[-1][4]
        return not any((not t or t == tag) and c <= here and a <= above and p <= parent for t, c, a, p in BLOCKS)

    def handle_starttag(self, tag, attrs):
        if not self.open:
            if tag == 'section':
                self.slides.append({'title': [], 'subtitle': [], 'notes': [], 'body': [], 'shown': []})
                self.open.append((tag, None, False, False, frozenset(), False, False))
                self.tail = ''
                self.pending = []
                self.after_statement = None
            return
        if tag in VOID:
            self.void(tag)
            return
        attrs = dict(attrs)
        classes = (attrs.get('class') or '').split()
        part = None
        if tag in UNREAD or 'hidden' in attrs or NOT_PAINTED.search(attrs.get('style') or '') \
                or (tag in ('title', 'desc') and any(o[0] == 'svg' for o in self.open)):
            part = 'unread'
        elif tag == 'aside' and 'notes' in classes:
            part = 'notes'
        elif 'title' in classes:
            part = 'title'
        elif 'subtitle' in classes:
            part = 'subtitle'
        joined = STATEMENT in classes and self.after_statement == len(self.open)
        # A style attribute that paints an inline tag as a block gives it a line of its own, but inside one
        # thought, as a <br> does (the two-tone statement of the kit's example 08): its words never glue to
        # the text beside it, and the formula it parts is still the formula.
        lined = tag in INLINE and bool(BLOCK_DISPLAY.search(attrs.get('style') or ''))
        inline = not lined and self.runs_on(tag, classes)
        box = inline and (bool(BOXES.intersection(classes)) or bool(INLINE_BOX.search(attrs.get('style') or '')))
        self.after_statement = None
        self.flush_edge()
        self.open.append((tag, part, STATEMENT in classes, box, frozenset(classes), inline, lined))
        if joined:
            self.text(JOIN)
        if tag in RUNS_ON:
            return
        if lined:
            self.text(' ')
        elif inline:
            # Touching text, the element runs on into it; touching another element, it is a box.
            if box or not self.tail or self.tail.isspace() or self.tail == EDGE:
                self.text(EDGE)
        else:
            self.text('\n')

    def handle_startendtag(self, tag, attrs):
        if not self.open:
            return
        if tag in VOID:
            self.void(tag)
        else:
            self.flush_edge()
            self.after_statement = None
            if tag not in RUNS_ON:
                classes = (dict(attrs).get('class') or '').split()
                self.text(EDGE if self.runs_on(tag, classes) else '\n')

    def handle_endtag(self, tag):
        for i in range(len(self.open) - 1, -1, -1):
            if self.open[i][0] == tag:
                statement, box, inline, lined = self.open[i][2], self.open[i][3], self.open[i][5], self.open[i][6]
                del self.open[i:]
                self.flush_edge()
                self.after_statement = len(self.open) if statement else None
                if self.open and tag not in RUNS_ON:
                    if lined:
                        self.text(' ')
                    elif inline:
                        written = self.text(EDGE)
                        self.pending = [] if box else written
                    else:
                        self.text('\n')
                return

    def handle_data(self, data):
        if self.open:
            if data.strip():
                self.after_statement = None
            if self.pending and data[:1] and not data[:1].isspace():
                for chunks in self.pending:
                    chunks.pop()    # the element ends on the text that follows: no edge between
                self.tail = ''
            self.pending = []
            self.text(data)

    def void(self, tag):
        """<br> parts two words as a space does; <wbr> parts nothing; the rest end a run."""
        self.flush_edge()
        self.after_statement = None
        if tag == 'br':
            self.text(' ')
        elif tag != 'wbr':
            self.text('\n')

    def flush_edge(self):
        self.pending = []

    def text(self, data):
        """Writes `data` into the lists of the parts open now, and gives the lists back."""
        self.pending = []
        parts = [p[1] for p in self.open if p[1]]
        if 'unread' in parts:
            return []
        slide = self.slides[-1]
        written = []
        if 'notes' in parts:
            written.append(slide['notes'])
        else:
            written.append(slide['shown'])
            written.append(slide['title'] if 'title' in parts else slide['subtitle'] if 'subtitle' in parts else slide['body'])
        for chunks in written:
            chunks.append(data)
        self.tail = data[-1:] if data else self.tail
        return written


def flat(chunks, edge=''):
    return re.sub(r'\s+', ' ', ''.join(chunks).replace(JOIN, ' ').replace(EDGE, edge)).strip()


def runs(chunks):
    """The text as runs a formula may live in: one per block, spaces collapsed, the lines of a
    <br> and the sibling statements of one thought in a single run."""
    text = re.sub(r'\s*' + JOIN + r'\s*', ' ', ''.join(chunks).replace(EDGE, ' '))
    return [r for r in (re.sub(r'[^\S\n]+', ' ', line).strip() for line in text.split('\n')) if r]


def contrasts(text, cut=None):
    """The formula's excerpts in `text`, quoted mentions aside. With `cut`, only those that run
    across that offset: the formula that starts in the title and ends in the subtitle."""
    bare = QUOTED.sub(' ', text) if cut is None else text
    for pattern in READY_CONTRAST:
        for m in pattern.finditer(bare):
            if cut is not None and not m.start() < cut < m.end():
                continue
            end = re.search(r'[.!?…]', bare[m.end():])
            stop = m.end() + end.end() if end else min(len(bare), m.end() + 60)
            yield bare[m.start():stop].strip()


def count(source):
    parser = Slides()
    parser.feed(source)
    parser.close()
    slides = []
    for n, raw in enumerate(parser.slides, 1):
        hints = []
        title, subtitle = flat(raw['title']), flat(raw['subtitle'])
        words = len(WORD.findall(flat(raw['shown'], edge=' ')))
        if len(title) > TITLE_MAX:
            hints.append({'ruler': 'title-length', 'slide': n, 'place': 'title «%s»' % title,
                          'measure': '%d characters, over %d' % (len(title), TITLE_MAX)})
        if len(subtitle) > SUBTITLE_MAX:
            hints.append({'ruler': 'subtitle-length', 'slide': n, 'place': 'subtitle «%s»' % subtitle,
                          'measure': '%d characters, over %d' % (len(subtitle), SUBTITLE_MAX)})
        if words > WORDS_MAX:
            hints.append({'ruler': 'slide-words', 'slide': n, 'place': 'the slide',
                          'measure': '%d words, over %d' % (words, WORDS_MAX)})
        for part in ('title', 'subtitle', 'body', 'notes'):
            for line in runs(raw[part]):
                for excerpt in contrasts(line):
                    hints.append({'ruler': 'ready-contrast', 'slide': n, 'place': '%s «%s»' % (part, excerpt),
                                  'measure': 'the ready contrast, «não é X, é Y»'})
        # The title and the subtitle are one thought on the slide: «Não é sobre X.» over «É sobre Y.»
        head, sub = ' '.join(runs(raw['title'])), ' '.join(runs(raw['subtitle']))
        if head and sub:
            joined = QUOTED.sub(' ', head) + ' ' + QUOTED.sub(' ', sub)
            for excerpt in contrasts(joined, cut=len(QUOTED.sub(' ', head)) + 1):
                hints.append({'ruler': 'ready-contrast', 'slide': n, 'place': 'title and subtitle «%s»' % excerpt,
                              'measure': 'the ready contrast, «não é X, é Y»'})
        slides.append({'n': n, 'failures': [], 'hints': hints,
                       'counted': {'title': len(title) or None, 'subtitle': len(subtitle) or None, 'words': words}})
    return slides


def report(result, out):
    print('%s: %d slides counted in the source, no browser, %d ruler(s)'
          % (out, result['count'], len(result['rulers'])))
    entries = result['document']['hints'] + [e for s in result['slides'] for e in s['hints']]
    for ruler in result['rulers']:
        mine = [e for e in entries if e['ruler'] == ruler['name']]
        for e in mine:
            print('hint · %s · slide %d · %s · %s' % (e['ruler'], e['slide'], e['place'], e['measure']))
        if mine:
            print('  → %s' % ruler['repair'])
    print('verdict: %d hint(s), counted in the source -- no failure is ever counted here, and nothing '
          'was rendered: only the render check looks at the deck' % result['verdict']['hints'])


def main(argv):
    if len(argv) not in (1, 2) or not Path(argv[0]).is_file():
        print('usage: python3 scripts/count.py <deck>/source.html [<out-dir>] -- name a deck source that exists',
              file=sys.stderr)
        return 2
    source_path = Path(argv[0])
    slides = count(source_path.read_text(encoding='utf-8'))
    if not slides:
        print('usage: %s has no <section> -- a deck source holds one <section class="slide"> per slide'
              % source_path, file=sys.stderr)
        return 2
    hints = sum(len(s['hints']) for s in slides)
    result = {
        'deck': str(source_path.resolve()), 'count': len(slides),
        'verdict': {'failures': 0, 'hints': hints},
        'rulers': RULERS,
        'document': {'failures': [], 'hints': []},
        'slides': slides,
    }
    out = Path(argv[1]) if len(argv) == 2 else source_path.parent
    out.mkdir(parents=True, exist_ok=True)
    (out / 'count.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    report(result, out / 'count.json')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as error:  # a broken count is not a finding: it must not read as one
        print('not counted: the count could not run -- %s: %s' % (type(error).__name__, error), file=sys.stderr)
        sys.exit(4)
