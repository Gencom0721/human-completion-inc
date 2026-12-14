import {launch,button,logErrors} from '../tests/launch.mjs'
import {gameServer} from '../server.mjs'
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const ffmpeg='D:/FormatFactoryPortable/App/FormatFactory/ffmpeg.exe'
const server=gameServer({file:null});await new Promise(r=>server.listen(0,'127.0.0.1',r))
const b=await launch(),errors=[],parts=[],log=[]
const partial=process.argv.includes('--expansion')
const old=partial?JSON.parse(readFileSync('deliverables/recording.json','utf8')):null
const root=old?.root||'work/tour-'+Date.now()
const prev=partial?JSON.parse(readFileSync(root+'/parts.json','utf8')):null
if(partial){parts.push(...prev.slice(0,2));log.push(...old.log.slice(0,2))}
mkdirSync(root,{recursive:true})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 logErrors(p,errors);p.setDefaultTimeout(4500)
 const wait=ms=>p.waitForTimeout(ms),go=k=>button(p,k).click()
 await p.goto('http://127.0.0.1:'+server.address().port);await p.evaluate(()=>document.fonts.ready)
 const session=await p.context().newCDPSession(p)
 let frames=[],recording=false
 session.on('Page.screencastFrame',({sessionId,data,metadata})=>{
  session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  if(!recording)return
  const now=metadata.timestamp
  if(frames.length&&now-frames.at(-1).t<.026)return
  const file=(partial?'amended-':'part')+parts.length+'-'+frames.length+'.jpg'
  writeFileSync(root+'/'+file,Buffer.from(data,'base64'));frames.push({file,t:now})
 })
 async function start(){
  frames=[];recording=true
  await session.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:1280,maxHeight:720,everyNthFrame:1})
 }
 async function stop(scene){
  recording=false;await session.send('Page.stopScreencast')
  assert(frames.length>10)
  parts.push(frames)
  const item={scene,frames:frames.length,seconds:frames.at(-1).t-frames[0].t}
  console.log(item);log.push(item);writeFileSync(root+(partial?'/corrected.json':'/parts.json'),JSON.stringify(parts))
 }
 async function at(x,y,which='left'){
  const r=await p.locator('#world').boundingBox(),m=await p.locator('#world').evaluate(c=>JSON.parse(c.dataset.camera))
  await p.mouse.click(r.x+m.origin[0]+(x+.5)*m.tile,r.y+m.origin[1]+(y+.5)*m.tile*63/88,{button:which})
  await p.mouse.move(105,27)
 }
 if(!partial){
 await go('research');await go('complex');await go('dismiss');await wait(480)
 await start();await wait(1450);await p.keyboard.press('c');await wait(1800)
 await p.keyboard.down('a');await wait(980);await p.keyboard.up('a');await wait(1600)
 await p.keyboard.press('g');await wait(1200);await stop('主车间 / 近景、平移和区域管理')
 await go('return');await go('research');await go('showcase');await go('dismiss');await wait(460)
 await start();await wait(550);await at(7,6,'right')
 await p.waitForSelector('#flow.blocked');await wait(1720);await at(7,6)
 await p.waitForSelector('#flow.recovered');await wait(2000);await stop('全厂联动 / 拆除 H7、堵塞及重新接通')
 await go('return')
 }
 await go('endless');await wait(300);await at(33,25)
 await go('preset/region');await wait(860)
 await start();await wait(520);await go('zones');await wait(650);await go('zone/34');await wait(630);await go('buy/34')
 await wait(1030)
 const [cx,cy]=await p.locator('#world').evaluate(c=>JSON.parse(c.dataset.camera).center)
 console.log('expansion focus',cx,cy);assert(Math.abs(cx-20)<.02&&Math.abs(cy-27)<.02)
 await wait(1730);await p.keyboard.press('Home');await wait(530);await p.keyboard.press('g');await wait(980)
 await stop('无限经营 / 扩建运输大厅')
 if(partial){parts.push(prev[3]);log.push(old.log[3])}else{
 await go('return');await go('research');await go('complex');await go('dismiss');await go('observe');await wait(500)
 await start();await wait(1200);await p.keyboard.press('g');await wait(1030);await p.keyboard.press('0');await wait(2600)
 await stop('大型基地 / 专注观察和九区全图')
 }
 assert.deepEqual(errors,[])
}finally{await b.close();server.close()}
const lines=['ffconcat version 1.0']
for(const group of parts)for(let j=0;j<group.length;j++){
 const f=group[j],d=j<group.length-1?group[j+1].t-f.t:1/30
 lines.push("file '"+f.file+"'","option framerate 1000","duration "+d.toFixed(6))
}
const recordFile=root+(partial?'/revised.txt':'/record.txt')
writeFileSync(recordFile,lines.join('\n')+'\n')
writeFileSync(partial?'deliverables/tour-timing.json':'deliverables/recording.json',JSON.stringify({root,log},null,2))
const run=spawnSync(ffmpeg,['-nostdin','-v','error','-f','concat','-safe','0','-i',recordFile,'-vf','fps=30,format=yuv420p','-c:v','libx264','-threads','5','-crf','17','-preset','veryfast','-movflags','+faststart','-an','-n',partial?'deliverables/factory-40x30.mp4':'deliverables/factory-tour.mp4'],{windowsHide:true,encoding:'utf8',timeout:110000})
if(run.status!==0)throw Error(run.stderr||String(run.error))
console.log('saved',root)
