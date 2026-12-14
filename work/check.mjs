import {launch,click,logErrors} from '../tests/launch.mjs'
import {pathToFileURL} from 'node:url'
const b=await launch(),errors=[]
try{
 const p=await b.newPage({viewport:{width:1600,height:900}})
 logErrors(p,errors);await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
 const snap=async(name,ms=550)=>{await p.waitForTimeout(ms);await p.screenshot({path:'work/recover-'+name+'.png'});console.log(name,await p.locator('body').innerText().then(x=>x.slice(-190)))}
 await click(p,'research');await snap('research');await click(p,'showcase');await snap('showcase',1300)
 await click(p,'plus');await click(p,'plus');await snap('zoom')
 await click(p,'return');await click(p,'endless');await snap('endless')
 await click(p,'zones');await snap('zones');await click(p,'close')
 await p.setViewportSize({width:740,height:360});await snap('small')
 await click(p,'return');await click(p,'research');await click(p,'complex');await snap('complex',2000)
 console.log(errors)
}finally{await b.close()}
