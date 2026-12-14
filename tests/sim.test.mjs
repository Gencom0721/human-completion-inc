import test from 'node:test'
import assert from 'node:assert/strict'
import {VERSION,makeOrder,starter,validate,dayKey,gapAt,price} from '../src/data.js'
import {step,report,createSim,compare,replay,next,period,route} from '../src/sim.js'
import {sizes,unpack,pack,available,expand,cellName,zoneAt,usable} from '../src/world.js'
import {showcase,complex,stressLayout} from '../src/showcase.js'
import {checkConfig,encodeCode,verifyCode} from '../src/platform.js'
import {draftOf,readDraft,readStorage,payout} from '../src/storage.js'
import {gameServer,verifyTicket} from '../server.mjs'
const run=(s,t)=>{for(let i=0;i<t;i++)step(s,true);return s}
const belt={k:'belt',d:0},day='2026-12-14'
test('七种日单按日期复现，初始双线均达标且与扩建无关',()=>{
 for(let n=13;n<20;n++){
  const date='2026-12-'+n,o=makeOrder('daily',date),a=starter(o,false)
  assert.deepEqual(o,makeOrder('daily',date,{owned:[0,4],day:77,perks:['supply']}))
  assert.equal(validate(o,a),'');assert(!starter(o)[gapAt(o)])
  assert(o.rocks.every(i=>!a[i]));assert.equal(o.seconds,60)
  const r=replay(o,a);assert(r.pass);assert.equal(r.tick,1200)
  console.log(date,o.size,r.qty+'/'+o.quota,price(a)+'/'+o.budget)
 }
})
for(const size of sizes)test(size+' 建造、旋转、拆除、管道、出口、分享、保存和复算',()=>{
 const o=makeOrder('custom',day,{size,rocks:[0]}),a=starter(o,false)
 assert.equal(validate(o,a),'');assert.equal(next(0,2,o),-1);assert.equal(next(o.w-1,0,o),-1)
 assert.equal(next(o.w*o.h-1,1,o),-1);assert.equal(next(0,3,o),-1)
 a[0]=belt;assert(validate(o,a));a[0]=null
 const free=a.findIndex((n,i)=>!n&&i>0);a[free]={...belt};assert(!validate(o,a));a[free].d=3;assert(!validate(o,a));a[free]=null
 const out=o.exits[0];a[out]=null;assert(validate(o,a));a[out]={k:'out',d:0}
 assert.deepEqual(unpack(o,pack(a)),a);assert.deepEqual(readDraft(o,JSON.parse(JSON.stringify(draftOf(o,a)))),a)
 assert.deepEqual(verifyCode(encodeCode(o,a)).a,a)
 const s=createSim(o,a);while(!s.done)step(s)
 assert.deepEqual(report(s),replay(o,a));assert(s.qty>=o.quota)
})
test('多字母坐标、自定义地图边界和非法布局',()=>{
 const o=makeOrder('custom',day,{size:'64x64'})
 assert.equal(cellName(4095,o),'BL64')
 assert.throws(()=>checkConfig({...o,rocks:[o.exits[0]]}))
 assert.throws(()=>checkConfig({...o,rocks:[4096]}))
 assert.throws(()=>unpack(o,[[8,'belt',2],[8,'belt',0]]))
 assert.throws(()=>verifyCode('HCI2-xxx'));assert.throws(()=>checkConfig({...o,size:'1024x5'}))
})
test('经营扩建保留所有在途物品、进度、队列、方向和记录，跨区出口接通',()=>{
 const o=makeOrder('endless',day),a=starter(o,false)
 const s=run(createSim(o,a),341),copy=structuredClone(s.nodes)
 assert(s.qty>0&&s.live.some(n=>n.p)&&s.live.some(n=>n.q.length))
 assert.equal(a.filter((_,i)=>usable(o,i)).length,192)
 assert.equal(available(o).length,8);assert.throws(()=>expand(o,0))
 const z=available(o).find(z=>z.port)
 const b=a.slice(),q=expand(o,z.id);b[z.door]={k:'out',d:0}
 const t=createSim(q,b,s)
 assert.equal(t.tick,341);assert.equal(t.qty,s.qty);assert.deepEqual(t.series,s.series)
 for(const n of s.live)assert.deepEqual(t.nodes[n.i],copy[n.i])
 assert.equal(q.budget-o.budget,360);assert.equal(q.cash,o.cash-z.cost);assert.equal(q.owned.length,5)
 assert.throws(()=>expand(q,z.id));assert.throws(()=>expand(q,available(q)[0].id))
 assert.equal(t.nodes[z.door].k,'out')
 assert.equal(period(q,{k:'belt',i:z.door-1}),6)
 const old=t.qty;run(t,130);assert(t.qty>old)
 const r=replay(q,b);assert(r.pass)
 const earned=payout(q,r);assert(earned.cash>q.cash);assert.equal(payout(earned,r).cash,earned.cash)
 assert.deepEqual(makeOrder('endless',day,earned).exits,q.exits)
})
test('所有分区均可逐步解锁，经营日结算和排行独立',()=>{
 let o=makeOrder('endless',day,{cash:60000}),a=starter(o,false)
 for(let i=0;i<60;i++){
  const z=available(o)[0];o=expand(o,z.id);if(z.port)a[z.door]={k:'out',d:0}
  assert(!validate(o,a))
 }
 assert.equal(o.owned.length,64);assert.equal(available(o).length,0);assert(usable(o,3071));assert(replay(o,a).pass)
 assert(compare({day:4,lifetime:100},{day:3,lifetime:500})<0)
 assert(compare({day:4,lifetime:101},{day:4,lifetime:100})<0)
})
test('实拆 H7 会传递堵塞，接回后有清除事件且继续交付',()=>{
 const [o,a]=showcase(),i=6*o.w+7
 let s=run(createSim(o,a),230),b=a.slice();b[i]=null
 s=run(createSim(o,b,s),135);const count=s.qty
 assert(s.nodes[i-1].jam>=15)
 s=createSim(o,a,s);let cleared=false
 for(let j=0;j<150;j++){step(s,true);if(s.events.some(e=>e.i===i-1&&e.cleared))cleared=true}
 assert(cleared);assert.equal(s.nodes[i-1].jam,0);assert(s.qty>count)
 assert(s.live.filter(n=>n.k==='gate').every(n=>n.count>0))
 assert(s.live.some(n=>n.k==='portal'&&n.pulse>0))
})
test('两条物流线在高架带下独立通过，货物不串线',()=>{
 const o=makeOrder('sandbox',day,{size:'12x9'}),a=Array(108).fill(null)
 for(const i of o.exits)a[i]={k:'out',d:0}
 for(const [i,k,d] of [[24,'vat',0],[25,'bridge',0],[27,'store',0],[14,'brain',1],[26,'belt',1],[38,'store',1]])a[i]={k,d}
 const s=run(createSim(o,a),152)
 assert.deepEqual(route(s,s.nodes[25]),[27])
 assert(s.nodes[27].p.id==='body'&&s.nodes[38].p.id==='brain')
 assert.equal(s.nodes[26].count,3)
})
test('旧存档先备份再迁移，错误布局保留原稿，记录与设置不丢失',()=>{
 const old=starter(makeOrder('tutorial'),false)
 const data={drafts:{'endless:01':{a:old,day:3,date:day,perks:['grant']},'sandbox:01':{a:[]}},seen:{dev:1},badges:['first'],settings:{muted:true},records:[{key:'daily:'+day,qty:23}]}
 const store=new Map([['hci_v1',JSON.stringify(data)]]),ls={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 const {db,warnings}=readStorage(ls),o=makeOrder('endless',day,db.drafts[VERSION+':endless:01'])
 assert.equal(store.get('hci_v1_backup'),JSON.stringify(data));assert.equal(store.get('hci_v1'),JSON.stringify(data))
 assert.equal(warnings.length,1);assert.equal(o.day,3);assert.equal(db.seen.dev,1);assert(db.settings.muted)
 assert.deepEqual(db.records,data.records);assert.deepEqual(db.badges,data.badges)
 const a=readDraft(o,db.drafts[o.id]);assert.deepEqual(a,starter(o,false));assert(replay(o,a).pass)
})
test('长时间运行、非可见区域生产和统计上限',()=>{
 const s=createSim(...stressLayout());run(s,20*180)
 assert(s.qty>2500);assert.equal(s.waste,0);assert(s.live.filter(n=>n.k==='out').every(n=>n.count>0))
 const small=createSim(...showcase());run(small,20*1800)
 assert.equal(small.series.length,601);assert(small.qty>3000)
})
test('服务端根据版本、地图和交付重新计算成绩，只接受每日和极限订单',async t=>{
 const server=gameServer({file:null});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close())
 const base='http://127.0.0.1:'+server.address().port
 const o=makeOrder('daily',dayKey()),a=starter(o,false)
 const ticket={version:VERSION,metric:'qty',date:o.date,mode:'daily',entries:pack(a),qty:999999}
 const post=body=>fetch(base+'/api/submit',{method:'POST',body:JSON.stringify(body)})
 assert.equal((await post(ticket)).status,200);assert.equal((await post(ticket)).status,200)
 const rows=await (await fetch(base+'/api/ranks?key='+encodeURIComponent(o.id))).json()
 assert.equal(rows.rows.length,1);assert.equal(rows.rows[0].qty,replay(o,a).qty)
 for(const bad of [{version:'1.0.0'},{mode:'sandbox'},{mode:'endless'},{entries:[]},{date:'invalid'}])assert.equal((await post({...ticket,...bad})).status,400)
 const x=makeOrder('limit',o.date,{metric:'time'})
 assert.equal(verifyTicket({...ticket,mode:'limit',metric:'time',entries:pack(starter(x,false))}).qty,15)
})

test('大型基地九区、八个出货口逐个交付，沙盒草稿独立',()=>{
 const [o,a]=complex(),s=run(createSim(o,a),1200)
 assert.equal(o.sectors.length,9);assert.equal(o.exits.length,8)
 assert(s.live.every(n=>n.k!=='out'||n.count>0));assert(s.qty>=200&&s.recovered>0);assert.equal(s.waste,0)
 const q=makeOrder('sandbox'),fresh=starter(q,false),t=run(createSim(q,fresh),500)
 assert.equal(q.size,'40x30');assert(t.live.length<40);assert(t.recovered&&t.seen.ai&&t.seen.office)
 assert(s.live.length<300);assert.notEqual(o.id,q.id)
})
test('不同世界尺寸共用同一建造格宽，俯瞰只由单独操作触发',async()=>{
 const {Camera,W}=await import('../src/camera.js')
 const original=globalThis.window,doc=globalThis.document
 try{
  globalThis.document={querySelector:()=>null}
  for(const [width,height,stage,tile] of [[740,360,273,54],[1280,720,569,88]]){
   globalThis.window={innerWidth:width,innerHeight:height,devicePixelRatio:2}
   for(const size of ['12x9','18x12','24x16','32x24','40x30','64x48','64x64']){
    const o=makeOrder('sandbox',day,{size}),v=new Camera()
    v.el={clientWidth:width,clientHeight:stage};v.get=()=>({high:true});v.reset(o)
    assert.equal(v.z,1);assert.equal(v.unit*W,tile)
    const i=v.pick(width*.45,stage*.56);v.zoom(1.3,width*.45,stage*.56);assert.equal(v.pick(width*.45,stage*.56),i)
    v.fit(false);assert.equal(v.mode,'global');assert(Math.abs(v.metrics().columns-o.w)<.01)
    v.home();assert.equal(v.z,1);assert.equal(v.mode,'build')
    v.look(o.w*.35,o.h*.4,1,true);v.move(0);assert(v.target,'a zero-time animation frame must keep the target')
    for(let n=0;n<100;n++)v.move(16)
    if(o.w>=32)assert(Math.abs(v.position()[0]-o.w*.35)<.01)
   }
  }
 }finally{globalThis.window=original;globalThis.document=doc}
})
