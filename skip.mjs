import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
 await page.addInitScript(()=>localStorage.setItem('ninefold:tutorial:v1','seen'))
 await page.route('http://localhost:4173/',r=>r.fulfill({path:'dist/index.html'}))
 await page.goto('http://localhost:4173/')
 const skip=page.locator('.skip')
 for(const [index,target] of ['5','6+','4'].entries()){
  for(let i=0;i<2;i++){
   assert.equal(await skip.count(),0)
   await page.locator(".scatter[aria-busy=false]").waitFor();await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:"/tmp/left.png"})
   const left=await page.locator(".actions .reroll").boundingBox(),right=await page.locator(".entry .submit").boundingBox()
   console.log(left,right);assert.ok(left.x<right.x&&left.y===right.y)
   assert.equal(await page.locator(".status").count(),0)
   await page.locator('.reroll').tap()
  }
  assert.equal((await skip.boundingBox()).y,(await page.locator(".entry .submit").boundingBox()).y)
  await page.locator(".die").first().tap();await page.waitForTimeout(300);await page.screenshot({path:"/tmp/controls.png"});await skip.tap()
  const options=page.locator('.passes [aria-pressed]')
  assert.equal(await options.count(),3-index)
  await page.getByRole('button',{name:target+' letters',exact:true}).tap()
  await page.getByText('Cancel').tap()
  assert.equal(await page.locator('.crossed').count(),index)
  assert.equal((await skip.boundingBox()).y,(await page.locator(".entry .submit").boundingBox()).y)
  await skip.tap()
  await page.getByRole('button',{name:target+' letters',exact:true}).tap()
  await page.locator('.passes .submit').tap()
  assert.equal(await page.locator(".reward").count(),0)
  await page.reload()
  if(index===2){
   await page.locator('.result').waitFor()
   await page.getByText('Longest possible word',{exact:true}).waitFor()
   await page.screenshot({path:'/tmp/longest.png'})
   assert.equal(await page.getByText('Skipped',{exact:true}).count(),3)
   break
  }
  await page.locator('.crossed').first().waitFor()
  assert.equal(await page.locator('.crossed').count(),index+1)
 }
 assert.equal(await page.locator('.result').count(),1)
 console.log('Skip flow passed')
}finally{await browser.close()}
