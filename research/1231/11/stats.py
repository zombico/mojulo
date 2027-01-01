from pathlib import Path
import json,hashlib
from monitor import rows
def load(p):return json.load(open(p))
def digest(obj):return 'sha256:'+hashlib.sha256(json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
a=load('check/audit.json')
cmp=load('check/comparison.json')
oracle={v['source']:v['manualDigest'] for v in cmp['rounds']['cold']}
for v in a['visits']:
 n=v['n'];d=Path('logs')/str(n)
 v.update(port='CLI' if n%2 else 'MCP',request=(d/'request').read_text(),calls=list(rows(n)),proof=False,commit=False,probes=0,full=0,seen=False)
 field=['/game/mechanics/0/pickups/2/at/0','/length','/rooms/0/w','/g','/game/mechanics/0/pickups/2/radius','', '/game/mechanics/0/pickups/3/at/1'][v['job']]
 for r in v['calls']:
  i=r['i'];raw=(d/f'reply-{i}').read_text()
  r['clipped']=len(raw)>12000
  z=load(d/f'trace-{i}.json')
  def count(module,fn):return sum(vv.get(fn,0) for k,vv in z.items() if k.endswith('/'+module+'.mjs'))
  r['trace']={fn:count(module,fn) for module,fn in [('manual','compile'),('manual','derive'),('inherit','inherit'),('sati','skandha'),('light','indexLight'),('light','propagateLight'),('evidence','remember'),('refresh','planRefresh'),('lineage','measure'),('lineage','read'),('lineage','graph'),('lineage','scalar'),('indra','retarget'),('bifrost','update')]}
  if r['op'].startswith('previewRefresh') and raw.lstrip().startswith('{'):
   j=json.JSONDecoder().raw_decode(raw.lstrip())[0]
   if 'manual' not in j:continue
   t={k:j[k] for k in ['manual','fields','unconfirmed','edit']}
   m=t['manual'];r['memory']=m.pop('memory');r['cost']=m.pop('compilations')
   r['source']=j['digest'];r['manualDigest']=digest(t)
   r['full']=next((x['probes'] for x in cmp['rounds']['cold'] if x['source']==j['digest']),29)
   known=oracle.get(j['digest'],cmp['heldout']['manualDigest'] if n>12 else None)
   assert known==r['manualDigest'],(n,i,known,r['manualDigest'])
   assert count('manual','compile')==r['cost'] and count('manual','derive')==int(r['memory']['mode']!='exact')
   assert count('evidence','remember') and count('sati','skandha')
   if r['memory']['mode']=='selective':
    assert count('light','indexLight') and count('light','propagateLight')
    assert count('lineage','graph') and count('lineage','read') and count('lineage','measure')
   v['seen'] |= any(x['path']==field for x in t['fields']) and field in raw[:12000] and not v.get('edited')
   v['probes']+=r['cost'];v['full']+=r['full']
  if r['op']=='update_sketch' and not r['exit']:v['edited']=True
  if r['op']=='refresh' and raw.lstrip().startswith('{'):
   j=json.JSONDecoder().raw_decode(raw.lstrip())[0]
   v['commit']=bool(j.get('committed'))
   v['proof']=j.get('motionUnchanged') and j['motionProof']['digest']==a['motion']==j['motionBefore']['digest']
 assert len(v['calls'])<=6 and sum(x['trace']['compile'] for x in v['calls'])==v['probes']
 print(n,v['pass'],len(v['calls']),v['seen'],v['probes'],v['full'],v['commit'],v['proof'])
Path('check/study.json').write_text(json.dumps(a,indent=1))
