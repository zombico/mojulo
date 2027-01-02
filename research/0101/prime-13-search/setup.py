"""Prepare separate operator homes and reuse the Prime 04 CLI / stdio ledger."""
import json,sys,subprocess,shutil
from pathlib import Path
here=Path(__file__).resolve().parent
kit,root=[Path(p).resolve() for p in sys.argv[1:3]]
arm=sys.argv[3]
assert arm in ('A','H','D')
root.mkdir(parents=True)
subprocess.run(['node',here.parent/'prime-09/open.mjs',kit,root],check=True)
hint=(here/'hint.txt').read_text().strip()
for port in ['CLI','MCP']:
    path=root/(port+'.txt')
    text=path.read_text()
    if arm=='H':
        old,=[l for l in text.splitlines() if l.startswith('For a focused lookup')]
        path.write_text(text.replace(old,hint))
    assert (hint in path.read_text())==(arm!='A')
tasks=json.loads((here/'tasks.json').read_text())
compact=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
slots=[('crossing','CLI'),('backlog','MCP'),('crossing','MCP'),('backlog','CLI')]
arms={str(i):['current',port] for i,(_,port) in enumerate(slots,1)}
(root/'config.json').write_text(compact(dict(arms=arms,current=str(kit),browser='')))
shutil.copy(here.parent/'prime-04/retry.mjs',root)
w=(here.parent/'prime-04/visit.py').read_text()
w=w[:w.index("    print((root/'brief.txt')")]+"""    print((home/'brief.txt').read_text())
    print('Choose your first operation. Only this wrapper, six studio calls including help and errors. No other reads.')
"""+w[w.index("    print('Append"):]
w=w.replace('    text=text[:12000]',"    record['uncapped']=len(text)\n    text=text[:12000]")
(root/'visit.py').write_text(w)
for i,(task,port) in enumerate(slots,1):
    slot=str(i)
    home=root/slot
    home.mkdir()
    game=task=='crossing'
    src='prime-10/rain.json' if game else 'prime-11/queue.json'
    work={'start':json.loads((here.parent/src).read_text())}
    if not game: work['observe']=['waiting','done','expense']
    owner='design_game' if game else 'run_experiment_sweep'
    q={'work':work}
    args=['mojulo','call',owner,'--json',compact(q)] if port=='CLI' else ['call','pack_game' if game else 'pack_plan',compact(dict(tool=owner,args=q))]
    subprocess.run([sys.executable,root/'visit.py',slot,*args],stdout=subprocess.DEVNULL,check=True)
    r=json.loads((home/'reply1.txt').read_text())
    assert r['ok']
    for name in ['log.json','reply1.txt','err1']:
        (home/name).rename(home/('seed-'+name))
    (home/'brief.txt').write_text(tasks[task]+'\n'+r['from'])
    print(slot,task,port,flush=True)
