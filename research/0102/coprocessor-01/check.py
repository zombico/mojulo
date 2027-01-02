"""Replay public guidance on packed MCP and a pair of independent CLI processes."""
from itertools import count
import json
import os
from pathlib import Path
import subprocess
import tempfile

entry = Path(__file__).resolve().parents[3] / 'control/scripts/mcp-stdio.mjs'
cmd = ['node', str(entry)]
cases = {
    'painting': {'intent': 'move my saved painting layer'},
    'journey': {'intent': 'continue my saved adventure in winter'},
    'model': {'intent': 'compare saved queue capacity'},
    'flight': {'topic': 'flight.gates'},
    'world': {'tool': 'prime_world', 'field': 'op'},
    'decision': {'tool': 'design_game', 'field': 'rehearse.decision'},
}


def size(value):
    return len(json.dumps(value, separators=(',', ':'), ensure_ascii=False).encode())


def check(call):
    print('case,ordinary_pair_bytes,carried_pair_bytes,saved_bytes')
    for name, query in cases.items():
        plain = call(query)
        assert call(query) == plain
        first = dict(query, carry=True)
        full = call(first)
        ticket = full.pop('ticket')
        assert plain == full
        if 'intent' in query:
            assert plain['relation'] == name
        else:
            assert query.items() <= plain.items()
        second = dict(query, since=ticket)
        reply = call(second)
        assert reply['unchanged'] == 'guidance only' and reply['ticket'] == ticket
        assert reply['tool'] == full['tool'] and reply['field'] == full['field']
        ordinary = 2 * (size(query) + size(plain))
        carried = size(first) + size(dict(full, ticket=ticket)) + size(second) + size(reply)
        print(f'{name},{ordinary},{carried},{ordinary-carried}')
        assert carried < ordinary
    return ticket


with tempfile.TemporaryDirectory() as home:
    env = {k:v for k,v in os.environ.items() if not k.startswith('MOJULO_')}
    env.update(HOME=home, MOJULO_HOME=home, SQLITE_PATH=home+'/check.db',
               MOJULO_KEPT='off', MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_PACKS='creative')
    opts = dict(cwd=home, env=env, text=True)
    with subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, **opts) as proc:
        def send(method, params, seq=None):
            msg = dict(jsonrpc='2.0', method=method, params=params)
            if seq is not None:
                msg['id'] = seq
            print(json.dumps(msg), file=proc.stdin, flush=True)
            if seq is not None:
                frame = json.loads(proc.stdout.readline())
                assert frame.get('id') == seq and 'result' in frame, frame
                return frame['result']

        ids = count(2)

        def call(query):
            result = send('tools/call', dict(name='forward_context', arguments=dict(dependencies=query)), next(ids))
            assert not result.get('isError'), result
            return json.loads(result['content'][0]['text'])

        try:
            send('initialize', dict(protocolVersion='2025-03-26', capabilities={},
                 clientInfo=dict(name='pcb-check', version='1')), 1)
            send('notifications/initialized', {})
            last = check(call)
            other = call(dict(cases['painting'], since=last))
            assert other['relation'] == 'painting' and 'unchanged' not in other
            assert 'ticket' not in call(dict(intent='compare saved queue capacity and move my saved painting layer', carry=True))
            for tool, paths in [('design_game', ['work','journey','rehearse.decision','rehearse.painting']),
                                ('run_experiment_sweep', ['work','play.flight','inherit']), ('prime_world', ['op'])]:
                for path in paths:
                    note = call(dict(tool=tool, field=path))
                    assert note.get('keep') and note.get('check') and note.get('inherit'), (tool,path,note)
        finally:
            proc.stdin.close()

    def cli(query):
        args = json.dumps(dict(dependencies=query))
        return json.loads(subprocess.check_output(cmd+['call','forward_context','--json',args], timeout=120, **opts))

    first = cli(dict(cases['painting'], carry=True))
    assert first['ticket'] == other['ticket']
    assert cli(dict(cases['painting'], since=first['ticket']))['unchanged'] == 'guidance only'
