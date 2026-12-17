import {boundaryRate} from './exchange.mjs';
// Normalized pore with fixed depth and effective path. A positive sign points into the leaf.
export function leafTransfer(area,inside){
 if(!Number.isFinite(area)||area<0||area>1||!Number.isFinite(inside)||inside<0||inside>2)
  throw RangeError('Use a fractional aperture and an internal concentration from 0 to 2.');
 return boundaryRate({area,thickness:1,difference:1-inside}).rate;
}
const pairs={A:'T',T:'A',G:'C',C:'G'};
export function strand(sequence){
 if(typeof sequence!=='string'||!/^[ATGC]+$/.test(sequence))throw RangeError('Expected DNA base letters');
 return [...sequence].map((base,i)=>({base,partner:pairs[base],index:i+1,angle:i*2*Math.PI/10.5}));
}
