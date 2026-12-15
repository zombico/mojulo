// Emit the same receiver solver and profiles as the Three status channel.
import { mountWake } from '../../../lib/graph/rupa/wake.js';
import { vayoEnvelope } from '../../../lib/graph/rupa/vayo.js';
import { readTaijiField } from '../../../lib/graph/effects/taiji-field.js';
import { powerWakeSource } from '../../../lib/graph/effects/power-wake.js';
export const kernel=[vayoEnvelope,mountWake,readTaijiField].map(fn=>fn.toString()).join('\n')+'\nconst powerWake='+powerWakeSource()+';';
