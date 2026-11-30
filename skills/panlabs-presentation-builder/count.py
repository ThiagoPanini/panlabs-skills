#!/usr/bin/env python3
"""The count without a browser (#284): reads a deck source before it is assembled and counts
what the text alone can count, slide by slide.

    python3 count.py <deck>/source.html               writes <deck>/count.json
    python3 count.py <deck>/source.html <out-dir>     writes <out-dir>/count.json

It serves twice. Before assembly it catches the long title the render would only show
after a correction pass; on a machine with no browser it is the only check there is, and
the deck goes out declared as neither rendered nor reviewed.

WHAT IT COUNTS, every finding a HINT -- a pointer for the self-review, never a failure:
  title-length     a <h2 class="title"> over 44 characters (kit/KIT.md: one line)
  subtitle-length  a <p class="subtitle"> over 95 characters
  slide-words      a slide over 110 words: what the slide shows -- title, subtitle, body,
                   source line -- not the presenter note nor a declared chart, whose words
                   the assembler draws and only the render check sees
  ready-contrast   the formula of NARRATIVE.md section 9 -- «Não é X, é Y», «Não é sobre X, é
                   sobre Y», «É mais do que um X, é um Y», «Não só X, mas também Y» -- in the
                   title, the subtitle, the body or the note. A contrast that says something
                   of the subject is not the formula (the kit-examples deck's slide 08: «O slide é a
                   parte fácil. Difícil é ter uma história que ele prove.»), and a quoted
                   formula is a mention, not a use.
A word is what the render check's word count takes from the painted slide: a run that
starts with a letter or a digit. On a slide with no chart the two counts agree.

THE RESULT HAS THE SHAPE OF check.cjs's: deck, count, verdict { failures, hints }, rulers
[{ name, output, repair }], document { failures, hints } and slides [{ n, failures, hints,
counted }], every entry { ruler, slide, place, measure }; `failures` is always empty, and
`counted` holds the title and subtitle lengths and the word count of each slide.

THE EXIT CODE NEVER SAYS FAILURE:
  0  counted, hints or not
  2  usage: no source at that path, or no <section> in it
  4  the count itself broke
It opens no browser and reads nothing but the source: Python's standard library only.
"""
import html.parser
import json
import re
import sys
from pathlib import Path

TITLE_MAX = 44
SUBTITLE_MAX = 95
# The words-per-slide ceiling is the render ruler's, drawn once in rulers/slide-words.json.
WORDS_MAX = json.loads((Path(__file__).resolve().parent / 'rulers' / 'slide-words.json').read_text(encoding='utf-8'))['WORDS_MAX']

RULERS = [
    {'name': 'title-length', 'output': 'hint',
     'repair': 'cut the title to %d characters or fewer, so it holds one line' % TITLE_MAX},
    {'name': 'subtitle-length', 'output': 'hint',
     'repair': 'cut the subtitle to %d characters or fewer, so it holds one line' % SUBTITLE_MAX},
    {'name': 'slide-words', 'output': 'hint',
     'repair': 'cut the slide to %d words or fewer: keep what proves the title, move the rest to another slide or drop it' % WORDS_MAX},
    {'name': 'ready-contrast', 'output': 'hint',
     'repair': 'say only the Y, with the fact: the ready contrast is a mark of machine text (NARRATIVE.md section 9)'},
]

WORD = re.compile(r'[^\W_](?:[^\W_]|[.,:×%-])*')
# Inline elements run on inside a sentence; every other element ends a run of text, so a
# formula is never stitched together from two cards. An inline edge still parts two words:
# the kit stacks spans in flex columns (`<span class="t-26">…</span><span class="p-20">…`),
# where the browser paints them as two lines, and so counts them as two words.
EDGE = '\0'
INLINE = {'a', 'abbr', 'b', 'cite', 'code', 'em', 'i', 'kbd', 'mark', 'q', 's', 'small',
          'span', 'strong', 'sub', 'sup', 'time', 'tspan', 'u', 'var'}
VOID = {'area', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param',
        'source', 'track', 'wbr'}
UNREAD = {'script', 'style', 'template'}

QUOTED = re.compile(r'«[^»\n]*»|“[^”\n]*”|"[^"\n]*"')
VERB = r'(é|são|foi|era|será|seria|está|estão)'
CLAUSE = r'[^\n.!?;:,—–]{1,80}?'
READY_CONTRAST = [
    # «Não é X, é Y», «Não é sobre X, é sobre Y», «não é X. É Y»
    re.compile(r'\bnão\s+' + VERB + r'\s' + CLAUSE + r'[,;:.—–]\s*(?:mas\s+)?\1\b', re.I),
    # «É mais do que um X, é um Y»
    re.compile(r'\b(é|são)\s+mais\s+(?:do\s+)?que\s' + CLAUSE + r'[,;:.—–]\s*\1\b', re.I),
    # «Não só X, mas também Y», «não apenas X, mas Y»
    re.compile(r'\bnão\s+(?:só|apenas|somente)\s[^\n.!?;:—–]{1,80}?\bmas\b', re.I),
]


class Slides(html.parser.HTMLParser):
    """Splits the source into its top-level <section>s, and each into the text of its title,
    subtitle, note and body, in the order the assembler numbers them."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.slides = []
        self.open = []          # (tag, part) of every element open inside the current slide

    def handle_starttag(self, tag, attrs):
        if not self.open:
            if tag == 'section':
                self.slides.append({'title': [], 'subtitle': [], 'notes': [], 'body': [], 'shown': []})
                self.open.append((tag, None))
            return
        if tag in VOID:
            self.text('\n')
            return
        classes = (dict(attrs).get('class') or '').split()
        part = None
        if tag in UNREAD:
            part = 'unread'
        elif tag == 'aside' and 'notes' in classes:
            part = 'notes'
        elif 'title' in classes:
            part = 'title'
        elif 'subtitle' in classes:
            part = 'subtitle'
        self.open.append((tag, part))
        self.text(EDGE if tag in INLINE else '\n')

    def handle_startendtag(self, tag, attrs):
        if self.open:
            self.text(EDGE if tag in INLINE else '\n')

    def handle_endtag(self, tag):
        for i in range(len(self.open) - 1, -1, -1):
            if self.open[i][0] == tag:
                del self.open[i:]
                if self.open:
                    self.text(EDGE if tag in INLINE else '\n')
                return

    def handle_data(self, data):
        if self.open:
            self.text(data)

    def text(self, data):
        parts = [p for _, p in self.open if p]
        if 'unread' in parts:
            return
        slide = self.slides[-1]
        if 'notes' in parts:
            slide['notes'].append(data)
            return
        slide['shown'].append(data)
        if 'title' in parts:
            slide['title'].append(data)
        elif 'subtitle' in parts:
            slide['subtitle'].append(data)
        else:
            slide['body'].append(data)


def flat(chunks, edge=''):
    return re.sub(r'\s+', ' ', ''.join(chunks).replace(EDGE, edge)).strip()


def runs(chunks):
    """The text as runs a formula may live in: one per block, spaces collapsed."""
    text = ''.join(chunks).replace(EDGE, '')
    return [r for r in (re.sub(r'[^\S\n]+', ' ', line).strip() for line in text.split('\n')) if r]


def contrasts(text):
    bare = QUOTED.sub(' ', text)
    for pattern in READY_CONTRAST:
        for m in pattern.finditer(bare):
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
        print('usage: python3 count.py <deck>/source.html [<out-dir>] -- name a deck source that exists',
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
