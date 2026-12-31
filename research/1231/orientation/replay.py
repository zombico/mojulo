"""Scripted reading test. Use a new run directory with visit.py and kit/studio installed."""
import json, re, subprocess, sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
first = int(sys.argv[2]) if len(sys.argv) > 2 else 1
assert first % 2 and 1 <= first <= 27
for offset, path in enumerate(['scene','scene','world','world']):
    slot = first + offset
    log = root / 'logs' / str(slot)
    assert not log.exists(), 'Use four new visit slots'
    def run(*args):
        result = subprocess.run([sys.executable, root/'visit.py', str(slot), *args], cwd=root,
                                capture_output=True, text=True, timeout=180)
        assert not result.returncode, result.stderr[-800:]
        return result.stdout
    intro = run()
    assert 'simulation computing' in intro and 'forward_context' in intro
    def call(name, data, pack=None):
        if slot % 2:
            args = ['mojulo','call',name,'--json',json.dumps(data)]
        else:
            body = {'tool':name,'args':data} if pack else data
            args = ['call',pack or name,json.dumps(body)]
        text = run(*args)
        print(slot,name,data.get('op',''),text[-45:].strip(), flush=True)
        assert json.loads((log/'calls.json').read_text())[-1]['exit'] == 0, text[:700]
        return text
    pcb = call('forward_context', {'path':'pcb'})
    assert path+' · ' in pcb and 'unavailable here' not in pcb.split(path+' · ',1)[1].splitlines()[0]
    guide = call('forward_context', {'path':path})
    ports = dict(re.findall(r'^(\w+) · (pack_\w+)', guide, re.M))
    def execute(name, data):
        return json.JSONDecoder().raw_decode(call(name,data,ports[name]).lstrip())[0]
    if path == 'scene':
        steps = re.findall(r'^(\w+)\((\{.*\})\)$',guide,re.M)
        assert [x[0] for x in steps] == ['create_sketch','export_model','update_sketch','export_model']
        ref = None
        for name, request in steps:
            result = execute(name,json.loads(request.replace('"REF"',json.dumps(ref))))
            if ref is None: ref = result['ref']
            assert result.get('ref',ref) == ref
            if name == 'export_model': assert result['observation']['captured']
        original, edited = [json.loads((log/f'recipe-{n}.json').read_text()) for n in (4,6)]
        assert original['blocks'][1]['paint'] == '#995522'
        original['blocks'][1]['paint'] = '#225599'
        assert original == edited
        assert (log/'frame-4.png').read_bytes() != (log/'frame-6.png').read_bytes()
        if slot % 2 == 0:
            for n in (4,6):
                frame = f'frame-{n}.png'
                assert (log/frame).read_bytes() == (log.parent/str(first)/frame).read_bytes()
    else:
        steps = [json.loads(x) for x in re.findall(r'prime_world\((\{[^\n]*?\})\)',guide)]
        assert [x['op'] for x in steps] == ['list','create','inspect','act']
        listing = execute('prime_world',steps[0])
        assert listing['runtime']['available'] and not listing['refs']
        execute('prime_world',steps[1])
        before = execute('prime_world',steps[2])
        request = dict(steps[3],tick=before['tick'],revision=before['revision'])
        after = execute('prime_world',request)
        assert after['tick'] == before['tick']+1
        assert 'signals' not in before['state']['context']['skills']
        assert 'signals' in after['state']['context']['skills']
        assert before['state']['context']['requirements']['Tower:enter'] == 'signals'
        assert after['state']['context']['requirements']['Tower:enter'] is None
    print('PASS',path,'CLI' if slot%2 else 'packed MCP',flush=True)
