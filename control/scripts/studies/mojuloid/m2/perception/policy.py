"""Grip supervisor. Inputs are sensor packets only. Distances in mm, forces in N."""
from dataclasses import dataclass
import statistics as stats

@dataclass(frozen=True)
class Packet:
    pads:tuple
    ranges:tuple
    destination:float

class Grip:
    def __init__(self,scan,adaptive=True):
        self.mass=round(stats.median(p[0] for p in scan)/9.81,2)
        self.offset=round(stats.median(p[1] for p in scan)-50,2)
        self.adaptive=adaptive
        self.target=45.
        self.events=[]
        self.reference=[]
        self.reason=''
        self.high=0
        self.recent=[]
        self.engaged=self.placed=False
        if self.mass>6.1 or self.mass<.5:self.reason='payload outside study'
        if abs(self.offset)>12:self.reason='outside capture window'

    def update(self,t,s):
        if self.reason:return
        if 1.05<t<1.55 and min(s.pads)>.45:self.engaged=True
        if 1.38<t<1.55 and all(x is not None for x in s.ranges):
            self.reference.append(s.ranges)
        if 1.55<=t<12.6:
            if not self.engaged or len(self.reference)<10:
                self.reason='unconfirmed contact'
                return
            if None in s.ranges:
                self.reason='range unavailable'
                return
            if not hasattr(self,'zero'):self.zero=tuple(map(stats.median,zip(*self.reference)))
            self.lag=max(d-z for d,z in zip(s.ranges,self.zero))
            if self.lag>6 or min(s.pads)<10:
                self.reason='grip lost'
                return
            self.recent=(self.recent+[self.lag])[-7:]
            self.high=self.high+1 if self.lag>.55 and self.lag-self.recent[0]>.26 else 0
            if self.adaptive and self.high>=2 and self.target<135:
                self.target=135.
                self.events.append([t,round(self.lag,3),self.target])
        if t>12 and s.destination>self.mass*7:self.placed=True
