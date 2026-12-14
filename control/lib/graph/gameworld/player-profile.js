// Opt in once on the gameworld. Movement supplies defaults. Each other
// department may be selected or returned to the ordinary yard independently.
const clip={type:'string',minLength:1};
const stance={type:'object',properties:{idle:clip,walk:clip},required:['idle','walk'],additionalProperties:false};
export const playerSchema={
  type:'object',additionalProperties:false,minProperties:1,
  description:'Infiltration levels only. The operative movement preset defaults to all three assists. Use default to opt out per department.',
  properties:{
    movement:{enum:['default','stealth-operative']},
    camera:{enum:['default','tactical-follow']},
    traversal:{enum:['default','grounded']},
    performance:{enum:['default','paired-contact']},
    guards:{type:'object',additionalProperties:clip,description:'Map guard wears names to existing hero sketch refs.'},
    clips:{type:'object',additionalProperties:false,properties:{
      vault:clip,roll:clip,climb:clip,toss:clip,crouch:stance,prone:stance,stunt:{type:'boolean'}
    },description:'Optional mappings to clips already minted on the adopted hero.'}
  }
};
export function readPlayer(value) {
  function check(v,s,path){
    const bad=()=>{throw Error('gameworld: invalid '+path+(s.enum?' ('+s.enum.join(', ')+')':''))};
    if(s.enum){ if(!s.enum.includes(v)) bad(); return; }
    if(s.type==='object'){
      if(!v || typeof v!=='object'||Array.isArray(v)||Object.keys(v).length<s.minProperties) bad();
      for(const k of s.required||[]) if(!Object.hasOwn(v,k)) throw Error('gameworld: missing '+path+'.'+k);
      for(const [k,x] of Object.entries(v)){
        const field=Object.hasOwn(s.properties||{},k)?s.properties[k]:s.additionalProperties;
        if(!field || ['__proto__','constructor','prototype'].includes(k)) throw Error('gameworld: unknown '+path+'.'+k);
        check(x,field,path+'.'+k);
      }
    } else if(typeof v!==s.type || (s.type==='string'&&!v.trim())) bad();
  }
  check(value,playerSchema,'player');
  return structuredClone(value);
}
