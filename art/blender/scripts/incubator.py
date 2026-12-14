"""HC-07 • life restoration cell. Authoring script for Blender 5, independent of user prefs."""
import sys,pathlib,shutil
root=pathlib.Path(sys.argv[sys.argv.index('--root')+1])
sys.path.insert(0,str(root/'art/blender/scripts'))
from foundry import *
reset();palette(root)
node('HC07');node('Chassis',parent='HC07')
def rig(n,xyz,p='Chassis'):return node(n,xyz,p)
rig('GlassDoor',(-1.026,-.106,1.03))
rig('Crown',(0,0,3.32))
rig('Fluid',(0,0,1.06))
rig('Platform',(0,0,1.05))
rig('Scanner',(0,0,1.43))
rig('Indicator',(0,-1.295,3.42),'Crown')
for s,k in [(-1,'Left'),(1,'Right')]:
 rig('Piston'+k,(s*1.12,.38,2.4))
# Floating deck, foot pads and two-tone mounting skirt
for x in [-1.06,1.06]:
 for y in [-.91,.91]:
  box('Isolation foot',(x,y,.105),(.77,.72,.21),'Rubber',cut=.13,b=.035)
  box('Shoe ferrule',(x,y,.205),(.72,.69,.11),'Steel',cut=.10)
box('Sill',(0,0,.289),(3.28,2.96,.29),'Dark',cut=.42,b=.055)
box('Cast frame',(0,0,.463),(3.22,2.9,.22),'Ceramic',cut=.40,b=.035)
box('Seal',(0,0,.582),(3.11,2.77,.075),'Black',cut=.38,b=.01)
box('Mount plate',(0,0,.646),(3.06,2.72,.12),'Steel',cut=.38,b=.022)
for s in [-1,1]:
 for y in [-.86,.86]:
  cyl('Anchor washer',(s*1.325,y,.71),.090,.029,'Black',n=16)
  cyl('Hold-down',(s*1.325,y,.74),.055,.06,'Alloy',n=6)
 for x in [-1,1]:
  box('Corner bumper',(s*1.394,x*1.212,.38),(.53,.105,.275),'Guard',rot=(0,0,-s*x*pi/4),b=.024)
 for j in range(7):box('Drain slot',(s*1.626,-.51+.17*j,.337),(.035,.097,.11),'Black',b=.009)
for i in range(3):
 box('Stair cleat',(0,-1.432-i*.087,.49-i*.113),(1.48,.32,.10),'Dark',b=.019,cut=.046)
 for j in range(11):box('Tread',(-.65+j*.13,-1.528-i*.087,.546-i*.113),(.048,.112,.014),'Alloy',b=.002)
box('Front caution',(0,-1.769,.26),(1.43,.038,.115),'Black',b=.009)
for i in range(9):box('Caution inlay',(-.64+i*.16,-1.791,.26),(.080,.015,.127),'Guard',b=.001,rot=(0,.53,0))
for x in [-1.03,1.03]:
 box('Bolt flange',(x,-1.426,.397),(.32,.123,.245),'Steel',b=.025)
 cyl('Flange stud',(x,-1.506,.39),.068,.04,'Black',n=6,axis='Y')
 cyl('Locknut',(x,-1.527,.39),.039,.03,'Alloy',n=6,axis='Y')
# Annular basement, interlocking ivory skirts, optical floor and drainage basin
for r,z,h,m in [(1.27,.74,.13,'Black'),(1.235,.856,.22,'Steel'),(1.175,.985,.07,'Alloy'),(1.103,1.025,.046,'Dark')]:
 cyl('Lower pressure hull',(0,0,z),r,h,m,n=48,b=.015)
for j in range(8):
 a=45*j
 arc('Porcelain skirt',1.20,1.31,.869,.265,'Ivory',lo=a-21,hi=a+21,b=.021)
 for k in [-16,16]:bolt(a+k,1.315,.864,radius=.023)
for j in [-1,1]:
 for a in [35,44,53,62]:radial('Intake',j*a,1.316,.86,(.098,.015,.131),'Black',b=.004)
box('Status recess',(0,-1.313,.861),(.702,.075,.19),'Dark',b=.027)
for k in range(6):box('Fill meter',(-.266+k*.106,-1.359,.861),(.078,.019,.075),'Glow' if k<5 else 'Orange',b=.006)
arc('Floor rim',.932,1.039,1.061,.084,'Alloy')
arc('Bio underlight',.862,.936,1.098,.042,'Glow')
cyl('Lift carriage',(0,0,1.09),.848,.129,'Dark','Platform',48,.02)
cyl('Lift pad',(0,0,1.166),.73,.067,'Steel','Platform',48)
arc('Lift illumination',.606,.645,1.203,.018,'Ice','Platform',b=.003)
for j in range(12):radial('Drain',j*30,.758,1.162,(.037,.133,.02),'Black','Platform',.004)
# Full-curvature pressure glass, an actual hinged half cylinder and independent liquid volume
arc('Rear glazing',1.003,1.032,2.183,2.17,'Glass',lo=84,hi=276,b=.005,steps=52)
arc('Door glazing',1.02,1.054,2.183,2.17,'Glass','GlassDoor',-84,84,.005,52)
for z in [1.132,3.224]:
 arc('Glazing clamp',1.006,1.09,z,.081,'Steel','GlassDoor',-84,84)
 arc('Nickel seal',1.066,1.098,z+.035,.019,'Alloy','GlassDoor',-84,84,b=.004)
for s in [-1,1]:
 a=s*83
 radial('Door stile',a,1.042,2.178,(.091,.106,2.12),'Alloy','GlassDoor')
 for z in [1.37,2.95]:
  cyl('Hinge barrel',(s*1.036,-.126,z),.086,.343,'Dark',n=16)
  for off in [-.122,.122]:cyl('Hinge clip',(s*1.036,-.126,z+off),.094,.044,'Guard',n=16)
for z in [1.68,1.87,2.06,2.25,2.44,2.63,2.82]:
 arc('Volume graduation',1.055,1.066,z,.018,'Ice','GlassDoor',-49,-42 if z in [1.68,2.25,2.82] else -45,b=.002)
for z,h in [(2.76,.48),(2.39,.12)]:
 arc('Edge etching',1.055,1.065,z,h,'Ice','GlassDoor',49,50.2,b=.002,steps=2)
cyl('Nutrient solution',(0,0,2.069),.994,1.998,'Liquid','Fluid',64,.015)
arc('Meniscus',.948,.998,3.056,.028,'Glow','Fluid',b=.004)
arc('Meniscus refraction',.896,.981,3.038,.043,'Liquid','Fluid',b=.005)
for j in range(3):
 rig('AirStream'+str(j),(0,0,1.24),'Fluid')
 for k in range(8):
  a=108*j+37*k+6;r=.69+.21*((k*13)%7)/7
  v=.014+.007*((j*11+k*3)%5)
  ball('Aeration',polar(a,r,1.31+k*.192),(v,v,v*1.21),'Ice' if k%3 else 'Glow','AirStream'+str(j),8,5)
# Rear servo rail, vertical scanners and rigid stanchions
for s,k in [(-1,'Left'),(1,'Right')]:
 x=s*1.125
 box('Tower keel',(x,.36,2.188),(.294,.40,3.08),'Dark',b=.038,cut=.047)
 box('Ivory column',(x,.395,2.064),(.364,.42,1.98),'Ivory',b=.042,cut=.051)
 box('Column inset',(x+s*.179,.404,2.18),(.024,.27,1.45),'Steel',b=.006)
 for j in range(9):box('Heat exchanger',(x+s*.204,.396,1.686+j*.114),(.054,.224,.052),'Black',b=.006)
 cyl('Ram housing',(x,.382,2.735),.166,.93,'Guard',n=20,b=.024)
 cyl('Ram cap',(x,.382,3.158),.18,.146,'Steel',n=20,b=.014)
 cyl('Chromed piston',(x,.38,3.265),.094,.604,'Alloy','Piston'+k,20)
 cyl('Piston head',(x,.38,3.50),.145,.115,'Guard','Piston'+k,20)
 cyl('Guide pillar',(s*.91,.765,2.117),.076,2.62,'Alloy',n=16)
 for z in [1.13,3.16]:cyl('Keeper',(s*.91,.765,z),.114,.16,'Dark',n=16)
 box('Scanner fork',(s*.925,.637,1.408),(.21,.37,.181),'Guard','Scanner',b=.035)
 box('Optical head',(s*.859,.50,1.413),(.192,.191,.141),'Dark','Scanner',b=.021)
arc('Scanning yoke',1.058,1.17,1.423,.112,'Dark','Scanner',62,298)
arc('Scanner piping',1.168,1.196,1.427,.052,'Guard','Scanner',62,298,b=.008)
arc('Projection beam',.925,.964,1.431,.018,'Glow','Scanner',-84,84,b=.003)
for s in [-1,1]:
 radial('Optics',63*s,1.088,1.427,(.23,.267,.162),'Guard','Scanner',.023)
 radial('Scan slit',63*s,1.23,1.427,(.146,.024,.042),'Ice','Scanner',.003)
# Top pressure vessel, segmented cowling, locking shoes and shutter number
P='Crown'
for r,z,h,m in [(1.106,3.293,.095,'Dark'),(1.214,3.369,.128,'Alloy'),(1.264,3.479,.163,'Black'),(1.254,3.683,.258,'Steel'),(1.202,3.854,.135,'Dark'),(1.03,3.953,.134,'Ivory'),(.915,4.041,.115,'Steel'),(.69,4.127,.11,'Dark')]:
 cyl('Crown layer',(0,0,z),r,h,m,P,n=56,b=.021)
arc('Halo',.996,1.114,3.248,.03,'Glow',P,b=.006)
for j in range(8):
 a=j*45
 arc('Segmented ceramic armour',1.165,1.323,3.73,.399,'Ivory',P,a-21.9,a+21.9,.021)
 for j0 in [-17,17]:
  for z in [3.613,3.836]:bolt(a+j0,1.322,z,P,.021)
 if j in [2,3,5,6]:
  for v in range(-2,3):radial('Air return',a+v*5,1.324,3.73,(.059,.025,.19),'Black',P,.004)
 if j in [0,2,4,6]:
  arc('Conduit brace',1.17,1.295,3.49,.128,'Guard',P,a-17,a+17)
for a in [-136,-45,45,136]:
 radial('Lock block',a,1.284,3.51,(.418,.174,.196),'Dark',P,.024)
 radial('Quick release',a,1.388,3.49,(.256,.095,.229),'Guard',P,.025)
 bolt(a,1.436,3.49,P,.046)
for j in range(16):radial('Lid vents',j*22.5,.807,4.102,(.105,.172,.018),'Black',P,.007)
cyl('Service hatch',(0,0,4.189),.575,.096,'Ivory',P,32,.021)
arc('Service light',.396,.459,4.241,.038,'Glow',P)
cyl('Rotary cap',(0,0,4.243),.34,.069,'Dark',P,12,.012)
for i in range(6):cyl('Hatch bolts',polar(i*60,.504,4.245),.031,.026,'Steel',P,6,.002)
# Enamel stencil cut from two-dimensional contours, mounted in the front and back fascia.
def stencil(sx,base,txt,p=P):
 font={'0':['1111','1001','1001','1001','1111'],'7':['1111','0001','0011','0010','0010'],'H':['1001','1001','1111','1001','1001'],'C':['1111','1000','1000','1000','1111']}
 for j,ch in enumerate(txt):
  for iz,row in enumerate(font[ch]):
   for ix,flag in enumerate(row):
    if flag=='1':radial('Stencil',base+((j-.5)*5+ix-1.5)*2.2,1.329,3.733+(.104-iz*.052),(.053,.012,.054),'Black',p,0)
stencil(0,0,'07');stencil(0,180,'HC')
box('Signal plinth',(0,-1.309,3.428),(.6,.141,.155),'Black',P,.025)
for i in range(3):box('Light bar',((i-1)*.171,-1.389,3.429),(.144,.035,.087),'Glow','Indicator',.016)
# Asymmetrical shoulder pump, brass gauge, deep ribbed rubber supply conduit
for s in [-1,1]:
 x=s*1.437
 box('Pump boot',(x,-.306,.889),(.595,.767,.365),'Dark',b=.056,cut=.127)
 box('Shoulder case',(x,-.312,1.388),(.533,.68,.935),'Ivory',b=.059,cut=.116)
 box('Service cap',(x,-.31,1.854),(.541,.693,.141),'Steel',b=.026,cut=.123)
 cyl('Ferrule',(x,-.306,1.955),.185,.166,'Alloy',n=12)
 cyl('Hose lock',(x,-.306,2.053),.146,.116,'Guard',n=16)
 box('Side slot bed',(x+s*.267,-.298,1.408),(.035,.35,.513),'Steel',b=.01)
 for i in range(5):box('Vent slat',(x+s*.29,-.298,1.224+i*.09),(.042,.295,.039),'Dark',b=.007)
 for y in [-.516,-.089]:
  for z in [1.085,1.717]:cyl('Access stud',(x+s*.271,y,z),.028,.037,'Alloy',n=6,axis='X')
 a=s*72
 radial('Top manifold',a,1.37,3.705,(.433,.355,.318),'Dark',P,.044)
 hose('Return conduit',[(x,-.306,2.01),(x+s*.033,-.306,2.38),(x+s*.237,-.296,2.75),(x+s*.266,-.292,3.396),(x+s*.177,-.34,3.647),(x,-.428,3.705)],.112,'Rubber')
 for j in range(5):
  cyl('Hose rib',(s*(1.685+.015*sin(j*.76)),-.296,2.81+j*.125),.122,.037,'Steel',n=16,b=.004)
 rod('Coupler',(1.486*s,-.416,3.69),(1.629*s,-.37,3.667),.155,'Guard',P,12)
 hose('Auxiliary copper line',[(s*1.394,.22,.74),(s*1.49,.278,.891),(s*1.496,.279,2.118),(s*1.486,.27,2.298),(s*1.28,.261,2.39)],.06,'Copper')
 for z in [.94,1.67,2.082]:cyl('Copper cuff',(s*1.497,.278,z),.082,.081,'Steel',n=12)
# Dial with recessed bezel and readable mechanical hand
x=-1.437
for r,y,h,m in [(.234,-.666,.126,'Dark'),(.205,-.746,.051,'Alloy'),(.172,-.783,.028,'Pearl')]:
 cyl('Pressure dial',(x,y,1.554),r,h,m,n=36,axis='Y')
for j in range(11):
 a=rad(j*24-120)
 box('Scale',(x+sin(a)*.135,-.8,1.554+cos(a)*.135),(.015,.012,.039),'Tie' if j>8 else 'Black',b=.001,rot=(0,a,0))
rod('Needle',(x,-.815,1.554),(x+.089,-.815,1.628),.012,'Tie',n=8)
cyl('Dial pivot',(x,-.82,1.554),.032,.015,'Black',n=12,axis='Y')
box('Pump badge',(x,-.671,1.164),(.246,.043,.177),'Black',b=.012)
for j in range(3):box('Status segment',(x+(j-1)*.065,-.703,1.164),(.034,.022,.101),'Glow',b=.004)
# Operator terminal. Distinct power trunk, hood, LCD, keys and emergency stop
box('Console post',(1.394,-.73,1.31),(.321,.339,.89),'Dark',b=.035,cut=.062)
box('CRT housing',(1.394,-.944,1.56),(.846,.527,.769),'Ivory',b=.055,cut=.07)
box('CRT gasket',(1.394,-1.212,1.615),(.711,.083,.484),'Dark',b=.044)
box('CRT bezel',(1.394,-1.255,1.618),(.626,.038,.401),'Black',b=.012)
screen(root,(1.394,-1.281,1.619),.577,.346)
box('Sun shade',(1.394,-1.18,1.943),(.839,.234,.087),'Guard',b=.018)
box('Key shelf',(1.394,-1.27,1.244),(.891,.354,.103),'Steel',b=.024,cut=.061)
for j in range(4):
 for k in range(2):box('Membrane key',(1.102+.106*j,-1.372+.104*k,1.312),(.083,.077,.04),'Alloy' if j<3 else 'Guard',b=.007)
cyl('Stop socket',(1.666,-1.311,1.318),.104,.055,'Black',n=16)
cyl('Stop',(1.666,-1.311,1.364),.076,.060,'Signal',n=16)
for i in range(3):box('Terminal lamp',(1.238+i*.12,-1.216,1.334),(.07,.026,.037),'Glow' if i<2 else 'Signal',b=.003)
hose('Power lead',[(1.657,-.791,1.211),(1.761,-.69,.886),(1.721,-.26,.665),(1.536,.142,.811)],.037,'Rubber')
# Rear thermal exchanger, instrument panel, cabling and top hose loop
box('Filter cabinet',(0,1.133,2.16),(1.534,.478,2.813),'Dark',b=.068,cut=.128)
box('Access panel',(0,1.359,2.216),(1.306,.141,2.29),'Ivory',b=.063)
box('Filter bed',(0,1.453,1.653),(1.04,.082,.805),'Black',b=.016)
for i in range(8):box('Louver',(0,1.515,1.322+i*.093),(.965,.095,.042),'Steel',b=.009,rot=(.31,0,0))
for r,y,h,m in [(.506,1.462,.113,'Steel'),(.438,1.533,.074,'Black')]:cyl('Blower',(0,y,2.72),r,h,m,n=36,axis='Y')
rig('Fan',(0,1.588,2.72))
for j in range(8):
 a=j*pi/4
 box('Impeller vane',(.25*sin(a),1.59,2.72+.25*cos(a)),(.154,.052,.302),'Alloy','Fan',.018,(0,a+.33,0),.025)
cyl('Fan hub',(0,1.624,2.72),.135,.096,'Guard','Fan',16,axis='Y')
for s in [-1,1]:
 for z in [1.125,2.138,3.23]:cyl('Panel lock',(s*.556,1.449,z),.036,.055,'Dark',n=6,axis='Y')
 hose('Riser',[(s*.827,.76,.708),(s*.984,1.12,.908),(s*.958,1.193,2.54),(s*.92,1.168,3.747),(s*.703,.972,4.148),(s*.478,.59,4.18),(s*.448,.496,4.04)],.102,'Copper' if s==1 else 'Rubber')
 for z in [1.116,2.07,2.98,3.639]:cyl('Strain relief',(s*.966,1.163,z),.129,.106,'Steel',n=16)
 hose('Signal cable',[(s*.751,1.064,1.169),(s*1.149,1.143,1.32),(s*1.23,1.08,1.875),(s*1.195,1.078,3.481),(s*.884,.886,3.736)],.045,'Orange' if s==1 else 'Rubber')
# Small articulated businessperson in the vessel
exec(compile((root/'art/blender/scripts/occupant.py').read_text(encoding='utf-8-sig'),'occupant.py','exec'))
exec(compile((root/'art/blender/animations/cycle.py').read_text(encoding='utf-8-sig'),'cycle.py','exec'))
save_source(root)
batch_count=consolidate()
target=root/'art/models/HC07.glb'
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_animations=True,export_animation_mode='SCENE',export_frame_range=True,export_frame_step=2,export_apply=False,export_extras=True,export_yup=True,export_cameras=False,export_lights=False,export_optimize_animation_size=True)
shutil.copy2(target,root/'public/assets/models/HC07.glb')
shutil.copy2(root/'art/textures/ECG.png',root/'public/assets/textures/ECG.png')
report={'authoring_objects':len(made),'rig_nodes':list(nodes),'material_batches':batch_count,'glb_bytes':target.stat().st_size}
(root/'art/reports/source.json').write_text(json.dumps(report,indent=2))
print('HC-07 SOURCE',report)

