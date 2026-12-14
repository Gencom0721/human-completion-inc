import {machines,products,traits,dirs,gapAt,HZ} from './data.js'
import {route} from './sim.js'
import {Camera,W,H} from './camera.js'
import {CW,CH,usable,zoneAt,district,adjacent,cellName} from './world.js'
import {rect,sprite,lamp,cargo,drawMachine,steam} from './motion.js'
const clear='#081421',gold='#ffc85e',mint='#78f3c8',red='#ff795f',blue='#83cbf2'
function label(c,str,x,y,size,color,bg=true){
 c.font=size+'px Fusion, sans-serif';c.textAlign='center';c.textBaseline='middle'
 if(bg){const w=c.measureText(str).width+9;rect(c,'#081322ee',x-w/2,y-size/2-3,w,size+5)}
 c.fillStyle=color;c.fillText(str,Math.round(x),Math.round(y))
}
function arrow(c,x,y,d,color,size=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(d*Math.PI*.5);c.scale(size,size)
 for(const pad of [2,0])for(let i=0;i<3;i++)for(const dy of i?[i*3,-i*3]:[0])rect(c,pad?'#081723':color,3-i*3-pad,dy-2-pad,6+2*pad,4+2*pad)
 c.restore()
}
function floorArt(o,u,v,cols){
 const base=document.createElement('canvas'),w=o.w*W,h=o.h*H;base.width=w+110;base.height=h+128
 const c=base.getContext('2d');c.translate(55,48)
 // Load bearing beams, a sunken cable race and the front service gallery.
 rect(c,'#041121',-20,-19,w+40,h+59)
 rect(c,'#132130',-17,-17,w+34,h+51);rect(c,'#354858',-15,-14,w+30,h+34)
 rect(c,'#62737c',-13,-14,w+26,4)
 for(let y=0;y<h;y+=25)for(const x of [-19,w+5]){
   rect(c,'#091623',x,y,15,22);rect(c,'#415668',x+2,y+2,11,18);rect(c,'#708089',x+3,y+2,2,18)
   if(y%100===0){rect(c,'#a56831',x+3,y+3,9,13);rect(c,'#ffce77',x+4,y+4,7,8)}
 }
 for(let x=0;x<w;x+=W){
   rect(c,'#0a1521',x,h+7,W-3,28);rect(c,'#445769',x,h+8,W-3,4)
   rect(c,'#172b3d',x+2,h+15,W-7,19);rect(c,'#697887',x+6,h+17,5,5)
   if((x/W)%3===0){rect(c,'#0a1724',x+19,h+18,50,11);for(let j=0;j<5;j++)rect(c,'#ffbc4a',x+22+j*9,h+20,7,6)}
   else for(let j=0;j<6;j++){rect(c,'#081522',x+18+j*9,h+16,6,13);rect(c,'#354c60',x+18+j*9,h+16,2,13)}
   for(const ox of [0,W-6])rect(c,'#657782',x+ox,-16,4,9)
 }
 for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++){
   const x=i*W,y=j*H,k=((i+u)*137+(j+v)*51+(i+u)*(j+v))%9
   rect(c,'#2a3d4c',x,y,W,H)
   rect(c,['#405563','#3e5262','#425766','#3c5161','#405565'][k%5],x+1,y+1,W-2,H-2)
   rect(c,'#ffffff1c',x+2,y+1,W-4,2);rect(c,'#99afbc42',x+1,y+2,2,H-5)
   rect(c,'#13263955',x+W-3,y+2,2,H-4);rect(c,'#13263966',x+2,y+H-4,W-4,3)
   for(let dx of [5,W-9])for(let dy of [5,H-9]){rect(c,'#394b5b',x+dx,y+dy,3,3);rect(c,'#9cadb64a',x+dx,y+dy+3,3,1)}
   if(k===4||k===7)for(let m=0;m<3;m++)rect(c,'#b2bdbe26',x+W-19-m*3,y+11+m*3,8-m,1)
   if(((i+u)*7+(j+v)*5)%19===0){
     rect(c,'#384e61',x+24,y+18,40,26)
     for(let m=0;m<4;m++){rect(c,'#253644',x+28,y+21+5*m,32,3);rect(c,'#60727e',x+28,y+24+m*5,32,1)}
   }
 }
 // Recessed power channel and staggered marks on the service aisle.
 for(let x=0;x<w;x+=W){
  rect(c,'#192d3b',x,1,W,7);rect(c,'#8193a1',x,7,W,1)
  rect(c,'#0d1c29',x+7,2,W-14,4);rect(c,'#5baca6',x+10,3,W-20,2)
  if((u+x/W)%3===0)for(let m=0;m<5;m++)rect(c,'#e2ac5a97',x+m*12+12,h-7,8,3)
 }
 for(let y=0;y<h;y+=H){
  rect(c,'#14263396',1,y,4,H)
  rect(c,'#9eaeae65',6,y+12,2,26)
 }
 if(o.w>=4&&o.h>=3){
  c.globalAlpha=.25;c.font='26px Silk, monospace';c.fillStyle='#d1e3db'
  c.fillText('F'+String(1+u/CW+v/CH*cols).padStart(2,'0'),16,43)
  c.globalAlpha=1
 }
 // Safety stripes and rear railing.
 for(const y of [-7,h+1]){
   rect(c,'#141d29',0,y,w,6)
   for(let x=0;x<w-14;x+=22)for(let k=0;k<5;k++)rect(c,'#eeab45',x+7-k,y+k,11,1)
 }
 for(const y of [-34,-21]){rect(c,'#101c28',0,y-2,w,7);rect(c,'#da8529',0,y,w,4);rect(c,'#ffd266',0,y,w,1)}
 for(let x=0;x<=w;x+=W){rect(c,'#132331',x-3,-34,8,28);rect(c,'#e69635',x-1,-34,5,26);rect(c,'#ffd377',x-1,-34,2,26);rect(c,'#394a5c',x-5,-12,12,6)}
 for(const i of o.rocks){
   const x=i%o.w*W,y=Math.floor(i/o.w)*H
   rect(c,'#142337',x+3,y+7,W-6,H-10)
   for(let k=0;k<3;k++){
     const z=x+14+k*21
     rect(c,'#14212a',z-2,y,22,59);rect(c,'#825136',z,y,17,57);rect(c,'#c2824a',z+2,y,10,57);rect(c,'#e5a95e',z+4,y,4,57)
     for(const j of [5,42]){rect(c,'#253644',z-2,y+j,21,10);rect(c,'#64717b',z,y+j,17,6);rect(c,'#a4aaac',z+4,y+j,6,6)}
   }
 }
 return base
}
function belt(c,x,y,d,inputs,t,jam,focus){
 const horiz=d%2===0
 const arms=new Set([...inputs,d]);if(!inputs.length)arms.add((d+2)%4)
 c.save();c.translate(x,y);c.scale(1,H/W)
 const strip=(color,r,off=0)=>{
   rect(c,color,-r,off-r,2*r,2*r)
   for(const dir of arms){
     const [dx,dy]=dirs[dir]
     rect(c,color,dx<0?-45:dx>0?0:-r,off+(dy<0?-45:dy>0?0:-r),dx?45:2*r,dy?45:2*r)
   }
 }
 strip('#091420',34,6);strip('#121b29',35);strip('#84919a',32);strip('#263645',28);strip('#13202f',25)
 const mov=jam?0:t%12
 for(const dir of arms){
   c.save();c.rotate(dir*Math.PI/2)
   const scroll=(dir===d?mov:12-mov)
   for(let u=scroll-12;u<44;u+=12){
    const x=Math.max(0,u),w=Math.min(44,u+10)-x
    if(w>0){rect(c,'#354554',x,-23,w,46);rect(c,'#566573',x,-22,Math.min(2,w),44)}
   }
   for(const sy of [-30,27]){
    rect(c,'#243647',31,sy,9,3);rect(c,jam?red:'#e1a043',25,sy,6,3)
   }
   c.restore()
 }
 arrow(c,0,0,d,jam?red:focus?mint:gold,1.14)
 c.restore()
}
export const layers=['实景','运输','效率','堵塞','能源','人格']
export class FactoryView extends Camera {
 constructor(canvas,get){
  super();this.el=canvas;this.ctx=canvas.getContext('2d');this.get=get;this.initCamera()
  this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(canvas)
 }
 advance(s){
  for(const e of s.events){
   if(e.k==='transfer'&&e.cleared)s.nodes[e.i].released=s.tick
  }
 }
 collect(s,ox,oy,k){
  const o=s.o
  if(this.incoming!==s){
   this.ins=new Map();this.activeTiles.clear()
   this.hero=s.nodes[o.hero]?.k==='vat'?o.hero:s.live.find(n=>n.k==='vat')?.i
   for(const n of s.live){
    const id=zoneAt(o,n.i)
    if(!this.activeTiles.has(id))this.activeTiles.set(id,[])
    this.activeTiles.get(id).push(n)
    for(const j of route(s,n,true))if(j>=0){
     if(!this.ins.has(j))this.ins.set(j,[])
     const from=n.k==='portal'&&n.pair!=null?n.pair:n.i,d=j-from
     this.ins.get(j).push(Math.abs(d)>=o.w?d>0?3:1:d>0?2:0)
    }
   }
   this.incoming=s
  }
  const left=(-ox/k)/W-2,right=(this.w-ox)/k/W+2,top=(-oy/k)/H-2,bottom=(this.h-oy)/k/H+2
  const visible=this.visible;visible.length=0
  const zones=[],cols=Math.ceil(o.w/CW)
  for(let y=Math.max(0,Math.floor(top/CH));y*CH<Math.min(bottom,o.h);y++)
   for(let x=Math.max(0,Math.floor(left/CW));x*CW<Math.min(right,o.w);x++){
    const id=x+y*cols
    zones.push(id)
    for(const n of this.activeTiles.get(id)||[]){
     const u=n.i%o.w,v=Math.floor(n.i/o.w)
     if(u>=left&&u<=right&&v>=top&&v<=bottom)visible.push(n)
    }
   }
  visible.sort((a,b)=>a.i-b.i)
  return zones
 }
 deck(c,o,zones,tick,k,now){
  const cols=Math.ceil(o.w/CW)
  for(const id of zones){
   const u=id%cols*CW,v=Math.floor(id/cols)*CH,w=Math.min(CW,o.w-u),h=Math.min(CH,o.h-v)
   const x=u*W,y=v*H,ww=w*W,hh=h*H
   const locked=o.owned&&!o.owned.includes(id),unlock=this.transition?.id===id
   const key=id+(locked?'L':'A')
   let tile=this.chunks.get(key)
   if(!tile){
    const rocks=o.rocks.filter(i=>zoneAt(o,i)===id).map(i=>i%o.w-u+(Math.floor(i/o.w)-v)*w)
    tile=locked?shutter(ww,hh,id):floorArt({w,h,rocks},u,v,cols)
    this.chunks.set(key,tile)
    if(this.chunks.size>80)this.chunks.delete(this.chunks.keys().next().value)
   }
   if(locked){
    c.drawImage(tile,x,y)
    const z=district(o,id),ready=adjacent(o,id),col=ready?gold:'#7890a2'
    if(ready){
     c.strokeStyle='#ffc76288';c.lineWidth=3;c.setLineDash([18,10]);c.strokeRect(x+7,y+7,ww-14,hh-14);c.setLineDash([])
     if(k>.35)lamp(c,x+ww/2,y+hh/2-60,gold,85,.24+.12*Math.sin(tick*.23))
    }
    if(k>.34)label(c,(ready?'＋ ':'')+z.title+(ready?'   ₵ '+z.cost:'  /  断电'),x+ww/2,y+hh/2,27,col)
    else if(ready)label(c,'＋',x+ww/2,y+hh/2,66,gold,false)
    continue
   }
   const left=u===0||!usable(o,u-1+v*o.w),right=u+w===o.w||!usable(o,u+w+v*o.w)
   const above=v===0||!usable(o,u+(v-1)*o.w),below=v+h===o.h||!usable(o,u+(v+h)*o.w)
   const l=left?22:0,r=right?22:0,a=above?39:0,b=below?40:0
   c.drawImage(tile,55-l,48-a,ww+l+r,hh+a+b,x-l,y-a,ww+l+r,hh+a+b)
   if(k>.38){
    for(let j=0;j<w;j++){
     const px=x+j*W
     const pulse=(tick*2.8+id*13+j*19)%90
     rect(c,'#91f3d7',px+Math.min(W-9,pulse),y+3,7,2)
     if(above&&j%3===0){
      rect(c,'#e4ae42',px+10,y-28,33,6);rect(c,'#fff6ad',px+13,y-27,26,3)
      lamp(c,px+26,y-25,gold,68,.25)
     }
    }
    if(left||right)for(let j=0;j<h;j+=2){
     const px=left?x-10:x+ww+10,py=y+j*H+8
     lamp(c,px,py,gold,39,.31)
     if(j===2)steam(c,px,py,tick,.95)
    }
   }
   if(unlock){
    const f=Math.min(1,(now-this.transition.start)/2300)
    commissioning(c,x,y,ww,hh,f,tick,id)
   }
  }
 }
 emit(i,type,id,good=true){
  const [x,y]=this.pos(i),born=performance.now()
  if(type==='ship'||type==='chat')this.particles.push({type,x,y,id,born,good,life:900})
  else if(type==='press'||type==='coffee'||type==='place'||type==='delete'){
   for(let k=0;k<7;k++)this.particles.push({type,x,y:y+4,born,dx:(Math.random()-.5)*70,dy:-Math.random()*54-16,life:300+Math.random()*330})
  }
  if(this.particles.length>110)this.particles.splice(0,25)
 }
 draw(now,frac){
   const c=this.ctx,g=this.get(),s=g.sim,o=s.o,l=this.layer
   if(!this.w)return
   const [ox,oy,k]=this.origin(),tick=s.tick+frac,dpr=this.dpr
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.el.width,this.el.height)
   c.setTransform(k*dpr,0,0,k*dpr,Math.round(ox*dpr),Math.round(oy*dpr))
   c.imageSmoothingEnabled=k*dpr<.84
   const zones=this.collect(s,ox,oy,k),visible=this.visible,global=this.mode==='global'&&k<.56
   const detail=!global&&k>.43,high=g.high&&k>.55
   this.deck(c,o,zones,tick,k,now)
   if(o.sectors)sectorPaint(c,o,k,tick,global)
   this.overview(s,now)
   for(const n of visible){
    const [x,y]=this.pos(n.i)
    if(n.k==='belt'||n.k==='bridge'){
     if(global){
      const col=n.jam>=15?red:n.k==='bridge'?gold:'#638d9c'
      const arms=[...(this.ins.get(n.i)||[]),n.d]
      rect(c,col,x-11,y-11,22,22)
      for(const d of arms){
       const [dx,dy]=dirs[d]
       rect(c,col,x+(dx<0?-44:dx>0?0:-9),y+(dy<0?-32:dy>0?0:-9),dx?45:18,dy?33:18)
      }
      if(n.p){const [dx,dy]=dirs[n.d];rect(c,n.p.ok?mint:'#ffe4a7',x-10+dx*14,y-10+dy*12,20,20)}
     }else if(k>.36)belt(c,x,y,n.d,this.ins.get(n.i)||[],n.status==='break'?0:tick*3,n.status==='jam',l===1)
     else{
      rect(c,'#172431',x-43,y-23,86,48)
      rect(c,n.jam>=15?red:'#809598',x-42,y-19,84,4);arrow(c,x,y,n.d,gold,1.3)
     }
    }else{
     rect(c,'#09152178',x-45,y-7,88,35);rect(c,'#05111baf',x-37,y+9,78,22)
     if(high&&['vat','brain','turbo','portal'].includes(n.k))lamp(c,x,y,n.k==='portal'?'#a061f1':n.k==='turbo'?'#c98632':'#25b98f',69,.41)
    }
   }
   for(const n of visible)if(n.k==='bridge'){
    const [x,y]=this.pos(n.i),[dx,dy]=dirs[n.d]
    c.save();c.translate(x,y-12);c.scale(1,H/W);c.rotate(n.d*Math.PI/2)
    rect(c,'#111e30',-24,-25,153,50);rect(c,'#697e8e',-24,-22,153,44)
    for(let j=0;j<12;j++)rect(c,'#354859',-22+j*12, -17,10,34)
    for(let j=0;j<6;j++)rect(c,gold,j*23-10,-22,12,4)
    arrow(c,25,0,0,mint);c.restore()
   }
   for(const n of visible){
    const [x,y]=this.pos(n.i),p=n.p||n.q[0],active=n.status==='active',jam=n.jam>=15
    const flow=n.k==='belt'||n.k==='bridge',travel=flow||n.k==='arm'||n.k==='split'
    const z=n.p?Math.min(1,(n.t+(active?frac*(n.rate||1):0))/n.period):n.k==='turbo'?tick%18/18:tick-n.flash<1?1:0
    if(n.k==='bridge')arrow(c,x,y-10,n.d,gold,1.2)
    if(!flow){
     if(global){
      const col=n.jam>=15?red:n.k==='out'?gold:n.k==='vat'||n.k==='brain'?mint:n.k==='portal'?'#c8acff':n.k==='gate'?'#acf5ac':n.k==='store'?'#e6b17d':blue
      rect(c,'#091b27',x-34,y-31,68,57);rect(c,col,x-31,y-27,62,49);rect(c,'#112433',x-25,y-22,50,38)
      if(n.status==='active')rect(c,col,x-18,y-14,36,24)
      if(n.k==='out'||n.k==='gate')arrow(c,x,y-1,0,col,2.3)
      if(jam)rect(c,red,x-22,y-20,44,40)
      continue
     }
     const h=n.k==='arm'?80:86
     c.save();c.translate(x,y+27-h);if(n.d===2)c.scale(-1,1);c.translate(-h*.5,0);c.scale(h/160,h/160)
     drawMachine(c,n,z,tick,high,n.i===this.hero,detail)
     c.restore()
     if(detail&&!g.focusMode){
      if(!['out','turbo'].includes(n.k)){
       const [vx,vy]=dirs[n.d],ax=x+vx*38,ay=y+(vy<0?-42:vy>0?21:8)
       rect(c,'#0a1825',ax-8,ay-8,16,16);arrow(c,ax+1,ay,n.d,jam?red:gold,.69)
      }
      if(n.k==='out')label(c,'出货',x,y+15,15,gold)
      if(n.k==='store'&&n.q.length)label(c,n.q.length+Number(!!n.p),x,y-25,17,mint)
      if(!['out','turbo'].includes(n.k)){
       rect(c,'#10202b',x-20,y+23,40,5);rect(c,jam?red:mint,x-18,y+24,Math.max(2,36*z),3)
      }
     }
    }
    if(!global&&p&&p.from!=null&&n.k!=='vat'&&n.k!=='brain'){
     const [sx,sy]=this.pos(p.from),incoming=s.nodes[p.from],bridge=incoming?.k==='bridge'
     const f=n.p?travel?z:Math.min(1,z*n.period/7):0
     let px=sx+(x-sx)*f,py=sy+(y-sy)*f
     if(travel||n.k==='out'||f<1){
      const lift=bridge?Math.sin(Math.PI*f)*27:n.k==='arm'?Math.sin(f*Math.PI)*16:0
      if(n.k==='arm'&&f>.72){px+=Math.sin((f-.72)/.28*Math.PI)*13;py-=7}
      rect(c,'#07101c99',px-15,py+7,31,6)
      if(k>.31)cargo(c,p,px,py+9-lift,travel?54:47,tick,incoming?.d===2,jam,detail)
      else rect(c,p.ok?mint:gold,px-8,py-8,16,16)
     }
    }
    if(jam||n.k==='portal'&&n.pair==null){
     const by=y-(flow?32:48)
     if(detail){
      rect(c,'#431f22',x+12,by-12,23,24);rect(c,'#e86443',x+14,by-10,19,20)
      label(c,'!',x+24,by,18,'#fff3cc',false)
      if(high)lamp(c,x+24,by,red,37,.35+.22*Math.sin(tick*.33))
     }else rect(c,red,x-17,y-19,34,34)
    }else if(tick-n.released<18&&detail)label(c,'✓',x+23,y-40,21,mint)
   }
   if(l&&detail){
    for(const n of visible){
     const [x,y]=this.pos(n.i)
     if(l===1&&n.k!=='out'&&n.k!=='turbo'){rect(c,'#071625bb',x-14,y-16,28,29);arrow(c,x,y-2,n.d,mint,1.3)}
     if(l===2)label(c,Math.round(n.active*100/Math.max(1,s.tick-n.stamp))+'%',x,y-9,19,mint)
     if(l===3){const [t,col]=({idle:['缺料',blue],jam:['堵塞',red],active:['运转',mint],wait:['等待',gold],break:['休息',gold]})[n.status];label(c,t,x,y-4,18,col)}
     if(l===4&&n.k==='turbo'||l===5&&n.p?.trait){
       for(const i of n.adj){const [u,v]=this.pos(i);rect(c,l===4?'#f8c44050':'#ac87ec55',u-W/2,v-H/2,W,H)}
       label(c,l===4?'加速':traits[n.p.trait][0],x,y-8,17,gold)
     }
    }
   }
   if(o.goals&&!g.focusMode){
    for(const [i] of o.fixed){
     const [x,y]=this.pos(i)
     for(const dx of [-36,36]){rect(c,'#14202e',x+dx-5,y+17,10,10);rect(c,gold,x+dx-3,y+19,6,6)}
    }
    for(const [idx,goal] of o.goals.entries()){
     const [x,y]=this.pos(goal.port),done=s.progress[idx]>=goal.count
     label(c,cellName(goal.port,o),x,y+13,global?26:17,done?mint:gold)
    }
    if(g.phase==='edit')for(const i of o.guideTiles){
     if(s.nodes[i])continue
     const [x,y]=this.pos(i);rect(c,'#f6ac334a',x-43,y-30,86,60)
     c.setLineDash([9,5]);c.lineWidth=3;c.strokeStyle=gold;c.strokeRect(x-40,y-28,80,56);c.setLineDash([])
     label(c,'＋',x,y-7+3*Math.sin(now*.005),28,gold,false)
     label(c,'补位',x,y+16,15,gold,false)
    }
   }
   if(this.mode!=='global'&&!g.focusMode&&g.gap&&!s.nodes[gapAt(o)]&&g.phase==='edit'){
    const [x,y]=this.pos(gapAt(o));rect(c,'#f6ac333a',x-43,y-31,86,62)
    c.setLineDash([9,5]);c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(x-40,y-28,80,56);c.setLineDash([])
    const yy=y-8+Math.round(3*Math.sin(now*.005));rect(c,gold,x-3,yy-10,6,21);rect(c,gold,x-10,yy-3,21,6);label(c,'接通',x,y+17,16,gold,false)
   }
   const preview=this.path.length?this.path:this.hover>=0?[this.hover]:[]
   if(this.mode!=='global'&&!g.focusMode&&g.tool!=='hand'&&g.phase==='edit'&&preview.length){
    for(const [j,i] of preview.entries()){
      const [x,y]=this.pos(i),bad=this.error||!usable(o,i)||o.rocks.includes(i)||o.exits.includes(i),col=bad||g.tool==='trash'?red:mint
      rect(c,col+'35',x-W/2,y-H/2,W,H)
      c.strokeStyle=col;c.lineWidth=3;c.strokeRect(x-42,y-30,84,60)
      if(g.tool==='belt'&&(!s.nodes[i]||this.path.length>1))arrow(c,x,y,g.preview?.[i]?.d??g.dir,col,1)
      else if(machines[g.tool]?.img>=0&&!s.nodes[i]&&!bad){
        c.globalAlpha=.7;sprite(c,'m'+machines[g.tool].img,x-39,y-54,78);c.globalAlpha=1;arrow(c,x,y+5,g.dir,gold)
      }
    }
   }
   if(this.focus>=0){const [x,y]=this.pos(this.focus);c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(x-42,y-30,84,60)}
   this.particles=this.particles.filter(p=>now-p.born<p.life)
   if(detail)for(const p of this.particles){
    const q=(now-p.born)/p.life;c.globalAlpha=Math.min(1,2-q*2)
    if(p.type==='ship'){
     sprite(c,'p'+products[p.id].sprite,p.x-20+q*59,p.y-40-Math.sin(q*Math.PI)*10,47)
     label(c,p.good?'+1':'退回',p.x,p.y-57-q*32,23,p.good?mint:red)
    }else if(p.type==='chat')label(c,'+6',p.x,p.y-33-q*27,20,gold)
    else if(g.high){
      const steam=p.type==='coffee'||p.type==='delete',r=steam?5+q*9:5
      rect(c,steam?'#e0f0ff88':q<.4?'#fff9b1':'#ffac42',p.x+p.dx*q,p.y+p.dy*q+(steam?-18:45*q*q),r,r)
    }
   }
   c.globalAlpha=1
   if(global&&o.sectors)sectorLabels(c,o,k)
 }
}

function shutter(w,h,id){
 const base=document.createElement('canvas');base.width=w;base.height=h
 const c=base.getContext('2d')
 rect(c,'#081724',0,0,w,h);rect(c,'#213549',8,8,w-16,h-16)
 for(let y=18;y<h-12;y+=31){
  rect(c,'#112536',11,y,w-21,26);rect(c,'#324454',11,y,w-21,2)
  for(let i=0;i<3;i++)rect(c,'#243848',40+i*190,y+6,106,3)
 }
 for(let x of [20,w/2-19,w-55]){
  rect(c,'#07131f',x,0,37,h);rect(c,'#304555',x+5,3,27,h-6);rect(c,'#192c3b',x+9,8,16,h-16)
  for(let j=0;j<h;j+=36)rect(c,'#486174',x+10,j+12,12,5)
 }
 for(let x of [70,w-206]){
  rect(c,'#0b1826',x,32,133,42);rect(c,'#233a48',x+3,35,127,35)
  for(let j=0;j<10;j++)rect(c,'#10222f',x+9+j*12,41,7,22)
 }
 for(let j=0;j<2;j++){rect(c,'#072130',w/2-76,97+j*160,152,28);for(let m=0;m<8;m++)rect(c,'#98753d',w/2-71+m*18,102+j*160,10,16)}
 return base
}
function commissioning(c,x,y,w,h,f,t,id){
 const open=Math.min(1,Math.max(0,(f-.13)/.65)),size=Math.round(w*(1-open)*.5)
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 for(let j=0;j<6;j++){
  const on=f>.28+j*.105
  if(!on)rect(c,'#061627ae',x,y+j*H,w,H)
  else {rect(c,'#a0fbd5',x,y+j*H+2,w,3);lamp(c,x+w*.5,y+j*H,mint,125,.26)}
 }
 if(size>0){
  for(const d of [-1,1]){
   const px=d<0?x:x+w-size,v=d<0?x+size-16:x+w-size
   rect(c,'#122535',px,y,size,h)
   for(let j=0;j<13;j++)rect(c,'#354857',px,y+j*30,size,22)
   rect(c,'#091522',v,y,16,h)
   for(let j=0;j<17;j++)rect(c,gold,v+2,y+j*23,12,12)
   const color=Math.floor(f*18)%2?red:gold
   rect(c,color,v-7,y+42,29,10);lamp(c,v+5,y+47,color,63,.8)
   for(let j=0;j<5;j++)steam(c,v,y+95+j*72,f*160+j*3,1.9)
  }
 }
 label(c,'F'+String(id+1).padStart(2,'0')+'  /  '+(f<.4?'解除隔离':'接通电源')+'  '+Math.floor(f*100)+'%',x+w/2,y+h/2,24,gold)
 c.restore()
}

function sectorPaint(c,o,k,tick,global){
 for(const [u,v,w,h,id,name,col] of o.sectors){
  const x=u*W,y=v*H,ww=w*W,hh=h*H
  rect(c,col+(global?'11':'0b'),x,y,ww,hh)
  for(const dx of [0,ww-42])for(const dy of [0,hh-4])rect(c,col+'9c',x+dx,y+dy,42,4)
  for(const dx of [0,ww-4])for(const dy of [0,hh-31])rect(c,col+'9c',x+dx,y+dy,4,31)
  if(global)continue
  const left=x+15,top=y+11
  c.save();c.globalAlpha=.67
  rect(c,'#172a36',left,top,173,34);rect(c,col,left,top,5,34)
  c.font='19px Fusion, sans-serif';c.textBaseline='middle';c.fillStyle=col
  c.fillText(id+'   '+name,left+14,top+18)
  for(let j=0;j<5;j++)rect(c,col,left+190+j*12,top+7,5,20)
  c.restore()
  if(k>.5){
   for(const dx of [ww-45,ww-23])rect(c,'#1e3543',x+dx,y+11,12,22)
   rect(c,col,x+ww-43,y+14,8,8);rect(c,col,x+ww-21,y+22,8,8)
   lamp(c,x+ww-32,y+19,col,49,.18+.1*Math.sin(tick*.12+u))
  }
 }
}
function sectorLabels(c,o,k){
 const fs=Math.min(86,Math.max(37,Math.round(12.5/k)))
 for(const [u,v,w,h,id,name,col] of o.sectors){
  const x=(u+Math.min(4,w*.5))*W,y=v*H+H*.53
  label(c,name,x,y,fs,col)
 }
}
