// The existing states player supports up to eight distinct settings.
const bands = ['lower_primary','upper_primary','middle','secondary','undergrad','professional'];
const defaults = {
  projectile: ['Compare the horizontal ranges and flight times of two launches.', 'Watch where the ball lands and how long it stays in the air.'],
  interference: ['Relate slit separation to the spacing of bright peaks in sin θ.', 'Look for bright bands. Do they move closer together as the openings move apart?'],
  lensing: ['Relate lens mass to the angle between two images of a single beacon.', 'Track the two images of one beacon. Measure the gap in the notebook.'],
  pulsar: ['Compare peak alignment at different viewing angles.', 'Check how closely a magnetic pole points toward the observer during one turn.'],
};
export function planLesson(input, lab, values) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(k=>!['band','minutes','objective','className'].includes(k)))
    throw Error('lesson accepts band, minutes, objective and className.');
  const {band='secondary',minutes=30,objective=defaults[lab][0],className='Science'}=input;
  if (!bands.includes(band)) throw Error('Unknown learner band. Choose '+bands.join(', '));
  if (!Number.isInteger(minutes) || minutes<5 || minutes>240) throw Error('Use 5–240 whole minutes for the lesson.');
  if (values.length>8) throw Error('The exhibit supports up to eight runs. Choose 2–8 for a lesson.');
  for(const text of [className,objective]) if(typeof text!=='string'||!text.trim()||text.length>240||/[\r\n]/.test(text))
    throw Error('Supply a class name and objective of 1–240 characters each.');
  const warm=Math.max(1,Math.round(.15*minutes)), explain=Math.max(1,Math.round(.25*minutes)), exit=Math.max(1,Math.round(.15*minutes));
  return {band,minutes,objective:objective.trim(),className:className.trim(),prompt:defaults[lab][1],
    stages:[warm,minutes-warm-explain-exit,explain,exit]};
}
