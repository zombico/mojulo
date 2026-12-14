// A six-note natural-minor theme developed into editable phrases and parts.
// Degree arithmetic keeps sequences in key, including below the tonic.
import { nameOf } from './beats-authoring.js';

export function developTheme(theme) {
  const { title = 'Theme', tonic = 'D', degrees, bpm = 96, seed = 24 } = theme || {};
  const pc = 'C C# D D# E F F# G G# A A# B'.split(' ').indexOf(tonic);
  if (pc < 0 || !Array.isArray(degrees) || degrees.length !== 6 ||
      !degrees.every(n => Number.isInteger(n) && n >= 1 && n <= 12)) {
    throw new Error('Expected a tonic C through B (sharps) and six minor scale degrees in 1..12');
  }
  const root = 60 + pc - (pc > 7 ? 12 : 0);
  const scale = [0,2,3,5,7,8,10];
  const pitch = d => root + 12 * Math.floor(d / 7) + scale[(d % 7 + 7) % 7];
  const cell = degrees.map(x => x - 1);
  const rhythm = [0,.75,1.5,3.5,4.5,5.5];
  const line = (notes, times, end) => notes.map((d,i) =>
    [times[i], nameOf(pitch(d)), ((times[i+1] ?? end) - times[i]) * .92, [.78,.57,.84,.68,.72,.65][i]]);
  const phrases = {
    theme: line(cell, rhythm, 8),
    answer: line([cell[2],cell[1],cell[0],cell[4],1,0], rhythm, 8),
    cadence: line([cell[0],cell[1],cell[2],2,1,0], [0,.75,1.5,2.5,3,4], 8),
    echo: line(cell.slice(0,3), [0,.75,1.5], 4),
  };
  const entry = (phrase, bar, opts) => ({phrase, at:bar*4, ...opts});
  const lead = [entry('theme',0), entry('answer',4), entry('theme',16),entry('cadence',22)];
  const bow = [entry('theme',2),entry('answer',6),entry('theme',12,{stretch:.5}),
    entry('answer',13,{stretch:.5}),entry('theme',18,{transpose:12}),entry('answer',20)];
  for (let i=0; i<4; i++) {
    const id = 'sequence' + i;
    phrases[id] = line(cell.slice(0,3).map(d => d + [0,2,1,3][i]), [0,.75,1.5],4);
    (i%2 ? bow : lead).push(entry(id,8+i));
  }
  lead.push(entry('echo',14),entry('echo',15,{retro:true,vel:.84}));
  // Sparse opening, moving middle, broad return, then the tonic alone.
  const roots = [0,-2,-5,-1,0,-2,-3,-4,-2,-5,-1,0,-3,0,-2,-4,0,-2,-5,-1,-3,-4,0,0];
  const piano = [], bass = [], harp = [];
  roots.forEach((d,i) => {
    const at = i*4, last = i===23;
    const triad = [pitch(d),pitch(d+2)+(d===-4?1:0),pitch(d+4)];
    const chord = triad.map(n=>nameOf(n < root-5 ? n+12 : n));
    if (i >= 2 && !last) piano.push([at,chord,i<8?2.8:3.85,.52]);
    if (i>=4 && !last) bass.push([at,nameOf(pitch(d)-12),3.85,.62]);
    if (i>=8 && i<22) {
      const pattern = i<16 ? [0,1,2,1,0,2,1,2] : [0,2,1,2];
      pattern.forEach((v,j)=>harp.push([at+j*4/pattern.length,nameOf(triad[v]+12),.46,j%2?.48:.68]));
    }
  });
  piano.push([92,[nameOf(root-12),nameOf(root-5),nameOf(root+3)],4,.46]);
  const byTime = (a,b) => a.at-b.at;
  return {kind:'beats-composition',title,seed,bpm,phrases,
    expression:{style:'cinematic',bars:[0,4,8,12,16,20,24],roles:{keys:'support',motion:'pulse',ground:'support'}},
    parts:[
      {name:'line',patch:'flute3',performance:'wind',form:lead.sort(byTime),level:-3},
      {name:'answer',patch:'violin3',performance:'bow',form:bow.sort(byTime),level:-4},
      {name:'keys',patch:'pianoGrand3',performance:'keys',events:piano,level:-5},
      {name:'ground',patch:'cello3',performance:'bow',events:bass,level:-5},
      {name:'motion',patch:'harp',performance:'pluck',events:harp,level:-6},
    ],export:{normalize:{lufs:-17}}};
}
