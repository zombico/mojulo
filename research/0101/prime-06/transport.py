"""Read both ports, traverse the guide and exercise every published flight example."""
import json, os, subprocess, sys
from pathlib import Path
from tempfile import TemporaryDirectory
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'prime'))
import check as studio

kit=Path(sys.argv[1]).resolve()
entry=['node','--max-old-space-size=510',kit/'scripts/mcp-stdio.mjs']
with TemporaryDirectory() as home:
    env=dict(os.environ, HOME=home, MOJULO_HOME=home, SQLITE_PATH=':memory:',
             MOJULO_KEPT='off', MOJULO_PACKS='creative', MOJULO_TOOL_PACKS='on',
             MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1')
    args=dict(manual=dict(tool='run_experiment_sweep',audit=True))
    cli=json.loads(subprocess.check_output(entry+['call','forward_context','--json',json.dumps(args)],
                                          env=env,cwd=home,timeout=150))
    with subprocess.Popen(entry,env=env,cwd=home,bufsize=0,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as studio.proc:
        try:
            studio.rpc('initialize',dict(protocolVersion='2025-03-26',capabilities={},clientInfo=dict(name='prime06',version='1')))
            studio.rpc('notifications/initialized',{})
            assert json.loads(studio.call('forward_context',**args))==cli
            for intent in ['Measure a rehearsal of an original three-gate flying lesson on Earth using two aircraft, then replay the first aircraft controls in the second and compare gate clearances.',
                           'Design a three-gate flying lesson on Earth and rehearse two aircraft with exact control replays, measuring gate clearances.']:
                answer=studio.call('forward_context',intent=intent)
                assert 'flight-handling' in answer and 'play.flight' in answer,answer
            for intent in ['Paint a portrait of a pilot for a flight lesson.', 'Review the flight lesson, no changes.',
                           'Design a poster for a three-gate flying lesson.', 'Do not rehearse a flying lesson with two aircraft.']:
                assert 'play.flight' not in studio.call('forward_context',intent=intent)
            card=json.loads(studio.call('pack_game',tool='get_game_vocab',args=dict(id='flight-handling')))['card']
            bounds=cli['entry']['audit']['limits']['byMode']['play.flight']['play.trials']
            assert bounds==dict(minItems=1,maxItems=8)
            for key in ['example','orbital','landing','fleet','formation','pursuit']:
                play=card[key]['play']
                rows=studio.sweep(dict(play=play))
                assert rows['ok'] and rows['saved'] is False and len(rows['trials'])==len(play['trials'])
                for n in (0,1,8,9):
                    trial=dict(play=dict(flight=play['flight'],trials=[play['trials'][0]]*n))
                    if bounds['minItems']<=n<=bounds['maxItems']:
                        assert len(studio.sweep(trial)['trials'])==n
                    else:
                        try: result=studio.sweep(trial)
                        except RuntimeError as exc: assert 'trial' in str(exc).lower(),str(exc)
                        else: assert result.get('ok') is False and 'trial' in str(result).lower(),result
                print(key,len(rows['trials']),'trials and boundaries passed')
            for path in sorted((here/'visits').glob('*.json')):
                for record in json.loads(path.read_text()):
                    if 'result' in record:
                        req=json.loads(record['argv'][-1])
                        assert studio.sweep(req.get('args',req))==record['result'],path
                        print('reproduced',path.stem,record['n'])
        finally:
            studio.proc.terminate()
