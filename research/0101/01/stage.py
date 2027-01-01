"""Add the merged control sources to a separate copy of the 1231 x 22 test kit."""
import os
from pathlib import Path
import shutil
import sys

base, target = (Path(arg).resolve() for arg in sys.argv[1:])
repo = Path(__file__).resolve().parents[3]
target.mkdir()
shutil.copytree(base / 'kit', target / 'kit', symlinks=True, copy_function=os.link)
shutil.copy2(repo / 'research/1228f/loop/visit.py', target / 'visit.py')
core = target / 'kit/studio/node_modules/mojulo/lib'
for path in ('mcp/intention.js', 'mcp/machine-guide.js', 'mcp/packs.js', 'mcp/server.js',
             'mcp/tool-lines.js', 'mcp/tools/prime-world.js', 'mcp/tools/context.js', 'mcp/tools/research-sweep.js', 'world/concept.js'):
    dest = core / path
    dest.unlink(missing_ok=True)
    shutil.copy2(repo / 'control/lib' / path, dest)
