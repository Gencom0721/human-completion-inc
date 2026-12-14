// Every line is a directed plant, read from the first source to the inspection gate.
// | separates independent plants. > fans out at a splitter. Commas delimit branches.
// U/D/R/L change the following machine's output, + specifies adjacent power.
// A machine 'p' has a separate brain feeder. Arms, bridges and pairs span shafts.
import {depths} from './depths.mjs'
export const chapters=[
 ['最后一盏值班灯','复苏井',0,'地表静默第 73121 天。来电的第一条消息，是一份逾期两百年的排班表。','中央车间亮灯。第一批人类把打卡机改成了留言板。','#6ceac2','氧气回路'],
 ['没有直达的车','转运港',2,'旧港口被冷却管割成三座孤岛。上次的工程师解决了交通问题，他辞职了。','末班车再次进站。这次车上有乘客，也有两张没用完的年假。','#73caff','悬轨专线'],
 ['人格不予退换','记忆库',3,'档案只剩反面。请用有限的零件，拼回几种不太必要但很像人类的爱好。','第一本手绘漫画入库。管理员没有归档结局，她在等连载。','#d3a3ff','记忆光栅'],
 ['预算里的春天','交易所',1,'库存表显示文明的估值为零。好消息是，我们无法再折旧了。','旧账本最后一页终于出现支出，项目名是公园。','#ffba64','公共基金'],
 ['不合格的明天','逆向工场',4,'事故报告里，有产品主动要求复检。它想再见一次门口的同事。','质检部首次签发了例外许可。签发人是一只会盖章的电子猫。','#ff8d7e','异常许可'],
 ['地表来信','黎明枢纽',0,'电梯收到了来自地面的铃声。乘客名单空着，请把一座城市送上去。','地表的风吹了进来。白璃关掉考勤，给所有人批了文明史上第一个周末。','#ffdf86','地表列车']
]
// [title, supply graph, delivery contracts, shift, narrative, engineering hint, terrain]
export const plans=[
 [
 ['第一声心跳','v - p - - g','human','normal','仓库有一千只左鞋。先找一个会抱怨的人。','选传送带，在金色空位点一下，等箭头向右，再按正式生产。','bay'],
 ['会转弯的早晨','v - p D - R - - g','human','normal','电梯改道了，人类也得学会拐弯。','从上方缺口向下拖一格，再向右拖到已有传送带。点设备可以旋转。','elbow'],
 ['缺席的大脑','v - - p - g','human','cold','身体已经到了，想法还在堵车。','从设备栏补一台大脑舱，让它从侧面向组装机供料。','rib'],
 ['入职体检','v p - c - g','office','normal','员工的第一杯咖啡由公司提供，杯子分十二期扣款。','普通人类先喝咖啡，再过质检门。加工会清除旧章。','bay'],
 ['盖错的章','v p g D - R c - g','office:stamp','audit','旧章证明他曾是人类，新章证明他已上班。','保留第一次质检。喝完咖啡再盖一次章，错单必须为零。','elbow'],
 ['一格之遥','v - p a - c g','office:arm','normal','井下发现一条河。工程部决定先把手伸长。','机械臂沿箭头越过一格空隙，落点要有设备。','rift'],
 ['双向通勤','v p - g | v - p c g','human office','normal','两部电梯，一部去公司，另一部保留自由。','两个出货口各收一种产品。点任务名核对口岸坐标。','isles'],
 ['临时寄存处','v - p w D - - R g','human:store','dock','请寄存行李、尊严和兜里的那点下班时间。','仓库最多容纳五件。电梯停靠期间，用它给组装机腾出空间。','shelf'],
 ['先到先喝','v - p s > c g, - g','office:split human:split','serial','先给夜班发咖啡，再让白班醒来。顺序写反了也别改。','一个身体源和一个组装机共用。分流器的前方和右侧各接一条支线。','fork'],
 ['交接班','v p a c w g | v - p D - R - g','office:arm human','ration','最后一盏灯亮了。值班室终于可以安排第二个人值班。','原料间歇停供。让咖啡线跨井，另一条线在管道后转向。','rift'],
 ['无人签收的包裹','v p - tblank w g','npc:store','dock','查无此人，却有一份给他的生日礼物。','空白人格能生成 NPC。让他经仓库去收件。','shelf']
 ],
 [
 ['架空的下午','v - p b c - g','office:bridge','normal','新高架开通。收费站的人还没有制造好。','高架强制跨一格。不要把咖啡机放在它脚下。','rift'],
 ['向下的列车','v D - - p a R - w g','human:arm+store','night','夜里普通传送带停电，售票机例外。','竖向组装线向下伸臂，转弯后再入仓。','elbow'],
 ['双胞胎站台','v - s > p - g, - p c g','human:split office:split','normal','一个培养舱，两种人生。车票上没有目的地。','先分身体，两台组装机各需要自己的大脑舱。','fork'],
 ['峡谷两岸','v p - z - c g','office:portal','normal','旧港海拔差四百米，通勤距离两步。','传送门须成对，出端箭头指向下一台设备。','void'],
 ['三班倒','v p s > - g, c g, c c g','human office awake','break','三班同时申请了白班。批准结果将在夜班公布。','按前、右、左分到三口。永动型员工需要连喝两杯。','fork'],
 ['冷库绕行','v - p D - w R b - g','human:bridge+store','dock','冰箱坏了，仓库开始兼职冰箱。','把仓库放在高架之前，先缓冲再横跨制冷井。','shelf'],
 ['共享月台','v p - c s > w g, a - g','office:store office:arm','serial','慢车有座，快车有去无回。','咖啡机放在分叉前。两支线交付同一产品，运输履历不同。','fork'],
 ['折叠通道','v a p z - w g | v p b c g','human:portal+store office:bridge','night','一岸已经到达，另一岸还在寻找出发站。','用一对门接通深井。另一条支线必须留下高架的运单。','void'],
 ['最后一班轮渡','v p - s > b g, - w c g','human:bridge office:store','dock','乘客会等船，传送带不会。','直路接高架，侧路用仓库承接电梯关门时的积压。','bay'],
 ['港口总调度','v - p s > z c g, a w g | v p b c c g','office:portal human:arm awake:bridge','ration','站长问有多少旅客。请把车站也算进去，它很累。','上方分流后分别接入传送门和机械臂；独立线承担双咖啡。','isles'],
 ['失物招领','v p z - g z - g','human:portal+stamp','night','四道门之间多了一个影子，它也有月票。','四道门按格子序号两两配对。确认中继质检没有被跳过。','void']
 ],...depths
]
