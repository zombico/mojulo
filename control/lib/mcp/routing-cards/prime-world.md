---
{
  "id": "prime-world",
  "name": "Continue a resident’s journey in Prime World",
  "summary": "Find a persistent world save, check the current turn and act as a resident. In the harbour, Iva can learn signals from Ren to unlock the Tower.",
  "when": "\"resume our journey in Prime World\", \"load my last save and check what my resident learned\", \"can I go through the gate yet?\"",
  "entry": "prime_world",
  "form": "game"
}
---
Use `prime_world({op:"list"})` as the local operator on Node 24 or later. Check `runtime.available` before reading `refs`. Inspect the matching save. If the requested change already happened, stop. Use the current tick and revision with an authorized action, then check the resident's state. A design recipe has a separate reference. Read `forward_context({path:"world"})` for a worked example or `forward_context({path:"bind"})` for connecting a recipe to a place. See `get_creative_toolset({ form: 'game' })` for related tools.
