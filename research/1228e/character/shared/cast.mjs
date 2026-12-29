// Mojulo 1228c CLOSE 02. Modified from the recovered 05D.2 study. See NOTICE.
import {takes02} from './anatomy.mjs'
import {history03} from '../origin/memory.mjs'
const readings04={
  "observations": [
    {
      "watch": -16.484748456425823,
      "range": 17.861811542006034,
      "pitch": -0.73751047254905,
      "down": -0.7380040822277298,
      "forward": -2.2061124163495243,
      "yieldMm": 2.128448762296026,
      "bend": 3.7429326045861746,
      "roll": -1.0183055343877438,
      "swing": 0.025326746451011416,
      "shoulders": 0.007386129325223974,
      "brow": 0.008173345219454608,
      "narrow": 0.038920691521212365,
      "jaw": 0,
      "smile": 0.08,
      "smileL": 0.062400000000000004,
      "twist": 1.8067356053821917,
      "air": 0.18329768148710351
    },
    {
      "watch": 0,
      "range": 3.589794657883364,
      "pitch": 4.277299052648988,
      "down": -0.3819959177722698,
      "forward": 8.766170752171076,
      "yieldMm": 5.715382903454605,
      "bend": 29.007727685542868,
      "roll": 0.10576507843239494,
      "swing": 0.2659308377356195,
      "shoulders": 0.06185883309875062,
      "brow": 0.019741944737498615,
      "narrow": 0.09400926065475533,
      "jaw": 0,
      "smile": 0.67,
      "smileL": 0.5226000000000001,
      "twist": 2.7973557427900353,
      "air": 0.18723572434469682
    },
    {
      "watch": 3.8787643426884295,
      "range": 2.7268736183170876,
      "pitch": 9.208533382314632,
      "down": 4.175356207225846,
      "forward": 3.0573326378043455,
      "yieldMm": 27.722914796214184,
      "bend": 11.839967153305434,
      "roll": 0.6506965067261207,
      "swing": 0.3545744503141596,
      "shoulders": 0.24305304524565685,
      "brow": 0.14882141679011898,
      "narrow": 0.08962579423866199,
      "jaw": 0.26000000000000023,
      "smile": 0,
      "smileL": 0,
      "twist": 10.420055822336774,
      "air": 0.1894610344652346
    },
    {
      "watch": -6.510606094465914,
      "range": 9.176843018542943,
      "pitch": 2.3969716922736652,
      "down": 0.4534611832676815,
      "forward": 1.365033492971295,
      "yieldMm": 7.741148259625499,
      "bend": 9.76362842736194,
      "roll": -0.29725800260872753,
      "swing": 0.13592435725078242,
      "shoulders": 0.06517292344615394,
      "brow": 0.037972616625827425,
      "narrow": 0.054013571782397234,
      "jaw": 0.05325953310304808,
      "smile": 0.1666353537436896,
      "smileL": 0.12997557592007788,
      "twist": 3.482849732762537,
      "air": 0.15669775085425128
    }
  ],
  "machine": {
    "slow": {
      "watch": -6.510606094465914,
      "range": 9.176843018542943,
      "pitch": 2.3969716922736652,
      "down": 0.4534611832676815,
      "forward": 1.365033492971295,
      "yieldMm": 7.741148259625499,
      "bend": 9.76362842736194,
      "roll": -0.29725800260872753,
      "swing": 0.13592435725078242,
      "shoulders": 0.06517292344615394,
      "brow": 0.037972616625827425,
      "narrow": 0.054013571782397234,
      "jaw": 0.05325953310304808,
      "smile": 0.1666353537436896,
      "smileL": 0.12997557592007788,
      "twist": 3.482849732762537,
      "air": 0.15669775085425128
    },
    "fast": {
      "watch": -4.63584949251441,
      "range": 8.714949365813611,
      "pitch": 4.538209920743705,
      "down": 1.511070936651354,
      "forward": 1.986400613044474,
      "yieldMm": 14.135672701401175,
      "bend": 11.604035963059234,
      "roll": -0.0854013511837427,
      "swing": 0.21252839317279398,
      "shoulders": 0.12155649325633512,
      "brow": 0.0727853150843736,
      "narrow": 0.07078529895077455,
      "jaw": 0.11584080460942198,
      "smile": 0.14368837215499433,
      "smileL": 0.11207693028089556,
      "twist": 5.811039857227405,
      "air": 0.186699342681807
    }
  }
}
const people05=[
 {name:'Sola',actor:'Anika',width:.12,hair:'off',stride:384,step:63,lean:1,pose:[17,0,0],take:{...takes02[0],turn:34,smile:.37,carry:12,pitch:-4}},
 {name:'Iri',actor:'Ren',width:-.88,hair:'off',stride:487,step:73,lean:.88,pose:[-7,1,1],take:{...takes02[1],delay:.12,turn:45,pitch:5,scan:-8,smile:.12,carry:24},g:[.92,.98,.69,.34,.32,.83,.74,.8]},
 {name:'Brann',actor:'Erik',width:1.06,hair:'tie',stride:344,step:51,lean:1.15,pose:[-20,2,2],take:{...takes02[2],turn:31,delay:.65,pitch:8,drop:23,smile:.06,carry:7}}]

export function resident(i,role=i) {
 const p=people05[i],r=people05[role]
 if(!p||!r)throw Error('Unknown cast member')
 return {name:p.name,actor:p.actor,index:i,hair:p.hair,genes:p.g?.slice(),
   build02:p.width,stride:p.stride,clear14:p.step,yield14:p.lean,
   take:{...r.take}, memory:history03(Array(15).fill(role),readings04.observations)}
}

export function practiceSamples(){return structuredClone(readings04.observations)}
