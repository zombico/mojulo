"""
THE HANDOFF'S TOOLSET in Unreal (scene/handoff-unreal.js writes it into Plugins/Mojulo): what a connected agent reads
and runs of a mojulo handoff, through Unreal's Toolset Registry. Every tool answers one JSON document as text.

  read_level     the level record of mojulo/handoff.json as Unreal holds it: each marker and seat with its actor's label
                 and its place in Unreal's centimetres, the level's contract (what wins, what fails; its places in
                 centimetres too), its environment
                 and where its web build is. Reads the file only: nothing in the editor changes.
  status         what this project holds of the handoff, without opening a level: the pack's version and level, whether
                 mojulo's sublevel and the developer's level exist, and, in the level open now, the build's own mark.
  import_level   runs the importer (mojulo/import_handoff.py): mojulo's part rebuilt whole, the developer's level kept.
  probe          runs the probe (mojulo/handoff_probe.py): opens the developer's level and counts what the import built.

The pack is found at <project>/mojulo, or at MOJULO_HANDOFF.
"""
import contextlib
import io
import json
import os
import runpy

import unreal

import toolset_registry

CM = 100.0
PROBE_MARK = '[mojulo-handoff-probe] '


def _tool(mode):
    """toolset_registry.tool_call with the tool's access mode where this Unreal's decorator takes one (5.9), bare where
    it does not (5.8)."""
    modes = getattr(unreal, 'ToolAccessMode', None)
    if modes is not None:
        try:
            return toolset_registry.tool_call(mode=getattr(modes, mode))
        except TypeError:
            pass
    return toolset_registry.tool_call


def pack_dir():
    p = os.environ.get('MOJULO_HANDOFF')
    return os.path.abspath(p) if p else os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), 'mojulo')


def handoff():
    with open(os.path.join(pack_dir(), 'handoff.json')) as f:
        return json.load(f)


def paths(H):
    P = H.get('paths') or {}
    root = os.environ.get('MOJULO_UNREAL_ROOT') or P.get('root') or '/Game/Mojulo'
    return {'map': os.environ.get('MOJULO_UNREAL_MAP') or P.get('map') or '/Game/Level', 'root': root, 'sublevel': root + '/Level_Mojulo'}


def cm(at):
    """mojulo's metres (x, y, z-up, right-handed) as Unreal's centimetres (x, -y, z), as the importer places them."""
    return None if at is None else [round(float(at[0]) * CM, 3) + 0.0, round(-float(at[1]) * CM, 3) + 0.0, round(float(at[2]) * CM, 3) + 0.0]


def places_cm(o):
    """A contract as Unreal reads it: every place in it (`at`, `target`, each of `via`) in Unreal's centimetres and every
    `radius` in centimetres; all else as written."""
    if isinstance(o, list):
        return [places_cm(x) for x in o]
    if not isinstance(o, dict):
        return o
    out = {}
    for k, v in o.items():
        if k in ('at', 'target') and isinstance(v, list) and len(v) == 3 and all(isinstance(n, (int, float)) for n in v):
            out[k] = cm(v)
        elif k == 'via' and isinstance(v, list):
            out[k] = [cm(p) if isinstance(p, list) and len(p) == 3 else p for p in v]
        elif k == 'radius' and isinstance(v, (int, float)):
            out[k] = round(float(v) * CM, 3)
        else:
            out[k] = places_cm(v)
    return out


def level_view(H):
    level = H.get('level') if isinstance(H.get('level'), dict) else None
    out = {'handoff': H.get('version'), 'title': H.get('title'), 'look': H.get('look', 'page'), 'paths': paths(H), 'level': None,
           'units': 'centimetres, z up; a marker\'s `at_cm` is where its actor stands',
           'owned': 'everything under ' + paths(H)['root'] + ' and the folder mojulo/ is rebuilt on every handoff; ' + paths(H)['map'] + ' and all else is the developer\'s'}
    if level is None:
        return out
    markers = [{'actor': str(m.get('name', 'marker')), 'folder': 'Mojulo/Markers', 'kind': m.get('kind'), 'at_cm': cm(m.get('at')), 'record': m} for m in level.get('markers', [])]
    seats = level.get('seats') if isinstance(level.get('seats'), dict) else None
    out['level'] = {
        'ref': level.get('ref'), 'title': level.get('title'),
        'contract': places_cm(level.get('contract')),
        'contract_units': 'every place and radius in the contract is in Unreal\'s centimetres here (mojulo/handoff.json holds it in metres, y the other way)',
        'markers': markers,
        'seats': None if seats is None else {
            **{k: seats.get(k) for k in ('screen', 'lives', 'pool', 'join', 'drop')},
            'rows': [{'actor': 'Seat_' + str(r.get('label', r.get('n'))), 'folder': 'Mojulo/Seats', 'at_cm': cm(r.get('spawn')), 'record': r} for r in seats.get('rows', [])]},
        'environment': level.get('environment'),
        'reference': level.get('reference'),
    }
    out['stays'] = (H.get('ledger') or {}).get('stays')
    return out


def status_view(H):
    P = paths(H)
    EAL = unreal.EditorAssetLibrary
    out = {'handoff': H.get('version'), 'ref': (H.get('level') or {}).get('ref') if isinstance(H.get('level'), dict) else None, 'pack': pack_dir(),
           'unreal': unreal.SystemLibrary.get_engine_version(), 'paths': P,
           'sublevel': bool(EAL.does_asset_exist(P['sublevel'])), 'map': bool(EAL.does_asset_exist(P['map'])), 'open': None, 'built': None}
    try:
        w = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
        out['open'] = w.get_outermost().get_name() if w else None
        for a in unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors():
            tags = [str(t) for t in (a.get_editor_property('tags') or [])]
            if 'mojulo:level' in tags:
                out['built'] = {'handoff': next((t[len('handoff:'):] for t in tags if t.startswith('handoff:')), None), 'ref': next((t[len('ref:'):] for t in tags if t.startswith('ref:')), None)}
                break
    except Exception as e:  # noqa: BLE001 - no world to read (a commandlet before a level is open)
        out['open_error'] = str(e)
    out['current'] = bool(out['built'] and out['built']['handoff'] == str(H.get('version', '')) and out['built']['ref'] == str(out['ref']))
    out['next'] = None if out['current'] else ('open ' + P['map'] + ' to read the build\'s mark' if out['sublevel'] and out['map'] and not out['built'] else 'import_level')
    return out


def run(script):
    """One of the pack's scripts run as the headless commands run it; what it printed."""
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        runpy.run_path(os.path.join(pack_dir(), script), run_name='__main__')
    return buf.getvalue()


def doc(o):
    return json.dumps(o, sort_keys=True, separators=(',', ':'))


@unreal.uclass()
class MojuloHandoff(unreal.ToolsetDefinition):
    """A mojulo handoff in this project: the level mojulo designed (its markers, seats, cameras and contract: what wins
    and what fails), what of it is built here, and the importer. Use it before building gameplay, placing actors or
    changing anything under /Game/Mojulo: read_level says what the level is for and what each marker means; status says
    whether the project holds the current handoff; import_level rebuilds mojulo's part and keeps the developer's."""

    @_tool('READ')
    @staticmethod
    def read_level() -> str:
        """The level record as Unreal holds it: the contract (what the level produces, consumes and audits: its win and
        fail), every marker and seat with its actor's label, folder and place in centimetres, the environment, and the
        web build that plays the same level. Changes nothing.

        Returns:
            One JSON document.
        """
        return doc(level_view(handoff()))

    @_tool('READ')
    @staticmethod
    def status() -> str:
        """What this project holds of the handoff, without opening a level: the pack's version and level, whether
        mojulo's sublevel and the developer's level exist, the build's mark in the level open now, and what to do next.

        Returns:
            One JSON document; `current` is true when the open level was built from this pack.
        """
        return doc(status_view(handoff()))

    @_tool('WRITE')
    @staticmethod
    def import_level() -> str:
        """Runs the importer: everything under /Game/Mojulo and mojulo's sublevel is deleted and built again from
        mojulo/handoff.json and mojulo/level.glb, and the developer's level is opened with it streamed in. The
        developer's own actors and assets are kept. Unsaved work in the open level is saved first. Takes minutes.

        Returns:
            One JSON document: the status after the import.
        """
        unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
        run('import_handoff.py')
        return doc(status_view(handoff()))

    @_tool('EXECUTE')
    @staticmethod
    def probe() -> str:
        """Runs the probe: opens the developer's level and counts what the import built (materials, markers, seats,
        lights, cameras, collision), to hold against read_level. Opens a level: save first.

        Returns:
            One JSON document: the probe's line.
        """
        out = run('handoff_probe.py')
        line = next((l for l in out.split('\n') if PROBE_MARK in l), None)
        if line is None:
            raise RuntimeError('the probe printed no line')
        return line[line.index(PROBE_MARK) + len(PROBE_MARK):]
