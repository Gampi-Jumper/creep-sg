import { openCity } from '../openCity.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',args:['--disable-background-networking','--disable-sync','--no-first-run','--ignore-gpu-blocklist','--enable-webgl','--use-angle=metal','--enable-unsafe-swiftshader']})
try{
 const final=process.argv.includes('final')
 const p=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1})
 const errs=new Set()
 p.on('console',msg=>{if(msg.type()==='error'||msg.text().includes('THREE.')){if(errs.size<2)console.log(msg.text().slice(0,800));errs.add(msg.text())}})
 p.on('pageerror',e=>{if(errs.size<3)console.log(e.message.slice(0,320));errs.add(e.message)})
 await p.context().setOffline(true)
 await openCity(p)
 await p.goto(pathToFileURL(resolve(final?'../outputs/Nachtfall-St-Gallen.html':'Nachtfall.html')).href)
 await p.click('#continueGame')
 await p.locator('#launcher').waitFor({state:'hidden',timeout:75000})
 p.setDefaultTimeout(18000)
 const key=k=>p.keyboard.press(k)

 await key('h')
 for(const [id,name] of [[3,'Marktplatz'],[5,'Bahnhof'],[6,'Perrons'],[7,'Ost'],[8,'West'],[9,'Rondelle']]){
   await key('m')
   await p.click('#destinations summary')
   await p.locator('#places button').nth(id).click()
   await p.waitForTimeout(700)
   console.log(name,await p.locator('#area').textContent())
   await p.screenshot({path:'transit/'+name+'.jpg',quality:95})
   assert.equal(errs.size,0)
   if(id===7){
     await p.keyboard.down('s'); await p.keyboard.down('Shift')
     await p.waitForFunction(()=>document.querySelector('#area').textContent!=='Unterführung Ost',undefined,{timeout:26000})
     await p.keyboard.up('Shift');await p.keyboard.up('s')
     await p.keyboard.down('ArrowDown');await p.waitForTimeout(345);await p.keyboard.up('ArrowDown')
     await p.screenshot({path:'transit/Treppe.jpg',quality:93})
     console.log('Ausgang',await p.locator('#area').textContent())
   }
 }
}finally{await browser.close()}
