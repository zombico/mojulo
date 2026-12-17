import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild-wasm';
const file = (n) => join(import.meta.dirname, n);
const read = (n) => readFileSync(n, 'utf8');
export async function assemble(tmp, out) {
  const figures = ['female', 'male'].map((cast) => {
    const data = JSON.parse(read(join(tmp, cast + '.json')));
    data.fit = JSON.parse(read(join(tmp, cast + '.fit')));
    if (data.groups.top.v.length !== data.fit.v.length) throw Error('Tank vertex count changed');
    return data;
  });
  const compressed = gzipSync(JSON.stringify(figures), { level: 3 }).toString('base64');
  const bundle = await build({ entryPoints: [file('view.js')], bundle: true, minify: true, write: false });
  const js = bundle.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const license = read(file('../../public/vendor/three/LICENSE'));
  writeFileSync(
    out,
    read(file('page.html')) +
      '<!--' +
      license +
      '--><script type="application/json" id="data">' +
      compressed +
      '</script><script>' +
      js +
      '</script></html>',
    { flag: 'wx' },
  );
  console.log(out);
}
