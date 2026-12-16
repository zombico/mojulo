"""mojulo's toolset for Unreal's Toolset Registry (what Unreal MCP offers a connected agent), and its agent skill."""
from toolset_registry.registration import Registration

from mojulo_toolset.handoff import MojuloHandoff

SKILLS_ERROR = None
try:
    from mojulo_toolset import skills  # noqa: F401 - an Unreal without agent skills keeps the tools
except Exception as e:  # noqa: BLE001
    skills, SKILLS_ERROR = None, '%s: %s' % (type(e).__name__, e)

NAME = 'mojulo_toolset.handoff.MojuloHandoff'
registration = Registration([MojuloHandoff])
