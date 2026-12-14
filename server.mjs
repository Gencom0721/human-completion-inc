import {createServer} from 'node:http'
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {dirname,join,extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {VERSION,dayKey,makeOrder} from './src/data.js'
import {unpack,pack} from './src/world.js'
import {replay,compare} from './src/sim.js'
import {findLevel,dispatchOrder} from './src/campaign.js'
import {REVISION} from './src/mission.js'
const root=dirname(fileURLToPath(import.meta.url))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.txt':'text/plain; charset=utf-8'}
export function verifyTicket(ticket){
 const {version,mode,date,metric,entries}=ticket
 if(mode==='campaign'||mode==='dispatch'){
  if(version!==VERSION||ticket.revision!==REVISION||metric!=='stars'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>dayKey()||date<'2020-01-01'||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('无效的战役版本或日期')
  const o=mode==='dispatch'?dispatchOrder(date):findLevel(ticket.level)
  if(!o||o.level!==ticket.level||!Array.isArray(entries)||entries.length>o.w*o.h)throw Error('未知关卡')
  const a=unpack(o,entries),r=replay(o,a)
  if(!r.pass)throw Error('未完成指定交付')
  return {...r,level:o.level,key:o.id,version,mode,metric,date,entries:pack(a),at:Date.now()}
 }
 if(version!==VERSION||!['daily','limit'].includes(mode))throw Error('规则版本或模式无效')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||date>dayKey()||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)throw Error('日期无效')
 if(mode==='limit'&&!['cost','area','time'].includes(metric))throw Error('排行类型无效')
 const o=makeOrder(mode,date,{metric})
 if(metric!==o.metric)throw Error('排行类型与订单不符')
 const a=unpack(o,entries),r=replay(o,a)
 if(!r.qty||mode==='limit'&&!r.pass)throw Error('未达计分条件')
 return {...r,key:o.id,version,mode,metric,date,entries:pack(a),o,at:Date.now()}
}
export function gameServer({file=join(root,'local','rankings-v2.json')}={}){
 let records=[]
 if(file)try{records=JSON.parse(readFileSync(file,'utf8')).filter(r=>r.version===VERSION)}catch(e){if(e.code!=='ENOENT')throw e}
 return createServer(async(req,res)=>{
  const reply=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
  const url=new URL(req.url,'http://127.0.0.1')
  if(req.method==='GET'&&url.pathname==='/api/ranks'){
   const key=url.searchParams.get('key'),rows=records.filter(r=>r.key===key).sort((a,b)=>compare(a,b,a.metric)).slice(0,50)
   return reply(200,{version:VERSION,rows})
  }
  if(req.method==='POST'&&url.pathname==='/api/submit'){
   let row
   try{
    let data=''
    req.setEncoding('utf8')
    for await(const chunk of req){data+=chunk;if(data.length>65536)return reply(413,{verified:false})}
    row=verifyTicket(JSON.parse(data))
   }catch(e){return reply(400,{verified:false,reason:e.message})}
   const id=JSON.stringify(row.entries)
   const same=records.filter(r=>r.key===row.key&&JSON.stringify(r.entries)!==id)
   same.push(row);same.sort((a,b)=>compare(a,b,row.metric))
   const next=records.filter(r=>r.key!==row.key).concat(same.slice(0,50))
   if(file)try{
    mkdirSync(dirname(file),{recursive:true})
    writeFileSync(file+'.tmp',JSON.stringify(next));renameSync(file+'.tmp',file)
   }catch{return reply(503,{verified:false})}
   records=next
   return reply(200,{verified:true,qty:row.qty})
  }
  const name=url.pathname==='/'?'index.html':url.pathname.slice(1)
  if(!['GET','HEAD'].includes(req.method)||!(/^(index\.html|game\.js|src\/(game|revival)\.css|assets\/[\w-]+\.(webp|woff2|txt|svg))$/.test(name)))return reply(404,{error:'Not found'})
  try{
   const data=readFileSync(join(root,name))
   res.writeHead(200,{'Content-Type':types[extname(name)],'Content-Length':data.length,'Cache-Control':'no-cache'})
   res.end(req.method==='HEAD'?undefined:data)
  }catch{reply(404,{error:'Not found'})}
 })
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||4173)
 const server=gameServer()
 server.listen(port,'127.0.0.1',()=>console.log('人类补完公司 · http://127.0.0.1:'+server.address().port+'/'))
}
