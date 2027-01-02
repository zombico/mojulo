"""Exercise the installed Prime entry from a foreign directory and disposable homes."""
import json, os, re, shlex, sqlite3, subprocess, sys, tempfile
from pathlib import Path

entry = Path(sys.argv[1]).resolve()
version = json.loads((entry.parents[1]/'package.json').read_text())['version']
base = {k:v for k,v in os.environ.items() if not k.startswith('MOJULO_') and k != 'SQLITE_PATH'}
briefs = [
    ('a case for my Raspberry Pi', 'mint_solid'),
    ('a lake in the hills at sunset', 'create_sketch'),
    ('make me a kart racer', 'design_game'),
    ('design a house', 'mint_building'),
    ('3d print a phone stand', 'mint_solid'),
    ('Make it winter. Keep what I have already accomplished.', 'checkpoint'),
    ('Make me a game', 'design_game'),
    ('Do not make a kart racer', 'clarify'),
    ('a phone stand and a house', 'clarify'),
]

def visit(port, template, root):
    db = root/'home.db'
    env = dict(base, HOME=str(root), MOJULO_HOME=str(root), SQLITE_PATH=str(db),
               MOJULO_KEPT='off', MOJULO_SEMANTIC_INDEX_DISABLED='1',
               MOJULO_UI_NO_FETCH='1', MOJULO_PACKS='creative')
    legacy = [('routing', 'old-'+str(i)) for i in range(22)]
    with sqlite3.connect(db) as con:
        con.execute('CREATE TABLE meta_embeddings(source_kind,source_ref)')
        con.executemany('INSERT INTO meta_embeddings VALUES (?,?)', legacy)
    cmd = ['node', str(entry)]
    run = dict(cwd=root,env=env,text=True)
    sizes = []
    if port == 'CLI':
        intro = subprocess.check_output(cmd+['orient'], **run, timeout=90)
        assert version in intro and 'npx -y mojulo' not in intro and 'ready (package)' in intro
        printed = shlex.split(re.search(r'For saved play use `([^`]+)`',intro)[1])
        cmd = printed[:2]
        assert Path(cmd[1]).resolve()==entry
        def call(args):
            argv = cmd+['call','prime_world','--json',json.dumps(args)]
            if not sizes:
                assert json.loads(printed[-1])==args
                argv = printed
            r = subprocess.run(argv, **run, capture_output=True, timeout=90)
            text = r.stdout if not r.returncode else r.stderr+r.stdout
            assert text, r.returncode
            sizes.append(len(text.encode()))
            if r.returncode:
                assert 'Stale tick' in text, text[:300]
                return 'stale'
            return json.loads(text)
    else:
        p = subprocess.Popen(cmd, **run, stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        def rpc(method,params,id=None):
            msg = dict(jsonrpc='2.0',method=method,params=params)
            if id is not None: msg['id']=id
            print(json.dumps(msg),file=p.stdin,flush=True)
            if id is None: return
            frame = json.loads(p.stdout.readline())
            assert frame.get('id')==id and 'result' in frame, str(frame)[:300]
            return frame['result']
        init = rpc('initialize',dict(protocolVersion='2025-03-26',capabilities={},
                   clientInfo=dict(name='prime-check',version='1')),1)
        assert init['serverInfo']['version']==version and 'compact:true' in init['instructions']
        rpc('notifications/initialized',{})
        def call(args):
            r=rpc('tools/call',dict(name='pack_game',arguments=dict(tool='prime_world',args=args)),2+len(sizes))
            text=r['content'][0]['text']
            sizes.append(len(text.encode()))
            if r.get('isError'):
                assert 'Stale tick' in text,text[:300]
                return 'stale'
            return json.loads(text)
    try:
        status = call(dict(op='list',compact=True))
        assert status['runtime']['available'] and status['runtime']['version']==version and not status['refs']
        ref = 'one'
        made = call(dict(op='create',ref=ref,template=template,compact=True))
        read = call(dict(op='inspect',ref=ref,compact=True))
        assert made==read and read['state']['gas']==24
        action = dict(op='wait') if template=='tandem' else dict(op='learn',skill='signal',**{'from':'Ren'})
        write = dict(op='act',ref=ref,tick=read['tick'],revision=read['revision'],action=action,compact=True)
        acted = call(write)
        assert acted['tick']==1 and acted['state']['gas']==23
        assert call(write)=='stale'
        full = call(acted['full'])
        assert 'definition' in full and full['revision']==acted['revision'] and full['tick']==1
        assert full['state']['gas']==23 and full['state']['at']==acted['state']['at']
        if template=='pass': assert 'signal' in full['state']['context']['skills']
        assert max(sizes[:4])<4096
        print(port,template,sizes,flush=True)
        if port=='MCP':
            for i,(brief,expected) in enumerate(briefs,10):
                r = rpc('tools/call',dict(name='forward_context',arguments=dict(intent=brief)),i)
                text = r['content'][0]['text']
                assert expected in text and not r.get('isError'), (brief,text[:200])
            print('Separate routing probes',len(briefs),flush=True)
    finally:
        if port=='MCP':
            p.stdin.close()
            p.wait(timeout=30)
    with sqlite3.connect(db) as con:
        assert list(con.execute('SELECT * FROM meta_embeddings ORDER BY rowid'))==legacy
        assert con.execute("SELECT 1 FROM sqlite_master WHERE name='prime0102_embeddings'").fetchone()
    print('Legacy rows preserved',len(legacy),flush=True)

for port,template in [('MCP','pass'),('CLI','tandem')]:
    with tempfile.TemporaryDirectory() as name:
        visit(port,template,Path(name))
