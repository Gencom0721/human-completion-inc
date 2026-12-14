import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {generateAll} from './generate.mjs'
import {chapters} from './plans.mjs'
import {unpack,pack,cellName} from '../../src/world.js'
import {products,machines,modeName,validate,HZ,price} from '../../src/data.js'
import {replay} from '../../src/sim.js'
import {REVISION,tags} from '../../src/mission.js'

const levels=generateAll()
const seen=new Set(),signatures=new Set(),similar=[],pairs=[],byTier=[0,0,0,0,0]
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const fingerprint=({o,graph})=>digest([graph.replace(/\s+/g,' '),o.goals.map(g=>[g.id,g.trait,g.via,g.from]),o.shift])
const features=({o,graph})=>new Set([...graph.split(/\s*[|>,]\s*/).flatMap(part=>{
 const tokens=part.split(' ')
 return tokens.slice(1).map((k,i)=>tokens[i]+'→'+k)
}),...o.goals.map(g=>g.id+':'+g.via.join('+')+(g.trait||'')),'shift:'+o.shift,'layout:'+o.terrain])
const checks=[]
for(const level of levels){
 const {o,solution,result,alt}=level
 const id=o.level
 assert(!seen.has(id),id);seen.add(id)
 const f=fingerprint(level)
 assert(!signatures.has(f),'duplicate '+id);signatures.add(f)
 const set=features(level)
 for(const [name,other] of pairs){
   const score=[...set].filter(k=>other.has(k)).length/new Set([...set,...other]).size
   if(score>=.75)similar.push([name,id,+score.toFixed(3)])
 }
 pairs.push([id,set])
 assert.equal(o.revision,REVISION);assert(o.seconds>0&&o.budget>0)
 assert(new Set(o.exits).size===o.goals.length&&o.goals.every(g=>o.exits.includes(g.port)&&g.count>0))
 assert([...o.rocks,...o.exits].every(i=>i>=0&&i<o.w*o.h));assert.equal(new Set(o.rocks).size,o.rocks.length)
 const initial=unpack(o,o.initial),a=unpack(o,solution)
 assert(!validate(o,initial)&&!replay(o,initial).pass,id+' initial')
 assert.deepEqual(pack(a),solution)
 // Rebuild from missing cells through the same incremental constraints as the editor.
 for(const [i] of solution)if(!initial[i]){initial[i]=a[i];assert.equal(validate(o,initial),'',id+' construction')}
 assert.deepEqual(initial,a)
 const r=replay(o,a)
 assert(r.pass&&r.stars===3&&r.economy&&r.speed&&r.waste===0,id)
 assert.equal(price(a),r.cost);assert(r.cost<=o.budget&&r.last<=o.seconds*HZ)
 assert.deepEqual(r.progress,o.goals.map(g=>g.count));assert.equal(r.tick,result.tick)
 assert.equal(a.filter(n=>n?.k==='vat').length,o.caps.vat)
 if(alt){
  const b=unpack(o,alt.entries),ar=replay(o,b)
  assert(ar.pass&&ar.last===alt.result.last&&ar.waste===0)
  assert.notDeepEqual(a,b)
 }
 byTier[o.difficulty-1]++
 checks.push({id,fingerprint:f,stars:r.stars,units:r.qty,ticks:r.last,cost:r.cost,alternateStars:alt?.result.stars||0})
}
const summary={revision:REVISION,total:levels.length,main:levels.filter(l=>l.o.no<11).length,secret:levels.filter(l=>l.o.no===11).length,threeStars:checks.filter(r=>r.stars===3).length,alternates:checks.filter(r=>r.alternateStars).length,byTier,duplicates:levels.length-signatures.size,similar,checks}
const catalog={chapters,levels:levels.map(l=>l.o)}
const solutions=Object.fromEntries(levels.map(({o,solution,result,alt,graph})=>[o.level,{solution,result,alt,graph}]))
const docs=['# 人类复兴计划 · 关卡与验证记录','',
 '规则版本 `'+REVISION+'`。'+summary.main+' 关主线、'+summary.secret+' 关隐档，均经过正式生产模拟。首星要求完成全部订单，审计关还须零错单。另两颗星分别奖励造价和限时零退回，可在同一次生产中取得。参考成绩只是一种可行解。','',
 '难度 1 至 5 级各有 '+byTier.join('、')+' 关。评分综合待补工位、工种数、履历约束、口岸数量和特殊班次。'+summary.alternates+' 关另有独立可执行布局。','',
 '将有向工序、合同和班次归一化后，忽略数量、造价、时限和障碍，精确重复 '+summary.duplicates+' 组。按相邻工序、目标、班次和地形集合计算 Jaccard 相似度，达到 0.75 的候选有 '+similar.length+' 组。'+(similar.length?'需人工关注 '+similar.map(v=>v.join(' / ')).join('，')+'。':''),'',
 '执行 `npm run campaign:generate` 重新生成。执行 `npm run test:campaign` 按当前模拟器复算并比对已发布文件。完整地图与限制见 [关卡数据](../src/campaign.generated.json)，逐关参考布局和复算记录见 [解集](../tests/fixtures/revival.json) 与 [报告](revival-report.json)。','',
 '六章依次开放，每章第十站为考核。该章考核合格且主线累计 22 星可进入隐藏站。每日特派依据北京时间轮换工艺和班次，使用独立草稿及榜单。']
for(const [ch,[name,loc,who,story,ending]] of chapters.entries()){
 docs.push('','## '+(ch+1)+' · '+name+' / '+loc,'',story+' '+ending,'',
 '|站点|关卡|目标与口岸|规则及解题要点|地图|难度|预算 / 三星造价|时限 / 三星秒数|参考造价 / 秒数|备选星|','|---|---|---|---|---|---:|---:|---:|---:|---:|')
 for(const {o,result:r,alt} of levels.filter(l=>l.o.chapter===ch)){
  const goals=o.goals.map(g=>cellName(g.port,o)+' '+products[g.id].name+'×'+g.count+' '+[modeName(g.trait),...g.via.map(k=>k==='rec'&&g.from?'回收'+products[g.from].name:tags[k])].filter(Boolean).join('+')).join('，')
  docs.push('|'+[o.level,o.title,goals,o.rule+'。'+o.hint,o.size,o.difficulty,o.budget+' / '+o.stars.cost,o.seconds+' / '+o.stars.tick/HZ,r.cost+' / '+r.tick/HZ,alt?.result.stars||'—'].join('|')+'|')
 }
}
function publish(file,content){
 if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),content,'Generated data changed, run campaign:generate: '+file)
 else writeFileSync(file,content)
}
mkdirSync('tests/fixtures',{recursive:true})
publish('src/campaign.generated.json',JSON.stringify(catalog)+'\n')
publish('tests/fixtures/revival.json',JSON.stringify(solutions)+'\n')
publish('docs/revival-report.json',JSON.stringify(summary,null,2)+'\n')
publish('docs/人类复兴计划.md',docs.join('\n')+'\n')
console.log(JSON.stringify({...summary,checks:undefined}))
