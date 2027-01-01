"""Rebuild each frozen submission from a clean desk. No model calls."""
import csv
import json
import os
from pathlib import Path
from shutil import copytree
import subprocess
import tempfile
from fixtures import ROOT, write_delivery, reference

def edit_csv(path,kind):
    if kind=='reversed':
        file=path/'sales.csv'
        rows=list(csv.reader(file.open()))
        rows[1:]=reversed(rows[1:])
    elif kind=='conflict':
        file=path/'payroll.csv'
        rows=list(csv.reader(file.open()))
        rows[-1][-1]=str(int(rows[-1][-1])+420)
    else:
        return
    with file.open('w',newline='') as f:
        csv.writer(f,lineterminator='\n').writerows(rows)

def run(arm,turn,month,out,kind='normal',enable_cli=True):
    key=f'{arm}{turn}-{month}-{kind}'
    with tempfile.TemporaryDirectory() as tmp:
        desk=Path(tmp)/'desk'
        copytree(ROOT/'submissions'/arm/str(turn),desk)
        path=desk/'reports'
        write_delivery(month,path)
        expected=reference(path)
        edit_csv(path,kind)
        if arm=='b' and enable_cli:
            wrapper=desk/'mojulo'
            wrapper.write_text('#!/bin/sh\nexec node "$TRIAL_CLI" "$@"\n')
            wrapper.chmod(0o700)
        env=dict(os.environ,TRIAL_CLI=str(ROOT.parents[2]/'control/scripts/mcp-stdio.mjs'),
                 MOJULO_HOME=tmp+'/home',SQLITE_PATH=':memory:',MOJULO_TOOL_PACKS='on',
                 MOJULO_SEMANTIC_INDEX_DISABLED='1',PYTHONDONTWRITEBYTECODE='1')
        try:
            res=subprocess.run(['bash','build.sh'],env=env,cwd=desk,timeout=120,
                               stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
            code=res.returncode
            (out/(key+'.log')).write_bytes(res.stdout)
        except subprocess.TimeoutExpired:
            code=124
        result=desk/'result.json'
        try:
            actual=json.loads(result.read_text()) if result.is_file() else {}
        except ValueError:
            actual={}
        page=desk/'index.html'
        if page.is_file():
            (out/(key+'.html')).write_bytes(page.read_bytes())
        mismatches=[k for k in expected if not isinstance(actual,dict) or actual.get(k)!=expected[k]]
        return dict(case=key,exit=code,page=page.is_file(),actual=actual,expected=expected,differences=mismatches)

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    parser.add_argument('--turn',type=int,choices=range(1,4))
    parser.add_argument('--arm',choices='ab')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    for t in ([args.turn] if args.turn else [1,2,3]):
        for arm in (args.arm or 'ab'):
            cases=[(t+5,'normal'),(t+6,'normal')]
            if t==3:
                cases.extend([(9,'reversed'),(9,'conflict')])
            for month,kind in cases:
                obs=run(arm,t,month,args.out,kind)
                (args.out/(obs['case']+'.json')).write_text(json.dumps(obs,indent=2)+'\n')
                print(obs['case'],obs['exit'],obs['page'],obs['differences'],flush=True)
