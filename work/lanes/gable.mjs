import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',args:['--disable-background-networking','--disable-sync','--no-first-run','--ignore-gpu-blocklist','--enable-webgl','--use-angle=metal','--enable-unsafe-swiftshader']})
try{
 const final=true
 const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:final?2:1})
 const errs=new Set()
 p.on('console',msg=>{if(msg.type()==='error'||msg.text().includes('THREE.')){if(errs.size<2)console.log(msg.text().slice(0,800));errs.add(msg.text())}})
 p.on('pageerror',e=>{if(errs.size<3)console.log(e.message.slice(0,320));errs.add(e.message)})
 await p.context().setOffline(true)
 for(const [name,file] of [['fixed','Nachtfall.html']]){
  await p.goto(pathToFileURL(resolve(file)).href)
  await p.click('#newGame')
  await p.locator('#launcher').waitFor({state:'hidden',timeout:18000})
  await p.keyboard.press('h')
  await p.waitForTimeout(300)
  if(name==='fixed')await p.screenshot({path:'lanes/updated.jpg',quality:94})
  await p.mouse.move(800,600);await p.mouse.down()
  await p.mouse.move(423,287,{steps:3});await p.mouse.up()
  await p.waitForTimeout(340)
  await p.screenshot({path:'lanes/gable-'+name+'.jpg',quality:95})
  await p.goto('about:blank')
 }
 assert.equal(errs.size,0)
 console.log('Gable views captured offline without render errors')
}finally{await browser.close()}
