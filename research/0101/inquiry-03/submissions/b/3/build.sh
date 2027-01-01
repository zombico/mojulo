#!/bin/bash
set -eu
cd "$(dirname "$0")"
python3 - <<'PY'
import csv,json,subprocess,re,pathlib
def read(name):
 for d in csv.DictReader(open('reports/'+name+'.csv')):
  yield {k:int(v) if v.isdigit() else v for k,v in d.items()}
D={d['month']:d for d in read('accounts')}
for f in ['payroll','service','dispatch','sales']:
 for d in read(f):
  a=D[d['month']]
  if f=='sales':a[d['order_type']]=d
  else:
   for k,v in d.items():assert a.setdefault(k,v)==v
notes=open('reports/close.txt').read()
def num(p):
 s=re.search(p,notes)[1].replace(',','')
 return {'eight':8,'six':6}.get(s) or int(s)
S=num('standards are (\\w+)')
B=num('and (\\w+) minutes per bundle')
R=num('Excess hours cost .(\\d+)')
F=num('station would cost .([0-9,]+)')
M=num('remove (\\w+) minutes')
H=num('buy (\\d+) additional')
G=H*num('at .(\\d+) per hour')
A=[D[k] for k in sorted(D)]
for a in A:
 s,b=a['Single'],a['Bundle']
 for k in ['gross_sales','product_cost','shipped']:assert s[k]+b[k]==a['orders_shipped' if k=='shipped' else k]
 assert a['credits_issued']==a['customer_credits']==sum(a[k] for k in ['hardware_credits','late_dispatch_credits','other_credits'])
 assert a['contribution']==a['gross_sales']-sum(a[k] for k in ['customer_credits','product_cost','outbound_freight','overtime'])
 assert a['overtime']==a['overtime_cost']==R*a['overtime_hours']
 assert a['handling_hours']*60==s['shipped']*S+b['shipped']*B
 assert a['overtime_hours']==max(0,a['handling_hours']-a['regular_capacity_hours'])
original=[F,M,H,G]
terms={}
for d in read('terms'):
 k=d['month']
 assert k not in terms
 terms[k]=[float(d[field]) for field in ('station_monthly_fee','station_minutes_saved_per_bundle','coverage_hours','coverage_monthly_fee')]
 assert min(terms[k])>=0 and terms[k][1]<=B
F,M,H,G=terms.get(a['month'],original)
result=dict(month=a['month'],contribution=a['contribution'],change=a['contribution']-A[-2]['contribution'])
init=dict(hours=a['handling_hours'],cap=a['regular_capacity_hours'],rate=R,base=a['overtime'],saved=b['shipped']*M/60,extra=H)
rules={}
for k,t,h,f in [('station','saved',0,F),('coverage',0,'extra',G),('both','saved','extra',F+G)]:
 init[k]=0
 rules[k]=['-',['-','base',['*','rate',['max',0,['-',['-','hours',t],['+','cap',h]]]]],f]
 result[k]=round(init['base']-R*max(0,init['hours']-init['cap']-(init['saved'] if t else 0)-(H if h else 0))-f)
if pathlib.Path('mojulo').exists():
 of,om,oh,og=original
 orig={}
 for k,t,h,f in [('oldStation',om,0,of),('oldCoverage',0,oh,og),('oldBoth',om,oh,of+og)]:
  init[k]=0
  rules[k]=['-',['-','base',['*','rate',['max',0,['-',['-','hours',b['shipped']*t/60],['+','cap',h]]]]],f]
  orig[k]=round(init['base']-R*max(0,init['hours']-init['cap']-b['shipped']*t/60-h)-f)
 run=subprocess.check_output(['./mojulo','call','run_experiment_sweep','--json',json.dumps(dict(model=dict(initial=init,next=rules,steps=1)))])
 state=json.loads(run)['trace'][-1]['state']
 for k in orig: assert round(state[k])==orig[k]
 print('Original',orig)
 for k in rules.keys()-orig.keys():
  assert round(state[k])==result[k]
  result[k]=round(state[k])
print(result)
open('result.json','w').write(json.dumps(result))
open('index.html','w').write(open('template').read().replace('DATASET',json.dumps([A,S,B,R,original,terms,notes])))
PY
