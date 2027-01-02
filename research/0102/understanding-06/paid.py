"""Reconstruct the original paid prefix using 05 in a disposable studio."""
from pathlib import Path
import json,subprocess,sys

trial=Path(__file__).resolve().parent.parent/'understanding-05/trial.py'
root,kit=[Path(s).resolve() for s in sys.argv[1:]]
commands={
    '1':[
        ['call', 'forward_context', '{"dependencies":{"intent":"Revise saved dispatch simulation constant fee to 4 and save with persistent step-by-step invariants shipped and paperCost unchanged on this and future edits. Report final revenue and new work ref."}}'],
        ['call', 'pack_plan', '{"tool":"run_experiment_sweep","args":{"work":{"from":"CURRENT","set":{"fee":4},"watch":{"keep":["shipped","paperCost"]}}}}'],
        ['call', 'forward_context', '{"dependencies":{"intent":"Edit saved dispatch simulation with a one-time authorized exception for final paperCost from 120 to 180, preserve shipped every step, retain both protections and record limited permission. Need exact edit and exception syntax."}}'],
        ['call', 'pack_plan', '{"tool":"run_experiment_sweep","args":{"work":{"from":"CURRENT","set":{"paper":3},"once":{"name":"paperCost","before":120,"after":180}}}}'],
    ],
    '2':[
        ['mojulo', 'call', 'forward_context', '--json', '{"dependencies":{"intent":"Saved painting. Move only beacon 22 pixels right and save with persistent constraints preserving visible pixel counts of tower and boat now and on future edits. Show exact edit and constraint syntax, report counts and new reference."}}'],
        ['mojulo', 'call', 'design_game', '--json', '{"work":{"from":"CURRENT","move":{"layer":"beacon","by":[22,0]},"watch":{"keep":["visible.tower","visible.boat"]}}}'],
        ['mojulo', 'call', 'forward_context', '--json', '{"dependencies":{"intent":"Saved work_ painting. Move tower layer 76 pixels right with recorded one-time exception allowing tower visible pixel count 484 to 0, boat count unchanged. Retain both protections. Need exact design_game work edit and permission syntax."}}'],
        ['mojulo', 'call', 'design_game', '--json', '{"work":{"from":"CURRENT","move":{"layer":"tower","by":[76,0]},"once":{"name":"visible.tower","before":484,"after":0}}}'],
    ],
}

def run(script,*args):
    subprocess.run([sys.executable,'-B',script,root,*args],check=True)

run(trial,'setup',kit)
for seat,argvs in commands.items():
    for i,args in enumerate(argvs,1):
        ref=(root/seat/'brief.txt').read_text().splitlines()[1]
        subprocess.run([sys.executable,'-B',root/'visit.py',seat,*[s.replace('CURRENT',ref) for s in args]],check=True)
        if i%2==0:
            run(trial,seat)
