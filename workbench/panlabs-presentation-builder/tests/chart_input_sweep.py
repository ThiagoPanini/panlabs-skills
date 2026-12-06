#!/usr/bin/env python3
# chart_input_sweep.py -- the in-process half of check-chart-input (#334): a valid declaration
# of each form, with one field at a time set to a value of the wrong type, handed to the
# drawer. The only answers the drawer may give are a drawing or a SpecError, the line that
# says what to change; any other exception is a crash the assembler reports as «the drawer
# broke» and the CLI as a traceback, and a call that does not return in time is a hang.
#
#   python3 -I chart_input_sweep.py <charts folder> <corpus source.html>
#
# Prints one JSON object on stdout: {"tried": n, "crashes": [[form, field, value, error]],
# "hangs": [[form, field, value]], "net": {"code": n, "err": text}}, the last being what main()
# does with a defect no check foresaw (render made to raise): exit 2 and one line is the promise.
# One valid base per form is the first declaration of that form in the corpus. It lives apart from the ruler because Node cannot call the drawer
# without a process a spec: ~4,000 of them would cost minutes, one process costs seconds.
import io
import json
import re
import signal
import sys
from decimal import Decimal

sys.dont_write_bytecode = True
sys.path.insert(0, sys.argv[1])
import charts  # noqa: E402

BAD = [None, True, 5, 2.5, "abc", "", [], [1], ["a", "b", "c"], {}, {"a": 1}, [[]], [{}], [None], -1, 0, 10 ** 9]
FIELDS = ["data", "values", "series", "x", "groups", "axes", "columns", "sides", "start", "reference", "references",
          "highlight", "highlight_point", "highlight_label", "total", "unit", "suffix", "decimals", "width", "height",
          "accent", "area", "ticks", "from_zero", "about", "context", "form", "max"]
ROWS = [[["A"]], [[1, 2]], [["A", 1, 2, 3]], [{"label": None, "value": 1}], [{"label": "A", "value": 1, "note": 5}],
        [{"label": "A", "from": 1}], [{"label": "A", "values": 5}], [{"label": "A", "values": []}], ["A"], [5],
        [{"label": "A", "value": 1, "text": 5}], [{"label": ["x"], "value": 1}]]


class Hang(Exception):
    pass


def _alarm(*_ignored):
    raise Hang()


def bases(corpus):
    found = {}
    for block in re.finditer(r'<script type="application/json">\s*(\{.*?\})\s*</script>', open(corpus, encoding="utf-8").read(), re.S):
        spec = json.loads(block.group(1))
        found.setdefault(spec["form"], spec)
    return found


def safety_net():
    """main() with a drawing that dies of something no check foresaw: what the CLI answers."""
    real_render, real_stdin, real_stderr = charts.render, sys.stdin, sys.stderr

    def broken(*_ignored, **_also):
        raise RuntimeError("planted defect")

    charts.render, sys.stdin, sys.stderr = broken, io.StringIO('{"form": "bars", "data": [["A", 1]]}'), io.StringIO()
    try:
        code = charts.main(["--check"])
        return {"code": code, "err": sys.stderr.getvalue()}
    except BaseException as error:  # a traceback is a failed net, said as one
        return {"code": -1, "err": f"Traceback: {type(error).__name__}: {error}"}
    finally:
        charts.render, sys.stdin, sys.stderr = real_render, real_stdin, real_stderr


def main():
    signal.signal(signal.SIGALRM, _alarm)
    tried, crashes, hangs = 0, [], []
    for form, base in bases(sys.argv[2]).items():
        tries = [(field, bad, dict(base, **{field: bad})) for field in FIELDS for bad in BAD]
        tries += [("data (row)", rows, dict(base, data=rows)) for rows in ROWS]
        for field, bad, spec in tries:
            tried += 1
            signal.alarm(3)
            try:
                charts.render(json.loads(json.dumps(spec), parse_float=Decimal))
            except charts.SpecError:
                pass
            except Hang:
                hangs.append([form, field, bad])
            except Exception as error:  # the whole point: anything but a SpecError is a defect
                crashes.append([form, field, bad, f"{type(error).__name__}: {error}"])
            finally:
                signal.alarm(0)
    print(json.dumps({"tried": tried, "crashes": crashes, "hangs": hangs, "net": safety_net()}))


if __name__ == "__main__":
    main()
