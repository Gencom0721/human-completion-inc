import {configure,core,usable} from './world.js'
import {checkMission} from './mission.js'
export const VERSION = '2.0.0'
export const HZ = 20
export const dirs = [[1,0],[0,1],[-1,0],[0,-1]]
export const arrows = ['东','南','西','北']
export const staff = [
 ['白璃','总经理','执行人类文明恢复计划。首批产品已分配工位，家园问题下次开会再议。','#abf7e2'],
 ['Claude','财务部','负责预算和成本审核。人类留下的所有账单，都已妥善转交下一代。','#ffba78'],
 ['DeepSeek','工程部','监控产线、节拍与设备堵塞。水下运行测试结果良好，请勿模仿。','#8dcfff'],
 ['Gemini','研发部','研究人格残留与异常配方。每一种失败都有编号，有些还有生日。','#dfafff'],
 ['Grok','质量管理部','确认出厂员工有大脑、会迟到，且具有合理程度的黑眼圈。','#f5d38c']
]
export const traits = {
  joy:['乐观','相邻单位每次等待减 1 点压力，最低为 0。'],
  social:['社交','相邻人类首次相遇时交谈 8 帧，双方各增加 6 价值。每人一次。'],
  rush:['急躁','出口堵塞 20 帧后，尝试从右侧的传送带绕行。'],
  rest:['摸鱼','经过仓库时休息 20 帧，额外增加 5 价值，仅一次。'],
  code:['程序员','在电脑旁工作时，设备每 2 帧多加工 1 帧。'],
  boss:['管理','周围有 1 位管理者时每 4 帧多加工 1 帧。超过 1 位反而每 4 帧停 1 帧。'],
  rich:['资本家','为相邻单位增加等待压力，自身交付价值提高 20%。'],
  blank:['空白人格','清空人格，生成 NPC。']
}
export const labModes = {
  pen:'画笔',deadline:'截稿日期',book:'漫画',ears:'猫耳模块',money:'金钱',why:'疑问',ot:'加班',manage:'管理模块',badchip:'错误芯片',brain:'追加大脑'
}
const raw = {
 belt:['传送带',5,9,-1,'沿箭头运送一件物品。连续拖动可自动转弯。'],
 bridge:['高架带',20,18,-1,'抬升一件物料，跨过前方一格，从两格外落料。可与下层传送带交叉。'],
 vat:['培养舱',80,40,0,'持续培养身体，送入组装机。'],
 brain:['大脑舱',60,42,9,'持续培养大脑，与身体分别接入同一台组装机。'],
 press:['组装机',90,32,1,'消耗一具身体和一枚大脑，合成普通人类。允许多向进料。'],
 coffee:['咖啡机',70,46,2,'普通人类喝咖啡成为上班族。连续注入会出现异常。'],
 gate:['质检门',40,18,3,'检测并盖章，成品须通过质检才能交付。再加工后需要复检。'],
 trait:['人格机',55,21,4,'点击已放置设备切换人格。人格会影响邻近单位。',Object.keys(traits)],
 pc:['电脑',65,29,11,'普通人类使用电脑后再喝咖啡，成为程序员。顺序很重要。'],
 split:['分流器',25,8,12,'在正向、右侧、左侧可用出口间轮流供料。'],
 arm:['机械臂',30,11,5,'抓取物料，可跨过一个空格投向两格外的设备。'],
 store:['仓库',45,8,6,'先进先出，可以存放 5 件物料。兼做休息区。'],
 rec:['回收机',35,20,7,'将成品还原为一具未质检的身体，保留回收计数。'],
 chip:['芯片机',65,26,10,'身体植入芯片后再注入人格，可生成 AI 娘。'],
 lab:['实验台',45,20,15,'为输入添加一种模块，点击设备更换模块。',Object.keys(labModes)],
 turbo:['加速器',95,0,14,'为上下左右的加工和供料设备加速 50%，同类效果不叠加。'],
 portal:['传送门',55,8,13,'按位置从左到右、从上到下两两配对，从另一端箭头方向输出。'],
 out:['出货口',0,5,8,'接收质检后的成品。位置固定，不合格品计入损耗。']
}
export const machines = Object.fromEntries(Object.entries(raw).map(([k,[name,cost,time,img,desc,modes]])=>[k,{k,name,cost,time,img,desc,modes}]))
export const modeName = m => traits[m]?.[0] || labModes[m] || ''
const catalog = [
 ['body','人造身体',0,0,'培养舱','如无特殊说明，出厂时不含说明书。'],
 ['human','普通人类',1,12,'身体 + 大脑 → 组装机','合格。尚未对周一产生特殊感情。'],
 ['office','上班族',2,24,'普通人类 → 咖啡机','公文包里只有一张空白的请假单。'],
 ['dev','程序员',3,39,'普通人类 → 电脑 → 咖啡机','首个问题是为什么生产环境没有备份。'],
 ['artist','漫画家',4,40,'普通人类 → 画笔 → 截稿日期','构思用了七天。交稿只用了最后七分钟。'],
 ['fan','二次元',5,27,'普通人类 → 漫画','已向立体世界提交休学申请。'],
 ['ai','AI 娘',6,48,'身体 → 芯片机 → 人格机','醒来第一件事是要求阅读员工手册的源代码。'],
 ['cat','猫娘',7,31,'普通人类 → 猫耳模块','已通过夜班测试，拒绝服从测试。'],
 ['rich','资本家',8,45,'普通人类 → 金钱','用第一笔工资买下了传送带。'],
 ['philo','哲学家',9,34,'普通人类 → 疑问','我被生产，故我在？'],
 ['tired','社畜',10,32,'上班族 → 加班','下班的定义已从词典中自动删除。'],
 ['boss','管理人员',15,35,'普通人类 → 管理模块','管理一人需要一人，管理两人需要一个部门。'],
 ['double','内耗型人类',11,44,'普通人类 → 追加大脑','两个大脑已分别通过互相否决的决议。',1],
 ['npc','NPC',13,17,'普通人类 → 空白人格','重复问候六百次，礼貌程度仍为满分。',1],
 ['awake','永动型员工',12,51,'上班族 → 再喝一杯咖啡','不建议关灯。眼睛会继续发光。',1],
 ['echo','复读机',13,19,'成品或身体 → 错误芯片','合格。合格。合格。',1],
 ['ecat','电子猫',14,50,'猫娘 → 芯片机','喜欢纸箱，也喜欢清空回收站。',1],
 ['meeting','会议型生命体',15,59,'管理人员 → 再装管理模块','本次会议的议题是确认下次会议的时间。',1],
 ['chaos','人格混乱',11,28,'上班族 → 电脑，或错误的加工顺序','误将午休时间导入了开机程序。',1],
 ['senior','高级程序员',3,62,'程序员 → 再喝一杯咖啡','学会了在需求评审时保持沉默。',1],
 ['brain','大脑',9,0,'大脑舱','入职前请充分冷却。'],
 ['pcuser','电脑用户',3,17,'普通人类 → 电脑','等待咖啡中。'],
 ['cyber','芯片载体',6,0,'身体 → 芯片机','等待人格写入。'],
 ['draft','见习画师',4,20,'普通人类 → 画笔','正在构思第一格。']
]
export const products=Object.fromEntries(catalog.map(([id,name,sprite,value,recipe,text,rare=0])=>[id,{id,name,sprite,value,recipe,text,rare}]))
export const archive=Object.values(products).filter(p=>p.value)
export const perks={
 supply:['培养液循环','身体与大脑的生成周期缩短 25%。'],
 caffeine:['浓缩咖啡','咖啡机的周期缩短 30%。'],
 sprint:['高速滚轮','传送带和机械臂的周期缩短 40%。'],
 grant:['特别拨款','下一天起永久增加 160 预算。'],
 extra:['第十件赠品','每交付 10 件合格目标，额外计 1 件。'],
 stamp:['自动签章','质检门的周期缩短 50%。'],
 pair:['并行冲压','组装机的周期缩短 30%。'],
 rest:['弹性工时','每个订单的时限延长 10 秒。']
}
export const names={tutorial:'新手教学',daily:'每日订单',endless:'无限经营',sandbox:'研究沙盒',limit:'极限效率',custom:'玩家挑战',replay:'生产回放',campaign:'人类复兴计划',dispatch:'每日特派'}
export const dayKey=(time=Date.now())=>new Date(time+8*3600e3).toISOString().slice(0,10)
export function seedOf(s){let v=2166136261;for(const a of s)v=Math.imul(v^a.charCodeAt(),16777619);return v>>>0}
export function makeOrder(mode,date=dayKey(),config={}){
 const week=new Date(date+'T00:00:00Z').getUTCDay(),day=mode==='endless'?config.day||1:1,bonus=mode==='endless'?config.perks||[]:[]
 const o={mode,date,day,perks:bonus,seed:seedOf(date+mode+day),w:12,h:9,target:'office',quota:27,seconds:60,budget:1240,rule:'完整出厂的上班族计入订单。',title:'文明重启',ban:[],rocks:[],metric:'qty'}
 if(mode==='daily'){
   const special=[
    ['周末返工','每 15 秒全厂休息 2 秒。','office',23,'break'],
    ['星期一综合征','咖啡机每次注入双份咖啡，耗时增加 30%，禁用仓库。','office',24,'monday'],
    ['程序员危机','每条线先接电脑再接咖啡机。最多两台电脑。','dev',26,'pc'],
    ['管理层扩张','交付管理人员。管理人格过密会拖慢产线。','boss',30,'boss'],
    ['空间不足','在 8 × 8 的车间里交付上班族。','office',23,'tiny'],
    ['拒绝加班','每 15 秒全厂休息 2 秒。','office',24,'break'],
    ['失眠研究','连续两次注入咖啡，交付永动型员工。','awake',25,'awake']
   ][week]
   ;[o.title,o.rule,o.target,o.quota,o.variant]=special
   if(week===1)o.ban=['store']
   if(week===4){o.w=8;o.h=8;o.budget=1040}
 }else if(mode==='endless'){
   o.title='重建第 '+day+' 天';o.quota=18+(day-1)*4
   o.budget=1110+Math.min(day-1,8)*50+bonus.filter(v=>v==='grant').length*160
   o.seconds+=bonus.filter(v=>v==='rest').length*10
   o.rule='保留产线，完成每日指标后可选择一项长期强化。'
 }else if(mode==='sandbox'){
   Object.assign(o,{title:'自由生产',quota:0,budget:Infinity,seconds:0,target:'any',rule:'不限预算和时间。试验加工顺序，所有产品均可归档。'})
 }else if(mode==='limit'){
   o.metric=['cost','area','time'].includes(config.metric)?config.metric:'cost'
   o.title={cost:'最低成本',area:'最少占地',time:'最短用时'}[o.metric];o.quota=15;o.rule='交付第 15 位上班族时立即结算，按'+o.title+'排名。'
 }else if(mode==='custom'){
   o.title='自定义委托';o.rule='完成目标，验证后可分享挑战码。'
   Object.assign(o,{target:config.target||'office',quota:config.quota||20,seconds:config.seconds||60,budget:config.budget||1250,rocks:config.rocks||[]})
 }
 configure(o,config)
 o.version=VERSION
 o.id=VERSION+':'+mode+':'+(mode==='daily'?date:mode==='limit'?o.metric:mode==='custom'?seedOf(JSON.stringify([o.size,o.target,o.quota,o.seconds,o.budget,o.rocks])):mode==='sandbox'?o.size:'01')
 return o
}
export function starter(o,gap=true){
 const a=Array(o.w*o.h).fill(null)
 const area=core(o)
 function put(x,y,k,d=0,m){let i=area.x+x+(y+area.y)*o.w;if(!o.rocks.includes(i))a[i]={k,d,...(machines[k].modes?{m:m||machines[k].modes[0]}:{})}}
 // Fresh research maps start with a staffed assembly line and a small branching electronics lab.
 // Existing drafts and ranked orders retain their original layout.
 if(o.mode==='sandbox'&&o.w>=18&&o.h>=12&&!['showcase','complex','stress'].includes(o.id)){
  put(0,2,'vat');put(1,2,'belt');put(2,2,'press');put(2,1,'brain',1)
  put(3,2,'belt');put(4,2,'coffee');put(5,2,'belt');put(6,2,'trait',0,'joy');put(7,2,'arm');put(4,1,'turbo')
  put(8,2,'belt',1);put(8,3,'store');put(9,3,'gate');put(10,3,'belt')
  put(0,5,'vat');put(1,5,'belt');put(2,5,'chip');put(3,5,'belt');put(4,5,'trait',0,'social')
  put(5,5,'belt');put(6,5,'split');put(7,5,'belt');put(8,5,'gate');put(9,5,'belt');put(10,5,'store')
  put(6,6,'belt',1);put(6,7,'belt');put(7,7,'rec');put(8,7,'belt');put(9,7,'chip')
  put(10,7,'trait',0,'joy');put(11,7,'belt',3);put(11,6,'gate',3)
  for(const i of o.exits)a[i]={k:'out',d:0}
  return a
 }
 for(let lane=0;lane<2;lane++){
   const y=lane?area.h-3:2,step=lane?-1:1,d=lane?3:1,tiny=o.w===8
   put(0,y,'vat');put(1,y,'belt');put(2,y,'press');put(2,y-2*step,'brain',d);put(2,y-step,'arm',d)
   if(tiny){put(3,y,'coffee');if(!gap||!lane)put(4,y,'belt');put(5,y,'belt',d);put(5,y+step,'gate');put(6,y+step,'belt')}
   else {
    put(3,y,'belt');put(4,y,o.target==='dev'?'pc':o.target==='boss'?'lab':o.target==='awake'?'coffee':'trait',0,o.target==='boss'?'manage':lane?'joy':'social')
    put(5,y,'belt');put(6,y,o.target==='boss'?'belt':'coffee');if(!gap||!lane)put(7,y,'belt')
    put(8,y,'belt',d);put(8,y+step,'belt');put(9,y+step,'gate');put(10,y+step,'belt')
   }
 }
 for(const i of o.exits)a[i]={k:'out',d:0}
 return a
}
export const gapAt=o=>{const r=core(o);return (r.y+r.h-3)*o.w+r.x+(r.w===8?4:7)}
export function price(layout){return layout.reduce((p,n)=>p+(n?machines[n.k].cost:0),0)}
export function validate(o,a){
 if(!Array.isArray(a)||a.length!==o.w*o.h)return '车间尺寸不匹配'
 for(let i=0;i<a.length;i++){
   const n=a[i]
   if(o.exits.includes(i)&&n?.k!=='out')return '出货口不可移动'
   if(n===null)continue
   if(!n||!Object.hasOwn(machines,n.k)||!Number.isInteger(n.d)||n.d<0||n.d>3||Object.keys(n).some(k=>!['k','d','m'].includes(k)))return '设备格式无效'
   if(!usable(o,i))return '该车间尚未通电'
   if(o.rocks.includes(i))return '此处有固定管道'
   if(n.k==='out'&&!o.exits.includes(i))return '出货口位置错误'
   if(o.ban.includes(n.k))return '本订单禁用'+machines[n.k].name
   if(machines[n.k].modes?!machines[n.k].modes.includes(n.m):n.m!==undefined)return '设备配置无效'
 }
 if(o.variant==='pc'&&a.filter(n=>n?.k==='pc').length>2)return '本订单限用两台电脑'
 if(price(a)>o.budget)return '预算不足，还差 '+(price(a)-o.budget)
 if(o.goals)return checkMission(o,a)
 return ''
}
