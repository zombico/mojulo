import { describe, expect, it } from 'vitest';
import { buildCampaignProgress, campaignDesign, campaignForWorld, compileSideCampaign, readSideCampaign, sideCampaign } from './campaign.js';
import { defaultFlow, readFlow } from '../../game/flow.js';
import { buildGameStoreKernel } from '../../game/store-kernel.js';

const raw = { opening: { id: 'relay', boss: 'bulwark' }, worlds: [
  { id: 'grove', boss: 'crucible', reward: 'seed-bloom', ability: 'double-jump' },
  { id: 'prism', boss: 'prism-lynx', reward: 'mirror-ray' },
], fortress: { id: 'fort', boss: 'drake' } };
const playable = { relay: 'r-0', grove: 'g-0', fort: 'f-0' };
const compiled = (map = playable) => compileSideCampaign(readSideCampaign(raw), 'copperline', id => map[id]);
const design = { camera: 'side', characters: { hero: {} }, levels: { relay: { sidemap: { boss: 'bulwark' } } } };
const K = buildGameStoreKernel(), progress = buildCampaignProgress(sideCampaign);
const schema = { slices: [{ name: 'campaign', kind: 'progression' }] };

describe('side-map campaign', () => {
  it('plans an unbuilt roster without fake levels or boss assets and checks authored matches', () => {
    const c = campaignForWorld(raw, design);
    expect(campaignDesign(c, design.levels)).toMatchObject({ opening: { state: 'authored' }, worlds: [{ state: 'planned' }, { state: 'planned' }] });
    expect(compiled().worlds[1]).not.toHaveProperty('ref');
    expect(() => campaignForWorld(raw, { ...design, levels: {} })).toThrow(/build the opening/);
    expect(() => campaignForWorld(raw, { ...design, levels: { ...design.levels, grove: { sidemap: { boss: 'drake' } } } })).toThrow(/match its roster boss/);
    expect(() => readSideCampaign({ ...raw, worlds: [...raw.worlds, raw.worlds[0]] })).toThrow(/duplicate id/);
    expect(() => readSideCampaign({ ...raw, worlds: [{ ...raw.worlds[0], ability: 'arbitrary' }] })).toThrow(/double-jump/);
  });
  it('routes a one-level export through the campaign map and sends results back to it', () => {
    const flow = defaultFlow({ levels: [{ ref: 'r-0' }], campaign: compiled({ relay: 'r-0' }), front: { menu: ['play'] } });
    expect(readFlow(flow, { levels: ['r-0'] })).toEqual([]);
    expect(flow.steps.title.on.play).toBe('levels');
    expect(flow.steps.result.on).toEqual({ again: '$again', home: 'levels' });
  });
  it('shares durable clears and exactly one reward across ref changes, and requires the whole roster and fortress', () => {
    let state = K.createStore(schema);
    const read = (c = compiled()) => progress.read(c, state.campaign.completed);
    const win = id => { state = K.applyEvents(schema, state, [{ type: 'promote', slice: 'campaign', ref: progress.keyOf(id) }]).state; };
    expect(read()).toMatchObject({ open: ['relay'], rewards: [], fortress: false, complete: false });
    win('relay');
    expect(read()).toMatchObject({ open: ['relay', 'grove'], rewards: [], fortress: false, complete: false });
    win('grove'); win('grove');
    state = K.parseSave(K.makeSave(state, [])).save.storeState;
    expect(read(compiled({ relay: 'r-2', grove: 'g-2' }))).toMatchObject({ cleared: ['relay', 'grove'], rewards: ['seed-bloom'], complete: false });
    expect(read().open).not.toContain('fort');
    win('prism');
    expect(read()).toMatchObject({ open: ['relay', 'grove', 'fort'], fortress: true, complete: false });
    win('fort');
    expect(read().complete).toBe(true);
  });
});
