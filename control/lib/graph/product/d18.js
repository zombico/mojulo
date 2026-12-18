import { build } from '../fabricator/oem/yongkang.js';
import { blockMatter } from '../rupa/matter.js';
import { rotaryDrive } from './rotary.js';
import { thermalStep } from './thermal.js';
import { studyProduct } from './product.js';

export const defaults=Object.freeze({wood:'pine',gear:1,forceN:35,charge:.8,trigger:.8,clutchNm:3.5});
export const bitMm=10, stockMm=36;
export function drill(options={}) {
  if (!options || typeof options!=='object' || Array.isArray(options)
    || Object.keys(options).some(k=>!Object.hasOwn(defaults,k))) throw Error('Unknown drill setting');
  const settings={...defaults,...options};
  const {wood,gear,forceN,charge,trigger,clutchNm}=settings;
  if (!['pine','oak'].includes(wood)||![1,2].includes(gear)||
    ![forceN,charge,trigger,clutchNm].every(Number.isFinite)||forceN<0||forceN>100||
    charge<0||charge>1||trigger<0||trigger>1||clutchNm<.1||clutchNm>4) throw Error('Invalid drill setting');
  const {product}=build(), {source,branches:[wire]}=product.power;
  source.openV=15+6*charge;
  // One cubic metre for density. Split work into the bore wall and chip volume.
  const m=blockMatter({min:[0,0,0],max:[1,1,1]},wood==='oak'?'timber':'pine');
  const diameter=bitMm/1000, area=Math.PI*diameter**2/4;
  const joulesPerM=Math.PI*diameter*m.kerfWork+area*(m.kerfHard+m.cohesion);
  // Hypothetical feed law. Force selects engagement, no independent axial work model.
  const feedM=forceN*.000016, loadNm=joulesPerM*feedM/(2*Math.PI);
  const drive=rotaryDrive({openV:source.openV,seriesOhm:source.internalOhm+wire.loopOhm,
    duty:charge?trigger:0,motorOhm:.24,k:.009,limitA:22,ratio:gear===1?24:8,
    efficiency:.82,clutchNm,loadNm});
  const rpm=drive.outputRadS*30/Math.PI, speedMmS=rpm*feedM*1000/60;
  const seconds=speedMmS?Math.min(12,stockMm/speedMmS):12;
  const depthMm=Math.min(stockMm,speedMmS*seconds);
  const state=!charge?'empty':!trigger?'idle':!forceN?'free':drive.state!=='driving'?drive.state:
    depthMm>=stockMm-1e-8?'through':'partial';
  const inputW=drive.sourceW-drive.lineW;
  const report=studyProduct(product,[{name:state,seconds,outputW:{drive:inputW}}]);
  const motorC=thermalStep(22,22,drive.copperW,82,1.2,seconds);
  return {settings,state,seconds,depthMm,rpm,loadNm,feedM,drive,motorC,
    chipsG:area*depthMm*m.mass,cutJ:depthMm*.001*joulesPerM,report};
}
