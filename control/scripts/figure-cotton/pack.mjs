import { heroSkinPaint } from '@/lib/graph/epidermis/dermal-hero.js';
import { layeredShadingNormals } from '@/lib/graph/polygonizer/station-loft-shade.js';
import { heroRelief } from '@/lib/graph/epidermis/dermal-relief.js';
import { clothChart } from '@/lib/graph/epidermis/cloth-relief.js';
import { outfitLanguage } from '@/lib/graph/outfit/expand.js';
import { heroTape, tankGrade } from '@/lib/graph/polygonizer/hero-sizing.js';
import fs from 'node:fs';
import v8 from 'node:v8';
const name = process.argv[2],
  root = process.env.COTTON_DIR + '/' + name;
const { mesh, recipe: r, hero } = v8.deserialize(fs.readFileSync(root + '.v8'));
const lang = outfitLanguage(hero.outfit),
  chart = clothChart(mesh, r, { language: lang });
console.log(
  name,
  lang.top,
  chart.islands.map((i) => [i.part, i.cloth, i.length.toFixed(3)]),
);
const tape = heroTape(mesh, r.rig);
const p = heroSkinPaint(mesh, r, { page: 512, headPage: 512, cloth: chart, dermis: r.dermis });
const normals = layeredShadingNormals(mesh, r, { proxy: false });
console.log('skin', p.pages, tape);
const rel = heroRelief(mesh, r, p, normals);
console.log('relief', rel?.stats.cloth);
const groups = {},
  palette = { ...r.palette, Top: '#f2f1eb', Bottom: '#34405a' };
const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
for (let i = 0; i < mesh.faces.length; i++) {
  const tri = mesh.faces[i],
    part = mesh.provenance[tri[0]].part,
    g = mesh.groups[i];
  const st = p.faceUV(i),
    uv = st || p.cardUV?.(i) || p.clothUV(i);
  const top = /^top/.test(part),
    kind = top ? 'top' : st ? 'skin' : p.cardUV?.(i) ? 'hair' : p.clothUV(i) ? 'other' : 'solid';
  const a = (groups[kind] ??= { v: [], n: [], c: [], uv: [], t: [] });
  const tint = st ? '#ffffff' : palette[g] || r.parts[part]?.tint || '#898a8a';
  const col = rgb(tint);
  for (let k = 0; k < 3; k++) {
    const vi = tri[k];
    a.v.push(...mesh.vertices[vi]);
    a.n.push(...normals[i][k]);
    a.c.push(...col);
    a.uv.push(...(uv?.[k] || p.white));
    if (rel) a.t.push(...rel.tangentAt(i, k));
  }
}
for (const [k, a] of Object.entries(groups)) {
  console.log(k, a.v.length / 9);
  for (const [key, ar] of Object.entries(a)) {
    const T = key === 'v' || key === 'uv' ? Float32Array : key === 'c' ? Uint8Array : Int8Array;
    const b = T.from(ar, (x) => (T === Int8Array ? Math.round(x * 127) : x));
    a[key] = Buffer.from(b.buffer).toString('base64');
  }
}
fs.writeFileSync(
  root + '.json',
  JSON.stringify({
    name,
    tape,
    grade: tankGrade(tape),
    groups,
    atlas: p.url,
    normal: rel?.atlas.url,
    orm: rel?.orm.url,
    shoulder: r.rig.joints.shoulderR.at,
    hip: r.rig.joints.hipR.at,
  }),
);
