import json
import os
import pathlib
import shutil
import subprocess
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "verify-if-changed.sh"
# Stands in for scripts/verify: logs each call outside the repo and fails while the `fail` flag exists there.
FAKE_VERIFY = '#!/bin/sh\necho "$*" >> "$OUT/calls"\n[ ! -e "$OUT/fail" ]\n'


class VerifyIfChangedCase(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.repo = self.tmp / "repo"
        self.env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        self.env.update(OUT=str(self.tmp), GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")
        (self.repo / "scripts").mkdir(parents=True)
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.email", "t@example.com")
        self.git("config", "user.name", "t")
        shutil.copy(SCRIPT, self.repo / "scripts" / SCRIPT.name)
        self.write("scripts/verify", FAKE_VERIFY)
        (self.repo / "scripts" / "verify").chmod(0o755)
        self.write(".gitignore", "*.log\n")
        self.write("web/a.txt", "one\n")
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "init")

    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.repo, env=self.env, check=True)

    def write(self, rel, text):
        path = self.repo / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def hook(self, cwd="."):
        return subprocess.run(
            [str(self.repo / "scripts" / SCRIPT.name)], cwd=self.repo / cwd, env=self.env, capture_output=True
        ).returncode

    def calls(self):
        log = self.tmp / "calls"
        return log.read_text().splitlines() if log.exists() else []

    def test_clean_tree_runs_nothing(self):
        self.assertEqual(self.hook(), 0)
        self.assertEqual(self.calls(), [])

    def test_ignored_file_runs_nothing(self):
        self.write("debug.log", "x\n")
        self.assertEqual(self.hook(), 0)
        self.assertEqual(self.calls(), [])

    def test_unchanged_runs_once(self):
        self.write("web/a.txt", "two\n")
        for _ in range(3):
            self.assertEqual(self.hook(), 0)
        self.assertEqual(self.calls(), ["--fast"])
        self.write("debug.log", "x\n")
        self.hook()
        self.assertEqual(len(self.calls()), 1)

    def test_change_runs_again(self):
        self.write("web/a.txt", "two\n")
        self.hook()
        self.write("web/a.txt", "three\n")
        self.hook()
        self.hook()
        self.assertEqual(len(self.calls()), 2)

    def test_staged_change_runs_again(self):
        self.write("web/a.txt", "two\n")
        self.hook()
        self.git("add", "web/a.txt")
        self.write("web/a.txt", "one\n")
        self.hook()
        self.assertEqual(len(self.calls()), 2)

    def test_failure_runs_again(self):
        self.write("web/a.txt", "two\n")
        (self.tmp / "fail").touch()
        self.assertNotEqual(self.hook(), 0)
        self.assertNotEqual(self.hook(), 0)
        self.assertEqual(len(self.calls()), 2)
        (self.tmp / "fail").unlink()
        self.assertEqual(self.hook(), 0)
        self.assertEqual(self.hook(), 0)
        self.assertEqual(len(self.calls()), 3)

    def test_new_file_runs(self):
        self.write("web/new file.txt", "one\n")
        self.hook("web")
        self.hook()
        self.assertEqual(len(self.calls()), 1)
        self.write("web/new file.txt", "two\n")
        self.hook()
        self.assertEqual(len(self.calls()), 2)

    def test_stop_hook_calls_the_script(self):
        settings = json.loads((ROOT / ".claude" / "settings.json").read_text())
        commands = [h["command"] for group in settings["hooks"]["Stop"] for h in group["hooks"]]
        self.assertEqual(len(commands), 1)
        self.write("web/a.txt", "two\n")
        subprocess.run(["sh", "-c", commands[0]], cwd=self.repo / "web", env=self.env, check=True)
        self.assertEqual(self.calls(), ["--fast"])


if __name__ == "__main__":
    unittest.main()
