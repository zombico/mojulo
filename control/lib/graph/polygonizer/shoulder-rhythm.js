// Shared Vajra shoulder rhythm, in degrees. The Sand sampler embeds this
// function in its standalone viewer, so keep it independent of module state.
export function shoulderRhythm(raise){
 const active=Math.max(0,raise-30);
 return {clavicle:Math.min(25,active/3),scapula:Math.min(60,active*.4),inner:.375};
}
