#!/usr/bin/env python3
"""The proof of the `deliver` job: its own steps, read from the workflow, run against a fake GitHub.

    python3 scripts/deliver-proof/cases.py <workflow.yml>

The job writes to `main`, and nothing but a real delivery would run it. Here `bin/gh` plays
GitHub and `bin/sleep` records the wait. What GitHub itself decides is not proved: whether it
accepts the token, the ruleset and the merge.
"""
import json, os, pathlib, re, subprocess, sys, tempfile, textwrap
from concurrent.futures import ThreadPoolExecutor

BIN = pathlib.Path(__file__).resolve().parent / "bin"
BRANCH = "feature/improving-skills"
LIMIT = 65536  # characters GitHub takes in the body of a pull request

# The conditions `deliver()` below plays by hand. The first case compares them with the workflow.
CONDITIONS = [None, "steps.merge.outputs.pr", "${{ !cancelled() && steps.merge.outputs.pr }}"]


def read_job(workflow):
    """The text of the job, and (condition, script) of each step. It reads the layout of that file, not YAML."""
    job = workflow.partition("\n  deliver:\n")[2]
    steps = []
    for step in job.split("\n      - name: ")[1:]:
        condition = re.search(r"^        if: (.+)$", step, re.M)
        script = re.search(r"^        run: \|\n((?:          .*\n|\s*\n)+)", step + "\n", re.M)
        steps.append((condition and condition[1], textwrap.dedent(script[1]) if script else None))
    return job, steps


def commit(message, parents=1):
    return {"commit": {"message": message}, "parents": [{}] * parents}


COMMITS = [commit("One\n\nCloses #10"), commit("Merge x", parents=2), commit("Two\n\nCloses #11")]


def deliver(steps, **start):
    """One run of the job from a starting state: the exit code of each step (None: skipped), the end state, the log."""
    state = dict(tip="sha", commits=COMMITS, pr=None, conflict=False, unknown=0, native=False, merged=False,
                 already_closed=[], missing_issues=[], closed_by_github=[], closed_by_job=[], log=[]) | start
    with tempfile.TemporaryDirectory() as bench:
        bench = pathlib.Path(bench)
        files = {name: bench / name for name in ("state", "output", "sleep")}
        files["state"].write_text(json.dumps(state))
        files["output"].touch(), files["sleep"].touch(), (bench / "work").mkdir()
        env = {"PATH": f"{BIN}:{os.environ['PATH']}", "HOME": str(bench), "LC_ALL": "C.UTF-8",
               "FAKE_STATE": str(files["state"]), "FAKE_SLEEP": str(files["sleep"]),
               "GITHUB_OUTPUT": str(files["output"]), "GITHUB_SHA": "sha", "GITHUB_REF": f"refs/heads/{BRANCH}",
               "GITHUB_REF_NAME": BRANCH, "GITHUB_REPOSITORY_OWNER": "owner", "REPOSITORY_ID": "R"}
        codes, log = [], ""
        for number, (_, script) in enumerate(steps):
            merged = bool(files["output"].read_text())
            if (number > 0 and not merged) or (number == 1 and codes[0] != 0):
                codes.append(None)
                continue
            ran = subprocess.run(["bash", "-e", "-c", script], cwd=bench / "work", env=env, text=True, capture_output=True)
            codes.append(ran.returncode)
            log += ran.stdout + ran.stderr
        state = json.loads(files["state"].read_text())
        state["waits"] = files["sleep"].read_text().split()
    return codes, state, log


DONE, STOPPED, REFUSED = [0, 0, 0], [0, None, None], [1, None, None]

PROSE = """Isto não fix #13, e fixes #3, Resolved: #4
vem de `Closes #12` e do Closes #14 no meio
`Closes #15`
- Closes #16
prefixes #5 Closes o/r#8 Closes #<n>
Closes o/r#9
Closes #17abc"""
LINE = "ação é não ú õ 𝛑 " * 4 + "\n"
LONG = [commit("Primeiro\n\n" + LINE * 1200 + "\nCloses #20"), commit("Segundo\n\nCloses #21")]


def cut_well(s):
    """Under the limit, nearly full, whole lines only, and the last one says it was cut."""
    lines = s["body"].rstrip("\n").split("\n")
    return LIMIT * 0.9 < len(s["body"]) <= LIMIT and "cut" in lines[-1] and set(lines[2:-2]) == {LINE[:-1]}


# (title, starting state, what has to be true of: the exit codes, the end state, the log)
CASES = [
    ("a new pull request is merged, the branch goes and the tickets close", {},
     lambda c, s, t: c == DONE and s["merged"] and s["tip"] is None and s["closed_by_job"] == [10, 11]),
    ("the title is the newest commit, and merge commits stay out of the body", {},
     lambda c, s, t: s["title"] == "Two" and "One" in s["body"] and "Merge x" not in s["body"]),
    ("a pull request already open is updated, not duplicated", dict(pr=5),
     lambda c, s, t: c == DONE and s["pr"] == 5 and s["title"] == "Two"),
    ("superseded before the merge: green, nothing merged", dict(tip="newer"),
     lambda c, s, t: c == STOPPED and not s["merged"] and "::notice::" in t and not s["waits"]),
    ("a push during the merge: refused, green, the branch stays", dict(push_at="before-merge"),
     lambda c, s, t: c == STOPPED and not s["merged"] and s["tip"] == "newer"),
    ("a push between the merge and the deletion: the branch stays, the tickets close", dict(push_at="before-delete"),
     lambda c, s, t: c == DONE and s["merged"] and s["tip"] == "newer" and s["closed_by_job"] == [10, 11]),
    ("GitHub is slow to say it can be merged: tried again", dict(unknown=2),
     lambda c, s, t: c == DONE and s["merged"] and len(s["waits"]) == 2),
    ("a conflict is red, says the fix and deletes nothing", dict(conflict=True),
     lambda c, s, t: c == REFUSED and "merge main into" in t and s["tip"] == "sha" and not s["closed_by_job"]),
    ("a branch that vanished undelivered is red", dict(tip=None),
     lambda c, s, t: c == REFUSED and not s["merged"]),
    ("a deletion refused is red, and the tickets still close", dict(delete_fails=True),
     lambda c, s, t: c == [0, 1, 0] and s["closed_by_job"] == [10, 11] and "::error::" in t),
    ("GitHub deleted and closed by itself: green, nothing done twice", dict(native=True),
     lambda c, s, t: c == DONE and s["closed_by_job"] == [] and "already gone" in t),
    ("a ticket already closed is green, and the other one closes", dict(already_closed=[10]),
     lambda c, s, t: c == DONE and s["closed_by_job"] == [11]),
    ("a ticket that does not exist is red, and the other one closes", dict(missing_issues=[10]),
     lambda c, s, t: c == [0, 0, 1] and s["closed_by_job"] == [11]),
    ("a ticket only mentioned stays open", dict(commits=[commit("No ticket, see #10")]),
     lambda c, s, t: c == DONE and s["closed_by_job"] == []),
    ("prose and inline code close nothing", dict(commits=[commit(PROSE)]),
     lambda c, s, t: c == DONE and s["closed_by_job"] == []),
    ("a line that starts with it closes, more than one in the line too",
     dict(commits=[commit("x\n\nCloses #3\nCloses #30, closes #31, Closes #32\r\nCloses #5. E não fix #6.\n"), commit("y\n\nCloses #3")]),
     lambda c, s, t: c == DONE and s["closed_by_job"] == [3, 5, 30, 31, 32]),
    ("a long title is cut, and hostile text stays text", dict(commits=[commit("ã" * 300 + " \"$(false)\" `false`\n\n$HOME '${x}'")]),
     lambda c, s, t: c == DONE and s["title"] == "ã" * 256 and "$HOME '${x}'" in s["body"]),
    ("only merge commits: still delivered, with a title", dict(commits=[commit("Merge only", parents=2)]),
     lambda c, s, t: c == DONE and s["title"] == "Deliver the work branch"),
    ("a body over the limit is cut at the end of a line, and the tickets past the cut close", dict(commits=LONG),
     lambda c, s, t: c == DONE and s["merged"] and cut_well(s) and s["closed_by_job"] == [20, 21]),
    ("the same with the pull request already open", dict(commits=LONG, pr=5),
     lambda c, s, t: c == DONE and s["merged"] and cut_well(s) and s["closed_by_job"] == [20, 21]),
    ("the limit counts characters, not bytes", dict(commits=[commit("x\n\n" + "é" * 64000)]),
     lambda c, s, t: c == DONE and "cut" not in s["body"]),
]


def main():
    job, steps = read_job(pathlib.Path(sys.argv[1]).read_text())
    results = [
        ("the steps have the conditions this proof plays", [c for c, _ in steps] == CONDITIONS and all(s for _, s in steps), steps),
        ("the job waits for the gate and runs only on the work branch",
         "\n    needs: gate\n" in f"\n{job}" and f"\n    if: github.ref == 'refs/heads/{BRANCH}' && !github.event.deleted\n" in f"\n{job}", job[:400]),
        ("no action and no file of the branch runs next to the write token", "uses:" not in job, job[:400]),
    ]
    if results[0][1]:
        with ThreadPoolExecutor(8) as pool:
            runs = pool.map(lambda case: deliver(steps, **case[1]), CASES)
            for (title, _, holds), (codes, state, log) in zip(CASES, runs):
                state["body"] = state.get("body", "")
                state.setdefault("title", "")
                results.append((title, holds(codes, state, log), f"exit codes {codes}\n{log}\n{state['log']}"))
    for title, passed, detail in results:
        print(f"   {'.' if passed else 'x'} {title}")
        if not passed:
            print(textwrap.indent(str(detail)[:3000], "       | "))
    print()
    if not all(passed for _, passed, _ in results):
        sys.exit("PROOF RED - the deliver job does not do what docs/delivery.md says.")
    print(f"proof green - {len(results)} case(s).")


main()
