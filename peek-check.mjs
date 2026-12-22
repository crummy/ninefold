import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'})
 await page.route('http://localhost:4173/**',r=>r.fulfill({path:'dist/index.html'}))
 await page.goto('http://localhost:4173/?debug')
 await page.locator('.scatter[aria-busy=false]').waitFor()
 const dice=page.locator('.die')
 for(const count of [0,1,9]){
  while(await page.locator('.racked').count()<count)await page.locator('.die:not(.racked)').first().click()
  for(let i=0;i<9;i++){
   const die=dice.nth(i)
   const before=await die.boundingBox()
   await die.focus()
   await page.keyboard.down('?')
   await page.locator('.peek').waitFor()
   const faces=await die.locator('.peek span').evaluateAll(els=>els.map(el=>el.textContent))
   const sides=await die.locator('.side').evaluateAll(els=>els.map(el=>el.textContent))
   assert.deepEqual(faces,sides)
   const visible=await die.locator('.peek span').evaluateAll(els=>els.every(el=>{
    const r=el.getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
   }))
   assert(visible)
   assert.equal(await die.evaluate(el=>Number(getComputedStyle(el).zIndex)),100)
   if(i===0||i===4)await page.screenshot({path:'/tmp/net-'+count+'-'+i+'.png'})
   await page.keyboard.up('?')
   await page.locator('.peek').waitFor({state:'hidden'})
   assert.deepEqual(await die.boundingBox(),before)
  }
 }
 console.log('All five faces fit for loose dice and one- and nine-die racks')
}finally{await browser.close()}
