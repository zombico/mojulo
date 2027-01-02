"""Set up four independent successors from one Prime 03 measurement and the old review renderer."""
import hashlib, json, shutil, sqlite3, subprocess, sys
from pathlib import Path
here=Path(__file__).resolve().parent
work,base,current,seed,browser=[Path(a).resolve() for a in sys.argv[1:]]
work.mkdir(exist_ok=True,parents=True)
for name in ['visit.py','retry.mjs','brief.txt','CLI.txt','MCP.txt']:
    shutil.copy(here/name,work/name)
arms={'73':('base','MCP'),'29':('current','CLI'),'34':('base','CLI'),'82':('current','MCP')}
(work/'config.json').write_text(json.dumps(dict(base=str(base),current=str(current),arms=arms,browser=str(browser))))
original=json.loads((seed/'decision.json').read_text())
with sqlite3.connect(seed/'game.sqlite') as db:
    original_sketches={r:hashlib.sha256(m.encode()).hexdigest() for r,m in db.execute('SELECT ref,manifest_json FROM sketches')}
    (work/'original.json').write_text(json.dumps(original_sketches))
    body=json.loads(db.execute('SELECT body FROM course_observations').fetchone()[0])
    assert body['withPress']['landing']['material']['added']==0
    for slot,(arm,port) in arms.items():
        d=work/slot
        d.mkdir()
        with sqlite3.connect(d/'game.sqlite') as dest:
            db.backup(dest)
            if arm=='base': dest.execute('DROP TABLE course_observations')
        data=json.loads(json.dumps(original))
        data.update(path=str(d/'review.html'),url='review.html')
        report=data['report']
        if arm=='base':
            for key in ['observation','paint']:del report[key]
            for key in ['withPress','withoutPress']:del report[key]['landing']
            report['scope']='Grounded on the selected floor at the end of these inputs, 60 ticks/s. This checks one tactic. Check the finish separately.'
        else:del report['paint']
        code="""import {decisionReview} from './lib/graph/game/decision-review.js';
import {readFileSync} from 'node:fs';
process.stdout.write(decisionReview(...JSON.parse(readFileSync(0,'utf8'))))"""
        full={**report,'traces':body['traces']}
        html=subprocess.check_output(['node','--input-type=module','-e',code],input=json.dumps([full,data['recipe']]).encode(),cwd=base if arm=='base' else current)
        if arm=='current':report['paint']=original['report']['paint']
        (d/'review.html').write_bytes(html)
        (d/'decision.json').write_text(json.dumps(data,indent=2))
