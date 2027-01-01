"""Overlay the 02 and 03 control files on a separate linked copy of the 01A kit."""
import os
from pathlib import Path
import shutil
import sys

repo = Path(__file__).resolve().parents[3]
source, target = (Path(p).resolve() for p in sys.argv[1:])
target.mkdir()
shutil.copytree(source/'kit', target/'kit', symlinks=True, copy_function=os.link)
shutil.copy2(repo/'research/1228f/loop/visit.py', target/'visit.py')
for file in ['graph/era/stage.js','graph/sketch-vocab/stage.md','mcp/intention.js',
             'mcp/machine-guide.js','mcp/tools/research-sweep.js','world/concept.js']:
    dest = target/'kit/studio/node_modules/mojulo/lib'/file
    dest.unlink(missing_ok=True)
    shutil.copy2(repo/'control/lib'/file,dest)
