import catalog from './campaign.generated.json' with {type:'json'}
import {dayKey,seedOf,modeName,products,HZ,VERSION} from './data.js'
import {cellName,pack} from './world.js'
import {REVISION,scoreOrder,tags} from './mission.js'
import {generate} from '../tools/campaign/generate.mjs'
import {plans} from '../tools/campaign/plans.mjs'
export const {chapters,levels}=catalog
export const findLevel=id=>levels.find(o=>o.level===id)
const dailyCache=new Map()
export function dispatchOrder(date=dayKey()){
 if(dailyCache.has(date))return dailyCache.get(date)
 const seed=seedOf('expedition/'+date),index=(Math.floor(Date.parse(date)/86400000)*17+7)%60
 const ch=Math.floor(index/10),n=index%10
 const plan=[...plans[ch][n]]
 const shifts=['cold','pulse','dock','ration','break','night','monday','audit']
 plan[3]=shifts[(seed>>>9)%shifts.length]
 plan[6]=['bay','rift','rib','elbow','shelf','fork','isles','vault'][(seed>>>4)%8]
 let o
 try{o=generate(ch,n+1,plan,seed).o}catch{o=generate(ch,n+1,plans[ch][n]).o}
 const daily={...o,id:REVISION+':dispatch:'+date,level:'D-'+date,mode:'dispatch',date,title:'特派 · '+o.title}
 if(dailyCache.size>15)dailyCache.clear()
 dailyCache.set(date,daily)
 return daily
}
export function progressOf(db){
 db.revival??={}
 const state=db.revival[REVISION]??={best:{},awards:[],attempts:{},selected:'01-01'}
 return state
}
export const stars=(state,o)=>state.best[o?.level]?.stars||0
export const chapterStars=(state,ch)=>levels.filter(o=>o.chapter===ch&&o.no<=10).reduce((s,o)=>s+stars(state,o),0)
export const cleared=(state,ch)=>!!stars(state,levels.find(o=>o.chapter===ch&&o.no===10))
export function playable(state,o){
 if(!o)return false
 if(o.mode==='dispatch')return true
 if(o.no===11)return cleared(state,o.chapter)&&chapterStars(state,o.chapter)>=22
 if(o.no===1)return !o.chapter||cleared(state,o.chapter-1)
 return !!stars(state,levels.find(l=>l.chapter===o.chapter&&l.no===o.no-1))
}
export function nextLevel(o){
 if(o.no===11||o.mode!=='campaign')return
 return levels.find(n=>n.no<=10&&n.chapter*10+n.no===o.chapter*10+o.no+1)
}
export const targetLine=(o,g)=>[products[g.id].name,modeName(g.trait),...g.via.map(k=>k==='rec'&&g.from?'回收'+products[g.from].name:tags[k])].filter(Boolean).join(' · ')
export const goalText=o=>o.goals.map(g=>cellName(g.port,o)+' '+targetLine(o,g)+' ×'+g.count).join('，')
export const starText=o=>'造价 ≤ '+o.stars.cost+'　/　'+(o.stars.tick/HZ).toFixed(1)+' 秒内完成且零退回'
export const awards=[
 ['first','有人在吗','让第一位合格人类抵达电梯。'],
 ['union','工会的前身','带着交谈记录完成一份订单。'],
 ['rebirth','忒修斯的同事','同一订单回收至少 5 件且没有退回。'],
 ['lean','财务特批','造价低于三星上限至少 15，并获三星。'],
 ['rush','比闹钟更早','在三星时限的 85% 内通过章节考核。'],
 ['odd','标准以外','合格交付至少两类异常产品。'],
 ['silent','失踪的楼层','复原任意隐藏车间。'],
 ['city','第一场日出','完成地表列车的五批交付。'],
 ['all','全员放假','集齐所有主线与隐藏关卡的 198 星。']
]
export function recordMission(state,o,a,r){
 const id=o.level,before=state.best[id],at=Date.now()
 state.attempts[id]=(state.attempts[id]||0)+1
 const best=r.pass&&(!before||scoreOrder(r,before)<0)
 if(best)state.best[id]={stars:r.stars,cost:r.cost,last:r.last,waste:r.waste,area:r.area,qty:r.qty,entries:pack(a),at}
 const conditions=[r.qty>0,r.meetings>0,r.recovered>=5&&!r.waste,r.stars===3&&r.cost+15<=o.stars.cost,o.no===10&&r.last<=o.stars.tick*.85,Object.keys(r.seen).filter(k=>products[k]?.rare).length>=2,o.no===11,id==='06-10',levels.every(l=>stars(state,l)===3)]
 const earned=awards.filter(([k],i)=>r.pass&&o.mode==='campaign'&&conditions[i]&&!state.awards.includes(k))
 state.awards.push(...earned.map(([k])=>k))
 if(o.mode==='campaign')state.selected=best&&nextLevel(o)&&!stars(state,nextLevel(o))?nextLevel(o).level:id
 return {best,earned,ticket:{version:VERSION,revision:REVISION,level:id,mode:o.mode,metric:'stars',date:o.date||dayKey(),entries:pack(a)}}
}
export function reaction(o,r){
 if(!r.pass){
  if(r.waste)return '退回 '+r.waste+' 件。先检查末次加工后的印章，再核对收货口和履历。'
  const j=r.progress.findIndex((q,i)=>q<o.goals[i].count)
  const reason=r.slow?cellName(r.slow.i,o)+' 堵了 '+(r.slow.t/HZ).toFixed(1)+' 秒。':''
  return reason+(j>=0?cellName(o.goals[j].port,o)+' 还缺 '+(o.goals[j].count-r.progress[j])+' 件。':'')+o.hint
 }
 if(o.mode==='dispatch')return '今日特派已签收。下一班电梯将带来一张新的工单。'
 if(o.no===10)return chapters[o.chapter][4]
 if(o.no===11)return ['礼物签收了。寄件日期是停工后的第二天。','影子下车了。第四道门留着一枚旧工牌。','他笑了。原来异常不是一回事，快乐又是另一回事。','两份分红都被捐给了同一家孤儿院。','纸箱里只有一道爪印。打印机还在吐收据。','周末生效。五位管理员第一次同时切换到离线。'][o.chapter]
 const remarks=[
 ['心跳已归档。下次我们试着让它自己决定节拍。','她问周末是什么。我把复兴计划又加了两页。','还有灯亮着。把下一座车间也接进来。'],
 ['传输记录完整。电梯开始主动等人了。','时刻表准点了。这是个值得保密的工程奇迹。','下一站有回声。也许是我们自己的车。'],
 ['人格稳定。唯一的副作用是会改主意。','我把今天的好奇心留了一份样本。','档案里又多了一种做梦的方法。'],
 ['账目平了。暂时别告诉预算委员会。','省下的每一枚硬币都可以换一粒种子。','本次准时交付。迟到的发票也要按时处理。'],
 ['所有签章都是真的。包括那枚爪印。','检验记录已封存。请勿喂食复印机。','异常也是一种稳定输出。'],
 ['地表收到了信号。他们在等下一班。','列车正在加压。带上地图和一点运气。','广播恢复。第一首歌是有人在哼。']
 ]
 return products[o.target].name+'已到站。'+remarks[o.chapter][(o.no+r.stars)%3]
}
