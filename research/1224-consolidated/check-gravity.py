"""Replay the saved four handoffs without changing the score archive."""
import subprocess
import sys
import tempfile
from pathlib import Path

study = Path(__file__).resolve().parents[1] / 'gravity-28'
with tempfile.TemporaryDirectory() as out:
    subprocess.run([sys.executable, '-B', str(study / 'validate.py')], cwd=out, check=True)
    if (Path(out) / 'results.json').read_bytes() != (study / 'results.json').read_bytes():
        raise SystemExit('Gravity 28 scores differ from the saved record')
print('Gravity 28 handoffs and archived scores verified.')
