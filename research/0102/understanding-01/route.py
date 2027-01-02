"""Scripted six-operation check, independent of the four agent runs."""
import json, os, subprocess, sys, tempfile
from pathlib import Path
from fixtures import tasks

kit=Path(sys.argv[1]).resolve()
def check(seat, intent, goal):
    tool,work,_=tasks[seat]
    with tempfile.TemporaryDirectory() as home:
        env={k:v for k,v in os.environ.items() if not k.startswith('MOJULO_')}
        env.update(HOME=home,MOJULO_HOME=home,MOJULO_OUTCOMES_DIR=home+'/art',SQLITE_PATH=home+'/test.db',
                   MOJULO_KEPT='off',MOJULO_PACKS='creative',MOJULO_TOOL_PACKS='on',
                   MOJULO_SEMANTIC_INDEX_DISABLED='1',MOJULO_UI_NO_FETCH='1')
        with subprocess.Popen(['node',str(kit/'scripts/mcp-stdio.mjs')],env=env,cwd=home,text=True,
                              stdin=subprocess.PIPE,stdout=subprocess.PIPE) as proc:
            try:
                def send(i,method,params):
                    msg=dict(jsonrpc='2.0',method=method,params=params)
                    if i: msg['id']=i
                    print(json.dumps(msg),file=proc.stdin,flush=True)
                    if i:
                        reply=json.loads(proc.stdout.readline())
                        assert reply['id']==i and 'result' in reply,reply
                        return reply['result']
                def call(i,name,args):
                    result=send(i,'tools/call',dict(name=name,arguments=args))
                    assert not result.get('isError'),result
                    return json.loads(result['content'][0]['text'])
                send(1,'initialize',dict(protocolVersion='2025-03-26',capabilities={},clientInfo=dict(name='check',version='1')))
                send(None,'notifications/initialized',{})
                pack=['pack_plan','pack_game'][seat]
                seed=call(2,pack,dict(tool=tool,args=dict(work=work)))['from']
                guide=call(3,'forward_context',dict(dependencies=dict(intent=intent)))
                assert guide['tool']==tool and guide['pack']==pack
                def owner(i,w):
                    return call(i,guide['pack'],dict(tool=guide['tool'],args=dict(work=w)))
                before=owner(4,{'from':seed,'seek':{}})['values']
                trial=owner(5,{'from':seed,'seek':goal})
                assert trial['saved'] is False and trial['status']=='found'
                change=trial['proposal']['work']
                assert change['from']==seed
                saved=owner(6,change)
                new=saved['from']
                assert saved['evidence']['parent']==seed and new!=seed
                report=owner(7,{**trial['review']['work'],'from':new})
                after=owner(8,{'from':new,'seek':{}})['values']
                target=goal['target']
                assert before[target]==trial['before'] and after[target]==trial['after']
                assert all(before[k]==after[k] for k in goal['keep'])
                if seat==0:
                    e=saved['evidence']
                    assert after[target]==240 and e['checkedSteps']==15
                    assert all(e['effects'][k]['first'] is None for k in goal['keep'])
                    assert e['effects'][target]['first']['step']==3
                else:
                    assert after[target]>=400 and saved['evidence']['outsideCrops']==0
                    assert all(after[k]==484 for k in goal['keep'])
                assert report['form'] in ('difference','impact')
                return dict(tool=tool,calls=6,before=before,after=after,edit={k:v for k,v in change.items() if k!='from'},review=report['form'])
            finally:
                proc.terminate()

print(json.dumps([
    check(0,'compare a saved simulation model constant at every step',dict(target='revenue',eq=240,keep=['shipped','paperCost'])),
    check(1,'move a saved painting layer and verify pixel crops',dict(target='visible.beacon',atLeast=400,keep=['visible.tower','visible.boat']))
],indent=2))
