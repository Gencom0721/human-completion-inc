import {gameServer} from '../server.mjs'
import {launch,button,logErrors} from './launch.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {levels} from '../src/campaign.js'
import fixtures from './fixtures/revival.json' with {type:'json'}
const dir='deliverables/revival'
mkdirSync(dir,{recursive:true})
const server=gameServer({file:null})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port+'/'
const b=await launch(),errors=[],notes=[]
try{
 for(const [width,height] of [[1280,720],[740,360],[390,844]]){
  const tag=width+'x'+height,p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<1000,isMobile:width<1000})
  p.setDefaultTimeout(5500);logErrors(p,errors)
  const go=async k=>{
   const modal=p.locator('#panel[open] button[data-action="'+k+'"]')
   const target=await modal.count()?modal.first():button(p,k)
   return width<1000?target.tap():target.click()
  }
  const capture=async(name,delay=240)=>{
   await p.waitForTimeout(delay);await p.screenshot({path:dir+'/'+tag+'-'+name+'.png'})
   console.log(tag,name)
  }
  await p.goto(url);await p.evaluate(()=>document.fonts.ready)
  await capture('00-home');await go('campaign');await capture('01-map')
  assert.equal(await p.locator('.rStation').count(),11)
  await go('station/01-02');assert.equal(await button(p,'rPlay').count(),0)
  await go('chapter/5');await capture('02-lift');await go('chapter/0')
  await go('rBrief');await capture('03-order');await go('rPlay');await capture('04-build',500)
  const canvas=p.locator('#world'),box=await canvas.boundingBox(),cam=await canvas.evaluate(c=>JSON.parse(c.dataset.camera))
  const o=levels[0],i=o.guideTiles[0],x=box.x+cam.origin[0]+(i%o.w+.5)*cam.tile,y=box.y+cam.origin[1]+(Math.floor(i/o.w)+.5)*cam.tile*63/88
  if(width<1000)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
  const entry=await p.evaluate(id=>JSON.parse(localStorage.getItem('hci_v2')).drafts[id].entries,o.id)
  assert.deepEqual(entry,fixtures[o.level].solution)
  await go('run');await go('speed');await go('speed');await go('speed')
  await capture('05-running',600)
  await p.locator('#panel[open] .rStars').waitFor({timeout:13000})
  assert.equal(await p.locator('#panel .rStars i.earned').count(),3)
  await capture('06-award');await go('rNext');await capture('07-power')
  assert((await p.locator('.rInfo h2').textContent()).includes('转弯'))
  await p.reload();await go('campaign')
  assert.equal(await p.locator('.rStation.online').count(),1)
  await go('station/01-01');await go('rRank')
  await p.locator('.ranking').first().waitFor()
  await capture('08-rank')
  await go('close');await go('rReplay');await go('pause');await go('step');await capture('09-replay')
  await go('return');await go('dispatch');await capture('10-daily');await go('rPlay')
  await go('return');await go('campaign');await go('honors');await capture('11-archive');await go('close');await go('rHome')
  await go('daily');await go('return');await go('research');await go('sandbox');await go('openSandbox');await go('return')
  const state=await p.evaluate(()=>JSON.parse(localStorage.getItem('hci_v2')))
  assert.equal(state.revival['revival-1'].best['01-01'].stars,3)
  notes.push({tag,station:o.level,stars:3,replay:true,verified:(await fetch(url+'api/ranks?key='+encodeURIComponent(o.id)).then(r=>r.json())).rows.length,errors:errors.length})
  await p.close()
 }
 assert.deepEqual(errors,[]);assert(notes.every(n=>n.verified>0));writeFileSync(dir+'/browser.json',JSON.stringify(notes,null,2))
}finally{await b.close();server.closeAllConnections();server.close()}
