import {build} from 'esbuild'
import {launch,logErrors} from './launch.mjs'
import {gameServer} from '../server.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const server=gameServer({file:null})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const source=await build({stdin:{contents:`
 import {FactoryView} from './src/render.js'
 import {createSim,step,report} from './src/sim.js'
 import {makeOrder,starter} from './src/data.js'
 import {stressLayout} from './src/showcase.js'
 let game
 const canvas=document.getElementById('world')
 document.getElementById('home').hidden=true
 document.getElementById('factory').hidden=false
 document.getElementById('stage').style.flex='0 0 569px'
 const view=new FactoryView(canvas,()=>game)
 const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
 const pct=(a,q)=>a.slice().sort((a,b)=>a-b)[Math.floor(q*a.length)]
 function load(o,a){
  game={o,a,sim:createSim(o,a),phase:'edit',tool:'hand',high:true}
  view.reset(o)
  return game.sim
 }
 window.runBench=async count=>{
  const o=makeOrder('sandbox',undefined,{size:'64x64'}),a=Array(o.w*o.h).fill(null)
  o.exits=[]
  const parts=['vat','belt','chip','belt','trait','belt','gate','belt','store','out']
  for(let n=0;n<count/10;n++){
   const x=27+((n%5+2)%5-2)*11,y=32+(Math.floor(n/5)%2?1:-1)*Math.ceil(Math.floor(n/5)/2)*3
   for(let j=0;j<10;j++){
    const i=x+j+o.w*y,k=parts[j];a[i]={k,d:0,...(k==='trait'?{m:'joy'}:{})}
    if(k==='out')o.exits.push(i)
   }
  }
  const s=load(o,a)
  for(let i=0;i<360;i++)step(s,true)
  const vals=[],draw=[],sim=[],items=[],visible=[]
  let acc=0,last=0
  for(let n=0;n<113;n++){
   let t=await new Promise(requestAnimationFrame)
   while(last&&t-last<12)t=await new Promise(requestAnimationFrame)
   const dt=last?t-last:0;last=t;acc+=dt/50
   if(n>=17)vals.push(dt)
   while(acc>=1){
    const t0=performance.now();step(s,true);view.advance(s);acc--
    if(n>=17)sim.push(performance.now()-t0)
   }
   const t0=performance.now();view.draw(t,acc)
   if(n>=17){
    draw.push(performance.now()-t0)
    items.push(s.live.reduce((v,n)=>v+n.q.length+Number(!!n.p),0))
    const [ox,oy,k]=view.origin()
    visible.push(view.visible.filter(n=>{const [x,y]=view.pos(n.i);return x*k+ox>=0&&x*k+ox<view.w&&y*k+oy>=0&&y*k+oy<view.h}).length)
   }
  }
  return {count:s.live.length,visible:mean(visible),buffered:view.visible.length,items:mean(items),fps:1000/mean(vals),meanMs:mean(vals),p95Ms:pct(vals,.95),p99Ms:pct(vals,.99),simulationStepMs:mean(sim),drawMs:mean(draw),heapMiB:performance.memory?.usedJSHeapSize/1048576,frames:vals.length,orders:s.qty}
 }
 window.repro=async()=>{
  const scores=[]
  for(const [fps,kind] of [[15,'close'],[30,'global'],[60,'build']]){
   const o=makeOrder('daily','2026-12-14'),a=starter(o,false),s=load(o,a)
   if(kind==='global')view.fit(false)
   if(kind==='close')view.look(3,4,1.85)
   let frames=0
   for(let i=1;i<=60*fps;i++){
    const goal=Math.round(i*20/fps)
    while(s.tick<goal&&!s.done){step(s);view.advance(s)}
    view.draw(i*1000/fps,0);frames++
    if(i%60===0)await new Promise(requestAnimationFrame)
   }
   scores.push({fps,kind,qty:s.qty,waste:s.waste,last:s.last,earned:s.earned,drawSamples:frames})
  }
  const big=load(...stressLayout())
  for(let i=0;i<600;i++)step(big,true)
  view.fit(false);view.draw(performance.now(),0)
  return {scores,stress:{nodes:big.live.length,qty:big.qty,waste:big.waste,tick:big.tick}}
 }
`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false})
const b=await launch(),errors=[]
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 logErrors(p,errors)
 await p.route('**/game.js',r=>r.fulfill({contentType:'application/javascript',body:source.outputFiles[0].text}))
 await p.goto('http://127.0.0.1:'+server.address().port)
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(450)
 const data={browser:await b.version(),environment:'Headless Chrome, 1280x720 / 1280x569 stage, DPR 1, high, build 1x, 64x64. 10-cell supply-to-dock rows. Core canvas and simulation only with the same 12 ms minimum draw interval as high quality gameplay. 17 warm-up frames + 96 samples each.',samples:[]}
 for(const n of [10,30,50,100,200,500]){
  const row=await p.evaluate(k=>window.runBench(k),n)
  assert.equal(row.count,n);assert(row.orders>0)
  data.samples.push(row);console.log(n,'nodes',row.fps.toFixed(1),'fps',row.drawMs.toFixed(2),'ms draw')
  writeFileSync('deliverables/performance.json',JSON.stringify(data,null,2))
 }
 data.replay=await p.evaluate(()=>window.repro())
 const sums=data.replay.scores.map(({qty,last,waste,earned})=>[qty,last,waste,earned])
 for(const s of sums)assert.deepEqual(s,sums[0])
 console.log(data.replay)
 writeFileSync('deliverables/performance.json',JSON.stringify(data,null,2))
 assert.deepEqual(errors,[])
}finally{await b.close();server.close()}
