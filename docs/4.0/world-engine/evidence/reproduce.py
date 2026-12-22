"""Rebuild the archived studies in a temporary directory without editing the checkout."""
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ENGINE = HERE.parent

def main():
    with tempfile.TemporaryDirectory() as folder:
        work = Path(folder) / "study"
        shutil.copytree(HERE, work)
        shutil.copytree(ENGINE / "geometry", work, dirs_exist_ok=True)
        shutil.copy2(ENGINE / "stand.py", work)
        for file in ("follow.sha", "protocol.sha"):
            for line in (work / file).read_text().splitlines():
                checksum, name = line.split()
                assert hashlib.sha256((work / name).read_bytes()).hexdigest() == checksum, name
        scripts = ("fast.mjs", "addresses.py", "evaluate.py", "guard.py", "generate.py",
                   "new.mjs", "bound.mjs", "benchmark.py", "interrupt_test.py", "succession.py")
        for script in scripts:
            run = "node" if script.endswith(".mjs") else sys.executable
            subprocess.run([run, script], cwd=work, check=True)
        for file in ("results.json", "summary.json"):
            assert json.loads((work/file).read_text()) == json.loads((HERE/file).read_text()), file
        assert (work/"archive.json").read_bytes() == (ENGINE/"archive.json").read_bytes()
        reference = []
        for label, name in (("replay", "guardweather"), ("fresh", "weather")):
            weather = json.loads((work / (name+".json")).read_text())
            for j, goal, r in json.loads((work / (label+"-routing.json")).read_text())["events"]:
                reference.append([weather[j],goal,r["status"],r["checks"],r.get("code"),r.get("rays"),r.get("proof")])
        assert reference == json.loads((ENGINE / "tests/reference.json").read_text())
        print("History, summaries, cold boot receipts and 480 search references reproduced.")

if __name__ == "__main__":
    main()
