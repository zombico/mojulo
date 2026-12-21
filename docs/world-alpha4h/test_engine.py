from engine import step,check
import unittest,json
from pathlib import Path
rules=json.loads(Path(__file__).with_name('concerns.json').read_text())
def inputs(field):return {r['id']:r[field] for r in rules}
class Test(unittest.TestCase):
    def test_lifetimes(self):
        a=step({},rules,0,'relief',inputs('open'))
        b=step(a,rules,1,'relief',{})
        c=step(b,rules,2,'relief',inputs('release'))
        d=step(c,rules,3,'relief',inputs('open'))
        for r in rules:
            k=r['id']
            self.assertEqual(b['duties'][k]['status'],'unknown')
            self.assertEqual(b['duties'][k]['episode'],a['duties'][k]['episode'])
            if r['authority']=='auto':
                self.assertEqual(c['duties'][k]['status'],'clear')
                self.assertNotEqual(d['duties'][k]['episode'],a['duties'][k]['episode'])
            else:self.assertEqual(c['duties'][k]['status'],'confirmation')
    def test_expiration(self):
        a=step({},rules,0,'relief',inputs('open'))
        b=step(a,rules,1,'dread',{})
        c=step(b,rules,2,'relief',{})
        for r in rules:
            k=r['id']
            if r['intent']=='relief':
                self.assertEqual(b['duties'][k]['status'],'expired')
                self.assertNotIn('witness',c['duties'][k])
                self.assertIsNone(c['duties'][k]['episode'])
            else:self.assertTrue(c['duties'][k]['episode'])
    def test_priority_and_bounds(self):
        with self.assertRaises(ValueError):check([*rules,rules[0]])
        with self.assertRaises(ValueError):check([dict(rules[0],open=0)])
        self.assertEqual(step({},rules,0,'relief',inputs('open'))['queue'],
            [r['id'] for r in sorted(rules,key=lambda x:-x['priority'])])
    def test_confirmation(self):
        a=step({},rules,0,'relief',inputs('open'))
        for r in rules:
            if r['authority']=='review':
                k=r['id']
                for tick,rev,status in [(0,1,'confirmation'),(1,2,'confirmation'),(1,1,'clear')]:
                    b=step(a,rules,1,'relief',inputs('release'),approvals=[(k,k+'@0',tick,rev)])
                    self.assertEqual(b['duties'][k]['status'],status)
    def test_revision(self):
        a=step({},rules,0,'relief',inputs('open'))
        rev=[dict(r,revision=2) for r in rules]
        b=step(a,rev,1,'relief',{})
        for d in b['duties'].values():self.assertNotIn('witness',d)
        with self.assertRaises(ValueError):step(b,rules,2,'relief',{})
        with self.assertRaises(ValueError):step(b,rev,1,'relief',{})
if __name__=='__main__':unittest.main()
