"""Render the editable asset itself, never a composited concept image."""
import bpy,sys,pathlib,math,json,time
from mathutils import Vector
def arg(k,default=''):
 return sys.argv[sys.argv.index(k)+1] if k in sys.argv else default
root=pathlib.Path(arg('--root'));out=root/'art/previews/blender'
bpy.ops.wm.open_mainfile(filepath=str(root/'art/blender/source/HC07.blend'),load_ui=False)
s=bpy.context.scene;s.render.engine='CYCLES'
s.cycles.samples=int(arg('--samples','12'));s.cycles.use_denoising=True
s.cycles.max_bounces=6;s.cycles.transparent_max_bounces=16
s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=2
s.render.use_persistent_data=True
device='CPU'
if arg('--device')!='CPU':
 try:
  prefs=bpy.context.preferences.addons['cycles'].preferences
  prefs.compute_device_type='OPTIX';prefs.refresh_devices()
  for d in prefs.devices:d.use=d.type=='OPTIX'
  if any(d.use for d in prefs.devices):
   s.cycles.device='GPU';device='OPTIX'
 except Exception as e:print('CPU fallback',e)
size=int(arg('--size','900'));s.render.resolution_x=s.render.resolution_y=size;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.view_settings.view_transform='AgX'
try:s.view_settings.look='AgX - Medium High Contrast'
except:pass
s.view_settings.exposure=.36
s.world=bpy.data.worlds.new('Hangar sky');s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.27,.41,.57,1);bg.inputs[1].default_value=.36
def aim(ob,pt=(0,0,2.1)):
 ob.rotation_euler=(Vector(pt)-ob.location).to_track_quat('-Z','Y').to_euler()
def area(name,xyz,power,size,color):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
 ob=bpy.data.objects.new(name,data);s.collection.objects.link(ob);ob.location=xyz;aim(ob)
area('Softbox',(-4,-4.6,7.75),800,4.8,(1,.839,.65))
area('Cold fill',(5,-3,5.3),460,4.0,(.55,.78,1))
area('Strip',(1.3,3.5,6.1),940,3,(.53,.839,1))
area('Warm rim',(-4.2,2.1,3.51),380,2.8,(1,.54,.25))
data=bpy.data.lights.new('Tank flux','POINT');data.energy=17;data.color=(.04,1,.69);data.shadow_soft_size=.52
emit=bpy.data.objects.new('Tank flux',data);s.collection.objects.link(emit);emit.location=(0,-.48,1.54)
camdata=bpy.data.cameras.new('Review');camdata.type='ORTHO'
cam=bpy.data.objects.new('Review',camdata);s.collection.objects.link(cam);s.camera=cam
def mat(name,color):
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=.58
 return m
model=[o for o in s.objects if o.type in ('MESH','CURVE')]
orig={o:o.data.materials[0] for o in model}
clay=mat('Clay',(.48,.545,.60));wire=mat('Topology',(.022,.035,.045))
nt=wire.node_tree
edge=nt.nodes.new('ShaderNodeWireframe');edge.use_pixel_size=True;edge.inputs[0].default_value=.74
mix=nt.nodes.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(.009,.014,.026,1);mix.inputs[2].default_value=(.19,.95,.83,1)
nt.links.new(edge.outputs[0],mix.inputs[0]);bs=nt.nodes.get('Principled BSDF')
nt.links.new(mix.outputs[0],bs.inputs['Base Color']);nt.links.new(mix.outputs[0],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.39
bpy.ops.mesh.primitive_plane_add(size=250,location=(0,0,-.006))
ground=bpy.context.object;ground.data.materials.append(mat('Graphite stage',(.028,.053,.075)))
views={'front':(0,3,5.26,30),'right':(90,4,5.25,30),'left':(-90,3,5.25,30),'back':(180,3,5.25,30),'iso':(32,22,5.94,37),'game':(36,33,6.21,37),'solid':(32,21,5.94,37),'wire':(32,21,5.94,37),'open':(31,16,6.2,155),'detail':(24,10,3.55,66)}
report={}
atlas='--atlas' in sys.argv
if atlas:
 # Evaluate the native scene on one shared clock, including all rig actions.
 # Keep the closing duplicate at frame 193 out of the texture.
 assert (s.frame_start,s.frame_end,s.render.fps)==(1,193,24)
 out=root/'work/hc07'
 out.mkdir(parents=True,exist_ok=True)
 ground.hide_render=True
 s.render.film_transparent=True
 s.render.image_settings.color_mode='RGBA'
 s.cycles.seed=7
 s.view_settings.exposure=.22
 views={f'cell-{i:02d}':(12,14,5.14,1+i*4) for i in range(48)}
for view in (views if atlas else arg('--views','iso').split(',')):
 az,elev,scale,f=views[view];s.frame_set(f);camdata.ortho_scale=scale
 for obj,original in orig.items():
  pane=original.name in ['Glass','Liquid']
  obj.hide_render=(view in ['wire','solid'] and pane)
  obj.data.materials[0]=wire if view=='wire' else clay if view=='solid' else original
 emit.hide_render=view in ['wire','solid']
 z=2.12 if view!='detail' else 2.056
 a=math.radians(az);el=math.radians(elev)
 cam.location=(math.sin(a)*10*math.cos(el),-math.cos(a)*10*math.cos(el),z+10*math.sin(el))
 aim(cam,(0,0,z))
 s.render.filepath=str(out/(view+'.png'))
 start=time.time()
 bpy.ops.render.render(write_still=True)
 report[view]={'azimuth':az,'elevation':elev,'device':device,'seconds':round(time.time()-start,2),'frame':f,'size':size,'samples':s.cycles.samples}
 print('REVIEW',view,report[view],flush=True)
prev=out/'render.json' if atlas else root/'art/reports/renders.json'
old=json.loads(prev.read_text()) if prev.exists() else {}
prev.write_text(json.dumps({**old,**report},indent=2))
