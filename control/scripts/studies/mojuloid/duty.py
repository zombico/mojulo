"""Rerun the original reference dynamics, with torque sampled before replay decimation."""
import csv
import numpy as np
from stride import run

with open("duty.csv","w",newline="") as fp:
    w=csv.writer(fp,lineterminator="\n")
    w.writerow(["pushN","atS","fallS","axis","peakNm","rmsNm","peakRpm","over40S"])
    for push,t in [(0,3.24),(125,3.24),(125,3.12)]:
        history=[]
        def sample(m,d):
            history.append((d.actuator_force.copy(),d.actuator_velocity.copy()))
        dt=.002
        trial=run(kg=10,adaptive=True,step=.15,push=push,onset=t,dt=dt,sample=sample)
        values=np.abs(np.array(history))
        for i,name in enumerate(trial["axes"]):
            x=values[:,0,i]
            stats=[max(x),np.mean(x*x)**.5,max(values[:,1,i])*30/np.pi,(x>40).sum()*dt]
            w.writerow([push,t,trial["metrics"]["fall"],name,*np.round(stats,4)])
