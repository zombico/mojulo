// A local material witness in metres. Browser and headless probes use this same closure.
// Adapted from 1228b/earth-07 patch.cpp and earth-08 events.h. No images or biome IDs.
export function earthField(options, N = 768) {
  const {seed, moisture, softness, warmth, slope, cover, stones} = options;
  const size=4.2, ds=size/N, length=N*N;
  const floats=()=>new Float32Array(length);
  const height=floats(), wet=floats(), red=floats(), green=floats(), blue=floats();
  const hard=new Uint8Array(length), water=floats(), growth=floats();
  const {abs,max,min,hypot,sin,cos,floor,imul,sqrt}=Math;
  const sat=x=>max(0,min(1,x)), smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
  function rnd(i,j,s=0){
    let h=imul(i,0x8da6b343)^imul(j,0xd8163841)^imul(seed+s,0xcb1ab31f);
    h=imul(h^(h>>>16),0x7feb352d);h=imul(h^(h>>>15),0x846ca68b);
    return ((h^(h>>>16))>>>8)/16777216;
  }
  function noise(x,y,d,s){
    x=x/d+.241;y=y/d-.361;
    const i=floor(x),j=floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);
    return (rnd(i,j,s)*(1-u)+rnd(i+1,j,s)*u)*(1-v)+(rnd(i,j+1,s)*(1-u)+rnd(i+1,j+1,s)*u)*v-.5;
  }
  function fb(x,y,d,s,n){
    let a=1,z=0;
    for(let k=0;k<n;k++){z+=a*noise(x,y,d,s+k*91);a*=.57;d*=.49}
    return z;
  }
  const coord=i=>(i-N/2)*ds, pix=x=>max(0,min(N-1,Math.round(x/ds+N/2))), at=(x,y)=>pix(x)+N*pix(y);
  function around(x,y,r,call){
    const x0=pix(x-r),x1=pix(x+r),y0=pix(y-r),y1=pix(y+r);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)call(i+N*j,coord(i)-x,coord(j)-y,i,j);
  }
  function dye(k,r,g,b,w){
    red[k]+=(r-red[k])*w;green[k]+=(g-green[k])*w;blue[k]+=(b-blue[k])*w;
  }
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=j*N+i,x=coord(i),y=coord(j);
    const m=fb(x,y,.68,11,5),r=fb(x,y,.12,51,4),s=fb(x,y,.021,46,2),g=rnd(i,j,39)-.5;
    const plant=smooth(-.22,.42,fb(x,y,.48,77,4))*cover;
    height[k]=.056*m+.012*r+.003*s+.0009*g+slope*y+.042*plant;
    wet[k]=sat(moisture-.26*m+.12*r);
    const t=1+.22*r+.22*s+.18*g+.45*m;
    red[k]=(115+100*warmth)*t;green[k]=(85+62*warmth)*t;blue[k]=(56+27*warmth)*t;
    growth[k]=plant;dye(k,93*t,113*t,43*t,plant);
  }
  function stone(x,y,R,id){
    const h=height[at(x,y)],a=6.28*rnd(id,30),u=cos(a),v=sin(a);
    const rise=R*(.3+.45*rnd(id,17)),aspect=1+.7*rnd(id,39),tone=67+117*rnd(id,23);
    around(x,y,R*1.25,(k,X,Y,i,j)=>{
      const p=(X*u+Y*v)/R,q=(Y*u-X*v)*aspect/R,grain=rnd(i,j,17)-.5;
      const d=p*p+q*q+.23*p*q+.19*q*p*p+.39*fb(p,q,.56,id,3);
      if(d>1)return;
      const z=h+rise*(1-.62*d-.35*d*d+.05*grain);
      if(z<height[k])return;
      height[k]=z;hard[k]=1;growth[k]=0;
      const c=tone*(1+.24*grain+.36*fb(X,Y,.028,id,3));
      dye(k,c*(1+.26*warmth),c*.94,c*(.97-.32*warmth),1);
    });
  }
  for(let i=0;i<stones*1400;i++){
    const x=size*(rnd(i,11)-.5),y=size*(rnd(i,43)-.5);
    const r=i<stones*9?.07+.14*rnd(i,37):.005+.041*rnd(i,25)**4;
    if(r>.05&&abs(x)<.27)continue;
    stone(x,y,r,i);
  }
  const plants=[];
  // A branch's sampled ridges affect height, colour and resistance. Debris advects until a sill catches it.
  function fall(){
    const start=.75*(rnd(3,9)-.5);
    let stop=.62;
    while(stop>-.16&&!hard[at(start,stop)])stop-=ds;
    function limb(x0,y0,x1,y1,radius,bend,id){
    const base=height[at(x0,y0)]+radius*.22;
    const end=height[at(x1,y1)]+radius*.12;
    const len=hypot(x1-x0,y1-y0),nx=(y0-y1)/len,ny=(x1-x0)/len;
    const steps=Math.ceil(len/ds*2);
    for(let i=0;i<steps;i++){
      const t=i/steps,curve=bend*sin(t*12)*sin(t*3.14);
      const x=x0+(x1-x0)*t+nx*curve,y=y0+(y1-y0)*t+ny*curve;
      const r=radius*(1-.55*t)*(.97+.07*sin(t*22));
      for(let a=-1;a<=1;a+=ds/r*.56){
        const k=at(x+nx*a*r,y+ny*a*r),p=fb(t,a,.34,317+id,3);
        const ridge=sin(57*a+3*sin(14*t)+12*p+1.8*fb(t,a,.17,id,3));
        if(abs(a)>.94+.14*p+.036*ridge||t>.966+.078*p+.02*ridge)continue;
        const top=base+(end-base)*t+r*(sqrt(1-a*a)+.07*p+.031*ridge)+.003;
        if(top<=height[k])continue;
        hard[k]=2;growth[k]=0;height[k]=top;
        const shade=.87+.55*p+.32*ridge+.3*rnd(i,k);
        dye(k,113*shade,65*shade,34*shade,1);
      }
    }
    }
    limb(start-.63,stop+.11,start+.63,stop-.21,.091,.038,0);
    limb(start-.1,stop-.086,start+.135,stop-.42,.051,.018,5);
    limb(start+.18,stop-.095,start+.48,stop+.12,.042,.016,11);
    for(let i=0;i<480;i++){
      const x=rnd(i,81)*2-1;let y=.84;
      while(y>-.8&&!hard[at(x,y)]&&height[at(x,y)]-height[at(x,y+.02)]<.017)y-=ds;
      if(y>-.8)plants.push([x,y+.03+.15*rnd(i,9)**2,1,i]);
    }
  }
  function rain(){
    let mid=0;
    const cut=floats();
    for(let j=N-1;j>=0;j--){
      const y=coord(j);let best=Infinity,choice=mid;
      for(let v=-3;v<=3;v++){
        const x=mid+v*ds,k=at(x,y),cost=height[k]+.00028*v*v+.47*(x-.16*sin(y*4))**2;
        if(cost<best){best=cost;choice=x}
      }
      mid=choice;
      const r=.082+.047*noise(0,y,.31,41)+.02*noise(.1,y,.08,66);
      for(let i=pix(mid-.24);i<=pix(mid+.24);i++){
        const k=j*N+i;if(hard[k])continue;
        const u=abs((coord(i)-mid)/r+.35*fb(coord(i),y,.054,7,3)),e=smooth(1.33,.52,u);
        const rim=smooth(.68,1.28,u)*smooth(1.76,1.19,u);
        cut[k]=e;height[k]+=.009*rim-.026*e;
        wet[k]=max(wet[k],.92*e);water[k]=.6*smooth(.62,.14,u);
        dye(k,195,135,76,e*.62);growth[k]*=1-e;
      }
    }
    for(let i=0;i<4200;i++){
      const x=rnd(i,13)-.5,y=4*rnd(i,88)-2,e=cut[at(x,y)];
      if(e>.18&&e<.94)stone(x,y,.005+.025*rnd(i,85)**4,i);
    }
  }
  // Left to right exposure. The same cast of stones determines the wake.
  function wind(){
    for(let j=0;j<N;j++){
      let crest=-10;
      for(let i=0;i<N;i++){
        const k=i+N*j,x=coord(i),y=coord(j);
        crest=max(height[k],crest-.115*ds);if(hard[k])continue;
        const w=sat((crest-height[k])*17),b=fb(x,y,.115,14,3);
        const ripple=sin(78*x+35*y+1.95*b-6*w+4*sin(y*6+x)+10*fb(x,y,.49,63,4));
        height[k]+=.038*w+.004*ripple*(1-w);
        dye(k,246,187,109,.63*w);if(w>.6&&rnd(i,j,173)<.003)plants.push([x,y,2,k]);
      }
    }
  }
  function retreat(){
    // Keep the bed under the water. A 13 mm former strandline deposits grains
    // on the band above the low water plane, never across the whole dry bank.
    for(let k=0;k<length;k++){
      const h=height[k];
      if(h<0){water[k]=sat(-h*70);growth[k]=0;continue}
      if(hard[k]||h>.013)continue;
      wet[k]=max(wet[k],.97);
      if(h>.009&&rnd(k,119)<.024)plants.push([coord(k%N),coord(floor(k/N)),1,k]);
    }
    for(let i=0;i<42000;i++){
      const x=size*(rnd(i,109)-.5),y=size*(rnd(i,172)-.5),k=at(x,y);
      if(!hard[k]&&abs(height[k]-.013)<.004)stone(x,y,.002+.009*rnd(i,976)**2,i);
    }
  }
  function dry(){
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const k=i+j*N,depth=.035-height[k];
      if(hard[k]||height[k]<=0||depth<=0)continue;
      height[k]+=min(.016,depth*.68);
      const dry=smooth(.0001,.007,height[k]-.016)*smooth(0,.004,depth);
      const x=coord(i)/.111+.24*fb(coord(i),coord(j),.064,8,3),y=coord(j)/.111+.17*noise(coord(i),coord(j),.023,4);
      let a=8,b=8;
      for(let u=floor(x)-1;u<=floor(x)+1;u++)for(let v=floor(y)-1;v<=floor(y)+1;v++){
        const d=(x-u-rnd(u,v,36))**2+(y-v-rnd(u,v,55))**2;
        if(d<a){b=a;a=d}else b=min(b,d);
      }
      const edge=sqrt(b)-sqrt(a),split=smooth(.078,.008,edge)*dry;
      height[k]+=.0016*dry*smooth(.24,.065,edge)-.003*split;
      wet[k]=1-dry;
      const scale=(.94+.18*rnd(i,j,13))*(1-.72*split);
      dye(k,(92+85*dry)*scale,(67+64*dry)*scale,(49+34*dry)*scale,smooth(0,.006,depth));
      growth[k]*=wet[k];
    }
  }
  function colonize(){
    for(let k=0;k<length;k++){
      if(hard[k]||water[k]>.2)continue;
      let shelter=0;
      for(const stride of [1,-1,N,-N]){
        for(let d=1;d*ds<.125;d+=3){
          const p=k+d*stride;
          if(abs(stride)===1&&floor(k/N)!==floor(p/N))break;
          if(hard[p]&&height[p]>height[k]+.011){shelter=max(shelter,1-d*ds/.125);break}
        }
      }
      const lush=shelter*(.28+.72*wet[k])*(.6+.4*rnd(k,55));
      growth[k]=max(growth[k],lush);dye(k,104,135,36,lush);
      height[k]+=.012*lush;
    }
  }
  const events={fall,rain,wind,retreat,dry,colonize};
  for(const action of options.history)events[action]();
  for(let i=0;i<23000;i++){
    const x=(rnd(i,459)-.5)*4.16,y=(rnd(i,922)-.5)*4.16,k=at(x,y);
    if(!hard[k]&&water[k]<.1&&rnd(i,87)<growth[k]**2)plants.push([x,y,0,i]);
  }
  // EARTH 07. A 288 mm sole with 27 mm tread. Keep hard, submerged and unloaded cells intact.
  // Digital Sand 04 transfer in registered opposing sole cells. Wetness is an
  // illustrative contact reservoir. Each transaction conserves integer units.
  const film=Uint16Array.from(wet,v=>Math.round(v*65535));
  const soles=[new Uint16Array(80*80),new Uint16Array(80*80)];
  function balance(){
    let ground=0,boots=0;
    for(const v of film)ground+=v;
    for(const sole of soles)for(const v of sole)boots+=v;
    return {ground,boots,total:ground+boots};
  }
  function press(x,y,angle=0,load=1,side=1){
    let down=0,up=0,area=0,picked=0,left=0;
    const sole=soles[side<0?0:1];
    const ca=cos(angle),sa=sin(angle);
    around(x,y,.18,(k,X,Y)=>{
      if(hard[k]||water[k]>.8||!softness||!load)return;
      let u=ca*X-sa*Y;
      const l=sa*X+ca*Y,m=fb(X,Y,.009,21,3);
      const width=.054+.006*sin(l*29)-.012*smooth(.04,.005,abs(l+.032));
      if(l<.009&&l>-.08)u+=side*.007*sin((l+.08)*35);
      const edge=min(width-abs(u),.054-hypot(u,max(0,abs(l)-.09)))+.0032*m;
      const foot=smooth(-.003,.002,edge),lip=smooth(-.016,-.002,edge)*(1-foot);
      if(!foot&&!lip)return;
      const v=l-.48*abs(u)-.014,ridge=abs(v-.027*Math.round(v/.027));
      const tread=foot*max(smooth(.009,.004,ridge)*smooth(.001,.006,abs(u)),smooth(.007,.003,edge))*
        smooth(.002,.012,abs(l+.051))*smooth(-.48,-.075,fb(x+X,y+Y,.031,215,4)+.12);
      const a=load*softness*(.86+.17*fb(X,Y,.068,219,3)+.12*m);
      const dz=a*(.0021*lip-.004*foot-.0054*tread);
      height[k]+=dz;
      const cell=40+Math.round(u/ds)+80*(40+Math.round(l/ds));
      const flow=Math.trunc((film[k]-sole[cell])*load*(.13*foot+.37*tread));
      film[k]-=flow;sole[cell]+=flow;
      picked+=max(flow,0);left+=max(-flow,0);
      wet[k]=film[k]/65535;
      dye(k,0,0,0,sat(a*(.146*foot+.196*tread)));growth[k]*=1-foot;
      down=max(down,-dz);up=max(up,dz);if(dz<-.0001)area++;
    });
    return {x,y,angle,load,side,picked,left,depthMM:down*1000,rimMM:up*1000,loweredCM2:area*ds*ds*1e4};
  }
  return {N,ds,coord,at,height,wet,water,red,green,blue,growth,hard,plants,press,balance};
}
