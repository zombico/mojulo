import sys
from controller import *
import subprocess,tempfile,shutil
from collections import Counter
# Reissue the recorded commands to clean processes and verify all receipts.
with tempfile.TemporaryDirectory(dir='.') as loc:
    base=Path(loc)
    for name in ('world.py','seed.json'):shutil.copy(Path('boot')/name,base/name)
    for line in Path('cold.jsonl').read_text().splitlines():
        i,args,out=json.loads(line)
        if i==97:(base/'second').touch()
        value=json.loads(subprocess.check_output([sys.executable,str(base/'world.py'),*args]))
        assert out==value,(args,out,value)
    db=connect(base/'resident.db')
    print(row(db)['phase'],load(row(db)['seed']))
    seq=[]
    for w,obs in zip(read('weather')[:96],read('live')[:96]):
        # Compare within the same initial shortlist, including deferrals.
        x=interrupt(db,w,'harbourwatch',obs.__getitem__)
        y=interrupt(db,w,'listen',obs.__getitem__)
        assert x['checks']==y['checks']
        if x.get('code')!=y.get('code'):seq.append([w,x,y])
    print('changed choices',len(seq))
    Path('transfer.json').write_text(wire(seq))
