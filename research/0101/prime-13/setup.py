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
w=w.replace('if not args:',"""if args==['next']:
    with (root/'serial.lock').open('a') as lock:
        turn=home/'turn'
        previous=int(turn.read_text()) if turn.exists() else 1
        if previous>=3:sys.exit('All three questions received.')
        calls=json.loads((home/'log.json').read_text()) if (home/'log.json').exists() else []
        if len(calls)<previous:sys.exit('Inspect the current revision first.')
        turn.write_text(str(previous+1))
        print((home/f'turn{previous+1}.txt').read_text())
    sys.exit()
if not args:""")
(work/'visit.py').write_text(w)
for slot,task in [('1','dock'),('2','orchard')]:
    home=work/slot
    home.mkdir()
    recipe=json.loads((here/(task+'.json')).read_text())
    edits=recipe.pop('edits')
    recipe.pop('outputs')
    def run(w):
        q=dict(work=w)
        args=['mojulo','call','run_experiment_sweep','--json',compact(q)] if slot=='1' else ['call','pack_plan',compact(dict(tool='run_experiment_sweep',args=q))]
        subprocess.run([sys.executable,work/'visit.py',slot,*args],stdout=subprocess.DEVNULL,check=True)
        log=json.loads((home/'log.json').read_text())[-1]
        result=json.loads((home/f"full{log['n']}.txt").read_text())
        assert log['exit']==0 and result['ok'] and log['characters']==log['uncapped']
        return result
    base=run(recipe)
    revisions=[run({'from':base['from'],'set':edit}) for edit in edits]
    result=revisions[0]
    source={k:result[k] for k in ['from','next']}
    for p in list(home.iterdir()):
        if p.name.startswith(('log.json','reply','err','full')):p.rename(home/('initial-'+p.name))
    (home/'brief.txt').write_text((here/(task+'.txt')).read_text().strip()+'\nStudio handoff from run_experiment_sweep\n'+compact(source))
    for idx,r in enumerate(revisions[1:],2):
        (home/f'turn{idx}.txt').write_text('Round '+str(idx)+'. Same questions for this revision against the common parent. New from is '+r['from']+'.')
    print(task,len(compact(source)),flush=True)
