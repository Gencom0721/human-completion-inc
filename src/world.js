// World indices never change when a district comes online.
export const CW=8, CH=6, homeZones=[27,28,35,36]
export const sizes=['12x9','16x12','18x12','20x14','24x16','32x24','40x30','64x48','64x64']
export const keyOf=(w,h)=>w+'x'+h
export const zoneAt=(o,i)=>Math.floor(i%o.w/CW)+Math.floor(i/o.w/CH)*Math.ceil(o.w/CW)
export const usable=(o,i)=>i>=0&&i<o.w*o.h&&(!o.owned||o.owned.includes(zoneAt(o,i)))
export function cellName(i,o){
 let col=i%o.w+1,name=''
 while(col){col--;name=String.fromCharCode(65+col%26)+name;col=Math.floor(col/26)}
 return name+(Math.floor(i/o.w)+1)
}
export const core=o=>o.core||{x:0,y:0,w:o.w,h:o.h}
export function adjacent(o,id){
 const cols=Math.ceil(o.w/CW)
 return [id-cols,id+cols,id%cols?id-1:-1,id%cols<cols-1?id+1:-1].some(n=>o.owned.includes(n))
}
const specs=[
 ['物流仓库','仓库容量从 5 提至 9，新增出货口。',260,'store'],
 ['能源站','区内非运输设备耗时减少 20%。',340,'power'],
 ['研发部门','人格机、芯片机和实验台耗时减少 35%。',290,'research'],
 ['培养中心','身体与大脑培养耗时减少 25%。',320,'supply'],
 ['运输大厅','传送带和机械臂耗时减少 33%，新增出货口。',310,'freight'],
 ['回收站','回收耗时减半，回收件增加 6 产值。',210,'recycle']
]
export function district(o,id){
 const cols=Math.ceil(o.w/CW),x=(id%cols)*CW,y=Math.floor(id/cols)*CH
 const [title,effect,base,type]=specs[(id+Math.floor(id/cols)*3)%specs.length]
 const initial=homeZones.includes(id),level=Math.max(0,Math.max(Math.abs(id%cols-3.5),Math.abs(Math.floor(id/cols)-3.5))-1.5)
 return {id,x,y,title:initial?'中央车间':title,effect:initial?'生产基地，基础效率。':effect,type:initial?'base':type,
  cost:base+level*80,level,door:(y+2)*o.w+x+CW-1,port:!initial&&['freight','store'].includes(type)}
}
export function available(o){
 return Array.from({length:Math.ceil(o.w/CW)*Math.ceil(o.h/CH)},(_,i)=>i)
   .filter(i=>!o.owned.includes(i)&&adjacent(o,i)).map(i=>district(o,i))
}
export function expand(o,id){
 const zone=available(o).find(z=>z.id===id)
 if(!zone)throw Error('请先开通相邻车间')
 if(o.cash<zone.cost)throw Error('扩建资金不足，完成经营订单可领取利润。')
 const next={...o,cash:o.cash-zone.cost,owned:[...o.owned,id],budget:o.budget+360,exits:[...o.exits]}
 if(zone.port)next.exits.push(zone.door)
 return next
}
export function configure(o,config){
 let size='12x9'
 if(o.mode==='daily'){
  size=({break:'18x12',monday:'18x12',boss:'20x14',pc:'20x14',awake:'24x16',tiny:'8x8'})[o.variant]
  o.budget=({'8x8':1040,'18x12':1690,'20x14':1910,'24x16':2220})[size]
  o.quota=({break:31,monday:28,pc:35,boss:39,tiny:30,awake:31})[o.variant]
 }else if(o.mode==='endless'){
  size='64x48'
  o.owned=[...new Set([...homeZones,...(config.owned||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<64)])]
  o.cash=config.cash??360
  o.claimed=config.claimed||0
  o.lifetime=config.lifetime||0
  o.seconds=90+o.perks.filter(v=>v==='rest').length*10
  o.quota=32+(o.day-1)*6
  o.budget=1490+(o.day-1)*75+(o.owned.length-4)*360+o.perks.filter(v=>v==='grant').length*160
  o.rule='完成订单获得扩建资金。选择相邻的 8 × 6 车间接入生产网络。'
 }else if(o.mode==='sandbox'||o.mode==='custom'){
  size=sizes.includes(config.size)?config.size:o.mode==='sandbox'?'40x30':'12x9'
 }else if(o.mode==='limit')size='16x12'
 else if(o.mode==='tutorial')Object.assign(o,{title:'第一条产线',quota:12,seconds:90,budget:1200})
 ;[o.w,o.h]=size.split('x').map(Number)
 o.size=size
 const w=Math.min(o.w,12),h=Math.min(o.h,9)
 const cx=Math.floor((o.w-w)/2),cy=Math.floor((o.h-h)/2)
 o.core={x:cx,y:cy,w,h}
 o.exits=[(cy+3)*o.w+cx+w-1,(cy+h-4)*o.w+cx+w-1]
 if(o.owned){
  for(const id of o.owned){const z=district(o,id);if(z.port)o.exits.push(z.door)}
 }else if(o.w>=16){
  for(let y=1;y<o.h;y+=Math.max(7,Math.floor(o.h/3)))o.exits.push(y*o.w+o.w-1)
 }
 if(o.mode==='daily'){
  const pool=[]
  for(let i=0;i<o.w*o.h;i++){
   const x=i%o.w,y=Math.floor(i/o.w)
   if((x<cx||x>=cx+w||y<cy||y>=cy+h)&&!o.exits.includes(i)&&x<o.w-2)pool.push(i)
  }
  o.rocks=[]
  if(o.w===8)o.rocks=[4+o.seed%3,o.w*o.h-1-o.seed%3]
  else for(let j=0;j<Math.floor(o.w*o.h/26)&&pool.length;j++)o.rocks.push(pool.splice(((o.seed^(j+1)*2654435761)>>>0)%pool.length,1)[0])
 }
}
export const pack=a=>a.flatMap((n,i)=>n?[[i,n.k,n.d,...(n.m?[n.m]:[])]]:[])
export function unpack(o,entries){
 const a=Array(o.w*o.h).fill(null)
 for(const [i,k,d,m] of entries){
  if(!Number.isInteger(i)||i<0||i>=a.length||a[i])throw Error('布局位置无效')
  a[i]={k,d,...(m?{m}:{})}
 }
 return a
}
export function relocate(a,old,o){
 const b=Array(o.w*o.h).fill(null)
 const dx=Math.floor((o.w-old.w)/2),dy=Math.floor((o.h-old.h)/2)
 for(const [i,n] of a.entries())if(n&&n.k!=='out'){
   const x=i%old.w+dx,y=Math.floor(i/old.w)+dy
   if(x<0||y<0||x>=o.w||y>=o.h||o.exits.includes(x+y*o.w))throw Error('旧布局无法无损迁移')
   b[x+y*o.w]={...n}
 }
 for(const i of o.exits)b[i]={k:'out',d:0}
 return b
}
