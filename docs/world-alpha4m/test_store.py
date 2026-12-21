import unittest,sqlite3,json
from unittest.mock import patch
from store import advance,init
from events import read,event
from replay_m import check,reference

def apply(db,n):
    p=event(n)
    return advance(db,n-1,[p] if p else [])

def values(db):
    return [json.loads(x) for x, in db.execute('select current from leaves order by i')]

class Persistence(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(':memory:')
        init(self.db)
        self.addCleanup(self.db.close)

    def test_cold_and_hot(self):
        check()
        db=self.db
        original=db.execute('select * from posting order by site,depends,t').fetchall()
        self.assertEqual(values(db),reference(0)[0])
        log=read('results.json')
        def no_rebuild(action,table,*args):
            if action in (sqlite3.SQLITE_DELETE,sqlite3.SQLITE_UPDATE,sqlite3.SQLITE_INSERT) and table=='posting':
                return sqlite3.SQLITE_DENY
            return sqlite3.SQLITE_OK
        db.set_authorizer(no_rebuild)
        for n in range(1,13):
            r=apply(db,n)
            self.assertEqual(values(db),reference(n)[0])
            self.assertEqual(len(r['changes']),log[n]['changed'])
            if n in (7,10,11,12):self.assertFalse(r['misses'])
        self.assertEqual(original,db.execute('select * from posting order by site,depends,t').fetchall())
        self.assertEqual(values(db),reference(1)[0])

    def test_fail_closed(self):
        db=self.db
        apply(db,1)
        before=list(db.iterdump())
        with self.assertRaises(ValueError):advance(db,0,[])
        with patch('store.version',return_value=['changed']):
            with self.assertRaises(ValueError):advance(db,1,[])
        with self.assertRaises(sqlite3.IntegrityError):advance(db,1,[event(2),event(2)])
        self.assertEqual(before,list(db.iterdump()))
        apply(db,2)

    def test_interrupted_expiry(self):
        db=self.db
        for n in range(1,7):apply(db,n)
        before=list(db.iterdump())
        db.execute("create temp trigger stop before insert on journal begin select raise(abort,'failure'); end")
        with self.assertRaises(sqlite3.IntegrityError):apply(db,7)
        db.execute('drop trigger stop')
        self.assertEqual(before,list(db.iterdump()))
        self.assertEqual(apply(db,7)['expired'],['escort'])

    def test_expire_after_no_effect(self):
        # Hidden lower layer must remain available when a later instruction expires.
        db=self.db
        advance(db,0,[dict(id='a',field='rank',sites='W',lo=19,hi=19,end=3,prefer='F'),
                      dict(id='b',field='rank',sites='W',lo=19,hi=19,end=1,prefer='G')])
        get=lambda:json.loads(db.execute("select current from leaves where site='W' and t=19").fetchone()[0])[2]
        self.assertEqual(get(),'G')
        advance(db,1,[])
        self.assertEqual(get(),'F')
        advance(db,2,[])
        self.assertEqual(get(),'F')
        self.assertEqual(len(advance(db,3,[])['hits']),1)
        self.assertEqual(get(),'G')

    def test_without_memo(self):
        visits=0
        for n in range(1,13):
            with self.db:self.db.execute('delete from memo')
            visits+=len(apply(self.db,n)['misses'])
            self.assertEqual(values(self.db),reference(n)[0])
        self.assertEqual(visits,385)
if __name__=='__main__':unittest.main()
