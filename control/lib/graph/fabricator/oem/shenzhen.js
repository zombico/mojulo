import { d4Pro } from '../../product/d4-pro.js';
import { bindCandidates, candidates } from '../../product/candidates.js';

export function build() {
  return {
    product: bindCandidates(d4Pro().product, candidates),
    groups: {
      airframe: ['frame-shell-camera', 'arm-fold-camera-front', 'arm-fold-camera-rear'],
      propulsion: ['motor-1806', 'rotor-2-9in-cw', 'rotor-2-9in-ccw', 'esc'],
      payload: ['gimbal-3axis-camera'],
      controls: ['controller'],
      power: ['pack', 'regulator', 'harness'],
    },
    hardware: ['washer', 'socket-bolt', 'board-standoffs'],
    review: ['Propulsion load measurements', 'Power margins and harness routing',
      'Payload clearance, battery removal and mass balance', 'Bench validation required'],
  };
}
