import {VERSION,makeOrder,validate,products} from './data.js'
import {replay} from './sim.js'
import {sizes,pack,unpack} from './world.js'
const http=typeof location!=='undefined'&&/^https?:$/.test(location.protocol)
export const client={verified:false,available:http}
export async function getRankings(key){
 if(!http)return null
 try{
  const r=await fetch('./api/ranks?key='+encodeURIComponent(key),{signal:AbortSignal.timeout(3300)})
  if(!r.ok)return null
  const data=await r.json();if(data.version!==VERSION||!Array.isArray(data.rows))return null
  client.verified=true;return data.rows
 }catch{return null}
}
export async function submit(ticket){
 if(!http)return false
 try{
  const r=await fetch('./api/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(ticket),signal:AbortSignal.timeout(6000)})
  const body=await r.json()
  return r.ok&&body.verified?true:r.status===400?'rejected':false
 }catch{return false}
}
export async function flush(db,save){
 if(!http)return
 for(const t of [...db.pending]){
   const ok=await submit(t)
   if(ok){db.pending=db.pending.filter(x=>x!==t);save()}
   if(!ok)break
 }
}
export function checkConfig(config){
 if(!config||!Object.hasOwn(products,config.target)||!products[config.target].value)throw Error('挑战产品无效')
 for(const [k,min,max] of [['budget',100,5000],['quota',1,160],['seconds',15,180]])if(!Number.isInteger(config[k])||config[k]<min||config[k]>max)throw Error('请检查预算、时限与数量范围')
 if(config.size&&!sizes.includes(config.size))throw Error('地图尺寸无效')
 const o=makeOrder('custom',undefined,config)
 if(!Array.isArray(config.rocks)||config.rocks.length>24||new Set(config.rocks).size!==config.rocks.length||config.rocks.some(i=>!Number.isInteger(i)||i<0||i>=o.w*o.h||o.exits.includes(i)))throw Error('障碍物位置无效')
}
export function encodeCode(o,a){
 const cfg={size:o.size,target:o.target,quota:o.quota,seconds:o.seconds,budget:o.budget,rocks:o.rocks}
 return 'HCI2-'+btoa(JSON.stringify([VERSION,cfg,pack(a)]))
}
export function verifyCode(code){
 if(code.length>180000||!/^HCI[12]-/.test(code))throw Error('挑战码格式错误')
 const [v,c,l]=JSON.parse(atob(code.slice(5)))
 const old=code.startsWith('HCI1-')&&v==='1.0.0'
 if(!old&&(v!==VERSION||!code.startsWith('HCI2-')))throw Error('模拟版本不一致')
 if(old)c.size='12x9'
 checkConfig(c)
 const o=makeOrder('custom',undefined,c)
 const a=old?l.map(n=>n?{k:n[0],d:n[1],...(n[2]?{m:n[2]}:{})}:null):unpack(o,l)
 const err=validate(o,a);if(err)throw Error(err)
 if(!replay(o,a).pass)throw Error('参考布局未通过复算')
 return {o,a}
}
