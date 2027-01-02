"""Rebuild the public directory using the Prime 01 transport and visual checks."""
from pathlib import Path
import subprocess,sys
visit=Path(__file__).resolve().parent.parent/'prime-01'/'visit.py'
text=subprocess.check_output([sys.executable,'-B',visit,sys.argv[1]],text=True)
text=text.replace('Prime 01 ·','Prime 06 ·').replace('[visit.py](visit.py)','[manual.py](manual.py) via [visit.py](../prime-01/visit.py)')
text=text.replace('## Look up a capability','''[Audit the eight questions](INVENTORY.md) · [Evidence and limits](README.md)

## Look up a capability''').replace('mojulo machine manual', '''mojulo call forward_context --json '{"manual":{"tool":"run_experiment_sweep","audit":true}}'
mojulo call forward_context --json '{"manual":{"tool":"run_experiment_sweep","field":"play.flight"}}'
mojulo machine manual''',1)
text=text.replace('## direct ·','''## Finding the right card

Use `get_game_vocab` for `flight-handling`, `earth`, `game-map` and `game-decision`. Use `get_sketch_vocab` for `word-painter` and `get_motion_vocab` for `rehearsal-studio`. Search the live manual by topic to locate its pack and field.

## direct ·''',1)
print(text.rstrip())
