// Run after tools/blender/render.py --atlas. All 20 Blender actions share scene time.
import {readFile,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
const glb=await readFile('art/models/HC07.glb')
const gltf=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
const cycle=JSON.parse(await readFile('art/blender/animations/cycle.json'))
const channels=gltf.animations.flatMap(a=>a.channels.map(c=>{
  const time=gltf.accessors[a.samplers[c.sampler].input]
  if(Math.abs(time.min[0]*cycle.fps-1)>1e-4||Math.abs(time.max[0]*cycle.fps-193)>1e-4)throw Error('Inconsistent action range: '+a.name)
  return gltf.nodes[c.target.node].name+'.'+c.target.path
}))
if(channels.length!==20||new Set(channels).size!==20)throw Error('Unexpected HC07 rig')
const size=112,columns=8,frames=48,tiles=[]
const snap=(v,step=12)=>Math.max(0,Math.min(255,Math.round(v/step)*step))
for(let i=0;i<frames;i++){
 const rgba=await sharp('work/hc07/cell-'+String(i).padStart(2,'0')+'.png').ensureAlpha()
   .resize(size,size).modulate({saturation:1.35}).raw().toBuffer()
 const out=Buffer.alloc(rgba.length)
 // A one-texel ink contour and a limited ramp keep the orthographic pass legible at grid size.
 for(let k=0;k<rgba.length;k+=4){
   const [r,g,b,a]=rgba.subarray(k,k+4)
   if(a<100){
     if([-4,4,-size*4,size*4].some(d=>rgba[k+d+3]>155))out.set([11,17,30,245],k)
     continue
   }
   const water=g-r>25&&b-r>22
   out.set([snap((r-110)*1.12+110-(water?25:0)),snap((g-110)*1.1+110+(water?16:0)),snap((b-110)*1.05+114-(water?13:0)),Math.max(a,200)],k)
 }
 tiles.push({input:out,raw:{width:size,height:size,channels:4},left:i%columns*size,top:Math.floor(i/columns)*size})
}
await sharp({create:{width:columns*size,height:frames/columns*size,channels:4,background:'#00000000'}})
  .composite(tiles).webp({lossless:true,effort:5}).toFile('assets/hc07-cycle.webp')
await writeFile('art/reports/hc07-atlas.json',JSON.stringify({channels,source:cycle,sheet:{frames,columns,size,first:1,stride:4,azimuth:12,elevation:14}},null,2)+'\n')
console.log('HC07',channels.length,'synchronous channels,',frames,'orthographic cells')
