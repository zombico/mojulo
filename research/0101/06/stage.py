"""Stage isolated homes with the same 05 installed kit. No solution in the visitor files."""
from pathlib import Path
import json,sys
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here/'../04'))
from visit import quay
install,base=map(lambda x:Path(x).resolve(),sys.argv[1:3])
briefs=json.loads((here/'briefs.json').read_text())
source=json.loads((here/'../03/watch.json').read_text())
source['model']['initial']['span']=3
source['at']=10
art=quay('Bea')
art['blocks'][-1]['paint']='#887766'
for name in ['east','west']:
    root=base/name
    root.mkdir(parents=True)
    (root/'kit').symlink_to(install/'kit',target_is_directory=True)
    driver=(here/'../../1228f/loop/visit.py').resolve().read_text()
    driver=driver.replace("work = root / 'homes' / str(slot)", "work = root / 'home'")
    (root/'visit.py').write_text(driver)
    for role,brief in briefs.items():
        d=root/role
        d.mkdir()
        (d/'brief.txt').write_text(brief+'\n')
    for file,obj in [('watch',source),('quay',art)]:
        (root/'author'/(file+'.json')).write_text(json.dumps(obj,indent=2)+'\n')
