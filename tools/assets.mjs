import sharp from 'sharp'
import fs from 'node:fs'
const input = name => 'work/originals/'+name+'.png'
for (const k of ['home','shaft','portraitHome','concept']) {
  await sharp(input(k)).webp({quality:93,effort:5}).toFile(k==='concept'?'docs/concept.webp':'assets/'+k+'.webp')
}
const cells={
  machines:[[0,315,625,938,1254],[0,307,622,932,1254],160,'m'],
  workers:[[0,332,631,925,1254],[0,316,623,935,1254],112,'p'],
  portraits:[[0,464,874,1308,1730,2172],[46,656],300,'a']
}
for (const [k,[xs,ys,size,id]] of Object.entries(cells)) {
  for(let y=0;y<ys.length-1;y++)for(let x=0;x<xs.length-1;x++){
    let i=y*(xs.length-1)+x
    const tile=await sharp(input(k)).extract({left:xs[x],top:ys[y],width:xs[x+1]-xs[x],height:ys[y+1]-ys[y]}).png().toBuffer()
    await sharp(tile).trim({threshold:35}).resize(size,k==='portraits'?380:size,{fit:'contain',position:'bottom',background:'#00000000'}).webp({quality:96,alphaQuality:100}).toFile('assets/'+id+i+'.webp')
  }
}
// Source sheets remain unchanged. The export converts them to a common runtime format.
if(fs.existsSync('D:/Desktop/zip')){
 const paths=fs.readdirSync('D:/Desktop/zip')
 for (const [i,tag] of ['白龙','Claude','DeepSeek','Gemini','Grok'].entries()){
    let f=paths.find(x=>x.startsWith(tag))
    if(!f)continue
    const im=sharp('D:/Desktop/zip/'+f)
    if(i===0)im.extract({left:0,top:0,width:779,height:1152})
    await im.resize({height:1200,withoutEnlargement:true}).webp({quality:91}).toFile('assets/staff'+i+'.webp')
 }
}
