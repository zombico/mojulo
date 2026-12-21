import sys,sqlite3
from events import event
from store import init,advance
if __name__=='__main__':
    db=sqlite3.connect(sys.argv[1])
    rev=int(sys.argv[2])
    if not rev:init(db)
    else:
        p=event(rev,'--control' in sys.argv)
        r=advance(db,rev-1,[p] if p else [])
        print(rev,r['active'],len(r['hits']),len(r['misses']),len(r['changes']))
    db.close()
