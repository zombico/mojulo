"""One fresh package process per visit operation. Serialize browser and registry work."""
import json,time,sys,os,subprocess,fcntl,signal,select
from pathlib import Path
root=Path(__file__).resolve().parent
cfg=json.loads((root/'config.json').read_text())
slot=sys.argv[1]
arm,port=cfg['arms'][slot]
home=root/slot
args=sys.argv[2:]
if not args:
    print((root/'brief.txt').read_text())
    print('Your handoff from the previous artist is',home/'decision.json','and',home/'review.html')
    print('You may read those and returned files freely and inspect returned images. Use only this wrapper for studio operations, up to six including help and errors. Keep the work local. No external tools, publishing, or editing the supplied files.')
    print('Append to this same visit command:',"mojulo call TOOL --json 'JSON_OBJECT' or mojulo help TOOL" if port=='CLI' else "call TOOL_NAME 'JSON_OBJECT' using packed MCP. Example: call pack_game '{\"tool\":\"get_game_vocab\",\"args\":{\"id\":\"gameworld-guide\"}}'.")
    print((root/(port+'.txt')).read_text())
    sys.exit()
kit=Path(cfg[arm])
env=dict(os.environ)
for k in list(env):
    if k.startswith('MOJULO_'): del env[k]
env.update(HOME=str(home),MOJULO_HOME=str(home),TMPDIR=str(home),MOJULO_DATA_DIR=str(home),SQLITE_PATH=str(home/'game.sqlite'),
           MOJULO_OUTCOMES_DIR=str(home/'art'),MOJULO_TOOL_PACKS='on', MOJULO_PACKS='creative',MOJULO_KEPT='off',
           MOJULO_SEMANTIC_INDEX_DISABLED='1',MOJULO_UI_NO_FETCH='1',MOJULO_CHROMIUM=cfg['browser'],
           NODE_DISABLE_COMPILE_CACHE='1',npm_config_offline='true')
node=['node','--max-old-space-size=430','--max-semi-space-size=3']
entry=node+[str(kit/'scripts/mcp-stdio.mjs')]
def run(command,stdin='',limit=150):
    with (home/f'err{n}').open('a') as log:
        p=subprocess.Popen(command,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=log,text=True,env=env,cwd=home,start_new_session=True)
        try: out=p.communicate(stdin,timeout=limit)[0]
        except subprocess.TimeoutExpired:
            os.killpg(p.pid,signal.SIGKILL)
            p.wait()
            return 124,'Timeout'
    return p.returncode,out.strip()
def mcp_run(msgs):
    # Keep stdin open until the server has returned the request id.
    with (home/f'err{n}').open('a') as log:
        p=subprocess.Popen(entry,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=log,env=env,cwd=home,start_new_session=True,bufsize=0)
        try:
            for frame in msgs:
                p.stdin.write((json.dumps(dict(jsonrpc='2.0',**frame))+'\n').encode())
                if 'id' not in frame:continue
                while True:
                    if not select.select([p.stdout],[],[],max(0,150-(time.monotonic()-t)))[0]:
                        os.killpg(p.pid,signal.SIGKILL)
                        return 124,''
                    line=p.stdout.readline()
                    if not line:return p.wait() or 1,''
                    if json.loads(line).get('id')==frame['id']:break
            return 0,line.decode()
        finally:
            p.terminate()
            p.wait()
with (root/'serial.lock').open('a') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    ledger=home/'log.json'
    calls=json.loads(ledger.read_text()) if ledger.exists() else []
    if len(calls)>=6: sys.exit('All six operations spent.')
    n=len(calls)+1
    record={'n':n,'argv':args}
    calls.append(record)
    ledger.write_text(json.dumps(calls,indent=2))
    t=time.monotonic()
    request=None
    try:
        if port=='CLI':
            assert args[0]=='mojulo' and (args[1] in ['help','tools','call','packs'] or args[1].startswith('pack_'))
            if args[1:3]==['call','design_game'] and args[3:4]==['--json']:request=json.loads(args[4])
            code,text=run(entry+args[1:])
        else:
            assert args[0]=='call' and len(args)==3
            a=json.loads(args[2])
            if args[1]=='pack_game' and a.get('tool')=='design_game':request=a.get('args')
            if args[1]=='design_game':request=a
            msgs=[dict(id=1,method='initialize',params=dict(protocolVersion='2025-03-26',capabilities={},clientInfo=dict(name='visit',version='1'))),
                  dict(method='notifications/initialized',params={}),dict(id=2,method='tools/call',params=dict(name=args[1],arguments=a))]
            code,out=mcp_run(msgs)
            msg=next((json.loads(line) for line in out.splitlines() if line.startswith('{') and json.loads(line).get('id')==2),None)
            if msg and 'result' in msg:
                text='\n'.join(c['text'] for c in msg['result']['content'] if c['type']=='text')
                code=int(bool(msg['result'].get('isError')))
            elif msg:code,text=1,json.dumps(msg)
            else:code,text=code or 1,'Studio closed without a reply.'
        record['initial']=code
        errors=(home/f'err{n}').read_text()
        if code and isinstance(request,dict) and request.get('rehearse',{}).get('study') in ['painting','decision','matter'] and (code<0 or 'Page crashed!' in errors+text or 'detached Frame' in errors+text) and time.monotonic()-t<105:
            record['recovery']='rehearse'
            code,text=run(node+[str(root/'retry.mjs'),str(kit)],json.dumps(request),150-(time.monotonic()-t))
        if code and not text:text='Process failed without a reply.'
    except Exception as ex:code,text=1,str(ex) or 'Invalid adapter syntax'
    text=text[:12000]
    (home/f'reply{n}.txt').write_text(text)
    record.update(exit=code,seconds=round(time.monotonic()-t,2),characters=len(text))
    ledger.write_text(json.dumps(calls,indent=2))
    print('Operation',n,'of 6. Exit',code)
    print(text)
