from pathlib import Path
import json
b=json.loads(Path('../board.json').read_text())
N,E=b['nodes'],b['edges']
def meta(k):
 return dict(status='proposed' if k.startswith('+') else 'observed',evidence=['control/lib/world/'+p+'.js' for p in k.strip('+').split() if p])
def n(i,l,f,k):N.append(dict(id=i,label=l,purpose=f,**meta(k)))
def e(i,j,f,k):E.append(dict(**{'from':i,'to':j},relation=f,**meta(k)))
for r in N:
 if r['id']=='generation':r.update(**meta('session-memory contact'),purpose='In the revised probe, count new reports supplied by the single writer.')
 if r['id']=='live':r.update(purpose='Keep the played samples for comparison across runs and venues.')
 if r['id']=='rule':r.update(purpose='The first probe guards a fixed beat and word. The revised probe guards pace and word, leaving opening to the step function.')
 if r['id']=='sample':r.update(purpose='Compute position and displayed word. The revised probe derives opening from local arrival.')
for r in E:
 if 'generation' in (r['from'],r['to']):r.update(**meta('session-memory contact'))
n('survey','Latest measurements','Keep the reported width and survey number outside the publication transaction.','contracts')
n('gate','Venue start check','In the probe, withhold a run when the accepted venue differs from its latest survey.','contracts clocks')
n('timing','Local catch beat','Vary B’s duration independently of A while retaining the common message.','contracts clocks')
n('sight','Seat observations','Track visible clues before and after arrival separately by seat, including unknowns.','+')
n('testimony','First impressions','Retain unprompted interpretations from separate first-time groups by seat and stop point.','+')
n('authority','Company decision','Specify which early guesses are acceptable, and approve a named staging or return it for revision.','+')
e('survey','view','Copy the new B width and survey number into a proposal.','contracts')
e('survey','gate','Supply current facts even after rejection.','contracts')
e('world','gate','Supply accepted settings for the chosen town.','contracts')
e('gate','clock','Start a local run only on agreement in the guarded path.','contracts clocks')
e('timing','merge','Combine the later catch with the new survey.','contracts')
e('view','timing','Identify the proposed new catch beat in the local edit.','contracts')
e('world','sample','Use the local catch as both travel duration and first disclosure tick.','clocks')
e('survey','dossier','Keep rejected survey differences visible to the next crew.','+')
e('live','sight','Select moments for inspection around the actual catch.','+')
e('survey','sight','Include gallery and floor seats from the latest survey.','+')
e('sight','authority','Report possible clue leaks by seat and moment.','+')
e('testimony','authority','Distinguish recognition of mail from recognition of its destination.','+')
e('authority','dossier','Preserve the interpretation, dissent and scope with the decision.','+')
e('authority','gate','Require clearance for the exact revision and house in addition to survey agreement.','+')
out=Path('board.json')
out.write_text(json.dumps(b,indent=2)+'\n')
b=json.loads(out.read_text())
ids={n['id'] for n in N}
assert len(ids)==len(N)
assert ids=={e[k] for e in E for k in ('from','to')}
for r in N+E:
 assert r['status'] in ('observed','inferred','proposed')
 assert r['evidence'] or r['status']=='proposed'
 for src in r['evidence']: assert (Path('../source')/src).is_file()
print(len(N),len(E))
