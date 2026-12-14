import fs from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const original=fs.readFileSync('src/app.js','utf8').replace('view.advance(s)','').replace(/<button id="flow".*?<\/button>/,'').replace(/ const stopped=sim.live.filter[\s\S]*? const trial=/,' const trial=')
const result=await build({stdin:{contents:original+'\nenter(...restoreOrder("endless"))',resolveDir:process.cwd()+'/src'},write:false,bundle:true,format:'iife'})
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
try{
const p=await b.newPage({viewport:{width:1600,height:900}});p.on('pageerror',console.error)
await p.route('**/game.js',r=>r.fulfill({contentType:'application/javascript',body:result.outputFiles[0].text}))
await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
await p.waitForSelector('#factory',{timeout:4000});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(3100)
await p.screenshot({path:'deliverables/01-before.png'})
}finally{await b.close()}
