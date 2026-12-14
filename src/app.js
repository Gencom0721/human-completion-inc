import {icon,logo,titleArt} from './icons.js'
import {AudioBus,titleAtmosphere} from './fx.js'
import {VERSION,staff,dayKey,archive,products,perks,traits,labModes,modeName,names,machines,makeOrder,price,starter,validate,gapAt,arrows,HZ} from './data.js'
import {step,report,replay,createSim,compare,period,next} from './sim.js'
import {chapters,levels,findLevel,dispatchOrder,progressOf,stars,playable,nextLevel,recordMission,reaction,targetLine} from './campaign.js'
import {drawCampaign,rankStars,summaryRows,missionGuide,honorSheet} from './revival.js'
import {scoreOrder} from './mission.js'
const $=id=>document.getElementById(id),html=(id,value)=>$(id).innerHTML=value
const esc=s=>String(s).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]))
import {readStorage,draftOf,readDraft,storeKey,payout} from './storage.js'
import {sizes,cellName,available,expand,zoneAt,district,usable,pack,unpack,relocate} from './world.js'
let db={},warnings=[],writable=true
try{({db,warnings}=readStorage(localStorage))}catch{writable=false;warnings=['无法安全读取原存档，已关闭写入。请检查浏览器存储。']}
db={drafts:{},records:[],seen:{},badges:[],pending:[],...db}
const settings=db.settings={music:38,effects:66,ambient:31,muted:false,dialogue:true,quality:true,...db.settings}
const sound=new AudioBus(settings)
const avatar=i=>'<span class="avatar"><img alt="" src="./assets/a'+i+'.webp"></span>'
const product=id=>'<img class="product" src="./assets/p'+products[id].sprite+'.webp" alt="">'
const machine=k=>['belt','bridge'].includes(k)?icon('belt'):'<img class="part" src="./assets/m'+machines[k].img+'.webp" alt="">'
const control=(action,txt,ic,cls='ui',attr='')=>'<button class="'+cls+'" data-action="'+action+'" '+attr+'>'+(ic?icon(ic):'')+txt+'</button>'
const square=(act,ic,tip,cls='iconBtn')=>control(act,'',ic,cls,'title="'+tip+'" aria-label="'+tip+'"')
const dialog=$('panel')
let toastTimer,backAction=''
function toast(msg,err=false){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false;$('toast').className=err?'bad':'';toastTimer=setTimeout(()=>$('toast').hidden=true,2800);if(err)sound.play('error')}
function save(){if(!writable)return false;try{localStorage.setItem(storeKey,JSON.stringify(db));return true}catch{toast('浏览器未允许存档，本次进度仅在当前页面保留。',true);return false}}
const orderTitle=o=>names[o.mode]
function homeButtons(){
 html('brand',logo+'<i></i><span>地下工厂&nbsp; 07</span>')
 html('utils',square('sound',settings.muted?'mute':'sound',settings.muted?'开启声音':'静音','square')+square('settings','settings','系统设置','square'))
 html('title',titleArt())
 const option=(action,ic,title,main=false)=>'<button class="metal'+(main?' primary':'')+'" data-action="'+action+'">'+icon(ic)+'<span>'+title+'</span>'+icon(main?'play':'go','end')+'</button>'
 html('menu',option('campaign','plant','人类复兴计划',true)+option('daily','order','每日订单')+option('endless','infinity','无限经营')+option('research','flask','生产研究')+'<div class="pair">'+control('archive','产品档案','book','metal')+control('rank','排行榜','trophy','metal')+'</div>')
 const hour=new Date().getHours(),hello=hour<6?'夜深了':hour<11?'早上好':hour<14?'中午好':hour<18?'下午好':'晚上好'
 const best=db.records.filter(r=>r.key===makeOrder('daily').id).sort((a,b)=>compare(a,b))[0]
 html('comms',avatar(0)+'<span class="radio"><span class="chief">白璃 · 总经理<i class="wave"></i></span>'+hello+'，主管。<br>'+(best?'今日最佳已交付 '+best.qty+' 人。':'今天也请好好制造人类。')+'</span>')
 html('version','V'+VERSION+'<span><i class="led"></i>本地存档</span>')
}
homeButtons()
const air=titleAtmosphere($('air'),$('hero'))
let game=null
function loopHome(t){if(!$('home').hidden&&!document.hidden)air(t);requestAnimationFrame(loopHome)}requestAnimationFrame(loopHome)

import {FactoryView,layers} from './render.js'
import {showcase,complex} from './showcase.js'
import {getRankings,flush,verifyCode,encodeCode,client} from './platform.js'
const view=new FactoryView($('world'),()=>game)
const pad=n=>String(n).padStart(2,'0')
const fmt=t=>pad(Math.floor(t/60))+':'+pad(t%60)
const amt=n=>Number.isFinite(n)?n.toLocaleString('en-US'):'∞'
const posName=cellName
let prevTime=0,acc=0,frameTime=0,infoTab='',lastMessage=0
const speedList=[.5,1,2,4,8]
const list=['belt','vat','brain','press','coffee','gate','arm']
function showPanel(title,body,footer='',size='',goBack=''){
 backAction=goBack
 dialog.className=size
 dialog.innerHTML='<header>'+(goBack?square('back','back','返回'):'<i class="grille"></i>')+'<h2 id="panelTitle">'+title+'</h2>'+square('close','close','关闭')+'</header><div class="sheet">'+body+'</div>'+(footer?'<footer>'+footer+'</footer>':'')
 if(!dialog.open)dialog.showModal()
 dialog.querySelector('.sheet').scrollTop=0
 dialog.querySelector('[data-action=close]')?.focus({preventScroll:true})
}
function closePanel(){if(dialog.open)dialog.close();prevTime=performance.now();acc=0}
dialog.addEventListener('cancel',e=>{e.preventDefault();closePanel()})
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()})
const demo=o=>o.id==='showcase'||o.id==='complex'
function draft(){
 if(!game||game.replay||demo(game.o))return false
 const {o,a}=game
 db.drafts[o.id]=draftOf(o,a,view.pins)
 if(o.mode==='custom')db.custom={size:o.size,quota:o.quota,budget:o.budget,seconds:o.seconds,target:o.target,rocks:o.rocks}
 return save()
}
function restoreOrder(mode,config={}){
 let o=makeOrder(mode,dayKey(),config),saved=db.drafts[o.id]
 if(mode==='endless'&&saved)o=makeOrder(mode,saved.date,saved)
 if(saved)return [o,readDraft(o,saved)]
 return [o,starter(o,['daily','endless','tutorial'].includes(mode))]
}
function enter(o,a,isReplay=false){
 const sim=createSim(o,a)
 $('revival').hidden=true
 $('missionAlerts').hidden=!o.goals
 closePanel();$('home').hidden=true;$('factory').hidden=false;$('factory').classList.remove('focusMode')
 game={o,a,sim,tool:'belt',dir:0,phase:isReplay?'replay':'edit',speed:1,pause:false,replay:isReplay,high:settings.quality,undo:[],redo:[],preview:null,gap:!isReplay&&!demo(o)&&!a[gapAt(o)]&&o.mode!=='custom'&&a[gapAt(o)-1]?.k==='coffee',recent:[...list],lastGood:0,notice:false}
 if(o.goals){
  game.gap=false
  const urgent=o.guideTiles.length&&o.no===3?'brain':o.guideTiles.length&&o.no===4?'coffee':o.guideTiles.length&&o.no===5?'gate':o.guideTiles.length&&o.no===6?'arm':'belt'
  game.tool=urgent
  game.recent=[...new Set([urgent,'belt',...o.available.filter(k=>!o.fixed.some(n=>n[1]===k)),...o.available])].slice(0,7)
 }
 view.reset(o)
 view.pins=db.drafts[o.id]?.pins||[]
 if(demo(o))for(let i=0;i<(o.id==='complex'?790:230);i++){step(sim,true);view.advance(sim)}
 acc=0;prevTime=performance.now();lastMessage=0
 $('inspect').hidden=$('tooltip').hidden=true
 renderHud();toolbox();gameTools();drawMapControls()
 if(isReplay)say(4,'正在复现已保存的布局。可暂停后逐帧检查。')
 else if(o.goals)say(chapters[o.chapter][2],o.hint)
 else if(game.gap)say(0,'点击下方黄色「＋」接通产线。')
 else say(o.mode==='sandbox'?3:0,o.id==='complex'?'点「全图」查看九个厂区。':o.mode==='sandbox'&&!demo(o)?'点击设备查看详情，拖动铺带。':o.rule)
 sound.mode='edit';sound.play('start');refreshStats()
 if(!isReplay)draft()
}
function backHome(){
 if(game)draft()
 $('revival').hidden=true
 cancelStroke();pointers.clear();pinch=null;space=false;game=null;closePanel();$('factory').hidden=true;$('home').hidden=false;sound.mode='home';homeButtons()
}
function renderHud(){
 const {o,phase}=game
 html('hud',square('return','back',o.goals?'返回站点':'返回首页')+'<button class="orderBtn" data-action="guide"><small>'+orderTitle(o)+'</small><span>'+o.title+icon('info')+'</span></button>'+
 '<div class="goal">'+product(o.target==='any'?'human':o.target)+'<div><small>'+(products[o.target]?.name||'全部合格品')+'</small><strong id="count"></strong><span id="quota">'+(o.quota?' / '+o.quota:'')+'</span></div><div class="gauge"><i id="fill"></i></div></div>'+
 '<button id="flow" data-action="flow" title="查看产线状态"></button><div class="stat money">'+icon('coin')+'<div><small>剩余预算</small><strong id="budget"></strong></div></div><div class="stat time">'+icon('time')+'<div><small id="timerLabel"></small><strong id="timer"></strong></div></div>'+square('gameMenu','settings','操作菜单'))
}
function refreshStats(){
 if(!game)return
 const {sim,o,a,phase}=game
 const set=(id,val)=>{if($(id)&&$(id).textContent!==String(val))$(id).textContent=val}
 set('count',sim.qty);set('budget',amt(o.budget-(game.cost??=price(a))));set('focusCount',sim.qty+' 件　'+fmt(Math.floor(sim.tick/HZ)))
 const stopped=sim.live.filter(fault)
 const recovering=game.restored>sim.tick
 const flow=$('flow'),state=stopped.length?'blocked':recovering?'recovered':'normal'
 if(flow.className!==state)flow.className=state
 set('flow',stopped.length?'堵塞 '+stopped.length+' 处':recovering?'运输恢复':'运转 '+sim.live.filter(n=>n.status==='active'&&n.k!=='belt').length+' 台')
 const trial=phase==='edit'
 if(o.goals)updateManifest(o,sim)
 set('timerLabel',trial?'试运行':'剩余时间');set('timer',fmt(trial?Math.floor(sim.tick/HZ):Math.max(0,Math.ceil(o.seconds-sim.tick/HZ))))
 $('timer').className=!trial&&o.seconds*HZ-sim.tick<=200?'red':''
 $('fill').style.width=(o.quota?Math.min(100,100*sim.qty/o.quota):100)+'%'
 if($('undoBtn'))$('undoBtn').disabled=game.undo.length===0
 if($('redoBtn'))$('redoBtn').disabled=game.redo.length===0
}
function say(i,str){
 $('message').hidden=!settings.dialogue||!!view.transition
 $('message').title=str+'　·　点击关闭'
 html('message',avatar(i)+'<span class="airText"><b style="color:'+staff[i][3]+'">'+staff[i][0]+'</b>'+esc(str)+'</span>'+icon('close'))
 lastMessage=performance.now()
}
function gameTools(){
 html('boardTools',square('observe','eye','专注观察 · V')+control('layers',layers[view.layer],'plant','ui viewBtn','title="观察图层" aria-label="观察图层"')+square('plus','plus','放大')+square('minus','minus','缩小')+square('homeView','cross','返回主车间 · Home')+square('guide','book','生产手册'))
}
function toolbox(){
 const {tool,recent,o,phase,pause,speed,dir,replay}=game,edit=phase==='edit'
 const b=(a,ic,txt,cl='compact',extra='')=>control(a,'<span>'+txt+'</span>',ic,cl,extra)
 const parts=recent.map((k,i)=>'<button title="'+machines[k].name+' · '+machines[k].cost+'" class="tool '+(k===tool?'selected':'')+'" data-action="tool/'+k+'">'+machine(k)+'<span>'+machines[k].name+'</span><small>'+machines[k].cost+'</small></button>').join('')
 const editing='<div class="catalog">'+parts+control('parts','<span>全部设备</span>','more','tool allParts')+'</div><div class="editTools">'+
 b('tool/hand','hand','查看','compact '+(tool==='hand'?'chosen':''))+b('rotate','rotate','朝'+arrows[dir])+b('tool/trash','trash','拆除','compact '+(tool==='trash'?'chosen red':''))+
 b('undo','undo','撤销','compact','id="undoBtn"')+b('redo','undo','重做','compact redo','id="redoBtn"')+'</div>'
 const runLabel=phase==='done'?replay?'重新回放':'查看报告':edit?o.mode==='sandbox'?'生产报告':'正式生产':replay?'退出回放':'停止生产'
 html('toolbox',(edit?editing:'<div class="running">'+icon(phase==='done'?'order':'plant')+'<div><b>'+(phase==='done'?'本次生产已结束':replay?'生产回放':'正式生产中')+'</b><small>'+(phase==='done'?'可查看本次生产数据':'布局已锁定 · '+o.rule)+'</small></div></div>')+
 '<div class="actions">'+square('pause',pause?'play':'pause',pause?'继续':'暂停')+
 control('speed',speed+'×','','iconBtn speed')+(replay?square('step','step','单步'):'')+
 control('run',runLabel,phase==='done'||edit?'play':'stop','ui start '+(phase==='done'||edit?'primary':'danger'))+'</div>')
 refreshStats()
}
function hideInfo(){view.focus=-1;$('inspect').hidden=true;infoTab=''}
function details(i){
 const n=game.a[i];if(!n)return hideInfo()
 view.focus=i;infoTab='detail'
 const m=machines[n.k],o=game.o,editable=game.phase==='edit'&&n.k!=='out'&&!o.fixed?.some(row=>row[0]===i)
 $('inspect').hidden=false
 html('inspect','<div class="line">'+machine(n.k)+'<div><b>'+m.name+' · '+posName(i,o)+'</b><small>'+(n.k==='turbo'?'相邻 4 格':(game.sim.nodes[i].period/HZ).toFixed(2)+' 秒 / 件')+'　'+(n.k==='out'?'固定':'朝'+arrows[n.d]+'　₵ '+m.cost)+'</small></div>'+square('hide','close','关闭')+'</div><p>'+m.desc+'</p><p class="readout" id="readout"></p>'+
 (n.m?'<div class="modeLine">'+(editable?control('mode','切换 · '+modeName(n.m),'rotate','ui'):'<b>'+modeName(n.m)+'</b>')+(traits[n.m]?'<small>'+traits[n.m][1]+'</small>':'')+'</div>':'')+
 (editable?'<div class="line">'+control('turn','旋转','rotate')+control('duplicate','同款','copy')+control('remove','拆除','trash','ui danger')+'</div>':''))
 readout()
}
function readout(){
 if(!game||!$('readout')||$('inspect').hidden)return
 const n=game.sim.nodes[view.focus];if(!n)return
 const status={idle:'缺料',jam:'下游堵塞',wait:'等待',active:'运转',break:'轮休'}[n.status]
 const text=status+' · 通过 '+n.count+' 件 · 堵塞 '+(n.blocked/HZ).toFixed(1)+' 秒'+(n.p?' · '+products[n.p.id].name:'')+(n.k==='press'&&n.q.length===1?' · 缺'+(n.q[0].id==='brain'?'身体':'大脑'):'')
 if($('readout').textContent!==text)$('readout').textContent=text
}
function startRun(){
 const g=game
 if(!g||g.replay)return
 g.blocked=g.restored=0;g.phase='run';g.sim=createSim(g.o,g.a);g.pause=false;g.report=null;view.particles=[];g.lastGood=0;view.path=[];hideInfo()
 acc=0;prevTime=performance.now();closePanel();toolbox();sound.play('start')
 say(g.o.goals?chapters[g.o.chapter][2]:0,g.o.goals?g.o.rule+'。已清空试运行库存，开始收货。':'正式生产已开始。试运行库存已清空，布局已锁定。')
}
function stopRun(){
 const g=game
 if(!g)return
 closePanel();g.blocked=g.restored=0;g.phase='edit';g.pause=false;g.sim=createSim(g.o,g.a);g.lastGood=0;g.notice=false;view.particles=[];hideInfo();toolbox()
 say(2,'已返回试运行。修改设备后可以重新生产。')
}
function tickGame(){
 const g=game,s=g.sim
 step(s,g.phase==='edit')
 view.advance(s)
 const stopped=s.live.filter(fault)
 if(stopped.length&&!g.blocked){
   const n=stopped[0]
   say(2,posName(n.i,g.o)+' '+machines[n.k].name+' 堵塞，检查出料方向和下游传送带。')
 }
 if(g.blocked&&!stopped.length){
   g.restored=s.tick+HZ*3
   say(2,'堵塞解除，积压的物料正在送往下游。')
 }
 g.blocked=stopped.length
 for(const e of s.events){
   if(e.k==='ship'){
     view.emit(e.i,e.k,e.id,e.good);sound.play(e.good?'ship':'error')
     if(g.o.goals){
      if(!e.good&&performance.now()-lastMessage>3000)say(4,cellName(e.i,g.o)+' 退回了'+products[e.id].name+'，核对品种、履历和最终质检。')
     }else if(!g.replay&&!demo(g.o)&&s.seen[e.id]&&!db.seen[e.id]){
      db.seen[e.id]=1;save();say(3,'新档案「'+products[e.id].name+'」已收录。'+products[e.id].text)
     }else if(!e.good&&performance.now()-lastMessage>2800)say(4,'本批有 '+s.waste+' 件退回。请核对品种和质检章。')
   }
   if(e.k==='press'||e.k==='coffee'){view.emit(e.i,e.k);sound.play(e.k==='press'?'press':'steam')}
   if(e.k==='chat')view.emit(e.i,e.k)
   if(e.k==='vat')sound.play('bubble')
 }
 if(s.done)settle()
}
function frame(t){
 requestAnimationFrame(frame)
 if(!game||document.hidden){prevTime=t;return}
 const dt=Math.max(0,Math.min(220,t-prevTime));prevTime=t
 if(!dialog.open)panFrame(dt,t)
 if(t-lastMessage>3600)$('message').hidden=true
 const g=game
 if(!g.pause&&!dialog.open&&g.phase!=='done'){
  acc+=dt*g.speed*HZ/1000
  while(acc>=1&&!g.sim.done){acc--;tickGame()}
  sound.mode=g.phase==='run'?(g.o.seconds*HZ-g.sim.tick<=200?'last':'run'):'edit'
 }else sound.mode='home'
 if(t-frameTime>=(g.high?12:30)){
  frameTime=t;view.draw(t,g.pause||dialog.open?g.still??acc:acc)
  refreshStats();if(g.sim.tick%4===0)readout()
 }
}
requestAnimationFrame(frame)
document.addEventListener('visibilitychange',()=>{
 prevTime=performance.now();acc=0
 if(document.hidden){sound.ctx?.suspend();if(game){game.pause=true;toolbox();draft()}}
 else if(sound.ctx)sound.ctx.resume().catch(()=>{})
})
function commit(a,record=true){
 const g=game
 if(!g||g.phase!=='edit')return false
 const err=validate(g.o,a);if(err){toast(err,true);return false}
 if(g.a.every((v,i)=>v===a[i]||(v&&a[i]&&v.k===a[i].k&&v.d===a[i].d&&v.m===a[i].m)))return false
 if(record){g.undo.push(g.a);if(g.undo.length>80)g.undo.shift();g.redo=[]}
 const priceBefore=price(g.a)
 for(let i=0;i<a.length;i++)if(g.a[i]?.k!==a[i]?.k){
  view.built[i]=performance.now();view.emit(i,a[i]?'place':'delete')
 }
 g.a=a;g.cost=price(a);g.sim=createSim(g.o,a,g.o.goals?null:g.sim);g.notice=false
 if(g.o.goals&&g.o.guideTiles.length&&g.o.guideTiles.every(i=>a[i]))say(chapters[g.o.chapter][2],'工位已接入。检查箭头和试运行出货，再点「正式生产」。')
 sound.play(priceBefore>price(a)?'delete':'place')
 if(g.gap&&a[gapAt(g.o)]?.k==='belt'&&a[gapAt(g.o)]?.d===0){
  g.gap=false;say(2,'线路接通！等人走过质检门，再点「正式生产」交付。');sound.play('start')
 }else if(g.o.budget-price(a)<40)say(1,'只剩 '+(g.o.budget-price(a))+' 预算。拆除旧设备可按原价退回。')
 hideInfo();refreshStats();draft();return true
}
function setTool(k){
 const g=game;if(!g||!k||g.phase!=='edit'||g.o.ban.includes(k))return
 if(machines[k]&&!g.recent.includes(k)){g.recent.splice(1,0,k);g.recent.length=Math.min(g.recent.length,7)}
 g.tool=k;view.path=[];view.error='';view.hover=-1;hideInfo();closePanel();toolbox()
}
function turn(i){
 const old=game.a[i];if(!old||old.k==='out')return
 const a=game.a.slice();a[i]={...old,d:(old.d+1)%4};commit(a)
}
function undo(redo=false){
 const g=game,src=redo?g.redo:g.undo,dest=redo?g.undo:g.redo
 if(g.phase!=='edit'||!src.length)return
 dest.push(g.a);commit(src.pop(),false)
}
function blueprint(path){
 const g=game,a=g.a.slice()
 for(let i=0;i<path.length;i++){
   const ix=path[i],old=a[ix]
   if(old?.k==='out'||g.o.rocks.includes(ix)||g.o.fixed?.some(n=>n[0]===ix))continue
   if(g.tool==='trash'){a[ix]=null;continue}
   if(!machines[g.tool]||old&&old.k!=='belt')continue
   const k=g.tool,ms=machines[k],dirTo=(u,v)=>[0,1,2,3].find(d=>next(u,d,g.o)===v)
   const d=k==='belt'?(dirTo(ix,path[i+1])??(i?dirTo(path[i-1],ix):g.dir)):g.dir
   a[ix]={k,d,...(ms.modes?{m:ms.modes[0]}:{})}
 }
 return a
}
function extend(path,i){
 if(i<0||i===path.at(-1))return
 if(path.includes(i)){path.splice(path.indexOf(i)+1);return}
 let p=path.at(-1),w=game.o.w
 if(p===undefined){path.push(i);return}
 for(let j=0;j<game.o.w+game.o.h&&p!==i;j++){
  const dx=i%w-p%w,dy=Math.floor(i/w)-Math.floor(p/w)
  p+=Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):Math.sign(dy)*w
  if(path.includes(p))path.splice(path.indexOf(p)+1);else path.push(p)
 }
}
const pointers=new Map(),board=$('world')
let drag=null,pinch=null,longTap,space=false
function cursor(e){const r=board.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function gesture(){
 const [a,b]=[...pointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,len:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
}
function cancelStroke(){drag=null;view.path=[];view.error='';view.hover=-1;$('tooltip').hidden=true;clearTimeout(longTap);if(game)game.preview=null}
board.oncontextmenu=e=>e.preventDefault()
board.onpointerdown=e=>{
 if(!game||dialog.open||view.transition)return
 const p=cursor(e),i=view.pick(p.x,p.y);pointers.set(e.pointerId,p);board.setPointerCapture(e.pointerId)
 if(pointers.size>1){cancelStroke();pinch=gesture();return}
 if(e.button===2){if(view.mode!=='global'&&!game.focusMode&&game.phase==='edit'&&i>=0&&game.a[i]?.k!=='out'){const a=game.a.slice();a[i]=null;commit(a)}return}
 hideInfo();const pan=e.button===1||space||i<0||game.focusMode
 if(space)spaceDragged=true
 drag={i,p,last:p,pan,moved:false,touch:e.pointerType==='touch'}
 if(!pan&&view.mode!=='global'&&game.phase==='edit'&&game.tool!=='hand'){view.path=[i];game.preview=blueprint(view.path)}
 if(!pan&&view.mode!=='global'&&e.pointerType==='touch')longTap=setTimeout(()=>{if(drag&&!drag.moved&&game.a[i]){details(i);view.center(i);cancelStroke()}},500)
}
board.onpointermove=e=>{
 if(!game)return
 const p=cursor(e),i=view.pick(p.x,p.y);if(pointers.has(e.pointerId))pointers.set(e.pointerId,p)
 if(pinch&&pointers.size>1){
   const cur=gesture();view.zoom(cur.len/pinch.len,cur.x,cur.y);view.pan(cur.x-pinch.x,cur.y-pinch.y);pinch=cur;return
 }
 if(!drag){if(e.pointerType!=='touch'){view.hover=i;view.error=''}return}
 const d=drag,dist=Math.hypot(p.x-d.p.x,p.y-d.p.y)
 if(dist>6){d.moved=true;clearTimeout(longTap)}
 if(d.pan||((game.tool==='hand'||game.phase!=='edit')&&d.moved)){
   view.pan(p.x-d.last.x,p.y-d.last.y);d.pan=true
 }else if(i>=0&&game.phase==='edit'&&view.mode!=='global'){
   if(['belt','trash'].includes(game.tool))extend(view.path,i);else view.path=[i]
   const a=game.preview=blueprint(view.path),delta=price(a)-price(game.a);view.error=validate(game.o,a)
   if(d.moved){const t=$('tooltip');t.hidden=false;t.textContent=view.error||(delta<0?'回收 '+(-delta):'花费 '+delta)+' · 余额 '+amt(game.o.budget-price(a));t.style.left=Math.max(70,Math.min(view.w-78,p.x))+'px';t.style.top=Math.max(38,p.y-48)+'px'}
 }
 d.last=p
}
board.onpointerup=e=>{
 pointers.delete(e.pointerId)
 if(pinch){if(!pointers.size)pinch=null;return}
 const d=drag
 if(d&&!d.pan&&d.i>=0){
  const v=game.a[d.i],g=game
  if(view.mode==='global'&&!d.moved&&usable(g.o,d.i)){view.mode='build';view.look(d.i%g.o.w+.5,Math.floor(d.i/g.o.w)+.5,1,true)}
  else if(g.o.owned&&!usable(g.o,d.i)&&!d.moved&&g.phase==='edit')zonePanel(zoneAt(g.o,d.i))
  else if(view.mode==='global'){cancelStroke();return}
  else if(g.phase!=='edit'||g.tool==='hand'||v&&g.tool!=='trash'&&view.path.length<=1){if(v)details(d.i)}
  else if(g.o.rocks.includes(d.i))toast('固定管道不可建造',true)
  else if(view.path.length)commit(blueprint(view.path))
 }
 cancelStroke()
}
board.onpointercancel=e=>{pointers.delete(e.pointerId);cancelStroke();if(!pointers.size)pinch=null}
board.onpointerleave=()=>{if(!drag)view.hover=-1}
board.onwheel=e=>{e.preventDefault();const p=cursor(e);view.zoom(e.deltaY<0?1.12:1/1.12,p.x,p.y)}

import {checkConfig} from './platform.js'
function options(){
 const sliders=[['music','音乐'],['effects','音效'],['ambient','环境音']].map(([k,label])=>'<label class="setting"><span>'+label+'</span><input type="range" min="0" max="100" data-sound="'+k+'" value="'+settings[k]+'"><output>'+settings[k]+'</output></label>').join('')
 showPanel('系统设置',sliders+'<div class="switches">'+[['muted','静音'],['dialogue','管理员提示'],['quality','精细光效']].map(([k,l])=>'<label class="setting"><span>'+l+'</span><input type="checkbox" data-opt="'+k+'" '+(settings[k]?'checked':'')+'></label>').join('')+'</div><p class="note">画面卡顿时可关闭精细光效。存档保存在此浏览器，清除站点数据会删除进度。</p>',control('close','完成','go','ui primary'),'small',game?'gameMenu':'')
}
dialog.addEventListener('input',e=>{
 const t=e.target
 if(t.dataset.sound){settings[t.dataset.sound]=+t.value;t.nextElementSibling.textContent=t.value}
 if(t.dataset.opt){settings[t.dataset.opt]=t.checked;if(game){game.high=settings.quality;view.resize();if(!settings.dialogue)$('message').hidden=true}}
 if(t.dataset.sound||t.dataset.opt){sound.adjust();save();homeButtons()}
})
function selectResearch(){
 const entries=[['showcase','plant','全厂联动','五条示范产线，含全部设备。可拆改，不覆盖沙盒。'],['complex','plant','大型基地','从主车间出发，沿物流干线探索仓储、研发和回收区。'],['tutorial','book','新手教学','接通第一条双线车间，完成 12 件交付。'],['sandbox','flask','研究沙盒','无限预算，自由验证配方与人格。'],['limit','time','极限效率','以成本、面积或用时为目标。'],['custom','plant','玩家挑战','编辑地图和订单，或输入挑战码。']]
 showPanel('生产研究',entries.map(([a,i,t,s])=>'<button class="entry" data-action="'+a+'">'+icon(i)+'<span>'+t+'<small>'+s+'</small></span>'+icon('go')+'</button>').join(''),'', 'small')
}
function modePicker(){
 const n=game.a[view.focus];if(!n?.m)return
 showPanel(machines[n.k].name+' · 配置',machines[n.k].modes.map(m=>'<button data-action="setmode/'+m+'" class="entry '+(n.m===m?'marked':'')+'"><span>'+modeName(m)+'<small>'+(traits[m]?.[1]||archive.filter(p=>p.recipe.includes(modeName(m))).map(p=>p.name).join('、')||'实验加工')+'</small></span>'+icon('go')+'</button>').join(''),'','small')
}
function showParts(){
 const o=game.o
 showPanel('设备仓库','<p class="note">选择设备后点格子放置。点已建造的设备可旋转或调整配方。</p><div class="parts">'+Object.values(machines).filter(m=>m.k!=='out').map(m=>'<button class="piece" data-action="tool/'+m.k+'" '+(o.ban.includes(m.k)?'disabled':'')+'>'+machine(m.k)+'<span><b>'+m.name+' <em>'+ (o.ban.includes(m.k)?'禁用':'₵ '+m.cost)+'</em></b><small>'+m.desc+'</small></span></button>').join('')+'</div>','','wide')
}
function showGuide(){
 const {o}=game
 if(o.goals)return showPanel('任务简报 · '+o.title,missionGuide(o,game.sim),control('archive','产品配方','book')+control('close','返回车间','go','ui primary'),'missionPanel')
 showPanel('主管手册','<div class="memo"><small>'+orderTitle(o)+'　/　'+o.date+'</small><h3>'+o.title+'</h3><p>'+o.rule+'</p><p>'+(o.quota?'在 '+o.seconds+' 秒内交付 '+o.quota+' 名'+products[o.target].name+'。预算 '+amt(o.budget)+'。':'所有产品均可出货。')+'</p></div>'+
 '<h3>第一条生产线</h3><div class="recipeLine">'+['vat','brain','press','coffee','gate','out'].map(k=>'<span>'+machine(k)+machines[k].name+'</span>').join('')+'</div><p>培养舱和大脑舱从不同方向送入组装机。普通人类经过咖啡机变成上班族，再经质检门和出货口交付。</p>'+
 (o.target!=='any'?'<p class="gold">本单配方　'+products[o.target].recipe+'</p>':'')+
 '<h3>建造与交付</h3><p>点选或拖动铺带，转弯处会自动调整。点已有设备查看状态、旋转或改模块。箭头指向出料方向，可从其余各面进料。双指或滚轮缩放，拖动空白边缘平移。</p><p>试运行随时可改。正式生产会锁定布局、清空库存并重新计时。暂停和调速不影响模拟结果。堵塞时点右侧「实景」切换视图。</p>'+
 '<p class="note">快捷键　空格暂停 · R 旋转 · 1–7 选设备 · WASD 平移 · F 聚焦 · Home 复位 · B 建造 · C 近景 · G 区域 · 0 全图 · Shift+8/9 保存镜头，8/9 调用 · V 专注 · X 拆除 · Ctrl Z / Y 撤销和重做 · 空格拖动平移 · Esc 返回</p>',
 control('archive','产品配方','book')+control('close','回到工厂','go','ui primary'))
}
function showMenu(){
 const edit=game.phase==='edit'
 const items=[['guide','book',game.o.goals?'任务简报':'主管手册'],['settings','settings','系统设置'],['archive','flask','产品档案'],['stats','order','生产报告'],...(edit?[['save','save','保存布局'],['reset','rotate','复位布局'],['clear','trash','清空车间']]:[]),['return','back',game.o.goals?'返回站点':'返回首页']]
 showPanel('控制台','<div class="toolMenu">'+items.map(([a,i,t])=>control(a,t,i)).join('')+'</div><p class="note">修改布局时自动保存。回放、玩家挑战和正式生产中的库存不写入草稿。</p>','','small')
}
let arcTab='products'
const badges=[
 ['first','第一张工牌','首次交付合格产品'],['pass','文明重启','完成任意正式订单'],['rare','研发事故','收录一项异常产品'],['lean','降本有方','成本不高于 800 完成订单'],['three','优秀主管','无限经营通过第 3 天'],['all','档案管理员','收录所有产品']
]
function unlock(key){if(!db.badges.includes(key))db.badges.push(key)}
function archivePanel(tab=arcTab){
 arcTab=tab
 const tabs=[['products','产品 '+archive.filter(p=>db.seen[p.id]).length+'/'+archive.length],['staff','管理员'],['badges','成就']]
 const bar='<div class="tabs">'+tabs.map(([a,l])=>control('tab/'+a,l,'','ui '+(a===tab?'selected':''))).join('')+'</div>'
 let body=''
 if(tab==='products')body='<div class="archiveGrid">'+archive.map(p=>'<button class="file '+(db.seen[p.id]?'found':'')+'" data-action="file/'+p.id+'">'+product(p.id)+'<b class="'+(p.rare?'gold':'')+'">'+p.name+'</b><small>'+(db.seen[p.id]?'已收录':'查看配方')+'</small></button>').join('')+'</div>'
 if(tab==='staff')body='<div class="staffList">'+staff.map(([n,r,t,color],i)=>'<button class="entry" data-action="member/'+i+'">'+avatar(i)+'<span style="color:'+color+'">'+n+' · '+r+'<small>'+t+'</small></span>'+icon('go')+'</button>').join('')+'</div>'
 if(tab==='badges')body=badges.map(([id,name,d])=>'<div class="badge '+(db.badges.includes(id)?'lit':'')+'">'+icon('trophy')+'<span>'+name+'<small>'+d+'</small></span>'+ (db.badges.includes(id)?'达成':'未达成')+'</div>').join('')
 showPanel('公司档案',bar+body,'','wide')
}
function productFile(id){
 const p=products[id]
 showPanel('产品档案 · '+pad(archive.indexOf(p)+1),'<div class="dossier">'+product(id)+'<h3>'+p.name+'</h3><div class="'+(p.rare?'gold':'mint')+'">'+(p.rare?'异常产品':'标准产品')+'　₵ '+p.value+'</div></div><div class="memo"><small>加工顺序</small><h3>'+p.recipe+'</h3><p>'+p.text+'</p></div><p class="note">画笔、猫耳、加班等模块在「实验台」切换。每次再加工后都要重新质检。</p>',
 game?control('close','返回车间','go','ui primary'):control('sandbox','进入研究沙盒','flask','ui primary'),'small','tab/products')
}
function member(i){
 const [n,r,t,color]=staff[i]
 showPanel('管理员档案','<div class="profile"><div class="standing"><img src="./assets/staff'+i+'.webp" alt="'+n+'立绘"></div><div>'+avatar(i)+'<h3 style="color:'+color+'">'+n+'</h3><b>'+r+'</b><p>'+t+'</p></div></div>',control('member/'+((i+4)%5),'上一位','back')+control('member/'+((i+1)%5),'下一位','go'),'','tab/staff')
}
function showLayers(){
 const desc=['正常显示设备和人物','标出所有出料箭头','加工帧占在场时长比例','区分缺料、等待、运转与堵塞','加速器的四邻覆盖区域','人格与相邻影响范围']
 showPanel('观察视图',layers.map((t,i)=>'<button class="entry '+(view.layer===i?'marked':'')+'" data-action="layer/'+i+'"><span>'+t+'<small>'+desc[i]+'</small></span>'+icon('go')+'</button>').join(''),'','small')
}
function confirmPanel(text,action,yes){
 showPanel('操作确认','<p>'+text+'</p>',control('close','取消')+control(action,yes,'go','ui primary'),'small')
}
function showChallenge(){
 const options=archive.map(p=>'<option value="'+p.id+'" '+(p.id==='office'?'selected':'')+'>'+p.name+'</option>').join('')
 showPanel('玩家挑战','<label class="sizeLabel">车间尺寸 <select id="customSize">'+sizeOptions('12x9')+'</select></label><div class="formgrid"><label>目标产品<select id="ct">'+options+'</select></label><label>目标数量<input type="number" min="1" max="160" value="20" id="cq"></label><label>时限（15–180 秒）<input id="cs" type="number" min="15" max="180" value="60"></label><label>预算（100–5000）<input id="cb" type="number" min="100" max="5000" value="1250"></label></div><p>点击地图布置固定管道，最多 24 格。金色为固定出口。</p><div class="scrollMap"><div class="mapedit"></div></div><div class="code"><input id="challengeCode" placeholder="粘贴挑战码" aria-label="挑战码">'+control('import','验证并导入')+'</div>',(db.custom?control('resumeCustom','上次布局','save'):'')+control('customGo','开始设计','go','ui primary'),'','research')
 $('customSize').onchange=customGrid;customGrid()
}
function customGrid(){
 const o=makeOrder('custom',undefined,{size:$('customSize').value}),el=dialog.querySelector('.mapedit')
 el.style.gridTemplateColumns='repeat('+o.w+', minmax(24px, 1fr))'
 el.innerHTML=Array.from({length:o.w*o.h},(_,i)=>'<button aria-label="'+cellName(i,o)+'" data-action="rock/'+i+'" '+(o.exits.includes(i)?'disabled':'')+'></button>').join('')
}
function exportChallenge(){
 const code=encodeCode(game.o,game.a)
 showPanel('委托验证通过','<p>挑战码包含订单、地图和参考解。接收端会复算参考解，开始挑战时隐藏解法。</p><textarea readonly id="codeText" aria-label="分享码">'+code+'</textarea>',control('copyCode','复制挑战码','copy','ui primary'),'small')
}
function customGo(){
 try{
  const config={size:$('customSize').value,target:$('ct').value,quota:+$('cq').value,seconds:+$('cs').value,budget:+$('cb').value,rocks:[...dialog.querySelectorAll('.mapedit .on')].map(b=>+b.dataset.action.split('/')[1])}
  checkConfig(config)
  const o=makeOrder('custom',dayKey(),config)
  let a=starter(o)
  if(validate(o,a))a=emptyLayout(o)
  enter(o,a)
 }catch(e){toast(e.message,true)}
}
const emptyLayout=o=>Array.from({length:o.w*o.h},(_,i)=>o.exits.includes(i)?{k:'out',d:0}:null)
function settle(){
 const g=game,r=report(g.sim),o=g.o
 g.phase='done';g.pause=true;g.report=r
 if(o.goals){
  if(!g.replay){
   const record=recordMission(revival,o,g.a,r)
   g.best=record.best;g.earned=record.earned
   if(r.pass&&client.available){
    db.pending.push(record.ticket);db.pending=db.pending.slice(-24);flush(db,save)
   }
   draft();save()
  }
  toolbox();sound.play(r.pass?'win':'error');return missionResult(g,r)
 }
 if(!g.replay){
  if(r.qty)unlock('first')
  if(Object.keys(r.seen).some(id=>products[id]?.rare))unlock('rare')
  for(const id in r.seen)db.seen[id]=1
  if(r.pass)unlock('pass')
  if(r.pass&&r.cost<=800)unlock('lean')
  if(r.pass&&o.mode==='endless'&&o.day>=3)unlock('three')
  if(archive.every(p=>db.seen[p.id]))unlock('all')
  g.o=payout(o,r);g.sim.o=g.o;g.profit=(g.o.cash||0)-(o.cash||0);draft()
  const ticket={version:VERSION,mode:o.mode,metric:o.metric,date:o.date,entries:pack(g.a)}
  const record={...r,key:o.id,day:o.day,metric:o.metric,date:o.date,at:Date.now(),entries:pack(g.a),lifetime:g.o.lifetime,o}
  const eligible=o.mode==='daily'||o.mode==='limit'&&r.pass||o.mode==='endless'&&r.pass||o.mode==='custom'&&r.pass
  if(eligible&&r.qty>0){
   const before=db.records.filter(x=>x.key===o.id).sort((a,b)=>compare(a,b,o.metric))[0]
   g.best=!before||compare(record,before,o.metric)<0
   db.records.unshift(record);const current=db.records.filter(x=>x.o?.version===VERSION);if(current.length>65)db.records.splice(db.records.indexOf(current.at(-1)),1)
   if(['daily','limit'].includes(o.mode)&&client.available){db.pending.push(ticket);db.pending=db.pending.slice(-12);flush(db,save)}
  }
  save()
 }
 toolbox();sound.play(r.pass?'win':'error');reportPanel()
}
function reportPanel(live=false){
 const g=game,{o}=g,r=live?report(g.sim):g.report
 if(!r)return
 if(o.goals)return missionResult(g,r,live)
 const stats=[['合格目标',r.qty+' / '+(o.quota||'∞')],['总出货',r.total],['命中率',r.total?Math.round(100*r.qty/r.total)+'%':'—'],['每秒产量',r.tick?(r.qty*HZ/r.tick).toFixed(2):'—'],['建造成本',r.cost],['占地',r.area+' 格'],['利用率',r.util+'%'],['退回',r.waste+' 件'],['总产值','₵ '+r.earned]]
 const pts=r.series.slice();if(pts.at(-1)!==r.qty)pts.push(r.qty)
 const line=pts.map((q,i)=>((i*460)/Math.max(1,pts.length-1)).toFixed(1)+','+(58-q*54/Math.max(1,r.qty)).toFixed(1)).join(' ')
 const notes=r.slow?posName(r.slow.i,o)+' '+machines[r.slow.k].name+' 累计堵塞 '+(r.slow.t/HZ).toFixed(1)+' 秒。请检查下游方向和处理速度。':r.idle?posName(r.idle.i,o)+' '+machines[r.idle.k].name+' 累计缺料 '+(r.idle.t/HZ).toFixed(1)+' 秒。':'采样时间不足，暂无瓶颈结论。'
 const header=live?'试运行报告':g.replay?'回放结束':r.pass?'交付合格':'未达指标'
 const body='<div class="reportHead '+(r.pass||live?'ok':'')+'">'+product(o.target==='any'?'human':o.target)+'<div><small>'+o.title+'　/　'+(r.tick/HZ).toFixed(1)+' 秒</small><h3>'+header+'</h3></div>'+(!live&&g.best?'<span>个人纪录</span>':'')+'</div>'+
 '<div class="metrics">'+stats.map(([t,v])=>'<div><small>'+t+'</small><b>'+v+'</b></div>').join('')+'</div>'+
 '<div class="chart"><small>累计产量</small><svg viewBox="0 0 460 62" preserveAspectRatio="none"><polyline points="'+line+'" fill="none" stroke="#72e9b7" stroke-width="3" /></svg></div>'+
 (g.profit&&!live?'<p class="mint">今日利润 ＋'+g.profit+'　可用扩建资金 ₵ '+g.o.cash+'</p>':'')+'<p>'+notes+'</p>'+(r.waste?'<p class="gold">退回件包含未质检、误加工和与订单不符的产品。</p>':'')+
 (!live&&!r.pass?'<p class="red">距离交付还差 '+(o.quota-r.qty)+' 件。</p>':'')+
 (r.seen&&Object.keys(r.seen).length?'<div class="receipts">'+Object.entries(r.seen).map(([id,num])=>'<span>'+product(id)+products[id].name+' × '+num+'</span>').join('')+'</div>':'')
 let foot=live?control('close','继续试验','play','ui primary'):g.replay?control('restartReplay','重新回放','rotate')+control('sandboxCopy','导入沙盒','flask','ui primary'):
 control('editAgain','优化布局','rotate')+(o.mode==='endless'&&r.pass?control('perks','选择强化','go','ui primary'):o.mode==='custom'&&r.pass?control('share','分享挑战','copy','ui primary'):control('retry','再次生产','play','ui primary'))
 showPanel(live?'生产统计':'生产结算',body,foot)
}
function perkPanel(){
 const {day,perks:used}=game.o
 const ids=Object.keys(perks).filter(k=>!used.includes(k)||['grant','rest'].includes(k))
 const choices=[0,1,2].map(i=>ids[(day*3+i)%ids.length]).filter((v,i,a)=>a.indexOf(v)===i)
 showPanel('第 '+day+' 天完成 · 选择强化',choices.map(k=>'<button class="entry" data-action="perk/'+k+'">'+icon('plus')+'<span>'+perks[k][0]+'<small>'+perks[k][1]+'</small></span>'+icon('go')+'</button>').join('')+'<p class="note">下一天沿用当前布局，目标增加 6 件。已选强化会永久保留在本轮经营中。</p>','','small')
}
let rankMode='today',rankList=[]
async function rankings(tab='today'){
 rankMode=tab;const tabs=[['today','今日'],['history','历史'],['endless','无限'],['cost','成本'],['area','占地'],['time','用时']]
 const key=tab==='today'?makeOrder('daily').id:tab==='endless'?makeOrder('endless').id:tab==='history'?'':makeOrder('limit',dayKey(),{metric:tab}).id
 const metric=['time','cost','area'].includes(tab)?tab:'qty'
 const header='<div class="tabs rankTabs">'+tabs.map(([v,n])=>control('rank/'+v,n,'','ui '+(tab===v?'selected':''))).join('')+'</div>'
 const local=db.records.filter(r=>!key||r.key===key)
 const draw=(list,verified=false)=>{
  rankList=list
  const info=verified?'本地服务 · 已复算':'本机记录 · 离线'
  const rows=list.map((r,i)=>'<button class="ranking" data-action="watch/'+i+'"><b>'+(tab==='history'?pad(i+1):'#'+(1+list.findIndex(x=>compare(x,r,metric)===0)))+'</b><span>'+esc(r.o?.mode==='endless'?'第 '+r.day+' 天':r.o?.title||r.date)+'<small>'+esc(r.date)+'　₵ '+r.cost+' · '+r.area+' 格 · '+(r.last/HZ).toFixed(1)+' 秒</small></span><strong>'+r.qty+' 件</strong>'+icon('play')+'</button>').join('')
  showPanel('生产排行榜',header+'<p class="note"><i class="led"></i>'+info+'　'+(tab==='history'?'按结算时间排序':metric==='qty'?'同分依次比较成本、占地和时间。':'固定交付 15 件。')+'</p>'+(rows||'<div class="empty">'+icon('trophy')+'<h3>暂无生产记录</h3><p>完成正式生产后，这里会保留成绩和布局回放。</p></div>'),control('daily','进入每日订单','order','ui primary'),'')
 }
 draw(tab==='history'?local:local.sort((a,b)=>compare(a,b,metric)))
 if(key&&tab!=='endless'){
   const remote=await getRankings(key)
   if(remote?.length&&dialog.open&&rankMode===tab&&dialog.querySelector('.ranking,.empty'))draw(remote,true)
 }
}


const fault=n=>n.jam>=HZ*.75||n.k==='portal'&&n.pair==null
const sizeOptions=sz=>sizes.map(s=>'<option value="'+s+'" '+(s===sz?'selected':'')+'>'+s.replace('x',' × ')+'</option>').join('')
function chooseSize(){
 showPanel('研究沙盒','<p>各尺寸独立保存。预算和生产时间不限。</p><label class="sizeLabel">地图尺寸<select id="sandboxSize">'+sizeOptions(db.lastSize||'40x30')+'</select></label>',
 control('openSandbox','进入沙盒','play','ui primary'),'small','research')
}
function chooseMetric(){
 showPanel('极限效率',['cost','area','time'].map((k,i)=>control('limitGo/'+k,['最低建造成本','最少占地','最短生产时间'][i],'trophy','entry')).join('')+'<p>交付第 15 件合格产品即结算，各项独立排名。</p>','','small','research')
}
function drawMapControls(){
 const o=game.o
 const message=$('message');$('stage').append(message)
 $('stage').querySelectorAll('.radar,.viewStatus,.focusBar,.skip,.cameraDock').forEach(el=>el.remove())
 const small=window.innerHeight<=540||window.innerWidth<800||o.w<=12||o.mode==='sandbox'&&!demo(o)
 $('stage').insertAdjacentHTML('beforeend','<div class="viewStatus">'+(o.owned?control('zones','扩建　₵ '+o.cash,'plus','ui expandBtn'):'')+
 '<span id="locationTag"></span></div><div class="radar '+(small?'collapsed':'')+'"><div class="radarHead">'+
 control('minimap',o.w+' × '+o.h,'pin','mapTitle')+square('bigMap','plus','放大或缩小地图','mapExtra')+square('locate','cross','定位堵塞或故障','mapExtra')+
 '</div><canvas id="mini" width="384" height="'+Math.round(384*o.h/o.w)+'" aria-label="工厂小地图"></canvas></div>'+
 '<div class="focusBar"><span id="focusCount"></span>'+square('pause','pause','暂停或继续')+control('observe','退出专注','eye')+'</div>'+control('skip','跳过通电','step','ui skip'))
 document.querySelector('.skip').hidden=true
 const views=[['build','建造','B'],['close','近景','C'],['region','区域','G'],['global','全图','0']]
 $('stage').insertAdjacentHTML('beforeend','<div class="cameraDock"><div class="cameraBar" role="group" aria-label="摄像机视角">'+views.map(([id,name,hotkey])=>control(id==='global'?'fit':'preset/'+id,name,id==='global'?'fit':'','cameraStep','data-view="'+id+'" title="'+name+' · '+hotkey+'"')).join('')+'<span id="zoomLevel"></span></div></div>')
 document.querySelector('.cameraDock').append(message)
 const el=$('mini')
 const navigate=e=>{
  const r=el.getBoundingClientRect()
  if(view.mode==='global'){view.mode='build';view.z=1}
  view.look((e.clientX-r.left)/r.width*o.w,(e.clientY-r.top)/r.height*o.h)
 }
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);navigate(e)}
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))navigate(e)}
 view.lastMap=-1000
}
function toggleFocus(){
 const g=game;g.focusMode=!g.focusMode
 cancelStroke();hideInfo();$('factory').classList.toggle('focusMode',g.focusMode)
 view.resize();refreshStats();syncPause()
}
function syncPause(){
 const b=document.querySelector('.focusBar [data-action=pause]')
 if(b)b.innerHTML=icon(game.pause?'play':'pause')
}
function panFrame(dt,t){
 view.move(dt)
 const [ox,oy,scale]=view.origin()
 if(view.measureX!==ox||view.measureY!==oy||view.measureK!==scale||view.measureMode!==view.mode||view.measureW!==view.w||view.measureH!==view.h){
  view.measureX=ox;view.measureY=oy;view.measureK=scale;view.measureMode=view.mode;view.measureW=view.w;view.measureH=view.h
  board.dataset.camera=JSON.stringify({...view.metrics(),origin:[ox,oy],center:view.position().slice(0,2)})
 }
 const zoom=$('zoomLevel')
 if(zoom){
  const pct=Math.round(view.z*100)+'%'
  if(zoom.textContent!==pct)zoom.textContent=pct
  if(zoom.dataset.mode!==view.mode){
   zoom.dataset.mode=view.mode
   document.querySelectorAll('.cameraStep').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view.mode)))
   $('factory').classList.toggle('globalView',view.mode==='global')
  }
 }
 if(drag?.moved&&!drag.pan&&game.phase==='edit'&&['belt','trash'].includes(game.tool)){
  const {x,y}=drag.last,edge=drag.touch?30:18
  const scroll=(v,max)=>v<edge?1:v>max-edge?-1:0
  const a=scroll(x,view.w),b=scroll(y,view.h)
  if(a||b){
   view.pan(a*dt*.38,b*dt*.38);extend(view.path,view.pick(x,y));game.preview=blueprint(view.path)
   view.error=validate(game.o,game.preview)
  }
 }
 if(view.transition&&t-view.transition.start>2300)finishExpansion()
 const el=$('locationTag')
 if(el&&game.o.owned){
  const i=view.pick(view.cx,view.cy)
  const text=i<0?'':district(game.o,zoneAt(game.o,i)).title+'　'+cellName(i,game.o)
  if(el.textContent!==text)el.textContent=text
 }
}
function zonesPanel(){
 const o=game.o,zones=available(o)
 showPanel('区域管理','<div class="memo"><b>已通电 '+o.owned.length+' / 64 区　·　'+o.owned.length*48+' 格</b><p class="gold">扩建资金 ₵ '+o.cash+'　累计交付 '+o.lifetime+' 件</p><small>每次扩建开放 8 × 6 格和 360 建造预算。订单首次达标结算利润。</small></div>'+
 '<div class="zoneList">'+zones.map(z=>'<button class="entry" data-action="zone/'+z.id+'"><span><b>F'+pad(z.id+1)+'　'+z.title+'</b><small>'+z.effect+'</small></span><em>₵ '+z.cost+'</em></button>').join('')+'</div>'+
 (zones.length?'':'<p>全厂已通电。</p>'),control('mapOverview','查看全图','fit'),'wide')
}
function zonePanel(id){
 const o=game.o,z=district(o,id),can=available(o).some(x=>x.id===id)
 showPanel('F'+pad(id+1)+'　'+z.title,'<div class="memo"><h3>8 × 6 格　'+cellName(z.y*o.w+z.x,o)+' 至 '+cellName((z.y+5)*o.w+z.x+7,o)+'</h3><p>'+z.effect+'</p><p class="gold">扩建 ₵ '+z.cost+'　可用 ₵ '+o.cash+'</p></div><p>'+(!can?'请先开通相邻车间。':o.cash<z.cost?'完成更多经营订单即可获取资金。':'通电后增加 360 建造预算，现有设备继续生产。')+'</p>',control('findZone/'+id,'定位','pin')+(can?control('buy/'+id,'确认扩建','plus','ui primary',o.cash<z.cost||game.phase!=='edit'?'disabled':''):''),'small','zones')
}
function purchase(id){
 const g=game
 if(g.phase!=='edit'||view.transition)return
 const o=expand(g.o,id),z=district(o,id)
 const addPorts=a=>{const b=a.slice();if(z.port)b[z.door]={k:'out',d:0};return b}
 const a=addPorts(g.a),s=createSim(o,a,g.sim)
 Object.assign(g,{o,a,sim:s,undo:g.undo.map(addPorts),redo:g.redo.map(addPorts)})
 view.o=o;view.mode='build';view.transition={id,start:performance.now()};view.look(z.x+4,z.y+3,Math.min(1.3,view.z<.8?1:view.z),true)
 closePanel();drawMapControls();$('message').hidden=true;document.querySelector('.skip').hidden=false;draft();sound.play('start')
}
function finishExpansion(){
 if(!view.transition)return
 view.transition=null;document.querySelector('.skip').hidden=true
 sound.play('win');say(0,'新车间已通电。上次安全检查是在 139 年前。')
}
function findJam(){
 const list=game.sim.live.filter(fault)
 if(!list.length){toast('当前没有堵塞或未配对的传送门。');return}
 const n=list.find(n=>n.i>view.focus)||list[0];view.center(n.i);details(n.i)
}
function flowPanel(){
 const stopped=game.sim.live.filter(fault)
 showPanel('产线监控','<p class="mint">交付 '+game.sim.qty+' 件　·　运行中 '+game.sim.live.filter(n=>n.status==='active').length+' 台</p>'+
 (stopped.length?stopped.map(n=>control('locate/'+n.i,cellName(n.i,game.o)+'　'+machines[n.k].name+'　'+(n.k==='portal'&&n.pair==null?'缺少配对端':'堵塞 '+(n.jam/HZ).toFixed(1)+' 秒'),'pin','entry')).join(''):'<p>目前没有持续堵塞。</p>'),control('stats','查看报告','order'),'small')
}

const revival=progressOf(db)
let selectedMission=null,missionRows=[]
function campaignMap(o){
 if(!o)return
 if(game)backHome()
 closePanel();$('home').hidden=true;$('factory').hidden=true
 selectedMission=o
 drawCampaign($('revival'),revival,o,!!db.drafts[o.id])
}
function playStation(o,record=null){
 if(!playable(revival,o))throw Error('请先接通前一座车间')
 let a=unpack(o,o.initial)
 if(record)a=readDraft(o,record)
 else if(db.drafts[o.id]){
  try{a=readDraft(o,db.drafts[o.id])}
  catch{db.historyDrafts??={};db.historyDrafts[o.id]=db.drafts[o.id];toast('旧布局已归档，本关从初始车间开始。')}
 }
 if(o.mode==='campaign'&&!record)revival.selected=o.level
 enter(o,a,!!record)
}
function updateManifest(o,s){
 const key=s.progress.join(',')
 if(game.manifestKey===key)return
 game.manifestKey=key
 const active=o.shift==='serial'?o.goals.findIndex((g,i)=>s.progress[i]<g.count):-1
 html('missionAlerts',o.goals.map((g,i)=>control('rPort/'+i,product(g.id)+cellName(g.port,o)+' '+s.progress[i]+'/'+g.count,'',''+(s.progress[i]>=g.count?'met':i===active?'next':''),'title="'+targetLine(o,g)+'"')).join(''))
 if(active>0&&game.phase==='run'&&game.openPort!==active){
  game.openPort=active;say(chapters[o.chapter][2],'下一批开放收货 · '+cellName(o.goals[active].port,o)+' '+targetLine(o,o.goals[active]))
 }
}
function missionResult(g,r,live=false){
 const o=g.o,cleared=r.pass&&!live
 const after=nextLevel(o)
 const comment=live?'试运行允许随时调整，正式生产将从空库存重新计时。':reaction(o,r)
 const header=live?'试运行统计':g.replay?'历史布局回放':r.pass?o.mode==='dispatch'?'今日特派完成':o.no===10?'章节考核通过':'车间已通电':'生产未达标'
 const body='<div class="rMeta"><b>'+o.level+'　'+o.title+'</b>'+rankStars(r.stars)+'</div><p class="mint">'+staff[chapters[o.chapter][2]][0]+'　'+comment+'</p>'+
  summaryRows(o,r)+'<div class="metrics">'+[['交付',r.qty+' / '+o.quota],['用时',(r.tick/HZ).toFixed(2)+' s'],['造价',r.cost],['退回',r.waste],['产值',r.earned],['回收',r.recovered]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'+
  '<p class="'+(r.pass?'mint':'dim')+'">'+(r.pass?'★':'☆')+' 全部订单达标　'+(r.pass&&r.economy?'★':'☆')+' 造价 ≤ '+o.stars.cost+'　'+(r.pass&&r.speed?'★':'☆')+' '+o.stars.tick/HZ+' 秒内零退回</p>'+
  (!live&&!g.replay&&g.best?'<p class="gold">已保存个人最佳布局，可在站点回放。</p>':'')+
  (!live&&!g.replay&&cleared&&o.no===10&&o.mode==='campaign'?'<p class="gold">恢复设施 · '+chapters[o.chapter][6]+(after?'　解锁「'+chapters[after.chapter][0]+'」':'　主线完成')+'</p>':'')+
  (!live&&g.earned?.length?'<p class="mint">成就解锁　'+g.earned.map(row=>row[1]).join(' · ')+'</p>':'')
 const footer=live?control('close','继续试验','play','ui primary'):(cleared&&!after&&!g.replay?'':control('rMap','返回站点','back'))+
  (g.replay?control('restartReplay','再次回放','play','ui primary'):control('editAgain','调整布局','rotate')+
  (cleared&&after?control('rNext','下一关','go','ui primary'):cleared?control('rMap',o.mode==='dispatch'?'完成特派':o.no===11?'返回地图':'完成复兴','trophy','ui primary'):control('guide','看提示','book','ui primary')))
 showPanel(header,body,footer,'missionPanel missionResult')
}
async function missionRanking(o){
 const best=revival.best[o.level]
 const draw=(rows,verified)=>{
  missionRows=rows.slice().sort(scoreOrder)
  const content=missionRows.map((r,i)=>control('rWatch/'+i,'<b>#'+(i+1)+'</b><span>'+rankStars(r.stars)+'<small>'+r.cost+' 造价 · '+r.area+' 格</small></span><strong>'+(r.last/HZ).toFixed(2)+' s</strong>'+icon('play'),'','ranking')).join('')
  showPanel(o.title+' · 关卡榜','<p class="note" id="missionBoard">'+(verified?'服务端复算记录':'本机最佳布局')+'　·　按星级、用时、造价排序</p>'+(content||'<p>暂无达标记录。</p>'),'','small')
 }
 draw(best?[best]:[],false)
 const rows=await getRankings(o.id)
 if(rows?.length&&dialog.open&&$('missionBoard')&&selectedMission===o)draw(rows,true)
}
function watch(r){
 const o=r.o
 if(!o)throw Error('历史记录缺少地图，已保留原成绩。')
 const a=readDraft(o,r)
 if(o.version!==VERSION){
  showPanel('旧版布局','<p>保留旧版成绩。可在原地图上试运行，结果不计入当前榜单。</p>',control('legacy/'+rankList.indexOf(r),'查看布局','play','ui primary'),'small','rank/history')
 }else enter(o,a,true)
}
function isolated(o,a){
 const copy={...o,mode:'sandbox',id:'showcase',budget:Infinity,seconds:0,target:'any',quota:0,title:'布局副本',rule:'此副本独立运行，不覆盖研究沙盒。'}
 enter(copy,a.map(n=>n&&{...n}))
}
function action(value){
 const [act,key]=value.split('/'),i=Number(key),g=game
 const edit=g?.phase==='edit'
 switch(act){
 case 'campaign':case 'rResume':return campaignMap(findLevel(revival.selected)||levels[0])
 case 'rHome':return backHome()
 case 'station':return campaignMap(findLevel(key))
 case 'chapter':{
  const area=levels.filter(o=>o.chapter===i&&o.no<=10)
  return campaignMap(area.find(o=>playable(revival,o)&&!stars(revival,o))||area[0])
 }
 case 'dispatch':return campaignMap(dispatchOrder())
 case 'honors':return showPanel('复兴档案',honorSheet(revival),'','wide')
 case 'rBrief':return showPanel('维修指令',missionGuide(selectedMission),control('rPlay','接管车间','go','ui primary'),'missionPanel')
 case 'rRank':return missionRanking(selectedMission)
 case 'rPlay':return playStation(selectedMission)
 case 'rReplay':return playStation(selectedMission,revival.best[selectedMission.level])
 case 'rWatch':return playStation(selectedMission,missionRows[i])
 case 'rMap':return campaignMap(g?.o||selectedMission)
 case 'rNext':return campaignMap(nextLevel(g.o)||g.o)
 case 'rPort':{const p=g.o.goals[i];view.center(p.port,Math.max(1,view.z));return say(chapters[g.o.chapter][2],cellName(p.port,g.o)+' 收货 · '+targetLine(g.o,p)+' × '+p.count)}
 case 'close':return closePanel()
 case 'back':return backAction?action(backAction):closePanel()
 case 'sound':settings.muted=!settings.muted;sound.adjust();save();return homeButtons()
 case 'settings':return options()
 case 'daily':case 'endless':case 'tutorial':return enter(...restoreOrder(act))
 case 'research':return selectResearch()
 case 'showcase':return enter(...showcase())
 case 'complex':return enter(...complex())
 case 'sandbox':return chooseSize()
 case 'openSandbox':db.lastSize=$('sandboxSize').value;return enter(...restoreOrder('sandbox',{size:db.lastSize}))
 case 'limit':return chooseMetric()
 case 'limitGo':return enter(...restoreOrder('limit',{metric:key}))
 case 'archive':return archivePanel()
 case 'staff':return archivePanel('staff')
 case 'file':return productFile(key)
 case 'member':return member(i)
 case 'tab':return archivePanel(key)
 case 'rank':return rankings(key)
 case 'watch':return watch(rankList[i])
 case 'legacy':{const r=rankList[i];return isolated(r.o,readDraft(r.o,r))}
 case 'custom':return showChallenge()
 case 'customGo':return customGo()
 case 'resumeCustom':return enter(...restoreOrder('custom',db.custom))
 case 'rock':{
  const b=dialog.querySelector('[data-action="rock/'+i+'"]')
  if(!b.classList.contains('on')&&dialog.querySelectorAll('.mapedit .on').length>=24)throw Error('最多放置 24 处管道')
  b.classList.toggle('on');return
 }
 case 'import':{
  const {o}=verifyCode($('challengeCode').value.trim())
  if(db.drafts[o.id])return enter(o,readDraft(o,db.drafts[o.id]))
  return enter(o,emptyLayout(o))
 }
 case 'share':return exportChallenge()
 case 'copyCode':{
  const el=$('codeText');el.select()
  if(navigator.clipboard)navigator.clipboard.writeText(el.value).then(()=>toast('已复制挑战码'),()=>toast('已选中，请手动复制'))
  else toast(document.execCommand('copy')?'已复制挑战码':'已选中，请手动复制')
  return
 }
 case 'gameMenu':return showMenu()
 case 'return':if(g.o.goals)return g.phase==='run'?confirmPanel('返回站点会结束当前生产，保留布局。','rMap','返回站点'):campaignMap(g.o)
  if(g.phase==='run')return confirmPanel('返回首页将停止本次正式生产。','leave','返回首页');return backHome()
 case 'leave':return backHome()
 case 'guide':return showGuide()
 case 'parts':return showParts()
 case 'layers':return showLayers()
 case 'layer':view.layer=i;gameTools();return closePanel()
 case 'plus':return view.zoom(1.29)
 case 'minus':return view.zoom(1/1.29)
 case 'dismiss':$('message').hidden=true;return
 case 'preset':hideInfo();return view.preset(key)
 case 'fit':hideInfo();return view.fit()
 case 'homeView':return view.home(true)
 case 'mapOverview':closePanel();return view.fit()
 case 'observe':return toggleFocus()
 case 'minimap':document.querySelector('.radar').classList.toggle('collapsed');return
 case 'bigMap':document.querySelector('.radar').classList.toggle('enlarged');return
 case 'locate':if(!key)return findJam();closePanel();view.center(i);return details(i)
 case 'flow':return flowPanel()
 case 'zones':return zonesPanel()
 case 'zone':return zonePanel(i)
 case 'findZone':{const z=district(g.o,i);closePanel();view.mode='build';return view.look(z.x+4,z.y+3,1,true)}
 case 'buy':return purchase(i)
 case 'skip':return finishExpansion()
 case 'hide':return hideInfo()
 case 'tool':return setTool(key)
 case 'rotate':if(edit){if(view.focus>=0)return turn(view.focus);g.dir=(g.dir+1)%4;toolbox()}return
 case 'turn':return turn(view.focus)
 case 'mode':return modePicker()
 case 'setmode':{const a=g.a.slice(),n=a[view.focus];if(!machines[n.k].modes.includes(key))return;a[view.focus]={...n,m:key};closePanel();return commit(a)}
 case 'duplicate':{const n=g.a[view.focus];g.dir=n.d;return setTool(n.k)}
 case 'remove':{const a=g.a.slice();a[view.focus]=null;return commit(a)}
 case 'undo':return undo()
 case 'redo':return undo(true)
 case 'save':return toast(demo(g.o)?'独立示范车间不会写入个人草稿。':draft()?'布局已保存':'此布局无法保存')
 case 'reset':case 'clear':return confirmPanel('现有设备将被替换，可用撤销恢复。',act+'Now',act==='clear'?'清空车间':'复位布局')
 case 'clearNow':closePanel();return commit(g.o.goals?unpack(g.o,[...g.o.fixed,...g.o.exits.map(j=>[j,'out',0])]):emptyLayout(g.o))
 case 'resetNow':{
  closePanel();const a=g.o.goals?unpack(g.o,g.o.initial):g.o.id==='complex'?complex()[1]:g.o.id==='showcase'&&g.o.title==='全厂联动'?showcase()[1]:starter(g.o,false)
  return commit(validate(g.o,a)?emptyLayout(g.o):a)
 }
 case 'pause':if(g.phase==='done')return reportPanel();g.pause=!g.pause;g.still=acc;toolbox();syncPause();return
 case 'speed':g.speed=speedList[(speedList.indexOf(g.speed)+1)%speedList.length];toolbox();return
 case 'step':if(g.phase==='replay'){g.pause=true;acc=0;g.still=0;tickGame();toolbox()}return
 case 'stats':return reportPanel(g.phase!=='done')
 case 'run':
  if(g.phase==='done')return reportPanel()
  if(g.replay)return g.o.goals?campaignMap(g.o):backHome()
  if(!edit)return confirmPanel('终止本次生产并回到试运行？','stop','停止生产')
  return g.o.mode==='sandbox'?reportPanel(true):startRun()
 case 'stop':case 'editAgain':return stopRun()
 case 'retry':return startRun()
 case 'restartReplay':return enter(g.o,g.a,true)
 case 'sandboxCopy':return isolated(g.o,g.a)
 case 'perks':return perkPanel()
 case 'perk':{
  if(g.o.mode!=='endless'||!g.report?.pass||g.replay||!Object.hasOwn(perks,key))return
  const o=makeOrder('endless',dayKey(),{...g.o,day:g.o.day+1,perks:[...g.o.perks,key]}),cam=view.position()
  enter(o,g.a);view.look(...cam);return
 }
 }
}
function dispatch(value){try{action(value)}catch(e){toast(e.message,true)}}
document.addEventListener('click',e=>{
 const target=e.target.closest('button[data-action]')
 if(!target||target.disabled)return
 sound.start();sound.play('click');dispatch(target.dataset.action)
})
let spaceDragged=false
document.addEventListener('keydown',e=>{
 if(!dialog.open&&!$('revival').hidden&&e.key==='Escape')return backHome()
 if(dialog.open||!game||e.altKey)return
 const k=e.key.toLowerCase()
 if(k===' '){e.preventDefault();if(!space){space=true;spaceDragged=false}return}
 if((e.ctrlKey||e.metaKey)&&['z','y'].includes(k)){e.preventDefault();return undo(k==='y'||e.shiftKey)}
 if(e.metaKey||e.ctrlKey)return
 if(['w','a','s','d'].includes(k)){e.preventDefault();view.keys.add(k);return}
 if(e.repeat)return
 if(k==='escape')return game.focusMode?toggleFocus():view.focus>=0?hideInfo():showMenu()
 if(k==='home'){e.preventDefault();view.home(true);return}
 if(k==='f')return view.center(view.focus>=0?view.focus:view.hover)
 if(k==='v')return toggleFocus()
 if(k==='r')return dispatch('rotate')
 if(k==='x')return setTool('trash')
 if(k==='m')return dispatch('minimap')
 if(k==='+'||k==='=')return view.zoom(1.22)
 if(k==='-')return view.zoom(1/1.22)
 if(k==='0')return dispatch('fit')
 if(['b','c','g'].includes(k))return dispatch('preset/'+({b:'build',c:'close',g:'region'})[k])
 if(/^[1-7]$/.test(k))return setTool(game.recent[+k-1])
 const idx=['Digit8','Digit9'].indexOf(e.code)
 if(idx>=0){
  if(e.shiftKey){view.pins[idx]=view.position();draft();toast('镜头 '+(idx+8)+' 已保存')}
  else if(view.pins[idx]){view.mode='free';view.look(...view.pins[idx],true)}
  else toast('按 Shift + '+(idx+8)+' 保存当前视角')
 }
})
document.addEventListener('keyup',e=>{
 view.keys.delete(e.key.toLowerCase())
 if(e.key===' '&&space){space=false;if(!spaceDragged&&game&&!dialog.open)dispatch('pause')}
})
window.addEventListener('blur',()=>{view.keys.clear();space=false;cancelStroke();pointers.clear();pinch=null})
if(warnings.length)toast(warnings.join(' '),true)
if(db.pending.length)flush(db,save)
