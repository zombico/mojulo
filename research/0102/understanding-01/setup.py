"""Reuse the Prime 04 command adapter and Prime 09 package introduction."""
from fixtures import tasks
import json,shutil,subprocess,sys
from pathlib import Path

here=Path(__file__).resolve().parent
prior=here.parents[1]/'0101'
kit,root=map(lambda p:Path(p).resolve(),sys.argv[1:3])
root.mkdir(parents=True)
subprocess.run(['node',prior/'prime-09/open.mjs',kit,root],check=True)
config=dict(arms={'1':['install','MCP'],'2':['install','CLI']},install=str(kit),browser='')
(root/'config.json').write_text(json.dumps(config))
v=(prior/'prime-04/visit.py').read_text()
v=v[:v.index("    print((root/'brief.txt')")]+"""    print((home/'brief.txt').read_text())
    print('Use only this wrapper for all operations. Six calls total, including help and errors. No other reads, external tools or file edits.')
"""+v[v.index("    print('Append to this same visit command:"):]
(root/'visit.py').write_text(v.replace('    text=text[:12000]',"    record['uncapped']=len(text)\n    text=text[:12000]"))
shutil.copy(prior/'prime-04/retry.mjs',root)
for i,(tool,work,brief) in enumerate(tasks,1):
    seat=str(i)
    home=root/seat
    home.mkdir()
    args=['call','pack_plan',json.dumps(dict(tool=tool,args=dict(work=work)))] if i==1 else ['mojulo','call',tool,'--json',json.dumps(dict(work=work))]
    result=subprocess.run([sys.executable,root/'visit.py',seat,*args],capture_output=True,text=True,check=True)
    try:
        reply=json.loads((home/'reply1.txt').read_text())
        assert reply['ok'] and reply['from']
    except Exception:
        print(result.stdout[:500],(home/'err1').read_text()[-800:])
        raise
    for name in ['log.json','reply1.txt','err1']:
        (home/name).rename(home/('seed-'+name))
    (home/'brief.txt').write_text(brief+'\n'+reply['from'])
    print(seat,'ready',flush=True)
