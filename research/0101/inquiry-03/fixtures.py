"""Generate isolated deliveries and evaluate terms independently of either desk."""
import csv
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parent
NEW = {
    # single, bundle, late orders, hardware credits, late credits, other credits
    8: (4800, 2400, 480, 5500, 4000, 1900),
    9: (5100, 1350, 215, 3900, 2800, 1700),
}
ORIGINAL = (6, 5400, 240, 7200)
TERMS = {6: ORIGINAL, 7: ORIGINAL, 8: (2, 4800, 240, 7200), 9: (5, 5100, 120, 3840)}

def write_delivery(month, path):
    path.mkdir(parents=True, exist_ok=True)
    previous = ROOT.parent/'inquiry-02'/('june' if month == 6 else 'july')
    for file in previous.iterdir():
        if file.is_file():
            copyfile(file, path/file.name)
    if month < 8:
        return
    for i in range(8, month+1):
        label = f'2026-{i:02}'
        s,b,late,h,d,o = NEW[i]
        freight = 7*(s+b)
        hours, remainder = divmod(8*s+32*b,60)
        assert not remainder
        extra = max(0,hours-1300)
        sales, cost = 70*s+115*b, 42*s+82*b
        net = sales-cost-freight-h-d-o-extra*42
        def append(table, *args):
            with (path/(table+'.csv')).open('a',newline='') as f:
                csv.writer(f,lineterminator='\n').writerow([label,*args])
        append('accounts',sales,h+d+o,cost,freight,42*extra,net)
        append('sales','Single',s,70*s,42*s)
        append('sales','Bundle',b,115*b,82*b)
        append('service',h,d,o,h+d+o)
        append('dispatch',s+b,late,freight,hours)
        append('payroll',1300,extra,42*extra)
    with (path/'terms.csv').open('w',newline='') as f:
        writer = csv.writer(f,lineterminator='\n')
        writer.writerow(['month','station_minutes_saved_per_bundle','station_monthly_fee','coverage_hours','coverage_monthly_fee'])
        for i in range(6,month+1):
            writer.writerow([f'2026-{i:02}',*TERMS[i]])

def reference(path, original=False):
    def rows(name):
        with (path/(name+'.csv')).open() as f:
            return list(csv.DictReader(f))
    before,now = rows('accounts')[-2:]
    month = now['month']
    single,bundle = rows('sales')[-2:]
    s,b = int(single['shipped']),int(bundle['shipped'])
    assert single['order_type']=='Single' and bundle['order_type']=='Bundle'
    assert single['month']==bundle['month']==month
    overtime_minutes = max(0,8*s+32*b-1300*60)
    net = 21*s+26*b-int(now['customer_credits'])-overtime_minutes*42//60
    assert net == int(now['contribution'])
    minutes,fee,hours,wages = ORIGINAL if original else TERMS[int(month[-2:])]
    def gain(faster,staffed):
        saved = min(overtime_minutes, faster*b*minutes+staffed*hours*60)
        assert saved*42%60 == 0
        return saved*42//60-faster*fee-staffed*wages
    return dict(month=month,contribution=net,change=net-int(before['contribution']),
                station=gain(1,0), coverage=gain(0,1), both=gain(1,1))

if __name__ == '__main__':
    import tempfile
    for i in TERMS:
        with tempfile.TemporaryDirectory() as tmp:
            write_delivery(i,Path(tmp))
            print(reference(Path(tmp)), 'original',reference(Path(tmp),True)['both'])
