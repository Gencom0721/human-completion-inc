import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
export function launch(){
 const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&existsSync(p))
 return chromium.launch({executablePath,headless:true,args:['--enable-precise-memory-info']})
}
export const button=(page,k)=>page.locator('button[data-action="'+k+'"]:visible').first()
export const click=async(page,k)=>button(page,k).click({timeout:4000})
export function logErrors(p,errors){
 p.on('pageerror',e=>{if(errors.length<12){console.error(e);errors.push(e.message)}})
 p.on('console',e=>{if(e.type()==='error'&&errors.length<12){console.error(e.text());errors.push(e.text())}})
}
