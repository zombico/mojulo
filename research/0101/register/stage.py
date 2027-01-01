"""Stage in a fresh sibling of the 0101 x 01 run on the same filesystem."""
import os
from pathlib import Path
import shutil
import sys

repo=Path(__file__).resolve().parents[3]
source,target=(Path(p).resolve() for p in sys.argv[1:])
target.mkdir()
shutil.copytree(source/'kit',target/'kit',symlinks=True,copy_function=os.link)
shutil.copy2(repo/'research/1228f/loop/visit.py',target/'visit.py')
for file in ['explanation.js','machine-guide.js','server.js','tool-lines.js','tools/context.js']:
    dest=target/'kit/studio/node_modules/mojulo/lib/mcp'/file
    dest.unlink(missing_ok=True)
    shutil.copy2(repo/'control/lib/mcp'/file,dest)
