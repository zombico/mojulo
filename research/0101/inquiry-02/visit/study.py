import csv,json,pathlib,subprocess,sys,concurrent.futures
root=pathlib.Path(__file__).resolve().parent
def read(file):
 with (root.parent/'reports'/f'{file}.csv').open() as f: return [{k:int(v) if v.isdigit() else v for k,v in row.items()} for row in csv.DictReader(f)]
records=[]
for a,d,p,s in zip(*map(read,('accounts','dispatch','payroll','service'))):
 assert a['month']==d['month']==p['month']==s['month']
 single,bundle=[r for r in read('sales') if r['month']==a['month']]
 assert single['order_type']=='Single' and bundle['order_type']=='Bundle'
 assert single['shipped']*70==single['gross_sales'] and bundle['shipped']*115==bundle['gross_sales']
 assert single['shipped']*42==single['product_cost'] and bundle['shipped']*82==bundle['product_cost']
 for k in ('product_cost','gross_sales'): assert a[k]==single[k]+bundle[k]
 assert a['outbound_freight']==d['outbound_freight']==d['orders_shipped']*7
 assert d['orders_shipped']==single['shipped']+bundle['shipped']
 assert d['handling_hours']*60==single['shipped']*8+bundle['shipped']*32
 assert p['regular_capacity_hours']==1300 and max(0,d['handling_hours']-1300)==p['overtime_hours']
 assert p['overtime_hours']*42==p['overtime_cost']==a['overtime']
 assert a['customer_credits']==s['credits_issued']==s['hardware_credits']+s['late_dispatch_credits']+s['other_credits']
 assert a['contribution']==a['gross_sales']-a['customer_credits']-a['product_cost']-a['outbound_freight']-a['overtime']
 records.append(dict(**(a|p|d|s),singles=single['shipped'],bundles=bundle['shipped'],share=bundle['shipped']/d['orders_shipped']))
(root/'data.json').write_text(json.dumps(records,indent=2))
def compare(k,source): return [records[-2][k],records[-1][k],source]
study=dict(metric='contribution',unit='CAD',reported=compare('contribution','accounts.csv contribution'),inputs={
 'orders':compare('orders_shipped','dispatch.csv orders_shipped'),
 'bundleShare':compare('share','sales.csv bundle orders / shipped orders'),
 'lateCredits':compare('late_dispatch_credits','service.csv late_dispatch_credits'),
 'hardwareCredits':compare('hardware_credits','service.csv hardware_credits'),
 'otherCredits':compare('other_credits','service.csv other_credits')
},model=dict(initial=dict(station=0,temp=0,bundles=0,hours=0,overtime=0,contribution=0),next={
 'bundles':['*','orders','bundleShare'],
 'hours':['/',['+',['*','orders',8],['*','bundles',['-',24,['*',6,'station']]]],60],
 'overtime':['max',0,['-',['-','hours',1300],['*','temp',240]]],
 'contribution':['-',['+',['*','orders',21],['*','bundles',5]],['+',['+',['+','lateCredits','hardwareCredits'],'otherCredits'],['+',['*','overtime',42],['+',['*',5400,'station'],['*',7200,'temp']]]]]
},steps=4),actions={'prep':{'station':1},'coverage':{'temp':1},'both':{'station':1,'temp':1}})
def run(view):
 spec={'inquiry':dict(study=study,view=view.split('_')[0])}
 if view.startswith('test'):spec['inquiry'].update(input='bundleShare',action=view.split('_')[-1] if '_' in view else 'prep')
 req=root/(view+'.input.json')
 req.write_text(json.dumps(spec,indent=2))
 output=subprocess.run(['./mojulo','call','run_experiment_sweep','--json','@work/'+req.name],cwd=root.parent,stdout=subprocess.PIPE).stdout
 (root/(view+'.json')).write_bytes(output)
 print(output[:200]); assert json.loads(output)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
  list(pool.map(run,sys.argv[1:] or ['summary','causes','actions','test','evidence','test_coverage','test_both']))
