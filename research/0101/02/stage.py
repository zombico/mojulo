"""Use the existing 21 seed, the installed 21 focus kit and 01A kit."""
from pathlib import Path
import sys, shutil, json

here = Path(__file__).resolve().parent
old, new, target = [Path(p).resolve() for p in sys.argv[1:]]
target.mkdir()
briefs = json.loads((here/'briefs.json').read_text())
for arm, kit in [('west', old/'focus'), ('east', new)]:
    run = target/arm
    run.mkdir()
    (run/'kit').symlink_to(kit/'kit', target_is_directory=True)
    shutil.copy2(here.parents[1]/'1228f/loop/visit.py', run/'visit.py')
    for slot, kind in enumerate(('match', 'borrow', 'independent'), 1):
        dest = run/'homes'/str(slot)
        shutil.copytree(old/'seeding/state', dest/'state')
        shutil.copy2(here.parents[1]/'1231/21/room.json', dest/'room.json')
        (dest/'brief.txt').write_text(briefs[kind]+' '+briefs['common'])
