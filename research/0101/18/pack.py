"""After scoring, embed this study's unchanged levels and banks in one offline file."""
import json
from pathlib import Path
import sys

root, output = map(Path, sys.argv[1:])
shell = (root / 'game.html').read_text()
# Keep the original path keys inside the level. Only replace the local bank reader.
read = 'const r = await fetch(u);'
prelude = ['const beaconPages = Object.create(null);']
def literal(s):
    return json.dumps(s, ensure_ascii=False).replace('<', r'\u003c')

for level in sorted((root / 'levels').glob('*.html')):
    html = level.read_text()
    banks = {'../' + f.relative_to(root).as_posix(): f.read_text()
             for f in sorted((root / 'assets').rglob('*.json'))
             if '../' + f.relative_to(root).as_posix() in html}
    if not banks or html.count(read) != 1:
        raise ValueError('Expected a stage with a shared bank reader')
    data = json.dumps(banks, ensure_ascii=False).replace('<', r'\u003c')
    html = html.replace(read, 'const r = new Response((' + data + ')[u]);')
    key = literal(level.relative_to(root).as_posix())
    if key not in shell:
        raise ValueError('Unlisted level')
    shell = shell.replace(key, 'beaconPages[' + key + ']')
    prelude.append('beaconPages[' + key + '] = URL.createObjectURL(new Blob([' +
                   literal(html) + '], {type:"text/html"}));')
if len(prelude) != 3 or '<script>' not in shell or '"preload":true' not in shell:
    raise ValueError('Expected this trial’s two preloaded stages')
output.write_text(shell.replace('<script>', '<script>\n' + '\n'.join(prelude) + '\n', 1))
