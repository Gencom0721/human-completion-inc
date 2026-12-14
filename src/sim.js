import {zoneAt,district} from './world.js'
import {HZ,dirs,machines,products,price,validate} from './data.js'
import {trace,receive,outcome,outage,scoreOrder} from './mission.js'
export function next(i,d,o,n=1){
 const [dx,dy]=dirs[d],x=i%o.w+n*dx,y=Math.floor(i/o.w)+n*dy
 return x>=0&&y>=0&&x<o.w&&y<o.h?x+y*o.w:-1
}
export const sides=(i,o)=>[0,1,2,3].map(d=>next(i,d,o)).filter(j=>j>=0)
const transit=new Set(['belt','bridge','arm','store','split','portal','out','gate'])
const lab={
 pen:{human:'draft'},deadline:{draft:'artist'},book:{human:'fan'},ears:{human:'cat',cyber:'ecat'},money:{human:'rich'},
 why:{human:'philo'},ot:{office:'tired'},manage:{human:'boss',boss:'meeting'},brain:{human:'double'}
}
export function transform(p,k,m){
 let id=p.id
 if(!transit.has(k))p.ok=false
 switch(k){
 case 'press':id='human';break
 case 'coffee':id=({human:'office',office:'awake',dev:'senior',pcuser:'dev',awake:'awake',senior:'senior'})[id]||'chaos';break
 case 'pc':id=id==='human'?'pcuser':'chaos';break
 case 'chip':id=id==='body'?'cyber':id==='cat'?'ecat':'echo';break
 case 'lab':id=m==='badchip'?'echo':lab[m]?.[id]||'chaos';break
 case 'trait':p.trait=m;id=m==='blank'?'npc':id==='cyber'?'ai':id==='body'?'chaos':id;break
 case 'gate':p.ok=products[id].value>0;break
 case 'rec':return {id:'body',trait:null,ok:false,stress:0,bonus:0}
 }
 p.id=id
 if(id==='dev')p.trait='code'
 if(id==='boss'||id==='meeting')p.trait='boss'
 if(id==='rich')p.trait='rich'
 return p
}
export function period(o,n){
 let t=machines[n.k].time
 if(o.variant==='monday'&&n.k==='coffee')t=Math.round(t*1.3)
 for(const p of o.perks){
   if(p==='supply'&&['vat','brain'].includes(n.k))t=Math.round(t*.75)
   if(p==='sprint'&&['arm','belt'].includes(n.k))t=Math.round(t*.6)
   if(p==='stamp'&&n.k==='gate')t=Math.round(t*.5)
   if((p==='caffeine'&&n.k==='coffee')||(p==='pair'&&n.k==='press'))t=Math.round(t*.7)
 }
 if(o.owned&&Number.isInteger(n.i)){
   const type=district(o,zoneAt(o,n.i)).type
   if(type==='supply'&&['brain','vat'].includes(n.k))t*=.75
   if(type==='research'&&['lab','trait','chip'].includes(n.k))t*=.65
   if(type==='power'&&!transit.has(n.k))t*=.8
   if(type==='freight'&&['belt','arm'].includes(n.k))t*=2/3
   if(type==='recycle'&&n.k==='rec')t*=.5
 }
 return Math.max(3,Math.round(t))
}
const blank=id=>({id,trait:null,ok:false,stress:0,bonus:0})
export function createSim(o,a,previous=null){
 const err=validate(o,a);if(err)throw Error(err)
 const s={o,a,tick:0,qty:0,total:0,waste:0,earned:0,recovered:0,last:0,series:[0],seen:{},events:[],done:false,meetings:0}
 if(o.goals)s.progress=previous?.progress?.slice()||o.goals.map(()=>0)
 if(previous)for(const k of ['tick','qty','total','waste','earned','recovered','last','series','seen','meetings'])s[k]=previous[k]
 s.nodes=a.map((n,i)=>{
   if(!n)return null
   const old=previous?.nodes[i]
   const fresh={q:[],p:null,t:0,hold:0,jam:0,status:'idle',active:0,blocked:0,hungry:0,count:0,wait:0,turn:0,accept:-1,flash:-100,stamp:s.tick,from:i}
   const data=old&&old.k===n.k&&old.m===n.m?old:fresh
   return {...data,...n,i,adj:sides(i,o),period:period(o,{...n,i}),zone:o.owned?district(o,zoneAt(o,i)).type:null,pair:null}
 })
 s.live=s.nodes.filter(Boolean)
 const ports=s.live.filter(n=>n.k==='portal')
 ports.forEach((n,i)=>n.pair=ports[i^1]?.i??null)
 return s
}
export function route(s,n,all=false){
 const {o,nodes}=s
 if(n.k==='out'||n.k==='turbo')return []
 let dst=next(n.i,n.d,o)
 if(n.k==='bridge')return [next(n.i,n.d,o,2)]
 if(n.k==='portal'){
   const partner=nodes[n.pair]
   return partner?[next(partner.i,partner.d,o)]:[]
 }
 if(n.k==='arm'&&!nodes[dst])dst=next(n.i,n.d,o,2)
 if(n.k==='split'){
   const v=[dst,next(n.i,(n.d+1)%4,o),next(n.i,(n.d+3)%4,o)]
   return v.slice(n.turn).concat(v.slice(0,n.turn))
 }
 if(!all&&n.p?.trait==='rush'&&n.jam>=HZ){
   const side=next(n.i,(n.d+1)%4,o);if(nodes[side]?.k==='belt')return [dst,side]
 }
 return [dst]
}
function accept(n,p){
 if(!n||['brain','vat','turbo'].includes(n.k))return false
 if(n.k==='press')return ['body','brain'].includes(p.id)&&!n.q.some(x=>x.id===p.id)
 if(p.id==='brain'&&!transit.has(n.k))return false
 return n.q.length+Number(!!n.p)<(n.k==='store'?n.zone==='store'?9:5:1)
}
function begin(n){
 if(n.p)return
 if(n.k==='vat'||n.k==='brain')n.p=blank(n.k==='brain'?'brain':'body')
 else if(n.k==='press'){
   if(n.q.length<2)return
   const body=n.q.find(p=>p.id==='body')
   n.q.length=0;n.p=blank('body')
   if(body?.path)n.p.path={...body.path}
 }else if(n.q.length){
   n.p=n.q.shift();n.from=n.p.from
   if(n.p.trait==='rest'&&n.k==='store'&&!n.p.rested){n.hold=20;n.p.rested=true;n.p.bonus+=5}
 }
 if(n.p)n.t=0
}
function ship(s,n){
 const p=n.p
 s.total++
 const valid=p.ok&&products[p.id].value>0
 if(valid){
  const value=Math.max(0,products[p.id].value+p.bonus-Math.floor(p.stress/20))
  s.earned+=p.trait==='rich'?Math.floor(value*1.2):value
  s.seen[p.id]=(s.seen[p.id]||0)+1
 }
 let good=valid&&(s.o.target==='any'||p.id===s.o.target)
 if(s.o.goals)good=receive(s,n,p,valid)
 else if(good){
   s.qty++;s.last=s.tick
   if(s.o.perks.includes('extra')&&s.qty%11===10)s.qty++
 }else s.waste++
 s.events.push({i:n.i,k:'ship',id:p.id,good})
 n.result=s.events.at(-1).good
 n.p=null;n.flash=s.tick;n.count++
}
function refreshTraits(s,n){
 let boost=false,pc=false,managers=0,joy=false,rich=false
 for(const i of n.adj){
   const other=s.nodes[i];if(!other)continue
   if(other.k==='turbo')boost=true
   if(other.k==='pc')pc=true
   const p=other.p;if(!p)continue
   if(p.trait==='boss')managers++
   if(p.trait==='joy')joy=true
   if(p.trait==='rich')rich=true
   if(n.p?.trait==='social'&&!n.p.talked&&!p.talked&&products[p.id].value&&products[n.p.id].value){
     for(const u of [n,other]){u.hold+=8;u.p.bonus+=6;u.p.talked=true}
     s.meetings++;s.events.push({i:n.i,k:'chat'})
   }
 }
 n.boost=boost||pc&&n.p?.trait==='code'
 n.rate=1+(n.boost&&s.tick%2===0?1:0)+(s.tick%4===0?(managers===1?1:managers>1?-1:0):0)
 n.stressDelta=(rich?2:1)-(joy?1:0)
}
export function step(s,trial=false){
 if(s.done)return s
 s.tick++;s.events.length=0
 const {o,tick,nodes,live}=s
 const onBreak=o.variant==='break'&&tick%300<40&&tick>=300
 const proposals=new Map()
 if(onBreak){for(const n of live)n.status='break'}
 else{
   for(const n of live)begin(n)
   for(const n of live)refreshTraits(s,n)
   for(const n of live){
     if(o.goals&&outage(s,n)){n.status='break';continue}
     if(o.shift==='pulse'&&tick%160<80&&(n.k==='lab'||n.k==='trait'))n.rate*=2
     if(n.k==='turbo'){n.status='active';n.active++;continue}
     if(!n.p){n.status='idle';n.hungry++;continue}
     if(n.hold>0){n.status='wait';n.hold--;n.wait++;continue}
     if(n.t<n.period){
       n.status='active';n.active++;n.t=Math.min(n.period,n.t+n.rate)
       if(n.t<n.period)continue
       if(n.k==='out'){ship(s,n);continue}
       const recycled=o.goals&&n.k==='rec'?n.p.id:null
       n.p=transform(n.p,n.k,n.m)
       if(recycled)n.p.path={recycled}
       if(o.goals)trace(n.p,n.k,n.boost)
       if(n.k==='gate')n.result=n.p.ok
       if(n.k==='rec'){s.recovered++;if(n.zone==='recycle')n.p.bonus+=6}
       n.flash=tick
       if(!transit.has(n.k)||n.k==='gate')s.events.push({i:n.i,k:n.k,id:n.p.id})
     }
     const paths=route(s,n)
     const j=paths.find(i=>accept(nodes[i],n.p))
     n.status='jam'
     if(j===undefined)continue
     if(!proposals.has(j))proposals.set(j,[])
     proposals.get(j).push(n)
   }
   // Each target arbitrates against the same pre-transfer state, round robin by tile index.
   for(const [j,list] of proposals){
     const dst=nodes[j],n=list.find(m=>m.i>dst.accept)||list[0]
     if(!n.p)continue
     if(n.k==='split')n.turn=(n.turn+route(s,n).indexOf(j)+1)%3
     n.p.from=n.k==='portal'?n.pair:n.i
     n.lastTo=j;n.sent=tick
     if(n.k==='portal')nodes[n.pair].pulse=tick
     s.events.push({k:'transfer',i:n.i,from:n.p.from,to:j,id:n.p.id,cleared:n.jam>=HZ*.75})
     dst.q.push(n.p);dst.accept=n.i
     n.p=null;n.t=0;n.jam=0;n.count++;n.status='active'
   }
   for(const n of live)if(n.status==='jam'){
    n.jam++;n.blocked++;n.p.stress+=n.stressDelta
   }
 }
 if(tick%HZ===0){s.series.push(s.qty);if(s.series.length>601)s.series.shift()}
 if(!trial&&((o.seconds&&tick>=o.seconds*HZ)||((o.mode==='limit'||o.goals)&&s.qty>=o.quota)))s.done=true
 return s
}
export function report(s){
 const {o,qty,last,tick,waste,total,earned,series,recovered}=s
 const work=s.live.filter(n=>n.k!=='turbo')
 const slow=work.slice().sort((a,b)=>b.blocked-a.blocked)[0]
 const idle=work.filter(n=>n.k!=='out').sort((a,b)=>b.hungry-a.hungry)[0]
 const util=work.reduce((v,n)=>v+n.active,0)/Math.max(1,work.reduce((v,n)=>v+tick-n.stamp,0))
 const base={qty,last,tick,waste,total,earned,recovered,series,pass:qty>=o.quota,util:Math.round(util*100),cost:price(s.a),area:s.live.length-o.exits.length,slow:slow?.blocked?{i:slow.i,k:slow.k,t:slow.blocked}:null,idle:idle?.hungry?{i:idle.i,k:idle.k,t:idle.hungry}:null,seen:s.seen,meetings:s.meetings}
 return o.goals?outcome(s,base):base
}
export function replay(o,a){
 if(!o.seconds)throw Error('不能提交沙盒记录')
 const s=createSim(o,a)
 while(!s.done)step(s)
 return report(s)
}
export function compare(a,b,metric='qty'){
 if(metric==='stars')return scoreOrder(a,b)
 if(metric==='time')return a.last-b.last||a.cost-b.cost||a.area-b.area
 if(metric==='cost')return a.cost-b.cost||a.area-b.area||a.last-b.last
 if(metric==='area')return a.area-b.area||a.cost-b.cost||a.last-b.last
 return (b.day||0)-(a.day||0)||(b.lifetime||0)-(a.lifetime||0)||b.qty-a.qty||a.cost-b.cost||a.area-b.area||a.last-b.last
}
