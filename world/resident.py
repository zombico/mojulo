"""Trusted bridge. No supervisor credential is ever loaded."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / '../docs/4.0/world-engine'))
import runtime
import stand

req = json.load(sys.stdin)
if req['op'] == 'pilot':
    program = stand.load(stand.wire(req['program']))
    distances = req['distances']
    here = req['here']
    choices = req['choices']
    adapter = dict(name='Violet', rev=req['revision'], tick=req['tick'], state=here,
                   assess=distances.__getitem__, rank=lambda d: -d,
                   propose=lambda _: (min(choices, key=distances.get), len(choices)))
    (_, run), _ = stand.host(adapter)[0](req['who'], stand.ISA, 4)
    result = run(program, 'pilot')
    stand.require(result['better'], 'No progress')
    print(stand.wire(dict(to=result['candidate'], program=program)))
else:
    db = runtime.connect('bellwater.db')
    try:
        s = runtime.read(db)
        if req['op'] == 'review':
            runtime.execute(db, 'review', ['private'], session=s['session'])
            s = runtime.read(db)
        view = runtime.public(s)
        out = dict(local={key:view[key] for key in ('screen','reviews','pending')},
                   who=s['instance'])
        if req['op'] == 'review' and view['reviews']:
            program = stand.seed()
            stand.install(program, 'pilot', s['program']['abilities']['review'])
            out['trained'] = program
        print(stand.wire(out))
    finally:
        db.close()
