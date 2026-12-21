"""Score a fresh-process run. A second run compiles the known fixture without an agent."""
import json,sqlite3,subprocess,sys,hashlib,tempfile
from pathlib import Path
from events import names,root,read
from oracle import archive,reference,compare,directory

def check():
    for line in (root/'frozen.txt').read_text().splitlines():
        h,name=line.split()
        assert hashlib.sha256((root/name).read_bytes()).hexdigest()==h
    for i,n in enumerate([1,3,5],1):
        lines=(root/f'q{i}.txt').read_text().splitlines()
        assert len(lines)==2
        for line in lines:assert line==compare(line.split(' =>')[0],n)

def run(path,control=False):
    if path.exists():raise FileExistsError(path)
    log=[];data=[];prev=None
    for rev,name in enumerate(names):
        subprocess.run([sys.executable,str(root/'step.py'),str(path),str(rev)]+(['--control'] if control else []),
                       check=True,stdout=subprocess.DEVNULL)
        db=sqlite3.connect(path)
        values=[json.loads(s) for s, in db.execute('select current from leaves order by i')]
        receipt=json.loads(db.execute('select receipt from journal where rev=?',(rev,)).fetchone()[0]) if rev else dict(
          add=[],expired=[],active=[],changes=[],hits=[],misses=[])
        entries=db.execute('select count(*) from memo').fetchone()[0]
        db.close()
        full,truth=reference(rev,control)
        assert full==values and len(values)==400,(rev,control)
        if prev is not None:
            delta=[[i,x,y] for i,(x,y) in enumerate(zip(prev,values)) if x!=y]
            assert sorted(receipt['changes'])==delta
        touched=set(receipt['hits']+receipt['misses'])
        assert len(touched)==len(receipt['hits'])+len(receipt['misses'])
        row=dict(rev=rev,name=name,active=receipt['active'],expired=receipt['expired'],
          changed=len(receipt['changes']),untouched=400-len(touched) if rev else 0,hits=len(receipt['hits']),
          evaluated=len(receipt['misses']) if rev else 400,entries=entries,
          stale=sum(a!=b for a,b in zip(values,full)),
          right=sum(a[2]==b[2] for a,b in zip(values,truth)),open=sum(a[2]=='?' for a in values),
          menuErrors=sum(a[0]!=b[0] for a,b in zip(values,truth)),pathErrors=sum(a[1]!=b[1] for a,b in zip(values,truth)),
          illegal=sum(a[2] in 'FTVG' and a[2] not in b[0] for a,b in zip(values,truth)))
        row['wrong']=400-row['right']-row['open']
        if prev is not None:
            row['staleNoUpdate']=sum(a!=b for a,b in zip(prev,full))
            row['retained']=sum(a[2]==b[2]==y[2] for a,b,y in zip(prev,values,truth))
            row['stillCorrect']=sum(a[2]==y[2] for a,y in zip(prev,truth))
        print('control' if control else 'handoff',rev,*[row[k] for k in ('untouched','hits','evaluated','changed','right','wrong','open','menuErrors')])
        log.append(row);data.append(dict(values=values,truth=truth,receipt=receipt));prev=values
    return log,data

def tokens():
    import tiktoken
    enc=tiktoken.get_encoding('o200k_base')
    length=lambda s:len(enc.encode(s))
    text=lambda f:(root/f).read_text()
    return [dict(director=i,revision=n,brief=length(text('common.txt')+text(label+'.txt')),
                 exchanges=length(text(f'q{i}.txt')),rule=length(text(f'r{i}.json')))
            for i,(n,label) in enumerate([(1,'one'),(3,'two'),(5,'three')],1)]

if __name__=='__main__':
    check()
    with tempfile.TemporaryDirectory() as td:
        path=Path(td)
        log,rows=run(path/'run.db')
        baseline,other=run(path/'control.db',True)
    for r,x,y in zip(log,rows,other):
        r['differentFromControl']=sum(a!=b for a,b in zip(x['values'],y['values']))
    Path('results.json').write_text(json.dumps(log,indent=1,ensure_ascii=False)+'\n')
    Path('details.json').write_text(json.dumps(dict(log=log,rows=rows,places=directory(),tickets=[c[0] for c in archive()],
      rules=[read(f'r{i}.json') for i in range(1,4)],replies=[(root/f'q{i}.txt').read_text() for i in range(1,4)])))
    if '--tokens' in sys.argv:Path('tokens.json').write_text(json.dumps(tokens(),indent=1)+'\n')
