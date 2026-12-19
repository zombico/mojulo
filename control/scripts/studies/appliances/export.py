"""Build a deterministic review archive without publishing or assigning a licence."""
import argparse
import hashlib
import html
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FOLDER = """README.md arm.mjs audit.mjs model.mjs memory.mjs select.mjs cellview.js
fold.json cycle.cpp extended.cpp world.hpp params.h verify.py pack.py measure.py
sweep.py settle.py details.py compare.py browser.py reproduce.sh Batch.csv
Compression.csv Settling.csv audit.json verified.txt selection.json outcomes.json
procedures.json details.txt history/extra.log history/gate.csv history/retry.log"""
COMMON = "bundle.mjs index.in package.json package-lock.json"
GROUND = "Principles.md view.js smoke.py"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(data):
    return (json.dumps(data, indent=2, ensure_ascii=False) + '\n').encode()


def credits(record, study):
    rows = [f"# {study['name']} · {study['stage']}",
            "Design direction by " + record['credit'], study['direction'],
            record['tools'], study['evidence'], "## Design history"]
    for part in study['components']:
        rows.append(f"- {part['id']} · {part['role']} · From {part['parent']}")
    rows.append("## Shared appliance module · First recorded in " + record['origin'])
    for name, use in record['primitives'].items():
        users = [k for k in use if k != 'purpose']
        rows.append(f"- {name} · {use['purpose']} · Direct use in {', '.join(users)}")
    rows.append("Use is recorded by revision. A shared file can contain unused functions. "
                "Credit describes contributions and does not establish rights or certification.")
    return '\n\n'.join(rows) + '\n'


def panel(record, study):
    blocks = []
    for line in credits(record, study).splitlines():
        if not line:
            continue
        tag = 'h2' if line.startswith('# ') else 'h3' if line.startswith('## ') else 'p'
        value = html.escape(line.lstrip('# '))
        blocks.append(f'<{tag} style="margin:10px 0;color:#173935">{value}</{tag}>')
    content = ''.join(blocks)
    return ('''<button id="design-credit" style="position:fixed;z-index:50;right:12px;top:50%;writing-mode:vertical-rl;background:#173935;color:white;border:0;border-radius:9px;padding:12px;cursor:pointer" onclick="document.getElementById('design-history').showModal()">Design credits</button>
<dialog id="design-history" style="max-width:min(88vw,640px);max-height:78vh;border:0;border-radius:16px;background:#f6f6ee;color:#193734;padding:24px;font:15px/1.5 system-ui"><form method="dialog"><button>Close</button></form><div style="white-space:pre-wrap">'''
            + content + '</div></dialog>').encode()


def assemble(key, source=None):
    record = json.loads((ROOT / 'lineage.json').read_text())
    study = record['studies'][key]
    module = record['module']
    folder = key == 'folder'
    names = [module] + (['folder.mjs', 'jobs.json'] if folder else
                       ['yard-01.mjs', 'core/changeover.mjs', 'core/stroke.mjs',
                        'core/dispatch.mjs', 'core/pickup.mjs'])
    out = {n: (ROOT / n).read_bytes() for n in names}
    if digest(out[module]) != record['sha256']:
        raise ValueError('Review changed module lineage before export')
    for notice in ['LICENSE', 'NOTICE']:
        out[notice] = (ROOT.parents[3] / notice).read_bytes()
    out['lineage.json'] = encode(record)
    out['CREDITS.md'] = credits(record, study).encode()
    out['CITATION.cff'] = ('cff-version: 1.2.0\ntype: software\n'
        'message: "Please cite this simulation study."\ntitle: ' +
        json.dumps(study['title'] + ' simulation') + '\nversion: ' +
        json.dumps(study['revision']) + '\nauthors: ' +
        json.dumps([{'name': record['credit']}]) + '\n').encode()
    if source:
        source = Path(source)
        viewer = study['name'].replace(' ', '-') + '.html'
        for n in names:
            if n != 'yard-01.mjs' and (source / n).read_bytes() != out[n]:
                raise ValueError('Snapshot mismatch for ' + n)
        for n in (COMMON + ' test.mjs ' + (FOLDER if folder else GROUND)).split() + [viewer]:
            out[n] = (source / n).read_bytes()
        for name, use in record['primitives'].items():
            if study['name'] in use and name.encode() + b'(' not in out[use[study['name']]]:
                raise ValueError('Check direct use of ' + name)
        for n in [viewer, 'index.in']:
            if b'id="design-history"' in out[n] or b'</main>' not in out[n]:
                raise ValueError('Expected unmodified viewer in ' + n)
            out[n] = out[n].replace(b'</main>', b'</main>' + panel(record, study), 1)
        out['THIRD_PARTY.md'] = (b'Three.js 0.187.0 under MIT is embedded with its notice. '
                                 b'esbuild 0.27.7 is used at build time. See package-lock.json.\n')
    base = dict(project=study['name'], stage=study['stage'], credit=record['credit'],
                tools=record['tools'], scope='Simulation review only')
    out['design.json'] = encode({**base, **study, 'fullSnapshot': bool(source)})
    out[module + '.credit.json'] = encode({k: v for k, v in record.items() if k != 'studies'})
    for n in list(out):
        parts = [p for p in study['components'] if n in p['files']]
        if parts:
            out[n + '.credit.json'] = encode({**base, 'parts': parts, 'sha256': digest(out[n])})
    out['EXPORT.md'] = (b'Review material only. Existing terms remain in effect. No new licence grant. '
                        b'Check upstream notices and permissions before redistributing. '
                        b'See lineage.json for all known uses, including files outside this subset.\n')
    out['SHA256SUMS'] = ''.join(f'{digest(out[n])}  {n}\n' for n in sorted(out)).encode()
    return out


def write(files, path):
    with zipfile.ZipFile(path, 'w') as archive:
        for name in sorted(files):
            archive.writestr(zipfile.ZipInfo(name), files[name], compress_type=zipfile.ZIP_DEFLATED)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('study', choices=['folder', 'groundskeeper'])
    cli.add_argument('output', type=Path)
    cli.add_argument('--snapshot', type=Path, help='Trusted unmodified study directory')
    args = cli.parse_args()
    write(assemble(args.study, args.snapshot), args.output)
