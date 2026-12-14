// A fresh profile starts with empty progress. Only editable blueprints are preloaded.
// Each star and unlock must come from the production loop running in the built game.
import {gameServer} from '../server.mjs'
import {launch,logErrors} from './launch.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {levels} from '../src/campaign.js'
import {storeKey} from '../src/storage.js'
import {REVISION} from '../src/mission.js'
import data from './fixtures/revival.json' with {type:'json'}
const dir='deliverables/revival'
mkdirSync(dir,{recursive:true})
const server=gameServer({file:null})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port+'/'
const b=await launch(),errors=[],actual=[]
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 logErrors(p,errors)
 await p.goto(url)
 const drafts=Object.fromEntries(levels.map(o=>[o.id,{version:o.version,entries:data[o.level].solution,pins:[]}]))
 await p.evaluate(([key,drafts])=>localStorage.setItem(key,JSON.stringify({drafts,settings:{muted:true}})),[storeKey,drafts])
 await p.clock.install()
 await p.reload()
 await p.evaluate(()=>document.fonts.ready)
 await p.clock.pauseAt(new Date(Date.now()+1500))
 const click=async k=>p.evaluate(k=>{
  const root=document.querySelector('dialog[open]')||document.querySelector('main:not([hidden])')
  const button=root.querySelector('button[data-action="'+k+'"]')
  if(!button||button.disabled)throw Error('Missing active action '+k+' '+root.id)
  button.click()
 },k)
 const snap=async filename=>{
  await p.clock.fastForward(80)
  await p.screenshot({path:dir+'/tour-'+filename+'.png'})
 }
 await click('campaign')
 for(const o of levels){
  const {level,chapter,no}=o
  await click('chapter/'+chapter)
  await click('station/'+level)
  if(no===10||no===11)await snap(level+'-map')
  await click('rPlay')
  await click('run')
  for(let i=0;i<3;i++)await click('speed')
  if(o.goals.length>=3)await click('preset/region')
  let finished=false,frame=0
  // Advance the browser clock in intervals below app.js's frame cap. Every simulation tick runs.
  for(;frame<o.seconds+20;frame++){
   await p.clock.fastForward(200)
   if(frame===8&&[10,11].includes(no))await snap(level+'-factory')
   finished=await p.locator('#panel[open] .rStars').count()>0
   if(finished)break
  }
  assert(finished,'No settlement '+level)
  const r=await p.evaluate(([storeKey,key,level])=>JSON.parse(localStorage.getItem(storeKey)).revival[key].best[level],[storeKey,REVISION,level])
  assert.equal(r?.stars,3,level);assert.equal(r.last,data[level].result.tick,level)
  if(no===10||no===11)await snap(level+'-result')
  actual.push({level,stars:r.stars,ticks:r.last,cost:r.cost});console.log(level,r.stars,r.last)
  writeFileSync(dir+'/tour.json',JSON.stringify(actual,null,2))
  await click('rMap')
 }
 await snap('complete')
 await p.setViewportSize({width:740,height:360})
 await snap('phone-complete')
 await click('station/06-10');await click('rReplay');await click('preset/region')
 for(let step=0;step<40;step++)await p.clock.fastForward(200)
 await snap('phone-factory')
 assert.equal(actual.reduce((s,r)=>s+r.stars,0),198)
 assert.deepEqual(errors,[])
}finally{await b.close();server.closeAllConnections();server.close()}
