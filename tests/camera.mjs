import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,logErrors,button} from './launch.mjs'
import {gameServer} from '../server.mjs'
const dir='deliverables/camera'
mkdirSync(dir,{recursive:true})
const server=gameServer({file:null})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port+'/'
const b=await launch(),errors=[],rows=[]
try{
 for(const [width,height] of [[740,360],[1280,720]]){
  const phone=width<900,tag=width+'x'+height
  const p=await b.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,deviceScaleFactor:1})
  p.setDefaultTimeout(4500);logErrors(p,errors)
  const go=k=>phone?button(p,k).tap():button(p,k).click()
  const read=()=>p.locator('#world').evaluate(el=>JSON.parse(el.dataset.camera))
  const capture=async(label,ms=920)=>{
   await p.waitForTimeout(ms)
   const m=await read()
   await p.screenshot({path:dir+'/'+tag+'-'+label+'.png'})
   const row={tag,label,...m}
   rows.push(row)
   console.log(tag,label,m.tile.toFixed(1),m.zoom.toFixed(3),m.columns.toFixed(2),m.rows.toFixed(2),m.floorPct.toFixed(2),m.center.map(x=>x.toFixed(1)))
   writeFileSync(dir+'/measurements.json',JSON.stringify(rows,null,2))
   return m
  }
  await p.goto(url);await p.evaluate(()=>document.fonts.ready)
  await go('research');await go('complex')
  const first=await capture('01-default',670)
  assert.equal(first.map,'40x30');assert.equal(first.zoom,1);assert.equal(first.tile,phone?54:88)
  assert(first.stagePct>99.8)
  assert(await p.locator('#message').isVisible());await go('dismiss');assert(await p.locator('#message').isHidden())
  await go('preset/close');const close=await capture('02-close')
  assert(close.zoom>1.83)
  await go('preset/build');await p.waitForTimeout(850)
  if(phone){
   await go('tool/hand')
   const session=await p.context().newCDPSession(p)
   const touch=async(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
   await touch('touchStart',223,168)
   for(let j=1;j<=9;j++)await touch('touchMove',223+j*13,168-j*2)
   await touch('touchEnd');await go('tool/belt')
  }else{
   await p.mouse.move(516,366);await p.mouse.down({button:'middle'})
   await p.mouse.move(695,338,{steps:13});await p.mouse.up({button:'middle'})
   await p.mouse.move(630,392)
  }
  const build=await capture('03-build',440);assert.equal(build.zoom,1);assert(build.center[0]<first.center[0]-1.5)
  await go('preset/region');await capture('06-region')
  await go('fit');const wide=await capture('04-global',1200)
  assert.equal(wide.mode,'global');assert(wide.columns>=39.99&&wide.rows>=29.99)
  if(phone)await go('homeView');else await p.keyboard.press('Home')
  await p.waitForTimeout(950);assert.equal((await read()).zoom,1)
  const mini=p.locator('#mini')
  if(!await mini.isVisible())await go('minimap')
  const r=await mini.boundingBox()
  if(phone)await p.touchscreen.tap(r.x+r.width*.988,r.y+r.height*.48)
  else await p.mouse.click(r.x+r.width*.988,r.y+r.height*.48)
  if(phone)await go('minimap')
  const edge=await capture('05-edge',520);assert(edge.center[0]>32);assert(edge.stagePct>80&&edge.stagePct<100)
  await go('return');await go('research');await go('sandbox');await go('openSandbox')
  const sandbox=await capture('07-sandbox',1120);assert.equal(sandbox.tile,first.tile);assert.equal(sandbox.map,'40x30')
  await p.waitForTimeout(2720);assert(await p.locator('#message').isHidden())
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await b.close();server.close()}
