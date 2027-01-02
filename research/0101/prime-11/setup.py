"""Create two local production handoffs. Only successor calls use the six-call ledger."""
import json,sys,subprocess,shutil,os
from pathlib import Path
here=Path(__file__).resolve().parent
kit,work=[Path(p).resolve() for p in sys.argv[1:3]]
arm=sys.argv[3]
assert arm in ['portable','local']
work.mkdir(parents=True)
subprocess.run(['node',here.parent/'prime-09/open.mjs',kit,work],check=True)
compact=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
arms={'1':['current','CLI'],'2':['current','MCP']}
(work/'config.json').write_text(compact(dict(arms=arms,current=str(kit),browser=os.environ.get('MOJULO_CHROMIUM',''))))
shutil.copy(here.parent/'prime-04'/'retry.mjs',work)
w=(here.parent/'prime-04'/'visit.py').read_text()
w=w[:w.index("    print((root/'brief.txt')")]+"""    print((home/'brief.txt').read_text())
    print('Use this wrapper only. Up to six studio operations including help and failures. No other reads.')
"""+w[w.index("    print('Append"):]
w=w.replace('    text=text[:12000]',"""    (home/f'full{n}.txt').write_text(text)
    record['uncapped']=len(text)
    text=text[:12000]""")
(work/'visit.py').write_text(w)
for slot,task in [('1','queue'),('2','switch')]:
    home=work/slot
    home.mkdir()
    recipe=json.loads((here/(task+'.json')).read_text())
    observe=['waiting','done','expense'] if task=='queue' else ['lit','energy','standby']
    query=recipe if arm=='portable' else {'work':{'start':recipe,'observe':observe}}
    args=['mojulo','call','run_experiment_sweep','--json',compact(query)] if slot=='1' else ['call','pack_plan',compact(dict(tool='run_experiment_sweep',args=query))]
    subprocess.run([sys.executable,work/'visit.py',slot,*args],stdout=subprocess.DEVNULL,check=True)
    log,=json.loads((home/'log.json').read_text())
    assert log['exit']==0,(home/'full1.txt').read_text()[:500]
    result=json.loads((home/'full1.txt').read_text())
    source=recipe if arm=='portable' else result
    assert result['ok']
    for name in ['log.json','reply1.txt','err1','full1.txt']:
        (home/name).rename(home/('initial-'+name))
    (home/'brief.txt').write_text((here/(task+'.txt')).read_text().strip()+'\nStudio handoff from run_experiment_sweep\n'+compact(source))
    print(task,len(compact(source)),flush=True)
