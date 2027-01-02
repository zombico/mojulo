"""Open the two Prime 11 studio records in place, using the new packed MCP."""
import os,subprocess,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'prime'))
import check as studio
kit,root=map(lambda v:Path(v).resolve(),sys.argv[1:3])
for seat,need,outputs,cap in [('1','difference',['shipped','overhead'],1600),('2','why',['watered','fruit','rent'],2400)]:
    home=root/seat
    signed=json.loads((home/'initial-reply2.txt').read_text())
    env={k:v for k,v in os.environ.items() if not k.startswith('MOJULO_')}
    env.update(HOME=str(home),MOJULO_HOME=str(home),MOJULO_PACKS='creative',MOJULO_OUTCOMES_DIR=str(home/'art'),
               SQLITE_PATH=':memory:',MOJULO_TOOL_PACKS='on',MOJULO_KEPT='off',MOJULO_SEMANTIC_INDEX_DISABLED='1',MOJULO_UI_NO_FETCH='1')
    with subprocess.Popen(['node',kit/'scripts/mcp-stdio.mjs'],cwd=home,env=env,bufsize=0,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as studio.proc:
        try:
            studio.rpc('initialize',dict(protocolVersion='2025-03-26',capabilities={},clientInfo=dict(name='old-save',version='1')))
            studio.rpc('notifications/initialized',{})
            def call(**kw):
                w={'from':signed['from'],**kw}
                return json.loads(studio.call('pack_plan',tool='run_experiment_sweep',args=dict(work=w)))
            assert call()['evidence']==signed['evidence']
            assert call(ask=dict(need=need,outputs=outputs,bytes=cap))['effects']=={k:signed['evidence']['effects'][k] for k in outputs}
            print(seat,'reopened original evidence')
        finally:studio.proc.terminate()
