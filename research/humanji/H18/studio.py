import bpy as b,mathutils as m,os,math
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=os.path.abspath('Iva-18.glb'))
sc=b.context.scene
arm=next(o for o in sc.objects if o.type=='ARMATURE')
assert len(arm.data.bones)==37 and arm.animation_data.action
sc.frame_set(49)
def aim(o,to):o.rotation_euler=(m.Vector(to)-o.location).to_track_quat('-Z','Y').to_euler()
def mount(radius,height,z,col):
 b.ops.mesh.primitive_cylinder_add(vertices=128,radius=radius,depth=height,location=(0,0,z))
 o=b.context.object
 mat=b.data.materials.new('Studio');mat.diffuse_color=(*col,1);o.data.materials.append(mat)
 bevel=o.modifiers.new('Edge','BEVEL');bevel.width=min(.009,height*.3);bevel.segments=4
mount(.39,.047,-.021,(.155,.135,.101))
mount(.398,.013,-.05,(.56,.287,.102))
mount(.403,.045,-.079,(.032,.069,.077))
mount(20,.1,-.151,(.047,.091,.098))
sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False
sc.world=b.data.worlds.new('world');sc.world.color=(.22,.29,.33)
for loc,power,size,col in [((-2,-2.6,3.7),370,2,(1,.89,.69)),((2,1.2,2.6),350,1.4,(.7,.91,1)),((1.2,-2,1.4),45,1.6,(1,.8,.65))]:
 b.ops.object.light_add(type='AREA',location=loc);o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=col;aim(o,(0,0,1))
b.ops.object.camera_add();c=b.context.object;c.data.type='ORTHO';sc.camera=c
c.location=(2.85,-3.05,1.65);aim(c,(0,-.185,.84));c.data.ortho_scale=2.04
sc.render.resolution_x=1000;sc.render.resolution_y=1250
sc.render.filepath=os.path.abspath('Iva-18.png');b.ops.render.render(write_still=True)
