"""Local six-call session. Odd visits use CLI, even visits use a fresh packed stdio connection per call."""
import base64
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import select
import shutil
import subprocess
import sys
import time

root = Path(__file__).resolve().parent
slot = int(sys.argv[1])
assert 1 <= slot <= 50
work = root / 'homes' / str(slot)
log = root / 'logs' / str(slot)
work.mkdir(exist_ok=True, parents=True)
log.mkdir(exist_ok=True, parents=True)
bins = root/'studio/node_modules/.bin'
env = dict(NODE_COMPILE_CACHE=str(root/'compile-cache'),HOME=str(work), MOJULO_HOME=str(work/'state'), TMPDIR=str(work),
           PATH=str(bins)+os.pathsep+os.environ['PATH'], MOJULO_UI_NO_FETCH='1',
           MOJULO_CHROMIUM=os.getenv('MOJULO_CHROMIUM', '/tmp/chromium'),
           MOJULO_SEMANTIC_INDEX_DISABLED='1', NEXT_TELEMETRY_DISABLED='1', npm_config_offline='true')

def cli(args):
    argv = args.copy()
    if '--json' in args:
        i = args.index('--json')+1
        if i < len(args) and args[i].lstrip().startswith('{'):
            path = log/'args.json'
            path.write_text(args[i])
            argv[i] = '@'+str(path)
    p = subprocess.run([bins/argv[0], *argv[1:]], cwd=work, env=env,
                       capture_output=True, stdin=subprocess.DEVNULL, timeout=150)
    text = (p.stdout+p.stderr).decode('utf8','replace')
    img = re.search(r'\[image\]\s+(\S+\.png)', text)
    return p.returncode, text, local(img[1]).read_bytes() if img else None

def local(path):
    file = Path(path).resolve()
    assert file.is_relative_to(work)
    return file

def mcp(args):
    deadline=time.monotonic()+150
    with (log/'stderr').open('a') as err:
        p = subprocess.Popen([bins/'mojulo'], cwd=work, env=dict(env, MOJULO_TOOL_PACKS='on'),
                             stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=err)
        def send(method, params, num=None):
            req = dict(jsonrpc='2.0', method=method, params=params)
            if num:
                req['id'] = num
            p.stdin.write((json.dumps(req)+'\n').encode())
            p.stdin.flush()
            while num:
                if not select.select([p.stdout], [], [], max(0,deadline-time.monotonic()))[0]:
                    raise subprocess.TimeoutExpired(method,150)
                line = p.stdout.readline()
                if not line:
                    raise EOFError('MCP closed before replying')
                msg = json.loads(line)
                if msg.get('id') == num:
                    return msg
        try:
            hello = send('initialize',dict(protocolVersion='2025-03-26', capabilities={},
                         clientInfo=dict(name='local-study', version='1')), 1)
            send('notifications/initialized', {})
            if not args:
                tools = send('tools/list', {}, 2)['result']['tools']
                (log/'tools.json').write_text(json.dumps(tools))
                return 0, hello['result']['instructions']+'\n'+' '.join(t['name'] for t in tools), None
            msg = send('tools/call',dict(name=args[1],arguments=json.loads(args[2])),3)
            if 'error' in msg:
                return 1, json.dumps(msg['error']), None
            res = msg['result']
            parts = res['content']
            text = '\n'.join(c['text'] for c in parts if c['type']=='text')
            img = next((base64.b64decode(c['data']) for c in parts if c['type']=='image'),None)
            return int(bool(res.get('isError'))), text, img
        finally:
            p.terminate()
            p.wait(timeout=10)

with (log/'runner.lock').open('a') as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    if (log/'closed').exists():
        sys.exit('Closed')
    args = sys.argv[2:]
    intro = log/'intro'
    if not args:
        if not intro.exists():
            code, text, _ = cli(['mojulo','orient']) if slot%2 else mcp([])
            assert not code
            intro.write_text(text)
        print(intro.read_text()[:12000])
        sys.exit()
    record = log/'calls.json'
    calls = json.loads(record.read_text()) if record.exists() else []
    if not intro.exists() or len(calls) >= 6:
        sys.exit('Check orientation or budget')
    calls.append(dict(argv=args, exit=None))
    record.write_text(json.dumps(calls, indent=2))
    i = len(calls)
    target=log/f"v8-{i}"
    env['NODE_V8_COVERAGE']=str(target)
    start=time.monotonic()
    try:
        if slot%2:
            assert args[0] in ('mojulo','mojulo-world')
            code, raw, png = cli(args)
        else:
            assert args[0]=='call' and len(args)==3
            code, raw, png = mcp(args)
    except (EOFError, json.JSONDecodeError, AssertionError,IndexError,ValueError) as err:
        code, raw, png = 1, str(err), None
    except subprocess.TimeoutExpired:
        code, raw, png = 124, 'Time limit', None
    calls[-1].update(exit=code,seconds=round(time.monotonic()-start,3),chars=len(raw[:12000]))
    (log/f'reply-{i}').write_text(raw)
    print(raw[:12000])
    if png:
        frame = log/f'frame-{i}.png'
        frame.write_bytes(png)
        calls[-1]['png'] = hashlib.sha256(png).hexdigest()
        print('[image]',frame)
    try:
        from coverage04 import summarize
        summarize(target,log/f"trace-{i}.json")
    except Exception as exc:
        (log/"trace-error").write_text(str(exc))
    match = re.search(r'"path":\s*"([^"]+\.html)"',raw)
    if match and Path(match[1]).is_absolute() and Path(match[1]).is_file() and Path(match[1]).resolve().is_relative_to(work):
        html = local(match[1])
        shutil.copyfile(html,log/f'page-{i}.html')
        recipe = html.with_name('recipe.json')
        if recipe.exists():
            shutil.copyfile(recipe,log/f'recipe-{i}.json')
    record.write_text(json.dumps(calls, indent=2))
    print('Exit',code,'·',6-i,'calls remain')
