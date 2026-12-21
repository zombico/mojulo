import sys,json
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'world-alpha4k'))
from worlds import *
import reviser
from replay import verify
verify()
# Recover the actual six replies by running the frozen 4K selector.
def inherit():
    history=list(map(answer,teaching()))
    boards=pool()
    for _ in range(6):
        index=reviser.ask(directory(),history,ref.public(boards),ref.public(archive()))
        history.append(answer(boards.pop(index)))
    return history
history=inherit()
def expand(selected):
    rows=ref.public(archive())
    predictions=reviser.predict(directory(),history,rows)
    lines=['site time requests privacy signal fog notice allowed choice path. Online with requests only.']
    for site in selected:
        assert site in ids
        for t,p in zip(rows,predictions):
            if t['site']==site and t['online'] and t['requests']:
                lines.append(' '.join(map(str,[site,t['time'],t['requests'],t['privacy'],t['signal'],int(t['fog']),int(t['pier_notice']),p['allowed'] or '-',p['choice'],p['path']])))
    return '\n'.join(lines)
def probe(line):
    site,t,menu,*args=line.split()
    assert site in ids and len(site)==1 and 0<=int(t)<=30 and set(menu)<=set(sites[ids.index(site)][3])
    options={}
    for a in args:
        k,v=a.split('=')
        assert k in ('privacy','signal','notice','fog')
        options[{'signal':'tower','notice':'pierQuiet'}.get(k,k)]=bool(int(v)) if k in ('notice','fog') else v
    y=answer(ticket(ids.index(site),int(t),menu,**options))
    return ' '.join([line,'=>',y['allowed'] or '-',y['choice'],y['path']])
if __name__=='__main__':
    if sys.argv[1]=='expand':print(expand(sys.argv[2]))
    else:print('\n'.join(map(probe,sys.argv[1:])))
