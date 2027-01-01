"""Overlay the projection and installation changes onto the paired 04 kit."""
from pathlib import Path
import os, shutil, sys
repo = Path(__file__).resolve().parents[3]
source, target, visits = (Path(p).resolve() for p in sys.argv[1:])
target.mkdir()
shutil.copytree(source/'kit',target/'kit',symlinks=True,copy_function=os.link)
core = target/'kit/studio/node_modules/mojulo/lib'
for path in ['db/index.js','mcp/intention.js','mcp/machine-guide.js','mcp/tools/prime-world.js',
             'prime-world/projection.mjs']:
    dest = core/path
    dest.unlink(missing_ok=True)
    shutil.copy2(repo/'control/lib'/path,dest)
for slot in (1,2):
    root = visits/str(slot)
    root.mkdir(parents=True)
    (root/'kit').symlink_to(target/'kit',target_is_directory=True)
    driver=(repo/'research/1228f/loop/visit.py').read_text()
    # Separate budgets for author and successor. Both open the same home.
    (root/'visit.py').write_text(driver.replace("work = root / 'homes' / str(slot)", "work = root / 'home'"))
