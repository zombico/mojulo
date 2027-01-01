#!/bin/bash
set -eu
cd "$(dirname "$0")"
python3 - <<'PY'
import csv,json,re
def read(f):
 return [{k:(int(v) if v.isdigit() else float(v) if re.fullmatch(r'[0-9]+[.][0-9]+',v) else v) for k,v in r.items()} for r in csv.DictReader(open('reports/'+f+'.csv'))]
note=open('reports/close.txt').read()
def num(s):
 v=re.search(s,note.replace(',',''))[1]
 return int(v) if v.isdigit() else 'zero one two three four five six seven eight nine ten'.split().index(v)
t,u,o,f,s,h,w=[num(x) for x in [r'([a-z0-9]+) minutes per single',r'([a-z0-9]+) minutes per bundle',r'Excess hours cost .(\d+)',r'station would cost .(\d+)',r'remove (\w+) minutes',r'buy (\d+) additional',r'at .(\d+) per hour']]
original=[s,f,h,w*h]
quotes={v['month']:[v[key] for key in ['station_minutes_saved_per_bundle','station_monthly_fee','coverage_hours','coverage_monthly_fee']] for v in read('terms')}
data=[]
for a in sorted(read('accounts'),key=lambda r:r['month']):
 m=a['month']
 def row(file,typ=None):
  return next(r for r in read(file) if r['month']==m and r.get('order_type')==typ)
 d,p,c,x,y=row('dispatch'),row('payroll'),row('service'),row('sales','Single'),row('sales','Bundle')
 n,b,r=x['shipped'],y['shipped'],p['regular_capacity_hours']
 N=n+b
 g,l,k,v,z,M=[a[i] for i in list(a)[1:]]
 assert [N,g,k,v,l,z,M]==[d['orders_shipped'],x['gross_sales']+y['gross_sales'],x['product_cost']+y['product_cost'],d['outbound_freight'],c['credits_issued'],p['overtime_cost'],g-l-k-v-z]
 assert l==sum(list(c.values())[1:-1])
 H=(n*t+b*u)/60
 assert H==d['handling_hours'] and max(0,H-r)==p['overtime_hours']==z/o
 quote=quotes.get(m,original)
 data.append(dict(quote=quote,m=m,N=N,b=b,n=n,r=r,g=g,l=l,k=k,v=v,z=z,M=M,H=H,D=d['dispatched_late'],a=c['hardware_credits'],j=c['late_dispatch_credits'],q=c['other_credits'],G=x['gross_sales'],K=x['product_cost']))
s,f,h,fee=quote
def gain(i,j):
 return round(z-o*max(0,H-i*b*s/60-r-h*j)-i*f-j*fee)
json.dump(dict(month=m,contribution=M,change=M-data[-2]['M'],station=gain(1,0),coverage=gain(0,1),both=gain(1,1)),open('result.json','w'))
open('index.html','w').write(open('view').read().replace('DATASET',json.dumps([data,t,u,o,original])).replace('NOTES',note))
PY
