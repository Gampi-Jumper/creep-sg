import { openCity } from '../openCity.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',args:['--disable-background-networking','--disable-sync','--no-first-run','--ignore-gpu-blocklist','--enable-webgl','--use-angle=metal','--enable-unsafe-swiftshader']})
try{
 const final=process.argv.includes('final')
 const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:final?2:1})
 const errs=new Set()
 p.on('console',msg=>{if(msg.type()==='error'||msg.text().includes('THREE.')){if(errs.size<2)console.log(msg.text().slice(0,800));errs.add(msg.text())}})
 p.on('pageerror',e=>{if(errs.size<3)console.log(e.message.slice(0,320));errs.add(e.message)})
 await p.context().setOffline(true)
 await openCity(p)
 await p.goto(pathToFileURL(resolve(final?'../outputs/Nachtfall-St-Gallen.html':'Nachtfall.html')).href)
 await p.click('#continueGame')
 await p.locator('#launcher').waitFor({state:'hidden',timeout:16000})
 p.setDefaultTimeout(3500)
 const key=k=>p.keyboard.press(k)
 const snap=async f=>{await p.waitForTimeout(480);await p.screenshot({path:'lanes/'+f+'.jpg',quality:95})}
 await key('h')
 await snap('night')
 if(errs.size>0)throw Error('render')
 await p.keyboard.down('w');await p.waitForTimeout(1080);await p.keyboard.up('w')
 await key('f')
 assert.equal(await p.getAttribute('#torch','aria-pressed'),'true')
 await key('f')
 const name=await p.locator('#area').textContent()
 await key('m')
 await p.click('#destinations summary')
 await p.locator('#places button').nth(4).click()
 await snap('street')
 console.log(name,await p.locator('#area').textContent(),await p.evaluate(()=>document.querySelector('#view').width),'Errors',errs.size)
 if(final){
   await key('m')
   await p.click('#destinations summary')
   await p.locator('#places button').nth(2).click()
   await snap('church')
 }
}finally{await browser.close()}
