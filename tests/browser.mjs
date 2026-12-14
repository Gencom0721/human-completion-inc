import {launch,click,button,logErrors} from './launch.mjs'
import {gameServer} from '../server.mjs'
import {makeOrder,gapAt} from '../src/data.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const server=gameServer({file:null})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port+'/'
const b=await launch(),errors=[],results=[]
mkdirSync('work/viewports',{recursive:true})
const read=p=>p.locator('#world').evaluate(el=>JSON.parse(el.dataset.camera))
async function at(p,x,y,touch=false,button='left'){
 const m=await read(p),r=await p.locator('#world').boundingBox()
 const px=r.x+m.origin[0]+(x+.5)*m.tile,py=r.y+m.origin[1]+(y+.5)*m.tile*63/88
 assert(px>0&&py>r.y&&px<r.width&&py<r.height+r.y,'cell '+x+','+y+' in frame')
 if(touch)await p.touchscreen.tap(px,py)
 else await p.mouse.click(px,py,{button})
}
const db=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('hci_v2')))
const qty=p=>p.locator('#count').innerText().then(Number)
try{
 const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:true})
 p.setDefaultTimeout(5000);logErrors(p,errors)
 const go=k=>click(p,k),wait=ms=>p.waitForTimeout(ms)
 await p.goto(base);await p.evaluate(()=>document.fonts.ready)
 for(const size of ['12x9','18x12','24x16','32x24','64x48','64x64']){
  await go('research');await go('sandbox');await p.locator('#sandboxSize').selectOption(size);await go('openSandbox')
  await wait(120)
  const m=await read(p),o=makeOrder('sandbox',undefined,{size})
  assert.equal(m.map,size);assert.equal(m.tile,88)
  const x=o.core.x+3,y=o.core.y+4,i=x+y*o.w
  const cell=async()=> (await db(p)).drafts[o.id].entries.find(e=>e[0]===i)
  assert.equal(await cell(),undefined)
  await at(p,x,y);assert.deepEqual(await cell(),[i,'belt',0])
  await at(p,x,y,true);await go('turn');assert.deepEqual(await cell(),[i,'belt',1])
  await go('tool/trash');await at(p,x,y,true);assert.equal(await cell(),undefined)
  await go('undo');await go('return')
  await go('research');await go('sandbox');await go('openSandbox');await wait(100)
  assert.deepEqual(await cell(),[i,'belt',1])
  await at(p,x,y,false,'right');assert.equal(await cell(),undefined)
  await go('fit');await wait(850)
  const over=await read(p);assert.equal(over.mode,'global');assert(Math.abs(over.columns-o.w)<.01)
  await p.keyboard.press('Home');await wait(900);assert.equal((await read(p)).zoom,1)
  await go('return');console.log('✓ '+size+' mouse, touch, undo, reload, edge scale')
 }
 await go('research');await go('sandbox');await p.locator('#sandboxSize').selectOption('40x30');await go('openSandbox')
 const old=(await db(p)).drafts
 const cdp=await p.context().newCDPSession(p)
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id:id+1}))})
 await touch('touchStart',[[500,345]]);await touch('touchStart',[[500,345],[720,350]])
 await touch('touchMove',[[435,350],[820,350]]);await touch('touchEnd',[]);await wait(150)
 assert((await read(p)).zoom>1.2);assert.deepEqual((await db(p)).drafts,old)
 await go('return');await go('research');await go('complex')
 for(const [width,height] of [[1920,1080],[1600,900],[1366,768],[1280,720],[960,540],[844,390],[740,360],[667,375]]){
  await p.setViewportSize({width,height});await wait(230);await go('homeView');await wait(500)
  const m=await read(p)
  const visible=await p.evaluate(()=>[...document.querySelectorAll('#hud button,#boardTools button,.cameraStep,.actions button')].filter(b=>b.offsetWidth).every(b=>{
    const r=b.getBoundingClientRect(),el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    return r.x>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&b.contains(el)
  }))
  await p.screenshot({path:'work/viewports/'+width+'x'+height+'.png'})
  results.push({...m,controls:visible});console.log(width,height,m.tile,m.floorPct.toFixed(2),visible)
  assert(visible,'all essential controls available '+width)
 }
 writeFileSync('deliverables/viewports.json',JSON.stringify(results,null,2))
 await p.setViewportSize({width:1600,height:900});await wait(260)
 await go('observe');await wait(300);await go('pause');const a=await qty(p);await wait(400);assert.equal(await qty(p),a);await go('pause')
 await p.screenshot({path:'deliverables/10-focus.png'});await go('observe');await go('return')
 await go('research');await go('showcase');await wait(350)
 await at(p,7,6,false,'right')
 await p.waitForSelector('#flow.blocked',{timeout:5000});await wait(520);await p.screenshot({path:'deliverables/11-jam.png'})
 await at(p,7,6);await p.waitForSelector('#flow.recovered',{timeout:5500});await p.screenshot({path:'deliverables/12-resumed.png'})
 await go('return');await go('endless');await wait(2600)
 await p.screenshot({path:'deliverables/02-after.png'})
 const order=makeOrder('endless'),i=gapAt(order)
 await at(p,i%order.w,Math.floor(i/order.w));await wait(300)
 await go('preset/region');await wait(950);await p.screenshot({path:'deliverables/03-before-expansion.png'})
 await go('zones');await p.screenshot({path:'deliverables/04-zone-menu.png'});await go('zone/34');await go('buy/34')
 await wait(900);assert(Math.abs((await read(p)).center[0]-20)<.05,'expansion centres the transport district');await p.screenshot({path:'deliverables/05-power-on.png'});await go('skip')
 await go('homeView');await wait(900);await go('preset/region');await wait(900)
 await p.screenshot({path:'deliverables/06-after-expansion.png'})
 const save=async()=>(await db(p)).drafts[order.id]
 assert.equal((await save()).owned.length,5);assert((await save()).entries.some(n=>n[0]===i))
 await go('return');await go('endless');await wait(100);assert.equal((await save()).cash,50)
 await go('run');for(let j=0;j<3;j++)await go('speed')
 await p.waitForSelector('[data-action=perks]',{timeout:19000})
 assert((await save()).cash>50);await go('perks');await p.locator('[data-action^="perk/"]').first().click()
 assert.equal((await save()).day,2);assert.equal((await save()).owned.length,5)
 await go('return');await go('daily');await wait(200)
 const daily=makeOrder('daily'),gap=gapAt(daily)
 await at(p,gap%daily.w,Math.floor(gap/daily.w),true)
 await go('run');for(let j=0;j<3;j++)await go('speed')
 await p.waitForSelector('[data-action=retry]',{timeout:14000})
 const delivered=await qty(p);assert(delivered>=daily.quota)
 await go('close');await go('return');await go('rank');await wait(300);await go('watch/0')
 await go('pause');await go('step');await go('pause');for(let j=0;j<3;j++)await go('speed')
 await p.waitForSelector('[data-action=restartReplay]',{timeout:14000})
 assert.equal(await qty(p),delivered);await go('close');await go('return')
 await go('research');await go('custom');await p.locator('#customSize').selectOption('64x64')
 await go('rock/0');await go('customGo');await wait(200)
 assert.equal((await read(p)).map,'64x64');assert.deepEqual((await db(p)).custom.rocks,[0])
 assert.deepEqual(errors,[]);console.log('✓ pinch, eight viewports, jam recovery, expansion, next day, daily settlement and replay, custom editor')
}finally{await b.close();server.close()}
