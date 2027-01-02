"""Reuse the Prime 04 harness, introductions and measurement with two fresh seats."""
import hashlib,json,shutil,sqlite3,subprocess,sys
from pathlib import Path
old=Path(__file__).resolve().parent.parent/'prime-04'
work,kit,seed,browser=[Path(v).resolve() for v in sys.argv[1:]]
work.mkdir(exist_ok=True,parents=True)
for f in ['visit.py','retry.mjs','brief.txt','CLI.txt','MCP.txt']:shutil.copy(old/f,work/f)
arms={'55':['current','CLI'],'56':['current','MCP']}
(work/'config.json').write_text(json.dumps(dict(arms=arms,current=str(kit),browser=str(browser))))
with sqlite3.connect(seed/'game.sqlite') as db:
    manifests={r:hashlib.sha256(m.encode()).hexdigest() for r,m in db.execute('SELECT ref,manifest_json FROM sketches')}
    (work/'original.json').write_text(json.dumps(manifests))
    body,=db.execute('SELECT body FROM course_observations').fetchall()
    body=json.loads(body[0])
    for slot in arms:
        d=work/slot
        d.mkdir()
        with sqlite3.connect(d/'game.sqlite') as dest:db.backup(dest)
        data=json.loads((seed/'decision.json').read_text())
        assert data['report']['withPress']['landing']==json.loads((old.parent/'prime-03/visit.json').read_text())['landing']
        data.update(path=str(d/'review.html'),url='review.html')
        report=dict(data['report'],traces=body['traces'])
        del report['paint']
        code="""import {decisionReview} from './lib/graph/game/decision-review.js';
import {readFileSync} from 'node:fs';
process.stdout.write(decisionReview(...JSON.parse(readFileSync(0,'utf8'))))"""
        html=subprocess.check_output(['node','--input-type=module','-e',code],input=json.dumps([report,data['recipe']]).encode(),cwd=kit)
        (d/'review.html').write_bytes(html)
        (d/'decision.json').write_text(json.dumps(data,indent=2))
