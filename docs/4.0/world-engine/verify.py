"""Each call starts a separate runtime. Only the temporary SQLite file persists."""
import json,sys,subprocess,tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
ROOT=Path(__file__).resolve().parent
def check(folder):
    path=Path(folder)/'bellwater.db'
    ops=[sys.executable,str(ROOT/'world.py'),'--db',str(path)]
    def call(*args):
        proc=subprocess.run(ops+list(map(str,args)),capture_output=True,text=True,cwd=folder,timeout=60)
        return json.loads(proc.stdout if proc.returncode==0 else proc.stderr)
    first=call()
    assert first['phase']=='asleep' and first['rev']==0
    key=str(path)+'.host'
    def visitor(*args):return call('--session',1,*args)
    def supervisor(*args):return visitor('--host',key,*args)
    assert visitor('review')['status']=='ASK_WIELDER'
    assert visitor('review','harbourwatch')['status']=='NEED_CAPABILITY'
    assert 'error' in visitor('install','bad',1,2,3,4)
    assert 'error' in visitor('review','listen',65)
    visitor('install','harbourwatch',30,35,35,0)
    ticket=visitor('review','private')['ticket']
    assert call()['pending']['ticket']==ticket and call()['screen']==first['screen']
    assert visitor('review','private')['status']=='SUPPRESSED'
    assert 'error' in visitor('publish',ticket)
    bad=Path(folder)/'bad'
    bad.write_bytes(b'wrong')
    assert 'error' in visitor('--host',bad,'publish',ticket)
    assert supervisor('handoff')['session']==2
    assert 'error' in supervisor('publish',ticket)
    def host(*args):return call('--session',2,'--host',key,*args)
    assert 'error' in host('publish',ticket)
    assert call('catalog')['installed']['harbourwatch']==[30,35,35,0]
    inherited=call('--session',2,'review','harbourwatch')
    assert inherited['goal']=='harbourwatch' and inherited['checks']==8
    if 'ticket' in inherited:host('decline',inherited['ticket'])
    ticket=call('--session',2,'review','private')['ticket']
    assert host('decline',ticket)['status']=='DECLINED'
    assert call()['rev']==0
    ticket=call('--session',2,'review','private')['ticket']
    with ThreadPoolExecutor(2)as pool:
        results=list(pool.map(lambda _:host('publish',ticket),range(2)))
    assert sum(r.get('status')=='PUBLISHED' for r in results)==1
    after=call()
    assert after['screen']=='000200111121' and after['rev']==1 and after['phase']=='asleep'
    assert host('review','private')['status']=='KEEP'
    assert 'error' in host('weather','nan',0,0)
    host('weather',1.8,25,-.22)
    assert host('weather',1.8,25,-.22)['status']=='SUPPRESSED'
    host('weather',1,0,0)
    stale=host('review','listen')['ticket']
    host('weather',1.9,31.63,.014)
    assert 'error' in host('publish',stale)
    assert host('review','listen',8)['status']=='INSUFFICIENT_EVIDENCE'
    more=host('review','listen',16)
    assert more['checks']==16 and more['status'] in ('KEEP','RECOMMEND')
    host('weather',2.937,-50.25,.122)
    proof=host('review','listen')
    assert proof['status']=='INFEASIBLE' and min(proof['proof'])<94
    assert call()['phase']=='asleep' and call()['screen']==after['screen']
    print('Cold start, persistence, handoff, revocation, two-publisher race, weather, paging and bound passed.')
if __name__=='__main__':
    with tempfile.TemporaryDirectory()as folder:check(folder)
