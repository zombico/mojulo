from pathlib import Path
import csv,json,time,runpy,sys,hashlib
cost=[96,60,330,272,664]
price=lambda m:sum(c for j,c in enumerate(cost) if m>>j&1)
gas=[price(m) for m in range(32)]
def usage(ms):
 return [int(gas[m]+(gas[m&~ms[t-1]]/2 if t else 0)) for t,m in enumerate(ms)]
def run(a,v):
 f=Path(a)/'policy.py'
 assert f.stat().st_size<=8000
 plan=runpy.run_path(str(f))['plan']
 p=json.loads(Path('probe%d.json'%v).read_text())
 start=time.process_time();ms=plan(p);sec=time.process_time()-start
 assert len(ms)==11 and all(type(i)==int and 0<=i<32 for i in ms)
 assert len(set(ms))<=4 and sum(usage(ms))<=10670 and sec<=1
 assert list(ms)==list(plan(json.loads(Path('probe%d.json'%v).read_text())))
 return dict(schedule=ms,gas=sum(usage(ms)),seconds=round(sec,6),digest=hashlib.sha256(f.read_bytes()).hexdigest())
if __name__=='__main__':
 records={a:[run(a,v) for v in range(2)] for a in sys.argv[1:]}
 Path('submissions.json').write_text(json.dumps(records,indent=2));print(json.dumps(records))
