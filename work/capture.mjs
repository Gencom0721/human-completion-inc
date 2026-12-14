import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']})
try{
const page=await browser.newPage()
page.on('pageerror',e=>console.error(e));page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
for(let [width,height] of [[1440,900],[390,844],[1280,720]]){
 await page.setViewportSize({width,height});await page.goto(pathToFileURL(process.cwd()+'/dist/index.html').href);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
 if(process.argv[2]){await page.click('[data-action='+process.argv[2]+']');await page.waitForTimeout(1300)}
 await page.screenshot({path:'work/'+(process.argv[2]||'home')+width+'.png'})
}
}finally{await browser.close()}
