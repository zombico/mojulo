"""Simulated acquisition boundary. Only this adapter sees the plant state."""
import numpy as np
from policy import Grip,Packet
class Sensors:
    def __init__(self,kg,offset,seed,adaptive=True,fault=False):
        self.rng=np.random.default_rng(seed)
        # Preflight fixture model: tared station at rest, known tray width.
        scan=[(kg*9.81+self.rng.normal(0,.35),50+offset+self.rng.normal(0,.18)) for _ in range(25)]
        self.policy=Grip(scan,adaptive)
        self.trueOffset=offset/1000
        self.fault=fault
        self.queue=[]
        self.packet=Packet((0,)*4,(None,None),0)
        self.history=[]
    def read(self,t,m,d,forces):
        # Optical head mounted 58 mm forward and 215 mm below wrist.
        load=d.body('load')
        rot=load.xmat.reshape(3,3)
        ranges=[]
        for side in 'LR':
            site=d.site('hold'+side)
            R=site.xmat.reshape(3,3)
            origin=rot.T@(site.xpos+R@np.array([.058,0,.010])-load.xpos)
            direction=rot.T@(-R[:,2])
            distance=(.07-origin[2])/direction[2] if direction[2]<-.5 else -1.
            hit=origin+direction*distance
            mm=round(distance*1000+self.rng.normal(0,.07),2)
            ok=abs(hit[0])<.09 and abs(hit[1])<.26 and 35<=mm<=65
            if self.fault and t>=1.57 and side=='L':ok=False
            ranges.append(mm if ok else None)
        def button(n):return round(float(np.clip(n+self.rng.normal(0,.14),0,445)),1)
        self.queue.append(Packet(tuple(map(button,forces[2:6])),tuple(ranges),sum(map(button,forces[8:]))))
        if len(self.queue)>2:self.packet=self.queue.pop(0)
        self.policy.update(t,self.packet)
        self.history.append([round(t,4),self.policy.target,round(getattr(self.policy,'lag',0),3),*self.packet.pads,*self.packet.ranges,self.packet.destination])
