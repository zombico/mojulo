"""
Plugins/Mojulo's start (scene/handoff-unreal.js writes it; Unreal runs a plugin's Content/Python/init_unreal.py when the
editor starts): mojulo's toolset and its agent skill, registered where this Unreal has a Toolset Registry (5.8 and
later, the plugin on). Without one this does nothing: the handoff's headless commands need none of it.
"""
import unreal

try:
    import toolset_registry  # noqa: F401 - absent before 5.8, or with the Toolset Registry plugin off
except ImportError:
    toolset_registry = None

if toolset_registry is None:
    unreal.log('[mojulo-toolset] no Toolset Registry in this editor (before 5.8, or its plugin off): nothing registered')
else:
    try:
        import mojulo_toolset
        if mojulo_toolset.registration.register():
            unreal.log('[mojulo-toolset] registered ' + mojulo_toolset.NAME)
        else:
            unreal.log('[mojulo-toolset] the Toolset Registry is not available: nothing registered')
    except Exception as e:  # noqa: BLE001 - an Unreal whose registry reads otherwise: the handoff works without it
        unreal.log_warning('[mojulo-toolset] not registered: %s' % e)
