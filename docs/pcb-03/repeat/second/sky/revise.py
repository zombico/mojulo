import json
from pathlib import Path
d=json.loads(Path('../board.json').read_text())
N,E=d['nodes'],d['edges']
cl='control/lib/world/clocks.js';w='control/lib/world/contracts.js'
O='observed';P='proposed'
def n(i,l,p,s,*ev):N.append(dict(id=i,label=l,purpose=p,status=s,evidence=list(ev)))
def e(i,j,p,s,*ev):E.append(dict(zip(('from','to','relation','status','evidence'),(i,j,p,s,list(ev)))))
for r in N:
 if r['id']=='trial':r['label']='Candidate settings'
 if r['id']=='base':r.update(label='Published settings',purpose='Supply the authored resources for a named revision. Elapsed time and current motion can live elsewhere.')
 if r['id']=='gate':r['purpose']='Apply the supplied validator to combined resources. Advance the revision only on acceptance.'
E[:]=[r for r in E if (r['from'],r['to']) not in [('trial','surface'),('verdict','gate')]]
n('live','Current performance','Carry elapsed ticks and evolving state between cues separately from authored settings.',O,cl)
n('forecast','Timed rehearsal','Step a private copy from the current moment with candidate settings and a supplied model.',O,cl,w)
n('record','Rehearsal evidence','Tie the observed sequence and any missing checks to the starting state, exact settings, tick schedule, observer positions and rule versions.',P)
n('clearance','Permission to perform','Check that the evidence still applies at the intended start, every mandatory test passed and any required creative judgment covers the change.',P)
e('base','live','Published settings govern subsequent live steps.',O,cl,w)
e('live','forecast','A branch copies the current state, including the motor delay in this test.',O,cl)
e('trial','forecast','The candidate supplies screen direction and start time for speculative steps.',O,cl,w)
e('forecast','gate','Committing a branch submits its settings for validation. Forecast outcomes are not automatically submitted.',O,cl,w)
e('forecast','surface','At each inspected beat, query geometry and contact from the corresponding simulated state.',P)
e('live','record','Identify the starting conditions needed to repeat this performance.',P)
e('forecast','record','Save the time course and relevant model inputs, including intermediate failures.',P)
e('witness','record','List required times and views, distinguishing missing observations from passes.',P)
e('audit','record','Attach protected causes and the observed changes for comparison.',P)
e('attention','record','Save subject order and timing by seat with enough context to dispute a reading.',P)
e('record','clearance','Supply measured coverage and residual uncertainty for this exact rehearsal.',P)
e('verdict','clearance','Supply the creator’s decision where needed, retaining dissent and scope.',P)
e('live','clearance','Changed conditions at the intended start can invalidate a rehearsal even at the same revision.',P)
e('clearance','gate','Require applicable evidence in the validator even on direct submission.',P)
e('clearance','witness','Return missing coverage for review instead of declaring the staging impossible.',P)
e('record','memory','Retain how the result arose alongside the accepted settings and alternatives.',P)
ids={n['id'] for n in N}
assert len(ids)==len(N) and ids=={e['from'] for e in E}|{e['to'] for e in E}
assert len(E)==len({(r['from'],r['to']) for r in E})
for r in N+E:
 assert all((Path('../source')/p).is_file() for p in r['evidence'])
 assert r['status'] in ('inferred',O,P) and (r['status']==P or r['evidence'])
Path('board.json').write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
assert json.loads(Path('board.json').read_text())==d
print(len(N),len(E))
