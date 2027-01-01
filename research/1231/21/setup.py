"""Use an installed, isolated 20 kit and a harbour save created in seeding/state."""
from pathlib import Path
import sys,shutil,json,os
here=Path(__file__).resolve().parent
work=Path(sys.argv[1]).resolve()
condition=sys.argv[2]
assert condition in ('base','focus')
ref=work/'base'
run=work/condition
if condition=='focus':
    run.mkdir()
    # Link identical installation files and replace only the changed source files.
    shutil.copytree(ref/'kit',run/'kit',symlinks=True,copy_function=os.link)
    shutil.copy2(ref/'visit.py',run/'visit.py')
    for leaf in ['machine-guide.js','tools/context.js','server.js','intention.js']:
        src=here.parents[2]/'control/lib/mcp'/leaf
        dest=run/'kit/studio/node_modules/mojulo/lib/mcp'/leaf
        dest.unlink(missing_ok=True)
        shutil.copy2(src,dest)
assert json.JSONDecoder().raw_decode((work/'seed.json').read_text())[0]['ref']=='beacon'
briefs=json.loads((here/'briefs.json').read_text())
for i,task in enumerate(['scene','scene','world','world','audit','audit'],1):
    if condition=='base' and i>4:continue
    folder=run/'homes'/str(i)
    shutil.copytree(work/'seeding/state',folder/'state')
    (folder/'brief.txt').write_text(briefs[task])
    shutil.copy2(here/'room.json',folder/'room.json')
