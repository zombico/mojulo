"""Replay one queue brief through the staged CLI and packed stdio MCP, six calls apiece."""
import json
from pathlib import Path
from subprocess import run
import sys

core='Pure concept worlds are first-class. Graphics are optional.'
brief='Simulate a queue without graphics.'
requests=[
    ('forward_context',dict(intent=brief,context='Warehouse operations, in plain terms, briefly')),
    ('forward_context',dict(intent=brief,context='For my class, walk me through it')),
    ('get_register_kit',dict(context='For a player',depth='reason')),
    ('get_register_kit',dict(context='Debugging code',register='mojulo',disclosure='terse',depth='result')),
    ('get_register_kit',dict(context='For a class',register='plain',depth='core')),
    ('get_register_kit',dict(context='An unfamiliar field')),
]

def visit(slot):
    logs=Path('logs')/str(slot)
    def invoke(*args):
        if '--replay' not in sys.argv:
            run([sys.executable,'visit.py',str(slot),*args],check=True,stdout=-3)
    invoke()
    intro=(logs/'intro').read_text()
    assert 'simulation' in intro and 'get_register_kit' in intro
    assert core not in intro and 'Virtual PCB' not in intro
    replies=[]
    for i,(tool,data) in enumerate(requests,1):
        command=['call',tool,json.dumps(data)] if slot==2 else ['mojulo','call',tool,'--json',json.dumps(data)]
        invoke(*command)
        text=(logs/f'reply-{i}').read_text().split('\n[mcp]')[0].strip()
        record=json.loads((logs/'calls.json').read_text())[i-1]
        assert record==dict(argv=command,exit=0),text[:300]
        assert (core in text)==(i==5)
        replies.append(text)
    a,b,c,d,_,f=replies
    assert a.partition('\nReply ·')[0]==b.partition('\nReply ·')[0]
    assert 'run_experiment_sweep' in a
    assert 'workload' in a and 'be brief' in a
    assert 'learner' in b and 'Show the steps' in b
    assert 'player' in c and 'Explain the cause' in c
    assert 'inputs' in d and 'Give the outcome' in d
    assert 'own example' in f and 'Define new terms' in f
    return replies

cli=visit(1)
mcp=visit(2)
assert cli==mcp
print(json.dumps(dict(callsPerTransport=len(cli),sameGuide=True,coreOnlyAtCall=5,
    guidance=[next(s for s in r.splitlines() if s.startswith('Reply ·')) for r in cli]),indent=2,ensure_ascii=False))
