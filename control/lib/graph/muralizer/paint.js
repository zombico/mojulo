// Flat colour stencils. Each stamp is convex so a triangle fan reproduces
// the SVG silhouette exactly, including mirrored and rotated stamps.
export const palettes = {
  dusk:['#342353','#744497','#ec4864','#ffac39','#ffedbf','#161733','#13b8ad'],
  tide:['#104159','#1b7483','#ff7050','#ffca55','#fff0d6','#101d37','#59d6b4'],
  ink:['#e7cbb0','#ba8783','#d64139','#f69e48','#fff4d9','#202238','#557874']
};

function check(ok, message) {
  if (!ok) throw new Error('muralizer: '+message);
}

export function paintMural(spec={}) {
  check(spec && typeof spec==='object' && !Array.isArray(spec),'expected a recipe');
  const {subject='heron', palette='tide', seed=1, mirror=false, scenery=true, shapes=[]}=spec;
  check(['heron','fox','lotus','none'].includes(subject),'unknown subject');
  check(Number.isSafeInteger(seed) && typeof mirror==='boolean' && typeof scenery==='boolean','invalid seed or switch');
  const hex=c=>typeof c==='string' && /^#[a-f0-9]{6}$/i.test(c);
  const colors=typeof palette==='string' && Object.hasOwn(palettes,palette)?palettes[palette]:palette;
  check(Array.isArray(colors) && colors.length===7 && Array.from(colors).every(hex),'expected seven hex colours');
  check(Array.isArray(shapes) && shapes.length<=128,'expected up to 128 shapes');
  const [sky,haze,hot,gold,light,ink,jade]=colors;
  let state=seed>>>0;
  const rand=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const stamps=[];
  let layer='sky';
  function stamp(fill,points) {
    stamps.push({layer,fill,points:points.map(([x,y])=>[+(mirror?1200-x:x).toFixed(3),+y.toFixed(3)])});
  }
  function poly(fill,...xy) {
    stamp(fill,Array.from({length:xy.length/2},(_,i)=>xy.slice(i*2,i*2+2)));
  }
  function oval(fill,x,y,w,h=w,angle=0,n=24) {
    const c=Math.cos(angle),s=Math.sin(angle);
    stamp(fill,Array.from({length:n},(_,i)=>{
      const t=i*2*Math.PI/n,u=w*Math.cos(t),v=h*Math.sin(t);
      return [x+c*u-s*v,y+s*u+c*v];
    }));
  }
  function leaf(fill,x,y,dx,dy,r) {
    const d=Math.hypot(dx,dy), a=-dy*r/d,b=dx*r/d;
    stamp(fill,[[0,0],[.32,1],[.68,.77],[1,0],[.68,-.77],[.32,-1]].map(([t,k])=>[x+dx*t+a*k,y+dy*t+b*k]));
  }
  if (scenery) {
    poly(sky,0,0,1200,0,1200,500,0,500);
    const sun=subject==='heron'?695:600;
    oval(hot,sun,218,200,200,0,64);
    oval(gold,sun,218,181,181,0,64);
    for (let i=0;i<16;i++) {
      const x=110+rand()*980,y=45+rand()*205;
      oval(i%3?haze:light,x,y,30+rand()*77,2+rand()*4,0,12);
    }
    for(let i=0;i<32;i++){
      const x=12+rand()*1176,y=12+rand()*210,r=2+rand()*3;
      oval(light,x,y,r,r,0,8);
      if(i%5===0){
        leaf(light,x,y-12,0,24,3);
        leaf(light,x-10,y,20,0,2);
      }
    }
    layer='hills';
    for(const [color,base] of [[haze,320],[ink,378]]) {
      poly(color,0,base-15,1200,base-15,1200,400,0,400);
      for(let x=0;x<1200;x+=200) {
        const peak=x+2+rand()*168,y=base-80-rand()*90;
        const l=Math.max(0,x-130),r=Math.min(1200,x+370);
        poly(color,l,base,peak,y,r,base);
        poly(color===ink?jade:hot,l,base,peak,y,Math.max(l+1,peak-34),base);
      }
    }
    layer='water';
    poly(jade,0,378,1200,378,1200,500,0,500);
    for(let i=0;i<52;i++) {
      const x=90+rand()*1020,y=384+rand()*108;
      leaf(Math.abs(x-sun)<150?gold:i%2?sky:light,x-80,y,55+rand()*110,0,1+rand()*4);
    }
  }
  layer=subject;
  if(subject==='heron') {
    // Swept crest, bent neck and a fan of long flight feathers.
    poly(ink,600,95,751,130,700,163,530,191);
    poly(light,514,124,713,115,666,142);
    poly(ink,560,309,646,137,704,152,660,339);
    poly(light,586,280,660,129,701,145,659,294);
    poly(jade,580,278,682,135,618,288);
    oval(ink,701,133,65,43,-.15);
    oval(light,703,128,57,32,-.15);
    poly(ink,690,129,751,115,965,145,743,156);
    poly(gold,745,125,953,144,761,142);
    poly(hot,751,143,930,144,748,153);
    oval(ink,720,128,16); oval(gold,720,128,10); oval(ink,723,127,6); oval(light,726,124,2);
    for(const y of [390,425]) {
      poly(ink,519,319,542,320,301,y);
      poly(gold,509,321,523,322,307,y-1);
    }
    oval(ink,561,310,180,73,-.04);
    oval(light,578,301,154,61);
    for(let i=0;i<8;i++){
      const dx=-275-i*23,dy=-249+i*43;
      leaf(ink,625,319,dx,dy,64);
      leaf(i%2?jade:light,614,314,dx+32,dy+8,46);
      leaf(i%2?sky:haze,608,313,dx+77,dy+7,24);
    }
    for(let i=0;i<6;i++) leaf(i%2?gold:hot,636,317,-145-i*11,-106+i*28,22);
    leaf(light,665,237,73,124,28);
    leaf(ink,680,286,60,83,12);
  }
  if(subject==='fox'){
    for(const side of [-1,1]){
      const p=(color,...xy)=>poly(color,...xy.map((v,i)=>i%2?v:600+side*v));
      p(ink,60,154,226,39,193,251);
      p(hot,86,157,212,67,181,237);
      p(ink,117,172,196,96,168,230);
      p(ink,0,91,148,143,268,269,0,444);
      p(hot,0,102,139,151,243,263,0,423);
      p(gold,0,102,142,159,0,350);
      p(light,0,388,128,244,247,267,0,425);
      p(light,129,241,213,229,163,270,88,295);
      p(ink,28,231,170,203,116,257,66,255);
      p(jade,52,235,140,219,110,246,78,247);
      oval(ink,600+side*93,235,8,13);
      oval(light,600+side*98,230,4);
      p(ink,0,396,0,337,35,378);
      p(hot,0,155,61,194,0,313);
      for(let i=0;i<3;i++) p(ink,67+i*18,301,84+i*18,292,80+i*18,301);
    }
    poly(ink,544,343,600,325,656,343,600,389);
    poly(sky,557,345,600,334,637,345);
    leaf(light,600,120,0,113,20);
    oval(ink,600,162,12);
  }
  if(subject==='lotus') {
    for(let i=0;i<28;i++){
      const t=i*Math.PI/14;
      leaf(i%2?hot:light,600,250,333*Math.cos(t),219*Math.sin(t),10);
    }
    for(let i=6;i>=0;i--) for(const dir of i?[1,-1]:[1]){
      const t=i*.26,dx=dir*285*Math.sin(t),dy=-290*Math.cos(t)-i*9;
      for (const [f,k,w] of [[ink,1,64],[i%2?hot:light,.94,54],[i%2?gold:hot,.78,33],[ink,.56,10]])
        leaf(f,600,369,dx*k,dy*k,w);
    }
    for(const dir of [-1,1]){
      leaf(ink,600,378,dir*234,10,37);
      leaf(jade,600,379,dir*207,10,23);
    }
    oval(ink,600,332,46); oval(gold,600,332,36); oval(hot,600,332,22);
    leaf(light,600,302,0,60,12);
  }
  if (scenery) {
    layer='garden';
    for(const side of [1,-1]){
      const x=side===1?0:1200;
      poly(ink,x,500,x,325,x+side*410,500);
      for(let i=0;i<9;i++){
        const u=x+side*(22+i*38),dx=side*(30+rand()*130),dy=-70-(9-i)*(18+rand()*19);
        leaf(ink,u,480,dx,dy,29);
        leaf(i%3?jade:hot,u,474,dx*.95,dy*.92,21);
        leaf(ink,u,476,dx*.89,dy*.78,5);
      }
      for(let i=0;i<9;i++) oval(i%3?gold:light,x+side*(22+rand()*250),454-rand()*85,4+rand()*8);
    }
  }
  layer='custom';
  for (const shape of shapes) {
    const {fill,points}=shape??{};
    check(hex(fill) && Array.isArray(points) && points.length>=3 && points.length<=32 &&
      points.every(p=>Array.isArray(p) && p.length===2 && p.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=[1200,500][i])),'invalid polygon');
    let sign;
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i], [u,v]=points[(i+1)%points.length];
      for(const [a,b] of points){
        const turn=Math.sign((u-x)*(b-y)-(v-y)*(a-x));
        if(turn) sign??=turn;
        check(!turn || turn===sign,'use convex polygons');
      }
    }
    check(sign && new Set(points.map(p=>p.join())).size===points.length,'degenerate polygon');
    stamp(fill,points);
  }
  check(stamps.length,'empty mural');
  return stamps;
}

export function muralSvg(spec) {
  const out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" width="1200" height="500">'];
  let last;
  for(const {layer,fill,points} of paintMural(spec)){
    if(last!==layer){
      if(last) out.push('</g>');
      out.push('<g data-layer="'+layer+'">');
      last=layer;
    }
    out.push('  <polygon fill="'+fill+'" points="'+points.join(' ')+'"/>');
  }
  return [...out,'</g>','</svg>',''].join('\n');
}
