import {CW,CH,district} from './world.js'
export const W=88,H=63
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
// Only the usable CSS viewport determines the 1× working scale. DPR changes raster resolution.
export function constructionWidth(w,h,compact){
 if(w<h)return limit(Math.round(w/7.5),44,72)
 if(compact)return limit(Math.round(w/13.65),48,60)
 return limit(Math.round(Math.min(w/14.6,h*W/(8.4*H))),72,96)
}
export const presets={build:1,close:1.85,region:.62}
export class Camera {
 initCamera(){
  this.measureX=null;this.mode='build';this.z=1;this.dx=this.dy=0;this.particles=[];this.hover=-1;this.path=[];this.built={};this.focus=-1;this.layer=0;this.error=''
  this.incoming=null;this.target=null;this.transition=null;this.lastMap=-1000;this.keys=new Set()
  this.chunks=new Map();this.activeTiles=new Map();this.pins=[];this.visible=[]
 }
 reset(o){
  this.initCamera();this.o=o;this.unit=0;this.resize();this.home()
 }
 resize(){
  if(!this.o||!this.el.clientWidth||!this.get())return
  const w=this.w=this.el.clientWidth,h=this.h=this.el.clientHeight
  const ratio=this.dpr=Math.min(window.devicePixelRatio||1,this.get().high?1.75:1)
  this.el.width=Math.round(w*ratio);this.el.height=Math.round(h*ratio)
  const compact=window.innerHeight<=540&&window.innerWidth>window.innerHeight,old=this.unit
  const tile=constructionWidth(w,h,compact)
  this.unit=tile/W
  this.cx=w/2;this.cy=h/2
  this.minZoom=this.overviewScale()
  if(old){this.dx*=this.unit/old;this.dy*=this.unit/old}
  if(this.mode==='global')this.fit(false)
  else{this.z=Math.max(this.minZoom,this.z);this.clamp()}
  if(compact&&!this.compact)document.querySelector('.radar')?.classList.add('collapsed')
  this.compact=compact;this.lastMap=-1000
 }
 overviewScale(){
  return Math.min(1,(this.w-24)/((this.o.w*W+50)*this.unit),(this.h-16)/((this.o.h*H+88)*this.unit))
 }
 clamp(){
  const mx=Math.max(0,(this.unit*this.z*this.o.w*W-this.w)*.5+this.w*.12),my=Math.max(0,(this.unit*this.z*this.o.h*H-this.h)*.5+this.h*.13)
  this.dx=limit(this.dx,-mx,mx);this.dy=limit(this.dy,-my,my)
 }
 zoom(f,x=this.cx,y=this.cy){
  this.target=null;this.mode='free'
  const old=this.z;this.z=limit(this.z*f,this.minZoom,4.3);const r=this.z/old
  this.dx=(this.cx+this.dx-x)*r+x-this.cx;this.dy=(this.cy+this.dy-y)*r+y-this.cy;this.clamp()
 }
 pos(i){return [(i%this.o.w+.5)*W,(Math.floor(i/this.o.w)+.5)*H]}
 origin(){const s=this.unit*this.z;return [Math.round(this.cx+this.dx-this.o.w*W*s/2),Math.round(this.cy+this.dy-this.o.h*H*s/2),s]}
 pick(x,y){const [ox,oy,s]=this.origin(),i=Math.floor((x-ox)/W/s),j=Math.floor((y-oy)/H/s);return i<0||j<0||i>=this.o.w||j>=this.o.h?-1:i+j*this.o.w}
 position(){return [this.o.w/2-this.dx/(W*this.unit*this.z),this.o.h/2-this.dy/(H*this.unit*this.z),this.z]}
 look(x,y,z=this.z,smooth=false){
  this.target=smooth?[x,y,z]:null
  if(smooth)return
  this.z=limit(z,this.minZoom,4.3)
  this.dx=(this.o.w/2-x)*W*this.z*this.unit;this.dy=(this.o.h/2-y)*H*this.z*this.unit;this.clamp()
 }
 preset(mode,smooth=true){
  if(mode==='global')return this.fit(smooth)
  if(mode==='build'&&this.mode==='global')return this.home(smooth)
  const [x,y]=this.position()
  this.mode=mode
  this.look(x,y,Math.max(this.minZoom,presets[mode]),smooth)
 }
 home(smooth=false){
  this.mode='build'
  if(this.o.startView){
   const [cx,cy]=this.o.startView
   // On short displays, keep the third lane above the bottom camera controls.
   return this.look(cx,cy+(this.compact ? .38 : 0),1,smooth)
  }

  const {x,y,w,h}=this.o.core||{x:0,y:0,w:this.o.w,h:this.o.h}
  this.look(x+w/2,y+h/2-.18,1,smooth)
 }
 fit(smooth=true){this.mode='global';this.look(this.o.w/2,this.o.h/2,this.minZoom,smooth)}
 center(i,z=Math.max(this.z,presets.close)){if(i>=0){this.mode='close';this.look(i%this.o.w+.5,Math.floor(i/this.o.w)+.33,z,true)}}
 pan(x,y){if(this.mode==='global'&&!this.target)return;this.target=null;this.dx+=x;this.dy+=y;this.clamp()}
 move(dt){
  const held=k=>Number(this.keys.has(k)),dx=held('a')-held('d'),dy=held('w')-held('s')
  if(dx||dy)return this.pan(dx*dt*.72,dy*dt*.72)
  if(!this.target||dt<=0)return
  const goal=this.target,src=this.position(),f=1-Math.exp(-dt/105)
  if(goal.every((n,i)=>Math.abs(src[i]-n)<.002))return this.look(...goal)
  const v=goal.map((n,i)=>src[i]+(n-src[i])*f)
  this.look(...v)
  if(src.some((n,i)=>Math.abs(this.position()[i]-n)>.00001))this.target=goal
 }
 metrics(){
  const [ox,oy,k]=this.origin(),tw=k*W,th=k*H
  const width=Math.max(0,Math.min(this.w,ox+this.o.w*tw)-Math.max(0,ox))
  const height=Math.max(0,Math.min(this.h,oy+this.o.h*th)-Math.max(0,oy))
  return {map:this.o.size,mode:this.mode,tile:tw,zoom:this.z,columns:width/tw,rows:height/th,
   stage:[this.w,this.h],viewport:[window.innerWidth,window.innerHeight],
   floorPct:100*width*height/(window.innerWidth*window.innerHeight),stagePct:100*width*height/(this.w*this.h)}
 }
 overview(s,now){
  const el=document.getElementById('mini')
  if(!el||!el.clientWidth)return
  const w=el.width,h=el.height,o=s.o,sx=w/o.w,sy=h/o.h
  if(this.mapSim!==s||now-this.lastMap>250||this.mapBase?.width!==w){
   this.mapSim=s;this.lastMap=now
   const base=this.mapBase??=document.createElement('canvas')
   base.width=w;base.height=h
   const c=base.getContext('2d')
   c.fillStyle=o.owned?'#0c1828':'#30495a';c.fillRect(0,0,w,h)
   if(o.owned)for(let id=0;id<64;id++){
    const z=district(o,id),own=o.owned.includes(id)
    c.fillStyle=own?z.type==='base'?'#406175':'#356b68':'#192d40'
    c.fillRect(z.x*sx+1,z.y*sy+1,CW*sx-2,CH*sy-2)
    if(z.port&&own){c.fillStyle='#fbdb83';c.fillRect(z.x*sx,z.y*sy,5,5)}
   }
   for(const i of o.rocks){c.fillStyle='#a48460';c.fillRect(i%o.w*sx,Math.floor(i/o.w)*sy,sx,sy)}
   for(const n of s.live){
    const jam=n.jam>=15||n.k==='portal'&&n.pair==null
    c.fillStyle=jam?'#ff664d':n.k==='out'?'#ffbc45':['brain','vat'].includes(n.k)?'#5bfbd1':n.k==='belt'?'#799cad':n.zone==='research'?'#d9adff':'#deebef'
    const a=jam?Math.max(3,sx*.25):0
    c.fillRect(n.i%o.w*sx-a,Math.floor(n.i/o.w)*sy-a,Math.max(3,sx-.5)+a*2,Math.max(3,sy-.5)+a*2)
   }
  }
  const c=el.getContext('2d'),[x,y,k]=this.origin()
  c.drawImage(this.mapBase,0,0)
  const l=limit(-x/(k*W)*sx,2,w-2),t=limit(-y/(k*H)*sy,2,h-2)
  const r=limit((this.w-x)/(k*W)*sx,2,w-2),b=limit((this.h-y)/(k*H)*sy,2,h-2)
  c.lineWidth=3;c.strokeStyle='#fff1ba';c.strokeRect(l,t,r-l,b-t)
 }
}
