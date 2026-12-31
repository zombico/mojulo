"""Trace actual Node execution on isolated unpacked core and world packages. No changes to either."""
import json, os, subprocess, sys, hashlib
from pathlib import Path
from urllib.parse import unquote,urlparse

root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
out.mkdir(parents=True,exist_ok=False)
here=Path(__file__).resolve().parent
modules=root/'node_modules'
core=modules/'mojulo'
runtime=modules/'@mojulo/world-runtime'
assert (core/'scripts/mcp-stdio.mjs').is_file() and (runtime/'world/light.mjs').is_file()
env={k:os.environ[k] for k in ('PATH','MOJULO_CHROMIUM')}
env.update(HOME=str(out),MOJULO_HOME=str(out/'state'),MOJULO_UI_NO_FETCH='1',
           MOJULO_SEMANTIC_INDEX_DISABLED='1',NEXT_TELEMETRY_DISABLED='1',npm_config_offline='true')
traces={}
def run(label,cmd,payload=None):
    target=out/label
    proc=subprocess.run(['node',*cmd],input=json.dumps(payload) if payload else '',text=True,
        capture_output=True,env=dict(env,NODE_V8_COVERAGE=str(target)),cwd=out,timeout=240)
    (out/(label+'.log')).write_text(proc.stdout+'\n'+proc.stderr)
    assert proc.returncode==0,(label,proc.stderr[-450:],proc.stdout[:200])
    used={}
    for file in target.glob('coverage-*.json'):
        for script in json.loads(file.read_text())['result']:
            p=Path(unquote(urlparse(script['url']).path))
            if p.is_relative_to(runtime): key=str(p.relative_to(runtime))
            elif p.is_relative_to(core): key='control/'+str(p.relative_to(core))
            else: continue
            for f in script['functions']:
                if f['functionName'] and f['ranges'][0]['count']>0:
                    used.setdefault(key,set()).add(f['functionName'])
    assert used,label
    traces[label]={k:sorted(v) for k,v in sorted(used.items())}
    print(label,len(used),'modules with named calls',flush=True)
    return json.JSONDecoder().raw_decode(proc.stdout.lstrip())[0]

def cli(label,name,request):
    return run(label,[core/'scripts/mcp-stdio.mjs','call',name,'--json',json.dumps(request)])
def worker(label,op,**args):
    result=run(label,[core/'lib/prime-world/agent.mjs',out/'named'],dict(op=op,ref='crossing',**args))
    assert 'error' not in result,result
    return result
lamp=json.loads((here.parents[1]/'1228f/craft/verification.json').read_text())['lamp']['inputs'][0]
ref=cli('create','create_sketch',lamp)['ref']
page=cli('export','export_model',dict(ref=ref,format='html',observe=True))
html=Path(page['path']).read_bytes()
assert page['observation']['captured'] and hashlib.sha256(html).hexdigest()==page['observation']['sha256']
assert len(set(json.JSONDecoder().raw_decode(html.decode().split('"lights":[',1)[1])[0]['key']))==1
definition=run('seed',['--input-type=module','-e',f"import {{harbourWorld}} from '{runtime.as_uri()}/index.mjs';console.log(JSON.stringify(harbourWorld()))"])
definition['presentation']=dict(crossing=dict(at='Quay',span=11.875,shift=0,until='signals'))
start=worker('start','create',definition=definition)
end=worker('learn','act',tick=start['tick'],revision=start['revision'],action=dict(op='learn',skill='signals',**{'from':'Ren'}))
reopen=worker('reopen','inspect')
assert end['state']==reopen['state'] and end['tick']==start['tick']+1
assert start['state']['context']['crossing']['mute']!=end['state']['context']['crossing']['mute']
draw=run('draw',[here/'draw.mjs',runtime,out])
(out/'traces.json').write_text(json.dumps(traces,indent=1)+'\n')
print(draw)
