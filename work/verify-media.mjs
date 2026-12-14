import {launch} from '../tests/launch.mjs'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 await p.goto(pathToFileURL(process.cwd()+'/deliverables/factory-40x30.mp4').href)
 await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2,undefined,{timeout:8000})
 const v=await p.evaluate(()=>{
  const v=document.querySelector('video');v.pause();v.controls=false;return {duration:v.duration,width:v.videoWidth,height:v.videoHeight}
 })
 assert(v.duration>=20&&v.duration<=30&&v.width===1280&&v.height===720)
 for(const t of [2.3,10.5,12.9,17.4,24.1]){
  await p.evaluate(t=>new Promise(resolve=>{const v=document.querySelector('video');v.onseeked=resolve;v.currentTime=t}),t)
  await p.waitForTimeout(150);await p.screenshot({path:'work/played-'+t+'.png'})
 }
 writeFileSync('deliverables/video-check.json',JSON.stringify(v,null,2));console.log('video',v)
 await p.goto(pathToFileURL(process.cwd()+'/dist/index.html').href)
 await p.locator('[data-action=research]').click();await p.locator('[data-action=complex]').click()
 await p.waitForTimeout(500)
 const m=await p.locator('#world').evaluate(c=>JSON.parse(c.dataset.camera))
 assert.equal(m.tile,88);assert.equal(m.zoom,1);console.log('offline release',m)
}finally{await b.close()}
