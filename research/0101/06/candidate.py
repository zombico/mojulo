"""Vary only the installed orientation text. Use a separate tree, even for shared files."""
import shutil,sys
from pathlib import Path
source,target=map(lambda p:Path(p).resolve(),sys.argv[1:])
repo=Path(__file__).resolve().parents[3]
shutil.copytree(source/'kit/studio',target/'kit/studio',symlinks=True)
dest=target/'kit/studio/node_modules/mojulo/lib/mcp/server.js'
shutil.copy2(repo/'control/lib/mcp/server.js',dest)
# Reconstruct the first wording before the successor study changed the cue.
final='When continuing, pass id for the source, all targets and revision instructions. Use recipeRef to find an unknown id.'
first='Use it before binding or revising. Pass id to reopen or recipeRef to trace a sketch.'
text=dest.read_text()
assert text.count(final)==1
dest.write_text(text.replace(final,first))
