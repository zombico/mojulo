"""New visitors get the unchanged original author databases and notes. Only guidance changes."""
from pathlib import Path
import sys,os,shutil
base=Path(sys.argv[1]).resolve()
repo=Path(__file__).resolve().parents[3]
kit=base/'kit3/kit'
shutil.copytree(base/'kit2/kit',kit,copy_function=os.link,symlinks=True)
for name in ('mcp/server.js','prime-world/projection.mjs'):
    dest=kit/'studio/node_modules/mojulo/lib'/name
    dest.unlink()
    shutil.copy2(repo/'control/lib'/name,dest)
for name in ['east','west']:
    src=base/'second'/name
    dest=base/'final'/name
    db=dest/'home/state/data'
    db.mkdir(parents=True)
    (dest/'kit').symlink_to(kit,target_is_directory=True)
    shutil.copy2(src/'authored.sqlite',db/'mojulo-lite.db')
    shutil.copy2(src/'visit.py',dest/'visit.py')
    shutil.copytree(src/'successor',dest/'successor')
