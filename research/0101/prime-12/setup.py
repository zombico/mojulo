"""Create two local production handoffs. Only successor calls use the six-call ledger."""
import json,sys,subprocess,shutil,os
from pathlib import Path
here=Path(__file__).resolve().parent
kit,work=[Path(p).resolve() for p in sys.argv[1:3]]
arm=sys.argv[3]
assert arm in ['control','candidate']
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
for slot,task in [('1','dock'),('2','orchard')]:
    home=work/slot
    home.mkdir()
    recipe=json.loads((here/(task+'.json')).read_text())
    edit=recipe.pop('edit')
    def run(w):
        q=dict(work=w)
        args=['mojulo','call','run_experiment_sweep','--json',compact(q)] if slot=='1' else ['call','pack_plan',compact(dict(tool='run_experiment_sweep',args=q))]
        subprocess.run([sys.executable,work/'visit.py',slot,*args],stdout=subprocess.DEVNULL,check=True)
        log=json.loads((home/'log.json').read_text())[-1]
        result=json.loads((home/f"full{log['n']}.txt").read_text())
        assert log['exit']==0 and result['ok'] and log['characters']==log['uncapped']
        return result
    base=run(recipe)
    result=run({'from':base['from'],'set':edit})
    source={k:result[k] for k in ['from','next']}
    for p in list(home.iterdir()):
        if p.name.startswith(('log.json','reply','err','full')):p.rename(home/('initial-'+p.name))
    (home/'brief.txt').write_text((here/(task+'.txt')).read_text().strip()+'\nStudio handoff from run_experiment_sweep\n'+compact(source))
    print(task,len(compact(source)),flush=True)
