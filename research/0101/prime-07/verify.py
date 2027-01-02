"""Rebuild the two editions and negative controls with the installed server."""
import json, os, sys, subprocess, hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'prime'))
import check as studio
kit,out=(Path(p).resolve() for p in sys.argv[1:3])
out.mkdir(exist_ok=True,parents=True)
def read(name):return json.loads((here/'visits'/(name+'.json')).read_text())
def write(name,item):(out/(name+'.json')).write_text(json.dumps(item,indent=2))
env={k:v for k,v in os.environ.items() if not k.startswith('MOJULO_')}
env.update(HOME=str(out),MOJULO_HOME=str(out),MOJULO_PACKS='creative',MOJULO_OUTCOMES_DIR=str(out/'art'),
           SQLITE_PATH=':memory:',MOJULO_TOOL_PACKS='on',MOJULO_KEPT='off',MOJULO_SEMANTIC_INDEX_DISABLED='1',MOJULO_UI_NO_FETCH='1')
def build(q):
    return json.loads(studio.call('pack_game',tool='design_game',args=q))
with subprocess.Popen(['node',kit/'scripts/mcp-stdio.mjs'],cwd=out,env=env,bufsize=0,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as studio.proc:
    try:
        studio.rpc('initialize',dict(protocolVersion='2025-03-26',capabilities={},clientInfo=dict(name='prime07',version='1')))
        studio.rpc('notifications/initialized',{})
        brief=(here/'first.txt').read_text().splitlines()[0]
        assert 'sword-journey' in studio.call('forward_context',intent=brief)
        manual=json.loads(studio.call('forward_context',manual=dict(tool='design_game',field='journey')))
        assert manual['entry']['guide']['args']['id']=='sword-journey'
        audit=json.loads(studio.call('forward_context',manual=dict(tool='design_game',audit=True)))
        assert 'journey' in audit['entry']['audit']['inherit']
        for visit in ['72','73']:
            for op in read(visit):
                if 'edition' not in op:continue
                q=json.loads(op['argv'][-1])
                r=build(q.get('args',q))
                assert r['state']==op['state']
                assert hashlib.sha256(Path(r['path']).read_bytes()).hexdigest()==op['hash']
                print(visit,op['n'],r['state']['tick'],r['state']['mode'],r['state']['hp'],flush=True)
                if visit=='72' and op['n']==2:
                    first=r
                    write('rain',r)
                elif visit=='73':
                    assert r['recipe']['journey']['world']==first['recipe']['journey']['world']
                    assert r['recipe']['journey']['checkpoint']==read('player')['checkpoint']
                    assert r['state']==read('player')['state']
                    write('winter',r)
        world=first['recipe']['journey']['world']
        for season in ['rain','winter']:
            for detour in [False,True]:
                play=['W40']+(['A60','D60'] if detour else [])+['W90','.40']
                r=build(dict(journey=dict(world=world,season=season,play=play)))
                assert r['state']['hp']==(58 if detour else 50)
                print(season,detour,r['state']['hp'],flush=True)
            r=build(dict(journey=dict(world=world,season=season,checkpoint=read('finish')['checkpoint'])))
            assert r['state']==read('finish')['state'] and r['state']['mode']=='won'
        for change in [dict(id='elsewhere'),dict(guards=list(reversed(world['guards']))),dict(power='edge')]:
            try:build(dict(journey=dict(world={**world,**change},checkpoint=read('player')['checkpoint'])))
            except RuntimeError as e:assert 'recording' in str(e)
            else:raise AssertionError('Accepted a changed world')
        print('PASS · replays, matching HTML, effects, stale identity, finish')
    finally:studio.proc.terminate()
