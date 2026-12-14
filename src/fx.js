export class AudioBus{
 constructor(settings){this.settings=settings;this.mode='home';this.seq=0;this.bus={};this.voices=0}
 start(){
  if(!window.AudioContext)return
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return}
  const c=this.ctx=new AudioContext()
  for(const k of ['music','effects','ambient']){
   const g=this.bus[k]=c.createGain();g.connect(c.destination)
  }
  const b=this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate),v=b.getChannelData(0)
  for(let i=0;i<v.length;i++)v[i]=(Math.random()-.5)*2
  const bgs=c.createBufferSource();bgs.buffer=b;bgs.loop=true
  const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=165
  bgs.connect(f);f.connect(this.bus.ambient);bgs.start()
  this.adjust()
  this.player=setInterval(()=>this.music(),185)
 }
 adjust(){if(!this.ctx)return;for(const k in this.bus)this.bus[k].gain.setTargetAtTime(this.settings.muted?0:this.settings[k]*.006,this.ctx.currentTime,.05)}
 tone(f,len,vol,type='triangle',bus='effects',offset=0,end){
  const c=this.ctx;if(!c||c.state!=='running'||this.settings.muted||this.voices>24)return
  const src=type==='noise'?c.createBufferSource():c.createOscillator()
  const t=c.currentTime+offset,g=c.createGain()
  if(type==='noise'){src.buffer=this.noise;const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=f;src.connect(filter);filter.connect(g)}
  else {src.type=type;src.frequency.setValueAtTime(f,t);if(end)src.frequency.exponentialRampToValueAtTime(end,t+len);src.connect(g)}
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.025,len*.2));g.gain.exponentialRampToValueAtTime(.0001,t+len)
  g.connect(this.bus[bus]);src.start(t);src.stop(t+len+.01);this.voices++;src.onended=()=>{this.voices--;src.disconnect();g.disconnect()}
 }
 music(){
  if(document.hidden||this.mode==='off')return
  const n=this.seq++%64,j=n%16,c=[[130.81,196,246.94,293.66],[110,164.81,220,261.63],[87.31,130.81,174.61,220],[98,146.83,196,246.94]][Math.floor(n/16)]
  const beat=(f,l,v,ty='triangle',t=0,end)=>this.tone(f,l,v,ty,'music',t,end)
  if(j===0){c.forEach((f,i)=>beat(f,3,.08,'sine',i*.055));beat(c[0]/2,2,.14)}
  if([0,6,10,13].includes(j))beat(c[[2,3,1,2][[0,6,10,13].indexOf(j)]]*2,1.15,.06,'triangle')
  if(this.mode!=='home'&&j%4===0){beat(125,.22,.16,'sine',0,41);beat(c[0],.45,.06)}
  if(this.mode==='run'||this.mode==='last'){if(j%4===2)beat(2300,.14,.07,'noise');if(n%2)beat(6800,.04,.03,'noise')}
  if(this.mode==='last'&&j%4===0)beat(660,.12,.06,'square')
 }
 play(k){
  const t=(...args)=>this.tone(...args)
  if(k==='win'||k==='start'){(k==='win'?[392,523,659,784,1046]:[262,392,523]).forEach((f,i)=>t(f,.38,.17,'triangle','effects',i*.085));return}
  if(k==='error'){t(155,.19,.1,'square','effects',0,80);return}
  if(k==='place'){t(260,.12,.24,'triangle','effects',0,67);t(3600,.1,.16,'noise');return}
  if(k==='delete'){t(500,.15,.11,'triangle','effects',0,90);return}
  if(k==='ship'){t(980,.12,.07,'sine');t(1318,.15,.07,'sine','effects',.06);return}
  if(k==='press'){t(270,.14,.15,'noise');t(105,.14,.13,'sine','effects',0,43);return}
  if(k==='steam'){t(3400,.26,.034,'noise');return}
  if(k==='bubble'){t(310,.1,.065,'sine','effects',0,720);return}
  t(640,.065,.135,'triangle','effects',0,410);t(2800,.042,.04,'noise')
 }
}
// Bubbles, intermittent sparks, drifting dust and a glass scanner sit on their own half-density layer.
export function titleAtmosphere(canvas,img){
 const c=canvas.getContext('2d');let W,H,px,py,sx,sy,last=0
 const resize=()=>{
   const w=img.clientWidth,h=img.clientHeight
   if(!w||!h)return
   W=canvas.width=Math.round(w*.58);H=canvas.height=Math.round(h*.58)
   const mob=matchMedia('(max-aspect-ratio:4/5)').matches,ratio=1672/941
   const aw=mob?W:Math.max(W,H*ratio),ah=mob?H:aw/ratio
   const [dx,dy]=getComputedStyle(img).objectPosition.split(' ').map(x=>parseFloat(x)/100)
   px=(W-aw)*dx+aw*(mob?.35:.618);py=(H-ah)*dy+ah*(mob?.36:.202);sx=aw*(mob?.305:.204);sy=ah*(mob?.204:.375)
 }
 new ResizeObserver(resize).observe(img);resize()
 return ms=>{
  if(!W||ms-last<36)return
  last=ms;const t=ms/1000;c.clearRect(0,0,W,H)
  c.globalCompositeOperation='lighter'
  for(let i=1;i<=38;i++){
    const q=(i*.618+t*(.056+i%5*.021))%1,x=Math.round(px+sx*((i*.379)%1)+Math.cos(q*9+i)*3),y=Math.round(py+sy*(1-q))
    const b=i%6===2?3:i%3===0?2:1;c.globalAlpha=Math.min(1,q*6,(1-q)*6)*.58;c.fillStyle='#baffea'
    if(b===1)c.fillRect(x,y,1,1)
    else {c.fillRect(x,y,b,1);c.fillRect(x-1,y+1,1,b);c.fillRect(x+b,y+1,1,b);c.fillRect(x,y+1+b,b,1)}
  }
  for(let i=0;i<75;i++){
    const x=(i*81.62+t*(i%4+1))%W,y=(H*2+(i*65.7)%H-t*(i%6+2)%H)%H
    c.globalAlpha=.24+.22*Math.sin(t*1.5+i);c.fillStyle=i%3?'#ffaf53':'#90e9fc';c.fillRect(Math.round(x),Math.round(y),i%4?1:2,i%4?1:2)
  }
  const v=(t*.11)%1
  if(v<.52){c.globalAlpha=.20*Math.sin(v*6);c.fillStyle='#a2ffe8';c.fillRect(px,Math.floor(py+v*sy/.52),sx,2)}
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
 }
}
