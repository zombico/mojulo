from pathlib import Path
import sys,multiprocessing
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'transfer'))
import cycle
from sensors import Sensors
out=Path('out/perception')
out.mkdir(exist_ok=True,parents=True)
cases=[
 ('standard',3,.45,7,True,False),
 ('fixed',6,.18,-6,False,False),
 ('corrected',6,.18,-6,True,False),
 ('marginal',6,.12,-6,True,False),
 ('limit',6,.05,4,True,False),
 ('dropout',3,.45,7,True,True)]
def run(name,kg,mu,offset,adaptive,fault,dt,seed):
    sensors=Sensors(kg,offset,seed,adaptive,fault)
    cycle.run(name,kg,mu,45,dt,sensors,out)
if __name__=='__main__':
    jobs=[(name+suffix,*args,dt,seed) for suffix,dt,seed in [('',.001,42),('-fine',.0005,42)] for name,*args in cases]
    with multiprocessing.Pool(4) as p:p.starmap(run,jobs,chunksize=1)
