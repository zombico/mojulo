"""mojulo's agent skill (scene/handoff-unreal.js writes it into Plugins/Mojulo): what an agent working in a handoff's
project is told before it builds on the level."""
import unreal
from toolset_registry.agent_skill import agent_skill

from mojulo_toolset.handoff import MojuloHandoff

_INSTRUCTIONS = """
This project holds a level designed in mojulo and handed to Unreal. mojulo is where the level is designed and changed;
Unreal is where it is lit, finished and made to play.

WHO OWNS WHAT
- Everything under /Game/Mojulo, the sublevel /Game/Mojulo/Level_Mojulo and the folder mojulo/ beside the project file
  is mojulo's: deleted and built again on every handoff. Never edit, move or save anything there: the change is lost.
- The persistent level (read_level's paths.map, /Game/Level by default) and every other folder is the developer's:
  build there. Put new assets under a folder of the game's own, never under /Game/Mojulo.
- To change the level itself (its ground, layout, markers, cast), change the recipe in mojulo and hand off again, then
  call import_level. Do not rebuild in Unreal what mojulo owns.

READ BEFORE BUILDING
- Call read_level first. Its markers and seats are actors in the level, found by `actor` (their label) or by tag
  ('mojulo:marker', 'mojulo:seat', 'mojulo:camera', and 'kind:<kind>'); each carries its record as a tag 'mojulo:{json}'.
- `at_cm` is the place in Unreal's centimetres. Refer to markers by their label, never by a copied position: a
  re-handoff moves the marker and keeps its name.
- `contract` is the level's rules as mojulo's game resolves them: what the player must do to win, what fails the
  level, what it counts. Build gameplay to the contract and say which of its lines each piece answers.
- A mechanic's places (a lap's checkpoints, an exit to reach) stand in the level as markers of kind `place`, named
  `place:<mechanic>:<field>[:<index>]`, each with its radius in its record. Find them in the level by their actors
  when a rule needs them, and do not copy their numbers into the rule: a re-handoff of a changed level moves the
  actors, and a copied number goes stale.
- `reference` names the web build that plays this level. It is how the level is meant to play: match it, and ask
  before departing from it.
- `stays` lists what mojulo did not carry to Unreal (rules, HUD, minds): that is what there is to build here.

WHEN GAMEPLAY IS ASKED FOR
- Build it in the developer's level and folders, wired to the markers by label or tag.
- Say plainly that it is written here in Unreal and is not checked by mojulo's gates; only playing it shows it works.
"""


@agent_skill
class MojuloHandoffSkill(unreal.AgentSkill):
    """Triggers when the project holds a mojulo handoff (a folder mojulo/ beside the project file, assets under
    /Game/Mojulo) and the user asks to build gameplay, place or move things in the level, change its look, or import a
    new handoff. Says what mojulo owns and rebuilds, where the developer's work goes, and how to read the level's
    markers and contract before building."""

    instructions = _INSTRUCTIONS
    toolsets = [MojuloHandoff]
