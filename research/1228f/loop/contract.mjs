// Run beside kit/ in a scratch directory with the candidate installed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { registerMojuloLoader } from './kit/studio/node_modules/mojulo/scripts/register-loader.mjs';
await registerMojuloLoader();
const server = await import('@/lib/mcp/server');
await server.ensureToolsRegistered();
assert.equal(server.serverInstructions(), server.SERVER_INSTRUCTIONS);
assert.ok(server.PLUGIN_PROFILE_INSTRUCTIONS.length < server.SERVER_INSTRUCTIONS.length / 3);
assert.match(server.serverInstructions(), /observe:true/);
process.env.MOJULO_TOOL_PACKS = 'off';
const flat = server.listTools();
const tool = flat.find(t => t.name === 'export_model');
assert.equal(tool.inputSchema.properties.observe.default, false);
assert.ok(tool.description.length <= 2285);
const payload = JSON.stringify(flat).length;
process.env.MOJULO_TOOL_PACKS = 'on';
const packed = Buffer.byteLength(JSON.stringify(server.listTools()));
console.log({ payload, packed, description: tool.description.length });
assert.ok(payload < 186096 && packed <= 29900);
const { exportModelHandler } = await import('@/lib/mcp/tools/sketch-model-export');
for (const params of [{format:'html',observe:1},{format:'glb'},{format:'html',cdn:true},{format:'html',engine:'unity'}]) {
  await assert.rejects(exportModelHandler({ref:'any',observe:true,...params}), /observe/);
}
const { withObservation } = await import('@/lib/mcp/tools/visual-observation');
const receipt = {ok:true, ref:'example', format:'html', versions:{minted:'test'}, path:'/unused', handoff:{form:'page'}};
const missing = await withObservation(receipt);
assert.equal(missing.observation.captured, false);
assert.deepEqual(missing.handoff, receipt.handoff);
assert.ok(!('observation' in receipt));
const blank = '<canvas style="width:100vw;height:100vh"></canvas>';
const html = blank + '<script>document.querySelector("canvas").getContext("2d").fillRect(10,10,170,80)</script>';
const res = await withObservation(receipt, html);
if (process.argv.includes('--no-browser')) {
  assert.equal(res.observation.captured, false);
  assert.ok(res.ok);
  assert.equal(res.observation.reason, 'Test has no browser');
  console.log('Unverified export preserved', res.observation.reason);
} else {
  const [text, image] = res.content ?? [];
  assert.equal(image?.mimeType, 'image/png', res.observation?.reason);
  const {observation, ...body} = JSON.parse(text.text);
  assert.deepEqual(body, receipt);
  assert.equal(observation.sha256, createHash('sha256').update(html).digest('hex'));
  assert.ok(observation.captured);
  assert.equal(Buffer.from(image.data,'base64').subarray(1,4).toString(),'PNG');
  for (const source of [blank, html+'<script>throw Error("broken")</script>']) {
    const failed = await withObservation(receipt, source);
    assert.equal(failed.observation.captured, false);
    assert.match(failed.observation.reason, /blank|broken/);
    assert.deepEqual(failed.versions, receipt.versions);
    assert.equal(failed.path, receipt.path);
  }
}
console.log('Visual contracts passed');
