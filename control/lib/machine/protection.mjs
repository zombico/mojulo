import {visible,readState} from './edition-outcomes.mjs';

export const spanLimit=8;
export const kindOf=source=>source.result.observe?'model':source.result.recipe.journey?'journey':'painting';

// A check is a projection of verified impact facts. Missing facts must
// never turn into a successful check. Names are labels, not object paths.
// Keep projected measurements identical to the owner's proposal vocabulary.
// A count is distinct from a pixel comparison or a raw checkpoint field.
const measurements=(kind,r)=>kind==='painting'?visible(r.report):kind==='journey'?readState(r.state):{};

export function validateProtection(kind,result,keep,box){
  if(box&&kind!=='painting')throw Error('Use box only for a painting.');
  if(kind==='painting'){
    if(box&&(box[0]+box[2]>result.report.w||box[1]+box[3]>result.report.h))
      throw Error('Keep the box inside the painting.');
    const counts=visible(result.report);
    if(keep.some(k=>!['canvasSize','image','box'].includes(k)&&!Object.hasOwn(counts,k))||keep.includes('box')!==Boolean(box))
      throw Error('Check visible.LAYER, canvasSize, image or box. Include the rectangle exactly when checking box.');
  }
  if(kind==='journey'){
    const fields=[...Object.keys(readState(result.state)),'world','rules','season','recording','appearance',...Object.keys(result.state).map(k=>'state.'+k)];
    if(keep.some(k=>!fields.includes(k)))throw Error('Check a journey fact or state.FIELD from the saved checkpoint.');
  }
}

export function protection(kind,result,keep,box){
  validateProtection(kind,result,keep,box);
  const latest=measurements(kind,result);
  const names=keep.filter(k=>Object.hasOwn(latest,k));
  const values=Object.fromEntries(names.map(k=>[k,latest[k]]));
  function compare(a,b,mark){
    if(!names.length)return;
    const before=measurements(kind,a),after=measurements(kind,b);
    for(const name of names){
      if(!Object.hasOwn(before,name)||!Object.hasOwn(after,name)||
          before[name]===undefined||after[name]===undefined)throw Error('Missing saved measurement.');
      if(before[name]===after[name])mark(name,'sameThisRun');
      else mark(name,'changed',{before:before[name],after:after[name]});
    }
  }
  const scope={
    model:'Every step of each saved comparison.',
    journey:'Saved checkpoints only. Appearance requires inspection.',
    painting:names.length?'Visible counts measure coverage only. A box compares RGBA pixels.':'Saved canvas and RGBA pixels within the requested scope.'
  };
  // Only adjacent comparisons share an image. Drop it when this read ends.
  let cached,decoded,scans=0;
  async function pixels(previous,current){
    const {decodePng}=await import('../graph/era/tone.js');
    function decode(source){
      const image=decodePng('data:image/png;base64,'+source.image.toString('base64'));
      const {w,h}=source.result.report;
      if(!image||image.W!==w||image.H!==h)throw Error('Cannot verify the saved painting dimensions.');
      return image.px;
    }
    const after=current.image===cached?decoded:decode(current);
    const before=decode(previous);
    cached=previous.image;
    decoded=before;
    scans++;
    const [left,top,width,height]=box;
    const stride=current.result.report.w;
    for(let y=top;y<top+height;y++){
      for(let x=left;x<left+width;x++){
        const i=4*(stride*y+x);
        if(before.readUInt32LE(i)!==after.readUInt32LE(i))
          return {pixel:[x,y],before:before.toString('hex',i,i+4),after:after.toString('hex',i,i+4)};
      }
    }
    return null;
  }
  function report(base,edits,groups){
    const {changed,inherit,sameThisRun,review}=groups;
    const count=Object.keys(changed).length;
    if(count+inherit.length+sameThisRun.length+review.length!==keep.length)
      throw Error('Missing evidence for a protected fact.');
    return {ok:true,form:'check',kind,base,edits,
      verdict:count?'changed':review.length?'unresolved':'unchanged',
      ...(names.length?{values}:{}),...(box?{box,pixelChecks:scans}:{}),...groups,scope:scope[kind]};
  }
  return {compare,pixels,report};
}
