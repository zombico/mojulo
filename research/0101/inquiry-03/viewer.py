"""Collect the clean builds into one offline comparison. Documents stay separate."""
from pathlib import Path
import json, sys
from meter import measure

root=Path(__file__).resolve().parent
out=Path(sys.argv[1])
records={}
for arm in 'ab':
    for t in (1,2,3):
        for month in (t+5,t+6):
            name=f'{arm}{t}-{month}-normal'
            result=json.loads((out/(name+'.json')).read_text())
            html=out/(name+'.html')
            result['document']=html.read_text() if result['page'] else """
                <style>body{margin:8%;font:16px/1.5 system-ui;color:#20243a} b{color:#945516}pre{white-space:pre-wrap;background:#f4f2ec;padding:18px;font-size:13px}</style>
                <b>REPLAY STOPPED</b><h2>No July page was produced.</h2>
                <p>After overwriting its build script, this agent preserved June as a snapshot and added a checksum guard. It correctly noticed the changed inputs and stopped.</p>
                <pre>"""+(out/(name+'.log')).read_text()+"""</pre>
                <p>Choose 02 · July above to see the agent’s recovery.</p>"""
            records[f'{arm}{t}{month}']=result
data=json.dumps(dict(gas=measure(),runs=records),ensure_ascii=False).replace('<',r'\u003c')
Path(sys.argv[2]).write_text((root/'comparison.html').read_text().replace('/* RECORDS */',data))
