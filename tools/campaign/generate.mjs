import {machines,products,price,validate,HZ,VERSION,seedOf,dirs} from '../../src/data.js'
import {replay} from '../../src/sim.js'
import {pack,unpack} from '../../src/world.js'
import {REVISION,shifts,tags} from '../../src/mission.js'
import {chapters,plans} from './plans.mjs'

const codes={v:'vat','-':'belt',p:'press',c:'coffee',g:'gate',a:'arm',b:'bridge',s:'split',w:'store',z:'portal',i:'chip',x:'pc',r:'rec',o:'out'}
const steps='RDLU'
const coord=(x,y)=>x+','+y
const move=(x,y,d,n=1)=>[x+dirs[d][0]*n,y+dirs[d][1]*n]
const pad=n=>String(n).padStart(2,'0')
function plant(expr){
 const cells=new Map(),pits=new Set(),extras=[]
 function put(x,y,k,d,m){
  const key=coord(x,y)
  if(cells.has(key)||pits.has(key))throw Error('route collision '+key+' '+expr)
  cells.set(key,{x,y,k,d,...(m?{m}:{})})
 }
 function grow(source,x,y,dir,end=true,branch=false){
  const words=source.trim().split(/\s+/)
  let index=0
  for(let token of words){
   if(steps.includes(token)){dir=steps.indexOf(token);continue}
   if(branch&&index++===1)dir=0
   const power=token.endsWith('+')
   token=token.replace('+','')
   const k=codes[token]||(token[0]==='t'?'trait':token[0]==='l'?'lab':'')
   if(!k)throw Error('Unknown station '+token)
   put(x,y,k,dir,token.length>1?token.slice(1):null)
   if(k==='press')extras.push([x,y,'brain'])
   if(power)extras.push([x,y,'turbo'])
   const distance=k==='arm'||k==='bridge'?2:k==='portal'?4:1
   for(let i=1;i<distance;i++)pits.add(coord(...move(x,y,dir,i)))
   if(k==='portal')put(...move(x,y,dir,distance),'portal',dir)
   ;[x,y]=move(x,y,dir,distance+(k==='portal'?1:0))
  }
  if(end)put(x,y,'out',0)
  return move(x,y,(dir+2)%4)
 }
 const [stem,fan]=expr.split('>')
 const [sx,sy]=grow(stem,0,0,0,!fan)
 if(fan)fan.split(',').forEach((arm,b)=>{
   const d=[0,1,3][b]
   grow(arm,...move(sx,sy,d),d,true,b>0)
 })
 for(const [x,y,k] of extras){
  const d=[3,1,2,0].find(d=>!cells.has(coord(...move(x,y,d)))&&!pits.has(coord(...move(x,y,d))))
  if(d===undefined)throw Error('No auxiliary space '+expr)
  put(...move(x,y,d),k,(d+2)%4)
 }
 const all=[...cells.values()],low=Math.min(...all.map(n=>n.y)),left=Math.min(...all.map(n=>n.x))
 const exits=all.filter(n=>n.k==='out')
 return {cells:all,exits,pits:[...pits].map(s=>s.split(',').map(Number)),low,left,width:1+Math.max(...all.map(n=>n.x))-left,height:1+Math.max(...all.map(n=>n.y))-low}
}
export function reference(graph,seed,chapter,no){
 const lines=graph.split('|').map(plant)
 const margin=chapter>=4?3:2
 const w=Math.max(10,...lines.map(l=>l.width+2*margin)),h=Math.max(7,lines.reduce((y,l)=>y+l.height+1,1)+2)
 const a=Array(w*h).fill(null),exits=[],pits=[],fixed=[]
 let row=2
 lines.forEach((line,i)=>{
  const flip=chapter>0&&((seed>>>i)&1)===1&&!graph.includes('z')||i===1&&chapter===0
  const x0=Math.floor((w-line.width)/2)-line.left,y0=row-line.low
  const xy=(x,y)=>(flip?w-1-x-x0:x+x0)+(y+y0)*w
  for(const {x,y,k,d,m} of line.cells){
    const idx=xy(x,y)
    a[idx]={k,d:flip&&d%2===0&&k!=='out'?2-d:d,...(m?{m}:{})}
    if(k==='vat'||(k==='press'&&no<=2&&chapter===0))fixed.push(idx)
  }
  for(const e of line.exits)exits.push(xy(e.x,e.y))
  for(const [x,y] of line.pits)pits.push(xy(x,y))
  row+=line.height+1
 })
 return {w,h,a,exits,pits,fixed}
}
export function obstacles(map,terrain,seed){
 const {a,w,h,pits}=map,rocks=new Set(pits)
 for(let i=0;i<a.length;i++){
   if(a[i])continue
   const x=i%w,y=Math.floor(i/w),t=1+seed%3
   const blocked={
    rift:pits.some(p=>p%w===x&&Math.abs(y-Math.floor(p/w))<=2),
    void:pits.some(p=>p%w===x&&y>0&&y<h-1),
    elbow:(y===h-2||y===1)&&x>t&&x<w-t||x===w-t&&y>2,
    bay:y===h-2&&(x===2||x===w-3),
    fork:x===Math.floor(w/2)&&y%3!==1||y===1&&x%4===0,
    rib:(x+t)%4===0&&(y<=2||y>=h-3),
    isles:y===Math.floor(h/2)&&x!==t&&x!==w-t-1||x===1&&y%3===0,
    shelf:y%4===0&&x>=2&&x<w-2&&x%5!==0,
    vault:Math.abs(x-w/2)+Math.abs(y-h/2)<3||((x+y+t)%6===0&&y!==0)
   }[terrain]
   if(blocked)rocks.add(i)
 }
 return [...rocks].sort((a,b)=>a-b)
}
export function contracts(spec,exits){
 const list=spec.split(' ').map((str,i)=>{
  const [main,path='']=str.split(':'),[id,trait]=main.split('@')
  const via=path?path.split('+'):[]
  if(!products[id]?.value||via.some(k=>!tags[k]))throw Error('Bad contract '+str)
  return {id,via,...(trait?{trait}:{}),port:exits[i],count:1}
 })
 if(list.length!==exits.length)throw Error('Number of docks does not match orders')
 return list
}
const releases=[['belt','vat','brain','press','gate'],['coffee'],['arm'],['store'],['split'],['bridge'],['portal'],['pc','lab'],['trait'],['turbo'],['chip'],['rec']]
export function restrictions(a,ch,no){
 const rank=ch===0?no<=3?0:no<=5?1:no<=7?2:no===8?3:4:ch===1?no<4?5:6:ch===2?no<=2?7:8:ch===3?9:ch===4?no<4?10:11:11
 const count={}
 for(const n of a)if(n)count[n.k]=(count[n.k]||0)+1
 const available=[...new Set([...releases.slice(0,rank+1).flat(),...Object.keys(count)])].filter(k=>k!=='out')
 const caps={}
 for(const k of ['vat','brain','press','portal','turbo','split','rec','pc','chip'])if(available.includes(k))caps[k]=count[k]||0
 const usable=available.filter(k=>caps[k]!==0)
 return {available:usable,ban:Object.keys(machines).filter(k=>k!=='out'&&!usable.includes(k)),caps}
}
export function dismantle(o,a,ch,no,seed){
 const fixed=new Set(o.fixed.map(([i])=>i)),editable=pack(a).filter(([i,k])=>k!=='out'&&!fixed.has(i))
 let removed=[]
 if(ch===0&&no<=6){
   const target=['','belt','belt','brain','coffee','gate','arm'][no]
   const options=editable.filter(([,k])=>k===target)
   const corner=options.find(n=>n[2]===1)?.[0]
   removed=no===2?options.filter(([i])=>i===corner||i===corner+o.w):[options.at(-1)]
 }else{
   const ranked=editable.map(n=>[n,seedOf(seed+'-'+n[0])%1000+(n[1]==='belt'?100:0)]).sort((a,b)=>b[1]-a[1])
   const ratio=Math.min(.84,.25+ch*.079+no*.016+(no>=10?.1:0))
   removed=ranked.slice(0,Math.max(2,Math.ceil(editable.length*ratio))).map(r=>r[0])
 }
 const cut=new Set(removed.map(n=>n[0]))
 return {initial:pack(a).filter(([i])=>!cut.has(i)),missing:removed.length,guideTiles:ch===0&&no<=6?[...cut]:[]}
}
function measure(r){
 return Object.fromEntries(['qty','progress','last','tick','waste','total','earned','cost','area','seen','recovered','meetings','pass','stars'].map(k=>[k,r[k]]))
}
export function alternate(o,a){
 const locks=new Set(o.fixed.map(n=>n[0]))
 const neighbors=i=>dirs.map(([x,y])=>(i%o.w+x<0||i%o.w+x>=o.w)?-1:i+x+y*o.w)
 const free=i=>i>=0&&i<a.length&&!a[i]&&!o.rocks.includes(i)
 // Route around a straight segment via two extra elbows, or use a different feed socket.
 const tryPlan=b=>{
  if(validate(o,b))return
  const r=replay(o,b)
  if(r.pass&&r.waste===0)return {entries:pack(b),result:measure(r)}
 }
 for(const [i,k,d] of pack(a)){
  if(locks.has(i)||!['belt','gate','coffee','trait','lab','store','pc','chip','rec'].includes(k))continue
  const dest=neighbors(i)[d]
  if(!a[dest])continue
  for(const turn of [(d+1)%4,(d+3)%4]){
   const j=neighbors(i)[turn],u=neighbors(dest)[turn]
   if(!free(j)||!free(u))continue
   const b=a.slice();b[i]={...a[i],d:turn};b[j]={k:'belt',d};b[u]={k:'belt',d:(turn+2)%4}
   const alt=tryPlan(b);if(alt)return alt
  }
 }
 for(const [i,k,d] of pack(a)){
  if(k!=='brain'||locks.has(i))continue
  const p=neighbors(i)[d]
  for(const [dir,j] of neighbors(p).entries()){
   if(!free(j))continue
   const b=a.slice();b[i]=null;b[j]={k,d:(dir+2)%4}
   const alt=tryPlan(b);if(alt)return alt
  }
 }
 for(const [i,k,d,m] of pack(a)){
  if(k!=='brain'&&k!=='belt'&&k!=='coffee'&&k!=='lab'&&k!=='gate'&&k!=='chip'&&k!=='trait'&&k!=='pc')continue
  const j=neighbors(i)[d]
  if(locks.has(i)||a[j]?.k!=='belt'||locks.has(j)||k==='belt')continue
  const b=a.slice();b[i]={k:'belt',d};b[j]={k,d:a[j].d,...(m?{m}:{})}
  const alt=tryPlan(b);if(alt)return alt
 }
}
export function generate(ch,no,plan,seed=seedOf(plan[0])){
 const [title,graph,spec,shift,story,hint,terrain]=plan
 const id=pad(ch+1)+'-'+(no===11?'X':pad(no))
 if(!shifts[shift])throw Error('Missing shift')
 const map=reference(graph,seed,ch,no),{w,h,a,exits}=map
 const goals=contracts(spec,exits),rocks=obstacles(map,terrain,seed)
 // A return line must actually disassemble the specified incoming product.
 const recycledInput={'05-04':'human','05-05':'ai','05-07':'double','05-09':'office','05-10':'ai','05-X':'cat','06-04':'office','06-07':'ai','06-09':'ai','06-X':'ai'}
 for(const g of goals)if(g.via.includes('rec'))g.from=recycledInput[id]
 const o={id:REVISION+':'+id,level:id,version:VERSION,revision:REVISION,mode:'campaign',metric:'stars',day:1,perks:[],date:'',title,chapter:ch,no,story,hint,terrain,shift,rule:shifts[shift],variant:['break','monday'].includes(shift)?shift:'',seed,
  size:w+'x'+h,w,h,exits,rocks,goals,target:goals[0].id,quota:9999,budget:9999,seconds:36,stars:{},...restrictions(a,ch,no),
  fixed:pack(a).filter(n=>map.fixed.includes(n[0])),startView:[w/2,h/2]}
 // Probe on actual equipment with each distinct port operating, then schedule requested batches.
 const count=ch===0&&no<=3?2:3+ch+Math.floor(no/4)+(no===10?2:0)
 for(const [i,g] of goals.entries())g.count=Math.max(2,Math.ceil(count/(goals.length>1?1.55:1))+(i+seed)%2)
 // A sequential lift has only one open manifest. Keep the whole five-stop trip under two minutes.
 if(shift==='serial'&&goals.length>=3)for(const g of goals)g.count=Math.ceil(g.count*.65)
 o.quota=goals.reduce((s,g)=>s+g.count,0)
 o.seconds=150
 const probe=replay(o,a)
 if(!probe.pass||probe.waste)throw Error(id+' '+title+' reference failed '+JSON.stringify(measure(probe)))
 o.seconds=Math.ceil(probe.last/HZ*(ch<2?1.85:1.48)+5)
 o.budget=price(a)+Math.ceil((price(a)*(.31-ch*.028)+20)/5)*5
 o.stars={cost:price(a)+5*(ch<2?4:2),tick:Math.ceil((probe.last*(1.18-.016*ch)+6)/10)*10,waste:0}
 Object.assign(o,dismantle(o,a,ch,no,seed))
 const start=unpack(o,o.initial),invalid=validate(o,start)
 if(invalid||replay(o,start).pass)throw Error(id+' illegal or solved starter '+invalid)
 const result=replay(o,a)
 if(!result.pass||result.stars!==3)throw Error(id+' unreachable three-star objectives')
 const complexity=o.missing*2+goals.length*5+goals.reduce((s,g)=>s+g.via.length*3+(g.trait?3:0),0)+new Set(a.filter(Boolean).map(n=>n.k)).size+(shift!=='normal'?5:0)+(no>=10?6:0)
 o.difficulty=Math.min(5,Math.max(1,Math.ceil((complexity-8)/16)))
 const alt=alternate(o,a)
 return {o,solution:pack(a),result:measure(result),alt,graph}
}
export function generateAll(){
 return plans.flatMap((chapter,i)=>chapter.map((plan,j)=>generate(i,j+1,plan)))
}
