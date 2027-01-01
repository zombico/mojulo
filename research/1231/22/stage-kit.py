"""Prepare an isolated 22 kit from an installed 21 kit on the same filesystem."""
from pathlib import Path
import shutil
import sys
import os

base,target=map(lambda p:Path(p).resolve(),sys.argv[1:])
repo=Path(__file__).resolve().parents[3]
target.mkdir()
shutil.copytree(base/'kit',target/'kit',symlinks=True,copy_function=os.link)
shutil.copy2(repo/'research/1228f/loop/visit.py',target/'visit.py')
lib=target/'kit/studio/node_modules'
for path in ['lib/mcp/creative-starts.js','lib/mcp/machine-guide.js','lib/mcp/server.js',
             'lib/mcp/tools/prime-world.js','lib/prime-world/study.mjs','lib/prime-world/agent.mjs',
             'world/recipes.mjs','world/recipe-node.mjs']:
    studio=path.startswith('lib/')
    source=(repo/'control' if studio else repo)/path
    dest=lib/('mojulo' if studio else '@mojulo/world-runtime')/path
    dest.unlink(missing_ok=True)
    shutil.copy2(source,dest)
