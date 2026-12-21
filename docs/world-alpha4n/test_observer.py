import sqlite3
import sys
import unittest

from record import observe, store, event


class Observer(unittest.TestCase):
    def test_error_is_preserved_and_hooks_removed(self):
        db = sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        store.init(db)
        previous = sys.getprofile()
        with self.assertRaisesRegex(ValueError, 'obsolete revision'):
            observe(db, 1, [])
        self.assertIs(sys.getprofile(), previous)
        self.assertFalse(db.in_transaction)
        steps, receipt = observe(db, 0, [event(1)])
        self.assertEqual(receipt['rev'], 1)
        self.assertEqual(steps[-1]['op'], 'commit')
        prior = [step.copy() for step in steps]
        db.execute('select * from base').fetchall()
        self.assertEqual(prior, steps)

    def test_unrelated_constraint_failure_is_visible(self):
        db = sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        store.init(db)
        db.execute("create temp trigger other before insert on journal begin select raise(abort,'other failure'); end")
        with self.assertRaisesRegex(sqlite3.IntegrityError, 'other failure'):
            observe(db, 0, [event(1)])
        self.assertEqual(db.execute('select rev from base').fetchone()[0], 0)


if __name__ == '__main__':
    unittest.main()
