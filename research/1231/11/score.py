"""Make an aggregate receipt, or verify the recorded one from this directory."""
import hashlib, json, sys
from pathlib import Path

def read(name):
    return json.loads(Path(name).read_text())

def collect():
    s = read('check/study.json')
    c = read('check/comparison.json')
    out = {'motion':s['motion'],'fixed':{},'visits':[]}
    for mode, rows in c['rounds'].items():
        assert [(x['source'],x['manualDigest']) for x in rows] == [(x['source'],x['manualDigest']) for x in c['rounds']['cold']]
        out['fixed'][mode] = sum(x['probes'] for x in rows)
    for v in s['visits']:
        n = v['n']
        assert v['motion']==s['motion']
        calls = read(f'logs/{n}/calls.json')
        assert len(calls)==len(v['calls'])
        for raw, op in zip(calls,v['calls'],strict=True):
            assert raw['argv'][0]==('mojulo' if n%2 else 'call')
            assert raw['exit']==op['exit']
        if n>12:
            assert all(x not in v['request'] for x in ['journey','sk_'])
        row = {k:v[k] for k in ['n','job','port','after','checks','seen','commit','proof','probes','full']}
        row['screens'] = []
        for i, raw in enumerate(calls,1):
            if 'png' in raw:
                image = Path(f'logs/{n}/frame-{i}.png').read_bytes()
                assert hashlib.sha256(image).hexdigest()==raw['png']
                row['screens'].append(raw['png'])
        row['route'] = [x['op'] for x in v['calls']]
        row['seconds'] = [x['seconds'] for x in calls]
        row['exits'] = [x['exit'] for x in calls]
        row['clipped'] = [x['i'] for x in v['calls'] if x['clipped']]
        row['previews'] = [[x['memory']['mode'],x['cost'],x['full']] for x in v['calls'] if 'memory' in x]
        row['trace'] = {f:sum(x['trace'][f] for x in v['calls']) for f in v['calls'][0]['trace']}
        out['visits'].append(row)
    return out

def check(s):
    assert s['fixed']==dict(cold=618,exactOnly=244,first=195,warm=0)
    rows = s['visits']
    assert [r['n'] for r in rows]==[*range(1,11),13,14]
    for v in rows:
        n=v['n']
        assert v['port']==('CLI' if n%2 else 'MCP')
        assert v['job']==(n-1)//2
        assert len(v['checks'])==13 and all(v['checks'].values())
        assert v['seen'] and v['proof'] and v['commit']
        assert len(v['route'])==len(v['exits'])==len(v['seconds'])<=6 and not any(v['exits'])
        assert max(v['seconds'])<=150
        assert v['route'][-1]=='refresh' and v['route'].index('update_sketch')<len(v['route'])-1
        assert v['trace']['retarget'] and v['trace']['update']
        assert v['trace']['compile']==v['probes']==sum(x[1] for x in v['previews'])
        assert v['full']==sum(x[2] for x in v['previews'])
    pictures=[h for v in rows for h in v['screens']]
    assert len(pictures)==6 and len(set(pictures))==1
    for a,b in zip(rows[::2],rows[1::2],strict=True):
        assert a['after']==b['after']
    for group in [rows[:10],rows[10:]]:
        print(len(group),'visits',sum(len(v['route']) for v in group),'calls',sum(v['probes'] for v in group),'of',sum(v['full'] for v in group),'probes')

if __name__=='__main__':
    if len(sys.argv)>1:
        data=collect()
        check(data)
        Path(sys.argv[1]).write_text(json.dumps(data,indent=2)+'\n')
    else:
        check(read(Path(__file__).with_name('results.json')))
