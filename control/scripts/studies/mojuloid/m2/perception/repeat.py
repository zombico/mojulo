"""Extra seeded runs to probe sensitivity at the main timestep."""
from testbed import cases,run,multiprocessing,out
import json,csv
if __name__=='__main__':
    jobs=[(name+'-'+str(seed),*args,.001,seed) for seed in (7,93) for name,*args in cases]
    with multiprocessing.Pool(4) as p:p.starmap(run,jobs,chunksize=1)
    with (out/'repeat.csv').open('w',newline='') as f:
        w=csv.writer(f)
        w.writerow(['case','seed','estimatedKg','estimatedOffsetMm','finalTargetN','steps','placed','reason','errorMm'])
        for name,*args,seed in jobs:
            r=json.loads((out/(name+'.json')).read_text())
            w.writerow([name,seed,r['massEstimate'],r['offsetEstimate'],r['finalTarget'],r['steps'],r['placed'],r['reason'],round(r['travelMm']-750,3) if r['placed'] else ''])
