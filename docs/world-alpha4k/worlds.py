import sys
from pathlib import Path
root=Path(__file__).resolve().parent
j=root.parent/'world-alpha4j'
sys.path.insert(0,str(j))
import judge as ref
from packet import archive, teaching, pool, stress, answer, ticket, ids, sites, directory
worlds={'Original':{},'Rail':{'X':1},'Pier':{'P':0},'Lower stair':{'S':1},'Keystone':{'L':2}}
worlds['Combined']={s:v for group in worlds.values() for s,v in group.items()}

def remap(rows,changes):
    result=[]
    for row,key,allowed,path in rows:
        if row['site'] in changes:
            key=ticket(changes[row['site']]*5,row['time'])[1]
        result.append((row,key,allowed,path))
    return result

def check():
    labels=list(map(answer,teaching()))
    for changes in worlds.values():
        assert list(map(answer,remap(teaching(),changes)))==labels
        if changes:assert list(map(answer,remap(archive(),changes)))!=list(map(answer,archive()))
if __name__=='__main__':check()
