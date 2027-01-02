"""Build a six-seat studio with the installed package's own introductions."""
import json,sys,subprocess,shutil
from pathlib import Path
here=Path(__file__).resolve().parent
kit,work=[Path(p).resolve() for p in sys.argv[1:3]]
work.mkdir(parents=True)
subprocess.run(['node',here/'open.mjs',kit,work],check=True)
arms={}
for i,(task,port,*prompt) in enumerate(json.loads((here/'tasks.json').read_text()),1):
    arms[str(i)]=['current',port]
    home=work/str(i)
    home.mkdir()
    if prompt: brief=prompt[0]
    else:
        d=here.parent/'prime-08'
        brief=(d/(task+'.txt')).read_text().strip()+'\nSupplied request '+json.dumps(json.loads((d/(task+'.json')).read_text()),ensure_ascii=False,separators=(',',':'))
        brief+='\nThere will be one follow-up after operation two.'
        shutil.copy(d/(task+'-later.txt'),home/'later.txt')
    (home/'brief.txt').write_text(brief)
(work/'config.json').write_text(json.dumps(dict(arms=arms,current=str(kit),browser=shutil.which('chromium') or '')))
shutil.copy(here.parent/'prime-04'/'retry.mjs',work)
w=(here.parent/'prime-04'/'visit.py').read_text()
w=w[:w.index("    print((root/'brief.txt')")]+"""    print((home/'brief.txt').read_text())
    print('Choose your own first operation. Only this wrapper, six studio calls including help and errors. No other file reads.')
"""+w[w.index("    print('Append"):]
w=w.replace('    text=text[:12000]',"    record['uncapped']=len(text)\n    text=text[:12000]")
w+="\n    if n==2 and (home/'later.txt').exists(): print((home/'later.txt').read_text())\n"
(work/'visit.py').write_text(w)
