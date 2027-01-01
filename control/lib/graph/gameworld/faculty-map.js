// A view of a stored level. No writes and no new play verbs. Examples use the same
// JSON Pointer operations as the manual editor, so keep every row we did not author.
import { STATES } from '../weather/weather.js';

const set=(path,value)=>({op:'set',path,value});
export function courseMap(levelRef,m) {
  const pilot=m?.entities?.find(e=>e.pilotable);
  const tops=m?.faces?.filter(f=>f.group==='floor') ?? [];
  if (pilot?.rule?.type!=='platform'||tops.length<2||!m.game?.mechanics?.some(g=>g.kind==='reach-exit'))
    throw Error('game-map needs a built platform course levelRef from workingEdits.');
  const sources=m.events?.sources ?? [], cues=m.play?.cues ?? [];
  const round=n=>+n.toFixed(5);
  const surfaces=tops.map(({corners},i)=>{
    const a=[0,1,2].map(k=>Math.min(...corners.map(p=>p[k])));
    const b=[0,1,2].map(k=>Math.max(...corners.map(p=>p[k])));
    if (a[2]!==b[2]||corners.length!==4||corners.some(p=>p.some((v,k)=>v!==a[k]&&v!==b[k])))
      throw Error('game-map needs rectangular horizontal floors.');
    return {floor:i+1,at:a.map((v,k)=>round((v+b[k])/2)),half:[round((b[0]-a[0])/2),round((b[1]-a[1])/2),.03]};
  });
  const {at,half}=surfaces[1];
  const used=new Set([...sources.map(s=>s.zone),...cues.map(c=>c.id)]);
  let n=1;
  while (used.has('visit'+n)) n++;
  const zone='visit'+n;
  const sensor={type:'zone',zone,at,half,planar:false,watch:pilot.id};
  const cue={id:zone,when:{enter:zone},then:{say:'Checkpoint ahead',as:'toast',ttl:1.5}};
  const patch=[set(m.events?'/events/sources':'/events',m.events?[...sources,sensor]:{sources:[sensor]}),
    set(m.play?'/play/cues':'/play',m.play?[...cues,cue]:{cues:[cue]})];
  return {
    id:'game-map',ref:levelRef,owner:'Stored level. Use update_sketch (packed MCP pack_diagram), then export_game on the game ref. A book rebuild may replace these hand edits. Re-read before merging edits.',
    surfaces,
    matter:{current:m.earthMatter??null,read:'get_game_vocab id earth. One 4.2 m patch on a floor wide and long enough. Grounded steps leave dents. Unchanged course collision. Merge history before replacing.',
      example:{ref:levelRef,patch:[set('/earthMatter',{floor:1,seed:24,history:['fall','colonize']})]}},

    sense:{current:sources,read:'3D zone entry and exit watch the pilot position. The thin box is proximity, not a grounded event. Put one box on each desired surface, each with a unique zone.'},
    signal:{current:cues,read:'Connect a named zone to a timed silent message. Customize the text, duration and selection. Use one set per array including existing rows. ttl ends the message only.',
      example:{ref:levelRef,patch}},
    support:{read:'Static floor mesh provides footing. A side collider, triggered break of a named block or hidden drawing cannot establish loss of footing. No timed switch for these tops. The fall catch returns the pilot after a real fall.'},
    air:{current:m.weather??null,read:'Weather is visible across the level. Its falling particles follow the scene heading. It supplies no pilot input. Choose a fall below and preserve the existing sound settings.',
      effects:Object.keys(STATES).filter(k=>STATES[k].fall).map(k=>[k,STATES[k].read]),
      example:{ref:levelRef,patch:[set('/weather','leaves')]}},
    motion:{glideFall:pilot.rule.glideFall??null,read:'Held glide caps vertical descent. No link from weather to lateral pilot velocity. Player strafe, a warp and wind on loose bodies are different actions.'},
    check:'Use workingEdits.map.observe with design_game. Compare the first crossing with no steering, held vs released, then stand still. Confirm feedback and motion separately in the export.'
  };
}
