"""HCI hard-surface kit. Z up, front -Y. Positions are specified in bind-pose metres."""
import bpy, bmesh, json, math
from pathlib import Path
from math import sin,cos,pi,radians as rad
from mathutils import Vector,Euler,Matrix
M={}; nodes={}; pivots={}; made=[]
def reset():
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.context.scene.unit_settings.system='METRIC'
 bpy.context.scene.unit_settings.scale_length=1
 bpy.context.scene.render.fps=24
 bpy.context.scene.frame_start=1
 bpy.context.scene.frame_end=193
def col(h):
 return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def material(name,h,metal=0,rough=.4,glow=0,alpha=1):
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 rgba=(*col(h),1)
 m.diffuse_color=(*rgba[:3],alpha)
 for k,v in {'Base Color':rgba,'Roughness':rough,'Metallic':metal,'Alpha':alpha,'Emission Color':rgba,'Emission Strength':glow}.items():bs.inputs[k].default_value=v
 if alpha<1:
  m.surface_render_method='BLENDED'
  m.use_transparency_overlap=False
  m.use_backface_culling=True
 M[name]=m;return m
def palette(root):
 raw=json.loads((root/'art/blender/materials/HC07.json').read_text(encoding='utf-8-sig'))
 for k,v in raw.items():material(k,*v)
def node(name,origin=(0,0,0),parent=None):
 e=bpy.data.objects.new(name,None);bpy.context.scene.collection.objects.link(e)
 e.empty_display_type='PLAIN_AXES';e.empty_display_size=.1
 e.parent=nodes.get(parent);e.location=Vector(origin)-pivots.get(parent,Vector())
 e['rig_role']=name;e['bind_pivot']=list(origin)
 nodes[name]=e;pivots[name]=Vector(origin)
 return e
def finish(name,data,loc,mat,parent,rot=None,bevel=0,seg=2):
 ob=bpy.data.objects.new(name,data)
 bpy.context.scene.collection.objects.link(ob)
 ob.parent=nodes.get(parent);ob.location=Vector(loc)-pivots.get(parent,Vector())
 if rot is not None:
  if isinstance(rot,tuple):ob.rotation_euler=rot
  else:ob.rotation_euler=rot.to_euler()
 data.materials.append(M[mat])
 if bevel:
  mod=ob.modifiers.new('Milled edge','BEVEL');mod.width=bevel;mod.segments=seg;mod.limit_method='ANGLE';mod.angle_limit=rad(33);mod.harden_normals=True
  w=ob.modifiers.new('Surface normals','WEIGHTED_NORMAL');w.keep_sharp=True
 made.append(ob);return ob
def mesh(name,vs,fs,mat,parent,loc=(0,0,0),rot=None,b=0,seg=2):
 me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
 return finish(name,me,loc,mat,parent,rot,b,seg)
def box(name,xyz,dim,mat,p='Chassis',b=.02,rot=None,cut=0,seg=2):
 x,y,z=[v*.5 for v in dim];d=min(cut,x*.95,y*.95)
 xy=[(-x+d,-y),(x-d,-y),(x,-y+d),(x,y-d),(x-d,y),(-x+d,y),(-x,y-d),(-x,-y+d)] if d else [(-x,-y),(x,-y),(x,y),(-x,y)]
 n=len(xy)
 vs=[(u,v,h) for h in [-z,z] for u,v in xy]
 fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 return mesh(name,vs,fs,mat,p,xyz,rot,min(b,min(dim)*.42),seg)
def cyl(name,xyz,r,h,mat,p='Chassis',n=32,b=.01,axis='Z',r2=None):
 bm=bmesh.new()
 bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h)
 me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
 rot={'Z':None,'X':(0,pi/2,0),'Y':(pi/2,0,0)}.get(axis,axis) if isinstance(axis,str) else axis
 for f in me.polygons:
  if abs(f.normal.z)<.85 and n>12:f.use_smooth=True
 return finish(name,me,xyz,mat,p,rot,min(b,h*.25,r*.24))
def rod(name,a,b,r,mat,p='Chassis',n=16,edge=.007):
 v=Vector(b)-Vector(a)
 return cyl(name,(Vector(a)+Vector(b))*.5,r,v.length,mat,p,n,edge,v.to_track_quat('Z','Y'))
def ball(name,xyz,s,mat,p='Chassis',n=20,rings=12,rot=None):
 bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=rings,radius=1)
 for v in bm.verts:v.co.x*=s[0];v.co.y*=s[1];v.co.z*=s[2]
 me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
 for f in me.polygons:f.use_smooth=True
 return finish(name,me,xyz,mat,p,rot)
def polar(a,r,z):
 t=rad(a);return (sin(t)*r,-cos(t)*r,z)
def arc(name,ri,ro,z,h,mat,p='Chassis',lo=-180,hi=180,b=.012,steps=None):
 full=hi-lo>=359.99;steps=steps or max(4,round((hi-lo)/6))
 vs=[];fs=[]
 for i in range(steps+(0 if full else 1)):
  a=lo+(hi-lo)*i/steps
  vs += [polar(a,r,z+ofs) for r,ofs in [(ri,-h/2),(ro,-h/2),(ro,h/2),(ri,h/2)]]
 for i in range(steps):
  j=(i+1)%steps if full else i+1
  for k in range(4):
   l=(k+1)%4;fs.append((4*i+k,4*j+k,4*j+l,4*i+l))
 if not full:fs.extend([(0,1,2,3),tuple(range(4*steps+3,4*steps-1,-1))])
 # Normals of the sweep follow the exterior, including the two ends.
 ob=mesh(name,vs,fs,mat,p,b=min(b,(ro-ri)*.32,h*.32))
 for i,f in enumerate(ob.data.polygons):
  if i<steps*4 and i%4 in [1,3]:f.use_smooth=True
 return ob
def hose(name,points,r,mat,p='Chassis',res=5):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=res
 cu.bevel_depth=r;cu.bevel_resolution=2;cu.use_fill_caps=True
 sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
 for k,v in zip(sp.bezier_points,points):
  k.co=v;k.handle_left_type=k.handle_right_type='AUTO'
 return finish(name,cu,(0,0,0),mat,p)
def radial(name,a,r,z,dim,mat,p='Chassis',b=.008):
 return box(name,polar(a,r,z),dim,mat,p,b,(0,0,rad(a)))
def bolt(a,r,z,p='Chassis',radius=.036):
 v=Vector(polar(a,1,0))
 cyl('Socket',polar(a,r,z),radius*1.4,.019,'Black',p,12,.003,v.to_track_quat('Z','Y'))
 cyl('Hex cap',polar(a,r+.014,z),radius,.03,'Alloy',p,6,.004,v.to_track_quat('Z','Y'))
def key(name,prop,keys):
 ob=nodes[name]
 for frame,value in keys:
  setattr(ob,prop,value);ob.keyframe_insert(data_path=prop,frame=frame,group=name)
def slide(name,keys,ax=2):
 v=nodes[name].location.copy();seq=[]
 for frame,d in keys:
  a=v.copy();a[ax]+=d;seq.append((frame,a))
 key(name,'location',seq)
def spin(name,keys,ax=2):
 seq=[]
 for f,d in keys:
  r=[0.,0.,0.];r[ax]=rad(d);seq.append((f,r))
 key(name,'rotation_euler',seq)
def screen(root,xyz,w,h,p='Chassis'):
 # Deterministic industrial ECG screen. Pixels are authored directly in the material atlas.
 sw,sh=160,96
 px=[0.]*(sw*sh*4)
 def bar(x,y,ww,hh,color):
  v=[*col(color),1.]
  for j in range(max(0,y),min(sh,y+hh)):
   for i in range(max(0,x),min(sw,x+ww)):
    k=4*((sh-1-j)*sw+i);px[k:k+4]=v
 bar(0,0,sw,sh,'052832')
 for i in range(0,sw,12):bar(i,0,1,sh,'124844')
 for i in range(0,sh,12):bar(0,i,sw,1,'124844')
 for i in range(7):bar(9+i*9,9,6,6,'5CFFC5' if i<5 else '23796B')
 for i in range(3):bar(118+10*i,9,7,6,'FFBE3C')
 for i in range(140):
  k=i%61;f=0
  if 11<=k<16:f=-(k-11)*2
  if 16<=k<21:f=(k-21)*2
  if 26<=k<32:f=-(k-26)*4
  if 32<=k<40:f=-24+(k-32)*5
  if 40<=k<46:f=16-(k-40)*3
  bar(i+9,45+f,3,4,'71FFCA')
 for i in range(17):bar(10+i*8,76,6,9,'54FBC5' if i<12 else '18584F')
 img=bpy.data.images.new('ECG atlas',width=sw,height=sh,alpha=False)
 img.pixels.foreach_set(px);img.filepath_raw=str(root/'art/textures/ECG.png');img.file_format='PNG';img.save();img.pack()
 m=material('VitalDisplay','FFFFFF',0,.38,.88)
 tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=img;tex.interpolation='Closest'
 bs=m.node_tree.nodes.get('Principled BSDF')
 for attr in ['Base Color','Emission Color']:m.node_tree.links.new(tex.outputs['Color'],bs.inputs[attr])
 ob=mesh('Vitals LCD',[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[(0,1,2,3)],'VitalDisplay',p,xyz)
 layer=ob.data.uv_layers.new(name='UVMap')
 for loop,uv in zip(layer.data,[(0,0),(1,0),(1,1),(0,1)]):loop.uv=uv
def save_source(root):
 sc=bpy.context.scene;sc.frame_set(1);bpy.context.view_layer.update()
 bpy.context.preferences.filepaths.save_version=0
 for ob in bpy.context.selected_objects:ob.select_set(False)
 for area in bpy.context.screen.areas if bpy.context.screen else []:
  if area.type=='VIEW_3D':
   space=area.spaces.active;space.region_3d.view_distance=8;space.region_3d.view_location=(0,0,2.15)
   space.region_3d.view_rotation=Euler((rad(67),0,rad(24)),'XYZ').to_quaternion();space.region_3d.view_perspective='ORTHO'
   space.overlay.show_extras=False;space.overlay.show_floor=False;space.shading.color_type='MATERIAL'
 bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/source/HC07.blend'),compress=True)
def consolidate():
 # Bake evaluation only in memory AFTER saving the parametric source. Keep every moving pivot.
 dg=bpy.context.evaluated_depsgraph_get()
 batches={}
 for ob in made:
  ev=ob.evaluated_get(dg)
  m=bpy.data.meshes.new_from_object(ev,depsgraph=dg)
  m.transform(ob.matrix_local)
  k=(ob.parent.name,ob.data.materials[0].name)
  bm=batches.setdefault(k,bmesh.new())
  bm.from_mesh(m);bpy.data.meshes.remove(m)
 for ob in made:bpy.data.objects.remove(ob,do_unlink=True)
 for (pn,mn),bm in batches.items():
  data=bpy.data.meshes.new(pn+'_'+mn)
  bm.to_mesh(data);bm.free();data.update()
  ob=bpy.data.objects.new(data.name,data);bpy.context.scene.collection.objects.link(ob)
  ob.parent=nodes[pn];ob.data.materials.append(M[mn])
 bpy.context.view_layer.update()
 return len(batches)



