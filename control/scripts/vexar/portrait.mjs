// Build from the Vexar room fixture, preserving its exact lighting records.
import { readFileSync, writeFileSync } from 'node:fs';
import { readVexar } from '../../lib/graph/scene/vexar-recipe.js';
const [room, actor, app, out, recipe] = process.argv.slice(2);
const read = (p) => readFileSync(p, 'utf8');
const { worlds, vase, wear } = JSON.parse(read(room).split('window.fixture=')[1].split(';</script>')[0]);
const motion = { impacts: {}, count: 1, fps: 0, clips: { Sentinel: Buffer.alloc(48).toString('base64') } };
const fixture = { worlds, vase, wear, actor: JSON.parse(read(actor)), motion, sand: '' };
if (recipe) {
  const source = JSON.parse(read(recipe));
  const input = (source.manifest ?? source.recipe ?? source).vexar;
  if (!readVexar(input)?.depiction) throw Error('Expected a World recipe with vexar.depiction');
  fixture.vexar = input;
}
const page = read('scripts/vexar/lab.html')
  .replace('Vexar · Afterglow', 'Vexar · Cels')
  .replace('Afterglow</h1>', 'Cels · Mira</h1>')
  .replace('ANIME &nbsp; 08', 'ANIME &nbsp; 12')
  .replace(
    '<div id="register">',
    '<section id="frames" style="margin-bottom:12px"><small>CAMERA</small><button>Portrait</button><button>Waist up</button><button>Full figure</button><button>Room</button><label>Projection<select id="projection"><option value="auto">Follow treatment</option><option value="layers">Orthographic cast</option><option value="flat">Orthographic scene</option><option value="perspective" selected>Perspective</option></select></label></section><div id="register">',
  )
  .replace(
    '<label id="depthControl"',
    `<div id="portrait" style="margin-bottom:14px"><section style="margin-bottom:9px"><small>PORTRAIT</small><div id="features" style="display:flex;gap:5px;flex-wrap:wrap"></div><button id="restoreFace">Reset all</button></section>
    <section><div id="looks" style="display:flex;gap:5px"></div><div id="tones" style="display:flex;flex-wrap:wrap;gap:14px;flex:1;min-width:220px"></div></section></div><label id="depthControl"`,
  )
  .replace('<select id="action"', '<select hidden id="action"')
  .replace('<option value="impact">Flail impact</option>', '')
  .replace(
    'Sand · Svothrir &nbsp; / &nbsp; Protoform · plaster',
    'Mira · Modern anime &nbsp; / &nbsp; Relaxed pose',
  )
  .replace('>Play</button>', '>Play cue</button>');
writeFileSync(
  out,
  page
    .replace('/*DATA*/', () => JSON.stringify(fixture).replaceAll('<', '\\u003c'))
    .replace('/*APP*/', () => read(app).replaceAll('</script', '<\\/script')),
);
