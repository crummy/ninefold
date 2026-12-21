import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
 for(const [timezoneId,time] of [['America/Los_Angeles','2026-01-02T07:59:55Z'],['Asia/Tokyo','2026-01-01T14:59:55Z']]){
 const page=await browser.newPage({timezoneId,viewport:{width:375,height:812},hasTouch:true,reducedMotion:'reduce'})
 await page.addInitScript(()=>localStorage.setItem('ninefold:tutorial:v1','seen'))
 page.setDefaultTimeout(4500)
 await page.route('http://localhost:4173/',r=>r.fulfill({path:'dist/index.html'}))
 await page.clock.install({time:new Date(time)})
 await page.goto('http://localhost:4173/')
 await page.getByText('Seed · 2026-01-01').waitFor()
 await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'/tmp/newheader.png'})
 await page.getByLabel('Menu',{exact:true}).click();await page.getByRole('button',{name:'Sound'}).click();await page.locator('.sound').click();assert.equal(await page.locator('.sound').getAttribute('aria-pressed'),'true');await page.getByLabel('Close',{exact:true}).click()
 await page.clock.fastForward(8000)
 await page.getByText('Seed · 2026-01-02').waitFor()
 await page.evaluate(()=>{
 const key='bogzee:open:', seed='2026-01-02'
 const g=JSON.parse(localStorage.getItem(key+seed))
 const results=['FISH','HORSE','GARDEN'].map((word,category)=>({word,category,roll:1}))
 localStorage.setItem(key+'2026-01-01',JSON.stringify({...g,seed:'2026-01-01',results,done:true}))
 localStorage.setItem(key+seed,JSON.stringify({...g,results:results.slice(0,2),board:[...'ADVENTURE'],path:[0,1,2,3,4,5,6,7,8]}))
 })
 await page.reload()
 await page.screenshot({path:'/tmp/nine.png'})
 assert.match(await page.locator('.bonus').innerText(),/15 length .*5 Ninefold/)
 await page.locator('.entry .submit').click()
 await page.getByText('New high score!').waitFor()
 await page.screenshot({path:'/tmp/nineend.png'})
 assert.equal(await page.locator('.awards strong').count(),6)
 for(const mode of ['daily','reload','practice']){
  if(mode==='reload')await page.reload()
  if(mode==='practice')await page.getByText('New seed').click()
  await page.getByLabel('Menu',{exact:true}).click();await page.getByRole('button',{name:'Stats',exact:true}).click()
  assert.deepEqual(await page.locator('dialog .metrics b').allTextContents(),['51','2','38.5'])
  assert.deepEqual(await page.locator('.best b').allTextContents(),['FISH','HORSE','ADVENTURE'])
  await page.screenshot({path:'/tmp/bogstats.png'})
  await page.getByLabel('Close',{exact:true}).click()
 }
 console.log(timezoneId,'passed')
 }
}finally{await browser.close()}
