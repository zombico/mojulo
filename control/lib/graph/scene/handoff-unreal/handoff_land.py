"""
handoff_land.py - the land's field laid on the level's Landscape, from the full editor (offscreen when unattended):

  UnrealEditor <pack>/MojuloHandoff.uproject -RenderOffscreen -unattended -nosplash -nosound
      -ExecCmds="py <pack>/mojulo/handoff_land.py"

A handoff with `land: 'field'` carries the land as heights and grounds (handoff.json `field`, the images under
mojulo/field/) where the default carries its polygons. This lays them on the Landscape of the developer's level as a
Landscape Patch: one actor of mojulo's (`MojuloLand`, tagged `mojulo:land`) holding the height map and each ground's
weights, in a patch edit layer of its own. A re-handoff writes the patch again; what the developer sculpts is in their
own edit layers and stays.

A second patch of the same actor, under the field's, levels the rest of the Landscape to the field's lowest: the
template's own hills do not stand round the land.

Run after import_handoff.py, which makes the developer's level from Unreal's Open World template the first time (the
Landscape this lays the field on). It needs the Landscape Patch plugin, and the full editor: a commandlet
(-run=pythonscript) cannot add the patch's edit layer. Unattended, it then measures the ground against the field at a
lattice of points (`[mojulo-handoff-land] {...}`, and mojulo/land_report.json), saves and quits.

The field is the form render's land (gen-7) and nothing else, and so is what draws it: a material of mojulo's
(M_MojuloLand) set on the Landscape, each ground the land's own layer (its tile from the land's atlas, its normal map,
occlusion and roughness) modulating the land's solved colour about the tile's mean, as the page's layered ground does,
the grounds blended by their weights where a point stands. The Landscape's own paint layers are not used (no script
call registers one), so Unreal's layer brush does not repaint them.

What it does not do: a rock face and a boulder, which a field cannot hold: they stay polygons in mojulo's sublevel, the
Landscape under them. Of the page's layered ground it leaves the clay, the dress's patches, the scree's dice and the
wet line.
"""
import json
import os
import time

import unreal

HERE = os.environ.get('MOJULO_HANDOFF') or os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HERE, 'handoff.json')) as _f:
    H = json.load(_f)
_P = H.get('paths') or {}
MAP = os.environ.get('MOJULO_UNREAL_MAP') or _P.get('map') or '/Game/Level'
ROOT = os.environ.get('MOJULO_UNREAL_ROOT') or _P.get('root') or '/Game/Mojulo'
# (beside mojulo's assets, not under them: the importer deletes those whole, and the patch holds these)
FIELD = ROOT + '/Field'
F = H.get('field')
TAG = 'mojulo:land'
LABEL = 'MojuloLand'
UNATTENDED = '-unattended' in unreal.SystemLibrary.get_command_line().lower()
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
ST = {'n': 0, 'busy': False, 'laid': None, 'forced': None, 'done': False}
OUT = {'version': 'handoff-land/0', 'map': MAP}
# how long the ground is given to stand at the field (seconds), and how near the field its median must be to have (metres)
SETTLE = float(os.environ.get('MOJULO_LAND_SETTLE') or 150)
SETTLED_M = 0.1


def log(*a):
    unreal.log('[mojulo-handoff-land] ' + ' '.join(str(x) for x in a))


def texture(file, name, clamp=False, data=True):
    t = unreal.AssetImportTask()
    t.filename = os.path.join(HERE, file)
    t.destination_path = FIELD
    t.destination_name = name
    t.automated = True
    t.replace_existing = True
    t.save = True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([t])
    tex = unreal.load_asset(FIELD + '/' + name)
    if tex is None:
        raise RuntimeError('cannot import ' + file)
    if not data:
        # (a colour, with its mips: a layer's tile, or the land's solved colours; the caller sets what a normal map or
        # a mask needs)
        if clamp:
            tex.set_editor_property('address_x', unreal.TextureAddress.TA_CLAMP)
            tex.set_editor_property('address_y', unreal.TextureAddress.TA_CLAMP)
            unreal.EditorAssetLibrary.save_loaded_asset(tex)
        return tex
    # (data, not colour: no gamma, no mips, no block compression over a height)
    tex.set_editor_property('srgb', False)
    tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_GRAYSCALE)
    tex.set_editor_property('mip_gen_settings', unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)
    if clamp:
        tex.set_editor_property('address_x', unreal.TextureAddress.TA_CLAMP)
        tex.set_editor_property('address_y', unreal.TextureAddress.TA_CLAMP)
    unreal.EditorAssetLibrary.save_loaded_asset(tex)
    return tex


def lin(h):
    # (a colour as written, sRGB, to the linear light a material's constant is in)
    c = [int(h[k:k + 2], 16) / 255.0 for k in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]


def layer_textures(G):
    """A ground's layer, the page's own tile for it: its colour, its normal map (green flipped, as the importer flips
    every normal map of mojulo's) and its occlusion-roughness-height; None where the handoff carries none."""
    L = G.get('layer')
    if not L:
        return None
    base = texture(L['base'], 'T_Layer_' + G['id'] + '_Base', data=False)
    normal = texture(L['normal'], 'T_Layer_' + G['id'] + '_Normal', data=False)
    normal.set_editor_property('srgb', False)
    normal.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_NORMALMAP)
    normal.set_editor_property('flip_green_channel', True)
    unreal.EditorAssetLibrary.save_loaded_asset(normal)
    orm = texture(L['orm'], 'T_Layer_' + G['id'] + '_ORM', data=False)
    orm.set_editor_property('srgb', False)
    orm.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_MASKS)
    unreal.EditorAssetLibrary.save_loaded_asset(orm)
    return {'base': base, 'normal': normal, 'orm': orm, 'metres': float(L['metres']), 'mean': L['mean']}


def ground_material(grounds, cx, cy, cell):
    """The Landscape's material: each ground drawn in the land's own layer for it (its tile repeated every `metres`,
    over its mean, times what it modulates: the land's solved colour where the point stands, `tint: map`, or the
    ground's own, `tint: own`; its normal map, its occlusion and roughness), the grounds blended by their weights, all
    read from mojulo's images by where a point stands in the world."""
    MEL = unreal.MaterialEditingLibrary
    path = FIELD + '/M_MojuloLand'
    if unreal.EditorAssetLibrary.does_asset_exist(path):
        mat = unreal.load_asset(path)
        MEL.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset('M_MojuloLand', FIELD, unreal.Material, unreal.MaterialFactoryNew())
    E = lambda cls, x, y: MEL.create_material_expression(mat, cls, x, y)
    link = MEL.connect_material_expressions

    def const(v, x, y):
        c = E(unreal.MaterialExpressionConstant, x, y)
        c.set_editor_property('r', v)
        return c

    def vec3(r, g, b, x, y):
        c = E(unreal.MaterialExpressionConstant3Vector, x, y)
        c.set_editor_property('constant', unreal.LinearColor(r, g, b, 1.0))
        return c

    def op(cls, a, b, x, y):
        n = E(cls, x, y)
        link(a[0], a[1], n, 'A')
        link(b[0], b[1], n, 'B')
        return (n, '')

    def sample(tex, kind, uv, shared, x, y):
        t = E(unreal.MaterialExpressionTextureSample, x, y)
        t.set_editor_property('texture', tex)
        t.set_editor_property('sampler_type', kind)
        # (one sampler shared by all of them: a material has sixteen of its own, and five grounds are twenty images)
        t.set_editor_property('sampler_source', shared)
        link(uv[0], uv[1], t, 'UVs')
        return t

    cov = (F['nx'] * cell, F['ny'] * cell)
    wp = E(unreal.MaterialExpressionWorldPosition, -2200, 0)
    xy = E(unreal.MaterialExpressionComponentMask, -2000, 0)
    for k, v in (('r', True), ('g', True), ('b', False), ('a', False)):
        xy.set_editor_property(k, v)
    link(wp, '', xy, '')
    # (uv over the field's images: north first, so v runs with Unreal's y)
    org = E(unreal.MaterialExpressionConstant2Vector, -2000, 150)
    org.set_editor_property('r', cx - cov[0] / 2)
    org.set_editor_property('g', cy - cov[1] / 2)
    size = E(unreal.MaterialExpressionConstant2Vector, -1800, 150)
    size.set_editor_property('r', cov[0])
    size.set_editor_property('g', cov[1])
    uv = op(unreal.MaterialExpressionDivide, op(unreal.MaterialExpressionSubtract, (xy, ''), (org, ''), -1800, 0), (size, ''), -1600, 0)
    ST = unreal.MaterialSamplerType
    SS = unreal.SamplerSourceMode
    solved = (sample(texture(F['colour'], 'T_Land_Colour', clamp=True, data=False), ST.SAMPLERTYPE_COLOR, uv, SS.SSM_CLAMP_WORLD_GROUP_SETTINGS, -1300, -300), 'RGB') if F.get('colour') else None
    acc = {'colour': None, 'normal': None, 'rough': None, 'ao': None, 'weight': None}

    def add(key, v, x, y):
        acc[key] = v if acc[key] is None else op(unreal.MaterialExpressionAdd, acc[key], v, x, y)

    for n, (G, tex) in enumerate(grounds):
        y0 = n * 620
        w = (sample(tex, ST.SAMPLERTYPE_LINEAR_GRAYSCALE, uv, SS.SSM_CLAMP_WORLD_GROUP_SETTINGS, -1300, y0), 'R')
        r, g, b = lin(G['colour'])
        mapped = solved is not None and G.get('tint') == 'map'
        L = layer_textures(G)
        if L:
            tile = op(unreal.MaterialExpressionDivide, (xy, ''), (const(L['metres'] * 100.0, -1500, y0 + 200), ''), -1300, y0 + 200)
            base = sample(L['base'], ST.SAMPLERTYPE_COLOR, tile, SS.SSM_WRAP_WORLD_GROUP_SETTINGS, -1050, y0 + 150)
            nrm = sample(L['normal'], ST.SAMPLERTYPE_NORMAL, tile, SS.SSM_WRAP_WORLD_GROUP_SETTINGS, -1050, y0 + 300)
            orm = sample(L['orm'], ST.SAMPLERTYPE_MASKS, tile, SS.SSM_WRAP_WORLD_GROUP_SETTINGS, -1050, y0 + 450)
            m = [max(1e-4, float(v)) for v in L['mean']]
            # (the tile over its own mean, times the ground's colour: the tile's relief of tone in the ground's hue)
            col = op(unreal.MaterialExpressionMultiply, (base, 'RGB'), (vec3(*([1 / m[0], 1 / m[1], 1 / m[2]] if mapped else [r / m[0], g / m[1], b / m[2]]), -1050, y0), ''), -800, y0 + 100)
            if mapped:
                col = op(unreal.MaterialExpressionMultiply, col, solved, -700, y0 + 50)
            normal, rough, ao = (nrm, 'RGB'), (orm, 'G'), (orm, 'R')
        else:
            col, normal, rough, ao = (solved if mapped else (vec3(r, g, b, -1050, y0), '')), (vec3(0.0, 0.0, 1.0, -1050, y0 + 300), ''), (const(0.92, -1050, y0 + 450), ''), (const(1.0, -1050, y0 + 520), '')
        add('colour', op(unreal.MaterialExpressionMultiply, col, w, -550, y0), -350, y0)
        add('normal', op(unreal.MaterialExpressionMultiply, normal, w, -550, y0 + 150), -350, y0 + 150)
        add('rough', op(unreal.MaterialExpressionMultiply, rough, w, -550, y0 + 300), -350, y0 + 300)
        add('ao', op(unreal.MaterialExpressionMultiply, ao, w, -550, y0 + 450), -350, y0 + 450)
        add('weight', w, -350, y0 + 560)
    # (the weights are shares of one at every point of the field: the sum divided out all the same, against a
    # rounding's remainder)
    den = op(unreal.MaterialExpressionMax, acc['weight'], (const(0.001, -150, -200), ''), 0, -200)
    out = lambda key, y: op(unreal.MaterialExpressionDivide, acc[key], den, 200, y)[0]
    MEL.connect_material_property(out('colour', 0), '', unreal.MaterialProperty.MP_BASE_COLOR)
    MEL.connect_material_property(out('normal', 200), '', unreal.MaterialProperty.MP_NORMAL)
    MEL.connect_material_property(out('rough', 400), '', unreal.MaterialProperty.MP_ROUGHNESS)
    MEL.connect_material_property(out('ao', 600), '', unreal.MaterialProperty.MP_AMBIENT_OCCLUSION)
    MEL.recompile_material(mat)
    unreal.EditorAssetLibrary.save_loaded_asset(mat)
    return mat


def landscape():
    for a in EAS.get_all_level_actors():
        if a.get_class().get_name() == 'Landscape':
            return a
    return None


def is_land(a):
    return a is not None and a.get_class().get_name() in ('Landscape', 'LandscapeStreamingProxy')


def centre_cm():
    # (mojulo's metres, z up, y north; Unreal's centimetres, y the other way, as the importer places things)
    cx = F['x0'] + (F['nx'] - 1) * F['dx'] / 2
    cy = F['y0'] + (F['ny'] - 1) * F['dx'] / 2
    return cx * 100.0, -cy * 100.0


def lay():
    if not hasattr(unreal, 'LandscapeTexturePatch'):
        raise RuntimeError('the Landscape Patch plugin is off: turn it on in the project (Plugins > Landscape Patch)')
    if not unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).load_level(MAP):
        raise RuntimeError('cannot open ' + MAP)
    land = landscape()
    if land is None:
        raise RuntimeError(MAP + ' has no Landscape: add one (Landscape mode), or delete the level and import again '
                           'to have it made from the Open World template')
    # (its points as far apart as the field's where the importer made the level: import_handoff.py; a Landscape of the
    # developer's own is laid on as it is, the patch resampled to its points)
    cell = F['dx'] * 100.0
    # (a World Partition level opened by a script has none of its Landscape's tiles loaded, nor mojulo's patch: loaded
    # here, by their descriptors)
    WP = getattr(unreal, 'WorldPartitionBlueprintLibrary', None)
    if WP is not None:
        want = [d.guid for d in WP.get_actor_descs() if 'LandscapeStreamingProxy' in str(d.native_class) or str(getattr(d, 'label', '')) == LABEL]
        if want:
            WP.load_actors(want)
    tiles = [a for a in EAS.get_all_level_actors() if a.get_class().get_name() == 'LandscapeStreamingProxy']
    OUT['tiles'] = len(tiles)

    OUT['landscape'] = {'label': land.get_actor_label(), 'cell_cm': land.get_actor_scale3d().x, 'field_cm': cell}
    height = texture(F['height'], 'T_Land_Height')
    act = next((a for a in EAS.get_all_level_actors() if TAG in [str(t) for t in a.tags]), None)
    x, y = centre_cm()
    if act is None:
        act = EAS.spawn_actor_from_class(unreal.Actor, unreal.Vector(x, y, 0), unreal.Rotator(0, 0, 0))
        act.set_actor_label(LABEL)
        act.tags = [TAG]
        # (always loaded: a World Partition level would leave it out by where it stands)
        if hasattr(act, 'set_is_spatially_loaded'):
            act.set_is_spatially_loaded(False)
        sds = unreal.get_engine_subsystem(unreal.SubobjectDataSubsystem)
        hs = sds.k2_gather_subobject_data_for_instance(act)
        sds.add_new_subobject(unreal.AddNewSubobjectParams(parent_handle=hs[0], new_class=unreal.LandscapeTexturePatch, blueprint_context=None))
        OUT['patch'] = 'made'
    else:
        OUT['patch'] = 'kept'
    act.set_actor_location(unreal.Vector(x, y, 0), False, False)
    p = act.get_components_by_class(unreal.LandscapeTexturePatch)[0]
    p.set_landscape(land)
    # (a texel a point of the field, the field's points at the texels' centres)
    p.set_unscaled_coverage(unreal.Vector2D(F['nx'] * cell, F['ny'] * cell))
    p.set_resolution(unreal.Vector2D(F['nx'], F['ny']))
    p.set_falloff(0.0)
    p.set_blend_mode(unreal.LandscapeTexturePatchBlendMode.ALPHA_BLEND)
    p.set_height_source_mode(unreal.LandscapeTexturePatchSourceMode.TEXTURE_ASSET)
    p.set_height_texture_asset(height)
    p.set_height_encoding_mode(unreal.LandscapeTextureHeightPatchEncoding.ZERO_TO_ONE)
    span = max(1e-6, F['z1'] - F['z0'])
    es = unreal.LandscapeTexturePatchEncodingSettings()
    es.set_editor_property('zero_in_encoding', -F['z0'] / span)
    es.set_editor_property('world_space_encoding_scale', span * 100.0)
    p.set_height_encoding_settings(es)
    p.set_zero_height_meaning(unreal.LandscapeTextureHeightPatchZeroHeightMeaning.WORLD_ZERO)
    # (the grounds: each one's weights an image the ground material reads by where a point of the land stands. Not the
    # Landscape's own paint layers: no script call registers one, so Unreal's layer brush does not repaint these)
    p.remove_all_weight_patches()
    grounds = []
    for G in F.get('grounds') or []:
        tex = texture(G['weights'], 'T_Land_' + G['id'], clamp=True)
        grounds.append((G, tex))
    OUT['grounds'] = [G['id'] for G, _ in grounds]
    # (where the level's grass grows: an image for a PCG graph or a grass type to scatter blades by; no ground reads it)
    if isinstance(F.get('grass'), dict):
        texture(F['grass']['cover'], 'T_Land_Grass', clamp=True)
        OUT['grass'] = '/Game/Mojulo/Field/T_Land_Grass'
    # (where the level's stones lie, a map for each thing a stone lies by: a PCG graph scatters them by it)
    if isinstance(F.get('stones'), dict):
        for by, file in (F['stones'].get('maps') or {}).items():
            texture(file, 'T_Land_Stones_' + str(by), clamp=True)
    try:
        mat = ground_material(grounds, x, y, cell)
        land.set_editor_property('landscape_material', mat)
        OUT['material'] = mat.get_path_name().split('.')[0]
    except Exception as e:  # noqa: BLE001
        OUT['material_error'] = str(e)[:300]
    try:
        OUT['floor'] = floor(act, land, tiles, p)
    except Exception as e:  # noqa: BLE001
        OUT['floor_error'] = str(e)[:300]
    p.request_landscape_update()
    # The report's list of edit layers only: 5.9 moved the call off the Landscape, and nothing here depends on it.
    try:
        OUT['layers'] = [x.get_class().get_name() for x in land.get_edit_layers_bp()]
    except Exception as e:  # noqa: BLE001
        OUT['layers_error'] = str(e)[:200]
    ST['land'] = land
    log('laid the field', F['nx'], 'x', F['ny'], 'at', F['dx'], 'm on', land.get_actor_label(), '- patch', OUT['patch'], '-', len(grounds), 'grounds, material', OUT.get('material'))


def floor(act, land, tiles, field_patch):
    """The Landscape past the field: the template's own hills there, levelled to the field's lowest (under the water,
    where the land has water) by a second patch of mojulo's over the whole Landscape, under the field's. One engine
    texture of one value, its height the encoding's."""
    z = float(F['z0'])
    lo, hi = None, None
    for a in tiles or [land]:
        o, e = a.get_actor_bounds(False)
        mn, mx = (o.x - e.x, o.y - e.y), (o.x + e.x, o.y + e.y)
        lo = mn if lo is None else (min(lo[0], mn[0]), min(lo[1], mn[1]))
        hi = mx if hi is None else (max(hi[0], mx[0]), max(hi[1], mx[1]))
    ps = act.get_components_by_class(unreal.LandscapeTexturePatch)
    made = len(ps) < 2
    if made:
        sds = unreal.get_engine_subsystem(unreal.SubobjectDataSubsystem)
        hs = sds.k2_gather_subobject_data_for_instance(act)
        sds.add_new_subobject(unreal.AddNewSubobjectParams(parent_handle=hs[0], new_class=unreal.LandscapeTexturePatch, blueprint_context=None))
        ps = act.get_components_by_class(unreal.LandscapeTexturePatch)
    q = next(c for c in ps if c != field_patch)
    q.set_landscape(land)
    q.set_world_location(unreal.Vector((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 0), False, False)
    q.set_unscaled_coverage(unreal.Vector2D(hi[0] - lo[0], hi[1] - lo[1]))
    q.set_resolution(unreal.Vector2D(8, 8))
    q.set_falloff(0.0)
    q.set_blend_mode(unreal.LandscapeTexturePatchBlendMode.ALPHA_BLEND)
    q.set_height_source_mode(unreal.LandscapeTexturePatchSourceMode.TEXTURE_ASSET)
    # (black and the encoding's zero at one, or white and its zero at nought: the one value read as z)
    q.set_height_texture_asset(unreal.load_asset('/Engine/EngineResources/Black' if z < 0 else '/Engine/EngineResources/WhiteSquareTexture'))
    q.set_height_encoding_mode(unreal.LandscapeTextureHeightPatchEncoding.ZERO_TO_ONE)
    es = unreal.LandscapeTexturePatchEncodingSettings()
    es.set_editor_property('zero_in_encoding', 1.0 if z < 0 else 0.0)
    es.set_editor_property('world_space_encoding_scale', max(1e-3, abs(z)) * 100.0)
    q.set_height_encoding_settings(es)
    q.set_zero_height_meaning(unreal.LandscapeTextureHeightPatchZeroHeightMeaning.WORLD_ZERO)
    # (under the field's patch: the lower priority is laid first)
    q.set_editor_property('priority', 0.0)
    field_patch.set_editor_property('priority', 10.0)
    q.request_landscape_update()
    return {'made': made, 'z_m': z, 'cover_m': [round((hi[0] - lo[0]) / 100.0), round((hi[1] - lo[1]) / 100.0)]}


def field_at(i, j):
    return F['z0'] + (ST['heights'][j * F['nx'] + i] / 65535.0) * (F['z1'] - F['z0'])


def measure():
    # (the ground under a lattice of the field's own points, by a ray that sees the Landscape alone, against the field)
    import struct
    import zlib
    with open(os.path.join(HERE, F['height']), 'rb') as f:
        b = f.read()
    raw, o = b'', 8
    while o < len(b):
        n, kind = struct.unpack('>I4s', b[o:o + 8])
        if kind == b'IDAT':
            raw += b[o + 8:o + 8 + n]
        o += 12 + n
    rows = zlib.decompress(raw)
    nx, ny = F['nx'], F['ny']
    # (north first: the image's row r is the field's row ny - 1 - r)
    ST['heights'] = [struct.unpack_from('>H', rows, (ny - 1 - j) * (1 + nx * 2) + 1 + i * 2)[0] for j in range(ny) for i in range(nx)]
    w = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
    ignore = [a for a in EAS.get_all_level_actors() if not is_land(a)]
    errs, missed, worst = [], 0, None
    for j in range(4, ny - 4, max(1, (ny - 8) // 12)):
        for i in range(4, nx - 4, max(1, (nx - 8) // 12)):
            x, y = (F['x0'] + i * F['dx']) * 100.0, -(F['y0'] + j * F['dx']) * 100.0
            hit = unreal.SystemLibrary.line_trace_single(w, unreal.Vector(x, y, 200000), unreal.Vector(x, y, -200000), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, ignore, unreal.DrawDebugTrace.NONE, True)
            if not hit:
                missed += 1
                continue
            if os.environ.get('MOJULO_LAND_SAMPLES'):
                OUT.setdefault('samples', []).append([i, j, round(hit.to_tuple()[4].z / 100.0, 3)])
            e = abs(hit.to_tuple()[4].z / 100.0 - field_at(i, j))
            errs.append(e)
            if worst is None or e > worst[0]:
                worst = (round(e, 3), i, j)
    errs.sort()
    OUT['measured'] = {'points': len(errs), 'missed': missed, 'median_m': round(errs[len(errs) // 2], 3) if errs else None,
                       'p90_m': round(errs[int(len(errs) * 0.9)], 3) if errs else None, 'max_m': round(errs[-1], 3) if errs else None, 'worst': worst,
                       'relief_m': round(F['z1'] - F['z0'], 3)}


GRASS_PER_M2 = float(os.environ.get('MOJULO_GRASS_PER_M2') or 5.0)
GRASS_TUFT = 'form_grass_tuft'
GRASS_KEEP = 0.3
GRASS_REACH = float(os.environ.get('MOJULO_GRASS_REACH', '120'))


def generate(comp):
    """Set a PCG component generating. 5.8 has the call on the component; 5.9 took it off and schedules through the
    PCG editor subsystem, whose result is kept (dropping it abandons the run)."""
    if hasattr(comp, 'generate'):
        comp.generate(True)
        return
    ST.setdefault('runs', []).append(unreal.get_editor_subsystem(unreal.PCGEditorSubsystem).execute_graph_instance(comp))


def grow():
    """THE GRASS, Unreal's own way: a PCG graph over the field. The Landscape sampled GRASS_PER_M2 points a square metre,
    each point's density the field's grass map there (`field.grass.cover`, placed by the field's origin and cell), the
    points where grass grows kept (thinning toward its edge), turned and sized, and the handoff's one tuft (the instance set `form:grass:tuft`)
    spawned on each as instances. The graph is an asset under the field's folder and a PCG volume over the field runs
    it: both a developer's from there (a re-lay makes them again). Without the PCG plugin, or on a land with no grass,
    nothing is grown and the report says why."""
    G = F.get('grass') if F else None
    if not isinstance(G, dict):
        return
    if not hasattr(unreal, 'PCGGraph') or not hasattr(unreal, 'PCGVolume'):
        OUT['grown'] = {'skipped': 'the PCG plugin is not enabled in this project'}
        return
    eal, missed = unreal.EditorAssetLibrary, []
    # (the set's mesh, not the material of the same name beside it)
    tuft = next((m for m in (unreal.load_asset(a.split('.')[0]) for a in eal.list_assets(ROOT, True, False) if a.split('.')[0].endswith('/' + GRASS_TUFT)) if isinstance(m, unreal.StaticMesh)), None)
    if tuft is None:
        OUT['grown'] = {'skipped': 'the handoff carries no ' + GRASS_TUFT}
        return
    tex = unreal.load_asset(FIELD + '/T_Land_Grass')
    sided = one_sided(tuft)
    if sided is not True:
        missed.append('one-sided: ' + str(sided))

    def put(o, **kw):
        for k, v in kw.items():
            try:
                o.set_editor_property(k, v)
            except Exception as e:  # noqa: BLE001 - a property this Unreal names otherwise: reported, the rest goes on
                missed.append(o.get_class().get_name() + '.' + k + ': ' + str(e)[:80])

    path = FIELD + '/PCG_MojuloGrass'
    for a in unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors():
        if a.get_actor_label() == 'MojuloGrass':
            unreal.get_editor_subsystem(unreal.EditorActorSubsystem).destroy_actor(a)
    if eal.does_asset_exist(path):
        eal.delete_asset(path)
    factory = unreal.PCGGraphFactory() if hasattr(unreal, 'PCGGraphFactory') else None
    graph = unreal.AssetToolsHelpers.get_asset_tools().create_asset('PCG_MojuloGrass', FIELD, unreal.PCGGraph, factory)
    if graph is None:
        raise RuntimeError('cannot create ' + path)

    def node(cls, **kw):
        n, st = graph.add_node_of_type(cls)
        put(st, **kw)
        return n, st

    cx, cy = centre_cm()
    hx, hy = F['nx'] * F['dx'] * 50.0, F['ny'] * F['dx'] * 50.0
    # (the ground is read by a ray onto the Landscape's collision, which stands at the field once the land script has
    # waited for it. Measured in 5.8.2: PCG's own Landscape data, read in the session that laid the patch, is the
    # Landscape as it was before the patch, and the tufts stand metres under the ground)
    if hasattr(unreal, 'PCGWorldRayHitSettings'):
        land, lst = node(unreal.PCGWorldRayHitSettings)
        try:
            qp = lst.get_editor_property('query_params')
            qp.set_editor_property('select_landscape_hits', unreal.PCGWorldQuerySelectLandscapeHits.REQUIRE)
            lst.set_editor_property('query_params', qp)
        except Exception as e:  # noqa: BLE001
            missed.append('ray hit: ' + str(e)[:100])
    else:
        land, _ = node(unreal.PCGGetLandscapeSettings)
    scatter, _ = node(unreal.PCGSurfaceSamplerSettings, points_per_squared_meter=GRASS_PER_M2, point_extents=unreal.Vector(12, 12, 12), looseness=1.0)
    # (the map as PCG reads a texture: a square of two units about its transform, so its scale is the field's half span)
    cover, _ = node(unreal.PCGTextureSamplerSettings, texture=tex, use_absolute_transform=True, color_channel=unreal.PCGTextureColorChannel.RED,
                    transform=unreal.Transform(unreal.Vector(cx, cy, 0), unreal.Rotator(0, 0, 0), unreal.Vector(hx, hy, 100000.0)), force_editor_only_cpu_sampling=True, synchronous_load=True)
    at, _ = node(unreal.PCGSampleTextureSettings, density_merge_function=unreal.PCGDensityMergeOperation.SET, clamp_output_density=True)
    # (the grass thins toward where it stops: each point's density wandered down by a share of its own, then the points
    # under GRASS_KEEP dropped, so whole grass stays whole and a half-grown edge keeps some of its tufts, not a cut line)
    thin, _ = node(unreal.PCGAttributeNoiseSettings, mode=unreal.PCGAttributeNoiseMode.MULTIPLY, noise_min=0.35, noise_max=1.0)
    keep, _ = node(unreal.PCGDensityFilterSettings, lower_bound=GRASS_KEEP, upper_bound=1.0)
    # (a handoff's mesh is Y-up in its own space, as glTF's: a quarter roll back stands it (Unreal's roll turns +Y down:
    # rolled the other way a tuft points into the ground, its foot all that shows), then it is turned about and sized)
    turn, _ = node(unreal.PCGTransformPointsSettings, rotation_min=unreal.Rotator(roll=-90, pitch=0, yaw=0), rotation_max=unreal.Rotator(roll=-90, pitch=0, yaw=360), absolute_rotation=True,
                   scale_min=unreal.Vector(0.45, 0.45, 0.45), scale_max=unreal.Vector(0.9, 0.9, 0.9), uniform_scale=True)
    spawn, sp = node(unreal.PCGStaticMeshSpawnerSettings)
    try:
        sel = sp.get_editor_property('mesh_selector_parameters')
        entry = unreal.PCGMeshSelectorWeightedEntry()
        d = entry.get_editor_property('descriptor')
        d.set_editor_property('static_mesh', tuft)
        # (a tuft is drawn to GRASS_REACH metres and no further, and stays out of the distance-field shadows: a
        # city's parks are hundreds of thousands of tufts, and their distance fields were half a night street's
        # frame, measured in 5.8.2 on an M1 Max. Its own cast shadow stays)
        for k, v in (('instance_start_cull_distance', int(GRASS_REACH * 100 * 0.85)), ('instance_end_cull_distance', int(GRASS_REACH * 100)), ('affect_distance_field_lighting', False)):
            try:
                d.set_editor_property(k, v)
            except Exception as e:  # noqa: BLE001 - a property this Unreal names otherwise
                missed.append('tuft ' + k + ': ' + str(e)[:80])
        entry.set_editor_property('descriptor', d)
        entry.set_editor_property('weight', 1)
        sel.set_editor_property('mesh_entries', [entry])
    except Exception as e:  # noqa: BLE001
        missed.append('mesh entry: ' + str(e)[:120])
    for a, ap, b, bp in ((land, 'Out', scatter, 'Surface'), (scatter, 'Out', at, 'Point'), (cover, 'Out', at, 'BaseTexture'), (at, 'Out', thin, 'In'), (thin, 'Out', keep, 'In'), (keep, 'Out', turn, 'In'), (turn, 'Out', spawn, 'In')):
        if graph.add_edge(a, ap, b, bp) is None:
            missed.append('edge ' + ap + ' -> ' + bp)
    eal.save_asset(path, False)
    vol = unreal.get_editor_subsystem(unreal.EditorActorSubsystem).spawn_actor_from_class(unreal.PCGVolume, unreal.Vector(cx, cy, (F['z0'] + F['z1']) * 50.0))
    vol.set_actor_label('MojuloGrass')
    # (always loaded: a World Partition level streams a volume by where the eye is, and the grass with it)
    try:
        vol.set_editor_property('is_spatially_loaded', False)
    except Exception as e:  # noqa: BLE001
        missed.append('spatially loaded: ' + str(e)[:80])
    vol.set_folder_path('Mojulo/Field')
    vol.set_actor_scale3d(unreal.Vector(hx / 100.0, hy / 100.0, max(10.0, (F['z1'] - F['z0']) * 1.0)))
    comp = vol.get_editor_property('pcg_component')
    comp.set_graph(graph)
    # (what it grows is the level's, kept with it: not a preview's, which leaves with the session)
    try:
        comp.set_editing_mode(unreal.PCGEditorDirtyMode.NORMAL, unreal.PCGEditorDirtyMode.NORMAL)
    except Exception as e:  # noqa: BLE001
        missed.append('editing mode: ' + str(e)[:80])
    generate(comp)
    ST['grass'] = comp
    OUT['grown'] = {'graph': path, 'volume': 'MojuloGrass', 'per_m2': GRASS_PER_M2, 'grass_m2': round(float(G.get('share', 0)) * F['nx'] * F['ny'] * F['dx'] * F['dx']), **({'missed': missed} if missed else {})}
    log('the grass: a PCG graph', path, 'on the field,', GRASS_PER_M2, 'points a square metre', ('- missed ' + '; '.join(missed)) if missed else '')


STONE_REACH = float(os.environ.get('MOJULO_STONE_REACH', '250'))
STONE_REACH_LEAST = 60.0


def strew():
    """THE LAND'S STONES, Unreal's own way (a handoff resolved with `stones: 'scatter'`, handoff.json `field.stones`): a
    PCG graph over the field, as the grass's. For each class of the page's stones (what they lie by, the scree or a
    trail's rubble, and their size: far the small ones, near the ones big enough to cast) the Landscape is sampled the
    class's stones a square metre, a point kept as often as its map says (a die against it, so half-scree ground holds
    half the stones, as the page's does), turned about, sized between the radii most of the page's have, lifted the
    page's share of a radius over the ground, and one of the class's sets (a shape in a tone) spawned on it by how many
    the page stood of each. The maps are the page's own judgments (the scree, the trail's verge, none on a steep face
    nor in ground a trunk has claimed): this graph adds none. Each stone is drawn out to STONE_REACH times its radius
    (STONE_REACH_LEAST metres at the least)."""
    S = F.get('stones') if F else None
    if not isinstance(S, dict):
        return
    if not hasattr(unreal, 'PCGGraph') or not hasattr(unreal, 'PCGVolume'):
        OUT['strewn'] = {'skipped': 'the PCG plugin is not enabled in this project'}
        return
    eal, eas, missed = unreal.EditorAssetLibrary, unreal.get_editor_subsystem(unreal.EditorActorSubsystem), []
    texs = {by: unreal.load_asset(FIELD + '/T_Land_Stones_' + str(by)) for by in (S.get('maps') or {})}
    texs = {by: t for by, t in texs.items() if t is not None}
    if not texs:
        OUT['strewn'] = {'skipped': 'the field carries no stone maps'}
        return
    meshes = {}
    for a in eal.list_assets(ROOT, True, False):
        m = a.split('.')[0]
        if '/form_stones_' in m and m.rsplit('/', 1)[1] not in meshes:
            o = unreal.load_asset(m)
            if isinstance(o, unreal.StaticMesh):
                meshes[m.rsplit('/', 1)[1]] = o
    clean = lambda n: ''.join(c if c.isalnum() else '_' for c in str(n))  # noqa: E731

    def put(o, **kw):
        for k, v in kw.items():
            try:
                o.set_editor_property(k, v)
            except Exception as e:  # noqa: BLE001 - a property this Unreal names otherwise: reported, the rest goes on
                missed.append(o.get_class().get_name() + '.' + k + ': ' + str(e)[:80])

    path = FIELD + '/PCG_MojuloStones'
    for a in eas.get_all_level_actors():
        if a.get_actor_label() == 'MojuloStones':
            eas.destroy_actor(a)
    if eal.does_asset_exist(path):
        eal.delete_asset(path)
    graph = unreal.AssetToolsHelpers.get_asset_tools().create_asset('PCG_MojuloStones', FIELD, unreal.PCGGraph, unreal.PCGGraphFactory() if hasattr(unreal, 'PCGGraphFactory') else None)
    if graph is None:
        raise RuntimeError('cannot create ' + path)

    def node(cls, **kw):
        n, st = graph.add_node_of_type(cls)
        put(st, **kw)
        return n, st

    def edge(a, ap, b, bp):
        if graph.add_edge(a, ap, b, bp) is None:
            missed.append('edge ' + ap + ' -> ' + bp)

    cx, cy = centre_cm()
    hx, hy = F['nx'] * F['dx'] * 50.0, F['ny'] * F['dx'] * 50.0
    # (the ground by a ray onto the Landscape's collision, as the grass's: PCG's own Landscape data is the Landscape
    # before the patch, in the session that laid it)
    if hasattr(unreal, 'PCGWorldRayHitSettings'):
        land, lst = node(unreal.PCGWorldRayHitSettings)
        try:
            qp = lst.get_editor_property('query_params')
            qp.set_editor_property('select_landscape_hits', unreal.PCGWorldQuerySelectLandscapeHits.REQUIRE)
            lst.set_editor_property('query_params', qp)
        except Exception as e:  # noqa: BLE001
            missed.append('ray hit: ' + str(e)[:100])
    else:
        land, _ = node(unreal.PCGGetLandscapeSettings)
    covers = {by: node(unreal.PCGTextureSamplerSettings, texture=t, use_absolute_transform=True, color_channel=unreal.PCGTextureColorChannel.RED,
                       transform=unreal.Transform(unreal.Vector(cx, cy, 0), unreal.Rotator(0, 0, 0), unreal.Vector(hx, hy, 100000.0)), force_editor_only_cpu_sampling=True, synchronous_load=True)[0]
              for by, t in texs.items()}
    classes = []
    for n, C in enumerate(S.get('classes') or []):
        sets = [(meshes.get(clean(x['name'])), x) for x in C.get('sets') or []]
        lost = [x['name'] for m, x in sets if m is None]
        if lost:
            missed.append(str(len(lost)) + ' sets with no mesh, as ' + lost[0])
        sets = [(m, x) for m, x in sets if m is not None]
        cover, per = covers.get(C.get('by')), float(C.get('per_m2', 0))
        if not sets or cover is None or per <= 0:
            continue
        lo, hi = float(C['r'][0]), float(C['r'][1])
        scatter, _ = node(unreal.PCGSurfaceSamplerSettings, points_per_squared_meter=per, point_extents=unreal.Vector(lo * 100, lo * 100, lo * 100), looseness=1.0, seed=7919 * (n + 1))
        at, _ = node(unreal.PCGSampleTextureSettings, density_merge_function=unreal.PCGDensityMergeOperation.SET, clamp_output_density=True)
        # (a die against the map's share: the share less a number from none to one, kept where any of it is left)
        die, _ = node(unreal.PCGAttributeNoiseSettings, mode=unreal.PCGAttributeNoiseMode.ADD, noise_min=-1.0, noise_max=0.0, clamp_result=True)
        keep, _ = node(unreal.PCGDensityFilterSettings, lower_bound=0.0001, upper_bound=1.0)
        # (a set's mesh is Y-up, as the tuft's: rolled back to stand, turned about, sized to a radius, lifted)
        turn, _ = node(unreal.PCGTransformPointsSettings, rotation_min=unreal.Rotator(roll=-90, pitch=0, yaw=0), rotation_max=unreal.Rotator(roll=-90, pitch=0, yaw=360), absolute_rotation=True,
                       scale_min=unreal.Vector(lo, lo, lo), scale_max=unreal.Vector(hi, hi, hi), uniform_scale=True, absolute_scale=True,
                       offset_min=unreal.Vector(0, 0, float(C.get('lift', 0)) * 100), offset_max=unreal.Vector(0, 0, float(C.get('lift', 0)) * 100), absolute_offset=True)
        spawn, sp = node(unreal.PCGStaticMeshSpawnerSettings)
        reach = int(max(STONE_REACH_LEAST, hi * STONE_REACH) * 100)
        try:
            sel = sp.get_editor_property('mesh_selector_parameters')
            entries = []
            for m, x in sets:
                entry = unreal.PCGMeshSelectorWeightedEntry()
                d = entry.get_editor_property('descriptor')
                d.set_editor_property('static_mesh', m)
                for k, v in (('instance_start_cull_distance', int(reach * 0.85)), ('instance_end_cull_distance', reach), ('affect_distance_field_lighting', False)):
                    try:
                        d.set_editor_property(k, v)
                    except Exception as e:  # noqa: BLE001 - a property this Unreal names otherwise
                        missed.append('stone ' + k + ': ' + str(e)[:80])
                entry.set_editor_property('descriptor', d)
                entry.set_editor_property('weight', max(1, int(x.get('n', 1))))
                entries.append(entry)
            sel.set_editor_property('mesh_entries', entries)
        except Exception as e:  # noqa: BLE001
            missed.append('mesh entries: ' + str(e)[:120])
        edge(land, 'Out', scatter, 'Surface')
        edge(scatter, 'Out', at, 'Point')
        edge(cover, 'Out', at, 'BaseTexture')
        edge(at, 'Out', die, 'In')
        edge(die, 'Out', keep, 'In')
        edge(keep, 'Out', turn, 'In')
        edge(turn, 'Out', spawn, 'In')
        classes.append({'id': C.get('id'), 'per_m2': per, 'page': C.get('n'), 'r': [lo, hi], 'sets': len(sets), 'reach_m': reach / 100})
    if not classes:
        OUT['strewn'] = {'skipped': 'no stone set of the handoff was found as a mesh', **({'missed': missed} if missed else {})}
        return
    eal.save_asset(path, False)
    vol = eas.spawn_actor_from_class(unreal.PCGVolume, unreal.Vector(cx, cy, (F['z0'] + F['z1']) * 50.0))
    vol.set_actor_label('MojuloStones')
    try:
        vol.set_editor_property('is_spatially_loaded', False)
    except Exception as e:  # noqa: BLE001
        missed.append('spatially loaded: ' + str(e)[:80])
    vol.set_folder_path('Mojulo/Field')
    vol.set_actor_scale3d(unreal.Vector(hx / 100.0, hy / 100.0, max(10.0, (F['z1'] - F['z0']) * 1.0)))
    comp = vol.get_editor_property('pcg_component')
    comp.set_graph(graph)
    try:
        comp.set_editing_mode(unreal.PCGEditorDirtyMode.NORMAL, unreal.PCGEditorDirtyMode.NORMAL)
    except Exception as e:  # noqa: BLE001
        missed.append('editing mode: ' + str(e)[:80])
    generate(comp)
    ST['stones'] = comp
    OUT['strewn'] = {'graph': path, 'volume': 'MojuloStones', 'maps': sorted(texs), 'page': S.get('n'), 'classes': classes, **({'missed': missed} if missed else {})}
    log('the stones: a PCG graph', path, 'on the field,', len(classes), 'classes by', ', '.join(sorted(texs)), ('- missed ' + '; '.join(missed)) if missed else '')


def one_sided(mesh):
    """The tuft's material draws one side of a face. The pack's masters draw both, and Unreal turns a back face's normal
    over: a blade carries its two faces and a normal of its own for each (bent up, lit as the ground is), so drawn both
    sides its backs came out black over its fronts (seen in 5.8.2)."""
    try:
        mi = mesh.get_material(0)
        o = mi.get_editor_property('base_property_overrides')
        o.set_editor_property('override_two_sided', True)
        o.set_editor_property('two_sided', False)
        mi.set_editor_property('base_property_overrides', o)
        unreal.MaterialEditingLibrary.update_material_instance(mi)
        unreal.EditorAssetLibrary.save_loaded_asset(mi, False)
        return True
    except Exception as e:  # noqa: BLE001
        return str(e)[:120]


def grown(what='grass'):
    """How many tufts stand (or stones lie, `what`), read off the volume's instanced components once the graph has run."""
    comp = ST.get(what)
    if comp is None:
        return None
    n = 0
    for c in comp.get_owner().get_components_by_class(unreal.InstancedStaticMeshComponent):
        n += c.get_instance_count()
    return n


def tufts_off():
    """How far the tufts' feet stand from the field (metres, the median of a sample and the worst): on the ground, near
    none."""
    comp, H = ST.get('grass'), ST.get('heights')
    if comp is None or not H:
        return None
    d = []
    for c in comp.get_owner().get_components_by_class(unreal.InstancedStaticMeshComponent):
        n = c.get_instance_count()
        for k in range(0, n, max(1, n // 400)):
            t = c.get_instance_transform(k, True).translation
            i, j = int(round((t.x / 100.0 - F['x0']) / F['dx'])), int(round((-t.y / 100.0 - F['y0']) / F['dx']))
            if 0 <= i < F['nx'] and 0 <= j < F['ny']:
                d.append(abs(t.z / 100.0 - field_at(i, j)))
    d.sort()
    out = {'median_m': round(d[len(d) // 2], 3), 'max_m': round(d[-1], 3)} if d else None
    # (and that they stand: the instanced components' bounds reach over the field's top by a tuft's height, not under
    # its floor)
    if out:
        for c in comp.get_owner().get_components_by_class(unreal.InstancedStaticMeshComponent):
            o, e = unreal.SystemLibrary.get_component_bounds(c)[:2]
            out['top_over_field_m'] = round((o.z + e.z) / 100.0 - F['z1'], 2)
            out['bottom_under_field_m'] = round(F['z0'] - (o.z - e.z) / 100.0, 2)
    return out


def finish(error=None):
    ST['done'] = True
    if error:
        OUT['error'] = error
        unreal.log_error('[mojulo-handoff-land] ERROR ' + error)
    else:
        unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
    with open(os.path.join(HERE, 'land_report.json'), 'w') as f:
        f.write(json.dumps(OUT, indent=1) + '\n')
    unreal.log('[mojulo-handoff-land] ' + json.dumps(OUT))
    if UNATTENDED:
        unreal.SystemLibrary.quit_editor()


def tick(dt):
    if ST['busy'] or ST['done']:
        return
    ST['busy'] = True
    try:
        ST['n'] += 1
        now = time.time()
        if ST['n'] == 20:
            if not F:
                log('this handoff carries its land as polygons (no field): nothing to lay')
                finish()
            else:
                lay()
                ST['laid'] = now
        # (the edit layers merge over the frames after: asked for whole, then left to settle before the ground is read)
        elif ST['laid'] is not None and ST['forced'] is None and now - ST['laid'] > 6:
            ST['land'].force_layers_full_update()
            ST['forced'] = now
        # (the merge and the ground's collision land over the frames after, by no signal a script is given: the ground is
        # read every few seconds until it stands at the field everywhere, or SETTLE seconds have gone and it is
        # reported as it is)
        elif ST['forced'] is not None and ST.get('grew') is None and now >= ST.get('next', ST['forced'] + 4):
            OUT.pop('samples', None)
            measure()
            M = OUT['measured']
            M['waited_s'] = round(now - ST['forced'], 1)
            if (M['missed'] == 0 and M['median_m'] is not None and M['median_m'] < SETTLED_M) or now - ST['forced'] > SETTLE:
                # (the ground stands: the grass is grown on it, and counted over the frames after)
                try:
                    grow()
                except Exception as e:  # noqa: BLE001 - the land is laid whatever the grass does
                    OUT['grown'] = {'error': str(e)[:300]}
                try:
                    strew()
                except Exception as e:  # noqa: BLE001 - nor the stones
                    OUT['strewn'] = {'error': str(e)[:300]}
                if ST.get('grass') is None and ST.get('stones') is None:
                    finish()
                else:
                    ST['grew'] = now
            else:
                ST['next'] = now + 4
        elif ST.get('grew') is not None and now >= ST.get('next_grass', ST['grew'] + 5):
            n, k = grown(), grown('stones')
            stood = (ST.get('grass') is None or (n and n == ST.get('tufts'))) and (ST.get('stones') is None or (k and k == ST.get('lain')))
            if stood or now - ST['grew'] > 120:
                if ST.get('grass') is not None:
                    OUT['grown']['tufts'] = n
                    try:
                        OUT['grown']['off'] = tufts_off()
                    except Exception as e:  # noqa: BLE001
                        OUT['grown']['off'] = str(e)[:120]
                if ST.get('stones') is not None:
                    OUT['strewn']['stones'] = k
                # (a volume is the level's own actor, in a file of its own: saved by name, where the save of what is
                # dirty left it out, measured in 5.8.2)
                for key, rec in (('grass', 'grown'), ('stones', 'strewn')):
                    if ST.get(key) is None:
                        continue
                    try:
                        vol = ST[key].get_owner()
                        vol.modify()
                        OUT[rec]['saved'] = bool(unreal.EditorLoadingAndSavingUtils.save_packages([vol.get_package()], False))
                    except Exception as e:  # noqa: BLE001
                        OUT[rec]['saved'] = str(e)[:120]
                finish()
            else:
                ST['tufts'], ST['lain'] = n, k
                ST['next_grass'] = now + 5
    except Exception as e:  # noqa: BLE001
        finish(str(e))
    finally:
        ST['busy'] = False


unreal.register_slate_post_tick_callback(tick)
