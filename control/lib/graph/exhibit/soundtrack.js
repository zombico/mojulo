// One transport per guided exhibit. A stop change changes speech, never the music clock.
import { validateBeatsManifest, normalizeBeatsManifest } from '../beats/beats-manifest.js';
import { expandBeatsManifest } from '../beats/beats-authoring.js';
import { beatsFeatures, pagePatches } from '../beats/beats-features.js';
import { emitBeatsKernel } from '../beats/beats-kernel.js';
import { safeJson } from '../scene/emit-util.js';

const chords = {
  d:['D2','F3','A3','C4','E4'], b:['A#1','F3','A3','C4','D4'],
  f:['F2','F3','A3','C4','G4'], c:['C2','G3','C4','D4','E4'],
  g:['G2','G3','A#3','D4','F4'],
};
const palettes = {
  still:[64,'dbfc',['D5','F5','A5','C5','G5'],.19],
  tide:[76,'fcdg',['G4','D5','A4','C5','F5'],.32],
  dusk:[58,'gdcb',['D4','A4','C5','F4','G4'],.15],
};
function preset(id) {
  if (!Object.hasOwn(palettes,id)) throw Error('tour.soundtrack needs still, tide, dusk or an inline Beats recipe');
  const [bpm,sequence,table,gate]=palettes[id];
  return {kind:'beats-ambient',title:id,bpm,seed:71,
    progression:[...sequence].map(key=>({root:chords[key][0],chord:chords[key].slice(1)})),
    channels:[
      {name:'haze',role:'harmony',patch:'pad',trim:-8,chain:[{type:'reverb',wet:.24,decay:3}]},
      {name:'ground',role:'roots',patch:'pad',trim:-6},
      {name:'light',role:'melody',patch:'sinePluck',sequence:{table,gate},trim:-6,
        chain:[{type:'delay',time:'3/16',mix:.22,feedback:.28},{type:'reverb',wet:.29,decay:3}]}
    ]};
}
export function tourScore(spec) {
  const raw=typeof spec==='string' ? preset(spec) : spec;
  if (!['beats-ambient','beats-pattern','beats-composition'].includes(raw?.kind))
    throw Error('tour.soundtrack expects a music recipe');
  const check=validateBeatsManifest(raw);
  if (!check.ok) throw Error('tour.soundtrack '+check.errors.join(', '));
  const score=normalizeBeatsManifest(expandBeatsManifest(raw));
  if (score.kind==='beats-composition') score.loop=true;
  return score;
}
export function tourMusicScript(spec) {
  const score=tourScore(spec);
  return `
  const music = (() => {
    const K = (${emitBeatsKernel(beatsFeatures(score))})();
    const song=${safeJson(score)}, patches=${safeJson(pagePatches(score))};
    const btn=el('button','st snd','Music off');
    btn.setAttribute('aria-pressed','false');
    nv.appendChild(btn);
    let context,engine,output;
    function balance(){
      if (!output) return;
      const speaking=voiceEl && !voiceEl.paused && !voiceEl.ended;
      output.gain.setTargetAtTime(speaking ? .045 : .19, context.currentTime, speaking ? .045 : .28);
    }
    function off(){
      if (engine) engine.stop();
      if (context) context.close().catch(()=>{});
      context=engine=output=null;
      btn.textContent='Music off'; btn.setAttribute('aria-pressed','false');
    }
    btn.onclick=async()=>{
      if (context) { off(); return; }
      let current;
      try {
        current=context=new (window.AudioContext || window.webkitAudioContext)();
        await current.resume();
        if (current!==context) return;
        output=context.createGain(); output.gain.value=0;
        engine=K.createEngine(context,{analyser:output});
        balance();
        if (song.kind==='beats-pattern') engine.startPattern(song,patches);
        else if (song.kind==='beats-composition') engine.startComposition(song,patches);
        else engine.startAmbient(song,patches);
        btn.textContent='Music on'; btn.setAttribute('aria-pressed','true');
      } catch(err) { if (!context || current===context) { off(); btn.textContent='Retry music'; } }
    };
    window.addEventListener('pagehide',off);
    return balance;
  })();`;
}
