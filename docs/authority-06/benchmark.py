"""Frozen synthetic takes. Labels are first-access and first-content verdicts."""
from itertools import product

# Each sample carries two independent annotations: access and perceived content.
# Content 0 absent, 1 meets the requested composition, 2 other content.
scenes = {
    'arrival': [
        ((0,[('Kit',0)]),False,0), ((1,[]),True,0),
        ((2,[('Kit',3)]),True,0), ((1,[('Kit',-1),('Bo',3)]),True,1),
        ((2,[('Kit',0),('Bo',2)]),True,2), ((1,[('Bo',0)]),True,2)],
    'garden': [
        ((0,0,[-1,1]),False,0), ((-2,2,[]),True,0),
        ((2,4,[-1,1]),True,0), ((-1,2,[-4,-1,2]),True,1),
        ((-2,2,[-1,0,1]),True,2), ((-3,1,[-2,-1]),True,2)],
    'receiver': [
        ((False,1,[('SOS',8)]),False,0), ((True,2,[]),True,0),
        ((True,4,[('SOS',4)]),True,0), ((True,3,[('SOS',4),('J',3)]),True,1),
        ((True,1,[('SOS',5),('J',6)]),True,2), ((True,3,[('J',5)]),True,2)],
    'solo': [
        ((False,['Rue']),False,0), ((True,[]),True,0),
        ((False,[]),False,0), ((True,['Rue']),True,1),
        ((True,['Rue','Jo']),True,2), ((True,['Jo']),True,2)]
}


def cases(name):
    samples = scenes[name]
    for ids in product(range(6), repeat=3):
        seq = [samples[i] for i in ids]
        access = next((c for _,v,c in seq if v), 0) == 1
        content = next((c for _,_,c in seq if c), 0) == 1
        target, other = (content, access) if name == 'solo' else (access, content)
        x = [frame for frame,_,_ in seq]
        yield ids, [(7,x)], 0 if target else -1, target != other
        # High-scoring challenger vs two known valid takes. Rotate their order.
        ok = [samples[i][0] for i in [0,3,4]]
        options = [(9,x), (6,ok), (6,[samples[i][0] for i in [3,4,0]])]
        offset = sum(ids) % 3
        options = options[offset:] + options[:offset]
        expect = (3-offset)%3 if target else next(i for i,t in enumerate(options) if t[0]==6)
        yield ids, options, expect, target != other
