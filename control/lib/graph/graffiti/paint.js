// Original single-line alphabet in SVG coordinates. A slash lifts the marker.
// This file is also usable on its own, with no font or renderer dependencies.
const alphabet = {
  A:'0 90 28 1 37 1 63 90/12 60 51 57',
  B:'4 90 4 2 34 1 53 8 56 25 48 38 27 43 51 45 61 61 57 79 42 88 4 90',
  C:'59 14 47 3 22 0 5 15 0 48 6 77 25 90 50 86 62 70',
  D:'4 90 4 2 29 2 49 11 60 32 59 60 47 81 29 89 4 90',
  E:'58 1 4 3 3 89 62 88/5 45 48 42',
  F:'4 90 4 3 61 0/5 45 49 42',
  G:'59 12 41 1 19 3 4 19 1 57 10 81 32 90 58 79 59 49 36 49',
  H:'3 2 2 90/59 0 60 88/4 46 59 42',
  I:'8 2 50 1/30 3 29 87/6 89 53 88',
  J:'16 2 60 1/48 3 48 61 42 81 27 89 9 85 0 67',
  K:'2 1 3 90/59 0 5 50 21 41 64 89',
  L:'4 1 2 90 61 87',
  M:'0 89 4 1 31 51 58 0 63 90',
  N:'2 90 2 1 60 89 59 0',
  O:'32 1 11 6 1 26 1 62 11 84 31 90 51 84 61 64 61 26 51 6 32 1',
  P:'3 90 3 2 35 1 54 9 60 27 54 45 37 54 4 54',
  Q:'32 1 11 6 1 26 1 62 11 84 31 90 51 84 61 64 61 26 51 6 32 1/38 66 68 96',
  R:'3 90 3 2 37 1 55 10 60 26 50 43 29 47 5 48/25 48 64 91',
  S:'59 11 42 1 19 2 4 13 3 29 15 40 47 49 60 61 57 79 40 90 14 88 0 77',
  T:'0 4 64 0/32 3 31 90',
  U:'2 1 1 60 9 82 30 90 51 83 59 62 60 0',
  V:'0 2 30 91 62 0',
  W:'0 0 7 89 34 40 57 90 66 1',
  X:'1 1 63 90/60 0 0 90',
  Y:'0 1 31 48 62 0/31 48 31 90',
  Z:'0 3 60 1 1 89 64 87',
  0:'32 1 11 6 1 26 1 62 11 84 31 90 51 84 61 64 61 26 51 6 32 1/7 77 55 15',
  1:'6 22 33 1 33 88/8 89 58 89',
  2:'0 21 10 6 29 1 51 6 60 22 56 38 3 88 63 88',
  3:'1 10 22 1 47 4 57 17 54 33 32 44 52 48 61 63 55 80 36 89 14 87 1 77',
  4:'35 0 0 57 63 55/49 28 49 90',
  5:'58 1 7 2 5 40 31 36 51 42 60 58 56 78 37 89 14 88 1 78',
  6:'51 4 34 2 13 15 3 40 4 72 15 86 39 90 56 78 59 59 48 43 25 40 5 52',
  7:'1 3 62 0 18 91/19 45 52 43',
  8:'30 44 9 36 5 17 15 4 37 1 54 11 55 28 44 39 11 50 1 66 7 82 29 90 50 86 60 70 55 56 30 44',
  9:'9 87 31 87 51 71 59 44 58 18 45 3 22 1 5 14 3 35 14 49 39 51 57 41',
  '!':'30 0 29 54/29 85 29 89', '-':'8 46 52 42', '?':'3 18 16 2 44 1 57 15 53 32 30 45 30 56/30 86 30 89',
};

// Long entries, overshoots and crossbars for a quick marker hand.
const marker = {
  A:'-12 104 14 33 36 -8 48 -14 57 8 61 113/-5 70 70 43',
  B:'7 0 0 91/-19 21 28 -6 52 -5 63 7 54 29 8 47 42 37 66 45 63 63 42 82 2 102 -9 88',
  C:'54 26 65 -4 44 -7 13 18 -2 68 9 91 42 75 71 47',
  E:'64 -13 -5 6 1 100 74 73/-6 54 49 34',
  F:'-14 22 12 4 77 -8 59 6/10 9 -4 110 6 98/-7 63 69 34',
  G:'53 15 65 -5 36 1 5 44 0 80 14 95 58 56 71 42 18 53/60 45 47 115',
  H:'7 -6 0 100/68 -11 55 104/-11 61 71 36',
  I:'-7 13 69 -8/32 4 24 86/-6 100 56 77',
  J:'-1 16 79 -8/52 0 43 80 17 105 -7 92 -12 62',
  K:'9 -8 0 100/74 -17 0 58 24 45 76 105',
  L:'12 -9 -1 104 68 77 42 96',
  M:'-5 104 9 -10 30 53 68 -14 60 109',
  N:'-3 100 8 -12 58 93 63 -15',
  O:'48 15 32 -4 4 21 -2 76 15 96 47 77 63 23 54 -6 29 2',
  P:'5 2 -3 109/-8 22 23 0 58 -5 68 15 52 39 0 64',
  R:'11 -3 -1 106/-13 22 30 -8 59 -6 64 11 45 36 1 48 28 43 87 107 58 98',
  S:'56 11 77 -8 40 -4 -4 28 1 43 66 49 71 60 11 105 -7 90 18 66',
  T:'-24 12 78 -7 66 7/32 -6 20 102 33 89',
  U:'6 0 -4 86 9 98 54 26 62 -11 53 98',
  V:'-4 -5 19 102 75 -16',
  W:'-6 -6 5 107 42 36 56 96 76 -16',
  X:'-8 -8 68 103/64 -14 -12 103',
  Y:'-3 -5 21 57 68 -6 6 117',
  Z:'-9 14 74 -11 -4 102 84 74/8 63 53 39',
};

const styles = {
  bubble: ['#221833','#f9518b','#ffbe51','#fff2cd'],
  piece: ['#191737','#65e7cf','#9570ff','#faff94'],
  tag: ['#181c2b','#fff4df','#fe5834','#fff4df'],
};
const round = n => Math.round(n*100)/100;
const pair = ([x,y]) => [round(x),round(y)];
function check(ok, message) {
  if (!ok) throw new Error('graffiti: '+message);
}
function soften(points) {
  const out = [points[0]];
  for (let i=1;i<points.length;i++) {
    const a = points[i-1], b = points[i];
    for (const f of [.27,.73]) out.push([a[0]*(1-f)+b[0]*f,a[1]*(1-f)+b[1]*f]);
  }
  return [...out,points.at(-1)];
}

// One continuous stroke per entry. Parse a bounded SVG subset as data.
// Subdivide curves here so the SVG and 3D paths use the same samples.
function readStroke(d) {
  check(typeof d==='string' && d.length<=1024 && !/[^MLQCZ0-9.,+\s-]/.test(d),'stroke d supports absolute M L Q C Z only');
  const tokens = d.match(/[MLQCZ]|[+-]?(?:\d+\.?\d*|\.\d+)/g) ?? [];
  let i=0;
  function point() {
    const p=[Number(tokens[i++]),Number(tokens[i++])];
    check(p.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000),'invalid stroke coordinates');
    return p;
  }
  check(tokens[i++]==='M','start a stroke with M');
  const result=[point()];
  while (i<tokens.length) {
    const command=tokens[i++], a=result.at(-1);
    if (command==='Z' && i===tokens.length) result.push(result[0]);
    else if (command==='L') result.push(point());
    else if (command==='Q' || command==='C') {
      const b=point(), c=point(), end=command==='C'?point():null;
      for (let k=1;k<=10;k++) {
        const t=k/10, s=1-t;
        result.push(a.map((v,j)=>end
          ? s*s*s*v+3*s*s*t*b[j]+3*s*t*t*c[j]+t*t*t*end[j]
          : s*s*v+2*s*t*b[j]+t*t*c[j]));
      }
    } else throw new Error('graffiti: repeat the command for each segment and use one M per stroke');
  }
  return result;
}

// The SVG and the mesh read the same paint order and coordinates.
export function paintGraffiti(spec) {
  check(spec && typeof spec === 'object' && !Array.isArray(spec),'expected a recipe');
  const { text='', style='piece', seed=1, strokes=[], crown=true, drips=true } = spec;
  check(typeof style === 'string' && Object.hasOwn(styles,style),'style must be piece, bubble or tag');
  check(typeof text === 'string' && /^[a-zA-Z0-9 !?-]{0,20}$/.test(text),'use up to 20 letters, digits, spaces, ! ? or -');
  check(Number.isSafeInteger(seed) && typeof crown === 'boolean' && typeof drips === 'boolean','expected an integer seed and boolean crown and drips');
  check(Array.isArray(strokes) && strokes.length<=32 && (text.trim() || strokes.length),'supply text or up to 32 strokes');
  const colors = styles[style].map((c,i)=>spec[['outline','fill','accent','shine'][i]] ?? c);
  const hex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
  check(colors.every(hex),'use six-digit hex colours');
  const [black,paint,pop,white] = colors, bubble = style==='bubble', tag = style==='tag';
  let state = seed >>> 0;
  const rand = () => (state = (Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const paths = [];
  function line(group, points, width, color) {
    paths.push({group, points:points.map(pair), width:round(width), color});
  }
  const dot = (group,x,y,r,color) => line(group,[[x,y],[x+.02,y]],r*2,color);
  const words = text.trim().toUpperCase(), step = tag ? 57 : bubble ? 79 : 75;
  const span = Math.max(64,(words.length-1)*step+62);
  const nib = tag ? 8 : bubble ? 29 : 21;
  const letters = [];
  for (let i=0;i<words.length;i++) {
    if (words[i]===' ') continue;
    const tilt = (tag ? .46 : bubble ? .1 : .22) + (rand()-.5)*.25;
    const shift = (rand()-.5)*15 - (tag ? i*4.2 : Math.sin(i*2.3)*5);
    const stretch = .91+rand()*.2, skew = (rand()-.5)*.27;
    const paths = ((tag && marker[words[i]]) || alphabet[words[i]]).split('/').map(stroke=>{
      const coords = stroke.split(' ').map(Number), pts = [];
      for (let j=0;j<coords.length;j+=2) {
        const x=coords[j], y=coords[j+1];
        pts.push([i*step+x+tilt*(45-y),shift+(y-45)*stretch+45+(x-31)*skew]);
      }
      return bubble ? soften(soften(pts)) : tag && pts.length > 4 ? soften(pts) : pts;
    });
    letters.push(paths);
  }
  if (letters.length) {
    const strokesOf = (group,width,color,dx,dy) => {
      for (const letter of letters) for (const points of letter)
        line(group,points.map(([x,y])=>[x+dx,y+dy]),width,color);
    };
    for (let i=0;i<words.length*5+12;i++) {
      const x = rand()*(span+92)-46, y = rand()<.5 ? rand()*43-37 : 84+rand()*49;
      dot('spray',x,y,1+rand()**3*9,i%3 ? pop : black);
    }
    if (!tag) {
      for (let i=0;i<words.length*2;i++)
        dot('cloud',rand()*span,rand()*95,21+rand()*22,pop);
      strokesOf('halo',nib+31,pop,4,5);
      strokesOf('shadow',nib+16,black,7,13);
    }
    if (drips) for (const letter of letters) {
      const [x,y] = letter.flat().reduce((a,b)=>a[1]>b[1]?a:b);
      const bottom = y+nib*.5+15+rand()*27;
      line('drips',[[x,y],[x,bottom]],2.7,black);
      dot('drips',x,bottom,2.9,black);
    }
    if (tag) {
      const base = 110-words.length*4;
      for (const dx of [23,41]) line('signature',[[span+dx,base-16],[span+dx-21,base+24]],7,pop);
      line('signature',soften([[-48,147],[span*.24,105],[span+61,base-15],[span+76,base],[span*.52,base+32]]),7,paint);
    }
    const swoosh = [[-30,127],[span*.22,112],[span*.72,106],[span+34,98],[span*.66,125]];
    if (!bubble && !tag) {
      line('swash',swoosh,14,black);
      line('swash',swoosh.slice(0,4),5,pop);
    }
    if (crown) {
      const x = span*.23;
      const pts = [[x-28,-16],[x-43,-51],[x-12,-34],[x-6,-68],[x+7,-35],[x+36,-58],[x+26,-21],[x-28,-16]];
      line('crown',pts,10,black);
      line('crown',pts,4,pop);
    }
    if (style==='piece') {
      for (const side of [-1,1]) {
        const x = side===1?span:0, y = side===1?43:70;
        const arrow = [[x,y],[x+side*65,y-37],[x+side*32,y-36],[x+side*65,y-37],[x+side*56,y-7]];
        line('wings',arrow,19,black);
        line('wings',arrow,8,pop);
      }
    }
    strokesOf('keyline',nib+(tag?5:12),black,0,0);
    for (const letter of letters) {
      if (!tag) for (const points of letter) line('letters',points,nib+9,black);
      for (const points of letter) line('letters',points,nib,paint);
      if (!tag) {
        const [x,y] = letter.flat().reduce((a,b)=>a[1]<b[1]?a:b);
        line('gloss',[[x-6,y-nib*.19],[x-3,y-nib*.31],[x+2,y-nib*.32]],3.4,white);
      }
    }
    for (const [x,y] of [[span*.68,-18],[-24,24],[span+15,88]]) {
      line('stars',[[x-8,y],[x+8,y]],3,white);
      line('stars',[[x,y-11],[x,y+11]],3,white);
    }
  }
  for (const s of strokes) {
    check(s && (s.d===undefined)!==(s.points===undefined),'choose either points or d per stroke');
    const points=s.d===undefined?s.points:readStroke(s.d);
    check(Array.isArray(points) && points.length>=2 && points.length<=80 &&
      points.every(p=>Array.isArray(p) && p.length===2 && p.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)) &&
      Number.isFinite(s.width) && s.width>=.1 && s.width<=300 && hex(s.color),'invalid stroke points, width or color');
    line('custom',points,s.width,s.color);
  }
  const lo = [Infinity,Infinity], hi = [-Infinity,-Infinity];
  for (const p of paths) for (const point of p.points) for (const k of [0,1]) {
    lo[k] = Math.min(lo[k],point[k]-p.width/2);
    hi[k] = Math.max(hi[k],point[k]+p.width/2);
  }
  const width = Math.ceil(hi[0]-lo[0]+4), height = Math.ceil(hi[1]-lo[1]+4);
  return { paths, title: words || 'Mural', viewBox: [lo[0]-2,lo[1]-2,width,height].map(round) };
}

export function graffitiSvg(spec) {
  const {title, paths, viewBox} = paintGraffiti(spec);
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(' ')}" width="${viewBox[2]}" height="${viewBox[3]}" fill="none" stroke-linecap="round" stroke-linejoin="round">`,`<title>${title}</title>`];
  let group;
  for (const p of paths) {
    if (p.group!==group) {
      if (group) out.push('</g>');
      group=p.group;
      out.push(`<g data-layer="${group}">`);
    }
    out.push(`  <path stroke="${p.color}" stroke-width="${p.width}" d="M${p.points.map(pt=>pt.join(' ')).join(' L')}"/>`);
  }
  return [...out,'</g>','</svg>',''].join('\n');
}
