"""Freeze the common orientation, then generate one assigned opening per arm."""
import json,sys,subprocess,shutil
from pathlib import Path
here=Path(__file__).resolve().parent
kit,work=map(lambda s:Path(s).resolve(),sys.argv[1:3])
work.mkdir(parents=True)
subprocess.run(['node',here/'prepare.mjs',kit,work],check=True)
def compact(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))
retest='--retest' in sys.argv[3:]
arms={}
for n,(task,port) in enumerate([('flight','CLI'),('journey','MCP')]):
    for i,arm in enumerate('ABC'):
        if retest and (n!=0 or i==0):continue
        slot=str((86 if retest else 81)+3*n+i)
        arms[slot]=['current',port]
        home=work/slot
        home.mkdir()
        brief=(here/(task+'.txt')).read_text().strip()+'\nSupplied request '+compact(json.loads((here/(task+'.json')).read_text()))
        (home/'brief.txt').write_text(brief+'\nYou can use any measured prior explicitly attached to the opening for its exact earlier request. Otherwise measure it. Always test the new request. There will be one follow-up after operation two.')
        shutil.copy(here/(task+'-later.txt'),home/'later.txt')
        if arm=='C':
            (home/'memory.txt').write_text('Earlier measurement · '+compact(json.loads((work/(task+'-memory.json')).read_text())))
(work/'config.json').write_text(compact(dict(arms=arms,current=str(kit),browser='')))
for port in ['CLI','MCP']:
    source=(kit/'lib/mcp/server.js').read_text().splitlines()
    intro=(here.parent/'prime-04'/(port+'.txt')).read_text().split('\n')
    play,=[s for s in source if s.startswith('- Play · design_game')]
    flight,=[s for s in source if s.startswith('- Flight · get_game_vocab')]
    (work/(port+'.txt')).write_text('\n'.join(play if s.startswith('- Play · design_game') else s for s in intro).replace('- Ground ·',flight+'\n- Ground ·'))
shutil.copy(here.parent/'prime-04'/'retry.mjs',work)
wrapper=(here.parent/'prime-04'/'visit.py').read_text()
a=wrapper.index("    print((root/'brief.txt')")
b=wrapper.index("    print('Append",a)
wrapper=wrapper[:a]+"""    print((home/'brief.txt').read_text())
    print('Only this wrapper. No other file reads. Your first lookup is included below and counts as operation 1 of 6.')
"""+wrapper[b:]
wrapper=wrapper.replace('    sys.exit()\nkit=',"""    print('Operation 1 of 6')
    print((home/'reply1.txt').read_text())
    sys.exit()
kit=""")
wrapper=wrapper.replace('    text=text[:12000]',"""    if n==1 and (home/'memory.txt').exists():text+='\\n'+(home/'memory.txt').read_text()
    record['uncapped']=len(text)
    text=text[:12000]""")
wrapper+="\n    if n==2:print((home/'later.txt').read_text())\n"
(work/'visit.py').write_text(wrapper)
for slot,(arm,port) in arms.items():
    n=int(slot)-(86 if retest else 81)
    if n%3==0:
        card=dict(id=['flight-handling','sword-journey'][n//3])
        action=['mojulo','call','get_game_vocab','--json',compact(card)] if port=='CLI' else ['call','pack_game',compact(dict(tool='get_game_vocab',args=card))]
    else:
        q=compact(dict(dependencies=dict(topic=['flight.gates','journey.season'][n//3])))
        action=['mojulo','call','forward_context','--json',q] if port=='CLI' else ['call','forward_context',q]
    subprocess.run([sys.executable,work/'visit.py',slot,*action],stdout=subprocess.DEVNULL,check=True)
    log,=json.loads((work/slot/'log.json').read_text())
    assert log['exit']==0 and log['uncapped']==log['characters'],log
    print(slot,log['characters'],flush=True)
