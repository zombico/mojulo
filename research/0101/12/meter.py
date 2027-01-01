"""Mechanical meter for an isolated POSIX visit. The installed CLI supplies all guidance."""
import fcntl, json, os, subprocess, sys, time
from pathlib import Path

root = Path(__file__).resolve().parent
bin_dir = root / "kit/studio/node_modules/.bin"
home = root / "home"
home.mkdir(exist_ok=True)
env = dict(PATH=str(bin_dir) + os.pathsep + os.environ["PATH"], HOME=str(home),
           MOJULO_HOME=str(home / "state"), MOJULO_UI_NO_FETCH="1", MOJULO_KEPT="off",
           MOJULO_SEMANTIC_INDEX_DISABLED="1", npm_config_offline="true")
with (root / "lock").open("w") as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    if len(sys.argv) == 1:
        target = root / "orientation.txt"
        if target.exists():
            print(target.read_text(), end="")
            sys.exit()
        tool = "forward_context"
        data = json.dumps({"intent": (root / "brief.txt").read_text().strip()})
    else:
        tool, = sys.argv[1:]
        assert (root / "orientation.txt").exists()
        n = 1 + len(list(root.glob("*.request")))
        if n > 6:
            sys.exit("Visit exhausted")
        data = sys.stdin.read()
        (root / f"{n}.request").write_text(json.dumps([tool, data]))
        target = root / f"{n}.reply"
    start = time.monotonic()
    p = subprocess.run([bin_dir / "mojulo", "call", tool, "--json", "-"],
                       cwd=home, env=env, input=data, capture_output=True, text=True, timeout=150)
    with (root / "timing").open("a") as f:
        print(tool, p.returncode, round(time.monotonic()-start, 3), file=f)
    if p.returncode == 0 or len(sys.argv) != 1:
        target.write_text(p.stdout + p.stderr)
    print(p.stdout + p.stderr, end="")
    sys.exit(p.returncode)
