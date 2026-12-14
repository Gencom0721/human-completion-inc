import {test} from 'node:test'
import assert from 'node:assert/strict'
import data from './fixtures/revival.json' with {type:'json'}
import {levels,chapters,dispatchOrder,findLevel,progressOf,recordMission,playable,nextLevel} from '../src/campaign.js'
import {dayKey,validate,VERSION} from '../src/data.js'
import {unpack,pack} from '../src/world.js'
import {createSim,step,replay,report} from '../src/sim.js'
import {REVISION} from '../src/mission.js'
import {verifyTicket} from '../server.mjs'
import {generate} from '../tools/campaign/generate.mjs'
import {plans} from '../tools/campaign/plans.mjs'

test('每份交付在浏览器逐帧路径、即时回放与服务端复算中一致',()=>{
 assert.equal(levels.length,66)
 for(const o of levels){
  const {solution,result,alt}=data[o.level],a=unpack(o,solution)
  const s=createSim(o,a)
  assert(s.live.every(n=>!n.q.length&&!n.p))
  while(!s.done)step(s)
  const r=report(s)
  assert.equal(r.stars,3);assert.equal(r.tick,result.tick);assert.equal(r.cost,result.cost)
  assert.deepEqual(r.progress,o.goals.map(g=>g.count))
  const rec=verifyTicket({version:VERSION,revision:REVISION,date:dayKey(),level:o.level,mode:'campaign',metric:'stars',entries:solution,stars:99,time:0})
  assert.equal(rec.stars,3);assert.equal(rec.tick,r.tick);assert.equal(rec.key,o.id)
  assert(replay(o,unpack(o,alt.entries)).pass)
 }
})
test('主线、隐藏站、独立草稿、最佳布局与章节解锁',()=>{
 const db={drafts:{old:'safe'}},state=progressOf(db)
 assert.equal(chapters.length,6);assert.equal(levels.filter(o=>playable(state,o)).length,1)
 for(const o of levels){
  assert(playable(state,o),o.level)
  const a=unpack(o,data[o.level].solution),r=replay(o,a)
  if(o.no===10)assert(!playable(state,levels.find(n=>n.no===11&&n.chapter===o.chapter)))
  recordMission(state,o,a,r)
  const best=state.best[o.level]
  const partial=unpack(o,o.initial);recordMission(state,o,partial,replay(o,partial))
  assert.deepEqual(state.best[o.level],best)
  assert.equal(replay(o,unpack(o,best.entries)).stars,3)
  if(nextLevel(o))assert(playable(state,nextLevel(o)))
 }
 assert(state.awards.includes('city')&&state.awards.includes('all'))
 assert.deepEqual(db.drafts,{old:'safe'});assert.deepEqual(progressOf(JSON.parse(JSON.stringify(db))),state)
})
test('无源、改动固定站、未通过质检、超预算或伪造分数均不能过关',()=>{
 const o=findLevel('01-01'),a=unpack(o,data[o.level].solution)
 const bad=a.map(n=>n?.k==='gate'?{k:'belt',d:n.d}:n)
 assert.equal(replay(o,bad).pass,false)
 assert.throws(()=>verifyTicket({version:VERSION,revision:REVISION,level:o.level,mode:'campaign',metric:'stars',date:dayKey(),entries:pack(bad),stars:3}))
 assert(validate({...o,budget:1},a))
 assert(validate(o,a.map(n=>n?.k==='vat'?null:n)))
 const extra=a.slice();extra[extra.findIndex((n,i)=>!n&&!o.rocks.includes(i))]={k:'vat',d:0}
 assert(validate({...o,budget:9999},extra))
 const b=findLevel('05-04'),original=unpack(b,data[b.level].solution)
 assert(!replay({...b,goals:b.goals.map(g=>({...g,via:['bridge']}))},original).pass)
 assert(!replay({...b,goals:b.goals.map(g=>({...g,port:-1}))},original).pass)
 assert(!replay({...b,goals:b.goals.map(g=>({...g,from:'npc'}))},original).pass)
 const slow=replay({...o,stars:{...o.stars,tick:1}},a)
 assert(slow.pass&&slow.stars===2)
})
test('每日特派可重复生成，按日期独立结算，全年抽样验证真实班次',()=>{
 const ids=new Set()
 for(let day=0;day<365;day+=5){
  const date=new Date(Date.UTC(2025,0,1+day)).toISOString().slice(0,10)
  const o=dispatchOrder(date)
  assert.equal(o.date,date);assert.equal(o.mode,'dispatch');assert.equal(validate(o,unpack(o,o.initial)),'')
  assert(!replay(o,unpack(o,o.initial)).pass)
  const plan=[...plans[o.chapter][o.no-1]];plan[3]=o.shift;plan[6]=o.terrain
  const reference=generate(o.chapter,o.no,plan,o.seed)
  const r=verifyTicket({version:VERSION,revision:REVISION,level:o.level,mode:'dispatch',metric:'stars',date,entries:reference.solution})
  assert.equal(r.stars,3);ids.add(r.key)
 }
 assert.equal(ids.size,73)
})
