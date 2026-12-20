import fs from 'node:fs';
const load=id=>JSON.parse(fs.readFileSync(new URL('../resolve19/'+id+'.json',import.meta.url)));
const runs=load('integration'),water=load('water'),bed=load('bed');
function redundant(){
 const profiles={};
 function add(name,requires,provides){
 profiles[name+'/1']={requires:requires.map(x=>x+'/1'),provides,excludes:[]};
 }
 add('bus',[],['point']);add('sensor',[],['sample']);add('clock',[],['tick']);
 add('recorder',['sensor','clock'],['history']);add('archive',['bus'],['history']);
 add('audit',['recorder'],['receipt']);add('snapshot',['bus'],['history','receipt']);
 add('signer',['archive'],['receipt']);
 const cat={schema:'mojulo-capabilities/1',core:'mojulo/1',revision:'lab.1',addressProfile:'bus/1',profiles,operations:{},witnesses:{}};
 const description={ok:true,revision:0,value:{core:cat.core,profiles:Object.keys(profiles),resource:{address:'bus/1'}}};
 return {name:'Redundant bus',cat,description,synthetic:true,goals:{'History + receipt':{facts:['history','receipt']},History:{facts:['history']},Receipt:{facts:['receipt']}}};
}
function fixture(i,name,cat,more){
 const record=runs[i],description=record.description;
 const goals={};
 for(const id of Object.keys(cat.witnesses).reverse())goals[id]={witnesses:[id],...(cat===bed&&['residual/1','compression/1'].includes(id)?{tickMs:50}:{})};
 for(const id of Object.keys(cat.operations))goals[id]={operations:[id]};
 return {name,cat,description,record,goals:{...goals,...more}};
}
export const boards=[redundant(),...['Retaining bed','Recovering bed','Bed · false claim'].map((n,i)=>fixture(7+i*2,n,bed)),
 ...['Mandala','Water · false claim','Local columns'].map((n,i)=>fixture(1+i*2,n,water,{'Gauge pair':{operations:['depth','pour','wait']}}))];
