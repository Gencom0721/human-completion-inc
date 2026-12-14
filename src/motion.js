// All dimensions below refer to the 160 px original machine sheets.
import {machines,products,HZ} from './data.js'
const ink='#101928',cyan='#68ffcb',hot='#ffb329',red='#ff604b',ice='#f0ffcc',tau=Math.PI*2
const images={}
for(const tag of [...Array.from({length:16},(_,i)=>['p'+i,'m'+i]).flat(),'hc07-cycle','shaft']){
 const img=images[tag]=new Image()
 img.src='./assets/'+tag+'.webp'
}
export function sprite(c,tag,x,y,w,h=w){
 const img=images[tag]
 if(img?.naturalWidth)c.drawImage(img,Math.round(x),Math.round(y),w,h)
}
export function rect(c,fill,x,y,w,h){
 c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
const glows=new Map()
export function lamp(c,x,y,color,r=30,alpha=.5){
 let map=glows.get(color)
 if(!map){
  map=document.createElement('canvas');map.width=map.height=96
  const ctx=map.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,color);g.addColorStop(.42,color+'71');g.addColorStop(1,color+'00')
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96);glows.set(color,map)
 }
 c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='lighter';c.drawImage(map,x-r,y-r,r*2,r*2);c.restore()
}
function line(c,col,x,y,X,Y,w=2){
 c.beginPath();c.strokeStyle=col;c.lineWidth=w;c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function disk(c,col,x,y,r){
 c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function clip(c,points){
 c.beginPath();c.moveTo(points[0],points[1])
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.closePath();c.clip()
}
function spin(c,img,x,y,r,a){
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,tau);c.clip();c.rotate(a);c.drawImage(img,-x,-y);c.restore()
}
function led(c,x,y,col,w=8,h=5){
 rect(c,ink,x-2,y-2,w+4,h+4);rect(c,col,x,y,w,h);rect(c,'#ffffdeaa',x+1,y+1,w-2,1)
}
function sparks(c,x,y,t,col=hot,n=8){
 for(let i=0;i<n;i++){
  const a=i*2.4,f=(t*.22+i*.393)%1,u=x+Math.cos(a)*f*34,v=y-f*30+Math.sin(a)*f*18+f*f*28
  line(c,i%3?col:ice,u,v,u+Math.cos(a)*4,v-3,2.6)
 }
}
export function steam(c,x,y,t,size=1){
 for(let i=0;i<6;i++){
  const f=(i*.39+t*.025)%1,u=x+Math.sin(f*6+i*9)*f*11*size,v=y-f*47*size,w=(3+f*11)*size
  c.save();c.globalAlpha*=(1-f)*.59
  rect(c,'#d6e7ea',u-w/2,v,w,w*.8);rect(c,'#fff9ef',u-w/4,v-w/4,w/2,w*1.3)
  c.restore()
 }
}
function bubbles(c,x,y,w,h,t,count=9,col=ice){
 for(let i=0;i<count;i++){
  const f=(i*.71+t*(.011+i%3*.005))%1,u=x+w*((i*.57)%1)+Math.sin(i+f*8)*3,v=y-f*h
  if(i%3){rect(c,col,u,v,2,3);continue}
  rect(c,col,u,v,4,1.7);rect(c,col,u-1,v+2,1.5,3);rect(c,col,u+4,v+2,1.5,3);rect(c,col,u,v+5,4,1.4)
 }
}
const cutouts={}
function cut(tag,box,test){
 if(tag in cutouts)return cutouts[tag]
 const img=images[tag];if(!img.naturalWidth)return
 const canvas=document.createElement('canvas'),[x,y,w,h]=box
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d');c.drawImage(img,-x,-y)
 // file: may deny pixel reads. Keep the original glass and use a clipped crop in transit.
 try{
  const data=c.getImageData(0,0,w,h)
  for(let j=0;j<data.data.length;j+=4)if(!test(...data.data.subarray(j,j+3)))data.data[j+3]=0
  c.putImageData(data,0,0)
 }catch{return cutouts[tag]=null}
 return cutouts[tag]=canvas
}
function tank(c,id,z,t,run,high){
 const brain=id===9,x=brain?39:51,y=brain?54:52,w=brain?84:67,h=brain?51:61
 const body=brain?cut('m9',[52,57,60,51],(r,g,b)=>r>g*1.14&&r>b*1.07):cut('m0',[68,58,34,55],(r,g,b)=>r>g*.68&&r>b*.78)
 c.save()
 clip(c,[x+4,y,x+w-4,y,x+w,y+6,x+w,y+h-4,x+w-6,y+h,x+5,y+h,x,y+h-4,x,y+6])
 if(body){
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#066356');g.addColorStop(.55,'#099d79');g.addColorStop(1,'#37df8f')
  c.fillStyle=g;c.fillRect(x,y,w,h)
  c.drawImage(body,brain?52:68,(brain?55:57)+(run?Math.sin(z*tau)*4:0))
 }
 if(run){
  const yf=y+Math.round(h*Math.max(0,Math.sin(Math.max(0,z-.65)/.35*Math.PI))*.78)
  rect(c,'#04233594',x,y,w,yf-y);rect(c,'#aeffdc',x,yf,w,2)
  bubbles(c,x+5,y+h-6,w-10,Math.max(0,y+h-yf-9),t)
  const scan=y+2+z*(h-4);rect(c,'#aeffbf9c',x,scan,w,3)
  if(high)lamp(c,x+w*.5,scan,'#62ffab',40,.22)
 }
 rect(c,'#c1fffc69',x+5,y,4,h-9);rect(c,'#9bffe966',x+w-7,y+7,2,h-14)
 c.restore()
 led(c,brain?71:74,brain?43:38,run?cyan:'#47947a',brain?20:21,5)
 if(brain&&run)for(let i=0;i<6;i++)rect(c,cyan,69+i*4,132-Math.sin(t*.6+i)*2,3,3)
}
function arm(c,img,z,run){
 // The foundation, both struts and the claw use their own original pixels.
 const lift=run?Math.sin(z*Math.PI):0,tilt=run?Math.sin(z*tau):0
 const part=points=>{c.save();clip(c,points);c.drawImage(img,0,0);c.restore()}
 part([0,107,14,109,36,104,59,90,91,84,110,132,118,160,0,160])
 c.save();c.translate(41,89);c.rotate(-.31*lift);c.translate(-41,-89)
 part([0,117,0,46,27,33,34,8,83,11,78,49,53,102,31,107])
 c.translate(62,42);c.rotate(.54*lift+.21*tilt);c.translate(-62,-42)
 part([44,38,49,23,71,12,143,-2,149,25,139,37,114,36,76,53,53,62])
 c.translate(119,23);c.rotate(-.23*lift-.21*tilt);c.translate(-119,-23)
 part([102,7,139,1,143,20,139,48,140,59,131,60,129,72,116,73,109,61,109,41])
 for(const side of [-1,1]){
  const x=128+side*11
  c.save();c.translate(x,61);c.rotate(side*lift*.48);c.translate(-x,-61)
  if(side===-1)part([96,57,118,59,120,68,117,78,122,102,90,102])
  else part([137,58,160,57,160,102,134,102,135,76])
  c.restore()
 }
 c.restore()
}
function press(c,img,z,run,t,high){
 const v=run?Math.pow(Math.sin(z*Math.PI),4):0,dy=Math.round(v*20)
 rect(c,'#1e2532',45,73,71,36)
 for(let x of [47,105]){rect(c,'#465162',x,73,7,36);rect(c,'#adadac',x+1,74,2,34)}
 rect(c,ink,65,63,31,20+dy);rect(c,'#737685',68,64,25,17+dy);rect(c,'#daddd9',72,64,5,17+dy)
 c.drawImage(img,41,80,79,24,41,80+dy,79,24)
 if(v>.72){if(high)lamp(c,80,118,'#ffac36',54,.83);sparks(c,75,119,t)}
 if(run&&z>.75)steam(c,44,93,t,.7)
}
function coffee(c,z,run,t,high){
 disk(c,'#ffe4ca',127,50,13)
 const a=-1.95+2.99*(run?Math.sin(Math.PI*z):.1)
 line(c,'#882f26',127,50,127+Math.sin(a)*13,50-Math.cos(a)*13,3);disk(c,ink,127,50,2.8)
 if(!run)return
 if(z<.78){
  rect(c,'#532016',64,94,4,17);rect(c,'#ffa956',65,96,1,12)
  const h=7+z*21
  rect(c,'#5b2c19',48,124-h,34,h);rect(c,'#eeac63',48,124-h,34,3)
  rect(c,'#ffe3ac',50,123-h+(t%5),3,3)
 }
 steam(c,122,104,t,.98)
 if(high)lamp(c,65,112,'#e57921',34,.33)
}
function terminal(c,img,type,z,t,run,jam){
 if(type===4){
  if(run)for(const x of [111,142])spin(c,img,x,51,14,t*.14*(x===111?1:-1))
  const col=jam?red:run?cyan:'#70bfa7'
  rect(c,'#0d504a',30,48,50,36)
  for(const x of [42,66]){
   if(run&&!jam){rect(c,col,x-4,58,9,3);rect(c,col,x-6,61,3,5);rect(c,col,x+4,61,3,5)}
   else rect(c,col,x-5,61,10,3)
  }
  rect(c,col,50,jam?70:75,10,3)
  for(const x of [47,60])rect(c,col,x,jam?73:72,3,4)
  if(run)rect(c,'#9cfffb88',30,48+z*34,48,2)
 }else if(run){
  rect(c,'#133e77',55,40,57,34)
  for(let i=0;i<5;i++){
   rect(c,i%2?'#96feff':'#549cfa',58,43+i*6,7+((i+Math.floor(t*.36))*17)%19,3)
   const h=6+(Math.sin(t*.41+i)+1)*9
   rect(c,i===3?'#fff7a4':'#53dafe',86+i*5,71-h,3,h)
  }
  rect(c,ice,54+((t*5)%48),94,6,3)
  lamp(c,85,55,'#56adff',51,.32)
 }
}

const eyes=[[60,39,81,37],[59,45,78,44],null,[62,48,80,47],[60,49,79,47],[64,49,83,47],[63,49,81,47],null,[63,49,80,46],[64,40,83,38],null,[58,54,77,51],[64,49,82,47],[59,44,76,44],[70,46,90,45],[61,45,83,43]]
export function cargo(c,p,x,y,size,t,reverse=false,alert=false,detail=true){
 if(!p||!products[p.id])return
 c.save();c.translate(Math.round(x),Math.round(y));c.scale((reverse?-1:1)*size/112,size/112)
 if(p.id==='brain'){
  const body=cut('m9',[52,57,60,51],(r,g,b)=>r>g*1.14&&r>b*1.07)
  if(body)c.drawImage(body,-38,-63,76,65)
  else if(images.m9.naturalWidth){
   clip(c,[-35,-43,-23,-58,9,-63,32,-48,36,-27,15,-17,11,0,3,-15,-24,-20])
   c.drawImage(images.m9,52,57,60,51,-38,-63,76,65)
  }
 }else{
  const id=products[p.id].sprite
  c.translate(-56,-101);sprite(c,'p'+id,0,0,112)
  if(detail){
   const blink=(Math.floor(t)+id*11+(p.from||0)*3)%68<4,bot=id===13||id===14,points=eyes[id]
   if(points&&(blink||alert)&&id!==12){
    for(let i=0;i<4;i+=2){
     if(id===8&&!i)continue
     const x=points[i],y=points[i+1]
     rect(c,bot?'#0f2733':'#ffccac',x-3,y-6,7,12)
     line(c,bot?alert?red:cyan:ink,x-4,y,x+4,y+(alert?(i?3:-3):0),3.5)
    }
   }
   if(alert||p.stress>25){const v=28+(t%20)*1.3;rect(c,'#428ebe',31,v,6,10);rect(c,'#b4fbff',32,v,3,7)}
   if(id===10||id===12)steam(c,82,75,t,.49)
  }
  if(p.ok){disk(c,ink,97,31,10);disk(c,cyan,97,31,7);line(c,ink,93,30,96,34,2);line(c,ink,96,34,102,27,2)}
 }
 c.restore()
}

function gate(c,n,z,t,run,high){
 const col=n.jam>=15||n.result===false?red:cyan
 rect(c,'#172a32',52,69,55,56)
 for(let i=0;i<3;i++)rect(c,'#316361',53,84+i*17,54,2)
 if(n.p)cargo(c,n.p,80,139,79,t,false,n.jam>=15)
 if(run){
  const scan=72+Math.sin(z*Math.PI)*55
  rect(c,col+'60',51,scan-8,58,10);rect(c,col,51,scan,58,3)
  if(high)lamp(c,80,scan,col,50,.38)
 }
 for(const x of [28,128])for(let j=0;j<4;j++)rect(c,run||j===3?col:'#376254',x,77+j*6,7,4)
 if(col===red){rect(c,'#461e25',62,30,36,21);line(c,red,74,34,86,46,4);line(c,red,86,34,74,46,4)}
}
function freight(c,img,id,n,z,t,run){
 if(id===6){
  const h=n.q.length+Number(!!n.p),cap=n.zone==='store'?9:5
  rect(c,'#162330',39,74,36,31)
  const y=run?74+Math.sin(z*Math.PI)*17:74
  c.drawImage(img,40,74,32,31,40,y,32,31);rect(c,'#b8ccca',37,y+30,38,3)
  for(let i=0;i<cap;i++)led(c,81+i*(cap===9?6:10),62,i<h?hot:'#314452',cap===9?4:7,4)
 }else if(id===7){
  if(run){
   for(let i=0;i<5;i++){
    const x=51+14*i,y=52+Math.sin(t*.8+Math.PI*i)*3
    rect(c,'#c7c2c0',x,y,6,8);rect(c,'#474553',x,y+7,6,6)
   }
   spin(c,img,81,109,21,t*.124);sparks(c,79,67,t,'#ff8464',5)
  }
 }else if(id===8){
  const f=run?z:Math.max(0,1-(t-n.flash)/6)
  rect(c,'#171921',54,93,53,39)
  for(let j=0;j<5;j++)rect(c,'#61626a',55,99+j*8,51,3)
  if(f>0)c.drawImage(img,56,95,48,36,56,89+f*12,48,36)
  for(const x of [17,135])led(c,x,102,n.result===false?red:run?cyan:'#638570',7,12)
  if(t-n.flash<8)lamp(c,80,40,n.result===false?red:hot,53,.6)
 }
}
function processor(c,img,id,n,z,t,run,high){
 if(id===10&&run){
  const dx=Math.round(Math.sin(z*tau)*17),x=80+dx
  rect(c,ink,62,55,36,27);rect(c,'#273747',65,57,30,22)
  rect(c,'#126344',74,81,12,12)
  c.drawImage(img,66,34,28,47,66+dx,34,28,47)
  line(c,cyan,x,79,x,98,2.5);sparks(c,x,97,t,cyan,6)
  if(high)lamp(c,x,95,'#43ff85',43,.71)
 }else if(id===12){
  const dir=n.lastTo===undefined?0:(n.lastTo>n.i?1:-1)*(Math.abs(n.lastTo-n.i)===1?1:0)
  for(let j=-1;j<=1;j++){
   const on=dir===j&&(run||t-(n.sent??-99)<9),x=80+j*36
   led(c,x-9,99,on?hot:'#37816e',16,5)
   if(on){rect(c,ice,x-9,117+t*2%21,18,3);if(high)lamp(c,x,78,hot,42,.58)}
  }
  line(c,hot,80,88,80+dir*29,dir?74:53,5)
 }else if(id===13){
  const pulse=t-Math.max(n.pulse??-100,n.flash)<9
  if(n.pair!=null)spin(c,img,80,80,39,-t*.07)
  if(pulse||run){
   const r=33-(t%8)*3
   c.strokeStyle='#fac3ff';c.lineWidth=3;c.beginPath();c.arc(80,80,r,0,tau);c.stroke()
   if(high)lamp(c,80,80,'#c985ff',68,.65)
  }
 }else if(id===14&&run){
  spin(c,img,80,89,34,t*.28);spin(c,img,80,89,16,0)
  for(let j=0;j<6;j++)rect(c,(Math.floor(t*.6)+j)%6<2?ice:hot,131,61+j*6,13,3)
  if(high)lamp(c,80,89,hot,48,.25+Math.sin(t*.4)*.12)
 }else if(id===15&&run){
  const dy=Math.sin(z*Math.PI)*12
  rect(c,'#78959f',72,48,6,14+dy);rect(c,'#b1eff6',73,51,2,12+dy)
  rect(c,'#ffc5ff',74,66+(t%7)*3,4,6)
  bubbles(c,36,101,16,16,t,5);bubbles(c,71,95,10,12,t,4)
  for(let j=0;j<3;j++)if(z*3>j)led(c,97+j*10,91,[cyan,'#aafb8b','#feb7fe'][j],5,12)
  if(high)lamp(c,47,96,'#ed94ff',39,.4)
 }
}
export function drawMachine(c,n,z,t,high,hero,detail){
 const id=machines[n.k].img,img=images['m'+id],run=n.status==='active',jam=n.jam>=HZ*.75
 if(!img?.naturalWidth)return
 const a=run?t:n.active,stop=jam?red:n.status==='break'?hot:run?cyan:'#7f9aa1'
 if(hero&&images['hc07-cycle'].naturalWidth){
  const f=Math.min(47,Math.floor(z*48))
  c.drawImage(images['hc07-cycle'],(f%8)*112,Math.floor(f/8)*112,112,112,-7,-14,174,174)
  if(high&&run)lamp(c,81,79,cyan,65,.19)
 }else if(!detail)c.drawImage(img,0,0)
 else{
  if(id!==5)c.drawImage(img,0,0)
  switch(id){
   case 0:case 9:tank(c,id,z,a,run,high);break
   case 1:press(c,img,z,run,a,high);break
   case 2:coffee(c,z,run,a,high);break
   case 3:gate(c,n,z,t,run,high);break
   case 4:case 11:terminal(c,img,id,z,a,run,jam);break
   case 5:arm(c,img,z,run);break
   case 6:case 7:case 8:freight(c,img,id,n,z,t,run);break
   default:processor(c,img,id,n,z,t,run,high)
  }
 }
 if(detail&&id!==3&&id!==8&&id!==9&&id!==0)led(c,23,141,stop,12,5)
 if(high&&(jam||t-n.flash<4))lamp(c,79,100,jam?red:id===1?hot:cyan,90,jam?.37:.24)
}
