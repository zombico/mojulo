"""Stage a fresh installed 01A kit, with the subsequent control sources overlaid."""
from pathlib import Path
import os, shutil, sys
repo = Path(__file__).resolve().parents[3]
source, target, visits = (Path(p).resolve() for p in sys.argv[1:])
target.mkdir()
shutil.copytree(source/'kit',target/'kit',symlinks=True,copy_function=os.link)
core = target/'kit/studio/node_modules/mojulo/lib'
for path in ['graph/era/stage.js','graph/sketch-vocab/stage.md','mcp/intention.js',
             'mcp/machine-guide.js','mcp/explanation.js','mcp/tool-lines.js','mcp/tools/context.js',
             'mcp/tools/meta-context.js','mcp/tools/research-sweep.js','world/concept.js']:
    dest = core/path
    dest.unlink(missing_ok=True)
    shutil.copy2(repo/'control/lib'/path,dest)
for slot in range(1,13):
    root = visits/str(slot)
    root.mkdir(parents=True)
    (root/'kit').symlink_to(target/'kit',target_is_directory=True)
    shutil.copy2(repo/'research/1228f/loop/visit.py',root/'visit.py')
