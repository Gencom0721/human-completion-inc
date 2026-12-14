// Pure rules shared by gameplay, replay, generation and server verification.
export const REVISION='revival-1'
export const tags={bridge:'高架',arm:'机械臂',store:'入库',rested:'午休',talked:'交谈',portal:'穿梭',rec:'再生',split:'分流',boost:'加速',stamp:'复检',chip:'植芯',pc:'电脑',press:'组装',lab:'实验',trait:'赋格'}
export const shifts={
 normal:'常规供电',break:'每逢第 15 秒停机 2 秒',monday:'咖啡加工耗时增加 30%',serial:'分批收货，按清单顺序依次开放收货口',
 ration:'原料舱每 10 秒停供 3 秒',night:'每 12 秒停运传送带 3 秒，高架和机械臂照常运作',audit:'任何错单或漏检均判定考核失败',
 cold:'设备冷启动，前 6 秒只为培养舱、大脑舱和运输设备供电',dock:'出货电梯每 9 秒关闭 3 秒',pulse:'每 8 秒的前 4 秒，仅实验台和人格机以双倍速运转'
}
export function outage(s,n){
 const {shift}=s.o,t=s.tick
 return shift==='ration'?(n.k==='brain'||n.k==='vat')&&t%200>=140:
 shift==='night'?n.k==='belt'&&t%240>=180:shift==='dock'?n.k==='out'&&t%180>=120:
 shift==='cold'?t<=120&&!['vat','brain','belt','arm','store','bridge','portal','split'].includes(n.k):false
}
export function trace(p,k,boost){
 const path=p.path??={}
 path[k]=true
 if(boost)path.boost=true
 if(k==='gate')p.stamps=(p.stamps||0)+1
}
function fits(g,p,i){
 return g.id===p.id&&(g.port==null||i===g.port)&&(!g.trait||g.trait===p.trait)&&(!g.from||g.from===p.path?.recycled)&&
   g.via.every(k=>k==='stamp'?p.stamps>=2:k==='talked'||k==='rested'?p[k]:p.path?.[k])
}
export function receive(s,n,p,valid){
 const {goals,shift}=s.o
 const found=valid?goals.findIndex(g=>fits(g,p,n.i)):-1
 if(found<0){s.waste++;return false}
 const active=shift!=='serial'||found===goals.findIndex((g,i)=>s.progress[i]<g.count)
 if(active&&s.progress[found]<goals[found].count){
   s.progress[found]++;s.qty++;s.last=s.tick
 }
 return true
}
export function outcome(s,base){
 const pass=s.qty>=s.o.quota&&(s.o.shift!=='audit'||!s.waste)
 const stars=s.o.stars
 const economy=base.cost<=stars.cost
 const speed=base.last<=stars.tick&&base.waste<=stars.waste
 return {...base,pass,progress:[...s.progress],stars:pass?1+Number(economy)+Number(speed):0,economy,speed}
}
export const scoreOrder=(a,b)=>b.stars-a.stars||a.last-b.last||a.cost-b.cost||a.waste-b.waste||a.area-b.area
export function checkMission(o,a){
 const used={}
 for(const [i,k,d,m] of o.fixed){
   const n=a[i]
   if(!n||n.k!==k||n.d!==d||n.m!==m)return '铆钉标记的设施已固定'
 }
 for(const n of a)if(n){
   used[n.k]=(used[n.k]||0)+1
   if(used[n.k]>(o.caps[n.k]??Infinity))return '该设备已到本关配额上限'
 }
 return ''
}
