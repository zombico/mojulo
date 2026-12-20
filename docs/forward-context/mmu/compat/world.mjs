// Independent column model. Integer clock, millimetre anchors and a region bit mask.
// Keep the native state private. Only the adapter uses Mandala field names.
import {readFileSync} from 'node:fs';
export const spec=JSON.parse(readFileSync(new URL('contract.json',import.meta.url)));
const point=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=-24&&x<24&&z>=-24&&z<24;
const cell=(x,z)=>Math.floor((x+24)*2)+96*Math.floor((z+24)*2);
const center=i=>[(i%96)*500-23750,Math.floor(i/96)*500-23750];
const bit=z=>z<0?2:1;
const covered=(s,x,z)=>x>=s.e-3000&&x<s.e+3000&&z>=s.s-2500&&z<s.s+2500;
const exposed=(s,i)=>{const [x,z]=center(i);return Boolean(s.sky&bit(z))&&!covered(s,x,z)};
const requireValid=b=>{if(!b)throw Error('unsupported operation')};
function hydrate(save){
 requireValid(save.version===1&&save.grid.n===96&&save.grid.l===.5&&save.grid.d.length===9216);
 requireValid(spec.anchors.some(([x,z])=>x===save.pavilion.x&&z===save.pavilion.z));
 return {ms:save.tick*50,e:save.pavilion.x*1000,s:save.pavilion.z*1000,
  sky:+save.regions.coast.rain+2*save.regions.inland.rain,
  compliance:[save.regions.coast.soft,save.regions.inland.soft],
  water:Float64Array.from(save.grid.d,n=>n*1e6),
  wet:Float64Array.from(save.grid.W),foot:save.player.T,marks:structuredClone(save.marks)};
}
function step(s){
 s.ms+=50;
 for(let i=0;i<9216;i++){
   if(exposed(s,i)){s.water[i]+=150;s.wet[i]=Math.min(.95,s.wet[i]+.024)}
   else s.wet[i]=Math.max(0,s.wet[i]-.05/24);
 }
 s.foot=Math.max(0,s.foot-.01);
 s.marks=s.marks.filter(m=>(m.left-=.05/(m.transfer?9:exposed(s,cell(m.x,m.z))?16:m.life))>0);
}
export function columns(save){
 let s=hydrate(save);
 const stone=Uint8Array.from(save.grid.material,m=>+(m==='stone'));
 const clay=Float64Array.from(save.grid.clay);
 function applyOne(v,o){
   const {op,x,z,region}=o;
   if(op==='rain'||op==='soft'){
     requireValid(['coast','inland'].includes(region));
     const ix=+(region==='inland'),mask=1<<ix;
     if(op==='rain'){
       requireValid(typeof o.on==='boolean');
       v.sky=o.on?v.sky|mask:v.sky&~mask;
     }else{
       requireValid(Number.isFinite(o.value)&&o.value>=0&&o.value<=1);
       v.compliance[ix]=o.value;
     }
   }else if(op==='wait'){
     requireValid(Number.isInteger(o.ticks)&&o.ticks>0&&o.ticks<=12000);
     for(let i=0;i<o.ticks;i++)step(v);
   }else if(op==='move'){
     requireValid(o.id==='pavilion'&&spec.anchors.some(([a,b])=>x===a&&z===b));
     v.e=x*1000;v.s=z*1000;
   }else{
     requireValid(point(x,z));
     const i=cell(x,z);
     if(op==='pour'){
       requireValid(Number.isFinite(o.volume)&&o.volume>0&&o.volume<=10);
       v.water[i]+=4e6*o.volume;
     }else if(op==='boot'){
       if(v.water[i]>20000){v.foot=1;return}
       const m=Math.max(0,v.wet[i]-.26*(1-clay[i]));
       const p=stone[i]?0:m*v.compliance[+(z<0)],k=.7*v.foot;
       v.foot*=.8;
       if(Math.max(p,k)>=.09)v.marks.push({x,z,transfer:k>p,life:Math.max(.1,24*m),left:1});
       if(v.marks.length>32)v.marks.shift();
     }else requireValid(false);
   }
 }
 return {
  apply(ops){
    const next=structuredClone(s);
    try{requireValid(Array.isArray(ops)&&ops.length);for(const o of ops)applyOne(next,o)}
    catch(e){if(e.message!=='unsupported operation')throw e;return {ok:false}}
    s=next;return {ok:true};
  },
  advance(ticks){applyOne(s,{op:'wait',ticks})},
  state(){return {tick:s.ms/50,pavilion:{x:s.e/1000,z:s.s/1000},player:{T:s.foot},marks:structuredClone(s.marks)}},
  sample(x,z){
    if(!point(x,z))return null;
    const i=cell(x,z);
    return {rain:exposed(s,i),cover:covered(s,x*1000,z*1000),material:stone[i]?'stone':'sand',
     softness:stone[i]?0:s.compliance[+(z<0)],wetness:s.wet[i],depth:s.water[i]/1e6};
  }
 };
}
