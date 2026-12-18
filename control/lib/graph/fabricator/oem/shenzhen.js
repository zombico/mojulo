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

// B2 observations inform review questions without binding the base graph to its layout.
export const knowledge = {
  assembly: {
    parts: ['frame-shell-camera', 'pack', 'controller', 'regulator', 'harness'],
    sequence: ['Place the pack and controller envelopes', 'Reserve the connector and cable paths', 'Close the shell last'],
    failure: 'A carrier that fits in the shell can block battery removal.',
    check: 'Show the assembly order and a separate pack withdrawal path.',
  },
  materials: {
    parts: ['frame-shell-camera', 'arm-fold-camera-front', 'arm-fold-camera-rear', 'motor-1806'],
    sequence: ['Map motor loads, heat and vibration to each mount', 'Request process-specific material data'],
    failure: 'A casing finish can hide a weak hinge or motor seat.',
    check: 'List mass, stiffness, fatigue and temperature evidence needed at each interface.',
  },
  tooling: {
    parts: ['frame-shell-camera', 'harness', 'pack'],
    sequence: ['Split the shell around the service opening', 'Review cable slots and mounting bosses against tool pull'],
    failure: 'A closed hole can capture a preterminated lead during assembly.',
    check: 'Inspect both tool release and lid removal with connector envelopes present.',
  },
  service: {
    parts: ['pack', 'harness', 'frame-shell-camera', 'controller'],
    sequence: ['Identify retention and disconnect access', 'Park the fixed lead', 'Sweep the pack clear of installed electronics'],
    failure: 'A disconnected plug can still obstruct the cassette flange.',
    check: 'Report clashes separately for the connector, lead flex and pack travel.',
  },
  power: {
    parts: ['pack', 'regulator', 'controller', 'harness', 'esc', 'gimbal-3axis-camera'],
    sequence: ['Separate the pack bus, controller rail and camera feed', 'Compare peak and sustained loads'],
    failure: 'Pack sag and harness loss can pull a payload below its input floor.',
    check: 'Request measured ESC loads and camera revision, then report voltage margins and heat by branch.',
  },
  sourcing: {
    parts: ['pack', 'regulator', 'controller', 'esc', 'gimbal-3axis-camera'],
    sequence: ['Separate supplier candidates from concept parts', 'Check connector, signal, voltage and envelope compatibility'],
    failure: 'A power monitor can be mistaken for an ESC distribution board.',
    check: 'Identify who supplies distribution and protection before treating the BOM as complete.',
  },
  validation: {
    parts: ['pack', 'harness', 'esc', 'motor-1806', 'frame-shell-camera'],
    sequence: ['Record assumptions and measurement gaps', 'Separate fit, electrical and structural evidence'],
    failure: 'A clear static fit can miss wire motion, vibration and heating under load.',
    check: 'Return a bench validation matrix with unresolved risks and no flight approval.',
  },
};
