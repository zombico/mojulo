"""Build two synthetic deliveries. No retrieval or confidential data."""
from pathlib import Path
import csv
root = Path(__file__).parent
# single orders, bundle orders, issued customer credits, late dispatches,
# credits allocated to defective hardware, delay, other
rows = [
 (3900,900,5900,134,2300,1850,1750),
 (4050,930,6200,147,2450,2050,1700),
 (4350,1050,6550,153,2500,2300,1750),
 (4500,1170,6820,166,2650,2410,1760),
 (4800,1200,7200,180,2700,2700,1800),
 (3900,3000,9600,552,2850,4950,1800),
 (5100,1500,48000,231,42300,3700,2000),
]
for size, delivery in [(6,'june'),(7,'july')]:
    def write(file, head, body):
        with (root / delivery / (file+'.csv')).open('w',newline='') as f:
            w=csv.writer(f,lineterminator='\n')
            w.writerow(['month']+head.split())
            w.writerows(body)
    sales, dispatch, payroll, service, ledger = [],[],[],[],[]
    for i,(s,b,c,late,hardware,delay,other) in enumerate(rows[:size],1):
        m=f'2026-{i:02d}'
        sales.extend([[m,'Single',s,s*70,s*42],[m,'Bundle',b,b*115,b*82]])
        n=s+b
        gross=s*70+b*115
        cost=s*42+b*82
        hours=(8*s+32*b)//60
        overtime=max(0,hours-1300)
        dispatch.append([m,n,late,n*7,hours])
        payroll.append([m,1300,overtime,overtime*42])
        assert c==hardware+delay+other
        service.append([m,hardware,delay,other,c])
        ledger.append([m,gross,c,cost,n*7,42*overtime,gross-c-cost-n*7-42*overtime])
    write('sales','order_type shipped gross_sales product_cost',sales)
    write('dispatch','orders_shipped dispatched_late outbound_freight handling_hours',dispatch)
    write('payroll','regular_capacity_hours overtime_hours overtime_cost',payroll)
    write('service','hardware_credits late_dispatch_credits other_credits credits_issued',service)
    write('accounts','gross_sales customer_credits product_cost outbound_freight overtime contribution',ledger)
    (root/delivery/'close.txt').write_text("""Switchyard Cycle Goods • Toronto
Synthetic internal records, CAD, calendar months. This is a monthly close with year-to-date comparatives. Each order is either a single item or a bundle. No unshipped orders are included. Each month stands alone. The accounts define contribution as gross sales less customer credits, product cost, outbound freight and overtime. The regular staff budget and overhead sit below this line. Service credits are recorded on issue and may relate to an earlier sale. The service labels are claim categories, not verified root causes.

Dispatch timing standards are eight minutes per single and 32 minutes per bundle. The roster supplies 1,300 hours each month. Excess hours cost $42 each. Finance has two unapproved quotes. A prep station would cost $5,400 per month and is estimated to remove six minutes per bundle. Temporary coverage would buy 240 additional regular hours at $30 per hour for a whole month, charged even when idle. Include the full quoted fees when comparing options. Neither vendor promises a change in credits, demand or service quality. No option has been purchased.
""")
