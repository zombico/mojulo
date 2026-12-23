"""Private comparison on a trusted serial supervisor. Only the notebook is writable."""
import argparse, hashlib, json, sqlite3, subprocess, sys
from contextlib import closing
from pathlib import Path

HERE = Path(__file__).resolve().parent
ENGINE = HERE.parents[1] / 'docs/4.0/world-engine'
sys.path.insert(0, str(ENGINE))
import runtime as rt
from stand import wire

OPTION = '000200111121'
METER = HERE / 'measure.mjs'


def digest(value):
    return hashlib.sha256(wire(value).encode()).hexdigest()


def snapshot(path):
    if path is None:
        return None
    try:
        with closing(sqlite3.connect(Path(path).resolve().as_uri() + '?mode=ro', uri=True)) as db:
            state = rt.read(db)
        if state['model'] == rt.model_id():
            return {k: state[k] for k in ('instance','model','rev','screen','session','weather')}
    except (sqlite3.Error, OSError, KeyError, ValueError, TypeError):
        return None


def measure(weather, codes, fields):
    request = dict(weather=weather, codes=codes, fields=fields)
    return json.loads(subprocess.check_output(
        ['node', str(METER), str(ENGINE)], input=wire(request), text=True, timeout=90))


def inspect_pair(world, notebook, grant=None, budget=0, floor=94, reader=snapshot, meter=measure):
    if not 0 <= floor <= 117 or not 0 <= budget <= 6 or grant == '':
        raise ValueError('invalid floor, budget or grant')
    if world and Path(world).resolve() == Path(notebook).resolve():
        raise ValueError('use a separate notebook')
    with closing(sqlite3.connect(notebook)) as db:
        db.executescript("""
          CREATE TABLE IF NOT EXISTS spent(id TEXT PRIMARY KEY);
          CREATE TABLE IF NOT EXISTS samples(k TEXT PRIMARY KEY, v TEXT, stamp TEXT);
          CREATE TABLE IF NOT EXISTS last(id INTEGER PRIMARY KEY, scope TEXT, stamp TEXT);
        """)
        # Reserve before dispatch. A crash consumes the grant.
        fresh = False
        if grant is not None:
            with db:
                fresh = db.execute('INSERT OR IGNORE INTO spent VALUES(?)', (grant,)).rowcount == 1
        log = dict(authority='private comparison only', new_grant=fresh, host_reads=1,
                   cache_reads=0, hits=0, requested=0, writes=0, fields=[], sample_bytes=0)

        def hold(why):
            row = db.execute('SELECT scope,stamp FROM last WHERE id=1').fetchone()
            history = json.loads(row[0]) if row and digest(row[0]) == row[1] else None
            return dict(log, status='HOLD', reason=why, last_verified=history)

        state = reader(world)
        if not state:
            return hold('Need a live host snapshot with matching instruments')
        # The seed uses 25 and the weather CLI returns 25.0 for the same bearing.
        weather = [float(v) for v in state['weather']]
        instrument = digest([state['model'], METER.read_text(), Path(__file__).read_text(),
                             subprocess.check_output(['node', '-v'], text=True).strip()])
        codes = list(dict.fromkeys([state['screen'], OPTION]))
        deps = dict(rain=weather[:2], view=[], speech=weather[2:])
        rows = {c: {} for c in codes}
        keys, groups = {}, {}
        for code in codes:
            missing = []
            for field, inputs in deps.items():
                key = wire([state['instance'], instrument, code, field, inputs])
                keys[code, field] = key
                row = db.execute('SELECT v,stamp FROM samples WHERE k=?', (key,)).fetchone()
                log['cache_reads'] += 1
                if row and digest([key,row[0]]) == row[1]:
                    rows[code][field] = json.loads(row[0])
                    log['hits'] += 1
                else:
                    missing.append(field)
            if missing:
                groups.setdefault(tuple(missing), []).append(code)
        cost = sum(len(fields)*len(batch) for fields,batch in groups.items())
        if cost and (not fresh or cost > budget):
            return hold(f'Need a separate grant covering {cost} instrument calls')
        writes = []
        for fields, batch in groups.items():
            log['requested'] += len(fields)*len(batch)
            log['fields'].extend(fields)
            try:
                result = meter(weather, batch, list(fields))
                for code in batch:
                    for field in fields:
                        value = result[code][field]
                        limits = dict(rain=117, view=1320, speech=234)
                        values = value if field == 'rain' else [value]
                        if (len(values) != (3 if field == 'rain' else 1)
                                or any(type(n) != int or not 0 <= n <= limits[field] for n in values)):
                            raise ValueError('bad count')
                        key, encoded = keys[code, field], wire(value)
                        writes.append((key,encoded,digest([key,encoded])))
                        rows[code][field] = value
            except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError):
                return hold('Instrument failed. Investigate before a separate grant')
        log['host_reads'] += 1
        if reader(world) != state:
            return hold('Host changed during review. Recheck the current snapshot')
        scope = dict(state, instrument=instrument, floor=floor, compared=codes)
        with db:
            db.executemany('INSERT OR REPLACE INTO samples VALUES(?,?,?)', writes)
            db.execute('INSERT INTO last VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET scope=excluded.scope, stamp=excluded.stamp WHERE last.stamp!=excluded.stamp', (wire(scope),digest(wire(scope))))
        log.update(writes=len(writes), sample_bytes=sum(len(wire(w).encode()) for w in writes))
        return dict(log, status='VERIFIED_AT_SNAPSHOT', scope=scope, observations=rows,
                    meets_floor={c: min(x['rain']) >= floor for c,x in rows.items()})


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('world')
    parser.add_argument('notebook')
    parser.add_argument('--grant', help='unique external commission ID, never a session number')
    parser.add_argument('--budget', type=int, default=0)
    parser.add_argument('--floor', type=int, default=94)
    print(json.dumps(inspect_pair(**vars(parser.parse_args())), indent=2))
