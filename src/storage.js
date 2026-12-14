import {VERSION,makeOrder,validate,dayKey} from './data.js'
import {pack,unpack,relocate} from './world.js'
export const storeKey='hci_v2'
export function draftOf(o,a,pins=[]){
 const {day,perks,date,owned,cash,claimed,lifetime,size}=o
 return {version:VERSION,day,perks,date,owned,cash,claimed,lifetime,size,entries:pack(a),pins}
}
export function readDraft(o,d){
 const a=d.entries?unpack(o,d.entries):d.a
 const err=validate(o,a)
 if(err)throw Error(err)
 return a
}
export function migrate(legacy){
 const warnings=[],db={...legacy,version:VERSION,drafts:{},pending:[],records:legacy.records||[]}
 for(const [key,d] of Object.entries(legacy.drafts||{})){
  try{
   const [mode,arg]=key.split(':')
   if(!['sandbox','limit','endless','tutorial'].includes(mode)){
    db.historyDrafts??={};db.historyDrafts[key]=d
    continue
   }
   const o=makeOrder(mode,d.date||dayKey(),{...d,metric:arg})
   if(d.a?.length!==108)throw Error('旧地图尺寸无法识别')
   const a=relocate(d.a,{w:12,h:9},o)
   const err=validate(o,a)
   if(err)throw Error(err)
   db.drafts[o.id]=draftOf(o,a)
  }catch(e){warnings.push(key+' 迁移失败，原存档已保留。'+e.message)}
 }
 return {db,warnings}
}
export function readStorage(storage){
 const current=storage.getItem(storeKey)
 if(current)return {db:JSON.parse(current),warnings:[]}
 const old=storage.getItem('hci_v1')
 if(!old)return {db:{},warnings:[]}
 if(!storage.getItem('hci_v1_backup'))storage.setItem('hci_v1_backup',old)
 const result=migrate(JSON.parse(old))
 storage.setItem(storeKey,JSON.stringify(result.db))
 return result
}
export function payout(o,r){
 if(!r.pass||o.mode!=='endless'||o.claimed>=o.day)return o
 const profit=175+Math.min(280,Math.floor(r.earned/9))+Math.min(95,Math.max(0,r.qty-o.quota)*2)
 return {...o,cash:o.cash+profit,claimed:o.day,lifetime:o.lifetime+r.qty}
}
