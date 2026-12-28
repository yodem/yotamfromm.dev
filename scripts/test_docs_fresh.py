"""Fixture tests for docs-fresh.py: STALE turns into an error once last-reviewed is older than review_every."""
import os
import subprocess
import sys
import tempfile
import unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "docs-fresh.py")


def git(repo, *args, **env):
    e = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@t", GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@t")
    e.update(env)
    subprocess.run(["git", "-C", repo] + list(args), check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=e)


def make_repo(reviewed, review_every="14d"):
    repo = tempfile.mkdtemp()
    os.makedirs(os.path.join(repo, "docs"))
    os.makedirs(os.path.join(repo, "src"))
    w = lambda p, t: open(os.path.join(repo, p), "w").write(t)
    w("docs/README.md", "# docs\n\nreview_every: %s\n\n- [product.md](product.md)\n- [architecture.md](architecture.md)\n" % review_every)
    w("docs/product.md", "# p\n")
    w("docs/architecture.md", "---\nlast-reviewed: %s\ncovers:\n  - src\n---\n# a\n" % reviewed)
    w("src/a.txt", "x\n")
    git(repo, "init", "-q")
    git(repo, "add", "-A")
    date = "2026-11-01T12:00:00"
    git(repo, "commit", "-q", "-m", "init", GIT_AUTHOR_DATE=date, GIT_COMMITTER_DATE=date)
    w("src/a.txt", "y\n")
    git(repo, "commit", "-qam", "change", GIT_AUTHOR_DATE="2026-11-20T12:00:00", GIT_COMMITTER_DATE="2026-11-20T12:00:00")
    return repo


def run(repo, today):
    r = subprocess.run([sys.executable, SCRIPT, repo], stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                       universal_newlines=True, env=dict(os.environ, DOCS_FRESH_TODAY=today))
    return r.returncode, r.stdout


class DocsFresh(unittest.TestCase):
    def test_past_review_every_fails(self):
        code, out = run(make_repo("2026-11-10"), "2026-12-03")
        self.assertEqual(code, 1, out)
        self.assertIn("STALE docs/architecture.md", out)

    def test_inside_review_every_passes(self):
        code, out = run(make_repo("2026-11-10"), "2026-11-22")
        self.assertEqual(code, 0, out)
        self.assertIn("STALE docs/architecture.md", out)
        self.assertIn("(warning)", out)

    def test_no_review_every_stays_warning(self):
        repo = make_repo("2026-11-10")
        p = os.path.join(repo, "docs/README.md")
        t = open(p).read().replace("review_every: 14d\n", "")
        open(p, "w").write(t)
        code, out = run(repo, "2026-12-03")
        self.assertEqual(code, 0, out)


if __name__ == "__main__":
    unittest.main()
