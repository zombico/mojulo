"""Check equivalent player payloads, not just HTML sizes and timing."""
import sys,json,base64,hashlib,gzip
from pathlib import Path
root=Path(sys.argv[1])
def load(file):return json.loads((root/file).read_text())
def stages(where):
    text=(root/(where+'.html')).read_text()
    page=json.loads(text.split('id="payload">')[1].split('</script>')[0])
    del page['id']
    stages=list(page['bundle']['stages'].values())
    assert len(stages)==4
    body=stages[0]['body']
    del body['stats']['compileMs']
    assert hashlib.sha256(gzip.decompress(base64.b64decode(body['gzip']))).hexdigest()==body['sha']
    assert all(a['matter']['sha']==a['motion']['sha']==a['defaults']['source']==body['sha'] for a in stages)
    return page,body['sha']
base=load('base/measurements.json')
nextRun=load('next/measurements.json')
assert base[-1]==nextRun[-1]
assert [x['name'] for x in base[:-1]]==[x['name'] for x in nextRun[:-1]]
for a,b in zip(base[:-1],nextRun[:-1]):
    for key in ['sha','revision','mode']:assert a.get(key)==b.get(key)
    assert b['entries']<=8 and b['retained']<=24*1024**2
byName={r['name']:r for r in nextRun[:-1]}
assert byName['view']['compiled']==1
assert byName['export']['compiled']==byName['repeatExport']['compiled']==4
assert byName['revisedView']['compiled']==5
assert byName['revisedExport']['compiled']==byName['reopen']['compiled']==8
assert byName['repeatExport']['compilerProcesses']==byName['reopen']['compilerProcesses']==0
digests={}
for name in ('export','repeatExport','revisedExport'):
    page,sha=stages('base/'+name)
    assert (page,sha)==stages('next/'+name)
    digests[name]=sha
assert digests['export']==digests['repeatExport']!=digests['revisedExport']
def summary(data):
    return dict(ms=sum(r['ms'] for r in data[:-1]),
      peakMiB=max(r['sampledPeakMiB'] or 0 for r in data[:-1]),
      sampledProcesses=sum(r['compilerProcesses'] for r in data[:-1]))
report=dict(original=summary(base),candidate=summary(nextRun),sha=digests,control=base,test=nextRun)
# First cmdline sample can precede exec. Keep sampled counts separate
# from dispatch counts obtained from the isolated count.mjs replay.
report['scheduledBatches']=load('count.json')
assert report['scheduledBatches']==[[1]*15,[1,3,1,3]]
for field,name in [('recovery','recovery.log'),('observation','next/observation.json')]:
    if (root/name).exists():report[field]=load(name)
print(report['original'],report['candidate'],digests)
if (root/'limited/measurements.json').exists():
    limited=load('limited/measurements.json')
    assert limited[-1]==base[-1]
    for name in digests:assert stages('limited/'+name)==stages('base/'+name)
    report['constrained']={**summary(limited),'rows':limited}
    print('constrained',summary(limited))
(root/'results.json').write_text(json.dumps(report,indent=2)+'\n')
