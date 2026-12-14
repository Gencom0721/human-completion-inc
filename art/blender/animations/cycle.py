# Integral eight-second work cycle. Z is up until glTF conversion. All moving parts use bind-space pivots.
lifts=[(1,0),(117,0),(134,.183),(171,.183),(190,0),(193,0)]
for k in ('Crown','PistonLeft','PistonRight'):slide(k,lifts)
spin('GlassDoor',[(1,0),(128,0),(151,-70),(165,-70),(187,0),(193,0)])
slide('Scanner',[(1,0),(21,.08),(63,1.46),(102,.09),(112,0),(193,0)])
slide('Platform',[(1,0),(52,.075),(103,0),(135,0),(150,.102),(167,.102),(186,0),(193,0)])
key('Fluid','scale',[(1,(1,1,1)),(104,(1,1,1)),(128,(1,1,.035)),(183,(1,1,.035)),(193,(1,1,1))])
key('Indicator','scale',[(f,(1,1,a)) for f,a in [(1,1),(20,.6),(28,1),(96,1),(104,.48),(112,1),(120,.35),(128,1),(193,1)]])
spin('Fan',[(f,(f-1)*9) for f in range(1,194,8)],1)
for j in range(3):
 slide('AirStream'+str(j),[(1,0),(40+j*5,.244),(91,0),(138,.2),(193,0)])
spin('Head',[(1,-7),(57,7),(112,-3),(141,8),(174,5),(193,-7)],1)
spin('Passenger',[(1,-9),(48,8),(94,-7),(132,0),(164,15),(193,-9)])
for s,letter in [(-1,'L'),(1,'R')]:
 spin('Shoulder'+letter,[(1,-4),(47,8),(102,-6),(143,6),(165,10),(193,-4)],0)
 spin('Forearm'+letter,[(1,0),(57,12*s),(114,-4*s),(144,23*s),(172,10*s),(193,0)])
 spin('Knee'+letter,[(1,5*s),(53,-9*s),(100,6*s),(148,-12),(173,-8),(193,5*s)],0)
for frame,title in [(1,'CULTURE'),(21,'SCAN'),(104,'DRAIN'),(128,'UNLATCH'),(151,'TRANSFER'),(165,'LOCK'),(187,'FILL')]:
 bpy.context.scene.timeline_markers.new(title,frame=frame)
phase={'fps':24,'frames':[1,193],'seconds':8,'events':{m.name:m.frame for m in bpy.context.scene.timeline_markers},'coordinates':'source Z-up, GLB Y-up'}
for out in ['art/blender/animations/cycle.json','public/assets/animations/HC07.json']:
 (root/out).write_text(json.dumps(phase,indent=2))
