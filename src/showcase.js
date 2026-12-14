import {makeOrder,validate} from './data.js'

// A separate, editable sandbox. A normal conveyor at H7 can be removed and restored.
export function showcase(){
 const o=makeOrder('sandbox',undefined,{size:'12x9'})
 Object.assign(o,{id:'showcase',title:'全厂联动',rule:'五条生产线正在联动。试试拆下 H7 的传送带，再接回去。'})
 const a=Array(o.w*o.h).fill(null)
 const put=(x,y,k,d=0,m)=>a[y*o.w+x]={k,d,...(m?{m}:{})}
 const row=(y,str)=>str.split(' ').forEach((token,x)=>{
  if(token==='.')return
  const [k,m]=token.split('/')
  put(x,y,k==='-'?'belt':k,0,m)
 })
 row(0,'vat - chip - trait/joy - - arm - gate - .')
 row(2,'vat - press - pc - coffee - - gate - .')
 row(4,'vat - - press - lab/ears - portal . portal gate .')
 row(6,'vat - press - trait/social - coffee - - gate - .')
 row(8,'vat - rec - chip - trait/joy - store gate - .')
 for(const [x,y,d] of [[2,1,1],[3,3,1],[2,7,3]])put(x,y,'brain',d)
 for(const y of [1,7])put(6,y,'turbo')
 for(const y of [0,1,2,6,7,8])put(11,y,'belt',y<4?1:3)
 put(11,4,'split',3)
 for(const i of o.exits)put(i%o.w,Math.floor(i/o.w),'out')
 const error=validate(o,a)
 if(error)throw Error(error)
 return [o,a]
}

export function stressLayout(){
 const [unit,line]=showcase(),o=makeOrder('sandbox',undefined,{size:'40x30'})
 Object.assign(o,{id:'stress',title:'吞吐量测试',rule:'只供独立压力测试使用。',exits:[]})
 const a=Array(o.w*o.h).fill(null)
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const dx=1+13*col,dy=row*10+1
  for(const [i,n] of line.entries())if(n){
   const j=dx+i%unit.w+(dy+Math.floor(i/unit.w))*o.w
   a[j]={...n}
   if(n.k==='out')o.exits.push(j)
   if(n.k==='lab')a[j].m=['ears','book','why','money','manage','pen'][(row*3+col)%6]
   if(n.k==='trait'&&n.m==='social')a[j].m=['social','joy','rush'][col]
  }
 }
 const err=validate(o,a);if(err)throw Error(err)
 return [o,a]
}

// A routed factory tour. Only this demonstration owns these fixed dispatch docks.
export function complex(){
 const o=makeOrder('sandbox',undefined,{size:'40x30'})
 Object.assign(o,{id:'complex',title:'地下工业基地',rule:'主车间接入北侧质检站和东侧仓库。西南回收线通过传送门接入研发区。',exits:[],
  startView:[19.25,14.20],hero:14*40+13,
  sectors:[
   [1,1,10,7,'01','原料供应','#79dabd'],[14,2,10,6,'02','芯片研发','#92bffd'],
   [27,2,11,8,'03','质检中转','#f7bd6e'],[1,10,9,10,'04','人格实验','#b9a3e9'],
   [13,10,12,9,'05','主装配线','#68e5bd'],[27,12,11,9,'06','物流仓库','#eab071'],
   [2,22,12,7,'07','材料回收','#ff9975'],[17,22,10,6,'08','夜班车间','#9fbcff'],[30,23,8,6,'09','出货码头','#ffd37d']
  ]})
 const a=Array(o.w*o.h).fill(null)
 function put(x,y,tag,d=0){
  const [k,m]=tag.split('/'),i=y*o.w+x
  if(a[i]||x<0||x>=o.w||y<0||y>=o.h)throw Error('示范区线路冲突 '+x+','+y+' '+tag)
  a[i]={k,d,...(m?{m}:{})}
  if(k==='out')o.exits.push(i)
 }
 function path(points,equipment={}){
  for(let j=1;j<points.length;j++){
   let [x,y]=points[j-1];const [u,v]=points[j]
   if(x!==u&&y!==v)throw Error('仅支持直角运输')
   const d=x<u?0:y<v?1:x>u?2:3
   while(x!==u||y!==v){
    put(x,y,equipment[x+','+y]||'belt',d);x+=Math.sign(u-x);y+=Math.sign(v-y)
   }
  }
  const [x,y]=points.at(-1)
  if(!a[y*o.w+x])put(x,y,equipment[x+','+y]||'out')
 }
 // The three central lines have different inputs, routing, product types and cycle times.
 path([[13,12],[26,12],[26,10],[33,10]],{'13,12':'vat','15,12':'chip','17,12':'trait/joy','20,12':'split','22,12':'arm','24,12':'gate','29,10':'store','31,10':'arm'})
 path([[20,11],[20,9],[23,9],[23,7],[29,7],[29,5],[34,5]],{'21,9':'store','25,7':'gate','28,7':'arm','31,5':'store'})
 path([[13,14],[35,14]],{'13,14':'vat','16,14':'press','18,14':'pc','20,14':'coffee','23,14':'gate','25,14':'store','28,14':'arm','32,14':'store'})
 put(16,13,'brain',1);put(20,15,'turbo')
 path([[13,16],[24,16],[24,18],[31,18],[31,20],[37,20]],{'13,16':'vat','14,16':'press','16,16':'lab/ears','19,16':'arm','21,16':'gate','27,18':'store','30,18':'arm','34,20':'store'})
 put(14,18,'brain',3);put(14,17,'arm',3)
 // North concourse. Two feeders meet at the east inspection corridor.
 path([[1,3],[12,3],[12,5],[18,5],[18,3],[32,3]],{'1,3':'vat','3,3':'press','5,3':'lab/pen','7,3':'lab/deadline','9,3':'store','12,4':'arm','15,5':'gate','21,3':'arm','26,3':'store','30,3':'gate'})
 put(3,1,'brain',1);put(3,2,'arm',1);put(6,4,'turbo')
 path([[2,6],[7,6],[7,8],[15,8],[15,5]],{'2,6':'vat','4,6':'chip','6,6':'trait/joy','10,8':'arm','13,8':'store'})
 path([[16,2],[21,2],[21,1],[25,1]],{'16,2':'portal','17,2':'gate','20,2':'store'})
 // West research bay and its secondary arm-fed station.
 path([[2,12],[8,12],[8,18],[11,18],[11,20],[18,20]],{'2,12':'vat','4,12':'press','6,12':'lab/book','8,14':'arm','8,16':'gate','10,18':'store','14,20':'arm'})
 put(4,10,'brain',1);put(4,11,'arm',1)
 path([[1,18],[5,18],[5,16],[8,16]],{'1,18':'vat','3,18':'chip','5,17':'trait/blank'})
 // Recovery returns blank bodies to the northern lab through a real, paired portal.
 path([[2,26],[7,26],[7,24],[13,24]],{'2,26':'vat','4,26':'lab/badchip','6,26':'rec','7,25':'store','9,24':'chip','11,24':'trait/joy','13,24':'portal'})
 put(6,27,'turbo')
 // The southern dock receives a long-distance feeder and a local line from the east.
 path([[17,25],[21,25],[21,27],[32,27],[32,25],[38,25]],{'17,25':'vat','19,25':'press','21,25':'coffee','23,27':'coffee','25,27':'store','28,27':'arm','30,27':'gate','35,25':'store'})
 put(19,23,'brain',1);put(19,24,'arm',1);put(21,24,'turbo');put(23,26,'turbo')
 path([[37,17],[33,17],[33,14]],{'37,17':'vat','35,17':'chip','33,17':'trait/joy','33,16':'gate'})
 const err=validate(o,a);if(err)throw Error(err)
 return [o,a]
}
