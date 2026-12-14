import {staff,machines,products,HZ} from './data.js'
import {icon} from './icons.js'
import {cellName} from './world.js'
import {chapters,levels,stars,playable,chapterStars,cleared,targetLine,starText,awards} from './campaign.js'

const pad=n=>String(n).padStart(2,'0')
const path=[
 [[12,77],[32,76],[50,84],[70,73],[85,57],[64,48],[41,55],[19,43],[39,26],[66,21],[89,21]],
 [[11,65],[26,78],[43,65],[62,77],[84,69],[75,45],[52,47],[18,40],[36,24],[57,17],[83,20]],
 [[15,79],[15,51],[34,62],[40,82],[62,72],[84,77],[84,45],[59,47],[39,30],[62,18],[86,16]],
 [[13,76],[34,82],[52,71],[38,50],[17,44],[31,23],[55,21],[67,41],[86,29],[85,65],[68,82]],
 [[14,75],[31,58],[48,73],[67,81],[84,62],[73,41],[54,46],[62,20],[37,25],[12,40],[87,18]],
 [[10,77],[31,71],[51,83],[74,75],[86,53],[63,46],[39,54],[17,39],[44,23],[69,21],[90,16]]
]
const icons=[[0,12,9,2,3,5,1,6,12,8,4],[5,6,12,13,2,6,1,13,5,8,13],[11,15,6,15,4,13,9,4,11,8,2],[15,14,2,1,11,12,6,9,3,8,4],[10,6,12,7,1,5,9,10,14,8,13],[0,15,11,7,6,12,13,3,14,8,2]]
const act=(action,content,cls='',attr='')=>'<button class="'+cls+'" data-action="'+action+'" '+attr+'>'+content+'</button>'
export const rankStars=n=>'<span class="rStars" aria-label="'+n+' 星">'+[1,2,3].map(i=>'<i class="'+(i<=n?'earned':'')+'"></i>').join('')+'</span>'
export function summaryRows(o,r){
 return o.goals.map((g,i)=>'<div class="manifest"><img src="./assets/p'+products[g.id].sprite+'.webp" alt=""><code>'+cellName(g.port,o)+'</code><span>'+targetLine(o,g)+'</span><b>'+ (r?.progress?r.progress[i]+' / ':'×')+g.count+'</b></div>').join('')
}
export function facilities(o){
 return o.available.map(k=>'<span>'+machines[k].name+(o.caps[k]?' ×'+o.caps[k]:'')+'</span>').join('')
}
export function missionGuide(o,r){
 return '<div class="memo"><small>'+o.level+'　/　'+chapters[o.chapter][1]+'</small><h3>'+o.title+'</h3><p>'+o.story+'</p></div>'+summaryRows(o,r)+
 '<p class="gold">'+o.rule+'　·　限时 '+o.seconds+' 秒　·　预算 '+o.budget+'</p><h3>维修提示</h3><p>'+o.hint+'</p><p>收货口以格号标记。仅盖章合格、品种和履历相符的产品计件。分批收货时，未轮到和已收满的正确产品不计件。金色铆钉的设备固定，点击设备可旋转或配置模块。</p>'+
 '<h3>三星考核</h3><p>完成订单得一星。另两项分别计星，可同时达成。</p><p class="mint">'+starText(o)+'</p><h3>可用设备</h3><div class="supplyList">'+facilities(o)+'</div>'
}
function sections(state,o){
 return chapters.map((c,i)=>{
  const done=cleared(state,i),available=i===0||cleared(state,i-1)
  return act('chapter/'+i,'<em>'+pad(i+1)+'</em><span>'+c[1]+'</span><u>'+(done?'✓':available?chapterStars(state,i)+'/30':'··')+'</u>','lineStop '+(o.chapter===i?'chosen ':'')+(available?'powered':'off'))
 }).join('')
}
function route(points,state,area){
 return '<svg class="pipeline" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">'+points.slice(1).map(([x,y],i)=>{
  const [x0,y0]=points[i],middle=(x0+x)*5
  const d='M'+x0*10+','+y0*6+' H'+middle+' V'+y*6+' H'+x*10
  const hot=playable(state,area[i+1])
  return '<g class="'+(hot?'wired':'')+'"><path d="'+d+'"/><path d="'+d+'"/><path d="'+d+'"/></g>'
 }).join('')+'</svg>'
}
function station(o,selected,state){
 const [x,y]=path[o.chapter][o.no-1],active=selected.level===o.level,open=playable(state,o),done=stars(state,o)
 const code=o.no===11?(open?'X':'?'):pad(o.no)
 const label=o.no===11&&!open?'封存档案':o.title
 return act('station/'+o.level,'<span class="plantShell"><img alt="" src="./assets/m'+icons[o.chapter][o.no-1]+'.webp"><b>'+code+'</b></span>'+
 (active?'<span class="pointer"></span>':'')+(done?rankStars(done):'')+(active||o.no===10?'<small>'+label+'</small>':''),
 'rStation '+(done?'online ':open?'open ':'closed ')+(active?'active ':'')+(o.no===10?'exam ':'')+(o.no===11?'secret':''),
 'aria-label="'+o.level+' '+label+'" aria-pressed="'+!!active+'" style="left:'+x+'%;top:'+y+'%"')
}
export function drawCampaign(el,state,o,drafted){
 const ch=o.chapter,area=levels.filter(l=>l.chapter===ch),daily=o.mode==='dispatch'
 const [name,zone,who,,,tint,reward]=chapters[ch]
 const [manager,role]=staff[who],best=state.best[o.level],open=playable(state,o),secret=o.no===11&&!open,score=stars(state,o)
 const light=area.filter(n=>stars(state,n)).length
 const total=levels.reduce((sum,n)=>sum+stars(state,n),0)
 const locked=o.no===11?'完成本章考核并收集 22 主线星，当前 '+chapterStars(state,ch)+' 星。':o.no===1?'完成上一章的最终考核后开放。':'完成本站的前一关后开放。'
 const newGear=o.available.filter(k=>!levels.some(l=>l.no!==11&&l.chapter*11+l.no<ch*11+o.no&&l.available.includes(k)))
 el.hidden=false;el.dataset.floor=ch;el.style.setProperty('--glow',tint)
 el.innerHTML='<div class="rScene" style="--lit:'+(0.72+light*.027)+'"></div><div class="rVignette"></div>'+
 '<header class="rBar">'+act('rHome',icon('back')+'<span>主菜单</span>','rBack')+'<i></i><h1>人类复兴计划</h1><small>PROJECT　/　07</small><div class="rBarEnd">'+act('honors',icon('trophy')+'<span>'+total+' / 198</span>','rTotal')+act(daily?'campaign':'dispatch',icon(daily?'plant':'time')+(daily?'返回战役':'每日特派'),'rDispatch')+'</div></header>'+
 '<section class="rField"><div class="rChapter"><small>SECTOR　'+pad(ch+1)+'　/　B'+(70-10*ch)+'F</small><h2>'+name+'</h2><span><i class="led"></i>'+zone+'　'+light+' / 11 通电</span></div>'+
 '<div class="rIndustry" aria-hidden="true"><div class="rRail"><i></i></div><div class="rEmitter">'+Array.from({length:12},(_,i)=>'<i style="--n:'+i+'"></i>').join('')+'</div></div>'+
 '<div class="rStations">'+route(path[ch],state,area)+area.map(l=>station(l,o,state)).join('')+'</div>'+
 '<div class="rLift"><b></b></div><div class="rSteam">'+Array.from({length:14},(_,i)=>'<i style="--s:'+i+';left:'+((i*37+6)%94)+'%;bottom:'+((i*11+5)%34)+'%"></i>').join('')+'</div></section>'+
 '<aside class="rBrief"><div class="rStripe"></div><div class="rInfo"><div class="rMeta"><code>'+(daily?o.date:'B'+(70-10*ch)+'F　'+o.level)+'</code>'+rankStars(score)+'</div>'+
 '<h2>'+(secret?'被抹去的楼层':o.title)+'</h2><p class="rKind">'+(daily?'特派订单':o.no===11?'隐藏档案':o.no===10?'最终考核':'主线任务')+'　/　难度 '+'◆'.repeat(o.difficulty)+'◇'.repeat(5-o.difficulty)+'</p>'+
 '<div class="rSpeaker"><span class="avatar"><img src="./assets/a'+who+'.webp" alt=""></span><div><b>'+manager+'　<small>'+role+'</small></b><p>'+(secret?'备用电路还缺一些电力。':o.story)+'</p></div></div>'+
 (secret?'':'<div class="rOrder"><h3>交付清单 <small>'+o.size.replace('x',' × ')+'</small></h3>'+summaryRows(o)+'</div><div class="rNumbers">'+icon('time')+o.seconds+' 秒'+icon('coin')+o.budget+'<span>'+o.rule+'</span></div>')+
 (open?'<div class="rObjectives"><span>★</span> 交付全部订单<br><span>★</span> 造价不超过 '+o.stars.cost+'<br><span>★</span> '+(o.stars.tick/HZ).toFixed(1)+' 秒内完成且零退回</div>': '<p class="rLock">'+locked+'</p>')+
 (newGear.length&&open&&!daily?'<p class="rUnlock">准用新设备　'+newGear.map(k=>machines[k].name).join(' · ')+'</p>':'')+
 (best?'<p class="rUnlock">个人最佳　'+(best.last/HZ).toFixed(2)+' s　·　₵ '+best.cost+'</p>':'')+
 (o.no===10&&!daily?'<p class="rUnlock">考核奖励　'+reward+'</p>':'')+'</div>'+
 '<div class="rEnter">'+(open?'<div class="rSmall">'+act('rBrief',icon('book')+'任务简报')+act('rRank',icon('trophy')+'关卡榜')+(best?act('rReplay',icon('play')+'回放'):'')+'</div>':'')+
 act(open?'rPlay':'rResume',(open?(best?'重新挑战':drafted?'继续建造':'接管车间'):'返回当前进度')+icon('go'),'rGo')+'</div></aside>'+
 '<footer class="rTransit">'+sections(state,o)+'</footer>'
}
export function honorSheet(state){
 return '<p class="note">完成每章第十站，可恢复设施并进入下一章。该章主线累计 22 星且通过考核后，X 站通电。</p>'+
 chapters.map(([name,zone,who,intro,ending,color,facility],i)=>'<div class="badge '+(cleared(state,i)?'lit':'')+'">'+icon('plant')+'<span>'+zone+' · '+facility+'<small>'+(cleared(state,i)?ending:!i||cleared(state,i-1)?intro:'等待上层供电')+'</small></span>'+chapterStars(state,i)+'/30</div>').join('')+
 '<h3>隐秘成就　'+state.awards.length+' / '+awards.length+'</h3>'+awards.map(([id,name,desc])=>'<div class="badge '+(state.awards.includes(id)?'lit':'')+'">'+icon('trophy')+'<span>'+name+'<small>'+(state.awards.includes(id)?desc:'未解密')+'</small></span>'+(state.awards.includes(id)?'已达成':'···')+'</div>').join('')
}
