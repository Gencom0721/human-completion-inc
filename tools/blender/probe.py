import bpy, pathlib, json, sys, platform
root=pathlib.Path(sys.argv[sys.argv.index('--root')+1])
for sub in ('local','art/reports','art/previews/blender','art/blender/source','art/blender/materials','art/blender/animations','art/textures','art/models','public/assets/models','public/assets/animations','public/assets/textures'):
 (root/sub).mkdir(exist_ok=True,parents=True)
probe=root/'local/probe.glb'
bpy.ops.export_scene.gltf(filepath=str(probe),export_format='GLB')
assert probe.read_bytes()[:4]==b'glTF'
props=bpy.ops.export_scene.gltf.get_rna_type().properties
conf={'blender':bpy.app.version_string,'bpy':bpy.app.version[:],'python':sys.version,'python_prefix':sys.prefix,'executable':bpy.app.binary_path,'background':bpy.app.background,'glb_bytes':probe.stat().st_size,'os':platform.platform()}
print('GLTF MODES', [v.identifier for v in props['export_animation_mode'].enum_items])
(root/'local/export_api.json').write_text(json.dumps({p.identifier:p.description for p in props},indent=2),encoding='utf8')
try:
 prefs=bpy.context.preferences.addons['cycles'].preferences
 prefs.compute_device_type='OPTIX';prefs.refresh_devices()
 conf['devices']=[(v.name,v.type) for v in prefs.devices]
except Exception as e:conf['device_note']=str(e)
(root/'art/reports/environment.json').write_text(json.dumps(conf,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(conf,ensure_ascii=False))
