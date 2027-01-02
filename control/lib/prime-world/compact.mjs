// Project after the normal operation and clock check, before worker IPC.
// Optional fields are all-or-nothing. Never clip an identifier or invent
// an empty list for a field that did not fit.
export function compactWorld({ref, tick, revision, state}) {
  const context = {};
  const summary = {ok: state.ok, tick, context};
  const result = {ref, tick, revision, state: summary, compact: true,
    full: {op:'inspect', ref, compact:false}};
  function include(target, source, keys) {
    for (const key of keys) {
      if (source?.[key] === undefined) continue;
      target[key] = source[key];
      if (Buffer.byteLength(JSON.stringify(result)) > 1536) delete target[key];
    }
  }
  include(summary, state, ['gas','who','at','reason','error','message']);
  include(context, state.context, ['nearby','exits','lessons','requirements','skills','time']);
  include(summary, state, ['local']);
  return result;
}
