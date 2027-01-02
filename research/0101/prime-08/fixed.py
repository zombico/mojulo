"""One packed server for a matched sequence. Every row is an actual reply or a documented earlier measurement."""
import json,os,subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'prime'))
import check as studio
kit,work=map(lambda s:Path(s).resolve(),sys.argv[1:3])
home=work/'fixed'
home.mkdir(exist_ok=True)
env={k:v for k,v in os.environ.items() if not k.startswith('MOJULO_')}
env.update(HOME=str(home),MOJULO_HOME=str(home),MOJULO_PACKS='creative',MOJULO_OUTCOMES_DIR=str(home/'art'),
           SQLITE_PATH=':memory:',MOJULO_TOOL_PACKS='on',MOJULO_KEPT='off',MOJULO_SEMANTIC_INDEX_DISABLED='1',MOJULO_UI_NO_FETCH='1')
def compact(x):return json.dumps(x,separators=(',',':'),ensure_ascii=False)
def source(task):return json.loads((here/(task+'.json')).read_text())
with subprocess.Popen(['node',kit/'scripts/mcp-stdio.mjs'],cwd=home,env=env,bufsize=0,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as studio.proc:
    try:
        studio.rpc('initialize',dict(protocolVersion='2025-03-26',capabilities={},clientInfo=dict(name='prime08',version='1')))
        studio.rpc('notifications/initialized',{})
        outputs={}
        def call(port,**args):
            try:
                text=studio.call(port,**args)
            except RuntimeError as e:
                if 'recording' not in str(e):raise
                text=str(e)
            rows.append(dict(request=compact([port,args]),reply=text))
            return json.loads(text) if text.startswith('{') else text
        def game(q):return call('pack_game',tool='design_game',args=q)
        for task,card,topic in [('flight','flight-handling','flight.gates'),('journey','sword-journey','journey.season')]:
            for arm in 'ABC':
                rows=outputs[task+arm]=[]
                if arm=='A':
                    info=call('pack_game',tool='get_game_vocab',args=dict(id=card))
                else:info=call('forward_context',dependencies=dict(topic=topic))
                if arm=='C':
                    memory=json.loads((work/(task+'-memory.json')).read_text())
                    rows[-1]['reply']+='\nEarlier measurement · '+compact(memory)
                q=source(task)
                if task=='flight':
                    if arm!='C':
                        past=call('pack_plan',tool='run_experiment_sweep',args=q)
                        assert past['trials'][1]['reached']==0
                    for trial in q['play']['trials'][1:]:trial['craft']='jet'
                    current=call('pack_plan',tool='run_experiment_sweep',args=q)
                    assert current['trials'][2]['end']=='finish',current
                    criterion=info['card']['precision'] if arm=='A' else call('forward_context',dependencies=dict(topic='flight.landing'))['check']
                    assert '100–480' in criterion
                else:
                    play=['W100','.40']
                    if arm!='C':
                        rain=source(task)
                        rain['journey']['play']=play
                        assert game(rain)['state']['hp']==58
                    q['journey']['season']='winter'
                    assert game(q)['state']['tick']==303
                    q['journey']['play']=play
                    assert game(q)['state']['hp']==58
                    del q['journey']['play']
                    q['journey']['world']['power']='edge'
                    assert 'recording' in game(q)
                print(task,arm,len(rows),sum(len(r['reply'].encode()) for r in rows),flush=True)
        (work/'fixed.json').write_text(compact(outputs))
    finally:studio.proc.terminate()
